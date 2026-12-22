import { ErroDeCompilacao, ForaDoSimulador, type Diagnostico, type Pedaco } from './cLexico';
import type { NomeInteiro } from './cTipos';
import {
  type TipoCpp, type DefClasse, type Acesso, type NomeStd, VOID, BOOL, INT, UINT, LONG, ULONG, CHAR, DOUBLE, FLOAT, NULLPTR, SIZE_T, STRING, AUTO,
  ptr, ref, vetor, tamanho, fecharClasse, ehInteiro, ehReal, ehAritmetico, ehPonteiro, semSinal, tirarRef, ehStd, promover, comum, mesmoTipo,
  nomeDoTipo, nomeComAka,
} from './cppTipos';
import type {
  UnidadeCpp, Item, FuncaoDecl, ClasseDecl, TipoSint, Expr, Stmt, VarDecl, ParteDoNome, ArgDoModelo, Param,
} from './cppSintaxe';
import { descrever } from './cppSintaxe';

/**
 * O analisador do simulador de C++: resolve os tipos, escolhe a sobrecarga,
 * instancia os modelos, decide onde há cópia, conversão e destruição, e
 * escreve os erros e os avisos do `g++ -Wall -g` 13.
 *
 * O que ele decide fica pendurado na própria árvore — o tipo de cada
 * expressão, a função que cada chamada chama, a conversão de cada argumento —
 * para o executor só seguir. É o arranjo do simulador de C.
 *
 * O que ele não conhece não vira erro inventado: vira `ForaDoSimulador`, que
 * o terminal escreve como limite do simulador, em português. Recusar um
 * programa certo com uma mensagem que o g++ não daria ensinaria a procurar um
 * defeito que não existe.
 */

export interface ParamInfo { nome: string | null; tipo: TipoCpp; padrao?: Expr; p: Pedaco; slot: number }

export interface FuncInfo {
  id: number;
  nome: string;
  classe?: ClasseInfo;
  decl: FuncaoDecl;
  /** A definição, com o corpo; no método declarado dentro da classe e definido fora, é a de fora. */
  def?: FuncaoDecl;
  ret: TipoCpp;
  params: ParamInfo[];
  metodoConst: boolean;
  especial?: 'ctor' | 'dtor';
  estatica?: boolean;
  igual?: 'default' | 'delete';
  implicita?: 'padrao' | 'copia' | 'movimento' | 'dtor' | 'atrib-copia' | 'atrib-mov';
  acesso: Acesso;
  /** Os argumentos do modelo, na instância: é o "[with T = int]" das mensagens. */
  args?: Map<string, TipoCpp>;
  /** O modelo ainda não instanciado: cada uso gera uma instância. */
  modelo?: { decl: FuncaoDecl; instancias: Map<string, FuncInfo> };
  nLocais: number;
  arq: string;
  explicita?: boolean;
  analisada: boolean;
  amiga?: boolean;
  /** Os campos iniciados na lista do construtor, na ordem de declaração, com o que inicia cada um. */
  inits?: { campo: number; args: Expr[]; chaves: boolean }[];
  /** NRVO: o local que o `return` devolve sempre, e que mora direto no lugar do resultado. */
  nrvo?: number;
  temRetorno?: boolean;
  /** A instância de modelo sabe de onde veio: a assinatura na forma do modelo e o lugar que a pediu. */
  instancia?: { sig: string; requerida: Pedaco };
  naFila?: boolean;
}

export interface CampoInfo { nome: string; tipo: TipoCpp; init?: Expr; initArgs?: Expr[]; initForma?: VarDecl['forma']; p: Pedaco; acesso: Acesso; estatico: boolean; indice: number; global?: GlobalInfo }

export interface ClasseInfo {
  def: DefClasse;
  decl: ClasseDecl;
  campos: CampoInfo[];
  metodos: Map<string, FuncInfo[]>;
  ctores: FuncInfo[];
  dtor?: FuncInfo;
  copia?: FuncInfo;
  movimento?: FuncInfo;
  atribCopia?: FuncInfo;
  atribMov?: FuncInfo;
  /** Funções amigas declaradas dentro: achadas pelo tipo dos argumentos, como o g++ acha. */
  amigas: FuncInfo[];
  trivial: boolean;
  /** Sem destrutor do programa em lugar nenhum: é o que decide o aviso de variável sem uso e o cookie do `new[]`. */
  dtorTrivial: boolean;
  substDoModelo?: Map<string, TipoCpp>;
}

export interface GlobalInfo { nome: string; tipo: TipoCpp; v: VarDecl; arq: string; slot: number; dono?: ClasseInfo }

export interface ProgramaCpp {
  funcoes: FuncInfo[];
  globais: GlobalInfo[];
  classes: ClasseInfo[];
  /** O programa usa a libstdc++: é o que traz os 73.728 bytes que o Valgrind conta antes do main. */
  usaLibstdcxx: boolean;
  /** Os lambdas, pelo número de cada um. */
  lambdas: Map<number, FuncInfo>;
}

export interface Local {
  nome: string; tipo: TipoCpp; p: Pedaco; slot: number; usado: boolean; setado: boolean; param?: boolean; trivial: boolean; ehRef: boolean;
  /**
   * O que o g++ diz da variável de classe que ninguém lê, pela forma como ela
   * começou: copiada de outro objeto é "set but not used"; construída por um
   * construtor do programa não ganha aviso nenhum, porque a chamada conta como uso.
   */
  inicio?: 'set' | 'nenhum';
  /** O `new` de onde veio o valor de agora, que o g++ compara com o `delete` (-Wmismatched-new-delete). */
  alocadoCom?: { arr: boolean; p: Pedaco };
}

interface Escopo { vars: Map<string, Local>; pai: Escopo | null; ordem: Local[] }

export type Cat = 'l' | 'pr' | 'x';

/** Os nomes da biblioteca que viram função nativa, com o caminho de dentro do `std`. */
export const FUNCOES_STD = new Set([
  'to_string', 'stoi', 'stod', 'stol', 'sort', 'swap', 'max', 'min', 'move', 'make_unique', 'make_shared', 'make_pair', 'getline',
  'accumulate', 'find', 'count', 'reverse', 'max_element', 'min_element', 'abs', 'sqrt', 'pow', 'rand', 'srand', 'exit',
  'setw', 'setprecision', 'binary_search', 'lower_bound', 'fill', 'iota', 'distance', 'begin', 'end', 'size',
  'chrono::steady_clock::now', 'chrono::high_resolution_clock::now', 'chrono::system_clock::now', 'chrono::duration_cast', 'floor', 'ceil', 'round',
  'time', 'tolower', 'toupper', 'isdigit', 'isalpha', 'isspace', 'fabs',
]);

