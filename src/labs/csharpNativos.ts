import type { MetodoInfo } from './csharpAnalisador';
import { type Tipo, DYN, INT, nom, semAnul, descrever } from './csharpTipos';
import { Car, Dec, lerInteiro, lerReal, lerDecimal, arredondarPar, arredondarCasas } from './csharpValores';
import type { Executor } from './csharpExecucao';
import { Objeto, Colecao, Dicio, Sequencia, Funcao, TuplaCs, Tarefa, EnumValor, Par, DataCs, Grupo, Construtor$, Ref, utc, type Valor } from './csharpObjetos';

/**
 * Os corpos da biblioteca do .NET, pelo nome do tipo e do membro:
 * `Console.WriteLine`, `List.Add`, `Enumerable.Where`, `string.Length.get`.
 * As assinaturas estão em `bibliotecasCsharp.ts`; aqui está só o que cada
 * uma faz, com as mensagens de exceção do .NET em inglês — o runtime não é
 * traduzido, e é o que o desbravador vai ler no computador do clube.
 *
 * As listas do LINQ devolvem `Sequencia`, que se refaz a cada vez que se
 * percorre: é a execução adiada do .NET, e é por ela que mudar a lista depois
 * do `Where` muda o que o `foreach` encontra.
 */

export interface InfoDoNativo {
  m: MetodoInfo | null;
  tipos: (Tipo | undefined)[];
  ret?: Tipo;
  genericos?: Map<string, Tipo>;
}

export type Nativo = (ex: Executor, este: Valor, args: Valor[], info: InfoDoNativo) => Valor;

const ITENS = (ex: Executor, v: Valor) => ex.enumerar(v);
const F = (f: Valor) => f as Funcao;
const num = (v: Valor) => (v instanceof Dec ? v.numero : v instanceof Car ? v.cod : (v as number));

/** O primeiro argumento de tipo do retorno: `List<int>` devolve `int`. */
function elemDoRetorno(info: InfoDoNativo, i = 0): Tipo {
  const r = info.ret ? semAnul(info.ret) : undefined;
  if (r && r.k === 'nom') return r.args[i] ?? DYN;
  if (r && r.k === 'vetor') return r.t;
  return DYN;
}

function elemDe(ex: Executor, v: Valor): Tipo {
  if (v instanceof Colecao) return v.elem;
  if (v instanceof Sequencia) return v.elem;
  if (v instanceof Dicio) return nom('KeyValuePair', [v.tk, v.tv]);
  void ex;
  return DYN;
}

function nomeDe(ex: Executor, t: Tipo): string { return ex.nomeDotnet(t); }

/** O nome que o `ToString()` de um resultado do LINQ escreve: `System.Linq.Enumerable+WhereListIterator\`1[System.Int32]`. */
function nomeDoIterador(ex: Executor, op: string, fonte: Valor, tipos: Tipo[]): string {
  const deLista = fonte instanceof Colecao && fonte.tipo === 'List';
  const deVetor = fonte instanceof Colecao && fonte.tipo === 'Array';
  const args = tipos.map(t => nomeDe(ex, t)).join(',');
  const n = tipos.length;
  switch (op) {
    case 'Where': return `System.Linq.Enumerable+Where${deLista ? 'List' : deVetor ? 'Array' : 'Enumerable'}Iterator\`1[${args}]`;
    case 'Select': {
      if (fonte instanceof Sequencia && fonte.nomeDotnet.includes('Where') && fonte.nomeDotnet.includes('Iterator`1')) {
        const origem = fonte.nomeDotnet.includes('WhereList') ? 'List' : fonte.nomeDotnet.includes('WhereArray') ? 'Array' : 'Enumerable';
        return `System.Linq.Enumerable+WhereSelect${origem}Iterator\`2[${args}]`;
      }
      return `System.Linq.Enumerable+Select${deLista ? 'List' : deVetor ? 'Array' : 'Enumerable'}Iterator\`2[${args}]`;
    }
    case 'OrderBy': return `System.Linq.OrderedEnumerable\`2[${args}]`;
    case 'Distinct': return `System.Linq.Enumerable+DistinctIterator\`1[${args}]`;
    case 'Take': case 'Skip': return deLista ? `System.Linq.Enumerable+ListPartition\`1[${args}]` : `System.Linq.Enumerable+EnumerablePartition\`1[${args}]`;
    case 'GroupBy': return `System.Linq.GroupedEnumerable\`2[${args}]`;
    case 'Concat': return `System.Linq.Enumerable+Concat2Iterator\`1[${args}]`;
    case 'Reverse': return `System.Linq.Enumerable+ReverseIterator\`1[${args}]`;
    case 'SelectMany': return `System.Linq.Enumerable+SelectManySingleSelectorIterator\`2[${args}]`;
    default: return `System.Linq.Enumerable+${op}Iterator\`${n}[${args}]`;
  }
}

function seq(ex: Executor, op: string, fonte: Valor, elem: Tipo, tipos: Tipo[], gerar: () => Valor[]): Sequencia {
  return new Sequencia(gerar, nomeDoIterador(ex, op, fonte, tipos), elem);
}

function ordenar(ex: Executor, itens: Valor[], chaves: { f: (v: Valor) => Valor; desc: boolean }[]): Valor[] {
  /* O OrderBy do .NET é estável: empates mantêm a ordem de chegada. */
  return itens.map((v, i) => ({ v, i })).sort((a, b) => {
    for (const k of chaves) {
      const c = ex.comparar(k.f(a.v), k.f(b.v));
      if (c !== 0) return k.desc ? -c : c;
    }
    return a.i - b.i;
  }).map(x => x.v);
}

function soma(ex: Executor, valores: Valor[], ret: Tipo | undefined): Valor {
  const r = ret ? semAnul(ret) : undefined;
  if (r && r.k === 'nom' && r.nome === 'decimal') return valores.reduce<Dec>((a, b) => a.mais(b instanceof Dec ? b : Dec.de(num(b))), new Dec(0n, 0));
  let t = 0;
  for (const v of valores) t += num(v);
  void ex;
  return r && r.k === 'nom' && r.nome === 'int' ? t | 0 : t;
}

function media(ex: Executor, valores: Valor[], ret: Tipo | undefined): Valor {
  if (!valores.length) ex.lancar('InvalidOperationException', 'Sequence contains no elements');
  const r = ret ? semAnul(ret) : undefined;
  if (r && r.k === 'nom' && r.nome === 'decimal') {
    return (soma(ex, valores, ret) as Dec).dividido(Dec.de(valores.length));
  }
  let t = 0;
  for (const v of valores) t += num(v);
  return t / valores.length;
}

function extremo(ex: Executor, valores: Valor[], maior: boolean, permiteVazio: boolean): Valor {
  if (!valores.length) {
    if (permiteVazio) return null;
    ex.lancar('InvalidOperationException', 'Sequence contains no elements');
  }
  let r = valores[0];
  for (const v of valores.slice(1)) {
    const c = ex.comparar(v, r);
    if (maior ? c > 0 : c < 0) r = v;
  }
  return r;
}

