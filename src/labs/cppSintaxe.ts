import { ErroDeCompilacao, ForaDoSimulador, type Pedaco } from './cLexico';

/**
 * A árvore de um programa em C++, lida dos pedaços que o pré-processador
 * entregou, com as mensagens de sintaxe do g++ 13.
 *
 * O tipo ainda não é resolvido aqui: o leitor guarda o tipo como foi escrito
 * (`std::vector<std::string>`, `const Unidade&`), e quem o resolve é o
 * analisador, que é quem instancia os modelos. O leitor só precisa saber se
 * um nome é tipo — é o que separa `Unidade u(3);` de `mostrar(u);` — e se é
 * modelo, que é o que separa `maior<int>(a, b)` de `a < b`.
 */

export interface ParteDoNome { nome: string; p: Pedaco; args?: ArgDoModelo[] }
export type ArgDoModelo = { tipo: TipoSint } | { expr: Expr };

export interface TipoSint {
  base:
    | { k: 'prim'; palavras: string[] }
    | { k: 'nome'; partes: ParteDoNome[] }
    | { k: 'auto' };
  constante: boolean;
  /** Os modificadores na ordem escrita: `*`, `&`, `&&`, e `*const` para o ponteiro constante. */
  mods: ('*' | '&' | '&&' | '*const')[];
  p: Pedaco;
  fim: Pedaco;
}

export type Expr = { ini: Pedaco; fim: Pedaco; [anotacao: string]: unknown } & (
  | { k: 'int'; v: number; sufixo: string; texto: string }
  | { k: 'real'; v: number; float: boolean }
  | { k: 'str'; bytes: number[] }
  | { k: 'chr'; v: number }
  | { k: 'bool'; v: boolean }
  | { k: 'nullptr' }
  | { k: 'null' }
  | { k: 'this' }
  | { k: 'nome'; partes: ParteDoNome[] }
  | { k: 'bin'; op: string; a: Expr; b: Expr; opP: Pedaco }
  | { k: 'atrib'; op: string; a: Expr; b: Expr; opP: Pedaco }
  | { k: 'un'; op: string; a: Expr; opP: Pedaco }
  | { k: 'pos'; op: string; a: Expr; opP: Pedaco }
  | { k: 'cond'; c: Expr; a: Expr; b: Expr; opP: Pedaco }
  | { k: 'call'; f: Expr; args: Expr[]; abre: Pedaco; fecha: Pedaco }
  | { k: 'idx'; a: Expr; i: Expr; abre: Pedaco }
  | { k: 'membro'; a: Expr; nome: string; seta: boolean; nomeP: Pedaco; opP: Pedaco; args?: ArgDoModelo[] }
  | { k: 'construir'; tipo: TipoSint; args: Expr[]; chaves: boolean; abre: Pedaco }
  | { k: 'lista'; itens: Expr[] }
  | { k: 'new'; tipo: TipoSint; args?: Expr[]; chaves?: boolean; n?: Expr }
  | { k: 'delete'; a: Expr; arr: boolean }
  | { k: 'cast'; qual: string; para: TipoSint; a: Expr }
  | { k: 'sizeof'; deTipo?: TipoSint; a?: Expr }
  | { k: 'lambda'; capturas: Captura[]; params: Param[]; corpo: Extract<Stmt, { k: 'bloco' }>; ret?: TipoSint; id: number }
  | { k: 'virgula'; a: Expr; b: Expr }
  | { k: 'throw'; a?: Expr }
);

export interface Captura { nome: string; ref: boolean; p: Pedaco; padrao?: '=' | '&'; esteThis?: boolean }

export interface VarDecl {
  nome: string;
  tipo: TipoSint;
  /** `=`, `(...)`, `{...}` ou nada: cada um inicia de um jeito, e o g++ os distingue. */
  forma: 'nada' | 'igual' | 'parenteses' | 'chaves';
  init?: Expr;
  args?: Expr[];
  p: Pedaco;
  estatica?: boolean;
  /** As variáveis do `auto [a, b] = ...`. */
  ligacoes?: { nome: string; p: Pedaco }[];
  /** A declaração ainda em aberto de um `int x[3]`. */
  dims?: (Expr | null)[];
  externa?: boolean;
}

export type Stmt = { p: Pedaco; fimP?: Pedaco } & (
  | { k: 'decl'; vars: VarDecl[] }
  | { k: 'expr'; e: Expr }
  | { k: 'if'; c: Expr; entao: Stmt; senao?: Stmt; ini?: Stmt }
  | { k: 'while'; c: Expr; corpo: Stmt }
  | { k: 'do'; c: Expr; corpo: Stmt }
  | { k: 'for'; ini?: Stmt; c?: Expr; passo?: Expr; corpo: Stmt }
  | { k: 'rangefor'; v: VarDecl; colecao: Expr; corpo: Stmt }
  | { k: 'switch'; c: Expr; corpo: Stmt }
  | { k: 'case'; v: Expr; s: Stmt }
  | { k: 'default'; s: Stmt }
  | { k: 'break' }
  | { k: 'continue' }
  | { k: 'return'; e?: Expr }
  | { k: 'bloco'; corpo: Stmt[]; fecha: Pedaco }
  | { k: 'try'; corpo: Extract<Stmt, { k: 'bloco' }>; capturas: { v?: VarDecl; todas: boolean; corpo: Extract<Stmt, { k: 'bloco' }> }[] }
  | { k: 'vazio' }
);

export interface Param { nome: string | null; tipo: TipoSint; p: Pedaco; padrao?: Expr }

export interface ParamDoModelo { nome: string; p: Pedaco; valor?: TipoSint }

export interface MemInit { nome: string; p: Pedaco; args: Expr[]; chaves: boolean }

export interface FuncaoDecl {
  k: 'funcao';
  /** O nome como o g++ o escreve: `mostrar`, `operator+`, `Unidade` para o construtor, `~Unidade` para o destrutor. */
  nome: string;
  /** A classe de quem a define fora dela: `Unidade::mostrar`. */
  dono?: ParteDoNome[];
  ret: TipoSint | null;
  params: Param[];
  corpo?: Extract<Stmt, { k: 'bloco' }>;
  metodoConst: boolean;
  inits?: MemInit[];
  especial?: 'ctor' | 'dtor';
  igual?: 'default' | 'delete';
  modelo?: ParamDoModelo[];
  estatica?: boolean;
  amiga?: boolean;
  explicita?: boolean;
  p: Pedaco;
  arq: string;
  /** O `)` que fecha os parâmetros: é onde o g++ aponta quando falta o retorno. */
  fechaParams: Pedaco;
}

export interface MembroVar { k: 'campo'; v: VarDecl; estatico: boolean; acesso: Acesso }
export type Acesso = 'public' | 'private' | 'protected';

export interface ClasseDecl {
  k: 'classe';
  nome: string;
  struct: boolean;
  /** `null` na declaração adiantada, `class Unidade;`. */
  membros: ({ k: 'metodo'; f: FuncaoDecl; acesso: Acesso } | MembroVar)[] | null;
  modelo?: ParamDoModelo[];
  p: Pedaco;
  arq: string;
  fecha?: Pedaco;
}

export interface UsingDecl { k: 'using'; namespace?: string; nome?: ParteDoNome[]; apelido?: { nome: string; tipo: TipoSint }; p: Pedaco }

export interface GlobalDecl { k: 'global'; vars: VarDecl[]; p: Pedaco; dono?: ParteDoNome[] }

export type Item = FuncaoDecl | ClasseDecl | UsingDecl | GlobalDecl;

export interface UnidadeCpp {
  arq: string;
  itens: Item[];
  erros: ErroDeCompilacao[];
}

/**
 * Os nomes da biblioteca que são tipo, com o caminho de dentro do `std`.
 * `chrono::steady_clock::now` é função; `chrono::steady_clock::time_point` é tipo.
 */
