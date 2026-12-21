import type { ExecutorGo } from './goExecucao';
import { subjacente, metodosDe, type Tipo } from './goTipos';
import { zero, bytesDe, textoDeBytes, chaveDe, formatarV, type Valor, type Caixa, type Fatia, type Mapa, type Ptr, type Struct, type Celula } from './goValores';
import {
  ErroJson, codificarJson, recuarJson, lerDocumento, lerDoFluxo, jsonValido, conferirAlvo, decodificarNoAlvo,
} from './goJson';

/**
 * Os nativos de `net/url`, `log`, `encoding/json` e `net/http` (veja
 * `goBibliotecaWeb.ts`). As ferramentas de `goNativos.ts` chegam por
 * parâmetro, e não por import: aquele arquivo importa este, e um laço de
 * módulos devolveria `undefined` calado no meio da inicialização.
 *
 * O servidor tem três regras que erram calado se escritas do jeito óbvio,
 * todas do `net/http` de verdade e todas medidas nele:
 *
 * - **o casamento de rotas é o do Go 1.22**: ganha o padrão mais específico,
 *   e não o primeiro registrado; dois padrões em que nenhum é mais
 *   específico que o outro derrubam o programa no registro, dizendo onde
 *   cada um foi registrado; o caminho sem a barra do fim é redirecionado com
 *   301 para o que tem; e um caminho que existe com outro método responde
 *   405 com o `Allow`, e não 404;
 * - **os cabeçalhos valem no momento do `WriteHeader`**: mexer neles depois
 *   não muda nada, e o segundo `WriteHeader` não muda o código — escreve no
 *   log "superfluous response.WriteHeader call", com a linha de quem chamou;
 * - **o que ninguém declarou se adivinha**: sem `Content-Type`, o tipo sai
 *   dos primeiros bytes do corpo, e um JSON escrito à mão vai como
 *   `text/plain`. É por isso que se escreve o `Header().Set` antes.
 */

type Ger<T> = Generator<'pausa' | 'bloqueia', T, unknown>;
type Nativo = (x: ExecutorGo, args: Valor[], recv?: Valor) => Valor[] | Ger<Valor[]>;

export interface AjudantesDaWeb {
  itensDe: (v: Valor) => Valor[];
  fatiaDe: (vs: Valor[]) => Fatia;
  bytesComoFatia: (s: string) => Fatia;
  textoDaFatiaDeBytes: (v: Valor) => string;
  struct: (x: ExecutorGo, pacote: string, nome: string, valores: Valor[]) => Struct;
  erroDe: (x: ExecutorGo, pacote: string, nome: string, valores: Valor[]) => Caixa;
  novoErro: (x: ExecutorGo, msg: string) => Caixa;
  globalDoPacote: (x: ExecutorGo, pacote: string, nome: string) => Celula;
  sprint: (x: ExecutorGo, args: Valor[], linha: boolean) => string;
  sprintf: (x: ExecutorGo, formato: string, args: Valor[]) => string;
}

const txt = (v: Valor) => v as string;
const num = (v: Valor) => v as number;

/** A pasta do Go no computador do clube: é ela que a pilha das funções da biblioteca escreve. */
export const GOROOT = '/usr/local/go';

const TEXTOS_DE_STATUS: Record<number, string> = {
  100: 'Continue', 101: 'Switching Protocols', 200: 'OK', 201: 'Created', 202: 'Accepted', 203: 'Non-Authoritative Information',
  204: 'No Content', 205: 'Reset Content', 206: 'Partial Content', 300: 'Multiple Choices', 301: 'Moved Permanently', 302: 'Found',
  303: 'See Other', 304: 'Not Modified', 307: 'Temporary Redirect', 308: 'Permanent Redirect', 400: 'Bad Request', 401: 'Unauthorized',
  402: 'Payment Required', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 406: 'Not Acceptable', 408: 'Request Timeout',
  409: 'Conflict', 410: 'Gone', 411: 'Length Required', 412: 'Precondition Failed', 413: 'Request Entity Too Large',
  415: 'Unsupported Media Type', 418: "I'm a teapot", 422: 'Unprocessable Entity', 428: 'Precondition Required',
  429: 'Too Many Requests', 500: 'Internal Server Error', 501: 'Not Implemented', 502: 'Bad Gateway', 503: 'Service Unavailable',
  504: 'Gateway Timeout', 505: 'HTTP Version Not Supported',
};

export const textoDoStatus = (c: number) => TEXTOS_DE_STATUS[c] ?? '';

// ---------- o cabeçalho e a busca ----------

export function chaveCanonica(s: string): string {
  // o textproto devolve como está o que tem caractere que cabeçalho não aceita
  if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(s)) return s;
  return s.toLowerCase().replace(/(^|-)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase());
}

function desescapar(s: string, mais: boolean): string | null {
  const b: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '%') {
      const h = s.slice(i + 1, i + 3);
      if (!/^[0-9a-fA-F]{2}$/.test(h)) return null;
      b.push(parseInt(h, 16));
      i += 2;
    } else if (c === '+' && mais) b.push(0x20);
    else b.push(...bytesDe(c));
  }
  return textoDeBytes(b);
}

function escapar(s: string, modo: 'busca' | 'caminho'): string {
  let r = '';
  for (const b of bytesDe(s)) {
    const c = String.fromCharCode(b);
    if (/[A-Za-z0-9\-_.~]/.test(c)) r += c;
    else if (c === ' ' && modo === 'busca') r += '+';
    else if (modo === 'caminho' && /[$&+,/:;=@]/.test(c) && c !== '/') r += c;
    else r += `%${b.toString(16).toUpperCase().padStart(2, '0')}`;
  }
  return r;
}

