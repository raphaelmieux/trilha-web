import type { Specialty } from '../types';
import { modulo1 } from './hm079/modulo1';
import { modulo2 } from './hm079/modulo2';
import { modulo3 } from './hm079/modulo3';
import { modulo4 } from './hm079/modulo4';
import { modulo5 } from './hm079/modulo5';
import { modulo6 } from './hm079/modulo6';

/*
 * HM079 — Desenho Vetorial
 *
 * Os requisitos abaixo são os do documento oficial —
 * `public/curriculum files/HM079 Desenho Vetorial.pdf` —, na ordem e com a
 * redação dele. Os títulos são os da migration do seed
 * (`20261224040000_seed_hm079_desenho_vetorial`), que é o que o relatório
 * entregue ao clube cita.
 *
 * É a primeira trilha fora da computação, e a que a família de veredas de
 * Design prepara: quem percorreu a CC-DG002 chega aqui sabendo o que é nó, alça
 * e curva de Bézier.
 *
 * - os requisitos 1 a 7 são teoria, em três módulos pelo assunto: o que é o
 *   vetor, a curva de Bézier, e os programas, editores e formatos;
 * - o 8 pede escolher um programa e demonstrar cinco atalhos e vinte
 *   ferramentas dele. O dono da plataforma decidiu que a demonstração acontece
 *   no editor da plataforma, que segue o arranjo e os atalhos comuns aos
 *   programas de verdade;
 * - o 9 pede três dos seis desenhos, e os seis são oferecidos — a regra de
 *   "três" é um grupo de escolha, em `lib/gruposDeEscolha.ts`;
 * - o 10 pede a avaliação de profissionais, e o dono da plataforma decidiu
 *   por uma banca simulada, em que cada comentário sai do que o desenho tem.
 *
 * Os requisitos de prática — o 8, o 9 e o 10 — são citados só pelos
 * laboratórios. Passar num questionário de teoria grava "concluído" em todo
 * requisito citado, e a teoria que citasse os desenhos os daria por feitos.
 *
 * A trilha continua em construção até os oito laboratórios existirem.
 */

export const hm079: Specialty = {
  code: 'HM079',
  name: 'Desenho Vetorial',
  level: 'intermediario',
  familia: 'Artes e Habilidades Manuais',
  description: 'Desenho que se amplia sem perder qualidade, feito em programa vetorial: o que é o vetor, a curva de Bézier, os programas e os formatos, vinte ferramentas na mão e três desenhos de verdade avaliados por profissionais.',
  emConstrucao: true,

  requirements: [
    { code: 'HM079-1.1', title: 'Desenho vetorial', description: 'O que é desenho vetorial?', type: 'theory' },
    { code: 'HM079-2.1', title: 'Programas de desenho vetorial', description: 'Citar três programas especializados em desenho vetorial.', type: 'theory' },
    { code: 'HM079-3.1', title: 'Formatos de imagens vetoriais', description: 'Citar os cinco formatos mais comuns de imagens vetoriais.', type: 'theory' },
    { code: 'HM079-4.1', title: 'Desenho vetorial e raster', description: 'Quais as diferenças entre desenho vetorial e raster?', type: 'theory' },
    { code: 'HM079-5.1', title: 'Qualidade ao ampliar', description: 'Explicar como o desenho vetorial pode manter a qualidade quando ampliado.', type: 'theory' },
    { code: 'HM079-6.1', title: 'Curva de Bézier', description: 'O que é Curva de Bézier? Qual sua importância para a estrutura do desenho vetorial?', type: 'theory' },
    { code: 'HM079-7.1', title: 'Editores de bitmap e vetoriais', description: 'Quais as principais diferenças entre um editor de imagem bitmaps e um editor de imagem vetorial? Citar dois exemplos de cada tipo de editor.', type: 'theory' },

    // 8 — O programa escolhido
    { code: 'HM079-8.1', title: 'Atalhos do programa escolhido', description: 'Escolher um programa de desenho vetorial, explicar o porquê de tê-lo escolhido e demonstrar ao instrutor cinco ou mais atalhos de mouse e/ou teclado, dentro do programa escolhido.', type: 'practice' },
    { code: 'HM079-8.2', title: 'Vinte ferramentas', description: 'Apresentar e demonstrar ao instrutor o uso de, pelo menos, 20 ferramentas diferentes do programa escolhido.', type: 'practice' },

    // 9 — Três dos seis desenhos
    { code: 'HM079-9.1', title: 'Emblema D1', description: 'Completar o emblema D1 do Clube de Desbravadores, mostrando o uso de linhas guia e régua.', type: 'practice' },
    { code: 'HM079-9.2', title: 'Desenho à mão livre', description: 'Completar um desenho de sua escolha, mostrando o uso da ferramenta “mãos livres”.', type: 'practice' },
    { code: 'HM079-9.3', title: 'Animal com detalhes', description: 'Completar o desenho de um animal, mostrando o uso de detalhes.', type: 'practice' },
    { code: 'HM079-9.4', title: 'Divulgação de evento', description: 'Completar um banner, faixa ou cartaz de divulgação de algum evento de seu Clube ou Igreja.', type: 'practice' },
    { code: 'HM079-9.5', title: 'Rosto vetorizado', description: 'Transformar uma foto de um rosto em um desenho vetorial, utilizando as ferramentas necessárias como rastreador de bitmap, filtro de transparência, etc.', type: 'practice' },
    { code: 'HM079-9.6', title: 'Emblema do clube', description: 'Completar o emblema do seu clube e/ou unidade.', type: 'practice' },

    // 10 — A avaliação
    { code: 'HM079-10.1', title: 'Avaliação de profissionais', description: 'Submeter os desenhos feitos no cumprimento dessa especialidade à avaliação de profissionais da área e apresentar ao instrutor os comentários, avaliações e propostas de alteração feitas por eles.', type: 'practice' },
  ],

  modules: [
    modulo1,
    modulo2,
    modulo3,
    modulo4,
    modulo5,
    modulo6,
    {
      code: 'HM079.F',
      title: 'Avaliação Final',
      description: 'A prova que fecha a trilha, com questões de todos os requisitos.',
      lessons: [
        {
          code: 'HM079.F-L1',
          title: 'Avaliação Final de Desenho Vetorial',
          type: 'final',
          content: '',
          requirementCodes: [],
          labType: 'final_exam',
        },
      ],
    },
  ],
};
