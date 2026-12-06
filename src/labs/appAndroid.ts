import { compilarKotlin, problemaNoTerminal, ordenarProblemas, type Leitura } from './kotlinSimulado';
import {
  Executor, KObjeto, KLista, KFuncao, KDouble, KFloat, KChar, Lancado, SemFim, UNIT_V, NATIVOS, Futuro, Trabalho,
  type Valor, type Nativo, type Chamada, type ContextoDaCorrotina,
} from './kotlinExecucao';
import { respostaDaBrasilApi } from './brasilApiGuardada';
import type { Assinatura, InfoDeClasse } from './kotlinAnalisador';
import { BIBLIOTECAS_ANDROID, ICONES_DO_COMPOSE } from './bibliotecasAndroid';
import { linhaEColuna } from './kotlinLexico';
import { TAMANHO_DA_TELA, type NoDeTela, type Orientacao } from './appFlutter';

/**
 * O aplicativo Android rodando no emulador da plataforma.
 *
 * É o que o Android e o Compose fazem por baixo, na parte que a CC-MB003
 * ensina: o processo, a atividade e o ciclo de vida dela, a composição que
 * guarda o `remember`, o pacote salvo que guarda o `rememberSaveable`, o
 * `ViewModel` que atravessa a rotação, as permissões, a câmera e o sensor de
 * luz. Quatro decisões erram calado se invertidas:
 *
 * - **as três saídas da tela são diferentes**, e é o requisito 5 inteiro.
 *   Girar destrói a atividade e mantém o processo: o `remember` some, o
 *   `rememberSaveable` e o `ViewModel` ficam. O sistema encerrar o processo
 *   em segundo plano não chama método nenhum: o `ViewModel` some com o
 *   processo, e o `rememberSaveable` volta pelo pacote salvo. Fechar o app
 *   descarta tudo, menos o disco;
 * - **o `remember` mora no lugar da chamada.** A chave é a posição na
 *   composição — o ponto do código mais quantas vezes ele já apareceu ali —,
 *   e não o nome da variável. É isso que faz o estado de um item da lista
 *   ficar com o item, e sumir quando o `if` deixa de desenhá-lo;
 * - **recompõe quando um estado muda, e só então.** Mudar uma variável comum
 *   no `onClick` não redesenha nada: a tela continua com o número velho até
 *   outro estado mudar. É a armadilha do contador sem `mutableStateOf`;
 * - **a permissão segue o Android de verdade**: sem a linha no manifesto o
 *   pedido volta negado sem caixa nenhuma; a segunda recusa vira
 *   permanente; e abrir a câmera com a permissão declarada e não concedida
 *   derruba o aplicativo com `SecurityException` — a armadilha que pega quem
 *   pede a permissão no manifesto e esquece de pedir na hora de usar.
 *
 * O desenho é o de `TelaDoFlutter.tsx`: o Compose e o Flutter usam o mesmo
 * Material 3, e daqui sai a mesma árvore de nós.
 */

export type ProjetoAndroid = Record<string, string>;
export const MANIFESTO = 'app/src/main/AndroidManifest.xml';
export const GRADLE = 'app/build.gradle.kts';

export interface LinhaDoLogcat { nivel: 'V' | 'D' | 'I' | 'W' | 'E'; tag: string; texto: string }

export type EventoDoCiclo = 'onCreate' | 'onStart' | 'onResume' | 'onPause' | 'onStop' | 'onDestroy' | 'onRestart';

export type EstadoDaPermissao = 'nunca' | 'concedida' | 'umaVez' | 'negada' | 'negadaSempre';

export interface Manifesto {
  rotulo: string;
  atividade: string | null;
  permissoes: string[];
  erro: string | null;
}

export interface Gradle { namespace: string; applicationId: string; minSdk: number; targetSdk: number }

/** O manifesto, lido como o `aapt` o leria — o pedaço que a vereda escreve. */
export function lerManifesto(xml: string): Manifesto {
  const r: Manifesto = { rotulo: 'App', atividade: null, permissoes: [], erro: null };
  const abertos = (xml.match(/<(?![/?!])/g) ?? []).length;
  const fechados = (xml.match(/\/>|<\//g) ?? []).length;
  if (!/<manifest[\s>]/.test(xml) || !/<\/manifest>/.test(xml) || abertos !== fechados) {
    r.erro = 'AndroidManifest.xml: o arquivo XML está malformado (uma tag sem fechar, ou fechada a mais).';
    return r;
  }
  for (const m of xml.matchAll(/<uses-permission\s+android:name="([^"]+)"\s*\/>/g)) r.permissoes.push(m[1]);
  const rot = /<application[^>]*android:label="([^"]*)"/.exec(xml);
  if (rot) r.rotulo = rot[1];
  for (const m of xml.matchAll(/<activity\b([^>]*)>([\s\S]*?)<\/activity>/g)) {
    if (/android\.intent\.action\.MAIN/.test(m[2]) && /android\.intent\.category\.LAUNCHER/.test(m[2])) {
      const n = /android:name="([^"]+)"/.exec(m[1]);
      if (n) r.atividade = n[1];
    }
  }
  return r;
}

export function lerGradle(texto: string): Gradle {
  const s = (chave: string, padrao: string) => new RegExp(`${chave}\\s*=\\s*"([^"]+)"`).exec(texto)?.[1] ?? padrao;
  const n = (chave: string, padrao: number) => Number(new RegExp(`${chave}\\s*=\\s*(\\d+)`).exec(texto)?.[1] ?? padrao);
  const namespace = s('namespace', 'br.clube.app');
  return { namespace, applicationId: s('applicationId', namespace), minSdk: n('minSdk', 24), targetSdk: n('targetSdk', 34) };
}

/** As frases da caixa de permissão, como o Android 14 as escreve. */
export const FRASE_DA_PERMISSAO: Record<string, string> = {
  'android.permission.CAMERA': 'tire fotos e grave vídeos',
  'android.permission.RECORD_AUDIO': 'grave áudio',
  'android.permission.ACCESS_FINE_LOCATION': 'acesse a localização precisa deste dispositivo',
  'android.permission.ACCESS_COARSE_LOCATION': 'acesse a localização aproximada deste dispositivo',
  'android.permission.POST_NOTIFICATIONS': 'envie notificações',
  'android.permission.READ_CONTACTS': 'acesse seus contatos',
};

export interface Compilado {
  ok: boolean;
  erro: string | null;
  leitura: Leitura | null;
  manifesto: Manifesto;
  gradle: Gradle;
}

const compilados = new Map<string, Compilado>();

/** O `./gradlew assembleDebug`: compila o Kotlin e confere o manifesto. */
export function compilarAndroid(projeto: ProjetoAndroid): Compilado {
  const chave = JSON.stringify(projeto);
  const ja = compilados.get(chave);
  if (ja) return ja;
  const r = compilarSemGuardar(projeto);
  compilados.set(chave, r);
  if (compilados.size > 24) compilados.delete(compilados.keys().next().value!);
  return r;
}

function compilarSemGuardar(projeto: ProjetoAndroid): Compilado {
  const manifesto = lerManifesto(projeto[MANIFESTO] ?? '');
  const gradle = lerGradle(projeto[GRADLE] ?? '');
  if (manifesto.erro) return { ok: false, erro: manifesto.erro, leitura: null, manifesto, gradle };
  const kt: Record<string, string> = {};
  for (const [k, v] of Object.entries(projeto)) if (k.endsWith('.kt')) kt[k] = v;
  const leitura = compilarKotlin(kt, BIBLIOTECAS_ANDROID);
  if (leitura.problemas.length || !leitura.analise) {
    /* O Gradle escreve `e: file:///.../MainActivity.kt:12:5 mensagem`; o caminho curto basta. */
    const erro = ordenarProblemas(leitura.problemas).map(p => `e: ${problemaNoTerminal(p, kt).replace(': error: ', ' ')}`).join('\n');
    return { ok: false, erro, leitura, manifesto, gradle };
  }
  return { ok: true, erro: null, leitura, manifesto, gradle };
}

/* ── O que a composição guarda ─────────────────────────────────────────── */

interface Slot { valor: Valor; salvavel: boolean; usado: boolean }
interface Efeito { chave: Valor; aoDescartar: Valor | null; usado: boolean; trabalho?: Trabalho }
interface Grupo { chave: string; contagem: Map<string, number>; filhos: NoDeTela[] }
type ModOp =
  | { k: 'padding'; m: [number, number, number, number] }
  | { k: 'largura'; v: number | 'cheio' }
  | { k: 'altura'; v: number | 'cheio' }
  | { k: 'peso'; v: number }
  | { k: 'fundo'; cor: string }
  | { k: 'clicavel'; f: Valor };

/** O pacote salvo: só o que cabe num `Bundle` atravessa a morte do processo. */
type ValorSalvo = number | string | boolean | null | { d: number } | { f: number } | { c: string } | { l: string } | ValorSalvo[];
interface PacoteSalvo { estados: Map<string, { estado: boolean; valor: ValorSalvo }> }

/** As fotos que a câmera do emulador tira: a cena fixa que o emulador do Android Studio mostra. */
export const FOTO_DO_EMULADOR = 'cena-do-emulador';

export interface OpcoesDoAndroid {
  orientacao?: Orientacao;
  disco?: Map<string, Map<string, ValorSalvo>>;
  permissoes?: Map<string, EstadoDaPermissao>;
  luz?: number;
  /** O emulador: o celular, ou o tablet de dez polegadas. */
  aparelho?: 'android' | 'tablet';
  rede?: boolean;
}

/** Uma notificação que o app postou, como ela aparece na gaveta. */
export interface NotificacaoDoAndroid { id: number; titulo: string; texto: string; canal: string; visivel: boolean }

type DialogoDoSistema =
  | { k: 'permissao'; permissao: string; lancador: KObjeto }
  | { k: 'camera'; lancador: KObjeto }
  | { k: 'parou'; texto: string };

interface Lancador { contrato: 'permissao' | 'foto'; aoResultado: Valor }

export class AppAndroid {
  logcat: LinhaDoLogcat[] = [];
  /** O ciclo de vida, na ordem, com a instância de atividade em que aconteceu. */
  ciclo: { evento: EventoDoCiclo; instancia: number }[] = [];
  erroDeCompilacao: string | null = null;
  estado: 'fechado' | 'aberto' | 'segundoPlano' | 'processoMorto' | 'travou' = 'fechado';
  orientacao: Orientacao;
  disco: Map<string, Map<string, ValorSalvo>>;
  permissoes: Map<string, EstadoDaPermissao>;
  dialogo: DialogoDoSistema | null = null;
  luz: number;
  /** Quantas leituras do sensor chegaram a um ouvinte de uma atividade que já foi destruída. */
  leiturasPerdidas = 0;
  fotosTiradas = 0;
  aparelho: 'android' | 'tablet';
  /** Os canais que o app criou: sem canal, a notificação não aparece. Ficam até desinstalar. */
  canais = new Set<string>();
  /** A gaveta de notificações: a faixa aparece por cima de qualquer coisa, inclusive do próprio app. */
  notificacoes: NotificacaoDoAndroid[] = [];
  private comRede: boolean;
  /** O relógio do emulador, que anda com o app aberto ou fechado. */
  private base = 0;
  /** Os escopos de corrotina da tela (`rememberCoroutineScope`): morrem com a atividade. */
  private escoposDaTela: Trabalho[] = [];
  private escoposDosVms = new WeakMap<KObjeto, KObjeto>();

  private c: Compilado;
  private ex: Executor | null = null;
  private atividade: KObjeto | null = null;
  private instancias = 0;
  private atividadesVivas = new Set<KObjeto>();
  private conteudo: Valor | null = null;
  private slots = new Map<string, Slot>();
  private efeitos = new Map<string, Efeito>();
  private efeitosPendentes: (() => void)[] = [];
  private pilha: Grupo[] = [];
  private callbacks = new Map<string, Record<string, Valor>>();
  private lancadores = new WeakMap<KObjeto, Lancador>();
  private vms = new Map<string, KObjeto>();
  private ouvintes: { ouvinte: KObjeto; sensor: KObjeto; atividade: KObjeto | null }[] = [];
  private pacote: PacoteSalvo | null = null;
  private sujo = false;
  private compondo = false;
  private tela: NoDeTela | null = null;
  private dialogosDoApp: NoDeTela[] = [];
  /** Os `BackHandler` da última composição, na ordem em que apareceram: o último ligado é quem responde. */
  private voltasDoApp: { ligado: boolean; f: Valor }[] = [];
  private superChamado = false;
  private finalizando = false;
  private resultadosPendentes: (() => void)[] = [];
  /** As listas de `mutableStateListOf`: mudam a tela quando mudam, e não cabem no `Bundle`. */
  private listasDeEstado = new WeakSet<object>();

