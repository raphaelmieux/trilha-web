/**
 * Os valores do executor de Rust da CC-SI004, e como o `{}` e o `{:?}` os
 * escrevem.
 *
 * Inteiro é `bigint` e decimal é `number`: é a diferença que o `{}` precisa
 * — `3.0_f64` escreve "3" e `{:?}` escreve "3.0", e um inteiro nunca tem
 * ponto. O texto emprestado (`&str`) é a string do JavaScript, que não muda;
 * o `String` é um objeto, porque `push_str` muda o mesmo valor que todas as
 * referências a ele enxergam. A letra (`char`) tem classe própria, senão o
 * `{:?}` não saberia se escreve `'a'` ou `"a"`.
 *
 * O `{:?}` de um decimal segue a regra do Rust: o menor número de algarismos
 * que volta ao mesmo valor, com notação científica abaixo de 1e-5 e acima de
 * 1e16. O `{}` nunca usa notação científica.
 */

export class Letra { constructor(public c: string) {} }

export type Valor =
  | bigint | number | boolean | string | Letra
  | { k: 'S'; s: string }
  | { k: 'V'; itens: Valor[] }
  | { k: 'A'; itens: Valor[] }
  | { k: 'Fat'; base: Valor[]; ini: number; fim: number }
  | { k: 'U'; itens: Valor[] }
  | { k: 'T'; adt: string; campos: Valor[]; nomes?: string[] }
  | { k: 'E'; adt: string; v: string; campos: Valor[]; nomes?: string[] }
  | { k: 'B'; v: Valor }
  | { k: 'R'; lugar: Lugar; mut: boolean }
  | { k: 'M'; ordenado: boolean; conjunto?: boolean; chaves: Valor[]; valores: Valor[] }
  | { k: 'I'; prox: () => Valor | undefined; fonte?: Valor; dica?: { inf: number; exato: boolean } }
  | { k: 'Rg'; a?: bigint; b?: bigint; inclusivo: boolean; tipo: string }
  | { k: 'F'; chamar: (args: Valor[]) => Valor; nome?: string; amb?: { celulas: Map<unknown, { v: unknown }> } }
  | { k: 'Fmt'; buf: string[]; alternado: boolean }
  | { k: 'Stdin' } | { k: 'Stdout' }
  | { k: 'Entrada'; mapa: { k: 'M' } & Extract<Valor, { k: 'M' }>; chave: Valor }
  | { k: 'Erro'; tipo: 'ParseInt' | 'ParseFloat' | 'Io'; tipoDoErro: string; msg?: string }
  | { k: '()' };

export const UNIDADE: Valor = { k: '()' };
/** O lugar de onde o valor saiu por movimento: lido de novo, é erro do simulador, e não do programa. */
export const MOVIDO = Symbol('movido');

export interface Lugar { ler(): Valor; escrever(v: Valor): void; desc?: string }

export const lugarDe = (c: { [k: string]: unknown } | unknown[], k: string | number): Lugar => ({
  ler: () => (c as Record<string | number, Valor>)[k],
  escrever: v => { (c as Record<string | number, Valor>)[k] = v; },
});

export function ehObj(v: Valor): v is Extract<Valor, { k: string }> {
  return typeof v === 'object' && v !== null && !(v instanceof Letra) && 'k' in v;
}

/** Atravessa as referências e as caixas até o valor de verdade. */
export function abrir(v: Valor): Valor {
  for (let i = 0; i < 64; i++) {
    if (ehObj(v) && v.k === 'R') { v = v.lugar.ler(); continue; }
    return v;
  }
  return v;
}
export function abrirTudo(v: Valor): Valor {
  for (let i = 0; i < 64; i++) {
    if (ehObj(v) && v.k === 'R') { v = v.lugar.ler(); continue; }
    if (ehObj(v) && v.k === 'B') { v = v.v; continue; }
    return v;
  }
  return v;
}

export function texto(v: Valor): string {
  v = abrirTudo(v);
  if (typeof v === 'string') return v;
  if (ehObj(v) && v.k === 'S') return v.s;
  if (v instanceof Letra) return v.c;
  throw new Error(`esperava texto, veio ${JSON.stringify(v)}`);
}

/** Os itens de um Vec, de um arranjo ou de uma fatia, como lista. */
export function itensDe(v: Valor): { lista: Valor[]; ini: number; fim: number } {
  v = abrirTudo(v);
  if (ehObj(v) && (v.k === 'V' || v.k === 'A')) return { lista: v.itens, ini: 0, fim: v.itens.length };
  if (ehObj(v) && v.k === 'Fat') return { lista: v.base, ini: v.ini, fim: v.fim };
  throw new Error(`esperava lista, veio ${JSON.stringify(v)}`);
}

