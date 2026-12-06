import { lerPrograma, formatarProblemas, ordenar, type PastaDart } from './dartSimulado';
import { analisarDart } from './dartAnalisador';
import {
  Executor, FuturoDart, ListaDart, MapaDart, ObjetoDart, FuncaoDart, ValorDeEnum, type Valor,
} from './dartExecucao';
import { respostaDaBrasilApi } from './brasilApiGuardada';
import { ICONES_DO_FLUTTER, PRIMEIRO_CODIGO_DE_ICONE } from './iconesDoFlutter';

/**
 * O aplicativo do Flutter rodando: o programa compilado, a árvore de
 * elementos que guarda o estado entre uma reconstrução e outra, a pilha de
 * telas do `Navigator`, o disco do aparelho e a rede.
 *
 * É o que o Flutter faz por baixo, na parte que a vereda ensina. Três
 * decisões dele erram calado se invertidas:
 *
 * - **o estado mora no elemento, e não no widget.** O widget é refeito a
 *   cada `build`; o `State` sobrevive enquanto o elemento ocupar o mesmo
 *   lugar com a mesma classe e a mesma chave. É isso que deixa o placar com
 *   o número que tinha quando a tela de cima reconstrói — e é isso que faz
 *   mudar a variável sem `setState` não mudar nada na tela, que é a lição do
 *   requisito 4.2;
 * - **`setState` reconstrói só aquele elemento e os de baixo.** Reconstruir a
 *   árvore inteira daria o mesmo desenho e outro console: o `print` dentro
 *   do `build` do pai sairia a cada toque no filho, e a lição do ciclo de
 *   vida mostraria uma ordem que o Flutter não tem;
 * - **nada roda enquanto se desenha.** O que um `await` deixou para depois
 *   espera o quadro terminar, como no Flutter, onde um `setState` no meio de
 *   um `build` é erro.
 *
 * O desenho em si — cor, tamanho, sombra — é da tela (`TelaDoFlutter.tsx`).
 * Daqui sai uma árvore de nós com o que cada widget pediu.
 */

export type Aparelho = 'android' | 'iphone';
export type Orientacao = 'retrato' | 'paisagem';
export type ValorGuardado = string | bigint | number | boolean | string[];
/** O armazenamento do aparelho: sobrevive a fechar o aplicativo, e não a desinstalar. */
export type Disco = Map<string, ValorGuardado>;

export interface LinhaDoConsole { tipo: 'saida' | 'erro' | 'sistema'; texto: string }

/** O que a tela desenha: o tipo do widget, o que ele pediu e os de dentro. */
export interface NoDeTela {
  id: string;
  tipo: string;
  props: Record<string, unknown>;
  filhos: Record<string, NoDeTela | NoDeTela[] | null>;
}

/** Um nó do inspetor: a árvore de widgets como o Flutter DevTools a mostra. */
export interface NoDaArvore { classe: string; doPrograma: boolean; comEstado: boolean; filhos: NoDaArvore[] }

/** O que aconteceu com cada `State`, na ordem — o ciclo de vida, visto de fora. */
export interface EventoDoCiclo { classe: string; evento: 'createState' | 'initState' | 'build' | 'didUpdateWidget' | 'dispose' }

interface Rota {
  id: number;
  /** O widget da tela, guardado: o construtor da rota roda uma vez. */
  widget: ObjetoDart | null;
  construtor: FuncaoDart | null;
  futuro: FuturoDart | null;
  dialogo: boolean;
  nome: string | null;
  argumentos: Valor;
}

interface Elemento {
  chave: string;
  widget: ObjetoDart;
  classe: string;
  doPrograma: boolean;
  estado: ObjetoDart | null;
  contexto: ObjetoDart;
  filhos: { slot: string; el: Elemento }[];
  pai: Elemento | null;
  profundidade: number;
  sujo: boolean;
  rota: Rota | null;
  erro: string | null;
}

/** O aparelho como moldura: os dois celulares, e um tablet de cada sistema para a tela grande. */
export type Moldura = Aparelho | 'ipad' | 'tablet';

export const TAMANHO_DA_TELA: Record<Moldura, { largura: number; altura: number }> = {
  android: { largura: 360, altura: 760 },
  iphone: { largura: 390, altura: 844 },
  ipad: { largura: 820, altura: 1180 },
  tablet: { largura: 800, altura: 1280 },
};

const DEMORA_DA_REDE = 800;
const DEMORA_DO_DISCO = 30;
const LIMITE_DE_ITENS = 200;

export interface ResultadoDaCompilacao {
  ok: boolean;
  erro: string | null;
}

/** Uma notificação local que o app mostrou. */
export interface NotificacaoDoFlutter { id: number; titulo: string; texto: string; visivel: boolean }

/** A licença de notificar, do jeito que o `permission_handler` a devolve. */
export type EstadoDaLicenca = 'nunca' | 'denied' | 'granted' | 'permanentlyDenied';

export interface OpcoesDoApp {
  aparelho?: Moldura;
  orientacao?: Orientacao;
  disco?: Disco;
  rede?: boolean;
  principal?: string;
}

/* A mesma pasta compila igual: as tarefas abrem o aplicativo várias vezes
   seguidas, e analisar a biblioteca do Flutter a cada abertura seria
   trabalho repetido. Guarda as últimas, e não todas. */
const compiladas = new Map<string, ReturnType<typeof compilarSemGuardar>>();

/** Compila sem rodar: o `flutter build` e o primeiro passo do `flutter run`. */
export function compilarFlutter(pasta: PastaDart, principal = 'lib/main.dart') {
  const chave = JSON.stringify([principal, pasta]);
  const ja = compiladas.get(chave);
  if (ja) return ja;
  const r = compilarSemGuardar(pasta, principal);
  compiladas.set(chave, r);
  if (compiladas.size > 24) compiladas.delete(compiladas.keys().next().value!);
  return r;
}

function compilarSemGuardar(pasta: PastaDart, principal: string) {
  const lido = lerPrograma(pasta, principal);
  if (lido.problemas.length) {
    return { ok: false as const, erro: formatarProblemas(lido.problemas, pasta), problemas: lido.problemas, arvores: lido.arvores, analise: null };
  }
  const analise = analisarDart(lido.arvores);
  if (analise.problemas.length) {
    const ordenados = ordenar(analise.problemas, lido.arvores);
    return { ok: false as const, erro: formatarProblemas(ordenados, pasta), problemas: ordenados, arvores: lido.arvores, analise };
  }
  return { ok: true as const, erro: null, problemas: [], arvores: lido.arvores, analise };
}

export class AppFlutter {
  console: LinhaDoConsole[] = [];
  ciclo: EventoDoCiclo[] = [];
  /** As classes de widget que já ocuparam uma tela da pilha. */
  telasVisitadas = new Set<string>();
  erroDeCompilacao: string | null = null;
  fechado = false;
  aparelho: Moldura;
  orientacao: Orientacao;
  disco: Disco;
  rede: boolean;
  /** A licença de notificar: é do aparelho, e sobrevive a fechar o app. */
  licenca: EstadoDaLicenca = 'nunca';
  /** Quantas vezes a caixa foi negada: no Android, a segunda negação não deixa perguntar de novo. */
  private negacoes = 0;
  notificacoes: NotificacaoDoFlutter[] = [];
  private pedidoDeLicenca: FuturoDart | null = null;
  aviso: { widget: ObjetoDart } | null = null;