/** O `url.ParseQuery`: pares separados por `&`, e o par com escape ruim fica de fora, com o erro. */
function lerBusca(q: string): { pares: [string, string][]; erro: string | null } {
  const pares: [string, string][] = [];
  let erro: string | null = null;
  for (const parte of q.split('&')) {
    if (!parte) continue;
    if (parte.includes(';')) { erro ??= 'invalid semicolon separator in query'; continue; }
    const i = parte.indexOf('=');
    const kc = i < 0 ? parte : parte.slice(0, i);
    const vc = i < 0 ? '' : parte.slice(i + 1);
    const k = desescapar(kc, true);
    if (k === null) { erro ??= `invalid URL escape ${JSON.stringify(kc.slice(kc.indexOf('%'), kc.indexOf('%') + 3))}`; continue; }
    const v = desescapar(vc, true);
    if (v === null) { erro ??= `invalid URL escape ${JSON.stringify(vc.slice(vc.indexOf('%'), vc.indexOf('%') + 3))}`; continue; }
    pares.push([k, v]);
  }
  return { pares, erro };
}

function mapaDeListas(aj: AjudantesDaWeb, pares: [string, string][]): Mapa {
  const m: Mapa = { k: 'mapa', m: new Map() };
  for (const [k, v] of pares) {
    const e = m.m.get(chaveDe(k));
    if (e) {
      const f = e.c.v as Fatia;
      e.c.v = aj.fatiaDe([...aj.itensDe(f), v]);
    } else m.m.set(chaveDe(k), { chave: k, c: { v: aj.fatiaDe([v]) } });
  }
  return m;
}

function paresDoMapa(aj: AjudantesDaWeb, m: Mapa | null): [string, string[]][] {
  if (!m) return [];
  return [...m.m.values()].map(e => [e.chave as string, aj.itensDe(e.c.v) as string[]]);
}

// ---------- o log ----------

interface EstadoDoLog { flags: number; prefixo: string }

function estadoDoLog(x: ExecutorGo): EstadoDoLog {
  const ex = x as unknown as { log?: EstadoDoLog };
  return (ex.log ??= { flags: 3, prefixo: '' });
}

