import type { Specialty } from '../types';
import { modulo1 } from './hm090/modulo1';
import { modulo2 } from './hm090/modulo2';
import { modulo3 } from './hm090/modulo3';
import { modulo4 } from './hm090/modulo4';
import { modulo5 } from './hm090/modulo5';
import { modulo6 } from './hm090/modulo6';

/*
 * HM090 — Arte Digital
 *
 * Os requisitos abaixo são os do documento oficial —
 * `public/curriculum files/HM090 Arte Digital.pdf` —, na ordem e com a
 * redação dele. Os títulos são os da migration do seed
 * (`20261224060000_seed_hm090_arte_digital`), que é o que o relatório
 * entregue ao clube cita.
 *
 * É a segunda trilha de Artes e Habilidades Manuais, que o painel chama de Fina
 * Arte, e a irmã da HM079: lá se desenha em vetor; aqui se conhece a arte
 * digital inteira — de onde veio, quem a faz, os tipos, as categorias — e se
 * fazem dois projetos.
 *
 * - os requisitos 1, 3 a 7, 9 e 10 a 12 são teoria, em cinco módulos pelo
 *   assunto;
 * - o 2 pede uma pesquisa, e o dono da plataforma decidiu por dois
 *   laboratórios: o buscador simulado da AP045, com páginas confiáveis e não
 *   confiáveis sobre a história, e o relatório escrito das fichas;
 * - o 8 pede cinco obras com autor e nome, num caderno que guarda o link da
 *   fonte oficial de cada uma — a plataforma não hospeda arte de ninguém;
 * - o 13 pede dois dos quatro projetos, e os quatro são oferecidos — a regra
 *   de "dois" é um grupo de escolha, em `lib/gruposDeEscolha.ts`.
 *
 * Os requisitos de prática — o 2, o 8 e o 13 — são citados só pelos
 * laboratórios. Passar num questionário de teoria grava "concluído" em todo
 * requisito citado, e a teoria que citasse os projetos os daria por feitos.
 *
 * A trilha continua em construção até os sete laboratórios chegarem: a
 * pesquisa, o relatório, as cinco obras e os quatro projetos.
 *
 * O nível é o do meio, como o da HM079: o nome não traz "Avançado", não forma
 * par com nenhuma, e a ficha oficial não gradua.
 */

