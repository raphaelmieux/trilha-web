/**
 * Os tipos do simulador de Rust da CC-SI004.
 *
 * Um número escrito sem sufixo começa como `{integer}`, que é como o rustc
 * o chama numa mensagem: ele vira `i32` só se nada disser outra coisa até o
 * fim da função. É por isso que a variável de inferência guarda a espécie
 * (inteiro, decimal ou qualquer) — `let x = 5; let y: u8 = x;` faz o 5 ser
 * `u8`, e não `i32` com um erro.
 *
 * `Copy` é a pergunta que o verificador de empréstimo mais faz: copiar não
 * move, e mover tira o valor de quem o tinha. Responde-se pelo tipo, como no
 * Rust — os números, `bool`, `char`, `&T`, as tuplas e arranjos de `Copy`, e
 * as estruturas do programa que derivam `Copy`.
 */

export type Tipo =
  | { k: 'prim'; n: string }
  | { k: 'tupla'; itens: Tipo[] }
  | { k: 'ref'; mut: boolean; alvo: Tipo; vida?: string }
  | { k: 'adt'; nome: string; args: Tipo[]; vidas?: string[] }
  | { k: 'arranjo'; item: Tipo; n?: number }
  | { k: 'fn'; params: Tipo[]; ret: Tipo; nome?: string }
  | { k: 'fecho'; id: number; params: Tipo[]; ret: Tipo }
  | { k: 'dyn'; traco: string }
  | { k: 'param'; nome: string; limites: string[] }
  | { k: 'var'; id: number }
  | { k: 'nunca' }
  | { k: 'erro' };

export const INTEIROS = ['i8', 'i16', 'i32', 'i64', 'i128', 'isize', 'u8', 'u16', 'u32', 'u64', 'u128', 'usize'];
export const DECIMAIS = ['f32', 'f64'];

export const prim = (n: string): Tipo => ({ k: 'prim', n });
export const UNIT: Tipo = { k: 'tupla', itens: [] };
export const NUNCA: Tipo = { k: 'nunca' };
export const ERRO: Tipo = { k: 'erro' };
export const STRING: Tipo = { k: 'adt', nome: 'String', args: [] };
export const STR: Tipo = prim('str');
export const BOOL: Tipo = prim('bool');
export const CHAR: Tipo = prim('char');
export const USIZE: Tipo = prim('usize');
export const I32: Tipo = prim('i32');
export const F64: Tipo = prim('f64');
export const ref = (alvo: Tipo, mut = false): Tipo => ({ k: 'ref', mut, alvo });
export const adt = (nome: string, ...args: Tipo[]): Tipo => ({ k: 'adt', nome, args });
export const opcao = (t: Tipo): Tipo => adt('Option', t);
export const resultado = (t: Tipo, e: Tipo): Tipo => adt('Result', t, e);
export const vec = (t: Tipo): Tipo => adt('Vec', t);
export const iter = (t: Tipo): Tipo => adt('Iter', t);

export interface VarInfo { tipo?: Tipo; especie: 'geral' | 'int' | 'float' }

