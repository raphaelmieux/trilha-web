import type { Executor } from './javaExecucao';
import type { Classe, Tipo } from './javaTipos';
import { NATIVOS } from './javaNativos';
import { Mapa, tabelaHash, novaLista, iterador, col } from './javaNativos';
import { type Valor, Obj, Vetor, Caixa, ehTexto, texto, novoTexto, encaixar, doubleParaTexto } from './javaValores';

/**
 * O Jackson 2.18.3 na parte que a CC-BE006 usa: ler um JSON para a árvore
 * (`JsonNode`) ou para uma classe, e escrever um objeto do Java em JSON.
 *
 * ── As coerções são as de fábrica, e são a armadilha ─────────────────────
 * Lido para um registro com `Integer vagas`, o `"10"` entre aspas vira 10, o
 * `2.5` vira 2 e o `42` no lugar de um texto vira `"42"`: é o que o Jackson
 * faz sem ninguém pedir, e é por isso que validar o registro já montado não
 * recusa o número escrito como texto. Lido para a árvore, nada se converte —
 * o `"10"` é um `TextNode`, e `isInt()` responde que não. É a lição de
 * entrada da CC-BE006 em Java, e ela só existe se a coerção existir aqui.
 *
 * ── A ordem é a do Java ──────────────────────────────────────────────────
 * O registro sai na ordem dos componentes; a classe comum, na dos campos que
 * têm getter público; o `HashMap`, na ordem dos baldes, como o `println`.
 *
 * As mensagens das exceções começam como as do Jackson. A localização que
 * ele acrescenta ("at [Source: REDACTED ...; line: 1, column: 27]") não é
 * reproduzida, e a conferência contra o de verdade compara só a classe.
 */

export type Json =
  | { t: 'obj'; campos: [string, Json][] }
  | { t: 'arr'; itens: Json[] }
  | { t: 'txt'; v: string }
  | { t: 'int'; v: number }
  | { t: 'long'; v: bigint }
  | { t: 'dbl'; v: number; texto: string }
  | { t: 'bool'; v: boolean }
  | { t: 'null' }
  | { t: 'missing' };

const NO = 'com.fasterxml.jackson.databind.node';
const CLASSE_DO_NO: Record<Json['t'], string> = {
  obj: `${NO}.ObjectNode`, arr: `${NO}.ArrayNode`, txt: `${NO}.TextNode`, int: `${NO}.IntNode`, long: `${NO}.LongNode`,
  dbl: `${NO}.DoubleNode`, bool: `${NO}.BooleanNode`, null: `${NO}.NullNode`, missing: `${NO}.MissingNode`,
};

/* ── Ler ─────────────────────────────────────────────────────────────── */

export class ErroDeJson extends Error {
  constructor(public classe: string, msg: string) { super(msg); }
}

const EOF = 'com.fasterxml.jackson.core.io.JsonEOFException';
const PARSE = 'com.fasterxml.jackson.core.JsonParseException';
const MISMATCH = 'com.fasterxml.jackson.databind.exc.MismatchedInputException';

