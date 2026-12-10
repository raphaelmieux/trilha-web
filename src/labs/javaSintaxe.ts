import { lerPecas, type Peca } from './javaLexico';

/**
 * A sintaxe do Java da plataforma: a árvore que o analisador confere e o
 * executor roda.
 *
 * É o pedaço da linguagem que a CC-BE003 ensina, e não a linguagem inteira:
 * classes, interfaces, enums e registros, com campos, métodos e
 * construtores; herança e sobrescrita; genéricos das coleções; exceções
 * verificadas e não verificadas; `try` com recurso; expressões lambda e
 * referências a método; o `switch` das duas formas. O que fica de fora é
 * recusado como **limite do simulador**, em português, e não com uma mensagem
 * inventada de compilador — é a regra das linguagens anteriores.
 *
 * Cada nó guarda `ini` e `fim`, o trecho do arquivo de onde saiu, e `pos`, o
 * ponto que o `javac` aponta quando reclama dele. Não é o começo do trecho:
 * numa conta é o operador, numa chamada é o parêntese de abrir, num acesso a
 * membro é o ponto. É o `^` da mensagem, e ele precisa cair no mesmo lugar.
 */

/* ── Tipos escritos ───────────────────────────────────────────────────── */

export type TipoEscrito =
  /** `String`, `java.util.List<Integer>`; `args` nulo é sem genérico, vazio é o diamante `<>`. */
  | { k: 'nome'; nome: string; args: TipoEscrito[] | null; ini: number; fim: number }
  | { k: 'prim'; nome: string; ini: number; fim: number }
  | { k: 'vetor'; t: TipoEscrito; ini: number; fim: number }
  | { k: 'curinga'; limite: { sentido: 'extends' | 'super'; t: TipoEscrito } | null; ini: number; fim: number };

export const PRIMITIVOS = new Set(['int', 'long', 'double', 'float', 'boolean', 'char', 'byte', 'short', 'void']);

/* ── Expressões ───────────────────────────────────────────────────────── */

interface Lugar { ini: number; fim: number; pos: number }

export type Expr =
  | ({ k: 'num'; v: string; tipo: 'int' | 'long' | 'double' | 'float' } & Lugar)
  | ({ k: 'texto'; v: string } & Lugar)
  | ({ k: 'char'; v: string } & Lugar)
  | ({ k: 'bool'; v: boolean } & Lugar)
  | ({ k: 'null' } & Lugar)
  | ({ k: 'nome'; nome: string } & Lugar)
  | ({ k: 'this' } & Lugar)
  | ({ k: 'super' } & Lugar)
  /** `alvo.nome`: campo, membro estático ou parte de um nome qualificado. */
  | ({ k: 'membro'; alvo: Expr; nome: string; iniNome: number } & Lugar)
  /** `X.class` */
  | ({ k: 'classe'; t: TipoEscrito } & Lugar)
  | ({ k: 'chamada'; alvo: Expr; args: Expr[] } & Lugar)
  | ({ k: 'novo'; t: TipoEscrito; args: Expr[]; corpo: MembroDeTipo[] | null } & Lugar)
  | ({ k: 'novoVetor'; t: TipoEscrito; dims: Expr[]; vazias: number; itens: Expr[] | null } & Lugar)
  /** `{1, 2, 3}` na declaração de um vetor. */
  | ({ k: 'inicVetor'; itens: Expr[] } & Lugar)
  | ({ k: 'indice'; alvo: Expr; i: Expr } & Lugar)
  | ({ k: 'lambda'; params: ParamLambda[]; corpo: Expr | Bloco } & Lugar)
  | ({ k: 'refMetodo'; alvo: Expr | null; tipo: TipoEscrito | null; nome: string } & Lugar)
  | ({ k: 'unario'; op: string; e: Expr } & Lugar)
  | ({ k: 'posfixo'; op: '++' | '--'; e: Expr } & Lugar)
  | ({ k: 'binario'; op: string; a: Expr; b: Expr } & Lugar)
  | ({ k: 'atrib'; op: string; alvo: Expr; e: Expr } & Lugar)
  | ({ k: 'cond'; c: Expr; a: Expr; b: Expr } & Lugar)
  | ({ k: 'instanceof'; e: Expr; t: TipoEscrito; nome: string | null; iniNome: number } & Lugar)
  | ({ k: 'cast'; t: TipoEscrito; e: Expr } & Lugar)
  | ({ k: 'switch'; e: Expr; casos: CasoDeSwitch[]; seta: boolean } & Lugar)
  | ({ k: 'paren'; e: Expr } & Lugar);

export interface ParamLambda { nome: string; t: TipoEscrito | null; ini: number }

/** Um `case` dos dois `switch`: os rótulos e o que vem depois da seta ou dos dois pontos. */
export interface CasoDeSwitch {
  /** Vazio é o `default`. */
  rotulos: Expr[];
  padrao: boolean;
  /** Na forma de seta: uma expressão, um bloco ou um `throw`. */
  seta: Expr | Bloco | Instr | null;
  /** Na forma antiga: as instruções até o próximo `case`. */
  corpo: Instr[];
  ini: number;
  pos: number;
}

/* ── Instruções ───────────────────────────────────────────────────────── */

/** `fecha` é a chave que fecha o bloco: é ali que o `javac` aponta o "missing return statement". */
export interface Bloco { k: 'bloco'; corpo: Instr[]; ini: number; fim: number; pos: number; fecha: number }

export interface Declarador { nome: string; dims: number; e: Expr | null; ini: number; fim: number; pos: number }

export type Instr =
  | Bloco
  | ({ k: 'var'; t: TipoEscrito | null; decl: Declarador[]; final: boolean } & Lugar)
  | ({ k: 'expr'; e: Expr } & Lugar)
  | ({ k: 'if'; c: Expr; entao: Instr; senao: Instr | null } & Lugar)
  | ({ k: 'while'; c: Expr; corpo: Instr } & Lugar)
  | ({ k: 'do'; corpo: Instr; c: Expr } & Lugar)
  | ({ k: 'for'; init: Instr[]; c: Expr | null; passo: Expr[]; corpo: Instr } & Lugar)
  | ({ k: 'foreach'; t: TipoEscrito | null; final: boolean; nome: string; iniNome: number; e: Expr; corpo: Instr } & Lugar)
  | ({ k: 'switch'; e: Expr; casos: CasoDeSwitch[]; seta: boolean } & Lugar)
  | ({ k: 'break'; rotulo: string | null } & Lugar)
  | ({ k: 'continue'; rotulo: string | null } & Lugar)
  | ({ k: 'return'; e: Expr | null } & Lugar)
  | ({ k: 'throw'; e: Expr } & Lugar)
  | ({ k: 'yield'; e: Expr } & Lugar)
  | ({ k: 'try'; recursos: Instr[]; corpo: Bloco; catches: Catch[]; finally: Bloco | null } & Lugar)
  | ({ k: 'rotulo'; nome: string; corpo: Instr } & Lugar)
  | ({ k: 'classeLocal'; t: DeclTipo } & Lugar)
  | ({ k: 'vazia' } & Lugar);

