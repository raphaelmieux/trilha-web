import type { CSSProperties, ReactNode } from 'react';

/*
 * As telas de carregamento são esqueletos.
 *
 * ── O defeito ────────────────────────────────────────────────────────────
 * Cada tela esperava de um jeito: uma linha "Carregando..." e mais nada, ou —
 * no painel — nada de espera nenhuma, com cada seção aparecendo quando a sua
 * consulta voltava. O "Continue aprendendo" chegava por último e nascia **em
 * cima** das trilhas, empurrando para baixo o cartão em que a pessoa já ia
 * clicar. Clicar no lugar em que outra coisa acabou de aparecer é o defeito
 * que a seção existe para não causar.
 *
 * ── A regra ──────────────────────────────────────────────────────────────
 * Enquanto falta alguma coisa, a tela inteira é o esqueleto dela: blocos
 * cinzas na forma do que vem — título, contadores, cartões. Quando tudo
 * chegou, o esqueleto sai e a página entra **inteira**, de uma vez. Nenhuma
 * seção chega atrasada, e nada muda de lugar depois de aparecer.
 *
 * O esqueleto é decoração: ele se anuncia uma vez, por `role="status"` com o
 * rótulo escrito para leitor de tela, e cada bloco é `aria-hidden` — vinte
 * retângulos lidos em voz alta não dizem nada.
 */

/** Um bloco cinza, do tamanho do que vai ocupar o lugar dele. */
export function Bloco({ className = '', style }: { className?: string; style?: CSSProperties }) {
  return <div aria-hidden="true" className={`esqueleto ${className}`} style={style} />;
}

/** A moldura de toda espera: anuncia o que está carregando e guarda os blocos. */
export function Esqueleto({ rotulo = 'Carregando...', children, className = '' }: {
  rotulo?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className}>
      <span className="sr-only">{rotulo}</span>
      {children}
    </div>
  );
}

/** Um cartão de trilha ou vereda: emblema, nome e barra de progresso. */
export function CartaoEsqueleto({ alto = false }: { alto?: boolean }) {
  return (
    <div aria-hidden="true" className="card p-4 space-y-3">
      <div className="flex items-center gap-3">
        <Bloco className="flex-none" style={{ width: 56, height: 56, borderRadius: '9999px' }} />
        <div className="flex-1 space-y-2">
          <Bloco className="h-3 w-1/3" />
          <Bloco className="h-4 w-2/3" />
        </div>
      </div>
      <Bloco className="h-2 w-full" />
      {alto && <Bloco className="h-12 w-full" />}
    </div>
  );
}

/** Um título de seção com uma grade de cartões embaixo. */
export function SecaoEsqueleto({ cartoes = 2, alto = false }: { cartoes?: number; alto?: boolean }) {
  return (
    <div aria-hidden="true" className="space-y-3">
      <Bloco className="h-5 w-48" />
      <div className="grid md:grid-cols-2 gap-6">
        {Array.from({ length: cartoes }, (_, i) => <CartaoEsqueleto key={i} alto={alto} />)}
      </div>
    </div>
  );
}

/** Linhas de texto, a última mais curta, como um parágrafo de verdade. */
export function LinhasEsqueleto({ linhas = 3 }: { linhas?: number }) {
  return (
    <div aria-hidden="true" className="space-y-2">
      {Array.from({ length: linhas }, (_, i) => (
        <Bloco key={i} className="h-3" style={{ width: i === linhas - 1 ? '60%' : '100%' }} />
      ))}
    </div>
  );
}

/**
 * O esqueleto do painel, na ordem do painel: saudação e contadores, "Continue
 * aprendendo", e as famílias de trilha. Ele não precisa desenhar a página
 * inteira — o que está abaixo da dobra ninguém vê esperando —, precisa
 * desenhar o que está acima dela no lugar certo.
 */
