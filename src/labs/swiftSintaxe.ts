import { lerPecas, ErroDeLeitura, type Peca } from './swiftLexico';

/**
 * A árvore de sintaxe do Swift da plataforma e o leitor que a monta.
 *
 * É o pedaço da linguagem que a CC-MB004 ensina — opcionais, estruturas,
 * classes, protocolos, extensões, enumerações, funções anônimas e o
 * SwiftUI, que é Swift comum com três coisas a mais: o envoltório de
 * propriedade (`@State`), a função anônima final com rótulo
 * (`Button { } label: { }`) e o corpo que junta as expressões soltas numa
 * lista de telas. O que fica de fora é recusado como limite do simulador,
 * em português, e não como erro do programa (`NaoSuportado`).
 *
 * As posições (`ini`, `fim`) são as do texto, para a linha e a coluna das
 * mensagens baterem com as do `swiftc`.
 */

export interface No { ini: number; fim: number }

export type TipoEscrito = No & (
  | { k: 'nome'; nome: string; args: TipoEscrito[] }
  | { k: 'opc'; t: TipoEscrito; implicito: boolean }
  | { k: 'arr'; t: TipoEscrito }
  | { k: 'dic'; chave: TipoEscrito; valor: TipoEscrito }
  | { k: 'fun'; params: TipoEscrito[]; ret: TipoEscrito; escapa: boolean; montaTela?: boolean; assincrona?: boolean; lanca?: boolean }
  | { k: 'tupla'; itens: TipoEscrito[] }
  | { k: 'some'; t: TipoEscrito }
  | { k: 'any'; t: TipoEscrito }
  | { k: 'inout'; t: TipoEscrito }
  | { k: 'meta'; t: TipoEscrito }
);

export interface Arg extends No { rotulo?: string; e: Expr }

export interface ParamDeFecho extends No { nome: string; tipo?: TipoEscrito }

export interface FechoFinal extends No { rotulo?: string; e: Extract<Expr, { k: 'fecho' }> }

export type Expr = No & (
  | { k: 'int'; v: number }
  | { k: 'double'; v: number }
  | { k: 'texto'; partes: (string | Expr)[] }
  | { k: 'bool'; v: boolean }
  | { k: 'nil' }
  | { k: 'nome'; nome: string; argsDeTipo?: TipoEscrito[] }
  | { k: 'self' }
  | { k: 'super' }
  | { k: 'membro'; alvo: Expr; nome: string; posNome: number }
  /** `.vermelho`: o membro de um tipo que o contexto diz qual é. */
  | { k: 'implicito'; nome: string }
  | { k: 'indice'; alvo: Expr; args: Arg[] }
  | { k: 'chamada'; alvo: Expr; args: Arg[]; fechos: FechoFinal[]; posAbre: number; temParenteses: boolean }
  | { k: 'unario'; op: '-' | '+' | '!'; e: Expr }
  | { k: 'forca'; e: Expr }
  /** O `?` colado de `a?.b`: se `a` é `nil`, a cadeia inteira em volta para. */
  | { k: 'liga'; e: Expr }
  | { k: 'cadeia'; e: Expr }
  | { k: 'binario'; op: string; a: Expr; b: Expr; posOp: number }
  | { k: 'ternario'; c: Expr; a: Expr; b: Expr }
  | { k: 'eh'; e: Expr; tipo: TipoEscrito }
  | { k: 'como'; e: Expr; tipo: TipoEscrito; modo: '' | '?' | '!' }
  | { k: 'fecho'; params: ParamDeFecho[] | null; ret?: TipoEscrito; corpo: Instr[] }
  | { k: 'lista'; itens: Expr[] }
  | { k: 'dicionario'; pares: [Expr, Expr][] }
  | { k: 'tupla'; itens: Arg[] }
  | { k: 'caminho'; raiz?: string; partes: string[] }
  | { k: 'endereco'; e: Expr }
  /** `[Int]()`, `[String: Int]()`: um tipo escrito chamado como construtor. */
  | { k: 'tipo'; tipo: TipoEscrito }
  /** `try`, `try?` e `try!`: cobrem a expressão inteira à direita. */
  | { k: 'tente'; e: Expr; modo: '' | '?' | '!' }
  | { k: 'espere'; e: Expr }
);

export type Padrao = No & (
  | { k: 'valor'; e: Expr }
  | { k: 'caso'; nome: string; ligacoes: (Padrao)[] | null }
  | { k: 'curinga' }
  | { k: 'liga'; nome: string; mutavel: boolean }
  /** `catch let erro as URLError`. */
  | { k: 'comoTipo'; nome: string; tipo: TipoEscrito }
  /** `catch is ErroDaFicha`. */
  | { k: 'ehTipo'; tipo: TipoEscrito }
);

/** Um `catch`: sem padrão, o erro chega como `error`. */
export interface Captura extends No { padrao: Padrao | null; corpo: Instr[] }

export interface Caso extends No { padroes: Padrao[]; onde?: Expr; corpo: Instr[]; padrao: boolean }

export type Condicao = No & (
  | { k: 'bool'; e: Expr }
  | { k: 'opc'; mutavel: boolean; nome: string; posNome: number; valor: Expr | null }
);

export type Instr = No & (
  | { k: 'bloco'; corpo: Instr[] }
  | { k: 'decl'; decl: DeclDeVar }
  | { k: 'atrib'; op: string; alvo: Expr; valor: Expr; posOp: number }
  | { k: 'expr'; e: Expr }
  | { k: 'se'; condicoes: Condicao[]; entao: Instr[]; senao?: Instr }
  | { k: 'guarda'; condicoes: Condicao[]; senao: Instr[] }
  | { k: 'escolha'; sujeito: Expr; casos: Caso[] }
  | { k: 'para'; nome: string; nomes?: string[]; posNome: number; onde?: Expr; iteravel: Expr; corpo: Instr[] }
  | { k: 'enquanto'; condicoes: Condicao[]; corpo: Instr[] }
  | { k: 'repita'; corpo: Instr[]; c: Expr }
  | { k: 'retorne'; e?: Expr }
  | { k: 'pare' }
  | { k: 'continue' }
  | { k: 'funcaoLocal'; decl: DeclDeFuncao }
  | { k: 'tipoLocal'; decl: DeclDeTipo }
  | { k: 'faca'; corpo: Instr[]; capturas: Captura[] }
  | { k: 'lance'; e: Expr }
);

export interface Atributo extends No { nome: string; args: Arg[] }

export interface Modificadores {
  privado: boolean;
  estatico: boolean;
  mutating: boolean;
  override: boolean;
  final: boolean;
  lazy: boolean;
  fraco: boolean;
}

export interface Param extends No {
  /** O rótulo de quem chama: `null` quando é `_`. */
  rotulo: string | null;
  nome: string;
  posNome: number;
  tipo: TipoEscrito;
  padrao?: Expr;
  inout: boolean;
  variadico: boolean;
}

export interface DeclDeFuncao extends No {
  nome: string;
  posNome: number;
  genericos: string[];
  params: Param[];
  ret?: TipoEscrito;
  corpo?: Instr[];
  mod: Modificadores;
  atributos: Atributo[];
  lanca: boolean;
  assincrona?: boolean;
  /** `init`, `init?`. */
  construtor?: { falhavel: boolean; conveniencia: boolean };
  restricoes?: { nome: string; protocolo: string }[];
}