export const TIPOS_STD = new Set([
  'string', 'vector', 'map', 'set', 'pair', 'unique_ptr', 'shared_ptr', 'size_t', 'ostream', 'istream', 'ifstream',
  'exception', 'runtime_error', 'out_of_range', 'invalid_argument', 'logic_error', 'initializer_list',
  'int64_t', 'int32_t', 'uint64_t', 'uint32_t', 'uint8_t',
  'chrono::steady_clock::time_point', 'chrono::high_resolution_clock::time_point', 'chrono::system_clock::time_point',
  'chrono::nanoseconds', 'chrono::microseconds', 'chrono::milliseconds', 'chrono::seconds', 'chrono::duration',
  'chrono::steady_clock', 'chrono::high_resolution_clock',
]);

/** O que `using namespace std::chrono` traz para perto. */
const NOMES_DO_CHRONO = new Set(['steady_clock', 'high_resolution_clock', 'system_clock', 'duration_cast', 'duration', 'nanoseconds', 'microseconds', 'milliseconds', 'seconds', 'time_point']);

/** Os modelos da biblioteca: depois deles, `<` abre argumentos, e não é comparação. */
export const MODELOS_STD = new Set([
  'vector', 'map', 'set', 'pair', 'unique_ptr', 'shared_ptr', 'make_unique', 'make_shared', 'make_pair',
  'initializer_list', 'chrono::duration', 'chrono::duration_cast', 'numeric_limits', 'max', 'min', 'swap', 'move',
]);

const PRIM = new Set(['int', 'char', 'short', 'long', 'unsigned', 'signed', 'float', 'double', 'void', 'bool']);
const QUALIF = new Set(['const', 'static', 'inline', 'constexpr', 'extern', 'volatile', 'mutable', 'explicit', 'virtual', 'friend', 'typename']);

/** Como o g++ chama o pedaço que encontrou no lugar do que esperava. */
export function descrever(p: Pedaco): string {
  if (p.t === 'fim') return 'end of input';
  if (p.t === 'num') return 'numeric constant';
  if (p.t === 'str') return 'string constant';
  if (p.t === 'chr') return 'character constant';
  if (p.t === 'id') return `‘${p.v}’`;
  return `‘${p.v}’ token`;
}

export interface Tabela {
  tipos: Set<string>;
  modelos: Set<string>;
  usaStd: boolean;
  /** `using namespace std::chrono;`: os relógios e as durações sem o caminho na frente. */
  usaChrono?: boolean;
}

export function novaTabela(): Tabela {
  return { tipos: new Set(), modelos: new Set(), usaStd: false };
}

let lambdas = 0;

export function lerUnidadeCpp(arq: string, ps: Pedaco[], tab: Tabela = novaTabela()): UnidadeCpp {
  return new Leitor(arq, ps, tab).unidade();
}

class Leitor {
  i = 0;
  erros: ErroDeCompilacao[] = [];
  funcaoAtual: string | null = null;
  /** Os parâmetros de modelo em aberto: dentro de `template <typename T>`, `T` é tipo. */
  paramsDeModelo: string[][] = [];
  classeAtual: string[] = [];

  constructor(public arq: string, public ps: Pedaco[], public tab: Tabela) {}

  get atual(): Pedaco { return this.ps[this.i]; }
  olhar(k = 1): Pedaco { return this.ps[Math.min(Math.max(this.i + k, 0), this.ps.length - 1)]; }
  anterior(): Pedaco { return this.ps[Math.max(0, this.i - 1)]; }
  e(v: string, p: Pedaco = this.atual): boolean { return p.v === v && (p.t === 'op' || p.t === 'id'); }
  pegar(): Pedaco { const p = this.atual; if (p.t !== 'fim') this.i++; return p; }

  erro(p: Pedaco, msg: string, extra: Partial<ErroDeCompilacao['diag']> = {}): never {
    throw new ErroDeCompilacao({ arq: p.arq, lin: p.lin, col: p.col, larg: Math.max(1, p.larg), tipo: 'error', msg, funcao: this.funcaoAtual, ...extra });
  }

  fora(msg: string): never { throw new ForaDoSimulador(msg); }

  /** O ponto e vírgula que falta: o g++ aponta o fim do pedaço anterior quando o seguinte está noutra linha. */
  esperarPontoEVirgula(depoisDeClasse = false): void {
    if (this.e(';')) { this.pegar(); return; }
    const prox = this.atual, ant = this.anterior();
    const msg = depoisDeClasse ? `expected ‘;’ after class definition` : `expected ‘;’ before ${descrever(prox)}`;
    if (depoisDeClasse || (prox.t !== 'fim' && prox.lin !== ant.lin)) {
      const col = ant.col + ant.larg;
      throw new ErroDeCompilacao({
        arq: ant.arq, lin: ant.lin, col, larg: 1, tipo: 'error', msg, funcao: this.funcaoAtual,
        conserto: { col, texto: ';' }, ...(depoisDeClasse ? {} : { proxima: { lin: prox.lin, col: prox.col, larg: prox.larg } }),
      });
    }
    this.erro(prox, msg);
  }

  esperar(v: string): Pedaco {
    if (this.e(v)) return this.pegar();
    this.erro(this.atual, `expected ‘${v}’ before ${descrever(this.atual)}`);
  }

  unidade(): UnidadeCpp {
    const u: UnidadeCpp = { arq: this.arq, itens: [], erros: this.erros };
    while (this.atual.t !== 'fim') {
      const comeco = this.i;
      try {
        this.externa(u.itens);
      } catch (e) {
        if (!(e instanceof ErroDeCompilacao)) throw e;
        this.erros.push(e);
        this.funcaoAtual = null;
        this.paramsDeModelo = [];
        this.classeAtual = [];
        this.pularAte(comeco);
      }
    }
    return u;
  }

  /** Depois de um erro, pula até o fim da declaração ou da função em que ele caiu. */
  pularAte(comeco: number): void {
    if (this.i <= comeco) this.i = comeco + 1;
    let prof = 0;
    for (let k = comeco; k < this.i; k++) {
      if (this.ps[k].v === '{' && this.ps[k].t === 'op') prof++;
      if (this.ps[k].v === '}' && this.ps[k].t === 'op') prof--;
    }
    while (this.atual.t !== 'fim') {
      const p = this.pegar();
      if (p.t !== 'op') continue;
      if (p.v === '{') prof++;
      if (p.v === '}') { prof--; if (prof <= 0) { if (this.e(';')) this.pegar(); return; } }
      if (p.v === ';' && prof <= 0) return;
    }
  }

  // ---------- nomes e tipos ----------

  ehParamDeModelo(nome: string): boolean { return this.paramsDeModelo.some(l => l.includes(nome)); }

  /** O nome é tipo, olhando o caminho inteiro: `std::string`, `Unidade`, `T`, `chrono::milliseconds`. */
  caminhoEhTipo(caminho: string[]): boolean {
    if (caminho.length === 1) {
      const n = caminho[0];
      if (this.ehParamDeModelo(n) || this.tab.tipos.has(n) || n === 'size_t') return true;
      if (this.tab.usaChrono && TIPOS_STD.has(`chrono::${n}`)) return true;
      if (this.tab.usaStd && TIPOS_STD.has(n)) return true;
      return false;
    }
    if (caminho[0] === 'std') return TIPOS_STD.has(caminho.slice(1).join('::')) || this.membroDeTipoStd(caminho.slice(1));
    if (this.tab.usaStd && TIPOS_STD.has(caminho.join('::'))) return true;
    if (this.tab.usaStd && this.membroDeTipoStd(caminho)) return true;
    if (this.tab.tipos.has(caminho[0]) && caminho.length === 2 && /^(iterator|const_iterator|size_type|value_type)$/.test(caminho[1])) return true;
    return false;
  }

