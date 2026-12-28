import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clapperboard, Copy, Layers, MoveLeft, MoveRight, Pause, Play, Plus, Redo2, SkipBack, SkipForward,
  StepBack, StepForward, Trash2, Undo2,
} from 'lucide-react';
import {
  ALTURA_DA_ANIMACAO, LARGURA_DA_ANIMACAO, PALETA_DA_ANIMACAO, PAPEL, VELOCIDADES,
  codificarGif, folhaDoQuadro, folhaEmBranco, novoIdDeQuadro, pintarTraco, quadroEmBranco,
  type Animacao, type Gesto, type Quadro, type Traco,
} from './animacao';
import {
  AbaDoDocumento, BarraDeMenusDeCriacao, CSS_DA_SUITE_DE_CRIACAO, PaletaDeFerramentas,
  type EntradaDaJanela, type FerramentaDaJanela,
} from './suiteDeCriacao';
import { downloadBlob } from '../lib/imageTools';
import { CAMADA_DO_MENU } from './camadas';

/**
 * A janela do animador da HM090.
 *
 * É o quarto programa da suíte de criação, com a barra de menus, a coluna de
 * ferramentas e a aba do documento dos outros três, e o que só animador tem:
 * a linha do tempo embaixo, com um quadro ao lado do outro, e a casca de
 * cebola, que mostra o quadro de antes em vermelho e o de depois em verde,
 * clarinhos, por baixo do que se desenha. Os nomes são os que Animate,
 * OpenToonz, Krita e Pencil2D têm em comum.
 *
 * ── A janela não guarda a animação ───────────────────────────────────────
 * Quem guarda é o laboratório, que a grava no rascunho e confere as tarefas.
 * A janela guarda o que é da mesa — a ferramenta na mão, a cor, o quadro
 * aberto, o desfazer — e devolve cada mudança dizendo em que quadro se
 * desenhou e se a casca de cebola estava ligada, que é o que a tarefa dela
 * conta.
 *
 * ── O traço se pinta enquanto o dedo corre ───────────────────────────────
 * Refazer o quadro a cada ponto seria refazer todos os traços dele a cada
 * movimento. A folha se copia uma vez ao apertar, o trecho novo se carimba
 * nela, e só ao soltar o traço entra no quadro.
 */

export interface MudancaDaAnimacao {
  /** O quadro em que se desenhou, quando a mudança foi desenhar. */
  desenhouEm?: string;
  /** A casca de cebola estava ligada, e havia quadro antes para ver. */
  comCebola?: boolean;
}

type Ferramenta = 'pincel' | 'lapis' | 'borracha' | 'balde' | 'conta-gotas' | 'linha';

const NOME_DA_FERRAMENTA: Record<Ferramenta, string> = {
  pincel: 'Pincel', lapis: 'Lápis', borracha: 'Borracha', balde: 'Balde de tinta', 'conta-gotas': 'Conta-gotas', linha: 'Linha',
};
const DICA_DA_FERRAMENTA: Record<Ferramenta, string> = {
  pincel: 'Arraste para desenhar. O tamanho do pincel fica no painel da direita.',
  lapis: 'Traço fino, para o contorno e o detalhe.',
  borracha: 'Arraste para apagar: a borracha pinta com a cor do papel.',
  balde: 'Clique dentro de uma região fechada para enchê-la com a cor escolhida.',
  'conta-gotas': 'Clique numa cor do desenho para pegá-la.',
  linha: 'Arraste do começo ao fim da linha reta.',
};
const ROTULO_DA_FERRAMENTA: [string, Ferramenta][] = [
  ['Pincel (B)', 'pincel'], ['Lápis (Shift+Y)', 'lapis'], ['Borracha (E)', 'borracha'],
  ['Balde de tinta (K)', 'balde'], ['Conta-gotas (I)', 'conta-gotas'], ['Linha (N)', 'linha'],
];
const LAPIS = 2;
const HISTORICO = 100;

const CORES_RGB = PALETA_DA_ANIMACAO.map(c => {
  const v = parseInt(c.hex.slice(1), 16);
  return [(v >> 16) & 0xff, (v >> 8) & 0xff, v & 0xff];
});

