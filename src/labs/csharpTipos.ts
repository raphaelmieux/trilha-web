/**
 * Os tipos do C# da plataforma, como o analisador os enxerga.
 *
 * - `nom`: um tipo com nome — `int`, `string`, `List<Membro>`, `Func<int, bool>`,
 *   a classe, o registro ou a interface de quem estuda. Os predefinidos usam
 *   a palavra do C# (`int`, e não `Int32`), que é como o compilador os
 *   escreve nas mensagens.
 * - `anul`: o `?`. Em tipo de valor (`int?`) é outro tipo, `Nullable<int>`, e
 *   o compilador recusa usá-lo onde se pede `int`. Em tipo de referência
 *   (`string?`) é só uma anotação: o programa compila, e o que o compilador
 *   faz é **avisar** — `warning CS8600` —, porque o projeto do `dotnet new`
 *   liga `<Nullable>enable</Nullable>`.
 * - `vetor`, `tupla`: `int[]` e `(int, string)`.
 * - `var`: o parâmetro de um genérico, `T`, que a inferência troca.
 * - `nulo`: o tipo do `null` escrito, que só cabe em referência ou em `T?`.
 * - `anonimo`: o objeto de `new { Nome = "Ana" }`.
 * - `lambda`: a função anônima antes de saber em que delegado ela vai caber.
 * - `dyn`: o que o analisador não conseguiu descobrir. Ele nunca gera erro,
 *   porque recusar um programa certo é pior do que deixar passar um errado —
 *   a regra dos simuladores de Dart, de Kotlin e de Swift.
 */

export type Tipo =
  | { k: 'nom'; nome: string; args: Tipo[] }
  | { k: 'anul'; t: Tipo }
  | { k: 'vetor'; t: Tipo }
  | { k: 'tupla'; itens: Tipo[]; nomes: (string | null)[] }
  | { k: 'var'; nome: string }
  | { k: 'nulo' }
  | { k: 'anonimo'; campos: { nome: string; t: Tipo }[] }
  | { k: 'lambda'; params: number }
  | { k: 'dyn' };

export const nom = (nome: string, args: Tipo[] = []): Tipo => ({ k: 'nom', nome, args });
export const anul = (t: Tipo): Tipo => (t.k === 'anul' || t.k === 'dyn' ? t : { k: 'anul', t });

export const DYN: Tipo = { k: 'dyn' };
export const NULO: Tipo = { k: 'nulo' };
export const INT = nom('int');
export const LONG = nom('long');
export const DOUBLE = nom('double');
export const FLOAT = nom('float');
export const DECIMAL = nom('decimal');
export const BOOL = nom('bool');
export const CHAR = nom('char');
export const STRING = nom('string');
export const OBJECT = nom('object');
export const VOID = nom('void');
export const EXCEPTION = nom('Exception');

export const lista = (t: Tipo): Tipo => nom('List', [t]);
export const tarefa = (t?: Tipo): Tipo => (t ? nom('Task', [t]) : nom('Task'));

/** Os tipos de valor que a plataforma conhece: `?` neles é `Nullable<T>`. */
export const TIPOS_DE_VALOR = new Set(['int', 'long', 'short', 'byte', 'sbyte', 'uint', 'ulong', 'ushort', 'double',
  'float', 'decimal', 'bool', 'char', 'DateTime', 'TimeSpan', 'DateOnly', 'Guid']);

export const NUMERICOS = ['sbyte', 'byte', 'short', 'ushort', 'int', 'uint', 'long', 'ulong', 'float', 'double', 'decimal'];

/** O nome do tipo no .NET, como `GetType()` e o `ToString()` de quem não o sobrescreve o escrevem. */
export const NOME_NO_DOTNET: Record<string, string> = {
  int: 'System.Int32', long: 'System.Int64', short: 'System.Int16', byte: 'System.Byte', sbyte: 'System.SByte',
  uint: 'System.UInt32', ulong: 'System.UInt64', ushort: 'System.UInt16', double: 'System.Double', float: 'System.Single',
  decimal: 'System.Decimal', bool: 'System.Boolean', char: 'System.Char', string: 'System.String', object: 'System.Object',
};