// ---------------- números ----------------

/** O decimal como o `{}` do Rust escreve: sem notação científica, com o menor número de algarismos que volta ao mesmo valor. */
export function decimalDisplay(x: number): string {
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  if (Object.is(x, -0)) return '-0';
  const s = x.toString();
  if (!/e/.test(s)) return s;
  return expandir(s);
}

function expandir(s: string): string {
  const m = s.match(/^(-?)(\d)(?:\.(\d+))?e([+-]\d+)$/);
  if (!m) return s;
  const [, sinal, a, b = '', e] = m;
  const exp = Number(e);
  const digitos = a + b;
  if (exp >= 0) {
    const inteiro = digitos.length <= exp + 1 ? digitos + '0'.repeat(exp + 1 - digitos.length) : digitos.slice(0, exp + 1) + '.' + digitos.slice(exp + 1);
    return sinal + inteiro;
  }
  return sinal + '0.' + '0'.repeat(-exp - 1) + digitos;
}

/** O `{:?}` de um decimal: ".0" no número inteiro, e notação científica fora de 1e-5..1e16. */
export function decimalDebug(x: number): string {
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return 'inf';
  if (x === -Infinity) return '-inf';
  if (x === 0) return Object.is(x, -0) ? '-0.0' : '0.0';
  const a = Math.abs(x);
  if (a < 1e-5 || a >= 1e16) {
    const s = x.toExponential();
    const m = s.match(/^(-?[\d.]+)e([+-]\d+)$/)!;
    const exp = Number(m[2]);
    return `${m[1]}e${exp}`;
  }
  const s = decimalDisplay(x);
  return s.includes('.') ? s : s + '.0';
}

export function decimalComPrecisao(x: number, p: number): string {
  if (Number.isNaN(x)) return 'NaN';
  if (!Number.isFinite(x)) return x > 0 ? 'inf' : '-inf';
  // toFixed arredonda o valor binário, como o Rust
  if (Math.abs(x) < 1e21) return x.toFixed(p);
  return decimalDisplay(x) + (p ? '.' + '0'.repeat(p) : '');
}

// ---------------- formatação ----------------

export interface Especificacao {
  debug: boolean;
  alternado: boolean;
  largura?: number;
  precisao?: number;
  alinha?: '<' | '>' | '^';
  preenche?: string;
  sinal?: boolean;
  zeros?: boolean;
  hex?: 'x' | 'X';
}

/** Quem sabe escrever um tipo do programa (o `fmt` do `impl Display`). */
export type Escritor = (v: Valor, traco: 'Display' | 'Debug', alternado: boolean) => string | undefined;

export function formatar(v: Valor, esp: Especificacao, escritor: Escritor): string {
  let s: string;
  const bruto = abrir(v);
  if (esp.hex && typeof abrirTudo(bruto) === 'bigint') {
    let n = abrirTudo(bruto) as bigint;
    s = (n < 0n ? (n = -n, '-') : '') + n.toString(16);
    if (esp.hex === 'X') s = s.toUpperCase();
    if (esp.alternado) s = '0x' + s;
  } else if (esp.precisao !== undefined && typeof abrirTudo(bruto) === 'number') {
    s = decimalComPrecisao(abrirTudo(bruto) as number, esp.precisao);
  } else if (esp.precisao !== undefined && !esp.debug && (typeof abrirTudo(bruto) === 'string' || (ehObj(abrirTudo(bruto)) && (abrirTudo(bruto) as { k: string }).k === 'S'))) {
    s = Array.from(texto(bruto)).slice(0, esp.precisao).join('');
  } else {
    s = esp.debug ? debug(bruto, esp.alternado, escritor, esp.precisao) : display(bruto, escritor);
  }
  if (esp.sinal && !s.startsWith('-') && (typeof abrirTudo(bruto) === 'bigint' || typeof abrirTudo(bruto) === 'number')) s = '+' + s;
  if (esp.largura !== undefined) {
    const n = Array.from(s).length;
    if (n < esp.largura) {
      const falta = esp.largura - n;
      if (esp.zeros && !esp.alinha && (typeof abrirTudo(bruto) === 'bigint' || typeof abrirTudo(bruto) === 'number')) {
        const sinal = /^[+-]/.test(s) ? s[0] : '';
        const corpo = sinal ? s.slice(1) : s;
        const pref = esp.hex && esp.alternado ? corpo.slice(0, 2) : '';
        s = sinal + pref + '0'.repeat(falta) + corpo.slice(pref.length);
      } else {
        const c = esp.preenche ?? ' ';
        const numerico = typeof abrirTudo(bruto) === 'bigint' || typeof abrirTudo(bruto) === 'number';
        const al = esp.alinha ?? (numerico ? '>' : '<');
        if (al === '<') s = s + c.repeat(falta);
        else if (al === '>') s = c.repeat(falta) + s;
        else s = c.repeat(Math.floor(falta / 2)) + s + c.repeat(Math.ceil(falta / 2));
      }
    }
  }
  return s;
}

