import {
  COR_DO_LETREIRO, DIMENSOES, QPS_DO_VIDEO, TAMANHO_DO_LETREIRO, duracaoTotal, instante, posicoesDasCenas,
  type Cena, type Instante, type Letreiro, type Midia, type Montagem,
} from './montagemDeVideo';

/*
 * Os vídeos e as fotos da própria pessoa, tocados e gravados no navegador.
 *
 * Fica fora da tela pela razão de `fotoPropria.ts`: o jsdom não tem vídeo nem
 * canvas, e a trava que clica entrega ao laboratório mídia de mentira. Nada
 * aqui sai do aparelho. O vídeo se abre por um endereço que só existe nesta
 * aba (`URL.createObjectURL`), a foto por um bitmap, e o vídeo exportado se
 * grava pelo próprio navegador — o canvas filmado por `captureStream` e o som
 * misturado pelo Web Audio, num `MediaRecorder`.
 *
 * ── Por que gravar em tempo real ─────────────────────────────────────────
 * Um codificador de vídeo no navegador existe (o ffmpeg compilado para
 * WebAssembly), mas pesa trinta megabytes e mais, que o computador do clube
 * baixaria para exportar um vídeo de quinze segundos. O gravador do navegador
 * já vem nele e grava o que se desenha. O preço é que a exportação dura o
 * vídeo inteiro, tocando — e a tela diz isso antes de começar.
 */

export type Fonte =
  | { tipo: 'video'; url: string; miniatura: string | null }
  | { tipo: 'foto'; imagem: CanvasImageSource; largura: number; altura: number; miniatura: string | null };

/** O que se lê de um arquivo: a mídia, que vai para a montagem, e a fonte, que fica na aba. */
export type MidiaLida = { midia: Omit<Midia, 'id'>; fonte: Fonte };

/** O lado maior da foto na montagem: a do celular tem quatro mil, e o vídeo, mil duzentos e oitenta. */
const LADO_DA_FOTO = 1920;
const LADO_DA_MINIATURA = 160;

function esperar<T extends Event>(el: EventTarget, evento: string, ms = 15000): Promise<T> {
  return new Promise((resolve, reject) => {
    const relogio = setTimeout(() => { limpar(); reject(new Error('demorou')); }, ms);
    const ok = (e: Event) => { limpar(); resolve(e as T); };
    const erro = () => { limpar(); reject(new Error('erro')); };
    const limpar = () => {
      clearTimeout(relogio);
      el.removeEventListener(evento, ok);
      el.removeEventListener('error', erro);
    };
    el.addEventListener(evento, ok, { once: true });
    el.addEventListener('error', erro, { once: true });
  });
}

function miniaturaDe(img: CanvasImageSource, largura: number, altura: number): string | null {
  const s = LADO_DA_MINIATURA / Math.max(largura, altura, 1);
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(largura * s));
  tela.height = Math.max(1, Math.round(altura * s));
  const ctx = tela.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, tela.width, tela.height);
  try { return tela.toDataURL('image/jpeg', 0.7); } catch { return null; }
}

