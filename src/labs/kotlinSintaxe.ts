import { lerPecas, ErroDeLeitura, type Peca } from './kotlinLexico';

/**
 * A árvore do Kotlin da plataforma, e o leitor que a monta.
 *
 * Cobre o pedaço da linguagem que a CC-MB003 ensina e o que uma atividade do
 * Android do tamanho dela usa: `val` e `var`, funções com parâmetro padrão e
 * nomeado, classes com construtor primário, `data class`, herança, interface,
 * `object` (o anônimo inclusive, que é como se escreve um ouvinte de sensor),
 * `enum class`, `if` e `when` como expressão, os operadores do nulo seguro,
 * funções anônimas com `it` e a que vem depois dos parênteses, anotações, e
 * propriedade delegada com `by` — que é o `var x by remember { ... }` do
 * Compose.
 *
 * O que fica de fora não é ignorado em silêncio: o leitor recusa com uma
 * frase que diz que aquilo não cabe no simulador (`NaoSuportado`), pela
 * razão do simulador de Dart.
 *
 * **A quebra de linha termina a instrução**, e é o léxico que diz onde houve
 * quebra. A regra é a do Kotlin: a expressão continua na linha de baixo só se
 * ela começa com `.`, `?.`, `?:`, `&&`, `||` ou `else`; um `+` no começo da
 * linha é o sinal de um número novo, e não a continuação da conta de cima.
 */

export interface No { ini: number; fim: number }

export interface TipoEscrito extends No {
  nome: string;
  args: TipoEscrito[];
  anulavel: boolean;
  /**
   * Só em `(Int) -> String`: os parâmetros e o retorno. `receptor` é o tipo
   * antes do ponto em `ColumnScope.() -> Unit`, e `composable` a anotação
   * escrita na frente — `@Composable () -> Unit` é outro tipo de função.
   */
  funcao?: { params: TipoEscrito[]; retorno: TipoEscrito; receptor?: TipoEscrito; composable?: boolean; suspensa?: boolean };
}

export interface Arg extends No { nome?: string; e: Expr; espalha?: boolean }

export interface ParamDeLambda extends No { nome: string; tipo?: TipoEscrito; desestrutura?: string[] }

export type Ramo = No & { condicoes: Condicao[] | null; corpo: Instr };
export type Condicao = No & (
  | { k: 'valor'; e: Expr }
  | { k: 'em'; e: Expr; negado: boolean }
  | { k: 'eh'; tipo: TipoEscrito; negado: boolean }
);

export type Expr = No & (
  | { k: 'int'; v: number }
  | { k: 'long'; v: bigint }
  | { k: 'double'; v: number }
  | { k: 'float'; v: number }
  | { k: 'char'; v: string }
  | { k: 'texto'; partes: (string | Expr)[] }
  | { k: 'bool'; v: boolean }
  | { k: 'null' }
  | { k: 'nome'; nome: string }
  | { k: 'this'; rotulo?: string }
  | { k: 'super' }
  | { k: 'membro'; alvo: Expr; nome: string; seguro: boolean; posNome: number }
  | { k: 'indice'; alvo: Expr; indices: Expr[] }
  /** `lambda` é a função escrita depois dos parênteses, que o Kotlin passa como último argumento. */
  | { k: 'chamada'; alvo: Expr; args: Arg[]; tipoArgs?: TipoEscrito[]; lambda?: Expr; posAbre: number }
  | { k: 'unario'; op: '-' | '+' | '!'; e: Expr }
  | { k: 'prefixo'; op: '++' | '--'; e: Expr }
  | { k: 'posfixo'; op: '++' | '--' | '!!'; e: Expr }
  /** Inclui as chamadas infixas — `to`, `until`, `downTo`, `step` — pelo nome em `op`. */
  | { k: 'binario'; op: string; a: Expr; b: Expr; posOp: number }
  | { k: 'logico'; op: '&&' | '||'; a: Expr; b: Expr; posOp: number }
  | { k: 'elvis'; a: Expr; b: Expr; posOp: number }
  | { k: 'em'; e: Expr; colecao: Expr; negado: boolean; posOp: number }
  | { k: 'eh'; e: Expr; tipo: TipoEscrito; negado: boolean }
  | { k: 'como'; e: Expr; tipo: TipoEscrito; seguro: boolean }
  /** `params` nulo é a função sem `->`, que recebe o `it`. */
  | { k: 'lambda'; params: ParamDeLambda[] | null; corpo: Instr[] }
  | { k: 'se'; c: Expr; entao: Instr; senao?: Instr }
  | { k: 'quando'; sujeito?: Expr; nomeDoSujeito?: string; ramos: Ramo[] }
  | { k: 'tente'; corpo: Instr; capturas: Captura[]; finalmente?: Instr }
  | { k: 'lance'; e: Expr }
  | { k: 'retorne'; e?: Expr; rotulo?: string }
  | { k: 'pare' }
  | { k: 'continue' }
  /** `Classe::class`, que as anotações de Compose usam. */
  | { k: 'refClasse'; nome: string }
  /** `::funcao`: a referência a uma função de cima. */
  | { k: 'refFuncao'; nome: string }
  | { k: 'objeto'; classe: DeclDeClasse }
);

export interface Captura extends No { nome: string; tipo: TipoEscrito; corpo: Instr }

export type Instr = No & (
  | { k: 'bloco'; corpo: Instr[] }
  | { k: 'decl'; decl: DeclDePropriedade }
  | { k: 'atrib'; op: string; alvo: Expr; valor: Expr; posOp: number }
  | { k: 'expr'; e: Expr }
  | { k: 'para'; nome: string; desestrutura?: string[]; posNome: number; tipo?: TipoEscrito; iteravel: Expr; corpo: Instr; rotulo?: string }
  | { k: 'enquanto'; c: Expr; corpo: Instr }
  | { k: 'faca'; corpo: Instr; c: Expr }
  | { k: 'funcaoLocal'; decl: DeclDeFuncao }
);

export interface Param extends No {
  nome: string;
  posNome: number;
  tipo: TipoEscrito;
  padrao?: Expr;
  vararg: boolean;
  /** No construtor primário: `val`/`var` faz do parâmetro uma propriedade. */
  prop?: 'val' | 'var';
  modificadores: string[];
}

export interface Anotacao extends No { nome: string; args: Arg[] }

export interface DeclDeFuncao extends No {
  nome: string;
  posNome: number;
  /** `fun String.gritar()`: o tipo antes do ponto. */
  receptor?: TipoEscrito;
  tipoParams: string[];
  /** `fun <T : Comparable<T>> ...`: o limite de cada parâmetro de tipo. */
  limites: (TipoEscrito | undefined)[];
  params: Param[];
  retorno?: TipoEscrito;
  /** `null` na função abstrata ou de interface sem corpo. */
  corpo: ({ k: 'bloco'; corpo: Instr[] } | { k: 'expr'; e: Expr }) & No | null;
  modificadores: string[];
  anotacoes: Anotacao[];
}

