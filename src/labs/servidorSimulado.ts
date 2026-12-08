import { compilarCaminho, type Casador } from './rotasDoExpress';
import { STATUS_CODES } from './statusHttp';
import { etagFraco } from './etag';

/**
 * O `http` do Node e o Express 5, para a CC-BE001.
 *
 * ── Por que escrito aqui, e não o Express de verdade ─────────────────────
 * O Express de verdade vive em cima de soquetes, de streams e de quarenta
 * pacotes, e o navegador não tem soquete nenhum para abrir na porta 3000. O
 * que a vereda ensina, porém, é o que se vê de fora: qual função responde a
 * qual pedido, em que ordem os middlewares rodam, o que volta quando ninguém
 * responde, quando o erro é tratado e quando derruba. Isso cabe aqui, e é
 * conferido contra o Express 5 de verdade em `servidorDeVerdade.test.ts`:
 * cada pedido da trava roda nos dois, e o código, os cabeçalhos e o corpo
 * têm de bater.
 *
 * ── O que fica de fora, de propósito ─────────────────────────────────────
 * A pilha inteira do erro, com as vinte linhas de dentro do roteador: aqui o
 * erro mostra as linhas do programa da pessoa, que é onde está o que ela pode
 * consertar. A negociação de conteúdo (`res.format`), cookies e sessões: a
 * vereda não os usa, e um método que não existe aqui estoura dizendo que não
 * existe — melhor do que fingir.
 */

export interface AmbienteDoServidor {
  /** O relógio do programa, em milissegundos desde 1970. */
  agora(): number;
  /** Agenda para a volta seguinte do laço, como o `setImmediate`. */
  depois(fn: () => void): void;
  /** Escreve no terminal, como o `console.error`. */
  escreverErro(texto: string): void;
  env(): Record<string, string | undefined>;
  /** O erro como o terminal o mostra, com as linhas do programa da pessoa. */
  pilha(e: unknown): string;
  /** Um erro que ninguém tratou: o processo cai. */
  semTratamento(e: unknown): void;
  /** Um arquivo da pasta, para o `express.static`. */
  lerArquivo(nome: string): string | undefined;
  /** O que está ouvindo, por porta. */
  portas: Map<number, ServidorSimulado>;
  /** Os aplicativos Express que o programa criou, para listar as rotas. */
  apps?: unknown[];
}

export interface RotaRegistrada { metodo: string; caminho: string }

/* ────────────────────────────────────────────────────────────────────────
   O emissor de eventos — o pedaço do `events` que o http usa
   ──────────────────────────────────────────────────────────────────────── */

type Ouvinte = (...a: unknown[]) => void;

export class Emissor {
  private ouvintes = new Map<string, { fn: Ouvinte; umaVez: boolean }[]>();
  on(ev: string, fn: Ouvinte) { const l = this.ouvintes.get(ev) ?? []; l.push({ fn, umaVez: false }); this.ouvintes.set(ev, l); return this; }
  addListener(ev: string, fn: Ouvinte) { return this.on(ev, fn); }
  once(ev: string, fn: Ouvinte) { const l = this.ouvintes.get(ev) ?? []; l.push({ fn, umaVez: true }); this.ouvintes.set(ev, l); return this; }
  off(ev: string, fn: Ouvinte) { this.ouvintes.set(ev, (this.ouvintes.get(ev) ?? []).filter(o => o.fn !== fn)); return this; }
  removeListener(ev: string, fn: Ouvinte) { return this.off(ev, fn); }
  listenerCount(ev: string) { return (this.ouvintes.get(ev) ?? []).length; }
  emit(ev: string, ...args: unknown[]) {
    const l = this.ouvintes.get(ev) ?? [];
    if (l.length === 0) return false;
    this.ouvintes.set(ev, l.filter(o => !o.umaVez));
    for (const o of l) o.fn.apply(this, args);
    return true;
  }
}

/* ────────────────────────────────────────────────────────────────────────
   O http
   ──────────────────────────────────────────────────────────────────────── */

export interface PedidoHttp {
  metodo: string;
  /** O caminho com a busca, como chega na linha do pedido: `/membros?x=1`. */
  caminho: string;
  porta: number;
  /** Os cabeçalhos como o cliente os escreveu. */
  cabecalhos: [string, string][];
  corpo: string;
}

export interface RespostaHttp {
  status: number;
  mensagem: string;
  cabecalhos: [string, string][];
  corpo: string;
  /** O tamanho do corpo em bytes, que é o que o cliente mostra. */
  bytes: number;
}

const CORPO = Symbol('corpo');

