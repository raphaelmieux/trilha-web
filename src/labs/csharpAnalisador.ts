import type {
  ArquivoCs, Atributo, DeclTipo, Metodo, Construtor, Propriedade, Campo, Parametro, TipoEscrito, Expr, Instr, Bloco, Argumento,
  Padrao, ParamLambda, Inicializador,
} from './csharpSintaxe';
import {
  type Tipo, type Hierarquia, nom, anul, DYN, NULO, INT, LONG, DOUBLE, FLOAT, DECIMAL, BOOL, CHAR, STRING, OBJECT, VOID,
  EXCEPTION, descrever, descreverNoErro, iguais, conversao, cabe, unificar, substituir, semAnul, ehDeValor, ehNumerico, ehVoid,
  elementoDe, comoBase, comum, variaveisLivres, ancestrais, NUMERICOS, tarefa, lista,
} from './csharpTipos';
import { PREDEFINIDO_NA_BIBLIOTECA, USINGS_IMPLICITOS_DE_CONSOLE } from './bibliotecasCsharp';

/**
 * A conferência de tipos do C# da plataforma.
 *
 * Faz o que o `dotnet build` faz antes de gerar qualquer coisa, no pedaço da
 * linguagem que a CC-BE002 ensina, e com as mensagens dele — em português,
 * porque é assim que o compilador escreve num computador em português:
 * "Não é possível converter implicitamente tipo "string" em "int"",
 * ""Gato" não implementa membro de interface "IAnimal.Som()"". Se ela acha
 * erro, nada roda: é a lição de linguagem compilada que a CC-MB001 começou.
 *
 * E faz também os **avisos**, porque o projeto do `dotnet new` liga
 * `<Nullable>enable</Nullable>` e o `dotnet run` os escreve antes da saída:
 * `string nome = Console.ReadLine();` compila e avisa CS8600. A análise de
 * nulo daqui é uma versão pequena da do compilador — o estado de cada local
 * dentro de um método, estreitado por `if (x != null)` e pelo uso —, e só
 * avisa quando sabe.
 *
 * Escreve, para o executor, o que ele não tem como saber rodando: qual
 * sobrecarga cada chamada escolheu, a que membro cada nome se refere, e em
 * que tipo cada conta acontece — `7 / 2` é 3 porque os dois são `int`, e
 * isso se decide aqui.
 *
 * Ele só aponta erro quando sabe. O que não consegue tipar vira `dyn`, e
 * `dyn` cabe em tudo — recusar um programa certo é pior do que deixar passar
 * um errado, que ainda estoura ao rodar.
 */

export interface Problema { arquivo: string; ini: number; fim: number; codigo: string; mensagem: string }

export type Acesso = 'public' | 'private' | 'protected' | 'internal';

export interface ParamInfo {
  nome: string;
  tipo: Tipo;
  padrao: Expr | null;
  temPadrao: boolean;
  modo: Parametro['modo'];
}

export interface MetodoInfo {
  nome: string;
  params: ParamInfo[];
  ret: Tipo;
  estatico: boolean;
  genericos: string[];
  acesso: Acesso;
  abstrato: boolean;
  virtual: boolean;
  override: boolean;
  async: boolean;
  extensao: boolean;
  construtor: boolean;
  /** A função local: as do `Program.cs` e as de dentro de um método. */
  local: boolean;
  decl?: Metodo;
  declCtor?: Construtor;
  dono?: InfoDeTipo;
  arquivo: string;
  /** O construtor primário do registro (e da classe), com os parâmetros dele. */
  primario?: boolean;
  /** O construtor que o compilador escreve quando a classe não declara nenhum. */
  implicito?: boolean;
  usado?: boolean;
}

export interface MembroInfo {
  nome: string;
  tipo: Tipo;
  estatico: boolean;
  acesso: Acesso;
  /** Campo, e não propriedade. */
  campo: boolean;
  constante: boolean;
  somenteLeitura: boolean;
  temGet: boolean;
  temSet: boolean;
  /** `init` no lugar de `set`. */
  init: boolean;
  acessoDoSet: Acesso;
  /** Propriedade com corpo: calculada a cada leitura, e não guardada. */
  calculada: boolean;
  abstrato: boolean;
  virtual: boolean;
  override: boolean;
  /** Tem valor escrito na declaração (`= ""`), ou vem do construtor primário. */
  temValor: boolean;
  required: boolean;
  decl?: Propriedade | Campo;
  /** O valor inicial do campo ou da propriedade. */
  valor?: Expr | null;
  dono: InfoDeTipo;
  arquivo: string;
  ini: number;
  params?: ParamInfo[];
  atribuido?: boolean;
}

export interface InfoDeTipo {
  /** Como o compilador o escreve: `int`, `List`, `Membro`. */
  nome: string;
  /** Como o .NET o escreve em tempo de execução: `System.Int32`, `Clube.Membro`. */
  nomeCompleto: string;
  tipo: DeclTipo['tipo'];
  genericos: string[];
  mae?: Tipo;
  interfaces: Tipo[];
  membros: Map<string, MembroInfo>;
  metodos: Map<string, MetodoInfo[]>;
  construtores: MetodoInfo[];
  indexadores: MembroInfo[];
  valores: string[];
  estatico: boolean;
  abstrato: boolean;
  selado: boolean;
  decl?: DeclTipo;
  biblioteca: boolean;
  namespace: string | null;
  arquivo: string;
}

export interface ChamadaResolvida {
  m: MetodoInfo;
  /** O que vai em cada parâmetro: o argumento, a lista do `params`, ou nada (o valor padrão). */
  args: (Argumento | Argumento[] | undefined)[];
  /** Os genéricos que a inferência descobriu. */
  genericos: Map<string, Tipo>;
  /** O receptor do método de extensão: `lista.Where(...)` passa `lista` como primeiro argumento. */
  extensao?: Expr;
}

export type Referencia =
  | { k: 'local'; nome: string }
  | { k: 'membro'; m: MembroInfo }
  | { k: 'tipo'; t: InfoDeTipo; args?: Tipo[] }
  | { k: 'metodo'; ms: MetodoInfo[] }
  | { k: 'enum'; t: InfoDeTipo; nome: string }
  | { k: 'namespace' };

export interface Analise {
  problemas: Problema[];
  avisos: Problema[];
  tipos: Map<string, InfoDeTipo>;
  extensoes: Map<string, MetodoInfo[]>;
  tipoDe: Map<Expr, Tipo>;
  chamadas: Map<Expr, ChamadaResolvida>;
  referencias: Map<Expr, Referencia>;
  /** A conversão que muda a representação: `int` em `decimal`, `char` em `int`, `int` em `float`. */
  conversoes: Map<Expr, Tipo>;
  /** O tipo em que cada conta acontece: `7 / 2` é conta de `int`. */
  operacoes: Map<Expr, Tipo>;
  funcoesLocais: Map<Metodo, MetodoInfo>;
  /** O padrão de tipo que nomeia uma classe (`case Gerente g`) resolvido para o executor. */
  tiposDePadrao: Map<Padrao | TipoEscrito, Tipo>;
  principal: string;
}

/* ── Mensagens do compilador, em português ── */

const aspas = (s: string) => `"${s}"`;

export const MSG = {
  CS0029: (de: string, para: string) => `Não é possível converter implicitamente tipo "${de}" em "${para}"`,
  CS0266: (de: string, para: string) => `Não é possível converter implicitamente tipo "${de}" em "${para}". Existe uma conversão explícita (há uma conversão ausente?)`,
  CS0030: (de: string, para: string) => `Não é possível converter tipo "${de}" em "${para}"`,
  CS0103: (n: string) => `O nome "${n}" não existe no contexto atual`,
  CS0117: (t: string, n: string) => `"${t}" não contém uma definição para "${n}"`,
  CS1061: (t: string, n: string) => `‘${t}’ não contém uma definição para "${n}" e não foi possível encontrar nenhum método de extensão "${n}" que aceite um primeiro argumento do tipo ‘${t}’ (você está se esquecendo de usar uma diretiva ou uma referência de assembly?)`,
  CS0019: (op: string, a: string, b: string) => `O operador "${op}" não pode ser aplicado a operandos dos tipos "${a}" e "${b}"`,
  CS0023: (op: string, a: string) => `O operador "${op}" não pode ser aplicado ao operando do tipo "${a}"`,
  CS1662: 'Não é possível converter expressão lambda para o tipo delegate pretendido porque alguns dos tipos de retorno no bloco não são implicitamente conversíveis para o tipo de retorno delegate',
  CS1503: (i: number, de: string, para: string) => `Argumento ${i}: não é possível converter de "${de}" para "${para}"`,
  CS1501: (n: string, q: number) => `Nenhuma sobrecarga para o método "${n}" leva ${q} argumentos`,
  CS1729: (t: string, q: number) => `"${t}" não contém um construtor que aceita ${q} argumentos`,
  CS7036: (p: string, sig: string) => `Não há nenhum argumento fornecido que corresponda ao parâmetro necessário '${p}' de '${sig}'`,
  CS0161: (sig: string) => `"${sig}": nem todos os caminhos de código retornam um valor`,
  CS0128: (n: string) => `Uma variável de local ou função denominada '${n}' já está definida neste escopo`,
  CS0136: (n: string) => `Um local ou um parâmetro denominado "${n}" não pode ser declarado neste escopo porque esse nome é usado em um escopo delimitador de local para definir um local ou parâmetro`,
  CS0165: (n: string) => `Uso de variável local não atribuída "${n}"`,
  CS0841: (n: string) => `Não é possível usar a variável local "${n}" antes de declará-la`,
  CS0246: (n: string) => `O nome do tipo ou do namespace "${n}" não pode ser encontrado (está faltando uma diretiva using ou uma referência de assembly?)`,
  CS0122: (n: string) => `"${n}" é inacessível devido ao seu nível de proteção`,
  CS0200: (n: string) => `A propriedade ou o indexador "${n}" não pode ser atribuído, pois é somente leitura`,
  CS0272: (n: string) => `A propriedade ou o indexador "${n}" não pode ser usado neste contexto porque o acessador set é inacessível`,
  CS0154: (n: string) => `A propriedade ou o indexador "${n}" não pode ser usado neste contexto porque não possui o acessador get`,
  CS0191: () => 'Não é possível atribuir um campo somente leitura (exceto em um construtor ou em um setter somente de inicialização do tipo no qual o campo esteja definido ou em um inicializador de variável)',
  CS8852: (n: string) => `A propriedade somente de inicialização ou o indexador '${n}' só pode ser atribuído em um inicializador de objeto, em 'this' ou 'base' em um construtor de instância ou em um acessador 'init'.`,
  CS0131: () => 'O lado esquerdo de uma atribuição deve ser uma variável, uma propriedade ou um indexador',
  CS0120: (n: string) => `Uma referência de objeto é necessária para o campo, o método ou a propriedade "${n}" não estática`,
  CS0535: (t: string, m: string) => `"${t}" não implementa membro de interface "${m}"`,
  CS0737: (t: string, m: string, impl: string) => `"${t}" não implementa membro de interface "${m}". "${impl}" não pode implementar um membro de interface, pois não é público.`,
  CS0534: (t: string, m: string) => `"${t}" não implementa membro abstrato herdado "${m}"`,
  CS0506: (m: string, b: string) => `"${m}": não é possível substituir o membro herdado "${b}" porque ele não está marcado como virtual, abstract ou override`,
  CS0115: (m: string) => `"${m}": não encontrado nenhum método adequado para substituição`,
  CS0144: (t: string) => `Não é possível criar uma instância do tipo abstrato ou da interface '${t}'`,
  CS1721: (t: string, a: string, b: string) => `Classe "${t}" não pode ter várias classes base: "${a}" e "${b}"`,
  CS0815: (v: string) => `Não é possível atribuir ${v} a uma variável de tipo implícito`,
  CS0818: () => 'Variáveis de tipo implícito devem ser inicializadas',
  CS0664: (t: string, s: string) => `Literal do tipo double não pode ser convertido implicitamente no tipo "${t}"; use um sufixo "${s}" para criar um literal desse tipo`,
  CS0160: (t: string) => `Cláusula catch anterior já captura todas as exceções desta ou de um super tipo ("${t}")`,
  CS0119: (n: string) => `"${n}" é um tipo, que não é válido no contexto fornecido`,
  CS0127: (sig: string) => `Como "${sig}" retorna void, uma palavra-chave return não deve ser seguida por uma expressão de objeto`,
  CS0126: (t: string) => `Um objeto de tipo conversível em "${t}" é necessário`,
  CS4032: (t: string) => `O operador "await" pode somente ser usado em um método assíncrono. Considere a possibilidade de marcar este método com o modificador "async" e alterar seu tipo de retorno para "${t}".`,
  CS4033: () => 'O operador "await" pode somente ser usado em um método assíncrono. Considere a possibilidade de marcar este método com o modificador "async" e alterar seu tipo de retorno para "Task".',
  CS0163: (rotulo: string) => `Controle não pode passar através de um rótulo case ("${rotulo}") para outro`,
  CS1955: (n: string) => `O membro não invocável "${n}" não pode ser usado como um método.`,
  CS0021: (t: string) => `Não é possível aplicar a indexação com [] a uma expressão do tipo "${t}"`,
  CS0101: (ns: string, t: string) => `O namespace "${ns}" já contém uma definição para "${t}"`,
  CS0102: (t: string, n: string) => `O tipo "${t}" já contém uma definição para "${n}"`,
  CS0111: (t: string, n: string) => `Tipo "${t}" já define um membro chamado "${n}" com os mesmos tipos de parâmetro`,
  CS0077: (t: string) => `O operador as deve ser usado com um tipo de referência ou um tipo que permite valor nulo ("${t}" é um tipo de valor que não permite valor nulo)`,
  CS5001: () => 'Programa não contém um método "Main" estático adequado para um ponto de entrada',
  CS0173: (a: string, b: string) => `Não é possível determinar o tipo de expressão condicional porque não há conversão implícita entre "${a}" e "${b}"`,
  CS0029_EXC: (de: string) => `Não é possível converter implicitamente tipo "${de}" em "System.Exception"`,
  CS1620: (i: number, m: string) => `Argumento ${i} deve ser passado com a palavra-chave "${m}"`,
  CS0815_LAMBDA: () => 'Não é possível atribuir expressão lambda a uma variável de tipo implícito',
};

export const AVISO = {
  CS8600: () => 'Conversão de literal nula ou possível valor nulo em tipo não anulável.',
  CS8602: () => 'Desreferência de uma referência possivelmente nula.',
  CS8603: () => 'Possível retorno de referência nula.',
  CS8604: (p: string, sig: string) => `Possível argumento de referência nula para o parâmetro '${p}' em '${sig}'.`,
  CS8625: () => 'Não é possível converter um literal nulo em um tipo de referência não anulável.',
  CS8618: (oQue: 'propriedade' | 'campo', n: string) => `O ${oQue} não anulável '${n}' precisa conter um valor não nulo ao sair do construtor. Considere declarar o ${oQue} como anulável.`,
  CS0168: (n: string) => `A variável "${n}" está declarada, mas nunca é usada`,
  CS0219: (n: string) => `A variável "${n}" é atribuída, mas seu valor nunca é usado`,
  CS8321: (n: string) => `A função local '${n}' está declarada, mas nunca é usada`,
  CS1998: () => "Este método assíncrono não possui operadores 'await' e será executado de modo síncrono. É recomendável o uso do operador 'await' para aguardar chamadas à API desbloqueadas ou do operador 'await Task.Run(...)' para realizar um trabalho associado à CPU em um thread em segundo plano.",
  CS0162: () => 'Código inacessível detectado',
  CS0108: (n: string, b: string) => `"${n}" oculta o membro herdado "${b}". Use a nova palavra-chave se foi pretendido ocultar.`,
  CS0114: (n: string, b: string) => `"${n}" oculta o membro herdado "${b}". Para que o membro atual substitua essa implementação, adicione a palavra-chave override. Caso contrário, adicione a palavra-chave new.`,
  CS0649: (n: string, v: string) => `Campo "${n}" nunca é atribuído e sempre terá seu valor padrão ${v}`,
};

/** O que existe no .NET e o simulador não tem: recusado como limite, e não como erro do programa. */
const MEMBROS_REAIS = new Set([
  'String.Normalize', 'String.Chars', 'String.GetEnumerator', 'String.Clone', 'String.EnumerateRunes', 'String.IndexOfAny',
  'String.LastIndexOfAny', 'String.SplitAny', 'Console.ReadKey', 'Console.Clear', 'Console.Beep', 'Console.ForegroundColor',
  'Console.BackgroundColor', 'Console.ResetColor', 'Console.Read', 'Console.SetCursorPosition', 'Console.Title',
  'Math.Log', 'Math.Log10', 'Math.Log2', 'Math.Exp', 'Math.Sin', 'Math.Cos', 'Math.Tan', 'Math.Atan', 'Math.Atan2',
  'Math.Cbrt', 'Math.BigMul', 'Math.DivRem', 'List.BinarySearch', 'List.ConvertAll', 'List.GetRange', 'List.InsertRange',
  'List.RemoveRange', 'List.TrueForAll', 'List.Capacity', 'List.AsReadOnly', 'Enumerable.Aggregate', 'Enumerable.Zip',
  'Enumerable.Chunk', 'Enumerable.DistinctBy', 'Enumerable.MaxBy', 'Enumerable.MinBy', 'Enumerable.Join',
  'Enumerable.GroupJoin', 'Enumerable.OfType', 'Enumerable.Cast', 'Enumerable.Repeat', 'Enumerable.ElementAt',
  'Enumerable.ElementAtOrDefault', 'Enumerable.Prepend', 'Enumerable.Append', 'Enumerable.Except', 'Enumerable.Intersect',
  'Enumerable.Union', 'Enumerable.SkipWhile', 'Enumerable.TakeWhile', 'Enumerable.SequenceEqual', 'Enumerable.ToLookup',
  'Enumerable.LongCount', 'Enumerable.DefaultIfEmpty', 'Enumerable.Order', 'Enumerable.OrderDescending',
  'Dictionary.EnsureCapacity', 'Dictionary.TrimExcess', 'DateTime.UtcNow', 'DateTime.AddMinutes', 'DateTime.AddSeconds',
  'DateTime.Subtract', 'DateTime.DaysInMonth', 'DateTime.IsLeapYear', 'Int32.ToString', 'Exception.Data',
  'Exception.Source', 'Exception.HResult', 'Exception.GetBaseException', 'Random.NextBytes', 'StringBuilder.AppendFormat',
  'StringBuilder.Replace', 'StringBuilder.Remove', 'Convert.ToInt64', 'Convert.ToChar', 'Convert.ToByte', 'Task.Run',
  'Task.WhenAny', 'Task.Yield', 'Object.MemberwiseClone',
]);

const NOME_DA_BIBLIOTECA_PARA_PREDEFINIDO = Object.fromEntries(Object.entries(PREDEFINIDO_NA_BIBLIOTECA).map(([k, v]) => [v, k]));

/** Os delegados que o analisador conhece pela aridade: `Func<T, TResult>`, `Action<T>`. */
export function assinaturaDeDelegado(t: Tipo): { params: Tipo[]; ret: Tipo } | null {
  if (t.k !== 'nom') return null;
  switch (t.nome) {
    case 'Func': return t.args.length ? { params: t.args.slice(0, -1), ret: t.args[t.args.length - 1] } : null;
    case 'Action': return { params: t.args, ret: VOID };
    case 'Predicate': return { params: [t.args[0] ?? DYN], ret: BOOL };
    case 'Comparison': return { params: [t.args[0] ?? DYN, t.args[0] ?? DYN], ret: INT };
    default: return null;
  }
}

const DELEGADOS = new Set(['Func', 'Action', 'Predicate', 'Comparison']);

class ErroAbortar extends Error {}

interface Variavel {
  tipo: Tipo;
  /** Já recebeu valor em todo caminho até aqui. */
  atribuida: boolean;
  usada: boolean;
  /** Recebeu valor em algum momento (para o CS0219, "atribuída, mas nunca usada"). */
  recebeu: boolean;
  /** O valor que recebeu na declaração era constante — `int x = 3` avisa CS0219, `int x = F()` não. */
  valorConstante: boolean;
  ini: number;
  fim: number;
  arquivo: string;
  local: boolean;
  constante: boolean;
  /** Ainda não se chegou à declaração: usar dá CS0841. */
  antesDaDeclaracao?: boolean;
  /** O estado de nulo de agora: `true` é "talvez nulo". */
  talvezNulo: boolean;
  funcao?: MetodoInfo;
  parametro?: boolean;
}

class Escopo {
  vars = new Map<string, Variavel>();
  constructor(public pai?: Escopo, public limite = false) {}
  achar(nome: string): Variavel | undefined {
    return this.vars.get(nome) ?? this.pai?.achar(nome);
  }
  /** O nome está em algum escopo de fora, dentro do mesmo método? É o CS0136. */
  acharNoMetodo(nome: string): Variavel | undefined {
    if (this.vars.has(nome)) return this.vars.get(nome);
    if (this.limite) return undefined;
    return this.pai?.acharNoMetodo(nome);
  }
}

interface Funcao {
  ret: Tipo;
  /** A assinatura como o compilador a escreve nas mensagens de retorno. */
  sig: string;
  async: boolean;
  temAwait: boolean;
  /** O retorno ainda não se sabe: a lambda sem tipo de destino infere pelo primeiro `return`. */
  inferir?: { tipos: Tipo[] };
  lambda: boolean;
  /** O `Program.cs`: as instruções de topo são o `Main`. */
  topo: boolean;
}

interface Contexto {
  arquivo: ArquivoCs;
  tipo: InfoDeTipo | null;
  estatico: boolean;
  funcao: Funcao | null;
  genericos: Set<string>;
  /** Dentro do construtor (ou do acessador `init`): pode atribuir `readonly` e `init`. */
  emConstrutor: boolean;
  usings: Set<string>;
}

const PREDEFINIDOS: Record<string, Tipo> = {
  int: INT, long: LONG, double: DOUBLE, float: FLOAT, decimal: DECIMAL, bool: BOOL, char: CHAR, string: STRING,
  object: OBJECT, void: VOID, short: nom('short'), byte: nom('byte'), sbyte: nom('sbyte'), uint: nom('uint'),
  ulong: nom('ulong'), ushort: nom('ushort'), dynamic: DYN,
};

/** Os `using` que o projeto liga sozinho: uma lista para todos, ou uma por arquivo, quando a pasta tem dois projetos. */
export type UsingsImplicitos = string[] | ((arquivo: string) => string[]);