export function lerJson(fonte: string): Json {
  let i = 0;
  const espaco = () => { while (i < fonte.length && ' \t\n\r'.includes(fonte[i])) i++; };
  const fim = (onde: string): never => { throw new ErroDeJson(EOF, `Unexpected end-of-input${onde}`); };
  const ruim = (c: string, esperado: string): never => {
    throw new ErroDeJson(PARSE, `Unexpected character ('${c}' (code ${c.charCodeAt(0)})): ${esperado}`);
  };
  const valor = (contexto: 'raiz' | 'obj' | 'arr'): Json => {
    espaco();
    if (i >= fonte.length) {
      if (contexto === 'raiz') throw new ErroDeJson(MISMATCH, 'No content to map due to end-of-input');
      return fim(contexto === 'obj' ? ' within/between Object entries' : ' within/between Array entries');
    }
    const c = fonte[i];
    if (c === '{') {
      i++;
      const campos: [string, Json][] = [];
      espaco();
      if (fonte[i] === '}') { i++; return { t: 'obj', campos }; }
      for (;;) {
        espaco();
        if (i >= fonte.length) fim(': expected close marker for Object');
        if (fonte[i] !== '"') ruim(fonte[i], 'was expecting double-quote to start field name');
        const k = textoJson();
        espaco();
        if (i >= fonte.length) fim(' within/between Object entries');
        if (fonte[i] !== ':') ruim(fonte[i], "was expecting a colon to separate field name and value");
        i++;
        const v = valor('obj');
        const ja = campos.findIndex(([n]) => n === k);
        if (ja >= 0) campos[ja][1] = v;
        else campos.push([k, v]);
        espaco();
        if (i >= fonte.length) fim(': expected close marker for Object');
        if (fonte[i] === ',') { i++; continue; }
        if (fonte[i] === '}') { i++; return { t: 'obj', campos }; }
        ruim(fonte[i], "was expecting comma to separate Object entries");
      }
    }
    if (c === '[') {
      i++;
      const itens: Json[] = [];
      espaco();
      if (fonte[i] === ']') { i++; return { t: 'arr', itens }; }
      for (;;) {
        itens.push(valor('arr'));
        espaco();
        if (i >= fonte.length) fim(': expected close marker for Array');
        if (fonte[i] === ',') { i++; continue; }
        if (fonte[i] === ']') { i++; return { t: 'arr', itens }; }
        ruim(fonte[i], "was expecting comma to separate Array entries");
      }
    }
    if (c === '"') return { t: 'txt', v: textoJson() };
    const palavra = /^(true|false|null)/.exec(fonte.slice(i));
    if (palavra) {
      i += palavra[0].length;
      return palavra[0] === 'null' ? { t: 'null' } : { t: 'bool', v: palavra[0] === 'true' };
    }
    const n = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(fonte.slice(i));
    if (n) {
      i += n[0].length;
      if (!n[2] && !n[3]) {
        const b = BigInt(n[0]);
        if (b >= -2147483648n && b <= 2147483647n) return { t: 'int', v: Number(b) };
        if (b >= -(2n ** 63n) && b < 2n ** 63n) return { t: 'long', v: b };
      }
      return { t: 'dbl', v: Number(n[0]), texto: n[0] };
    }
    return ruim(c, "expected a valid value (JSON String, Number, Array, Object or token 'null', 'true' or 'false')");
  };
  const textoJson = (): string => {
    i++;
    let s = '';
    while (i < fonte.length && fonte[i] !== '"') {
      if (fonte[i] === '\\') {
        const e = fonte[i + 1];
        if (e === 'u') { s += String.fromCharCode(parseInt(fonte.slice(i + 2, i + 6), 16)); i += 6; continue; }
        s += ({ n: '\n', t: '\t', r: '\r', b: '\b', f: '\f' } as Record<string, string>)[e] ?? e;
        i += 2;
        continue;
      }
      s += fonte[i++];
    }
    if (i >= fonte.length) fim(': was expecting closing quote for a string value');
    i++;
    return s;
  };
  const r = valor('raiz');
  espaco();
  return r;
}

/* ── Escrever ────────────────────────────────────────────────────────── */

function aspas(s: string): string {
  let r = '"';
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (ch === '"') r += '\\"';
    else if (ch === '\\') r += '\\\\';
    else if (ch === '\n') r += '\\n';
    else if (ch === '\t') r += '\\t';
    else if (ch === '\r') r += '\\r';
    else if (ch === '\b') r += '\\b';
    else if (ch === '\f') r += '\\f';
    else if (c < 0x20) r += `\\u${c.toString(16).toUpperCase().padStart(4, '0')}`;
    else r += ch;
  }
  return `${r}"`;
}

export function escreverJson(j: Json): string {
  switch (j.t) {
    case 'obj': return `{${j.campos.map(([k, v]) => `${aspas(k)}:${escreverJson(v)}`).join(',')}}`;
    case 'arr': return `[${j.itens.map(escreverJson).join(',')}]`;
    case 'txt': return aspas(j.v);
    case 'int': return String(j.v);
    case 'long': return String(j.v);
    case 'dbl': return doubleParaTexto(j.v);
    case 'bool': return String(j.v);
    case 'null': return 'null';
    case 'missing': return '';
  }
}

