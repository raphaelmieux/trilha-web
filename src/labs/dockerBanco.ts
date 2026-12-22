import { acharSh, arquivoSh, porNo, type Sistema } from './bashSistema';
import type { Container, Docker } from './dockerEstado';
import {
  autenticar, escreverCluster, FalhaPg, lerCluster, mensagemDoErro, posicaoDoErro, SessaoPg, tabelaDoPsql,
  type ClusterPg, type ErroPg, type ResultadoPg,
} from './postgresSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import { chaveDoRestrict, despejo, roteiroDoPsql, type Passo } from './pgDump';

/**
 * O banco visto pela rede: o `psycopg` de um contêiner falando com o Postgres
 * de outro, e o `psql` de dentro do próprio contêiner do banco.
 *
 * O requisito 5.5 é isto acontecer: o aplicativo acha o banco pelo nome do
 * serviço, entra com a senha que veio do ambiente, e os dados ficam na pasta
 * que o volume guarda. Cada pedaço dele erra do jeito de verdade:
 *
 * - **o nome que a rede não conhece** é o `[Errno -2] Name or service not
 *   known` da glibc, que é o que se vê quando o aplicativo sobe com `docker
 *   run` fora da rede do projeto;
 * - **o banco que ainda está subindo recusa a conexão.** Na primeira vez o
 *   Postgres passa dois segundos no `initdb` ouvindo só o soquete de dentro;
 *   quem chega pela rede antes disso é recusado, e é por isso que o
 *   `depends_on` sem `service_healthy` derruba o aplicativo;
 * - **a senha errada é FATAL**, e o servidor escreve no log dele o porquê, com
 *   a linha do `pg_hba.conf`: o aplicativo diz que falhou, e só o log do banco
 *   diz onde procurar.
 *
 * O cluster é lido do arquivo que o `initdb` do simulador deixou na pasta dos
 * dados, e gravado de volta a cada comando: é ele que sobrevive no volume.
 */

export const PGDATA = '/var/lib/postgresql/data';
const ARQUIVO = `${PGDATA}/trilha-banco.json`;
const HBA = `DETAIL:  Connection matched file "${PGDATA}/pg_hba.conf" line 128: "host all all all scram-sha-256"`;

const dois = (n: number) => String(n).padStart(2, '0');

/** "2026-12-22 14:39:03.892 UTC", o do Postgres. */
export function dataDoPostgres(t: number, ms = 0) {
  const d = new Date(t * 1000);
  return `${d.getUTCFullYear()}-${dois(d.getUTCMonth() + 1)}-${dois(d.getUTCDate())} ${dois(d.getUTCHours())}:${dois(d.getUTCMinutes())}:${dois(d.getUTCSeconds())}.${String(ms).padStart(3, '0')} UTC`;
}

/** Como ler e gravar o disco de um contêiner, com os volumes no lugar: quem sabe é `dockerProcessos.ts`. */
export interface DiscoDoContainer {
  ver: (c: Container) => Sistema;
  guardar: (c: Container, sis: Sistema) => void;
}

/* O cluster de cada contêiner do banco, lido uma vez por subida: duas conexões abertas veem o mesmo. */
const clusters = new WeakMap<Container, { iniciado: number; cluster: ClusterPg }>();
const pids = new WeakMap<Container, number>();

function clusterDe(c: Container, disco: DiscoDoContainer): ClusterPg | null {
  const guardado = clusters.get(c);
  if (guardado && guardado.iniciado === c.iniciado) return guardado.cluster;
  const no = acharSh(disco.ver(c).disco, ARQUIVO);
  if (!no || no.tipo !== 'arquivo') return null;
  const cluster = lerCluster(no.conteudo ?? '{}');
  clusters.set(c, { iniciado: c.iniciado, cluster });
  return cluster;
}

function gravar(d: Docker, c: Container, disco: DiscoDoContainer) {
  const cluster = clusters.get(c)?.cluster;
  if (!cluster) return;
  const sis = disco.ver(c);
  porNo(sis, ARQUIVO, arquivoSh(escreverCluster(cluster), d.agora, 0o600));
  disco.guardar(c, sis);
}

function novoPid(c: Container) {
  const n = (pids.get(c) ?? 63) + 1;
  pids.set(c, n);
  return n;
}

/** O servidor escreve no log: cada linha com a data e o processo que a escreveu. */
function escreverNoLog(d: Docker, c: Container, pid: number, linhas: string[]) {
  if (!linhas.length) return;
  const dt = dataDoPostgres(d.agora);
  c.logs.push({ fd: 2, texto: linhas.map(l => `${dt} [${pid}] ${l}\n`).join('') });
}