export function analisarCsharp(arquivos: ArquivoCs[], bibliotecas: ArquivoCs[], principal = 'Program.cs', usingsImplicitos: UsingsImplicitos = USINGS_IMPLICITOS_DE_CONSOLE): Analise {
  return new Analisador(arquivos, bibliotecas, principal, usingsImplicitos).analisar();
}

class Analisador implements Hierarquia {
  problemas: Problema[] = [];
  avisos: Problema[] = [];
  tipos = new Map<string, InfoDeTipo>();
  extensoes = new Map<string, MetodoInfo[]>();
  tipoDe = new Map<Expr, Tipo>();
  chamadas = new Map<Expr, ChamadaResolvida>();
  referencias = new Map<Expr, Referencia>();
  conversoes = new Map<Expr, Tipo>();
  operacoes = new Map<Expr, Tipo>();
  funcoesLocais = new Map<Metodo, MetodoInfo>();
  tiposDePadrao = new Map<Padrao | TipoEscrito, Tipo>();
  /** Quando > 0, os problemas não se gravam: é a tentativa de uma sobrecarga. */
  silencio = 0;
  arquivoAtual = '';
  escopo = new Escopo();
  /** Não alcançável: depois de `return`, `throw`, `break`. */
  morto = false;
  avisouMorto = false;
  constructor(private arquivos: ArquivoCs[], private bibliotecas: ArquivoCs[], private principal: string, private usingsImplicitos: UsingsImplicitos) {}

  /* ── Hierarquia ── */

  mae(nome: string): Tipo | undefined { return this.tipos.get(nome)?.mae; }
  interfaces(nome: string): Tipo[] { return this.tipos.get(nome)?.interfaces ?? []; }
  genericos(nome: string): string[] { return this.tipos.get(nome)?.genericos ?? []; }
  ehStruct(nome: string): boolean { const t = this.tipos.get(nome); return !!t && (t.tipo === 'struct' || t.tipo === 'record struct' || t.tipo === 'enum'); }
  ehInterface(nome: string): boolean { return this.tipos.get(nome)?.tipo === 'interface'; }
  ehEnum(nome: string): boolean { return this.tipos.get(nome)?.tipo === 'enum'; }
  existe(nome: string): boolean { return this.tipos.has(nome); }

  /* ── Problemas ── */

  erro(ini: number, fim: number, codigo: string, mensagem: string): void {
    if (this.silencio) return;
    if (this.problemas.some(p => p.arquivo === this.arquivoAtual && p.ini === ini && p.codigo === codigo && p.mensagem === mensagem)) return;
    this.problemas.push({ arquivo: this.arquivoAtual, ini, fim, codigo, mensagem });
  }
  aviso(ini: number, fim: number, codigo: string, mensagem: string): void {
    if (this.silencio) return;
    if (this.avisos.some(p => p.arquivo === this.arquivoAtual && p.ini === ini && p.codigo === codigo)) return;
    this.avisos.push({ arquivo: this.arquivoAtual, ini, fim, codigo, mensagem });
  }

  /* ── Declarações ── */

  analisar(): Analise {
    const todos = [...this.bibliotecas, ...this.arquivos];
    for (const a of todos) {
      this.arquivoAtual = a.nome;
      for (const d of a.tipos) this.registrarTipo(d, a);
    }
    for (const a of todos) {
      this.arquivoAtual = a.nome;
      for (const d of a.tipos) this.lerMembros(d, a);
    }
    for (const a of this.arquivos) {
      this.arquivoAtual = a.nome;
      for (const d of a.tipos) this.conferirTipo(d, a);
    }
    const temTopo = this.arquivos.some(a => a.topo.length > 0);
    const temMain = [...this.tipos.values()].some(t => !t.biblioteca && (t.metodos.get('Main') ?? []).some(m => m.estatico));
    if (!temTopo && !temMain && this.arquivos.length && !this.arquivos.every(a => a.biblioteca)) {
      this.problemas.push({ arquivo: '', ini: 0, fim: 0, codigo: 'CS5001', mensagem: MSG.CS5001() });
    }
    for (const a of this.arquivos) {
      this.arquivoAtual = a.nome;
      for (const d of a.tipos) this.conferirAtributosDoTipo(d, a);
    }
    /*
     * Com erro nas declarações — um tipo que não existe num campo, um atributo
     * que não se acha —, o compilador não chega a conferir o corpo dos
     * métodos, e não diz nada sobre eles: o `Assert` sem `using Xunit` só
     * aparece depois que o `[Fact]` se resolve. Os corpos ainda se leem aqui,
     * calados, para a análise ficar inteira.
     */
    const errosDeDeclaracao = this.problemas.length > 0;
    const silencio = this.silencio;
    if (errosDeDeclaracao) this.silencio++;
    for (const a of this.arquivos) {
      this.arquivoAtual = a.nome;
      if (a.topo.length) this.analisarTopo(a);
      for (const d of a.tipos) this.analisarCorpos(d, a);
    }
    this.silencio = silencio;
    if (!errosDeDeclaracao) this.avisosDeCampos();
    return {
      problemas: this.problemas, avisos: this.avisos, tipos: this.tipos, extensoes: this.extensoes, tipoDe: this.tipoDe,
      chamadas: this.chamadas, referencias: this.referencias, conversoes: this.conversoes, operacoes: this.operacoes,
      funcoesLocais: this.funcoesLocais, tiposDePadrao: this.tiposDePadrao, principal: this.principal,
    };
  }

  nomeDoTipoDeclarado(d: DeclTipo, a: ArquivoCs): string {
    return a.biblioteca ? (NOME_DA_BIBLIOTECA_PARA_PREDEFINIDO[d.nome] ?? d.nome) : d.nome;
  }

  registrarTipo(d: DeclTipo, a: ArquivoCs, dentroDe?: InfoDeTipo): void {
    const nome = this.nomeDoTipoDeclarado(d, a);
    const ns = d.namespace ?? a.namespace;
    if (this.tipos.has(nome) && !a.biblioteca) {
      const outro = this.tipos.get(nome)!;
      if (!outro.biblioteca) {
        this.erro(d.iniNome, d.iniNome + d.nome.length, 'CS0101', MSG.CS0101(ns ?? '<global namespace>', d.nome));
        return;
      }
    }
    const completo = a.biblioteca && PREDEFINIDO_NA_BIBLIOTECA[nome]
      ? `System.${d.nome}`
      : dentroDe ? `${dentroDe.nomeCompleto}+${d.nome}` : ns ? `${ns}.${d.nome}` : d.nome;
    const info: InfoDeTipo = {
      nome, nomeCompleto: completo, tipo: d.tipo, genericos: d.genericos, interfaces: [], membros: new Map(),
      metodos: new Map(), construtores: [], indexadores: [], valores: d.valores.map(v => v.nome),
      estatico: d.mods.includes('static'), abstrato: d.mods.includes('abstract') || d.tipo === 'interface',
      selado: d.mods.includes('sealed') || d.tipo === 'struct' || d.tipo === 'record struct',
      decl: d, biblioteca: a.biblioteca, namespace: ns, arquivo: a.nome,
    };
    this.tipos.set(nome, info);
    for (const m of d.membros) if (m.k === 'tipo') this.registrarTipo(m, a, info);
  }

  acesso(mods: string[], padrao: Acesso): Acesso {
    if (mods.includes('public')) return 'public';
    if (mods.includes('protected')) return 'protected';
    if (mods.includes('internal')) return 'internal';
    if (mods.includes('private')) return 'private';
    return padrao;
  }

  ctxDeclaracao(a: ArquivoCs, info: InfoDeTipo | null): Contexto {
    return {
      arquivo: a, tipo: info, estatico: false, funcao: null, genericos: new Set(info?.genericos ?? []), emConstrutor: false,
      usings: this.usingsDe(a),
    };
  }

  usingsDe(a: ArquivoCs): Set<string> {
    const implicitos = typeof this.usingsImplicitos === 'function' ? this.usingsImplicitos(a.nome) : this.usingsImplicitos;
    const r = new Set(a.biblioteca ? [] : implicitos);
    for (const u of a.usings) r.add(u.nome);
    /* Os `global using` de um arquivo valem para todos os do mesmo projeto. */
    for (const outro of this.arquivos) {
      if (this.projetoDe(outro.nome) !== this.projetoDe(a.nome)) continue;
      for (const u of outro.usings) if (u.global) r.add(u.nome);
    }
    if (a.namespace) {
      /* O namespace do arquivo e os de cima dele: `Clube.Modelos` enxerga `Clube`. */
      const partes = a.namespace.split('.');
      for (let i = 1; i <= partes.length; i++) r.add(partes.slice(0, i).join('.'));
    }
    return r;
  }

  lerMembros(d: DeclTipo, a: ArquivoCs): void {
    const info = this.tipos.get(this.nomeDoTipoDeclarado(d, a));
    if (!info || info.decl !== d) return;
    const ctx = this.ctxDeclaracao(a, info);
    const ehInterface = d.tipo === 'interface';
    const padraoDeAcesso: Acesso = ehInterface ? 'public' : 'private';
    /* As bases: a primeira pode ser classe; as outras são interfaces. */
    d.bases.forEach((b, i) => {
      const t = this.resolverTipo(b, ctx);
      if (t.k !== 'nom') return;
      const bi = this.tipos.get(t.nome);
      if (bi && bi.tipo !== 'interface' && (d.tipo === 'class' || d.tipo === 'record')) {
        if (i > 0 && !a.biblioteca) {
          const mae = info.mae && info.mae.k === 'nom' ? info.mae.nome : descrever(info.mae ?? OBJECT);
          this.erro(b.ini, b.fim, 'CS1721', MSG.CS1721(d.nome, mae, t.nome));
          return;
        }
        info.mae = t;
      } else info.interfaces.push(t);
    });
    if (!info.mae && (d.tipo === 'class' || d.tipo === 'record') && !(a.biblioteca && d.nome === 'Object')) info.mae = OBJECT;
    if (d.tipo === 'class' && a.biblioteca && d.nome === 'Exception') info.mae = OBJECT;
    /* O construtor primário: `record Membro(int Id, string Nome)`. */
    if (d.primario) {
      const params = d.primario.map(p => this.param(p, ctx));
      const ctor: MetodoInfo = {
        nome: d.nome, params, ret: VOID, estatico: false, genericos: [], acesso: 'public', abstrato: false, virtual: false,
        override: false, async: false, extensao: false, construtor: true, local: false, dono: info, arquivo: a.nome,
        primario: true,
      };
      info.construtores.push(ctor);
      if (d.tipo === 'record' || d.tipo === 'record struct') {
        /* No registro, cada parâmetro vira propriedade `{ get; init; }`. */
        for (const p of d.primario) {
          const tp = params.find(x => x.nome === p.nome)!.tipo;
          info.membros.set(p.nome, {
            nome: p.nome, tipo: tp, estatico: false, acesso: 'public', campo: false, constante: false, somenteLeitura: false,
            temGet: true, temSet: true, init: true, acessoDoSet: 'public', calculada: false, abstrato: false, virtual: false,
            override: false, temValor: true, required: false, dono: info, arquivo: a.nome, ini: p.ini, atribuido: true,
          });
        }
      }
    }
    for (const m of d.membros) {
      switch (m.k) {
        case 'tipo': this.lerMembros(m, a); break;
        case 'campo': {
          const t = this.resolverTipo(m.t, ctx);
          for (const dc of m.decl) {
            if (info.membros.has(dc.nome) && !a.biblioteca) {
              this.erro(dc.ini, dc.ini + dc.nome.length, 'CS0102', MSG.CS0102(d.nome, dc.nome));
              continue;
            }
            const constante = m.mods.includes('const');
            info.membros.set(dc.nome, {
              nome: dc.nome, tipo: t, estatico: m.mods.includes('static') || constante, acesso: this.acesso(m.mods, padraoDeAcesso),
              campo: true, constante, somenteLeitura: m.mods.includes('readonly') || constante, temGet: true, temSet: !constante,
              init: false, acessoDoSet: this.acesso(m.mods, padraoDeAcesso), calculada: false, abstrato: false, virtual: false,
              override: false, temValor: !!dc.e, required: m.mods.includes('required'), decl: m, valor: dc.e, dono: info,
              arquivo: a.nome, ini: dc.ini, atribuido: !!dc.e,
            });
          }
          break;
        }
        case 'propriedade': {
          const t = this.resolverTipo(m.t, ctx);
          const acesso = this.acesso(m.mods, padraoDeAcesso);
          const calculada = !!m.expr || !!(m.get && m.get.corpo);
          const info2: MembroInfo = {
            nome: m.nome, tipo: t, estatico: m.mods.includes('static'), acesso, campo: false, constante: false,
            somenteLeitura: false, temGet: !!m.expr || !!m.get, temSet: !!m.set, init: !!m.set?.init,
            acessoDoSet: m.set ? this.acesso(m.set.mods, acesso) : acesso, calculada,
            abstrato: m.mods.includes('abstract') || (ehInterface && !calculada), virtual: m.mods.includes('virtual'),
            override: m.mods.includes('override'), temValor: !!m.init, required: m.mods.includes('required'), decl: m,
            valor: m.init, dono: info, arquivo: a.nome, ini: m.iniNome, atribuido: !!m.init,
          };
          if (m.params) {
            info2.params = m.params.map(p => this.param(p, ctx));
            info.indexadores.push(info2);
            break;
          }
          if (info.membros.has(m.nome) && !a.biblioteca) {
            this.erro(m.iniNome, m.iniNome + m.nome.length, 'CS0102', MSG.CS0102(d.nome, m.nome));
            break;
          }
          info.membros.set(m.nome, info2);
          break;
        }
        case 'metodo': {
          const gctx = { ...ctx, genericos: new Set([...ctx.genericos, ...m.genericos]) };
          const params = m.params.map(p => this.param(p, gctx));
          const mi: MetodoInfo = {
            nome: m.nome, params, ret: this.resolverTipo(m.ret, gctx, true), estatico: m.mods.includes('static'),
            genericos: m.genericos, acesso: this.acesso(m.mods, padraoDeAcesso),
            abstrato: m.mods.includes('abstract') || (ehInterface && !m.corpo), virtual: m.mods.includes('virtual'),
            override: m.mods.includes('override'), async: m.mods.includes('async'), extensao: m.params[0]?.modo === 'this',
            construtor: false, local: false, decl: m, dono: info, arquivo: a.nome,
          };
          const lista = info.metodos.get(m.nome) ?? [];
          if (!a.biblioteca && lista.some(o => o.params.length === params.length && o.params.every((p, i) => iguais(p.tipo, params[i].tipo)))) {
            this.erro(m.iniNome, m.iniNome + m.nome.length, 'CS0111', MSG.CS0111(d.nome, m.nome));
            break;
          }
          lista.push(mi);
          info.metodos.set(m.nome, lista);
          if (mi.extensao) {
            const ex = this.extensoes.get(m.nome) ?? [];
            ex.push(mi);
            this.extensoes.set(m.nome, ex);
          }
          break;
        }
        case 'construtor': {
          const params = m.params.map(p => this.param(p, ctx));
          info.construtores.push({
            nome: d.nome, params, ret: VOID, estatico: m.mods.includes('static'), genericos: [],
            acesso: this.acesso(m.mods, padraoDeAcesso), abstrato: false, virtual: false, override: false, async: false,
            extensao: false, construtor: true, local: false, declCtor: m, dono: info, arquivo: a.nome,
          });
          break;
        }
      }
    }
    /* Sem construtor declarado, o compilador escreve um vazio e público. */
    if (!info.construtores.length && (d.tipo === 'class' || d.tipo === 'record' || d.tipo === 'struct' || d.tipo === 'record struct') && !info.estatico) {
      info.construtores.push({
        nome: d.nome, params: [], ret: VOID, estatico: false, genericos: [], acesso: info.abstrato ? 'protected' : 'public',
        abstrato: false, virtual: false, override: false, async: false, extensao: false, construtor: true, local: false,
        dono: info, arquivo: a.nome, implicito: true,
      });
    }
    /* A estrutura sempre tem o construtor vazio. */
    if ((d.tipo === 'struct' || d.tipo === 'record struct') && !info.construtores.some(c => c.params.length === 0)) {
      info.construtores.push({
        nome: d.nome, params: [], ret: VOID, estatico: false, genericos: [], acesso: 'public', abstrato: false, virtual: false,
        override: false, async: false, extensao: false, construtor: true, local: false, dono: info, arquivo: a.nome, implicito: true,
      });
    }
  }

  param(p: Parametro, ctx: Contexto): ParamInfo {
    let t = this.resolverTipo(p.t, ctx);
    if (p.modo === 'params' && t.k === 'vetor') t = { k: 'vetor', t: t.t };
    return { nome: p.nome, tipo: t, padrao: p.padrao, temPadrao: !!p.padrao, modo: p.modo };
  }

  /* ── Tipos escritos ── */

  /** O tipo é visível daqui: da biblioteca, só com o `using` do namespace dele. */
  visivel(info: InfoDeTipo, ctx: Contexto): boolean {
    if (!info.namespace) return true;
    if (ctx.arquivo.biblioteca) return true;
    return ctx.usings.has(info.namespace);
  }

  acharTipo(nome: string, ctx: Contexto): InfoDeTipo | undefined {
    const pre = PREDEFINIDO_NA_BIBLIOTECA[nome];
    if (pre) return this.tipos.get(nome);
    /* `String`, `Int32`, `System.String`: o nome do .NET é o mesmo tipo da palavra do C#. */
    const doDotnet = NOME_DA_BIBLIOTECA_PARA_PREDEFINIDO[nome.replace(/^System\./, '')];
    if (doDotnet && (nome.startsWith('System.') || ctx.usings.has('System'))) return this.tipos.get(doDotnet);
    const info = this.tipos.get(nome);
    if (info && this.visivel(info, ctx)) return info;
    /* `System.Text.StringBuilder`, escrito por extenso. */
    const ponto = nome.lastIndexOf('.');
    if (ponto > 0) {
      const simples = nome.slice(ponto + 1);
      const i2 = this.tipos.get(simples);
      if (i2 && i2.namespace === nome.slice(0, ponto)) return i2;
    }
    return undefined;
  }

  resolverTipo(t: TipoEscrito, ctx: Contexto, membro = false): Tipo {
    switch (t.k) {
      case 'anulavel': {
        const d = this.resolverTipo(t.t, ctx);
        return anul(d);
      }
      case 'vetor': return { k: 'vetor', t: this.resolverTipo(t.t, ctx) };
      case 'tupla': return { k: 'tupla', itens: t.itens.map(x => this.resolverTipo(x.t, ctx)), nomes: t.itens.map(x => x.nome) };
      case 'nome': {
        const pre = PREDEFINIDOS[t.nome];
        if (pre) {
          if (pre === VOID && !membro) return VOID;
          return pre;
        }
        if (ctx.genericos.has(t.nome) && !t.args.length) return { k: 'var', nome: t.nome };
        if (t.nome === 'var' && !t.args.length) return DYN;
        const args = t.args.map(x => this.resolverTipo(x, ctx));
        if (DELEGADOS.has(t.nome)) return nom(t.nome, args);
        if (t.nome === 'Nullable' && args.length === 1) return anul(args[0]);
        const info = this.acharTipo(t.nome, ctx);
        if (!info) {
          if (!this.tipos.has(t.nome) || !this.tipos.get(t.nome)!.biblioteca || !ctx.arquivo.biblioteca) {
            this.erro(t.ini, t.ini + t.nome.length, 'CS0246', MSG.CS0246(t.nome));
          }
          return DYN;
        }
        if (this.escondidoDeOutroProjeto(info, ctx)) this.erro(t.ini, t.ini + t.nome.length, 'CS0122', MSG.CS0122(t.nome));
        return nom(info.nome, args);
      }
    }
  }

  /* ── Conferências de declaração ── */

  conferirTipo(d: DeclTipo, a: ArquivoCs): void {
    const info = this.tipos.get(d.nome);
    if (!info || info.decl !== d) return;
    for (const m of d.membros) if (m.k === 'tipo') this.conferirTipo(m, a);
    if (d.tipo === 'interface' || d.tipo === 'enum') return;
    /* A classe concreta implementa todo membro abstrato herdado. */
    if (!info.abstrato && info.mae && info.mae.k === 'nom') {
      for (const anc of ancestrais(info.mae, this)) {
        if (anc.k !== 'nom') continue;
        const ai = this.tipos.get(anc.nome);
        if (!ai || ai.tipo === 'interface' || !ai.abstrato) continue;
        for (const [nome, ms] of ai.metodos) {
          for (const m of ms) {
            if (!m.abstrato) continue;
            if (!this.implementacaoNaCadeia(info, nome, m, ai)) {
              this.erro(d.iniNome, d.iniNome + d.nome.length, 'CS0534', MSG.CS0534(d.nome, `${ai.nome}.${this.sigCurta(m)}`));
            }
          }
        }
        for (const [nome, p] of ai.membros) {
          if (!p.abstrato) continue;
          const impl = this.membroNaCadeia(info, nome);
          if (!impl || impl.abstrato) {
            this.erro(d.iniNome, d.iniNome + d.nome.length, 'CS0534', MSG.CS0534(d.nome, `${ai.nome}.${nome}.get`));
          }
        }
      }
    }
    /* A interface declarada: cada membro dela tem quem o implemente, e em público. */
    d.bases.forEach((b, i) => {
      const t = info.interfaces.find(x => x.k === 'nom' && b.k === 'nome' && x.nome === b.nome.split('.').pop());
      if (!t || t.k !== 'nom') return;
      void i;
      for (const anc of ancestrais(t, this)) {
        if (anc.k !== 'nom') continue;
        const ii = this.tipos.get(anc.nome);
        if (!ii || ii.biblioteca) continue;
        for (const [nome, ms] of ii.metodos) {
          for (const m of ms) {
            if (!m.abstrato) continue;
            const impl = this.metodoNaCadeia(info, nome, m, true);
            const sig = `${ii.nome}.${this.sigCurta(m)}`;
            if (!impl) this.erro(b.ini, b.fim, 'CS0535', MSG.CS0535(d.nome, sig));
            else if (impl.acesso !== 'public') this.erro(b.ini, b.fim, 'CS0737', MSG.CS0737(d.nome, sig, `${impl.dono!.nome}.${this.sigCurta(impl)}`));
          }
        }
        for (const [nome, p] of ii.membros) {
          if (!p.abstrato) continue;
          const impl = this.membroNaCadeia(info, nome, true);
          const sig = `${ii.nome}.${nome}`;
          if (!impl) this.erro(b.ini, b.fim, 'CS0535', MSG.CS0535(d.nome, sig));
          else if (impl.acesso !== 'public') this.erro(b.ini, b.fim, 'CS0737', MSG.CS0737(d.nome, sig, `${impl.dono.nome}.${nome}`));
        }
      }
    });
    /* `override` precisa de quem substituir; sem ele, o mesmo nome esconde. */
    for (const [nome, ms] of info.metodos) {
      for (const m of ms) {
        if (!m.decl) continue;
        const base = info.mae ? this.metodoNaBase(info.mae, nome, m) : undefined;
        const ini = m.decl.iniNome;
        if (m.override) {
          if (!base) this.erro(ini, ini + nome.length, 'CS0115', MSG.CS0115(`${d.nome}.${this.sigCurta(m)}`));
          else if (!base.virtual && !base.abstrato && !base.override) {
            this.erro(ini, ini + nome.length, 'CS0506', MSG.CS0506(`${d.nome}.${this.sigCurta(m)}`, `${base.dono!.nome}.${this.sigCurta(base)}`));
          }
        } else if (base && !m.decl.mods.includes('new') && !(info.biblioteca)) {
          const msg = base.virtual || base.abstrato || base.override ? AVISO.CS0114 : AVISO.CS0108;
          this.aviso(ini, ini + nome.length, base.virtual || base.abstrato || base.override ? 'CS0114' : 'CS0108',
            msg(`${d.nome}.${this.sigCurta(m)}`, `${base.dono!.nome}.${this.sigCurta(base)}`));
        }
      }
    }
    for (const [nome, p] of info.membros) {
      if (!p.decl || p.decl.k !== 'propriedade') continue;
      const base = info.mae ? this.membroNaBase(info.mae, nome) : undefined;
      if (p.override) {
        if (!base) this.erro(p.ini, p.ini + nome.length, 'CS0115', MSG.CS0115(`${d.nome}.${nome}`));
      } else if (base && !p.decl.mods.includes('new')) {
        this.aviso(p.ini, p.ini + nome.length, base.virtual || base.abstrato ? 'CS0114' : 'CS0108',
          (base.virtual || base.abstrato ? AVISO.CS0114 : AVISO.CS0108)(`${d.nome}.${nome}`, `${base.dono.nome}.${nome}`));
      }
    }
  }

