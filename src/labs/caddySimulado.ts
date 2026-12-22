import { acharSh, arquivoSh, pastaSh, porNo, type Sistema } from './bashSistema';
import type { Container, Docker, Linha } from './dockerEstado';
import { atenderNoPython, guardarVisao, visaoDoContainer, type Contexto } from './dockerProcessos';
import { atenderNoNginx } from './dockerServicos';
import type { Internet } from './internet';

/**
 * O Caddy 2.10.2 da CC-IE003: o servidor que fica na frente do almoxarifado,
 * pede o certificado e entrega o pedido ao aplicativo.
 *
 * Três coisas que ele faz sozinho são a matéria do requisito 3.5, e é por
 * elas que a vereda usa ele e não o nginx com o certbot:
 *
 * - **o certificado é pedido ao subir**, para cada nome de site, à
 *   autoridade (o Let's Encrypt, aqui simulado em `Internet.acme`). Ela só
 *   emite se o nome aponta para a máquina e a porta 80 dela chega ao Caddy:
 *   o DNS errado e a porta fechada falham, e o Caddy tenta de novo nos
 *   intervalos do certmagic (um minuto, dois, dois, cinco...), usando o
 *   ambiente de testes do Let's Encrypt a partir da segunda tentativa, como
 *   o de verdade faz para não gastar o limite;
 * - **o certificado mora em /data**, que a imagem não declara como volume.
 *   Sem um volume ali, cada contêiner novo pede outro, e o Let's Encrypt
 *   emite no máximo cinco certificados iguais por semana — o sexto é recusado
 *   e o site fica sem HTTPS até a semana passar;
 * - **a porta 80 só redireciona**: quem pede http:// recebe um 308 para o
 *   https://, com as mesmas linhas que o Caddy de verdade escreve.
 *
 * O log é o JSON do Caddy, linha por linha, com as mensagens e os campos que
 * a execução de verdade escreveu (`caddyDeVerdade.test.ts` compara contra o
 * Caddy e o Pebble, o Let's Encrypt de testes). O que fica de fora é o
 * `stacktrace` das linhas de erro: o caminho dentro do código do Caddy não
 * diz nada a quem está implantando.
 */

/* ── O Caddyfile ──────────────────────────────────────────────────────────── */

interface Token { texto: string; linha: number; aspas: boolean }

export interface Diretiva { nome: string; args: string[]; linha: number; bloco: Diretiva[] }

export interface Site { enderecos: string[]; diretivas: Diretiva[]; linha: number }

export interface ConfigDoCaddy { globais: Diretiva[]; sites: Site[] }

const CAMINHO = '/etc/caddy/Caddyfile';

const DIRETIVAS = new Set(['abort', 'acme_server', 'basic_auth', 'basicauth', 'bind', 'encode', 'error', 'file_server', 'forward_auth', 'fs', 'handle', 'handle_errors', 'handle_path', 'header', 'import', 'intercept', 'invoke', 'log', 'log_append', 'log_name', 'log_skip', 'map', 'method', 'metrics', 'php_fastcgi', 'push', 'redir', 'request_body', 'request_header', 'respond', 'reverse_proxy', 'rewrite', 'root', 'route', 'skip_log', 'templates', 'tls', 'tracing', 'try_files', 'uri', 'vars']);
const GLOBAIS = new Set(['debug', 'http_port', 'https_port', 'default_bind', 'order', 'storage', 'storage_clean_interval', 'renew_interval', 'ocsp_interval', 'admin', 'persist_config', 'log', 'grace_period', 'shutdown_delay', 'auto_https', 'email', 'default_sni', 'fallback_sni', 'local_certs', 'skip_install_trust', 'acme_ca', 'acme_ca_root', 'acme_eab', 'acme_dns', 'on_demand_tls', 'key_type', 'cert_issuer', 'ocsp_stapling', 'preferred_chains', 'servers', 'pki', 'events', 'filesystem']);

/** O léxico do Caddyfile: palavras, aspas, chaves soltas e comentários que começam um token. */
function lexico(texto: string): Token[] {
  const toks: Token[] = [];
  let linha = 1;
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    if (c === '\n') { linha++; i++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < texto.length && texto[i] !== '\n') i++; continue; }
    const inicio = linha;
    if (c === '"' || c === '`') {
      let t = '';
      i++;
      while (i < texto.length && texto[i] !== c) {
        if (c === '"' && texto[i] === '\\' && texto[i + 1] === '"') { t += '"'; i += 2; continue; }
        if (texto[i] === '\n') linha++;
        t += texto[i++];
      }
      i++;
      toks.push({ texto: t, linha: inicio, aspas: true });
      continue;
    }
    let t = '';
    while (i < texto.length && !/\s/.test(texto[i])) t += texto[i++];
    toks.push({ texto: t, linha: inicio, aspas: false });
  }
  return toks;
}

export class ErroDoCaddyfile extends Error {}

const errar = (texto: string): never => { throw new ErroDoCaddyfile(texto); };

/**
 * Lê o Caddyfile como o adaptador do Caddy lê. As frases de erro são as dele:
 * a diretiva que não existe diz o arquivo e a linha, e a chave que nunca
 * fecha aponta o último token do arquivo, que é onde o Caddy percebe.
 */
export function lerCaddyfile(texto: string, caminho = CAMINHO): ConfigDoCaddy {
  const toks = lexico(texto);
  let i = 0;
  const cfg: ConfigDoCaddy = { globais: [], sites: [] };
  const fim = () => i >= toks.length;
  const semFechar = (): never => {
    const ultimo = toks[toks.length - 1];
    return errar(`syntax error: unexpected token '${ultimo.texto}', expecting '}', at ${caminho}:${ultimo.linha} import chain: ['']`);
  };

  /** As diretivas de um bloco, até o "}" que o fecha. */
  const bloco = (validar: (d: Diretiva) => void): Diretiva[] => {
    const ds: Diretiva[] = [];
    for (;;) {
      if (fim()) semFechar();
      const t = toks[i];
      if (t.texto === '}' && !t.aspas) { i++; return ds; }
      const d: Diretiva = { nome: t.texto, args: [], linha: t.linha, bloco: [] };
      i++;
      while (!fim() && toks[i].linha === d.linha && !(toks[i].texto === '{' && !toks[i].aspas) && !(toks[i].texto === '}' && !toks[i].aspas)) d.args.push(toks[i++].texto);
      if (!fim() && toks[i].texto === '{' && !toks[i].aspas && toks[i].linha === d.linha) {
        i++;
        d.bloco = bloco(() => {});
      }
      validar(d);
      ds.push(d);
    }
  };

  if (!fim() && toks[0].texto === '{' && !toks[0].aspas) {
    i = 1;
    cfg.globais = bloco(d => { if (!GLOBAIS.has(d.nome)) errar(`${caminho}:${d.linha}: unrecognized global option: ${d.nome}`); });
  }
  while (!fim()) {
    const linhaDoSite = toks[i].linha;
    const enderecos: string[] = [];
    while (!fim() && toks[i].linha === linhaDoSite && toks[i].texto !== '{') {
      const e = toks[i].texto;
      if (e.endsWith('{')) errar(`Site addresses cannot end with a curly brace: '${e}' - put a space between the token and the brace, at ${caminho}:${toks[i].linha}`);
      enderecos.push(...e.split(',').filter(Boolean));
      i++;
    }
    const validar = (d: Diretiva) => { if (!DIRETIVAS.has(d.nome)) errar(`${caminho}:${d.linha}: unrecognized directive: ${d.nome}`); };
    let diretivas: Diretiva[];
    if (!fim() && toks[i].texto === '{') { i++; diretivas = bloco(validar); }
    else {
      /* Um site só, sem chaves: tudo o que vem depois é dele. */
      diretivas = [];
      while (!fim()) {
        const t = toks[i];
        const d: Diretiva = { nome: t.texto, args: [], linha: t.linha, bloco: [] };
        i++;
        while (!fim() && toks[i].linha === d.linha) d.args.push(toks[i++].texto);
        validar(d);
        diretivas.push(d);
      }
    }
    cfg.sites.push({ enderecos, diretivas, linha: linhaDoSite });
  }
  return cfg;
}

