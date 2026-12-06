import type {
  ArquivoSwift, DeclDeFuncao, DeclDeTipo, DeclDeVar, Expr, Instr, TipoEscrito, Arg, Condicao, Padrao, FechoFinal,
} from './swiftSintaxe';
import {
  type Tipo, type Hierarquia, nom, opc, DYN, NULO, INT, DOUBLE, BOOL, STRING, CHARACTER, VOID, ANY,
  lista, dicionario, descrever, cabe, conformaAo, substituir, unificar, semOpcional, ehVoid, iguais,
} from './swiftTipos';

/**
 * A conferência de tipos do Swift da plataforma.
 *
 * Faz o que o `swiftc` faz antes de gerar qualquer coisa, no pedaço da
 * linguagem que a CC-MB004 ensina, e com as mensagens dele: "value of
 * optional type 'String?' must be unwrapped", "cannot assign to property:
 * 'self' is immutable", "type 'Gato' does not conform to protocol 'Animal'".
 * Se ela acha erro, nada roda — a diferença entre linguagem compilada e
 * interpretada que a CC-MB001 ensinou com o Dart.
 *
 * E escreve, para o executor, o que ele não tem como saber rodando: que o
 * `3` de `let preco: Double = 3` é `3.0`, de que tipo é o `.red` de
 * `.foregroundStyle(.red)`, e qual inicializador e qual parâmetro cada
 * argumento de uma chamada quis dizer.
 *
 * Ele só aponta erro quando sabe. O que não consegue tipar vira `dyn`, e
 * `dyn` cabe em tudo — recusar um programa certo é pior do que deixar passar
 * um errado, que ainda estoura ao rodar.
 */

export interface Problema { arquivo: string; ini: number; fim: number; mensagem: string }

export interface ParamInfo { rotulo: string | null; nome: string; tipo: Tipo; temPadrao: boolean; variadico: boolean; inout: boolean; padrao?: Expr }

export interface FuncInfo {
  nome: string;
  params: ParamInfo[];
  ret: Tipo;
  mutating: boolean;
  estatico: boolean;
  genericos: string[];
  decl?: DeclDeFuncao;
  dono?: InfoDeTipo;
  /** `init?`: devolve opcional. */
  falhavel?: boolean;
  /** O inicializador por membros que o Swift escreve para a estrutura. */
  sintetizado?: 'membros' | 'vazio' | 'bruto';
  /** A função é a de um caso de enumeração com valores associados. */
  caso?: string;
  arquivo?: string;
}

export type Envoltorio = 'State' | 'Binding' | 'Bindable' | 'Environment' | 'StateObject' | 'ObservedObject' | 'AppStorage';

export interface PropInfo {
  nome: string;
  tipo: Tipo;
  mutavel: boolean;
  armazenada: boolean;
  /** Calculada com `set`, ou armazenada com `var`. */
  escrevivel: boolean;
  estatica: boolean;
  temValor: boolean;
  envoltorio?: Envoltorio;
  decl?: DeclDeVar;
  dono: InfoDeTipo;
  privada: boolean;
}

export interface CasoInfo { nome: string; associados: { rotulo?: string; tipo: Tipo }[]; bruto?: Expr }

export interface InfoDeTipo {
  nome: string;
  tipo: 'struct' | 'class' | 'enum' | 'protocol';
  genericos: string[];
  mae?: string;
  protocolos: Set<string>;
  props: Map<string, PropInfo>;
  metodos: Map<string, FuncInfo[]>;
  inits: FuncInfo[];
  casos: Map<string, CasoInfo>;
  decls: DeclDeTipo[];
  extensoes: DeclDeTipo[];
  biblioteca: boolean;
  arquivo: string;
  atributos: Set<string>;
  brutoDo?: Tipo;
  /** `Swift`, `SwiftUI` ou o módulo do programa: o SwiftUI só se enxerga com `import SwiftUI`. */
  modulo: string;
}

export interface ChamadaResolvida {
  f: FuncInfo;
  /** O que vai em cada parâmetro: o argumento, a lista do variádico, ou nada (o valor padrão). */
  args: (Expr | Expr[] | undefined)[];
}

export interface Analise {
  problemas: Problema[];
  avisos: Problema[];
  tipos: Map<string, InfoDeTipo>;
  globais: Map<string, FuncInfo[]>;
  comoDouble: Set<Expr>;
  implicitos: Map<Expr, string>;
  chamadas: Map<Expr, ChamadaResolvida>;
  /** O tipo que o analisador deu a cada expressão: é por ele que o `print` sabe que era opcional. */
  tipoDe: Map<Expr, Tipo>;
  /** Os corpos que juntam as expressões numa tela (`@ViewBuilder`): o executor os roda juntando, e não devolvendo a última. */
  corposDeTela: Set<Instr[]>;
}

interface Variavel {
  tipo: Tipo;
  mutavel: boolean;
  inicializada: boolean;
  usada: boolean;
  mutada: boolean;
  ini: number;
  fim: number;
  arquivo: string;
  /** Local de função: só estas ganham os avisos de "nunca usada" e "nunca mudou". */
  local: boolean;
  funcao?: FuncInfo;
}

class Escopo {
  vars = new Map<string, Variavel>();
  constructor(public pai?: Escopo) {}
  achar(nome: string): Variavel | undefined {
    return this.vars.get(nome) ?? this.pai?.achar(nome);
  }
}

interface Funcao {
  ret: Tipo;
  /** Como o `swiftc` chama este tipo de corpo na mensagem de retorno que falta. */
  oQue: string;
  /** O retorno ainda não se sabe: a função anônima sem tipo anotado infere pelo primeiro `return`. */
  inferir?: { tipo: Tipo | null };
}

interface Contexto {
  arquivo: ArquivoSwift;
  escopo: Escopo;
  tipo?: InfoDeTipo;
  selfMutavel: boolean;
  estatico: boolean;
  funcao?: Funcao;
  /** O corpo junta as expressões numa tela (`@ViewBuilder`). */
  montaTela: boolean;
  /** Dentro de um `init`: as propriedades `let` ainda podem receber valor. */
  emInit: boolean;
  /** No topo do `main.swift`: as variáveis são globais e não ganham aviso de uso. */
  topo: boolean;
  /** Um erro lançado aqui tem para onde ir: função `throws`, `do` com `catch` que pega tudo, o topo do `main.swift`. */
  podeLancar?: boolean;
  /** Aqui se pode esperar: função `async`, fecho de `Task` e de `.task`, o topo do `main.swift`. */
  podeEsperar?: boolean;
  /** Dentro de um `try`, e de qual. */
  marcaTry?: { modo: '' | '?' | '!'; achou: boolean; ini: number };
  marcaAwait?: { achou: boolean };
  /** Onde começa a expressão inteira: é ali que o \`swiftc\` aponta o \`await\` que falta. */
  raiz?: number;
}

/* Membros que existem no Swift de verdade e o simulador não tem: recusados
   como limite, e não como "não existe", para ninguém achar que errou o nome. */
const MEMBROS_REAIS = new Set([
  'trimmingCharacters', 'components', 'replacingOccurrences', 'capitalized', 'dropFirst', 'dropLast', 'suffix',
  'lastIndex', 'swapAt', 'partition', 'flatMap', 'zip', 'lazy', 'index', 'distance', 'startIndex', 'endIndex',
  'formatted', 'padding', 'utf8', 'unicodeScalars', 'sum', 'reserveCapacity', 'popLast', 'insert', 'subtracting',
  'union', 'intersection', 'symmetricDifference', 'isSubset', 'customMirror', 'hashValue', 'hash', 'removeSubrange',
  'replaceSubrange', 'starts', 'elementsEqual', 'lexicographicallyPrecedes', 'max', 'min', 'squareRoot', 'magnitude',
  'truncatingRemainder', 'isNaN', 'isInfinite', 'remainder', 'signum', 'quotientAndRemainder', 'advanced',
]);

const OPERADORES_ARITMETICOS = new Set(['+', '-', '*', '/', '%']);
const COMPARACOES = new Set(['==', '!=', '<', '>', '<=', '>=']);

export function analisarSwift(arquivos: ArquivoSwift[], bibliotecas: ArquivoSwift[], principal?: string): Analise {
  const a = new Analisador(arquivos, bibliotecas, principal);
  a.rodar();
  return a.resultado;
}

class Analisador implements Hierarquia {
  resultado: Analise = {
    problemas: [], avisos: [], tipos: new Map(), globais: new Map(), comoDouble: new Set(), implicitos: new Map(),
    chamadas: new Map(), tipoDe: new Map(), corposDeTela: new Set(),
  };
  private tipos = this.resultado.tipos;
  private globais = this.resultado.globais;
  private globaisVars = new Map<string, { tipo: Tipo; mutavel: boolean; decl: DeclDeVar; arquivo: ArquivoSwift }>();
  private arquivoAtual?: ArquivoSwift;
  private topoGlobal = new Escopo();

  constructor(private arquivos: ArquivoSwift[], private bibliotecas: ArquivoSwift[], private principal?: string) {}

  /* ── Hierarquia ── */

  mae(nome: string): string | undefined { return this.tipos.get(nome)?.mae; }
  ehProtocolo(nome: string): boolean { return this.tipos.get(nome)?.tipo === 'protocol'; }
  conforma(nome: string, protocolo: string): boolean {
    const t = this.tipos.get(nome);
    if (!t) return false;
    const visto = new Set<string>();
    const procurar = (ps: Iterable<string>): boolean => {
      for (const p of ps) {
        if (p === protocolo) return true;
        if (visto.has(p)) continue;
        visto.add(p);
        const tp = this.tipos.get(p);
        if (tp && procurar(tp.protocolos)) return true;
      }
      return false;
    };
    return procurar(t.protocolos);
  }

  private cabe(a: Tipo, b: Tipo): boolean { return cabe(a, b, this); }
  private conformaAo(t: Tipo, p: string): boolean { return conformaAo(t, p, this); }

  private erro(ini: number, fim: number, mensagem: string, arquivo = this.arquivoAtual) {
    if (!arquivo || arquivo.biblioteca) return;
    if (this.resultado.problemas.some(p => p.arquivo === arquivo.arquivo && p.ini === ini && p.mensagem === mensagem)) return;
    this.resultado.problemas.push({ arquivo: arquivo.arquivo, ini, fim, mensagem });
  }

  private aviso(ini: number, fim: number, mensagem: string, arquivo = this.arquivoAtual) {
    if (!arquivo || arquivo.biblioteca) return;
    this.resultado.avisos.push({ arquivo: arquivo.arquivo, ini, fim, mensagem });
  }

  /* ── as fases ── */

  rodar() {
    const todos = [...this.bibliotecas, ...this.arquivos];
    for (const arq of todos) for (const d of arq.tipos) this.registrar(d, arq);
    for (const arq of todos) for (const d of arq.tipos) if (d.tipo === 'extension') this.registrarExtensao(d, arq);
    for (const arq of todos) {
      this.arquivoAtual = arq;
      for (const d of arq.tipos) if (d.tipo !== 'extension') this.resolverTipo(this.tipos.get(d.nome)!);
    }
    for (const t of this.tipos.values()) this.resolverExtensoes(t);
    for (const t of this.tipos.values()) this.sintetizar(t);
    for (const arq of todos) {
      this.arquivoAtual = arq;
      for (const f of arq.funcoes) this.registrarGlobal(f, arq);
    }
    for (const arq of this.arquivos) {
      this.arquivoAtual = arq;
      for (const v of arq.vars) this.registrarVarGlobal(v, arq);
    }
    for (const arq of this.arquivos) {
      this.arquivoAtual = arq;
      this.analisarTopo(arq);
    }
    for (const arq of this.arquivos) {
      this.arquivoAtual = arq;
      for (const d of arq.tipos) this.analisarTipo(d, arq);
      for (const f of arq.funcoes) this.analisarFuncao(f, this.ctxTopo(arq), this.globais.get(f.nome)?.find(g => g.decl === f));
      for (const p of arq.previas) {
        this.corpo(p.corpo, { ...this.ctxTopo(arq), escopo: new Escopo(this.topoGlobal), montaTela: true, topo: false });
      }
    }
  }

  private ctxTopo(arq: ArquivoSwift): Contexto {
    return { arquivo: arq, escopo: this.topoGlobal, selfMutavel: false, estatico: false, montaTela: false, emInit: false, topo: true, podeLancar: true, podeEsperar: true };
  }

  private analisarTopo(arq: ArquivoSwift) {
    if (!arq.topo.length) return;
    const ehMain = this.arquivos.length === 1 || arq.arquivo === this.principal || arq.arquivo.endsWith('main.swift');
    const ctx = this.ctxTopo(arq);
    for (const i of arq.topo) {
      if (i.k !== 'decl' && !ehMain) {
        this.erro(i.ini, i.fim, 'expressions are not allowed at the top level');
        continue;
      }
      if (i.k === 'decl') {
        const g = this.globaisVars.get(i.decl.nome);
        if (g && i.decl.valor) {
          const t = this.conferirValorDeVar(i.decl, i.decl.tipo ? g.tipo : undefined, ctx, !!i.decl.tipo);
          if (!i.decl.tipo) {
            g.tipo = t;
            const v = this.topoGlobal.vars.get(i.decl.nome);
            if (v) v.tipo = t;
          }
        }
        continue;
      }
      this.instrucao(i, ctx);
    }
  }

  /* ── registro dos tipos ── */

  private registrar(d: DeclDeTipo, arq: ArquivoSwift, prefixo = '') {
    if (d.tipo === 'extension') return;
    const nome = prefixo + d.nome;
    if (this.tipos.has(nome) && !this.tipos.get(nome)!.biblioteca) {
      this.arquivoAtual = arq;
      this.erro(d.posNome, d.posNome + d.nome.length, `invalid redeclaration of '${d.nome}'`);
      return;
    }
    this.tipos.set(nome, {
      nome, tipo: d.tipo as InfoDeTipo['tipo'], genericos: d.genericos, protocolos: new Set(), props: new Map(), metodos: new Map(),
      inits: [], casos: new Map(), decls: [d], extensoes: [], biblioteca: arq.biblioteca, arquivo: arq.arquivo,
      atributos: new Set(d.atributos.map(a => a.nome)), modulo: arq.biblioteca ? arq.arquivo.replace(/[<>]/g, '') : 'clube',
    });
    for (const t of d.tipos) this.registrar(t, arq, `${nome}.`);
  }

  private registrarExtensao(d: DeclDeTipo, arq: ArquivoSwift) {
    const t = this.tipos.get(d.nome);
    this.arquivoAtual = arq;
    if (!t) { this.erro(d.posNome, d.posNome + d.nome.length, `cannot find type '${d.nome}' in scope`); return; }
    t.extensoes.push(d);
    (d as DeclDeTipo & { arq?: ArquivoSwift }).arq = arq;
  }

