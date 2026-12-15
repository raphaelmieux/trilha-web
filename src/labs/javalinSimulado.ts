import { ExcecaoJava, LimiteDePassos, type Executor } from './javaExecucao';
import type { Classe } from './javaTipos';
import { NATIVOS, aplicar } from './javaNativos';
import { type Valor, Obj, texto, novoTexto, encaixar } from './javaValores';
import { lerJson, escreverJson, paraJson, deJson, ErroDeJson, lancarDoJson } from './jacksonSimulado';
import { VERSAO_DO_JAVALIN } from './bibliotecasJavalin';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import type { FalhaDoPedido } from './nodeSimulado';

/**
 * O Javalin 6.7.0 rodando no simulador de Java: o servidor que a API das
 * saídas da CC-BE006 sobe em Java.
 *
 * ── O `main` acaba, e o processo não ─────────────────────────────────────
 * No Java de verdade o `app.start(3000)` devolve logo, o `main` termina, e o
 * processo continua de pé porque o Jetty tem threads próprias. Aqui é igual:
 * o programa roda até o fim do `main`, e se um Javalin foi iniciado e não foi
 * parado o processo fica vivo, e cada pedido é uma chamada às lambdas que as
 * rotas guardaram — elas continuam enxergando a lista do `main`.
 *
 * ── O caminho de um pedido ───────────────────────────────────────────────
 * É o do `JavalinServlet`: os `before`, a rota (ou o "Endpoint GET /x not
 * found"), os `error` do código que ficou, e os `after` — estes sempre. A
 * exceção, de qualquer etapa, vai ao tratador mais próximo na hierarquia
 * dela; a `HttpResponseException` sem tratador vira a resposta dela, e
 * qualquer outra vira um 500 "Server Error" com a pilha no log, que é o que
 * o Javalin escreve. O `ValidationException` do `pathParamAsClass` tem o
 * tratador de fábrica dele: 400 em JSON.
 *
 * ── O log é o do slf4j-simple ────────────────────────────────────────────
 * `[thread] NÍVEL logger - mensagem`, no erro padrão, com o banner do Javalin
 * e as linhas do Jetty. O que muda de máquina para máquina — os hashes dos
 * objetos, os milissegundos, a versão da JVM e quantos dias a versão do
 * Javalin tem — sai com números fixos aqui, e a conferência contra o de
 * verdade os iguala dos dois lados.
 */

const H = 'io.javalin.http';
const CTX = `${H}.JavalinServletContext`;
const JAVALIN = 'io.javalin.Javalin';

const MOTIVO: Record<number, string> = {
  200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 304: 'Not Modified',
  400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict',
  415: 'Unsupported Media Type', 422: 'Unprocessable Entity', 429: 'Too Many Requests', 500: 'Server Error', 501: 'Not Implemented',
  502: 'Bad Gateway', 503: 'Service Unavailable',
};

/** O dia em que o Javalin 6.7.0 saiu: é dele que sai o "Your Javalin version is N days old". */
const LANCAMENTO = Date.UTC(2025, 5, 22);

interface Rota { metodo: string; molde: string; handler: Valor }
interface Tratador { classe: Classe; handler: Valor }

interface EstadoDoJavalin {
  rotas: Rota[];
  antes: { molde: string; handler: Valor }[];
  depois: { molde: string; handler: Valor }[];
  excecoes: Tratador[];
  erros: Map<number, Valor>;
  porta: number | null;
  ouvindo: boolean;
  parado: boolean;
}

interface Pedido {
  metodo: string;
  caminho: string;
  busca: URLSearchParams;
  cabecalhos: [string, string][];
  corpo: string;
  params: Record<string, string>;
  molde: string | null;
  status: number;
  resultado: string | null;
  tipo: string;
  extras: [string, string][];
}

/** O que o processo do simulador precisa para hospedar o Javalin. */
export interface HospedeDoJavalin {
  /** O nome da thread do `main`: `main` no `java`, `clube.App.main()` no `exec:java`. */
  threadPrincipal: string;
  /** O slf4j-simple está no caminho: sem ele, nada do log sai. */
  slf4j: boolean;
  /** O jackson-databind está no caminho: sem ele, o `ctx.json` não tem quem escreva. */
  jackson: boolean;
  agora: () => number;
}