export interface Catch {
  tipos: TipoEscrito[];
  nome: string;
  final: boolean;
  corpo: Bloco;
  ini: number;
  pos: number;
  iniNome: number;
}

/* ── Declarações ──────────────────────────────────────────────────────── */

export interface Anotacao { nome: string; ini: number; fim: number }

export interface Parametro {
  nome: string;
  t: TipoEscrito;
  final: boolean;
  /** `String... nomes` */
  varargs: boolean;
  ini: number;
  pos: number;
}

export interface Generico { nome: string; limites: TipoEscrito[]; ini: number }

export interface Metodo {
  k: 'metodo';
  nome: string;
  mods: string[];
  anotacoes: Anotacao[];
  genericos: Generico[];
  params: Parametro[];
  ret: TipoEscrito;
  throws: TipoEscrito[];
  corpo: Bloco | null;
  /** `default` num método de interface. */
  ini: number;
  fim: number;
  pos: number;
}

export interface Construtor {
  k: 'construtor';
  nome: string;
  mods: string[];
  anotacoes: Anotacao[];
  params: Parametro[];
  throws: TipoEscrito[];
  corpo: Bloco;
  /** O construtor compacto do registro: `record R(int x) { R { ... } }`. */
  compacto: boolean;
  ini: number;
  fim: number;
  pos: number;
}

export interface Campo {
  k: 'campo';
  mods: string[];
  anotacoes: Anotacao[];
  t: TipoEscrito;
  decl: Declarador[];
  ini: number;
  fim: number;
  pos: number;
}

export interface BlocoInicializador { k: 'inicializador'; estatico: boolean; corpo: Bloco; ini: number; fim: number; pos: number }

export interface ConstanteDeEnum { nome: string; args: Expr[]; corpo: MembroDeTipo[] | null; ini: number; pos: number }

export type MembroDeTipo = Metodo | Construtor | Campo | BlocoInicializador | DeclTipo;

export interface DeclTipo {
  k: 'tipo';
  tipo: 'class' | 'interface' | 'enum' | 'record';
  nome: string;
  mods: string[];
  anotacoes: Anotacao[];
  genericos: Generico[];
  /** A classe mãe (`extends`); na interface, as interfaces que ela estende vão em `implementa`. */
  estende: TipoEscrito | null;
  implementa: TipoEscrito[];
  /** Os componentes do registro: `record Membro(int id, String nome)`. */
  componentes: Parametro[] | null;
  membros: MembroDeTipo[];
  constantes: ConstanteDeEnum[];
  ini: number;
  fim: number;
  pos: number;
  /** Onde está o nome: é ali que o `javac` aponta erros da classe. */
  iniNome: number;
  /** A chave que fecha a classe. */
  fecha: number;
}

export interface Importacao { nome: string; estatico: boolean; todos: boolean; ini: number; fim: number; pos: number }

export interface ArquivoJava {
  nome: string;
  fonte: string;
  pacote: string | null;
  iniPacote: number;
  imports: Importacao[];
  tipos: DeclTipo[];
  biblioteca: boolean;
}

/* ── Erros ────────────────────────────────────────────────────────────── */

/**
 * O erro de escrita como o `javac` o mostra. Ele segue lendo depois de quase
 * todos, e os que acha depois saem juntos — e nenhum erro de tipo sai
 * enquanto houver erro de escrita, porque a conferência nem começa.
 */
export class ErroDeSintaxe extends Error {
  constructor(public pos: number, mensagem: string) { super(mensagem); }
}

/** O que o simulador não lê: sai como limite do simulador, e não como erro do programa. */
export class NaoSuportado extends Error {
  constructor(public pos: number, mensagem: string) { super(mensagem); }
}

export interface LeituraDoArquivo {
  arquivo: ArquivoJava;
  erros: ErroDeSintaxe[];
}

const MODIFICADORES = new Set([
  'public', 'private', 'protected', 'static', 'final', 'abstract', 'native', 'synchronized', 'transient',
  'volatile', 'strictfp', 'default', 'sealed', 'non-sealed',
]);

/* O que pode vir depois do `)` de um cast de tipo de referência: começo de
   expressão que não é operador. É a regra do `javac` para separar
   `(String) x` de `(a) - b`. */
const DEPOIS_DE_CAST = (p: Peca) =>
  p.t === 'id' || p.t === 'texto' || p.t === 'int' || p.t === 'real' || p.t === 'char' ||
  (p.t === 'chave' && ['this', 'super', 'new', 'true', 'false', 'null'].includes(p.v) || (p.t === 'chave' && PRIMITIVOS.has(p.v))) ||
  (p.t === 'sinal' && ['(', '!', '~'].includes(p.v));

