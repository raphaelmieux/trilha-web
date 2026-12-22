/**
 * O léxico e o pré-processador do simulador de C da CC-SI001.
 *
 * Cada pedaço guarda o arquivo, a linha e a coluna de onde veio, porque as
 * mensagens do gcc apontam para o lugar escrito, com a linha copiada embaixo
 * e o acento circunflexo debaixo do começo. O pedaço que nasce de uma macro
 * fica com o lugar de quem a usou, que é onde o gcc também aponta primeiro.
 *
 * O pré-processador faz o pedaço que a vereda ensina: `#include` com aspas
 * (o cabeçalho do projeto) e com sinais de menor e maior (os da biblioteca,
 * que aqui não têm texto: o analisador sabe o que cada um declara),
 * `#define` de valor e de função simples, e as guardas de inclusão com
 * `#ifndef`, `#ifdef`, `#else` e `#endif`, e o `#pragma once`.
 */

export type TipoDePedaco = 'id' | 'num' | 'str' | 'chr' | 'op' | 'fim';

export interface Pedaco {
  t: TipoDePedaco;
  v: string;
  arq: string;
  lin: number;
  col: number;
  /** Quantas colunas o pedaço ocupa na linha: é o que o gcc sublinha com til. */
  larg: number;
  /** O pedaço é o primeiro da linha dele, que é o que separa uma diretiva. */
  inicioDeLinha?: boolean;
}

/** O que o gcc escreve quando o programa não compila, antes de qualquer outra coisa. */
export interface Diagnostico {
  arq: string;
  lin: number;
  col: number;
  larg: number;
  tipo: 'error' | 'warning' | 'note' | 'fatal error';
  msg: string;
  /** A função em que ele caiu: o gcc abre um cabeçalho "In function" para cada uma. */
  funcao?: string | null;
  /** Avisos que só saem no fim da função (variável sem uso), na ordem do gcc. */
  noFim?: boolean;
  /** O que o gcc sugere escrever no lugar, na linha embaixo do acento. */
  conserto?: { col: number; texto: string };
  /** A linha seguinte, sublinhada com til: é onde o ponto e vírgula que falta seria lido. */
  proxima?: { lin: number; col: number; larg: number };
  /** Outros pedaços da mesma linha, sublinhados com til (o argumento de um formato). */
  faixas?: { col: number; larg: number }[];
  /** Os rótulos pendurados embaixo, como o tipo que o formato pede e o que veio. */
  rotulos?: { col: number; texto: string }[];
  /** A linha que o gcc propõe acrescentar no topo do arquivo, como o `#include`. */
  incluirNoTopo?: string;
  /** Sem a linha do código embaixo: o "each undeclared identifier" não a mostra. */
  semLinha?: boolean;
  /** A linha do código sem o acento embaixo: o g++ faz isso quando não sabe onde a expressão está. */
  semMarca?: boolean;
  /**
   * O cabeçalho que o g++ escreve antes, por inteiro: "In member function
   * ‘void Unidade::mostrar()’", "In instantiation of …". Em C é só o nome
   * da função, em `funcao`; em C++ ele carrega o tipo e a classe.
   */
  contexto?: string;
  /** Linhas que o g++ escreve antes do diagnóstico, como o "In file included from". */
  antes?: string;
  /** A linha que vem logo depois do cabeçalho de contexto: o "required from here" de um modelo. */
  depoisDoContexto?: string;
  /** O lugar é dentro de um cabeçalho da biblioteca: o texto da linha vem aqui, porque a pasta não o tem. */
  linhaDoCabecalho?: string;
}

export class ErroDeCompilacao extends Error {
  constructor(public diag: Diagnostico) { super(diag.msg); }
}

/** O que existe em C e o simulador não tem: sai em português, como limite dele. */
export class ForaDoSimulador extends Error {}

const OPS = [
  '<<=', '>>=', '...', '->', '++', '--', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||',
  '+=', '-=', '*=', '/=', '%=', '&=', '^=', '|=', '##',
  '+', '-', '*', '/', '%', '<', '>', '=', '!', '~', '&', '|', '^', '?', ':', ';', ',', '.',
  '(', ')', '[', ']', '{', '}', '#',
];

/** Em C++ o `::` é um pedaço só; em C, dois-pontos seguidos são dois. */
const OPS_CPP = ['::', ...OPS];

/**
 * Os pedaços de um arquivo, sem pré-processar. Com `cpp`, é o léxico do g++:
 * o `::` é um pedaço, e o apóstrofo entre dígitos (`100'000`) separa casas
 * do número em vez de abrir um caractere.
 */
