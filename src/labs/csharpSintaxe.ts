import { lerPecas, ErroDeLeitura, type Peca, type ParteInterpolada } from './csharpLexico';

/**
 * A sintaxe do C# da plataforma: a árvore que o analisador confere e o
 * executor roda.
 *
 * É o pedaço da linguagem que a CC-BE002 ensina, e não a linguagem inteira:
 * instruções de topo no `Program.cs`, classes, registros e interfaces com
 * propriedades e métodos, herança, exceções, genéricos, funções anônimas, o
 * LINQ das listas, `async` e `await`, e os padrões do `is` e do `switch`. O
 * que fica de fora é recusado como **limite do simulador**, em português, e
 * não com uma mensagem inventada de compilador — é a regra das três
 * linguagens anteriores.
 *
 * Cada nó guarda `ini` e `fim`, o trecho do arquivo de onde saiu: é daí que
 * a mensagem tira a linha e a coluna, e a do `dotnet build` aponta o começo
 * do trecho.
 */

/* ── Tipos escritos ───────────────────────────────────────────────────── */

export type TipoEscrito =
  | { k: 'nome'; nome: string; args: TipoEscrito[]; ini: number; fim: number }
  | { k: 'anulavel'; t: TipoEscrito; ini: number; fim: number }
  | { k: 'vetor'; t: TipoEscrito; ini: number; fim: number }
  | { k: 'tupla'; itens: { t: TipoEscrito; nome: string | null }[]; ini: number; fim: number };

/* ── Expressões ───────────────────────────────────────────────────────── */

export type Expr =
  | { k: 'num'; v: string; tipo: 'int' | 'long' | 'double' | 'float' | 'decimal' | 'uint' | 'ulong'; ini: number; fim: number }
  | { k: 'texto'; v: string; ini: number; fim: number }
  | { k: 'interp'; partes: (string | { e: Expr; alinhamento?: Expr; formato?: string })[]; ini: number; fim: number }
  | { k: 'char'; v: string; ini: number; fim: number }
  | { k: 'bool'; v: boolean; ini: number; fim: number }
  | { k: 'null'; ini: number; fim: number }
  | { k: 'default'; t: TipoEscrito | null; ini: number; fim: number }
  | { k: 'nome'; nome: string; args: TipoEscrito[] | null; ini: number; fim: number }
  | { k: 'tipoPre'; nome: string; ini: number; fim: number }
  | { k: 'this'; ini: number; fim: number }
  | { k: 'base'; ini: number; fim: number }
  | { k: 'membro'; alvo: Expr; nome: string; args: TipoEscrito[] | null; seguro: boolean; ini: number; fim: number; iniNome: number }
  | { k: 'chamada'; alvo: Expr; args: Argumento[]; ini: number; fim: number }
  | { k: 'indice'; alvo: Expr; args: Argumento[]; seguro: boolean; ini: number; fim: number }
  | { k: 'novo'; t: TipoEscrito | null; args: Argumento[] | null; init: Inicializador | null; ini: number; fim: number }
  | { k: 'novoVetor'; t: TipoEscrito | null; tamanho: Expr | null; itens: Expr[] | null; ini: number; fim: number }
  | { k: 'anonimo'; campos: { nome: string; e: Expr; ini: number }[]; ini: number; fim: number }
  /** `membro with { Nome = "Bia" }`: a cópia do registro com o que muda. */
  | { k: 'with'; e: Expr; init: Inicializador & { k: 'objeto' }; ini: number; fim: number }
  | { k: 'colecao'; itens: Expr[]; ini: number; fim: number }
  | { k: 'lambda'; params: ParamLambda[]; corpo: Expr | Bloco; async: boolean; ini: number; fim: number }
  | { k: 'unario'; op: string; e: Expr; ini: number; fim: number }
  | { k: 'posfixo'; op: '++' | '--' | '!'; e: Expr; ini: number; fim: number }
  | { k: 'binario'; op: string; a: Expr; b: Expr; ini: number; fim: number; iniOp: number }
  | { k: 'atrib'; op: string; alvo: Expr; e: Expr; ini: number; fim: number; iniOp: number }
  | { k: 'cond'; c: Expr; a: Expr; b: Expr; ini: number; fim: number }
  | { k: 'is'; e: Expr; p: Padrao; ini: number; fim: number }
  | { k: 'as'; e: Expr; t: TipoEscrito; ini: number; fim: number }
  | { k: 'cast'; t: TipoEscrito; e: Expr; ini: number; fim: number }
  | { k: 'switch'; e: Expr; bracos: { p: Padrao; quando: Expr | null; r: Expr; ini: number }[]; ini: number; fim: number }
  | { k: 'await'; e: Expr; ini: number; fim: number }
  | { k: 'throw'; e: Expr; ini: number; fim: number }
  | { k: 'nameof'; nome: string; ini: number; fim: number }
  | { k: 'typeof'; t: TipoEscrito; ini: number; fim: number }
  | { k: 'tupla'; itens: { e: Expr; nome: string | null }[]; ini: number; fim: number }
  | { k: 'paren'; e: Expr; ini: number; fim: number };

export interface Argumento {
  e: Expr;
  /** O argumento nomeado: `Exibir(nome: "Ana")`. */
  nome: string | null;
  /** `out var x`, `ref y`. */
  modo: 'out' | 'ref' | null;
  /** O `out var x` declara a variável ali mesmo. */
  declara?: { t: TipoEscrito | null; nome: string; ini: number };
}

export type Inicializador =
  | { k: 'objeto'; campos: { nome: string; e: Expr; ini: number }[] }
  | { k: 'colecao'; itens: Expr[] }
  | { k: 'dicionario'; pares: { chave: Expr; valor: Expr }[] };

export interface ParamLambda {
  nome: string;
  t: TipoEscrito | null;
  atributos: Atributo[];
  /** `(int pagina = 1) => ...`: o valor padrão do C# 12. */
  padrao?: Expr;
  ini: number;
}

/* ── Padrões ──────────────────────────────────────────────────────────── */

export type Padrao =
  | { k: 'constante'; e: Expr; ini: number; fim: number }
  | { k: 'tipo'; t: TipoEscrito; nome: string | null; ini: number; fim: number }
  | { k: 'var'; nome: string; ini: number; fim: number }
  | { k: 'descarte'; ini: number; fim: number }
  | { k: 'relacional'; op: '<' | '<=' | '>' | '>='; e: Expr; ini: number; fim: number }
  | { k: 'nao'; p: Padrao; ini: number; fim: number }
  | { k: 'e'; a: Padrao; b: Padrao; ini: number; fim: number }
  | { k: 'ou'; a: Padrao; b: Padrao; ini: number; fim: number }
  | { k: 'propriedades'; t: TipoEscrito | null; campos: { nome: string; p: Padrao }[]; nome: string | null; ini: number; fim: number };

/* ── Instruções ───────────────────────────────────────────────────────── */

export interface Bloco { k: 'bloco'; corpo: Instr[]; ini: number; fim: number }

export interface Declarador { nome: string; e: Expr | null; ini: number; fim: number }

export type Instr =
  | Bloco
  | { k: 'var'; t: TipoEscrito | null; decl: Declarador[]; const: boolean; using: boolean; ini: number; fim: number }
  | { k: 'expr'; e: Expr; ini: number; fim: number }
  | { k: 'if'; c: Expr; entao: Instr; senao: Instr | null; ini: number; fim: number }
  | { k: 'while'; c: Expr; corpo: Instr; ini: number; fim: number }
  | { k: 'do'; corpo: Instr; c: Expr; ini: number; fim: number }
  | { k: 'for'; init: Instr[]; c: Expr | null; passo: Expr[]; corpo: Instr; ini: number; fim: number }
  | { k: 'foreach'; t: TipoEscrito | null; nome: string; e: Expr; corpo: Instr; await: boolean; ini: number; fim: number; iniNome: number; desconstroi?: { nome: string; ini: number }[] }
  | { k: 'desconstroi'; nomes: { nome: string; ini: number }[]; e: Expr; ini: number; fim: number }
  | { k: 'switch'; e: Expr; secoes: { rotulos: ({ p: Padrao; quando: Expr | null } | 'default')[]; corpo: Instr[]; ini: number }[]; ini: number; fim: number }
  | { k: 'break'; ini: number; fim: number }
  | { k: 'continue'; ini: number; fim: number }
  | { k: 'return'; e: Expr | null; ini: number; fim: number }
  | { k: 'throw'; e: Expr | null; ini: number; fim: number }
  | { k: 'try'; corpo: Bloco; catches: Catch[]; finally: Bloco | null; ini: number; fim: number }
  | { k: 'using'; recurso: Instr; corpo: Instr; ini: number; fim: number }
  | { k: 'funcao'; f: Metodo; ini: number; fim: number }
  | { k: 'vazia'; ini: number; fim: number };

export interface Catch {
  t: TipoEscrito | null;
  nome: string | null;
  quando: Expr | null;
  corpo: Bloco;
  ini: number;
}

/* ── Declarações ──────────────────────────────────────────────────────── */

export interface Atributo { nome: string; args: Argumento[]; ini: number; fim: number }

export interface Parametro {
  nome: string;
  t: TipoEscrito;
  padrao: Expr | null;
  modo: 'out' | 'ref' | 'in' | 'params' | 'this' | null;
  atributos: Atributo[];
  ini: number;
}

export interface Metodo {
  k: 'metodo';
  nome: string;
  mods: string[];
  atributos: Atributo[];
  genericos: string[];
  /** `where T : IComparable<T>`: o que se sabe do genérico. */
  restricoes: Record<string, TipoEscrito[]>;
  params: Parametro[];
  ret: TipoEscrito;
  corpo: Bloco | Expr | null;
  ini: number;
  fim: number;
  iniNome: number;
}

