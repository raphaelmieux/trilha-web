/* eslint-disable @typescript-eslint/no-wrapper-object-types -- o objeto `String` é o texto feito em tempo de execução, e é a diferença que o `==` do Java enxerga */
import type { Classe, Tipo } from './javaTipos';

/**
 * Os valores do Java da plataforma, e o que o Java escreve deles.
 *
 * `int`, `short`, `byte`, `char`, `float` e `double` são números do
 * JavaScript, `long` é `bigint` — 64 bits, e não os 53 do número —, e
 * `boolean` é `boolean`. O texto tem duas formas, e é de propósito: o literal
 * é a string primitiva do JavaScript, e o texto feito em tempo de execução é
 * um objeto `String`. É o que faz `a == b` dar `false` com dois "Ana" — um
 * escrito no programa, outro lido do teclado —, que é a armadilha que a
 * lição de `equals` existe para mostrar.
 */

export class Obj {
  campos = new Map<object, Valor>();
  /** A instância de fora, da classe interna que não é estática. */
  fora: Obj | null = null;
  /** O estado do que a biblioteca implementa em TypeScript: a lista do `ArrayList`, o mapa do `HashMap`. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  nativo: any = null;
  /** Os locais de fora que a classe anônima leu, copiados quando ela nasceu. */
  captura: Map<number, Valor> | null = null;
  readonly id = proximaIdentidade();
  constructor(public classe: Classe) {}
}

export class Vetor {
  readonly id = proximaIdentidade();
  constructor(public t: Tipo, public v: Valor[]) {}
}

export type NomeDaCaixa = 'Integer' | 'Long' | 'Double' | 'Float' | 'Short' | 'Byte' | 'Character' | 'Boolean';

/** O primitivo dentro de um objeto: `Integer`, `Double`... */
export class Caixa {
  readonly id = proximaIdentidade();
  constructor(public tipo: NomeDaCaixa, public v: number | bigint | boolean) {}
}

/** A lambda e a referência a método: um objeto que implementa a interface funcional. */
export class Funcao {
  readonly id = proximaIdentidade();
  constructor(public alvo: Classe, public nomeDoMetodo: string, public chamar: (args: Valor[]) => Valor, public descricao: string) {}
}

export type Valor = number | bigint | boolean | string | String | null | Obj | Vetor | Caixa | Funcao;

let identidade = 0x1b6d3586;
function proximaIdentidade(): number {
  /* O `hashCode` de identidade: um número que parece o do Java e não se repete. */
  identidade = (Math.imul(identidade, 1103515245) + 12345) >>> 0;
  return identidade & 0x7fffffff;
}

export const ehTexto = (v: Valor): v is string | String => typeof v === 'string' || v instanceof String;
export const texto = (v: string | String): string => (typeof v === 'string' ? v : v.valueOf());
/** O texto feito em tempo de execução: outro objeto, mesmo com as mesmas letras. */
export const novoTexto = (s: string): String => new String(s);

/* ── Caixas: o cache de -128 a 127 ───────────────────────────────────── */

const cacheInt = new Map<number, Caixa>();
const cacheLong = new Map<bigint, Caixa>();
const cacheChar = new Map<number, Caixa>();
const cacheShort = new Map<number, Caixa>();
const cacheByte = new Map<number, Caixa>();
const VERDADE = new Caixa('Boolean', true);
const FALSO = new Caixa('Boolean', false);

/**
 * `Integer.valueOf`: de -128 a 127 o mesmo objeto, fora disso um novo. É por
 * isso que `Integer a = 127, b = 127; a == b` dá `true` e com 128 dá `false`.
 */
export function encaixar(tipo: NomeDaCaixa, v: number | bigint | boolean): Caixa {
  const doCache = <K>(m: Map<K, Caixa>, k: K, cabe: boolean) => {
    if (!cabe) return new Caixa(tipo, v);
    let c = m.get(k);
    if (!c) m.set(k, (c = new Caixa(tipo, v)));
    return c;
  };
  switch (tipo) {
    case 'Boolean': return v ? VERDADE : FALSO;
    case 'Integer': return doCache(cacheInt, v as number, (v as number) >= -128 && (v as number) <= 127);
    case 'Long': return doCache(cacheLong, v as bigint, (v as bigint) >= -128n && (v as bigint) <= 127n);
    case 'Character': return doCache(cacheChar, v as number, (v as number) <= 127);
    case 'Short': return doCache(cacheShort, v as number, (v as number) >= -128 && (v as number) <= 127);
    case 'Byte': return doCache(cacheByte, v as number, true);
    default: return new Caixa(tipo, v);
  }
}

/* ── Números escritos como o Java escreve ─────────────────────────────── */