export class Unificador {
  vars = new Map<number, VarInfo>();
  prox = 1;
  nova(especie: VarInfo['especie'] = 'geral'): Tipo {
    const id = this.prox++;
    this.vars.set(id, { especie });
    return { k: 'var', id };
  }
  raso(t: Tipo): Tipo {
    while (t.k === 'var') {
      const v = this.vars.get(t.id);
      if (!v?.tipo) return t;
      t = v.tipo;
    }
    return t;
  }
  resolver(t: Tipo): Tipo {
    t = this.raso(t);
    switch (t.k) {
      case 'tupla': return { k: 'tupla', itens: t.itens.map(x => this.resolver(x)) };
      case 'ref': return { ...t, alvo: this.resolver(t.alvo) };
      case 'adt': return { ...t, args: t.args.map(x => this.resolver(x)) };
      case 'arranjo': return { ...t, item: this.resolver(t.item) };
      case 'fn': case 'fecho': return { ...t, params: t.params.map(x => this.resolver(x)), ret: this.resolver(t.ret) };
      default: return t;
    }
  }
  /** O padrão do Rust: inteiro sem nada que diga outra coisa é i32, decimal é f64. */
  padronizar(t: Tipo): Tipo {
    t = this.raso(t);
    if (t.k === 'var') {
      const v = this.vars.get(t.id)!;
      if (v.especie === 'int') { v.tipo = I32; return I32; }
      if (v.especie === 'float') { v.tipo = F64; return F64; }
      return t;
    }
    switch (t.k) {
      case 'tupla': return { k: 'tupla', itens: t.itens.map(x => this.padronizar(x)) };
      case 'ref': return { ...t, alvo: this.padronizar(t.alvo) };
      case 'adt': return { ...t, args: t.args.map(x => this.padronizar(x)) };
      case 'arranjo': return { ...t, item: this.padronizar(t.item) };
      case 'fn': case 'fecho': return { ...t, params: t.params.map(x => this.padronizar(x)), ret: this.padronizar(t.ret) };
      default: return t;
    }
  }
  ocorre(id: number, t: Tipo): boolean {
    t = this.raso(t);
    if (t.k === 'var') return t.id === id;
    switch (t.k) {
      case 'tupla': return t.itens.some(x => this.ocorre(id, x));
      case 'ref': return this.ocorre(id, t.alvo);
      case 'adt': return t.args.some(x => this.ocorre(id, x));
      case 'arranjo': return this.ocorre(id, t.item);
      case 'fn': case 'fecho': return t.params.some(x => this.ocorre(id, x)) || this.ocorre(id, t.ret);
      default: return false;
    }
  }
  /** Iguala os dois; devolve falso sem mexer em nada se não der. */
  unificar(a: Tipo, b: Tipo): boolean {
    const marca = new Map([...this.vars].map(([k, v]) => [k, { ...v }]));
    const ok = this.unir(a, b);
    if (!ok) this.vars = marca;
    return ok;
  }
  private unir(a: Tipo, b: Tipo): boolean {
    a = this.raso(a); b = this.raso(b);
    if (a.k === 'erro' || b.k === 'erro') return true;
    if (a.k === 'nunca' || b.k === 'nunca') return true;
    if (a.k === 'var' && b.k === 'var' && a.id === b.id) return true;
    if (a.k === 'var') return this.ligar(a.id, b);
    if (b.k === 'var') return this.ligar(b.id, a);
    if (a.k !== b.k) return false;
    switch (a.k) {
      case 'prim': return a.n === (b as typeof a).n;
      case 'tupla': { const bb = b as typeof a; return a.itens.length === bb.itens.length && a.itens.every((x, i) => this.unir(x, bb.itens[i])); }
      case 'ref': { const bb = b as typeof a; return a.mut === bb.mut && this.unir(a.alvo, bb.alvo); }
      case 'adt': { const bb = b as typeof a; return a.nome === bb.nome && a.args.length === bb.args.length && a.args.every((x, i) => this.unir(x, bb.args[i])); }
      case 'arranjo': { const bb = b as typeof a; return (a.n === bb.n) && this.unir(a.item, bb.item); }
      case 'fn': case 'fecho': { const bb = b as typeof a; return a.params.length === bb.params.length && a.params.every((x, i) => this.unir(x, bb.params[i])) && this.unir(a.ret, bb.ret); }
      case 'dyn': return a.traco === (b as typeof a).traco;
      case 'param': return a.nome === (b as typeof a).nome;
      default: return true;
    }
  }
  private ligar(id: number, t: Tipo): boolean {
    const v = this.vars.get(id)!;
    if (t.k === 'var') {
      const w = this.vars.get(t.id)!;
      if (v.especie !== 'geral' && w.especie !== 'geral' && v.especie !== w.especie) return false;
      if (v.especie !== 'geral' && w.especie === 'geral') w.especie = v.especie;
      v.tipo = t;
      return true;
    }
    if (v.especie === 'int' && !(t.k === 'prim' && INTEIROS.includes(t.n))) return false;
    if (v.especie === 'float' && !(t.k === 'prim' && DECIMAIS.includes(t.n))) return false;
    if (this.ocorre(id, t)) return false;
    v.tipo = t;
    return true;
  }
}