/** O valor do Java como o Jackson o escreveria, pelo tipo declarado quando o valor não diz o seu. */
export function paraJson(ex: Executor, v: Valor, t?: Tipo, vistos = new Set<object>()): Json {
  if (v === null) return { t: 'null' };
  if (ehTexto(v)) return { t: 'txt', v: texto(v) };
  if (typeof v === 'boolean') return { t: 'bool', v };
  if (typeof v === 'bigint') return { t: 'long', v };
  if (typeof v === 'number') {
    const p = t?.k === 'prim' ? t.nome : 'int';
    if (p === 'double' || p === 'float') return { t: 'dbl', v, texto: '' };
    if (p === 'char') return { t: 'txt', v: String.fromCharCode(v) };
    return { t: 'int', v };
  }
  if (v instanceof Caixa) {
    if (v.tipo === 'Double' || v.tipo === 'Float') return { t: 'dbl', v: v.v as number, texto: '' };
    if (v.tipo === 'Boolean') return { t: 'bool', v: v.v as boolean };
    if (v.tipo === 'Long') return { t: 'long', v: v.v as bigint };
    if (v.tipo === 'Character') return { t: 'txt', v: String.fromCharCode(v.v as number) };
    return { t: 'int', v: v.v as number };
  }
  if (v instanceof Vetor) {
    const el = v.t.k === 'vetor' ? v.t.t : undefined;
    return { t: 'arr', itens: v.v.map(x => paraJson(ex, x, el, vistos)) };
  }
  if (v instanceof Obj) {
    if (v.nativo?.json) return v.nativo.json as Json;
    if (vistos.has(v)) throw new ErroDeJson('com.fasterxml.jackson.databind.JsonMappingException', 'Document nesting depth exceeds the maximum allowed (1000)');
    vistos.add(v);
    try {
      if (v.nativo?.col) return { t: 'arr', itens: v.nativo.col.itens().map((x: Valor) => paraJson(ex, x, undefined, vistos)) };
      if (v.nativo?.mapa) {
        return { t: 'obj', campos: (v.nativo.mapa as Mapa).t.entradas().map(e => [e.k === null ? '' : ex.paraTexto(e.k), paraJson(ex, e.v, undefined, vistos)] as [string, Json]) };
      }
      if (v.classe.tipo === 'enum') return { t: 'txt', v: v.nativo.nome };
      if (v.classe.biblioteca && v.classe.qualificado === 'java.time.LocalDate') return { t: 'txt', v: ex.paraTexto(v) };
      return { t: 'obj', campos: propriedades(v.classe).map(c => [c.nome, paraJson(ex, v.campos.get(c.campo) ?? null, c.campo.t, vistos)] as [string, Json]) };
    } finally {
      vistos.delete(v);
    }
  }
  throw new ErroDeJson('com.fasterxml.jackson.databind.exc.InvalidDefinitionException', 'No serializer found for class');
}

interface Propriedade { nome: string; campo: import('./javaTipos').Campo; t: Tipo }

/**
 * O que o Jackson enxerga numa classe: os componentes do registro, ou os
 * campos que têm getter público (`getNome`, `isAtivo`) ou que são públicos.
 */
function propriedades(c: Classe): Propriedade[] {
  const r: Propriedade[] = [];
  const cadeia: Classe[] = [];
  for (let k: Classe | null = c; k && !k.biblioteca; k = k.mae?.k === 'classe' ? k.mae.c : null) cadeia.unshift(k);
  for (const k of cadeia) {
    for (const campo of k.campos.values()) {
      if (campo.mods.has('static')) continue;
      if (k.tipo === 'record') { r.push({ nome: campo.nome, campo, t: campo.t }); continue; }
      const cap = campo.nome[0].toUpperCase() + campo.nome.slice(1);
      const getter = k.metodos.some(m => m.mods.has('public') && !m.mods.has('static') && m.params.length === 0 && (m.nome === `get${cap}` || m.nome === `is${cap}`));
      if (getter || campo.mods.has('public')) r.push({ nome: campo.nome, campo, t: campo.t });
    }
  }
  return r;
}