  /** `vector<int>::iterator`, `std::string::size_type`. */
  membroDeTipoStd(c: string[]): boolean {
    return c.length === 2 && TIPOS_STD.has(c[0]) && /^(iterator|const_iterator|size_type|value_type)$/.test(c[1]);
  }

  caminhoEhModelo(caminho: string[]): boolean {
    if (caminho.length === 1) {
      if (this.tab.modelos.has(caminho[0])) return true;
      if (this.tab.usaChrono && MODELOS_STD.has(`chrono::${caminho[0]}`)) return true;
      return this.tab.usaStd && MODELOS_STD.has(caminho[0]);
    }
    if (caminho[0] === 'std') return MODELOS_STD.has(caminho.slice(1).join('::'));
    return this.tab.usaStd && MODELOS_STD.has(caminho.join('::'));
  }

  /** Um nome com `::` e argumentos de modelo, como escrito. Não consome nada se o primeiro pedaço não é nome. */
  nomeQualificado(): ParteDoNome[] {
    const partes: ParteDoNome[] = [];
    if (this.e('::')) this.pegar();
    for (;;) {
      const p = this.atual;
      if (p.t !== 'id') this.erro(p, `expected unqualified-id before ${descrever(p)}`);
      this.pegar();
      // com `using namespace std::chrono`, `steady_clock` é `std::chrono::steady_clock`
      if (!partes.length && this.tab.usaChrono && NOMES_DO_CHRONO.has(p.v)) partes.push({ nome: 'std', p }, { nome: 'chrono', p });
      const parte: ParteDoNome = { nome: p.v, p };
      partes.push(parte);
      const caminho = partes.map(x => x.nome);
      if (this.e('<') && this.caminhoEhModelo(caminho)) parte.args = this.argumentosDoModelo();
      if (this.e('::') && this.olhar().t === 'id') { this.pegar(); continue; }
      return partes;
    }
  }

  /** `<int, std::string>`: o `>>` do fim fecha dois de uma vez, como em C++11. */
  argumentosDoModelo(): ArgDoModelo[] {
    this.esperar('<');
    const args: ArgDoModelo[] = [];
    if (this.fechaAngulo()) return args;
    for (;;) {
      if (this.pareceTipo()) args.push({ tipo: this.tipo() });
      else args.push({ expr: this.condicional(true) });
      if (this.fechaAngulo()) return args;
      this.esperar(',');
    }
  }

  fechaAngulo(): boolean {
    if (this.e('>')) { this.pegar(); return true; }
    if (this.e('>>')) {
      const p = this.atual;
      // parte o >> em dois: o primeiro fecha aqui, o segundo fica para quem abriu antes
      this.ps.splice(this.i, 1, { ...p, v: '>', larg: 1 }, { ...p, v: '>', col: p.col + 1, larg: 1 });
      this.pegar();
      return true;
    }
    if (this.e('>=') || this.e('>>=')) this.fora('O sinal de maior colado num igual, logo depois de argumentos de modelo, não faz parte do simulador.');
    return false;
  }

  /** O que vem é um tipo? Olha sem consumir. */
  pareceTipo(k = 0): boolean {
    let j = this.i + k;
    while (this.ps[j].t === 'id' && QUALIF.has(this.ps[j].v)) j++;
    const p = this.ps[j];
    if (p.t !== 'id' && !(p.t === 'op' && p.v === '::')) return false;
    if (p.t === 'id' && (PRIM.has(p.v) || p.v === 'auto' || p.v === 'struct' || p.v === 'class')) return true;
    // lê o caminho sem os argumentos de modelo
    const caminho: string[] = [];
    if (this.ps[j].v === '::') j++;
    while (this.ps[j].t === 'id') {
      caminho.push(this.ps[j].v);
      j++;
      if (this.ps[j].v === '<' && this.caminhoEhModelo(caminho)) {
        let prof = 0;
        for (; this.ps[j].t !== 'fim'; j++) {
          const v = this.ps[j].v;
          if (v === '<') prof++;
          else if (v === '>') prof--;
          else if (v === '>>') prof -= 2;
          else if (v === ';' || v === '{' || v === '}') return false;
          if (prof <= 0) { j++; break; }
        }
      }
      if (this.ps[j].v === '::' && this.ps[j + 1]?.t === 'id') { j++; continue; }
      break;
    }
    return this.caminhoEhTipo(caminho);
  }

  /** Um tipo inteiro: qualificadores, o nome, e os `*` e `&` depois dele. */
  tipo(): TipoSint {
    const ini = this.atual;
    let constante = false;
    const palavras: string[] = [];
    let base: TipoSint['base'] | null = null;
    for (;;) {
      const p = this.atual;
      if (p.t !== 'id') break;
      if (p.v === 'const') { constante = true; this.pegar(); continue; }
      if (p.v === 'typename' || p.v === 'volatile') { this.pegar(); continue; }
      if (PRIM.has(p.v)) { if (base) break; palavras.push(p.v); this.pegar(); continue; }
      if (palavras.length || base) break;
      if (p.v === 'auto') { base = { k: 'auto' }; this.pegar(); continue; }
      if (p.v === 'struct' || p.v === 'class') { this.pegar(); continue; }
      base = { k: 'nome', partes: this.nomeQualificado() };
    }
    if (!base && palavras.length) base = { k: 'prim', palavras };
    if (!base && this.e('::')) base = { k: 'nome', partes: this.nomeQualificado() };
    if (!base) this.erro(this.atual, `expected type-specifier before ${descrever(this.atual)}`);
    const mods: TipoSint['mods'] = [];
    for (;;) {
      if (this.e('const')) { this.pegar(); if (mods.length && mods[mods.length - 1] === '*') mods[mods.length - 1] = '*const'; else constante = true; continue; }
      if (this.e('*')) { this.pegar(); mods.push('*'); continue; }
      if (this.e('&')) { this.pegar(); mods.push('&'); continue; }
      if (this.e('&&')) { this.pegar(); mods.push('&&'); continue; }
      break;
    }
    return { base, constante, mods, p: ini, fim: this.anterior() };
  }

  // ---------- o nível de fora ----------

  externa(itens: Item[]): void {
    if (this.e(';')) { this.pegar(); return; }
    if (this.e('using')) { itens.push(this.usando()); return; }
    if (this.e('namespace')) this.fora('Declarar um namespace próprio não faz parte do simulador: escreva as funções e as classes no nível de fora.');
    if (this.e('typedef')) this.fora('O typedef não faz parte do simulador de C++: use `using Apelido = Tipo;`.');
    if (this.e('enum')) this.fora('O enum não faz parte do simulador de C++.');
    let modelo: ParamDoModelo[] | undefined;
    if (this.e('template')) modelo = this.cabecaDeModelo();
    try {
      if ((this.e('class') || this.e('struct')) && this.olhar().t === 'id' && (this.olhar(2).v === '{' || this.olhar(2).v === ';' || this.olhar(2).v === ':')) {
        itens.push(this.classe(modelo));
        return;
      }
      this.declaracaoExterna(itens, modelo);
    } finally {
      if (modelo) this.paramsDeModelo.pop();
    }
  }