  private sessao: Executor | null = null;
  private widgetRaiz: ObjetoDart | null = null;
  private raiz: Elemento | null = null;
  private rotas: Rota[] = [];
  private proximaRota = 1;
  private estados = new Map<ObjetoDart, Elemento>();
  private dependentesDaMidia = new Set<Elemento>();
  private prefs: ObjetoDart | null = null;
  private errosDoQuadro = new Set<string>();

  constructor(private pasta: PastaDart, opcoes: OpcoesDoApp = {}) {
    this.aparelho = opcoes.aparelho ?? 'android';
    this.orientacao = opcoes.orientacao ?? 'retrato';
    this.disco = opcoes.disco ?? new Map();
    this.rede = opcoes.rede ?? true;
    this.principal = opcoes.principal ?? 'lib/main.dart';
    this.abrir();
  }

  private principal: string;

  get rodando(): boolean { return !!this.sessao && !this.fechado; }

  /** Abre o aplicativo do zero, como tocar no ícone depois de fechá-lo. */
  abrir() {
    this.fechado = false;
    this.sessao = null;
    this.raiz = null;
    this.rotas = [];
    this.estados.clear();
    this.dependentesDaMidia.clear();
    this.prefs = null;
    this.aviso = null;
    this.widgetRaiz = null;
    this.pedidoDeLicenca = null;
    const c = compilarFlutter(this.pasta, this.principal);
    if (!c.ok) {
      this.erroDeCompilacao = c.erro;
      this.console.push({ tipo: 'erro', texto: c.erro ?? '' });
      return;
    }
    this.erroDeCompilacao = null;
    const a = c.analise!;
    this.sessao = new Executor(c.arvores, {
      comoDouble: a.comoDouble, conjuntosVazios: a.conjuntosVazios, importados: a.importados, prefixos: a.prefixos,
      nativo: (nome, args) => this.nativo(nome, args),
      aoErroNaoTratado: texto => this.console.push({ tipo: 'erro', texto }),
    });
    const r = this.sessao.iniciar();
    this.recolherSaida();
    if (!r.ok) { this.console.push({ tipo: 'erro', texto: r.erro }); return; }
    if (!this.widgetRaiz) {
      /* O `main` assíncrono espera o plugin antes do `runApp`: a tela monta quando ele chegar. */
      if (this.sessao.proximoEvento === null) this.console.push({ tipo: 'sistema', texto: 'O programa terminou sem chamar runApp: nada aparece na tela.' });
      return;
    }
    this.raiz = this.montar(this.widgetRaiz, null, 'raiz', null);
    this.estabilizar();
  }

  /** Fechar de verdade: o processo acaba, e só o disco fica. */
  fechar() {
    this.fechado = true;
    this.sessao = null;
    this.raiz = null;
    this.console.push({ tipo: 'sistema', texto: 'Aplicativo fechado. O que estava na memória se perdeu; o que foi gravado no aparelho continua lá.' });
  }

  /* ── O programa pedindo coisas de fora ─────────────────────────────── */

  private nativo(nome: string, a: Valor[]): Valor {
    const s = this.sessao!;
    switch (nome) {
      case 'runApp':
        this.widgetRaiz = a[0] as ObjetoDart;
        if (this.raiz) {
          this.desmontar(this.raiz);
          this.raiz = this.montar(this.widgetRaiz, null, 'raiz', null);
        }
        return null;
      case 'setState': {
        const el = this.estados.get(a[0] as ObjetoDart);
        if (el) el.sujo = true;
        return null;
      }
      case 'erro': return s.lancarErro(a[0] as string);
      case 'midia': {
        const el = this.elementoDe(a[0]);
        if (el) this.dependentesDaMidia.add(el);
        const { largura, altura } = this.tamanho();
        const tam = s.novo('Size', [largura, altura]);
        return s.novo('MediaQueryData', [tam, s.valorDeEnum('Orientation', this.orientacao === 'retrato' ? 'portrait' : 'landscape')], new Map(), '__');
      }
      case 'tema': {
        const app = this.raiz && this.acharApp(this.raiz);
        const t = app ? s.lerCampo(app.widget, 'theme') : null;
        return t ?? s.novo('ThemeData');
      }
      case 'navegar.empurrar': {
        const rota = a[1] as ObjetoDart;
        const r = this.novaRota({ widget: null, construtor: s.lerCampo(rota, 'builder') as FuncaoDart, dialogo: false, nome: null, argumentos: null });
        if (a[2] === true && this.rotas.length > 1) this.tirarRota(this.rotas.length - 2, null);
        return r.futuro;
      }
      case 'navegar.nomeada': {
        const app = this.raiz && this.acharApp(this.raiz);
        const mapa = app ? s.lerCampo(app.widget, 'routes') : null;
        const par = mapa instanceof MapaDart ? [...mapa.m.values()].find(([k]) => k === a[1]) : undefined;
        if (!par) return s.lancarErro(`Could not find a generator for route RouteSettings("${String(a[1])}", ${s.textoDe(a[2] ?? null)}) in the _WidgetsAppState.`);
        return this.novaRota({ widget: null, construtor: par[1] as FuncaoDart, dialogo: false, nome: a[1] as string, argumentos: a[2] ?? null }).futuro;
      }
      case 'navegar.dialogo':
        return this.novaRota({ widget: null, construtor: a[1] as FuncaoDart, dialogo: true, nome: null, argumentos: null }).futuro;
      case 'navegar.voltar': {
        if (this.rotas.length <= 1) {
          this.console.push({ tipo: 'sistema', texto: 'Navigator.pop na primeira tela: não há tela embaixo para onde voltar.' });
          return null;
        }
        this.tirarRota(this.rotas.length - 1, a[1] ?? null);
        return null;
      }
      case 'navegar.podeVoltar': return this.rotas.length > 1;
      case 'navegar.rota': {
        const el = this.elementoDe(a[0]);
        const r = el?.rota ?? this.rotas[0];
        if (!r) return null;
        const ajustes = s.novo('RouteSettings', [], new Map<string, Valor>([['name', r.nome], ['arguments', r.argumentos]]));
        return s.novo('ModalRoute', [ajustes], new Map(), '__');
      }
      case 'aviso': {
        const w = a[0] as ObjetoDart;
        this.aviso = { widget: w };
        this.sujarApp();
        const ms = this.milissegundos(s.lerCampo(w, 'duration'));
        s.depois(ms, () => {
          if (this.aviso?.widget !== w) return;
          this.aviso = null;
          this.sujarApp();
        });
        return null;
      }
      case 'prefs.instancia': {
        const f = new FuturoDart('SharedPreferences');
        if (!this.prefs) this.prefs = s.novo('SharedPreferences', [], new Map(), '__') as ObjetoDart;
        const p = this.prefs;
        s.depois(DEMORA_DO_DISCO, () => s.completar(f, true, p));
        return f;
      }
      case 'prefs.ler': {
        const v = this.disco.get(a[0] as string);
        if (v === undefined) return null;
        const tipo = Array.isArray(v) ? 'List<String>' : typeof v === 'string' ? 'String' : typeof v === 'bigint' ? 'int' : typeof v === 'number' ? 'double' : 'bool';
        if (tipo !== a[1]) s.lancarComo('TypeError', `type '${tipo === 'List<String>' ? 'List<Object?>' : tipo}' is not a subtype of type '${a[1] as string}?' in type cast`);
        return Array.isArray(v) ? new ListaDart([...v], 'String') : v;
      }
      case 'prefs.tem': return this.disco.has(a[0] as string);
      case 'prefs.gravar': {
        const v = a[1];
        this.disco.set(a[0] as string, v instanceof ListaDart ? v.itens.map(x => s.textoDe(x)) : v as ValorGuardado);
        return this.prometer(true, DEMORA_DO_DISCO);
      }
      case 'prefs.tirar': this.disco.delete(a[0] as string); return this.prometer(true, DEMORA_DO_DISCO);
      case 'prefs.limpar': this.disco.clear(); return this.prometer(true, DEMORA_DO_DISCO);
      case 'permissao.estado': return this.prometer(this.licenca === 'nunca' ? 'denied' : this.licenca, 0);
      case 'permissao.pedir': {
        /* O `permission_handler` no Android devolve "negada para sempre" quando a linha não está no manifesto. */
        const manifesto = this.pasta['android/app/src/main/AndroidManifest.xml'];
        if (this.ehAndroid && manifesto !== undefined && !manifesto.includes('android.permission.POST_NOTIFICATIONS')) {
          return this.prometer('permanentlyDenied', 0);
        }
        if (this.licenca === 'granted' || this.licenca === 'permanentlyDenied') return this.prometer(this.licenca, 0);
        /* O iPhone pergunta uma vez só: negou, fica negado até os Ajustes. */
        if (this.licenca === 'denied' && !this.ehAndroid) return this.prometer('permanentlyDenied', 0);
        const f = new FuturoDart('String');
        this.pedidoDeLicenca = f;
        return f;
      }
      case 'permissao.ajustes': return this.prometer(true, 0);
      case 'notif.inicializar': return this.prometer(true, 0);
      case 'notif.mostrar': {
        if (this.licenca === 'granted') {
          const id = Number(a[0]);
          this.notificacoes = this.notificacoes.filter(n => n.id !== id);
          this.notificacoes.push({ id, titulo: a[1] === null ? '' : s.textoDe(a[1] ?? null), texto: a[2] === null ? '' : s.textoDe(a[2] ?? null), visivel: true });
        }
        return this.prometer(null, 0);
      }
      case 'notif.cancelar': this.notificacoes = []; return this.prometer(null, 0);
      case 'http.get': {
        const endereco = s.textoDe(a[0] ?? null);
        const f = new FuturoDart('Response');
        let host = endereco;
        try { host = new URL(endereco).hostname; } catch { /* fica o texto */ }
        const resposta = this.rede ? respostaDaBrasilApi(endereco) : null;
        s.depois(DEMORA_DA_REDE, () => {
          if (!resposta) {
            if (this.rede) this.console.push({ tipo: 'sistema', texto: `O simulador só responde à BrasilAPI guardada: ${host} não foi consultado.` });
            s.completar(f, false, s.novo('ClientException', [`Failed host lookup: '${host}'`, a[0] ?? null]));
            return;
          }
          s.completar(f, true, s.novo('Response', [JSON.stringify(resposta.corpo), BigInt(resposta.status)]));
        });
        return f;
      }
      default: return null;
    }
  }

