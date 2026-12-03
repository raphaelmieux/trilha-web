/**
 * O léxico do Swift da plataforma.
 *
 * Lê o texto e devolve as peças, cada uma com o ponto do arquivo em que
 * começa e termina — é desse ponto que sai a linha e a coluna das mensagens,
 * e elas precisam bater com as do `swiftc` de verdade.
 *
 * Duas coisas do Swift que o léxico do Kotlin não precisava:
 *
 * - **O espaço em volta do operador conta.** No Swift, `a!` é desembrulhar e
 *   `a !` não compila; `a ?? b` é um operador binário, e `a?.b` é encadear
 *   opcional. O compilador decide se o operador é prefixo, posfixo ou
 *   binário pelo que encosta nele. Cada peça diz se havia espaço antes
 *   (`colado` falso) e o leitor de sintaxe decide com isso.
 * - **A quebra de linha termina a instrução**, como no Kotlin: cada peça diz
 *   se veio depois de uma quebra.
 *
 * O texto com interpolação (`"Olá, \(nome)"`) vira as partes fixas e, entre
 * elas, as peças da expressão de dentro, já lidas.
 */

export type TipoDePeca = 'id' | 'chave' | 'int' | 'double' | 'texto' | 'sinal' | 'fim';

export interface Peca {
  t: TipoDePeca;
  /** O texto da peça como foi escrito; no texto com interpolação, vazio. */
  v: string;
  ini: number;
  fim: number;
  /** Houve quebra de linha entre a peça anterior e esta. */
  quebra: boolean;
  /** A peça encosta na anterior, sem espaço nem quebra. */
  colado: boolean;
  /** Só no texto: as partes fixas e as expressões de dentro. */
  partes?: (string | Peca[])[];
}

/* As palavras reservadas de verdade. As outras (`mutating`, `some`, `get`,
   `private`...) só são palavra-chave em certos lugares, e podem ser nome. */
const CHAVES = new Set([
  'as', 'break', 'case', 'catch', 'class', 'continue', 'default', 'defer', 'do', 'else', 'enum', 'extension',
  'fallthrough', 'false', 'for', 'func', 'guard', 'if', 'import', 'in', 'init', 'inout', 'is', 'let', 'nil',
  'operator', 'protocol', 'repeat', 'return', 'self', 'Self', 'static', 'struct', 'subscript', 'switch',
  'throw', 'throws', 'true', 'try', 'typealias', 'var', 'where', 'while', 'deinit',
]);

export const ehChave = (p: string) => CHAVES.has(p);

/* Do mais longo para o mais curto: `===` antes de `==`, `..<` antes de `..`. */
const SINAIS = [
  '===', '!==', '..<', '...',
  '->', '==', '!=', '<=', '>=', '&&', '||', '??',
  '+=', '-=', '*=', '/=', '%=',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}',
  '@', '&', '|', '^', '~', '\\',
];

export class ErroDeLeitura extends Error {
  constructor(public ini: number, public fim: number, mensagem: string) { super(mensagem); }
}