/** A data e a hora do relógio simulado, no fuso de Brasília, como o `log` escreve. */
export function carimboDoLog(x: ExecutorGo, flags = 3): string {
  const ns = x.agoraNs();
  const d = new Date(Math.floor(ns / 1e6) - 3 * 3600 * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  let s = '';
  if (flags & 1) s += `${d.getUTCFullYear()}/${p(d.getUTCMonth() + 1)}/${p(d.getUTCDate())} `;
  if (flags & 6) {
    s += `${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`;
    if (flags & 4) s += `.${p(Math.floor(ns / 1000) % 1_000_000, 6)}`;
    s += ' ';
  }
  return s;
}

export function escreverNoLog(x: ExecutorGo, msg: string) {
  const e = estadoDoLog(x);
  let s = msg.endsWith('\n') ? msg : `${msg}\n`;
  const carimbo = carimboDoLog(x, e.flags);
  s = e.flags & 64 ? `${carimbo}${e.prefixo}${s}` : `${e.prefixo}${carimbo}${s}`;
  x.escrever('erro', s);
}

// ---------- o servidor ----------

interface Segmento { s: string; wild: boolean; multi: boolean }
interface Padrao { texto: string; metodo: string; host: string; segs: Segmento[] }
interface Rota { padrao: Padrao; handler: Valor; onde: string }
export interface Registro { rotas: Rota[] }

type Relacao = 'equivalente' | 'disjunto' | 'mais-geral' | 'mais-especifico' | 'sobrepoe';

function inversa(r: Relacao): Relacao {
  return r === 'mais-geral' ? 'mais-especifico' : r === 'mais-especifico' ? 'mais-geral' : r;
}

function combinar(r1: Relacao, r2: Relacao): Relacao {
  switch (r1) {
    case 'equivalente': return r2;
    case 'disjunto': return 'disjunto';
    case 'sobrepoe': return r2 === 'disjunto' ? 'disjunto' : 'sobrepoe';
    default:
      if (r2 === 'equivalente') return r1;
      if (r2 === inversa(r1)) return 'sobrepoe';
      return r2;
  }
}

function compararMetodos(a: Padrao, b: Padrao): Relacao {
  if (a.metodo === b.metodo) return 'equivalente';
  if (a.metodo === '') return 'mais-geral';
  if (b.metodo === '') return 'mais-especifico';
  if (a.metodo === 'GET' && b.metodo === 'HEAD') return 'mais-geral';
  if (b.metodo === 'GET' && a.metodo === 'HEAD') return 'mais-especifico';
  return 'disjunto';
}

function compararSegmentos(a: Segmento, b: Segmento): Relacao {
  if (a.multi && b.multi) return 'equivalente';
  if (a.multi) return 'mais-geral';
  if (b.multi) return 'mais-especifico';
  if (a.wild && b.wild) return 'equivalente';
  if (a.wild) return b.s === '/' ? 'disjunto' : 'mais-geral';
  if (b.wild) return a.s === '/' ? 'disjunto' : 'mais-especifico';
  return a.s === b.s ? 'equivalente' : 'disjunto';
}

const ultimo = (p: Padrao) => p.segs[p.segs.length - 1];

function compararCaminhos(a: Padrao, b: Padrao): Relacao {
  if (a.segs.length !== b.segs.length && !ultimo(a).multi && !ultimo(b).multi) return 'disjunto';
  let rel: Relacao = 'equivalente';
  const n = Math.min(a.segs.length, b.segs.length);
  for (let i = 0; i < n; i++) {
    rel = combinar(rel, compararSegmentos(a.segs[i], b.segs[i]));
    if (rel === 'disjunto') return rel;
  }
  if (a.segs.length === b.segs.length) return rel;
  if (a.segs.length < b.segs.length && ultimo(a).multi) return combinar(rel, 'mais-geral');
  if (b.segs.length < a.segs.length && ultimo(b).multi) return combinar(rel, 'mais-especifico');
  return 'disjunto';
}

function compararPadroes(a: Padrao, b: Padrao): Relacao {
  const m = compararMetodos(a, b);
  if (m === 'disjunto') return 'disjunto';
  return combinar(m, compararCaminhos(a, b));
}

function escreverSegmento(s: Segmento): string {
  return `/${!s.multi && s.s !== '/' ? s.s : ''}`;
}

function caminhoComum(a: Padrao, b: Padrao): string {
  let r = '';
  const n = Math.min(a.segs.length, b.segs.length);
  for (let i = 0; i < n; i++) r += escreverSegmento(a.segs[i].wild ? b.segs[i] : a.segs[i]);
  const resto = a.segs.length > n ? a.segs.slice(n) : b.segs.slice(n);
  for (const s of resto) r += escreverSegmento(s);
  return r;
}

function caminhoDiferente(a: Padrao, b: Padrao): string {
  let r = '';
  const n = Math.min(a.segs.length, b.segs.length);
  for (let i = 0; i < n; i++) {
    const s1 = a.segs[i], s2 = b.segs[i];
    if (s1.multi && s2.multi) return `${r}/`;
    if (s1.multi && !s2.multi) {
      r += '/';
      if (s2.s === '/') r += s1.s || 'x';
      return r;
    }
    if (!s1.multi && s2.multi) r += escreverSegmento(s1);
    else if (s1.wild && s2.wild) r += escreverSegmento(s1);
    else if (s1.wild && !s2.wild) r += s1.s !== s2.s ? escreverSegmento(s1) : `/~${s2.s}`;
    else r += escreverSegmento(s1);
  }
  const resto = a.segs.length > n ? a.segs.slice(n) : b.segs.slice(n);
  for (const s of resto) r += escreverSegmento(s);
  return r;
}

function descreverConflito(a: Padrao, b: Padrao): string {
  const m = compararMetodos(a, b);
  const c = compararCaminhos(a, b);
  const rel = combinar(m, c);
  if (rel === 'equivalente') return `${a.texto} matches the same requests as ${b.texto}`;
  if (c === 'sobrepoe') {
    return `${a.texto} and ${b.texto} both match some paths, like ${JSON.stringify(caminhoComum(a, b))}.\n`
      + `But neither is more specific than the other.\n`
      + `${a.texto} matches ${JSON.stringify(caminhoDiferente(a, b))}, but ${b.texto} doesn't.\n`
      + `${b.texto} matches ${JSON.stringify(caminhoDiferente(b, a))}, but ${a.texto} doesn't.`;
  }
  if (m === 'mais-geral' && c === 'mais-especifico') return `${a.texto} matches more methods than ${b.texto}, but has a more specific path pattern`;
  if (m === 'mais-especifico' && c === 'mais-geral') return `${a.texto} matches fewer methods than ${b.texto}, but has a more general path pattern`;
  return `${a.texto} and ${b.texto} conflict`;
}

/** O `path.Clean` com a barra do fim preservada, que é o que o `ServeMux` faz antes de casar. */
export function limparCaminho(p: string): string {
  if (p === '') return '/';
  const abs = p.startsWith('/') ? p : `/${p}`;
  const partes: string[] = [];
  for (const s of abs.split('/')) {
    if (s === '' || s === '.') continue;
    if (s === '..') partes.pop(); else partes.push(s);
  }
  let r = `/${partes.join('/')}`;
  if (p.endsWith('/') && r !== '/') r += '/';
  return r;
}

function lerPadrao(s: string): Padrao {
  let off = 0;
  const falha = (msg: string): never => { throw new Error(`parsing ${JSON.stringify(s)}: at offset ${off}: ${msg}`); };
  if (!s) throw new Error('parsing "": at offset 0: empty pattern');
  let metodo = '';
  let resto = s;
  const sp = s.search(/[ \t]/);
  if (sp >= 0) {
    metodo = s.slice(0, sp);
    resto = s.slice(sp + 1).replace(/^[ \t]+/, '');
    if (!/^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/.test(metodo)) falha(`invalid method ${JSON.stringify(metodo)}`);
    off = metodo.length + 1;
  }
  const i = resto.indexOf('/');
  if (i < 0) falha('host/path missing /');
  const host = resto.slice(0, i);
  if (host.includes('{')) { off += host.indexOf('{'); falha("host contains '{' (missing initial '/'?)"); }
  resto = resto.slice(i);
  off += i;
  if (metodo && metodo !== 'CONNECT' && resto !== limparCaminho(resto)) falha('non-CONNECT pattern with unclean path can never match');
  const segs: Segmento[] = [];
  const vistos = new Set<string>();
  while (resto.length) {
    resto = resto.slice(1);
    off = s.length - resto.length;
    if (!resto.length) { segs.push({ s: '', wild: true, multi: true }); break; }
    let j = resto.indexOf('/');
    if (j < 0) j = resto.length;
    const seg = resto.slice(0, j);
    resto = resto.slice(j);
    const k = seg.indexOf('{');
    if (k < 0) { segs.push({ s: desescapar(seg, false) ?? seg, wild: false, multi: false }); continue; }
    if (k !== 0) falha("bad wildcard segment (must start with '{')");
    if (!seg.endsWith('}')) falha("bad wildcard segment (must end with '}')");
    let nome = seg.slice(1, -1);
    if (nome === '$') {
      if (resto.length) falha('{$} not at end');
      segs.push({ s: '/', wild: false, multi: false });
      break;
    }
    const multi = nome.endsWith('...');
    if (multi) nome = nome.slice(0, -3);
    if (multi && resto.length) falha('{...} wildcard not at end');
    if (!nome) falha('empty wildcard');
    if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(nome)) falha(`bad wildcard name ${JSON.stringify(nome)}`);
    if (vistos.has(nome)) falha(`duplicate wildcard name ${JSON.stringify(nome)}`);
    vistos.add(nome);
    segs.push({ s: nome, wild: true, multi });
  }
  return { texto: s, metodo, host, segs };
}