export interface DeclDePropriedade extends No {
  mod: 'val' | 'var';
  nome: string;
  posNome: number;
  desestrutura?: { nome: string; ini: number; fim: number }[];
  /** `val List<Int>.ultimo`: o tipo antes do ponto, na propriedade de extensão. */
  receptor?: TipoEscrito;
  tipoParams: string[];
  tipo?: TipoEscrito;
  init?: Expr;
  /** `by lazy { ... }`, `by remember { ... }`. */
  delegado?: Expr;
  getter?: ({ k: 'bloco'; corpo: Instr[] } | { k: 'expr'; e: Expr }) & No;
  setter?: { param: string; corpo: Instr } & No;
  /** `private set`: o setter existe, mas só a classe o usa. */
  setterPrivado?: boolean;
  modificadores: string[];
  anotacoes: Anotacao[];
}

export interface Supertipo extends No { tipo: TipoEscrito; args?: Arg[] }

export interface DeclDeClasse extends No {
  nome: string;
  posNome: number;
  tipo: 'class' | 'interface' | 'object' | 'enum' | 'companion';
  modificadores: string[];
  anotacoes: Anotacao[];
  tipoParams: string[];
  /** `List<out E>`: o parâmetro em que a lista de `Int` cabe onde se pede a de `Number`. */
  covariantes: boolean[];
  primario: Param[] | null;
  supertipos: Supertipo[];
  propriedades: DeclDePropriedade[];
  funcoes: DeclDeFuncao[];
  inits: Instr[];
  /** A ordem em que propriedades e `init` aparecem, que é a ordem em que rodam. */
  ordem: ({ k: 'prop'; i: number } | { k: 'init'; i: number })[];
  companheiro?: DeclDeClasse;
  aninhadas: DeclDeClasse[];
  valores: { nome: string; args: Arg[]; ini: number; fim: number }[];
  secundarios: { params: Param[]; delega: Arg[]; corpo?: Instr; ini: number; fim: number }[];
}

export interface Importacao extends No { caminho: string; apelido?: string; tudo: boolean }

export interface ArquivoKotlin {
  arquivo: string;
  fonte: string;
  pacote?: string;
  importacoes: Importacao[];
  classes: DeclDeClasse[];
  funcoes: DeclDeFuncao[];
  propriedades: DeclDePropriedade[];
}

/** Erro de leitura, com a mensagem do `kotlinc`. */
export class ErroDeSintaxe extends Error {
  constructor(public ini: number, public fim: number, mensagem: string) { super(mensagem); }
}

/** O que a linguagem tem e o simulador não. */
export class NaoSuportado extends Error {
  constructor(public ini: number, public fim: number, oQue: string) {
    super(`O simulador de Kotlin da plataforma não tem ${oQue}. Ele cobre o que a vereda ensina — escreva sem isso, ou confira no computador do clube.`);
  }
}

const MODIFICADORES = new Set([
  'private', 'public', 'internal', 'protected', 'override', 'open', 'abstract', 'final', 'data', 'enum',
  'sealed', 'lateinit', 'const', 'inner', 'companion', 'suspend', 'inline', 'operator', 'infix', 'vararg',
  'tailrec', 'external', 'annotation', 'value', 'noinline', 'crossinline', 'reified',
]);
const RECUSADOS = new Set(['sealed', 'inner', 'inline', 'tailrec', 'external', 'annotation', 'value', 'reified', 'noinline', 'crossinline']);

const OPS_DE_ATRIBUICAO = new Set(['=', '+=', '-=', '*=', '/=', '%=']);
const INFIXAS = new Set(['to', 'until', 'downTo', 'step', 'and', 'or', 'xor', 'shl', 'shr', 'ushr']);

/**
 * `biblioteca` é para os arquivos da plataforma que declaram a biblioteca
 * padrão: só eles podem escrever `external`, a função sem corpo cuja conta
 * mora em TypeScript.
 */
export function lerArquivoKotlin(arquivo: string, fonte: string, biblioteca = false): ArquivoKotlin {
  let pecas: Peca[];
  try {
    pecas = lerPecas(fonte);
  } catch (e) {
    if (e instanceof ErroDeLeitura) throw new ErroDeSintaxe(e.ini, e.fim, e.message);
    throw e;
  }
  return new Leitor(pecas, arquivo, fonte, biblioteca).arquivo();
}

class Leitor {
  private p = 0;
  constructor(private pecas: Peca[], private nomeDoArquivo: string, private fonte: string, private biblioteca = false) {}

  private get atual(): Peca { return this.pecas[this.p]; }
  private olhar(n = 0): Peca { return this.pecas[Math.min(this.p + n, this.pecas.length - 1)]; }
  private anterior(): Peca { return this.pecas[Math.max(0, this.p - 1)]; }
  private avancar(): Peca { const x = this.pecas[this.p]; if (this.p < this.pecas.length - 1) this.p++; return x; }
  private eh(v: string, n = 0): boolean { const x = this.olhar(n); return (x.t === 'sinal' || x.t === 'chave' || x.t === 'id') && x.v === v; }
  private ehSinal(v: string, n = 0): boolean { const x = this.olhar(n); return x.t === 'sinal' && x.v === v; }
  private aceitar(v: string): boolean { if (this.eh(v)) { this.avancar(); return true; } return false; }
  private ehNome(n = 0): boolean { return this.olhar(n).t === 'id'; }

  private erro(x: Peca, msg: string): ErroDeSintaxe {
    return new ErroDeSintaxe(x.ini, x.fim, `syntax error: ${msg}`);
  }

  /*
    O que falta no fim da linha, o `kotlinc` aponta no fim da linha: o
    parêntese esquecido de `println("oi"` é acusado logo depois do `"oi"`, e
    não na chave da linha de baixo — que mandaria procurar no lugar errado.
  */
  private esperar(v: string): Peca {
    if (this.eh(v)) return this.avancar();
    throw this.faltando(`Expecting '${v}'.`);
  }

  private faltando(msg: string): ErroDeSintaxe {
    if (this.atual.quebra && this.p > 0) {
      const ant = this.anterior();
      return new ErroDeSintaxe(ant.fim, ant.fim, `syntax error: ${msg}`);
    }
    return this.erro(this.atual, msg);
  }

  private nome(msg = 'Expecting an element.'): Peca {
    if (this.atual.t === 'id') return this.avancar();
    throw this.erro(this.atual, msg);
  }

  /* O fim de uma instrução: ponto e vírgula, quebra de linha, chave que fecha ou o fim do arquivo. */
  private fimDeInstrucao() {
    if (this.aceitar(';')) { while (this.aceitar(';')) { /* `;;` é permitido */ } return; }
    if (this.atual.quebra || this.ehSinal('}') || this.atual.t === 'fim') return;
    throw this.erro(this.atual, 'Unexpected tokens (use \';\' to separate expressions on the same line).');
  }