  usando(): UsingDecl {
    const p = this.pegar();
    if (this.e('namespace')) {
      this.pegar();
      const n = this.pegar();
      if (n.v === 'std' && this.e('::') && this.olhar().v === 'chrono') {
        this.pegar(); this.pegar();
        this.tab.usaChrono = true;
        this.esperarPontoEVirgula();
        return { k: 'using', namespace: 'std::chrono', p };
      }
      if (n.v === 'std') this.tab.usaStd = true;
      else this.erro(n, `‘${n.v}’ is not a namespace-name`);
      this.esperarPontoEVirgula();
      return { k: 'using', namespace: n.v, p };
    }
    if (this.atual.t === 'id' && this.olhar().v === '=') {
      const nome = this.pegar().v;
      this.pegar();
      const tipo = this.tipo();
      this.tab.tipos.add(nome);
      this.esperarPontoEVirgula();
      return { k: 'using', apelido: { nome, tipo }, p };
    }
    const nome = this.nomeQualificado();
    const ultimo = nome[nome.length - 1].nome;
    if (nome[0].nome === 'std') {
      const resto = nome.slice(1).map(x => x.nome).join('::');
      if (TIPOS_STD.has(resto)) this.tab.tipos.add(ultimo);
      if (MODELOS_STD.has(resto)) this.tab.modelos.add(ultimo);
    }
    this.esperarPontoEVirgula();
    return { k: 'using', nome, p };
  }

  cabecaDeModelo(): ParamDoModelo[] {
    this.pegar();
    this.esperar('<');
    const params: ParamDoModelo[] = [];
    while (!this.e('>')) {
      if (this.e('typename') || this.e('class')) {
        this.pegar();
        const n = this.pegar();
        if (n.t !== 'id') this.erro(n, `expected nested-name-specifier before ${descrever(n)}`);
        const prm: ParamDoModelo = { nome: n.v, p: n };
        if (this.e('=')) { this.pegar(); prm.valor = this.tipo(); }
        params.push(prm);
      } else {
        this.fora('Parâmetro de modelo que não é tipo (como `int N`) não faz parte do simulador.');
      }
      if (this.e(',')) this.pegar();
      else if (!this.e('>')) this.erro(this.atual, `expected ‘>’ before ${descrever(this.atual)}`);
    }
    this.pegar();
    this.paramsDeModelo.push(params.map(p => p.nome));
    return params;
  }

  classe(modelo?: ParamDoModelo[]): ClasseDecl {
    const kw = this.pegar();
    const n = this.pegar();
    const c: ClasseDecl = { k: 'classe', nome: n.v, struct: kw.v === 'struct', membros: null, modelo, p: n, arq: this.arq };
    this.tab.tipos.add(n.v);
    if (modelo) this.tab.modelos.add(n.v);
    if (this.e(';')) { this.pegar(); return c; }
    if (this.e(':')) this.fora('Herança não faz parte do simulador: a vereda trabalha com classes que não herdam de outras.');
    this.esperar('{');
    c.membros = [];
    let acesso: Acesso = c.struct ? 'public' : 'private';
    this.classeAtual.push(n.v);
    try {
      while (!this.e('}')) {
        if (this.atual.t === 'fim') this.erro(this.atual, `expected ‘}’ at end of input`);
        if ((this.e('public') || this.e('private') || this.e('protected')) && this.olhar().v === ':') {
          acesso = this.pegar().v as Acesso;
          this.pegar();
          continue;
        }
        if (this.e(';')) { this.pegar(); continue; }
        const comeco = this.i;
        try {
          this.membro(c, acesso);
        } catch (e) {
          if (!(e instanceof ErroDeCompilacao)) throw e;
          this.erros.push(e);
          this.funcaoAtual = null;
          this.pularMembro(comeco);
        }
      }
      c.fecha = this.pegar();
    } finally {
      this.classeAtual.pop();
    }
    this.esperarPontoEVirgula(true);
    return c;
  }

  pularMembro(comeco: number): void {
    if (this.i <= comeco) this.i = comeco + 1;
    let prof = 0;
    for (let k = comeco; k < this.i; k++) {
      if (this.ps[k].v === '{') prof++;
      if (this.ps[k].v === '}') prof--;
    }
    while (this.atual.t !== 'fim') {
      if (prof <= 0 && this.e('}')) return;
      const p = this.pegar();
      if (p.v === '{') prof++;
      if (p.v === '}') { prof--; if (prof <= 0) return; }
      if (p.v === ';' && prof <= 0) return;
    }
  }

  membro(c: ClasseDecl, acesso: Acesso): void {
    let modelo: ParamDoModelo[] | undefined;
    if (this.e('template')) this.fora('Método com modelo próprio, dentro de uma classe, não faz parte do simulador.');
    let estatico = false, amiga = false, explicita = false;
    for (;;) {
      if (this.e('static')) { estatico = true; this.pegar(); continue; }
      if (this.e('friend')) { amiga = true; this.pegar(); continue; }
      if (this.e('explicit')) { explicita = true; this.pegar(); continue; }
      if (this.e('inline') || this.e('constexpr')) { this.pegar(); continue; }
      if (this.e('virtual')) this.fora('Função virtual não faz parte do simulador: a vereda trabalha com classes que não herdam de outras.');
      break;
    }
    // construtor e destrutor: o nome da classe seguido de parêntese
    const ehDtor = this.e('~') && this.olhar().v === c.nome;
    const ehCtor = this.atual.v === c.nome && this.olhar().v === '(';
    if (ehDtor || ehCtor) {
      const p = this.atual;
      if (ehDtor) this.pegar();
      this.pegar();
      const f = this.restoDaFuncao(ehDtor ? `~${c.nome}` : c.nome, null, p, undefined, modelo);
      f.especial = ehDtor ? 'dtor' : 'ctor';
      f.explicita = explicita;
      c.membros!.push({ k: 'metodo', f, acesso });
      return;
    }
    const tipo = this.tipo();
    if (this.e('operator')) {
      const p = this.atual;
      const nome = this.nomeDeOperador();
      const f = this.restoDaFuncao(nome, tipo, p, undefined, modelo);
      f.estatica = estatico;
      f.amiga = amiga;
      c.membros!.push({ k: 'metodo', f, acesso });
      return;
    }
    const nomeP = this.atual;
    if (nomeP.t !== 'id') this.erro(nomeP, `expected unqualified-id before ${descrever(nomeP)}`);
    this.pegar();
    if (this.e('(')) {
      const f = this.restoDaFuncao(nomeP.v, tipo, nomeP, undefined, modelo);
      f.estatica = estatico;
      f.amiga = amiga;
      c.membros!.push({ k: 'metodo', f, acesso });
      return;
    }
    if (amiga) this.fora('Classe amiga não faz parte do simulador.');
    // campos: podem ser vários na mesma linha
    let v = this.restoDaVariavel(tipo, nomeP);
    for (;;) {
      c.membros!.push({ k: 'campo', v, estatico, acesso });
      if (!this.e(',')) break;
      this.pegar();
      const np = this.pegar();
      v = this.restoDaVariavel({ ...tipo, mods: [] }, np);
    }
    this.esperarPontoEVirgula();
  }

  nomeDeOperador(): string {
    this.pegar();
    const p = this.atual;
    if (this.e('(')) { this.pegar(); this.esperar(')'); return 'operator()'; }
    if (this.e('[')) { this.pegar(); this.esperar(']'); return 'operator[]'; }
    if (p.t === 'op') { this.pegar(); return `operator${p.v}`; }
    if (p.t === 'id') this.fora('Operador de conversão não faz parte do simulador.');
    this.erro(p, `expected type-specifier before ${descrever(p)}`);
  }

  /** O que vem depois de `int idade` numa declaração: dimensões e o inicializador. */
  restoDaVariavel(tipo: TipoSint, nomeP: Pedaco): VarDecl {
    const v: VarDecl = { nome: nomeP.v, tipo, forma: 'nada', p: nomeP };
    while (this.e('[')) {
      this.pegar();
      (v.dims ??= []).push(this.e(']') ? null : this.expressao());
      this.esperar(']');
    }
    if (this.e('=')) {
      this.pegar();
      v.forma = 'igual';
      v.init = this.e('{') ? this.listaEntreChaves() : this.atribuicao();
    } else if (this.e('(')) {
      const abre = this.pegar();
      v.forma = 'parenteses';
      v.args = this.argumentos();
      if (v.args.length === 0) {
        // `Unidade u();` é a declaração de uma função, e o g++ avisa
        throw new ForaDoSimulador(`Os parênteses vazios em ‘${nomeP.v}()’ declaram uma função, e não um objeto: escreva ‘${tipoComoTexto(tipo)} ${nomeP.v};’ ou ‘${tipoComoTexto(tipo)} ${nomeP.v}{};’.`);
      }
      void abre;
    } else if (this.e('{')) {
      v.forma = 'chaves';
      const l = this.listaEntreChaves();
      v.args = (l as Extract<Expr, { k: 'lista' }>).itens;
    }
    return v;
  }

