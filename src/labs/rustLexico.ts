/**
 * O léxico do simulador de Rust da CC-SI004.
 *
 * Cada pedaço guarda onde começa e onde acaba no arquivo, contado em letras,
 * e não em bytes: as mensagens do rustc desenham o sublinhado embaixo do
 * trecho, e o "ã" de "Falcão" ocupa uma coluna na tela, como no terminal. A
 * linha e a coluna saem do mesmo número, por `Fonte`.
 *
 * O apóstrofo tem duas leituras: `'a'` é uma letra e `'a` é um tempo de
 * vida. Decide-se como o rustc decide — se depois da letra vem outro
 * apóstrofo, é letra.
 */

export interface Trecho { arq: string; lo: number; hi: number }

export type TipoDePedaco = 'id' | 'vida' | 'int' | 'float' | 'str' | 'char' | 'op' | 'fim';

export interface Pedaco {
  t: TipoDePedaco;
  v: string;
  lo: number;
  hi: number;
  /** O valor lido: o texto sem aspas e com os escapes, ou o número. */
  valor?: string | bigint | number;
  /** O sufixo do número (`5u32`, `2.0f64`). */
  sufixo?: string;
  /** Não há espaço antes deste pedaço (para separar `>` `>` de `>>`). */
  colado?: boolean;
}

export const PALAVRAS = new Set([
  'as', 'break', 'const', 'continue', 'crate', 'else', 'enum', 'false', 'fn', 'for', 'if', 'impl', 'in',
  'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self', 'static', 'struct',
  'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while', 'dyn',
]);

const OPS = [
  '..=', '...', '<<=', '>>=',
  '::', '->', '=>', '==', '!=', '<=', '>=', '&&', '||', '+=', '-=', '*=', '/=', '%=', '^=', '&=', '|=', '<<', '>>', '..',
  '+', '-', '*', '/', '%', '^', '!', '&', '|', '=', '<', '>', '@', '.', ',', ';', ':', '#', '$', '?', '(', ')', '[', ']', '{', '}', '~',
];

/** O arquivo, com as linhas e a conversão de posição em linha e coluna. */
export class Fonte {
  letras: string[];
  inicios: number[] = [0];
  constructor(public arq: string, public texto: string) {
    this.letras = Array.from(texto);
    this.letras.forEach((c, i) => { if (c === '\n') this.inicios.push(i + 1); });
  }
  linhaDe(pos: number): number {
    let a = 0, b = this.inicios.length - 1;
    while (a < b) { const m = (a + b + 1) >> 1; if (this.inicios[m] <= pos) a = m; else b = m - 1; }
    return a + 1;
  }
  colunaDe(pos: number): number { return pos - this.inicios[this.linhaDe(pos) - 1] + 1; }
  linha(n: number): string {
    const ini = this.inicios[n - 1];
    if (ini === undefined) return '';
    const fim = this.inicios[n] !== undefined ? this.inicios[n] - 1 : this.letras.length;
    return this.letras.slice(ini, fim).join('');
  }
  get nLinhas(): number { return this.inicios.length; }
  trecho(t: Trecho): string { return this.letras.slice(t.lo, t.hi).join(''); }
}

/** Um rótulo de uma mensagem: o trecho e o que se escreve embaixo dele. */
export interface Rotulo { trecho: Trecho; texto: string; primario?: boolean }

/** Uma troca de uma sugestão: o trecho e o que fica no lugar dele. */
export interface Troca { trecho: Trecho; por: string }

/**
 * O que vem depois do desenho principal, na ordem em que o rustc escreve:
 * uma nota sem trecho vira `= note: ...`; com trecho, ganha desenho próprio;
 * com trocas, é uma sugestão (`help:` com o código como fica e `+` embaixo do
 * que entrou); com `linhas`, é a sugestão de várias linhas, com `~` na calha.
 */
export interface Filho {
  nivel: 'note' | 'help';
  msg: string;
  rotulos?: Rotulo[];
  trocas?: Troca[];
  linhas?: { trecho: Trecho; texto: string[] };
  /** Linhas prontas (o `:::` dos arquivos da biblioteca). */
  pronto?: string[];
}

export interface DiagnosticoRust {
  nivel: 'error' | 'warning';
  codigo?: string;
  msg: string;
  rotulos: Rotulo[];
  filhos: Filho[];
  /** Ordem de emissão: a fase e a posição. */
  fase: number;
  ordem?: number;
  /** Quantas sugestões que o `cargo fix` aplica sozinho este aviso traz. */
  sugestoes?: number;
}

export const nota = (msg: string): Filho => ({ nivel: 'note', msg });
export const ajuda = (msg: string): Filho => ({ nivel: 'help', msg });

export class ErroDeSintaxeRust extends Error {
  constructor(public diag: DiagnosticoRust) { super(diag.msg); }
}

