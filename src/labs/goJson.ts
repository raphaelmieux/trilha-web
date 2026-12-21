import { subjacente, ehInteiro, ehSemSinal, ehFlutuante, ehInterface, metodosDe, textoDoTipo, type Tipo } from './goTipos';
import { zero, bytesDe, textoDeBytes, nomeDoTipoRuntime, chaveDe, ajustarInteiro, type Valor, type Caixa, type Fatia, type Mapa, type Ptr, type Struct, type Celula } from './goValores';

/**
 * O `encoding/json` do simulador de Go, que no Go de verdade é feito com
 * reflexão: aqui ele anda pelo `Tipo` que o analisador deu a cada valor.
 *
 * As regras que erram calado se escritas do jeito óbvio são as do Go:
 *
 * - só campo exportado entra, com o nome da tag quando ela existe, e a tag
 *   `-` tira o campo; `omitempty` tira o zero, a fatia vazia e o mapa vazio;
 * - as chaves de um mapa saem em ordem, e o `<`, o `>` e o `&` saem como
 *   `\u003c`, `\u003e` e `\u0026`, a não ser que o `Encoder` desligue;
 * - número sai no formato mais curto, e com expoente só abaixo de 1e-6 ou a
 *   partir de 1e21 — `100000000`, e não `1e+08`;
 * - ler casa a chave sem diferença de maiúscula, ignora o campo que não
 *   existe (a não ser com `DisallowUnknownFields`), e continua depois de um
 *   erro de tipo, devolvendo o primeiro: o nome entra mesmo quando a idade
 *   veio como texto;
 * - o `Unmarshal` confere a sintaxe do documento inteiro antes de escrever
 *   qualquer coisa; o `Decoder` lê um valor e para, e o que vem depois é da
 *   próxima chamada.
 *
 * As mensagens são as do Go 1.24 e foram tiradas dele: `json: cannot
 * unmarshal string into Go struct field P.idade of type int`, `invalid
 * character 'n' looking for beginning of object key string`, `unexpected end
 * of JSON input` (o `Unmarshal`) e `unexpected EOF` (o `Decoder`).
 */

export type TipoDoErroJson =
  | 'UnsupportedTypeError' | 'UnsupportedValueError' | 'SyntaxError' | 'UnmarshalTypeError'
  | 'InvalidUnmarshalError' | 'campo' | 'EOF' | 'UnexpectedEOF';

export class ErroJson extends Error {
  constructor(public tipo: TipoDoErroJson, msg: string, public posicao = 0) { super(msg); }
}

const ANY: Tipo = { k: 'interface', metodos: new Map(), nome: 'any' };
const STRING: Tipo = { k: 'basico', nome: 'string' };
const FLOAT64: Tipo = { k: 'basico', nome: 'float64' };
const BOOL: Tipo = { k: 'basico', nome: 'bool' };
const MAPA_ANY: Tipo = { k: 'map', chave: STRING, val: ANY };
const FATIA_ANY: Tipo = { k: 'slice', el: ANY };

// ---------- codificar ----------

interface CampoJson { nome: string; caminho: number[]; tipo: Tipo; omitempty: boolean; comoTexto: boolean }

function lerTag(tag: string | undefined): { nome?: string; omitempty: boolean; comoTexto: boolean; fora: boolean } {
  const m = tag?.match(/(?:^|\s)json:"([^"]*)"/);
  if (!m) return { omitempty: false, comoTexto: false, fora: false };
  const [nome, ...opcoes] = m[1].split(',');
  if (nome === '-' && !opcoes.length) return { omitempty: false, comoTexto: false, fora: true };
  return { nome: nome || undefined, omitempty: opcoes.includes('omitempty'), comoTexto: opcoes.includes('string'), fora: false };
}

const exportado = (nome: string) => /^\p{Lu}/u.test(nome);