  /** A assinatura como o compilador a escreve: `Som()`, `Somar(int, int)`. */
  sigCurta(m: MetodoInfo): string {
    return `${m.nome}(${m.params.map(p => (p.modo === 'out' || p.modo === 'ref' ? `${p.modo} ` : '') + descrever(p.tipo)).join(', ')})`;
  }

  /** Com o dono na frente, como no CS7036: `P.P(string)`, `Soma(int, int)`. */
  sigCompleta(m: MetodoInfo): string {
    return m.dono && !m.local ? `${m.dono.nome}.${this.sigCurta(m)}` : this.sigCurta(m);
  }

  mesmosParametros(a: MetodoInfo, b: MetodoInfo): boolean {
    return a.params.length === b.params.length && a.params.every((p, i) => iguais(p.tipo, b.params[i].tipo) || p.tipo.k === 'var' || b.params[i].tipo.k === 'var');
  }

  /** A mãe do tipo, nunca ele mesmo: uma declaração errada não pode virar laço sem fim. */
  maeDe(t: InfoDeTipo): InfoDeTipo | undefined {
    const m = t.mae && t.mae.k === 'nom' ? this.tipos.get(t.mae.nome) : undefined;
    return m === t ? undefined : m;
  }

  /**
   * Quem implementa o método na cadeia. Para a interface, o método abstrato
   * de uma classe abstrata conta: `public abstract int Pontos();` cumpre o
   * contrato e passa a obrigação adiante, para quem herdar.
   */
  metodoNaCadeia(info: InfoDeTipo, nome: string, m: MetodoInfo, abstratoConta = false): MetodoInfo | undefined {
    let atual: InfoDeTipo | undefined = info;
    while (atual) {
      const achado = (atual.metodos.get(nome) ?? []).find(x => (abstratoConta || !x.abstrato) && this.mesmosParametros(x, m));
      if (achado) return achado;
      atual = this.maeDe(atual);
    }
    return undefined;
  }

  implementacaoNaCadeia(info: InfoDeTipo, nome: string, m: MetodoInfo, ate: InfoDeTipo): boolean {
    let atual: InfoDeTipo | undefined = info;
    while (atual && atual !== ate) {
      if ((atual.metodos.get(nome) ?? []).some(x => x.override && this.mesmosParametros(x, m))) return true;
      atual = this.maeDe(atual);
    }
    return false;
  }

  membroNaCadeia(info: InfoDeTipo, nome: string, abstratoConta = false): MembroInfo | undefined {
    let atual: InfoDeTipo | undefined = info;
    while (atual) {
      const p = atual.membros.get(nome);
      if (p && (abstratoConta || !p.abstrato)) return p;
      atual = this.maeDe(atual);
    }
    return undefined;
  }

  metodoNaBase(mae: Tipo, nome: string, m: MetodoInfo): MetodoInfo | undefined {
    let atual = mae.k === 'nom' ? this.tipos.get(mae.nome) : undefined;
    const vistos = new Set<InfoDeTipo>();
    while (atual && !vistos.has(atual)) {
      vistos.add(atual);
      const achado = (atual.metodos.get(nome) ?? []).find(x => this.mesmosParametros(x, m));
      if (achado) return achado;
      atual = this.maeDe(atual);
    }
    return undefined;
  }

  membroNaBase(mae: Tipo, nome: string): MembroInfo | undefined {
    let atual = mae.k === 'nom' ? this.tipos.get(mae.nome) : undefined;
    const vistos = new Set<InfoDeTipo>();
    while (atual && !vistos.has(atual)) {
      vistos.add(atual);
      const p = atual.membros.get(nome);
      if (p) return p;
      atual = this.maeDe(atual);
    }
    return undefined;
  }

  /* ── Corpos ── */

  analisarTopo(a: ArquivoCs): void {
    const ctx: Contexto = { ...this.ctxDeclaracao(a, null), estatico: true };
    if (a.nome !== this.principal && !a.biblioteca) {
      /* Só um arquivo pode ter instruções de topo; o compilador reclama no segundo. */
    }
    const f: Funcao = { ret: DYN, sig: 'Main', async: false, temAwait: false, lambda: false, topo: true };
    ctx.funcao = f;
    this.escopo = new Escopo(undefined, true);
    /* O `args` das instruções de topo: o parâmetro do `Main` que o compilador escreve. */
    this.escopo.vars.set('args', {
      tipo: { k: 'vetor', t: STRING }, atribuida: true, usada: true, recebeu: true, valorConstante: false, ini: 0, fim: 0,
      arquivo: a.nome, local: false, constante: false, talvezNulo: false, parametro: true,
    });
    this.morto = false;
    this.avisouMorto = false;
    this.lista(a.topo, ctx, true);
    this.avisosDeEscopo(this.escopo);
  }

  /**
   * O atributo é uma classe: `[Fact]` é o `FactAttribute` do xUnit, e sem o
   * `using Xunit` ele não se acha — o erro que se vê ao apagar o
   * `GlobalUsings.cs`, dito duas vezes, como o compilador diz. O atributo que
   * a biblioteca daqui não declara passa sem conferência: recusar o que o
   * .NET aceita seria pior do que aceitar o que ele recusa.
   */
  conferirAtributos(lista: Atributo[], ctx: Contexto): void {
    for (const at of lista) {
      const longo = at.nome.endsWith('Attribute') ? at.nome : `${at.nome}Attribute`;
      const info = this.acharTipo(longo, ctx) ?? this.acharTipo(at.nome, ctx);
      if (!info) {
        if (this.tipos.get(longo)?.biblioteca) {
          this.erro(at.ini, at.ini + at.nome.length, 'CS0246', MSG.CS0246(longo));
          if (longo !== at.nome) this.erro(at.ini, at.ini + at.nome.length, 'CS0246', MSG.CS0246(at.nome));
        }
        continue;
      }
      const fctx = { ...ctx, funcao: this.funcaoVazia() };
      this.escopo = new Escopo(undefined, true);
      for (const arg of at.args) {
        const e = arg.e;
        if (e.k === 'atrib' && e.op === '=' && e.alvo.k === 'nome') {
          const membro = info.membros.get(e.alvo.nome);
          if (membro) this.valorPara(e.e, membro.tipo, fctx, 'argumento');
          else this.expr(e.e, fctx);
          continue;
        }
        this.expr(e, fctx);
      }
    }
  }

  conferirAtributosDoTipo(d: DeclTipo, a: ArquivoCs): void {
    const info = this.tipos.get(d.nome);
    if (!info || info.decl !== d) return;
    const ctx = this.ctxDeclaracao(a, info);
    this.conferirAtributos(d.atributos, ctx);
    for (const m of d.membros) {
      if (m.k === 'tipo') this.conferirAtributosDoTipo(m, a);
      else if ('atributos' in m && m.atributos.length) this.conferirAtributos(m.atributos, ctx);
    }
  }

  analisarCorpos(d: DeclTipo, a: ArquivoCs): void {
    const info = this.tipos.get(d.nome);
    if (!info || info.decl !== d) return;
    for (const m of d.membros) {
      if (m.k === 'tipo') { this.analisarCorpos(m, a); continue; }
      const base = this.ctxDeclaracao(a, info);
      if (m.k === 'campo') {
        const mi = info.membros.get(m.decl[0]?.nome ?? '');
        for (const dc of m.decl) {
          if (!dc.e) continue;
          const membro = info.membros.get(dc.nome);
          if (!membro) continue;
          const ctx = { ...base, estatico: membro.estatico, funcao: this.funcaoVazia() };
          this.escopo = new Escopo(undefined, true);
          this.valorPara(dc.e, membro.tipo, ctx, 'membro');
        }
        void mi;
      } else if (m.k === 'propriedade') {
        const membro = m.params ? info.indexadores.find(x => x.decl === m) : info.membros.get(m.nome);
        if (!membro) continue;
        const ctx = { ...base, estatico: membro.estatico };
        if (m.init) {
          this.escopo = new Escopo(undefined, true);
          this.valorPara(m.init, membro.tipo, { ...ctx, funcao: this.funcaoVazia() }, 'membro');
        }
        const indices = (membro.params ?? []);
        const corpoDe = (corpo: Bloco | Expr | null, ret: Tipo, comValue: boolean, init: boolean) => {
          if (!corpo) return;
          const f: Funcao = { ret, sig: `${info.nome}.${m.nome}.${comValue ? 'set' : 'get'}`, async: false, temAwait: false, lambda: false, topo: false };
          this.escopo = new Escopo(undefined, true);
          for (const p of indices) this.declararParametro(p, 0);
          if (comValue) this.declararParametro({ nome: 'value', tipo: membro.tipo, padrao: null, temPadrao: false, modo: null }, 0);
          this.morto = false;
          this.corpoDeFuncao(corpo, { ...ctx, funcao: f, emConstrutor: init }, m.ini);
        };
        if (m.expr) corpoDe(m.expr, membro.tipo, false, false);
        if (m.get) corpoDe(m.get.corpo, membro.tipo, false, false);
        if (m.set) corpoDe(m.set.corpo, VOID, true, m.set.init);
      } else if (m.k === 'metodo') {
        const mi = (info.metodos.get(m.nome) ?? []).find(x => x.decl === m);
        if (!mi || !m.corpo) continue;
        this.corpoDeMetodo(mi, m.corpo, { ...base, estatico: mi.estatico, genericos: new Set([...base.genericos, ...m.genericos]) }, m.iniNome);
      } else if (m.k === 'construtor') {
        const mi = info.construtores.find(x => x.declCtor === m);
        if (!mi) continue;
        const ctx = { ...base, estatico: mi.estatico, emConstrutor: true };
        this.escopo = new Escopo(undefined, true);
        for (const p of mi.params) this.declararParametro(p, m.ini);
        if (m.encadeado) {
          const alvo = m.encadeado.quem === 'base' ? info.mae : nom(info.nome);
          const ai = alvo && alvo.k === 'nom' ? this.tipos.get(alvo.nome) : undefined;
          if (ai) {
            const fake: Expr = { k: 'novo', t: null, args: m.encadeado.args, init: null, ini: m.encadeado.ini, fim: m.encadeado.ini + 4 };
            this.resolverConstrutor(ai, alvo!.k === 'nom' ? alvo!.args : [], m.encadeado.args, { ...ctx, funcao: this.funcaoVazia() }, fake, m.encadeado.ini, m.encadeado.quem);
          }
        } else if (info.mae && info.mae.k === 'nom' && !mi.estatico) {
          /* Sem `: base(...)`, chama o construtor vazio da mãe — e ele tem de existir. */
          const mae = this.tipos.get(info.mae.nome);
          if (mae && !mae.biblioteca && !mae.construtores.some(c => c.params.every(p => p.temPadrao || p.modo === 'params'))) {
            const c = mae.construtores[0];
            if (c) this.erro(m.ini, m.ini + info.nome.length, 'CS7036', MSG.CS7036(c.params[0].nome, this.sigCompleta(c)));
          }
        }
        const f: Funcao = { ret: VOID, sig: this.sigCompleta(mi), async: false, temAwait: false, lambda: false, topo: false };
        this.morto = false;
        if (m.corpo) this.corpoDeFuncao(m.corpo, { ...ctx, funcao: f }, m.ini);
      }
    }
    /* O construtor primário da classe chama o da mãe com os argumentos de `: Pessoa(Nome)`. */
    if (d.primario && d.argsDaBase && info.mae && info.mae.k === 'nom') {
      const ai = this.tipos.get(info.mae.nome);
      if (ai) {
        const ctx = this.ctxDeclaracao(a, info);
        this.escopo = new Escopo(undefined, true);
        for (const p of info.construtores.find(c => c.primario)!.params) this.declararParametro(p, d.ini);
        const fake: Expr = { k: 'novo', t: null, args: d.argsDaBase, init: null, ini: d.bases[0].ini, fim: d.bases[0].fim };
        this.resolverConstrutor(ai, info.mae.args, d.argsDaBase, { ...ctx, funcao: this.funcaoVazia() }, fake, d.bases[0].ini, 'base');
      }
    }
    this.conferirNulosDoConstrutor(info, d);
  }

  funcaoVazia(): Funcao {
    return { ret: DYN, sig: '', async: false, temAwait: false, lambda: false, topo: false };
  }

  /** O que se sabe de cada genérico pelo `where`: `T : IComparable<T>` dá ao `T` o `CompareTo`. */
  limites = new Map<string, Tipo[]>();

  corpoDeMetodo(mi: MetodoInfo, corpo: Bloco | Expr, ctx0: Contexto, iniNome: number): void {
    const ctx = { ...ctx0, genericos: new Set([...ctx0.genericos, ...mi.genericos]) };
    const limitesAntes = this.limites;
    this.limites = new Map(limitesAntes);
    for (const [g, ts] of Object.entries({ ...(mi.dono?.decl?.restricoes ?? {}), ...(mi.decl?.restricoes ?? {}) })) {
      this.limites.set(g, ts.map(t => this.resolverTipo(t, ctx)));
    }
    try {
      this.corpoDeMetodo0(mi, corpo, ctx, iniNome);
    } finally {
      this.limites = limitesAntes;
    }
  }

  corpoDeMetodo0(mi: MetodoInfo, corpo: Bloco | Expr, ctx: Contexto, iniNome: number): void {
    const ret = mi.ret;
    const desembrulhado = mi.async ? this.retornoDeAsync(ret) : ret;
    const f: Funcao = { ret: desembrulhado, sig: this.sigCompleta(mi), async: mi.async, temAwait: false, lambda: false, topo: false };
    const anterior = this.escopo;
    this.escopo = new Escopo(mi.local ? anterior : undefined, true);
    for (const p of mi.params) this.declararParametro(p, iniNome);
    this.morto = false;
    this.avisouMorto = false;
    this.corpoDeFuncao(corpo, { ...ctx, funcao: f }, iniNome, mi.nome.length);
    if (mi.async && !f.temAwait) this.aviso(iniNome, iniNome + mi.nome.length, 'CS1998', AVISO.CS1998());
    this.avisosDeEscopo(this.escopo);
    this.escopo = anterior;
  }

  /** `async Task<int>` devolve `int` no `return`; `async Task` devolve nada. */
  retornoDeAsync(t: Tipo): Tipo {
    if (t.k === 'nom' && t.nome === 'Task') return t.args[0] ?? VOID;
    return t;
  }

  corpoDeFuncao(corpo: Bloco | Expr, ctx: Contexto, iniNome: number, tamNome = 0): void {
    const f = ctx.funcao!;
    if (corpo.k === 'bloco') {
      this.lista(corpo.corpo, ctx, true);
      if (!this.morto && !ehVoid(f.ret) && f.ret.k !== 'dyn' && !f.lambda) {
        this.erro(iniNome, iniNome + tamNome, 'CS0161', MSG.CS0161(f.sig));
      }
      return;
    }
    /* `=> expressão`: o corpo de expressão é o `return` dela. */
    if (ehVoid(f.ret)) {
      this.expr(corpo, ctx);
      return;
    }
    this.valorPara(corpo, f.ret, ctx, 'retorno');
  }

  declararParametro(p: ParamInfo, ini: number): void {
    this.escopo.vars.set(p.nome, {
      tipo: p.tipo, atribuida: p.modo !== 'out', usada: true, recebeu: true, valorConstante: false, ini, fim: ini,
      arquivo: this.arquivoAtual, local: false, constante: false, talvezNulo: false, parametro: true,
    });
  }

  /* ── Estado do fluxo: atribuição e nulo ── */

  vivas(): Variavel[] {
    const r: Variavel[] = [];
    let e: Escopo | undefined = this.escopo;
    while (e) {
      for (const v of e.vars.values()) r.push(v);
      e = e.pai;
    }
    return r;
  }

  foto(): Map<Variavel, [boolean, boolean]> {
    return new Map(this.vivas().map(v => [v, [v.atribuida, v.talvezNulo]]));
  }

  restaurar(f: Map<Variavel, [boolean, boolean]>): void {
    for (const [v, [a, n]] of f) { v.atribuida = a; v.talvezNulo = n; }
  }

  /** Junta dois caminhos: atribuída se nos dois; talvez nula se em algum. Caminho morto não conta. */
  juntar(a: Map<Variavel, [boolean, boolean]> | null, b: Map<Variavel, [boolean, boolean]> | null): Map<Variavel, [boolean, boolean]> | null {
    if (!a) return b;
    if (!b) return a;
    const r = new Map<Variavel, [boolean, boolean]>();
    for (const [v, [aa, an]] of a) {
      const o = b.get(v);
      r.set(v, o ? [aa && o[0], an || o[1]] : [aa, an]);
    }
    return r;
  }

  /* ── Instruções ── */

  /** Pré-declara os locais e as funções do bloco: usar antes da declaração é CS0841, chamar a função antes é permitido. */
  preDeclarar(corpo: Instr[], ctx: Contexto): void {
    for (const i of corpo) {
      if (i.k === 'var') {
        for (const d of i.decl) {
          if (!this.escopo.vars.has(d.nome)) {
            this.escopo.vars.set(d.nome, {
              tipo: DYN, atribuida: false, usada: false, recebeu: false, valorConstante: false, ini: d.ini, fim: d.ini + d.nome.length,
              arquivo: this.arquivoAtual, local: true, constante: i.const, antesDaDeclaracao: true, talvezNulo: false,
            });
          }
        }
      } else if (i.k === 'desconstroi') {
        for (const n of i.nomes) {
          if (!this.escopo.vars.has(n.nome)) {
            this.escopo.vars.set(n.nome, {
              tipo: DYN, atribuida: false, usada: false, recebeu: false, valorConstante: false, ini: n.ini, fim: n.ini + n.nome.length,
              arquivo: this.arquivoAtual, local: true, constante: false, antesDaDeclaracao: true, talvezNulo: false,
            });
          }
        }
      } else if (i.k === 'funcao') {
        const f = i.f;
        const gctx = { ...ctx, genericos: new Set([...ctx.genericos, ...f.genericos]) };
        const mi: MetodoInfo = {
          nome: f.nome, params: f.params.map(p => this.param(p, gctx)), ret: this.resolverTipo(f.ret, gctx, true),
          estatico: f.mods.includes('static'), genericos: f.genericos, acesso: 'private', abstrato: false, virtual: false,
          override: false, async: f.mods.includes('async'), extensao: false, construtor: false, local: true, decl: f,
          arquivo: this.arquivoAtual,
        };
        this.funcoesLocais.set(f, mi);
        if (this.escopo.vars.has(f.nome)) {
          this.erro(f.iniNome, f.iniNome + f.nome.length, 'CS0128', MSG.CS0128(f.nome));
          continue;
        }
        this.escopo.vars.set(f.nome, {
          tipo: DYN, atribuida: true, usada: false, recebeu: true, valorConstante: false, ini: f.iniNome, fim: f.iniNome + f.nome.length,
          arquivo: this.arquivoAtual, local: true, constante: true, talvezNulo: false, funcao: mi,
        });
      }
    }
  }

  lista(corpo: Instr[], ctx: Contexto, jaTemEscopo = false): void {
    if (!jaTemEscopo) this.escopo = new Escopo(this.escopo);
    this.preDeclarar(corpo, ctx);
    let avisou = false;
    for (const i of corpo) {
      if (this.morto && !avisou && i.k !== 'funcao' && i.k !== 'vazia') {
        this.aviso(i.ini, i.fim, 'CS0162', AVISO.CS0162());
        avisou = true;
      }
      this.instrucao(i, ctx);
    }
    if (!jaTemEscopo) {
      this.avisosDeEscopo(this.escopo);
      this.escopo = this.escopo.pai!;
    }
  }

  avisosDeEscopo(e: Escopo): void {
    for (const [nome, v] of e.vars) {
      if (!v.local || v.arquivo !== this.arquivoAtual) continue;
      if (v.funcao) {
        if (!v.funcao.usado) this.aviso(v.ini, v.fim, 'CS8321', AVISO.CS8321(nome));
        continue;
      }
      if (v.usada || v.antesDaDeclaracao) continue;
      if (!v.recebeu) this.aviso(v.ini, v.fim, 'CS0168', AVISO.CS0168(nome));
      else if (v.valorConstante) this.aviso(v.ini, v.fim, 'CS0219', AVISO.CS0219(nome));
    }
  }