  constructor(public projeto: ProjetoAndroid, opcoes: OpcoesDoAndroid = {}) {
    this.orientacao = opcoes.orientacao ?? 'retrato';
    this.disco = opcoes.disco ?? new Map();
    this.permissoes = opcoes.permissoes ?? new Map();
    this.luz = opcoes.luz ?? 320;
    this.aparelho = opcoes.aparelho ?? 'android';
    this.comRede = opcoes.rede ?? true;
    this.c = compilarAndroid(projeto);
    this.erroDeCompilacao = this.c.erro;
  }

  get manifesto() { return this.c.manifesto; }
  get gradle() { return this.c.gradle; }
  get instancia() { return this.instancias; }
  get ouvintesRegistrados() { return this.ouvintes.length; }

  /* ── Abrir, fechar, girar ───────────────────────────────────────────── */

  /** Tocar no ícone: abre, ou traz de volta o que estava em segundo plano. */
  abrir(): void {
    if (!this.c.ok) return;
    if (this.estado === 'aberto') return;
    if (this.estado === 'segundoPlano') {
      this.estado = 'aberto';
      this.transicao(['onRestart', 'onStart', 'onResume']);
      this.recompor();
      return;
    }
    const pacote = this.estado === 'processoMorto' ? this.pacote : null;
    if (this.estado !== 'processoMorto' || !this.ex) this.iniciarProcesso();
    this.sistema('I', 'ActivityTaskManager', `START u0 {act=android.intent.action.MAIN cat=[android.intent.category.LAUNCHER] cmp=${this.c.gradle.applicationId}/${this.c.manifesto.atividade ?? '?'}}`);
    this.criarAtividade(pacote);
  }

  /** O botão de início: o aplicativo vai para o segundo plano, inteiro. */
  inicio(): void {
    if (this.estado !== 'aberto') return;
    this.dialogo = null;
    this.transicao(['onPause', 'onStop']);
    if (this.estado !== 'aberto') return;
    this.salvarPacote();
    this.estado = 'segundoPlano';
  }

  /** O sistema encerra o processo em segundo plano, sem chamar método nenhum. */
  encerrarProcesso(): void {
    if (this.estado !== 'segundoPlano') return;
    this.sistema('I', 'ActivityManager', `Killing ${4242}:${this.c.gradle.applicationId}/u0a190 (adj 905): empty for 1800s`);
    this.ex = null;
    this.atividade = null;
    this.vms.clear();
    this.ouvintes = [];
    this.slots.clear();
    this.efeitos.clear();
    this.revogarUmaVez();
    this.estado = 'processoMorto';
  }

  /** Arrastar o app para fora da lista de recentes: termina a atividade e o processo. */
  fecharApp(): void {
    if (this.estado === 'aberto' || this.estado === 'segundoPlano') {
      if (this.estado === 'aberto') this.transicao(['onPause', 'onStop']);
      this.destruir(true);
    }
    this.ex = null;
    this.atividade = null;
    this.ouvintes = [];
    this.pacote = null;
    this.dialogo = null;
    this.revogarUmaVez();
    this.estado = 'fechado';
  }

  /** O botão voltar do sistema: fecha a caixa aberta, ou termina a atividade. */
  voltar(): void {
    if (this.estado !== 'aberto') return;
    if (this.dialogo?.k === 'permissao') { this.responderPermissao('negar'); return; }
    if (this.dialogo?.k === 'camera') { this.cancelarCamera(); return; }
    const d = this.dialogosDoApp[0];
    if (d) {
      const f = this.callbacks.get(d.id)?.aoFechar;
      if (f) { this.protegido(() => this.ex!.invocar(f, [])); this.depoisDoEvento(); }
      return;
    }
    /* Um BackHandler ligado responde antes da atividade: é assim que um app de uma atividade só volta de tela. */
    const volta = [...this.voltasDoApp].reverse().find(v => v.ligado);
    if (volta) {
      this.protegido(() => this.ex!.invocar(volta.f, []));
      this.depoisDoEvento();
      return;
    }
    this.transicao(['onPause', 'onStop']);
    if (this.estado !== 'aberto') return;
    this.destruir(true);
    this.pacote = null;
    this.estado = 'fechado';
  }

  /** Girar o aparelho: a atividade é destruída e criada de novo, no mesmo processo. */
  girar(): void {
    this.orientacao = this.orientacao === 'retrato' ? 'paisagem' : 'retrato';
    if (this.estado !== 'aberto') return;
    this.transicao(['onPause', 'onStop']);
    if (this.estado !== 'aberto') return;
    this.salvarPacote();
    if (this.estado !== 'aberto') return;
    this.destruir(false);
    this.criarAtividade(this.pacote);
  }

  /* ── O processo e a atividade ────────────────────────────────────────── */

  private iniciarProcesso() {
    const nativos: Record<string, Nativo> = { ...this.nativos(this) };
    this.ex = new Executor(this.c.leitura!.analise!, this.c.leitura!.arquivos, {
      nativos, passos: 400_000,
      aoChamarComposable: (a, ini, fazer) => this.grupo(`${a.nome}@${ini}`, fazer),
    });
    this.vms.clear();
    this.slots.clear();
    this.efeitos.clear();
    this.ouvintes = [];
    this.sistema('I', 'Zygote', `Process: ${this.c.gradle.applicationId}, PID: 4242`);
  }

  private classeDaAtividade(): InfoDeClasse | null {
    const nome = this.c.manifesto.atividade;
    if (!nome) return null;
    const q = nome.startsWith('.') ? `${this.c.gradle.namespace}${nome}` : nome;
    return this.c.leitura!.analise!.classes.get(q) ?? null;
  }

  private criarAtividade(pacote: PacoteSalvo | null) {
    const ex = this.ex!;
    const classe = this.classeDaAtividade();
    if (!classe) {
      const nome = this.c.manifesto.atividade;
      this.travar(nome
        ? `java.lang.RuntimeException: Unable to instantiate activity ComponentInfo{${this.c.gradle.applicationId}/${nome}}: java.lang.ClassNotFoundException: Didn't find class "${nome.startsWith('.') ? this.c.gradle.namespace + nome : nome}"`
        : 'Nenhuma atividade do manifesto tem a ação MAIN e a categoria LAUNCHER: o Android não sabe qual tela abrir.');
      return;
    }
    this.pacote = pacote;
    this.slots.clear();
    this.efeitos.clear();
    this.conteudo = null;
    this.tela = null;
    this.dialogosDoApp = [];
    this.finalizando = false;
    this.instancias++;
    const a = this.protegido(() => ex.construir(classe, classe.construtores[0], []));
    if (!(a instanceof KObjeto)) return;
    this.atividade = a;
    this.atividadesVivas.add(a);
    this.estado = 'aberto';
    const bundle = pacote ? new KObjeto(ex.classe('android.os.Bundle')) : null;
    this.cicloDe('onCreate', [bundle]);
    if (this.estado !== 'aberto') return;
    this.transicao(['onStart', 'onResume']);
    if (this.estado !== 'aberto') return;
    this.sistema('I', 'ActivityTaskManager', `Displayed ${this.c.gradle.applicationId}/${this.c.manifesto.atividade}: +412ms`);
    this.recompor();
  }

  private transicao(eventos: EventoDoCiclo[]) {
    for (const e of eventos) {
      if (this.estado !== 'aberto' && this.estado !== 'segundoPlano') return;
      this.cicloDe(e, []);
    }
    this.depoisDoEvento();
  }

  /**
   * Chama um método do ciclo de vida na atividade, e cobra o `super`: o
   * Android derruba a atividade que sobrescreve `onCreate` sem chamar o da
   * mãe, com `SuperNotCalledException`.
   */
  private cicloDe(evento: EventoDoCiclo, args: Valor[]) {
    const a = this.atividade;
    if (!a) return;
    this.ciclo.push({ evento, instancia: this.instancias });
    const m = this.ex!.metodoVirtual(a, evento, args.length);
    if (!m) return;
    this.superChamado = false;
    const ok = this.protegido(() => this.ex!.chamarDecl(m, a, args, 0, a.receptoresDeFora));
    if (ok === undefined) return;
    if (!m.nativo && !this.superChamado) {
      this.travar(`android.util.SuperNotCalledException: Activity {${this.c.gradle.applicationId}/${a.classe.qualificado}} did not call through to super.${evento}()`);
    }
  }

  private destruir(terminando: boolean) {
    this.finalizando = terminando;
    this.cicloDe('onDestroy', []);
    for (const [, ef] of this.efeitos) this.descartarEfeito(ef);
    this.efeitos.clear();
    this.slots.clear();
    for (const t of this.escoposDaTela) t.cancelar();
    this.escoposDaTela = [];
    if (this.atividade) this.atividadesVivas.delete(this.atividade);
    if (terminando) {
      for (const vm of this.vms.values()) {
        const m = this.ex?.metodoVirtual(vm, 'onCleared', 0);
        if (m && !m.nativo) this.protegido(() => this.ex!.chamarDecl(m, vm, [], 0));
        ((this.escoposDosVms.get(vm)?.interno) as Trabalho | undefined)?.cancelar();
      }
      this.vms.clear();
    }
    this.atividade = null;
    this.conteudo = null;
    this.tela = null;
  }

  /* ── O pacote salvo ─────────────────────────────────────────────────── */

  private salvarPacote() {
    const estados = new Map<string, { estado: boolean; valor: ValorSalvo }>();
    for (const [k, s] of this.slots) {
      if (!s.salvavel) continue;
      const v = s.valor;
      const ehEstado = v instanceof KObjeto && v.interno !== undefined && (v.interno as { estado?: boolean }).estado === true;
      const bruto = ehEstado ? (v.interno as { valor: Valor }).valor : v;
      const salvo = this.paraOPacote(bruto);
      if (salvo === undefined) {
        this.travar(`java.lang.IllegalArgumentException: ${ehEstado ? 'MutableState containing ' : ''}${this.ex!.texto(bruto)} cannot be saved using the current SaveableStateRegistry. The default implementation only supports types which can be stored inside the Bundle. Please consider implementing a custom Saver for this class and pass it as a stateSaver parameter to rememberSaveable().`);
        return;
      }
      estados.set(k, { estado: ehEstado, valor: salvo });
    }
    this.pacote = { estados };
  }

  private paraOPacote(v: Valor): ValorSalvo | undefined {
    if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
    if (typeof v === 'bigint') return { l: v.toString() };
    if (v instanceof KDouble) return { d: v.v };
    if (v instanceof KFloat) return { f: v.v };
    if (v instanceof KChar) return { c: v.c };
    /* A `SnapshotStateList` não é `Serializable`: o Compose a recusa no pacote, e a lista que se quer
       salvar vai num `ViewModel` ou num `listSaver`. A lista comum do `listOf` cabe. */
    if (v instanceof KLista && this.listasDeEstado.has(v)) return undefined;
    if (v instanceof KLista) {
      const r: ValorSalvo[] = [];
      for (const x of v.itens) { const s = this.paraOPacote(x); if (s === undefined) return undefined; r.push(s); }
      return r;
    }
    return undefined;
  }

  private doPacote(v: ValorSalvo): Valor {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return new KLista(v.map(x => this.doPacote(x)), true);
    if ('d' in v) return new KDouble(v.d);
    if ('f' in v) return new KFloat(v.f);
    if ('c' in v) return new KChar(v.c);
    return BigInt(v.l);
  }

  /* ── A composição ───────────────────────────────────────────────────── */

  private get grupoAtual(): Grupo { return this.pilha[this.pilha.length - 1]; }

  /** A chave de um lugar na composição: o grupo de fora, o ponto do código e quantas vezes ele já apareceu ali. */
  private lugar(sitio: string): string {
    const g = this.grupoAtual;
    const n = g.contagem.get(sitio) ?? 0;
    g.contagem.set(sitio, n + 1);
    return `${g.chave}/${sitio}#${n}`;
  }

