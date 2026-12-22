import { ForaDoSimulador, type Pedaco } from './cLexico';
import { naoCabeNoNumero } from './inteirosGrandes';
import { Memoria, Sinal, type Bloco } from './cMemoria';
import { formatar } from './cFormatos';
import type { Expr, Stmt, VarDecl } from './cppSintaxe';
import { type TipoCpp, type DefClasse, tamanho, alinhamento, ehInteiro, ehReal, semSinal, tirarRef, nomeDoTipo } from './cppTipos';
import type { FuncInfo, ClasseInfo, ProgramaCpp, GlobalInfo } from './cppAnalisador';
import type { Resolucao, Plano } from './cppAnalisadorExpr';
import {
  type Cel, type Val, type Ptr, type Obj, type Str, type Vec, type Arv, type Par, type Up, type Sp, type Iter, type Lam, type Tempo, type Excecao, type No,
  NULO, ehPtr, ehObj, ehStr, ehVec, ehArv, deBytes, paraBytes,
} from './cppValores';
import { Biblioteca } from './cppBiblioteca';

/**
 * O processo de C++ rodando: a árvore anotada pelo analisador, executada com
 * os objetos nascendo, sendo copiados e morrendo onde o C++ manda.
 *
 * Três momentos de vida decidem quase tudo o que a vereda mostra. O objeto
 * local morre no fim do bloco, na ordem contrária à de nascimento. O
 * temporário morre no fim da expressão inteira em que nasceu — e o parâmetro
 * passado por valor também, como o g++ faz. E o que vai para o heap só morre
 * quando alguém chama o `delete` (ou quando o ponteiro inteligente que o
 * guarda morre).
 *
 * A cópia que o g++ não faz, o simulador também não faz: o valor que uma
 * função devolve é construído direto no lugar de quem o recebe, e o local
 * devolvido por todos os `return` mora direto no lugar do resultado (NRVO).
 *
 * O relógio é de mentira, por decisão: cada passo do programa custa um tempo
 * fixo, e o `std::chrono` lê esse relógio. A mesma solução mede sempre o
 * mesmo número, e a diferença entre um laço dentro de outro e o `std::sort`
 * aparece limpa. A teoria diz que é um modelo.
 */

export interface OpcoesCpp {
  entrada?: string;
  /** Os argumentos da linha de comando, depois do nome do programa. */
  args?: string[];
  /** O nome do programa como foi chamado (`./busca`): é o `argv[0]`. */
  programa?: string;
  /** Os arquivos da pasta, que o `std::ifstream` abre. */
  arquivos?: Record<string, string>;
  /** Compilado com `-O2`: o relógio anda no custo do executável otimizado. */
  otimizado?: boolean;
  /** Rodar no DHAT em vez do memcheck: o resumo é o do pico. */
  dhat?: boolean;
  /** A pasta em que o programa roda: o DHAT diz que gravou o perfil nela. */
  pasta?: string;
  saidaEhTerminal?: boolean;
  valgrind?: boolean;
  leakCheckFull?: boolean;
  limiteDePassos?: number;
  comando?: string;
  pid?: number;
}

/** O que o heap viu na execução, para as tarefas da CC-SI005 lerem sem analisar o relatório. */
export interface HeapDoCpp {
  pedidos: number;
  devolvidos: number;
  bytes: number;
  emUsoNoFim: number;
  picoBytes: number;
  /** Só com o memcheck: o que ele chamaria de "definitely lost". */
  perdidoDeVez: number;
}

export interface ResultadoCpp {
  heap?: HeapDoCpp;
  pedacos: { canal: 'out' | 'err'; texto: string }[];
  saida: string;
  erro: string;
  codigo: number;
  sinal?: 'SIGSEGV' | 'SIGABRT' | 'SIGFPE';
  mensagemDoShell?: string;
  limite?: boolean;
  /** Os blocos que o próprio programa pediu ao heap, sem os da biblioteca para a tela e o teclado. */
  blocosPedidos: number;
  /** O relógio do simulador no fim, em nanossegundos. */
  tempoNs: number;
}

/**
 * Quanto custa um passo do programa no relógio do simulador, em nanossegundos.
 * Medido contra o g++ -O0: o laço de 45 mil voltas de uma comparação leva
 * cerca de 60 µs lá e 435 mil passos aqui. O número absoluto é da máquina; o
 * que a lição mede é a razão entre duas soluções, e essa o relógio guarda.
 */
export const CUSTO_DO_PASSO_NS = 0.14;

/*
 * O que a biblioteca custa além dos passos, medido no g++ 13.3 -O0 contra o
 * simulador (por elemento, num conjunto de mil): procurar num std::set ou
 * std::map custa 30 ns mais 15 por comparação — 180 com mil chaves —, pôr
 * um nó novo custa mais 60, o push_back mais 7 e cada volta do for de
 * intervalo num contêiner mais 3.
 */
export const CUSTO_DA_PROCURA_NA_ARVORE_NS = 30;
export const CUSTO_DA_COMPARACAO_NA_ARVORE_NS = 15;
export const CUSTO_DO_NO_NOVO_NS = 44;
export const CUSTO_DO_PUSH_BACK_NS = 7;
export const CUSTO_DA_VOLTA_NO_ITERADOR_NS = 3;

/*
 * E o que o texto custa, medido do mesmo jeito para a CC-SI005, cuja busca
 * lê um arquivo e parte cada linha: sem estes, o simulador saía de três a
 * onze vezes mais rápido que o g++ -O0 em tudo o que mexe com std::string,
 * e a comparação com o Python diria que o C++ é muito mais rápido do que é.
 * Cada pedido ao heap custa 16 (o malloc e o free juntos, cobrados no
 * pedido) — e é por isso que o nó novo do conjunto, que também pede um,
 * custa 44 e não 60 —, cada acréscimo a um texto 4, cada comparação de
 * textos 8, cada stoi 39, cada objeto que um vetor muda de buffer ao crescer
 * 20, e cada getline 20 mais 2 por caractere lido.
 */
export const CUSTO_DO_PEDIDO_AO_HEAP_NS = 16;
export const CUSTO_DO_ACRESCIMO_AO_TEXTO_NS = 4;
export const CUSTO_DA_COMPARACAO_DE_TEXTOS_NS = 8;
export const CUSTO_DO_STOI_NS = 39;
export const CUSTO_DO_OBJETO_MUDADO_NS = 20;
export const CUSTO_DO_GETLINE_NS = 20;
export const CUSTO_DO_CARACTERE_LIDO_NS = 2;

/** Os custos de um executável, por nome: o relógio de cada execução escolhe a tabela do `-O` com que o programa foi compilado. */
export interface CustosCpp {
  passo: number; procura: number; comparacaoNaArvore: number; noNovo: number; pushBack: number; volta: number;
  pedido: number; acrescimo: number; comparacaoDeTextos: number; stoi: number; objetoMudado: number; getline: number; caractereLido: number;
}

export const CUSTOS_DO_O0: CustosCpp = {
  passo: CUSTO_DO_PASSO_NS, procura: CUSTO_DA_PROCURA_NA_ARVORE_NS, comparacaoNaArvore: CUSTO_DA_COMPARACAO_NA_ARVORE_NS,
  noNovo: CUSTO_DO_NO_NOVO_NS, pushBack: CUSTO_DO_PUSH_BACK_NS, volta: CUSTO_DA_VOLTA_NO_ITERADOR_NS,
  pedido: CUSTO_DO_PEDIDO_AO_HEAP_NS, acrescimo: CUSTO_DO_ACRESCIMO_AO_TEXTO_NS, comparacaoDeTextos: CUSTO_DA_COMPARACAO_DE_TEXTOS_NS,
  stoi: CUSTO_DO_STOI_NS, objetoMudado: CUSTO_DO_OBJETO_MUDADO_NS, getline: CUSTO_DO_GETLINE_NS, caractereLido: CUSTO_DO_CARACTERE_LIDO_NS,
};

/*
 * O `-O2`, medido do mesmo jeito: o laço e a chamada quase somem (o que
 * sobra de um passo é um quinto), e o que fica é a biblioteca — o malloc
 * custa o mesmo, porque a glibc é a mesma, e o getline também, porque a
 * libstdc++ já vem otimizada nos dois.
 */
export const CUSTOS_DO_O2: CustosCpp = {
  passo: 0.03, procura: 10, comparacaoNaArvore: 5, noNovo: 30, pushBack: 1, volta: 0,
  pedido: 15, acrescimo: 1, comparacaoDeTextos: 1, stoi: 10, objetoMudado: 12, getline: 20, caractereLido: 1.5,
};
/** O relógio começa num instante qualquer: só a diferença entre dois `now()` significa alguma coisa. */
const RELOGIO_INICIAL = 1_734_000_000_000_000;
export const PROFUNDIDADE_MAXIMA_CPP = 200;

export class LimiteDePassos extends Error {}
class Saiu extends Error { constructor(public codigo: number) { super('exit'); } }
/** A exceção do C++ atravessando a pilha. */
const LIBSTDCXX = '/usr/lib/x86_64-linux-gnu/libstdc++.so.6.0.33';

export class Lancada extends Error {
  /** A pilha no momento do throw: sem ninguém para pegar, o terminate acontece ali, antes de desfazer nada. */
  pilha: string[] = [];
  constructor(public valor: Cel, public tipo: TipoCpp, public bloco?: Bloco) { super('throw'); }
}

type Fluxo = 0 | 1 | 2 | 3;
const NORMAL = 0, BREAK = 1, CONTINUE = 2, RETURN = 3;

interface Quadro {
  f: FuncInfo;
  locais: Cel[];
  este: Cel | null;
  lugar: { arq: string; lin: number };
  ret: Cel | null;
  sp: number;
  capturas?: Map<string, Cel>;
}

type E = Expr & { tipo?: TipoCpp; cat?: 'l' | 'pr' | 'x'; r?: Resolucao; conv?: TipoCpp; convCtor?: FuncInfo };

const dec = new TextDecoder();

export function executarCpp(prog: ProgramaCpp, op: OpcoesCpp = {}): ResultadoCpp {
  return new ProcessoCpp(prog, op).rodar();
}

export class ProcessoCpp {
  mem: Memoria;
  bib: Biblioteca;
  pilha: Quadro[] = [];
  sp: number;
  passos = 0;
  limite: number;
  globais: Cel[] = [];
  entrada: Uint8Array;
  posEntrada = 0;
  pedacos: { canal: 'out' | 'err'; bytes: number[] }[] = [];
  bufSaida: number[] = [];
  saidaUsada = false;
  entradaUsada = false;
  terminal: boolean;
  pid: number;
  /** Os temporários de cada expressão inteira em andamento. */
  temps: { cel: Cel; tipo: TipoCpp }[][] = [];
  /** Os objetos de cada bloco aberto, para morrerem na ordem contrária. */
  escopos: { cel: Cel; tipo: TipoCpp }[][] = [];
  /** Os globais com destrutor, que morrem depois do main. */
  destruirNoFim: { cel: Cel; tipo: TipoCpp }[] = [];
  errosVg = new Map<string, number>();
  rand = 1;
  /** O estado do cout e do cin: as bandeiras que ficam de uma escrita para a outra. */
  fmt = { precisao: 6, fixo: false, largura: 0, esquerda: false, boolalpha: false };
  cinFalhou = false;
  cinFim = false;

