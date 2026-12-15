import type { Executor } from './javaExecucao';
import { NATIVOS, INICIOS_NATIVOS } from './javaNativos';
import { type Valor, Obj, texto, novoTexto } from './javaValores';
import { pedirNaRede, ehFalhaExterna } from './redeExterna';

/**
 * O que o programa Java da CC-BE006 usa do sistema, além do que a CC-BE003
 * já tinha: a data (`java.time`), a pasta (`java.io.File`) e a rede
 * (`java.net.http.HttpClient`).
 *
 * ── A data se confere pelo `LocalDate.parse`, e ele é estrito ────────────
 * É o `ISO_LOCAL_DATE`: quatro algarismos de ano, dois de mês e dois de dia,
 * e um dia que exista no calendário — 2026-02-30 é recusado, 2028-02-29 não.
 * As mensagens são as do JDK 21, com o índice onde a leitura parou, e é por
 * elas que a pessoa entende por que a data foi recusada.
 *
 * ── O relógio é o de Brasília ────────────────────────────────────────────
 * `LocalDateTime.now()` no computador do clube é a hora de lá, e a plataforma
 * tem um fuso só (`ofensiva.ts`). O fuso se diz pelo nome.
 *
 * ── A rede é a guardada ──────────────────────────────────────────────────
 * O `HttpClient` pergunta a `redeExterna.ts`, como o `fetch` do Node e o
 * `HttpClient` do C#: fora do ar a BrasilAPI responde 503 e o `send` volta
 * normalmente; sem internet o nome nem se resolve, e o `send` lança
 * `ConnectException` — sem mensagem, que é o que o JDK escreve quando a
 * causa é um endereço que não se resolveu.
 */

const reg = (chave: string, f: (ex: Executor, eu: Valor, args: Valor[]) => Valor) => { NATIVOS[chave] = f; };
const ini = (chave: string, f: (ex: Executor, o: Obj, args: Valor[]) => void) => { INICIOS_NATIVOS[chave] = f; };

/* ── java.time ───────────────────────────────────────────────────────── */

const MESES = ['JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
const bissexto = (a: number) => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0;
const diasNoMes = (a: number, m: number) => [31, bissexto(a) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];

interface Data { a: number; m: number; d: number }
interface DataHora extends Data { h: number; min: number; s: number; nano: number }

const LD = 'java.time.LocalDate';
const LDT = 'java.time.LocalDateTime';

function novaData(ex: Executor, x: Data): Obj {
  const o = new Obj(ex.classe(LD));
  o.nativo = { data: x, hash: () => (x.a & 0xFFFFF800) ^ ((x.a << 11) + (x.m << 6) + x.d), texto: () => textoDaData(x) };
  return o;
}

function novaDataHora(ex: Executor, x: DataHora): Obj {
  const o = new Obj(ex.classe(LDT));
  o.nativo = { dataHora: x, texto: () => textoDaDataHora(x) };
  return o;
}

const dois = (n: number) => String(n).padStart(2, '0');

function textoDaData(x: Data): string {
  const ano = Math.abs(x.a) < 1000 ? `${x.a < 0 ? '-' : ''}${String(Math.abs(x.a)).padStart(4, '0')}` : x.a > 9999 ? `+${x.a}` : String(x.a);
  return `${ano}-${dois(x.m)}-${dois(x.d)}`;
}

/** O `toString` do `LocalDateTime`: os segundos e a fração só aparecem quando não são zero, e a fração em grupos de três. */
function textoDaDataHora(x: DataHora): string {
  let t = `${textoDaData(x)}T${dois(x.h)}:${dois(x.min)}`;
  if (x.s > 0 || x.nano > 0) {
    t += `:${dois(x.s)}`;
    if (x.nano > 0) {
      if (x.nano % 1_000_000 === 0) t += `.${String(x.nano / 1_000_000).padStart(3, '0')}`;
      else if (x.nano % 1000 === 0) t += `.${String(x.nano / 1000).padStart(6, '0')}`;
      else t += `.${String(x.nano).padStart(9, '0')}`;
    }
  }
  return t;
}

/** O que torna a data inválida, com a frase do JDK; `null` quando ela existe. */
function invalida(x: Data): string | null {
  if (x.m < 1 || x.m > 12) return `Invalid value for MonthOfYear (valid values 1 - 12): ${x.m}`;
  if (x.d < 1 || x.d > 31) return `Invalid value for DayOfMonth (valid values 1 - 28/31): ${x.d}`;
  if (x.d > diasNoMes(x.a, x.m)) {
    if (x.m === 2 && x.d === 29) return `Invalid date 'February 29' as '${x.a}' is not a leap year`;
    return `Invalid date '${MESES[x.m - 1]} ${x.d}'`;
  }
  return null;
}

function lancarParse(ex: Executor, msg: string, texto: string, indice: number): never {
  return ex.lancarCom('java.time.format.DateTimeParseException', [novoTexto(msg), novoTexto(texto), indice]);
}

/** O `ISO_LOCAL_DATE`, com o índice onde ele para de ler. */
function lerData(ex: Executor, s: string): Data {
  let i = 0;
  const ini = i;
  if (s[i] === '+' || s[i] === '-') i++;
  const inicioDoAno = i;
  while (i < s.length && /\d/.test(s[i])) i++;
  const algarismos = i - inicioDoAno;
  if (algarismos < 4 || algarismos > 10 || (s[ini] === '+' && algarismos <= 4)) lancarParse(ex, `Text '${s}' could not be parsed at index ${ini}`, s, ini);
  const a = Number(s.slice(ini, i));
  const fixo = (n: number): number => {
    if (s[i] !== '-') lancarParse(ex, `Text '${s}' could not be parsed at index ${i}`, s, i);
    i++;
    if (!/^\d{2}/.test(s.slice(i))) lancarParse(ex, `Text '${s}' could not be parsed at index ${i}`, s, i);
    const v = Number(s.slice(i, i + 2));
    i += 2;
    void n;
    return v;
  };
  const m = fixo(2);
  const d = fixo(2);
  if (i < s.length) lancarParse(ex, `Text '${s}' could not be parsed, unparsed text found at index ${i}`, s, i);
  const x = { a, m, d };
  const erro = invalida(x);
  if (erro) lancarParse(ex, `Text '${s}' could not be parsed: ${erro}`, s, 0);
  return x;
}

/** A hora de parede em Brasília, pelo nome do fuso. */
function agoraEmBrasilia(): DataHora {
  const agora = Date.now();
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
  }).formatToParts(new Date(agora)).map(p => [p.type, p.value]));
  return { a: +partes.year, m: +partes.month, d: +partes.day, h: +partes.hour, min: +partes.minute, s: +partes.second, nano: (agora % 1000) * 1_000_000 };
}