/* Comentário dentro deste template não leva crase: fecha a string. */
export const CSS_DO_ANIMADOR = `
.an-janela {
  flex: 1; min-height: 0; display: flex; flex-direction: column;
  background: #26272B; color: #E4E4E7;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 12.5px;
  --cr-acento: #D9480F; --cr-fundo: #1C1D20; --cr-borda: #38393E;
}
.an-titulo { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #1C1D20; border-bottom: 1px solid #38393E; font-size: 12px; }
.an-titulo-app { font-weight: 600; color: #FFFFFF; }
.an-titulo-arquivo { color: #C4C5CA; }
.an-titulo-acoes { margin-left: auto; display: flex; gap: 2px; }
.an-menus { display: flex; gap: 2px; padding: 2px 6px; background: #1C1D20; border-bottom: 1px solid #38393E; flex-wrap: wrap; }
.an-menu-ancora { position: relative; }
.an-menu-botao { padding: 4px 8px; border-radius: 4px; color: #E4E4E7; background: transparent; }
.an-menu-botao:hover, .an-menu-botao[aria-expanded="true"] { background: #3A3B41; }
.an-menu { position: absolute; top: 100%; left: 0; z-index: ${CAMADA_DO_MENU}; min-width: 240px; max-height: min(72vh, 600px); overflow-y: auto; padding: 4px; background: #2F3036; border: 1px solid #45464D; border-radius: 6px; box-shadow: 0 10px 24px rgba(0,0,0,0.45); }
.an-menu-item { display: flex; justify-content: space-between; gap: 16px; width: 100%; padding: 6px 10px; border-radius: 4px; text-align: left; color: #E4E4E7; background: transparent; }
.an-menu-item:hover { background: #D9480F; color: #FFFFFF; }
.an-menu-item[aria-checked="true"]::before { content: '✓'; margin-right: 6px; }
.an-menu-atalho { color: #A1A1AA; }
.an-menu-item:hover .an-menu-atalho { color: #FFFFFF; }
.an-menu-divisoria { height: 1px; margin: 4px 2px; background: #45464D; }
.an-menu-rotulo { padding: 6px 10px 2px; font-size: 10.5px; color: #A1A1AA; text-transform: uppercase; letter-spacing: .05em; }
.an-opcoes { display: flex; align-items: center; gap: 12px; min-height: 32px; padding: 3px 10px; background: #2B2C31; border-bottom: 1px solid #38393E; font-size: 12px; overflow: hidden; }
.an-opcoes-nome { font-weight: 600; color: #FFFFFF; flex: none; }
.an-opcoes-dica { color: #A1A1AA; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.an-corpo { flex: 1; min-height: 0; display: flex; }
.an-centro { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.an-mesa { flex: 1; min-height: 0; overflow: auto; display: flex; align-items: center; justify-content: center; padding: 16px; background: #18181B; }
.an-palco { position: relative; flex: none; width: min(100%, 720px); aspect-ratio: 4 / 3; background: #FFFFFF; box-shadow: 0 2px 12px rgba(0,0,0,0.5); touch-action: none; line-height: 0; }
.an-palco canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.an-palco[data-ferramenta="balde"], .an-palco[data-ferramenta="conta-gotas"] { cursor: crosshair; }
.an-palco[data-ferramenta="pincel"], .an-palco[data-ferramenta="lapis"], .an-palco[data-ferramenta="linha"], .an-palco[data-ferramenta="borracha"] { cursor: crosshair; }
.an-bt { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 30px; height: 30px; padding: 0 6px; border-radius: 5px; color: #D4D4D8; background: transparent; }
.an-bt:hover { background: #3A3B41; }
.an-bt[aria-pressed="true"] { background: #D9480F; color: #FFFFFF; }
.an-bt:disabled { opacity: 0.4; cursor: not-allowed; }
.an-direita { width: 232px; flex: none; overflow-y: auto; background: #202125; border-left: 1px solid #38393E; }
.an-painel { padding: 10px 12px; border-bottom: 1px solid #38393E; display: flex; flex-direction: column; gap: 8px; }
.an-painel-titulo { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #A1A1AA; }
.an-faixa { width: 100%; accent-color: #D9480F; }
.an-amostras { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.an-amostra { aspect-ratio: 1; border-radius: 5px; border: 1px solid #45464D; cursor: pointer; padding: 0; }
.an-amostra[aria-pressed="true"] { outline: 2px solid #FFFFFF; outline-offset: 1px; }
.an-ajuda { color: #A1A1AA; line-height: 1.4; }
.an-pe { flex: none; }
.an-linha-do-tempo { flex: none; background: #1C1D20; border-top: 1px solid #38393E; display: flex; flex-direction: column; }
.an-transporte { display: flex; align-items: center; gap: 4px; padding: 4px 8px; flex-wrap: wrap; border-bottom: 1px solid #2E2F34; }
.an-transporte-divisoria { width: 1px; height: 20px; background: #38393E; margin: 0 4px; }
.an-transporte select { background: #18181B; color: #E4E4E7; border: 1px solid #45464D; border-radius: 4px; padding: 2px 4px; font: inherit; }
.an-contagem { margin-left: auto; color: #A1A1AA; font-variant-numeric: tabular-nums; }
.an-faixa-de-quadros { display: flex; gap: 6px; padding: 8px; overflow-x: auto; align-items: flex-end; }
.an-miniatura { flex: none; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 3px; border-radius: 5px; background: transparent; color: #A1A1AA; border: 2px solid transparent; }
.an-miniatura canvas { width: 72px; height: 54px; background: #FFFFFF; border-radius: 2px; display: block; }
.an-miniatura[aria-current="true"] { border-color: #D9480F; color: #FFFFFF; }
.an-miniatura-numero { font-size: 11px; font-variant-numeric: tabular-nums; }
.an-acoes-do-quadro { display: flex; gap: 4px; padding: 0 8px 8px; flex-wrap: wrap; }
.an-status { display: flex; gap: 14px; padding: 4px 10px; background: #1C1D20; border-top: 1px solid #38393E; color: #A1A1AA; font-size: 11.5px; font-variant-numeric: tabular-nums; flex-wrap: wrap; }
.an-fundo-do-dialogo { position: absolute; inset: 0; z-index: ${CAMADA_DO_MENU}; background: rgba(0,0,0,0.55); display: flex; align-items: center; justify-content: center; padding: 12px; }
.an-dialogo { width: min(460px, 100%); max-height: 100%; overflow: auto; background: #2B2C31; border: 1px solid #45464D; border-radius: 8px; padding: 16px; display: flex; flex-direction: column; gap: 10px; color: #E4E4E7; }
.an-dialogo h3 { margin: 0; font-size: 14px; color: #FFFFFF; }
.an-dialogo label { display: flex; flex-direction: column; gap: 4px; }
.an-entrada { width: 100%; padding: 5px 8px; border-radius: 4px; border: 1px solid #45464D; background: #18181B; color: #F4F4F5; }
.an-dialogo-acoes { display: flex; justify-content: flex-end; gap: 8px; }
.an-botao { padding: 6px 12px; border-radius: 5px; background: #D9480F; color: #FFFFFF; font-weight: 600; }
.an-botao:hover { background: #C2410C; }
.an-botao-claro { padding: 6px 12px; border-radius: 5px; background: #3A3B41; color: #E4E4E7; }
.an-botao-claro:hover { background: #45464D; }
/* No celular a coluna de ferramentas vira faixa de cima, o painel da direita
   desce para baixo do palco, e a linha do tempo continua no pé. */
@media (max-width: 760px) {
  .an-corpo { flex-direction: column; overflow-y: auto; }
  .an-corpo > .cr-paleta { order: -2; width: auto; flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; border-right: none; border-bottom: 1px solid #38393E; }
  .an-corpo .cr-paleta-divisoria { flex-basis: auto; width: 1px; height: auto; margin: 2px 3px; }
  .an-corpo .cr-ferramenta { flex: none; }
  .an-corpo .cr-cores { display: none; }
  .an-centro { flex: none; order: -1; }
  .an-mesa { flex: none; padding: 8px; }
  .an-direita { flex: none; width: auto; border-left: none; border-top: 1px solid #38393E; overflow: visible; }
  .an-amostras { grid-template-columns: repeat(8, 1fr); }
  .an-opcoes-dica { display: none; }
  .an-status { display: none; }
  .an-miniatura canvas { width: 52px; height: 39px; }
  .an-faixa-de-quadros { padding: 6px 8px; }
}
${CSS_DA_SUITE_DE_CRIACAO}
`;