const hospedes = new WeakMap<Executor, HospedeDoJavalin>();
const servidores = new WeakMap<Executor, Obj[]>();
let proximaThread = 25;
/** A thread do pedido que está sendo atendido: é nela que o log do pedido sai. */
let threadDoPedido = 'main';

export function hospedarJavalin(ex: Executor, h: HospedeDoJavalin) {
  hospedes.set(ex, h);
}

const hospede = (ex: Executor): HospedeDoJavalin => hospedes.get(ex) ?? { threadPrincipal: 'main', slf4j: true, jackson: true, agora: () => Date.now() };

function log(ex: Executor, thread: string, nivel: 'INFO' | 'WARN' | 'ERROR', logger: string, msg: string) {
  if (!hospede(ex).slf4j) return;
  ex.escrever('err', `[${thread}] ${nivel} ${logger} - ${msg}\n`);
}

const estado = (eu: Valor): EstadoDoJavalin => (eu as Obj).nativo.javalin as EstadoDoJavalin;

/* ── Montar ──────────────────────────────────────────────────────────── */

const reg = (chave: string, f: (ex: Executor, eu: Valor, args: Valor[]) => Valor) => { NATIVOS[chave] = f; };

reg(`${JAVALIN}.create()`, ex => {
  const o = new Obj(ex.classe(JAVALIN));
  o.nativo = { javalin: { rotas: [], antes: [], depois: [], excecoes: [], erros: new Map(), porta: null, ouvindo: false, parado: false } satisfies EstadoDoJavalin };
  return o;
});

function lerMolde(ex: Executor, molde: string): string {
  if (!molde.startsWith('/') && molde !== '*') {
    ex.lancar('java.lang.IllegalArgumentException', `Path must start with '/' or be '*': ${molde}`);
  }
  return molde;
}

for (const m of ['get', 'post', 'put', 'patch', 'delete']) {
  reg(`${JAVALIN}.${m}(String,Handler)`, (ex, eu, [p, h]) => {
    const e = estado(eu);
    if (e.ouvindo) ex.lancar('java.lang.IllegalStateException', 'Cannot add endpoints after the server has started.');
    const molde = lerMolde(ex, texto(p as string));
    const metodo = m.toUpperCase();
    if (e.rotas.some(r => r.metodo === metodo && r.molde === molde)) {
      ex.lancar('java.lang.IllegalArgumentException', `Handler with type='${metodo}' and path='${molde}' already exists.`);
    }
    e.rotas.push({ metodo, molde, handler: h });
    return eu;
  });
}
reg(`${JAVALIN}.before(Handler)`, (_ex, eu, [h]) => { estado(eu).antes.push({ molde: '*', handler: h }); return eu; });
reg(`${JAVALIN}.before(String,Handler)`, (ex, eu, [p, h]) => { estado(eu).antes.push({ molde: lerMolde(ex, texto(p as string)), handler: h }); return eu; });
reg(`${JAVALIN}.after(Handler)`, (_ex, eu, [h]) => { estado(eu).depois.push({ molde: '*', handler: h }); return eu; });
reg(`${JAVALIN}.after(String,Handler)`, (ex, eu, [p, h]) => { estado(eu).depois.push({ molde: lerMolde(ex, texto(p as string)), handler: h }); return eu; });
reg(`${JAVALIN}.exception(Class,ExceptionHandler)`, (_ex, eu, [c, h]) => {
  const classe = (c as Obj).nativo.classe as Classe;
  const e = estado(eu);
  e.excecoes = e.excecoes.filter(t => t.classe !== classe);
  e.excecoes.push({ classe, handler: h });
  return eu;
});
reg(`${JAVALIN}.error(int,Handler)`, (_ex, eu, [s, h]) => { estado(eu).erros.set(s as number, h); return eu; });
reg(`${JAVALIN}.port()`, (_ex, eu) => estado(eu).porta ?? -1);