/** Os objetos e manipuladores da biblioteca. */
export const OBJETOS_STD = new Set(['cout', 'cerr', 'cin', 'endl', 'fixed', 'left', 'right', 'boolalpha', 'ws', 'flush', 'npos']);

let proximoId = 1;

export abstract class AnalisadorBase {
  diags: Diagnostico[] = [];
  /** Avisos que o g++ só escreve depois de compilar tudo, como o do retorno que falta. */
  tardios: Diagnostico[] = [];
  erros = 0;
  classes = new Map<string, ClasseInfo>();
  modelosDeClasse = new Map<string, { decl: ClasseDecl; instancias: Map<string, ClasseInfo> }>();
  apelidos = new Map<string, TipoCpp>();
  funcoes = new Map<string, FuncInfo[]>();
  globais: GlobalInfo[] = [];
  globaisPorNome = new Map<string, GlobalInfo>();
  todasFuncoes: FuncInfo[] = [];
  lambdas = new Map<number, FuncInfo>();
  usaStd = false;
  usados = new Set<string>();
  usaLibstdcxx = false;
  temNew = false;
  /** As funções referenciadas e não definidas aqui: o ligador procura em outra unidade. */
  externos: { f: FuncInfo; p: Pedaco; funcao: FuncInfo | null }[] = [];
  /** A pilha de análise: a função de agora, o escopo de agora e a substituição de modelo. */
  f: FuncInfo | null = null;
  esc: Escopo | null = null;
  subst: Map<string, TipoCpp> | null = null;
  classeAtual: ClasseInfo | null = null;
  /** Avisos de variável sem uso de cada escopo, guardados até o fim da função. */
  pendentes: Diagnostico[] = [];

  /** Onde cada cabeçalho da biblioteca entrou: o "In file included from" das notas cita essa linha. */
  incluidoEm = new Map<string, { arq: string; lin: number }>();
  constructor(public arq: string, public bibliotecas: Set<string>, public pasta: Record<string, string>) {
    // todo cabeçalho do C++ acaba trazendo o <new>, que redeclara o `operator new` com `std::size_t`
    this.temNew = [...bibliotecas].some(b => !b.endsWith('.h') && !/^c(stdio|stdlib|math|string|limits|stddef|stdint|ctype|time|assert)$/.test(b));
    // o `#include <iostream>` sozinho já liga: ele inicia os fluxos padrão
    this.usaLibstdcxx = [...bibliotecas].some(b => b === 'iostream' || b === 'fstream' || b === 'sstream');
  }

  // ---------- diagnósticos ----------

  contexto(f: FuncInfo | null = this.f): string {
    if (!f) return '';
    if (f.instancia) return `In instantiation of ‘${f.instancia.sig} [with ${[...(f.args ?? [])].map(([k, v]) => `${k} = ${nomeDoTipo(v)}`).join('; ')}]’`;
    if (f.especial === 'ctor') return `In constructor ‘${this.assinatura(f)}’`;
    if (f.especial === 'dtor') return `In destructor ‘${this.assinatura(f)}’`;
    if (f.classe && !f.amiga) return `${f.estatica ? 'In static member function' : 'In member function'} ‘${this.assinatura(f, true)}’`;
    if (f.nome.startsWith('<lambda')) return `In lambda function`;
    return `In function ‘${this.assinatura(f, true)}’`;
  }

  /** A assinatura como o g++ a escreve: ‘int maior(int, int)’, ‘void Unidade::mostrar() const’. */
  assinatura(f: FuncInfo, comRetorno = false): string {
    const nome = (f.classe && !f.amiga ? f.classe.def.nomeCompleto + '::' : '') + f.nome;
    const ps = f.params.map(p => nomeDoTipo(p.tipo)).join(', ');
    let s = `${nome}(${ps})${f.metodoConst ? ' const' : ''}`;
    if (comRetorno && !f.especial) s = `${nomeDoTipo(f.ret)} ${s}`;
    if (f.args?.size) s += ` [with ${[...f.args].map(([k, v]) => `${k} = ${nomeDoTipo(v)}`).join('; ')}]`;
    return s;
  }

  diag(p: Pedaco, tipo: Diagnostico['tipo'], msg: string, extra: Partial<Diagnostico> = {}): Diagnostico {
    const d: Diagnostico = { arq: p.arq, lin: p.lin, col: p.col, larg: Math.max(1, p.larg), tipo, msg, contexto: this.contexto(), ...this.requerida(), ...extra };
    if (tipo === 'error') this.erros++;
    this.diags.push(d);
    return d;
  }

  /** Dentro de uma instância de modelo, o g++ diz de onde ela foi pedida logo depois do cabeçalho. */
  requerida(f: FuncInfo | null = this.f): Partial<Diagnostico> {
    const r = f?.instancia?.requerida;
    return r ? { depoisDoContexto: `${r.arq}:${r.lin}:${r.col}:   required from here\n` } : {};
  }

  erro(p: Pedaco, msg: string, extra: Partial<Diagnostico> = {}): never {
    this.diag(p, 'error', msg, extra);
    throw new ErroSemantico();
  }

  aviso(p: Pedaco, msg: string, extra: Partial<Diagnostico> = {}): void { this.diag(p, 'warning', msg, extra); }

  nota(p: Pedaco, msg: string, extra: Partial<Diagnostico> = {}): void {
    this.diags.push({ arq: p.arq, lin: p.lin, col: p.col, larg: Math.max(1, p.larg), tipo: 'note', msg, contexto: this.contexto(), ...this.requerida(), ...extra });
  }

  /**
   * Onde o g++ põe o acento de uma expressão: o `(` de uma chamada, o `]` de
   * um índice da biblioteca (que é chamada de `operator[]`), o operador de uma
   * conta; nos outros casos, o começo.
   */
  ponto(e: Expr): Pedaco {
    if (e.k === 'call') return e.abre;
    if (e.k === 'idx' && this.ehIndiceDaBiblioteca(e)) return e.fim;
    if ((e.k === 'bin' || e.k === 'atrib') && (e as { opP?: Pedaco }).opP) return (e as { opP: Pedaco }).opP;
    return e.ini;
  }