export interface Construtor {
  k: 'construtor';
  mods: string[];
  params: Parametro[];
  /** `: base(nome)` ou `: this(0)`. */
  encadeado: { quem: 'base' | 'this'; args: Argumento[]; ini: number } | null;
  corpo: Bloco | Expr | null;
  ini: number;
  fim: number;
}

export interface Propriedade {
  k: 'propriedade';
  nome: string;
  mods: string[];
  atributos: Atributo[];
  t: TipoEscrito;
  /** Ausente nas propriedades de corpo de expressão, `int Idade => ...`. */
  get: Acessor | null;
  set: Acessor | null;
  /** `=> expressão`: só leitura, calculada a cada leitura. */
  expr: Expr | null;
  init: Expr | null;
  /** Os parâmetros do indexador (`this[int index]`); ausente nas propriedades comuns. */
  params?: Parametro[];
  ini: number;
  fim: number;
  iniNome: number;
}

export interface Acessor {
  /** `init` no lugar de `set`: só no inicializador do objeto. */
  init: boolean;
  mods: string[];
  corpo: Bloco | Expr | null;
  ini: number;
}

export interface Campo {
  k: 'campo';
  mods: string[];
  atributos: Atributo[];
  t: TipoEscrito;
  decl: Declarador[];
  ini: number;
  fim: number;
}

export interface MembroDeEnum { nome: string; valor: Expr | null; ini: number }

export type MembroDeTipo = Metodo | Construtor | Propriedade | Campo | DeclTipo;

export interface DeclTipo {
  k: 'tipo';
  tipo: 'class' | 'interface' | 'record' | 'struct' | 'enum' | 'record struct';
  nome: string;
  mods: string[];
  atributos: Atributo[];
  genericos: string[];
  restricoes: Record<string, TipoEscrito[]>;
  bases: TipoEscrito[];
  /** Os parâmetros do construtor primário: `record Membro(int Id, string Nome)`. */
  primario: Parametro[] | null;
  /** Os argumentos que o construtor primário passa à base: `: Pessoa(Nome)`. */
  argsDaBase: Argumento[] | null;
  membros: MembroDeTipo[];
  valores: MembroDeEnum[];
  /** As restrições `where T : class` — lidas e não conferidas. */
  ini: number;
  fim: number;
  iniNome: number;
  namespace: string | null;
}

export interface ArquivoCs {
  nome: string;
  fonte: string;
  usings: { nome: string; estatico: boolean; global: boolean; apelido: string | null; ini: number; fim: number }[];
  namespace: string | null;
  tipos: DeclTipo[];
  /** As instruções de topo do `Program.cs`. */
  topo: Instr[];
  diretivas: { texto: string; ini: number }[];
  biblioteca: boolean;
}

/* ── Erros ────────────────────────────────────────────────────────────── */

export class ErroDeSintaxe extends Error {
  /** Os outros erros do mesmo arquivo: o do léxico que não parou a leitura, e o do leitor depois dele. */
  outros: ErroDeSintaxe[] = [];
  constructor(public ini: number, public fim: number, public codigo: string, mensagem: string) { super(mensagem); }
}

/** O que o simulador não implementa. A mensagem é nossa, em português. */
export class NaoSuportado extends Error {
  constructor(public ini: number, public fim: number, mensagem: string) {
    super(`O simulador de C# não tem ${mensagem}. É um limite do simulador, e não um erro do programa.`);
  }
}

const PREDEFINIDOS = new Set(['int', 'long', 'short', 'byte', 'sbyte', 'uint', 'ulong', 'ushort', 'double', 'float',
  'decimal', 'bool', 'char', 'string', 'object', 'void', 'dynamic']);

const MODIFICADORES = new Set(['public', 'private', 'protected', 'internal', 'static', 'readonly', 'const', 'abstract',
  'virtual', 'override', 'sealed', 'async', 'required', 'partial', 'new', 'extern', 'unsafe', 'volatile', 'file']);

const OPERADORES_DE_ATRIBUICAO = new Set(['=', '+=', '-=', '*=', '/=', '%=', '??=', '&=', '|=', '^=', '<<=']);

/* A precedência do C#, do que liga menos para o que liga mais. */
const NIVEIS: string[][] = [
  ['??'],
  ['||'],
  ['&&'],
  ['|'],
  ['^'],
  ['&'],
  ['==', '!='],
  ['<', '>', '<=', '>=', 'is', 'as'],
  ['<<', '>>'],
  ['+', '-'],
  ['*', '/', '%'],
];

export function lerArquivoCs(nome: string, fonte: string, biblioteca = false): ArquivoCs {
  let leitura;
  try {
    leitura = lerPecas(fonte);
  } catch (e) {
    if (e instanceof ErroDeLeitura) throw new ErroDeSintaxe(e.ini, e.fim, e.codigo, e.message);
    throw e;
  }
  const p = new Leitor(leitura.pecas, fonte);
  const doLexico = leitura.erros.map(e => new ErroDeSintaxe(e.ini, e.fim, e.codigo, e.message));
  let a: ArquivoCs;
  try {
    a = p.arquivo(nome, biblioteca);
  } catch (e) {
    if (e instanceof ErroDeSintaxe && doLexico.length) {
      doLexico[0].outros = [...doLexico.slice(1), e];
      throw doLexico[0];
    }
    throw e;
  }
  if (doLexico.length) {
    doLexico[0].outros = doLexico.slice(1);
    throw doLexico[0];
  }
  a.diretivas = leitura.diretivas;
  return a;
}

/** Lê uma expressão solta — a do texto interpolado, por exemplo. */
function lerExpressaoDePecas(pecas: Peca[], fonte: string): Expr {
  const p = new Leitor(pecas, fonte);
  const e = p.expressao();
  if (p.atual.t !== 'fim') p.erro("CS1003", `Syntax error, ',' expected`);
  return e;
}

class Leitor {
  i = 0;
  /* Dentro de `ERROR` de genérico, `>>` é lido como dois `>`. */
  constructor(private pecas: Peca[], private fonte: string) {}

  get atual(): Peca { return this.pecas[this.i]; }
  /* Lido por função para o TypeScript não estreitar o tipo da peça depois
     de um eh() e concluir que ela nunca é o fim. */
  noFim(): boolean { return this.pecas[this.i].t === 'fim'; }
  olhar(k = 1): Peca { return this.pecas[Math.min(this.i + k, this.pecas.length - 1)]; }
  avancar(): Peca { const p = this.pecas[this.i]; if (p.t !== 'fim') this.i++; return p; }
  eh(v: string): boolean { const p = this.atual; return (p.t === 'sinal' || p.t === 'chave') && p.v === v; }
  ehId(v?: string): boolean { return this.atual.t === 'id' && (v === undefined || this.atual.v === v); }
  ehEm(k: number, v: string): boolean { const p = this.olhar(k); return (p.t === 'sinal' || p.t === 'chave' || p.t === 'id') && p.v === v; }
  aceitar(v: string): boolean { if (this.eh(v)) { this.avancar(); return true; } return false; }

  erro(codigo: string, mensagem: string, p: Peca = this.atual): never {
    /* O `dotnet build` aponta o fim da peça anterior quando falta alguma
       coisa (`; expected`), e a própria peça quando ela está sobrando. */
    throw new ErroDeSintaxe(p.ini, p.fim, codigo, mensagem);
  }

  /** Falta uma peça: o erro sai logo depois da anterior, como no compilador. */
  esperado(v: string): never {
    const anterior = this.pecas[Math.max(this.i - 1, 0)];
    const pos = this.i > 0 ? anterior.fim : this.atual.ini;
    const codigo = v === ';' ? 'CS1002' : v === ')' ? 'CS1026' : v === '}' ? 'CS1513' : v === '{' ? 'CS1514' : v === ']' ? 'CS1003' : 'CS1003';
    const msg = v === ';' ? '; esperado' : v === ')' ? ') esperado' : v === '}' ? '} esperada' : v === '{' ? '{ esperado' : `Erro de sintaxe, "${v}" esperado`;
    throw new ErroDeSintaxe(pos, pos, codigo, msg);
  }

  esperar(v: string): Peca {
    if (!this.eh(v)) this.esperado(v);
    return this.avancar();
  }

  identificador(): Peca {
    const p = this.atual;
    if (p.t === 'id') return this.avancar();
    /* O `dotnet build` aponta o fim da peça anterior, e diz só isto mesmo
       quando a peça que veio é uma palavra reservada. */
    const anterior = this.pecas[Math.max(this.i - 1, 0)];
    throw new ErroDeSintaxe(anterior.fim, anterior.fim, 'CS1001', 'Identificador esperado');
  }

  /* ── Arquivo ── */

  arquivo(nome: string, biblioteca: boolean): ArquivoCs {
    const a: ArquivoCs = { nome, fonte: this.fonte, usings: [], namespace: null, tipos: [], topo: [], diretivas: [], biblioteca };
    let namespaceDeBloco: { nome: string; fim: boolean } | null = null;
    while (this.atual.t !== 'fim') {
      if ((this.eh('using') || (this.ehId('global') && this.ehEm(1, 'using'))) && !this.usingDeInstrucao()) {
        a.usings.push(this.using());
        continue;
      }
      if (this.eh('namespace')) {
        const ini = this.avancar().ini;
        const n = this.nomeQualificado();
        if (this.aceitar(';')) {
          a.namespace = n;
          continue;
        }
        this.esperar('{');
        a.namespace = n;
        namespaceDeBloco = { nome: n, fim: false };
        while (!this.eh('}') && !this.noFim()) {
          if (this.eh('using')) { a.usings.push(this.using()); continue; }
          const t = this.talvezTipo(n);
          if (!t) this.erro('CS0116', 'Um namespace não pode conter diretamente membros, como campos, métodos ou instruções');
          a.tipos.push(t);
        }
        this.esperar('}');
        void ini;
        continue;
      }
      const t = this.talvezTipo(a.namespace);
      if (t) {
        a.tipos.push(t);
        continue;
      }
      if (a.tipos.length && !biblioteca) {
        /* Instrução de topo depois de uma declaração de tipo. */
        const ini = this.atual.ini;
        const ins = this.instrucao();
        a.topo.push(ins);
        throw new ErroDeSintaxe(ini, ins.fim, 'CS8803', 'As instruções de nível superior precisam preceder as declarações de namespace e de tipo.');
      }
      a.topo.push(this.instrucao());
    }
    void namespaceDeBloco;
    return a;
  }

