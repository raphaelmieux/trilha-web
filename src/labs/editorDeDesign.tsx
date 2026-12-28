import { useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical,
  AlignHorizontalDistributeCenter, AlignStartHorizontal, AlignStartVertical,
  AlignVerticalDistributeCenter, BringToFront, Copy, FilePlus2, Flame, Group, Layers, Mountain,
  Paintbrush, Redo2, SendToBack, Spline, Square, SquaresIntersect,
  SquaresSubtract, SquaresUnite, Tent, Trash2, Type, Undo2, Ungroup, Waves,
} from 'lucide-react';
import type { Font } from 'opentype.js';
import {
  FAMILIAS, MATRIZ_DA_DEUTERANOPIA, NOME_DO_PAPEL, PAPEIS,
  alinhar, alturaDe, alturaDaLinha, caixaDe, caixaEntre, objetosNoLaco, cmykDe, colarEstilo, contrasteDoTexto, contrasteMinimo, copiarEstilo,
  distribuir, duplicarPrancha, ehHex, ehTextoGrande, excluir, foraDaGama, fundosDoTexto, hexDeHsl,
  hslDe, idNovo, linhasDoTexto, mudarObjetos, mudarOrdem, mudarPrancha, provaDeImpressao, umaPrancha,
  EXTREMIDADE_NO_SVG, NOME_DA_BOOLEANA, NOME_DA_EXTREMIDADE, agrupar, combinar, comCaixaRefeita, desagrupar, emCaminho,
  TAMANHOS_DE_PRANCHA, comTamanho, copiasParaColar, escalarPorIgual, moverObjeto, novaPrancha, posicionar, recolorir, redimensionar, tintasDe, umObjeto,
  type Arte, type Borda, type Caminho, type EstiloCopiado, type Extremidade, type Objeto,
  type Papel, type Prancha, type Texto, type Traco,
} from './design';
import {
  dDoContorno, dDosContornos, moverAlca, moverNo, trocarTipo,
  type Booleana, type Contorno, type No, type Ponto,
} from './vetor';
import { FAMILIA_CONVERTIVEL, carregarFonte, podeConverter, textoEmCaminho } from './textoEmCurvas';
import {
  SEM_GUIAS, ajusteDaCaixa, apagarComBorracha, areaDoRastro, caixaDeTodos, centroDe, contornoNaCaixa,
  cortarContorno, encaixar, encaixarPonto, girarObjeto, refletirObjeto, riscoEmContorno, simplificarContorno, suavizar,
  type FormaDeVertices,
} from './ferramentasVetoriais';
import { pranchaDoSvg, svgDaPrancha } from './svg';
import { CAMADA_DO_MENU } from './camadas';
import { contrastRatio, hexToRgb } from '../lib/imageTools';
import { CSS_DO_SELETOR_DE_FONTE, SeletorDeFonte } from './seletorDeFonte';
import {
  AbaDoDocumento, BarraDeMenusDeCriacao, CSS_DA_SUITE_DE_CRIACAO, PaletaDeFerramentas, Regua,
  type EntradaDaJanela, type FerramentaDaJanela,
} from './suiteDeCriacao';

/**
 * A janela do editor de design.
 *
 * ── Um arranjo, e não uma marca ──────────────────────────────────────────
 * Prancha no meio com réguas, a coluna de ferramentas na borda esquerda,
 * pranchas e camadas ao lado dela, propriedades à direita, a barra de controle
 * com o alinhar em cima, e a aba do documento sobre a mesa. É o que o
 * Illustrator, o Inkscape e o Affinity têm em comum, e é o que `design.ts`
 * explica: imitar um deles ensinaria a achar os botões daquele. Os menus e a
 * coluna são os do programa inteiro, e moram em `menusDeCriacao.ts`.
 *
 * A família de Design inteira abre esta janela — a CC-DG001 agora, e as de
 * vetor, identidade e diagramação depois. Ela nasce aqui, e não dentro do
 * laboratório da CC-DG001, pela decisão de `word.tsx` e `excel.tsx`: extrair
 * **antes** de a cópia existir.
 *
 * ── O que ela guarda, e o que não guarda ─────────────────────────────────
 * O arquivo é de quem a abre: chega por `arte` e sai por `mudar`, e é dele que
 * as metas leem. O que fica aqui é o estado **da tela** — qual prancha está à
 * vista, o que está selecionado, que menu está aberto, a simulação de visão —
 * e o histórico do Ctrl+Z, que é do programa em todo programa.
 *
 * O que a lição precisa saber do que a pessoa **viu** sai por `aoVer` e
 * `aoMedir`. A janela diz o que aconteceu; quem decide se isso conta para
 * alguma tarefa é o laboratório.
 *
 * ── O texto quebra pelo modelo ───────────────────────────────────────────
 * Cada linha é um elemento, quebrada por `linhasDoTexto`. Se o navegador
 * quebrasse, a altura na tela seria uma e a da conta outra, e a lição de
 * proximidade mediria vãos que a pessoa não está vendo.
 */

/* ── A folha ──────────────────────────────────────────────────────────────── */

/*
  Comentário dentro deste template não leva crase: fecha a string, e o
  servidor de desenvolvimento continua servindo o módulo antigo. Rode o tsc
  antes de medir qualquer coisa no navegador.
*/
export const CSS_DO_EDITOR_DE_DESIGN = `
.dz-dialogo {
  position: fixed; z-index: ${CAMADA_DO_MENU}; top: 96px; right: 16px; width: 300px; max-height: calc(100vh - 140px);
  overflow: auto; display: flex; flex-direction: column; gap: 10px; padding: 12px;
  background: #2B2D31; color: #E6E6E6; border: 1px solid #3A3C42; border-radius: 8px;
  box-shadow: 0 12px 32px rgba(0,0,0,.45); font-size: 12.5px;
}
@media (max-width: 640px) {
  .dz-dialogo { top: auto; bottom: 12px; left: 12px; right: 12px; width: auto; max-height: 60vh; }
}
.dz-janela {
  flex: 1; min-height: 0; display: flex; flex-direction: column;
  background: #1E1F22; color: #E6E6E6;
  font-family: system-ui, 'Segoe UI', Roboto, sans-serif; font-size: 12.5px;
  --cr-acento: #3D6FE0; --cr-fundo: #2B2D31; --cr-borda: #3A3C42;
}
.dz-titulo {
  display: flex; align-items: center; gap: 10px; padding: 6px 10px;
  background: #2B2D31; border-bottom: 1px solid #3A3C42; font-size: 12px;
}
.dz-titulo-app { font-weight: 600; color: #FFFFFF; }
.dz-titulo-arquivo { color: #C7C9CE; }
.dz-titulo-acoes { margin-left: auto; display: flex; gap: 2px; }
.dz-menus { display: flex; flex-wrap: wrap; gap: 2px; padding: 2px 6px; background: #2B2D31; border-bottom: 1px solid #3A3C42; }
.dz-menu-ancora { position: relative; }
.dz-menu-botao {
  padding: 4px 9px; border-radius: 4px; background: none; border: none;
  color: #E6E6E6; cursor: pointer; font-size: 12.5px;
}
.dz-menu-botao:hover, .dz-menu-botao[aria-expanded="true"] { background: #3A3C42; }
.dz-menu {
  position: absolute; z-index: ${CAMADA_DO_MENU}; top: 100%; left: 0; margin-top: 2px; min-width: 230px;
  background: #2B2D31; border: 1px solid #4A4D55; border-radius: 6px; padding: 4px;
  box-shadow: 0 10px 24px rgba(0,0,0,.45);
  max-height: min(72vh, 600px); overflow-y: auto;
}
.dz-menu-item {
  display: flex; justify-content: space-between; gap: 16px; width: 100%; text-align: left;
  padding: 6px 10px; border: none; border-radius: 4px; background: none; color: #E6E6E6;
  cursor: pointer; font-size: 12.5px;
}
.dz-menu-item:hover { background: #3D6FE0; color: #FFFFFF; }
.dz-menu-item[aria-checked="true"]::before { content: '✓'; margin-right: 6px; }
.dz-menu-atalho { color: #9A9DA5; }
.dz-menu-item:hover .dz-menu-atalho { color: #FFFFFF; }
.dz-menu-rotulo { padding: 6px 10px 2px; font-size: 10.5px; color: #9A9DA5; text-transform: uppercase; letter-spacing: .05em; }
.dz-menu-divisoria { height: 1px; background: #3A3C42; margin: 4px 2px; }
.dz-barra {
  display: flex; align-items: center; gap: 2px; padding: 4px 6px; flex-wrap: wrap;
  background: #2B2D31; border-bottom: 1px solid #3A3C42;
}
.dz-barra-rotulo { padding: 0 6px; color: #C7C9CE; font-size: 12px; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dz-centro { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.dz-separador { width: 1px; align-self: stretch; background: #3A3C42; margin: 2px 6px; }
.dz-bt {
  height: 28px; min-width: 28px; padding: 0 6px; border-radius: 4px; border: none;
  background: none; color: #E6E6E6; cursor: pointer;
  display: inline-flex; align-items: center; justify-content: center; gap: 5px; font-size: 12px;
}
.dz-bt:hover { background: #3A3C42; }
.dz-bt[aria-pressed="true"] { background: #3D6FE0; color: #FFFFFF; }
.dz-bt-largo { width: 100%; justify-content: flex-start; margin-top: 4px; color: #C7C9CE; }
.dz-bt:disabled { color: #6B6E76; cursor: default; background: none; }
.dz-corpo { flex: 1; min-height: 0; display: flex; }
.dz-esquerda, .dz-direita {
  background: #2B2D31; overflow-y: auto; flex: none;
}
.dz-esquerda { width: 200px; border-right: 1px solid #3A3C42; }
.dz-direita { width: 252px; border-left: 1px solid #3A3C42; }
.dz-secao { padding: 8px 10px; border-bottom: 1px solid #3A3C42; }
.dz-secao-titulo {
  display: flex; align-items: center; justify-content: space-between;
  font-size: 10.5px; text-transform: uppercase; letter-spacing: .06em; color: #9A9DA5; margin-bottom: 6px;
}
.dz-lista-item {
  display: flex; align-items: center; gap: 6px; width: 100%; text-align: left;
  padding: 4px 6px; border-radius: 4px; border: none; background: none; color: #E6E6E6;
  cursor: pointer; font-size: 12px;
}
.dz-lista-item:hover { background: #35373C; }
.dz-lista-item[aria-current="true"], .dz-lista-item[aria-selected="true"] { background: #3D6FE0; color: #FFFFFF; }
.dz-mesa {
  flex: 1; min-width: 0; overflow: auto; background: #1A1B1E; position: relative;
  display: flex; align-items: flex-start; padding: 28px;
}
/* A letra da prancha é desenho, e não texto da página: Shift + clique soma um
   objeto à seleção, e o navegador, sem isto, pinta por cima da peça a faixa
   de texto entre um clique e outro. O texto se escreve no painel. */
.dz-mesa { user-select: none; -webkit-user-select: none; }
.dz-mesa:focus { outline: none; }
.dz-mesa:focus-visible { box-shadow: inset 0 0 0 1px rgba(61, 111, 224, .55); }
.dz-prancha-nome { position: absolute; font-size: 11px; color: #9A9DA5; }
.dz-prancha { position: relative; box-shadow: 0 2px 12px rgba(0,0,0,.5); overflow: hidden; flex: none; }
.dz-objeto { position: absolute; }
.dz-objeto-texto { white-space: pre; }
.dz-objeto[data-selecionado="true"] { outline: 1.5px solid #3D6FE0; outline-offset: 1px; }
.dz-foto { display: flex; align-items: center; justify-content: center; }
.dz-abas { display: flex; border-bottom: 1px solid #3A3C42; }
.dz-aba {
  flex: 1; padding: 8px 4px; background: none; border: none; color: #C7C9CE; cursor: pointer;
  font-size: 12px; border-bottom: 2px solid transparent;
}
.dz-aba[aria-selected="true"] { color: #FFFFFF; border-bottom-color: #3D6FE0; }
.dz-campos { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.dz-campos-hsl { grid-template-columns: 1fr 1fr 1fr; }
.dz-campo { display: flex; flex-direction: column; gap: 3px; font-size: 11px; color: #9A9DA5; }
.dz-campo-largo { grid-column: 1 / -1; }
.dz-entrada {
  width: 100%; background: #1E1F22; color: #E6E6E6; border: 1px solid #4A4D55;
  border-radius: 4px; padding: 4px 6px; font-size: 12px; font-family: inherit;
}
.dz-entrada:focus { outline: none; border-color: #3D6FE0; }
.dz-entrada-cor { width: 30px; height: 26px; padding: 0; border: 1px solid #4A4D55; border-radius: 4px; background: none; }
.dz-linha-cor { display: flex; gap: 6px; align-items: center; }
.dz-segmentos { display: flex; gap: 2px; }
.dz-nota { font-size: 11.5px; color: #C7C9CE; line-height: 1.45; }
.dz-aviso { font-size: 11.5px; color: #F2C14E; line-height: 1.45; }
.dz-amostra { width: 22px; height: 22px; border-radius: 4px; border: 1px solid #4A4D55; flex: none; }
.dz-cor { border: 1px solid #3A3C42; border-radius: 6px; padding: 8px; display: flex; flex-direction: column; gap: 6px; margin-bottom: 8px; }
.dz-cor-cabeca { display: flex; align-items: center; gap: 8px; font-weight: 600; color: #FFFFFF; }
.dz-medida { font-size: 22px; font-weight: 700; color: #FFFFFF; font-variant-numeric: tabular-nums; }
/* Centrada pela margem, e não por justify-content: com zoom de 400% ou 800% a
   prancha passa da mesa, e o que o centro empurrasse para a esquerda ficaria
   fora do alcance da rolagem — a borda esquerda da peça, inalcançável. A
   margem automática vira zero quando não cabe, e a rolagem começa nela. */
.dz-prancha-e-guias { position: relative; flex: none; margin: 0 auto; }
.dz-guias { position: absolute; left: 0; top: 0; overflow: visible; }
.dz-linhas-guia { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
.dz-gestos { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: all; touch-action: none; }
.dz-mesa[data-ferramenta="mao"] { cursor: grab; }
.dz-mesa[data-ferramenta="zoom"] .dz-gestos { cursor: zoom-in; }
.dz-mesa[data-ferramenta="lapis"] .dz-gestos, .dz-mesa[data-ferramenta="pincel"] .dz-gestos,
.dz-mesa[data-ferramenta="linha"] .dz-gestos { cursor: crosshair; }
.dz-mesa[data-ferramenta="borracha"] .dz-gestos { cursor: cell; }
.dz-mesa[data-ferramenta="prancheta"] .dz-gestos { cursor: nwse-resize; }
.dz-como { color: #A6A8AF; font-size: 11.5px; padding: 0 6px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.dz-guias-lista { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.dz-guias-lista button { font-size: 11px; }
.dz-laco {
  position: absolute; pointer-events: none;
  border: 1px solid #3D6FE0; background: rgba(61, 111, 224, .14);
}
.dz-recado { padding: 8px 10px; border-bottom: 1px solid #3A3C42; margin: 0; }
.dz-caixa { flex-direction: row; align-items: center; gap: 6px; color: #C7C9CE; }
.dz-tamanhos { display: flex; align-items: flex-end; gap: 14px; flex-wrap: wrap; margin-bottom: 8px; }
.dz-tamanho { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 11px; color: #9A9DA5; }
.dz-status {
  height: 24px; flex: none; display: flex; align-items: center; gap: 14px; padding: 0 10px;
  background: #2B2D31; border-top: 1px solid #3A3C42; color: #9A9DA5; font-size: 11px;
  white-space: nowrap; overflow: hidden;
}
@media (max-width: 767px) {
  .dz-corpo { flex-direction: column; overflow-y: auto; }
  .dz-corpo > .cr-paleta { order: -2; }
  .dz-corpo > .cr-paleta { width: auto; flex-wrap: nowrap; overflow-x: auto; overflow-y: hidden; border-right: none; border-bottom: 1px solid #3A3C42; }
  .dz-corpo .cr-paleta-divisoria { flex-basis: auto; width: 1px; height: auto; margin: 2px 3px; }
  .dz-corpo .cr-ferramenta { flex: none; }
  .dz-corpo .cr-cores { display: none; }
  .dz-centro { flex: none; order: -1; }
  .dz-mesa { flex: none; height: 56vh; padding: 22px; }
  .dz-esquerda, .dz-direita { width: auto; border: none; border-top: 1px solid #3A3C42; overflow: visible; }
  .dz-titulo-arquivo { display: none; }
}
${CSS_DA_SUITE_DE_CRIACAO}
${CSS_DO_SELETOR_DE_FONTE}
`;

/* ── O desenho de uma prancha ─────────────────────────────────────────────── */

export type Visao = 'normal' | 'deuteranopia' | 'cinza';

const MOTIVO = { fogueira: Flame, barracas: Tent, trilha: Mountain, piscina: Waves } as const;

const MATRIZ_SVG = [
  ...MATRIZ_DA_DEUTERANOPIA.flatMap(l => [...l, 0, 0]),
  0, 0, 0, 1, 0,
].join(' ');