  arquivo(): ArquivoKotlin {
    const r: ArquivoKotlin = { arquivo: this.nomeDoArquivo, fonte: this.fonte, importacoes: [], classes: [], funcoes: [], propriedades: [] };
    if (this.ehSinal('@') && this.eh('file', 1)) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'anotação de arquivo');
    if (this.eh('package')) {
      this.avancar();
      r.pacote = this.caminho();
      this.fimDeInstrucao();
    }
    while (this.eh('import')) {
      const ini = this.avancar().ini;
      let caminho = this.nome().v;
      let tudo = false;
      while (this.ehSinal('.')) {
        this.avancar();
        if (this.ehSinal('*')) { this.avancar(); tudo = true; break; }
        caminho += '.' + this.nome().v;
      }
      let apelido: string | undefined;
      if (this.aceitar('as')) apelido = this.nome().v;
      r.importacoes.push({ caminho, apelido, tudo, ini, fim: this.anterior().fim });
      this.fimDeInstrucao();
    }
    while (this.atual.t !== 'fim') {
      if (this.aceitar(';')) continue;
      const anotacoes = this.anotacoes();
      const mods = this.modificadores();
      if (this.eh('fun')) { r.funcoes.push(this.funcao(mods, anotacoes, false)); continue; }
      if (this.eh('val') || this.eh('var')) { r.propriedades.push(this.propriedade(mods, anotacoes, false)); this.fimDeInstrucao(); continue; }
      if (this.eh('class') || this.eh('interface') || this.eh('object')) { r.classes.push(this.classe(mods, anotacoes)); continue; }
      if (this.eh('typealias')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'typealias');
      throw this.erro(this.atual, 'Expecting a top level declaration.');
    }
    return r;
  }

  private caminho(): string {
    let c = this.nome().v;
    while (this.ehSinal('.') && this.ehNome(1)) { this.avancar(); c += '.' + this.avancar().v; }
    return c;
  }

  private anotacoes(): Anotacao[] {
    const r: Anotacao[] = [];
    while (this.ehSinal('@')) {
      const ini = this.avancar().ini;
      let nome = this.nome().v;
      while (this.ehSinal('.') && this.ehNome(1)) { this.avancar(); nome += '.' + this.avancar().v; }
      const args = this.ehSinal('(') && !this.atual.quebra ? this.argumentos().args : [];
      r.push({ nome, args, ini, fim: this.anterior().fim });
    }
    return r;
  }

  /**
   * Os modificadores antes de uma declaração. `data`, `open` e companhia são
   * palavras comuns em outro lugar, então só contam como modificador se o
   * que vem depois é outra declaração — `val data = 3` continua valendo.
   */
  private modificadores(): string[] {
    const r: string[] = [];
    while (this.ehNome() && MODIFICADORES.has(this.atual.v)) {
      const seguinte = this.olhar(1);
      const declara = (seguinte.t === 'chave' && ['fun', 'val', 'var', 'class', 'interface', 'object'].includes(seguinte.v))
        || (seguinte.t === 'id' && (MODIFICADORES.has(seguinte.v) || seguinte.v === 'constructor' || seguinte.v === 'init'))
        || (seguinte.t === 'sinal' && seguinte.v === '@');
      if (!declara) break;
      const m = this.avancar();
      if (RECUSADOS.has(m.v) && !(this.biblioteca && m.v === 'external')) throw new NaoSuportado(m.ini, m.fim, `o modificador "${m.v}"`);
      r.push(m.v);
      this.anotacoes();
    }
    return r;
  }

  /* ── Tipos ─────────────────────────────────────────────────────────── */

  private tipo(): TipoEscrito {
    const ini = this.atual.ini;
    /* `suspend () -> Unit`: a função que pode parar no meio, e que só uma corrotina chama. */
    if (this.eh('suspend') && (this.ehSinal('(', 1) || this.ehNome(1))) {
      this.avancar();
      const t = this.tipo();
      if (!t.funcao) throw this.erro(this.atual, 'Expecting \'->\'.');
      t.funcao.suspensa = true;
      return { ...t, ini };
    }
    if (this.ehSinal('@')) {
      /* Na frente de um tipo a anotação não leva argumentos: o `(` de
         `@Composable () -> Unit` já é o tipo de função. */
      const nomes: string[] = [];
      while (this.ehSinal('@')) { this.avancar(); nomes.push(this.nome().v); }
      const t = this.tipo();
      if (t.funcao && nomes.includes('Composable')) t.funcao.composable = true;
      return { ...t, ini };
    }
    if (this.ehSinal('(')) {
      /* `(Int, String) -> Boolean`, ou um tipo entre parênteses: `(() -> Unit)?`. */
      this.avancar();
      const params: TipoEscrito[] = [];
      while (!this.ehSinal(')')) {
        if (this.ehNome() && this.ehSinal(':', 1)) { this.avancar(); this.avancar(); }
        params.push(this.tipo());
        if (!this.aceitar(',')) break;
      }
      this.esperar(')');
      if (this.ehSinal('->')) {
        this.avancar();
        const retorno = this.tipo();
        return { nome: 'Function', args: [], anulavel: false, funcao: { params, retorno }, ini, fim: this.anterior().fim };
      }
      if (params.length !== 1) throw this.erro(this.atual, 'Expecting \'->\'.');
      const t = params[0];
      return { ...t, anulavel: this.aceitar('?') || t.anulavel, ini, fim: this.anterior().fim };
    }
    let nome = this.nome('Type expected.').v;
    /* `Map.Entry` é um nome só; `T.let(` é o tipo `T` e a função `let`. */
    while (this.ehSinal('.') && this.ehNome(1) && !this.ehSinal('(', 2)) { this.avancar(); nome += '.' + this.avancar().v; }
    const args: TipoEscrito[] = [];
    if (this.ehSinal('<')) {
      this.avancar();
      do {
        if (this.ehSinal('*')) {
          const x = this.avancar();
          args.push({ nome: '*', args: [], anulavel: false, ini: x.ini, fim: x.fim });
        } else {
          if ((this.eh('out') || this.eh('in')) && (this.ehNome(1) || this.ehSinal('(', 1))) this.avancar();
          args.push(this.tipo());
        }
      } while (this.aceitar(','));
      this.esperar('>');
    }
    const anulavel = this.aceitar('?');
    const t: TipoEscrito = { nome, args, anulavel, ini, fim: this.anterior().fim };
    /* `ColumnScope.() -> Unit`: o tipo de função com receptor. */
    if (this.ehSinal('.') && this.ehSinal('(', 1)) {
      this.avancar();
      const f = this.tipo();
      if (!f.funcao) throw this.erro(this.atual, 'Expecting \'->\'.');
      f.funcao.receptor = t;
      return { ...f, ini };
    }
    return t;
  }

  /**
   * Se `<` começa uma lista de tipos, e não uma comparação: `listOf<Int>()`
   * contra `a < b`. Espia até o `>` e confere o que vem depois.
   */
  private ehListaDeTipos(): boolean {
    if (!this.ehSinal('<')) return false;
    let nivel = 0;
    for (let j = this.p; j < this.pecas.length; j++) {
      const y = this.pecas[j];
      if (y.t === 'sinal' && y.v === '<') nivel++;
      else if (y.t === 'sinal' && y.v === '>') {
        nivel--;
        if (nivel === 0) {
          const d = this.pecas[j + 1];
          return !!d && d.t === 'sinal' && ['(', '{'].includes(d.v) && !d.quebra;
        }
      } else if (!(y.t === 'id' || (y.t === 'sinal' && [',', '?', '.', '(', ')', '->', '*', ':'].includes(y.v)) || (y.t === 'chave' && y.v === 'in'))) return false;
    }
    return false;
  }

  /* ── Declarações ───────────────────────────────────────────────────── */

  /** A última lista de parâmetros de tipo lida: quais são `out`, e o limite de cada um. */
  private ultimaVariancia: boolean[] = [];
  private ultimosLimites: (TipoEscrito | undefined)[] = [];

  private tipoParams(): string[] {
    const r: string[] = [];
    this.ultimaVariancia = [];
    this.ultimosLimites = [];
    if (!this.ehSinal('<')) return r;
    this.avancar();
    do {
      let out = false;
      if (this.eh('out') || this.eh('in')) out = this.avancar().v === 'out';
      r.push(this.nome().v);
      this.ultimaVariancia.push(out);
      this.ultimosLimites.push(this.aceitar(':') ? this.tipo() : undefined);
    } while (this.aceitar(','));
    this.esperar('>');
    return r;
  }

  /**
   * O receptor de uma extensão: `String.gritar`, `List<T>.ultimo`,
   * `Collection<T>?.vazia`. O léxico entrega `?.` grudado, então a
   * interrogação do tipo anulável chega junto com o ponto.
   */
  private receptorAntesDoNome(): TipoEscrito | undefined {
    if (!this.ehNome() || !(this.ehSinal('.', 1) || this.ehSinal('<', 1) || this.ehSinal('?.', 1))) return undefined;
    const salvo = this.p;
    try {
      const t = this.tipo();
      if ((this.ehSinal('.') || this.ehSinal('?.')) && this.ehNome(1)) {
        const anulavel = this.avancar().v === '?.';
        return anulavel ? { ...t, anulavel: true } : t;
      }
      /* `val Int.absoluteValue`: o nome com ponto engoliu o da propriedade. */
      if (t.nome.includes('.') && !t.args.length && !t.anulavel) {
        const partes = t.nome.split('.');
        this.p = salvo;
        const ini = this.atual.ini;
        let nome = this.avancar().v;
        for (let k = 1; k < partes.length - 1; k++) { this.avancar(); nome += '.' + this.avancar().v; }
        const fim = this.anterior().fim;
        this.avancar();
        return { nome, args: [], anulavel: false, ini, fim };
      }
    } catch { /* não era receptor */ }
    this.p = salvo;
    return undefined;
  }

  private funcao(modificadores: string[], anotacoes: Anotacao[], noCorpoDeInterface: boolean): DeclDeFuncao {
    const ini = this.esperar('fun').ini;
    const tipoParams = this.tipoParams();
    const limites = this.ultimosLimites;
    /* `fun String.gritar()`: a função de extensão. */
    const receptor = this.receptorAntesDoNome();
    const n = this.nome('Function declaration must have a name.');
    if (this.ehSinal('<')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'parâmetro de tipo depois do nome da função');
    const params = this.parametros(false);
    let retorno: TipoEscrito | undefined;
    if (this.aceitar(':')) retorno = this.tipo();
    if (this.eh('where')) throw new NaoSuportado(this.atual.ini, this.atual.fim, '"where"');
    let corpo: DeclDeFuncao['corpo'] = null;
    if (this.ehSinal('{')) {
      const b = this.bloco();
      corpo = { k: 'bloco', corpo: b.corpo, ini: b.ini, fim: b.fim };
    } else if (this.ehSinal('=')) {
      this.avancar();
      const e = this.expressao();
      corpo = { k: 'expr', e, ini: e.ini, fim: e.fim };
      this.fimDeInstrucao();
    } else if (!noCorpoDeInterface && !modificadores.includes('abstract') && !modificadores.includes('external')) {
      throw new ErroDeSintaxe(ini, ini, `function '${n.v}' must have a body.`);
    }
    return { nome: n.v, posNome: n.ini, receptor, tipoParams, limites, params, retorno, corpo, modificadores, anotacoes, ini, fim: this.anterior().fim };
  }

  private parametros(primario: boolean): Param[] {
    this.esperar('(');
    const r: Param[] = [];
    while (!this.ehSinal(')')) {
      this.anotacoes();
      const ini = this.atual.ini;
      const modificadores: string[] = [];
      while (this.ehNome() && MODIFICADORES.has(this.atual.v) && (this.ehNome(1) || this.eh('val', 1) || this.eh('var', 1))) {
        modificadores.push(this.avancar().v);
      }
      let prop: 'val' | 'var' | undefined;
      if (this.eh('val') || this.eh('var')) {
        if (!primario) throw this.erro(this.atual, `'${this.atual.v}' on function parameter is prohibited.`);
        prop = this.avancar().v as 'val' | 'var';
      }
      const n = this.nome('Parameter name expected.');
      if (!this.ehSinal(':')) throw this.erro(this.atual, 'Parameters must have type annotation.');
      this.avancar();
      const tipo = this.tipo();
      let padrao: Expr | undefined;
      if (this.aceitar('=')) padrao = this.expressao();
      r.push({ nome: n.v, posNome: n.ini, tipo, padrao, vararg: modificadores.includes('vararg'), prop, modificadores, ini, fim: this.anterior().fim });
      if (!this.aceitar(',')) break;
    }
    this.esperar(')');
    return r;
  }

  private corpoDeAcessor(): NonNullable<DeclDePropriedade['getter']> {
    if (this.ehSinal('{')) {
      const b = this.bloco();
      return { k: 'bloco', corpo: b.corpo, ini: b.ini, fim: b.fim };
    }
    this.esperar('=');
    const e = this.expressao();
    return { k: 'expr', e, ini: e.ini, fim: e.fim };
  }

  private propriedade(modificadores: string[], anotacoes: Anotacao[], local: boolean): DeclDePropriedade {
    const ini = this.atual.ini;
    const mod = this.avancar().v as 'val' | 'var';
    const tipoParams = local ? [] : this.tipoParams();
    /* `val List<Int>.ultimo`: a propriedade de extensão. */
    const receptor = local ? undefined : this.receptorAntesDoNome();
    let nome: Peca;
    let desestrutura: DeclDePropriedade['desestrutura'];
    if (this.ehSinal('(')) {
      if (!local) throw this.erro(this.atual, 'Destructuring declarations are only allowed for local variables/values.');
      this.avancar();
      desestrutura = [];
      while (!this.ehSinal(')')) {
        const x = this.nome();
        desestrutura.push({ nome: x.v, ini: x.ini, fim: x.fim });
        if (this.aceitar(':')) this.tipo();
        if (!this.aceitar(',')) break;
      }
      nome = this.esperar(')');
    } else {
      nome = this.nome('Expecting property name or receiver type.');
    }
    let tipo: TipoEscrito | undefined;
    if (this.aceitar(':')) tipo = this.tipo();
    let init: Expr | undefined;
    let delegado: Expr | undefined;
    if (this.aceitar('=')) init = this.expressao();
    else if (this.eh('by')) { this.avancar(); delegado = this.expressao(); }
    const r: DeclDePropriedade = { mod, nome: desestrutura ? '' : nome.v, posNome: nome.ini, desestrutura, receptor, tipoParams, tipo, init, delegado, modificadores, anotacoes, ini, fim: this.anterior().fim };
    if (!local) {
      /* O getter e o setter na linha de baixo, com ou sem `private`. */
      for (let vez = 0; vez < 2; vez++) {
        const salvo = this.p;
        const mods: string[] = [];
        while (this.ehNome() && ['private', 'public', 'internal', 'protected'].includes(this.atual.v)) mods.push(this.avancar().v);
        if (this.eh('get') && (this.ehSinal('(', 1) || this.olhar(1).quebra || this.ehSinal('}', 1))) {
          this.avancar();
          if (this.ehSinal('(')) { this.avancar(); this.esperar(')'); r.getter = this.corpoDeAcessor(); }
        } else if (this.eh('set') && (this.ehSinal('(', 1) || this.olhar(1).quebra || this.ehSinal('}', 1))) {
          const s = this.avancar();
          if (mods.includes('private')) r.setterPrivado = true;
          if (this.ehSinal('(')) {
            this.avancar();
            const param = this.nome().v;
            if (this.aceitar(':')) this.tipo();
            this.esperar(')');
            const c = this.corpoDeAcessor();
            const corpo: Instr = c.k === 'bloco' ? { k: 'bloco', corpo: c.corpo, ini: c.ini, fim: c.fim } : { k: 'expr', e: c.e, ini: c.ini, fim: c.fim };
            r.setter = { param, corpo, ini: s.ini, fim: this.anterior().fim };
          }
        } else { this.p = salvo; break; }
      }
      r.fim = this.anterior().fim;
    }
    return r;
  }

  private classe(modificadores: string[], anotacoes: Anotacao[], companheiro = false): DeclDeClasse {
    const ini = this.atual.ini;
    const palavra = this.avancar().v;
    const tipo: DeclDeClasse['tipo'] = companheiro ? 'companion' : palavra === 'interface' ? 'interface' : palavra === 'object' ? 'object' : modificadores.includes('enum') ? 'enum' : 'class';
    let nome = companheiro ? 'Companion' : '';
    let posNome = ini;
    if (this.ehNome()) { const n = this.avancar(); nome = n.v; posNome = n.ini; } else if (!companheiro) throw this.erro(this.atual, 'Name expected.');
    const tipoParams = this.tipoParams();
    const covariantes = this.ultimaVariancia;
    const c: DeclDeClasse = {
      nome, posNome, tipo, modificadores, anotacoes, tipoParams, covariantes, primario: null, supertipos: [], propriedades: [], funcoes: [],
      inits: [], ordem: [], aninhadas: [], valores: [], secundarios: [], ini, fim: 0,
    };
    if (this.eh('constructor')) this.avancar();
    if (this.ehSinal('(') && !this.atual.quebra) c.primario = this.parametros(true);
    if (this.aceitar(':')) this.supertipos(c);
    if (this.ehSinal('{')) this.corpoDaClasse(c);
    c.fim = this.anterior().fim;
    return c;
  }

  private supertipos(c: DeclDeClasse) {
    do {
      const ini = this.atual.ini;
      const t = this.tipo();
      let args: Arg[] | undefined;
      if (this.ehSinal('(') && !this.atual.quebra) args = this.argumentos().args;
      if (this.eh('by')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'delegação de interface com "by"');
      c.supertipos.push({ tipo: t, args, ini, fim: this.anterior().fim });
    } while (this.aceitar(','));
  }

  private corpoDaClasse(c: DeclDeClasse) {
    this.esperar('{');
    if (c.tipo === 'enum') {
      while (this.ehNome()) {
        const n = this.avancar();
        const args = this.ehSinal('(') ? this.argumentos().args : [];
        if (this.ehSinal('{')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'valor de enum com corpo próprio');
        c.valores.push({ nome: n.v, args, ini: n.ini, fim: this.anterior().fim });
        if (!this.aceitar(',')) break;
      }
      this.aceitar(';');
    }
    while (!this.ehSinal('}')) {
      if (this.atual.t === 'fim') throw this.faltando('Expecting \'}\'.');
      if (this.aceitar(';')) continue;
      const anot = this.anotacoes();
      const mods = this.modificadores();
      if (this.eh('fun')) { c.funcoes.push(this.funcao(mods, anot, c.tipo === 'interface')); continue; }
      if (this.eh('val') || this.eh('var')) {
        c.ordem.push({ k: 'prop', i: c.propriedades.length });
        c.propriedades.push(this.propriedade(mods, anot, false));
        this.fimDeInstrucao();
        continue;
      }
      if (this.eh('init') && this.ehSinal('{', 1)) {
        this.avancar();
        c.ordem.push({ k: 'init', i: c.inits.length });
        c.inits.push(this.bloco());
        continue;
      }
      if (this.eh('object') && mods.includes('companion')) {
        c.companheiro = this.classe(mods, anot, true);
        continue;
      }
      if (this.eh('class') || this.eh('interface') || this.eh('object')) { c.aninhadas.push(this.classe(mods, anot)); continue; }
      if (this.eh('constructor')) {
        const ini = this.avancar().ini;
        const params = this.parametros(false);
        let delega: Arg[] = [];
        if (this.aceitar(':')) {
          if (!this.eh('this')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'construtor secundário que chama "super"');
          this.avancar();
          delega = this.argumentos().args;
        }
        const corpo = this.ehSinal('{') ? this.bloco() : undefined;
        c.secundarios.push({ params, delega, corpo, ini, fim: this.anterior().fim });
        continue;
      }
      throw this.erro(this.atual, 'Expecting member declaration.');
    }
    this.esperar('}');
  }

  /* ── Instruções ────────────────────────────────────────────────────── */

  private bloco(): Extract<Instr, { k: 'bloco' }> {
    const ini = this.esperar('{').ini;
    const corpo = this.instrucoes();
    if (!this.ehSinal('}')) throw this.faltando('Expecting \'}\'.');
    this.avancar();
    return { k: 'bloco', corpo, ini, fim: this.anterior().fim };
  }

  /** As instruções até a `}` — sem consumi-la. */
  private instrucoes(): Instr[] {
    const r: Instr[] = [];
    while (!this.ehSinal('}') && this.atual.t !== 'fim') {
      if (this.aceitar(';')) continue;
      r.push(this.instrucao());
    }
    return r;
  }

  private corpoDeControle(): Instr {
    if (this.ehSinal('{')) return this.bloco();
    if (this.ehSinal(';')) {
      const x = this.avancar();
      return { k: 'bloco', corpo: [], ini: x.ini, fim: x.fim };
    }
    return this.instrucao(false);
  }

  private instrucao(exigeFim = true): Instr {
    const ini = this.atual.ini;
    let rotulo: string | undefined;
    if (this.ehNome() && this.ehSinal('@', 1) && this.olhar(1).ini === this.atual.fim && (this.eh('for', 2) || this.eh('while', 2) || this.eh('do', 2))) {
      rotulo = this.avancar().v;
      this.avancar();
    }
    const anot = this.ehSinal('@') ? this.anotacoes() : [];
    if (this.eh('val') || this.eh('var')) {
      const decl = this.propriedade([], anot, true);
      if (!decl.init && !decl.delegado && !decl.tipo && !decl.desestrutura) {
        throw new ErroDeSintaxe(decl.posNome, decl.posNome + decl.nome.length, 'This variable must either have an explicit type or be initialized.');
      }
      if (exigeFim) this.fimDeInstrucao();
      return { k: 'decl', decl, ini, fim: this.anterior().fim };
    }
    if (this.eh('fun')) {
      const decl = this.funcao([], anot, false);
      return { k: 'funcaoLocal', decl, ini, fim: this.anterior().fim };
    }
    if (this.eh('class') || this.eh('interface') || this.eh('object') && this.ehNome(1)) {
      throw new NaoSuportado(this.atual.ini, this.atual.fim, 'classe declarada dentro de uma função');
    }
    if (this.eh('for')) {
      this.avancar();
      this.esperar('(');
      let nome = '';
      let posNome = this.atual.ini;
      let desestrutura: string[] | undefined;
      if (this.ehSinal('(')) {
        this.avancar();
        desestrutura = [];
        while (!this.ehSinal(')')) { desestrutura.push(this.nome().v); if (!this.aceitar(',')) break; }
        this.esperar(')');
      } else {
        const n = this.nome();
        nome = n.v;
        posNome = n.ini;
      }
      let tipo: TipoEscrito | undefined;
      if (this.aceitar(':')) tipo = this.tipo();
      this.esperar('in');
      const iteravel = this.expressao();
      this.esperar(')');
      const corpo = this.corpoDeControle();
      return { k: 'para', nome, desestrutura, posNome, tipo, iteravel, corpo, rotulo, ini, fim: this.anterior().fim };
    }
    if (this.eh('while')) {
      this.avancar();
      this.condicaoEntreParenteses();
      const c = this.expressao();
      this.esperar(')');
      const corpo = this.corpoDeControle();
      return { k: 'enquanto', c, corpo, ini, fim: this.anterior().fim };
    }
    if (this.eh('do')) {
      this.avancar();
      const corpo = this.corpoDeControle();
      this.esperar('while');
      this.condicaoEntreParenteses();
      const c = this.expressao();
      this.esperar(')');
      if (exigeFim) this.fimDeInstrucao();
      return { k: 'faca', corpo, c, ini, fim: this.anterior().fim };
    }
    const e = this.expressao();
    if (this.atual.t === 'sinal' && OPS_DE_ATRIBUICAO.has(this.atual.v) && !this.atual.quebra) {
      const op = this.avancar();
      if (!(e.k === 'nome' || e.k === 'membro' || e.k === 'indice')) {
        throw new ErroDeSintaxe(e.ini, e.fim, 'variable expected.');
      }
      const valor = this.expressao();
      if (exigeFim) this.fimDeInstrucao();
      return { k: 'atrib', op: op.v, alvo: e, valor, posOp: op.ini, ini, fim: this.anterior().fim };
    }
    if (exigeFim) this.fimDeInstrucao();
    return { k: 'expr', e, ini, fim: this.anterior().fim };
  }

  private condicaoEntreParenteses() {
    if (!this.ehSinal('(')) throw this.erro(this.atual, 'Expecting a condition in parentheses \'(...)\'.');
    this.avancar();
  }

  /* ── Expressões ────────────────────────────────────────────────────── */

  expressao(): Expr { return this.disjuncao(); }

  /*
    A continuação na linha de baixo. `&&`, `||`, `?:` e o ponto podem começar
    a linha; os outros operadores, não — na linha de baixo eles começam uma
    instrução nova, como manda a gramática do Kotlin.
  */
  private continua(v: string): boolean {
    const x = this.atual;
    if (!(x.t === 'sinal' || x.t === 'chave' || x.t === 'id') || x.v !== v) return false;
    return !x.quebra || ['&&', '||', '?:', '.', '?.'].includes(v);
  }

  private disjuncao(): Expr {
    let a = this.conjuncao();
    while (this.continua('||')) {
      const op = this.avancar();
      const b = this.conjuncao();
      a = { k: 'logico', op: '||', a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private conjuncao(): Expr {
    let a = this.igualdade();
    while (this.continua('&&')) {
      const op = this.avancar();
      const b = this.igualdade();
      a = { k: 'logico', op: '&&', a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private igualdade(): Expr {
    let a = this.comparacao();
    while (['==', '!=', '===', '!=='].some(o => this.continua(o))) {
      const op = this.avancar();
      const b = this.comparacao();
      a = { k: 'binario', op: op.v, a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private comparacao(): Expr {
    let a = this.verificacao();
    while (['<', '>', '<=', '>='].some(o => this.continua(o))) {
      const op = this.avancar();
      const b = this.verificacao();
      a = { k: 'binario', op: op.v, a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  /* `in`, `!in`, `is`, `!is`. */
  private verificacao(): Expr {
    let a = this.elvis();
    for (;;) {
      if (this.continua('in') || this.continua('!in')) {
        const op = this.avancar();
        const b = this.elvis();
        a = { k: 'em', e: a, colecao: b, negado: op.v === '!in', posOp: op.ini, ini: a.ini, fim: b.fim };
        continue;
      }
      if (this.continua('is') || this.continua('!is')) {
        const op = this.avancar();
        const tipo = this.tipo();
        a = { k: 'eh', e: a, tipo, negado: op.v === '!is', ini: a.ini, fim: tipo.fim };
        continue;
      }
      return a;
    }
  }

  private elvis(): Expr {
    let a = this.infixa();
    while (this.continua('?:')) {
      const op = this.avancar();
      const b = this.infixa();
      a = { k: 'elvis', a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  /* `1 until 10`, `"a" to 1`: a chamada infixa, pelo nome. */
  private infixa(): Expr {
    let a = this.intervalo();
    while (this.ehNome() && !this.atual.quebra && INFIXAS.has(this.atual.v)) {
      const op = this.avancar();
      const b = this.intervalo();
      a = { k: 'binario', op: op.v, a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private intervalo(): Expr {
    let a = this.aditiva();
    while (this.continua('..') || this.continua('..<')) {
      const op = this.avancar();
      const b = this.aditiva();
      a = { k: 'binario', op: op.v, a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private aditiva(): Expr {
    let a = this.multiplicativa();
    while (this.continua('+') || this.continua('-')) {
      const op = this.avancar();
      const b = this.multiplicativa();
      a = { k: 'binario', op: op.v, a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private multiplicativa(): Expr {
    let a = this.conversao();
    while (this.continua('*') || this.continua('/') || this.continua('%')) {
      const op = this.avancar();
      const b = this.conversao();
      a = { k: 'binario', op: op.v, a, b, posOp: op.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  /* `x as Int`, `x as? Int`. */
  private conversao(): Expr {
    let a = this.prefixa();
    while (this.continua('as')) {
      this.avancar();
      const seguro = this.aceitar('?');
      const tipo = this.tipo();
      a = { k: 'como', e: a, tipo, seguro, ini: a.ini, fim: tipo.fim };
    }
    return a;
  }

  private prefixa(): Expr {
    const ini = this.atual.ini;
    if (this.ehSinal('-') || this.ehSinal('+') || this.ehSinal('!')) {
      const op = this.avancar().v as '-' | '+' | '!';
      const e = this.prefixa();
      /* `-1` é um número só, e não a negação de um: `-2147483648` cabe num Int. */
      if (op === '-' && (e.k === 'int' || e.k === 'double' || e.k === 'float') && e.ini === this.pecas[this.p - 1]?.ini) {
        return { ...e, v: -e.v, ini, fim: e.fim };
      }
      if (op === '-' && e.k === 'long' && e.ini === this.pecas[this.p - 1]?.ini) return { ...e, v: -e.v, ini, fim: e.fim };
      return { k: 'unario', op, e, ini, fim: e.fim };
    }
    if (this.ehSinal('++') || this.ehSinal('--')) {
      const op = this.avancar().v as '++' | '--';
      const e = this.prefixa();
      return { k: 'prefixo', op, e, ini, fim: e.fim };
    }
    if (this.ehSinal('@')) throw new NaoSuportado(this.atual.ini, this.atual.fim, 'anotação dentro de expressão');
    return this.posfixa();
  }

  private posfixa(): Expr {
    let e = this.primaria();
    for (;;) {
      const x = this.atual;
      if (x.t === 'sinal' && (x.v === '++' || x.v === '--' || x.v === '!!') && !x.quebra) {
        this.avancar();
        e = { k: 'posfixo', op: x.v, e, ini: e.ini, fim: x.fim };
        continue;
      }
      if (x.t === 'sinal' && (x.v === '.' || x.v === '?.')) {
        this.avancar();
        if (this.eh('class') && x.v === '.') throw new NaoSuportado(this.atual.ini, this.atual.fim, '".class"');
        const n = this.nome('Name expected.');
        e = { k: 'membro', alvo: e, nome: n.v, seguro: x.v === '?.', posNome: n.ini, ini: e.ini, fim: n.fim };
        continue;
      }
      if (x.t === 'sinal' && x.v === '::' && !x.quebra) {
        this.avancar();
        if (this.eh('class') && e.k === 'nome') {
          const c = this.avancar();
          e = { k: 'refClasse', nome: e.nome, ini: e.ini, fim: c.fim };
          continue;
        }
        throw new NaoSuportado(x.ini, x.fim, 'referência a membro com "::"');
      }
      if (x.t === 'sinal' && x.v === '[' && !x.quebra) {
        this.avancar();
        const indices = [this.expressao()];
        while (this.aceitar(',')) indices.push(this.expressao());
        this.esperar(']');
        e = { k: 'indice', alvo: e, indices, ini: e.ini, fim: this.anterior().fim };
        continue;
      }
      if (this.ehListaDeTipos() && !x.quebra) {
        this.avancar();
        const tipoArgs: TipoEscrito[] = [];
        do tipoArgs.push(this.tipo()); while (this.aceitar(','));
        this.esperar('>');
        e = this.chamada(e, tipoArgs);
        continue;
      }
      if (x.t === 'sinal' && x.v === '(' && !x.quebra) { e = this.chamada(e); continue; }
      if (x.t === 'sinal' && x.v === '{' && !x.quebra && this.podeTerLambda(e)) {
        const lambda = this.lambda();
        e = { k: 'chamada', alvo: e, args: [], lambda, posAbre: lambda.ini, ini: e.ini, fim: lambda.fim };
        continue;
      }
      return e;
    }
  }

  /* `Column { ... }`: só o que pode ser chamado aceita a função sem parênteses. */
  private podeTerLambda(e: Expr): boolean {
    return e.k === 'nome' || e.k === 'membro' || e.k === 'chamada';
  }

  private chamada(alvo: Expr, tipoArgs?: TipoEscrito[]): Expr {
    if (!this.ehSinal('(')) {
      if (this.ehSinal('{')) {
        const lambda = this.lambda();
        return { k: 'chamada', alvo, args: [], tipoArgs, lambda, posAbre: lambda.ini, ini: alvo.ini, fim: lambda.fim };
      }
    }
    const { args, posAbre } = this.argumentos();
    let lambda: Expr | undefined;
    if (this.ehSinal('{') && !this.atual.quebra) lambda = this.lambda();
    return { k: 'chamada', alvo, args, tipoArgs, lambda, posAbre, ini: alvo.ini, fim: this.anterior().fim };
  }

  private argumentos(): { args: Arg[]; posAbre: number } {
    const posAbre = this.esperar('(').ini;
    const args: Arg[] = [];
    while (!this.ehSinal(')')) {
      const ini = this.atual.ini;
      let nome: string | undefined;
      if (this.ehNome() && this.ehSinal('=', 1)) { nome = this.avancar().v; this.avancar(); }
      const espalha = this.aceitar('*');
      const e = this.expressao();
      args.push({ nome, e, espalha, ini, fim: e.fim });
      if (!this.aceitar(',')) break;
    }
    this.esperar(')');
    return { args, posAbre };
  }

  /**
   * A função anônima. Os parâmetros vêm antes do `->`, e só se descobre que
   * eram parâmetros ao achar a seta: `{ a, b -> a + b }` contra `{ a }`.
   */
  private lambda(): Expr {
    const ini = this.esperar('{').ini;
    let params: ParamDeLambda[] | null = null;
    const salvo = this.p;
    const tentativa: ParamDeLambda[] = [];
    let achou = false;
    try {
      if (this.ehSinal('->')) { achou = true; } else {
        for (;;) {
          const pIni = this.atual.ini;
          if (this.ehSinal('(')) {
            this.avancar();
            const nomes: string[] = [];
            while (!this.ehSinal(')')) { nomes.push(this.nome().v); if (!this.aceitar(',')) break; }
            this.esperar(')');
            tentativa.push({ nome: '', desestrutura: nomes, ini: pIni, fim: this.anterior().fim });
          } else {
            const n = this.nome();
            let tipo: TipoEscrito | undefined;
            if (this.aceitar(':')) tipo = this.tipo();
            tentativa.push({ nome: n.v, tipo, ini: pIni, fim: this.anterior().fim });
          }
          if (this.aceitar(',')) continue;
          achou = this.ehSinal('->');
          break;
        }
      }
    } catch { achou = false; }
    if (achou) { this.avancar(); params = tentativa; } else this.p = salvo;
    const corpo = this.instrucoes();
    if (!this.ehSinal('}')) throw this.faltando('Expecting \'}\'.');
    this.avancar();
    return { k: 'lambda', params, corpo, ini, fim: this.anterior().fim };
  }

  private corpoDeRamo(): Instr {
    if (this.ehSinal('{')) return this.bloco();
    const e = this.expressao();
    return { k: 'expr', e, ini: e.ini, fim: e.fim };
  }

  /* O corpo de um `if` usado como expressão ou instrução: bloco, atribuição ou expressão. */
  private corpoDeSe(): Instr {
    if (this.ehSinal('{')) return this.bloco();
    return this.instrucao(false);
  }

  private primaria(): Expr {
    const x = this.atual;
    const ini = x.ini;
    switch (x.t) {
      case 'int': {
        this.avancar();
        const limpo = x.v.replace(/_/g, '');
        const v = limpo.startsWith('0b') || limpo.startsWith('0B') ? parseInt(limpo.slice(2), 2) : Number(limpo);
        if (v > 2147483647) {
          if (v <= Number.MAX_SAFE_INTEGER) return { k: 'long', v: BigInt(limpo), ini, fim: x.fim };
          throw new ErroDeSintaxe(x.ini, x.fim, 'the value is out of range.');
        }
        return { k: 'int', v, ini, fim: x.fim };
      }
      case 'long': {
        this.avancar();
        return { k: 'long', v: BigInt(x.v.replace(/_/g, '').replace(/L$/, '')), ini, fim: x.fim };
      }
      case 'double': this.avancar(); return { k: 'double', v: Number(x.v.replace(/_/g, '')), ini, fim: x.fim };
      case 'float': this.avancar(); return { k: 'float', v: Math.fround(Number(x.v.replace(/_/g, '').replace(/[fF]$/, ''))), ini, fim: x.fim };
      case 'char': this.avancar(); return { k: 'char', v: x.v, ini, fim: x.fim };
      case 'texto': {
        this.avancar();
        if (!x.partes) return { k: 'texto', partes: [x.v], ini, fim: x.fim };
        const partes: (string | Expr)[] = x.partes.map(p => {
          if (typeof p === 'string') return p;
          const sub = new Leitor(p, this.nomeDoArquivo, this.fonte, this.biblioteca);
          const e = sub.expressao();
          if (sub.atual.t !== 'fim') throw this.erro(sub.atual, 'Expecting \'}\'.');
          return e;
        });
        return { k: 'texto', partes, ini, fim: x.fim };
      }
      case 'id':
        this.avancar();
        return { k: 'nome', nome: x.v, ini, fim: x.fim };
      case 'chave':
        switch (x.v) {
          case 'true': case 'false': this.avancar(); return { k: 'bool', v: x.v === 'true', ini, fim: x.fim };
          case 'null': this.avancar(); return { k: 'null', ini, fim: x.fim };
          case 'this': {
            this.avancar();
            let rotulo: string | undefined;
            if (this.ehSinal('@') && this.atual.ini === x.fim) { this.avancar(); rotulo = this.nome().v; }
            return { k: 'this', rotulo, ini, fim: this.anterior().fim };
          }
          case 'super': this.avancar(); return { k: 'super', ini, fim: x.fim };
          case 'if': {
            this.avancar();
            this.condicaoEntreParenteses();
            const c = this.expressao();
            this.esperar(')');
            const entao = this.corpoDeSe();
            let senao: Instr | undefined;
            const salvo = this.p;
            this.aceitar(';');
            if (this.eh('else')) { this.avancar(); senao = this.corpoDeSe(); } else this.p = salvo;
            return { k: 'se', c, entao, senao, ini, fim: this.anterior().fim };
          }
          case 'when': return this.quando();
          case 'try': {
            this.avancar();
            const corpo = this.bloco();
            const capturas: Captura[] = [];
            while (this.eh('catch')) {
              const cIni = this.avancar().ini;
              this.esperar('(');
              const nome = this.nome().v;
              this.esperar(':');
              const tipo = this.tipo();
              this.esperar(')');
              const c = this.bloco();
              capturas.push({ nome, tipo, corpo: c, ini: cIni, fim: this.anterior().fim });
            }
            let finalmente: Instr | undefined;
            if (this.eh('finally')) { this.avancar(); finalmente = this.bloco(); }
            if (!capturas.length && !finalmente) throw this.erro(this.atual, 'Expecting \'catch\' or \'finally\'.');
            return { k: 'tente', corpo, capturas, finalmente, ini, fim: this.anterior().fim };
          }
          case 'throw': {
            this.avancar();
            const e = this.expressao();
            return { k: 'lance', e, ini, fim: e.fim };
          }
          case 'return': {
            this.avancar();
            let rotulo: string | undefined;
            if (this.ehSinal('@') && this.atual.ini === x.fim) { this.avancar(); rotulo = this.nome().v; }
            if (this.atual.quebra || this.ehSinal('}') || this.ehSinal(';') || this.ehSinal(')') || this.atual.t === 'fim') {
              return { k: 'retorne', rotulo, ini, fim: this.anterior().fim };
            }
            const e = this.expressao();
            return { k: 'retorne', e, rotulo, ini, fim: e.fim };
          }
          case 'break': this.avancar(); this.rotuloDeSalto(x); return { k: 'pare', ini, fim: this.anterior().fim };
          case 'continue': this.avancar(); this.rotuloDeSalto(x); return { k: 'continue', ini, fim: this.anterior().fim };
          case 'object': {
            this.avancar();
            const c: DeclDeClasse = {
              nome: '', posNome: ini, tipo: 'object', modificadores: [], anotacoes: [], tipoParams: [], covariantes: [], primario: null, supertipos: [],
              propriedades: [], funcoes: [], inits: [], ordem: [], aninhadas: [], valores: [], secundarios: [], ini, fim: 0,
            };
            if (this.aceitar(':')) this.supertipos(c);
            this.corpoDaClasse(c);
            c.fim = this.anterior().fim;
            return { k: 'objeto', classe: c, ini, fim: c.fim };
          }
        }
        break;
      case 'sinal':
        if (x.v === '(') {
          this.avancar();
          const e = this.expressao();
          this.esperar(')');
          return { ...e, ini, fim: this.anterior().fim };
        }
        if (x.v === '{') return this.lambda();
        if (x.v === '::') {
          this.avancar();
          const n = this.nome();
          return { k: 'refFuncao', nome: n.v, ini, fim: n.fim };
        }
        break;
    }
    throw this.erro(x, 'Expecting an element.');
  }

  private rotuloDeSalto(x: Peca) {
    if (this.ehSinal('@') && this.atual.ini === x.fim) { this.avancar(); this.nome(); }
  }

  private quando(): Expr {
    const ini = this.avancar().ini;
    let sujeito: Expr | undefined;
    let nomeDoSujeito: string | undefined;
    if (this.ehSinal('(')) {
      this.avancar();
      if (this.eh('val')) {
        this.avancar();
        nomeDoSujeito = this.nome().v;
        if (this.aceitar(':')) this.tipo();
        this.esperar('=');
      }
      sujeito = this.expressao();
      this.esperar(')');
    }
    this.esperar('{');
    const ramos: Ramo[] = [];
    while (!this.ehSinal('}')) {
      if (this.atual.t === 'fim') throw this.faltando('Expecting \'}\'.');
      if (this.aceitar(';')) continue;
      const rIni = this.atual.ini;
      let condicoes: Condicao[] | null;
      if (this.eh('else')) {
        this.avancar();
        condicoes = null;
      } else {
        condicoes = [];
        do {
          const cIni = this.atual.ini;
          if (sujeito && (this.eh('in') || this.eh('!in'))) {
            const op = this.avancar();
            const e = this.expressao();
            condicoes.push({ k: 'em', e, negado: op.v === '!in', ini: cIni, fim: e.fim });
          } else if (sujeito && (this.eh('is') || this.eh('!is'))) {
            const op = this.avancar();
            const tipo = this.tipo();
            condicoes.push({ k: 'eh', tipo, negado: op.v === '!is', ini: cIni, fim: tipo.fim });
          } else {
            const e = this.expressao();
            condicoes.push({ k: 'valor', e, ini: cIni, fim: e.fim });
          }
        } while (this.aceitar(',') && !this.ehSinal('->'));
      }
      this.esperar('->');
      const corpo = this.corpoDeRamo();
      ramos.push({ condicoes, corpo, ini: rIni, fim: this.anterior().fim });
      this.aceitar(';');
    }
    this.avancar();
    return { k: 'quando', sujeito, nomeDoSujeito, ramos, ini, fim: this.anterior().fim };
  }
}