export function picotar(arq: string, fonte: string, cpp = false): Pedaco[] {
  const ops = cpp ? OPS_CPP : OPS;
  const r: Pedaco[] = [];
  let i = 0, lin = 1, col = 1, inicio = true;
  const n = fonte.length;
  const avanca = (k: number) => {
    for (let j = 0; j < k; j++) {
      if (fonte[i] === '\n') { lin++; col = 1; inicio = true; } else col++;
      i++;
    }
  };
  while (i < n) {
    const c = fonte[i];
    if (c === '\\' && fonte[i + 1] === '\n') { i += 2; lin++; col = 1; continue; }
    if (c === '\n') { avanca(1); continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '\f' || c === '\v') { avanca(1); continue; }
    if (c === '/' && fonte[i + 1] === '/') { while (i < n && fonte[i] !== '\n') avanca(1); continue; }
    if (c === '/' && fonte[i + 1] === '*') {
      const l0 = lin, c0 = col;
      avanca(2);
      while (i < n && !(fonte[i] === '*' && fonte[i + 1] === '/')) avanca(1);
      if (i >= n) throw new ErroDeCompilacao({ arq, lin: l0, col: c0, larg: 1, tipo: 'error', msg: 'unterminated comment' });
      avanca(2);
      continue;
    }
    const p0 = { arq, lin, col, inicioDeLinha: inicio };
    inicio = false;
    if (/[A-Za-z_]/.test(c)) {
      let j = i;
      while (j < n && /[A-Za-z0-9_]/.test(fonte[j])) j++;
      const v = fonte.slice(i, j);
      r.push({ t: 'id', v, ...p0, larg: v.length });
      avanca(j - i);
      continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(fonte[i + 1] ?? ''))) {
      let j = i;
      if (c === '0' && /[xX]/.test(fonte[i + 1] ?? '')) { j += 2; while (j < n && /[0-9a-fA-F]/.test(fonte[j])) j++; }
      else {
        while (j < n && (/[0-9.]/.test(fonte[j]) || (cpp && fonte[j] === '\'' && /[0-9]/.test(fonte[j - 1]) && /[0-9]/.test(fonte[j + 1] ?? '')))) j++;
        if (/[eE]/.test(fonte[j] ?? '') && /[-+0-9]/.test(fonte[j + 1] ?? '')) { j += 2; while (j < n && /[0-9]/.test(fonte[j])) j++; }
      }
      while (j < n && /[uUlLfF]/.test(fonte[j])) j++;
      const v = fonte.slice(i, j);
      r.push({ t: 'num', v, ...p0, larg: v.length });
      avanca(j - i);
      continue;
    }
    if (c === '"' || c === '\'') {
      let j = i + 1;
      while (j < n && fonte[j] !== c && fonte[j] !== '\n') { if (fonte[j] === '\\') j++; j++; }
      if (fonte[j] !== c) {
        const msg = c === '"' ? 'missing terminating " character' : 'missing terminating \' character';
        throw new ErroDeCompilacao({ arq, lin, col, larg: j - i, tipo: 'error', msg });
      }
      const v = fonte.slice(i, j + 1);
      r.push({ t: c === '"' ? 'str' : 'chr', v, ...p0, larg: v.length });
      avanca(j + 1 - i);
      continue;
    }
    const op = ops.find(o => fonte.startsWith(o, i));
    if (!op) throw new ErroDeCompilacao({ arq, lin, col, larg: 1, tipo: 'error', msg: `stray ‘${c}’ in program` });
    r.push({ t: 'op', v: op, ...p0, larg: op.length });
    avanca(op.length);
  }
  r.push({ t: 'fim', v: '', arq, lin, col, larg: 0 });
  return r;
}

/** As macros que os cabeçalhos da biblioteca trazem, e só quando eles são incluídos. */
const MACROS_DA_BIBLIOTECA: Record<string, Record<string, string>> = {
  'stdio.h': { NULL: '((void *)0)', EOF: '(-1)' },
  'stdlib.h': { NULL: '((void *)0)', EXIT_SUCCESS: '0', EXIT_FAILURE: '1', RAND_MAX: '2147483647' },
  'string.h': { NULL: '((void *)0)' },
  'stddef.h': { NULL: '((void *)0)' },
  'stdbool.h': { bool: '_Bool', true: '1', false: '0' },
  'limits.h': { INT_MAX: '2147483647', INT_MIN: '(-2147483647 - 1)', CHAR_MAX: '127', LONG_MAX: '9223372036854775807L', UINT_MAX: '4294967295U' },
};

