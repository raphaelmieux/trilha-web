import type { Bloco, CasoSwitch, Expr, Instr } from './goSintaxe';
import {
  ANY, INT, STRING, identicos, subjacente, ehInterface, ehInteiro, ehFlutuante, ehTexto, faltaParaImplementar, metodosDe, tamanhoDe,
  type Tipo, type MetodoGo,
} from './goTipos';
import type { Anotacoes, FuncInfo, ObjVar, Pacote, ValorConst } from './goAnalisador';
import {
  zero, copiar, ajustarInteiro, contaInteira, deslocarAEsquerda, bytesDe, textoDeBytes, lenDoTexto, chaveDe, iguais, capacidadeNova,
  formatarV, nomeDoTipoRuntime, idDe,
  type Valor, type Celula, type Struct, type Arr, type Fatia, type Mapa, type Ptr, type Funcao, type Caixa, type Canal,
  type QuadroDeRelatorio, type Formatador,
} from './goValores';
import { NATIVOS_GO, type ContextoNativo } from './goNativos';
import { CUSTOS_DA_BIBLIOTECA_GO } from './goValores';
import { OrigensDeTexto, medirHeapGo, HEAP_DO_RUNTIME, HEAP_DOS_PACOTES, type MedidaDoHeap } from './goHeap';

/**
 * O executor do simulador de Go da CC-SI003: as rotinas leves, os canais e
 * o relógio de quatro núcleos.
 *
 * Cada rotina é um gerador do JavaScript. Enquanto só existe uma, ela corre
 * direto, sem pausa nenhuma; a partir do primeiro `go`, toda instrução pode
 * pausar, e o escalonador põe até quatro rotinas para andar ao mesmo tempo,
 * um passo de cada uma por rodada. O relógio avança pelo passo mais caro da
 * rodada — é isso que faz quatro rotinas fazendo conta terminarem em quase um
 * quarto do tempo de uma, e quatro rotinas esperando a rede terminarem no
 * tempo de uma espera só. O número é da máquina do simulador, e não do
 * computador do clube: o que se compara é a razão entre as duas versões.
 *
 * Andar um passo de cada uma por rodada é também o que faz a condição de
 * corrida acontecer de verdade: `total++` lê, pausa e escreve, e duas rotinas
 * que leram o mesmo número escrevem o mesmo número — um incremento some.
 * Com `-race`, cada célula guarda quem a escreveu por último, com o relógio
 * vetorial de cada rotina, e o acesso que não tem ordem garantida com o
 * anterior vira o "WARNING: DATA RACE" do detector do Go.
 */

export const NUCLEOS = 4;
/** Nanossegundos de uma instrução simples, medidos contra o go 1.24 num laço de soma. */
export const CUSTO_DA_INSTRUCAO_NS = 1;
export const CUSTO_DA_CHAMADA_NS = 2;
/** O tempo de uma rotina nova até começar a rodar. */
export const PARTIDA_DA_ROTINA_NS = 1000;
const LIMITE_PADRAO = 5_000_000;
/** 20 de dezembro de 2026, 10h em Brasília: o "agora" do time.Now() do simulador. */
const INICIO_NS = 1797771600_000_000_000;

export interface OpcoesDaExecucaoGo {
  args?: string[];
  /** Os pacotes que o programa importa, para a medida do heap do começo. */
  importados?: string[];
  entrada?: string;
  corrida?: boolean;
  arquivos?: Record<string, string>;
  ambiente?: Record<string, string>;
  limitePassos?: number;
  /** A pasta absoluta que a pilha escreve antes do nome do arquivo. */
  diretorio?: string;
  /** O nome do executável, que é o os.Args[0]. */
  programa?: string;
  semente?: number;
}

export interface ParteDaSaida { canal: 'saida' | 'erro'; texto: string }

export interface ResultadoDaExecucaoGo {
  saida: string;
  erro: string;
  partes: ParteDaSaida[];
  codigo: number;
  arquivos: Record<string, string>;
  /** O tempo do relógio simulado no fim, em nanossegundos. */
  tempoNs: number;
  passos: number;
  corridas: number;
  limite: boolean;
  /** As rotinas criadas pelo programa. */
  rotinas: number;
}

export class PanicoGo extends Error {
  recuperado = false;
  /** O pânico que estava em andamento quando um defer entrou em pânico de novo. */
  anteriores: PanicoGo[] = [];
  pilha: QuadroDeRelatorio[] = [];
  constructor(public valor: Valor, public tipo: Tipo, public runtime = false, public sinal?: string) { super('panic'); }
}
class SaidaGo extends Error { constructor(public codigo: number) { super('exit'); } }
export class FatalGo extends Error { constructor(public msg: string) { super(msg); } }
export class LimiteGo extends Error {}
/** O que o escalonador devolve quando só o servidor sobrou, esperando a rede. */
const OUVINDO = -1000;
export class ForaDoSimuladorGoExec extends Error {}

type Cmd = 'pausa' | 'bloqueia';
type Ger<T> = Generator<Cmd, T, unknown>;

type Sinal = undefined | { k: 'break' | 'continue'; rotulo?: string } | { k: 'return' } | { k: 'fallthrough' };

interface Quadro {
  info: FuncInfo | null;
  nome: string;
  arq: string;
  lin: number;
  act: Celula[];
  fn: Funcao | null;
  defers: { f: Funcao; args: Valor[]; lin: number }[];
  retornos: Celula[];
  temArgs: boolean;
  /** O valor de retorno em andamento, para o recover devolver os resultados nomeados. */
}

export class Rotina {
  estado: 'pronta' | 'bloqueada' | 'dormindo' | 'fim' = 'pronta';
  retomada: unknown;
  pilha: Quadro[] = [];
  vc = new Map<number, number>();
  motivo = '';
  acordaEm = 0;
  gasto = 0;
  /** O relógio desta rotina: até onde ela já andou no tempo. */
  t = 0;
  emDefer = 0;
  panico: PanicoGo | null = null;
  gen!: Ger<void>;
  criadaPor: { quadros: QuadroDeRelatorio[]; nome: string; rotina: number } | null = null;
  constructor(public id: number) { this.vc.set(id, 1); }
}

interface Selecao { feita: boolean; caso: number; valor?: Valor; ok?: boolean }

const ehObj = (v: Valor): v is Exclude<Valor, number | string | boolean | null> => v !== null && typeof v === 'object';

export class ExecutorGo implements ContextoNativo, Formatador {
  saida = '';
  erro = '';
  partes: ParteDaSaida[] = [];
  relogio = 0;
  passos = 0;
  limitePassos: number;
  rotinas: Rotina[] = [];
  atual!: Rotina;
  globais = new Map<ObjVar, Celula>();
  /** O tipo de elemento de cada fatia, para a medida do heap saber quanto cada lugar ocupa. */
  tipoDaBase = new WeakMap<Celula[], Tipo>();
  /** Os textos que são constantes do programa: moram no executável, e não no heap. */
  textosEstaticos = new Set<string>();
  /** De que linha saiu cada pedaço que o Split e os seus irmãos devolveram. */
  origens = new OrigensDeTexto();
  /** Quantas vezes o programa chamou `runtime.GC()`. */
  gcsForcados = 0;
  importados: string[] = [];
  arquivos: Record<string, string>;
  ambiente: Record<string, string>;
  entrada: string;
  posEntrada = 0;
  corrida: boolean;
  corridas = 0;
  relatadas = new Set<string>();
  concorrente = false;
  proximoId = 1;
  diretorio: string;
  programa: string;
  args: string[];
  sorteio: number;
  enderecos = new WeakMap<object, string>();
  proximoEndereco = 0xc000012000;
  timers: { em: number; canal: Canal; repete?: number }[] = [];
  /**
   * Quando cada núcleo fica livre. São quatro, e o `GOMAXPROCS` — a função ou
   * a variável de ambiente — muda quantos o escalonador usa: com um só, as
   * rotinas continuam se revezando (concorrência) e o tempo total volta a ser
   * a soma (sem paralelismo), que é o requisito 3 da CC-SI003 rodando.
   */
  nucleos: number[] = Array.from({ length: NUCLEOS }, () => 0);
  /**
   * O servidor de pé: o `http.ListenAndServe` guarda a porta e o handler e
   * para a rotina principal em "IO wait". Sem servidor, ninguém pronto é
   * impasse; com ele, é o processo esperando o próximo pedido.
   */
  servidor: { porta: number; handler: Caixa | null } | null = null;
  /** A rotina do pedido que está sendo atendido: só por ela os temporizadores andam com o servidor parado. */
  pedidoEmCurso: Rotina | null = null;
  private cacheG = new Map<Expr, boolean>();
  private proximaRotinaUsuario = 0;

  constructor(public anot: Anotacoes, public pacotes: Pacote[], op: OpcoesDaExecucaoGo) {
    this.limitePassos = op.limitePassos ?? LIMITE_PADRAO;
    this.arquivos = { ...(op.arquivos ?? {}) };
    this.ambiente = { ...(op.ambiente ?? {}) };
    this.entrada = op.entrada ?? '';
    this.corrida = !!op.corrida;
    this.diretorio = op.diretorio ?? '/home/desbravador/projeto';
    this.programa = op.programa ?? './clube';
    this.args = op.args ?? [];
    this.importados = op.importados ?? [];
    this.sorteio = op.semente ?? 20261220;
    // as rotinas do runtime (coletor de lixo, temporizadores) ficam com os números baixos
    this.proximaRotinaUsuario = this.corrida ? 7 : 6;
    const n = Number(this.ambiente.GOMAXPROCS);
    if (Number.isInteger(n) && n > 0) this.mudarNucleos(n);
  }

  /**
   * O heap como o `runtime.ReadMemStats` o vê logo depois de um GC: o runtime
   * e os pacotes, mais o que as rotinas vivas e as globais do programa
   * alcançam. As globais da biblioteca já estão dentro da medida dos pacotes.
   */
  medirHeap(): MedidaDoHeap {
    const celulas: Celula[] = [];
    const daBiblioteca = new Set(this.pacotes.filter(p => p.biblioteca).map(p => p.nome));
    for (const [o, c] of this.globais) if (!daBiblioteca.has(o.pacote)) celulas.push(c);
    const valores: Valor[] = [];
    for (const r of this.rotinas) {
      if (r.estado === 'fim') continue;
      for (const q of r.pilha) {
        celulas.push(...q.act.filter(Boolean), ...q.retornos);
        if (q.fn) valores.push(q.fn);
        for (const d of q.defers) valores.push(d.f, ...d.args);
      }
    }
    celulas.push(...valores.map(v => ({ v })));
    const m = medirHeapGo({ celulas, tipoDaBase: this.tipoDaBase, estaticos: this.textosEstaticos, origens: this.origens });
    let base = HEAP_DO_RUNTIME;
    for (const p of this.importados) base += HEAP_DOS_PACOTES[p] ?? 0;
    return { bytes: base + m.bytes, objetos: m.objetos };
  }

  /** O `runtime.GOMAXPROCS(n)`: devolve quantos eram, e com n > 0 passa a usar n. */
  mudarNucleos(n: number): number {
    const antes = this.nucleos.length;
    if (n > 0) {
      const livre = Math.max(this.relogio, ...this.nucleos);
      this.nucleos = Array.from({ length: n }, (_, i) => (i < antes ? this.nucleos[i] : livre));
    }
    return antes;
  }

  // ---------- saída ----------

  escrever(canal: 'saida' | 'erro', texto: string) {
    if (!texto) return;
    if (canal === 'saida') this.saida += texto; else this.erro += texto;
    const u = this.partes[this.partes.length - 1];
    if (u && u.canal === canal) u.texto += texto;
    else this.partes.push({ canal, texto });
  }

  gastar(ns: number) { this.atual.gasto += ns; }
  /** Comparar dois textos: o tamanho primeiro, e os bytes só quando o tamanho bate. */
  private gastarComparacao(a: string, b: string) {
    this.gastar(CUSTOS_DA_BIBLIOTECA_GO.comparacao + (a.length === b.length ? CUSTOS_DA_BIBLIOTECA_GO.porByteComparado * a.length : 0));
  }

  /** O instante do relógio simulado, em nanossegundos desde 1970: é o que o `time.Now` e o `log` leem. */
  agoraNs(): number { return INICIO_NS + this.relogio + (this.atual?.gasto ?? 0); }

  aleatorio(): number {
    // xorshift: o mesmo programa sorteia o mesmo, para a trava poder conferir
    let x = this.sorteio | 0;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    this.sorteio = x;
    return (x >>> 0) / 4294967296;
  }