export interface DeclDeVar extends No {
  mutavel: boolean;
  nome: string;
  posNome: number;
  tipo?: TipoEscrito;
  valor?: Expr;
  /** A propriedade calculada: o corpo do `get`, e o do `set` se houver. */
  leitura?: Instr[];
  escrita?: { nome: string; corpo: Instr[] };
  /** No protocolo: `{ get }` ou `{ get set }`. */
  exigencia?: { escreve: boolean };
  observadores?: { antes?: { nome: string; corpo: Instr[] }; depois?: { nome: string; corpo: Instr[] } };
  /** \`let (dados, resposta) = ...\`: um nome por item da tupla, \`_\` para o que se joga fora. */
  nomes?: { nome: string; pos: number }[];
  mod: Modificadores;
  atributos: Atributo[];
}

export interface CasoDeEnum extends No { nome: string; associados: { rotulo?: string; tipo: TipoEscrito }[]; bruto?: Expr }

export interface DeclDeTipo extends No {
  tipo: 'struct' | 'class' | 'enum' | 'protocol' | 'extension';
  nome: string;
  posNome: number;
  genericos: string[];
  herda: TipoEscrito[];
  funcoes: DeclDeFuncao[];
  vars: DeclDeVar[];
  tipos: DeclDeTipo[];
  casos: CasoDeEnum[];
  atributos: Atributo[];
  mod: Modificadores;
  /** A ordem em que os membros foram escritos: o construtor por membros segue a das propriedades. */
}

export interface Previa extends No { nome?: string; corpo: Instr[] }

export interface Importacao extends No { modulo: string }

export interface ArquivoSwift {
  arquivo: string;
  fonte: string;
  importacoes: Importacao[];
  funcoes: DeclDeFuncao[];
  vars: DeclDeVar[];
  tipos: DeclDeTipo[];
  /** As instruções soltas no topo: o programa de um arquivo só, ou do `main.swift`. */
  topo: Instr[];
  previas: Previa[];
  biblioteca: boolean;
}

export class ErroDeSintaxe extends Error {
  constructor(public ini: number, public fim: number, mensagem: string) { super(mensagem); }
}

/** O que existe no Swift e o simulador não lê: recusado em português, como limite. */
export class NaoSuportado extends Error {
  constructor(public ini: number, public fim: number, oQue: string) {
    super(`O simulador de Swift não tem ${oQue}. Ele existe no Swift de verdade, mas esta vereda não usa.`);
  }
}

const SEM_MOD = (): Modificadores => ({ privado: false, estatico: false, mutating: false, override: false, final: false, lazy: false, fraco: false });

/* Os operadores binários, do que liga mais forte para o que liga mais fraco. */
const PRECEDENCIA: Record<string, number> = {
  '*': 9, '/': 9, '%': 9,
  '+': 8, '-': 8,
  '...': 7, '..<': 7,
  /* is / as: 6 */
  '??': 5,
  '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, '===': 4, '!==': 4,
  '&&': 3,
  '||': 2,
};

const ATRIBUICOES = new Set(['=', '+=', '-=', '*=', '/=', '%=']);

const MODIFICADORES = new Set([
  'private', 'fileprivate', 'public', 'internal', 'open', 'static', 'mutating', 'override', 'final',
  'lazy', 'weak', 'unowned', 'nonisolated', 'convenience', 'required', 'nonmutating',
]);

export function lerArquivoSwift(arquivo: string, fonte: string, biblioteca = false): ArquivoSwift {
  let pecas: Peca[];
  try {
    pecas = lerPecas(fonte);
  } catch (e) {
    if (e instanceof ErroDeLeitura) throw new ErroDeSintaxe(e.ini, e.fim, e.message);
    throw e;
  }
  return new Leitor(pecas, arquivo, fonte, biblioteca).arquivoInteiro();
}

class Leitor {
  private k = 0;
  /** Dentro da condição de `if`/`while`/`for`/`switch`: o `{` é o corpo, e não uma função anônima final. */
  private semFechoFinal = false;

  constructor(private ps: Peca[], private arquivo: string, private fonte: string, private biblioteca: boolean) {}

  /* ── peças ── */

  private get p(): Peca { return this.ps[this.k]; }
  private olhar(n = 1): Peca { return this.ps[Math.min(this.k + n, this.ps.length - 1)]; }
  private avancar(): Peca { const p = this.ps[this.k]; if (this.k < this.ps.length - 1) this.k++; return p; }
  private eh(v: string, p = this.p): boolean { return (p.t === 'sinal' || p.t === 'chave') && p.v === v; }
  private ehId(v?: string, p = this.p): boolean { return p.t === 'id' && (v === undefined || p.v === v); }
  private aceitar(v: string): boolean { if (this.eh(v)) { this.avancar(); return true; } return false; }
  private anterior(): Peca { return this.ps[Math.max(0, this.k - 1)]; }

  private esperar(v: string, mensagem?: string): Peca {
    if (this.eh(v)) return this.avancar();
    throw this.erro(mensagem ?? `expected '${v}'`);
  }

  private erro(mensagem: string, p: Peca = this.p): ErroDeSintaxe {
    if (p.t === 'fim' && this.k > 0) {
      const a = this.anterior();
      return new ErroDeSintaxe(a.fim, a.fim, mensagem);
    }
    return new ErroDeSintaxe(p.ini, p.fim, mensagem);
  }

  private nomeDeId(mensagem: string): Peca {
    if (this.p.t === 'id') return this.avancar();
    throw this.erro(mensagem);
  }

  /** Um nome que pode ser palavra reservada depois do ponto: `.self`, `.init`, `.default`. */
  private nomeDeMembro(): Peca {
    if (this.p.t === 'id' || this.p.t === 'chave') return this.avancar();
    if (this.p.t === 'int') return this.avancar();
    throw this.erro('expected member name following \'.\'');
  }

  /* ── arquivo ── */

  arquivoInteiro(): ArquivoSwift {
    const arq: ArquivoSwift = {
      arquivo: this.arquivo, fonte: this.fonte, importacoes: [], funcoes: [], vars: [], tipos: [], topo: [], previas: [],
      biblioteca: this.biblioteca,
    };
    while (this.p.t !== 'fim') {
      if (this.aceitar(';')) continue;
      if (this.eh('import')) {
        const ini = this.avancar().ini;
        const m = this.nomeDeId('expected module name in import declaration');
        let nome = m.v;
        while (this.aceitar('.')) nome += '.' + this.nomeDeId('expected module name').v;
        arq.importacoes.push({ ini, fim: this.anterior().fim, modulo: nome });
        this.fimDeInstrucao();
        continue;
      }
      if (this.ehId('#Preview')) {
        const ini = this.avancar().ini;
        let nome: string | undefined;
        if (this.aceitar('(')) {
          if (this.p.t !== 'texto') throw this.erro('expected expression');
          nome = this.avancar().v;
          this.esperar(')');
        }
        const corpo = this.bloco();
        arq.previas.push({ ini, fim: this.anterior().fim, nome, corpo });
        continue;
      }
      const d = this.talvezDeclaracao();
      if (d) {
        if (d.k === 'funcao') arq.funcoes.push(d.d);
        else if (d.k === 'var') {
          arq.vars.push(d.d);
          arq.topo.push({ k: 'decl', decl: d.d, ini: d.d.ini, fim: d.d.fim });
          this.fimDeInstrucao();
        }
        else arq.tipos.push(d.d);
        continue;
      }
      arq.topo.push(this.instrucao());
    }
    return arq;
  }

  private fimDeInstrucao() {
    if (this.aceitar(';')) return;
    if (this.p.t === 'fim' || this.eh('}') || this.p.quebra) return;
    throw this.erro('consecutive statements on a line must be separated by \';\'');
  }

  /* ── declarações ── */