  /** `v[0]` num vector, numa string ou num map: uma chamada que o g++ localiza mal. */
  ehIndiceDaBiblioteca(e: Expr): boolean {
    const t = (e as { a?: { tipo?: TipoCpp } }).a?.tipo;
    return e.k === 'idx' && !!t && tirarRef(t).k === 'std';
  }

  /** A faixa de pedaços de uma expressão, do começo ao fim, como o g++ sublinha. */
  faixa(e: Expr): Pedaco {
    if (this.ehIndiceDaBiblioteca(e)) return { ...e.fim, larg: 1 };
    const ini = e.ini, fim = e.fim;
    if (ini.lin !== fim.lin) return ini;
    return { ...ini, larg: fim.col + fim.larg - ini.col };
  }

  // ---------- tipos ----------

  resolverTipo(ts: TipoSint): TipoCpp {
    let t = this.resolverBase(ts);
    if (ts.constante) t = { ...t, constante: true };
    for (const m of ts.mods) {
      if (m === '*') t = ptr(t);
      else if (m === '*const') t = { ...ptr(t), constante: true };
      else if (m === '&') t = ref(t);
      else t = ref(t, true);
    }
    this.marcarBiblioteca(t);
    return t;
  }

  /**
   * O g++ do Ubuntu liga com `--as-needed`: a libstdc++ (e o bloco de 72 KiB
   * que ela pede ao começar) só entra no programa que usa alguma coisa dela.
   * O `pair` e os algoritmos vivem todos no cabeçalho, e não contam.
   */
  marcarBiblioteca(t: TipoCpp): void {
    const u = tirarRef(t);
    const alvo = u.k === 'ptr' ? u.alvo : u.k === 'array' ? u.elem : u;
    if (alvo.k === 'std' && !['pair', 'iterador', 'initializer_list'].includes(alvo.nome) && alvo.sub !== 'manip') this.usaLibstdcxx = true;
    else if (alvo.k === 'std' && alvo.nome === 'pair') alvo.args.forEach(a => this.marcarBiblioteca(a));
  }

  resolverBase(ts: TipoSint): TipoCpp {
    const b = ts.base;
    if (b.k === 'auto') return AUTO;
    if (b.k === 'prim') return primitivo(b.palavras, ts.p);
    return this.resolverNomeDeTipo(b.partes, ts.p);
  }

  resolverNomeDeTipo(partes: ParteDoNome[], p: Pedaco): TipoCpp {
    let nomes = partes.map(x => x.nome);
    if (nomes.length === 1 && this.subst?.has(nomes[0])) return this.subst.get(nomes[0])!;
    const doStd = nomes[0] === 'std';
    if (doStd) nomes = nomes.slice(1);
    const caminho = nomes.join('::');
    if (!doStd && nomes.length === 1) {
      const c = this.classes.get(nomes[0]);
      if (c) return { k: 'classe', def: c.def };
      const a = this.apelidos.get(nomes[0]);
      if (a) return a;
      const m = this.modelosDeClasse.get(nomes[0]);
      if (m) {
        const args = partes[partes.length - 1].args;
        if (!args) this.erro(p, `missing template arguments before ‘${nomes[0]}’`);
        return { k: 'classe', def: this.instanciarClasse(nomes[0], args.map(a => this.argDeTipo(a, p)), p).def };
      }
    }
    // o `size_t` também mora fora do std: os cabeçalhos do C o declaram no nível de fora
    if (!doStd && caminho === 'size_t') return SIZE_T;
    if (doStd || this.usaStd) {
      const t = this.tipoStd(caminho, partes.slice(doStd ? 1 : 0), p);
      if (t) return t;
    }
    if (doStd) this.erro(partes[1]?.p ?? p, `‘${caminho}’ is not a member of ‘std’`);
    this.erro(p, `‘${caminho}’ was not declared in this scope`);
  }

  argDeTipo(a: ArgDoModelo, p: Pedaco): TipoCpp {
    if ('tipo' in a) return this.resolverTipo(a.tipo);
    // `Pilha<Unidade>` chega aqui como expressão quando o leitor não sabia que era tipo
    if (a.expr.k === 'nome') return this.resolverNomeDeTipo(a.expr.partes, a.expr.ini);
    throw new ForaDoSimulador(`Argumento de modelo que não é tipo não faz parte do simulador (perto da linha ${p.lin}).`);
  }

  tipoStd(caminho: string, partes: ParteDoNome[], p: Pedaco): TipoCpp | null {
    const args = () => (partes[0]?.args ?? []).map(a => this.argDeTipo(a, p));
    const sub = (nome: NomeStd, n: number): TipoCpp => {
      const as = args();
      if (as.length !== n) throw new ForaDoSimulador(`O simulador conhece ${caminho} com ${n} argumento${n > 1 ? 's' : ''} de modelo.`);
      return { k: 'std', nome, args: as };
    };
    switch (caminho) {
      case 'string': this.usados.add('string'); return STRING;
      case 'size_t': return SIZE_T;
      case 'vector': return sub('vector', 1);
      case 'set': return sub('set', 1);
      case 'map': return sub('map', 2);
      case 'pair': return sub('pair', 2);
      case 'unique_ptr': return sub('unique_ptr', 1);
      case 'shared_ptr': return sub('shared_ptr', 1);
      case 'initializer_list': return sub('initializer_list', 1);
      case 'ostream': return { k: 'std', nome: 'ostream', args: [] };
      case 'istream': return { k: 'std', nome: 'istream', args: [] };
      case 'ifstream': this.usados.add('fstream'); return { k: 'std', nome: 'istream', args: [], sub: 'ifstream' };
      case 'int64_t': return { k: 'int', nome: 'long', apelido: 'int64_t' };
      case 'int32_t': return { k: 'int', nome: 'int', apelido: 'int32_t' };
      case 'uint64_t': return { k: 'int', nome: 'unsigned long', apelido: 'uint64_t' };
      case 'uint32_t': return { k: 'int', nome: 'unsigned int', apelido: 'uint32_t' };
      case 'uint8_t': return { k: 'int', nome: 'unsigned char', apelido: 'uint8_t' };
      case 'exception': case 'runtime_error': case 'out_of_range': case 'invalid_argument': case 'logic_error':
        return { k: 'std', nome: 'excecao', args: [], sub: caminho };
      case 'chrono::steady_clock::time_point': case 'chrono::high_resolution_clock::time_point': case 'chrono::system_clock::time_point':
        return { k: 'std', nome: 'time_point', args: [] };
      case 'chrono::nanoseconds': return duracao('ns');
      case 'chrono::microseconds': return duracao('us');
      case 'chrono::milliseconds': return duracao('ms');
      case 'chrono::seconds': return duracao('s');
      case 'chrono::duration': {
        const as = args();
        if (as.length === 1 && as[0].k === 'double') return duracao('s', true);
        if (as.length === 2 && as[0].k === 'double' && partes[0].args?.[1] && 'tipo' in partes[0].args[1]) {
          const r = partes[0].args[1].tipo.base;
          const nome = r.k === 'nome' ? r.partes.map(x => x.nome).join('::') : '';
          if (/milli$/.test(nome)) return duracao('ms', true);
          if (/micro$/.test(nome)) return duracao('us', true);
        }
        throw new ForaDoSimulador('O simulador conhece chrono::duration<double>, chrono::duration<double, std::milli> e chrono::duration<double, std::micro>.');
      }
    }
    const m = /^(vector|set|map|string)::(iterator|const_iterator|size_type)$/.exec(caminho);
    if (m) {
      const cont = m[1] === 'string' ? STRING : this.tipoStd(m[1], partes, p)!;
      if (m[2] === 'size_type') return SIZE_T;
      return { k: 'std', nome: 'iterador', args: [cont], sub: m[2] };
    }
    return null;
  }