export const hm090: Specialty = {
  code: 'HM090',
  name: 'Arte Digital',
  level: 'intermediario',
  familia: 'Artes e Habilidades Manuais',
  description: 'A arte feita com o computador: o que ela é, de onde veio, quem a faz, os tipos e as categorias dela, cinco obras de verdade e dois projetos de sua autoria.',
  emConstrucao: true,

  requirements: [
    { code: 'HM090-1.1', title: 'Arte digital e arte eletrônica', description: 'O que é arte digital e por que ela pode ser chamada de arte eletrônica?', type: 'theory' },
    { code: 'HM090-2.1', title: 'História da arte digital', description: 'Fazer uma pesquisa sobre a história da arte digital.', type: 'practice' },
    { code: 'HM090-3.1', title: 'Perfil do artista digital', description: 'Qual é o perfil do artista digital?', type: 'theory' },
    { code: 'HM090-4.1', title: 'Carreiras do artista digital', description: 'Quais carreiras um artista digital pode seguir?', type: 'theory' },
    { code: 'HM090-5.1', title: 'Arte multidisciplinar', description: 'Por que a arte digital é multidisciplinar?', type: 'theory' },

    // 6 — Os três tipos
    { code: 'HM090-6.1', title: 'Arte fractal', description: 'Explicar o tipo de arte digital fractal.', type: 'theory' },
    { code: 'HM090-6.2', title: 'Arte interativa', description: 'Explicar o tipo de arte digital interativa.', type: 'theory' },
    { code: 'HM090-6.3', title: 'Arte imersiva', description: 'Explicar o tipo de arte digital imersiva.', type: 'theory' },

    { code: 'HM090-7.1', title: 'Abrangência da arte digital', description: 'Por que a arte digital é tão abrangente e diversificada.', type: 'theory' },
    { code: 'HM090-8.1', title: 'Cinco artes digitais', description: 'Apresentar as imagens de, pelo menos, 5 artes digitais e dizer o nome do autor e da obra.', type: 'practice' },

    // 9 — As doze categorias
    { code: 'HM090-9.1', title: 'Pintura digital', description: 'Explicar a categoria de arte digital pintura digital.', type: 'theory' },
    { code: 'HM090-9.2', title: 'Digigravura', description: 'Explicar a categoria de arte digital digigravura.', type: 'theory' },
    { code: 'HM090-9.3', title: 'Modelagem digital', description: 'Explicar a categoria de arte digital modelagem digital.', type: 'theory' },
    { code: 'HM090-9.4', title: 'Fotografia digital', description: 'Explicar a categoria de arte digital fotografia digital.', type: 'theory' },
    { code: 'HM090-9.5', title: 'Animação digital', description: 'Explicar a categoria de arte digital animação digital.', type: 'theory' },
    { code: 'HM090-9.6', title: 'Vídeo digital', description: 'Explicar a categoria de arte digital vídeo digital.', type: 'theory' },
    { code: 'HM090-9.7', title: 'Ciberart', description: 'Explicar a categoria de arte digital ciberart.', type: 'theory' },
    { code: 'HM090-9.8', title: 'Arte digital 2D', description: 'Explicar a categoria de arte digital 2D.', type: 'theory' },
    { code: 'HM090-9.9', title: 'Arte digital 3D', description: 'Explicar a categoria de arte digital 3D.', type: 'theory' },
    { code: 'HM090-9.10', title: 'Pixel art', description: 'Explicar a categoria de arte digital pixel art.', type: 'theory' },
    { code: 'HM090-9.11', title: 'Desenho vetorial', description: 'Explicar a categoria de arte digital desenho vetorial.', type: 'theory' },
    { code: 'HM090-9.12', title: 'Outra forma de arte digital', description: 'Explicar outra forma de arte digital de sua escolha.', type: 'theory' },

    { code: 'HM090-10.1', title: 'Comunidades virtuais', description: 'Como as comunidades virtuais contribuem para a divulgação da arte digital?', type: 'theory' },
    { code: 'HM090-11.1', title: 'Arte contemporânea', description: 'Por que a arte digital só pode ser entendida no âmbito da arte contemporânea?', type: 'theory' },
    { code: 'HM090-12.1', title: 'Arte, ciência e tecnologia', description: 'Como a fusão de arte, ciência e tecnologia tem contribuído para a ampliação da arte digital?', type: 'theory' },

    // 13 — Dois dos quatro projetos
    { code: 'HM090-13.1', title: 'Projeto de desenho vetorial', description: 'Fazer um projeto digital de desenho vetorial, 100% de sua autoria.', type: 'practice' },
    { code: 'HM090-13.2', title: 'Projeto de fotografia digital', description: 'Fazer um projeto digital de fotografia digital, 100% de sua autoria.', type: 'practice' },
    { code: 'HM090-13.3', title: 'Projeto de vídeo digital', description: 'Fazer um projeto digital de vídeo digital, 100% de sua autoria.', type: 'practice' },
    { code: 'HM090-13.4', title: 'Projeto de animação digital', description: 'Fazer um projeto digital de animação digital, 100% de sua autoria.', type: 'practice' },
  ],

  modules: [
    modulo1,
    modulo2,
    modulo3,
    modulo4,
    modulo5,
    modulo6,
    {
      code: 'HM090.F',
      title: 'Avaliação Final',
      description: 'A prova que fecha a trilha, com questões de todos os requisitos.',
      lessons: [
        {
          code: 'HM090.F-L1',
          title: 'Avaliação Final de Arte Digital',
          type: 'final',
          content: '',
          requirementCodes: [],
          labType: 'final_exam',
        },
      ],
    },
  ],
};