  private atributosEModificadores(): { atributos: Atributo[]; mod: Modificadores; ini: number } {
    const atributos: Atributo[] = [];
    const mod = SEM_MOD();
    const ini = this.p.ini;
    for (;;) {
      if (this.eh('@')) {
        const a = this.avancar();
        const nome = this.nomeDeId('expected an attribute name');
        if (!nome.colado) throw this.erro('expected an attribute name', nome);
        let args: Arg[] = [];
        if (this.eh('(') && this.p.colado) {
          this.avancar();
          args = this.argumentos(')');
        }
        atributos.push({ ini: a.ini, fim: this.anterior().fim, nome: nome.v, args });
        continue;
      }
      if ((this.p.t === 'id' || this.eh('static')) && MODIFICADORES.has(this.p.v) && this.proximoContinuaDeclaracao()) {
        const m = this.avancar().v;
        if (m === 'private' || m === 'fileprivate') mod.privado = true;
        if (m === 'static') mod.estatico = true;
        if (m === 'mutating') mod.mutating = true;
        if (m === 'override') mod.override = true;
        if (m === 'final') mod.final = true;
        if (m === 'lazy') mod.lazy = true;
        if (m === 'weak' || m === 'unowned') mod.fraco = true;
        /* `private(set)` */
        if (this.eh('(') && this.p.colado) { this.avancar(); this.nomeDeId('expected \'set\''); this.esperar(')'); }
        continue;
      }
      break;
    }
    return { atributos, mod, ini };
  }

  /** O modificador só é modificador se vier uma declaração depois dele: `lazy` pode ser nome de variável. */
  private proximoContinuaDeclaracao(): boolean {
    const q = this.olhar();
    if (q.quebra && q.t === 'id' && !MODIFICADORES.has(q.v)) return false;
    return q.t === 'chave' || q.t === 'id' && (MODIFICADORES.has(q.v)) || (q.t === 'sinal' && (q.v === '@' || q.v === '('));
  }

  private comecaDeclaracao(): boolean {
    if (this.eh('@')) return true;
    if (['let', 'var', 'func', 'struct', 'class', 'enum', 'protocol', 'extension', 'init', 'static', 'typealias', 'deinit', 'subscript'].some(v => this.eh(v))) return true;
    if (this.p.t === 'id' && MODIFICADORES.has(this.p.v) && this.proximoContinuaDeclaracao()) return true;
    return false;
  }

  private talvezDeclaracao():
    | { k: 'funcao'; d: DeclDeFuncao }
    | { k: 'var'; d: DeclDeVar }
    | { k: 'tipo'; d: DeclDeTipo }
    | null {
    if (!this.comecaDeclaracao()) return null;
    const { atributos, mod, ini } = this.atributosEModificadores();
    if (this.eh('func')) return { k: 'funcao', d: this.funcao(atributos, mod, ini) };
    if (this.eh('init')) return { k: 'funcao', d: this.construtor(atributos, mod, ini) };
    if (this.eh('let') || this.eh('var')) return { k: 'var', d: this.variavel(atributos, mod, ini) };
    if (['struct', 'class', 'enum', 'protocol', 'extension'].some(v => this.eh(v))) return { k: 'tipo', d: this.tipoDecl(atributos, mod, ini) };
    if (this.eh('typealias')) throw new NaoSuportado(this.p.ini, this.p.fim, 'apelido de tipo (`typealias`)');
    if (this.eh('deinit')) throw new NaoSuportado(this.p.ini, this.p.fim, '`deinit`');
    if (this.eh('subscript')) throw new NaoSuportado(this.p.ini, this.p.fim, '`subscript`');
    throw this.erro('expected declaration');
  }

  /** As restrições do último `<T: Protocolo>` lido: `ForEach` pede `Data: Identifiable`. */
  private ultimasRestricoes: { nome: string; protocolo: string }[] = [];

  private genericos(): string[] {
    const r: string[] = [];
    this.ultimasRestricoes = [];
    if (this.eh('<') && this.p.colado) {
      this.avancar();
      do {
        const n = this.nomeDeId('expected an identifier to name generic parameter').v;
        r.push(n);
        if (this.aceitar(':')) {
          const t = this.tipo();
          if (t.k === 'nome') this.ultimasRestricoes.push({ nome: n, protocolo: t.nome });
        }
      } while (this.aceitar(','));
      this.esperar('>', 'expected \'>\' to complete generic parameter list');
    }
    return r;
  }

  private funcao(atributos: Atributo[], mod: Modificadores, ini: number): DeclDeFuncao {
    this.esperar('func');
    let nomeP: Peca;
    if (this.p.t === 'id') nomeP = this.avancar();
    else if (this.p.t === 'sinal' && PRECEDENCIA[this.p.v] !== undefined) nomeP = this.avancar();
    else throw this.erro('expected identifier in function declaration');
    const genericos = this.genericos();
    const restricoes = this.ultimasRestricoes;
    const params = this.parametros();
    const assincrona = this.aceitarContextual('async');
    let lanca = false;
    if (this.aceitar('throws')) lanca = true;
    let ret: TipoEscrito | undefined;
    if (this.aceitar('->')) ret = this.tipo();
    if (this.aceitar('where')) this.pularOnde();
    let corpo: Instr[] | undefined;
    if (this.eh('{')) corpo = this.bloco();
    return { ini, fim: this.anterior().fim, nome: nomeP.v, posNome: nomeP.ini, genericos, params, ret, corpo, mod, atributos, lanca, assincrona, restricoes };
  }

  private pularOnde() {
    do {
      this.tipo();
      if (this.aceitar(':') || this.aceitar('==')) this.tipo();
    } while (this.aceitar(','));
  }

  private construtor(atributos: Atributo[], mod: Modificadores, ini: number): DeclDeFuncao {
    const p = this.esperar('init');
    let falhavel = false;
    if (this.eh('?') && this.p.colado) { this.avancar(); falhavel = true; }
    const genericos = this.genericos();
    const restricoes = this.ultimasRestricoes;
    const params = this.parametros();
    const assincrona = this.aceitarContextual('async');
    const lanca = this.aceitar('throws');
    let corpo: Instr[] | undefined;
    if (this.eh('{')) corpo = this.bloco();
    return {
      ini, fim: this.anterior().fim, nome: 'init', posNome: p.ini, genericos, params, corpo, mod, atributos, lanca, assincrona,
      construtor: { falhavel, conveniencia: false }, restricoes,
    };
  }

  private parametros(): Param[] {
    this.esperar('(', 'expected \'(\' in argument list of function declaration');
    const r: Param[] = [];
    while (!this.eh(')')) {
      const ini = this.p.ini;
      /* `@ViewBuilder content: () -> some View`: o atributo vem antes do nome. */
      const atributosDoParam: string[] = [];
      while (this.eh('@')) { this.avancar(); atributosDoParam.push(this.nomeDeId('expected an attribute name').v); }
      let primeiro: Peca;
      if (this.p.t === 'id' || this.p.t === 'chave') primeiro = this.avancar();
      else throw this.erro('expected parameter name followed by \':\'');
      let rotulo: string | null = primeiro.v;
      let nomeP = primeiro;
      if (this.p.t === 'id' || (this.p.t === 'chave' && !this.eh(':'))) {
        nomeP = this.avancar();
      }
      if (primeiro.v === '_') rotulo = null;
      this.esperar(':', 'expected parameter name followed by \':\'');
      let inout = false;
      if (this.aceitar('inout')) inout = true;
      const tipo = this.tipo();
      if (tipo.k === 'fun' && atributosDoParam.includes('ViewBuilder')) tipo.montaTela = true;
      let variadico = false;
      if (this.aceitar('...')) variadico = true;
      let padrao: Expr | undefined;
      if (this.aceitar('=')) padrao = this.expressao();
      r.push({ ini, fim: this.anterior().fim, rotulo, nome: nomeP.v, posNome: nomeP.ini, tipo, padrao, inout, variadico });
      if (!this.aceitar(',')) break;
    }
    this.esperar(')', 'expected \')\' in parameter');
    return r;
  }

