import type { Specialty } from '../types';
import { modulo1 } from './ap064/modulo1';
import { modulo2 } from './ap064/modulo2';
import { modulo3 } from './ap064/modulo3';
import { modulo4 } from './ap064/modulo4';
import { modulo5 } from './ap064/modulo5';
import { modulo6 } from './ap064/modulo6';
import { modulo7 } from './ap064/modulo7';
import { modulo8 } from './ap064/modulo8';

/*
 * AP064 — Web Designer, Avançado
 *
 * Os 27 requisitos abaixo são os do documento oficial —
 * `public/curriculum files/AP064 Web Designer, Avançado.pdf` —, na ordem e
 * com a redação dele. Os títulos são os da migration do seed
 * (`20261223120100_seed_ap064_web_designer_avancado`), que é o que o relatório
 * entregue ao clube cita, e `requisitosOficiais.test.ts` confere os dois lados.
 *
 * O requisito 1 é ter a especialidade de Web Designer, e ele não vira módulo:
 * quem cumpre é o bloqueio da trilha (`peloPreRequisito`), como na AP043.
 *
 * O 2 são quinze definições, em três módulos de duas lições cada — as imagens
 * e o movimento, o caminho do nome ao servidor, e as pessoas, as regras e as
 * peças de um site. O 3, criar e registrar um domínio, mora com o DNS, no
 * módulo 2, porque é dele que o domínio depende.
 *
 * Os requisitos de fazer viram laboratório, cada um com o seu, pelas escolhas
 * do dono da plataforma:
 *
 * - o 4 é uma página escrita à mão com HTML, CSS e JavaScript, e cobra o
 *   `<center>` que o documento nomeia; a lição mostra também o jeito de hoje,
 *   que é centralizar pelo CSS. O documento oficial escrevia `<rooter>` no
 *   item e), e o arquivo foi corrigido. A trilha ensina `<footer>`, e só ele;
 * - o 5 é a mesma página montada num construtor visual, sem escrever código,
 *   e aberta no navegador;
 * - o 6 pede PHP ou outra linguagem, e o dono da plataforma escolheu Node com
 *   Express, o servidor simulado da vereda CC-BE001, com o banco do
 *   node:sqlite;
 * - o 7 é o projeto escrito do site do clube, na redação guiada.
 *
 * O 8 é teoria: como um site ajuda a pregar, com exemplos que existem.
 *
 * Enquanto os laboratórios não chegam, a trilha continua em construção: a
 * teoria e a prova estão escritas e conferidas pelas travas, e a tela segue
 * mostrando o cartão acinzentado.
 */