export const CABECALHOS_DA_BIBLIOTECA = ['stdio.h', 'stdlib.h', 'string.h', 'stddef.h', 'stdbool.h', 'limits.h', 'ctype.h', 'math.h', 'stdint.h'];

/**
 * Os cabeçalhos do g++ que o simulador de C++ da CC-SI002 conhece. Os de C
 * continuam valendo em C++, com e sem o `c` na frente, e o `NULL` deles é o
 * `__null` do g++, que é o zero que vira ponteiro.
 */
export const CABECALHOS_CPP = [
  'iostream', 'fstream', 'string', 'vector', 'map', 'set', 'memory', 'algorithm', 'numeric', 'chrono', 'iomanip',
  'utility', 'stdexcept', 'cmath', 'cstdlib', 'cstdio', 'climits', 'cstddef', 'cstdint', 'cctype', 'cstring',
  ...CABECALHOS_DA_BIBLIOTECA,
];

const MACROS_CPP: Record<string, Record<string, string>> = {
  cstdlib: { EXIT_SUCCESS: '0', EXIT_FAILURE: '1', RAND_MAX: '2147483647', NULL: '__null' },
  cstdio: { EOF: '(-1)', NULL: '__null' },
  cstddef: { NULL: '__null' },
  cstring: { NULL: '__null' },
  climits: MACROS_DA_BIBLIOTECA['limits.h'],
  cmath: { M_PI: '3.14159265358979323846' },
  'math.h': { M_PI: '3.14159265358979323846' },
  'stdlib.h': { ...MACROS_DA_BIBLIOTECA['stdlib.h'], NULL: '__null' },
  'stdio.h': { ...MACROS_DA_BIBLIOTECA['stdio.h'], NULL: '__null' },
};

interface Macro { params?: string[]; corpo: Pedaco[] }

export interface Preprocessado {
  pedacos: Pedaco[];
  /** Os cabeçalhos da biblioteca incluídos, de onde o analisador tira o que está declarado. */
  bibliotecas: Set<string>;
  /** Onde cada cabeçalho da biblioteca foi incluído pela primeira vez: é a linha que o "In file included from" cita. */
  incluidoEm: Map<string, { arq: string; lin: number }>;
}

/**
 * O arquivo depois do pré-processador: os cabeçalhos do projeto colados no
 * lugar do `#include`, as macros trocadas, e as linhas que um `#ifndef` pulou
 * fora. `pasta` é o projeto inteiro, porque o `#include "lista.h"` vem dela.
 */
