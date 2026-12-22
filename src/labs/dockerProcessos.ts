import { comandoDoCaddy } from './caddySimulado';
import { executarArgv } from './bashSimulado';
import {
  absoluto, acharSh, arquivoSh, clonarNo, pastaSh, porNo, tirarNo, type NoSh, type Sistema,
} from './bashSistema';
import type { Fds, Shell } from './bashExecucao';
import { UTILITARIOS } from './bashUtilitarios';
import type { Container, Docker, Linha } from './dockerEstado';
import { TEXTO_DO_HELLO, versaoDoPython } from './dockerImagens';
import { aceita, pgDump, ponteDoBanco, psql, type DiscoDoContainer } from './dockerBanco';
import { pacotesInstalados, pipNoContainer } from './dockerPip';
import type { MotorSqlJs } from './sqliteNoNode';
import { atenderNoContainer, rodarPythonNoContainer, raizValida, type PythonDoContainer } from './pythonNoContainer';

/**
 * Os programas de dentro de um contêiner da CC-IE002.
 *
 * Cada contêiner vê o disco da imagem, com a camada dele por cima e as
 * montagens no lugar: o volume em `/app/dados` é o volume, e não uma pasta do
 * contêiner. É isso que o requisito 5.4 inteiro mostra — apagar o contêiner
 * apaga a camada dele, e o volume fica.
 *
 * Quem roda o quê:
 *
 * - **o `python`** é o CPython do Pyodide (`pythonNoContainer.ts`), também
 *   quando é chamado de dentro de um `sh -c`;
 * - **o shell e os programas do coreutils** são o bash da CC-IE001, que já é
 *   conferido contra o GNU — e o `/bin/sh` de uma Debian é o dash, como o do
 *   cron;
 * - **o `/hello`** escreve o texto do hello-world;
 * - **o nginx e o Postgres** não terminam: o contêiner fica de pé, servindo,
 *   e quem fala com eles é `dockerServicos.ts`.
 *
 * O programa que a Debian tem e o simulador não roda responde em português,
 * com `[simulador]`, e não com o "executable file not found" de um programa
 * que não existe: os dois erros ensinam coisas diferentes.
 */

/* Os programas que uma Debian slim traz e o simulador não roda. */
const DA_DEBIAN_NAO_SIMULADOS = new Set(['apt-get', 'apt', 'dpkg', 'more', 'uname', 'du', 'df', 'tar', 'gzip', 'id', 'mount', 'chown', 'ln', 'stat', 'kill', 'nohup', 'su', 'login', 'passwd', 'useradd', 'groupadd', 'zcat', 'gunzip', 'dmesg', 'perl']);

/* Os comandos de dentro do bash que a Debian também tem como programa, em `/usr/bin`. */
const TAMBEM_PROGRAMA = new Set(['echo', 'printf', 'pwd', 'true', 'false', 'test', '[', 'kill']);

const NOMES_DO_PYTHON = new Set(['python', 'python3', 'python3.12']);
const NOMES_DO_PIP = new Set(['pip', 'pip3', 'pip3.12']);

/** As pastas de primeiro nível que são do sistema: o Python não as recebe. */
const DO_SISTEMA = new Set(['bin', 'boot', 'dev', 'etc', 'lib', 'lib64', 'proc', 'run', 'sbin', 'sys', 'usr', 'var']);

export interface Execucao {
  linhas: Linha[];
  codigo: number;
  /** O programa não terminou e o contêiner ficou de pé. */
  servindo?: 'nginx' | 'postgres' | 'sleep' | 'python' | 'caddy';
  /** O servidor do Python: onde ele ficou ouvindo. */
  ouve?: { endereco: string; porta: number };
  acordaEm?: number;
  /** O executável não existe: o contêiner fica "Created", e o código é 127. */
  naoAchou?: string;
}

export interface Contexto {
  python: PythonDoContainer | null;
  /** O SQLite do sql.js, que é o motor do Postgres simulado. */
  sqlite?: MotorSqlJs;
}

