import { AppFlutter, compilarFlutter, type NoDeTela, type Orientacao } from './appFlutter';
import { AppAndroid, compilarAndroid } from './appAndroid';
import { AppIos, errosDeCompilacao, SIMULADORES } from './appIos';

/**
 * O aplicativo do projeto da CC-MB005, visto do mesmo jeito nas três
 * plataformas.
 *
 * ── A pessoa escolhe a plataforma, e a tarefa é uma só ───────────────────
 * O requisito diz "construir um aplicativo", e o dono da plataforma decidiu
 * que cada um faz o seu em Flutter, em Kotlin ou em Swift. Escrever as
 * tarefas três vezes daria três listas que divergem no primeiro ajuste: o
 * Android cobrando a anotação depois de fechar o app, o iPhone esquecendo de
 * cobrar. Então as tarefas falam com esta interface, e cada simulador a
 * atende do jeito dele — o Flutter, o Android e o iPhone guardam, desenham e
 * pedem licença cada um à sua maneira, e a tarefa só pergunta o que se vê.
 *
 * ── Toque, espera e leitura ──────────────────────────────────────────────
 * Tocar acha o que responde a toque pelo texto de dentro, como um dedo acha
 * o botão pelo que está escrito nele. Depois de cada gesto o relógio anda um
 * pouco, o bastante para o disco responder e nunca para a rede: a rede leva
 * quase um segundo, e quem espera por ela é a tarefa, dizendo quanto.
 */

export type PlataformaMobile = 'flutter' | 'android' | 'ios';

export const NOME_DA_PLATAFORMA: Record<PlataformaMobile, string> = {
  flutter: 'Flutter',
  android: 'Android, em Kotlin',
  ios: 'iPhone, em Swift',
};

export interface NotificacaoEntregue { titulo: string; texto: string }

export interface AppDoProjeto {
  /** Os textos da tela da vez, na ordem. */
  textos(): string[];
  /** O título da barra do alto, se houver. */
  titulo(): string | null;
  /** Toca no `ordem`-ésimo elemento tocável cujo texto contém `texto`. */
  tocar(texto: string, ordem?: number): boolean;
  /** O que está escrito no campo de rótulo `rotulo`, ou `null` se ele não está na tela. */
  campo(rotulo: string): string | null;
  digitar(rotulo: string, texto: string): boolean;
  voltar(): void;
  girar(): void;
  /** Deixa o relógio do aparelho andar até `ms`, evento a evento. */
  esperar(ms: number): void;
  /** Fecha o app de verdade e abre de novo: só o disco fica. */
  fecharEAbrir(): void;
  /** Vai para a tela inicial do aparelho, com o app em segundo plano. */
  inicio(): void;
  rede: boolean;
  /** Há um indicador de carregamento na tela. */
  carregando(): boolean;
  /** A caixa do sistema perguntando se o app pode notificar. */
  pedindoLicenca(): boolean;
  responderLicenca(permitir: boolean): void;
  /** As notificações que o aparelho já mostrou. */
  notificacoes(): NotificacaoEntregue[];
  /** O erro que derrubou o app ou o desenho, ou `null`. */
  quebrou(): string | null;
}

export interface OpcoesDoProjeto {
  tela?: 'celular' | 'tablet';
  orientacao?: Orientacao;
  rede?: boolean;
}

export type AbrirApp = (opcoes?: OpcoesDoProjeto & { variante?: boolean }) => AppDoProjeto | null;

/** O passo do relógio depois de cada gesto: o disco responde em 30, a rede em 900. */
const DEPOIS_DO_GESTO = 300;

/* ── Flutter ─────────────────────────────────────────────────────────────── */

class FlutterDoProjeto implements AppDoProjeto {
  constructor(readonly app: AppFlutter) {}

  textos() { return this.app.textos(); }

  titulo() {
    const barra = this.app.nos('AppBar')[0];
    if (!barra) return null;
    const t = barra.filhos.title;
    const no = Array.isArray(t) ? t[0] : t;
    return no && typeof no.props.texto === 'string' ? no.props.texto : null;
  }

  tocar(texto: string, ordem = 0) {
    const alvo = this.app.tocaveis().filter(t => t.texto.includes(texto))[ordem];
    if (!alvo) return false;
    this.app.tocar(alvo.id);
    this.esperar(DEPOIS_DO_GESTO);
    return true;
  }

  private achar(rotulo: string) { return this.app.nos('TextField').find(n => n.props.rotuloDoCampo === rotulo) ?? null; }

  campo(rotulo: string) {
    const n = this.achar(rotulo);
    return n ? String(n.props.valor ?? '') : null;
  }

  digitar(rotulo: string, texto: string) {
    const n = this.achar(rotulo);
    if (!n) return false;
    this.app.digitar(n.id, texto);
    this.esperar(DEPOIS_DO_GESTO);
    return true;
  }

