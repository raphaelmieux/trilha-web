import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Film, Image as IconeDeFoto, MoveLeft, MoveRight, Pause, Play, Plus, Redo2, Scissors, SkipBack, SkipForward,
  StepBack, StepForward, Trash2, Type as IconeDeTexto, Undo2, Upload, ZoomIn, ZoomOut,
} from 'lucide-react';
import {
  COR_DO_LETREIRO, DIMENSOES, DURACAO_DO_LETREIRO, MAIOR_TRANSICAO, NOME_DA_TRANSICAO, QPS_DO_VIDEO,
  TAMANHO_DO_LETREIRO, TRANSICAO_PADRAO, adicionarCena, adicionarLetreiro, adicionarMidia, aparar, cenaNoTempo,
  duracaoDaCena, duracaoTotal, excluirCena, excluirLetreiro, excluirMidia, formatarTempo, instante, lerSegundos,
  mesmoArquivo, midiaDaCena, moverCena, mudarCena, mudarLetreiro, novoId, posicoesDasCenas, transicaoEfetiva,
  dividir as dividirNoTempo,
  type Cena, type CorDoLetreiro, type Formato, type Letreiro, type Montagem, type PosicaoDoLetreiro,
  type TamanhoDoLetreiro, type Transicao,
} from './montagemDeVideo';
import {
  TocadorDaMontagem, desenharInstante, formatoDeGravacao, soltarFonte,
  type Fonte, type Gravar, type MidiaLida,
} from './midiaDoVideo';
import {
  AbaDoDocumento, BarraDeMenusDeCriacao, CSS_DA_SUITE_DE_CRIACAO, PaletaDeFerramentas,
  type EntradaDaJanela, type FerramentaDaJanela,
} from './suiteDeCriacao';
import { downloadBlob } from '../lib/imageTools';
import { CAMADA_DO_MENU } from './camadas';
import { useMontado } from '../hooks/useMontado';

/**
 * A janela do editor de vídeo da HM090.
 *
 * É o quinto programa da suíte de criação, com a barra de menus, a coluna de
 * ferramentas e a aba do documento dos outros quatro, e o arranjo que todo
 * editor de vídeo tem: a mídia do projeto à esquerda, o monitor no meio, as
 * propriedades à direita e a linha do tempo no pé, com a faixa dos letreiros
 * em cima da faixa das cenas.
 *
 * ── A janela não guarda a montagem ───────────────────────────────────────
 * Quem guarda é o laboratório, que a grava no rascunho e confere as tarefas.
 * A janela guarda o que é da mesa: os arquivos abertos, o indicador, a
 * seleção, a ferramenta na mão, o desfazer. Os arquivos não vão para o
 * rascunho, e por isso a mídia que voltou sem arquivo aparece off-line, até
 * ser aberta de novo — é a mesma palavra e o mesmo caminho dos programas de
 * edição, quando o disco com os vídeos não está ligado.
 *
 * ── O arrasto vale enquanto acontece, e desfaz de uma vez ────────────────
 * Aparar pela borda e mover pela linha do tempo mudam a montagem a cada
 * movimento, para o monitor mostrar o quadro em que a borda está. O desfazer
 * guarda só o antes do gesto inteiro: desfazer um arrasto passo a passo seria
 * apertar Ctrl+Z quarenta vezes.
 */

type Ferramenta = 'selecao' | 'lamina' | 'texto' | 'mao' | 'zoom';
type Selecao = { tipo: 'cena' | 'letreiro'; id: string } | null;

const NOME_DA_FERRAMENTA: Record<Ferramenta, string> = {
  selecao: 'Seleção', lamina: 'Lâmina', texto: 'Texto', mao: 'Mão', zoom: 'Zoom',
};
const DICA_DA_FERRAMENTA: Record<Ferramenta, string> = {
  selecao: 'Clique numa cena para selecioná-la. Arraste a cena para mudar a ordem, e as bordas dela para aparar.',
  lamina: 'Clique numa cena, na linha do tempo, para dividi-la ali. Ctrl+K divide no indicador.',
  texto: 'Clique na faixa de letreiros, em cima das cenas, para pôr um letreiro naquele ponto.',
  mao: 'Arraste a linha do tempo para os lados.',
  zoom: 'Clique na linha do tempo para ampliar; com Alt, para reduzir.',
};
const ROTULO_DA_FERRAMENTA: [string, Ferramenta][] = [
  ['Seleção (V)', 'selecao'], ['Lâmina (C)', 'lamina'], ['Texto (T)', 'texto'], ['Mão (H)', 'mao'], ['Zoom (Z)', 'zoom'],
];
const HISTORICO = 100;
const ZOOMS = [8, 12, 20, 30, 40, 60, 90, 140, 200];
const QUADRO = 1 / QPS_DO_VIDEO;