function casar(p: Padrao, metodo: string, host: string, caminho: string, comMetodo: boolean): Map<string, string> | null {
  if (comMetodo && p.metodo && p.metodo !== metodo && !(p.metodo === 'GET' && metodo === 'HEAD')) return null;
  if (p.host && p.host !== host) return null;
  const partes = caminho.slice(1).split('/');
  const valores = new Map<string, string>();
  for (let i = 0; i < p.segs.length; i++) {
    const s = p.segs[i];
    if (s.multi) {
      if (s.s) valores.set(s.s, partes.slice(i).map(x => desescapar(x, false) ?? x).join('/'));
      return valores;
    }
    if (!s.wild && s.s === '/') return partes.length === i + 1 && partes[i] === '' ? valores : null;
    if (i >= partes.length) return null;
    if (s.wild) {
      if (partes[i] === '') return null;
      valores.set(s.s, desescapar(partes[i], false) ?? partes[i]);
    } else if ((desescapar(partes[i], false) ?? partes[i]) !== s.s) return null;
  }
  return partes.length === p.segs.length ? valores : null;
}

function acharRota(reg: Registro, metodo: string, host: string, caminho: string): { rota: Rota; valores: Map<string, string> } | null {
  let melhor: { rota: Rota; valores: Map<string, string> } | null = null;
  for (const rota of reg.rotas) {
    const v = casar(rota.padrao, metodo, host, caminho, true);
    if (!v) continue;
    if (!melhor || compararPadroes(rota.padrao, melhor.rota.padrao) === 'mais-especifico') melhor = { rota, valores: v };
  }
  return melhor;
}

function casamentoExato(r: { rota: Rota } | null, caminho: string): boolean {
  if (!r) return false;
  const p = r.rota.padrao;
  if (!ultimo(p).multi) return true;
  if (!caminho.endsWith('/')) return false;
  return p.segs.length === caminho.split('/').length - 1;
}

export function registroDe(mux: Valor): Registro {
  const st = (mux as Ptr).c.v as Struct;
  return (st.nativo ??= { rotas: [] }) as Registro;
}

export interface EstadoDaResposta {
  status: number;
  enviados: [string, string][] | null;
  corpo: number[];
  metodo: string;
}

function cabecalhosDoMapa(aj: AjudantesDaWeb, m: Mapa | null): [string, string][] {
  const pares = paresDoMapa(aj, m).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const r: [string, string][] = [];
  for (const [k, vs] of pares) for (const v of vs) r.push([k, v]);
  return r;
}

export function estadoDaResposta(w: Valor): EstadoDaResposta {
  return ((w as Ptr).c.v as Struct).nativo as EstadoDaResposta;
}

/** O mapa de cabeçalhos de um `ResponseWriter`, pelo método `Header` dele: quem embrulhou a resposta vê a chamada. */
function* cabecalhoDe(x: ExecutorGo, w: Valor): Ger<Mapa> {
  const c = w as Caixa;
  return (yield* x.chamarMetodoDinamico(metodosDe(c.t).get('Header')!, c.v, c.t, []))[0] as Mapa;
}

function definirCabecalho(aj: AjudantesDaWeb, m: Mapa, k: string, v: string) {
  m.m.set(chaveDe(k), { chave: k, c: { v: aj.fatiaDe([v]) } });
}

const SEM_CORPO = (s: number) => (s >= 100 && s < 200) || s === 204 || s === 304;

/** O `DetectContentType`, no pedaço que um servidor de clube encontra. */
export function adivinharTipo(corpo: number[]): string {
  const b = corpo.slice(0, 512);
  let i = 0;
  while (i < b.length && [0x09, 0x0a, 0x0c, 0x0d, 0x20].includes(b[i])) i++;
  const resto = String.fromCharCode(...b.slice(i)).toUpperCase();
  const html = ['<!DOCTYPE HTML', '<HTML', '<HEAD', '<SCRIPT', '<IFRAME', '<H1', '<DIV', '<FONT', '<TABLE', '<A', '<STYLE', '<TITLE', '<B', '<BODY', '<BR', '<P', '<!--'];
  for (const sig of html) {
    if (resto.startsWith(sig)) {
      const prox = resto.charCodeAt(sig.length);
      if (prox === 0x20 || prox === 0x3e) return 'text/html; charset=utf-8';
    }
  }
  if (resto.startsWith('<?XML')) return 'text/xml; charset=utf-8';
  const cru = String.fromCharCode(...b);
  if (cru.startsWith('%PDF-')) return 'application/pdf';
  if (cru.startsWith('\x89PNG\r\n\x1a\n')) return 'image/png';
  if (cru.startsWith('GIF87a') || cru.startsWith('GIF89a')) return 'image/gif';
  if (cru.startsWith('\xff\xd8\xff')) return 'image/jpeg';
  for (const c of b) if (c <= 0x08 || c === 0x0b || (c >= 0x0e && c <= 0x1a) || (c >= 0x1c && c <= 0x1f)) return 'application/octet-stream';
  return 'text/plain; charset=utf-8';
}

/** A data do cabeçalho `Date`, sempre em GMT, no relógio simulado. */
export function dataHttp(ns: number): string {
  return new Date(Math.floor(ns / 1e6)).toUTCString();
}