const data = (v: Valor): Data => (v as Obj).nativo.data as Data;
const dataHora = (v: Valor): DataHora => (v as Obj).nativo.dataHora as DataHora;
const comparar = (x: Data, y: Data) => (x.a - y.a) || (x.m - y.m) || (x.d - y.d);

reg(`${LD}.parse(CharSequence)`, (ex, _, [s]) => {
  if (s === null) ex.lancar('java.lang.NullPointerException', 'text');
  return novaData(ex, lerData(ex, ex.paraTexto(s)));
});
reg(`${LD}.of(int,int,int)`, (ex, _, [a, m, d]) => {
  const x = { a: a as number, m: m as number, d: d as number };
  const erro = invalida(x);
  if (erro) ex.lancar('java.time.DateTimeException', erro);
  return novaData(ex, x);
});
reg(`${LD}.now()`, ex => { const { a, m, d } = agoraEmBrasilia(); return novaData(ex, { a, m, d }); });
reg(`${LD}.getYear()`, (_ex, eu) => data(eu).a);
reg(`${LD}.getMonthValue()`, (_ex, eu) => data(eu).m);
reg(`${LD}.getDayOfMonth()`, (_ex, eu) => data(eu).d);
reg(`${LD}.isBefore(LocalDate)`, (_ex, eu, [o]) => comparar(data(eu), data(o)) < 0);
reg(`${LD}.isAfter(LocalDate)`, (_ex, eu, [o]) => comparar(data(eu), data(o)) > 0);
reg(`${LD}.compareTo(LocalDate)`, (_ex, eu, [o]) => comparar(data(eu), data(o)));
reg(`${LD}.equals(Object)`, (_ex, eu, [o]) => o instanceof Obj && !!o.nativo?.data && comparar(data(eu), data(o)) === 0);
reg(`${LD}.hashCode()`, (_ex, eu) => (eu as Obj).nativo.hash());
reg(`${LD}.toString()`, (_ex, eu) => novoTexto(textoDaData(data(eu))));
reg(`${LD}.plusDays(long)`, (ex, eu, [n]) => {
  const x = data(eu);
  const t = new Date(Date.UTC(x.a, x.m - 1, x.d) + Number(n) * 86_400_000);
  return novaData(ex, { a: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() });
});