  // ---------- registro ----------

  registrar(itens: Item[]): void {
    for (const it of itens) {
      try {
        this.registrarItem(it);
      } catch (e) {
        if (!(e instanceof ErroSemantico)) throw e;
      }
    }
  }

  registrarItem(it: Item): void {
    if (it.k === 'using') {
      if (it.namespace === 'std') this.usaStd = true;
      if (it.apelido) this.apelidos.set(it.apelido.nome, this.resolverTipo(it.apelido.tipo));
      return;
    }
    if (it.k === 'classe') {
      if (it.modelo) {
        this.modelosDeClasse.set(it.nome, { decl: it, instancias: new Map() });
        return;
      }
      if (!it.membros) {
        if (!this.classes.has(it.nome)) this.classes.set(it.nome, this.novaClasse(it));
        return;
      }
      const c = this.classes.get(it.nome) ?? this.novaClasse(it);
      c.decl = it;
      this.classes.set(it.nome, c);
      this.montarClasse(c);
      return;
    }
    if (it.k === 'global') {
      if (it.dono) {
        // `int Unidade::criadas = 0;`: a definição do campo estático
        const c = this.classes.get(it.dono[0].nome);
        const campo = c?.campos.find(x => x.nome === it.vars[0].nome && x.estatico);
        if (!c || !campo) this.erro(it.vars[0].p, `‘${it.vars[0].nome}’ is not a member of ‘${it.dono[0].nome}’`);
        campo.global!.v = it.vars[0];
        return;
      }
      for (const v of it.vars) this.declararGlobal(v);
      return;
    }
    this.registrarFuncao(it);
  }

  novaClasse(decl: ClasseDecl, nomeCompleto = decl.nome): ClasseInfo {
    const def: DefClasse = { nome: decl.nome, struct: decl.struct, campos: [], tam: 0, alin: 1, completa: false, nomeCompleto };
    const c: ClasseInfo = { def, decl, campos: [], metodos: new Map(), ctores: [], amigas: [], trivial: true, dtorTrivial: true };
    def.info = c;
    return c;
  }

  montarClasse(c: ClasseInfo): void {
    const antes = this.classeAtual;
    this.classeAtual = c;
    try {
      for (const m of c.decl.membros ?? []) {
        try {
          if (m.k === 'campo') {
            const tipo = this.resolverTipo(m.v.tipo);
            const campo: CampoInfo = { nome: m.v.nome, tipo, p: m.v.p, acesso: m.acesso, estatico: m.estatico, indice: c.campos.length, init: m.v.init, initArgs: m.v.args, initForma: m.v.forma };
            if (tipo.k === 'classe' && tipo.def === c.def) this.erro(m.v.p, `field ‘${m.v.nome}’ has incomplete type ‘${c.def.nomeCompleto}’`);
            if (m.estatico) {
              const g: GlobalInfo = { nome: `${c.def.nomeCompleto}::${m.v.nome}`, tipo, v: m.v, arq: this.arq, slot: this.globais.length, dono: c };
              this.globais.push(g);
              campo.global = g;
            }
            c.campos.push(campo);
            c.def.campos.push({ nome: campo.nome, tipo, desloc: 0, estatico: m.estatico, acesso: m.acesso });
            if (!m.estatico && !triv(tipo)) c.trivial = false;
            if (!m.estatico && !trivDtor(tipo)) c.dtorTrivial = false;
          } else {
            const f = this.novaFuncao(m.f, c, m.acesso);
            if (m.f.amiga) { f.amiga = true; f.classe = undefined; c.amigas.push(f); this.adicionarFuncaoLivre(f); continue; }
            this.adicionarMetodo(c, f);
          }
        } catch (e) {
          if (!(e instanceof ErroSemantico)) throw e;
        }
      }
      fecharClasse(c.def);
      this.membrosImplicitos(c);
    } finally {
      this.classeAtual = antes;
    }
  }

  adicionarMetodo(c: ClasseInfo, f: FuncInfo): void {
    if (f.especial === 'ctor') {
      const ehCopia = f.params.length === 1 && f.params[0].tipo.k === 'ref' && !f.params[0].tipo.rv && tirarRef(f.params[0].tipo).k === 'classe' && (tirarRef(f.params[0].tipo) as { def: DefClasse }).def === c.def;
      const ehMov = f.params.length === 1 && f.params[0].tipo.k === 'ref' && !!f.params[0].tipo.rv && tirarRef(f.params[0].tipo).k === 'classe';
      if (ehCopia) c.copia = f;
      if (ehMov) c.movimento = f;
      c.ctores.push(f);
      c.trivial = false;
      return;
    }
    if (f.especial === 'dtor') { c.dtor = f; c.trivial = false; c.dtorTrivial = false; return; }
    if (f.nome === 'operator=') {
      const pt = f.params[0]?.tipo;
      if (pt?.k === 'ref' && pt.rv) c.atribMov = f; else c.atribCopia = f;
    }
    const l = c.metodos.get(f.nome) ?? [];
    l.push(f);
    c.metodos.set(f.nome, l);
  }

