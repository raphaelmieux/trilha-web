import type { DeclTipo, ArquivoJava, Metodo as MetodoDecl, Construtor as ConstrutorDecl, Campo as CampoDecl, Declarador, Parametro } from './javaSintaxe';

/**
 * Os tipos do Java da plataforma, e as contas entre eles.
 *
 * Os nomes saem como o `javac` os escreve nas mensagens: o nome simples
 * (`String`, `List<Integer>`, `int[]`), sem o pacote — é o que aparece em
 * "String cannot be converted to int".
 */

export type Prim = 'int' | 'long' | 'double' | 'float' | 'boolean' | 'char' | 'byte' | 'short';

export type Tipo =
  | { k: 'prim'; nome: Prim }
  | { k: 'void' }
  | { k: 'null' }
  | { k: 'classe'; c: Classe; args: Tipo[] }
  | { k: 'var'; nome: string; limite: Tipo | null; id: number }
  | { k: 'vetor'; t: Tipo }
  | { k: 'curinga'; limite: { sentido: 'extends' | 'super'; t: Tipo } | null }
  /** O tipo de algo que já deu erro: não gera erro nenhum em cascata. */
  | { k: 'erro' };

export interface Campo {
  nome: string;
  t: Tipo;
  mods: Set<string>;
  dono: Classe;
  decl: CampoDecl | null;
  declarador: Declarador | null;
  /** O componente do registro, ou a constante do enum. */
  componente?: boolean;
  constanteDeEnum?: boolean;
}

export interface Metodo {
  nome: string;
  dono: Classe;
  params: Tipo[];
  nomesDosParams: string[];
  varargs: boolean;
  ret: Tipo;
  mods: Set<string>;
  genericos: Extract<Tipo, { k: 'var' }>[];
  throws: Tipo[];
  decl: MetodoDecl | ConstrutorDecl | null;
  construtor: boolean;
  /** Os parâmetros como foram escritos, para a mensagem do construtor do registro. */
  paramsDecl?: Parametro[];
  /** O que a plataforma escreve: o acessor do registro, o `values()` do enum. */
  sintetico?: 'acessor' | 'values' | 'valueOf' | 'ordinal' | 'name' | 'construtorPadrao' | 'construtorDoRegistro';
}

export interface Classe {
  nome: string;
  qualificado: string;
  pacote: string;
  tipo: 'class' | 'interface' | 'enum' | 'record';
  genericos: Extract<Tipo, { k: 'var' }>[];
  mae: Tipo | null;
  interfaces: Tipo[];
  campos: Map<string, Campo>;
  metodos: Metodo[];
  construtores: Metodo[];
  mods: Set<string>;
  decl: DeclTipo | null;
  arquivo: ArquivoJava | null;
  biblioteca: boolean;
  externa: Classe | null;
  internas: Map<string, Classe>;
  constantes: string[];
  /** A classe anônima, ou a local: não tem nome que se escreva. */
  anonima?: boolean;
  /** O nome binário, como o `getClass().getName()` e o rastro de pilha o escrevem: `Main$1`, `Conta$Movimento`. */
  binario: string;
}

let proximoId = 1;
export function novaVar(nome: string, limite: Tipo | null = null): Extract<Tipo, { k: 'var' }> {
  return { k: 'var', nome, limite, id: proximoId++ };
}

export const INT: Tipo = { k: 'prim', nome: 'int' };
export const LONG: Tipo = { k: 'prim', nome: 'long' };
export const DOUBLE: Tipo = { k: 'prim', nome: 'double' };
export const FLOAT: Tipo = { k: 'prim', nome: 'float' };
export const BOOLEAN: Tipo = { k: 'prim', nome: 'boolean' };
export const CHAR: Tipo = { k: 'prim', nome: 'char' };
export const BYTE: Tipo = { k: 'prim', nome: 'byte' };
export const SHORT: Tipo = { k: 'prim', nome: 'short' };
export const VOID: Tipo = { k: 'void' };
export const NULO: Tipo = { k: 'null' };
export const ERRO: Tipo = { k: 'erro' };

export const prim = (nome: Prim): Tipo => ({ k: 'prim', nome });