  /* `using var db = ...;` e `using (var x = ...)` são instruções, e não diretivas. */
  usingDeInstrucao(): boolean {
    if (!this.eh('using')) return false;
    const p = this.olhar();
    if (p.t === 'sinal' && p.v === '(') return true;
    if (p.t === 'id' && p.v === 'var') return true;
    /* `using Tipo nome = ...;` é declaração; `using Nome;` e `using A = B;` são diretivas. */
    let k = 1;
    while (this.olhar(k).t === 'id' || (this.olhar(k).t === 'sinal' && ['.', '<', '>', ','].includes(this.olhar(k).v))) k++;
    return this.olhar(k).t === 'id' || (this.olhar(k - 1).t === 'id' && this.olhar(k).t === 'id');
  }

  using(): ArquivoCs['usings'][number] {
    const ini = this.atual.ini;
    const global = this.ehId('global');
    if (global) this.avancar();
    this.esperar('using');
    const estatico = this.aceitar('static');
    let apelido: string | null = null;
    if (this.atual.t === 'id' && this.ehEm(1, '=')) {
      apelido = this.avancar().v;
      this.avancar();
    }
    const nome = this.nomeQualificado();
    const fim = this.esperar(';').fim;
    return { nome, estatico, global, apelido, ini, fim };
  }

  nomeQualificado(): string {
    let n = this.identificador().v;
    while (this.eh('.') && this.olhar().t === 'id') {
      this.avancar();
      n += '.' + this.avancar().v;
    }
    return n;
  }

  /* ── Atributos e modificadores ── */

  atributos(): Atributo[] {
    const r: Atributo[] = [];
    while (this.eh('[') && this.pareceAtributo()) {
      this.avancar();
      /* `[assembly: ...]`, `[return: ...]`: o alvo do atributo, que se ignora. */
      if (this.atual.t === 'id' && this.ehEm(1, ':')) { this.avancar(); this.avancar(); }
      do {
        const ini = this.atual.ini;
        const nome = this.nomeQualificado();
        let args: Argumento[] = [];
        if (this.eh('(')) args = this.argumentos();
        r.push({ nome, args, ini, fim: this.pecas[this.i - 1].fim });
      } while (this.aceitar(','));
      this.esperar(']');
    }
    return r;
  }

  /* Um `[` no começo de membro ou instrução é atributo se for seguido de
     um nome e de `]`, `(` ou `,`. Senão é a expressão de coleção do C# 12. */
  pareceAtributo(): boolean {
    let k = 1;
    if (this.olhar(k).t !== 'id') return false;
    while (this.olhar(k).t === 'id' && this.olhar(k + 1).t === 'sinal' && this.olhar(k + 1).v === '.') k += 2;
    const depois = this.olhar(k + 1);
    return depois.t === 'sinal' && [']', '(', ',', ':'].includes(depois.v);
  }

  modificadores(): string[] {
    const r: string[] = [];
    for (;;) {
      const p = this.atual;
      if ((p.t === 'chave' || p.t === 'id') && MODIFICADORES.has(p.v)) {
        /* `required`, `async`, `partial` e `file` são contextuais: só são
           modificador quando vêm antes de outra coisa que não seja `(`, `=`
           ou `;` — senão são nome. */
        if (p.t === 'id') {
          const d = this.olhar();
          if (d.t === 'sinal' && ['(', '=', ';', '.', ',', ')'].includes(d.v)) break;
          if (p.v === 'async' && d.t === 'sinal' && d.v === '=>') break;
        }
        r.push(this.avancar().v);
        continue;
      }
      break;
    }
    return r;
  }

  /* ── Tipos ── */

  talvezTipo(namespace: string | null): DeclTipo | null {
    const salvo = this.i;
    const atributos = this.atributos();
    const mods = this.modificadores();
    let tipo: DeclTipo['tipo'] | null = null;
    if (this.eh('class')) tipo = 'class';
    else if (this.eh('interface')) tipo = 'interface';
    else if (this.eh('struct')) tipo = 'struct';
    else if (this.eh('enum')) tipo = 'enum';
    else if (this.ehId('record')) {
      const d = this.olhar();
      if (d.t === 'id' || (d.t === 'chave' && (d.v === 'class' || d.v === 'struct'))) tipo = 'record';
    }
    if (!tipo) {
      this.i = salvo;
      return null;
    }
    const ini = this.atual.ini;
    this.avancar();
    if (tipo === 'record') {
      if (this.aceitar('struct')) tipo = 'record struct';
      else this.aceitar('class');
    }
    const pn = this.identificador();
    const genericos = this.eh('<') ? this.listaDeGenericos() : [];
    const d: DeclTipo = {
      k: 'tipo', tipo, nome: pn.v, mods, atributos, genericos, restricoes: {}, bases: [], primario: null, argsDaBase: null,
      membros: [], valores: [], ini: atributos[0]?.ini ?? ini, fim: 0, iniNome: pn.ini, namespace,
    };
    if (this.eh('(')) {
      if (tipo === 'interface' || tipo === 'enum') this.esperado('{');
      d.primario = this.parametros();
    }
    if (this.aceitar(':')) {
      do {
        const b = this.tipoEscrito();
        d.bases.push(b);
        if (d.bases.length === 1 && this.eh('(')) d.argsDaBase = this.argumentos();
      } while (this.aceitar(','));
    }
    d.restricoes = this.restricoes();
    if (tipo === 'record' || tipo === 'record struct') {
      if (this.aceitar(';')) { d.fim = this.pecas[this.i - 1].fim; return d; }
    }
    if ((tipo === 'class' || tipo === 'struct') && d.primario && this.aceitar(';')) {
      d.fim = this.pecas[this.i - 1].fim;
      return d;
    }
    this.esperar('{');
    if (tipo === 'enum') {
      while (!this.eh('}')) {
        const p = this.identificador();
        let valor: Expr | null = null;
        if (this.aceitar('=')) valor = this.expressao();
        d.valores.push({ nome: p.v, valor, ini: p.ini });
        if (!this.aceitar(',')) break;
      }
    } else {
      while (!this.eh('}') && this.atual.t !== 'fim') d.membros.push(this.membro(d));
    }
    d.fim = this.esperar('}').fim;
    this.aceitar(';');
    return d;
  }

  /**
   * `where T : class, IComparable<T>, new()`. As palavras (`class`,
   * `struct`, `new()`, `notnull`) ficam de fora: o que o analisador usa são
   * os tipos, que dão ao `T` os membros deles.
   */
  restricoes(): Record<string, TipoEscrito[]> {
    const r: Record<string, TipoEscrito[]> = {};
    while (this.ehId('where')) {
      this.avancar();
      const g = this.identificador().v;
      this.esperar(':');
      const lista: TipoEscrito[] = [];
      do {
        if (this.aceitar('class') || this.aceitar('struct')) { this.aceitar('?'); continue; }
        if (this.eh('new')) { this.avancar(); this.esperar('('); this.esperar(')'); continue; }
        if (this.ehId('notnull') || this.ehId('unmanaged')) { this.avancar(); continue; }
        lista.push(this.tipoEscrito());
      } while (this.aceitar(','));
      r[g] = lista;
    }
    return r;
  }

  listaDeGenericos(): string[] {
    this.esperar('<');
    const r: string[] = [];
    do {
      /* A variância (`in T`, `out T`): lida e não conferida. */
      if (!this.aceitar('in')) this.aceitar('out');
      r.push(this.identificador().v);
    } while (this.aceitar(','));
    this.esperar('>');
    return r;
  }