reg(`${LDT}.now()`, ex => novaDataHora(ex, agoraEmBrasilia()));
reg(`${LDT}.of(int,int,int,int,int,int)`, (ex, _, [a, m, d, h, min, s]) => {
  const x = { a: a as number, m: m as number, d: d as number, h: h as number, min: min as number, s: s as number, nano: 0 };
  const erro = invalida(x);
  if (erro) ex.lancar('java.time.DateTimeException', erro);
  return novaDataHora(ex, x);
});
reg(`${LDT}.withNano(int)`, (ex, eu, [n]) => novaDataHora(ex, { ...dataHora(eu), nano: n as number }));
reg(`${LDT}.toLocalDate()`, (ex, eu) => { const { a, m, d } = dataHora(eu); return novaData(ex, { a, m, d }); });
reg(`${LDT}.compareTo(LocalDateTime)`, (_ex, eu, [o]) => {
  const x = dataHora(eu);
  const y = dataHora(o);
  return comparar(x, y) || (x.h - y.h) || (x.min - y.min) || (x.s - y.s) || (x.nano - y.nano);
});
reg(`${LDT}.equals(Object)`, (_ex, eu, [o]) => o instanceof Obj && !!o.nativo?.dataHora && textoDaDataHora(dataHora(eu)) === textoDaDataHora(dataHora(o)));
reg(`${LDT}.hashCode()`, (_ex, eu) => {
  let h = 0;
  for (const ch of textoDaDataHora(dataHora(eu))) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
});
reg(`${LDT}.toString()`, (_ex, eu) => novoTexto(textoDaDataHora(dataHora(eu))));

const DTPE = 'java.time.format.DateTimeParseException';
ini(`${DTPE}.<init>(String,CharSequence,int)`, (ex, o, [, t, i]) => {
  o.nativo = { ...(o.nativo ?? {}), parseado: ex.paraTexto(t), indice: i };
});
reg(`${DTPE}.getErrorIndex()`, (_ex, eu) => (eu as Obj).nativo?.indice ?? 0);
reg(`${DTPE}.getParsedString()`, (_ex, eu) => novoTexto((eu as Obj).nativo?.parseado ?? ''));

/* ── java.io.File ────────────────────────────────────────────────────── */

const F = 'java.io.File';
ini(`${F}.<init>(String)`, (_ex, o, [n]) => { o.nativo = { ...(o.nativo ?? {}), caminho: texto(n as string).replace(/\/+$/, '') }; });
const caminho = (eu: Valor): string => (eu as Obj).nativo.caminho as string;
const pastas = (ex: Executor): string[] => (ex.opcoes.pastas ??= []);
const ehPasta = (ex: Executor, c: string) => pastas(ex).includes(c) || [...ex.arquivos.keys()].some(k => k.startsWith(`${c}/`));
reg(`${F}.mkdirs()`, (ex, eu) => {
  const c = caminho(eu);
  if (ehPasta(ex, c) || ex.arquivos.has(c)) return false;
  const partes = c.split('/');
  for (let i = 1; i <= partes.length; i++) {
    const p = partes.slice(0, i).join('/');
    if (p && !pastas(ex).includes(p)) pastas(ex).push(p);
  }
  return true;
});
reg(`${F}.mkdir()`, (ex, eu) => {
  const c = caminho(eu);
  if (ehPasta(ex, c) || ex.arquivos.has(c)) return false;
  const pai = c.includes('/') ? c.slice(0, c.lastIndexOf('/')) : '';
  if (pai && !ehPasta(ex, pai)) return false;
  pastas(ex).push(c);
  return true;
});
reg(`${F}.exists()`, (ex, eu) => ex.arquivos.has(caminho(eu)) || ehPasta(ex, caminho(eu)));
reg(`${F}.isDirectory()`, (ex, eu) => ehPasta(ex, caminho(eu)));
reg(`${F}.getPath()`, (_ex, eu) => novoTexto(caminho(eu)));
reg(`${F}.getName()`, (_ex, eu) => novoTexto(caminho(eu).slice(caminho(eu).lastIndexOf('/') + 1)));
reg(`${F}.toString()`, (_ex, eu) => novoTexto(caminho(eu)));

/* ── java.net e java.net.http ────────────────────────────────────────── */

