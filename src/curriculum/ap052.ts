import type { Specialty } from '../types';
import { modulo1 } from './ap052/modulo1';
import { modulo2 } from './ap052/modulo2';
import { modulo3 } from './ap052/modulo3';
import { modulo4 } from './ap052/modulo4';
import { modulo5 } from './ap052/modulo5';
import { modulo6 } from './ap052/modulo6';

/*
 * AP052 — Informática Programável
 *
 * Os requisitos abaixo são os do documento oficial —
 * `public/curriculum files/AP052 Informática Programável.pdf` —, na ordem e
 * com a redação dele. Os títulos são os da migration do seed
 * (`20261223230000_seed_ap052_informatica_programavel`), que é o que o
 * relatório entregue ao clube cita.
 *
 * Quatro requisitos, e cada um vira o que ele pede:
 *
 * - o 2 e o 3 são dezenove definições, e viram quatro módulos de teoria pelo
 *   assunto: do pensamento ao código, quem traduz o programa, níveis, gerações
 *   e tipos, e os jeitos de organizar um programa;
 * - o 1 pede pesquisar a história das linguagens e apresentar um relatório. A
 *   teoria conta a história, e a pesquisa em sites especializados e o
 *   relatório escrito das fichas são os laboratórios do módulo 5;
 * - o 4 pede um programa útil para o clube, a igreja ou a região. O dono da
 *   plataforma escolheu Python, no mesmo interpretador da CC002, e escolheu
 *   recomendar a vereda em vez de exigi-la: o laboratório parte de um
 *   programa que já roda e ensina o resto pelo passo a passo.
 *
 * A folha abre com uma nota: quem tem certificado de um curso em que aprendeu
 * uma linguagem de programação está dispensado dos requisitos. Ela não vira
 * requisito nem lição — é o jeito de não precisar deles, e quem confere o
 * certificado é a liderança do clube.
 *
 * Os módulos não seguem a ordem dos requisitos: a história é o requisito 1, e
 * ela só se lê depois de saber o que é compilador, geração e paradigma.
 */

export const ap052: Specialty = {
  code: 'AP052',
  name: 'Informática Programável',
  level: 'intermediario',
  familia: 'Programação',
  description: 'Fazer o computador executar o que se escreveu: a lógica, o caminho do código fonte ao código de máquina, os jeitos de organizar um programa, a história das linguagens e um programa de verdade para o clube.',
  emConstrucao: true,

  requirements: [
    // 1 — A história das linguagens
    { code: 'AP052-1.1', title: 'História das linguagens de programação', description: 'Pesquisar a história das linguagens de programação e apresentar um relatório com os resultados obtidos.', type: 'mixed' },

    // 2 — Lógica
    { code: 'AP052-2.1', title: 'Lógica de programação', description: 'Definir lógica de programação.', type: 'theory' },

    // 3 — Definições e conceitos
    { code: 'AP052-3.1', title: 'Código fonte', description: 'Definir e conceituar código fonte.', type: 'theory' },
    { code: 'AP052-3.2', title: 'Código de máquina', description: 'Definir e conceituar código de máquina.', type: 'theory' },
    { code: 'AP052-3.3', title: 'Compiladores', description: 'Definir e conceituar compiladores.', type: 'theory' },
    { code: 'AP052-3.4', title: 'Interpretadores', description: 'Definir e conceituar interpretadores.', type: 'theory' },
    { code: 'AP052-3.5', title: 'Programação linear', description: 'Definir e conceituar programação linear.', type: 'theory' },
    { code: 'AP052-3.6', title: 'Programação modular', description: 'Definir e conceituar programação modular.', type: 'theory' },
    { code: 'AP052-3.7', title: 'Programação estruturada', description: 'Definir e conceituar programação estruturada.', type: 'theory' },
    { code: 'AP052-3.8', title: 'Programação orientada a objetos', description: 'Definir e conceituar programação orientada a objetos.', type: 'theory' },
    { code: 'AP052-3.9', title: 'Estruturas de tipos', description: 'Definir e conceituar estruturas de tipos.', type: 'theory' },
    { code: 'AP052-3.10', title: 'Programação de alto nível', description: 'Definir e conceituar programação de alto nível.', type: 'theory' },
    { code: 'AP052-3.11', title: 'Programação de médio nível', description: 'Definir e conceituar programação de médio nível.', type: 'theory' },
    { code: 'AP052-3.12', title: 'Programação de baixo nível', description: 'Definir e conceituar programação de baixo nível.', type: 'theory' },
    { code: 'AP052-3.13', title: 'Gerações de linguagens', description: 'Quantas gerações de linguagens existem e quais são elas.', type: 'theory' },
    { code: 'AP052-3.14', title: 'Linguagem compilada', description: 'Definir e conceituar linguagem compilada.', type: 'theory' },
    { code: 'AP052-3.15', title: 'Linguagem de script', description: 'Definir e conceituar linguagem de script.', type: 'theory' },
    { code: 'AP052-3.16', title: 'Linguagem interpretada', description: 'Definir e conceituar linguagem interpretada.', type: 'theory' },
    { code: 'AP052-3.17', title: 'Paradigma de programação', description: 'Definir e conceituar paradigma de programação.', type: 'theory' },
    { code: 'AP052-3.18', title: 'Sintaxe de linguagens de programação', description: 'Definir e conceituar sintaxe de linguagens de programação.', type: 'theory' },

    // 4 — O programa
    { code: 'AP052-4.1', title: 'Um software útil', description: 'Programar um software que possa ser útil para alguma atividade do seu clube, igreja ou região.', type: 'practice' },
  ],

  modules: [
    modulo1,
    modulo2,
    modulo3,
    modulo4,
    modulo5,
    modulo6,
    {
      code: 'AP052.F',
      title: 'Avaliação Final',
      description: 'A prova que fecha a trilha, com questões de todos os requisitos.',
      lessons: [
        {
          code: 'AP052.F-L1',
          title: 'Avaliação Final de Informática Programável',
          type: 'final',
          content: '',
          requirementCodes: [],
          labType: 'final_exam',
        },
      ],
    },
  ],
};