/** Os nomes de domínio da configuração: os que pedem certificado. */
export function dominiosDe(cfg: ConfigDoCaddy): string[] {
  const out: string[] = [];
  for (const s of cfg.sites) {
    for (const e of s.enderecos) {
      if (/^http:\/\//.test(e) || e.startsWith(':') || /^localhost/.test(e) || /^\d+\.\d+\.\d+\.\d+/.test(e)) continue;
      const nome = e.replace(/^https:\/\//, '').replace(/:\d+$/, '').replace(/\/.*$/, '');
      if (nome && !out.includes(nome)) out.push(nome);
    }
  }
  return out;
}

/* ── O log ────────────────────────────────────────────────────────────────── */

type Campos = Record<string, unknown>;

/** Uma linha do log do Caddy: o nível, a hora, o logger, a mensagem e os campos, nessa ordem. */
function linhaDeLog(t: number, nivel: string, logger: string | null, msg: string, campos: Campos = {}): string {
  const base: Campos = { level: nivel, ts: Number(t.toFixed(7)) };
  if (logger) base.logger = logger;
  base.msg = msg;
  /* O maior int64 não cabe num número do JavaScript, e o JSON o escreveria arredondado. */
  return `${JSON.stringify({ ...base, ...campos }).replace(':"__INT64_MAX__"', ':9223372036854775807')}\n`;
}

/* ── O Let's Encrypt simulado ─────────────────────────────────────────────── */

export const CA_PRODUCAO = 'https://acme-v02.api.letsencrypt.org/directory';
export const CA_TESTES = 'https://acme-staging-v02.api.letsencrypt.org/directory';
const EMISSOR = 'acme-v02.api.letsencrypt.org-directory';
/** O limite de certificados iguais por semana: cinco. */
export const LIMITE_POR_SEMANA = 5;
const SEMANA = 168 * 3600;
/** Os intervalos entre as tentativas, em segundos, como o certmagic os tem. */
const INTERVALOS = [60, 120, 120, 300, 600, 600, 600, 1200, 1200, 1200, 1200, 1800, 1800, 1800, 3600, 3600, 3600, 7200, 7200, 10800, 10800, 21600];

export interface Emissao { nomes: string; quando: number }

/** O que o Let's Encrypt guarda: as emissões, para o limite semanal. */
export interface Autoridade { emissoes: Emissao[]; contas: number }

export const autoridadeDe = (net: Internet): Autoridade => (net.acme ??= { emissoes: [], contas: 0 });

interface Problema { tipo: string; detalhe: string; status: number }

/**
 * A validação HTTP-01: o Let's Encrypt resolve o nome e pede um arquivo na
 * porta 80 do endereço. As frases são as do Let's Encrypt de produção.
 */
function validar(d: Docker, c: Container, dominio: string, token: string): Problema | null {
  const net = d.mundo;
  const ip = net?.zona[dominio];
  if (!net || !ip) {
    return { tipo: 'urn:ietf:params:acme:error:dns', status: 400, detalhe: `DNS problem: NXDOMAIN looking up A for ${dominio} - check that a DNS record exists for this domain; DNS problem: NXDOMAIN looking up AAAA for ${dominio} - check that a DNS record exists for this domain` };
  }
  const url = `http://${dominio}/.well-known/acme-challenge/${token}`;
  const maquina = net.maquinas.find(m => m.ip === ip && m.publica);
  if (!maquina) return { tipo: 'urn:ietf:params:acme:error:connection', status: 400, detalhe: `${ip}: Fetching ${url}: Timeout during connect (likely firewall problem)` };
  const quem = maquina.docker.containers.find(x => x.estado === 'running' && x.portas.some(p => p.host === 80 && (!p.ip || p.ip === '0.0.0.0')));
  if (!quem) return { tipo: 'urn:ietf:params:acme:error:connection', status: 400, detalhe: `${ip}: Fetching ${url}: Connection refused` };
  if (quem !== c) return { tipo: 'urn:ietf:params:acme:error:unauthorized', status: 403, detalhe: `${ip}: Invalid response from ${url}: 404` };
  return null;
}

/* ── O estado de um Caddy ─────────────────────────────────────────────────── */

export interface Pendencia { dominio: string; tentativa: number; proxima: number; inicio: number }

export interface EstadoDoCaddy { cfg: ConfigDoCaddy; pendentes: Pendencia[]; contaRegistrada: boolean }


const DIR_CERTS = '/data/caddy/certificates/acme-v02.api.letsencrypt.org-directory';

/** O certificado que está no disco do contêiner, se ainda vale. */
function certificadoGuardado(sis: Sistema, dominio: string, agora: number): { emitido: number; vence: number } | null {
  const no = acharSh(sis.disco, `${DIR_CERTS}/${dominio}/${dominio}.json`);
  if (!no?.conteudo) return null;
  try {
    const j = JSON.parse(no.conteudo) as { emitido: number; vence: number };
    return j.vence > agora ? j : null;
  } catch { return null; }
}

function garantir(sis: Sistema, caminho: string) {
  let atual = '';
  for (const p of caminho.split('/').filter(Boolean)) {
    atual += `/${p}`;
    if (!acharSh(sis.disco, atual)) porNo(sis, atual, pastaSh({}, sis.agora));
  }
}

const fracoes = new WeakMap<Docker, { agora: number; fracao: number }>();
/**
 * A fração de segundo das linhas: anda um pouco a cada linha dentro do mesmo
 * segundo do Docker e volta ao começo quando o segundo muda, para a hora
 * nunca andar para trás.
 */
function ts(d: Docker): number {
  const f = fracoes.get(d);
  const fracao = f && f.agora === d.agora ? Math.min(0.999, f.fracao + 0.0003713) : 0.1090367;
  fracoes.set(d, { agora: d.agora, fracao });
  return d.agora + fracao;
}

/**
 * Tenta obter o certificado de um domínio. Escreve no log o que o Caddy
 * escreve, e devolve se conseguiu.
 */
function obter(d: Docker, c: Container, e: EstadoDoCaddy, p: Pendencia, saida: Linha[]): boolean {
  const log: string[] = [];
  const net = d.mundo;
  const autoridade = net ? autoridadeDe(net) : null;
  const producao = p.tentativa === 1;
  const ca = producao ? CA_PRODUCAO : CA_TESTES;
  const dir = ca.replace(/^https:\/\//, '').replace(/\//g, '-');
  const dom = p.dominio;
  log.push(linhaDeLog(ts(d), 'info', 'tls.obtain', 'acquiring lock', { identifier: dom }));
  log.push(linhaDeLog(ts(d), 'info', 'tls.obtain', 'lock acquired', { identifier: dom }));
  log.push(linhaDeLog(ts(d), 'info', 'tls.obtain', 'obtaining certificate', { identifier: dom }));
  if (!e.contaRegistrada || !producao) {
    const semConta = { email: '', ca, error: `open /data/caddy/acme/${dir}/users/default/default.json: no such file or directory` };
    log.push(linhaDeLog(ts(d), 'info', 'http', 'creating new account because no account for configured email is known to us', semConta));
    log.push(linhaDeLog(ts(d), 'info', 'http', 'ACME account has empty status; registering account with ACME server', { contact: [], location: '' }));
    log.push(linhaDeLog(ts(d), 'info', 'http', 'creating new account because no account for configured email is known to us', semConta));
    log.push(linhaDeLog(ts(d), 'info', 'http', 'new ACME account registered', { contact: [], status: 'valid' }));
    if (producao) e.contaRegistrada = true;
    if (autoridade) autoridade.contas++;
  }
  log.push(linhaDeLog(ts(d), 'info', 'http', 'waiting on internal rate limiter', { identifiers: [dom], ca, account: '' }));
  log.push(linhaDeLog(ts(d), 'info', 'http', 'done waiting on internal rate limiter', { identifiers: [dom], ca, account: '' }));
  log.push(linhaDeLog(ts(d), 'info', 'http', 'using ACME account', { account_id: `${ca.replace('/directory', '')}/acme/acct/${2104000000 + (autoridade?.contas ?? 1)}`, account_contact: [] }));

  const falhar = (erro: string) => {
    log.push(linhaDeLog(ts(d), 'error', 'tls.obtain', 'could not get certificate from issuer', { identifier: dom, issuer: EMISSOR, error: erro }));
    const espera = INTERVALOS[Math.min(p.tentativa - 1, INTERVALOS.length - 1)];
    log.push(linhaDeLog(ts(d), 'error', 'tls.obtain', 'will retry', { error: `[${dom}] Obtain: ${erro}`, attempt: p.tentativa, retrying_in: espera, elapsed: Number((d.agora - p.inicio + 1.0527).toFixed(9)), max_duration: 2592000 }));
    p.proxima = d.agora + espera;
    p.tentativa++;
    saida.push({ fd: 2, texto: log.join('') });
    return false;
  };

  /* O limite semanal: conta as emissões de produção daquele nome na última semana. */
  if (autoridade && producao) {
    const semana = autoridade.emissoes.filter(x => x.nomes === dom && x.quando > d.agora - SEMANA);
    if (semana.length >= LIMITE_POR_SEMANA) {
      const libera = new Date((semana[0].quando + SEMANA) * 1000).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
      return falhar(`HTTP 429 urn:ietf:params:acme:error:rateLimited - too many certificates (${LIMITE_POR_SEMANA}) already issued for this exact set of identifiers in the last 168h0m0s, retry after ${libera}: see https://letsencrypt.org/docs/rate-limits/#new-certificates-per-exact-set-of-identifiers`);
    }
  }

  const desafios = ['http-01', 'tls-alpn-01'];
  let ultimo: Problema | null = null;
  for (const [k, tipo] of desafios.entries()) {
    const token = `${(c.id + dom + p.tentativa + tipo).replace(/[^a-z0-9]/gi, '').slice(0, 20)}Yx${k}`;
    log.push(linhaDeLog(ts(d), 'info', null, 'trying to solve challenge', { identifier: dom, challenge_type: tipo, ca }));
    ultimo = validar(d, c, dom, token);
    if (!ultimo) {
      /* O Let's Encrypt confere de mais de um lugar do mundo, e cada um pede o arquivo uma vez. */
      for (const remoto of ['23.178.112.104:41806', '3.142.201.71:57230', '34.212.4.110:60618']) {
        log.push(linhaDeLog(ts(d), 'info', 'http', 'served key authentication', { identifier: dom, challenge: tipo, remote: remoto, distributed: false }));
      }
      break;
    }
    const problema = { type: ultimo.tipo, title: '', detail: ultimo.detalhe, instance: '', subproblems: null };
    log.push(linhaDeLog(ts(d), 'error', null, 'challenge failed', { identifier: dom, challenge_type: tipo, problem: problema }));
    log.push(linhaDeLog(ts(d), 'error', null, 'validating authorization', { identifier: dom, problem: problema, order: `${ca.replace('/directory', '')}/acme/order/${2104000000 + (autoridade?.contas ?? 1)}/${Math.round(d.agora)}${k}`, attempt: k + 1, max_attempts: 3 }));
  }
  if (ultimo) {
    return falhar(`[${dom}] solving challenge: ${dom}: [${dom}] authorization failed: HTTP ${ultimo.status} ${ultimo.tipo} - ${ultimo.detalhe} (ca=${ca})`);
  }
  /* A segunda tentativa em diante é no ambiente de testes; deu certo lá, tenta a produção na mesma hora. */
  if (!producao && autoridade) {
    const semana = autoridade.emissoes.filter(x => x.nomes === dom && x.quando > d.agora - SEMANA);
    if (semana.length >= LIMITE_POR_SEMANA) {
      const libera = new Date((semana[0].quando + SEMANA) * 1000).toISOString().replace('T', ' ').replace(/\.\d+Z$/, ' UTC');
      return falhar(`HTTP 429 urn:ietf:params:acme:error:rateLimited - too many certificates (${LIMITE_POR_SEMANA}) already issued for this exact set of identifiers in the last 168h0m0s, retry after ${libera}: see https://letsencrypt.org/docs/rate-limits/#new-certificates-per-exact-set-of-identifiers`);
    }
  }
  const ordem = `${CA_PRODUCAO.replace('/directory', '')}/acme/order/${2104000000 + (autoridade?.contas ?? 1)}/${Math.round(d.agora)}`;
  log.push(linhaDeLog(ts(d), 'info', null, 'authorization finalized', { identifier: dom, authz_status: 'valid' }));
  log.push(linhaDeLog(ts(d), 'info', null, 'validations succeeded; finalizing order', { order: ordem }));
  const vence = d.agora + 90 * 86400;
  log.push(linhaDeLog(ts(d), 'info', null, 'got renewal info', { names: [dom], window_start: vence - 31 * 86400, window_end: vence - 29 * 86400, selected_time: vence - 30 * 86400, recheck_after: d.agora + 21600, explanation_url: '' }));
  log.push(linhaDeLog(ts(d), 'info', null, 'successfully downloaded available certificate chains', { count: 1, first_url: `${CA_PRODUCAO.replace('/directory', '')}/acme/cert/04${Math.round(d.agora).toString(16)}` }));
  log.push(linhaDeLog(ts(d), 'info', 'tls.obtain', 'certificate obtained successfully', { identifier: dom, issuer: EMISSOR }));
  log.push(linhaDeLog(ts(d), 'info', 'tls.obtain', 'releasing lock', { identifier: dom }));
  saida.push({ fd: 2, texto: log.join('') });
  autoridade?.emissoes.push({ nomes: dom, quando: d.agora });
  const sis = visaoDoContainer(d, c);
  garantir(sis, `${DIR_CERTS}/${dom}`);
  porNo(sis, `${DIR_CERTS}/${dom}/${dom}.crt`, arquivoSh(`-----BEGIN CERTIFICATE-----\n(${dom}, Let's Encrypt)\n-----END CERTIFICATE-----\n`, d.agora, 0o600));
  porNo(sis, `${DIR_CERTS}/${dom}/${dom}.key`, arquivoSh('-----BEGIN EC PRIVATE KEY-----\n(chave do certificado)\n-----END EC PRIVATE KEY-----\n', d.agora, 0o600));
  porNo(sis, `${DIR_CERTS}/${dom}/${dom}.json`, arquivoSh(JSON.stringify({ emitido: d.agora, vence }), d.agora, 0o600));
  guardarVisao(d, c, sis);
  return true;
}

/* ── Subir, recarregar, parar ─────────────────────────────────────────────── */

const ABERTURA = (d: Docker) => [
  linhaDeLog(ts(d), 'info', null, 'maxprocs: Leaving GOMAXPROCS=4: CPU quota undefined'),
  linhaDeLog(ts(d), 'info', null, 'GOMEMLIMIT is updated', { package: 'github.com/KimMachineGun/automemlimit/memlimit', GOMEMLIMIT: 15181664256, previous: '__INT64_MAX__' }),
  linhaDeLog(ts(d), 'info', null, 'using config from file', { file: CAMINHO }),
];

/**
 * As linhas de quando a configuração passa a valer, na ordem em que o Caddy
 * 2.10.2 as escreveu. Com nome de site, ele liga o HTTPS e o redirecionamento;
 * só com `:80`, avisa que não há HTTPS automático para aquele servidor.
 */
function servindo(d: Docker, lido: Lido, sis: Sistema): string[] {
  const cfg = lido.cfg;
  const dominios = dominiosDe(cfg);
  const l: string[] = [
    linhaDeLog(ts(d), 'info', null, 'adapted config to JSON', { adapter: 'caddyfile' }),
    ...avisoDeFormato(d, lido.arquivo, lido.formato),
    linhaDeLog(ts(d), 'info', 'admin', 'admin endpoint started', { address: 'localhost:2019', enforce_origin: false, origins: ['//localhost:2019', '//[::1]:2019', '//127.0.0.1:2019'] }),
  ];
  const manutencao = () => linhaDeLog(ts(d), 'info', 'tls.cache.maintenance', 'started background certificate maintenance', { cache: '0xc000630700' });
  const semTls = () => [
    linhaDeLog(ts(d), 'warn', 'http', 'HTTP/2 skipped because it requires TLS', { network: 'tcp', addr: ':80' }),
    linhaDeLog(ts(d), 'warn', 'http', 'HTTP/3 skipped because it requires TLS', { network: 'tcp', addr: ':80' }),
  ];
  if (dominios.length) {
    l.push(
      manutencao(),
      linhaDeLog(ts(d), 'info', 'http.auto_https', 'server is listening only on the HTTPS port but has no TLS connection policies; adding one to enable TLS', { server_name: 'srv0', https_port: 443 }),
      linhaDeLog(ts(d), 'info', 'http.auto_https', 'enabling automatic HTTP->HTTPS redirects', { server_name: 'srv0' }),
      linhaDeLog(ts(d), 'info', 'http', 'enabling HTTP/3 listener', { addr: ':443' }),
      /* O HTTP/3 pede um buffer de UDP maior que o que o kernel do Ubuntu dá de fábrica. */
      linhaDeLog(ts(d), 'info', null, 'failed to sufficiently increase receive buffer size (was: 208 kiB, wanted: 7168 kiB, got: 416 kiB). See https://github.com/quic-go/quic-go/wiki/UDP-Buffer-Sizes for details.'),
      linhaDeLog(ts(d), 'info', 'http.log', 'server running', { name: 'srv0', protocols: ['h1', 'h2', 'h3'] }),
      ...semTls(),
      linhaDeLog(ts(d), 'info', 'http.log', 'server running', { name: 'remaining_auto_https_redirects', protocols: ['h1', 'h2', 'h3'] }),
      linhaDeLog(ts(d), 'info', 'http', 'enabling automatic TLS certificate management', { domains: dominios }),
    );
  } else {
    l.push(
      linhaDeLog(ts(d), 'warn', 'http.auto_https', 'server is listening only on the HTTP port, so no automatic HTTPS will be applied to this server', { server_name: 'srv0', http_port: 80 }),
      manutencao(),
      ...semTls(),
      linhaDeLog(ts(d), 'info', 'http.log', 'server running', { name: 'srv0', protocols: ['h1', 'h2', 'h3'] }),
    );
  }
  l.push(
    linhaDeLog(ts(d), 'info', null, 'autosaved config (load with --resume flag)', { file: '/config/caddy/autosave.json' }),
    linhaDeLog(ts(d), 'info', null, 'serving initial configuration'),
  );
  const limpo = acharSh(sis.disco, '/data/caddy/last_clean.json');
  if (!limpo) {
    l.push(linhaDeLog(ts(d), 'info', 'tls', 'cleaning storage unit', { storage: 'FileStorage:/data/caddy' }));
    porNo(sis, '/data/caddy/last_clean.json', arquivoSh(`{"tls":{"timestamp":"${new Date(d.agora * 1000).toISOString()}"}}`, d.agora));
  } else {
    l.push(linhaDeLog(ts(d), 'info', 'tls', 'storage cleaning happened too recently; skipping for now', { storage: 'FileStorage:/data/caddy', instance: '6299be37-5a9b-445c-8ba1-24cd0c684df9', try_again: d.agora + 86400, try_again_in: 86399.999 }));
  }
  l.push(linhaDeLog(ts(d), 'info', 'tls', 'finished cleaning storage units'));
  return l;
}

function avisoDeFormato(d: Docker, arquivo: string, linha: number | null): string[] {
  if (!linha) return [];
  return [linhaDeLog(ts(d), 'warn', null, "Caddyfile input is not formatted; run 'caddy fmt --overwrite' to fix inconsistencies", { adapter: 'caddyfile', file: arquivo, line: linha })];
}

/**
 * O `caddy fmt` do Caddyfile, no essencial: cada linha recuada por tabulação
 * conforme a profundidade das chaves, sem espaço sobrando nas pontas. A
 * primeira linha que difere é a que o aviso de formato aponta.
 */
export function formatarCaddyfile(texto: string): string {
  let prof = 0;
  const out: string[] = [];
  for (const bruta of texto.replace(/\s+$/, '').split('\n')) {
    const l = bruta.trim();
    if (!l) { if (out.length && out[out.length - 1] !== '') out.push(''); continue; }
    if (l.startsWith('}')) prof = Math.max(0, prof - 1);
    out.push('\t'.repeat(prof) + l.replace(/[ \t]+/g, ' '));
    if (l.endsWith('{')) prof++;
  }
  return `${out.join('\n')}\n`;
}

function primeiraLinhaDiferente(texto: string): number | null {
  const a = texto.replace(/\s+$/, '').split('\n');
  const b = formatarCaddyfile(texto).replace(/\s+$/, '').split('\n');
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? '') !== (b[i] ?? '')) return i + 1;
  return null;
}

interface Lido { cfg: ConfigDoCaddy; arquivo: string; formato: number | null }

/** Lê um Caddyfile do contêiner: a configuração, ou a frase do erro como o Caddy a escreve. */
function lerDoContainer(d: Docker, c: Container, caminho = CAMINHO): Lido | string {
  const sis = visaoDoContainer(d, c);
  const no = acharSh(sis.disco, caminho);
  if (!no) return `Error: reading config from file: open ${caminho}: no such file or directory\n`;
  if (no.tipo !== 'arquivo') return `Error: reading config from file: read ${caminho}: is a directory\n`;
  try {
    return { cfg: lerCaddyfile(no.conteudo ?? '', caminho), arquivo: caminho, formato: primeiraLinhaDiferente(no.conteudo ?? '') };
  } catch (e) {
    if (e instanceof ErroDoCaddyfile) return `Error: adapting config using caddyfile: ${e.message}\n`;
    throw e;
  }
}

/** O contêiner do Caddy subindo: as linhas do log, e o código de saída quando ele não sobe. */
export function subirCaddy(d: Docker, c: Container): { linhas: Linha[]; saiu?: number } {
  const abertura = ABERTURA(d);
  const lido = lerDoContainer(d, c);
  if (typeof lido === 'string') {
    const desfaz = linhaDeLog(ts(d), 'info', null, 'maxprocs: No GOMAXPROCS change to reset');
    return { linhas: [{ fd: 2, texto: abertura.join('') + desfaz + lido }], saiu: 1 };
  }
  const sis = visaoDoContainer(d, c);
  garantir(sis, '/data/caddy');
  const linhas: Linha[] = [{ fd: 2, texto: abertura.join('') + servindo(d, lido, sis).join('') }];
  guardarVisao(d, c, sis);
  c.caddy = { cfg: lido.cfg, pendentes: [], contaRegistrada: false };
  pedirCertificados(d, c, c.caddy, linhas);
  return { linhas };
}

const VERSAO = 'v2.10.2 h1:g/gTYjGMD0dec+UgMw8SnfmJ3I9+M2TdvoRL/Ovu6U8=';

/** Lê o `--config` e o `--adapter` de um subcomando; sem `--config`, o Caddyfile da pasta. */
function opcoesDeConfig(args: string[]): { caminho: string; erro?: string } {
  let caminho = '';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--config' || a === '-c') caminho = args[++i] ?? '';
    else if (a.startsWith('--config=')) caminho = a.slice(9);
    else if (a === '--adapter' || a === '-a') i++;
    else if (a.startsWith('--adapter=')) continue;
    else if (a === '--force' || a === '-f') continue;
    else return { caminho, erro: a.startsWith('-') ? `unknown flag: ${a}` : `unknown command "${a}"` };
  }
  return { caminho: caminho || 'Caddyfile' };
}