  constructor(public prog: ProgramaCpp, public op: OpcoesCpp) {
    this.mem = new Memoria(!!op.valgrind);
    this.custo = op.otimizado ? CUSTOS_DO_O2 : CUSTOS_DO_O0;
    this.mem.fecharDados();
    this.sp = this.mem.pilha.base + this.mem.pilha.bytes.length - 0x200;
    this.limite = op.limiteDePassos ?? 20_000_000;
    this.entrada = new TextEncoder().encode(op.entrada ?? '');
    this.terminal = op.saidaEhTerminal ?? true;
    this.pid = op.pid ?? 4242;
    this.bib = new Biblioteca(this);
  }

  // ---------- saída ----------

  escreverSaida(bytes: number[]): void {
    if (!this.saidaUsada) { this.saidaUsada = true; this.alocarInterno(this.terminal ? 1024 : 4096); }
    for (const b of bytes) {
      this.bufSaida.push(b);
      if (this.terminal && b === 10) this.descarregar();
    }
    if (!this.terminal && this.bufSaida.length >= 4096) this.descarregar();
    if (this.terminal && this.bufSaida.length >= 1024) this.descarregar();
  }
  descarregar(): void {
    if (this.bufSaida.length) { this.pedacos.push({ canal: 'out', bytes: this.bufSaida }); this.bufSaida = []; }
  }
  escreverErro(texto: string): void {
    this.pedacos.push({ canal: 'err', bytes: [...new TextEncoder().encode(texto)] });
  }
  escreverErroBytes(bytes: number[]): void {
    this.pedacos.push({ canal: 'err', bytes });
  }
  alocarInterno(tam: number): void {
    // cada bloco da biblioteca nasce num lugar diferente, e por isso é um registro à parte no Valgrind
    const end = this.mem.malloc(tam, [`<interno ${this.mem.allocs}>`], 'malloc', true);
    const b = this.mem.vivo(end);
    if (b) b.interno = true;
  }

  // ---------- passos e relógio ----------

  passo(k = 1): void {
    this.passos += k;
    if (this.passos > this.limite) throw new LimiteDePassos();
  }

  /**
   * O tempo que a biblioteca gasta e que os passos não contam. Um passo é
   * uma instrução do programa; dentro do std::set há alocação, comparação e
   * rebalanceamento, que no g++ -O0 custam centenas de nanossegundos e aqui
   * seriam um passo só. Sem isso, o conjunto sairia mil vezes mais rápido
   * que a lista, quando no computador do clube sai dez — e a razão entre
   * duas soluções é o que o requisito 5 mede. Fica fora do limite de passos,
   * que existe para o laço sem fim e não para o relógio.
   */
  extraNs = 0;
  gastar(ns: number): void { this.extraNs += ns; }
  /** A tabela do `-O` com que o programa foi compilado. */
  custo: CustosCpp;

  agoraNs(): number { return RELOGIO_INICIAL + Math.round(this.passos * this.custo.passo + this.extraNs); }

  // ---------- pilha e endereços ----------

  empilhar(t: TipoCpp): number {
    const tam = Math.max(1, tamanho(tirarRef(t)));
    const al = alinhamento(tirarRef(t));
    this.sp = Math.floor((this.sp - tam) / al) * al;
    return this.sp;
  }

  /** O lugar de um temporário: na pilha, como o g++ o põe. */
  novaCelTemp(t: TipoCpp): Cel {
    return { v: undefined, end: this.empilhar(t) };
  }

  /** A falha, com a pilha de agora, que o Valgrind escreve depois. */
  sinal(nome: Sinal['nome'], end = 0, msg = ''): Sinal {
    const s = new Sinal(nome, end, msg);
    s.pilha = this.pilhaDoValgrind();
    // o processo morre ali: nenhum destrutor roda no caminho de volta
    this.morrendo = true;
    return s;
  }

  /** As linhas da pilha como o Valgrind as escreve, com o nome demangled de cada função. */
  pilhaDoValgrind(extra: string[] = []): string[] {
    const r = [...extra];
    for (let i = this.pilha.length - 1; i >= 0; i--) {
      const q = this.pilha[i];
      r.push(`${demangled(q.f)} (${q.lugar.arq}:${q.lugar.lin})`);
    }
    return r;
  }

  // ---------- rodar ----------

