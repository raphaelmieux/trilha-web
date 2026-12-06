/**
 * Os tipos do Kotlin da plataforma, como o analisador os enxerga.
 *
 * Três formas e uma saída de emergência:
 *
 * - `cls`: um tipo com nome — `Int`, `String`, `List<Membro>`, a classe de
 *   quem estuda. A interrogação mora no próprio tipo (`anulavel`), e não num
 *   embrulho por fora, porque é assim que o Kotlin a escreve e a imprime.
 * - `fun`: o tipo de uma função, com o receptor de `ColumnScope.() -> Unit`
 *   e a marca de `@Composable`, que no Compose é outro tipo.
 * - `var`: o parâmetro de tipo de uma assinatura genérica, o `T` de
 *   `fun <T> listOf(vararg elementos: T): List<T>`. Só existe dentro da
 *   inferência: depois dela, é trocado pelo tipo que o argumento deu.
 * - `dyn`: o que o analisador não conseguiu descobrir. Ele nunca gera erro,
 *   porque recusar um programa certo é pior do que deixar passar um errado —
 *   o errado ainda estoura ao rodar, e o certo recusado não tem conserto que
 *   a pessoa consiga achar. É a regra do simulador de Dart.
 */

export type Tipo =
  | { k: 'cls'; nome: string; args: Tipo[]; anulavel: boolean }
  | { k: 'fun'; params: Tipo[]; ret: Tipo; anulavel: boolean; receptor?: Tipo; composable?: boolean; suspensa?: boolean }
  | { k: 'var'; nome: string; anulavel: boolean }
  | { k: 'dyn' };

export const cls = (nome: string, args: Tipo[] = [], anulavel = false): Tipo => ({ k: 'cls', nome, args, anulavel });

export const DYN: Tipo = { k: 'dyn' };
export const INT = cls('kotlin.Int');
export const LONG = cls('kotlin.Long');
export const DOUBLE = cls('kotlin.Double');
export const FLOAT = cls('kotlin.Float');
export const BOOL = cls('kotlin.Boolean');
export const CHAR = cls('kotlin.Char');
export const STRING = cls('kotlin.String');
export const UNIT = cls('kotlin.Unit');
export const ANY = cls('kotlin.Any');
export const ANY_N = cls('kotlin.Any', [], true);
export const NOTHING = cls('kotlin.Nothing');
/** O tipo do `null` escrito: `Nothing?`, que cabe em qualquer tipo com interrogação. */
export const NULO = cls('kotlin.Nothing', [], true);

export const NUMERICOS = ['kotlin.Int', 'kotlin.Long', 'kotlin.Double', 'kotlin.Float', 'kotlin.Short', 'kotlin.Byte'];

export function ehNumerico(t: Tipo): boolean {
  return t.k === 'cls' && !t.anulavel && NUMERICOS.includes(t.nome);
}

export function anulavel(t: Tipo, sim = true): Tipo {
  if (t.k === 'dyn') return t;
  return { ...t, anulavel: sim };
}

export function ehAnulavel(t: Tipo): boolean {
  return t.k !== 'dyn' && t.anulavel;
}

/*
  O nome no tipo já é o qualificado — `kotlin.Int`, `kotlin.collections.List`,
  `br.clube.Membro` —, porque é assim que o `kotlinc` o imprime nas mensagens,
  e duas classes de pacotes diferentes com o mesmo nome curto não se confundem.
  A classe de quem estuda sem `package` fica só com o nome.
*/

export function descrever(t: Tipo): string {
  switch (t.k) {
    case 'dyn': return 'ERROR';
    case 'var': return t.nome + (t.anulavel ? '?' : '');
    case 'fun': {
      /* O `kotlinc` 2.0 escreve o tipo de função como a interface dele. */
      const params = t.receptor ? [t.receptor, ...t.params] : t.params;
      const base = `kotlin.${t.suspensa ? 'coroutines.SuspendFunction' : 'Function'}${params.length}<${[...params, t.ret].map(x => descrever(x)).join(', ')}>`;
      return t.anulavel ? `(${base})?` : base;
    }
    case 'cls': {
      const args = t.args.length ? `<${t.args.map(x => descrever(x)).join(', ')}>` : '';
      return t.nome + args + (t.anulavel ? '?' : '');
    }
  }
}