  instrucao(i: Instr, ctx: Contexto): void {
    switch (i.k) {
      case 'bloco': this.lista(i.corpo, ctx); return;
      case 'vazia': return;
      case 'var': this.declaracao(i, ctx); return;
      case 'desconstroi': {
        const t = this.expr(i.e, ctx);
        const tipos = this.partesDe(t, i.nomes.length, i.e);
        i.nomes.forEach((n, k) => {
          if (!this.checarNomeLivre(n.nome, n.ini)) return;
          const v = this.escopo.vars.get(n.nome);
          const nova: Variavel = {
            tipo: tipos[k] ?? DYN, atribuida: true, usada: v?.usada ?? false, recebeu: true, valorConstante: false, ini: n.ini,
            fim: n.ini + n.nome.length, arquivo: this.arquivoAtual, local: true, constante: false, talvezNulo: false,
          };
          if (v && v.antesDaDeclaracao) Object.assign(v, nova, { antesDaDeclaracao: false });
          else this.escopo.vars.set(n.nome, nova);
        });
        return;
      }
      case 'expr': this.expr(i.e, ctx); return;
      case 'funcao': {
        const mi = this.funcoesLocais.get(i.f);
        if (mi && i.f.corpo) {
          const salvo = { morto: this.morto, avisou: this.avisouMorto };
          this.corpoDeMetodo(mi, i.f.corpo, { ...ctx, estatico: ctx.estatico || mi.estatico }, i.f.iniNome);
          this.morto = salvo.morto;
          this.avisouMorto = salvo.avisou;
        }
        return;
      }
      case 'if': {
        const n = this.condicao(i.c, ctx);
        const antes = this.foto();
        this.aplicarNulos(n.seVerdade);
        this.instrucao(i.entao, ctx);
        const fimEntao = this.morto ? null : this.foto();
        const mortoEntao = this.morto;
        this.restaurar(antes);
        this.morto = false;
        this.aplicarNulos(n.seFalso);
        if (i.senao) this.instrucao(i.senao, ctx);
        const fimSenao = this.morto ? null : this.foto();
        const mortoSenao = this.morto;
        const junto = this.juntar(fimEntao, fimSenao);
        if (junto) this.restaurar(junto);
        this.morto = mortoEntao && mortoSenao;
        return;
      }
      case 'while': {
        const constante = this.constanteBool(i.c);
        const n = this.condicao(i.c, ctx);
        const antes = this.foto();
        this.aplicarNulos(n.seVerdade);
        const q = this.lacos;
        this.lacos = { quebrou: false };
        this.instrucao(i.corpo, ctx);
        const quebrou = this.lacos.quebrou;
        this.lacos = q;
        this.restaurar(antes);
        this.aplicarNulos(n.seFalso);
        this.morto = constante === true && !quebrou;
        return;
      }
      case 'do': {
        const q = this.lacos;
        this.lacos = { quebrou: false };
        this.instrucao(i.corpo, ctx);
        const quebrou = this.lacos.quebrou;
        this.lacos = q;
        const mortoCorpo = this.morto;
        this.morto = false;
        this.condicao(i.c, ctx);
        this.morto = (mortoCorpo && !quebrou) || (this.constanteBool(i.c) === true && !quebrou);
        return;
      }
      case 'for': {
        this.escopo = new Escopo(this.escopo);
        for (const x of i.init) this.instrucao(x, ctx);
        const n = i.c ? this.condicao(i.c, ctx) : { seVerdade: new Map(), seFalso: new Map() };
        const antes = this.foto();
        this.aplicarNulos(n.seVerdade);
        const q = this.lacos;
        this.lacos = { quebrou: false };
        this.instrucao(i.corpo, ctx);
        this.morto = false;
        for (const p of i.passo) this.expr(p, ctx);
        const quebrou = this.lacos.quebrou;
        this.lacos = q;
        this.restaurar(antes);
        this.morto = !i.c && !quebrou;
        this.avisosDeEscopo(this.escopo);
        this.escopo = this.escopo.pai!;
        return;
      }
      case 'foreach': {
        const te = this.expr(i.e, ctx);
        this.desreferenciar(i.e, ctx);
        let el = elementoDe(te, this);
        if (!el) {
          this.erro(i.e.ini, i.e.fim, 'CS1579', `A instrução foreach não pode operar em variáveis do tipo "${descrever(te)}" porque "${descrever(te)}" não contém uma definição de instância pública para "GetEnumerator"`);
          el = DYN;
        }
        let tv = el;
        if (i.t) {
          tv = this.resolverTipo(i.t, ctx);
          const c = conversao(el, tv, this);
          if (c === 'nenhuma') this.erro(i.ini, i.fim, 'CS0030', MSG.CS0030(descrever(el), descrever(tv)));
          this.tiposDePadrao.set(i.t, tv);
        }
        this.escopo = new Escopo(this.escopo);
        const nomes = i.desconstroi ?? [{ nome: i.nome, ini: i.iniNome }];
        const tipos = i.desconstroi ? this.partesDe(tv, nomes.length, i.e) : [tv];
        nomes.forEach((n, k) => {
          this.checarNomeLivre(n.nome, n.ini);
          this.escopo.vars.set(n.nome, {
            tipo: tipos[k] ?? DYN, atribuida: true, usada: !!i.desconstroi, recebeu: true, valorConstante: false, ini: n.ini, fim: n.ini + n.nome.length,
            arquivo: this.arquivoAtual, local: true, constante: false, talvezNulo: false,
          });
        });
        const antes = this.foto();
        const q = this.lacos;
        this.lacos = { quebrou: false };
        this.instrucao(i.corpo, ctx);
        this.lacos = q;
        this.restaurar(antes);
        this.morto = false;
        /* A variável do foreach não ganha "nunca usada": o compilador também não reclama dela. */
        for (const n of nomes) this.escopo.vars.get(n.nome)!.usada = true;
        this.avisosDeEscopo(this.escopo);
        this.escopo = this.escopo.pai!;
        return;
      }
      case 'switch': {
        const te = this.expr(i.e, ctx);
        let quebrouAlgum = false;
        let temDefault = false;
        let caiFora = false;
        const antes = this.foto();
        let fim: Map<Variavel, [boolean, boolean]> | null = null;
        i.secoes.forEach((s, idx) => {
          this.restaurar(antes);
          this.escopo = new Escopo(this.escopo);
          for (const r of s.rotulos) {
            if (r === 'default') { temDefault = true; continue; }
            this.padrao(r.p, te, ctx);
            if (r.quando) this.condicao(r.quando, ctx);
          }
          this.morto = false;
          const q = this.lacos;
          this.lacos = { quebrou: false, switch: true };
          this.lista(s.corpo, ctx, true);
          if (this.lacos.quebrou) quebrouAlgum = true;
          this.lacos = q;
          if (!this.morto) {
            const fonte = ctx.arquivo.fonte;
            const fimRotulo = fonte.indexOf(':', s.ini);
            const rotulo = fonte.slice(s.ini, fimRotulo + 1);
            const ultimo = idx === i.secoes.length - 1;
            if (!ultimo) this.erro(s.ini, fimRotulo + 1, 'CS0163', MSG.CS0163(rotulo));
            else this.erro(s.ini, fimRotulo + 1, 'CS8070', `O controle não pode passar do rótulo de caso final ("${rotulo}") para fora`);
            caiFora = true;
          }
          if (this.lacos?.quebrou === undefined) void 0;
          const f = this.foto();
          fim = this.juntar(fim, quebrouAlgum || !this.morto ? f : null);
          this.avisosDeEscopo(this.escopo);
          this.escopo = this.escopo.pai!;
        });
        this.restaurar(this.juntar(fim, temDefault ? null : antes) ?? antes);
        this.morto = temDefault && !quebrouAlgum && !caiFora;
        return;
      }
      case 'break':
        if (this.lacos) this.lacos.quebrou = true;
        this.morto = true;
        return;
      case 'continue': this.morto = true; return;
      case 'return': {
        const f = ctx.funcao;
        if (f) {
          if (f.inferir) {
            f.inferir.tipos.push(i.e ? this.expr(i.e, ctx) : VOID);
          } else if (i.e) {
            if (f.topo) this.expr(i.e, ctx);
            else if (ehVoid(f.ret)) {
              this.expr(i.e, ctx);
              this.erro(i.ini, i.ini + 6, 'CS0127', MSG.CS0127(f.sig));
            } else this.valorPara(i.e, f.ret, ctx, 'retorno');
          } else if (!ehVoid(f.ret) && f.ret.k !== 'dyn' && !f.topo) {
            this.erro(i.ini, i.ini + 6, 'CS0126', MSG.CS0126(descrever(f.ret)));
          }
        } else if (i.e) this.expr(i.e, ctx);
        this.morto = true;
        return;
      }
      case 'throw': {
        if (i.e) this.lancavel(i.e, ctx);
        this.morto = true;
        return;
      }
      case 'try': {
        const antes = this.foto();
        this.instrucao(i.corpo, ctx);
        const mortoTry = this.morto;
        let fim = mortoTry ? null : this.foto();
        let todosMortos = mortoTry;
        const vistos: Tipo[] = [];
        for (const c of i.catches) {
          this.restaurar(antes);
          this.morto = false;
          this.escopo = new Escopo(this.escopo);
          let tc: Tipo = EXCEPTION;
          if (c.t) {
            tc = this.resolverTipo(c.t, ctx);
            this.tiposDePadrao.set(c.t, tc);
            if (tc.k !== 'dyn' && !cabe(tc, EXCEPTION, this)) {
              this.erro(c.t.ini, c.t.fim, 'CS0155', 'O tipo capturado ou lançado deve ser derivado de System.Exception');
            }
            const anterior = vistos.find(v => cabe(tc, v, this));
            if (anterior) this.erro(c.t.ini, c.t.fim, 'CS0160', MSG.CS0160(descrever(anterior)));
            vistos.push(tc);
          } else vistos.push(EXCEPTION);
          if (c.nome) {
            this.escopo.vars.set(c.nome, {
              tipo: tc, atribuida: true, usada: false, recebeu: true, valorConstante: false, ini: c.ini, fim: c.ini,
              arquivo: this.arquivoAtual, local: false, constante: false, talvezNulo: false,
            });
          }
          if (c.quando) this.condicao(c.quando, ctx);
          this.lista(c.corpo.corpo, ctx, true);
          this.escopo = this.escopo.pai!;
          if (!this.morto) fim = this.juntar(fim, this.foto());
          todosMortos = todosMortos && this.morto;
        }
        if (fim) this.restaurar(fim);
        this.morto = todosMortos;
        if (i.finally) {
          const m = this.morto;
          this.morto = false;
          this.instrucao(i.finally, ctx);
          this.morto = this.morto || m;
        }
        return;
      }
      case 'using': {
        this.escopo = new Escopo(this.escopo);
        this.instrucao(i.recurso, ctx);
        this.instrucao(i.corpo, ctx);
        this.escopo = this.escopo.pai!;
        return;
      }
    }
  }

  lacos: { quebrou: boolean; switch?: boolean } | null = null;

  /** As partes de quem se desconstrói: a tupla pelos itens, o `KeyValuePair` pela chave e pelo valor. */
  partesDe(t: Tipo, quantas: number, e: Expr): Tipo[] {
    const s = semAnul(t);
    if (s.k === 'tupla') {
      if (s.itens.length !== quantas) this.erro(e.ini, e.fim, 'CS8132', `Não é possível desconstruir uma tupla de '${s.itens.length}' elementos em '${quantas}' variáveis.`);
      return s.itens;
    }
    if (s.k === 'nom' && s.nome === 'KeyValuePair') return s.args;
    if (s.k === 'dyn') return Array(quantas).fill(DYN);
    this.erro(e.ini, e.fim, 'CS1061', MSG.CS1061(descrever(t), 'Deconstruct'));
    return Array(quantas).fill(DYN);
  }

  constanteBool(e: Expr): boolean | null {
    if (e.k === 'bool') return e.v;
    if (e.k === 'paren') return this.constanteBool(e.e);
    return null;
  }

  checarNomeLivre(nome: string, ini: number): boolean {
    const aqui = this.escopo.vars.get(nome);
    if (aqui && !(aqui.antesDaDeclaracao && aqui.ini === ini)) {
      this.erro(ini, ini + nome.length, 'CS0128', MSG.CS0128(nome));
      return false;
    }
    const fora = this.escopo.pai?.acharNoMetodo(nome);
    if (fora && !this.escopo.limite) {
      this.erro(ini, ini + nome.length, 'CS0136', MSG.CS0136(nome));
      return false;
    }
    return true;
  }

  declaracao(i: Instr & { k: 'var' }, ctx: Contexto): void {
    const declarado = i.t ? this.resolverTipo(i.t, ctx) : null;
    for (const d of i.decl) {
      let tipo: Tipo;
      let talvezNulo = false;
      let constante = false;
      if (!declarado) {
        if (!d.e) {
          this.erro(d.ini, d.ini + d.nome.length, 'CS0818', MSG.CS0818());
          tipo = DYN;
        } else if (d.e.k === 'null') {
          this.erro(d.ini, d.ini + d.nome.length, 'CS0815', MSG.CS0815('<nulo>'));
          tipo = DYN;
        } else if (d.e.k === 'lambda') {
          tipo = this.expr(d.e, ctx);
          if (tipo.k === 'lambda') {
            this.erro(d.ini, d.ini + d.nome.length, 'CS8917', 'O tipo delegado não pôde ser inferido.');
            tipo = DYN;
          }
        } else {
          tipo = this.expr(d.e, ctx);
          if (ehVoid(tipo)) {
            this.erro(d.ini, d.ini + d.nome.length, 'CS0815', MSG.CS0815('void'));
            tipo = DYN;
          }
          /* `var` de referência é sempre anotado como anulável; o estado vem do valor. */
          talvezNulo = this.talvezNulo(d.e, tipo);
          if (tipo.k === 'nulo') tipo = DYN;
          constante = this.ehConstante(d.e);
        }
      } else {
        tipo = declarado;
        if (d.e) {
          const antes = this.problemas.length;
          this.valorPara(d.e, tipo, ctx, 'local');
          /* O estado é o do valor, e não o da declaração: depois do CS8600 o
             local continua talvez nulo, e usá-lo dá CS8602. */
          talvezNulo = !ehDeValor(semAnul(tipo), this) && this.talvezNulo(d.e, this.tipoDe.get(d.e) ?? DYN);
          /* Valor com erro não ganha "atribuída, mas nunca usada". */
          constante = this.ehConstante(d.e) && this.problemas.length === antes;
        }
      }
      /* Mesmo com o CS0136 o local fica declarado: usá-lo depois não é CS0841. */
      const livre = this.checarNomeLivre(d.nome, d.ini);
      const v = this.escopo.vars.get(d.nome);
      if (!livre && !(v && v.antesDaDeclaracao)) continue;
      const nova: Variavel = {
        tipo, atribuida: !!d.e, usada: v?.usada ?? false, recebeu: !!d.e, valorConstante: constante || !d.e,
        ini: d.ini, fim: d.ini + d.nome.length, arquivo: this.arquivoAtual, local: true, constante: i.const, talvezNulo,
      };
      if (d.e && !constante && !this.ehConstante(d.e)) nova.valorConstante = false;
      else if (d.e && !constante) nova.valorConstante = false;
      if (v && v.antesDaDeclaracao) Object.assign(v, nova, { antesDaDeclaracao: false });
      else this.escopo.vars.set(d.nome, nova);
    }
  }

  ehConstante(e: Expr): boolean {
    switch (e.k) {
      case 'num': case 'texto': case 'char': case 'bool': case 'null': case 'default': return true;
      case 'unario': return this.ehConstante(e.e);
      case 'paren': return this.ehConstante(e.e);
      case 'binario': return this.ehConstante(e.a) && this.ehConstante(e.b);
      default: return false;
    }
  }

  /** O tipo aceita nulo: `string?`, `int?`, o genérico solto. */
  anotadoNulo(t: Tipo): boolean {
    return t.k === 'anul' || t.k === 'dyn' || t.k === 'var' || (t.k === 'nom' && t.nome === 'object' && false);
  }

  /* ── Nulo ── */

  talvezNulo(e: Expr, t: Tipo): boolean {
    if (e.k === 'null') return true;
    if (e.k === 'paren') return this.talvezNulo(e.e, t);
    if (e.k === 'posfixo' && e.op === '!') return false;
    if (e.k === 'nome') {
      const ref = this.referencias.get(e);
      if (ref && ref.k === 'local') return this.escopo.achar(ref.nome)?.talvezNulo ?? false;
    }
    if (e.k === 'binario' && e.op === '??') return this.talvezNulo(e.b, this.tipoDe.get(e.b) ?? DYN);
    if (e.k === 'cond') return this.talvezNulo(e.a, this.tipoDe.get(e.a) ?? DYN) || this.talvezNulo(e.b, this.tipoDe.get(e.b) ?? DYN);
    if (e.k === 'novo' || e.k === 'texto' || e.k === 'interp' || e.k === 'novoVetor' || e.k === 'colecao') return false;
    return t.k === 'nulo' || (t.k === 'anul' && !ehDeValor(t.t, this));
  }

  /** Usar `x.Algo` com `x` talvez nulo: CS8602. Depois disso, o compilador o considera conferido. */
  desreferenciar(e: Expr, ctx: Contexto): void {
    void ctx;
    const t = this.tipoDe.get(e) ?? DYN;
    if (!this.talvezNulo(e, t)) return;
    if (this.silencio) return;
    this.aviso(e.ini, e.fim, 'CS8602', AVISO.CS8602());
    /* Depois do aviso, o compilador considera o local conferido. Na tentativa
       silenciosa de uma sobrecarga isso não pode acontecer, senão a passada
       de verdade já o encontra conferido e o aviso nunca sai. */
    const v = this.localDe(e);
    if (v) v.talvezNulo = false;
  }

  localDe(e: Expr): Variavel | undefined {
    if (e.k === 'paren') return this.localDe(e.e);
    if (e.k !== 'nome') return undefined;
    const ref = this.referencias.get(e);
    return ref && ref.k === 'local' ? this.escopo.achar(ref.nome) : undefined;
  }

  aplicarNulos(m: Map<Variavel, boolean>): void {
    for (const [v, n] of m) v.talvezNulo = n;
  }

  /**
   * A condição de um `if`, de um `while` ou de um `&&`: tem de ser `bool`, e
   * diz o que se sabe de nulo em cada lado — `if (nome != null)` deixa `nome`
   * conferido dentro do `if`.
   */
  condicao(e: Expr, ctx: Contexto): { seVerdade: Map<Variavel, boolean>; seFalso: Map<Variavel, boolean> } {
    const vazio = () => ({ seVerdade: new Map<Variavel, boolean>(), seFalso: new Map<Variavel, boolean>() });
    if (e.k === 'paren') return this.condicao(e.e, ctx);
    if (e.k === 'unario' && e.op === '!') {
      const r = this.condicao(e.e, ctx);
      this.tipoDe.set(e, BOOL);
      return { seVerdade: r.seFalso, seFalso: r.seVerdade };
    }
    if (e.k === 'binario' && (e.op === '&&' || e.op === '||')) {
      const a = this.condicao(e.a, ctx);
      const antes = this.foto();
      this.aplicarNulos(e.op === '&&' ? a.seVerdade : a.seFalso);
      const b = this.condicao(e.b, ctx);
      this.restaurar(antes);
      this.tipoDe.set(e, BOOL);
      this.operacoes.set(e, BOOL);
      if (e.op === '&&') return { seVerdade: new Map([...a.seVerdade, ...b.seVerdade]), seFalso: new Map() };
      return { seVerdade: new Map(), seFalso: new Map([...a.seFalso, ...b.seFalso]) };
    }
    const t = this.expr(e, ctx);
    const r = vazio();
    if (t.k !== 'dyn' && !cabe(t, BOOL, this)) {
      this.erro(e.ini, e.fim, 'CS0029', MSG.CS0029(descrever(t), 'bool'));
      return r;
    }
    /* `x != null`, `x == null`, `null != x`. */
    if (e.k === 'binario' && (e.op === '==' || e.op === '!=')) {
      const lado = e.b.k === 'null' ? e.a : e.a.k === 'null' ? e.b : null;
      const v = lado ? this.localDe(lado) : undefined;
      if (v) {
        if (e.op === '!=') { r.seVerdade.set(v, false); r.seFalso.set(v, true); }
        else { r.seVerdade.set(v, true); r.seFalso.set(v, false); }
      }
    }
    if (e.k === 'is') {
      const v = this.localDe(e.e);
      if (v) {
        if (e.p.k === 'constante' && e.p.e.k === 'null') { r.seVerdade.set(v, true); r.seFalso.set(v, false); }
        else if (e.p.k === 'nao' && e.p.p.k === 'constante' && e.p.p.e.k === 'null') { r.seVerdade.set(v, false); r.seFalso.set(v, true); }
        else if (e.p.k === 'tipo' || e.p.k === 'propriedades') r.seVerdade.set(v, false);
      }
    }
    /* `string.IsNullOrEmpty(x)`: falso quer dizer que `x` não é nulo. */
    if (e.k === 'chamada' && e.alvo.k === 'membro' && (e.alvo.nome === 'IsNullOrEmpty' || e.alvo.nome === 'IsNullOrWhiteSpace') && e.args[0]) {
      const v = this.localDe(e.args[0].e);
      if (v) r.seFalso.set(v, false);
    }
    return r;
  }

  /* ── Conversão para um destino ── */

  /**
   * Põe `e` onde se pede `para`: a atribuição, o argumento, o `return`. Aqui
   * nascem o CS0029 (não cabe), o CS0266 (cabe com molde), o CS0664 (o literal
   * `10.5` num `decimal`) e os avisos de nulo.
   */
  valorPara(e: Expr, para: Tipo, ctx: Contexto, onde: 'local' | 'membro' | 'retorno' | 'argumento' | 'atribuicao' | 'item'): Tipo {
    const t = this.expr(e, ctx, para);
    this.converter(e, t, para, onde);
    return t;
  }