/** O Postgres está de pé e já aceita conexões pela rede. */
export const aceita = (d: Docker, c: Container) => c.estado === 'running' && c.servico === 'postgres' && d.agora >= (c.prontoEm ?? 0);

interface Conexao { sessao: SessaoPg; banco: Container; iniciado: number; pid: number }
const conexoes = new Map<number, Conexao>();
let proximaConexao = 1;

const rowcount = (r: ResultadoPg) => {
  const m = /(\d+)$/.exec(r.tag);
  return m && /^(INSERT|UPDATE|DELETE|SELECT|MERGE|COPY)/.test(r.tag) ? Number(m[1]) : -1;
};

const PERDIDA = { erro: { mensagem: 'consuming input failed: server closed the connection unexpectedly\n\tThis probably means the server terminated abnormally\n\tbefore or while processing the request.' } };

/**
 * A função que o `psycopg` do contêiner `de` chama: recebe um pedido em JSON
 * e devolve a resposta em JSON. `hosts` são os nomes que a rede dele resolve.
 */
export function ponteDoBanco(d: Docker, de: Container, motor: MotorSqlJs | undefined, hosts: Record<string, string>, disco: DiscoDoContainer): (pedido: string) => string {
  const responder = (r: unknown) => JSON.stringify(r);
  return (texto: string) => {
    const p = JSON.parse(texto) as {
      op: string; sid?: number; host?: string | null; port?: number; user?: string | null; password?: string | null; dbname?: string | null;
      sql?: string; params?: unknown[]; autocommit?: boolean;
    };
    if (!motor) return responder({ erro: { mensagem: '[simulador] o banco deste laboratório ainda não carregou. Espere a mensagem de pronto e rode de novo.' } });
    if (p.op === 'connect') {
      const host = p.host ?? '';
      let ip: string | undefined = hosts[host];
      if (!ip && /^\d+\.\d+\.\d+\.\d+$/.test(host)) ip = host;
      if (!ip) return responder({ erro: { mensagem: '[Errno -2] Name or service not known', dns: true } });
      const porta = p.port ?? 5432;
      const alvo = d.containers.find(x => x !== de && x.redes?.some(l => l.ip === ip) && de.redes?.some(m => m.rede === x.redes!.find(l => l.ip === ip)!.rede));
      const antes = `connection failed: connection to server at "${ip}", port ${porta} failed: `;
      if (!alvo || porta !== 5432 || !aceita(d, alvo)) {
        return responder({ erro: { mensagem: `${antes}Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?` } });
      }
      const cluster = clusterDe(alvo, disco);
      if (!cluster) return responder({ erro: { mensagem: `${antes}Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?` } });
      const usuario = p.user ?? 'root';
      const pid = novoPid(alvo);
      if (!p.password) return responder({ erro: { mensagem: `${antes}fe_sendauth: no password supplied` } });
      const e = autenticar(cluster, usuario, p.password, p.dbname ?? usuario);
      if (e) {
        escreverNoLog(d, alvo, pid, [`${e.severidade}:  ${e.mensagem}`, ...(e.codigo === '28P01' ? [HBA] : [])]);
        return responder({ erro: { mensagem: `${antes}${e.severidade}:  ${e.mensagem}` } });
      }
      const sid = proximaConexao++;
      conexoes.set(sid, { sessao: new SessaoPg(motor, cluster, p.dbname ?? usuario, usuario, { autocommit: false }), banco: alvo, iniciado: alvo.iniciado, pid });
      return responder({ sid });
    }
    const con = conexoes.get(p.sid ?? -1);
    if (!con) return responder(PERDIDA);
    const viva = con.banco.estado === 'running' && con.banco.iniciado === con.iniciado;
    if (p.op === 'close') {
      if (viva) con.sessao.rollback();
      conexoes.delete(p.sid!);
      return responder({});
    }
    if (!viva) return responder(PERDIDA);
    const depois = () => {
      escreverNoLog(d, con.banco, con.pid, con.sessao.log.splice(0));
      gravar(d, con.banco, disco);
    };
    if (p.op === 'commit') { con.sessao.commit(); depois(); return responder({}); }
    if (p.op === 'rollback') { con.sessao.rollback(); return responder({}); }
    if (p.op === 'execute') {
      con.sessao.opcoes.autocommit = !!p.autocommit;
      try {
        const r = con.sessao.executar(p.sql ?? '', p.params ?? []);
        depois();
        return responder({ colunas: r.colunas?.map(c => c.nome), linhas: r.linhas ?? [], rowcount: rowcount(r) });
      } catch (e) {
        if (!(e instanceof FalhaPg)) throw e;
        depois();
        return responder({ erro: { codigo: e.erro.codigo, mensagem: mensagemDoErro(e.erro, p.sql ?? '') } });
      }
    }
    return responder({ erro: { mensagem: `[simulador] o psycopg deste laboratório não sabe "${p.op}".` } });
  };
}