export function preprocessar(arq: string, pasta: Record<string, string>, cpp = false): Preprocessado {
  const cabecalhos = cpp ? CABECALHOS_CPP : CABECALHOS_DA_BIBLIOTECA;
  const bibliotecas = new Set<string>();
  const incluidoEm = new Map<string, { arq: string; lin: number }>();
  const macros = new Map<string, Macro>();
  const umaVez = new Set<string>();
  const saida: Pedaco[] = [];

  const incluir = (nome: string, pilha: string[]) => {
    if (umaVez.has(nome)) return;
    if (pilha.includes(nome)) throw new ForaDoSimulador(`O cabeçalho ${nome} se inclui de volta pelo caminho ${[...pilha, nome].join(' → ')}.`);
    const ps = picotar(nome, pasta[nome], cpp);
    const pulando: boolean[] = [];
    const ativo = () => pulando.every(p => !p);
    let i = 0;
    while (ps[i].t !== 'fim') {
      const p = ps[i];
      if (p.t === 'op' && p.v === '#' && p.inicioDeLinha) {
        const linha: Pedaco[] = [];
        let j = i + 1;
        while (ps[j].t !== 'fim' && !ps[j].inicioDeLinha) linha.push(ps[j++]);
        i = j;
        const dir = linha[0];
        if (!dir) continue;
        const resto = linha.slice(1);
        if (dir.v === 'ifndef' || dir.v === 'ifdef') {
          const def = macros.has(resto[0]?.v ?? '');
          pulando.push(dir.v === 'ifndef' ? def : !def);
          continue;
        }
        if (dir.v === 'else') { pulando[pulando.length - 1] = !pulando[pulando.length - 1]; continue; }
        if (dir.v === 'endif') { pulando.pop(); continue; }
        if (!ativo()) continue;
        if (dir.v === 'pragma') { if (resto[0]?.v === 'once') umaVez.add(nome); continue; }
        if (dir.v === 'define') {
          const nomeM = resto[0];
          if (!nomeM || nomeM.t !== 'id') throw new ErroDeCompilacao({ arq: dir.arq, lin: dir.lin, col: dir.col, larg: dir.larg, tipo: 'error', msg: 'macro names must be identifiers' });
          const colada = resto[1] && resto[1].v === '(' && resto[1].col === nomeM.col + nomeM.larg;
          if (colada) {
            const params: string[] = [];
            let k = 2;
            while (resto[k] && resto[k].v !== ')') { if (resto[k].t === 'id') params.push(resto[k].v); k++; }
            macros.set(nomeM.v, { params, corpo: resto.slice(k + 1) });
          } else macros.set(nomeM.v, { corpo: resto.slice(1) });
          continue;
        }
        if (dir.v === 'undef') { macros.delete(resto[0]?.v ?? ''); continue; }
        if (dir.v === 'include') {
          const alvo = resto[0];
          if (alvo?.t === 'str') {
            const caminho = alvo.v.slice(1, -1);
            const base = nome.includes('/') ? nome.slice(0, nome.lastIndexOf('/') + 1) : '';
            const achado = [base + caminho, caminho].find(c => c in pasta);
            if (!achado) {
              throw new ErroDeCompilacao({ arq: alvo.arq, lin: alvo.lin, col: alvo.col, larg: alvo.larg, tipo: 'fatal error', msg: `${caminho}: No such file or directory`, funcao: null });
            }
            incluir(achado, [...pilha, nome]);
            continue;
          }
          if (alvo?.v === '<') {
            let k = 1, h = '';
            while (resto[k] && resto[k].v !== '>') h += resto[k++].v;
            if (!cabecalhos.includes(h)) {
              throw new ErroDeCompilacao({ arq: alvo.arq, lin: alvo.lin, col: alvo.col, larg: resto.slice(0, k + 1).reduce((s, x) => s + x.larg, 0), tipo: 'fatal error', msg: `${h}: No such file or directory`, funcao: null });
            }
            bibliotecas.add(h);
            if (!incluidoEm.has(h)) incluidoEm.set(h, { arq: dir.arq, lin: dir.lin });
            for (const [m, v] of Object.entries((cpp ? MACROS_CPP[h] ?? (h.endsWith('.h') ? MACROS_DA_BIBLIOTECA[h] : undefined) : MACROS_DA_BIBLIOTECA[h]) ?? {})) {
              macros.set(m, { corpo: picotar(h, v, cpp).filter(x => x.t !== 'fim') });
            }
            continue;
          }
          continue;
        }
        throw new ForaDoSimulador(`A diretiva #${dir.v} não faz parte do simulador.`);
      }
      if (ativo()) saida.push(...expandir(p, ps, i, macros, k => { i = k; }));
      else i++;
    }
  };
  incluir(arq, []);
  saida.push({ t: 'fim', v: '', arq, lin: 1, col: 1, larg: 0 });
  return { pedacos: saida, bibliotecas, incluidoEm };
}

/** Troca a macro pelo corpo dela, com o lugar de quem a usou. */
function expandir(p: Pedaco, ps: Pedaco[], i: number, macros: Map<string, Macro>, ir: (k: number) => void, emUso: string[] = []): Pedaco[] {
  const m = p.t === 'id' ? macros.get(p.v) : undefined;
  if (!m || emUso.includes(p.v)) { ir(i + 1); return [p]; }
  const lugar = (x: Pedaco): Pedaco => ({ ...x, arq: p.arq, lin: p.lin, col: p.col, larg: p.larg, inicioDeLinha: false });
  if (!m.params) {
    ir(i + 1);
    const r: Pedaco[] = [];
    for (let k = 0; k < m.corpo.length;) r.push(...expandir(lugar(m.corpo[k]), m.corpo, k, macros, n => { k = n; }, [...emUso, p.v]).map(lugar));
    return r;
  }
  if (ps[i + 1]?.v !== '(') { ir(i + 1); return [p]; }
  const args: Pedaco[][] = [[]];
  let k = i + 2, prof = 0;
  for (; ps[k].t !== 'fim'; k++) {
    const v = ps[k].v;
    if (v === '(' ) prof++;
    if (v === ')') { if (prof === 0) break; prof--; }
    if (v === ',' && prof === 0) { args.push([]); continue; }
    args[args.length - 1].push(ps[k]);
  }
  ir(k + 1);
  const corpo: Pedaco[] = [];
  for (const x of m.corpo) {
    const idx = x.t === 'id' ? m.params.indexOf(x.v) : -1;
    if (idx >= 0) corpo.push(...(args[idx] ?? []));
    else corpo.push(lugar(x));
  }
  const r: Pedaco[] = [];
  for (let q = 0; q < corpo.length;) r.push(...expandir(corpo[q], corpo, q, macros, n => { q = n; }, [...emUso, p.v]));
  return r;
}