function iniciar(ex: Executor, eu: Valor, porta: number): Valor {
  const e = estado(eu);
  if (e.ouvindo) ex.lancar('java.lang.IllegalStateException', 'Server already started. If you are trying to call start() on an instance of Javalin that was stopped using stop(), please create a new instance instead.');
  const h = hospede(ex);
  const outros = servidores.get(ex) ?? [];
  if (outros.some(o => estado(o).ouvindo && estado(o).porta === porta)) {
    ex.lancar('io.javalin.util.JavalinBindException', `Port already in use. Make sure no other process is using port ${porta} and try again.`);
  }
  const t = h.threadPrincipal;
  if (!h.slf4j) {
    ex.escrever('err', 'SLF4J(W): No SLF4J providers were found.\nSLF4J(W): Defaulting to no-operation (NOP) logger implementation\nSLF4J(W): See https://www.slf4j.org/codes.html#noProviders for further details.\n');
  }
  log(ex, t, 'INFO', 'io.javalin.Javalin', 'Starting Javalin ...');
  log(ex, t, 'INFO', 'org.eclipse.jetty.server.Server', 'jetty-11.0.25; built: 2025-03-13T00:15:57.301Z; git: a2e9fae3ad8320f2a713d4fa29bba356a99d1295; jvm 21.0.5+11-LTS');
  log(ex, t, 'INFO', 'org.eclipse.jetty.server.session.DefaultSessionIdManager', 'Session workerName=node0');
  log(ex, t, 'INFO', 'org.eclipse.jetty.server.handler.ContextHandler', 'Started o.e.j.s.ServletContextHandler@1b6d3586{/,null,AVAILABLE}');
  log(ex, t, 'INFO', 'org.eclipse.jetty.server.AbstractConnector', `Started ServerConnector@4554617c{HTTP/1.1, (http/1.1)}{0.0.0.0:${porta}}`);
  log(ex, t, 'INFO', 'org.eclipse.jetty.server.Server', 'Started Server@74a14482{STARTING}[11.0.25,sto=0] @1320ms');
  log(ex, t, 'INFO', 'io.javalin.Javalin', `
       __                  ___           _____
      / /___ __   ______ _/ (_)___      / ___/
 __  / / __ \`/ | / / __ \`/ / / __ \\    / __ \\
/ /_/ / /_/ /| |/ / /_/ / / / / / /   / /_/ /
\\____/\\__,_/ |___/\\__,_/_/_/_/ /_/    \\____/

       https://javalin.io/documentation
`);
  log(ex, t, 'INFO', 'io.javalin.Javalin', 'Javalin started in 168ms \\o/');
  log(ex, t, 'INFO', 'io.javalin.Javalin', `Listening on http://localhost:${porta}/`);
  const dias = Math.floor((h.agora() - LANCAMENTO) / 86_400_000);
  const idade = dias > 90 ? ` Your Javalin version is ${dias} days old. Consider checking for a newer version.` : '';
  log(ex, t, 'INFO', 'io.javalin.Javalin', `You are running Javalin ${VERSAO_DO_JAVALIN} (released June 22, 2025.${idade}).`);
  e.porta = porta;
  e.ouvindo = true;
  servidores.set(ex, [...outros.filter(o => o !== eu), eu as Obj]);
  return eu;
}
reg(`${JAVALIN}.start(int)`, (ex, eu, [p]) => iniciar(ex, eu, p as number));
reg(`${JAVALIN}.start()`, (ex, eu) => iniciar(ex, eu, 8080));
reg(`${JAVALIN}.stop()`, (ex, eu) => {
  const e = estado(eu);
  if (!e.ouvindo) return eu;
  const t = hospede(ex).threadPrincipal;
  log(ex, t, 'INFO', 'io.javalin.Javalin', 'Stopping Javalin ...');
  log(ex, t, 'INFO', 'io.javalin.Javalin', 'Javalin has stopped');
  e.ouvindo = false;
  e.parado = true;
  return eu;
});

/* ── O contexto ──────────────────────────────────────────────────────── */

