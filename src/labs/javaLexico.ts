/**
 * O léxico do Java da plataforma.
 *
 * Lê o texto e devolve as peças, cada uma com o ponto do arquivo em que
 * começa e termina. É desse ponto que sai a linha e a coluna das mensagens,
 * e elas precisam bater com as do `javac` de verdade, que escreve
 * `Main.java:3: error: ...` e desenha a linha com o `^` embaixo do lugar.
 *
 * O que o Java tem e as outras linguagens da plataforma não tinham:
 *
 * - **O número diz o tipo pelo sufixo, e o sem sufixo é `int` ou `double`.**
 *   `10L` é `long`, `1.5f` é `float`; `2147483648` sem o `L` não cabe num
 *   `int` e o `javac` recusa, com "integer number too large". É por isso que o
 *   léxico guarda o sufixo, e não o valor já convertido.
 * - **O `>>` e o `>>>` não são peças.** São dois ou três `>` colados, e quem os
 *   junta é a leitura da expressão — senão `List<List<Integer>>` fecharia os
 *   dois genéricos com uma peça só.
 * - **O bloco de texto** (`"""`) tira o recuo comum das linhas, como o Java 15
 *   em diante faz.
 */

export type TipoDePeca = 'id' | 'chave' | 'int' | 'real' | 'char' | 'texto' | 'sinal' | 'fim';

export interface Peca {
  t: TipoDePeca;
  /** O texto da peça como foi escrito. */
  v: string;
  ini: number;
  fim: number;
  /** Só no número: o sufixo, em minúscula (`l`, `f`, `d`). */
  sufixo?: string;
  /** Só no texto e no caractere: o valor com os escapes resolvidos. */
  valor?: string;
}

/* As palavras reservadas. As contextuais (`var`, `record`, `yield`, `sealed`,
   `permits`) só são palavra-chave em certos lugares, e podem ser nome de
   variável — `var` é o caso mais comum. */
const CHAVES = new Set([
  'abstract', 'assert', 'boolean', 'break', 'byte', 'case', 'catch', 'char', 'class', 'const', 'continue',
  'default', 'do', 'double', 'else', 'enum', 'extends', 'final', 'finally', 'float', 'for', 'goto', 'if',
  'implements', 'import', 'instanceof', 'int', 'interface', 'long', 'native', 'new', 'package', 'private',
  'protected', 'public', 'return', 'short', 'static', 'strictfp', 'super', 'switch', 'synchronized', 'this',
  'throw', 'throws', 'transient', 'try', 'void', 'volatile', 'while', 'true', 'false', 'null',
]);

export const ehChave = (p: string) => CHAVES.has(p);

/* Do mais longo para o mais curto: `<<=` antes de `<<`, `->` antes de `-`. */
const SINAIS = [
  '<<=', '...',
  '->', '::', '==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=',
  '&=', '|=', '^=', '<<',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}',
  '&', '|', '^', '~', '@',
];

export class ErroDeLeitura extends Error {
  constructor(public ini: number, public fim: number, mensagem: string) { super(mensagem); }
}

export interface Leitura {
  pecas: Peca[];
  /**
   * Os erros que não param a leitura. O texto sem aspas de fechamento acaba
   * no fim da linha, e o `javac` continua dali.
   */
  erros: ErroDeLeitura[];
}

