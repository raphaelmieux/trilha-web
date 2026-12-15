import type { Executor } from './javaExecucao';
import type { Classe } from './javaTipos';
import { tipoDaClasse } from './javaTipos';
import {
  type Valor, Obj, Vetor, Caixa, Funcao, ehTexto, texto, novoTexto, encaixar, doubleParaTexto, formatar,
  hashDoTexto, hashDoDouble, hashDoLong, TabelaHash, TabelaOrdenada, type Entrada,
} from './javaValores';

/**
 * O que a biblioteca do Java da plataforma faz em TypeScript: os métodos
 * `native` de `bibliotecasJava.ts`. A chave é o método como o analisador o
 * escolheu — a classe que o declara, o nome e os parâmetros apagados —, então
 * `List.remove(int)` e `Collection.remove(Object)` são dois nativos, como são
 * dois métodos no Java.
 */

type Nativo = (ex: Executor, eu: Valor, args: Valor[]) => Valor;

export const NATIVOS: Record<string, Nativo> = {};
/** O que um construtor da biblioteca prepara no objeto: a lista do `ArrayList`, o texto do `StringBuilder`. */
export const INICIOS_NATIVOS: Record<string, (ex: Executor, o: Obj, args: Valor[]) => void> = {};
/** O que roda depois dos inicializadores estáticos de uma classe da biblioteca: o `System.out`. */
export const APOS_INICIAR: Record<string, (ex: Executor) => void> = {};

const reg = (chave: string, f: Nativo) => { NATIVOS[chave] = f; };
const ini = (chave: string, f: (ex: Executor, o: Obj, args: Valor[]) => void) => { INICIOS_NATIVOS[chave] = f; };

const txt = (ex: Executor, v: Valor): string => (ehTexto(v) ? texto(v) : ex.paraTexto(v));

/** Chama o método da interface funcional sobre o valor: a lambda, ou o objeto que a implementa. */
export function aplicar(ex: Executor, f: Valor, interfaceQ: string, nome: string, args: Valor[]): Valor {
  if (f === null) ex.lancar('java.lang.NullPointerException', null);
  if (f instanceof Funcao && f.nomeDoMetodo === nome) return f.chamar(args);
  const m = ex.classe(interfaceQ).metodos.find(x => x.nome === nome && x.params.length === args.length)!;
  return ex.invocar(m, f, args, true);
}

const comparador = (ex: Executor, c: Valor) => (a: Valor, b: Valor): number =>
  c === null ? ex.comparar(a, b) : (aplicar(ex, c, 'java.util.Comparator', 'compare', [a, b]) as number);

/* ── Coleções ─────────────────────────────────────────────────────────── */

/**
 * O que toda coleção da biblioteca guarda: a lista, o conjunto, o mapa. O
 * `modCount` é o do Java, e é por ele que mexer na lista dentro do `for`
 * lança `ConcurrentModificationException` — e só quando o Java lança: tirar o
 * penúltimo dentro do `for` não lança nada, porque o laço termina antes de
 * conferir.
 */
interface Colecao {
  tipo: 'lista' | 'conjunto' | 'visao';
  mod: number;
  imutavel?: boolean;
  tamanhoFixo?: boolean;
  itens(): Valor[];
  tamanho(): number;
  contem(v: Valor): boolean;
  adicionar(v: Valor): boolean;
  remover(v: Valor): boolean;
  limpar(): void;
}

class Lista implements Colecao {
  tipo = 'lista' as const;
  mod = 0;
  imutavel = false;
  tamanhoFixo = false;
  constructor(public ex: Executor, public v: Valor[] = []) {}
  itens() { return this.v; }
  tamanho() { return this.v.length; }
  contem(x: Valor) { return this.indice(x) >= 0; }
  indice(x: Valor) { return this.v.findIndex(y => (x === null ? y === null : this.ex.iguais(x, y))); }
  adicionar(x: Valor) { this.v.push(x); this.mod++; return true; }
  remover(x: Valor) {
    const i = this.indice(x);
    if (i < 0) return false;
    this.v.splice(i, 1);
    this.mod++;
    return true;
  }
  limpar() { this.v = []; this.mod++; }
}

class Conjunto implements Colecao {
  tipo = 'conjunto' as const;
  mod = 0;
  imutavel = false;
  constructor(public t: TabelaHash | TabelaOrdenada) {}
  itens() { return this.t.entradas().map(e => e.k); }
  tamanho() { return this.t.tamanho; }
  contem(x: Valor) { return !!this.t.achar(x); }
  adicionar(x: Valor) {
    if (this.t.achar(x)) return false;
    this.t.por(x, true);
    this.mod++;
    return true;
  }
  remover(x: Valor) { const r = !!this.t.tirar(x); if (r) this.mod++; return r; }
  limpar() { this.t.limpar(); this.mod++; }
}

/** O `keySet`, o `values` e o `entrySet`: olham o mapa, e não guardam cópia. */
class Visao implements Colecao {
  tipo = 'visao' as const;
  constructor(public mapa: Mapa, public quais: 'chaves' | 'valores' | 'entradas', public ex: Executor) {}
  get mod() { return this.mapa.mod; }
  itens(): Valor[] {
    const es = this.mapa.t.entradas();
    if (this.quais === 'chaves') return es.map(e => e.k);
    if (this.quais === 'valores') return es.map(e => e.v);
    return es.map(e => entradaComoObjeto(this.ex, e, this.mapa));
  }
  tamanho() { return this.mapa.t.tamanho; }
  contem(x: Valor) {
    if (this.quais === 'chaves') return !!this.mapa.t.achar(x);
    return this.itens().some(y => this.ex.iguais(x, y));
  }
  adicionar(): boolean { this.ex.lancar('java.lang.UnsupportedOperationException', null); }
  remover(x: Valor) {
    if (this.quais === 'chaves') { const r = !!this.mapa.t.tirar(x); if (r) this.mapa.mod++; return r; }
    const e = this.mapa.t.entradas().find(y => this.ex.iguais(x, this.quais === 'valores' ? y.v : entradaComoObjeto(this.ex, y, this.mapa)));
    if (!e) return false;
    this.mapa.t.tirar(e.k);
    this.mapa.mod++;
    return true;
  }
  limpar() { this.mapa.t.limpar(); this.mapa.mod++; }
}

export class Mapa {
  mod = 0;
  imutavel = false;
  constructor(public t: TabelaHash | TabelaOrdenada) {}
}

function entradaComoObjeto(ex: Executor, e: Entrada, mapa: Mapa | null): Obj {
  const o = new Obj(ex.classe('java.util.Map.Entry'));
  o.nativo = {
    interface: 'java.util.Map.Entry', e, mapa,
    texto: () => `${ex.paraTexto(e.k)}=${ex.paraTexto(e.v)}`,
    hash: () => ex.hashDe(e.k) ^ ex.hashDe(e.v),
    igual: (x: Valor) => x instanceof Obj && x.nativo?.e && ex.iguais(e.k, x.nativo.e.k) && ex.iguais(e.v, x.nativo.e.v),
  };
  return o;
}

export const tabelaHash = (ex: Executor, ligada: boolean) => new TabelaHash(v => ex.hashDe(v), (a, b) => ex.iguais(a, b), ligada);

export function col(_ex: Executor, v: Valor): Colecao {
  if (!(v instanceof Obj) || !v.nativo?.col) throw new Error('coleção sem estado nativo');
  return v.nativo.col as Colecao;
}

function lista(ex: Executor, v: Valor): Lista {
  const c = col(ex, v);
  if (!(c instanceof Lista)) throw new Error('não é lista');
  return c;
}

function mapa(v: Valor): Mapa {
  return (v as Obj).nativo.mapa as Mapa;
}

/** Uma coleção nova, de uma classe da biblioteca. */
export function novaColecao(ex: Executor, q: string, c: Colecao): Obj {
  const o = new Obj(ex.classe(q));
  o.nativo = { col: c };
  return o;
}

export function novaLista(ex: Executor, itens: Valor[], imutavel = false): Obj {
  const l = new Lista(ex, itens);
  l.imutavel = imutavel;
  return novaColecao(ex, 'java.util.ArrayList', l);
}

function semMudar(ex: Executor, c: Colecao) {
  if (c.imutavel) ex.lancar('java.lang.UnsupportedOperationException', null);
}

export function iterador(ex: Executor, c: Colecao, aoRemover?: (v: Valor) => void): Obj {
  const o = new Obj(ex.classe('java.util.Iterator'));
  let cursor = 0;
  let ultimo = -1;
  let esperado = c.mod;
  const itens = () => c.itens();
  o.nativo = {
    interface: 'java.util.Iterator',
    hasNext: () => cursor !== c.tamanho(),
    next: () => {
      if (c.mod !== esperado) ex.lancar('java.util.ConcurrentModificationException', null);
      const v = itens();
      if (cursor >= v.length) ex.lancar('java.util.NoSuchElementException', null);
      ultimo = cursor;
      return v[cursor++];
    },
    remove: () => {
      if (ultimo < 0) ex.lancar('java.lang.IllegalStateException', null);
      if (c.mod !== esperado) ex.lancar('java.util.ConcurrentModificationException', null);
      const v = itens()[ultimo];
      if (c instanceof Lista) {
        c.v.splice(ultimo, 1);
        c.mod++;
      } else if (aoRemover) aoRemover(v);
      else c.remover(v);
      cursor = ultimo;
      ultimo = -1;
      esperado = c.mod;
    },
  };
  return o;
}

reg('java.util.Iterator.hasNext()', (_ex, eu) => (eu as Obj).nativo.hasNext());
reg('java.util.Iterator.next()', (_ex, eu) => (eu as Obj).nativo.next());
reg('java.util.Iterator.remove()', (_ex, eu) => { (eu as Obj).nativo.remove(); return null; });

const textoDaColecao = (ex: Executor, eu: Valor, itens: Valor[]) =>
  novoTexto(`[${itens.map(x => (x === eu ? '(this Collection)' : ex.paraTexto(x))).join(', ')}]`);

const AC = 'java.util.AbstractCollection';
reg(`${AC}.size()`, (ex, eu) => col(ex, eu).tamanho());
reg(`${AC}.isEmpty()`, (ex, eu) => col(ex, eu).tamanho() === 0);
reg(`${AC}.contains(Object)`, (ex, eu, [x]) => col(ex, eu).contem(x));
reg(`${AC}.iterator()`, (ex, eu) => iterador(ex, col(ex, eu)));
reg(`${AC}.toArray()`, (ex, eu) => new Vetor(tipoDaClasse(ex.classe('java.lang.Object')), [...col(ex, eu).itens()]));
reg(`${AC}.add(Object)`, (ex, eu, [x]) => {
  const c = col(ex, eu);
  semMudar(ex, c);
  if (c.tamanhoFixo) ex.lancar('java.lang.UnsupportedOperationException', null);
  return c.adicionar(x);
});
reg(`${AC}.remove(Object)`, (ex, eu, [x]) => { const c = col(ex, eu); semMudar(ex, c); return c.remover(x); });
reg(`${AC}.containsAll(Collection)`, (ex, eu, [o]) => col(ex, o).itens().every(x => col(ex, eu).contem(x)));
reg(`${AC}.addAll(Collection)`, (ex, eu, [o]) => {
  const c = col(ex, eu);
  semMudar(ex, c);
  let mudou = false;
  for (const x of [...col(ex, o).itens()]) mudou = c.adicionar(x) || mudou;
  return mudou;
});
reg(`${AC}.removeAll(Collection)`, (ex, eu, [o]) => {
  const c = col(ex, eu);
  semMudar(ex, c);
  const outra = col(ex, o);
  let mudou = false;
  for (const x of [...c.itens()]) if (outra.contem(x)) { c.remover(x); mudou = true; }
  return mudou;
});
reg(`${AC}.retainAll(Collection)`, (ex, eu, [o]) => {
  const c = col(ex, eu);
  semMudar(ex, c);
  const outra = col(ex, o);
  let mudou = false;
  for (const x of [...c.itens()]) if (!outra.contem(x)) { c.remover(x); mudou = true; }
  return mudou;
});
reg(`${AC}.removeIf(Predicate)`, (ex, eu, [p]) => {
  const c = col(ex, eu);
  semMudar(ex, c);
  let mudou = false;
  for (const x of [...c.itens()]) {
    if (aplicar(ex, p, 'java.util.function.Predicate', 'test', [x]) === true) {
      if (c instanceof Lista) { c.v.splice(c.v.indexOf(x), 1); c.mod++; } else c.remover(x);
      mudou = true;
    }
  }
  return mudou;
});
reg(`${AC}.clear()`, (ex, eu) => { const c = col(ex, eu); semMudar(ex, c); c.limpar(); return null; });
reg(`${AC}.stream()`, (ex, eu) => novoFluxo(ex, [...col(ex, eu).itens()]));
reg(`${AC}.toString()`, (ex, eu) => textoDaColecao(ex, eu, col(ex, eu).itens()));
reg(`${AC}.equals(Object)`, (ex, eu, [o]) => {
  if (eu === o) return true;
  if (!(o instanceof Obj) || !o.nativo?.col) return false;
  const a = col(ex, eu);
  const b = col(ex, o);
  if (a instanceof Lista) {
    if (!(b instanceof Lista)) return false;
    return a.v.length === b.v.length && a.v.every((x, i) => ex.iguais(x, b.v[i]));
  }
  if (b instanceof Lista) return false;
  return a.tamanho() === b.tamanho() && a.itens().every(x => b.contem(x));
});
reg(`${AC}.hashCode()`, (ex, eu) => {
  const c = col(ex, eu);
  if (c instanceof Lista) return c.v.reduce<number>((h, x) => (Math.imul(31, h) + ex.hashDe(x)) | 0, 1);
  return c.itens().reduce<number>((h, x) => (h + ex.hashDe(x)) | 0, 0);
});