/** O nome curto, como uma pessoa o escreveria: `List<Int>`, `(Int) -> String`. */
export function curto(t: Tipo): string {
  switch (t.k) {
    case 'dyn': return '?';
    case 'var': return t.nome + (t.anulavel ? '?' : '');
    case 'fun': {
      const r = `${t.suspensa ? 'suspend ' : ''}${t.receptor ? curto(t.receptor) + '.' : ''}(${t.params.map(curto).join(', ')}) -> ${curto(t.ret)}`;
      return t.anulavel ? `(${r})?` : r;
    }
    case 'cls': return nomeCurto(t.nome) + (t.args.length ? `<${t.args.map(curto).join(', ')}>` : '') + (t.anulavel ? '?' : '');
  }
}

/** `kotlin.collections.Map.Entry` → `Map.Entry`: o pacote é o que vem antes da primeira maiúscula. */
export function nomeCurto(qualificado: string): string {
  const partes = qualificado.split('.');
  const i = partes.findIndex(p => /^[A-Z]/.test(p));
  return i < 0 ? qualificado : partes.slice(i).join('.');
}

export function iguais(a: Tipo, b: Tipo): boolean {
  if (a.k !== b.k) return false;
  if (a.k === 'dyn') return true;
  if (a.k === 'var' && b.k === 'var') return a.nome === b.nome && a.anulavel === b.anulavel;
  if (a.k === 'cls' && b.k === 'cls') {
    return a.nome === b.nome && a.anulavel === b.anulavel && a.args.length === b.args.length && a.args.every((x, i) => iguais(x, b.args[i]));
  }
  if (a.k === 'fun' && b.k === 'fun') {
    return a.anulavel === b.anulavel && a.params.length === b.params.length && a.params.every((x, i) => iguais(x, b.params[i])) && iguais(a.ret, b.ret);
  }
  return false;
}

export function contemDyn(t: Tipo): boolean {
  if (t.k === 'dyn') return true;
  if (t.k === 'cls') return t.args.some(contemDyn);
  if (t.k === 'fun') return t.params.some(contemDyn) || contemDyn(t.ret) || (!!t.receptor && contemDyn(t.receptor));
  return false;
}

export function contemVar(t: Tipo): boolean {
  if (t.k === 'var') return true;
  if (t.k === 'cls') return t.args.some(contemVar);
  if (t.k === 'fun') return t.params.some(contemVar) || contemVar(t.ret) || (!!t.receptor && contemVar(t.receptor));
  return false;
}

/** Troca cada `T` pelo que a substituição diz; o que ela não diz fica como estava. */
export function substituir(t: Tipo, s: Map<string, Tipo>): Tipo {
  switch (t.k) {
    case 'var': {
      const x = s.get(t.nome);
      if (!x) return t;
      return t.anulavel ? anulavel(x) : x;
    }
    case 'cls': return t.args.length ? { ...t, args: t.args.map(a => substituir(a, s)) } : t;
    case 'fun': return { ...t, params: t.params.map(p => substituir(p, s)), ret: substituir(t.ret, s), receptor: t.receptor && substituir(t.receptor, s) };
    default: return t;
  }
}

/** O que restou de `T` sem resposta vira `dyn`: a inferência não sabe, e o que não se sabe não gera erro. */
export function semVariaveis(t: Tipo): Tipo {
  switch (t.k) {
    case 'var': return DYN;
    case 'cls': return t.args.length ? { ...t, args: t.args.map(semVariaveis) } : t;
    case 'fun': return { ...t, params: t.params.map(semVariaveis), ret: semVariaveis(t.ret), receptor: t.receptor && semVariaveis(t.receptor) };
    default: return t;
  }
}

/**
 * A hierarquia que o analisador consulta: as mães de uma classe, com os
 * argumentos de tipo já postos — `MutableList<Int>` é `List<Int>`, que é
 * `Collection<Int>`. E a variância declarada de cada parâmetro: `List<out E>`
 * aceita uma lista de `Int` onde se pede uma de `Number`; `MutableList<E>`
 * não, porque alguém poderia pôr um `Double` dentro dela.
 */
export interface Hierarquia {
  maes(t: Extract<Tipo, { k: 'cls' }>): Extract<Tipo, { k: 'cls' }>[];
  covariante(classe: string, i: number): boolean;
}

