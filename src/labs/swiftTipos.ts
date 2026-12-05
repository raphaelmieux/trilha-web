/**
 * Os tipos do Swift da plataforma, como o analisador os enxerga.
 *
 * - `nom`: um tipo com nome — `Int`, `String`, `Array<Membro>`, a estrutura,
 *   a classe ou o protocolo de quem estuda.
 * - `opc`: o opcional. No Swift ele é um tipo à parte (`Optional<Wrapped>`),
 *   e não uma marca no tipo como no Kotlin: `Int??` existe, e o `swiftc` o
 *   imprime assim.
 * - `fun`, `tupla`: a função e a tupla.
 * - `some`: o tipo opaco de `var body: some View` — "algum tipo que conforma
 *   a `View`", que o compilador sabe qual é e quem lê não precisa saber.
 * - `meta`: o próprio tipo usado como valor, `Membro.self` ou o `Membro` de
 *   `Membro(nome:)`.
 * - `var`: o parâmetro de uma assinatura genérica, que a inferência troca.
 * - `nulo`: o tipo do `nil` escrito, que só cabe num opcional.
 * - `dyn`: o que o analisador não conseguiu descobrir. Ele nunca gera erro,
 *   porque recusar um programa certo é pior do que deixar passar um errado —
 *   a regra do simulador de Dart e do de Kotlin.
 */

export type Tipo =
  | { k: 'nom'; nome: string; args: Tipo[]; /** O protocolo usado como tipo: o `swiftc` 6 o escreve `any Atividade`. */ existencial?: boolean }
  | { k: 'opc'; t: Tipo }
  | { k: 'fun'; params: Tipo[]; ret: Tipo; montaTela?: boolean; inout?: boolean[]; assincrona?: boolean; lanca?: boolean }
  | { k: 'tupla'; itens: Tipo[]; rotulos: (string | null)[] }
  | { k: 'some'; p: string }
  | { k: 'meta'; t: Tipo }
  | { k: 'var'; nome: string }
  | { k: 'nulo' }
  | { k: 'dyn' };

export const nom = (nome: string, args: Tipo[] = []): Tipo => ({ k: 'nom', nome, args });
export const opc = (t: Tipo): Tipo => ({ k: 'opc', t });

export const DYN: Tipo = { k: 'dyn' };
export const NULO: Tipo = { k: 'nulo' };
export const INT = nom('Int');
export const DOUBLE = nom('Double');
export const BOOL = nom('Bool');
export const STRING = nom('String');
export const CHARACTER = nom('Character');
export const VOID: Tipo = { k: 'tupla', itens: [], rotulos: [] };
export const NEVER = nom('Never');
export const ANY = nom('Any');

export const lista = (t: Tipo): Tipo => nom('Array', [t]);
export const dicionario = (c: Tipo, v: Tipo): Tipo => nom('Dictionary', [c, v]);

export function ehVoid(t: Tipo): boolean { return t.k === 'tupla' && t.itens.length === 0; }

export function descrever(t: Tipo): string {
  switch (t.k) {
    case 'dyn': return '_';
    case 'nulo': return '_';
    case 'var': return t.nome;
    case 'some': return `some ${t.p}`;
    case 'meta': return `${descrever(t.t)}.Type`;
    case 'opc': {
      const d = descrever(t.t);
      return t.t.k === 'fun' || t.t.k === 'some' ? `(${d})?` : `${d}?`;
    }
    case 'fun': {
      const ret = ehVoid(t.ret) ? '()' : descrever(t.ret);
      return `(${t.params.map(descrever).join(', ')}) -> ${ret}`;
    }
    case 'tupla':
      return `(${t.itens.map((x, i) => (t.rotulos[i] ? `${t.rotulos[i]}: ` : '') + descrever(x)).join(', ')})`;
    case 'nom':
      if (t.nome === 'Array' && t.args.length === 1) return `[${descrever(t.args[0])}]`;
      if (t.nome === 'Dictionary' && t.args.length === 2) return `[${descrever(t.args[0])} : ${descrever(t.args[1])}]`;
      if (t.existencial) return `any ${t.nome}`;
      return t.args.length ? `${t.nome}<${t.args.map(descrever).join(', ')}>` : t.nome;
  }
}

/** Quem sabe das classes e dos protocolos: o analisador, que leu as declarações. */
export interface Hierarquia {
  /** A classe mãe, se houver. */
  mae(nome: string): string | undefined;
  /** O tipo conforma ao protocolo, por declaração ou por extensão. */
  conforma(nome: string, protocolo: string): boolean;
  ehProtocolo(nome: string): boolean;
}

export function iguais(a: Tipo, b: Tipo): boolean {
  if (a.k === 'dyn' || b.k === 'dyn') return true;
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'nom': {
      const o = b as typeof a;
      return a.nome === o.nome && a.args.length === o.args.length && a.args.every((x, i) => iguais(x, o.args[i]));
    }
    case 'opc': return iguais(a.t, (b as typeof a).t);
    case 'fun': {
      const o = b as typeof a;
      return a.params.length === o.params.length && a.params.every((x, i) => iguais(x, o.params[i])) && iguais(a.ret, o.ret);
    }
    case 'tupla': {
      const o = b as typeof a;
      return a.itens.length === o.itens.length && a.itens.every((x, i) => iguais(x, o.itens[i]));
    }
    case 'some': return a.p === (b as typeof a).p;
    case 'meta': return iguais(a.t, (b as typeof a).t);
    case 'var': return a.nome === (b as typeof a).nome;
    default: return true;
  }
}

