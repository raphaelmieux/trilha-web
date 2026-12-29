import { Link } from 'react-router-dom';
import { Award, Flame, Star } from 'lucide-react';
import type { DiaDaSemana } from '../../lib/ofensiva';
import { rotuloDoDiaDaSemana } from '../../lib/ofensiva';
import type { PosicaoNoRanking } from '../../hooks/useMinhasPosicoes';
import type { PecaDaFaixa } from '../../lib/faixa/catalogoDaFaixa';
import { CSS_DA_FAIXA } from '../faixa/cssDaFaixa';
import PecaSolta from '../faixa/PecaSolta';

/*
 * Os três quadros ao lado do próximo passo: a ofensiva, o XP e a Faixa.
 *
 * Eram três contadores em fila no alto da página — "890 XP", "3 dias", "23
 * insígnias" —, números soltos que não diziam nada além de si. Cada um virou
 * um quadro que mostra o que o número quer dizer: a ofensiva mostra a semana
 * (e se hoje já contou), o XP mostra o lugar no clube, e as insígnias mostram
 * as últimas peças costuradas na Faixa, desenhadas como lá.
 */

export function QuadroDaOfensiva({ ofensiva, semana }: { ofensiva: number; semana: DiaDaSemana[] }) {
  return (
    <section className="card ini-quadro" aria-labelledby="ini-ofensiva">
      <h2 id="ini-ofensiva" className="ini-rotulo flex items-center gap-2">
        <Flame className="w-5 h-5" style={{ color: 'var(--color-primary)' }} aria-hidden="true" /> Ofensiva
      </h2>
      <p>
        <span className="ini-numero">{ofensiva}</span>{' '}
        <span className="text-sm" style={{ color: 'var(--color-text-dim)' }}>
          {ofensiva === 1 ? 'dia seguido' : 'dias seguidos'}
        </span>
      </p>
      <ol className="ini-semana" aria-label="Esta semana">
        {semana.map(d => (
          <li key={d.dia} aria-label={rotuloDoDiaDaSemana(d)}
            className={[d.estudou ? 'sim' : '', d.hoje ? 'hoje' : '', d.futuro ? 'futuro' : ''].join(' ').trim() || undefined}>
            <span aria-hidden="true">{d.letra}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function QuadroDoXp({ xp, posicoes }: { xp: number; posicoes: PosicaoNoRanking[] }) {
  return (
    <section className="card ini-quadro" aria-labelledby="ini-xp">
      <h2 id="ini-xp" className="ini-rotulo flex items-center gap-2">
        <Star className="w-5 h-5" style={{ color: 'var(--color-destaque)' }} aria-hidden="true" /> XP
      </h2>
      <p className="ini-numero">{xp}</p>
      {/* A colocação só existe para quem escolheu aparecer no ranking: para
          quem não escolheu, ela nem é buscada, e o quadro cala sobre ela. Sem
          pontos na janela não se diz "último lugar", que seria inventar. */}
      {posicoes.length > 0 && (
        <ul className="space-y-0.5">
          {posicoes.map(({ periodo, rotulo, posicao, total }) => (
            <li key={periodo}>
              <Link to="/ranking" className="text-xs transition hover:opacity-80" style={{ color: 'var(--color-text-dim)' }}>
                {rotulo}:{' '}
                {posicao === null
                  ? <span style={{ color: 'var(--color-text-muted)' }}>sem pontos ainda</span>
                  : <span className="font-bold" style={{ color: 'var(--color-text)' }}>{posicao}º de {total}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* O pin é pequeno de verdade, e desenhado na altura do patch ele pareceria
   outra coisa. Na Faixa ele também é menor. */
const alturaNoQuadro = (p: Pick<PecaDaFaixa, 'material'>) =>
  p.material === 'pin' || p.material === 'pin-curioso' ? 34 : 48;

export function QuadroDaFaixa({ pecas, total }: { pecas: PecaDaFaixa[]; total: number }) {
  return (
    <>
    {/* A folha fica fora do link: dentro de uma âncora ela é conteúdo que não
        se lê, e numa grade o <style> não ocupa célula. */}
    <style>{CSS_DA_FAIXA}</style>
    <Link to="/faixa" className="card ini-quadro ini-quadro-faixa" aria-labelledby="ini-faixa">
      <span className="flex items-center justify-between gap-2">
        <span id="ini-faixa" className="ini-rotulo flex items-center gap-2">
          <Award className="w-5 h-5" style={{ color: 'var(--color-destaque)' }} aria-hidden="true" /> Na faixa
        </span>
        <span className="text-xs" style={{ color: 'var(--color-text-dim)' }}>
          {total} {total === 1 ? 'insígnia' : 'insígnias'}
        </span>
      </span>
      {pecas.length > 0 ? (
        <span className="ini-pecas">
          {pecas.map(p => <PecaSolta key={p.id} p={p} altura={alturaNoQuadro(p)} rotulo={p.nome} />)}
        </span>
      ) : (
        <span className="text-xs" style={{ color: 'var(--color-text-dim)' }}>
          A primeira peça aparece aqui quando você conquistar uma insígnia.
        </span>
      )}
    </Link>
    </>
  );
}