  /** O tipo escrito, lido no contexto de um tipo (que pode ter genéricos) e dos genéricos de uma função. */
  tipo(t: TipoEscrito, livres: string[] = [], dono?: InfoDeTipo): Tipo {
    switch (t.k) {
      case 'opc': return opc(this.tipo(t.t, livres, dono));
      case 'arr': return lista(this.tipo(t.t, livres, dono));
      case 'dic': return dicionario(this.tipo(t.chave, livres, dono), this.tipo(t.valor, livres, dono));
      case 'fun': return { k: 'fun', params: t.params.map(x => this.tipo(x, livres, dono)), ret: this.tipo(t.ret, livres, dono), montaTela: t.montaTela, inout: t.params.map(x => x.k === 'inout'), assincrona: t.assincrona, lanca: t.lanca };
      case 'inout': return this.tipo(t.t, livres, dono);
      case 'meta': return { k: 'meta', t: this.tipo(t.t, livres, dono) };
      case 'tupla': return { k: 'tupla', itens: t.itens.map(x => this.tipo(x, livres, dono)), rotulos: t.itens.map(() => null) };
      case 'some': {
        const d = this.tipo(t.t, livres, dono);
        return d.k === 'nom' ? { k: 'some', p: d.nome } : DYN;
      }
      case 'any': return this.tipo(t.t, livres, dono);
      case 'nome': {
        if (livres.includes(t.nome) || dono?.genericos.includes(t.nome)) return { k: 'var', nome: t.nome };
        if (t.nome === 'Void') return VOID;
        if (t.nome === 'Any' || t.nome === 'AnyObject') return ANY;
        if (t.nome === 'CGFloat') return DOUBLE;
        if (t.nome === 'Self' && dono) return this.tipoDe(dono);
        let nome = t.nome;
        if (!this.tipos.has(nome) && dono && this.tipos.has(`${dono.nome}.${nome}`)) nome = `${dono.nome}.${nome}`;
        if (!this.tipos.has(nome) || !this.visivel(this.tipos.get(nome)!)) {
          if (['ID', 'Body', 'Content', 'Destination', 'Wrapped'].includes(nome)) return DYN;
          this.erro(t.ini, t.fim, `cannot find type '${t.nome}' in scope`);
          return DYN;
        }
        const info = this.tipos.get(nome)!;
        const r = nom(nome, t.args.map(x => this.tipo(x, livres, dono)));
        if (info.tipo === 'protocol' && !info.biblioteca) return { ...r, existencial: true } as Tipo;
        return r;
      }
    }
  }

  private tipoDe(t: InfoDeTipo): Tipo {
    return nom(t.nome, t.genericos.map(g => ({ k: 'var', nome: g }) as Tipo));
  }

  private resolverTipo(t: InfoDeTipo) {
    const d = t.decls[0];
    for (const h of d.herda) {
      const ht = this.tipo(h, [], t);
      if (ht.k !== 'nom') continue;
      const info = this.tipos.get(ht.nome);
      if (!info) continue;
      if (info.tipo === 'class') {
        if (t.tipo !== 'class') this.erro(h.ini, h.fim, `inheritance from non-protocol type '${ht.nome}'`);
        else t.mae = ht.nome;
      } else if (info.tipo === 'protocol') {
        t.protocolos.add(ht.nome);
      } else if (t.tipo === 'enum' && ['Int', 'String', 'Double', 'Character'].includes(ht.nome)) {
        t.brutoDo = ht;
      } else {
        this.erro(h.ini, h.fim, `inheritance from non-protocol type '${ht.nome}'`);
      }
    }
    if (t.atributos.has('Observable') && t.tipo !== 'class') {
      this.erro(d.ini, d.fim, `'@Observable' cannot be applied to ${t.tipo} type '${t.nome}'`);
    }
    this.membrosDe(d, t, false);
    for (const n of d.tipos) {
      const info = this.tipos.get(`${t.nome}.${n.nome}`);
      if (info) this.resolverTipo(info);
    }
  }

  private resolverExtensoes(t: InfoDeTipo) {
    for (const e of t.extensoes) {
      const arq = (e as DeclDeTipo & { arq?: ArquivoSwift }).arq;
      if (arq) this.arquivoAtual = arq;
      for (const h of e.herda) {
        const ht = this.tipo(h, [], t);
        if (ht.k === 'nom' && this.ehProtocolo(ht.nome)) t.protocolos.add(ht.nome);
      }
      this.membrosDe(e, t, true);
    }
  }

  private membrosDe(d: DeclDeTipo, t: InfoDeTipo, extensao: boolean) {
    for (const v of d.vars) {
      if (extensao && !v.leitura && !v.mod.estatico && !v.exigencia) {
        this.erro(v.posNome, v.posNome + v.nome.length, 'extensions must not contain stored properties');
        continue;
      }
      if (t.props.has(v.nome)) {
        this.erro(v.posNome, v.posNome + v.nome.length, `invalid redeclaration of '${v.nome}'`);
        continue;
      }
      const env = v.atributos.find(a => ['State', 'Binding', 'Bindable', 'Environment', 'StateObject', 'ObservedObject', 'AppStorage'].includes(a.nome))?.nome as Envoltorio | undefined;
      let tipo: Tipo = v.tipo ? this.tipo(v.tipo, [], t) : DYN;
      if (!v.tipo && v.valor) tipo = this.tipoRapido(v.valor, t);
      /* \`@Environment(\\.horizontalSizeClass)\`: o tipo vem do caminho, e não de uma anotação. */
      if (env === 'Environment' && !v.tipo) {
        const arg = v.atributos.find(a => a.nome === 'Environment')?.args[0]?.e;
        const parte = arg?.k === 'caminho' ? arg.partes[arg.partes.length - 1] : '';
        if (parte === 'horizontalSizeClass' || parte === 'verticalSizeClass') tipo = opc(nom('UserInterfaceSizeClass'));
      }
      t.props.set(v.nome, {
        nome: v.nome, tipo, mutavel: v.mutavel, armazenada: !v.leitura && !v.exigencia, escrevivel: v.mutavel && (!v.leitura || !!v.escrita) && (!v.exigencia || v.exigencia.escreve || !t.biblioteca),
        estatica: v.mod.estatico, temValor: !!v.valor || env === 'Environment' || (v.mutavel && !!v.tipo && v.tipo.k === 'opc'), envoltorio: env, decl: v, dono: t, privada: v.mod.privado,
      });
      if (v.exigencia && !t.biblioteca && t.tipo !== 'protocol') {
        this.erro(v.posNome, v.posNome + v.nome.length, 'expected \'{\' to start getter definition');
      }
    }
    for (const f of d.funcoes) {
      const info = this.assinar(f, t);
      if (f.construtor) {
        t.inits.push(info);
        continue;
      }
      const l = t.metodos.get(f.nome) ?? [];
      l.push(info);
      t.metodos.set(f.nome, l);
    }
    for (const c of d.casos) {
      t.casos.set(c.nome, { nome: c.nome, associados: c.associados.map(a => ({ rotulo: a.rotulo, tipo: this.tipo(a.tipo, [], t) })), bruto: c.bruto });
    }
  }

  /** O tipo de um valor inicial sem anotação, antes de analisar corpos: literal, construtor ou lista. */
  private tipoRapido(e: Expr, dono?: InfoDeTipo): Tipo {
    switch (e.k) {
      case 'int': return INT;
      case 'double': return DOUBLE;
      case 'texto': return STRING;
      case 'bool': return BOOL;
      case 'lista': return e.itens.length ? lista(this.tipoRapido(e.itens[0], dono)) : DYN;
      case 'dicionario': return e.pares.length ? dicionario(this.tipoRapido(e.pares[0][0], dono), this.tipoRapido(e.pares[0][1], dono)) : DYN;
      case 'chamada':
        if (e.alvo.k === 'nome') {
          const n = this.tipos.has(e.alvo.nome) ? e.alvo.nome : dono && this.tipos.has(`${dono.nome}.${e.alvo.nome}`) ? `${dono.nome}.${e.alvo.nome}` : null;
          if (n) {
            const t = this.tipos.get(n)!;
            if (t.inits.some(i => i.falhavel) && t.inits.every(i => i.falhavel)) return opc(nom(n));
            return nom(n, t.genericos.map(() => DYN));
          }
        }
        return DYN;
      case 'membro':
        if (e.alvo.k === 'nome' && this.tipos.get(e.alvo.nome)?.casos.has(e.nome)) return nom(e.alvo.nome);
        return DYN;
      case 'tipo': return this.tipo(e.tipo, [], dono);
      default: return DYN;
    }
  }

  private assinar(f: DeclDeFuncao, dono?: InfoDeTipo): FuncInfo {
    const livres = f.genericos;
    const params: ParamInfo[] = f.params.map(p => {
      let tipo = this.tipo(p.tipo, livres, dono);
      if (p.variadico) tipo = lista(tipo);
      return { rotulo: p.rotulo, nome: p.nome, tipo, temPadrao: !!p.padrao, variadico: p.variadico, inout: p.inout, padrao: p.padrao };
    });
    let ret: Tipo = f.ret ? this.tipo(f.ret, livres, dono) : VOID;
    if (f.construtor) ret = dono ? this.tipoDe(dono) : DYN;
    return {
      nome: f.nome, params, ret, mutating: f.mod.mutating, estatico: f.mod.estatico, genericos: livres, decl: f, dono,
      falhavel: f.construtor?.falhavel, arquivo: this.arquivoAtual?.arquivo,
    };
  }

  /** O que o Swift escreve sozinho: o inicializador por membros, o `init()`, o `rawValue`, o `allCases`. */
  private sintetizar(t: InfoDeTipo) {
    const armazenadas = [...t.props.values()].filter(p => p.armazenada && !p.estatica);
    if (t.tipo === 'struct' && !t.biblioteca) {
      const proprios = t.inits.filter(i => i.decl && t.decls[0].funcoes.includes(i.decl));
      if (!proprios.length) {
        const params: ParamInfo[] = armazenadas
          .filter(p => !(p.decl && !p.decl.mutavel && p.temValor))
          .map(p => ({
            rotulo: p.nome, nome: p.nome,
            tipo: p.envoltorio === 'Binding' ? nom('Binding', [p.tipo]) : p.tipo,
            temPadrao: p.temValor, variadico: false, inout: false,
          }));
        t.inits.push({ nome: 'init', params, ret: this.tipoDe(t), mutating: false, estatico: false, genericos: [], dono: t, sintetizado: 'membros' });
        if (params.length && params.every(p => p.temPadrao)) {
          t.inits.push({ nome: 'init', params: [], ret: this.tipoDe(t), mutating: false, estatico: false, genericos: [], dono: t, sintetizado: 'vazio' });
        }
      }
    }
    if (t.tipo === 'class' && !t.biblioteca && !t.inits.length) {
      const semValor = armazenadas.filter(p => !p.temValor);
      if (semValor.length && !t.mae) {
        const d = t.decls[0];
        const arq = this.arquivos.find(a => a.arquivo === t.arquivo);
        this.erro(d.posNome, d.posNome + d.nome.length, `class '${t.nome}' has no initializers`, arq);
      }
      if (!t.mae) t.inits.push({ nome: 'init', params: [], ret: this.tipoDe(t), mutating: false, estatico: false, genericos: [], dono: t, sintetizado: 'vazio' });
    }
    if (t.tipo === 'class' && t.mae && !t.inits.length) {
      const m = this.tipos.get(t.mae);
      if (m) t.inits.push(...m.inits.map(i => ({ ...i, ret: this.tipoDe(t), dono: t })));
    }
    if (t.tipo === 'enum') {
      if (t.brutoDo) {
        t.props.set('rawValue', { nome: 'rawValue', tipo: t.brutoDo, mutavel: false, armazenada: false, escrevivel: false, estatica: false, temValor: true, dono: t, privada: false });
        t.inits.push({
          nome: 'init', params: [{ rotulo: 'rawValue', nome: 'rawValue', tipo: t.brutoDo, temPadrao: false, variadico: false, inout: false }],
          ret: this.tipoDe(t), mutating: false, estatico: false, genericos: [], dono: t, falhavel: true, sintetizado: 'bruto',
        });
      }
      if (t.protocolos.has('CaseIterable')) {
        t.props.set('allCases', { nome: 'allCases', tipo: lista(nom(t.nome)), mutavel: false, armazenada: false, escrevivel: false, estatica: true, temValor: true, dono: t, privada: false });
      }
      if (![...t.casos.values()].some(c => c.associados.length)) {
        t.protocolos.add('Equatable');
        t.protocolos.add('Hashable');
      }
    }
  }

  private registrarGlobal(f: DeclDeFuncao, arq: ArquivoSwift) {
    const l = this.globais.get(f.nome) ?? [];
    l.push(this.assinar(f));
    this.globais.set(f.nome, l);
    void arq;
  }

  private registrarVarGlobal(v: DeclDeVar, arq: ArquivoSwift) {
    let tipo: Tipo = v.tipo ? this.tipo(v.tipo) : v.valor ? DYN : DYN;
    if (!v.tipo && v.valor) {
      tipo = this.tipoRapido(v.valor);
    }
    if (this.globaisVars.has(v.nome)) {
      this.erro(v.posNome, v.posNome + v.nome.length, `invalid redeclaration of '${v.nome}'`);
      return;
    }
    this.globaisVars.set(v.nome, { tipo, mutavel: v.mutavel, decl: v, arquivo: arq });
    this.topoGlobal.vars.set(v.nome, { tipo, mutavel: v.mutavel, inicializada: true, usada: true, mutada: true, ini: v.posNome, fim: v.posNome + v.nome.length, arquivo: arq.arquivo, local: false });
  }

  /* ── os corpos dos tipos ── */

  private analisarTipo(d: DeclDeTipo, arq: ArquivoSwift, prefixo = '') {
    const nome = d.tipo === 'extension' ? d.nome : prefixo + d.nome;
    const t = this.tipos.get(nome);
    if (!t) return;
    if (d.tipo !== 'extension') this.conferirConformidades(t, d);
    for (const v of d.vars) {
      const p = t.props.get(v.nome);
      if (!p || p.decl !== v) continue;
      const ctx = this.ctxDoTipo(t, arq, v.mod.estatico);
      if (v.valor) {
        const real = this.conferirValorDeVar(v, v.tipo ? p.tipo : undefined, { ...ctx, escopo: new Escopo(this.topoGlobal) }, !!v.tipo);
        if (!v.tipo) p.tipo = real;
      }
      if (v.leitura) {
        const montaTela = (v.nome === 'body' && this.conformaAo(this.tipoDe(t), 'View')) || v.atributos.some(a => a.nome === 'ViewBuilder');
        const corpoCtx: Contexto = { ...ctx, escopo: new Escopo(this.topoGlobal), montaTela, funcao: { ret: p.tipo, oQue: 'getter' } };
        this.corpoDeFuncao(v.leitura, corpoCtx, p.tipo, v.fim - 1);
      }
      if (v.escrita) {
        const e = new Escopo(this.topoGlobal);
        e.vars.set(v.escrita.nome, this.novaVar(p.tipo, false, v.posNome, arq, false));
        this.corpo(v.escrita.corpo, { ...ctx, escopo: e, selfMutavel: t.tipo !== 'struct', funcao: { ret: VOID, oQue: 'setter' } });
      }
      if (v.observadores) {
        for (const o of [v.observadores.antes, v.observadores.depois]) {
          if (!o) continue;
          const e = new Escopo(this.topoGlobal);
          e.vars.set(o.nome, this.novaVar(p.tipo, false, v.posNome, arq, false));
          this.corpo(o.corpo, { ...ctx, escopo: e, selfMutavel: true, funcao: { ret: VOID, oQue: 'observer' } });
        }
      }
    }
    for (const f of d.funcoes) {
      const lista2 = f.construtor ? t.inits : t.metodos.get(f.nome);
      const info = lista2?.find(i => i.decl === f);
      if (!info) continue;
      const ctx = this.ctxDoTipo(t, arq, f.mod.estatico);
      if (f.construtor) {
        ctx.selfMutavel = true;
        ctx.emInit = true;
      } else {
        ctx.selfMutavel = t.tipo !== 'struct' && t.tipo !== 'enum' || f.mod.mutating;
      }
      this.analisarFuncao(f, ctx, info);
    }
    for (const n of d.tipos) this.analisarTipo(n, arq, `${nome}.`);
  }