const AL = 'java.util.AbstractList';
const checarIndice = (ex: Executor, i: number, n: number) => {
  if (i < 0 || i >= n) ex.lancar('java.lang.IndexOutOfBoundsException', `Index ${i} out of bounds for length ${n}`);
};
reg(`${AL}.get(int)`, (ex, eu, [i]) => { const l = lista(ex, eu); checarIndice(ex, i as number, l.v.length); return l.v[i as number]; });
reg(`${AL}.set(int,Object)`, (ex, eu, [i, x]) => {
  const l = lista(ex, eu);
  semMudar(ex, l);
  checarIndice(ex, i as number, l.v.length);
  const antes = l.v[i as number];
  l.v[i as number] = x;
  return antes;
});
reg(`${AL}.add(int,Object)`, (ex, eu, [i, x]) => {
  const l = lista(ex, eu);
  semMudar(ex, l);
  if ((i as number) < 0 || (i as number) > l.v.length) ex.lancar('java.lang.IndexOutOfBoundsException', `Index: ${i}, Size: ${l.v.length}`);
  l.v.splice(i as number, 0, x);
  l.mod++;
  return null;
});
reg(`${AL}.remove(int)`, (ex, eu, [i]) => {
  const l = lista(ex, eu);
  semMudar(ex, l);
  if (l.tamanhoFixo) ex.lancar('java.lang.UnsupportedOperationException', 'remove');
  checarIndice(ex, i as number, l.v.length);
  const [x] = l.v.splice(i as number, 1);
  l.mod++;
  return x;
});
reg(`${AL}.indexOf(Object)`, (ex, eu, [x]) => lista(ex, eu).indice(x));
reg(`${AL}.lastIndexOf(Object)`, (ex, eu, [x]) => {
  const l = lista(ex, eu);
  for (let i = l.v.length - 1; i >= 0; i--) if (x === null ? l.v[i] === null : ex.iguais(x, l.v[i])) return i;
  return -1;
});
reg(`${AL}.sort(Comparator)`, (ex, eu, [c]) => {
  const l = lista(ex, eu);
  semMudar(ex, l);
  l.v.sort(comparador(ex, c));
  l.mod++;
  return null;
});
reg(`${AL}.subList(int,int)`, (ex, eu, [a, b]) => novaLista(ex, lista(ex, eu).v.slice(a as number, b as number)));
const ponta = (ex: Executor, eu: Valor, primeira: boolean, tirar: boolean) => {
  const l = lista(ex, eu);
  if (!l.v.length) ex.lancar('java.util.NoSuchElementException', null);
  if (tirar) {
    semMudar(ex, l);
    l.mod++;
    return primeira ? l.v.shift()! : l.v.pop()!;
  }
  return primeira ? l.v[0] : l.v[l.v.length - 1];
};
reg(`${AL}.getFirst()`, (ex, eu) => ponta(ex, eu, true, false));
reg(`${AL}.getLast()`, (ex, eu) => ponta(ex, eu, false, false));
reg(`${AL}.removeFirst()`, (ex, eu) => ponta(ex, eu, true, true));
reg(`${AL}.removeLast()`, (ex, eu) => ponta(ex, eu, false, true));
reg(`${AL}.reversed()`, (ex, eu) => novaLista(ex, [...lista(ex, eu).v].reverse()));

for (const q of ['java.util.ArrayList', 'java.util.LinkedList']) {
  ini(`${q}.<init>()`, (ex, o) => { o.nativo = { col: new Lista(ex) }; });
  ini(`${q}.<init>(int)`, (ex, o, [n]) => {
    if ((n as number) < 0) ex.lancar('java.lang.IllegalArgumentException', `Illegal Capacity: ${n}`);
    o.nativo = { col: new Lista(ex) };
  });
  ini(`${q}.<init>(Collection)`, (ex, o, [c]) => { o.nativo = { col: new Lista(ex, [...col(ex, c).itens()]) }; });
}
ini('java.util.ArrayDeque.<init>()', (ex, o) => { o.nativo = { col: new Lista(ex) }; });

/* As filas: o LinkedList e o ArrayDeque, sobre a mesma lista. */
for (const q of ['java.util.LinkedList', 'java.util.ArrayDeque']) {
  const vazio = (ex: Executor, eu: Valor) => lista(ex, eu).v.length === 0;
  reg(`${q}.offer(Object)`, (ex, eu, [x]) => lista(ex, eu).adicionar(x));
  reg(`${q}.addLast(Object)`, (ex, eu, [x]) => { lista(ex, eu).adicionar(x); return null; });
  reg(`${q}.addFirst(Object)`, (ex, eu, [x]) => { const l = lista(ex, eu); l.v.unshift(x); l.mod++; return null; });
  reg(`${q}.push(Object)`, (ex, eu, [x]) => { const l = lista(ex, eu); l.v.unshift(x); l.mod++; return null; });
  reg(`${q}.poll()`, (ex, eu) => (vazio(ex, eu) ? null : ponta(ex, eu, true, true)));
  reg(`${q}.pollFirst()`, (ex, eu) => (vazio(ex, eu) ? null : ponta(ex, eu, true, true)));
  reg(`${q}.pollLast()`, (ex, eu) => (vazio(ex, eu) ? null : ponta(ex, eu, false, true)));
  reg(`${q}.peek()`, (ex, eu) => (vazio(ex, eu) ? null : ponta(ex, eu, true, false)));
  reg(`${q}.peekFirst()`, (ex, eu) => (vazio(ex, eu) ? null : ponta(ex, eu, true, false)));
  reg(`${q}.peekLast()`, (ex, eu) => (vazio(ex, eu) ? null : ponta(ex, eu, false, false)));
  reg(`${q}.pop()`, (ex, eu) => ponta(ex, eu, true, true));
}

const conjunto = (ex: Executor, ligado: boolean) => new Conjunto(tabelaHash(ex, ligado));
ini('java.util.HashSet.<init>()', (ex, o) => { o.nativo = { col: conjunto(ex, o.classe.nome === 'LinkedHashSet') }; });
ini('java.util.HashSet.<init>(int)', (ex, o) => { o.nativo = { col: conjunto(ex, false) }; });
ini('java.util.HashSet.<init>(Collection)', (ex, o, [c]) => {
  const s = conjunto(ex, o.classe.nome === 'LinkedHashSet');
  for (const x of col(ex, c).itens()) s.adicionar(x);
  o.nativo = { col: s };
});
ini('java.util.LinkedHashSet.<init>()', (ex, o) => { o.nativo = { col: conjunto(ex, true) }; });
ini('java.util.LinkedHashSet.<init>(Collection)', (ex, o, [c]) => {
  const s = conjunto(ex, true);
  for (const x of col(ex, c).itens()) s.adicionar(x);
  o.nativo = { col: s };
});
ini('java.util.TreeSet.<init>()', (ex, o) => { o.nativo = { col: new Conjunto(new TabelaOrdenada((a, b) => ex.comparar(a, b))) }; });
ini('java.util.TreeSet.<init>(Comparator)', (ex, o, [c]) => { o.nativo = { col: new Conjunto(new TabelaOrdenada(comparador(ex, c))) }; });
ini('java.util.TreeSet.<init>(Collection)', (ex, o, [c]) => {
  const s = new Conjunto(new TabelaOrdenada((a, b) => ex.comparar(a, b)));
  for (const x of col(ex, c).itens()) s.adicionar(x);
  o.nativo = { col: s };
});
reg('java.util.TreeSet.first()', (ex, eu) => { const v = col(ex, eu).itens(); if (!v.length) ex.lancar('java.util.NoSuchElementException', null); return v[0]; });
reg('java.util.TreeSet.last()', (ex, eu) => { const v = col(ex, eu).itens(); if (!v.length) ex.lancar('java.util.NoSuchElementException', null); return v[v.length - 1]; });

/* List.of, Set.of, Arrays.asList */
const itensDoVetor = (v: Valor): Valor[] => (v as Vetor).v;
reg('java.util.List.of(Object[])', (ex, _, [v]) => {
  for (const x of itensDoVetor(v)) if (x === null) ex.lancar('java.lang.NullPointerException', null);
  return novaLista(ex, [...itensDoVetor(v)], true);
});
reg('java.util.List.copyOf(Collection)', (ex, _, [c]) => novaLista(ex, [...col(ex, c).itens()], true));
reg('java.util.Set.of(Object[])', (ex, _, [v]) => {
  const s = conjunto(ex, false);
  for (const x of itensDoVetor(v)) {
    if (x === null) ex.lancar('java.lang.NullPointerException', null);
    if (!s.adicionar(x)) ex.lancar('java.lang.IllegalArgumentException', `duplicate element: ${ex.paraTexto(x)}`);
  }
  s.imutavel = true;
  return novaColecao(ex, 'java.util.HashSet', s);
});
reg('java.util.Set.copyOf(Collection)', (ex, _, [c]) => {
  const s = conjunto(ex, false);
  for (const x of col(ex, c).itens()) s.adicionar(x);
  s.imutavel = true;
  return novaColecao(ex, 'java.util.HashSet', s);
});

/* ── Mapas ────────────────────────────────────────────────────────────── */