/** O nome do tipo como o rustc o escreve numa mensagem. */
export function nomeDoTipo(t: Tipo, u?: Unificador): string {
  if (u) t = u.raso(t);
  const n = (x: Tipo) => nomeDoTipo(x, u);
  switch (t.k) {
    case 'prim': return t.n;
    case 'tupla': return t.itens.length === 1 ? `(${n(t.itens[0])},)` : `(${t.itens.map(n).join(', ')})`;
    case 'ref': return `&${t.vida && t.vida !== "'_" ? t.vida + ' ' : ''}${t.mut ? 'mut ' : ''}${n(t.alvo)}`;
    case 'adt': {
      const nome = NOMES_DE_TIPO[t.nome] ?? t.nome;
      const vidas = t.vidas?.length ? t.vidas.map(v => v + (t.args.length ? ', ' : '')).join('') : '';
      return t.args.length || vidas ? `${nome}<${vidas}${t.args.map(n).join(', ')}>` : nome;
    }
    case 'arranjo': return t.n === undefined ? `[${n(t.item)}]` : `[${n(t.item)}; ${t.n}]`;
    case 'fn': return t.nome ? `fn(${t.params.map(n).join(', ')})${t.ret.k === 'tupla' && !t.ret.itens.length ? '' : ' -> ' + n(t.ret)} {${t.nome}}` : `fn(${t.params.map(n).join(', ')})${t.ret.k === 'tupla' && !t.ret.itens.length ? '' : ' -> ' + n(t.ret)}`;
    case 'fecho': return `{closure}`;
    case 'dyn': return `dyn ${t.traco}`;
    case 'param': return t.nome;
    case 'var': {
      const v = u?.vars.get(t.id);
      return v?.especie === 'int' ? '{integer}' : v?.especie === 'float' ? '{float}' : '_';
    }
    case 'nunca': return '!';
    case 'erro': return '{type error}';
  }
}

/** Os tipos da biblioteca têm nome comprido em algumas mensagens. */
export const NOMES_DE_TIPO: Record<string, string> = {
  Iter: 'Iter',
  IoError: 'std::io::Error',
  Formatter: 'Formatter',
  FmtError: 'std::fmt::Error',
  ParseIntError: 'ParseIntError',
  ParseFloatError: 'ParseFloatError',
};

export const ehInteiro = (t: Tipo) => t.k === 'prim' && INTEIROS.includes(t.n);
export const ehDecimal = (t: Tipo) => t.k === 'prim' && DECIMAIS.includes(t.n);
export const ehUnit = (t: Tipo) => t.k === 'tupla' && t.itens.length === 0;

/** Os limites de cada tipo inteiro, para a conta que transborda. */
export function limites(n: string): [bigint, bigint] {
  const bits = n === 'isize' || n === 'usize' ? 64 : Number(n.slice(1));
  if (n.startsWith('u')) return [0n, (1n << BigInt(bits)) - 1n];
  return [-(1n << BigInt(bits - 1)), (1n << BigInt(bits - 1)) - 1n];
}

export interface InfoDeAdt {
  nome: string;
  tipo: 'struct' | 'enum';
  derive: Set<string>;
  /** Traços implementados pelo programa (`impl Display for X`). */
  impls: Set<string>;
  genericos: string[];
}

/** Perguntas sobre traços que os tipos da biblioteca e do programa respondem. */
export class Tracos {
  constructor(public adts: Map<string, InfoDeAdt>, public u: Unificador) {}