  /**
   * O que o compilador escreve sozinho: o construtor sem argumentos se
   * ninguém escreveu construtor nenhum, a cópia e o movimento se ninguém os
   * proibiu, e o destrutor. O movimento implícito some quando a classe
   * declara destrutor ou cópia — e aí o `std::move` copia, calado.
   */
  membrosImplicitos(c: ClasseInfo): void {
    const decl = c.decl;
    const pClasse = decl.p;
    const mk = (nome: string, impl: FuncInfo['implicita'], params: TipoCpp[], ret: TipoCpp = VOID): FuncInfo => ({
      id: proximoId++, nome, classe: c, decl: { k: 'funcao', nome, ret: null, params: [], metodoConst: false, p: pClasse, arq: decl.arq, fechaParams: pClasse },
      ret, params: params.map((t, i) => ({ nome: null, tipo: t, p: pClasse, slot: i })), metodoConst: false, implicita: impl, acesso: 'public',
      nLocais: params.length, arq: decl.arq, analisada: true,
    });
    const tc: TipoCpp = { k: 'classe', def: c.def };
    const declarouCopia = !!c.copia || !!c.atribCopia;
    const declarouMov = !!c.movimento || !!c.atribMov;
    if (!c.ctores.length) {
      const f = mk(c.def.nome, 'padrao', []);
      f.especial = 'ctor';
      c.ctores.push(f);
    }
    if (!c.copia) {
      const f = mk(c.def.nome, 'copia', [ref({ ...tc, constante: true })]);
      f.especial = 'ctor';
      if (declarouMov) f.igual = 'delete';
      c.copia = f;
      c.ctores.push(f);
    }
    if (!c.movimento && !declarouCopia && !c.dtor) {
      const f = mk(c.def.nome, 'movimento', [ref(tc, true)]);
      f.especial = 'ctor';
      c.movimento = f;
      c.ctores.push(f);
    }
    if (!c.atribCopia) {
      const f = mk('operator=', 'atrib-copia', [ref({ ...tc, constante: true })], ref(tc));
      if (declarouMov) f.igual = 'delete';
      c.atribCopia = f;
      const l = c.metodos.get('operator=') ?? [];
      l.push(f);
      c.metodos.set('operator=', l);
    }
    if (!c.atribMov && !declarouCopia && !c.dtor) {
      const f = mk('operator=', 'atrib-mov', [ref(tc, true)], ref(tc));
      c.atribMov = f;
      const l = c.metodos.get('operator=') ?? [];
      l.push(f);
      c.metodos.set('operator=', l);
    }
    if (!c.dtor) {
      const f = mk(`~${c.def.nome}`, 'dtor', []);
      f.especial = 'dtor';
      c.dtor = f;
    }
  }

  novaFuncao(d: FuncaoDecl, c: ClasseInfo | undefined, acesso: Acesso = 'public'): FuncInfo {
    const f: FuncInfo = {
      id: proximoId++, nome: d.nome, classe: c, decl: d, ret: VOID, params: [], metodoConst: d.metodoConst, especial: d.especial,
      estatica: d.estatica, igual: d.igual, acesso, nLocais: 0, arq: d.arq, explicita: d.explicita, analisada: false,
    };
    if (d.modelo) {
      f.modelo = { decl: d, instancias: new Map() };
      return f;
    }
    f.ret = d.especial ? VOID : this.resolverTipo(d.ret!);
    f.params = d.params.map((p, i) => ({ nome: p.nome, tipo: decairParam(this.resolverTipo(p.tipo)), padrao: p.padrao, p: p.p, slot: i }));
    f.nLocais = f.params.length;
    if (d.corpo) f.def = d;
    return f;
  }

  adicionarFuncaoLivre(f: FuncInfo): void {
    const l = this.funcoes.get(f.nome) ?? [];
    const igual = l.find(g => !g.modelo && !f.modelo && g.params.length === f.params.length && g.params.every((p, i) => mesmoTipo(p.tipo, f.params[i].tipo)));
    if (igual) {
      if (f.decl.corpo && igual.def) {
        this.diag(f.decl.p, 'error', `redefinition of ‘${this.assinatura(f, true)}’`);
        this.nota(igual.def.p, `‘${this.assinatura(igual, true)}’ previously defined here`);
        return;
      }
      if (f.decl.corpo) { igual.def = f.decl; igual.decl = f.decl; }
      return;
    }
    l.push(f);
    this.funcoes.set(f.nome, l);
    this.todasFuncoes.push(f);
  }

  registrarFuncao(d: FuncaoDecl): void {
    if (d.dono) {
      // `void Unidade::mostrar() const { ... }`
      const nomeClasse = d.dono[d.dono.length - 1].nome;
      const c = this.classes.get(nomeClasse);
      if (!c) {
        if (this.modelosDeClasse.has(nomeClasse)) throw new ForaDoSimulador('Definir fora da classe um método de classe com modelo não faz parte do simulador: escreva o corpo dentro da classe.');
        this.erro(d.dono[0].p, `‘${nomeClasse}’ has not been declared`);
      }
      const antes = this.classeAtual;
      this.classeAtual = c;
      try {
        const g = this.novaFuncao(d, c);
        const lista = d.especial === 'ctor' ? c.ctores : d.especial === 'dtor' ? (c.dtor ? [c.dtor] : []) : c.metodos.get(d.nome) ?? [];
        const decl = lista.find(x => !x.implicita && x.params.length === g.params.length && x.params.every((p, i) => mesmoTipo(p.tipo, g.params[i].tipo)) && x.metodoConst === g.metodoConst);
        if (!decl) {
          const cands = lista.filter(x => !x.implicita);
          this.diag(d.p, 'error', `no declaration matches ‘${this.assinatura(g, true)}’`);
          if (cands.length) {
            this.nota(cands[0].decl.p, `candidate${cands.length > 1 ? 's are' : ' is'}: ‘${this.assinatura(cands[0], true)}’`);
          } else this.nota(c.decl.p, `no functions named ‘${this.assinatura(g, true)}’`);
          this.nota(c.decl.p, `‘${c.def.nomeCompleto}’ defined here`);
          return;
        }
        if (decl.def) {
          this.diag(d.p, 'error', `redefinition of ‘${this.assinatura(decl, true)}’`);
          this.nota(decl.def.p, `‘${this.assinatura(decl, true)}’ previously defined here`);
          return;
        }
        decl.def = d;
        // os nomes dos parâmetros são os da definição
        decl.params = g.params.map((p, i) => ({ ...p, padrao: decl.params[i]?.padrao ?? p.padrao }));
      } finally {
        this.classeAtual = antes;
      }
      return;
    }
    const f = this.novaFuncao(d, undefined);
    this.adicionarFuncaoLivre(f);
  }

