import type { KeyboardEvent, PointerEvent } from 'react';
import {
  ALTURA, ATOR, CASO, CLASSE_LARGURA, FRONTEIRA, LARGURA, LINHA_DA_CLASSE, NOME_DO_SISTEMA, TOPO_DA_CLASSE,
  alturaDaClasse, tamanhoDe, umElemento,
  type Aba, type Desenho, type Elemento, type Ligacao,
} from './umlDoClube';

/*
 * A prancheta do editor de UML: o ator, o caso de uso, a classe e as linhas,
 * desenhados como a UML os desenha.
 *
 * Mora fora do laboratório pela divisão de sempre: o que é do **programa** —
 * o boneco palito, a elipse, a caixa em três partes, onde a linha encosta e
 * onde a multiplicidade se escreve — fica aqui; o que é do **exercício** —
 * que nomes a lição cobra e o que confere — fica no modelo. E ela não guarda
 * estado nenhum: seleção, arrasto e modo vêm de quem a desenha.
 *
 * Não imita marca nenhuma. O arranjo — paleta à esquerda, prancheta no meio,
 * propriedades à direita, uma aba por diagrama — é o que os editores de UML
 * têm em comum, como o do editor de diagramas da AP045.
 */

interface Props {
  aba: Aba;
  desenho: Desenho;
  selecionada: string | null;
  /** O elemento de onde a próxima linha vai sair, no modo Ligar. */
  origem: string | null;
  aoApertar: (id: string, e: PointerEvent<SVGGElement>) => void;
  aoTeclar: (id: string, e: KeyboardEvent<SVGGElement>) => void;
  aoEscolherLigacao: (id: string) => void;
  aoApertarFundo: () => void;
  aoMover: (e: PointerEvent<SVGSVGElement>) => void;
  aoSoltar: (e: PointerEvent<SVGSVGElement>) => void;
}

const AZUL = '#1570EF';
const TINTA = '#101828';
const FUNDO_DA_PECA = '#FFFFFF';

/** A frase cabe na elipse em duas linhas, cortada na palavra. */
function emDuasLinhas(texto: string, limite = 20): string[] {
  if (texto.length <= limite) return [texto];
  const palavras = texto.split(' ');
  let primeira = '';
  while (palavras.length && (primeira + ' ' + palavras[0]).trim().length <= limite) primeira = `${primeira} ${palavras.shift()}`.trim();
  return [primeira, palavras.join(' ')];
}

/*
  Onde a linha encosta na borda de quem ela liga, e não no centro.

  Linha que termina no centro some debaixo da peça, e a multiplicidade, que se
  escreve perto da ponta, ficaria escrita em cima do nome da classe. A elipse
  tem a conta dela: a borda de um retângulo ficaria longe da curva.
*/
function naBorda(e: Elemento, para: { x: number; y: number }): { x: number; y: number } {
  const dx = para.x - e.x;
  const dy = para.y - e.y;
  if (!dx && !dy) return { x: e.x, y: e.y };
  const { largura, altura } = tamanhoDe(e);
  if (e.tipo === 'caso') {
    const a = largura / 2; const b = altura / 2;
    const k = 1 / Math.sqrt((dx / a) ** 2 + (dy / b) ** 2);
    return { x: e.x + dx * k, y: e.y + dy * k };
  }
  const k = Math.min(
    dx === 0 ? Infinity : (largura / 2) / Math.abs(dx),
    dy === 0 ? Infinity : (altura / 2) / Math.abs(dy),
  );
  return { x: e.x + dx * k, y: e.y + dy * k };
}

/** Onde se escreve a multiplicidade: um pouco para dentro da linha, e um pouco para o lado. */
function lugarDaMultiplicidade(ponta: { x: number; y: number }, outra: { x: number; y: number }) {
  const dx = outra.x - ponta.x; const dy = outra.y - ponta.y;
  const n = Math.hypot(dx, dy) || 1;
  return { x: ponta.x + (dx / n) * 20 + (-dy / n) * 11, y: ponta.y + (dy / n) * 20 + (dx / n) * 11 + 4 };
}

const nomeVisivel = (e: Elemento) => e.nome ?? '(sem nome)';
const TIPO_FALADO: Record<Elemento['tipo'], string> = { ator: 'Ator', caso: 'Caso de uso', classe: 'Classe' };