/** Os algarismos mais curtos e o expoente: `0.1` é `["1", -1]`. */
function algarismos(d: number, float: boolean): { dig: string; exp: number } {
  let s: string;
  if (float) {
    s = d.toExponential(8);
    for (let p = 0; p <= 8; p++) {
      const t = d.toExponential(p);
      if (Math.fround(Number(t)) === d) { s = t; break; }
    }
  } else s = d.toExponential();
  const [m, e] = s.split('e');
  return { dig: m.replace('.', '').replace('-', ''), exp: Number(e) };
}

/**
 * O `Double.toString` do Java 19 em diante: os algarismos mais curtos que
 * voltam ao mesmo número, em notação decimal entre 0,001 e 10⁷ e científica
 * fora disso — e sempre com uma casa depois do ponto: `1.0`, `1.0E7`.
 */
export function doubleParaTexto(d: number, float = false): string {
  if (Number.isNaN(d)) return 'NaN';
  if (d === Infinity) return 'Infinity';
  if (d === -Infinity) return '-Infinity';
  if (d === 0) return Object.is(d, -0) ? '-0.0' : '0.0';
  const sinal = d < 0 ? '-' : '';
  const { dig, exp } = algarismos(Math.abs(d), float);
  const a = Math.abs(d);
  if (a >= 1e-3 && a < 1e7) {
    if (exp >= 0) {
      const inteiro = dig.slice(0, exp + 1).padEnd(exp + 1, '0');
      const frac = dig.slice(exp + 1) || '0';
      return `${sinal}${inteiro}.${frac}`;
    }
    return `${sinal}0.${'0'.repeat(-exp - 1)}${dig}`;
  }
  return `${sinal}${dig[0]}.${dig.slice(1) || '0'}E${exp}`;
}

/** O decimal exato dos algarismos mais curtos, para o arredondamento do `%f`. */
function decimalCurto(d: number): { inteiro: string; frac: string } {
  const { dig, exp } = algarismos(Math.abs(d), false);
  if (exp >= 0) return { inteiro: dig.slice(0, exp + 1).padEnd(exp + 1, '0'), frac: dig.slice(exp + 1) };
  return { inteiro: '0', frac: '0'.repeat(-exp - 1) + dig };
}

/** Arredonda metade para cima sobre os algarismos, como o `Formatter` faz: `2.675` com duas casas é `2,68`. */
function arredondar(inteiro: string, frac: string, casas: number): { inteiro: string; frac: string } {
  if (frac.length <= casas) return { inteiro, frac: frac.padEnd(casas, '0') };
  const sobe = frac.charCodeAt(casas) >= 53;
  let corpo = (inteiro + frac.slice(0, casas)).split('').map(Number);
  if (sobe) {
    let k = corpo.length - 1;
    while (k >= 0) {
      if (corpo[k] === 9) { corpo[k] = 0; k--; } else { corpo[k]++; break; }
    }
    if (k < 0) corpo = [1, ...corpo];
  }
  const s = corpo.join('');
  return { inteiro: s.slice(0, s.length - casas) || '0', frac: s.slice(s.length - casas) };
}

/** Os milhares separados por ponto, que é o do pt-BR. */
const agrupar = (inteiro: string) => inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export function fixo(d: number, casas: number, agrupado = false): string {
  if (Number.isNaN(d)) return 'NaN';
  if (!Number.isFinite(d)) return d > 0 ? 'Infinity' : '-Infinity';
  const neg = d < 0 || Object.is(d, -0);
  const { inteiro, frac } = decimalCurto(d);
  const r = arredondar(inteiro, frac, casas);
  const i = agrupado ? agrupar(r.inteiro) : r.inteiro;
  return `${neg ? '-' : ''}${i}${casas > 0 ? `,${r.frac}` : ''}`;
}

export class ErroDeFormato extends Error {
  constructor(public classe: string, mensagem: string) { super(mensagem); }
}

/**
 * O `String.format` do computador do clube, que é pt-BR: vírgula decimal e
 * ponto nos milhares. Quem formata é o `Locale` padrão, e o padrão do
 * computador é o português — é por isso que `printf("%.2f")` escreve `3,50`
 * e `println` escreve `3.5`.
 */