  converter(e: Expr, t: Tipo, para: Tipo, onde: string, argumento?: { i: number }): boolean {
    if (t.k === 'dyn' || para.k === 'dyn') return true;
    /* O literal real sem sufixo não vira `decimal` nem `float`. */
    const lit = e.k === 'num' ? e : e.k === 'unario' && e.op === '-' && e.e.k === 'num' ? e.e : null;
    if (lit && lit.tipo === 'double' && para.k === 'nom' && (para.nome === 'decimal' || para.nome === 'float')) {
      if (!argumento) {
        this.erro(e.ini, e.fim, 'CS0664', MSG.CS0664(para.nome, para.nome === 'decimal' ? 'M' : 'F'));
        return false;
      }
    }
    /* A constante inteira cabe em `byte`, `short`, `long`… se couber o valor. */
    if (lit && lit.tipo === 'int' && para.k === 'nom' && ['byte', 'sbyte', 'short', 'ushort', 'uint', 'ulong'].includes(para.nome)) {
      this.conversoes.set(e, para);
      return true;
    }
    const c = conversao(t, para, this);
    if (c === 'identidade' || c === 'implicita') {
      const sp = semAnul(para);
      const st = semAnul(t);
      if (sp.k === 'nom' && st.k === 'nom' && sp.nome !== st.nome && (ehNumerico(sp) || sp.nome === 'char') && (ehNumerico(st) || st.nome === 'char')) {
        this.conversoes.set(e, sp);
      } else if (!this.silencio) {
        /* Uma sobrecarga tentada em silêncio pode ter deixado aqui a conversão dela
           (`int` para `decimal`, no `Max` de `decimal`): a escolhida é quem decide. */
        this.conversoes.delete(e);
      }
      this.nulos(e, t, para, onde);
      return true;
    }
    if (argumento) return false;
    if (c === 'explicita') this.erro(e.ini, e.fim, 'CS0266', MSG.CS0266(descrever(t), descrever(para)));
    else if (onde === 'excecao') this.erro(e.ini, e.fim, 'CS0029', MSG.CS0029_EXC(descrever(t)));
    else this.erro(e.ini, e.fim, 'CS0029', MSG.CS0029(descreverNoErro(t, this), descrever(para)));
    return false;
  }

  nulos(e: Expr, t: Tipo, para: Tipo, onde: string): void {
    if (this.anotadoNulo(para) || ehDeValor(semAnul(para), this) || para.k === 'var') return;
    if (!this.talvezNulo(e, t)) return;
    if (onde === 'retorno') this.aviso(e.ini, e.fim, 'CS8603', AVISO.CS8603());
    else if (e.k === 'null' && (onde === 'membro' || onde === 'atribuicaoMembro')) this.aviso(e.ini, e.fim, 'CS8625', AVISO.CS8625());
    else if (onde !== 'argumento') this.aviso(e.ini, e.fim, 'CS8600', AVISO.CS8600());
  }

  lancavel(e: Expr, ctx: Contexto): void {
    const t = this.expr(e, ctx);
    this.converter(e, t, EXCEPTION, 'excecao');
  }

  /* ── Busca de membros ── */

  infoDe(t: Tipo): InfoDeTipo | undefined {
    if (t.k === 'nom') return this.tipos.get(t.nome);
    return undefined;
  }

  /** Os níveis de um tipo, do mais derivado ao `object`, com os genéricos de cada um trocados. */
  niveis(t: Tipo): { info: InfoDeTipo; mapa: Map<string, Tipo> }[] {
    const r: { info: InfoDeTipo; mapa: Map<string, Tipo> }[] = [];
    let base = semAnul(t);
    if (base.k === 'var') {
      const r: { info: InfoDeTipo; mapa: Map<string, Tipo> }[] = [];
      for (const l of this.limites.get(base.nome) ?? []) r.push(...this.niveis(l));
      const o = this.tipos.get('object');
      if (o && !r.some(x => x.info === o)) r.push({ info: o, mapa: new Map() });
      return r;
    }
    if (base.k === 'vetor') base = nom('Array');
    if (base.k === 'tupla' || base.k === 'anonimo') base = OBJECT;
    for (const anc of ancestrais(base, this)) {
      if (anc.k !== 'nom') continue;
      const info = this.tipos.get(anc.nome);
      if (!info) continue;
      r.push({ info, mapa: new Map(info.genericos.map((g, i) => [g, anc.args[i] ?? DYN] as [string, Tipo])) });
    }
    if (!r.some(x => x.info.nome === 'object')) {
      const o = this.tipos.get('object');
      if (o) r.push({ info: o, mapa: new Map() });
    }
    return r;
  }

  acharMembro(t: Tipo, nome: string): { m: MembroInfo; tipo: Tipo } | undefined {
    if (t.k === 'anul' && ehDeValor(t.t, this)) {
      const nb = this.tipos.get('Nullable');
      const m = nb?.membros.get(nome);
      if (m) return { m, tipo: substituir(m.tipo, new Map([['T', t.t]])) };
    }
    if (semAnul(t).k === 'vetor' && nome === 'Length') {
      const fake = this.tipos.get('string')!.membros.get('Length')!;
      return { m: { ...fake, nome: 'Length' }, tipo: INT };
    }
    if (semAnul(t).k === 'anonimo') {
      const c = (semAnul(t) as Tipo & { k: 'anonimo' }).campos.find(x => x.nome === nome);
      if (c) return { m: this.membroAnonimo(nome, c.t), tipo: c.t };
    }
    if (semAnul(t).k === 'tupla') {
      const tt = semAnul(t) as Tipo & { k: 'tupla' };
      const i = tt.nomes.indexOf(nome);
      const m = /^Item(\d+)$/.exec(nome);
      const idx = i >= 0 ? i : m ? Number(m[1]) - 1 : -1;
      if (idx >= 0 && idx < tt.itens.length) return { m: this.membroAnonimo(nome, tt.itens[idx]), tipo: tt.itens[idx] };
    }
    for (const { info, mapa } of this.niveis(t)) {
      const m = info.membros.get(nome);
      if (m) return { m, tipo: substituir(m.tipo, mapa) };
    }
    return undefined;
  }

  membroAnonimo(nome: string, t: Tipo): MembroInfo {
    const dono = this.tipos.get('object')!;
    return {
      nome, tipo: t, estatico: false, acesso: 'public', campo: false, constante: false, somenteLeitura: true, temGet: true,
      temSet: false, init: false, acessoDoSet: 'public', calculada: false, abstrato: false, virtual: false, override: false,
      temValor: true, required: false, dono, arquivo: '', ini: 0,
    };
  }

  acharMetodos(t: Tipo, nome: string): { m: MetodoInfo; mapa: Map<string, Tipo> }[] {
    const r: { m: MetodoInfo; mapa: Map<string, Tipo> }[] = [];
    for (const { info, mapa } of this.niveis(t)) {
      for (const m of info.metodos.get(nome) ?? []) {
        if (m.estatico) continue;
        /* O mais derivado esconde o da base com os mesmos parâmetros. */
        if (r.some(x => this.mesmosParametros(x.m, m))) continue;
        r.push({ m, mapa });
      }
    }
    if (t.k === 'anul' && ehDeValor(t.t, this)) {
      for (const m of this.tipos.get('Nullable')?.metodos.get(nome) ?? []) r.push({ m, mapa: new Map([['T', t.t]]) });
    }
    return r;
  }

  acharExtensoes(t: Tipo, nome: string, ctx: Contexto): MetodoInfo[] {
    return (this.extensoes.get(nome) ?? []).filter(m => {
      if (m.dono && !this.visivel(m.dono, ctx)) return false;
      const p = m.params[0].tipo;
      const mapa = new Map<string, Tipo>();
      unificar(p, t, mapa, this);
      return cabe(semAnul(t), substituir(p, mapa), this) || conversao(semAnul(t), substituir(p, mapa), this) === 'implicita';
    });
  }

  /**
   * O projeto de um arquivo é a pasta de cima: `Clube/Conta.cs` e
   * `Clube.Testes/ContaTestes.cs` são dois assemblies, e o que não é
   * `public` num não se vê no outro. O arquivo solto na raiz é um projeto só.
   */
  projetoDe(arquivo: string): string {
    const i = arquivo.indexOf('/');
    return i > 0 ? arquivo.slice(0, i) : '';
  }

  /** O tipo se vê de outro projeto: ele e cada tipo que o contém são `public`. */
  publicoParaFora(info: InfoDeTipo): boolean {
    if (info.biblioteca) return true;
    if (!info.decl?.mods.includes('public')) return false;
    const p = info.nomeCompleto.lastIndexOf('+');
    if (p < 0) return true;
    const mae = [...this.tipos.values()].find(x => x.nomeCompleto === info.nomeCompleto.slice(0, p));
    return !mae || this.publicoParaFora(mae);
  }

  /** O tipo é de outro projeto e não é público para fora dele: `internal`, que é o padrão de quem não escreve nada. */
  escondidoDeOutroProjeto(info: InfoDeTipo, ctx: Contexto): boolean {
    if (info.biblioteca || ctx.arquivo.biblioteca) return false;
    if (this.projetoDe(info.arquivo) === this.projetoDe(ctx.arquivo.nome)) return false;
    return !this.publicoParaFora(info);
  }

  acessivel(dono: InfoDeTipo | undefined, acesso: Acesso, ctx: Contexto): boolean {
    if (dono && !dono.biblioteca && !ctx.arquivo.biblioteca && this.projetoDe(dono.arquivo) !== this.projetoDe(ctx.arquivo.nome)) {
      if (acesso === 'internal' || this.escondidoDeOutroProjeto(dono, ctx)) return false;
    }
    if (!dono || acesso === 'public' || acesso === 'internal') return true;
    if (!ctx.tipo) return false;
    if (acesso === 'private') {
      let t: InfoDeTipo | undefined = ctx.tipo;
      while (t) {
        if (t === dono) return true;
        const nc: string = t.nomeCompleto;
        const p = nc.lastIndexOf('+');
        t = p > 0 ? [...this.tipos.values()].find(x => x.nomeCompleto === nc.slice(0, p)) : undefined;
      }
      return false;
    }
    /* protected: a própria classe e as que derivam dela. */
    return !!comoBase(nom(ctx.tipo.nome), dono.nome, this) || ctx.tipo === dono;
  }

  /* ── Expressões ── */

  expr(e: Expr, ctx: Contexto, alvo?: Tipo): Tipo {
    const t = this.expr0(e, ctx, alvo);
    this.tipoDe.set(e, t);
    return t;
  }

  /** Um nome que pode ser tipo ou namespace: `Console`, `System`, `List<int>`. */
  tipoNomeado(e: Expr, ctx: Contexto): Referencia | null {
    if (e.k === 'tipoPre') {
      const info = this.tipos.get(e.nome);
      return info ? { k: 'tipo', t: info } : null;
    }
    if (e.k === 'nome') {
      if (this.escopo.achar(e.nome)) return null;
      if (ctx.tipo && this.acharMembroNoContexto(e.nome, ctx)) return null;
      const info = this.acharTipo(e.nome, ctx);
      if (info) {
        const args = e.args ? e.args.map(x => this.resolverTipo(x, ctx)) : undefined;
        return { k: 'tipo', t: info, args };
      }
      if (this.ehNamespace(e.nome)) return { k: 'namespace' };
      return null;
    }
    if (e.k === 'membro' && !e.seguro) {
      const r = this.tipoNomeado(e.alvo, ctx);
      if (r && r.k === 'namespace') {
        const info = this.tipos.get(e.nome);
        if (info) return { k: 'tipo', t: info, args: e.args?.map(x => this.resolverTipo(x, ctx)) };
        return { k: 'namespace' };
      }
    }
    return null;
  }

  ehNamespace(nome: string): boolean {
    for (const t of this.tipos.values()) {
      if (t.namespace && (t.namespace === nome || t.namespace.startsWith(nome + '.'))) return true;
    }
    return false;
  }

  /** O membro (campo, propriedade ou método) que o nome solto alcança dentro da classe. */
  acharMembroNoContexto(nome: string, ctx: Contexto): { m?: MembroInfo; tipo?: Tipo; ms?: MetodoInfo[] } | null {
    if (!ctx.tipo) return null;
    const self = nom(ctx.tipo.nome, ctx.tipo.genericos.map(g => ({ k: 'var', nome: g }) as Tipo));
    const membro = this.acharMembro(self, nome);
    if (membro) return { m: membro.m, tipo: membro.tipo };
    const ms: MetodoInfo[] = [];
    for (const { info } of this.niveis(self)) for (const m of info.metodos.get(nome) ?? []) ms.push(m);
    /* O tipo de dentro e os de fora (classe aninhada) também. */
    return ms.length ? { ms } : null;
  }

  expr0(e: Expr, ctx: Contexto, alvo?: Tipo): Tipo {
    switch (e.k) {
      case 'num': {
        if (e.tipo === 'int') {
          const v = Number(e.v.startsWith('0x') || e.v.startsWith('0X') ? parseInt(e.v, 16) : e.v.startsWith('0b') ? parseInt(e.v.slice(2), 2) : e.v);
          if (v > 2147483647) return v > 4294967295 ? LONG : nom('uint');
          return INT;
        }
        return nom(e.tipo);
      }
      case 'texto': return STRING;
      case 'interp': {
        for (const p of e.partes) {
          if (typeof p === 'string') continue;
          const t = this.expr(p.e, ctx);
          if (ehVoid(t)) this.erro(p.e.ini, p.e.fim, 'CS0029', MSG.CS0029('void', 'object'));
          if (p.alinhamento) this.expr(p.alinhamento, ctx);
        }
        return STRING;
      }
      case 'char': return CHAR;
      case 'bool': return BOOL;
      case 'null': return NULO;
      case 'default': {
        if (e.t) return this.resolverTipo(e.t, ctx);
        return alvo ?? DYN;
      }
      case 'nameof': return STRING;
      case 'typeof': this.resolverTipo(e.t, ctx); return this.tipoDaBiblioteca('Type');
      case 'paren': return this.expr(e.e, ctx, alvo);
      case 'this': {
        if (!ctx.tipo || ctx.estatico) {
          this.erro(e.ini, e.fim, 'CS0026', 'A palavra-chave "this" não é válida em uma propriedade, um método ou um inicializador de campo estático');
          return DYN;
        }
        return nom(ctx.tipo.nome, ctx.tipo.genericos.map(g => ({ k: 'var', nome: g }) as Tipo));
      }
      case 'base': return ctx.tipo?.mae ?? DYN;
      case 'tipoPre': {
        this.erro(e.ini, e.fim, 'CS1525', `Termo de expressão inválido "${e.nome}"`);
        return DYN;
      }
      case 'nome': return this.nomeSolto(e, ctx, alvo, false);
      case 'membro': return this.acessoAMembro(e, ctx);
      case 'chamada': return this.chamada(e, ctx, alvo);
      case 'indice': return this.indice(e, ctx);
      case 'novo': return this.novo(e, ctx, alvo);
      case 'novoVetor': return this.novoVetor(e, ctx, alvo);
      case 'anonimo': {
        const campos = e.campos.map(c => ({ nome: c.nome, t: this.expr(c.e, ctx) }));
        return { k: 'anonimo', campos };
      }
      case 'colecao': {
        const el = alvo ? (semAnul(alvo).k === 'vetor' ? (semAnul(alvo) as Tipo & { k: 'vetor' }).t : elementoDe(alvo, this)) : undefined;
        if (!alvo || !el) {
          for (const x of e.itens) this.expr(x, ctx);
          if (!alvo) this.erro(e.ini, e.fim, 'CS9176', 'Não há nenhum tipo de destino para a expressão de coleção.');
          return alvo ?? DYN;
        }
        for (const x of e.itens) this.valorPara(x, el, ctx, 'item');
        const a = semAnul(alvo);
        if (a.k === 'nom' && ['IEnumerable', 'IReadOnlyList', 'IList', 'ICollection', 'IReadOnlyCollection'].includes(a.nome)) return lista(el);
        return a;
      }
      case 'lambda': return this.lambda(e, ctx, alvo);
      case 'unario': return this.unario(e, ctx);
      case 'posfixo': {
        const t = this.expr(e.e, ctx);
        if (e.op === '!') return semAnul(t).k !== 'anul' && t.k === 'anul' ? t : t.k === 'anul' && !ehDeValor(t.t, this) ? t.t : t;
        this.atribuivel(e.e, ctx, true);
        if (!ehNumerico(semAnul(t)) && semAnul(t).k !== 'dyn' && !(semAnul(t).k === 'nom' && (semAnul(t) as Tipo & { k: 'nom' }).nome === 'char')) {
          this.erro(e.ini, e.fim, 'CS0023', MSG.CS0023(e.op, descrever(t)));
        }
        this.operacoes.set(e, semAnul(t));
        return t;
      }
      case 'with': {
        /* A cópia muda só o que se escreve, e só o que se pode escrever: `init` vale aqui. */
        const t = this.expr(e.e, ctx);
        const s = semAnul(t);
        const info = s.k === 'nom' ? this.tipos.get(s.nome) : undefined;
        if (s.k !== 'dyn' && (!info || (info.tipo !== 'record' && info.tipo !== 'record struct' && info.tipo !== 'struct'))) {
          this.erro(e.e.ini, e.e.fim, 'CS8858', `O tipo de receptor "${descrever(t)}" não é um tipo de registro válido e não é um tipo de struct.`);
        }
        for (const c of e.init.campos) {
          const r = this.acharMembro(s, c.nome);
          if (!r) {
            if (s.k !== 'dyn') this.erro(c.ini, c.ini + c.nome.length, 'CS0117', MSG.CS0117(descrever(s), c.nome));
            this.expr(c.e, ctx);
            continue;
          }
          this.valorPara(c.e, r.tipo, ctx, 'membro');
        }
        return s;
      }
      case 'binario': return this.binario(e, ctx);
      case 'atrib': return this.atribuicao(e, ctx);
      case 'cond': {
        this.condicao(e.c, ctx);
        if (alvo && alvo.k !== 'dyn') {
          const ta = this.valorPara(e.a, alvo, ctx, 'local');
          const tb = this.valorPara(e.b, alvo, ctx, 'local');
          const c = comum(ta, tb, this);
          return c ?? alvo;
        }
        const ta = this.expr(e.a, ctx);
        const tb = this.expr(e.b, ctx);
        const c = comum(ta, tb, this);
        if (!c) {
          this.erro(e.ini, e.fim, 'CS0173', MSG.CS0173(descrever(ta), descrever(tb)));
          return DYN;
        }
        if (!iguais(c, ta)) this.converter(e.a, ta, c, 'local');
        if (!iguais(c, tb)) this.converter(e.b, tb, c, 'local');
        return c;
      }
      case 'is': {
        const t = this.expr(e.e, ctx);
        this.padrao(e.p, t, ctx);
        return BOOL;
      }
      case 'as': {
        this.expr(e.e, ctx);
        const t = this.resolverTipo(e.t, ctx);
        this.tiposDePadrao.set(e.t, t);
        if (ehDeValor(t, this) && t.k !== 'anul') {
          this.erro(e.ini, e.fim, 'CS0077', MSG.CS0077(descrever(t)));
          return DYN;
        }
        return anul(t);
      }
      case 'cast': {
        const de = this.expr(e.e, ctx);
        const para = this.resolverTipo(e.t, ctx);
        this.tiposDePadrao.set(e.t, para);
        const c = conversao(de, para, this);
        if (c === 'nenhuma') this.erro(e.ini, e.fim, 'CS0030', MSG.CS0030(descrever(de), descrever(para)));
        return para;
      }
      case 'switch': {
        const t = this.expr(e.e, ctx);
        const tipos: Tipo[] = [];
        for (const b of e.bracos) {
          this.escopo = new Escopo(this.escopo);
          this.padrao(b.p, t, ctx);
          if (b.quando) this.condicao(b.quando, ctx);
          if (b.r.k === 'throw') {
            this.lancavel(b.r.e, ctx);
            this.tipoDe.set(b.r, alvo ?? DYN);
          } else tipos.push(alvo ? this.valorPara(b.r, alvo, ctx, 'local') : this.expr(b.r, ctx));
          this.escopo = this.escopo.pai!;
        }
        if (alvo) return alvo;
        let r: Tipo | undefined = tipos[0];
        for (const x of tipos.slice(1)) r = r ? comum(r, x, this) : undefined;
        if (!r) {
          this.erro(e.ini, e.fim, 'CS8506', 'Nenhum tipo mais adequado foi encontrado para a expressão switch.');
          return DYN;
        }
        return r;
      }
      case 'await': {
        const f = ctx.funcao;
        if (f && !f.async && !f.topo) {
          if (f.lambda) this.erro(e.ini, e.ini + 5, 'CS4034', 'O operador "await" só pode ser usado em uma expressão lambda assíncrona. Considere a possibilidade de marcar esta expressão lambda com o modificador "async".');
          else if (ehVoid(f.ret)) this.erro(e.ini, e.ini + 5, 'CS4033', MSG.CS4033());
          else this.erro(e.ini, e.ini + 5, 'CS4032', MSG.CS4032(`Task<${descrever(f.ret)}>`));
        }
        if (f) f.temAwait = true;
        const t = this.expr(e.e, ctx);
        const st = semAnul(t);
        if (st.k === 'nom' && st.nome === 'Task') return st.args[0] ?? VOID;
        if (st.k === 'dyn') return DYN;
        this.erro(e.ini, e.fim, 'CS1061', MSG.CS1061(descrever(t), 'GetAwaiter'));
        return DYN;
      }
      case 'throw': {
        this.lancavel(e.e, ctx);
        return alvo ?? DYN;
      }
      case 'tupla': {
        const itens = e.itens.map(x => this.expr(x.e, ctx));
        const nomes = e.itens.map(x => x.nome ?? (x.e.k === 'nome' ? x.e.nome : null));
        return { k: 'tupla', itens, nomes };
      }
    }
  }

  tipoDaBiblioteca(nome: string): Tipo {
    return this.tipos.has(nome) ? nom(nome) : DYN;
  }

  nomeSolto(e: Expr & { k: 'nome' }, ctx: Contexto, alvo: Tipo | undefined, atribuindo: boolean): Tipo {
    void alvo;
    if (e.nome === '_' && atribuindo) return DYN;
    const v = this.escopo.achar(e.nome);
    if (v) {
      if (v.funcao) {
        this.referencias.set(e, { k: 'metodo', ms: [v.funcao] });
        return DYN;
      }
      this.referencias.set(e, { k: 'local', nome: e.nome });
      if (v.antesDaDeclaracao) {
        this.erro(e.ini, e.fim, 'CS0841', MSG.CS0841(e.nome));
        return DYN;
      }
      if (!atribuindo) {
        v.usada = true;
        if (!v.atribuida && !this.morto) {
          this.erro(e.ini, e.fim, 'CS0165', MSG.CS0165(e.nome));
          v.atribuida = true;
        }
      }
      return v.tipo;
    }
    const noTipo = this.acharMembroNoContexto(e.nome, ctx);
    if (noTipo?.m) {
      const m = noTipo.m;
      this.referencias.set(e, { k: 'membro', m });
      if (!m.estatico && ctx.estatico) {
        this.erro(e.ini, e.fim, 'CS0120', MSG.CS0120(`${m.dono.nome}.${m.nome}`));
      }
      if (!atribuindo && !m.temGet) this.erro(e.ini, e.fim, 'CS0154', MSG.CS0154(`${m.dono.nome}.${m.nome}`));
      return noTipo.tipo!;
    }
    if (noTipo?.ms) {
      this.referencias.set(e, { k: 'metodo', ms: noTipo.ms });
      return DYN;
    }
    const tipo = this.tipoNomeado(e, ctx);
    if (tipo && tipo.k === 'tipo') {
      this.referencias.set(e, tipo);
      this.erro(e.ini, e.fim, 'CS0119', MSG.CS0119(e.nome));
      return DYN;
    }
    this.erro(e.ini, e.fim, 'CS0103', MSG.CS0103(e.nome));
    return DYN;
  }