/** O que existe em Rust e o simulador não tem: sai em português, como limite dele. */
export class ForaDoSimuladorRust extends Error {}

export const ehLetraDeNome = (c: string) => /[\p{L}\p{N}_]/u.test(c);
const ehComeco = (c: string) => /[\p{L}_]/u.test(c);
const ehDigito = (c: string) => c >= '0' && c <= '9';

export function diagnostico(nivel: 'error' | 'warning', msg: string, rotulos: Rotulo[], extra: Partial<DiagnosticoRust> = {}): DiagnosticoRust {
  return { nivel, msg, rotulos, filhos: [], fase: 0, ...extra };
}

function escape(f: Fonte, i: number, arq: string): [string, number] {
  const c = f.letras[i + 1];
  const t = (lo: number, hi: number): Trecho => ({ arq, lo, hi });
  switch (c) {
    case 'n': return ['\n', i + 2];
    case 't': return ['\t', i + 2];
    case 'r': return ['\r', i + 2];
    case '0': return ['\0', i + 2];
    case '\\': return ['\\', i + 2];
    case '\'': return ['\'', i + 2];
    case '"': return ['"', i + 2];
    case 'u': {
      let j = i + 3;
      let h = '';
      while (j < f.letras.length && f.letras[j] !== '}') h += f.letras[j++];
      return [String.fromCodePoint(parseInt(h, 16)), j + 1];
    }
    case 'x': {
      const h = f.letras.slice(i + 2, i + 4).join('');
      return [String.fromCharCode(parseInt(h, 16)), i + 4];
    }
    default:
      throw new ErroDeSintaxeRust(diagnostico('error', `unknown character escape: \`${c}\``, [{ trecho: t(i + 1, i + 2), texto: 'unknown character escape', primario: true }],
        { filhos: [ajuda('for more information, visit <https://doc.rust-lang.org/reference/tokens.html#literals>')] }));
  }
}