/**
 * O filtro da deuteranopia, uma vez por página.
 *
 * É a mesma matriz que `comoDeuteranope` usa na conta, e o `feColorMatrix`
 * trabalha em luz linear por padrão — que é onde a matriz foi escrita.
 */
export function FiltrosDeVisao() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="dz-deuteranopia"><feColorMatrix type="matrix" values={MATRIZ_SVG} /></filter>
    </svg>
  );
}

const filtroDe = (v: Visao) =>
  v === 'deuteranopia' ? 'url(#dz-deuteranopia)' : v === 'cinza' ? 'grayscale(1)' : undefined;

export interface PropsDoDesenho {
  prancha: Prancha;
  escala?: number;
  selecionados?: string[];
  visao?: Visao;
  prova?: boolean;
  /** Apertar um objeto. Sem ele, o desenho é só de olhar. */
  aoApertar?: (id: string, e: React.PointerEvent) => void;
  /** Apertar o vazio da prancha, com o ponto em pixels da prancha. */
  aoApertarVazio?: (x: number, y: number, e: React.PointerEvent) => void;
  rotulo?: string;
}

/**
 * A forma recém-criada levada a uma caixa, enquanto o arrasto a desenha. O
 * triângulo se refaz dentro da caixa, com a ponta no meio de cima; o texto só
 * ganha largura, porque a altura dele sai das linhas.
 */
function formaNaCaixa(o: Objeto, c: { x: number; y: number; largura: number; altura: number }, vertices: FormaDeVertices = 'triangulo'): Objeto {
  if (o.tipo === 'texto') return { ...o, x: c.x, y: c.y, largura: Math.max(c.largura, 20) };
  if (o.tipo === 'caminho') return comCaixaRefeita<Caminho>({ ...o, contornos: [contornoNaCaixa(vertices, c)] });
  if (o.tipo === 'retangulo' || o.tipo === 'elipse') return { ...o, ...c };
  return o;
}

/** Quantos pixels de tela em volta de um traço ainda contam como clique nele. */
const ALCANCE_DO_TRACO = 10;

/**
 * Uma prancha desenhada, sem estado nenhum.
 *
 * Serve ao editor e à tela de análise, que é da plataforma: a peça que a
 * pessoa julga precisa ser desenhada pelo mesmo código que desenha a que ela
 * edita, senão "o título some na foto" seria verdade numa tela e não na outra.
 */
export function DesenhoDaPrancha({
  prancha: p, escala = 1, selecionados = [], visao = 'normal', prova = false,
  aoApertar, aoApertarVazio, rotulo,
}: PropsDoDesenho) {
  const cor = (hex: string) => (prova ? provaDeImpressao(hex) : hex);
  return (
    <div
      className="dz-prancha"
      role="img"
      aria-label={rotulo ?? `Prancha ${p.nome}`}
      style={{
        position: 'relative', overflow: 'hidden', flex: 'none',
        width: p.largura * escala, height: p.altura * escala, background: cor(p.fundo), filter: filtroDe(visao),
      }}
      onPointerDown={aoApertarVazio ? e => {
        if (e.target !== e.currentTarget) return;
        const r = e.currentTarget.getBoundingClientRect();
        aoApertarVazio((e.clientX - r.left) / escala, (e.clientY - r.top) / escala, e);
      } : undefined}
    >
      {p.objetos.map(o => (
        <DesenhoDoObjeto key={o.id} o={o} escala={escala} cor={cor}
          selecionado={selecionados.includes(o.id)} aoApertar={aoApertar} />
      ))}
    </div>
  );
}

function DesenhoDoObjeto({ o, escala: k, cor, selecionado, aoApertar, alvo }: {
  o: Objeto; escala: number; cor: (h: string) => string; selecionado: boolean;
  aoApertar?: (id: string, e: React.PointerEvent) => void;
  /** Quem o clique seleciona: o próprio objeto, ou o grupo em que ele está. */
  alvo?: string;
}) {
  const quem = alvo ?? o.id;
  /* O grupo não tem tinta: desenha os filhos, e o clique em qualquer um deles
     seleciona o grupo inteiro — que é o que um grupo é. Entrar nele para mexer
     num filho se faz pela lista de camadas. */
  if (o.tipo === 'grupo') {
    return (
      <>
        {o.filhos.map(f => (
          <DesenhoDoObjeto key={f.id} o={f} escala={k} cor={cor} selecionado={selecionado}
            aoApertar={aoApertar} alvo={quem} />
        ))}
      </>
    );
  }
  /* A posição vai inline, e não só na folha: a tela de análise é da
     plataforma e desenha a peça sem a folha do editor, e uma peça desenhada
     sem posição sai com todos os blocos empilhados um embaixo do outro. */
  const caixa: React.CSSProperties = {
    position: 'absolute', left: o.x * k, top: o.y * k, width: o.largura * k, height: alturaDe(o) * k,
    cursor: aoApertar ? 'pointer' : undefined,
  };
  const comum = {
    className: `dz-objeto${o.tipo === 'texto' ? ' dz-objeto-texto' : ''}${o.tipo === 'foto' ? ' dz-foto' : ''}`,
    'data-objeto': o.id,
    'data-selecionado': selecionado ? 'true' : undefined,
    role: aoApertar ? 'button' : undefined,
    'aria-label': aoApertar ? `Camada: ${o.nome}` : undefined,
    onPointerDown: aoApertar ? (e: React.PointerEvent) => { e.stopPropagation(); aoApertar(quem, e); } : undefined,
  };
  if (o.tipo === 'referencia' && o.imagem) {
    /* A foto do decalque: não recebe clique, como toda referência, e a
       opacidade é o filtro de transparência que deixa ver o desenho por cima. */
    return (
      <svg {...comum} style={{ ...caixa, pointerEvents: 'none' }} viewBox={`${o.x} ${o.y} ${o.largura} ${o.altura}`}
        preserveAspectRatio="none">
        <image href={o.imagem} x={o.x} y={o.y} width={o.largura} height={o.altura} opacity={o.opacidade}
          preserveAspectRatio="none" />
      </svg>
    );
  }
  if (o.tipo === 'caminho' || o.tipo === 'referencia') {
    /* O caminho se desenha num SVG do tamanho da caixa, com folga para o
       traço, e com as coordenadas da prancha no viewBox: os números do d são
       os mesmos que o arquivo exportado vai ter. */
    const traco = o.tipo === 'caminho' ? o.traco : null;
    /* A faixa de toque: uma linha de 2 px só se acerta com a mira de quem
       desenha. Um clique dois pixels ao lado da trilha caía na placa embaixo
       dela, e a espessura digitada em seguida engrossava a placa. Todo
       programa de desenho aceita o clique perto da linha; aqui é uma faixa de
       ALCANCE_DO_TRACO pixels de tela, qualquer que seja o zoom. */
    const toque = aoApertar && o.tipo === 'caminho' ? Math.max(traco?.espessura ?? 0, ALCANCE_DO_TRACO / k) : 0;
    const folga = Math.max(traco ? traco.espessura : 0, toque / 2);
    const [vx, vy, vl, va] = [o.x - folga, o.y - folga, o.largura + 2 * folga, o.altura + 2 * folga];
    return (
      <svg {...comum}
        style={{ ...caixa, left: vx * k, top: vy * k, width: vl * k, height: va * k, overflow: 'visible', pointerEvents: 'none' }}
        viewBox={`${vx} ${vy} ${Math.max(vl, 0.01)} ${Math.max(va, 0.01)}`} preserveAspectRatio="none">
        {toque > 0 && (
          <path d={dDosContornos(o.contornos)} data-toque="" fill="none" stroke="transparent" strokeWidth={toque}
            strokeLinecap="round" strokeLinejoin="round" style={{ pointerEvents: 'stroke' }}
            onPointerDown={comum.onPointerDown} />
        )}
        <path d={dDosContornos(o.contornos)} fillRule="evenodd"
          style={{ pointerEvents: aoApertar && o.tipo === 'caminho' ? 'visiblePainted' : 'none' }}
          onPointerDown={comum.onPointerDown}
          fill={o.tipo === 'referencia' ? '#1F2A24' : o.preenchimento ? cor(o.preenchimento) : 'none'}
          fillOpacity={o.tipo === 'referencia' ? o.opacidade : undefined}
          stroke={traco ? cor(traco.cor) : 'none'} strokeWidth={traco?.espessura}
          strokeLinecap={traco ? EXTREMIDADE_NO_SVG[traco.extremidade] as 'butt' | 'round' | 'square' : undefined}
          strokeLinejoin="round" />
      </svg>
    );
  }
  if (o.tipo === 'texto') {
    return (
      <div {...comum} style={{
        ...caixa, whiteSpace: 'pre', color: cor(o.cor), fontFamily: FAMILIAS[o.familia].pilha, fontWeight: o.peso,
        fontSize: o.corpo * k, lineHeight: `${alturaDaLinha(o) * k}px`,
        textAlign: o.alinhamento === 'esquerda' ? 'left' : o.alinhamento === 'direita' ? 'right' : 'center',
      }}>
        {linhasDoTexto(o).map((l, i) => <div key={i}>{l || ' '}</div>)}
      </div>
    );
  }
  if (o.tipo === 'foto' && o.resolucao) {
    return (
      <svg {...comum} style={{ ...caixa }} viewBox={`0 0 ${o.resolucao} ${o.resolucao}`} preserveAspectRatio="none"
        shapeRendering="crispEdges">
        {pontosDaFoto(o.resolucao, o.tons).map(([x, y, c], i) => <rect key={i} x={x} y={y} width={1} height={1} fill={cor(c)} />)}
      </svg>
    );
  }
  if (o.tipo === 'foto') {
    const Icone = MOTIVO[o.motivo];
    return (
      <div {...comum} style={{
        ...caixa, display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: `linear-gradient(180deg, ${cor(o.tons[0])}, ${cor(o.tons[1])})`,
      }}>
        <Icone style={{ width: 48 * k, height: 48 * k, color: 'rgba(255,255,255,.35)' }} aria-hidden="true" />
      </div>
    );
  }
  const traco = o.traco;
  return (
    <div {...comum} style={{
      ...caixa, background: cor(o.preenchimento), borderRadius: o.tipo === 'elipse' ? '50%' : 0,
      /* O traço centrado na borda, como no SVG: metade para fora, metade para
         dentro. Com border do CSS ele sairia todo para dentro, e a forma com
         traço grosso pareceria menor do que a medida diz. */
      boxShadow: traco ? `0 0 0 ${(traco.espessura / 2) * k}px ${cor(traco.cor)}, inset 0 0 0 ${(traco.espessura / 2) * k}px ${cor(traco.cor)}` : undefined,
    }} />
  );
}

/**
 * Os pontos de uma foto de baixa resolução: céu, sol e serra, com os dois tons
 * dela misturados.
 *
 * Determinística — a mesma foto desenha os mesmos pontos sempre —, e é um
 * desenho e não ruído: a lição manda ampliar e ver a borda da serra virar
 * escada, e borda de ruído não se distingue de escada nenhuma.
 */
function pontosDaFoto(n: number, [escuro, claro]: [string, string]): [number, number, string][] {
  const mistura = (t: number) => {
    const [a, b] = [hexToRgb(escuro)!, hexToRgb(claro)!];
    const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
    return `#${c(a.r, b.r)}${c(a.g, b.g)}${c(a.b, b.b)}`;
  };
  const pts: [number, number, string][] = [];
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const serra = n * 0.55 + Math.abs(((x / n) * 4) % 2 - 1) * n * 0.2;
      const sol = Math.hypot(x - n * 0.72, y - n * 0.28) < n * 0.12;
      const t = y > serra ? 0.15 : sol ? 1 : 0.55 + 0.4 * (1 - y / n);
      pts.push([x, y, mistura(t)]);
    }
  }
  return pts;
}

/* ── A janela ─────────────────────────────────────────────────────────────── */

export interface ArquivoExportado {
  nome: string;
  tipo: 'svg' | 'png';
  /** A prancha de onde ele saiu. */
  prancha: string;
  /** O texto do SVG. O PNG não guarda pixels: guarda a medida, que é o que a lição confere. */
  conteudo: string;
  largura: number;
  altura: number;
}

export interface PropsDoEditor {
  arte: Arte;
  mudar: (a: Arte) => void;
  /** A prancha à vista quando a janela abre. */
  pranchaInicial: string;
  nomeDoArquivo?: string;
  /**
   * O que a pessoa viu: `prova:<prancha>`, `visao:<modo>:<prancha>`,
   * `zoom:<fator>:<prancha>`, `tamanhos:<prancha>` ou `reabriu:<arquivo>:<prancha>`.
   */
  aoVer?: (chave: string) => void;
  /** Um texto que o medidor de contraste mediu. */
  aoMedir?: (prancha: string, texto: string) => void;
  /**
   * Para onde vai o que se exporta. Sem ele, Exportar continua no menu Arquivo
   * e avisa que não faz parte do exercício: o programa aparece inteiro, como
   * em `menusDeCriacao.ts`, e só age o que a lição tem para onde mandar.
   */
  aoExportar?: (arquivo: ArquivoExportado) => void;
  /** Os SVG que se podem reabrir, com o conteúdo de agora. */
  svgsParaReabrir?: { nome: string; conteudo: string }[];
  /** O recado que o programa dá quando um comando não pode agir. */
  aoAvisar?: (texto: string) => void;
  /** Quem lê o arquivo da fonte, para converter texto em curvas. */
  carregarFonte?: () => Promise<Font>;
  /**
   * Uma ferramenta que acabou de **fazer** alguma coisa: o nome dela, como a
   * coluna o escreve, sem o atalho. Escolher a ferramenta não avisa nada — o
   * aviso sai quando a forma nasce, o caminho gira, a borracha apaga. É o que
   * "demonstrar o uso" quer dizer, e é o laboratório que decide o que conta.
   */
  aoUsar?: (ferramenta: string) => void;
  /** Um atalho de teclado ou de mouse que acabou de agir, pelo nome com que se escreve: `Ctrl+Z`, `Shift+clique`. */
  aoAtalho?: (atalho: string) => void;
  /** Quem abre o rastreador de bitmap. Sem ele, Vetorizar bitmap avisa que não faz parte do exercício. */
  aoVetorizarBitmap?: () => void;
}

type Ferramenta = 'selecionar' | 'nos' | 'prancheta' | 'caneta' | 'curvatura' | 'lapis' | 'texto'
  | 'linha' | 'retangulo' | 'elipse' | 'triangulo' | 'poligono' | 'estrela' | 'pincel' | 'borracha'
  | 'tesoura' | 'girar' | 'refletir' | 'escala' | 'contaGotas' | 'mao' | 'zoom';

/** As ferramentas que se usam arrastando por cima da prancha, e não clicando numa peça. */
const DE_GESTO: ReadonlySet<Ferramenta> = new Set<Ferramenta>([
  'prancheta', 'lapis', 'linha', 'pincel', 'borracha', 'girar', 'refletir', 'escala', 'mao', 'zoom',
]);
/** As que fazem uma forma nova no aperto, e a fazem crescer no arrasto. */
const DE_FORMA: ReadonlySet<Ferramenta> = new Set<Ferramenta>(['texto', 'retangulo', 'elipse', 'triangulo', 'poligono', 'estrela']);
type Aba = 'propriedades' | 'cores' | 'medidor' | 'tamanhos';
type Menu = string | null;

/** O nó que a ferramenta de nós tem na mão: em que contorno, e qual. */
export interface NoEscolhido { c: number; n: number }

const fmt = (n: number, casas = 1) => n.toLocaleString('pt-BR', { maximumFractionDigits: casas, minimumFractionDigits: casas });

export const ZOOMS = [1, 2, 4, 8] as const;
/** Os três tamanhos em que um ícone se confere: o da barra de tarefas, o da lista, o do atalho. */
export const TAMANHOS_DO_ICONE = [64, 32, 16] as const;

const noDeCanto = (x: number, y: number): No => ({ x, y, entrada: null, saida: null, tipo: 'canto' });