export const ehPrim = (t: Tipo, ...nomes: Prim[]): boolean => t.k === 'prim' && (nomes.length === 0 || nomes.includes(t.nome));
export const ehNumerico = (t: Tipo) => t.k === 'prim' && t.nome !== 'boolean';
export const ehInteiro = (t: Tipo) => t.k === 'prim' && ['int', 'long', 'char', 'byte', 'short'].includes(t.nome);

/** O nome que o `javac` escreve. */
export function nomeDoTipo(t: Tipo): string {
  switch (t.k) {
    case 'prim': return t.nome;
    case 'void': return 'void';
    case 'null': return '<null>';
    case 'erro': return '<any>';
    case 'var': return t.nome;
    case 'vetor': return `${nomeDoTipo(t.t)}[]`;
    case 'curinga': return t.limite ? `? ${t.limite.sentido} ${nomeDoTipo(t.limite.t)}` : '?';
    case 'classe': {
      const base = nomeDaClasse(t.c);
      return t.args.length ? `${base}<${t.args.map(nomeDoTipo).join(',')}>` : base;
    }
  }
}

/**
 * O nome simples, mesmo da classe interna: `Pessoa`, e não `Main.Pessoa`. É o
 * que o formatador do `javac` faz quando o nome não é ambíguo.
 */
let qualificados = false;

/**
 * As mensagens com o nome inteiro da classe — `java.lang.String`, `class
 * clube.App` —, que é como elas saem quando quem chama o `javac` é o Maven.
 * O `javac` da linha de comando encurta os nomes que não são ambíguos; o
 * maven-compiler-plugin o chama pela API `javax.tools` e recebe a mensagem
 * sem esse acabamento. São duas telas do mesmo compilador, e a vereda mostra
 * as duas.
 */
export function comNomesQualificados<T>(f: () => T): T {
  const antes = qualificados;
  qualificados = true;
  try {
    return f();
  } finally {
    qualificados = antes;
  }
}

export function nomeDaClasse(c: Classe): string {
  if (c.anonima) return `<anonymous ${c.mae ? nomeDoTipo(c.mae) : 'Object'}>`;
  return qualificados ? c.qualificado : c.nome;
}

export function tipoDaClasse(c: Classe, args?: Tipo[]): Tipo {
  return { k: 'classe', c, args: args ?? [] };
}

/* ── Substituição de genéricos ────────────────────────────────────────── */

export type Substituicao = Map<number, Tipo>;

export function substituir(t: Tipo, s: Substituicao): Tipo {
  if (!s.size) return t;
  switch (t.k) {
    case 'var': return s.get(t.id) ?? t;
    case 'vetor': return { k: 'vetor', t: substituir(t.t, s) };
    case 'classe': return t.args.length ? { k: 'classe', c: t.c, args: t.args.map(a => substituir(a, s)) } : t;
    case 'curinga': return t.limite ? { k: 'curinga', limite: { sentido: t.limite.sentido, t: substituir(t.limite.t, s) } } : t;
    default: return t;
  }
}

/** A substituição dos genéricos da classe pelos argumentos do tipo. Tipo cru: os genéricos viram o limite deles. */
export function substituicaoDe(t: Tipo): Substituicao {
  const s: Substituicao = new Map();
  if (t.k !== 'classe') return s;
  t.c.genericos.forEach((g, i) => {
    const a = t.args[i];
    if (a) s.set(g.id, a.k === 'curinga' ? (a.limite?.sentido === 'extends' ? a.limite.t : objeto()) : a);
  });
  return s;
}

/** O `Object` da biblioteca, achado a partir de qualquer classe. */
let OBJECT: Classe | null = null;
export function registrarObject(c: Classe) { OBJECT = c; }
export function objeto(): Tipo {
  if (!OBJECT) throw new Error('Object não registrado');
  return tipoDaClasse(OBJECT);
}
export function classeObject(): Classe {
  if (!OBJECT) throw new Error('Object não registrado');
  return OBJECT;
}

/* ── Hierarquia ───────────────────────────────────────────────────────── */