export class PedidoQueChega extends Emissor {
  method: string;
  url: string;
  headers: Record<string, string>;
  rawHeaders: string[];
  httpVersion = '1.1';
  socket = { remoteAddress: '::1', remotePort: 52344, encrypted: false, destroy() {} };
  connection = this.socket;
  complete = false;
  [CORPO]: string;
  [k: string]: unknown;
  constructor(p: PedidoHttp, amb: AmbienteDoServidor) {
    super();
    this.method = p.metodo.toUpperCase();
    this.url = p.caminho;
    this.headers = {};
    this.rawHeaders = [];
    for (const [k, v] of p.cabecalhos) {
      const n = k.toLowerCase();
      this.headers[n] = n in this.headers ? `${this.headers[n]}, ${v}` : v;
      this.rawHeaders.push(k, v);
    }
    this[CORPO] = p.corpo;
    /* O corpo chega depois, em pedaços, como de um soquete — quem lê pelo
       evento `data` precisa ouvir antes. */
    amb.depois(() => {
      if (this[CORPO]) this.emit('data', new TextEncoder().encode(this[CORPO]));
      this.complete = true;
      this.emit('end');
    });
  }
  setEncoding() { return this; }
}

export class RespostaQueSai extends Emissor {
  statusCode = 200;
  statusMessage: string | undefined = undefined;
  headersSent = false;
  writableEnded = false;
  finished = false;
  private cabecalhos = new Map<string, { nome: string; valor: string | string[] }>();
  private pedacos: Uint8Array[] = [];
  private escreveuAntes = false;
  resultado: RespostaHttp | null = null;
  [k: string]: unknown;
  constructor(private amb: AmbienteDoServidor, private metodo: string) { super(); }

  setHeader(nome: string, valor: unknown) {
    if (this.headersSent) {
      const e = new Error('Cannot set headers after they are sent to the client') as Error & { code: string };
      e.code = 'ERR_HTTP_HEADERS_SENT';
      throw e;
    }
    this.cabecalhos.set(nome.toLowerCase(), { nome, valor: Array.isArray(valor) ? valor.map(String) : String(valor) });
    return this;
  }
  getHeader(nome: string) { return this.cabecalhos.get(nome.toLowerCase())?.valor; }
  getHeaders() {
    const o: Record<string, unknown> = Object.create(null);
    for (const [k, v] of this.cabecalhos) o[k] = v.valor;
    return o;
  }
  getHeaderNames() { return [...this.cabecalhos.keys()]; }
  hasHeader(nome: string) { return this.cabecalhos.has(nome.toLowerCase()); }
  removeHeader(nome: string) { this.cabecalhos.delete(nome.toLowerCase()); }
  writeHead(status: number, msgOuCabecalhos?: unknown, cabecalhos?: unknown) {
    this.statusCode = status;
    /* Depois do writeHead os cabeçalhos estão fechados: o end não tem mais
       como pôr o Content-Length, e o Node manda o corpo em pedaços. */
    this.escreveuAntes = true;
    let h = cabecalhos;
    if (typeof msgOuCabecalhos === 'string') this.statusMessage = msgOuCabecalhos;
    else h = msgOuCabecalhos;
    if (h && typeof h === 'object') for (const [k, v] of Object.entries(h)) this.setHeader(k, v);
    return this;
  }
  write(pedaco: unknown) {
    if (this.writableEnded) {
      const e = new Error('write after end') as Error & { code: string };
      e.code = 'ERR_STREAM_WRITE_AFTER_END';
      this.amb.depois(() => this.amb.semTratamento(e));
      return false;
    }
    if (!this.headersSent) this.escreveuAntes = true;
    this.headersSent = true;
    this.pedacos.push(paraBytes(pedaco));
    return true;
  }
  end(pedaco?: unknown, _cod?: unknown, cb?: unknown) {
    if (typeof pedaco === 'function') { cb = pedaco; pedaco = undefined; }
    if (this.writableEnded) return this;
    const semCorpo = this.statusCode === 204 || this.statusCode === 304 || this.metodo === 'HEAD';
    if (pedaco !== undefined && pedaco !== null) this.pedacos.push(paraBytes(pedaco));
    if (!this.headersSent && !this.escreveuAntes && !semCorpo && !this.hasHeader('content-length') && !this.hasHeader('transfer-encoding')) {
      this.setHeader('Content-Length', String(this.pedacos.reduce((n, p) => n + p.length, 0)));
    }
    this.headersSent = true;
    this.writableEnded = true;
    this.finished = true;
    const linhas: [string, string][] = [];
    for (const { nome, valor } of this.cabecalhos.values()) {
      for (const v of Array.isArray(valor) ? valor : [valor]) linhas.push([nome, v]);
    }
    if (this.escreveuAntes && !this.hasHeader('content-length') && !semCorpo) linhas.push(['Transfer-Encoding', 'chunked']);
    if (!this.hasHeader('date')) linhas.push(['Date', new Date(this.amb.agora()).toUTCString()]);
    linhas.push(['Connection', 'keep-alive'], ['Keep-Alive', 'timeout=5']);
    const tudo = semCorpo ? new Uint8Array(0) : juntar(this.pedacos);
    this.resultado = {
      status: this.statusCode,
      mensagem: this.statusMessage ?? STATUS_CODES[this.statusCode] ?? 'unknown',
      cabecalhos: linhas,
      corpo: new TextDecoder().decode(tudo),
      bytes: tudo.length,
    };
    this.amb.depois(() => {
      this.emit('finish');
      if (typeof cb === 'function') (cb as () => void)();
      this.emit('close');
    });
    return this;
  }
}