  private grupo<T>(sitio: string, fazer: () => T, chaveFixa?: string): T {
    if (!this.compondo) return fazer();
    const chave = chaveFixa ?? this.lugar(sitio);
    this.pilha.push({ chave, contagem: new Map(), filhos: this.grupoAtual.filhos });
    try {
      return fazer();
    } finally {
      this.pilha.pop();
    }
  }

  /** Desenha o que `fazer` compõe, recolhendo os nós num grupo próprio. */
  private coletar(sitio: string, fazer: () => void): { chave: string; nos: NoDeTela[] } {
    const chave = this.lugar(sitio);
    const g: Grupo = { chave, contagem: new Map(), filhos: [] };
    this.pilha.push(g);
    try {
      fazer();
    } finally {
      this.pilha.pop();
    }
    return { chave, nos: g.filhos };
  }

  private emitir(no: NoDeTela) { this.grupoAtual.filhos.push(no); }

  private recompor() {
    if (this.estado !== 'aberto' || !this.ex) return;
    for (let volta = 0; volta < 8; volta++) {
      this.sujo = false;
      this.compor();
      const pendentes = this.efeitosPendentes;
      this.efeitosPendentes = [];
      for (const f of pendentes) f();
      if (!this.sujo || this.estado !== 'aberto') break;
    }
  }

  private compor() {
    if (!this.conteudo) { this.tela = null; return; }
    for (const s of this.slots.values()) s.usado = false;
    for (const e of this.efeitos.values()) e.usado = false;
    this.callbacks.clear();
    this.dialogosDoApp = [];
    this.voltasDoApp = [];
    const raiz: Grupo = { chave: 'raiz', contagem: new Map(), filhos: [] };
    this.pilha = [raiz];
    this.compondo = true;
    const ok = this.protegido(() => this.ex!.invocar(this.conteudo!, []));
    this.compondo = false;
    if (ok === undefined) return;
    for (const [k, s] of this.slots) if (!s.usado) this.slots.delete(k);
    for (const [k, e] of this.efeitos) if (!e.usado) { this.descartarEfeito(e); this.efeitos.delete(k); }
    this.tela = raiz.filhos.length === 1 ? raiz.filhos[0] : { id: 'raiz', tipo: 'Column', props: { ocupaTudo: true }, filhos: { children: raiz.filhos } };
  }

  private descartarEfeito(e: Efeito) {
    e.trabalho?.cancelar();
    if (e.aoDescartar) {
      const f = e.aoDescartar;
      e.aoDescartar = null;
      this.protegido(() => this.ex!.invocar(f, []));
    }
  }

  /** Depois de qualquer evento: entrega o que ficou esperando e recompõe se um estado mudou. */
  private depoisDoEvento() {
    for (let volta = 0; volta < 8; volta++) {
      for (let i = 0; i < 4 && this.resultadosPendentes.length; i++) {
        const r = this.resultadosPendentes;
        this.resultadosPendentes = [];
        for (const f of r) f();
      }
      if (this.sujo) this.recompor();
      /* O que as corrotinas deixaram pronto para agora roda antes de a tela assentar. */
      const ex = this.ex;
      if (!ex || ex.proximoTemporizador !== 0) break;
      this.protegido(() => ex.rodarLaco(ex.relogio));
    }
  }

  /* ── O tempo, a rede e as notificações ──────────────────────────────── */

  /** A hora do emulador, em milissegundos desde que ele ligou. */
  get agora(): number { return this.base + (this.ex?.relogio ?? 0); }

  /** Quanto falta para o app ter o que fazer: o laboratório dorme até lá. `null` é nada marcado. */
  get proximoEvento(): number | null {
    if (!this.ex || this.estado === 'processoMorto' || this.estado === 'travou' || this.estado === 'fechado') return null;
    return this.ex.proximoTemporizador;
  }

  /** Deixa o tempo do emulador passar: o `delay` acorda, a resposta da rede chega. */
  passarTempo(ms: number): void {
    const ex = this.ex;
    if (!ex || this.proximoEvento === null) { this.base += ms; return; }
    const alvo = ex.relogio + ms;
    this.protegido(() => ex.rodarLaco(alvo));
    this.depoisDoEvento();
  }

  /** O modo avião do emulador. */
  get rede(): boolean { return this.comRede; }
  set rede(v: boolean) { this.comRede = v; }

  /** As faixas que estão aparecendo agora no alto da tela. */
  get faixas(): NotificacaoDoAndroid[] { return this.notificacoes.filter(n => n.visivel); }

  /** Tocar na faixa: ela some, e o app vem para a frente. */
  tocarNotificacao(): void {
    for (const n of this.notificacoes) n.visivel = false;
    if (this.estado !== 'aberto') this.abrir();
  }

  /** Desinstalar: o disco, as permissões e os canais vão embora com o app. */
  desinstalar(): void {
    this.fecharApp();
    this.disco.clear();
    this.permissoes.clear();
    this.canais.clear();
    this.notificacoes = [];
  }

  /** A largura da tela em dp, como `LocalConfiguration` a dá: girar troca largura por altura. */
  get larguraEmDp(): number {
    const t = TAMANHO_DA_TELA[this.aparelho];
    return this.orientacao === 'retrato' ? t.largura : t.altura;
  }
  get alturaEmDp(): number {
    const t = TAMANHO_DA_TELA[this.aparelho];
    return this.orientacao === 'retrato' ? t.altura : t.largura;
  }

  /** Começa uma corrotina do app: o erro que ninguém pegar derruba o processo, como no Android. */
  private lancarCorrotina(bloco: Valor, escopo: KObjeto, contexto: ContextoDaCorrotina): KObjeto | null {
    const ex = this.ex;
    if (!ex) return null;
    const f = ex.naCorrotina(contexto, () => ex.invocar(bloco, [escopo]));
    if (f instanceof Futuro) {
      ex.quandoTerminar(f, () => {
        if (f.estado === 'erro' && this.ex === ex && !contexto.trabalho?.cancelado) this.travarPor(f.erro!);
      });
    }
    const job = new KObjeto(ex.classe('kotlinx.coroutines.Job'));
    job.interno = contexto.trabalho;
    return job;
  }

  /* ── Erros ──────────────────────────────────────────────────────────── */

  /** Roda código do app; a exceção não tratada derruba o processo, como no Android. */
  private protegido<T>(fazer: () => T): T | undefined {
    try {
      return fazer();
    } catch (e) {
      if (e instanceof Lancado) {
        this.travarPor(e);
        return undefined;
      }
      if (e instanceof SemFim) {
        this.sistema('E', 'ActivityManager', `ANR in ${this.c.gradle.applicationId}: Input dispatching timed out`);
        this.travar(null, `${this.c.manifesto.rotulo} não está respondendo`);
        return undefined;
      }
      if (e instanceof RangeError) {
        this.travar('java.lang.StackOverflowError');
        return undefined;
      }
      throw e;
    }
  }

  /** A exceção que ninguém pegou: o Logcat diz a classe, a mensagem e a linha. */
  private travarPor(e: Lancado) {
    const arq = e.arquivo;
    const fonte = this.projeto[arq] ?? '';
    const { linha } = linhaEColuna(fonte, e.ini);
    const base = arq.split('/').pop() ?? arq;
    /* A JVM põe as funções de cima numa classe com o nome do arquivo e `Kt` no fim. */
    const pacote = /^package\s+([\w.]+)/m.exec(fonte)?.[1] ?? this.c.gradle.namespace;
    this.travar(`${this.ex!.textoDaExcecao(e.valor)}\n\tat ${pacote}.${base.replace(/\.kt$/, '')}Kt(${base}:${linha})`);
  }

  /** O app parou: o processo morre, e a caixa do sistema aparece. */
  private travar(excecao: string | null, titulo = `${this.c.manifesto.rotulo} parou`) {
    if (excecao) {
      this.sistema('E', 'AndroidRuntime', 'FATAL EXCEPTION: main');
      this.sistema('E', 'AndroidRuntime', `Process: ${this.c.gradle.applicationId}, PID: 4242`);
      for (const l of excecao.split('\n')) this.sistema('E', 'AndroidRuntime', l);
    }
    this.estado = 'travou';
    this.dialogo = { k: 'parou', texto: titulo };
    this.ex = null;
    this.atividade = null;
    this.conteudo = null;
    this.tela = null;
    this.vms.clear();
    this.ouvintes = [];
    this.pacote = null;
    this.compondo = false;
  }

  /** Fechar a caixa de "parou": o app fica fechado, pronto para abrir de novo. */
  fecharAviso(): void {
    if (this.dialogo?.k === 'parou') this.dialogo = null;
    if (this.estado === 'travou') this.estado = 'fechado';
  }

  private sistema(nivel: LinhaDoLogcat['nivel'], tag: string, texto: string) {
    this.logcat.push({ nivel, tag, texto });
  }

  /* ── Permissões e câmera ────────────────────────────────────────────── */

  estadoDaPermissao(p: string): EstadoDaPermissao { return this.permissoes.get(p) ?? 'nunca'; }

  private concedida(p: string): boolean {
    const e = this.estadoDaPermissao(p);
    return e === 'concedida' || e === 'umaVez';
  }

  private revogarUmaVez() {
    for (const [p, e] of this.permissoes) if (e === 'umaVez') this.permissoes.set(p, 'nunca');
  }

  responderPermissao(resposta: 'durante' | 'umaVez' | 'negar'): void {
    const d = this.dialogo;
    if (d?.k !== 'permissao') return;
    this.dialogo = null;
    const antes = this.estadoDaPermissao(d.permissao);
    let ok = true;
    if (resposta === 'durante') this.permissoes.set(d.permissao, 'concedida');
    else if (resposta === 'umaVez') this.permissoes.set(d.permissao, 'umaVez');
    else {
      ok = false;
      this.permissoes.set(d.permissao, antes === 'negada' ? 'negadaSempre' : 'negada');
    }
    this.entregar(d.lancador, ok);
    this.depoisDoEvento();
  }

  /** A tela de configurações do app: concede ou revoga à mão. Revogar mata o processo, como no Android. */
  mudarPermissao(p: string, estado: EstadoDaPermissao): void {
    const tirou = this.concedida(p) && estado !== 'concedida' && estado !== 'umaVez';
    this.permissoes.set(p, estado);
    if (tirou && (this.estado === 'segundoPlano' || this.estado === 'aberto')) {
      if (this.estado === 'aberto') this.inicio();
      this.encerrarProcesso();
    }
  }

  tirarFoto(): void {
    const d = this.dialogo;
    if (d?.k !== 'camera') return;
    this.dialogo = null;
    this.fotosTiradas++;
    const b = new KObjeto(this.ex!.classe('android.graphics.Bitmap'));
    b.interno = { foto: FOTO_DO_EMULADOR, largura: 480, altura: 640 };
    this.entregar(d.lancador, b);
    this.depoisDoEvento();
  }

  cancelarCamera(): void {
    const d = this.dialogo;
    if (d?.k !== 'camera') return;
    this.dialogo = null;
    this.entregar(d.lancador, null);
    this.depoisDoEvento();
  }

  private entregar(lancador: KObjeto, resultado: Valor) {
    const l = this.lancadores.get(lancador);
    if (!l || !this.ex || this.estado !== 'aberto') return;
    this.protegido(() => this.ex!.invocar(l.aoResultado, [resultado]));
  }

  private lancar(lancador: KObjeto, entrada: Valor, ini: number) {
    const l = this.lancadores.get(lancador);
    if (!l) return;
    if (l.contrato === 'foto') {
      /* A armadilha do Android: com a câmera declarada no manifesto, abrir a
         câmera do sistema sem a permissão concedida é `SecurityException`. */
      if (this.c.manifesto.permissoes.includes('android.permission.CAMERA') && !this.concedida('android.permission.CAMERA')) {
        throw this.ex!.excecao('java.lang.SecurityException',
          `Permission Denial: starting Intent { act=android.media.action.IMAGE_CAPTURE cmp=com.android.camera2/com.android.camera.CaptureActivity } from ProcessRecord{4242:${this.c.gradle.applicationId}/u0a190} with revoked permission android.permission.CAMERA`, ini);
      }
      this.dialogo = { k: 'camera', lancador };
      return;
    }
    const p = typeof entrada === 'string' ? entrada : '';
    if (!this.c.manifesto.permissoes.includes(p)) {
      /* Sem a linha no manifesto, o Android nem pergunta. */
      this.resultadosPendentes.push(() => this.entregar(lancador, false));
      return;
    }
    const e = this.estadoDaPermissao(p);
    if (e === 'concedida' || e === 'umaVez') { this.resultadosPendentes.push(() => this.entregar(lancador, true)); return; }
    if (e === 'negadaSempre') { this.resultadosPendentes.push(() => this.entregar(lancador, false)); return; }
    this.dialogo = { k: 'permissao', permissao: p, lancador };
  }