  acessoAMembro(e: Expr & { k: 'membro' }, ctx: Contexto): Tipo {
    const tn = this.tipoNomeado(e.alvo, ctx);
    if (tn) {
      if (tn.k === 'namespace') {
        const r = this.tipoNomeado(e, ctx);
        if (r && r.k === 'tipo') {
          this.referencias.set(e, r);
          this.erro(e.ini, e.fim, 'CS0119', MSG.CS0119(e.nome));
          return DYN;
        }
        this.erro(e.iniNome, e.fim, 'CS0234', `O nome de tipo ou namespace "${e.nome}" não existe no namespace "${this.textoDe(e.alvo, ctx)}" (você está se esquecendo de uma referência de assembly?)`);
        return DYN;
      }
      if (tn.k !== 'tipo') return DYN;
      this.referencias.set(e.alvo, tn);
      return this.membroEstatico(e, tn.t, ctx);
    }
    const t = this.expr(e.alvo, ctx);
    if (t.k === 'dyn') return DYN;
    if (!e.seguro) this.desreferenciar(e.alvo, ctx);
    const r = this.acharMembro(e.seguro ? semAnul(t) : t, e.nome);
    if (r) {
      this.referencias.set(e, { k: 'membro', m: r.m });
      if (r.m.estatico) {
        this.erro(e.ini, e.fim, 'CS0176', `O membro "${r.m.dono.nome}.${r.m.nome}" não pode ser acessado com uma referência de instância; qualifique-o com um nome de tipo`);
      }
      if (!this.acessivel(r.m.dono, r.m.acesso, ctx)) this.erro(e.iniNome, e.fim, 'CS0122', MSG.CS0122(`${r.m.dono.nome}.${r.m.nome}`));
      if (!r.m.temGet) this.erro(e.ini, e.fim, 'CS0154', MSG.CS0154(`${r.m.dono.nome}.${r.m.nome}`));
      if (e.seguro && ehDeValor(r.tipo, this)) return anul(r.tipo);
      return e.seguro ? anul(r.tipo) : r.tipo;
    }
    const ms = this.acharMetodos(e.seguro ? semAnul(t) : t, e.nome);
    if (ms.length || this.acharExtensoes(semAnul(t), e.nome, ctx).length) {
      this.referencias.set(e, { k: 'metodo', ms: ms.map(x => x.m) });
      return DYN;
    }
    this.membroQueFalta(e, t, ctx, false);
    return DYN;
  }

  textoDe(e: Expr, ctx: Contexto): string {
    return ctx.arquivo.fonte.slice(e.ini, e.fim);
  }

  membroQueFalta(e: Expr & { k: 'membro' }, t: Tipo, ctx: Contexto, estatico: boolean): void {
    const info = estatico ? (t.k === 'nom' ? this.tipos.get(t.nome) : undefined) : this.niveis(t)[0]?.info;
    const chave = info ? `${PREDEFINIDO_NA_BIBLIOTECA[info.nome] ?? info.nome}.${e.nome}` : '';
    if (MEMBROS_REAIS.has(chave) || (!estatico && MEMBROS_REAIS.has(`Enumerable.${e.nome}`))) {
      this.erro(e.iniNome, e.fim, 'SIM', `O simulador de C# não tem ${chave.includes('Enumerable') ? e.nome : chave}. É um limite do simulador, e não um erro do programa.`);
      return;
    }
    void ctx;
    if (estatico) this.erro(e.iniNome, e.fim, 'CS0117', MSG.CS0117(descrever(t), e.nome));
    else this.erro(e.iniNome, e.fim, 'CS1061', MSG.CS1061(descrever(t), e.nome));
  }

  membroEstatico(e: Expr & { k: 'membro' }, info: InfoDeTipo, ctx: Contexto): Tipo {
    if (info.tipo === 'enum') {
      if (info.valores.includes(e.nome)) {
        this.referencias.set(e, { k: 'enum', t: info, nome: e.nome });
        return nom(info.nome);
      }
      this.erro(e.iniNome, e.fim, 'CS0117', MSG.CS0117(info.nome, e.nome));
      return DYN;
    }
    const m = info.membros.get(e.nome) ?? this.membroNaBase(info.mae ?? OBJECT, e.nome);
    if (m) {
      this.referencias.set(e, { k: 'membro', m });
      if (!m.estatico) {
        this.erro(e.ini, e.fim, 'CS0120', MSG.CS0120(`${m.dono.nome}.${m.nome}`));
        return m.tipo;
      }
      if (!this.acessivel(m.dono, m.acesso, ctx)) this.erro(e.iniNome, e.fim, 'CS0122', MSG.CS0122(`${m.dono.nome}.${m.nome}`));
      return m.tipo;
    }
    const aninhado = [...this.tipos.values()].find(x => x.nomeCompleto === `${info.nomeCompleto}+${e.nome}`);
    if (aninhado) {
      this.referencias.set(e, { k: 'tipo', t: aninhado });
      return DYN;
    }
    if (info.metodos.has(e.nome)) {
      this.referencias.set(e, { k: 'metodo', ms: info.metodos.get(e.nome)! });
      return DYN;
    }
    this.membroQueFalta(e, nom(info.nome), ctx, true);
    return DYN;
  }

  /* ── Lambda ── */

  lambda(e: Expr & { k: 'lambda' }, ctx: Contexto, alvo?: Tipo): Tipo {
    /* `[FromHeader]` num parâmetro de lambda é atributo como outro qualquer, e
       sem o `using Microsoft.AspNetCore.Mvc;` o compilador não o acha. A
       conferência troca o escopo, que aqui está no meio de uma expressão. */
    if (e.params.some(p => p.atributos.length)) {
      const escopo = this.escopo;
      for (const p of e.params) this.conferirAtributos(p.atributos, ctx);
      this.escopo = escopo;
    }
    const sa = alvo ? semAnul(alvo) : null;
    if (sa?.k === 'nom' && sa.nome === 'Delegate' && e.params.length === 1 && !e.params[0].t) {
      /* No `MapGet`, é a sobrecarga do `RequestDelegate`: recebe o `HttpContext` e
         devolve `Task`. Quem esqueceu o tipo do parâmetro cai aqui, e o compilador
         diz os dois nomes por inteiro. */
      const ft = nom('Func', [nom('HttpContext'), tarefa()]);
      if (!e.async && e.corpo.k !== 'bloco') {
        const corpo = e.corpo;
        const r = this.tentativa(() => this.corpoDeLambda(e, [nom('HttpContext')], null, ctx));
        if (!ehVoid(r) && conversao(r, tarefa(), this) === 'nenhuma') {
          const completo = (t: Tipo) => (t.k === 'nom' && this.tipos.get(t.nome)?.biblioteca ? this.tipos.get(t.nome)!.nomeCompleto : descrever(t));
          this.erro(corpo.ini, corpo.fim, 'CS0029', MSG.CS0029(completo(r), 'System.Threading.Tasks.Task'));
          this.erro(corpo.ini, corpo.fim, 'CS1662', MSG.CS1662);
          return ft;
        }
      }
      return this.lambda(e, ctx, ft);
    }
    const sig = alvo ? assinaturaDeDelegado(semAnul(alvo)) : null;
    if (!sig) {
      /* Sem destino: só dá para tipar se cada parâmetro disser o tipo. */
      if (e.params.every(p => p.t)) {
        const ps = e.params.map(p => this.resolverTipo(p.t!, ctx));
        const ret = this.corpoDeLambda(e, ps, null, ctx);
        return ehVoid(ret) ? nom('Action', ps) : nom('Func', [...ps, ret]);
      }
      return { k: 'lambda', params: e.params.length };
    }
    if (sig.params.length !== e.params.length) {
      this.erro(e.ini, e.fim, 'CS1593', `Delegado "${descrever(semAnul(alvo!))}" não obtém ${e.params.length} argumentos`);
      return DYN;
    }
    const ps = e.params.map((p, i) => (p.t ? this.resolverTipo(p.t, ctx) : sig.params[i]));
    const ret = this.corpoDeLambda(e, ps, sig.ret.k === 'var' ? null : sig.ret, ctx);
    if (sig.ret.k === 'var' || variaveisLivres(sig.ret).size) {
      const mapa = new Map<string, Tipo>();
      unificar(sig.ret, ret, mapa, this);
      return substituir(semAnul(alvo!), mapa);
    }
    return semAnul(alvo!);
  }

  /** Analisa o corpo da lambda e devolve o tipo do que ela devolve. */
  corpoDeLambda(e: Expr & { k: 'lambda' }, params: Tipo[], ret: Tipo | null, ctx: Contexto): Tipo {
    const anterior = this.escopo;
    const mortoAntes = this.morto;
    this.escopo = new Escopo(anterior, false);
    e.params.forEach((p: ParamLambda, i: number) => {
      if (anterior.acharNoMetodo(p.nome) && p.nome !== '_') this.erro(p.ini, p.ini + p.nome.length, 'CS0136', MSG.CS0136(p.nome));
      this.escopo.vars.set(p.nome, {
        tipo: params[i], atribuida: true, usada: true, recebeu: true, valorConstante: false, ini: p.ini, fim: p.ini,
        arquivo: this.arquivoAtual, local: false, constante: false, talvezNulo: false, parametro: true,
      });
    });
    const desembrulhar = (t: Tipo) => (e.async && t.k === 'nom' && t.nome === 'Task' ? t.args[0] ?? VOID : t);
    const retInterno = ret ? desembrulhar(ret) : null;
    const f: Funcao = { ret: retInterno ?? DYN, sig: 'lambda', async: e.async, temAwait: false, lambda: true, topo: false, inferir: retInterno ? undefined : { tipos: [] } };
    const lctx = { ...ctx, funcao: f };
    let r: Tipo;
    if (e.corpo.k === 'bloco') {
      this.morto = false;
      this.lista(e.corpo.corpo, lctx, true);
      if (retInterno) r = retInterno;
      else {
        const ts = f.inferir!.tipos.filter(t => !ehVoid(t));
        r = ts.length ? ts.reduce((a, b) => comum(a, b, this) ?? a) : VOID;
      }
    } else if (retInterno && !ehVoid(retInterno)) {
      r = this.valorPara(e.corpo, retInterno, lctx, 'retorno');
      r = retInterno;
    } else {
      r = this.expr(e.corpo, lctx);
      if (retInterno && ehVoid(retInterno)) r = VOID;
    }
    this.escopo = anterior;
    this.morto = mortoAntes;
    if (e.async) return ehVoid(r) ? tarefa() : tarefa(r);
    return r;
  }

  /* ── Operadores ── */

  unario(e: Expr & { k: 'unario' }, ctx: Contexto): Tipo {
    const t = this.expr(e.e, ctx);
    const s = semAnul(t);
    if (s.k === 'dyn') return DYN;
    switch (e.op) {
      case '!':
        if (!cabe(t, BOOL, this)) { this.erro(e.ini, e.fim, 'CS0023', MSG.CS0023('!', descrever(t))); return DYN; }
        return BOOL;
      case '^': {
        /* `itens[^1]`: o índice contado do fim. Só vale dentro de colchetes. */
        if (!cabe(t, INT, this)) this.erro(e.ini, e.fim, 'CS0029', MSG.CS0029(descrever(t), 'int'));
        this.operacoes.set(e, nom('Index'));
        return INT;
      }
      case '-': case '+': case '~': {
        if (s.k === 'nom' && (ehNumerico(s) || s.nome === 'char')) {
          const r = ['sbyte', 'byte', 'short', 'ushort', 'char'].includes(s.nome) ? INT : e.op === '-' && s.nome === 'uint' ? LONG : s;
          this.operacoes.set(e, r);
          if (r !== s) this.conversoes.set(e.e, r);
          return t.k === 'anul' ? anul(r) : r;
        }
        this.erro(e.ini, e.fim, 'CS0023', MSG.CS0023(e.op, descrever(t)));
        return DYN;
      }
      case '++': case '--':
        this.atribuivel(e.e, ctx, true);
        if (!(s.k === 'nom' && (ehNumerico(s) || s.nome === 'char'))) this.erro(e.ini, e.fim, 'CS0023', MSG.CS0023(e.op, descrever(t)));
        this.operacoes.set(e, s);
        return t;
    }
    return DYN;
  }

  /** A promoção numérica do C#: `int` com `double` vira `double`; `byte` vira `int`. */
  promover(a: Tipo, b: Tipo): Tipo | null {
    if (a.k !== 'nom' || b.k !== 'nom') return null;
    const na = a.nome === 'char' ? 'int' : a.nome;
    const nb = b.nome === 'char' ? 'int' : b.nome;
    if (!NUMERICOS.includes(na) || !NUMERICOS.includes(nb)) return null;
    if (na === 'decimal' || nb === 'decimal') {
      if (['double', 'float'].includes(na) || ['double', 'float'].includes(nb)) return null;
      return DECIMAL;
    }
    if (na === 'double' || nb === 'double') return DOUBLE;
    if (na === 'float' || nb === 'float') return FLOAT;
    if (na === 'ulong' || nb === 'ulong') return ['sbyte', 'short', 'int', 'long'].includes(na === 'ulong' ? nb : na) ? null : nom('ulong');
    if (na === 'long' || nb === 'long') return LONG;
    if (na === 'uint' || nb === 'uint') return ['sbyte', 'short', 'int'].includes(na === 'uint' ? nb : na) ? LONG : nom('uint');
    return INT;
  }

  binario(e: Expr & { k: 'binario' }, ctx: Contexto): Tipo {
    if (e.op === '&&' || e.op === '||') {
      this.condicao(e, ctx);
      return BOOL;
    }
    if (e.op === '??') {
      const ta = this.expr(e.a, ctx);
      const tb = this.expr(e.b, ctx, semAnul(ta));
      if (ta.k === 'nom' && ehDeValor(ta, this)) {
        this.erro(e.ini, e.fim, 'CS0019', MSG.CS0019('??', descrever(ta), descrever(tb)));
        return DYN;
      }
      const base = ta.k === 'nulo' ? tb : semAnul(ta);
      if (tb.k === 'anul') return comum(ta, tb, this) ?? ta;
      const c = comum(base, tb, this);
      if (!c) {
        this.erro(e.ini, e.fim, 'CS0019', MSG.CS0019('??', descrever(ta), descrever(tb)));
        return DYN;
      }
      this.converter(e.b, tb, c, 'local');
      return c;
    }
    const ta = this.expr(e.a, ctx);
    const tb = this.expr(e.b, ctx);
    if (ta.k === 'dyn' || tb.k === 'dyn') return ['==', '!=', '<', '>', '<=', '>='].includes(e.op) ? BOOL : DYN;
    const sa = semAnul(ta);
    const sb = semAnul(tb);
    const anulavel = (ta.k === 'anul' && ehDeValor(ta.t, this)) || (tb.k === 'anul' && ehDeValor(tb.t, this));
    const falha = () => {
      this.erro(e.ini, e.fim, 'CS0019', MSG.CS0019(e.op, descrever(ta), descrever(tb)));
      return DYN;
    };
    const ehTexto = (t: Tipo) => t.k === 'nom' && t.nome === 'string';
    if (e.op === '+' && (ehTexto(sa) || ehTexto(sb))) {
      if (ehVoid(ta) || ehVoid(tb)) return falha();
      this.operacoes.set(e, STRING);
      return STRING;
    }
    if (['+', '-', '*', '/', '%'].includes(e.op)) {
      const p = this.promover(sa, sb);
      if (!p) {
        /* `DateTime - DateTime` é `TimeSpan`; `DateTime + TimeSpan` é `DateTime`. */
        if (sa.k === 'nom' && sa.nome === 'DateTime' && sb.k === 'nom' && sb.nome === 'DateTime' && e.op === '-') {
          this.operacoes.set(e, nom('DateTime'));
          return nom('TimeSpan');
        }
        return falha();
      }
      this.operacoes.set(e, p);
      this.promoverLado(e.a, sa, p);
      this.promoverLado(e.b, sb, p);
      /* Conta de constantes que estoura o `int` é erro de compilação, e não volta ao negativo. */
      if (p.k === 'nom' && (p.nome === 'int' || p.nome === 'long')) {
        const v = this.constanteInteira(e);
        const lim = p.nome === 'int' ? 2147483647 : Number.MAX_SAFE_INTEGER;
        if (v !== null && (v > lim || v < -lim - 1)) this.erro(e.ini, e.fim, 'CS0220', 'A operação estoura o tempo de compilação no modo de ativação');
      }
      return anulavel ? anul(p) : p;
    }
    if (['<', '>', '<=', '>='].includes(e.op)) {
      const p = this.promover(sa, sb);
      if (p) {
        this.operacoes.set(e, p);
        this.promoverLado(e.a, sa, p);
        this.promoverLado(e.b, sb, p);
        return BOOL;
      }
      if (sa.k === 'nom' && sb.k === 'nom' && sa.nome === sb.nome && (this.ehEnum(sa.nome) || ['DateTime', 'TimeSpan'].includes(sa.nome))) {
        this.operacoes.set(e, sa);
        return BOOL;
      }
      return falha();
    }
    if (e.op === '==' || e.op === '!=') {
      const p = this.promover(sa, sb);
      if (p) {
        this.operacoes.set(e, p);
        this.promoverLado(e.a, sa, p);
        this.promoverLado(e.b, sb, p);
        return BOOL;
      }
      if (ta.k === 'nulo' || tb.k === 'nulo') {
        const outro = ta.k === 'nulo' ? tb : ta;
        if (outro.k === 'nom' && ehDeValor(outro, this) && !this.ehEnum(outro.nome)) {
          /* `int == null` compila (sempre falso, com aviso); fica de fora. */
        }
        this.operacoes.set(e, OBJECT);
        return BOOL;
      }
      if (iguais(sa, sb) || cabe(sa, sb, this) || cabe(sb, sa, this)) {
        const tipoDaConta = ehDeValor(sa, this) ? sa : ehTexto(sa) || ehTexto(sb) ? STRING : OBJECT;
        this.operacoes.set(e, tipoDaConta);
        if ((sa.k === 'nom' && this.tipos.get(sa.nome)?.tipo === 'struct' && !this.tipos.get(sa.nome)?.biblioteca)) return falha();
        return BOOL;
      }
      return falha();
    }
    if (['&', '|', '^'].includes(e.op)) {
      if (cabe(sa, BOOL, this) && cabe(sb, BOOL, this)) {
        this.operacoes.set(e, BOOL);
        return BOOL;
      }
      const p = this.promover(sa, sb);
      if (p && ['int', 'long', 'uint', 'ulong'].includes((p as Tipo & { k: 'nom' }).nome)) {
        this.operacoes.set(e, p);
        return p;
      }
      if (sa.k === 'nom' && sb.k === 'nom' && sa.nome === sb.nome && this.ehEnum(sa.nome)) return sa;
      return falha();
    }
    if (e.op === '<<' || e.op === '>>') {
      const p = this.promover(sa, INT);
      if (p && sb.k === 'nom' && cabe(sb, INT, this)) {
        this.operacoes.set(e, p);
        return p;
      }
      return falha();
    }
    return falha();
  }

  /** O valor de uma expressão inteira feita só de constantes, ou `null`. */
  constanteInteira(e: Expr): number | null {
    switch (e.k) {
      case 'num': return e.tipo === 'int' || e.tipo === 'long' ? Number(e.v) : null;
      case 'paren': return this.constanteInteira(e.e);
      case 'unario': {
        const v = this.constanteInteira(e.e);
        return v === null ? null : e.op === '-' ? -v : e.op === '+' ? v : null;
      }
      case 'membro': {
        const r = this.referencias.get(e);
        if (r?.k === 'membro' && r.m.dono.nome === 'int' && (r.m.nome === 'MaxValue' || r.m.nome === 'MinValue')) return r.m.nome === 'MaxValue' ? 2147483647 : -2147483648;
        return null;
      }
      case 'binario': {
        const a = this.constanteInteira(e.a);
        const b = this.constanteInteira(e.b);
        if (a === null || b === null) return null;
        switch (e.op) {
          case '+': return a + b;
          case '-': return a - b;
          case '*': return a * b;
          default: return null;
        }
      }
      default: return null;
    }
  }

  promoverLado(e: Expr, de: Tipo, para: Tipo): void {
    if (de.k === 'nom' && para.k === 'nom' && de.nome !== para.nome) this.conversoes.set(e, para);
  }

  /** O lado esquerdo de uma atribuição: local, campo, propriedade com `set` ou indexador. */
  atribuivel(e: Expr, ctx: Contexto, composto: boolean): Tipo {
    const desembrulha = e.k === 'paren' ? e.e : e;
    if (desembrulha.k === 'nome') {
      if (desembrulha.nome === '_' && !this.escopo.achar('_')) return DYN;
      const v = this.escopo.achar(desembrulha.nome);
      if (v && !v.funcao) {
        this.referencias.set(desembrulha, { k: 'local', nome: desembrulha.nome });
        this.tipoDe.set(desembrulha, v.tipo);
        if (v.antesDaDeclaracao) {
          this.erro(desembrulha.ini, desembrulha.fim, 'CS0841', MSG.CS0841(desembrulha.nome));
          return DYN;
        }
        if (v.constante) {
          this.erro(e.ini, e.fim, 'CS0131', MSG.CS0131());
          return v.tipo;
        }
        if (composto) {
          v.usada = true;
          if (!v.atribuida) this.erro(desembrulha.ini, desembrulha.fim, 'CS0165', MSG.CS0165(desembrulha.nome));
        }
        return v.tipo;
      }
      const t = this.nomeSolto(desembrulha, ctx, undefined, true);
      const ref = this.referencias.get(desembrulha);
      if (ref && ref.k === 'membro') this.conferirEscrita(ref.m, e, ctx, true);
      else if (ref && ref.k !== 'local') this.erro(e.ini, e.fim, 'CS0131', MSG.CS0131());
      return t;
    }
    if (desembrulha.k === 'membro') {
      const tn = this.tipoNomeado(desembrulha.alvo, ctx);
      let t: Tipo;
      if (tn && tn.k === 'tipo') {
        this.referencias.set(desembrulha.alvo, tn);
        t = this.membroEstatico(desembrulha, tn.t, ctx);
      } else {
        const ta = this.expr(desembrulha.alvo, ctx);
        if (ta.k === 'dyn') return DYN;
        if (!desembrulha.seguro) this.desreferenciar(desembrulha.alvo, ctx);
        const r = this.acharMembro(ta, desembrulha.nome);
        if (!r) {
          this.membroQueFalta(desembrulha, ta, ctx, false);
          return DYN;
        }
        this.referencias.set(desembrulha, { k: 'membro', m: r.m });
        if (!this.acessivel(r.m.dono, r.m.acesso, ctx)) {
          this.erro(desembrulha.iniNome, desembrulha.fim, 'CS0122', MSG.CS0122(`${r.m.dono.nome}.${r.m.nome}`));
          return r.tipo;
        }
        t = r.tipo;
      }
      this.tipoDe.set(desembrulha, t);
      const ref = this.referencias.get(desembrulha);
      if (ref && ref.k === 'membro') this.conferirEscrita(ref.m, e, ctx, desembrulha.alvo.k === 'this');
      return t;
    }
    if (desembrulha.k === 'indice') {
      const t = this.indice(desembrulha, ctx, true);
      this.tipoDe.set(desembrulha, t);
      return t;
    }
    this.expr(e, ctx);
    this.erro(e.ini, e.fim, 'CS0131', MSG.CS0131());
    return DYN;
  }