  declararGlobal(v: VarDecl): void {
    const tipo = this.resolverTipo(v.tipo);
    const g: GlobalInfo = { nome: v.nome, tipo, v, arq: this.arq, slot: this.globais.length };
    this.globais.push(g);
    this.globaisPorNome.set(v.nome, g);
  }

  // ---------- modelos ----------

  chaveDeArgs(args: TipoCpp[]): string { return args.map(a => nomeDoTipo(a) + (a.constante ? '#c' : '')).join(','); }

  instanciarClasse(nome: string, args: TipoCpp[], p: Pedaco): ClasseInfo {
    const m = this.modelosDeClasse.get(nome)!;
    const params = m.decl.modelo!;
    if (args.length !== params.length) this.erro(p, `wrong number of template arguments (${args.length}, should be ${params.length})`);
    const k = this.chaveDeArgs(args);
    const ja = m.instancias.get(k);
    if (ja) return ja;
    const nomeCompleto = `${nome}<${args.map(nomeDoTipo).join(', ')}${nomeDoTipo(args[args.length - 1]).endsWith('>') ? ' ' : ''}>`;
    const decl = clonar(m.decl);
    const c = this.novaClasse(decl, nomeCompleto);
    c.def.argsDoModelo = args;
    m.instancias.set(k, c);
    this.classes.set(`\u0000${nomeCompleto}`, c);
    const antes = this.subst;
    this.subst = new Map(params.map((prm, i) => [prm.nome, args[i]]));
    // dentro do modelo, o nome dele sozinho é a própria instância
    const antesNome = this.classes.get(nome);
    this.classes.set(nome, c);
    try {
      this.montarClasse(c);
      const sigs = this.assinaturasDoModelo(decl, nome);
      for (const f of [...c.ctores, ...[...c.metodos.values()].flat(), ...(c.dtor ? [c.dtor] : [])]) {
        f.args = new Map(this.subst);
        if (!f.implicita) f.instancia = { sig: sigs.get(f.decl) ?? this.assinatura(f, true), requerida: p };
      }
      c.substDoModelo = new Map(this.subst);
    } finally {
      if (antesNome) this.classes.set(nome, antesNome); else this.classes.delete(nome);
      this.subst = antes;
    }
    return c;
  }

  /** As instâncias pedidas, analisadas no fim da unidade, como o g++ faz. */
  fila: { f: FuncInfo; subst: Map<string, TipoCpp> }[] = [];

  /** As assinaturas dos métodos na forma do modelo: ‘T Pilha<T>::topo() const’. */
  assinaturasDoModelo(decl: ClasseDecl, nome: string): Map<FuncaoDecl, string> {
    const r = new Map<FuncaoDecl, string>();
    const antes = this.subst;
    const params = decl.modelo!.map(x => x.nome);
    this.subst = new Map(params.map(n => [n, { k: 'tparam', nome: n } as TipoCpp]));
    const nomeModelo = `${nome}<${params.join(', ')}>`;
    try {
      for (const m of decl.membros ?? []) {
        if (m.k !== 'metodo') continue;
        const d = m.f;
        try {
          const ps = d.params.map(x => nomeDoTipo(this.resolverTipo(x.tipo))).join(', ');
          const ret = d.especial ? '' : nomeDoTipo(this.resolverTipo(d.ret!)) + ' ';
          r.set(d, `${ret}${nomeModelo}::${d.nome}(${ps})${d.metodoConst ? ' const' : ''}`);
        } catch { /* a assinatura sai da instância */ }
      }
    } finally {
      this.subst = antes;
    }
    return r;
  }

  /** Usar um método de instância de modelo é o que manda o g++ instanciá-lo. */
  usar(f: FuncInfo, p: Pedaco): void {
    if (!f.instancia || f.analisada || f.naFila || !f.def) return;
    f.naFila = true;
    f.instancia.requerida = f.instancia.requerida === undefined ? p : p;
    this.fila.push({ f, subst: f.args ?? new Map() });
  }

  /** A instância de um modelo de função para os argumentos deduzidos. */
  instanciarFuncao(f: FuncInfo, args: Map<string, TipoCpp>, p: Pedaco): FuncInfo {
    const m = f.modelo!;
    const k = this.chaveDeArgs([...args.values()]);
    const ja = m.instancias.get(k);
    if (ja) return ja;
    const decl = clonar(m.decl);
    const antes = this.subst;
    this.subst = args;
    try {
      const g = this.novaFuncao({ ...decl, modelo: undefined }, f.classe, f.acesso);
      g.args = args;
      g.instancia = { sig: this.assinaturaDeModeloDeFuncao(m.decl), requerida: p };
      m.instancias.set(k, g);
      this.todasFuncoes.push(g);
      this.usar(g, p);
      return g;
    } finally {
      this.subst = antes;
    }
  }

  // ---------- análise dos corpos ----------

  /** A linha do #include de um cabeçalho da biblioteca, como o g++ a cita. */
  deOnde(h: string): string { const i = this.incluidoEm.get(h); return i ? `${i.arq}:${i.lin}` : `${this.arq}:1`; }

  analisarTudo(u: UnidadeCpp): void {
    // na ordem em que o g++ os encontra: os métodos de dentro da classe no fim dela
    for (const it of u.itens) {
      try {
        if (it.k === 'classe' && it.membros && !it.modelo) {
          const c = this.classes.get(it.nome)!;
          for (const m of it.membros) if (m.k === 'metodo' && m.f.corpo) {
            const f = this.acharDecl(c, m.f);
            if (f) this.analisarCorpo(f);
          }
        } else if (it.k === 'funcao' && it.corpo && !it.modelo) {
          const f = this.acharDefinida(it);
          if (f) this.analisarCorpo(f);
        } else if (it.k === 'global') {
          for (const v of it.vars) this.analisarGlobal(v, it.dono);
        }
      } catch (e) {
        if (!(e instanceof ErroSemantico)) throw e;
      }
    }
    this.analisarFila();
  }