const AM = 'java.util.AbstractMap';
const semMudarMapa = (ex: Executor, m: Mapa) => { if (m.imutavel) ex.lancar('java.lang.UnsupportedOperationException', null); };
for (const q of ['java.util.HashMap', 'java.util.LinkedHashMap']) {
  const ligado = q.endsWith('LinkedHashMap');
  ini(`${q}.<init>()`, (ex, o) => { o.nativo = { mapa: new Mapa(tabelaHash(ex, ligado || o.classe.nome === 'LinkedHashMap')) }; });
  ini(`${q}.<init>(int)`, (ex, o) => { o.nativo = { mapa: new Mapa(tabelaHash(ex, ligado)) }; });
  ini(`${q}.<init>(Map)`, (ex, o, [m]) => {
    const n = new Mapa(tabelaHash(ex, ligado || o.classe.nome === 'LinkedHashMap'));
    for (const e of mapa(m).t.entradas()) n.t.por(e.k, e.v);
    o.nativo = { mapa: n };
  });
}
ini('java.util.TreeMap.<init>()', (ex, o) => { o.nativo = { mapa: new Mapa(new TabelaOrdenada((a, b) => ex.comparar(a, b))) }; });
ini('java.util.TreeMap.<init>(Comparator)', (ex, o, [c]) => { o.nativo = { mapa: new Mapa(new TabelaOrdenada(comparador(ex, c))) }; });
ini('java.util.TreeMap.<init>(Map)', (ex, o, [m]) => {
  const n = new Mapa(new TabelaOrdenada((a, b) => ex.comparar(a, b)));
  for (const e of mapa(m).t.entradas()) n.t.por(e.k, e.v);
  o.nativo = { mapa: n };
});
const chaveDaArvore = (ex: Executor, m: Mapa, k: Valor) => {
  if (k === null && m.t instanceof TabelaOrdenada) ex.lancar('java.lang.NullPointerException', null);
};
reg(`${AM}.size()`, (_ex, eu) => mapa(eu).t.tamanho);
reg(`${AM}.isEmpty()`, (_ex, eu) => mapa(eu).t.tamanho === 0);
reg(`${AM}.containsKey(Object)`, (ex, eu, [k]) => { chaveDaArvore(ex, mapa(eu), k); return !!mapa(eu).t.achar(k); });
reg(`${AM}.containsValue(Object)`, (ex, eu, [v]) => mapa(eu).t.entradas().some(e => (v === null ? e.v === null : ex.iguais(v, e.v))));
reg(`${AM}.get(Object)`, (ex, eu, [k]) => { chaveDaArvore(ex, mapa(eu), k); return mapa(eu).t.achar(k)?.v ?? null; });
reg(`${AM}.getOrDefault(Object,Object)`, (_ex, eu, [k, d]) => { const e = mapa(eu).t.achar(k); return e ? e.v : d; });
reg(`${AM}.put(Object,Object)`, (ex, eu, [k, v]) => {
  const m = mapa(eu);
  semMudarMapa(ex, m);
  chaveDaArvore(ex, m, k);
  const novo = !m.t.achar(k);
  const r = m.t.por(k, v);
  if (novo) m.mod++;
  return r ?? null;
});
reg(`${AM}.putIfAbsent(Object,Object)`, (ex, eu, [k, v]) => {
  const m = mapa(eu);
  semMudarMapa(ex, m);
  const e = m.t.achar(k);
  if (e && e.v !== null) return e.v;
  m.t.por(k, v);
  m.mod++;
  return null;
});
reg(`${AM}.remove(Object)`, (ex, eu, [k]) => {
  const m = mapa(eu);
  semMudarMapa(ex, m);
  const e = m.t.tirar(k);
  if (e) m.mod++;
  return e?.v ?? null;
});
reg(`${AM}.putAll(Map)`, (ex, eu, [o]) => {
  const m = mapa(eu);
  semMudarMapa(ex, m);
  for (const e of mapa(o).t.entradas()) { if (!m.t.achar(e.k)) m.mod++; m.t.por(e.k, e.v); }
  return null;
});
reg(`${AM}.clear()`, (ex, eu) => { const m = mapa(eu); semMudarMapa(ex, m); m.t.limpar(); m.mod++; return null; });
reg(`${AM}.keySet()`, (ex, eu) => novaColecao(ex, 'java.util.AbstractSet', new Visao(mapa(eu), 'chaves', ex)));
reg(`${AM}.values()`, (ex, eu) => novaColecao(ex, 'java.util.AbstractCollection', new Visao(mapa(eu), 'valores', ex)));
reg(`${AM}.entrySet()`, (ex, eu) => novaColecao(ex, 'java.util.AbstractSet', new Visao(mapa(eu), 'entradas', ex)));
reg(`${AM}.forEach(BiConsumer)`, (ex, eu, [f]) => {
  const m = mapa(eu);
  const esperado = m.mod;
  for (const e of m.t.entradas()) {
    aplicar(ex, f, 'java.util.function.BiConsumer', 'accept', [e.k, e.v]);
    if (m.mod !== esperado) ex.lancar('java.util.ConcurrentModificationException', null);
  }
  return null;
});
reg(`${AM}.merge(Object,Object,BiFunction)`, (ex, eu, [k, v, f]) => {
  const m = mapa(eu);
  semMudarMapa(ex, m);
  const e = m.t.achar(k);
  const novo = e && e.v !== null ? aplicar(ex, f, 'java.util.function.BiFunction', 'apply', [e.v, v]) : v;
  if (novo === null) { m.t.tirar(k); m.mod++; } else { if (!e) m.mod++; m.t.por(k, novo, true); }
  return novo;
});
reg(`${AM}.computeIfAbsent(Object,Function)`, (ex, eu, [k, f]) => {
  const m = mapa(eu);
  const e = m.t.achar(k);
  if (e && e.v !== null) return e.v;
  const v = aplicar(ex, f, 'java.util.function.Function', 'apply', [k]);
  if (v !== null) { m.t.por(k, v, true); m.mod++; }
  return v;
});
reg(`${AM}.toString()`, (ex, eu) => novoTexto(`{${mapa(eu).t.entradas().map(e => `${e.k === eu ? '(this Map)' : ex.paraTexto(e.k)}=${e.v === eu ? '(this Map)' : ex.paraTexto(e.v)}`).join(', ')}}`));
reg(`${AM}.equals(Object)`, (ex, eu, [o]) => {
  if (eu === o) return true;
  if (!(o instanceof Obj) || !o.nativo?.mapa) return false;
  const a = mapa(eu);
  const b = mapa(o);
  return a.t.tamanho === b.t.tamanho && a.t.entradas().every(e => { const x = b.t.achar(e.k); return !!x && ex.iguais(e.v, x.v); });
});
reg(`${AM}.hashCode()`, (ex, eu) => mapa(eu).t.entradas().reduce<number>((h, e) => (h + (ex.hashDe(e.k) ^ ex.hashDe(e.v))) | 0, 0));
reg('java.util.TreeMap.firstKey()', (ex, eu) => { const v = mapa(eu).t.entradas(); if (!v.length) ex.lancar('java.util.NoSuchElementException', null); return v[0].k; });
reg('java.util.TreeMap.lastKey()', (ex, eu) => { const v = mapa(eu).t.entradas(); if (!v.length) ex.lancar('java.util.NoSuchElementException', null); return v[v.length - 1].k; });

reg('java.util.Map.Entry.getKey()', (_ex, eu) => (eu as Obj).nativo.e.k);
reg('java.util.Map.Entry.getValue()', (_ex, eu) => (eu as Obj).nativo.e.v);
reg('java.util.Map.Entry.setValue(Object)', (_ex, eu, [v]) => { const e = (eu as Obj).nativo.e as Entrada; const a = e.v; e.v = v; return a; });

const mapaDe = (ex: Executor, pares: Valor[]): Obj => {
  const m = new Mapa(tabelaHash(ex, false));
  for (let i = 0; i < pares.length; i += 2) {
    if (pares[i] === null || pares[i + 1] === null) ex.lancar('java.lang.NullPointerException', null);
    if (m.t.achar(pares[i])) ex.lancar('java.lang.IllegalArgumentException', `duplicate key: ${ex.paraTexto(pares[i])}`);
    m.t.por(pares[i], pares[i + 1]);
  }
  m.imutavel = true;
  const o = new Obj(ex.classe('java.util.HashMap'));
  o.nativo = { mapa: m };
  return o;
};
for (let n = 0; n <= 5; n++) {
  reg(`java.util.Map.of(${Array.from({ length: n * 2 }, () => 'Object').join(',')})`, (ex, _, args) => mapaDe(ex, args));
}
reg('java.util.Map.entry(Object,Object)', (ex, _, [k, v]) => entradaComoObjeto(ex, { k, v, h: 0 }, null));
reg('java.util.Map.copyOf(Map)', (ex, _, [o]) => mapaDe(ex, mapa(o).t.entradas().flatMap(e => [e.k, e.v])));

/* ── Collections, Arrays, Objects ─────────────────────────────────────── */

reg('java.util.Collections.sort(List)', (ex, _, [l]) => { const x = lista(ex, l); semMudar(ex, x); x.v.sort((a, b) => ex.comparar(a, b)); x.mod++; return null; });
reg('java.util.Collections.sort(List,Comparator)', (ex, _, [l, c]) => { const x = lista(ex, l); semMudar(ex, x); x.v.sort(comparador(ex, c)); x.mod++; return null; });
reg('java.util.Collections.reverse(List)', (ex, _, [l]) => { const x = lista(ex, l); semMudar(ex, x); x.v.reverse(); return null; });
reg('java.util.Collections.shuffle(List)', (ex, _, [l]) => {
  const x = lista(ex, l);
  for (let i = x.v.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x.v[i], x.v[j]] = [x.v[j], x.v[i]];
  }
  return null;
});
const extremo = (ex: Executor, c: Valor, cmp: (a: Valor, b: Valor) => number, maior: boolean) => {
  const v = col(ex, c).itens();
  if (!v.length) ex.lancar('java.util.NoSuchElementException', null);
  return v.reduce((a, b) => ((maior ? cmp(b, a) > 0 : cmp(b, a) < 0) ? b : a));
};
reg('java.util.Collections.max(Collection)', (ex, _, [c]) => extremo(ex, c, (a, b) => ex.comparar(a, b), true));
reg('java.util.Collections.max(Collection,Comparator)', (ex, _, [c, k]) => extremo(ex, c, comparador(ex, k), true));
reg('java.util.Collections.min(Collection)', (ex, _, [c]) => extremo(ex, c, (a, b) => ex.comparar(a, b), false));
reg('java.util.Collections.min(Collection,Comparator)', (ex, _, [c, k]) => extremo(ex, c, comparador(ex, k), false));
reg('java.util.Collections.unmodifiableList(List)', (ex, _, [l]) => {
  const x = new Lista(ex, lista(ex, l).v);
  x.imutavel = true;
  return novaColecao(ex, 'java.util.ArrayList', x);
});
reg('java.util.Collections.unmodifiableMap(Map)', (ex, _, [m]) => {
  const o = new Obj(ex.classe('java.util.HashMap'));
  const n = new Mapa(mapa(m).t);
  n.imutavel = true;
  o.nativo = { mapa: n };
  return o;
});
reg('java.util.Collections.emptyList()', ex => novaLista(ex, [], true));
reg('java.util.Collections.frequency(Collection,Object)', (ex, _, [c, o]) => col(ex, c).itens().filter(x => (o === null ? x === null : ex.iguais(o, x))).length);

const ARR = 'java.util.Arrays';
const ordenarNumeros = (v: Valor) => {
  (v as Vetor).v.sort((a, b) => {
    const x = a as number | bigint;
    const y = b as number | bigint;
    if (typeof x === 'number' && typeof y === 'number' && (Number.isNaN(x) || Number.isNaN(y))) return Number.isNaN(x) ? (Number.isNaN(y) ? 0 : 1) : -1;
    return x < y ? -1 : x > y ? 1 : 0;
  });
  return null;
};
for (const t of ['int', 'long', 'double', 'char']) reg(`${ARR}.sort(${t}[])`, (_ex, _, [v]) => ordenarNumeros(v));
reg(`${ARR}.sort(Object[])`, (ex, _, [v]) => { (v as Vetor).v.sort((a, b) => ex.comparar(a, b)); return null; });
reg(`${ARR}.sort(Object[],Comparator)`, (ex, _, [v, c]) => { (v as Vetor).v.sort(comparador(ex, c)); return null; });
for (const t of ['int', 'double', 'boolean', 'char', 'Object']) reg(`${ARR}.fill(${t}[],${t})`, (_ex, _, [v, x]) => { (v as Vetor).v.fill(x); return null; });
reg(`${ARR}.copyOf(int[],int)`, (_ex, _, [v, n]) => {
  const a = v as Vetor;
  return new Vetor(a.t, Array.from({ length: n as number }, (_x, i) => (i < a.v.length ? a.v[i] : 0)));
});
reg(`${ARR}.copyOf(Object[],int)`, (_ex, _, [v, n]) => {
  const a = v as Vetor;
  return new Vetor(a.t, Array.from({ length: n as number }, (_x, i) => (i < a.v.length ? a.v[i] : null)));
});
reg(`${ARR}.equals(int[],int[])`, (_ex, _, [a, b]) => {
  if (a === b) return true;
  if (a === null || b === null) return false;
  return (a as Vetor).v.length === (b as Vetor).v.length && (a as Vetor).v.every((x, i) => x === (b as Vetor).v[i]);
});
reg(`${ARR}.asList(Object[])`, (ex, _, [v]) => {
  const l = new Lista(ex, (v as Vetor).v);
  l.tamanhoFixo = true;
  return novaColecao(ex, 'java.util.ArrayList', l);
});
const textoDoVetor = (_ex: Executor, v: Valor, f: (x: Valor) => string) => (v === null ? 'null' : `[${(v as Vetor).v.map(f).join(', ')}]`);
reg(`${ARR}.toString(int[])`, (ex, _, [v]) => novoTexto(textoDoVetor(ex, v, x => String(x))));
reg(`${ARR}.toString(long[])`, (ex, _, [v]) => novoTexto(textoDoVetor(ex, v, x => String(x))));
reg(`${ARR}.toString(char[])`, (ex, _, [v]) => novoTexto(textoDoVetor(ex, v, x => String.fromCharCode(x as number))));
reg(`${ARR}.toString(boolean[])`, (ex, _, [v]) => novoTexto(textoDoVetor(ex, v, x => String(x))));
reg(`${ARR}.toString(double[])`, (ex, _, [v]) => novoTexto(textoDoVetor(ex, v, x => doubleParaTexto(x as number))));
reg(`${ARR}.toString(Object[])`, (ex, _, [v]) => novoTexto(textoDoVetor(ex, v, x => ex.paraTexto(x))));
reg(`${ARR}.stream(int[])`, (ex, _, [v]) => novoFluxoInt(ex, [...(v as Vetor).v] as number[]));
reg(`${ARR}.stream(Object[])`, (ex, _, [v]) => novoFluxo(ex, [...(v as Vetor).v]));
reg('java.util.Objects.hash(Object[])', (ex, _, [v]) => (v === null ? 0 : (v as Vetor).v.reduce<number>((h, x) => (Math.imul(31, h) + ex.hashDe(x)) | 0, 1)));