  private variavel(atributos: Atributo[], mod: Modificadores, ini: number): DeclDeVar {
    const mutavel = this.avancar().v === 'var';
    if (this.eh('(')) {
      this.avancar();
      const nomes: { nome: string; pos: number }[] = [];
      while (!this.eh(')')) {
        const n = this.nomeDeId('expected pattern');
        nomes.push({ nome: n.v, pos: n.ini });
        if (!this.aceitar(',')) break;
      }
      this.esperar(')', "expected ')' in tuple pattern");
      const d: DeclDeVar = { ini, fim: 0, mutavel, nome: '_', posNome: ini, mod, atributos, nomes };
      if (this.aceitar(':')) d.tipo = this.tipo();
      if (this.aceitar('=')) d.valor = this.expressao();
      d.fim = this.anterior().fim;
      return d;
    }
    const nomeP = this.nomeDeId('expected pattern');
    const d: DeclDeVar = { ini, fim: 0, mutavel, nome: nomeP.v, posNome: nomeP.ini, mod, atributos };
    if (this.aceitar(':')) d.tipo = this.tipo();
    if (this.aceitar('=')) d.valor = this.expressao();
    if (this.eh('{') && !this.p.quebra || this.eh('{') && d.tipo && !d.valor) {
      this.corpoDePropriedade(d);
    }
    if (this.eh(',')) throw new NaoSuportado(this.p.ini, this.p.fim, 'mais de uma variável na mesma declaração');
    d.fim = this.anterior().fim;
    return d;
  }

  private corpoDePropriedade(d: DeclDeVar) {
    this.esperar('{');
    const ehAcessor = (v: string) => this.ehId(v) && (this.olhar().t === 'sinal' && (this.olhar().v === '{' || this.olhar().v === '}' || this.olhar().v === '(') || this.olhar().t === 'id' || this.olhar().quebra);
    if (ehAcessor('get') || ehAcessor('set')) {
      /* `{ get }`, `{ get set }` ou `{ get { } set { } }` */
      while (!this.eh('}')) {
        const a = this.nomeDeId('expected \'get\', \'set\', \'willSet\', or \'didSet\' keyword to start an accessor definition').v;
        if (a === 'get') {
          if (this.eh('{')) d.leitura = this.bloco();
          else d.exigencia = { escreve: d.exigencia?.escreve ?? false };
        } else if (a === 'set') {
          let nome = 'newValue';
          if (this.aceitar('(')) { nome = this.nomeDeId('expected setter parameter name').v; this.esperar(')'); }
          if (this.eh('{')) d.escrita = { nome, corpo: this.bloco() };
          else d.exigencia = { escreve: true };
        } else {
          throw this.erro('expected \'get\', \'set\', \'willSet\', or \'didSet\' keyword to start an accessor definition');
        }
      }
      if (d.exigencia && d.leitura) d.exigencia = undefined;
      this.esperar('}');
      return;
    }
    if (ehAcessor('willSet') || ehAcessor('didSet')) {
      d.observadores = {};
      while (!this.eh('}')) {
        const a = this.nomeDeId('expected \'willSet\' or \'didSet\'').v;
        let nome = a === 'willSet' ? 'newValue' : 'oldValue';
        if (this.aceitar('(')) { nome = this.nomeDeId('expected parameter name').v; this.esperar(')'); }
        const corpo = this.bloco();
        if (a === 'willSet') d.observadores.antes = { nome, corpo };
        else if (a === 'didSet') d.observadores.depois = { nome, corpo };
        else throw this.erro('expected \'willSet\' or \'didSet\'');
      }
      this.esperar('}');
      return;
    }
    this.k--;
    d.leitura = this.bloco();
  }

  private tipoDecl(atributos: Atributo[], mod: Modificadores, ini: number): DeclDeTipo {
    const tipo = this.avancar().v as DeclDeTipo['tipo'];
    let nomeP: Peca;
    if (tipo === 'extension') {
      nomeP = this.nomeDeId('expected type name in extension declaration');
      let nome = nomeP.v;
      while (this.aceitar('.')) nome += '.' + this.nomeDeId('expected type name').v;
      nomeP = { ...nomeP, v: nome };
    } else {
      nomeP = this.nomeDeId(`expected identifier in ${tipo} declaration`);
    }
    const genericos = this.genericos();
    const herda: TipoEscrito[] = [];
    if (this.aceitar(':')) {
      do herda.push(this.tipo()); while (this.aceitar(','));
    }
    if (this.aceitar('where')) this.pularOnde();
    const d: DeclDeTipo = {
      ini, fim: 0, tipo, nome: nomeP.v, posNome: nomeP.ini, genericos, herda, funcoes: [], vars: [], tipos: [], casos: [], atributos, mod,
    };
    this.esperar('{', `expected '{' in ${tipo === 'extension' ? 'extension' : tipo}`);
    while (!this.eh('}')) {
      if (this.p.t === 'fim') throw this.erro(`expected '}' in ${tipo}`);
      if (this.aceitar(';')) continue;
      if (this.eh('case')) {
        if (tipo !== 'enum') throw this.erro('enum \'case\' is not allowed outside of an enum');
        this.avancar();
        do {
          const c = this.nomeDeId('expected identifier in enum \'case\' declaration');
          const caso: CasoDeEnum = { ini: c.ini, fim: c.fim, nome: c.v, associados: [] };
          if (this.eh('(') && this.p.colado) {
            this.avancar();
            while (!this.eh(')')) {
              let rotulo: string | undefined;
              if (this.p.t === 'id' && this.eh(':', this.olhar())) { rotulo = this.avancar().v; this.avancar(); }
              caso.associados.push({ rotulo, tipo: this.tipo() });
              if (!this.aceitar(',')) break;
            }
            this.esperar(')');
          }
          if (this.aceitar('=')) caso.bruto = this.expressao();
          caso.fim = this.anterior().fim;
          d.casos.push(caso);
        } while (this.aceitar(','));
        this.fimDeInstrucao();
        continue;
      }
      const m = this.talvezDeclaracao();
      if (!m) throw this.erro('expected declaration');
      if (m.k === 'funcao') d.funcoes.push(m.d);
      else if (m.k === 'var') d.vars.push(m.d);
      else d.tipos.push(m.d);
      if (m.k === 'var') this.fimDeInstrucao();
    }
    this.esperar('}');
    d.fim = this.anterior().fim;
    return d;
  }

  /* ── tipos ── */

  tipo(): TipoEscrito {
    const ini = this.p.ini;
    let t: TipoEscrito;
    if (this.ehId('some') && this.olhar().t === 'id') {
      this.avancar();
      t = { k: 'some', t: this.tipo(), ini, fim: 0 };
    } else if (this.ehId('any') && this.olhar().t === 'id') {
      this.avancar();
      t = { k: 'any', t: this.tipoSimples(), ini, fim: 0 };
    } else if (this.ehId('@escaping')) {
      this.avancar();
      t = this.tipo();
    } else if (this.eh('@')) {
      this.avancar();
      const a = this.nomeDeId('expected type attribute');
      if (a.v !== 'escaping' && a.v !== 'MainActor' && a.v !== 'Sendable' && a.v !== 'ViewBuilder') throw new NaoSuportado(a.ini, a.fim, `o atributo de tipo \`@${a.v}\``);
      const dentro = this.tipo();
      if (dentro.k === 'fun' && a.v === 'escaping') dentro.escapa = true;
      if (dentro.k === 'fun' && a.v === 'ViewBuilder') dentro.montaTela = true;
      return dentro;
    } else if (this.eh('inout')) {
      this.avancar();
      t = { k: 'inout', t: this.tipo(), ini, fim: 0 };
    } else {
      t = this.tipoSimples();
    }
    t.fim = this.anterior().fim;
    return t;
  }

