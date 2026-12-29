import { useEffect, useState } from 'react';

/*
  A tela é de celular? Pela largura, e ouvindo quando ela muda.

  O CSS decide quase tudo por largura sozinho, e é melhor assim. Este gancho
  existe para o que o CSS não alcança: o mapa da página inicial calcula a
  posição de cada nó em pixels, e no celular ele é desenhado de outro jeito —
  de cima para baixo, com passos menores —, não só encolhido.

  Sem `matchMedia` (o jsdom dos testes, o instante antes de a janela existir)
  a resposta é "não": a tela larga é o desenho completo, e o que se testa é o
  conteúdo, que é o mesmo nos dois.
*/
const CONSULTA = '(max-width: 639px)';

const agora = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia(CONSULTA).matches;

export function useTelaEstreita(): boolean {
  const [estreita, setEstreita] = useState(agora);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const m = window.matchMedia(CONSULTA);
    const mudou = () => setEstreita(m.matches);
    mudou();
    m.addEventListener('change', mudou);
    return () => m.removeEventListener('change', mudou);
  }, []);
  return estreita;
}