/** Os campos de um struct como o JSON os vê, com os dos structs embutidos promovidos. */
export function camposJson(t: Tipo, prof = 0): CampoJson[] {
  const s = subjacente(t);
  if (s.k !== 'struct' || prof > 8) return [];
  const r: CampoJson[] = [];
  s.campos.forEach((c, i) => {
    const tag = lerTag(c.tag);
    if (tag.fora) return;
    if (c.embutido && !tag.nome) {
      const alvo = c.tipo.k === 'ptr' ? c.tipo.el : c.tipo;
      if (subjacente(alvo).k === 'struct') {
        for (const f of camposJson(alvo, prof + 1)) {
          if (!r.some(x => x.nome === f.nome)) r.push({ ...f, caminho: [i, ...f.caminho] });
        }
        return;
      }
    }
    if (!exportado(c.nome)) return;
    const nome = tag.nome ?? c.nome;
    const ja = r.findIndex(x => x.nome === nome);
    const campo = { nome, caminho: [i], tipo: c.tipo, omitempty: tag.omitempty, comoTexto: tag.comoTexto };
    if (ja >= 0) r[ja] = campo; else r.push(campo);
  });
  return r;
}

function celulaDoCaminho(st: Struct, caminho: number[]): Celula | null {
  let atual: Struct = st;
  for (let i = 0; i < caminho.length - 1; i++) {
    const v = atual.c[caminho[i]].v;
    if (v === null) return null;
    atual = (v as Struct).k === 'struct' ? (v as Struct) : ((v as Ptr).c.v as Struct);
  }
  return atual.c[caminho[caminho.length - 1]];
}

export function aspasJson(s: string, escape: boolean): string {
  let r = '"';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (ch === '"') r += '\\"';
    else if (ch === '\\') r += '\\\\';
    else if (ch === '\n') r += '\\n';
    else if (ch === '\r') r += '\\r';
    else if (ch === '\t') r += '\\t';
    else if (ch === '\b') r += '\\b';
    else if (ch === '\f') r += '\\f';
    else if (c < 0x20) r += `\\u00${c.toString(16).padStart(2, '0')}`;
    else if (escape && (ch === '<' || ch === '>' || ch === '&')) r += `\\u00${c.toString(16)}`;
    else if (c === 0x2028 || c === 0x2029) r += `\\u${c.toString(16)}`;
    else r += ch;
  }
  return r + '"';
}

function digitosFixos(x: number): string {
  // o formato 'f' com a menor quantidade de dígitos que volta ao mesmo número
  const [mant, exp] = Math.abs(x).toExponential().split('e');
  const e = Number(exp);
  const digitos = mant.replace('.', '');
  let r: string;
  if (e >= digitos.length - 1) r = digitos + '0'.repeat(e - digitos.length + 1);
  else if (e >= 0) r = `${digitos.slice(0, e + 1)}.${digitos.slice(e + 1)}`;
  else r = `0.${'0'.repeat(-e - 1)}${digitos}`;
  return (x < 0 ? '-' : '') + r;
}

export function numeroJson(x: number, bits: 32 | 64): string {
  if (!Number.isFinite(x)) throw new ErroJson('UnsupportedValueError', `json: unsupported value: ${Number.isNaN(x) ? 'NaN' : x > 0 ? '+Inf' : '-Inf'}`);
  if (Object.is(x, -0)) return '-0';
  const a = Math.abs(x);
  const v = bits === 32 ? Math.fround(x) : x;
  const exp = a !== 0 && (a < 1e-6 || a >= 1e21);
  if (bits === 32) {
    // o mais curto que volta ao mesmo float32
    let p = 1;
    while (p < 17 && Math.fround(Number(v.toPrecision(p))) !== v) p++;
    const curto = Number(v.toPrecision(p));
    return exp ? curto.toExponential() : digitosFixos(curto);
  }
  return exp ? x.toExponential() : digitosFixos(x);
}

function base64(bytes: number[]): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function itens(f: Fatia | null): Valor[] {
  if (!f) return [];
  const r: Valor[] = [];
  for (let i = 0; i < f.len; i++) r.push(f.base[f.ini + i].v);
  return r;
}

function vazio(v: Valor, t: Tipo): boolean {
  const s = subjacente(t);
  if (v === null) return true;
  switch (s.k) {
    case 'basico': return v === false || v === 0 || v === '';
    case 'slice': return (v as Fatia).len === 0;
    case 'map': return (v as Mapa).m.size === 0;
    case 'array': return s.tam === 0;
    default: return false;
  }
}

