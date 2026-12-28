/**
 * As soluções de referência dos laboratórios da HM090.
 *
 * Moram fora dos testes, pela razão da AP064 e das veredas: duas travas as
 * usam — a das regras e a que preenche a tela —, e escritas duas vezes elas
 * divergiriam no primeiro ajuste.
 *
 * As cinco obras são de verdade, e os links não: os endereços são de exemplo,
 * porque um link de verdade numa trava quebra no dia em que o museu muda o
 * site, e a trava não fala com a internet.
 */

import type { Obra } from './obrasDeArteDigital';

export const OBRAS_DE_REFERENCIA: Obra[] = [
  {
    id: 'obra-1', titulo: 'Schotter', autor: 'Georg Nees', ano: '1968', tipo: '2d',
    link: 'https://museu-exemplo.org/obras/schotter', origem: 'museu',
    porQue: 'Um programa desenhou os quadrados, e uma máquina de plotar os traçou no papel.',
  },
  {
    id: 'obra-2', titulo: 'Hommage à Paul Klee', autor: 'Frieder Nake', ano: '1965', tipo: 'vetor',
    link: 'https://museu-exemplo.org/obras/hommage-a-paul-klee', origem: 'museu',
    porQue: 'As linhas saíram de regras escritas no computador, e cada traço foi decidido por elas.',
  },
  {
    id: 'obra-3', titulo: 'Videoplace', autor: 'Myron Krueger', ano: '1975', tipo: 'interativa',
    link: 'https://universidade-exemplo.edu/arte/videoplace', origem: 'instituicao',
    porQue: 'A sombra de quem entrava aparecia na tela e brincava com formas que o computador criava na hora.',
  },
  {
    id: 'obra-4', titulo: 'Toy Story', autor: 'Pixar', ano: '1995', tipo: 'animacao',
    link: 'https://estudio-exemplo.com/filmes/toy-story', origem: 'artista',
    porQue: 'Cada quadro do filme foi modelado e iluminado no computador, sem nenhum desenho feito no papel.',
  },
  {
    id: 'obra-5', titulo: 'Borderless', autor: 'teamLab', ano: '2018', tipo: 'imersiva',
    link: 'https://coletivo-exemplo.com/borderless', origem: 'artista',
    porQue: 'As imagens projetadas cobrem as paredes e o chão, e quem anda pela sala fica dentro da obra.',
  },
];