/* ── Optional ─────────────────────────────────────────────────────────── */

function opcional(ex: Executor, v: Valor): Obj {
  const o = new Obj(ex.classe('java.util.Optional'));
  o.nativo = { v };
  return o;
}
const OPT = 'java.util.Optional';
const ov = (eu: Valor) => (eu as Obj).nativo.v as Valor;
reg(`${OPT}.empty()`, ex => opcional(ex, null));
reg(`${OPT}.of(Object)`, (ex, _, [v]) => { if (v === null) ex.lancar('java.lang.NullPointerException', null); return opcional(ex, v); });
reg(`${OPT}.ofNullable(Object)`, (ex, _, [v]) => opcional(ex, v));
reg(`${OPT}.get()`, (ex, eu) => { if (ov(eu) === null) ex.lancar('java.util.NoSuchElementException', 'No value present'); return ov(eu); });
reg(`${OPT}.orElseThrow()`, (ex, eu) => { if (ov(eu) === null) ex.lancar('java.util.NoSuchElementException', 'No value present'); return ov(eu); });
reg(`${OPT}.orElseThrow(Supplier)`, (ex, eu, [s]) => {
  if (ov(eu) !== null) return ov(eu);
  const x = aplicar(ex, s, 'java.util.function.Supplier', 'get', []);
  throw new (ExcecaoDoNativo())(x as Obj);
});
reg(`${OPT}.isPresent()`, (_ex, eu) => ov(eu) !== null);
reg(`${OPT}.isEmpty()`, (_ex, eu) => ov(eu) === null);
reg(`${OPT}.ifPresent(Consumer)`, (ex, eu, [f]) => { if (ov(eu) !== null) aplicar(ex, f, 'java.util.function.Consumer', 'accept', [ov(eu)]); return null; });
reg(`${OPT}.orElse(Object)`, (_ex, eu, [d]) => ov(eu) ?? d);
reg(`${OPT}.orElseGet(Supplier)`, (ex, eu, [s]) => ov(eu) ?? aplicar(ex, s, 'java.util.function.Supplier', 'get', []));
reg(`${OPT}.map(Function)`, (ex, eu, [f]) => (ov(eu) === null ? eu : opcional(ex, aplicar(ex, f, 'java.util.function.Function', 'apply', [ov(eu)]))));
reg(`${OPT}.filter(Predicate)`, (ex, eu, [f]) => (ov(eu) !== null && aplicar(ex, f, 'java.util.function.Predicate', 'test', [ov(eu)]) === true ? eu : opcional(ex, null)));
reg(`${OPT}.toString()`, (ex, eu) => novoTexto(ov(eu) === null ? 'Optional.empty' : `Optional[${ex.paraTexto(ov(eu))}]`));
reg(`${OPT}.equals(Object)`, (ex, eu, [o]) => o instanceof Obj && o.classe === (eu as Obj).classe && (ov(eu) === null ? ov(o) === null : ex.iguais(ov(eu), ov(o))));

function opcionalPrim(ex: Executor, q: string, v: number | null): Obj {
  const o = new Obj(ex.classe(q));
  o.nativo = { v };
  return o;
}
for (const [q, getter] of [['java.util.OptionalDouble', 'getAsDouble'], ['java.util.OptionalInt', 'getAsInt']] as const) {
  reg(`${q}.isPresent()`, (_ex, eu) => (eu as Obj).nativo.v !== null);
  reg(`${q}.${getter}()`, (ex, eu) => { const v = (eu as Obj).nativo.v; if (v === null) ex.lancar('java.util.NoSuchElementException', 'No value present'); return v; });
  reg(`${q}.orElse(${q.endsWith('Double') ? 'double' : 'int'})`, (_ex, eu, [d]) => (eu as Obj).nativo.v ?? d);
}

/* Lançar de dentro de um nativo a exceção que o programa deu. */
let excecaoDoNativo: (new (o: Obj) => Error) | null = null;
export function registrarExcecao(c: new (o: Obj) => Error) { excecaoDoNativo = c; }
const ExcecaoDoNativo = () => excecaoDoNativo!;

/* ── Fluxos ───────────────────────────────────────────────────────────── */

function novoFluxo(ex: Executor, itens: Valor[]): Obj {
  const o = new Obj(ex.classe('java.util.stream.Stream'));
  o.nativo = { interface: 'java.util.stream.Stream', itens };
  return o;
}
function novoFluxoInt(ex: Executor, itens: number[]): Obj {
  const o = new Obj(ex.classe('java.util.stream.IntStream'));
  o.nativo = { interface: 'java.util.stream.IntStream', itens };
  return o;
}
function novoFluxoDouble(ex: Executor, itens: number[]): Obj {
  const o = new Obj(ex.classe('java.util.stream.DoubleStream'));
  o.nativo = { interface: 'java.util.stream.DoubleStream', itens };
  return o;
}
const it = (eu: Valor) => (eu as Obj).nativo.itens as Valor[];
const ST = 'java.util.stream.Stream';
reg(`${ST}.filter(Predicate)`, (ex, eu, [p]) => novoFluxo(ex, it(eu).filter(x => aplicar(ex, p, 'java.util.function.Predicate', 'test', [x]) === true)));
reg(`${ST}.map(Function)`, (ex, eu, [f]) => novoFluxo(ex, it(eu).map(x => aplicar(ex, f, 'java.util.function.Function', 'apply', [x]))));
reg(`${ST}.mapToInt(ToIntFunction)`, (ex, eu, [f]) => novoFluxoInt(ex, it(eu).map(x => aplicar(ex, f, 'java.util.function.ToIntFunction', 'applyAsInt', [x]) as number)));
reg(`${ST}.mapToDouble(ToDoubleFunction)`, (ex, eu, [f]) => novoFluxoDouble(ex, it(eu).map(x => aplicar(ex, f, 'java.util.function.ToDoubleFunction', 'applyAsDouble', [x]) as number)));
reg(`${ST}.sorted()`, (ex, eu) => novoFluxo(ex, [...it(eu)].sort((a, b) => ex.comparar(a, b))));
reg(`${ST}.sorted(Comparator)`, (ex, eu, [c]) => novoFluxo(ex, [...it(eu)].sort(comparador(ex, c))));
reg(`${ST}.distinct()`, (ex, eu) => {
  const s = conjunto(ex, true);
  for (const x of it(eu)) s.adicionar(x);
  return novoFluxo(ex, s.itens());
});
reg(`${ST}.limit(long)`, (ex, eu, [n]) => novoFluxo(ex, it(eu).slice(0, Number(n))));
reg(`${ST}.skip(long)`, (ex, eu, [n]) => novoFluxo(ex, it(eu).slice(Number(n))));
reg(`${ST}.forEach(Consumer)`, (ex, eu, [f]) => { for (const x of it(eu)) aplicar(ex, f, 'java.util.function.Consumer', 'accept', [x]); return null; });
reg(`${ST}.toList()`, (ex, eu) => novaLista(ex, [...it(eu)], true));
reg(`${ST}.count()`, (_ex, eu) => BigInt(it(eu).length));
reg(`${ST}.min(Comparator)`, (ex, eu, [c]) => opcional(ex, it(eu).length ? it(eu).reduce((a, b) => (comparador(ex, c)(b, a) < 0 ? b : a)) : null));
reg(`${ST}.max(Comparator)`, (ex, eu, [c]) => opcional(ex, it(eu).length ? it(eu).reduce((a, b) => (comparador(ex, c)(b, a) > 0 ? b : a)) : null));
reg(`${ST}.findFirst()`, (ex, eu) => { if (it(eu)[0] === null) ex.lancar('java.lang.NullPointerException', null); return opcional(ex, it(eu)[0] ?? null); });
reg(`${ST}.anyMatch(Predicate)`, (ex, eu, [p]) => it(eu).some(x => aplicar(ex, p, 'java.util.function.Predicate', 'test', [x]) === true));
reg(`${ST}.allMatch(Predicate)`, (ex, eu, [p]) => it(eu).every(x => aplicar(ex, p, 'java.util.function.Predicate', 'test', [x]) === true));
reg(`${ST}.noneMatch(Predicate)`, (ex, eu, [p]) => !it(eu).some(x => aplicar(ex, p, 'java.util.function.Predicate', 'test', [x]) === true));
reg(`${ST}.reduce(Object,BinaryOperator)`, (ex, eu, [ini0, f]) => it(eu).reduce((a, b) => aplicar(ex, f, 'java.util.function.BiFunction', 'apply', [a, b]), ini0));
reg(`${ST}.collect(Collector)`, (_ex, eu, [c]) => (c as Obj).nativo.coletar(it(eu)));
reg(`${ST}.of(Object[])`, (ex, _, [v]) => novoFluxo(ex, [...(v as Vetor).v]));

const IS = 'java.util.stream.IntStream';
const iit = (eu: Valor) => (eu as Obj).nativo.itens as number[];
reg(`${IS}.filter(IntPredicate)`, (ex, eu, [p]) => novoFluxoInt(ex, iit(eu).filter(x => aplicar(ex, p, 'java.util.function.IntPredicate', 'test', [x]) === true)));
reg(`${IS}.sum()`, (_ex, eu) => iit(eu).reduce((a, b) => (a + b) | 0, 0));
reg(`${IS}.average()`, (ex, eu) => opcionalPrim(ex, 'java.util.OptionalDouble', iit(eu).length ? iit(eu).reduce((a, b) => a + b, 0) / iit(eu).length : null));
reg(`${IS}.max()`, (ex, eu) => opcionalPrim(ex, 'java.util.OptionalInt', iit(eu).length ? Math.max(...iit(eu)) : null));
reg(`${IS}.min()`, (ex, eu) => opcionalPrim(ex, 'java.util.OptionalInt', iit(eu).length ? Math.min(...iit(eu)) : null));
reg(`${IS}.count()`, (_ex, eu) => BigInt(iit(eu).length));
reg(`${IS}.boxed()`, (ex, eu) => novoFluxo(ex, iit(eu).map(x => encaixar('Integer', x))));
reg(`${IS}.range(int,int)`, (ex, _, [a, b]) => novoFluxoInt(ex, Array.from({ length: Math.max(0, (b as number) - (a as number)) }, (_x, i) => (a as number) + i)));
reg(`${IS}.rangeClosed(int,int)`, (ex, _, [a, b]) => novoFluxoInt(ex, Array.from({ length: Math.max(0, (b as number) - (a as number) + 1) }, (_x, i) => (a as number) + i)));
const DS = 'java.util.stream.DoubleStream';
reg(`${DS}.sum()`, (_ex, eu) => iit(eu).reduce((a, b) => a + b, 0));
reg(`${DS}.average()`, (ex, eu) => opcionalPrim(ex, 'java.util.OptionalDouble', iit(eu).length ? iit(eu).reduce((a, b) => a + b, 0) / iit(eu).length : null));
reg(`${DS}.count()`, (_ex, eu) => BigInt(iit(eu).length));

