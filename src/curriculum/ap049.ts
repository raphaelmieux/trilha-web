import type { Specialty } from '../types';
import { modulo1 } from './ap049/modulo1';
import { modulo2 } from './ap049/modulo2';
import { modulo3 } from './ap049/modulo3';
import { modulo4 } from './ap049/modulo4';
import { modulo5 } from './ap049/modulo5';

/**
 * AP049 — Desenvolvimento de Software
 *
 * Os requisitos são os do documento oficial
 * (`public/curriculum files/AP049 Desenvolvimento de Software.pdf`), na ordem e
 * com a redação dele. Os títulos são os da migration do seed
 * (`20261223230100_seed_ap049_desenvolvimento_de_software`), que é o que o
 * relatório entregue ao clube cita.
 *
 * Oito requisitos, dezesseis alíneas, e quase todas são de definir. Elas viram
 * cinco módulos pelo assunto, e não pela ordem da folha:
 *
 * - o software e o caminho do código à máquina (requisitos 1, 2 e quatro
 *   termos do 4), porque se explicam um pelo outro;
 * - os quatro estudos de programação do 3, com o fluxograma e o escopo do 4,
 *   que são as ferramentas deles;
 * - os passos para criar um software (5) e o RUP (8), que é uma maneira de
 *   organizá-los;
 * - a UML (6), com o laboratório que desenha os diagramas de um sistema do
 *   clube;
 * - o desenvolvimento ágil (7), com a sprint planejada em Scrum e o estudo de
 *   caso dela — o Scrum foi escolha do dono da plataforma.
 *
 * A AP052 ensina algumas destas palavras com mais demora, e a AP049 não a
 * exige: a folha não pede trilha anterior, e a teoria daqui se basta.
 */

export const ap049: Specialty = {
  code: 'AP049',
  name: 'Desenvolvimento de Software',
  level: 'avancado',
  familia: 'Programação',
  description: 'Levar um sistema do problema ao programa que funciona: o que é software, os jeitos de programar, os passos e os processos para construir — o RUP e o ágil — e a UML que desenha tudo isso.',
  emConstrucao: true,

  requirements: [
    // 1 — Software
    { code: 'AP049-1.1', title: 'Software', description: 'Citar o que é um software e quais as suas funcionalidades para o controle e manipulação das informações.', type: 'theory' },

    // 2 — Linguagem
    { code: 'AP049-2.1', title: 'Linguagem de programação', description: 'Definir linguagem de programação e descobrir a diferença entre programação de alto e baixo nível.', type: 'theory' },

    // 3 — Estudos de programação
    { code: 'AP049-3.1', title: 'Programação estruturada', description: 'Definir programação estruturada.', type: 'theory' },
    { code: 'AP049-3.2', title: 'Programação funcional', description: 'Definir programação funcional.', type: 'theory' },
    { code: 'AP049-3.3', title: 'Programação orientada a objetos', description: 'Definir programação orientada a objetos.', type: 'theory' },
    { code: 'AP049-3.4', title: 'Programação orientada a eventos', description: 'Definir programação orientada a eventos.', type: 'theory' },

    // 4 — Termos
    { code: 'AP049-4.1', title: 'Código binário', description: 'Definir código binário.', type: 'theory' },
    { code: 'AP049-4.2', title: 'Escopo', description: 'Definir escopo.', type: 'theory' },
    { code: 'AP049-4.3', title: 'Fluxograma', description: 'Definir fluxograma.', type: 'theory' },
    { code: 'AP049-4.4', title: 'Programação', description: 'Definir programação.', type: 'theory' },
    { code: 'AP049-4.5', title: 'Base de dados', description: 'Definir base de dados.', type: 'theory' },
    { code: 'AP049-4.6', title: 'Compilação', description: 'Definir compilação.', type: 'theory' },

    // 5 — Passos
    { code: 'AP049-5.1', title: 'Passos para criar um software', description: 'Saber quais os principais passos para se criar um software.', type: 'theory' },

    // 6 — UML
    { code: 'AP049-6.1', title: 'UML', description: 'Descrever o uso da UML para as fases de desenvolvimento de um software.', type: 'mixed' },

    // 7 — Ágil
    { code: 'AP049-7.1', title: 'Desenvolvimento ágil', description: 'Que técnicas são mais bem aplicadas em desenvolvimento ágil? Apresentar um estudo de caso sobre essa técnica.', type: 'mixed' },

    // 8 — RUP
    { code: 'AP049-8.1', title: 'RUP', description: 'Em quais projetos de desenvolvimento é possível aplicar o RUP e quais são suas fases.', type: 'theory' },
  ],

  modules: [
    modulo1,
    modulo2,
    modulo3,
    modulo4,
    modulo5,
    {
      code: 'AP049.F',
      title: 'Avaliação Final',
      description: 'A prova que fecha a trilha, com questões de todos os requisitos.',
      lessons: [
        {
          code: 'AP049.F-L1',
          title: 'Avaliação Final de Desenvolvimento de Software',
          type: 'final',
          content: '',
          requirementCodes: [],
          labType: 'final_exam',
        },
      ],
    },
  ],
};