export function display(v: Valor, escritor: Escritor): string {
  v = abrir(v);
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'number') return decimalDisplay(v);
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return v;
  if (v instanceof Letra) return v.c;
  switch (v.k) {
    case 'S': return v.s;
    case 'B': return display(v.v, escritor);
    case 'Erro': return textoDoErro(v);
    default: {
      const s = escritor(v, 'Display', false);
      if (s !== undefined) return s;
      return debug(v, false, escritor);
    }
  }
}

export function textoDoErro(v: Extract<Valor, { k: 'Erro' }>): string {
  if (v.tipo === 'Io') return v.msg ?? 'erro';
  return ({
    Empty: 'cannot parse integer from empty string',
    InvalidDigit: 'invalid digit found in string',
    PosOverflow: 'number too large to fit in target type',
    NegOverflow: 'number too small to fit in target type',
    Float: 'invalid float literal',
    FloatVazio: 'cannot parse float from empty string',
  } as Record<string, string>)[v.tipoDoErro] ?? v.tipoDoErro;
}

const escaparTexto = (s: string) => {
  let o = '';
  for (const c of s) {
    if (c === '"') o += '\\"';
    else if (c === '\\') o += '\\\\';
    else if (c === '\n') o += '\\n';
    else if (c === '\t') o += '\\t';
    else if (c === '\r') o += '\\r';
    else if (c === '\0') o += '\\0';
    else o += c;
  }
  return o;
};
const escaparLetra = (c: string) => (c === "'" ? "\\'" : c === '\\' ? '\\\\' : c === '\n' ? '\\n' : c === '\t' ? '\\t' : c === '\r' ? '\\r' : c === '\0' ? '\\0' : c);

/**
 * O `{:?}` de um Duration: a maior unidade em que a parte inteira não é
 * zero, e a fração sem zeros à direita — "764.123µs", "2.5s", "40ns". Com
 * precisão (`{:.2?}`), a fração é arredondada para aquelas casas.
 */
export function debugDaDuracao(ns: bigint, prec?: number): string {
  const [inteiro, resto, casas, unidade] =
    ns >= 1_000_000_000n ? [ns / 1_000_000_000n, ns % 1_000_000_000n, 9, 's']
    : ns >= 1_000_000n ? [ns / 1_000_000n, ns % 1_000_000n, 6, 'ms']
    : ns >= 1000n ? [ns / 1000n, ns % 1000n, 3, 'µs']
    : [ns, 0n, 0, 'ns'];
  let i = inteiro as bigint;
  let frac = (resto as bigint).toString().padStart(casas as number, '0');
  if (prec !== undefined) {
    if (prec < (casas as number)) {
      const base = 10n ** BigInt((casas as number) - prec);
      let r = resto as bigint;
      const sobra = r % base;
      r = r / base;
      if (sobra * 2n >= base) r += 1n;
      if (r >= 10n ** BigInt(prec)) { r -= 10n ** BigInt(prec); i += 1n; }
      frac = prec ? r.toString().padStart(prec, '0') : '';
    } else frac = frac.padEnd(prec, '0');
    return `${i}${frac ? '.' + frac : ''}${unidade}`;
  }
  frac = frac.replace(/0+$/, '');
  return `${i}${frac ? '.' + frac : ''}${unidade}`;
}

