/**
 * Os valores do C# da plataforma em tempo de execução, e como o .NET os
 * escreve num computador em português.
 *
 * O .NET formata pela cultura do computador, e a do computador do clube é
 * pt-BR: `Console.WriteLine(3.5)` escreve `3,5`, dinheiro sai `R$ 10,50`, e
 * `double.Parse("3.5")` devolve **35**, porque o ponto é separador de milhar.
 * É a armadilha que todo programa brasileiro encontra uma vez, e ela acontece
 * aqui de verdade.
 *
 * As regras de número foram medidas contra o `dotnet` 8, e não escritas de
 * cabeça: o `double` usa notação científica a partir do expoente 17 (o
 * `float` a partir do 9) e abaixo de -4; o empate exato no `F2` arredonda
 * para o par (`0,125` vira `0,12`); o `decimal` guarda a escala (`10.50m`
 * escreve `10,50`).
 */

export class Car {
  constructor(public cod: number) {}
  toString(): string { return String.fromCharCode(this.cod); }
}

/** O `decimal`: inteiro grande com escala. `10.50m` é 1050 com escala 2. */
export class Dec {
  constructor(public coef: bigint, public escala: number) {}

  static de(v: number | string): Dec {
    if (typeof v === 'string') {
      const neg = v.startsWith('-');
      const s = neg ? v.slice(1) : v;
      const [i, f = ''] = s.split('.');
      const c = BigInt((i || '0') + f);
      return new Dec(neg ? -c : c, f.length);
    }
    if (Number.isInteger(v)) return new Dec(BigInt(v), 0);
    /* O `double` vira `decimal` com até 15 algarismos significativos, como no .NET. */
    const t = Number(v.toPrecision(15)).toString();
    if (t.includes('e')) return Dec.de(Number(t).toFixed(20).replace(/0+$/, '').replace(/\.$/, ''));
    return Dec.de(t);
  }

  get numero(): number { return Number(this.coef) / 10 ** this.escala; }

  normalizado(escala: number): bigint {
    return escala >= this.escala ? this.coef * 10n ** BigInt(escala - this.escala) : this.coef / 10n ** BigInt(this.escala - escala);
  }

  mais(o: Dec): Dec { const e = Math.max(this.escala, o.escala); return new Dec(this.normalizado(e) + o.normalizado(e), e); }
  menos(o: Dec): Dec { const e = Math.max(this.escala, o.escala); return new Dec(this.normalizado(e) - o.normalizado(e), e); }
  vezes(o: Dec): Dec { return Dec.reduzir(new Dec(this.coef * o.coef, this.escala + o.escala), 28); }

  dividido(o: Dec): Dec {
    if (o.coef === 0n) throw new Error('DivideByZero');
    /* O .NET calcula até 28 algarismos e tira os zeros que sobram — mas não
       abaixo da escala do dividendo: `10.50m / 3` dá `3,50`. */
    const precisao = 28;
    let escala = 0;
    let num = this.coef * 10n ** BigInt(Math.max(0, o.escala - this.escala));
    const den = o.coef * 10n ** BigInt(Math.max(0, this.escala - o.escala));
    let q = num / den;
    let r = num % den;
    while (r !== 0n && digitos(q) < precisao) {
      num = r * 10n;
      q = q * 10n + num / den;
      r = num % den;
      escala++;
    }
    if (r !== 0n) {
      /* Arredonda o último algarismo para o par. */
      const dobro = (r < 0n ? -r : r) * 2n;
      const d = den < 0n ? -den : den;
      if (dobro > d || (dobro === d && q % 2n !== 0n)) q += q < 0n || (num < 0n) !== (den < 0n) ? -1n : 1n;
    }
    /* A escala preferida é a do dividendo menos a do divisor: o resultado
       exato completa com zeros até ela, e nunca passa de 28 algarismos. */
    let res = new Dec(q, escala);
    const preferida = Math.max(0, this.escala - o.escala);
    while (res.escala > preferida && res.coef % 10n === 0n) res = new Dec(res.coef / 10n, res.escala - 1);
    if (res.escala < preferida && r === 0n) res = new Dec(res.coef * 10n ** BigInt(preferida - res.escala), preferida);
    return res;
  }