/* ── Pintar no canvas ─────────────────────────────────────────────────── */

type ModoDaPintura = 'quadro' | 'antes' | 'depois';

/**
 * A folha no canvas. No quadro aberto o papel fica transparente, para a
 * casca de cebola de baixo aparecer; na casca, só o desenho, tingido.
 */
function pintar(el: HTMLCanvasElement | null, px: Uint8Array | null, modo: ModoDaPintura) {
  const ctx = el?.getContext?.('2d');
  if (!el || !ctx) return;
  const W = LARGURA_DA_ANIMACAO, H = ALTURA_DA_ANIMACAO;
  if (el.width !== W) el.width = W;
  if (el.height !== H) el.height = H;
  if (!px) { ctx.clearRect(0, 0, W, H); return; }
  const dados = new Uint8ClampedArray(W * H * 4);
  const tinta = modo === 'antes' ? [229, 56, 59, 80] : modo === 'depois' ? [46, 158, 91, 70] : null;
  for (let k = 0; k < px.length; k++) {
    const i = px[k];
    if (i === PAPEL) continue;
    const c = tinta ?? CORES_RGB[i];
    dados[k * 4] = c[0]; dados[k * 4 + 1] = c[1]; dados[k * 4 + 2] = c[2]; dados[k * 4 + 3] = tinta ? tinta[3] : 255;
  }
  ctx.putImageData(new ImageData(dados, W, H), 0, 0);
}

const LADO_DA_MINIATURA = 5;

/** O quadro em miniatura, na linha do tempo: um ponto a cada cinco. */
function Miniatura({ quadro }: { quadro: Quadro }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current;
    const ctx = el?.getContext?.('2d');
    if (!el || !ctx) return;
    const W = LARGURA_DA_ANIMACAO / LADO_DA_MINIATURA, H = ALTURA_DA_ANIMACAO / LADO_DA_MINIATURA;
    el.width = W; el.height = H;
    const px = folhaDoQuadro(quadro);
    const dados = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = CORES_RGB[px[(y * LADO_DA_MINIATURA + 2) * LARGURA_DA_ANIMACAO + x * LADO_DA_MINIATURA + 2]];
        const k = (y * W + x) * 4;
        dados[k] = c[0]; dados[k + 1] = c[1]; dados[k + 2] = c[2]; dados[k + 3] = 255;
      }
    }
    ctx.putImageData(new ImageData(dados, W, H), 0, 0);
  }, [quadro]);
  return <canvas ref={ref} aria-hidden="true" />;
}