const ped = (eu: Valor): Pedido => (eu as Obj).nativo.pedido as Pedido;

function cabecalho(p: Pedido, nome: string): string | null {
  const achado = p.cabecalhos.find(([k]) => k.toLowerCase() === nome.toLowerCase());
  return achado ? achado[1] : null;
}

function enumDe(ex: Executor, q: string, nome: string): Obj {
  const c = ex.classe(q);
  ex.iniciar(c);
  return (ex.constantes.get(c) ?? []).find(o => o.nativo.nome === nome)!;
}

const STATUS_DO_ENUM: Record<string, number> = {
  OK: 200, CREATED: 201, NO_CONTENT: 204, BAD_REQUEST: 400, UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404,
  CONFLICT: 409, INTERNAL_SERVER_ERROR: 500, SERVICE_UNAVAILABLE: 503,
};
reg(`${H}.HttpStatus.getCode()`, (_ex, eu) => STATUS_DO_ENUM[(eu as Obj).nativo.nome] ?? 0);
reg(`${H}.HttpStatus.getMessage()`, (_ex, eu) => novoTexto(MOTIVO[STATUS_DO_ENUM[(eu as Obj).nativo.nome]] ?? ''));
reg(`${H}.HttpResponseException.getStatus()`, (ex, eu) => {
  const s = (eu as Obj).nativo?.status;
  if (typeof s === 'number') return s;
  return statusDaExcecao(ex, eu as Obj);
});

/** O código que cada `HttpResponseException` carrega, pela classe dela. */
function statusDaExcecao(ex: Executor, o: Obj): number {
  const porClasse: Record<string, number> = {
    BadRequestResponse: 400, UnauthorizedResponse: 401, ForbiddenResponse: 403, NotFoundResponse: 404, ConflictResponse: 409,
    InternalServerErrorResponse: 500, ServiceUnavailableResponse: 503,
  };
  for (let c: Classe | null = o.classe; c; c = c.mae?.k === 'classe' ? c.mae.c : null) {
    if (porClasse[c.nome] && c.pacote === H) return porClasse[c.nome];
  }
  void ex;
  return o.nativo?.status ?? 500;
}