/** O que sai pela conexão quando o handler termina: os cabeçalhos na ordem do Go e o corpo. */
export function montarResposta(aj: AjudantesDaWeb, x: ExecutorGo, w: Valor) {
  const e = estadoDaResposta(w);
  if (!e.status) escreverCabecalho(aj, x, w, 200);
  const enviados = e.enviados!;
  const tem = (k: string) => enviados.some(([c]) => c === k);
  const cab: [string, string][] = [...enviados];
  if (!tem('Date')) cab.push(['Date', dataHttp(x.agoraNs())]);
  if (!SEM_CORPO(e.status)) {
    const grande = e.corpo.length > 2048;
    if (!tem('Content-Length') && !grande) cab.push(['Content-Length', String(e.corpo.length)]);
    if (!tem('Content-Type') && e.corpo.length) cab.push(['Content-Type', adivinharTipo(e.corpo)]);
    if (!tem('Content-Length') && grande) cab.push(['Transfer-Encoding', 'chunked']);
  }
  const corpo = e.metodo === 'HEAD' || SEM_CORPO(e.status) ? [] : e.corpo;
  return {
    status: e.status, mensagem: textoDoStatus(e.status), cabecalhos: cab,
    corpo: textoDeBytes(corpo), bytes: corpo.length,
  };
}

function quemChamou(x: ExecutorGo): string {
  const q = x.quadrosDe(x.atual)[0];
  return q ? `${q.funcao} (${q.arq}:${q.lin})` : 'net/http';
}

function escreverCabecalho(aj: AjudantesDaWeb, x: ExecutorGo, w: Valor, codigo: number) {
  const e = estadoDaResposta(w);
  if (e.status) {
    escreverNoLog(x, `http: superfluous response.WriteHeader call from ${quemChamou(x)}`);
    return;
  }
  if (codigo < 100 || codigo > 999) throw x.panicoTexto(`invalid WriteHeader code ${codigo}`);
  e.status = codigo;
  e.enviados = cabecalhosDoMapa(aj, ((w as Ptr).c.v as Struct).c[0].v as Mapa);
}

function ehWriterDeArquivo(w: Valor): boolean {
  const c = w as Caixa | null;
  return !!c && c.t.k === 'ptr' && c.t.el.k === 'nomeado' && ((c.t.el.pacote === 'os' && c.t.el.nome === 'File') || (c.t.el.pacote === 'strings' && c.t.el.nome === 'Builder'));
}

/** Escreve num `io.Writer` qualquer: arquivo e Builder pelo atalho, o resto chamando o `Write` dele. */
export function* escreverNoWriter(x: ExecutorGo, aj: AjudantesDaWeb, w: Valor, texto: string, atalho: (w: Valor, t: string) => void): Ger<Valor[]> {
  const c = w as Caixa | null;
  if (c === null) throw x.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
  if (ehWriterDeArquivo(w)) { atalho(w, texto); return [bytesDe(texto).length, null]; }
  const m = metodosDe(c.t).get('Write');
  if (!m) { atalho(w, texto); return [bytesDe(texto).length, null]; }
  return yield* x.chamarMetodoDinamico(m, c.v, c.t, [aj.bytesComoFatia(texto)]);
}

function tipoDaResposta(x: ExecutorGo): Tipo {
  return { k: 'ptr', el: x.tipoDaBiblioteca('net/http', 'response') };
}

/** O `ResponseWriter` de um pedido: um `*response` com o mapa de cabeçalhos e o estado do que foi escrito. */
export function novaResposta(x: ExecutorGo, aj: AjudantesDaWeb, metodo: string): Caixa {
  const st = aj.struct(x, 'net/http', 'response', [{ k: 'mapa', m: new Map() } as Mapa]);
  st.nativo = { status: 0, enviados: null, corpo: [], metodo } satisfies EstadoDaResposta;
  return { k: 'caixa', t: tipoDaResposta(x), v: { k: 'ptr', c: { v: st } } };
}

export interface PedidoQueChegaGo { metodo: string; caminho: string; cabecalhos: [string, string][]; corpo: string; porta: number; portaDoCliente: number }

/** O `*http.Request` de um pedido, montado como o servidor do Go monta. */
export function novoPedido(x: ExecutorGo, aj: AjudantesDaWeb, p: PedidoQueChegaGo): Ptr {
  const q = p.caminho.indexOf('?');
  const bruto = q < 0 ? p.caminho : p.caminho.slice(0, q);
  const busca = q < 0 ? '' : p.caminho.slice(q + 1);
  const url = aj.struct(x, 'net/url', 'URL', ['', '', desescapar(bruto, false) ?? bruto, busca]);
  const cab: [string, string][] = p.cabecalhos.map(([k, v]) => [chaveCanonica(k), v]);
  const tamanho = bytesDe(p.corpo).length;
  if (tamanho && !cab.some(([k]) => k === 'Content-Length')) cab.push(['Content-Length', String(tamanho)]);
  const mapa = mapaDeListas(aj, cab);
  const leitor = { k: 'ptr', c: { v: aj.struct(x, 'strings', 'Reader', [p.corpo]) } } as Ptr;
  const corpoSt = aj.struct(x, 'net/http', 'corpo', [leitor]);
  const corpo: Caixa = { k: 'caixa', t: { k: 'ptr', el: x.tipoDaBiblioteca('net/http', 'corpo') }, v: { k: 'ptr', c: { v: corpoSt } } };
  const req = aj.struct(x, 'net/http', 'Request', [
    p.metodo, { k: 'ptr', c: { v: url } }, 'HTTP/1.1', mapa, corpo, tamanho, `localhost:${p.porta}`,
    `127.0.0.1:${p.portaDoCliente}`, p.caminho, '', null,
  ]);
  return { k: 'ptr', c: { v: req } };
}

function campo(req: Ptr, i: number): Valor { return (req.c.v as Struct).c[i].v; }