  /** As instâncias, no fim da unidade e na ordem em que foram pedidas. */
  analisarFila(): void {
    while (this.fila.length) {
      const { f, subst } = this.fila.shift()!;
      const antes = this.subst;
      this.subst = subst;
      try { this.analisarCorpo(f); } catch (e) { if (!(e instanceof ErroSemantico)) throw e; } finally { this.subst = antes; }
    }
  }

  assinaturaDeModeloDeFuncao(d: FuncaoDecl): string {
    const antes = this.subst;
    this.subst = new Map(d.modelo!.map(x => [x.nome, { k: 'tparam', nome: x.nome } as TipoCpp]));
    try {
      const ps = d.params.map(x => nomeDoTipo(this.resolverTipo(x.tipo))).join(', ');
      return `${nomeDoTipo(this.resolverTipo(d.ret!))} ${d.nome}(${ps})`;
    } finally {
      this.subst = antes;
    }
  }

  acharDecl(c: ClasseInfo, d: FuncaoDecl): FuncInfo | undefined {
    if (d.especial === 'ctor') return c.ctores.find(f => f.decl === d);
    if (d.especial === 'dtor') return c.dtor?.decl === d ? c.dtor : undefined;
    if (d.amiga) return c.amigas.find(f => f.decl === d);
    return c.metodos.get(d.nome)?.find(f => f.decl === d);
  }

  acharDefinida(d: FuncaoDecl): FuncInfo | undefined {
    if (d.dono) {
      const c = this.classes.get(d.dono[d.dono.length - 1].nome);
      if (!c) return undefined;
      return [...c.ctores, ...(c.dtor ? [c.dtor] : []), ...[...c.metodos.values()].flat()].find(f => f.def === d);
    }
    return (this.funcoes.get(d.nome) ?? []).find(f => f.def === d);
  }

  analisarGlobal(v: VarDecl, dono?: ParteDoNome[]): void {
    const g = dono ? this.globais.find(x => x.v === v) : this.globaisPorNome.get(v.nome);
    if (!g) return;
    const antesF = this.f;
    this.f = null;
    try {
      this.iniciarVariavel(v, g.tipo, v.p, true);
      if (g.tipo.k === 'auto') g.tipo = (v as unknown as { tipoFinal: TipoCpp }).tipoFinal;
    } finally {
      this.f = antesF;
    }
  }

  analisarCorpo(f: FuncInfo): void {
    if (f.analisada || !f.def?.corpo) return;
    f.analisada = true;
    const antes = { f: this.f, esc: this.esc, classe: this.classeAtual, pend: this.pendentes };
    const errosAntes = this.contarErros();
    this.f = f;
    this.classeAtual = f.classe ?? null;
    this.pendentes = [];
    try {
      const esc: Escopo = { vars: new Map(), pai: null, ordem: [] };
      this.esc = esc;
      for (const p of f.params) {
        if (!p.nome) continue;
        esc.vars.set(p.nome, { nome: p.nome, tipo: p.tipo, p: p.p, slot: p.slot, usado: false, setado: false, param: true, trivial: triv(p.tipo), ehRef: p.tipo.k === 'ref' });
      }
      if (f.especial === 'ctor') this.listaDeInicializacao(f);
      this.blocoDeFuncao(f.def.corpo, f);
      if (!f.especial && f.ret.k !== 'void' && f.nome !== 'main' && this.podeCairNoFim(f.def.corpo)) {
        const fecha = f.def.corpo.fecha;
        this.tardios.push({ arq: fecha.arq, lin: fecha.lin, col: fecha.col, larg: 1, tipo: 'warning', msg: 'control reaches end of non-void function [-Wreturn-type]', contexto: this.contexto(f), ...this.requerida(f) });
      }
    } catch (e) {
      if (!(e instanceof ErroSemantico)) throw e;
    } finally {
      const comErro = this.contarErros() > errosAntes;
      this.diags.push(...this.pendentes.filter(d => !(comErro && (d as { soSemErro?: boolean }).soSemErro)));
      this.f = antes.f;
      this.esc = antes.esc;
      this.classeAtual = antes.classe;
      this.pendentes = antes.pend;
    }
  }

  /** O `if` sem `else` e o laço podem cair no fim; o `return` e o `throw` em todo caminho, não. */
  podeCairNoFim(s: Stmt): boolean {
    switch (s.k) {
      case 'return': return false;
      case 'expr': return !(s.e.k === 'throw' || (s.e.k === 'call' && s.e.f.k === 'nome' && /^(exit|abort)$/.test(s.e.f.partes[s.e.f.partes.length - 1].nome)));
      case 'bloco': return s.corpo.length === 0 || s.corpo.every(x => this.podeCairNoFim(x));
      case 'if': return !s.senao || this.podeCairNoFim(s.entao) || this.podeCairNoFim(s.senao);
      case 'while': return !(s.c.k === 'bool' && s.c.v) && !(s.c.k === 'int' && s.c.v !== 0) || temBreak(s.corpo);
      case 'for': return !!s.c || temBreak(s.corpo);
      case 'do': return this.podeCairNoFim(s.corpo);
      case 'try': return this.podeCairNoFim(s.corpo) || s.capturas.some(c => this.podeCairNoFim(c.corpo));
      case 'switch': return true;
      default: return true;
    }
  }

  // ---------- escopos ----------

  abrir(): void { this.esc = { vars: new Map(), pai: this.esc, ordem: [] }; }

  /** No fim do escopo, o g++ avisa da variável sem uso, na ordem em que foram declaradas. */
  fechar(): void {
    const e = this.esc!;
    for (const l of e.ordem) this.avisarSemUso(l);
    this.esc = e.pai;
  }