  resto(o: Dec): Dec {
    const e = Math.max(this.escala, o.escala);
    return new Dec(this.normalizado(e) % o.normalizado(e), e);
  }

  negativo(): Dec { return new Dec(-this.coef, this.escala); }

  comparar(o: Dec): number {
    const e = Math.max(this.escala, o.escala);
    const a = this.normalizado(e);
    const b = o.normalizado(e);
    return a < b ? -1 : a > b ? 1 : 0;
  }

  static reduzir(d: Dec, max: number): Dec {
    let r = d;
    while (r.escala > max) r = new Dec(arredondarDivisao(r.coef, 10n, 'par'), r.escala - 1);
    return r;
  }

  /** Arredonda para `casas` casas: o `Math.Round` do decimal arredonda para o par; a formatação, para longe do zero. */
  arredondado(casas: number, modo: 'par' | 'longe'): Dec {
    if (this.escala <= casas) return this;
    const f = 10n ** BigInt(this.escala - casas);
    return new Dec(arredondarDivisao(this.coef, f, modo), casas);
  }

  texto(): string {
    const neg = this.coef < 0n;
    let s = (neg ? -this.coef : this.coef).toString();
    if (this.escala > 0) {
      s = s.padStart(this.escala + 1, '0');
      s = `${s.slice(0, s.length - this.escala)},${s.slice(s.length - this.escala)}`;
    }
    return (neg ? '-' : '') + s;
  }
}

function digitos(b: bigint): number { return (b < 0n ? -b : b).toString().length; }

function arredondarDivisao(n: bigint, d: bigint, modo: 'par' | 'longe'): bigint {
  const neg = n < 0n;
  const a = neg ? -n : n;
  let q = a / d;
  const r = a % d;
  const dobro = r * 2n;
  if (dobro > d || (dobro === d && (modo === 'longe' || q % 2n === 1n))) q += 1n;
  return neg ? -q : q;
}

/* ── O double e o float ── */

/** Os algarismos mais curtos que voltam ao mesmo número, e o expoente: `0.1 + 0.2` é `30000000000000004` e -1. */
export function algarismosCurtos(x: number, float = false): { digitos: string; exp: number } {
  if (float) {
    for (let p = 1; p <= 9; p++) {
      const s = x.toExponential(p - 1);
      if (Math.fround(Number(s)) === x) return separarExponencial(s);
    }
    return separarExponencial(x.toExponential(8));
  }
  return separarExponencial(x.toExponential());
}

function separarExponencial(s: string): { digitos: string; exp: number } {
  const [m, e] = s.split('e');
  return { digitos: m.replace('-', '').replace('.', '').replace(/0+$/, '') || '0', exp: Number(e) };
}

/** O `ToString()` do `double` em pt-BR. */
export function textoDeDouble(x: number, float = false): string {
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '-∞';
  if (x === 0) return Object.is(x, -0) ? '-0' : '0';
  const neg = x < 0;
  const { digitos: d, exp } = algarismosCurtos(Math.abs(x), float);
  const limite = float ? 9 : 17;
  let s: string;
  if (exp >= limite || exp < -4) {
    const mant = d.length > 1 ? `${d[0]},${d.slice(1)}` : d;
    s = `${mant}E${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(2, '0')}`;
  } else if (exp >= 0) {
    s = d.length <= exp + 1 ? d.padEnd(exp + 1, '0') : `${d.slice(0, exp + 1)},${d.slice(exp + 1)}`;
  } else {
    s = `0,${'0'.repeat(-exp - 1)}${d}`;
  }
  return (neg ? '-' : '') + s;
}

