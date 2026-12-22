import type { BancoSqlJs, MotorSqlJs } from './sqliteNoNode';

/**
 * O Postgres 16 da CC-IE002, por cima do SQLite do sql.js.
 *
 * A vereda não ensina SQL — a CC005 ensinou. O que ela mostra é o banco num
 * contêiner separado, achado pelo nome do serviço, com a senha que vem do
 * ambiente e os dados num volume. Para isso o banco precisa responder como o
 * Postgres responde nos lugares em que o aplicativo e o `psql` mostram
 * alguma coisa: a recusa da senha errada, a tabela que não existe com o
 * `LINE 1:` e o acento embaixo, a chave repetida com o DETAIL, e as linhas
 * que o servidor escreve no log de cada uma.
 *
 * O SQL roda no SQLite, que é o que o sql.js tem; o que é do Postgres e o
 * SQLite faz diferente é feito aqui antes de passar a ele:
 *
 * - **o SERIAL gasta o número mesmo quando a linha não entra.** A sequência
 *   do Postgres não volta atrás: o "Corda" recusado por repetido consome o 2,
 *   e o "Lona" seguinte fica com o 3. O SQLite reaproveitaria o número, e a
 *   tabela do `psql` sairia diferente da do clube;
 * - **o tipo confere o valor.** O SQLite guarda "muitas" numa coluna INTEGER
 *   sem reclamar; o Postgres recusa com "invalid input syntax for type
 *   integer", e é a mensagem que quem validou mal a entrada vai ver;
 * - **a transação aborta inteira no primeiro erro.** Depois de um erro, todo
 *   comando da mesma transação é recusado até o ROLLBACK — é o
 *   "current transaction is aborted" de quem apanhou a exceção e seguiu;
 * - **sem commit, nada fica.** O psycopg abre a transação sozinho, e a
 *   conexão fechada sem commit desfaz o que ela fez.
 */

export interface ColunaPg {
  nome: string;
  tipo: 'integer' | 'bigint' | 'smallint' | 'text' | 'character varying' | 'boolean' | 'numeric' | 'real' | 'date' | 'timestamp without time zone';
  serial: boolean;
  naoNulo: boolean;
  unica: boolean;
  chave: boolean;
  padrao?: string;
}

export interface TabelaPg { nome: string; colunas: ColunaPg[]; dono: string }

export interface BancoPg { tabelas: TabelaPg[]; sequencias: Record<string, number>; sqlite: string }

export interface ClusterPg { usuario: string; senha: string; banco: string; bancos: Record<string, BancoPg> }

export interface ErroPg {
  severidade: 'ERROR' | 'FATAL';
  /** O SQLSTATE: é por ele que o psycopg escolhe a classe da exceção. */
  codigo: string;
  mensagem: string;
  detalhe?: string;
  /** A posição do erro no comando, contada em caracteres a partir de 1. */
  posicao?: number;
  /** Onde, dentro do comando, o erro aconteceu: a linha do COPY. */
  contexto?: string;
}

export interface ColunaDoResultado { nome: string; tipo: string }

export interface ResultadoPg {
  colunas?: ColunaDoResultado[];
  linhas?: unknown[][];
  /** "INSERT 0 1", "SELECT 2", "CREATE TABLE". */
  tag: string;
  avisos: string[];
}

export class FalhaPg extends Error {
  constructor(public erro: ErroPg) { super(erro.mensagem); }
}

const falha = (e: ErroPg): never => { throw new FalhaPg(e); };

/* ── O cluster no disco ───────────────────────────────────────────────────── */

/** Lê o que o `initdb` deixou na pasta dos dados; o cluster da primeira versão não tinha bancos. */
export function lerCluster(texto: string): ClusterPg {
  const c = JSON.parse(texto) as Partial<ClusterPg> & { tabelas?: unknown };
  const banco = c.banco ?? 'postgres';
  const bancos = c.bancos ?? {};
  for (const n of new Set(['postgres', banco])) bancos[n] ??= { tabelas: [], sequencias: {}, sqlite: '' };
  return { usuario: c.usuario ?? 'postgres', senha: c.senha ?? '', banco, bancos };
}

export const escreverCluster = (c: ClusterPg) => JSON.stringify(c);

const paraBase64 = (b: Uint8Array) => {
  let s = '';
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(s);
};
const deBase64 = (t: string) => Uint8Array.from(atob(t), ch => ch.charCodeAt(0));

/** A entrada pela rede: o usuário, a senha e o banco, conferidos na ordem do Postgres. */
export function autenticar(c: ClusterPg, usuario: string, senha: string, banco: string): ErroPg | null {
  if (usuario !== c.usuario || senha !== c.senha) {
    return { severidade: 'FATAL', codigo: '28P01', mensagem: `password authentication failed for user "${usuario}"` };
  }
  if (!c.bancos[banco]) return { severidade: 'FATAL', codigo: '3D000', mensagem: `database "${banco}" does not exist` };
  return null;
}

/* ── O SQL ────────────────────────────────────────────────────────────────── */

type Token = { tipo: 'id' | 'idq' | 'str' | 'num' | 'param' | 'op' | 'fim'; texto: string; pos: number };

