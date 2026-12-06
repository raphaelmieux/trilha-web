import type { NoDeTela, Orientacao } from './appFlutter';
import { compilarSwift, problemaNoTerminal, ordenarProblemas, type Leitura } from './swiftSimulado';
import { Executor, Falha, Futuro, SemFim, NIL, copiar, chave, type Valor, type Obj, type Fn, type Lista, type Estado, type Ligacao, type Nativo } from './swiftExecucao';
import type { InfoDeTipo } from './swiftAnalisador';
import { BIBLIOTECA_SWIFTUI } from './bibliotecasSwiftUI';
import { linhaEColuna } from './swiftLexico';

/**
 * O iPhone da CC-MB004: o que o SwiftUI faz na parte que a vereda ensina.
 *
 * O desenho é de `TelaDoSwiftUI.tsx`; aqui mora o que decide **quando** e
 * **com que estado** cada tela é desenhada, e é aí que os requisitos 2.4 e
 * 4.3 acontecem:
 *
 * - **A tela é uma estrutura, e é recriada toda vez.** Cada vez que o pai
 *   roda o `body`, a estrutura do filho é construída de novo. O `@State` não
 *   mora nela: mora aqui, pela **identidade** da tela — o lugar dela na
 *   árvore e o tipo. Enquanto ela ocupa o mesmo lugar, o estado sobrevive.
 *   Uma variável comum, ao contrário, voltaria ao valor inicial — e por isso
 *   o Swift nem deixa mudar uma (`'self' is immutable`).
 * - **Só roda o `body` de quem mudou.** A tela cujo estado mudou, e a cujos
 *   campos chegaram diferentes do pai. As outras ficam com o corpo de antes:
 *   um `print` no corpo de uma lista não sai a cada toque no contador ao lado.
 * - **`onAppear` e `onDisappear` são da tela na árvore, e não do aplicativo.**
 *   Abrir um detalhe pela navegação tira a lista de vista (`onDisappear`), e
 *   voltar a traz de novo (`onAppear` outra vez). Ir para a tela inicial do
 *   iPhone não chama nenhum dos dois: o aplicativo só foi para o fundo.
 * - **Girar não recria nada**, ao contrário do Android da CC-MB003: o
 *   `@State` atravessa a rotação sem ninguém fazer nada.
 */

export const PRODUTO = 'Clube';

export const SIMULADORES = ['iPhone 16', 'iPhone 16 Pro', 'iPhone SE (3rd generation)', 'iPad (10th generation)'] as const;

/** A moldura do simulador escolhido: o iPad é outra tela, e é o segundo tamanho do requisito de adaptar. */
export const molduraDoSimulador = (s: string): 'iphone' | 'ipad' => (s.startsWith('iPad') ? 'ipad' : 'iphone');

/** Uma notificação: agendada pelo app, entregue pelo sistema. */
export interface Notificacao { titulo: string; corpo: string; quando: number; visivel?: boolean }

export type EstadoDoApp = 'fechado' | 'aberto' | 'fundo';

const CACHE = new Map<string, Leitura>();

/** Compila o projeto: os arquivos `.swift`, com o SwiftUI ao lado da biblioteca. */
export function compilarIos(arquivos: Record<string, string>): Leitura {
  const so = Object.fromEntries(Object.entries(arquivos).filter(([k]) => k.endsWith('.swift')));
  const chaveDoCache = JSON.stringify(so);
  let l = CACHE.get(chaveDoCache);
  if (!l) {
    l = compilarSwift(so, '', { SwiftUI: BIBLIOTECA_SWIFTUI });
    if (!l.problemas.length && l.analise && !acharMain(l)) {
      l.problemas.push({ arquivo: Object.keys(so)[0] ?? 'ContentView.swift', ini: 0, fim: 0, mensagem: "O simulador de Swift não achou o '@main': o aplicativo precisa de uma estrutura que conforma a 'App'." });
    }
    if (CACHE.size > 40) CACHE.clear();
    CACHE.set(chaveDoCache, l);
  }
  return l;
}

function acharMain(l: Leitura): InfoDeTipo | undefined {
  if (!l.analise) return undefined;
  return [...l.analise.tipos.values()].find(t => !t.biblioteca && t.atributos.has('main'));
}

/** Os erros como o Xcode os lista no navegador de problemas: `ContentView.swift:12:9: error: ...`. */
export function errosDeCompilacao(arquivos: Record<string, string>): string[] {
  const l = compilarIos(arquivos);
  return ordenarProblemas(l.problemas).map(p => problemaNoTerminal(p, arquivos));
}

export function avisosDeCompilacao(arquivos: Record<string, string>): string[] {
  const l = compilarIos(arquivos);
  return ordenarProblemas(l.avisos).map(p => problemaNoTerminal(p, arquivos, 'warning'));
}

/* ── as telas nativas ── */

interface Mod { nome: string; args: Valor[] }

interface DadosDeTela {
  tela: string;
  props: Record<string, Valor>;
  /** O conteúdo de quem tem conteúdo: a função do `@ViewBuilder`, chamada na hora de desenhar. */
  conteudo?: Fn;
  /** O conteúdo de quem tem dois: o rótulo do botão, o destino do link. */
  rotulo?: Fn | Valor;
  destino?: Fn | Valor;
  /** O que se mostra uma vez por item: `List(dados) { item in ... }`. */
  dados?: Valor;
  linha?: Fn;
  base?: Valor;
  mod?: Mod;
}

const TIPO_DE_TELA: InfoDeTipo = {
  nome: 'ModifiedContent', tipo: 'struct', genericos: [], protocolos: new Set(['View']), props: new Map(), metodos: new Map(), inits: [],
  casos: new Map(), decls: [], extensoes: [], biblioteca: true, arquivo: '<SwiftUI>', atributos: new Set(), modulo: 'SwiftUI',
};

let proximaTela = 1;
function tela(t: string, props: Record<string, Valor> = {}, mais: Partial<DadosDeTela> = {}): Obj {
  return { k: 'obj', tipo: TIPO_DE_TELA, campos: new Map(), id: proximaTela++, dados: { tela: t, props, ...mais } as unknown as Record<string, unknown> };
}

const dadosDe = (v: Valor): DadosDeTela | undefined =>
  (typeof v === 'object' && v !== null && v.k === 'obj' && v.dados && 'tela' in v.dados ? v.dados as unknown as DadosDeTela : undefined);

/** A cor como o iOS a pinta: as do sistema, que mudam um pouco das do CSS. */
export const CORES_DO_IOS: Record<string, string> = {
  red: '#FF3B30', orange: '#FF9500', yellow: '#FFCC00', green: '#34C759', mint: '#00C7BE', teal: '#30B0C7', cyan: '#32ADE6',
  blue: '#007AFF', indigo: '#5856D6', purple: '#AF52DE', pink: '#FF2D55', brown: '#A2845E', white: '#FFFFFF', gray: '#8E8E93',
  black: '#000000', clear: 'transparent', primary: '#000000', secondary: 'rgba(60,60,67,0.6)', accentColor: '#007AFF',
};