  membro(dono: DeclTipo): MembroDeTipo {
    const aninhado = this.talvezTipo(dono.namespace);
    if (aninhado) return aninhado;
    const atributos = this.atributos();
    const mods = this.modificadores();
    const ini = atributos[0]?.ini ?? this.atual.ini;
    /* O construtor: o nome do tipo seguido de `(`. */
    if (this.atual.t === 'id' && this.atual.v === dono.nome && this.ehEm(1, '(')) {
      this.avancar();
      const params = this.parametros();
      let encadeado: Construtor['encadeado'] = null;
      if (this.aceitar(':')) {
        const q = this.atual;
        if (!this.eh('base') && !this.eh('this')) this.erro('CS1018', "Palavra-chave 'this' ou 'base' esperada");
        this.avancar();
        encadeado = { quem: q.v as 'base' | 'this', args: this.argumentos(), ini: q.ini };
      }
      const corpo = this.corpoDeMetodo();
      return { k: 'construtor', mods, params, encadeado, corpo, ini, fim: this.pecas[this.i - 1].fim };
    }
    if (this.eh('~')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'finalizador (~Classe)');
    if (this.eh('operator') || this.eh('implicit') || this.eh('explicit')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'sobrecarga de operador');
    if (this.eh('event')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'evento (event)');
    const t = this.tipoEscrito(true);
    if (this.eh('this') && this.ehEm(1, '[')) {
      /* O indexador: `public T this[int index] { get; set; }`. É uma
         propriedade com parâmetros, e mora junto das outras com o nome `this`. */
      const pn = this.avancar();
      this.esperar('[');
      const params: Parametro[] = [];
      do {
        const iniP = this.atual.ini;
        const tp = this.tipoEscrito();
        const n = this.identificador();
        params.push({ nome: n.v, t: tp, padrao: null, modo: null, atributos: [], ini: iniP });
      } while (this.aceitar(','));
      this.esperar(']');
      const prop: Propriedade = { k: 'propriedade', nome: 'this', mods, atributos, t, get: null, set: null, expr: null, init: null, ini, fim: 0, iniNome: pn.ini, params };
      if (this.aceitar('=>')) {
        prop.expr = this.expressao();
        this.esperar(';');
      } else this.acessores(prop);
      prop.fim = this.pecas[this.i - 1].fim;
      return prop;
    }
    if (this.eh('(') && t.k === 'nome' && t.args.length === 0 && dono.nome !== t.nome) {
      /* `Fazer();` sem tipo de retorno: o compilador acha que é construtor
         com nome errado. */
      this.erro('CS1520', 'O método deve ter um tipo de retorno', this.pecas[this.i - 1]);
    }
    const pn = this.identificador();
    if (this.eh('(') || this.eh('<')) {
      const genericos = this.eh('<') ? this.listaDeGenericos() : [];
      const params = this.parametros();
      const restricoes = this.restricoes();
      const corpo = this.corpoDeMetodo();
      return { k: 'metodo', nome: pn.v, mods, atributos, genericos, restricoes, params, ret: t, corpo, ini, fim: this.pecas[this.i - 1].fim, iniNome: pn.ini };
    }
    if (this.eh('{') || this.eh('=>')) {
      const prop: Propriedade = { k: 'propriedade', nome: pn.v, mods, atributos, t, get: null, set: null, expr: null, init: null, ini, fim: 0, iniNome: pn.ini };
      if (this.aceitar('=>')) {
        prop.expr = this.expressao();
        this.esperar(';');
      } else {
        this.acessores(prop);
        if (this.aceitar('=')) {
          prop.init = this.expressao();
          this.esperar(';');
        }
      }
      prop.fim = this.pecas[this.i - 1].fim;
      return prop;
    }
    /* O campo: um ou mais nomes, com valor ou não. */
    const decl: Declarador[] = [];
    let nomeP = pn;
    for (;;) {
      let e: Expr | null = null;
      if (this.aceitar('=')) e = this.expressao();
      decl.push({ nome: nomeP.v, e, ini: nomeP.ini, fim: this.pecas[this.i - 1].fim });
      if (!this.aceitar(',')) break;
      nomeP = this.identificador();
    }
    this.esperar(';');
    return { k: 'campo', mods, atributos, t, decl, ini, fim: this.pecas[this.i - 1].fim };
  }

  acessores(prop: Propriedade): void {
    this.esperar('{');
    while (!this.eh('}') && !this.noFim()) {
      const amods = this.modificadores();
      const ap = this.atual;
      if (ap.t === 'id' && ap.v === 'get') {
        this.avancar();
        prop.get = { init: false, mods: amods, corpo: this.corpoDeAcessor(), ini: ap.ini };
      } else if (ap.t === 'id' && (ap.v === 'set' || ap.v === 'init')) {
        this.avancar();
        prop.set = { init: ap.v === 'init', mods: amods, corpo: this.corpoDeAcessor(), ini: ap.ini };
      } else {
        this.erro('CS1014', 'Acessador get ou set esperado');
      }
    }
    this.esperar('}');
  }

  corpoDeMetodo(): Bloco | Expr | null {
    if (this.aceitar(';')) return null;
    if (this.aceitar('=>')) {
      const e = this.expressao();
      this.esperar(';');
      return e;
    }
    if (!this.eh('{')) this.esperado('{');
    return this.bloco();
  }

  corpoDeAcessor(): Bloco | Expr | null {
    if (this.aceitar(';')) return null;
    if (this.aceitar('=>')) {
      const e = this.expressao();
      this.esperar(';');
      return e;
    }
    return this.bloco();
  }

  parametros(): Parametro[] {
    this.esperar('(');
    const r: Parametro[] = [];
    if (!this.eh(')')) {
      do {
        const atributos = this.atributos();
        const ini = atributos[0]?.ini ?? this.atual.ini;
        let modo: Parametro['modo'] = null;
        if (this.eh('out') || this.eh('ref') || this.eh('in') || this.eh('params') || this.eh('this')) modo = this.avancar().v as Parametro['modo'];
        const t = this.tipoEscrito();
        const n = this.identificador();
        let padrao: Expr | null = null;
        if (this.aceitar('=')) padrao = this.expressao();
        r.push({ nome: n.v, t, padrao, modo, atributos, ini });
      } while (this.aceitar(','));
    }
    this.esperar(')');
    return r;
  }

  /**
   * Um tipo escrito. Com `membro`, aceita também `void`. O `?` depois do
   * tipo é anulável — e só é lido como tal se o que vem depois não fizer
   * dele o `?:` de uma expressão.
   */
  tipoEscrito(membro = false): TipoEscrito {
    const ini = this.atual.ini;
    let t: TipoEscrito;
    if (this.eh('(')) {
      this.avancar();
      const itens: { t: TipoEscrito; nome: string | null }[] = [];
      do {
        const ti = this.tipoEscrito();
        const nome = this.atual.t === 'id' ? this.avancar().v : null;
        itens.push({ t: ti, nome });
      } while (this.aceitar(','));
      this.esperar(')');
      t = { k: 'tupla', itens, ini, fim: this.pecas[this.i - 1].fim };
    } else {
      const p = this.atual;
      if (p.t === 'chave' && PREDEFINIDOS.has(p.v)) {
        if (p.v === 'void' && !membro) this.erro('CS1547', "A palavra-chave 'void' não pode ser usada neste contexto");
        this.avancar();
        t = { k: 'nome', nome: p.v, args: [], ini, fim: p.fim };
      } else if (p.t === 'id') {
        let nome = this.avancar().v;
        while (this.eh('.') && this.olhar().t === 'id') {
          this.avancar();
          nome += '.' + this.avancar().v;
        }
        let args: TipoEscrito[] = [];
        if (this.eh('<')) args = this.argumentosDeTipo();
        t = { k: 'nome', nome, args, ini, fim: this.pecas[this.i - 1].fim };
      } else {
        this.erro('CS1031', 'Tipo esperado');
      }
    }
    for (;;) {
      if (this.eh('?')) {
        this.avancar();
        t = { k: 'anulavel', t, ini, fim: this.pecas[this.i - 1].fim };
        continue;
      }
      if (this.eh('[') && this.olhar().t === 'sinal' && this.olhar().v === ']') {
        this.avancar();
        this.avancar();
        t = { k: 'vetor', t, ini, fim: this.pecas[this.i - 1].fim };
        continue;
      }
      break;
    }
    return t;
  }

  argumentosDeTipo(): TipoEscrito[] {
    this.esperar('<');
    const r: TipoEscrito[] = [];
    if (!this.eh('>')) {
      do r.push(this.tipoEscrito()); while (this.aceitar(','));
    }
    this.esperar('>');
    return r;
  }

  /**
   * Dá para ler um tipo seguido de nome aqui? É a pergunta de toda
   * instrução que começa com um nome: `Membro m = ...` declara,
   * `membro.Nome = ...` atribui. Lê sem consumir e devolve onde parou.
   */
  tentarTipo(): number | null {
    const salvo = this.i;
    try {
      this.tipoEscrito();
      const fim = this.i;
      this.i = salvo;
      return fim;
    } catch {
      this.i = salvo;
      return null;
    }
  }

  pareceDeclaracao(): boolean {
    const p = this.atual;
    if (p.t === 'chave' && PREDEFINIDOS.has(p.v) && p.v !== 'void') {
      /* `int.Parse(...)` é chamada, e não declaração. */
      return !(this.olhar().t === 'sinal' && this.olhar().v === '.');
    }
    if (p.t === 'id' && p.v === 'var' && this.olhar().t === 'id') return true;
    if (p.t !== 'id' && !(p.t === 'sinal' && p.v === '(')) return false;
    const fim = this.tentarTipo();
    if (fim === null) return false;
    const depois = this.pecas[fim];
    if (depois.t !== 'id') return false;
    const depois2 = this.pecas[fim + 1];
    return depois2.t === 'sinal' && ['=', ';', ',', ')'].includes(depois2.v) || (depois2.t === 'chave' && depois2.v === 'in');
  }

  /* ── Instruções ── */

  bloco(): Bloco {
    const ini = this.esperar('{').ini;
    const corpo: Instr[] = [];
    while (!this.eh('}')) {
      if (this.atual.t === 'fim') this.esperado('}');
      corpo.push(this.instrucao());
    }
    const fim = this.esperar('}').fim;
    return { k: 'bloco', corpo, ini, fim };
  }