/** O disco de um contêiner com os volumes no lugar, para quem não pode importar este arquivo. */
export const discoDe = (d: Docker): DiscoDoContainer => ({ ver: c => visaoDoContainer(d, c), guardar: (c, sis) => guardarVisao(d, c, sis) });

const escreverEm = (linhas: Linha[]) => (fd: 1 | 2, texto: string) => {
  if (!texto) return;
  const ult = linhas[linhas.length - 1];
  if (ult && ult.fd === fd) ult.texto += texto; else linhas.push({ fd, texto });
};

/* ── A visão do contêiner: o disco dele com as montagens no lugar ─────────── */

export function visaoDoContainer(d: Docker, c: Container): Sistema {
  const sis: Sistema = { disco: clonarNo(c.disco), usuario: 'root', agora: d.agora, crontab: null, correio: [] };
  for (const m of c.montagens) {
    const origem = m.tipo === 'volume'
      ? d.volumes.find(v => v.nome === m.origem)?.dados
      : acharSh(d.host.disco, m.origem);
    garantirPasta(sis, m.destino);
    porNo(sis, m.destino, origem ? clonarNo(origem) : pastaSh({}, d.agora));
  }
  sis.disco.filhos!['.dockerenv'] = arquivoSh('', c.criado, 0o755);
  return sis;
}

/** Devolve às montagens o que o programa deixou nelas, e ao contêiner o resto. */
export function guardarVisao(d: Docker, c: Container, sis: Sistema) {
  for (const m of [...c.montagens].reverse()) {
    const no = acharSh(sis.disco, m.destino);
    if (no) {
      if (m.tipo === 'volume') {
        const v = d.volumes.find(x => x.nome === m.origem);
        if (v) v.dados = clonarNo(no);
      } else {
        porNo(d.host, m.origem, clonarNo(no));
      }
    }
    tirarNo(sis, m.destino);
    garantirPasta(sis, m.destino);
  }
  delete sis.disco.filhos!['.dockerenv'];
  c.disco = sis.disco;
}

export function garantirPasta(sis: Sistema, caminho: string) {
  let atual = '';
  for (const p of caminho.split('/').filter(Boolean)) {
    atual += `/${p}`;
    const no = acharSh(sis.disco, atual);
    if (!no) porNo(sis, atual, pastaSh({}, sis.agora));
  }
}

/* ── O ambiente ───────────────────────────────────────────────────────────── */

export function ambienteDoContainer(c: Container): Record<string, string> {
  const env: Record<string, string> = {};
  for (const e of c.env) {
    const i = e.indexOf('=');
    if (i > 0) env[e.slice(0, i)] = e.slice(i + 1);
  }
  const ordenado: Record<string, string> = {};
  if ('PATH' in env) ordenado.PATH = env.PATH;
  ordenado.HOSTNAME = c.id.slice(0, 12);
  for (const [k, v] of Object.entries(env)) if (k !== 'PATH') ordenado[k] = v;
  ordenado.HOME ??= '/root';
  return ordenado;
}

/* ── O python ─────────────────────────────────────────────────────────────── */

/** As pastas que o Python recebe: as que não são do sistema, mais o lugar de trabalho. */
function raizesDoPython(sis: Sistema, cwd: string): string[] {
  const raizes = Object.keys(sis.disco.filhos ?? {})
    .filter(n => !DO_SISTEMA.has(n) && sis.disco.filhos![n].tipo === 'pasta')
    .map(n => `/${n}`);
  const primeira = `/${cwd.split('/').filter(Boolean)[0] ?? ''}`;
  if (primeira !== '/' && !raizes.includes(primeira) && raizValida(primeira)) raizes.push(primeira);
  return raizes.filter(raizValida);
}