/**
 * O `caddy` rodado de dentro do contêiner, com `docker exec` ou no
 * `docker compose exec`: a versão, conferir um Caddyfile e recarregar o
 * Caddy que está de pé sem derrubá-lo. O `reload` é o gesto do requisito
 * 3.5 no servidor: troca a configuração sem tirar o site do ar, e uma
 * configuração errada é recusada inteira, sem mexer na que está valendo.
 */
export function comandoDoCaddy(d: Docker, c: Container, args: string[], escrever: (fd: 1 | 2, t: string) => void): number {
  const sub = args[0];
  if (sub === 'version' || sub === '-v' || sub === '--version') { escrever(1, `${VERSAO}\n`); return 0; }
  if (sub === undefined || sub === 'help' || sub === '-h' || sub === '--help') { escrever(1, AJUDA); return 0; }
  if (sub === 'validate' || sub === 'reload' || sub === 'adapt') {
    const o = opcoesDeConfig(args.slice(1));
    if (o.erro) { escrever(2, `Error: ${o.erro}\n`); return 1; }
    const caminho = o.caminho.startsWith('/') ? o.caminho : `${c.workdir.replace(/\/$/, '')}/${o.caminho}`;
    const lido = lerDoContainer(d, c, caminho);
    if (typeof lido !== 'string' || !lido.startsWith('Error: reading')) escrever(2, linhaDeLog(ts(d), 'info', null, 'using config from file', { file: o.caminho }));
    if (typeof lido === 'string') { escrever(2, lido); return 1; }
    escrever(2, linhaDeLog(ts(d), 'info', null, 'adapted config to JSON', { adapter: 'caddyfile' }));
    for (const l of avisoDeFormato(d, o.caminho, lido.formato)) escrever(2, l);
    if (sub === 'adapt') { escrever(1, `${JSON.stringify({ apps: { http: { servers: { srv0: { listen: [':443'] } } } } })}\n`); return 0; }
    if (sub === 'validate') {
      const tem = dominiosDe(lido.cfg).length > 0;
      escrever(2, linhaDeLog(ts(d), 'info', 'tls.cache.maintenance', 'started background certificate maintenance', { cache: '0xc000441a80' }));
      if (tem) {
        escrever(2, linhaDeLog(ts(d), 'info', 'http.auto_https', 'server is listening only on the HTTPS port but has no TLS connection policies; adding one to enable TLS', { server_name: 'srv0', https_port: 443 }));
        escrever(2, linhaDeLog(ts(d), 'info', 'http.auto_https', 'enabling automatic HTTP->HTTPS redirects', { server_name: 'srv0' }));
      } else {
        escrever(2, linhaDeLog(ts(d), 'warn', 'http.auto_https', 'server is listening only on the HTTP port, so no automatic HTTPS will be applied to this server', { server_name: 'srv0', http_port: 80 }));
      }
      escrever(1, 'Valid configuration\n');
      escrever(2, linhaDeLog(ts(d), 'info', 'tls.cache.maintenance', 'stopped background certificate maintenance', { cache: '0xc000441a80' }));
      escrever(2, linhaDeLog(ts(d), 'info', 'http', 'servers shutting down with eternal grace period'));
      return 0;
    }
    const e = c.caddy;
    if (!e || c.servico !== 'caddy') {
      escrever(2, 'Error: sending configuration to instance: performing request: Post "http://localhost:2019/load": dial tcp [::1]:2019: connect: connection refused\n');
      return 1;
    }
    const antes = JSON.stringify(e.cfg);
    const log: string[] = [linhaDeLog(ts(d), 'info', 'admin.api', 'received request', { method: 'POST', host: 'localhost:2019', uri: '/load', remote_ip: '127.0.0.1', remote_port: '43246' })];
    if (antes === JSON.stringify(lido.cfg)) {
      log.push(linhaDeLog(ts(d), 'info', null, 'config is unchanged'), linhaDeLog(ts(d), 'info', 'admin.api', 'load complete'));
      c.logs.push({ fd: 2, texto: log.join('') });
      return 0;
    }
    e.cfg = lido.cfg;
    const dominios = dominiosDe(lido.cfg);
    log.push(linhaDeLog(ts(d), 'info', 'admin', 'admin endpoint started', { address: 'localhost:2019', enforce_origin: false, origins: ['//localhost:2019', '//[::1]:2019', '//127.0.0.1:2019'] }));
    if (dominios.length) {
      log.push(
        linhaDeLog(ts(d), 'info', 'http.auto_https', 'server is listening only on the HTTPS port but has no TLS connection policies; adding one to enable TLS', { server_name: 'srv0', https_port: 443 }),
        linhaDeLog(ts(d), 'info', 'http.auto_https', 'enabling automatic HTTP->HTTPS redirects', { server_name: 'srv0' }),
        linhaDeLog(ts(d), 'warn', 'http', 'HTTP/2 skipped because it requires TLS', { network: 'tcp', addr: ':80' }),
        linhaDeLog(ts(d), 'warn', 'http', 'HTTP/3 skipped because it requires TLS', { network: 'tcp', addr: ':80' }),
        linhaDeLog(ts(d), 'info', 'http.log', 'server running', { name: 'remaining_auto_https_redirects', protocols: ['h1', 'h2', 'h3'] }),
        linhaDeLog(ts(d), 'info', 'http', 'enabling HTTP/3 listener', { addr: ':443' }),
        linhaDeLog(ts(d), 'info', 'http.log', 'server running', { name: 'srv0', protocols: ['h1', 'h2', 'h3'] }),
        linhaDeLog(ts(d), 'info', 'http', 'enabling automatic TLS certificate management', { domains: dominios }),
      );
    } else {
      log.push(
        linhaDeLog(ts(d), 'warn', 'http.auto_https', 'server is listening only on the HTTP port, so no automatic HTTPS will be applied to this server', { server_name: 'srv0', http_port: 80 }),
        linhaDeLog(ts(d), 'warn', 'http', 'HTTP/2 skipped because it requires TLS', { network: 'tcp', addr: ':80' }),
        linhaDeLog(ts(d), 'warn', 'http', 'HTTP/3 skipped because it requires TLS', { network: 'tcp', addr: ':80' }),
        linhaDeLog(ts(d), 'info', 'http.log', 'server running', { name: 'srv0', protocols: ['h1', 'h2', 'h3'] }),
      );
    }
    log.push(
      linhaDeLog(ts(d), 'info', 'http', 'servers shutting down with eternal grace period'),
      linhaDeLog(ts(d), 'info', null, 'autosaved config (load with --resume flag)', { file: '/config/caddy/autosave.json' }),
      linhaDeLog(ts(d), 'info', 'admin.api', 'load complete'),
      linhaDeLog(ts(d), 'info', 'admin', 'stopped previous server', { address: 'localhost:2019' }),
    );
    c.logs.push({ fd: 2, texto: log.join('') });
    e.pendentes = e.pendentes.filter(p => dominios.includes(p.dominio));
    pedirCertificados(d, c, e, c.logs);
    return 0;
  }
  if (sub === 'fmt') {
    const sobrescrever = args.includes('--overwrite') || args.includes('-w');
    const nome = args.slice(1).find(a => !a.startsWith('-')) ?? 'Caddyfile';
    const caminho = nome.startsWith('/') ? nome : `${c.workdir.replace(/\/$/, '')}/${nome}`;
    const sis = visaoDoContainer(d, c);
    const no = acharSh(sis.disco, caminho);
    if (!no || no.tipo !== 'arquivo') { escrever(2, `Error: reading input file: open ${nome}: no such file or directory\n`); return 1; }
    const formatado = formatarCaddyfile(no.conteudo ?? '');
    if (!sobrescrever) { escrever(1, formatado); return 0; }
    porNo(sis, caminho, arquivoSh(formatado, d.agora, no.modo));
    guardarVisao(d, c, sis);
    return 0;
  }
  if (['run', 'start', 'stop', 'adapt', 'environ', 'list-modules', 'hash-password', 'trust', 'untrust', 'file-server', 'reverse-proxy', 'respond', 'storage', 'build-info', 'upgrade', 'add-package', 'remove-package', 'manpage', 'completion'].includes(sub)) {
    escrever(2, `[simulador] o "caddy ${sub}" existe no Caddy de verdade, mas não neste laboratório.\n`);
    return 1;
  }
  escrever(2, `Error: unknown command "${sub}" for "caddy"\nRun 'caddy --help' for usage.\n`);
  return 1;
}