const URI = 'java.net.URI';
function novoUri(ex: Executor, s: string): Obj {
  const o = new Obj(ex.classe(URI));
  o.nativo = { uri: s, texto: () => s, hash: () => { let h = 0; for (const ch of s) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0; return h; } };
  return o;
}
reg(`${URI}.create(String)`, (ex, _, [s]) => {
  const t = texto(s as string);
  if (/\s/.test(t)) {
    const i = t.search(/\s/);
    ex.lancar('java.lang.IllegalArgumentException', `Illegal character in path at index ${i}: ${t}`);
  }
  return novoUri(ex, t);
});
reg(`${URI}.getHost()`, (_ex, eu) => { try { return novoTexto(new URL((eu as Obj).nativo.uri).hostname); } catch { return null; } });
reg(`${URI}.getPath()`, (_ex, eu) => { try { return novoTexto(new URL((eu as Obj).nativo.uri).pathname); } catch { return null; } });
reg(`${URI}.compareTo(URI)`, (_ex, eu, [o]) => ((eu as Obj).nativo.uri < (o as Obj).nativo.uri ? -1 : (eu as Obj).nativo.uri > (o as Obj).nativo.uri ? 1 : 0));
reg(`${URI}.toString()`, (_ex, eu) => novoTexto((eu as Obj).nativo.uri));

const HTTP = 'java.net.http';
reg(`${HTTP}.HttpClient.newHttpClient()`, ex => new Obj(ex.classe(`${HTTP}.HttpClient`)));
function novoConstrutor(ex: Executor, uri: Obj | null): Obj {
  const o = new Obj(ex.classe(`${HTTP}.HttpRequestBuilderImpl`));
  o.nativo = { uri, metodo: 'GET', cabecalhos: [] as [string, string][] };
  return o;
}
reg(`${HTTP}.HttpRequest.newBuilder()`, ex => novoConstrutor(ex, null));
reg(`${HTTP}.HttpRequest.newBuilder(URI)`, (ex, _, [u]) => {
  if (u === null) ex.lancar('java.lang.NullPointerException', null);
  return novoConstrutor(ex, u as Obj);
});
const B = `${HTTP}.HttpRequestBuilderImpl`;
reg(`${B}.uri(URI)`, (ex, eu, [u]) => { if (u === null) ex.lancar('java.lang.NullPointerException', null); (eu as Obj).nativo.uri = u; return eu; });
reg(`${B}.GET()`, (_ex, eu) => { (eu as Obj).nativo.metodo = 'GET'; return eu; });
reg(`${B}.header(String,String)`, (_ex, eu, [k, v]) => { (eu as Obj).nativo.cabecalhos.push([texto(k as string), texto(v as string)]); return eu; });
reg(`${B}.build()`, (ex, eu) => {
  const n = (eu as Obj).nativo;
  if (!n.uri) ex.lancar('java.lang.IllegalStateException', 'uri is null');
  const o = new Obj(ex.classe(`${HTTP}.HttpRequest`));
  o.nativo = { uri: n.uri, metodo: n.metodo, cabecalhos: [...n.cabecalhos], texto: () => `${(n.uri as Obj).nativo.uri} ${n.metodo}` };
  return o;
});
reg(`${HTTP}.HttpRequest.uri()`, (_ex, eu) => (eu as Obj).nativo.uri);
reg(`${HTTP}.HttpRequest.method()`, (_ex, eu) => novoTexto((eu as Obj).nativo.metodo));
reg(`${HTTP}.HttpResponse.BodyHandlers.ofString()`, ex => new Obj(ex.classe(`${HTTP}.BodyHandlerImpl`)));
reg(`${HTTP}.HttpClient.send(HttpRequest,BodyHandler)`, (ex, _eu, [p]) => {
  if (p === null) ex.lancar('java.lang.NullPointerException', null);
  const pedido = (p as Obj).nativo;
  const url = (pedido.uri as Obj).nativo.uri as string;
  let r;
  try {
    r = pedirNaRede(url, { metodo: pedido.metodo, cabecalhos: pedido.cabecalhos, modo: ex.opcoes.rede });
  } catch {
    return ex.lancar('java.lang.IllegalArgumentException', `invalid URI scheme ${url.split(':')[0]}`);
  }
  if (ehFalhaExterna(r)) return ex.lancar('java.net.ConnectException', null);
  const o = new Obj(ex.classe(`${HTTP}.HttpResponseImpl`));
  o.nativo = { status: r.status, corpo: r.corpo, pedido: p, texto: () => `(${pedido.metodo} ${url}) ${r.status}` };
  return o;
});
const R = `${HTTP}.HttpResponseImpl`;
reg(`${R}.statusCode()`, (_ex, eu) => (eu as Obj).nativo.status);
reg(`${R}.body()`, (_ex, eu) => novoTexto((eu as Obj).nativo.corpo));
reg(`${R}.request()`, (_ex, eu) => (eu as Obj).nativo.pedido);
reg(`${R}.toString()`, (_ex, eu) => novoTexto((eu as Obj).nativo.texto()));