/* ── Ler para o Java ─────────────────────────────────────────────────── */

export function noJava(ex: Executor, j: Json): Obj {
  const o = new Obj(ex.classe(CLASSE_DO_NO[j.t]));
  o.nativo = { json: j };
  return o;
}

const descreverToken = (j: Json): string => ({
  obj: 'START_OBJECT', arr: 'START_ARRAY', txt: 'VALUE_STRING', int: 'VALUE_NUMBER_INT', long: 'VALUE_NUMBER_INT',
  dbl: 'VALUE_NUMBER_FLOAT', bool: j.t === 'bool' && j.v ? 'VALUE_TRUE' : 'VALUE_FALSE', null: 'VALUE_NULL', missing: 'NOT_AVAILABLE',
}[j.t]);

/** O nome que o Jackson escreve: o binário, `clube.App$Pedido`. */
const nomeJava = (c: Classe) => c.binario;

/** O Jackson lendo `j` para o tipo `t`, com as coerções de fábrica. */
export function deJson(ex: Executor, j: Json, t: Tipo): Valor {
  if (t.k === 'prim') return primitivo(ex, j, t.nome);
  if (t.k === 'vetor') {
    if (j.t === 'null') return null;
    if (j.t !== 'arr') throw new ErroDeJson(MISMATCH, `Cannot deserialize value of type \`${nomeDoTipo(t)}\` from ${descreverOrigem(j)}`);
    return new Vetor(t, j.itens.map(x => deJson(ex, x, t.t)));
  }
  if (t.k !== 'classe') return natural(ex, j);
  const c = t.c;
  const q = c.qualificado;
  if (j.t === 'null' && !q.startsWith(NO)) return null;
  if (q === 'com.fasterxml.jackson.databind.JsonNode' || q.startsWith(`${NO}.`)) return noJava(ex, j);
  if (q === 'java.lang.Object') return natural(ex, j);
  if (q === 'java.lang.String') {
    if (j.t === 'txt') return novoTexto(j.v);
    if (j.t === 'int' || j.t === 'long') return novoTexto(String(j.v));
    if (j.t === 'dbl') return novoTexto(j.texto || doubleParaTexto(j.v));
    if (j.t === 'bool') return novoTexto(String(j.v));
    throw new ErroDeJson(MISMATCH, `Cannot deserialize value of type \`java.lang.String\` from ${descreverOrigem(j)}`);
  }
  const caixa: Record<string, 'int' | 'long' | 'double' | 'boolean'> = {
    'java.lang.Integer': 'int', 'java.lang.Long': 'long', 'java.lang.Double': 'double', 'java.lang.Boolean': 'boolean',
  };
  if (caixa[q]) {
    const p = caixa[q];
    const v = primitivo(ex, j, p, q);
    return encaixar(p === 'int' ? 'Integer' : p === 'long' ? 'Long' : p === 'double' ? 'Double' : 'Boolean', v as never);
  }
  if (['java.util.Map', 'java.util.HashMap', 'java.util.LinkedHashMap'].includes(q)) {
    if (j.t !== 'obj') throw new ErroDeJson(MISMATCH, `Cannot deserialize value of type \`java.util.LinkedHashMap<java.lang.Object,java.lang.Object>\` from ${descreverOrigem(j)}`);
    return natural(ex, j);
  }
  if (['java.util.List', 'java.util.ArrayList', 'java.util.Collection'].includes(q)) {
    if (j.t !== 'arr') throw new ErroDeJson(MISMATCH, `Cannot deserialize value of type \`java.util.ArrayList<java.lang.Object>\` from ${descreverOrigem(j)}`);
    const el = t.args[0];
    return novaLista(ex, j.itens.map(x => (el ? deJson(ex, x, el) : natural(ex, x))));
  }
  if (c.biblioteca) throw new ErroDeJson('com.fasterxml.jackson.databind.exc.InvalidDefinitionException', `Cannot construct instance of \`${q}\``);
  if (j.t !== 'obj') {
    throw new ErroDeJson(MISMATCH, `Cannot deserialize value of type \`${nomeJava(c)}\` from ${descreverOrigem(j)}`);
  }
  const props = propriedades(c);
  for (const [k] of j.campos) {
    if (!props.some(p => p.nome === k)) {
      const conhecidas = props.map(p => `"${p.nome}"`).join(', ');
      throw new ErroDeJson('com.fasterxml.jackson.databind.exc.UnrecognizedPropertyException', `Unrecognized field "${k}" (class ${nomeJava(c)}), not marked as ignorable (${props.length} known properties: ${conhecidas}])`);
    }
  }
  const valores = props.map(p => {
    const achado = j.campos.find(([k]) => k === p.nome);
    return achado ? deJson(ex, achado[1], p.t) : padraoDe(p.t);
  });
  if (c.tipo === 'record') {
    /* Pelo construtor canônico: o compacto que valida roda, como no Jackson. */
    return ex.novo(c, null, valores, null, null);
  }
  const vazio = c.construtores.find(k => k.params.length === 0);
  if (!vazio && c.construtores.length) throw new ErroDeJson('com.fasterxml.jackson.databind.exc.InvalidDefinitionException', `Cannot construct instance of \`${nomeJava(c)}\` (no Creators, like default constructor, exist): cannot deserialize from Object value (no delegate- or property-based Creator)`);
  const o = ex.novo(c, null, [], null, null);
  props.forEach((p, i) => { o.campos.set(p.campo, valores[i]); });
  return o;
}

