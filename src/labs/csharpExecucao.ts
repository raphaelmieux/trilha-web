import type { ArquivoCs, Expr, Instr, Bloco, Argumento, Padrao, Metodo, Construtor, DeclTipo } from './csharpSintaxe';
import { NATIVOS_DO_SISTEMA } from './csharpNativosDoSistema';
import type { ModoDaRede } from './redeExterna';
import type { Analise, InfoDeTipo, MetodoInfo, MembroInfo, ChamadaResolvida, ParamInfo } from './csharpAnalisador';
import { type Tipo, descrever, substituir, ancestrais, nom, NOME_NO_DOTNET, DYN, OBJECT, ehDeValor, semAnul } from './csharpTipos';
import { Car, Dec, textoDeDouble, formatarNumero } from './csharpValores';
import {
  Objeto, Colecao, Dicio, Sequencia, Funcao, TuplaCs, Tarefa, EnumValor, Par, DataCs, Grupo, Construtor$, Ref, ExcecaoCs,
  DoFim, utc, type Valor,
} from './csharpObjetos';

export { Objeto, Colecao, Dicio, Sequencia, Funcao, TuplaCs, Tarefa, EnumValor, Par, DataCs, Grupo, Construtor$, Ref, ExcecaoCs };
export type { Valor };
import { linhaEColuna } from './csharpLexico';
import { NATIVOS, type Nativo } from './csharpNativos';

/**
 * O executor do C# da plataforma: roda a árvore que o analisador aprovou.
 *
 * Ele não decide nada que o compilador já decidiu. Qual sobrecarga cada
 * chamada escolheu, a que membro cada nome se refere, em que tipo cada conta
 * acontece — `7 / 2` é 3 porque a conta é de `int` — vêm da análise. O que
 * só se sabe rodando é dele: o despacho virtual (`pessoa.Papel()` chama o
 * `override` da classe do objeto), a ordem da construção (os inicializadores
 * de campo antes do construtor da mãe, como no C#), as exceções e o que elas
 * escrevem.
 *
 * As exceções escrevem a mensagem do .NET em inglês, mesmo num computador em
 * português: o runtime não é traduzido, só o compilador. É o que o
 * desbravador vai ver no computador do clube, e é por isso que é assim aqui.
 *
 * O `async` roda até o fim na hora da chamada, e a tarefa guarda o resultado
 * ou a exceção — que só estoura no `await`, como no .NET. O que se perde é a
 * intercalação de duas tarefas esperando ao mesmo tempo, que a vereda não
 * ensina.
 */

/* ── Sinais de controle ── */

class Retorno { constructor(public valor: Valor) {} }
class Quebra {}
class Continua {}

export class SemFim extends Error {}

/**
 * O `app.Run()`: o programa para de descer e fica esperando pedidos. Sai
 * pelo topo como uma exceção que ninguém captura, e o servidor a recebe —
 * as variáveis continuam vivas nas lambdas que as rotas guardaram, e o
 * `using` do caminho não descarta nada, porque o programa não acabou.
 */
export class Ouvindo extends Error {}

/** O que o simulador não sabe fazer rodando: sai marcado como limite, e não como erro do programa. */
export class Falha extends Error {}

class Ambiente {
  vars = new Map<string, { v: Valor }>();
  constructor(public pai?: Ambiente) {}
  achar(nome: string): { v: Valor } | undefined {
    return this.vars.get(nome) ?? this.pai?.achar(nome);
  }
  def(nome: string, v: Valor): void { this.vars.set(nome, { v }); }
}

interface Ctx {
  este: Objeto | null;
  tipo: InfoDeTipo | null;
  env: Ambiente;
  arquivo: ArquivoCs;
  /** O método é `async`: o `return` vira o resultado da tarefa. */
  async: boolean;
}

interface Quadro {
  nome: string;
  arquivo: string;
  ini: number;
}

export interface OpcoesDoExecutor {
  entrada?: string[];
  passos?: number;
  /** A pasta do projeto, para a pilha da exceção: `/home/desbravador/Clube`. */
  pasta?: string;
  /** O relógio do `DateTime.Now`, em milissegundos de parede de Brasília. */
  agora?: () => number;
  aleatorio?: () => number;
  /**
   * Corpos a mais, pelo mesmo nome de `NATIVOS`, procurados antes deles: o
   * servidor da CC-BE002 os entrega para o `MapGet` guardar a rota dele.
   */
  nativos?: Record<string, Nativo>;
  /**
   * Os arquivos que o programa lê e escreve pelo `System.IO`, por caminho
   * relativo à pasta do projeto. O que o programa escreveu fica aqui depois —
   * é assim que o log da CC-BE006 sobrevive a parar e subir.
   */
  disco?: Record<string, string>;
  /** As pastas que já existem no disco, mesmo vazias. */
  pastas?: string[];
  /** As variáveis de ambiente do processo, que o `Environment` e o `IConfiguration` leem. */
  env?: Record<string, string>;
  /** Como a internet está para o `HttpClient`. */
  rede?: ModoDaRede;
}

export class Executor {
  saida = '';
  erros = '';
  entrada: string[];
  passos = 0;
  limite: number;
  pilha: Quadro[] = [];
  estaticos = new Map<InfoDeTipo, Map<string, Valor>>();
  iniciando = new Set<InfoDeTipo>();
  arquivos: Map<string, ArquivoCs>;
  pasta: string;
  agora: () => number;
  aleatorio: () => number;
  /** O tipo de cada local declarado, para o `foreach` e o `ToString` do que se guardou como `object`. */
  constructor(public analise: Analise, arquivos: ArquivoCs[], opcoes: OpcoesDoExecutor = {}) {
    this.entrada = [...(opcoes.entrada ?? [])];
    this.limite = opcoes.passos ?? 2_000_000;
    this.arquivos = new Map(arquivos.map(a => [a.nome, a]));
    this.pasta = opcoes.pasta ?? '/home/desbravador/Clube';
    this.agora = opcoes.agora ?? (() => Date.now() - 3 * 3600_000);
    this.aleatorio = opcoes.aleatorio ?? Math.random;
    this.extras = opcoes.nativos ?? {};
    this.disco = new Map(Object.entries(opcoes.disco ?? {}));
    for (const p of opcoes.pastas ?? []) this.pastasCriadas.add(p);
    this.env = { ...(opcoes.env ?? {}) };
    this.rede = opcoes.rede ?? 'normal';
  }

  disco: Map<string, string>;
  /** As pastas criadas pelo `Directory.CreateDirectory`, que podem estar vazias. */
  pastasCriadas = new Set<string>();
  env: Record<string, string>;
  rede: ModoDaRede;

  extras: Record<string, Nativo>;

  /** O corpo pelo nome: primeiro os que o hospedeiro entregou, depois os do .NET. */
  corpoNativo(chave: string): Nativo | undefined {
    return this.extras[chave] ?? NATIVOS[chave] ?? NATIVOS_DO_SISTEMA[chave];
  }

  passo(): void {
    if (++this.passos > this.limite) throw new SemFim();
  }

  escrever(s: string): void { this.saida += s; }

  /* ── Programa ── */

  rodarPrograma(): void {
    const principal = [...this.arquivos.values()].find(a => a.topo.length) ;
    if (principal) {
      const env = new Ambiente();
      env.def('args', new Colecao('Array', [], nom('string')));
      const ctx: Ctx = { este: null, tipo: null, env, arquivo: principal, async: false };
      this.pilha.push({ nome: 'Program.<Main>$(String[] args)', arquivo: principal.nome, ini: 0 });
      try {
        this.blocoDeInstrucoes(principal.topo, ctx, env);
      } catch (e) {
        if (e instanceof Retorno) return;
        throw e;
      } finally {
        this.pilha.pop();
      }
      return;
    }
    for (const t of this.analise.tipos.values()) {
      if (t.biblioteca) continue;
      const main = (t.metodos.get('Main') ?? []).find(m => m.estatico);
      if (main) {
        const args = main.params.length ? [new Colecao('Array', [], nom('string'))] : [];
        const r = this.chamarMetodo(main, null, args, t);
        if (r instanceof Tarefa && r.erro) throw r.erro;
        return;
      }
    }
  }

  /* ── Exceções ── */

  tipoDaBiblioteca(nome: string): InfoDeTipo {
    const t = this.analise.tipos.get(nome);
    if (!t) throw new Falha(`tipo ${nome}`);
    return t;
  }

  /** Lança uma exceção do .NET com a mensagem dele. */
  /** O que o simulador não tem: sai como limite dele, e não como erro do programa. */
  falhaDoSimulador(oQue: string): never {
    throw new Falha(oQue);
  }

  lancar(tipo: string, mensagem?: string, extras: Record<string, Valor> = {}): never {
    const obj = new Objeto(this.tipoDaBiblioteca(tipo));
    if (mensagem !== undefined) obj.campos.set('Message', mensagem);
    for (const [k, v] of Object.entries(extras)) obj.campos.set(k, v);
    throw this.excecao(obj);
  }

  excecao(obj: Objeto): ExcecaoCs {
    if (!obj.pilha) obj.pilha = this.quadrosDaPilha();
    return new ExcecaoCs(obj);
  }

  quadrosDaPilha(): string[] {
    return [...this.pilha].reverse().map(q => {
      const a = this.arquivos.get(q.arquivo);
      const linha = a ? linhaEColuna(a.fonte, q.ini).linha : 0;
      return `   at ${q.nome} in ${this.pasta}/${q.arquivo}:line ${linha}`;
    });
  }

  /** A mensagem que o `Message` devolve quando ninguém escreveu uma. */
  mensagemPadrao(t: InfoDeTipo): string {
    switch (t.nome) {
      case 'Exception': case 'SystemException': return `Exception of type '${t.nomeCompleto}' was thrown.`;
      case 'ArgumentException': return 'Value does not fall within the expected range.';
      case 'ArgumentNullException': return 'Value cannot be null.';
      case 'ArgumentOutOfRangeException': return 'Specified argument was out of the range of valid values.';
      case 'InvalidOperationException': return 'Operation is not valid due to the current state of the object.';
      case 'NotImplementedException': return 'The method or operation is not implemented.';
      case 'NotSupportedException': return 'Specified method is not supported.';
      case 'FormatException': return 'One of the identified items was in an invalid format.';
      case 'NullReferenceException': return 'Object reference not set to an instance of an object.';
      case 'IndexOutOfRangeException': return 'Index was outside the bounds of the array.';
      case 'DivideByZeroException': return 'Attempted to divide by zero.';
      case 'ArithmeticException': return 'Overflow or underflow in the arithmetic operation.';
      case 'OverflowException': return 'Arithmetic operation resulted in an overflow.';
      case 'InvalidCastException': return 'Specified cast is not valid.';
      case 'KeyNotFoundException': return 'The given key was not present in the dictionary.';
      default: return `Exception of type '${t.nomeCompleto}' was thrown.`;
    }
  }

  /** O `Message` de uma exceção: o escrito, mais o parâmetro, como o .NET compõe. */
  mensagemDe(obj: Objeto): string {
    let msg = obj.campos.get('Message') as string | null | undefined;
    if (msg === undefined || msg === null) {
      let t: InfoDeTipo | undefined = obj.tipo;
      while (t && !t.biblioteca) t = t.mae && t.mae.k === 'nom' ? this.analise.tipos.get(t.mae.nome) : undefined;
      msg = t && t.nome !== 'Exception' ? this.mensagemPadrao(t) : `Exception of type '${obj.tipo.nomeCompleto}' was thrown.`;
    }
    const p = obj.campos.get('ParamName');
    if (typeof p === 'string' && p) msg += ` (Parameter '${p}')`;
    return msg;
  }

  /** `Unhandled exception. System.FormatException: The input string 'abc' was not in a correct format.` */
  textoDaExcecao(obj: Objeto): string {
    return `Unhandled exception. ${this.excecaoComoTexto(obj)}`;
  }