function tokens(sql: string): Token[] {
  const r: Token[] = [];
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (sql.startsWith('--', i)) { while (i < sql.length && sql[i] !== '\n') i++; continue; }
    const pos = i;
    if (ch === "'") {
      let t = '';
      i++;
      while (i < sql.length) {
        if (sql[i] === "'" && sql[i + 1] === "'") { t += "'"; i += 2; continue; }
        if (sql[i] === "'") break;
        t += sql[i++];
      }
      if (i >= sql.length) falha({ severidade: 'ERROR', codigo: '42601', mensagem: 'unterminated quoted string at or near "' + sql.slice(pos) + '"', posicao: pos + 1 });
      i++;
      r.push({ tipo: 'str', texto: t, pos });
      continue;
    }
    if (ch === '"') {
      const fim = sql.indexOf('"', i + 1);
      r.push({ tipo: 'idq', texto: sql.slice(i + 1, fim < 0 ? sql.length : fim), pos });
      i = fim < 0 ? sql.length : fim + 1;
      continue;
    }
    if (ch === '$' && /\d/.test(sql[i + 1] ?? '')) {
      let j = i + 1;
      while (/\d/.test(sql[j] ?? '')) j++;
      r.push({ tipo: 'param', texto: sql.slice(i, j), pos });
      i = j;
      continue;
    }
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(sql[i + 1] ?? ''))) {
      let j = i;
      while (/[\d.]/.test(sql[j] ?? '')) j++;
      r.push({ tipo: 'num', texto: sql.slice(i, j), pos });
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      while (/[A-Za-z0-9_$]/.test(sql[j] ?? '')) j++;
      r.push({ tipo: 'id', texto: sql.slice(i, j), pos });
      i = j;
      continue;
    }
    const dois = sql.slice(i, i + 2);
    if (['<=', '>=', '<>', '!=', '||', '::'].includes(dois)) { r.push({ tipo: 'op', texto: dois, pos }); i += 2; continue; }
    r.push({ tipo: 'op', texto: ch, pos });
    i++;
  }
  r.push({ tipo: 'fim', texto: '', pos: sql.length });
  return r;
}