const coletor = (ex: Executor, coletar: (itens: Valor[]) => Valor): Obj => {
  const o = new Obj(ex.classe('java.util.stream.Collector'));
  o.nativo = { coletar };
  return o;
};
const CO = 'java.util.stream.Collectors';
reg(`${CO}.toList()`, ex => coletor(ex, itens => novaLista(ex, [...itens])));
reg(`${CO}.toSet()`, ex => coletor(ex, itens => { const s = conjunto(ex, false); for (const x of itens) s.adicionar(x); return novaColecao(ex, 'java.util.HashSet', s); }));
reg(`${CO}.joining()`, ex => coletor(ex, itens => novoTexto(itens.map(x => txt(ex, x)).join(''))));
reg(`${CO}.joining(CharSequence)`, (ex, _, [d]) => coletor(ex, itens => novoTexto(itens.map(x => txt(ex, x)).join(txt(ex, d)))));
reg(`${CO}.counting()`, ex => coletor(ex, itens => encaixar('Long', BigInt(itens.length))));
reg(`${CO}.groupingBy(Function)`, (ex, _, [f]) => coletor(ex, itens => {
  const m = new Mapa(tabelaHash(ex, false));
  for (const x of itens) {
    const k = aplicar(ex, f, 'java.util.function.Function', 'apply', [x]);
    if (k === null) ex.lancar('java.lang.NullPointerException', 'element cannot be mapped to a null key');
    let e = m.t.achar(k);
    if (!e) { m.t.por(k, novaLista(ex, [])); e = m.t.achar(k)!; }
    lista(ex, e.v).adicionar(x);
  }
  const o = new Obj(ex.classe('java.util.HashMap'));
  o.nativo = { mapa: m };
  return o;
}));

/* ── java.lang: Object, Class, String ─────────────────────────────────── */

reg('java.lang.Object.equals(Object)', (_ex, eu, [o]) => {
  if (eu instanceof Obj && eu.nativo?.igual) return eu.nativo.igual(o);
  return eu === o;
});
reg('java.lang.Object.hashCode()', (_ex, eu) => {
  if (eu instanceof Obj && eu.nativo?.hash) return eu.nativo.hash();
  return (eu as Obj | Vetor | Funcao).id;
});
reg('java.lang.Object.toString()', (ex, eu) => {
  if (eu instanceof Obj && eu.nativo?.texto) return novoTexto(eu.nativo.texto());
  if (eu instanceof Funcao) return novoTexto(`${eu.descricao}/0x${eu.id.toString(16)}@${eu.id.toString(16)}`);
  const h = ex.hash(eu);
  return novoTexto(`${ex.classeDe(eu).binario}@${(h >>> 0).toString(16)}`);
});
reg('java.lang.Object.getClass()', (ex, eu) => ex.objetoDeClasse(ex.classeDe(eu)));
reg('java.lang.Class.getName()', (_ex, eu) => novoTexto(((eu as Obj).nativo.classe as Classe).binario));
reg('java.lang.Class.getSimpleName()', (_ex, eu) => {
  const c = (eu as Obj).nativo.classe as Classe;
  return novoTexto(c.anonima ? '' : c.nome);
});

const S = 'java.lang.String';
const s = (eu: Valor) => texto(eu as string);
const indiceDoTexto = (ex: Executor, i: number, n: number) => {
  if (i < 0 || i >= n) ex.lancar('java.lang.StringIndexOutOfBoundsException', `Index ${i} out of bounds for length ${n}`);
};
reg(`${S}.length()`, (_ex, eu) => s(eu).length);
reg(`${S}.isEmpty()`, (_ex, eu) => s(eu).length === 0);
reg(`${S}.isBlank()`, (_ex, eu) => s(eu).trim().length === 0);
reg(`${S}.charAt(int)`, (ex, eu, [i]) => { indiceDoTexto(ex, i as number, s(eu).length); return s(eu).charCodeAt(i as number); });
reg(`${S}.equals(Object)`, (_ex, eu, [o]) => ehTexto(o) && texto(o) === s(eu));
reg(`${S}.equalsIgnoreCase(String)`, (_ex, eu, [o]) => o !== null && texto(o as string).toLowerCase() === s(eu).toLowerCase());
const compararTextos = (a: string, b: string) => {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) if (a.charCodeAt(i) !== b.charCodeAt(i)) return a.charCodeAt(i) - b.charCodeAt(i);
  return a.length - b.length;
};
reg(`${S}.compareTo(String)`, (ex, eu, [o]) => { if (o === null) ex.lancar('java.lang.NullPointerException', null); return compararTextos(s(eu), texto(o as string)); });
reg(`${S}.compareTo(Object)`, (_ex, eu, [o]) => compararTextos(s(eu), texto(o as string)));
reg(`${S}.compareToIgnoreCase(String)`, (_ex, eu, [o]) => compararTextos(s(eu).toUpperCase().toLowerCase(), texto(o as string).toUpperCase().toLowerCase()));
reg(`${S}.startsWith(String)`, (_ex, eu, [o]) => s(eu).startsWith(texto(o as string)));
reg(`${S}.endsWith(String)`, (_ex, eu, [o]) => s(eu).endsWith(texto(o as string)));
reg(`${S}.hashCode()`, (_ex, eu) => hashDoTexto(s(eu)));
reg(`${S}.indexOf(int)`, (_ex, eu, [c]) => s(eu).indexOf(String.fromCharCode(c as number)));
reg(`${S}.indexOf(String)`, (_ex, eu, [o]) => s(eu).indexOf(texto(o as string)));
reg(`${S}.indexOf(String,int)`, (_ex, eu, [o, i]) => s(eu).indexOf(texto(o as string), Math.max(0, i as number)));
reg(`${S}.lastIndexOf(int)`, (_ex, eu, [c]) => s(eu).lastIndexOf(String.fromCharCode(c as number)));
reg(`${S}.lastIndexOf(String)`, (_ex, eu, [o]) => s(eu).lastIndexOf(texto(o as string)));
const sub = (ex: Executor, eu: Valor, a: number, b: number) => {
  const t = s(eu);
  if (a < 0 || b > t.length || a > b) ex.lancar('java.lang.StringIndexOutOfBoundsException', `Range [${a}, ${b}) out of bounds for length ${t.length}`);
  if (a === 0 && b === t.length) return eu;
  return novoTexto(t.slice(a, b));
};
reg(`${S}.substring(int)`, (ex, eu, [a]) => {
  const t = s(eu);
  if ((a as number) < 0 || (a as number) > t.length) ex.lancar('java.lang.StringIndexOutOfBoundsException', `Range [${a}, ${t.length}) out of bounds for length ${t.length}`);
  return sub(ex, eu, a as number, t.length);
});
reg(`${S}.substring(int,int)`, (ex, eu, [a, b]) => sub(ex, eu, a as number, b as number));
reg(`${S}.concat(String)`, (_ex, eu, [o]) => (texto(o as string).length ? novoTexto(s(eu) + texto(o as string)) : eu));
reg(`${S}.replace(char,char)`, (_ex, eu, [a, b]) => {
  const x = String.fromCharCode(a as number);
  return s(eu).includes(x) ? novoTexto(s(eu).split(x).join(String.fromCharCode(b as number))) : eu;
});
reg(`${S}.replace(CharSequence,CharSequence)`, (ex, eu, [a, b]) => novoTexto(s(eu).split(txt(ex, a)).join(txt(ex, b))));
const regex = (r: string) => new RegExp(r.replace(/\\p\{Alpha\}/g, '[A-Za-z]').replace(/\\p\{Punct\}/g, '[!-/:-@[-`{-~]'), 'g');
reg(`${S}.replaceAll(String,String)`, (_ex, eu, [a, b]) => novoTexto(s(eu).replace(regex(texto(a as string)), texto(b as string).replace(/\$(\d)/g, '$$$1'))));
reg(`${S}.matches(String)`, (_ex, eu, [r]) => new RegExp(`^(?:${texto(r as string)})$`).test(s(eu)));
reg(`${S}.contains(CharSequence)`, (ex, eu, [o]) => { if (o === null) ex.lancar('java.lang.NullPointerException', null); return s(eu).includes(txt(ex, o)); });
reg(`${S}.split(String)`, (ex, eu, [r]) => {
  const t = s(eu);
  if (!t.length) return new Vetor(ex.tipoString(), ['']);
  const partes = t.split(new RegExp(texto(r as string)));
  /* O Java tira as vazias do fim, e a do começo quando o separador casa vazio ali. */
  while (partes.length > 1 && partes[partes.length - 1] === '') partes.pop();
  if (partes.length === 1 && partes[0] === '' ) return new Vetor(ex.tipoString(), []);
  return new Vetor(ex.tipoString(), partes.map(novoTexto));
});
reg(`${S}.join(CharSequence,CharSequence[])`, (ex, _, [d, v]) => novoTexto((v as Vetor).v.map(x => txt(ex, x)).join(txt(ex, d))));
reg(`${S}.join(CharSequence,Iterable)`, (ex, _, [d, c]) => novoTexto(col(ex, c).itens().map(x => txt(ex, x)).join(txt(ex, d))));
reg(`${S}.toLowerCase()`, (_ex, eu) => (s(eu).toLowerCase() === s(eu) ? eu : novoTexto(s(eu).toLowerCase())));
reg(`${S}.toUpperCase()`, (_ex, eu) => (s(eu).toUpperCase() === s(eu) ? eu : novoTexto(s(eu).toUpperCase())));
// eslint-disable-next-line no-control-regex -- o `trim` do Java corta tudo até o espaço, controles inclusive
reg(`${S}.trim()`, (_ex, eu) => { const t = s(eu).replace(/^[\x00-\x20]+|[\x00-\x20]+$/g, ''); return t === s(eu) ? eu : novoTexto(t); });
reg(`${S}.strip()`, (_ex, eu) => { const t = s(eu).trim(); return t === s(eu) ? eu : novoTexto(t); });
reg(`${S}.repeat(int)`, (ex, eu, [n]) => {
  if ((n as number) < 0) ex.lancar('java.lang.IllegalArgumentException', `count is negative: ${n}`);
  return novoTexto(s(eu).repeat(n as number));
});
reg(`${S}.toString()`, (_ex, eu) => eu);
reg(`${S}.toCharArray()`, (_ex, eu) => new Vetor({ k: 'prim', nome: 'char' }, [...s(eu)].flatMap(c => [...Array(c.length)].map((_x, i) => c.charCodeAt(i)))));
reg(`${S}.intern()`, (_ex, eu) => s(eu));
reg(`${S}.format(String,Object[])`, (ex, _, [f, v]) => novoTexto(formatar(texto(f as string), (v as Vetor).v, x => ex.paraTexto(x))));
reg(`${S}.formatted(Object[])`, (ex, eu, [v]) => novoTexto(formatar(s(eu), (v as Vetor).v, x => ex.paraTexto(x))));
reg(`${S}.valueOf(Object)`, (ex, _, [o]) => (o === null ? 'null' : ehTexto(o) ? o : novoTexto(ex.paraTexto(o))));
reg(`${S}.valueOf(char[])`, (_ex, _, [v]) => novoTexto(String.fromCharCode(...((v as Vetor).v as number[]))));
reg(`${S}.valueOf(boolean)`, (_ex, _, [b]) => (b ? 'true' : 'false'));
reg(`${S}.valueOf(char)`, (_ex, _, [c]) => novoTexto(String.fromCharCode(c as number)));
reg(`${S}.valueOf(int)`, (_ex, _, [i]) => novoTexto(String(i)));
reg(`${S}.valueOf(long)`, (_ex, _, [i]) => novoTexto(String(i)));
reg(`${S}.valueOf(float)`, (_ex, _, [d]) => novoTexto(doubleParaTexto(d as number, true)));
reg(`${S}.valueOf(double)`, (_ex, _, [d]) => novoTexto(doubleParaTexto(d as number)));