function lista(ex: Executor, itens: Valor[], elem: Tipo): Colecao {
  void ex;
  return new Colecao('List', [...itens], elem);
}

function semDuplicar(ex: Executor, itens: Valor[]): Valor[] {
  const vistos = new Set<string>();
  const r: Valor[] = [];
  for (const v of itens) {
    const k = ex.chave(v);
    if (vistos.has(k)) continue;
    vistos.add(k);
    r.push(v);
  }
  return r;
}

function textoDeParse(v: Valor): string {
  return v === null || v === undefined ? '' : String(v);
}

function parseInt32(ex: Executor, s: Valor, param = 's'): number {
  if (s === null || s === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: param });
  const n = lerInteiro(s as string);
  if (n === null) ex.lancar('FormatException', `The input string '${textoDeParse(s)}' was not in a correct format.`);
  if (n > 2147483647 || n < -2147483648) ex.lancar('OverflowException', 'Value was either too large or too small for an Int32.');
  return n;
}

function parseReal(ex: Executor, s: Valor): number {
  if (s === null || s === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: 's' });
  const n = lerReal(s as string);
  if (n === null) ex.lancar('FormatException', `The input string '${textoDeParse(s)}' was not in a correct format.`);
  return n;
}

function parseDec(ex: Executor, s: Valor): Dec {
  if (s === null || s === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: 's' });
  const n = lerDecimal(s as string);
  if (n === null) ex.lancar('FormatException', `The input string '${textoDeParse(s)}' was not in a correct format.`);
  return n;
}

/**
 * O `TryParseExact` do `DateOnly`, para os formatos que se escrevem com
 * números: cada letra repetida quer exatamente aquele tanto de algarismos,
 * e o dia precisa existir. Formato com outra coisa é limite do simulador.
 */
function dataExata(ex: Executor, s: Valor, f: Valor): DataCs | null {
  if (typeof s !== 'string') return null;
  const formato = String(f);
  if (!/^(yyyy|MM|dd|[^A-Za-z])+$/.test(formato)) ex.falhaDoSimulador(`o formato de data "${formato}"`);
  const partes: string[] = [];
  const re = new RegExp(`^${formato.replace(/yyyy|MM|dd|[^A-Za-z]/g, t => {
    if (t === 'yyyy') { partes.push('a'); return '(\\d{4})'; }
    if (t === 'MM') { partes.push('m'); return '(\\d{2})'; }
    if (t === 'dd') { partes.push('d'); return '(\\d{2})'; }
    return t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  })}$`);
  const m = re.exec(s);
  if (!m) return null;
  const v: Record<string, number> = {};
  partes.forEach((k, i) => { v[k] = Number(m[i + 1]); });
  const a = v.a ?? 1, mes = v.m ?? 1, d = v.d ?? 1;
  if (a < 1 || mes < 1 || mes > 12 || d < 1) return null;
  const dt = new Date(utc(a, mes - 1, d));
  if (dt.getUTCFullYear() !== a || dt.getUTCMonth() !== mes - 1 || dt.getUTCDate() !== d) return null;
  return new DataCs(dt.getTime(), true);
}

function tentar(ref: Valor, f: () => Valor, padrao: Valor): boolean {
  try {
    (ref as Ref).escrever(f());
    return true;
  } catch {
    (ref as Ref).escrever(padrao);
    return false;
  }
}

function excecaoNova(ex: Executor, este: Valor, args: Valor[], info: InfoDoNativo): Valor {
  const t = info.ret && info.ret.k === 'nom' ? ex.tipoDaBiblioteca(info.ret.nome) : ex.tipoDaBiblioteca('Exception');
  const o = este instanceof Objeto ? este : new Objeto(t);
  iniciarExcecao(o, args, info);
  return o;
}

/** Os construtores das exceções: `(mensagem)`, `(mensagem, interna)`, `(mensagem, parâmetro)` e os do `ArgumentNullException`, que começam pelo parâmetro. */
function iniciarExcecao(o: Objeto, args: Valor[], info: InfoDoNativo): void {
  const ps = info.m?.params ?? [];
  ps.forEach((p, i) => {
    const v = args[i];
    if (p.nome === 'message') { if (v !== null && v !== undefined) o.campos.set('Message', v); }
    else if (p.nome === 'paramName') o.campos.set('ParamName', v);
    else if (p.nome === 'innerException') o.campos.set('InnerException', v);
  });
}

function listaNova(ex: Executor, args: Valor[], info: InfoDoNativo, tipo: 'List' | 'HashSet' | 'Queue' | 'Stack'): Colecao {
  const el = elemDoRetorno(info);
  const c = new Colecao(tipo, [], el);
  const fonte = args[0];
  if (fonte !== undefined && typeof fonte !== 'number' && fonte !== null) {
    const itens = ITENS(ex, fonte);
    c.itens = tipo === 'HashSet' ? semDuplicar(ex, itens) : [...itens];
  }
  return c;
}

function conferirIndice(ex: Executor, c: Colecao, i: number, inclusivo = false): void {
  if (i < 0 || i > c.itens.length || (!inclusivo && i === c.itens.length)) {
    ex.lancar('ArgumentOutOfRangeException', inclusivo ? 'Index must be within the bounds of the List.' : 'Index was out of range. Must be non-negative and less than the size of the collection.', { ParamName: 'index' });
  }
}

function data(ms: number): DataCs { return new DataCs(ms); }

function partesDaData(d: DataCs): Date { return new Date(d.ms); }

function somarMeses(d: DataCs, meses: number): DataCs {
  const x = partesDaData(d);
  const ano = x.getUTCFullYear();
  const mes = x.getUTCMonth() + meses;
  const fim = new Date(utc(ano, mes + 1, 0)).getUTCDate();
  return data(utc(ano, mes, Math.min(x.getUTCDate(), fim), x.getUTCHours(), x.getUTCMinutes(), x.getUTCSeconds()));
}