export function lerPecas(fonte: string): Peca[] {
  const pecas: Peca[] = [];
  let i = 0;
  const n = fonte.length;
  let quebra = false;
  let espaco = true;

  const pularBranco = () => {
    for (;;) {
      while (i < n && /\s/.test(fonte[i])) {
        if (fonte[i] === '\n') quebra = true;
        espaco = true;
        i++;
      }
      if (fonte.startsWith('//', i)) {
        while (i < n && fonte[i] !== '\n') i++;
        espaco = true;
        continue;
      }
      if (fonte.startsWith('/*', i)) {
        /* O comentário de bloco do Swift se aninha. */
        const ini = i;
        let nivel = 0;
        while (i < n) {
          if (fonte.startsWith('/*', i)) { nivel++; i += 2; continue; }
          if (fonte.startsWith('*/', i)) { nivel--; i += 2; if (nivel === 0) break; continue; }
          if (fonte[i] === '\n') quebra = true;
          i++;
        }
        if (nivel > 0) throw new ErroDeLeitura(ini, ini + 2, "unterminated '/*' comment");
        espaco = true;
        continue;
      }
      break;
    }
  };

  const empurrar = (p: Omit<Peca, 'quebra' | 'colado'>) => {
    pecas.push({ ...p, quebra, colado: !espaco });
    quebra = false;
    espaco = false;
  };

  while (true) {
    pularBranco();
    if (i >= n) break;
    empurrar(lerUmaPeca());
  }
  pecas.push({ t: 'fim', v: '', ini: n, fim: n, quebra: true, colado: false });
  return pecas;

  function lerUmaPeca(): Omit<Peca, 'quebra' | 'colado'> {
    const c = fonte[i];
    const ini = i;
    if (c === '"') return lerTexto(ini);
    if (/[0-9]/.test(c)) return lerNumero(ini);
    if (/[A-Za-z_]/.test(c)) {
      while (i < n && /[A-Za-z0-9_]/.test(fonte[i])) i++;
      const v = fonte.slice(ini, i);
      return { t: CHAVES.has(v) ? 'chave' : 'id', v, ini, fim: i };
    }
    if (c === '$' && /[A-Za-z0-9_]/.test(fonte[i + 1] ?? '')) {
      /* `$0` é o primeiro parâmetro da função anônima; `$nome`, a ligação de um `@State`. */
      i++;
      while (i < n && /[A-Za-z0-9_]/.test(fonte[i])) i++;
      return { t: 'id', v: fonte.slice(ini, i), ini, fim: i };
    }
    if (c === '#' && /[A-Za-z]/.test(fonte[i + 1] ?? '')) {
      /* `#Preview`, `#if`: as diretivas e as macros de expressão. */
      i++;
      while (i < n && /[A-Za-z0-9_]/.test(fonte[i])) i++;
      return { t: 'id', v: fonte.slice(ini, i), ini, fim: i };
    }
    if (c === '`') {
      const f = fonte.indexOf('`', i + 1);
      if (f < 0 || fonte.slice(i, f).includes('\n')) throw new ErroDeLeitura(i, i + 1, "expected expression");
      i = f + 1;
      return { t: 'id', v: fonte.slice(ini + 1, f), ini, fim: i };
    }
    const sinal = SINAIS.find(s => fonte.startsWith(s, i));
    if (!sinal) throw new ErroDeLeitura(i, i + 1, `invalid character in source file`);
    i += sinal.length;
    return { t: 'sinal', v: sinal, ini, fim: i };
  }

  function lerNumero(ini: number): Omit<Peca, 'quebra' | 'colado'> {
    if (fonte[i] === '0' && /[xXbBoO]/.test(fonte[i + 1] ?? '')) {
      const base = fonte[i + 1].toLowerCase();
      i += 2;
      const dig = base === 'x' ? /[0-9a-fA-F_]/ : base === 'b' ? /[01_]/ : /[0-7_]/;
      while (i < n && dig.test(fonte[i])) i++;
      return { t: 'int', v: fonte.slice(ini, i), ini, fim: i };
    }
    let decimal = false;
    while (i < n && /[0-9_]/.test(fonte[i])) i++;
    /* `1...5` é intervalo, e `1.description` é membro: só é decimal com dígito depois do ponto. */
    if (fonte[i] === '.' && /[0-9]/.test(fonte[i + 1] ?? '')) {
      decimal = true;
      i++;
      while (i < n && /[0-9_]/.test(fonte[i])) i++;
    }
    if ((fonte[i] === 'e' || fonte[i] === 'E') && /[0-9+-]/.test(fonte[i + 1] ?? '')) {
      decimal = true;
      i++;
      if (fonte[i] === '+' || fonte[i] === '-') i++;
      while (i < n && /[0-9]/.test(fonte[i])) i++;
    }
    return { t: decimal ? 'double' : 'int', v: fonte.slice(ini, i), ini, fim: i };
  }

  function escape(): string {
    /* `i` está na barra. */
    const e = fonte[i + 1];
    i += 2;
    switch (e) {
      case 'n': return '\n';
      case 't': return '\t';
      case 'r': return '\r';
      case '0': return '\0';
      case '\\': return '\\';
      case '"': return '"';
      case '\'': return '\'';
      case 'u': {
        if (fonte[i] !== '{') throw new ErroDeLeitura(i - 2, i, 'expected hexadecimal code in braces after unicode escape');
        const f = fonte.indexOf('}', i);
        const h = fonte.slice(i + 1, f);
        i = f + 1;
        return String.fromCodePoint(parseInt(h, 16));
      }
      default:
        throw new ErroDeLeitura(i - 2, i, 'invalid escape sequence in literal');
    }
  }

  /*
    O texto. O `"""` é o texto de várias linhas: a quebra logo depois da
    abertura e o recuo da linha do fecho saem do valor, como no Swift.
  */
  function lerTexto(ini: number): Omit<Peca, 'quebra' | 'colado'> {
    const multi = fonte.startsWith('"""', i);
    const fecho = multi ? '"""' : '"';
    i += fecho.length;
    if (multi) {
      while (fonte[i] === ' ' || fonte[i] === '\t') i++;
      if (fonte[i] === '\n') i++;
    }
    const partes: (string | Peca[])[] = [];
    let atual = '';
    while (true) {
      if (i >= n || (!multi && fonte[i] === '\n')) {
        throw new ErroDeLeitura(ini, ini + 1, 'unterminated string literal');
      }
      if (fonte.startsWith(fecho, i)) {
        i += fecho.length;
        break;
      }
      const ch = fonte[i];
      if (ch === '\\' && fonte[i + 1] === '(') {
        partes.push(atual);
        atual = '';
        i += 2;
        /* A expressão de dentro, com o próprio léxico, até o parêntese que
           fecha — contando os que se abrem no meio. */
        const dentro: Peca[] = [];
        let nivel = 0;
        const quebraFora = quebra;
        const espacoFora = espaco;
        espaco = true;
        while (true) {
          pularBranco();
          if (i >= n) throw new ErroDeLeitura(ini, ini + 1, 'unterminated string literal');
          if (fonte[i] === ')' && nivel === 0) { i++; break; }
          const p = lerUmaPeca();
          if (p.t === 'sinal' && p.v === '(') nivel++;
          if (p.t === 'sinal' && p.v === ')') nivel--;
          dentro.push({ ...p, quebra, colado: !espaco });
          quebra = false;
          espaco = false;
        }
        quebra = quebraFora;
        espaco = espacoFora;
        dentro.push({ t: 'fim', v: '', ini: i - 1, fim: i - 1, quebra: true, colado: false });
        partes.push(dentro);
        continue;
      }
      if (ch === '\\') { atual += escape(); continue; }
      atual += ch;
      i++;
    }
    if (multi) {
      /* O recuo da linha do fecho sai de toda linha; a quebra antes do fecho também. */
      const ultima = atual.lastIndexOf('\n');
      const recuo = ultima >= 0 && /^[ \t]*$/.test(atual.slice(ultima + 1)) ? atual.length - ultima - 1 : 0;
      if (ultima >= 0 && /^[ \t]*$/.test(atual.slice(ultima + 1))) atual = atual.slice(0, ultima);
      const tirar = (s: string, primeira: boolean) => s.split('\n').map((l, k) => (k === 0 && !primeira ? l : l.slice(Math.min(recuo, l.length - l.trimStart().length)))).join('\n');
      partes.push(atual);
      for (let k = 0; k < partes.length; k++) {
        if (typeof partes[k] === 'string') partes[k] = tirar(partes[k] as string, k === 0);
      }
    } else {
      partes.push(atual);
    }
    const soTexto = partes.every(p => typeof p === 'string');
    return {
      t: 'texto',
      v: soTexto ? (partes as string[]).join('') : '',
      ini,
      fim: i,
      partes: soTexto ? undefined : partes,
    };
  }
}

/** A linha e a coluna (as duas começando em 1) de um ponto do arquivo. */
export function linhaEColuna(fonte: string, pos: number): { linha: number; coluna: number } {
  let linha = 1;
  let inicio = 0;
  for (let k = 0; k < pos && k < fonte.length; k++) {
    if (fonte[k] === '\n') { linha++; inicio = k + 1; }
  }
  return { linha, coluna: pos - inicio + 1 };
}