  private prometer(v: Valor, ms: number): FuturoDart {
    const f = new FuturoDart('bool');
    this.sessao!.depois(ms, () => this.sessao?.completar(f, true, v));
    return f;
  }

  private milissegundos(d: Valor): number {
    const micro = d instanceof ObjetoDart ? d.campos.get('__micro') : null;
    return typeof micro === 'bigint' ? Number(micro) / 1000 : 4000;
  }

  private tamanho() {
    const t = TAMANHO_DA_TELA[this.aparelho];
    return this.orientacao === 'retrato' ? { largura: t.largura, altura: t.altura } : { largura: t.altura, altura: t.largura };
  }

  private novaRota(r: Omit<Rota, 'id' | 'futuro'>): Rota {
    const rota: Rota = { ...r, id: this.proximaRota++, futuro: new FuturoDart('dynamic') };
    this.rotas.push(rota);
    const app = this.raiz && this.acharApp(this.raiz);
    if (app) app.sujo = true;
    return rota;
  }

  private tirarRota(i: number, resultado: Valor) {
    const [r] = this.rotas.splice(i, 1);
    if (r.futuro) this.sessao?.completar(r.futuro, true, resultado);
    const app = this.raiz && this.acharApp(this.raiz);
    if (app) app.sujo = true;
  }

  private sujarApp() {
    const app = this.raiz && this.acharApp(this.raiz);
    if (app) app.sujo = true;
  }

  private acharApp(el: Elemento): Elemento | null {
    if (el.classe === 'MaterialApp') return el;
    for (const f of el.filhos) {
      const x = this.acharApp(f.el);
      if (x) return x;
    }
    return null;
  }

  private elementoDe(contexto: Valor): Elemento | null {
    if (!(contexto instanceof ObjetoDart)) return null;
    return (contexto.campos.get('__el') as unknown as Elemento | undefined) ?? null;
  }

  private recolherSaida() {
    const saida = this.sessao?.tirarSaida();
    if (saida) for (const linha of saida.replace(/\n$/, '').split('\n')) this.console.push({ tipo: 'saida', texto: linha });
  }

  /* ── A árvore de elementos ─────────────────────────────────────────── */

  private classeDe(w: ObjetoDart): string { return w.classe.nome; }

  private ehDoPrograma(w: ObjetoDart): boolean {
    const s = this.sessao!;
    return s.ehDaClasse(w, 'StatelessWidget') || s.ehDaClasse(w, 'StatefulWidget');
  }

  private chaveDoWidget(w: ObjetoDart): string | null {
    const k = this.sessao!.lerCampo(w, 'key');
    if (!(k instanceof ObjetoDart)) return null;
    const valor = k.campos.has('value') ? k.campos.get('value') : k.campos.get('__valor');
    return `${k.classe.nome}:${this.sessao!.textoDe(valor ?? null)}`;
  }

  private montar(widget: ObjetoDart, pai: Elemento | null, chave: string, rota: Rota | null): Elemento {
    const s = this.sessao!;
    const contexto = s.novo('BuildContext', [], new Map(), '__') as ObjetoDart;
    const el: Elemento = {
      chave, widget, classe: this.classeDe(widget), doPrograma: this.ehDoPrograma(widget), estado: null, contexto,
      filhos: [], pai, profundidade: pai ? pai.profundidade + 1 : 0, sujo: false, rota, erro: null,
    };
    contexto.campos.set('__el', el as unknown as Valor);
    if (s.ehDaClasse(widget, 'StatefulWidget')) {
      const r = s.deFora(() => s.invocarMetodo(widget, 'createState'), false);
      if (!r.ok || !(r.v instanceof ObjetoDart)) {
        this.falhou(el, r.ok ? 'createState não devolveu um State.' : r.erro);
        return el;
      }
      const estado = r.v;
      el.estado = estado;
      this.ciclo.push({ classe: estado.classe.nome, evento: 'createState' });
      this.estados.set(estado, el);
      s.gravarCampo(estado, '__widget', widget);
      s.gravarCampo(estado, '__context', contexto);
      s.gravarCampo(estado, '__montado', true);
      this.ciclo.push({ classe: estado.classe.nome, evento: 'initState' });
      const i = s.deFora(() => { s.invocarMetodo(estado, 'initState'); return s.invocarMetodo(estado, 'didChangeDependencies'); }, false);
      if (!i.ok) { this.falhou(el, i.erro); return el; }
    }
    this.reconstruir(el);
    return el;
  }