/** Codifica um valor de tipo estático `t`, sem espaço nenhum: é o `json.Marshal`. */
export function codificarJson(v: Valor, t: Tipo, escape: boolean, prof = 0): string {
  if (prof > 1000) throw new ErroJson('UnsupportedValueError', 'json: unsupported value: encountered a cycle');
  if (ehInterface(t)) {
    if (v === null) return 'null';
    const c = v as Caixa;
    return codificarJson(c.v, c.t, escape, prof + 1);
  }
  if (t.k === 'nomeado' && t.pacote === 'time' && t.nome === 'Time') {
    return aspasJson(textoRfc3339((v as Struct).c[0].v as number), escape);
  }
  const s = subjacente(t);
  switch (s.k) {
    case 'basico':
      if (s.nome === 'bool') return v ? 'true' : 'false';
      if (s.nome === 'string') return aspasJson(v as string, escape);
      if (ehFlutuante(s)) return numeroJson(v as number, s.nome === 'float32' ? 32 : 64);
      if (ehInteiro(s)) return String(v);
      break;
    case 'ptr':
      if (v === null) return 'null';
      return codificarJson((v as Ptr).c.v, s.el, escape, prof + 1);
    case 'slice': {
      if (v === null) return 'null';
      const els = itens(v as Fatia);
      if (s.el.k === 'basico' && s.el.nome === 'uint8') return `"${base64(els as number[])}"`;
      return `[${els.map(e => codificarJson(e, s.el, escape, prof + 1)).join(',')}]`;
    }
    case 'array':
      return `[${(v as { c: Celula[] }).c.map(c => codificarJson(c.v, s.el, escape, prof + 1)).join(',')}]`;
    case 'map': {
      const chaveS = subjacente(s.chave);
      if (!(chaveS.k === 'basico' && (chaveS.nome === 'string' || ehInteiro(chaveS)))) {
        throw new ErroJson('UnsupportedTypeError', `json: unsupported type: ${nomeDoTipoRuntime(t)}`);
      }
      if (v === null) return 'null';
      const pares = [...(v as Mapa).m.values()].map(e => [String(e.chave), e.c.v] as const);
      pares.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
      return `{${pares.map(([k, val]) => `${aspasJson(k, escape)}:${codificarJson(val, s.val, escape, prof + 1)}`).join(',')}}`;
    }
    case 'struct': {
      const st = v as Struct;
      const partes: string[] = [];
      for (const c of camposJson(t)) {
        const cel = celulaDoCaminho(st, c.caminho);
        if (!cel) continue;
        if (c.omitempty && vazio(cel.v, c.tipo)) continue;
        let txt = codificarJson(cel.v, c.tipo, escape, prof + 1);
        if (c.comoTexto && subjacente(c.tipo).k === 'basico') txt = aspasJson(txt, escape);
        partes.push(`${aspasJson(c.nome, escape)}:${txt}`);
      }
      return `{${partes.join(',')}}`;
    }
    default:
      break;
  }
  throw new ErroJson('UnsupportedTypeError', `json: unsupported type: ${nomeDoTipoRuntime(t)}`);
}