/** Os supertipos diretos, com os genéricos já substituídos. */
export function supertiposDiretos(t: Tipo): Tipo[] {
  if (t.k !== 'classe') return [];
  const s = substituicaoDe(t);
  const r: Tipo[] = [];
  if (t.c.mae) r.push(substituir(t.c.mae, s));
  for (const i of t.c.interfaces) r.push(substituir(i, s));
  if (!t.c.mae && t.c !== OBJECT) r.push(objeto());
  return r;
}

/** O tipo `t` visto como a classe `c`: `ArrayList<String>` como `List` é `List<String>`. */
export function comoSuper(t: Tipo, c: Classe): Tipo | null {
  if (t.k === 'var') return t.limite ? comoSuper(t.limite, c) : c === OBJECT ? objeto() : null;
  if (t.k === 'vetor') return c === OBJECT ? objeto() : null;
  if (t.k !== 'classe') return null;
  if (t.c === c) return t;
  const vistos = new Set<Classe>();
  const ir = (x: Tipo): Tipo | null => {
    if (x.k !== 'classe') return null;
    if (x.c === c) return x;
    if (vistos.has(x.c)) return null;
    vistos.add(x.c);
    for (const s of supertiposDiretos(x)) {
      const r = ir(s);
      if (r) return r;
    }
    return null;
  };
  return ir(t);
}

export function ehSubclasse(a: Classe, b: Classe): boolean {
  return comoSuper(tipoDaClasse(a), b) !== null;
}

export function mesmoTipo(a: Tipo, b: Tipo): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'prim': return a.nome === (b as typeof a).nome;
    case 'var': return a.id === (b as typeof a).id;
    case 'vetor': return mesmoTipo(a.t, (b as typeof a).t);
    case 'classe': {
      const bb = b as typeof a;
      if (a.c !== bb.c) return false;
      if (!a.args.length || !bb.args.length) return true;
      return a.args.length === bb.args.length && a.args.every((x, i) => mesmoTipo(x, bb.args[i]));
    }
    case 'curinga': {
      const bb = b as typeof a;
      if (!a.limite || !bb.limite) return !a.limite && !bb.limite;
      return a.limite.sentido === bb.limite.sentido && mesmoTipo(a.limite.t, bb.limite.t);
    }
    default: return true;
  }
}

/** O argumento de tipo `a` cabe onde se pede `b` (com curinga). */
function argumentoCabe(a: Tipo, b: Tipo): boolean {
  if (b.k === 'curinga') {
    if (!b.limite) return true;
    if (b.limite.sentido === 'extends') return ehSubtipo(a.k === 'curinga' ? (a.limite?.t ?? objeto()) : a, b.limite.t);
    return ehSubtipo(b.limite.t, a.k === 'curinga' ? (a.limite?.t ?? objeto()) : a);
  }
  if (a.k === 'erro' || b.k === 'erro') return true;
  return mesmoTipo(a, b);
}

/** Subtipo de referência: `ArrayList<String>` é `List<String>`, mas não `List<Object>`. */
export function ehSubtipo(a: Tipo, b: Tipo): boolean {
  if (a.k === 'erro' || b.k === 'erro') return true;
  if (b.k === 'classe' && b.c === OBJECT && a.k !== 'prim' && a.k !== 'void') return true;
  if (a.k === 'null') return b.k !== 'prim' && b.k !== 'void';
  if (a.k === 'prim' || b.k === 'prim') return a.k === 'prim' && b.k === 'prim' && a.nome === b.nome;
  if (b.k === 'var') return a.k === 'var' && a.id === b.id;
  if (a.k === 'var') return a.limite ? ehSubtipo(a.limite, b) : false;
  if (a.k === 'vetor') {
    if (b.k !== 'vetor') return false;
    if (a.t.k === 'prim' || b.t.k === 'prim') return mesmoTipo(a.t, b.t);
    return ehSubtipo(a.t, b.t);
  }
  if (a.k !== 'classe' || b.k !== 'classe') return false;
  const sup = comoSuper(a, b.c);
  if (!sup || sup.k !== 'classe') return false;
  /* Tipo cru de um lado: conversão sem conferir os argumentos (com aviso, no javac). */
  if (!b.args.length || !sup.args.length) return true;
  return sup.args.length === b.args.length && sup.args.every((x, i) => argumentoCabe(x, b.args[i]));
}

