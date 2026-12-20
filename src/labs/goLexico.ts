/**
 * O léxico do simulador de Go da CC-SI003.
 *
 * O Go põe ponto e vírgula sozinho no fim da linha quando o último pedaço
 * dela pode terminar uma instrução — um nome, um número, um texto, `return`,
 * `break`, `)`, `]`, `}`, `++` —, e é essa regra que faz o `{` do `if` ter de
 * ficar na mesma linha: na de baixo, ele vem depois de um ponto e vírgula que
 * ninguém escreveu, e o compilador reclama do que ninguém vê. O léxico faz a
 * regra como o Go a faz, porque o erro que ela produz é matéria da vereda.
 *
 * As colunas são em bytes, e não em letras, como o `go build` as escreve: um
 * "ã" antes do erro conta dois. É o que deixa a coluna da mensagem igual à do
 * compilador de verdade numa linha com acento.
 */

export type TipoDePedaco = 'id' | 'int' | 'float' | 'rune' | 'str' | 'op' | 'kw' | ';' | 'fim';

export interface Pedaco {
  t: TipoDePedaco;
  /** O texto como foi escrito (o número e o texto, crus). */
  v: string;
  lin: number;
  col: number;
  /** O ponto e vírgula que o Go pôs sozinho no fim da linha. */
  automatico?: boolean;
  /** O valor já lido: o texto sem aspas e com os escapes, ou o número. */
  valor?: string | number | bigint;
}

/** O que o `go build` escreve: `./main.go:5:2: mensagem`. */
export interface DiagnosticoGo {
  arq: string;
  lin: number;
  col: number;
  msg: string;
  /** Erro de sintaxe: o Go para a análise do arquivo depois dele. */
  sintaxe?: boolean;
}

export class ErroDeSintaxeGo extends Error {
  constructor(public diag: DiagnosticoGo) { super(diag.msg); }
}

/** O que existe em Go e o simulador não tem: sai em português, como limite dele. */
export class ForaDoSimuladorGo extends Error {}

export const PALAVRAS = new Set([
  'break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else', 'fallthrough',
  'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map', 'package', 'range',
  'return', 'select', 'struct', 'switch', 'type', 'var',
]);

const OPS = [
  '&^=', '<<=', '>>=', '...',
  '&&', '||', '<-', '++', '--', '==', '!=', '<=', '>=', ':=', '+=', '-=', '*=', '/=', '%=',
  '&=', '|=', '^=', '<<', '>>', '&^',
  '+', '-', '*', '/', '%', '&', '|', '^', '<', '>', '=', '!', '~', '(', ')', '[', ']', '{',
  '}', ',', ';', '.', ':',
];

function terminaInstrucao(p: Pedaco | undefined): boolean {
  if (!p) return false;
  if (p.t === 'id' || p.t === 'int' || p.t === 'float' || p.t === 'rune' || p.t === 'str') return true;
  if (p.t === 'kw') return ['break', 'continue', 'fallthrough', 'return'].includes(p.v);
  if (p.t === 'op') return [')', ']', '}', '++', '--'].includes(p.v);
  return false;
}

const ehLetra = (c: string) => /[\p{L}_]/u.test(c);
const ehDigito = (c: string) => c >= '0' && c <= '9';

/** Quantos bytes de UTF-8 a letra ocupa: a coluna do Go é em bytes. */
function bytesDe(c: string): number {
  const n = c.codePointAt(0)!;
  return n < 0x80 ? 1 : n < 0x800 ? 2 : n < 0x10000 ? 3 : 4;
}