export const NATIVOS: Record<string, Nativo> = {
  /* ── object ── */
  'object.ToString': (ex, este) => ex.texto(este),
  'object.Equals': (ex, este, [o]) => ex.iguais(este, o),
  'object.ReferenceEquals': (_ex, _e, [a, b]) => a === b || ((a === null || a === undefined) && (b === null || b === undefined)),
  'object.GetHashCode': (ex, este) => {
    let h = 0;
    for (const c of ex.chave(este)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0;
    return h;
  },
  'object.GetType': (ex, este) => {
    const o = new Objeto(ex.tipoDaBiblioteca('Type'));
    const nome = este instanceof Objeto ? este.tipo.nomeCompleto : ex.nomeEmTempoDeExecucao(este);
    o.campos.set('FullName', nome);
    o.campos.set('Name', nome.split(/[.+]/).pop());
    return o;
  },
  'object..new': (ex, _e, _a, info) => new Objeto(ex.tipoDaBiblioteca(info.ret && info.ret.k === 'nom' ? info.ret.nome : 'object')),
  'object..ctor': () => undefined,
  'Type.Name.get': (_ex, este) => (este as Objeto).campos.get('Name'),
  'Type.FullName.get': (_ex, este) => (este as Objeto).campos.get('FullName'),

  /* ── números ── */
  'int.MaxValue.get': () => 2147483647,
  'int.MinValue.get': () => -2147483648,
  'int.Parse': (ex, _e, [s]) => parseInt32(ex, s),
  'int.TryParse': (ex, _e, [s, r]) => tentar(r, () => parseInt32(ex, s), 0),
  'int.CompareTo': (ex, este, [o]) => ex.comparar(este, o),
  'int.Equals': (ex, este, [o]) => ex.iguais(este, o),
  'int.ToString': (ex, este, [f]) => ex.formatar(este, f as string | undefined, INT),
  'long.MaxValue.get': () => Number.MAX_SAFE_INTEGER,
  'long.MinValue.get': () => Number.MIN_SAFE_INTEGER,
  'long.Parse': (ex, _e, [s]) => {
    if (s === null || s === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: 's' });
    const n = lerInteiro(s as string);
    if (n === null) ex.lancar('FormatException', `The input string '${s}' was not in a correct format.`);
    return n;
  },
  'long.TryParse': (_ex, _e, [s, r]) => {
    const n = typeof s === 'string' ? lerInteiro(s) : null;
    (r as Ref).escrever(n ?? 0);
    return n !== null;
  },
  'long.CompareTo': (ex, este, [o]) => ex.comparar(este, o),
  'long.ToString': (ex, este, [f]) => ex.formatar(este, f as string | undefined, nom('long')),
  'double.MaxValue.get': () => Number.MAX_VALUE,
  'double.MinValue.get': () => -Number.MAX_VALUE,
  'double.NaN.get': () => NaN,
  'double.PositiveInfinity.get': () => Infinity,
  'double.NegativeInfinity.get': () => -Infinity,
  'double.Epsilon.get': () => 5e-324,
  'double.Parse': (ex, _e, [s]) => parseReal(ex, s),
  'double.TryParse': (ex, _e, [s, r]) => tentar(r, () => parseReal(ex, s), 0),
  'double.IsNaN': (_ex, _e, [d]) => Number.isNaN(d),
  'double.CompareTo': (ex, este, [o]) => ex.comparar(este, o),
  'double.ToString': (ex, este, [f]) => ex.formatar(este, f as string | undefined, nom('double')),
  'float.Parse': (ex, _e, [s]) => Math.fround(parseReal(ex, s)),
  'float.ToString': (ex, este, [f]) => ex.formatar(este, f as string | undefined, nom('float')),
  'decimal.Parse': (ex, _e, [s]) => parseDec(ex, s),
  'decimal.TryParse': (ex, _e, [s, r]) => tentar(r, () => parseDec(ex, s), new Dec(0n, 0)),
  'decimal.Round': (_ex, _e, [d, c]) => (d as Dec).arredondado(c as number, 'par'),
  'decimal.CompareTo': (ex, este, [o]) => ex.comparar(este, o),
  'decimal.ToString': (ex, este, [f]) => ex.formatar(este, f as string | undefined, nom('decimal')),
  'bool.Parse': (ex, _e, [s]) => {
    const t = typeof s === 'string' ? s.trim().toLowerCase() : null;
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (s === null || s === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: 'value' });
    return ex.lancar('FormatException', `String '${s}' was not recognized as a valid Boolean.`);
  },
  'bool.TryParse': (_ex, _e, [s, r]) => {
    const t = typeof s === 'string' ? s.trim().toLowerCase() : null;
    (r as Ref).escrever(t === 'true');
    return t === 'true' || t === 'false';
  },
  'char.IsDigit': (_ex, _e, [c]) => /\p{Nd}/u.test(String(c)),
  'char.IsLetter': (_ex, _e, [c]) => /\p{L}/u.test(String(c)),
  'char.IsLetterOrDigit': (_ex, _e, [c]) => /[\p{L}\p{Nd}]/u.test(String(c)),
  'char.IsUpper': (_ex, _e, [c]) => /\p{Lu}/u.test(String(c)),
  'char.IsLower': (_ex, _e, [c]) => /\p{Ll}/u.test(String(c)),
  'char.IsWhiteSpace': (_ex, _e, [c]) => /\s/.test(String(c)),
  'char.ToUpper': (_ex, _e, [c]) => new Car(String(c).toUpperCase().charCodeAt(0)),
  'char.ToLower': (_ex, _e, [c]) => new Car(String(c).toLowerCase().charCodeAt(0)),

  /* ── string ── */
  'string.Empty.get': () => '',
  'string.Length.get': (_ex, este) => (este instanceof Colecao ? este.itens.length : (este as string).length),
  'string.IsNullOrEmpty': (_ex, _e, [s]) => s === null || s === undefined || s === '',
  'string.IsNullOrWhiteSpace': (_ex, _e, [s]) => s === null || s === undefined || (s as string).trim() === '',
  'string.Join': (ex, _e, [sep, ...resto], info) => {
    const ps = info.m?.params ?? [];
    const ehParams = ps[1]?.modo === 'params';
    const fonte = ehParams ? resto[0] : resto[0];
    const tipoEl = ehParams ? DYN : elemDe(ex, fonte);
    const itens = ITENS(ex, fonte);
    return itens.map(v => ex.texto(v, tipoEl)).join((sep as string | null) ?? '');
  },
  'string.Concat': (ex, _e, [arr]) => ITENS(ex, arr).map(v => ex.texto(v)).join(''),
  'string.Format': (ex, _e, [f, arr]) => ex.formatoComposto(f as string, ITENS(ex, arr)),
  'string.Compare': (ex, _e, [a, b]) => Math.sign(ex.comparar(a, b)),
  'string.ToUpper': (_ex, este) => (este as string).toLocaleUpperCase('pt-BR'),
  'string.ToLower': (_ex, este) => (este as string).toLocaleLowerCase('pt-BR'),
  'string.ToUpperInvariant': (_ex, este) => (este as string).toUpperCase(),
  'string.ToLowerInvariant': (_ex, este) => (este as string).toLowerCase(),
  'string.Trim': (_ex, este) => (este as string).trim(),
  'string.TrimStart': (_ex, este) => (este as string).trimStart(),
  'string.TrimEnd': (_ex, este) => (este as string).trimEnd(),
  'string.Contains': (ex, este, [v]) => {
    if (v === null) ex.lancar('ArgumentNullException', undefined, { ParamName: 'value' });
    return (este as string).includes(String(v));
  },
  'string.StartsWith': (ex, este, [v]) => {
    if (v === null) ex.lancar('ArgumentNullException', undefined, { ParamName: 'value' });
    return (este as string).startsWith(v as string);
  },
  'string.EndsWith': (ex, este, [v]) => {
    if (v === null) ex.lancar('ArgumentNullException', undefined, { ParamName: 'value' });
    return (este as string).endsWith(v as string);
  },
  'string.IndexOf': (_ex, este, [v]) => (este as string).indexOf(String(v)),
  'string.LastIndexOf': (_ex, este, [v]) => (este as string).lastIndexOf(String(v)),
  'string.Substring': (ex, este, [i, n]) => {
    const s = este as string;
    const ini = i as number;
    if (ini < 0) ex.lancar('ArgumentOutOfRangeException', 'StartIndex cannot be less than zero.', { ParamName: 'startIndex' });
    if (ini > s.length) ex.lancar('ArgumentOutOfRangeException', 'startIndex cannot be larger than length of string.', { ParamName: 'startIndex' });
    if (n === undefined) return s.slice(ini);
    const len = n as number;
    if (len < 0) ex.lancar('ArgumentOutOfRangeException', 'Length cannot be less than zero.', { ParamName: 'length' });
    if (ini + len > s.length) ex.lancar('ArgumentOutOfRangeException', 'Index and length must refer to a location within the string.', { ParamName: 'length' });
    return s.slice(ini, ini + len);
  },
  'string.Replace': (ex, este, [a, b]) => {
    if (a === '' ) ex.lancar('ArgumentException', 'The value cannot be an empty string.', { ParamName: 'oldValue' });
    return (este as string).split(String(a)).join(b === null ? '' : String(b));
  },
  'string.Split': (_ex, este, args) => {
    const s = este as string;
    let partes: string[];
    const sep = args[0];
    if (sep instanceof Colecao) {
      const cs = sep.itens.map(c => String(c));
      partes = cs.length ? s.split(new RegExp(`[${cs.map(c => c.replace(/[\]\\^-]/g, '\\$&')).join('')}]`)) : s.split(/\s/);
    } else if (sep === null || sep === undefined || sep === '') partes = sep === '' ? [s] : s.split(/\s/);
    else partes = s.split(String(sep));
    return new Colecao('Array', partes, nom('string'));
  },
  'string.PadLeft': (_ex, este, [n, c]) => (este as string).padStart(n as number, c ? String(c) : ' '),
  'string.PadRight': (_ex, este, [n, c]) => (este as string).padEnd(n as number, c ? String(c) : ' '),
  'string.Insert': (_ex, este, [i, v]) => (este as string).slice(0, i as number) + v + (este as string).slice(i as number),
  'string.Remove': (_ex, este, [i, n]) => {
    const s = este as string;
    return n === undefined ? s.slice(0, i as number) : s.slice(0, i as number) + s.slice((i as number) + (n as number));
  },
  'string.ToCharArray': (_ex, este) => new Colecao('Array', [...(este as string)].map(c => new Car(c.charCodeAt(0))), nom('char')),
  'string.Equals': (_ex, este, [o]) => este === o,
  'string.CompareTo': (ex, este, [o]) => Math.sign(ex.comparar(este, o)),

  /* ── Console ── */
  'Console.WriteLine': (ex, _e, args, info) => {
    if (!args.length) ex.escrever('\n');
    else if (info.m && info.m.params.length === 2) ex.escrever(ex.formatoComposto(args[0] as string, ITENS(ex, args[1])) + '\n');
    else ex.escrever(ex.texto(args[0], info.tipos[0]) + '\n');
    return undefined;
  },
  'Console.Write': (ex, _e, args, info) => {
    if (info.m && info.m.params.length === 2) ex.escrever(ex.formatoComposto(args[0] as string, ITENS(ex, args[1])));
    else ex.escrever(ex.texto(args[0], info.tipos[0]));
    return undefined;
  },
  'Console.ReadLine': ex => ex.lerLinha(),

  /* ── Math ── */
  'Math.PI.get': () => Math.PI,
  'Math.E.get': () => Math.E,
  'Math.Abs': (ex, _e, [v]) => {
    if (v instanceof Dec) return v.coef < 0n ? v.negativo() : v;
    if (v === -2147483648) ex.lancar('OverflowException', 'Negating the minimum value of a twos complement number is invalid.');
    return Math.abs(v as number);
  },
  'Math.Max': (ex, _e, [a, b]) => (ex.comparar(a, b) >= 0 ? a : b),
  'Math.Min': (ex, _e, [a, b]) => (ex.comparar(a, b) <= 0 ? a : b),
  'Math.Pow': (_ex, _e, [a, b]) => Math.pow(num(a), num(b)),
  'Math.Sqrt': (_ex, _e, [a]) => Math.sqrt(num(a)),
  'Math.Round': (_ex, _e, [a, c]) => {
    if (a instanceof Dec) return a.arredondado((c as number | undefined) ?? 0, 'par');
    return c === undefined ? arredondarPar(a as number) : arredondarCasas(a as number, c as number);
  },
  'Math.Floor': (_ex, _e, [a]) => Math.floor(num(a)),
  'Math.Ceiling': (_ex, _e, [a]) => Math.ceil(num(a)),
  'Math.Truncate': (_ex, _e, [a]) => Math.trunc(num(a)),
  'Math.Clamp': (ex, _e, [v, lo, hi]) => (ex.comparar(v, lo) < 0 ? lo : ex.comparar(v, hi) > 0 ? hi : v),
  'Math.Sign': (_ex, _e, [v]) => Math.sign(num(v)),

  /* ── Convert ── */
  'Convert.ToInt32': (ex, _e, [v]) => {
    if (v === null || v === undefined) return 0;
    if (typeof v === 'string') return parseInt32(ex, v, 'value');
    if (v instanceof Dec) return arredondarPar(v.numero);
    if (typeof v === 'number') {
      const r = arredondarPar(v);
      if (r > 2147483647 || r < -2147483648 || Number.isNaN(r)) ex.lancar('OverflowException', 'Value was either too large or too small for an Int32.');
      return r;
    }
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (v instanceof Car) return v.cod;
    return ex.lancar('InvalidCastException', `Unable to cast object of type '${ex.nomeEmTempoDeExecucao(v)}' to type 'System.IConvertible'.`);
  },
  'Convert.ToDouble': (ex, _e, [v]) => {
    if (v === null || v === undefined) return 0;
    if (typeof v === 'string') return parseReal(ex, v);
    return num(v);
  },
  'Convert.ToDecimal': (ex, _e, [v]) => (typeof v === 'string' ? parseDec(ex, v) : v instanceof Dec ? v : Dec.de(num(v))),
  'Convert.ToString': (ex, _e, [v]) => ex.texto(v),
  'Convert.ToBoolean': (ex, _e, [v]) => NATIVOS['bool.Parse'](ex, null, [v], { m: null, tipos: [] }),

  /* ── Random ── */
  'Random..new': ex => new Objeto(ex.tipoDaBiblioteca('Random')),
  'Random.Shared.get': ex => new Objeto(ex.tipoDaBiblioteca('Random')),
  'Random.Next': (ex, _e, args) => {
    const r = ex.aleatorio();
    if (args.length === 0) return Math.floor(r * 2147483647);
    if (args.length === 1) return Math.floor(r * (args[0] as number));
    const [a, b] = args as number[];
    return a + Math.floor(r * (b - a));
  },
  'Random.NextDouble': ex => ex.aleatorio(),

  /* ── Exceções ── */
  'Exception..new': excecaoNova,
  'Exception..ctor': (_ex, este, args, info) => { iniciarExcecao(este as Objeto, args, info); return undefined; },
  'Exception.Message.get': (ex, este) => ex.mensagemDe(este as Objeto),
  'Exception.InnerException.get': (_ex, este) => (este as Objeto).campos.get('InnerException') ?? null,
  'Exception.StackTrace.get': (_ex, este) => ((este as Objeto).pilha ?? []).join('\n') || null,
  'ArgumentException.ParamName.get': (_ex, este) => (este as Objeto).campos.get('ParamName') ?? null,
  'ArgumentNullException.ThrowIfNull': (ex, _e, [v, nome]) => {
    if (v === null || v === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: nome ?? null });
    return undefined;
  },

  /* ── List ── */
  'List..new': (ex, _e, args, info) => listaNova(ex, args, info, 'List'),
  'List.Count.get': (_ex, este) => (este as Colecao).itens.length,
  'List.Add': (_ex, este, [v]) => { const c = este as Colecao; c.itens.push(v); c.versao++; return undefined; },
  'List.AddRange': (ex, este, [f]) => { const c = este as Colecao; c.itens.push(...ITENS(ex, f)); c.versao++; return undefined; },
  'List.Clear': (_ex, este) => { const c = este as Colecao; c.itens.length = 0; c.versao++; return undefined; },
  'List.Contains': (ex, este, [v]) => (este as Colecao).itens.some(x => ex.iguais(x, v)),
  'List.Remove': (ex, este, [v]) => {
    const c = este as Colecao;
    const i = c.itens.findIndex(x => ex.iguais(x, v));
    if (i < 0) return false;
    c.itens.splice(i, 1);
    c.versao++;
    return true;
  },
  'List.RemoveAt': (ex, este, [i]) => {
    const c = este as Colecao;
    conferirIndice(ex, c, i as number);
    c.itens.splice(i as number, 1);
    c.versao++;
    return undefined;
  },
  'List.RemoveAll': (_ex, este, [f]) => {
    const c = este as Colecao;
    const antes = c.itens.length;
    c.itens = c.itens.filter(x => F(f).chamar([x]) !== true);
    c.versao++;
    return antes - c.itens.length;
  },
  'List.Insert': (ex, este, [i, v]) => {
    const c = este as Colecao;
    conferirIndice(ex, c, i as number, true);
    c.itens.splice(i as number, 0, v);
    c.versao++;
    return undefined;
  },
  'List.IndexOf': (ex, este, [v]) => (este as Colecao).itens.findIndex(x => ex.iguais(x, v)),
  'List.Find': (_ex, este, [f]) => (este as Colecao).itens.find(x => F(f).chamar([x]) === true) ?? null,
  'List.FindAll': (_ex, este, [f]) => new Colecao('List', (este as Colecao).itens.filter(x => F(f).chamar([x]) === true), (este as Colecao).elem),
  'List.FindIndex': (_ex, este, [f]) => (este as Colecao).itens.findIndex(x => F(f).chamar([x]) === true),
  'List.Exists': (_ex, este, [f]) => (este as Colecao).itens.some(x => F(f).chamar([x]) === true),
  'List.ForEach': (_ex, este, [f]) => { for (const x of [...(este as Colecao).itens]) F(f).chamar([x]); return undefined; },
  'List.Sort': (ex, este, [f]) => {
    const c = este as Colecao;
    c.itens = f ? [...c.itens].sort((a, b) => F(f).chamar([a, b]) as number) : ordenar(ex, c.itens, [{ f: v => v, desc: false }]);
    c.versao++;
    return undefined;
  },
  'List.Reverse': (_ex, este) => { const c = este as Colecao; c.itens.reverse(); c.versao++; return undefined; },
  'List.ToArray': (_ex, este) => new Colecao('Array', [...(este as Colecao).itens], (este as Colecao).elem),

  /* ── Dictionary ── */
  'Dictionary..new': (_ex, _e, _a, info) => new Dicio(elemDoRetorno(info, 0), elemDoRetorno(info, 1)),
  'Dictionary.Count.get': (_ex, este) => (este as Dicio).mapa.size,
  'Dictionary.Keys.get': (_ex, este) => {
    const d = este as Dicio;
    return new Sequencia(() => [...d.mapa.values()].map(x => x.k), `System.Collections.Generic.Dictionary\`2+KeyCollection[${''}]`, d.tk);
  },
  'Dictionary.Values.get': (_ex, este) => {
    const d = este as Dicio;
    return new Sequencia(() => [...d.mapa.values()].map(x => x.v), 'System.Collections.Generic.Dictionary`2+ValueCollection', d.tv);
  },
  'Dictionary.Add': (ex, este, [k, v]) => {
    const d = este as Dicio;
    if (k === null || k === undefined) ex.lancar('ArgumentNullException', undefined, { ParamName: 'key' });
    const ch = ex.chave(k);
    if (d.mapa.has(ch)) ex.lancar('ArgumentException', `An item with the same key has already been added. Key: ${ex.texto(k, d.tk)}`);
    d.mapa.set(ch, { k, v });
    d.versao++;
    return undefined;
  },
  'Dictionary.TryAdd': (ex, este, [k, v]) => {
    const d = este as Dicio;
    const ch = ex.chave(k);
    if (d.mapa.has(ch)) return false;
    d.mapa.set(ch, { k, v });
    d.versao++;
    return true;
  },
  'Dictionary.ContainsKey': (ex, este, [k]) => (este as Dicio).mapa.has(ex.chave(k)),
  'Dictionary.ContainsValue': (ex, este, [v]) => [...(este as Dicio).mapa.values()].some(x => ex.iguais(x.v, v)),
  'Dictionary.Remove': (ex, este, [k]) => {
    const d = este as Dicio;
    const r = d.mapa.delete(ex.chave(k));
    if (r) d.versao++;
    return r;
  },
  'Dictionary.TryGetValue': (ex, este, [k, r]) => {
    const x = (este as Dicio).mapa.get(ex.chave(k));
    (r as Ref).escrever(x ? x.v : ex.padraoDe((este as Dicio).tv));
    return !!x;
  },
  'Dictionary.Clear': (_ex, este) => { (este as Dicio).mapa.clear(); (este as Dicio).versao++; return undefined; },
  'Dictionary.GetValueOrDefault': (ex, este, [k, padrao]) => {
    const x = (este as Dicio).mapa.get(ex.chave(k));
    return x ? x.v : padrao !== undefined ? padrao : ex.padraoDe((este as Dicio).tv);
  },
  'KeyValuePair..new': (_ex, _e, [k, v], info) => new Par(k, v, elemDoRetorno(info, 0), elemDoRetorno(info, 1)),
  'KeyValuePair.Key.get': (_ex, este) => (este as Par).chave,
  'KeyValuePair.Value.get': (_ex, este) => (este as Par).valor,

  /* ── HashSet, Queue, Stack ── */
  'HashSet..new': (ex, _e, args, info) => listaNova(ex, args, info, 'HashSet'),
  'HashSet.Count.get': (_ex, este) => (este as Colecao).itens.length,
  'HashSet.Add': (ex, este, [v]) => {
    const c = este as Colecao;
    if (c.itens.some(x => ex.iguais(x, v))) return false;
    c.itens.push(v);
    c.versao++;
    return true;
  },
  'HashSet.Contains': (ex, este, [v]) => (este as Colecao).itens.some(x => ex.iguais(x, v)),
  'HashSet.Remove': (ex, este, [v]) => NATIVOS['List.Remove'](ex, este, [v], { m: null, tipos: [] }),
  'HashSet.Clear': (ex, este) => NATIVOS['List.Clear'](ex, este, [], { m: null, tipos: [] }),
  'HashSet.UnionWith': (ex, este, [f]) => {
    for (const v of ITENS(ex, f)) NATIVOS['HashSet.Add'](ex, este, [v], { m: null, tipos: [] });
    return undefined;
  },
  'HashSet.IntersectWith': (ex, este, [f]) => {
    const outros = ITENS(ex, f);
    const c = este as Colecao;
    c.itens = c.itens.filter(x => outros.some(y => ex.iguais(x, y)));
    c.versao++;
    return undefined;
  },
  'Queue..new': (ex, _e, args, info) => listaNova(ex, args, info, 'Queue'),
  'Queue.Count.get': (_ex, este) => (este as Colecao).itens.length,
  'Queue.Enqueue': (_ex, este, [v]) => { (este as Colecao).itens.push(v); (este as Colecao).versao++; return undefined; },
  'Queue.Dequeue': (ex, este) => {
    const c = este as Colecao;
    if (!c.itens.length) ex.lancar('InvalidOperationException', 'Queue empty.');
    c.versao++;
    return c.itens.shift();
  },
  'Queue.Peek': (ex, este) => {
    const c = este as Colecao;
    if (!c.itens.length) ex.lancar('InvalidOperationException', 'Queue empty.');
    return c.itens[0];
  },
  'Stack..new': (ex, _e, args, info) => listaNova(ex, args, info, 'Stack'),
  'Stack.Count.get': (_ex, este) => (este as Colecao).itens.length,
  'Stack.Push': (_ex, este, [v]) => { (este as Colecao).itens.unshift(v); (este as Colecao).versao++; return undefined; },
  'Stack.Pop': (ex, este) => {
    const c = este as Colecao;
    if (!c.itens.length) ex.lancar('InvalidOperationException', 'Stack empty.');
    c.versao++;
    return c.itens.shift();
  },
  'Stack.Peek': (ex, este) => {
    const c = este as Colecao;
    if (!c.itens.length) ex.lancar('InvalidOperationException', 'Stack empty.');
    return c.itens[0];
  },

  /* ── LINQ ── */
  'Enumerable.Where': (ex, _e, [f, p]) => {
    const el = elemDe(ex, f);
    return seq(ex, 'Where', f, el, [el], () => ITENS(ex, f).filter(x => F(p).chamar([x]) === true));
  },
  'Enumerable.Select': (ex, _e, [f, s], info) => {
    const el = elemDoRetorno(info);
    return seq(ex, 'Select', f, el, [elemDe(ex, f), el], () => ITENS(ex, f).map(x => F(s).chamar([x])));
  },
  'Enumerable.SelectMany': (ex, _e, [f, s], info) => {
    const el = elemDoRetorno(info);
    return seq(ex, 'SelectMany', f, el, [elemDe(ex, f), el], () => ITENS(ex, f).flatMap(x => ITENS(ex, F(s).chamar([x]))));
  },
  'Enumerable.OrderBy': (ex, _e, [f, k], info) => {
    const chaves = [{ f: (v: Valor) => F(k).chamar([v]), desc: false }];
    const tk = info.genericos?.get('TKey') ?? DYN;
    return new Sequencia(() => ordenar(ex, ITENS(ex, f), chaves), nomeDoIterador(ex, 'OrderBy', f, [elemDe(ex, f), tk]), elemDe(ex, f), { chaves, fonte: () => ITENS(ex, f) });
  },
  'Enumerable.OrderByDescending': (ex, _e, [f, k], info) => {
    const chaves = [{ f: (v: Valor) => F(k).chamar([v]), desc: true }];
    const tk = info.genericos?.get('TKey') ?? DYN;
    return new Sequencia(() => ordenar(ex, ITENS(ex, f), chaves), nomeDoIterador(ex, 'OrderBy', f, [elemDe(ex, f), tk]), elemDe(ex, f), { chaves, fonte: () => ITENS(ex, f) });
  },
  'Enumerable.ThenBy': (ex, _e, [f, k]) => {
    const s = f as Sequencia;
    const chaves = [...(s.ordenada?.chaves ?? []), { f: (v: Valor) => F(k).chamar([v]), desc: false }];
    const fonte = s.ordenada?.fonte ?? (() => ITENS(ex, f));
    return new Sequencia(() => ordenar(ex, fonte(), chaves), s.nomeDotnet, s.elem, { chaves, fonte });
  },
  'Enumerable.ThenByDescending': (ex, _e, [f, k]) => {
    const s = f as Sequencia;
    const chaves = [...(s.ordenada?.chaves ?? []), { f: (v: Valor) => F(k).chamar([v]), desc: true }];
    const fonte = s.ordenada?.fonte ?? (() => ITENS(ex, f));
    return new Sequencia(() => ordenar(ex, fonte(), chaves), s.nomeDotnet, s.elem, { chaves, fonte });
  },
  'Enumerable.GroupBy': (ex, _e, [f, k], info) => {
    const tk = info.genericos?.get('TKey') ?? DYN;
    const te = elemDe(ex, f);
    return seq(ex, 'GroupBy', f, nom('IGrouping', [tk, te]), [tk, te], () => {
      const grupos = new Map<string, Grupo>();
      for (const x of ITENS(ex, f)) {
        const chave = F(k).chamar([x]);
        const ch = ex.chave(chave);
        let g = grupos.get(ch);
        if (!g) { g = new Grupo(chave, [], tk, te); grupos.set(ch, g); }
        g.itens.push(x);
      }
      return [...grupos.values()];
    });
  },
  'IGrouping.Key.get': (_ex, este) => (este as Grupo).chave,
  'Enumerable.ToList': (ex, _e, [f], info) => lista(ex, ITENS(ex, f), elemDoRetorno(info)),
  'Enumerable.ToArray': (ex, _e, [f], info) => new Colecao('Array', [...ITENS(ex, f)], elemDoRetorno(info)),
  'Enumerable.ToHashSet': (ex, _e, [f], info) => new Colecao('HashSet', semDuplicar(ex, ITENS(ex, f)), elemDoRetorno(info)),
  'Enumerable.ToDictionary': (ex, _e, [f, k], info) => {
    const d = new Dicio(elemDoRetorno(info, 0), elemDoRetorno(info, 1));
    for (const x of ITENS(ex, f)) NATIVOS['Dictionary.Add'](ex, d, [F(k).chamar([x]), x], { m: null, tipos: [] });
    return d;
  },
  'Enumerable.First': (ex, _e, [f, p]) => {
    const itens = ITENS(ex, f);
    if (p) {
      const r = itens.find(x => F(p).chamar([x]) === true);
      if (r === undefined) ex.lancar('InvalidOperationException', 'Sequence contains no matching element');
      return r;
    }
    if (!itens.length) ex.lancar('InvalidOperationException', 'Sequence contains no elements');
    return itens[0];
  },
  'Enumerable.FirstOrDefault': (ex, _e, [f, p], info) => {
    const itens = ITENS(ex, f);
    const r = p ? itens.find(x => F(p).chamar([x]) === true) : itens[0];
    return r === undefined ? ex.padraoDe(elemDe(ex, f).k !== 'dyn' ? elemDe(ex, f) : info.ret ?? DYN) : r;
  },
  'Enumerable.Last': (ex, _e, [f]) => {
    const itens = ITENS(ex, f);
    if (!itens.length) ex.lancar('InvalidOperationException', 'Sequence contains no elements');
    return itens[itens.length - 1];
  },
  'Enumerable.LastOrDefault': (ex, _e, [f]) => {
    const itens = ITENS(ex, f);
    return itens.length ? itens[itens.length - 1] : ex.padraoDe(elemDe(ex, f));
  },
  'Enumerable.Single': (ex, _e, [f, p]) => {
    const r = ITENS(ex, f).filter(x => F(p).chamar([x]) === true);
    if (!r.length) ex.lancar('InvalidOperationException', 'Sequence contains no matching element');
    if (r.length > 1) ex.lancar('InvalidOperationException', 'Sequence contains more than one matching element');
    return r[0];
  },
  'Enumerable.SingleOrDefault': (ex, _e, [f, p]) => {
    const r = ITENS(ex, f).filter(x => F(p).chamar([x]) === true);
    if (r.length > 1) ex.lancar('InvalidOperationException', 'Sequence contains more than one matching element');
    return r.length ? r[0] : ex.padraoDe(elemDe(ex, f));
  },
  'Enumerable.Any': (ex, _e, [f, p]) => (p ? ITENS(ex, f).some(x => F(p).chamar([x]) === true) : ITENS(ex, f).length > 0),
  'Enumerable.All': (ex, _e, [f, p]) => ITENS(ex, f).every(x => F(p).chamar([x]) === true),
  'Enumerable.Contains': (ex, _e, [f, v]) => ITENS(ex, f).some(x => ex.iguais(x, v)),
  'Enumerable.Count': (ex, _e, [f, p]) => (p ? ITENS(ex, f).filter(x => F(p).chamar([x]) === true).length : ITENS(ex, f).length),
  'Enumerable.Sum': (ex, _e, [f, s], info) => soma(ex, s ? ITENS(ex, f).map(x => F(s).chamar([x])) : ITENS(ex, f), info.ret),
  'Enumerable.Average': (ex, _e, [f, s], info) => media(ex, s ? ITENS(ex, f).map(x => F(s).chamar([x])) : ITENS(ex, f), info.ret),
  'Enumerable.Max': (ex, _e, [f, s], info) => {
    const vs = s ? ITENS(ex, f).map(x => F(s).chamar([x])) : ITENS(ex, f);
    const r = info.ret ? semAnul(info.ret) : DYN;
    const permite = !!s && !(r.k === 'nom' && ['int', 'double', 'decimal', 'long'].includes(r.nome) && info.ret?.k !== 'anul');
    return extremo(ex, vs, true, permite && false);
  },
  'Enumerable.Min': (ex, _e, [f, s]) => extremo(ex, s ? ITENS(ex, f).map(x => F(s).chamar([x])) : ITENS(ex, f), false, false),
  'Enumerable.Distinct': (ex, _e, [f]) => seq(ex, 'Distinct', f, elemDe(ex, f), [elemDe(ex, f)], () => semDuplicar(ex, ITENS(ex, f))),
  'Enumerable.Take': (ex, _e, [f, n]) => seq(ex, 'Take', f, elemDe(ex, f), [elemDe(ex, f)], () => ITENS(ex, f).slice(0, Math.max(0, n as number))),
  'Enumerable.Skip': (ex, _e, [f, n]) => seq(ex, 'Skip', f, elemDe(ex, f), [elemDe(ex, f)], () => ITENS(ex, f).slice(Math.max(0, n as number))),
  'Enumerable.Reverse': (ex, _e, [f]) => seq(ex, 'Reverse', f, elemDe(ex, f), [elemDe(ex, f)], () => [...ITENS(ex, f)].reverse()),
  'Enumerable.Concat': (ex, _e, [a, b]) => seq(ex, 'Concat', a, elemDe(ex, a), [elemDe(ex, a)], () => [...ITENS(ex, a), ...ITENS(ex, b)]),
  'Enumerable.Range': (ex, _e, [ini, n]) => {
    if ((n as number) < 0) ex.lancar('ArgumentOutOfRangeException', undefined, { ParamName: 'count' });
    return new Sequencia(() => Array.from({ length: n as number }, (_, i) => (ini as number) + i), 'System.Linq.Enumerable+RangeIterator', INT);
  },
  'Enumerable.Empty': (_ex, _e, _a, info) => new Colecao('Array', [], elemDoRetorno(info)),

  /* ── Task ── */
  'Task.CompletedTask.get': () => new Tarefa(undefined),
  'Task.Delay': () => new Tarefa(undefined),
  'Task.FromResult': (_ex, _e, [v], info) => new Tarefa(v, null, info.ret ?? DYN),
  'Task.WhenAll': (ex, _e, [arr]) => {
    for (const t of ITENS(ex, arr)) if (t instanceof Tarefa && t.erro) return new Tarefa(undefined, t.erro);
    return new Tarefa(undefined);
  },
  'Task.IsCompleted.get': () => true,
  'Task.Wait': (_ex, este) => { const t = este as Tarefa; if (t.erro) throw t.erro; return undefined; },
  'Task.Result.get': (_ex, este) => { const t = este as Tarefa; if (t.erro) throw t.erro; return t.valor; },

  /* ── StringBuilder ── */
  'StringBuilder..new': (_ex, _e, [s]) => new Construtor$(typeof s === 'string' ? s : ''),
  'StringBuilder.Length.get': (_ex, este) => (este as Construtor$).texto.length,
  'StringBuilder.Append': (ex, este, [v], info) => { (este as Construtor$).texto += ex.texto(v, info.tipos[0]); return este; },
  'StringBuilder.AppendLine': (ex, este, [v]) => { (este as Construtor$).texto += (v === undefined ? '' : ex.texto(v)) + '\n'; return este; },
  'StringBuilder.Clear': (_ex, este) => { (este as Construtor$).texto = ''; return este; },
  'StringBuilder.Insert': (ex, este, [i, v]) => {
    const sb = este as Construtor$;
    sb.texto = sb.texto.slice(0, i as number) + ex.texto(v) + sb.texto.slice(i as number);
    return este;
  },
  'StringBuilder.ToString': (_ex, este) => (este as Construtor$).texto,

  /* ── Nullable ── */
  'Nullable.HasValue.get': (_ex, este) => este !== null && este !== undefined,
  'Nullable.Value.get': (ex, este) => {
    if (este === null || este === undefined) ex.lancar('InvalidOperationException', 'Nullable object must have a value.');
    return este;
  },
  'Nullable.GetValueOrDefault': (ex, este, [p], info) => (este === null || este === undefined ? (p !== undefined ? p : ex.padraoDe(info.ret ?? DYN)) : este),

  /* ── DateTime ── */
  'DateTime..new': (_ex, _e, args) => {
    const [a, m, d, h = 0, mi = 0, s = 0, ms = 0] = args as number[];
    return data(utc(a, m - 1, d, h, mi, s, ms));
  },
  'DateTime.Now.get': ex => data(ex.agora()),
  'DateTime.Today.get': ex => {
    const x = new Date(ex.agora());
    return data(utc(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()));
  },
  'DateTime.Year.get': (_ex, este) => partesDaData(este as DataCs).getUTCFullYear(),
  'DateTime.Month.get': (_ex, este) => partesDaData(este as DataCs).getUTCMonth() + 1,
  'DateTime.Day.get': (_ex, este) => partesDaData(este as DataCs).getUTCDate(),
  'DateTime.Hour.get': (_ex, este) => partesDaData(este as DataCs).getUTCHours(),
  'DateTime.Minute.get': (_ex, este) => partesDaData(este as DataCs).getUTCMinutes(),
  'DateTime.Second.get': (_ex, este) => partesDaData(este as DataCs).getUTCSeconds(),
  'DateTime.DayOfWeek.get': (ex, este) => {
    const t = ex.tipoDaBiblioteca('DayOfWeek');
    const i = partesDaData(este as DataCs).getUTCDay();
    return new EnumValor(t, t.valores[i], i);
  },
  'DateTime.Date.get': (_ex, este) => {
    const x = partesDaData(este as DataCs);
    return data(utc(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()));
  },
  'DateTime.AddDays': (_ex, este, [n]) => data((este as DataCs).ms + num(n) * 86400000),
  'DateTime.AddHours': (_ex, este, [n]) => data((este as DataCs).ms + num(n) * 3600000),
  'DateTime.AddMonths': (_ex, este, [n]) => somarMeses(este as DataCs, n as number),
  'DateTime.AddYears': (_ex, este, [n]) => somarMeses(este as DataCs, (n as number) * 12),
  'DateTime.ToString': (ex, este, [f]) => ex.textoDeData(este as DataCs, (f as string | undefined) ?? null),
  'DateTime.ToShortDateString': (ex, este) => ex.textoDeData(este as DataCs, 'd'),
  'DateTime.Parse': (ex, _e, [s]) => {
    const m = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*$/.exec(String(s));
    if (!m) return ex.lancar('FormatException', `String '${s}' was not recognized as a valid DateTime.`);
    return data(utc(Number(m[3]), Number(m[2]) - 1, Number(m[1]), Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0)));
  },
  'DateOnly..ctor': (ex, _e, [a, m, d]) => {
    const dt = new Date(utc(num(a), num(m) - 1, num(d)));
    if (dt.getUTCFullYear() !== num(a) || dt.getUTCMonth() !== num(m) - 1 || dt.getUTCDate() !== num(d)) {
      return ex.lancar('ArgumentOutOfRangeException', 'Year, Month, and Day parameters describe an un-representable DateTime.');
    }
    return new DataCs(dt.getTime(), true);
  },
  'DateOnly.Year.get': (_ex, este) => partesDaData(este as DataCs).getUTCFullYear(),
  'DateOnly.Month.get': (_ex, este) => partesDaData(este as DataCs).getUTCMonth() + 1,
  'DateOnly.Day.get': (_ex, este) => partesDaData(este as DataCs).getUTCDate(),
  'DateOnly.DayOfWeek.get': (ex, este) => {
    const t = ex.tipoDaBiblioteca('DayOfWeek');
    const i = partesDaData(este as DataCs).getUTCDay();
    return new EnumValor(t, t.valores[i], i);
  },
  'DateOnly.AddDays': (_ex, este, [n]) => new DataCs((este as DataCs).ms + num(n) * 86400000, true),
  'DateOnly.AddMonths': (_ex, este, [n]) => new DataCs(somarMeses(este as DataCs, n as number).ms, true),
  'DateOnly.AddYears': (_ex, este, [n]) => new DataCs(somarMeses(este as DataCs, (n as number) * 12).ms, true),
  'DateOnly.ToString': (ex, este, [f]) => ex.textoDeData(este as DataCs, (f as string | undefined) ?? null),
  'DateOnly.TryParseExact': (ex, _e, [s, f, r]) => {
    const d = dataExata(ex, s, f);
    (r as Ref).escrever(d ?? new DataCs(utc(1, 0, 1), true));
    return d !== null;
  },
  'DateOnly.ParseExact': (ex, _e, [s, f]) => dataExata(ex, s, f) ?? ex.lancar('FormatException', `String '${s}' was not recognized as a valid DateOnly.`),
  'DateOnly.FromDateTime': (_ex, _e, [d]) => {
    const x = partesDaData(d as DataCs);
    return new DataCs(utc(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()), true);
  },
  'TimeSpan.Days.get': (_ex, este) => Math.trunc(((este as Objeto).campos.get('ms') as number) / 86400000),
  'TimeSpan.TotalDays.get': (_ex, este) => ((este as Objeto).campos.get('ms') as number) / 86400000,
  'TimeSpan.TotalHours.get': (_ex, este) => ((este as Objeto).campos.get('ms') as number) / 3600000,
  'Guid.NewGuid': () => crypto.randomUUID(),
};

void descrever;
void TuplaCs;
