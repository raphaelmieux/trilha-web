import { acharSh, arquivoSh, pastaSh, porNo, type NoSh, type Sistema } from './bashSistema';
import type { Container, Docker, Imagem, Linha } from './dockerEstado';
import { dataDoPostgres } from './dockerBanco';
import { pararCaddy, subirCaddy } from './caddySimulado';
import { guardarVisao, visaoDoContainer } from './dockerProcessos';

/**
 * Os contêineres que não terminam: o nginx, que serve páginas, e o Postgres,
 * que guarda dados.
 *
 * Os dois escrevem no log o que os de verdade escrevem — as linhas do
 * `docker-entrypoint.sh`, as do nginx com a data, o `initdb` inteiro do
 * Postgres na primeira vez e o "Skipping initialization" nas seguintes. É
 * essa diferença entre a primeira e a segunda vez que o requisito 5.4 manda
 * ver: o Postgres só pula a inicialização quando a pasta dos dados já tem um
 * banco, e ela só tem quando é um volume que sobreviveu ao contêiner de antes.
 *
 * O relógio de dentro dos contêineres é UTC, como o de uma imagem sem fuso.
 */

const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dois = (n: number) => String(n).padStart(2, '0');

function partes(t: number) {
  const d = new Date(t * 1000);
  return { a: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), h: d.getUTCHours(), min: d.getUTCMinutes(), s: d.getUTCSeconds(), sem: d.getUTCDay() };
}
/** "2026/12/22 14:36:48", o do log de erro do nginx. */
const dataDoNginx = (t: number) => { const p = partes(t); return `${p.a}/${dois(p.m + 1)}/${dois(p.d)} ${dois(p.h)}:${dois(p.min)}:${dois(p.s)}`; };
/** "22/Dec/2026:14:36:49 +0000", o do log de acesso. */
const dataDoAcesso = (t: number) => { const p = partes(t); return `${dois(p.d)}/${MESES[p.m]}/${p.a}:${dois(p.h)}:${dois(p.min)}:${dois(p.s)} +0000`; };
/** "Tue, 22 Dec 2026 14:36:49 GMT", o do cabeçalho HTTP. */
const dataHttp = (t: number) => { const p = partes(t); return `${DIAS[p.sem]}, ${dois(p.d)} ${MESES[p.m]} ${p.a} ${dois(p.h)}:${dois(p.min)}:${dois(p.s)} GMT`; };

const ambiente = (c: Container) => Object.fromEntries(c.env.map(e => [e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1)]));

/* ── nginx ─────────────────────────────────────────────────────────────────── */

const NGINX = 'nginx/1.27.5';

function inicioDoNginx(d: Docker): Linha[] {
  const t = dataDoNginx(d.agora);
  return [
    { fd: 1, texto: [
      '/docker-entrypoint.sh: /docker-entrypoint.d/ is not empty, will attempt to perform configuration',
      '/docker-entrypoint.sh: Looking for shell scripts in /docker-entrypoint.d/',
      '/docker-entrypoint.sh: Launching /docker-entrypoint.d/10-listen-on-ipv6-by-default.sh',
      '10-listen-on-ipv6-by-default.sh: info: ipv6 not available',
      '/docker-entrypoint.sh: Sourcing /docker-entrypoint.d/15-local-resolvers.envsh',
      '/docker-entrypoint.sh: Launching /docker-entrypoint.d/20-envsubst-on-templates.sh',
      '/docker-entrypoint.sh: Launching /docker-entrypoint.d/30-tune-worker-processes.sh',
      '/docker-entrypoint.sh: Configuration complete; ready for start up',
    ].map(l => `${l}\n`).join('') },
    { fd: 2, texto: [
      `${t} [notice] 1#1: using the "epoll" event method`,
      `${t} [notice] 1#1: ${NGINX}`,
      `${t} [notice] 1#1: built by gcc 14.2.0 (Alpine 14.2.0) `,
      `${t} [notice] 1#1: OS: Linux 6.8.0-1017-azure`,
      `${t} [notice] 1#1: getrlimit(RLIMIT_NOFILE): 1048576:1048576`,
      `${t} [notice] 1#1: start worker processes`,
      `${t} [notice] 1#1: start worker process 29`,
      `${t} [notice] 1#1: start worker process 30`,
    ].map(l => `${l}\n`).join('') },
  ];
}