export function ehVoid(t: Tipo): boolean { return t.k === 'nom' && t.nome === 'void'; }
export function ehNumerico(t: Tipo): boolean { return t.k === 'nom' && NUMERICOS.includes(t.nome); }
export function ehInteiro(t: Tipo): boolean { return t.k === 'nom' && ['sbyte', 'byte', 'short', 'ushort', 'int', 'uint', 'long', 'ulong', 'char'].includes(t.nome); }

/** Tipo de valor: `int?` dele é outro tipo, e `null` não cabe nele sem o `?`. */
export function ehDeValor(t: Tipo, h?: Hierarquia): boolean {
  if (t.k === 'tupla') return true;
  if (t.k !== 'nom') return false;
  if (TIPOS_DE_VALOR.has(t.nome)) return true;
  return h?.ehStruct(t.nome) ?? false;
}

export function semAnul(t: Tipo): Tipo { return t.k === 'anul' ? t.t : t; }

export function descrever(t: Tipo): string {
  switch (t.k) {
    case 'dyn': return '?';
    case 'nulo': return '<nulo>';
    case 'var': return t.nome;
    case 'lambda': return 'expressão lambda';
    case 'anonimo': return `<anonymous type: ${t.campos.map(c => `${descrever(c.t)} ${c.nome}`).join(', ')}>`;
    case 'anul': return `${descrever(t.t)}?`;
    case 'vetor': return `${descrever(t.t)}[]`;
    case 'tupla': return `(${t.itens.map((x, i) => descrever(x) + (t.nomes[i] ? ` ${t.nomes[i]}` : '')).join(', ')})`;
    case 'nom':
      return t.args.length ? `${t.nome}<${t.args.map(descrever).join(', ')}>` : t.nome;
  }
}

/**
 * O tipo como o compilador o escreve num erro de conversão: o `?` de um tipo
 * de referência anulável não aparece — `string?` sai `"string"` no CS0029 —,
 * e o de um tipo de valor aparece, porque `int?` é outro tipo.
 */
export function descreverNoErro(t: Tipo, h?: Hierarquia): string {
  if (t.k === 'anul' && !ehDeValor(t.t, h)) return descrever(t.t);
  return descrever(t);
}

export function iguais(a: Tipo, b: Tipo): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'nom': {
      const bb = b as typeof a;
      return a.nome === bb.nome && a.args.length === bb.args.length && a.args.every((x, i) => iguais(x, bb.args[i]));
    }
    case 'anul': case 'vetor': return iguais(a.t, (b as typeof a).t);
    case 'tupla': {
      const bb = b as typeof a;
      return a.itens.length === bb.itens.length && a.itens.every((x, i) => iguais(x, bb.itens[i]));
    }
    case 'var': return a.nome === (b as typeof a).nome;
    case 'anonimo': {
      const bb = b as typeof a;
      return a.campos.length === bb.campos.length && a.campos.every((c, i) => c.nome === bb.campos[i].nome && iguais(c.t, bb.campos[i].t));
    }
    default: return true;
  }
}

/** Quem sabe das classes e das interfaces: o analisador, que leu as declarações. */
export interface Hierarquia {
  /** A classe mãe, se houver (`object` é a de todas e não aparece aqui). */
  mae(nome: string): Tipo | undefined;
  /** As interfaces que o tipo declara, com os argumentos dele já trocados. */
  interfaces(nome: string): Tipo[];
  /** Os genéricos que o tipo declara: `List<T>` declara `T`. */
  genericos(nome: string): string[];
  ehStruct(nome: string): boolean;
  ehInterface(nome: string): boolean;
  ehEnum(nome: string): boolean;
  existe(nome: string): boolean;
}

export function substituir(t: Tipo, m: Map<string, Tipo>): Tipo {
  switch (t.k) {
    case 'var': return m.get(t.nome) ?? t;
    case 'nom': return t.args.length ? nom(t.nome, t.args.map(x => substituir(x, m))) : t;
    case 'anul': {
      const d = substituir(t.t, m);
      return d.k === 'anul' ? d : { k: 'anul', t: d };
    }
    case 'vetor': return { k: 'vetor', t: substituir(t.t, m) };
    case 'tupla': return { k: 'tupla', itens: t.itens.map(x => substituir(x, m)), nomes: t.nomes };
    case 'anonimo': return { k: 'anonimo', campos: t.campos.map(c => ({ nome: c.nome, t: substituir(c.t, m) })) };
    default: return t;
  }
}