/* Comentário dentro deste template não leva crase: fecha a string. */
export const CSS_DO_EDITOR_DE_VIDEO = `
.vd-janela {
  flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative;
  background: #232429; color: #E4E4E7;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 12.5px;
  --cr-acento: #7950F2; --cr-fundo: #1A1B1F; --cr-borda: #36373D;
}
.vd-titulo { display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #1A1B1F; border-bottom: 1px solid #36373D; font-size: 12px; }
.vd-titulo-app { font-weight: 600; color: #FFFFFF; }
.vd-titulo-arquivo { color: #C4C5CA; }
.vd-titulo-acoes { margin-left: auto; display: flex; gap: 2px; }
.vd-menus { display: flex; gap: 2px; padding: 2px 6px; background: #1A1B1F; border-bottom: 1px solid #36373D; flex-wrap: wrap; }
.vd-menu-ancora { position: relative; }
.vd-menu-botao { padding: 4px 8px; border-radius: 4px; color: #E4E4E7; background: transparent; }
.vd-menu-botao:hover, .vd-menu-botao[aria-expanded="true"] { background: #3A3B42; }
.vd-menu { position: absolute; top: 100%; left: 0; z-index: ${CAMADA_DO_MENU}; min-width: 250px; max-height: min(72vh, 600px); overflow-y: auto; padding: 4px; background: #2D2E35; border: 1px solid #45464E; border-radius: 6px; box-shadow: 0 10px 24px rgba(0,0,0,0.45); }
.vd-menu-item { display: flex; justify-content: space-between; gap: 16px; width: 100%; padding: 6px 10px; border-radius: 4px; text-align: left; color: #E4E4E7; background: transparent; }
.vd-menu-item:hover { background: #7950F2; color: #FFFFFF; }
.vd-menu-item[aria-checked="true"]::before { content: '✓'; margin-right: 6px; }
.vd-menu-atalho { color: #A1A1AA; }
.vd-menu-item:hover .vd-menu-atalho { color: #FFFFFF; }
.vd-menu-divisoria { height: 1px; margin: 4px 2px; background: #45464E; }
.vd-menu-rotulo { padding: 6px 10px 2px; font-size: 10.5px; color: #A1A1AA; text-transform: uppercase; letter-spacing: .05em; }
.vd-opcoes { display: flex; align-items: center; gap: 12px; min-height: 32px; padding: 3px 10px; background: #2A2B31; border-bottom: 1px solid #36373D; font-size: 12px; overflow: hidden; }
.vd-opcoes-nome { font-weight: 600; color: #FFFFFF; flex: none; }
.vd-opcoes-dica { color: #A1A1AA; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vd-corpo { flex: 1; min-height: 0; display: flex; }
.vd-midias { width: 230px; flex: none; display: flex; flex-direction: column; background: #1F2025; border-right: 1px solid #36373D; min-height: 0; }
.vd-painel-cabeca { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 8px 10px; border-bottom: 1px solid #36373D; }
.vd-painel-titulo { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #A1A1AA; }
.vd-lista { flex: 1; min-height: 0; overflow-y: auto; padding: 6px; display: flex; flex-direction: column; gap: 6px; }
.vd-vazio { color: #A1A1AA; line-height: 1.45; padding: 6px 4px; }
.vd-midia { display: grid; grid-template-columns: 56px 1fr auto; gap: 8px; align-items: center; padding: 5px; border-radius: 6px; background: #26272D; border: 1px solid transparent; }
.vd-midia[data-offline="sim"] { border-color: #C92A2A; }
.vd-midia-miniatura { width: 56px; height: 36px; border-radius: 3px; background: #0E0E11 center / cover no-repeat; display: flex; align-items: center; justify-content: center; color: #71717A; }
.vd-midia-nome { color: #F4F4F5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.vd-midia-detalhe { color: #A1A1AA; font-size: 11px; }
.vd-midia-detalhe strong { color: #FF8787; font-weight: 600; }
.vd-midia-acoes { display: flex; gap: 2px; }
.vd-centro { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.vd-mesa { flex: 1; min-height: 0; display: flex; align-items: center; justify-content: center; padding: 12px; background: #141417; }
.vd-monitor { position: relative; flex: none; max-width: 100%; max-height: 100%; background: #000000; box-shadow: 0 2px 12px rgba(0,0,0,0.5); line-height: 0; }
.vd-monitor[data-formato="horizontal"] { aspect-ratio: 16 / 9; width: min(100%, 860px); }
.vd-monitor[data-formato="vertical"] { aspect-ratio: 9 / 16; height: min(100%, 520px); }
.vd-monitor canvas { width: 100%; height: 100%; display: block; }
.vd-seguranca { position: absolute; inset: 5%; border: 1px dashed rgba(255,255,255,0.45); pointer-events: none; }
.vd-seguranca::after { content: ''; position: absolute; inset: 5.5%; border: 1px dashed rgba(255,255,255,0.3); }
.vd-monitor-vazio { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 16px; text-align: center; color: #A1A1AA; line-height: 1.45; }
.vd-transporte { display: flex; align-items: center; justify-content: center; gap: 4px; padding: 4px 8px; background: #1A1B1F; border-top: 1px solid #36373D; flex-wrap: wrap; }
.vd-tempo { font-variant-numeric: tabular-nums; color: #E4E4E7; padding: 0 8px; }
.vd-tempo span { color: #A1A1AA; }
.vd-bt { display: inline-flex; align-items: center; justify-content: center; gap: 4px; min-width: 30px; height: 30px; padding: 0 6px; border-radius: 5px; color: #D4D4D8; background: transparent; }
.vd-bt:hover { background: #3A3B42; }
.vd-bt[aria-pressed="true"] { background: #7950F2; color: #FFFFFF; }
.vd-bt:disabled { opacity: 0.4; cursor: not-allowed; }
.vd-direita { width: 250px; flex: none; overflow-y: auto; background: #1F2025; border-left: 1px solid #36373D; }
.vd-painel { padding: 10px 12px; border-bottom: 1px solid #36373D; display: flex; flex-direction: column; gap: 8px; }
.vd-painel label { display: flex; flex-direction: column; gap: 3px; color: #C4C5CA; }
.vd-painel label.vd-marca { flex-direction: row; align-items: center; gap: 6px; }
.vd-entrada { width: 100%; padding: 4px 7px; border-radius: 4px; border: 1px solid #45464E; background: #141417; color: #F4F4F5; font: inherit; font-variant-numeric: tabular-nums; }
.vd-entrada:focus { outline: 2px solid #7950F2; outline-offset: 0; }
textarea.vd-entrada { resize: vertical; min-height: 54px; font-variant-numeric: normal; }
.vd-faixa-de-valor { width: 100%; accent-color: #7950F2; }
.vd-dupla { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.vd-ajuda { color: #A1A1AA; line-height: 1.4; }
.vd-acoes { display: flex; flex-wrap: wrap; gap: 4px; }
.vd-pe { flex: none; }
.vd-linha { background: #1A1B1F; border-top: 1px solid #36373D; }
.vd-linha-cabeca { display: flex; align-items: center; gap: 4px; padding: 3px 8px; border-bottom: 1px solid #2C2D33; flex-wrap: wrap; }
.vd-linha-cabeca .vd-painel-titulo { margin-right: 6px; }
.vd-linha-corpo { display: flex; }
.vd-rotulos { flex: none; width: 34px; display: flex; flex-direction: column; border-right: 1px solid #2C2D33; color: #A1A1AA; font-size: 11px; font-weight: 600; }
.vd-rotulos span { display: flex; align-items: center; justify-content: center; }
.vd-rolagem { flex: 1; min-width: 0; overflow-x: auto; overflow-y: hidden; }
.vd-conteudo { position: relative; touch-action: pan-y; user-select: none; }
.vd-conteudo[data-ferramenta="lamina"] .vd-cena { cursor: crosshair; }
.vd-conteudo[data-ferramenta="texto"] .vd-faixa-t { cursor: text; }
.vd-conteudo[data-ferramenta="mao"] { cursor: grab; }
.vd-conteudo[data-ferramenta="zoom"] { cursor: zoom-in; }
.vd-regua { position: relative; height: 22px; border-bottom: 1px solid #2C2D33; color: #A1A1AA; font-size: 10.5px; font-variant-numeric: tabular-nums; cursor: pointer; }
.vd-marca-regua { position: absolute; bottom: 0; width: 1px; background: #4A4B52; }
.vd-marca-regua span { position: absolute; left: 3px; bottom: 6px; white-space: nowrap; }
.vd-faixa { position: relative; border-bottom: 1px solid #2C2D33; }
.vd-faixa-t { height: 32px; background: #1E1F24; }
.vd-faixa-v { height: 58px; background: #1C1D22; }
.vd-faixa-vazia { position: absolute; inset: 0; display: flex; align-items: center; padding: 0 10px; color: #71717A; white-space: nowrap; pointer-events: none; }
.vd-cena { position: absolute; top: 4px; bottom: 4px; border-radius: 4px; background: #3B5BDB; color: #FFFFFF; overflow: hidden; display: flex; align-items: stretch; border: 2px solid transparent; cursor: grab; }
.vd-cena[data-tipo="foto"] { background: #2F9E44; }
.vd-cena[data-offline="sim"] { background: repeating-linear-gradient(45deg, #862E2E, #862E2E 6px, #6B2424 6px, #6B2424 12px); }
.vd-cena[aria-selected="true"] { border-color: #FFD43B; }
.vd-cena[data-arrastando="sim"] { opacity: 0.75; z-index: 3; cursor: grabbing; }
.vd-cena-miniatura { flex: none; width: 48px; background: #0E0E11 center / cover no-repeat; }
.vd-cena-texto { padding: 3px 6px; min-width: 0; display: flex; flex-direction: column; justify-content: center; line-height: 1.2; }
.vd-cena-nome { font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.vd-cena-tempo { font-size: 10.5px; opacity: 0.85; font-variant-numeric: tabular-nums; white-space: nowrap; }
.vd-alca { position: absolute; top: 0; bottom: 0; width: 9px; cursor: ew-resize; z-index: 2; touch-action: none; }
.vd-alca::after { content: ''; position: absolute; top: 25%; bottom: 25%; left: 3px; width: 3px; border-radius: 2px; background: rgba(255,255,255,0.55); }
.vd-alca-entrada { left: 0; }
.vd-alca-saida { right: 0; }
.vd-transicao { position: absolute; top: 14px; height: 30px; min-width: 14px; border-radius: 4px; background: rgba(255,255,255,0.88); color: #1A1B1F; font-size: 10px; font-weight: 700; display: flex; align-items: center; justify-content: center; z-index: 2; pointer-events: none; }
.vd-letreiro { position: absolute; top: 4px; bottom: 4px; border-radius: 4px; background: #AE3EC9; color: #FFFFFF; display: flex; align-items: center; padding: 0 8px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; border: 2px solid transparent; cursor: grab; font-weight: 600; }
.vd-letreiro[aria-selected="true"] { border-color: #FFD43B; }
.vd-insercao { position: absolute; top: 22px; bottom: 0; width: 3px; margin-left: -1px; background: #FFD43B; z-index: 4; pointer-events: none; }
.vd-indicador { position: absolute; top: 0; bottom: 0; width: 1px; background: #FF6B6B; z-index: 5; pointer-events: none; }
.vd-indicador::before { content: ''; position: absolute; top: 0; left: -5px; border: 5px solid transparent; border-top: 8px solid #FF6B6B; }
.vd-status { display: flex; gap: 14px; padding: 4px 10px; background: #1A1B1F; border-top: 1px solid #36373D; color: #A1A1AA; font-size: 11.5px; font-variant-numeric: tabular-nums; flex-wrap: wrap; }
.vd-status strong { color: #FF8787; font-weight: 600; }
.vd-fundo-do-dialogo { position: absolute; inset: 0; z-index: ${CAMADA_DO_MENU}; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; padding: 12px; }
.vd-dialogo { width: min(520px, 100%); max-height: 100%; overflow: auto; background: #2A2B31; border: 1px solid #45464E; border-radius: 8px; padding: 16px; display: flex; flex-direction: column; gap: 10px; color: #E4E4E7; }
.vd-dialogo h3 { margin: 0; font-size: 14px; color: #FFFFFF; }
.vd-dialogo label { display: flex; flex-direction: column; gap: 4px; }
.vd-dialogo canvas { width: 100%; height: auto; background: #000000; border-radius: 4px; }
.vd-progresso { height: 8px; border-radius: 4px; background: #141417; overflow: hidden; }
.vd-progresso span { display: block; height: 100%; background: #7950F2; }
.vd-dialogo-acoes { display: flex; justify-content: flex-end; gap: 8px; }
.vd-botao { padding: 6px 12px; border-radius: 5px; background: #7950F2; color: #FFFFFF; font-weight: 600; }
.vd-botao:hover { background: #6741D9; }
.vd-botao:disabled { opacity: 0.5; cursor: not-allowed; }
.vd-botao-claro { padding: 6px 12px; border-radius: 5px; background: #3A3B42; color: #E4E4E7; }
.vd-botao-claro:hover { background: #45464E; }
.vd-alerta { color: #FFA8A8; line-height: 1.4; }
/* No celular a coluna de ferramentas vira faixa de cima, o monitor vem
   primeiro, a mídia e as propriedades descem, e a linha do tempo fica no pé. */
@media (max-width: 760px) {
  .vd-corpo { flex-direction: column; overflow-y: auto; }
  .vd-corpo > .cr-paleta { order: -3; width: auto; flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; border-right: none; border-bottom: 1px solid #36373D; }
  .vd-corpo .cr-paleta-divisoria { flex-basis: auto; width: 1px; height: auto; margin: 2px 3px; }
  .vd-corpo .cr-ferramenta { flex: none; }
  .vd-corpo .cr-cores { display: none; }
  .vd-centro { flex: none; order: -2; }
  .vd-mesa { flex: none; padding: 8px; }
  .vd-monitor[data-formato="vertical"] { height: 360px; }
  .vd-midias { width: auto; border-right: none; border-top: 1px solid #36373D; }
  .vd-lista { max-height: 220px; }
  .vd-direita { flex: none; width: auto; border-left: none; border-top: 1px solid #36373D; overflow: visible; }
  .vd-opcoes-dica { display: none; }
  .vd-status { display: none; }
}
${CSS_DA_SUITE_DE_CRIACAO}
`;