reg(`${CTX}.body()`, (_ex, eu) => novoTexto(ped(eu).corpo));
reg(`${CTX}.bodyAsClass(Class)`, (ex, eu, [c]) => {
  const classe = (c as Obj).nativo.classe as Classe;
  if (classe.qualificado === 'java.lang.String') return novoTexto(ped(eu).corpo);
  exigirJackson(ex);
  try {
    return deJson(ex, lerJson(ped(eu).corpo), { k: 'classe', c: classe, args: [] });
  } catch (e) {
    if (e instanceof ErroDeJson) lancarDoJson(ex, e);
    throw e;
  }
});
reg(`${CTX}.pathParam(String)`, (ex, eu, [k]) => {
  const p = ped(eu);
  const nome = texto(k as string);
  if (!(nome in p.params)) ex.lancar('java.lang.IllegalArgumentException', `'${nome}' is not a valid path-param for '${p.molde ?? p.caminho}'.`);
  return novoTexto(p.params[nome]);
});
reg(`${CTX}.pathParamAsClass(String,Class)`, (ex, eu, [k, c]) => {
  const p = ped(eu);
  const nome = texto(k as string);
  if (!(nome in p.params)) ex.lancar('java.lang.IllegalArgumentException', `'${nome}' is not a valid path-param for '${p.molde ?? p.caminho}'.`);
  const o = new Obj(ex.classe('io.javalin.validation.Validator'));
  o.nativo = { validador: { nome, valor: p.params[nome], classe: (c as Obj).nativo.classe as Classe } };
  return o;
});
function validar(ex: Executor, eu: Valor): Valor | undefined {
  const { nome, valor, classe } = (eu as Obj).nativo.validador as { nome: string; valor: string; classe: Classe };
  const q = classe.qualificado;
  const s = valor;
  let r: Valor | undefined;
  if (q === 'java.lang.String') r = novoTexto(s);
  else if (q === 'java.lang.Integer' && /^[-+]?\d+$/.test(s) && Math.abs(Number(s)) <= 2147483647 && Number(s) >= -2147483648) r = encaixar('Integer', Number(s));
  else if (q === 'java.lang.Long' && /^[-+]?\d+$/.test(s)) r = encaixar('Long', BigInt(s));
  else if (q === 'java.lang.Double' && /^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s)) r = encaixar('Double', Number(s));
  else if (q === 'java.lang.Boolean') r = encaixar('Boolean', s.toLowerCase() === 'true');
  if (r === undefined) {
    log(ex, threadDoPedido, 'INFO', 'io.javalin.Javalin', `Couldn't convert param '${nome}' with value '${valor}' to ${classe.nome}`);
    const o = new Obj(ex.classe('io.javalin.validation.ValidationException'));
    o.nativo = { rastro: ex.rastro(), validacao: { nome, valor } };
    throw new ExcecaoJava(o);
  }
  return r;
}
reg('io.javalin.validation.Validator.get()', (ex, eu) => validar(ex, eu) ?? null);
reg('io.javalin.validation.Validator.getOrDefault(Object)', (ex, eu, [d]) => {
  try { return validar(ex, eu) ?? d; } catch (e) { if (e instanceof ExcecaoJava) return d; throw e; }
});
reg(`${CTX}.queryParam(String)`, (_ex, eu, [k]) => { const v = ped(eu).busca.get(texto(k as string)); return v === null ? null : novoTexto(v); });
reg(`${CTX}.header(String)`, (_ex, eu, [k]) => { const v = cabecalho(ped(eu), texto(k as string)); return v === null ? null : novoTexto(v); });
reg(`${CTX}.header(String,String)`, (_ex, eu, [k, v]) => {
  const p = ped(eu);
  const nome = texto(k as string);
  p.extras = p.extras.filter(([n]) => n.toLowerCase() !== nome.toLowerCase());
  p.extras.push([nome, v === null ? '' : texto(v as string)]);
  return eu;
});
reg(`${CTX}.method()`, (ex, eu) => enumDe(ex, `${H}.HandlerType`, ped(eu).metodo));
reg(`${CTX}.path()`, (_ex, eu) => novoTexto(ped(eu).caminho));
reg(`${CTX}.url()`, (_ex, eu) => novoTexto(`http://localhost${ped(eu).caminho}`));
reg(`${CTX}.contentType()`, (_ex, eu) => { const v = cabecalho(ped(eu), 'content-type'); return v === null ? null : novoTexto(v); });
reg(`${CTX}.status(int)`, (_ex, eu, [s]) => { ped(eu).status = s as number; return eu; });
reg(`${CTX}.status(HttpStatus)`, (_ex, eu, [s]) => { ped(eu).status = STATUS_DO_ENUM[(s as Obj).nativo.nome] ?? 200; return eu; });
reg(`${CTX}.status()`, (ex, eu) => {
  const s = ped(eu).status;
  const nome = Object.entries(STATUS_DO_ENUM).find(([, n]) => n === s)?.[0];
  return nome ? enumDe(ex, `${H}.HttpStatus`, nome) : null;
});
reg(`${CTX}.statusCode()`, (_ex, eu) => ped(eu).status);
reg(`${CTX}.result(String)`, (_ex, eu, [s]) => { ped(eu).resultado = s === null ? null : texto(s as string); return eu; });
reg(`${CTX}.result()`, (_ex, eu) => { const r = ped(eu).resultado; return r === null ? null : novoTexto(r); });
reg(`${CTX}.json(Object)`, (ex, eu, [v]) => {
  exigirJackson(ex);
  const p = ped(eu);
  try {
    p.resultado = escreverJson(paraJson(ex, v));
  } catch (e) {
    if (e instanceof ErroDeJson) lancarDoJson(ex, e);
    throw e;
  }
  p.tipo = 'application/json';
  return eu;
});

/** Sem o jackson-databind no caminho o Javalin não tem como escrever JSON, e diz isso na primeira vez que precisa. */
function exigirJackson(ex: Executor) {
  if (hospede(ex).jackson) return;
  ex.lancar('java.lang.IllegalStateException', "It looks like you don't have an object mapper configured. Please add jackson-databind to your classpath or configure a custom JsonMapper.");
}