/** As bases de um tipo, com os argumentos trocados: a mãe e as interfaces, subindo até o fim. */
export function ancestrais(t: Tipo, h: Hierarquia): Tipo[] {
  const r: Tipo[] = [];
  const vistos = new Set<string>();
  const fila: Tipo[] = [t];
  while (fila.length) {
    const x = fila.shift()!;
    if (x.k !== 'nom') continue;
    const chave = descrever(x);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    r.push(x);
    const gens = h.genericos(x.nome);
    const m = new Map(gens.map((g, i) => [g, x.args[i] ?? DYN] as [string, Tipo]));
    const mae = h.mae(x.nome);
    if (mae) fila.push(substituir(mae, m));
    for (const i of h.interfaces(x.nome)) fila.push(substituir(i, m));
  }
  return r;
}

/** O tipo visto como a base `nome`: `List<int>` como `IEnumerable<int>`. */
export function comoBase(t: Tipo, nome: string, h: Hierarquia): Tipo | undefined {
  if (t.k === 'vetor') {
    if (nome === 'IEnumerable' || nome === 'IList' || nome === 'ICollection' || nome === 'IReadOnlyList' || nome === 'IReadOnlyCollection') return nom(nome, [t.t]);
    return undefined;
  }
  if (t.k === 'nom' && t.nome === 'string' && nome === 'IEnumerable') return nom('IEnumerable', [CHAR]);
  return ancestrais(t, h).find(a => a.k === 'nom' && a.nome === nome);
}

/** O elemento de quem se percorre com `foreach`. */
export function elementoDe(t: Tipo, h: Hierarquia): Tipo | undefined {
  t = semAnul(t);
  if (t.k === 'dyn') return DYN;
  if (t.k === 'vetor') return t.t;
  if (t.k === 'nom' && t.nome === 'string') return CHAR;
  if (t.k === 'nom' && t.nome === 'Dictionary' && t.args.length === 2) return nom('KeyValuePair', t.args);
  const e = comoBase(t, 'IEnumerable', h);
  return e && e.k === 'nom' ? e.args[0] ?? OBJECT : undefined;
}

/* A ordem das conversões numéricas implícitas do C#: cada um cabe nos da lista dele. */
const NUMERICA_IMPLICITA: Record<string, string[]> = {
  sbyte: ['short', 'int', 'long', 'float', 'double', 'decimal'],
  byte: ['short', 'ushort', 'int', 'uint', 'long', 'ulong', 'float', 'double', 'decimal'],
  short: ['int', 'long', 'float', 'double', 'decimal'],
  ushort: ['int', 'uint', 'long', 'ulong', 'float', 'double', 'decimal'],
  int: ['long', 'float', 'double', 'decimal'],
  uint: ['long', 'ulong', 'float', 'double', 'decimal'],
  long: ['float', 'double', 'decimal'],
  ulong: ['float', 'double', 'decimal'],
  char: ['ushort', 'int', 'uint', 'long', 'ulong', 'float', 'double', 'decimal'],
  float: ['double'],
};

export type Conversao = 'identidade' | 'implicita' | 'explicita' | 'nenhuma';

/**
 * Cabe `de` onde se pede `para`? É a pergunta de toda atribuição, todo
 * argumento e todo `return`, e a resposta tem três lados no C#: cabe sem
 * nada (`int` em `double`), cabe com molde (`double` em `int`, CS0266) e não
 * cabe de jeito nenhum (`string` em `int`, CS0029).
 *
 * `string?` em `string` cabe: é anotação, e quem reclama é o aviso de nulo,
 * e não esta conta.
 */