  declaracaoExterna(itens: Item[], modelo?: ParamDoModelo[]): void {
    const ini = this.atual;
    let estatica = false, externa = false;
    while (this.e('static') || this.e('inline') || this.e('constexpr') || this.e('extern')) {
      if (this.e('static')) estatica = true;
      if (this.e('extern')) externa = true;
      this.pegar();
    }
    // `Unidade::Unidade(...)` e `Unidade::~Unidade()` fora da classe
    if (this.atual.t === 'id' && this.tab.tipos.has(this.atual.v) && this.olhar().v === '::' && (this.olhar(2).v === this.atual.v || this.olhar(2).v === '~')) {
      const dono = [{ nome: this.atual.v, p: this.atual }];
      this.pegar(); this.pegar();
      const dtor = this.e('~');
      if (dtor) this.pegar();
      const p = this.pegar();
      const f = this.restoDaFuncao(dtor ? `~${p.v}` : p.v, null, dtor ? this.ps[this.i - 2] : p, dono, modelo);
      f.especial = dtor ? 'dtor' : 'ctor';
      itens.push(f);
      return;
    }
    if (!this.pareceTipo()) {
      const p = this.atual;
      if (p.t === 'id' && this.olhar().t === 'id') this.erro(p, `‘${p.v}’ does not name a type`);
      if (p.t === 'id' && this.olhar().v === '(') this.erro(p, `ISO C++ forbids declaration of ‘${p.v}’ with no type`, { tipo: 'error' });
      this.erro(p, `expected unqualified-id before ${descrever(p)}`);
    }
    const tipo = this.tipo();
    // o nome, talvez qualificado pela classe: `void Unidade::mostrar()`
    let dono: ParteDoNome[] | undefined;
    let nomeP = this.atual;
    let nome: string;
    if (this.e('operator')) { nome = this.nomeDeOperador(); }
    else {
      if (nomeP.t !== 'id') {
        if (this.e(';')) { this.pegar(); return; }
        this.erro(nomeP, `expected unqualified-id before ${descrever(nomeP)}`);
      }
      const partes = this.nomeQualificado();
      nomeP = partes[partes.length - 1].p;
      if (partes.length > 1) {
        dono = partes.slice(0, -1);
        if (partes[partes.length - 1].nome === 'operator') { nome = this.nomeDeOperador(); }
        else nome = partes[partes.length - 1].nome;
      } else nome = partes[0].nome;
    }
    if (this.e('(') && !(dono && !this.ehFuncaoDepoisDoDono())) {
      const f = this.restoDaFuncao(nome, tipo, nomeP, dono, modelo);
      f.estatica = estatica;
      itens.push(f);
      return;
    }
    if (modelo) this.fora('Variável com modelo não faz parte do simulador.');
    const vars: VarDecl[] = [];
    let v = this.restoDaVariavel(tipo, nomeP);
    v.estatica = estatica;
    v.externa = externa;
    vars.push(v);
    while (this.e(',')) {
      this.pegar();
      const np = this.pegar();
      v = this.restoDaVariavel({ ...tipo, mods: [] }, np);
      vars.push(v);
    }
    this.esperarPontoEVirgula();
    itens.push({ k: 'global', vars, p: ini, dono });
  }

  ehFuncaoDepoisDoDono(): boolean { return true; }

  restoDaFuncao(nome: string, ret: TipoSint | null, p: Pedaco, dono: ParteDoNome[] | undefined, modelo?: ParamDoModelo[]): FuncaoDecl {
    this.esperar('(');
    const params: Param[] = [];
    if (this.e('void') && this.olhar().v === ')') this.pegar();
    while (!this.e(')')) {
      if (this.atual.t === 'fim') this.erro(this.atual, `expected ‘)’ before end of input`);
      const tp = this.tipo();
      let nomeParam: string | null = null;
      let pp = tp.p;
      if (this.atual.t === 'id') { pp = this.pegar(); nomeParam = pp.v; }
      if (this.e('[')) { this.pegar(); if (!this.e(']')) this.expressao(); this.esperar(']'); tp.mods.push('*'); }
      const prm: Param = { nome: nomeParam, tipo: tp, p: pp };
      if (this.e('=')) { this.pegar(); prm.padrao = this.atribuicao(); }
      params.push(prm);
      if (this.e(',')) this.pegar();
      else if (!this.e(')')) this.erro(this.atual, `expected ‘,’ or ‘...’ before ${descrever(this.atual)}`);
    }
    const fechaParams = this.pegar();
    const f: FuncaoDecl = { k: 'funcao', nome, dono, ret, params, metodoConst: false, p, arq: this.arq, modelo, fechaParams };
    // depois do nome de um modelo de função, `<` abre argumentos: `maior<std::string>(a, b)`
    if (modelo && !dono) this.tab.modelos.add(nome);
    if (this.e('const')) { this.pegar(); f.metodoConst = true; }
    if (this.e('noexcept')) { this.pegar(); }
    if (this.e('override')) this.fora('Função virtual não faz parte do simulador.');
    if (this.e('=')) {
      this.pegar();
      const q = this.pegar();
      if (q.v === 'default' || q.v === 'delete') f.igual = q.v;
      else this.fora('Função pura (`= 0`) não faz parte do simulador.');
      this.esperarPontoEVirgula();
      return f;
    }
    if (this.e(';')) { this.pegar(); return f; }
    if (this.e(':')) {
      this.pegar();
      f.inits = [];
      for (;;) {
        const np = this.pegar();
        if (np.t !== 'id') this.erro(np, `expected identifier before ${descrever(np)}`);
        if (this.e('(')) {
          this.pegar();
          f.inits.push({ nome: np.v, p: np, args: this.argumentos(), chaves: false });
        } else if (this.e('{')) {
          const l = this.listaEntreChaves() as Extract<Expr, { k: 'lista' }>;
          f.inits.push({ nome: np.v, p: np, args: l.itens, chaves: true });
        } else this.erro(this.atual, `expected ‘(’ before ${descrever(this.atual)}`);
        if (this.e(',')) { this.pegar(); continue; }
        break;
      }
    }
    if (!this.e('{')) this.erro(this.atual, `expected ‘;’ before ${descrever(this.atual)}`);
    const antes = this.funcaoAtual;
    this.funcaoAtual = nome;
    try {
      f.corpo = this.bloco();
    } finally {
      this.funcaoAtual = antes;
    }
    return f;
  }

  // ---------- comandos ----------

  bloco(): Extract<Stmt, { k: 'bloco' }> {
    const p = this.esperar('{');
    const corpo: Stmt[] = [];
    while (!this.e('}')) {
      if (this.atual.t === 'fim') this.erro(this.atual, `expected ‘}’ at end of input`);
      const comeco = this.i;
      try {
        corpo.push(this.comando());
      } catch (e) {
        if (!(e instanceof ErroDeCompilacao)) throw e;
        this.erros.push(e);
        this.pularComando(comeco);
      }
    }
    const fecha = this.pegar();
    return { k: 'bloco', corpo, fecha, p };
  }

