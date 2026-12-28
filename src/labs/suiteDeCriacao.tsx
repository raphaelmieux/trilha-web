import { useEffect, useRef, type PointerEvent as EventoDePonteiro, type ReactNode } from 'react';
import {
  ArrowLeftToLine, ArrowRightToLine, Bandage, Blend, Bone, Camera, ChevronRight, Circle, Columns2, Crop, Droplet, Eraser, FileText, Frame, Gauge, Hand, Hexagon, History,
  Image as IconeDeImagem, Lasso, Maximize2, MousePointer, Music, MousePointer2, Move, MoveHorizontal, PaintBucket, Paintbrush,
  PenTool, Pencil, Pipette, RectangleHorizontal, RotateCcw, RotateCw, FlipHorizontal2, Route, Ruler, Scaling, Scissors, Slash, Slice, Sparkles,
  Spline, Square, SquareDashed, Stamp, Star, StickyNote, Sun, Triangle, Type, Waypoints, Wand2, X, ZoomIn,
} from 'lucide-react';
import {
  FERRAMENTAS_DE_CRIACAO, MENUS_DE_CRIACAO, juntarMenu, naoFazParteDaCriacao, passoDaRegua,
  type EntradaDaJanela, type ProgramaDeCriacao,
} from './menusDeCriacao';

export type { ComandoDoMenu, EntradaDaJanela } from './menusDeCriacao';

/**
 * As peças que os três programas de criação têm em comum.
 *
 * A barra de menus inteira, a coluna de ferramentas, a aba do documento e as
 * réguas. Moram aqui, e não em cada janela, pela decisão de `word.tsx` e
 * `office.tsx`: três cópias divergem no primeiro ajuste, e a vereda passa a
 * mostrar três "programas de criação" que não se parecem um com o outro.
 *
 * O que é de cada programa — quais menus ele tem, que ferramentas, em que
 * ordem — é dado, em `menusDeCriacao.ts`. O que é de cada exercício — que
 * comandos de fato agem — é da janela, que os entrega por rótulo. Nenhuma peça
 * guarda estado: o menu aberto e a ferramenta na mão são da janela.
 *
 * ── As classes do menu são as da janela ──────────────────────────────────
 * A barra de menus desenha com o prefixo de quem a monta (`dz-`, `ft-`,
 * `dg-`): as travas de cada laboratório procuram `.dg-menu-item`, e a folha
 * de cada janela já tem o menu na cor dela. Coluna, aba e régua são `cr-`,
 * uma folha só, com a cor de destaque lida de `--cr-acento` na janela.
 */

/* Comentário dentro deste template não leva crase: fecha a string. */
export const CSS_DA_SUITE_DE_CRIACAO = `
.cr-paleta {
  flex: none; width: 76px; display: flex; flex-wrap: wrap; align-content: flex-start; gap: 2px;
  padding: 6px 4px; overflow-y: auto; background: var(--cr-fundo, #26272B);
  border-right: 1px solid var(--cr-borda, #3A3B41);
}
.cr-ferramenta {
  width: 32px; height: 30px; border-radius: 5px; border: none; background: none;
  color: #D4D4D8; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;
}
.cr-ferramenta:hover { background: #3A3B41; }
.cr-ferramenta[aria-pressed="true"] { background: var(--cr-acento, #3D6FE0); color: #FFFFFF; }
.cr-paleta-divisoria { flex-basis: 100%; height: 1px; margin: 3px 2px; background: var(--cr-borda, #3A3B41); }
.cr-cores { flex-basis: 100%; position: relative; height: 44px; margin-top: 6px; }
.cr-cor-frente, .cr-cor-fundo {
  position: absolute; width: 24px; height: 24px; border-radius: 3px; padding: 0;
  border: 2px solid #E4E4E7; box-shadow: 0 0 0 1px #000000; cursor: pointer;
}
.cr-cor-frente { left: 10px; top: 2px; z-index: 1; }
.cr-cor-fundo { left: 26px; top: 16px; }
.cr-cor-vazia { background: linear-gradient(to top right, #FFFFFF 46%, #E53935 46%, #E53935 54%, #FFFFFF 54%); }
.cr-cor-traco { background: transparent !important; border-width: 6px; }
.cr-abas-doc {
  flex: none; display: flex; align-items: flex-end; gap: 2px; padding: 4px 6px 0;
  background: var(--cr-fundo, #26272B); border-bottom: 1px solid var(--cr-borda, #3A3B41); overflow: hidden;
}
.cr-aba-doc {
  display: inline-flex; align-items: center; gap: 8px; max-width: 100%; padding: 5px 6px 5px 12px;
  border-radius: 6px 6px 0 0; background: #1A1B1E; color: #E4E4E7; font-size: 12px;
  border-top: 2px solid var(--cr-acento, #3D6FE0); white-space: nowrap;
}
.cr-aba-doc-nome { overflow: hidden; text-overflow: ellipsis; }
.cr-aba-doc-fechar {
  width: 18px; height: 18px; border-radius: 3px; border: none; background: none; color: #A1A1AA;
  display: inline-flex; align-items: center; justify-content: center; cursor: pointer;
}
.cr-aba-doc-fechar:hover { background: #3A3B41; color: #FFFFFF; }
.cr-regua { position: absolute; pointer-events: none; overflow: visible; color: #8E9099; }
.cr-regua-fundo { fill: #2B2D31; }
.cr-regua-texto { font: 9px system-ui, 'Segoe UI', Roboto, sans-serif; fill: #A6A8AF; }
.cr-sub { margin-left: 8px; opacity: 0.7; }
.cr-zoom { display: inline-flex; align-items: center; gap: 4px; }
.cr-zoom select {
  background: transparent; color: inherit; border: 1px solid transparent; border-radius: 3px;
  font: inherit; padding: 0 2px; height: 18px;
}
.cr-zoom select:hover, .cr-zoom select:focus { border-color: #4A4B52; outline: none; }
.cr-zoom option { background: #2B2D31; color: #E4E4E7; }
`;