/** O valor exato de um `double` como inteiro grande e escala: 0,1 é 1000000000000000055511151231257827… */
export function expansaoExata(x: number): { coef: bigint; escala: number } {
  if (x === 0) return { coef: 0n, escala: 0 };
  const buf = new DataView(new ArrayBuffer(8));
  buf.setFloat64(0, x);
  const alto = buf.getUint32(0);
  const baixo = buf.getUint32(4);
  const neg = alto >>> 31 === 1;
  const expBruto = (alto >>> 20) & 0x7ff;
  let mant = (BigInt(alto & 0xfffff) << 32n) | BigInt(baixo);
  let e: number;
  if (expBruto === 0) e = -1074;
  else { mant |= 1n << 52n; e = expBruto - 1075; }
  let coef: bigint;
  let escala: number;
  if (e >= 0) { coef = mant << BigInt(e); escala = 0; }
  else { coef = mant * 5n ** BigInt(-e); escala = -e; }
  return { coef: neg ? -coef : coef, escala };
}

/** O número com `casas` casas decimais, arredondado do valor exato. */
export function fixo(x: number | Dec, casas: number): Dec {
  /* O `decimal` arredonda para longe do zero ao formatar; o `double`, para o par no empate exato. */
  if (x instanceof Dec) return x.escala > casas ? x.arredondado(casas, 'longe') : new Dec(x.normalizado(casas), casas);
  const { coef, escala } = expansaoExata(x);
  const d = new Dec(coef, escala);
  const r = escala > casas ? d.arredondado(casas, 'par') : new Dec(d.normalizado(casas), casas);
  return r;
}