/** Lê um arquivo `.java`. Quem chama decide o que fazer com os erros. */
export function lerArquivoJava(nome: string, fonte: string, biblioteca = false): LeituraDoArquivo {
  const lido = lerPecas(fonte);
  const erros: ErroDeSintaxe[] = lido.erros.map(e => new ErroDeSintaxe(e.ini, e.message));
  const L = new Leitor(lido.pecas, fonte, erros);
  const arquivo: ArquivoJava = { nome, fonte, pacote: null, iniPacote: 0, imports: [], tipos: [], biblioteca };
  try {
    L.arquivo(arquivo);
  } catch (e) {
    if (e instanceof ErroDeSintaxe) erros.push(e);
    else throw e;
  }
  /*
   * O `javac` não repete o mesmo erro no mesmo lugar, e na linha em que a
   * leitura das letras já falhou — o texto sem fechar, o caractere que não
   * existe — ele não aponta mais nada: o que viria dali é consequência.
   */
  const linhaDe = (pos: number) => { let n = 0; for (let i = 0; i < pos && i < fonte.length; i++) if (fonte[i] === '\n') n++; return n; };
  const linhasDeLeitura = new Set(lido.erros.map(e => linhaDe(e.ini)));
  const deLeitura = new Set(erros.slice(0, lido.erros.length));
  const vistos = new Set<string>();
  const unicos = erros.filter(e => {
    if (!deLeitura.has(e) && linhasDeLeitura.has(linhaDe(e.pos))) return false;
    const k = `${e.pos}|${e.message}`;
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
  unicos.sort((a, b) => a.pos - b.pos);
  return { arquivo, erros: unicos };
}

class Leitor {
  i = 0;
  constructor(public p: Peca[], public fonte: string, public erros: ErroDeSintaxe[]) {}

  get atual(): Peca { return this.p[this.i]; }
  olhar(k = 1): Peca { return this.p[Math.min(this.i + k, this.p.length - 1)]; }
  get anterior(): Peca { return this.p[Math.max(0, this.i - 1)]; }
  e(v: string, k = 0): boolean {
    const p = this.olhar(k);
    return (p.t === 'sinal' || p.t === 'chave') && p.v === v;
  }
  eId(k = 0, v?: string): boolean {
    const p = this.olhar(k);
    return p.t === 'id' && (v === undefined || p.v === v);
  }
  avancar(): Peca { return this.p[this.i++]; }
  aceitar(v: string): boolean {
    if (this.e(v)) { this.i++; return true; }
    return false;
  }

  /** O "X expected" do `javac`: no fim da peça anterior, e a leitura segue. */
  esperar(v: string, mensagem = `'${v}' expected`): Peca {
    if (this.e(v)) return this.avancar();
    this.naoNoFim();
    if (v === ';') {
      this.erros.push(new ErroDeSintaxe(this.anterior.fim, mensagem));
      return this.atual;
    }
    throw new ErroDeSintaxe(this.anterior.fim, mensagem);
  }

  naoNoFim() {
    if (this.atual.t === 'fim') throw this.fimDoArquivo();
  }

  fimDoArquivo(): ErroDeSintaxe {
    return new ErroDeSintaxe(this.anterior.fim, 'reached end of file while parsing');
  }

  identificador(): Peca {
    const p = this.atual;
    if (p.t === 'id') return this.avancar();
    if (p.t === 'fim') throw this.fimDoArquivo();
    throw new ErroDeSintaxe(this.anterior.fim, '<identifier> expected');
  }

  naoSuportado(pos: number, oque: string): never {
    throw new NaoSuportado(pos, `${oque} não faz parte do simulador de Java. É um limite do simulador, e não um erro do programa.`);
  }

  /* ── Arquivo ── */

  arquivo(a: ArquivoJava) {
    this.anotacoes();
    if (this.e('package')) {
      a.iniPacote = this.atual.ini;
      this.avancar();
      a.pacote = this.nomeQualificado();
      this.esperar(';');
    }
    while (this.e('import')) {
      const ini = this.avancar().ini;
      const estatico = this.aceitar('static');
      const pos = this.atual.ini;
      let nome = this.identificador().v;
      let todos = false;
      while (this.aceitar('.')) {
        if (this.aceitar('*')) { todos = true; break; }
        nome += '.' + this.identificador().v;
      }
      this.esperar(';');
      a.imports.push({ nome, estatico, todos, ini, fim: this.anterior.fim, pos });
    }
    while (this.atual.t !== 'fim') {
      if (this.aceitar(';')) continue;
      const ini = this.atual.ini;
      const anot = this.anotacoes();
      const mods = this.modificadores();
      /* A anotação se declara como interface: `public @interface Override {}`. */
      if (this.e('@') && this.e('interface', 1)) this.avancar();
      if (this.e('class') || this.e('interface') || this.e('enum') || this.eId(0, 'record')) {
        a.tipos.push(this.declTipo(ini, mods, anot));
        continue;
      }
      throw new ErroDeSintaxe(this.atual.ini, 'class, interface, enum, or record expected');
    }
  }

  nomeQualificado(): string {
    let n = this.identificador().v;
    while (this.e('.') && this.olhar().t === 'id') {
      this.avancar();
      n += '.' + this.avancar().v;
    }
    return n;
  }

  anotacoes(): Anotacao[] {
    const r: Anotacao[] = [];
    while (this.e('@') && !this.e('interface', 1)) {
      const ini = this.avancar().ini;
      const nome = this.nomeQualificado();
      if (this.e('(')) {
        /* Os argumentos da anotação não importam para nada que a lição ensina. */
        let nivel = 0;
        do {
          if (this.e('(')) nivel++;
          if (this.e(')')) nivel--;
          this.naoNoFim();
          this.avancar();
        } while (nivel > 0);
      }
      r.push({ nome, ini, fim: this.anterior.fim });
    }
    return r;
  }

  modificadores(): string[] {
    const r: string[] = [];
    while (true) {
      const p = this.atual;
      if ((p.t === 'chave' || p.t === 'id') && MODIFICADORES.has(p.v) && !(p.v === 'default' && (this.e(':', 1) || this.e('->', 1)))) {
        if (p.t === 'id' && !['sealed'].includes(p.v)) break;
        r.push(p.v);
        this.avancar();
        continue;
      }
      if (p.t === 'id' && p.v === 'non' && this.e('-', 1) && this.eId(2, 'sealed')) {
        this.i += 3;
        r.push('non-sealed');
        continue;
      }
      if (this.e('@') && !this.e('interface', 1)) { this.anotacoes(); continue; }
      break;
    }
    return r;
  }

  genericos(): Generico[] {
    const r: Generico[] = [];
    if (!this.aceitar('<')) return r;
    do {
      const p = this.identificador();
      const limites: TipoEscrito[] = [];
      if (this.aceitar('extends')) {
        limites.push(this.tipo());
        while (this.aceitar('&')) limites.push(this.tipo());
      }
      r.push({ nome: p.v, limites, ini: p.ini });
    } while (this.aceitar(','));
    this.fecharGenerico();
    return r;
  }

  /** Fecha um `<...>`, partindo o `>>` e o `>>>` que o léxico não junta. */
  fecharGenerico() {
    if (!this.aceitar('>')) throw new ErroDeSintaxe(this.anterior.fim, "'>' expected");
  }

  declTipo(ini: number, mods: string[], anotacoes: Anotacao[]): DeclTipo {
    const palavra = this.avancar().v as DeclTipo['tipo'];
    const pos = this.anterior.ini;
    const nomeP = this.identificador();
    const d: DeclTipo = {
      k: 'tipo', tipo: palavra, nome: nomeP.v, mods, anotacoes, genericos: this.genericos(), estende: null, implementa: [],
      componentes: null, membros: [], constantes: [], ini, fim: 0, pos, iniNome: nomeP.ini, fecha: 0,
    };
    if (palavra === 'record') {
      this.esperar('(');
      d.componentes = [];
      if (!this.e(')')) {
        do d.componentes.push(this.parametro()); while (this.aceitar(','));
      }
      this.esperar(')', "')' expected");
    }
    if (this.aceitar('extends')) {
      if (palavra === 'interface') {
        do d.implementa.push(this.tipo()); while (this.aceitar(','));
      } else d.estende = this.tipo();
    }
    if (this.aceitar('implements')) {
      do d.implementa.push(this.tipo()); while (this.aceitar(','));
    }
    if (this.eId(0, 'permits')) {
      this.avancar();
      do this.tipo(); while (this.aceitar(','));
    }
    this.esperar('{');
    if (palavra === 'enum') this.constantes(d);
    this.corpoDeTipo(d);
    d.fecha = this.atual.ini;
    this.esperar('}');
    d.fim = this.anterior.fim;
    return d;
  }

  constantes(d: DeclTipo) {
    while (this.atual.t === 'id') {
      this.anotacoes();
      const p = this.avancar();
      const args = this.e('(') ? this.argumentos() : [];
      const corpo: MembroDeTipo[] | null = null;
      if (this.e('{')) this.naoSuportado(this.atual.ini, 'Corpo próprio numa constante de enum');
      d.constantes.push({ nome: p.v, args, corpo, ini: p.ini, pos: p.ini });
      if (!this.aceitar(',')) break;
    }
    if (!this.aceitar(';') && !this.e('}')) throw new ErroDeSintaxe(this.anterior.fim, "',', '}', or ';' expected");
  }

  corpoDeTipo(d: DeclTipo) {
    while (!this.e('}')) {
      this.naoNoFim();
      if (this.aceitar(';')) continue;
      d.membros.push(this.membro(d));
    }
  }

  membro(d: DeclTipo): MembroDeTipo {
    const ini = this.atual.ini;
    const anotacoes = this.anotacoes();
    if (this.e('{') || (this.e('static') && this.e('{', 1))) {
      const estatico = this.aceitar('static');
      const corpo = this.bloco();
      return { k: 'inicializador', estatico, corpo, ini, fim: corpo.fim, pos: corpo.pos };
    }
    const mods = this.modificadores();
    if (this.e('class') || this.e('interface') || this.e('enum') || (this.eId(0, 'record') && this.olhar().t === 'id')) {
      return this.declTipo(ini, mods, anotacoes);
    }
    const genericos = this.genericos();
    /* Construtor: o nome da classe seguido de parêntese. */
    if (this.eId(0, d.nome) && this.e('(', 1)) {
      const p = this.avancar();
      const params = this.parametros();
      const throws = this.throws();
      const corpo = this.bloco();
      return { k: 'construtor', nome: p.v, mods, anotacoes, params, throws, corpo, compacto: false, ini, fim: corpo.fim, pos: p.ini };
    }
    if (d.tipo === 'record' && this.eId(0, d.nome) && this.e('{', 1)) {
      const p = this.avancar();
      const corpo = this.bloco();
      return { k: 'construtor', nome: p.v, mods, anotacoes, params: [], throws: [], corpo, compacto: true, ini, fim: corpo.fim, pos: p.ini };
    }
    if (this.atual.t === 'id' && this.e('(', 1)) {
      /* Um método sem tipo de volta: o nome errado do construtor, ou o `void` esquecido. */
      throw new ErroDeSintaxe(this.atual.ini, 'invalid method declaration; return type required');
    }
    const t = this.tipo();
    const nomeP = this.identificador();
    if (this.e('(')) {
      const params = this.parametros();
      let ret = t;
      while (this.aceitar('[')) { this.esperar(']'); ret = { k: 'vetor', t: ret, ini: ret.ini, fim: this.anterior.fim }; }
      const throws = this.throws();
      let corpo: Bloco | null = null;
      if (this.e('{')) corpo = this.bloco();
      else this.esperar(';', "'{' or ';' expected");
      return { k: 'metodo', nome: nomeP.v, mods, anotacoes, genericos, params, ret, throws, corpo, ini, fim: this.anterior.fim, pos: nomeP.ini };
    }
    const decl = this.declaradores(nomeP);
    this.esperar(';');
    return { k: 'campo', mods, anotacoes, t, decl, ini, fim: this.anterior.fim, pos: nomeP.ini };
  }

  throws(): TipoEscrito[] {
    const r: TipoEscrito[] = [];
    if (this.aceitar('throws')) {
      do r.push(this.tipo()); while (this.aceitar(','));
    }
    return r;
  }

  parametros(): Parametro[] {
    this.esperar('(');
    const r: Parametro[] = [];
    if (!this.e(')')) {
      do r.push(this.parametro()); while (this.aceitar(','));
    }
    this.esperar(')', "',', ')', or '[' expected");
    return r;
  }

  parametro(): Parametro {
    const ini = this.atual.ini;
    this.anotacoes();
    const final = this.aceitar('final');
    this.anotacoes();
    let t = this.tipo();
    const varargs = this.aceitar('...');
    const p = this.identificador();
    while (this.aceitar('[')) { this.esperar(']'); t = { k: 'vetor', t, ini: t.ini, fim: this.anterior.fim }; }
    if (varargs) t = { k: 'vetor', t, ini: t.ini, fim: t.fim };
    return { nome: p.v, t, final, varargs, ini, pos: p.ini };
  }

  declaradores(primeiro: Peca): Declarador[] {
    const r: Declarador[] = [];
    let p: Peca = primeiro;
    while (true) {
      let dims = 0;
      while (this.aceitar('[')) { this.esperar(']'); dims++; }
      let e: Expr | null = null;
      if (this.aceitar('=')) e = this.e('{') ? this.inicVetor() : this.expressao();
      r.push({ nome: p.v, dims, e, ini: p.ini, fim: this.anterior.fim, pos: p.ini });
      if (!this.aceitar(',')) break;
      p = this.identificador();
    }
    return r;
  }

  inicVetor(): Expr {
    const ini = this.esperar('{').ini;
    const itens: Expr[] = [];
    while (!this.e('}')) {
      itens.push(this.e('{') ? this.inicVetor() : this.expressao());
      if (!this.aceitar(',')) break;
    }
    this.esperar('}');
    return { k: 'inicVetor', itens, ini, fim: this.anterior.fim, pos: ini };
  }

  /* ── Tipos ── */

  tipo(): TipoEscrito {
    let t = this.tipoSemVetor();
    while (this.e('[') && this.e(']', 1)) {
      this.i += 2;
      t = { k: 'vetor', t, ini: t.ini, fim: this.anterior.fim };
    }
    return t;
  }

  tipoSemVetor(): TipoEscrito {
    const p = this.atual;
    if (p.t === 'chave' && PRIMITIVOS.has(p.v)) {
      this.avancar();
      return { k: 'prim', nome: p.v, ini: p.ini, fim: p.fim };
    }
    if (this.e('?')) {
      this.avancar();
      let limite: { sentido: 'extends' | 'super'; t: TipoEscrito } | null = null;
      if (this.e('extends') || this.e('super')) {
        const sentido = this.avancar().v as 'extends' | 'super';
        limite = { sentido, t: this.tipo() };
      }
      return { k: 'curinga', limite, ini: p.ini, fim: this.anterior.fim };
    }
    if (p.t !== 'id') {
      if (p.t === 'fim') throw this.fimDoArquivo();
      throw new ErroDeSintaxe(this.anterior.fim, '<identifier> expected');
    }
    let nome = this.avancar().v;
    let args: TipoEscrito[] | null = null;
    while (true) {
      if (this.e('<')) {
        this.avancar();
        args = [];
        if (!this.e('>')) {
          do args.push(this.tipo()); while (this.aceitar(','));
        }
        this.fecharGenerico();
      }
      if (this.e('.') && this.olhar().t === 'id') {
        this.avancar();
        nome += '.' + this.avancar().v;
        continue;
      }
      break;
    }
    return { k: 'nome', nome, args, ini: p.ini, fim: this.anterior.fim };
  }

  /** Tenta ler um tipo a partir daqui, sem erro: volta nulo e não anda se não der. */
  tentarTipo(): TipoEscrito | null {
    const salvo = this.i;
    const errosAntes = this.erros.length;
    try {
      const t = this.tipo();
      return t;
    } catch {
      this.i = salvo;
      this.erros.length = errosAntes;
      return null;
    }
  }

  /** A instrução começa com uma declaração de variável: um tipo e um nome depois dele. */
  pareceDeclaracao(): boolean {
    const p = this.atual;
    if (p.t === 'chave' && PRIMITIVOS.has(p.v) && p.v !== 'void') return true;
    if (p.t !== 'id') return false;
    if (p.v === 'var' && this.olhar().t === 'id') return true;
    const salvo = this.i;
    const errosAntes = this.erros.length;
    const t = this.tentarTipo();
    const ok = !!t && this.atual.t === 'id' && (this.e('=', 1) || this.e(';', 1) || this.e(',', 1) || this.e(':', 1) || this.e('[', 1) || this.e(')', 1) || this.olhar().t === 'fim');
    this.i = salvo;
    this.erros.length = errosAntes;
    return ok;
  }

  /* ── Instruções ── */

  bloco(): Bloco {
    const ini = this.esperar('{').ini;
    const corpo: Instr[] = [];
    while (!this.e('}')) {
      this.naoNoFim();
      corpo.push(this.instrucao());
    }
    const fecha = this.atual.ini;
    this.avancar();
    return { k: 'bloco', corpo, ini, fim: this.anterior.fim, pos: ini, fecha };
  }

  instrucao(): Instr {
    const p = this.atual;
    const ini = p.ini;
    const lugar = (pos = ini) => ({ ini, fim: this.anterior.fim, pos });
    if (this.e('{')) return this.bloco();
    if (this.aceitar(';')) return { k: 'vazia', ...lugar() };
    if (p.t === 'id' && this.e(':', 1)) {
      this.i += 2;
      const corpo = this.instrucao();
      return { k: 'rotulo', nome: p.v, corpo, ...lugar() };
    }
    if (p.t === 'chave') {
      switch (p.v) {
        case 'if': {
          this.avancar();
          this.esperar('(');
          const c = this.expressao();
          this.esperar(')');
          const entao = this.instrucao();
          let senao: Instr | null = null;
          if (this.aceitar('else')) senao = this.instrucao();
          return { k: 'if', c, entao, senao, ...lugar() };
        }
        case 'else':
          throw new ErroDeSintaxe(p.ini, "'else' without 'if'");
        case 'while': {
          this.avancar();
          this.esperar('(');
          const c = this.expressao();
          this.esperar(')');
          const corpo = this.instrucao();
          return { k: 'while', c, corpo, ...lugar() };
        }
        case 'do': {
          this.avancar();
          const corpo = this.instrucao();
          this.esperar('while', "'while' expected");
          this.esperar('(');
          const c = this.expressao();
          this.esperar(')');
          this.esperar(';');
          return { k: 'do', corpo, c, ...lugar() };
        }
        case 'for': return this.instrFor();
        case 'switch': {
          this.avancar();
          const s = this.switchDepoisDaPalavra();
          return { k: 'switch', e: s.e, casos: s.casos, seta: s.seta, ...lugar() };
        }
        case 'break':
        case 'continue': {
          this.avancar();
          const rotulo = this.atual.t === 'id' ? this.avancar().v : null;
          this.esperar(';');
          return { k: p.v as 'break', rotulo, ...lugar() };
        }
        case 'return': {
          this.avancar();
          const e = this.e(';') ? null : this.expressao();
          this.esperar(';');
          return { k: 'return', e, ...lugar() };
        }
        case 'throw': {
          this.avancar();
          const e = this.expressao();
          this.esperar(';');
          return { k: 'throw', e, ...lugar() };
        }
        case 'try': return this.instrTry();
        case 'class': case 'interface': case 'enum': case 'abstract': case 'static':
          if (p.v === 'class' || p.v === 'interface' || p.v === 'enum' || this.e('class', 1)) {
            const mods = this.modificadores();
            const t = this.declTipo(ini, mods, []);
            return { k: 'classeLocal', t, ...lugar(t.pos) };
          }
          break;
        case 'case': case 'default':
          throw new ErroDeSintaxe(p.ini, "orphaned " + p.v);
        case 'catch':
          throw new ErroDeSintaxe(p.ini, "'catch' without 'try'");
        case 'finally':
          throw new ErroDeSintaxe(p.ini, "'finally' without 'try'");
        case 'final': {
          this.avancar();
          return this.declaracaoLocal(ini, true);
        }
        default:
          break;
      }
    }
    if (p.t === 'id' && p.v === 'yield' && !this.e('=', 1) && !this.e('(', 1) && !this.e('.', 1)) {
      this.avancar();
      const e = this.expressao();
      this.esperar(';');
      return { k: 'yield', e, ...lugar() };
    }
    if (p.t === 'id' && p.v === 'record' && this.olhar().t === 'id' && (this.e('(', 2) || this.e('<', 2))) {
      const t = this.declTipo(ini, [], []);
      return { k: 'classeLocal', t, ...lugar(t.pos) };
    }
    if (this.e('@')) {
      this.anotacoes();
      return this.declaracaoLocal(ini, false);
    }
    if (this.pareceDeclaracao()) return this.declaracaoLocal(ini, false);
    const e = this.expressao();
    this.conferirInstrucao(e);
    this.esperar(';');
    return { k: 'expr', e, ini, fim: this.anterior.fim, pos: e.pos };
  }

  /** O "not a statement": só atribuição, `++`/`--`, chamada e `new` podem ser instrução. */
  conferirInstrucao(e: Expr) {
    const ok = e.k === 'atrib' || e.k === 'chamada' || e.k === 'novo' || e.k === 'posfixo' || (e.k === 'unario' && (e.op === '++' || e.op === '--'));
    if (!ok) this.erros.push(new ErroDeSintaxe(e.pos, 'not a statement'));
  }

  declaracaoLocal(ini: number, final: boolean): Instr {
    if (this.e('@')) this.anotacoes();
    if (!final && this.aceitar('final')) final = true;
    let t: TipoEscrito | null;
    if (this.eId(0, 'var') && this.olhar().t === 'id') {
      this.avancar();
      t = null;
    } else t = this.tipo();
    if (this.e('=')) {
      /* `int = 3;`: o javac lê o tipo como expressão. */
      this.erros.push(new ErroDeSintaxe(ini, 'not a statement'));
      throw new ErroDeSintaxe(this.anterior.fim, "';' expected");
    }
    const nome = this.identificador();
    const decl = this.declaradores(nome);
    this.esperar(';');
    return { k: 'var', t, decl, final, ini, fim: this.anterior.fim, pos: nome.ini };
  }

  instrFor(): Instr {
    const ini = this.avancar().ini;
    this.esperar('(');
    /* O `for` de cada: `for (Tipo nome : colecao)`. */
    const salvo = this.i;
    const final = this.aceitar('final');
    if (this.pareceDeclaracao() || final) {
      let t: TipoEscrito | null;
      if (this.eId(0, 'var') && this.olhar().t === 'id') { this.avancar(); t = null; }
      else t = this.tipo();
      const nome = this.identificador();
      if (this.aceitar(':')) {
        const e = this.expressao();
        this.esperar(')');
        const corpo = this.instrucao();
        return { k: 'foreach', t, final, nome: nome.v, iniNome: nome.ini, e, corpo, ini, fim: this.anterior.fim, pos: ini };
      }
      this.i = salvo;
    }
    const init: Instr[] = [];
    if (!this.e(';')) {
      if (this.pareceDeclaracao() || this.e('final')) {
        const iniD = this.atual.ini;
        const f = this.aceitar('final');
        let t: TipoEscrito | null;
        if (this.eId(0, 'var') && this.olhar().t === 'id') { this.avancar(); t = null; }
        else t = this.tipo();
        const nome = this.identificador();
        const decl = this.declaradores(nome);
        init.push({ k: 'var', t, decl, final: f, ini: iniD, fim: this.anterior.fim, pos: nome.ini });
      } else {
        do {
          const e = this.expressao();
          this.conferirInstrucao(e);
          init.push({ k: 'expr', e, ini: e.ini, fim: e.fim, pos: e.pos });
        } while (this.aceitar(','));
      }
    }
    this.esperar(';');
    const c = this.e(';') ? null : this.expressao();
    this.esperar(';');
    const passo: Expr[] = [];
    if (!this.e(')')) {
      do {
        const e = this.expressao();
        this.conferirInstrucao(e);
        passo.push(e);
      } while (this.aceitar(','));
    }
    this.esperar(')');
    const corpo = this.instrucao();
    return { k: 'for', init, c, passo, corpo, ini, fim: this.anterior.fim, pos: ini };
  }

  instrTry(): Instr {
    const ini = this.avancar().ini;
    const recursos: Instr[] = [];
    if (this.aceitar('(')) {
      while (!this.e(')')) {
        const iniR = this.atual.ini;
        if (this.pareceDeclaracao() || this.e('final')) {
          const final = this.aceitar('final');
          let t: TipoEscrito | null;
          if (this.eId(0, 'var') && this.olhar().t === 'id') { this.avancar(); t = null; }
          else t = this.tipo();
          const nome = this.identificador();
          this.esperar('=');
          const e = this.expressao();
          recursos.push({ k: 'var', t, decl: [{ nome: nome.v, dims: 0, e, ini: nome.ini, fim: this.anterior.fim, pos: nome.ini }], final, ini: iniR, fim: this.anterior.fim, pos: nome.ini });
        } else {
          const e = this.expressao();
          recursos.push({ k: 'expr', e, ini: iniR, fim: this.anterior.fim, pos: e.pos });
        }
        if (!this.aceitar(';')) break;
      }
      this.esperar(')');
    }
    const corpo = this.bloco();
    const catches: Catch[] = [];
    while (this.e('catch')) {
      const iniC = this.avancar().ini;
      this.esperar('(');
      const final = this.aceitar('final');
      const tipos = [this.tipo()];
      while (this.aceitar('|')) tipos.push(this.tipo());
      const nome = this.identificador();
      this.esperar(')');
      const c = this.bloco();
      catches.push({ tipos, nome: nome.v, final, corpo: c, ini: iniC, pos: iniC, iniNome: nome.ini });
    }
    let fin: Bloco | null = null;
    if (this.aceitar('finally')) fin = this.bloco();
    if (!catches.length && !fin && !recursos.length) {
      throw new ErroDeSintaxe(ini, "'try' without 'catch', 'finally' or resource declarations");
    }
    return { k: 'try', recursos, corpo, catches, finally: fin, ini, fim: this.anterior.fim, pos: ini };
  }

  switchDepoisDaPalavra(): { e: Expr; casos: CasoDeSwitch[]; seta: boolean } {
    this.esperar('(');
    const e = this.expressao();
    this.esperar(')');
    this.esperar('{');
    const casos: CasoDeSwitch[] = [];
    let seta: boolean | null = null;
    while (!this.e('}')) {
      this.naoNoFim();
      const iniC = this.atual.ini;
      const rotulos: Expr[] = [];
      let padrao = false;
      if (this.aceitar('default')) padrao = true;
      else if (this.aceitar('case')) {
        do {
          if (this.e('default')) { this.avancar(); padrao = true; }
          else if (this.e('null')) { const n = this.avancar(); rotulos.push({ k: 'null', ini: n.ini, fim: n.fim, pos: n.ini }); }
          else rotulos.push(this.expressaoTernaria());
        } while (this.aceitar(','));
      } else throw new ErroDeSintaxe(this.atual.ini, "case, default, or '}' expected");
      const caso: CasoDeSwitch = { rotulos, padrao, seta: null, corpo: [], ini: iniC, pos: iniC };
      if (this.e('->')) {
        if (seta === false) throw new ErroDeSintaxe(this.atual.ini, 'different case kinds used in the switch');
        seta = true;
        this.avancar();
        if (this.e('{')) caso.seta = this.bloco();
        else if (this.e('throw')) caso.seta = this.instrucao();
        else {
          const ex = this.expressao();
          caso.seta = ex;
          this.esperar(';');
        }
      } else {
        if (seta === true) throw new ErroDeSintaxe(this.atual.ini, 'different case kinds used in the switch');
        seta = false;
        if (!this.e(':')) throw new ErroDeSintaxe(this.anterior.fim, "':' or '->' expected");
        this.avancar();
        while (!this.e('case') && !this.e('default') && !this.e('}')) {
          this.naoNoFim();
          caso.corpo.push(this.instrucao());
        }
      }
      casos.push(caso);
    }
    this.avancar();
    return { e, casos, seta: !!seta };
  }

  /* ── Expressões ── */

  expressao(): Expr {
    const lam = this.tentarLambda();
    if (lam) return lam;
    const alvo = this.expressaoTernaria();
    const p = this.atual;
    if (p.t === 'sinal' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<='].includes(p.v)) {
      this.avancar();
      const e = this.e('{') && p.v === '=' ? this.inicVetor() : this.expressao();
      return { k: 'atrib', op: p.v, alvo, e, ini: alvo.ini, fim: e.fim, pos: p.ini };
    }
    /* `>>=` e `>>>=`: os `>` vêm soltos do léxico. */
    if (this.e('>') && this.atual.fim === this.olhar().ini && this.e('>=', 1)) {
      const pos = this.avancar().ini;
      this.avancar();
      const e = this.expressao();
      return { k: 'atrib', op: '>>=', alvo, e, ini: alvo.ini, fim: e.fim, pos };
    }
    return alvo;
  }

  tentarLambda(): Expr | null {
    const ini = this.atual.ini;
    if (this.atual.t === 'id' && this.e('->', 1)) {
      const p = this.avancar();
      const pos = this.avancar().ini;
      const corpo = this.e('{') ? this.bloco() : this.expressao();
      return { k: 'lambda', params: [{ nome: p.v, t: null, ini: p.ini }], corpo, ini, fim: corpo.fim, pos };
    }
    if (!this.e('(')) return null;
    /* `(a, b) ->` ou `(int a, int b) ->`: procura o `)` e vê se vem a seta. */
    let nivel = 0;
    let k = 0;
    while (true) {
      const q = this.olhar(k);
      if (q.t === 'fim') return null;
      if (q.t === 'sinal' && q.v === '(') nivel++;
      if (q.t === 'sinal' && q.v === ')') { nivel--; if (nivel === 0) break; }
      k++;
    }
    if (!this.e('->', k + 1)) return null;
    this.avancar();
    const params: ParamLambda[] = [];
    while (!this.e(')')) {
      if (this.atual.t === 'id' && (this.e(',', 1) || this.e(')', 1))) {
        const q = this.avancar();
        params.push({ nome: q.v, t: null, ini: q.ini });
      } else {
        this.aceitar('final');
        const t = this.eId(0, 'var') ? (this.avancar(), null) : this.tipo();
        const q = this.identificador();
        params.push({ nome: q.v, t, ini: q.ini });
      }
      if (!this.aceitar(',')) break;
    }
    this.esperar(')');
    const pos = this.esperar('->').ini;
    const corpo = this.e('{') ? this.bloco() : this.expressao();
    return { k: 'lambda', params, corpo, ini, fim: corpo.fim, pos };
  }

  expressaoTernaria(): Expr {
    const c = this.binaria(0);
    if (this.e('?')) {
      const pos = this.avancar().ini;
      const a = this.tentarLambda() ?? this.expressaoTernaria();
      this.esperar(':');
      const b = this.tentarLambda() ?? this.expressaoTernaria();
      return { k: 'cond', c, a, b, ini: c.ini, fim: b.fim, pos };
    }
    return c;
  }

  /* A precedência do Java, do mais fraco para o mais forte. */
  static NIVEIS: string[][] = [
    ['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>=', 'instanceof'], ['<<', '>>', '>>>'], ['+', '-'], ['*', '/', '%'],
  ];

  /** O operador binário que está aqui, juntando os `>` colados do deslocamento. */
  operadorAqui(): { op: string; tam: number } | null {
    const p = this.atual;
    if (p.t === 'chave' && p.v === 'instanceof') return { op: 'instanceof', tam: 1 };
    if (p.t !== 'sinal') return null;
    if (p.v === '>') {
      const q = this.olhar();
      if (q.t === 'sinal' && q.ini === p.fim) {
        if (q.v === '>') {
          const r = this.olhar(2);
          if (r.t === 'sinal' && r.v === '>' && r.ini === q.fim) return { op: '>>>', tam: 3 };
          if (r.t === 'sinal' && (r.v === '>=' || r.v === '=') && r.ini === q.fim) return null;
          return { op: '>>', tam: 2 };
        }
        if (q.v === '>=' || q.v === '=') return null;
      }
    }
    return { op: p.v, tam: 1 };
  }

  binaria(nivel: number): Expr {
    if (nivel >= Leitor.NIVEIS.length) return this.unaria();
    let a = this.binaria(nivel + 1);
    while (true) {
      const o = this.operadorAqui();
      if (!o || !Leitor.NIVEIS[nivel].includes(o.op)) break;
      const pos = this.atual.ini;
      this.i += o.tam;
      if (o.op === 'instanceof') {
        const final = this.aceitar('final');
        void final;
        const t = this.tipo();
        let nome: string | null = null;
        let iniNome = 0;
        if (this.atual.t === 'id') { iniNome = this.atual.ini; nome = this.avancar().v; }
        a = { k: 'instanceof', e: a, t, nome, iniNome, ini: a.ini, fim: this.anterior.fim, pos };
        continue;
      }
      const b = this.binaria(nivel + 1);
      a = { k: 'binario', op: o.op, a, b, ini: a.ini, fim: b.fim, pos };
    }
    return a;
  }

  unaria(): Expr {
    const p = this.atual;
    if (p.t === 'sinal' && ['+', '-', '!', '~', '++', '--'].includes(p.v)) {
      this.avancar();
      /* `-2147483648` cabe num int: o menos colado no literal é o número. */
      if (p.v === '-' && (this.atual.t === 'int' || this.atual.t === 'real') && this.atual.ini === p.fim) {
        const n = this.primaria();
        if (n.k === 'num') {
          const r = this.posfixos({ ...n, v: '-' + n.v, ini: p.ini, pos: p.ini });
          return r;
        }
        return this.posfixos({ k: 'unario', op: '-', e: n, ini: p.ini, fim: n.fim, pos: p.ini });
      }
      const e = this.unaria();
      return { k: 'unario', op: p.v, e, ini: p.ini, fim: e.fim, pos: p.ini };
    }
    if (this.e('(')) {
      const cast = this.tentarCast();
      if (cast) return cast;
    }
    return this.posfixos(this.primaria());
  }

  tentarCast(): Expr | null {
    const ini = this.atual.ini;
    const salvo = this.i;
    const errosAntes = this.erros.length;
    this.avancar();
    const t = this.tentarTipo();
    if (!t || !this.e(')')) {
      this.i = salvo;
      this.erros.length = errosAntes;
      return null;
    }
    this.avancar();
    const prim = t.k === 'prim';
    if (prim ? this.atual.t !== 'fim' && !(this.atual.t === 'sinal' && [')', ';', ',', ']', '}', '.'].includes(this.atual.v)) : DEPOIS_DE_CAST(this.atual)) {
      const lam = this.tentarLambda();
      const e = lam ?? this.unaria();
      return { k: 'cast', t, e, ini, fim: e.fim, pos: ini };
    }
    this.i = salvo;
    this.erros.length = errosAntes;
    return null;
  }

  posfixos(e: Expr): Expr {
    while (true) {
      if (this.e('.')) {
        const pos = this.avancar().ini;
        if (this.e('new')) this.naoSuportado(this.atual.ini, 'A criação de classe interna a partir de um objeto');
        if (this.e('<')) this.naoSuportado(this.atual.ini, 'O argumento de tipo escrito na chamada');
        if (this.e('class')) {
          this.avancar();
          e = { k: 'classe', t: this.paraTipo(e), ini: e.ini, fim: this.anterior.fim, pos };
          continue;
        }
        if (this.e('this')) {
          this.avancar();
          e = { k: 'this', ini: e.ini, fim: this.anterior.fim, pos };
          continue;
        }
        const nome = this.identificador();
        e = { k: 'membro', alvo: e, nome: nome.v, iniNome: nome.ini, ini: e.ini, fim: nome.fim, pos };
        continue;
      }
      if (this.e('(')) {
        const pos = this.atual.ini;
        const args = this.argumentos();
        e = { k: 'chamada', alvo: e, args, ini: e.ini, fim: this.anterior.fim, pos };
        continue;
      }
      if (this.e('[')) {
        const pos = this.avancar().ini;
        const i = this.expressao();
        this.esperar(']');
        e = { k: 'indice', alvo: e, i, ini: e.ini, fim: this.anterior.fim, pos };
        continue;
      }
      if (this.e('::')) {
        const pos = this.avancar().ini;
        const nome = this.e('new') ? this.avancar().v : this.identificador().v;
        e = { k: 'refMetodo', alvo: e, tipo: null, nome, ini: e.ini, fim: this.anterior.fim, pos };
        continue;
      }
      if (this.e('++') || this.e('--')) {
        const p = this.avancar();
        e = { k: 'posfixo', op: p.v as '++', e, ini: e.ini, fim: p.fim, pos: p.ini };
        continue;
      }
      return e;
    }
  }

  /** `List.class`, `String[]::new`: a expressão lida como nome vira tipo. */
  paraTipo(e: Expr): TipoEscrito {
    const nome = (x: Expr): string | null => (x.k === 'nome' ? x.nome : x.k === 'membro' ? (nome(x.alvo) === null ? null : `${nome(x.alvo)}.${x.nome}`) : null);
    const n = nome(e);
    if (n === null) throw new ErroDeSintaxe(e.pos, '<identifier> expected');
    return { k: 'nome', nome: n, args: null, ini: e.ini, fim: e.fim };
  }

  argumentos(): Expr[] {
    this.esperar('(');
    const r: Expr[] = [];
    if (!this.e(')')) {
      do r.push(this.expressao()); while (this.aceitar(','));
    }
    if (!this.e(')')) {
      this.naoNoFim();
      throw new ErroDeSintaxe(this.anterior.fim, "')' or ',' expected");
    }
    this.avancar();
    return r;
  }

  primaria(): Expr {
    const p = this.atual;
    const ini = p.ini;
    const l = () => ({ ini, fim: this.anterior.fim, pos: ini });
    switch (p.t) {
      case 'int': {
        this.avancar();
        return { k: 'num', v: p.v, tipo: p.sufixo === 'l' ? 'long' : 'int', ...l() };
      }
      case 'real': {
        this.avancar();
        return { k: 'num', v: p.v, tipo: p.sufixo === 'f' ? 'float' : 'double', ...l() };
      }
      case 'texto':
        this.avancar();
        return { k: 'texto', v: p.valor ?? '', ...l() };
      case 'char':
        this.avancar();
        return { k: 'char', v: p.valor ?? '', ...l() };
      case 'id': {
        this.avancar();
        /* `List<String>::new` e `int[]::new` ficam de fora; `Tipo::metodo` entra como nome. */
        return { k: 'nome', nome: p.v, ...l() };
      }
      case 'chave': {
        switch (p.v) {
          case 'true': case 'false':
            this.avancar();
            return { k: 'bool', v: p.v === 'true', ...l() };
          case 'null':
            this.avancar();
            return { k: 'null', ...l() };
          case 'this':
            this.avancar();
            return { k: 'this', ...l() };
          case 'super':
            this.avancar();
            return { k: 'super', ...l() };
          case 'new':
            return this.novo();
          case 'switch': {
            this.avancar();
            const s = this.switchDepoisDaPalavra();
            return { k: 'switch', e: s.e, casos: s.casos, seta: s.seta, ...l() };
          }
          default:
            if (PRIMITIVOS.has(p.v)) {
              /* `int.class`, `int[]::new`, `int[].class`. */
              const t = this.tipo();
              if (this.aceitar('::')) {
                const nome = this.e('new') ? this.avancar().v : this.identificador().v;
                return { k: 'refMetodo', alvo: null, tipo: t, nome, ...l() };
              }
              if (this.e('.') && this.e('class', 1)) {
                this.i += 2;
                return { k: 'classe', t, ...l() };
              }
              throw new ErroDeSintaxe(ini, `'.class' expected`);
            }
        }
        break;
      }
      case 'sinal': {
        if (p.v === '(') {
          this.avancar();
          const e = this.expressao();
          this.esperar(')');
          return { k: 'paren', e, ini, fim: this.anterior.fim, pos: ini };
        }
        break;
      }
      case 'fim':
        throw this.fimDoArquivo();
    }
    throw new ErroDeSintaxe(ini, 'illegal start of expression');
  }

  novo(): Expr {
    const ini = this.avancar().ini;
    const tBase = this.tipoSemVetor();
    if (this.e('[')) {
      const dims: Expr[] = [];
      let vazias = 0;
      while (this.e('[')) {
        this.avancar();
        if (this.e(']')) { this.avancar(); vazias++; continue; }
        if (vazias) throw new ErroDeSintaxe(this.atual.ini, "']' expected");
        dims.push(this.expressao());
        this.esperar(']');
      }
      let itens: Expr[] | null = null;
      if (this.e('{')) {
        if (dims.length) throw new ErroDeSintaxe(this.atual.ini, "';' expected");
        const iv = this.inicVetor();
        itens = iv.k === 'inicVetor' ? iv.itens : [];
      } else if (!dims.length) throw new ErroDeSintaxe(this.anterior.fim, 'array dimension missing');
      return { k: 'novoVetor', t: tBase, dims, vazias, itens, ini, fim: this.anterior.fim, pos: ini };
    }
    if (!this.e('(')) throw new ErroDeSintaxe(this.anterior.fim, "'(' or '[' expected");
    const args = this.argumentos();
    let corpo: MembroDeTipo[] | null = null;
    if (this.e('{')) {
      this.avancar();
      const d: DeclTipo = {
        k: 'tipo', tipo: 'class', nome: '', mods: [], anotacoes: [], genericos: [], estende: null, implementa: [], componentes: null,
        membros: [], constantes: [], ini, fim: 0, pos: ini, iniNome: ini, fecha: 0,
      };
      this.corpoDeTipo(d);
      this.esperar('}');
      corpo = d.membros;
    }
    return { k: 'novo', t: tBase, args, corpo, ini, fim: this.anterior.fim, pos: ini };
  }
}