  private tipoSimples(): TipoEscrito {
    const ini = this.p.ini;
    let t: TipoEscrito;
    if (this.eh('[')) {
      this.avancar();
      const a = this.tipo();
      if (this.aceitar(':')) {
        const v = this.tipo();
        this.esperar(']', 'expected \']\' in dictionary type');
        t = { k: 'dic', chave: a, valor: v, ini, fim: this.anterior().fim };
      } else {
        this.esperar(']', 'expected \']\' in array type');
        t = { k: 'arr', t: a, ini, fim: this.anterior().fim };
      }
    } else if (this.eh('(')) {
      this.avancar();
      const itens: TipoEscrito[] = [];
      while (!this.eh(')')) {
        if (this.p.t === 'id' && this.eh(':', this.olhar())) { this.avancar(); this.avancar(); }
        if (this.p.t === 'id' && this.olhar().t === 'id' && this.eh(':', this.olhar(2))) { this.avancar(); this.avancar(); this.avancar(); }
        itens.push(this.tipo());
        if (!this.aceitar(',')) break;
      }
      this.esperar(')', 'expected \')\' in tuple type');
      const assincrona = this.aceitarContextual('async');
      const lanca = this.aceitar('throws');
      if (this.aceitar('->')) {
        const ret = this.tipo();
        t = { k: 'fun', params: itens, ret, escapa: false, assincrona, lanca, ini, fim: this.anterior().fim };
      } else if (itens.length === 1) {
        t = itens[0];
      } else {
        t = { k: 'tupla', itens, ini, fim: this.anterior().fim };
      }
    } else if (this.p.t === 'id' || this.eh('Self')) {
      let nome = this.avancar().v;
      let args: TipoEscrito[] = [];
      for (;;) {
        if (this.eh('<') && this.p.colado) {
          this.avancar();
          args = [];
          do args.push(this.tipo()); while (this.aceitar(','));
          this.esperarFechaGenerico();
          continue;
        }
        if (this.eh('.') && this.olhar().t === 'id' && this.olhar().v !== 'Type' && this.p.colado) {
          this.avancar();
          nome += '.' + this.avancar().v;
          continue;
        }
        break;
      }
      t = { k: 'nome', nome, args, ini, fim: this.anterior().fim };
    } else {
      throw this.erro('expected type');
    }
    /* Os sufixos: `?` e `!` colados. */
    for (;;) {
      if ((this.eh('?') || this.eh('!')) && this.p.colado) {
        const impl = this.avancar().v === '!';
        t = { k: 'opc', t, implicito: impl, ini, fim: this.anterior().fim };
        continue;
      }
      /* `T.Type`: o tipo do próprio tipo, que é o que `[Feriado].self` vale. */
      if (this.eh('.') && this.p.colado && this.olhar().t === 'id' && this.olhar().v === 'Type') {
        this.avancar(); this.avancar();
        t = { k: 'meta', t, ini, fim: this.anterior().fim };
        continue;
      }
      if (this.eh('->') && t.k !== 'fun') {
        /* `Int -> Int` sem parênteses não é Swift */
        break;
      }
      break;
    }
    return t;
  }

  /** `>>` não existe como peça aqui, então basta o `>`. */
  private esperarFechaGenerico() {
    this.esperar('>', 'expected \'>\' to complete generic argument list');
  }

  /* ── instruções ── */

  bloco(): Instr[] {
    this.esperar('{', 'expected \'{\'');
    const r: Instr[] = [];
    while (!this.eh('}')) {
      if (this.p.t === 'fim') throw this.erro('expected \'}\' at end of brace statement');
      if (this.aceitar(';')) continue;
      r.push(this.instrucao());
    }
    this.avancar();
    return r;
  }

  private instrucao(): Instr {
    const ini = this.p.ini;
    const fora = this.semFechoFinal;
    this.semFechoFinal = false;
    try {
      const d = this.comecaDeclaracao() ? this.talvezDeclaracao() : null;
      if (d) {
        if (d.k === 'var') { this.fimDeInstrucao(); return { k: 'decl', decl: d.d, ini, fim: d.d.fim }; }
        if (d.k === 'funcao') return { k: 'funcaoLocal', decl: d.d, ini, fim: d.d.fim };
        return { k: 'tipoLocal', decl: d.d, ini, fim: d.d.fim };
      }
      const i = this.instrucaoSemFim(ini);
      if (!['se', 'guarda', 'escolha', 'para', 'enquanto', 'repita', 'bloco'].includes(i.k)) this.fimDeInstrucao();
      return i;
    } finally {
      this.semFechoFinal = fora;
    }
  }

  private instrucaoSemFim(ini: number): Instr {
    if (this.eh('if')) return this.se();
    if (this.eh('guard')) {
      this.avancar();
      const condicoes = this.condicoes('guard');
      if (!this.aceitar('else')) throw this.erro('expected \'else\' after \'guard\' condition');
      const senao = this.bloco();
      return { k: 'guarda', condicoes, senao, ini, fim: this.anterior().fim };
    }
    if (this.eh('switch')) return this.escolha();
    if (this.eh('for')) {
      this.avancar();
      if (this.eh('case')) throw new NaoSuportado(this.p.ini, this.p.fim, '`for case`');
      let nomeP: Peca;
      let nomes: string[] | undefined;
      if (this.aceitar('var') || this.aceitar('let')) { /* `for var x in` */ }
      if (this.eh('(')) {
        /* `for (i, nome) in lista.enumerated()` */
        nomeP = this.avancar();
        nomes = [];
        do nomes.push(this.nomeDeId('expected pattern').v); while (this.aceitar(','));
        this.esperar(')', 'expected \')\' in tuple pattern');
      } else nomeP = this.nomeDeId('expected pattern');
      if (!this.aceitar('in')) throw this.erro('expected \'in\' after for-each pattern');
      const iteravel = this.semFecho(() => this.expressao());
      let onde: Expr | undefined;
      if (this.aceitar('where')) onde = this.semFecho(() => this.expressao());
      const corpo = this.bloco();
      return { k: 'para', nome: nomes ? '_' : nomeP.v, nomes, posNome: nomeP.ini, onde, iteravel, corpo, ini, fim: this.anterior().fim };
    }
    if (this.eh('while')) {
      this.avancar();
      const condicoes = this.condicoes('while');
      const corpo = this.bloco();
      return { k: 'enquanto', condicoes, corpo, ini, fim: this.anterior().fim };
    }
    if (this.eh('repeat')) {
      this.avancar();
      const corpo = this.bloco();
      if (!this.aceitar('while')) throw this.erro('expected \'while\' after body of \'repeat\' statement');
      const c = this.expressao();
      return { k: 'repita', corpo, c, ini, fim: this.anterior().fim };
    }
    if (this.eh('do')) {
      this.avancar();
      if (this.eh('{')) {
        const corpo = this.bloco();
        const capturas: Captura[] = [];
        while (this.eh('catch')) {
          const iniC = this.avancar().ini;
          let padrao: Padrao | null = null;
          if (!this.eh('{')) padrao = this.semFecho(() => this.padraoDeCaptura());
          const corpoC = this.bloco();
          capturas.push({ padrao, corpo: corpoC, ini: iniC, fim: this.anterior().fim });
        }
        if (!capturas.length) return { k: 'bloco', corpo, ini, fim: this.anterior().fim };
        return { k: 'faca', corpo, capturas, ini, fim: this.anterior().fim };
      }
    }
    if (this.eh('throw')) {
      this.avancar();
      const e = this.expressao();
      return { k: 'lance', e, ini, fim: this.anterior().fim };
    }
    if (this.eh('return')) {
      this.avancar();
      let e: Expr | undefined;
      if (!this.eh('}') && !this.eh(';') && this.p.t !== 'fim' && !this.p.quebra && !this.eh('case') && !this.eh('default')) e = this.expressao();
      return { k: 'retorne', e, ini, fim: this.anterior().fim };
    }
    if (this.eh('break')) { this.avancar(); return { k: 'pare', ini, fim: this.anterior().fim }; }
    if (this.eh('continue')) { this.avancar(); return { k: 'continue', ini, fim: this.anterior().fim }; }
    if (this.eh('fallthrough')) throw new NaoSuportado(this.p.ini, this.p.fim, '`fallthrough`');
    if (this.eh('defer')) throw new NaoSuportado(this.p.ini, this.p.fim, '`defer`');
    if (this.eh('catch')) throw this.erro("'catch' must appear after a 'do' block");
    if (this.eh('{')) {
      throw this.erro('closure expression is unused');
    }
    const e = this.expressao();
    if (this.p.t === 'sinal' && ATRIBUICOES.has(this.p.v)) {
      const op = this.avancar();
      const valor = this.expressao();
      return { k: 'atrib', op: op.v, alvo: e, valor, posOp: op.ini, ini, fim: this.anterior().fim };
    }
    return { k: 'expr', e, ini, fim: this.anterior().fim };
  }