/** O tamanho e o peso de cada estilo de texto do iOS, na escala padrão. */
export const FONTES_DO_IOS: Record<string, { tamanho: number; peso: number }> = {
  largeTitle: { tamanho: 34, peso: 700 }, title: { tamanho: 28, peso: 400 }, title2: { tamanho: 22, peso: 400 },
  title3: { tamanho: 20, peso: 400 }, headline: { tamanho: 17, peso: 600 }, subheadline: { tamanho: 15, peso: 400 },
  body: { tamanho: 17, peso: 400 }, callout: { tamanho: 16, peso: 400 }, footnote: { tamanho: 13, peso: 400 },
  caption: { tamanho: 12, peso: 400 },
};

type Marca = { k: 'obj'; tipo: InfoDeTipo; campos: Map<string, Valor>; id: number; dados: Record<string, unknown> };

function marca(tipo: string, valor: Valor | string): Obj {
  return { k: 'obj', tipo: { ...TIPO_DE_TELA, nome: tipo }, campos: new Map(), id: 0, dados: { marca: tipo, valor } } as Marca;
}
const valorDaMarca = (v: Valor): unknown => (typeof v === 'object' && v !== null && v.k === 'obj' && v.dados && 'marca' in v.dados ? v.dados.valor : undefined);

function nativosDoSwiftUI(): Record<string, Nativo> {
  const n: Record<string, Nativo> = {};
  const estaticos = (tipo: string, nomes: string[]) => { for (const x of nomes) n[`${tipo}.${x}`] = () => marca(tipo, x); };
  estaticos('Font', Object.keys(FONTES_DO_IOS));
  n['Font.system(size:)'] = (_s, [t]) => marca('Font', `system:${Number(t)}`);
  estaticos('Color', Object.keys(CORES_DO_IOS));
  for (const c of Object.keys(CORES_DO_IOS)) n[`ShapeStyle.${c}`] = () => marca('Color', c);
  n['ShapeStyle.tint'] = () => marca('Color', 'accentColor');
  estaticos('Image.Scale', ['small', 'medium', 'large']);
  n['Color.init(red:green:blue:)'] = (_s, [r, g, b]) => marca('Color', `rgb(${Math.round(Number(r) * 255)},${Math.round(Number(g) * 255)},${Math.round(Number(b) * 255)})`);
  estaticos('HorizontalAlignment', ['leading', 'center', 'trailing']);
  estaticos('VerticalAlignment', ['top', 'center', 'bottom']);
  estaticos('Alignment', ['leading', 'center', 'trailing', 'top', 'bottom']);
  estaticos('TextAlignment', ['leading', 'center', 'trailing']);
  estaticos('Edge.Set', ['all', 'top', 'bottom', 'leading', 'trailing', 'horizontal', 'vertical']);
  estaticos('PrimitiveButtonStyle', ['bordered', 'borderedProminent', 'plain']);
  estaticos('ListStyle', ['insetGrouped', 'plain']);
  n['Binding.constant(_:)'] = (_s, [v]) => ({ k: 'ligacao', ler: () => v, escrever: () => undefined });
  n['Binding.wrappedValue'] = s => (s as Ligacao).ler();
  const F = (v: Valor | undefined) => v as Fn;
  n['Text.init(_:)'] = (_s, [t]) => tela('Text', { texto: t });
  n['Image.init(systemName:)'] = (_s, [t]) => tela('Image', { simbolo: t });
  n['Label.init(_:systemImage:)'] = (_s, [t, i]) => tela('Label', { titulo: t, simbolo: i });
  n['Spacer.init()'] = () => tela('Spacer');
  n['Divider.init()'] = () => tela('Divider');
  n['EmptyView.init()'] = () => tela('EmptyView');
  n['ProgressView.init()'] = () => tela('ProgressView', { titulo: '' });
  n['ProgressView.init(_:)'] = (_s, [t]) => tela('ProgressView', { titulo: t });
  n['Color.body'] = s => s!;
  n['VStack.init(alignment:spacing:content:)'] = (_s, [a, e, c]) => tela('VStack', { alinhamento: a, espaco: e }, { conteudo: F(c) });
  n['HStack.init(alignment:spacing:content:)'] = (_s, [a, e, c]) => tela('HStack', { alinhamento: a, espaco: e }, { conteudo: F(c) });
  n['ZStack.init(alignment:content:)'] = (_s, [a, c]) => tela('ZStack', { alinhamento: a }, { conteudo: F(c) });
  n['ScrollView.init(content:)'] = (_s, [c]) => tela('ScrollView', {}, { conteudo: F(c) });
  n['Group.init(content:)'] = (_s, [c]) => tela('Group', {}, { conteudo: F(c) });
  n['Button.init(_:action:)'] = (_s, [t, a]) => tela('Button', { titulo: t, acao: a });
  n['Button.init(action:label:)'] = (_s, [a, l]) => tela('Button', { acao: a }, { rotulo: F(l) });
  n['Toggle.init(_:isOn:)'] = (_s, [t, b]) => tela('Toggle', { titulo: t, ligacao: b });
  n['TextField.init(_:text:)'] = (_s, [t, b]) => tela('TextField', { placeholder: t, ligacao: b });
  n['Stepper.init(_:value:in:)'] = (_s, [t, b, f]) => tela('Stepper', { titulo: t, ligacao: b, faixa: f });
  n['List.init(content:)'] = (_s, [c]) => tela('List', {}, { conteudo: F(c) });
  n['List.init(_:rowContent:)'] = (_s, [d, c]) => tela('List', {}, { dados: d, linha: F(c) });
  n['List.init(_:id:rowContent:)'] = (_s, [d, , c]) => tela('List', {}, { dados: d, linha: F(c) });
  n['Form.init(content:)'] = (_s, [c]) => tela('List', {}, { conteudo: F(c) });
  n['ForEach.init(_:content:)'] = (_s, [d, c]) => tela('ForEach', {}, { dados: d, linha: F(c) });
  n['ForEach.init(_:id:content:)'] = (_s, [d, , c]) => tela('ForEach', {}, { dados: d, linha: F(c) });
  n['Section.init(_:content:)'] = (_s, [t, c]) => tela('Section', { titulo: t }, { conteudo: F(c) });
  n['Section.init(content:)'] = (_s, [c]) => tela('Section', {}, { conteudo: F(c) });
  n['NavigationStack.init(root:)'] = (_s, [c]) => tela('NavigationStack', {}, { conteudo: F(c) });
  n['NavigationLink.init(destination:label:)'] = (_s, [d, l]) => tela('NavigationLink', {}, { destino: d, rotulo: F(l) });
  n['NavigationLink.init(_:destination:)'] = (_s, [t, d]) => tela('NavigationLink', { titulo: t }, { destino: d });
  n['WindowGroup.init(content:)'] = (_s, [c]) => tela('WindowGroup', {}, { conteudo: F(c) });
  const mods = [
    'padding()', 'padding(_:)', 'padding(_:_:)', 'font(_:)', 'bold()', 'italic()', 'foregroundStyle(_:)', 'foregroundColor(_:)',
    'background(_:)', 'tint(_:)', 'frame(width:height:alignment:)', 'frame(maxWidth:maxHeight:alignment:)', 'opacity(_:)',
    'cornerRadius(_:)', 'multilineTextAlignment(_:)', 'navigationTitle(_:)', 'onAppear(perform:)', 'onDisappear(perform:)',
    'onTapGesture(perform:)', 'disabled(_:)', 'buttonStyle(_:)', 'listStyle(_:)', 'monospacedDigit()', 'alert(_:isPresented:actions:)',
    'imageScale(_:)', 'task(_:)', 'id(_:)',
  ];
  for (const m of mods) n[`View.${m}`] = (s, args) => tela('Mod', {}, { base: s, mod: { nome: m, args } });
  return n;
}