function pedirCertificados(d: Docker, c: Container, e: EstadoDoCaddy, saida: Linha[]) {
  const sis = visaoDoContainer(d, c);
  for (const dom of dominiosDe(e.cfg)) {
    if (certificadoGuardado(sis, dom, d.agora) || e.pendentes.some(p => p.dominio === dom)) continue;
    const p: Pendencia = { dominio: dom, tentativa: 1, proxima: d.agora, inicio: d.agora };
    if (!obter(d, c, e, p, saida)) e.pendentes.push(p);
  }
}

/** O relógio do Docker andou: as tentativas cuja hora chegou acontecem. */
export function tiqueDoCaddy(d: Docker) {
  for (const c of d.containers) {
    const e = c.caddy;
    if (!e || c.estado !== 'running' || c.servico !== 'caddy') continue;
    for (const p of [...e.pendentes]) {
      if (p.proxima > d.agora) continue;
      if (obter(d, c, e, p, c.logs)) e.pendentes = e.pendentes.filter(x => x !== p);
    }
  }
}

export function pararCaddy(d: Docker, c: Container) {
  c.logs.push({ fd: 2, texto: [
    linhaDeLog(ts(d), 'info', null, 'shutting down apps, then terminating', { signal: 'SIGTERM' }),
    linhaDeLog(ts(d), 'warn', null, 'exiting; byeee!! 👋', { signal: 'SIGTERM' }),
    linhaDeLog(ts(d), 'info', 'http', 'servers shutting down with eternal grace period'),
    linhaDeLog(ts(d), 'info', 'admin', 'stopped previous server', { address: 'localhost:2019' }),
    linhaDeLog(ts(d), 'info', null, 'shutdown complete', { signal: 'SIGTERM', exit_code: 0 }),
  ].join('') });
  c.caddy = undefined;
}