const editavel = (alvo: EventTarget | null) => {
  const el = alvo as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
};

const segundos = (a: Animacao) => (a.quadros.length / a.qps).toFixed(1).replace('.', ',');

/* ── A janela ─────────────────────────────────────────────────────────── */

export function EditorDeAnimacao({ animacao, nome, ativo = true, mudar, aoTocarUmaVolta, aoExportar, aoAvisar, aoMedirOPe }: {
  animacao: Animacao;
  /** O nome do documento, na aba e na barra de título. */
  nome: string;
  /** Escondida atrás do caderno, a janela não ouve o teclado. */
  ativo?: boolean;
  mudar: (a: Animacao, m?: MudancaDaAnimacao) => void;
  /** Cada quadro passou pela tela uma vez, tocando. */
  aoTocarUmaVolta: () => void;
  aoExportar: (nomeDoArquivo: string, bytes: Uint8Array) => void;
  aoAvisar: (texto: string) => void;
  /**
   * A altura da linha do tempo e da barra de status, que o programa tem
   * coladas no pé: a moldura sobe a cápsula essa altura. Medida, e não
   * escrita, porque no celular a linha do tempo quebra em duas linhas.
   */
  aoMedirOPe?: (altura: number) => void;
}) {
  const [ferramenta, setFerramenta] = useState<Ferramenta>('pincel');
  const [cor, setCor] = useState(1);
  const [tamanhos, setTamanhos] = useState({ pincel: 6, borracha: 18, linha: 4 });
  const [atual, setAtual] = useState(0);
  const [cebola, setCebola] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [repetir, setRepetir] = useState(true);
  const [menu, setMenu] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [nomeDoGif, setNomeDoGif] = useState('');
  const [, setRevisao] = useState(0);

  const palco = useRef<HTMLDivElement>(null);
  const pe = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const camadaAntes = useRef<HTMLCanvasElement>(null);
  const camadaDepois = useRef<HTMLCanvasElement>(null);
  const passado = useRef<Animacao[]>([]);
  const futuro = useRef<Animacao[]>([]);
  const gesto = useRef<{ base: Uint8Array; folha: Uint8Array; traco: Traco; linha: boolean } | null>(null);

  const quadros = animacao.quadros;
  const indice = Math.min(atual, quadros.length - 1);
  const quadro = quadros[indice];

  /* O mais recente de tudo o que os relógios e o teclado leem, num lugar só:
     o intervalo da reprodução e o ouvinte da janela nascem uma vez. */
  const vivo = useRef({ animacao, indice, mudar, aoTocarUmaVolta, repetir, tocando });
  vivo.current = { animacao, indice, mudar, aoTocarUmaVolta, repetir, tocando };

  const aplicar = useCallback((nova: Animacao, m?: MudancaDaAnimacao) => {
    passado.current = [...passado.current.slice(-(HISTORICO - 1)), vivo.current.animacao];
    futuro.current = [];
    vivo.current.mudar(nova, m);
  }, []);

  const desfazer = useCallback(() => {
    const anterior = passado.current.pop();
    if (!anterior) { aoAvisar('Não há nada para desfazer.'); return; }
    futuro.current.push(vivo.current.animacao);
    vivo.current.mudar(anterior);
    setRevisao(r => r + 1);
  }, [aoAvisar]);
  const refazer = useCallback(() => {
    const proxima = futuro.current.pop();
    if (!proxima) { aoAvisar('Não há nada para refazer.'); return; }
    passado.current.push(vivo.current.animacao);
    vivo.current.mudar(proxima);
    setRevisao(r => r + 1);
  }, [aoAvisar]);

  const trocarQuadro = (q: Quadro) => quadros.map((x, k) => (k === indice ? q : x));
  const irPara = useCallback((k: number) => {
    const n = vivo.current.animacao.quadros.length;
    setAtual(Math.max(0, Math.min(n - 1, k)));
  }, []);

  useEffect(() => {
    const el = pe.current;
    if (!el || !aoMedirOPe || typeof ResizeObserver === 'undefined') return;
    const medir = () => aoMedirOPe(Math.ceil(el.getBoundingClientRect().height));
    const observador = new ResizeObserver(medir);
    observador.observe(el);
    medir();
    return () => observador.disconnect();
  }, [aoMedirOPe]);

  /* ── O palco ── */

  useEffect(() => {
    if (gesto.current) return;
    pintar(tela.current, folhaDoQuadro(quadro), 'quadro');
  }, [quadro]);

  useEffect(() => {
    const ver = cebola && !tocando;
    pintar(camadaAntes.current, ver && indice > 0 ? folhaDoQuadro(quadros[indice - 1]) : null, 'antes');
    pintar(camadaDepois.current, ver && indice < quadros.length - 1 ? folhaDoQuadro(quadros[indice + 1]) : null, 'depois');
  }, [cebola, tocando, indice, quadros]);

  const ponto = (e: React.PointerEvent) => {
    const r = palco.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / (r.width || 1)) * LARGURA_DA_ANIMACAO;
    const y = ((e.clientY - r.top) / (r.height || 1)) * ALTURA_DA_ANIMACAO;
    return { x: Math.round(Math.max(0, Math.min(LARGURA_DA_ANIMACAO - 1, x))), y: Math.round(Math.max(0, Math.min(ALTURA_DA_ANIMACAO - 1, y))) };
  };

  const entregar = (g: Gesto) => {
    aplicar({ ...animacao, quadros: trocarQuadro({ ...quadro, gestos: [...quadro.gestos, g] }) },
      { desenhouEm: quadro.id, comCebola: cebola && indice > 0 });
  };

  const apertou = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (tocando) setTocando(false);
    const p = ponto(e);
    const folha = folhaDoQuadro(quadro);
    if (ferramenta === 'conta-gotas') {
      const achada = folha[p.y * LARGURA_DA_ANIMACAO + p.x];
      setCor(achada);
      setFerramenta(achada === PAPEL ? 'borracha' : 'pincel');
      aoAvisar(`Cor ${PALETA_DA_ANIMACAO[achada].nome} na mão.`);
      return;
    }
    if (ferramenta === 'balde') {
      if (folha[p.y * LARGURA_DA_ANIMACAO + p.x] === cor) { aoAvisar('Esta região já tem essa cor.'); return; }
      entregar({ tipo: 'balde', cor, x: p.x, y: p.y });
      return;
    }
    const espessura = ferramenta === 'lapis' ? LAPIS : ferramenta === 'borracha' ? tamanhos.borracha
      : ferramenta === 'linha' ? tamanhos.linha : tamanhos.pincel;
    const traco: Traco = { tipo: 'traco', cor: ferramenta === 'borracha' ? PAPEL : cor, espessura, pontos: [p.x, p.y] };
    const copia = folha.slice();
    pintarTraco(copia, traco);
    gesto.current = { base: folha, folha: copia, traco, linha: ferramenta === 'linha' };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    pintar(tela.current, copia, 'quadro');
  };

  const moveu = (e: React.PointerEvent) => {
    const g = gesto.current;
    if (!g) return;
    const p = ponto(e);
    const t = g.traco;
    if (g.linha) {
      t.pontos = [t.pontos[0], t.pontos[1], p.x, p.y];
      g.folha = g.base.slice();
      pintarTraco(g.folha, t);
    } else {
      const n = t.pontos.length;
      if (Math.hypot(p.x - t.pontos[n - 2], p.y - t.pontos[n - 1]) < 1.5) return;
      t.pontos.push(p.x, p.y);
      pintarTraco(g.folha, t, n);
    }
    pintar(tela.current, g.folha, 'quadro');
  };

  const soltou = () => {
    const g = gesto.current;
    if (!g) return;
    gesto.current = null;
    entregar(g.traco);
  };

  /* ── Os quadros ── */

  const novoQuadro = () => {
    const novo = quadroEmBranco();
    aplicar({ ...animacao, quadros: [...quadros.slice(0, indice + 1), novo, ...quadros.slice(indice + 1)] });
    setAtual(indice + 1);
  };
  const duplicarQuadro = () => {
    const copia: Quadro = { id: novoIdDeQuadro(), gestos: quadro.gestos };
    aplicar({ ...animacao, quadros: [...quadros.slice(0, indice + 1), copia, ...quadros.slice(indice + 1)] });
    setAtual(indice + 1);
  };
  const excluirQuadro = () => {
    if (quadros.length === 1) { aoAvisar('A animação precisa de pelo menos um quadro. Para recomeçar este, use Editar › Limpar o quadro.'); return; }
    aplicar({ ...animacao, quadros: quadros.filter((_, k) => k !== indice) });
    setAtual(Math.max(0, indice - 1));
  };
  const moverQuadro = (passo: -1 | 1) => {
    const destino = indice + passo;
    if (destino < 0 || destino >= quadros.length) { aoAvisar(passo < 0 ? 'Este já é o primeiro quadro.' : 'Este já é o último quadro.'); return; }
    const nova = [...quadros];
    [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
    aplicar({ ...animacao, quadros: nova });
    setAtual(destino);
  };
  const limparQuadro = () => {
    if (folhaEmBranco(folhaDoQuadro(quadro))) { aoAvisar('Este quadro já está em branco.'); return; }
    aplicar({ ...animacao, quadros: trocarQuadro({ ...quadro, gestos: [] }) });
  };
  const inverterOrdem = () => {
    if (quadros.length < 2) { aoAvisar('Com um quadro só não há ordem para inverter.'); return; }
    aplicar({ ...animacao, quadros: [...quadros].reverse() });
    setAtual(quadros.length - 1 - indice);
  };
  const mudarVelocidade = (qps: number) => { if (qps !== animacao.qps) aplicar({ ...animacao, qps }); };

  /* ── A reprodução ── */

  const alternarReproducao = useCallback(() => {
    const { tocando: t, repetir: laco, indice: i, animacao: a } = vivo.current;
    /* Sem repetir, apertar Reproduzir no último quadro recomeça do primeiro, como no programa de verdade. */
    if (!t && !laco && i === a.quadros.length - 1) setAtual(0);
    setTocando(!t);
  }, []);

  useEffect(() => {
    if (!tocando) return;
    if (vivo.current.animacao.quadros.length < 2) {
      setTocando(false);
      aoAvisar('Com um quadro só não há movimento para ver: duplique o quadro e mude a cópia.');
      return;
    }
    let mostrados = 1;
    let contou = false;
    const id = window.setInterval(() => {
      const { animacao: a, indice: i, repetir: laco } = vivo.current;
      const n = a.quadros.length;
      if (i + 1 >= n && !laco) { setTocando(false); return; }
      const prox = (i + 1) % n;
      mostrados++;
      if (!contou && mostrados >= n) { contou = true; vivo.current.aoTocarUmaVolta(); }
      setAtual(prox);
      if (prox === n - 1 && !laco) setTocando(false);
    }, 1000 / animacao.qps);
    return () => window.clearInterval(id);
  }, [tocando, animacao.qps, aoAvisar]);

  /* ── O teclado ── */

  const atalhos = useRef<(e: KeyboardEvent) => void>(() => {});
  atalhos.current = (e: KeyboardEvent) => {
    if (exportando || editavel(e.target)) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const tecla = e.key.toLowerCase();
    let feito = true;
    if (ctrl && tecla === 'z' && !e.shiftKey) desfazer();
    else if (ctrl && (tecla === 'y' || (tecla === 'z' && e.shiftKey))) refazer();
    else if (ctrl || e.altKey) feito = false;
    else if (tecla === 'b') setFerramenta('pincel');
    else if (tecla === 'y' && e.shiftKey) setFerramenta('lapis');
    else if (tecla === 'e') setFerramenta('borracha');
    else if (tecla === 'k') setFerramenta('balde');
    else if (tecla === 'i') setFerramenta('conta-gotas');
    else if (tecla === 'n') setFerramenta('linha');
    else if (e.key === ',') irPara(indice - 1);
    else if (e.key === '.') irPara(indice + 1);
    else if (e.key === 'Home') irPara(0);
    else if (e.key === 'End') irPara(quadros.length - 1);
    else if (e.key === 'Enter' && (e.target as HTMLElement | null)?.tagName !== 'BUTTON') alternarReproducao();
    else feito = false;
    if (feito) e.preventDefault();
  };
  useEffect(() => {
    if (!ativo) return;
    const ouvir = (e: KeyboardEvent) => atalhos.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, [ativo]);

  /* ── A exportação ── */

  const abrirExportacao = () => {
    setTocando(false);
    setNomeDoGif(n => n || (nome.replace(/\.[a-z0-9]+$/i, '') || 'minha-animacao'));
    setExportando(true);
  };
  const exportar = () => {
    const base = nomeDoGif.trim().replace(/\.gif$/i, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'minha-animacao';
    const bytes = codificarGif(animacao);
    try {
      downloadBlob(new Blob([bytes], { type: 'image/gif' }), `${base}.gif`);
    } catch {
      aoAvisar('Este navegador não deixou baixar o arquivo. Tente outro navegador.');
      return;
    }
    aoExportar(`${base}.gif`, bytes);
    setExportando(false);
    aoAvisar(`${base}.gif salvo: ${animacao.quadros.length} quadros, ${Math.max(1, Math.round(bytes.length / 1024))} KB.`);
  };

  /* ── Menus e ferramentas ── */

  const comandos: Record<string, EntradaDaJanela[]> = {
    arquivo: [{ rotulo: 'Exportar GIF animado…', acao: abrirExportacao }],
    editar: [
      { rotulo: 'Desfazer', acao: desfazer }, { rotulo: 'Refazer', acao: refazer },
      { rotulo: 'Limpar o quadro', acao: limparQuadro },
    ],
    exibir: [{ rotulo: 'Casca de cebola', acao: () => setCebola(v => !v), marcado: cebola }],
    quadro: [
      { rotulo: 'Novo quadro em branco', acao: novoQuadro }, { rotulo: 'Duplicar quadro', acao: duplicarQuadro },
      { rotulo: 'Excluir quadro', acao: excluirQuadro },
      { rotulo: 'Mover o quadro para a esquerda', acao: () => moverQuadro(-1) },
      { rotulo: 'Mover o quadro para a direita', acao: () => moverQuadro(1) },
      { rotulo: 'Primeiro quadro', acao: () => irPara(0) }, { rotulo: 'Quadro anterior', acao: () => irPara(indice - 1) },
      { rotulo: 'Próximo quadro', acao: () => irPara(indice + 1) }, { rotulo: 'Último quadro', acao: () => irPara(quadros.length - 1) },
      { rotulo: 'Inverter a ordem dos quadros', acao: inverterOrdem },
    ],
    controlar: [
      { rotulo: 'Reproduzir', acao: alternarReproducao, marcado: tocando },
      { rotulo: 'Voltar ao início', acao: () => irPara(0) }, { rotulo: 'Ir para o fim', acao: () => irPara(quadros.length - 1) },
      { rotulo: 'Repetir a reprodução', acao: () => setRepetir(v => !v), marcado: repetir },
    ],
  };

  const ferramentas: Record<string, FerramentaDaJanela> = Object.fromEntries(ROTULO_DA_FERRAMENTA.map(([rotulo, f]) => [
    rotulo, { ativo: ferramenta === f, acao: () => setFerramenta(f) },
  ]));

  const tamanhoDaFerramenta = ferramenta === 'borracha' ? 'borracha' : ferramenta === 'linha' ? 'linha' : ferramenta === 'pincel' ? 'pincel' : null;

  return (
    <div className="an-janela" style={{ position: 'relative' }}>
      <div className="an-titulo">
        <Clapperboard className="w-4 h-4" aria-hidden="true" />
        <span className="an-titulo-app">Animador</span>
        <span className="an-titulo-arquivo">{nome}</span>
        <span className="an-titulo-acoes">
          <button type="button" className="an-bt" aria-label="Desfazer (Ctrl+Z)" title="Desfazer (Ctrl+Z)" onClick={desfazer} disabled={!passado.current.length}>
            <Undo2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button type="button" className="an-bt" aria-label="Refazer (Ctrl+Y)" title="Refazer (Ctrl+Y)" onClick={refazer} disabled={!futuro.current.length}>
            <Redo2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </span>
      </div>

      <BarraDeMenusDeCriacao programa="animacao" prefixo="an" aberto={menu} aoAbrir={setMenu} comandos={comandos} aoAvisar={aoAvisar} />

      <div className="an-opcoes" role="toolbar" aria-label="Opções da ferramenta">
        <span className="an-opcoes-nome">{NOME_DA_FERRAMENTA[ferramenta]}</span>
        <span className="an-opcoes-dica">{DICA_DA_FERRAMENTA[ferramenta]}</span>
      </div>

      <div className="an-corpo">
        <PaletaDeFerramentas programa="animacao" ferramentas={ferramentas} aoAvisar={aoAvisar}
          cores={<button type="button" className="cr-cor-frente" aria-label={`Cor: ${PALETA_DA_ANIMACAO[cor].nome}`}
            title={PALETA_DA_ANIMACAO[cor].nome} style={{ background: PALETA_DA_ANIMACAO[cor].hex }}
            onClick={() => aoAvisar('Escolha a cor nas amostras, no painel da direita.')} />} />

        <div className="an-centro">
          <AbaDoDocumento programa="animacao" nome={nome} aoAvisar={aoAvisar} detalhe={`Quadro ${indice + 1} (${LARGURA_DA_ANIMACAO} × ${ALTURA_DA_ANIMACAO})`} />
          <div className="an-mesa" aria-label="Mesa">
            <div ref={palco} className="an-palco" data-ferramenta={ferramenta} aria-label={`Palco, quadro ${indice + 1}`}
              onPointerDown={apertou} onPointerMove={moveu} onPointerUp={soltou} onPointerCancel={soltou}>
              <canvas ref={camadaAntes} aria-hidden="true" />
              <canvas ref={camadaDepois} aria-hidden="true" />
              <canvas ref={tela} role="img" aria-label={`Quadro ${indice + 1} de ${quadros.length}`} />
            </div>
          </div>
        </div>

        <aside className="an-direita" aria-label="Propriedades">
          <div className="an-painel">
            <span className="an-painel-titulo">Cor</span>
            <div className="an-amostras" role="group" aria-label="Amostras de cor">
              {PALETA_DA_ANIMACAO.map((c, k) => (
                <button key={c.hex} type="button" className="an-amostra" style={{ background: c.hex }} title={c.nome}
                  aria-label={c.nome} aria-pressed={cor === k}
                  onClick={() => { setCor(k); if (ferramenta === 'borracha' || ferramenta === 'conta-gotas') setFerramenta('pincel'); }} />
              ))}
            </div>
          </div>
          {tamanhoDaFerramenta && (
            <div className="an-painel">
              <label className="an-painel-titulo" htmlFor="an-tamanho">Tamanho: {tamanhos[tamanhoDaFerramenta]} px</label>
              <input id="an-tamanho" className="an-faixa" type="range" min={1} max={48} value={tamanhos[tamanhoDaFerramenta]}
                onChange={e => { const v = Number(e.target.value); setTamanhos(t => ({ ...t, [tamanhoDaFerramenta]: v })); }} />
            </div>
          )}
          <div className="an-painel">
            <span className="an-painel-titulo">Casca de cebola</span>
            <p className="an-ajuda">
              {cebola
                ? 'Ligada: o quadro de antes aparece em vermelho, e o de depois em verde, clarinhos por baixo.'
                : 'Desligada. Ligue para ver o quadro de antes enquanto desenha o próximo passo.'}
            </p>
          </div>
        </aside>
      </div>

      <div ref={pe} className="an-pe">
      <div className="an-linha-do-tempo" role="region" aria-label="Linha do tempo">
        <div className="an-transporte">
          <button type="button" className="an-bt" aria-label="Primeiro quadro" title="Primeiro quadro (Home)" onClick={() => irPara(0)}><SkipBack className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" className="an-bt" aria-label="Quadro anterior" title="Quadro anterior (,)" onClick={() => irPara(indice - 1)}><StepBack className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" className="an-bt" aria-label={tocando ? 'Parar' : 'Reproduzir'} title="Reproduzir (Enter)" aria-pressed={tocando} onClick={alternarReproducao}>
            {tocando ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
          </button>
          <button type="button" className="an-bt" aria-label="Próximo quadro" title="Próximo quadro (.)" onClick={() => irPara(indice + 1)}><StepForward className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" className="an-bt" aria-label="Último quadro" title="Último quadro (End)" onClick={() => irPara(quadros.length - 1)}><SkipForward className="w-4 h-4" aria-hidden="true" /></button>
          <span className="an-transporte-divisoria" aria-hidden="true" />
          <label className="inline-flex items-center gap-1">
            Velocidade
            <select aria-label="Velocidade" value={animacao.qps} onChange={e => mudarVelocidade(Number(e.target.value))}>
              {VELOCIDADES.map(v => <option key={v} value={v}>{v} quadros por segundo</option>)}
            </select>
          </label>
          <span className="an-transporte-divisoria" aria-hidden="true" />
          <button type="button" className="an-bt" aria-pressed={cebola} onClick={() => setCebola(v => !v)}>
            <Layers className="w-4 h-4" aria-hidden="true" /> Casca de cebola
          </button>
          <span className="an-contagem" aria-live="polite">Quadro {indice + 1} de {quadros.length} · {segundos(animacao)} s</span>
        </div>
        <div className="an-faixa-de-quadros" role="list" aria-label="Quadros">
          {quadros.map((q, k) => (
            <div key={q.id} role="listitem">
              <button type="button" className="an-miniatura" aria-label={`Quadro ${k + 1}`} aria-current={k === indice}
                onClick={() => { setTocando(false); setAtual(k); }}>
                <Miniatura quadro={q} />
                <span className="an-miniatura-numero">{k + 1}</span>
              </button>
            </div>
          ))}
        </div>
        <div className="an-acoes-do-quadro">
          <button type="button" className="an-bt" onClick={novoQuadro}><Plus className="w-4 h-4" aria-hidden="true" /> Novo</button>
          <button type="button" className="an-bt" onClick={duplicarQuadro}><Copy className="w-4 h-4" aria-hidden="true" /> Duplicar</button>
          <button type="button" className="an-bt" onClick={excluirQuadro}><Trash2 className="w-4 h-4" aria-hidden="true" /> Excluir</button>
          <button type="button" className="an-bt" aria-label="Mover o quadro para a esquerda" onClick={() => moverQuadro(-1)}><MoveLeft className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" className="an-bt" aria-label="Mover o quadro para a direita" onClick={() => moverQuadro(1)}><MoveRight className="w-4 h-4" aria-hidden="true" /></button>
        </div>
      </div>

      <div className="an-status">
        <span>{LARGURA_DA_ANIMACAO} × {ALTURA_DA_ANIMACAO} px</span>
        <span>{animacao.qps} quadros por segundo</span>
        <span>{quadros.length} {quadros.length === 1 ? 'quadro' : 'quadros'} · {segundos(animacao)} s</span>
      </div>
      </div>

      {exportando && (
        <div className="an-fundo-do-dialogo" onPointerDown={e => { if (e.target === e.currentTarget) setExportando(false); }}>
          <div className="an-dialogo" role="dialog" aria-modal="true" aria-label="Exportar GIF animado">
            <h3>Exportar GIF animado</h3>
            <p className="an-ajuda">
              {quadros.length} {quadros.length === 1 ? 'quadro' : 'quadros'} a {animacao.qps} por segundo, {segundos(animacao)} s, repetindo sem parar.
              O GIF abre em qualquer navegador e aplicativo de conversa.
            </p>
            <label>
              Nome do arquivo
              <input className="an-entrada" aria-label="Nome do arquivo" value={nomeDoGif} autoFocus
                onChange={e => setNomeDoGif(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') exportar(); }} />
            </label>
            <div className="an-dialogo-acoes">
              <button type="button" className="an-botao-claro" onClick={() => setExportando(false)}>Cancelar</button>
              <button type="button" className="an-botao" onClick={exportar}>Exportar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