/* ── Atender um pedido ───────────────────────────────────────────────── */

/** O molde do Javalin casa segmento por segmento: `{id}` e `<id>` são um segmento, e `*` é o resto. */
function casar(molde: string, caminho: string): Record<string, string> | null {
  if (molde === '*') return {};
  const a = molde.replace(/\/+$/, '').split('/');
  const b = caminho.replace(/\/+$/, '').split('/');
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    const s = a[i];
    if (s === '*') return params;
    if (i >= b.length) return null;
    const m = /^[{<](\w+)[}>]$/.exec(s);
    if (m) {
      if (!b[i]) return null;
      params[m[1]] = decodeURIComponent(b[i]);
    } else if (s !== b[i]) return null;
  }
  return a.length === b.length ? params : null;
}

/** O servidor iniciado no executor, se algum continua ouvindo nesta porta. */
export function servidorNaPorta(ex: Executor, porta: number): Obj | null {
  return (servidores.get(ex) ?? []).find(o => estado(o).ouvindo && estado(o).porta === porta) ?? null;
}

export function servidoresOuvindo(ex: Executor): number[] {
  return (servidores.get(ex) ?? []).filter(o => estado(o).ouvindo).map(o => estado(o).porta!);
}

const ehSubclasse = (c: Classe, de: Classe): boolean => {
  for (let k: Classe | null = c; k; k = k.mae?.k === 'classe' ? k.mae.c : null) if (k === de) return true;
  return false;
};

export interface OpcoesDoPedido {
  /** O limite de passos de um pedido: o laço que não termina deixa o cliente esperando. */
  passos: number;
}

/**
 * Um pedido HTTP ao Javalin que ouve na porta dele. Volta a resposta como o
 * Jetty a escreveria, ou a falha do cliente: ninguém ouvindo, ou o pedido que
 * não acabou.
 */