  instrucao(): Instr {
    const p = this.atual;
    const ini = p.ini;
    if (this.eh('{')) return this.bloco();
    if (this.aceitar(';')) return { k: 'vazia', ini, fim: p.fim };
    if (p.t === 'chave') {
      switch (p.v) {
        case 'if': {
          this.avancar();
          this.esperar('(');
          const c = this.expressao();
          this.esperar(')');
          const entao = this.instrucao();
          const senao = this.aceitar('else') ? this.instrucao() : null;
          return { k: 'if', c, entao, senao, ini, fim: this.pecas[this.i - 1].fim };
        }
        case 'while': {
          this.avancar();
          this.esperar('(');
          const c = this.expressao();
          this.esperar(')');
          const corpo = this.instrucao();
          return { k: 'while', c, corpo, ini, fim: this.pecas[this.i - 1].fim };
        }
        case 'do': {
          this.avancar();
          const corpo = this.instrucao();
          this.esperar('while');
          this.esperar('(');
          const c = this.expressao();
          this.esperar(')');
          this.esperar(';');
          return { k: 'do', corpo, c, ini, fim: this.pecas[this.i - 1].fim };
        }
        case 'for': {
          this.avancar();
          this.esperar('(');
          const init: Instr[] = [];
          if (!this.eh(';')) {
            if (this.pareceDeclaracao()) init.push(this.declaracaoLocal(false, false, false));
            else {
              do {
                const e = this.expressao();
                init.push({ k: 'expr', e, ini: e.ini, fim: e.fim });
              } while (this.aceitar(','));
            }
          }
          this.esperar(';');
          const c = this.eh(';') ? null : this.expressao();
          this.esperar(';');
          const passo: Expr[] = [];
          if (!this.eh(')')) {
            do passo.push(this.expressao()); while (this.aceitar(','));
          }
          this.esperar(')');
          const corpo = this.instrucao();
          return { k: 'for', init, c, passo, corpo, ini, fim: this.pecas[this.i - 1].fim };
        }
        case 'foreach': {
          this.avancar();
          this.esperar('(');
          let t: TipoEscrito | null = null;
          if (this.ehId('var') && this.ehEm(1, '(')) {
            /* `foreach (var (nome, idade) in pares)`: desconstrói cada item. */
            this.avancar();
            const nomes = this.nomesDesconstruidos();
            this.esperar('in');
            const e = this.expressao();
            this.esperar(')');
            const corpo = this.instrucao();
            return { k: 'foreach', t: null, nome: '', e, corpo, await: false, ini, fim: this.pecas[this.i - 1].fim, iniNome: nomes[0].ini, desconstroi: nomes };
          }
          if (this.ehId('var')) this.avancar();
          else t = this.tipoEscrito();
          const n = this.identificador();
          this.esperar('in');
          const e = this.expressao();
          this.esperar(')');
          const corpo = this.instrucao();
          return { k: 'foreach', t, nome: n.v, e, corpo, await: false, ini, fim: this.pecas[this.i - 1].fim, iniNome: n.ini };
        }
        case 'switch': return this.switchInstr();
        case 'break': this.avancar(); this.esperar(';'); return { k: 'break', ini, fim: p.fim };
        case 'continue': this.avancar(); this.esperar(';'); return { k: 'continue', ini, fim: p.fim };
        case 'return': {
          this.avancar();
          const e = this.eh(';') ? null : this.expressao();
          this.esperar(';');
          return { k: 'return', e, ini, fim: this.pecas[this.i - 1].fim };
        }
        case 'throw': {
          this.avancar();
          const e = this.eh(';') ? null : this.expressao();
          this.esperar(';');
          return { k: 'throw', e, ini, fim: this.pecas[this.i - 1].fim };
        }
        case 'try': return this.tryInstr();
        case 'using': {
          this.avancar();
          if (this.aceitar('(')) {
            const recurso = this.pareceDeclaracao() ? this.declaracaoLocal(false, false, false) : (() => {
              const e = this.expressao();
              return { k: 'expr' as const, e, ini: e.ini, fim: e.fim };
            })();
            this.esperar(')');
            const corpo = this.instrucao();
            return { k: 'using', recurso, corpo, ini, fim: this.pecas[this.i - 1].fim };
          }
          const d = this.declaracaoLocal(false, true, true);
          return { ...d, ini };
        }
        case 'const': {
          this.avancar();
          const d = this.declaracaoLocal(true, false, true);
          return { ...d, ini };
        }
        case 'goto': case 'lock': case 'fixed': case 'unsafe': case 'checked': case 'unchecked': case 'yield':
          throw new NaoSuportado(p.ini, p.fim, `a instrução ${p.v}`);
      }
    }
    if (p.t === 'id' && p.v === 'yield' && this.olhar().t === 'chave') throw new NaoSuportado(p.ini, p.fim, 'yield');
    if (p.t === 'id' && p.v === 'await' && this.ehEm(1, 'foreach')) throw new NaoSuportado(p.ini, p.fim, 'await foreach');
    /* A função local: `int Somar(int a, int b) { ... }`. */
    if (this.pareceFuncaoLocal()) {
      const mods = this.modificadores();
      const ret = this.tipoEscrito(true);
      const pn = this.identificador();
      const genericos = this.eh('<') ? this.listaDeGenericos() : [];
      const params = this.parametros();
      const restricoes = this.restricoes();
      const corpo = this.corpoDeMetodo();
      const f: Metodo = { k: 'metodo', nome: pn.v, mods, atributos: [], genericos, restricoes, params, ret, corpo, ini, fim: this.pecas[this.i - 1].fim, iniNome: pn.ini };
      return { k: 'funcao', f, ini, fim: f.fim };
    }
    if (this.ehId('var') && this.ehEm(1, '(')) {
      /* `var (nome, idade) = pessoa;` */
      this.avancar();
      const nomes = this.nomesDesconstruidos();
      this.esperar('=');
      const e = this.expressao();
      this.esperar(';');
      return { k: 'desconstroi', nomes, e, ini, fim: this.pecas[this.i - 1].fim };
    }
    if (this.pareceDeclaracao()) return this.declaracaoLocal(false, false, true);
    const e = this.expressao();
    if (!this.eh(';')) {
      /* `Console.WriteLine("oi")` sem o ponto e vírgula: o erro aponta o fim. */
      this.esperado(';');
    }
    this.avancar();
    const valida = e.k === 'chamada' || e.k === 'atrib' || e.k === 'novo' || e.k === 'await' || e.k === 'throw'
      || (e.k === 'unario' && (e.op === '++' || e.op === '--')) || (e.k === 'posfixo' && e.op !== '!');
    if (!valida) {
      throw new ErroDeSintaxe(e.ini, e.fim, 'CS0201', 'Somente as expressões de atribuição, chamada, incremento, diminuição, espera e novo objeto podem ser utilizadas como uma instrução');
    }
    return { k: 'expr', e, ini, fim: this.pecas[this.i - 1].fim };
  }

  nomesDesconstruidos(): { nome: string; ini: number }[] {
    this.esperar('(');
    const r: { nome: string; ini: number }[] = [];
    do {
      const n = this.identificador();
      r.push({ nome: n.v, ini: n.ini });
    } while (this.aceitar(','));
    this.esperar(')');
    return r;
  }

  pareceFuncaoLocal(): boolean {
    const salvo = this.i;
    try {
      this.modificadores();
      const p = this.atual;
      if (!(p.t === 'id' || (p.t === 'chave' && PREDEFINIDOS.has(p.v)) || (p.t === 'sinal' && p.v === '('))) return false;
      if (p.t === 'id' && p.v === 'var') return false;
      this.tipoEscrito(true);
      if (this.atual.t !== 'id') return false;
      this.avancar();
      if (this.eh('<')) this.listaDeGenericos();
      return this.eh('(') && (() => {
        /* Depois dos parênteses vem `{` ou `=>`. */
        let nivel = 0;
        for (;;) {
          const q = this.atual;
          if (q.t === 'fim') return false;
          if (q.t === 'sinal' && q.v === '(') nivel++;
          if (q.t === 'sinal' && q.v === ')') { nivel--; if (nivel === 0) { this.avancar(); break; } }
          this.avancar();
        }
        return this.eh('{') || this.eh('=>') || this.ehId('where');
      })();
    } catch {
      return false;
    } finally {
      this.i = salvo;
    }
  }

  declaracaoLocal(constante: boolean, using: boolean, comPontoEVirgula: boolean): Instr & { k: 'var' } {
    const ini = this.atual.ini;
    let t: TipoEscrito | null = null;
    if (this.ehId('var') && this.olhar().t === 'id') this.avancar();
    else t = this.tipoEscrito();
    const decl: Declarador[] = [];
    do {
      const n = this.identificador();
      let e: Expr | null = null;
      if (this.aceitar('=')) e = this.expressaoOuInicializadorDeVetor();
      decl.push({ nome: n.v, e, ini: n.ini, fim: this.pecas[this.i - 1].fim });
    } while (this.aceitar(','));
    if (comPontoEVirgula && !this.eh(';') && (this.atual.t === 'id' || this.atual.t === 'chave')) {
      /* O compilador lê o nome seguinte como mais uma variável da mesma
         declaração — `int x = 3` e, na linha de baixo, `int y` — e pede a
         vírgula que faltaria entre as duas, e não o ponto e vírgula. */
      const pos = this.pecas[this.i - 1].fim;
      throw new ErroDeSintaxe(pos, pos, 'CS1003', 'Erro de sintaxe, "," esperado');
    }
    if (comPontoEVirgula) this.esperar(';');
    return { k: 'var', t, decl, const: constante, using, ini, fim: this.pecas[this.i - 1].fim };
  }

  /* `int[] notas = { 7, 8 };`: a chave sozinha é inicializador de vetor. */
  expressaoOuInicializadorDeVetor(): Expr {
    if (this.eh('{')) {
      const ini = this.avancar().ini;
      const itens: Expr[] = [];
      while (!this.eh('}')) {
        itens.push(this.expressao());
        if (!this.aceitar(',')) break;
      }
      const fim = this.esperar('}').fim;
      return { k: 'novoVetor', t: null, tamanho: null, itens, ini, fim };
    }
    return this.expressao();
  }