  /** Depois de um erro num comando, segue para o próximo ponto e vírgula do mesmo bloco. */
  pularComando(comeco: number): void {
    if (this.i <= comeco) this.i = comeco + 1;
    let prof = 0;
    for (let k = comeco; k < this.i; k++) {
      if (this.ps[k].v === '{') prof++;
      if (this.ps[k].v === '}') prof--;
    }
    if (prof < 0) { this.i--; return; }
    while (this.atual.t !== 'fim') {
      if (prof === 0 && this.e('}')) return;
      const p = this.pegar();
      if (p.v === '{') prof++;
      if (p.v === '}') { prof--; if (prof === 0) return; }
      if (p.v === ';' && prof === 0) return;
    }
  }

  comando(): Stmt {
    const p = this.atual;
    if (this.e('{')) return this.bloco();
    if (this.e(';')) { this.pegar(); return { k: 'vazio', p }; }
    // `using namespace std::chrono;` dentro da função, que é onde os programas de medir tempo o escrevem
    if (this.e('using')) { this.usando(); return { k: 'vazio', p }; }
    if (this.e('if')) {
      this.pegar();
      this.esperar('(');
      const c = this.expressao();
      this.esperar(')');
      const entao = this.comando();
      const s: Stmt = { k: 'if', c, entao, p };
      if (this.e('else')) { this.pegar(); s.senao = this.comando(); }
      return s;
    }
    if (this.e('while')) {
      this.pegar();
      this.esperar('(');
      const c = this.expressao();
      this.esperar(')');
      return { k: 'while', c, corpo: this.comando(), p };
    }
    if (this.e('do')) {
      this.pegar();
      const corpo = this.comando();
      this.esperar('while');
      this.esperar('(');
      const c = this.expressao();
      this.esperar(')');
      this.esperarPontoEVirgula();
      return { k: 'do', c, corpo, p };
    }
    if (this.e('for')) return this.para();
    if (this.e('switch')) {
      this.pegar();
      this.esperar('(');
      const c = this.expressao();
      this.esperar(')');
      return { k: 'switch', c, corpo: this.comando(), p };
    }
    if (this.e('case')) {
      this.pegar();
      const v = this.condicional();
      this.esperar(':');
      return { k: 'case', v, s: this.e('}') ? { k: 'vazio', p: this.atual } : this.comando(), p };
    }
    if (this.e('default') && this.olhar().v === ':') {
      this.pegar(); this.pegar();
      return { k: 'default', s: this.e('}') ? { k: 'vazio', p: this.atual } : this.comando(), p };
    }
    if (this.e('break')) { this.pegar(); this.esperarPontoEVirgula(); return { k: 'break', p }; }
    if (this.e('continue')) { this.pegar(); this.esperarPontoEVirgula(); return { k: 'continue', p }; }
    if (this.e('return')) {
      this.pegar();
      if (this.e(';')) { this.pegar(); return { k: 'return', p }; }
      const e = this.e('{') ? this.listaEntreChaves() : this.expressao();
      this.esperarPontoEVirgula();
      return { k: 'return', e, p };
    }
    if (this.e('try')) {
      this.pegar();
      const corpo = this.bloco();
      const capturas: Extract<Stmt, { k: 'try' }>['capturas'] = [];
      while (this.e('catch')) {
        this.pegar();
        this.esperar('(');
        if (this.e('...')) {
          this.pegar();
          this.esperar(')');
          capturas.push({ todas: true, corpo: this.bloco() });
          continue;
        }
        const tp = this.tipo();
        let v: VarDecl | undefined;
        if (this.atual.t === 'id') { const np = this.pegar(); v = { nome: np.v, tipo: tp, forma: 'nada', p: np }; }
        else v = { nome: '', tipo: tp, forma: 'nada', p: tp.p };
        this.esperar(')');
        capturas.push({ v, todas: false, corpo: this.bloco() });
      }
      if (!capturas.length) this.erro(this.atual, `expected ‘catch’ before ${descrever(this.atual)}`);
      return { k: 'try', corpo, capturas, p };
    }
    if (this.e('goto')) this.fora('O goto não faz parte do simulador.');
    if (this.pareceDeclaracao()) {
      const vars = this.declaracaoLocal();
      this.esperarPontoEVirgula();
      return { k: 'decl', vars, p, fimP: this.anterior() };
    }
    const e = this.expressao();
    this.esperarPontoEVirgula();
    return { k: 'expr', e, p, fimP: this.anterior() };
  }

  /** Um comando que começa com tipo e é seguido de nome é declaração; `std::cout << x` não é. */
  pareceDeclaracao(): boolean {
    if (this.e('static') || this.e('const') || this.e('constexpr')) return true;
    if (!this.pareceTipo()) return false;
    const salvo = this.i;
    try {
      this.tipo();
      const p = this.atual;
      return p.t === 'id' || (p.t === 'op' && p.v === '[');
    } catch {
      return false;
    } finally {
      this.i = salvo;
    }
  }

  declaracaoLocal(): VarDecl[] {
    let estatica = false;
    while (this.e('static') || this.e('constexpr')) {
      if (this.e('static')) estatica = true;
      if (this.e('constexpr')) { this.pegar(); this.ps.splice(this.i, 0, { ...this.anterior(), v: 'const', t: 'id' }); continue; }
      this.pegar();
    }
    const tipo = this.tipo();
    if (this.e('[')) {
      // auto [a, b] = ...
      this.pegar();
      const ligacoes: { nome: string; p: Pedaco }[] = [];
      while (!this.e(']')) {
        const np = this.pegar();
        ligacoes.push({ nome: np.v, p: np });
        if (this.e(',')) this.pegar();
      }
      this.pegar();
      const v: VarDecl = { nome: '', tipo, forma: 'igual', p: ligacoes[0]?.p ?? tipo.p, ligacoes };
      if (this.e('=')) { this.pegar(); v.init = this.atribuicao(); }
      else if (!this.e(':')) this.erro(this.atual, `expected initializer before ${descrever(this.atual)}`);
      return [v];
    }
    const vars: VarDecl[] = [];
    for (;;) {
      const np = this.atual;
      if (np.t !== 'id') this.erro(np, `expected unqualified-id before ${descrever(np)}`);
      this.pegar();
      const t = vars.length ? { ...tipo, mods: [] as TipoSint['mods'] } : tipo;
      if (vars.length) while (this.e('*') || this.e('&')) t.mods.push(this.pegar().v as '*' | '&');
      const v = this.restoDaVariavel(t, np);
      v.estatica = estatica;
      vars.push(v);
      if (!this.e(',')) break;
      this.pegar();
    }
    return vars;
  }

  para(): Stmt {
    const p = this.pegar();
    this.esperar('(');
    // o `for` de intervalo: `for (auto& x : v)`
    if (this.pareceDeclaracao()) {
      const salvo = this.i;
      const tipo = this.tipo();
      if (this.e('[') || (this.atual.t === 'id' && this.olhar().v === ':')) {
        let v: VarDecl;
        if (this.e('[')) {
          this.i = salvo;
          v = this.declaracaoLocal()[0];
        } else {
          const np = this.pegar();
          v = { nome: np.v, tipo, forma: 'nada', p: np };
        }
        this.esperar(':');
        const colecao = this.expressao();
        this.esperar(')');
        return { k: 'rangefor', v, colecao, corpo: this.comando(), p };
      }
      this.i = salvo;
    }
    let ini: Stmt | undefined;
    if (this.e(';')) this.pegar();
    else if (this.pareceDeclaracao()) { const ip = this.atual; ini = { k: 'decl', vars: this.declaracaoLocal(), p: ip }; this.esperarPontoEVirgula(); }
    else { const ip = this.atual; ini = { k: 'expr', e: this.expressao(), p: ip }; this.esperarPontoEVirgula(); }
    const c = this.e(';') ? undefined : this.expressao();
    this.esperarPontoEVirgula();
    const passo = this.e(')') ? undefined : this.expressao();
    this.esperar(')');
    return { k: 'for', ini, c, passo, corpo: this.comando(), p };
  }

