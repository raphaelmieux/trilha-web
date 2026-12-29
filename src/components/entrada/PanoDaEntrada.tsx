import { useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import PecaSolta from '../faixa/PecaSolta';
import { CSS_DA_FAIXA } from '../faixa/cssDaFaixa';
import { pecasDaFaixa } from '../../lib/faixa/ultimasDaFaixa';
import {
  ALTURA_DO_PANO, FOLGA_NO_PANO, alturaNoPano, colunasDaEmenda, colunasDoPano, filaDoPano,
  giroNoPano, larguraDaVolta, miniaturaDe, type ColunaDoPano,
} from '../../lib/faixa/panoDaEntrada';
import type { PecaNaUnidade } from '../../lib/faixa/catalogoDaFaixa';

/*
  A Faixa atravessando a tela de entrar, atrás do cartão.

  Quem abre a plataforma vê, antes de qualquer outra coisa, tudo o que dá para
  ganhar nela: os patches das trilhas, os buttons das veredas, os Mestrados e
  os pins de cada laboratório e curiosidade, no mesmo desenho em que vão
  aparecer na Faixa de quem os conquistar. São as peças de `PecaSolta`, e não
  imagens delas, pela mesma razão do quadro da página inicial: duas cópias de
  um desenho divergem.

  ── Decoração, e só ──────────────────────────────────────────────────────
  O pano inteiro é `aria-hidden` e não recebe clique: setecentas peças lidas
  em voz alta antes do campo de e-mail seriam uma parede na frente da porta.
  Ele mora num portal no `<body>`, entre o moiré (camada 0) e o aplicativo
  (camada 1): atrás de tudo da página, rodapé incluído, e longe de qualquer
  ancestral com filtro, que prenderia o `fixed` num retângulo menor que a
  tela.

  ── Devagar, e de um ponto diferente a cada visita ─────────────────────────
  O trilho anda vinte e poucos pixels por segundo: é fundo, e fundo que corre
  disputa com o formulário. A volta leva o tempo da largura dele, então pano
  mais comprido, com peça nova, não acelera. E começa de um ponto sorteado,
  pelo atraso negativo da animação: quem entra todo dia não vê sempre o mesmo
  trecho. Quem pediu menos movimento recebe o pano parado nesse mesmo ponto —
  a animação pausada, e não desligada, porque desligada voltaria ao começo.
*/

const VELOCIDADE = 22;

const CSS_DO_PANO = `
.fx.ent-pano-fundo {
  display: block;
  position: fixed; inset: 0; z-index: 0; overflow: hidden; pointer-events: none;
  contain: strict;
}
.ent-pano-faixa {
  position: absolute; left: 50%; top: 46%; width: 260vmax;
  transform: translate(-50%, -50%) rotate(-12deg);
}
/* O tecido e a bainha são os da Faixa (fx-pano): aqui ele só sai do lugar
   em que a Faixa o põe, e ganha a altura de duas peças e a sombra no chão. */
.ent-pano.fx-pano {
  position: relative; top: auto; left: auto;
  display: flex; align-items: center; overflow: hidden;
  height: var(--altura-do-pano);
  box-shadow:
    inset 0 14px 18px -12px rgba(0,0,0,.6), inset 0 -14px 18px -12px rgba(0,0,0,.6),
    0 40px 80px rgba(0,0,0,.65);
}
.ent-pano.fx-pano::before, .ent-pano.fx-pano::after { z-index: 2; }
.ent-pano-trilho {
  display: flex; align-items: center; width: max-content;
  gap: ${FOLGA_NO_PANO}px; padding-left: ${FOLGA_NO_PANO}px;
  animation: ent-pano-correr var(--duracao) linear infinite;
  animation-delay: var(--atraso);
  will-change: transform;
}
.ent-pano-coluna {
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: ${FOLGA_NO_PANO}px; flex: none;
}
/* A peça da Faixa é posta por transform; aqui ela fica no fluxo da coluna. */
.ent-pano-coluna > .fx-peca { transform: rotate(var(--giro)) translateX(var(--desvio)); }
@keyframes ent-pano-correr { to { transform: translateX(var(--volta)); } }

/* No celular o cartão ocupa a tela: o pano sobe para o alto dela, menor. */
@media (max-width: 639px) {
  .ent-pano-faixa { top: 104px; transform: translate(-50%, -50%) rotate(-8deg) scale(.56); }
}
@media (prefers-reduced-motion: reduce) {
  .ent-pano-trilho { animation-play-state: paused; }
}
`;

/** Um desvio de lado pequeno e fixo por peça, para a coluna não parecer régua. */
function desvioDe(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (Math.abs(h) % 9) - 4;
}

function Coluna({ c }: { c: ColunaDoPano<PecaNaUnidade> }) {
  return (
    <div className="ent-pano-coluna" style={{ width: c.largura }}>
      {c.pecas.map(p => (
        <PecaSolta key={p.id} altura={alturaNoPano(p)}
          p={p.arte ? { ...p, arte: miniaturaDe(p.arte) } : p}
          estilo={{ ['--giro' as string]: `${giroNoPano(p.giro)}deg`, ['--desvio' as string]: `${desvioDe(p.id)}px` }} />
      ))}
    </div>
  );
}

export default function PanoDaEntrada() {
  const { colunas, emenda, volta } = useMemo(() => {
    const colunas = colunasDoPano(filaDoPano(pecasDaFaixa()));
    return { colunas, emenda: colunasDaEmenda(colunas), volta: larguraDaVolta(colunas) };
  }, []);
  const [inicio] = useState(() => Math.random());

  const duracao = volta / VELOCIDADE;
  const estilo = {
    ['--altura-do-pano' as string]: `${ALTURA_DO_PANO}px`,
    ['--volta' as string]: `-${volta}px`,
    ['--duracao' as string]: `${duracao.toFixed(1)}s`,
    ['--atraso' as string]: `-${(inicio * duracao).toFixed(1)}s`,
  } as CSSProperties;

  return createPortal(
    /* A classe da Faixa traz as cores do tecido, que a folha dela guarda ali. */
    <div className="fx ent-pano-fundo" aria-hidden="true" data-pano-da-entrada="">
      <style>{CSS_DA_FAIXA}{CSS_DO_PANO}</style>
      <div className="ent-pano-faixa">
        <div className="fx-pano ent-pano" style={estilo}>
          <div className="ent-pano-trilho">
            {colunas.map((c, i) => <Coluna key={i} c={c} />)}
            {emenda.map((c, i) => <Coluna key={`e${i}`} c={c} />)}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