  conferirEscrita(m: MembroInfo, e: Expr, ctx: Contexto, noProprio: boolean): void {
    const nome = `${m.dono.nome}.${m.nome}`;
    m.atribuido = true;
    const dentroDoTipo = ctx.tipo === m.dono;
    if (m.campo) {
      if (m.constante) { this.erro(e.ini, e.fim, 'CS0131', MSG.CS0131()); return; }
      if (m.somenteLeitura && !(dentroDoTipo && ctx.emConstrutor && noProprio)) this.erro(e.ini, e.fim, 'CS0191', MSG.CS0191());
      return;
    }
    if (!m.temSet) {
      /* A propriedade só com `get` pode ser atribuída no construtor do próprio tipo. */
      if (dentroDoTipo && ctx.emConstrutor && !m.calculada) return;
      this.erro(e.ini, e.fim, 'CS0200', MSG.CS0200(nome));
      return;
    }
    if (m.init && !(ctx.emConstrutor && dentroDoTipo)) {
      this.erro(e.ini, e.fim, 'CS8852', MSG.CS8852(nome));
      return;
    }
    if (!this.acessivel(m.dono, m.acessoDoSet, ctx)) this.erro(e.ini, e.fim, 'CS0272', MSG.CS0272(nome));
  }

  atribuicao(e: Expr & { k: 'atrib' }, ctx: Contexto): Tipo {
    const composto = e.op !== '=';
    const t = this.atribuivel(e.alvo, ctx, composto);
    if (e.op === '=') {
      const tv = this.valorPara(e.e, t, ctx, this.localDe(e.alvo) ? 'atribuicao' : 'atribuicaoMembro' as 'atribuicao');
      const v = this.localDe(e.alvo);
      if (v) {
        v.atribuida = true;
        v.recebeu = true;
        if (!this.ehConstante(e.e)) v.valorConstante = false;
        v.talvezNulo = this.anotadoNulo(v.tipo) || v.tipo.k === 'dyn' ? this.talvezNulo(e.e, tv) : this.talvezNulo(e.e, tv);
      }
      return t;
    }
    if (e.op === '??=') {
      const tv = this.expr(e.e, ctx, semAnul(t));
      this.converter(e.e, tv, semAnul(t), 'local');
      const v = this.localDe(e.alvo);
      if (v) v.talvezNulo = false;
      return semAnul(t);
    }
    /* `x += 1` é `x = (T)(x + 1)`: a conta segue as regras do operador. */
    const op = e.op.slice(0, -1);
    const tv = this.expr(e.e, ctx);
    if (t.k === 'dyn' || tv.k === 'dyn') return t;
    const st = semAnul(t);
    if (op === '+' && st.k === 'nom' && st.nome === 'string') {
      this.operacoes.set(e, STRING);
      return t;
    }
    const p = this.promover(st, semAnul(tv));
    if (!p) {
      if (['&', '|', '^'].includes(op) && cabe(st, BOOL, this) && cabe(tv, BOOL, this)) { this.operacoes.set(e, BOOL); return t; }
      this.erro(e.ini, e.fim, 'CS0019', MSG.CS0019(e.op, descrever(t), descrever(tv)));
      return DYN;
    }
    this.operacoes.set(e, p);
    this.promoverLado(e.e, semAnul(tv), p);
    if (!cabe(p, st, this) && conversao(p, st, this) !== 'explicita') {
      this.erro(e.ini, e.fim, 'CS0019', MSG.CS0019(e.op, descrever(t), descrever(tv)));
    }
    if (conversao(p, st, this) === 'explicita' && !(e.e.k === 'num' && e.e.tipo === 'int')) {
      /* `int x; x += 2.5;` cabe com molde implícito do composto — compila no C#. */
    }
    return t;
  }

  /* ── Padrões ── */

  padrao(p: Padrao, t: Tipo, ctx: Contexto): void {
    switch (p.k) {
      case 'descarte': return;
      case 'var': {
        this.declararDoPadrao(p.nome, t, p.ini);
        return;
      }
      case 'constante': {
        /* `case Gerente:` — um nome solto que é tipo é padrão de tipo. */
        if (p.e.k === 'nome' && !this.escopo.achar(p.e.nome) && !(ctx.tipo && this.acharMembroNoContexto(p.e.nome, ctx))) {
          const info = this.acharTipo(p.e.nome, ctx);
          if (info) {
            this.tiposDePadrao.set(p, nom(info.nome));
            return;
          }
        }
        const tc = this.expr(p.e, ctx, semAnul(t));
        if (p.e.k === 'null') {
          if (t.k === 'nom' && ehDeValor(t, this)) this.erro(p.ini, p.fim, 'CS0037', `Não é possível converter nulo em "${descrever(t)}" porque ele é um tipo de valor não anulável`);
          return;
        }
        if (tc.k !== 'dyn' && t.k !== 'dyn' && !cabe(tc, semAnul(t), this) && !cabe(semAnul(t), tc, this)) {
          this.erro(p.ini, p.fim, 'CS0029', MSG.CS0029(descrever(tc), descrever(t)));
        } else if (tc.k === 'nom' && semAnul(t).k === 'nom' && !iguais(tc, semAnul(t))) this.conversoes.set(p.e, semAnul(t));
        return;
      }
      case 'tipo': {
        const tp = this.resolverTipo(p.t, ctx);
        this.tiposDePadrao.set(p, tp);
        if (p.nome) this.declararDoPadrao(p.nome, tp, p.ini);
        return;
      }
      case 'relacional': {
        this.expr(p.e, ctx, semAnul(t));
        return;
      }
      case 'nao': this.padrao(p.p, t, ctx); return;
      case 'e': case 'ou': this.padrao(p.a, t, ctx); this.padrao(p.b, t, ctx); return;
      case 'propriedades': {
        const tp = p.t ? this.resolverTipo(p.t, ctx) : semAnul(t);
        if (p.t) this.tiposDePadrao.set(p, tp);
        for (const c of p.campos) {
          const r = this.acharMembro(tp, c.nome);
          if (!r) {
            this.erro(p.ini, p.fim, 'CS0117', MSG.CS0117(descrever(tp), c.nome));
            continue;
          }
          this.padrao(c.p, r.tipo, ctx);
        }
        if (p.nome) this.declararDoPadrao(p.nome, tp, p.ini);
        return;
      }
    }
  }

  declararDoPadrao(nome: string, t: Tipo, ini: number): void {
    if (this.escopo.vars.has(nome) && !this.escopo.vars.get(nome)!.antesDaDeclaracao) {
      this.erro(ini, ini + nome.length, 'CS0128', MSG.CS0128(nome));
      return;
    }
    /* A variável do padrão vale no escopo de quem contém a condição. */
    this.escopo.vars.set(nome, {
      tipo: t, atribuida: true, usada: true, recebeu: true, valorConstante: false, ini, fim: ini + nome.length,
      arquivo: this.arquivoAtual, local: true, constante: false, talvezNulo: false,
    });
  }

  /* ── Chamadas ── */

  chamada(e: Expr & { k: 'chamada' }, ctx: Contexto, alvo?: Tipo): Tipo {
    const a = e.alvo;
    /* `Metodo(...)` ou função local. */
    if (a.k === 'nome') {
      const v = this.escopo.achar(a.nome);
      if (v && !v.funcao) {
        this.referencias.set(a, { k: 'local', nome: a.nome });
        this.tipoDe.set(a, v.tipo);
        v.usada = true;
        return this.chamarDelegado(e, v.tipo, ctx);
      }
      if (v?.funcao) {
        v.funcao.usado = true;
        this.referencias.set(a, { k: 'metodo', ms: [v.funcao] });
        return this.resolver([{ m: v.funcao, mapa: new Map() }], e, ctx, a.ini, a.nome, undefined, alvo);
      }
      const noTipo = this.acharMembroNoContexto(a.nome, ctx);
      if (noTipo?.ms) {
        this.referencias.set(a, { k: 'metodo', ms: noTipo.ms });
        const self = ctx.tipo ? nom(ctx.tipo.nome, ctx.tipo.genericos.map(g => ({ k: 'var', nome: g }) as Tipo)) : DYN;
        const cands = [...this.acharMetodos(self, a.nome), ...(ctx.tipo?.metodos.get(a.nome) ?? []).filter(m => m.estatico).map(m => ({ m, mapa: new Map<string, Tipo>() }))];
        const t = this.resolver(cands, e, ctx, a.ini, a.nome, undefined, alvo);
        const r = this.chamadas.get(e);
        if (r && !r.m.estatico && ctx.estatico) this.erro(a.ini, a.fim, 'CS0120', MSG.CS0120(`${r.m.dono?.nome}.${this.sigCurta(r.m)}`));
        return t;
      }
      if (noTipo?.m) {
        this.referencias.set(a, { k: 'membro', m: noTipo.m });
        this.tipoDe.set(a, noTipo.tipo!);
        return this.chamarDelegado(e, noTipo.tipo!, ctx);
      }
      /* O código de topo mora numa classe, e toda classe herda os estáticos de `object`. */
      const deObject = (this.tipos.get('object')?.metodos.get(a.nome) ?? []).filter(m => m.estatico);
      if (deObject.length) {
        this.referencias.set(a, { k: 'metodo', ms: deObject });
        return this.resolver(deObject.map(m => ({ m, mapa: new Map() })), e, ctx, a.ini, a.nome, undefined, alvo);
      }
      this.nomeSolto(a, ctx, undefined, false);
      for (const x of e.args) this.expr(x.e, ctx);
      return DYN;
    }
    if (a.k === 'membro') {
      const tn = this.tipoNomeado(a.alvo, ctx);
      if (tn && tn.k === 'tipo') {
        this.referencias.set(a.alvo, tn);
        const info = tn.t;
        const ms = (info.metodos.get(a.nome) ?? []);
        if (!ms.length) {
          /* Campo estático que guarda um delegado, ou membro que falta. */
          const t = this.membroEstatico(a, info, ctx);
          for (const x of e.args) this.expr(x.e, ctx);
          void t;
          return DYN;
        }
        this.referencias.set(a, { k: 'metodo', ms });
        const mapa = new Map(info.genericos.map((g, i) => [g, tn.args?.[i] ?? DYN] as [string, Tipo]));
        const t = this.resolver(ms.map(m => ({ m, mapa })), e, ctx, a.iniNome, a.nome, undefined, alvo);
        const r = this.chamadas.get(e);
        if (r && !r.m.estatico) this.erro(a.ini, a.fim, 'CS0120', MSG.CS0120(`${info.nome}.${this.sigCurta(r.m)}`));
        if (r && !this.acessivel(r.m.dono, r.m.acesso, ctx)) this.erro(a.iniNome, a.fim, 'CS0122', MSG.CS0122(`${info.nome}.${this.sigCurta(r.m)}`));
        return t;
      }
      if (tn && tn.k === 'namespace') {
        this.expr(a, ctx);
        return DYN;
      }
      const ta = a.alvo.k === 'base' ? (ctx.tipo?.mae ?? DYN) : this.expr(a.alvo, ctx);
      if (ta.k === 'dyn') {
        for (const x of e.args) this.expr(x.e, ctx);
        return DYN;
      }
      if (!a.seguro) this.desreferenciar(a.alvo, ctx);
      const receptor = a.seguro ? semAnul(ta) : ta;
      const membro = this.acharMembro(receptor, a.nome);
      /* A propriedade que não se chama cede ao método de extensão de mesmo
         nome: `lista.Count(n => n > 7)` é o `Count` do LINQ. */
      const extsDoMembro = membro && !assinaturaDeDelegado(semAnul(membro.tipo)) ? this.acharExtensoes(semAnul(receptor), a.nome, ctx) : [];
      if (extsDoMembro.length) {
        this.referencias.set(a, { k: 'metodo', ms: [] });
        return this.resolver(extsDoMembro.map(m => ({ m, mapa: new Map() })), e, ctx, a.iniNome, a.nome, { e: a.alvo, t: receptor }, alvo);
      }
      if (membro) {
        const delegado = assinaturaDeDelegado(semAnul(membro.tipo));
        if (!delegado) {
          this.erro(a.iniNome, a.fim, 'CS1955', MSG.CS1955(`${descrever(semAnul(ta))}.${a.nome}`));
          for (const x of e.args) this.expr(x.e, ctx);
          return DYN;
        }
        this.referencias.set(a, { k: 'membro', m: membro.m });
        this.tipoDe.set(a, membro.tipo);
        return this.chamarDelegado(e, membro.tipo, ctx);
      }
      const ms = this.acharMetodos(receptor, a.nome);
      const exts = this.acharExtensoes(semAnul(receptor), a.nome, ctx);
      if (!ms.length && !exts.length) {
        this.membroQueFalta(a, ta, ctx, false);
        for (const x of e.args) this.expr(x.e, ctx);
        return DYN;
      }
      this.referencias.set(a, { k: 'metodo', ms: ms.map(x => x.m) });
      let t: Tipo;
      if (ms.length) {
        t = this.resolver(ms, e, ctx, a.iniNome, a.nome, undefined, alvo, !exts.length);
        if (!this.chamadas.get(e) && exts.length) {
          t = this.resolver(exts.map(m => ({ m, mapa: new Map() })), e, ctx, a.iniNome, a.nome, { e: a.alvo, t: receptor }, alvo);
        }
      } else {
        t = this.resolver(exts.map(m => ({ m, mapa: new Map() })), e, ctx, a.iniNome, a.nome, { e: a.alvo, t: receptor }, alvo);
      }
      const r = this.chamadas.get(e);
      if (r && !this.acessivel(r.m.dono, r.m.acesso, ctx)) this.erro(a.iniNome, a.fim, 'CS0122', MSG.CS0122(`${r.m.dono?.nome}.${this.sigCurta(r.m)}`));
      if (a.seguro && t.k !== 'dyn' && !ehVoid(t)) return anul(t);
      return t;
    }
    /* Qualquer outra coisa chamada: tem de ser delegado. */
    const t = this.expr(a, ctx);
    return this.chamarDelegado(e, t, ctx);
  }

  chamarDelegado(e: Expr & { k: 'chamada' }, t: Tipo, ctx: Contexto): Tipo {
    const sig = assinaturaDeDelegado(semAnul(t));
    if (!sig) {
      if (t.k !== 'dyn') this.erro(e.alvo.ini, e.alvo.fim, 'CS0149', 'Nome de método esperado');
      for (const x of e.args) this.expr(x.e, ctx);
      return DYN;
    }
    if (sig.params.length !== e.args.length) {
      this.erro(e.alvo.ini, e.alvo.fim, 'CS1593', `Delegado "${descrever(semAnul(t))}" não usa ${e.args.length} argumentos`);
      for (const x of e.args) this.expr(x.e, ctx);
      return sig.ret;
    }
    e.args.forEach((x, i) => {
      const ta = this.expr(x.e, ctx, sig.params[i]);
      if (!this.converter(x.e, ta, sig.params[i], 'argumento', { i })) {
        this.erro(x.e.ini, x.e.fim, 'CS1503', MSG.CS1503(i + 1, descrever(ta), descrever(sig.params[i])));
      }
    });
    return sig.ret;
  }

  /**
   * Analisa em silêncio, para descobrir um tipo, sem deixar rastro: os
   * problemas não se gravam, o que se declara (o `out var n`, o `is Membro m`)
   * fica num escopo jogado fora, e o estado de atribuição e de nulo volta ao
   * de antes. Sem isso a passada de verdade acharia `n` já declarado (CS0128)
   * ou `x` já atribuído, e o CS0165 nunca sairia.
   */
  tentativa<T>(f: () => T): T {
    const escopo = this.escopo;
    const foto = this.foto();
    const morto = this.morto;
    this.silencio++;
    this.escopo = new Escopo(escopo);
    try {
      return f();
    } finally {
      this.escopo = escopo;
      this.restaurar(foto);
      this.morto = morto;
      this.silencio--;
    }
  }

  /** O argumento é escrito pelo destino: lambda, `new()`, `[...]`, `null`, `default`. */
  dependeDoDestino(e: Expr): boolean {
    return e.k === 'lambda' || (e.k === 'novo' && !e.t) || e.k === 'colecao' || e.k === 'null' || (e.k === 'default' && !e.t)
      || (e.k === 'cond' && (this.dependeDoDestino(e.a) || this.dependeDoDestino(e.b))) || (e.k === 'num');
  }