function paraBytes(v: unknown): Uint8Array {
  /* isView, e não instanceof: o TextEncoder pode devolver um Uint8Array de
     outro reino — no jsdom é o do Node —, e o instanceof diria que não é. */
  if (ArrayBuffer.isView(v)) return new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
  if (v && typeof v === 'object' && 'bytes' in v && ArrayBuffer.isView((v as { bytes: unknown }).bytes)) return (v as { bytes: Uint8Array }).bytes;
  if (typeof v === 'string') return new TextEncoder().encode(v);
  const e = new TypeError(`The "chunk" argument must be of type string or an instance of Buffer, TypedArray, or DataView. Received ${v === null ? 'null' : typeof v === 'object' ? 'an instance of Object' : `type ${typeof v} (${String(v)})`}`) as TypeError & { code: string };
  e.code = 'ERR_INVALID_ARG_TYPE';
  throw e;
}

function juntar(pedacos: Uint8Array[]): Uint8Array {
  const r = new Uint8Array(pedacos.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of pedacos) { r.set(p, o); o += p.length; }
  return r;
}

export class ServidorSimulado extends Emissor {
  listening = false;
  private porta: number | null = null;
  constructor(private amb: AmbienteDoServidor, aoPedir?: (req: PedidoQueChega, res: RespostaQueSai) => void) {
    super();
    if (aoPedir) this.on('request', aoPedir as Ouvinte);
  }
  listen(...args: unknown[]) {
    const cb = typeof args[args.length - 1] === 'function' ? args.pop() as Ouvinte : null;
    if (cb) this.once('listening', cb);
    let porta: number;
    const pedida = args[0] && typeof args[0] === 'object' ? (args[0] as { port?: unknown }).port : args[0];
    if (pedida === undefined || pedida === null || pedida === 0 || pedida === '0') {
      porta = 40000;
      while (this.amb.portas.has(porta)) porta++;
    } else if (typeof pedida === 'string' && !/^\d+$/.test(pedida)) {
      /* Texto que não é número é um caminho de pipe para o Node: o servidor
         sobe, e nenhum cliente o acha numa porta. É o PORT escrito errado. */
      this.amb.depois(() => { this.listening = true; this.emit('listening'); });
      return this;
    } else {
      porta = Number(pedida);
      if (!Number.isInteger(porta) || porta < 0 || porta >= 65536) {
        const e = new RangeError(`options.port should be >= 0 and < 65536. Received type ${typeof pedida} (${typeof pedida === 'string' ? `'${pedida}'` : String(pedida)}).`) as RangeError & { code: string };
        e.code = 'ERR_SOCKET_BAD_PORT';
        throw e;
      }
    }
    if (this.amb.portas.has(porta)) {
      const e = new Error(`listen EADDRINUSE: address already in use :::${porta}`) as Error & Record<string, unknown>;
      Object.assign(e, { code: 'EADDRINUSE', errno: -98, syscall: 'listen', address: '::', port: porta });
      this.amb.depois(() => { if (!this.emit('error', e)) this.amb.semTratamento(e); });
      return this;
    }
    this.amb.portas.set(porta, this);
    this.porta = porta;
    this.amb.depois(() => { this.listening = true; this.emit('listening'); });
    return this;
  }
  address() {
    return this.listening && this.porta !== null ? { address: '::', family: 'IPv6', port: this.porta } : null;
  }
  close(cb?: Ouvinte) {
    if (this.porta !== null) this.amb.portas.delete(this.porta);
    this.porta = null;
    this.listening = false;
    this.amb.depois(() => { this.emit('close'); cb?.(); });
    return this;
  }
  /** Quem fala com o servidor é a página; o resto do http fica de fora. */
  receber(req: PedidoQueChega, res: RespostaQueSai) {
    try {
      this.emit('request', req, res);
    } catch (e) {
      this.amb.semTratamento(e);
    }
  }
}

export function criarHttp(amb: AmbienteDoServidor) {
  return {
    createServer: (a?: unknown, b?: unknown) =>
      new ServidorSimulado(amb, (typeof a === 'function' ? a : b) as (req: PedidoQueChega, res: RespostaQueSai) => void),
    STATUS_CODES: { ...STATUS_CODES },
    METHODS: ['DELETE', 'GET', 'HEAD', 'OPTIONS', 'PATCH', 'POST', 'PUT'],
  };
}

/* ────────────────────────────────────────────────────────────────────────
   O Express
   ──────────────────────────────────────────────────────────────────────── */

type Req = PedidoQueChega & Record<string, unknown>;
type Res = RespostaQueSai & Record<string, unknown>;
type Proximo = (err?: unknown) => void;
type Funcao = (...a: unknown[]) => unknown;

const METODOS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'] as const;

const escaparHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const documentoDeErro = (corpo: string) =>
  `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<title>Error</title>\n</head>\n<body>\n<pre>${corpo}</pre>\n</body>\n</html>\n`;