export function EditorDeDesign({
  arte, mudar, pranchaInicial, nomeDoArquivo = 'Arquivo do clube', aoVer, aoMedir,
  aoExportar, svgsParaReabrir, aoAvisar, carregarFonte: lerFonte = carregarFonte, aoUsar, aoAtalho, aoVetorizarBitmap,
}: PropsDoEditor) {
  const [ativa, setAtiva] = useState(pranchaInicial);
  const [selecao, setSelecao] = useState<string[]>([]);
  const [ferramenta, setFerramenta] = useState<Ferramenta>('selecionar');
  const [aba, setAba] = useState<Aba>('propriedades');
  const [medidorAberto, setMedidorAberto] = useState(false);
  const [tamanhosAbertos, setTamanhosAbertos] = useState(false);
  const [menu, setMenu] = useState<Menu>(null);
  const [visao, setVisao] = useState<Visao>('normal');
  const [prova, setProva] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [reguas, setReguas] = useState(true);
  const [estilo, setEstilo] = useState<EstiloCopiado | null>(null);
  /* A área de transferência é do programa, e não do sistema: guarda objetos,
     e não texto. Mora no editor e vale entre pranchas — é por ela que a
     assinatura de uma marca chega às peças em que ela é aplicada. */
  const [copiados, setCopiados] = useState<{ de: string; objetos: Objeto[] } | null>(null);
  const [desfazer, setDesfazer] = useState<Arte[]>([]);
  const [refazer, setRefazer] = useState<Arte[]>([]);
  const [escala, setEscala] = useState(1);
  const [noEscolhido, setNoEscolhido] = useState<NoEscolhido | null>(null);
  const [rascunho, setRascunho] = useState<Contorno | null>(null);
  const [recado, setRecado] = useState('');
  /* Segurar o Espaço põe a mão na tela sem trocar de ferramenta, como em
     todo programa de desenho: solta o Espaço, volta a que estava. */
  const [maoTemporaria, setMaoTemporaria] = useState(false);
  const [mostrarGuias, setMostrarGuias] = useState(true);
  /* A suavização do lápis e do pincel, em pixels de tela: quanto mais alta,
     mais o traço fica liso e menos segue cada tremidinha da mão. */
  const [suavizacao, setSuavizacao] = useState(2);
  const [guiasTravadas, setGuiasTravadas] = useState(false);
  /* O risco que o lápis, o pincel, a linha e a borracha vão deixando, antes
     de virar caminho ao soltar. */
  const [risco, setRisco] = useState<Ponto[] | null>(null);
  /* A guia que está sendo puxada: de onde ela veio e onde está agora. */
  const [guiaNaMao, setGuiaNaMao] = useState<{ eixo: 'x' | 'y'; valor: number; indice: number | null; fora: boolean } | null>(null);
  const gesto = useRef<{
    ferramenta: Ferramenta; origem: Arte; moveu: boolean; cx: number; cy: number;
    centro?: Ponto; angulo?: number; distancia?: number; pontos: Ponto[]; rolagem?: { x: number; y: number };
    temporaria: boolean;
  } | null>(null);
  const mesaRef = useRef<HTMLDivElement>(null);
  const pranchaRef = useRef<HTMLDivElement>(null);
  /* O laço de seleção: o retângulo que o arrasto no vazio desenha. A caixa
     mora no estado, para se desenhar; o resto mora na ref, que o `mover` lê
     sem esperar a próxima renderização. */
  const [laco, setLaco] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const lacoAgora = useRef<{ x0: number; y0: number; cx: number; cy: number; base: string[]; moveu: boolean } | null>(null);
  const arraste = useRef<{ x: number; y: number; origem: Arte; moveu: boolean; id: string } | null>(null);
  const arrasteDoNo = useRef<{ alvo: 'no' | 'entrada' | 'saida'; origem: Arte; moveu: boolean } | null>(null);
  const arrasteDaCaneta = useRef<number | null>(null);
  /* O arquivo de agora, para o que termina depois de esperar: a conversão em
     curvas espera a fonte chegar, e o `arte` da closure seria o de antes. */
  const arteAgora = useRef(arte);
  arteAgora.current = arte;

  const k = escala * zoom;
  const p = umaPrancha(arte, ativa) ?? arte.pranchas[0];
  const selecionados = useMemo(
    () => selecao.map(id => umObjeto(p, id)).filter((o): o is Objeto => !!o),
    [selecao, p],
  );
  const caminhoNaMao = (ferramenta === 'nos' || ferramenta === 'tesoura') && selecionados.length === 1 && selecionados[0].tipo === 'caminho'
    ? selecionados[0] : null;

  /* A seleção é podada contra a prancha à vista: o id de um objeto excluído
     continuaria lá, e o comando seguinte agiria sobre o que ninguém vê. É a
     regra de selecao.ts do Explorador. */
  useEffect(() => {
    setSelecao(s => s.filter(id => umObjeto(p, id)));
  }, [p]);

  /* O nó escolhido é do caminho escolhido: trocar de caminho, ou de
     ferramenta, solta o nó. */
  useEffect(() => { setNoEscolhido(null); }, [caminhoNaMao?.id, ferramenta]);

  /* A prancha cabe na mesa: a escala sai da largura dela, e o navegador sem
     ResizeObserver — o de teste — desenha em tamanho natural. */
  useEffect(() => {
    const mesa = mesaRef.current;
    if (!mesa || typeof ResizeObserver === 'undefined') return;
    const medir = () => {
      const largura = mesa.clientWidth - 56;
      const altura = mesa.clientHeight - 56;
      setEscala(Math.max(0.3, Math.min(1, largura / p.largura, altura > 200 ? altura / p.altura : 1)));
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(mesa);
    return () => ro.disconnect();
  }, [p.largura, p.altura]);

  /* Os avisos ao laboratório vão por ref: quem os passa costuma passar uma
     função nova a cada desenho, e com ela na lista de dependências o efeito
     correria a cada desenho — avisando de novo o que já avisou. */
  const avisos = useRef({ aoVer, aoMedir, aoAvisar, aoUsar, aoAtalho });
  avisos.current = { aoVer, aoMedir, aoAvisar, aoUsar, aoAtalho };

  const avisar = (texto: string) => {
    setRecado(texto);
    avisos.current.aoAvisar?.(texto);
  };
  const usou = (nome: string) => avisos.current.aoUsar?.(nome);
  const atalho = (nome: string) => avisos.current.aoAtalho?.(nome);

  const efetiva: Ferramenta = maoTemporaria ? 'mao' : ferramenta;
  const guias = p.guias ?? SEM_GUIAS;
  /* As guias só puxam quando estão à vista: guia escondida que continuasse
     encaixando faria a forma pular para uma linha que ninguém vê. */
  const guiasQueEncaixam = mostrarGuias ? guias : SEM_GUIAS;
  const tolerancia = 6 / k;

  useEffect(() => {
    if (prova) avisos.current.aoVer?.(`prova:${p.id}`);
    if (visao !== 'normal') avisos.current.aoVer?.(`visao:${visao}:${p.id}`);
    if (zoom > 1) avisos.current.aoVer?.(`zoom:${zoom}:${p.id}`);
  }, [prova, visao, zoom, p.id]);

  useEffect(() => {
    if (tamanhosAbertos && aba === 'tamanhos') avisos.current.aoVer?.(`tamanhos:${p.id}`);
  }, [tamanhosAbertos, aba, p.id]);

  const textoSelecionado = selecionados.length === 1 && selecionados[0].tipo === 'texto' ? selecionados[0] : null;
  const idMedido = medidorAberto && aba === 'medidor' ? textoSelecionado?.id : undefined;
  useEffect(() => {
    if (idMedido) avisos.current.aoMedir?.(p.id, idMedido);
  }, [idMedido, p.id]);

  /* ── Os comandos ── */

  const aplicar = (nova: Arte, origem: Arte = arte) => {
    setDesfazer(h => [...h.slice(-49), origem]);
    setRefazer([]);
    setRecado('');
    mudar(nova);
  };
  const naPrancha = (f: (q: Prancha) => Prancha) => aplicar(mudarPrancha(arte, p.id, f));
  const nosSelecionados = (f: (o: Objeto) => Objeto) => naPrancha(q => mudarObjetos(q, selecao, f));

  const voltar = () => {
    const anterior = desfazer[desfazer.length - 1];
    if (!anterior) return;
    setDesfazer(h => h.slice(0, -1));
    setRefazer(r => [...r, arte]);
    mudar(anterior);
  };
  const avancar = () => {
    const proximo = refazer[refazer.length - 1];
    if (!proximo) return;
    setRefazer(r => r.slice(0, -1));
    setDesfazer(h => [...h, arte]);
    mudar(proximo);
  };

  const converterEmCurvas = async () => {
    if (selecionados.length === 0) { avisar('Selecione o que converter.'); return; }
    const textosNaSelecao = selecionados.filter((o): o is Texto => o.tipo === 'texto');
    const semArquivo = textosNaSelecao.find(t => !podeConverter(t));
    if (semArquivo) {
      avisar(`O arquivo da fonte ${semArquivo.familia} não está neste computador, e converter precisa do desenho das letras. A fonte instalada aqui é a ${FAMILIA_CONVERTIVEL}.`);
      return;
    }
    if (selecionados.some(o => o.tipo === 'foto' || o.tipo === 'referencia' || o.tipo === 'grupo')) {
      avisar('Imagem e grupo não se convertem em curvas: só forma e texto.');
      return;
    }
    let fonte: Font | null = null;
    if (textosNaSelecao.length > 0) {
      try { fonte = await lerFonte(); } catch { avisar('O arquivo da fonte não carregou. Tente de novo.'); return; }
    }
    const ids = selecionados.map(o => o.id);
    const agora = arteAgora.current;
    aplicar(mudarPrancha(agora, p.id, q => mudarObjetos(q, ids, o => (
      o.tipo === 'texto' ? textoEmCaminho(fonte!, o) : emCaminho(o) ?? o
    ))), agora);
    usou('Converter em curvas');
  };

  const comandos = {
    alinhar: (b: Borda) => { if (selecao.length > 0) { naPrancha(q => alinhar(q, selecao, b)); usou('Alinhar'); } },
    distribuir: (eixo: 'vertical' | 'horizontal') => {
      if (selecao.length >= 3) { naPrancha(q => distribuir(q, selecao, eixo)); usou('Distribuir'); }
    },
    copiarEstilo: () => { if (selecionados.length === 1) setEstilo(copiarEstilo(selecionados[0])); },
    colarEstilo: () => { if (estilo && selecao.length > 0) { naPrancha(q => colarEstilo(q, selecao, estilo)); usou('Copiar estilo'); } },
    excluir: () => { if (selecao.length > 0) { naPrancha(q => excluir(q, selecao)); setSelecao([]); } },
    frente: () => { if (selecao.length === 1) { naPrancha(q => mudarOrdem(q, selecao[0], 'frente')); usou('Organizar'); } },
    tras: () => { if (selecao.length === 1) { naPrancha(q => mudarOrdem(q, selecao[0], 'tras')); usou('Organizar'); } },
    duplicarPrancha: () => {
      const nova = duplicarPrancha(arte, p.id);
      aplicar(nova);
      setAtiva(nova.pranchas[nova.pranchas.findIndex(x => x.id === p.id) + 1].id);
      setSelecao([]);
    },
    tudo: () => setSelecao(p.objetos.filter(o => o.tipo !== 'referencia').map(o => o.id)),
    copiar: () => {
      const topo = p.objetos.filter(o => selecao.includes(o.id) && o.tipo !== 'referencia');
      const soltos = selecionados.filter(o => o.tipo !== 'referencia' && !topo.some(t => t.id === o.id));
      const os = [...topo, ...soltos];
      if (os.length === 0) { avisar('Selecione o que copiar.'); return; }
      setCopiados({ de: p.id, objetos: os });
    },
    /* Recortar e colar devolve a peça ao mesmo lugar, como em todo editor:
       o deslocamento do colar existe para a cópia não cair em cima da
       original, e depois de recortar não há original nenhuma. */
    recortar: () => {
      const os = p.objetos.filter(o => selecao.includes(o.id) && o.tipo !== 'referencia');
      if (os.length === 0) { avisar('Selecione o que recortar.'); return; }
      setCopiados({ de: '', objetos: os });
      naPrancha(q => excluir(q, os.map(o => o.id)));
      setSelecao([]);
    },
    /* Colar na mesma prancha desloca a cópia, para ela não cair em cima da
       original e parecer que nada aconteceu; em outra prancha, ela cai no
       mesmo lugar, que é o que se quer quando a peça tem o mesmo tamanho.
       E o segundo Ctrl+V desce mais doze: colar três vezes empilhava as três
       cópias no mesmo ponto, a tela mostrava uma só, e a página dos usos
       incorretos do manual pedia três lado a lado. */
    colar: (origem = copiados) => {
      if (!origem) { avisar('Nada copiado ainda.'); return; }
      const copias = copiasParaColar(arte, origem.objetos);
      const caiEmCima = (d: number) => copias.some(n => p.objetos.some(o => {
        const [a, b] = [caixaDe(o), caixaDe(n)];
        return a.x === b.x + d && a.y === b.y + d && a.largura === b.largura && a.altura === b.altura;
      }));
      let desloca = 0;
      while (caiEmCima(desloca) && desloca < 12 * 50) desloca += 12;
      const novos = copias.map(o => moverObjeto(o, desloca, desloca));
      naPrancha(q => ({ ...q, objetos: [...q.objetos, ...novos] }));
      setSelecao(novos.map(o => o.id));
    },
    duplicar: () => {
      const os = p.objetos.filter(o => selecao.includes(o.id) && o.tipo !== 'referencia');
      if (os.length === 0) { avisar('Selecione o que duplicar.'); return; }
      comandos.colar({ de: p.id, objetos: os });
    },
    novaPrancha: () => {
      const nova = novaPrancha(arte, p.id);
      aplicar(nova);
      setAtiva(nova.pranchas[nova.pranchas.findIndex(x => x.id === p.id) + 1].id);
      setSelecao([]);
    },
    combinar: (op: Booleana) => {
      if (selecao.length < 2) { avisar('Selecione duas formas ou mais para combinar.'); return; }
      const q = combinar(p, selecao, op);
      if (q === p) { avisar('Só formas do mesmo nível se combinam: texto, imagem e grupo não entram.'); return; }
      naPrancha(() => q);
      setSelecao(selecao.filter(id => umObjeto(q, id)));
      usou(NOME_DA_BOOLEANA[op]);
    },
    agrupar: () => {
      if (selecao.length < 2) { avisar('Selecione dois objetos ou mais para agrupar.'); return; }
      const id = idNovo(arte, 'grupo');
      const q = agrupar(p, selecao, id);
      if (!umObjeto(q, id)) { avisar('Só objetos do mesmo nível entram no mesmo grupo.'); return; }
      naPrancha(() => q);
      setSelecao([id]);
      usou('Agrupar');
    },
    desagrupar: () => {
      const g = selecionados.length === 1 && selecionados[0].tipo === 'grupo' ? selecionados[0] : null;
      if (!g) { avisar('Selecione um grupo para desagrupar.'); return; }
      naPrancha(q => desagrupar(q, g.id));
      setSelecao(g.filhos.map(f => f.id));
      usou('Desagrupar');
    },
    exportar: (tipo: 'svg' | 'png') => {
      if (!aoExportar) return;
      const base = p.nome.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      aoExportar({
        nome: `${base}.${tipo}`, tipo, prancha: p.id,
        conteudo: tipo === 'svg' ? svgDaPrancha(p) : '', largura: p.largura, altura: p.altura,
      });
      usou('Exportar');
    },
    simplificar: () => {
      const cs = selecionados.filter((o): o is Caminho => o.tipo === 'caminho');
      if (cs.length === 0) { avisar('Selecione um caminho para simplificar.'); return; }
      let mudou = false;
      const ids = cs.map(c => c.id);
      naPrancha(q => mudarObjetos(q, ids, o => {
        if (o.tipo !== 'caminho') return o;
        /* A mesma suavização da barra do lápis: quem riscou tremido e quer
           alisar depois mexe no mesmo controle. */
        const contornos = o.contornos.map(c => simplificarContorno(c, Math.max(2, suavizacao) / k));
        if (contornos.every((c, i) => c === o.contornos[i])) return o;
        mudou = true;
        return comCaixaRefeita<Caminho>({ ...o, contornos });
      }));
      if (mudou) usou('Simplificar');
      else avisar('Este caminho não tem nós sobrando.');
    },
    reabrir: (arquivo: { nome: string; conteudo: string }) => {
      const lida = pranchaDoSvg(arquivo.conteudo, p);
      if ('erro' in lida) { avisar(lida.erro); return; }
      naPrancha(() => lida.prancha);
      setSelecao([]);
      avisos.current.aoVer?.(`reabriu:${arquivo.nome}:${p.id}`);
    },
  };

  /**
   * A forma nasce no aperto e cresce com o arrasto, como em todo programa de
   * desenho; o clique sem arrasto deixa o tamanho padrão. O arrasto inteiro
   * é um passo só no Ctrl+Z: o aperto já guardou o antes, e o resto é a mesma
   * forma mudando de tamanho.
   */
  const criacao = useRef<{
    id: string; x0: number; y0: number; cx: number; cy: number; depois: Arte; vertices: FormaDeVertices; nome: string;
  } | null>(null);

  const NOME_DA_FORMA: Partial<Record<Ferramenta, string>> = {
    texto: 'Texto', retangulo: 'Retângulo', elipse: 'Elipse', triangulo: 'Triângulo', poligono: 'Polígono', estrela: 'Estrela',
  };

  const criar = (x: number, y: number, e?: React.PointerEvent) => {
    const ponto = encaixarPonto({ x: Math.round(x), y: Math.round(y) }, guiasQueEncaixam, tolerancia);
    const [px, py] = [ponto.x, ponto.y];
    const id = idNovo(arte, ferramenta === 'texto' ? 'texto' : 'forma');
    const vertices: FormaDeVertices = ferramenta === 'poligono' ? 'poligono' : ferramenta === 'estrela' ? 'estrela' : 'triangulo';
    const nome = NOME_DA_FORMA[ferramenta] ?? 'Retângulo';
    const novo: Objeto = ferramenta === 'texto'
      ? {
        id, nome: 'Texto', tipo: 'texto', texto: 'Texto', x: px, y: py, largura: 200,
        familia: 'Arial', peso: 400, corpo: 16, entrelinha: 1.4, cor: '#1F2A24', alinhamento: 'esquerda',
      }
      : ferramenta === 'elipse'
        ? { id, nome: 'Elipse', tipo: 'elipse', x: px, y: py, largura: 100, altura: 100, preenchimento: '#D9D9D9' }
        : ferramenta === 'triangulo' || ferramenta === 'poligono' || ferramenta === 'estrela'
          ? comCaixaRefeita<Caminho>({
            id, nome, tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0,
            contornos: [contornoNaCaixa(vertices, { x: px, y: py, largura: 100, altura: 100 })],
            preenchimento: '#D9D9D9', traco: null,
          })
          : { id, nome: 'Retângulo', tipo: 'retangulo', x: px, y: py, largura: 120, altura: 60, preenchimento: '#D9D9D9' };
    const depois = mudarPrancha(arte, p.id, q => ({ ...q, objetos: [...q.objetos, novo] }));
    aplicar(depois);
    setSelecao([id]);
    setFerramenta('selecionar');
    setAba('propriedades');
    usou(nome);
    if (e) {
      criacao.current = { id, x0: px, y0: py, cx: e.clientX, cy: e.clientY, depois, vertices, nome };
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }
  };

  const crescer = (e: React.PointerEvent) => {
    const c = criacao.current;
    if (!c) return false;
    let dx = (e.clientX - c.cx) / k;
    let dy = (e.clientY - c.cy) / k;
    if (Math.abs(dx) + Math.abs(dy) < 3) return true;
    /* Shift mantém a proporção, que é o que faz o círculo sair redondo. */
    if (e.shiftKey) {
      const m = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * m; dy = Math.sign(dy || 1) * m;
      atalho('Shift+arraste');
    } else {
      /* O canto que o arrasto leva encaixa na guia; com Shift, não, senão a
         proporção que a pessoa pediu se perderia no último pixel. */
      dx = encaixar(c.x0 + dx, guiasQueEncaixam.x, tolerancia) - c.x0;
      dy = encaixar(c.y0 + dy, guiasQueEncaixam.y, tolerancia) - c.y0;
    }
    const caixa = {
      x: Math.round(Math.min(c.x0, c.x0 + dx)), y: Math.round(Math.min(c.y0, c.y0 + dy)),
      largura: Math.max(1, Math.round(Math.abs(dx))), altura: Math.max(1, Math.round(Math.abs(dy))),
    };
    mudar(mudarPrancha(c.depois, p.id, q => mudarObjetos(q, [c.id], o => formaNaCaixa(o, caixa, c.vertices))));
    return true;
  };

  /* ── A caneta ── */

  /**
   * Terminar o caminho da caneta. Fechado ganha preenchimento; aberto, não —
   * preencher um caminho aberto fecharia a forma por uma reta que ninguém
   * desenhou.
   */
  const terminarRascunho = (fechar: boolean) => {
    if (!rascunho || rascunho.nos.length < 2) { setRascunho(null); return; }
    const contorno = { ...rascunho, fechado: fechar && rascunho.nos.length >= 3 };
    const id = idNovo(arte, 'caminho');
    const novo = comCaixaRefeita<Caminho>({
      id, nome: 'Caminho', tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0, contornos: [contorno],
      preenchimento: contorno.fechado ? '#D9D9D9' : null,
      traco: { cor: '#1F2A24', espessura: 2, extremidade: 'reta' },
    });
    naPrancha(q => ({ ...q, objetos: [...q.objetos, novo] }));
    setRascunho(null);
    setSelecao([id]);
    usou(ferramenta === 'curvatura' ? 'Curvatura' : 'Caneta');
    setFerramenta('selecionar');
  };

  const pontoDoPonteiro = (e: React.PointerEvent): Ponto => {
    const r = (e.currentTarget as Element).getBoundingClientRect();
    return { x: Math.round((e.clientX - r.left) / k), y: Math.round((e.clientY - r.top) / k) };
  };
  /* O ponto na prancha, medido pela caixa dela e não de quem recebeu o
     evento: o arrasto capturado chega à mesa, que tem outra origem. */
  const pontoNaPrancha = (e: { clientX: number; clientY: number }): Ponto => {
    const r = pranchaRef.current?.getBoundingClientRect();
    return r ? { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k } : { x: 0, y: 0 };
  };

  /**
   * A curvatura: cada clique põe um ponto por onde a linha passa, e o
   * programa decide as alças. Fecha no clique sobre o primeiro, como a caneta.
   */
  const curvaturaApertou = (e: React.PointerEvent) => {
    const { x, y } = encaixarPonto(pontoDoPonteiro(e), guiasQueEncaixam, tolerancia);
    const pontos = rascunho?.nos.map(n => ({ x: n.x, y: n.y })) ?? [];
    if (pontos.length >= 3 && Math.hypot(pontos[0].x - x, pontos[0].y - y) <= 8 / k) {
      const fechado = suavizar(pontos, true);
      const id = idNovo(arte, 'caminho');
      const novo = comCaixaRefeita<Caminho>({
        id, nome: 'Caminho', tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0, contornos: [fechado],
        preenchimento: '#D9D9D9', traco: { cor: '#1F2A24', espessura: 2, extremidade: 'reta' },
      });
      naPrancha(q => ({ ...q, objetos: [...q.objetos, novo] }));
      setRascunho(null);
      setSelecao([id]);
      usou('Curvatura');
      setFerramenta('selecionar');
      return;
    }
    setRascunho(suavizar([...pontos, { x, y }], false));
  };

  const canetaApertou = (e: React.PointerEvent) => {
    if (ferramenta === 'curvatura') { curvaturaApertou(e); return; }
    const { x, y } = encaixarPonto(pontoDoPonteiro(e), guiasQueEncaixam, tolerancia);
    if (!rascunho) {
      setRascunho({ nos: [noDeCanto(x, y)], fechado: false });
      arrasteDaCaneta.current = 0;
      return;
    }
    const primeiro = rascunho.nos[0];
    if (rascunho.nos.length >= 3 && Math.hypot(primeiro.x - x, primeiro.y - y) <= 8 / k) {
      terminarRascunho(true);
      return;
    }
    setRascunho({ ...rascunho, nos: [...rascunho.nos, noDeCanto(x, y)] });
    arrasteDaCaneta.current = rascunho.nos.length;
  };

  /* Arrastar ao pôr o nó puxa as alças: a de saída vai para onde o ponteiro
     está, e a de entrada para o lado oposto — é o gesto da caneta em todo
     editor vetorial, e é o que faz a curva sair suave em vez de quina. */
  const canetaArrastou = (e: React.PointerEvent) => {
    const i = arrasteDaCaneta.current;
    if (i === null || !rascunho) return;
    const { x, y } = pontoDoPonteiro(e);
    const n = rascunho.nos[i];
    if (!n || Math.hypot(x - n.x, y - n.y) < 2) return;
    const nos = rascunho.nos.map((m, j) => (j !== i ? m : {
      ...m, tipo: 'suave' as const, saida: { x, y }, entrada: { x: 2 * m.x - x, y: 2 * m.y - y },
    }));
    setRascunho({ ...rascunho, nos });
  };

  /* ── Os nós ── */

  const mexerNoCaminho = (origem: Arte, f: (c: Contorno) => Contorno, contorno: number) => {
    if (!caminhoNaMao) return origem;
    return mudarPrancha(origem, p.id, q => mudarObjetos(q, [caminhoNaMao.id], o => (o.tipo !== 'caminho' ? o
      : comCaixaRefeita({ ...o, contornos: o.contornos.map((c, i) => (i === contorno ? f(c) : c)) }))));
  };

  const apertouNo = (alvo: 'no' | 'entrada' | 'saida', escolhido: NoEscolhido, e: React.PointerEvent) => {
    e.stopPropagation();
    setNoEscolhido(escolhido);
    arrasteDoNo.current = { alvo, origem: arte, moveu: false };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };

  const arrastouNo = (e: React.PointerEvent) => {
    const a = arrasteDoNo.current;
    if (!a || !noEscolhido) return;
    const { x, y } = pontoDoPonteiro(e);
    a.moveu = true;
    const { c, n } = noEscolhido;
    mudar(mexerNoCaminho(a.origem, contorno => (a.alvo === 'no'
      ? moverNo(contorno, n, x, y) : moverAlca(contorno, n, a.alvo as 'entrada' | 'saida', x, y)), c));
  };

  const soltouNo = () => {
    const a = arrasteDoNo.current;
    arrasteDoNo.current = null;
    if (a?.moveu) { setDesfazer(h => [...h.slice(-49), a.origem]); setRefazer([]); usou('Editar nós'); }
  };

  const mudarNoEscolhido = (f: (c: Contorno, n: number) => Contorno) => {
    if (!noEscolhido) return;
    aplicar(mexerNoCaminho(arte, c => f(c, noEscolhido.n), noEscolhido.c));
  };

  /* ── A tesoura ── */

  /** Cortar o caminho na mão no nó apertado. O aberto partido em dois vira dois caminhos, que se movem sozinhos. */
  const cortarNo = (ci: number, ni: number) => {
    const c = caminhoNaMao;
    if (!c || c.tipo !== 'caminho') return;
    const pedacos = cortarContorno(c.contornos[ci], ni);
    if (pedacos.length === 1 && pedacos[0] === c.contornos[ci]) {
      avisar('A ponta de um caminho aberto não tem o que cortar: escolha um nó do meio.');
      return;
    }
    const resto = c.contornos.filter((_, i) => i !== ci);
    if (pedacos.length === 2 && resto.length === 0) {
      const id = idNovo(arte, 'caminho');
      const primeiro = comCaixaRefeita<Caminho>({ ...c, contornos: [pedacos[0]] });
      const segundo = comCaixaRefeita<Caminho>({ ...c, id, nome: `${c.nome} (parte)`, contornos: [pedacos[1]] });
      naPrancha(q => {
        const trocar = (os: Objeto[]): Objeto[] => os.flatMap((o): Objeto[] => (o.id === c.id ? [primeiro, segundo]
          : o.tipo === 'grupo' ? [comCaixaRefeita({ ...o, filhos: trocar(o.filhos) })] : [o]));
        return { ...q, objetos: trocar(q.objetos) };
      });
      setSelecao([id]);
    } else {
      nosSelecionados(o => (o.tipo !== 'caminho' ? o : comCaixaRefeita<Caminho>({
        ...o, contornos: [...o.contornos.slice(0, ci), ...pedacos, ...o.contornos.slice(ci + 1)],
      })));
    }
    setNoEscolhido(null);
    usou('Tesoura');
  };

  /* ── Os gestos sobre a prancha ── */

  const PRECISA_DE_SELECAO: Partial<Record<Ferramenta, string>> = {
    girar: 'Selecione o que girar.', escala: 'Selecione o que escalar.', refletir: 'Selecione o que refletir.',
  };

  /** Aplicar a cada selecionado uma transformação que pode recusar, com um recado se alguém recusou. */
  const transformar = (origem: Arte, f: (o: Objeto) => Objeto | null, recusa: string) => {
    let recusou = false;
    const nova = mudarPrancha(origem, p.id, q => mudarObjetos(q, selecao, o => {
      const r = f(o);
      if (r === null) { recusou = true; return o; }
      return r;
    }));
    return { nova, recusou, recusa };
  };

  const iniciarGesto = (e: React.PointerEvent) => {
    const f = efetiva;
    const pt = pontoNaPrancha(e);
    const base = { ferramenta: f, origem: arte, moveu: false, cx: e.clientX, cy: e.clientY, pontos: [pt], temporaria: maoTemporaria };
    const aviso = PRECISA_DE_SELECAO[f];
    if (aviso && selecionados.length === 0) { avisar(aviso); return; }
    if (f === 'zoom') {
      const i = ZOOMS.indexOf(zoom as typeof ZOOMS[number]);
      const proximo = e.altKey ? ZOOMS[Math.max(0, i - 1)] : ZOOMS[Math.min(ZOOMS.length - 1, i + 1)];
      if (proximo !== zoom) { setZoom(proximo); usou('Zoom'); if (e.altKey) atalho('Alt+clique'); }
      return;
    }
    if (f === 'refletir') {
      const eixo = e.altKey || e.shiftKey ? 'horizontal' : 'vertical';
      const centro = centroDe(selecionados);
      const { nova, recusou } = transformar(arte, o => refletirObjeto(o, centro, eixo), '');
      if (recusou) avisar('Texto e imagem não se refletem neste editor: converta o texto em curvas antes.');
      if (nova !== arte) { aplicar(nova); usou('Refletir'); if (e.altKey) atalho('Alt+clique'); }
      return;
    }
    if (f === 'mao') {
      const m = mesaRef.current;
      gesto.current = { ...base, rolagem: { x: m?.scrollLeft ?? 0, y: m?.scrollTop ?? 0 } };
    } else if (f === 'girar' || f === 'escala') {
      const centro = centroDe(selecionados);
      gesto.current = {
        ...base, centro,
        angulo: Math.atan2(pt.y - centro.y, pt.x - centro.x),
        distancia: Math.max(1, Math.hypot(pt.x - centro.x, pt.y - centro.y)),
      };
    } else if (f === 'linha') {
      const inicio = encaixarPonto(pt, guiasQueEncaixam, tolerancia);
      gesto.current = { ...base, pontos: [inicio] };
      setRisco([inicio, inicio]);
    } else {
      gesto.current = base;
      if (f === 'lapis' || f === 'pincel' || f === 'borracha') setRisco([pt]);
    }
    (e.target as Element).setPointerCapture?.(e.pointerId);
    e.stopPropagation();
  };

  const moverGesto = (e: React.PointerEvent): boolean => {
    const g = gesto.current;
    if (!g) return false;
    const pt = pontoNaPrancha(e);
    if (!g.moveu && Math.abs(e.clientX - g.cx) + Math.abs(e.clientY - g.cy) < 2) return true;
    g.moveu = true;
    switch (g.ferramenta) {
      case 'mao': {
        const m = mesaRef.current;
        if (m && g.rolagem) { m.scrollLeft = g.rolagem.x - (e.clientX - g.cx); m.scrollTop = g.rolagem.y - (e.clientY - g.cy); }
        break;
      }
      case 'lapis': case 'pincel': case 'borracha': {
        const ultimo = g.pontos[g.pontos.length - 1];
        if (Math.hypot(pt.x - ultimo.x, pt.y - ultimo.y) >= 1.5 / k) { g.pontos.push(pt); setRisco([...g.pontos]); }
        break;
      }
      case 'linha': {
        const a = g.pontos[0];
        let fim = encaixarPonto(pt, guiasQueEncaixam, tolerancia);
        /* Shift prende a linha de 45 em 45 graus: é como se traça a reta em pé e a deitada sem tremer. */
        if (e.shiftKey) {
          const ang = Math.round(Math.atan2(pt.y - a.y, pt.x - a.x) / (Math.PI / 4)) * (Math.PI / 4);
          const d = Math.hypot(pt.x - a.x, pt.y - a.y);
          fim = { x: a.x + d * Math.cos(ang), y: a.y + d * Math.sin(ang) };
        }
        g.pontos = [a, fim];
        setRisco([a, fim]);
        break;
      }
      case 'girar': {
        const c = g.centro!;
        let graus = ((Math.atan2(pt.y - c.y, pt.x - c.x) - g.angulo!) * 180) / Math.PI;
        if (e.shiftKey) graus = Math.round(graus / 15) * 15;
        mudar(transformar(g.origem, o => girarObjeto(o, c, Math.round(graus * 10) / 10), '').nova);
        break;
      }
      case 'escala': {
        const c = g.centro!;
        const fator = Math.max(0.05, Math.hypot(pt.x - c.x, pt.y - c.y) / g.distancia!);
        mudar(transformar(g.origem, o => escalarPorIgual(o, Math.round(fator * 100) / 100, c), '').nova);
        break;
      }
      case 'prancheta': {
        const [l, a] = [Math.max(16, Math.round(pt.x)), Math.max(16, Math.round(pt.y))];
        mudar(mudarPrancha(g.origem, p.id, q => comTamanho(q, l, a)));
        break;
      }
      default: break;
    }
    return true;
  };

  const terminarGesto = () => {
    const g = gesto.current;
    gesto.current = null;
    setRisco(null);
    if (!g) return;
    const historico = () => { setDesfazer(h => [...h.slice(-49), g.origem]); setRefazer([]); };
    switch (g.ferramenta) {
      case 'mao':
        if (g.moveu) { usou('Mão'); if (g.temporaria) atalho('Espaço+arraste'); }
        return;
      case 'girar': {
        if (!g.moveu) return;
        historico();
        usou('Girar');
        if (selecionados.some(o => girarObjeto(o, { x: 0, y: 0 }, 90) === null)) {
          avisar('Texto e imagem não giram neste editor: converta o texto em curvas para girar junto.');
        }
        return;
      }
      case 'escala':
      case 'prancheta':
        if (g.moveu) { historico(); usou(g.ferramenta === 'escala' ? 'Escala' : 'Prancheta'); }
        return;
      case 'linha': {
        const [a, b] = g.pontos;
        if (!b || Math.hypot(b.x - a.x, b.y - a.y) < 2) return;
        const id = idNovo(arte, 'caminho');
        const contorno: Contorno = { fechado: false, nos: [noDeCanto(Math.round(a.x), Math.round(a.y)), noDeCanto(Math.round(b.x), Math.round(b.y))] };
        const novo = comCaixaRefeita<Caminho>({
          id, nome: 'Linha', tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0, contornos: [contorno],
          preenchimento: null, traco: { cor: '#1F2A24', espessura: 2, extremidade: 'reta' },
        });
        naPrancha(q => ({ ...q, objetos: [...q.objetos, novo] }));
        setSelecao([id]);
        usou('Linha');
        return;
      }
      case 'lapis':
      case 'pincel': {
        const lapis = g.ferramenta === 'lapis';
        const contorno = riscoEmContorno(g.pontos, suavizacao / k, lapis ? 10 / k : null);
        if (!contorno) return;
        const id = idNovo(arte, 'caminho');
        const novo = comCaixaRefeita<Caminho>({
          id, nome: lapis ? 'Traço de lápis' : 'Pincelada', tipo: 'caminho', x: 0, y: 0, largura: 0, altura: 0,
          contornos: [contorno],
          preenchimento: contorno.fechado ? '#D9D9D9' : null,
          traco: { cor: '#1F2A24', espessura: lapis ? 2 : 8, extremidade: 'redonda' },
        });
        naPrancha(q => ({ ...q, objetos: [...q.objetos, novo] }));
        setSelecao([id]);
        usou(lapis ? 'Lápis' : 'Pincel');
        return;
      }
      case 'borracha': {
        const area = areaDoRastro(g.pontos, 8 / k);
        const alvos = selecao.length > 0 ? selecao : p.objetos.map(o => o.id);
        let mudou = false;
        const somem: string[] = [];
        const q1 = mudarObjetos(p, alvos, o => {
          const r = apagarComBorracha(o, area);
          if (r === null) return o;
          mudou = true;
          if (r === 'sumiu') { somem.push(o.id); return o; }
          return r;
        });
        if (!mudou) { avisar('A borracha apaga forma preenchida: passe por cima de uma.'); return; }
        naPrancha(() => excluir(q1, somem));
        setSelecao(s => s.filter(id => !somem.includes(id)));
        usou('Borracha');
        return;
      }
      default:
    }
  };

  /* ── As guias ── */

  /** Começar a puxar uma guia: da régua (nova) ou de uma que já está na prancha. */
  const puxarGuia = (eixo: 'x' | 'y', indice: number | null, e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const pt = pontoNaPrancha(e);
    setGuiaNaMao({ eixo, valor: Math.round(eixo === 'x' ? pt.x : pt.y), indice, fora: indice === null });
    mesaRef.current?.setPointerCapture?.(e.pointerId);
    mesaRef.current?.focus({ preventScroll: true });
  };

  const moverGuia = (e: React.PointerEvent): boolean => {
    if (!guiaNaMao) return false;
    const pt = pontoNaPrancha(e);
    const valor = Math.round(guiaNaMao.eixo === 'x' ? pt.x : pt.y);
    const limite = guiaNaMao.eixo === 'x' ? p.largura : p.altura;
    setGuiaNaMao({ ...guiaNaMao, valor, fora: valor < 0 || valor > limite });
    return true;
  };

  /* Soltar dentro da prancha põe a guia; soltar fora dela, de volta na régua,
     tira — é como se apaga uma guia em todo editor. */
  const soltarGuia = () => {
    const g = guiaNaMao;
    if (!g) return false;
    setGuiaNaMao(null);
    const atual = p.guias ?? SEM_GUIAS;
    const lista = atual[g.eixo].filter((_, i) => i !== g.indice);
    if (g.fora) {
      if (g.indice !== null) naPrancha(q => ({ ...q, guias: { ...atual, [g.eixo]: lista } }));
      return true;
    }
    if (g.indice !== null && atual[g.eixo][g.indice] === g.valor) return true;
    naPrancha(q => ({ ...q, guias: { ...atual, [g.eixo]: [...lista, g.valor].sort((a, b) => a - b) } }));
    usou('Guias');
    return true;
  };

  const novaGuia = (eixo: 'x' | 'y', valor: number) => {
    const limite = eixo === 'x' ? p.largura : p.altura;
    if (!Number.isFinite(valor) || valor < 0 || valor > limite) {
      avisar(`A guia ${eixo === 'x' ? 'vertical' : 'horizontal'} vai de 0 a ${limite}.`);
      return;
    }
    const atual = p.guias ?? SEM_GUIAS;
    if (atual[eixo].includes(valor)) return;
    naPrancha(q => ({ ...q, guias: { ...atual, [eixo]: [...atual[eixo], valor].sort((a, b) => a - b) } }));
    setMostrarGuias(true);
    usou('Guias');
  };
  const tirarGuia = (eixo: 'x' | 'y', indice: number) => {
    const atual = p.guias ?? SEM_GUIAS;
    naPrancha(q => ({ ...q, guias: { ...atual, [eixo]: atual[eixo].filter((_, i) => i !== indice) } }));
  };

  /* ── O ponteiro na prancha ── */

  const apertar = (id: string, e: React.PointerEvent) => {
    if (e.shiftKey) atalho('Shift+clique');
    const nova = e.shiftKey
      ? (selecao.includes(id) ? selecao.filter(s => s !== id) : [...selecao, id])
      : (selecao.includes(id) ? selecao : [id]);
    setSelecao(nova);
    if (!e.shiftKey) {
      arraste.current = { x: e.clientX, y: e.clientY, origem: arte, moveu: false, id };
      (e.target as Element).setPointerCapture?.(e.pointerId);
    }
    mesaRef.current?.focus({ preventScroll: true });
  };

  /* ── O laço de seleção ── */

  /**
   * Arrastar no vazio desenha o laço, e o que ficar inteiro dentro dele é
   * escolhido — com Shift, somado ao que já estava. O vazio é o da prancha e
   * o da mesa em volta dela, porque numa peça com fundo do tamanho da prancha
   * a mesa é o único vazio que existe, como em todo editor de desenho.
   *
   * O aperto já tira a seleção (sem Shift): é o clique no vazio de sempre, e
   * o laço só começa a valer depois de três pixels de tela. No dedo, o mesmo
   * arrasto rola a mesa, e o navegador cancela o ponteiro — o laço some sem
   * escolher nada.
   */
  const comecarLaco = (e: React.PointerEvent) => {
    const r = pranchaRef.current?.getBoundingClientRect();
    const base = e.shiftKey ? selecao : [];
    setSelecao(base);
    mesaRef.current?.focus({ preventScroll: true });
    if (!r) return;
    const [x0, y0] = [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    lacoAgora.current = { x0, y0, cx: e.clientX, cy: e.clientY, base, moveu: false };
    mesaRef.current?.setPointerCapture?.(e.pointerId);
  };

  const puxarLaco = (e: React.PointerEvent) => {
    const l = lacoAgora.current;
    if (!l) return false;
    if (!l.moveu && Math.abs(e.clientX - l.cx) + Math.abs(e.clientY - l.cy) < 3) return true;
    l.moveu = true;
    const r = pranchaRef.current?.getBoundingClientRect();
    if (!r) return true;
    const [x1, y1] = [(e.clientX - r.left) / k, (e.clientY - r.top) / k];
    setLaco({ x0: l.x0, y0: l.y0, x1, y1 });
    const dentro = objetosNoLaco(p, caixaEntre(l.x0, l.y0, x1, y1));
    setSelecao([...l.base, ...dentro.filter(id => !l.base.includes(id))]);
    return true;
  };

  const mover = (e: React.PointerEvent) => {
    if (moverGuia(e)) return;
    if (moverGesto(e)) return;
    if (puxarLaco(e)) return;
    if (crescer(e)) return;
    const a = arraste.current;
    if (!a) return;
    let dx = Math.round((e.clientX - a.x) / k);
    let dy = Math.round((e.clientY - a.y) / k);
    if (!a.moveu && Math.abs(dx) + Math.abs(dy) < 2) return;
    a.moveu = true;
    /* A borda que chega perto de uma guia encosta nela: é o que faz a guia
       servir para alguma coisa além de olhar. */
    const antes = umaPrancha(a.origem, p.id);
    const movidos = antes ? selecao.map(id => umObjeto(antes, id)).filter((o): o is Objeto => !!o) : [];
    if (movidos.length > 0) {
      const c = caixaDeTodos(movidos);
      const ajuste = ajusteDaCaixa({ ...c, x: c.x + dx, y: c.y + dy }, guiasQueEncaixam, tolerancia);
      dx = Math.round(dx + ajuste.dx);
      dy = Math.round(dy + ajuste.dy);
    }
    mudar(mudarPrancha(a.origem, p.id, q => mudarObjetos(q, selecao, o => moverObjeto(o, dx, dy))));
  };

  const soltar = () => {
    if (soltarGuia()) return;
    terminarGesto();
    criacao.current = null;
    lacoAgora.current = null;
    setLaco(null);
    const a = arraste.current;
    arraste.current = null;
    /* O arraste inteiro é um passo só no Ctrl+Z, e não um por pixel. */
    if (a?.moveu) { setDesfazer(h => [...h.slice(-49), a.origem]); setRefazer([]); usou('Selecionar'); }
    /* Clicar sem arrastar numa peça que já fazia parte de uma seleção maior
       fica só com ela, como em todo editor de desenho. O aperto não pode
       estreitar, senão arrastar o grupo levaria uma peça só; quem decide é o
       soltar. Sem isto, depois de Ctrl+A e Alinhar, clicar numa linha deixava
       as oito selecionadas, e o Y digitado empilhava todas no mesmo lugar. */
    else if (a) setSelecao(s => (s.length > 1 && s.includes(a.id) ? [a.id] : s));
  };

  /* As letras das ferramentas são as que a coluna escreve ao lado de cada
     nome: as do arranjo comum aos programas vetoriais. */
  const LETRAS: Record<string, Ferramenta> = {
    v: 'selecionar', a: 'nos', p: 'caneta', n: 'lapis', t: 'texto', '\\': 'linha', r: 'retangulo', e: 'elipse',
    b: 'pincel', c: 'tesoura', s: 'escala', i: 'contaGotas', h: 'mao', z: 'zoom', o: 'refletir',
  };
  const COM_SHIFT: Record<string, Ferramenta> = { E: 'borracha', O: 'prancheta', '~': 'curvatura' };

  const teclas = (e: React.KeyboardEvent) => {
    const alvo = e.target as HTMLElement;
    if (alvo.closest('input, textarea, select')) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const tecla = e.key.toLowerCase();
    if (rascunho && e.key === 'Enter') { e.preventDefault(); terminarRascunho(false); atalho('Enter'); return; }
    if (rascunho && e.key === 'Escape') { e.preventDefault(); setRascunho(null); atalho('Esc'); return; }
    if (ctrl && tecla === 'z') {
      e.preventDefault();
      if (e.shiftKey) { if (refazer.length > 0) atalho('Ctrl+Shift+Z'); avancar(); }
      else { if (desfazer.length > 0) atalho('Ctrl+Z'); voltar(); }
      return;
    }
    if (ctrl && tecla === 'y') { e.preventDefault(); if (refazer.length > 0) atalho('Ctrl+Y'); avancar(); return; }
    if (ctrl && tecla === 'a') { e.preventDefault(); if (p.objetos.length > 0) atalho('Ctrl+A'); comandos.tudo(); return; }
    /* Ctrl+R recarrega a página no navegador: o programa o toma antes. */
    if (ctrl && tecla === 'r') { e.preventDefault(); setReguas(v => !v); atalho('Ctrl+R'); return; }
    if (ctrl && tecla === 'c') { e.preventDefault(); if (selecao.length > 0) atalho('Ctrl+C'); comandos.copiar(); return; }
    if (ctrl && tecla === 'x') { e.preventDefault(); if (selecao.length > 0) atalho('Ctrl+X'); comandos.recortar(); return; }
    if (ctrl && tecla === 'v') { e.preventDefault(); if (copiados) atalho('Ctrl+V'); comandos.colar(); return; }
    if (ctrl && tecla === 'd') { e.preventDefault(); if (selecao.length > 0) atalho('Ctrl+D'); comandos.duplicar(); return; }
    if (ctrl && tecla === 'g') {
      e.preventDefault();
      if (e.shiftKey) { if (selecionados.length === 1 && selecionados[0].tipo === 'grupo') atalho('Ctrl+Shift+G'); comandos.desagrupar(); }
      else { if (selecao.length >= 2) atalho('Ctrl+G'); comandos.agrupar(); }
      return;
    }
    /* O zoom do programa, e não o do navegador: Ctrl e mais aumentaria a
       página inteira, plataforma junto. */
    if (ctrl && (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '0')) {
      e.preventDefault();
      const i = ZOOMS.indexOf(zoom as typeof ZOOMS[number]);
      const proximo = e.key === '0' ? 1 : e.key === '-' ? ZOOMS[Math.max(0, i - 1)] : ZOOMS[Math.min(ZOOMS.length - 1, i + 1)];
      if (proximo !== zoom) { setZoom(proximo); atalho(e.key === '0' ? 'Ctrl+0' : e.key === '-' ? 'Ctrl+-' : 'Ctrl++'); }
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); if (selecao.length > 0) atalho('Delete'); comandos.excluir(); return; }
    if (e.key === 'Escape') { if (selecao.length > 0 || menu) atalho('Esc'); setSelecao([]); setMenu(null); return; }
    if (e.key === ' ' && !ctrl && alvo.closest('.dz-mesa')) {
      e.preventDefault();
      if (!e.repeat) setMaoTemporaria(true);
      return;
    }
    if (!ctrl && !e.altKey) {
      const f = e.shiftKey ? COM_SHIFT[e.key] : LETRAS[tecla];
      if (f) {
        e.preventDefault();
        setFerramenta(f);
        setRascunho(null);
        atalho(e.shiftKey ? `Shift+${e.key === '~' ? '~' : e.key.toUpperCase()}` : (e.key === '\\' ? '\\' : e.key.toUpperCase()));
        return;
      }
    }
    const passo = e.shiftKey ? 10 : 1;
    const seta: Record<string, [number, number]> = {
      ArrowLeft: [-passo, 0], ArrowRight: [passo, 0], ArrowUp: [0, -passo], ArrowDown: [0, passo],
    };
    if (seta[e.key] && selecao.length > 0) {
      e.preventDefault();
      const [dx, dy] = seta[e.key];
      nosSelecionados(o => moverObjeto(o, dx, dy));
      atalho(e.shiftKey ? 'Shift+setas' : 'Setas');
    }
  };

  const teclaSolta = (e: React.KeyboardEvent) => {
    if (e.key === ' ') setMaoTemporaria(false);
  };

  /* ── O que se desenha ── */

  const bt = (rotulo: string, Icone: typeof Type, acao: () => void, opcoes: { ativo?: boolean; desligado?: boolean } = {}) => (
    <button type="button" className="dz-bt" title={rotulo} aria-label={rotulo}
      aria-pressed={opcoes.ativo === undefined ? undefined : opcoes.ativo}
      disabled={opcoes.desligado} onClick={acao}>
      <Icone className="w-4 h-4" aria-hidden="true" />
    </button>
  );

  const abrirMedidor = () => { setMedidorAberto(true); setAba('medidor'); };
  const abrirTamanhos = () => { setTamanhosAbertos(true); setAba('tamanhos'); };
  const desligadoSem = (n: number, faz: () => void) => () => {
    if (selecao.length < n) { avisar(n === 1 ? 'Selecione um objeto primeiro.' : `Selecione pelo menos ${n} objetos primeiro.`); return; }
    faz();
  };
  /* O que a janela faz funcionar, por menu. O resto dos itens do programa
     vem de menusDeCriacao.ts e avisa que não faz parte do exercício. */
  const comandosDoMenu: Record<string, EntradaDaJanela[]> = {
    arquivo: [
      ...(aoExportar ? [
        { rotulo: 'Exportar como SVG', acao: () => comandos.exportar('svg') },
        { rotulo: 'Exportar como PNG', acao: () => comandos.exportar('png') },
      ] : []),
      ...(svgsParaReabrir && svgsParaReabrir.length > 0 ? [
        '-' as const, { secao: 'Abrir SVG' },
        ...svgsParaReabrir.map(a => ({ rotulo: a.nome, acao: () => comandos.reabrir(a) })),
      ] : []),
    ],
    editar: [
      { rotulo: 'Desfazer', acao: voltar }, { rotulo: 'Refazer', acao: avancar },
      { rotulo: 'Recortar', acao: comandos.recortar }, { rotulo: 'Copiar', acao: comandos.copiar },
      { rotulo: 'Colar', acao: () => comandos.colar() }, { rotulo: 'Duplicar', acao: comandos.duplicar },
      { rotulo: 'Selecionar tudo', acao: comandos.tudo },
      { rotulo: 'Copiar estilo', acao: comandos.copiarEstilo }, { rotulo: 'Colar estilo', acao: comandos.colarEstilo },
      { rotulo: 'Excluir', acao: comandos.excluir },
      { rotulo: 'Nova prancha', acao: comandos.novaPrancha }, { rotulo: 'Duplicar prancha', acao: comandos.duplicarPrancha },
    ],
    objeto: [
      { rotulo: 'Trazer para a frente', acao: desligadoSem(1, comandos.frente) },
      { rotulo: 'Enviar para trás', acao: desligadoSem(1, comandos.tras) },
      { rotulo: 'Agrupar', acao: comandos.agrupar }, { rotulo: 'Desagrupar', acao: comandos.desagrupar },
      { rotulo: 'Unir', acao: () => comandos.combinar('uniao') },
      { rotulo: 'Subtrair', acao: () => comandos.combinar('subtracao') },
      { rotulo: 'Intersectar', acao: () => comandos.combinar('intersecao') },
      { rotulo: 'Converter em curvas', acao: () => { void converterEmCurvas(); } },
      { rotulo: 'Simplificar caminho', acao: comandos.simplificar },
      ...(aoVetorizarBitmap ? [{ rotulo: 'Vetorizar bitmap…', acao: aoVetorizarBitmap }] : []),
    ],
    texto: [{ rotulo: 'Criar contornos', acao: () => { void converterEmCurvas(); } }],
    selecionar: [
      { rotulo: 'Tudo', acao: comandos.tudo },
      { rotulo: 'Desmarcar', acao: () => setSelecao([]) },
    ],
    exibir: [
      ...ZOOMS.map(z => ({ rotulo: `${z * 100}%`, acao: () => setZoom(z), marcado: zoom === z })),
      { rotulo: 'Ver em 64, 32 e 16 px', acao: abrirTamanhos },
      { rotulo: 'Normal', acao: () => setVisao('normal'), marcado: visao === 'normal' },
      { rotulo: 'Deuteranopia (verde e vermelho)', acao: () => setVisao('deuteranopia'), marcado: visao === 'deuteranopia' },
      { rotulo: 'Tons de cinza', acao: () => setVisao('cinza'), marcado: visao === 'cinza' },
      { rotulo: 'Prova de impressão (CMYK)', acao: () => setProva(v => !v), marcado: prova },
      { rotulo: 'Réguas', acao: () => setReguas(v => !v), marcado: reguas },
      { rotulo: 'Mostrar guias', acao: () => setMostrarGuias(v => !v), marcado: mostrarGuias },
      { rotulo: 'Bloquear guias', acao: () => setGuiasTravadas(v => !v), marcado: guiasTravadas },
      { rotulo: 'Limpar guias', acao: () => naPrancha(q => ({ ...q, guias: SEM_GUIAS })) },
    ],
    janela: [
      { rotulo: 'Propriedades', acao: () => setAba('propriedades') },
      { rotulo: 'Cores', acao: () => setAba('cores') },
    ],
    plugins: [{ rotulo: 'Medidor de contraste', acao: abrirMedidor }],
  };
  const ferramentas: Record<string, FerramentaDaJanela> = Object.fromEntries(([
    ['Selecionar (V)', 'selecionar'], ['Editar nós (A)', 'nos'], ['Prancheta (Shift+O)', 'prancheta'],
    ['Caneta (P)', 'caneta'], ['Curvatura (Shift+~)', 'curvatura'], ['Lápis (N)', 'lapis'], ['Texto (T)', 'texto'],
    ['Linha (\\)', 'linha'], ['Retângulo (R)', 'retangulo'], ['Elipse (E)', 'elipse'], ['Triângulo', 'triangulo'],
    ['Polígono', 'poligono'], ['Estrela', 'estrela'], ['Pincel (B)', 'pincel'], ['Borracha (Shift+E)', 'borracha'],
    ['Tesoura (C)', 'tesoura'], ['Girar', 'girar'], ['Refletir (O)', 'refletir'], ['Escala (S)', 'escala'],
    ['Conta-gotas (I)', 'contaGotas'], ['Mão (H)', 'mao'], ['Zoom (Z)', 'zoom'],
  ] as [string, Ferramenta][]).map(([rotulo, f]) => [rotulo, {
    ativo: efetiva === f, acao: () => { setFerramenta(f); setRascunho(null); },
  }]));
  const NOME_DA_FERRAMENTA: Record<Ferramenta, string> = {
    selecionar: 'Selecionar', nos: 'Editar nós', prancheta: 'Prancheta', caneta: 'Caneta', curvatura: 'Curvatura',
    lapis: 'Lápis', texto: 'Texto', linha: 'Linha', retangulo: 'Retângulo', elipse: 'Elipse', triangulo: 'Triângulo',
    poligono: 'Polígono', estrela: 'Estrela', pincel: 'Pincel', borracha: 'Borracha', tesoura: 'Tesoura',
    girar: 'Girar', refletir: 'Refletir', escala: 'Escala', contaGotas: 'Conta-gotas', mao: 'Mão', zoom: 'Zoom',
  };
  /* O que cada ferramenta de gesto pede, escrito onde o programa escreve: na
     barra de controle, ao lado do nome. */
  const COMO_USAR: Partial<Record<Ferramenta, string>> = {
    prancheta: 'Arraste o canto da prancha para mudar o tamanho dela.',
    curvatura: 'Clique por onde a linha passa; clique no primeiro ponto para fechar, Enter para terminar aberto.',
    lapis: 'Arraste para riscar; volte perto do começo para fechar a forma.',
    linha: 'Arraste da ponta à ponta; com Shift, de 45 em 45 graus.',
    pincel: 'Arraste para pintar uma pincelada.',
    borracha: 'Arraste por cima da forma para apagar o pedaço por onde passar.',
    tesoura: 'Escolha um caminho e clique num nó para cortar ali.',
    girar: 'Arraste em volta do centro da seleção; com Shift, de 15 em 15 graus.',
    refletir: 'Clique para espelhar da esquerda para a direita; com Alt, de cima para baixo.',
    escala: 'Arraste para longe ou para perto do centro da seleção.',
    contaGotas: 'Com a seleção feita, clique na peça de onde vem a cor.',
    mao: 'Arraste para mover a vista. Segurar o Espaço faz o mesmo com qualquer ferramenta.',
    zoom: 'Clique para aproximar; com Alt, para afastar.',
  };
  const umSo = selecionados.length === 1 ? selecionados[0] : null;
  const frente = umSo?.tipo === 'texto' ? umSo.cor
    : umSo && (umSo.tipo === 'retangulo' || umSo.tipo === 'elipse' || umSo.tipo === 'caminho') ? umSo.preenchimento : undefined;
  const contorno = umSo && (umSo.tipo === 'retangulo' || umSo.tipo === 'elipse' || umSo.tipo === 'caminho') ? umSo.traco?.cor : undefined;
  const comCaneta = ferramenta === 'caneta' || ferramenta === 'curvatura';
  const sobreposicao = comCaneta || !!caminhoNaMao;
  const deGesto = DE_GESTO.has(efetiva);

  return (
    <div className="dz-janela" onKeyDown={teclas} onKeyUp={teclaSolta}>
      <FiltrosDeVisao />
      <div className="dz-titulo">
        <Layers className="w-4 h-4" aria-hidden="true" />
        <span className="dz-titulo-app">Editor de design</span>
        <span className="dz-titulo-arquivo">{nomeDoArquivo}</span>
        <div className="dz-titulo-acoes">
          {bt('Desfazer (Ctrl+Z)', Undo2, voltar, { desligado: desfazer.length === 0 })}
          {bt('Refazer (Ctrl+Y)', Redo2, avancar, { desligado: refazer.length === 0 })}
        </div>
      </div>

      <BarraDeMenusDeCriacao programa="design" prefixo="dz" aberto={menu} aoAbrir={setMenu}
        comandos={comandosDoMenu} aoAvisar={avisar} />

      <div className="dz-barra" role="toolbar" aria-label="Controle">
        <span className="dz-barra-rotulo">{selecao.length === 0 ? NOME_DA_FERRAMENTA[efetiva]
          : selecao.length === 1 ? (selecionados[0]?.nome ?? '1 objeto') : `${selecao.length} objetos`}</span>
        {COMO_USAR[efetiva] && <span className="dz-como">{COMO_USAR[efetiva]}</span>}
        {(efetiva === 'lapis' || efetiva === 'pincel') && (
          <label className="dz-como" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flex: 'none' }}>
            Suavização
            <input type="range" min={1} max={10} step={1} value={suavizacao} aria-label="Suavização do traço"
              onChange={e => { setSuavizacao(Number(e.target.value)); usou('Suavização'); }} />
            <span aria-hidden="true">{suavizacao}</span>
          </label>
        )}
        <span className="dz-separador" />
        {bt('Alinhar à esquerda', AlignStartVertical, () => comandos.alinhar('esquerda'), { desligado: selecao.length === 0 })}
        {bt('Centralizar na horizontal', AlignCenterVertical, () => comandos.alinhar('centro-h'), { desligado: selecao.length === 0 })}
        {bt('Alinhar à direita', AlignEndVertical, () => comandos.alinhar('direita'), { desligado: selecao.length === 0 })}
        {bt('Alinhar ao topo', AlignStartHorizontal, () => comandos.alinhar('topo'), { desligado: selecao.length === 0 })}
        {bt('Centralizar na vertical', AlignCenterHorizontal, () => comandos.alinhar('meio-v'), { desligado: selecao.length === 0 })}
        {bt('Alinhar à base', AlignEndHorizontal, () => comandos.alinhar('base'), { desligado: selecao.length === 0 })}
        <span className="dz-separador" />
        {bt('Distribuir verticalmente', AlignVerticalDistributeCenter, () => comandos.distribuir('vertical'), { desligado: selecao.length < 3 })}
        {bt('Distribuir horizontalmente', AlignHorizontalDistributeCenter, () => comandos.distribuir('horizontal'), { desligado: selecao.length < 3 })}
        <span className="dz-separador" />
        {bt('Unir', SquaresUnite, () => comandos.combinar('uniao'), { desligado: selecao.length < 2 })}
        {bt('Subtrair', SquaresSubtract, () => comandos.combinar('subtracao'), { desligado: selecao.length < 2 })}
        {bt('Intersectar', SquaresIntersect, () => comandos.combinar('intersecao'), { desligado: selecao.length < 2 })}
        {bt('Agrupar (Ctrl+G)', Group, comandos.agrupar, { desligado: selecao.length < 2 })}
        {bt('Desagrupar (Ctrl+Shift+G)', Ungroup, comandos.desagrupar, { desligado: !(selecionados.length === 1 && selecionados[0].tipo === 'grupo') })}
        <span className="dz-separador" />
        {bt('Copiar estilo', Copy, comandos.copiarEstilo, { desligado: selecionados.length !== 1 })}
        {bt('Colar estilo', Paintbrush, comandos.colarEstilo, { desligado: !estilo || selecao.length === 0 })}
        {bt('Trazer para frente', BringToFront, comandos.frente, { desligado: selecao.length !== 1 })}
        {bt('Enviar para trás', SendToBack, comandos.tras, { desligado: selecao.length !== 1 })}
        {bt('Excluir (Del)', Trash2, comandos.excluir, { desligado: selecao.length === 0 })}
      </div>

      <div className="dz-corpo">
        <PaletaDeFerramentas programa="design" ferramentas={ferramentas} aoAvisar={avisar}
          cores={<>
            <button type="button" className={`cr-cor-frente${frente ? '' : ' cr-cor-vazia'}`} aria-label="Amostra do preenchimento"
              title={frente ? `Preenchimento ${frente}` : 'Preenchimento'} style={frente ? { background: frente } : undefined}
              onClick={() => setAba('propriedades')} />
            <button type="button" className={`cr-cor-fundo cr-cor-traco${contorno ? '' : ' cr-cor-vazia'}`} aria-label="Amostra do traço"
              title={contorno ? `Traço ${contorno}` : 'Traço'} style={contorno ? { borderColor: contorno } : undefined}
              onClick={() => setAba('propriedades')} />
          </>} />
        <div className="dz-esquerda">
          <div className="dz-secao">
            <div className="dz-secao-titulo"><span>Pranchas</span></div>
            {arte.pranchas.map(q => (
              <button key={q.id} type="button" className="dz-lista-item" aria-current={q.id === p.id}
                onClick={() => { setAtiva(q.id); setSelecao([]); setRascunho(null); }}>
                {q.nome}
              </button>
            ))}
            <button type="button" className="dz-bt dz-bt-largo" onClick={comandos.novaPrancha}>
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" /> Nova prancha
            </button>
            <button type="button" className="dz-bt dz-bt-largo" onClick={comandos.duplicarPrancha}>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" /> Duplicar prancha
            </button>
          </div>
          <div className="dz-secao">
            <div className="dz-secao-titulo"><span>Camadas</span></div>
            <ListaDeCamadas objetos={p.objetos} selecao={selecao} profundidade={0}
              aoEscolher={(id, somar) => setSelecao(somar
                ? (selecao.includes(id) ? selecao.filter(s => s !== id) : [...selecao, id])
                : [id])} />
          </div>
        </div>

        <div className="dz-centro">
        <AbaDoDocumento programa="design" nome={nomeDoArquivo ?? 'Sem título'} aoAvisar={avisar}
          detalhe={`${Math.round(k * 100)}% (RGB/Visualização)`} />
        <div className="dz-mesa" ref={mesaRef} tabIndex={0} aria-label="Mesa de trabalho"
          data-ferramenta={efetiva}
          onPointerMove={mover} onPointerUp={soltar} onPointerCancel={soltar}
          onPointerDown={e => {
            if (efetiva === 'mao') { iniciarGesto(e); return; }
            if (e.target === e.currentTarget) comecarLaco(e);
          }}>
          <div className="dz-prancha-e-guias" ref={pranchaRef} style={{ width: p.largura * k, height: p.altura * k }}>
            {reguas && <>
              <Regua orientacao="h" inicio={0} fim={p.largura} escala={k}
                aoPuxar={guiasTravadas ? undefined : e => puxarGuia('y', null, e)} />
              <Regua orientacao="v" inicio={0} fim={p.altura} escala={k}
                aoPuxar={guiasTravadas ? undefined : e => puxarGuia('x', null, e)} />
            </>}
            <DesenhoDaPrancha
              prancha={p} escala={k} selecionados={selecao} visao={visao} prova={prova}
              aoApertar={(id, e) => {
                if (ferramenta === 'selecionar' || ferramenta === 'nos') { apertar(id, e); return; }
                if (ferramenta === 'tesoura') { setSelecao([id]); return; }
                if (ferramenta === 'contaGotas') {
                  const fonte = umObjeto(p, id);
                  if (!fonte) return;
                  const alvos = selecao.filter(s => s !== id);
                  if (alvos.length === 0) { avisar('Selecione primeiro o que vai receber a cor, e então clique na peça de onde ela vem.'); return; }
                  naPrancha(q => colarEstilo(q, alvos, copiarEstilo(fonte)));
                  usou('Conta-gotas');
                  return;
                }
                /* Com uma ferramenta de forma na mão, apertar em cima de outra
                   forma desenha — o círculo menor por cima do maior é o
                   primeiro passo do logotipo, e a forma de baixo engolia o
                   clique sem nada aparecer. */
                if (!DE_FORMA.has(ferramenta)) return;
                const r = (e.currentTarget as Element).closest('.dz-prancha')?.getBoundingClientRect();
                if (r) criar((e.clientX - r.left) / k, (e.clientY - r.top) / k, e);
              }}
              aoApertarVazio={(x, y, e) => {
                if (ferramenta === 'selecionar' || ferramenta === 'nos') comecarLaco(e);
                else if (ferramenta === 'tesoura') setSelecao([]);
                else if (DE_FORMA.has(ferramenta)) criar(x, y, e);
              }}
            />
            {mostrarGuias && (guias.x.length > 0 || guias.y.length > 0 || guiaNaMao) && (
              <svg className="dz-linhas-guia" aria-hidden="true"
                viewBox={`0 0 ${p.largura} ${p.altura}`} width={p.largura * k} height={p.altura * k}>
                {(['x', 'y'] as const).flatMap(eixo => guias[eixo].map((v, i) => {
                  if (guiaNaMao?.eixo === eixo && guiaNaMao.indice === i) return null;
                  const [x1, y1, x2, y2] = eixo === 'x' ? [v, 0, v, p.altura] : [0, v, p.largura, v];
                  const pega = ferramenta === 'selecionar' && !guiasTravadas;
                  return (
                    <g key={`${eixo}${i}`}>
                      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#00B3E6" strokeWidth={1 / k} />
                      {pega && (
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth={6 / k}
                          data-guia={`${eixo}:${v}`}
                          style={{ pointerEvents: 'stroke', cursor: eixo === 'x' ? 'col-resize' : 'row-resize' }}
                          onPointerDown={e => puxarGuia(eixo, i, e)} />
                      )}
                    </g>
                  );
                }))}
                {guiaNaMao && !guiaNaMao.fora && (guiaNaMao.eixo === 'x'
                  ? <line x1={guiaNaMao.valor} y1={0} x2={guiaNaMao.valor} y2={p.altura} stroke="#00B3E6" strokeWidth={1 / k} strokeDasharray={`${4 / k} ${3 / k}`} />
                  : <line x1={0} y1={guiaNaMao.valor} x2={p.largura} y2={guiaNaMao.valor} stroke="#00B3E6" strokeWidth={1 / k} strokeDasharray={`${4 / k} ${3 / k}`} />)}
              </svg>
            )}
            {deGesto && (
              <svg className="dz-gestos" aria-label={`Área da ferramenta ${NOME_DA_FERRAMENTA[efetiva]}`}
                viewBox={`0 0 ${p.largura} ${p.altura}`} width={p.largura * k} height={p.altura * k}
                onPointerDown={iniciarGesto}>
                {risco && efetiva === 'borracha' && (
                  <polyline points={risco.map(q => `${q.x},${q.y}`).join(' ')} fill="none"
                    stroke="rgba(255,255,255,0.55)" strokeWidth={16 / k} strokeLinecap="round" strokeLinejoin="round" />
                )}
                {risco && efetiva !== 'borracha' && (
                  <polyline points={risco.map(q => `${q.x},${q.y}`).join(' ')} fill="none" stroke="#3D6FE0"
                    strokeWidth={(efetiva === 'pincel' ? 8 : 1.5 / k)} strokeLinecap="round" strokeLinejoin="round"
                    strokeOpacity={efetiva === 'pincel' ? 0.6 : 1} />
                )}
                {efetiva === 'prancheta' && (
                  <rect x={p.largura - 6 / k} y={p.altura - 6 / k} width={12 / k} height={12 / k}
                    fill="#FFFFFF" stroke="#3D6FE0" strokeWidth={1.5 / k} />
                )}
              </svg>
            )}
            {sobreposicao && (
              <svg className="dz-guias" aria-label={comCaneta ? `Área da ${NOME_DA_FERRAMENTA[ferramenta].toLowerCase()}` : 'Nós do caminho'}
                viewBox={`0 0 ${p.largura} ${p.altura}`} width={p.largura * k} height={p.altura * k}
                onPointerDown={comCaneta ? canetaApertou : undefined}
                onPointerMove={e => { canetaArrastou(e); arrastouNo(e); }}
                onPointerUp={() => { arrasteDaCaneta.current = null; soltouNo(); }}
                style={{ pointerEvents: comCaneta ? 'all' : 'none' }}>
                {rascunho && (
                  <>
                    <path d={dDoContorno(rascunho)} fill="none" stroke="#3D6FE0" strokeWidth={1.5 / k} />
                    {rascunho.nos.map((n, i) => (
                      <rect key={i} x={n.x - 3 / k} y={n.y - 3 / k} width={6 / k} height={6 / k}
                        fill={i === 0 ? '#3D6FE0' : '#FFFFFF'} stroke="#3D6FE0" strokeWidth={1 / k} />
                    ))}
                  </>
                )}
                {caminhoNaMao && caminhoNaMao.tipo === 'caminho' && caminhoNaMao.contornos.map((c, ci) => c.nos.map((n, ni) => {
                  const escolhido = noEscolhido?.c === ci && noEscolhido.n === ni;
                  return (
                    <g key={`${ci}-${ni}`}>
                      {escolhido && (['entrada', 'saida'] as const).map(lado => n[lado] && (
                        <g key={lado}>
                          <line x1={n.x} y1={n.y} x2={n[lado]!.x} y2={n[lado]!.y} stroke="#3D6FE0" strokeWidth={1 / k} />
                          <circle cx={n[lado]!.x} cy={n[lado]!.y} r={4 / k} fill="#FFFFFF" stroke="#3D6FE0" strokeWidth={1 / k}
                            role="button" aria-label={`Alça de ${lado === 'entrada' ? 'entrada' : 'saída'} do nó ${ni + 1}`}
                            style={{ pointerEvents: 'all', cursor: 'move' }}
                            onPointerDown={e => apertouNo(lado, { c: ci, n: ni }, e)} />
                        </g>
                      ))}
                      <rect x={n.x - 4 / k} y={n.y - 4 / k} width={8 / k} height={8 / k}
                        fill={escolhido ? '#3D6FE0' : '#FFFFFF'} stroke="#3D6FE0" strokeWidth={1 / k}
                        transform={n.tipo === 'suave' ? `rotate(45 ${n.x} ${n.y})` : undefined}
                        role="button" aria-label={`Nó ${ni + 1}${c.nos.length && caminhoNaMao.contornos.length > 1 ? ` do contorno ${ci + 1}` : ''}`}
                        style={{ pointerEvents: 'all', cursor: 'move' }}
                        onPointerDown={e => {
                          if (ferramenta === 'tesoura') { e.stopPropagation(); cortarNo(ci, ni); return; }
                          apertouNo('no', { c: ci, n: ni }, e);
                        }} />
                    </g>
                  );
                }))}
              </svg>
            )}
            {laco && (() => {
              const c = caixaEntre(laco.x0, laco.y0, laco.x1, laco.y1);
              return <div className="dz-laco" aria-hidden="true"
                style={{ left: c.x * k, top: c.y * k, width: c.largura * k, height: c.altura * k }} />;
            })()}
          </div>
        </div>

        </div>

        <div className="dz-direita">
          <div className="dz-abas" role="tablist">
            <button type="button" role="tab" className="dz-aba" aria-selected={aba === 'propriedades'} onClick={() => setAba('propriedades')}>Propriedades</button>
            <button type="button" role="tab" className="dz-aba" aria-selected={aba === 'cores'} onClick={() => setAba('cores')}>Cores</button>
            {medidorAberto && (
              <button type="button" role="tab" className="dz-aba" aria-selected={aba === 'medidor'} onClick={() => setAba('medidor')}>Contraste</button>
            )}
            {tamanhosAbertos && (
              <button type="button" role="tab" className="dz-aba" aria-selected={aba === 'tamanhos'} onClick={() => setAba('tamanhos')}>Tamanhos</button>
            )}
          </div>
          {recado && <p className="dz-aviso dz-recado" role="status">{recado}</p>}
          {aba === 'propriedades' && (
            <Propriedades prancha={p} selecionados={selecionados}
              mudarSelecionados={nosSelecionados}
              mudarPranchaAtiva={f => naPrancha(f)}
              no={caminhoNaMao && noEscolhido && caminhoNaMao.tipo === 'caminho'
                ? caminhoNaMao.contornos[noEscolhido.c]?.nos[noEscolhido.n] ?? null : null}
              mudarNo={mudarNoEscolhido} aoUsar={usou} />
          )}
          {aba === 'propriedades' && selecionados.length === 0 && (
            <PainelDeGuias guias={guias} largura={p.largura} altura={p.altura}
              travadas={guiasTravadas} aoPor={novaGuia} aoTirar={tirarGuia} />
          )}
          {aba === 'cores' && (
            <CoresDoDocumento arte={arte} prova={prova}
              mudarPaleta={(papel, hex) => aplicar({ ...arte, paleta: { ...arte.paleta, [papel]: hex } })} />
          )}
          {aba === 'medidor' && <MedidorDeContraste prancha={p} texto={textoSelecionado} />}
          {aba === 'tamanhos' && (
            <div className="dz-secao">
              <div className="dz-secao-titulo"><span>Em três tamanhos</span></div>
              <div className="dz-tamanhos">
                {TAMANHOS_DO_ICONE.map(t => (
                  <figure key={t} className="dz-tamanho">
                    <DesenhoDaPrancha prancha={p} escala={t / p.largura} rotulo={`${p.nome} em ${t} pixels`} />
                    <figcaption>{t} px</figcaption>
                  </figure>
                ))}
              </div>
              <p className="dz-nota">Cada pixel do de 16 é um quadrado de {fmt(p.largura / 16, 0)} unidades da prancha.</p>
            </div>
          )}
        </div>
      </div>

      <div className="dz-status">
        <span>{p.nome} · {p.largura} × {p.altura} px</span>
        <span>{selecao.length === 0 ? 'Nada selecionado' : selecao.length === 1 ? '1 selecionado' : `${selecao.length} selecionados`}</span>
        <label className="cr-zoom">Zoom
          <select aria-label="Zoom" value={String(zoom)} onChange={e => setZoom(Number(e.target.value))}>
            {ZOOMS.map(z => <option key={z} value={z}>{Math.round(escala * z * 100)}%</option>)}
          </select>
        </label>
        <span>{NOME_DA_FERRAMENTA[ferramenta]}</span>
        {rascunho && <span>Caneta: clique para pôr nós, arraste para curvar, Enter termina, clique no primeiro fecha</span>}
        {visao !== 'normal' && <span>Simulando: {visao === 'deuteranopia' ? 'deuteranopia' : 'tons de cinza'}</span>}
        {prova && <span>Prova de impressão</span>}
      </div>
    </div>
  );
}