function padraoDe(t: Tipo): Valor {
  if (t.k !== 'prim') return null;
  if (t.nome === 'boolean') return false;
  if (t.nome === 'long') return 0n;
  return 0;
}

function nomeDoTipo(t: Tipo): string {
  if (t.k === 'prim') return t.nome;
  if (t.k === 'vetor') return `${nomeDoTipo(t.t)}[]`;
  if (t.k === 'classe') return t.c.qualificado;
  return 'java.lang.Object';
}

const descreverOrigem = (j: Json): string => ({
  obj: 'Object value (token `JsonToken.START_OBJECT`)', arr: 'Array value (token `JsonToken.START_ARRAY`)',
  txt: `String value (token \`JsonToken.VALUE_STRING\`)`, int: 'Integer value (token `JsonToken.VALUE_NUMBER_INT`)',
  long: 'Integer value (token `JsonToken.VALUE_NUMBER_INT`)', dbl: 'Floating-point value (token `JsonToken.VALUE_NUMBER_FLOAT`)',
  bool: `Boolean value (token \`JsonToken.${descreverToken(j)}\`)`, null: 'Null value', missing: 'No content',
}[j.t]);

function primitivo(ex: Executor, j: Json, p: string, caixa?: string): number | bigint | boolean {
  const alvo = caixa ?? p;
  const falha = (): never => {
    throw new ErroDeJson(MISMATCH, `Cannot deserialize value of type \`${alvo}\` from ${descreverOrigem(j)}`);
  };
  if (j.t === 'null') return p === 'boolean' ? false : p === 'long' ? 0n : 0;
  if (p === 'boolean') {
    if (j.t === 'bool') return j.v;
    if (j.t === 'txt' && (j.v === 'true' || j.v === 'false')) return j.v === 'true';
    if (j.t === 'int') return j.v !== 0;
    return falha();
  }
  let n: number | bigint;
  if (j.t === 'int' || j.t === 'long') n = j.v;
  else if (j.t === 'dbl') n = p === 'double' ? j.v : Math.trunc(j.v);
  else if (j.t === 'txt') {
    const s = j.v.trim();
    if (s === '') return p === 'long' ? 0n : 0;
    if (p === 'double' ? !/^[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?$/.test(s) : !/^[-+]?\d+$/.test(s)) {
      throw new ErroDeJson('com.fasterxml.jackson.databind.exc.InvalidFormatException', `Cannot deserialize value of type \`${alvo}\` from String "${j.v}": not a valid \`${alvo}\` value`);
    }
    n = p === 'double' ? Number(s) : BigInt(s);
  } else return falha();
  if (p === 'double') return Number(n);
  if (p === 'long') return typeof n === 'bigint' ? n : BigInt(Math.trunc(n));
  const b = typeof n === 'bigint' ? n : BigInt(Math.trunc(n));
  if (b < -2147483648n || b > 2147483647n) {
    throw new ErroDeJson('com.fasterxml.jackson.databind.exc.InputCoercionException', `Numeric value (${b}) out of range of int (-2147483648 - 2147483647)`);
  }
  void ex;
  return Number(b);
}

/** O que o Jackson monta quando ninguém diz o tipo: `LinkedHashMap`, `ArrayList`, `Integer`, `Double`. */
function natural(ex: Executor, j: Json): Valor {
  switch (j.t) {
    case 'obj': {
      const o = new Obj(ex.classe('java.util.LinkedHashMap'));
      const m = new Mapa(tabelaHash(ex, true));
      for (const [k, v] of j.campos) m.t.por(novoTexto(k), natural(ex, v));
      o.nativo = { mapa: m };
      return o;
    }
    case 'arr': return novaLista(ex, j.itens.map(x => natural(ex, x)));
    case 'txt': return novoTexto(j.v);
    case 'int': return encaixar('Integer', j.v);
    case 'long': return encaixar('Long', j.v);
    case 'dbl': return encaixar('Double', j.v);
    case 'bool': return encaixar('Boolean', j.v);
    default: return null;
  }
}

/* ── Os nativos do JsonNode e do ObjectMapper ────────────────────────── */

const reg = (chave: string, f: (ex: Executor, eu: Valor, args: Valor[]) => Valor) => { NATIVOS[chave] = f; };
const no = (v: Valor): Json => (v as Obj).nativo.json as Json;
const JN = 'com.fasterxml.jackson.databind.JsonNode';

export function lancarDoJson(ex: Executor, e: ErroDeJson): never {
  return ex.lancar(e.classe, e.message);
}

reg(`${JN}.get(String)`, (ex, eu, [k]) => {
  const j = no(eu);
  if (j.t !== 'obj') return null;
  const achado = j.campos.find(([n]) => n === texto(k as string));
  return achado ? noJava(ex, achado[1]) : null;
});
reg(`${JN}.get(int)`, (ex, eu, [i]) => {
  const j = no(eu);
  return j.t === 'arr' && (i as number) >= 0 && (i as number) < j.itens.length ? noJava(ex, j.itens[i as number]) : null;
});
reg(`${JN}.path(String)`, (ex, eu, [k]) => {
  const j = no(eu);
  const achado = j.t === 'obj' ? j.campos.find(([n]) => n === texto(k as string)) : undefined;
  return noJava(ex, achado ? achado[1] : { t: 'missing' });
});
reg(`${JN}.has(String)`, (_ex, eu, [k]) => { const j = no(eu); return j.t === 'obj' && j.campos.some(([n]) => n === texto(k as string)); });
reg(`${JN}.size()`, (_ex, eu) => { const j = no(eu); return j.t === 'obj' ? j.campos.length : j.t === 'arr' ? j.itens.length : 0; });
reg(`${JN}.isEmpty()`, (_ex, eu) => { const j = no(eu); return j.t === 'obj' ? j.campos.length === 0 : j.t === 'arr' ? j.itens.length === 0 : true; });
reg(`${JN}.isObject()`, (_ex, eu) => no(eu).t === 'obj');
reg(`${JN}.isArray()`, (_ex, eu) => no(eu).t === 'arr');
reg(`${JN}.isTextual()`, (_ex, eu) => no(eu).t === 'txt');
reg(`${JN}.isNumber()`, (_ex, eu) => ['int', 'long', 'dbl'].includes(no(eu).t));
reg(`${JN}.isInt()`, (_ex, eu) => no(eu).t === 'int');
reg(`${JN}.isIntegralNumber()`, (_ex, eu) => ['int', 'long'].includes(no(eu).t));
reg(`${JN}.isBoolean()`, (_ex, eu) => no(eu).t === 'bool');
reg(`${JN}.isNull()`, (_ex, eu) => no(eu).t === 'null');
reg(`${JN}.isMissingNode()`, (_ex, eu) => no(eu).t === 'missing');
const comoTexto = (j: Json): string => {
  switch (j.t) {
    case 'txt': return j.v;
    case 'int': case 'long': return String(j.v);
    case 'dbl': return doubleParaTexto(j.v);
    case 'bool': return String(j.v);
    case 'null': return 'null';
    default: return '';
  }
};
reg(`${JN}.asText()`, (_ex, eu) => novoTexto(comoTexto(no(eu))));
reg(`${JN}.asText(String)`, (_ex, eu, [d]) => { const j = no(eu); return j.t === 'missing' || j.t === 'null' ? d : novoTexto(comoTexto(j)); });
const comoInt = (j: Json, d: number): number => {
  if (j.t === 'int') return j.v;
  if (j.t === 'long') return Number(BigInt.asIntN(32, j.v));
  if (j.t === 'dbl') return Math.trunc(j.v) | 0;
  if (j.t === 'bool') return j.v ? 1 : 0;
  if (j.t === 'txt') {
    const m = /^\s*[-+]?\d+/.exec(j.v);
    if (!m || !/^\s*[-+]?\d+(\.\d*)?\s*$/.test(j.v)) return d;
    return Number(BigInt.asIntN(32, BigInt(m[0].trim())));
  }
  return d;
};
reg(`${JN}.asInt()`, (_ex, eu) => comoInt(no(eu), 0));
reg(`${JN}.asInt(int)`, (_ex, eu, [d]) => comoInt(no(eu), d as number));
reg(`${JN}.textValue()`, (_ex, eu) => { const j = no(eu); return j.t === 'txt' ? novoTexto(j.v) : null; });
reg(`${JN}.intValue()`, (_ex, eu) => { const j = no(eu); return j.t === 'int' ? j.v : j.t === 'long' ? Number(BigInt.asIntN(32, j.v)) : j.t === 'dbl' ? Math.trunc(j.v) | 0 : 0; });
reg(`${JN}.booleanValue()`, (_ex, eu) => { const j = no(eu); return j.t === 'bool' && j.v; });
reg(`${JN}.iterator()`, (ex, eu) => {
  const j = no(eu);
  const itens = j.t === 'arr' ? j.itens : j.t === 'obj' ? j.campos.map(([, v]) => v) : [];
  return iterador(ex, col(ex, novaLista(ex, itens.map(x => noJava(ex, x)), true)));
});
reg(`${JN}.toString()`, (_ex, eu) => novoTexto(escreverJson(no(eu))));
reg(`${JN}.equals(Object)`, (_ex, eu, [o]) => o instanceof Obj && !!o.nativo?.json && escreverJson(no(eu)) === escreverJson(o.nativo.json));
reg(`${JN}.hashCode()`, (_ex, eu) => {
  let h = 0;
  for (const ch of escreverJson(no(eu))) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return h;
});

const OM = 'com.fasterxml.jackson.databind.ObjectMapper';
reg(`${OM}.readTree(String)`, (ex, _eu, [s]) => {
  try { return noJava(ex, lerJsonDaArvore(texto(s as string))); } catch (e) { if (e instanceof ErroDeJson) lancarDoJson(ex, e); throw e; }
});
reg(`${OM}.readValue(String,Class)`, (ex, _eu, [s, c]) => {
  try {
    const classe = (c as Obj).nativo.classe as Classe;
    return deJson(ex, lerJson(texto(s as string)), { k: 'classe', c: classe, args: [] });
  } catch (e) { if (e instanceof ErroDeJson) lancarDoJson(ex, e); throw e; }
});
reg(`${OM}.writeValueAsString(Object)`, (ex, _eu, [v]) => {
  try { return novoTexto(escreverJson(paraJson(ex, v))); } catch (e) { if (e instanceof ErroDeJson) lancarDoJson(ex, e); throw e; }
});

/** O `readTree` do texto vazio devolve o nó que falta, e não erro: é o `readValue` que reclama. */
function lerJsonDaArvore(s: string): Json {
  if (!s.trim()) return { t: 'missing' };
  return lerJson(s);
}