/* ── O psql de dentro do contêiner do banco ───────────────────────────────── */

const SOQUETE = 'connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed';

/** Os comandos de um texto, partidos no ponto e vírgula que não está dentro de aspas. */
function comandos(texto: string): string[] {
  const r: string[] = [];
  let atual = '';
  let aspas: string | null = null;
  for (const ch of texto) {
    if (aspas) { if (ch === aspas) aspas = null; atual += ch; continue; }
    if (ch === "'" || ch === '"') { aspas = ch; atual += ch; continue; }
    if (ch === ';') { if (atual.trim()) r.push(atual.trim()); atual = ''; continue; }
    atual += ch;
  }
  if (atual.trim()) r.push(atual.trim());
  return r;
}

/**
 * O `psql` com `-c` ou com os comandos pela entrada. Pelo soquete de dentro a
 * entrada é de confiança, sem senha — é o "trust" que o `initdb` avisa —, mas
 * o papel e o banco precisam existir: sem `-U`, o papel é o do sistema, que é
 * o root, e o Postgres não tem papel root.
 */
export function psql(d: Docker, c: Container, args: string[], entrada: string | null, motor: MotorSqlJs | undefined, disco: DiscoDoContainer, escrever: (fd: 1 | 2, t: string) => void): number {
  let usuario = 'root';
  let banco: string | undefined;
  const cs: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-U' || a === '--username') usuario = args[++i] ?? '';
    else if (a.startsWith('-U') && a.length > 2) usuario = a.slice(2);
    else if (a === '-d' || a === '--dbname') banco = args[++i];
    else if (a.startsWith('-d') && a.length > 2) banco = a.slice(2);
    else if (a === '-c' || a === '--command') cs.push(args[++i] ?? '');
    else if (a.startsWith('-')) { escrever(2, `[simulador] a opção ${a} do psql não faz parte deste laboratório.\n`); return 1; }
    else if (banco === undefined) banco = a;
  }
  if (!motor) { escrever(2, '[simulador] o banco deste laboratório ainda não carregou. Espere a mensagem de pronto e rode de novo.\n'); return 2; }
  const cluster = c.estado === 'running' && c.servico === 'postgres' ? clusterDe(c, disco) : null;
  if (!cluster) {
    escrever(2, `psql: error: ${SOQUETE}: No such file or directory\n\tIs the server running locally and accepting connections on that socket?\n`);
    return 2;
  }
  const nomeDoBanco = banco ?? usuario;
  const pid = novoPid(c);
  const recusa = usuario !== cluster.usuario ? `role "${usuario}" does not exist` : !cluster.bancos[nomeDoBanco] ? `database "${nomeDoBanco}" does not exist` : null;
  if (recusa) {
    escreverNoLog(d, c, pid, [`FATAL:  ${recusa}`]);
    escrever(2, `psql: error: ${SOQUETE}: FATAL:  ${recusa}\n`);
    return 2;
  }
  if (!cs.length && entrada === null) {
    escrever(2, '[simulador] o psql deste laboratório roda o que vem no -c ou pela entrada; o modo de conversa com o banco não faz parte dele.\n');
    return 1;
  }
  const sessao = new SessaoPg(motor, cluster, nomeDoBanco, usuario, { autocommit: true });
  const passos: Passo[] = cs.length
    ? cs.flatMap((x): Passo[] => (x.trim().startsWith('\\') ? [{ meta: x.trim() }] : comandos(x).map(sql => ({ sql }))))
    : roteiroDoPsql(entrada ?? '');
  let codigo = 0;
  for (const passo of passos) {
    /* O \restrict do pg_dump trava o psql contra comando escondido no arquivo: aceito em silêncio, como no psql 16.10 em diante. */
    if ('meta' in passo && /^\\(un)?restrict\s/.test(passo.meta)) continue;
    if ('copia' in passo) {
      try {
        escrever(1, `${sessao.copiar(passo.copia, passo.dados).tag}\n`);
      } catch (e) {
        if (!(e instanceof FalhaPg)) throw e;
        escrever(2, erroDoPsql(e.erro, passo.copia));
        codigo = 1;
      }
      escreverNoLog(d, c, pid, sessao.log.splice(0));
      continue;
    }
    const sql = 'meta' in passo ? passo.meta : passo.sql;
    if (sql === '\\dt') {
      const tabelas = cluster.bancos[nomeDoBanco].tabelas;
      if (!tabelas.length) { escrever(2, 'Did not find any relations.\n'); continue; }
      escrever(1, tabelaDoPsql(
        [{ nome: 'Schema', tipo: 'text' }, { nome: 'Name', tipo: 'text' }, { nome: 'Type', tipo: 'text' }, { nome: 'Owner', tipo: 'text' }],
        [...tabelas].sort((a, b) => a.nome.localeCompare(b.nome)).map(t => ['public', t.nome, 'table', t.dono]),
        'List of relations',
      ));
      continue;
    }
    if (sql.startsWith('\\')) { escrever(2, `[simulador] o comando ${sql.split(/\s/)[0]} do psql não faz parte deste laboratório.\n`); codigo = 1; continue; }
    try {
      const r = sessao.executar(sql);
      for (const a of r.avisos) escrever(2, `NOTICE:  ${a}\n`);
      if (r.colunas) escrever(1, tabelaDoPsql(r.colunas, r.linhas ?? []));
      if (r.tag && !/^SELECT/.test(r.tag)) escrever(1, `${r.tag}\n`);
    } catch (e) {
      if (!(e instanceof FalhaPg)) throw e;
      escrever(2, erroDoPsql(e.erro, sql));
      codigo = 1;
      if (cs.length) { escreverNoLog(d, c, pid, sessao.log.splice(0)); break; }
    }
    escreverNoLog(d, c, pid, sessao.log.splice(0));
  }
  sessao.rollback();
  gravar(d, c, disco);
  /*
    Com os comandos pela entrada, o psql segue depois do erro e sai com zero:
    é o restauro que diz "already exists" em metade das linhas e ainda assim
    termina como se tivesse dado certo. Só o -c para no erro e sai com um.
  */
  return cs.length ? codigo : 0;
}