/** A lista de camadas, com os filhos de cada grupo recuados embaixo dele. */
function ListaDeCamadas({ objetos, selecao, profundidade, aoEscolher }: {
  objetos: Objeto[]; selecao: string[]; profundidade: number;
  aoEscolher: (id: string, somar: boolean) => void;
}) {
  return (
    <>
      {[...objetos].reverse().map(o => (
        <div key={o.id}>
          <button type="button" className="dz-lista-item" aria-selected={selecao.includes(o.id)}
            style={{ paddingLeft: 6 + profundidade * 14 }}
            disabled={o.tipo === 'referencia'}
            onClick={e => aoEscolher(o.id, e.shiftKey || e.ctrlKey || e.metaKey)}>
            {o.tipo === 'texto' ? <Type className="w-3 h-3" aria-hidden="true" />
              : o.tipo === 'grupo' ? <Group className="w-3 h-3" aria-hidden="true" />
                : o.tipo === 'caminho' ? <Spline className="w-3 h-3" aria-hidden="true" />
                  : <Square className="w-3 h-3" aria-hidden="true" />}
            {o.nome}{o.tipo === 'referencia' ? ' (bloqueada)' : ''}
          </button>
          {o.tipo === 'grupo' && (
            <ListaDeCamadas objetos={o.filhos} selecao={selecao} profundidade={profundidade + 1} aoEscolher={aoEscolher} />
          )}
        </div>
      ))}
    </>
  );
}