export function EsqueletoDoPainel() {
  /* A forma da página inicial: o passo grande à esquerda com os três quadros
     ao lado, e o mapa embaixo. As classes de grade são as da própria página,
     para que o esqueleto e ela troquem de forma na mesma largura. */
  const anel = { width: 112, height: 112, borderRadius: '9999px' };
  return (
    <Esqueleto rotulo="Carregando o painel..." className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <Bloco className="h-7 w-56" />
        <Bloco className="h-3 w-36" />
      </div>
      <div className="ini-topo">
        <div aria-hidden="true" className="card ini-destaque">
          <Bloco className="flex-none" style={anel} />
          <div className="flex-1 space-y-3 w-full">
            <Bloco className="h-3 w-40" />
            <Bloco className="h-7 w-3/4" />
            <Bloco className="h-3 w-1/2" />
            <Bloco className="h-10 w-48" />
          </div>
        </div>
        <div className="ini-quadros">
          {[0, 1, 2].map(i => (
            <div key={i} aria-hidden="true" className={`card ini-quadro${i === 2 ? ' ini-quadro-faixa' : ''} space-y-3`}>
              <Bloco className="h-3 w-24" />
              <Bloco className="h-8 w-16" />
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="card ini-mapa-cartao space-y-6">
        <Bloco className="h-4 w-48" />
        {[0, 1, 2].map(i => (
          <div key={i} className="flex items-center gap-10">
            <Bloco className="h-3 w-20" />
            {[0, 1, 2].map(j => (
              <Bloco key={j} className="flex-none" style={{ width: 56, height: 56, borderRadius: '9999px' }} />
            ))}
          </div>
        ))}
      </div>
    </Esqueleto>
  );
}

/**
 * O esqueleto de uma trilha ou vereda: o cabeçalho com o emblema, a barra de
 * progresso e a lista de lições.
 */
export function EsqueletoDoPercurso({ rotulo = 'Carregando...' }: { rotulo?: string }) {
  return (
    <Esqueleto rotulo={rotulo} className="space-y-6">
      <div aria-hidden="true" className="card p-6 space-y-4">
        <div className="flex items-center gap-4">
          <Bloco className="flex-none" style={{ width: 96, height: 96, borderRadius: '9999px' }} />
          <div className="flex-1 space-y-2">
            <Bloco className="h-3 w-24" />
            <Bloco className="h-7 w-2/3" />
            <Bloco className="h-3 w-1/2" />
          </div>
        </div>
        <Bloco className="h-3 w-full" />
      </div>
      {[0, 1, 2].map(i => (
        <div key={i} aria-hidden="true" className="card p-4 space-y-3">
          <Bloco className="h-5 w-1/2" />
          <div className="space-y-2">
            <Bloco className="h-10 w-full" />
            <Bloco className="h-10 w-full" />
          </div>
        </div>
      ))}
    </Esqueleto>
  );
}

/** O esqueleto genérico: um título e alguns blocos de conteúdo. */
export function EsqueletoDePagina({ rotulo = 'Carregando...', blocos = 3 }: { rotulo?: string; blocos?: number }) {
  return (
    <Esqueleto rotulo={rotulo} className="space-y-6">
      <div aria-hidden="true" className="space-y-2">
        <Bloco className="h-7 w-64" />
        <Bloco className="h-3 w-80 max-w-full" />
      </div>
      {Array.from({ length: blocos }, (_, i) => (
        <div key={i} aria-hidden="true" className="card p-5 space-y-3">
          <Bloco className="h-5 w-1/3" />
          <LinhasEsqueleto linhas={3} />
        </div>
      ))}
    </Esqueleto>
  );
}

/** Uma lista de linhas — ranking, mural de atividade. */
export function ListaEsqueleto({ linhas = 5, rotulo = 'Carregando...' }: { linhas?: number; rotulo?: string }) {
  return (
    <Esqueleto rotulo={rotulo} className="space-y-2 py-2">
      {Array.from({ length: linhas }, (_, i) => (
        <div key={i} aria-hidden="true" className="flex items-center gap-3">
          <Bloco className="flex-none" style={{ width: 28, height: 28, borderRadius: '9999px' }} />
          <Bloco className="h-3 flex-1" />
          <Bloco className="h-3 w-16 flex-none" />
        </div>
      ))}
    </Esqueleto>
  );
}