  ehCopy(t: Tipo): boolean {
    t = this.u.raso(t);
    switch (t.k) {
      case 'prim': return t.n !== 'str';
      case 'var': return true;
      case 'ref': return !t.mut;
      case 'tupla': return t.itens.every(x => this.ehCopy(x));
      case 'arranjo': return t.n !== undefined && this.ehCopy(t.item);
      case 'fn': return true;
      case 'nunca': case 'erro': return true;
      case 'param': return t.limites.includes('Copy');
      case 'adt': {
        if (t.nome === 'Option') return this.ehCopy(t.args[0]);
        if (t.nome === 'Range') return false;
        const a = this.adts.get(t.nome);
        if (a) return a.derive.has('Copy') && t.args.every(x => this.ehCopy(x));
        return false;
      }
      default: return false;
    }
  }

  ehClone(t: Tipo): boolean {
    t = this.u.raso(t);
    switch (t.k) {
      case 'prim': return t.n !== 'str';
      case 'ref': return true;
      case 'tupla': return t.itens.every(x => this.ehClone(x));
      case 'arranjo': return t.n !== undefined && this.ehClone(t.item);
      case 'param': return t.limites.includes('Clone') || t.limites.includes('Copy');
      case 'adt': {
        if (['String', 'Vec', 'Option', 'Result', 'Box', 'HashMap', 'BTreeMap', 'HashSet', 'Range', 'Reverse'].includes(t.nome)) return t.args.every(x => this.ehClone(x));
        const a = this.adts.get(t.nome);
        if (a) return (a.derive.has('Clone') || a.impls.has('Clone')) && t.args.every(x => this.ehClone(x));
        return false;
      }
      case 'var': case 'erro': case 'nunca': case 'fn': return true;
      default: return false;
    }
  }

  ehDisplay(t: Tipo): boolean {
    t = this.u.raso(t);
    switch (t.k) {
      case 'prim': return true;
      case 'ref': return this.ehDisplay(t.alvo);
      case 'param': return t.limites.includes('Display') || t.limites.includes('ToString');
      case 'dyn': return t.traco === 'Display';
      case 'adt': {
        if (t.nome === 'String' || t.nome === 'ParseIntError' || t.nome === 'ParseFloatError' || t.nome === 'IoError' || t.nome === 'FmtError') return true;
        if (t.nome === 'Box') return this.ehDisplay(t.args[0]);
        return this.adts.get(t.nome)?.impls.has('Display') ?? false;
      }
      case 'var': case 'erro': case 'nunca': return true;
      default: return false;
    }
  }

  ehDebug(t: Tipo): boolean {
    t = this.u.raso(t);
    switch (t.k) {
      case 'prim': return true;
      case 'ref': return this.ehDebug(t.alvo);
      case 'tupla': return t.itens.every(x => this.ehDebug(x));
      case 'arranjo': return this.ehDebug(t.item);
      case 'param': return t.limites.includes('Debug');
      case 'adt': {
        if (['String', 'Vec', 'Option', 'Result', 'Box', 'HashMap', 'BTreeMap', 'HashSet', 'Range', 'ParseIntError', 'ParseFloatError', 'IoError', 'FmtError', 'Ordering', 'Reverse'].includes(t.nome)) return t.args.every(x => this.ehDebug(x));
        const a = this.adts.get(t.nome);
        return !!a && (a.derive.has('Debug') || a.impls.has('Debug')) && t.args.every(x => this.ehDebug(x));
      }
      case 'var': case 'erro': case 'nunca': return true;
      default: return false;
    }
  }

  ehPartialEq(t: Tipo, b?: Tipo): boolean {
    t = this.u.raso(t);
    switch (t.k) {
      case 'prim': return true;
      case 'ref': return this.ehPartialEq(t.alvo);
      case 'tupla': return t.itens.every(x => this.ehPartialEq(x));
      case 'arranjo': return this.ehPartialEq(t.item);
      case 'param': return t.limites.includes('PartialEq') || t.limites.includes('Eq') || t.limites.includes('PartialOrd') || t.limites.includes('Ord');
      case 'adt': {
        if (['String', 'Vec', 'Option', 'Result', 'Box', 'HashMap', 'BTreeMap', 'HashSet', 'Ordering', 'Reverse'].includes(t.nome)) return t.args.every(x => this.ehPartialEq(x));
        const a = this.adts.get(t.nome);
        return !!a && (a.derive.has('PartialEq') || a.impls.has('PartialEq'));
      }
      default: void b; return true;
    }
  }