/* ── O painel de propriedades ─────────────────────────────────────────────── */

/** O valor comum aos selecionados, ou nada quando eles divergem. */
function comum<T>(os: Objeto[], ler: (o: Objeto) => T | undefined): T | undefined {
  const vs = os.map(ler);
  return vs.every(v => v === vs[0]) ? vs[0] : undefined;
}

function CampoNumero({ rotulo, valor, aoMudar, passo = 1, minimo, desligado }: {
  rotulo: string; valor: number | undefined; aoMudar: (n: number) => void;
  passo?: number; minimo?: number; desligado?: boolean;
}) {
  const [rascunho, setRascunho] = useState(valor === undefined ? '' : String(valor));
  useEffect(() => { setRascunho(valor === undefined ? '' : String(valor)); }, [valor]);
  const confirmar = () => {
    const n = Number(rascunho.replace(',', '.'));
    if (rascunho.trim() === '' || !Number.isFinite(n)) { setRascunho(valor === undefined ? '' : String(valor)); return; }
    if (n !== valor) aoMudar(minimo !== undefined ? Math.max(minimo, n) : n);
  };
  return (
    <label className="dz-campo">
      {rotulo}
      <input className="dz-entrada" inputMode="decimal" value={rascunho} placeholder={valor === undefined ? 'Vários' : ''}
        disabled={desligado} aria-label={rotulo} data-passo={passo}
        onChange={e => setRascunho(e.target.value)} onBlur={confirmar}
        onKeyDown={e => { if (e.key === 'Enter') confirmar(); }} />
    </label>
  );
}