export function atender(ex: Executor, pedido: PedidoHttp, opcoes: OpcoesDoPedido): RespostaHttp | FalhaDoPedido {
  const servidor = servidorNaPorta(ex, pedido.porta);
  if (!servidor) return { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${pedido.porta}` };
  const e = estado(servidor);
  const [caminho, busca = ''] = pedido.caminho.split('?');
  const p: Pedido = {
    metodo: pedido.metodo.toUpperCase(), caminho, busca: new URLSearchParams(busca), cabecalhos: pedido.cabecalhos,
    corpo: pedido.corpo, params: {}, molde: null, status: 200, resultado: null, tipo: 'text/plain', extras: [],
  };
  const ctx = new Obj(ex.classe(CTX));
  ctx.nativo = { pedido: p };
  const thread = `JettyServerThreadPool-${proximaThread++}`;
  threadDoPedido = thread;
  const pilha = ex.pilha.length;
  ex.passos = 0;
  ex.limite = opcoes.passos;
  const rodar = (h: Valor) => aplicar(ex, h, 'io.javalin.http.Handler', 'handle', [ctx]);

  const tratar = (obj: Obj) => {
    ex.pilha.length = pilha;
    let melhor: Tratador | null = null;
    for (const t of e.excecoes) {
      if (!ehSubclasse(obj.classe, t.classe)) continue;
      if (!melhor || ehSubclasse(t.classe, melhor.classe)) melhor = t;
    }
    if (obj.classe.qualificado === 'io.javalin.validation.ValidationException' && (!melhor || melhor.classe.qualificado !== obj.classe.qualificado)) {
      const { nome, valor } = obj.nativo.validacao as { nome: string; valor: string };
      p.status = 400;
      p.tipo = 'application/json';
      p.resultado = escreverJson({ t: 'obj', campos: [[nome, { t: 'arr', itens: [{ t: 'obj', campos: [['message', { t: 'txt', v: 'TYPE_CONVERSION_FAILED' }], ['args', { t: 'obj', campos: [] }], ['value', { t: 'txt', v: valor }]] }] }]] });
      return;
    }
    if (melhor) {
      try {
        aplicar(ex, melhor.handler, 'io.javalin.http.ExceptionHandler', 'handle', [obj, ctx]);
      } catch (e2) {
        if (!(e2 instanceof ExcecaoJava)) throw e2;
        ex.pilha.length = pilha;
        naoTratada(e2.obj);
      }
      return;
    }
    if (ehSubclasse(obj.classe, ex.classe(`${H}.HttpResponseException`))) {
      responderErro(statusDaExcecao(ex, obj), mensagemDe(obj));
      return;
    }
    naoTratada(obj);
  };
  const mensagemDe = (obj: Obj): string => {
    const m = ex.campo(obj, 'java.lang.Throwable', 'detailMessage');
    return m === null ? '' : ex.paraTexto(m);
  };
  const responderErro = (status: number, mensagem: string) => {
    p.status = status;
    const aceita = cabecalho(p, 'accept') ?? '';
    if (aceita.includes('application/json')) {
      p.tipo = 'application/json';
      const tipo = { 400: 'badrequestresponse', 401: 'unauthorizedresponse', 403: 'forbiddenresponse', 404: 'notfoundresponse', 409: 'conflictresponse', 500: 'internalservererrorresponse', 503: 'serviceunavailableresponse' }[status] ?? 'error-responses';
      p.resultado = `{\n    "title": ${JSON.stringify(mensagem)},\n    "status": ${status},\n    "type": "https://javalin.io/documentation#${tipo}",\n    "details": {}\n}`;
    } else {
      p.tipo = 'text/plain';
      p.resultado = mensagem;
    }
  };
  const naoTratada = (obj: Obj) => {
    log(ex, thread, 'WARN', 'io.javalin.Javalin', 'Uncaught exception');
    if (hospede(ex).slf4j) ex.escrever('err', ex.textoDoRastro(obj));
    responderErro(500, 'Server Error');
  };

  try {
    let parou = false;
    for (const b of e.antes) {
      const params = casar(b.molde, caminho);
      if (!params) continue;
      try { rodar(b.handler); } catch (x) {
        if (!(x instanceof ExcecaoJava)) throw x;
        tratar(x.obj);
        parou = true;
        break;
      }
    }
    if (!parou) {
      const rota = e.rotas.map(r => ({ r, params: r.metodo === p.metodo ? casar(r.molde, caminho) : null })).find(x => x.params);
      if (!rota) responderErro(404, `Endpoint ${p.metodo} ${caminho} not found`);
      else {
        p.params = rota.params!;
        p.molde = rota.r.molde;
        try { rodar(rota.r.handler); } catch (x) {
          if (!(x instanceof ExcecaoJava)) throw x;
          tratar(x.obj);
        }
      }
    }
    const erro = e.erros.get(p.status);
    if (erro) {
      try { rodar(erro); } catch (x) {
        if (!(x instanceof ExcecaoJava)) throw x;
        tratar(x.obj);
      }
    }
    for (const d of e.depois) {
      if (!casar(d.molde, caminho)) continue;
      try { rodar(d.handler); } catch (x) {
        if (!(x instanceof ExcecaoJava)) throw x;
        tratar(x.obj);
      }
    }
  } catch (x) {
    ex.pilha.length = pilha;
    if (x instanceof LimiteDePassos) return { falha: 'sem-resposta', mensagem: 'O servidor não respondeu: o pedido passou do limite de passos do simulador. Procure um laço cuja condição nunca fica falsa.' };
    throw x;
  }
  ex.pilha.length = pilha;
  const corpo = p.status === 204 || p.status === 304 ? '' : p.resultado ?? '';
  const bytes = new TextEncoder().encode(corpo).length;
  const cab: [string, string][] = [['Date', new Date(hospede(ex).agora()).toUTCString()], ...p.extras, ['Content-Type', p.tipo]];
  if (p.status !== 204 && p.status !== 304) cab.push(['Content-Length', String(bytes)]);
  return { status: p.status, mensagem: MOTIVO[p.status] ?? '', cabecalhos: cab, corpo, bytes };
}
