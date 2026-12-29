import Emblema from '../ui/Emblema';
import type { EstadoNoMapa } from '../../lib/mapaDoInicio';

/*
  O emblema com o andamento desenhado em volta, como um anel.

  É a barra de progresso dos cartões antigos, dobrada em círculo: no mapa não
  cabe uma barra embaixo de cada nó, e o anel diz o mesmo sem ocupar lugar.
  Concluída não tem anel — tem o selo do certificado, que é o que a conclusão
  rende —, e trancada também não: um anel vazio em volta de um cadeado diria
  "zero por cento" de uma coisa que nem dá para começar.

  A que dá para começar pulsa de leve. É a única coisa que se mexe no mapa, e
  é de propósito: o olho acha primeiro o convite. Quem pediu menos movimento
  não vê o pulso (`index.css`).
*/
export default function EmblemaComAnel({ code, tamanho, pct, estado, selo = true }: {
  code: string;
  tamanho: number;
  pct: number;
  estado: EstadoNoMapa;
  /** O selo de estado no canto do emblema. O cartão compacto o dispensa. */
  selo?: boolean;
}) {
  const lado = tamanho + 16;
  const r = lado / 2 - 3;
  const volta = 2 * Math.PI * r;
  const status = estado === 'feita' ? 'certificado' : estado === 'trancada' ? 'bloqueado' : 'em-andamento';
  return (
    <span className={`ini-anel${estado === 'disponivel' ? ' ini-livre' : ''}`} style={{ width: lado, height: lado }}>
      {(estado === 'andando' || estado === 'disponivel') && (
        <svg viewBox={`0 0 ${lado} ${lado}`} aria-hidden="true">
          <circle cx={lado / 2} cy={lado / 2} r={r} fill="none" stroke="var(--ini-trilho)" strokeWidth={3} />
          {pct > 0 && (
            <circle cx={lado / 2} cy={lado / 2} r={r} fill="none" stroke="var(--color-primary)" strokeWidth={3}
              strokeLinecap="round" strokeDasharray={`${(Math.min(pct, 100) / 100) * volta} ${volta}`} />
          )}
        </svg>
      )}
      <Emblema code={code} size={tamanho} status={status} mostrarSelo={selo && estado !== 'disponivel' && estado !== 'andando'} />
    </span>
  );
}