export function conversao(de: Tipo, para: Tipo, h: Hierarquia): Conversao {
  if (de.k === 'dyn' || para.k === 'dyn') return 'implicita';
  if (iguais(de, para)) return 'identidade';
  if (para.k === 'var' || de.k === 'var') return 'implicita';
  if (de.k === 'nulo') {
    if (para.k === 'anul') return 'implicita';
    return ehDeValor(para, h) ? 'nenhuma' : 'implicita';
  }
  if (de.k === 'lambda') {
    return para.k === 'nom' && (para.nome === 'Func' || para.nome === 'Action' || para.nome === 'Predicate' || para.nome === 'Delegate') ? 'implicita' : 'nenhuma';
  }
  /* A anotação de referência não muda o tipo: só o aviso de nulo vê. */
  if (de.k === 'anul' && !ehDeValor(de.t, h)) return conversao(de.t, para, h);
  if (para.k === 'anul' && !ehDeValor(para.t, h)) return conversao(de, para.t, h);
  if (para.k === 'anul') {
    /* `int` cabe em `int?`, e `int?` em `long?`. */
    const d = de.k === 'anul' ? de.t : de;
    const c = conversao(d, para.t, h);
    return c === 'identidade' ? 'implicita' : c;
  }
  if (de.k === 'anul') {
    /* `int?` em `int` precisa de molde: CS0266. */
    const c = conversao(de.t, para, h);
    if (para.k === 'nom' && para.nome === 'object') return 'implicita';
    return c === 'nenhuma' ? 'nenhuma' : 'explicita';
  }
  if (para.k === 'nom' && para.nome === 'object') return 'implicita';
  /* Todo delegado é um `System.Delegate`: é por isso que a lambda cabe no `MapGet`. */
  if (de.k === 'nom' && para.k === 'nom' && para.nome === 'Delegate' && ['Func', 'Action', 'Predicate', 'Comparison'].includes(de.nome)) return 'implicita';
  if (de.k === 'nom' && para.k === 'nom') {
    if (NUMERICA_IMPLICITA[de.nome]?.includes(para.nome)) return 'implicita';
    if (NUMERICOS.includes(de.nome) && (NUMERICOS.includes(para.nome) || para.nome === 'char')) return 'explicita';
    if (de.nome === 'char' && NUMERICOS.includes(para.nome)) return 'implicita';
    if (h.ehEnum(de.nome) && NUMERICOS.includes(para.nome)) return 'explicita';
    if (NUMERICOS.includes(de.nome) && h.ehEnum(para.nome)) return 'explicita';
  }
  if (de.k === 'tupla' && para.k === 'tupla') {
    if (de.itens.length !== para.itens.length) return 'nenhuma';
    let pior: Conversao = 'identidade';
    for (let i = 0; i < de.itens.length; i++) {
      const c = conversao(de.itens[i], para.itens[i], h);
      if (c === 'nenhuma') return 'nenhuma';
      if (c === 'explicita') pior = 'explicita';
      else if (c === 'implicita' && pior === 'identidade') pior = 'implicita';
    }
    return pior === 'identidade' ? 'identidade' : pior;
  }
  /* Referência: a classe cabe na mãe e nas interfaces dela. */
  if (para.k === 'nom' && (de.k === 'nom' || de.k === 'vetor')) {
    const b = comoBase(de, para.nome, h);
    if (b) {
      if (para.args.length === 0) return 'implicita';
      if (b.k === 'nom' && b.args.length === para.args.length && b.args.every((x, i) => cabeArgumento(x, para.args[i], para.nome, i, h))) return 'implicita';
    }
    /* A base para a filha é molde: `(Desbravador)pessoa`. */
    if (de.k === 'nom' && comoBase(para, de.nome, h)) return 'explicita';
    if (de.k === 'nom' && (h.ehInterface(para.nome) || h.ehInterface(de.nome)) && !ehDeValor(de, h)) return 'explicita';
  }
  if (de.k === 'nom' && de.nome === 'object') return 'explicita';
  return 'nenhuma';
}

/*
 * `IEnumerable<T>` é covariante: uma `List<Desbravador>` cabe onde se pede
 * `IEnumerable<Pessoa>`. As outras (`List<T>`, `IList<T>`) não são.
 */