  ehOrd(t: Tipo): boolean {
    t = this.u.raso(t);
    switch (t.k) {
      case 'prim': return t.n !== 'bool' || true;
      case 'ref': return this.ehOrd(t.alvo);
      case 'tupla': return t.itens.every(x => this.ehOrd(x));
      case 'param': return t.limites.includes('PartialOrd') || t.limites.includes('Ord');
      case 'adt': {
        if (['String', 'Vec', 'Option', 'Result', 'Box', 'Reverse', 'Ordering'].includes(t.nome)) return t.args.every(x => this.ehOrd(x));
        const a = this.adts.get(t.nome);
        return !!a && (a.derive.has('PartialOrd') || a.impls.has('PartialOrd'));
      }
      default: return true;
    }
  }

  ehDefault(t: Tipo): boolean {
    t = this.u.raso(t);
    if (t.k === 'prim') return t.n !== 'str';
    if (t.k === 'adt') {
      if (['String', 'Vec', 'Option', 'HashMap', 'BTreeMap', 'HashSet'].includes(t.nome)) return true;
      const a = this.adts.get(t.nome);
      return !!a && (a.derive.has('Default') || a.impls.has('Default'));
    }
    return t.k === 'tupla' && t.itens.every(x => this.ehDefault(x));
  }

  /** O tipo precisa rodar algum `drop` do programa quando sai de cena. */
  temDrop(t: Tipo, vistos = new Set<string>()): boolean {
    t = this.u.raso(t);
    if (t.k === 'adt') {
      const a = this.adts.get(t.nome);
      if (a?.impls.has('Drop')) return true;
      if (vistos.has(t.nome)) return false;
      vistos.add(t.nome);
      return t.args.some(x => this.temDrop(x, vistos)) || (!!a && (a as InfoDeAdt & { campos?: Tipo[] }).campos?.some(c => this.temDrop(c, vistos)) === true);
    }
    if (t.k === 'tupla') return t.itens.some(x => this.temDrop(x, vistos));
    if (t.k === 'arranjo') return this.temDrop(t.item, vistos);
    return false;
  }
}

export function substituir(t: Tipo, m: Map<string, Tipo>): Tipo {
  switch (t.k) {
    case 'param': return m.get(t.nome) ?? t;
    case 'tupla': return { k: 'tupla', itens: t.itens.map(x => substituir(x, m)) };
    case 'ref': return { ...t, alvo: substituir(t.alvo, m) };
    case 'adt': return { ...t, args: t.args.map(x => substituir(x, m)) };
    case 'arranjo': return { ...t, item: substituir(t.item, m) };
    case 'fn': case 'fecho': return { ...t, params: t.params.map(x => substituir(x, m)), ret: substituir(t.ret, m) };
    default: return t;
  }
}

/** Os tempos de vida citados num tipo (`&'a str` dá `'a`). */
export function vidasDe(t: Tipo, saida: string[] = []): string[] {
  switch (t.k) {
    case 'ref': if (t.vida) saida.push(t.vida); vidasDe(t.alvo, saida); break;
    case 'adt': for (const v of t.vidas ?? []) saida.push(v); t.args.forEach(x => vidasDe(x, saida)); break;
    case 'tupla': t.itens.forEach(x => vidasDe(x, saida)); break;
    case 'arranjo': vidasDe(t.item, saida); break;
  }
  return saida;
}

/** Quantas referências o tipo carrega (para a regra que dispensa o tempo de vida). */
export function temReferencia(t: Tipo): boolean {
  switch (t.k) {
    case 'ref': return true;
    case 'adt': return (t.vidas?.length ?? 0) > 0 || t.args.some(temReferencia);
    case 'tupla': return t.itens.some(temReferencia);
    case 'arranjo': return temReferencia(t.item);
    default: return false;
  }
}
