import { Link } from 'react-router-dom';
import { ArrowRight, Play } from 'lucide-react';
import type { ParaContinuar } from '../../lib/continuar';
import EmblemaComAnel from './EmblemaComAnel';

/*
 * O topo da página inicial: o próximo passo, grande, e o resto do que está
 * pela metade, pequeno.
 *
 * ── Uma lição, um botão ──────────────────────────────────────────────────
 * O painel abria com "Continue aprendendo" e quatro cartões do mesmo tamanho,
 * e cada um pedia a mesma atenção. Quem entra para estudar quer uma resposta
 * só — o que eu faço agora? —, então ela vem sozinha, com o nome da lição em
 * letra de título e um botão que a abre. É a mais recente da fila de
 * `continueAprendendo`, a mesma conta de antes: só mudou o tamanho.
 *
 * O marco da lição está escrito ("Marco 3 de 6") e desenhado embaixo, com os
 * mesmos losangos da tela da trilha: quem clica chega à placa que acabou de
 * ler, e sabe de antemão quanto falta.
 *
 * Quem não começou nada vê "Comece por aqui", com a primeira trilha que dá
 * para começar. A pergunta é a mesma, e a resposta também é uma só.
 *
 * ── E o resto, pequeno ───────────────────────────────────────────────────
 * Até três outras em andamento, em cartões baixos, da mais recente para a
 * mais antiga. Os de começar viram uma fileira de emblemas: um por grupo
 * parado, cada um levando à primeira lição — é o "Próximo passo em cada
 * grupo" de antes, sem a parede de cartões que ele ocupava.
 */

const DE_LADO = 3;

const verbo = (c: ParaContinuar) => (c.estado === 'para-comecar' ? 'Começar' : 'Continuar');

function onde(c: ParaContinuar) {
  return c.tipo === 'trilha' ? `/especialidade/${c.code}` : `/vereda/${c.code}`;
}

/** Os losangos dos marcos: os andados cheios, o da vez com aro, os outros só o contorno. */
function Marcos({ n, de }: { n: number; de: number }) {
  return (
    <span className="ini-marcos" aria-hidden="true">
      {Array.from({ length: de }, (_, i) => (
        <span key={i} className="contents">
          {i > 0 && <b className={i < n ? 'feito' : ''} />}
          <i className={i < n - 1 ? 'feito' : i === n - 1 ? 'atual' : ''} />
        </span>
      ))}
    </span>
  );
}

export function Destaque({ c, estreita }: { c: ParaContinuar; estreita: boolean }) {
  const { marco } = c.proxima;
  const titulo = c.proxima.tipo === 'final' ? 'A avaliação final' : c.proxima.titulo;
  return (
    <section className="card ini-destaque" aria-labelledby="ini-destaque-titulo">
      <EmblemaComAnel code={c.code} tamanho={estreita ? 104 : 128} pct={c.percent}
        estado={c.estado === 'para-comecar' ? 'disponivel' : 'andando'} />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="ini-rotulo">{c.estado === 'para-comecar' ? 'Comece por aqui' : 'Continue de onde parou'}</p>
        <h2 id="ini-destaque-titulo" className="ini-destaque-titulo">{titulo}</h2>
        <p className="text-sm" style={{ color: 'var(--color-text-dim)' }}>
          {c.nome} · Marco {marco.n} de {marco.de}: {marco.titulo}
        </p>
        <Marcos n={marco.n} de={marco.de} />
        <div className="ini-acoes">
          <Link to={c.proxima.rota} className="btn-primary inline-flex items-center gap-2 px-5">
            <Play className="w-4 h-4" aria-hidden="true" /> {verbo(c)} a lição
          </Link>
          <Link to={onde(c)} className="text-sm font-medium" style={{ color: 'var(--color-destaque)' }}>
            Ver a {c.tipo}
          </Link>
        </div>
      </div>
    </section>
  );
}

function CartaoBaixo({ c }: { c: ParaContinuar }) {
  return (
    <Link to={c.proxima.rota} className="card ini-cartao-baixo">
      <EmblemaComAnel code={c.code} tamanho={44} pct={c.percent} estado="andando" selo={false} />
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-sm leading-tight">{c.nome}</span>
        <span className="block text-xs mt-0.5" style={{ color: 'var(--color-text-dim)' }}>
          {c.tipo === 'trilha' ? 'Trilha' : 'Vereda'} · {c.feitas} de {c.total} {c.total === 1 ? 'lição' : 'lições'}
        </span>
      </span>
      <ArrowRight className="w-4 h-4 flex-none" style={{ color: 'var(--color-destaque)' }} aria-hidden="true" />
    </Link>
  );
}

export function TambemEmAndamento({ lista }: { lista: ParaContinuar[] }) {
  if (lista.length === 0) return null;
  const mostrados = lista.slice(0, DE_LADO);
  const outros = lista.length - mostrados.length;
  return (
    <section className="space-y-2" aria-labelledby="ini-tambem">
      <h2 id="ini-tambem" className="ini-rotulo">Também em andamento</h2>
      <div className="grid gap-3 md:grid-cols-3">
        {mostrados.map(c => <CartaoBaixo key={`${c.tipo}-${c.code}`} c={c} />)}
      </div>
      {outros > 0 && (
        <p className="text-xs" style={{ color: 'var(--color-text-faint)' }}>
          Mais {outros} {outros === 1 ? 'está' : 'estão'} pela metade no mapa abaixo.
        </p>
      )}
    </section>
  );
}

export function ParaComecar({ lista }: { lista: ParaContinuar[] }) {
  if (lista.length === 0) return null;
  return (
    <section className="space-y-2" aria-labelledby="ini-comecar">
      <h2 id="ini-comecar" className="ini-rotulo">Para começar</h2>
      <ul className="ini-comecar">
        {lista.map(c => (
          <li key={`${c.tipo}-${c.code}`}>
            <Link to={c.proxima.rota} className="ini-comecar-item" title={`${verbo(c)} ${c.nome}`}
              aria-label={`${verbo(c)} ${c.nome}, ${c.tipo} de ${c.grupo}`}>
              <EmblemaComAnel code={c.code} tamanho={44} pct={0} estado="disponivel" selo={false} />
              <small>{c.code}</small>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
