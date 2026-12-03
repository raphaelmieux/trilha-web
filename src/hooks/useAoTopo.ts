import { useLayoutEffect } from 'react';

/**
 * Leva a tela ao começo sempre que `chave` muda — e na montagem.
 *
 * É a conta do `AoTopoAoNavegar`, separada dele para servir também às telas
 * que trocam de conteúdo **sem trocar de endereço**. A lição da vereda é o
 * caso: ela abre por estado dentro de `/vereda/:code`, então o caminho não
 * muda nem ao entrar nem ao sair, e o conserto que mora no `App` nunca
 * disparava ali. Quem saía de uma teoria lida até o fim voltava para a lista
 * da vereda rolada até a metade, com o título e o progresso acima da dobra —
 * e quem abria uma lição do pé da lista entrava nela pela metade.
 *
 * Os três detalhes que erram calado estão escritos aqui, e valem para quem
 * chamar:
 *
 * - **`useLayoutEffect`, e não `useEffect`**: o layout corre antes de pintar.
 *   Com o efeito comum há um quadro em que a tela nova aparece na rolagem
 *   antiga e salta em seguida — um pisca que parece defeito.
 * - **`scrollRestoration: 'manual'`**: sem isso o navegador devolve a rolagem
 *   antiga no botão voltar **depois** do nosso efeito, de maneira
 *   intermitente, que é a pior forma de falhar.
 * - **`behavior: 'instant'` escrito, e não omitido**: omitido, ele obedece ao
 *   `scroll-behavior` da folha, e o dia em que alguém escrever `smooth` ali a
 *   troca de tela passa a deslizar dois mil pixels por um conteúdo que já não
 *   é o da tela em que se está. Instantâneo também é o certo para quem pediu
 *   menos movimento.
 */
export function useAoTopo(chave: unknown) {
  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    window.scrollTo?.({ top: 0, left: 0, behavior: 'instant' });
  }, [chave]);
}
