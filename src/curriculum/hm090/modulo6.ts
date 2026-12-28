import type { Module } from '../../types';

/*
 * HM090 módulo 6 — dois projetos de sua autoria.
 *
 * O requisito 13 pede dois projetos digitais, "100% de sua autoria", entre
 * desenho vetorial, fotografia, vídeo e animação. O dono da plataforma decidiu
 * oferecer os quatro, cada um no editor dele, e a regra de "dois" é um grupo
 * de escolha, em `lib/gruposDeEscolha.ts`.
 *
 * A teoria ensina o que "100% sua" exige, que é a decisão que governa os
 * quatro projetos, e não cita nenhum: passar no questionário daria os projetos
 * por feitos sem projeto nenhum, e o grupo de dois, por tabela, a trilha.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">O que faz uma obra ser 100% sua</h2>
<p class="mb-3">O requisito pede dois projetos <strong>100% de sua
autoria</strong>. Isso quer dizer que tudo o que aparece na obra foi você que
fez:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>as <strong>fotos</strong> e os <strong>vídeos</strong> foram você que tirou;</li>
<li>os <strong>desenhos</strong>, as formas e as letras desenhadas foram você que traçou;</li>
<li>a <strong>música</strong> e os sons são seus, ou não há música.</li>
</ul>
<p class="mb-3">Ficam de fora: imagem baixada da internet, modelo pronto do
programa, figurinha, clipart, música de outro artista e imagem gerada por
inteligência artificial a partir de um pedido. Copiar a obra de outro e chamar
de sua tem nome: <strong>plágio</strong>.</p>

<h3 class="font-bold mt-4 mb-2">O programa não é autor</h3>
<p class="mb-3">Usar um programa não tira a autoria: o pincel também não é autor
da pintura. Ferramenta de cortar, girar, acertar a luz e mudar a cor é sua para
usar. O que não pode é a ferramenta inventar o conteúdo por você.</p>

<h3 class="font-bold mt-4 mb-2">Quem aparece na obra</h3>
<p class="mb-3">Se a sua foto ou o seu vídeo mostra alguém, peça licença antes.
Para mostrar outra criança, a licença é dos pais dela. Aparecer numa obra é
escolha de quem aparece.</p>

<h3 class="font-bold mt-4 mb-2">Guarde o caminho</h3>
<p class="mb-3">O original da foto, os rascunhos, as versões do desenho e os
arquivos do projeto são a prova de que a obra é sua. Guarde o original sem
mexer, e trabalhe numa cópia.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Os quatro projetos, dos quais se fazem dois</h2>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>desenho vetorial</strong>: uma ilustração feita de formas, que se
amplia sem perder nada;</li>
<li><strong>fotografia digital</strong>: uma foto sua, tratada sem mentir sobre
o que ela mostra;</li>
<li><strong>vídeo digital</strong>: cenas que você gravou, montadas numa linha
do tempo;</li>
<li><strong>animação digital</strong>: quadros que você desenhou, um a um, com o
papel de cebola.</li>
</ul>
<p class="mb-3">Escolha os dois que mais combinam com você. Os outros dois
continuam abertos, se der vontade.</p>
`;

export const modulo6: Module = {
  code: 'HM090.6',
  title: 'Dois projetos de sua autoria',
  description: 'O que faz uma obra ser 100% sua, e quatro projetos, dos quais se fazem dois: desenho vetorial, fotografia, vídeo e animação.',
  lessons: [
    {
      code: 'HM090.6-L1',
      title: 'O que faz uma obra ser 100% sua',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.6-L1-Q1', type: 'multiple_choice',
          prompt: 'O que quer dizer um projeto ser 100% de sua autoria?',
          data: { options: [
            { id: 'a', text: 'Tudo o que aparece nele foi você que fez.', correct: true },
            { id: 'b', text: 'Foi você que apertou o botão de salvar.', porque: 'Salvar não faz ninguém autor do que está no arquivo.' },
            { id: 'c', text: 'Foi feito no seu próprio computador.', porque: 'O computador é de quem for: a autoria é do conteúdo.' },
            { id: 'd', text: 'Ninguém mais viu antes de ficar pronto.', porque: 'Mostrar antes não tira a autoria de ninguém.' },
          ]},
          explanation: 'Fotos, desenhos, sons: tudo seu.',
        },
        {
          id: 'HM090.6-L1-Q2', type: 'scenario',
          prompt: 'A Clara montou o vídeo com cenas que ela gravou, e pôs a música do seu cantor favorito. O vídeo é 100% dela?',
          data: { scenarios: [
            { id: 'a', text: 'Não: a música é de outro artista.', correct: true },
            { id: 'b', text: 'Sim: as cenas foram ela que gravou.', porque: 'A música também aparece na obra, e não é dela.' },
            { id: 'c', text: 'Sim: música não conta em vídeo.', porque: 'Conta: é parte do que se vê e se ouve.' },
            { id: 'd', text: 'Não: vídeo nunca é de ninguém.', porque: 'É de quem grava e monta, quando tudo é seu.' },
          ]},
          explanation: 'Música própria, ou nenhuma música.',
        },
        {
          id: 'HM090.6-L1-Q3', type: 'true_false',
          prompt: 'Usar o programa para acertar a luz e recortar a sua própria foto tira a sua autoria.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: o programa é ferramenta, como o pincel. A foto continua sua.' },
          ]},
          explanation: 'Ferramenta não é autor.',
        },
        {
          id: 'HM090.6-L1-Q4', type: 'multiple_choice',
          prompt: 'Qual destes cabe num desenho 100% seu?',
          data: { options: [
            { id: 'a', text: 'Uma estrela que você desenhou com a caneta.', correct: true },
            { id: 'b', text: 'Uma estrela que veio pronta no programa.', porque: 'Modelo pronto não foi você que fez.' },
            { id: 'c', text: 'Uma estrela que você baixou da internet.', porque: 'Imagem baixada é de quem a desenhou.' },
            { id: 'd', text: 'Uma estrela que uma IA gerou para você.', porque: 'Gerada a partir de um pedido não foi você que traçou.' },
          ]},
          explanation: 'Só o que você mesmo traçou.',
        },
        {
          id: 'HM090.6-L1-Q5', type: 'scenario',
          prompt: 'O Tiago quer fotografar o colega de unidade para o projeto. O que ele faz antes?',
          data: { scenarios: [
            { id: 'a', text: 'Pede licença ao colega e aos pais dele.', correct: true },
            { id: 'b', text: 'Fotografa escondido, para sair natural.', porque: 'Aparecer numa obra é escolha de quem aparece.' },
            { id: 'c', text: 'Nada: foto de amigo não precisa de licença.', porque: 'Precisa, e de criança a licença é dos pais.' },
            { id: 'd', text: 'Pede licença só depois de publicar.', porque: 'A licença vem antes, e não depois.' },
          ]},
          explanation: 'Licença antes, e dos pais quando é criança.',
        },
        {
          id: 'HM090.6-L1-Q6', type: 'true_false',
          prompt: 'Guardar o original e os rascunhos ajuda a mostrar que a obra é sua.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o caminho do trabalho é a prova da autoria.' },
          ]},
          explanation: 'Trabalhe numa cópia, e guarde o original.',
        },
        {
          id: 'HM090.6-L1-Q7', type: 'matching',
          prompt: 'Ligue cada projeto ao que ele pede de você.',
          data: { pairs: [
            { left: 'Desenho vetorial', right: 'Formas que você traçou' },
            { left: 'Fotografia digital', right: 'Uma foto que você tirou' },
            { left: 'Vídeo digital', right: 'Cenas que você gravou' },
            { left: 'Animação digital', right: 'Quadros que você desenhou' },
          ]},
          explanation: 'Quatro projetos, dos quais se fazem dois.',
        },
      ],
    },
    {
      code: 'HM090.6-L2',
      title: 'Criando um desenho vetorial de sua autoria',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-13.1'],
      labType: 'projeto_desenho_vetorial',
    },
    {
      code: 'HM090.6-L3',
      title: 'Tratando uma fotografia de sua autoria',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-13.2'],
      labType: 'projeto_fotografia_digital',
    },
    {
      code: 'HM090.6-L4',
      title: 'Montando um vídeo de sua autoria',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-13.3'],
      labType: 'projeto_video_digital',
    },
    {
      code: 'HM090.6-L5',
      title: 'Animando quadro a quadro',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-13.4'],
      labType: 'projeto_animacao_digital',
    },
  ],
};