const TIPOS: Record<string, string> = {
  html: 'text/html', htm: 'text/html', json: 'application/json', txt: 'text/plain', text: 'text/plain',
  js: 'text/javascript', css: 'text/css', xml: 'application/xml', md: 'text/markdown',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', svg: 'image/svg+xml', bin: 'application/octet-stream',
  urlencoded: 'application/x-www-form-urlencoded', form: 'application/x-www-form-urlencoded',
};

/** O `mime.contentType` do Express: o tipo pelo nome curto, com o charset dos tipos de texto. */
function tipoCompleto(t: string): string | false {
  let tipo = t.includes('/') ? t : TIPOS[t.replace(/^\./, '').toLowerCase()];
  if (!tipo) return false;
  if (!/charset/i.test(tipo) && (/^text\//.test(tipo) || /^application\/(json|javascript)/.test(tipo))) tipo += '; charset=utf-8';
  return tipo;
}

function comCharset(tipo: string): string {
  return /;\s*charset=/i.test(tipo) ? tipo.replace(/charset=[^;]*/i, 'charset=utf-8') : `${tipo}; charset=utf-8`;
}

/** O tipo do pedido, sem os parâmetros, para conferir se o leitor de corpo deve ler. */
function tipoDoPedido(req: Req): string {
  return String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase();
}

const temCorpo = (req: Req) =>
  req.headers['transfer-encoding'] !== undefined || !Number.isNaN(Number.parseInt(String(req.headers['content-length']), 10));

/** O `querystring.parse` do Node, que é o leitor simples do Express 5. */
function lerBusca(busca: string): Record<string, string | string[]> {
  const r: Record<string, string | string[]> = Object.create(null);
  if (!busca) return r;
  for (const par of busca.split('&')) {
    if (!par) continue;
    const i = par.indexOf('=');
    const dec = (s: string) => { const t = s.replace(/\+/g, ' '); try { return decodeURIComponent(t); } catch { return t; } };
    const k = dec(i < 0 ? par : par.slice(0, i));
    const v = dec(i < 0 ? '' : par.slice(i + 1));
    const ja = r[k];
    r[k] = ja === undefined ? v : Array.isArray(ja) ? [...ja, v] : [ja, v];
  }
  return r;
}

const caminhoDe = (url: string) => url.split('?')[0];
const buscaDe = (url: string) => { const i = url.indexOf('?'); return i < 0 ? '' : url.slice(i + 1); };

/* O caractere que o body-parser usa para fabricar a mensagem do modo estrito. */
const PRIMEIRO = /^[ \t\n\r]*([^ \t\n\r])/;

function erroEstrito(texto: string, c: string): SyntaxError {
  const i = texto.indexOf(c);
  let parcial = '';
  if (i !== -1) parcial = texto.substring(0, i) + '#'.repeat(texto.length - i);
  try {
    JSON.parse(parcial);
    return new SyntaxError('strict violation');
  } catch (e) {
    const msg = (e as Error).message.replace(/#+/g, m => texto.substring(i, i + m.length));
    return new SyntaxError(msg);
  }
}

function erroComStatus<E extends Error>(e: E, status: number, extra: Record<string, unknown> = {}): E {
  Object.assign(e, { status, statusCode: status, expose: status < 500, ...extra });
  return e;
}

class Camada {
  rota?: Rota;
  params: Record<string, unknown> = Object.create(null);
  caminho = '';
  private casar: Casador | null;
  constructor(public original: string, fim: boolean, public fn: Funcao) {
    const caminho = original;
    this.casar = caminho === '/' && !fim ? null : compilarCaminho(caminho, fim);
  }
  casa(alvo: string) {
    if (!this.casar) { this.params = Object.create(null); this.caminho = ''; return true; }
    const m = this.casar(alvo);
    if (!m) return false;
    this.params = m.params;
    this.caminho = m.caminho;
    return true;
  }
  tratarPedido(req: Req, res: Res, proximo: Proximo) {
    if (this.fn.length > 3) return proximo();
    try {
      const r = this.fn(req, res, proximo);
      if (r && typeof (r as Promise<unknown>).then === 'function') {
        (r as Promise<unknown>).then(null, e => proximo(e || new Error('Rejected promise')));
      }
    } catch (e) { proximo(e); }
  }
  tratarErro(err: unknown, req: Req, res: Res, proximo: Proximo) {
    if (this.fn.length !== 4) return proximo(err);
    try {
      const r = this.fn(err, req, res, proximo);
      if (r && typeof (r as Promise<unknown>).then === 'function') {
        (r as Promise<unknown>).then(null, e => proximo(e || new Error('Rejected promise')));
      }
    } catch (e) { proximo(e); }
  }
}

class Rota {
  pilha: { metodo: string; fn: Funcao; camada: Camada }[] = [];
  metodos = new Set<string>();
  constructor(public path: string, private amb: AmbienteDoServidor) {}
  trata(metodo: string) {
    if (this.metodos.has('_all')) return true;
    const m = metodo.toLowerCase();
    return this.metodos.has(m) || (m === 'head' && this.metodos.has('get'));
  }
  despachar(req: Req, res: Res, pronto: Proximo) {
    let i = 0;
    let seguidas = 0;
    if (this.pilha.length === 0) return pronto();
    let metodo = String(req.method).toLowerCase();
    if (metodo === 'head' && !this.metodos.has('head')) metodo = 'get';
    req.route = this;
    const proximo: Proximo = err => {
      if (err === 'route') return pronto();
      if (err === 'router') return pronto(err);
      if (++seguidas > 100) { this.amb.depois(() => proximo(err)); return; }
      const c = this.pilha[i++];
      if (!c) return pronto(err);
      if (c.metodo !== '_all' && c.metodo !== metodo) proximo(err);
      else if (err) c.camada.tratarErro(err, req, res, proximo);
      else c.camada.tratarPedido(req, res, proximo);
      seguidas = 0;
    };
    proximo();
  }
  adicionar(metodo: string, fns: unknown[]) {
    const lista = fns.flat(Infinity);
    if (lista.length === 0) throw new TypeError('argument handler is required');
    for (const fn of lista) {
      if (typeof fn !== 'function') throw new TypeError('argument handler must be a function');
      this.metodos.add(metodo);
      this.pilha.push({ metodo, fn: fn as Funcao, camada: new Camada('/', true, fn as Funcao) });
    }
    return this;
  }
}

export function criarExpress(amb: AmbienteDoServidor, http: ReturnType<typeof criarHttp>) {
  type Roteador = Funcao & Record<string, unknown> & { pilha: Camada[]; handle: (req: Req, res: Res, fim: Proximo) => void };

  function criarRoteador(): Roteador {
    const r = function roteador(req: Req, res: Res, next: Proximo) { r.handle(req, res, next); } as unknown as Roteador;
    r.pilha = [];
    r.stack = r.pilha;
    r.use = (...args: unknown[]) => {
      let caminho = '/';
      if (typeof args[0] === 'string' || args[0] instanceof RegExp || (Array.isArray(args[0]) && typeof args[0][0] === 'string')) caminho = String(args.shift());
      const fns = args.flat(Infinity);
      if (fns.length === 0) throw new TypeError('argument handler is required');
      for (const fn of fns) {
        if (typeof fn !== 'function') throw new TypeError('argument handler must be a function');
        r.pilha.push(new Camada(caminho, false, fn as Funcao));
      }
      return r;
    };
    r.route = (caminho: string) => {
      const rota = new Rota(caminho, amb);
      const c = new Camada(caminho, true, ((req: Req, res: Res, next: Proximo) => rota.despachar(req, res, next)) as Funcao);
      c.rota = rota;
      r.pilha.push(c);
      const api: Record<string, unknown> = {};
      for (const m of [...METODOS, 'all']) api[m] = (...fns: unknown[]) => { rota.adicionar(m === 'all' ? '_all' : m, fns); return api; };
      return api;
    };
    for (const m of [...METODOS, 'all']) {
      r[m] = (caminho: string, ...fns: unknown[]) => { (r.route as (c: string) => Record<string, Funcao>)(caminho)[m](...fns); return r; };
    }
    r.handle = (req: Req, res: Res, fim: Proximo) => {
      let i = 0;
      let removido = '';
      let barraPosta = false;
      let seguidas = 0;
      const paramsDeAntes = req.params;
      const urlBaseDeAntes = String(req.baseUrl ?? '');
      const proximoDeAntes = req.next;
      const pronto: Proximo = err => {
        req.baseUrl = urlBaseDeAntes;
        req.next = proximoDeAntes;
        req.params = paramsDeAntes;
        fim(err);
      };
      req.next = undefined;
      req.baseUrl = urlBaseDeAntes;
      req.originalUrl = req.originalUrl ?? req.url;
      const proximo: Proximo = err => {
        let erroDaCamada = err === 'route' ? null : err;
        if (barraPosta) { req.url = req.url.slice(1); barraPosta = false; }
        if (removido.length !== 0) { req.baseUrl = urlBaseDeAntes; req.url = removido + req.url; removido = ''; }
        if (erroDaCamada === 'router') { amb.depois(() => pronto(null)); return; }
        if (i >= r.pilha.length) { amb.depois(() => pronto(erroDaCamada)); return; }
        if (++seguidas > 100) { amb.depois(() => proximo(err)); return; }
        const caminho = caminhoDe(req.url);
        let camada: Camada | undefined;
        let casou = false;
        while (!casou && i < r.pilha.length) {
          camada = r.pilha[i++];
          try { casou = camada.casa(caminho); } catch (e) { erroDaCamada = erroDaCamada ?? e; }
          if (!casou) continue;
          const rota = camada.rota;
          if (!rota) continue;
          if (erroDaCamada) { casou = false; continue; }
          if (!rota.trata(req.method)) casou = false;
        }
        if (!casou || !camada) { pronto(erroDaCamada); return; }
        req.params = camada.params;
        if (camada.rota) {
          if (erroDaCamada) camada.tratarErro(erroDaCamada, req, res, proximo);
          else camada.tratarPedido(req, res, proximo);
        } else {
          const prefixo = camada.caminho;
          if (prefixo.length !== 0) {
            const c = caminho[prefixo.length];
            if (c && c !== '/' && c !== '.') { proximo(erroDaCamada); return; }
            removido = prefixo;
            req.url = req.url.slice(removido.length);
            if (req.url[0] !== '/') { req.url = `/${req.url}`; barraPosta = true; }
            req.baseUrl = urlBaseDeAntes + (removido.endsWith('/') ? removido.slice(0, -1) : removido);
          }
          if (erroDaCamada) camada.tratarErro(erroDaCamada, req, res, proximo);
          else camada.tratarPedido(req, res, proximo);
        }
        seguidas = 0;
      };
      proximo();
    };
    return r;
  }

  /** O que o Express faz quando ninguém respondeu, ou quando o erro chegou ao fim sem quem o tratasse. */
  function tratadorFinal(req: Req, res: Res, env: string): Proximo {
    return err => {
      let status: number;
      let msg: string;
      if (err) {
        const e = err as { status?: unknown; statusCode?: unknown; stack?: unknown };
        const doErro = [e?.status, e?.statusCode].find(s => typeof s === 'number' && s >= 400 && s < 600) as number | undefined;
        status = doErro ?? (res.statusCode >= 400 ? res.statusCode : 500);
        msg = env === 'production' ? STATUS_CODES[status] ?? String(status) : amb.pilha(err);
        if (env !== 'test') amb.escreverErro(`${amb.pilha(err)}\n`);
      } else {
        status = 404;
        msg = `Cannot ${req.method} ${encodeURI(decodeURIOuIgual(caminhoDe(String(req.originalUrl ?? req.url))))}`;
      }
      if (res.headersSent) return;
      for (const n of res.getHeaderNames()) if (n !== 'x-powered-by') res.removeHeader(n);
      const corpo = documentoDeErro(escaparHtml(msg).replace(/\n/g, '<br>').replace(/ {2}/g, ' &nbsp;'));
      res.statusCode = status;
      res.statusMessage = STATUS_CODES[status];
      res.setHeader('Content-Security-Policy', "default-src 'none'");
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Length', String(new TextEncoder().encode(corpo).length));
      res.end(req.method === 'HEAD' ? undefined : corpo);
    };
  }

  function prepararPedido(app: Record<string, unknown>, req: Req, res: Res) {
    req.res = res;
    res.req = req;
    req.app = app;
    res.app = app;
    res.locals = res.locals ?? Object.create(null);
    const def = (alvo: object, nome: string, get: () => unknown) =>
      Object.defineProperty(alvo, nome, { get, configurable: true, enumerable: false });
    def(req, 'query', () => lerBusca(buscaDe(req.url)));
    def(req, 'path', () => caminhoDe(req.url));
    def(req, 'hostname', () => String(req.headers.host ?? '').replace(/:\d+$/, ''));
    def(req, 'host', () => String(req.headers.host ?? ''));
    def(req, 'ip', () => '::1');
    def(req, 'ips', () => []);
    def(req, 'protocol', () => 'http');
    def(req, 'secure', () => false);
    def(req, 'xhr', () => String(req.headers['x-requested-with'] ?? '').toLowerCase() === 'xmlhttprequest');
    req.get = req.header = (nome: unknown) => {
      if (typeof nome !== 'string') throw new TypeError(nome === undefined ? 'name argument is required to req.get' : 'name must be a string to req.get');
      const n = nome.toLowerCase();
      return n === 'referer' || n === 'referrer' ? req.headers.referer ?? req.headers.referrer : req.headers[n];
    };
    req.is = (...tipos: unknown[]) => {
      if (!temCorpo(req)) return null;
      const t = tipoDoPedido(req);
      if (tipos.length === 0) return t;
      for (const x of tipos.flat()) {
        const alvo = tipoCompleto(String(x));
        if (alvo && alvo.split(';')[0] === t) return String(x);
      }
      return false;
    };

    const configuracao = app.settings as Record<string, unknown>;
    res.status = (codigo: unknown) => {
      if (!Number.isInteger(codigo)) throw new TypeError(`Invalid status code: ${JSON.stringify(codigo)}. Status code must be an integer.`);
      if ((codigo as number) < 100 || (codigo as number) > 999) throw new RangeError(`Invalid status code: ${JSON.stringify(codigo)}. Status code must be greater than 99 and less than 1000.`);
      res.statusCode = codigo as number;
      return res;
    };
    res.set = res.header = (campo: unknown, valor?: unknown) => {
      if (campo && typeof campo === 'object') {
        for (const [k, v] of Object.entries(campo)) (res.set as Funcao)(k, v);
        return res;
      }
      let v: unknown = Array.isArray(valor) ? valor.map(String) : String(valor);
      if (String(campo).toLowerCase() === 'content-type') {
        if (Array.isArray(v)) throw new TypeError('Content-Type cannot be set to an Array');
        v = tipoCompleto(v as string) || v;
      }
      res.setHeader(String(campo), v);
      return res;
    };
    res.get = (campo: string) => res.getHeader(campo);
    res.type = res.contentType = (t: string) => (res.set as Funcao)('Content-Type', t.includes('/') ? t : tipoCompleto(t) || 'application/octet-stream');
    res.append = (campo: string, valor: unknown) => {
      const ja = res.getHeader(campo);
      const novo = ja === undefined ? valor : ([] as unknown[]).concat(ja, valor);
      return (res.set as Funcao)(campo, novo);
    };
    res.location = (url: string) => (res.set as Funcao)('Location', encodeURI(url));
    res.redirect = (a: unknown, b?: unknown) => {
      const [status, url] = typeof a === 'number' ? [a, String(b)] : [302, String(a)];
      (res.location as Funcao)(url);
      res.statusCode = status;
      res.setHeader('Vary', 'Accept');
      (res.set as Funcao)('Content-Type', 'text/plain; charset=utf-8');
      const corpo = `${STATUS_CODES[status]}. Redirecting to ${encodeURI(url)}`;
      res.setHeader('Content-Length', String(new TextEncoder().encode(corpo).length));
      res.end(req.method === 'HEAD' ? undefined : corpo);
    };
    res.json = (obj: unknown) => {
      const espacos = configuracao['json spaces'] as number | string | undefined;
      const corpo = JSON.stringify(obj, configuracao['json replacer'] as never, espacos as never);
      if (!res.getHeader('Content-Type')) res.setHeader('Content-Type', 'application/json');
      return (res.send as Funcao)(corpo);
    };
    res.sendStatus = (codigo: number) => {
      (res.status as Funcao)(codigo);
      (res.type as Funcao)('txt');
      return (res.send as Funcao)(STATUS_CODES[codigo] ?? String(codigo));
    };
    res.send = (corpo?: unknown) => {
      let pedaco = corpo;
      switch (typeof pedaco) {
        case 'string':
          if (!res.getHeader('Content-Type')) (res.type as Funcao)('html');
          break;
        case 'boolean': case 'number': case 'object':
          if (pedaco === null) pedaco = '';
          else if (ArrayBuffer.isView(pedaco) || (pedaco && typeof pedaco === 'object' && ArrayBuffer.isView((pedaco as { bytes?: unknown }).bytes))) {
            if (!res.getHeader('Content-Type')) (res.type as Funcao)('bin');
          } else return (res.json as Funcao)(pedaco);
          break;
        default: break;
      }
      if (typeof pedaco === 'string') {
        const t = res.getHeader('Content-Type');
        if (typeof t === 'string') res.setHeader('Content-Type', comCharset(t));
      }
      let bytes: Uint8Array | undefined;
      if (pedaco !== undefined) {
        bytes = paraBytes(pedaco);
        res.setHeader('Content-Length', String(bytes.length));
        if (!res.getHeader('ETag') && configuracao.etag !== false) res.setHeader('ETag', etagFraco(bytes));
      }
      if (res.statusCode === 204 || res.statusCode === 304) {
        res.removeHeader('Content-Type');
        res.removeHeader('Content-Length');
        res.removeHeader('Transfer-Encoding');
        bytes = new Uint8Array(0);
      }
      if (req.method === 'HEAD') res.end();
      else res.end(bytes);
      return res;
    };
  }

  function express() {
    const roteador = criarRoteador();
    const configuracao: Record<string, unknown> = {
      'x-powered-by': true, etag: 'weak', env: amb.env().NODE_ENV || 'development',
      'query parser': 'simple', 'json spaces': undefined,
    };
    const app = function app(req: Req, res: Res, next?: Proximo) { ((app as unknown as Record<string, Funcao>).handle)(req, res, next); } as unknown as Record<string, unknown> & Funcao;
    app.settings = configuracao;
    amb.apps?.push(app);
    app.locals = Object.assign(Object.create(null), { settings: configuracao });
    app.router = roteador;
    app.handle = (req: Req, res: Res, callback?: Proximo) => {
      const fim = callback ?? tratadorFinal(req, res, String(configuracao.env));
      if (configuracao['x-powered-by']) res.setHeader('X-Powered-By', 'Express');
      prepararPedido(app, req, res);
      roteador.handle(req, res, fim);
    };
    app.use = (...args: unknown[]) => {
      let caminho = '/';
      if (typeof args[0] === 'string') caminho = args.shift() as string;
      const fns = args.flat(Infinity);
      if (fns.length === 0) throw new TypeError('app.use() requires a middleware function');
      for (const fn of fns) if (typeof fn !== 'function') throw new TypeError('app.use() requires a middleware function');
      (roteador.use as Funcao)(caminho, ...fns);
      return app;
    };
    app.route = (c: string) => (roteador.route as Funcao)(c);
    for (const m of [...METODOS, 'all']) {
      app[m] = (caminho: unknown, ...fns: unknown[]) => {
        if (m === 'get' && fns.length === 0) return configuracao[String(caminho)];
        (roteador[m] as Funcao)(caminho, ...fns);
        return app;
      };
    }
    app.set = (...a: unknown[]) => {
      if (a.length < 2) return configuracao[String(a[0])];
      configuracao[String(a[0])] = a[1];
      return app;
    };
    app.enable = (k: string) => { configuracao[k] = true; return app; };
    app.disable = (k: string) => { configuracao[k] = false; return app; };
    app.enabled = (k: string) => Boolean(configuracao[k]);
    app.disabled = (k: string) => !configuracao[k];
    app.listen = (...args: unknown[]) => {
      const servidor = http.createServer(app as never);
      const cb = typeof args[args.length - 1] === 'function' ? args[args.length - 1] as Funcao : null;
      if (cb) {
        let chamou = false;
        const umaVez = (...a: unknown[]) => { if (!chamou) { chamou = true; cb(...a); } };
        args[args.length - 1] = umaVez;
        servidor.once('error', umaVez as Ouvinte);
      }
      return servidor.listen(...args);
    };
    return app;
  }

  function leitorDeCorpo(tipoPadrao: string, ler: (texto: string, opcoes: Record<string, unknown>) => unknown) {
    return (opcoes: Record<string, unknown> = {}) => {
      const tipo = String(opcoes.type ?? tipoPadrao);
      const limite = typeof opcoes.limit === 'number' ? opcoes.limit : 100 * 1024;
      return function leitor(req: Req, _res: Res, next: Proximo) {
        if (req._body) return next();
        if (!temCorpo(req)) return next();
        const alvo = tipoCompleto(tipo);
        if (!alvo || alvo.split(';')[0] !== tipoDoPedido(req)) return next();
        req._body = true;
        const texto = req[CORPO];
        amb.depois(() => {
          if (new TextEncoder().encode(texto).length > limite) {
            next(erroComStatus(new Error('request entity too large'), 413, { type: 'entity.too.large' }));
            return;
          }
          try { req.body = ler(texto, opcoes); } catch (e) { next(erroComStatus(e as Error, 400, { body: texto, type: 'entity.parse.failed' })); return; }
          next();
        });
      };
    };
  }

  const json = leitorDeCorpo('application/json', (texto, opcoes) => {
    if (texto.length === 0) return {};
    if (opcoes.strict !== false) {
      const c = PRIMEIRO.exec(texto)?.[1];
      if (c !== '{' && c !== '[') throw erroEstrito(texto, c ?? '');
    }
    return JSON.parse(texto, opcoes.reviver as never);
  });
  const urlencoded = leitorDeCorpo('application/x-www-form-urlencoded', texto => lerBusca(texto));
  const text = leitorDeCorpo('text/plain', texto => texto);

  const estatico = (raiz: unknown) => {
    const base = String(raiz).replace(/^\/projeto\/?/, '').replace(/^\.\/?/, '').replace(/\/$/, '');
    return function servirArquivo(req: Req, res: Res, next: Proximo) {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      let caminho = decodeURIOuIgual(caminhoDe(req.url));
      if (caminho.endsWith('/')) caminho += 'index.html';
      const nome = `${base ? `${base}/` : ''}${caminho.replace(/^\//, '')}`;
      const texto = amb.lerArquivo(nome);
      if (texto === undefined) return next();
      const ext = nome.split('.').pop() ?? '';
      const bytes = new TextEncoder().encode(texto);
      const quando = amb.agora();
      /* O serve-static responde com o que sabe do arquivo em disco — o
         tamanho e a data — e não com o resumo do conteúdo. */
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=0');
      res.setHeader('Last-Modified', new Date(quando).toUTCString());
      res.setHeader('ETag', `W/"${bytes.length.toString(16)}-${quando.toString(16)}"`);
      res.setHeader('Content-Type', tipoCompleto(ext) || 'application/octet-stream');
      (res.send as Funcao)(texto);
    };
  };

  return Object.assign(express, {
    json, urlencoded, text, static: estatico, Router: () => criarRoteador(),
  });
}

/**
 * As rotas de um aplicativo, com o caminho inteiro — o do `app.use` que montou
 * o roteador mais o da rota. É o que a documentação da API tem de cobrir.
 */
export function rotasDoApp(app: unknown): RotaRegistrada[] {
  const r: RotaRegistrada[] = [];
  const juntar2 = (a: string, b: string) => (`${a === '/' ? '' : a}${b === '/' && a !== '/' && a !== '' ? '' : b}` || '/');
  const andar = (pilha: unknown, prefixo: string) => {
    if (!Array.isArray(pilha)) return;
    for (const c of pilha as Camada[]) {
      if (c.rota) {
        for (const m of c.rota.metodos) r.push({ metodo: m === '_all' ? 'ALL' : m.toUpperCase(), caminho: juntar2(prefixo, c.original) });
      } else {
        const sub = (c.fn as unknown as { pilha?: unknown; router?: { pilha?: unknown } });
        andar(sub.pilha ?? sub.router?.pilha, juntar2(prefixo, c.original));
      }
    }
  };
  andar((app as { router?: { pilha?: unknown } })?.router?.pilha, '');
  return r;
}

function decodeURIOuIgual(s: string) {
  try { return decodeURIComponent(s); } catch { return s; }
}