  /* ── O sensor de luz ────────────────────────────────────────────────── */

  /** Mexer no sensor de luz do emulador (os controles estendidos do Android Studio). */
  mudarLuz(lux: number): void {
    this.luz = lux;
    if (!this.ex) return;
    for (const r of [...this.ouvintes]) {
      if (r.atividade && !this.atividadesVivas.has(r.atividade)) this.leiturasPerdidas++;
      /* Com o app em segundo plano, o Android 9 em diante não entrega leitura de sensor. */
      if (this.estado !== 'aberto') continue;
      const ev = new KObjeto(this.ex.classe('android.hardware.SensorEvent'));
      ev.interno = { valores: [lux], sensor: r.sensor };
      const m = this.ex.metodoVirtual(r.ouvinte, 'onSensorChanged', 1);
      if (m) this.protegido(() => this.ex!.chamarDecl(m, r.ouvinte, [ev], 0, r.ouvinte.receptoresDeFora));
    }
    this.depoisDoEvento();
  }

  /* ── Toques ─────────────────────────────────────────────────────────── */

  tocar(id: string): void {
    if (this.tocarNoSistema(id)) return;
    const cb = this.callbacks.get(id);
    if (!cb || this.estado !== 'aberto' || this.dialogo) return;
    /* A caixa do app é modal: tocar fora dela é o onDismissRequest, e não o botão de trás. */
    const caixa = this.dialogosDoApp[0];
    if (caixa && !idsDe(caixa).has(id)) {
      const fechar = this.callbacks.get(caixa.id)?.aoFechar;
      if (fechar) { this.protegido(() => this.ex!.invocar(fechar, [])); this.depoisDoEvento(); }
      return;
    }
    if (!cb.aoTocar && !cb.aoMarcar) return;
    if (cb.aoTocar) this.protegido(() => this.ex!.invocar(cb.aoTocar!, []));
    else if (cb.aoMarcar) this.protegido(() => this.ex!.invocar(cb.aoMarcar!, [!(cb.marcado === true)]));
    this.depoisDoEvento();
  }

  digitar(id: string, texto: string): void {
    const cb = this.callbacks.get(id);
    if (!cb?.aoMudar || this.estado !== 'aberto' || this.dialogo) return;
    this.protegido(() => this.ex!.invocar(cb.aoMudar!, [texto]));
    this.depoisDoEvento();
  }

  /* ── O que a tela mostra ────────────────────────────────────────────── */

  arvore(): NoDeTela | null {
    if (this.estado !== 'aberto' && !(this.estado === 'travou' && this.dialogo)) return null;
    const dialogos: NoDeTela[] = [...this.dialogosDoApp];
    const d = this.dialogo;
    if (d?.k === 'permissao') {
      dialogos.push({
        id: 'sistema:permissao', tipo: 'AlertDialog', props: { empilhado: true }, filhos: {
          title: texto('sistema:permissao:t', `Permitir que o app ${this.c.manifesto.rotulo} ${FRASE_DA_PERMISSAO[d.permissao] ?? `use ${d.permissao}`}?`),
          content: null,
          /* A licença de notificar não tem "só desta vez": no Android 13 a caixa dela tem dois botões. */
          actions: d.permissao === 'android.permission.POST_NOTIFICATIONS' ? [
            botaoDeTexto('sistema:durante', 'Permitir'),
            botaoDeTexto('sistema:negar', 'Não permitir'),
          ] : [
            botaoDeTexto('sistema:durante', 'Durante o uso do app'),
            botaoDeTexto('sistema:umaVez', 'Apenas esta vez'),
            botaoDeTexto('sistema:negar', 'Não permitir'),
          ],
        },
      });
    }
    if (d?.k === 'parou') {
      dialogos.push({
        id: 'sistema:parou', tipo: 'AlertDialog', props: {}, filhos: {
          title: texto('sistema:parou:t', d.texto), content: null,
          actions: [botaoDeTexto('sistema:fecharAviso', 'Fechar app')],
        },
      });
    }
    return {
      id: 'app', tipo: 'MaterialApp', props: { faixaDeDepuracao: false, tema: { primaria: '#6750A4', suave: '#EADDFF', fundo: '#FEF7FF' } },
      filhos: {
        tela: d?.k === 'camera' ? { id: 'camera', tipo: 'Camera', props: {}, filhos: {} } : this.tela,
        dialogos,
        aviso: null,
      },
    };
  }

  /** Os toques das caixas do sistema chegam por aqui, com o id que a árvore deu a cada botão. */
  tocarNoSistema(id: string): boolean {
    switch (id) {
      case 'sistema:durante': this.responderPermissao('durante'); return true;
      case 'sistema:umaVez': this.responderPermissao('umaVez'); return true;
      case 'sistema:negar': this.responderPermissao('negar'); return true;
      case 'sistema:fecharAviso': this.fecharAviso(); return true;
      case 'camera:foto': this.tirarFoto(); return true;
      case 'camera:cancelar': this.cancelarCamera(); return true;
    }
    return false;
  }

  textos(): string[] {
    const r: string[] = [];
    const andar = (n: NoDeTela | null | undefined) => {
      if (!n) return;
      if (n.tipo === 'Text') r.push(String(n.props.texto));
      if (n.tipo === 'TextField' && typeof n.props.valor === 'string') r.push(n.props.valor);
      for (const f of Object.values(n.filhos)) {
        if (Array.isArray(f)) f.forEach(andar);
        else andar(f);
      }
    };
    andar(this.arvore());
    return r;
  }

  /** Os nós que se tocam, com o texto de dentro: é por eles que as tarefas acham o botão. */
  tocaveis(): { id: string; tipo: string; texto: string }[] {
    const r: { id: string; tipo: string; texto: string }[] = [];
    const textoDe = (n: NoDeTela | null | undefined): string => {
      if (!n) return '';
      if (n.tipo === 'Text') return String(n.props.texto);
      if (n.tipo === 'Icon') return String(n.props.descricao ?? n.props.icone ?? '');
      return Object.values(n.filhos).flatMap(f => (Array.isArray(f) ? f : [f])).map(textoDe).filter(Boolean).join(' ');
    };
    const andar = (n: NoDeTela | null | undefined) => {
      if (!n) return;
      const cb = this.callbacks.get(n.id);
      if (cb?.aoTocar || cb?.aoMarcar || n.id.startsWith('sistema:') || n.id.startsWith('camera:')) r.push({ id: n.id, tipo: n.tipo, texto: textoDe(n) });
      for (const f of Object.values(n.filhos)) {
        if (Array.isArray(f)) f.forEach(andar);
        else andar(f);
      }
    };
    /* Com uma caixa aberta, só o que está nela se alcança: a de cima é a do sistema, depois a do app. */
    const a = this.arvore();
    const dialogos = (a?.filhos.dialogos as NoDeTela[] | undefined) ?? [];
    if (this.dialogo?.k === 'camera') andar(a?.filhos.tela as NoDeTela);
    else if (dialogos.length) andar(dialogos[dialogos.length - 1]);
    else andar(a);
    if (this.dialogo?.k === 'camera') r.push({ id: 'camera:foto', tipo: 'Botao', texto: 'Tirar foto' }, { id: 'camera:cancelar', tipo: 'Botao', texto: 'Cancelar' });
    return r;
  }

  /** O nó tocável cujo texto contém `trecho`. */
  acharTocavel(trecho: string): string | null {
    const t = trecho.toLowerCase();
    return this.tocaveis().find(x => x.texto.toLowerCase().includes(t))?.id ?? null;
  }

  campos(): { id: string; rotulo: string; valor: string }[] {
    const r: { id: string; rotulo: string; valor: string }[] = [];
    const andar = (n: NoDeTela | null | undefined) => {
      if (!n) return;
      if (n.tipo === 'TextField') r.push({ id: n.id, rotulo: String(n.props.rotuloDoCampo ?? ''), valor: String(n.props.valor ?? '') });
      for (const f of Object.values(n.filhos)) {
        if (Array.isArray(f)) f.forEach(andar);
        else andar(f);
      }
    };
    andar(this.arvore());
    return r;
  }

  temImagem(): boolean {
    let achou = false;
    const andar = (n: NoDeTela | null | undefined) => {
      if (!n || achou) return;
      if (n.tipo === 'Imagem') achou = true;
      for (const f of Object.values(n.filhos)) (Array.isArray(f) ? f : [f]).forEach(andar);
    };
    andar(this.tela);
    return achou;
  }

  /* ── Os nativos do Android e do Compose ─────────────────────────────── */