  private semFecho<T>(f: () => T): T {
    const fora = this.semFechoFinal;
    this.semFechoFinal = true;
    try { return f(); } finally { this.semFechoFinal = fora; }
  }

  private se(): Instr {
    const ini = this.esperar('if').ini;
    const condicoes = this.condicoes();
    const entao = this.bloco();
    let senao: Instr | undefined;
    if (this.aceitar('else')) {
      if (this.eh('if')) senao = this.se();
      else {
        const i2 = this.p.ini;
        const corpo = this.bloco();
        senao = { k: 'bloco', corpo, ini: i2, fim: this.anterior().fim };
      }
    }
    return { k: 'se', condicoes, entao, senao, ini, fim: this.anterior().fim };
  }

  private condicoes(depois: 'if' | 'while' | 'guard' = 'if'): Condicao[] {
    return this.semFecho(() => {
      const r: Condicao[] = [];
      do {
        const ini = this.p.ini;
        if (this.eh('let') || this.eh('var')) {
          const mutavel = this.avancar().v === 'var';
          const n = this.nomeDeId('expected pattern');
          let valor: Expr | null = null;
          if (this.aceitar(':')) this.tipo();
          if (this.aceitar('=')) valor = this.expressao();
          r.push({ k: 'opc', mutavel, nome: n.v, posNome: n.ini, valor, ini, fim: this.anterior().fim });
        } else if (this.eh('case')) {
          throw new NaoSuportado(this.p.ini, this.p.fim, '`if case`');
        } else {
          const e = this.expressao();
          r.push({ k: 'bool', e, ini, fim: this.anterior().fim });
        }
      } while (this.aceitar(','));
      if (depois === 'guard') {
        if (!this.eh('else')) throw this.erro('expected \'else\' after \'guard\' condition');
      } else if (!this.eh('{')) throw this.erro(`expected '{' after '${depois}' condition`);
      return r;
    });
  }

  private escolha(): Instr {
    const ini = this.esperar('switch').ini;
    const sujeito = this.semFecho(() => this.expressao());
    this.esperar('{', 'expected \'{\' after \'switch\' subject expression');
    const casos: Caso[] = [];
    while (!this.eh('}')) {
      const ic = this.p.ini;
      let padroes: Padrao[] = [];
      let padrao = false;
      let onde: Expr | undefined;
      if (this.aceitar('default')) {
        padrao = true;
      } else if (this.aceitar('case')) {
        do padroes.push(this.padrao(false)); while (this.aceitar(','));
        if (this.aceitar('where')) onde = this.expressao();
      } else {
        throw this.erro('all statements inside a switch must be covered by a \'case\' or \'default\'');
      }
      this.esperar(':', 'expected \':\' after \'case\'');
      const corpo: Instr[] = [];
      while (!this.eh('case') && !this.eh('default') && !this.eh('}')) {
        if (this.p.t === 'fim') throw this.erro('expected \'}\' at end of \'switch\' statement');
        if (this.aceitar(';')) continue;
        corpo.push(this.instrucao());
      }
      if (!corpo.length) throw this.erro(`'${padrao ? 'default' : 'case'}' label in a 'switch' must have at least one executable statement`, this.ps.find(x => x.ini === ic) ?? this.p);
      if (padrao) padroes = [];
      casos.push({ padroes, onde, corpo, padrao, ini: ic, fim: this.anterior().fim });
    }
    this.avancar();
    return { k: 'escolha', sujeito, casos, ini, fim: this.anterior().fim };
  }

  private padrao(dentroDeLiga: boolean): Padrao {
    const ini = this.p.ini;
    if (this.ehId('_')) { this.avancar(); return { k: 'curinga', ini, fim: this.anterior().fim }; }
    if (this.eh('let') || this.eh('var')) {
      const mutavel = this.avancar().v === 'var';
      if (this.eh('.')) {
        /* `case let .membro(a, b)` */
        const p = this.padrao(true);
        return p;
      }
      const n = this.nomeDeId('expected pattern');
      return { k: 'liga', nome: n.v, mutavel, ini, fim: this.anterior().fim };
    }
    if (dentroDeLiga && this.p.t === 'id' && (this.eh(',', this.olhar()) || this.eh(')', this.olhar()))) {
      const n = this.avancar();
      return { k: 'liga', nome: n.v, mutavel: false, ini, fim: this.anterior().fim };
    }
    if (this.eh('.') && this.olhar().t === 'id' && this.olhar().colado) {
      this.avancar();
      const n = this.avancar();
      let ligacoes: Padrao[] | null = null;
      if (this.eh('(') && this.p.colado) {
        this.avancar();
        ligacoes = [];
        while (!this.eh(')')) {
          if (this.p.t === 'id' && this.eh(':', this.olhar())) { this.avancar(); this.avancar(); }
          ligacoes.push(this.padrao(dentroDeLiga));
          if (!this.aceitar(',')) break;
        }
        this.esperar(')');
      }
      return { k: 'caso', nome: n.v, ligacoes, ini, fim: this.anterior().fim };
    }
    const e = this.expressao();
    return { k: 'valor', e, ini, fim: this.anterior().fim };
  }

  /* ── expressões ── */

  expressao(): Expr {
    /* `try` e `await` cobrem tudo o que vem à direita: `try a + b` marca as duas. */
    if (this.eh('try')) {
      const ini = this.avancar().ini;
      let modo: '' | '?' | '!' = '';
      if ((this.eh('?') || this.eh('!')) && this.p.colado) modo = this.avancar().v as '?' | '!';
      const e = this.expressao();
      return { k: 'tente', e, modo, ini, fim: e.fim };
    }
    if (this.ehAwait()) {
      const ini = this.avancar().ini;
      const e = this.expressao();
      return { k: 'espere', e, ini, fim: e.fim };
    }
    return this.ternario();
  }

  /* `await` também não: é a palavra quando o que vem depois começa uma expressão na mesma linha. */
  private ehAwait(): boolean {
    if (this.p.t !== 'id' || this.p.v !== 'await') return false;
    const d = this.olhar();
    if (d.t === 'fim' || d.quebra) return false;
    if (d.t === 'sinal') return ['(', '[', '!', '-', '"', '\\'].includes(d.v) && !d.colado;
    return true;
  }

  /* `async` não é palavra reservada: é nome comum fora do lugar dela. */
  private aceitarContextual(v: string): boolean {
    if (this.p.t === 'id' && this.p.v === v) { this.avancar(); return true; }
    return false;
  }