/* ── o aplicativo ── */

export interface LinhaDoConsole { texto: string; tipo: 'saida' | 'erro' | 'sistema' }

interface EntradaDaPilha { link: string; destino: Fn | Valor }

interface Cache { assinatura: string; corpo: Valor; sujo: boolean; observados: Set<Obj> }

interface Ciclo { acao: Fn | null; qual: 'aparece' | 'some' | 'tarefa' }

export interface OpcoesDoIos {
  orientacao?: Orientacao;
  simulador?: string;
  /** O \`UserDefaults\` do aparelho: sobrevive a fechar o app, e só some ao desinstalar. */
  disco?: Map<string, Valor>;
  rede?: boolean;
}

export class AppIos {
  estado: EstadoDoApp = 'fechado';
  orientacao: Orientacao;
  simulador: string;
  console: LinhaDoConsole[] = [];
  /** O erro fatal que derrubou o aplicativo: o Xcode o mostra em vermelho na linha. */
  queda: { mensagem: string; arquivo: string; linha: number } | null = null;
  erroDeCompilacao: string | null = null;
  /** Quantas vezes o `body` de cada tipo de tela rodou: o que a lição de ciclo de vida manda observar. */
  corpos = new Map<string, number>();
  private leitura: Leitura;
  private ex: Executor | null = null;
  private raiz: Valor = NIL;
  private estados = new Map<string, Map<string, Estado>>();
  private caches = new Map<string, Cache>();
  private pilhas = new Map<string, EntradaDaPilha[]>();
  private acoes = new Map<string, { tipo: string; fn?: Fn; ligacao?: Ligacao; destino?: Fn | Valor; pilha?: string; faixa?: Valor }>();
  private visiveis = new Map<string, Ciclo>();
  private alertas: { id: string; titulo: string; ligacao: Ligacao; acoes: Fn }[] = [];
  private arvoreAtual: NoDeTela | null = null;
  private sujoGeral = true;
  private redesenhando = false;
  disco: Map<string, Valor>;
  private comRede: boolean;
  /** A licença de notificar: o iOS pergunta uma vez, e a resposta fica até desinstalar. */
  permissaoDeNotificar: 'nunca' | 'permitida' | 'negada' = 'nunca';
  /** As notificações que o sistema guarda, e que chegam mesmo com o app fechado. */
  agendadas: Notificacao[] = [];
  /** As que já chegaram: \`visivel\` diz se a faixa apareceu — com o app aberto, sem quem a mostre, ela não aparece. */
  entregues: Notificacao[] = [];
  /** O pedido de licença esperando a resposta de quem segura o aparelho. */
  private pedidoDeLicenca: Futuro | null = null;
  /** O relógio do aparelho: anda com o app aberto e com ele fechado. */
  private base = 0;

  constructor(public arquivos: Record<string, string>, opcoes: OpcoesDoIos = {}) {
    this.orientacao = opcoes.orientacao ?? 'retrato';
    this.simulador = opcoes.simulador ?? SIMULADORES[0];
    this.disco = opcoes.disco ?? new Map();
    this.comRede = opcoes.rede ?? true;
    this.leitura = compilarIos(arquivos);
    if (this.leitura.problemas.length) this.erroDeCompilacao = errosDeCompilacao(arquivos).join('\n');
  }

  get compilou(): boolean { return !this.erroDeCompilacao; }

  /** Abre o aplicativo: do zero se estava fechado, do jeito que estava se estava no fundo. */
  abrir() {
    if (!this.compilou) return;
    if (this.estado === 'fundo') { this.estado = 'aberto'; this.redesenhar(); return; }
    if (this.estado === 'aberto') return;
    this.queda = null;
    this.estados.clear();
    this.caches.clear();
    this.pilhas.clear();
    this.visiveis.clear();
    this.corpos.clear();
    this.estado = 'aberto';
    const analise = this.leitura.analise!;
    this.ex = new Executor(analise, this.leitura.arquivos, { nativos: { ...nativosDoSwiftUI(), ...this.nativosDoAparelho() }, modulo: PRODUTO, passos: 3_000_000 });
    this.ex.aoMudar = o => this.mudou(o);
    this.ex.disco = this.disco;
    this.ex.semRede = !this.comRede;
    this.ex.ambiente = chave => this.ambiente(chave);
    this.pedidoDeLicenca = null;
    this.protegido(() => {
      this.ex!.prepararGlobais();
      const main = acharMain(this.leitura)!;
      const app = this.ex!.construir(main.inits[0], [], { arquivo: main.arquivo }, undefined);
      const corpo = this.ex!.lerProp(app as Obj, this.ex!.propNoTipo(main, 'body')!, { arquivo: main.arquivo });
      this.raiz = corpo;
    });
    this.assentar();
  }

  /** A rede do aparelho: o modo avião do simulador. */
  get rede(): boolean { return this.comRede; }
  set rede(v: boolean) {
    this.comRede = v;
    if (this.ex) this.ex.semRede = !v;
  }

  /** Desinstalar: o disco e as permissões vão embora junto com o app. */
  desinstalar() {
    this.encerrar();
    this.disco.clear();
    this.permissaoDeNotificar = 'nunca';
    this.agendadas = [];
    this.entregues = [];
  }