const TIPOS: Record<string, string> = {
  html: 'text/html', htm: 'text/html', css: 'text/css', js: 'application/javascript', json: 'application/json',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', txt: 'text/plain', ico: 'image/x-icon',
};

/* A página de erro do nginx vem com o fim de linha da rede, e não o do Unix: são os 153 bytes do log. */
const paginaDeErro = (codigo: number, frase: string) =>
  `<html>\n<head><title>${codigo} ${frase}</title></head>\n<body>\n<center><h1>${codigo} ${frase}</h1></center>\n<hr><center>${NGINX}</center>\n</body>\n</html>\n`.replace(/\n/g, '\r\n');

const conexoes = new WeakMap<Container, number>();

export interface RespostaHttp { status: number; cabecalhos: string; corpo: string }

/** Um pedido ao nginx de um contêiner: serve o arquivo do `html`, e deixa no log a linha de acesso. */
export function atenderNoNginx(d: Docker, c: Container, sis: Sistema, caminho: string, host: string, porta: number): RespostaHttp {
  const n = (conexoes.get(c) ?? 0) + 1;
  conexoes.set(c, n);
  const raiz = '/usr/share/nginx/html';
  const limpo = decodeURIComponent(caminho.split('?')[0]);
  let no = acharSh(sis.disco, `${raiz}${limpo}`);
  let arquivo = `${raiz}${limpo}`;
  if (no?.tipo === 'pasta') {
    arquivo = `${raiz}${limpo.replace(/\/?$/, '/')}index.html`;
    no = acharSh(sis.disco, arquivo);
  }
  let status = 200;
  let corpo: string;
  let tipo = 'text/html';
  let extra = '';
  if (no?.tipo === 'arquivo') {
    corpo = no.conteudo ?? '';
    tipo = TIPOS[arquivo.split('.').pop()!.toLowerCase()] ?? 'application/octet-stream';
    const tamanho = new TextEncoder().encode(corpo).length;
    extra = `Last-Modified: ${dataHttp(no.mtime)}\nConnection: keep-alive\nETag: "${no.mtime.toString(16)}-${tamanho.toString(16)}"\nAccept-Ranges: bytes\n`;
  } else {
    status = 404;
    corpo = paginaDeErro(404, 'Not Found');
    extra = 'Connection: keep-alive\n';
    c.logs.push({ fd: 2, texto: `${dataDoNginx(d.agora)} [error] 29#29: *${n} open() "${arquivo}" failed (2: No such file or directory), client: 172.17.0.1, server: localhost, request: "GET ${caminho} HTTP/1.1", host: "${host}:${porta}"\n` });
  }
  const tamanho = new TextEncoder().encode(corpo).length;
  c.logs.push({ fd: 1, texto: `172.17.0.1 - - [${dataDoAcesso(d.agora)}] "GET ${caminho} HTTP/1.1" ${status} ${tamanho} "-" "curl/8.5.0" "-"\n` });
  const frase = status === 200 ? 'OK' : 'Not Found';
  const cabecalhos = `HTTP/1.1 ${status} ${frase}\nServer: ${NGINX}\nDate: ${dataHttp(d.agora)}\nContent-Type: ${tipo}\nContent-Length: ${tamanho}\n${extra}\n`;
  return { status, cabecalhos, corpo };
}

/* ── Postgres ──────────────────────────────────────────────────────────────── */