  /* Recebe a si mesmo por parâmetro: as funções de dentro são de três tipos — setas, `function` e as do
     executor —, e só o nome explícito vale igual nas três. */
  private nativos(app: AppAndroid): Record<string, Nativo> {
    const ex = () => app.ex!;
    const n = (v: Valor | undefined): number => (typeof v === 'number' ? v : v instanceof KDouble || v instanceof KFloat ? v.v : typeof v === 'bigint' ? Number(v) : 0);
    const dp = (v: Valor | undefined): number => (v instanceof KObjeto ? n(v.campos.get('value') ?? null) : 0);
    const cor = (v: Valor | undefined): string | undefined => {
      if (!(v instanceof KObjeto)) return undefined;
      const x = v.campos.get('value');
      if (typeof x !== 'bigint') return undefined;
      const argb = Number(x & 0xFFFFFFFFn);
      const a = (argb >>> 24) & 255;
      const rgb = (argb & 0xFFFFFF).toString(16).padStart(6, '0');
      return a === 255 ? `#${rgb}` : `rgba(${(argb >> 16) & 255}, ${(argb >> 8) & 255}, ${argb & 255}, ${(a / 255).toFixed(2)})`;
    };
    const novoObjeto = (classe: string) => new KObjeto(ex().classe(classe));
    const comMod = (rec: Valor | undefined, op: ModOp): KObjeto => {
      const o = novoObjeto('androidx.compose.ui.CombinedModifier');
      const antes = rec instanceof KObjeto && Array.isArray(rec.interno) ? rec.interno as ModOp[] : [];
      o.interno = [...antes, op];
      return o;
    };
    const ops = (m: Valor | undefined): ModOp[] => (m instanceof KObjeto && Array.isArray(m.interno) ? m.interno as ModOp[] : []);
    const dpObj = (x: number) => { const o = novoObjeto('androidx.compose.ui.unit.Dp'); o.campos.set('value', new KFloat(x)); return o; };
    const spObj = (x: number) => { const o = novoObjeto('androidx.compose.ui.unit.TextUnit'); o.campos.set('value', new KFloat(x)); return o; };
    const textoDoAlinhamento = (v: Valor | undefined) => (v instanceof KObjeto ? String(v.campos.get('nome') ?? '') : '');
    const marcarSujo = () => { if (!app.compondo) app.sujo = true; };
    const despachante = (qual: string) => { const o = novoObjeto('kotlinx.coroutines.CoroutineDispatcher'); o.interno = qual; return o; };
    const despachoDe = (v: Valor | undefined) => (v instanceof KObjeto ? String(v.interno) : 'main');
    const jsonDe = (c: Chamada): unknown => (c.receptor as KObjeto).interno;
    const tipoJson = (v: unknown) => (v === null ? 'org.json.JSONObject$1' : typeof v === 'string' ? 'java.lang.String' : typeof v === 'number' ? (Number.isInteger(v) ? 'java.lang.Integer' : 'java.lang.Double') : typeof v === 'boolean' ? 'java.lang.Boolean' : Array.isArray(v) ? 'org.json.JSONArray' : 'org.json.JSONObject');
    const objetoJson = (classe: string, v: unknown) => { const o = novoObjeto(classe); o.interno = v; return o; };
    const lerJson = (c: Chamada, forma: 'lista' | 'objeto') => {
      const texto = String(c.args[0] ?? '');
      let v: unknown;
      try { v = JSON.parse(texto); } catch { throw ex().excecao('org.json.JSONException', `Value ${texto.slice(0, 40)} of type java.lang.String cannot be converted to ${forma === 'lista' ? 'JSONArray' : 'JSONObject'}`, c.ini); }
      if (forma === 'lista' ? !Array.isArray(v) : (!v || typeof v !== 'object' || Array.isArray(v))) {
        throw ex().excecao('org.json.JSONException', `Value ${texto.slice(0, 40)} of type ${tipoJson(v)} cannot be converted to ${forma === 'lista' ? 'JSONArray' : 'JSONObject'}`, c.ini);
      }
      (c.receptor as KObjeto).interno = v;
    };
    const campoJson = (c: Chamada): unknown => {
      const o = jsonDe(c) as Record<string, unknown>;
      const nome = String(c.args[0]);
      if (!Object.prototype.hasOwnProperty.call(o, nome)) throw ex().excecao('org.json.JSONException', `No value for ${nome}`, c.ini);
      return o[nome];
    };
    const construtor = (c: Chamada, campo: string, v: unknown): Valor => {
      const b = c.receptor as KObjeto;
      b.interno = { ...((b.interno as Record<string, unknown>) ?? {}), [campo]: v };
      return b;
    };

    /** Aplica os modificadores ao nó: o de fora na frente, como o Compose lê a corrente. */
    const vestir = (no: NoDeTela, m: Valor | undefined): NoDeTela => {
      let r = no;
      const lista = ops(m);
      for (let i = lista.length - 1; i >= 0; i--) {
        const op = lista[i];
        switch (op.k) {
          case 'padding': r = { id: `${no.id}~p${i}`, tipo: 'Padding', props: { margens: op.m }, filhos: { child: r } }; break;
          case 'largura': r = { id: `${no.id}~l${i}`, tipo: 'SizedBox', props: { largura: op.v === 'cheio' ? '100%' : op.v }, filhos: { child: r } }; break;
          case 'altura': r = { id: `${no.id}~a${i}`, tipo: 'SizedBox', props: { altura: op.v === 'cheio' ? '100%' : op.v }, filhos: { child: r } }; break;
          case 'peso': r = { id: `${no.id}~w${i}`, tipo: 'Expanded', props: { flex: op.v, aperta: true }, filhos: { child: r } }; break;
          case 'fundo': r = { id: `${no.id}~f${i}`, tipo: 'Container', props: { cor: op.cor }, filhos: { child: r } }; break;
          case 'clicavel': {
            const id = `${no.id}~c${i}`;
            app.callbacks.set(id, { aoTocar: op.f });
            r = { id, tipo: 'Tocavel', props: {}, filhos: { child: r } };
            break;
          }
        }
      }
      return r;
    };

    /** Compõe um conteúdo `@Composable` e devolve os nós que ele desenhou. */
    const compor = (sitio: string, f: Valor | undefined, receptor?: Valor, args: Valor[] = []) => {
      const { chave, nos } = app.coletar(sitio, () => {
        if (f instanceof KFuncao) ex().invocar(f, receptor !== undefined ? [receptor, ...args] : args);
      });
      return { chave, nos };
    };
    const umNo = (nos: NoDeTela[], id: string): NoDeTela | null =>
      nos.length === 0 ? null : nos.length === 1 ? nos[0] : { id, tipo: 'Row', props: { ocupaTudo: false, cruzado: 'center' }, filhos: { children: nos } };
    const escopo = (classe: string) => novoObjeto(classe);
    const textoDosNos = (nos: NoDeTela[]): string => {
      const r: string[] = [];
      const andar = (x: NoDeTela) => {
        if (x.tipo === 'Text') r.push(String(x.props.texto));
        for (const f of Object.values(x.filhos)) (Array.isArray(f) ? f : [f]).forEach(y => y && andar(y));
      };
      nos.forEach(andar);
      return r.join(' ');
    };
    const botao = (tipo: string) => (c: Chamada) => {
      const { chave, nos } = compor(`${tipo}@${c.ini}`, c.args[3], escopo('androidx.compose.foundation.layout.RowScope'));
      const no: NoDeTela = { id: chave, tipo, props: { desligado: c.args[2] === false }, filhos: { child: umNo(nos, `${chave}:c`) } };
      if (c.args[2] !== false) app.callbacks.set(chave, { aoTocar: c.args[0] ?? null });
      app.emitir(vestir(no, c.args[1]));
      return UNIT_V;
    };
    const campo = (contorno: boolean) => (c: Chamada) => {
      const chave = app.lugar(`campo@${c.ini}`);
      const rotulo = c.args[3] ? textoDosNos(compor(`rotulo@${c.ini}`, c.args[3]).nos) : null;
      const dica = c.args[4] ? textoDosNos(compor(`dica@${c.ini}`, c.args[4]).nos) : undefined;
      const ajuda = c.args[7] ? textoDosNos(compor(`ajuda@${c.ini}`, c.args[7]).nos) : undefined;
      app.callbacks.set(chave, { aoMudar: c.args[1] ?? null });
      app.emitir(vestir({
        id: chave, tipo: 'TextField',
        props: { valor: String(c.args[0] ?? ''), rotuloDoCampo: rotulo, dica, contorno, erro: c.args[6] === true ? (ajuda ?? true) : undefined, ajuda: c.args[6] === true ? undefined : ajuda },
        filhos: {},
      }, c.args[2]));
      return UNIT_V;
    };
    const estado = (valor: Valor) => {
      const o = novoObjeto('androidx.compose.runtime.MutableState');
      o.interno = { estado: true, valor };
      return o;
    };
    const lembrar = (c: Chamada, salvavel: boolean, chaveExtra?: Valor): Valor => {
      if (!app.compondo) return ex().invocar(c.args[c.args.length - 1] ?? null, []);
      const lugar = app.lugar(`${salvavel ? 'salvavel' : 'lembrar'}@${c.ini}`);
      const s = app.slots.get(lugar);
      if (s && (chaveExtra === undefined || ex().igual((s as Slot & { chave?: Valor }).chave ?? null, chaveExtra))) {
        s.usado = true;
        return s.valor;
      }
      let v: Valor;
      const doPacote = salvavel ? app.pacote?.estados.get(lugar) : undefined;
      if (doPacote) {
        const bruto = app.doPacote(doPacote.valor);
        v = doPacote.estado ? estado(bruto) : bruto;
        app.pacote!.estados.delete(lugar);
      } else v = ex().invocar(c.args[c.args.length - 1] ?? null, []);
      const novo: Slot & { chave?: Valor } = { valor: v, salvavel, usado: true, chave: chaveExtra };
      app.slots.set(lugar, novo);
      return v;
    };

    const listasObservadas = app.listasDeEstado;
    const mutantes = ['lista.add', 'lista.addEm', 'lista.remove', 'lista.removeAt', 'lista.set', 'lista.clear', 'lista.addAll', 'col.removeAll', 'col.removeLast', 'col.sort', 'col.sortBy'];
    const observados: Record<string, Nativo> = {};
    for (const nome of mutantes) {
      const original = NATIVOS[nome];
      observados[nome] = c => {
        const r = original(c);
        if (c.receptor && listasObservadas.has(c.receptor as object)) marcarSujo();
        return r;
      };
    }

    return {
      ...observados,
      'log.v': c => { app.logcat.push({ nivel: 'V', tag: String(c.args[0]), texto: String(c.args[1]) }); return 0; },
      'log.d': c => { app.logcat.push({ nivel: 'D', tag: String(c.args[0]), texto: String(c.args[1]) }); return 0; },
      'log.i': c => { app.logcat.push({ nivel: 'I', tag: String(c.args[0]), texto: String(c.args[1]) }); return 0; },
      'log.w': c => { app.logcat.push({ nivel: 'W', tag: String(c.args[0]), texto: String(c.args[1]) }); return 0; },
      'log.e': c => { app.logcat.push({ nivel: 'E', tag: String(c.args[0]), texto: String(c.args[1]) }); return 0; },
      'io.println': c => { app.logcat.push({ nivel: 'I', tag: 'System.out', texto: ex().texto(c.args[0] ?? null) }); return UNIT_V; },
      'io.println0': () => { app.logcat.push({ nivel: 'I', tag: 'System.out', texto: '' }); return UNIT_V; },
      'io.print': c => { app.logcat.push({ nivel: 'I', tag: 'System.out', texto: ex().texto(c.args[0] ?? null) }); return UNIT_V; },

      /* A atividade: os métodos da mãe marcam que o `super` foi chamado. */
      'atv.onCreate': () => { app.superChamado = true; return UNIT_V; },
      'atv.onStart': () => { app.superChamado = true; return UNIT_V; },
      'atv.onResume': () => { app.superChamado = true; return UNIT_V; },
      'atv.onPause': () => { app.superChamado = true; return UNIT_V; },
      'atv.onStop': () => { app.superChamado = true; return UNIT_V; },
      'atv.onDestroy': () => { app.superChamado = true; return UNIT_V; },
      'atv.onRestart': () => { app.superChamado = true; return UNIT_V; },
      'atv.finish': () => { app.resultadosPendentes.push(() => app.voltar()); return UNIT_V; },
      'atv.isFinishing': () => app.finalizando,
      'atv.setContent': c => {
        if (c.receptor !== app.atividade) return UNIT_V;
        app.conteudo = c.args[0] ?? null;
        app.sujo = true;
        return UNIT_V;
      },
      'ctx.getSystemService': c => {
        if (c.args[0] === 'sensor') { const o = novoObjeto('android.hardware.SensorManager'); o.interno = { atividade: c.receptor }; return o; }
        if (c.args[0] === 'notification') return novoObjeto('android.app.NotificationManager');
        return null;
      },
      'ctx.getSharedPreferences': c => { const o = novoObjeto('android.content.SharedPreferences'); o.interno = { nome: String(c.args[0]) }; return o; },
      'pref.getInt': c => { const v = app.disco.get(String((c.receptor as KObjeto).interno && ((c.receptor as KObjeto).interno as { nome: string }).nome))?.get(String(c.args[0])); return typeof v === 'number' ? v : c.args[1] ?? 0; },
      'pref.getString': c => { const v = app.disco.get(((c.receptor as KObjeto).interno as { nome: string }).nome)?.get(String(c.args[0])); return typeof v === 'string' ? v : c.args[1] ?? null; },
      'pref.getBoolean': c => { const v = app.disco.get(((c.receptor as KObjeto).interno as { nome: string }).nome)?.get(String(c.args[0])); return typeof v === 'boolean' ? v : c.args[1] ?? false; },
      'pref.contains': c => !!app.disco.get(((c.receptor as KObjeto).interno as { nome: string }).nome)?.has(String(c.args[0])),
      'pref.edit': c => { const o = novoObjeto('android.content.SharedPreferences.Editor'); o.interno = { nome: ((c.receptor as KObjeto).interno as { nome: string }).nome, mudancas: new Map<string, ValorSalvo | undefined>() }; return o; },
      'pref.putInt': c => { ((c.receptor as KObjeto).interno as { mudancas: Map<string, ValorSalvo | undefined> }).mudancas.set(String(c.args[0]), n(c.args[1])); return c.receptor!; },
      'pref.putString': c => { ((c.receptor as KObjeto).interno as { mudancas: Map<string, ValorSalvo | undefined> }).mudancas.set(String(c.args[0]), (c.args[1] as string | null) ?? null); return c.receptor!; },
      'pref.putBoolean': c => { ((c.receptor as KObjeto).interno as { mudancas: Map<string, ValorSalvo | undefined> }).mudancas.set(String(c.args[0]), c.args[1] === true); return c.receptor!; },
      'pref.remove': c => { ((c.receptor as KObjeto).interno as { mudancas: Map<string, ValorSalvo | undefined> }).mudancas.set(String(c.args[0]), undefined); return c.receptor!; },
      'pref.apply': c => { gravarPrefs(c); return UNIT_V; },
      'pref.commit': c => { gravarPrefs(c); return true; },

      /* Permissões e resultados. */
      'perm.check': c => (app.concedida(String(c.args[1])) ? 0 : -1),
      'perm.rationale': c => app.estadoDaPermissao(String(c.args[1])) === 'negada',
      'lancador.lembrar': c => {
        const contrato = c.args[0] as KObjeto;
        const tipo: Lancador['contrato'] = contrato?.classe.qualificado.endsWith('TakePicturePreview') ? 'foto' : 'permissao';
        const fixo = lembrar({ ...c, args: [new KFuncao(() => novoObjeto('androidx.activity.result.ManagedActivityResultLauncher'))] }, false) as KObjeto;
        app.lancadores.set(fixo, { contrato: tipo, aoResultado: c.args[1] ?? null });
        return fixo;
      },
      'lancador.launch': c => {
        if (app.compondo) throw ex().excecao('java.lang.IllegalStateException', 'Launcher has not been initialized', c.ini);
        app.lancar(c.receptor as KObjeto, c.args[0] ?? null, c.ini);
        return UNIT_V;
      },
      'bitmap.width': c => ((c.receptor as KObjeto).interno as { largura: number }).largura,
      'bitmap.height': c => ((c.receptor as KObjeto).interno as { altura: number }).altura,
      'bitmap.asImageBitmap': c => { const o = novoObjeto('androidx.compose.ui.graphics.ImageBitmap'); o.interno = (c.receptor as KObjeto).interno; return o; },

      /* Sensores. */
      'sm.getDefaultSensor': c => {
        const tipo = n(c.args[0]);
        if (tipo !== 5 && tipo !== 1) return null;
        const o = novoObjeto('android.hardware.Sensor');
        o.interno = { tipo, nome: tipo === 5 ? 'Goldfish Light sensor' : 'Goldfish 3-axis Accelerometer' };
        return o;
      },
      'sensor.name': c => ((c.receptor as KObjeto).interno as { nome: string }).nome,
      'sensor.type': c => ((c.receptor as KObjeto).interno as { tipo: number }).tipo,
      'sm.registerListener': c => {
        const ouvinte = c.args[0];
        const sensor = c.args[1];
        if (!(ouvinte instanceof KObjeto) || !(sensor instanceof KObjeto)) return false;
        app.ouvintes.push({ ouvinte, sensor, atividade: app.atividade });
        /* A primeira leitura chega logo depois de registrar, como no emulador. */
        app.resultadosPendentes.push(() => {
          if (app.estado !== 'aberto' || !app.ouvintes.some(r => r.ouvinte === ouvinte)) return;
          const ev = novoObjeto('android.hardware.SensorEvent');
          ev.interno = { valores: [app.luz], sensor };
          const m = ex().metodoVirtual(ouvinte, 'onSensorChanged', 1);
          if (m) app.protegido(() => ex().chamarDecl(m, ouvinte, [ev], 0, ouvinte.receptoresDeFora));
        });
        return true;
      },
      'sm.unregisterListener': c => { app.ouvintes = app.ouvintes.filter(r => r.ouvinte !== c.args[0]); return UNIT_V; },
      'evento.values': c => new KLista((((c.receptor as KObjeto).interno as { valores: number[] }).valores).map(v => new KFloat(Math.fround(v))), true, 'array'),
      'evento.sensor': c => ((c.receptor as KObjeto).interno as { sensor: KObjeto }).sensor,

      /* Corrotinas. */
      'co.delay': c => ex().depois(Math.max(0, n(c.args[0])), () => UNIT_V),
      'co.io': () => despachante('io'),
      'co.main': () => despachante('main'),
      'co.default': () => despachante('default'),
      'job.cancel': c => { ((c.receptor as KObjeto).interno as Trabalho | null)?.cancelar(); return UNIT_V; },
      'job.isActive': c => !((c.receptor as KObjeto).interno as Trabalho | null)?.cancelado,
      'co.launch': c => {
        const escopo = c.receptor as KObjeto;
        const pai = (escopo.interno as Trabalho | undefined) ?? undefined;
        const io = despachoDe(c.args[0]) === 'io';
        return app.lancarCorrotina(c.args[1] ?? null, escopo, { trabalho: new Trabalho(pai), io, atraso: 0 }) ?? novoObjeto('kotlinx.coroutines.Job');
      },
      'co.withContext': c => {
        const e = ex();
        const atual = e.contextoAtual;
        const contexto: ContextoDaCorrotina = { trabalho: atual.trabalho, io: despachoDe(c.args[0]) === 'io', atraso: 0 };
        const escopo = novoObjeto('kotlinx.coroutines.CoroutineScope');
        escopo.interno = atual.trabalho;
        const r = e.naCorrotina(contexto, () => e.invocar(c.args[1] ?? null, [escopo]));
        if (!(r instanceof Futuro)) return r;
        /* A volta para a thread de quem chamou leva o tempo que a rede levou lá dentro. */
        const volta = new Futuro();
        e.quandoTerminar(r, () => e.agendar(contexto.atraso, () => e.completar(volta, r.estado === 'ok', r.estado === 'ok' ? r.valor : r.erro!)));
        return volta;
      },
      'compose.LaunchedEffect': c => {
        if (!app.compondo) return UNIT_V;
        const lugar = app.lugar(`lancado@${c.ini}`);
        const chave = c.args[0] ?? null;
        const antes = app.efeitos.get(lugar);
        if (antes && ex().igual(antes.chave, chave)) { antes.usado = true; return UNIT_V; }
        if (antes) app.descartarEfeito(antes);
        const ef: Efeito = { chave, aoDescartar: null, usado: true, trabalho: new Trabalho() };
        app.efeitos.set(lugar, ef);
        const bloco = c.args[1] ?? null;
        app.efeitosPendentes.push(() => {
          const escopo = novoObjeto('kotlinx.coroutines.CoroutineScope');
          escopo.interno = ef.trabalho;
          app.lancarCorrotina(bloco, escopo, { trabalho: ef.trabalho!, io: false, atraso: 0 });
        });
        return UNIT_V;
      },
      'compose.rememberCoroutineScope': c => lembrar({ ...c, args: [new KFuncao(() => {
        const t = new Trabalho();
        app.escoposDaTela.push(t);
        const o = novoObjeto('kotlinx.coroutines.CoroutineScope');
        o.interno = t;
        return o;
      })] }, false),
      'vm.scope': c => {
        const vm = c.receptor as KObjeto;
        let o = app.escoposDosVms.get(vm);
        if (!o) {
          o = novoObjeto('kotlinx.coroutines.CoroutineScope');
          o.interno = new Trabalho();
          app.escoposDosVms.set(vm, o);
        }
        return o;
      },

      /* A rede: a BrasilAPI guardada, e as duas recusas do Android. */
      'url.readText': c => {
        const e = ex();
        const endereco = String((c.receptor as KObjeto).campos.get('spec') ?? '');
        if (!e.contextoAtual.io) throw e.excecao('android.os.NetworkOnMainThreadException', null, c.ini);
        const host = /^https?:\/\/([^/]+)/.exec(endereco)?.[1] ?? endereco;
        if (!app.comRede) throw e.excecao('java.net.UnknownHostException', `Unable to resolve host "${host}": No address associated with hostname`, c.ini);
        const r = respostaDaBrasilApi(endereco);
        if (!r) throw e.excecao('java.net.UnknownHostException', `Unable to resolve host "${host}": No address associated with hostname`, c.ini);
        e.contextoAtual.atraso += 900;
        if (r.status >= 400) throw e.excecao('java.io.FileNotFoundException', endereco, c.ini);
        return typeof r.corpo === 'string' ? r.corpo : JSON.stringify(r.corpo);
      },

      /* O JSON do Android. */
      'json.lerLista': c => { lerJson(c, 'lista'); return UNIT_V; },
      'json.lerObjeto': c => { lerJson(c, 'objeto'); return UNIT_V; },
      'json.length': c => (jsonDe(c) as unknown[]).length,
      'json.getJSONObject': c => {
        const l = jsonDe(c) as unknown[];
        const i = n(c.args[0]);
        const v = l[i];
        if (i < 0 || i >= l.length) throw ex().excecao('org.json.JSONException', `Index ${i} out of range [0..${l.length})`, c.ini);
        if (!v || typeof v !== 'object' || Array.isArray(v)) throw ex().excecao('org.json.JSONException', `Value ${JSON.stringify(v)} at ${i} of type ${tipoJson(v)} cannot be converted to JSONObject`, c.ini);
        return objetoJson('org.json.JSONObject', v);
      },
      'json.getStringDaLista': c => String((jsonDe(c) as unknown[])[n(c.args[0])] ?? ''),
      'json.getString': c => {
        const v = campoJson(c);
        return typeof v === 'string' ? v : JSON.stringify(v);
      },
      'json.getInt': c => {
        const v = campoJson(c);
        if (typeof v !== 'number') throw ex().excecao('org.json.JSONException', `Value ${JSON.stringify(v)} at ${String(c.args[0])} of type ${tipoJson(v)} cannot be converted to int`, c.ini);
        return Math.trunc(v);
      },
      'json.optString': c => {
        const o = jsonDe(c) as Record<string, unknown>;
        const v = o[String(c.args[0])];
        return v === undefined || v === null ? '' : typeof v === 'string' ? v : JSON.stringify(v);
      },
      'json.has': c => Object.prototype.hasOwnProperty.call(jsonDe(c), String(c.args[0])),
      'json.getJSONArray': c => {
        const v = campoJson(c);
        if (!Array.isArray(v)) throw ex().excecao('org.json.JSONException', `Value ${JSON.stringify(v)} at ${String(c.args[0])} of type ${tipoJson(v)} cannot be converted to JSONArray`, c.ini);
        return objetoJson('org.json.JSONArray', v);
      },

      /* As notificações: canal, licença e ícone, cada um com a falha que o Android dá. */
      'notif.from': () => novoObjeto('androidx.core.app.NotificationManagerCompat'),
      'notif.criarCanal': c => { app.canais.add(String((c.args[0] as KObjeto).campos.get('id') ?? '')); return UNIT_V; },
      'notif.ligadas': () => app.concedida('android.permission.POST_NOTIFICATIONS'),
      'notif.icone': c => construtor(c, 'icone', n(c.args[0])),
      'notif.titulo': c => construtor(c, 'titulo', c.args[0] === null ? '' : ex().texto(c.args[0] ?? null)),
      'notif.texto': c => construtor(c, 'texto', c.args[0] === null ? '' : ex().texto(c.args[0] ?? null)),
      'notif.prioridade': c => construtor(c, 'prioridade', n(c.args[0])),
      'notif.autoCancel': c => construtor(c, 'autoCancel', c.args[0] === true),
      'notif.build': c => {
        const b = c.receptor as KObjeto;
        const o = novoObjeto('android.app.Notification');
        o.interno = { ...((b.interno as Record<string, unknown>) ?? {}), canal: String(b.campos.get('channelId') ?? '') };
        return o;
      },
      'notif.notify': c => {
        const dados = ((c.args[1] as KObjeto).interno ?? {}) as { icone?: number; titulo?: string; texto?: string; canal: string };
        const pacote = app.c.gradle.applicationId;
        if (!dados.icone) {
          throw ex().excecao('java.lang.IllegalArgumentException', `Invalid notification (no valid small icon): Notification(channel=${dados.canal} shortcut=null contentView=null vibrate=null sound=null defaults=0x0 flags=0x0 color=0x00000000 vis=PRIVATE)`, c.ini);
        }
        if (!app.concedida('android.permission.POST_NOTIFICATIONS')) {
          app.sistema('W', 'NotificationService', `Suppressing notification from package ${pacote} by user request.`);
          return UNIT_V;
        }
        if (!app.canais.has(dados.canal)) {
          app.sistema('E', 'NotificationService', `No Channel found for pkg=${pacote}, channelId=${dados.canal}, id=${n(c.args[0])}, tag=null, opPkg=${pacote}, callingUid=10190, userId=0, incomingUserId=0, notificationUid=10190, notification=Notification(channel=${dados.canal})`);
          return UNIT_V;
        }
        const id = n(c.args[0]);
        app.notificacoes = app.notificacoes.filter(x => x.id !== id);
        app.notificacoes.push({ id, titulo: dados.titulo ?? '', texto: dados.texto ?? '', canal: dados.canal, visivel: true });
        return UNIT_V;
      },
      'config.atual': () => {
        const o = novoObjeto('android.content.res.Configuration');
        o.interno = { largura: app.larguraEmDp, altura: app.alturaEmDp, orientacao: app.orientacao === 'retrato' ? 1 : 2 };
        return o;
      },
      'config.screenWidthDp': c => ((c.receptor as KObjeto).interno as { largura: number }).largura,
      'config.screenHeightDp': c => ((c.receptor as KObjeto).interno as { altura: number }).altura,
      'config.orientation': c => ((c.receptor as KObjeto).interno as { orientacao: number }).orientacao,

      /* ViewModel. */
      'vm.onCleared': () => UNIT_V,
      'vm.viewModel': c => {
        const q = c.tipos?.VM;
        if (!q) throw ex().excecao('java.lang.IllegalArgumentException', 'viewModel() sem o tipo: escreva o tipo da variável ou viewModel<Classe>().', c.ini);
        let vm = app.vms.get(q);
        if (!vm) {
          const classe = ex().classe(q);
          vm = ex().construir(classe, classe.construtores[0], []);
          app.vms.set(q, vm);
        }
        return vm;
      },

      /* Estado. */
      'estado.mutableStateOf': c => estado(c.args[0] ?? null),
      'estado.value': c => ((c.receptor as KObjeto).interno as { valor: Valor }).valor,
      'estado.value=': c => {
        const i = (c.receptor as KObjeto).interno as { valor: Valor };
        if (!ex().igual(i.valor, c.args[0] ?? null)) { i.valor = c.args[0] ?? null; marcarSujo(); }
        return UNIT_V;
      },
      'estado.getValue': c => ((c.receptor as KObjeto).interno as { valor: Valor }).valor,
      'estado.setValue': c => { ((c.receptor as KObjeto).interno as { valor: Valor }).valor = c.args[2] ?? null; marcarSujo(); return UNIT_V; },
      'estado.listaDeEstado': c => {
        const l = new KLista([...((c.args[0] as KLista)?.itens ?? [])], true);
        listasObservadas.add(l);
        return l;
      },
      'estado.paraListaDeEstado': c => {
        const l = new KLista([...ex().itens(c.receptor ?? null)], true);
        listasObservadas.add(l);
        return l;
      },
      'compose.remember': c => lembrar(c, false),
      'compose.rememberChave': c => lembrar(c, false, c.args[0] ?? null),
      'compose.rememberSaveable': c => lembrar(c, true),
      'compose.DisposableEffect': c => {
        if (!app.compondo) return UNIT_V;
        const lugar = app.lugar(`efeito@${c.ini}`);
        const chave = c.args[0] ?? null;
        const antes = app.efeitos.get(lugar);
        if (antes && ex().igual(antes.chave, chave)) { antes.usado = true; return UNIT_V; }
        if (antes) app.descartarEfeito(antes);
        const ef: Efeito = { chave, aoDescartar: null, usado: true };
        app.efeitos.set(lugar, ef);
        const f = c.args[1] ?? null;
        app.efeitosPendentes.push(() => {
          const r = app.protegido(() => ex().invocar(f, [novoObjeto('androidx.compose.runtime.DisposableEffectScope')]));
          if (r instanceof KObjeto) ef.aoDescartar = (r.interno as Valor) ?? null;
        });
        return UNIT_V;
      },
      'compose.BackHandler': c => {
        if (app.compondo) app.voltasDoApp.push({ ligado: c.args[0] !== false, f: c.args[1] ?? null });
        return UNIT_V;
      },
      'compose.onDispose': c => { const o = novoObjeto('androidx.compose.runtime.DisposableEffectResult'); o.interno = c.args[0] ?? null; return o; },
      'compose.key': c => {
        const chave = (c.args[0] as KLista).itens.map(x => ex().texto(x)).join(',');
        app.grupo('', () => ex().invocar(c.args[1] ?? null, []), `${app.grupoAtual.chave}/key(${chave})`);
        return UNIT_V;
      },
      'compose.contexto': () => app.atividade ?? null,

      /* Unidades, cores, modificadores. */
      'dp.int': c => dpObj(n(c.receptor)),
      'dp.double': c => dpObj(n(c.receptor)),
      'dp.toString': c => `${ex().texto((c.receptor as KObjeto).campos.get('value') ?? null)}.dp`,
      'sp.int': c => spObj(n(c.receptor)),
      'sp.double': c => spObj(n(c.receptor)),
      'mod.padding': c => { const v = dp(c.args[0]); return comMod(c.receptor, { k: 'padding', m: [v, v, v, v] }); },
      'mod.paddingHV': c => { const h = dp(c.args[0]); const v = dp(c.args[1]); return comMod(c.receptor, { k: 'padding', m: [h, v, h, v] }); },
      'mod.padding4': c => comMod(c.receptor, { k: 'padding', m: [dp(c.args[0]), dp(c.args[1]), dp(c.args[2]), dp(c.args[3])] }),
      'mod.paddingValues': c => { const t = c.args[0] instanceof KObjeto ? dp(c.args[0].campos.get('top') ?? null) : 0; return comMod(c.receptor, { k: 'padding', m: [0, t, 0, 0] }); },
      'mod.fillMaxWidth': c => comMod(c.receptor, { k: 'largura', v: 'cheio' }),
      'mod.fillMaxHeight': c => comMod(c.receptor, { k: 'altura', v: 'cheio' }),
      'mod.fillMaxSize': c => comMod(comMod(c.receptor, { k: 'largura', v: 'cheio' }), { k: 'altura', v: 'cheio' }),
      'mod.size': c => comMod(comMod(c.receptor, { k: 'largura', v: dp(c.args[0]) }), { k: 'altura', v: dp(c.args[0]) }),
      'mod.width': c => comMod(c.receptor, { k: 'largura', v: dp(c.args[0]) }),
      'mod.height': c => comMod(c.receptor, { k: 'altura', v: dp(c.args[0]) }),
      'mod.weight': c => comMod(c.receptor, { k: 'peso', v: n(c.args[0]) }),
      'mod.background': c => comMod(c.receptor, { k: 'fundo', cor: cor(c.args[0]) ?? 'transparent' }),
      'mod.clickable': c => comMod(c.receptor, { k: 'clicavel', f: c.args[0] ?? null }),
      'arranjo.spacedBy': c => {
        const o = novoObjeto('androidx.compose.foundation.layout.ValorDeArranjo');
        o.campos.set('nome', 'spacedBy');
        o.campos.set('espaco', new KDouble(dp(c.args[0])));
        return o;
      },
      'estilo.copy': c => {
        const o = novoObjeto('androidx.compose.ui.text.TextStyle');
        const r = c.receptor as KObjeto;
        o.campos.set('fontSize', c.args[0] ?? r.campos.get('fontSize') ?? null);
        o.campos.set('fontWeight', c.args[1] ?? r.campos.get('fontWeight') ?? null);
        o.interno = c.args[2] ?? r.interno;
        return o;
      },
      'icone.*': () => null,
      ...Object.fromEntries(Object.entries(ICONES_DO_COMPOSE).map(([k, v]) => [`icone.${k}`, () => {
        const o = novoObjeto('androidx.compose.ui.graphics.vector.ImageVector');
        o.campos.set('nome', v);
        return o;
      }])),

      /* Tema. */
      'tema.cores': () => app.esquemaDeCores(novoObjeto),
      'tema.tipografia': () => app.tipografia(novoObjeto, spObj),
      'tema.lightColorScheme': () => app.esquemaDeCores(novoObjeto),

      /* Os componentes. */
      'comp.MaterialTheme': c => { ex().invocar(c.args[1] ?? null, []); return UNIT_V; },
      'comp.Surface': c => {
        const { chave, nos } = compor(`Surface@${c.ini}`, c.args[2]);
        app.emitir(vestir({ id: chave, tipo: 'Container', props: { cor: cor(c.args[1]) }, filhos: { child: umNo(nos, `${chave}:c`) } }, c.args[0]));
        return UNIT_V;
      },
      'comp.Text': c => {
        const chave = app.lugar(`Text@${c.ini}`);
        const st = c.args[7] instanceof KObjeto ? c.args[7] : null;
        const tamanho = c.args[3] instanceof KObjeto ? n(c.args[3].campos.get('value') ?? null) : st && st.campos.get('fontSize') instanceof KObjeto ? n((st.campos.get('fontSize') as KObjeto).campos.get('value') ?? null) : undefined;
        const fw = c.args[4] instanceof KObjeto ? c.args[4] : st && st.campos.get('fontWeight') instanceof KObjeto ? st.campos.get('fontWeight') as KObjeto : null;
        const alinhamento = c.args[5] instanceof KObjeto ? String(c.args[5].campos.get('nome')) : undefined;
        app.emitir(vestir({
          id: chave, tipo: 'Text',
          props: {
            texto: ex().texto(c.args[0] ?? null),
            estilo: { tamanho, peso: fw ? n(fw.campos.get('weight') ?? null) : undefined, cor: cor(c.args[2]) ?? cor(st?.interno as Valor | undefined) },
            alinhamento, linhas: n(c.args[6]) < 1000 ? n(c.args[6]) : undefined,
          },
          filhos: {},
        }, c.args[1]));
        return UNIT_V;
      },
      'comp.Column': c => {
        const { chave, nos } = compor(`Column@${c.ini}`, c.args[3], escopo('androidx.compose.foundation.layout.ColumnScope'));
        const arranjo = c.args[1] instanceof KObjeto ? c.args[1] : null;
        app.emitir(vestir({
          id: chave, tipo: 'Column',
          props: { ocupaTudo: false, principal: arranjo ? String(arranjo.campos.get('nome')) : 'start', cruzado: textoDoAlinhamento(c.args[2]) || 'start', espaco: arranjo ? n(arranjo.campos.get('espaco') ?? null) : 0 },
          filhos: { children: espacar(nos, arranjo ? n(arranjo.campos.get('espaco') ?? null) : 0, true, chave) },
        }, c.args[0]));
        return UNIT_V;
      },
      'comp.Row': c => {
        const { chave, nos } = compor(`Row@${c.ini}`, c.args[3], escopo('androidx.compose.foundation.layout.RowScope'));
        const arranjo = c.args[1] instanceof KObjeto ? c.args[1] : null;
        app.emitir(vestir({
          id: chave, tipo: 'Row',
          props: { ocupaTudo: false, principal: arranjo ? String(arranjo.campos.get('nome')) : 'start', cruzado: textoDoAlinhamento(c.args[2]) || 'start' },
          filhos: { children: espacar(nos, arranjo ? n(arranjo.campos.get('espaco') ?? null) : 0, false, chave) },
        }, c.args[0]));
        return UNIT_V;
      },
      'comp.Box': c => {
        const { chave, nos } = compor(`Box@${c.ini}`, c.args[2], escopo('androidx.compose.foundation.layout.BoxScope'));
        const centro = textoDoAlinhamento(c.args[1]) === 'center';
        app.emitir(vestir(centro
          ? { id: chave, tipo: 'Center', props: {}, filhos: { child: umNo(nos, `${chave}:c`) } }
          : { id: chave, tipo: 'Column', props: { ocupaTudo: false, cruzado: 'start' }, filhos: { children: nos } }, c.args[0]));
        return UNIT_V;
      },
      'comp.Spacer': c => {
        const chave = app.lugar(`Spacer@${c.ini}`);
        const m = ops(c.args[0]);
        const peso = m.find(x => x.k === 'peso');
        if (peso && peso.k === 'peso') { app.emitir({ id: chave, tipo: 'Spacer', props: { flex: peso.v }, filhos: {} }); return UNIT_V; }
        const l = m.find(x => x.k === 'largura');
        const a = m.find(x => x.k === 'altura');
        app.emitir({ id: chave, tipo: 'SizedBox', props: { largura: l && l.k === 'largura' && l.v !== 'cheio' ? l.v : undefined, altura: a && a.k === 'altura' && a.v !== 'cheio' ? a.v : undefined }, filhos: {} });
        return UNIT_V;
      },
      'comp.Button': botao('FilledButton'),
      'comp.OutlinedButton': botao('OutlinedButton'),
      'comp.TextButton': botao('TextButton'),
      'comp.IconButton': c => {
        const { chave, nos } = compor(`IconButton@${c.ini}`, c.args[3]);
        if (c.args[2] !== false) app.callbacks.set(chave, { aoTocar: c.args[0] ?? null });
        const icone = nos.find(x => x.tipo === 'Icon');
        app.emitir(vestir({ id: chave, tipo: 'IconButton', props: { desligado: c.args[2] === false, dica: icone?.props.descricao }, filhos: { icon: umNo(nos, `${chave}:c`) } }, c.args[1]));
        return UNIT_V;
      },
      'comp.FloatingActionButton': c => {
        const { chave, nos } = compor(`Fab@${c.ini}`, c.args[2]);
        app.callbacks.set(chave, { aoTocar: c.args[0] ?? null });
        const icone = nos.find(x => x.tipo === 'Icon');
        app.emitir(vestir({ id: chave, tipo: 'FloatingActionButton', props: { dica: icone?.props.descricao }, filhos: { child: umNo(nos, `${chave}:c`) } }, c.args[1]));
        return UNIT_V;
      },
      'comp.Icon': c => {
        const chave = app.lugar(`Icon@${c.ini}`);
        const iv = c.args[0] instanceof KObjeto ? String(c.args[0].campos.get('nome')) : '';
        app.emitir(vestir({ id: chave, tipo: 'Icon', props: { icone: iv, descricao: c.args[1] ?? undefined, cor: cor(c.args[3]) }, filhos: {} }, c.args[2]));
        return UNIT_V;
      },
      'comp.Image': c => {
        const chave = app.lugar(`Image@${c.ini}`);
        const foto = c.args[0] instanceof KObjeto ? (c.args[0].interno as { foto?: string })?.foto : undefined;
        app.emitir(vestir({ id: chave, tipo: 'Imagem', props: { foto, descricao: c.args[1] ?? undefined }, filhos: {} }, c.args[2]));
        return UNIT_V;
      },
      'comp.Scaffold': c => {
        const chave = app.lugar(`Scaffold@${c.ini}`);
        const barra = compor(`topBar@${c.ini}`, c.args[1]).nos;
        const baixo = compor(`bottomBar@${c.ini}`, c.args[2]).nos;
        const fab = compor(`fab@${c.ini}`, c.args[3]).nos;
        const pv = novoObjeto('androidx.compose.foundation.layout.PaddingValues');
        pv.campos.set('top', dpObj(0));
        const corpo = compor(`content@${c.ini}`, c.args[4], undefined, [pv]).nos;
        app.emitir(vestir({
          id: chave, tipo: 'Scaffold', props: {},
          filhos: {
            appBar: barra[0] ?? null, bottomNavigationBar: baixo[0] ?? null, floatingActionButton: fab[0] ?? null,
            body: umNo(corpo, `${chave}:corpo`) && corpo.length > 1 ? { id: `${chave}:corpo`, tipo: 'Column', props: { ocupaTudo: true }, filhos: { children: corpo } } : corpo[0] ?? null,
          },
        }, c.args[0]));
        return UNIT_V;
      },
      'comp.TopAppBar': c => {
        const chave = app.lugar(`TopAppBar@${c.ini}`);
        const titulo = compor(`title@${c.ini}`, c.args[0]).nos;
        const nav = compor(`nav@${c.ini}`, c.args[2]).nos;
        const acoes = compor(`actions@${c.ini}`, c.args[3], escopo('androidx.compose.foundation.layout.RowScope')).nos;
        app.emitir(vestir({
          id: chave, tipo: 'AppBar', props: { setaAutomatica: false },
          filhos: { title: umNo(titulo, `${chave}:t`), leading: nav[0] ?? null, actions: acoes },
        }, c.args[1]));
        return UNIT_V;
      },
      'comp.Card': c => {
        const { chave, nos } = compor(`Card@${c.ini}`, c.args[2], escopo('androidx.compose.foundation.layout.ColumnScope'));
        const no: NoDeTela = { id: chave, tipo: 'Card', props: {}, filhos: { child: { id: `${chave}:c`, tipo: 'Column', props: { ocupaTudo: false, cruzado: 'start' }, filhos: { children: nos } } } };
        if (c.args[1] instanceof KFuncao) {
          app.callbacks.set(`${chave}:toque`, { aoTocar: c.args[1] });
          app.emitir(vestir({ id: `${chave}:toque`, tipo: 'Tocavel', props: {}, filhos: { child: no } }, c.args[0]));
        } else app.emitir(vestir(no, c.args[0]));
        return UNIT_V;
      },
      'comp.TextField': campo(false),
      'comp.OutlinedTextField': campo(true),
      'comp.Checkbox': c => {
        const chave = app.lugar(`Checkbox@${c.ini}`);
        if (c.args[1] instanceof KFuncao) app.callbacks.set(chave, { aoMarcar: c.args[1], marcado: c.args[0] ?? false });
        app.emitir(vestir({ id: chave, tipo: 'Checkbox', props: { marcado: c.args[0] === true, tocavel: c.args[1] instanceof KFuncao }, filhos: {} }, c.args[2]));
        return UNIT_V;
      },
      'comp.Switch': c => {
        const chave = app.lugar(`Switch@${c.ini}`);
        if (c.args[1] instanceof KFuncao) app.callbacks.set(chave, { aoMarcar: c.args[1], marcado: c.args[0] ?? false });
        app.emitir(vestir({ id: chave, tipo: 'Switch', props: { ligado: c.args[0] === true, tocavel: c.args[1] instanceof KFuncao }, filhos: {} }, c.args[2]));
        return UNIT_V;
      },
      'comp.CircularProgressIndicator': c => { app.emitir(vestir({ id: app.lugar(`Progresso@${c.ini}`), tipo: 'CircularProgressIndicator', props: {}, filhos: {} }, c.args[0])); return UNIT_V; },
      'comp.HorizontalDivider': c => { app.emitir(vestir({ id: app.lugar(`Divisor@${c.ini}`), tipo: 'Divider', props: {}, filhos: {} }, c.args[0])); return UNIT_V; },
      'comp.AlertDialog': c => {
        const chave = app.lugar(`AlertDialog@${c.ini}`);
        const titulo = c.args[4] ? compor(`title@${c.ini}`, c.args[4]).nos : [];
        const texto = c.args[5] ? compor(`text@${c.ini}`, c.args[5]).nos : [];
        const nao = c.args[3] ? compor(`dismiss@${c.ini}`, c.args[3]).nos : [];
        const sim = compor(`confirm@${c.ini}`, c.args[1]).nos;
        app.callbacks.set(chave, { aoFechar: c.args[0] ?? null });
        app.dialogosDoApp.push({ id: chave, tipo: 'AlertDialog', props: {}, filhos: { title: umNo(titulo, `${chave}:t`), content: umNo(texto, `${chave}:x`), actions: [...nao, ...sim] } });
        return UNIT_V;
      },
      'comp.LazyColumn': c => {
        const chave = app.lugar(`LazyColumn@${c.ini}`);
        const itens: NoDeTela[] = [];
        const escopoLista = novoObjeto('androidx.compose.foundation.lazy.LazyListScope');
        escopoLista.interno = { itens, chave };
        app.grupo('', () => ex().invocar(c.args[2] ?? null, [escopoLista]), chave);
        const arranjo = c.args[1] instanceof KObjeto ? n(c.args[1].campos.get('espaco') ?? null) : 0;
        app.emitir(vestir({ id: chave, tipo: 'ListView', props: {}, filhos: { children: espacar(itens, arranjo, true, chave) } }, c.args[0]));
        return UNIT_V;
      },
      'lazy.item': c => {
        const l = (c.receptor as KObjeto).interno as { itens: NoDeTela[]; chave: string };
        const k = c.args[0] ?? null;
        const sitio = k === null ? `item@${c.ini}` : `item(${ex().texto(k)})`;
        const { nos } = app.grupo('', () => compor(sitio, c.args[1], escopo('androidx.compose.foundation.lazy.LazyItemScope')), l.chave);
        l.itens.push(...nos);
        return UNIT_V;
      },
      'lazy.itensContados': c => {
        const l = (c.receptor as KObjeto).interno as { itens: NoDeTela[]; chave: string };
        for (let i = 0; i < n(c.args[0]); i++) {
          const k = c.args[1] instanceof KFuncao ? ex().texto(ex().invocar(c.args[1], [i])) : String(i);
          const { nos } = app.grupo('', () => compor(`item(${k})`, c.args[2], escopo('androidx.compose.foundation.lazy.LazyItemScope'), [i]), l.chave);
          l.itens.push(...nos);
        }
        return UNIT_V;
      },
      'lazy.itens': c => {
        const l = (c.receptor as KObjeto).interno as { itens: NoDeTela[]; chave: string };
        const lista = ex().itens(c.args[0] ?? null);
        lista.forEach((item, i) => {
          const k = c.args[1] instanceof KFuncao ? `k${ex().texto(ex().invocar(c.args[1], [item]))}` : `i${i}`;
          const { nos } = app.grupo('', () => compor(`item(${k})`, c.args[2], escopo('androidx.compose.foundation.lazy.LazyItemScope'), [item]), l.chave);
          l.itens.push(...nos);
        });
        return UNIT_V;
      },
    };

    function gravarPrefs(c: Chamada) {
      const i = (c.receptor as KObjeto).interno as { nome: string; mudancas: Map<string, ValorSalvo | undefined> };
      const m = app.disco.get(i.nome) ?? new Map<string, ValorSalvo>();
      for (const [k, v] of i.mudancas) { if (v === undefined) m.delete(k); else m.set(k, v); }
      app.disco.set(i.nome, m);
    }

    function espacar(nos: NoDeTela[], espaco: number, vertical: boolean, chave: string): NoDeTela[] {
      if (!espaco || nos.length < 2) return nos;
      const r: NoDeTela[] = [];
      nos.forEach((x, i) => {
        if (i) r.push({ id: `${chave}:esp${i}`, tipo: 'SizedBox', props: vertical ? { altura: espaco } : { largura: espaco }, filhos: {} });
        r.push(x);
      });
      return r;
    }
  }