export function formatar(fmt: string, args: Valor[], comoTexto: (v: Valor) => string): string {
  let saida = '';
  let proximo = 0;
  const re = /%(\d+\$)?([-#+ 0,(]*)(\d+)?(\.\d+)?([a-zA-Z%])/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(fmt))) {
    saida += fmt.slice(ultimo, m.index);
    ultimo = re.lastIndex;
    const [, posicao, flags, largura, precisao, conv] = m;
    if (conv === 'n') { saida += '\n'; continue; }
    if (conv === '%') { saida += '%'; continue; }
    let idx = proximo;
    if (posicao) idx = Number(posicao.slice(0, -1)) - 1;
    else proximo++;
    if (idx >= args.length) throw new ErroDeFormato('java.util.MissingFormatArgumentException', `Format specifier '${m[0]}'`);
    const v = args[idx];
    const casas = precisao ? Number(precisao.slice(1)) : undefined;
    let r: string;
    const num = (x: Valor): number | bigint | null => {
      if (x instanceof Caixa) return typeof x.v === 'boolean' ? null : x.v;
      if (typeof x === 'number' || typeof x === 'bigint') return x;
      return null;
    };
    const inteiroDe = (x: Valor): bigint => {
      const n = num(x);
      if (n === null || (x instanceof Caixa && (x.tipo === 'Double' || x.tipo === 'Float'))) {
        throw new ErroDeFormato('java.util.IllegalFormatConversionException', `${conv} != ${nomeDaCaixaDe(x)}`);
      }
      return typeof n === 'bigint' ? n : BigInt(n);
    };
    const realDe = (x: Valor): number => {
      if (!(x instanceof Caixa) || !(x.tipo === 'Double' || x.tipo === 'Float')) {
        throw new ErroDeFormato('java.util.IllegalFormatConversionException', `${conv} != ${nomeDaCaixaDe(x)}`);
      }
      return x.v as number;
    };
    switch (conv) {
      case 'd': {
        if (v === null) { r = 'null'; break; }
        const n = inteiroDe(v);
        const neg = n < 0n;
        let s = (neg ? -n : n).toString();
        if (flags.includes(',')) s = agrupar(s);
        r = (neg ? '-' : flags.includes('+') ? '+' : '') + s;
        break;
      }
      case 'f': {
        if (v === null) { r = 'null'; break; }
        const d = realDe(v);
        r = fixo(d, casas ?? 6, flags.includes(','));
        if (flags.includes('+') && d >= 0) r = '+' + r;
        break;
      }
      case 'e': case 'E': {
        if (v === null) { r = 'null'; break; }
        const d = realDe(v);
        const c = casas ?? 6;
        const t = Math.abs(d).toExponential(c).replace('.', ',');
        const [mm, ee] = t.split('e');
        const exp = Number(ee);
        r = `${d < 0 ? '-' : ''}${mm}e${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(2, '0')}`;
        if (conv === 'E') r = r.toUpperCase();
        break;
      }
      case 's': case 'S':
        r = v === null ? 'null' : comoTexto(v);
        if (casas !== undefined) r = r.slice(0, casas);
        if (conv === 'S') r = r.toUpperCase();
        break;
      case 'c':
        r = v === null ? 'null' : v instanceof Caixa && v.tipo === 'Character' ? String.fromCharCode(v.v as number) : String.fromCharCode(Number(inteiroDe(v)));
        break;
      case 'b': case 'B':
        r = v === null ? 'false' : v instanceof Caixa && v.tipo === 'Boolean' ? String(v.v) : 'true';
        if (conv === 'B') r = r.toUpperCase();
        break;
      case 'x': case 'X': {
        const n = inteiroDe(v);
        const largo = v instanceof Caixa && v.tipo === 'Long';
        r = (n < 0n ? BigInt.asUintN(largo ? 64 : 32, n) : n).toString(16);
        if (conv === 'X') r = r.toUpperCase();
        break;
      }
      default:
        throw new ErroDeFormato('java.util.UnknownFormatConversionException', `Conversion = '${conv}'`);
    }
    if (largura && r.length < Number(largura)) {
      const w = Number(largura);
      if (flags.includes('-')) r = r.padEnd(w);
      else if (flags.includes('0') && /^[-+]?\d/.test(r)) {
        const s = /^[-+]/.test(r) ? r[0] : '';
        r = s + r.slice(s.length).padStart(w - s.length, '0');
      } else r = r.padStart(w);
    }
    saida += r;
  }
  return saida + fmt.slice(ultimo);
}

function nomeDaCaixaDe(v: Valor): string {
  if (v instanceof Caixa) return `java.lang.${v.tipo}`;
  if (ehTexto(v)) return 'java.lang.String';
  if (v instanceof Obj) return v.classe.qualificado;
  return 'java.lang.Object';
}

/* ── hashCode ─────────────────────────────────────────────────────────── */

export function hashDoTexto(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

export function hashDoDouble(d: number): number {
  const b = new DataView(new ArrayBuffer(8));
  b.setFloat64(0, Number.isNaN(d) ? NaN : d);
  return (b.getInt32(0) ^ b.getInt32(4)) | 0;
}

export function hashDoLong(l: bigint): number {
  const u = BigInt.asUintN(64, l);
  return Number(BigInt.asIntN(32, u ^ (u >> 32n)));
}

/* ── O HashMap de verdade, para a ordem de verdade ─────────────────────── */

export interface Entrada { k: Valor; v: Valor; h: number }

/**
 * A tabela do `HashMap` do Java: dezesseis baldes que dobram aos três
 * quartos, o `hash` espalhado (`h ^ h >>> 16`) e o balde pelo resto da
 * divisão. É ela que decide a ordem em que `println(mapa)` e o `for` escrevem
 * as chaves — que não é a de inserção, e é o que surpreende quem espera que
 * seja. O `LinkedHashMap` guarda a ordem de inserção por cima dela.
 */
export class TabelaHash {
  baldes: Entrada[][] = Array.from({ length: 16 }, () => []);
  tamanho = 0;
  ordem: Entrada[] | null;
  constructor(
    public hash: (k: Valor) => number,
    public iguais: (a: Valor, b: Valor) => boolean,
    ligada = false,
  ) {
    this.ordem = ligada ? [] : null;
  }

  private espalhar(k: Valor): number {
    if (k === null) return 0;
    const h = this.hash(k);
    return (h ^ (h >>> 16)) | 0;
  }

  achar(k: Valor): Entrada | undefined {
    const h = this.espalhar(k);
    const b = this.baldes[h & (this.baldes.length - 1)];
    return b.find(e => e.h === h && (e.k === k || (k !== null && e.k !== null && this.iguais(k, e.k))));
  }

  /**
   * `noComeco` é o que `merge` e `computeIfAbsent` fazem: põem a entrada nova
   * na frente do balde, e não no fim como o `put`. Duas chaves no mesmo balde
   * saem em ordens diferentes conforme o método que as pôs.
   */
  por(k: Valor, v: Valor, noComeco = false): Valor | undefined {
    const e = this.achar(k);
    if (e) {
      const antes = e.v;
      e.v = v;
      return antes;
    }
    const h = this.espalhar(k);
    const nova = { k, v, h };
    const balde = this.baldes[h & (this.baldes.length - 1)];
    if (noComeco) balde.unshift(nova);
    else balde.push(nova);
    this.ordem?.push(nova);
    this.tamanho++;
    if (this.tamanho > this.baldes.length * 0.75) this.crescer();
    return undefined;
  }

  tirar(k: Valor): Entrada | undefined {
    const e = this.achar(k);
    if (!e) return undefined;
    const b = this.baldes[e.h & (this.baldes.length - 1)];
    b.splice(b.indexOf(e), 1);
    if (this.ordem) this.ordem.splice(this.ordem.indexOf(e), 1);
    this.tamanho--;
    return e;
  }

  limpar() {
    this.baldes = this.baldes.map(() => []);
    if (this.ordem) this.ordem = [];
    this.tamanho = 0;
  }

  /** Dobrar divide cada balde em dois mantendo a ordem relativa, como o `resize` do Java. */
  private crescer() {
    const n = this.baldes.length;
    const novos: Entrada[][] = Array.from({ length: n * 2 }, () => []);
    for (let i = 0; i < n; i++) {
      for (const e of this.baldes[i]) novos[(e.h & n) === 0 ? i : i + n].push(e);
    }
    this.baldes = novos;
  }

  entradas(): Entrada[] {
    return this.ordem ? [...this.ordem] : this.baldes.flat();
  }
}

/** O `TreeMap`: as chaves em ordem, pela comparação que ele recebeu. */
export class TabelaOrdenada {
  lista: Entrada[] = [];
  constructor(public comparar: (a: Valor, b: Valor) => number) {}
  private onde(k: Valor): { i: number; achou: boolean } {
    let lo = 0;
    let hi = this.lista.length - 1;
    while (lo <= hi) {
      const m = (lo + hi) >> 1;
      const c = this.comparar(this.lista[m].k, k);
      if (c < 0) lo = m + 1;
      else if (c > 0) hi = m - 1;
      else return { i: m, achou: true };
    }
    return { i: lo, achou: false };
  }
  get tamanho() { return this.lista.length; }
  achar(k: Valor): Entrada | undefined {
    const r = this.onde(k);
    return r.achou ? this.lista[r.i] : undefined;
  }
  por(k: Valor, v: Valor): Valor | undefined {
    const r = this.onde(k);
    if (r.achou) {
      const antes = this.lista[r.i].v;
      this.lista[r.i].v = v;
      return antes;
    }
    this.lista.splice(r.i, 0, { k, v, h: 0 });
    return undefined;
  }
  tirar(k: Valor): Entrada | undefined {
    const r = this.onde(k);
    if (!r.achou) return undefined;
    return this.lista.splice(r.i, 1)[0];
  }
  limpar() { this.lista = []; }
  entradas(): Entrada[] { return [...this.lista]; }
}