  voltar() { this.app.voltar(); this.esperar(DEPOIS_DO_GESTO); }
  girar() { this.app.girar(); this.esperar(DEPOIS_DO_GESTO); }

  esperar(ms: number) {
    let passou = 0;
    this.app.avancar(0);
    while (passou < ms) {
      const p = this.app.proximoEvento;
      if (p === null) break;
      const d = Math.min(Math.max(1, p), ms - passou);
      this.app.avancar(d);
      passou += d;
    }
  }

  fecharEAbrir() { this.app.fechar(); this.app.abrir(); this.esperar(0); }
  /* O simulador do Flutter não tem segundo plano: a notificação aparece com o app na frente. */
  inicio() {}
  get rede() { return this.app.rede; }
  set rede(v: boolean) { this.app.rede = v; }
  carregando() { return this.app.nos('CircularProgressIndicator').length > 0 || this.app.nos('LinearProgressIndicator').length > 0; }
  pedindoLicenca() { return this.app.pedindoLicenca; }
  responderLicenca(permitir: boolean) { this.app.responderLicenca(permitir); this.esperar(DEPOIS_DO_GESTO); }
  notificacoes() { return this.app.notificacoes.map(n => ({ titulo: n.titulo, texto: n.texto })); }

  quebrou() {
    if (!this.app.rodando) return 'O aplicativo não está aberto.';
    this.app.arvore();
    const erros = this.app.console.filter(l => l.tipo === 'erro').map(l => l.texto);
    return erros.length ? erros.join('\n') : null;
  }
}

export function abrirNoFlutter(pasta: Record<string, string>, opcoes: OpcoesDoProjeto = {}): AppDoProjeto | null {
  if (!compilarFlutter(pasta).ok) return null;
  const app = new AppFlutter(pasta, {
    aparelho: opcoes.tela === 'tablet' ? 'tablet' : 'android',
    orientacao: opcoes.orientacao,
    rede: opcoes.rede ?? true,
  });
  if (!app.rodando) return null;
  const p = new FlutterDoProjeto(app);
  p.esperar(0);
  return p;
}

/* ── Android ─────────────────────────────────────────────────────────────── */

const nosAbaixo = (n: NoDeTela | null | undefined): NoDeTela[] => {
  if (!n) return [];
  return [n, ...Object.values(n.filhos).flatMap(f => (Array.isArray(f) ? f : f ? [f] : [])).flatMap(nosAbaixo)];
};

class AndroidDoProjeto implements AppDoProjeto {
  constructor(readonly app: AppAndroid) {}

  textos() { return this.app.estado === 'aberto' ? this.app.textos() : []; }

  titulo() {
    const barra = nosAbaixo(this.app.arvore()).find(n => n.tipo === 'AppBar');
    const t = barra ? nosAbaixo(barra.filhos.title as NoDeTela | null).find(n => n.tipo === 'Text') : null;
    return t ? String(t.props.texto) : null;
  }

  tocar(texto: string, ordem = 0) {
    if (this.app.estado !== 'aberto') return false;
    const alvo = this.app.tocaveis().filter(t => t.texto.includes(texto))[ordem];
    if (!alvo) return false;
    this.app.tocar(alvo.id);
    this.esperar(DEPOIS_DO_GESTO);
    return true;
  }

  campo(rotulo: string) {
    if (this.app.estado !== 'aberto') return null;
    return this.app.campos().find(c => c.rotulo === rotulo)?.valor ?? null;
  }

  digitar(rotulo: string, texto: string) {
    const c = this.app.estado === 'aberto' ? this.app.campos().find(x => x.rotulo === rotulo) : undefined;
    if (!c) return false;
    this.app.digitar(c.id, texto);
    this.esperar(DEPOIS_DO_GESTO);
    return true;
  }

  voltar() { this.app.voltar(); this.esperar(DEPOIS_DO_GESTO); }
  girar() { this.app.girar(); this.esperar(DEPOIS_DO_GESTO); }
  esperar(ms: number) { this.app.passarTempo(ms); }
  fecharEAbrir() { this.app.fecharApp(); this.app.abrir(); this.esperar(0); }
  inicio() { this.app.inicio(); }
  get rede() { return this.app.rede; }
  set rede(v: boolean) { this.app.rede = v; }
  carregando() { return nosAbaixo(this.app.arvore()).some(n => n.tipo === 'CircularProgressIndicator' || n.tipo === 'LinearProgressIndicator'); }
  pedindoLicenca() { return this.app.dialogo?.k === 'permissao'; }
  responderLicenca(permitir: boolean) { this.app.responderPermissao(permitir ? 'durante' : 'negar'); this.esperar(DEPOIS_DO_GESTO); }
  notificacoes() { return this.app.notificacoes.map(n => ({ titulo: n.titulo, texto: n.texto })); }

  quebrou() {
    if (this.app.estado === 'travou' || this.app.dialogo?.k === 'parou') {
      return this.app.logcat.filter(l => l.nivel === 'E').map(l => l.texto).join('\n') || 'O aplicativo parou.';
    }
    if (this.app.estado !== 'aberto') return 'O aplicativo não está aberto.';
    return null;
  }
}

