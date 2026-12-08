/**
 * O léxico do C# da plataforma.
 *
 * Lê o texto e devolve as peças, cada uma com o ponto do arquivo em que
 * começa e termina — é desse ponto que sai a linha e a coluna das mensagens,
 * e elas precisam bater com as do `dotnet build` de verdade, que escreve
 * `Program.cs(3,15): error CS0029: ...`.
 *
 * O que o C# tem e as outras três linguagens não tinham:
 *
 * - **O ponto e vírgula termina a instrução**, e a quebra de linha não diz
 *   nada. É por isso que o léxico não guarda quebra, ao contrário do de
 *   Kotlin e do de Swift.
 * - **O texto interpolado tem formato**: `$"{preco:F2}"` e `$"{nome,10}"`.
 *   A expressão de dentro acaba no `}`, no `:` ou na `,` que não estão dentro
 *   de parêntese, colchete ou chave — é a regra do compilador, e é por ela
 *   que o `?:` dentro de interpolação precisa de parênteses.
 * - **O texto literal** (`@"C:\pasta"`) não tem escape, e as aspas se dobram.
 * - **O número diz o tipo pelo sufixo**: `10m` é `decimal`, `10L` é `long`,
 *   `10f` é `float`, `10d` é `double`. Sem sufixo, `10` é `int` e `10.0` é
 *   `double` — e é o `m` esquecido que faz `decimal preco = 10.5;` não
 *   compilar.
 * - **A diretiva** (`#nullable enable`, `#region`) ocupa a linha inteira, e
 *   o léxico a guarda à parte: ela não é instrução.
 */

export type TipoDePeca = 'id' | 'chave' | 'int' | 'real' | 'char' | 'texto' | 'sinal' | 'fim';

export interface Peca {
  t: TipoDePeca;
  /** O texto da peça como foi escrito; no texto com interpolação, vazio. */
  v: string;
  ini: number;
  fim: number;
  /** Só no número: o sufixo, em minúscula (`m`, `l`, `f`, `d`, `u`, `ul`). */
  sufixo?: string;
  /** Só no texto: o valor sem as aspas e com os escapes resolvidos. */
  valor?: string;
  /** Só no texto interpolado: as partes fixas e as expressões de dentro. */
  partes?: ParteInterpolada[];
}

export type ParteInterpolada =
  | string
  | { pecas: Peca[]; alinhamento?: Peca[]; formato?: string; ini: number; fim: number };

/* As palavras reservadas de verdade. As contextuais (`var`, `get`, `set`,
   `init`, `value`, `record`, `async`, `await`, `required`, `nameof`, `when`,
   `where`, `dynamic`...) só são palavra-chave em certos lugares, e podem
   ser nome de variável. */
const CHAVES = new Set([
  'abstract', 'as', 'base', 'bool', 'break', 'byte', 'case', 'catch', 'char', 'checked', 'class', 'const',
  'continue', 'decimal', 'default', 'delegate', 'do', 'double', 'else', 'enum', 'event', 'explicit',
  'extern', 'false', 'finally', 'fixed', 'float', 'for', 'foreach', 'goto', 'if', 'implicit', 'in', 'int',
  'interface', 'internal', 'is', 'lock', 'long', 'namespace', 'new', 'null', 'object', 'operator', 'out',
  'override', 'params', 'private', 'protected', 'public', 'readonly', 'ref', 'return', 'sbyte', 'sealed',
  'short', 'sizeof', 'stackalloc', 'static', 'string', 'struct', 'switch', 'this', 'throw', 'true', 'try',
  'typeof', 'uint', 'ulong', 'unchecked', 'unsafe', 'ushort', 'using', 'virtual', 'void', 'volatile',
  'while',
]);

export const ehChave = (p: string) => CHAVES.has(p);

/* Do mais longo para o mais curto: `??=` antes de `??`, `<<=` antes de `<<`.
   O `>>` não é peça: ele é lido como dois `>` colados, senão
   `List<List<int>>` fecharia os dois genéricos com uma peça só. */