export function lerPecas(fonte: string): Leitura {
  const pecas: Peca[] = [];
  const erros: ErroDeLeitura[] = [];
  let i = 0;
  const n = fonte.length;

  const pularBranco = () => {
    for (;;) {
      while (i < n && /\s/.test(fonte[i])) i++;
      if (fonte.startsWith('//', i)) {
        while (i < n && fonte[i] !== '\n') i++;
        continue;
      }
      if (fonte.startsWith('/*', i)) {
        const ini = i;
        const f = fonte.indexOf('*/', i + 2);
        if (f < 0) {
          erros.push(new ErroDeLeitura(ini, ini + 2, 'unclosed comment'));
          i = n;
          return;
        }
        i = f + 2;
        continue;
      }
      break;
    }
  };

  while (true) {
    pularBranco();
    if (i >= n) break;
    const p = lerUmaPeca();
    if (p) pecas.push(p);
  }
  pecas.push({ t: 'fim', v: '', ini: n, fim: n });
  return { pecas, erros };

  function lerUmaPeca(): Peca | null {
    const c = fonte[i];
    const ini = i;
    if (c === '"') {
      if (fonte.startsWith('"""', i)) return lerBloco(ini);
      return lerTexto(ini);
    }
    if (c === '\'') return lerChar(ini);
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(fonte[i + 1] ?? ''))) return lerNumero(ini);
    if (/[A-Za-z_$À-ɏ]/.test(c)) {
      while (i < n && /[A-Za-z0-9_$À-ɏ]/.test(fonte[i])) i++;
      const v = fonte.slice(ini, i);
      return { t: CHAVES.has(v) ? 'chave' : 'id', v, ini, fim: i };
    }
    const sinal = SINAIS.find(s => fonte.startsWith(s, i));
    if (!sinal) {
      erros.push(new ErroDeLeitura(i, i + 1, `illegal character: '${c === '\\' ? '\\\\' : c}'`));
      i++;
      return null;
    }
    i += sinal.length;
    return { t: 'sinal', v: sinal, ini, fim: i };
  }

  function lerNumero(ini: number): Peca {
    if (fonte[i] === '0' && /[xXbB]/.test(fonte[i + 1] ?? '')) {
      const hex = /[xX]/.test(fonte[i + 1]);
      i += 2;
      const dig = hex ? /[0-9a-fA-F_]/ : /[01_]/;
      while (i < n && dig.test(fonte[i])) i++;
      const v = fonte.slice(ini, i);
      const l = /[lL]/.test(fonte[i] ?? '');
      if (l) i++;
      return { t: 'int', v, ini, fim: i, sufixo: l ? 'l' : undefined };
    }
    let real = false;
    while (i < n && /[0-9_]/.test(fonte[i])) i++;
    if (fonte[i] === '.' && /[0-9]/.test(fonte[i + 1] ?? '')) {
      real = true;
      i++;
      while (i < n && /[0-9_]/.test(fonte[i])) i++;
    } else if (fonte[i] === '.' && !/[A-Za-z_.]/.test(fonte[i + 1] ?? '')) {
      /* `1.` é um double em Java. */
      real = true;
      i++;
    }
    if ((fonte[i] === 'e' || fonte[i] === 'E') && /[0-9+-]/.test(fonte[i + 1] ?? '')) {
      real = true;
      i++;
      if (fonte[i] === '+' || fonte[i] === '-') i++;
      while (i < n && /[0-9]/.test(fonte[i])) i++;
    }
    const corpo = fonte.slice(ini, i);
    const s = (fonte[i] ?? '').toLowerCase();
    if (s === 'f' || s === 'd') {
      i++;
      return { t: 'real', v: corpo, ini, fim: i, sufixo: s };
    }
    if (real) return { t: 'real', v: corpo, ini, fim: i };
    if (s === 'l') {
      i++;
      return { t: 'int', v: corpo, ini, fim: i, sufixo: 'l' };
    }
    return { t: 'int', v: corpo, ini, fim: i };
  }

  function escape(): string {
    /* `i` está na barra. */
    const e = fonte[i + 1];
    const ini = i;
    i += 2;
    switch (e) {
      case 'n': return '\n';
      case 't': return '\t';
      case 'r': return '\r';
      case 'b': return '\b';
      case 'f': return '\f';
      case 's': return ' ';
      case '\\': return '\\';
      case '"': return '"';
      case '\'': return '\'';
      case 'u': {
        while (fonte[i] === 'u') i++;
        const h = fonte.slice(i, i + 4);
        if (!/^[0-9a-fA-F]{4}$/.test(h)) {
          erros.push(new ErroDeLeitura(ini, i, 'illegal unicode escape'));
          return '';
        }
        i += 4;
        return String.fromCharCode(parseInt(h, 16));
      }
      default:
        if (e !== undefined && /[0-7]/.test(e)) {
          let o = e;
          const max = e <= '3' ? 3 : 2;
          while (o.length < max && /[0-7]/.test(fonte[i] ?? '')) o += fonte[i++];
          return String.fromCharCode(parseInt(o, 8));
        }
        erros.push(new ErroDeLeitura(ini + 1, ini + 2, 'illegal escape character in string literal'));
        return '';
    }
  }

  function lerTexto(ini: number): Peca {
    i++;
    let valor = '';
    while (true) {
      if (i >= n || fonte[i] === '\n') {
        erros.push(new ErroDeLeitura(ini, ini + 1, 'unclosed string literal'));
        break;
      }
      const ch = fonte[i];
      if (ch === '"') { i++; break; }
      if (ch === '\\') { valor += escape(); continue; }
      valor += ch;
      i++;
    }
    return { t: 'texto', v: fonte.slice(ini, i), ini, fim: i, valor };
  }

  /* O bloco de texto: `"""`, quebra de linha, o texto, e `"""`. O recuo
     comum de todas as linhas (incluindo a do fecho) sai. */
  function lerBloco(ini: number): Peca {
    i += 3;
    while (i < n && (fonte[i] === ' ' || fonte[i] === '\t')) i++;
    if (fonte[i] !== '\n') {
      erros.push(new ErroDeLeitura(ini, ini + 3, 'illegal text block open delimiter sequence, missing line terminator'));
    } else i++;
    const f = fonte.indexOf('"""', i);
    if (f < 0) {
      erros.push(new ErroDeLeitura(ini, ini + 3, 'unclosed text block'));
      i = n;
      return { t: 'texto', v: fonte.slice(ini), ini, fim: n, valor: '' };
    }
    const bruto = fonte.slice(i, f);
    i = f + 3;
    const linhas = bruto.split('\n');
    const significativas = linhas.filter((l, k) => l.trim() !== '' || k === linhas.length - 1);
    const recuo = Math.min(...significativas.map(l => (l.trim() === '' ? l.length : l.length - l.trimStart().length)));
    const valorBruto = linhas.map(l => l.slice(Math.min(recuo, l.length - l.trimStart().length)).replace(/[ \t]+$/, '')).join('\n');
    /* Os escapes do bloco são os do texto comum, mais a barra no fim da
       linha, que junta a linha com a seguinte. */
    const mapa: Record<string, string> = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', s: ' ', '\\': '\\', '"': '"', '\'': '\'', '\n': '' };
    let valor = '';
    for (let k = 0; k < valorBruto.length; k++) {
      if (valorBruto[k] === '\\') {
        valor += mapa[valorBruto[k + 1]] ?? '';
        k++;
        continue;
      }
      valor += valorBruto[k];
    }
    return { t: 'texto', v: fonte.slice(ini, i), ini, fim: i, valor };
  }

  function lerChar(ini: number): Peca {
    i++;
    if (fonte[i] === '\'') {
      erros.push(new ErroDeLeitura(ini, ini + 1, 'empty character literal'));
      i++;
      return { t: 'char', v: fonte.slice(ini, i), ini, fim: i, valor: '\0' };
    }
    if (i >= n || fonte[i] === '\n') {
      erros.push(new ErroDeLeitura(ini, ini + 1, 'illegal line end in character literal'));
      return { t: 'char', v: fonte.slice(ini, i), ini, fim: i, valor: '\0' };
    }
    const valor = fonte[i] === '\\' ? escape() : fonte[i++];
    if (fonte[i] !== '\'') {
      erros.push(new ErroDeLeitura(ini, ini + 1, 'unclosed character literal'));
      return { t: 'char', v: fonte.slice(ini, i), ini, fim: i, valor };
    }
    i++;
    return { t: 'char', v: fonte.slice(ini, i), ini, fim: i, valor };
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

/**
 * O erro como o `javac` o escreve: o cabeçalho, a linha do arquivo e o `^`
 * embaixo da coluna. A linha que está além do fim do arquivo não se desenha,
 * como no "reached end of file while parsing".
 */
export function diagnosticoDoJavac(arquivo: string, fonte: string, pos: number, tipo: 'error' | 'warning', mensagem: string): string {
  const { linha, coluna } = linhaEColuna(fonte, pos);
  const [cabeca, ...resto] = mensagem.split('\n');
  const linhas = fonte.split('\n');
  const texto = linhas[linha - 1];
  const partes = [`${arquivo}:${linha}: ${tipo}: ${cabeca}`];
  if (texto !== undefined && texto !== '' && !(linha === linhas.length && texto === '')) {
    partes.push(texto, `${texto.slice(0, coluna - 1).replace(/[^\t]/g, ' ')}^`);
  }
  partes.push(...resto);
  return partes.join('\n');
}