function erroDoPsql(e: ErroPg, sql: string): string {
  let r = `${e.severidade}:  ${e.mensagem}\n`;
  if (e.posicao) r += posicaoDoErro(sql, e.posicao);
  if (e.detalhe) r += `DETAIL:  ${e.detalhe}\n`;
  if (e.contexto) r += `CONTEXT:  ${e.contexto}\n`;
  return r;
}

/**
 * O `pg_dump` de dentro do contêiner do banco: a cópia na saída, para o
 * `> backup.sql` do lado de fora guardar. Pelo soquete de dentro, sem senha,
 * como o `psql`; o papel e o banco precisam existir.
 */
export function pgDump(d: Docker, c: Container, args: string[], motor: MotorSqlJs | undefined, disco: DiscoDoContainer, escrever: (fd: 1 | 2, t: string) => void): number {
  let usuario = 'root';
  let banco: string | undefined;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-U' || a === '--username') usuario = args[++i] ?? '';
    else if (a.startsWith('-U') && a.length > 2) usuario = a.slice(2);
    else if (a === '-d' || a === '--dbname') banco = args[++i];
    else if (a.startsWith('-d') && a.length > 2) banco = a.slice(2);
    else if (a.startsWith('-')) { escrever(2, `[simulador] a opção ${a} do pg_dump não faz parte deste laboratório.\n`); return 1; }
    else banco = a;
  }
  if (!motor) { escrever(2, '[simulador] o banco deste laboratório ainda não carregou. Espere a mensagem de pronto e rode de novo.\n'); return 2; }
  const cluster = c.estado === 'running' && c.servico === 'postgres' ? clusterDe(c, disco) : null;
  if (!cluster) {
    escrever(2, `pg_dump: error: ${SOQUETE}: No such file or directory\n\tIs the server running locally and accepting connections on that socket?\n`);
    return 1;
  }
  const nomeDoBanco = banco ?? usuario;
  const recusa = usuario !== cluster.usuario ? `role "${usuario}" does not exist` : !cluster.bancos[nomeDoBanco] ? `database "${nomeDoBanco}" does not exist` : null;
  if (recusa) {
    escreverNoLog(d, c, novoPid(c), [`FATAL:  ${recusa}`]);
    escrever(2, `pg_dump: error: ${SOQUETE}: FATAL:  ${recusa}\n`);
    return 1;
  }
  d.semente = (Math.imul(d.semente, 1103515245) + 12345) >>> 0;
  escrever(1, despejo(motor, cluster, nomeDoBanco, chaveDoRestrict(d.semente)));
  return 0;
}