/** `a` cabe onde se pede `b`? */
export function cabe(a: Tipo, b: Tipo, h: Hierarquia): boolean {
  if (a.k === 'dyn' || b.k === 'dyn') return true;
  if (b.k === 'var' || a.k === 'var') {
    if (a.k === 'var' && b.k === 'var') return a.nome === b.nome && (!a.anulavel || b.anulavel);
    return true;
  }
  if (a.anulavel && !b.anulavel) return false;
  if (a.k === 'cls' && a.nome === 'kotlin.Nothing') return true;
  if (b.k === 'cls' && b.nome === 'kotlin.Any') return true;
  if (a.k === 'fun' || b.k === 'fun') {
    if (a.k !== 'fun' || b.k !== 'fun') {
      return b.k === 'cls' && b.nome === 'kotlin.Function';
    }
    const pa = a.receptor ? [a.receptor, ...a.params] : a.params;
    const pb = b.receptor ? [b.receptor, ...b.params] : b.params;
    if (pa.length !== pb.length) return false;
    if (!pb.every((x, i) => cabe(x, pa[i], h))) return false;
    if (b.ret.k === 'cls' && b.ret.nome === 'kotlin.Unit' && !b.ret.anulavel) return true;
    return cabe(a.ret, b.ret, h);
  }
  return subtipo(a, b, h, 0);
}

function subtipo(a: Extract<Tipo, { k: 'cls' }>, b: Extract<Tipo, { k: 'cls' }>, h: Hierarquia, prof: number): boolean {
  if (prof > 12) return false;
  if (a.nome === b.nome) {
    if (a.args.length !== b.args.length) return a.args.length === 0 || b.args.length === 0;
    return a.args.every((x, i) => {
      const y = b.args[i];
      if (x.k === 'cls' && x.nome === '*') return true;
      if (y.k === 'cls' && y.nome === '*') return true;
      return h.covariante(a.nome, i) ? cabe(x, y, h) : (cabe(x, y, h) && cabe(y, x, h));
    });
  }
  for (const m of h.maes({ ...a, anulavel: false })) {
    if (subtipo(m, b, h, prof + 1)) return true;
  }
  return false;
}

/**
 * O tipo comum a dois ramos — o de um `if` usado como expressão, o de uma
 * lista com elementos diferentes. O Kotlin procura a mãe mais próxima; aqui
 * a regra é a curta: se um cabe no outro, o maior; com nulo de um lado, o
 * outro com interrogação; e senão `Any`, que é o que o `kotlinc` diz de
 * `listOf(1, "a")`.
 */
export function comum(a: Tipo, b: Tipo, h: Hierarquia): Tipo {
  if (a.k === 'dyn') return b;
  if (b.k === 'dyn') return a;
  if (a.k === 'cls' && a.nome === 'kotlin.Nothing') return a.anulavel ? anulavel(b) : b;
  if (b.k === 'cls' && b.nome === 'kotlin.Nothing') return b.anulavel ? anulavel(a) : a;
  const n = ehAnulavel(a) || ehAnulavel(b);
  const a2 = anulavel(a, false);
  const b2 = anulavel(b, false);
  if (cabe(a2, b2, h)) return anulavel(b2, n);
  if (cabe(b2, a2, h)) return anulavel(a2, n);
  if (a2.k === 'cls' && b2.k === 'cls') {
    /* A primeira mãe de `a` em que `b` cabe: `Int` e `Double` dão `Number`. */
    const fila = [...h.maes(a2)];
    const vistos = new Set<string>();
    while (fila.length) {
      const m = fila.shift()!;
      if (vistos.has(m.nome)) continue;
      vistos.add(m.nome);
      if (m.nome !== 'kotlin.Comparable' && cabe(b2, m, h)) return anulavel(m, n);
      fila.push(...h.maes(m));
    }
  }
  return anulavel(ANY, n);
}

/** A versão de um tipo de número em que a conta acontece: `Int + Double` é `Double`. */
export function maiorNumerico(a: string, b: string): string {
  const ordem = ['kotlin.Byte', 'kotlin.Short', 'kotlin.Int', 'kotlin.Long', 'kotlin.Float', 'kotlin.Double'];
  const ia = ordem.indexOf(a);
  const ib = ordem.indexOf(b);
  const m = Math.max(ia, ib, 2);
  return ordem[m];
}