/* ── Os pedidos ───────────────────────────────────────────────────────────── */

export interface PedidoAoCaddy { metodo: string; caminho: string; host: string; porta: number; tls: boolean; cabecalhos: [string, string][]; corpo: Uint8Array; cliente: string }

export type RespostaDoCaddy =
  | { tipo: 'http'; versao: '1.1' | '2'; status: number; frase: string; cabecalhos: [string, string][]; corpo: Uint8Array }
  | { tipo: 'tls'; alerta: 'internal error' };

const FRASES: Record<number, string> = { 200: 'OK', 201: 'Created', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 308: 'Permanent Redirect', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable' };

const DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MESES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function dataHttp(t: number): string {
  const d = new Date(t * 1000);
  const dois = (n: number) => String(n).padStart(2, '0');
  return `${DIAS[d.getUTCDay()]}, ${dois(d.getUTCDate())} ${MESES[d.getUTCMonth()]} ${d.getUTCFullYear()} ${dois(d.getUTCHours())}:${dois(d.getUTCMinutes())}:${dois(d.getUTCSeconds())} GMT`;
}

/**
 * Os cabeçalhos como o servidor HTTP/2 do Go os escreve: os do mapa em ordem
 * de nome, depois o tamanho, e a data por último quando ninguém a pôs.
 */
function ordemDoH2(mapa: [string, string][], tamanho: number | null, agora: number): [string, string][] {
  const temData = mapa.some(([k]) => k === 'date');
  const out = mapa.filter(([k]) => k !== 'content-length').sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  if (tamanho !== null) out.push(['content-length', String(tamanho)]);
  if (!temData) out.push(['date', dataHttp(agora)]);
  return out;
}

const vazio = new Uint8Array(0);

/** O site da configuração que atende aquele nome. */
function siteDe(cfg: ConfigDoCaddy, host: string): Site | undefined {
  return cfg.sites.find(s => s.enderecos.some(e => e.replace(/^https?:\/\//, '').replace(/:\d+$/, '') === host));
}

export function atenderNoCaddy(d: Docker, c: Container, ctx: Contexto, p: PedidoAoCaddy): RespostaDoCaddy {
  const e = c.caddy;
  if (!e) return { tipo: 'tls', alerta: 'internal error' };
  if (!p.tls) {
    /* A porta 80: o redirecionamento automático, para qualquer nome. */
    return {
      tipo: 'http', versao: '1.1', status: 308, frase: 'Permanent Redirect', corpo: vazio,
      cabecalhos: [['Connection', 'close'], ['Location', `https://${p.host}${p.caminho}`], ['Server', 'Caddy'], ['Date', dataHttp(d.agora)], ['Content-Length', '0']],
    };
  }
  const site = siteDe(e.cfg, p.host);
  if (!site || !certificadoGuardado(visaoDoContainer(d, c), p.host, d.agora)) return { tipo: 'tls', alerta: 'internal error' };
  const altSvc: [string, string] = ['alt-svc', 'h3=":443"; ma=2592000'];
  const proxy = site.diretivas.find(x => x.nome === 'reverse_proxy');
  const responde = site.diretivas.find(x => x.nome === 'respond');
  if (!proxy) {
    if (responde) {
      const corpo = new TextEncoder().encode(responde.args[0] ?? '');
      const status = Number(responde.args[1] ?? 200);
      return { tipo: 'http', versao: '2', status, frase: FRASES[status] ?? '', corpo, cabecalhos: ordemDoH2([altSvc, ['content-type', 'text/plain; charset=utf-8'], ['server', 'Caddy']], corpo.length, d.agora) };
    }
    return { tipo: 'http', versao: '2', status: 200, frase: 'OK', corpo: vazio, cabecalhos: ordemDoH2([altSvc, ['server', 'Caddy']], 0, d.agora) };
  }
  const r = encaminhar(d, c, ctx, proxy.args[0] ?? '', p);
  if (typeof r === 'string') {
    registrarErro(d, c, p, r);
    return { tipo: 'http', versao: '2', status: 502, frase: 'Bad Gateway', corpo: vazio, cabecalhos: ordemDoH2([altSvc, ['server', 'Caddy']], 0, d.agora) };
  }
  const mapa: [string, string][] = [altSvc, ...r.cabecalhos.filter(([k]) => !['connection', 'keep-alive', 'transfer-encoding'].includes(k)), ['via', `${r.versao} Caddy`]];
  return { tipo: 'http', versao: '2', status: r.status, frase: FRASES[r.status] ?? '', corpo: r.corpo, cabecalhos: ordemDoH2(mapa, r.corpo.length, d.agora) };
}

function registrarErro(d: Docker, c: Container, p: PedidoAoCaddy, msg: string) {
  const cabecalhos: Record<string, string[]> = {};
  for (const [k, v] of p.cabecalhos) cabecalhos[k.replace(/(^|-)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())] = [v];
  c.logs.push({ fd: 2, texto: linhaDeLog(ts(d), 'error', 'http.log.error', msg, {
    request: { remote_ip: p.cliente, remote_port: '59742', client_ip: p.cliente, proto: 'HTTP/2.0', method: p.metodo, host: p.host, uri: p.caminho, headers: cabecalhos, tls: { resumed: false, version: 772, cipher_suite: 4865, proto: 'h2', server_name: p.host } },
    duration: 0.001498865, status: 502, err_id: 'ns9mpc741', err_trace: 'reverseproxy.statusError (reverseproxy.go:1390)',
  }) });
}

/**
 * O pedido entregue ao aplicativo pela rede do compose. O nome do upstream é
 * achado como o resolvedor do Docker acha: entre os vizinhos que estão de pé
 * na mesma rede. O `localhost` de dentro do contêiner do Caddy é o próprio
 * Caddy — o erro de quem copia o exemplo da documentação de quem roda tudo
 * numa máquina só.
 */
function encaminhar(d: Docker, c: Container, ctx: Contexto, upstream: string, p: PedidoAoCaddy): { versao: string; status: number; cabecalhos: [string, string][]; corpo: Uint8Array } | string {
  const [host, portaTxt = '80'] = upstream.replace(/^https?:\/\//, '').split(':');
  const porta = Number(portaTxt);
  if (host === 'localhost' || host === '127.0.0.1') return `dial tcp 127.0.0.1:${porta}: connect: connection refused`;
  const minhas = new Set((c.redes ?? []).map(r => r.rede));
  let alvo: Container | undefined;
  let ip = '';
  for (const x of d.containers) {
    if (x === c || x.estado !== 'running') continue;
    const lig = (x.redes ?? []).find(r => minhas.has(r.rede) && (r.apelidos.includes(host) || x.nome === host));
    if (lig) { alvo = x; ip = lig.ip; break; }
  }
  if (!alvo) return `dial tcp: lookup ${host} on 127.0.0.11:53: no such host`;
  if (alvo.servico === 'nginx' && porta === 80) {
    const r = atenderNoNginx(d, alvo, visaoDoContainer(d, alvo), p.caminho, p.host, porta);
    const [primeira, ...resto] = r.cabecalhos.trimEnd().split('\n');
    return {
      versao: /^HTTP\/(\d\.\d)/.exec(primeira)?.[1] ?? '1.1', status: Number(primeira.split(' ')[1]),
      cabecalhos: resto.filter(Boolean).map(l => [l.slice(0, l.indexOf(':')).toLowerCase(), l.slice(l.indexOf(':') + 1).trim()] as [string, string]),
      corpo: new TextEncoder().encode(r.corpo),
    };
  }
  if (alvo.servico !== 'python' || !alvo.ouve || alvo.ouve.porta !== porta || ['127.0.0.1', 'localhost'].includes(alvo.ouve.endereco)) {
    return `dial tcp ${ip}:${porta}: connect: connection refused`;
  }
  const meuIp = (c.redes ?? []).find(r => minhas.has(r.rede))?.ip ?? '172.18.0.2';
  const linhas = [`${p.metodo} ${p.caminho} HTTP/1.1`, `Host: ${p.host}`, ...p.cabecalhos.map(([k, v]) => `${k.replace(/(^|-)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())}: ${v}`),
    `X-Forwarded-For: ${p.cliente}`, `X-Forwarded-Host: ${p.host}`, 'X-Forwarded-Proto: https', 'Via: 2.0 Caddy', 'Accept-Encoding: gzip'];
  if (p.corpo.length) linhas.push(`Content-Length: ${p.corpo.length}`);
  const cabeca = new TextEncoder().encode(`${linhas.join('\r\n')}\r\n\r\n`);
  const bruto = new Uint8Array(cabeca.length + p.corpo.length);
  bruto.set(cabeca);
  bruto.set(p.corpo, cabeca.length);
  const resposta = atenderNoPython(d, alvo, ctx, bruto, [meuIp, 41000 + (Math.round(d.agora) % 20000)]);
  if (!resposta || !resposta.length) return 'readfrom tcp: EOF';
  const texto = new TextDecoder().decode(resposta);
  const fim = texto.indexOf('\r\n\r\n');
  const [primeira, ...resto] = texto.slice(0, fim).split('\r\n');
  const m = /^HTTP\/(\d\.\d) (\d{3})/.exec(primeira);
  const cabecalhos = resto.map(l => [l.slice(0, l.indexOf(':')).toLowerCase(), l.slice(l.indexOf(':') + 1).trim()] as [string, string]);
  return { versao: m?.[1] ?? '1.0', status: Number(m?.[2] ?? 502), cabecalhos, corpo: resposta.slice(new TextEncoder().encode(texto.slice(0, fim + 4)).length) };
}

/** O `caddy` sem subcomando, como o 2.10.2 o escreve. */
const AJUDA = `Caddy is an extensible server platform written in Go.

At its core, Caddy merely manages configuration. Modules are plugged
in statically at compile-time to provide useful functionality. Caddy's
standard distribution includes common modules to serve HTTP, TLS,
and PKI applications, including the automation of certificates.

To run Caddy, use:

	- 'caddy run' to run Caddy in the foreground (recommended).
	- 'caddy start' to start Caddy in the background; only do this
	  if you will be keeping the terminal window open until you run
	  'caddy stop' to close the server.

When Caddy is started, it opens a locally-bound administrative socket
to which configuration can be POSTed via a restful HTTP API (see
https://caddyserver.com/docs/api).

Caddy's native configuration format is JSON. However, config adapters
can be used to convert other config formats to JSON when Caddy receives
its configuration. The Caddyfile is a built-in config adapter that is
popular for hand-written configurations due to its straightforward
syntax (see https://caddyserver.com/docs/caddyfile). Many third-party
adapters are available (see https://caddyserver.com/docs/config-adapters).
Use 'caddy adapt' to see how a config translates to JSON.

For convenience, the CLI can act as an HTTP client to give Caddy its
initial configuration for you. If a file named Caddyfile is in the
current working directory, it will do this automatically. Otherwise,
you can use the --config flag to specify the path to a config file.

Some special-purpose subcommands build and load a configuration file
for you directly from command line input; for example:

	- caddy file-server
	- caddy reverse-proxy
	- caddy respond

These commands disable the administration endpoint because their
configuration is specified solely on the command line.

In general, the most common way to run Caddy is simply:

	$ caddy run

Or, with a configuration file:

	$ caddy run --config caddy.json

If running interactively in a terminal, running Caddy in the
background may be more convenient:

	$ caddy start
	...
	$ caddy stop

This allows you to run other commands while Caddy stays running.
Be sure to stop Caddy before you close the terminal!

Depending on the system, Caddy may need permission to bind to low
ports. One way to do this on Linux is to use setcap:

	$ sudo setcap cap_net_bind_service=+ep $(which caddy)

Remember to run that command again after replacing the binary.

See the Caddy website for tutorials, configuration structure,
syntax, and module documentation: https://caddyserver.com/docs/

Custom Caddy builds are available on the Caddy download page at:
https://caddyserver.com/download

The xcaddy command can be used to build Caddy from source with or
without additional plugins: https://github.com/caddyserver/xcaddy

Where possible, Caddy should be installed using officially-supported
package installers: https://caddyserver.com/docs/install

Instructions for running Caddy in production are also available:
https://caddyserver.com/docs/running

Usage:
  caddy [command]

Examples:
  $ caddy run
  $ caddy run --config caddy.json
  $ caddy reload --config caddy.json
  $ caddy stop

Available Commands:
  adapt          Adapts a configuration to Caddy's native JSON
  add-package    Adds Caddy packages (EXPERIMENTAL)
  build-info     Prints information about this build
  completion     Generate completion script
  environ        Prints the environment
  file-server    Spins up a production-ready file server
  fmt            Formats a Caddyfile
  hash-password  Hashes a password and writes base64
  help           Help about any command
  list-modules   Lists the installed Caddy modules
  manpage        Generates the manual pages for Caddy commands
  reload         Changes the config of the running Caddy instance
  remove-package Removes Caddy packages (EXPERIMENTAL)
  respond        Simple, hard-coded HTTP responses for development and testing
  reverse-proxy  A quick and production-ready reverse proxy
  run            Starts the Caddy process and blocks indefinitely
  start          Starts the Caddy process in the background and then returns
  stop           Gracefully stops a started Caddy process
  storage        Commands for working with Caddy's storage (EXPERIMENTAL)
  trust          Installs a CA certificate into local trust stores
  untrust        Untrusts a locally-trusted CA certificate
  upgrade        Upgrade Caddy (EXPERIMENTAL)
  validate       Tests whether a configuration file is valid
  version        Prints the version

Flags:
  -h, --help      help for caddy
  -v, --version   version for caddy

Use "caddy [command] --help" for more information about a command.

Full documentation is available at:
https://caddyserver.com/docs/command-line
`;