/** A data como o `time.Time` a escreve no JSON: RFC 3339 no fuso de Brasília. */
export function textoRfc3339(ns: number): string {
  const d = new Date(Math.floor(ns / 1e6) - 3 * 3600 * 1000);
  const p = (n: number, w = 2) => String(n).padStart(w, '0');
  const frac = ns % 1e9;
  const f = frac ? `.${String(frac).padStart(9, '0').replace(/0+$/, '')}` : '';
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}${f}-03:00`;
}

/** O `json.Indent`: o vazio continua `[]` e `{}`, e cada linha nova começa pelo prefixo. */
export function recuarJson(s: string, prefixo: string, recuo: string): string {
  let r = '';
  let nivel = 0;
  let emTexto = false;
  let escapado = false;
  const nova = () => `\n${prefixo}${recuo.repeat(nivel)}`;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (emTexto) {
      r += c;
      if (escapado) escapado = false;
      else if (c === '\\') escapado = true;
      else if (c === '"') emTexto = false;
      continue;
    }
    if (c === '"') { emTexto = true; r += c; continue; }
    if (c === '{' || c === '[') {
      const fecha = c === '{' ? '}' : ']';
      if (s[i + 1] === fecha) { r += c + fecha; i++; continue; }
      nivel++;
      r += c + nova();
      continue;
    }
    if (c === '}' || c === ']') { nivel--; r += nova() + c; continue; }
    if (c === ',') { r += c + nova(); continue; }
    if (c === ':') { r += ': '; continue; }
    r += c;
  }
  return r;
}

// ---------- ler ----------

type No =
  | { k: 'obj'; pares: { chave: string; valor: No }[] }
  | { k: 'arr'; itens: No[] }
  | { k: 'str'; v: string }
  | { k: 'num'; txt: string }
  | { k: 'bool'; v: boolean }
  | { k: 'null' };

function aspasDoByte(c: number): string {
  if (c === 0x27) return "'\\''";
  if (c === 0x22) return '\'"\'';
  const ch = String.fromCharCode(c);
  if (ch === '\n') return "'\\n'";
  if (ch === '\r') return "'\\r'";
  if (ch === '\t') return "'\\t'";
  if (c === 0x5c) return "'\\\\'";
  if (c < 0x20 || c === 0x7f) return `'\\x${c.toString(16).padStart(2, '0')}'`;
  return `'${ch}'`;
}

class FimDaEntrada extends Error {}

/** O leitor do JSON, byte a byte, com as mensagens do scanner do Go. */
class Leitor {
  i = 0;
  constructor(public b: Uint8Array) {}

  erro(contexto: string): never {
    throw new ErroJson('SyntaxError', `invalid character ${aspasDoByte(this.b[this.i])} ${contexto}`, this.i + 1);
  }

  espaco() {
    while (this.i < this.b.length && (this.b[this.i] === 0x20 || this.b[this.i] === 0x0a || this.b[this.i] === 0x0d || this.b[this.i] === 0x09)) this.i++;
  }

  olhar(): number {
    if (this.i >= this.b.length) throw new FimDaEntrada();
    return this.b[this.i];
  }

  valor(contexto = 'looking for beginning of value'): No {
    this.espaco();
    const c = this.olhar();
    switch (c) {
      case 0x7b: return this.objeto();
      case 0x5b: return this.lista();
      case 0x22: return { k: 'str', v: this.texto() };
      case 0x74: this.literal('true'); return { k: 'bool', v: true };
      case 0x66: this.literal('false'); return { k: 'bool', v: false };
      case 0x6e: this.literal('null'); return { k: 'null' };
      default:
        if (c === 0x2d || (c >= 0x30 && c <= 0x39)) return { k: 'num', txt: this.numero() };
        this.erro(contexto);
    }
  }

  literal(palavra: string) {
    this.i++;
    for (let j = 1; j < palavra.length; j++) {
      const c = this.olhar();
      if (c !== palavra.charCodeAt(j)) this.erro(`in literal ${palavra} (expecting '${palavra[j]}')`);
      this.i++;
    }
  }

  numero(): string {
    const ini = this.i;
    const dig = (c: number) => c >= 0x30 && c <= 0x39;
    if (this.b[this.i] === 0x2d) {
      this.i++;
      if (!dig(this.olhar())) this.erro('in numeric literal');
    }
    if (this.b[this.i] === 0x30) this.i++;
    else while (this.i < this.b.length && dig(this.b[this.i])) this.i++;
    if (this.i < this.b.length && this.b[this.i] === 0x2e) {
      this.i++;
      if (!dig(this.olhar())) this.erro('after decimal point in numeric literal');
      while (this.i < this.b.length && dig(this.b[this.i])) this.i++;
    }
    if (this.i < this.b.length && (this.b[this.i] === 0x65 || this.b[this.i] === 0x45)) {
      this.i++;
      if (this.olhar() === 0x2b || this.b[this.i] === 0x2d) this.i++;
      if (!dig(this.olhar())) this.erro('in exponent of numeric literal');
      while (this.i < this.b.length && dig(this.b[this.i])) this.i++;
    }
    return textoDeBytes(this.b.subarray(ini, this.i));
  }

  texto(): string {
    this.i++;
    const partes: number[] = [];
    let r = '';
    const despejar = () => { if (partes.length) { r += textoDeBytes(partes); partes.length = 0; } };
    for (;;) {
      const c = this.olhar();
      if (c === 0x22) { this.i++; despejar(); return r; }
      if (c < 0x20) this.erro('in string literal');
      if (c === 0x5c) {
        this.i++;
        const e = this.olhar();
        const simples: Record<number, string> = { 0x22: '"', 0x5c: '\\', 0x2f: '/', 0x62: '\b', 0x66: '\f', 0x6e: '\n', 0x72: '\r', 0x74: '\t' };
        if (simples[e] !== undefined) { despejar(); r += simples[e]; this.i++; continue; }
        if (e !== 0x75) this.erro('in string escape code');
        this.i++;
        let hex = '';
        for (let j = 0; j < 4; j++) {
          const h = this.olhar();
          if (!/[0-9a-fA-F]/.test(String.fromCharCode(h))) this.erro('in \\u hexadecimal character escape');
          hex += String.fromCharCode(h);
          this.i++;
        }
        despejar();
        r += String.fromCharCode(parseInt(hex, 16));
        continue;
      }
      partes.push(c);
      this.i++;
    }
  }

  objeto(): No {
    this.i++;
    const pares: { chave: string; valor: No }[] = [];
    this.espaco();
    if (this.olhar() === 0x7d) { this.i++; return { k: 'obj', pares }; }
    for (;;) {
      this.espaco();
      if (this.olhar() !== 0x22) this.erro('looking for beginning of object key string');
      const chave = this.texto();
      this.espaco();
      if (this.olhar() !== 0x3a) this.erro('after object key');
      this.i++;
      const valor = this.valor();
      pares.push({ chave, valor });
      this.espaco();
      const c = this.olhar();
      if (c === 0x2c) { this.i++; continue; }
      if (c === 0x7d) { this.i++; return { k: 'obj', pares }; }
      this.erro('after object key:value pair');
    }
  }

  lista(): No {
    this.i++;
    const its: No[] = [];
    this.espaco();
    if (this.olhar() === 0x5d) { this.i++; return { k: 'arr', itens: its }; }
    for (;;) {
      its.push(this.valor());
      this.espaco();
      const c = this.olhar();
      if (c === 0x2c) { this.i++; continue; }
      if (c === 0x5d) { this.i++; return { k: 'arr', itens: its }; }
      this.erro('after array element');
    }
  }
}

/** O documento inteiro, como o `Unmarshal` lê: um valor e nada depois dele. */
export function lerDocumento(b: Uint8Array): No {
  const l = new Leitor(b);
  try {
    const v = l.valor();
    l.espaco();
    if (l.i < b.length) l.erro('after top-level value');
    return v;
  } catch (e) {
    if (e instanceof FimDaEntrada) throw new ErroJson('SyntaxError', 'unexpected end of JSON input', b.length);
    throw e;
  }
}

/** Um valor do fluxo, como o `Decoder` lê: devolve quantos bytes consumiu. */
export function lerDoFluxo(b: Uint8Array): { no: No; consumidos: number } {
  const l = new Leitor(b);
  l.espaco();
  if (l.i >= b.length) throw new ErroJson('EOF', 'EOF');
  try {
    const no = l.valor();
    return { no, consumidos: l.i };
  } catch (e) {
    if (e instanceof FimDaEntrada) throw new ErroJson('UnexpectedEOF', 'unexpected EOF');
    throw e;
  }
}

export function jsonValido(b: Uint8Array): boolean {
  try { lerDocumento(b); return true; } catch { return false; }
}

interface Contexto { struct: string | null; campos: string[]; estrito: boolean; primeiro: ErroJson | null }

function nomeDoValor(no: No): string {
  switch (no.k) {
    case 'obj': return 'object';
    case 'arr': return 'array';
    case 'str': return 'string';
    case 'num': return 'number';
    case 'bool': return 'bool';
    default: return 'null';
  }
}

function anotarErroDeTipo(ctx: Contexto, valor: string, t: Tipo) {
  if (ctx.primeiro) return;
  const alvo = ctx.struct !== null && ctx.campos.length
    ? `Go struct field ${ctx.struct}.${ctx.campos.join('.')}`
    : 'Go value';
  ctx.primeiro = new ErroJson('UnmarshalTypeError', `json: cannot unmarshal ${valor} into ${alvo} of type ${nomeDoTipoRuntime(t)}`);
}

function generico(no: No): Valor {
  switch (no.k) {
    case 'null': return null;
    case 'bool': return { k: 'caixa', t: BOOL, v: no.v };
    case 'str': return { k: 'caixa', t: STRING, v: no.v };
    case 'num': return { k: 'caixa', t: FLOAT64, v: Number(no.txt) };
    case 'arr': return { k: 'caixa', t: FATIA_ANY, v: fatiaDe(no.itens.map(generico)) };
    case 'obj': {
      const m: Mapa = { k: 'mapa', m: new Map() };
      for (const p of no.pares) m.m.set(chaveDe(p.chave), { chave: p.chave, c: { v: generico(p.valor) } });
      return { k: 'caixa', t: MAPA_ANY, v: m };
    }
  }
}

function fatiaDe(vs: Valor[]): Fatia {
  return { k: 'fatia', base: vs.map(v => ({ v })), ini: 0, len: vs.length, cap: vs.length };
}

const LIMITES: Record<string, [bigint, bigint]> = {
  int8: [-128n, 127n], int16: [-32768n, 32767n], int32: [-2147483648n, 2147483647n],
  uint8: [0n, 255n], uint16: [0n, 65535n], uint32: [0n, 4294967295n],
  int: [-(2n ** 63n), 2n ** 63n - 1n], int64: [-(2n ** 63n), 2n ** 63n - 1n],
  uint: [0n, 2n ** 64n - 1n], uint64: [0n, 2n ** 64n - 1n], uintptr: [0n, 2n ** 64n - 1n],
};

function numeroNoTipo(txt: string, t: Tipo): { ok: true; v: number } | { ok: false } {
  const s = subjacente(t);
  if (s.k !== 'basico') return { ok: false };
  if (ehFlutuante(s)) {
    const v = Number(txt);
    if (!Number.isFinite(v)) return { ok: false };
    if (s.nome === 'float32' && Math.abs(v) > 3.4028234663852886e38) return { ok: false };
    return { ok: true, v: s.nome === 'float32' ? Math.fround(v) : v };
  }
  if (!ehInteiro(s) || !/^-?\d+$/.test(txt)) return { ok: false };
  const big = BigInt(txt);
  const nome = s.apelido === 'byte' ? 'uint8' : s.apelido === 'rune' ? 'int32' : s.nome;
  const [min, max] = LIMITES[nome] ?? LIMITES.int;
  if (big < min || big > max) return { ok: false };
  if (ehSemSinal(s) && big < 0n) return { ok: false };
  return { ok: true, v: ajustarInteiro(Number(big), t) };
}

function decodificarEm(no: No, c: Celula, t: Tipo, ctx: Contexto): void {
  const s = subjacente(t);
  if (no.k === 'null') {
    if (s.k === 'interface' || s.k === 'ptr' || s.k === 'map' || s.k === 'slice') c.v = null;
    return;
  }
  if (s.k === 'ptr') {
    if (c.v === null) c.v = { k: 'ptr', c: { v: zero(s.el) } };
    decodificarEm(no, (c.v as Ptr).c, s.el, ctx);
    return;
  }
  if (s.k === 'interface') {
    if (s.metodos.size) { anotarErroDeTipo(ctx, nomeDoValor(no), t); return; }
    c.v = generico(no);
    return;
  }
  if (t.k === 'nomeado' && t.pacote === 'time' && t.nome === 'Time' && no.k === 'str') {
    const ms = Date.parse(no.v);
    if (!Number.isNaN(ms)) (c.v as Struct).c[0].v = ms * 1e6;
    return;
  }
  switch (no.k) {
    case 'obj': {
      if (s.k === 'map') {
        const ks = subjacente(s.chave);
        if (!(ks.k === 'basico' && (ks.nome === 'string' || ehInteiro(ks)))) { anotarErroDeTipo(ctx, 'object', t); return; }
        if (c.v === null) c.v = { k: 'mapa', m: new Map() };
        const m = c.v as Mapa;
        for (const p of no.pares) {
          let chave: Valor = p.chave;
          if (ks.nome !== 'string') {
            const n = numeroNoTipo(p.chave, s.chave);
            if (!n.ok) { anotarErroDeTipo(ctx, `number ${p.chave}`, s.chave); continue; }
            chave = n.v;
          }
          const cel: Celula = { v: zero(s.val) };
          decodificarEm(p.valor, cel, s.val, ctx);
          m.m.set(chaveDe(chave), { chave, c: cel });
        }
        return;
      }
      if (s.k !== 'struct') { anotarErroDeTipo(ctx, 'object', t); return; }
      const campos = camposJson(t);
      const st = c.v as Struct;
      for (const p of no.pares) {
        const f = campos.find(x => x.nome === p.chave) ?? campos.find(x => x.nome.toLowerCase() === p.chave.toLowerCase());
        if (!f) {
          if (ctx.estrito && !ctx.primeiro) ctx.primeiro = new ErroJson('campo', `json: unknown field ${JSON.stringify(p.chave)}`);
          continue;
        }
        let alvo: Struct = st;
        for (let i = 0; i < f.caminho.length - 1; i++) {
          const cel = alvo.c[f.caminho[i]];
          const campoT = (subjacente(alvo.t) as { campos: { tipo: Tipo }[] }).campos[f.caminho[i]].tipo;
          if (campoT.k === 'ptr' && cel.v === null) cel.v = { k: 'ptr', c: { v: zero(campoT.el) } };
          alvo = campoT.k === 'ptr' ? ((cel.v as Ptr).c.v as Struct) : (cel.v as Struct);
        }
        const antes = { struct: ctx.struct, n: ctx.campos.length };
        ctx.struct = t.k === 'nomeado' ? t.nome : textoDoTipo(t);
        ctx.campos.push(f.nome);
        const cel = alvo.c[f.caminho[f.caminho.length - 1]];
        if (f.comoTexto && p.valor.k === 'str' && subjacente(f.tipo).k === 'basico' && subjacente(f.tipo) !== STRING) {
          try { decodificarEm(lerDocumento(bytesDe(p.valor.v)), cel, f.tipo, ctx); } catch { anotarErroDeTipo(ctx, 'string', f.tipo); }
        } else decodificarEm(p.valor, cel, f.tipo, ctx);
        ctx.struct = antes.struct;
        ctx.campos.length = antes.n;
      }
      return;
    }
    case 'arr': {
      if (s.k === 'slice') {
        const els = no.itens.map(item => {
          const cel: Celula = { v: zero(s.el) };
          decodificarEm(item, cel, s.el, ctx);
          return cel.v;
        });
        c.v = fatiaDe(els);
        return;
      }
      if (s.k === 'array') {
        const arr = c.v as { c: Celula[] };
        arr.c.forEach((cel, i) => {
          if (i < no.itens.length) decodificarEm(no.itens[i], cel, s.el, ctx);
          else cel.v = zero(s.el);
        });
        return;
      }
      anotarErroDeTipo(ctx, 'array', t);
      return;
    }
    case 'str':
      if (s.k === 'basico' && s.nome === 'string') { c.v = no.v; return; }
      if (s.k === 'slice' && s.el.k === 'basico' && s.el.nome === 'uint8') {
        try {
          const bin = atob(no.v);
          c.v = fatiaDe(Array.from(bin, ch => ch.charCodeAt(0)));
        } catch { anotarErroDeTipo(ctx, 'string', t); }
        return;
      }
      anotarErroDeTipo(ctx, 'string', t);
      return;
    case 'num': {
      const n = numeroNoTipo(no.txt, t);
      if (!n.ok) { anotarErroDeTipo(ctx, s.k === 'basico' && (ehInteiro(s) || ehFlutuante(s)) ? `number ${no.txt}` : 'number', t); return; }
      c.v = n.v;
      return;
    }
    case 'bool':
      if (s.k === 'basico' && s.nome === 'bool') { c.v = no.v; return; }
      anotarErroDeTipo(ctx, 'bool', t);
      return;
  }
}

/** Confere o alvo do `Unmarshal` antes de qualquer coisa: precisa ser um ponteiro que não seja nil. */
export function conferirAlvo(alvo: Valor): ErroJson | null {
  const c = alvo as Caixa | null;
  if (c === null) return new ErroJson('InvalidUnmarshalError', 'json: Unmarshal(nil)');
  if (c.t.k !== 'ptr' && subjacente(c.t).k !== 'ptr') return new ErroJson('InvalidUnmarshalError', `json: Unmarshal(non-pointer ${nomeDoTipoRuntime(c.t)})`);
  if (c.v === null) return new ErroJson('InvalidUnmarshalError', `json: Unmarshal(nil ${nomeDoTipoRuntime(c.t)})`);
  return null;
}

/** Escreve o que o documento diz dentro do que o ponteiro aponta, e devolve o primeiro erro de tipo. */
export function decodificarNoAlvo(no: No, alvo: Valor, estrito: boolean): ErroJson | null {
  const c = alvo as Caixa;
  const t = subjacente(c.t) as { k: 'ptr'; el: Tipo };
  const ctx: Contexto = { struct: null, campos: [], estrito, primeiro: null };
  decodificarEm(no, (c.v as Ptr).c, t.el, ctx);
  return ctx.primeiro;
}

export { metodosDe };