function CampoCor({ rotulo, valor, aoMudar }: { rotulo: string; valor: string | undefined; aoMudar: (hex: string) => void }) {
  const [rascunho, setRascunho] = useState(valor ?? '');
  useEffect(() => { setRascunho(valor ?? ''); }, [valor]);
  const confirmar = (v: string) => {
    const hex = v.startsWith('#') ? v : `#${v}`;
    if (ehHex(hex)) { if (hex.toUpperCase() !== valor?.toUpperCase()) aoMudar(hex.toUpperCase()); }
    else setRascunho(valor ?? '');
  };
  return (
    <label className="dz-campo dz-campo-largo">
      {rotulo}
      <span className="dz-linha-cor">
        <input type="color" className="dz-entrada-cor" value={valor && ehHex(valor) ? valor.toLowerCase() : '#000000'}
          aria-label={`${rotulo} (seletor)`} onChange={e => aoMudar(e.target.value.toUpperCase())} />
        <input className="dz-entrada" value={rascunho} aria-label={rotulo} placeholder={valor === undefined ? 'Vários' : ''}
          onChange={e => setRascunho(e.target.value)} onBlur={e => confirmar(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') confirmar((e.target as HTMLInputElement).value); }} />
      </span>
    </label>
  );
}

/**
 * As guias pelo número, ao lado das que se puxam da régua.
 *
 * Puxar da régua é o gesto de todo programa, e é de mouse: no celular o dedo
 * na régua rola a mesa, e quem navega por teclado não arrasta nada. Digitar a
 * posição é o outro caminho que os programas também têm, e é o que faz a
 * guia cair exatamente no 300 que a construção do emblema pede.
 */
function PainelDeGuias({ guias, largura, altura, travadas, aoPor, aoTirar }: {
  guias: { x: number[]; y: number[] }; largura: number; altura: number; travadas: boolean;
  aoPor: (eixo: 'x' | 'y', valor: number) => void; aoTirar: (eixo: 'x' | 'y', indice: number) => void;
}) {
  const [x, setX] = useState('');
  const [y, setY] = useState('');
  const por = (eixo: 'x' | 'y', texto: string, limpar: () => void) => {
    const v = Number(texto.replace(',', '.'));
    if (texto.trim() === '' || !Number.isFinite(v)) return;
    aoPor(eixo, Math.round(v));
    limpar();
  };
  return (
    <div className="dz-secao">
      <div className="dz-secao-titulo"><span>Guias</span></div>
      <p className="dz-nota">Puxe uma guia da régua de cima ou da esquerda, ou digite onde ela fica.</p>
      <div className="dz-campos">
        {([['x', 'Guia vertical em x', x, setX, largura], ['y', 'Guia horizontal em y', y, setY, altura]] as const).map(([eixo, rotulo, v, set, max]) => (
          <label key={eixo} className="dz-campo dz-campo-largo">
            {rotulo}
            <span style={{ display: 'flex', gap: 4 }}>
              <input className="dz-entrada" inputMode="decimal" aria-label={rotulo} value={v} disabled={travadas}
                placeholder={`0 a ${max}`} onChange={e => set(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') por(eixo, v, () => set('')); }} />
              <button type="button" className="dz-bt" disabled={travadas} onClick={() => por(eixo, v, () => set(''))}>Pôr</button>
            </span>
          </label>
        ))}
      </div>
      {(guias.x.length > 0 || guias.y.length > 0) && (
        <div className="dz-guias-lista">
          {(['x', 'y'] as const).flatMap(eixo => guias[eixo].map((v, i) => (
            <button key={`${eixo}${i}`} type="button" className="dz-bt" disabled={travadas}
              aria-label={`Tirar a guia ${eixo === 'x' ? 'vertical' : 'horizontal'} em ${v}`} onClick={() => aoTirar(eixo, i)}>
              {eixo === 'x' ? '│' : '─'} {v} ×
            </button>
          )))}
        </div>
      )}
    </div>
  );
}

function Propriedades({ prancha, selecionados: os, mudarSelecionados, mudarPranchaAtiva, no, mudarNo, aoUsar }: {
  prancha: Prancha;
  /** A cor de preenchimento e a de traço também são ferramentas, e avisam quando pintam. */
  aoUsar?: (ferramenta: string) => void;
  selecionados: Objeto[];
  mudarSelecionados: (f: (o: Objeto) => Objeto) => void;
  mudarPranchaAtiva: (f: (p: Prancha) => Prancha) => void;
  /** O nó que a ferramenta de nós tem na mão, quando tem. */
  no?: No | null;
  mudarNo?: (f: (c: Contorno, n: number) => Contorno) => void;
}) {
  if (os.length === 0) {
    return (
      <div className="dz-secao">
        <div className="dz-secao-titulo"><span>Prancha</span></div>
        <div className="dz-campos">
          <CampoTexto rotulo="Nome da prancha" valor={prancha.nome}
            aoMudar={nome => mudarPranchaAtiva(q => ({ ...q, nome: nome.trim() || q.nome }))} />
          <CampoCor rotulo="Fundo da prancha" valor={prancha.fundo}
            aoMudar={hex => mudarPranchaAtiva(q => ({ ...q, fundo: hex }))} />
          <label className="dz-campo dz-campo-largo">
            Tamanho da prancha
            <select className="dz-entrada" aria-label="Tamanho da prancha" value={`${prancha.largura}x${prancha.altura}`}
              onChange={e => {
                const [l, a] = e.target.value.split('x').map(Number);
                mudarPranchaAtiva(q => comTamanho(q, l, a));
              }}>
              {!TAMANHOS_DE_PRANCHA.some(t => t.largura === prancha.largura && t.altura === prancha.altura) && (
                <option value={`${prancha.largura}x${prancha.altura}`}>Personalizado · {prancha.largura} × {prancha.altura}</option>
              )}
              {TAMANHOS_DE_PRANCHA.map(t => (
                <option key={t.nome} value={`${t.largura}x${t.altura}`}>{t.nome} · {t.largura} × {t.altura}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="dz-nota" style={{ marginTop: 8 }}>
          Clique num objeto da prancha, ou na lista de camadas, para ver as propriedades dele. Shift + clique soma à seleção.
        </p>
      </div>
    );
  }

  const ts = os.filter((o): o is Texto => o.tipo === 'texto');
  const soTextos = ts.length === os.length;
  const formas = os.filter(o => o.tipo === 'retangulo' || o.tipo === 'elipse' || o.tipo === 'caminho');
  const comAltura = os.every(o => o.tipo !== 'texto' && o.tipo !== 'grupo');
  const soCaminhos = os.every(o => o.tipo === 'caminho');
  /* O caminho e o grupo têm a caixa dos contornos, que raramente é inteira:
     duas casas, como o arquivo exportado escreve. */
  const curto = (n: number) => Math.round(n * 100) / 100;
  const set = (f: (o: Objeto) => Objeto) => mudarSelecionados(f);
  const doTexto = (f: (t: Texto) => Texto) => set(o => (o.tipo === 'texto' ? f(o) : o));

  return (
    <>
      <div className="dz-secao">
        <div className="dz-secao-titulo">
          <span>{os.length === 1 ? os[0].nome : `${os.length} objetos`}</span>
        </div>
        <div className="dz-campos">
          {os.length === 1 && (
            <CampoTexto rotulo="Nome da camada" valor={os[0].nome}
              aoMudar={nome => set(o => ({ ...o, nome }))} />
          )}
          <CampoNumero rotulo="X" valor={comum(os, o => curto(o.x))} aoMudar={n => set(o => posicionar(o, n, o.y))} />
          <CampoNumero rotulo="Y" valor={comum(os, o => curto(o.y))} aoMudar={n => set(o => posicionar(o, o.x, n))} />
          <CampoNumero rotulo="L" valor={comum(os, o => curto(o.largura))} minimo={1}
            aoMudar={n => set(o => (o.tipo === 'grupo'
              ? (o.largura > 0 ? escalarPorIgual(o, n / o.largura) : o)
              : redimensionar(o, n, undefined)))} />
          <CampoNumero rotulo="A" valor={comum(os, o => curto(alturaDe(o)))} minimo={1} desligado={!comAltura}
            aoMudar={n => set(o => redimensionar(o, undefined, n))} />
        </div>
        {!comAltura && (
          <p className="dz-nota" style={{ marginTop: 6 }}>
            {os.some(o => o.tipo === 'grupo')
              ? 'O grupo cresce por igual: mudar a largura leva a altura, a letra e o traço junto.'
              : 'A altura de um texto sai das linhas dele.'}
          </p>
        )}
      </div>

      {os.some(o => o.tipo === 'grupo') && (
        <div className="dz-secao">
          <div className="dz-secao-titulo"><span>Cores do grupo</span></div>
          <div className="dz-campos">
            <CampoCor rotulo="Recolorir tudo"
              valor={(() => { const ts = [...new Set(os.flatMap(tintasDe))]; return ts.length === 1 ? ts[0].toUpperCase() : undefined; })()}
              aoMudar={hex => set(o => recolorir(o, hex))} />
          </div>
          <p className="dz-nota" style={{ marginTop: 6 }}>Pinta preenchimento, traço e letra de uma cor só.</p>
        </div>
      )}

      {soTextos && (
        <div className="dz-secao">
          <div className="dz-secao-titulo"><span>Texto</span></div>
          <div className="dz-campos">
            {ts.length === 1 && (
              <label className="dz-campo dz-campo-largo">
                Conteúdo
                <TextoEditavel valor={ts[0].texto} aoMudar={v => doTexto(t => ({ ...t, texto: v }))} />
              </label>
            )}
            <div className="dz-campo dz-campo-largo">
              Família
              <SeletorDeFonte valor={comum(ts, o => (o as Texto).familia)} amostra={ts[0]?.texto}
                aoEscolher={f => doTexto(t => ({ ...t, familia: f }))} />
            </div>
            <label className="dz-campo">
              Peso
              <select className="dz-entrada" aria-label="Peso" value={String(comum(ts, o => (o as Texto).peso) ?? '')}
                onChange={e => doTexto(t => ({ ...t, peso: Number(e.target.value) as 400 | 700 }))}>
                {comum(ts, o => (o as Texto).peso) === undefined && <option value="">Vários</option>}
                <option value="400">Normal</option>
                <option value="700">Negrito</option>
              </select>
            </label>
            <CampoNumero rotulo="Corpo" valor={comum(ts, o => (o as Texto).corpo)} minimo={6}
              aoMudar={n => doTexto(t => ({ ...t, corpo: n }))} />
            <CampoNumero rotulo="Entrelinha" valor={comum(ts, o => (o as Texto).entrelinha)} passo={0.05} minimo={0.8}
              aoMudar={n => doTexto(t => ({ ...t, entrelinha: Math.round(n * 100) / 100 }))} />
            <div className="dz-campo">
              Alinhamento
              <span className="dz-segmentos">
                {(['esquerda', 'centro', 'direita'] as const).map(a => (
                  <button key={a} type="button" className="dz-bt" aria-pressed={comum(ts, o => (o as Texto).alinhamento) === a}
                    aria-label={`Texto ${a === 'centro' ? 'centrado' : `à ${a}`}`}
                    onClick={() => doTexto(t => ({ ...t, alinhamento: a }))}>
                    {a === 'esquerda' ? 'E' : a === 'centro' ? 'C' : 'D'}
                  </button>
                ))}
              </span>
            </div>
            <CampoCor rotulo="Cor do texto" valor={comum(ts, o => (o as Texto).cor)}
              aoMudar={hex => doTexto(t => ({ ...t, cor: hex }))} />
          </div>
        </div>
      )}

      {no && mudarNo && (
        <div className="dz-secao" aria-label="Nó escolhido">
          <div className="dz-secao-titulo"><span>Nó escolhido</span></div>
          <div className="dz-campos">
            <CampoNumero rotulo="X do nó" valor={curto(no.x)} aoMudar={x => mudarNo((c, n) => moverNo(c, n, x, c.nos[n].y))} />
            <CampoNumero rotulo="Y do nó" valor={curto(no.y)} aoMudar={y => mudarNo((c, n) => moverNo(c, n, c.nos[n].x, y))} />
            <div className="dz-campo dz-campo-largo">
              Tipo do nó
              <span className="dz-segmentos">
                <button type="button" className="dz-bt" aria-pressed={no.tipo === 'canto'}
                  onClick={() => mudarNo((c, n) => trocarTipo(c, n, 'canto'))}>Canto</button>
                <button type="button" className="dz-bt" aria-pressed={no.tipo === 'suave'}
                  onClick={() => mudarNo((c, n) => trocarTipo(c, n, 'suave'))}>Suave</button>
              </span>
            </div>
          </div>
        </div>
      )}

      {formas.length === os.length && (
        <div className="dz-secao">
          <div className="dz-secao-titulo"><span>Preenchimento e traço</span></div>
          <div className="dz-campos">
            {/* Sem preenchimento não há cor a mostrar: o campo vazio diria
                "Vários", que é o que ele diz de uma seleção com cores
                diferentes, e um caminho só não tem várias. A caixa logo abaixo
                é quem diz o estado. */}
            {!os.every(o => o.tipo === 'caminho' && o.preenchimento === null) && (
              <CampoCor rotulo="Preenchimento" valor={comum(os, o => (
                o.tipo === 'retangulo' || o.tipo === 'elipse' || o.tipo === 'caminho' ? o.preenchimento ?? undefined : undefined))}
                aoMudar={hex => { set(o => (o.tipo === 'retangulo' || o.tipo === 'elipse' || o.tipo === 'caminho' ? { ...o, preenchimento: hex } : o)); aoUsar?.('Preenchimento'); }} />
            )}
            {soCaminhos && (
              <label className="dz-campo dz-campo-largo dz-caixa">
                <input type="checkbox" checked={os.every(o => o.tipo === 'caminho' && o.preenchimento === null)}
                  onChange={e => set(o => (o.tipo === 'caminho'
                    ? { ...o, preenchimento: e.target.checked ? null : o.preenchimento ?? '#D9D9D9' } : o))} />
                Sem preenchimento
              </label>
            )}
            <label className="dz-campo dz-campo-largo dz-caixa">
              <input type="checkbox" checked={os.every(o => tracoDe(o))}
                onChange={e => set(o => comTraco(o, e.target.checked ? { cor: '#1F2A24', espessura: 2, extremidade: 'reta' } : null))} />
              Traço
            </label>
            {os.every(o => tracoDe(o)) && <>
              <CampoCor rotulo="Cor do traço" valor={comum(os, o => tracoDe(o)?.cor)}
                aoMudar={cor => { set(o => comTraco(o, { ...tracoDe(o)!, cor })); aoUsar?.('Traço'); }} />
              <CampoNumero rotulo="Espessura do traço" valor={comum(os, o => tracoDe(o)?.espessura)} minimo={0.5}
                aoMudar={espessura => { set(o => comTraco(o, { ...tracoDe(o)!, espessura })); aoUsar?.('Traço'); }} />
              <label className="dz-campo">
                Extremidade
                <select className="dz-entrada" aria-label="Extremidade do traço"
                  value={comum(os, o => tracoDe(o)?.extremidade) ?? ''}
                  onChange={e => set(o => comTraco(o, { ...tracoDe(o)!, extremidade: e.target.value as Extremidade }))}>
                  {comum(os, o => tracoDe(o)?.extremidade) === undefined && <option value="">Várias</option>}
                  {(Object.keys(NOME_DA_EXTREMIDADE) as Extremidade[]).map(x => (
                    <option key={x} value={x}>{NOME_DA_EXTREMIDADE[x]}</option>
                  ))}
                </select>
              </label>
            </>}
          </div>
        </div>
      )}
    </>
  );
}

const tracoDe = (o: Objeto): Traco | null =>
  (o.tipo === 'retangulo' || o.tipo === 'elipse' || o.tipo === 'caminho' ? o.traco ?? null : null);

const comTraco = (o: Objeto, traco: Traco | null): Objeto =>
  (o.tipo === 'retangulo' || o.tipo === 'elipse' || o.tipo === 'caminho' ? { ...o, traco } : o);

/** Um campo de texto de uma linha, gravado ao sair: um passo do Ctrl+Z por nome, e não por letra. */
function CampoTexto({ rotulo, valor, aoMudar }: { rotulo: string; valor: string; aoMudar: (v: string) => void }) {
  const [rascunho, setRascunho] = useState(valor);
  useEffect(() => { setRascunho(valor); }, [valor]);
  const confirmar = () => { if (rascunho.trim() && rascunho !== valor) aoMudar(rascunho.trim()); else setRascunho(valor); };
  return (
    <label className="dz-campo dz-campo-largo">
      {rotulo}
      <input className="dz-entrada" aria-label={rotulo} value={rascunho}
        onChange={e => setRascunho(e.target.value)} onBlur={confirmar}
        onKeyDown={e => { if (e.key === 'Enter') confirmar(); }} />
    </label>
  );
}

/** O conteúdo do texto, gravado ao sair do campo: um passo do Ctrl+Z por edição, e não por letra. */
function TextoEditavel({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const [rascunho, setRascunho] = useState(valor);
  useEffect(() => { setRascunho(valor); }, [valor]);
  return (
    <textarea className="dz-entrada" rows={3} aria-label="Conteúdo do texto" value={rascunho}
      onChange={e => setRascunho(e.target.value)}
      onBlur={() => { if (rascunho !== valor) aoMudar(rascunho); }} />
  );
}

/* ── As cores do documento ────────────────────────────────────────────────── */

function CoresDoDocumento({ arte, prova, mudarPaleta }: {
  arte: Arte; prova: boolean; mudarPaleta: (papel: Papel, hex: string) => void;
}) {
  const { fundo, texto } = arte.paleta;
  return (
    <div className="dz-secao">
      <div className="dz-secao-titulo"><span>Cores do documento</span></div>
      {PAPEIS.map(papel => {
        const hex = arte.paleta[papel];
        const hsl = hex ? hslDe(hex) : null;
        const rgb = hex ? hexToRgb(hex) : null;
        const mostrada = hex ? (prova ? provaDeImpressao(hex) : hex) : 'transparent';
        const mudarHsl = (campo: 'h' | 's' | 'l', n: number) => {
          if (!hsl) return;
          const novo = { ...hsl, [campo]: campo === 'h' ? ((n % 360) + 360) % 360 : Math.max(0, Math.min(100, n)) / 100 };
          mudarPaleta(papel, hexDeHsl(novo));
        };
        return (
          <div key={papel} className="dz-cor" role="group" aria-label={`Cor ${NOME_DO_PAPEL[papel]}`}>
            <div className="dz-cor-cabeca">
              <span className="dz-amostra" style={{ background: mostrada }} aria-hidden="true" />
              {NOME_DO_PAPEL[papel]}
            </div>
            <div className="dz-campos">
              <CampoCor rotulo={`${NOME_DO_PAPEL[papel]} (hexadecimal)`} valor={hex ?? undefined} aoMudar={h => mudarPaleta(papel, h)} />
            </div>
            {hsl && (
              <div className="dz-campos dz-campos-hsl">
                <CampoNumero rotulo={`${NOME_DO_PAPEL[papel]} — H`} valor={Math.round(hsl.h)} aoMudar={n => mudarHsl('h', n)} />
                <CampoNumero rotulo={`${NOME_DO_PAPEL[papel]} — S`} valor={Math.round(hsl.s * 100)} aoMudar={n => mudarHsl('s', n)} />
                <CampoNumero rotulo={`${NOME_DO_PAPEL[papel]} — L`} valor={Math.round(hsl.l * 100)} aoMudar={n => mudarHsl('l', n)} />
              </div>
            )}
            {hex && rgb && (
              <p className="dz-nota">
                RGB {rgb.r}, {rgb.g}, {rgb.b} · CMYK {cmykDe(hex).join(', ')}
              </p>
            )}
            {hex && foraDaGama(hex) && (
              <p className="dz-aviso">Fora da gama de impressão: no papel esta cor sai mais apagada.</p>
            )}
            {papel === 'texto' && fundo && texto && (
              <p className="dz-nota">Sobre o fundo: {fmt(contrastRatio(texto, fundo), 2)}:1</p>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ── O medidor de contraste ───────────────────────────────────────────────── */

/**
 * O plugin de contraste: relata a medida, e não julga a tarefa.
 *
 * Diz a razão, o mínimo das diretrizes para aquele tamanho de letra e se a
 * medida fica acima ou abaixo dele — que é o que um medidor de verdade
 * escreve. Nunca diz "tarefa cumprida": é a regra do painel de
 * acessibilidade da CC-ES011.
 */
function MedidorDeContraste({ prancha, texto }: { prancha: Prancha; texto: Texto | null }) {
  if (!texto) {
    return (
      <div className="dz-secao">
        <div className="dz-secao-titulo"><span>Medidor de contraste</span></div>
        <p className="dz-nota">Clique num texto da prancha para medir o contraste dele com o que está atrás.</p>
      </div>
    );
  }
  const razao = contrasteDoTexto(prancha, texto);
  const minimo = contrasteMinimo(texto);
  const fundos = fundosDoTexto(prancha, texto);
  return (
    <div className="dz-secao" aria-live="polite">
      <div className="dz-secao-titulo"><span>Medidor de contraste</span></div>
      <p className="dz-nota">{texto.nome}</p>
      <div className="dz-medida">{fmt(razao, 2)}:1</div>
      <div className="dz-linha-cor" style={{ margin: '6px 0' }}>
        <span className="dz-amostra" style={{ background: texto.cor }} aria-hidden="true" />
        <span className="dz-nota">Texto {texto.cor}</span>
      </div>
      {fundos.map(f => (
        <div key={f} className="dz-linha-cor" style={{ marginBottom: 6 }}>
          <span className="dz-amostra" style={{ background: f }} aria-hidden="true" />
          <span className="dz-nota">Atrás {f}</span>
        </div>
      ))}
      {fundos.length > 1 && <p className="dz-nota">Sobre foto vale o pior trecho: é por onde a letra passa.</p>}
      <p className="dz-nota">
        {ehTextoGrande(texto) ? 'Texto grande' : 'Texto normal'}: mínimo de {fmt(minimo, 1)}:1.
      </p>
      <p className={razao >= minimo ? 'dz-nota' : 'dz-aviso'}>
        {razao >= minimo ? 'Acima do mínimo.' : 'Abaixo do mínimo.'}
      </p>
    </div>
  );
}