  /** O que o \`@Environment\` responde: o iPad é regular nos dois sentidos; o iPhone deitado é compacto na altura. */
  private ambiente(chave: string): Valor {
    const t = this.leitura.analise?.tipos.get('UserInterfaceSizeClass');
    if (!t) return NIL;
    const caso = (nome: string): Valor => ({ k: 'caso', tipo: t, nome, assoc: [] });
    const ipad = molduraDoSimulador(this.simulador) === 'ipad';
    if (chave === 'horizontalSizeClass') return caso(ipad ? 'regular' : 'compact');
    if (chave === 'verticalSizeClass') return caso(!ipad && this.orientacao === 'paisagem' ? 'compact' : 'regular');
    return NIL;
  }

  /** A hora do aparelho, em milissegundos desde que ele ligou. */
  get agora(): number { return this.base + (this.ex?.relogio ?? 0); }

  /**
   * Quanto falta para o aparelho ter o que fazer: o próximo temporizador do
   * app aberto, ou a próxima notificação — que chega mesmo com o app fechado.
   * O laboratório dorme até lá; `null` é nada marcado.
   */
  get proximoEvento(): number | null {
    const candidatos: number[] = [];
    if (this.ex && this.estado !== 'fechado') {
      const t = this.ex.proximoTemporizador;
      if (t !== null) candidatos.push(t);
    }
    for (const n of this.agendadas) candidatos.push(Math.max(0, n.quando - this.agora));
    return candidatos.length ? Math.min(...candidatos) : null;
  }

  /** A caixa do sistema perguntando se o app pode notificar, esperando resposta. */
  get pedindoLicenca(): boolean { return !!this.pedidoDeLicenca && this.estado === 'aberto'; }

  /** A faixa que aparece no alto quando a notificação chega com o app fora da tela. */
  get faixas(): Notificacao[] { return this.entregues.filter(n => n.visivel); }

  /** Responder à caixa do sistema que pede licença para notificar. */
  responderLicenca(permitir: boolean) {
    const f = this.pedidoDeLicenca;
    if (!f || !this.ex) return;
    this.pedidoDeLicenca = null;
    this.permissaoDeNotificar = permitir ? 'permitida' : 'negada';
    this.ex.completar(f, true, permitir);
    this.assentar();
  }

  /** Nos Ajustes do iPhone: a única volta depois de negar, porque o app não pode perguntar de novo. */
  ajustarLicenca(permitir: boolean) { if (this.permissaoDeNotificar !== 'nunca') this.permissaoDeNotificar = permitir ? 'permitida' : 'negada'; }

  /** Tocar na faixa abre o app. */
  tocarFaixa() {
    for (const n of this.entregues) n.visivel = false;
    if (this.estado === 'fundo') this.voltarDoFundo(); else if (this.estado === 'fechado') this.abrir();
  }

  private entregarVencidas() {
    const agora = this.agora;
    const vencidas = this.agendadas.filter(n => n.quando <= agora);
    if (!vencidas.length) return;
    this.agendadas = this.agendadas.filter(n => n.quando > agora);
    for (const n of vencidas) {
      if (this.permissaoDeNotificar !== 'permitida') continue;
      /* Com o app na frente, o iOS só mostra a faixa se o app tiver quem a mostre — e o modelo não tem. */
      this.entregues.push({ ...n, visivel: this.estado !== 'aberto' });
    }
  }

  private nativosDoAparelho(): Record<string, Nativo> {
    const objeto = (tipo: string, dados: Record<string, unknown>): Obj => {
      const o = this.ex!.novoObjeto(this.leitura.analise!.tipos.get(tipo)!);
      o.dados = dados;
      return o;
    };
    return {
      'UNUserNotificationCenter.current()': () => objeto('UNUserNotificationCenter', {}),
      'UNAuthorizationOptions.alert': () => 'alert',
      'UNAuthorizationOptions.sound': () => 'sound',
      'UNAuthorizationOptions.badge': () => 'badge',
      'UNUserNotificationCenter.requestAuthorization(options:)': (_s, _a, ex) => {
        if (this.permissaoDeNotificar !== 'nunca') return ex.depois(0, () => this.permissaoDeNotificar === 'permitida') as unknown as Valor;
        const f = new Futuro();
        this.pedidoDeLicenca = f;
        this.sujoGeral = true;
        return f as unknown as Valor;
      },
      'UNUserNotificationCenter.add(_:)': (_s, [pedido], ex) => {
        const p = (pedido as Obj).dados ?? {};
        const conteudo = p.conteudo as Obj | undefined;
        const gatilho = p.gatilho as Obj | undefined;
        const segundos = Number(gatilho?.dados?.segundos ?? 0);
        this.agendadas.push({
          titulo: String(conteudo?.campos.get('title') ?? ''), corpo: String(conteudo?.campos.get('body') ?? ''),
          quando: this.agora + segundos * 1000,
        });
        return ex.depois(0, () => ({ k: 'tupla', itens: [], rotulos: [] })) as unknown as Valor;
      },
      'UNUserNotificationCenter.removeAllPendingNotificationRequests()': () => { this.agendadas = []; return { k: 'tupla', itens: [], rotulos: [] }; },
      'UNMutableNotificationContent.init()': () => {
        const o = objeto('UNMutableNotificationContent', {});
        o.campos.set('title', '');
        o.campos.set('body', '');
        return o;
      },
      'UNTimeIntervalNotificationTrigger.init(timeInterval:repeats:)': (_s, [t]) => objeto('UNTimeIntervalNotificationTrigger', { segundos: Number(t) }),
      'UNNotificationRequest.init(identifier:content:trigger:)': (_s, [id, c, g]) => objeto('UNNotificationRequest', { id, conteudo: c, gatilho: g === NIL ? undefined : g }),
    };
  }

  /**
   * Deixa o tempo do aparelho passar: a resposta da rede chega, o
   * \`Task.sleep\` acorda. Sem isto, só o que já estava pronto roda.
   */
  passarTempo(ms: number) {
    const alvo = this.agora + ms;
    if (this.ex && this.estado !== 'fechado') {
      const ex = this.ex;
      this.protegido(() => ex.rodarLaco(alvo - this.base));
    }
    if (!this.ex) this.base = alvo;
    this.entregarVencidas();
    if (this.ex) this.assentar();
  }

  /** Redesenha, e roda o que o desenho e os toques deixaram pronto para agora — até nada mais mudar. */
  private assentar() {
    for (let volta = 0; volta < 8; volta++) {
      this.redesenhar();
      if (!this.ex) return;
      const ex = this.ex;
      const tinha = !ex.ocioso;
      this.protegido(() => ex.rodarLaco(ex.relogio));
      if (!this.ex) return;
      if (!tinha && !this.sujoGeral && ![...this.caches.values()].some(c => c.sujo)) break;
    }
    this.redesenhar();
  }

  /** O botão de início do iPhone: o aplicativo vai para o fundo, e nenhuma tela some. */
  inicio() { if (this.estado === 'aberto') this.estado = 'fundo'; }