/* ── A barra de menus ──────────────────────────────────────────────────── */

export function BarraDeMenusDeCriacao({ programa, prefixo, aberto, aoAbrir, comandos, aoAvisar }: {
  programa: ProgramaDeCriacao;
  prefixo: 'dz' | 'ft' | 'dg' | 'an' | 'vd';
  aberto: string | null;
  aoAbrir: (id: string | null) => void;
  comandos: Record<string, EntradaDaJanela[]>;
  aoAvisar: (texto: string) => void;
}) {
  const barra = useRef<HTMLDivElement>(null);
  const fechar = useRef(aoAbrir);
  fechar.current = aoAbrir;

  /* Clicar fora fecha, como em todo programa: o menu aberto por engano não
     pode ficar por cima da prancha esperando um Esc que ninguém sabe dar. */
  useEffect(() => {
    if (aberto === null) return;
    const fora = (e: PointerEvent) => {
      if (barra.current && !barra.current.contains(e.target as Node)) fechar.current(null);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  const p = prefixo;
  return (
    <div className={`${p}-menus`} role="menubar" ref={barra}>
      {MENUS_DE_CRIACAO[programa].map(m => (
        <div key={m.id} className={`${p}-menu-ancora`}>
          <button type="button" className={`${p}-menu-botao`} aria-haspopup="menu" aria-expanded={aberto === m.id}
            onClick={() => aoAbrir(aberto === m.id ? null : m.id)}
            onPointerEnter={() => { if (aberto !== null && aberto !== m.id) aoAbrir(m.id); }}>
            {m.nome}
          </button>
          {aberto === m.id && (
            <div className={`${p}-menu`} role="menu" aria-label={m.nome}>
              {juntarMenu(m.itens, comandos[m.id] ?? []).map((x, k) => {
                if (x.tipo === 'divisoria') return <div key={k} className={`${p}-menu-divisoria`} />;
                if (x.tipo === 'secao') return <div key={k} className={`${p}-menu-rotulo`}>{x.rotulo}</div>;
                const rotulo = x.tipo === 'comando' ? x.c.rotulo : x.item.rotulo;
                /* Atalho anunciado é atalho que funciona: o do item que a janela
                   não tem não se escreve, senão o Ctrl+N prometeria um documento
                   novo e abriria uma janela do navegador. */
                const atalho = x.tipo === 'comando' ? x.atalho : undefined;
                const sub = x.tipo === 'comando' ? x.sub : x.item.sub;
                const marcado = x.tipo === 'comando' ? x.c.marcado : undefined;
                return (
                  <button key={k} type="button" className={`${p}-menu-item`}
                    role={marcado === undefined ? 'menuitem' : 'menuitemcheckbox'} aria-checked={marcado}
                    aria-haspopup={sub ? 'menu' : undefined}
                    onClick={() => {
                      aoAbrir(null);
                      if (x.tipo === 'comando') x.c.acao();
                      else aoAvisar(naoFazParteDaCriacao(programa, rotulo.replace(/…$/, '')));
                    }}>
                    <span>{rotulo}</span>
                    {atalho && <span className={`${p}-menu-atalho`}>{atalho}</span>}
                    {sub && <ChevronRight className="w-3.5 h-3.5 cr-sub" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

/* ── A coluna de ferramentas ───────────────────────────────────────────── */

const ICONE_DA_FERRAMENTA: Record<string, typeof Type> = {
  'Selecionar (V)': MousePointer2, 'Editar nós (A)': Spline, 'Prancheta (Shift+O)': Frame, 'Prancheta': Frame,
  'Caneta (P)': PenTool, 'Curvatura (Shift+~)': Waypoints, 'Lápis (N)': Pencil, 'Lápis': Pencil,
  'Texto (T)': Type, 'Texto no caminho': Route, 'Texto no caminho (Shift+T)': Route,
  'Linha (\\)': Slash, 'Retângulo (R)': Square, 'Elipse (E)': Circle, 'Triângulo': Triangle, 'Polígono': Hexagon, 'Estrela': Star,
  'Pincel (B)': Paintbrush, 'Borracha (Shift+E)': Eraser, 'Borracha (E)': Eraser, 'Tesoura (C)': Scissors,
  'Girar': RotateCw, 'Refletir (O)': FlipHorizontal2, 'Escala (S)': Scaling, 'Largura (Shift+W)': MoveHorizontal,
  'Gradiente (G)': Blend, 'Degradê (G)': Blend, 'Conta-gotas (I)': Pipette, 'Mão (H)': Hand, 'Zoom (Z)': ZoomIn,
  'Mover (V)': Move, 'Letreiro retangular (M)': SquareDashed, 'Laço (L)': Lasso, 'Seleção rápida': Sparkles,
  'Varinha (W)': Wand2, 'Recortar (C)': Crop, 'Fatia': Slice, 'Régua': Ruler, 'Medida (K)': Ruler,
  'Pincel de recuperação para manchas (J)': Bandage, 'Carimbo (S)': Stamp, 'Pincel de histórico (Y)': History,
  'Balde de tinta': PaintBucket, 'Desfoque': Droplet, 'Subexposição (O)': Sun, 'Texto horizontal (T)': Type,
  'Seleção de demarcador (A)': MousePointer, 'Retângulo (U)': RectangleHorizontal,
  'Seleção direta (A)': MousePointer, 'Página (Shift+P)': FileText, 'Espaço (U)': Columns2,
  'Quadro de texto (T)': Type, 'Quadro de imagem (F)': IconeDeImagem, 'Retângulo (M)': Square, 'Elipse (L)': Circle,
  'Transformação livre (E)': Maximize2, 'Nota': StickyNote,
  'Subseleção (A)': MousePointer, 'Transformação livre (Q)': Maximize2, 'Linha (N)': Slash, 'Elipse (O)': Circle,
  'Lápis (Shift+Y)': Pencil, 'Largura (U)': MoveHorizontal, 'Ossos (M)': Bone, 'Balde de tinta (K)': PaintBucket,
  'Câmera (C)': Camera, 'Girar o papel (Shift+H)': RotateCcw,
  'Seleção (V)': MousePointer2, 'Seleção de faixa para a frente (A)': ArrowRightToLine,
  'Seleção de faixa para trás (Shift+A)': ArrowLeftToLine, 'Edição em cascata (B)': MoveHorizontal,
  'Edição contínua (N)': Columns2, 'Alongar a velocidade (R)': Gauge, 'Remixar': Music, 'Lâmina (C)': Scissors,
  'Deslizar (Y)': Move, 'Escorregar (U)': MoveHorizontal, 'Retângulo': Square, 'Elipse': Circle, 'Texto vertical': Type,
};

/** Uma ferramenta que a janela faz funcionar. */
export interface FerramentaDaJanela { acao: () => void; ativo: boolean }

export function PaletaDeFerramentas({ programa, ferramentas, aoAvisar, cores }: {
  programa: ProgramaDeCriacao;
  /** Por rótulo: as que agem. As outras avisam. */
  ferramentas: Record<string, FerramentaDaJanela>;
  aoAvisar: (texto: string) => void;
  /** O quadrado das cores, embaixo, que cada programa desenha do seu jeito. */
  cores?: ReactNode;
}) {
  const grupos = FERRAMENTAS_DE_CRIACAO[programa];
  const listadas = new Set(grupos.flat());
  /* A ferramenta que a janela tem e a lista não traz entra no fim: o que age
     nunca some da coluna por falta de uma linha neste arquivo. */
  const sobra = Object.keys(ferramentas).filter(r => !listadas.has(r));
  const todos = sobra.length ? [...grupos, sobra] : grupos;
  return (
    <div className="cr-paleta" role="toolbar" aria-label="Ferramentas" aria-orientation="vertical">
      {todos.map((g, k) => (
        <div key={k} style={{ display: 'contents' }}>
          {k > 0 && <span className="cr-paleta-divisoria" aria-hidden="true" />}
          {g.map(rotulo => {
            const f = ferramentas[rotulo];
            const Icone = ICONE_DA_FERRAMENTA[rotulo] ?? Square;
            return (
              <button key={rotulo} type="button" className="cr-ferramenta" title={rotulo} aria-label={rotulo}
                aria-pressed={f ? f.ativo : false}
                onClick={() => (f ? f.acao() : aoAvisar(naoFazParteDaCriacao(programa, `A ferramenta ${rotulo.replace(/ \(.*\)$/, '')}`)))}>
                <Icone className="w-4 h-4" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      ))}
      {cores && <div className="cr-cores">{cores}</div>}
    </div>
  );
}

/* ── A aba do documento ────────────────────────────────────────────────── */

export function AbaDoDocumento({ programa, nome, detalhe, aoAvisar }: {
  programa: ProgramaDeCriacao;
  nome: string;
  /** O que o programa escreve depois do nome: o zoom e o modo de cor. */
  detalhe: string;
  aoAvisar: (texto: string) => void;
}) {
  return (
    <div className="cr-abas-doc" role="tablist" aria-label="Documentos abertos">
      <div className="cr-aba-doc" role="tab" aria-selected="true">
        <span className="cr-aba-doc-nome">{nome} @ {detalhe}</span>
        <button type="button" className="cr-aba-doc-fechar" aria-label="Fechar o documento"
          onClick={() => aoAvisar(naoFazParteDaCriacao(programa, 'Fechar o documento'))}>
          <X className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ── A régua ───────────────────────────────────────────────────────────── */

const ESPESSURA = 16;

/**
 * A régua de cima ou da esquerda, presa à prancha.
 *
 * Ela fica do lado de fora da peça e começa no zero da prancha, que é onde o
 * programa de verdade põe o zero; o que fica antes dele — a sangria do papel —
 * aparece com número negativo, como lá. Não recebe clique: arrastar guia da
 * régua é gesto que o simulador não tem, e uma régua que engolisse o clique
 * tiraria o laço de quem começa a arrastar rente à borda.
 */
export function Regua({ orientacao, inicio, fim, escala, deslocamento = 0, aoPuxar }: {
  orientacao: 'h' | 'v';
  /** Em unidades da prancha: o primeiro e o último valor que a régua cobre. */
  inicio: number;
  fim: number;
  /** Pixels de tela por unidade. */
  escala: number;
  /** Onde, em pixels a partir da borda de quem a contém, fica o começo dela. */
  deslocamento?: number;
  /**
   * Apertar na régua puxa uma guia, que é o gesto de todo programa vetorial.
   * Sem ele a régua não recebe clique nenhum: o laço de quem começa a
   * arrastar rente à borda da prancha passaria por ela sem tropeçar.
   */
  aoPuxar?: (e: EventoDePonteiro) => void;
}) {
  const passo = passoDaRegua(escala);
  const miudo = passo / (passo % 5 === 0 && passo * escala >= 80 ? 10 : 5);
  const comprimento = (fim - inicio) * escala;
  const marcas: { v: number; grande: boolean }[] = [];
  for (let v = Math.ceil(inicio / miudo) * miudo; v <= fim + 1e-9; v += miudo) {
    const r = Math.round(v * 1000) / 1000;
    marcas.push({ v: r, grande: Math.abs(r / passo - Math.round(r / passo)) < 1e-6 });
  }
  const h = orientacao === 'h';
  const posicao = (v: number) => (v - inicio) * escala;
  return (
    <svg className="cr-regua" aria-hidden="true" data-regua={orientacao}
      width={h ? comprimento : ESPESSURA} height={h ? ESPESSURA : comprimento}
      onPointerDown={aoPuxar}
      style={{
        ...(h ? { left: deslocamento, top: -ESPESSURA - 2 } : { top: deslocamento, left: -ESPESSURA - 2 }),
        ...(aoPuxar ? { pointerEvents: 'auto' as const, cursor: h ? 'row-resize' : 'col-resize', touchAction: 'none' as const } : {}),
      }}>
      <rect className="cr-regua-fundo" x={0} y={0} width={h ? comprimento : ESPESSURA} height={h ? ESPESSURA : comprimento} />
      {marcas.map(({ v, grande }) => {
        const t = posicao(v);
        const tam = grande ? ESPESSURA : ESPESSURA * 0.3;
        return h
          ? <line key={v} x1={t} x2={t} y1={ESPESSURA} y2={ESPESSURA - tam} stroke="currentColor" strokeWidth={1} />
          : <line key={v} y1={t} y2={t} x1={ESPESSURA} x2={ESPESSURA - tam} stroke="currentColor" strokeWidth={1} />;
      })}
      {marcas.filter(m => m.grande).map(({ v }) => {
        const t = posicao(v);
        return h
          ? <text key={`t${v}`} className="cr-regua-texto" x={t + 2} y={9}>{v}</text>
          : <text key={`t${v}`} className="cr-regua-texto" x={9} y={t + 2} transform={`rotate(-90 9 ${t + 2})`} textAnchor="end">{v}</text>;
      })}
    </svg>
  );
}