  // ---------- expressões ----------

  expressao(): Expr {
    let e = this.atribuicao();
    while (this.e(',')) {
      this.pegar();
      const b = this.atribuicao();
      e = { k: 'virgula', a: e, b, ini: e.ini, fim: b.fim };
    }
    return e;
  }

  atribuicao(): Expr {
    if (this.e('throw')) {
      const p = this.pegar();
      if (this.e(';') || this.e(')')) return { k: 'throw', ini: p, fim: p };
      const a = this.atribuicao();
      return { k: 'throw', a, ini: p, fim: a.fim };
    }
    const a = this.condicional();
    const op = this.atual;
    if (op.t === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(op.v)) {
      this.pegar();
      const b = this.e('{') ? this.listaEntreChaves() : this.atribuicao();
      return { k: 'atrib', op: op.v, a, b, opP: op, ini: a.ini, fim: b.fim };
    }
    return a;
  }

  condicional(dentroDeModelo = false): Expr {
    const c = this.binaria(0, dentroDeModelo);
    if (!this.e('?')) return c;
    const opP = this.pegar();
    const a = this.expressao();
    this.esperar(':');
    const b = this.condicional(dentroDeModelo);
    return { k: 'cond', c, a, b, opP, ini: c.ini, fim: b.fim };
  }

  binaria(nivel: number, dentroDeModelo: boolean): Expr {
    const NIVEIS = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
    if (nivel >= NIVEIS.length) return this.unaria();
    let a = this.binaria(nivel + 1, dentroDeModelo);
    for (;;) {
      const op = this.atual;
      if (op.t !== 'op' || !NIVEIS[nivel].includes(op.v)) return a;
      if (dentroDeModelo && (op.v === '>' || op.v === '>>')) return a;
      this.pegar();
      const b = this.binaria(nivel + 1, dentroDeModelo);
      a = { k: 'bin', op: op.v, a, b, opP: op, ini: a.ini, fim: b.fim };
    }
  }

  unaria(): Expr {
    const p = this.atual;
    if (p.t === 'op' && ['-', '+', '!', '~', '*', '&', '++', '--'].includes(p.v)) {
      this.pegar();
      const a = this.unaria();
      return { k: 'un', op: p.v, a, opP: p, ini: p, fim: a.fim };
    }
    if (this.e('sizeof')) {
      this.pegar();
      if (this.e('(') && this.pareceTipo(1)) {
        this.pegar();
        const t = this.tipo();
        const f = this.esperar(')');
        return { k: 'sizeof', deTipo: t, ini: p, fim: f };
      }
      const a = this.unaria();
      return { k: 'sizeof', a, ini: p, fim: a.fim };
    }
    if (this.e('new')) {
      this.pegar();
      const tipo = this.tipoDoNew();
      if (this.e('[')) {
        this.pegar();
        const n = this.expressao();
        const f = this.esperar(']');
        return { k: 'new', tipo, n, ini: p, fim: f };
      }
      if (this.e('(')) {
        this.pegar();
        const args = this.argumentos();
        return { k: 'new', tipo, args, ini: p, fim: this.anterior() };
      }
      if (this.e('{')) {
        const l = this.listaEntreChaves() as Extract<Expr, { k: 'lista' }>;
        return { k: 'new', tipo, args: l.itens, chaves: true, ini: p, fim: l.fim };
      }
      return { k: 'new', tipo, ini: p, fim: tipo.fim };
    }
    if (this.e('delete')) {
      this.pegar();
      let arr = false;
      if (this.e('[')) { this.pegar(); this.esperar(']'); arr = true; }
      const a = this.unaria();
      return { k: 'delete', a, arr, ini: p, fim: a.fim };
    }
    // o cast de C: `(double) total`
    if (this.e('(') && this.pareceTipo(1)) {
      const salvo = this.i;
      this.pegar();
      const t = this.tipo();
      if (this.e(')') && !this.e('(', this.olhar()) ) {
        this.pegar();
        const a = this.unaria();
        return { k: 'cast', qual: 'c', para: t, a, ini: p, fim: a.fim };
      }
      if (this.e(')')) {
        this.pegar();
        const a = this.unaria();
        return { k: 'cast', qual: 'c', para: t, a, ini: p, fim: a.fim };
      }
      this.i = salvo;
    }
    return this.posfixa(this.primaria());
  }

  /** O tipo depois do `new`: sem o `[` e sem o `(`, que são do `new`. */
  tipoDoNew(): TipoSint {
    const ini = this.atual;
    let constante = false;
    if (this.e('const')) { constante = true; this.pegar(); }
    let base: TipoSint['base'];
    if (PRIM.has(this.atual.v)) {
      const palavras: string[] = [];
      while (PRIM.has(this.atual.v) && this.atual.t === 'id') palavras.push(this.pegar().v);
      base = { k: 'prim', palavras };
    } else base = { k: 'nome', partes: this.nomeQualificado() };
    const mods: TipoSint['mods'] = [];
    while (this.e('*')) { this.pegar(); mods.push('*'); }
    return { base, constante, mods, p: ini, fim: this.anterior() };
  }

  argumentos(): Expr[] {
    const args: Expr[] = [];
    while (!this.e(')')) {
      if (this.atual.t === 'fim') this.erro(this.atual, `expected ‘)’ before end of input`);
      args.push(this.e('{') ? this.listaEntreChaves() : this.atribuicao());
      if (this.e(',')) this.pegar();
      else if (!this.e(')')) this.erro(this.atual, `expected ‘)’ before ${descrever(this.atual)}`);
    }
    this.pegar();
    return args;
  }

  listaEntreChaves(): Expr {
    const ini = this.esperar('{');
    const itens: Expr[] = [];
    while (!this.e('}')) {
      if (this.atual.t === 'fim') this.erro(this.atual, `expected ‘}’ before end of input`);
      itens.push(this.e('{') ? this.listaEntreChaves() : this.atribuicao());
      if (this.e(',')) this.pegar();
      else if (!this.e('}')) this.erro(this.atual, `expected ‘}’ before ${descrever(this.atual)}`);
    }
    const fim = this.pegar();
    return { k: 'lista', itens, ini, fim };
  }