export default function PranchetaDeUml({
  aba, desenho, selecionada, origem, aoApertar, aoTeclar, aoEscolherLigacao, aoApertarFundo, aoMover, aoSoltar,
}: Props) {
  const desenharLigacao = (l: Ligacao) => {
    const de = umElemento(desenho, l.de);
    const para = umElemento(desenho, l.para);
    if (!de || !para) return null;
    const a = naBorda(de, para);
    const b = naBorda(para, de);
    const escolhida = selecionada === l.id;
    const mDe = aba === 'classes' && l.multDe ? lugarDaMultiplicidade(a, b) : null;
    const mPara = aba === 'classes' && l.multPara ? lugarDaMultiplicidade(b, a) : null;
    const rotulo = aba === 'classes'
      ? `Linha entre ${nomeVisivel(de)} (${l.multDe ?? 'sem multiplicidade'}) e ${nomeVisivel(para)} (${l.multPara ?? 'sem multiplicidade'})`
      : `Linha entre ${nomeVisivel(de)} e ${nomeVisivel(para)}`;
    return (
      <g key={l.id} className="um-linha" role="button" tabIndex={0} aria-label={rotulo} aria-pressed={escolhida}
        onClick={e => { e.stopPropagation(); aoEscolherLigacao(l.id); }}
        onPointerDown={e => e.stopPropagation()}
        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoEscolherLigacao(l.id); } }}>
        {/* A linha larga e invisível é a área de toque: uma de 2px não se acerta com o dedo. */}
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="transparent" strokeWidth={22} />
        <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={escolhida ? AZUL : '#344054'} strokeWidth={escolhida ? 3 : 1.8} />
        {mDe && <text x={mDe.x} y={mDe.y} textAnchor="middle" className="um-mult">{l.multDe}</text>}
        {mPara && <text x={mPara.x} y={mPara.y} textAnchor="middle" className="um-mult">{l.multPara}</text>}
      </g>
    );
  };

  const desenharElemento = (e: Elemento) => {
    const escolhida = selecionada === e.id;
    const deOrigem = origem === e.id;
    const traco = escolhida || deOrigem ? AZUL : TINTA;
    const largo = escolhida || deOrigem ? 2.6 : 1.6;
    const comum = {
      className: 'um-peca', role: 'button', tabIndex: 0,
      'aria-label': `${TIPO_FALADO[e.tipo]} ${nomeVisivel(e)}`,
      'aria-pressed': escolhida,
      onPointerDown: (ev: PointerEvent<SVGGElement>) => aoApertar(e.id, ev),
      onKeyDown: (ev: KeyboardEvent<SVGGElement>) => aoTeclar(e.id, ev),
    } as const;

    if (e.tipo === 'ator') {
      const topo = e.y - ATOR.altura / 2;
      return (
        <g key={e.id} {...comum}>
          <rect x={e.x - ATOR.largura / 2} y={topo} width={ATOR.largura} height={ATOR.altura} fill="transparent" />
          <circle cx={e.x} cy={topo + 12} r={10} fill={FUNDO_DA_PECA} stroke={traco} strokeWidth={largo} />
          <line x1={e.x} y1={topo + 22} x2={e.x} y2={topo + 52} stroke={traco} strokeWidth={largo} />
          <line x1={e.x - 18} y1={topo + 32} x2={e.x + 18} y2={topo + 32} stroke={traco} strokeWidth={largo} />
          <line x1={e.x} y1={topo + 52} x2={e.x - 14} y2={topo + 72} stroke={traco} strokeWidth={largo} />
          <line x1={e.x} y1={topo + 52} x2={e.x + 14} y2={topo + 72} stroke={traco} strokeWidth={largo} />
          <text x={e.x} y={topo + 90} textAnchor="middle" className={e.nome ? 'um-nome' : 'um-nome um-vazio'}>{nomeVisivel(e)}</text>
        </g>
      );
    }

    if (e.tipo === 'caso') {
      const linhas = emDuasLinhas(nomeVisivel(e));
      return (
        <g key={e.id} {...comum}>
          <ellipse cx={e.x} cy={e.y} rx={CASO.largura / 2} ry={CASO.altura / 2} fill={FUNDO_DA_PECA} stroke={traco} strokeWidth={largo} />
          {linhas.map((t, i) => (
            <text key={i} x={e.x} y={e.y + 4 + (i - (linhas.length - 1) / 2) * 15} textAnchor="middle"
              className={e.nome ? 'um-nome' : 'um-nome um-vazio'}>{t}</text>
          ))}
        </g>
      );
    }

    const altura = alturaDaClasse(e);
    const x = e.x - CLASSE_LARGURA / 2;
    const y = e.y - altura / 2;
    const linhasDeAtributo = Math.max(1, e.atributos.length);
    const corte1 = y + TOPO_DA_CLASSE;
    const corte2 = corte1 + linhasDeAtributo * LINHA_DA_CLASSE + 8;
    return (
      <g key={e.id} {...comum}>
        <rect x={x} y={y} width={CLASSE_LARGURA} height={altura} fill={FUNDO_DA_PECA} stroke={traco} strokeWidth={largo} rx={2} />
        <text x={e.x} y={y + 20} textAnchor="middle" className={e.nome ? 'um-nome um-classe' : 'um-nome um-vazio'}>{nomeVisivel(e)}</text>
        <line x1={x} y1={corte1} x2={x + CLASSE_LARGURA} y2={corte1} stroke={traco} strokeWidth={1.2} />
        {e.atributos.map((a, i) => (
          <text key={a} x={x + 10} y={corte1 + 16 + i * LINHA_DA_CLASSE} className="um-membro">- {a}</text>
        ))}
        <line x1={x} y1={corte2} x2={x + CLASSE_LARGURA} y2={corte2} stroke={traco} strokeWidth={1.2} />
        {e.metodos.map((m, i) => (
          <text key={m} x={x + 10} y={corte2 + 16 + i * LINHA_DA_CLASSE} className="um-membro">+ {m}</text>
        ))}
      </g>
    );
  };

  return (
    <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} className="um-prancheta" role="group"
      aria-label={aba === 'casos' ? 'Diagrama de casos de uso' : 'Diagrama de classes'}
      onPointerDown={aoApertarFundo} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}>
      {aba === 'casos' && (
        <g aria-hidden>
          <rect x={FRONTEIRA.x} y={FRONTEIRA.y} width={FRONTEIRA.largura} height={FRONTEIRA.altura}
            fill="#F9FAFB" stroke="#475467" strokeWidth={1.4} />
          <text x={FRONTEIRA.x + FRONTEIRA.largura / 2} y={FRONTEIRA.y + 20} textAnchor="middle" className="um-sistema">{NOME_DO_SISTEMA}</text>
        </g>
      )}
      {desenho.ligacoes.map(desenharLigacao)}
      {desenho.elementos.map(desenharElemento)}
    </svg>
  );
}