  /** Volta do fundo, pelo ícone ou pelo seletor. */
  voltarDoFundo() { if (this.estado === 'fundo') { this.estado = 'aberto'; this.assentar(); } }

  /** Fechar o aplicativo pelo seletor: o processo acaba, e o `@State` vai junto. */
  encerrar() {
    this.base = this.agora;
    this.pedidoDeLicenca = null;
    this.estado = 'fechado';
    this.ex = null;
    this.arvoreAtual = null;
    this.estados.clear();
    this.visiveis.clear();
  }

  /** Girar: no iPhone nada é recriado. */
  girar() {
    this.orientacao = this.orientacao === 'retrato' ? 'paisagem' : 'retrato';
    if (this.estado === 'aberto') this.redesenhar();
  }

  arvore(): NoDeTela | null { return this.estado === 'aberto' ? this.arvoreAtual : null; }

  /* ── o que se toca ── */

  tocar(id: string) {
    const a = this.acoes.get(id);
    if (!a || this.estado !== 'aberto') return;
    if (a.tipo === 'licenca-sim' || a.tipo === 'licenca-nao') { this.responderLicenca(a.tipo === 'licenca-sim'); return; }
    this.protegido(() => {
      if (a.tipo === 'link' && a.pilha && a.destino !== undefined) {
        const p = this.pilhas.get(a.pilha) ?? [];
        p.push({ link: id, destino: a.destino });
        this.pilhas.set(a.pilha, p);
        this.sujoGeral = true;
        return;
      }
      if (a.tipo === 'alerta' && a.fn) {
        a.fn.chamar([]);
        a.ligacao?.escrever(false);
        return;
      }
      const r = a.fn?.chamar([]);
      if (r instanceof Futuro) this.ex!.tarefa(r);
    });
    this.assentar();
  }

  alternar(id: string) {
    const a = this.acoes.get(id);
    if (!a?.ligacao) return;
    this.protegido(() => a.ligacao!.escrever(!a.ligacao!.ler()));
    this.assentar();
  }

  digitar(id: string, texto: string) {
    const a = this.acoes.get(id);
    if (!a?.ligacao) return;
    this.protegido(() => a.ligacao!.escrever(texto));
    this.assentar();
  }

  passo(id: string, delta: number) {
    const a = this.acoes.get(id);
    if (!a?.ligacao) return;
    this.protegido(() => {
      const atual = Number(a.ligacao!.ler());
      const faixa = a.faixa as { ini: Valor; fim: Valor } | undefined;
      const novo = Math.max(Number(faixa?.ini ?? -Infinity), Math.min(Number(faixa?.fim ?? Infinity), atual + delta));
      if (novo !== atual) a.ligacao!.escrever(BigInt(novo));
    });
    this.assentar();
  }

  /** A seta de voltar da barra de navegação. */
  voltar() {
    for (const [k, p] of [...this.pilhas].reverse()) {
      if (p.length) {
        p.pop();
        this.pilhas.set(k, p);
        this.sujoGeral = true;
        this.assentar();
        return;
      }
    }
  }

  get podeVoltar(): boolean { return [...this.pilhas.values()].some(p => p.length > 0); }

  textos(): string[] {
    const r: string[] = [];
    const andar = (n: NoDeTela | null) => {
      if (!n) return;
      for (const k of ['texto', 'titulo', 'placeholder']) {
        const v = n.props[k];
        if (typeof v === 'string' && v) r.push(v);
      }
      for (const f of Object.values(n.filhos)) {
        if (Array.isArray(f)) f.forEach(andar);
        else andar(f);
      }
    };
    andar(this.arvore());
    return r;
  }

  /** Os identificadores do que se toca, com o texto de cada um, na ordem da tela. */
  tocaveis(): { id: string; tipo: string; texto: string }[] {
    const r: { id: string; tipo: string; texto: string }[] = [];
    const textoDe = (n: NoDeTela | null): string => {
      if (!n) return '';
      const proprio = ['texto', 'titulo'].map(k => n.props[k]).filter(x => typeof x === 'string').join(' ');
      return [proprio, ...Object.values(n.filhos).flatMap(f => (Array.isArray(f) ? f.map(textoDe) : [textoDe(f)]))].filter(Boolean).join(' ').trim();
    };
    const andar = (n: NoDeTela | null) => {
      if (!n) return;
      if (n.props.tocavel) r.push({ id: n.id, tipo: n.tipo, texto: textoDe(n) });
      for (const f of Object.values(n.filhos)) {
        if (Array.isArray(f)) f.forEach(andar);
        else andar(f);
      }
    };
    andar(this.arvore());
    return r;
  }

  acharTocavel(texto: string, tipo?: string): string | undefined {
    return this.tocaveis().find(t => (!tipo || t.tipo === tipo) && t.texto.includes(texto))?.id;
  }

  /* ── o desenho ── */

  private mudou(o: Estado | Obj) {
    if (o.k === 'estado') {
      const dono = o.dono as string | undefined;
      if (dono) { const c = this.caches.get(dono); if (c) c.sujo = true; } else this.sujoGeral = true;
      return;
    }
    for (const c of this.caches.values()) if (c.observados.has(o)) c.sujo = true;
  }

  private protegido(f: () => void) {
    if (!this.ex) return;
    try {
      f();
    } catch (e) {
      if (e instanceof Falha) { this.cair(e); return; }
      if (e instanceof SemFim) { this.cair(new Falha('O aplicativo travou: um laço não terminou.', null, 0)); return; }
      if (e instanceof RangeError) { this.cair(new Falha('O aplicativo caiu: uma função chamou a si mesma sem parar.', null, 0)); return; }
      throw e;
    }
  }

  private cair(f: Falha) {
    const arquivo = f.arquivo && f.arquivo !== '?' ? f.arquivo : '';
    const linha = arquivo ? linhaEColuna(this.arquivos[arquivo] ?? '', f.ini).linha : 0;
    const texto = arquivo ? `${PRODUTO}/${arquivo.split('/').pop()}:${linha}: ${f.mensagem}` : f.mensagem.startsWith('O ') ? `[simulador] ${f.mensagem}` : `Swift/ContiguousArrayBuffer.swift:690: ${f.mensagem}`;
    this.console.push({ texto, tipo: 'erro' });
    this.queda = { mensagem: f.mensagem, arquivo, linha };
    this.estado = 'fechado';
    this.ex = null;
    this.arvoreAtual = null;
  }