/** O valor do tipo `a` pode ir para um lugar do tipo `b`? */
export function cabe(a: Tipo, b: Tipo, h: Hierarquia): boolean {
  if (a.k === 'dyn' || b.k === 'dyn' || b.k === 'var' || a.k === 'var') return true;
  if (a.k === 'nom' && a.nome === 'Never') return true;
  if (b.k === 'nom' && b.nome === 'Any') return true;
  if (b.k === 'opc') {
    if (a.k === 'nulo') return true;
    if (a.k === 'opc') return cabe(a.t, b.t, h);
    return cabe(a, b.t, h);
  }
  if (a.k === 'nulo') return false;
  if (a.k === 'opc') return false;
  if (b.k === 'nom' && b.nome === 'Any') return true;
  if (b.k === 'some') return conformaAo(a, b.p, h);
  if (b.k === 'nom' && h.ehProtocolo(b.nome)) return conformaAo(a, b.nome, h);
  if (a.k === 'some' && b.k === 'nom') return a.p === b.nome;
  if (a.k === 'nom' && b.k === 'nom') {
    if (a.nome === b.nome) {
      if (a.args.length !== b.args.length) return true;
      /* `[Gato]` cabe em `[any Animal]`: as coleções da biblioteca são covariantes. */
      if (['Array', 'Dictionary', 'Set'].includes(a.nome)) return a.args.every((x, i) => cabe(x, b.args[i], h));
      return a.args.every((x, i) => iguais(x, b.args[i]));
    }
    for (let m = h.mae(a.nome); m; m = h.mae(m)) if (m === b.nome) return true;
    return false;
  }
  if (a.k === 'fun' && b.k === 'fun') {
    if (a.params.length !== b.params.length) return false;
    return a.params.every((x, i) => cabe(b.params[i], x, h)) && (ehVoid(b.ret) || cabe(a.ret, b.ret, h));
  }
  if (a.k === 'tupla' && b.k === 'tupla') {
    return a.itens.length === b.itens.length && a.itens.every((x, i) => cabe(x, b.itens[i], h));
  }
  if (a.k === 'meta' && b.k === 'meta') return cabe(a.t, b.t, h);
  return false;
}

export function conformaAo(t: Tipo, protocolo: string, h: Hierarquia): boolean {
  if (t.k === 'dyn' || t.k === 'var') return true;
  if (t.k === 'some') return t.p === protocolo || h.conforma(t.p, protocolo);
  if (t.k === 'nom') {
    if (t.nome === protocolo) return true;
    if (h.conforma(t.nome, protocolo)) return true;
    /* O que a biblioteca dá de graça: a coleção é igualável se o elemento for. */
    if ((protocolo === 'Equatable' || protocolo === 'Hashable') && (t.nome === 'Array' || t.nome === 'Dictionary')) {
      return t.args.every(x => conformaAo(x, protocolo, h));
    }
    for (let m = h.mae(t.nome); m; m = h.mae(m)) if (h.conforma(m, protocolo)) return true;
    return false;
  }
  if (t.k === 'opc') return (protocolo === 'Equatable' || protocolo === 'Hashable') && conformaAo(t.t, protocolo, h);
  if (t.k === 'tupla') return false;
  return false;
}

/** Troca os parâmetros de tipo pelo que a inferência achou. */
export function substituir(t: Tipo, s: Map<string, Tipo>): Tipo {
  switch (t.k) {
    case 'var': return s.get(t.nome) ?? t;
    case 'nom': return t.args.length ? { ...t, args: t.args.map(x => substituir(x, s)) } : (s.get(t.nome) ?? t);
    case 'opc': return { k: 'opc', t: substituir(t.t, s) };
    case 'fun': return { ...t, params: t.params.map(x => substituir(x, s)), ret: substituir(t.ret, s) };
    case 'tupla': return { ...t, itens: t.itens.map(x => substituir(x, s)) };
    case 'meta': return { k: 'meta', t: substituir(t.t, s) };
    default: return t;
  }
}

/** Liga os parâmetros de tipo de `p` ao que o argumento `a` mostra: `[T]` contra `[Int]` dá `T = Int`. */
export function unificar(p: Tipo, a: Tipo, s: Map<string, Tipo>, livres: Set<string>) {
  if (a.k === 'dyn') return;
  if (p.k === 'var' || (p.k === 'nom' && !p.args.length && livres.has(p.nome))) {
    const nome = p.k === 'var' ? p.nome : p.nome;
    if (!livres.has(nome)) return;
    if (!s.has(nome) && a.k !== 'nulo') s.set(nome, a);
    return;
  }
  if (p.k === 'opc') { unificar(p.t, a.k === 'opc' ? a.t : a, s, livres); return; }
  if (p.k === 'nom' && a.k === 'nom' && p.nome === a.nome) { p.args.forEach((x, i) => a.args[i] && unificar(x, a.args[i], s, livres)); return; }
  if (p.k === 'fun' && a.k === 'fun') {
    p.params.forEach((x, i) => a.params[i] && unificar(x, a.params[i], s, livres));
    unificar(p.ret, a.ret, s, livres);
    return;
  }
  if (p.k === 'tupla' && a.k === 'tupla') p.itens.forEach((x, i) => a.itens[i] && unificar(x, a.itens[i], s, livres));
  if (p.k === 'meta' && a.k === 'meta') unificar(p.t, a.t, s, livres);
}

export function semOpcional(t: Tipo): Tipo { return t.k === 'opc' ? t.t : t; }

export function ehNumerico(t: Tipo): boolean { return t.k === 'nom' && (t.nome === 'Int' || t.nome === 'Double'); }