const COVARIANTES = new Set(['IEnumerable', 'IReadOnlyList', 'IReadOnlyCollection', 'IOrderedEnumerable', 'IQueryable', 'Func']);

function cabeArgumento(de: Tipo, para: Tipo, generico: string, i: number, h: Hierarquia): boolean {
  if (iguais(de, para) || de.k === 'dyn' || para.k === 'dyn' || para.k === 'var') return true;
  if (semAnul(de).k !== 'anul' && iguais(semAnul(de), semAnul(para)) && !ehDeValor(semAnul(de), h)) return true;
  if (COVARIANTES.has(generico)) {
    /* No `Func`, só o último argumento (o retorno) é covariante. */
    if (generico === 'Func') return false;
    return !ehDeValor(de, h) && conversao(de, para, h) === 'implicita';
  }
  void i;
  return false;
}

export function cabe(de: Tipo, para: Tipo, h: Hierarquia): boolean {
  const c = conversao(de, para, h);
  return c === 'identidade' || c === 'implicita';
}

/**
 * A inferência dos genéricos de um método: do tipo do argumento, descobre o
 * `T` do parâmetro. `Where<T>(this IEnumerable<T>, Func<T, bool>)` chamado
 * numa `List<Membro>` descobre `T = Membro`.
 */
export function unificar(param: Tipo, arg: Tipo, m: Map<string, Tipo>, h: Hierarquia, topo = true): void {
  if (arg.k === 'dyn') return;
  if (param.k === 'var') {
    if (arg.k === 'nulo' || arg.k === 'lambda') return;
    const ja = m.get(param.nome);
    if (!ja) { m.set(param.nome, arg); return; }
    /*
     * Dois argumentos para o mesmo `T`: fica o tipo para o qual o outro se
     * converte. `Assert.Equal(10, saldo)` com o saldo em `decimal` é
     * `Equal<decimal>`, e não um `int` que recusa o segundo argumento. Dentro
     * de `List<T>` a inferência é exata, e não se troca.
     */
    if (topo && conversao(ja, arg, h) === 'implicita' && conversao(arg, ja, h) !== 'implicita') m.set(param.nome, arg);
    return;
  }
  if (param.k === 'anul') {
    unificar(param.t, semAnul(arg), m, h, topo);
    return;
  }
  if (param.k === 'vetor' && arg.k === 'vetor') {
    unificar(param.t, arg.t, m, h, false);
    return;
  }
  if (param.k === 'tupla' && arg.k === 'tupla') {
    param.itens.forEach((p, i) => { if (arg.itens[i]) unificar(p, arg.itens[i], m, h, false); });
    return;
  }
  if (param.k === 'nom' && param.args.length) {
    const a = semAnul(arg);
    const b = a.k === 'nom' && a.nome === param.nome ? a : comoBase(a, param.nome, h);
    if (b && b.k === 'nom') param.args.forEach((p, i) => { if (b.args[i]) unificar(p, b.args[i], m, h, false); });
  }
}

/** Os genéricos que ainda aparecem num tipo. */
export function variaveisLivres(t: Tipo, r = new Set<string>()): Set<string> {
  switch (t.k) {
    case 'var': r.add(t.nome); break;
    case 'nom': t.args.forEach(x => variaveisLivres(x, r)); break;
    case 'anul': case 'vetor': variaveisLivres(t.t, r); break;
    case 'tupla': t.itens.forEach(x => variaveisLivres(x, r)); break;
    case 'anonimo': t.campos.forEach(c => variaveisLivres(c.t, r)); break;
  }
  return r;
}

/** O tipo comum de dois ramos (`c ? a : b`, `x ?? y`): o que cabe no outro. */
export function comum(a: Tipo, b: Tipo, h: Hierarquia): Tipo | undefined {
  if (a.k === 'dyn') return b;
  if (b.k === 'dyn') return a;
  if (iguais(a, b)) return a;
  if (a.k === 'nulo') return ehDeValor(b, h) ? anul(b) : b;
  if (b.k === 'nulo') return ehDeValor(a, h) ? anul(a) : a;
  if (cabe(a, b, h)) return b;
  if (cabe(b, a, h)) return a;
  return undefined;
}