export function lerPedacos(fonte: Fonte): Pedaco[] {
  const L = fonte.letras;
  const arq = fonte.arq;
  const saida: Pedaco[] = [];
  let i = 0;
  let espaco = true;
  const push = (p: Pedaco) => { p.colado = !espaco; saida.push(p); espaco = false; };
  while (i < L.length) {
    const c = L[i];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { i++; espaco = true; continue; }
    if (c === '/' && L[i + 1] === '/') { while (i < L.length && L[i] !== '\n') i++; espaco = true; continue; }
    if (c === '/' && L[i + 1] === '*') {
      const ini = i;
      let n = 1; i += 2;
      while (i < L.length && n > 0) {
        if (L[i] === '/' && L[i + 1] === '*') { n++; i += 2; } else if (L[i] === '*' && L[i + 1] === '/') { n--; i += 2; } else i++;
      }
      if (n > 0) {
        throw new ErroDeSintaxeRust(diagnostico('error', 'unterminated block comment', [{ trecho: { arq, lo: ini, hi: ini + 2 }, texto: '', primario: true }], { codigo: 'E0758' }));
      }
      espaco = true; continue;
    }
    const ini = i;
    // texto cru: r"..." e r#"..."#
    if (c === 'r' && (L[i + 1] === '"' || (L[i + 1] === '#' && (L[i + 2] === '"' || L[i + 2] === '#')))) {
      let j = i + 1; let hashes = 0;
      while (L[j] === '#') { hashes++; j++; }
      j++;
      let s = '';
      const fecho = '"' + '#'.repeat(hashes);
      while (j < L.length && L.slice(j, j + fecho.length).join('') !== fecho) s += L[j++];
      if (j >= L.length) throw new ErroDeSintaxeRust(diagnostico('error', 'unterminated raw string', [{ trecho: { arq, lo: ini, hi: ini + 1 }, texto: 'unterminated raw string', primario: true }], { codigo: 'E0748' }));
      i = j + fecho.length;
      push({ t: 'str', v: L.slice(ini, i).join(''), lo: ini, hi: i, valor: s });
      continue;
    }
    if (c === 'b' && (L[i + 1] === '"' || L[i + 1] === '\'')) throw new ForaDoSimuladorRust('[simulador] Os literais de byte (b"..." e b\'.\') não fazem parte deste simulador.');
    if (ehComeco(c)) {
      let j = i;
      while (j < L.length && ehLetraDeNome(L[j])) j++;
      const v = L.slice(i, j).join('');
      // r#nome: identificador cru
      push({ t: 'id', v, lo: i, hi: j });
      i = j; continue;
    }
    if (ehDigito(c)) {
      let j = i;
      let float = false;
      if (c === '0' && (L[i + 1] === 'x' || L[i + 1] === 'b' || L[i + 1] === 'o')) {
        j = i + 2;
        while (j < L.length && /[0-9a-fA-F_]/.test(L[j])) j++;
      } else {
        while (j < L.length && (ehDigito(L[j]) || L[j] === '_')) j++;
        if (L[j] === '.' && L[j + 1] !== '.' && !ehComeco(L[j + 1] ?? '')) {
          float = true; j++;
          while (j < L.length && (ehDigito(L[j]) || L[j] === '_')) j++;
        }
        if ((L[j] === 'e' || L[j] === 'E') && (ehDigito(L[j + 1] ?? '') || ((L[j + 1] === '+' || L[j + 1] === '-') && ehDigito(L[j + 2] ?? '')))) {
          float = true; j += 2;
          while (j < L.length && ehDigito(L[j])) j++;
        }
      }
      const corpo = L.slice(i, j).join('');
      let sufixo = '';
      let k = j;
      while (k < L.length && ehLetraDeNome(L[k])) sufixo += L[k++];
      const limpo = corpo.replace(/_/g, '');
      if (sufixo === 'f32' || sufixo === 'f64') float = true;
      if (sufixo && !/^(i8|i16|i32|i64|i128|isize|u8|u16|u32|u64|u128|usize|f32|f64)$/.test(sufixo)) {
        throw new ErroDeSintaxeRust(diagnostico('error', `invalid suffix \`${sufixo}\` for number literal`, [{ trecho: { arq, lo: i, hi: k }, texto: 'invalid suffix `' + sufixo + '`', primario: true }],
          { filhos: [ajuda('the suffix must be one of the numeric types (`u32`, `isize`, `f32`, etc.)')] }));
      }
      if (float) push({ t: 'float', v: L.slice(i, k).join(''), lo: i, hi: k, valor: Number(limpo), sufixo: sufixo || undefined });
      else {
        const valor = limpo.startsWith('0b') ? BigInt(limpo) : limpo.startsWith('0o') ? BigInt(limpo) : BigInt(limpo);
        push({ t: 'int', v: L.slice(i, k).join(''), lo: i, hi: k, valor, sufixo: sufixo || undefined });
      }
      i = k; continue;
    }
    if (c === '"') {
      let j = i + 1;
      let s = '';
      while (j < L.length && L[j] !== '"') {
        if (L[j] === '\\') {
          if (L[j + 1] === '\n') { j += 2; while (j < L.length && /\s/.test(L[j])) j++; continue; }
          const [e, k] = escape(fonte, j, arq); s += e; j = k; continue;
        }
        s += L[j++];
      }
      if (j >= L.length) {
        throw new ErroDeSintaxeRust(diagnostico('error', 'unterminated double quote string', [{ trecho: { arq, lo: ini, hi: ini + 1 }, texto: '', primario: true }], { codigo: 'E0765' }));
      }
      i = j + 1;
      push({ t: 'str', v: L.slice(ini, i).join(''), lo: ini, hi: i, valor: s });
      continue;
    }
    if (c === '\'') {
      // letra: 'a', '\n'; tempo de vida: 'a
      if (L[i + 1] === '\\') {
        const [e, k] = escape(fonte, i + 1, arq);
        if (L[k] !== '\'') throw new ErroDeSintaxeRust(diagnostico('error', 'unterminated character literal', [{ trecho: { arq, lo: ini, hi: k }, texto: '', primario: true }], { codigo: 'E0762' }));
        i = k + 1;
        push({ t: 'char', v: L.slice(ini, i).join(''), lo: ini, hi: i, valor: e });
        continue;
      }
      if (L[i + 2] === '\'') {
        i += 3;
        push({ t: 'char', v: L.slice(ini, i).join(''), lo: ini, hi: i, valor: L[ini + 1] });
        continue;
      }
      if (ehComeco(L[i + 1] ?? '')) {
        let j = i + 1;
        while (j < L.length && ehLetraDeNome(L[j])) j++;
        push({ t: 'vida', v: L.slice(i, j).join(''), lo: i, hi: j });
        i = j; continue;
      }
      throw new ErroDeSintaxeRust(diagnostico('error', 'unterminated character literal', [{ trecho: { arq, lo: ini, hi: ini + 2 }, texto: '', primario: true }], { codigo: 'E0762' }));
    }
    let achou = '';
    for (const o of OPS) {
      if (L.slice(i, i + o.length).join('') === o) { achou = o; break; }
    }
    if (!achou) {
      throw new ErroDeSintaxeRust(diagnostico('error', `unknown start of token: ${c}`, [{ trecho: { arq, lo: i, hi: i + 1 }, texto: '', primario: true }]));
    }
    push({ t: 'op', v: achou, lo: i, hi: i + achou.length });
    i += achou.length;
  }
  saida.push({ t: 'fim', v: '', lo: L.length, hi: L.length, colado: false });
  return saida;
}