const editavel = (alvo: EventTarget | null) => {
  const el = alvo as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
};

const nomeDeArquivo = (s: string, padrao: string) => s.trim().replace(/\.(mp4|webm)$/i, '').normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9-_]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || padrao;

/** O passo das marcas da régua: o menor que deixa sessenta pixels entre os números. */
function passoDaRegua(pps: number) {
  return [0.5, 1, 2, 5, 10, 15, 30, 60, 120].find(p => p * pps >= 60) ?? 300;
}

/**
 * Um campo de tempo, escrito como os programas escrevem. O texto é de quem
 * digita até ele sair do campo ou apertar Enter: corrigir a cada tecla
 * transformaria o "1" de "1,5" em um segundo antes de o resto chegar.
 */
function CampoDeTempo({ rotulo, valor, aoMudar, aoAvisar }: {
  rotulo: string; valor: number; aoMudar: (s: number) => void; aoAvisar: (t: string) => void;
}) {
  const [texto, setTexto] = useState(formatarTempo(valor));
  useEffect(() => { setTexto(formatarTempo(valor)); }, [valor]);
  const confirmar = () => {
    const s = lerSegundos(texto);
    if (s === null) { aoAvisar(`${rotulo}: escreva o tempo como 0:04,5 ou 4,5.`); setTexto(formatarTempo(valor)); return; }
    if (Math.abs(s - valor) > 0.0005) aoMudar(s); else setTexto(formatarTempo(valor));
  };
  return (
    <label>
      {rotulo}
      <input className="vd-entrada" aria-label={rotulo} value={texto} inputMode="decimal"
        onChange={e => setTexto(e.target.value)} onBlur={confirmar}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); confirmar(); } }} />
    </label>
  );
}

type Gesto =
  | { tipo: 'aparar'; id: string; lado: 'entrada' | 'saida'; x0: number; cena: Cena; base: Montagem; mudou: boolean }
  | { tipo: 'mover'; id: string; x0: number; ativo: boolean }
  | { tipo: 'letreiro'; id: string; modo: 'mover' | 'inicio' | 'fim'; x0: number; letreiro: Letreiro; base: Montagem; mudou: boolean }
  | { tipo: 'indicador' }
  | { tipo: 'mao'; x0: number; rolagem0: number };

/* ── A janela ─────────────────────────────────────────────────────────── */