  private redesenhar() {
    if (!this.ex || this.estado !== 'aberto' || this.redesenhando) return;
    this.redesenhando = true;
    try {
      for (let volta = 0; volta < 6; volta++) {
        const antes = this.ex.saida.length;
        this.acoes.clear();
        this.alertas = [];
        const novosVisiveis = new Map<string, Ciclo>();
        const vivos = new Set<string>();
        let arvore: NoDeTela | null = null;
        this.protegido(() => {
          const filhos = this.montarLista(this.raiz, 'app', { visiveis: novosVisiveis, vivos, pilha: null });
          const alertas = this.alertas.map(a => this.noDoAlerta(a));
          if (this.pedidoDeLicenca) alertas.push(this.caixaDeLicenca());
          arvore = { id: 'app', tipo: 'App', props: {}, filhos: { tela: filhos[0] ?? null, alertas } };
        });
        if (!this.ex) return;
        this.descarregarConsole(antes);
        this.arvoreAtual = arvore;
        this.sujoGeral = false;
        for (const k of [...this.estados.keys()]) if (![...vivos].some(v => k === v || k.startsWith(`${v}/`))) this.estados.delete(k);
        for (const k of [...this.caches.keys()]) if (!vivos.has(k)) this.caches.delete(k);
        /* O ciclo de vida: quem saiu da árvore some, quem entrou aparece — e um `onAppear` pode mudar estado. */
        const sumiram = [...this.visiveis].filter(([k]) => !novosVisiveis.has(k));
        const apareceram = [...novosVisiveis].filter(([k]) => !this.visiveis.has(k));
        this.visiveis = novosVisiveis;
        if (!sumiram.length && !apareceram.length) break;
        const antes2 = this.ex.saida.length;
        this.protegido(() => {
          for (const [, c] of sumiram) if (c.qual === 'some' && c.acao) c.acao.chamar([]);
          for (const [, c] of apareceram) {
            if (c.qual === 'aparece' && c.acao) c.acao.chamar([]);
            /* O \`.task\` começa quando a tela aparece, e roda por conta própria. */
            if (c.qual === 'tarefa' && c.acao) { const r = c.acao.chamar([]); if (r instanceof Futuro) this.ex!.tarefa(r); }
          }
        });
        if (!this.ex) return;
        this.descarregarConsole(antes2);
        if (![...this.caches.values()].some(c => c.sujo) && !this.sujoGeral) break;
      }
    } finally {
      this.redesenhando = false;
    }
  }

  private descarregarConsole(desde: number) {
    if (!this.ex) return;
    const novo = this.ex.saida.slice(desde);
    if (!novo) return;
    for (const l of novo.replace(/\n$/, '').split('\n')) this.console.push({ texto: l, tipo: 'saida' });
  }

  /** A caixa do sistema, com as palavras do iOS: ela é do sistema, e não do app. */
  private caixaDeLicenca(): NoDeTela {
    this.acoes.set('sistema:licenca:nao', { tipo: 'licenca-nao' });
    this.acoes.set('sistema:licenca:sim', { tipo: 'licenca-sim' });
    return {
      id: 'sistema:licenca', tipo: 'Alerta',
      props: { titulo: `“${PRODUTO}” Would Like to Send You Notifications`, mensagem: 'Notifications may include alerts, sounds, and icon badges. These can be configured in Settings.' },
      filhos: { botoes: [
        { id: 'sistema:licenca:nao', tipo: 'Button', props: { titulo: 'Don’t Allow', tocavel: true }, filhos: {} },
        { id: 'sistema:licenca:sim', tipo: 'Button', props: { titulo: 'Allow', tocavel: true }, filhos: {} },
      ] },
    };
  }

  private noDoAlerta(a: { id: string; titulo: string; ligacao: Ligacao; acoes: Fn }): NoDeTela {
    const botoes: NoDeTela[] = [];
    const corpo = a.acoes.chamar([]);
    const itens: Valor[] = typeof corpo === 'object' && corpo !== null && corpo.k === 'lista' ? corpo.itens : [corpo];
    itens.forEach((b, i) => {
      const d = dadosDe(b);
      if (!d || d.tela !== 'Button') return;
      const id = `${a.id}/botao${i}`;
      this.acoes.set(id, { tipo: 'alerta', fn: d.props.acao as Fn, ligacao: a.ligacao });
      botoes.push({ id, tipo: 'Button', props: { titulo: d.props.titulo as string, tocavel: true }, filhos: {} });
    });
    if (!botoes.length) {
      const id = `${a.id}/ok`;
      this.acoes.set(id, { tipo: 'alerta', fn: { k: 'fn', nome: 'ok', chamar: () => ({ k: 'tupla', itens: [], rotulos: [] }) }, ligacao: a.ligacao });
      botoes.push({ id, tipo: 'Button', props: { titulo: 'OK', tocavel: true }, filhos: {} });
    }
    return { id: a.id, tipo: 'Alerta', props: { titulo: a.titulo }, filhos: { botoes } };
  }

  /** Uma tela pode virar várias (`ForEach`, o corpo de tela): devolve a lista. */
  private montarLista(v: Valor, caminho: string, ctx: Contexto): NoDeTela[] {
    if (v === NIL || v === undefined) return [];
    if (typeof v === 'object' && v.k === 'lista') {
      return (v as Lista).itens.flatMap((x, i) => this.montarLista(x, `${caminho}.${i}`, ctx));
    }
    const d = dadosDe(v);
    if (d?.tela === 'ForEach') return this.linhas(d, caminho, ctx);
    if (d?.tela === 'Group') return this.montarLista(d.conteudo!.chamar([]), `${caminho}.g`, ctx);
    if (d?.tela === 'EmptyView') return [];
    const n = this.montar(v, caminho, ctx);
    return n ? [n] : [];
  }

  private linhas(d: DadosDeTela, caminho: string, ctx: Contexto): NoDeTela[] {
    const itens = this.ex!.iterar(d.dados!);
    return itens.flatMap((item, i) => {
      const id = this.identidadeDoItem(item, i);
      return this.montarLista(d.linha!.chamar([item]), `${caminho}[${id}]`, ctx);
    });
  }

  /** O item da lista se reconhece pelo `id`, e não pela posição: apagar o primeiro não troca o estado dos outros. */
  private identidadeDoItem(item: Valor, i: number): string {
    if (typeof item === 'object' && item !== null && item.k === 'obj') {
      const id = item.campos.get('id');
      if (id !== undefined) return chave(id);
    }
    if (typeof item === 'bigint' || typeof item === 'string') return chave(item);
    return String(i);
  }