/* StringBuilder */
const SB = 'java.lang.StringBuilder';
ini(`${SB}.<init>()`, (_ex, o) => { o.nativo = { s: '' }; });
ini(`${SB}.<init>(int)`, (_ex, o) => { o.nativo = { s: '' }; });
ini(`${SB}.<init>(String)`, (ex, o, [t]) => { if (t === null) ex.lancar('java.lang.NullPointerException', null); o.nativo = { s: texto(t as string) }; });
const sb = (eu: Valor) => (eu as Obj).nativo as { s: string };
const anexar = (f: (ex: Executor, v: Valor) => string): Nativo => (ex, eu, [v]) => { sb(eu).s += f(ex, v); return eu; };
reg(`${SB}.append(Object)`, anexar((ex, v) => ex.paraTexto(v)));
reg(`${SB}.append(String)`, anexar((_ex, v) => (v === null ? 'null' : texto(v as string))));
reg(`${SB}.append(CharSequence)`, anexar((ex, v) => (v === null ? 'null' : txt(ex, v))));
reg(`${SB}.append(char[])`, anexar((_ex, v) => String.fromCharCode(...((v as Vetor).v as number[]))));
reg(`${SB}.append(boolean)`, anexar((_ex, v) => String(v)));
reg(`${SB}.append(char)`, anexar((_ex, v) => String.fromCharCode(v as number)));
reg(`${SB}.append(int)`, anexar((_ex, v) => String(v)));
reg(`${SB}.append(long)`, anexar((_ex, v) => String(v)));
reg(`${SB}.append(float)`, anexar((_ex, v) => doubleParaTexto(v as number, true)));
reg(`${SB}.append(double)`, anexar((_ex, v) => doubleParaTexto(v as number)));
reg(`${SB}.deleteCharAt(int)`, (ex, eu, [i]) => {
  const t = sb(eu).s;
  if ((i as number) < 0 || (i as number) >= t.length) ex.lancar('java.lang.StringIndexOutOfBoundsException', `index ${i},length ${t.length}`);
  sb(eu).s = t.slice(0, i as number) + t.slice((i as number) + 1);
  return eu;
});
const inserir = (f: (v: Valor) => string): Nativo => (ex, eu, [i, v]) => {
  const t = sb(eu).s;
  if ((i as number) < 0 || (i as number) > t.length) ex.lancar('java.lang.StringIndexOutOfBoundsException', `offset ${i}, length ${t.length}`);
  sb(eu).s = t.slice(0, i as number) + f(v) + t.slice(i as number);
  return eu;
};
reg(`${SB}.insert(int,String)`, inserir(v => (v === null ? 'null' : texto(v as string))));
reg(`${SB}.insert(int,char)`, inserir(v => String.fromCharCode(v as number)));
reg(`${SB}.insert(int,int)`, inserir(v => String(v)));
reg(`${SB}.reverse()`, (_ex, eu) => { sb(eu).s = [...sb(eu).s].reverse().join(''); return eu; });
reg(`${SB}.setLength(int)`, (_ex, eu, [n]) => { sb(eu).s = sb(eu).s.slice(0, n as number).padEnd(n as number, '\0'); return null; });
reg(`${SB}.length()`, (_ex, eu) => sb(eu).s.length);
reg(`${SB}.isEmpty()`, (_ex, eu) => sb(eu).s.length === 0);
reg(`${SB}.charAt(int)`, (ex, eu, [i]) => {
  const t = sb(eu).s;
  if ((i as number) < 0 || (i as number) >= t.length) ex.lancar('java.lang.StringIndexOutOfBoundsException', `index ${i},length ${t.length}`);
  return t.charCodeAt(i as number);
});
reg(`${SB}.indexOf(String)`, (_ex, eu, [o]) => sb(eu).s.indexOf(texto(o as string)));
reg(`${SB}.toString()`, (_ex, eu) => novoTexto(sb(eu).s));
reg(`${SB}.compareTo(StringBuilder)`, (_ex, eu, [o]) => compararTextos(sb(eu).s, sb(o).s));

ini('java.util.StringJoiner.<init>(CharSequence)', (ex, o, [d]) => { o.nativo = { d: txt(ex, d), p: '', f: '', itens: [] as string[] }; });
ini('java.util.StringJoiner.<init>(CharSequence,CharSequence,CharSequence)', (ex, o, [d, p, f]) => { o.nativo = { d: txt(ex, d), p: txt(ex, p), f: txt(ex, f), itens: [] as string[] }; });
reg('java.util.StringJoiner.add(CharSequence)', (ex, eu, [v]) => { (eu as Obj).nativo.itens.push(v === null ? 'null' : txt(ex, v)); return eu; });
reg('java.util.StringJoiner.toString()', (_ex, eu) => { const n = (eu as Obj).nativo; return novoTexto(n.p + n.itens.join(n.d) + n.f); });

/* ── Math ─────────────────────────────────────────────────────────────── */

const M = 'java.lang.Math';
reg(`${M}.sqrt(double)`, (_ex, _, [a]) => Math.sqrt(a as number));
reg(`${M}.cbrt(double)`, (_ex, _, [a]) => Math.cbrt(a as number));
reg(`${M}.pow(double,double)`, (_ex, _, [a, b]) => Math.pow(a as number, b as number));
reg(`${M}.floor(double)`, (_ex, _, [a]) => Math.floor(a as number));
reg(`${M}.ceil(double)`, (_ex, _, [a]) => Math.ceil(a as number));
reg(`${M}.rint(double)`, (_ex, _, [a]) => {
  const x = a as number;
  const f = Math.floor(x);
  const d = x - f;
  return d > 0.5 ? f + 1 : d < 0.5 ? f : f % 2 === 0 ? f : f + 1;
});
reg(`${M}.round(double)`, (_ex, _, [a]) => {
  const x = a as number;
  if (Number.isNaN(x)) return 0n;
  if (x >= 9.223372036854776e18) return 9223372036854775807n;
  if (x <= -9.223372036854776e18) return -9223372036854775808n;
  return BigInt(Math.floor(x + 0.5));
});
reg(`${M}.round(float)`, (_ex, _, [a]) => {
  const x = a as number;
  if (Number.isNaN(x)) return 0;
  return Math.max(-2147483648, Math.min(2147483647, Math.floor(x + 0.5)));
});
reg(`${M}.random()`, () => Math.random());
reg(`${M}.abs(int)`, (_ex, _, [a]) => Math.abs(a as number) | 0);
reg(`${M}.abs(long)`, (_ex, _, [a]) => BigInt.asIntN(64, (a as bigint) < 0n ? -(a as bigint) : (a as bigint)));
reg(`${M}.abs(float)`, (_ex, _, [a]) => Math.abs(a as number));
reg(`${M}.abs(double)`, (_ex, _, [a]) => Math.abs(a as number));
for (const t of ['int', 'float', 'double']) {
  reg(`${M}.max(${t},${t})`, (_ex, _, [a, b]) => Math.max(a as number, b as number));
  reg(`${M}.min(${t},${t})`, (_ex, _, [a, b]) => Math.min(a as number, b as number));
}
reg(`${M}.max(long,long)`, (_ex, _, [a, b]) => ((a as bigint) > (b as bigint) ? a : b));
reg(`${M}.min(long,long)`, (_ex, _, [a, b]) => ((a as bigint) < (b as bigint) ? a : b));
reg(`${M}.floorDiv(int,int)`, (ex, _, [a, b]) => { if (b === 0) ex.lancar('java.lang.ArithmeticException', '/ by zero'); return Math.floor((a as number) / (b as number)) | 0; });
reg(`${M}.floorMod(int,int)`, (ex, _, [a, b]) => { if (b === 0) ex.lancar('java.lang.ArithmeticException', '/ by zero'); return (((a as number) % (b as number)) + (b as number)) % (b as number); });
reg(`${M}.hypot(double,double)`, (_ex, _, [a, b]) => Math.hypot(a as number, b as number));
reg(`${M}.log(double)`, (_ex, _, [a]) => Math.log(a as number));
reg(`${M}.log10(double)`, (_ex, _, [a]) => Math.log10(a as number));
reg(`${M}.sin(double)`, (_ex, _, [a]) => Math.sin(a as number));
reg(`${M}.cos(double)`, (_ex, _, [a]) => Math.cos(a as number));
reg(`${M}.tan(double)`, (_ex, _, [a]) => Math.tan(a as number));
const exato = (ex: Executor, r: number) => { if (r > 2147483647 || r < -2147483648) ex.lancar('java.lang.ArithmeticException', 'integer overflow'); return r; };
reg(`${M}.addExact(int,int)`, (ex, _, [a, b]) => exato(ex, (a as number) + (b as number)));
reg(`${M}.multiplyExact(int,int)`, (ex, _, [a, b]) => exato(ex, (a as number) * (b as number)));
reg(`${M}.toIntExact(long)`, (ex, _, [a]) => exato(ex, Number(a)));

/* ── As caixas ────────────────────────────────────────────────────────── */

/** O `parseInt` do Java: aceita sinal, e só dígitos; nada de espaço nem de ponto. */
function lerInteiro(ex: Executor, v: Valor, longo: boolean): number | bigint {
  if (v === null) ex.lancar('java.lang.NumberFormatException', 'Cannot parse null string: null');
  const t = texto(v as string);
  if (!/^[+-]?\d+$/.test(t)) ex.lancar('java.lang.NumberFormatException', `For input string: "${t}"`);
  const n = BigInt(t);
  const [min, max] = longo ? [-9223372036854775808n, 9223372036854775807n] : [-2147483648n, 2147483647n];
  if (n < min || n > max) ex.lancar('java.lang.NumberFormatException', `For input string: "${t}"${longo ? '' : ''}`);
  return longo ? n : Number(n);
}

/** O `parseDouble`: aceita espaço em volta, ponto, expoente, e as palavras do Java. */
export function lerReal(ex: Executor, v: Valor): number {
  if (v === null) ex.lancar('java.lang.NullPointerException', null);
  const original = texto(v as string);
  const t = original.trim();
  if (!t.length) ex.lancar('java.lang.NumberFormatException', 'empty String');
  if (/^[+-]?(NaN)$/.test(t)) return NaN;
  if (/^[+-]?Infinity$/.test(t)) return t.startsWith('-') ? -Infinity : Infinity;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?[fFdD]?$/.test(t)) ex.lancar('java.lang.NumberFormatException', `For input string: "${original}"`);
  return Number(t.replace(/[fFdD]$/, ''));
}

const valorDa = (eu: Valor) => (eu as Caixa).v;
const caixaNumero = (tipo: 'Integer' | 'Long' | 'Double' | 'Float' | 'Short' | 'Byte') => {
  const q = `java.lang.${tipo}`;
  const comoNum = (eu: Valor) => {
    const v = valorDa(eu);
    return typeof v === 'bigint' ? Number(v) : (v as number);
  };
  reg(`${q}.intValue()`, (_ex, eu) => { const v = valorDa(eu); return typeof v === 'bigint' ? Number(BigInt.asIntN(32, v)) : tipo === 'Double' || tipo === 'Float' ? (Number.isNaN(v as number) ? 0 : Math.max(-2147483648, Math.min(2147483647, Math.trunc(v as number)))) : (v as number); });
  reg(`${q}.longValue()`, (_ex, eu) => { const v = valorDa(eu); return typeof v === 'bigint' ? v : BigInt(Math.trunc(Number.isNaN(v as number) ? 0 : (v as number))); });
  reg(`${q}.floatValue()`, (_ex, eu) => Math.fround(comoNum(eu)));
  reg(`${q}.doubleValue()`, (_ex, eu) => comoNum(eu));
  reg(`${q}.toString()`, (ex, eu) => novoTexto(ex.paraTexto(eu)));
  reg(`${q}.hashCode()`, (ex, eu) => ex.hashDe(eu));
  reg(`${q}.equals(Object)`, (_ex, eu, [o]) => o instanceof Caixa && o.tipo === (eu as Caixa).tipo && (tipo === 'Double' || tipo === 'Float' ? Object.is(o.v, valorDa(eu)) || (o.v === valorDa(eu) && o.v !== 0) : o.v === valorDa(eu)));
  reg(`${q}.compareTo(${tipo})`, (_ex, eu, [o]) => { const a = valorDa(eu) as number; const b = valorDa(o) as number; return a < b ? -1 : a > b ? 1 : 0; });
  reg(`${q}.compareTo(Object)`, (_ex, eu, [o]) => { const a = valorDa(eu) as number; const b = valorDa(o) as number; return a < b ? -1 : a > b ? 1 : 0; });
};
for (const t of ['Integer', 'Long', 'Double', 'Float', 'Short', 'Byte'] as const) caixaNumero(t);

