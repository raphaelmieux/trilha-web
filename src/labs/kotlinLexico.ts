/**
 * O léxico do Kotlin da plataforma.
 *
 * Lê o texto e devolve as peças, cada uma com o ponto do arquivo em que
 * começa e termina — é desse ponto que sai a linha e a coluna das mensagens,
 * e elas precisam bater com as do `kotlinc` de verdade.
 *
 * Duas diferenças para o léxico do Dart, as duas do Kotlin:
 *
 * - **A quebra de linha conta.** O Kotlin não pede ponto e vírgula: a linha
 *   termina a instrução. Cada peça diz se veio depois de uma quebra
 *   (`quebra`), e o leitor de sintaxe decide com isso se a instrução acabou.
 *   Jogar a quebra fora faria `val x = 1` seguido de `-2` na linha de baixo
 *   virar `val x = 1 - 2`, que o Kotlin não faz.
 * - **`!in` e `!is` são uma peça só**, como no `kotlinc`. Lidas como `!`
 *   mais `in`, a negação cairia no lugar errado da expressão.
 *
 * O texto com modelo (`"Olá, $nome"`) vira as partes fixas e, entre elas, as
 * peças da expressão de dentro, já lidas, como no Dart.
 */

export type TipoDePeca = 'id' | 'chave' | 'int' | 'long' | 'double' | 'float' | 'texto' | 'char' | 'sinal' | 'fim';

export interface Peca {
  t: TipoDePeca;
  /** O texto da peça como foi escrito; no texto com modelo, vazio. */
  v: string;
  ini: number;
  fim: number;
  /** Houve quebra de linha entre a peça anterior e esta. */
  quebra: boolean;
  /** Só no texto: as partes fixas e as expressões de dentro. */
  partes?: (string | Peca[])[];
}

/* As palavras reservadas de verdade. As outras (`override`, `data`, `open`,
   `get`, `by`...) só são palavra-chave em certos lugares, e podem ser nome. */
const CHAVES = new Set([
  'as', 'break', 'class', 'continue', 'do', 'else', 'false', 'for', 'fun', 'if', 'in', 'interface',
  'is', 'null', 'object', 'package', 'return', 'super', 'this', 'throw', 'true', 'try', 'typealias',
  'typeof', 'val', 'var', 'when', 'while',
]);

export const ehChave = (p: string) => CHAVES.has(p);

/* Do mais longo para o mais curto: `===` antes de `==`, `..<` antes de `..`. */
const SINAIS = [
  '===', '!==', '..<', '...',
  '?:', '?.', '!!', '::', '..', '->', '==', '!=', '<=', '>=', '&&', '||', '++', '--',
  '+=', '-=', '*=', '/=', '%=',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}',
  '@', '&', '|',
];

export class ErroDeLeitura extends Error {
  constructor(public ini: number, public fim: number, mensagem: string) { super(mensagem); }
}