/** O handler de um pedido no `ServeMux`: a rota, o redirecionamento, o 405 ou o 404. */
function* servirNoMux(x: ExecutorGo, aj: AjudantesDaWeb, mux: Valor, w: Valor, r: Valor): Ger<Valor[]> {
  const reg = registroDe(mux);
  const req = r as Ptr;
  const metodo = campo(req, 0) as string;
  const url = (campo(req, 1) as Ptr).c.v as Struct;
  const caminhoOriginal = url.c[2].v as string;
  const busca = url.c[3].v as string;
  const host = (campo(req, 6) as string).replace(/:\d+$/, '');
  const caminho = limparCaminho(caminhoOriginal);
  let achado = acharRota(reg, metodo, host, caminho);
  if (!casamentoExato(achado, caminho) && !caminho.endsWith('/')) {
    const comBarra = `${caminho}/`;
    const outro = acharRota(reg, metodo, host, comBarra);
    if (casamentoExato(outro, comBarra)) return yield* redirecionar(x, aj, w, metodo, comBarra + (busca ? `?${busca}` : ''), 301);
  }
  if (caminho !== caminhoOriginal) return yield* redirecionar(x, aj, w, metodo, caminho + (busca ? `?${busca}` : ''), 301);
  if (!achado) {
    const metodos = new Set<string>();
    for (const rota of reg.rotas) {
      if (rota.padrao.metodo && casar(rota.padrao, metodo, host, caminho, false)) {
        metodos.add(rota.padrao.metodo);
        if (rota.padrao.metodo === 'GET') metodos.add('HEAD');
      }
    }
    if (metodos.size) {
      definirCabecalho(aj, yield* cabecalhoDe(x, w), 'Allow', [...metodos].sort().join(', '));
      return yield* erroHttp(x, aj, w, 'Method Not Allowed', 405);
    }
    return yield* erroHttp(x, aj, w, '404 page not found', 404);
  }
  const vals = achado.valores;
  const st = req.c.v as Struct;
  st.c[9].v = achado.rota.padrao.texto;
  const m: Mapa = { k: 'mapa', m: new Map() };
  for (const [k, v] of vals) m.m.set(chaveDe(k), { chave: k, c: { v } });
  st.c[10].v = m;
  achado = null;
  const h = (reg.rotas.find(rt => rt.padrao.texto === st.c[9].v)!).handler as Caixa;
  return yield* chamarServeHTTP(x, h, w, r);
}

export function* chamarServeHTTP(x: ExecutorGo, h: Caixa, w: Valor, r: Valor): Ger<Valor[]> {
  const m = metodosDe(h.t).get('ServeHTTP')!;
  return yield* x.chamarMetodoDinamico(m, h.v, h.t, [w, r]);
}

function* erroHttp(x: ExecutorGo, aj: AjudantesDaWeb, w: Valor, msg: string, codigo: number): Ger<Valor[]> {
  const h = yield* cabecalhoDe(x, w);
  h.m.delete(chaveDe('Content-Length'));
  definirCabecalho(aj, h, 'Content-Type', 'text/plain; charset=utf-8');
  definirCabecalho(aj, h, 'X-Content-Type-Options', 'nosniff');
  yield* escreverPelaInterface(x, aj, w, codigo, `${msg}\n`);
  return [];
}

/** Escreve pelos métodos do `ResponseWriter`: quem o embrulhou num tipo próprio vê as chamadas. */
function* escreverPelaInterface(x: ExecutorGo, aj: AjudantesDaWeb, w: Valor, codigo: number, corpo: string | null): Ger<void> {
  const c = w as Caixa;
  const ms = metodosDe(c.t);
  yield* x.chamarMetodoDinamico(ms.get('WriteHeader')!, c.v, c.t, [codigo]);
  if (corpo !== null) yield* x.chamarMetodoDinamico(ms.get('Write')!, c.v, c.t, [aj.bytesComoFatia(corpo)]);
}

function* redirecionar(x: ExecutorGo, aj: AjudantesDaWeb, w: Valor, metodo: string, para: string, codigo: number): Ger<Valor[]> {
  const h = yield* cabecalhoDe(x, w);
  const tinhaTipo = h.m.has(chaveDe('Content-Type'));
  h.m.set(chaveDe('Location'), { chave: 'Location', c: { v: aj.fatiaDe([para]) } });
  if (!tinhaTipo && (metodo === 'GET' || metodo === 'HEAD')) h.m.set(chaveDe('Content-Type'), { chave: 'Content-Type', c: { v: aj.fatiaDe(['text/html; charset=utf-8']) } });
  const corpo = !tinhaTipo && metodo === 'GET'
    ? `<a href="${para.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&#34;').replace(/'/g, '&#39;')}">${textoDoStatus(codigo)}</a>.\n\n`
    : null;
  yield* escreverPelaInterface(x, aj, w, codigo, corpo);
  return [];
}

function lerEndereco(addr: string): { porta: number } | { erro: string } {
  const i = addr.lastIndexOf(':');
  if (i < 0) return { erro: `listen tcp: address ${addr}: missing port in address` };
  const host = addr.slice(0, i);
  const p = addr.slice(i + 1);
  if (host && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::\]|\[::1\])$/.test(host)) return { erro: `listen tcp ${addr}: bind: cannot assign requested address` };
  if (p === '') return { porta: 0 };
  if (!/^\d+$/.test(p) || Number(p) > 65535) return { erro: `listen tcp: address ${p}: invalid port` };
  return { porta: Number(p) };
}

// ---------- os nativos ----------