  primaria(): Expr {
    const p = this.atual;
    if (p.t === 'num') {
      this.pegar();
      return numero(p);
    }
    if (p.t === 'str') {
      this.pegar();
      let bytes = bytesDoLiteral(p.v.slice(1, -1));
      let fim = p;
      while (this.atual.t === 'str') { fim = this.pegar(); bytes = bytes.concat(bytesDoLiteral(fim.v.slice(1, -1))); }
      return { k: 'str', bytes, ini: p, fim };
    }
    if (p.t === 'chr') {
      this.pegar();
      const b = bytesDoLiteral(p.v.slice(1, -1));
      return { k: 'chr', v: b[0] > 127 ? b[0] - 256 : b[0] ?? 0, ini: p, fim: p };
    }
    if (this.e('true') || this.e('false')) { this.pegar(); return { k: 'bool', v: p.v === 'true', ini: p, fim: p }; }
    if (this.e('nullptr')) { this.pegar(); return { k: 'nullptr', ini: p, fim: p }; }
    if (this.e('__null')) { this.pegar(); return { k: 'null', ini: p, fim: p }; }
    if (this.e('this')) { this.pegar(); return { k: 'this', ini: p, fim: p }; }
    if (this.e('(')) {
      this.pegar();
      const e = this.expressao();
      const f = this.esperar(')');
      return { ...e, ini: p, fim: f, parenteses: true };
    }
    if (this.e('[')) return this.lambda();
    if (this.e('{')) return this.listaEntreChaves();
    if (['static_cast', 'const_cast', 'reinterpret_cast', 'dynamic_cast'].includes(p.v) && p.t === 'id') {
      this.pegar();
      if (p.v !== 'static_cast') this.fora(`O ${p.v} não faz parte do simulador: use static_cast.`);
      this.esperar('<');
      const para = this.tipo();
      if (!this.fechaAngulo()) this.erro(this.atual, `expected ‘>’ before ${descrever(this.atual)}`);
      this.esperar('(');
      const a = this.expressao();
      const f = this.esperar(')');
      return { k: 'cast', qual: 'static', para, a, ini: p, fim: f };
    }
    if (p.t === 'id' && PRIM.has(p.v)) {
      // `double(total)`, `int{3}`
      const t = this.tipo();
      if (this.e('(')) { const abre = this.pegar(); const args = this.argumentos(); return { k: 'construir', tipo: t, args, chaves: false, abre, ini: p, fim: this.anterior() }; }
      if (this.e('{')) { const abre = this.atual; const l = this.listaEntreChaves() as Extract<Expr, { k: 'lista' }>; return { k: 'construir', tipo: t, args: l.itens, chaves: true, abre, ini: p, fim: l.fim }; }
      this.erro(this.atual, `expected primary-expression before ‘${p.v}’`);
    }
    if (p.t === 'id' || this.e('::')) {
      if (this.pareceTipo() && !this.e('::', this.olhar())) {
        // `Unidade("Falcão", 3)`, `std::string(3, 'x')`, `Pilha<int>{}`
        const salvo = this.i;
        const t = this.tipo();
        if (t.mods.length === 0 && (this.e('(') || this.e('{'))) {
          if (this.e('(')) { const abre = this.pegar(); const args = this.argumentos(); return { k: 'construir', tipo: t, args, chaves: false, abre, ini: p, fim: this.anterior() }; }
          const abre = this.atual;
          const l = this.listaEntreChaves() as Extract<Expr, { k: 'lista' }>;
          return { k: 'construir', tipo: t, args: l.itens, chaves: true, abre, ini: p, fim: l.fim };
        }
        this.i = salvo;
      }
      const partes = this.nomeQualificado();
      if (this.pareceTipoDoCaminho(partes) && (this.e('(') || this.e('{'))) {
        const t: TipoSint = { base: { k: 'nome', partes }, constante: false, mods: [], p, fim: this.anterior() };
        if (this.e('(')) { const abre = this.pegar(); const args = this.argumentos(); return { k: 'construir', tipo: t, args, chaves: false, abre, ini: p, fim: this.anterior() }; }
        const abre = this.atual;
        const l = this.listaEntreChaves() as Extract<Expr, { k: 'lista' }>;
        return { k: 'construir', tipo: t, args: l.itens, chaves: true, abre, ini: p, fim: l.fim };
      }
      return { k: 'nome', partes, ini: p, fim: this.anterior() };
    }
    this.erro(p, `expected primary-expression before ${descrever(p)}`);
  }

  pareceTipoDoCaminho(partes: ParteDoNome[]): boolean {
    return this.caminhoEhTipo(partes.map(x => x.nome));
  }

  lambda(): Expr {
    const ini = this.pegar();
    const capturas: Captura[] = [];
    while (!this.e(']')) {
      const c = this.pegar();
      if (c.v === '=' || (c.v === '&' && (this.e(',') || this.e(']')))) capturas.push({ nome: '', ref: c.v === '&', p: c, padrao: c.v as '=' | '&' });
      else if (c.v === '&') { const n = this.pegar(); capturas.push({ nome: n.v, ref: true, p: n }); }
      else if (c.v === 'this') capturas.push({ nome: 'this', ref: false, p: c, esteThis: true });
      else if (c.t === 'id') capturas.push({ nome: c.v, ref: false, p: c });
      else this.erro(c, `expected identifier before ${descrever(c)}`);
      if (this.e(',')) this.pegar();
    }
    this.pegar();
    const params: Param[] = [];
    if (this.e('(')) {
      this.pegar();
      while (!this.e(')')) {
        const tp = this.tipo();
        const np = this.atual.t === 'id' ? this.pegar() : tp.p;
        params.push({ nome: np === tp.p ? null : np.v, tipo: tp, p: np });
        if (this.e(',')) this.pegar();
      }
      this.pegar();
    }
    if (this.e('mutable')) this.pegar();
    let ret: TipoSint | undefined;
    if (this.e('->')) { this.pegar(); ret = this.tipo(); }
    const antes = this.funcaoAtual;
    const corpo = this.bloco();
    this.funcaoAtual = antes;
    return { k: 'lambda', capturas, params, corpo, ret, id: ++lambdas, ini, fim: corpo.fecha };
  }

  posfixa(e: Expr): Expr {
    for (;;) {
      const op = this.atual;
      if (this.e('(')) {
        const abre = this.pegar();
        const args = this.argumentos();
        e = { k: 'call', f: e, args, abre, fecha: this.anterior(), ini: e.ini, fim: this.anterior() };
        continue;
      }
      if (this.e('[')) {
        const abre = this.pegar();
        const i = this.expressao();
        const f = this.esperar(']');
        e = { k: 'idx', a: e, i, abre, ini: e.ini, fim: f };
        continue;
      }
      if (this.e('.') || this.e('->')) {
        this.pegar();
        if (this.e('~')) this.fora('Chamar o destrutor pelo nome não faz parte do simulador.');
        if (this.e('template')) this.pegar();
        const n = this.atual;
        if (n.t !== 'id') this.erro(n, `expected unqualified-id before ${descrever(n)}`);
        this.pegar();
        const m: Expr = { k: 'membro', a: e, nome: n.v, seta: op.v === '->', nomeP: n, opP: op, ini: e.ini, fim: n };
        if (this.e('<') && /^(get|as)$/.test(n.v)) (m as Extract<Expr, { k: 'membro' }>).args = this.argumentosDoModelo();
        e = m;
        continue;
      }
      if (this.e('++') || this.e('--')) {
        this.pegar();
        e = { k: 'pos', op: op.v, a: e, opP: op, ini: e.ini, fim: op };
        continue;
      }
      return e;
    }
  }
}

function tipoComoTexto(t: TipoSint): string {
  const b = t.base.k === 'prim' ? t.base.palavras.join(' ') : t.base.k === 'auto' ? 'auto' : t.base.partes.map(x => x.nome).join('::');
  return (t.constante ? 'const ' : '') + b + t.mods.join('');
}

export function numero(p: Pedaco): Expr {
  const texto = p.v.replace(/'/g, '');
  const m = /^(.*?)([uUlLfF]*)$/.exec(texto)!;
  const corpo = m[1], suf = m[2].toLowerCase();
  if (/[.eE]/.test(corpo) && !/^0[xX]/.test(corpo)) return { k: 'real', v: Number(corpo), float: suf.includes('f'), ini: p, fim: p };
  const v = /^0[xX]/.test(corpo) ? parseInt(corpo, 16) : /^0[0-7]+$/.test(corpo) ? parseInt(corpo, 8) : Number(corpo);
  return { k: 'int', v, sufixo: suf, texto, ini: p, fim: p };
}

export function bytesDoLiteral(s: string): number[] {
  const r: number[] = [];
  const enc = new TextEncoder();
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== '\\') { r.push(...enc.encode(c)); continue; }
    const d = s[++i];
    const esc: Record<string, number> = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, "'": 39, '"': 34, a: 7, b: 8, f: 12, v: 11, '?': 63 };
    if (d === 'x') { let h = ''; while (/[0-9a-fA-F]/.test(s[i + 1] ?? '')) h += s[++i]; r.push(parseInt(h, 16) & 255); continue; }
    if (/[0-7]/.test(d) && d !== '0') { let o = d; while (o.length < 3 && /[0-7]/.test(s[i + 1] ?? '')) o += s[++i]; r.push(parseInt(o, 8) & 255); continue; }
    r.push(esc[d] ?? d.charCodeAt(0));
  }
  return r;
}