  avisarSemUso(l: Local): void {
    if (l.param || !l.trivial || l.nome.startsWith('\u0000')) return;
    if (l.usado) return;
    if (l.setado || l.inicio === 'set') {
      // o g++ só avisa "set but not used" de função que compilou sem erro
      this.pendentes.push({ ...this.mkAviso(l.p, `variable ‘${l.nome}’ set but not used [-Wunused-but-set-variable]`), soSemErro: true } as Diagnostico);
    } else if (l.inicio !== 'nenhum') this.pendentes.push(this.mkAviso(l.p, `unused variable ‘${l.nome}’ [-Wunused-variable]`));
  }

  contarErros(): number { let n = 0; for (const d of this.diags) if (d.tipo === 'error') n++; return n; }

  mkAviso(p: Pedaco, msg: string): Diagnostico {
    return { arq: p.arq, lin: p.lin, col: p.col, larg: Math.max(1, p.larg), tipo: 'warning', msg, contexto: this.contexto() };
  }

  declararLocal(nome: string, tipo: TipoCpp, p: Pedaco, decl?: VarDecl): Local {
    const f = this.f!;
    const anterior = this.esc!.vars.get(nome);
    if (anterior && !nome.startsWith('\u0000')) {
      this.diag(p, 'error', `redeclaration of ‘${nomeDoTipo(tipo)} ${nome}’`);
      this.nota(anterior.p, `‘${nomeDoTipo(anterior.tipo)} ${nome}’ previously declared here`);
    }
    const l: Local = { nome, tipo, p, slot: f.nLocais++, usado: false, setado: false, trivial: tipo.k === 'ref' || trivDtor(tipo), ehRef: tipo.k === 'ref' };
    this.esc!.vars.set(nome, l);
    this.esc!.ordem.push(l);
    if (decl) (decl as VarDecl & { slot?: number }).slot = l.slot;
    return l;
  }

  acharLocal(nome: string): Local | undefined {
    for (let e = this.esc; e; e = e.pai) {
      const l = e.vars.get(nome);
      if (l) return l;
    }
    return undefined;
  }

  // Os comandos e as expressões estão em cppAnalisadorExpr.ts, na classe
  // que estende esta: o arquivo inteiro passaria das três mil linhas.
  abstract blocoDeFuncao(b: Extract<Stmt, { k: 'bloco' }>, f: FuncInfo): void;
  abstract listaDeInicializacao(f: FuncInfo): void;
  abstract iniciarVariavel(v: VarDecl, tipo: TipoCpp, p: Pedaco, global: boolean): TipoCpp;
}

export class ErroSemantico extends Error {}

export function primitivo(ps: string[], p: Pedaco): TipoCpp {
  const s = [...ps].sort().join(' ');
  const mapa: Record<string, TipoCpp> = {
    int: INT, 'int signed': INT, signed: INT, unsigned: UINT, 'int unsigned': UINT, long: LONG, 'int long': LONG, 'long signed': LONG,
    'long unsigned': ULONG, 'int long unsigned': ULONG, 'long long': { k: 'int', nome: 'long long' }, 'int long long': { k: 'int', nome: 'long long' },
    'long long unsigned': { k: 'int', nome: 'unsigned long long' }, short: { k: 'int', nome: 'short' }, 'int short': { k: 'int', nome: 'short' },
    'short unsigned': { k: 'int', nome: 'unsigned short' }, char: CHAR, 'char unsigned': { k: 'int', nome: 'unsigned char' }, 'char signed': { k: 'int', nome: 'signed char' },
    double: DOUBLE, float: FLOAT, void: VOID, bool: BOOL, 'double long': DOUBLE,
  };
  const t = mapa[s];
  if (!t) throw new ErroDeCompilacao({ arq: p.arq, lin: p.lin, col: p.col, larg: p.larg, tipo: 'error', msg: `invalid combination of type specifiers` });
  return t;
}

function duracao(u: 'ns' | 'us' | 'ms' | 's', real = false): TipoCpp {
  const nomes = { ns: 'nanoseconds', us: 'microseconds', ms: 'milliseconds', s: 'seconds' };
  return { k: 'std', nome: 'duration', args: real ? [DOUBLE] : [], sub: real ? `std::chrono::duration<double${u === 's' ? '' : u === 'ms' ? ', std::ratio<1, 1000>' : ', std::ratio<1, 1000000>'}>` : `std::chrono::${nomes[u]}`, ...{ unidade: u } } as TipoCpp;
}

/** O tipo que não precisa de construtor nem destrutor: é o que o g++ avisa quando não é usado. */
/** Sem destrutor para chamar: a classe pode ter construtor do programa. */
export function trivDtor(t: TipoCpp): boolean {
  if (t.k === 'classe') return (t.def.info as ClasseInfo | undefined)?.dtorTrivial ?? true;
  if (t.k === 'array') return trivDtor(t.elem);
  return triv(t);
}

export function triv(t: TipoCpp): boolean {
  if (t.k === 'classe') return (t.def.info as ClasseInfo | undefined)?.trivial ?? true;
  if (t.k === 'std') return t.nome === 'iterador' || t.nome === 'time_point' || t.nome === 'duration' || t.nome === 'pair' && t.args.every(triv);
  if (t.k === 'array') return triv(t.elem);
  return true;
}

/** O parâmetro escrito como arranjo é ponteiro. */
function decairParam(t: TipoCpp): TipoCpp { return t.k === 'array' ? ptr(t.elem) : t; }

function temBreak(s: Stmt): boolean {
  switch (s.k) {
    case 'break': return true;
    case 'bloco': return s.corpo.some(temBreak);
    case 'if': return temBreak(s.entao) || (!!s.senao && temBreak(s.senao));
    default: return false;
  }
}

/** Cópia funda da árvore, com os pedaços compartilhados: cada instância de modelo anota a sua. */
export function clonar<T>(x: T): T {
  if (Array.isArray(x)) return x.map(clonar) as unknown as T;
  if (x && typeof x === 'object') {
    if ('lin' in x && 'col' in x && 't' in x) return x;
    const r: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x)) r[k] = clonar(v);
    return r as T;
  }
  return x;
}

export {
  VOID, BOOL, INT, UINT, LONG, ULONG, CHAR, DOUBLE, FLOAT, NULLPTR, SIZE_T, STRING, AUTO, ptr, ref, vetor, tamanho, ehInteiro, ehReal,
  ehAritmetico, ehPonteiro, semSinal, tirarRef, ehStd, promover, comum, mesmoTipo, nomeDoTipo, nomeComAka, descrever,
};
export type { NomeInteiro, Param };