/* ── Primitivos, caixas e conversões ──────────────────────────────────── */

const CAIXAS: Record<Prim, string> = {
  int: 'Integer', long: 'Long', double: 'Double', float: 'Float', boolean: 'Boolean', char: 'Character', byte: 'Byte', short: 'Short',
};

let classesDeCaixa: Map<string, Classe> = new Map();
export function registrarCaixas(m: Map<string, Classe>) { classesDeCaixa = m; }

export function caixaDe(p: Prim): Tipo | null {
  const c = classesDeCaixa.get(CAIXAS[p]);
  return c ? tipoDaClasse(c) : null;
}

export function primDaCaixa(t: Tipo): Prim | null {
  if (t.k !== 'classe') return null;
  for (const [p, n] of Object.entries(CAIXAS)) if (t.c.qualificado === `java.lang.${n}`) return p as Prim;
  return null;
}

/** O tipo sem a caixa: `Integer` é `int`. */
export function semCaixa(t: Tipo): Tipo {
  const p = primDaCaixa(t);
  return p ? prim(p) : t;
}

const ORDEM_LARGA: Prim[] = ['byte', 'short', 'int', 'long', 'float', 'double'];

/** O alargamento primitivo: `int` cabe em `long`, `char` cabe em `int`. */
export function alarga(de: Prim, para: Prim): boolean {
  if (de === para) return true;
  if (de === 'boolean' || para === 'boolean') return false;
  if (para === 'char') return false;
  if (de === 'char') return ['int', 'long', 'float', 'double'].includes(para);
  if (para === 'byte') return false;
  return ORDEM_LARGA.indexOf(de) >= 0 && ORDEM_LARGA.indexOf(de) < ORDEM_LARGA.indexOf(para);
}

/**
 * A atribuição do Java (JLS 5.2): alargamento, caixa e tirar da caixa, e
 * subtipo. A constante inteira que cabe num `byte`, `short` ou `char` também
 * vale — é por isso que `char c = 65;` compila e `char c = x;` não.
 */
export function atribuivel(de: Tipo, para: Tipo, constanteInt?: number): boolean {
  if (de.k === 'erro' || para.k === 'erro') return true;
  if (de.k === 'void') return false;
  if (de.k === 'prim' && para.k === 'prim') {
    if (alarga(de.nome, para.nome)) return true;
    if (constanteInt !== undefined && ['int', 'short', 'char', 'byte'].includes(de.nome)) {
      if (para.nome === 'byte') return constanteInt >= -128 && constanteInt <= 127;
      if (para.nome === 'short') return constanteInt >= -32768 && constanteInt <= 32767;
      if (para.nome === 'char') return constanteInt >= 0 && constanteInt <= 65535;
    }
    return false;
  }
  if (de.k === 'prim') {
    /* Caixa: `int` vai para `Integer`, `Number`, `Object`, `Comparable<Integer>`. */
    const cx = caixaDe(de.nome);
    if (cx && ehSubtipo(cx, para)) return true;
    if (constanteInt !== undefined && para.k === 'classe') {
      const p = primDaCaixa(para);
      if (p && ['byte', 'short', 'char'].includes(p)) return atribuivel(de, prim(p), constanteInt);
    }
    return false;
  }
  if (para.k === 'prim') {
    const p = primDaCaixa(de);
    return !!p && alarga(p, para.nome);
  }
  return ehSubtipo(de, para);
}

/** A conversão de invocação: igual à de atribuição, sem a regra da constante. */
export function cabeNoParametro(de: Tipo, para: Tipo, estrita = false): boolean {
  if (estrita) {
    if (de.k === 'prim' && para.k === 'prim') return alarga(de.nome, para.nome);
    if (de.k === 'prim' || para.k === 'prim') return false;
    return ehSubtipo(de, para);
  }
  return atribuivel(de, para);
}

/** A promoção numérica binária: o tipo de `a + b` entre números. */
export function promover(a: Tipo, b: Tipo): Tipo | null {
  const pa = semCaixa(a);
  const pb = semCaixa(b);
  if (pa.k !== 'prim' || pb.k !== 'prim' || pa.nome === 'boolean' || pb.nome === 'boolean') return null;
  for (const n of ['double', 'float', 'long'] as Prim[]) if (pa.nome === n || pb.nome === n) return prim(n);
  return INT;
}