/** O `public.` que o pg_dump põe na frente de tudo, tirado fora das aspas: é o único esquema que este banco tem. */
function semEsquemaPublico(sql: string): string {
  return sql.split("'").map((p, k) => (k % 2 ? p.replace(/^public\.(\w+)$/i, '$1') : p.replace(/\bpublic\.(?=["a-z_])/gi, ''))).join("'");
}

const nome = (t: Token) => (t.tipo === 'idq' ? t.texto : t.texto.toLowerCase());
const palavra = (t: Token | undefined, p: string) => t?.tipo === 'id' && t.texto.toUpperCase() === p;

const TIPOS: Record<string, ColunaPg['tipo']> = {
  serial: 'integer', bigserial: 'bigint', smallserial: 'smallint',
  integer: 'integer', int: 'integer', int4: 'integer', bigint: 'bigint', int8: 'bigint', smallint: 'smallint', int2: 'smallint',
  text: 'text', varchar: 'character varying', char: 'character varying', character: 'character varying',
  boolean: 'boolean', bool: 'boolean', numeric: 'numeric', decimal: 'numeric', real: 'real', float: 'real', date: 'date', timestamp: 'timestamp without time zone',
};

const INTEIROS = new Set(['integer', 'bigint', 'smallint']);
const FAIXA: Record<string, [number, number]> = {
  smallint: [-32768, 32767], integer: [-2147483648, 2147483647], bigint: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
};

function erroDeSintaxe(t: Token): never {
  return falha({ severidade: 'ERROR', codigo: '42601', mensagem: t.tipo === 'fim' ? 'syntax error at end of input' : `syntax error at or near "${t.tipo === 'str' ? `'${t.texto}'` : t.texto}"`, posicao: t.pos + 1 });
}

/* ── A sessão ─────────────────────────────────────────────────────────────── */

export interface OpcoesDaSessao { autocommit: boolean }

/**
 * Uma conexão aberta: o banco escolhido, a transação em andamento e o que o
 * servidor escreveu no log por causa dela.
 */
export class SessaoPg {
  private db: BancoSqlJs | null = null;
  private emTransacao = false;
  private abortada = false;
  /** O que o servidor escreve no log, linha a linha, sem a data. */
  log: string[] = [];

  constructor(private motor: MotorSqlJs, private cluster: ClusterPg, private banco: string, private usuario: string, public opcoes: OpcoesDaSessao) {}

  private get esquema(): BancoPg { return this.cluster.bancos[this.banco]; }

  private abrir(): BancoSqlJs {
    if (!this.db) {
      const b = this.esquema.sqlite;
      this.db = new this.motor.Database(b ? deBase64(b) : undefined);
    }
    return this.db;
  }

  private gravar() {
    if (this.db) this.esquema.sqlite = paraBase64(this.db.export());
  }

  private descartar() {
    this.db?.close();
    this.db = null;
  }

  commit(): string {
    if (!this.emTransacao) return 'COMMIT';
    const tag = this.abortada ? 'ROLLBACK' : 'COMMIT';
    if (!this.abortada) this.gravar();
    this.descartar();
    this.emTransacao = false;
    this.abortada = false;
    return tag;
  }

  rollback() {
    this.descartar();
    this.emTransacao = false;
    this.abortada = false;
  }

  /** Roda um comando; o erro sai como `FalhaPg`, e o que o servidor escreveria no log vai para `log`. */
  executar(sql: string, params: unknown[] = []): ResultadoPg {
    const texto = semEsquemaPublico(sql.trim().replace(/;\s*$/, ''));
    if (!texto) return { tag: 'EMPTY', avisos: [] };
    const ts = tokens(texto);
    const primeira = ts[0].texto.toUpperCase();
    if (['BEGIN', 'START'].includes(primeira)) { this.emTransacao = true; return { tag: 'BEGIN', avisos: [] }; }
    if (['COMMIT', 'END'].includes(primeira)) return { tag: this.commit(), avisos: [] };
    if (primeira === 'ROLLBACK') { this.rollback(); return { tag: 'ROLLBACK', avisos: [] }; }
    if (this.abortada) {
      const e: ErroPg = { severidade: 'ERROR', codigo: '25P02', mensagem: 'current transaction is aborted, commands ignored until end of transaction block' };
      this.registrar(e, sql);
      throw new FalhaPg(e);
    }
    if (!this.opcoes.autocommit) this.emTransacao = true;
    try {
      const r = this.comando(texto, ts, params);
      if (!this.emTransacao) { this.gravar(); this.descartar(); }
      return r;
    } catch (e) {
      if (!(e instanceof FalhaPg)) throw e;
      this.registrar(e.erro, sql);
      if (this.emTransacao) this.abortada = true; else this.descartar();
      throw e;
    }
  }

  private registrar(e: ErroPg, sql: string) {
    this.log.push(`${e.severidade}:  ${e.mensagem}${e.posicao ? ` at character ${e.posicao}` : ''}`);
    if (e.detalhe) this.log.push(`DETAIL:  ${e.detalhe}`);
    if (e.contexto) this.log.push(`CONTEXT:  ${e.contexto}`);
    this.log.push(`STATEMENT:  ${sql}`);
  }

  private tabela(t: Token): TabelaPg {
    const n = nome(t);
    const tab = this.esquema.tabelas.find(x => x.nome === n);
    if (!tab) falha({ severidade: 'ERROR', codigo: '42P01', mensagem: `relation "${n}" does not exist`, posicao: t.pos + 1 });
    return tab!;
  }

  private comando(sql: string, ts: Token[], params: unknown[]): ResultadoPg {
    const p = ts[0].texto.toUpperCase();
    if (p === 'CREATE' && palavra(ts[1], 'TABLE')) return this.criarTabela(ts);
    if (p === 'DROP' && palavra(ts[1], 'TABLE')) return this.apagarTabela(ts);
    if (p === 'INSERT') return this.inserir(ts, params);
    if (p === 'SET') return { tag: 'SET', avisos: [] };
    if (p === 'CREATE' && palavra(ts[1], 'SEQUENCE')) return this.criarSequencia(sql);
    if (p === 'ALTER' && palavra(ts[1], 'SEQUENCE')) return this.alterarSequencia(sql);
    if (p === 'ALTER' && palavra(ts[1], 'TABLE')) return this.alterarTabela(sql);
    if (p === 'ALTER' && (palavra(ts[1], 'USER') || palavra(ts[1], 'ROLE'))) return this.alterarUsuario(sql);
    if (p === 'SELECT' && /^SELECT\s+pg_catalog\.(set_config|setval)\s*\(/i.test(sql)) return this.doCatalogo(sql);
    if (['SELECT', 'UPDATE', 'DELETE', 'WITH'].includes(p)) return this.noSqlite(sql, ts, params);
    if (ts[0].tipo !== 'id') erroDeSintaxe(ts[0]);
    return falha({ severidade: 'ERROR', codigo: '42601', mensagem: `syntax error at or near "${ts[0].texto}"`, posicao: ts[0].pos + 1 });
  }

  /* ── O que o pg_dump escreve, para o psql poder ler de volta ─────────────── */

  /** Uma relação com esse nome já existe? Tabela, sequência e restrição dividem o mesmo espaço de nomes. */
  private relacaoExiste(n: string): boolean {
    return this.esquema.tabelas.some(t => t.nome === n) || n in this.esquema.sequencias || this.restricoes().some(r => r.nome === n);
  }

  private restricoes(): { nome: string; tabela: string }[] {
    return this.esquema.tabelas.flatMap(t => t.colunas.flatMap(c => (c.chave ? [{ nome: `${t.nome}_pkey`, tabela: t.nome }] : c.unica ? [{ nome: `${t.nome}_${c.nome}_key`, tabela: t.nome }] : [])));
  }

  private criarSequencia(sql: string): ResultadoPg {
    const m = /^CREATE\s+SEQUENCE\s+(IF\s+NOT\s+EXISTS\s+)?"?(\w+)"?/i.exec(sql);
    if (!m) return falha({ severidade: 'ERROR', codigo: '42601', mensagem: 'syntax error at or near "SEQUENCE"' });
    const n = m[2].toLowerCase();
    if (this.relacaoExiste(n)) {
      if (m[1]) return { tag: 'CREATE SEQUENCE', avisos: [`relation "${n}" already exists, skipping`] };
      falha({ severidade: 'ERROR', codigo: '42P07', mensagem: `relation "${n}" already exists` });
    }
    this.esquema.sequencias[n] = 0;
    return { tag: 'CREATE SEQUENCE', avisos: [] };
  }

  private alterarSequencia(sql: string): ResultadoPg {
    const n = (/^ALTER\s+SEQUENCE\s+"?(\w+)"?/i.exec(sql)?.[1] ?? '').toLowerCase();
    if (!(n in this.esquema.sequencias)) falha({ severidade: 'ERROR', codigo: '42P01', mensagem: `relation "${n}" does not exist` });
    return { tag: 'ALTER SEQUENCE', avisos: [] };
  }

  /*
   * ALTER USER nome [WITH] PASSWORD '...': a senha mora no cluster, e não no
   * ambiente. O POSTGRES_PASSWORD só vale para o initdb da primeira subida —
   * trocar o .env depois não muda o que o banco aceita, e é por este comando
   * que a senha de verdade muda. A tag é ALTER ROLE nos dois nomes, como no 16.
   */
  private alterarUsuario(sql: string): ResultadoPg {
    const m = /^ALTER\s+(?:USER|ROLE)\s+("?)(\w+)\1\s+(?:WITH\s+)?PASSWORD\s+'((?:[^']|'')*)'$/i.exec(sql);
    if (!m) return falha({ severidade: 'ERROR', codigo: '0A000', mensagem: '[simulador] este ALTER USER não faz parte deste laboratório: só a troca de senha, ALTER USER nome PASSWORD \'...\'' });
    const alvo = m[1] ? m[2] : m[2].toLowerCase();
    if (alvo !== this.cluster.usuario) return falha({ severidade: 'ERROR', codigo: '42704', mensagem: `role "${alvo}" does not exist` });
    this.cluster.senha = m[3].replace(/''/g, "'");
    return { tag: 'ALTER ROLE', avisos: [] };
  }

  /* ALTER TABLE [ONLY] tabela OWNER TO | ALTER COLUMN c SET DEFAULT nextval(...) | ADD CONSTRAINT n UNIQUE|PRIMARY KEY (c) */
  private alterarTabela(sql: string): ResultadoPg {
    const m = /^ALTER\s+TABLE\s+(?:ONLY\s+)?"?(\w+)"?\s+([\s\S]*)$/i.exec(sql);
    if (!m) return falha({ severidade: 'ERROR', codigo: '42601', mensagem: 'syntax error at end of input' });
    const tab = this.esquema.tabelas.find(t => t.nome === m[1].toLowerCase());
    if (!tab) return falha({ severidade: 'ERROR', codigo: '42P01', mensagem: `relation "${m[1].toLowerCase()}" does not exist` });
    const resto = m[2].trim();
    const coluna = (n: string): ColunaPg => {
      const c = tab.colunas.find(x => x.nome === n.toLowerCase());
      return c ?? falha({ severidade: 'ERROR', codigo: '42703', mensagem: `column "${n.toLowerCase()}" of relation "${tab.nome}" does not exist` });
    };
    if (/^OWNER\s+TO\s+/i.test(resto)) return { tag: 'ALTER TABLE', avisos: [] };
    const padrao = /^ALTER\s+COLUMN\s+"?(\w+)"?\s+SET\s+DEFAULT\s+nextval\('(\w+)'(?:::regclass)?\)$/i.exec(resto);
    if (padrao) {
      const c = coluna(padrao[1]);
      const seq = padrao[2].toLowerCase();
      if (!(seq in this.esquema.sequencias)) falha({ severidade: 'ERROR', codigo: '42P01', mensagem: `relation "${seq}" does not exist` });
      c.serial = true;
      return { tag: 'ALTER TABLE', avisos: [] };
    }
    const restricao = /^ADD\s+CONSTRAINT\s+"?(\w+)"?\s+(UNIQUE|PRIMARY\s+KEY)\s*\(\s*"?(\w+)"?\s*\)$/i.exec(resto);
    if (restricao) {
      const nomeR = restricao[1].toLowerCase();
      const chave = /^PRIMARY/i.test(restricao[2]);
      const c = coluna(restricao[3]);
      /* A segunda chave primária é recusada antes de o nome ser conferido, como no Postgres. */
      if (chave && tab.colunas.some(x => x.chave)) falha({ severidade: 'ERROR', codigo: '42P16', mensagem: `multiple primary keys for table "${tab.nome}" are not allowed` });
      if (this.relacaoExiste(nomeR)) falha({ severidade: 'ERROR', codigo: '42P07', mensagem: `relation "${nomeR}" already exists` });
      const st = this.abrir().prepare(`SELECT "${c.nome}" FROM "${tab.nome}" GROUP BY "${c.nome}" HAVING COUNT(*) > 1 LIMIT 1`);
      const repetido = st.step() ? st.get()[0] : undefined;
      st.free();
      if (repetido !== undefined && repetido !== null) {
        falha({ severidade: 'ERROR', codigo: '23505', mensagem: `could not create unique index "${nomeR}"`, detalhe: `Key (${c.nome})=(${String(repetido)}) is duplicated.` });
      }
      c.unica = true;
      if (chave) { c.chave = true; c.naoNulo = true; }
      return { tag: 'ALTER TABLE', avisos: [] };
    }
    return falha({ severidade: 'ERROR', codigo: '0A000', mensagem: `[simulador] este ALTER TABLE não faz parte deste laboratório: ${resto.split(/\s+/).slice(0, 3).join(' ')}` });
  }

  /** O set_config e o setval do catálogo, os dois que o pg_dump escreve. */
  private doCatalogo(sql: string): ResultadoPg {
    if (/set_config/i.test(sql)) return { tag: 'SELECT 1', colunas: [{ nome: 'set_config', tipo: 'text' }], linhas: [['']], avisos: [] };
    const m = /setval\s*\(\s*'(\w+)'\s*,\s*(\d+)\s*(?:,\s*(true|false)\s*)?\)/i.exec(sql);
    if (!m) return falha({ severidade: 'ERROR', codigo: '42601', mensagem: 'syntax error at end of input' });
    const seq = m[1].toLowerCase();
    if (!(seq in this.esquema.sequencias)) falha({ severidade: 'ERROR', codigo: '42P01', mensagem: `relation "${seq}" does not exist` });
    const n = Number(m[2]);
    /* Com o terceiro argumento falso, o próximo número é o próprio n, e não o seguinte. */
    this.esquema.sequencias[seq] = m[3]?.toLowerCase() === 'false' ? n - 1 : n;
    return { tag: 'SELECT 1', colunas: [{ nome: 'setval', tipo: 'bigint' }], linhas: [[n]], avisos: [] };
  }

  /**
   * O `COPY tabela (colunas) FROM stdin` do pg_dump, com as linhas que vêm
   * depois dele. É um comando só: a linha que falha leva as outras junto, e
   * o erro diz em que linha foi.
   */
  copiar(sql: string, dados: string[]): ResultadoPg {
    const texto = semEsquemaPublico(sql.trim().replace(/;\s*$/, ''));
    if (this.abortada) {
      const e: ErroPg = { severidade: 'ERROR', codigo: '25P02', mensagem: 'current transaction is aborted, commands ignored until end of transaction block' };
      this.registrar(e, sql);
      throw new FalhaPg(e);
    }
    if (!this.opcoes.autocommit) this.emTransacao = true;
    try {
      const m = /^COPY\s+"?(\w+)"?\s*\(([^)]*)\)\s+FROM\s+stdin$/i.exec(texto)
        ?? falha({ severidade: 'ERROR', codigo: '0A000', mensagem: '[simulador] o COPY deste laboratório é o que o pg_dump escreve: COPY tabela (colunas) FROM stdin' });
      const tab = this.esquema.tabelas.find(t => t.nome === m[1].toLowerCase())
        ?? falha({ severidade: 'ERROR', codigo: '42P01', mensagem: `relation "${m[1].toLowerCase()}" does not exist` });
      const cols = m[2].split(',').map(x => x.trim().replace(/"/g, ''));
      const ins = tokens(`INSERT INTO "${tab.nome}" (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${cols.map((_, k) => `$${k + 1}`).join(', ')})`);
      const fuga: Record<string, string> = { t: '\t', n: '\n', r: '\r', '\\': '\\' };
      dados.forEach((linha, k) => {
        const valores = linha.split('\t').map(v => (v === '\\N' ? null : v.replace(/\\(.)/g, (_, ch: string) => fuga[ch] ?? ch)));
        try {
          this.inserir(ins, valores);
        } catch (e) {
          if (e instanceof FalhaPg) e.erro.contexto = `COPY ${tab.nome}, line ${k + 1}`;
          throw e;
        }
      });
      if (!this.emTransacao) { this.gravar(); this.descartar(); }
      return { tag: `COPY ${dados.length}`, avisos: [] };
    } catch (e) {
      if (!(e instanceof FalhaPg)) throw e;
      this.registrar(e.erro, sql);
      if (this.emTransacao) this.abortada = true; else this.descartar();
      throw e;
    }
  }

  /* CREATE TABLE [IF NOT EXISTS] nome (coluna tipo restrições, ...) */
  private criarTabela(ts: Token[]): ResultadoPg {
    let i = 2;
    let seNaoExiste = false;
    if (palavra(ts[i], 'IF') && palavra(ts[i + 1], 'NOT') && palavra(ts[i + 2], 'EXISTS')) { seNaoExiste = true; i += 3; }
    const tn = ts[i++];
    if (tn.tipo !== 'id' && tn.tipo !== 'idq') erroDeSintaxe(tn);
    const nomeDaTabela = nome(tn);
    if (this.esquema.tabelas.some(t => t.nome === nomeDaTabela)) {
      if (seNaoExiste) return { tag: 'CREATE TABLE', avisos: [`relation "${nomeDaTabela}" already exists, skipping`] };
      falha({ severidade: 'ERROR', codigo: '42P07', mensagem: `relation "${nomeDaTabela}" already exists` });
    }
    if (ts[i].texto !== '(') erroDeSintaxe(ts[i]);
    i++;
    const colunas: ColunaPg[] = [];
    while (ts[i].tipo !== 'fim') {
      if (palavra(ts[i], 'PRIMARY') || palavra(ts[i], 'UNIQUE') || palavra(ts[i], 'CONSTRAINT') || palavra(ts[i], 'FOREIGN') || palavra(ts[i], 'CHECK')) {
        let fundo = 0;
        while (ts[i].tipo !== 'fim' && !(fundo === 0 && (ts[i].texto === ',' || ts[i].texto === ')'))) { if (ts[i].texto === '(') fundo++; if (ts[i].texto === ')') fundo--; i++; }
      } else {
        const cn = ts[i++];
        if (cn.tipo !== 'id' && cn.tipo !== 'idq') erroDeSintaxe(cn);
        const tt = ts[i++];
        const base = tt.texto.toLowerCase();
        if (!(base in TIPOS)) falha({ severidade: 'ERROR', codigo: '42704', mensagem: `type "${base}" does not exist`, posicao: tt.pos + 1 });
        const col: ColunaPg = { nome: nome(cn), tipo: TIPOS[base], serial: base.endsWith('serial'), naoNulo: base.endsWith('serial'), unica: false, chave: false };
        if (palavra(ts[i], 'VARYING')) i++;
        if (ts[i].texto === '(') { while (ts[i].texto !== ')' && ts[i].tipo !== 'fim') i++; i++; }
        let fundo = 0;
        while (ts[i].tipo !== 'fim' && !(fundo === 0 && (ts[i].texto === ',' || ts[i].texto === ')'))) {
          const t = ts[i];
          if (t.texto === '(') fundo++;
          if (t.texto === ')') fundo--;
          if (fundo === 0) {
            if (palavra(t, 'PRIMARY')) { col.chave = true; col.naoNulo = true; col.unica = true; }
            else if (palavra(t, 'NOT') && palavra(ts[i + 1], 'NULL')) { col.naoNulo = true; i++; }
            else if (palavra(t, 'UNIQUE')) col.unica = true;
            else if (palavra(t, 'DEFAULT')) col.padrao = ts[i + 1]?.tipo === 'str' ? `'${ts[i + 1].texto.replace(/'/g, "''")}'` : ts[i + 1]?.texto;
          }
          i++;
        }
        colunas.push(col);
      }
      if (ts[i].texto === ',') { i++; continue; }
      if (ts[i].texto === ')') { i++; break; }
      erroDeSintaxe(ts[i]);
    }
    if (ts[i].tipo !== 'fim') erroDeSintaxe(ts[i]);
    const db = this.abrir();
    const ddl = colunas.map(c => {
      const tipo = INTEIROS.has(c.tipo) || c.tipo === 'boolean' ? 'INTEGER' : c.tipo === 'numeric' || c.tipo === 'real' ? 'REAL' : 'TEXT';
      const padrao = c.padrao && !/^now|current_timestamp/i.test(c.padrao) ? ` DEFAULT ${/^(true|false)$/i.test(c.padrao) ? (c.padrao.toLowerCase() === 'true' ? 1 : 0) : c.padrao}` : '';
      return `"${c.nome}" ${tipo}${c.chave ? ' PRIMARY KEY' : ''}${c.naoNulo && !c.chave ? ' NOT NULL' : ''}${c.unica && !c.chave ? ' UNIQUE' : ''}${padrao}`;
    }).join(', ');
    db.exec(`CREATE TABLE "${nomeDaTabela}" (${ddl})`);
    this.esquema.tabelas.push({ nome: nomeDaTabela, colunas, dono: this.usuario });
    for (const c of colunas) if (c.serial) this.esquema.sequencias[`${nomeDaTabela}_${c.nome}_seq`] ??= 0;
    return { tag: 'CREATE TABLE', avisos: [] };
  }

  private apagarTabela(ts: Token[]): ResultadoPg {
    let i = 2;
    let seExiste = false;
    if (palavra(ts[i], 'IF') && palavra(ts[i + 1], 'EXISTS')) { seExiste = true; i += 2; }
    const tn = ts[i];
    const n = nome(tn);
    if (!this.esquema.tabelas.some(t => t.nome === n)) {
      if (seExiste) return { tag: 'DROP TABLE', avisos: [`table "${n}" does not exist, skipping`] };
      this.tabela(tn);
    }
    this.abrir().exec(`DROP TABLE "${n}"`);
    this.esquema.tabelas = this.esquema.tabelas.filter(t => t.nome !== n);
    return { tag: 'DROP TABLE', avisos: [] };
  }

  /** O valor de um literal do INSERT, conferido contra o tipo da coluna. */
  private valor(t: Token, params: unknown[], col: ColunaPg): unknown {
    let v: unknown;
    if (t.tipo === 'param') v = params[Number(t.texto.slice(1)) - 1];
    else if (t.tipo === 'str') v = t.texto;
    else if (t.tipo === 'num') v = Number(t.texto);
    else if (palavra(t, 'NULL')) v = null;
    else if (palavra(t, 'TRUE')) v = true;
    else if (palavra(t, 'FALSE')) v = false;
    else erroDeSintaxe(t);
    if (v === null || v === undefined) return null;
    if (INTEIROS.has(col.tipo)) {
      /*
        O número que não cabe no tipo é recusado, e o texto do erro depende
        de como ele chegou: o literal e o parâmetro numérico dizem só
        "integer out of range"; o texto convertido diz o valor e a posição.
        É o código de barras digitado no campo da quantidade.
      */
      const [min, max] = FAIXA[col.tipo];
      if (typeof v === 'number' && Number.isInteger(v)) {
        if (v < min || v > max) falha({ severidade: 'ERROR', codigo: '22003', mensagem: `${col.tipo} out of range` });
        return v;
      }
      if (typeof v === 'string' && /^\s*-?\d+\s*$/.test(v)) {
        const n = Number(v);
        if (n < min || n > max) falha({ severidade: 'ERROR', codigo: '22003', mensagem: `value "${v}" is out of range for type ${col.tipo}`, posicao: t.tipo === 'param' ? undefined : t.pos + 1 });
        return n;
      }
      if (typeof v === 'boolean') falha({ severidade: 'ERROR', codigo: '42804', mensagem: `column "${col.nome}" is of type ${col.tipo} but expression is of type boolean`, posicao: t.pos + 1 });
      falha({ severidade: 'ERROR', codigo: '22P02', mensagem: `invalid input syntax for type ${col.tipo}: "${String(v)}"`, posicao: t.tipo === 'param' ? undefined : t.pos + 1 });
    }
    if (col.tipo === 'boolean') return v === true || v === 't' || v === 'true' || v === 1 ? 1 : 0;
    return typeof v === 'boolean' ? String(v) : v;
  }

  /* INSERT INTO tabela [(colunas)] VALUES (...), (...) [RETURNING ...] */
  private inserir(ts: Token[], params: unknown[]): ResultadoPg {
    if (!palavra(ts[1], 'INTO')) erroDeSintaxe(ts[1]);
    const tab = this.tabela(ts[2]);
    let i = 3;
    let alvo = tab.colunas;
    if (ts[i].texto === '(') {
      alvo = [];
      i++;
      while (ts[i].texto !== ')') {
        const cn = ts[i];
        const col = tab.colunas.find(c => c.nome === nome(cn));
        if (!col) falha({ severidade: 'ERROR', codigo: '42703', mensagem: `column "${nome(cn)}" of relation "${tab.nome}" does not exist`, posicao: cn.pos + 1 });
        alvo.push(col!);
        i++;
        if (ts[i].texto === ',') i++;
      }
      i++;
    }
    if (!palavra(ts[i], 'VALUES')) erroDeSintaxe(ts[i]);
    i++;
    const db = this.abrir();
    const inseridos: Record<string, unknown>[] = [];
    while (ts[i].texto === '(') {
      i++;
      const lidos: Token[] = [];
      while (ts[i].texto !== ')') {
        if (ts[i].tipo === 'fim') erroDeSintaxe(ts[i]);
        if (ts[i].texto === '-' && ts[i + 1]?.tipo === 'num') { lidos.push({ ...ts[i + 1], texto: `-${ts[i + 1].texto}`, pos: ts[i].pos }); i += 2; } else lidos.push(ts[i++]);
        if (ts[i].texto === ',') i++;
      }
      i++;
      if (lidos.length > alvo.length) falha({ severidade: 'ERROR', codigo: '42601', mensagem: 'INSERT has more expressions than target columns', posicao: lidos[alvo.length].pos + 1 });
      const linha: Record<string, unknown> = {};
      const explicitos = new Set<string>();
      lidos.forEach((t, k) => {
        if (palavra(t, 'DEFAULT')) return;
        linha[alvo[k].nome] = this.valor(t, params, alvo[k]);
        explicitos.add(alvo[k].nome);
      });
      /* A sequência anda antes de qualquer conferência, e não volta: é o número que a linha recusada gastou. */
      for (const c of tab.colunas) {
        if (c.serial && !explicitos.has(c.nome)) {
          const seq = `${tab.nome}_${c.nome}_seq`;
          this.cluster.bancos[this.banco].sequencias[seq] = (this.esquema.sequencias[seq] ?? 0) + 1;
          linha[c.nome] = this.esquema.sequencias[seq];
        } else if (!explicitos.has(c.nome)) {
          linha[c.nome] = c.padrao === undefined || /^null$/i.test(c.padrao) ? null : /^(true|false)$/i.test(c.padrao) ? (c.padrao.toLowerCase() === 'true' ? 1 : 0) : /^'/.test(c.padrao) ? c.padrao.slice(1, -1).replace(/''/g, "'") : /^-?\d+(\.\d+)?$/.test(c.padrao) ? Number(c.padrao) : null;
        }
      }
      const mostrar = () => tab.colunas.map(c => (linha[c.nome] === null || linha[c.nome] === undefined ? 'null' : c.tipo === 'boolean' ? (linha[c.nome] ? 't' : 'f') : String(linha[c.nome]))).join(', ');
      for (const c of tab.colunas) {
        if (c.naoNulo && (linha[c.nome] === null || linha[c.nome] === undefined)) {
          falha({ severidade: 'ERROR', codigo: '23502', mensagem: `null value in column "${c.nome}" of relation "${tab.nome}" violates not-null constraint`, detalhe: `Failing row contains (${mostrar()}).` });
        }
      }
      for (const c of tab.colunas) {
        if (!c.unica || linha[c.nome] === null) continue;
        const st = db.prepare(`SELECT 1 FROM "${tab.nome}" WHERE "${c.nome}" = ?`);
        st.bind([linha[c.nome]]);
        const existe = st.step();
        st.free();
        if (existe) {
          const restricao = c.chave ? `${tab.nome}_pkey` : `${tab.nome}_${c.nome}_key`;
          falha({ severidade: 'ERROR', codigo: '23505', mensagem: `duplicate key value violates unique constraint "${restricao}"`, detalhe: `Key (${c.nome})=(${String(linha[c.nome])}) already exists.` });
        }
      }
      const nomes = tab.colunas.map(c => c.nome);
      const st = db.prepare(`INSERT INTO "${tab.nome}" (${nomes.map(n => `"${n}"`).join(', ')}) VALUES (${nomes.map(() => '?').join(', ')})`);
      st.bind(nomes.map(n => (linha[n] === undefined ? null : linha[n])));
      st.step();
      st.free();
      inseridos.push(linha);
      if (ts[i].texto === ',') i++;
    }
    let colunas: ColunaDoResultado[] | undefined;
    let linhas: unknown[][] | undefined;
    if (palavra(ts[i], 'RETURNING')) {
      i++;
      const pedidas: ColunaPg[] = [];
      while (ts[i].tipo !== 'fim') {
        if (ts[i].texto === '*') pedidas.push(...tab.colunas);
        else if (ts[i].texto !== ',') {
          const col = tab.colunas.find(c => c.nome === nome(ts[i]));
          if (!col) falha({ severidade: 'ERROR', codigo: '42703', mensagem: `column "${nome(ts[i])}" does not exist`, posicao: ts[i].pos + 1 });
          pedidas.push(col!);
        }
        i++;
      }
      colunas = pedidas.map(c => ({ nome: c.nome, tipo: c.tipo }));
      linhas = inseridos.map(l => pedidas.map(c => (c.tipo === 'boolean' && l[c.nome] !== null ? !!l[c.nome] : l[c.nome])));
    } else if (ts[i].tipo !== 'fim') erroDeSintaxe(ts[i]);
    return { tag: `INSERT 0 ${inseridos.length}`, colunas, linhas, avisos: [] };
  }

  /** SELECT, UPDATE e DELETE vão ao SQLite, depois de conferir as tabelas que citam e o tipo do que gravam. */
  private noSqlite(sql: string, ts: Token[], params: unknown[]): ResultadoPg {
    const tabelas: TabelaPg[] = [];
    for (let k = 0; k < ts.length - 1; k++) {
      const t = ts[k];
      if (palavra(t, 'FROM') || palavra(t, 'JOIN') || (palavra(t, 'UPDATE') && k === 0) || palavra(t, 'INTO')) {
        const alvo = ts[k + 1];
        if (alvo.tipo === 'id' || alvo.tipo === 'idq') tabelas.push(this.tabela(alvo));
      }
    }
    const primeira = ts[0].texto.toUpperCase();
    if (primeira === 'UPDATE') {
      for (let k = 0; k < ts.length - 2; k++) {
        if (ts[k + 1].texto !== '=' || !(ts[k].tipo === 'id' || ts[k].tipo === 'idq')) continue;
        const col = tabelas[0]?.colunas.find(c => c.nome === nome(ts[k]));
        if (col && (ts[k + 2].tipo === 'str' || ts[k + 2].tipo === 'param')) this.valor(ts[k + 2], params, col);
      }
    }
    /* O SQLite entende ?NNN no lugar do $N, e TRUE e FALSE como 1 e 0; o resto do comando passa como veio. */
    let traduzido = '';
    let ult = 0;
    const ligacoes: unknown[] = [];
    for (const t of ts) {
      if (t.tipo !== 'param' && !(t.tipo === 'id' && /^(true|false|ilike|now)$/i.test(t.texto))) continue;
      traduzido += sql.slice(ult, t.pos);
      if (t.tipo === 'param') { ligacoes.push(params[Number(t.texto.slice(1)) - 1] ?? null); traduzido += `?${ligacoes.length}`; }
      else if (/^ilike$/i.test(t.texto)) traduzido += 'LIKE';
      else if (/^now$/i.test(t.texto)) traduzido += 'CURRENT_TIMESTAMP --';
      else traduzido += t.texto.toLowerCase() === 'true' ? '1' : '0';
      ult = t.pos + t.texto.length;
    }
    traduzido += sql.slice(ult);
    const db = this.abrir();
    let st;
    try {
      st = db.prepare(traduzido);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const coluna = /no such column: (\S+)/.exec(msg);
      if (coluna) {
        const t = ts.find(x => (x.tipo === 'id' || x.tipo === 'idq') && nome(x) === coluna[1].toLowerCase().replace(/^.*\./, ''));
        falha({ severidade: 'ERROR', codigo: '42703', mensagem: `column "${coluna[1].toLowerCase()}" does not exist`, posicao: t ? t.pos + 1 : undefined });
      }
      const perto = /near "([^"]*)"/.exec(msg);
      const t = perto ? ts.find(x => x.texto === perto[1]) : undefined;
      return falha({ severidade: 'ERROR', codigo: '42601', mensagem: t ? `syntax error at or near "${t.texto}"` : 'syntax error at end of input', posicao: t ? t.pos + 1 : sql.length + 1 });
    }
    const valores = ligacoes.map(v => (typeof v === 'boolean' ? (v ? 1 : 0) : v === undefined ? null : v));
    if (valores.length) st.bind(valores);
    const nomes = st.getColumnNames();
    const linhas: unknown[][] = [];
    try {
      while (st.step()) linhas.push(st.get());
    } catch (e) {
      st.free();
      const msg = e instanceof Error ? e.message : String(e);
      const unica = /UNIQUE constraint failed: (\w+)\.(\w+)/.exec(msg);
      if (unica) falha({ severidade: 'ERROR', codigo: '23505', mensagem: `duplicate key value violates unique constraint "${unica[1]}_${unica[2]}_key"` });
      const nula = /NOT NULL constraint failed: (\w+)\.(\w+)/.exec(msg);
      if (nula) falha({ severidade: 'ERROR', codigo: '23502', mensagem: `null value in column "${nula[2]}" of relation "${nula[1]}" violates not-null constraint` });
      throw e;
    }
    st.free();
    if (primeira === 'UPDATE' || primeira === 'DELETE') return { tag: `${primeira} ${db.getRowsModified()}`, avisos: [] };
    const tipoDe = (n: string, k: number): string => {
      const baixo = n.toLowerCase();
      for (const t of tabelas) { const c = t.colunas.find(x => x.nome === baixo); if (c) return c.tipo; }
      if (/^count\(/i.test(n)) return 'bigint';
      const v = linhas.find(l => l[k] !== null)?.[k];
      return typeof v === 'number' ? (Number.isInteger(v) ? 'integer' : 'numeric') : 'text';
    };
    const colunas = nomes.map((n, k) => ({ nome: /^count\(/i.test(n) ? 'count' : n.toLowerCase(), tipo: tipoDe(n, k) }));
    const convertidas = linhas.map(l => l.map((v, k) => (colunas[k].tipo === 'boolean' && v !== null ? !!v : v)));
    return { colunas, linhas: convertidas, tag: `SELECT ${linhas.length}`, avisos: [] };
  }

  /** O `\dt` do psql: as tabelas do banco, com o dono. */
  tabelas(): TabelaPg[] { return [...this.esquema.tabelas].sort((a, b) => (a.nome < b.nome ? -1 : 1)); }
}

/* ── O psql ───────────────────────────────────────────────────────────────── */

const DIREITA = new Set(['integer', 'bigint', 'smallint', 'numeric', 'real']);

/** Um valor como o psql o escreve: o booleano é "t" ou "f", e o nulo é vazio. */
function textoDoValor(v: unknown, tipo: string): string {
  if (v === null || v === undefined) return '';
  if (tipo === 'boolean') return v ? 't' : 'f';
  return String(v);
}

/** A tabela alinhada do psql: o cabeçalho centrado, o número à direita, o texto à esquerda. */
export function tabelaDoPsql(colunas: ColunaDoResultado[], linhas: unknown[][], titulo?: string): string {
  const textos = linhas.map(l => l.map((v, k) => textoDoValor(v, colunas[k].tipo)));
  const largs = colunas.map((c, k) => Math.max([...c.nome].length, ...textos.map(l => [...l[k]].length)));
  const centro = (t: string, w: number) => {
    const sobra = w - [...t].length;
    const esq = Math.floor(sobra / 2);
    return ' '.repeat(esq) + t + ' '.repeat(sobra - esq);
  };
  let r = '';
  if (titulo) {
    const total = largs.reduce((a, b) => a + b, 0) + 3 * (largs.length - 1) + 2;
    r += `${' '.repeat(Math.max(0, Math.floor((total - titulo.length) / 2)))}${titulo}\n`;
  }
  r += `${colunas.map((c, k) => ` ${centro(c.nome, largs[k])} `).join('|')}\n`;
  r += `${largs.map(w => '-'.repeat(w + 2)).join('+')}\n`;
  /* Na linha de dados a última coluna não leva o espaço do fim, nem o preenchimento à direita: só o cabeçalho os tem. */
  const ultima = colunas.length - 1;
  for (const l of textos) {
    r += `${l.map((t, k) => {
      const direita = DIREITA.has(colunas[k].tipo);
      if (k === ultima) return ` ${direita ? t.padStart(largs[k]) : t}`;
      return ` ${direita ? t.padStart(largs[k]) : t.padEnd(largs[k])} `;
    }).join('|')}\n`;
  }
  r += `(${linhas.length} ${linhas.length === 1 ? 'row' : 'rows'})\n\n`;
  return r;
}

/**
 * A linha do erro com o acento embaixo, como a libpq a monta: com mais de
 * sessenta colunas ela é cortada, primeiro pela direita, deixando dez depois
 * do acento, e o corte vira "...".
 */
export function posicaoDoErro(sql: string, posicao: number): string {
  const loc = posicao - 1;
  const linhasAntes = sql.slice(0, loc).split('\n');
  const numero = linhasAntes.length;
  const inicio = loc - linhasAntes[linhasAntes.length - 1].length;
  let fim = sql.indexOf('\n', loc);
  if (fim < 0) fim = sql.length;
  let ibeg = inicio;
  let iend = fim;
  let corteEsq = false;
  let corteDir = false;
  const DISPLAY = 60;
  const MINDIR = 10;
  if (iend - ibeg > DISPLAY) {
    if (loc - ibeg + MINDIR < DISPLAY) {
      while (iend - ibeg > DISPLAY) iend--;
      corteDir = true;
    } else {
      while (loc + MINDIR < iend) { iend--; corteDir = true; }
      while (iend - ibeg > DISPLAY) { ibeg++; corteEsq = true; }
    }
  }
  const prefixo = `LINE ${numero}: ${corteEsq ? '...' : ''}`;
  return `${prefixo}${sql.slice(ibeg, iend)}${corteDir ? '...' : ''}\n${' '.repeat(prefixo.length + loc - ibeg)}^\n`;
}

/** O erro como o psql e o psycopg o mostram: a mensagem, o DETAIL e a linha com o acento. */
export function mensagemDoErro(e: ErroPg, sql: string): string {
  /* A ordem é a da libpq: a linha com o acento vem antes do DETAIL. */
  let r = e.mensagem;
  if (e.posicao) r += `\n${posicaoDoErro(sql, e.posicao).replace(/\n$/, '')}`;
  if (e.detalhe) r += `\nDETAIL:  ${e.detalhe}`;
  return r;
}