  private falhou(el: Elemento, erro: string) {
    el.erro = erro;
    for (const f of el.filhos) this.desmontar(f.el);
    el.filhos = [];
    const chave = `${el.chave}|${erro}`;
    if (!this.errosDoQuadro.has(chave)) {
      this.errosDoQuadro.add(chave);
      this.console.push({ tipo: 'erro', texto: `══╡ EXCEPTION CAUGHT BY WIDGETS LIBRARY ╞══\nThe following error was thrown building ${el.classe}:\n${erro.replace(/^Unhandled exception:\n/, '')}` });
    }
  }

  private desmontar(el: Elemento) {
    for (const f of el.filhos) this.desmontar(f.el);
    el.filhos = [];
    this.dependentesDaMidia.delete(el);
    if (el.estado) {
      const s = this.sessao;
      const estado = el.estado;
      this.ciclo.push({ classe: estado.classe.nome, evento: 'dispose' });
      if (s) {
        s.deFora(() => { s.invocarMetodo(estado, 'deactivate'); return s.invocarMetodo(estado, 'dispose'); }, false);
        s.gravarCampo(estado, '__montado', false);
      }
      this.estados.delete(estado);
    }
  }

  private reconstruir(el: Elemento) {
    const s = this.sessao!;
    el.sujo = false;
    el.erro = null;
    try {
      const novos = this.filhosDe(el);
      if (typeof novos === 'string') { this.falhou(el, novos); return; }
      this.atualizarFilhos(el, novos);
    } finally {
      void s;
    }
  }

  /* Os widgets de dentro de um elemento, com o lugar de cada um. */
  private filhosDe(el: Elemento): { slot: string; w: ObjetoDart; rota?: Rota }[] | string {
    const s = this.sessao!;
    const w = el.widget;
    const lista: { slot: string; w: ObjetoDart; rota?: Rota }[] = [];
    const por = (slot: string, v: Valor) => { if (v instanceof ObjetoDart) lista.push({ slot, w: v }); };
    const chamar = (fazer: () => Valor): Valor | string => {
      const r = s.deFora(fazer, false);
      this.recolherSaida();
      if (!r.ok) return r.erro;
      return r.v;
    };
    if (el.doPrograma) {
      const quem = el.estado ?? w;
      if (el.estado) this.ciclo.push({ classe: el.estado.classe.nome, evento: 'build' });
      const r = chamar(() => s.invocarMetodo(quem, 'build', [el.contexto]));
      if (typeof r === 'string') return r;
      if (!(r instanceof ObjetoDart)) return `${el.classe}.build não devolveu um widget.`;
      return [{ slot: 'build', w: r }];
    }
    const campo = (nome: string) => s.lerCampo(w, nome);
    const varios = (nome: string) => {
      const v = campo(nome);
      if (v instanceof ListaDart) v.itens.forEach((x, i) => por(`${nome}.${i}`, x));
    };
    switch (el.classe) {
      case 'MaterialApp': {
        if (!this.rotas.length) {
          const home = campo('home');
          const inicial = campo('initialRoute');
          const mapa = campo('routes');
          if (home instanceof ObjetoDart) this.rotas.push({ id: this.proximaRota++, widget: home, construtor: null, futuro: null, dialogo: false, nome: '/', argumentos: null });
          else if (mapa instanceof MapaDart) {
            const nome = typeof inicial === 'string' ? inicial : '/';
            const par = [...mapa.m.values()].find(([k]) => k === nome);
            if (par) this.rotas.push({ id: this.proximaRota++, widget: null, construtor: par[1] as FuncaoDart, futuro: null, dialogo: false, nome, argumentos: null });
          }
        }
        for (const r of this.rotas) {
          if (!r.widget && r.construtor) {
            const c = r.construtor;
            const feito = chamar(() => s.invocar(c, [el.contexto]));
            if (typeof feito === 'string') return feito;
            if (feito instanceof ObjetoDart) r.widget = feito;
          }
          if (r.widget) {
            this.telasVisitadas.add(r.widget.classe.nome);
            lista.push({ slot: `rota${r.id}`, w: r.widget, rota: r });
          }
        }
        if (this.aviso) lista.push({ slot: 'aviso', w: this.aviso.widget });
        return lista;
      }
      case 'Scaffold': por('appBar', campo('appBar')); por('body', campo('body')); por('floatingActionButton', campo('floatingActionButton')); por('bottomNavigationBar', campo('bottomNavigationBar')); return lista;
      case 'AppBar': por('leading', campo('leading')); por('title', campo('title')); varios('actions'); return lista;
      case 'Column': case 'Row': case 'Wrap': case 'GridView': varios('children'); return lista;
      case 'ListView': {
        const construtor = campo('itemBuilder');
        if (construtor instanceof FuncaoDart) {
          const total = campo('itemCount');
          const separador = campo('separatorBuilder');
          const n = typeof total === 'bigint' ? Math.min(Number(total), LIMITE_DE_ITENS) : LIMITE_DE_ITENS;
          for (let i = 0; i < n; i++) {
            const item = chamar(() => s.invocar(construtor, [el.contexto, BigInt(i)]));
            if (typeof item === 'string') return item;
            if (item === null && typeof total !== 'bigint') break;
            por(`item.${i}`, item);
            if (separador instanceof FuncaoDart && i < n - 1) {
              const sep = chamar(() => s.invocar(separador, [el.contexto, BigInt(i)]));
              if (typeof sep === 'string') return sep;
              por(`separador.${i}`, sep);
            }
          }
          return lista;
        }
        varios('children');
        return lista;
      }
      case 'ListTile': por('leading', campo('leading')); por('title', campo('title')); por('subtitle', campo('subtitle')); por('trailing', campo('trailing')); return lista;
      case 'IconButton': por('icon', campo('icon')); return lista;
      case 'Chip': por('avatar', campo('avatar')); por('label', campo('label')); return lista;
      case 'AlertDialog': por('title', campo('title')); por('content', campo('content')); varios('actions'); return lista;
      case 'SnackBar': por('content', campo('content')); return lista;
      case 'TextField': {
        const d = campo('decoration');
        if (d instanceof ObjetoDart) por('prefixIcon', s.lerCampo(d, 'prefixIcon'));
        return lista;
      }
      case 'BottomNavigationBar': {
        const itens = campo('items');
        if (itens instanceof ListaDart) itens.itens.forEach((it, i) => { if (it instanceof ObjetoDart) por(`items.${i}`, s.lerCampo(it, 'icon')); });
        return lista;
      }
      case 'OrientationBuilder': {
        this.dependentesDaMidia.add(el);
        const b = campo('builder') as FuncaoDart;
        const o = s.valorDeEnum('Orientation', this.orientacao === 'retrato' ? 'portrait' : 'landscape');
        const r = chamar(() => s.invocar(b, [el.contexto, o]));
        if (typeof r === 'string') return r;
        por('builder', r);
        return lista;
      }
      case 'Builder': {
        const b = campo('builder') as FuncaoDart;
        const r = chamar(() => s.invocar(b, [el.contexto]));
        if (typeof r === 'string') return r;
        por('builder', r);
        return lista;
      }
      default:
        por('child', campo('child'));
        return lista;
    }
  }