function arquivosDasRaizes(sis: Sistema, raizes: string[]) {
  const arquivos: Record<string, string> = {};
  const binarios: Record<string, Uint8Array> = {};
  const visitar = (no: NoSh, caminho: string) => {
    if (no.tipo === 'arquivo') {
      if (no.binario) binarios[caminho] = Uint8Array.from(no.conteudo ?? '', ch => ch.charCodeAt(0));
      else arquivos[caminho] = no.conteudo ?? '';
      return;
    }
    for (const [n, f] of Object.entries(no.filhos ?? {})) visitar(f, `${caminho}/${n}`);
  };
  for (const r of raizes) { const no = acharSh(sis.disco, r); if (no) visitar(no, r); }
  /* O arquivo solto na raiz — o COPY sem WORKDIR — também é do contêiner, e o programa o abre por "/app.py". */
  const soltos = soltosNaRaiz(sis);
  for (const n of soltos) visitar(sis.disco.filhos![n], `/${n}`);
  return { arquivos, binarios, soltos: soltos.map(n => `/${n}`) };
}

function soltosNaRaiz(sis: Sistema): string[] {
  return Object.entries(sis.disco.filhos ?? {}).filter(([n, no]) => no.tipo === 'arquivo' && n !== '.dockerenv').map(([n]) => n);
}

function devolverRaizes(sis: Sistema, raizes: string[], arquivos: Record<string, string>, binarios: Record<string, Uint8Array>) {
  const antes = new Map<string, NoSh>();
  for (const r of raizes) {
    const no = acharSh(sis.disco, r);
    if (no) coletarPastas(no, r, antes);
  }
  for (const n of soltosNaRaiz(sis)) antes.set(`/${n}`, sis.disco.filhos![n]);
  for (const r of raizes) { tirarNo(sis, r); porNo(sis, r, pastaSh({}, sis.agora)); }
  for (const [caminho, no] of antes) {
    if (no.tipo === 'pasta') { garantirPasta(sis, caminho); const p = acharSh(sis.disco, caminho); if (p) { p.modo = no.modo; p.mtime = no.mtime; } }
  }
  const por = (caminho: string, no: NoSh) => {
    const parte = caminho.slice(0, caminho.lastIndexOf('/')) || '/';
    garantirPasta(sis, parte);
    const velho = antes.get(caminho);
    if (velho && velho.tipo === 'arquivo' && velho.conteudo === no.conteudo && !!velho.binario === !!no.binario) porNo(sis, caminho, velho);
    else porNo(sis, caminho, { ...no, modo: velho?.modo ?? 0o644 });
  };
  for (const [c, t] of Object.entries(arquivos)) por(c, arquivoSh(t, sis.agora));
  for (const [c, b] of Object.entries(binarios)) {
    let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
    por(c, { ...arquivoSh(s, sis.agora), binario: true });
  }
}

function coletarPastas(no: NoSh, caminho: string, mapa: Map<string, NoSh>) {
  mapa.set(caminho, no);
  if (no.tipo === 'pasta') for (const [n, f] of Object.entries(no.filhos ?? {})) coletarPastas(f, `${caminho}/${n}`, mapa);
}

/**
 * Os nomes que o contêiner acha na rede: os vizinhos pelo nome do serviço e
 * do contêiner, que é o DNS que a rede de um projeto do compose dá. Na bridge
 * de fábrica ninguém tem nome — é por isso que dois \`docker run\` não se
 * acham pelo nome, e dois serviços do mesmo compose se acham.
 */
export function nomesDaRede(d: Docker, c: Container): Record<string, string> {
  const hosts: Record<string, string> = { localhost: '127.0.0.1' };
  const meu = c.redes?.[0]?.ip;
  if (meu) hosts[c.id.slice(0, 12)] = meu;
  for (const l of c.redes ?? []) {
    for (const x of d.containers) {
      if (x.estado !== 'running' && x !== c) continue;
      const dele = x.redes?.find(y => y.rede === l.rede);
      if (dele) for (const a of dele.apelidos) hosts[a] = dele.ip;
    }
  }
  return hosts;
}