/** Separa os milhares com ponto, como em pt-BR. */
function milhares(inteiro: string): string {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function partes(d: Dec): { neg: boolean; inteiro: string; fracao: string } {
  const t = d.texto();
  const neg = t.startsWith('-');
  const [i, f = ''] = (neg ? t.slice(1) : t).split(',');
  return { neg: neg && /[1-9]/.test(t), inteiro: i, fracao: f };
}

export type Numero = number | Dec;

/**
 * Os formatos numéricos padrão do .NET em pt-BR: `F2`, `N`, `C`, `P`, `D5`,
 * `E2`, `X`, `G`. O que vem sem número de casas usa o padrão da cultura, que
 * em pt-BR é 2.
 */
export function formatarNumero(v: Numero, formato: string, inteiro: boolean, float = false): string {
  const m = /^([A-Za-z])(\d*)$/.exec(formato);
  if (!m) return formatoPersonalizado(v, formato);
  const letra = m[1].toUpperCase();
  const prec = m[2] === '' ? null : Number(m[2]);
  const n = v instanceof Dec ? v.numero : v;
  switch (letra) {
    case 'F': {
      const { neg, inteiro: i, fracao } = partes(fixo(v, prec ?? 2));
      return (neg ? '-' : '') + i + (fracao ? `,${fracao}` : '');
    }
    /* `N` e `P` sem casas usam 3 em pt-BR no Linux: é o que o ICU diz para a
       cultura, e é contra o .NET do Linux que o simulador é conferido. O
       `C` usa 2, que é o do dinheiro. */
    case 'N': {
      const { neg, inteiro: i, fracao } = partes(fixo(v, prec ?? 3));
      return (neg ? '-' : '') + milhares(i) + (fracao ? `,${fracao}` : '');
    }
    case 'C': {
      const { neg, inteiro: i, fracao } = partes(fixo(v, prec ?? 2));
      return `${neg ? '-' : ''}R$ ${milhares(i)}${fracao ? `,${fracao}` : ''}`;
    }
    case 'P': {
      const cem = v instanceof Dec ? v.vezes(new Dec(100n, 0)) : n * 100;
      const { neg, inteiro: i, fracao } = partes(fixo(cem, prec ?? 3));
      return `${neg ? '-' : ''}${milhares(i)}${fracao ? `,${fracao}` : ''}%`;
    }
    case 'D': {
      if (!inteiro) throw new Error('FormatoInvalido');
      const s = Math.abs(n).toFixed(0).padStart(prec ?? 1, '0');
      return (n < 0 ? '-' : '') + s;
    }
    case 'X': {
      if (!inteiro) throw new Error('FormatoInvalido');
      const s = (n < 0 ? (n >>> 0) : n).toString(16);
      return (m[1] === 'X' ? s.toUpperCase() : s).padStart(prec ?? 1, '0');
    }
    case 'E': {
      const p = prec ?? 6;
      const s = Math.abs(n).toExponential(p);
      const [mant, e] = s.split('e');
      const exp = Number(e);
      return `${n < 0 ? '-' : ''}${mant.replace('.', ',')}${m[1]}${exp < 0 ? '-' : '+'}${String(Math.abs(exp)).padStart(3, '0')}`;
    }
    case 'G': case 'R':
      if (prec) return textoDeDouble(Number(n.toPrecision(prec)), float);
      return v instanceof Dec ? v.texto() : inteiro ? String(n) : textoDeDouble(n, float);
  }
  throw new Error('FormatoInvalido');
}

/** Os formatos personalizados: `0.00`, `#,##0.00`, `000`. */
export function formatoPersonalizado(v: Numero, formato: string): string {
  const n = v instanceof Dec ? v.numero : v;
  const [antes, depois = ''] = formato.split('.');
  const casasObrig = (depois.match(/0/g) ?? []).length;
  const casasOpc = (depois.match(/#/g) ?? []).length;
  const comMilhar = antes.includes(',');
  const minInt = (antes.match(/0/g) ?? []).length;
  const { neg, inteiro: i, fracao } = partes(fixo(v, casasObrig + casasOpc));
  let f = fracao;
  while (f.length > casasObrig && f.endsWith('0')) f = f.slice(0, -1);
  let ii = i.replace(/^0+/, '');
  if (ii.length < minInt) ii = ii.padStart(minInt, '0');
  if (comMilhar) ii = milhares(ii);
  void n;
  return (neg ? '-' : '') + ii + (f ? `,${f}` : '');
}

/* ── Leitura de número em pt-BR ── */

/**
 * `int.Parse` em pt-BR: espaço em volta e sinal valem; ponto de milhar não
 * (`NumberStyles.Integer`). Devolve `null` quando o texto não é número.
 */
export function lerInteiro(s: string): number | null {
  const t = s.trim();
  if (!/^[+-]?\d+$/.test(t)) return null;
  return Number(t);
}

/**
 * `double.Parse` em pt-BR: a vírgula é a casa decimal e o ponto é separador
 * de milhar — por isso `"3.5"` lê **35**.
 */
export function lerReal(s: string): number | null {
  const t = s.trim();
  if (!/^[+-]?(\d[\d.]*)?(,\d*)?([eE][+-]?\d+)?$/.test(t) || !/\d/.test(t)) return null;
  if (/^[+-]?∞$/.test(t)) return t.startsWith('-') ? -Infinity : Infinity;
  return Number(t.replace(/\./g, '').replace(',', '.'));
}

export function lerDecimal(s: string): Dec | null {
  const t = s.trim();
  if (!/^[+-]?(\d[\d.]*)?(,\d*)?$/.test(t) || !/\d/.test(t)) return null;
  return Dec.de(t.replace(/\./g, '').replace(',', '.').replace(/\.$/, ''));
}

/* ── Arredondamento do Math.Round ── */

/** O `Math.Round(double)`: para o par no empate, como o .NET. */
export function arredondarPar(x: number): number {
  const f = Math.floor(x);
  const d = x - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}

/** O `Math.Round(double, casas)`: multiplica, arredonda para o par, divide — a conta do .NET. */
export function arredondarCasas(x: number, casas: number): number {
  const p = 10 ** casas;
  return arredondarPar(x * p) / p;
}