  private ctxDoTipo(t: InfoDeTipo, arq: ArquivoSwift, estatico: boolean): Contexto {
    return { arquivo: arq, escopo: this.topoGlobal, tipo: t, selfMutavel: t.tipo === 'class', estatico, montaTela: false, emInit: false, topo: false };
  }

  private conferirConformidades(t: InfoDeTipo, d: DeclDeTipo) {
    if (t.biblioteca || t.tipo === 'protocol') return;
    const todos = new Set<string>();
    const juntar = (ps: Iterable<string>) => {
      for (const p of ps) {
        if (todos.has(p)) continue;
        todos.add(p);
        const tp = this.tipos.get(p);
        if (tp) juntar(tp.protocolos);
      }
    };
    juntar(t.protocolos);
    for (const p of todos) {
      const proto = this.tipos.get(p);
      if (!proto || proto.tipo !== 'protocol') continue;
      let falta = false;
      for (const exig of proto.props.values()) {
        if (proto.biblioteca && !['description', 'id', 'body'].includes(exig.nome)) continue;
        if (!this.temProp(t, exig.nome) && !this.padraoDoProtocolo(p, exig.nome, 'prop')) falta = true;
      }
      for (const [nome, fs] of proto.metodos) {
        if (proto.biblioteca) continue;
        for (const f of fs) {
          if (!this.metodosConcretos(t, nome).some(m => m.params.length === f.params.length && m.params.every((x, i) => x.rotulo === f.params[i].rotulo)) && !this.padraoDoProtocolo(p, nome, 'metodo')) falta = true;
        }
      }
      if (p === 'Equatable' || p === 'Hashable') {
        if (t.tipo === 'class' && !this.metodosDe(t, '==').length) falta = true;
        if (t.tipo === 'struct') {
          for (const prop of t.props.values()) {
            if (prop.armazenada && !prop.estatica && !this.conformaAo(prop.tipo, 'Equatable')) falta = true;
          }
        }
      }
      if (p === 'Comparable' && !this.metodosDe(t, '<').length && t.tipo !== 'enum') falta = true;
      if (falta) this.erro(d.posNome, d.posNome + d.nome.length, `type '${t.nome}' does not conform to protocol '${p}'`);
    }
  }