const PGDATA = '/var/lib/postgresql/data';
const VERSAO_PG = 'PostgreSQL 16.16 (Debian 16.16-1.pgdg13+1) on x86_64-pc-linux-gnu, compiled by gcc (Debian 14.2.0-19) 14.2.0, 64-bit';

const SEM_SENHA = `Error: Database is uninitialized and superuser password is not specified.
       You must specify POSTGRES_PASSWORD to a non-empty value for the
       superuser. For example, "-e POSTGRES_PASSWORD=password" on "docker run".

       You may also use "POSTGRES_HOST_AUTH_METHOD=trust" to allow all
       connections without a password. This is *not* recommended.

       See PostgreSQL documentation about "trust":
       https://www.postgresql.org/docs/current/auth-trust.html
`;

function inicializacao(t: number): Linha[] {
  const dt = dataDoPostgres(t);
  return [
    { fd: 1, texto: `The files belonging to this database system will be owned by user "postgres".
This user must also own the server process.

The database cluster will be initialized with locale "en_US.utf8".
The default database encoding has accordingly been set to "UTF8".
The default text search configuration will be set to "english".

Data page checksums are disabled.

fixing permissions on existing directory ${PGDATA} ... ok
creating subdirectories ... ok
selecting dynamic shared memory implementation ... posix
selecting default max_connections ... 100
selecting default shared_buffers ... 128MB
selecting default time zone ... Etc/UTC
creating configuration files ... ok
running bootstrap script ... ok
performing post-bootstrap initialization ... ok
syncing data to disk ... ok

` },
    { fd: 2, texto: 'initdb: warning: enabling "trust" authentication for local connections\ninitdb: hint: You can change this by editing pg_hba.conf or using the option -A, or --auth-local and --auth-host, the next time you run initdb.\n' },
    { fd: 1, texto: `
Success. You can now start the database server using:

    pg_ctl -D ${PGDATA} -l logfile start

waiting for server to start....${dt} [48] LOG:  starting ${VERSAO_PG}
${dt} [48] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
${dt} [51] LOG:  database system was shut down at ${dt.slice(0, 19)} UTC
${dt} [48] LOG:  database system is ready to accept connections
 done
server started

/usr/local/bin/docker-entrypoint.sh: ignoring /docker-entrypoint-initdb.d/*

waiting for server to shut down...${dt} [48] LOG:  received fast shutdown request
.${dt} [48] LOG:  aborting any active transactions
${dt} [48] LOG:  background worker "logical replication launcher" (PID 54) exited with exit code 1
${dt} [49] LOG:  shutting down
${dt} [49] LOG:  checkpoint starting: shutdown immediate
${dt} [49] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.001 s, sync=0.001 s, total=0.003 s; sync files=2, longest=0.001 s, average=0.001 s; distance=0 kB, estimate=0 kB; lsn=0/1504858, redo lsn=0/1504858
${dt} [48] LOG:  database system is shut down
 done
server stopped

PostgreSQL init process complete; ready for start up.

` },
  ];
}

function subida(t: number): Linha {
  const dt = dataDoPostgres(t);
  return { fd: 2, texto: `${dt} [1] LOG:  starting ${VERSAO_PG}
${dt} [1] LOG:  listening on IPv4 address "0.0.0.0", port 5432
${dt} [1] LOG:  listening on IPv6 address "::", port 5432
${dt} [1] LOG:  listening on Unix socket "/var/run/postgresql/.s.PGSQL.5432"
${dt} [29] LOG:  database system was shut down at ${dt.slice(0, 19)} UTC
${dt} [1] LOG:  database system is ready to accept connections
` };
}