  enderecoDe(o: unknown): string {
    const ob = o as object;
    let a = this.enderecos.get(ob);
    if (!a) {
      a = '0x' + this.proximoEndereco.toString(16).padStart(12, '0');
      this.proximoEndereco += 0x10;
      this.enderecos.set(ob, a);
    }
    return a;
  }

  chamarMetodo(m: MetodoGo, recv: Valor, t: Tipo): string {
    const r = this.sincrono(this.chamarMetodoDinamico(m, recv, t, []));
    return r[0] as string;
  }

  /** Roda um gerador até o fim sem pausar: é o String() chamado de dentro do fmt. */
  sincrono<T>(g: Ger<T>): T {
    for (;;) {
      const r = g.next();
      if (r.done) return r.value;
      if (r.value === 'bloqueia') throw new ForaDoSimuladorGoExec('[simulador] Uma função chamada de dentro da biblioteca (como o String() chamado pelo fmt) tentou esperar por um canal ou por outra rotina, e este simulador não consegue fazer isso.');
    }
  }

  // ---------- o programa inteiro ----------

  executar(): ResultadoDaExecucaoGo {
    const r = this.iniciar();
    if (r === 'ouvindo') throw new ForaDoSimuladorGoExec('[simulador] Este programa sobe um servidor, que fica de pé esperando pedidos, e aqui ele não tem quem o atenda.');
    return r;
  }

  private g0: Rotina | null = null;

  /** Roda até o programa terminar, ou até ele ficar de pé num `ListenAndServe`. */
  iniciar(): ResultadoDaExecucaoGo | 'ouvindo' {
    const principal = this.pacotes.find(p => p.nome === 'main' && !p.biblioteca)!;
    const mainObj = principal.escopo.nomes.get('main');
    const g0 = new Rotina(1);
    this.g0 = g0;
    this.rotinas.push(g0);
    this.atual = g0;
    g0.gen = this.rodarPrograma(mainObj?.k === 'func' ? mainObj.info : null);
    return this.continuar();
  }

  /** Anda o escalonador até o fim, ou até sobrar só o servidor esperando; devolve o resultado quando o processo acabou. */
  continuar(): ResultadoDaExecucaoGo | 'ouvindo' {
    let codigo = 0;
    try {
      const c = this.escalonar(this.g0!);
      if (c === OUVINDO) return 'ouvindo';
      codigo = c;
    } catch (e) {
      if (e instanceof SaidaGo) codigo = e.codigo;
      else if (e instanceof PanicoGo) codigo = this.relatarPanico(e);
      else if (e instanceof FatalGo) { this.escrever('erro', e.msg); codigo = 2; }
      else if (e instanceof LimiteGo) {
        return this.resultado(-1, true);
      } else throw e;
    }
    if (codigo === 0 && this.corridas > 0) {
      this.escrever('erro', `Found ${this.corridas} data race(s)\n`);
      codigo = 66;
    }
    return this.resultado(codigo, false);
  }

  /**
   * Uma rotina nova, criada pelo próprio Go e não pelo programa: a do pedido
   * que chegou ao servidor. Ela começa um instante depois do último relógio,
   * que é o tempo de o pedido atravessar a rede.
   */
  criarRotinaDoRuntime(gen: Ger<void>, criador: { nome: string; arq: string; lin: number }): Rotina {
    const r = new Rotina(this.proximaRotinaUsuario++);
    const pai = this.g0!;
    for (const [k, v] of pai.vc) r.vc.set(k, v);
    r.vc.set(r.id, 1);
    r.criadaPor = { quadros: [{ funcao: criador.nome, arq: criador.arq, lin: criador.lin }], nome: criador.nome, rotina: 1 };
    r.gen = gen;
    const t = Math.max(this.relogio, ...this.rotinas.map(x => x.t)) + 100_000;
    r.t = t;
    this.rotinas.push(r);
    return r;
  }

  /** Dá ao próximo trecho de trabalho um limite de passos novo: cada pedido tem o seu. */
  renovarLimite(passos: number) { this.limitePassos = this.passos + passos; }

  private resultado(codigo: number, limite: boolean): ResultadoDaExecucaoGo {
    return {
      saida: this.saida, erro: this.erro, partes: this.partes, codigo, arquivos: this.arquivos,
      tempoNs: this.relogio, passos: this.passos, corridas: this.corridas, limite,
      rotinas: this.rotinas.length - 1,
    };
  }

  private *rodarPrograma(main: FuncInfo | null): Ger<void> {
    for (const p of this.pacotes) yield* this.iniciarPacote(p);
    if (main) yield* this.chamar({ k: 'func', info: main, capt: new Map() }, []);
  }

  private *rodarRotina(f: Funcao, args: Valor[]): Ger<void> {
    yield* this.chamar(f, args);
  }

  private *iniciarPacote(p: Pacote): Ger<void> {
    for (const g of p.globais) {
      for (const o of g.objs) if (o) this.globais.set(o, { v: zero(o.tipo) });
      if (p.biblioteca) {
        for (const o of g.objs) if (o) this.globais.get(o)!.v = NATIVOS_GO.global?.(this, p.caminho, o.nome) ?? zero(o.tipo);
        continue;
      }
      if (!g.valores.length) continue;
      const vals = g.valores.length === 1 && g.objs.length > 1
        ? yield* this.multi(g.valores[0], g.objs.length)
        : yield* this.lista(g.valores);
      g.objs.forEach((o, i) => { if (o) this.globais.get(o)!.v = copiar(vals[i]); });
    }
    for (const f of p.init) yield* this.chamar({ k: 'func', info: f, capt: new Map() }, []);
  }

  /**
   * O laço do escalonador. Cada rotina tem o próprio relógio, e cada núcleo
   * o momento em que fica livre. Anda sempre a rotina pronta que está mais
   * atrás no tempo, no núcleo que se livra primeiro: com até quatro rotinas,
   * cada uma corre no seu núcleo e o tempo total é o da mais lenta; com mais,
   * elas disputam os quatro. As que dormem só voltam a ser escolhidas quando
   * o relógio delas é o menor.
   */
  private escalonar(g0: Rotina): number {
    for (;;) {
      const nucleos = this.nucleos;
      if (g0.estado === 'fim') { this.relogio = g0.t; return 0; }
      const vivas = this.rotinas.filter(r => r.estado !== 'fim');
      this.concorrente = vivas.length > 1;
      let r: Rotina | null = null;
      for (const x of vivas) if (x.estado === 'pronta' && (!r || x.t < r.t)) r = x;
      // um temporizador do time.After que dispara antes da próxima rotina
      const timer = this.timers.reduce<{ em: number } | null>((m, t) => (!m || t.em < m.em ? t : m), null);
      if (timer && (!r || timer.em <= r.t) && !(this.servidor && !r && !(this.pedidoEmCurso && this.pedidoEmCurso.estado !== 'fim'))) { this.dispararTimers(timer.em); continue; }
      if (!r && this.servidor) return OUVINDO;
      if (!r) throw new FatalGo(this.textoDeImpasse());
      let c = 0;
      for (let i = 1; i < nucleos.length; i++) if (nucleos[i] < nucleos[c]) c = i;
      const inicio = Math.max(r.t, nucleos[c]);
      this.relogio = inicio;
      this.atual = r;
      r.gasto = 0;
      const valor = r.retomada;
      r.retomada = undefined;
      let res: IteratorResult<Cmd, void>;
      try {
        res = r.gen.next(valor);
      } catch (e) {
        r.t = inicio + r.gasto;
        if (e instanceof PanicoGo && r !== g0) { r.estado = 'fim'; throw e; }
        throw e;
      }
      if (this.nucleos === nucleos) nucleos[c] = inicio + r.gasto;
      else if (c < this.nucleos.length) this.nucleos[c] = inicio + r.gasto;
      r.t = inicio + r.gasto;
      if (res.done) r.estado = 'fim';
      else if (r.estado === 'dormindo') { r.t = Math.max(r.t, r.acordaEm); r.estado = 'pronta'; }
    }
  }

  private dispararTimers(ate: number) {
    const prontos = this.timers.filter(t => t.em <= ate);
    for (const t of prontos) {
      this.relogio = t.em;
      this.enviarSemEsperar(t.canal, this.agora(t.em), t.em);
      if (t.repete) t.em += t.repete; else this.timers.splice(this.timers.indexOf(t), 1);
    }
  }

  agora(ns = this.relogio): Valor {
    const t = this.tipoDaBiblioteca('time', 'Time');
    const s = zero(t) as Struct;
    s.c[0].v = INICIO_NS + ns;
    return s;
  }

  /** A célula de uma variável de pacote da biblioteca, como o `http.DefaultServeMux`. */
  celulaDoGlobal(pacote: string, nome: string): Celula {
    const p = this.pacotes.find(x => x.caminho === pacote)!;
    return this.celulaDe(p.escopo.nomes.get(nome) as ObjVar);
  }

  tipoDaBiblioteca(pacote: string, nome: string): Tipo {
    const p = this.pacotes.find(x => x.caminho === pacote)!;
    const o = p.escopo.nomes.get(nome)!;
    return (o as { tipo: Tipo }).tipo;
  }

  // ---------- passos ----------

  /** Conta um passo e, com mais de uma rotina viva, pausa: é aqui que as rotinas se intercalam. */
  *passo(lin: number): Ger<void> {
    const r = this.atual;
    const q = r.pilha[r.pilha.length - 1];
    if (q) q.lin = lin;
    // pausa antes de cobrar: o trecho entre duas pausas leva o custo da instrução que ele executa,
    // e é por isso que a leitura do total++ tem custo, e as outras rotinas andam antes da escrita
    if (this.concorrente) yield 'pausa';
    this.passos++;
    r.gasto += CUSTO_DA_INSTRUCAO_NS;
    if (this.passos > this.limitePassos) throw new LimiteGo();
  }

  // ---------- funções ----------

  *chamar(f: Funcao, args: Valor[], recv?: Valor): Ger<Valor[]> {
    if (f.js) return f.js(args);
    const info = f.info as FuncInfo;
    if (info.nativo) return yield* this.chamarNativo(info.nativo, args, recv ?? (f.recv ? f.recv.v : undefined));
    const r = this.atual;
    if (r.pilha.length > 10000) {
      throw new FatalGo(`runtime: goroutine stack exceeds 1000000000-byte limit\nfatal error: stack overflow\n\n${this.textoDaPilha(r, 'running')}`);
    }
    this.gastar(CUSTO_DA_CHAMADA_NS);
    const act: Celula[] = new Array(info.nSlots);
    if (info.receptor) act[info.receptor.slot] = { v: copiar(recv !== undefined ? recv : f.recv ? f.recv.v : null) };
    info.params.forEach((o, i) => { if (o) act[o.slot] = { v: copiar(args[i]) }; });
    const retornos: Celula[] = info.tipo.resultados.map((t, i) => {
      const o = info.resultados[i];
      const c: Celula = { v: zero(t) };
      if (o) act[o.slot] = c;
      return c;
    });
    const decl = info.decl as { corpo: Bloco; p: { lin: number } };
    const q: Quadro = {
      info, nome: info.nomeRuntime, arq: info.arq, lin: decl.p.lin, act, fn: f, defers: [], retornos,
      temArgs: info.params.length > 0 || !!info.receptor,
    };
    r.pilha.push(q);
    let panico: PanicoGo | null = null;
    try {
      yield* this.lista_(decl.corpo.corpo);
    } catch (e) {
      if (!(e instanceof PanicoGo)) { r.pilha.pop(); throw e; }
      panico = e;
      if (!e.pilha.length) e.pilha = this.quadrosDe(r);
    }
    // os defer, do último para o primeiro, mesmo com panic
    while (q.defers.length) {
      const d = q.defers.pop()!;
      const antes = r.panico;
      if (panico) r.panico = panico;
      r.emDefer++;
      try {
        yield* this.chamar(d.f, d.args);
      } catch (e) {
        if (!(e instanceof PanicoGo)) { r.emDefer--; r.pilha.pop(); throw e; }
        if (panico && panico !== e) e.anteriores = [...panico.anteriores, panico];
        panico = e;
        if (!e.pilha.length) e.pilha = this.quadrosDe(r);
      }
      r.emDefer--;
      if (panico?.recuperado) panico = null;
      r.panico = antes;
    }
    r.pilha.pop();
    if (panico) throw panico;
    return retornos.map(c => c.v);
  }