  /**
   * A resolução de sobrecarga. Para cada candidato: casa os argumentos com os
   * parâmetros (pela posição, pelo nome e pelo `params`), descobre os
   * genéricos pelos argumentos — os de lambda por último, porque o tipo do
   * parâmetro dela vem dos outros —, confere que cada um cabe e dá nota à
   * conversão. Vence a menor nota; sem nenhum aplicável, o erro é o do
   * candidato que mais chegou perto, como no compilador.
   */
  resolver(
    cands: { m: MetodoInfo; mapa: Map<string, Tipo> }[], e: Expr & { k: 'chamada' | 'novo' }, ctx: Contexto,
    ini: number, nome: string, ext?: { e: Expr; t: Tipo }, alvo?: Tipo, reportar = true, ehConstrutor = false,
  ): Tipo {
    const args = (e.k === 'chamada' ? e.args : e.args) ?? [];
    /* `AddScoped<IRepo, Repo>()`: os genéricos escritos valem antes de qualquer inferência,
       e só servem os métodos com essa quantidade deles. */
    const escritos = e.k === 'chamada' && (e.alvo.k === 'membro' || e.alvo.k === 'nome') ? e.alvo.args : null;
    if (escritos?.length) {
      const ts = escritos.map(t => this.resolverTipo(t, ctx));
      cands = cands.filter(c => c.m.genericos.length === ts.length)
        .map(c => ({ m: c.m, mapa: new Map([...c.mapa, ...c.m.genericos.map((g, i) => [g, ts[i]] as [string, Tipo])]) }));
    }
    /* Os tipos dos argumentos que não dependem do destino: uma vez só. */
    const tipos = new Map<Argumento, Tipo>();
    for (const x of args) {
      if (x.declara) {
        if (x.declara.t) tipos.set(x, this.resolverTipo(x.declara.t, ctx));
        continue;
      }
      if (!this.dependeDoDestino(x.e) || x.e.k === 'num') {
        tipos.set(x, this.tentativa(() => (x.modo === 'out' || x.modo === 'ref' ? this.atribuivelSilencioso(x.e, ctx) : this.expr(x.e, ctx))));
      }
    }
    type Tentativa = { m: MetodoInfo; mapa: Map<string, Tipo>; casados: (Argumento | Argumento[] | undefined)[]; nota: number; falha?: () => void; expandido: boolean };
    const tentativas: Tentativa[] = [];
    let melhorFalha: Tentativa | null = null;
    let faltando: { m: MetodoInfo; p: ParamInfo } | null = null;
    let porQuantidade = 0;
    for (const c of cands) {
      const m = c.m;
      const params = ext ? m.params.slice(1) : m.params;
      const casados: (Argumento | Argumento[] | undefined)[] = params.map(() => undefined);
      let ok = true;
      let pos = 0;
      let expandido = false;
      for (const x of args) {
        if (x.nome) {
          const idx = params.findIndex(p => p.nome === x.nome);
          if (idx < 0 || casados[idx]) { ok = false; break; }
          casados[idx] = x;
          continue;
        }
        if (pos >= params.length) { ok = false; break; }
        const p = params[pos];
        if (p.modo === 'params') {
          const t = tipos.get(x);
          const ehVetor = t && semAnul(t).k === 'vetor' && args.filter(y => !y.nome).length === pos + 1 && conversao(t, p.tipo, this) !== 'nenhuma';
          if (ehVetor) { casados[pos] = x; pos++; continue; }
          expandido = true;
          const lst = (casados[pos] as Argumento[] | undefined) ?? [];
          lst.push(x);
          casados[pos] = lst;
          continue;
        }
        casados[pos] = x;
        pos++;
      }
      if (!ok) { porQuantidade++; continue; }
      let falta: ParamInfo | undefined;
      params.forEach((p, i) => {
        if (!casados[i] && !p.temPadrao && p.modo !== 'params') falta ??= p;
        if (!casados[i] && p.modo === 'params') { casados[i] = []; expandido = true; }
      });
      if (falta) {
        faltando ??= { m, p: falta };
        continue;
      }
      /* Os genéricos: primeiro pelo receptor e pelos argumentos comuns. */
      const mapa = new Map(c.mapa);
      if (ext) unificar(m.params[0].tipo, ext.t, mapa, this);
      const tipoDoParam = (i: number) => {
        const p = params[i];
        const base = p.modo === 'params' && expandido && p.tipo.k === 'vetor' ? p.tipo.t : p.tipo;
        return substituir(base, mapa);
      };
      const argsDe = (i: number): Argumento[] => {
        const v = casados[i];
        return v === undefined ? [] : Array.isArray(v) ? v : [v];
      };
      params.forEach((_, i) => {
        for (const x of argsDe(i)) {
          const t = tipos.get(x);
          if (t) unificar(params[i].modo === 'params' && expandido && params[i].tipo.k === 'vetor' ? (params[i].tipo as Tipo & { k: 'vetor' }).t : params[i].tipo, t, mapa, this);
        }
      });
      /* Depois as lambdas, que agora sabem o tipo dos parâmetros. */
      let nota = 0;
      let falha: (() => void) | undefined;
      for (let rodada = 0; rodada < 2; rodada++) {
        params.forEach((_, i) => {
          for (const x of argsDe(i)) {
            if (x.e.k !== 'lambda') continue;
            const pt = tipoDoParam(i);
            const sig = assinaturaDeDelegado(semAnul(pt));
            if (!sig || sig.params.some(sp => variaveisLivres(sp).size)) continue;
            const lt = this.tentativa(() => this.lambda(x.e as Expr & { k: 'lambda' }, ctx, pt));
            unificar(params[i].tipo, lt, mapa, this);
          }
        });
      }
      for (let i = 0; i < params.length && !falha; i++) {
        for (const x of argsDe(i)) {
          const pt = tipoDoParam(i);
          let t = tipos.get(x);
          if (!t) {
            if (x.e.k === 'lambda') {
              const sig = assinaturaDeDelegado(semAnul(pt));
              const alvoDelegate = semAnul(pt).k === 'nom' && (semAnul(pt) as Tipo & { k: 'nom' }).nome === 'Delegate';
              if (alvoDelegate) {
                /* `MapGet("/", (int id) => ...)`: a lambda vai com o tipo natural dela, que só
                   existe quando cada parâmetro diz o próprio tipo. */
                if (!x.e.params.every(p => p.t)) {
                  /* Sem tipo nos parâmetros não há tipo natural, e quem sobra é a outra
                     sobrecarga do `MapGet`: a do `RequestDelegate`, que recebe o
                     `HttpContext` e devolve `Task`. */
                  if (x.e.params.length !== 1) {
                    const n = x.e.params.length;
                    falha = () => this.erro(x.e.ini, x.e.fim, 'CS1593', `Delegado "RequestDelegate" não obtém ${n} argumentos`);
                    break;
                  }
                  tipos.set(x, nom('Func', [nom('HttpContext'), tarefa()]));
                }
                continue;
              }
              if (!sig || sig.params.length !== x.e.params.length) {
                const n = args.indexOf(x) + 1;
                falha = () => this.erro(x.e.ini, x.e.fim, 'CS1660', `Não é possível converter expressão lambda em tipo "${descrever(pt)}" porque ele não é um tipo delegado`);
                void n;
                break;
              }
              /* O que a lambda devolve também escolhe a sobrecarga: `m => m.Id` vai para o
                 `Max` de `int`, e `m => m.Id * 1.5` não cabe nele. */
              const lam = x.e;
              if (!lam.async && !ehVoid(sig.ret) && sig.ret.k !== 'var' && !variaveisLivres(sig.ret).size && !sig.params.some(sp => variaveisLivres(sp).size)) {
                const ps = lam.params.map((p, k) => (p.t ? this.tentativa(() => this.resolverTipo(p.t!, ctx)) : sig.params[k]));
                const corpo = this.tentativa(() => this.corpoDeLambda(lam, ps, null, ctx));
                if (!ehVoid(corpo) && corpo.k !== 'dyn' && corpo.k !== 'lambda') {
                  const c = conversao(corpo, sig.ret, this);
                  if (c === 'nenhuma' || c === 'explicita') {
                    falha = () => { this.lambda(lam, ctx, pt); };
                    break;
                  }
                  nota += this.notaDaConversao(corpo, sig.ret, lam.corpo.k === 'bloco' ? lam : lam.corpo as Expr);
                }
              }
              continue;
            }
            t = this.tentativa(() => this.expr(x.e, ctx, pt));
          }
          if (x.declara && !x.declara.t) continue;
          const modo = params[i].modo;
          if ((modo === 'out' || modo === 'ref') && x.modo !== modo) {
            /* No método de extensão, o receptor é o argumento 1. */
            const n = args.indexOf(x) + 1 + (ext ? 1 : 0);
            falha = () => this.erro(x.e.ini, x.e.fim, 'CS1620', MSG.CS1620(n, modo));
            break;
          }
          const c2 = x.e.k === 'num' && x.e.tipo === 'double' && pt.k === 'nom' && (pt.nome === 'decimal' || pt.nome === 'float') ? 'nenhuma' : conversao(t, pt, this);
          if (c2 === 'nenhuma' || c2 === 'explicita') {
            const n = args.indexOf(x) + 1 + (ext ? 1 : 0);
            const tt = t;
            falha = () => this.erro(x.e.ini, x.e.fim, 'CS1503', MSG.CS1503(n, descrever(tt), descrever(pt)));
            break;
          }
          nota += this.notaDaConversao(t, pt, x.e);
        }
      }
      if (expandido) nota += 50;
      /* O receptor do método de extensão também conta: `db.Membros.Where(...)` vai para o
         `Queryable`, que recebe `IQueryable`, e não para o `Enumerable`. */
      if (ext) nota += this.notaDaConversao(ext.t, substituir(m.params[0].tipo, mapa), ext.e);
      const t: Tentativa = { m, mapa, casados, nota, falha, expandido };
      if (falha) melhorFalha ??= t;
      else tentativas.push(t);
    }
    if (!tentativas.length) {
      if (!reportar) return DYN;
      for (const x of args) this.expr(x.e, ctx);
      if (melhorFalha) melhorFalha.falha!();
      else if (faltando) this.erro(ini, ini + nome.length, 'CS7036', MSG.CS7036(faltando.p.nome, this.sigCompleta(faltando.m)));
      else if (ehConstrutor) this.erro(ini, ini + nome.length, 'CS1729', MSG.CS1729(nome, args.length));
      else this.erro(ini, ini + nome.length, 'CS1501', MSG.CS1501(nome, args.length));
      void porQuantidade;
      return DYN;
    }
    tentativas.sort((a, b) => a.nota - b.nota);
    const escolhida = tentativas[0];
    const params = ext ? escolhida.m.params.slice(1) : escolhida.m.params;
    /* Agora de verdade: os argumentos com o tipo do parâmetro escolhido. */
    params.forEach((p, i) => {
      const v = escolhida.casados[i];
      const lst = v === undefined ? [] : Array.isArray(v) ? v : [v];
      for (const x of lst) {
        const base = p.modo === 'params' && escolhida.expandido && p.tipo.k === 'vetor' ? p.tipo.t : p.tipo;
        const pt = substituir(base, escolhida.mapa);
        if (x.declara) {
          const tv = x.declara.t ? this.resolverTipo(x.declara.t, ctx) : pt;
          this.checarNomeLivre(x.declara.nome, x.declara.ini);
          this.escopo.vars.set(x.declara.nome, {
            tipo: tv, atribuida: true, usada: false, recebeu: true, valorConstante: false, ini: x.e.ini, fim: x.e.fim,
            arquivo: this.arquivoAtual, local: true, constante: false, talvezNulo: false,
          });
          this.referencias.set(x.e, { k: 'local', nome: x.declara.nome });
          this.tipoDe.set(x.e, tv);
          continue;
        }
        if (x.modo === 'out' || x.modo === 'ref') {
          this.atribuivel(x.e, ctx, x.modo === 'ref');
          const v2 = this.localDe(x.e);
          if (v2) { v2.atribuida = true; v2.recebeu = true; v2.valorConstante = false; }
          continue;
        }
        const t = this.expr(x.e, ctx, pt);
        this.converter(x.e, t, pt, 'argumento');
        if (!this.anotadoNulo(pt) && !ehDeValor(semAnul(pt), this) && pt.k !== 'dyn' && this.talvezNulo(x.e, t) && !escolhida.m.dono?.biblioteca) {
          if (x.e.k === 'null') this.aviso(x.e.ini, x.e.fim, 'CS8625', AVISO.CS8625());
          else this.aviso(x.e.ini, x.e.fim, 'CS8604', AVISO.CS8604(p.nome, this.sigParaAviso(escolhida.m)));
        }
      }
    });
    this.chamadas.set(e, { m: escolhida.m, args: escolhida.casados, genericos: escolhida.mapa, extensao: ext?.e });
    if (reportar) this.conferirRestricoes(escolhida.m, escolhida.mapa, ini, nome, ctx);
    if (ehConstrutor) return VOID;
    let ret = substituir(escolhida.m.ret, escolhida.mapa);
    /* O genérico que sobrou sem inferência: o compilador pede para escrever. */
    if (variaveisLivres(ret).size && escolhida.m.genericos.length) {
      const livres = [...variaveisLivres(ret)].filter(g => escolhida.m.genericos.includes(g));
      if (livres.length) {
        this.erro(ini, ini + nome.length, 'CS0411', `Os argumentos de tipo do método "${this.sigCompleta(escolhida.m).replace(/\(.*$/, '')}<${escolhida.m.genericos.join(', ')}>(${escolhida.m.params.map(p => descrever(p.tipo)).join(', ')})" não podem ser inferidos com base no uso. Tente especificar explicitamente os argumentos de tipo.`);
        ret = substituir(ret, new Map(livres.map(g => [g, DYN] as [string, Tipo])));
      }
    }
    void alvo;
    return ret;
  }

  /**
   * O `where` do método chamado: `AddScoped<IRepo, Repo>()` com um `Repo` que
   * não implementa `IRepo` não compila — é o CS0311, e é o compilador
   * pegando o registro errado antes de o servidor subir.
   */
  conferirRestricoes(m: MetodoInfo, mapa: Map<string, Tipo>, ini: number, nome: string, ctx: Contexto): void {
    const rs = m.decl?.restricoes ?? {};
    for (const [g, escritos] of Object.entries(rs)) {
      const real = mapa.get(g);
      if (!real || real.k === 'dyn' || variaveisLivres(real).size) continue;
      for (const te of escritos) {
        const lim = te.k === 'nome' && !te.args.length && m.genericos.includes(te.nome)
          ? mapa.get(te.nome)
          : this.tentativa(() => this.resolverTipo(te, ctx));
        if (!lim || lim.k === 'dyn' || variaveisLivres(lim).size) continue;
        const c = conversao(real, lim, this);
        if (c === 'identidade' || c === 'implicita') continue;
        const sig = `${this.sigCompleta(m).replace(/\(.*$/, '')}<${m.genericos.join(', ')}>(${m.params.map(p => descrever(p.tipo)).join(', ')})`;
        this.erro(ini, ini + nome.length, 'CS0311', `O tipo "${descrever(real)}" não pode ser usado como parâmetro de tipo "${g}" no tipo ou método genérico "${sig}". Não há conversão de referência implícita de "${descrever(real)}" em "${descrever(lim)}".`);
        return;
      }
    }
  }

  atribuivelSilencioso(e: Expr, ctx: Contexto): Tipo {
    const v = this.localDe(e) ?? (e.k === 'nome' ? this.escopo.achar(e.nome) : undefined);
    if (v) return v.tipo;
    return this.expr(e, ctx);
  }

  /** O aviso de nulo cita a assinatura com o retorno: `void F(string p)`. */
  sigParaAviso(m: MetodoInfo): string {
    const ps = m.params.map(p => `${descrever(p.tipo)} ${p.nome}`).join(', ');
    const nome = m.construtor ? `${m.dono?.nome}.${m.dono?.nome}` : m.local || !m.dono ? m.nome : `${m.dono.nome}.${m.nome}`;
    return m.construtor ? `${nome}(${ps})` : `${descrever(m.ret)} ${nome}(${ps})`;
  }

  /** A nota de uma conversão: menor é melhor. Idêntico vence numérico, que vence base, que vence `object`. */
  notaDaConversao(de: Tipo, para: Tipo, e: Expr): number {
    if (de.k === 'dyn' || para.k === 'dyn' || para.k === 'var') return 2;
    if (iguais(de, para)) return 0;
    if (e.k === 'lambda') return 0;
    const sd = semAnul(de);
    const sp = semAnul(para);
    if (iguais(sd, sp)) return 1;
    if (sp.k === 'nom' && sp.nome === 'object') return 40;
    if (sd.k === 'nom' && sp.k === 'nom' && ehNumerico(sd) && ehNumerico(sp)) {
      const ordem = ['short', 'int', 'long', 'float', 'double', 'decimal'];
      return 2 + Math.max(0, ordem.indexOf(sp.nome) - ordem.indexOf(sd.nome));
    }
    if (sp.k === 'nom' && this.ehInterface(sp.nome)) return 20;
    return 10 + ancestrais(sd, this).findIndex(a => a.k === 'nom' && sp.k === 'nom' && a.nome === sp.nome);
  }

  /* ── Indexação ── */

  indice(e: Expr & { k: 'indice' }, ctx: Contexto, escrevendo = false): Tipo {
    const t = this.expr(e.alvo, ctx);
    if (!e.seguro) this.desreferenciar(e.alvo, ctx);
    for (const a of e.args) this.expr(a.e, ctx);
    if (t.k === 'dyn') return DYN;
    const s = semAnul(t);
    if (s.k === 'vetor') {
      for (const a of e.args) {
        const ta = this.tipoDe.get(a.e) ?? DYN;
        if (!this.converter(a.e, ta, INT, 'argumento', { i: 0 })) this.erro(a.e.ini, a.e.fim, 'CS0029', MSG.CS0029(descrever(ta), 'int'));
      }
      return e.seguro ? anul(s.t) : s.t;
    }
    for (const { info, mapa } of this.niveis(s)) {
      const ix = info.indexadores[0];
      if (!ix) continue;
      const pt = substituir(ix.params![0].tipo, mapa);
      const a = e.args[0];
      if (a) {
        const ta = this.tipoDe.get(a.e) ?? DYN;
        if (!this.converter(a.e, ta, pt, 'argumento', { i: 0 })) this.erro(a.e.ini, a.e.fim, 'CS1503', MSG.CS1503(1, descrever(ta), descrever(pt)));
      }
      if (escrevendo && !ix.temSet) this.erro(e.ini, e.fim, 'CS0200', MSG.CS0200(`${info.nome}.this[${descrever(pt)}]`));
      const r = substituir(ix.tipo, mapa);
      return e.seguro && !this.anotadoNulo(r) ? anul(r) : r;
    }
    if (s.k === 'tupla' || s.k === 'nom') {
      this.erro(e.ini, e.fim, 'CS0021', MSG.CS0021(descrever(t)));
    }
    return DYN;
  }

  /* ── Criação ── */

  novo(e: Expr & { k: 'novo' }, ctx: Contexto, alvo?: Tipo): Tipo {
    let t: Tipo;
    let iniTipo = e.ini;
    let nomeEscrito = '';
    if (e.t) {
      t = this.resolverTipo(e.t, ctx);
      iniTipo = e.t.ini;
      nomeEscrito = e.t.k === 'nome' ? e.t.nome : descrever(t);
      this.tiposDePadrao.set(e.t, t);
    } else {
      if (!alvo) {
        this.erro(e.ini, e.fim, 'CS8754', `Não há nenhum tipo de destino para "new()"`);
        return DYN;
      }
      t = semAnul(alvo);
      nomeEscrito = descrever(t);
    }
    if (t.k !== 'nom') {
      if (e.init) this.inicializador(e.init, t, ctx);
      return t;
    }
    const info = this.tipos.get(t.nome);
    if (!info) return t;
    if (info.abstrato) {
      this.erro(e.ini, e.fim, 'CS0144', MSG.CS0144(info.nome));
      for (const a of e.args ?? []) this.expr(a.e, ctx);
      return t;
    }
    if (info.estatico) {
      this.erro(e.ini, e.fim, 'CS0712', `Não é possível criar uma instância da classe estática "${info.nome}"`);
      return t;
    }
    this.resolverConstrutor(info, t.args, e.args ?? [], ctx, e, iniTipo, undefined, nomeEscrito);
    if (e.init) this.inicializador(e.init, t, ctx);
    return t;
  }

  resolverConstrutor(info: InfoDeTipo, args: Tipo[], argumentos: Argumento[], ctx: Contexto, e: Expr, ini: number, quem?: 'base' | 'this', nomeEscrito?: string): void {
    const mapa = new Map(info.genericos.map((g, i) => [g, args[i] ?? DYN] as [string, Tipo]));
    const cands = info.construtores.filter(c => !c.estatico).map(m => ({ m, mapa }));
    const fake = e.k === 'novo' ? e : ({ k: 'novo', t: null, args: argumentos, init: null, ini: e.ini, fim: e.fim } as Expr & { k: 'novo' });
    if (fake.k === 'novo' && !fake.args) (fake as { args: Argumento[] | null }).args = argumentos;
    void quem;
    this.resolver(cands, fake as Expr & { k: 'novo' }, ctx, ini, nomeEscrito ?? info.nome, undefined, undefined, true, true);
    const r = this.chamadas.get(fake);
    /* O tipo que não se vê já foi dito; o construtor dele não se diz de novo. */
    if (r && !this.escondidoDeOutroProjeto(info, ctx) && !this.acessivel(info, r.m.acesso, ctx) && !(quem === 'base' && r.m.acesso === 'protected')) {
      this.erro(ini, ini + info.nome.length, 'CS0122', MSG.CS0122(`${info.nome}.${this.sigCurta(r.m)}`));
    }
  }

  inicializador(init: Inicializador, t: Tipo, ctx: Contexto): void {
    switch (init.k) {
      case 'objeto':
        for (const c of init.campos) {
          const r = this.acharMembro(t, c.nome);
          if (!r) {
            this.erro(c.ini, c.ini + c.nome.length, 'CS0117', MSG.CS0117(descrever(t), c.nome));
            this.expr(c.e, ctx);
            continue;
          }
          if (!this.acessivel(r.m.dono, r.m.acesso, ctx)) this.erro(c.ini, c.ini + c.nome.length, 'CS0122', MSG.CS0122(`${r.m.dono.nome}.${c.nome}`));
          else if (r.m.campo ? r.m.somenteLeitura : !r.m.temSet) {
            this.erro(c.ini, c.ini + c.nome.length, 'CS0200', MSG.CS0200(`${r.m.dono.nome}.${c.nome}`));
          } else if (!r.m.campo && !this.acessivel(r.m.dono, r.m.acessoDoSet, ctx)) {
            this.erro(c.ini, c.ini + c.nome.length, 'CS0272', MSG.CS0272(`${r.m.dono.nome}.${c.nome}`));
          }
          r.m.atribuido = true;
          this.valorPara(c.e, r.tipo, ctx, 'membro');
        }
        return;
      case 'colecao': {
        const el = elementoDe(t, this) ?? DYN;
        for (const x of init.itens) this.valorPara(x, el, ctx, 'item');
        return;
      }
      case 'dicionario': {
        const d = comoBase(t, 'Dictionary', this) ?? comoBase(t, 'IDictionary', this);
        const [tk, tv] = d && d.k === 'nom' ? d.args : [DYN, DYN];
        for (const p of init.pares) {
          this.valorPara(p.chave, tk, ctx, 'item');
          this.valorPara(p.valor, tv, ctx, 'item');
        }
      }
    }
  }

  novoVetor(e: Expr & { k: 'novoVetor' }, ctx: Contexto, alvo?: Tipo): Tipo {
    let el: Tipo | undefined;
    if (e.t) el = this.resolverTipo(e.t, ctx);
    else if (alvo && semAnul(alvo).k === 'vetor') el = (semAnul(alvo) as Tipo & { k: 'vetor' }).t;
    if (e.tamanho) this.valorPara(e.tamanho, INT, ctx, 'item');
    if (e.itens) {
      if (el) for (const x of e.itens) this.valorPara(x, el, ctx, 'item');
      else {
        const ts = e.itens.map(x => this.expr(x, ctx));
        el = ts.reduce<Tipo | undefined>((a, b) => (a ? comum(a, b, this) : undefined), ts[0]);
        if (!el) {
          this.erro(e.ini, e.fim, 'CS0826', 'Nenhum tipo mais adequado encontrado para a matriz de tipo implícito');
          el = DYN;
        }
      }
    }
    return { k: 'vetor', t: el ?? DYN };
  }

  /* ── Avisos de nulo das classes ── */

  /**
   * CS8618: a propriedade `string Nome { get; set; }` sem valor e sem
   * construtor que a preencha termina a construção valendo nulo, num tipo que
   * diz que não pode ser nulo. É o aviso que toda primeira classe recebe.
   */
  conferirNulosDoConstrutor(info: InfoDeTipo, d: DeclTipo): void {
    if (d.tipo === 'interface' || d.tipo === 'enum' || info.biblioteca) return;
    const pendentes = [...info.membros.values()].filter(m =>
      !m.estatico && !m.constante && !m.temValor && !m.required && !m.calculada && !m.abstrato
      && (m.campo || (m.decl?.k === 'propriedade' && !(m.decl.get?.corpo) && !m.decl.expr))
      && m.decl && m.tipo.k !== 'dyn' && m.tipo.k !== 'var' && !this.anotadoNulo(m.tipo) && !ehDeValor(m.tipo, this));
    if (!pendentes.length) return;
    const ctors = info.construtores.filter(c => !c.estatico && !c.implicito && !c.primario);
    if (!ctors.length) {
      for (const m of pendentes) this.aviso(m.ini, m.ini + m.nome.length, 'CS8618', AVISO.CS8618(m.campo ? 'campo' : 'propriedade', m.nome));
      return;
    }
    for (const c of ctors) {
      const corpo = c.declCtor?.corpo;
      if (c.declCtor?.encadeado?.quem === 'this') continue;
      const atribuidos = new Set<string>();
      const varrer = (x: unknown): void => {
        if (!x || typeof x !== 'object') return;
        const n = x as { k?: string; op?: string; alvo?: Expr };
        if (n.k === 'atrib' && n.op === '=' && n.alvo) {
          const a = n.alvo;
          if (a.k === 'nome') atribuidos.add(a.nome);
          if (a.k === 'membro' && a.alvo.k === 'this') atribuidos.add(a.nome);
        }
        for (const v of Object.values(x as object)) {
          if (Array.isArray(v)) v.forEach(varrer);
          else if (v && typeof v === 'object') varrer(v);
        }
      };
      varrer(corpo);
      for (const m of pendentes) {
        if (atribuidos.has(m.nome)) continue;
        const ini = c.declCtor!.ini;
        this.arquivoAtual = info.arquivo;
        this.aviso(ini, ini + info.nome.length, 'CS8618', AVISO.CS8618(m.campo ? 'campo' : 'propriedade', m.nome));
      }
    }
  }

  avisosDeCampos(): void {
    for (const info of this.tipos.values()) {
      if (info.biblioteca) continue;
      for (const m of info.membros.values()) {
        if (!m.campo || m.constante || m.atribuido || m.temValor) continue;
        if (m.acesso === 'public' || m.acesso === 'private' || m.acesso === 'internal' || m.acesso === 'protected') {
          this.arquivoAtual = info.arquivo;
          const valor = ehDeValor(m.tipo, this) ? (m.tipo.k === 'nom' && m.tipo.nome === 'bool' ? 'false' : m.tipo.k === 'nom' && ehNumerico(m.tipo) ? '0' : '') : 'null';
          if (valor) this.aviso(m.ini, m.ini + m.nome.length, 'CS0649', AVISO.CS0649(`${info.nome}.${m.nome}`, valor));
        }
      }
    }
  }
}

void ErroAbortar;
void aspas;
void lista;