/** A conversão explícita, o cast, é aceita? */
export function castAceito(de: Tipo, para: Tipo): boolean {
  if (de.k === 'erro' || para.k === 'erro') return true;
  if (de.k === 'prim' && para.k === 'prim') return (de.nome === 'boolean') === (para.nome === 'boolean');
  if (de.k === 'prim') return atribuivel(de, para);
  if (para.k === 'prim') {
    const p = primDaCaixa(de);
    if (p) return alarga(p, para.nome);
    /* `(int) objeto`: Object, Number e Comparable podem ser um Integer. */
    const cx = caixaDe(para.nome);
    return !!cx && ehSubtipo(cx, de);
  }
  if (de.k === 'null') return true;
  if (ehSubtipo(de, para) || ehSubtipo(para, de)) return true;
  /* Interface com classe não final: pode haver uma subclasse que implementa. */
  const ehInterface = (t: Tipo) => t.k === 'classe' && t.c.tipo === 'interface';
  const final = (t: Tipo) => t.k === 'classe' && (t.c.mods.has('final') || t.c.tipo === 'record' || t.c.tipo === 'enum');
  if ((ehInterface(de) && !final(para)) || (ehInterface(para) && !final(de))) return true;
  if (de.k === 'var' || para.k === 'var') return true;
  return false;
}

/** O tipo apagado: o que existe em tempo de execução. */
export function apagar(t: Tipo): Tipo {
  switch (t.k) {
    case 'var': return t.limite ? apagar(t.limite) : objeto();
    case 'classe': return t.args.length ? tipoDaClasse(t.c) : t;
    case 'vetor': return { k: 'vetor', t: apagar(t.t) };
    case 'curinga': return t.limite?.sentido === 'extends' ? apagar(t.limite.t) : objeto();
    default: return t;
  }
}

/** O nome do tipo apagado, como ele vai na chave dos métodos nativos: `java.util.List`, `int`, `java.lang.Object[]`. */
export function chaveDoTipo(t: Tipo): string {
  const a = apagar(t);
  switch (a.k) {
    case 'prim': return a.nome;
    case 'classe': return a.c.qualificado;
    case 'vetor': return `${chaveDoTipo(a.t)}[]`;
    default: return nomeDoTipo(a);
  }
}

/** A interface funcional: o único método abstrato que ela tem. */
export function metodoFuncional(t: Tipo): Metodo | null {
  if (t.k !== 'classe' || t.c.tipo !== 'interface') return null;
  const abstratos = new Map<string, Metodo>();
  const vistos = new Set<Classe>();
  const ir = (c: Classe) => {
    if (vistos.has(c)) return;
    vistos.add(c);
    for (const m of c.metodos) {
      if (!m.mods.has('abstract')) continue;
      /* Os métodos de Object (`equals`, `toString`) não contam. */
      if (['equals', 'hashCode', 'toString'].includes(m.nome)) continue;
      const k = `${m.nome}/${m.params.length}`;
      if (!abstratos.has(k)) abstratos.set(k, m);
    }
    for (const i of c.interfaces) if (i.k === 'classe') ir(i.c);
  };
  ir(t.c);
  return abstratos.size === 1 ? [...abstratos.values()][0] : null;
}

/** O método da interface funcional com os genéricos do tipo alvo. */
export function assinaturaFuncional(t: Tipo): { m: Metodo; params: Tipo[]; ret: Tipo } | null {
  const m = metodoFuncional(t);
  if (!m || t.k !== 'classe') return null;
  /* O tipo da função de `Predicate<? super Integer>` é o de `Predicate<Integer>` (JLS 9.9). */
  const semCuringa: Tipo = {
    k: 'classe', c: t.c,
    args: t.args.map((a, i) => (a.k === 'curinga' ? (a.limite ? a.limite.t : (t.c.genericos[i]?.limite ?? objeto())) : a)),
  };
  const sup = comoSuper(semCuringa, m.dono);
  const s = sup ? substituicaoDe(sup) : new Map();
  return { m, params: m.params.map(p => substituir(p, s)), ret: substituir(m.ret, s) };
}