  private padraoDeCaptura(): Padrao {
    const ini = this.p.ini;
    if (this.eh('let') || this.eh('var')) {
      this.avancar();
      const nome = this.nomeDeId('expected pattern').v;
      if (this.aceitar('as')) {
        const tipo = this.tipo();
        return { k: 'comoTipo', nome, tipo, ini, fim: this.anterior().fim };
      }
      return { k: 'liga', nome, mutavel: false, ini, fim: this.anterior().fim };
    }
    if (this.aceitar('is')) {
      const tipo = this.tipo();
      return { k: 'ehTipo', tipo, ini, fim: this.anterior().fim };
    }
    const e = this.expressao();
    return { k: 'valor', e, ini, fim: this.anterior().fim };
  }

  private ternario(): Expr {
    const c = this.binario(0);
    if (this.eh('?') && !this.p.colado) {
      this.avancar();
      const a = this.ternario();
      this.esperar(':', 'expected \':\' after \'? ...\' in ternary expression');
      const b = this.ternario();
      return { k: 'ternario', c, a, b, ini: c.ini, fim: b.fim };
    }
    return c;
  }

  /**
   * O operador binário só é binário com espaço dos dois lados, ou colado dos
   * dois. `a -b` é `a` seguido de outra instrução que começa em `-b`, e o
   * `swiftc` reclama da falta de `;`; `a- b` é um operador posfixo que não existe.
   */
  private ehBinario(): string | null {
    const p = this.p;
    if (p.t === 'chave' && (p.v === 'is' || p.v === 'as')) return p.v;
    if (p.t !== 'sinal' || PRECEDENCIA[p.v] === undefined) return null;
    const depois = this.olhar();
    const coladoDepois = depois.colado && depois.t !== 'fim';
    return p.colado === coladoDepois ? p.v : null;
  }