  private esquemaDeCores(novo: (c: string) => KObjeto): KObjeto {
    const cor = (hex: number) => { const o = novo('androidx.compose.ui.graphics.Color'); o.campos.set('value', BigInt(0xFF000000 + hex)); return o; };
    const o = novo('androidx.compose.material3.ColorScheme');
    const valores: Record<string, number> = {
      primary: 0x6750A4, onPrimary: 0xFFFFFF, primaryContainer: 0xEADDFF, onPrimaryContainer: 0x21005D, secondary: 0x625B71,
      onSecondary: 0xFFFFFF, background: 0xFEF7FF, surface: 0xFEF7FF, surfaceVariant: 0xE7E0EC, error: 0xB3261E,
    };
    for (const [k, v] of Object.entries(valores)) o.campos.set(k, cor(v));
    return o;
  }

  private tipografia(novo: (c: string) => KObjeto, sp: (x: number) => KObjeto): KObjeto {
    const estilo = (tam: number, peso: number) => {
      const s = novo('androidx.compose.ui.text.TextStyle');
      s.campos.set('fontSize', sp(tam));
      const w = novo('androidx.compose.ui.text.font.FontWeight');
      w.campos.set('weight', peso);
      s.campos.set('fontWeight', w);
      return s;
    };
    const o = novo('androidx.compose.material3.Typography');
    const tamanhos: Record<string, [number, number]> = {
      headlineLarge: [32, 400], headlineMedium: [28, 400], headlineSmall: [24, 400], titleLarge: [22, 400], titleMedium: [16, 500],
      bodyLarge: [16, 400], bodyMedium: [14, 400], bodySmall: [12, 400], labelLarge: [14, 500],
    };
    for (const [k, [t, p]] of Object.entries(tamanhos)) o.campos.set(k, estilo(t, p));
    return o;
  }
}

function idsDe(n: NoDeTela): Set<string> {
  const r = new Set<string>();
  const andar = (x: NoDeTela | null | undefined) => {
    if (!x) return;
    r.add(x.id);
    for (const f of Object.values(x.filhos)) (Array.isArray(f) ? f : [f]).forEach(andar);
  };
  andar(n);
  return r;
}

function texto(id: string, t: string): NoDeTela {
  return { id, tipo: 'Text', props: { texto: t, estilo: {} }, filhos: {} };
}

function botaoDeTexto(id: string, t: string): NoDeTela {
  return { id, tipo: 'TextButton', props: {}, filhos: { child: texto(`${id}:t`, t) } };
}

export type { Assinatura };