interface ExtraDoPython {
  hosts: Record<string, string>;
  /** O contêiner em que o Python roda: o servidor que ficar de pé fica guardado por ele. */
  d: Docker;
  c: Container;
  /** Onde o servidor ficou ouvindo, se ficou. */
  ouve?: { endereco: string; porta: number };
}

function rodarPython(ctx: Contexto, sis: Sistema, cwd: string, env: Record<string, string>, args: string[], entrada: string | null, escrever: (fd: 1 | 2, t: string) => void, extra: ExtraDoPython): number {
  if (!ctx.python) {
    escrever(2, '[simulador] o Python deste laboratório ainda não carregou. Espere a mensagem de pronto e rode de novo.\n');
    return 1;
  }
  const raizes = raizesDoPython(sis, cwd);
  const { arquivos, binarios, soltos } = arquivosDasRaizes(sis, raizes);
  const { d, c, hosts } = extra;
  const r = rodarPythonNoContainer(ctx.python, {
    argumentos: args, arquivos, binarios, raizes, soltos, cwd, ambiente: env, entrada, versao: versaoDoPython(Object.entries(env).map(([k, v]) => `${k}=${v}`)), hosts,
    cid: c.id, pacotes: pacotesInstalados(sis).map(p => p.nome), agora: d.agora,
    pg: ponteDoBanco(d, c, ctx.sqlite, hosts, discoDe(d)),
  });
  /* Os arquivos voltam antes da saída: com o redirecionamento para resumo.txt no shell, o arquivo
     que o Python viu é o que o shell acabou de esvaziar, e devolvê-lo depois
     apagaria o que a saída acabou de escrever nele. */
  devolverRaizes(sis, raizes, r.arquivos, r.binarios);
  escrever(1, r.saida);
  escrever(2, r.erro);
  if (r.servindo) extra.ouve = r.servindo;
  return r.codigo;
}

/**
 * Um pedido HTTP ao servidor do Python que ficou de pé no contêiner: o handler
 * roda com o disco do contêiner, e o que ele escreve vai para o log. A
 * resposta são os bytes que ele mandou — vazia quando o handler caiu.
 */
export function atenderNoPython(d: Docker, c: Container, ctx: Contexto, pedido: Uint8Array, cliente: [string, number]): Uint8Array | null {
  if (!ctx.python) return null;
  const sis = visaoDoContainer(d, c);
  const env = ambienteDoContainer(c);
  const raizes = raizesDoPython(sis, c.workdir);
  const { arquivos, binarios, soltos } = arquivosDasRaizes(sis, raizes);
  const hosts = nomesDaRede(d, c);
  const r = atenderNoContainer(ctx.python, {
    arquivos, binarios, raizes, soltos, cwd: c.workdir, ambiente: env, hosts, cid: c.id,
    pacotes: pacotesInstalados(sis).map(p => p.nome), agora: d.agora, pg: ponteDoBanco(d, c, ctx.sqlite, hosts, discoDe(d)),
    pedido, cliente,
  });
  const linhas: Linha[] = [];
  const escrever = escreverEm(linhas);
  escrever(1, r.saida);
  escrever(2, r.erro);
  c.logs.push(...linhas);
  devolverRaizes(sis, raizes, r.arquivos, r.binarios);
  guardarVisao(d, c, sis);
  return r.resposta ?? new Uint8Array();
}

/** O pg_isready do Postgres: aceita quando o servidor já passou da inicialização e ouve de verdade. */
function pgIsready(d: Docker, c: Container, escrever: (fd: 1 | 2, t: string) => void): number {
  const pronto = aceita(d, c);
  escrever(1, `/var/run/postgresql:5432 - ${pronto ? 'accepting connections' : 'no response'}\n`);
  return pronto ? 0 : 2;
}

/* ── O que a imagem sabe rodar ────────────────────────────────────────────── */

type Tipo = Container['servico'] | 'finito';