  switchInstr(): Instr {
    const ini = this.avancar().ini;
    this.esperar('(');
    const e = this.expressao();
    this.esperar(')');
    this.esperar('{');
    const secoes: (Instr & { k: 'switch' })['secoes'] = [];
    while (!this.eh('}')) {
      const iniS = this.atual.ini;
      const rotulos: ({ p: Padrao; quando: Expr | null } | 'default')[] = [];
      while (this.eh('case') || this.eh('default')) {
        if (this.aceitar('default')) {
          this.esperar(':');
          rotulos.push('default');
          continue;
        }
        this.avancar();
        const p = this.padrao();
        let quando: Expr | null = null;
        if (this.ehId('when')) { this.avancar(); quando = this.expressao(); }
        this.esperar(':');
        rotulos.push({ p, quando });
      }
      if (!rotulos.length) this.esperado('}');
      const corpo: Instr[] = [];
      while (!this.eh('case') && !this.eh('default') && !this.eh('}')) {
        if (this.atual.t === 'fim') this.esperado('}');
        corpo.push(this.instrucao());
      }
      secoes.push({ rotulos, corpo, ini: iniS });
    }
    const fim = this.esperar('}').fim;
    return { k: 'switch', e, secoes, ini, fim };
  }

  tryInstr(): Instr {
    const ini = this.avancar().ini;
    const corpo = this.bloco();
    const catches: Catch[] = [];
    while (this.eh('catch')) {
      const iniC = this.avancar().ini;
      let t: TipoEscrito | null = null;
      let nome: string | null = null;
      if (this.aceitar('(')) {
        t = this.tipoEscrito();
        if (this.atual.t === 'id') nome = this.avancar().v;
        this.esperar(')');
      }
      let quando: Expr | null = null;
      if (this.ehId('when')) {
        this.avancar();
        this.esperar('(');
        quando = this.expressao();
        this.esperar(')');
      }
      catches.push({ t, nome, quando, corpo: this.bloco(), ini: iniC });
    }
    const fin = this.aceitar('finally') ? this.bloco() : null;
    if (!catches.length && !fin) this.erro('CS1524', 'Catch ou finally esperado');
    return { k: 'try', corpo, catches, finally: fin, ini, fim: this.pecas[this.i - 1].fim };
  }

  /* ── Expressões ── */

  expressao(): Expr {
    return this.atribuicao();
  }

  atribuicao(): Expr {
    if (this.pareceLambda()) return this.lambda();
    const a = this.condicional();
    const p = this.atual;
    if (p.t === 'sinal' && OPERADORES_DE_ATRIBUICAO.has(p.v)) {
      this.avancar();
      const e = this.atribuicao();
      return { k: 'atrib', op: p.v, alvo: a, e, ini: a.ini, fim: e.fim, iniOp: p.ini };
    }
    /* `>>=` vem como `>` colado em `>=`. */
    if (p.t === 'sinal' && p.v === '>' && this.olhar().t === 'sinal' && this.olhar().v === '>=' && this.olhar().ini === p.fim) {
      this.avancar(); this.avancar();
      const e = this.atribuicao();
      return { k: 'atrib', op: '>>=', alvo: a, e, ini: a.ini, fim: e.fim, iniOp: p.ini };
    }
    return a;
  }

  pareceLambda(): boolean {
    let k = 0;
    if (this.ehId('async') && (this.olhar().t === 'id' || (this.olhar().t === 'sinal' && this.olhar().v === '('))) k = 1;
    const p = this.olhar(k);
    if (p.t === 'id' && this.olhar(k + 1).t === 'sinal' && this.olhar(k + 1).v === '=>') return true;
    if (p.t === 'sinal' && p.v === '(') {
      /* Os parênteses que fecham seguidos de `=>`. */
      let nivel = 0;
      for (let j = k; this.olhar(j).t !== 'fim'; j++) {
        const q = this.olhar(j);
        if (q.t === 'sinal' && q.v === '(') nivel++;
        if (q.t === 'sinal' && q.v === ')') {
          nivel--;
          if (nivel === 0) {
            const d = this.olhar(j + 1);
            return d.t === 'sinal' && d.v === '=>';
          }
        }
      }
    }
    return false;
  }

  lambda(): Expr {
    const ini = this.atual.ini;
    let async = false;
    if (this.ehId('async')) { this.avancar(); async = true; }
    const params: ParamLambda[] = [];
    if (this.atual.t === 'id' && this.ehEm(1, '=>')) {
      const n = this.avancar();
      params.push({ nome: n.v, t: null, atributos: [], ini: n.ini });
    } else {
      this.esperar('(');
      if (!this.eh(')')) {
        do {
          const atributos = this.atributos();
          const iniP = atributos[0]?.ini ?? this.atual.ini;
          if (this.atual.t === 'id' && (this.ehEm(1, ',') || this.ehEm(1, ')'))) {
            params.push({ nome: this.avancar().v, t: null, atributos, ini: iniP });
          } else {
            const t = this.tipoEscrito();
            const n = this.identificador();
            const padrao = this.aceitar('=') ? this.expressao() : undefined;
            params.push({ nome: n.v, t, atributos, ini: iniP, ...(padrao ? { padrao } : {}) });
          }
        } while (this.aceitar(','));
      }
      this.esperar(')');
    }
    this.esperar('=>');
    const corpo = this.eh('{') ? this.bloco() : this.expressao();
    return { k: 'lambda', params, corpo, async, ini, fim: corpo.fim };
  }

  condicional(): Expr {
    const c = this.binario(0);
    if (this.eh('?')) {
      this.avancar();
      const a = this.expressao();
      this.esperar(':');
      const b = this.expressao();
      return { k: 'cond', c, a, b, ini: c.ini, fim: b.fim };
    }
    return c;
  }

  binario(nivel: number): Expr {
    if (nivel >= NIVEIS.length) return this.unario();
    let a = this.binario(nivel + 1);
    for (;;) {
      const p = this.atual;
      let op: string | null = null;
      if ((p.t === 'sinal' || p.t === 'chave') && NIVEIS[nivel].includes(p.v)) op = p.v;
      /* `>>` são dois `>` colados. */
      if (nivel === 8 && p.t === 'sinal' && p.v === '>' && this.olhar().t === 'sinal' && this.olhar().v === '>' && this.olhar().ini === p.fim
        && !(this.olhar(2).t === 'sinal' && this.olhar(2).v === '=' && this.olhar(2).ini === this.olhar().fim)) {
        op = '>>';
      }
      if (op === '>' && nivel === 7 && this.olhar().t === 'sinal' && this.olhar().v === '>' && this.olhar().ini === p.fim) op = null;
      if (!op) break;
      if (op === '>>') { this.avancar(); this.avancar(); }
      else this.avancar();
      if (op === 'is') {
        const pad = this.padrao();
        a = { k: 'is', e: a, p: pad, ini: a.ini, fim: pad.fim };
        continue;
      }
      if (op === 'as') {
        const t = this.tipoEscrito();
        a = { k: 'as', e: a, t, ini: a.ini, fim: t.fim };
        continue;
      }
      /* `??` associa à direita. */
      const b = op === '??' ? this.binario(nivel) : this.binario(nivel + 1);
      a = { k: 'binario', op, a, b, ini: a.ini, fim: b.fim, iniOp: p.ini };
      if (op === '??') break;
    }
    return a;
  }

  unario(): Expr {
    const p = this.atual;
    if (p.t === 'sinal' && ['!', '-', '+', '~', '++', '--', '^'].includes(p.v)) {
      this.avancar();
      const e = this.unario();
      return { k: 'unario', op: p.v, e, ini: p.ini, fim: e.fim };
    }
    if (p.t === 'id' && p.v === 'await' && !(this.olhar().t === 'sinal' && [';', '=', ')', '.', ','].includes(this.olhar().v))) {
      this.avancar();
      const e = this.unario();
      return { k: 'await', e, ini: p.ini, fim: e.fim };
    }
    if (p.t === 'chave' && p.v === 'throw') {
      this.avancar();
      const e = this.expressao();
      return { k: 'throw', e, ini: p.ini, fim: e.fim };
    }
    /* O molde: `(int)valor`. */
    if (p.t === 'sinal' && p.v === '(' && this.pareceMolde()) {
      this.avancar();
      const t = this.tipoEscrito();
      this.esperar(')');
      const e = this.unario();
      return { k: 'cast', t, e, ini: p.ini, fim: e.fim };
    }
    return this.posfixo(this.primario());
  }

  pareceMolde(): boolean {
    const salvo = this.i;
    try {
      this.avancar();
      const ehPredef = this.atual.t === 'chave' && PREDEFINIDOS.has(this.atual.v);
      this.tipoEscrito();
      if (!this.eh(')')) return false;
      this.avancar();
      if (ehPredef) return true;
      /* `(Membro)obj` é molde; `(a) + b` não é. Depois do molde vem um
         nome, um literal, `(` ou `!` — nunca um operador binário. */
      const d = this.atual;
      if (d.t === 'id' || d.t === 'int' || d.t === 'real' || d.t === 'texto' || d.t === 'char') return true;
      if (d.t === 'chave' && ['this', 'base', 'new', 'null', 'true', 'false', 'default', 'typeof'].includes(d.v)) return true;
      if (d.t === 'sinal' && (d.v === '(' || d.v === '!' || d.v === '~')) return true;
      return false;
    } catch {
      return false;
    } finally {
      this.i = salvo;
    }
  }