  private atualizarFilhos(el: Elemento, novos: { slot: string; w: ObjetoDart; rota?: Rota }[]) {
    const antigos = new Map(el.filhos.map(f => [f.slot, f.el]));
    const porChave = new Map<string, Elemento>();
    for (const f of el.filhos) {
      const k = this.chaveDoWidget(f.el.widget);
      if (k) porChave.set(`${f.el.classe}#${k}`, f.el);
    }
    const usados = new Set<Elemento>();
    const resultado: { slot: string; el: Elemento }[] = [];
    for (const n of novos) {
      const classe = this.classeDe(n.w);
      const k = this.chaveDoWidget(n.w);
      let velho: Elemento | undefined;
      /* Com chave, o elemento vai atrás do widget que tem a mesma chave, onde
         quer que ele esteja agora; sem chave, fica o lugar. É a diferença que
         faz a marca de feito pular para o vizinho numa lista sem chave. */
      if (k) velho = porChave.get(`${classe}#${k}`);
      else {
        const noLugar = antigos.get(n.slot);
        if (noLugar && noLugar.classe === classe && !this.chaveDoWidget(noLugar.widget)) velho = noLugar;
      }
      if (velho && !usados.has(velho)) {
        usados.add(velho);
        if (n.rota) velho.rota = n.rota;
        this.atualizar(velho, n.w);
        resultado.push({ slot: n.slot, el: velho });
      } else {
        const rota = n.rota ?? el.rota;
        resultado.push({ slot: n.slot, el: this.montar(n.w, el, `${el.chave}/${n.slot}`, rota) });
      }
    }
    for (const f of el.filhos) if (!usados.has(f.el)) this.desmontar(f.el);
    el.filhos = resultado;
  }

  private atualizar(el: Elemento, novo: ObjetoDart) {
    if (el.widget === novo && !el.sujo) return;
    const s = this.sessao!;
    const velho = el.widget;
    el.widget = novo;
    if (el.estado) {
      const estado = el.estado;
      s.gravarCampo(estado, '__widget', novo);
      if (velho !== novo) {
        this.ciclo.push({ classe: estado.classe.nome, evento: 'didUpdateWidget' });
        const r = s.deFora(() => s.invocarMetodo(estado, 'didUpdateWidget', [velho]), false);
        if (!r.ok) { this.falhou(el, r.erro); return; }
      }
    }
    this.reconstruir(el);
  }

  private todos(el: Elemento | null, saida: Elemento[] = []): Elemento[] {
    if (!el) return saida;
    saida.push(el);
    for (const f of el.filhos) this.todos(f.el, saida);
    return saida;
  }

  /**
   * Reconstrói o que ficou sujo, do mais alto para o mais baixo, e depois
   * deixa correr o que esperava o quadro terminar — que pode sujar mais
   * coisa. Para quando nada mais muda.
   */
  private estabilizar() {
    for (let volta = 0; volta < 50 && this.sessao && !this.fechado; volta++) {
      this.errosDoQuadro.clear();
      for (let guarda = 0; guarda < 2000; guarda++) {
        const sujos = this.todos(this.raiz).filter(e => e.sujo);
        if (!sujos.length) break;
        sujos.sort((a, b) => a.profundidade - b.profundidade);
        this.reconstruir(sujos[0]);
      }
      const r = this.sessao.avancar(0);
      this.recolherSaida();
      if (!r.ok) this.console.push({ tipo: 'erro', texto: r.erro });
      if (!this.todos(this.raiz).some(e => e.sujo)) break;
    }
    /* O desenho também acha erro — a lista sem altura, o Expanded fora da
       coluna —, e o console precisa mostrá-lo mesmo antes de a tela pedir. */
    if (this.raiz && !this.fechado) this.arvore();
  }

  /* ── O que a pessoa faz no aparelho ────────────────────────────────── */

  private agir(fazer: (s: Executor) => Valor) {
    const s = this.sessao;
    if (!s || this.fechado) return;
    const r = s.deFora(() => fazer(s));
    this.recolherSaida();
    if (!r.ok) this.console.push({ tipo: 'erro', texto: r.erro });
    this.estabilizar();
  }

  private achar(id: string): Elemento | null {
    return this.todos(this.raiz).find(e => e.chave === id) ?? null;
  }

  /** Toca no widget: o botão, o item da lista, a caixinha. */
  tocar(id: string) {
    const el = this.achar(id);
    if (!el) return;
    const s = this.sessao!;
    const campo = (n: string) => s.lerCampo(el.widget, n);
    switch (el.classe) {
      case 'ElevatedButton': case 'FilledButton': case 'TextButton': case 'OutlinedButton': case 'IconButton': case 'FloatingActionButton': {
        const f = campo('onPressed');
        if (f instanceof FuncaoDart) this.agir(x => x.invocar(f));
        return;
      }
      case 'ListTile': {
        const f = campo('onTap');
        if (f instanceof FuncaoDart) this.agir(x => x.invocar(f));
        return;
      }
      case 'Checkbox': case 'Switch': {
        const f = campo('onChanged');
        const v = campo('value');
        if (f instanceof FuncaoDart) this.agir(x => x.invocar(f, [v !== true]));
        return;
      }
      default:
    }
  }

  /** Toca no item `i` da barra de baixo. */
  tocarItem(id: string, i: number) {
    const el = this.achar(id);
    if (!el) return;
    const f = this.sessao!.lerCampo(el.widget, 'onTap');
    if (f instanceof FuncaoDart) this.agir(x => x.invocar(f, [BigInt(i)]));
  }

  /** Escreve no campo de texto, como se a pessoa tivesse digitado tudo de uma vez. */
  digitar(id: string, texto: string) {
    const el = this.achar(id);
    if (!el || el.classe !== 'TextField') return;
    const s = this.sessao!;
    const controle = s.lerCampo(el.widget, 'controller');
    if (controle instanceof ObjetoDart) s.gravarCampo(controle, 'text', texto);
    else el.contexto.campos.set('__texto', texto);
    const f = s.lerCampo(el.widget, 'onChanged');
    if (f instanceof FuncaoDart) this.agir(x => x.invocar(f, [texto]));
    else { el.sujo = true; this.estabilizar(); }
  }

  /** O Enter do teclado no campo de texto. */
  enviar(id: string) {
    const el = this.achar(id);
    if (!el || el.classe !== 'TextField') return;
    const s = this.sessao!;
    const f = s.lerCampo(el.widget, 'onSubmitted');
    if (f instanceof FuncaoDart) this.agir(x => x.invocar(f, [this.textoDoCampo(el)]));
  }