function nomeDoPrograma(argv0: string) {
  return argv0.slice(argv0.lastIndexOf('/') + 1);
}

/** O programa existe na imagem? E se existe, o simulador o roda? */
export function existeNaImagem(tipoDaImagem: string, argv0: string): 'sim' | 'nao' | 'nao-simulado' {
  const n = nomeDoPrograma(argv0);
  if (tipoDaImagem === 'hello') return argv0 === '/hello' ? 'sim' : 'nao';
  if (tipoDaImagem === 'nginx') {
    if (['nginx', 'docker-entrypoint.sh', '/docker-entrypoint.sh'].includes(argv0) || n === 'nginx') return 'sim';
    if (n === 'python' || n === 'python3' || n === 'pip' || n === 'bash') return 'nao';
  }
  if (tipoDaImagem === 'caddy') {
    if (n === 'caddy') return 'sim';
    if (NOMES_DO_PYTHON.has(n) || NOMES_DO_PIP.has(n) || n === 'bash') return 'nao';
  }
  if (tipoDaImagem === 'postgres') {
    if (['postgres', 'docker-entrypoint.sh', 'psql', 'pg_isready', 'pg_dump'].includes(n)) return 'sim';
    if (NOMES_DO_PYTHON.has(n) || NOMES_DO_PIP.has(n)) return 'nao';
  }
  if (NOMES_DO_PYTHON.has(n) || NOMES_DO_PIP.has(n) || n === 'hostname') return tipoDaImagem === 'debian-python' ? 'sim' : 'nao';
  if (n === 'sh' || n === 'bash' || n in UTILITARIOS || TAMBEM_PROGRAMA.has(n) || n === 'sleep' || n === 'env') return 'sim';
  if (DA_DEBIAN_NAO_SIMULADOS.has(n)) return 'nao-simulado';
  return 'nao';
}

export interface PedidoDeExecucao {
  argv: string[];
  entrada: string | null;
  /** O `docker run` sem `-d`: o `sleep` dorme na frente de quem espera. */
  naFrente: boolean;
  cwd?: string;
  /** `docker exec`: o programa roda ao lado do que o contêiner já roda. */
  exec?: boolean;
}

/**
 * Roda um programa no contêiner. O disco dele e os volumes mudam com o que o
 * programa fizer, e o que ele escreve fica nas linhas, na ordem em que saiu.
 */