export const ap064: Specialty = {
  code: 'AP064',
  name: 'Web Designer, Avançado',
  level: 'avancado',
  familia: 'Web Design',
  preRequisito: 'AP063',
  emConstrucao: true,
  description: 'A continuação da Web Designer: a página com validação, a mesma página num construtor visual, o site do clube com cadastro, e o projeto escrito dele.',

  requirements: [
    // 1 — A especialidade anterior
    { code: 'AP064-1.1', title: 'Web Designer', description: 'Ter a especialidade de Web designer.', type: 'mixed', peloPreRequisito: true },

    // 2 — Definições
    { code: 'AP064-2.1', title: 'Bitmap Image', description: 'Definir Bitmap Image.', type: 'theory' },
    { code: 'AP064-2.2', title: 'Animation', description: 'Definir Animation.', type: 'theory' },
    { code: 'AP064-2.3', title: 'DNS', description: 'Definir DNS.', type: 'theory' },
    { code: 'AP064-2.4', title: 'Drop-Down Menu', description: 'Definir Drop-Down Menu.', type: 'theory' },
    { code: 'AP064-2.5', title: 'MySQL', description: 'Definir MySQL.', type: 'theory' },
    { code: 'AP064-2.6', title: 'Webmaster', description: 'Definir Webmaster.', type: 'theory' },
    { code: 'AP064-2.7', title: 'W3C', description: 'Definir W3C.', type: 'theory' },
    { code: 'AP064-2.8', title: 'UX/UI', description: 'Definir UX/UI.', type: 'theory' },
    { code: 'AP064-2.9', title: 'CMS', description: 'Definir CMS.', type: 'theory' },
    { code: 'AP064-2.10', title: 'FTP', description: 'Definir FTP.', type: 'theory' },
    { code: 'AP064-2.11', title: 'Hyperlink', description: 'Definir Hyperlink.', type: 'theory' },
    { code: 'AP064-2.12', title: 'JPEG', description: 'Definir JPEG.', type: 'theory' },
    { code: 'AP064-2.13', title: 'PNG', description: 'Definir PNG.', type: 'theory' },
    { code: 'AP064-2.14', title: 'Resolution', description: 'Definir Resolution.', type: 'theory' },
    { code: 'AP064-2.15', title: 'GIF', description: 'Definir GIF.', type: 'theory' },

    // 3 — O domínio
    { code: 'AP064-3.1', title: 'Criar e registrar um domínio', description: 'Quais os passos necessários para a criação de um domínio e como registrar o mesmo para funcionar na rede?', type: 'theory' },

    // 4 — A página com HTML, CSS e JavaScript
    { code: 'AP064-4.1', title: '<title>', description: 'Apresentar de forma escrita uma página estática simples, usando apenas linguagem HTML, CSS e JS, com o elemento <title>.', type: 'practice' },
    { code: 'AP064-4.2', title: '<body>', description: 'Na mesma página, o elemento <body>.', type: 'practice' },
    { code: 'AP064-4.3', title: '<menu>', description: 'Na mesma página, o elemento <menu>.', type: 'practice' },
    { code: 'AP064-4.4', title: '<center>', description: 'Na mesma página, o elemento <center>.', type: 'practice' },
    { code: 'AP064-4.5', title: '<footer>', description: 'Na mesma página, o elemento <footer>.', type: 'practice' },
    { code: 'AP064-4.6', title: 'Formulário com validação do e-mail', description: 'Na mesma página, um formulário incluindo validação do e-mail com um alerta no final.', type: 'practice' },

    // 5 — A página numa ferramenta gráfica
    { code: 'AP064-5.1', title: 'A página numa ferramenta gráfica', description: 'Usando alguma ferramenta gráfica, apresentar uma página de internet estática simples usando o CSS e carregar no browser para visualizar a página, com os mesmos elementos mencionados no requisito anterior.', type: 'practice' },

    // 6 — A página dinâmica
    { code: 'AP064-6.1', title: 'Página dinâmica do clube', description: 'Criar e apresentar uma página dinâmica para o seu clube, contendo sistema de cadastro de usuário e formulário de contatos, usando PHP ou uma linguagem de sua preferência.', type: 'practice' },

    // 7 — O projeto escrito
    { code: 'AP064-7.1', title: 'Projeto escrito do site', description: 'Apresentar um projeto escrito de um site, contendo todos os elementos necessários para o desenvolvimento do site, com capa, justificativa, objetivo e conclusão. (Usar o projeto do site do clube como prática.)', type: 'practice' },

    // 8 — Sites e o evangelho
    { code: 'AP064-8.1', title: 'Sites e a pregação do evangelho', description: 'Criar sites pode ajudar na pregação do evangelho? Como? Citar alguns exemplos que já existem na rede.', type: 'theory' },
  ],

  modules: [
    modulo1,
    modulo2,
    modulo3,
    modulo4,
    modulo5,
    modulo6,
    modulo7,
    modulo8,
    {
      code: 'AP064.F',
      title: 'Avaliação Final',
      description: 'A prova que fecha a trilha, com questões de todos os requisitos.',
      lessons: [
        {
          code: 'AP064.F-L1',
          title: 'Avaliação Final de Web Designer, Avançado',
          type: 'final',
          content: '',
          requirementCodes: [],
          labType: 'final_exam',
        },
      ],
    },
  ],
};