  private montar(v: Valor, caminho: string, ctx: Contexto): NoDeTela | null {
    if (v === NIL) return null;
    if (typeof v !== 'object') return null;
    if (v.k === 'lista') {
      const itens = this.montarLista(v, caminho, ctx);
      return itens.length === 1 ? itens[0] : { id: caminho, tipo: 'VStack', props: { alinhamento: 'center', espaco: null }, filhos: { itens } };
    }
    if (v.k !== 'obj') return null;
    const d = dadosDe(v);
    if (!d) return this.montarTelaDoPrograma(v, caminho, ctx);
    const p = d.props;
    const conteudo = (sufixo = 'c') => (d.conteudo ? this.montarLista(d.conteudo.chamar([]), `${caminho}/${sufixo}`, ctx) : []);
    const str = (x: Valor | undefined) => (typeof x === 'string' ? x : x === undefined || x === NIL ? null : this.ex!.descrever(x));
    switch (d.tela) {
      case 'WindowGroup': return this.montarLista(d.conteudo!.chamar([]), `${caminho}/janela`, ctx)[0] ?? null;
      case 'Text': return { id: caminho, tipo: 'Text', props: { texto: str(p.texto) ?? '' }, filhos: {} };
      case 'Image': {
        const s = str(p.simbolo) ?? '';
        return { id: caminho, tipo: 'Image', props: { simbolo: s }, filhos: {} };
      }
      case 'Label': return { id: caminho, tipo: 'Label', props: { titulo: str(p.titulo), simbolo: str(p.simbolo) }, filhos: {} };
      case 'Spacer': case 'Divider': return { id: caminho, tipo: d.tela, props: {}, filhos: {} };
      case 'ProgressView': return { id: caminho, tipo: 'ProgressView', props: { titulo: str(p.titulo) }, filhos: {} };
      case 'VStack': case 'HStack': case 'ZStack':
        return { id: caminho, tipo: d.tela, props: { alinhamento: valorDaMarca(p.alinhamento as Valor) ?? 'center', espaco: p.espaco === NIL || p.espaco === undefined ? null : Number(p.espaco) }, filhos: { itens: conteudo() } };
      case 'ScrollView': return { id: caminho, tipo: 'ScrollView', props: {}, filhos: { itens: conteudo() } };
      case 'List': {
        const itens = d.dados !== undefined ? this.linhas(d, `${caminho}/l`, ctx) : conteudo();
        return { id: caminho, tipo: 'List', props: {}, filhos: { itens } };
      }
      case 'Section': return { id: caminho, tipo: 'Section', props: { titulo: str(p.titulo) }, filhos: { itens: conteudo() } };
      case 'Button': {
        this.acoes.set(caminho, { tipo: 'botao', fn: p.acao as Fn });
        const label = d.rotulo ? this.montarLista((d.rotulo as Fn).chamar([]), `${caminho}/r`, ctx) : [];
        return { id: caminho, tipo: 'Button', props: { titulo: str(p.titulo), tocavel: !ctx.desligado }, filhos: { label } };
      }
      case 'Toggle': {
        const l = p.ligacao as Ligacao;
        this.acoes.set(caminho, { tipo: 'alternar', ligacao: l });
        return { id: caminho, tipo: 'Toggle', props: { titulo: str(p.titulo), ligado: !!l.ler(), tocavel: !ctx.desligado }, filhos: {} };
      }
      case 'TextField': {
        const l = p.ligacao as Ligacao;
        this.acoes.set(caminho, { tipo: 'campo', ligacao: l });
        return { id: caminho, tipo: 'TextField', props: { placeholder: str(p.placeholder), valor: str(l.ler()) ?? '' }, filhos: {} };
      }
      case 'Stepper': {
        const l = p.ligacao as Ligacao;
        this.acoes.set(caminho, { tipo: 'passo', ligacao: l, faixa: p.faixa });
        return { id: caminho, tipo: 'Stepper', props: { titulo: str(p.titulo), valor: Number(l.ler()), tocavel: !ctx.desligado }, filhos: {} };
      }
      case 'NavigationStack': return this.montarPilha(d, caminho, ctx);
      case 'NavigationLink': {
        if (ctx.pilha) this.acoes.set(caminho, { tipo: 'link', destino: d.destino, pilha: ctx.pilha });
        const label = d.rotulo ? this.montarLista((d.rotulo as Fn).chamar([]), `${caminho}/r`, ctx) : [];
        return { id: caminho, tipo: 'NavigationLink', props: { titulo: str(p.titulo), tocavel: !!ctx.pilha && !ctx.desligado }, filhos: { label } };
      }
      case 'Mod': return this.montarModificador(d, caminho, ctx);
      default: return null;
    }
  }

  private montarPilha(d: DadosDeTela, caminho: string, ctx: Contexto): NoDeTela {
    const pilha = this.pilhas.get(caminho) ?? [];
    this.pilhas.set(caminho, pilha);
    /* O estado de quem ficou embaixo na pilha continua vivo: voltar o encontra como estava. */
    ctx.vivos.add(`${caminho}/raiz`);
    pilha.forEach((_, k) => ctx.vivos.add(`${caminho}/dest${k}`));
    const c2: Contexto = { ...ctx, pilha: caminho, titulo: {} };
    let conteudo: NoDeTela | null;
    const topo = pilha.length - 1;
    if (topo < 0) {
      conteudo = this.montarLista(d.conteudo!.chamar([]), `${caminho}/raiz`, c2)[0] ?? null;
    } else {
      /* Os de baixo não estão na tela, mas os links deles continuam valendo para o destino ser refeito. */
      const destino = pilha[topo].destino;
      const valor = typeof destino === 'object' && destino !== null && destino.k === 'fn' ? destino.chamar([]) : destino;
      conteudo = this.montarLista(valor as Valor, `${caminho}/dest${topo}`, c2)[0] ?? null;
    }
    return {
      id: caminho, tipo: 'Pilha',
      props: { titulo: c2.titulo?.v ?? '', podeVoltar: topo >= 0, grande: topo < 0 },
      filhos: { conteudo },
    };
  }