export function lerPecas(fonte: string): Peca[] {
  const pecas: Peca[] = [];
  let i = 0;
  const n = fonte.length;
  let quebra = false;

  const pularBranco = () => {
    for (;;) {
      while (i < n && /\s/.test(fonte[i])) {
        if (fonte[i] === '\n') quebra = true;
        i++;
      }
      if (fonte.startsWith('//', i)) {
        while (i < n && fonte[i] !== '\n') i++;
        continue;
      }
      if (fonte.startsWith('/*', i)) {
        /* O comentário de bloco do Kotlin se aninha, como o do Dart. */
        const ini = i;
        let nivel = 0;
        while (i < n) {
          if (fonte.startsWith('/*', i)) { nivel++; i += 2; continue; }
          if (fonte.startsWith('*/', i)) { nivel--; i += 2; if (nivel === 0) break; continue; }
          if (fonte[i] === '\n') quebra = true;
          i++;
        }
        if (nivel > 0) throw new ErroDeLeitura(n, n, 'syntax error: Unclosed comment.');
        void ini;
        continue;
      }
      break;
    }
  };

  const empurrar = (p: Omit<Peca, 'quebra'>) => {
    pecas.push({ ...p, quebra });
    quebra = false;
  };

  while (true) {
    pularBranco();
    if (i >= n) break;
    empurrar(lerUmaPeca());
  }
  pecas.push({ t: 'fim', v: '', ini: n, fim: n, quebra: true });
  return pecas;

  function lerUmaPeca(): Omit<Peca, 'quebra'> {
    const c = fonte[i];
    const ini = i;
    if (c === '"') return lerTexto(ini);
    if (c === '\'') return lerChar(ini);
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(fonte[i + 1] ?? '') && !/[0-9A-Za-z_)\]]/.test(fonte[i - 1] ?? ''))) {
      return lerNumero(ini);
    }
    if (/[A-Za-z_]/.test(c)) {
      while (i < n && /[A-Za-z0-9_]/.test(fonte[i])) i++;
      const v = fonte.slice(ini, i);
      return { t: CHAVES.has(v) ? 'chave' : 'id', v, ini, fim: i };
    }
    if (c === '`') {
      /* `nome com espaço`: o Kotlin deixa usar qualquer coisa como nome entre crases. */
      const f = fonte.indexOf('`', i + 1);
      if (f < 0 || fonte.slice(i, f).includes('\n')) throw new ErroDeLeitura(i, i + 1, 'syntax error: Expecting \'`\'.');
      i = f + 1;
      return { t: 'id', v: fonte.slice(ini + 1, f), ini, fim: i };
    }
    /* `!in` e `!is` grudados, desde que a palavra termine ali: `!inscrito` é `!` e `inscrito`. */
    for (const p of ['!in', '!is']) {
      if (fonte.startsWith(p, i) && !/[A-Za-z0-9_]/.test(fonte[i + 3] ?? '')) {
        i += 3;
        return { t: 'sinal', v: p, ini, fim: i };
      }
    }
    const sinal = SINAIS.find(s => fonte.startsWith(s, i));
    if (!sinal) throw new ErroDeLeitura(i, i + 1, `syntax error: Expecting an element.`);
    i += sinal.length;
    return { t: 'sinal', v: sinal, ini, fim: i };
  }

  function lerNumero(ini: number): Omit<Peca, 'quebra'> {
    if (fonte[i] === '0' && /[xXbB]/.test(fonte[i + 1] ?? '')) {
      const hexa = /[xX]/.test(fonte[i + 1]);
      i += 2;
      while (i < n && (hexa ? /[0-9a-fA-F_]/ : /[01_]/).test(fonte[i])) i++;
      if (fonte[i] === 'L') { i++; return { t: 'long', v: fonte.slice(ini, i), ini, fim: i }; }
      return { t: 'int', v: fonte.slice(ini, i), ini, fim: i };
    }
    let decimal = false;
    while (i < n && /[0-9_]/.test(fonte[i])) i++;
    /* `1..5` é intervalo, e não `1.` seguido de `.5`. */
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
    if (fonte[i] === 'f' || fonte[i] === 'F') { i++; return { t: 'float', v: fonte.slice(ini, i), ini, fim: i }; }
    if (!decimal && fonte[i] === 'L') { i++; return { t: 'long', v: fonte.slice(ini, i), ini, fim: i }; }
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
      case 'b': return '\b';
      case '\\': return '\\';
      case '"': return '"';
      case '\'': return '\'';
      case '$': return '$';
      case 'u': {
        const h = fonte.slice(i, i + 4);
        i += 4;
        return String.fromCharCode(parseInt(h, 16));
      }
      default:
        throw new ErroDeLeitura(i - 2, i, 'syntax error: Illegal escape: \'\\' + e + '\'.');
    }
  }

  function lerChar(ini: number): Omit<Peca, 'quebra'> {
    i++;
    let v: string;
    if (fonte[i] === '\\') v = escape();
    else { v = fonte[i] ?? ''; i++; }
    if (fonte[i] !== '\'') throw new ErroDeLeitura(ini, i, 'syntax error: Too many characters in a character literal.');
    i++;
    return { t: 'char', v, ini, fim: i };
  }

  /*
    O texto. O `"""` é o texto cru do Kotlin: sem escape, com quebra de linha
    dentro, mas com modelo — o `$nome` continua valendo, ao contrário do r'...'
    do Dart.
  */
  function lerTexto(ini: number): Omit<Peca, 'quebra'> {
    const cru = fonte.startsWith('"""', i);
    const fecho = cru ? '"""' : '"';
    i += fecho.length;
    const partes: (string | Peca[])[] = [];
    let atual = '';
    while (true) {
      if (i >= n || (!cru && fonte[i] === '\n')) {
        throw new ErroDeLeitura(i, i, 'syntax error: Expecting \'"\'.');
      }
      if (fonte.startsWith(fecho, i)) {
        i += fecho.length;
        /* Aspas a mais no fim do texto cru fazem parte dele: `""""a""""`. */
        if (cru) while (fonte[i] === '"') { atual += '"'; i++; }
        break;
      }
      const ch = fonte[i];
      if (!cru && ch === '\\') { atual += escape(); continue; }
      if (ch === '$' && fonte[i + 1] === '{') {
        partes.push(atual);
        atual = '';
        i += 2;
        /* A expressão de dentro, com o próprio léxico, até a chave que
           fecha — contando as que se abrem no meio, como a de uma função
           anônima dentro do modelo. */
        const dentro: Peca[] = [];
        let nivel = 0;
        const quebraFora = quebra;
        while (true) {
          pularBranco();
          if (i >= n) throw new ErroDeLeitura(i, i, 'syntax error: Expecting \'}\'.');
          if (fonte[i] === '}' && nivel === 0) { i++; break; }
          const p = lerUmaPeca();
          if (p.t === 'sinal' && p.v === '{') nivel++;
          if (p.t === 'sinal' && p.v === '}') nivel--;
          dentro.push({ ...p, quebra });
          quebra = false;
        }
        quebra = quebraFora;
        dentro.push({ t: 'fim', v: '', ini: i - 1, fim: i - 1, quebra: true });
        partes.push(dentro);
        continue;
      }
      if (ch === '$' && /[A-Za-z_]/.test(fonte[i + 1] ?? '')) {
        partes.push(atual);
        atual = '';
        const s = i + 1;
        i++;
        while (i < n && /[A-Za-z0-9_]/.test(fonte[i])) i++;
        const v = fonte.slice(s, i);
        partes.push([
          { t: CHAVES.has(v) ? 'chave' : 'id', v, ini: s, fim: i, quebra: false },
          { t: 'fim', v: '', ini: i, fim: i, quebra: true },
        ]);
        continue;
      }
      atual += ch;
      i++;
    }
    partes.push(atual);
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