function descida(t: number): Linha {
  const dt = dataDoPostgres(t);
  return { fd: 2, texto: `${dt} [1] LOG:  received fast shutdown request
${dt} [1] LOG:  aborting any active transactions
${dt} [1] LOG:  background worker "logical replication launcher" (PID 66) exited with exit code 1
${dt} [27] LOG:  shutting down
${dt} [27] LOG:  checkpoint starting: shutdown immediate
${dt} [27] LOG:  checkpoint complete: wrote 3 buffers (0.0%); 0 WAL file(s) added, 0 removed, 0 recycled; write=0.001 s, sync=0.001 s, total=0.002 s; sync files=2, longest=0.001 s, average=0.001 s; distance=0 kB, estimate=0 kB; lsn=0/15048D0, redo lsn=0/15048D0
${dt} [1] LOG:  database system is shut down
` };
}

/** Os arquivos que o `initdb` deixa: o PG_VERSION é o que o entrypoint confere para saber se há banco. */
function clusterNovo(t: number, env: Record<string, string>): NoSh {
  const filhos: Record<string, NoSh> = {
    PG_VERSION: arquivoSh('16\n', t, 0o600),
    base: pastaSh({}, t, 0o700), global: pastaSh({}, t, 0o700), pg_wal: pastaSh({}, t, 0o700),
    'pg_hba.conf': arquivoSh('host all all all scram-sha-256\n', t, 0o600),
    'postgresql.conf': arquivoSh("listen_addresses = '*'\n", t, 0o600),
    'trilha-banco.json': arquivoSh(JSON.stringify({
      usuario: env.POSTGRES_USER || 'postgres', senha: env.POSTGRES_PASSWORD ?? '', banco: env.POSTGRES_DB || env.POSTGRES_USER || 'postgres', tabelas: {},
    }), t, 0o600),
  };
  return pastaSh(filhos, t, 0o700);
}

export interface Inicio { linhas: Linha[]; saiu?: number }

/** O que o serviço escreve ao subir, e se ele caiu logo de saída. */
export function iniciarServico(d: Docker, c: Container, img: Imagem): Inicio {
  if (c.servico === 'nginx') return { linhas: inicioDoNginx(d) };
  if (c.servico === 'caddy') return subirCaddy(d, c);
  if (c.servico !== 'postgres') return { linhas: [] };
  const env = ambiente(c);
  const sis = visaoDoContainer(d, c);
  const dir = env.PGDATA || PGDATA;
  const dados = acharSh(sis.disco, dir);
  const temBanco = !!dados?.filhos?.PG_VERSION;
  if (!temBanco) {
    if (!env.POSTGRES_PASSWORD && env.POSTGRES_HOST_AUTH_METHOD !== 'trust') {
      guardarVisao(d, c, sis);
      return { linhas: [{ fd: 2, texto: SEM_SENHA }], saiu: 1 };
    }
    porNo(sis, dir, clusterNovo(d.agora, env));
    guardarVisao(d, c, sis);
    void img;
    /* O initdb leva uns dois segundos, e nesse tempo o servidor só ouve o soquete de dentro. */
    c.prontoEm = d.agora + 2;
    return { linhas: [...inicializacao(d.agora), subida(d.agora)] };
  }
  guardarVisao(d, c, sis);
  c.prontoEm = d.agora + 1;
  return { linhas: [{ fd: 1, texto: '\nPostgreSQL Database directory appears to contain a database; Skipping initialization\n\n' }, subida(d.agora)] };
}

/** O que o serviço escreve ao parar. */
export function pararServico(d: Docker, c: Container) {
  if (c.estado !== 'running') return;
  if (c.servico === 'postgres') c.logs.push(descida(d.agora));
  if (c.servico === 'caddy') pararCaddy(d, c);
  if (c.servico === 'nginx') {
    const t = dataDoNginx(d.agora);
    c.logs.push({ fd: 2, texto: `${t} [notice] 1#1: signal 3 (SIGQUIT) received, shutting down\n${t} [notice] 29#29: gracefully shutting down\n${t} [notice] 29#29: exiting\n${t} [notice] 29#29: exit\n${t} [notice] 1#1: signal 17 (SIGCHLD) received from 29\n${t} [notice] 1#1: worker process 29 exited with code 0\n${t} [notice] 1#1: exit\n` });
  }
}