  private montarModificador(d: DadosDeTela, caminho: string, ctx: Contexto): NoDeTela | null {
    const { nome, args } = d.mod!;
    const marcaDe = (x: Valor | undefined) => (x === undefined || x === NIL ? undefined : valorDaMarca(x as Valor));
    const base = (c: Contexto = ctx) => this.montarLista(d.base!, `${caminho}/b`, c);
    const embrulhar = (props: Record<string, unknown>, c: Contexto = ctx): NoDeTela => {
      const filhos = base(c);
      return { id: caminho, tipo: 'Mod', props, filhos: { itens: filhos } };
    };
    switch (nome) {
      case 'padding()': return embrulhar({ padding: [16, 16, 16, 16] });
      case 'padding(_:)': { const t = Number(args[0]); return embrulhar({ padding: [t, t, t, t] }); }
      case 'padding(_:_:)': {
        const lado = marcaDe(args[0]) as string;
        const t = args[1] === NIL || args[1] === undefined ? 16 : Number(args[1]);
        const pad = [0, 0, 0, 0];
        const lados: Record<string, number[]> = { all: [0, 1, 2, 3], top: [0], trailing: [1], bottom: [2], leading: [3], horizontal: [1, 3], vertical: [0, 2] };
        for (const k of lados[lado] ?? []) pad[k] = t;
        return embrulhar({ padding: pad });
      }
      case 'font(_:)': {
        const f = marcaDe(args[0]) as string | undefined;
        if (!f) return embrulhar({});
        if (f.startsWith('system:')) return embrulhar({ fonte: { tamanho: Number(f.slice(7)), peso: 400 } });
        return embrulhar({ fonte: FONTES_DO_IOS[f] });
      }
      case 'bold()': return embrulhar({ negrito: true });
      case 'italic()': return embrulhar({ italico: true });
      case 'monospacedDigit()': return embrulhar({ digitos: true });
      case 'imageScale(_:)': {
        const e = marcaDe(args[0]) as string;
        return embrulhar({ fonte: { tamanho: e === 'large' ? 22 : e === 'small' ? 13 : 17, peso: 400 } });
      }
      case 'foregroundStyle(_:)': case 'foregroundColor(_:)': {
        const c = marcaDe(args[0]) as string | undefined;
        return embrulhar({ cor: c ? CORES_DO_IOS[c] ?? c : undefined });
      }
      case 'background(_:)': { const c = marcaDe(args[0]) as string; return embrulhar({ fundo: CORES_DO_IOS[c] ?? c }); }
      case 'tint(_:)': { const c = marcaDe(args[0]) as string | undefined; return embrulhar({ tint: c ? CORES_DO_IOS[c] ?? c : undefined }); }
      case 'frame(width:height:alignment:)':
        return embrulhar({ largura: args[0] === NIL ? undefined : Number(args[0]), altura: args[1] === NIL ? undefined : Number(args[1]), alinhamento: marcaDe(args[2]) });
      case 'frame(maxWidth:maxHeight:alignment:)':
        return embrulhar({ maxLargura: args[0] === NIL ? undefined : Number(args[0]), maxAltura: args[1] === NIL ? undefined : Number(args[1]), alinhamento: marcaDe(args[2]) });
      case 'opacity(_:)': return embrulhar({ opacidade: Number(args[0]) });
      case 'cornerRadius(_:)': return embrulhar({ cantos: Number(args[0]) });
      case 'multilineTextAlignment(_:)': return embrulhar({ alinhamentoTexto: marcaDe(args[0]) });
      case 'buttonStyle(_:)': return embrulhar({ estiloBotao: marcaDe(args[0]) });
      case 'listStyle(_:)': return embrulhar({ estiloLista: marcaDe(args[0]) });
      case 'disabled(_:)': return embrulhar({ desligado: !!args[0] }, { ...ctx, desligado: ctx.desligado || !!args[0] });
      case 'navigationTitle(_:)': {
        const n = embrulhar({});
        if (ctx.titulo && ctx.titulo.v === undefined) ctx.titulo.v = String(args[0]);
        return n;
      }
      case 'onAppear(perform:)': case 'onDisappear(perform:)': case 'task(_:)': {
        const acao = args[0] === NIL ? null : args[0] as Fn;
        ctx.visiveis.set(`${caminho}:${nome}`, { acao, qual: nome === 'task(_:)' ? 'tarefa' : nome.startsWith('onAppear') ? 'aparece' : 'some' });
        return embrulhar({});
      }
      /* A identidade dada à mão: com outro valor, é outra tela — o `@State` começa de novo e o `onAppear` roda outra vez. */
      case 'id(_:)': {
        const filhos = this.montarLista(d.base!, `${caminho}/id(${chave(args[0] as Valor)})`, ctx);
        return { id: caminho, tipo: 'Mod', props: {}, filhos: { itens: filhos } };
      }
      case 'onTapGesture(perform:)': {
        this.acoes.set(caminho, { tipo: 'toque', fn: args[0] as Fn });
        return embrulhar({ tocavel: !ctx.desligado });
      }
      case 'alert(_:isPresented:actions:)': {
        const l = args[1] as Ligacao;
        if (l.ler()) this.alertas.push({ id: `${caminho}/alerta`, titulo: String(args[0]), ligacao: l, acoes: args[2] as Fn });
        return embrulhar({});
      }
      default: return embrulhar({});
    }
  }

  /**
   * A tela escrita no programa: o estado volta pela identidade, e o `body`
   * só roda de novo se a tela mudou.
   */
  private montarTelaDoPrograma(v: Obj, caminho: string, ctx: Contexto): NoDeTela | null {
    const chaveDaTela = `${caminho}#${v.tipo.nome}`;
    ctx.vivos.add(chaveDaTela);
    let guardado = this.estados.get(chaveDaTela);
    const novos = new Map<string, Estado>();
    for (const [nome, x] of v.campos) if (typeof x === 'object' && x !== null && x.k === 'estado') novos.set(nome, x);
    if (!guardado) {
      for (const e of novos.values()) e.dono = chaveDaTela;
      guardado = novos;
      this.estados.set(chaveDaTela, guardado);
    } else {
      for (const [nome, e] of guardado) v.campos.set(nome, e);
    }
    const assinatura = [...v.campos].filter(([, x]) => !(typeof x === 'object' && x !== null && x.k === 'estado'))
      .map(([k, x]) => `${k}=${typeof x === 'object' && x !== null && x.k === 'ligacao' ? chave(x.ler()) : chave(x)}`).join(';');
    let c = this.caches.get(chaveDaTela);
    if (!c || c.sujo || c.assinatura !== assinatura) {
      const prop = this.ex!.propNoTipo(v.tipo, 'body')!;
      this.corpos.set(v.tipo.nome, (this.corpos.get(v.tipo.nome) ?? 0) + 1);
      const corpo = this.ex!.lerProp(v, prop, { arquivo: v.tipo.arquivo });
      const observados = new Set<Obj>();
      const juntar = (x: Valor | undefined, fundo = 0) => {
        if (fundo > 3 || x === undefined || typeof x !== 'object' || x === null) return;
        if (x.k === 'obj' && x.tipo.atributos.has('Observable')) observados.add(x);
        if (x.k === 'estado') juntar(x.v, fundo + 1);
        if (x.k === 'ligacao') juntar(x.ler(), fundo + 1);
        if (x.k === 'lista') x.itens.forEach(i => juntar(i, fundo + 1));
      };
      for (const x of v.campos.values()) juntar(x);
      c = { assinatura, corpo, sujo: false, observados };
      this.caches.set(chaveDaTela, c);
    }
    return this.montarLista(c.corpo, `${chaveDaTela}/body`, ctx)[0] ?? null;
  }

  /** O valor de uma propriedade da tela de partida, para as metas conferirem o estado sem desenhar. */
  executor(): Executor | null { return this.ex; }
}

interface Contexto {
  visiveis: Map<string, Ciclo>;
  vivos: Set<string>;
  pilha: string | null;
  /** O título da barra: o primeiro `navigationTitle` que a tela do topo da pilha declarar. */
  titulo?: { v?: string };
  desligado?: boolean;
}

export { copiar };