  posfixo(e: Expr): Expr {
    for (;;) {
      const p = this.atual;
      if (this.eh('.') || this.eh('?.')) {
        const seguro = p.v === '?.';
        this.avancar();
        if (seguro && this.eh('[')) {
          const args = this.argumentosDeIndice();
          e = { k: 'indice', alvo: e, args, seguro: true, ini: e.ini, fim: this.pecas[this.i - 1].fim };
          continue;
        }
        const n = this.atual;
        if (n.t !== 'id' && !(n.t === 'chave')) this.identificador();
        this.avancar();
        let args: TipoEscrito[] | null = null;
        if (this.eh('<') && this.pareceArgumentosDeTipo()) args = this.argumentosDeTipo();
        e = { k: 'membro', alvo: e, nome: n.v, args, seguro, ini: e.ini, fim: this.pecas[this.i - 1].fim, iniNome: n.ini };
        continue;
      }
      if (this.eh('(')) {
        const args = this.argumentos();
        e = { k: 'chamada', alvo: e, args, ini: e.ini, fim: this.pecas[this.i - 1].fim };
        continue;
      }
      if (this.eh('[')) {
        const args = this.argumentosDeIndice();
        e = { k: 'indice', alvo: e, args, seguro: false, ini: e.ini, fim: this.pecas[this.i - 1].fim };
        continue;
      }
      if (this.eh('++') || this.eh('--')) {
        this.avancar();
        e = { k: 'posfixo', op: p.v as '++' | '--', e, ini: e.ini, fim: p.fim };
        continue;
      }
      /* O `!` que perdoa o nulo: colado no que vem antes, e seguido de algo
         que não começa expressão. */
      if (this.eh('!') && p.ini === this.pecas[this.i - 1].fim) {
        const d = this.olhar();
        if (d.t === 'sinal' && ['.', ';', ')', ',', ']', '?.', '}', '['].includes(d.v) || d.t === 'fim') {
          this.avancar();
          e = { k: 'posfixo', op: '!', e, ini: e.ini, fim: p.fim };
          continue;
        }
      }
      if (this.ehId('switch') || this.eh('switch')) {
        e = this.switchExpr(e);
        continue;
      }
      if (this.ehId('with') && this.ehEm(1, '{')) {
        this.avancar();
        const init = this.inicializador();
        if (init.k !== 'objeto') throw new ErroDeSintaxe(e.fim, e.fim, 'CS1525', 'Termo de expressão inválido "with"');
        e = { k: 'with', e, init, ini: e.ini, fim: this.pecas[this.i - 1].fim };
        continue;
      }
      return e;
    }
  }

  /* `nome<` é genérico se o `>` que fecha for seguido de algo que não
     começa expressão — a regra de desambiguação do C#. */
  pareceArgumentosDeTipo(): boolean {
    const salvo = this.i;
    try {
      this.argumentosDeTipo();
      const d = this.atual;
      return d.t === 'fim' || (d.t === 'sinal' && ['(', ')', ']', '}', ':', ';', ',', '.', '?', '==', '!=', '|', '^', '&&', '||', '&', '[', '?.'].includes(d.v));
    } catch {
      return false;
    } finally {
      this.i = salvo;
    }
  }

  argumentos(): Argumento[] {
    this.esperar('(');
    const r: Argumento[] = [];
    if (!this.eh(')')) {
      do r.push(this.argumento()); while (this.aceitar(','));
    }
    if (!this.eh(')')) this.esperado(')');
    this.avancar();
    return r;
  }

  argumentosDeIndice(): Argumento[] {
    this.esperar('[');
    const r: Argumento[] = [];
    do r.push(this.argumento()); while (this.aceitar(','));
    this.esperar(']');
    return r;
  }

  argumento(): Argumento {
    let nome: string | null = null;
    if (this.atual.t === 'id' && this.ehEm(1, ':') && !this.ehEm(1, '::')) {
      nome = this.avancar().v;
      this.avancar();
    }
    let modo: Argumento['modo'] = null;
    if (this.eh('out') || this.eh('ref')) {
      modo = this.avancar().v as 'out' | 'ref';
      if (modo === 'out') {
        const salvo = this.i;
        const ini = this.atual.ini;
        if (this.ehId('var') && this.olhar().t === 'id') {
          this.avancar();
          const n = this.avancar();
          return { e: { k: 'nome', nome: n.v, args: null, ini: n.ini, fim: n.fim }, nome, modo, declara: { t: null, nome: n.v, ini } };
        }
        const fim = this.tentarTipo();
        if (fim !== null && this.pecas[fim].t === 'id') {
          const t = this.tipoEscrito();
          const n = this.avancar();
          return { e: { k: 'nome', nome: n.v, args: null, ini: n.ini, fim: n.fim }, nome, modo, declara: { t, nome: n.v, ini } };
        }
        this.i = salvo;
      }
    }
    return { e: this.expressao(), nome, modo };
  }

  switchExpr(e: Expr): Expr {
    this.avancar();
    this.esperar('{');
    const bracos: (Expr & { k: 'switch' })['bracos'] = [];
    while (!this.eh('}')) {
      const iniB = this.atual.ini;
      const p = this.padrao();
      let quando: Expr | null = null;
      if (this.ehId('when')) { this.avancar(); quando = this.expressao(); }
      this.esperar('=>');
      const r = this.expressao();
      bracos.push({ p, quando, r, ini: iniB });
      if (!this.aceitar(',')) break;
    }
    const fim = this.esperar('}').fim;
    return { k: 'switch', e, bracos, ini: e.ini, fim };
  }

  /* ── Padrões ── */