const I = 'java.lang.Integer';
reg(`${I}.toString(int)`, (_ex, _, [i]) => novoTexto(String(i)));
reg(`${I}.toBinaryString(int)`, (_ex, _, [i]) => novoTexto(((i as number) >>> 0).toString(2)));
reg(`${I}.toHexString(int)`, (_ex, _, [i]) => novoTexto(((i as number) >>> 0).toString(16)));
reg(`${I}.parseInt(String)`, (ex, _, [v]) => lerInteiro(ex, v, false));
reg(`${I}.valueOf(String)`, (ex, _, [v]) => encaixar('Integer', lerInteiro(ex, v, false)));
reg(`${I}.valueOf(int)`, (_ex, _, [i]) => encaixar('Integer', i as number));
reg(`${I}.compare(int,int)`, (_ex, _, [a, b]) => ((a as number) < (b as number) ? -1 : a === b ? 0 : 1));
reg(`${I}.sum(int,int)`, (_ex, _, [a, b]) => ((a as number) + (b as number)) | 0);
reg(`${I}.max(int,int)`, (_ex, _, [a, b]) => Math.max(a as number, b as number));
reg(`${I}.min(int,int)`, (_ex, _, [a, b]) => Math.min(a as number, b as number));
const L = 'java.lang.Long';
reg(`${L}.toString(long)`, (_ex, _, [i]) => novoTexto(String(i)));
reg(`${L}.parseLong(String)`, (ex, _, [v]) => lerInteiro(ex, v, true));
reg(`${L}.valueOf(String)`, (ex, _, [v]) => encaixar('Long', lerInteiro(ex, v, true)));
reg(`${L}.valueOf(long)`, (_ex, _, [i]) => encaixar('Long', i as bigint));
reg(`${L}.compare(long,long)`, (_ex, _, [a, b]) => ((a as bigint) < (b as bigint) ? -1 : a === b ? 0 : 1));
reg(`${L}.sum(long,long)`, (_ex, _, [a, b]) => BigInt.asIntN(64, (a as bigint) + (b as bigint)));
const D = 'java.lang.Double';
reg(`${D}.toString(double)`, (_ex, _, [d]) => novoTexto(doubleParaTexto(d as number)));
reg(`${D}.valueOf(String)`, (ex, _, [v]) => encaixar('Double', lerReal(ex, v)));
reg(`${D}.valueOf(double)`, (_ex, _, [d]) => encaixar('Double', d as number));
reg(`${D}.parseDouble(String)`, (ex, _, [v]) => lerReal(ex, v));
reg(`${D}.isNaN(double)`, (_ex, _, [d]) => Number.isNaN(d));
reg(`${D}.isInfinite(double)`, (_ex, _, [d]) => d === Infinity || d === -Infinity);
reg(`${D}.isNaN()`, (_ex, eu) => Number.isNaN(valorDa(eu)));
reg(`${D}.compare(double,double)`, (_ex, _, [a, b]) => {
  const x = a as number;
  const y = b as number;
  if (x < y) return -1;
  if (x > y) return 1;
  if (Object.is(x, y)) return 0;
  if (Number.isNaN(x)) return Number.isNaN(y) ? 0 : 1;
  if (Number.isNaN(y)) return -1;
  return Object.is(x, -0) ? -1 : 1;
});
reg(`${D}.sum(double,double)`, (_ex, _, [a, b]) => (a as number) + (b as number));
reg(`${D}.max(double,double)`, (_ex, _, [a, b]) => Math.max(a as number, b as number));
reg(`${D}.min(double,double)`, (_ex, _, [a, b]) => Math.min(a as number, b as number));
reg('java.lang.Float.parseFloat(String)', (ex, _, [v]) => Math.fround(lerReal(ex, v)));
reg('java.lang.Float.valueOf(float)', (_ex, _, [d]) => encaixar('Float', d as number));
reg('java.lang.Short.valueOf(short)', (_ex, _, [d]) => encaixar('Short', d as number));
reg('java.lang.Byte.valueOf(byte)', (_ex, _, [d]) => encaixar('Byte', d as number));

const B = 'java.lang.Boolean';
reg(`${B}.parseBoolean(String)`, (_ex, _, [v]) => v !== null && texto(v as string).toLowerCase() === 'true');
reg(`${B}.booleanValue()`, (_ex, eu) => valorDa(eu));
reg(`${B}.valueOf(boolean)`, (_ex, _, [b]) => encaixar('Boolean', b as boolean));
reg(`${B}.valueOf(String)`, (_ex, _, [v]) => encaixar('Boolean', v !== null && texto(v as string).toLowerCase() === 'true'));
reg(`${B}.toString(boolean)`, (_ex, _, [b]) => (b ? 'true' : 'false'));
reg(`${B}.toString()`, (_ex, eu) => (valorDa(eu) ? 'true' : 'false'));
reg(`${B}.hashCode()`, (_ex, eu) => (valorDa(eu) ? 1231 : 1237));
reg(`${B}.equals(Object)`, (_ex, eu, [o]) => o instanceof Caixa && o.tipo === 'Boolean' && o.v === valorDa(eu));
reg(`${B}.compareTo(Boolean)`, (_ex, eu, [o]) => (valorDa(eu) === valorDa(o) ? 0 : valorDa(eu) ? 1 : -1));
reg(`${B}.compareTo(Object)`, (_ex, eu, [o]) => (valorDa(eu) === valorDa(o) ? 0 : valorDa(eu) ? 1 : -1));

const C = 'java.lang.Character';
const ch = (c: Valor) => String.fromCharCode(c as number);
reg(`${C}.valueOf(char)`, (_ex, _, [c]) => encaixar('Character', c as number));
reg(`${C}.charValue()`, (_ex, eu) => valorDa(eu));
reg(`${C}.hashCode()`, (_ex, eu) => valorDa(eu));
reg(`${C}.equals(Object)`, (_ex, eu, [o]) => o instanceof Caixa && o.tipo === 'Character' && o.v === valorDa(eu));
reg(`${C}.toString()`, (_ex, eu) => novoTexto(ch(valorDa(eu) as number)));
reg(`${C}.toString(char)`, (_ex, _, [c]) => novoTexto(ch(c)));
reg(`${C}.compareTo(Character)`, (_ex, eu, [o]) => (valorDa(eu) as number) - (valorDa(o) as number));
reg(`${C}.compareTo(Object)`, (_ex, eu, [o]) => (valorDa(eu) as number) - (valorDa(o) as number));
reg(`${C}.isLowerCase(char)`, (_ex, _, [c]) => ch(c) !== ch(c).toUpperCase() && ch(c) === ch(c).toLowerCase());
reg(`${C}.isUpperCase(char)`, (_ex, _, [c]) => ch(c) !== ch(c).toLowerCase() && ch(c) === ch(c).toUpperCase());
reg(`${C}.isDigit(char)`, (_ex, _, [c]) => /\p{Nd}/u.test(ch(c)));
reg(`${C}.isLetter(char)`, (_ex, _, [c]) => /\p{L}/u.test(ch(c)));
reg(`${C}.isLetterOrDigit(char)`, (_ex, _, [c]) => /[\p{L}\p{Nd}]/u.test(ch(c)));
reg(`${C}.isAlphabetic(int)`, (_ex, _, [c]) => /\p{Alphabetic}/u.test(ch(c)));
// eslint-disable-next-line no-control-regex -- os separadores de informação contam como espaço no Java
reg(`${C}.isWhitespace(char)`, (_ex, _, [c]) => /[\t\n\x0b\f\r\x1c-\x1f ]/.test(ch(c)) || (/\s/.test(ch(c)) && ![0xa0, 0x2007, 0x202f].includes(c as number)));
reg(`${C}.toLowerCase(char)`, (_ex, _, [c]) => ch(c).toLowerCase().charCodeAt(0));
reg(`${C}.toUpperCase(char)`, (_ex, _, [c]) => { const u = ch(c).toUpperCase(); return u.length === 1 ? u.charCodeAt(0) : c; });
reg(`${C}.getNumericValue(char)`, (_ex, _, [c]) => { const x = ch(c); if (/\d/.test(x)) return Number(x); if (/[a-z]/i.test(x)) return x.toLowerCase().charCodeAt(0) - 87; return -1; });

/* ── System, PrintStream, Thread, Enum, Throwable ─────────────────────── */

APOS_INICIAR['java.lang.System'] = ex => {
  const sys = ex.classe('java.lang.System');
  const canal = (k: 'out' | 'err') => {
    const o = new Obj(ex.classe('java.io.PrintStream'));
    o.nativo = { canal: k };
    return o;
  };
  ex.estaticos.set(sys.campos.get('out')!, canal('out'));
  ex.estaticos.set(sys.campos.get('err')!, canal('err'));
  const entrada = new Obj(ex.classe('java.io.InputStream'));
  entrada.nativo = { entrada: true };
  ex.estaticos.set(sys.campos.get('in')!, entrada);
};
reg('java.lang.System.currentTimeMillis()', () => BigInt(Date.now()));
reg('java.lang.System.getenv(String)', (ex, _, [n]) => {
  if (n === null) ex.lancar('java.lang.NullPointerException', null);
  const v = ex.opcoes.env?.[texto(n as string)];
  return v === undefined ? null : novoTexto(v);
});
reg('java.lang.System.nanoTime()', () => BigInt(Math.round(performance.now() * 1e6)));
reg('java.lang.System.exit(int)', (_ex, _, [n]) => { throw new (saidaDoNativo!)(n as number); });
reg('java.lang.System.lineSeparator()', () => '\n');
let saidaDoNativo: (new (n: number) => Error) | null = null;
export function registrarSaida(c: new (n: number) => Error) { saidaDoNativo = c; }

const PS = 'java.io.PrintStream';
const canal = (eu: Valor) => (eu as Obj).nativo.canal as 'out' | 'err';
const imprimir = (f: (ex: Executor, v: Valor) => string, fim: string): Nativo => (ex, eu, [v]) => { ex.escrever(canal(eu), f(ex, v) + fim); return null; };
const comoTexto: Record<string, (ex: Executor, v: Valor) => string> = {
  boolean: (_ex, v) => String(v),
  char: (_ex, v) => String.fromCharCode(v as number),
  int: (_ex, v) => String(v),
  long: (_ex, v) => String(v),
  float: (_ex, v) => doubleParaTexto(v as number, true),
  double: (_ex, v) => doubleParaTexto(v as number),
  'char[]': (ex, v) => { if (v === null) ex.lancar('java.lang.NullPointerException', null); return String.fromCharCode(...((v as Vetor).v as number[])); },
  String: (_ex, v) => (v === null ? 'null' : texto(v as string)),
  Object: (ex, v) => ex.paraTexto(v),
};
for (const [t, f] of Object.entries(comoTexto)) {
  reg(`${PS}.print(${t})`, imprimir(f, ''));
  reg(`${PS}.println(${t})`, imprimir(f, '\n'));
}
reg(`${PS}.println()`, (ex, eu) => { ex.escrever(canal(eu), '\n'); return null; });
reg(`${PS}.flush()`, () => null);
reg(`${PS}.close()`, () => null);
const imprimirFormatado: Nativo = (ex, eu, [f, v]) => {
  if (f === null) ex.lancar('java.lang.NullPointerException', null);
  ex.escrever(canal(eu), formatar(texto(f as string), (v as Vetor).v, x => ex.paraTexto(x)));
  return eu;
};
reg(`${PS}.printf(String,Object[])`, imprimirFormatado);
reg(`${PS}.format(String,Object[])`, imprimirFormatado);
reg('java.io.InputStream.close()', () => null);

reg('java.lang.Thread.sleep(long)', () => null);
reg('java.lang.Thread.run()', () => null);

const E = 'java.lang.Enum';
reg(`${E}.name()`, (_ex, eu) => (eu as Obj).nativo.nome);
reg(`${E}.ordinal()`, (_ex, eu) => (eu as Obj).nativo.ordinal);
reg(`${E}.toString()`, (_ex, eu) => (eu as Obj).nativo.nome);
reg(`${E}.compareTo(Object)`, (ex, eu, [o]) => {
  if (o === null) ex.lancar('java.lang.NullPointerException', null);
  return (eu as Obj).nativo.ordinal - (o as Obj).nativo.ordinal;
});
reg(`${E}.compareTo(Enum)`, (_ex, eu, [o]) => (eu as Obj).nativo.ordinal - (o as Obj).nativo.ordinal);
reg(`${E}.equals(Object)`, (_ex, eu, [o]) => eu === o);
reg(`${E}.hashCode()`, (_ex, eu) => (eu as Obj).id);