  private binario(minimo: number): Expr {
    let a = this.unario();
    for (;;) {
      const op = this.ehBinario();
      if (!op) break;
      const prec = op === 'is' || op === 'as' ? 6 : PRECEDENCIA[op];
      if (prec < minimo) break;
      const pOp = this.avancar();
      if (op === 'is') {
        const tipo = this.tipo();
        a = { k: 'eh', e: a, tipo, ini: a.ini, fim: this.anterior().fim };
        continue;
      }
      if (op === 'as') {
        let modo: '' | '?' | '!' = '';
        if ((this.eh('?') || this.eh('!')) && this.p.colado) modo = this.avancar().v as '?' | '!';
        const tipo = this.tipo();
        a = { k: 'como', e: a, tipo, modo, ini: a.ini, fim: this.anterior().fim };
        continue;
      }
      /* `??` associa à direita; o resto, à esquerda. */
      const b = this.binario(op === '??' ? prec : prec + 1);
      a = { k: 'binario', op, a, b, posOp: pOp.ini, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  private unario(): Expr {
    const ini = this.p.ini;
    if (this.eh('-') || this.eh('+') || this.eh('!')) {
      const op = this.avancar().v as '-' | '+' | '!';
      if (!this.p.colado) throw this.erro(`unary operator cannot be separated from its operand`);
      const e = this.unario();
      if (op === '-' && (e.k === 'int' || e.k === 'double') && e.ini === ini + 1) return { ...e, v: -e.v, ini };
      return { k: 'unario', op, e, ini, fim: e.fim };
    }
    if (this.eh('&')) {
      this.avancar();
      const e = this.unario();
      return { k: 'endereco', e, ini, fim: e.fim };
    }
    if (this.eh('.') && (this.olhar().t === 'id' || this.olhar().t === 'chave') && this.olhar().colado) {
      /* `.vermelho`, `.init(...)`: o membro implícito, seguido do resto da cadeia. */
      this.avancar();
      const n = this.nomeDeMembro();
      return this.posfixos({ k: 'implicito', nome: n.v, ini, fim: n.fim });
    }
    return this.posfixos(this.primario());
  }

  private posfixos(e: Expr): Expr {
    let ligou = false;
    for (;;) {
      const p = this.p;
      if (this.eh('.') && (p.colado || p.quebra || this.olhar().colado)) {
        const q = this.olhar();
        if (q.t !== 'id' && q.t !== 'chave' && q.t !== 'int') break;
        if (p.quebra && !q.colado) break;
        this.avancar();
        const n = this.nomeDeMembro();
        e = { k: 'membro', alvo: e, nome: n.v, posNome: n.ini, ini: e.ini, fim: n.fim };
        continue;
      }
      if (this.eh('(') && !p.quebra && p.colado) {
        const abre = this.avancar();
        const args = this.argumentos(')');
        e = { k: 'chamada', alvo: e, args, fechos: [], posAbre: abre.ini, temParenteses: true, ini: e.ini, fim: this.anterior().fim };
        e = this.fechosFinais(e);
        continue;
      }
      if (this.eh('[') && !p.quebra && p.colado) {
        this.avancar();
        const args = this.argumentos(']');
        e = { k: 'indice', alvo: e, args, ini: e.ini, fim: this.anterior().fim };
        continue;
      }
      if (this.eh('!') && p.colado && (!this.olhar().colado || ['.', '(', '[', ')', ']', ',', '!', '?', '}'].some(v => this.eh(v, this.olhar())))) {
        this.avancar();
        e = { k: 'forca', e, ini: e.ini, fim: this.anterior().fim };
        continue;
      }
      if (this.eh('?') && p.colado) {
        this.avancar();
        e = { k: 'liga', e, ini: e.ini, fim: this.anterior().fim };
        ligou = true;
        continue;
      }
      if (this.eh('{') && !p.quebra && !this.semFechoFinal && this.podeTerFechoFinal(e)) {
        e = this.fechosFinais({ k: 'chamada', alvo: e, args: [], fechos: [], posAbre: p.ini, temParenteses: false, ini: e.ini, fim: e.fim });
        continue;
      }
      break;
    }
    if (ligou) e = { k: 'cadeia', e, ini: e.ini, fim: e.fim };
    return e;
  }

  private podeTerFechoFinal(e: Expr): boolean {
    return e.k === 'nome' || e.k === 'membro' || e.k === 'implicito' || e.k === 'chamada';
  }

  private fechosFinais(e: Extract<Expr, { k: 'chamada' }>): Expr {
    if (this.semFechoFinal) return e;
    if (this.eh('{') && !this.p.quebra) {
      const f = this.fecho();
      e.fechos.push({ e: f, ini: f.ini, fim: f.fim });
      /* `} label: {` — os fechos com rótulo, na mesma linha ou na seguinte */
      while (this.p.t === 'id' && this.eh(':', this.olhar()) && this.eh('{', this.olhar(2))) {
        const r = this.avancar();
        this.avancar();
        const g = this.fecho();
        e.fechos.push({ rotulo: r.v, e: g, ini: r.ini, fim: g.fim });
      }
      e.fim = this.anterior().fim;
    }
    return e;
  }

  private argumentos(fecha: ')' | ']'): Arg[] {
    const fora = this.semFechoFinal;
    this.semFechoFinal = false;
    try {
      const r: Arg[] = [];
      while (!this.eh(fecha)) {
        const ini = this.p.ini;
        let rotulo: string | undefined;
        if ((this.p.t === 'id' || this.p.t === 'chave') && this.eh(':', this.olhar()) && !this.eh('::')) {
          rotulo = this.avancar().v;
          this.avancar();
        }
        let e: Expr;
        if (this.p.t === 'sinal' && /^[-+*/%<>=!]+$/.test(this.p.v) && (this.eh(',', this.olhar()) || this.eh(fecha, this.olhar()))) {
          /* `reduce(0, +)`, `sorted(by: >)`: o operador passado como função. */
          const o = this.avancar();
          e = { k: 'nome', nome: o.v, ini: o.ini, fim: o.fim };
        } else e = this.expressao();
        r.push({ rotulo, e, ini, fim: this.anterior().fim });
        if (!this.aceitar(',')) break;
      }
      this.esperar(fecha, fecha === ')' ? 'expected \')\' in expression list' : 'expected \']\' in expression list');
      return r;
    } finally {
      this.semFechoFinal = fora;
    }
  }

  private primario(): Expr {
    const p = this.p;
    const ini = p.ini;
    switch (p.t) {
      case 'int': {
        this.avancar();
        const v = p.v.replace(/_/g, '');
        const n = v.startsWith('0x') ? parseInt(v.slice(2), 16) : v.startsWith('0b') ? parseInt(v.slice(2), 2) : v.startsWith('0o') ? parseInt(v.slice(2), 8) : Number(v);
        return { k: 'int', v: n, ini, fim: p.fim };
      }
      case 'double': this.avancar(); return { k: 'double', v: Number(p.v.replace(/_/g, '')), ini, fim: p.fim };
      case 'texto': {
        this.avancar();
        if (!p.partes) return { k: 'texto', partes: [p.v], ini, fim: p.fim };
        const partes = p.partes.map(x => (typeof x === 'string' ? x : new Leitor(x, this.arquivo, this.fonte, this.biblioteca).expressaoInteira()));
        return { k: 'texto', partes, ini, fim: p.fim };
      }
      case 'id': {
        this.avancar();
        let argsDeTipo: TipoEscrito[] | undefined;
        if (this.eh('<') && this.p.colado && /^[A-Z]/.test(p.v)) {
          const volta = this.k;
          try {
            this.avancar();
            argsDeTipo = [];
            do argsDeTipo.push(this.tipo()); while (this.aceitar(','));
            this.esperar('>');
            if (!this.eh('(') && !this.eh('.')) throw new Error('não é genérico');
          } catch {
            this.k = volta;
            argsDeTipo = undefined;
          }
        }
        return { k: 'nome', nome: p.v, argsDeTipo, ini, fim: this.anterior().fim };
      }
      case 'chave':
        switch (p.v) {
          case 'true': case 'false': this.avancar(); return { k: 'bool', v: p.v === 'true', ini, fim: p.fim };
          case 'nil': this.avancar(); return { k: 'nil', ini, fim: p.fim };
          case 'self': this.avancar(); return { k: 'self', ini, fim: p.fim };
          case 'Self': this.avancar(); return { k: 'nome', nome: 'Self', ini, fim: p.fim };
          case 'super': this.avancar(); return { k: 'super', ini, fim: p.fim };
          case 'init': this.avancar(); return { k: 'nome', nome: 'init', ini, fim: p.fim };
          case 'if': case 'switch':
            throw new NaoSuportado(p.ini, p.fim, `\`${p.v}\` usado como expressão`);
          case 'try': return this.expressao();
        }
        break;
      case 'sinal':
        switch (p.v) {
          case '(': {
            this.avancar();
            const itens = this.argumentos(')');
            if (itens.length === 1 && !itens[0].rotulo) return { ...itens[0].e, ini, fim: this.anterior().fim };
            return { k: 'tupla', itens, ini, fim: this.anterior().fim };
          }
          case '[': return this.colecao();
          case '{': return this.fecho();
          case '\\': {
            this.avancar();
            let raiz: string | undefined;
            if (this.p.t === 'id') raiz = this.avancar().v;
            const partes: string[] = [];
            while (this.aceitar('.')) partes.push(this.nomeDeMembro().v);
            if (!partes.length) throw this.erro('expected expression path in Swift key path');
            return { k: 'caminho', raiz, partes, ini, fim: this.anterior().fim };
          }
        }
        break;
    }
    throw this.erro('expected expression');
  }

  expressaoInteira(): Expr {
    const e = this.expressao();
    if (this.p.t !== 'fim') throw this.erro('expected \')\' in expression list');
    return e;
  }

  private colecao(): Expr {
    const ini = this.p.ini;
    /* `[Int]()` e `[String: Int]()`: o tipo chamado como construtor. */
    const volta = this.k;
    try {
      const t = this.tipoSimples();
      if (this.eh('(') && this.p.colado && (t.k === 'arr' || t.k === 'dic')) return { k: 'tipo', tipo: t, ini, fim: t.fim };
    } catch { /* não era tipo */ }
    this.k = volta;
    this.avancar();
    if (this.eh(':') && this.eh(']', this.olhar())) {
      this.avancar();
      this.avancar();
      return { k: 'dicionario', pares: [], ini, fim: this.anterior().fim };
    }
    const fora = this.semFechoFinal;
    this.semFechoFinal = false;
    try {
      if (this.aceitar(']')) return { k: 'lista', itens: [], ini, fim: this.anterior().fim };
      const primeiro = this.expressao();
      if (this.aceitar(':')) {
        const pares: [Expr, Expr][] = [[primeiro, this.expressao()]];
        while (this.aceitar(',')) {
          if (this.eh(']')) break;
          const c = this.expressao();
          this.esperar(':', 'expected \':\' in dictionary literal');
          pares.push([c, this.expressao()]);
        }
        this.esperar(']', 'expected \']\' in container literal expression');
        return { k: 'dicionario', pares, ini, fim: this.anterior().fim };
      }
      const itens = [primeiro];
      while (this.aceitar(',')) {
        if (this.eh(']')) break;
        itens.push(this.expressao());
      }
      this.esperar(']', 'expected \']\' in container literal expression');
      return { k: 'lista', itens, ini, fim: this.anterior().fim };
    } finally {
      this.semFechoFinal = fora;
    }
  }

  private fecho(): Extract<Expr, { k: 'fecho' }> {
    const ini = this.esperar('{').ini;
    const fora = this.semFechoFinal;
    this.semFechoFinal = false;
    try {
      let params: ParamDeFecho[] | null = null;
      let ret: TipoEscrito | undefined;
      const volta = this.k;
      const assinatura = this.tentarAssinaturaDeFecho();
      if (assinatura) { params = assinatura.params; ret = assinatura.ret; } else this.k = volta;
      const corpo: Instr[] = [];
      while (!this.eh('}')) {
        if (this.p.t === 'fim') throw this.erro('expected \'}\' at end of closure');
        if (this.aceitar(';')) continue;
        corpo.push(this.instrucao());
      }
      this.avancar();
      return { k: 'fecho', params, ret, corpo, ini, fim: this.anterior().fim };
    } finally {
      this.semFechoFinal = fora;
    }
  }

  /** `x in`, `x, y in`, `(x: Int) -> Int in`, `_ in`: devolve nulo se não houver `in`. */
  private tentarAssinaturaDeFecho(): { params: ParamDeFecho[]; ret?: TipoEscrito } | null {
    try {
      const params: ParamDeFecho[] = [];
      if (this.eh('(')) {
        this.avancar();
        while (!this.eh(')')) {
          const n = this.p;
          if (n.t !== 'id') return null;
          this.avancar();
          let tipo: TipoEscrito | undefined;
          if (this.aceitar(':')) tipo = this.tipo();
          params.push({ nome: n.v, tipo, ini: n.ini, fim: this.anterior().fim });
          if (!this.aceitar(',')) break;
        }
        if (!this.aceitar(')')) return null;
      } else {
        while (this.p.t === 'id') {
          const n = this.avancar();
          params.push({ nome: n.v, ini: n.ini, fim: n.fim });
          if (!this.aceitar(',')) break;
        }
        if (!params.length) return null;
      }
      let ret: TipoEscrito | undefined;
      if (this.aceitar('->')) ret = this.tipo();
      if (!this.aceitar('in')) return null;
      return { params, ret };
    } catch {
      return null;
    }
  }
}