  private metodosConcretos(t: InfoDeTipo, nome: string): FuncInfo[] {
    const r: FuncInfo[] = [];
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.tipos.get(c.mae) : undefined) r.push(...(c.metodos.get(nome) ?? []));
    return r;
  }

  private temProp(t: InfoDeTipo, nome: string): boolean {
    for (let c: InfoDeTipo | undefined = t; c; c = c.mae ? this.tipos.get(c.mae) : undefined) if (c.props.has(nome)) return true;
    return false;
  }

  /** O protocolo pode trazer o membro pronto numa extensão: `extension Animal { func apresentar() { } }`. */
  private padraoDoProtocolo(p: string, nome: string, o: 'prop' | 'metodo'): boolean {
    const proto = this.tipos.get(p);
    if (!proto) return false;
    for (const e of proto.extensoes) {
      if (o === 'prop' && e.vars.some(v => v.nome === nome && v.leitura)) return true;
      if (o === 'metodo' && e.funcoes.some(f => f.nome === nome && f.corpo)) return true;
    }
    return false;
  }

  /* ── funções ── */

  private analisarFuncao(f: DeclDeFuncao, ctx: Contexto, info?: FuncInfo) {
    if (!f.corpo || !info) return;
    const e = new Escopo(ctx.escopo);
    for (const p of info.params) {
      e.vars.set(p.nome, this.novaVar(p.tipo, p.inout, f.posNome, ctx.arquivo, false));
    }
    const oQue = f.construtor ? 'initializer' : ctx.tipo ? (f.mod.estatico ? 'static method' : 'instance method') : ctx.topo ? 'global function' : 'local function';
    const c: Contexto = {
      ...ctx, escopo: e, funcao: { ret: info.ret, oQue }, montaTela: !!f.atributos.find(a => a.nome === 'ViewBuilder'), topo: false,
      podeLancar: f.lanca, podeEsperar: !!f.assincrona, marcaTry: undefined, marcaAwait: undefined, raiz: undefined,
    };
    if (f.construtor) {
      c.funcao!.ret = VOID;
      this.corpo(f.corpo, c);
      if (ctx.tipo && ctx.tipo.tipo !== 'protocol') this.conferirInicializacao(f, ctx.tipo);
      return;
    }
    this.corpoDeFuncao(f.corpo, c, info.ret, f.fim - 1);
  }

  /** O `init` precisa dar valor a toda propriedade armazenada sem valor inicial. */
  private conferirInicializacao(f: DeclDeFuncao, t: InfoDeTipo) {
    const faltam = [...t.props.values()].filter(p => p.armazenada && !p.estatica && !p.temValor && !p.envoltorio);
    const atribuidas = new Set<string>();
    let delega = false;
    const ver = (is: Instr[]) => {
      for (const i of is) {
        if (i.k === 'atrib' && i.op === '=') {
          if (i.alvo.k === 'membro' && i.alvo.alvo.k === 'self') atribuidas.add(i.alvo.nome);
          if (i.alvo.k === 'nome') atribuidas.add(i.alvo.nome);
        }
        if (i.k === 'expr' && i.e.k === 'chamada' && (i.e.alvo.k === 'membro' && i.e.alvo.alvo.k === 'self' && i.e.alvo.nome === 'init' || i.e.alvo.k === 'membro' && i.e.alvo.alvo.k === 'super')) delega = true;
        if (i.k === 'se') { ver(i.entao); if (i.senao) ver(i.senao.k === 'bloco' ? i.senao.corpo : [i.senao]); }
        if (i.k === 'bloco') ver(i.corpo);
      }
    };
    ver(f.corpo ?? []);
    if (delega) return;
    const falta = faltam.find(p => !atribuidas.has(p.nome));
    if (falta) {
      this.erro(f.fim - 1, f.fim, `return from initializer without initializing all stored properties`);
    }
  }

  /** O corpo de função, `get` ou função anônima que devolve alguma coisa: o retorno implícito e o que falta. */
  private corpoDeFuncao(corpo: Instr[], ctx: Contexto, ret: Tipo, posFecha: number) {
    if (corpo.length === 1 && corpo[0].k === 'expr' && !ehVoid(ret) && !ctx.montaTela) {
      /* O corpo de uma expressão só devolve ela, sem `return`. */
      const e = corpo[0].e;
      const t = this.expr(e, ctx, ret);
      if (ret.k !== 'some') this.conferirRetorno(e, t, ret, ctx);
      else if (!this.conformaAo(t, ret.p) && t.k !== 'dyn') this.erro(e.ini, e.fim, `return type of ${ctx.funcao?.oQue === 'getter' ? 'property' : 'instance method'} requires that '${descrever(t)}' conform to '${ret.p}'`);
      return;
    }
    const sai = this.corpo(corpo, ctx);
    if (ctx.montaTela) return;
    if (!sai && !ehVoid(ret) && !(ret.k === 'nom' && ret.nome === 'Never') && ret.k !== 'dyn') {
      this.erro(posFecha, posFecha + 1, `missing return in ${ctx.funcao?.oQue ?? 'closure'} expected to return '${descrever(ret)}'`);
    }
  }

  private conferirRetorno(e: Expr, t: Tipo, ret: Tipo, ctx: Contexto) {
    if (ehVoid(ret)) {
      if (!ehVoid(t) && t.k !== 'dyn') this.erro(e.ini, e.fim, 'unexpected non-void return value in void function');
      return;
    }
    this.conferirAtribuivel(e, t, ret, 'return', ctx);
  }

  /* ── instruções ── */

  private novaVar(tipo: Tipo, mutavel: boolean, ini: number, arq: ArquivoSwift, local: boolean, fim = ini): Variavel {
    return { tipo, mutavel, inicializada: true, usada: false, mutada: false, ini, fim, arquivo: arq.arquivo, local };
  }

  private corpo(corpo: Instr[], ctx: Contexto): boolean {
    if (ctx.montaTela) this.resultado.corposDeTela.add(corpo);
    let sai = false;
    for (const i of corpo) {
      if (this.instrucao(i, ctx)) sai = true;
    }
    this.avisosDoEscopo(ctx.escopo, ctx);
    return sai;
  }

  private avisosDoEscopo(e: Escopo, ctx: Contexto) {
    if (ctx.topo) return;
    for (const [nome, v] of e.vars) {
      if (!v.local || nome.startsWith('_') || nome.startsWith('$')) continue;
      if (!v.usada) {
        this.aviso(v.ini, v.fim, v.mutavel
          ? `initialization of variable '${nome}' was never used; consider replacing with assignment to '_' or removing it`
          : `initialization of immutable value '${nome}' was never used; consider replacing with assignment to '_' or removing it`);
      } else if (v.mutavel && !v.mutada) {
        this.aviso(v.ini, v.fim, `variable '${nome}' was never mutated; consider changing to 'let' constant`);
      }
      v.local = false;
    }
  }

  private instrucao(i: Instr, ctx: Contexto): boolean {
    switch (i.k) {
      case 'bloco': return this.corpo(i.corpo, { ...ctx, escopo: new Escopo(ctx.escopo) });
      case 'decl': this.declaracaoLocal(i.decl, ctx); return false;
      case 'funcaoLocal': {
        const info = this.assinar(i.decl, ctx.tipo);
        const v = this.novaVar({ k: 'fun', params: info.params.map(p => p.tipo), ret: info.ret }, false, i.decl.posNome, ctx.arquivo, false);
        v.funcao = info;
        v.usada = true;
        ctx.escopo.vars.set(i.decl.nome, v);
        this.analisarFuncao(i.decl, { ...ctx, topo: false }, info);
        return false;
      }
      case 'tipoLocal':
        this.erro(i.ini, i.fim, 'O simulador de Swift não tem tipo declarado dentro de função. Declare o tipo fora dela.');
        return false;
      case 'faca': {
        /* O `do` só guarda o erro se algum `catch` pega tudo; senão ele segue para fora. */
        const pegaTudo = i.capturas.some(c => !c.padrao || c.padrao.k === 'liga');
        const corpoSai = this.corpo(i.corpo, { ...ctx, escopo: new Escopo(ctx.escopo), podeLancar: pegaTudo || ctx.podeLancar });
        let todosSaem = corpoSai;
        for (const c of i.capturas) {
          const esc = new Escopo(ctx.escopo);
          const erroT: Tipo = { k: 'nom', nome: 'Error', args: [], existencial: true };
          if (!c.padrao) esc.vars.set('error', { ...this.novaVar(erroT, false, c.ini, ctx.arquivo, false), usada: true });
          else if (c.padrao.k === 'liga') esc.vars.set(c.padrao.nome, this.novaVar(erroT, false, c.padrao.ini, ctx.arquivo, false));
          else if (c.padrao.k === 'comoTipo') esc.vars.set(c.padrao.nome, this.novaVar(this.tipo(c.padrao.tipo, [], ctx.tipo), false, c.padrao.ini, ctx.arquivo, false));
          else if (c.padrao.k === 'ehTipo') this.tipo(c.padrao.tipo, [], ctx.tipo);
          else if (c.padrao.k === 'valor') this.expr(c.padrao.e, ctx);
          const sai = this.corpo(c.corpo, { ...ctx, escopo: esc });
          todosSaem = todosSaem && sai;
        }
        return todosSaem && pegaTudo;
      }
      case 'lance': {
        const t = this.expr(i.e, ctx);
        if (t.k !== 'dyn' && !this.conformaAo(t, 'Error')) this.erro(i.e.ini, i.e.fim, `thrown expression type '${descrever(t)}' does not conform to 'Error'`);
        else if (!ctx.podeLancar) this.erro(i.ini, i.ini + 5, "error is not handled because the enclosing function is not declared 'throws'");
        return true;
      }
      case 'expr': {
        if (ctx.montaTela) {
          const t = this.expr(i.e, ctx, undefined, false);
          this.conferirTelaNoCorpo(i.e, t);
          return false;
        }
        const t = this.expr(i.e, ctx, undefined, false);
        this.avisoDeResultadoSemUso(i.e, t);
        return t.k === 'nom' && t.nome === 'Never';
      }
      case 'atrib':
        if (ctx.montaTela) {
          this.atribuicao(i, ctx);
          this.erro(i.ini, i.fim, "type '()' cannot conform to 'View'");
          return false;
        }
        this.atribuicao(i, ctx);
        return false;
      case 'retorne': {
        const f = ctx.funcao;
        if (!f) { this.erro(i.ini, i.fim, "return invalid outside of a func"); return true; }
        if (f.inferir) {
          const t = i.e ? this.expr(i.e, ctx) : VOID;
          if (!f.inferir.tipo) f.inferir.tipo = t;
          return true;
        }
        if (!i.e) {
          if (!ehVoid(f.ret) && f.ret.k !== 'dyn' && !(ctx.emInit)) this.erro(i.ini, i.fim, 'non-void function should return a value');
          return true;
        }
        if (ehVoid(f.ret)) {
          const t = this.expr(i.e, ctx);
          if (!ehVoid(t) && t.k !== 'dyn' && !(i.e.k === 'nil' && ctx.emInit)) this.erro(i.e.ini, i.e.fim, 'unexpected non-void return value in void function');
          return true;
        }
        const t = this.expr(i.e, ctx, f.ret.k === 'some' ? undefined : f.ret);
        if (f.ret.k === 'some') {
          if (!this.conformaAo(t, f.ret.p) && t.k !== 'dyn') this.erro(i.e.ini, i.e.fim, `return type requires that '${descrever(t)}' conform to '${f.ret.p}'`);
        } else this.conferirRetorno(i.e, t, f.ret, ctx);
        return true;
      }
      case 'pare': case 'continue': return true;
      case 'se': {
        if (ctx.montaTela) {
          /* No corpo de tela o `if` escolhe telas: os dois ramos continuam juntando expressões. */
        }
        const e = new Escopo(ctx.escopo);
        this.condicoes(i.condicoes, ctx, e);
        const a = this.corpo(i.entao, { ...ctx, escopo: e });
        if (!i.senao) return false;
        const b = this.instrucao(i.senao, ctx);
        return a && b;
      }
      case 'guarda': {
        const e = new Escopo(ctx.escopo);
        this.condicoes(i.condicoes, ctx, e, true);
        const sai = this.corpo(i.senao, { ...ctx, escopo: new Escopo(ctx.escopo) });
        if (!sai) this.erro(i.fim - 1, i.fim, "'guard' body must not fall through, consider using a 'return' or 'throw' to exit the scope");
        /* O que o `guard` desembrulhou vale até o fim do bloco de fora. */
        for (const [k, v] of e.vars) ctx.escopo.vars.set(k, v);
        return false;
      }
      case 'escolha': return this.escolha(i, ctx);
      case 'para': {
        if (ctx.montaTela) {
          this.erro(i.ini, i.ini + 3, "closure containing control flow statement cannot be used with result builder 'ViewBuilder'");
          return false;
        }
        const t = this.expr(i.iteravel, ctx);
        const el = this.elementoDe(t, i.iteravel);
        const e = new Escopo(ctx.escopo);
        if (i.nomes) {
          i.nomes.forEach((n, k) => { if (n !== '_') e.vars.set(n, this.novaVar(el.k === 'tupla' ? el.itens[k] ?? DYN : DYN, false, i.posNome, ctx.arquivo, false)); });
        } else if (i.nome !== '_') {
          const v = this.novaVar(el, false, i.posNome, ctx.arquivo, false);
          e.vars.set(i.nome, v);
        }
        if (i.onde) this.condicaoBooleana(i.onde, { ...ctx, escopo: e });
        this.corpo(i.corpo, { ...ctx, escopo: e });
        return false;
      }
      case 'enquanto': {
        if (ctx.montaTela) {
          this.erro(i.ini, i.ini + 5, "closure containing control flow statement cannot be used with result builder 'ViewBuilder'");
          return false;
        }
        const e = new Escopo(ctx.escopo);
        this.condicoes(i.condicoes, ctx, e);
        this.corpo(i.corpo, { ...ctx, escopo: e });
        return false;
      }
      case 'repita': {
        const e = new Escopo(ctx.escopo);
        this.corpo(i.corpo, { ...ctx, escopo: e });
        this.condicaoBooleana(i.c, ctx);
        return false;
      }
    }
  }

  private avisoDeResultadoSemUso(e: Expr, t: Tipo) {
    if (e.k !== 'chamada' || ehVoid(t) || t.k === 'dyn' || (t.k === 'nom' && t.nome === 'Never')) return;
    const r = this.resultado.chamadas.get(e);
    if (!r || r.f.mutating || r.f.decl?.atributos.some(a => a.nome === 'discardableResult')) return;
    if (r.f.nome === 'init') {
      this.aviso(e.ini, e.fim, `result of '${descrever(t)}' initializer is unused`);
      return;
    }
    const rotulos = r.f.params.map(p => `${p.rotulo ?? '_'}:`).join('');
    this.aviso(e.alvo.k === 'membro' ? e.alvo.posNome : e.ini, e.fim, `result of call to '${r.f.nome}(${rotulos})' is unused`);
  }

  /** Cada expressão solta no corpo de tela precisa ser uma tela: `print(...)` ali é `()`, que não é. */
  private conferirTelaNoCorpo(e: Expr, t: Tipo) {
    this.resultado.tipoDe.set(e, t);
    if (t.k === 'dyn') return;
    if (ehVoid(t)) { this.erro(e.ini, e.fim, "'buildExpression' is unavailable: this expression does not conform to 'View'"); return; }
    if (!this.conformaAo(t, 'View')) this.erro(e.ini, e.fim, `type '${descrever(t)}' cannot conform to 'View'`);
  }

  private escolha(i: Extract<Instr, { k: 'escolha' }>, ctx: Contexto): boolean {
    const t = this.expr(i.sujeito, ctx);
    const base = t;
    const info = base.k === 'nom' ? this.tipos.get(base.nome) : undefined;
    const cobertos = new Set<string>();
    let temPadrao = false;
    let todosSaem = true;
    for (const c of i.casos) {
      const e = new Escopo(ctx.escopo);
      if (c.padrao) temPadrao = true;
      for (const p of c.padroes) {
        this.padrao(p, base, { ...ctx, escopo: e }, e);
        if (p.k === 'caso' && (!p.ligacoes || p.ligacoes.every(l => l.k !== 'valor')) && !c.onde) cobertos.add(p.nome);
        if ((p.k === 'curinga' || p.k === 'liga') && !c.onde) temPadrao = true;
        if (p.k === 'valor' && p.e.k === 'bool' && !c.onde) cobertos.add(String(p.e.v));
      }
      if (c.onde) this.condicaoBooleana(c.onde, { ...ctx, escopo: e });
      if (!this.corpo(c.corpo, { ...ctx, escopo: e })) todosSaem = false;
    }
    let exaustivo = temPadrao;
    if (!exaustivo && info?.tipo === 'enum') exaustivo = [...info.casos.keys()].every(k => cobertos.has(k));
    if (!exaustivo && base.k === 'nom' && base.nome === 'Bool') exaustivo = cobertos.has('true') && cobertos.has('false');
    if (!exaustivo && t.k !== 'dyn') this.erro(i.ini, i.ini + 6, 'switch must be exhaustive');
    return exaustivo && todosSaem;
  }

  private padrao(p: Padrao, t: Tipo, ctx: Contexto, e: Escopo) {
    switch (p.k) {
      case 'curinga': return;
      case 'liga': e.vars.set(p.nome, this.novaVar(t, p.mutavel, p.ini, ctx.arquivo, false)); return;
      case 'caso': {
        const base = semOpcional(t);
        const info = base.k === 'nom' ? this.tipos.get(base.nome) : undefined;
        if (!info) return;
        const caso = info.casos.get(p.nome);
        if (!caso) {
          this.erro(p.ini + 1, p.fim, `type '${descrever(base)}' has no member '${p.nome}'`);
          return;
        }
        this.resultado.implicitos.set(p as unknown as Expr, info.nome);
        p.ligacoes?.forEach((l, k) => this.padrao(l, caso.associados[k]?.tipo ?? DYN, ctx, e));
        return;
      }
      case 'valor': {
        const tv = this.expr(p.e, ctx, t);
        if (tv.k === 'nom' && (tv.nome === 'ClosedRange' || tv.nome === 'Range')) return;
        if (!this.cabe(tv, t) && tv.k !== 'dyn' && t.k !== 'dyn') {
          this.erro(p.e.ini, p.e.fim, `expression pattern of type '${descrever(tv)}' cannot match values of type '${descrever(t)}'`);
        }
      }
    }
  }

  private elementoDe(t: Tipo, onde: Expr): Tipo {
    if (t.k === 'dyn') return DYN;
    if (t.k === 'nom') {
      if (['Array', 'Set', 'ClosedRange', 'Range'].includes(t.nome)) return t.args[0] ?? DYN;
      if (t.nome === 'Dictionary') return { k: 'tupla', itens: [t.args[0] ?? DYN, t.args[1] ?? DYN], rotulos: ['key', 'value'] };
      if (t.nome === 'String') return CHARACTER;
    }
    if (t.k === 'opc') {
      this.erro(onde.ini, onde.fim, `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(t.t)}'`);
      return DYN;
    }
    this.erro(onde.ini, onde.fim, `for-in loop requires '${descrever(t)}' to conform to 'Sequence'`);
    return DYN;
  }

  private condicaoBooleana(c: Expr, ctx: Contexto) {
    const t = this.expr(c, ctx, BOOL);
    if (t.k === 'opc') { this.erro(c.ini, c.fim, `optional type '${descrever(t)}' cannot be used as a boolean; test for '!= nil' instead`); return; }
    if (t.k === 'nom' && t.nome === 'Int') { this.erro(c.ini, c.fim, "type 'Int' cannot be used as a boolean; test for '!= 0' instead"); return; }
    if (t.k !== 'dyn' && !(t.k === 'nom' && t.nome === 'Bool')) this.erro(c.ini, c.fim, `cannot convert value of type '${descrever(t)}' to expected condition type 'Bool'`);
  }

  private condicoes(cs: Condicao[], ctx: Contexto, e: Escopo, guarda = false) {
    for (const c of cs) {
      const c2 = { ...ctx, escopo: e };
      if (c.k === 'bool') { this.condicaoBooleana(c.e, c2); continue; }
      let t: Tipo;
      let ini = c.posNome;
      let fim = c.posNome + c.nome.length;
      if (c.valor) {
        t = this.expr(c.valor, c2);
        ini = c.valor.ini;
        fim = c.valor.fim;
      } else {
        const v = ctx.escopo.achar(c.nome);
        if (v) { v.usada = true; t = v.tipo; } else {
          const p = this.propriedadePorNome(c.nome, ctx);
          if (!p) { this.erro(ini, fim, `cannot find '${c.nome}' in scope`); t = DYN; } else t = p.tipo;
        }
      }
      if (t.k !== 'opc' && t.k !== 'dyn' && t.k !== 'nulo') {
        this.erro(c.ini, fim, `initializer for conditional binding must have Optional type, not '${descrever(t)}'`);
      }
      const v = this.novaVar(t.k === 'opc' ? t.t : t, c.mutavel, c.posNome, ctx.arquivo, !ctx.topo || guarda, c.posNome + c.nome.length);
      if (ctx.topo && !guarda) v.local = false;
      e.vars.set(c.nome, v);
    }
  }

  private declaracaoLocal(d: DeclDeVar, ctx: Contexto) {
    let tipo: Tipo | undefined = d.tipo ? this.tipo(d.tipo, [], ctx.tipo) : undefined;
    if (d.atributos.length) {
      const a = d.atributos[0];
      this.erro(a.ini, a.fim, `attribute '${a.nome}' can only be applied to types, functions, or properties`);
    }
    if (d.leitura) {
      const t = tipo ?? DYN;
      this.corpoDeFuncao(d.leitura, { ...ctx, escopo: new Escopo(ctx.escopo), funcao: { ret: t, oQue: 'getter' } }, t, d.fim - 1);
      ctx.escopo.vars.set(d.nome, { ...this.novaVar(t, false, d.posNome, ctx.arquivo, false), usada: true });
      return;
    }
    if (d.valor) {
      tipo = this.conferirValorDeVar(d, tipo, ctx, !!d.tipo);
    } else if (!tipo) {
      this.erro(d.posNome, d.posNome + d.nome.length, 'type annotation missing in pattern');
      tipo = DYN;
    }
    if (ctx.escopo.vars.has(d.nome) && ctx.escopo !== this.topoGlobal) {
      this.erro(d.posNome, d.posNome + d.nome.length, `invalid redeclaration of '${d.nome}'`);
    }
    if (d.nomes) {
      /* \`let (dados, _) = ...\`: cada nome ganha o tipo do item da tupla na mesma posição. */
      d.nomes.forEach((n, k) => {
        if (n.nome === '_') return;
        const t = tipo!.k === 'tupla' ? tipo!.itens[k] ?? DYN : DYN;
        const v = this.novaVar(t, d.mutavel, n.pos, ctx.arquivo, !ctx.topo, n.pos + n.nome.length);
        ctx.escopo.vars.set(n.nome, v);
      });
      return;
    }
    const v = this.novaVar(tipo, d.mutavel, d.posNome, ctx.arquivo, !ctx.topo, d.posNome + d.nome.length);
    v.inicializada = !!d.valor;
    if (d.nome === '_') return;
    ctx.escopo.vars.set(d.nome, v);
  }

  private conferirValorDeVar(d: DeclDeVar, tipo: Tipo | undefined, ctx: Contexto, anotado: boolean): Tipo {
    const valor = d.valor!;
    if (!anotado) {
      if (valor.k === 'nil') { this.erro(valor.ini, valor.fim, "'nil' requires a contextual type"); return DYN; }
      if ((valor.k === 'lista' && !valor.itens.length) || (valor.k === 'dicionario' && !valor.pares.length)) {
        this.erro(valor.ini, valor.fim, 'empty collection literal requires an explicit type');
        return DYN;
      }
      const t = this.expr(valor, ctx);
      if (ehVoid(t) && valor.k === 'chamada') {
        this.aviso(d.posNome, d.posNome + d.nome.length, `constant '${d.nome}' inferred to have type '()', which may be unexpected`);
      }
      return t.k === 'nulo' ? DYN : t;
    }
    const t = this.expr(valor, ctx, tipo);
    this.conferirAtribuivel(valor, t, tipo!, 'init', ctx);
    return tipo!;
  }

  /**
   * O valor do tipo `t` pode ir para `esperado`? As mensagens mudam com o
   * lugar: "to specified type" na declaração, "to expected argument type" no
   * argumento, "to return type" no `return`, "assign value of type" na
   * atribuição.
   */
  private conferirAtribuivel(e: Expr, t: Tipo, esperado: Tipo, onde: 'init' | 'arg' | 'return' | 'atrib', ctx: Contexto): boolean {
    void ctx;
    if (this.cabe(t, esperado)) return true;
    if (t.k === 'dyn' || esperado.k === 'dyn') return true;
    const d = descrever(esperado);
    if (t.k === 'nulo') {
      const m = onde === 'init' ? `'nil' cannot initialize specified type '${d}'`
        : onde === 'arg' ? `'nil' is not compatible with expected argument type '${d}'`
          : onde === 'return' ? `'nil' is incompatible with return type '${d}'`
            : `'nil' cannot be assigned to type '${d}'`;
      this.erro(e.ini, e.fim, m);
      return false;
    }
    if (t.k === 'opc' && this.cabe(t.t, esperado)) {
      this.erro(e.ini, e.fim, `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(t.t)}'`);
      return false;
    }
    if (esperado.k === 'nom' && this.ehProtocolo(esperado.nome) && t.k === 'nom') {
      const m = onde === 'arg' ? `argument type '${descrever(t)}' does not conform to expected type '${d}'`
        : `value of type '${descrever(t)}' does not conform to specified type '${d}'`;
      this.erro(e.ini, e.fim, m);
      return false;
    }
    /* O valor de um @State passado onde se espera a ligação: o compilador diz
       o nome da variável e manda usar o "wrapper", que é o $. */
    if (onde === 'arg' && e.k === 'nome' && esperado.k === 'nom' && esperado.nome === 'Binding' && esperado.args.length === 1 && this.cabe(t, esperado.args[0])) {
      this.erro(e.ini, e.fim, `cannot convert value '${e.nome}' of type '${descrever(t)}' to expected type '${d}', use wrapper instead`);
      return false;
    }
    const dt = descrever(t);
    const m = onde === 'init' ? `cannot convert value of type '${dt}' to specified type '${d}'`
      : onde === 'arg' ? `cannot convert value of type '${dt}' to expected argument type '${d}'`
        : onde === 'return' ? `cannot convert return expression of type '${dt}' to return type '${d}'`
          : `cannot assign value of type '${dt}' to type '${d}'`;
    this.erro(e.ini, e.fim, m);
    return false;
  }

  /* ── atribuição e mutabilidade ── */

  /**
   * O alvo pode mudar? Devolve o motivo do `swiftc` quando não pode: "'x' is
   * a 'let' constant", "'self' is immutable", "'nome' is a get-only property".
   * A estrutura é valor: mudar `p.x` é mudar `p`, e por isso `let p` trava o
   * campo. A classe é referência: `let c` trava o nome, e não o objeto.
   */
  private mutabilidade(e: Expr, ctx: Contexto, marcar = true): { ok: true } | { ok: false; motivo: string; ini: number; fim: number } {
    switch (e.k) {
      case 'nome': {
        const v = ctx.escopo.achar(e.nome);
        if (v) {
          if (marcar) v.mutada = true;
          if (!v.mutavel && !(ctx.emInit && false)) return { ok: false, motivo: `'${e.nome}' is a 'let' constant`, ini: e.ini, fim: e.fim };
          return { ok: true };
        }
        const p = this.propriedadePorNome(e.nome, ctx);
        if (p) return this.mutabilidadeDaProp(p.prop, { k: 'self', ini: e.ini, fim: e.ini } as Expr, ctx, e.ini, e.fim, marcar);
        return { ok: true };
      }
      case 'membro': {
        const tb = this.expr(e.alvo, ctx);
        const base = tb.k === 'meta' ? tb.t : tb;
        const p = this.propDe(base, e.nome, tb.k === 'meta');
        if (!p) return { ok: true };
        return this.mutabilidadeDaProp(p.prop, e.alvo, ctx, e.posNome, e.fim, marcar);
      }
      case 'indice': {
        const r = this.mutabilidade(e.alvo, ctx, marcar);
        if (!r.ok) return { ...r, motivo: r.motivo, ini: e.alvo.ini, fim: e.alvo.fim };
        return r;
      }
      case 'self':
        if (!ctx.selfMutavel) return { ok: false, motivo: "'self' is immutable", ini: e.ini, fim: e.fim };
        return { ok: true };
      case 'forca': case 'liga': case 'cadeia': return this.mutabilidade(e.e, ctx, marcar);
      default: return { ok: true };
    }
  }

  private mutabilidadeDaProp(p: PropInfo, alvo: Expr, ctx: Contexto, ini: number, fim: number, marcar: boolean): { ok: true } | { ok: false; motivo: string; ini: number; fim: number } {
    /* O `@State` e o `@Binding` mudam sem mudar a estrutura: o valor mora fora dela. */
    if (p.envoltorio === 'State' || p.envoltorio === 'Binding' || p.envoltorio === 'Bindable' || p.envoltorio === 'AppStorage') return { ok: true };
    if (!p.mutavel) {
      if (ctx.emInit && alvo.k === 'self' && p.dono === ctx.tipo && p.armazenada) return { ok: true };
      return { ok: false, motivo: `'${p.nome}' is a 'let' constant`, ini, fim };
    }
    if (!p.escrevivel) return { ok: false, motivo: `'${p.nome}' is a get-only property`, ini, fim };
    if (p.dono.tipo === 'class') {
      if (alvo.k !== 'self') this.mutabilidade(alvo, ctx, false);
      return { ok: true };
    }
    if (p.estatica) return { ok: true };
    const r = this.mutabilidade(alvo, ctx, marcar);
    if (!r.ok) return { ok: false, motivo: r.motivo, ini, fim };
    return r;
  }

  private atribuicao(i: Extract<Instr, { k: 'atrib' }>, ctx: Contexto) {
    const composto = i.op !== '=';
    if (i.alvo.k === 'nome' && i.alvo.nome === '_') { this.expr(i.valor, ctx); return; }
    const alvoT = this.expr(i.alvo, ctx, undefined, composto);
    const m = this.mutabilidade(i.alvo, ctx);
    if (!m.ok) {
      const tipoDeAlvo = i.alvo.k === 'nome' && ctx.escopo.achar(i.alvo.nome) ? 'value' : i.alvo.k === 'indice' ? 'subscript' : 'property';
      const msg = composto ? `left side of mutating operator isn't mutable: ${m.motivo}`
        : tipoDeAlvo === 'subscript' ? `cannot assign through subscript: ${m.motivo}`
          : `cannot assign to ${tipoDeAlvo}: ${m.motivo}`;
      /* O `swiftc` aponta o operador no `+=`, e o alvo no `=`. */
      if (composto) this.erro(i.posOp, i.posOp + i.op.length, msg);
      else this.erro(m.ini, m.fim, msg);
    }
    if (!composto) {
      const t = this.expr(i.valor, ctx, alvoT);
      this.conferirAtribuivel(i.valor, t, alvoT, 'atrib', ctx);
      return;
    }
    const op = i.op.slice(0, -1);
    const tv = this.expr(i.valor, ctx, alvoT.k === 'nom' && alvoT.nome === 'Double' ? DOUBLE : undefined);
    this.operacaoAritmetica(op + '=', alvoT, tv, i.posOp, i.alvo, i.valor);
  }

  /* ── expressões ── */

  expr(e: Expr, ctx: Contexto, esperado?: Tipo, leitura = true): Tipo {
    const t = this.exprSemGuardar(e, ctx.raiz === undefined ? { ...ctx, raiz: e.ini } : ctx, esperado, leitura);
    this.resultado.tipoDe.set(e, t);
    return t;
  }

  private exprSemGuardar(e: Expr, ctx: Contexto, esperado: Tipo | undefined, leitura: boolean): Tipo {
    switch (e.k) {
      case 'int': {
        const alvo = esperado ? semOpcional(esperado) : undefined;
        if (alvo?.k === 'nom' && alvo.nome === 'Double') { this.resultado.comoDouble.add(e); return DOUBLE; }
        if (alvo?.k === 'nom' && alvo.nome === 'UInt64') return alvo;
        return INT;
      }
      case 'double': return DOUBLE;
      case 'bool': return BOOL;
      case 'nil': return NULO;
      case 'texto': {
        for (const p of e.partes) {
          if (typeof p === 'string') continue;
          const t = this.expr(p, ctx);
          if (t.k === 'opc') this.aviso(p.ini, p.fim, 'string interpolation produces a debug description for an optional value; did you mean to make this explicit?');
        }
        const alvo = esperado ? semOpcional(esperado) : undefined;
        if (alvo?.k === 'nom' && alvo.nome === 'Character' && e.partes.length === 1 && typeof e.partes[0] === 'string' && [...e.partes[0]].length === 1) return CHARACTER;
        return STRING;
      }
      case 'nome': return this.nome(e, ctx, leitura);
      case 'self': {
        if (!ctx.tipo) { this.erro(e.ini, e.fim, "cannot find 'self' in scope"); return DYN; }
        return ctx.estatico ? { k: 'meta', t: this.tipoDe(ctx.tipo) } : this.tipoDe(ctx.tipo);
      }
      case 'super': return ctx.tipo?.mae ? nom(ctx.tipo.mae) : DYN;
      case 'membro': return this.membro(e, ctx);
      case 'implicito': return this.implicito(e, ctx, esperado);
      case 'chamada': return this.chamada(e, ctx, esperado);
      case 'indice': return this.indice(e, ctx);
      case 'unario': {
        if (e.op === '!') {
          const t = this.expr(e.e, ctx, BOOL);
          if (t.k !== 'dyn' && !(t.k === 'nom' && t.nome === 'Bool')) this.erro(e.ini, e.ini + 1, `cannot convert value of type '${descrever(t)}' to expected argument type 'Bool'`);
          return BOOL;
        }
        const t = this.expr(e.e, ctx, esperado);
        if (t.k === 'opc') this.erro(e.e.ini, e.e.fim, `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(t.t)}'`);
        return t;
      }
      case 'forca': {
        const t = this.expr(e.e, ctx);
        if (t.k === 'dyn') return DYN;
        if (t.k !== 'opc') {
          this.erro(e.fim - 1, e.fim, `cannot force unwrap value of non-optional type '${descrever(t)}'`);
          return t;
        }
        return t.t;
      }
      case 'liga': {
        const t = this.expr(e.e, ctx);
        if (t.k === 'dyn') return DYN;
        if (t.k !== 'opc') {
          this.erro(e.fim - 1, e.fim, `cannot use optional chaining on non-optional value of type '${descrever(t)}'`);
          return t;
        }
        return t.t;
      }
      case 'cadeia': {
        const t = this.expr(e.e, ctx);
        if (t.k === 'dyn' || t.k === 'opc') return t;
        return opc(t);
      }
      case 'binario': return this.binario(e, ctx, esperado);
      case 'ternario': {
        this.condicaoBooleana(e.c, ctx);
        const a = this.expr(e.a, ctx, esperado);
        const b = this.expr(e.b, ctx, esperado ?? (a.k !== 'nulo' ? a : undefined));
        if (a.k === 'nulo') return b.k === 'opc' ? b : opc(b);
        if (b.k === 'nulo') return a.k === 'opc' ? a : opc(a);
        if (!this.cabe(b, a) && !this.cabe(a, b)) {
          this.erro(e.b.ini, e.b.fim, `result values in '? :' expression have mismatching types '${descrever(a)}' and '${descrever(b)}'`);
        }
        return a;
      }
      case 'eh': {
        this.expr(e.e, ctx);
        this.tipo(e.tipo, [], ctx.tipo);
        return BOOL;
      }
      case 'como': {
        const t = this.expr(e.e, ctx);
        const alvo = this.tipo(e.tipo, [], ctx.tipo);
        if (e.modo === '?') return opc(alvo);
        if (e.modo === '' && !this.cabe(t, alvo)) {
          this.erro(e.ini, e.fim, `cannot convert value of type '${descrever(t)}' to type '${descrever(alvo)}' in coercion`);
        }
        return alvo;
      }
      case 'fecho': return this.fecho(e, ctx, esperado && semOpcional(esperado).k === 'fun' ? semOpcional(esperado) as Extract<Tipo, { k: 'fun' }> : undefined);
      case 'lista': {
        const alvo = esperado ? semOpcional(esperado) : undefined;
        /* \`[.alert, .sound]\`: o conjunto de opções se escreve como lista, e cada item é do próprio tipo. */
        if (alvo?.k === 'nom' && alvo.nome !== 'Array' && alvo.nome !== 'Set' && this.conformaAo(alvo, 'ExpressibleByArrayLiteral')) {
          for (const it of e.itens) this.expr(it, ctx, alvo);
          return alvo;
        }
        const el = alvo?.k === 'nom' && (alvo.nome === 'Array' || alvo.nome === 'Set') ? alvo.args[0] : undefined;
        if (!e.itens.length) {
          if (!el) { this.erro(e.ini, e.fim, 'empty collection literal requires an explicit type'); return DYN; }
          return alvo!;
        }
        let tipoEl: Tipo | undefined = el;
        for (const it of e.itens) {
          const t = this.expr(it, ctx, tipoEl);
          if (!tipoEl) { tipoEl = t; continue; }
          if (el) {
            if (!this.cabe(t, el) && t.k !== 'dyn') {
              this.erro(it.ini, it.fim, t.k === 'opc' && this.cabe(t.t, el)
                ? `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(t.t)}'`
                : `cannot convert value of type '${descrever(t)}' to expected element type '${descrever(el)}'`);
            }
          } else if (!this.cabe(t, tipoEl)) {
            if (tipoEl.k === 'nom' && tipoEl.nome === 'Int' && t.k === 'nom' && t.nome === 'Double') { tipoEl = DOUBLE; continue; }
            this.erro(e.ini, e.fim, 'heterogeneous collection literal could only be inferred to \'[Any]\'; add explicit type annotation if this is intentional');
            return lista(ANY);
          }
        }
        if (tipoEl && tipoEl.k === 'nom' && tipoEl.nome === 'Double') for (const it of e.itens) if (it.k === 'int') this.resultado.comoDouble.add(it);
        if (alvo?.k === 'nom' && alvo.nome === 'Set') return alvo;
        return lista(tipoEl ?? DYN);
      }
      case 'dicionario': {
        const alvo = esperado ? semOpcional(esperado) : undefined;
        const [kc, kv] = alvo?.k === 'nom' && alvo.nome === 'Dictionary' ? alvo.args : [undefined, undefined];
        if (!e.pares.length) {
          if (!kc) { this.erro(e.ini, e.fim, 'empty collection literal requires an explicit type'); return DYN; }
          return alvo!;
        }
        let tc = kc;
        let tv = kv;
        for (const [c, v] of e.pares) {
          const a = this.expr(c, ctx, tc);
          const b = this.expr(v, ctx, tv);
          if (kc && !this.cabe(a, kc)) this.erro(c.ini, c.fim, `cannot convert value of type '${descrever(a)}' to expected dictionary key type '${descrever(kc)}'`);
          if (kv && !this.cabe(b, kv)) this.erro(v.ini, v.fim, `cannot convert value of type '${descrever(b)}' to expected dictionary value type '${descrever(kv)}'`);
          tc = tc ?? a;
          tv = tv ?? b;
        }
        return dicionario(tc ?? DYN, tv ?? DYN);
      }
      case 'tupla': {
        const alvo = esperado?.k === 'tupla' ? esperado : undefined;
        return { k: 'tupla', itens: e.itens.map((a, k) => this.expr(a.e, ctx, alvo?.itens[k])), rotulos: e.itens.map(a => a.rotulo ?? null) };
      }
      case 'caminho': return nom('KeyPath', [DYN, DYN]);
      case 'endereco': {
        const t = this.expr(e.e, ctx);
        return t;
      }
      case 'tipo': return { k: 'meta', t: this.tipo(e.tipo, [], ctx.tipo) };
      case 'tente': {
        const marca = { modo: e.modo, achou: false, ini: e.ini };
        const t = this.expr(e.e, { ...ctx, marcaTry: marca }, e.modo === '?' && esperado ? semOpcional(esperado) : esperado, leitura);
        if (!marca.achou) this.aviso(e.ini, e.ini + 3 + e.modo.length, `no calls to throwing functions occur within 'try' expression`);
        if (e.modo === '?') return t.k === 'opc' || t.k === 'dyn' ? t : opc(t);
        return t;
      }
      case 'espere': {
        const marca = { achou: false };
        const t = this.expr(e.e, { ...ctx, marcaAwait: marca }, esperado, leitura);
        if (!marca.achou) this.aviso(e.ini, e.ini + 5, `no 'async' operations occur within 'await' expression`);
        return t;
      }
    }
  }

  /**
   * A chamada de uma função que lança ou que espera precisa da marca, e de um
   * lugar que aceite o que ela faz. As mensagens são as do \`swiftc\`.
   */
  private conferirMarcas(e: Expr, ctx: Contexto, lanca: boolean, assincrona: boolean) {
    if (assincrona) {
      if (!ctx.marcaAwait) this.erro(ctx.raiz ?? e.ini, e.fim, "expression is 'async' but is not marked with 'await'");
      else {
        ctx.marcaAwait.achou = true;
        if (!ctx.podeEsperar) this.erro(e.ini, e.fim, "'async' call in a function that does not support concurrency");
      }
    }
    if (lanca) {
      if (!ctx.marcaTry) this.erro(e.ini, e.fim, "call can throw but is not marked with 'try'");
      else {
        ctx.marcaTry.achou = true;
        if (ctx.marcaTry.modo === '' && !ctx.podeLancar) this.erro(ctx.marcaTry.ini, e.fim, 'errors thrown from here are not handled');
      }
    }
  }

  private nome(e: Extract<Expr, { k: 'nome' }>, ctx: Contexto, leitura: boolean): Tipo {
    if (/^[-+*/%<>=!]+$/.test(e.nome)) return DYN;
    if (e.nome.startsWith('$') && !/^\$\d+$/.test(e.nome)) {
      /* `$contador`: a ligação do `@State`, que o filho recebe para mudar o valor do pai. */
      const p = this.propriedadePorNome(e.nome.slice(1), ctx);
      if (p && (p.prop.envoltorio === 'State' || p.prop.envoltorio === 'Binding' || p.prop.envoltorio === 'Bindable')) {
        if (p.prop.envoltorio === 'Bindable') return nom('Bindable', [p.tipo]);
        return nom('Binding', [p.tipo]);
      }
      if (p) {
        this.erro(e.ini, e.fim, `cannot find '${e.nome}' in scope`);
        return DYN;
      }
    }
    const v = ctx.escopo.achar(e.nome);
    if (v) {
      if (leitura) v.usada = true;
      return v.tipo;
    }
    const p = this.propriedadePorNome(e.nome, ctx);
    if (p) {
      if (!p.prop.estatica && ctx.estatico) {
        this.erro(e.ini, e.fim, `instance member '${e.nome}' cannot be used on type '${ctx.tipo!.nome}'`);
      }
      return p.tipo;
    }
    if (ctx.tipo) {
      const ms = this.metodosDe(ctx.tipo, e.nome);
      if (ms.length) return { k: 'fun', params: ms[0].params.map(x => x.tipo), ret: ms[0].ret };
    }
    const g = this.globais.get(e.nome);
    if (g?.length) return { k: 'fun', params: g[0].params.map(x => x.tipo), ret: g[0].ret };
    const t = this.acharTipo(e.nome, ctx);
    if (t) return { k: 'meta', t: nom(t.nome, e.argsDeTipo ? e.argsDeTipo.map(x => this.tipo(x, [], ctx.tipo)) : t.genericos.map(() => DYN)) };
    this.erro(e.ini, e.fim, `cannot find '${e.nome}' in scope`);
    return DYN;
  }

  private acharTipo(nome: string, ctx: Contexto): InfoDeTipo | undefined {
    if (ctx.tipo && this.tipos.has(`${ctx.tipo.nome}.${nome}`)) return this.tipos.get(`${ctx.tipo.nome}.${nome}`);
    const t = this.tipos.get(nome);
    return t && this.visivel(t) ? t : undefined;
  }

  /** O tipo de um módulo só se enxerga no arquivo que o importa; o do Swift, sempre. */
  private visivel(t: InfoDeTipo): boolean {
    const arq = this.arquivoAtual;
    if (!arq || arq.biblioteca || t.modulo === 'Swift' || t.modulo === 'clube') return true;
    const importa = (m: string) => arq.importacoes.some(i => i.modulo === m);
    if (t.modulo === 'SwiftUI') return importa('SwiftUI');
    /* O SwiftUI traz o Foundation junto; os outros módulos, só quem os importa. */
    if (t.modulo === 'Foundation') return importa('Foundation') || importa('SwiftUI');
    return importa(t.modulo);
  }

  private propriedadePorNome(nome: string, ctx: Contexto): { prop: PropInfo; tipo: Tipo } | undefined {
    if (!ctx.tipo) return undefined;
    const p = this.propDe(this.tipoDe(ctx.tipo), nome, ctx.estatico);
    if (p) return p;
    if (ctx.estatico) return undefined;
    return this.propDe(this.tipoDe(ctx.tipo), nome, true);
  }

  /** A propriedade de um tipo, com os genéricos do tipo já trocados: `first` de `[Membro]` é `Membro?`. */
  private propDe(t: Tipo, nome: string, estatica = false): { prop: PropInfo; tipo: Tipo } | undefined {
    if (t.k === 'some') t = nom(t.p);
    if (t.k !== 'nom') return undefined;
    for (let c: InfoDeTipo | undefined = this.tipos.get(t.nome); c; c = c.mae ? this.tipos.get(c.mae) : undefined) {
      const p = c.props.get(nome);
      if (p && p.estatica === estatica) {
        const s = new Map<string, Tipo>();
        c.genericos.forEach((g, i) => s.set(g, t.k === 'nom' && t.nome === c!.nome ? t.args[i] ?? DYN : DYN));
        return { prop: p, tipo: substituir(p.tipo, s) };
      }
      for (const proto of this.protocolosDe(c)) {
        const pp = this.tipos.get(proto)?.props.get(nome);
        if (pp && pp.estatica === estatica) return { prop: pp, tipo: pp.tipo };
      }
    }
    return undefined;
  }

  private protocolosDe(c: InfoDeTipo): string[] {
    const r: string[] = [];
    const ver = (ps: Iterable<string>) => {
      for (const p of ps) {
        if (r.includes(p)) continue;
        r.push(p);
        const tp = this.tipos.get(p);
        if (tp) ver(tp.protocolos);
      }
    };
    ver(c.protocolos);
    if (c.tipo === 'protocol') ver([c.nome]);
    return r;
  }

  metodosDe(c: InfoDeTipo, nome: string, estatico?: boolean): FuncInfo[] {
    const r: FuncInfo[] = [];
    for (let x: InfoDeTipo | undefined = c; x; x = x.mae ? this.tipos.get(x.mae) : undefined) {
      for (const f of x.metodos.get(nome) ?? []) if (estatico === undefined || f.estatico === estatico) r.push(f);
      for (const proto of this.protocolosDe(x)) {
        for (const f of this.tipos.get(proto)?.metodos.get(nome) ?? []) {
          if ((estatico === undefined || f.estatico === estatico) && !r.some(g => g.params.length === f.params.length && g.params.every((p, i) => p.rotulo === f.params[i].rotulo))) r.push(f);
        }
      }
    }
    return r;
  }

  private membro(e: Extract<Expr, { k: 'membro' }>, ctx: Contexto): Tipo {
    const tb = this.expr(e.alvo, ctx);
    if (tb.k === 'dyn') return DYN;
    if (tb.k === 'opc') {
      this.erro(e.alvo.ini, e.alvo.fim, `value of optional type '${descrever(tb)}' must be unwrapped to refer to member '${e.nome}' of wrapped base type '${descrever(tb.t)}'`);
      return DYN;
    }
    /* \`[Feriado].self\` se lê como uma lista com o tipo dentro: é o tipo da lista. */
    if (e.nome === 'self' && tb.k === 'nom' && tb.nome === 'Array' && tb.args[0]?.k === 'meta' && e.alvo.k === 'lista' && e.alvo.itens.length === 1) {
      return { k: 'meta', t: lista(tb.args[0].t) };
    }
    if (tb.k === 'meta') {
      const base = tb.t;
      if (base.k !== 'nom') return DYN;
      const info = this.tipos.get(base.nome);
      if (!info) return DYN;
      if (info.casos.has(e.nome)) {
        const c = info.casos.get(e.nome)!;
        if (c.associados.length) return { k: 'fun', params: c.associados.map(a => a.tipo), ret: base };
        return base;
      }
      const p = this.propDe(base, e.nome, true);
      if (p) return p.tipo;
      if (e.nome === 'init') return { k: 'meta', t: base };
      if (e.nome === 'self') return tb;
      const ms = this.metodosDe(info, e.nome, true);
      if (ms.length) return { k: 'fun', params: ms[0].params.map(x => x.tipo), ret: ms[0].ret };
      if (this.propDe(base, e.nome, false)) {
        this.erro(e.posNome, e.fim, `instance member '${e.nome}' cannot be used on type '${descrever(base)}'`);
        return DYN;
      }
      this.erro(e.posNome, e.fim, `type '${descrever(base)}' has no member '${e.nome}'`);
      return DYN;
    }
    if (tb.k === 'tupla') {
      const k = /^\d+$/.test(e.nome) ? Number(e.nome) : tb.rotulos.indexOf(e.nome);
      if (k >= 0 && k < tb.itens.length) return tb.itens[k];
      this.erro(e.posNome, e.fim, `value of tuple type '${descrever(tb)}' has no member '${e.nome}'`);
      return DYN;
    }
    if (tb.k === 'nom' && (tb.nome === 'Binding' || tb.nome === 'Bindable')) {
      const dentro = tb.args[0] ?? DYN;
      if (e.nome === 'wrappedValue') return dentro;
      /* `$modelo.nome`: a ligação de um campo, pelo membro dinâmico da ligação. */
      const p = this.propDe(dentro, e.nome);
      if (p) return nom('Binding', [p.tipo]);
    }
    const p = this.propDe(tb, e.nome);
    if (p) return p.tipo;
    const info = tb.k === 'nom' ? this.tipos.get(tb.nome) : tb.k === 'some' ? this.tipos.get(tb.p) : undefined;
    if (info) {
      const ms = this.metodosDe(info, e.nome, false);
      if (ms.length) return { k: 'fun', params: ms[0].params.map(x => x.tipo), ret: ms[0].ret };
    }
    this.membroQueNaoExiste(tb, e.nome, e.posNome, e.fim);
    return DYN;
  }

  private membroQueNaoExiste(t: Tipo, nome: string, ini: number, fim: number) {
    if (t.k === 'nom' && this.tipos.get(t.nome)?.biblioteca && MEMBROS_REAIS.has(nome)) {
      this.erro(ini, fim, `O simulador de Swift não tem '${nome}' em '${descrever(t)}'. Ele existe no Swift de verdade, mas esta vereda não usa.`);
      return;
    }
    this.erro(ini, fim, `value of type '${descrever(t)}' has no member '${nome}'`);
  }

  private implicito(e: Extract<Expr, { k: 'implicito' }>, ctx: Contexto, esperado: Tipo | undefined): Tipo {
    void ctx;
    const base = esperado ? semOpcional(esperado) : undefined;
    const nomeBase = base?.k === 'nom' ? base.nome : base?.k === 'some' ? base.p : undefined;
    if (!nomeBase) {
      if (base?.k === 'dyn' || base?.k === 'var') return DYN;
      this.erro(e.ini, e.fim, `cannot infer contextual base in reference to member '${e.nome}'`);
      return DYN;
    }
    const info = this.tipos.get(nomeBase);
    if (!info) return DYN;
    this.resultado.implicitos.set(e, info.nome);
    if (info.casos.has(e.nome)) {
      const c = info.casos.get(e.nome)!;
      if (c.associados.length) return { k: 'fun', params: c.associados.map(a => a.tipo), ret: base! };
      return nom(info.nome);
    }
    const p = this.propDe(nom(info.nome), e.nome, true);
    if (p) return p.tipo;
    if (this.metodosDe(info, e.nome, true).length || e.nome === 'init') return DYN;
    this.erro(e.ini + 1, e.fim, `type '${descrever(base!)}' has no member '${e.nome}'`);
    return DYN;
  }

  private indice(e: Extract<Expr, { k: 'indice' }>, ctx: Contexto): Tipo {
    const t0 = this.expr(e.alvo, ctx);
    if (t0.k === 'nom' && t0.nome === 'Binding') {
      /* `$presentes[i]`: a ligação de um item, pela ligação da lista. */
      const dentro = t0.args[0] ?? DYN;
      if (dentro.k === 'nom' && dentro.nome === 'Array') {
        for (const a of e.args) this.expr(a.e, ctx, INT);
        return nom('Binding', [dentro.args[0] ?? DYN]);
      }
    }
    const t = t0;
    if (t.k === 'dyn') { for (const a of e.args) this.expr(a.e, ctx); return DYN; }
    if (t.k === 'opc') {
      this.erro(e.alvo.ini, e.alvo.fim, `value of optional type '${descrever(t)}' must be unwrapped to refer to member 'subscript' of wrapped base type '${descrever(t.t)}'`);
      return DYN;
    }
    if (t.k === 'nom' && t.nome === 'Array') {
      const a = e.args[0];
      if (a) {
        const ti = this.expr(a.e, ctx, INT);
        if (ti.k === 'nom' && (ti.nome === 'Range' || ti.nome === 'ClosedRange')) return t;
        this.conferirAtribuivel(a.e, ti, INT, 'arg', ctx);
      }
      return t.args[0] ?? DYN;
    }
    if (t.k === 'nom' && t.nome === 'Dictionary') {
      const a = e.args[0];
      if (a) {
        const tc = this.expr(a.e, ctx, t.args[0]);
        this.conferirAtribuivel(a.e, tc, t.args[0] ?? DYN, 'arg', ctx);
        if (e.args[1]?.rotulo === 'default') {
          this.expr(e.args[1].e, ctx, t.args[1]);
          return t.args[1] ?? DYN;
        }
      }
      return opc(t.args[1] ?? DYN);
    }
    if (t.k === 'nom' && t.nome === 'String') {
      for (const a of e.args) this.expr(a.e, ctx);
      this.erro(e.ini, e.fim, "'subscript(_:)' is unavailable: cannot subscript String with an Int, use a String.Index instead.");
      return DYN;
    }
    for (const a of e.args) this.expr(a.e, ctx);
    this.erro(e.ini, e.fim, `value of type '${descrever(t)}' has no subscripts`);
    return DYN;
  }

  /* ── operadores ── */

  private binario(e: Extract<Expr, { k: 'binario' }>, ctx: Contexto, esperado: Tipo | undefined): Tipo {
    const op = e.op;
    if (op === '&&' || op === '||') {
      this.condicaoBooleana(e.a, ctx);
      this.condicaoBooleana(e.b, ctx);
      return BOOL;
    }
    if (op === '??') {
      const a = this.expr(e.a, ctx, esperado ? opc(semOpcional(esperado)) : undefined);
      if (a.k === 'dyn') { this.expr(e.b, ctx, esperado); return DYN; }
      if (a.k !== 'opc') {
        this.aviso(e.posOp, e.posOp + 2, `left side of nil coalescing operator '??' has non-optional type '${descrever(a)}', so the right side is never used`);
        this.expr(e.b, ctx, a);
        return a;
      }
      const b = this.expr(e.b, ctx, a.t);
      if (b.k === 'opc' || b.k === 'nulo') return a;
      if (!this.cabe(b, a.t) && b.k !== 'dyn') {
        this.erro(e.b.ini, e.b.fim, `cannot convert value of type '${descrever(b)}' to expected argument type '${descrever(a.t)}'`);
      }
      return a.t;
    }
    if (op === '...' || op === '..<') {
      const a = this.expr(e.a, ctx);
      const b = this.expr(e.b, ctx, a.k === 'nom' && a.nome === 'Double' ? DOUBLE : undefined);
      const base = a.k === 'dyn' ? b : a;
      return nom(op === '...' ? 'ClosedRange' : 'Range', [base]);
    }
    if (op === '===' || op === '!==') {
      this.expr(e.a, ctx);
      this.expr(e.b, ctx);
      return BOOL;
    }
    /* O literal se ajusta ao outro lado: `preco * 2` com `preco: Double` é `Double`. */
    let a = this.expr(e.a, ctx, e.b.k === 'double' ? DOUBLE : undefined);
    /* \`largura == .regular\`: o membro implícito toma a base do outro lado. */
    const b = this.expr(e.b, ctx, e.b.k === 'implicito' ? a : a.k === 'nom' && a.nome === 'Double' ? DOUBLE : a.k === 'opc' && semOpcional(a).k === 'nom' && (semOpcional(a) as { nome: string }).nome === 'Double' ? DOUBLE : undefined);
    if (e.a.k === 'int' && b.k === 'nom' && b.nome === 'Double') { this.resultado.comoDouble.add(e.a); a = DOUBLE; }
    if (COMPARACOES.has(op)) {
      if (a.k === 'dyn' || b.k === 'dyn') return BOOL;
      if (op === '==' || op === '!=') {
        if (a.k === 'nulo' || b.k === 'nulo') {
          const outro = a.k === 'nulo' ? b : a;
          if (outro.k !== 'opc' && outro.k !== 'nulo') {
            this.aviso(e.posOp, e.posOp + 2, `comparing non-optional value of type '${descrever(outro)}' to 'nil' always returns ${op === '==' ? 'false' : 'true'}`);
          }
          return BOOL;
        }
        const ba = semOpcional(a);
        const bb = semOpcional(b);
        if ((this.cabe(bb, ba) || this.cabe(ba, bb)) && this.conformaAo(ba, 'Equatable')) return BOOL;
      } else {
        if (a.k === 'opc' || b.k === 'opc') {
          const o = a.k === 'opc' ? e.a : e.b;
          const t = a.k === 'opc' ? a : b;
          this.erro(o.ini, o.fim, `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(semOpcional(t))}'`);
          return BOOL;
        }
        if (iguais(a, b) && this.conformaAo(a, 'Comparable')) return BOOL;
      }
      this.erroDeOperador(op, a, b, e.posOp);
      return BOOL;
    }
    return this.operacaoAritmetica(op, a, b, e.posOp, e.a, e.b);
  }

  private erroDeOperador(op: string, a: Tipo, b: Tipo, pos: number) {
    if (iguais(a, b)) this.erro(pos, pos + op.length, `binary operator '${op}' cannot be applied to two '${descrever(a)}' operands`);
    else this.erro(pos, pos + op.length, `binary operator '${op}' cannot be applied to operands of type '${descrever(a)}' and '${descrever(b)}'`);
  }

  private operacaoAritmetica(op: string, a: Tipo, b: Tipo, pos: number, ea: Expr, eb: Expr): Tipo {
    if (a.k === 'dyn' || b.k === 'dyn') return a.k === 'dyn' ? b : a;
    const base = op.replace('=', '');
    if (!OPERADORES_ARITMETICOS.has(base)) return DYN;
    if (a.k === 'opc' || b.k === 'opc') {
      const o = a.k === 'opc' ? ea : eb;
      const t = (a.k === 'opc' ? a : b) as Extract<Tipo, { k: 'opc' }>;
      this.erro(o.ini, o.fim, `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(t.t)}'`);
      return t.t;
    }
    if (a.k === 'nom' && b.k === 'nom' && a.nome === b.nome) {
      if ((a.nome === 'Int' || a.nome === 'Double')) {
        if (base === '%' && a.nome === 'Double') {
          this.erro(pos, pos + op.length, "'%' is unavailable: For floating point numbers use truncatingRemainder instead");
          return a;
        }
        return a;
      }
      if (base === '+' && (a.nome === 'String' || a.nome === 'Array')) {
        if (a.nome === 'Array' && !iguais(a, b)) { this.erroDeOperador(op, a, b, pos); return a; }
        return a;
      }
    }
    if (op === '+=' && a.k === 'nom' && a.nome === 'Array' && b.k === 'nom' && b.nome === 'Array') return a;
    if (op.endsWith('=') && op !== '==') {
      this.erroDeOperador(op, a, b, pos);
      return a;
    }
    this.erroDeOperador(op, a, b, pos);
    return a;
  }

  /* ── funções anônimas ── */

  private fecho(e: Extract<Expr, { k: 'fecho' }>, ctx: Contexto, esperado: Extract<Tipo, { k: 'fun' }> | undefined): Tipo {
    const escopo = new Escopo(ctx.escopo);
    const params: Tipo[] = [];
    if (e.params) {
      e.params.forEach((p, k) => {
        const t = p.tipo ? this.tipo(p.tipo, [], ctx.tipo) : esperado?.params[k] ?? DYN;
        params.push(t);
        if (p.nome !== '_') escopo.vars.set(p.nome, { ...this.novaVar(t, false, p.ini, ctx.arquivo, false), usada: true });
      });
      if (esperado && esperado.params.length !== e.params.length && esperado.params.length > 0) {
        const n = esperado.params.length;
        this.erro(e.ini, e.fim, `contextual closure type '${descrever(esperado)}' expects ${n} argument${n === 1 ? '' : 's'}, but ${e.params.length} ${e.params.length === 1 ? 'was' : 'were'} used in closure body`);
      }
    } else if (esperado) {
      esperado.params.forEach((t, k) => {
        params.push(t);
        escopo.vars.set(`$${k}`, { ...this.novaVar(t, false, e.ini, ctx.arquivo, false), usada: true });
      });
    } else {
      for (let k = 0; k < 4; k++) escopo.vars.set(`$${k}`, { ...this.novaVar(DYN, false, e.ini, ctx.arquivo, false), usada: true });
    }
    const retAnotado = e.ret ? this.tipo(e.ret, [], ctx.tipo) : undefined;
    const retEsperado = retAnotado ?? (esperado && esperado.ret.k !== 'var' && !(esperado.ret.k === 'nom' && esperado.ret.args.length === 0 && /^[A-Z]$/.test(esperado.ret.nome)) ? esperado.ret : undefined);
    const montaTela = !!esperado?.montaTela;
    const c: Contexto = {
      ...ctx, escopo, montaTela, topo: false,
      funcao: { ret: retEsperado ?? DYN, oQue: 'closure', inferir: retEsperado ? undefined : { tipo: null } },
      /* O fecho sem tipo esperado deduz do corpo se lança e se espera, como o Swift: não há o que recusar. */
      podeLancar: esperado ? !!esperado.lanca : true, podeEsperar: esperado ? !!esperado.assincrona : true,
      marcaTry: undefined, marcaAwait: undefined, raiz: undefined,
    };
    let ret: Tipo;
    if (montaTela) {
      this.corpo(e.corpo, c);
      ret = { k: 'some', p: 'View' };
    } else if (e.corpo.length === 1 && e.corpo[0].k === 'expr') {
      const t = this.expr(e.corpo[0].e, c, retEsperado && !ehVoid(retEsperado) ? retEsperado : undefined);
      if (retEsperado && !ehVoid(retEsperado) && retEsperado.k !== 'some') this.conferirAtribuivel(e.corpo[0].e, t, retEsperado, 'return', c);
      ret = retEsperado && !ehVoid(retEsperado) ? retEsperado : retEsperado && ehVoid(retEsperado) ? VOID : t;
    } else {
      this.corpo(e.corpo, c);
      ret = retEsperado ?? c.funcao!.inferir?.tipo ?? VOID;
    }
    return { k: 'fun', params, ret };
  }

  /* ── chamadas ── */

  private chamada(e: Extract<Expr, { k: 'chamada' }>, ctx: Contexto, esperado: Tipo | undefined): Tipo {
    const args: (Arg & { fecho?: FechoFinal })[] = [
      ...e.args,
      ...e.fechos.map(f => ({ rotulo: f.rotulo, e: f.e, ini: f.ini, fim: f.fim, fecho: f })),
    ];
    const alvo = e.alvo;
    let candidatos: FuncInfo[] = [];
    let s = new Map<string, Tipo>();
    let oQue = 'global function';
    let receptor: Expr | undefined;
    let nomeDaChamada = '';
    if (alvo.k === 'nome') {
      nomeDaChamada = alvo.nome;
      const v = ctx.escopo.achar(alvo.nome);
      if (v) {
        v.usada = true;
        if (v.funcao) candidatos = [v.funcao];
        else return this.invocarValor(e, v.tipo, args, ctx);
      } else if (ctx.tipo && (this.metodosDe(ctx.tipo, alvo.nome).length)) {
        candidatos = this.metodosDe(ctx.tipo, alvo.nome).filter(f => !ctx.estatico || f.estatico);
        oQue = 'instance method';
        s = this.mapaDeGenericos(ctx.tipo, this.tipoDe(ctx.tipo));
        receptor = { k: 'self', ini: alvo.ini, fim: alvo.ini } as Expr;
      } else if (ctx.tipo && this.propriedadePorNome(alvo.nome, ctx)) {
        const p = this.propriedadePorNome(alvo.nome, ctx)!;
        return this.invocarValor(e, p.tipo, args, ctx);
      } else if (this.globais.has(alvo.nome)) {
        candidatos = this.globais.get(alvo.nome)!;
      } else {
        const t = this.acharTipo(alvo.nome, ctx);
        if (!t) {
          this.erro(alvo.ini, alvo.fim, `cannot find '${alvo.nome}' in scope`);
          for (const a of args) this.expr(a.e, ctx);
          return DYN;
        }
        return this.construir(e, t, args, ctx, esperado, alvo.argsDeTipo ? alvo.argsDeTipo.map(x => this.tipo(x, [], ctx.tipo)) : undefined);
      }
    } else if (alvo.k === 'membro' && alvo.nome === 'init' && (alvo.alvo.k === 'self' || alvo.alvo.k === 'super')) {
      /* `super.init(nome:)` dentro do `init` da classe filha; `self.init(...)` delegando. */
      const info = alvo.alvo.k === 'super' ? (ctx.tipo?.mae ? this.tipos.get(ctx.tipo.mae) : undefined) : ctx.tipo;
      if (!info) { for (const a of args) this.expr(a.e, ctx); return VOID; }
      this.aplicar(e, info.inits, args, new Map(), ctx, 'initializer', 'init', undefined, info);
      return VOID;
    } else if (alvo.k === 'membro' || alvo.k === 'implicito') {
      nomeDaChamada = alvo.nome;
      let tb: Tipo;
      if (alvo.k === 'membro') {
        tb = this.expr(alvo.alvo, ctx);
        receptor = alvo.alvo;
      } else {
        const base = esperado ? semOpcional(esperado) : undefined;
        const nb = base?.k === 'nom' ? base.nome : base?.k === 'some' ? base.p : undefined;
        if (!nb) {
          if (base?.k !== 'dyn') this.erro(alvo.ini, alvo.fim, `cannot infer contextual base in reference to member '${alvo.nome}'`);
          for (const a of args) this.expr(a.e, ctx);
          return DYN;
        }
        this.resultado.implicitos.set(alvo, nb);
        tb = { k: 'meta', t: base!.k === 'some' ? nom(nb) : base! };
      }
      if (tb.k === 'dyn') { for (const a of args) this.expr(a.e, ctx); return DYN; }
      if (tb.k === 'opc') {
        this.erro(alvo.k === 'membro' ? alvo.alvo.ini : alvo.ini, alvo.fim, `value of optional type '${descrever(tb)}' must be unwrapped to refer to member '${alvo.nome}' of wrapped base type '${descrever(tb.t)}'`);
        for (const a of args) this.expr(a.e, ctx);
        return DYN;
      }
      if (tb.k === 'meta') {
        const base = tb.t;
        const info = base.k === 'nom' ? this.tipos.get(base.nome) : undefined;
        if (!info) { for (const a of args) this.expr(a.e, ctx); return DYN; }
        if (alvo.nome === 'init') return this.construir(e, info, args, ctx, esperado, base.k === 'nom' ? base.args : undefined);
        const caso = info.casos.get(alvo.nome);
        if (caso) {
          candidatos = [{
            nome: alvo.nome, params: caso.associados.map((a, k) => ({ rotulo: a.rotulo ?? null, nome: a.rotulo ?? `#${k}`, tipo: a.tipo, temPadrao: false, variadico: false, inout: false })),
            ret: nom(info.nome), mutating: false, estatico: true, genericos: [], dono: info, caso: alvo.nome,
          }];
          oQue = 'enum case';
        } else {
          candidatos = this.metodosDe(info, alvo.nome, true);
          oQue = 'static method';
          if (!candidatos.length) {
            const p = this.propDe(base, alvo.nome, true);
            if (p) return this.invocarValor(e, p.tipo, args, ctx);
            this.erro(alvo.k === 'membro' ? alvo.posNome : alvo.ini + 1, alvo.fim, `type '${descrever(base)}' has no member '${alvo.nome}'`);
            for (const a of args) this.expr(a.e, ctx);
            return DYN;
          }
        }
        s = this.mapaDeGenericos(info, base);
      } else {
        const base = tb.k === 'some' ? nom(tb.p) : tb;
        const info = base.k === 'nom' ? this.tipos.get(base.nome) : undefined;
        if (!info) {
          if (base.k === 'fun' || base.k === 'tupla') this.membroQueNaoExiste(base, alvo.nome, (alvo as { posNome: number }).posNome, alvo.fim);
          for (const a of args) this.expr(a.e, ctx);
          return DYN;
        }
        candidatos = this.metodosDe(info, alvo.nome, false);
        oQue = 'instance method';
        if (!candidatos.length) {
          const p = this.propDe(base, alvo.nome);
          if (p) return this.invocarValor(e, p.tipo, args, ctx);
          this.membroQueNaoExiste(base, alvo.nome, (alvo as { posNome: number }).posNome, alvo.fim);
          for (const a of args) this.expr(a.e, ctx);
          return DYN;
        }
        s = this.mapaDeGenericos(info, base);
      }
    } else if (alvo.k === 'self' || alvo.k === 'super') {
      return DYN;
    } else {
      const t = this.expr(alvo, ctx);
      return this.invocarValor(e, t, args, ctx);
    }
    return this.aplicar(e, candidatos, args, s, ctx, oQue, nomeDaChamada, receptor);
  }

  private mapaDeGenericos(info: InfoDeTipo, t: Tipo): Map<string, Tipo> {
    const s = new Map<string, Tipo>();
    info.genericos.forEach((g, i) => s.set(g, t.k === 'nom' && t.nome === info.nome ? t.args[i] ?? DYN : DYN));
    return s;
  }

  private construir(e: Extract<Expr, { k: 'chamada' }>, info: InfoDeTipo, args: (Arg & { fecho?: FechoFinal })[], ctx: Contexto, esperado: Tipo | undefined, argsDeTipo?: Tipo[]): Tipo {
    if (info.tipo === 'protocol') {
      this.erro(e.alvo.ini, e.alvo.fim, `type 'any ${info.nome}' cannot be instantiated`);
      for (const a of args) this.expr(a.e, ctx);
      return DYN;
    }
    const s = new Map<string, Tipo>();
    const alvoEsperado = esperado ? semOpcional(esperado) : undefined;
    info.genericos.forEach((g, i) => {
      const t = argsDeTipo?.[i] ?? (alvoEsperado?.k === 'nom' && alvoEsperado.nome === info.nome ? alvoEsperado.args[i] : undefined);
      if (t && t.k !== 'dyn') s.set(g, t);
    });
    if (!info.inits.length) {
      this.erro(e.alvo.ini, e.alvo.fim, `'${info.nome}' cannot be constructed because it has no accessible initializers`);
      for (const a of args) this.expr(a.e, ctx);
      return DYN;
    }
    const r = this.aplicar(e, info.inits, args, s, ctx, 'initializer', 'init', undefined, info);
    return r;
  }

  private invocarValor(e: Extract<Expr, { k: 'chamada' }>, t: Tipo, args: (Arg & { fecho?: FechoFinal })[], ctx: Contexto): Tipo {
    if (t.k === 'dyn') { for (const a of args) this.expr(a.e, ctx); return DYN; }
    if (t.k === 'meta') {
      const info = t.t.k === 'nom' ? this.tipos.get(t.t.nome) : undefined;
      if (info) return this.construir(e, info, args, ctx, undefined, t.t.k === 'nom' ? t.t.args : undefined);
      for (const a of args) this.expr(a.e, ctx);
      return DYN;
    }
    if (t.k === 'opc' && t.t.k === 'fun') {
      this.erro(e.alvo.ini, e.alvo.fim, `value of optional type '${descrever(t)}' must be unwrapped to a value of type '${descrever(t.t)}'`);
      return t.t.ret;
    }
    if (t.k !== 'fun') {
      this.erro(e.alvo.ini, e.alvo.fim, `cannot call value of non-function type '${descrever(t)}'`);
      for (const a of args) this.expr(a.e, ctx);
      return DYN;
    }
    const f: FuncInfo = {
      nome: '', params: t.params.map((p, k) => ({ rotulo: null, nome: `#${k}`, tipo: p, temPadrao: false, variadico: false, inout: !!t.inout?.[k] })),
      ret: t.ret, mutating: false, estatico: false, genericos: [],
    };
    for (const a of args) {
      if (a.rotulo && !a.fecho) {
        this.erro(a.ini, a.fim, `extraneous argument label '${a.rotulo}:' in call`);
        return t.ret;
      }
    }
    return this.aplicar(e, [f], args, new Map(), ctx, 'closure', '', undefined);
  }

  /** Casa os argumentos com os parâmetros pelo rótulo, na ordem: o que o Swift faz antes de olhar tipo. */
  private casar(f: FuncInfo, args: (Arg & { fecho?: FechoFinal })[]): {
    mapa: (Expr | Expr[] | undefined)[]; usados: (Arg & { fecho?: FechoFinal })[][]; faltando: number[]; extras: (Arg & { fecho?: FechoFinal })[]; trocados: number[];
  } {
    const mapa: (Expr | Expr[] | undefined)[] = new Array(f.params.length).fill(undefined);
    const usados: (Arg & { fecho?: FechoFinal })[][] = f.params.map(() => []);
    const faltando: number[] = [];
    const trocados: number[] = [];
    let ai = 0;
    for (let pi = 0; pi < f.params.length; pi++) {
      const p = f.params[pi];
      const a = args[ai];
      if (!a) { if (!p.temPadrao && !p.variadico) faltando.push(pi); continue; }
      const rot = a.rotulo ?? null;
      if (a.fecho && !a.rotulo) {
        const ehFun = semOpcional(p.tipo).k === 'fun' || semOpcional(p.tipo).k === 'dyn' || semOpcional(p.tipo).k === 'var';
        if (ehFun) { mapa[pi] = a.e; usados[pi].push(a); ai++; continue; }
        if (p.temPadrao) continue;
        faltando.push(pi);
        continue;
      }
      if (p.variadico) {
        if (rot !== p.rotulo) { mapa[pi] = []; continue; }
        const l: Expr[] = [];
        l.push(a.e); usados[pi].push(a); ai++;
        while (args[ai] && !args[ai].rotulo && !args[ai].fecho) { l.push(args[ai].e); usados[pi].push(args[ai]); ai++; }
        mapa[pi] = l;
        continue;
      }
      if (rot === p.rotulo) { mapa[pi] = a.e; usados[pi].push(a); ai++; continue; }
      if (p.temPadrao && (args.slice(ai).some(x => (x.rotulo ?? null) === p.rotulo) === false)) {
        /* O parâmetro com valor padrão pode ficar de fora; o argumento é de um parâmetro depois dele? */
        if (f.params.slice(pi + 1).some(q => q.rotulo === rot)) continue;
      }
      mapa[pi] = a.e; usados[pi].push(a); ai++;
      trocados.push(pi);
    }
    return { mapa, usados, faltando, extras: args.slice(ai), trocados };
  }

  private aplicar(
    e: Extract<Expr, { k: 'chamada' }>, candidatos: FuncInfo[], args: (Arg & { fecho?: FechoFinal })[], s0: Map<string, Tipo>,
    ctx: Contexto, oQue: string, nome: string, receptor: Expr | undefined, construindo?: InfoDeTipo,
  ): Tipo {
    const casados = candidatos.map(f => ({ f, c: this.casar(f, args) }));
    const limpos = casados.filter(x => !x.c.faltando.length && !x.c.extras.length && !x.c.trocados.length);
    let escolhido: (typeof casados)[number] | undefined;
    if (limpos.length === 1) escolhido = limpos[0];
    else if (limpos.length > 1) {
      /* Sobrecarga pelo tipo: `String(5)` e `String(2.5)`, `Int("12")` e `Int(2.7)`. */
      escolhido = limpos.find(x => x.c.mapa.every((m, k) => m === undefined || Array.isArray(m) || this.cabeEmSilencio(m, substituir(x.f.params[k].tipo, s0), ctx))) ?? limpos[0];
    } else if (casados.length === 1) {
      escolhido = casados[0];
      if (!this.erroDeRotulos(e, escolhido.f, escolhido.c, args)) escolhido = undefined;
      else { for (const a of args) this.expr(a.e, ctx); return escolhido.f.falhavel ? opc(escolhido.f.ret) : escolhido.f.ret.k === 'var' ? DYN : substituir(escolhido.f.ret, s0); }
    } else {
      const descricao = oQue === 'initializer' ? 'initializer' : `${oQue} '${nome}'`;
      this.erro(e.alvo.k === 'membro' ? e.alvo.posNome : e.alvo.ini, e.fim, `no exact matches in call to ${descricao}`);
      for (const a of args) this.expr(a.e, ctx);
      return DYN;
    }
    if (!escolhido) { for (const a of args) this.expr(a.e, ctx); return DYN; }
    const { f, c } = escolhido;
    const s = new Map(s0);
    const livres = new Set([...f.genericos, ...(f.dono?.genericos ?? []).filter(g => !s.has(g) || s.get(g)!.k === 'dyn')]);
    for (const g of livres) if (s.get(g)?.k === 'dyn') s.delete(g);
    /* Os argumentos que não são função anônima primeiro: eles dizem o que os genéricos são. */
    const ordem = f.params.map((_, k) => k).sort((a, b) => Number(c.mapa[a] && !Array.isArray(c.mapa[a]) && (c.mapa[a] as Expr).k === 'fecho') - Number(c.mapa[b] && !Array.isArray(c.mapa[b]) && (c.mapa[b] as Expr).k === 'fecho'));
    for (const k of ordem) {
      const m = c.mapa[k];
      if (m === undefined) continue;
      const p = f.params[k];
      const lista2 = Array.isArray(m) ? m : [m];
      for (const a of lista2) {
        let alvoT = substituir(Array.isArray(m) ? (p.tipo.k === 'nom' ? p.tipo.args[0] : DYN) : p.tipo, s);
        if (alvoT.k === 'var' || (alvoT.k === 'nom' && livres.has(alvoT.nome))) alvoT = DYN;
        const t = this.expr(a, ctx, this.temVarLivre(alvoT, livres) ? this.semVariaveisLivres(alvoT, livres) : alvoT);
        unificar(Array.isArray(m) ? (p.tipo.k === 'nom' ? p.tipo.args[0] : DYN) : p.tipo, t, s, livres);
        const final = substituir(Array.isArray(m) ? (p.tipo.k === 'nom' ? p.tipo.args[0] : DYN) : p.tipo, s);
        if (p.inout) {
          if (a.k !== 'endereco') {
            this.erro(a.ini, a.fim, `passing value of type '${descrever(t)}' to an inout parameter requires explicit '&'`);
          } else {
            const r = this.mutabilidade(a.e, ctx);
            if (!r.ok) this.erro(a.e.ini, a.e.fim, `cannot pass immutable value as inout argument: ${r.motivo}`);
          }
        } else if (a.k === 'endereco') {
          this.erro(a.ini, a.ini + 1, `'&' used with non-inout argument of type '${descrever(final)}'`);
        }
        if (!this.temVarLivre(final, livres)) this.conferirAtribuivel(a, t, final, 'arg', ctx);
      }
    }
    this.resultado.chamadas.set(e, { f, args: c.mapa });
    this.conferirMarcas(e, ctx, !!f.decl?.lanca, !!f.decl?.assincrona);
    if (f.mutating && receptor) {
      const r = this.mutabilidade(receptor, ctx);
      const pos = e.alvo.k === 'membro' ? e.alvo.posNome : receptor.ini;
      if (!r.ok) this.erro(pos, pos + f.nome.length, `cannot use mutating member on immutable value: ${r.motivo}`);
    }
    for (const r of f.decl?.restricoes ?? []) {
      const t = s.get(r.nome);
      if (t && t.k !== 'dyn' && !this.conformaAo(t, r.protocolo)) {
        const rotulos = f.params.map(p => `${p.rotulo ?? '_'}:`).join('');
        const quem = f.nome === 'init' ? `initializer 'init(${rotulos})'` : `${f.estatico ? 'static method' : f.dono ? 'instance method' : 'global function'} '${f.nome}(${rotulos})'`;
        this.erro(e.ini, e.fim, `${quem.startsWith('init') ? 'referencing ' + quem : 'referencing ' + quem} on '${f.dono?.nome ?? ''}' requires that '${descrever(t)}' conform to '${r.protocolo}'`);
      }
    }
    void construindo;
    let ret = substituir(f.ret, s);
    if (this.temVarLivre(ret, livres)) ret = this.semVariaveisLivres(ret, livres);
    if (f.falhavel) ret = opc(ret);
    return ret;
  }

  private temVarLivre(t: Tipo, livres: Set<string>): boolean {
    switch (t.k) {
      case 'var': return true;
      case 'nom': return (!t.args.length && livres.has(t.nome)) || t.args.some(x => this.temVarLivre(x, livres));
      case 'opc': return this.temVarLivre(t.t, livres);
      case 'fun': return t.params.some(x => this.temVarLivre(x, livres)) || this.temVarLivre(t.ret, livres);
      case 'tupla': return t.itens.some(x => this.temVarLivre(x, livres));
      default: return false;
    }
  }

  private semVariaveisLivres(t: Tipo, livres: Set<string>): Tipo {
    const s = new Map<string, Tipo>();
    for (const l of livres) s.set(l, DYN);
    const r = substituir(t, s);
    return r.k === 'var' ? DYN : r;
  }

  /** Confere sem anotar nada: para escolher entre sobrecargas. */
  private cabeEmSilencio(e: Expr, t: Tipo, ctx: Contexto): boolean {
    const antes = this.resultado.problemas.length;
    const antesAv = this.resultado.avisos.length;
    let r: Tipo;
    try { r = this.expr(e, ctx, t); } finally {
      this.resultado.problemas.length = antes;
      this.resultado.avisos.length = antesAv;
    }
    return this.cabe(r, t);
  }

  /** O erro de rótulo como o `swiftc` o escreve: falta, sobra ou troca, e quantos. */
  private erroDeRotulos(e: Extract<Expr, { k: 'chamada' }>, f: FuncInfo, c: ReturnType<Analisador['casar']>, args: (Arg & { fecho?: FechoFinal })[]): boolean {
    void args;
    if (c.trocados.length) {
      const faltam = c.trocados.filter(k => f.params[k].rotulo !== null && !c.usados[k][0]?.rotulo);
      const sobram = c.trocados.filter(k => f.params[k].rotulo === null && c.usados[k][0]?.rotulo);
      const primeiro = c.usados[c.trocados[0]][0];
      if (faltam.length === c.trocados.length) {
        const r = faltam.map(k => `${f.params[k].rotulo}:`).join('');
        this.erro(primeiro.ini, primeiro.fim, `missing argument label${faltam.length > 1 ? 's' : ''} '${r}' in call`);
      } else if (sobram.length === c.trocados.length) {
        /* A sobra e a troca o `swiftc` aponta no parêntese; a falta, no argumento. */
        const r = sobram.map(k => `${c.usados[k][0].rotulo}:`).join('');
        this.erro(e.posAbre, e.posAbre + 1, `extraneous argument label${sobram.length > 1 ? 's' : ''} '${r}' in call`);
      } else {
        const tem = f.params.map((_p, k) => (c.usados[k][0] ? `${c.usados[k][0].rotulo ?? '_'}:` : '')).join('');
        const quer = f.params.map((p, k) => (c.usados[k][0] ? `${p.rotulo ?? '_'}:` : '')).join('');
        this.erro(e.posAbre, e.posAbre + 1, `incorrect argument label${c.trocados.length > 1 ? 's' : ''} in call (have '${tem}', expected '${quer}')`);
      }
      return true;
    }
    if (c.extras.length) {
      const x = c.extras[0];
      this.erro(x.ini, x.fim, x.rotulo ? `extra argument '${x.rotulo}' in call` : c.extras.length > 1 ? 'extra arguments at positions ' + c.extras.map(y => `#${args.indexOf(y) + 1}`).join(', ') + ' in call' : 'extra argument in call');
      return true;
    }
    if (c.faltando.length) {
      const nomes = c.faltando.map(k => (f.params[k].rotulo ? `'${f.params[k].rotulo}'` : `#${k + 1}`));
      const posFecha = e.temParenteses ? this.posFechaParenteses(e) : e.fim;
      this.erro(posFecha, posFecha + 1, c.faltando.length > 1
        ? `missing arguments for parameters ${nomes.join(', ')} in call`
        : `missing argument for parameter ${nomes[0]} in call`);
      return true;
    }
    return false;
  }

  private posFechaParenteses(e: Extract<Expr, { k: 'chamada' }>): number {
    const fonte = this.arquivoAtual?.fonte ?? '';
    const fim = e.fechos.length ? e.fechos[0].ini : e.fim;
    const k = fonte.lastIndexOf(')', fim - 1);
    return k >= e.posAbre ? k : e.fim - 1;
  }
}