export function lerPedacos(arq: string, texto: string): Pedaco[] {
  const saida: Pedaco[] = [];
  const letras = Array.from(texto);
  let i = 0;
  let lin = 1;
  let col = 1;
  const erro = (msg: string, l = lin, c = col): never => {
    throw new ErroDeSintaxeGo({ arq, lin: l, col: c, msg, sintaxe: true });
  };
  const anda = () => {
    const c = letras[i++];
    if (c === '\n') { lin++; col = 1; } else col += bytesDe(c);
    return c;
  };
  const fimDeLinha = (l: number, c: number) => {
    if (terminaInstrucao(saida[saida.length - 1])) {
      saida.push({ t: ';', v: '\n', lin: l, col: c, automatico: true });
    }
  };
  while (i < letras.length) {
    const c = letras[i];
    if (c === '\n') { fimDeLinha(lin, col); anda(); continue; }
    if (c === ' ' || c === '\t' || c === '\r') { anda(); continue; }
    if (c === '/' && letras[i + 1] === '/') {
      const l = lin, cc = col;
      while (i < letras.length && letras[i] !== '\n') anda();
      fimDeLinha(l, cc);
      continue;
    }
    if (c === '/' && letras[i + 1] === '*') {
      const l = lin, cc = col;
      anda(); anda();
      let atravessou = false;
      while (i < letras.length && !(letras[i] === '*' && letras[i + 1] === '/')) {
        if (letras[i] === '\n') atravessou = true;
        anda();
      }
      if (i >= letras.length) erro('comment not terminated', l, cc);
      anda(); anda();
      if (atravessou) fimDeLinha(l, cc);
      continue;
    }
    const l = lin, cc = col;
    if (ehLetra(c)) {
      let v = '';
      while (i < letras.length && (ehLetra(letras[i]) || /\p{N}/u.test(letras[i]))) v += anda();
      saida.push({ t: PALAVRAS.has(v) ? 'kw' : 'id', v, lin: l, col: cc });
      continue;
    }
    if (ehDigito(c) || (c === '.' && ehDigito(letras[i + 1] ?? ''))) {
      saida.push(lerNumero());
      continue;
    }
    if (c === '"') { saida.push(lerTexto()); continue; }
    if (c === '`') {
      anda();
      let v = '';
      while (i < letras.length && letras[i] !== '`') v += anda();
      if (i >= letras.length) erro('raw string literal not terminated', l, cc);
      anda();
      saida.push({ t: 'str', v: '`' + v + '`', lin: l, col: cc, valor: v.replace(/\r/g, '') });
      continue;
    }
    if (c === "'") { saida.push(lerRuna()); continue; }
    const op = OPS.find(o => letras.slice(i, i + o.length).join('') === o);
    if (!op) erro(`invalid character U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}${/\p{L}/u.test(c) ? '' : ` '${c}'`}`);
    for (let k = 0; k < op!.length; k++) anda();
    saida.push({ t: op === ';' ? ';' : 'op', v: op!, lin: l, col: cc });
  }
  fimDeLinha(lin, col);
  saida.push({ t: 'fim', v: '', lin, col });
  return saida;

  function lerNumero(): Pedaco {
    const l = lin, cc = col;
    let v = '';
    const pega = (re: RegExp) => { while (i < letras.length && re.test(letras[i])) v += anda(); };
    if (letras[i] === '0' && /[xXbBoO]/.test(letras[i + 1] ?? '')) {
      v += anda(); v += anda();
      const base = /[xX]/.test(v[1]) ? 16 : /[bB]/.test(v[1]) ? 2 : 8;
      pega(base === 16 ? /[0-9a-fA-F_]/ : base === 2 ? /[01_]/ : /[0-7_]/);
      const limpo = v.slice(2).replace(/_/g, '');
      if (!limpo) erro(`${base === 16 ? 'hexadecimal' : base === 2 ? 'binary' : 'octal'} literal has no digits`, l, cc);
      return { t: 'int', v, lin: l, col: cc, valor: BigInt(v.slice(0, 2).toLowerCase() + limpo) };
    }
    pega(/[0-9_]/);
    let flutua = false;
    if (letras[i] === '.' && letras[i + 1] !== '.') { flutua = true; v += anda(); pega(/[0-9_]/); }
    if (/[eE]/.test(letras[i] ?? '')) {
      flutua = true;
      v += anda();
      if (/[+-]/.test(letras[i] ?? '')) v += anda();
      const antes = v.length;
      pega(/[0-9_]/);
      if (v.length === antes) erro('exponent has no digits', l, cc);
    }
    if (letras[i] === 'i') throw new ForaDoSimuladorGo('[simulador] Números imaginários (como 2i) existem em Go, mas este simulador não os tem.');
    const limpo = v.replace(/_/g, '');
    if (flutua) return { t: 'float', v, lin: l, col: cc, valor: Number(limpo) };
    // Um zero na frente é octal em Go, como em C: 010 vale 8.
    if (/^0[0-9]+$/.test(limpo)) {
      if (/[89]/.test(limpo)) erro(`invalid digit '${limpo.match(/[89]/)![0]}' in octal literal`, l, cc);
      return { t: 'int', v, lin: l, col: cc, valor: BigInt('0o' + limpo.slice(1)) };
    }
    return { t: 'int', v, lin: l, col: cc, valor: BigInt(limpo) };
  }

  function lerEscape(aspas: string): string {
    const l = lin, cc = col;
    anda();
    const e = letras[i];
    const simples: Record<string, string> = { n: '\n', t: '\t', r: '\r', a: '\x07', b: '\b', f: '\f', v: '\v', '\\': '\\' };
    if (e in simples) { anda(); return simples[e]; }
    if (e === aspas) { anda(); return aspas; }
    const hex = (n: number) => {
      anda();
      let h = '';
      for (let k = 0; k < n; k++) {
        if (!/[0-9a-fA-F]/.test(letras[i] ?? '')) erro('invalid character in escape sequence', lin, col);
        h += anda();
      }
      return parseInt(h, 16);
    };
    if (e === 'x') return String.fromCharCode(hex(2));
    if (e === 'u') return String.fromCodePoint(hex(4));
    if (e === 'U') return String.fromCodePoint(hex(8));
    if (/[0-7]/.test(e ?? '')) {
      let o = '';
      for (let k = 0; k < 3; k++) {
        if (!/[0-7]/.test(letras[i] ?? '')) erro('invalid character in escape sequence', lin, col);
        o += anda();
      }
      return String.fromCharCode(parseInt(o, 8));
    }
    return erro('unknown escape sequence', l, cc);
  }

  function lerTexto(): Pedaco {
    const l = lin, cc = col;
    anda();
    let cru = '"';
    let valor = '';
    while (i < letras.length && letras[i] !== '"') {
      if (letras[i] === '\n') erro('newline in string', l, cc);
      if (letras[i] === '\\') {
        const ini = i;
        valor += lerEscape('"');
        cru += letras.slice(ini, i).join('');
      } else {
        const ch = anda();
        valor += ch;
        cru += ch;
      }
    }
    if (i >= letras.length) erro('string literal not terminated', l, cc);
    anda();
    return { t: 'str', v: cru + '"', lin: l, col: cc, valor };
  }

  function lerRuna(): Pedaco {
    const l = lin, cc = col;
    anda();
    const ini = i;
    let valor = '';
    let n = 0;
    while (i < letras.length && letras[i] !== "'" && letras[i] !== '\n') {
      valor += letras[i] === '\\' ? lerEscape("'") : anda();
      n++;
    }
    if (letras[i] !== "'") erro('rune literal not terminated', l, cc);
    const cru = letras.slice(ini, i).join('');
    anda();
    if (n === 0) erro('empty rune literal or unescaped \' in rune literal', l, cc);
    if (n > 1) erro('more than one character in rune literal', l, cc);
    return { t: 'rune', v: `'${cru}'`, lin: l, col: cc, valor: valor.codePointAt(0)! };
  }
}