export function debug(v: Valor, alt: boolean, escritor: Escritor, prec?: number, nivel = 0): string {
  v = abrir(v);
  const ind = (n: number) => '    '.repeat(n);
  const d = (x: Valor) => debug(x, alt, escritor, prec, nivel + 1);
  if (typeof v === 'bigint') return v.toString();
  if (typeof v === 'number') return prec !== undefined ? decimalComPrecisao(v, prec) : decimalDebug(v);
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'string') return `"${escaparTexto(v)}"`;
  if (v instanceof Letra) return `'${escaparLetra(v.c)}'`;
  const lista = (abre: string, fecha: string, itens: string[]) => {
    if (!itens.length) return abre + fecha;
    if (!alt) return `${abre}${itens.join(', ')}${fecha}`;
    return `${abre}\n${itens.map(x => ind(nivel + 1) + x + ',').join('\n')}\n${ind(nivel)}${fecha}`;
  };
  switch (v.k) {
    case 'S': return `"${escaparTexto(v.s)}"`;
    case 'V': case 'A': return lista('[', ']', v.itens.map(d));
    case 'Fat': return lista('[', ']', v.base.slice(v.ini, v.fim).map(d));
    case 'U': {
      if (!v.itens.length) return '()';
      if (!alt) return v.itens.length === 1 ? `(${d(v.itens[0])},)` : `(${v.itens.map(d).join(', ')})`;
      return lista('(', ')', v.itens.map(d));
    }
    case 'B': return debug(v.v, alt, escritor, prec, nivel);
    case '()': return '()';
    case 'M': {
      if (v.conjunto) return lista('{', '}', v.chaves.map(d));
      if (!v.chaves.length) return '{}';
      const pares = v.chaves.map((c, i) => `${d(c)}: ${d(v.valores[i])}`);
      return lista('{', '}', pares);
    }
    case 'Rg': return `${v.a ?? ''}${v.inclusivo ? '..=' : '..'}${v.b ?? ''}`;
    case 'Erro': {
      if (v.tipo === 'Io') return `Os { code: ${v.tipoDoErro === 'NotFound' ? 2 : 13}, kind: ${v.tipoDoErro}, message: "${(v.msg ?? '').replace(/ \(os error \d+\)$/, '')}" }`;
      const kind = v.tipoDoErro === 'Float' || v.tipoDoErro === 'FloatVazio' ? (v.tipoDoErro === 'FloatVazio' ? 'Empty' : 'Invalid') : v.tipoDoErro;
      if (v.tipo === 'ParseFloat') return alt ? `ParseFloatError {\n${ind(nivel + 1)}kind: ${kind},\n${ind(nivel)}}` : `ParseFloatError { kind: ${kind} }`;
      return alt ? `ParseIntError {\n${ind(nivel + 1)}kind: ${kind},\n${ind(nivel)}}` : `ParseIntError { kind: ${kind} }`;
    }
    case 'T': case 'E': {
      if (v.k === 'T' && v.adt === 'Duration') return debugDaDuracao(v.campos[0] as bigint, prec);
      const proprio = escritor(v, 'Debug', alt);
      if (proprio !== undefined) return proprio;
      const nome = v.k === 'T' ? v.adt : v.v;
      if (!v.campos.length) return nome;
      if (v.nomes) {
        if (!alt) return `${nome} { ${v.campos.map((c, i) => `${v.nomes![i]}: ${d(c)}`).join(', ')} }`;
        return `${nome} {\n${v.campos.map((c, i) => `${ind(nivel + 1)}${v.nomes![i]}: ${d(c)},`).join('\n')}\n${ind(nivel)}}`;
      }
      if (!alt) return `${nome}(${v.campos.map(d).join(', ')})`;
      return `${nome}(\n${v.campos.map(c => `${ind(nivel + 1)}${d(c)},`).join('\n')}\n${ind(nivel)})`;
    }
    default: return `{${v.k}}`;
  }
}

/** Igualdade estrutural (o `==` derivado e o do std). */
export function igual(a: Valor, b: Valor): boolean {
  a = abrirTudo(a); b = abrirTudo(b);
  if (typeof a === 'bigint' || typeof a === 'number' || typeof a === 'boolean') return a === b;
  if (typeof a === 'string' || (ehObj(a) && a.k === 'S')) {
    if (typeof b === 'string' || (ehObj(b) && b.k === 'S')) return texto(a) === texto(b);
    return false;
  }
  if (a instanceof Letra) return b instanceof Letra && a.c === b.c;
  if (!ehObj(b)) return false;
  if ((a.k === 'V' || a.k === 'A' || a.k === 'Fat') && (b.k === 'V' || b.k === 'A' || b.k === 'Fat')) {
    const x = itensDe(a), y = itensDe(b);
    if (x.fim - x.ini !== y.fim - y.ini) return false;
    for (let i = 0; i < x.fim - x.ini; i++) if (!igual(x.lista[x.ini + i], y.lista[y.ini + i])) return false;
    return true;
  }
  if (a.k === 'U' && b.k === 'U') return a.itens.length === b.itens.length && a.itens.every((x, i) => igual(x, b.itens[i]));
  if (a.k === 'T' && b.k === 'T') return a.adt === b.adt && a.campos.every((x, i) => igual(x, b.campos[i]));
  if (a.k === 'E' && b.k === 'E') return a.adt === b.adt && a.v === b.v && a.campos.every((x, i) => igual(x, b.campos[i]));
  if (a.k === '()' && b.k === '()') return true;
  if (a.k === 'M' && b.k === 'M') return a.chaves.length === b.chaves.length && a.chaves.every((c, i) => { const j = b.chaves.findIndex(x => igual(x, c)); return j >= 0 && igual(a.valores[i], b.valores[j]); });
  if (a.k === 'Erro' && b.k === 'Erro') return a.tipoDoErro === b.tipoDoErro;
  return a === b;
}