export function abrirNoAndroid(projeto: Record<string, string>, opcoes: OpcoesDoProjeto = {}): AppDoProjeto | null {
  if (!compilarAndroid(projeto).ok) return null;
  const app = new AppAndroid(projeto, {
    aparelho: opcoes.tela === 'tablet' ? 'tablet' : 'android',
    orientacao: opcoes.orientacao,
    rede: opcoes.rede ?? true,
  });
  app.abrir();
  /* Só não abre quem não compila. O app que cai ao abrir é uma resposta que a tarefa lê, pelo `quebrou`. */
  if (app.erroDeCompilacao) return null;
  const p = new AndroidDoProjeto(app);
  p.esperar(0);
  return p;
}

/* ── iPhone ──────────────────────────────────────────────────────────────── */

class IosDoProjeto implements AppDoProjeto {
  constructor(readonly app: AppIos) {}

  textos() { return this.app.textos(); }

  titulo() {
    const pilhas = nosAbaixo(this.app.arvore()).filter(n => n.tipo === 'Pilha');
    const t = pilhas[pilhas.length - 1]?.props.titulo;
    return typeof t === 'string' ? t : null;
  }

  tocar(texto: string, ordem = 0) {
    if (this.app.estado !== 'aberto') return false;
    const alvo = this.app.tocaveis().filter(t => t.texto.includes(texto))[ordem];
    if (!alvo) return false;
    this.app.tocar(alvo.id);
    this.esperar(DEPOIS_DO_GESTO);
    return true;
  }

  private achar(rotulo: string) { return nosAbaixo(this.app.arvore()).find(n => n.tipo === 'TextField' && n.props.placeholder === rotulo) ?? null; }

  campo(rotulo: string) {
    const n = this.achar(rotulo);
    return n ? String(n.props.valor ?? '') : null;
  }

  digitar(rotulo: string, texto: string) {
    const n = this.achar(rotulo);
    if (!n) return false;
    this.app.digitar(n.id, texto);
    this.esperar(DEPOIS_DO_GESTO);
    return true;
  }

  voltar() { this.app.voltar(); this.esperar(DEPOIS_DO_GESTO); }
  girar() { this.app.girar(); this.esperar(DEPOIS_DO_GESTO); }
  esperar(ms: number) { this.app.passarTempo(ms); }
  fecharEAbrir() { this.app.encerrar(); this.app.abrir(); this.esperar(0); }
  inicio() { this.app.inicio(); }
  get rede() { return this.app.rede; }
  set rede(v: boolean) { this.app.rede = v; }
  carregando() { return nosAbaixo(this.app.arvore()).some(n => n.tipo === 'ProgressView'); }
  pedindoLicenca() { return this.app.pedindoLicenca; }
  responderLicenca(permitir: boolean) { this.app.responderLicenca(permitir); this.esperar(DEPOIS_DO_GESTO); }
  notificacoes() { return this.app.entregues.map(n => ({ titulo: n.titulo, texto: n.corpo })); }

  quebrou() {
    if (this.app.queda) return this.app.queda.mensagem;
    if (this.app.estado === 'fechado') return 'O aplicativo não está aberto.';
    return null;
  }
}

/** O iPad é o tablet do iPhone: largura regular, como o tablet do Android tem 800 de largura. */
const IPAD = SIMULADORES.find(s => s.startsWith('iPad'))!;

export function abrirNoIphone(arquivos: Record<string, string>, opcoes: OpcoesDoProjeto = {}): AppDoProjeto | null {
  if (errosDeCompilacao(arquivos).length) return null;
  const app = new AppIos(arquivos, {
    simulador: opcoes.tela === 'tablet' ? IPAD : SIMULADORES[0],
    orientacao: opcoes.orientacao,
    rede: opcoes.rede ?? true,
  });
  app.abrir();
  const p = new IosDoProjeto(app);
  p.esperar(0);
  return p;
}

/**
 * O aplicativo por baixo do adaptador, para quem precisa **desenhá-lo** — o
 * celular da Ana, no módulo 8. As tarefas não usam isto: elas perguntam o que
 * se vê, pela interface comum.
 */
export type HospedeiroDoProjeto =
  | { plataforma: 'flutter'; app: AppFlutter }
  | { plataforma: 'android'; app: AppAndroid }
  | { plataforma: 'ios'; app: AppIos };

export function hospedeiroDoProjeto(a: AppDoProjeto): HospedeiroDoProjeto {
  if (a instanceof FlutterDoProjeto) return { plataforma: 'flutter', app: a.app };
  if (a instanceof AndroidDoProjeto) return { plataforma: 'android', app: a.app };
  if (a instanceof IosDoProjeto) return { plataforma: 'ios', app: a.app };
  throw new Error('Adaptador de aplicativo desconhecido.');
}