export function nativosDaWeb(aj: AjudantesDaWeb): Record<string, Nativo> {
  const erroJson = (x: ExecutorGo, e: ErroJson): Valor => {
    switch (e.tipo) {
      case 'EOF': return aj.globalDoPacote(x, 'io', 'EOF').v;
      case 'UnexpectedEOF': return aj.globalDoPacote(x, 'io', 'ErrUnexpectedEOF').v;
      case 'SyntaxError': return aj.erroDe(x, 'encoding/json', 'SyntaxError', [e.message, e.posicao]);
      case 'UnmarshalTypeError': return aj.erroDe(x, 'encoding/json', 'UnmarshalTypeError', [e.message, '', 0, '', '']);
      case 'InvalidUnmarshalError': return aj.erroDe(x, 'encoding/json', 'InvalidUnmarshalError', [e.message]);
      case 'UnsupportedTypeError': return aj.erroDe(x, 'encoding/json', 'UnsupportedTypeError', [e.message]);
      case 'UnsupportedValueError': return aj.erroDe(x, 'encoding/json', 'UnsupportedValueError', [e.message.replace('json: unsupported value: ', '')]);
      default: return aj.novoErro(x, e.message);
    }
  };
  const codificar = (x: ExecutorGo, v: Valor, escape: boolean, prefixo: string, recuo: string): Valor[] => {
    try {
      let s = codificarJson(v, { k: 'interface', metodos: new Map(), nome: 'any' }, escape);
      if (prefixo || recuo) s = recuarJson(s, prefixo, recuo);
      return [aj.bytesComoFatia(s), null];
    } catch (e) {
      if (e instanceof ErroJson) return [null, erroJson(x, e)];
      throw e;
    }
  };
  const log = (x: ExecutorGo, s: string) => escreverNoLog(x, s);

  return {
    // net/url
    'url.ParseQuery': (x, a) => {
      const { pares, erro } = lerBusca(txt(a[0]));
      return [mapaDeListas(aj, pares), erro ? aj.novoErro(x, erro) : null];
    },
    'url.QueryEscape': (_x, a) => [escapar(txt(a[0]), 'busca')],
    'url.PathEscape': (_x, a) => [escapar(txt(a[0]), 'caminho')],
    'url.QueryUnescape': (x, a) => {
      const r = desescapar(txt(a[0]), true);
      return r === null ? ['', aj.novoErro(x, 'invalid URL escape')] : [r, null];
    },
    'url.Values.Encode': (_x, _a, r) => {
      const pares = paresDoMapa(aj, r as Mapa | null).sort((p, q) => (p[0] < q[0] ? -1 : p[0] > q[0] ? 1 : 0));
      return [pares.flatMap(([k, vs]) => vs.map(v => `${escapar(k, 'busca')}=${escapar(v, 'busca')}`)).join('&')];
    },
    'url.(*URL).String': (_x, _a, r) => {
      const u = (r as Ptr).c.v as Struct;
      const [esq, host, caminho, busca] = u.c.map(c => c.v as string);
      let s = '';
      if (esq) s += `${esq}:`;
      if (host) s += `//${host}`;
      s += escapar(caminho, 'caminho').replace(/%2F/g, '/');
      if (busca) s += `?${busca}`;
      return [s];
    },

    // log
    'log.Println': (x, a) => { log(x, aj.sprint(x, aj.itensDe(a[0]), true)); return []; },
    'log.Print': (x, a) => { log(x, aj.sprint(x, aj.itensDe(a[0]), false)); return []; },
    'log.Printf': (x, a) => { log(x, aj.sprintf(x, txt(a[0]), aj.itensDe(a[1]))); return []; },
    'log.Fatal': (x, a) => { log(x, aj.sprint(x, aj.itensDe(a[0]), false)); return x.sair(1); },
    'log.Fatalln': (x, a) => { log(x, aj.sprint(x, aj.itensDe(a[0]), true)); return x.sair(1); },
    'log.Fatalf': (x, a) => { log(x, aj.sprintf(x, txt(a[0]), aj.itensDe(a[1]))); return x.sair(1); },
    'log.Panic': (x, a) => { const s = aj.sprint(x, aj.itensDe(a[0]), false); log(x, s); throw x.panicoTexto(s); },
    'log.Panicf': (x, a) => { const s = aj.sprintf(x, txt(a[0]), aj.itensDe(a[1])); log(x, s); throw x.panicoTexto(s); },
    'log.SetFlags': (x, a) => { estadoDoLog(x).flags = num(a[0]); return []; },
    'log.SetPrefix': (x, a) => { estadoDoLog(x).prefixo = txt(a[0]); return []; },
    'log.Flags': x => [estadoDoLog(x).flags],
    'log.Prefix': x => [estadoDoLog(x).prefixo],

    // encoding/json
    'json.Marshal': (x, a) => codificar(x, a[0], true, '', ''),
    'json.MarshalIndent': (x, a) => codificar(x, a[0], true, txt(a[1]), txt(a[2])),
    'json.codificar': (x, a) => codificar(x, a[0], a[1] as boolean, txt(a[2]), txt(a[3])),
    'json.Valid': (_x, a) => [jsonValido(Uint8Array.from(aj.itensDe(a[0]) as number[]))],
    'json.Unmarshal': (x, a) => {
      const b = Uint8Array.from(aj.itensDe(a[0]) as number[]);
      try {
        const no = lerDocumento(b);
        const ruim = conferirAlvo(a[1]);
        if (ruim) return [erroJson(x, ruim)];
        const e = decodificarNoAlvo(no, a[1], false);
        return [e ? erroJson(x, e) : null];
      } catch (e) {
        if (e instanceof ErroJson) return [erroJson(x, e)];
        throw e;
      }
    },
    'json.decodificar': (x, a) => {
      const b = Uint8Array.from(aj.itensDe(a[0]) as number[]);
      const ruim = conferirAlvo(a[1]);
      if (ruim) return [0, erroJson(x, ruim)];
      try {
        const { no, consumidos } = lerDoFluxo(b);
        const e = decodificarNoAlvo(no, a[1], a[2] as boolean);
        return [consumidos, e ? erroJson(x, e) : null];
      } catch (e) {
        if (e instanceof ErroJson) return [0, erroJson(x, e)];
        throw e;
      }
    },
    'json.(*Decoder).More': (_x, _a, r) => {
      const st = (r as Ptr).c.v as Struct;
      const resto = aj.itensDe(st.c[1].v).slice(st.c[3].v as number) as number[];
      const i = resto.findIndex(c => ![0x20, 0x0a, 0x0d, 0x09].includes(c));
      return [i >= 0 && resto[i] !== 0x5d && resto[i] !== 0x7d];
    },

    // net/http
    'http.CanonicalHeaderKey': (_x, a) => [chaveCanonica(txt(a[0]))],
    'http.StatusText': (_x, a) => [textoDoStatus(num(a[0]))],
    'http.NewServeMux': x => {
      const st = aj.struct(x, 'net/http', 'ServeMux', [0]);
      st.nativo = { rotas: [] } satisfies Registro;
      return [{ k: 'ptr', c: { v: st } }];
    },
    'http.(*ServeMux).Handle': (x, a, r) => {
      if (r === null) throw x.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
      const texto = txt(a[0]);
      if (a[1] === null || (a[1] as Caixa).v === null) throw x.panicoTexto('http: nil handler');
      let p: Padrao;
      try { p = lerPadrao(texto); } catch (e) { throw x.panicoTexto((e as Error).message); }
      const q = x.quadrosDe(x.atual)[0];
      const onde = q ? `${x.diretorio}/${q.arq}:${q.lin}` : 'unknown';
      const reg = registroDe(r!);
      for (const outra of reg.rotas) {
        if (outra.padrao.host !== p.host) continue;
        const rel = compararPadroes(p, outra.padrao);
        if (rel === 'equivalente' || rel === 'sobrepoe') {
          throw x.panicoTexto(`pattern ${JSON.stringify(texto)} (registered at ${onde}) conflicts with pattern ${JSON.stringify(outra.padrao.texto)} (registered at ${outra.onde}):\n${descreverConflito(p, outra.padrao)}`);
        }
      }
      reg.rotas.push({ padrao: p, handler: a[1], onde });
      return [];
    },
    'http.(*ServeMux).ServeHTTP': function* (x, a, r) { return yield* servirNoMux(x, aj, r!, a[0], a[1]); },
    'http.(*Request).FormValue': (_x, a, r) => {
      const req = r as Ptr;
      const url = (campo(req, 1) as Ptr).c.v as Struct;
      const pares = lerBusca(url.c[3].v as string).pares;
      const metodo = campo(req, 0) as string;
      const cab = paresDoMapa(aj, campo(req, 3) as Mapa | null);
      const tipo = cab.find(([k]) => k === 'Content-Type')?.[1][0] ?? '';
      if (/^(POST|PUT|PATCH)$/.test(metodo) && tipo.startsWith('application/x-www-form-urlencoded')) {
        const leitor = ((((campo(req, 4) as Caixa).v as Ptr).c.v as Struct).c[0].v as Ptr).c.v as Struct;
        pares.unshift(...lerBusca(leitor.c[0].v as string).pares);
      }
      return [pares.find(([k]) => k === txt(a[0]))?.[1] ?? ''];
    },
    'http.(*response).WriteHeader': (x, a, r) => { escreverCabecalho(aj, x, r!, num(a[0])); return []; },
    'http.(*response).Write': (x, a, r) => {
      const e = estadoDaResposta(r!);
      const bytes = aj.itensDe(a[0]) as number[];
      if (!e.status) escreverCabecalho(aj, x, r!, 200);
      if (SEM_CORPO(e.status)) return [0, aj.novoErro(x, 'http: request method or response status code does not allow body')];
      e.corpo.push(...bytes);
      return [bytes.length, null];
    },
    'http.Redirect': function* (x, a) {
      const r = a[1] as Ptr;
      return yield* redirecionar(x, aj, a[0], campo(r, 0) as string, txt(a[2]), num(a[3]));
    },
    'http.ListenAndServe': function* (x, a) {
      const end = lerEndereco(txt(a[0]));
      if ('erro' in end) return [aj.novoErro(x, end.erro)];
      if (x.servidor) return [aj.novoErro(x, `listen tcp ${txt(a[0])}: bind: address already in use`)];
      const handler = a[1] === null || (a[1] as Caixa).v === null ? null : (a[1] as Caixa);
      x.servidor = { porta: end.porta || 0, handler };
      yield* x.esperar('IO wait');
      return [null];
    },
  };
}