const T = 'java.lang.Throwable';
reg(`${T}.printStackTrace()`, (ex, eu) => { ex.escrever('err', ex.textoDoRastro(eu as Obj)); return null; });
reg(`${T}.addSuppressed(Throwable)`, (_ex, eu, [o]) => { ((eu as Obj).nativo.suprimidas ??= []).push(o); return null; });
reg(`${T}.getSuppressed()`, (ex, eu) => new Vetor(tipoDaClasse(ex.classe(T)), [...((eu as Obj).nativo?.suprimidas ?? [])]));

/* ── Scanner: a entrada do teclado, em pt-BR ──────────────────────────── */

/**
 * O `Scanner` lê com o `Locale` do computador, e o do clube é pt-BR: o
 * `nextDouble` espera `3,5`, e `3.5` lança `InputMismatchException`. É a
 * mesma regra que faz o `printf` escrever vírgula — e a armadilha que todo
 * programa brasileiro encontra uma vez.
 */
interface Leitor { fonte: () => string; pos: () => number; andar: (n: number) => void; fechado: boolean }

const leitor = (eu: Valor) => (eu as Obj).nativo as Leitor;
ini('java.util.Scanner.<init>(InputStream)', (ex, o) => {
  o.nativo = { fonte: () => ex.entrada, pos: () => ex.posEntrada, andar: (n: number) => { ex.posEntrada += n; }, fechado: false } satisfies Leitor;
});
ini('java.util.Scanner.<init>(String)', (_ex, o, [t]) => {
  const fonte = texto(t as string);
  let p = 0;
  o.nativo = { fonte: () => fonte, pos: () => p, andar: (n: number) => { p += n; }, fechado: false } satisfies Leitor;
});
const fechadoOuNao = (ex: Executor, l: Leitor) => { if (l.fechado) ex.lancar('java.lang.IllegalStateException', 'Scanner closed'); };
/** O próximo pedaço sem espaço, sem consumir: onde começa e onde termina. */
const proximoToken = (l: Leitor): { ini: number; fim: number; t: string } | null => {
  const f = l.fonte();
  let i = l.pos();
  while (i < f.length && /\s/.test(f[i])) i++;
  if (i >= f.length) return null;
  let j = i;
  while (j < f.length && !/\s/.test(f[j])) j++;
  return { ini: i, fim: j, t: f.slice(i, j) };
};
const ehInteiroBr = (t: string) => /^[+-]?\d{1,3}(\.\d{3})*$|^[+-]?\d+$/.test(t);
const ehRealBr = (t: string) => /^[+-]?((\d{1,3}(\.\d{3})+|\d+)(,\d*)?|,\d+)$/.test(t) || /^[+-]?(NaN|∞|Infinity)$/.test(t);
const SC = 'java.util.Scanner';
reg(`${SC}.close()`, (_ex, eu) => { leitor(eu).fechado = true; return null; });
reg(`${SC}.hasNext()`, (ex, eu) => { fechadoOuNao(ex, leitor(eu)); return proximoToken(leitor(eu)) !== null; });
reg(`${SC}.hasNextLine()`, (ex, eu) => { fechadoOuNao(ex, leitor(eu)); return leitor(eu).pos() < leitor(eu).fonte().length; });
reg(`${SC}.hasNextInt()`, (_ex, eu) => { const t = proximoToken(leitor(eu)); return !!t && ehInteiroBr(t.t) && Math.abs(Number(t.t.replace(/\./g, ''))) <= 2147483648; });
reg(`${SC}.hasNextLong()`, (_ex, eu) => { const t = proximoToken(leitor(eu)); return !!t && ehInteiroBr(t.t); });
reg(`${SC}.hasNextDouble()`, (_ex, eu) => { const t = proximoToken(leitor(eu)); return !!t && ehRealBr(t.t); });
const tomar = (ex: Executor, eu: Valor, aceita: (t: string) => boolean): string => {
  const l = leitor(eu);
  fechadoOuNao(ex, l);
  const t = proximoToken(l);
  if (!t) ex.lancar('java.util.NoSuchElementException', null);
  if (!aceita(t.t)) ex.lancar('java.util.InputMismatchException', `For input string: "${t.t}"`);
  l.andar(t.fim - l.pos());
  return t.t;
};
reg(`${SC}.next()`, (ex, eu) => novoTexto(tomar(ex, eu, () => true)));
reg(`${SC}.nextInt()`, (ex, eu) => {
  const l = leitor(eu);
  const t = proximoToken(l);
  if (t && !ehInteiroBr(t.t)) {
    fechadoOuNao(ex, l);
    ex.lancar('java.util.InputMismatchException', null);
  }
  const n = Number(tomar(ex, eu, ehInteiroBr).replace(/\./g, ''));
  if (n > 2147483647 || n < -2147483648) ex.lancar('java.util.InputMismatchException', null);
  return n;
});
reg(`${SC}.nextLong()`, (ex, eu) => {
  const t = proximoToken(leitor(eu));
  if (t && !ehInteiroBr(t.t)) ex.lancar('java.util.InputMismatchException', null);
  return BigInt(tomar(ex, eu, ehInteiroBr).replace(/\./g, ''));
});
reg(`${SC}.nextDouble()`, (ex, eu) => {
  const t = proximoToken(leitor(eu));
  if (t && !ehRealBr(t.t)) ex.lancar('java.util.InputMismatchException', null);
  return Number(tomar(ex, eu, ehRealBr).replace(/\./g, '').replace(',', '.'));
});
reg(`${SC}.nextBoolean()`, (ex, eu) => {
  const t = proximoToken(leitor(eu));
  if (t && !/^(true|false)$/i.test(t.t)) ex.lancar('java.util.InputMismatchException', null);
  return tomar(ex, eu, () => true).toLowerCase() === 'true';
});
reg(`${SC}.nextLine()`, (ex, eu) => {
  const l = leitor(eu);
  fechadoOuNao(ex, l);
  const f = l.fonte();
  const p = l.pos();
  if (p >= f.length) ex.lancar('java.util.NoSuchElementException', 'No line found');
  const fim = f.indexOf('\n', p);
  const linha = fim < 0 ? f.slice(p) : f.slice(p, fim);
  l.andar((fim < 0 ? f.length : fim + 1) - p);
  return novoTexto(linha.replace(/\r$/, ''));
});

/* ── Random: o gerador do Java, para a semente dar a mesma sequência ──── */

const MULT = 0x5deece66dn;
const MASCARA = (1n << 48n) - 1n;
ini('java.util.Random.<init>()', (_ex, o) => { o.nativo = { semente: (BigInt(Math.floor(Math.random() * 2 ** 48)) ^ MULT) & MASCARA }; });
ini('java.util.Random.<init>(long)', (_ex, o, [s0]) => { o.nativo = { semente: ((s0 as bigint) ^ MULT) & MASCARA }; });
const proximo = (eu: Valor, bits: number): number => {
  const n = (eu as Obj).nativo;
  n.semente = (n.semente * MULT + 0xbn) & MASCARA;
  return Number(BigInt.asIntN(32, n.semente >> BigInt(48 - bits)));
};
const R = 'java.util.Random';
reg(`${R}.nextInt()`, (_ex, eu) => proximo(eu, 32));
const limitado = (ex: Executor, eu: Valor, limite: number): number => {
  if (limite <= 0) ex.lancar('java.lang.IllegalArgumentException', 'bound must be positive');
  let r = proximo(eu, 31);
  const m = limite - 1;
  if ((limite & m) === 0) return Number((BigInt(limite) * BigInt(r)) >> 31n);
  for (let u = r; u - (r = u % limite) + m < 0 || u - r + m > 2147483647; u = proximo(eu, 31));
  return r;
};
reg(`${R}.nextInt(int)`, (ex, eu, [b]) => limitado(ex, eu, b as number));
reg(`${R}.nextInt(int,int)`, (ex, eu, [a, b]) => {
  if ((a as number) >= (b as number)) ex.lancar('java.lang.IllegalArgumentException', 'bound must be greater than origin');
  return (a as number) + limitado(ex, eu, (b as number) - (a as number));
});
reg(`${R}.nextDouble()`, (_ex, eu) => (proximo(eu, 26) * 2 ** 27 + (proximo(eu, 27) >>> 0)) * 2 ** -53);
reg(`${R}.nextBoolean()`, (_ex, eu) => proximo(eu, 1) !== 0);

/* ── Arquivos: a pasta do projeto ─────────────────────────────────────── */

ini('java.io.FileReader.<init>(String)', (ex, o, [n]) => {
  const nome = texto(n as string);
  const conteudo = ex.arquivos.get(nome);
  if (conteudo === undefined) ex.lancar('java.io.FileNotFoundException', `${nome} (No such file or directory)`);
  o.nativo = { texto: conteudo, pos: 0 };
});
ini('java.io.BufferedReader.<init>(Reader)', (_ex, o, [r]) => { o.nativo = (r as Obj).nativo; });
reg('java.io.Reader.read()', (_ex, eu) => {
  const n = (eu as Obj).nativo;
  return n.pos < n.texto.length ? n.texto.charCodeAt(n.pos++) : -1;
});
reg('java.io.Reader.close()', () => null);
reg('java.io.BufferedReader.readLine()', (_ex, eu) => {
  const n = (eu as Obj).nativo;
  if (n.pos >= n.texto.length) return null;
  const fim = n.texto.indexOf('\n', n.pos);
  const linha = fim < 0 ? n.texto.slice(n.pos) : n.texto.slice(n.pos, fim);
  n.pos = fim < 0 ? n.texto.length : fim + 1;
  return novoTexto(linha.replace(/\r$/, ''));
});
const escritor = (ex: Executor, o: Obj, nome: string, anexar: boolean) => {
  if (!anexar || !ex.arquivos.has(nome)) ex.arquivos.set(nome, '');
  o.nativo = { escrever: (t: string) => ex.arquivos.set(nome, ex.arquivos.get(nome)! + t) };
};
ini('java.io.FileWriter.<init>(String)', (ex, o, [n]) => escritor(ex, o, texto(n as string), false));
ini('java.io.FileWriter.<init>(String,boolean)', (ex, o, [n, a]) => escritor(ex, o, texto(n as string), a as boolean));
ini('java.io.BufferedWriter.<init>(Writer)', (_ex, o, [w]) => { o.nativo = (w as Obj).nativo; });
ini('java.io.PrintWriter.<init>(Writer)', (_ex, o, [w]) => { o.nativo = (w as Obj).nativo; });
ini('java.io.PrintWriter.<init>(String)', (ex, o, [n]) => escritor(ex, o, texto(n as string), false));
const W = 'java.io.Writer';
const escreve = (eu: Valor, t: string) => { (eu as Obj).nativo.escrever(t); return null; };
reg(`${W}.write(String)`, (_ex, eu, [t]) => escreve(eu, texto(t as string)));
reg(`${W}.flush()`, () => null);
reg(`${W}.close()`, () => null);
reg('java.io.BufferedWriter.newLine()', (_ex, eu) => escreve(eu, '\n'));
const PW = 'java.io.PrintWriter';
reg(`${PW}.write(String)`, (_ex, eu, [t]) => escreve(eu, texto(t as string)));
reg(`${PW}.flush()`, () => null);
reg(`${PW}.close()`, () => null);
reg(`${PW}.print(String)`, (_ex, eu, [t]) => escreve(eu, t === null ? 'null' : texto(t as string)));
reg(`${PW}.print(Object)`, (ex, eu, [t]) => escreve(eu, ex.paraTexto(t)));
reg(`${PW}.println()`, (_ex, eu) => escreve(eu, '\n'));
reg(`${PW}.println(int)`, (_ex, eu, [t]) => escreve(eu, `${t}\n`));
reg(`${PW}.println(double)`, (_ex, eu, [t]) => escreve(eu, `${doubleParaTexto(t as number)}\n`));
reg(`${PW}.println(String)`, (_ex, eu, [t]) => escreve(eu, `${t === null ? 'null' : texto(t as string)}\n`));
reg(`${PW}.println(Object)`, (ex, eu, [t]) => escreve(eu, `${ex.paraTexto(t)}\n`));
reg(`${PW}.printf(String,Object[])`, (ex, eu, [f, v]) => { escreve(eu, formatar(texto(f as string), (v as Vetor).v, x => ex.paraTexto(x))); return eu; });

export { hashDoDouble, hashDoLong };
