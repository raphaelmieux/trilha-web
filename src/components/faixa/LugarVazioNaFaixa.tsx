import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, CalendarDays, Check, ChevronRight, Circle, HardHat, Info, Lightbulb, Lock, Target, X } from 'lucide-react';
import type { ItemDaLista, LugarVazio } from '../../lib/faixa/lugarVazio';
import ProgressBar from '../ui/ProgressBar';
import { coresDoProgresso } from '../../lib/coresDoProgresso';

/*
  O cartão do lugar vazio: o que é a peça que falta e como ela chega.

  É irmão do cartão da insígnia conquistada (`ExplicacaoDaInsignia`), e pelas
  mesmas razões escritas lá: cartão aberto, e não dica de ferramenta, porque
  no celular a dica não abre; três saídas (Esc, botão, clique fora); e
  desenhado no `body`, porque o `backdrop-filter` do `.card` prenderia o
  `position: fixed` dentro de quem o chamou.

  A ordem é a da pergunta de quem clicou: o que é, como se conquista, quanto
  falta, o que tranca antes, e o botão até o próximo passo. O que tranca vem
  antes do botão porque, com tranca, o botão leva a ela — e não à lição que
  abriria fechada.
*/
export default function LugarVazioNaFaixa({ lugar, aoFechar }: { lugar: LugarVazio; aoFechar: () => void }) {
  const fechar = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    fechar.current?.focus();
    const comEsc = (ev: KeyboardEvent) => { if (ev.key === 'Escape') aoFechar(); };
    document.addEventListener('keydown', comEsc);
    return () => document.removeEventListener('keydown', comEsc);
  }, [aoFechar]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.62)' }}
      onClick={aoFechar}
      role="presentation"
    >
      <div
        className="card p-5 w-full space-y-4"
        style={{ maxWidth: 400, maxHeight: '88vh', overflowY: 'auto' }}
        role="dialog"
        aria-modal="true"
        aria-label={`Lugar vazio: ${lugar.titulo}`}
        onClick={ev => ev.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wide m-0" style={{ color: 'var(--color-text-faint)' }}>
              Ainda não está na sua faixa
            </p>
            <h2 className="font-bold leading-tight mt-1">{lugar.titulo}</h2>
            <p className="text-xs mt-0.5 m-0" style={{ color: 'var(--color-text-dim)' }}>{lugar.subtitulo}</p>
          </div>
          <button
            ref={fechar}
            type="button"
            onClick={aoFechar}
            aria-label="Fechar"
            className="p-1 rounded transition hover:opacity-70 flex-shrink-0"
            style={{ color: 'var(--color-text-dim)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lugar.dica && (
          <Linha icone={<Lightbulb className="w-4 h-4" />} rotulo="Dica" valor={lugar.dica} />
        )}
        <Linha icone={<Target className="w-4 h-4" />} rotulo={lugar.dica ? 'Sobre os segredos' : 'Como se conquista'} valor={lugar.como} />

        {lugar.quando && (
          <Linha icone={<CalendarDays className="w-4 h-4" />} rotulo={lugar.quando.agora ? 'É agora' : 'Quando'} valor={lugar.quando.texto} />
        )}

        {lugar.falta && <Barra falta={lugar.falta} />}

        {lugar.lista && <Lista rotulo={lugar.lista.rotulo} itens={lugar.lista.itens} aoIr={aoFechar} />}

        {lugar.antes && (
          <div className="rounded-lg p-3 space-y-2" style={{ border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-input)' }}>
            <p className="text-[11px] font-bold uppercase tracking-wide m-0 flex items-center gap-1.5" style={{ color: 'var(--color-text-faint)' }}>
              <Lock className="w-3.5 h-3.5" aria-hidden="true" /> Antes, conclua
            </p>
            <Lista itens={lugar.antes} aoIr={aoFechar} />
          </div>
        )}

        {lugar.nota && (
          <p className="text-xs m-0 flex items-start gap-1.5" style={{ color: 'var(--color-text-dim)' }}>
            <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" aria-hidden="true" />
            {lugar.nota}
          </p>
        )}

        {lugar.emBreve && (
          <p className="text-xs m-0 flex items-center gap-1.5" style={{ color: 'var(--color-text-faint)' }}>
            <HardHat className="w-3.5 h-3.5" aria-hidden="true" />
            {lugar.lista ? 'Parte do que fecha este Mestrado ainda está sendo escrita.' : 'Em breve.'}
          </p>
        )}

        {lugar.caminho && (
          <Link
            to={lugar.caminho.para}
            className="btn-primary w-full flex items-center justify-center gap-2 text-sm"
            onClick={aoFechar}
          >
            {lugar.caminho.rotulo} <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>,
    document.body,
  );
}

function Linha({ icone, rotulo, valor }: { icone: React.ReactNode; rotulo: string; valor: string }) {
  return (
    <div className="flex gap-2.5">
      <span className="flex-shrink-0 mt-0.5" style={{ color: 'var(--color-primary)' }} aria-hidden="true">{icone}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wide m-0" style={{ color: 'var(--color-text-faint)' }}>{rotulo}</p>
        <p className="text-sm m-0" style={{ color: 'var(--color-text-soft)' }}>{valor}</p>
      </div>
    </div>
  );
}

/* A barra é a mesma do painel, com as cores da mesma régua: a peça que está a
   uma lição de acender se parece com a trilha que está a uma lição do fim. */
function Barra({ falta }: { falta: NonNullable<LugarVazio['falta']> }) {
  const percent = falta.alvo > 0 ? Math.round((falta.feito / falta.alvo) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wide m-0" style={{ color: 'var(--color-text-faint)' }}>Quanto falta</p>
        <p className="text-sm font-bold m-0 tabular-nums" style={{ color: 'var(--color-text)' }}>
          {falta.feito} <span style={{ color: 'var(--color-text-dim)', fontWeight: 400 }}>de {falta.alvo}</span>
        </p>
      </div>
      <ProgressBar percent={percent} color={coresDoProgresso(percent).gradiente} height="sm" />
      <p className="text-sm m-0" style={{ color: 'var(--color-text-soft)' }}>{falta.texto}</p>
    </div>
  );
}

/* Cada item que falta e tem para onde ir é link: "falta o módulo 3" sem o
   caminho até ele mandaria a pessoa procurá-lo na trilha. */
function Lista({ rotulo, itens, aoIr }: { rotulo?: string; itens: ItemDaLista[]; aoIr: () => void }) {
  return (
    <div className="space-y-1.5">
      {rotulo && <p className="text-[11px] font-bold uppercase tracking-wide m-0" style={{ color: 'var(--color-text-faint)' }}>{rotulo}</p>}
      <ul className="space-y-1 m-0 p-0 list-none" aria-label={rotulo}>
        {itens.map(item => {
          const marca = item.feito
            ? <Check className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--color-success)' }} aria-hidden="true" />
            : <Circle className="w-4 h-4 flex-shrink-0" aria-hidden="true" />;
          const conteudo = (
            <>
              {marca}
              <span className="min-w-0 flex-1">{item.nome}</span>
              <span className="sr-only">{item.feito ? ' — feito' : ' — falta'}</span>
            </>
          );
          return (
            <li key={item.nome} className="text-sm" style={{ color: item.feito ? 'var(--color-text-soft)' : 'var(--color-text-dim)' }}>
              {item.para && !item.feito ? (
                <Link to={item.para} onClick={aoIr} className="flex items-center gap-2 rounded px-1 -mx-1 py-0.5 hover:underline" style={{ color: 'var(--color-text-soft)' }}>
                  {conteudo}
                  <ChevronRight className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
                </Link>
              ) : (
                <span className="flex items-center gap-2">{conteudo}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