  private textoDoCampo(el: Elemento): string {
    const controle = this.sessao!.lerCampo(el.widget, 'controller');
    if (controle instanceof ObjetoDart) return String(this.sessao!.lerCampo(controle, 'text') ?? '');
    return String(el.contexto.campos.get('__texto') ?? '');
  }

  /** O botão voltar do sistema, ou a seta da barra do alto. */
  voltar() {
    if (!this.rodando) return;
    if (this.rotas.length > 1) {
      this.tirarRota(this.rotas.length - 1, null);
      this.estabilizar();
    }
  }

  /** Gira o aparelho: quem perguntou a orientação ou o tamanho da tela reconstrói. */
  girar() {
    this.orientacao = this.orientacao === 'retrato' ? 'paisagem' : 'retrato';
    for (const el of this.dependentesDaMidia) el.sujo = true;
    this.estabilizar();
  }

  /** Deixa o tempo passar: a resposta da rede, o temporizador, o aviso que some. */
  avancar(ms: number) {
    const s = this.sessao;
    if (!s || this.fechado) return;
    const r = s.avancar(ms);
    this.recolherSaida();
    if (!r.ok) this.console.push({ tipo: 'erro', texto: r.erro });
    if (!this.raiz && this.widgetRaiz) this.raiz = this.montar(this.widgetRaiz, null, 'raiz', null);
    this.estabilizar();
  }

  private get ehAndroid(): boolean { return this.aparelho === 'android' || this.aparelho === 'tablet'; }

  /** A caixa do sistema perguntando se o app pode notificar, esperando resposta. */
  get pedindoLicenca(): boolean { return !!this.pedidoDeLicenca && this.rodando; }

  /** Responder à caixa do sistema. */
  responderLicenca(permitir: boolean) {
    const f = this.pedidoDeLicenca;
    const s = this.sessao;
    if (!f || !s) return;
    this.pedidoDeLicenca = null;
    if (permitir) this.licenca = 'granted';
    else {
      this.negacoes++;
      this.licenca = this.ehAndroid && this.negacoes < 2 ? 'denied' : 'permanentlyDenied';
    }
    s.completar(f, true, this.licenca);
    this.avancar(0);
  }

  /** As faixas que estão aparecendo agora no alto da tela. */
  get faixas(): NotificacaoDoFlutter[] { return this.notificacoes.filter(n => n.visivel); }

  /** Tocar na faixa: ela some, e o app vem para a frente. */
  tocarFaixa() {
    for (const n of this.notificacoes) n.visivel = false;
    if (this.fechado) this.abrir();
  }

  /** Quanto falta para o próximo evento marcado no relógio, se houver. */
  get proximoEvento(): number | null { return this.sessao?.proximoEvento ?? null; }

  /* ── O desenho ─────────────────────────────────────────────────────── */

  /** A árvore que a tela desenha: a tela de cima, os diálogos e o aviso. */
  arvore(): NoDeTela | null {
    if (!this.raiz || this.fechado) return null;
    this.errosDoDesenho = [];
    const no = this.desenhar(this.raiz, { v: true, h: true });
    for (const e of this.errosDoDesenho) {
      if (!this.console.some(l => l.texto === e)) this.console.push({ tipo: 'erro', texto: e });
    }
    return no;
  }

  private errosDoDesenho: string[] = [];

  /** A árvore de widgets inteira, com os do programa e os do Flutter. */
  inspetor(): NoDaArvore | null {
    const ir = (el: Elemento): NoDaArvore => ({ classe: el.classe, doPrograma: el.doPrograma, comEstado: !!el.estado, filhos: el.filhos.map(f => ir(f.el)) });
    return this.raiz ? ir(this.raiz) : null;
  }

  /** Os textos que estão na tela de cima, na ordem — o que as tarefas conferem. */
  textos(): string[] {
    const r: string[] = [];
    const ir = (n: NoDeTela | null) => {
      if (!n) return;
      if (typeof n.props.texto === 'string') r.push(n.props.texto);
      if (typeof n.props.rotulo === 'string') r.push(n.props.rotulo);
      for (const f of Object.values(n.filhos)) {
        if (Array.isArray(f)) f.forEach(ir); else ir(f);
      }
    };
    ir(this.arvore());
    return r;
  }

  /** Os nós da tela que respondem a toque, com o tipo e o texto de dentro. */
  tocaveis(): { id: string; tipo: string; texto: string }[] {
    const r: { id: string; tipo: string; texto: string }[] = [];
    const textoDe = (n: NoDeTela): string => {
      const partes: string[] = [];
      const ir = (x: NoDeTela | null) => {
        if (!x) return;
        if (typeof x.props.texto === 'string') partes.push(x.props.texto);
        if (typeof x.props.icone === 'string') partes.push(`[${x.props.icone}]`);
        for (const f of Object.values(x.filhos)) { if (Array.isArray(f)) f.forEach(ir); else ir(f); }
      };
      ir(n);
      return partes.join(' ');
    };
    const ir = (n: NoDeTela | null) => {
      if (!n) return;
      if (n.props.tocavel) r.push({ id: n.id, tipo: n.tipo, texto: textoDe(n) });
      for (const f of Object.values(n.filhos)) { if (Array.isArray(f)) f.forEach(ir); else ir(f); }
    };
    ir(this.arvore());
    return r;
  }

  /** Os nós de um tipo na tela de cima — `campos('TextField')`, `nos('ListView')`. */
  nos(tipo: string): NoDeTela[] {
    const r: NoDeTela[] = [];
    const ir = (n: NoDeTela | null) => {
      if (!n) return;
      if (n.tipo === tipo) r.push(n);
      for (const f of Object.values(n.filhos)) { if (Array.isArray(f)) f.forEach(ir); else ir(f); }
    };
    ir(this.arvore());
    return r;
  }

  /** As classes do programa que estão na tela agora, de fora para dentro. */
  classesNaTela(): string[] {
    const r: string[] = [];
    const topo = this.rotas[this.rotas.length - 1];
    for (const el of this.todos(this.raiz)) if (el.doPrograma && (!topo || el.rota === topo || el === this.raiz)) r.push(el.classe);
    return r;
  }

  get quantasTelas(): number { return this.rotas.filter(r => !r.dialogo).length; }

  /** A classe do widget da tela de cima — a que se vê. */
  telaDeCima(): string | null {
    const r = [...this.rotas].reverse().find(x => !x.dialogo);
    return r?.widget?.classe.nome ?? null;
  }