/** Ordem (o `<` e o `cmp` derivados): -1, 0 ou 1. */
export function comparar(a: Valor, b: Valor, ordemDasVariantes?: (adt: string, v: string) => number): number {
  a = abrirTudo(a); b = abrirTudo(b);
  if (typeof a === 'bigint' && typeof b === 'bigint') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'number' && typeof b === 'number') return a < b ? -1 : a > b ? 1 : 0;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  if ((typeof a === 'string' || (ehObj(a) && a.k === 'S')) && (typeof b === 'string' || (ehObj(b) && b.k === 'S'))) {
    const x = Array.from(texto(a)).map(c => c.codePointAt(0)!), y = Array.from(texto(b)).map(c => c.codePointAt(0)!);
    for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    return x.length - y.length < 0 ? -1 : x.length > y.length ? 1 : 0;
  }
  if (a instanceof Letra && b instanceof Letra) return a.c.codePointAt(0)! - b.c.codePointAt(0)! < 0 ? -1 : a.c === b.c ? 0 : 1;
  if (ehObj(a) && ehObj(b)) {
    if ((a.k === 'V' || a.k === 'A' || a.k === 'Fat') && (b.k === 'V' || b.k === 'A' || b.k === 'Fat')) {
      const x = itensDe(a), y = itensDe(b);
      const n = Math.min(x.fim - x.ini, y.fim - y.ini);
      for (let i = 0; i < n; i++) { const c = comparar(x.lista[x.ini + i], y.lista[y.ini + i], ordemDasVariantes); if (c) return c; }
      return Math.sign((x.fim - x.ini) - (y.fim - y.ini));
    }
    // std::cmp::Reverse inverte a ordem de quem está dentro
    if (a.k === 'T' && b.k === 'T' && a.adt === 'Reverse' && b.adt === 'Reverse') return -comparar(a.campos[0], b.campos[0], ordemDasVariantes);
    if ((a.k === 'U' && b.k === 'U') || (a.k === 'T' && b.k === 'T')) {
      const xa = a.k === 'U' ? a.itens : (a as { campos: Valor[] }).campos, xb = b.k === 'U' ? b.itens : (b as { campos: Valor[] }).campos;
      for (let i = 0; i < Math.min(xa.length, xb.length); i++) { const c = comparar(xa[i], xb[i], ordemDasVariantes); if (c) return c; }
      return 0;
    }
    if (a.k === 'E' && b.k === 'E') {
      const oa = ordemDasVariantes?.(a.adt, a.v) ?? 0, ob = ordemDasVariantes?.(b.adt, b.v) ?? 0;
      if (oa !== ob) return oa < ob ? -1 : 1;
      for (let i = 0; i < a.campos.length; i++) { const c = comparar(a.campos[i], b.campos[i], ordemDasVariantes); if (c) return c; }
      return 0;
    }
  }
  return 0;
}

/** O valor copiado para ser outro: `Copy` em tupla e estrutura, `clone` em tudo. */
export function clonar(v: Valor): Valor {
  if (!ehObj(v)) return v;
  switch (v.k) {
    case 'S': return { k: 'S', s: v.s };
    case 'V': return { k: 'V', itens: v.itens.map(clonar) };
    case 'A': return { k: 'A', itens: v.itens.map(clonar) };
    case 'Fat': return { k: 'V', itens: v.base.slice(v.ini, v.fim).map(clonar) };
    case 'U': return { k: 'U', itens: v.itens.map(clonar) };
    case 'T': return { ...v, campos: v.campos.map(clonar) };
    case 'E': return { ...v, campos: v.campos.map(clonar) };
    case 'B': return { k: 'B', v: clonar(v.v) };
    case 'M': return { ...v, chaves: v.chaves.map(clonar), valores: v.valores.map(clonar) };
    default: return v;
  }
}