export function EditorDeVideo({ montagem, nome, ativo = true, mudar, lerMidia, gravar, aoExportar, aoAvisar, aoMedirOPe }: {
  montagem: Montagem;
  /** O nome do projeto, na aba e na barra de título. */
  nome: string;
  /** Escondida atrás do caderno, a janela não ouve o teclado. */
  ativo?: boolean;
  mudar: (m: Montagem) => void;
  lerMidia: (arquivo: File) => Promise<MidiaLida>;
  gravar: Gravar;
  aoExportar: (nomeDoArquivo: string) => void;
  aoAvisar: (texto: string) => void;
  /** A altura da linha do tempo e da barra de status, que a moldura não cobre. */
  aoMedirOPe?: (altura: number) => void;
}) {
  const [ferramenta, setFerramenta] = useState<Ferramenta>('selecao');
  const [fontes, setFontes] = useState<Map<string, Fonte>>(() => new Map());
  const [tempo, setTempo] = useState(0);
  const [tocando, setTocando] = useState(false);
  const [selecao, setSelecao] = useState<Selecao>(null);
  const [pps, setPps] = useState(40);
  const [menu, setMenu] = useState<string | null>(null);
  const [seguranca, setSeguranca] = useState(false);
  const [miniaturas, setMiniaturas] = useState(true);
  const [arrasto, setArrasto] = useState<{ id: string; dx: number; alvo: number } | null>(null);
  const [exportacao, setExportacao] = useState<{ nome: string; progresso: number | null } | null>(null);
  const [, setRevisao] = useState(0);
  const montado = useMontado();

  const seletor = useRef<HTMLInputElement>(null);
  const monitor = useRef<HTMLCanvasElement>(null);
  const previa = useRef<HTMLCanvasElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  const rolagem = useRef<HTMLDivElement>(null);
  const pe = useRef<HTMLDivElement>(null);
  const passado = useRef<Montagem[]>([]);
  const futuro = useRef<Montagem[]>([]);
  const gesto = useRef<Gesto | null>(null);
  const cancelar = useRef<AbortController | null>(null);
  const historicoDoCampo = useRef(false);

  const total = duracaoTotal(montagem);
  const posicoes = useMemo(() => posicoesDasCenas(montagem), [montagem]);

  /* O mais recente de tudo o que os relógios, o teclado e o tocador leem. */
  const vivo = useRef({ montagem, mudar, tempo, fontes, tocando });
  vivo.current = { montagem, mudar, tempo, fontes, tocando };

  const desenhar = useCallback(() => {
    const el = monitor.current;
    const ctx = el?.getContext?.('2d');
    if (!el || !ctx) return;
    const { montagem: m, tempo: t } = vivo.current;
    const { largura, altura } = DIMENSOES[m.formato];
    const inst = instante(m, t);
    /* Mudar a largura apaga o canvas, então o formato novo desenha mesmo sem o vídeo pronto. */
    const mudouOFormato = el.width !== largura || el.height !== altura;
    if (el.width !== largura) el.width = largura;
    if (el.height !== altura) el.height = altura;
    if (!mudouOFormato && !tocador.current.pronto(inst)) return;
    desenharInstante(ctx, m, inst, tocador.current.imagem);
  }, []);
  const pedirDesenho = useCallback(() => { requestAnimationFrame(() => desenhar()); }, [desenhar]);
  const tocador = useRef<TocadorDaMontagem>(null as unknown as TocadorDaMontagem);
  if (!tocador.current) tocador.current = new TocadorDaMontagem(id => vivo.current.fontes.get(id), () => pedirDesenho());

  /* Os arquivos abertos vivem só nesta aba: ao sair, solta-se cada um. */
  useEffect(() => () => {
    tocador.current.destruir();
    for (const f of vivo.current.fontes.values()) soltarFonte(f);
    cancelar.current?.abort();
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

  /* ── O desfazer ── */

  const aplicar = useCallback((nova: Montagem) => {
    passado.current = [...passado.current.slice(-(HISTORICO - 1)), vivo.current.montagem];
    futuro.current = [];
    vivo.current.mudar(nova);
  }, []);
  /** Durante um gesto: o antes entra no desfazer uma vez só, no primeiro movimento. */
  const aplicarNoGesto = (nova: Montagem, base: Montagem, jaMudou: boolean) => {
    if (!jaMudou) { passado.current = [...passado.current.slice(-(HISTORICO - 1)), base]; futuro.current = []; }
    vivo.current.mudar(nova);
  };
  const desfazer = useCallback(() => {
    const anterior = passado.current.pop();
    if (!anterior) { aoAvisar('Não há nada para desfazer.'); return; }
    futuro.current.push(vivo.current.montagem);
    vivo.current.mudar(anterior);
    setRevisao(r => r + 1);
  }, [aoAvisar]);
  const refazer = useCallback(() => {
    const proxima = futuro.current.pop();
    if (!proxima) { aoAvisar('Não há nada para refazer.'); return; }
    passado.current.push(vivo.current.montagem);
    vivo.current.mudar(proxima);
    setRevisao(r => r + 1);
  }, [aoAvisar]);

  /* A seleção que sumiu (desfeita, excluída) deixa de estar selecionada. */
  const selecionada = selecao?.tipo === 'cena' ? montagem.cenas.find(c => c.id === selecao.id) ?? null : null;
  const letreiro = selecao?.tipo === 'letreiro' ? montagem.letreiros.find(l => l.id === selecao.id) ?? null : null;
  const indiceSelecionado = selecionada ? montagem.cenas.indexOf(selecionada) : -1;

  /* ── O monitor ── */

  const irPara = useCallback((t: number) => {
    setTocando(false);
    setTempo(Math.max(0, Math.min(duracaoTotal(vivo.current.montagem), t)));
  }, []);

  useEffect(() => {
    if (tempo > total) setTempo(total);
  }, [tempo, total]);

  useEffect(() => {
    if (tocando) return;
    tocador.current.sincronizar(montagem, instante(montagem, tempo), tempo, false);
    desenhar();
  }, [montagem, tempo, fontes, tocando, desenhar]);

  const alternarReproducao = useCallback(() => {
    const { tocando: t, tempo: agora, montagem: m } = vivo.current;
    if (t) { setTocando(false); return; }
    const fim = duracaoTotal(m);
    if (!fim) { aoAvisar('A linha do tempo está vazia: ponha uma cena nela primeiro.'); return; }
    if (agora >= fim - QUADRO) setTempo(0);
    setTocando(true);
  }, [aoAvisar]);

  useEffect(() => {
    if (!tocando) return;
    let id = 0;
    const comeco = performance.now();
    const t0 = vivo.current.tempo;
    const passo = () => {
      const m = vivo.current.montagem;
      const fim = duracaoTotal(m);
      const t = Math.min(fim, t0 + (performance.now() - comeco) / 1000);
      const inst = instante(m, t);
      tocador.current.sincronizar(m, inst, t, true);
      vivo.current.tempo = t;
      desenhar();
      setTempo(t);
      if (t >= fim) { setTocando(false); return; }
      id = requestAnimationFrame(passo);
    };
    id = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(id); tocador.current.parar(); };
  }, [tocando, desenhar]);

  /* ── A mídia ── */

  const abrirSeletor = () => seletor.current?.click();

  const importar = async (arquivos: File[]) => {
    if (!arquivos.length) return;
    let m = vivo.current.montagem;
    const novas = new Map<string, Fonte>();
    const recados: string[] = [];
    for (const arquivo of arquivos) {
      let lida: MidiaLida;
      try {
        lida = await lerMidia(arquivo);
      } catch (e) {
        recados.push(e instanceof Error ? e.message : `Não deu para abrir ${arquivo.name}.`);
        continue;
      }
      if (!montado.current) { soltarFonte(lida.fonte); return; }
      const ja = m.midias.find(x => mesmoArquivo(x, lida.midia));
      if (ja) {
        if (vivo.current.fontes.has(ja.id) || novas.has(ja.id)) {
          soltarFonte(lida.fonte);
          recados.push(`${arquivo.name} já está no projeto.`);
        } else {
          novas.set(ja.id, lida.fonte);
          recados.push(`${arquivo.name} voltou ao seu lugar.`);
        }
        continue;
      }
      const r = adicionarMidia(m, { ...lida.midia, id: novoId('m') });
      m = r.montagem;
      novas.set(r.id, lida.fonte);
    }
    if (!montado.current) { for (const f of novas.values()) soltarFonte(f); return; }
    if (novas.size) setFontes(antes => new Map([...antes, ...novas]));
    if (m !== vivo.current.montagem) aplicar(m);
    const quantas = novas.size;
    aoAvisar(recados.length ? recados.join(' ')
      : `${quantas} ${quantas === 1 ? 'arquivo aberto' : 'arquivos abertos'}. Clique no + para pôr na linha do tempo.`);
  };

  const porNaLinha = (midiaId: string) => {
    const depois = indiceSelecionado >= 0 ? indiceSelecionado : montagem.cenas.length - 1;
    const r = adicionarCena(montagem, midiaId, depois);
    if (!r) return;
    aplicar(r.montagem);
    setSelecao({ tipo: 'cena', id: r.id });
  };

  const tirarDoProjeto = (midiaId: string) => {
    const usadas = montagem.cenas.filter(c => c.midia === midiaId).length;
    aplicar(excluirMidia(montagem, midiaId));
    const f = fontes.get(midiaId);
    if (f) setFontes(antes => { const n = new Map(antes); n.delete(midiaId); return n; });
    if (f) soltarFonte(f);
    aoAvisar(usadas ? `Mídia tirada do projeto, com ${usadas} ${usadas === 1 ? 'cena' : 'cenas'} dela. Ctrl+Z devolve.` : 'Mídia tirada do projeto.');
  };

  const offline = montagem.midias.filter(x => !fontes.has(x.id));
  const offlineEmUso = offline.filter(x => montagem.cenas.some(c => c.midia === x.id));

  /* ── As cenas ── */

  const dividirNoIndicador = (t = tempo) => {
    const r = dividirNoTempo(montagem, t);
    if (!r) { aoAvisar(cenaNoTempo(montagem, t) < 0 ? 'Não há cena debaixo do indicador para dividir.' : 'O indicador está na borda da cena: leve-o um pouco para dentro.'); return; }
    aplicar(r.montagem);
    setSelecao({ tipo: 'cena', id: r.id });
  };

  const excluirSelecao = () => {
    if (selecionada) { aplicar(excluirCena(montagem, selecionada.id)); setSelecao(null); return; }
    if (letreiro) { aplicar(excluirLetreiro(montagem, letreiro.id)); setSelecao(null); return; }
    aoAvisar('Selecione uma cena ou um letreiro para excluir.');
  };

  const duplicarSelecao = () => {
    if (selecionada) {
      const copia: Cena = { ...selecionada, id: novoId('c'), transicao: 'corte' };
      const k = indiceSelecionado + 1;
      aplicar({ ...montagem, cenas: [...montagem.cenas.slice(0, k), copia, ...montagem.cenas.slice(k)] });
      setSelecao({ tipo: 'cena', id: copia.id });
      return;
    }
    if (letreiro) {
      const copia: Letreiro = { ...letreiro, id: novoId('l'), inicio: letreiro.inicio + letreiro.duracao };
      aplicar({ ...montagem, letreiros: [...montagem.letreiros, copia] });
      setSelecao({ tipo: 'letreiro', id: copia.id });
      return;
    }
    aoAvisar('Selecione uma cena ou um letreiro para duplicar.');
  };

  const moverSelecionada = (passo: -1 | 1) => {
    if (!selecionada) { aoAvisar('Selecione uma cena para mudar de lugar.'); return; }
    const destino = indiceSelecionado + passo;
    if (destino < 0 || destino >= montagem.cenas.length) { aoAvisar(passo < 0 ? 'Esta já é a primeira cena.' : 'Esta já é a última cena.'); return; }
    aplicar(moverCena(montagem, selecionada.id, destino));
  };

  /** A cena da transição: a selecionada, ou a que está debaixo do indicador. */
  const cenaDaTransicao = () => {
    const k = indiceSelecionado >= 0 ? indiceSelecionado : cenaNoTempo(montagem, tempo);
    return k;
  };
  const transicaoPadrao = () => {
    const k = cenaDaTransicao();
    if (k <= 0) { aoAvisar(k === 0 ? 'A primeira cena não tem cena antes dela: a transição vai na segunda, ou em qualquer outra.' : 'Selecione a cena que deve entrar com a transição.'); return; }
    aplicar(mudarCena(montagem, montagem.cenas[k].id, { transicao: 'dissolver', duracaoDaTransicao: TRANSICAO_PADRAO }));
    aoAvisar(`Dissolver de ${TRANSICAO_PADRAO} segundo entre a cena ${k} e a ${k + 1}.`);
  };
  const removerTransicao = () => {
    const k = cenaDaTransicao();
    if (k <= 0 || montagem.cenas[k].transicao === 'corte') { aoAvisar('Esta cena já entra com corte seco.'); return; }
    aplicar(mudarCena(montagem, montagem.cenas[k].id, { transicao: 'corte' }));
  };

  /* ── Os letreiros ── */

  const novoLetreiro = (inicio: number) => {
    const r = adicionarLetreiro(montagem, inicio);
    aplicar(r.montagem);
    setSelecao({ tipo: 'letreiro', id: r.id });
    aoAvisar('Letreiro novo: escreva o texto no painel Letreiro, à direita.');
  };
  const letreiroNoFim = () => {
    if (!total) { aoAvisar('Ponha as cenas primeiro: o fim do vídeo é onde a última cena acaba.'); return; }
    const inicio = Math.max(0, total - DURACAO_DO_LETREIRO);
    const r = adicionarLetreiro(montagem, inicio);
    aplicar(mudarLetreiro(r.montagem, r.id, { duracao: total - inicio, posicao: 'meio', tamanho: 'm' }));
    setSelecao({ tipo: 'letreiro', id: r.id });
    aoAvisar('Letreiro novo no fim do vídeo: escreva os créditos no painel Letreiro.');
  };
  /** Escrever no campo muda a montagem a cada tecla; o desfazer guarda o antes uma vez por visita ao campo. */
  const mudarNoCampo = (nova: Montagem) => {
    if (!historicoDoCampo.current) { aplicar(nova); historicoDoCampo.current = true; } else vivo.current.mudar(nova);
  };

  /* ── A linha do tempo ── */

  const tempoDoPonteiro = (clientX: number) => {
    const r = conteudo.current?.getBoundingClientRect();
    return Math.max(0, (clientX - (r?.left ?? 0)) / pps);
  };

  const ampliar = (passo: 1 | -1, ancora?: number) => {
    const k = ZOOMS.indexOf(pps);
    const proximo = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (k < 0 ? 4 : k) + passo))];
    if (proximo === pps) { aoAvisar(passo > 0 ? 'A linha do tempo já está no maior zoom.' : 'A linha do tempo já está no menor zoom.'); return; }
    setPps(proximo);
    const el = rolagem.current;
    if (el && ancora !== undefined) requestAnimationFrame(() => { el.scrollLeft = Math.max(0, ancora * proximo - el.clientWidth / 2); });
  };
  const ajustarLinha = () => {
    const largura = rolagem.current?.clientWidth || 800;
    const ideal = (largura - 40) / Math.max(total, 5);
    setPps([...ZOOMS].reverse().find(z => z <= ideal) ?? ZOOMS[0]);
    if (rolagem.current) rolagem.current.scrollLeft = 0;
  };

  /** O pedaço da faixa que cada cena ocupa na tela: entre os meios das transições dela. */
  const faixaDaCena = (k: number) => {
    const p = posicoes[k];
    const c = montagem.cenas[k];
    const dEntra = c.transicao === 'dissolver' ? transicaoEfetiva(montagem, k) : 0;
    const prox = montagem.cenas[k + 1];
    const dSai = prox && prox.transicao === 'dissolver' ? transicaoEfetiva(montagem, k + 1) : 0;
    return { de: p.inicio + dEntra / 2, ate: p.fim - dSai / 2 };
  };

  const alvoDoArrasto = (id: string, t: number) =>
    montagem.cenas.filter(c => c.id !== id).filter((_, j, outras) => {
      const k = montagem.cenas.indexOf(outras[j]);
      const f = faixaDaCena(k);
      return (f.de + f.ate) / 2 < t;
    }).length;

  const apertouNaLinha = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const alvo = e.target as HTMLElement;
    const t = tempoDoPonteiro(e.clientX);
    const capturar = () => (e.currentTarget as Element).setPointerCapture?.(e.pointerId);

    if (ferramenta === 'mao') {
      gesto.current = { tipo: 'mao', x0: e.clientX, rolagem0: rolagem.current?.scrollLeft ?? 0 };
      capturar();
      return;
    }
    if (ferramenta === 'zoom') { ampliar(e.altKey ? -1 : 1, t); return; }

    const elCena = alvo.closest<HTMLElement>('[data-cena]');
    const elLetreiro = alvo.closest<HTMLElement>('[data-letreiro]');
    const lado = alvo.closest<HTMLElement>('[data-alca]')?.dataset.alca;

    if (elCena) {
      const id = elCena.dataset.cena!;
      const c = montagem.cenas.find(x => x.id === id);
      if (!c) return;
      if (ferramenta === 'lamina') { dividirNoIndicador(t); setTempo(Math.min(total, t)); return; }
      if (ferramenta === 'texto') { novoLetreiro(t); return; }
      setSelecao({ tipo: 'cena', id });
      setTocando(false);
      gesto.current = lado === 'entrada' || lado === 'saida'
        ? { tipo: 'aparar', id, lado, x0: e.clientX, cena: c, base: montagem, mudou: false }
        : { tipo: 'mover', id, x0: e.clientX, ativo: false };
      capturar();
      return;
    }
    if (elLetreiro) {
      const id = elLetreiro.dataset.letreiro!;
      const l = montagem.letreiros.find(x => x.id === id);
      if (!l) return;
      setSelecao({ tipo: 'letreiro', id });
      setTocando(false);
      gesto.current = {
        tipo: 'letreiro', id, modo: lado === 'entrada' ? 'inicio' : lado === 'saida' ? 'fim' : 'mover',
        x0: e.clientX, letreiro: l, base: montagem, mudou: false,
      };
      capturar();
      return;
    }
    if (ferramenta === 'texto' && alvo.closest('.vd-faixa-t')) { novoLetreiro(t); return; }
    if (!alvo.closest('.vd-regua')) setSelecao(null);
    irPara(t);
    gesto.current = { tipo: 'indicador' };
    capturar();
  };

  const moveuNaLinha = (e: React.PointerEvent) => {
    const g = gesto.current;
    if (!g) return;
    const dt = (e.clientX - ('x0' in g ? g.x0 : 0)) / pps;
    if (g.tipo === 'indicador') { irPara(tempoDoPonteiro(e.clientX)); return; }
    if (g.tipo === 'mao') { if (rolagem.current) rolagem.current.scrollLeft = g.rolagem0 - (e.clientX - g.x0); return; }
    if (g.tipo === 'aparar') {
      const midia = midiaDaCena(g.base, g.cena);
      const foto = !midia || midia.tipo === 'foto';
      const mudanca = g.lado === 'saida' ? { saida: g.cena.saida + dt }
        : foto ? { saida: g.cena.saida - dt } : { entrada: g.cena.entrada + dt };
      const nova = aparar(g.base, g.id, mudanca);
      aplicarNoGesto(nova, g.base, g.mudou);
      g.mudou = true;
      /* O monitor mostra o quadro em que a borda está, como no programa de verdade. */
      const k = nova.cenas.findIndex(c => c.id === g.id);
      const p = posicoesDasCenas(nova)[k];
      if (p) setTempo(g.lado === 'saida' ? Math.max(p.inicio, p.fim - QUADRO) : p.inicio);
      return;
    }
    if (g.tipo === 'mover') {
      if (!g.ativo && Math.abs(e.clientX - g.x0) < 6) return;
      g.ativo = true;
      setArrasto({ id: g.id, dx: e.clientX - g.x0, alvo: alvoDoArrasto(g.id, tempoDoPonteiro(e.clientX)) });
      return;
    }
    if (g.tipo === 'letreiro') {
      const l = g.letreiro;
      const parcial = g.modo === 'mover' ? { inicio: Math.max(0, l.inicio + dt) }
        : g.modo === 'fim' ? { duracao: l.duracao + dt }
        : { inicio: Math.max(0, Math.min(l.inicio + l.duracao - 0.5, l.inicio + dt)), duracao: l.inicio + l.duracao - Math.max(0, Math.min(l.inicio + l.duracao - 0.5, l.inicio + dt)) };
      aplicarNoGesto(mudarLetreiro(g.base, g.id, parcial), g.base, g.mudou);
      g.mudou = true;
    }
  };

  const soltouNaLinha = () => {
    const g = gesto.current;
    gesto.current = null;
    if (g?.tipo === 'mover' && g.ativo && arrasto) {
      const de = montagem.cenas.findIndex(c => c.id === g.id);
      if (arrasto.alvo !== de) aplicar(moverCena(montagem, g.id, arrasto.alvo));
    }
    setArrasto(null);
  };

  /* ── A exportação ── */

  const abrirExportacao = () => {
    setTocando(false);
    setExportacao({ nome: nomeDeArquivo(nome, 'meu-video'), progresso: null });
  };
  const exportar = async () => {
    if (!exportacao || exportacao.progresso !== null) return;
    const base = nomeDeArquivo(exportacao.nome, 'meu-video');
    const controle = new AbortController();
    cancelar.current = controle;
    setExportacao({ nome: exportacao.nome, progresso: 0 });
    let ultimo = 0;
    try {
      const { blob, extensao } = await gravar(montagem, id => vivo.current.fontes.get(id), {
        sinal: controle.signal,
        quadro: previa.current,
        aoProgredir: f => {
          if (f - ultimo < 0.01 && f < 1) return;
          ultimo = f;
          if (montado.current) setExportacao(x => (x ? { ...x, progresso: f } : x));
        },
      });
      if (!montado.current) return;
      try {
        downloadBlob(blob, `${base}.${extensao}`);
      } catch {
        aoAvisar('Este navegador não deixou baixar o arquivo. Tente outro navegador.');
        setExportacao(x => (x ? { ...x, progresso: null } : x));
        return;
      }
      aoExportar(`${base}.${extensao}`);
      setExportacao(null);
      aoAvisar(`${base}.${extensao} salvo: ${formatarTempo(total)}, ${Math.max(1, Math.round(blob.size / 1024))} KB.`);
    } catch (e) {
      if (!montado.current) return;
      setExportacao(x => (x ? { ...x, progresso: null } : x));
      aoAvisar(e instanceof DOMException && e.name === 'AbortError' ? 'Exportação cancelada: nenhum arquivo foi salvo.'
        : e instanceof Error ? e.message : 'A exportação parou no meio. Tente de novo.');
    } finally {
      if (cancelar.current === controle) cancelar.current = null;
    }
  };

  /* ── O teclado ── */

  const atalhos = useRef<(e: KeyboardEvent) => void>(() => {});
  atalhos.current = (e: KeyboardEvent) => {
    if (exportacao || editavel(e.target)) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const tecla = e.key.toLowerCase();
    let feito = true;
    if (ctrl && tecla === 'z' && !e.shiftKey) desfazer();
    else if (ctrl && (tecla === 'y' || (tecla === 'z' && e.shiftKey))) refazer();
    else if (ctrl && tecla === 'k') dividirNoIndicador();
    else if (ctrl && tecla === 'd') transicaoPadrao();
    else if (ctrl && tecla === 'i') abrirSeletor();
    else if (ctrl && tecla === 'm') abrirExportacao();
    else if (ctrl && tecla === 't') novoLetreiro(tempo);
    else if (ctrl || e.altKey) feito = false;
    else if (e.key === ' ') { (e.target as HTMLElement | null)?.blur?.(); alternarReproducao(); }
    else if (e.key === 'ArrowLeft') irPara(tempo - (e.shiftKey ? 1 : QUADRO));
    else if (e.key === 'ArrowRight') irPara(tempo + (e.shiftKey ? 1 : QUADRO));
    else if (e.key === 'Home') irPara(0);
    else if (e.key === 'End') irPara(total);
    else if (e.key === 'Delete' || e.key === 'Backspace') excluirSelecao();
    else if (e.key === '=' || e.key === '+') ampliar(1, tempo);
    else if (e.key === '-') ampliar(-1, tempo);
    else if (tecla === 'v') setFerramenta('selecao');
    else if (tecla === 'c') setFerramenta('lamina');
    else if (tecla === 't') setFerramenta('texto');
    else if (tecla === 'h') setFerramenta('mao');
    else if (tecla === 'z') setFerramenta('zoom');
    else if (e.key === 'Escape') setSelecao(null);
    else feito = false;
    if (feito) e.preventDefault();
  };
  useEffect(() => {
    if (!ativo) return;
    const ouvir = (e: KeyboardEvent) => atalhos.current(e);
    window.addEventListener('keydown', ouvir);
    return () => window.removeEventListener('keydown', ouvir);
  }, [ativo]);

  /* ── Menus e ferramentas ── */

  const comandos: Record<string, EntradaDaJanela[]> = {
    arquivo: [
      { rotulo: 'Importar mídia…', acao: abrirSeletor }, { rotulo: 'Vincular mídia…', acao: abrirSeletor },
      { rotulo: 'Exportar vídeo…', acao: abrirExportacao },
    ],
    editar: [
      { rotulo: 'Desfazer', acao: desfazer }, { rotulo: 'Refazer', acao: refazer },
      { rotulo: 'Excluir', acao: excluirSelecao }, { rotulo: 'Duplicar', acao: duplicarSelecao },
      { rotulo: 'Desmarcar tudo', acao: () => setSelecao(null) },
    ],
    clipe: [
      {
        rotulo: 'Silenciar o áudio', marcado: !!selecionada?.mudo,
        acao: () => (selecionada ? aplicar(mudarCena(montagem, selecionada.id, { mudo: !selecionada.mudo })) : aoAvisar('Selecione uma cena para silenciar.')),
      },
      {
        rotulo: 'Ajustar ao quadro', marcado: selecionada ? selecionada.enquadramento === 'ajustar' : undefined,
        acao: () => (selecionada ? aplicar(mudarCena(montagem, selecionada.id, { enquadramento: 'ajustar' })) : aoAvisar('Selecione uma cena primeiro.')),
      },
      {
        rotulo: 'Preencher o quadro', marcado: selecionada ? selecionada.enquadramento === 'preencher' : undefined,
        acao: () => (selecionada ? aplicar(mudarCena(montagem, selecionada.id, { enquadramento: 'preencher' })) : aoAvisar('Selecione uma cena primeiro.')),
      },
      { rotulo: 'Mover a cena para a esquerda', acao: () => moverSelecionada(-1) },
      { rotulo: 'Mover a cena para a direita', acao: () => moverSelecionada(1) },
    ],
    sequencia: [
      { rotulo: 'Dividir no indicador', acao: () => dividirNoIndicador() },
      { rotulo: 'Aplicar a transição padrão', acao: transicaoPadrao },
      { rotulo: 'Remover a transição', acao: removerTransicao },
      { rotulo: 'Reproduzir', acao: alternarReproducao, marcado: tocando },
      { rotulo: 'Ir para o início', acao: () => irPara(0) }, { rotulo: 'Ir para o fim', acao: () => irPara(total) },
      { rotulo: 'Quadro anterior', acao: () => irPara(tempo - QUADRO) }, { rotulo: 'Próximo quadro', acao: () => irPara(tempo + QUADRO) },
      { rotulo: 'Ampliar a linha do tempo', acao: () => ampliar(1, tempo) },
      { rotulo: 'Reduzir a linha do tempo', acao: () => ampliar(-1, tempo) },
      { rotulo: 'Ajustar a linha do tempo à janela', acao: ajustarLinha },
    ],
    titulos: [
      { rotulo: 'Novo letreiro', acao: () => novoLetreiro(tempo) },
      { rotulo: 'Novo letreiro no fim', acao: letreiroNoFim },
    ],
    exibir: [
      { rotulo: 'Áreas de segurança', acao: () => setSeguranca(v => !v), marcado: seguranca },
      { rotulo: 'Miniaturas na linha do tempo', acao: () => setMiniaturas(v => !v), marcado: miniaturas },
    ],
  };

  const ferramentas: Record<string, FerramentaDaJanela> = Object.fromEntries(ROTULO_DA_FERRAMENTA.map(([rotulo, f]) => [
    rotulo, { ativo: ferramenta === f, acao: () => setFerramenta(f) },
  ]));

  /* ── O desenho ── */

  const { largura: W, altura: H } = DIMENSOES[montagem.formato];
  const larguraDaLinha = Math.max(total + 5, 15) * pps;
  const passo = passoDaRegua(pps);
  const marcas = Array.from({ length: Math.floor(larguraDaLinha / pps / passo) + 1 }, (_, k) => k * passo);
  const formatoGravado = useMemo(() => formatoDeGravacao(), []);

  const painelDaCena = (c: Cena, k: number) => {
    const midia = midiaDaCena(montagem, c);
    const foto = !midia || midia.tipo === 'foto';
    return (
      <div className="vd-painel" role="group" aria-label="Cena">
        <span className="vd-painel-titulo">Cena {k + 1} de {montagem.cenas.length}</span>
        <span className="vd-ajuda" style={{ overflowWrap: 'anywhere' }}>{midia?.nome ?? 'mídia tirada do projeto'}{midia && !fontes.has(midia.id) ? ' · off-line' : ''}</span>
        {foto ? (
          <CampoDeTempo rotulo="Duração" valor={duracaoDaCena(c)} aoAvisar={aoAvisar} aoMudar={s => aplicar(aparar(montagem, c.id, { saida: s }))} />
        ) : (
          <>
            <div className="vd-dupla">
              <CampoDeTempo rotulo="Início no arquivo" valor={c.entrada} aoAvisar={aoAvisar} aoMudar={s => aplicar(aparar(montagem, c.id, { entrada: s }))} />
              <CampoDeTempo rotulo="Fim no arquivo" valor={c.saida} aoAvisar={aoAvisar} aoMudar={s => aplicar(aparar(montagem, c.id, { saida: s }))} />
            </div>
            <span className="vd-ajuda">Duração na tela: {formatarTempo(duracaoDaCena(c))} de {formatarTempo(midia?.duracao ?? 0)} gravados.</span>
          </>
        )}
        {k > 0 && (
          <>
            <label>
              Transição de entrada
              <select className="vd-entrada" aria-label="Transição de entrada" value={c.transicao}
                onChange={e => aplicar(mudarCena(montagem, c.id, { transicao: e.target.value as Transicao }))}>
                {(Object.keys(NOME_DA_TRANSICAO) as Transicao[]).map(t => <option key={t} value={t}>{NOME_DA_TRANSICAO[t]}</option>)}
              </select>
            </label>
            {c.transicao !== 'corte' && (
              <label>
                Duração da transição: {formatarTempo(transicaoEfetiva(montagem, k))}
                <input className="vd-faixa-de-valor" type="range" aria-label="Duração da transição" min={0.2} max={MAIOR_TRANSICAO} step={0.1}
                  value={c.duracaoDaTransicao} onChange={e => aplicar(mudarCena(montagem, c.id, { duracaoDaTransicao: Number(e.target.value) }))} />
              </label>
            )}
          </>
        )}
        {!foto && (
          <>
            <label>
              Volume: {Math.round(c.volume * 100)}%
              <input className="vd-faixa-de-valor" type="range" aria-label="Volume" min={0} max={100} value={Math.round(c.volume * 100)}
                disabled={c.mudo} onChange={e => aplicar(mudarCena(montagem, c.id, { volume: Number(e.target.value) / 100 }))} />
            </label>
            <label className="vd-marca">
              <input type="checkbox" checked={c.mudo} onChange={e => aplicar(mudarCena(montagem, c.id, { mudo: e.target.checked }))} />
              Silenciar o áudio desta cena
            </label>
          </>
        )}
        <label>
          Enquadramento
          <select className="vd-entrada" aria-label="Enquadramento" value={c.enquadramento}
            onChange={e => aplicar(mudarCena(montagem, c.id, { enquadramento: e.target.value as Cena['enquadramento'] }))}>
            <option value="ajustar">Ajustar ao quadro (com faixas)</option>
            <option value="preencher">Preencher o quadro (corta as bordas)</option>
          </select>
        </label>
        <div className="vd-acoes">
          <button type="button" className="vd-bt" aria-label="Mover a cena para a esquerda" onClick={() => moverSelecionada(-1)}><MoveLeft className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" className="vd-bt" aria-label="Mover a cena para a direita" onClick={() => moverSelecionada(1)}><MoveRight className="w-4 h-4" aria-hidden="true" /></button>
          <button type="button" className="vd-bt" onClick={excluirSelecao}><Trash2 className="w-4 h-4" aria-hidden="true" /> Excluir a cena</button>
        </div>
      </div>
    );
  };

  const painelDoLetreiro = (l: Letreiro) => (
    <div className="vd-painel" role="group" aria-label="Letreiro">
      <span className="vd-painel-titulo">Letreiro</span>
      <label>
        Texto do letreiro
        <textarea className="vd-entrada" aria-label="Texto do letreiro" value={l.texto} rows={2} autoFocus={!l.texto}
          onFocus={() => { historicoDoCampo.current = false; }}
          onChange={e => mudarNoCampo(mudarLetreiro(montagem, l.id, { texto: e.target.value }))} />
      </label>
      <div className="vd-dupla">
        <CampoDeTempo rotulo="Início do letreiro" valor={l.inicio} aoAvisar={aoAvisar} aoMudar={s => aplicar(mudarLetreiro(montagem, l.id, { inicio: s }))} />
        <CampoDeTempo rotulo="Duração do letreiro" valor={l.duracao} aoAvisar={aoAvisar} aoMudar={s => aplicar(mudarLetreiro(montagem, l.id, { duracao: s }))} />
      </div>
      <span className="vd-ajuda">Fica na tela de {formatarTempo(l.inicio)} a {formatarTempo(l.inicio + l.duracao)}; o vídeo vai até {formatarTempo(total)}.</span>
      <div className="vd-dupla">
        <label>
          Posição
          <select className="vd-entrada" aria-label="Posição" value={l.posicao}
            onChange={e => aplicar(mudarLetreiro(montagem, l.id, { posicao: e.target.value as PosicaoDoLetreiro }))}>
            <option value="alto">No alto</option><option value="meio">No meio</option><option value="baixo">Embaixo</option>
          </select>
        </label>
        <label>
          Tamanho
          <select className="vd-entrada" aria-label="Tamanho" value={l.tamanho}
            onChange={e => aplicar(mudarLetreiro(montagem, l.id, { tamanho: e.target.value as TamanhoDoLetreiro }))}>
            {(Object.keys(TAMANHO_DO_LETREIRO) as TamanhoDoLetreiro[]).map(t => <option key={t} value={t}>{TAMANHO_DO_LETREIRO[t].nome}</option>)}
          </select>
        </label>
      </div>
      <label>
        Cor
        <select className="vd-entrada" aria-label="Cor" value={l.cor}
          onChange={e => aplicar(mudarLetreiro(montagem, l.id, { cor: e.target.value as CorDoLetreiro }))}>
          {(Object.keys(COR_DO_LETREIRO) as CorDoLetreiro[]).map(c => <option key={c} value={c}>{COR_DO_LETREIRO[c].nome}</option>)}
        </select>
      </label>
      <label className="vd-marca">
        <input type="checkbox" checked={l.faixa} onChange={e => aplicar(mudarLetreiro(montagem, l.id, { faixa: e.target.checked }))} />
        Faixa atrás das letras
      </label>
      <div className="vd-acoes">
        <button type="button" className="vd-bt" onClick={() => aplicar(mudarLetreiro(montagem, l.id, { duracao: Math.max(0.5, total - l.inicio) }))}>Esticar até o fim</button>
        <button type="button" className="vd-bt" onClick={excluirSelecao}><Trash2 className="w-4 h-4" aria-hidden="true" /> Excluir</button>
      </div>
    </div>
  );

  const progresso = exportacao?.progresso ?? null;

  return (
    <div className="vd-janela">
      <div className="vd-titulo">
        <Film className="w-4 h-4" aria-hidden="true" />
        <span className="vd-titulo-app">Editor de vídeo</span>
        <span className="vd-titulo-arquivo">{nome}</span>
        <span className="vd-titulo-acoes">
          <button type="button" className="vd-bt" aria-label="Desfazer (Ctrl+Z)" title="Desfazer (Ctrl+Z)" onClick={desfazer} disabled={!passado.current.length}>
            <Undo2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button type="button" className="vd-bt" aria-label="Refazer (Ctrl+Y)" title="Refazer (Ctrl+Y)" onClick={refazer} disabled={!futuro.current.length}>
            <Redo2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </span>
      </div>

      <BarraDeMenusDeCriacao programa="video" prefixo="vd" aberto={menu} aoAbrir={setMenu} comandos={comandos} aoAvisar={aoAvisar} />

      <div className="vd-opcoes" role="toolbar" aria-label="Opções da ferramenta">
        <span className="vd-opcoes-nome">{NOME_DA_FERRAMENTA[ferramenta]}</span>
        <span className="vd-opcoes-dica">{DICA_DA_FERRAMENTA[ferramenta]}</span>
      </div>

      <input ref={seletor} type="file" accept="video/*,image/*" multiple className="sr-only" aria-label="Escolher vídeos e fotos" tabIndex={-1}
        onChange={e => { const lista = [...(e.target.files ?? [])]; e.target.value = ''; void importar(lista); }} />

      <div className="vd-corpo">
        <PaletaDeFerramentas programa="video" ferramentas={ferramentas} aoAvisar={aoAvisar} />

        <aside className="vd-midias" aria-label="Mídia do projeto">
          <div className="vd-painel-cabeca">
            <span className="vd-painel-titulo">Mídia do projeto</span>
            <button type="button" className="vd-bt" onClick={abrirSeletor}><Upload className="w-4 h-4" aria-hidden="true" /> Importar mídia…</button>
          </div>
          <div className="vd-lista" role="list" aria-label="Arquivos do projeto">
            {montagem.midias.length === 0 && (
              <p className="vd-vazio">Importe os vídeos e as fotos que você gravou. Eles se abrem aqui no navegador e não saem do seu aparelho.</p>
            )}
            {montagem.midias.map(x => {
              const f = fontes.get(x.id);
              const usos = montagem.cenas.filter(c => c.midia === x.id).length;
              return (
                <div key={x.id} role="listitem" className="vd-midia" data-offline={f ? 'nao' : 'sim'}>
                  <span className="vd-midia-miniatura" style={f?.miniatura ? { backgroundImage: `url(${f.miniatura})` } : undefined} aria-hidden="true">
                    {!f?.miniatura && (x.tipo === 'video' ? <Film className="w-4 h-4" /> : <IconeDeFoto className="w-4 h-4" />)}
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span className="vd-midia-nome" title={x.nome} style={{ display: 'block' }}>{x.nome}</span>
                    <span className="vd-midia-detalhe">
                      {x.tipo === 'video' ? `Vídeo · ${formatarTempo(x.duracao ?? 0)}` : 'Foto'}
                      {usos > 0 && ` · em ${usos} ${usos === 1 ? 'cena' : 'cenas'}`}
                      {!f && <> · <strong>off-line</strong></>}
                    </span>
                  </span>
                  <span className="vd-midia-acoes">
                    {f
                      ? <button type="button" className="vd-bt" aria-label={`Pôr ${x.nome} na linha do tempo`} title="Pôr na linha do tempo" onClick={() => porNaLinha(x.id)}><Plus className="w-4 h-4" aria-hidden="true" /></button>
                      : <button type="button" className="vd-bt" aria-label={`Abrir ${x.nome} de novo`} title="Vincular: abrir o arquivo de novo" onClick={abrirSeletor}><Upload className="w-4 h-4" aria-hidden="true" /></button>}
                    <button type="button" className="vd-bt" aria-label={`Tirar ${x.nome} do projeto`} title="Tirar do projeto" onClick={() => tirarDoProjeto(x.id)}><Trash2 className="w-4 h-4" aria-hidden="true" /></button>
                  </span>
                </div>
              );
            })}
          </div>
        </aside>

        <div className="vd-centro">
          <AbaDoDocumento programa="video" nome={nome} aoAvisar={aoAvisar} detalhe={`${W} × ${H}, ${QPS_DO_VIDEO} qps`} />
          <div className="vd-mesa">
            <div className="vd-monitor" data-formato={montagem.formato}>
              <canvas ref={monitor} role="img" aria-label={`Monitor, em ${formatarTempo(tempo)} de ${formatarTempo(total)}`} />
              {seguranca && <span className="vd-seguranca" aria-hidden="true" />}
              {!montagem.cenas.length && <p className="vd-monitor-vazio">O vídeo aparece aqui quando houver uma cena na linha do tempo.</p>}
            </div>
          </div>
          <div className="vd-transporte" role="toolbar" aria-label="Reprodução">
            <button type="button" className="vd-bt" aria-label="Ir para o início" title="Ir para o início (Home)" onClick={() => irPara(0)}><SkipBack className="w-4 h-4" aria-hidden="true" /></button>
            <button type="button" className="vd-bt" aria-label="Quadro anterior" title="Quadro anterior (←)" onClick={() => irPara(tempo - QUADRO)}><StepBack className="w-4 h-4" aria-hidden="true" /></button>
            <button type="button" className="vd-bt" aria-label={tocando ? 'Parar' : 'Reproduzir'} title="Reproduzir (Espaço)" aria-pressed={tocando} onClick={alternarReproducao}>
              {tocando ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
            </button>
            <button type="button" className="vd-bt" aria-label="Próximo quadro" title="Próximo quadro (→)" onClick={() => irPara(tempo + QUADRO)}><StepForward className="w-4 h-4" aria-hidden="true" /></button>
            <button type="button" className="vd-bt" aria-label="Ir para o fim" title="Ir para o fim (End)" onClick={() => irPara(total)}><SkipForward className="w-4 h-4" aria-hidden="true" /></button>
            <span className="vd-tempo" aria-live="off">{formatarTempo(tempo)} <span>/ {formatarTempo(total)}</span></span>
          </div>
        </div>

        <aside className="vd-direita" aria-label="Propriedades">
          {selecionada && painelDaCena(selecionada, indiceSelecionado)}
          {letreiro && painelDoLetreiro(letreiro)}
          {!selecionada && !letreiro && (
            <div className="vd-painel" role="group" aria-label="Projeto">
              <span className="vd-painel-titulo">Projeto</span>
              <label>
                Formato
                <select className="vd-entrada" aria-label="Formato" value={montagem.formato}
                  onChange={e => aplicar({ ...montagem, formato: e.target.value as Formato })}>
                  {(Object.keys(DIMENSOES) as Formato[]).map(f => <option key={f} value={f}>{DIMENSOES[f].nome}</option>)}
                </select>
              </label>
              <p className="vd-ajuda">
                Horizontal é o da televisão e do computador; vertical, o do celular em pé.
                Selecione uma cena ou um letreiro na linha do tempo para mexer nele.
              </p>
            </div>
          )}
        </aside>
      </div>

      <div ref={pe} className="vd-pe">
        <div className="vd-linha" role="region" aria-label="Linha do tempo">
          <div className="vd-linha-cabeca">
            <span className="vd-painel-titulo">Linha do tempo</span>
            <button type="button" className="vd-bt" title="Dividir no indicador (Ctrl+K)" onClick={() => dividirNoIndicador()}><Scissors className="w-4 h-4" aria-hidden="true" /> Dividir</button>
            <button type="button" className="vd-bt" title="Novo letreiro (Ctrl+T)" onClick={() => novoLetreiro(tempo)}><IconeDeTexto className="w-4 h-4" aria-hidden="true" /> Letreiro</button>
            <button type="button" className="vd-bt" title="Excluir (Delete)" onClick={excluirSelecao} disabled={!selecionada && !letreiro}><Trash2 className="w-4 h-4" aria-hidden="true" /> Excluir</button>
            <span style={{ flex: 1 }} />
            <button type="button" className="vd-bt" aria-label="Reduzir a linha do tempo" title="Reduzir (-)" onClick={() => ampliar(-1, tempo)}><ZoomOut className="w-4 h-4" aria-hidden="true" /></button>
            <button type="button" className="vd-bt" aria-label="Ampliar a linha do tempo" title="Ampliar (=)" onClick={() => ampliar(1, tempo)}><ZoomIn className="w-4 h-4" aria-hidden="true" /></button>
          </div>
          <div className="vd-linha-corpo">
            <div className="vd-rotulos" aria-hidden="true">
              <span style={{ height: 23 }} />
              <span style={{ height: 33 }} title="Faixa de letreiros">T1</span>
              <span style={{ height: 59 }} title="Faixa de vídeo">V1</span>
            </div>
            <div ref={rolagem} className="vd-rolagem">
              <div ref={conteudo} className="vd-conteudo" data-ferramenta={ferramenta} style={{ width: larguraDaLinha }}
                onPointerDown={apertouNaLinha} onPointerMove={moveuNaLinha} onPointerUp={soltouNaLinha} onPointerCancel={soltouNaLinha}>
                <div className="vd-regua" aria-label="Régua do tempo">
                  {marcas.map(s => (
                    <span key={s} className="vd-marca-regua" style={{ left: s * pps, height: 8 }}><span>{formatarTempo(s).replace(/,0$/, '')}</span></span>
                  ))}
                </div>
                <div className="vd-faixa vd-faixa-t" role="list" aria-label="Faixa de letreiros">
                  {montagem.letreiros.length === 0 && <span className="vd-faixa-vazia">Letreiros: escolha a ferramenta Texto (T) e clique aqui.</span>}
                  {montagem.letreiros.map(l => (
                    <div key={l.id} role="listitem" className="vd-letreiro" data-letreiro={l.id} aria-selected={letreiro?.id === l.id}
                      aria-label={`Letreiro ${l.texto.trim() || 'sem texto'}, de ${formatarTempo(l.inicio)} a ${formatarTempo(l.inicio + l.duracao)}`}
                      style={{ left: l.inicio * pps, width: Math.max(10, l.duracao * pps) }}>
                      <span className="vd-alca vd-alca-entrada" data-alca="entrada" aria-hidden="true" />
                      {l.texto.trim() || 'Sem texto'}
                      <span className="vd-alca vd-alca-saida" data-alca="saida" aria-hidden="true" />
                    </div>
                  ))}
                </div>
                <div className="vd-faixa vd-faixa-v" role="list" aria-label="Faixa de vídeo">
                  {montagem.cenas.length === 0 && <span className="vd-faixa-vazia">Cenas: clique no + de um arquivo em Mídia do projeto para pôr a primeira aqui.</span>}
                  {montagem.cenas.map((c, k) => {
                    const midia = midiaDaCena(montagem, c);
                    const f = midia ? fontes.get(midia.id) : undefined;
                    const faixa = faixaDaCena(k);
                    const arrastando = arrasto?.id === c.id;
                    return (
                      <div key={c.id} role="listitem" className="vd-cena" data-cena={c.id} aria-selected={selecionada?.id === c.id}
                        data-tipo={midia?.tipo ?? 'foto'} data-offline={f ? 'nao' : 'sim'} data-arrastando={arrastando ? 'sim' : 'nao'}
                        aria-label={`Cena ${k + 1}: ${midia?.nome ?? 'sem mídia'}, ${formatarTempo(duracaoDaCena(c))}`}
                        style={{
                          left: faixa.de * pps, width: Math.max(12, (faixa.ate - faixa.de) * pps - 2),
                          transform: arrastando ? `translateX(${arrasto.dx}px)` : undefined,
                        }}>
                        <span className="vd-alca vd-alca-entrada" data-alca="entrada" aria-hidden="true" />
                        {miniaturas && f?.miniatura && (faixa.ate - faixa.de) * pps > 90 && (
                          <span className="vd-cena-miniatura" style={{ backgroundImage: `url(${f.miniatura})` }} aria-hidden="true" />
                        )}
                        <span className="vd-cena-texto">
                          <span className="vd-cena-nome">{midia?.nome ?? 'Sem mídia'}</span>
                          <span className="vd-cena-tempo">{formatarTempo(duracaoDaCena(c))}{c.mudo ? ' · mudo' : ''}{f ? '' : ' · off-line'}</span>
                        </span>
                        <span className="vd-alca vd-alca-saida" data-alca="saida" aria-hidden="true" />
                      </div>
                    );
                  })}
                  {montagem.cenas.map((c, k) => {
                    const d = transicaoEfetiva(montagem, k);
                    if (!d) return null;
                    const meio = c.transicao === 'dissolver' ? posicoes[k].inicio + d / 2 : posicoes[k].inicio;
                    const largura = Math.max(14, d * pps);
                    return (
                      <span key={`t${c.id}`} className="vd-transicao" title={`${NOME_DA_TRANSICAO[c.transicao]}, ${formatarTempo(d)}`}
                        style={{ left: meio * pps - largura / 2, width: largura }} aria-hidden="true">
                        {c.transicao === 'dissolver' ? '⨯' : '■'}
                      </span>
                    );
                  })}
                </div>
                {arrasto && (() => {
                  const outras = montagem.cenas.filter(c => c.id !== arrasto.id);
                  const k = arrasto.alvo;
                  const t = k === 0 ? 0 : faixaDaCena(montagem.cenas.indexOf(outras[k - 1])).ate;
                  return <span className="vd-insercao" style={{ left: t * pps }} aria-hidden="true" />;
                })()}
                <span className="vd-indicador" style={{ left: tempo * pps }} aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>

        <div className="vd-status">
          <span>{W} × {H} px · {QPS_DO_VIDEO} quadros por segundo</span>
          <span>{montagem.cenas.length} {montagem.cenas.length === 1 ? 'cena' : 'cenas'} · {formatarTempo(total)}</span>
          {offlineEmUso.length > 0 && <span><strong>Mídia off-line: {offlineEmUso.length}</strong></span>}
        </div>
      </div>

      {exportacao && (
        <div className="vd-fundo-do-dialogo" onPointerDown={e => { if (e.target === e.currentTarget && progresso === null) setExportacao(null); }}>
          <div className="vd-dialogo" role="dialog" aria-modal="true" aria-label="Exportar vídeo">
            <h3>Exportar vídeo</h3>
            <p className="vd-ajuda">
              {W} × {H}, {QPS_DO_VIDEO} quadros por segundo, {formatarTempo(total)}
              {formatoGravado ? `, em ${formatoGravado.extensao.toUpperCase()}` : ''}.
              A exportação toca o vídeo inteiro enquanto grava: deixe esta aba aberta e na frente até acabar.
            </p>
            {offlineEmUso.length > 0 && (
              <p className="vd-alerta">
                Há mídia off-line: {offlineEmUso.map(x => x.nome).join(', ')}. Abra de novo em Mídia do projeto antes de exportar,
                senão essas cenas sairiam pretas.
              </p>
            )}
            {!montagem.cenas.length && <p className="vd-alerta">A linha do tempo está vazia: não há o que exportar.</p>}
            <label>
              Nome do arquivo
              <input className="vd-entrada" aria-label="Nome do arquivo" value={exportacao.nome} disabled={progresso !== null} autoFocus
                onChange={e => setExportacao(x => (x ? { ...x, nome: e.target.value } : x))}
                onKeyDown={e => { if (e.key === 'Enter') void exportar(); }} />
            </label>
            {/* A prévia existe desde que o diálogo abre: a gravação recebe o canvas no
                mesmo clique, antes de a tela trocar. */}
            <canvas ref={previa} aria-label="O que está sendo gravado" hidden={progresso === null} />
            {progresso !== null && (
              <>
                <div className="vd-progresso" role="progressbar" aria-label="Exportando" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progresso * 100)}>
                  <span style={{ width: `${progresso * 100}%` }} />
                </div>
                <p className="vd-ajuda">Gravando: {formatarTempo(progresso * total)} de {formatarTempo(total)}.</p>
              </>
            )}
            <div className="vd-dialogo-acoes">
              <button type="button" className="vd-botao-claro"
                onClick={() => { if (progresso !== null) cancelar.current?.abort(); else setExportacao(null); }}>Cancelar</button>
              <button type="button" className="vd-botao" onClick={() => { void exportar(); }}
                disabled={progresso !== null || !montagem.cenas.length || offlineEmUso.length > 0}>Exportar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