  padrao(): Padrao {
    let a = this.padraoE();
    while (this.ehId('or')) {
      this.avancar();
      const b = this.padraoE();
      a = { k: 'ou', a, b, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  padraoE(): Padrao {
    let a = this.padraoNao();
    while (this.ehId('and')) {
      this.avancar();
      const b = this.padraoNao();
      a = { k: 'e', a, b, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  padraoNao(): Padrao {
    if (this.ehId('not')) {
      const ini = this.avancar().ini;
      const p = this.padraoNao();
      return { k: 'nao', p, ini, fim: p.fim };
    }
    return this.padraoPrimario();
  }

  padraoPrimario(): Padrao {
    const p = this.atual;
    const ini = p.ini;
    if (p.t === 'id' && p.v === '_' ) { this.avancar(); return { k: 'descarte', ini, fim: p.fim }; }
    if (p.t === 'sinal' && ['<', '<=', '>', '>='].includes(p.v)) {
      this.avancar();
      const e = this.binario(8);
      return { k: 'relacional', op: p.v as '<', e, ini, fim: e.fim };
    }
    if (p.t === 'sinal' && p.v === '(') {
      this.avancar();
      const dentro = this.padrao();
      this.esperar(')');
      return dentro;
    }
    if (p.t === 'sinal' && p.v === '{') return this.padraoDePropriedades(null, ini);
    if (p.t === 'id' && p.v === 'var' && this.olhar().t === 'id') {
      this.avancar();
      const n = this.avancar();
      return { k: 'var', nome: n.v, ini, fim: n.fim };
    }
    /* Tipo, com nome ou sem: `Membro m`, `string`, `Membro { Idade: > 10 }`. */
    const fimTipo = this.tentarTipo();
    if (fimTipo !== null && (p.t === 'id' || (p.t === 'chave' && PREDEFINIDOS.has(p.v)))) {
      const depois = this.pecas[fimTipo];
      const ehTipo = depois.t === 'id' && !['and', 'or', 'when'].includes(depois.v)
        || (depois.t === 'sinal' && depois.v === '{')
        || (p.t === 'chave' && PREDEFINIDOS.has(p.v))
        || (p.t === 'id' && /^[A-Z]/.test(p.v) && !(depois.t === 'sinal' && depois.v === '.') && this.pecas[fimTipo - 1].t !== 'id' ? false : false);
      if (ehTipo) {
        const t = this.tipoEscrito();
        if (this.eh('{')) return this.padraoDePropriedades(t, ini);
        let nome: string | null = null;
        if (this.atual.t === 'id' && !['and', 'or', 'when'].includes(this.atual.v)) nome = this.avancar().v;
        return { k: 'tipo', t, nome, ini, fim: this.pecas[this.i - 1].fim };
      }
    }
    const e = this.binario(8);
    /* Um nome solto que é tipo (`case Gerente:`) é decidido pelo analisador. */
    return { k: 'constante', e, ini, fim: e.fim };
  }

  padraoDePropriedades(t: TipoEscrito | null, ini: number): Padrao {
    this.esperar('{');
    const campos: { nome: string; p: Padrao }[] = [];
    while (!this.eh('}')) {
      const n = this.identificador();
      this.esperar(':');
      campos.push({ nome: n.v, p: this.padrao() });
      if (!this.aceitar(',')) break;
    }
    this.esperar('}');
    let nome: string | null = null;
    if (this.atual.t === 'id' && !['and', 'or', 'when'].includes(this.atual.v)) nome = this.avancar().v;
    return { k: 'propriedades', t, campos, nome, ini, fim: this.pecas[this.i - 1].fim };
  }

  /* ── O primário ── */

  primario(): Expr {
    const p = this.atual;
    const ini = p.ini;
    switch (p.t) {
      case 'int': {
        this.avancar();
        const tipo = p.sufixo === 'l' ? 'long' : p.sufixo === 'u' ? 'uint' : p.sufixo === 'ul' ? 'ulong' : 'int';
        return { k: 'num', v: p.v.replace(/_/g, ''), tipo, ini, fim: p.fim };
      }
      case 'real': {
        this.avancar();
        const tipo = p.sufixo === 'm' ? 'decimal' : p.sufixo === 'f' ? 'float' : 'double';
        return { k: 'num', v: p.v.replace(/_/g, ''), tipo, ini, fim: p.fim };
      }
      case 'char': this.avancar(); return { k: 'char', v: p.valor!, ini, fim: p.fim };
      case 'texto': {
        this.avancar();
        if (!p.partes) return { k: 'texto', v: p.valor!, ini, fim: p.fim };
        return { k: 'interp', partes: p.partes.map(x => this.parteInterpolada(x)), ini, fim: p.fim };
      }
      case 'id': {
        if (p.v === 'nameof' && this.ehEm(1, '(')) {
          this.avancar();
          this.avancar();
          let n = this.identificador().v;
          while (this.aceitar('.')) n = this.identificador().v;
          const fim = this.esperar(')').fim;
          return { k: 'nameof', nome: n, ini, fim };
        }
        this.avancar();
        let args: TipoEscrito[] | null = null;
        if (this.eh('<') && this.pareceArgumentosDeTipo()) args = this.argumentosDeTipo();
        return { k: 'nome', nome: p.v, args, ini, fim: this.pecas[this.i - 1].fim };
      }
      case 'chave':
        switch (p.v) {
          case 'true': case 'false': this.avancar(); return { k: 'bool', v: p.v === 'true', ini, fim: p.fim };
          case 'null': this.avancar(); return { k: 'null', ini, fim: p.fim };
          case 'this': this.avancar(); return { k: 'this', ini, fim: p.fim };
          case 'base': this.avancar(); return { k: 'base', ini, fim: p.fim };
          case 'new': return this.novo();
          case 'default': {
            this.avancar();
            if (this.aceitar('(')) {
              const t = this.tipoEscrito();
              const fim = this.esperar(')').fim;
              return { k: 'default', t, ini, fim };
            }
            return { k: 'default', t: null, ini, fim: p.fim };
          }
          case 'typeof': {
            this.avancar();
            this.esperar('(');
            const t = this.tipoEscrito();
            const fim = this.esperar(')').fim;
            return { k: 'typeof', t, ini, fim };
          }
          case 'delegate': throw new NaoSuportado(p.ini, p.fim, 'método anônimo com delegate');
          case 'checked': case 'unchecked': case 'sizeof': case 'stackalloc':
            throw new NaoSuportado(p.ini, p.fim, p.v);
        }
        if (PREDEFINIDOS.has(p.v)) {
          this.avancar();
          return { k: 'tipoPre', nome: p.v, ini, fim: p.fim };
        }
        this.erro('CS1525', `Termo de expressão inválido "${p.v}"`);
        break;
      case 'sinal':
        if (p.v === '(') {
          this.avancar();
          const e = this.expressao();
          if (this.eh(',')) {
            const itens: { e: Expr; nome: string | null }[] = [{ e, nome: null }];
            while (this.aceitar(',')) itens.push({ e: this.expressao(), nome: null });
            const fim = this.esperar(')').fim;
            return { k: 'tupla', itens, ini, fim };
          }
          const fim = this.esperar(')').fim;
          return { k: 'paren', e, ini, fim };
        }
        if (p.v === '[') {
          /* A expressão de coleção do C# 12: `List<int> notas = [7, 8];`. */
          this.avancar();
          const itens: Expr[] = [];
          while (!this.eh(']')) {
            if (this.eh('..')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'o espalhamento (..) em expressão de coleção');
            itens.push(this.expressao());
            if (!this.aceitar(',')) break;
          }
          const fim = this.esperar(']').fim;
          return { k: 'colecao', itens, ini, fim };
        }
        break;
      case 'fim': {
        const anterior = this.pecas[Math.max(this.i - 1, 0)];
        throw new ErroDeSintaxe(anterior.fim, anterior.fim, 'CS1733', 'Expressão esperada');
      }
    }
    this.erro('CS1525', `Termo de expressão inválido "${p.v}"`);
  }

  parteInterpolada(x: ParteInterpolada): string | { e: Expr; alinhamento?: Expr; formato?: string } {
    if (typeof x === 'string') return x;
    if (x.pecas.length === 1) throw new ErroDeSintaxe(x.ini, x.fim, 'CS1733', 'Expressão esperada');
    const e = lerExpressaoDePecas(x.pecas, this.fonte);
    const alinhamento = x.alinhamento ? lerExpressaoDePecas(x.alinhamento, this.fonte) : undefined;
    return { e, alinhamento, formato: x.formato };
  }

  novo(): Expr {
    const ini = this.avancar().ini;
    /* `new()` com o tipo vindo do lado de lá: `Membro m = new("Ana");`. */
    if (this.eh('(')) {
      const args = this.argumentos();
      const init = this.eh('{') ? this.inicializador() : null;
      return { k: 'novo', t: null, args, init, ini, fim: this.pecas[this.i - 1].fim };
    }
    /* `new { Nome = "Ana" }`: o objeto anônimo. */
    if (this.eh('{')) {
      this.avancar();
      const campos: { nome: string; e: Expr; ini: number }[] = [];
      while (!this.eh('}')) {
        const iniC = this.atual.ini;
        if (this.atual.t === 'id' && this.ehEm(1, '=')) {
          const n = this.avancar().v;
          this.avancar();
          campos.push({ nome: n, e: this.expressao(), ini: iniC });
        } else {
          const e = this.expressao();
          const nome = e.k === 'nome' ? e.nome : e.k === 'membro' ? e.nome : null;
          if (!nome) this.erro('CS0746', 'Declarador de membro de tipo anônimo inválido. Membros de tipo anônimo devem ser declarados com uma atribuição de membro, nome simples ou acesso de membro.');
          campos.push({ nome, e, ini: iniC });
        }
        if (!this.aceitar(',')) break;
      }
      const fim = this.esperar('}').fim;
      return { k: 'anonimo', campos, ini, fim };
    }
    /* `new[] { 1, 2 }`. */
    if (this.eh('[')) {
      this.avancar();
      this.esperar(']');
      const v = this.expressaoOuInicializadorDeVetor() as Expr & { k: 'novoVetor' };
      return { ...v, ini };
    }
    const salvo = this.i;
    const t = this.tipoBaseDoNovo();
    if (this.eh('[')) {
      /* `new int[3]` ou `new int[] { 1, 2 }`. */
      this.avancar();
      let tamanho: Expr | null = null;
      if (!this.eh(']')) tamanho = this.expressao();
      this.esperar(']');
      let itens: Expr[] | null = null;
      if (this.eh('{')) itens = (this.expressaoOuInicializadorDeVetor() as Expr & { k: 'novoVetor' }).itens;
      return { k: 'novoVetor', t, tamanho, itens, ini, fim: this.pecas[this.i - 1].fim };
    }
    void salvo;
    let args: Argumento[] | null = null;
    if (this.eh('(')) args = this.argumentos();
    const init = this.eh('{') ? this.inicializador() : null;
    if (!args && !init) this.erro('CS1526', 'Uma expressão new requer uma lista de argumentos ou (), [] ou {} após o tipo');
    return { k: 'novo', t, args, init, ini, fim: this.pecas[this.i - 1].fim };
  }

  /* O tipo do `new`, sem ler o `[` do vetor como parte do tipo. */
  tipoBaseDoNovo(): TipoEscrito {
    const ini = this.atual.ini;
    const p = this.atual;
    if (p.t === 'chave' && PREDEFINIDOS.has(p.v)) {
      this.avancar();
      return { k: 'nome', nome: p.v, args: [], ini, fim: p.fim };
    }
    let nome = this.identificador().v;
    while (this.eh('.') && this.olhar().t === 'id') {
      this.avancar();
      nome += '.' + this.avancar().v;
    }
    let args: TipoEscrito[] = [];
    if (this.eh('<')) args = this.argumentosDeTipo();
    let t: TipoEscrito = { k: 'nome', nome, args, ini, fim: this.pecas[this.i - 1].fim };
    if (this.eh('?')) {
      this.avancar();
      t = { k: 'anulavel', t, ini, fim: this.pecas[this.i - 1].fim };
    }
    return t;
  }

  inicializador(): Inicializador {
    this.esperar('{');
    /* `{ Nome = "Ana" }` é de objeto; `{ ["a"] = 1 }` e `{ { "a", 1 } }` são
       de dicionário; `{ 1, 2 }` é de coleção. */
    if (this.atual.t === 'id' && this.ehEm(1, '=') && !this.ehEm(1, '==')) {
      const campos: { nome: string; e: Expr; ini: number }[] = [];
      while (!this.eh('}')) {
        const n = this.identificador();
        this.esperar('=');
        campos.push({ nome: n.v, e: this.eh('{') ? this.inicializadorAninhado() : this.expressao(), ini: n.ini });
        if (!this.aceitar(',')) break;
      }
      this.esperar('}');
      return { k: 'objeto', campos };
    }
    if (this.eh('[')) {
      const pares: { chave: Expr; valor: Expr }[] = [];
      while (!this.eh('}')) {
        this.esperar('[');
        const chave = this.expressao();
        this.esperar(']');
        this.esperar('=');
        pares.push({ chave, valor: this.expressao() });
        if (!this.aceitar(',')) break;
      }
      this.esperar('}');
      return { k: 'dicionario', pares };
    }
    if (this.eh('{')) {
      const pares: { chave: Expr; valor: Expr }[] = [];
      while (!this.eh('}')) {
        this.esperar('{');
        const chave = this.expressao();
        this.esperar(',');
        const valor = this.expressao();
        this.esperar('}');
        pares.push({ chave, valor });
        if (!this.aceitar(',')) break;
      }
      this.esperar('}');
      return { k: 'dicionario', pares };
    }
    const itens: Expr[] = [];
    while (!this.eh('}')) {
      itens.push(this.expressao());
      if (!this.aceitar(',')) break;
    }
    this.esperar('}');
    return { k: 'colecao', itens };
  }

  inicializadorAninhado(): Expr {
    const ini = this.atual.ini;
    const init = this.inicializador();
    return { k: 'novo', t: null, args: null, init, ini, fim: this.pecas[this.i - 1].fim };
  }
}
