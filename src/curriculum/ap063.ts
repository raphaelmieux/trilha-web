import type { Specialty } from '../types';
import { modulo1 } from './ap063/modulo1';
import { modulo2 } from './ap063/modulo2';
import { modulo3 } from './ap063/modulo3';
import { modulo4 } from './ap063/modulo4';

/*
 * AP063 — Web Designer
 *
 * Os requisitos abaixo são os do documento oficial —
 * `public/curriculum files/AP063 Web Designer.pdf` —, na ordem e com a redação
 * dele. Os títulos são os da migration do seed
 * (`20261223120000_seed_ap063_web_designer`), que é o que o relatório entregue
 * ao clube cita, e `requisitosOficiais.test.ts` confere os dois lados.
 *
 * Três requisitos, e cada um vira o que ele pede:
 *
 * - o 1 são dez definições, e viram duas lições de teoria por módulo, em dois
 *   módulos: o que anda na rede (a Web, os links, a página estática e a
 *   dinâmica) e as línguas de uma página (HTML, tags, body, layout, CSS e
 *   JavaScript);
 * - o 2 pede apresentar a função do Visual Studio Code e a do Figma "em forma
 *   de ilustração ou multimídia". O dono da plataforma escolheu a apresentação
 *   de slides: um por ferramenta, com a tela dela e a função explicada, no
 *   mesmo PowerPoint da AP044 (`apresentacao_de_ferramentas`);
 * - o 3 é uma página só, escrita no Bloco de Notas e aberta no navegador, com
 *   os cinco elementos e o formulário de quatro campos
 *   (`pagina_no_bloco_de_notas`). "Usando apenas o bloco de notas" é a matéria:
 *   o editor que não ajuda em nada, e o Salvar como que acrescenta .txt a quem
 *   não trocar o tipo.
 *
 * O documento oficial escrevia `<rooter>` no item e) do requisito 3, e o
 * arquivo foi corrigido pelo dono da plataforma. A trilha ensina `<footer>`, e
 * só ele.
 */

export const ap063: Specialty = {
  code: 'AP063',
  name: 'Web Designer',
  level: 'intermediario',
  familia: 'Web Design',
  description: 'O que é uma página, com que se faz uma, e uma escrita à mão no Bloco de Notas e aberta no navegador.',

  requirements: [
    // 1 — Definições
    { code: 'AP063-1.1', title: 'Layout', description: 'Definir layout.', type: 'theory' },
    { code: 'AP063-1.2', title: 'HTML', description: 'Definir HTML.', type: 'theory' },
    { code: 'AP063-1.3', title: 'CSS', description: 'Definir CSS.', type: 'theory' },
    { code: 'AP063-1.4', title: 'JavaScript', description: 'Definir JavaScript.', type: 'theory' },
    { code: 'AP063-1.5', title: 'Tags', description: 'Definir tags.', type: 'theory' },
    { code: 'AP063-1.6', title: 'Body', description: 'Definir body.', type: 'theory' },
    { code: 'AP063-1.7', title: 'Página estática', description: 'Definir página estática.', type: 'theory' },
    { code: 'AP063-1.8', title: 'Página dinâmica', description: 'Definir página dinâmica.', type: 'theory' },
    { code: 'AP063-1.9', title: 'Links', description: 'Definir links.', type: 'theory' },
    { code: 'AP063-1.10', title: 'World Wide Web (W3)', description: 'Definir World Wide Web (W3).', type: 'theory' },

    // 2 — As duas ferramentas
    { code: 'AP063-2.1', title: 'Visual Studio Code', description: 'Apresentar em forma de ilustração ou multimídia a função do Visual Studio Code, uma das principais ferramentas do mercado para produção de um website.', type: 'mixed' },
    { code: 'AP063-2.2', title: 'Figma', description: 'Apresentar em forma de ilustração ou multimídia a função do Figma, uma das principais ferramentas do mercado para produção de um website.', type: 'mixed' },

    // 3 — A página no Bloco de Notas
    { code: 'AP063-3.1', title: '<title>', description: 'Criar uma página estática simples, usando apenas o bloco de notas e com o código rodando no browser, com o elemento <title>.', type: 'practice' },
    { code: 'AP063-3.2', title: '<header>', description: 'Na mesma página, o elemento <header>.', type: 'practice' },
    { code: 'AP063-3.3', title: '<body>', description: 'Na mesma página, o elemento <body>.', type: 'practice' },
    { code: 'AP063-3.4', title: '<menu>', description: 'Na mesma página, o elemento <menu>.', type: 'practice' },
    { code: 'AP063-3.5', title: '<footer>', description: 'Na mesma página, o elemento <footer>.', type: 'practice' },
    { code: 'AP063-3.6.1', title: 'Nome', description: 'Na mesma página, um formulário com o campo Nome.', type: 'practice' },
    { code: 'AP063-3.6.2', title: 'E-mail', description: 'No mesmo formulário, o campo E-mail.', type: 'practice' },
    { code: 'AP063-3.6.3', title: 'Telefone', description: 'No mesmo formulário, o campo Telefone.', type: 'practice' },
    { code: 'AP063-3.6.4', title: 'Mensagem', description: 'No mesmo formulário, o campo Mensagem.', type: 'practice' },
  ],

  modules: [
    modulo1,
    modulo2,
    modulo3,
    modulo4,
    {
      code: 'AP063.F',
      title: 'Avaliação Final',
      description: 'A prova que fecha a trilha, com questões de todos os requisitos.',
      lessons: [
        {
          code: 'AP063.F-L1',
          title: 'Avaliação Final de Web Designer',
          type: 'final',
          content: '',
          requirementCodes: [],
          labType: 'final_exam',
        },
      ],
    },
  ],
};