/** Abre um vídeo ou uma foto do aparelho, sem mandar nada para lugar nenhum. */
export async function lerMidiaPropria(arquivo: File): Promise<MidiaLida> {
  const base = { nome: arquivo.name, bytes: arquivo.size };
  if (arquivo.type.startsWith('image/')) {
    const bitmap = await createImageBitmap(arquivo);
    const s = Math.min(1, LADO_DA_FOTO / Math.max(bitmap.width, bitmap.height));
    const tela = document.createElement('canvas');
    tela.width = Math.max(1, Math.round(bitmap.width * s));
    tela.height = Math.max(1, Math.round(bitmap.height * s));
    tela.getContext('2d')!.drawImage(bitmap, 0, 0, tela.width, tela.height);
    bitmap.close();
    return {
      midia: { ...base, tipo: 'foto', duracao: null, largura: tela.width, altura: tela.height, temAudio: false },
      fonte: { tipo: 'foto', imagem: tela, largura: tela.width, altura: tela.height, miniatura: miniaturaDe(tela, tela.width, tela.height) },
    };
  }
  if (!arquivo.type.startsWith('video/')) throw new Error(`${arquivo.name} não é vídeo nem foto.`);

  const url = URL.createObjectURL(arquivo);
  const v = document.createElement('video');
  v.preload = 'auto';
  v.muted = true;
  v.playsInline = true;
  v.src = url;
  try {
    await esperar(v, 'loadedmetadata');
    /* O vídeo gravado pelo próprio navegador às vezes chega sem duração
       escrita: ela só aparece quando se pede o fim. */
    if (!Number.isFinite(v.duration)) {
      v.currentTime = 1e7;
      await esperar(v, 'durationchange', 8000).catch(() => undefined);
    }
    const duracao = Number.isFinite(v.duration) ? v.duration : 0;
    if (!duracao) throw new Error('sem duração');
    v.currentTime = Math.min(0.5, duracao / 2);
    await esperar(v, 'seeked', 8000).catch(() => undefined);
    const miniatura = v.videoWidth ? miniaturaDe(v, v.videoWidth, v.videoHeight) : null;
    return {
      midia: { ...base, tipo: 'video', duracao: Math.round(duracao * 1000) / 1000, largura: v.videoWidth, altura: v.videoHeight, temAudio: true },
      fonte: { tipo: 'video', url, miniatura },
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new Error(`Este navegador não conseguiu abrir ${arquivo.name}. Vídeos MP4 e WEBM abrem em todos; o MOV do iPhone abre no Safari e quase sempre no Chrome.`);
  } finally {
    v.removeAttribute('src');
    v.load();
  }
}

export function soltarFonte(f: Fonte) {
  if (f.tipo === 'video') URL.revokeObjectURL(f.url);
}

/* ── O desenho de um instante ─────────────────────────────────────────── */

/** O retângulo da imagem dentro do quadro: inteira com faixas, ou cobrindo e cortando. */
export function encaixe(largura: number, altura: number, W: number, H: number, preencher: boolean) {
  const s = preencher ? Math.max(W / largura, H / altura) : Math.min(W / largura, H / altura);
  const w = largura * s, h = altura * s;
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}

/** Quebra o letreiro em linhas que cabem na largura, palavra por palavra. */
export function quebrarLinhas(texto: string, largura: number, medir: (s: string) => number): string[] {
  const linhas: string[] = [];
  for (const paragrafo of texto.split('\n')) {
    let linha = '';
    for (const palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      const tentativa = linha ? `${linha} ${palavra}` : palavra;
      if (linha && medir(tentativa) > largura) { linhas.push(linha); linha = palavra; } else linha = tentativa;
    }
    linhas.push(linha);
  }
  return linhas;
}

function desenharLetreiro(ctx: CanvasRenderingContext2D, l: Letreiro, W: number, H: number) {
  const tamanho = Math.round(H * TAMANHO_DO_LETREIRO[l.tamanho].fracao);
  ctx.font = `700 ${tamanho}px system-ui, 'Segoe UI', Roboto, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const linhas = quebrarLinhas(l.texto.trim(), W * 0.86, s => ctx.measureText(s).width);
  const altura = tamanho * 1.25;
  const centro = l.posicao === 'alto' ? H * 0.14 : l.posicao === 'baixo' ? H * 0.84 : H / 2;
  const topo = centro - (linhas.length * altura) / 2;
  const cor = COR_DO_LETREIRO[l.cor].hex;
  if (l.faixa) {
    const largura = Math.min(W, Math.max(...linhas.map(s => ctx.measureText(s).width)) + tamanho * 1.2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = l.cor === 'preto' ? 'rgba(255,255,255,0.78)' : 'rgba(0,0,0,0.6)';
    ctx.fillRect((W - largura) / 2, topo - tamanho * 0.3, largura, linhas.length * altura + tamanho * 0.6);
  }
  linhas.forEach((s, k) => {
    const y = topo + altura * (k + 0.5);
    if (!l.faixa) {
      /* Sem faixa, o contorno é o que deixa a letra branca legível no céu claro. */
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(2, tamanho / 9);
      ctx.strokeStyle = l.cor === 'preto' ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.75)';
      ctx.strokeText(s, W / 2, y);
    }
    ctx.fillStyle = cor;
    ctx.fillText(s, W / 2, y);
  });
}

/**
 * Desenha o instante no canvas. A imagem de cada cena vem de quem toca: o
 * elemento de vídeo já na posição certa, ou a foto. A que ainda não chegou
 * não se desenha, e o quadro fica preto ali, como no monitor de verdade.
 */
export function desenharInstante(
  ctx: CanvasRenderingContext2D, m: Montagem, inst: Instante,
  imagem: (c: Cena) => { fonte: CanvasImageSource; largura: number; altura: number } | null,
) {
  const { largura: W, altura: H } = DIMENSOES[m.formato];
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  for (const c of inst.camadas) {
    const img = imagem(c.cena);
    if (!img || !img.largura) continue;
    const r = encaixe(img.largura, img.altura, W, H, c.cena.enquadramento === 'preencher');
    ctx.globalAlpha = c.opacidade;
    ctx.drawImage(img.fonte, r.x, r.y, r.w, r.h);
  }
  if (inst.preto > 0) {
    ctx.globalAlpha = inst.preto;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalAlpha = 1;
  for (const l of inst.letreiros) desenharLetreiro(ctx, l, W, H);
}

/* ── Quem toca ────────────────────────────────────────────────────────── */

/**
 * Um elemento de vídeo por cena, e não por arquivo: dividida com a lâmina e
 * ligada por um dissolver, a mesma gravação aparece duas vezes ao mesmo tempo,
 * em dois pontos diferentes, e um elemento só não está em dois lugares.
 */
export class TocadorDaMontagem {
  private videos = new Map<string, HTMLVideoElement>();
  private ganhos = new Map<string, GainNode>();

  constructor(
    private fonte: (midia: string) => Fonte | undefined,
    private aoMudarImagem: () => void = () => {},
    /** Na exportação, o som de cada cena vai para a mistura, e não para a caixa de som. */
    private mistura: { contexto: AudioContext; destino: AudioNode } | null = null,
  ) {}

  private elemento(c: Cena): HTMLVideoElement | null {
    const f = this.fonte(c.midia);
    if (!f || f.tipo !== 'video') return null;
    let v = this.videos.get(c.id);
    if (v && v.dataset.url !== f.url) { this.soltar(c.id); v = undefined; }
    if (!v) {
      v = document.createElement('video');
      v.preload = 'auto';
      v.playsInline = true;
      v.dataset.url = f.url;
      v.src = f.url;
      v.addEventListener('seeked', this.aoMudarImagem);
      v.addEventListener('loadeddata', this.aoMudarImagem);
      if (this.mistura) {
        try {
          const origem = this.mistura.contexto.createMediaElementSource(v);
          const ganho = this.mistura.contexto.createGain();
          origem.connect(ganho).connect(this.mistura.destino);
          this.ganhos.set(c.id, ganho);
        } catch { /* sem mistura, o vídeo sai sem som, e a gravação continua */ }
      }
      this.videos.set(c.id, v);
    }
    return v;
  }

  private soltar(id: string) {
    const v = this.videos.get(id);
    if (!v) return;
    v.pause();
    v.removeEventListener('seeked', this.aoMudarImagem);
    v.removeEventListener('loadeddata', this.aoMudarImagem);
    v.removeAttribute('src');
    v.load();
    this.videos.delete(id);
    this.ganhos.delete(id);
  }

  /**
   * Se todo vídeo do instante já está no quadro pedido. Enquanto um vídeo
   * busca, o navegador não entrega imagem nenhuma dele, e desenhar ali poria
   * um quadro preto entre dois quadros certos — arrastar o indicador piscaria
   * a cada passo. Quem desenha espera, e o 'seeked' chama de novo.
   */
  pronto(inst: Instante) {
    return inst.camadas.every(c => {
      const v = this.videos.get(c.cena.id);
      return !v || (v.readyState >= 2 && !v.seeking);
    });
  }

  imagem = (c: Cena) => {
    const f = this.fonte(c.midia);
    if (!f) return null;
    if (f.tipo === 'foto') return { fonte: f.imagem, largura: f.largura, altura: f.altura };
    const v = this.videos.get(c.id);
    return v && v.readyState >= 2 ? { fonte: v, largura: v.videoWidth, altura: v.videoHeight } : null;
  };

  /**
   * Põe cada vídeo onde o instante pede. Tocando, o elemento corre sozinho e
   * só se corrige quando escorrega mais de um quarto de segundo; parado, vai
   * ao quadro exato. A cena que entra no segundo seguinte já se posiciona
   * antes, senão a troca de cena mostraria um instante preto.
   */
  sincronizar(m: Montagem, inst: Instante, t: number, tocando: boolean) {
    const ativas = new Set(inst.camadas.map(c => c.cena.id));
    for (const camada of inst.camadas) {
      const v = this.elemento(camada.cena);
      if (!v) continue;
      const ganho = this.ganhos.get(camada.cena.id);
      if (ganho) { ganho.gain.value = camada.ganho; v.volume = 1; v.muted = false; } else {
        v.volume = Math.max(0, Math.min(1, camada.ganho));
        v.muted = camada.ganho === 0;
      }
      const alvo = camada.tempoNoArquivo;
      if (tocando) {
        if (v.paused) { v.currentTime = alvo; void v.play()?.catch?.(() => {}); } else if (Math.abs(v.currentTime - alvo) > 0.25) v.currentTime = alvo;
      } else {
        if (!v.paused) v.pause();
        if (Math.abs(v.currentTime - alvo) > 0.5 / QPS_DO_VIDEO) v.currentTime = alvo;
      }
    }
    const posicoes = posicoesDasCenas(m);
    m.cenas.forEach((c, k) => {
      if (ativas.has(c.id)) return;
      const chega = posicoes[k].inicio - t;
      const v = chega > 0 && chega <= 1 ? this.elemento(c) : this.videos.get(c.id);
      if (!v) return;
      if (!v.paused) v.pause();
      if (chega > 0 && chega <= 1 && Math.abs(v.currentTime - c.entrada) > 0.05) v.currentTime = c.entrada;
    });
    for (const id of [...this.videos.keys()]) if (!m.cenas.some(c => c.id === id)) this.soltar(id);
  }

  /** Espera os vídeos do instante chegarem ao quadro pedido, para a gravação não começar no preto. */
  async prontos(inst: Instante, ms = 8000) {
    await Promise.all(inst.camadas.map(async c => {
      const v = this.videos.get(c.cena.id);
      if (!v) return;
      if (v.readyState >= 2 && !v.seeking) return;
      await esperar(v, v.seeking ? 'seeked' : 'loadeddata', ms).catch(() => undefined);
    }));
  }

  parar() { for (const v of this.videos.values()) v.pause(); }

  destruir() { for (const id of [...this.videos.keys()]) this.soltar(id); }
}

/* ── A gravação ───────────────────────────────────────────────────────── */

const FORMATOS_DE_GRAVACAO = [
  { tipo: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', extensao: 'mp4' },
  { tipo: 'video/mp4;codecs=avc1,opus', extensao: 'mp4' },
  { tipo: 'video/mp4;codecs=avc1', extensao: 'mp4' },
  { tipo: 'video/mp4', extensao: 'mp4' },
  { tipo: 'video/webm;codecs=vp9,opus', extensao: 'webm' },
  { tipo: 'video/webm;codecs=vp8,opus', extensao: 'webm' },
  { tipo: 'video/webm', extensao: 'webm' },
];

/** O formato que este navegador grava: o MP4 quando pode, que abre em todo celular. */
export function formatoDeGravacao(): { tipo: string; extensao: string } | null {
  if (typeof MediaRecorder === 'undefined' || typeof HTMLCanvasElement.prototype.captureStream !== 'function') return null;
  return FORMATOS_DE_GRAVACAO.find(f => MediaRecorder.isTypeSupported(f.tipo)) ?? null;
}

export type Gravacao = { blob: Blob; extensao: string };
export type Gravar = (
  m: Montagem, fonte: (midia: string) => Fonte | undefined,
  opcoes: { aoProgredir: (fracao: number) => void; sinal: AbortSignal; quadro?: HTMLCanvasElement | null },
) => Promise<Gravacao>;

/**
 * Grava a montagem num vídeo, tocando-a do começo ao fim. `quadro`, quando
 * vem, é o canvas da janela de exportação, que mostra o que está sendo gravado.
 */
export const gravarMontagem: Gravar = async (m, fonte, { aoProgredir, sinal, quadro }) => {
  const formato = formatoDeGravacao();
  if (!formato) throw new Error('Este navegador não grava vídeo. O Chrome, o Edge, o Firefox e o Safari atualizados gravam.');
  const { largura: W, altura: H } = DIMENSOES[m.formato];
  const tela = quadro ?? document.createElement('canvas');
  tela.width = W;
  tela.height = H;
  const ctx = tela.getContext('2d');
  if (!ctx) throw new Error('Este navegador não deixou desenhar o vídeo.');

  const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  const audio = Contexto ? new Contexto() : null;
  const destino = audio?.createMediaStreamDestination() ?? null;
  const tocador = new TocadorDaMontagem(fonte, () => {}, audio && destino ? { contexto: audio, destino } : null);
  const total = duracaoTotal(m);

  const imagem = tela.captureStream(QPS_DO_VIDEO);
  const faixas = [...imagem.getVideoTracks(), ...(destino?.stream.getAudioTracks() ?? [])];
  const gravador = new MediaRecorder(new MediaStream(faixas), { mimeType: formato.tipo, videoBitsPerSecond: 5_000_000 });
  const pedacos: Blob[] = [];
  gravador.ondataavailable = e => { if (e.data.size) pedacos.push(e.data); };
  const acabou = new Promise<void>(resolve => { gravador.onstop = () => resolve(); });

  let iniciado = false;
  try {
    await audio?.resume();
    const primeiro = instante(m, 0);
    tocador.sincronizar(m, primeiro, 0, false);
    await tocador.prontos(primeiro);
    desenharInstante(ctx, m, primeiro, tocador.imagem);
    gravador.start(1000);
    iniciado = true;
    const comeco = performance.now();
    await new Promise<void>((resolve, reject) => {
      const passo = () => {
        if (sinal.aborted) { reject(new DOMException('cancelada', 'AbortError')); return; }
        const t = Math.min(total, (performance.now() - comeco) / 1000);
        const inst = instante(m, t);
        tocador.sincronizar(m, inst, t, true);
        /* O vídeo que ainda busca não tem imagem: o gravador repete o último quadro. */
        if (tocador.pronto(inst)) desenharInstante(ctx, m, inst, tocador.imagem);
        aoProgredir(total ? t / total : 1);
        if (t >= total) { resolve(); return; }
        requestAnimationFrame(passo);
      };
      requestAnimationFrame(passo);
    });
    /* O último quadro fica um instante para o gravador pegá-lo. */
    await new Promise(r => setTimeout(r, 1000 / QPS_DO_VIDEO * 2));
  } finally {
    tocador.parar();
    if (gravador.state !== 'inactive') gravador.stop();
    if (iniciado) await acabou;
    tocador.destruir();
    for (const f of faixas) f.stop();
    void audio?.close();
  }
  return { blob: new Blob(pedacos, { type: formato.tipo.split(';')[0] }), extensao: formato.extensao };
};