  *chamarNativo(nome: string, args: Valor[], recv?: Valor): Ger<Valor[]> {
    const n = NATIVOS_GO.funcoes[nome];
    if (!n) throw new ForaDoSimuladorGoExec(`[simulador] ${nome.replace(/^main\./, '')} existe na biblioteca do Go, mas este simulador ainda não o tem.`);
    this.gastar(CUSTO_DA_CHAMADA_NS);
    const r = n(this, args, recv);
    if (r && typeof (r as Ger<Valor[]>).next === 'function' && !Array.isArray(r)) return yield* (r as Ger<Valor[]>);
    return r as Valor[];
  }

  *chamarMetodoDinamico(m: MetodoGo, recv: Valor, t: Tipo, args: Valor[]): Ger<Valor[]> {
    if (m.nativo) return yield* this.chamarNativo(m.nativo, args, recv);
    const info = m.decl as FuncInfo;
    let r = recv;
    if (!m.ponteiro && t.k === 'ptr') {
      if (r === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
      r = copiar((r as Ptr).c.v);
    }
    return yield* this.chamar({ k: 'func', info, capt: new Map() }, args, r);
  }

  // ---------- pânico ----------

  panicoRuntime(msg: string, sinal?: string): PanicoGo {
    const t = this.tipoDoErroDeRuntime();
    const completo = /^(assignment to entry in nil map|interface conversion|send on closed channel|close of closed channel|close of nil channel)/.test(msg) ? msg : `runtime error: ${msg}`;
    const p = new PanicoGo({ k: 'caixa', t, v: completo }, t, true, sinal);
    p.pilha = this.quadrosDe(this.atual);
    return p;
  }

  panicoTexto(msg: string): PanicoGo {
    const p = new PanicoGo({ k: 'caixa', t: STRING, v: msg }, STRING, false);
    p.pilha = this.quadrosDe(this.atual);
    return p;
  }

  private erroDeRuntime: Tipo | null = null;
  private tipoDoErroDeRuntime(): Tipo {
    return this.erroDeRuntime ??= { k: 'nomeado', nome: 'Error', pacote: 'runtime', sub: STRING, metodos: new Map(), id: -77 };
  }

  /** A pilha como o relatório a escreve: as funções da biblioteca escritas em Go ficam de fora. */
  quadrosDe(r: Rotina): QuadroDeRelatorio[] {
    return [...r.pilha].reverse().filter(q => !q.info?.biblioteca).map(q => ({ funcao: q.nome, arq: q.arq, lin: q.lin, args: q.temArgs }));
  }

  textoDoValorDoPanico(p: PanicoGo): string {
    const v = p.valor as Caixa | null;
    if (v === null) return 'panic called with nil argument (use runtime.PanicNilError)';
    if (p.runtime) return v.v as string;
    const t = v.t;
    const ms = metodosDe(t);
    const e = ms.get('Error');
    if (e && (!e.ponteiro || t.k === 'ptr')) return this.chamarMetodo(e, v.v, t);
    const s = subjacente(t);
    if (s.k === 'basico') {
      const txt = formatarV(this, v.v, t);
      if (t.k === 'nomeado') return `${nomeDoTipoRuntime(t)}(${ehTexto(t) ? JSON.stringify(txt) : txt})`;
      if (s.nome === 'string') return txt;
      return txt;
    }
    const st = ms.get('String');
    if (st && (!st.ponteiro || t.k === 'ptr')) return this.chamarMetodo(st, v.v, t);
    return `(${nomeDoTipoRuntime(t)}) ${this.enderecoDe(v)}`;
  }

  private relatarPanico(p: PanicoGo): number {
    const r = this.atual;
    let txt = '';
    for (const a of p.anteriores) txt += `panic: ${this.textoDoValorDoPanico(a)}${a.recuperado ? ' [recovered]' : ''}\n\t`;
    txt += `panic: ${this.textoDoValorDoPanico(p).replace(/\n/g, '\n\t')}`;
    if (p.runtime && p.sinal === 'SIGSEGV') txt += `\n[signal SIGSEGV: segmentation violation code=0x1 addr=0x0 pc=0x0]`;
    txt += `\n\ngoroutine ${r.id} [running]:\n${this.textoDosQuadros(p.pilha)}`;
    if (r.criadaPor) txt += this.textoDoCriador(r);
    this.escrever('erro', `${txt}\n`);
    return 2;
  }

  textoDosQuadros(qs: QuadroDeRelatorio[]): string {
    return qs.map(q => `${q.funcao}(${q.args ? '...' : ''})\n\t${this.diretorio}/${q.arq}:${q.lin}`).join('\n');
  }

  private textoDoCriador(r: Rotina): string {
    const c = r.criadaPor!;
    const q = c.quadros[0];
    return `\ncreated by ${c.nome} in goroutine ${c.rotina}\n\t${q.arq.startsWith('/') ? q.arq : `${this.diretorio}/${q.arq}`}:${q.lin}`;
  }

  private textoDaPilha(r: Rotina, estado: string): string {
    let t = `goroutine ${r.id} [${estado}]:\n${this.textoDosQuadros(this.quadrosDe(r))}`;
    if (r.criadaPor) t += this.textoDoCriador(r);
    return t;
  }

  private textoDeImpasse(): string {
    const partes = this.rotinas
      .filter(r => r.estado === 'bloqueada')
      .map(r => this.textoDaPilha(r, r.motivo));
    return `fatal error: all goroutines are asleep - deadlock!\n\n${partes.join('\n\n')}\n`;
  }

  // ---------- rotinas e canais ----------

  /** Bloqueia a rotina atual até alguém a acordar; devolve o que foi entregue. */
  *esperar(motivo: string): Ger<unknown> {
    const r = this.atual;
    r.estado = 'bloqueada';
    r.motivo = motivo;
    const v = yield 'bloqueia';
    return v;
  }

  /** Acorda a rotina, que passa a estar no tempo de quem a acordou (ou no `em` do temporizador). */
  acordar(r: Rotina, valor?: unknown, em?: number) {
    r.estado = 'pronta';
    r.retomada = valor;
    const agora = em ?? this.relogio + (this.atual?.gasto ?? 0);
    if (r.t < agora) r.t = agora;
  }

  *dormir(ns: number): Ger<void> {
    const r = this.atual;
    if (ns <= 0) { if (this.concorrente) yield 'pausa'; return; }
    r.estado = 'dormindo';
    r.motivo = 'sleep';
    r.acordaEm = this.relogio + r.gasto + ns;
    yield 'bloqueia';
  }

  criarRotina(f: Funcao, args: Valor[], lin: number): Rotina {
    const pai = this.atual;
    const id = this.proximaRotinaUsuario++;
    const r = new Rotina(id);
    for (const [k, v] of pai.vc) r.vc.set(k, v);
    r.vc.set(id, 1);
    pai.vc.set(pai.id, (pai.vc.get(pai.id) ?? 0) + 1);
    const q = pai.pilha[pai.pilha.length - 1];
    if (q) q.lin = lin;
    r.criadaPor = { quadros: this.quadrosDe(pai), nome: q?.nome ?? 'main.main', rotina: pai.id };
    r.gen = this.rodarRotina(f, args);
    // a rotina nova leva um instante para entrar num núcleo: a que a criou segue antes
    r.t = this.relogio + pai.gasto + PARTIDA_DA_ROTINA_NS;
    this.rotinas.push(r);
    this.concorrente = true;
    return r;
  }

  sincronizarDe(vc: Map<number, number> | undefined) {
    if (!this.corrida || !vc) return;
    const meu = this.atual.vc;
    for (const [k, v] of vc) if ((meu.get(k) ?? 0) < v) meu.set(k, v);
  }

  sincronizarPara(): Map<number, number> {
    const r = this.atual;
    const copia = new Map(r.vc);
    r.vc.set(r.id, (r.vc.get(r.id) ?? 0) + 1);
    return copia;
  }

  juntarRelogio(destino: Map<number, number> | undefined, de: Map<number, number>): Map<number, number> {
    const d = destino ?? new Map<number, number>();
    for (const [k, v] of de) if ((d.get(k) ?? 0) < v) d.set(k, v);
    return d;
  }

  *enviar(c: Canal | null, v: Valor, lin: number): Ger<void> {
    void lin;
    if (c === null) { yield* this.esperar('chan send (nil chan)'); return; }
    if (c.fechado) throw this.panicoRuntime('send on closed channel');
    if (this.corrida) c.relogio = this.juntarRelogio(c.relogio, this.sincronizarPara());
    // alguém esperando para receber: entrega direto
    while (c.recebedores.length) {
      const w = c.recebedores.shift()!;
      if (w.sel && (w.sel as Selecao).feita) continue;
      if (w.sel) { const s = w.sel as Selecao; s.feita = true; s.valor = v; s.ok = true; this.acordar(w.g as Rotina, s); }
      else this.acordar(w.g as Rotina, { v, ok: true });
      return;
    }
    if (c.fila.length < c.cap) { c.fila.push(v); return; }
    const eu = { g: this.atual, v };
    c.remetentes.push(eu);
    const res = (yield* this.esperar('chan send')) as { fechado?: boolean } | undefined;
    if (res?.fechado) throw this.panicoRuntime('send on closed channel');
  }

  /** Para o temporizador do time.After: entrega sem esperar, ou descarta se o buffer encheu. */
  enviarSemEsperar(c: Canal, v: Valor, em?: number) {
    while (c.recebedores.length) {
      const w = c.recebedores.shift()!;
      if (w.sel && (w.sel as Selecao).feita) continue;
      if (w.sel) { const s = w.sel as Selecao; s.feita = true; s.valor = v; s.ok = true; this.acordar(w.g as Rotina, s, em); }
      else this.acordar(w.g as Rotina, { v, ok: true }, em);
      return;
    }
    if (c.fila.length < c.cap) c.fila.push(v);
  }

  private tentarReceber(c: Canal): { v: Valor; ok: boolean } | null {
    if (c.fila.length) {
      const v = c.fila.shift()!;
      // um remetente esperando passa o valor dele para o buffer
      while (c.remetentes.length) {
        const s = c.remetentes.shift()!;
        if (s.sel && (s.sel as Selecao).feita) continue;
        c.fila.push(s.v);
        if (s.sel) { (s.sel as Selecao).feita = true; this.acordar(s.g as Rotina, s.sel); } else this.acordar(s.g as Rotina);
        break;
      }
      this.sincronizarDe(c.relogio);
      return { v, ok: true };
    }
    while (c.remetentes.length) {
      const s = c.remetentes.shift()!;
      if (s.sel && (s.sel as Selecao).feita) continue;
      if (s.sel) { (s.sel as Selecao).feita = true; this.acordar(s.g as Rotina, s.sel); } else this.acordar(s.g as Rotina);
      this.sincronizarDe(c.relogio);
      return { v: s.v, ok: true };
    }
    if (c.fechado) { this.sincronizarDe(c.relogio); return { v: null, ok: false }; }
    return null;
  }

  *receber(c: Canal | null, el: Tipo): Ger<{ v: Valor; ok: boolean }> {
    if (c === null) { yield* this.esperar('chan receive (nil chan)'); return { v: zero(el), ok: false }; }
    const r = this.tentarReceber(c);
    if (r) return r.ok ? r : { v: zero(el), ok: false };
    c.recebedores.push({ g: this.atual });
    const res = (yield* this.esperar('chan receive')) as { v: Valor; ok: boolean };
    this.sincronizarDe(c.relogio);
    return res.ok ? res : { v: zero(el), ok: false };
  }

  fechar(c: Canal | null) {
    if (c === null) throw this.panicoRuntime('close of nil channel');
    if (c.fechado) throw this.panicoRuntime('close of closed channel');
    c.fechado = true;
    if (this.corrida) c.relogio = this.juntarRelogio(c.relogio, this.sincronizarPara());
    for (const w of c.recebedores) {
      if (w.sel) { const s = w.sel as Selecao; if (s.feita) continue; s.feita = true; s.valor = null; s.ok = false; this.acordar(w.g as Rotina, s); }
      else this.acordar(w.g as Rotina, { v: null, ok: false });
    }
    c.recebedores = [];
    for (const s of c.remetentes) {
      if (s.sel && (s.sel as Selecao).feita) continue;
      this.acordar(s.g as Rotina, { fechado: true });
    }
    c.remetentes = [];
  }

  novoCanal(cap: number): Canal {
    return { k: 'canal', id: this.proximoId++, cap, fila: [], fechado: false, remetentes: [], recebedores: [] };
  }

  // ---------- o detector de corrida ----------

  private lerCelula(c: Celula): Valor {
    if (this.corrida && this.concorrente) this.acessar(c, false);
    return c.v;
  }

  private escreverCelula(c: Celula, v: Valor) {
    if (this.corrida && this.concorrente) this.acessar(c, true);
    c.v = v;
  }

  private acessar(c: Celula, escrita: boolean) {
    const r = this.atual;
    const info = (c.r ??= {});
    const meu = r.vc.get(r.id) ?? 0;
    const antesDe = (g: number, relogio: number) => (r.vc.get(g) ?? 0) >= relogio;
    const pilha = () => this.quadrosDe(r);
    if (info.escrita && info.escrita.g !== r.id && !antesDe(info.escrita.g, info.escrita.relogio)) {
      this.relatarCorrida(c, escrita ? 'Write' : 'Read', r, 'write', info.escrita);
    }
    if (escrita && info.leituras) {
      for (const [g, l] of info.leituras) {
        if (g !== r.id && !antesDe(g, l.relogio)) { this.relatarCorrida(c, 'Write', r, 'read', { g, ...l }); break; }
      }
    }
    if (escrita) { info.escrita = { g: r.id, relogio: meu, pilha: pilha() }; info.leituras = undefined; }
    else (info.leituras ??= new Map()).set(r.id, { relogio: meu, pilha: pilha() });
  }

  private relatarCorrida(c: Celula, agora: 'Read' | 'Write', r: Rotina, antesK: 'read' | 'write', antes: { g: number; pilha: QuadroDeRelatorio[] }) {
    const aqui = this.quadrosDe(r);
    const chave = `${aqui[0]?.arq}:${aqui[0]?.lin}|${antes.pilha[0]?.arq}:${antes.pilha[0]?.lin}`;
    const chaveInversa = `${antes.pilha[0]?.arq}:${antes.pilha[0]?.lin}|${aqui[0]?.arq}:${aqui[0]?.lin}`;
    if (this.relatadas.has(chave) || this.relatadas.has(chaveInversa)) return;
    this.relatadas.add(chave);
    this.corridas++;
    const end = (c.r!.endereco ??= '0x' + (this.proximoEndereco += 8).toString(16).padStart(12, '0'));
    const quadros = (qs: QuadroDeRelatorio[]) => qs.map(q => `  ${q.funcao}()\n      ${this.diretorio}/${q.arq}:${q.lin}`).join('\n');
    const outra = this.rotinas.find(x => x.id === antes.g);
    let txt = `==================\nWARNING: DATA RACE\n${agora} at ${end} by ${r.id === 1 ? 'main goroutine' : `goroutine ${r.id}`}:\n${quadros(aqui)}\n\n`;
    txt += `Previous ${antesK} at ${end} by ${antes.g === 1 ? 'main goroutine' : `goroutine ${antes.g}`}:\n${quadros(antes.pilha)}\n`;
    for (const x of [r, outra]) {
      if (!x || !x.criadaPor) continue;
      txt += `\nGoroutine ${x.id} (${x.estado === 'fim' ? 'finished' : 'running'}) created at:\n${quadros(x.criadaPor.quadros)}\n`;
    }
    txt += '==================\n';
    this.escrever('erro', txt);
  }

  // ---------- variáveis ----------

  celulaDe(o: ObjVar): Celula {
    if (o.global) {
      let c = this.globais.get(o);
      if (!c) { c = { v: zero(o.tipo) }; this.globais.set(o, c); }
      return c;
    }
    const q = this.atual.pilha[this.atual.pilha.length - 1];
    if (q.info === o.fn) return q.act[o.slot];
    const c = q.fn?.capt.get(o);
    if (!c) throw new Error(`variável ${o.nome} não capturada`);
    return c;
  }

  private novaCelula(o: ObjVar, v: Valor) {
    const q = this.atual.pilha[this.atual.pilha.length - 1];
    q.act[o.slot] = { v };
  }

  // ---------- expressões ----------

  private precisaG(e: Expr): boolean {
    let r = this.cacheG.get(e);
    if (r !== undefined) return r;
    r = this.anot.bloqueiam.has(e);
    if (!r) {
      switch (e.k) {
        case 'paren': r = this.precisaG(e.x); break;
        case 'sel': r = this.precisaG(e.x); break;
        case 'indice': r = this.precisaG(e.x) || this.precisaG(e.i); break;
        case 'fatia': r = this.precisaG(e.x) || (!!e.ini && this.precisaG(e.ini)) || (!!e.fim && this.precisaG(e.fim)); break;
        case 'assert': r = this.precisaG(e.x); break;
        case 'chamada': r = this.precisaG(e.f) || e.args.some(a => this.precisaG(a)); break;
        case 'un': r = this.precisaG(e.x); break;
        case 'bin': r = this.precisaG(e.a) || this.precisaG(e.b); break;
        case 'composto': r = e.elems.some(x => this.precisaG(x.valor) || (!!x.chave && this.precisaG(x.chave))); break;
        default: r = false;
      }
    }
    this.cacheG.set(e, r);
    return r;
  }

  private tipoDe(e: Expr): Tipo { return this.anot.tipos.get(e) ?? ANY; }

  private valorDaConst(c: ValorConst, t: Tipo): Valor {
    switch (c.k) {
      case 'int': {
        const s = subjacente(t);
        return s.k === 'basico' && s.nome === 'float32' ? Math.fround(Number(c.v)) : Number(c.v);
      }
      case 'float': {
        if (ehInteiro(t)) return Math.trunc(c.v);
        const s = subjacente(t);
        return s.k === 'basico' && s.nome === 'float32' ? Math.fround(c.v) : c.v;
      }
      case 'str': this.textosEstaticos.add(c.v); return c.v;
      case 'bool': return c.v;
    }
  }

  private finalizar(e: Expr, v: Valor): Valor {
    const cx = this.anot.caixas.get(e);
    if (cx) return { k: 'caixa', t: cx, v: copiar(v) };
    return v;
  }

  /** Avalia uma expressão que não espera por nada: sem gerador, mais rápido. */
  av(e: Expr): Valor {
    const c = this.anot.consts.get(e);
    if (c) return this.finalizar(e, this.valorDaConst(c, this.tipoDe(e)));
    return this.finalizar(e, this.bruto(e));
  }

  *avG(e: Expr): Ger<Valor> {
    if (!this.precisaG(e)) return this.av(e);
    const c = this.anot.consts.get(e);
    if (c) return this.finalizar(e, this.valorDaConst(c, this.tipoDe(e)));
    return this.finalizar(e, yield* this.brutoG(e));
  }

  private bruto(e: Expr): Valor {
    switch (e.k) {
      case 'int': return Number(e.v);
      case 'float': return e.v;
      case 'rune': return e.v;
      case 'str': return e.v;
      case 'paren': return this.av(e.x);
      case 'id': return this.identificador(e);
      case 'funclit': return this.criarClosure(e);
      case 'composto': return this.montarComposto(e, e.elems.map(x => ({ chave: x.chave && !this.ehChaveDeCampo(e, x.chave) ? this.av(x.chave) : null, valor: this.av(x.valor) })));
      case 'sel': return this.selecionar(e, () => this.av(e.x), () => this.refDe(e.x));
      case 'indice': return this.indexar(e, this.av(e.x), this.av(e.i));
      case 'fatia': return this.fatiar(e, this.av(e.x), e.ini ? this.av(e.ini) : null, e.fim ? this.av(e.fim) : null, e.x);
      case 'assert': return this.afirmar(e, this.av(e.x)).v;
      case 'chamada': return this.chamadaSincrona(e);
      case 'un': return this.unario(e, () => this.av(e.x));
      case 'bin': {
        if (e.op === '&&') return (this.av(e.a) as boolean) && (this.av(e.b) as boolean);
        if (e.op === '||') return (this.av(e.a) as boolean) || (this.av(e.b) as boolean);
        return this.binario(e, this.av(e.a), this.av(e.b));
      }
      case 'tipo': return null;
    }
  }

  private *brutoG(e: Expr): Ger<Valor> {
    switch (e.k) {
      case 'paren': return yield* this.avG(e.x);
      case 'composto': {
        const els: { chave: Valor | null; valor: Valor }[] = [];
        for (const x of e.elems) {
          const chave = x.chave && !this.ehChaveDeCampo(e, x.chave) ? yield* this.avG(x.chave) : null;
          els.push({ chave, valor: yield* this.avG(x.valor) });
        }
        return this.montarComposto(e, els);
      }
      case 'sel': {
        const x = yield* this.avG(e.x);
        return this.selecionar(e, () => x, null);
      }
      case 'indice': {
        const x = yield* this.avG(e.x);
        const i = yield* this.avG(e.i);
        return this.indexar(e, x, i);
      }
      case 'fatia': {
        const x = yield* this.avG(e.x);
        const a = e.ini ? yield* this.avG(e.ini) : null;
        const b = e.fim ? yield* this.avG(e.fim) : null;
        return this.fatiar(e, x, a, b, null);
      }
      case 'assert': return this.afirmar(e, yield* this.avG(e.x)).v;
      case 'chamada': {
        const r = yield* this.chamadaG(e);
        return r[0] ?? null;
      }
      case 'un': {
        if (e.op === '<-') {
          const c = (yield* this.avG(e.x)) as Canal | null;
          const r = yield* this.receber(c, this.tipoDe(e));
          return r.v;
        }
        const x = yield* this.avG(e.x);
        return this.unario(e, () => x);
      }
      case 'bin': {
        if (e.op === '&&') return ((yield* this.avG(e.a)) as boolean) && ((yield* this.avG(e.b)) as boolean);
        if (e.op === '||') return ((yield* this.avG(e.a)) as boolean) || ((yield* this.avG(e.b)) as boolean);
        const a = yield* this.avG(e.a);
        const b = yield* this.avG(e.b);
        return this.binario(e, a, b);
      }
      default: return this.bruto(e);
    }
  }

  private ehChaveDeCampo(e: Expr & { k: 'composto' }, chave: Expr): boolean {
    const t = this.tipoDe(e);
    return subjacente(t.k === 'ptr' ? t.el : t).k === 'struct' && chave.k === 'id';
  }

  private identificador(e: Expr & { k: 'id' }): Valor {
    const o = this.anot.refs.get(e);
    if (!o) return null;
    switch (o.k) {
      case 'var': return this.lerCelula(this.celulaDe(o));
      case 'const': return o.valor ? this.valorDaConst(o.valor, this.tipoDe(e)) : null;
      case 'func': return { k: 'func', info: o.info, capt: new Map() };
      case 'nil': return null;
      default: return null;
    }
  }

  private criarClosure(e: Expr & { k: 'funclit' }): Funcao {
    const info = this.anot.funcs.get(e)!;
    const capt = new Map<unknown, Celula>();
    for (const o of info.livres) capt.set(o, this.celulaDe(o));
    return { k: 'func', info, capt };
  }

  private montarComposto(e: Expr & { k: 'composto' }, els: { chave: Valor | null; valor: Valor }[]): Valor {
    const t = this.tipoDe(e);
    const s = subjacente(t);
    if (s.k === 'struct') {
      const st = zero(t) as Struct;
      e.elems.forEach((x, i) => {
        const idx = x.chave && x.chave.k === 'id' ? s.campos.findIndex(c => c.nome === (x.chave as { nome: string }).nome) : i;
        st.c[idx].v = copiar(els[i].valor);
      });
      return st;
    }
    if (s.k === 'slice' || s.k === 'array') {
      let i = 0;
      const itens: Valor[] = [];
      const setados: boolean[] = [];
      els.forEach(x => {
        if (x.chave !== null) i = x.chave as number;
        itens[i] = copiar(x.valor);
        setados[i] = true;
        i++;
      });
      const n = s.k === 'array' ? s.tam : itens.length;
      const base: Celula[] = Array.from({ length: n }, (_, k) => ({ v: setados[k] ? itens[k] : zero(s.el) }));
      if (s.k === 'array') return { k: 'arr', c: base };
      this.tipoDaBase.set(base, s.el);
      return { k: 'fatia', base, ini: 0, len: n, cap: n };
    }
    if (s.k === 'map') {
      const m: Mapa = { k: 'mapa', m: new Map() };
      for (const x of els) m.m.set(chaveDe(x.chave), { chave: x.chave, c: { v: copiar(x.valor) } });
      return m;
    }
    return null;
  }

  /** Segue o caminho de campos (com os embutidos), desreferenciando ponteiros no caminho. */
  private seguirCampos(base: Valor, caminho: number[]): Celula {
    let v = base;
    let cel: Celula | null = null;
    for (const i of caminho) {
      if (ehObj(v) && v.k === 'ptr') v = v.c.v;
      if (v === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
      cel = (v as Struct).c[i];
      v = cel.v;
    }
    return cel!;
  }

  private selecionar(e: Expr & { k: 'sel' }, x: () => Valor, ref: (() => Celula | null) | null): Valor {
    const sel = this.anot.selecoes.get(e);
    if (!sel) return null;
    if (sel.k === 'pacote') {
      const o = sel.obj;
      if (o.k === 'var') return this.lerCelula(this.celulaDe(o));
      if (o.k === 'const') return o.valor ? this.valorDaConst(o.valor, this.tipoDe(e)) : null;
      if (o.k === 'func') return { k: 'func', info: o.info, capt: new Map() };
      return null;
    }
    if (sel.k === 'campo') {
      const base = x();
      return this.lerCelula(this.seguirCampos(base, sel.caminho));
    }
    // valor de método: o receptor é avaliado agora
    return this.valorDeMetodo(e, sel, x, ref);
  }

  private valorDeMetodo(e: Expr & { k: 'sel' }, sel: Extract<NonNullable<ReturnType<Anotacoes['selecoes']['get']>>, { k: 'metodo' }>, x: () => Valor, ref: (() => Celula | null) | null): Funcao {
    const tx = this.tipoDe(e.x);
    if (e.x.k === 'id' && this.anot.refs.get(e.x)?.k === 'tipo') {
      // expressão de método: T.M vira uma função que recebe o receptor primeiro
      const m = sel.metodo;
      return { k: 'func', info: null, capt: new Map(), js: (args: Valor[]) => this.sincrono(this.chamarMetodoDinamico(m, args[0], tx, args.slice(1))) };
    }
    const recv = this.receptorDe(e, sel, x, ref, tx);
    if (sel.iface) {
      const cx = recv as Caixa | null;
      if (cx === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
      const m = metodosDe(cx.t).get(sel.metodo.nome)!;
      return { k: 'func', info: null, capt: new Map(), js: (args: Valor[]) => this.sincrono(this.chamarMetodoDinamico(m, cx.v, cx.t, args)) };
    }
    const m = sel.metodo;
    if (m.nativo) {
      return { k: 'func', info: null, capt: new Map(), js: (args: Valor[]) => this.sincrono(this.chamarNativo(m.nativo!, args, recv)) };
    }
    return { k: 'func', info: m.decl, capt: new Map(), recv: { v: m.ponteiro ? recv : copiar(recv) } };
  }

  /** O receptor do método: o endereço da variável para método de ponteiro, a cópia para o de valor. */
  private receptorDe(_e: Expr & { k: 'sel' }, sel: { caminho: number[]; metodo: MetodoGo; iface: boolean }, x: () => Valor, ref: (() => Celula | null) | null, tx: Tipo): Valor {
    if (sel.caminho.length) {
      const base = x();
      const cel = this.seguirCampos(base, sel.caminho);
      const tc = this.tipoDoCaminho(tx, sel.caminho);
      if (sel.iface) return cel.v;
      if (sel.metodo.ponteiro && tc.k !== 'ptr') return { k: 'ptr', c: cel };
      if (!sel.metodo.ponteiro && tc.k === 'ptr') {
        if (cel.v === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
        return copiar((cel.v as Ptr).c.v);
      }
      return cel.v;
    }
    if (sel.iface) return x();
    if (sel.metodo.ponteiro && tx.k !== 'ptr') {
      const c = ref?.() ?? null;
      if (c) return { k: 'ptr', c };
      return { k: 'ptr', c: { v: x() } };
    }
    if (!sel.metodo.ponteiro && tx.k === 'ptr') {
      const p = x() as Ptr | null;
      if (p === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
      return copiar(p.c.v);
    }
    return x();
  }

  private tipoDoCaminho(t: Tipo, caminho: number[]): Tipo {
    let x = t;
    for (const i of caminho) {
      if (x.k === 'ptr') x = x.el;
      x = (subjacente(x) as { campos: { tipo: Tipo }[] }).campos[i].tipo;
    }
    return x;
  }

  private indexar(e: Expr & { k: 'indice' }, x: Valor, i: Valor): Valor {
    const tx = this.tipoDe(e.x);
    let s = subjacente(tx);
    if (s.k === 'ptr') {
      if (x === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
      x = (x as Ptr).c.v;
      s = subjacente(s.el);
    }
    if (s.k === 'map') {
      const ent = x === null ? undefined : (x as Mapa).m.get(chaveDe(i));
      return ent ? this.lerCelula(ent.c) : zero(s.val);
    }
    return this.lerCelula(this.celulaDoIndice(x, i as number, s));
  }

  private celulaDoIndice(x: Valor, i: number, s: Tipo): Celula {
    if (s.k === 'slice') {
      const f = x as Fatia | null;
      const n = f ? f.len : 0;
      if (i < 0 || i >= n) throw this.panicoRuntime(`index out of range [${i}] with length ${n}`);
      return f!.base[f!.ini + i];
    }
    if (s.k === 'array') {
      const a = x as Arr;
      if (i < 0 || i >= a.c.length) throw this.panicoRuntime(`index out of range [${i}] with length ${a.c.length}`);
      return a.c[i];
    }
    if (ehTexto(s)) {
      const b = bytesDe(x as string);
      if (i < 0 || i >= b.length) throw this.panicoRuntime(`index out of range [${i}] with length ${b.length}`);
      return { v: b[i] };
    }
    throw new Error('índice impossível');
  }

  private fatiar(e: Expr & { k: 'fatia' }, x: Valor, a: Valor, b: Valor, xExpr: Expr | null): Valor {
    const tx = this.tipoDe(e.x);
    let s = subjacente(tx);
    const ini = (a as number | null) ?? 0;
    if (ehTexto(s)) {
      const by = bytesDe(x as string);
      const fim = (b as number | null) ?? by.length;
      if (fim > by.length) throw this.panicoRuntime(`slice bounds out of range [:${fim}] with length ${by.length}`);
      if (ini > fim) throw this.panicoRuntime(`slice bounds out of range [${ini}:${fim}]`);
      const pedaco = textoDeBytes(by.subarray(ini, fim));
      this.origens.registrar(x as string, [pedaco]);
      return pedaco;
    }
    if (s.k === 'ptr') { x = (x as Ptr).c.v; s = subjacente(s.el); }
    if (s.k === 'array') {
      const arr = x as Arr;
      void xExpr;
      const fim = (b as number | null) ?? arr.c.length;
      if (fim > arr.c.length) throw this.panicoRuntime(`slice bounds out of range [:${fim}] with length ${arr.c.length}`);
      if (ini > fim) throw this.panicoRuntime(`slice bounds out of range [${ini}:${fim}]`);
      return { k: 'fatia', base: arr.c, ini, len: fim - ini, cap: arr.c.length - ini };
    }
    const f = x as Fatia | null;
    const cap = f ? f.cap : 0;
    const fim = (b as number | null) ?? (f ? f.len : 0);
    if (fim > cap) throw this.panicoRuntime(`slice bounds out of range [:${fim}] with capacity ${cap}`);
    if (ini > fim) throw this.panicoRuntime(`slice bounds out of range [${ini}:${fim}]`);
    if (!f) return null;
    return { k: 'fatia', base: f.base, ini: f.ini + ini, len: fim - ini, cap: f.cap - ini };
  }

  private afirmar(e: Expr & { k: 'assert' }, x: Valor): { v: Valor; ok: boolean } {
    const t = this.tipoDe(e);
    const cx = x as Caixa | null;
    const ok = cx !== null && (ehInterface(t) ? !faltaParaImplementar(cx.t, t) : identicos(cx.t, t));
    if (ok) return { v: ehInterface(t) ? cx : copiar(cx!.v), ok: true };
    if (this.anot.virgulaOk.has(e)) return { v: zero(t), ok: false };
    const ti = this.tipoDe(e.x);
    const nomeI = nomeDoTipoRuntime(ti);
    if (cx === null) throw this.panicoRuntime(`interface conversion: ${nomeI} is nil, not ${nomeDoTipoRuntime(t)}`);
    if (ehInterface(t)) {
      const falta = faltaParaImplementar(cx.t, t)!;
      throw this.panicoRuntime(`interface conversion: ${nomeDoTipoRuntime(cx.t)} is not ${nomeDoTipoRuntime(t)}: missing method ${falta.nome}`);
    }
    throw this.panicoRuntime(`interface conversion: ${nomeI} is ${nomeDoTipoRuntime(cx.t)}, not ${nomeDoTipoRuntime(t)}`);
  }

  private unario(e: Expr & { k: 'un' }, x: () => Valor): Valor {
    const t = this.tipoDe(e);
    switch (e.op) {
      case '-': return ehInteiro(t) ? ajustarInteiro(-(x() as number), t) : -(x() as number);
      case '+': return x();
      case '!': return !(x() as boolean);
      case '^': return ajustarInteiro(~(x() as number), t);
      case '&': {
        const alvo = e.x.k === 'paren' ? e.x.x : e.x;
        if (alvo.k === 'composto') return { k: 'ptr', c: { v: this.av(alvo) } };
        return { k: 'ptr', c: this.refDe(alvo) };
      }
      case '*': {
        const p = x() as Ptr | null;
        if (p === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
        return this.lerCelula(p.c);
      }
      default: return null;
    }
  }

  private binario(e: Expr & { k: 'bin' }, a: Valor, b: Valor): Valor {
    const ta = this.tipoDe(e.a);
    const op = e.op;
    switch (op) {
      case '==': if (typeof a === 'string') this.gastarComparacao(a, b as string); return iguais(a, b);
      case '!=': if (typeof a === 'string') this.gastarComparacao(a, b as string); return !iguais(a, b);
      case '<': return (a as number) < (b as number);
      case '<=': return (a as number) <= (b as number);
      case '>': return (a as number) > (b as number);
      case '>=': return (a as number) >= (b as number);
    }
    const t = this.tipoDe(e);
    if (ehTexto(t)) return (a as string) + (b as string);
    if (ehInteiro(t) || ehInteiro(ta)) {
      const x = a as number, y = b as number;
      switch (op) {
        case '+': case '-': case '*': return contaInteira(op, x, y, t);
        case '/': if (y === 0) throw this.panicoRuntime('integer divide by zero'); return contaInteira('/', x, y, t);
        case '%': if (y === 0) throw this.panicoRuntime('integer divide by zero'); return contaInteira('%', x, y, t);
        case '&': return Number(BigInt.asIntN(64, BigInt(x) & BigInt(y)));
        case '|': return Number(BigInt.asIntN(64, BigInt(x) | BigInt(y)));
        case '^': return Number(BigInt.asIntN(64, BigInt(x) ^ BigInt(y)));
        case '&^': return Number(BigInt.asIntN(64, BigInt(x) & ~BigInt(y)));
        case '<<': return deslocarAEsquerda(x, y, t);
        case '>>': return ajustarInteiro(Number(BigInt(x) >> BigInt(y)), t);
      }
    }
    const x = a as number, y = b as number;
    let r: number;
    switch (op) {
      case '+': r = x + y; break;
      case '-': r = x - y; break;
      case '*': r = x * y; break;
      case '/': r = x / y; break;
      default: r = NaN;
    }
    return subjacente(t).k === 'basico' && (subjacente(t) as { nome: string }).nome === 'float32' ? Math.fround(r) : r;
  }

  // ---------- chamadas ----------

  private chamadaSincrona(e: Expr & { k: 'chamada' }): Valor {
    const ch = this.anot.chamadas.get(e);
    if (ch?.k === 'conversao') return this.converter(this.av(e.args[0]), this.tipoDe(e.args[0]), ch.para);
    if (ch?.k === 'embutida') return this.embutida(e, ch.nome, e.args.map(a => (this.ehArgumentoTipo(a) ? null : this.av(a))))[0] ?? null;
    const r = this.sincrono(this.chamadaG(e));
    return r[0] ?? null;
  }

  private ehArgumentoTipo(a: Expr): boolean {
    return a.k === 'tipo' || (a.k === 'id' && this.anot.refs.get(a)?.k === 'tipo') || (a.k === 'sel' && this.anot.refs.get(a)?.k === 'tipo')
      || (a.k === 'un' && a.op === '*' && this.anot.tipos.get(a)?.k !== undefined && this.ehArgumentoTipo(a.x));
  }

  *chamadaG(e: Expr & { k: 'chamada' }): Ger<Valor[]> {
    const ch = this.anot.chamadas.get(e);
    if (ch?.k === 'conversao') return [this.converter(yield* this.avG(e.args[0]), this.tipoDe(e.args[0]), ch.para)];
    if (ch?.k === 'embutida') {
      const vals: Valor[] = [];
      for (const a of e.args) vals.push(this.ehArgumentoTipo(a) ? null : yield* this.avG(a));
      return this.embutida(e, ch.nome, vals);
    }
    const f = e.f.k === 'paren' ? e.f.x : e.f;
    let fn: Funcao | null;
    let recv: Valor | undefined;
    let metodoDinamico: { m: MetodoGo; t: Tipo; v: Valor } | null = null;
    const sel = f.k === 'sel' ? this.anot.selecoes.get(f) : undefined;
    if (f.k === 'sel' && sel?.k === 'metodo' && !(f.x.k === 'id' && this.anot.refs.get(f.x)?.k === 'tipo')) {
      const xv = this.precisaG(f.x) ? yield* this.avG(f.x) : undefined;
      const xf = () => (xv !== undefined ? xv : this.av(f.x));
      const r = this.receptorDe(f, sel, xf, xv !== undefined ? null : () => this.refOuNulo(f.x), this.tipoDe(f.x));
      if (sel.iface) {
        const cx = r as Caixa | null;
        if (cx === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
        metodoDinamico = { m: metodosDe(cx.t).get(sel.metodo.nome)!, t: cx.t, v: cx.v };
        fn = null;
      } else if (sel.metodo.nativo) {
        fn = { k: 'func', info: { nativo: sel.metodo.nativo } as FuncInfo, capt: new Map() };
        recv = r;
      } else {
        fn = { k: 'func', info: sel.metodo.decl, capt: new Map() };
        recv = r;
      }
    } else {
      fn = (yield* this.avG(e.f)) as Funcao | null;
    }
    const args = yield* this.argumentos(e);
    const lin = e.p.lin;
    const r = this.atual;
    const q = r.pilha[r.pilha.length - 1];
    if (q) q.lin = lin;
    if (metodoDinamico) return yield* this.chamarMetodoDinamico(metodoDinamico.m, metodoDinamico.v, metodoDinamico.t, args);
    if (fn === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
    return yield* this.chamar(fn, args, recv);
  }

  private *argumentos(e: Expr & { k: 'chamada' }): Ger<Valor[]> {
    const ft = subjacente(this.tipoDe(e.f)) as { k: 'func'; params: Tipo[]; variadico: boolean };
    const espalhadas = (this.anot as { espalhadas?: Set<Expr> }).espalhadas;
    let vals: Valor[];
    if (espalhadas?.has(e)) {
      vals = yield* this.multi(e.args[0], -1);
      // f(g()): cada resultado vai para o parâmetro dele, e entra na caixa se o parâmetro for interface
      vals = vals.map((v, i) => {
        const fixos = ft.variadico ? ft.params.length - 1 : ft.params.length;
        const alvo = i < fixos ? ft.params[i] : (ft.params[ft.params.length - 1] as { el: Tipo }).el;
        const origem = this.tipoDaTupla(e.args[0], i);
        return ehInterface(alvo) && !ehInterface(origem) ? this.caixaPara(v, origem) : v;
      });
    } else {
      vals = [];
      for (const a of e.args) vals.push(yield* this.avG(a));
    }
    if (ft.k === 'func' && ft.variadico && !e.reticencias) {
      const fixos = ft.params.length - 1;
      const resto = vals.slice(fixos);
      const el = (ft.params[fixos] as { el: Tipo }).el;
      const fatia: Fatia | null = resto.length ? { k: 'fatia', base: resto.map(v => ({ v: copiar(v) })), ini: 0, len: resto.length, cap: resto.length } : null;
      void el;
      vals = [...vals.slice(0, fixos), fatia];
    }
    return vals;
  }

  private tipoDaTupla(e: Expr, i: number): Tipo {
    const t = this.tipoDe(e);
    return t.k === 'tupla' ? t.tipos[i] : t;
  }

  private caixaPara(v: Valor, t: Tipo): Valor {
    if (ehInterface(t)) return v;
    return { k: 'caixa', t, v: copiar(v) };
  }

  /** Os vários valores de uma chamada, de um `v, ok :=` de mapa, de canal ou de asserção. */
  *multi(e: Expr, n: number): Ger<Valor[]> {
    const x = e.k === 'paren' ? e.x : e;
    if (this.anot.virgulaOk.has(e) || this.anot.virgulaOk.has(x)) {
      if (x.k === 'indice') {
        const m = (yield* this.avG(x.x)) as Mapa | null;
        const k = yield* this.avG(x.i);
        const ent = m?.m.get(chaveDe(k));
        const s = subjacente(this.tipoDe(x.x)) as { val: Tipo };
        return [ent ? this.lerCelula(ent.c) : zero(s.val), !!ent];
      }
      if (x.k === 'assert') {
        const r = this.afirmar(x, yield* this.avG(x.x));
        return [r.v, r.ok];
      }
      if (x.k === 'un' && x.op === '<-') {
        const c = (yield* this.avG(x.x)) as Canal | null;
        const r = yield* this.receber(c, this.tipoDe(x));
        return [r.v, r.ok];
      }
    }
    if (x.k === 'chamada') {
      const r = yield* this.chamadaG(x);
      void n;
      return r;
    }
    return [yield* this.avG(e)];
  }

  converter(v: Valor, de: Tipo, para: Tipo): Valor {
    const sp = subjacente(para);
    const sd = subjacente(de);
    if (ehInterface(para)) {
      if (ehInterface(de)) return v;
      return { k: 'caixa', t: de, v: copiar(v) };
    }
    if (sp.k === 'basico') {
      if (ehTexto(sp)) {
        if (ehTexto(sd)) return v;
        if (ehInteiro(sd)) { const n = v as number; return n < 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff) ? '\ufffd' : String.fromCodePoint(n); }
        if (sd.k === 'slice') {
          const f = v as Fatia | null;
          if (!f) return '';
          const itens: number[] = [];
          for (let i = 0; i < f.len; i++) itens.push(f.base[f.ini + i].v as number);
          return sd.el.k === 'basico' && sd.el.nome === 'int32' ? String.fromCodePoint(...itens) : textoDeBytes(itens);
        }
      }
      if (ehInteiro(sp)) {
        if (ehFlutuante(sd)) {
          const n = v as number;
          return ajustarInteiro(Number.isFinite(n) ? Math.trunc(n) : -9223372036854775808, para);
        }
        return ajustarInteiro(v as number, para);
      }
      if (ehFlutuante(sp)) return sp.nome === 'float32' ? Math.fround(v as number) : (v as number);
      return v;
    }
    if (sp.k === 'slice' && ehTexto(sd)) {
      const ehRuna = sp.el.k === 'basico' && sp.el.nome === 'int32';
      const itens = ehRuna ? Array.from(v as string).map(c => c.codePointAt(0)!) : Array.from(bytesDe(v as string));
      return { k: 'fatia', base: itens.map(x => ({ v: x })), ini: 0, len: itens.length, cap: itens.length };
    }
    return v;
  }

  private embutida(e: Expr & { k: 'chamada' }, nome: string, args: Valor[]): Valor[] {
    switch (nome) {
      case 'len': {
        const t = subjacente(this.tipoDe(e.args[0]));
        const v = args[0];
        if (ehTexto(t)) return [lenDoTexto(v as string)];
        if (v === null) return [0];
        const o = v as Fatia | Arr | Mapa | Canal | Ptr;
        if (o.k === 'fatia') return [o.len];
        if (o.k === 'arr') return [o.c.length];
        if (o.k === 'mapa') return [o.m.size];
        if (o.k === 'canal') return [o.fila.length];
        if (o.k === 'ptr') return [(o.c.v as Arr).c.length];
        return [0];
      }
      case 'cap': {
        const v = args[0];
        if (v === null) return [0];
        const o = v as Fatia | Arr | Canal;
        return [o.k === 'fatia' ? o.cap : o.k === 'arr' ? o.c.length : o.cap];
      }
      case 'append': {
        const t = this.tipoDe(e.args[0]);
        const el = (subjacente(t) as { el: Tipo }).el;
        let novos: Valor[];
        if (e.reticencias) {
          const x = args[1];
          if (typeof x === 'string') novos = Array.from(bytesDe(x));
          else if (x === null) novos = [];
          else { const f = x as Fatia; novos = []; for (let i = 0; i < f.len; i++) novos.push(f.base[f.ini + i].v); }
        } else novos = args.slice(1);
        return [this.anexar(args[0] as Fatia | null, novos, el)];
      }
      case 'make': {
        const t = this.tipoDe(e);
        const s = subjacente(t);
        if (s.k === 'slice') {
          const n = args[1] as number;
          const c = (args[2] as number | undefined) ?? n;
          if (n < 0) throw this.panicoRuntime('makeslice: len out of range');
          if (c < n) throw this.panicoRuntime('makeslice: cap out of range');
          const base = Array.from({ length: c }, () => ({ v: zero(s.el) }));
          this.tipoDaBase.set(base, s.el);
          return [{ k: 'fatia', base, ini: 0, len: n, cap: c }];
        }
        if (s.k === 'map') return [{ k: 'mapa', m: new Map() }];
        if (s.k === 'chan') return [this.novoCanal((args[1] as number | undefined) ?? 0)];
        return [null];
      }
      case 'new': {
        const t = (this.tipoDe(e) as { el: Tipo }).el;
        return [{ k: 'ptr', c: { v: zero(t) } }];
      }
      case 'delete': {
        const m = args[0] as Mapa | null;
        m?.m.delete(chaveDe(args[1]));
        return [];
      }
      case 'copy': {
        const dst = args[0] as Fatia | null;
        if (!dst) return [0];
        const src = args[1];
        const itens: Valor[] = [];
        if (typeof src === 'string') itens.push(...Array.from(bytesDe(src)));
        else if (src) { const f = src as Fatia; for (let i = 0; i < f.len; i++) itens.push(f.base[f.ini + i].v); }
        const n = Math.min(dst.len, itens.length);
        for (let i = 0; i < n; i++) dst.base[dst.ini + i].v = copiar(itens[i]);
        return [n];
      }
      case 'panic': {
        const p = new PanicoGo(args[0], ANY);
        p.pilha = this.quadrosDe(this.atual);
        throw p;
      }
      case 'recover': {
        const r = this.atual;
        if (r.emDefer > 0 && r.panico && !r.panico.recuperado) {
          r.panico.recuperado = true;
          return [r.panico.valor];
        }
        return [null];
      }
      case 'print': case 'println': {
        const txt = args.map((a, i) => formatarV(this, a, this.tipoDe(e.args[i]))).join(nome === 'println' ? ' ' : '');
        this.escrever('erro', txt + (nome === 'println' ? '\n' : ''));
        return [];
      }
      case 'close': this.fechar(args[0] as Canal | null); return [];
      case 'min': case 'max': {
        const ns = args as (number | string)[];
        let m = ns[0];
        for (const x of ns.slice(1)) if (nome === 'min' ? x < m : x > m) m = x;
        return [m];
      }
      case 'clear': {
        const v = args[0];
        if (v && typeof v === 'object' && v.k === 'mapa') v.m.clear();
        else if (v && typeof v === 'object' && v.k === 'fatia') {
          const el = (subjacente(this.tipoDe(e.args[0])) as { el: Tipo }).el;
          for (let i = 0; i < v.len; i++) v.base[v.ini + i].v = zero(el);
        }
        return [];
      }
    }
    return [null];
  }

  anexar(f: Fatia | null, novos: Valor[], el: Tipo): Fatia | null {
    if (!novos.length) return f;
    const len = f ? f.len : 0;
    const cap = f ? f.cap : 0;
    const precisa = len + novos.length;
    if (precisa <= cap) {
      for (let i = 0; i < novos.length; i++) this.escreverCelula(f!.base[f!.ini + len + i], copiar(novos[i]));
      return { k: 'fatia', base: f!.base, ini: f!.ini, len: precisa, cap };
    }
    const novaCap = capacidadeNova(cap, precisa, el);
    const base: Celula[] = new Array(novaCap);
    for (let i = 0; i < len; i++) base[i] = { v: f!.base[f!.ini + i].v };
    for (let i = 0; i < novos.length; i++) base[len + i] = { v: copiar(novos[i]) };
    for (let i = precisa; i < novaCap; i++) base[i] = { v: zero(el) };
    this.gastar(novaCap + CUSTOS_DA_BIBLIOTECA_GO.pedido + CUSTOS_DA_BIBLIOTECA_GO.porByteAlocado * novaCap * tamanhoDe(el));
    this.tipoDaBase.set(base, el);
    return { k: 'fatia', base, ini: 0, len: precisa, cap: novaCap };
  }

  // ---------- endereços (lado esquerdo) ----------

  private refOuNulo(e: Expr): Celula | null {
    try { return this.refDe(e); } catch (er) { if (er instanceof NaoEnderecavel) return null; throw er; }
  }

  /** A célula de uma expressão endereçável: variável, campo, elemento, *p. */
  refDe(e: Expr): Celula {
    switch (e.k) {
      case 'paren': return this.refDe(e.x);
      case 'id': {
        const o = this.anot.refs.get(e);
        if (o?.k === 'var') return this.celulaDe(o);
        throw new NaoEnderecavel();
      }
      case 'sel': {
        const sel = this.anot.selecoes.get(e);
        if (sel?.k === 'pacote' && sel.obj.k === 'var') return this.celulaDe(sel.obj);
        if (sel?.k !== 'campo') throw new NaoEnderecavel();
        const tx = this.tipoDe(e.x);
        const base = tx.k === 'ptr' || subjacente(tx).k === 'ptr' ? this.av(e.x) : (this.refOuNulo(e.x)?.v ?? this.av(e.x));
        return this.seguirCampos(base, sel.caminho);
      }
      case 'indice': {
        const s0 = subjacente(this.tipoDe(e.x));
        if (s0.k === 'array') {
          const c = this.refOuNulo(e.x);
          const a = c ? c.v : this.av(e.x);
          return this.celulaDoIndice(a, this.av(e.i) as number, s0);
        }
        let x = this.av(e.x);
        let s: Tipo = s0;
        if (s.k === 'ptr') { x = (x as Ptr).c.v; s = subjacente(s.el); }
        return this.celulaDoIndice(x, this.av(e.i) as number, s);
      }
      case 'un': {
        if (e.op !== '*') throw new NaoEnderecavel();
        const p = this.av(e.x) as Ptr | null;
        if (p === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
        return p.c;
      }
      default: throw new NaoEnderecavel();
    }
  }

  /** Atribui ao alvo, que pode ser elemento de mapa (que não tem célula fixa). */
  private *atribuirA(alvo: Expr, v: Valor): Ger<void> {
    if (alvo.k === 'id' && alvo.nome === '_') return;
    const x = alvo.k === 'paren' ? alvo.x : alvo;
    if (x.k === 'indice' && subjacente(this.tipoDe(x.x)).k === 'map') {
      const m = (yield* this.avG(x.x)) as Mapa | null;
      const k = yield* this.avG(x.i);
      if (m === null) throw this.panicoRuntime('assignment to entry in nil map');
      const ch = chaveDe(k);
      const ent = m.m.get(ch);
      if (ent) this.escreverCelula(ent.c, copiar(v));
      else m.m.set(ch, { chave: copiar(k), c: { v: copiar(v) } });
      return;
    }
    if (this.precisaG(x)) {
      // o índice ou o ponteiro vêm de uma chamada: avalia antes, depois escreve
      if (x.k === 'indice') {
        const base = yield* this.avG(x.x);
        const i = yield* this.avG(x.i);
        let s = subjacente(this.tipoDe(x.x));
        let b = base;
        if (s.k === 'ptr') { b = (b as Ptr).c.v; s = subjacente(s.el); }
        this.escreverCelula(this.celulaDoIndice(b, i as number, s), copiar(v));
        return;
      }
      if (x.k === 'un' && x.op === '*') {
        const p = (yield* this.avG(x.x)) as Ptr | null;
        if (p === null) throw this.panicoRuntime('invalid memory address or nil pointer dereference', 'SIGSEGV');
        this.escreverCelula(p.c, copiar(v));
        return;
      }
      if (x.k === 'sel') {
        const base = yield* this.avG(x.x);
        const sel = this.anot.selecoes.get(x) as { caminho: number[] };
        this.escreverCelula(this.seguirCampos(base, sel.caminho), copiar(v));
        return;
      }
    }
    this.escreverCelula(this.refDe(x), copiar(v));
  }

  private lerAlvo(alvo: Expr): Valor {
    const x = alvo.k === 'paren' ? alvo.x : alvo;
    if (x.k === 'indice' && subjacente(this.tipoDe(x.x)).k === 'map') return this.av(x);
    return this.lerCelula(this.refDe(x));
  }

  // ---------- instruções ----------

  private *lista_(corpo: Instr[], rotulo?: string): Ger<Sinal> {
    void rotulo;
    for (const s of corpo) {
      const sinal = yield* this.instr(s);
      if (sinal) return sinal;
    }
    return undefined;
  }

  private *instr(s: Instr, rotulo?: string): Ger<Sinal> {
    if (s.k !== 'bloco' && s.k !== 'rotulo' && s.k !== 'vazia' && s.k !== 'decls') yield* this.passo(s.p.lin);
    switch (s.k) {
      case 'vazia': case 'tipo': case 'const': return undefined;
      case 'decls': for (const d of s.lista) yield* this.instr(d); return undefined;
      case 'expr': {
        const x = s.x.k === 'paren' ? s.x.x : s.x;
        if (x.k === 'chamada') yield* this.chamadaG(x);
        else yield* this.avG(s.x);
        return undefined;
      }
      case 'var': {
        const objs = this.anot.declaradas.get(s) ?? [];
        let vals: Valor[];
        if (!s.valores.length) vals = objs.map(o => (o ? zero(o.tipo) : null));
        else if (s.valores.length === 1 && s.nomes.length > 1) vals = yield* this.multi(s.valores[0], s.nomes.length);
        else vals = yield* this.lista(s.valores);
        objs.forEach((o, i) => { if (o) this.novaCelula(o, copiar(vals[i])); });
        return undefined;
      }
      case 'curta': {
        const objs = this.anot.declaradas.get(s) ?? [];
        const vals = s.valores.length === 1 && s.nomes.length > 1 ? yield* this.multi(s.valores[0], s.nomes.length) : yield* this.lista(s.valores);
        objs.forEach((o, i) => {
          if (!o) return;
          const nova = o.p.lin === s.nomes[i].p.lin && o.p.col === s.nomes[i].p.col;
          if (nova) this.novaCelula(o, copiar(vals[i]));
          else this.escreverCelula(this.celulaDe(o), copiar(vals[i]));
        });
        return undefined;
      }
      case 'atrib': return yield* this.atribuicao(s);
      case 'incdec': {
        const x = s.x.k === 'paren' ? s.x.x : s.x;
        const t = this.tipoDe(s.x);
        if (x.k === 'indice' && subjacente(this.tipoDe(x.x)).k === 'map') {
          const atual = this.av(x) as number;
          yield* this.atribuirA(x, ehInteiro(t) ? contaInteira(s.op === '++' ? '+' : '-', atual, 1, t) : atual + (s.op === '++' ? 1 : -1));
          return undefined;
        }
        const c = this.refDe(x);
        const v = this.lerCelula(c) as number;
        // lê, pausa e escreve: é aqui que dois incrementos ao mesmo tempo viram um
        if (this.concorrente) yield 'pausa';
        this.escreverCelula(c, ehInteiro(t) ? contaInteira(s.op === '++' ? '+' : '-', v, 1, t) : v + (s.op === '++' ? 1 : -1));
        return undefined;
      }
      case 'envia': {
        const c = (yield* this.avG(s.canal)) as Canal | null;
        const v = yield* this.avG(s.valor);
        yield* this.enviar(c, copiar(v), s.p.lin);
        return undefined;
      }
      case 'go': {
        const { f, args } = yield* this.preparar(s.chamada as Expr & { k: 'chamada' });
        this.criarRotina(f, args, s.p.lin);
        if (this.concorrente) yield 'pausa';
        return undefined;
      }
      case 'defer': {
        const { f, args } = yield* this.preparar(s.chamada as Expr & { k: 'chamada' });
        const q = this.atual.pilha[this.atual.pilha.length - 1];
        q.defers.push({ f, args, lin: s.p.lin });
        return undefined;
      }
      case 'return': {
        const q = this.atual.pilha[this.atual.pilha.length - 1];
        if (s.valores.length) {
          const vals = s.valores.length === 1 && q.retornos.length > 1 ? yield* this.multi(s.valores[0], q.retornos.length) : yield* this.lista(s.valores);
          vals.forEach((v, i) => { q.retornos[i].v = copiar(v); });
        }
        return { k: 'return' };
      }
      case 'break': case 'continue': return { k: s.k, rotulo: s.rotulo };
      case 'fallthrough': return { k: 'fallthrough' };
      case 'rotulo': return yield* this.instr(s.instr, s.nome);
      case 'bloco': return yield* this.lista_(s.corpo);
      case 'if': {
        if (s.init) yield* this.instr(s.init);
        if ((yield* this.avG(s.cond)) as boolean) return yield* this.lista_(s.entao.corpo);
        if (s.senao) return yield* this.instr(s.senao);
        return undefined;
      }
      case 'for': return yield* this.laco(s, rotulo);
      case 'range': return yield* this.percorrer(s, rotulo);
      case 'switch': return yield* this.escolha(s, rotulo);
      case 'typeswitch': return yield* this.escolhaDeTipo(s, rotulo);
      case 'select': return yield* this.selecionarCanal(s, rotulo);
    }
  }

  private *lista(xs: Expr[]): Ger<Valor[]> {
    const r: Valor[] = [];
    for (const x of xs) r.push(yield* this.avG(x));
    return r;
  }

  /** Para `go` e `defer`: a função e os argumentos são avaliados agora; a chamada, depois. */
  private *preparar(e: Expr & { k: 'chamada' }): Ger<{ f: Funcao; args: Valor[] }> {
    const ch = this.anot.chamadas.get(e);
    if (ch?.k === 'embutida') {
      const vals: Valor[] = [];
      for (const a of e.args) vals.push(this.ehArgumentoTipo(a) ? null : yield* this.avG(a));
      return { f: { k: 'func', info: null, capt: new Map(), js: () => this.embutida(e, ch.nome, vals) }, args: [] };
    }
    const f = e.f.k === 'paren' ? e.f.x : e.f;
    const sel = f.k === 'sel' ? this.anot.selecoes.get(f) : undefined;
    let fn: Funcao;
    if (f.k === 'sel' && sel?.k === 'metodo') {
      fn = this.valorDeMetodo(f, sel, () => this.av(f.x), () => this.refOuNulo(f.x));
    } else {
      fn = (yield* this.avG(e.f)) as Funcao;
    }
    const args = yield* this.argumentos(e);
    return { f: fn, args };
  }

  private *atribuicao(s: Instr & { k: 'atrib' }): Ger<Sinal> {
    if (s.op !== '=') {
      const bin = (s as { bin?: Expr & { k: 'bin' } }).bin!;
      const alvo = s.alvos[0];
      const t = this.tipoDe(alvo);
      if (this.precisaG(alvo) || this.precisaG(s.valores[0])) {
        const b = yield* this.avG(s.valores[0]);
        const a = this.lerAlvo(alvo);
        yield* this.atribuirA(alvo, this.binario(bin, a, b));
        return undefined;
      }
      const x = alvo.k === 'paren' ? alvo.x : alvo;
      if (x.k === 'indice' && subjacente(this.tipoDe(x.x)).k === 'map') {
        const v = this.binario(bin, this.av(x), this.av(s.valores[0]));
        yield* this.atribuirA(x, v);
        return undefined;
      }
      const c = this.refDe(x);
      const a = this.lerCelula(c);
      const b = this.av(s.valores[0]);
      if (this.concorrente) yield 'pausa';
      void t;
      this.escreverCelula(c, this.binario(bin, a, b));
      return undefined;
    }
    let vals: Valor[];
    if (s.valores.length === 1 && s.alvos.length > 1) vals = yield* this.multi(s.valores[0], s.alvos.length);
    else vals = yield* this.lista(s.valores);
    if (this.concorrente && s.alvos.length === 1) yield 'pausa';
    for (let i = 0; i < s.alvos.length; i++) yield* this.atribuirA(s.alvos[i], vals[i]);
    return undefined;
  }

  private *laco(s: Instr & { k: 'for' }, rotulo?: string): Ger<Sinal> {
    if (s.init) yield* this.instr(s.init);
    // o Go 1.22 dá a cada volta a sua própria variável do laço
    const doLaco = s.init ? (this.anot.declaradas.get(s.init) ?? []).filter((o): o is ObjVar => !!o) : [];
    let primeira = true;
    for (;;) {
      if (!primeira) {
        if (doLaco.length) for (const o of doLaco) { const c = this.celulaDe(o); this.novaCelula(o, c.v); }
        if (s.post) yield* this.instr(s.post);
      }
      primeira = false;
      // toda volta conta um passo, mesmo a do for {} vazio: é por ele que o laço sem fim para no limite
      yield* this.passo(s.cond ? s.cond.p.lin : s.p.lin);
      if (s.cond && !((yield* this.avG(s.cond)) as boolean)) break;
      const sinal = yield* this.lista_(s.corpo.corpo);
      if (sinal) {
        if (sinal.k === 'break' && (!sinal.rotulo || sinal.rotulo === rotulo)) break;
        if (sinal.k === 'continue' && (!sinal.rotulo || sinal.rotulo === rotulo)) continue;
        return sinal;
      }
    }
    return undefined;
  }

  private *percorrer(s: Instr & { k: 'range' }, rotulo?: string): Ger<Sinal> {
    const x = yield* this.avG(s.x);
    const tx = this.tipoDe(s.x);
    let st = subjacente(tx);
    const objs = s.define ? (this.anot.declaradas.get(s) ?? []) : [];
    const volta = (k: Valor, v: Valor | undefined) => this.voltaDoRange(s, objs, rotulo, k, v);
    const tratar = (r: Sinal | 'parar'): { fim: boolean; sinal?: Sinal } => {
      if (r === 'parar') return { fim: true };
      if (r) return { fim: true, sinal: r };
      return { fim: false };
    };
    if (st.k === 'ptr') { st = subjacente(st.el); }
    if (ehInteiro(tx) || (st.k === 'basico' && !ehTexto(st))) {
      const n = x as number;
      for (let i = 0; i < n; i++) { const r = tratar(yield* volta(i, undefined)); if (r.fim) return r.sinal; }
      return undefined;
    }
    if (ehTexto(st)) {
      const txt = x as string;
      let byte = 0;
      for (const ch of txt) {
        const r = tratar(yield* volta(byte, ch.codePointAt(0)!));
        if (r.fim) return r.sinal;
        byte += bytesDe(ch).length;
      }
      return undefined;
    }
    if (st.k === 'slice') {
      const f = x as Fatia | null;
      const n = f ? f.len : 0;
      for (let i = 0; i < n; i++) {
        const r = tratar(yield* volta(i, s.valor ? this.lerCelula(f!.base[f!.ini + i]) : undefined));
        if (r.fim) return r.sinal;
      }
      return undefined;
    }
    if (st.k === 'array') {
      const a = (subjacente(tx).k === 'ptr' ? ((x as Ptr).c.v as Arr) : copiar(x) as Arr);
      for (let i = 0; i < a.c.length; i++) {
        const r = tratar(yield* volta(i, s.valor ? a.c[i].v : undefined));
        if (r.fim) return r.sinal;
      }
      return undefined;
    }
    if (st.k === 'map') {
      const m = x as Mapa | null;
      if (!m) return undefined;
      // a ordem do range num mapa é sorteada a cada laço, como no Go
      const chaves = [...m.m.keys()];
      for (let i = chaves.length - 1; i > 0; i--) { const j = Math.floor(this.aleatorio() * (i + 1)); [chaves[i], chaves[j]] = [chaves[j], chaves[i]]; }
      for (const ch of chaves) {
        const ent = m.m.get(ch);
        if (!ent) continue;
        const r = tratar(yield* volta(ent.chave, ent.c.v));
        if (r.fim) return r.sinal;
      }
      return undefined;
    }
    if (st.k === 'chan') {
      const c = x as Canal | null;
      for (;;) {
        // quem espera é o for: a pilha do impasse aponta a linha dele, e não a do corpo
        const q = this.atual.pilha[this.atual.pilha.length - 1];
        if (q) q.lin = s.p.lin;
        const rec = yield* this.receber(c, st.el);
        if (!rec.ok) return undefined;
        const r = tratar(yield* volta(rec.v, undefined));
        if (r.fim) return r.sinal;
      }
    }
    return undefined;
  }

  /** Uma volta do range: as variáveis da volta (novas a cada uma, desde o Go 1.22) e o corpo. */
  private *voltaDoRange(s: Instr & { k: 'range' }, objs: (ObjVar | null)[], rotulo: string | undefined, k: Valor, v: Valor | undefined): Ger<Sinal | 'parar'> {
    if (s.define) {
      if (objs[0] && s.chave) this.novaCelula(objs[0], k);
      if (s.valor && objs[1]) this.novaCelula(objs[1], copiar(v ?? null));
    } else {
      if (s.chave && !(s.chave.k === 'id' && s.chave.nome === '_')) yield* this.atribuirA(s.chave, k);
      if (s.valor && !(s.valor.k === 'id' && s.valor.nome === '_')) yield* this.atribuirA(s.valor, v ?? null);
    }
    yield* this.passo(s.p.lin);
    const sinal = yield* this.lista_(s.corpo.corpo);
    if (sinal) {
      if (sinal.k === 'break' && (!sinal.rotulo || sinal.rotulo === rotulo)) return 'parar';
      if (sinal.k === 'continue' && (!sinal.rotulo || sinal.rotulo === rotulo)) return undefined;
      return sinal;
    }
    return undefined;
  }

  private *escolha(s: Instr & { k: 'switch' }, rotulo?: string): Ger<Sinal> {
    if (s.init) yield* this.instr(s.init);
    const tag = s.tag ? yield* this.avG(s.tag) : true;
    let entrou = -1;
    for (let i = 0; i < s.casos.length && entrou < 0; i++) {
      const c = s.casos[i];
      if (!c.exprs) continue;
      for (const e of c.exprs) {
        if (iguais(tag, yield* this.avG(e))) { entrou = i; break; }
      }
    }
    if (entrou < 0) entrou = s.casos.findIndex(c => c.exprs === null);
    if (entrou < 0) return undefined;
    for (let i = entrou; i < s.casos.length; i++) {
      const sinal = yield* this.lista_(s.casos[i].corpo);
      if (sinal?.k === 'fallthrough') continue;
      if (sinal?.k === 'break' && (!sinal.rotulo || sinal.rotulo === rotulo)) return undefined;
      return sinal;
    }
    return undefined;
  }

  private *escolhaDeTipo(s: Instr & { k: 'typeswitch' }, rotulo?: string): Ger<Sinal> {
    if (s.init) yield* this.instr(s.init);
    const x = (yield* this.avG(s.x)) as Caixa | null;
    const casa = (c: CasoSwitch): boolean => {
      if (!c.tipos) return false;
      return c.tipos.some((ts, i) => {
        void ts;
        const t = this.tiposDoCaso(c)[i];
        if (t === null) return x === null;
        if (x === null) return false;
        return ehInterface(t) ? !faltaParaImplementar(x.t, t) : identicos(x.t, t);
      });
    };
    let c = s.casos.find(casa);
    if (!c) c = s.casos.find(k => !k.tipos);
    if (!c) return undefined;
    const objs = this.anot.declaradas.get(c);
    if (objs?.[0]) {
      const t = this.anot.tiposDeCaso.get(c);
      const v = t && !ehInterface(t) && x ? copiar(x.v) : x;
      this.novaCelula(objs[0], v);
    }
    const sinal = yield* this.lista_(c.corpo);
    if (sinal?.k === 'break' && (!sinal.rotulo || sinal.rotulo === rotulo)) return undefined;
    return sinal;
  }

  private tiposDoCaso(c: CasoSwitch): (Tipo | null)[] {
    return this.anot.tiposDosCasos.get(c) ?? [];
  }

  private *selecionarCanal(s: Instr & { k: 'select' }, rotulo?: string): Ger<Sinal> {
    type Op = { i: number; envia: boolean; c: Canal | null; v?: Valor; el?: Tipo };
    const ops: Op[] = [];
    let padrao = -1;
    for (const [i, caso] of s.casos.entries()) {
      const com = caso.com;
      if (!com) { padrao = i; continue; }
      if (com.k === 'envia') {
        const c = (yield* this.avG(com.canal)) as Canal | null;
        ops.push({ i, envia: true, c, v: copiar(yield* this.avG(com.valor)) });
      } else {
        const rx = (com.k === 'expr' ? com.x : (com as { valores: Expr[] }).valores[0]) as Expr & { k: 'un' };
        const c = (yield* this.avG(rx.x)) as Canal | null;
        ops.push({ i, envia: false, c, el: this.tipoDe(rx) });
      }
    }
    // os casos prontos são sorteados, como no Go
    const ordem = [...ops];
    for (let i = ordem.length - 1; i > 0; i--) { const j = Math.floor(this.aleatorio() * (i + 1)); [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    let escolhido: Op | null = null;
    let recebido: { v: Valor; ok: boolean } | null = null;
    for (const o of ordem) {
      if (!o.c) continue;
      if (o.envia) {
        if (o.c.fechado) throw this.panicoRuntime('send on closed channel');
        const espera = o.c.recebedores.find(w => !(w.sel && (w.sel as Selecao).feita));
        if (espera || o.c.fila.length < o.c.cap) { yield* this.enviar(o.c, o.v!, s.p.lin); escolhido = o; break; }
      } else {
        const r = this.tentarReceber(o.c);
        if (r) { escolhido = o; recebido = r.ok ? r : { v: zero(o.el!), ok: false }; break; }
      }
    }
    if (!escolhido && padrao >= 0) return yield* this.corpoDoSelect(s.casos[padrao].corpo, rotulo);
    if (!escolhido) {
      if (!ops.length) { yield* this.esperar('select (no cases)'); return undefined; }
      const sel: Selecao = { feita: false, caso: -1 };
      for (const o of ops) {
        if (!o.c) continue;
        if (o.envia) o.c.remetentes.push({ g: this.atual, v: o.v!, sel });
        else o.c.recebedores.push({ g: this.atual, sel });
      }
      const res = (yield* this.esperar('select')) as Selecao;
      // quem acordou diz qual caso: procura pela fila em que a rotina não está mais
      for (const o of ops) {
        if (!o.c) continue;
        if (o.envia) {
          const ainda = o.c.remetentes.some(w => w.sel === sel);
          if (!ainda && !escolhido) escolhido = o;
          o.c.remetentes = o.c.remetentes.filter(w => w.sel !== sel);
        } else {
          const ainda = o.c.recebedores.some(w => w.sel === sel);
          if (!ainda && !escolhido) { escolhido = o; recebido = { v: res.ok === false ? zero(o.el!) : (res.valor ?? null), ok: res.ok !== false }; }
          o.c.recebedores = o.c.recebedores.filter(w => w.sel !== sel);
        }
      }
      if (!escolhido) return undefined;
    }
    const caso = s.casos[escolhido.i];
    const com = caso.com!;
    if (!escolhido.envia && recebido && (com.k === 'curta' || com.k === 'atrib')) {
      const vals = [recebido.v, recebido.ok];
      if (com.k === 'curta') {
        const objs = this.anot.declaradas.get(com) ?? [];
        objs.forEach((o, i) => { if (o) this.novaCelula(o, vals[i]); });
      } else {
        for (let i = 0; i < com.alvos.length; i++) yield* this.atribuirA(com.alvos[i], vals[i]);
      }
    }
    return yield* this.corpoDoSelect(caso.corpo, rotulo);
  }

  private *corpoDoSelect(corpo: Instr[], rotulo?: string): Ger<Sinal> {
    const sinal = yield* this.lista_(corpo);
    if (sinal?.k === 'break' && (!sinal.rotulo || sinal.rotulo === rotulo)) return undefined;
    return sinal;
  }

  // ---------- usados pelos nativos ----------

  lerEntrada(): string | null {
    if (this.posEntrada >= this.entrada.length) return null;
    const fim = this.entrada.indexOf('\n', this.posEntrada);
    const linha = fim < 0 ? this.entrada.slice(this.posEntrada) : this.entrada.slice(this.posEntrada, fim + 1);
    this.posEntrada += linha.length;
    return linha;
  }

  lerPalavra(): string | null {
    while (this.posEntrada < this.entrada.length && /\s/.test(this.entrada[this.posEntrada])) this.posEntrada++;
    if (this.posEntrada >= this.entrada.length) return null;
    let p = '';
    while (this.posEntrada < this.entrada.length && !/\s/.test(this.entrada[this.posEntrada])) p += this.entrada[this.posEntrada++];
    return p;
  }

  sair(codigo: number): never { throw new SaidaGo(codigo); }

  fatal(msg: string): never { throw new FatalGo(msg); }

  celulaDoValor(v: Valor): Celula { return { v }; }

  idDoObjeto(o: object): number { return idDe(o); }
}

class NaoEnderecavel extends Error {}

export type { Valor, Celula };
export { INT };