  private cor(v: Valor): string | undefined {
    if (!(v instanceof ObjetoDart)) return undefined;
    const n = Number(v.campos.get('value') as bigint);
    const a = Math.floor(n / 16777216) % 256;
    const r = Math.floor(n / 65536) % 256;
    const g = Math.floor(n / 256) % 256;
    const b = n % 256;
    return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 1000) / 1000})`;
  }

  private numero(v: Valor): number | undefined {
    if (typeof v === 'number') return v;
    if (typeof v === 'bigint') return Number(v);
    return undefined;
  }

  private enumeracao(v: Valor): string | undefined {
    return v instanceof ValorDeEnum ? v.nome : undefined;
  }

  private margens(v: Valor): [number, number, number, number] | undefined {
    if (!(v instanceof ObjetoDart)) return undefined;
    const n = (k: string) => this.numero(v.campos.get(k) ?? 0) ?? 0;
    return [n('left'), n('top'), n('right'), n('bottom')];
  }

  private estilo(v: Valor): Record<string, unknown> | undefined {
    if (!(v instanceof ObjetoDart)) return undefined;
    const peso = v.campos.get('fontWeight');
    return {
      tamanho: this.numero(v.campos.get('fontSize') ?? null),
      peso: peso instanceof ObjetoDart ? this.numero(peso.campos.get('value') ?? null) : undefined,
      italico: this.enumeracao(v.campos.get('fontStyle') ?? null) === 'italic',
      cor: this.cor(v.campos.get('color') ?? null),
      espacamento: this.numero(v.campos.get('letterSpacing') ?? null),
      altura: this.numero(v.campos.get('height') ?? null),
    };
  }

  private icone(v: Valor): string | undefined {
    if (!(v instanceof ObjetoDart)) return undefined;
    const i = Number(v.campos.get('codePoint') as bigint) - PRIMEIRO_CODIGO_DE_ICONE;
    return ICONES_DO_FLUTTER[i];
  }

  private corDoTema(): { primaria?: string; suave?: string; inversa?: string; fundo?: string } {
    const s = this.sessao!;
    const app = this.raiz && this.acharApp(this.raiz);
    const tema = app ? s.lerCampo(app.widget, 'theme') : null;
    if (!(tema instanceof ObjetoDart)) return {};
    const esquema = s.lerCampo(tema, 'colorScheme');
    if (!(esquema instanceof ObjetoDart)) return {};
    return {
      primaria: this.cor(s.lerCampo(esquema, 'primary')),
      suave: this.cor(s.lerCampo(esquema, 'primaryContainer')),
      inversa: this.cor(s.lerCampo(esquema, 'inversePrimary')),
      fundo: this.cor(s.lerCampo(tema, 'scaffoldBackgroundColor')),
    };
  }

  /*
    `limite` diz se quem está em volta dá uma altura (`v`) e uma largura
    (`h`) finitas. Coluna não dá altura aos filhos, linha não dá largura: é
    por isso que uma `ListView` direto dentro de uma `Column` estoura no
    Flutter, com a mensagem mais conhecida dele, e é por isso que o
    `Expanded` existe.
  */
  private desenhar(el: Elemento, limite: { v: boolean; h: boolean }): NoDeTela {
    const s = this.sessao!;
    const w = el.widget;
    const campo = (n: string) => s.lerCampo(w, n);
    const filho = (slot: string, lim = limite): NoDeTela | null => {
      const f = el.filhos.find(x => x.slot === slot);
      return f ? this.desenhar(f.el, lim) : null;
    };
    const filhos = (prefixo: string, lim = limite): NoDeTela[] =>
      el.filhos.filter(x => x.slot.startsWith(`${prefixo}.`)).map(x => this.desenhar(x.el, lim));
    const no = (tipo: string, props: Record<string, unknown>, fs: NoDeTela['filhos'] = {}): NoDeTela => ({ id: el.chave, tipo, props, filhos: fs });
    if (el.erro) return no('Erro', { mensagem: el.erro.replace(/^Unhandled exception:\n/, '').split('\n#')[0] });
    if (el.doPrograma) return filho('build') ?? no('Vazio', {});
    switch (el.classe) {
      case 'MaterialApp': {
        const telas = el.filhos.filter(f => f.slot.startsWith('rota'));
        const ultima = [...telas].reverse().find(f => !f.el.rota?.dialogo);
        const dialogos = telas.filter(f => f.el.rota?.dialogo && telas.indexOf(f) > telas.indexOf(ultima!));
        const tela = ultima ? this.desenhar(ultima.el, { v: true, h: true }) : null;
        if (tela && tela.tipo === 'Scaffold') tela.props.podeVoltar = telas.filter(f => !f.el.rota?.dialogo).length > 1;
        return no('MaterialApp', {
          titulo: campo('title'), faixaDeDepuracao: campo('debugShowCheckedModeBanner') !== false, tema: this.corDoTema(),
        }, {
          tela,
          dialogos: dialogos.map(d => this.desenhar(d.el, { v: true, h: true })),
          aviso: filho('aviso', { v: true, h: true }),
        });
      }
      case 'Scaffold':
        return no('Scaffold', { fundo: this.cor(campo('backgroundColor')), tocavelVoltar: true }, {
          appBar: filho('appBar', { v: true, h: true }), body: filho('body', { v: true, h: true }),
          floatingActionButton: filho('floatingActionButton', { v: true, h: true }),
          bottomNavigationBar: filho('bottomNavigationBar', { v: true, h: true }),
        });
      case 'AppBar':
        return no('AppBar', {
          fundo: this.cor(campo('backgroundColor')), frente: this.cor(campo('foregroundColor')),
          centralizado: campo('centerTitle') === true, setaAutomatica: campo('automaticallyImplyLeading') !== false,
        }, { leading: filho('leading'), title: filho('title'), actions: filhos('actions') });
      case 'Text':
        return no('Text', {
          texto: campo('data'), estilo: this.estilo(campo('style')), alinhamento: this.enumeracao(campo('textAlign')),
          linhas: this.numero(campo('maxLines')), corte: this.enumeracao(campo('overflow')),
        });
      case 'Column': case 'Row': {
        const vertical = el.classe === 'Column';
        const mainMax = this.enumeracao(campo('mainAxisSize')) !== 'min';
        const fs = el.filhos.filter(f => f.slot.startsWith('children.')).map(f => {
          const flex = f.el.classe === 'Expanded' || f.el.classe === 'Flexible' || f.el.classe === 'Spacer';
          return this.desenhar(f.el, vertical ? { v: flex && limite.v, h: limite.h } : { v: limite.v, h: flex && limite.h });
        });
        return no(el.classe, {
          principal: this.enumeracao(campo('mainAxisAlignment')), cruzado: this.enumeracao(campo('crossAxisAlignment')), ocupaTudo: mainMax,
        }, { children: fs });
      }
      case 'Wrap':
        return no('Wrap', { espaco: this.numero(campo('spacing')), espacoEntreLinhas: this.numero(campo('runSpacing')) }, { children: filhos('children', { v: false, h: limite.h }) });
      case 'Expanded': case 'Flexible': {
        const pai = el.pai;
        if (!pai || (pai.classe !== 'Column' && pai.classe !== 'Row')) {
          this.errosDoDesenho.push(`Incorrect use of ParentDataWidget.\nThe ParentDataWidget ${el.classe}(flex: ${this.numero(campo('flex'))}) wants to apply ParentData of type FlexParentData to a RenderObject, which has been set up to accept ParentData of incompatible type. ${el.classe} widgets must be placed directly inside Flex widgets (Row or Column).`);
        }
        return no(el.classe, { flex: this.numero(campo('flex')) ?? 1, aperta: el.classe === 'Expanded' }, { child: filho('child') });
      }
      case 'Spacer': return no('Spacer', { flex: this.numero(campo('flex')) ?? 1 });
      case 'Center': return no('Center', {}, { child: filho('child') });
      case 'SafeArea': return no('SafeArea', {}, { child: filho('child') });
      case 'Padding': return no('Padding', { margens: this.margens(campo('padding')) }, { child: filho('child') });
      case 'SizedBox': {
        const largura = this.numero(campo('width'));
        const altura = this.numero(campo('height'));
        return no('SizedBox', { largura, altura }, { child: filho('child', { v: altura !== undefined || limite.v, h: largura !== undefined || limite.h }) });
      }
      case 'Container': {
        const largura = this.numero(campo('width'));
        const altura = this.numero(campo('height'));
        const dec = campo('decoration');
        const raio = dec instanceof ObjetoDart ? s.lerCampo(dec, 'borderRadius') : null;
        return no('Container', {
          largura, altura, cor: this.cor(campo('color')) ?? (dec instanceof ObjetoDart ? this.cor(s.lerCampo(dec, 'color')) : undefined),
          raio: raio instanceof ObjetoDart ? this.numero(raio.campos.get('__raio') ?? null) : undefined,
          preenchimento: this.margens(campo('padding')), margem: this.margens(campo('margin')),
        }, { child: filho('child', { v: altura !== undefined || limite.v, h: largura !== undefined || limite.h }) });
      }
      case 'SingleChildScrollView': case 'ListView': case 'GridView': {
        const horizontal = this.enumeracao(campo('scrollDirection')) === 'horizontal';
        const limitado = horizontal ? limite.h : limite.v;
        if (!limitado) {
          this.errosDoDesenho.push(horizontal
            ? 'Horizontal viewport was given unbounded width.\nViewports expand in the scrolling direction to fill their container. In this case, a horizontal viewport was given an unlimited amount of horizontal space in which to expand.'
            : 'Vertical viewport was given unbounded height.\nViewports expand in the scrolling direction to fill their container. In this case, a vertical viewport was given an unlimited amount of vertical space in which to expand.');
          return no('Erro', { mensagem: horizontal ? 'Horizontal viewport was given unbounded width.' : 'Vertical viewport was given unbounded height.' });
        }
        const dentro = horizontal ? { v: limite.v, h: false } : { v: false, h: limite.h };
        const props = { horizontal, preenchimento: this.margens(campo('padding')), construtor: el.classe === 'ListView' && campo('itemBuilder') instanceof FuncaoDart };
        if (el.classe === 'SingleChildScrollView') return no('SingleChildScrollView', props, { child: filho('child', dentro) });
        if (el.classe === 'GridView') {
          return no('GridView', {
            ...props, colunas: this.numero(campo('crossAxisCount')) ?? 1, espacoPrincipal: this.numero(campo('mainAxisSpacing')),
            espacoCruzado: this.numero(campo('crossAxisSpacing')), proporcao: this.numero(campo('childAspectRatio')) ?? 1,
          }, { children: filhos('children', { v: true, h: true }) });
        }
        const itens = el.filhos.filter(f => /^(item|separador|children)\./.test(f.slot)).map(f => this.desenhar(f.el, dentro));
        return no('ListView', props, { children: itens });
      }
      case 'Icon': return no('Icon', { icone: this.icone(campo('icon')), tamanho: this.numero(campo('size')), cor: this.cor(campo('color')) });
      case 'CircleAvatar':
        return no('CircleAvatar', { fundo: this.cor(campo('backgroundColor')), frente: this.cor(campo('foregroundColor')), raio: this.numero(campo('radius')) }, { child: filho('child') });
      case 'Card': return no('Card', { cor: this.cor(campo('color')), elevacao: this.numero(campo('elevation')), margem: this.margens(campo('margin')) }, { child: filho('child') });
      case 'Divider': return no('Divider', { altura: this.numero(campo('height')), espessura: this.numero(campo('thickness')), cor: this.cor(campo('color')) });
      case 'Chip': return no('Chip', {}, { avatar: filho('avatar'), label: filho('label') });
      case 'ElevatedButton': case 'FilledButton': case 'TextButton': case 'OutlinedButton': {
        const ativo = campo('onPressed') instanceof FuncaoDart;
        return no(el.classe, { tocavel: ativo, desligado: !ativo }, { child: filho('child', { v: false, h: false }) });
      }
      case 'IconButton': {
        const ativo = campo('onPressed') instanceof FuncaoDart;
        return no('IconButton', { tocavel: ativo, desligado: !ativo, dica: campo('tooltip'), cor: this.cor(campo('color')) }, { icon: filho('icon') });
      }
      case 'FloatingActionButton': {
        const ativo = campo('onPressed') instanceof FuncaoDart;
        return no('FloatingActionButton', { tocavel: ativo, dica: campo('tooltip'), fundo: this.cor(campo('backgroundColor')) }, { child: filho('child') });
      }
      case 'ListTile':
        return no('ListTile', { tocavel: campo('onTap') instanceof FuncaoDart }, {
          leading: filho('leading', { v: false, h: false }), title: filho('title', { v: false, h: true }),
          subtitle: filho('subtitle', { v: false, h: true }), trailing: filho('trailing', { v: false, h: false }),
        });
      case 'CircularProgressIndicator': case 'LinearProgressIndicator':
        return no(el.classe, { valor: this.numero(campo('value')), cor: this.cor(campo('color')) });
      case 'TextField': {
        const d = campo('decoration');
        const deco = (k: string) => (d instanceof ObjetoDart ? s.lerCampo(d, k) : null);
        return no('TextField', {
          valor: this.textoDoCampo(el), rotuloDoCampo: deco('labelText'), dica: deco('hintText'), ajuda: deco('helperText'),
          erro: deco('errorText'), contorno: deco('border') instanceof ObjetoDart && (deco('border') as ObjetoDart).classe.nome === 'OutlineInputBorder',
          senha: campo('obscureText') === true, numerico: this.enumeracao(campo('keyboardType')) === 'number',
        }, { prefixIcon: filho('prefixIcon') });
      }
      case 'Checkbox': return no('Checkbox', { marcado: campo('value') === true, tocavel: campo('onChanged') instanceof FuncaoDart });
      case 'Switch': return no('Switch', { ligado: campo('value') === true, tocavel: campo('onChanged') instanceof FuncaoDart });
      case 'BottomNavigationBar': {
        const itens = campo('items');
        const rotulos = itens instanceof ListaDart ? itens.itens.map(it => (it instanceof ObjetoDart ? s.lerCampo(it, 'label') : null)) : [];
        return no('BottomNavigationBar', { rotulos, atual: this.numero(campo('currentIndex')) ?? 0, itensTocaveis: campo('onTap') instanceof FuncaoDart }, { items: filhos('items') });
      }
      case 'OrientationBuilder': case 'Builder': return filho('builder') ?? no('Vazio', {});
      case 'AlertDialog': return no('AlertDialog', {}, { title: filho('title'), content: filho('content'), actions: filhos('actions') });
      case 'SnackBar': return no('SnackBar', {}, { content: filho('content') });
      default:
        return no('Desconhecido', { classe: el.classe }, { child: filho('child') });
    }
  }
}