  /**
   * O `ToString()` da exceção, como o .NET o monta: a de dentro numa linha
   * própria, depois de ` ---> `, com a pilha dela e o aviso de que ela acabou.
   */
  excecaoComoTexto(obj: Objeto): string {
    /* O `ExternalException` escreve o código de erro dele junto do nome. */
    const codigo = obj.tipo.nome === 'SqliteException' ? ' (0x80004005)' : '';
    let s = `${obj.tipo.nomeCompleto}${codigo}: ${this.mensagemDe(obj)}`;
    const inner = obj.campos.get('InnerException');
    if (inner instanceof Objeto) s += `\n ---> ${this.excecaoComoTexto(inner)}\n   --- End of inner exception stack trace ---`;
    if (obj.pilha?.length) s += `\n${obj.pilha.join('\n')}`;
    return s;
  }

  /* ── Texto dos valores ── */

  /**
   * O `ToString()` de um valor, como o .NET o escreve. O tipo estático, quando
   * se sabe, decide o que o valor sozinho não diz: `float` e `double` são o
   * mesmo número para o JavaScript.
   */
  texto(v: Valor, tipo?: Tipo): string {
    if (v === null || v === undefined) return '';
    if (typeof v === 'string') return v;
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'number') {
      const t = tipo ? semAnul(tipo) : undefined;
      const nome = t && t.k === 'nom' ? t.nome : '';
      if (nome === 'float') return textoDeDouble(v, true);
      if (nome === 'double') return textoDeDouble(v);
      if (['int', 'long', 'short', 'byte', 'uint', 'ulong', 'ushort', 'sbyte'].includes(nome)) return String(v);
      if (Number.isInteger(v) && Math.abs(v) < 1e15 && !Object.is(v, -0)) return String(v);
      return textoDeDouble(v);
    }
    if (v instanceof Car) return v.toString();
    if (v instanceof Dec) return v.texto();
    if (v instanceof EnumValor) return v.nome;
    if (v instanceof TuplaCs) return `(${v.itens.map(x => this.texto(x)).join(', ')})`;
    if (v instanceof Par) return `[${this.texto(v.chave, v.tk)}, ${this.texto(v.valor, v.tv)}]`;
    if (v instanceof DataCs) return this.textoDeData(v, null);
    if (v instanceof Construtor$) return v.texto;
    if (v instanceof Objeto) return this.toStringDe(v);
    if (v instanceof Colecao) {
      if (v.tipo === 'Array') return `${this.nomeDotnet(v.elem)}[]`;
      const ns = v.tipo === 'List' || v.tipo === 'HashSet' || v.tipo === 'Queue' || v.tipo === 'Stack' ? 'System.Collections.Generic.' : '';
      return `${ns}${v.tipo}\`1[${this.nomeDotnet(v.elem)}]`;
    }
    if (v instanceof Dicio) return `System.Collections.Generic.Dictionary\`2[${this.nomeDotnet(v.tk)},${this.nomeDotnet(v.tv)}]`;
    if (v instanceof Sequencia) return v.nomeDotnet;
    if (v instanceof Tarefa) return v.tipo.k === 'nom' && v.tipo.args.length ? `System.Threading.Tasks.Task\`1[${this.nomeDotnet(v.tipo.args[0])}]` : 'System.Threading.Tasks.Task';
    if (v instanceof Funcao) return this.nomeDotnet(v.tipo);
    if (v instanceof Grupo) return 'System.Linq.Grouping`2[' + this.nomeDotnet(v.tk) + ',' + this.nomeDotnet(v.te) + ']';
    return String(v);
  }

  /** O nome do tipo no .NET: `System.Int32`, `Clube.Membro`, `System.Collections.Generic.List\`1[System.Int32]`. */
  nomeDotnet(t: Tipo): string {
    switch (t.k) {
      case 'anul': return ehDeValor(t.t) ? `System.Nullable\`1[${this.nomeDotnet(t.t)}]` : this.nomeDotnet(t.t);
      case 'vetor': return `${this.nomeDotnet(t.t)}[]`;
      case 'tupla': return `System.ValueTuple\`${t.itens.length}[${t.itens.map(x => this.nomeDotnet(x)).join(',')}]`;
      case 'nom': {
        if (NOME_NO_DOTNET[t.nome]) return NOME_NO_DOTNET[t.nome];
        const info = this.analise.tipos.get(t.nome);
        const base = info ? info.nomeCompleto : t.nome;
        if (!t.args.length) return base;
        return `${base}\`${t.args.length}[${t.args.map(x => this.nomeDotnet(x)).join(',')}]`;
      }
      default: return 'System.Object';
    }
  }

  toStringDe(o: Objeto): string {
    const m = this.acharVirtual(o.tipo, 'ToString', 0);
    if (m && !m.dono?.biblioteca) return this.texto(this.chamarMetodo(m, o, [], m.dono!));
    /* O ToString de um tipo da biblioteca que tem corpo: o PathString do pedido. */
    const nativo = this.corpoNativo(`${o.tipo.nome}.ToString`);
    if (nativo) return this.texto(nativo(this, o, [], {} as never));
    if (o.tipo.tipo === 'record' || o.tipo.tipo === 'record struct') return this.textoDeRegistro(o);
    if (this.ehExcecao(o.tipo)) {
      const pilha = o.pilha?.length ? `\n${o.pilha.join('\n')}` : '';
      return `${o.tipo.nomeCompleto}: ${this.mensagemDe(o)}${pilha}`;
    }
    if (o.tipo.nome === '<anonimo>') return `{ ${[...o.campos].map(([k, v]) => `${k} = ${this.texto(v)}`).join(', ')} }`;
    return o.args.length ? this.nomeDotnet(nom(o.tipo.nome, o.args)) : o.tipo.nomeCompleto;
  }

  textoDeRegistro(o: Objeto): string {
    const props: string[] = [];
    for (const nivel of this.cadeia(o.tipo).reverse()) {
      for (const m of nivel.membros.values()) {
        if (m.estatico || m.acesso !== 'public') continue;
        const v = this.lerMembro(o, m);
        props.push(`${m.nome} = ${this.texto(v, m.tipo)}`);
      }
    }
    return props.length ? `${o.tipo.nome} { ${props.join(', ')} }` : `${o.tipo.nome} { }`;
  }

  ehExcecao(t: InfoDeTipo): boolean {
    return this.cadeia(t).some(x => x.nome === 'Exception');
  }

  /** O tipo e as mães dele, do mais derivado ao mais básico. */
  cadeia(t: InfoDeTipo): InfoDeTipo[] {
    const r: InfoDeTipo[] = [];
    let atual: InfoDeTipo | undefined = t;
    while (atual && !r.includes(atual)) {
      r.push(atual);
      atual = atual.mae && atual.mae.k === 'nom' ? this.analise.tipos.get(atual.mae.nome) : undefined;
    }
    return r;
  }

  textoDeData(d: DataCs, formato: string | null): string {
    const x = new Date(d.ms);
    const p = (n: number, t = 2) => String(n).padStart(t, '0');
    const dd = x.getUTCDate(), mm = x.getUTCMonth() + 1, yyyy = x.getUTCFullYear();
    const hh = x.getUTCHours(), mi = x.getUTCMinutes(), ss = x.getUTCSeconds();
    if (!formato && d.soData) return `${p(dd)}/${p(mm)}/${p(yyyy, 4)}`;
    if (!formato) return `${p(dd)}/${p(mm)}/${p(yyyy, 4)} ${p(hh)}:${p(mi)}:${p(ss)}`;
    if (formato === 'd') return `${p(dd)}/${p(mm)}/${p(yyyy, 4)}`;
    if (formato === 't') return `${p(hh)}:${p(mi)}`;
    return formato.replace(/yyyy|yy|MM|dd|HH|mm|ss|d|M/g, t => ({ yyyy: p(yyyy, 4), yy: p(yyyy % 100), MM: p(mm), dd: p(dd), HH: p(hh), mm: p(mi), ss: p(ss), d: String(dd), M: String(mm) })[t]!);
  }

  /** O texto de `{valor:formato}`, de `ToString("F2")` e de `string.Format`. */
  formatar(v: Valor, formato: string | undefined, tipo?: Tipo): string {
    if (!formato) return this.texto(v, tipo);
    if (typeof v === 'number' || v instanceof Dec) {
      const t = tipo ? semAnul(tipo) : undefined;
      const nome = t && t.k === 'nom' ? t.nome : '';
      const inteiro = ['int', 'long', 'short', 'byte', 'uint', 'ulong'].includes(nome) || (!nome && typeof v === 'number' && Number.isInteger(v));
      try {
        return formatarNumero(v, formato, inteiro, nome === 'float');
      } catch {
        this.lancar('FormatException', 'Format specifier was invalid.');
      }
    }
    if (v instanceof DataCs) return this.textoDeData(v, formato);
    return this.texto(v, tipo);
  }

  /** A formatação composta: `"{0} tem {1,3:F1}"`, com `{{` e `}}` escapados. */
  formatoComposto(formato: string, args: Valor[], tipos: (Tipo | undefined)[] = []): string {
    let r = '';
    for (let i = 0; i < formato.length; i++) {
      const c = formato[i];
      if (c === '{' && formato[i + 1] === '{') { r += '{'; i++; continue; }
      if (c === '}' && formato[i + 1] === '}') { r += '}'; i++; continue; }
      if (c === '}') this.lancar('FormatException', 'Input string was not in a correct format.');
      if (c !== '{') { r += c; continue; }
      const fim = formato.indexOf('}', i);
      if (fim < 0) this.lancar('FormatException', 'Input string was not in a correct format.');
      const dentro = formato.slice(i + 1, fim);
      const m = /^\s*(\d+)\s*(?:,\s*(-?\d+))?\s*(?::(.*))?$/.exec(dentro);
      if (!m) this.lancar('FormatException', 'Input string was not in a correct format.');
      const idx = Number(m[1]);
      if (idx >= args.length) this.lancar('FormatException', 'Index (zero based) must be greater than or equal to zero and less than the size of the argument list.');
      r += this.alinhar(this.formatar(args[idx], m[3], tipos[idx]), m[2] ? Number(m[2]) : 0);
      i = fim;
    }
    return r;
  }

  alinhar(s: string, largura: number): string {
    if (largura > 0) return s.padStart(largura);
    if (largura < 0) return s.padEnd(-largura);
    return s;
  }

  /* ── Igualdade e ordem ── */

  iguais(a: Valor, b: Valor): boolean {
    if (a === b) return true;
    if (a === null || b === null || a === undefined || b === undefined) return (a ?? null) === (b ?? null);
    if (typeof a === 'number' && typeof b === 'number') return a === b || (Number.isNaN(a) && Number.isNaN(b));
    if (a instanceof Dec && b instanceof Dec) return a.comparar(b) === 0;
    if (a instanceof Dec && typeof b === 'number') return a.numero === b;
    if (typeof a === 'number' && b instanceof Dec) return a === b.numero;
    if (a instanceof Car && b instanceof Car) return a.cod === b.cod;
    if (a instanceof EnumValor && b instanceof EnumValor) return a.tipo === b.tipo && a.num === b.num;
    if (a instanceof DataCs && b instanceof DataCs) return a.ms === b.ms;
    if (a instanceof TuplaCs && b instanceof TuplaCs) return a.itens.length === b.itens.length && a.itens.every((x, i) => this.iguais(x, b.itens[i]));
    if (a instanceof Par && b instanceof Par) return this.iguais(a.chave, b.chave) && this.iguais(a.valor, b.valor);
    if (a instanceof Objeto && b instanceof Objeto) {
      const eq = this.acharVirtual(a.tipo, 'Equals', 1);
      if (eq && !eq.dono?.biblioteca) return this.chamarMetodo(eq, a, [b], eq.dono!) === true;
      if (a.tipo.tipo === 'record' || a.tipo.tipo === 'record struct' || a.tipo.nome === '<anonimo>') {
        if (a.tipo !== b.tipo) return false;
        return [...a.campos.keys()].every(k => this.iguais(a.campos.get(k), b.campos.get(k)));
      }
    }
    return false;
  }

  /** A chave de um valor no dicionário e no `HashSet`. */
  chave(v: Valor): string {
    if (v === null || v === undefined) return 'null';
    if (typeof v === 'string') return `s:${v}`;
    if (typeof v === 'number') return `n:${v}`;
    if (typeof v === 'boolean') return `b:${v}`;
    if (v instanceof Dec) return `n:${v.numero}`;
    if (v instanceof Car) return `c:${v.cod}`;
    if (v instanceof EnumValor) return `e:${v.tipo.nome}.${v.num}`;
    if (v instanceof DataCs) return `d:${v.ms}`;
    if (v instanceof TuplaCs) return `t:(${v.itens.map(x => this.chave(x)).join(',')})`;
    if (v instanceof Objeto && (v.tipo.tipo === 'record' || v.tipo.nome === '<anonimo>')) {
      return `r:${v.tipo.nome}{${[...v.campos].map(([k, x]) => `${k}=${this.chave(x)}`).join(',')}}`;
    }
    let id = this.ids.get(v as object);
    if (!id) { id = this.proximoId++; this.ids.set(v as object, id); }
    return `o:${id}`;
  }
  ids = new WeakMap<object, number>();
  proximoId = 1;

  /** A comparação do `OrderBy` e do `Sort`: texto pela cultura pt-BR, número pelo valor. */
  comparar(a: Valor, b: Valor): number {
    if (a === null || a === undefined) return b === null || b === undefined ? 0 : -1;
    if (b === null || b === undefined) return 1;
    if (typeof a === 'string' && typeof b === 'string') return COLACAO.compare(a, b);
    if (typeof a === 'number' && typeof b === 'number') return a < b ? -1 : a > b ? 1 : 0;
    if (a instanceof Dec && b instanceof Dec) return a.comparar(b);
    if (a instanceof Car && b instanceof Car) return a.cod - b.cod;
    if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
    if (a instanceof EnumValor && b instanceof EnumValor) return a.num - b.num;
    if (a instanceof DataCs && b instanceof DataCs) return a.ms - b.ms;
    if (a instanceof Objeto) {
      const m = this.acharVirtual(a.tipo, 'CompareTo', 1);
      if (m) return this.chamarMetodo(m, a, [b], m.dono!) as number;
      this.lancar('InvalidOperationException', 'Failed to compare two elements in the array.', {
        InnerException: this.criarExcecao('ArgumentException', 'At least one object must implement IComparable.'),
      });
    }
    return 0;
  }

  criarExcecao(tipo: string, msg: string): Objeto {
    const o = new Objeto(this.tipoDaBiblioteca(tipo));
    o.campos.set('Message', msg);
    return o;
  }

  /** O que se percorre: lista, vetor, dicionário, texto, sequência do LINQ. */
  /** Quem sabe percorrer o que o executor não conhece: a consulta do EF Core, que roda o SQL dela. */
  enumeradores: ((v: Valor) => Valor[] | undefined)[] = [];

  enumerar(v: Valor): Valor[] {
    if (v === null || v === undefined) this.lancar('NullReferenceException');
    for (const f of this.enumeradores) {
      const r = f(v);
      if (r) return r;
    }
    if (v instanceof Colecao) return v.itens;
    if (v instanceof Sequencia) return v.gerar();
    if (v instanceof Dicio) return [...v.mapa.values()].map(x => new Par(x.k, x.v, v.tk, v.tv));
    if (typeof v === 'string') return [...v].map(c => new Car(c.charCodeAt(0)));
    if (v instanceof Grupo) return v.itens;
    if (v instanceof Objeto) {
      /* Coleção escrita por quem estuda: não implementamos `GetEnumerator`. */
      throw new Falha('percorrer um tipo próprio com foreach');
    }
    throw new Falha('percorrer este valor');
  }

  /* ── Conversões ── */

  converter(v: Valor, para: Tipo): Valor {
    if (v === null || v === undefined) return v ?? null;
    const t = semAnul(para);
    if (t.k !== 'nom') return v;
    switch (t.nome) {
      case 'decimal':
        if (typeof v === 'number') return Dec.de(v);
        if (v instanceof Car) return new Dec(BigInt(v.cod), 0);
        return v;
      case 'double':
        if (v instanceof Dec) return v.numero;
        if (v instanceof Car) return v.cod;
        return v;
      case 'float':
        if (v instanceof Dec) return Math.fround(v.numero);
        if (v instanceof Car) return v.cod;
        if (typeof v === 'number') return Math.fround(v);
        return v;
      case 'int': case 'long': case 'short': case 'byte': case 'uint': case 'ulong': case 'ushort': case 'sbyte':
        if (v instanceof Car) return v.cod;
        if (v instanceof EnumValor) return v.num;
        return v;
      case 'char':
        if (typeof v === 'number') return new Car(v & 0xffff);
        return v;
    }
    return v;
  }

  /** O molde explícito: `(int)3.9` trunca, `(Membro)obj` confere. */
  molde(v: Valor, para: Tipo): Valor {
    const t = semAnul(para);
    if (v === null || v === undefined) {
      if (para.k !== 'anul' && ehDeValor(t, this.hier())) this.lancar('NullReferenceException');
      return null;
    }
    if (t.k === 'nom') {
      const info = this.analise.tipos.get(t.nome);
      if (info?.tipo === 'enum') {
        if (typeof v === 'number') return new EnumValor(info, info.valores[v] ?? String(v), v);
        return v;
      }
      switch (t.nome) {
        case 'int': {
          const n = v instanceof Dec ? Math.trunc(v.numero) : v instanceof Car ? v.cod : v instanceof EnumValor ? v.num : typeof v === 'number' ? Math.trunc(v) : null;
          if (n === null) break;
          if (!Number.isFinite(n)) return -2147483648;
          return n | 0;
        }
        case 'long': {
          const n = v instanceof Dec ? Math.trunc(v.numero) : v instanceof Car ? v.cod : v instanceof EnumValor ? v.num : typeof v === 'number' ? Math.trunc(v) : null;
          if (n !== null) return n;
          break;
        }
        case 'double': case 'float': case 'decimal': case 'char': case 'short': case 'byte':
          if (typeof v === 'number' || v instanceof Dec || v instanceof Car) {
            if (t.nome === 'decimal' && typeof v === 'number') return Dec.de(v);
            if (t.nome === 'byte' && typeof v === 'number') return Math.trunc(v) & 0xff;
            if (t.nome === 'short' && typeof v === 'number') return (Math.trunc(v) << 16) >> 16;
            return this.converter(v, t);
          }
          break;
        default:
          if (this.ehDoTipo(v, t)) return v;
      }
      if (t.nome === 'object' || this.ehDoTipo(v, t)) return v;
      this.lancar('InvalidCastException', `Unable to cast object of type '${this.nomeEmTempoDeExecucao(v)}' to type '${this.nomeDotnet(t)}'.`);
    }
    return v;
  }

  hier() {
    const tipos = this.analise.tipos;
    return {
      mae: (n: string) => tipos.get(n)?.mae, interfaces: (n: string) => tipos.get(n)?.interfaces ?? [],
      genericos: (n: string) => tipos.get(n)?.genericos ?? [],
      ehStruct: (n: string) => ['struct', 'record struct', 'enum'].includes(tipos.get(n)?.tipo ?? ''),
      ehInterface: (n: string) => tipos.get(n)?.tipo === 'interface', ehEnum: (n: string) => tipos.get(n)?.tipo === 'enum',
      existe: (n: string) => tipos.has(n),
    };
  }

  nomeEmTempoDeExecucao(v: Valor): string {
    if (typeof v === 'string') return 'System.String';
    if (typeof v === 'boolean') return 'System.Boolean';
    if (typeof v === 'number') return Number.isInteger(v) && Math.abs(v) <= 2147483647 ? 'System.Int32' : 'System.Double';
    if (v instanceof Dec) return 'System.Decimal';
    if (v instanceof Car) return 'System.Char';
    if (v instanceof Objeto) return v.tipo.nomeCompleto;
    return this.texto(v);
  }

  /** O valor é do tipo? É o `is`, o `as`, o molde e o `catch`. */
  ehDoTipo(v: Valor, t: Tipo): boolean {
    if (v === null || v === undefined) return false;
    const s = semAnul(t);
    if (s.k === 'dyn') return true;
    if (s.k !== 'nom') return s.k === 'vetor' ? v instanceof Colecao && v.tipo === 'Array' : true;
    switch (s.nome) {
      case 'object': return true;
      case 'string': return typeof v === 'string';
      case 'bool': return typeof v === 'boolean';
      case 'int': return typeof v === 'number' && Number.isInteger(v) && Math.abs(v) <= 2147483648;
      case 'long': return typeof v === 'number' && Number.isInteger(v);
      case 'double': return typeof v === 'number' && (!Number.isInteger(v) || Math.abs(v) > 2147483648);
      case 'float': return typeof v === 'number';
      case 'decimal': return v instanceof Dec;
      case 'char': return v instanceof Car;
    }
    if (v instanceof Objeto) {
      return v.tipo.nome === s.nome || ancestrais(nom(v.tipo.nome), this.hier()).some(a => a.k === 'nom' && a.nome === s.nome);
    }
    if (v instanceof Colecao) return v.tipo === s.nome || ['IEnumerable', 'IList', 'ICollection', 'IReadOnlyList', 'IReadOnlyCollection'].includes(s.nome);
    if (v instanceof Dicio) return ['Dictionary', 'IDictionary', 'IEnumerable', 'ICollection', 'IReadOnlyCollection'].includes(s.nome);
    if (v instanceof Sequencia) return ['IEnumerable', 'IOrderedEnumerable'].includes(s.nome);
    if (v instanceof EnumValor) return v.tipo.nome === s.nome;
    if (v instanceof DataCs) return s.nome === (v.soData ? 'DateOnly' : 'DateTime');
    if (v instanceof Tarefa) return s.nome === 'Task';
    return false;
  }

  /* ── Membros e despacho ── */

  /** O método que o objeto de fato tem: o `override` mais derivado com o mesmo nome e quantidade de parâmetros. */
  /**
   * O método que o objeto de fato tem. Para um método `virtual`, só o
   * `override` o substitui: o método de mesmo nome sem `override` esconde, e
   * quem chama pelo tipo da mãe continua chegando no dela (é o CS0114). Para
   * a interface, qualquer método público de mesmo nome e parâmetros a cumpre.
   */
  acharVirtual(t: InfoDeTipo, nome: string, aridade: number, modelo?: MetodoInfo, soOverride = false): MetodoInfo | undefined {
    for (const nivel of this.cadeia(t)) {
      const m = (nivel.metodos.get(nome) ?? []).find(x => x.params.length === aridade && !x.abstrato && !x.estatico
        && (!soOverride || x.override || x === modelo)
        && (!modelo || x.params.every((p, i) => descrever(p.tipo) === descrever(modelo.params[i].tipo) || p.tipo.k === 'var' || modelo.params[i].tipo.k === 'var')));
      if (m) return m;
    }
    return undefined;
  }

  acharMembroVirtual(t: InfoDeTipo, nome: string): MembroInfo | undefined {
    for (const nivel of this.cadeia(t)) {
      const m = nivel.membros.get(nome);
      if (m && !m.abstrato) return m;
    }
    return undefined;
  }

  estaticosDe(t: InfoDeTipo): Map<string, Valor> {
    let m = this.estaticos.get(t);
    if (m) return m;
    m = new Map();
    this.estaticos.set(t, m);
    if (!t.biblioteca && !this.iniciando.has(t)) {
      this.iniciando.add(t);
      const arquivo = this.arquivos.get(t.arquivo)!;
      for (const membro of t.membros.values()) {
        if (!membro.estatico) continue;
        m.set(membro.nome, membro.valor ? this.avaliar(membro.valor, this.ctxDoTipo(t, null, arquivo)) : this.padraoDe(membro.tipo));
      }
      const cctor = t.construtores.find(c => c.estatico);
      if (cctor?.declCtor?.corpo) this.chamarMetodo(cctor, null, [], t);
    }
    return m;
  }

  ctxDoTipo(t: InfoDeTipo | null, este: Objeto | null, arquivo: ArquivoCs, env = new Ambiente()): Ctx {
    return { este, tipo: t, env, arquivo, async: false };
  }

  /** O valor padrão de um tipo: `0`, `false`, `null`. */
  padraoDe(t: Tipo): Valor {
    if (t.k === 'anul') return null;
    if (t.k === 'nom') {
      switch (t.nome) {
        case 'int': case 'long': case 'double': case 'float': case 'short': case 'byte': case 'uint': case 'ulong': return 0;
        case 'decimal': return new Dec(0n, 0);
        case 'bool': return false;
        case 'char': return new Car(0);
        case 'DateTime': return new DataCs(utc(1, 0, 1));
        case 'DateOnly': return new DataCs(utc(1, 0, 1), true);
      }
      const info = this.analise.tipos.get(t.nome);
      if (info?.tipo === 'enum') return new EnumValor(info, info.valores[0] ?? '0', 0);
      if (info && (info.tipo === 'struct' || info.tipo === 'record struct') && !info.biblioteca) return this.construir(info, t.args, info.construtores.find(c => c.params.length === 0)!, []);
    }
    if (t.k === 'tupla') return new TuplaCs(t.itens.map(x => this.padraoDe(x)), t.nomes);
    return null;
  }

  lerMembro(o: Valor, m: MembroInfo, base = false): Valor {
    if (m.estatico) {
      if (m.dono.biblioteca) return this.nativo(m.dono, m.nome, 'get')(this, null, [], { m: null, tipos: [] });
      if (m.constante && m.valor) return this.avaliar(m.valor, this.ctxDoTipo(m.dono, null, this.arquivos.get(m.dono.arquivo)!));
      /* A propriedade estática com corpo roda o corpo a cada leitura:
         `public static List<Saida> Saidas => new() { ... }` monta uma lista nova. */
      const decl = m.decl;
      if (decl && decl.k === 'propriedade' && (decl.expr || decl.get?.corpo)) {
        const arq = this.arquivos.get(m.arquivo)!;
        this.pilha.push({ nome: `${m.dono.nomeCompleto}.get_${m.nome}()`, arquivo: m.arquivo, ini: decl.ini });
        try {
          const ctx = this.ctxDoTipo(m.dono, null, arq);
          if (decl.expr) return this.avaliar(decl.expr, ctx);
          return this.rodarCorpo(decl.get!.corpo!, ctx);
        } finally {
          this.pilha.pop();
        }
      }
      return this.estaticosDe(m.dono).get(m.nome) ?? null;
    }
    /* `int?` nulo responde `HasValue` sem estourar: é um valor, e não uma referência. */
    if (m.dono.nome === 'Nullable') return this.nativo(m.dono, m.nome, 'get')(this, o, [], { m: null, tipos: [] });
    if (o === null || o === undefined) this.lancar('NullReferenceException');
    if (o instanceof Objeto && !m.dono.biblioteca) {
      const efetivo = base || !(m.virtual || m.abstrato || m.override) ? m : this.acharMembroVirtual(o.tipo, m.nome) ?? m;
      const decl = efetivo.decl;
      if (decl && decl.k === 'propriedade' && (decl.expr || decl.get?.corpo)) {
        const arq = this.arquivos.get(efetivo.arquivo)!;
        this.pilha.push({ nome: `${efetivo.dono.nomeCompleto}.get_${efetivo.nome}()`, arquivo: efetivo.arquivo, ini: decl.ini });
        try {
          const ctx = this.ctxDoTipo(efetivo.dono, o, arq);
          if (decl.expr) return this.avaliar(decl.expr, ctx);
          return this.rodarCorpo(decl.get!.corpo!, ctx);
        } finally {
          this.pilha.pop();
        }
      }
      return o.campos.has(efetivo.nome) ? o.campos.get(efetivo.nome) : this.padraoDe(efetivo.tipo);
    }
    if (o instanceof Objeto && o.campos.has(m.nome) && m.dono.biblioteca && !(o.tipo.biblioteca && this.temNativo(m.dono, m.nome, 'get'))) {
      if (m.nome === 'Message' && this.ehExcecao(o.tipo)) return this.mensagemDe(o);
      return o.campos.get(m.nome);
    }
    return this.nativo(m.dono, m.nome, 'get', o)(this, o, [], { m: null, tipos: [] });
  }

  escreverMembro(o: Valor, m: MembroInfo, v: Valor): void {
    if (m.estatico) {
      this.estaticosDe(m.dono).set(m.nome, v);
      return;
    }
    if (o === null || o === undefined) this.lancar('NullReferenceException');
    if (o instanceof Objeto) {
      const efetivo = !(m.virtual || m.abstrato || m.override) ? m : this.acharMembroVirtual(o.tipo, m.nome) ?? m;
      const decl = efetivo.decl;
      if (decl && decl.k === 'propriedade' && decl.set?.corpo) {
        const arq = this.arquivos.get(efetivo.arquivo)!;
        const env = new Ambiente();
        env.def('value', v);
        this.pilha.push({ nome: `${efetivo.dono.nomeCompleto}.set_${efetivo.nome}(${this.nomeCurtoDotnet(efetivo.tipo)} value)`, arquivo: efetivo.arquivo, ini: decl.ini });
        try {
          this.rodarCorpo(decl.set.corpo, this.ctxDoTipo(efetivo.dono, o, arq, env));
        } finally {
          this.pilha.pop();
        }
        return;
      }
      /* A propriedade da biblioteca que tem corpo guarda onde o corpo manda:
         o StatusCode da resposta mora na resposta, e não no objeto. */
      if (efetivo.dono.biblioteca && this.temNativo(o.tipo, efetivo.nome, 'set')) {
        this.nativo(o.tipo, efetivo.nome, 'set')(this, o, [v], { m: null, tipos: [] });
        return;
      }
      o.campos.set(efetivo.nome, v);
      return;
    }
    this.nativo(m.dono, m.nome, 'set')(this, o, [v], { m: null, tipos: [] });
  }

  /* ── Nativos ── */

  temNativo(dono: InfoDeTipo, nome: string, sufixo: string): boolean {
    for (const nivel of this.cadeia(dono)) if (this.corpoNativo(`${nivel.nome}.${nome}${sufixo ? '.' + sufixo : ''}`)) return true;
    return false;
  }

  /**
   * O tipo da biblioteca que o valor de fato é. A chamada pode ter sido
   * resolvida pela interface (`IList<T>.Add`, `IEnumerable<T>`), e o corpo
   * mora no tipo concreto.
   */
  donoDoValor(v: Valor): InfoDeTipo | undefined {
    const t = this.analise.tipos;
    if (v instanceof Colecao) return t.get(v.tipo === 'Array' ? 'List' : v.tipo);
    if (v instanceof Dicio) return t.get('Dictionary');
    if (typeof v === 'string') return t.get('string');
    if (typeof v === 'number') return t.get(Number.isInteger(v) ? 'int' : 'double');
    if (typeof v === 'boolean') return t.get('bool');
    if (v instanceof Dec) return t.get('decimal');
    if (v instanceof Car) return t.get('char');
    if (v instanceof Grupo) return t.get('IGrouping');
    if (v instanceof Construtor$) return t.get('StringBuilder');
    if (v instanceof Tarefa) return t.get('Task');
    if (v instanceof DataCs) return t.get(v.soData ? 'DateOnly' : 'DateTime');
    if (v instanceof Par) return t.get('KeyValuePair');
    return undefined;
  }

  nativo(dono: InfoDeTipo, nome: string, sufixo = '', este?: Valor): Nativo {
    const doValor = este === undefined ? undefined : this.donoDoValor(este);
    if (doValor) {
      const f = this.corpoNativo(`${doValor.nome}.${nome}${sufixo ? '.' + sufixo : ''}`);
      if (f) return f;
    }
    for (const nivel of this.cadeia(dono)) {
      const f = this.corpoNativo(`${nivel.nome}.${nome}${sufixo ? '.' + sufixo : ''}`);
      if (f) return f;
    }
    if (nome === 'GetType' || nome === 'GetHashCode' || nome === 'Equals' || nome === 'ToString') {
      const f = NATIVOS[`object.${nome}`];
      if (f) return f;
    }
    throw new Falha(`${dono.nome}.${nome}`);
  }

  /* ── Chamadas ── */

  /** Os argumentos na ordem dos parâmetros: o `params` vira vetor, e o que falta vale o padrão. */
  argumentos(r: ChamadaResolvida, ctx: Ctx): { valores: Valor[]; tipos: (Tipo | undefined)[] } {
    const params = r.extensao ? r.m.params.slice(1) : r.m.params;
    const valores: Valor[] = [];
    const tipos: (Tipo | undefined)[] = [];
    params.forEach((p: ParamInfo, i: number) => {
      const a = r.args[i];
      if (a === undefined) {
        valores.push(p.modo === 'params' ? new Colecao('Array', [], p.tipo.k === 'vetor' ? p.tipo.t : DYN) : p.padrao ? this.avaliar(p.padrao, ctx) : this.padraoDe(p.tipo));
        tipos.push(p.tipo);
        return;
      }
      if (Array.isArray(a)) {
        const el = p.tipo.k === 'vetor' ? substituir(p.tipo.t, r.genericos) : DYN;
        valores.push(new Colecao('Array', a.map(x => this.avaliar(x.e, ctx)), el));
        tipos.push({ k: 'vetor', t: el });
        return;
      }
      if (a.modo === 'out' || a.modo === 'ref') {
        valores.push(this.referencia(a, ctx));
        tipos.push(this.analise.tipoDe.get(a.e));
        return;
      }
      valores.push(this.avaliar(a.e, ctx));
      tipos.push(this.analise.tipoDe.get(a.e));
    });
    if (r.extensao) {
      valores.unshift(this.avaliar(r.extensao, ctx));
      tipos.unshift(this.analise.tipoDe.get(r.extensao));
    }
    return { valores, tipos };
  }

  /** O `out var n` e o `ref x`: o método escreve direto na variável de quem chamou. */
  referencia(a: Argumento, ctx: Ctx): Ref {
    if (a.declara) {
      ctx.env.def(a.declara.nome, null);
      const cel = ctx.env.vars.get(a.declara.nome)!;
      return new Ref(() => cel.v, v => { cel.v = v; });
    }
    const e = a.e;
    if (e.k === 'nome' && e.nome === '_') return new Ref(() => null, () => {});
    const ref = this.analise.referencias.get(e);
    if (ref?.k === 'local') {
      const cel = ctx.env.achar(ref.nome)!;
      return new Ref(() => cel.v, v => { cel.v = v; });
    }
    return new Ref(() => this.avaliar(e, ctx), v => this.atribuir(e, v, ctx));
  }

  /** Chama um método: o do programa roda o corpo; o da biblioteca chama o nativo. */
  chamarMetodo(m: MetodoInfo, este: Valor, args: Valor[], tipoDoDono: InfoDeTipo | null, extra: { tipos?: (Tipo | undefined)[]; ret?: Tipo; genericos?: Map<string, Tipo>; expr?: Expr } = {}): Valor {
    const decl = m.decl;
    if (m.dono?.biblioteca || (!decl && !m.declCtor && !m.local)) {
      const dono = m.dono ?? tipoDoDono!;
      return this.nativo(este instanceof Objeto && !m.estatico && !dono.biblioteca ? este.tipo : dono, m.nome, '', m.estatico ? undefined : este)(this, este, args, { m, tipos: extra.tipos ?? [], ret: extra.ret, genericos: extra.genericos });
    }
    if (!decl?.corpo) throw new Falha(`o corpo de ${m.nome}`);
    const arq = this.arquivos.get(m.arquivo)!;
    const env = new Ambiente(m.local ? this.fechamentos.get(m) : undefined);
    m.params.forEach((p, i) => {
      if (p.modo === 'out' || p.modo === 'ref') {
        const r = args[i] as Ref;
        env.vars.set(p.nome, { get v() { return r.ler(); }, set v(x) { r.escrever(x); } });
      } else env.def(p.nome, args[i]);
    });
    const ctx: Ctx = { este: m.estatico ? null : (este as Objeto | null), tipo: m.dono ?? tipoDoDono, env, arquivo: arq, async: m.async };
    /* O método de corpo de expressão (`=> ...`) não tem instrução que mova a linha: o quadro fica na linha da expressão, e não na do atributo em cima dele. */
    const corpo = decl.corpo as { k?: string; ini?: number } | null;
    const iniDoQuadro = corpo && corpo.k !== 'bloco' && typeof corpo.ini === 'number' ? corpo.ini : decl.ini;
    this.pilha.push({ nome: this.nomeDoQuadro(m), arquivo: m.arquivo, ini: iniDoQuadro });
    if (this.pilha.length > 4000) {
      this.pilha.pop();
      throw new RangeError('pilha');
    }
    try {
      const r = this.rodarCorpo(decl.corpo, ctx);
      return m.async ? new Tarefa(r, null, m.ret) : r;
    } catch (e) {
      if (m.async && e instanceof ExcecaoCs) return new Tarefa(null, e, m.ret);
      throw e;
    } finally {
      this.pilha.pop();
    }
  }

  fechamentos = new Map<MetodoInfo, Ambiente>();

  /** O nome do quadro da pilha, como o .NET o escreve: `Clube.Conta.Sacar(Decimal valor)`. */
  nomeDoQuadro(m: MetodoInfo): string {
    const ps = m.params.map(p => `${this.nomeCurtoDotnet(p.tipo)} ${p.nome}`).join(', ');
    if (m.local) {
      const ordem = [...this.analise.funcoesLocais.values()].filter(x => x.arquivo === m.arquivo).indexOf(m);
      return `Program.<<Main>$>g__${m.nome}|0_${Math.max(ordem, 0)}(${ps})`;
    }
    if (m.construtor) return `${m.dono!.nomeCompleto}..ctor(${ps})`;
    return `${m.dono!.nomeCompleto}.${m.nome}(${ps})`;
  }

  nomeCurtoDotnet(t: Tipo): string {
    const n = this.nomeDotnet(t);
    return n.startsWith('System.') && !n.includes('`') ? n.slice(7) : n.replace(/^System\.Collections\.Generic\./, '');
  }

  rodarCorpo(corpo: Bloco | Expr, ctx: Ctx): Valor {
    if (corpo.k === 'bloco') {
      try {
        this.blocoDeInstrucoes(corpo.corpo, ctx, new Ambiente(ctx.env));
      } catch (e) {
        if (e instanceof Retorno) return e.valor;
        throw e;
      }
      return undefined;
    }
    return this.avaliar(corpo, ctx);
  }

  /* ── Objetos ── */

  /** `new Membro(...)`: os campos com o padrão, depois a cadeia de construtores. */
  construir(info: InfoDeTipo, args: Tipo[], ctor: MetodoInfo, valores: Valor[], este?: Objeto): Objeto {
    const o = este ?? new Objeto(info, args);
    if (!este) {
      for (const nivel of this.cadeia(info)) {
        if (nivel.biblioteca) continue;
        for (const m of nivel.membros.values()) {
          if (m.estatico || m.calculada) continue;
          if (!o.campos.has(m.nome)) o.campos.set(m.nome, this.padraoDe(m.tipo));
        }
      }
    }
    this.executarConstrutor(info, ctor, valores, o);
    return o;
  }

  executarConstrutor(info: InfoDeTipo, ctor: MetodoInfo, valores: Valor[], o: Objeto): void {
    if (info.biblioteca) {
      this.nativo(info, '.ctor')(this, o, valores, { m: ctor, tipos: [] });
      return;
    }
    const arq = this.arquivos.get(info.arquivo)!;
    const env = new Ambiente();
    ctor.params.forEach((p, i) => env.def(p.nome, valores[i]));
    const ctx: Ctx = { este: o, tipo: info, env, arquivo: arq, async: false };
    const decl = ctor.declCtor;
    this.pilha.push({ nome: this.nomeDoQuadro(ctor), arquivo: info.arquivo, ini: decl?.ini ?? info.decl?.ini ?? 0 });
    try {
      if (decl?.encadeado?.quem === 'this') {
        const r = this.analise.chamadas.get(this.encadeados(decl));
        if (r) this.executarConstrutor(info, r.m, this.argumentos(r, ctx).valores, o);
      } else {
        /* Os inicializadores de campo rodam antes do construtor da mãe, como no C#. */
        this.inicializarCampos(info, o, arq);
        if (ctor.primario && (info.tipo === 'record' || info.tipo === 'record struct')) {
          ctor.params.forEach((p, i) => o.campos.set(p.nome, valores[i]));
        }
        const mae = info.mae && info.mae.k === 'nom' ? this.analise.tipos.get(info.mae.nome) : undefined;
        if (mae && mae.nome !== 'object') {
          const fake = decl?.encadeado ? this.encadeados(decl) : ctor.primario && info.decl?.argsDaBase ? this.encadeadoDoPrimario(info.decl) : null;
          const r = fake ? this.analise.chamadas.get(fake) : undefined;
          if (r) this.executarConstrutor(mae, r.m, this.argumentos(r, ctx).valores, o);
          else {
            const vazio = mae.construtores.find(c => c.params.every(p => p.temPadrao)) ?? mae.construtores[0];
            if (vazio) this.executarConstrutor(mae, vazio, vazio.params.map(p => (p.padrao ? this.avaliar(p.padrao, ctx) : this.padraoDe(p.tipo))), o);
          }
        }
      }
      if (decl?.corpo) this.rodarCorpo(decl.corpo, ctx);
    } finally {
      this.pilha.pop();
    }
  }

  /* O analisador grava a chamada do `: base(...)` num nó que ele mesmo montou; achamos pelo intervalo. */
  encadeados(decl: Construtor): Expr {
    for (const k of this.analise.chamadas.keys()) {
      if (k.k === 'novo' && !k.t && k.args === decl.encadeado!.args) return k;
    }
    return { k: 'novo', t: null, args: decl.encadeado!.args, init: null, ini: decl.encadeado!.ini, fim: decl.encadeado!.ini };
  }

  encadeadoDoPrimario(d: DeclTipo): Expr | null {
    for (const k of this.analise.chamadas.keys()) {
      if (k.k === 'novo' && !k.t && k.args === d.argsDaBase) return k;
    }
    return null;
  }

  inicializarCampos(info: InfoDeTipo, o: Objeto, arq: ArquivoCs): void {
    for (const m of info.membros.values()) {
      if (m.estatico || !m.valor) continue;
      const v = this.avaliar(m.valor, this.ctxDoTipo(info, o, arq));
      o.campos.set(m.nome, this.analise.conversoes.has(m.valor) ? this.converter(v, this.analise.conversoes.get(m.valor)!) : v);
    }
  }

  /* ── Instruções ── */

  blocoDeInstrucoes(corpo: Instr[], ctx: Ctx, env: Ambiente): void {
    const c = { ...ctx, env };
    /* As funções locais valem no bloco inteiro, e enxergam as variáveis dele. */
    for (const i of corpo) {
      if (i.k !== 'funcao') continue;
      const mi = this.analise.funcoesLocais.get(i.f);
      if (mi) this.fechamentos.set(mi, env);
    }
    /* `using var x = ...;`: o `Dispose` roda no fim do bloco, na ordem inversa. */
    const usados: Valor[] = [];
    let ouvindo = false;
    try {
      for (const i of corpo) {
        this.instrucao(i, c);
        if (i.k === 'var' && i.using) for (const d of i.decl) usados.push(env.vars.get(d.nome)?.v);
      }
    } catch (e) {
      ouvindo = e instanceof Ouvindo;
      throw e;
    } finally {
      if (!ouvindo) this.descartar(usados);
    }
  }

  /** Chama o `Dispose` de cada recurso, do último para o primeiro, como o `using` do C#. */
  descartar(recursos: Valor[]): void {
    for (const v of [...recursos].reverse()) {
      if (!(v instanceof Objeto)) continue;
      if (v.tipo.biblioteca) {
        const f = this.corpoNativo(`${v.tipo.nome}.Dispose`);
        if (f) f(this, v, [], { m: null, tipos: [] });
        continue;
      }
      const m = this.acharVirtual(v.tipo, 'Dispose', 0);
      if (m) this.chamarMetodo(m, v, [], v.tipo);
    }
  }

  marcar(ini: number): void {
    const q = this.pilha[this.pilha.length - 1];
    if (q) q.ini = ini;
  }

  instrucao(i: Instr, ctx: Ctx): void {
    this.passo();
    if (i.k !== 'bloco') this.marcar(i.ini);
    switch (i.k) {
      case 'bloco': this.blocoDeInstrucoes(i.corpo, ctx, new Ambiente(ctx.env)); return;
      case 'vazia': case 'funcao': return;
      case 'desconstroi': this.desconstruir(this.avaliar(i.e, ctx), i.nomes.map(n => n.nome), ctx.env); return;
      case 'expr': this.avaliar(i.e, ctx); return;
      case 'var':
        for (const d of i.decl) {
          const v = d.e ? this.avaliarConvertido(d.e, ctx) : undefined;
          ctx.env.def(d.nome, v === undefined ? null : v);
        }
        return;
      case 'if':
        if (this.verdade(this.avaliar(i.c, ctx))) this.instrucao(i.entao, { ...ctx, env: new Ambiente(ctx.env) });
        else if (i.senao) this.instrucao(i.senao, { ...ctx, env: new Ambiente(ctx.env) });
        return;
      case 'while':
        while (this.verdade(this.avaliar(i.c, ctx))) {
          this.passo();
          try { this.instrucao(i.corpo, { ...ctx, env: new Ambiente(ctx.env) }); } catch (e) {
            if (e instanceof Quebra) break;
            if (e instanceof Continua) continue;
            throw e;
          }
        }
        return;
      case 'do':
        do {
          this.passo();
          try { this.instrucao(i.corpo, { ...ctx, env: new Ambiente(ctx.env) }); } catch (e) {
            if (e instanceof Quebra) break;
            if (e instanceof Continua) continue;
            throw e;
          }
        } while (this.verdade(this.avaliar(i.c, ctx)));
        return;
      case 'for': {
        const env = new Ambiente(ctx.env);
        const c = { ...ctx, env };
        for (const x of i.init) this.instrucao(x, c);
        while (!i.c || this.verdade(this.avaliar(i.c, c))) {
          this.passo();
          try { this.instrucao(i.corpo, { ...c, env: new Ambiente(env) }); } catch (e) {
            if (e instanceof Quebra) break;
            if (!(e instanceof Continua)) throw e;
          }
          for (const p of i.passo) this.avaliar(p, c);
        }
        return;
      }
      case 'foreach': {
        const fonte = this.avaliar(i.e, ctx);
        const itens = this.enumerar(fonte);
        const versao = fonte instanceof Colecao || fonte instanceof Dicio ? fonte.versao : -1;
        const alvo = i.t ? this.analise.tiposDePadrao.get(i.t) : undefined;
        for (const x of [...itens]) {
          this.passo();
          const env = new Ambiente(ctx.env);
          if (i.desconstroi) this.desconstruir(x, i.desconstroi.map(n => n.nome), env);
          else env.def(i.nome, alvo ? this.molde(x, alvo) : x);
          try { this.instrucao(i.corpo, { ...ctx, env }); } catch (e) {
            if (e instanceof Quebra) break;
            if (!(e instanceof Continua)) throw e;
          }
          if ((fonte instanceof Colecao || fonte instanceof Dicio) && fonte.versao !== versao) {
            this.marcar(i.ini);
            this.lancar('InvalidOperationException', 'Collection was modified; enumeration operation may not execute.');
          }
        }
        return;
      }
      case 'switch': {
        const v = this.avaliar(i.e, ctx);
        const env = new Ambiente(ctx.env);
        let escolhida = i.secoes.findIndex(s => s.rotulos.some(r => r !== 'default' && this.casa(r.p, v, { ...ctx, env }) && (!r.quando || this.verdade(this.avaliar(r.quando, { ...ctx, env })))));
        if (escolhida < 0) escolhida = i.secoes.findIndex(s => s.rotulos.includes('default'));
        if (escolhida < 0) return;
        try {
          for (const x of i.secoes[escolhida].corpo) this.instrucao(x, { ...ctx, env });
        } catch (e) {
          if (!(e instanceof Quebra)) throw e;
        }
        return;
      }
      case 'break': throw new Quebra();
      case 'continue': throw new Continua();
      case 'return': throw new Retorno(i.e ? this.avaliarConvertido(i.e, ctx) : undefined);
      case 'throw': {
        if (!i.e) {
          const atual = this.capturadas[this.capturadas.length - 1];
          if (atual) throw atual;
          throw new Falha('throw fora do catch');
        }
        this.lancarValor(this.avaliar(i.e, ctx));
        return;
      }
      case 'try': {
        try {
          this.instrucao(i.corpo, ctx);
        } catch (e) {
          if (!(e instanceof ExcecaoCs)) throw e;
          let tratada = false;
          for (const c of i.catches) {
            const tipo = c.t ? this.analise.tiposDePadrao.get(c.t) : nom('Exception');
            if (tipo && !this.ehDoTipo(e.obj, tipo)) continue;
            const env = new Ambiente(ctx.env);
            if (c.nome) env.def(c.nome, e.obj);
            if (c.quando && !this.verdade(this.avaliar(c.quando, { ...ctx, env }))) continue;
            tratada = true;
            this.capturadas.push(e);
            try {
              this.blocoDeInstrucoes(c.corpo.corpo, { ...ctx, env }, env);
            } finally {
              this.capturadas.pop();
            }
            break;
          }
          if (!tratada) throw e;
        } finally {
          if (i.finally) this.instrucao(i.finally, ctx);
        }
        return;
      }
      case 'using': {
        const env = new Ambiente(ctx.env);
        let recursos: Valor[];
        if (i.recurso.k === 'var') {
          this.instrucao(i.recurso, { ...ctx, env });
          recursos = i.recurso.decl.map(d => env.vars.get(d.nome)?.v);
        } else recursos = [this.avaliar((i.recurso as Instr & { k: 'expr' }).e, { ...ctx, env })];
        let ouvindo = false;
        try {
          this.instrucao(i.corpo, { ...ctx, env });
        } catch (e) {
          ouvindo = e instanceof Ouvindo;
          throw e;
        } finally {
          if (!ouvindo) this.descartar(recursos);
        }
        return;
      }
    }
  }

  capturadas: ExcecaoCs[] = [];

  desconstruir(v: Valor, nomes: string[], env: Ambiente): void {
    const partes = v instanceof TuplaCs ? v.itens : v instanceof Par ? [v.chave, v.valor] : null;
    if (!partes) throw new Falha('desconstruir este valor');
    nomes.forEach((n, k) => { if (n !== '_') env.def(n, partes[k]); });
  }

  lancarValor(v: Valor): never {
    if (!(v instanceof Objeto)) this.lancar('NullReferenceException');
    v.pilha = this.quadrosDaPilha();
    throw new ExcecaoCs(v);
  }

  verdade(v: Valor): boolean { return v === true; }

  avaliarConvertido(e: Expr, ctx: Ctx): Valor {
    return this.avaliar(e, ctx);
  }

  /* ── Expressões ── */

  /** O valor de uma expressão solta, sem método em volta: o argumento de um atributo, como o `[InlineData(1, 2)]`. */
  avaliarSolto(e: Expr, arquivo: string): Valor {
    const a = this.arquivos.get(arquivo);
    if (!a) throw new Falha(`o arquivo ${arquivo}`);
    return this.avaliar(e, { este: null, tipo: null, env: new Ambiente(), arquivo: a, async: false });
  }

  avaliar(e: Expr, ctx: Ctx): Valor {
    const v = this.avaliar0(e, ctx);
    const c = this.analise.conversoes.get(e);
    return c ? this.converter(v, c) : v;
  }

  avaliar0(e: Expr, ctx: Ctx): Valor {
    switch (e.k) {
      case 'num': {
        const t = e.tipo;
        const txt = e.v;
        if (t === 'decimal') return Dec.de(txt.replace(/[mM]$/, ''));
        if (t === 'int' || t === 'long' || t === 'uint' || t === 'ulong') {
          if (/^0[xX]/.test(txt)) return parseInt(txt.slice(2), 16);
          if (/^0[bB]/.test(txt)) return parseInt(txt.slice(2), 2);
          return Number(txt);
        }
        const n = Number(txt.replace(/[dDfF]$/, ''));
        return t === 'float' ? Math.fround(n) : n;
      }
      case 'texto': return e.v;
      case 'char': return new Car(e.v.charCodeAt(0));
      case 'bool': return e.v;
      case 'null': return null;
      case 'default': {
        const t = this.analise.tipoDe.get(e);
        return t ? this.padraoDe(t) : null;
      }
      case 'nameof': return e.nome;
      case 'typeof': return this.tipoComoValor(this.analise.tiposDePadrao.get(e.t) ?? DYN);
      case 'paren': return this.avaliar(e.e, ctx);
      case 'this': return ctx.este;
      case 'base': return ctx.este;
      case 'interp': {
        let s = '';
        for (const p of e.partes) {
          if (typeof p === 'string') { s += p; continue; }
          const v = this.avaliar(p.e, ctx);
          const t = this.analise.tipoDe.get(p.e);
          const txt = this.formatar(v, p.formato, t);
          s += p.alinhamento ? this.alinhar(txt, Number(this.avaliar(p.alinhamento, ctx))) : txt;
        }
        return s;
      }
      case 'nome': return this.lerNome(e, ctx);
      case 'membro': return this.lerAcesso(e, ctx);
      case 'chamada': return this.chamada(e, ctx);
      case 'indice': return this.lerIndice(e, ctx);
      case 'novo': return this.novo(e, ctx);
      case 'with': {
        const o = this.avaliar(e.e, ctx);
        if (!(o instanceof Objeto)) throw new Falha('o with deste valor');
        const copia = new Objeto(o.tipo, o.args);
        for (const [k, v] of o.campos) copia.campos.set(k, v);
        this.inicializar(copia, e.init, ctx, nom(o.tipo.nome, o.args));
        return copia;
      }
      case 'novoVetor': {
        const t = this.analise.tipoDe.get(e);
        const el = t && t.k === 'vetor' ? t.t : DYN;
        if (e.itens) return new Colecao('Array', e.itens.map(x => this.avaliar(x, ctx)), el);
        const n = Number(this.avaliar(e.tamanho!, ctx));
        if (n < 0) this.lancar('OverflowException', 'Arithmetic operation resulted in an overflow.');
        return new Colecao('Array', Array.from({ length: n }, () => this.padraoDe(el)), el);
      }
      case 'anonimo': {
        const o = new Objeto(this.anonimo());
        o.tiposDosCampos = new Map();
        for (const c of e.campos) {
          o.campos.set(c.nome, this.avaliar(c.e, ctx));
          o.tiposDosCampos.set(c.nome, this.analise.tipoDe.get(c.e) ?? DYN);
        }
        return o;
      }
      case 'colecao': {
        const t = this.analise.tipoDe.get(e) ?? DYN;
        const itens = e.itens.map(x => this.avaliar(x, ctx));
        const s = semAnul(t);
        if (s.k === 'vetor') return new Colecao('Array', itens, s.t);
        if (s.k === 'nom' && s.nome === 'HashSet') {
          const c = new Colecao('HashSet', [], s.args[0] ?? DYN);
          for (const x of itens) if (!c.itens.some(y => this.iguais(x, y))) c.itens.push(x);
          return c;
        }
        return new Colecao('List', itens, s.k === 'nom' ? s.args[0] ?? DYN : DYN);
      }
      case 'lambda': return this.criarLambda(e, ctx);
      case 'unario': return this.unario(e, ctx);
      case 'posfixo': {
        if (e.op === '!') return this.avaliar(e.e, ctx);
        const antes = this.avaliar(e.e, ctx);
        this.atribuir(e.e, this.incrementar(antes, e.op === '++' ? 1 : -1, this.analise.operacoes.get(e)), ctx);
        return antes;
      }
      case 'binario': return this.binario(e, ctx);
      case 'atrib': return this.atribuicao(e, ctx);
      case 'cond': return this.verdade(this.avaliar(e.c, ctx)) ? this.avaliar(e.a, ctx) : this.avaliar(e.b, ctx);
      case 'is': return this.casa(e.p, this.avaliar(e.e, ctx), ctx);
      case 'as': {
        const v = this.avaliar(e.e, ctx);
        const t = this.analise.tiposDePadrao.get(e.t);
        return t && this.ehDoTipo(v, t) ? v : null;
      }
      case 'cast': {
        const v = this.avaliar(e.e, ctx);
        return this.molde(v, this.analise.tiposDePadrao.get(e.t) ?? DYN);
      }
      case 'switch': {
        const v = this.avaliar(e.e, ctx);
        for (const b of e.bracos) {
          const env = new Ambiente(ctx.env);
          if (this.casa(b.p, v, { ...ctx, env }) && (!b.quando || this.verdade(this.avaliar(b.quando, { ...ctx, env })))) {
            return this.avaliar(b.r, { ...ctx, env });
          }
        }
        this.lancar('SwitchExpressionException' in Object ? 'InvalidOperationException' : 'InvalidOperationException', `Non-exhaustive switch expression failed to match its input.`);
        return null;
      }
      case 'await': {
        const t = this.avaliar(e.e, ctx);
        if (t instanceof Tarefa) {
          if (t.erro) throw t.erro;
          return t.valor;
        }
        return t;
      }
      case 'throw': this.lancarValor(this.avaliar(e.e, ctx)); return null;
      case 'tupla': return new TuplaCs(e.itens.map(x => this.avaliar(x.e, ctx)), e.itens.map(x => x.nome));
      case 'tipoPre': return null;
    }
  }

  anonimoInfo: InfoDeTipo | null = null;
  anonimo(): InfoDeTipo {
    if (!this.anonimoInfo) {
      const o = this.analise.tipos.get('object')!;
      this.anonimoInfo = { ...o, nome: '<anonimo>', nomeCompleto: '<>f__AnonymousType0', biblioteca: false, membros: new Map(), metodos: new Map(), mae: OBJECT };
    }
    return this.anonimoInfo;
  }

  tipoComoValor(t: Tipo): Valor {
    const o = new Objeto(this.tipoDaBiblioteca('Type'));
    const nome = this.nomeDotnet(t);
    o.campos.set('FullName', nome);
    o.campos.set('Name', nome.split('.').pop());
    return o;
  }

  lerNome(e: Expr & { k: 'nome' }, ctx: Ctx): Valor {
    const ref = this.analise.referencias.get(e);
    if (!ref || ref.k === 'local') {
      const cel = ctx.env.achar(e.nome);
      if (cel) return cel.v;
      if (!ref) throw new Falha(`o nome ${e.nome}`);
    }
    if (ref.k === 'membro') return this.lerMembro(ctx.este, ref.m);
    if (ref.k === 'metodo') {
      const m = ref.ms[0];
      return new Funcao(args => this.chamarMetodo(m, m.estatico ? null : ctx.este, args, ctx.tipo), this.analise.tipoDe.get(e) ?? DYN);
    }
    if (ref.k === 'enum') {
      const i = ref.t.valores.indexOf(ref.nome);
      return new EnumValor(ref.t, ref.nome, this.valorDoEnum(ref.t, ref.nome, i));
    }
    return null;
  }

  valorDoEnum(t: InfoDeTipo, nome: string, i: number): number {
    const d = t.decl;
    if (!d) return i;
    let atual = -1;
    for (const v of d.valores) {
      atual = v.valor ? Number(this.avaliar(v.valor, this.ctxDoTipo(t, null, this.arquivos.get(t.arquivo)!))) : atual + 1;
      if (v.nome === nome) return atual;
    }
    return i;
  }

  lerAcesso(e: Expr & { k: 'membro' }, ctx: Ctx): Valor {
    const ref = this.analise.referencias.get(e);
    if (ref?.k === 'enum') return new EnumValor(ref.t, ref.nome, this.valorDoEnum(ref.t, ref.nome, ref.t.valores.indexOf(ref.nome)));
    if (ref?.k === 'membro') {
      if (ref.m.estatico) return this.lerMembro(null, ref.m);
      const alvo = this.avaliar(e.alvo, ctx);
      if (e.seguro && (alvo === null || alvo === undefined)) return null;
      if ((alvo === null || alvo === undefined) && ref.m.dono.nome !== 'Nullable') this.lancar('NullReferenceException');
      if (alvo instanceof TuplaCs) {
        const i = alvo.nomes.indexOf(e.nome);
        const m = /^Item(\d+)$/.exec(e.nome);
        return alvo.itens[i >= 0 ? i : m ? Number(m[1]) - 1 : 0];
      }
      if (alvo instanceof Objeto && alvo.tipo.nome === '<anonimo>') return alvo.campos.get(e.nome);
      return this.lerMembro(alvo, ref.m, e.alvo.k === 'base');
    }
    if (ref?.k === 'metodo') {
      const alvo = this.avaliar(e.alvo, ctx);
      const m = ref.ms[0];
      return new Funcao(args => this.chamarMetodo(m, alvo, args, m.dono ?? null), this.analise.tipoDe.get(e) ?? DYN);
    }
    throw new Falha(`o membro ${e.nome}`);
  }

  lerIndice(e: Expr & { k: 'indice' }, ctx: Ctx): Valor {
    const alvo = this.avaliar(e.alvo, ctx);
    if (e.seguro && (alvo === null || alvo === undefined)) return null;
    const i = this.avaliar(e.args[0].e, ctx);
    return this.indiceDe(alvo, i);
  }

  /** O `^n` vira posição: o tamanho menos `n`. */
  posicao(alvo: Valor, i: Valor): Valor {
    if (!(i instanceof DoFim)) return i;
    const tam = typeof alvo === 'string' ? alvo.length : alvo instanceof Colecao ? alvo.itens.length : 0;
    return tam - i.n;
  }

  indiceDe(alvo: Valor, i0: Valor): Valor {
    if (alvo === null || alvo === undefined) this.lancar('NullReferenceException');
    const i = this.posicao(alvo, i0);
    if (typeof alvo === 'string') {
      const n = i as number;
      if (n < 0 || n >= alvo.length) this.lancar('IndexOutOfRangeException');
      return new Car(alvo.charCodeAt(n));
    }
    if (alvo instanceof Colecao) {
      const n = i as number;
      if (n < 0 || n >= alvo.itens.length) {
        if (alvo.tipo === 'Array') this.lancar('IndexOutOfRangeException');
        this.lancar('ArgumentOutOfRangeException', 'Index was out of range. Must be non-negative and less than the size of the collection.', { ParamName: 'index' });
      }
      return alvo.itens[n];
    }
    if (alvo instanceof Dicio) {
      const x = alvo.mapa.get(this.chave(i));
      if (!x) this.lancar('KeyNotFoundException', `The given key '${this.texto(i, alvo.tk)}' was not present in the dictionary.`);
      return x.v;
    }
    if (alvo instanceof Objeto && alvo.tipo.biblioteca) {
      const f = this.corpoNativo(`${alvo.tipo.nome}.this.get`);
      if (f) return f(this, alvo, [i], { m: null, tipos: [] });
    }
    if (alvo instanceof Objeto) {
      const ix = this.cadeia(alvo.tipo).flatMap(t => t.indexadores)[0];
      const decl = ix?.decl;
      if (decl && decl.k === 'propriedade' && decl.params) {
        const env = new Ambiente();
        env.def(decl.params[0].nome, i);
        const ctx = this.ctxDoTipo(ix.dono, alvo, this.arquivos.get(ix.dono.arquivo)!, env);
        if (decl.expr) return this.avaliar(decl.expr, ctx);
        if (decl.get?.corpo) return this.rodarCorpo(decl.get.corpo, ctx);
      }
    }
    throw new Falha('este indexador');
  }

  escreverIndice(alvo: Valor, i0: Valor, v: Valor): void {
    if (alvo === null || alvo === undefined) this.lancar('NullReferenceException');
    const i = this.posicao(alvo, i0);
    if (alvo instanceof Colecao) {
      const n = i as number;
      if (n < 0 || n >= alvo.itens.length) {
        if (alvo.tipo === 'Array') this.lancar('IndexOutOfRangeException');
        this.lancar('ArgumentOutOfRangeException', 'Index was out of range. Must be non-negative and less than the size of the collection.', { ParamName: 'index' });
      }
      alvo.itens[n] = v;
      if (alvo.tipo !== 'Array') alvo.versao++;
      return;
    }
    if (alvo instanceof Dicio) {
      const k = this.chave(i);
      if (!alvo.mapa.has(k)) alvo.versao++;
      alvo.mapa.set(k, { k: i, v });
      return;
    }
    if (alvo instanceof Objeto) {
      const ix = this.cadeia(alvo.tipo).flatMap(t => t.indexadores)[0];
      const decl = ix?.decl;
      if (decl && decl.k === 'propriedade' && decl.params && decl.set?.corpo) {
        const env = new Ambiente();
        env.def(decl.params[0].nome, i);
        env.def('value', v);
        this.rodarCorpo(decl.set.corpo, this.ctxDoTipo(ix.dono, alvo, this.arquivos.get(ix.dono.arquivo)!, env));
        return;
      }
    }
    throw new Falha('este indexador');
  }

  chamada(e: Expr & { k: 'chamada' }, ctx: Ctx): Valor {
    const r = this.analise.chamadas.get(e);
    const a = e.alvo;
    if (!r) {
      /* Delegado guardado num local, num campo ou numa propriedade. */
      const f = this.avaliar(a, ctx);
      if (f === null || f === undefined) this.lancar('NullReferenceException');
      if (!(f instanceof Funcao)) throw new Falha('chamar este valor');
      return f.chamar(e.args.map(x => this.avaliar(x.e, ctx)));
    }
    const { valores, tipos } = this.argumentos(r, ctx);
    const ret = this.analise.tipoDe.get(e);
    const extra = { tipos, ret, genericos: r.genericos, expr: e };
    if (r.extensao) {
      const alvo = valores[0];
      if (a.k === 'membro' && a.seguro && (alvo === null || alvo === undefined)) return null;
      return this.chamarMetodo(r.m, null, valores, r.m.dono ?? null, extra);
    }
    if (r.m.estatico || r.m.local) return this.chamarMetodo(r.m, null, valores, r.m.dono ?? ctx.tipo, extra);
    /* De instância: o receptor, e o despacho virtual pelo tipo dele. */
    let alvo: Valor;
    let ehBase = false;
    if (a.k === 'membro') {
      ehBase = a.alvo.k === 'base';
      alvo = this.avaliar(a.alvo, ctx);
      if (a.seguro && (alvo === null || alvo === undefined)) return null;
    } else alvo = ctx.este;
    if ((alvo === null || alvo === undefined) && r.m.dono?.nome !== 'Nullable') this.lancar('NullReferenceException');
    let m = r.m;
    if (alvo instanceof Objeto && !ehBase && (m.virtual || m.abstrato || m.override || m.dono?.tipo === 'interface')) {
      m = this.acharVirtual(alvo.tipo, m.nome, m.params.length, r.m, m.dono?.tipo !== 'interface') ?? m;
    }
    return this.chamarMetodo(m, alvo, valores, m.dono ?? null, extra);
  }

  novo(e: Expr & { k: 'novo' }, ctx: Ctx): Valor {
    const t = semAnul(this.analise.tipoDe.get(e) ?? DYN);
    const r = this.analise.chamadas.get(e);
    if (t.k !== 'nom') {
      if (t.k === 'tupla') return this.padraoDe(t);
      throw new Falha('criar este tipo');
    }
    const info = this.analise.tipos.get(t.nome)!;
    const { valores, tipos } = r ? this.argumentos(r, ctx) : { valores: [], tipos: [] };
    let o: Valor;
    if (info.biblioteca) {
      o = this.nativo(info, '.new')(this, null, valores, { m: r?.m ?? null, tipos, ret: t });
    } else {
      this.marcar(e.ini);
      o = this.construir(info, t.args, r!.m, valores);
    }
    if (e.init) this.inicializar(o, e.init, ctx, t);
    return o;
  }

  inicializar(o: Valor, init: NonNullable<(Expr & { k: 'novo' })['init']>, ctx: Ctx, t: Tipo): void {
    switch (init.k) {
      case 'objeto':
        for (const c of init.campos) {
          const m = this.membroDe(t, c.nome);
          if (!m) throw new Falha(`o membro ${c.nome}`);
          if (c.e.k === 'novo' && !c.e.t && !c.e.args && c.e.init) {
            /* `Endereco = { Rua = "..." }`: preenche o objeto que já existe. */
            const atual = this.lerMembro(o, m);
            this.inicializar(atual, c.e.init, ctx, m.tipo);
            continue;
          }
          this.escreverMembro(o, m, this.avaliar(c.e, ctx));
        }
        return;
      case 'colecao': {
        for (const x of init.itens) {
          const v = this.avaliar(x, ctx);
          if (o instanceof Colecao) {
            if (o.tipo === 'HashSet') { if (!o.itens.some(y => this.iguais(v, y))) o.itens.push(v); }
            else o.itens.push(v);
          } else if (o instanceof Objeto) {
            const add = this.acharVirtual(o.tipo, 'Add', 1);
            if (add) this.chamarMetodo(add, o, [v], o.tipo);
          }
        }
        return;
      }
      case 'dicionario':
        for (const p of init.pares) {
          const k = this.avaliar(p.chave, ctx);
          const v = this.avaliar(p.valor, ctx);
          if (o instanceof Dicio) {
            /* `{ ["a"] = 1 }` é o indexador: a chave repetida escreve por cima, sem erro. */
            o.mapa.set(this.chave(k), { k, v });
          }
        }
    }
  }

  membroDe(t: Tipo, nome: string): MembroInfo | undefined {
    if (t.k !== 'nom') return undefined;
    const info = this.analise.tipos.get(t.nome);
    if (!info) return undefined;
    for (const nivel of this.cadeia(info)) {
      const m = nivel.membros.get(nome);
      if (m) return m;
    }
    return undefined;
  }

  criarLambda(e: Expr & { k: 'lambda' }, ctx: Ctx): Funcao {
    const t = this.analise.tipoDe.get(e) ?? DYN;
    const f = new Funcao(args => {
      const env = new Ambiente(ctx.env);
      e.params.forEach((p, i) => env.def(p.nome, args[i] === undefined && p.padrao ? this.avaliar(p.padrao, ctx) : args[i]));
      const c = { ...ctx, env, async: e.async };
      try {
        const r = e.corpo.k === 'bloco' ? this.rodarCorpo(e.corpo, c) : this.avaliar(e.corpo, c);
        return e.async ? new Tarefa(r, null, t) : r;
      } catch (err) {
        if (e.async && err instanceof ExcecaoCs) return new Tarefa(null, err, t);
        throw err;
      }
    }, t);
    f.lambda = e;
    f.contexto = ctx;
    return f;
  }

  /* ── Padrões ── */

  casa(p: Padrao, v: Valor, ctx: Ctx): boolean {
    switch (p.k) {
      case 'descarte': return true;
      case 'var': ctx.env.def(p.nome, v); return true;
      case 'constante': {
        const t = this.analise.tiposDePadrao.get(p);
        if (t) return this.ehDoTipo(v, t);
        const c = this.avaliar(p.e, ctx);
        return this.iguais(v, c);
      }
      case 'tipo': {
        const t = this.analise.tiposDePadrao.get(p) ?? DYN;
        if (!this.ehDoTipo(v, t)) return false;
        if (p.nome) ctx.env.def(p.nome, v);
        return true;
      }
      case 'relacional': {
        if (v === null || v === undefined) return false;
        const c = this.comparar(v, this.avaliar(p.e, ctx));
        return p.op === '<' ? c < 0 : p.op === '<=' ? c <= 0 : p.op === '>' ? c > 0 : c >= 0;
      }
      case 'nao': return !this.casa(p.p, v, ctx);
      case 'e': return this.casa(p.a, v, ctx) && this.casa(p.b, v, ctx);
      case 'ou': return this.casa(p.a, v, ctx) || this.casa(p.b, v, ctx);
      case 'propriedades': {
        if (v === null || v === undefined) return false;
        const t = this.analise.tiposDePadrao.get(p);
        if (t && !this.ehDoTipo(v, t)) return false;
        for (const c of p.campos) {
          const m = v instanceof Objeto ? this.acharMembroVirtual(v.tipo, c.nome) ?? this.membroDe(nom(v.tipo.nome), c.nome) : undefined;
          const x = v instanceof Objeto && m ? this.lerMembro(v, m) : typeof v === 'string' && c.nome === 'Length' ? v.length : v instanceof Colecao && c.nome === 'Count' ? v.itens.length : undefined;
          if (!this.casa(c.p, x, ctx)) return false;
        }
        if (p.nome) ctx.env.def(p.nome, v);
        return true;
      }
    }
  }

  /* ── Operadores ── */

  incrementar(v: Valor, d: number, op: Tipo | undefined): Valor {
    if (v instanceof Dec) return v.mais(Dec.de(d));
    if (v instanceof Car) return new Car((v.cod + d) & 0xffff);
    const n = (v as number) + d;
    if (op && op.k === 'nom' && op.nome === 'int') return n | 0;
    if (op && op.k === 'nom' && op.nome === 'float') return Math.fround(n);
    return n;
  }

  unario(e: Expr & { k: 'unario' }, ctx: Ctx): Valor {
    if (e.op === '++' || e.op === '--') {
      const novo = this.incrementar(this.avaliar(e.e, ctx), e.op === '++' ? 1 : -1, this.analise.operacoes.get(e));
      this.atribuir(e.e, novo, ctx);
      return novo;
    }
    const v = this.avaliar(e.e, ctx);
    if (v === null || v === undefined) return null;
    switch (e.op) {
      case '!': return !v;
      case '-':
        if (v instanceof Dec) return v.negativo();
        if (this.ehOp(e, 'int')) return (-(v as number)) | 0;
        return -(v as number);
      case '+': return v;
      case '~': return ~(v as number);
      case '^': return new DoFim(v as number);
    }
    return v;
  }

  ehOp(e: Expr, nome: string): boolean {
    const t = this.analise.operacoes.get(e);
    return !!t && t.k === 'nom' && t.nome === nome;
  }

  binario(e: Expr & { k: 'binario' }, ctx: Ctx): Valor {
    if (e.op === '&&') return this.verdade(this.avaliar(e.a, ctx)) && this.verdade(this.avaliar(e.b, ctx));
    if (e.op === '||') return this.verdade(this.avaliar(e.a, ctx)) || this.verdade(this.avaliar(e.b, ctx));
    if (e.op === '??') {
      const a = this.avaliar(e.a, ctx);
      return a === null || a === undefined ? this.avaliar(e.b, ctx) : a;
    }
    const a = this.avaliar(e.a, ctx);
    const b = this.avaliar(e.b, ctx);
    return this.conta(e.op, a, b, this.analise.operacoes.get(e), this.analise.tipoDe.get(e.a), this.analise.tipoDe.get(e.b));
  }

  conta(op: string, a: Valor, b: Valor, tipo: Tipo | undefined, ta?: Tipo, tb?: Tipo): Valor {
    const nome = tipo && tipo.k === 'nom' ? tipo.nome : '';
    if (op === '==' || op === '!=') {
      let igual: boolean;
      if (nome === 'object' && a instanceof Objeto && b instanceof Objeto && !(a.tipo.tipo === 'record' || a.tipo.tipo === 'record struct')) igual = a === b;
      else if (nome === 'string' || typeof a === 'string' || typeof b === 'string') igual = (a ?? null) === (b ?? null);
      else igual = this.iguais(a, b);
      return op === '==' ? igual : !igual;
    }
    if (nome === 'string') return this.texto(a, ta) + this.texto(b, tb);
    /* Conta com `int?` nulo dá nulo; comparação com nulo dá falso. */
    if (a === null || a === undefined || b === null || b === undefined) return ['<', '>', '<=', '>='].includes(op) ? false : null;
    if (['<', '>', '<=', '>='].includes(op)) {
      const c = a instanceof Dec || b instanceof Dec
        ? (a instanceof Dec ? a : Dec.de(a as number)).comparar(b instanceof Dec ? b : Dec.de(b as number))
        : this.comparar(a, b);
      if (typeof a === 'number' && typeof b === 'number' && (Number.isNaN(a) || Number.isNaN(b))) return false;
      return op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
    }
    if (nome === 'bool') {
      if (op === '&') return a && b;
      if (op === '|') return a || b;
      if (op === '^') return a !== b;
    }
    if (nome === 'decimal') {
      const x = a instanceof Dec ? a : Dec.de(a as number);
      const y = b instanceof Dec ? b : Dec.de(b as number);
      switch (op) {
        case '+': return x.mais(y);
        case '-': return x.menos(y);
        case '*': return x.vezes(y);
        case '/':
          if (y.coef === 0n) this.lancar('DivideByZeroException');
          return x.dividido(y);
        case '%':
          if (y.coef === 0n) this.lancar('DivideByZeroException');
          return x.resto(y);
      }
    }
    if (nome === 'DateTime' && a instanceof DataCs && b instanceof DataCs && op === '-') {
      const o = new Objeto(this.tipoDaBiblioteca('TimeSpan'));
      o.campos.set('ms', a.ms - b.ms);
      return o;
    }
    const x = a instanceof Car ? a.cod : a as number;
    const y = b instanceof Car ? b.cod : b as number;
    const inteiro = ['int', 'long', 'short', 'byte', 'uint', 'ulong'].includes(nome);
    let r: number;
    switch (op) {
      case '+': r = x + y; break;
      case '-': r = x - y; break;
      case '*': r = nome === 'int' ? Math.imul(x, y) : x * y; break;
      case '/':
        if (inteiro) {
          if (y === 0) this.lancar('DivideByZeroException');
          r = Math.trunc(x / y);
        } else r = x / y;
        break;
      case '%':
        if (inteiro && y === 0) this.lancar('DivideByZeroException');
        r = x % y;
        break;
      case '&': r = x & y; break;
      case '|': r = x | y; break;
      case '^': r = x ^ y; break;
      case '<<': r = x << y; break;
      case '>>': r = x >> y; break;
      default: throw new Falha(`o operador ${op}`);
    }
    if (nome === 'int') return r | 0;
    if (nome === 'float') return Math.fround(r);
    return r;
  }

  /* ── Atribuição ── */

  atribuicao(e: Expr & { k: 'atrib' }, ctx: Ctx): Valor {
    if (e.op === '=') {
      const v = this.avaliar(e.e, ctx);
      this.atribuir(e.alvo, v, ctx);
      return v;
    }
    if (e.op === '??=') {
      const atual = this.avaliar(e.alvo, ctx);
      if (atual !== null && atual !== undefined) return atual;
      const v = this.avaliar(e.e, ctx);
      this.atribuir(e.alvo, v, ctx);
      return v;
    }
    const atual = this.avaliar(e.alvo, ctx);
    const v = this.avaliar(e.e, ctx);
    const op = e.op.slice(0, -1);
    const tipo = this.analise.operacoes.get(e);
    let r = this.conta(op, this.converter(atual, tipo ?? DYN), v, tipo, this.analise.tipoDe.get(e.alvo), this.analise.tipoDe.get(e.e));
    /* `x += 2.5` num `int`: a conta é de `double`, e volta truncada. */
    const destino = this.analise.tipoDe.get(e.alvo);
    if (destino && tipo && descrever(semAnul(destino)) !== descrever(tipo)) r = this.molde(r, semAnul(destino));
    this.atribuir(e.alvo, r, ctx);
    return r;
  }

  atribuir(alvo: Expr, v: Valor, ctx: Ctx): void {
    const a = alvo.k === 'paren' ? alvo.e : alvo;
    if (a.k === 'nome') {
      if (a.nome === '_' && !ctx.env.achar('_')) return;
      const ref = this.analise.referencias.get(a);
      if (!ref || ref.k === 'local') {
        const cel = ctx.env.achar(a.nome);
        if (cel) { cel.v = v; return; }
      }
      if (ref?.k === 'membro') {
        this.escreverMembro(ref.m.estatico ? null : ctx.este, ref.m, v);
        return;
      }
      throw new Falha(`atribuir a ${a.nome}`);
    }
    if (a.k === 'membro') {
      const ref = this.analise.referencias.get(a);
      if (ref?.k !== 'membro') throw new Falha(`atribuir a ${a.nome}`);
      if (ref.m.estatico) { this.escreverMembro(null, ref.m, v); return; }
      const o = this.avaliar(a.alvo, ctx);
      if (a.seguro && (o === null || o === undefined)) return;
      if (o instanceof TuplaCs) {
        const i = o.nomes.indexOf(a.nome);
        const m = /^Item(\d+)$/.exec(a.nome);
        o.itens[i >= 0 ? i : m ? Number(m[1]) - 1 : 0] = v;
        return;
      }
      this.escreverMembro(o, ref.m, v);
      return;
    }
    if (a.k === 'indice') {
      const o = this.avaliar(a.alvo, ctx);
      const i = this.avaliar(a.args[0].e, ctx);
      this.escreverIndice(o, i, v);
      return;
    }
    if (a.k === 'tupla') {
      if (!(v instanceof TuplaCs)) throw new Falha('desconstruir este valor');
      a.itens.forEach((x, i) => this.atribuir(x.e, v.itens[i], ctx));
      return;
    }
    throw new Falha('atribuir a esta expressão');
  }

  /* ── Entrada ── */

  lerLinha(): string | null {
    const l = this.entrada.shift();
    return l === undefined ? null : l;
  }
}

const COLACAO = new Intl.Collator('pt-BR');

void ({} as Metodo);