const SINAIS = [
  '??=', '<<=', '...',
  '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.', '++', '--', '+=', '-=', '*=', '/=', '%=',
  '&=', '|=', '^=', '<<', '::',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '?', ':', ';', ',', '.', '(', ')', '[', ']', '{', '}',
  '&', '|', '^', '~',
];

export class ErroDeLeitura extends Error {
  constructor(public ini: number, public fim: number, public codigo: string, mensagem: string) { super(mensagem); }
}

export interface Leitura {
  pecas: Peca[];
  /** As diretivas (`#nullable enable`), com o ponto em que começam. */
  diretivas: { texto: string; ini: number }[];
  /**
   * Os erros que não param a leitura. O texto sem aspas de fechamento acaba
   * no fim da linha, e o compilador continua dali — por isso ele mostra dois
   * erros, o CS1010 e o da linha seguinte, e o simulador também.
   */
  erros: ErroDeLeitura[];
}

export function lerPecas(fonte: string): Leitura {
  const pecas: Peca[] = [];
  const diretivas: { texto: string; ini: number }[] = [];
  const erros: ErroDeLeitura[] = [];
  let i = 0;
  const n = fonte.length;
  /* A diretiva só vale no começo da linha, com espaço antes no máximo. */
  let comecoDeLinha = true;

  const pularBranco = () => {
    for (;;) {
      while (i < n && /\s/.test(fonte[i])) {
        if (fonte[i] === '\n') comecoDeLinha = true;
        i++;
      }
      if (fonte.startsWith('//', i)) {
        while (i < n && fonte[i] !== '\n') i++;
        continue;
      }
      if (fonte.startsWith('/*', i)) {
        const ini = i;
        const f = fonte.indexOf('*/', i + 2);
        if (f < 0) throw new ErroDeLeitura(ini, ini + 2, 'CS1035', "Final do arquivo encontrado. '*/' esperado");
        i = f + 2;
        continue;
      }
      if (fonte[i] === '#' && comecoDeLinha) {
        const ini = i;
        while (i < n && fonte[i] !== '\n') i++;
        diretivas.push({ texto: fonte.slice(ini, i).trim(), ini });
        continue;
      }
      break;
    }
  };

  while (true) {
    pularBranco();
    if (i >= n) break;
    comecoDeLinha = false;
    pecas.push(lerUmaPeca());
  }
  pecas.push({ t: 'fim', v: '', ini: n, fim: n });
  return { pecas, diretivas, erros };

  function lerUmaPeca(): Peca {
    const c = fonte[i];
    const ini = i;
    if (c === '$' || (c === '@' && fonte[i + 1] === '$')) {
      if (fonte[i + 1] === '"' || fonte.startsWith('@"', i + 1) || fonte.startsWith('$"', i + 1)) {
        const literal = fonte.slice(i, i + 3).includes('@');
        i += literal ? 2 : 1;
        return lerInterpolado(ini, literal);
      }
    }
    if (c === '@' && fonte[i + 1] === '"') {
      i++;
      return lerLiteral(ini);
    }
    if (c === '"') {
      if (fonte.startsWith('"""', i)) return lerBruto(ini);
      return lerTexto(ini);
    }
    if (c === '\'') return lerChar(ini);
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(fonte[i + 1] ?? ''))) return lerNumero(ini);
    if (/[A-Za-z_@]/.test(c)) {
      /* `@class` é o nome `class`: o `@` desliga a palavra reservada. */
      const verbatim = c === '@';
      if (verbatim) i++;
      const ini2 = i;
      while (i < n && /[A-Za-z0-9_]/.test(fonte[i])) i++;
      const v = fonte.slice(ini2, i);
      if (!v) throw new ErroDeLeitura(ini, ini + 1, 'CS1646', 'Palavra-chave, identificador ou cadeia de caracteres esperado após especificador textual: @');
      return { t: !verbatim && CHAVES.has(v) ? 'chave' : 'id', v, ini, fim: i };
    }
    const sinal = SINAIS.find(s => fonte.startsWith(s, i));
    if (!sinal) throw new ErroDeLeitura(i, i + 1, 'CS1056', `Caractere inesperado "${c}"`);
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
      return { t: 'int', v, ini, fim: i, sufixo: sufixoInteiro() };
    }
    let real = false;
    while (i < n && /[0-9_]/.test(fonte[i])) i++;
    if (fonte[i] === '.' && /[0-9]/.test(fonte[i + 1] ?? '')) {
      real = true;
      i++;
      while (i < n && /[0-9_]/.test(fonte[i])) i++;
    }
    if ((fonte[i] === 'e' || fonte[i] === 'E') && /[0-9+-]/.test(fonte[i + 1] ?? '')) {
      real = true;
      i++;
      if (fonte[i] === '+' || fonte[i] === '-') i++;
      while (i < n && /[0-9]/.test(fonte[i])) i++;
    }
    const corpo = fonte.slice(ini, i);
    const s = (fonte[i] ?? '').toLowerCase();
    if (s === 'm' || s === 'f' || s === 'd') {
      i++;
      return { t: 'real', v: corpo, ini, fim: i, sufixo: s };
    }
    if (real) return { t: 'real', v: corpo, ini, fim: i };
    return { t: 'int', v: corpo, ini, fim: i, sufixo: sufixoInteiro() };
  }

  function sufixoInteiro(): string | undefined {
    const a = (fonte[i] ?? '').toLowerCase();
    const b = (fonte[i + 1] ?? '').toLowerCase();
    if ((a === 'u' && b === 'l') || (a === 'l' && b === 'u')) { i += 2; return 'ul'; }
    if (a === 'u' || a === 'l') { i++; return a; }
    return undefined;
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
      case '0': return '\0';
      case 'a': return '\x07';
      case 'b': return '\b';
      case 'f': return '\f';
      case 'v': return '\v';
      case 'e': return '\x1b';
      case '\\': return '\\';
      case '"': return '"';
      case '\'': return '\'';
      case 'u': {
        const h = fonte.slice(i, i + 4);
        if (!/^[0-9a-fA-F]{4}$/.test(h)) throw new ErroDeLeitura(ini, i, 'CS1009', 'Sequência de escape não reconhecida');
        i += 4;
        return String.fromCharCode(parseInt(h, 16));
      }
      case 'x': {
        let h = '';
        while (h.length < 4 && /[0-9a-fA-F]/.test(fonte[i] ?? '')) h += fonte[i++];
        if (!h) throw new ErroDeLeitura(ini, i, 'CS1009', 'Sequência de escape não reconhecida');
        return String.fromCharCode(parseInt(h, 16));
      }
      default:
        throw new ErroDeLeitura(ini, i, 'CS1009', 'Sequência de escape não reconhecida');
    }
  }

  function lerTexto(ini: number): Peca {
    i++;
    let valor = '';
    while (true) {
      if (i >= n || fonte[i] === '\n') {
        erros.push(new ErroDeLeitura(ini, ini + 1, 'CS1010', 'Newline em constante'));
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

  /* `@"C:\pasta"`: sem escape, aspas dobradas, e pode quebrar linha. */
  function lerLiteral(ini: number): Peca {
    i++;
    let valor = '';
    while (true) {
      if (i >= n) throw new ErroDeLeitura(ini, ini + 1, 'CS1039', 'Literal de cadeia de caracteres não finalizado');
      if (fonte[i] === '"') {
        if (fonte[i + 1] === '"') { valor += '"'; i += 2; continue; }
        i++;
        break;
      }
      valor += fonte[i++];
    }
    return { t: 'texto', v: fonte.slice(ini, i), ini, fim: i, valor };
  }

  /* O texto bruto do C# 11: `"""` em linhas próprias, e o recuo da linha do
     fecho sai de todas as linhas. */
  function lerBruto(ini: number): Peca {
    let aspas = 0;
    while (fonte[i] === '"') { aspas++; i++; }
    const fecho = '"'.repeat(aspas);
    const f = fonte.indexOf(fecho, i);
    if (f < 0) throw new ErroDeLeitura(ini, ini + aspas, 'CS8997', 'Literal de cadeia de caracteres não terminada.');
    let corpo = fonte.slice(i, f);
    i = f + aspas;
    if (corpo.includes('\n')) {
      corpo = corpo.replace(/^[ \t]*\n/, '');
      const ultima = corpo.lastIndexOf('\n');
      const recuo = corpo.slice(ultima + 1);
      corpo = corpo.slice(0, ultima).split('\n').map(l => (l.startsWith(recuo) ? l.slice(recuo.length) : l.trimStart())).join('\n');
    }
    return { t: 'texto', v: fonte.slice(ini, i), ini, fim: i, valor: corpo };
  }

  function lerChar(ini: number): Peca {
    i++;
    let valor: string;
    if (fonte[i] === '\\') valor = escape();
    else if (fonte[i] === '\'' || fonte[i] === '\n' || i >= n) throw new ErroDeLeitura(ini, i + 1, 'CS1011', 'Literal de caractere vazio');
    else valor = fonte[i++];
    if (fonte[i] !== '\'') throw new ErroDeLeitura(ini, i, 'CS1012', 'Número excessivo de caracteres no literal de caractere');
    i++;
    return { t: 'char', v: fonte.slice(ini, i), ini, fim: i, valor };
  }

  /*
    O texto interpolado. A expressão de dentro é lida com o próprio léxico,
    até o `}`, o `:` ou a `,` que estão no nível de fora — contando os
    parênteses, colchetes e chaves que se abrem no meio. As chaves dobradas
    (`{{`) são uma chave de texto.
  */
  function lerInterpolado(ini: number, literal: boolean): Peca {
    i++;
    const partes: ParteInterpolada[] = [];
    let atual = '';
    while (true) {
      if (i >= n || (!literal && fonte[i] === '\n')) throw new ErroDeLeitura(ini, ini + 2, 'CS1010', 'Newline em constante');
      const ch = fonte[i];
      if (ch === '"') {
        if (literal && fonte[i + 1] === '"') { atual += '"'; i += 2; continue; }
        i++;
        break;
      }
      if (ch === '{' && fonte[i + 1] === '{') { atual += '{'; i += 2; continue; }
      if (ch === '}' && fonte[i + 1] === '}') { atual += '}'; i += 2; continue; }
      if (ch === '}') throw new ErroDeLeitura(i, i + 1, 'CS8086', "Um caractere '}' deve ter escape (dobrando-o) em uma cadeia de caracteres interpolada.");
      if (ch === '{') {
        partes.push(atual);
        atual = '';
        const abre = i;
        i++;
        const lerAte = (paradas: string[]): Peca[] => {
          const r: Peca[] = [];
          let nivel = 0;
          while (true) {
            pularBranco();
            if (i >= n) throw new ErroDeLeitura(ini, ini + 2, 'CS1010', 'Newline em constante');
            if (nivel === 0 && paradas.includes(fonte[i])) break;
            const p = lerUmaPeca();
            if (p.t === 'sinal' && ['(', '[', '{'].includes(p.v)) nivel++;
            if (p.t === 'sinal' && [')', ']', '}'].includes(p.v)) nivel--;
            r.push(p);
          }
          r.push({ t: 'fim', v: '', ini: i, fim: i });
          return r;
        };
        const pecasDaExpr = lerAte(['}', ':', ',']);
        let alinhamento: Peca[] | undefined;
        let formato: string | undefined;
        if (fonte[i] === ',') {
          i++;
          alinhamento = lerAte(['}', ':']);
        }
        if (fonte[i] === ':') {
          i++;
          const f = fonte.indexOf('}', i);
          if (f < 0) throw new ErroDeLeitura(ini, ini + 2, 'CS1010', 'Newline em constante');
          formato = fonte.slice(i, f);
          i = f;
        }
        i++;
        partes.push({ pecas: pecasDaExpr, alinhamento, formato, ini: abre, fim: i });
        continue;
      }
      if (ch === '\\' && !literal) { atual += escape(); continue; }
      atual += ch;
      i++;
    }
    partes.push(atual);
    return { t: 'texto', v: '', ini, fim: i, partes };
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