export function executar(d: Docker, c: Container, tipoDaImagem: string, p: PedidoDeExecucao, ctx: Contexto): Execucao {
  const linhas: Linha[] = [];
  const escrever = escreverEm(linhas);
  const argv = p.argv;
  if (!argv.length) return { linhas, codigo: 0 };
  const n = nomeDoPrograma(argv[0]);
  const existe = existeNaImagem(tipoDaImagem, argv[0]);
  if (existe === 'nao') return { linhas, codigo: 127, naoAchou: argv[0] };
  if (existe === 'nao-simulado') {
    escrever(2, `[simulador] o programa "${n}" existe na imagem de verdade, mas não neste laboratório.\n`);
    return { linhas, codigo: 1 };
  }
  if (tipoDaImagem === 'hello') { escrever(1, TEXTO_DO_HELLO); return { linhas, codigo: 0 }; }
  if (tipoDaImagem === 'nginx' && !p.exec && (n === 'nginx' || n === 'docker-entrypoint.sh')) return { linhas, codigo: 0, servindo: 'nginx' };
  if (tipoDaImagem === 'postgres' && !p.exec && (n === 'postgres' || n === 'docker-entrypoint.sh')) return { linhas, codigo: 0, servindo: 'postgres' };
  if (n === 'caddy') {
    if (!p.exec && argv[1] === 'run') return { linhas, codigo: 0, servindo: 'caddy' };
    return { linhas, codigo: comandoDoCaddy(d, c, argv.slice(1), escrever) };
  }

  const sis = visaoDoContainer(d, c);
  const env = ambienteDoContainer(c);
  const cwd = p.cwd ?? c.workdir;
  garantirPasta(sis, cwd);
  let codigo: number;
  let tipo: Tipo = 'finito';
  let acordaEm: number | undefined;

  if (n === 'sleep' && !p.exec && !p.naFrente) {
    const s = Number(String(argv[1] ?? '').replace(/s$/, ''));
    if (argv.length > 1 && Number.isFinite(s)) {
      tipo = 'sleep';
      acordaEm = d.agora + Math.round(s);
      return { linhas, codigo: 0, servindo: 'sleep', acordaEm };
    }
  }

  const externos: NonNullable<Shell['externos']> = {};
  const viaShell = (fn: (args: string[], entrada: string | null, esc: (fd: 1 | 2, t: string) => void, shCwd: string) => number) =>
    (args: string[], fds: Fds, sh: Shell) => fn(args, fds[0].resto(), (fd, t) => fds[fd].escrever(t), sh.cwd);
  const extra: ExtraDoPython = { hosts: nomesDaRede(d, c), d, c };
  for (const nome of NOMES_DO_PYTHON) externos[nome] = viaShell((args, ent, esc, shCwd) => rodarPython(ctx, sis, shCwd, env, args, ent, esc, extra));
  externos.pg_isready = viaShell((_a, _e, esc) => pgIsready(d, c, esc));
  if (tipoDaImagem === 'postgres') externos.pg_dump = viaShell((args, _e, esc) => pgDump(d, c, args, ctx.sqlite, discoDe(d), esc));
  if (tipoDaImagem === 'postgres') externos.psql = viaShell((args, ent, esc) => { guardarVisao(d, c, sis); const r = psql(d, c, args, ent, ctx.sqlite, discoDe(d), esc); const nova = visaoDoContainer(d, c); sis.disco = nova.disco; return r; });
  for (const nome of NOMES_DO_PIP) externos[nome] = viaShell((args, _e, esc, shCwd) => pipNoContainer(sis, shCwd, args, esc));
  externos.hostname = viaShell((_a, _e, esc) => { esc(1, `${c.id.slice(0, 12)}\n`); return 0; });

  if (NOMES_DO_PYTHON.has(n)) codigo = rodarPython(ctx, sis, cwd, env, argv.slice(1), p.entrada, escrever, extra);
  else if (n === 'pg_isready' && tipoDaImagem === 'postgres') codigo = pgIsready(d, c, escrever);
  else if (n === 'psql' && tipoDaImagem === 'postgres') {
    /* O psql fala com o servidor, e o servidor guarda no disco dele: o que esta visão tinha fica para trás. */
    guardarVisao(d, c, sis);
    codigo = psql(d, c, argv.slice(1), p.entrada, ctx.sqlite, discoDe(d), escrever);
    return { linhas, codigo };
  }
  else if (n === 'pg_dump' && tipoDaImagem === 'postgres') codigo = pgDump(d, c, argv.slice(1), ctx.sqlite, discoDe(d), escrever);
  else if (NOMES_DO_PIP.has(n)) codigo = pipNoContainer(sis, cwd, argv.slice(1), escrever);
  else if (n === 'hostname') { escrever(1, `${c.id.slice(0, 12)}\n`); codigo = 0; }
  else {
    const r = executarArgv(sis, cwd, env, [n === 'sh' ? argv[0] : n, ...argv.slice(1)], { entrada: p.entrada ?? '', externos });
    for (const t of r.trechos) escrever(t.fd, t.texto);
    codigo = r.codigo;
    sis.disco = r.sistema.disco;
  }
  guardarVisao(d, c, sis);
  /* O programa que chamou o serve_forever não terminou: o contêiner fica de pé, servindo. */
  if (extra.ouve && !p.exec) return { linhas, codigo: 0, servindo: 'python', ouve: extra.ouve };
  return { linhas, codigo, servindo: tipo === 'finito' ? undefined : tipo, acordaEm };
}

export { absoluto };