  rodar(): ResultadoCpp {
    let codigo = 0;
    let sinal: Sinal | undefined;
    let limite = false;
    let fora: string | undefined;
    const P = `==${this.pid}==`;
    if (this.op.dhat) {
      this.escreverErro(`${P} DHAT, a dynamic heap analysis tool\n${P} Copyright (C) 2010-2018, and GNU GPL'd, by Mozilla Foundation\n${P} Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info\n${P} Command: ${this.op.comando ?? './programa'}\n${P} \n`);
    } else if (this.op.valgrind) {
      this.escreverErro(`${P} Memcheck, a memory error detector\n${P} Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.\n${P} Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info\n${P} Command: ${this.op.comando ?? './programa'}\n${P} \n`);
    }
    try {
      if (this.prog.usaLibstdcxx) this.alocarInterno(73728);
      this.iniciarGlobais();
      const main = this.prog.funcoes.find(f => f.nome === 'main' && !f.classe && f.def);
      if (!main) throw new Error('sem main');
      const r = this.chamar(main, main.params.length >= 2 ? this.argumentosDoMain() : [], null, null);
      codigo = (typeof r?.v === 'number' ? r.v : 0) & 255;
      this.encerrar();
    } catch (e) {
      if (e instanceof Saiu) { codigo = e.codigo & 255; this.descarregar(); this.liberarInternos(); }
      else if (e instanceof RangeError) { sinal = this.sinal('SIGSEGV'); sinal.estouroDePilha = true; }
      else if (e instanceof Sinal) sinal = e;
      else if (e instanceof LimiteDePassos) { limite = true; this.descarregar(); }
      else if (e instanceof ForaDoSimulador) { fora = e.message; this.descarregar(); }
      else if (e instanceof Lancada) sinal = this.terminar(e);
      else throw e;
    }
    if (sinal && this.op.valgrind) this.bib.morteNoValgrind(sinal);
    if (fora !== undefined) { this.escreverErro(`[simulador] ${fora}\n`); codigo = 1; }
    if (this.op.valgrind && !limite && fora === undefined) this.bib.resumoDoValgrind();
    if (this.op.dhat && !limite && fora === undefined) this.bib.resumoDoDhat(this.op.pasta ?? '/home/desbravador/projeto');
    const heap: HeapDoCpp = {
      pedidos: this.mem.allocs, devolvidos: this.mem.frees, bytes: this.mem.bytesAlocados,
      emUsoNoFim: this.mem.vivos.bytes, picoBytes: this.mem.pico.bytes,
      perdidoDeVez: this.op.valgrind ? this.bib.bytesPerdidosDeVez() : 0,
    };
    const pedacos = this.pedacos.map(p => ({ canal: p.canal, texto: dec.decode(new Uint8Array(p.bytes)) }));
    const juntar = (c: 'out' | 'err') => pedacos.filter(p => p.canal === c).map(p => p.texto).join('');
    const res: ResultadoCpp = { pedacos, saida: juntar('out'), erro: juntar('err'), codigo, limite, blocosPedidos: this.mem.blocos.filter(b => !b.interno).length, tempoNs: Math.round(this.passos * this.custo.passo + this.extraNs), heap };
    if (sinal) {
      const num = { SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[sinal.nome];
      res.sinal = sinal.nome;
      res.codigo = 128 + num;
      res.mensagemDoShell = { SIGSEGV: 'Segmentation fault (core dumped)', SIGABRT: 'Aborted (core dumped)', SIGFPE: 'Floating point exception (core dumped)' }[sinal.nome];
    }
    return res;
  }

  /**
   * O `argc` e o `argv` do `main`: os textos moram no alto da pilha, acima do
   * quadro dele, como o Linux os põe, e o vetor de ponteiros termina num
   * nulo. Nada disso é do heap: o Valgrind não conta nenhum.
   */
  argumentosDoMain(): Cel[] {
    const textos = [this.op.programa ?? './programa', ...(this.op.args ?? [])];
    const enc = new TextEncoder();
    let topo = this.mem.pilha.base + this.mem.pilha.bytes.length - 8;
    const ponteiros: Cel[] = [];
    for (let i = textos.length - 1; i >= 0; i--) {
      const bytes = [...enc.encode(textos[i]), 0];
      topo -= bytes.length;
      const base = topo;
      const arr: Cel[] = bytes.map((b, k) => ({ v: b, end: base + k }));
      ponteiros.unshift({ v: { k: 'p', cel: arr[0], arr, idx: 0, end: base } as Ptr, end: 0 });
    }
    const base = Math.floor((topo - 8 * (textos.length + 1) - 16) / 16) * 16;
    ponteiros.push({ v: NULO, end: 0 });
    ponteiros.forEach((c, k) => { c.end = base + 8 * k; });
    const argc: Cel = { v: textos.length, end: base - 4 };
    const argv: Cel = { v: { k: 'p', cel: ponteiros[0], arr: ponteiros, idx: 0, end: base } as Ptr, end: base - 16 };
    return [argc, argv];
  }

  /** O fim normal: os globais morrem, a saída é descarregada e a biblioteca devolve o que pediu. */
  encerrar(): void {
    for (let i = this.destruirNoFim.length - 1; i >= 0; i--) this.destruir(this.destruirNoFim[i].cel, this.destruirNoFim[i].tipo);
    this.descarregar();
    this.liberarInternos();
  }

  liberarInternos(): void {
    for (const b of this.mem.blocos) if (b.interno) this.mem.liberarInterno(b);
  }

  /** A exceção que ninguém pegou: o `std::terminate` escreve o tipo e o `what()`, e o processo aborta. */
  /** Os tipos que cada `try` aberto agora sabe pegar; `null` é o `catch (...)`. */
  tratadores: (TipoCpp | null)[][] = [];

  /**
   * A primeira fase da exceção, como no Itanium ABI que o g++ usa: antes de
   * desfazer a pilha, procura quem pegue. Sem ninguém, o terminate roda ali
   * mesmo, sem destrutor nenhum e com a pilha inteira para o Valgrind ler.
   */
  lancarOuTerminar(x: Lancada, quadros: string[] = []): never {
    x.pilha = this.pilhaDoValgrind(quadros);
    const pega = this.tratadores.some(h => h.some(tc => tc === null || casaCaptura(tc, x.tipo)));
    if (!pega) throw this.terminar(x);
    throw x;
  }

  terminar(x: Lancada): Sinal {
    this.morrendo = true;
    this.bib.excecaoNoTerminate = x;
    // o abort não esvazia o buffer da saída: num cano, o que estava nele se perde
    const t = tirarRef(x.tipo);
    const nome = t.k === 'std' && t.nome === 'excecao' ? `std::${t.sub ?? 'exception'}` : t.k === 'std' && t.nome === 'string' ? 'std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> >' : nomeDoTipo(t);
    let msg = `terminate called after throwing an instance of '${nome}'\n`;
    const v = x.valor.v;
    if (v && typeof v === 'object' && v.k === 'x') msg += `  what():  ${(v as Excecao).msg}\n`;
    this.escreverErroBytes([...paraBytesArr(msg)]);
    // o handler do terminate pede o nome demangled ao __cxa_demangle, que aloca e devolve
    const dem = this.mem.malloc(2 ** Math.ceil(Math.log2(nome.length + 1)), [], 'malloc', true);
    const bd = this.mem.vivo(dem);
    if (bd) this.mem.liberar(bd, []);
    const s = new Sinal('SIGABRT');
    s.pilha = [
      '__pthread_kill_implementation (pthread_kill.c:44)', '__pthread_kill_internal (pthread_kill.c:78)',
      'pthread_kill@@GLIBC_2.34 (pthread_kill.c:89)', 'raise (raise.c:26)', 'abort (abort.c:79)',
      `??? (in ${LIBSTDCXX})`, `??? (in ${LIBSTDCXX})`, `std::terminate() (in ${LIBSTDCXX})`, `__cxa_throw (in ${LIBSTDCXX})`,
      ...(x.pilha.length ? x.pilha : this.pilhaDoValgrind()),
    ];
    return s;
  }

  iniciarGlobais(): void {
    for (const g of this.prog.globais) {
      const t = tipoFinal(g);
      const end = this.mem.reservarDados(Math.max(1, tamanho(tirarRef(t))), alinhamento(tirarRef(t)));
      this.globais[g.slot] = { v: valorVazio(t), end };
    }
    for (const g of this.prog.globais) {
      const t = tipoFinal(g);
      const cel = this.globais[g.slot];
      this.temps.push([]);
      try {
        this.iniciarPorPlano(cel, t, (g.v as unknown as { plano?: Plano }).plano ?? { k: 'nada' }, g.v);
      } finally {
        this.fimDaExpressao();
      }
      if (precisaDestruir(t)) this.destruirNoFim.push({ cel, tipo: t });
    }
  }

  // ---------- chamadas ----------

  /**
   * Chama `f`. Os parâmetros já chegam prontos — o de valor já construído
   * pelo chamador, o de referência já ligado —, porque é no lugar de quem
   * chama que isso acontece no C++. `res` é onde o valor de classe devolvido
   * nasce.
   */
  chamar(f: FuncInfo, params: Cel[], este: Cel | null, res: Cel | null, capturas?: Map<string, Cel>): Cel | null {
    this.passo();
    if (this.pilha.length >= PROFUNDIDADE_MAXIMA_CPP) {
      const s = this.sinal('SIGSEGV', this.sp - 8);
      s.estouroDePilha = true;
      throw s;
    }
    if (f.implicita) return this.implicita(f, params, este);
    if (!f.def?.corpo) throw new Error(`função sem corpo: ${f.nome}`);
    const q: Quadro = { f, locais: new Array(f.nLocais), este, lugar: { arq: f.def.p.arq, lin: f.def.p.lin }, ret: res, sp: this.sp, capturas };
    params.forEach((c, k) => { q.locais[f.params[k].slot] = c; });
    this.pilha.push(q);
    const escoposAntes = this.escopos.length;
    try {
      if (f.especial === 'ctor') this.iniciarMembros(f, este!);
      this.escopos.push([]);
      let fl: Fluxo = NORMAL;
      try {
        fl = this.blocoSemEscopo(f.def.corpo.corpo);
      } finally {
        this.sairEscopo();
      }
      void fl;
      if (f.especial === 'dtor') this.destruirMembros(este!);
      if (f.ret.k === 'void' || f.especial) return null;
      if (q.ret) return q.ret;
      return null;
    } catch (e) {
      if (e instanceof Lancada) while (this.escopos.length > escoposAntes) this.sairEscopo();
      throw e;
    } finally {
      // morrendo, a pilha fica onde está: é dela que o Valgrind lê o que ainda é alcançável
      if (!this.morrendo) { this.pilha.pop(); this.sp = q.sp; }
    }
  }

  /** O que o compilador escreve sozinho: construir sem nada, copiar, mover, atribuir, destruir. */
  implicita(f: FuncInfo, params: Cel[], este: Cel | null): Cel | null {
    const c = f.classe!;
    switch (f.implicita) {
      case 'padrao': this.iniciarMembros(f, este!); return null;
      case 'copia': this.copiarMembros(este!, params[0], c, false); return null;
      case 'movimento': this.copiarMembros(este!, params[0], c, true); return null;
      case 'atrib-copia': this.atribuirMembros(este!, params[0], c, false); return este;
      case 'atrib-mov': this.atribuirMembros(este!, params[0], c, true); return este;
      case 'dtor': this.destruirMembros(este!); return null;
    }
    return null;
  }

  novoObj(def: DefClasse, base: number): Obj {
    const campos: Cel[] = [];
    for (const [i, c] of def.campos.entries()) if (!c.estatico) campos[i] = { v: valorVazio(c.tipo), end: base + c.desloc };
    return { k: 'o', def, campos };
  }

  /** Os campos na ordem em que foram declarados: os da lista do construtor, os com valor escrito na classe, e os outros vazios. */
  iniciarMembros(f: FuncInfo, este: Cel): void {
    const c = f.classe!;
    const obj = this.novoObj(c.def, este.end);
    este.v = obj;
    for (const campo of c.campos) {
      if (campo.estatico) continue;
      const cel = obj.campos[campo.indice];
      const ini = f.inits?.find(x => x.campo === campo.indice);
      this.temps.push([]);
      try {
        if (ini) {
          const plano = (ini.args as unknown as { plano: Plano }).plano;
          this.iniciarPorPlano(cel, campo.tipo, plano, null);
        } else if (campo.init || campo.initArgs) {
          const plano = this.planoDoCampo(campo);
          this.iniciarPorPlano(cel, campo.tipo, plano, null);
        } else {
          this.iniciarPadrao(cel, campo.tipo);
        }
      } finally {
        this.fimDaExpressao();
      }
    }
  }

  planoDoCampo(campo: ClasseInfo['campos'][number]): Plano {
    const v = (campo as unknown as { planoCache?: Plano }).planoCache;
    if (v) return v;
    if (campo.init) return { k: 'expr', e: campo.init };
    return { k: 'std', args: campo.initArgs ?? [], forma: 'chaves' };
  }

  copiarMembros(este: Cel, orig: Cel, c: ClasseInfo, mover: boolean): void {
    const src = orig.v as Obj;
    const obj = this.novoObj(c.def, este.end);
    este.v = obj;
    for (const campo of c.campos) {
      if (campo.estatico) continue;
      const de = src.campos[campo.indice];
      const para = obj.campos[campo.indice];
      if (campo.tipo.k === 'ref') { obj.campos[campo.indice] = de; continue; }
      this.construirDe(para, campo.tipo, de, mover);
    }
  }

  atribuirMembros(este: Cel, orig: Cel, c: ClasseInfo, mover: boolean): void {
    const src = orig.v as Obj, dst = este.v as Obj;
    if (src === dst) return;
    for (const campo of c.campos) {
      if (campo.estatico) continue;
      this.atribuir(dst.campos[campo.indice], campo.tipo, src.campos[campo.indice], mover);
    }
  }

  destruirMembros(este: Cel): void {
    const obj = este.v as Obj;
    if (!obj || !ehObj(obj)) return;
    const c = obj.def.info as ClasseInfo;
    for (let i = c.campos.length - 1; i >= 0; i--) {
      const campo = c.campos[i];
      if (campo.estatico || campo.tipo.k === 'ref') continue;
      this.destruir(obj.campos[campo.indice], campo.tipo);
    }
  }

  // ---------- vida dos objetos ----------

  /** Destrói o valor de um lugar: o destrutor da classe, a memória do contêiner. */
  destruir(cel: Cel, t: TipoCpp): void {
    const u = tirarRef(t);
    if (u.k === 'classe') {
      const c = u.def.info as ClasseInfo;
      if (c.dtor && !c.dtor.implicita) this.chamar(c.dtor, [], cel, null);
      else this.destruirMembros(cel);
      cel.morta = true;
      return;
    }
    if (u.k === 'std') { this.bib.destruir(cel, u); cel.morta = true; return; }
    if (u.k === 'array') {
      const arr = cel.v as unknown as Cel[];
      if (Array.isArray(arr)) for (let i = arr.length - 1; i >= 0; i--) this.destruir(arr[i], u.elem);
    }
  }

  /** Constrói `para` a partir do valor de `de`: cópia, ou movimento quando `mover`. */
  construirDe(para: Cel, t: TipoCpp, de: Cel, mover: boolean): void {
    const u = tirarRef(t);
    if (u.k === 'classe') {
      const c = u.def.info as ClasseInfo;
      const f = mover && c.movimento && c.movimento.igual !== 'delete' ? c.movimento : c.copia!;
      this.chamar(f, [de], para, null);
      return;
    }
    if (u.k === 'std') { this.bib.construirDe(para, u, de, mover); return; }
    if (u.k === 'array') {
      const src = de.v as unknown as Cel[];
      const elem = u.elem;
      const passo = tamanho(elem);
      para.v = src.map((x, i) => { const c: Cel = { v: undefined, end: para.end + i * passo }; this.construirDe(c, elem, x, mover); return c; }) as unknown as Val;
      return;
    }
    para.v = copiarEscalar(de.v);
  }

  atribuir(para: Cel, t: TipoCpp, de: Cel, mover: boolean): void {
    const u = tirarRef(t);
    if (u.k === 'classe') {
      const c = u.def.info as ClasseInfo;
      const f = mover && c.atribMov && c.atribMov.igual !== 'delete' ? c.atribMov : c.atribCopia!;
      this.chamar(f, [de], para, null);
      return;
    }
    if (u.k === 'std') { this.bib.atribuir(para, u, de, mover); return; }
    para.v = copiarEscalar(de.v);
  }

  iniciarPadrao(cel: Cel, t: TipoCpp): void {
    const u = tirarRef(t);
    if (u.k === 'classe') {
      const c = u.def.info as ClasseInfo;
      const f = c.ctores.find(x => x.params.every(p => p.padrao) && x.igual !== 'delete')!;
      this.chamar(f, f.params.map(() => ({ v: undefined, end: 0 })), cel, null);
      return;
    }
    if (u.k === 'std') { this.bib.padrao(cel, u); return; }
    if (u.k === 'array') {
      const passo = tamanho(u.elem);
      const arr: Cel[] = [];
      for (let i = 0; i < (u.n ?? 0); i++) { const c: Cel = { v: valorVazio(u.elem), end: cel.end + i * passo }; this.iniciarPadrao(c, u.elem); arr.push(c); }
      cel.v = arr as unknown as Val;
      return;
    }
    cel.v = valorVazio(u);
  }

  /** O começo de uma variável, pelo plano que o analisador deixou. */
  iniciarPorPlano(cel: Cel, t: TipoCpp, plano: Plano, v: VarDecl | null): void {
    void v;
    switch (plano.k) {
      case 'nada': this.iniciarPadrao(cel, t); return;
      case 'expr': this.inicializarDe(cel, t, plano.e as E); return;
      case 'ctor': {
        const params = this.prepararArgs(plano.f, plano.args as E[]);
        this.chamar(plano.f, params, cel, null);
        return;
      }
      case 'agregado': this.agregado(cel, t, plano.itens as E[], plano.campos); return;
      case 'lista': {
        const u = tirarRef(t);
        if (u.k === 'array') {
          const passo = tamanho(u.elem);
          const arr: Cel[] = [];
          for (let i = 0; i < (u.n ?? plano.itens.length); i++) {
            const c: Cel = { v: valorVazio(u.elem), end: cel.end + i * passo };
            if (i < plano.itens.length) this.inicializarDe(c, u.elem, plano.itens[i] as E);
            else this.iniciarPadrao(c, u.elem);
            arr.push(c);
          }
          cel.v = arr as unknown as Val;
          return;
        }
        cel.v = plano.itens.length ? this.valor(plano.itens[0] as E) : valorVazio(u);
        return;
      }
      case 'std': this.bib.construirComArgs(cel, tirarRef(t) as Extract<TipoCpp, { k: 'std' }>, plano.args as E[]); return;
    }
  }

  agregado(cel: Cel, t: TipoCpp, itens: E[], campos: number[]): void {
    const def = (tirarRef(t) as { def: DefClasse }).def;
    const c = def.info as ClasseInfo;
    const obj = this.novoObj(def, cel.end);
    cel.v = obj;
    for (const campo of c.campos) {
      if (campo.estatico) continue;
      const k = campos.indexOf(campo.indice);
      const dest = obj.campos[campo.indice];
      if (k >= 0 && k < itens.length) this.inicializarDe(dest, campo.tipo, itens[k]);
      else if (campo.init) this.inicializarDe(dest, campo.tipo, campo.init as E);
      else this.iniciarPadrao(dest, campo.tipo);
    }
  }

  /** Inicia `cel` com o valor de uma expressão: o temporário de mesmo tipo é roubado, sem cópia nenhuma. */
  inicializarDe(cel: Cel, t: TipoCpp, e: E): void {
    const u = tirarRef(t);
    if (e.k === 'lista') { this.lista(cel, u, e); return; }
    if (u.k === 'classe' || u.k === 'std') {
      const src = this.lugar(e);
      if (src === cel) return;
      if (this.temporarioDe(src, e) && mesmoDono(src, u)) { this.roubar(src, cel); return; }
      this.construirDe(cel, u, src, e.cat === 'x' || this.temporarioDe(src, e));
      return;
    }
    if (u.k === 'array') {
      if (e.k === 'str') { cel.v = this.bib.arranjoDeTexto(e.bytes, cel.end) as unknown as Val; return; }
      this.construirDe(cel, u, this.lugar(e), false);
      return;
    }
    cel.v = this.valor(e);
  }

  lista(cel: Cel, t: TipoCpp, e: E): void {
    const l = e as Extract<Expr, { k: 'lista' }> & E;
    if (t.k === 'std') { this.bib.daLista(cel, t, l.itens as E[]); return; }
    if (t.k === 'classe') {
      const r = l.r!;
      if (r.k === 'agregado') { this.agregado(cel, t, l.itens as E[], r.campos); return; }
      if (r.k === 'ctor') { this.chamar(r.f, this.prepararArgs(r.f, l.itens as E[]), cel, null); return; }
    }
    if (t.k === 'array') { this.iniciarPorPlano(cel, t, { k: 'lista', itens: l.itens }, null); return; }
    cel.v = l.itens.length ? this.valor(l.itens[0] as E) : valorVazio(t);
  }

  // ---------- temporários ----------

  temp(cel: Cel, t: TipoCpp): Cel {
    const pilha = this.temps[this.temps.length - 1];
    if (pilha) pilha.push({ cel, tipo: t });
    (cel as Cel & { temp?: boolean }).temp = true;
    return cel;
  }

  ehTemp(c: Cel): boolean { return !!(c as Cel & { temp?: boolean }).temp && !(c as Cel & { roubada?: boolean }).roubada; }

  /**
   * O temporário que se pode roubar é o que a expressão produziu, e não o que
   * ela nomeia: um parâmetro `const Ficha& f` ligado ao `Ficha{...}` de quem
   * chamou é lvalue, e o `push_back(f)` copia. Olhando só a célula, ele movia,
   * e o Valgrind contava uma cópia a menos por ficha do que o g++.
   */
  temporarioDe(c: Cel, e: { cat?: string }): boolean { return this.ehTemp(c) && (e.cat !== 'l' || this.convertidos.has(c)); }

  /** O que uma conversão acabou de criar é temporário novo, mesmo vindo de um lvalue: o `"texto"` que vira `std::string`. */
  private convertidos = new WeakSet<Cel>();

  /** O temporário vira o objeto de destino, sem cópia: é a elisão do C++17. */
  roubar(src: Cel, dest: Cel): void {
    (src as Cel & { roubada?: boolean }).roubada = true;
    dest.v = src.v;
    if (ehObj(dest.v)) reenderecar(dest.v, dest.end);
  }

  /** O fim da expressão inteira: os temporários morrem, do último para o primeiro. */
  fimDaExpressao(): void {
    const ts = this.temps.pop() ?? [];
    for (let i = ts.length - 1; i >= 0; i--) {
      const t = ts[i];
      if ((t.cel as Cel & { roubada?: boolean }).roubada) continue;
      this.destruir(t.cel, t.tipo);
    }
  }

  expressaoInteira<T>(f: () => T): T {
    this.temps.push([]);
    try {
      return f();
    } finally {
      // num erro que mata o processo, ninguém mais destrói nada
      this.fimDaExpressaoSeVivo();
    }
  }

  morrendo = false;
  fimDaExpressaoSeVivo(): void {
    if (this.morrendo) { this.temps.pop(); return; }
    this.fimDaExpressao();
  }

  sairEscopo(): void {
    const objs = this.escopos.pop() ?? [];
    if (this.morrendo) return;
    for (let i = objs.length - 1; i >= 0; i--) this.destruir(objs[i].cel, objs[i].tipo);
  }

  // ---------- comandos ----------

  blocoSemEscopo(corpo: Stmt[]): Fluxo {
    for (const s of corpo) {
      const r = this.comando(s);
      if (r !== NORMAL) return r;
    }
    return NORMAL;
  }

  bloco(corpo: Stmt[]): Fluxo {
    this.escopos.push([]);
    let ok = false;
    try {
      const r = this.blocoSemEscopo(corpo);
      ok = true;
      return r;
    } finally {
      if (ok) this.sairEscopo();
      else this.desfazerEscopoNaExcecao();
    }
  }

  /** Numa exceção do C++, os objetos do bloco morrem; numa falha que mata o processo, não. */
  desfazerEscopoNaExcecao(): void {
    if (this.morrendo) { this.escopos.pop(); return; }
    this.sairEscopo();
  }

  comandoIsolado(s: Stmt): Fluxo {
    if (s.k === 'bloco') return this.bloco(s.corpo);
    return this.bloco([s]);
  }

  quadro(): Quadro { return this.pilha[this.pilha.length - 1]; }

  comando(s: Stmt): Fluxo {
    this.passo();
    this.quadro().lugar.lin = s.p.lin;
    switch (s.k) {
      case 'bloco': return this.bloco(s.corpo);
      case 'vazio': return NORMAL;
      case 'decl':
        for (const v of s.vars) { this.quadro().lugar.lin = v.p.lin; this.declarar(v); }
        return NORMAL;
      case 'expr':
        this.expressaoInteira(() => this.avaliar(s.e as E));
        return NORMAL;
      case 'if': {
        const c = this.expressaoInteira(() => this.verdade(s.c as E));
        if (c) return this.comandoIsolado(s.entao);
        if (s.senao) return this.comandoIsolado(s.senao);
        return NORMAL;
      }
      case 'while':
        for (;;) {
          this.quadro().lugar.lin = s.p.lin;
          if (!this.expressaoInteira(() => this.verdade(s.c as E))) return NORMAL;
          const r = this.comandoIsolado(s.corpo);
          if (r === BREAK) return NORMAL;
          if (r === RETURN) return r;
        }
      case 'do':
        for (;;) {
          const r = this.comandoIsolado(s.corpo);
          if (r === BREAK) return NORMAL;
          if (r === RETURN) return r;
          this.quadro().lugar.lin = s.p.lin;
          if (!this.expressaoInteira(() => this.verdade(s.c as E))) return NORMAL;
        }
      case 'for': {
        this.escopos.push([]);
        let ok = false;
        try {
          if (s.ini) this.comando(s.ini);
          for (;;) {
            this.quadro().lugar.lin = s.p.lin;
            if (s.c && !this.expressaoInteira(() => this.verdade(s.c as E))) break;
            const r = this.comandoIsolado(s.corpo);
            if (r === BREAK) break;
            if (r === RETURN) { ok = true; return r; }
            this.quadro().lugar.lin = s.p.lin;
            if (s.passo) this.expressaoInteira(() => this.avaliar(s.passo as E));
            this.passo();
          }
          ok = true;
          return NORMAL;
        } finally {
          if (ok) this.sairEscopo(); else this.desfazerEscopoNaExcecao();
        }
      }
      case 'rangefor': return this.paraDeIntervalo(s);
      case 'switch': return this.escolha(s);
      case 'case': case 'default': return this.comando(s.s);
      case 'break': return BREAK;
      case 'continue': return CONTINUE;
      case 'return': return this.retorno(s);
      case 'try': return this.tentar(s);
    }
  }

  declarar(v: VarDecl): void {
    const q = this.quadro();
    const dv = v as VarDecl & { slot?: number; slots?: number[]; tipoFinal?: TipoCpp; plano?: Plano };
    const t = dv.tipoFinal!;
    if (dv.slots) {
      // auto [a, b] = par
      this.expressaoInteira(() => {
        const src = this.lugar(v.init as E);
        const par = src.v as Par;
        if (t.k === 'ref') { q.locais[dv.slots![0]] = par.a; q.locais[dv.slots![1]] = par.b; return; }
        const tp = tirarRef((v.init as E).tipo!) as Extract<TipoCpp, { k: 'std' }>;
        const a: Cel = { v: undefined, end: this.empilhar(tp.args[0]) };
        const b: Cel = { v: undefined, end: this.empilhar(tp.args[1]) };
        this.construirDe(a, tp.args[0], par.a, false);
        this.construirDe(b, tp.args[1], par.b, false);
        q.locais[dv.slots![0]] = a;
        q.locais[dv.slots![1]] = b;
        this.registrarNoEscopo(a, tp.args[0]);
        this.registrarNoEscopo(b, tp.args[1]);
      });
      return;
    }
    const slot = dv.slot!;
    if (t.k === 'ref') {
      this.expressaoInteira(() => {
        const e = (dv.plano as { e: E }).e;
        const c = this.lugar(e);
        // o temporário ligado a uma referência constante vive o bloco inteiro
        if (this.temporarioDe(c, e)) { const nova: Cel = { v: undefined, end: c.end }; this.roubar(c, nova); q.locais[slot] = nova; this.registrarNoEscopo(nova, tirarRef(t)); return; }
        q.locais[slot] = c;
      });
      return;
    }
    // o local devolvido por todos os `return` mora direto no lugar do resultado
    const nrvo = q.f.nrvo === slot && q.ret;
    const cel: Cel = nrvo ? q.ret! : { v: valorVazio(t), end: this.empilhar(t) };
    q.locais[slot] = cel;
    this.expressaoInteira(() => this.iniciarPorPlano(cel, t, dv.plano ?? { k: 'nada' }, v));
    if (!nrvo && precisaDestruir(t)) this.registrarNoEscopo(cel, t);
  }

  registrarNoEscopo(cel: Cel, t: TipoCpp): void {
    const e = this.escopos[this.escopos.length - 1];
    if (e && precisaDestruir(t)) e.push({ cel, tipo: t });
  }

  paraDeIntervalo(s: Extract<Stmt, { k: 'rangefor' }>): Fluxo {
    this.escopos.push([]);
    this.temps.push([]);
    let ok = false;
    try {
      const col = this.lugar(s.colecao as E);
      const elems = this.bib.elementos(col, tirarRef((s.colecao as E).tipo!));
      const v = s.v as VarDecl & { slot?: number; slots?: number[]; tipoFinal?: TipoCpp };
      const t = v.tipoFinal!;
      const q = this.quadro();
      /* No -O0 cada volta chama o operator!=, o operator++ e o operator* do iterador. */
      const doStd = tirarRef((s.colecao as E).tipo!).k === 'std';
      for (let i = 0; i < elems.length; i++) {
        this.quadro().lugar.lin = s.p.lin;
        if (doStd) this.gastar(this.custo.volta);
        const el = elems[i]();
        this.escopos.push([]);
        let ok2 = false;
        let r: Fluxo = NORMAL;
        try {
          if (v.slots) {
            const par = el.cel.v as Par;
            if (t.k === 'ref' || (v.tipo.mods.includes('&'))) { q.locais[v.slots[0]] = par.a; q.locais[v.slots[1]] = par.b; }
            else {
              const tp = tirarRef(el.tipo) as Extract<TipoCpp, { k: 'std' }>;
              const a: Cel = { v: undefined, end: this.empilhar(tp.args[0]) }, b: Cel = { v: undefined, end: this.empilhar(tp.args[1]) };
              this.construirDe(a, tp.args[0], par.a, false); this.construirDe(b, tp.args[1], par.b, false);
              q.locais[v.slots[0]] = a; q.locais[v.slots[1]] = b;
              this.registrarNoEscopo(a, tp.args[0]); this.registrarNoEscopo(b, tp.args[1]);
            }
          } else if (t.k === 'ref') q.locais[v.slot!] = el.cel;
          else {
            const c: Cel = { v: undefined, end: this.empilhar(t) };
            this.construirDe(c, t, el.cel, false);
            q.locais[v.slot!] = c;
            this.registrarNoEscopo(c, t);
          }
          r = this.comandoIsolado(s.corpo);
          ok2 = true;
        } finally {
          if (ok2) this.sairEscopo(); else this.desfazerEscopoNaExcecao();
        }
        if (r === BREAK) break;
        if (r === RETURN) { ok = true; return r; }
        this.passo();
      }
      ok = true;
      return NORMAL;
    } finally {
      if (ok) { this.fimDaExpressao(); this.sairEscopo(); }
      else { this.fimDaExpressaoSeVivo(); this.desfazerEscopoNaExcecao(); }
    }
  }

  escolha(s: Extract<Stmt, { k: 'switch' }>): Fluxo {
    const v = this.expressaoInteira(() => this.valor(s.c as E) as number);
    const corpo = s.corpo.k === 'bloco' ? s.corpo.corpo : [s.corpo];
    let inicio = corpo.findIndex(x => x.k === 'case' && this.valor(x.v as E) === v);
    if (inicio < 0) inicio = corpo.findIndex(x => x.k === 'default');
    if (inicio < 0) return NORMAL;
    this.escopos.push([]);
    let ok = false;
    try {
      for (let i = inicio; i < corpo.length; i++) {
        const r = this.comando(corpo[i]);
        if (r === BREAK) { ok = true; return NORMAL; }
        if (r !== NORMAL) { ok = true; return r; }
      }
      ok = true;
      return NORMAL;
    } finally {
      if (ok) this.sairEscopo(); else this.desfazerEscopoNaExcecao();
    }
  }

  retorno(s: Extract<Stmt, { k: 'return' }>): Fluxo {
    const q = this.quadro();
    if (!s.e) return RETURN;
    const f = q.f;
    const t = f.ret;
    this.expressaoInteira(() => {
      const e = s.e as E;
      if (t.k === 'ref') { q.ret = this.lugar(e); return; }
      if (t.k === 'classe' || t.k === 'std') {
        const dest = q.ret ?? (q.ret = { v: undefined, end: this.empilhar(t) });
        if (e.k === 'nome' && e.r?.k === 'local' && e.r.slot === f.nrvo) return;
        if (e.k === 'lista') { this.lista(dest, t, e); return; }
        const src = this.lugar(e);
        if (this.temporarioDe(src, e) && mesmoDono(src, t)) { this.roubar(src, dest); return; }
        // devolver um local é mover, se der
        const local = e.k === 'nome' && e.r?.k === 'local' && e.r.slot >= f.params.length - 0;
        this.construirDe(dest, t, src, local || e.cat === 'x');
        return;
      }
      q.ret = { v: this.valor(e), end: 0 };
    });
    return RETURN;
  }

  tentar(s: Extract<Stmt, { k: 'try' }>): Fluxo {
    const pilhaAntes = this.pilha.length;
    const escoposAntes = this.escopos.length;
    const tempsAntes = this.temps.length;
    this.tratadores.push(s.capturas.map(c => c.todas ? null : (c.v as unknown as { tipoCatch?: TipoCpp } | undefined)?.tipoCatch ?? null));
    const nivel = this.tratadores.length;
    try {
      return this.bloco(s.corpo.corpo);
    } catch (x) {
      this.tratadores.length = nivel - 1;
      if (!(x instanceof Lancada)) throw x;
      while (this.escopos.length > escoposAntes) this.sairEscopo();
      this.temps.length = tempsAntes;
      this.pilha.length = pilhaAntes;
      for (const c of s.capturas) {
        const tc = (c.v as unknown as { tipoCatch?: TipoCpp } | undefined)?.tipoCatch;
        if (!c.todas && !casaCaptura(tc!, x.tipo)) continue;
        this.escopos.push([]);
        let ok = false;
        try {
          if (c.v?.nome) {
            const slot = (c.v as unknown as { slot: number }).slot;
            if (tc!.k === 'ref') this.quadro().locais[slot] = x.valor;
            else {
              const cel: Cel = { v: undefined, end: this.empilhar(tc!) };
              this.construirDe(cel, tc!, x.valor, false);
              this.quadro().locais[slot] = cel;
              this.registrarNoEscopo(cel, tc!);
            }
          }
          const r = this.blocoSemEscopo(c.corpo.corpo);
          ok = true;
          return r;
        } finally {
          if (ok) this.sairEscopo(); else this.desfazerEscopoNaExcecao();
          if (ok) this.bib.liberarExcecao(x);
        }
      }
      throw x;
    } finally {
      if (this.tratadores.length >= nivel) this.tratadores.length = nivel - 1;
    }
  }

  // ---------- expressões ----------

  verdade(e: E): boolean {
    const c = this.avaliar(e);
    return this.bib.paraBool(c, tirarRef(e.conv ?? e.tipo!));
  }

  valor(e: E): Val {
    return this.avaliar(e).v;
  }

  /** O lugar de uma expressão: a própria célula quando é lvalue; um temporário quando é valor de classe. */
  lugar(e: E): Cel { return this.avaliar(e); }

  avaliar(e: E): Cel {
    this.passo();
    let c = this.avaliar0(e);
    if (e.conv) {
      const d = this.converter(c, e);
      if (d !== c) this.convertidos.add(d);
      c = d;
    }
    return c;
  }

  /** A conversão implícita que o analisador pendurou na expressão. */
  converter(c: Cel, e: E): Cel {
    const de = tirarRef(e.tipo!), para = e.conv!;
    if (para.k === 'std' && para.nome === 'string' && !(de.k === 'std' && de.nome === 'string')) {
      const nova = this.temp(this.novaCelTemp(para), para);
      nova.v = this.bib.novaString(this.bib.textoDeValor(c.v, de));
      return nova;
    }
    if (para.k === 'classe' && e.convCtor) {
      const nova = this.temp(this.novaCelTemp(para), para);
      this.chamar(e.convCtor, [c], nova, null);
      return nova;
    }
    if (para.k === 'classe' || para.k === 'std') {
      if (de.k === para.k && (para.k === 'classe' ? (de as { def: DefClasse }).def === para.def : true)) {
        if (this.temporarioDe(c, e)) return c;
        // cópia para um lugar novo (o `auto` de um lugar, o throw de um lugar)
        const nova = this.temp(this.novaCelTemp(para), para);
        this.construirDe(nova, para, c, e.cat === 'x');
        return nova;
      }
      if (para.k === 'std') return this.bib.converterStd(c, de, para);
      return c;
    }
    return { v: converterNumero(c.v, de, para), end: 0 };
  }

  avaliar0(e: E): Cel {
    switch (e.k) {
      case 'int': return { v: e.v, end: 0 };
      case 'real': return { v: e.float ? Math.fround(e.v) : e.v, end: 0 };
      case 'chr': return { v: e.v, end: 0 };
      case 'bool': return { v: e.v ? 1 : 0, end: 0 };
      case 'nullptr': case 'null': return { v: e.k === 'null' ? 0 : NULO, end: 0 };
      case 'str': return { v: this.bib.literal(e), end: 0 };
      case 'this': {
        const q = this.quadro();
        const este = q.capturas?.get('this') ? ((q.capturas.get('this')!.v as Ptr).cel) : q.este;
        return { v: { k: 'p', cel: este, end: este?.end ?? 0 }, end: 0 };
      }
      case 'nome': return this.nome(e);
      case 'un': return this.unario(e);
      case 'pos': return this.posfixo(e);
      case 'bin': return this.binario(e);
      case 'atrib': return this.atribuicao(e);
      case 'cond': return this.verdade(e.c as E) ? this.avaliar(e.a as E) : this.avaliar(e.b as E);
      case 'call': return this.chamada(e);
      case 'idx': return this.indice(e);
      case 'membro': return this.membro(e);
      case 'construir': return this.construir(e);
      case 'lista': {
        const t = e.tipo!;
        const c = this.temp(this.novaCelTemp(t), t);
        this.lista(c, t, e);
        return c;
      }
      case 'new': return this.novo(e);
      case 'delete': this.apagar(e); return { v: undefined, end: 0 };
      case 'cast': return this.avaliar(e.a as E);
      case 'sizeof': return { v: (e as unknown as { tam: number }).tam, end: 0 };
      case 'lambda': return this.lambda(e);
      case 'virgula': this.avaliar(e.a as E); return this.avaliar(e.b as E);
      case 'throw': return this.lancar(e);
    }
  }

  nome(e: E): Cel {
    const r = e.r!;
    const q = this.quadro();
    switch (r.k) {
      case 'local': return q.locais[r.slot];
      case 'global': return this.globais[r.slot];
      case 'campo': {
        const este = q.capturas?.get('this') ? ((q.capturas.get('this')!.v as Ptr).cel!) : q.este!;
        return (este.v as Obj).campos[r.indice];
      }
      case 'captura': return q.capturas!.get((e as Extract<Expr, { k: 'nome' }>).partes[0].nome)!;
      case 'fluxo': return { v: { k: 'fx', qual: r.qual }, end: 0 };
      case 'manip': return { v: this.bib.manipulador(r.nome), end: 0 };
      case 'func': return { v: { k: 'l', id: -r.f.id, capturas: new Map() } as Lam, end: 0, funcao: r.f } as Cel;
      case 'std': return { v: undefined, end: 0 };
    }
    throw new Error(`resolução de nome inesperada: ${r.k}`);
  }

  unario(e: Extract<Expr, { k: 'un' }> & E): Cel {
    if (e.r?.k === 'sobrecarga') return this.chamarOperador(e.r.f, e.r.membro, [e.a as E], e);
    if (e.r?.k === 'opStd') return this.bib.unarioStd(e.op, this.lugar(e.a as E), tirarRef((e.a as E).tipo!), e);
    switch (e.op) {
      case '-': return { v: converterNumero(-(this.valor(e.a as E) as number), e.tipo!, e.tipo!), end: 0 };
      case '+': return { v: this.valor(e.a as E), end: 0 };
      case '~': return { v: converterNumero(~(this.valor(e.a as E) as number), e.tipo!, e.tipo!), end: 0 };
      case '!': return { v: this.verdade(e.a as E) ? 0 : 1, end: 0 };
      case '*': {
        const c = this.avaliar(e.a as E);
        return this.deref(c.v as Ptr | Cel[], (e.a as E).tipo!);
      }
      case '&': {
        const c = this.lugar(e.a as E);
        return { v: { k: 'p', cel: c, end: c.end } as Ptr, end: 0 };
      }
      case '++': case '--': {
        const c = this.lugar(e.a as E);
        const t = e.tipo!;
        if (t.k === 'ptr') c.v = this.andar(c.v as Ptr, e.op === '++' ? 1 : -1, t);
        else c.v = converterNumero((c.v as number) + (e.op === '++' ? 1 : -1), t, t);
        return c;
      }
    }
    throw new Error(`operador ${e.op}`);
  }

  posfixo(e: Extract<Expr, { k: 'pos' }> & E): Cel {
    if (e.r?.k === 'sobrecarga') return this.chamarOperador(e.r.f, e.r.membro, [e.a as E, { k: 'int', v: 0, sufixo: '', texto: '0', ini: e.opP, fim: e.opP, tipo: { k: 'int', nome: 'int' }, cat: 'pr' } as E], e);
    if (e.r?.k === 'opStd') return this.bib.posfixoStd(e.op, this.lugar(e.a as E), tirarRef((e.a as E).tipo!));
    const c = this.lugar(e.a as E);
    const antes = c.v;
    const t = tirarRef((e.a as E).tipo!);
    if (t.k === 'ptr') c.v = this.andar(c.v as Ptr, e.op === '++' ? 1 : -1, t);
    else c.v = converterNumero((c.v as number) + (e.op === '++' ? 1 : -1), t, t);
    return { v: antes, end: 0 };
  }

  /** O que está no lugar para onde o ponteiro aponta — ou a falha de segmentação. */
  deref(p: Ptr | Cel[], t: TipoCpp): Cel {
    if (Array.isArray(p)) return p[0];
    if (!p || p.end === 0 || (!p.cel && !p.arr)) throw this.sinal('SIGSEGV', 0);
    if (p.arr) {
      const i = p.idx ?? 0;
      const c = p.arr[i];
      if (!c) { this.bib.acessoFora(p, t); return { v: 0, end: p.end }; }
      if (c.morta && c.bloco) this.bib.acessoMorto(c, t);
      return c;
    }
    if (p.cel!.morta && (p.cel as Cel).bloco) this.bib.acessoMorto(p.cel!, t);
    return p.cel!;
  }

  andar(p: Ptr | Cel[], n: number, t: TipoCpp): Ptr {
    if (Array.isArray(p)) return { k: 'p', cel: p[n] ?? null, arr: p, idx: n, end: (p[0]?.end ?? 0) + n * tamanho((t as { alvo: TipoCpp }).alvo ?? t) };
    const passo = tamanho((t as { alvo: TipoCpp }).alvo ?? { k: 'int', nome: 'int' });
    if (p.arr) {
      const i = (p.idx ?? 0) + n;
      return { k: 'p', cel: p.arr[i] ?? null, arr: p.arr, idx: i, end: p.end + n * passo };
    }
    return { k: 'p', cel: n === 0 ? p.cel : null, end: p.end + n * passo };
  }

  binario(e: Extract<Expr, { k: 'bin' }> & E): Cel {
    if (e.r?.k === 'sobrecarga') return this.chamarOperador(e.r.f, e.r.membro, [e.a as E, e.b as E], e);
    if (e.r?.k === 'opStd') return this.bib.binarioStd(e);
    if (e.op === '&&') return { v: this.verdade(e.a as E) && this.verdade(e.b as E) ? 1 : 0, end: 0 };
    if (e.op === '||') return { v: this.verdade(e.a as E) || this.verdade(e.b as E) ? 1 : 0, end: 0 };
    const ca = this.avaliar(e.a as E);
    const cb = this.avaliar(e.b as E);
    const ta = tirarRef((e.a as E).tipo!), tb = tirarRef((e.b as E).tipo!);
    const a = ca.v, b = cb.v;
    if (ehPonteiroVal(a, ta) || ehPonteiroVal(b, tb)) return { v: this.contaDePonteiro(e.op, a, b, ta, tb), end: 0 };
    const t = (e as unknown as { opTipo: TipoCpp }).opTipo ?? e.tipo!;
    const x = converterNumero(a as number, ta, t), y = converterNumero(b as number, tb, t);
    return { v: this.conta(e.op, x, y, t, e), end: 0 };
  }

  conta(op: string, x: number, y: number, t: TipoCpp, e?: E): number {
    if (ehInteiro(t) && tamanho(t) === 8 && CONTAS_QUE_CRESCEM.has(op)) conferirSessentaEQuatro(op, x, y, t);
    switch (op) {
      case '+': return converterNumero(x + y, t, t);
      case '-': return converterNumero(x - y, t, t);
      case '*': return ehInteiro(t) ? converterNumero(multiplicarInteiro(x, y, t), t, t) : converterNumero(x * y, t, t);
      case '/':
        if (ehInteiro(t)) { if (y === 0) throw this.sinal('SIGFPE'); return converterNumero(Math.trunc(x / y), t, t); }
        return converterNumero(x / y, t, t);
      case '%': if (y === 0) throw this.sinal('SIGFPE'); return converterNumero(x % y, t, t);
      case '<': return x < y ? 1 : 0;
      case '>': return x > y ? 1 : 0;
      case '<=': return x <= y ? 1 : 0;
      case '>=': return x >= y ? 1 : 0;
      case '==': return x === y ? 1 : 0;
      case '!=': return x !== y ? 1 : 0;
      case '<<': return converterNumero(Number(BigInt.asIntN(64, BigInt(Math.trunc(x)) << BigInt(y))), t, t);
      case '>>': return converterNumero(Math.trunc(x / 2 ** y), t, t);
      case '&': return converterNumero(Number(BigInt(Math.trunc(x)) & BigInt(Math.trunc(y))), t, t);
      case '|': return converterNumero(Number(BigInt(Math.trunc(x)) | BigInt(Math.trunc(y))), t, t);
      case '^': return converterNumero(Number(BigInt(Math.trunc(x)) ^ BigInt(Math.trunc(y))), t, t);
    }
    void e;
    throw new Error(`operador ${op}`);
  }

  contaDePonteiro(op: string, a: Val, b: Val, ta: TipoCpp, tb: TipoCpp): Val {
    const end = (v: Val) => (Array.isArray(v) ? ((v as Cel[])[0]?.end ?? 0) : ehPtr(v) ? v.end : (v as number));
    if (op === '+' && typeof b === 'number' && ta.k !== 'int') return this.andar(a as Ptr, b, ta.k === 'array' ? { k: 'ptr', alvo: ta.elem } : ta);
    if (op === '+' && typeof a === 'number') return this.andar(b as Ptr, a, tb.k === 'array' ? { k: 'ptr', alvo: tb.elem } : tb);
    if (op === '-' && typeof b === 'number' && !(tb.k === 'ptr')) return this.andar(a as Ptr, -b, ta.k === 'array' ? { k: 'ptr', alvo: ta.elem } : ta);
    if (op === '-') { const passo = tamanho((ta as { alvo?: TipoCpp; elem?: TipoCpp }).alvo ?? (ta as { elem: TipoCpp }).elem); return (end(a) - end(b)) / passo; }
    const x = end(a), y = end(b);
    switch (op) {
      case '==': return x === y ? 1 : 0;
      case '!=': return x !== y ? 1 : 0;
      case '<': return x < y ? 1 : 0;
      case '>': return x > y ? 1 : 0;
      case '<=': return x <= y ? 1 : 0;
      case '>=': return x >= y ? 1 : 0;
    }
    throw new Error(`ponteiro ${op}`);
  }

  atribuicao(e: Extract<Expr, { k: 'atrib' }> & E): Cel {
    if (e.r?.k === 'sobrecarga') return this.chamarOperador(e.r.f, e.r.membro, [e.a as E, e.b as E], e);
    if (e.r?.k === 'opStd') return this.bib.atribuicaoStd(e);
    // o lado direito primeiro, como o C++17 manda na atribuição
    const cb = this.avaliar(e.b as E);
    const c = this.lugar(e.a as E);
    const t = tirarRef((e.a as E).tipo!);
    if (e.op === '=') { c.v = t.k === 'ptr' ? cb.v : (typeof cb.v === 'number' ? converterNumero(cb.v, tirarRef((e.b as E).conv ?? (e.b as E).tipo!), t) : cb.v); return c; }
    const op = e.op.slice(0, -1);
    if (t.k === 'ptr') { c.v = this.andar(c.v as Ptr, op === '+' ? cb.v as number : -(cb.v as number), t); return c; }
    const ot = (e as unknown as { opTipo: TipoCpp }).opTipo;
    const r = this.conta(op, converterNumero(c.v as number, t, ot), converterNumero(cb.v as number, tirarRef((e.b as E).tipo!), ot), ot);
    c.v = converterNumero(r, ot, t);
    return c;
  }

  indice(e: Extract<Expr, { k: 'idx' }> & E): Cel {
    if (e.r?.k === 'sobrecarga') return this.chamarOperador(e.r.f, e.r.membro, [e.a as E, e.i as E], e);
    if (e.r?.k === 'opStd') return this.bib.indiceStd(e);
    const ca = this.avaliar(e.a as E);
    const i = this.valor(e.i as E) as number;
    const ta = tirarRef((e.a as E).tipo!);
    if (ta.k === 'array') {
      const arr = ca.v as unknown as Cel[];
      const c = arr[i];
      if (!c) { const p: Ptr = { k: 'p', cel: null, end: ca.end + i * tamanho(ta.elem) }; this.bib.acessoFora(p, ta.elem); return { v: 0, end: p.end }; }
      return c;
    }
    return this.deref(this.andar(ca.v as Ptr, i, ta), ta);
  }

  membro(e: Extract<Expr, { k: 'membro' }> & E): Cel {
    const r = e.r!;
    let obj: Cel;
    if (r.k === 'global') return this.globais[r.slot];
    const a = this.avaliar(e.a as E);
    if (e.seta) obj = this.bib.alvoDaSeta(a, tirarRef((e.a as E).tipo!));
    else obj = a;
    if (r.k === 'campo') {
      const o = obj.v as Obj;
      if (!o || !ehObj(o)) throw this.sinal('SIGSEGV', obj.end);
      return o.campos[r.indice];
    }
    if (r.k === 'par') return r.qual === 'a' ? (obj.v as Par).a : (obj.v as Par).b;
    throw new Error('membro');
  }

  // ---------- chamadas ----------

  chamada(e: Extract<Expr, { k: 'call' }> & E): Cel {
    const r = e.r!;
    if (r.k === 'chamadaStd') return this.bib.chamada(e, r);
    if (r.k === 'chamadaLambda') {
      const l = this.avaliar(e.f as E).v as Lam;
      return this.chamarLambda(l, e.args as E[], e);
    }
    if (r.k === 'sobrecarga') return this.chamarOperador(r.f, true, [e.f as E, ...(e.args as E[])], e);
    if (r.k !== 'chamada') throw new Error(`chamada ${r.k}`);
    const f = r.f;
    let este: Cel | null = null;
    if (r.obj) {
      const o = this.avaliar(r.obj as E);
      este = r.seta ? this.bib.alvoDaSeta(o, tirarRef((r.obj as E).tipo!)) : o;
      if (r.seta && (!este || !este.v)) throw this.sinal('SIGSEGV', 0);
    } else if (r.thisImplicito) {
      const q = this.quadro();
      este = q.capturas?.get('this') ? ((q.capturas.get('this')!.v as Ptr).cel) : q.este;
    }
    const params = this.prepararArgs(f, e.args as E[]);
    return this.resultado(f, params, este, e);
  }

  /** Chama e entrega o resultado: o de classe nasce num temporário; o de referência é o próprio lugar. */
  resultado(f: FuncInfo, params: Cel[], este: Cel | null, e: E): Cel {
    const t = f.ret;
    if (t.k === 'classe' || t.k === 'std') {
      const res = this.temp(this.novaCelTemp(t), t);
      this.chamar(f, params, este, res);
      return res;
    }
    const r = this.chamar(f, params, este, null);
    if (t.k === 'ref') return r!;
    void e;
    return r ?? { v: undefined, end: 0 };
  }

  /**
   * Os parâmetros, prontos: o de valor construído aqui, no lugar de quem
   * chama, e destruído no fim da expressão inteira; o de referência ligado
   * ao lugar do argumento.
   */
  prepararArgs(f: FuncInfo, args: E[]): Cel[] {
    const params: Cel[] = [];
    for (let k = 0; k < f.params.length; k++) {
      const p = f.params[k];
      const a = k < args.length ? args[k] : (p.padrao as E);
      if (p.tipo.k === 'ref') {
        params.push(this.lugar(a));
        continue;
      }
      const cel: Cel = { v: undefined, end: this.empilhar(p.tipo) };
      this.inicializarDe(cel, p.tipo, a);
      if (precisaDestruir(p.tipo)) this.temp(cel, p.tipo);
      params.push(cel);
    }
    return params;
  }

  chamarOperador(f: FuncInfo, membro: boolean, args: E[], e: E): Cel {
    if (membro && f.classe) {
      const este = this.lugar(args[0]);
      const params = this.prepararArgs(f, args.slice(1));
      return this.resultado(f, params, este, e);
    }
    const params = this.prepararArgs(f, args);
    return this.resultado(f, params, null, e);
  }

  chamarLambda(l: Lam, args: E[], e: E): Cel {
    const f = this.prog.lambdas.get(l.id)!;
    const params = this.prepararArgs(f, args);
    const t = f.ret;
    if (t.k === 'classe' || t.k === 'std') {
      const res = this.temp(this.novaCelTemp(t), t);
      this.chamar(f, params, null, res, l.capturas);
      return res;
    }
    void e;
    const r = this.chamar(f, params, null, null, l.capturas);
    if (t.k === 'ref') return r!;
    return r ?? { v: undefined, end: 0 };
  }

  /** Chama um lambda ou uma função passados como valor, com valores já calculados: é o comparador do `sort`. */
  chamarValor(v: Val, args: Cel[], funcao?: FuncInfo): Val {
    const l = v as Lam;
    const f = funcao ?? this.prog.lambdas.get(l.id)!;
    const params = f.params.map((p, k) => {
      if (p.tipo.k === 'ref') return args[k];
      const c: Cel = { v: undefined, end: this.empilhar(p.tipo) };
      this.construirDe(c, p.tipo, args[k], false);
      return c;
    });
    this.temps.push([]);
    try {
      const r = this.chamar(f, params, null, null, l.capturas);
      return r?.v;
    } finally {
      this.fimDaExpressao();
      f.params.forEach((p, k) => { if (p.tipo.k !== 'ref' && precisaDestruir(p.tipo)) this.destruir(params[k], p.tipo); });
    }
  }

  construir(e: Extract<Expr, { k: 'construir' }> & E): Cel {
    const t = e.tipo!;
    const r = e.r!;
    if (r.k === 'escalar') {
      if (!e.args.length) return { v: valorVazio(t), end: 0 };
      return { v: this.valor(e.args[0] as E), end: 0 };
    }
    const c = this.temp(this.novaCelTemp(t), t);
    if (r.k === 'ctor') this.chamar(r.f, this.prepararArgs(r.f, e.args as E[]), c, null);
    else if (r.k === 'agregado') this.agregado(c, t, e.args as E[], r.campos);
    else if (r.k === 'construirStd') {
      const l = (e as unknown as { lista?: E }).lista;
      if (l) this.lista(c, t, l);
      else this.bib.construirComArgs(c, t as Extract<TipoCpp, { k: 'std' }>, e.args as E[]);
    }
    return c;
  }

  novo(e: Extract<Expr, { k: 'new' }> & E): Cel {
    const tp = tirarRef(e.tipo!) as Extract<TipoCpp, { k: 'ptr' }>;
    const t = tp.alvo;
    if (e.n) {
      const n = this.valor(e.n as E) as number;
      const passo = tamanho(t);
      // o contador de 8 bytes antes dos elementos existe quando há destrutor para chamar
      const cookie = (t.k === 'classe' && !(t.def.info as ClasseInfo).dtorTrivial) || (t.k === 'std' && precisaDestruir(t));
      const end = this.bib.alocar(Math.max(0, n) * passo + (cookie ? 8 : 0), 'new[]');
      const base = cookie ? end + 8 : end;
      const arr: Cel[] = [];
      const bloco = this.mem.vivo(end)!;
      for (let i = 0; i < n; i++) {
        const c: Cel = { v: valorVazio(t), end: base + i * passo, bloco };
        if (e.r?.k === 'ctor') this.chamar(e.r.f, [], c, null);
        else this.iniciarPadrao(c, t);
        arr.push(c);
      }
      (bloco as Bloco & { conteudo?: Cel[] }).conteudo = arr;
      return { v: { k: 'p', cel: arr[0] ?? null, arr, idx: 0, end: base }, end: 0 };
    }
    const end = this.bib.alocar(tamanho(t), 'new');
    const bloco = this.mem.vivo(end)!;
    const cel: Cel = { v: valorVazio(t), end, bloco };
    (bloco as Bloco & { conteudo?: Cel[] }).conteudo = [cel];
    const r = e.r;
    if (r?.k === 'ctor') this.chamar(r.f, this.prepararArgs(r.f, (e.args ?? []) as E[]), cel, null);
    else if (r?.k === 'agregado') this.agregado(cel, t, (e.args ?? []) as E[], r.campos);
    else if (r?.k === 'construirStd') this.bib.construirComArgs(cel, t as Extract<TipoCpp, { k: 'std' }>, (e.args ?? []) as E[]);
    else if (e.args?.length) cel.v = this.valor(e.args[0] as E);
    else if (e.args) cel.v = valorVazio(t);
    else cel.v = valorVazio(t);
    return { v: { k: 'p', cel, end }, end: 0 };
  }

  apagar(e: Extract<Expr, { k: 'delete' }> & E): void {
    const p = this.valor(e.a as E) as Ptr;
    const t = (tirarRef((e.a as E).tipo!) as Extract<TipoCpp, { k: 'ptr' }>).alvo;
    this.bib.apagar(p, t, e.arr);
  }

  lambda(e: Extract<Expr, { k: 'lambda' }> & E): Cel {
    const r = e.r as Extract<Resolucao, { k: 'lambda' }>;
    const caps = new Map<string, Cel>();
    const q = this.quadro();
    for (const c of r.capturas) {
      if (c.nome === 'this') {
        const este = q.capturas?.get('this') ? (q.capturas.get('this')!.v as Ptr).cel : q.este;
        caps.set('this', { v: { k: 'p', cel: este, end: este?.end ?? 0 }, end: 0 });
        continue;
      }
      const fora = c.de.k === 'local' ? q.locais[c.de.slot] : q.capturas!.get(c.nome)!;
      if (c.ref) caps.set(c.nome, fora);
      else {
        const t = tirarRef(c.tipo);
        const cel: Cel = { v: undefined, end: this.empilhar(t) };
        this.construirDe(cel, t, fora, false);
        caps.set(c.nome, cel);
      }
    }
    return { v: { k: 'l', id: e.id, capturas: caps } as Lam, end: 0 };
  }

  lancar(e: Extract<Expr, { k: 'throw' }> & E): never {
    if (!e.a) throw new Error('rethrow');
    const t = tirarRef((e.a as E).conv ?? (e.a as E).tipo!);
    const src = this.lugar(e.a as E);
    const cel: Cel = { v: undefined, end: 0 };
    const bloco = this.bib.blocoDaExcecao(t);
    if (t.k === 'classe' || t.k === 'std') {
      if (this.temporarioDe(src, e.a as E)) this.roubar(src, cel); else this.construirDe(cel, t, src, false);
    } else cel.v = src.v;
    this.lancarOuTerminar(new Lancada(cel, t, bloco));
  }

  // ---------- teclado ----------

  usarEntrada(): void {
    // o cin está amarrado ao cout: antes de ler, o que estava escrito sai
    this.descarregar();
    if (!this.entradaUsada) { this.entradaUsada = true; this.alocarInterno(this.op.entrada !== undefined && !this.terminal ? 4096 : this.terminal ? 1024 : 4096); }
  }
  espiar(): number { return this.posEntrada < this.entrada.length ? this.entrada[this.posEntrada] : -1; }
  lerByte(): number { return this.posEntrada < this.entrada.length ? this.entrada[this.posEntrada++] : -1; }

  /** O número com a precisão e as bandeiras do cout. */
  textoDoReal(v: number, t: TipoCpp): string {
    void t;
    const p = this.fmt.precisao;
    if (this.fmt.fixo) return formatar(`%.${p}f`, [{ valor: v }]);
    return formatar(`%.${p === 0 ? 1 : p}g`, [{ valor: v }]);
  }
}

// ---------- utilidades ----------

export function tipoFinal(g: GlobalInfo): TipoCpp {
  return (g.v as unknown as { tipoFinal?: TipoCpp }).tipoFinal ?? g.tipo;
}

export function valorVazio(t: TipoCpp): Val {
  const u = tirarRef(t);
  if (u.k === 'ptr' || u.k === 'nullptr') return NULO;
  if (ehInteiro(u) || ehReal(u)) return 0;
  return undefined;
}

export function precisaDestruir(t: TipoCpp): boolean {
  const u = t;
  if (u.k === 'ref') return false;
  if (u.k === 'classe') {
    const c = u.def.info as ClasseInfo;
    return !c.trivial || c.campos.some(x => !x.estatico && precisaDestruir(x.tipo));
  }
  if (u.k === 'std') return (u.nome === 'istream' && u.sub === 'ifstream') || !['iterador', 'time_point', 'duration', 'ostream', 'istream'].includes(u.nome);
  if (u.k === 'array') return precisaDestruir(u.elem);
  return false;
}

function mesmoDono(c: Cel, t: TipoCpp): boolean {
  const v = c.v;
  if (t.k === 'classe') return ehObj(v) && v.def === t.def;
  return true;
}

function reenderecar(o: Obj, base: number): void {
  for (const [i, campo] of o.def.campos.entries()) {
    const c = o.campos[i];
    if (!c || campo.estatico) continue;
    c.end = base + campo.desloc;
    if (ehObj(c.v)) reenderecar(c.v, c.end);
  }
}

function copiarEscalar(v: Val): Val {
  if (ehPtr(v)) return { ...v };
  if (v && typeof v === 'object' && v.k === 'it') return { ...(v as Iter) };
  if (v && typeof v === 'object' && v.k === 't') return { ...(v as Tempo) };
  if (v && typeof v === 'object' && v.k === 'l') return v;
  return v;
}

function ehPonteiroVal(v: Val, t: TipoCpp): boolean {
  return t.k === 'ptr' || t.k === 'array' || t.k === 'nullptr' || ehPtr(v);
}

/**
 * O inteiro de 64 bits mora num número do JavaScript, que guarda 53 bits
 * exatos. A conta que passa disso perderia os bits de baixo, e são eles que
 * decidem o `%`: o djb2 em `unsigned long` mandaria toda ficha para o balde
 * zero, com a tabela parecendo lenta e nenhum erro na tela. O simulador para
 * e diz, em vez de responder com um número que o g++ não daria.
 */
const CONTAS_QUE_CRESCEM = new Set(['+', '-', '*', '<<', '^', '|', '&']);

function conferirSessentaEQuatro(op: string, x: number, y: number, t: TipoCpp): void {
  if (!Number.isSafeInteger(x) || !Number.isSafeInteger(y)) return;
  const a = BigInt(x), b = BigInt(y);
  const bruto = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '<<' ? (y >= 0 && y < 64 ? a << b : 0n) : op === '^' ? a ^ b : op === '|' ? a | b : a & b;
  const r = semSinal(tirarRef(t)) ? BigInt.asUintN(64, bruto) : BigInt.asIntN(64, bruto);
  if (naoCabeNoNumero(r)) {
    throw new ForaDoSimulador('Uma conta em inteiro de 64 bits passou de 2^53, e o simulador guarda esse número sem os últimos bits: o resultado sairia diferente do g++. Faça a conta num inteiro de 32 bits, como std::uint32_t, que dá a volta igual nos dois.');
  }
}

function multiplicarInteiro(x: number, y: number, t: TipoCpp): number {
  if (tamanho(t) <= 4) return Math.imul(x | 0, y | 0);
  return Number(BigInt.asIntN(64, BigInt(Math.trunc(x)) * BigInt(Math.trunc(y))));
}

/** Converte um número para o tipo, com o corte de bits de cada inteiro. */
export function converterNumero(v: number, de: TipoCpp, para: TipoCpp): number;
export function converterNumero(v: Val, de: TipoCpp, para: TipoCpp): Val;
export function converterNumero(v: number | Val, de: TipoCpp, para: TipoCpp): Val {
  if (typeof v !== 'number') {
    if (para.k === 'bool') return v && ehPtr(v) ? (v.end !== 0 ? 1 : 0) : v ? 1 : 0;
    return v;
  }
  void de;
  const u = tirarRef(para);
  if (u.k === 'bool') return v !== 0 && !Number.isNaN(v) ? 1 : 0;
  if (u.k === 'double') return v;
  if (u.k === 'float') return Math.fround(v);
  if (u.k === 'int') {
    if (!Number.isFinite(v)) return u.nome.includes('long') ? -9223372036854775808 : -2147483648;
    // 2^64 é como o npos (2^64 − 1) chega aqui, depois de arredondado: é o −1 de 64 bits
    const x = v >= 2 ** 64 ? -1 : Math.trunc(v);
    switch (tamanho(u)) {
      case 1: return semSinal(u) ? x & 255 : ((x << 24) >> 24);
      case 2: return semSinal(u) ? x & 0xffff : ((x << 16) >> 16);
      case 4: return semSinal(u) ? x >>> 0 : x | 0;
      default: return semSinal(u) ? Number(BigInt.asUintN(64, BigInt(x))) : Number(BigInt.asIntN(64, BigInt(x)));
    }
  }
  if (u.k === 'ptr') return v === 0 ? NULO : { k: 'p', cel: null, end: v };
  return v;
}

function casaCaptura(tc: TipoCpp, t: TipoCpp): boolean {
  const a = tirarRef(tc), b = tirarRef(t);
  if (a.k === 'std' && a.nome === 'excecao' && b.k === 'std' && b.nome === 'excecao') {
    if (a.sub === 'exception' || !a.sub) return true;
    if (a.sub === b.sub) return true;
    if (a.sub === 'logic_error' && (b.sub === 'out_of_range' || b.sub === 'invalid_argument')) return true;
    return false;
  }
  if (a.k === 'classe' && b.k === 'classe') return a.def === b.def;
  if (a.k === 'std' && b.k === 'std') return a.nome === b.nome;
  if (ehInteiro(a) && ehInteiro(b)) return a.k === b.k && (a as { nome?: string }).nome === (b as { nome?: string }).nome;
  if (a.k === 'ptr' && b.k === 'ptr') return true;
  return false;
}

function paraBytesArr(s: string): number[] { return [...new TextEncoder().encode(s)]; }

/** O nome que o Valgrind escreve na pilha: o do c++filt, com os tipos da biblioteca por extenso. */
export function demangled(f: FuncInfo): string {
  if (f.nome === 'main' && !f.classe) return 'main';
  if (f.nome === '<lambda>') return `main::{lambda()#1}::operator()() const`;
  const classe = f.classe && !f.amiga ? `${f.classe.def.nomeCompleto}::` : '';
  const nome = f.especial === 'ctor' ? f.classe!.def.nome : f.especial === 'dtor' ? `~${f.classe!.def.nome}` : f.nome;
  const params = f.params.map(p => tipoDemangled(p.tipo)).join(', ');
  return `${classe}${nome}(${params})${f.metodoConst ? ' const' : ''}`;
}

export function tipoDemangled(t: TipoCpp): string {
  switch (t.k) {
    case 'ref': return `${tipoDemangled(t.alvo)}${t.rv ? '&&' : '&'}`;
    case 'ptr': return `${tipoDemangled(t.alvo)}*`;
    case 'std': {
      const c = t.constante ? ' const' : '';
      if (t.nome === 'string') return `std::__cxx11::basic_string<char, std::char_traits<char>, std::allocator<char> >${c}`;
      if (t.nome === 'vector') return `std::vector<${tipoDemangled(t.args[0])}, std::allocator<${tipoDemangled(t.args[0])}> >${c}`;
      return nomeDoTipo(t);
    }
    default: {
      const n = nomeDoTipo({ ...t, constante: false } as TipoCpp);
      return t.constante ? `${n} const` : n;
    }
  }
}

export { deBytes, paraBytes };
export type { Pedaco, Str, Vec, Arv, Par, Up, Sp, No, Excecao, Tempo, Obj, Ptr };
export { ehStr, ehVec, ehArv };