export function globalDaWeb(x: ExecutorGo, aj: AjudantesDaWeb, pacote: string, nome: string): Valor | undefined {
  switch (`${pacote}.${nome}`) {
    case 'net/http.DefaultServeMux': {
      const st = aj.struct(x, 'net/http', 'ServeMux', [0]);
      st.nativo = { rotas: [] } satisfies Registro;
      return { k: 'ptr', c: { v: st } };
    }
    case 'net/http.ErrServerClosed': return aj.novoErro(x, 'http: Server closed');
    case 'io.ErrUnexpectedEOF': return aj.novoErro(x, 'unexpected EOF');
    default: return undefined;
  }
}

/** O texto do que o `recover` do `net/http` escreve quando um handler entra em pânico. */
export function textoDoPanicoServindo(x: ExecutorGo, valor: string, idDaRotina: number, quadros: string, portaDoCliente: number): string {
  const s = `${GOROOT}/src/net/http/server.go`;
  return `${carimboDoLog(x, estadoDoLog(x).flags)}http: panic serving 127.0.0.1:${portaDoCliente}: ${valor}\n`
    + `goroutine ${idDaRotina} [running]:\n`
    + `net/http.(*conn).serve.func1()\n\t${s}:1947\n`
    + `panic(...)\n\t${GOROOT}/src/runtime/panic.go:792\n`
    + `${quadros}\n`
    + `net/http.HandlerFunc.ServeHTTP(...)\n\t${s}:2294\n`
    + `net/http.(*ServeMux).ServeHTTP(...)\n\t${s}:2822\n`
    + `net/http.serverHandler.ServeHTTP(...)\n\t${s}:3301\n`
    + `net/http.(*conn).serve(...)\n\t${s}:2102\n`
    + `created by net/http.(*Server).Serve in goroutine 1\n\t${s}:3454\n`;
}

export { zero, formatarV, subjacente };
