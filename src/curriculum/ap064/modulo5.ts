import type { Module } from '../../types';

/*
 * AP064 módulo 5 — a mesma página do requisito 4, montada numa ferramenta
 * gráfica (5.1).
 *
 * O documento diz "alguma ferramenta gráfica", e o dono da plataforma
 * escolheu um construtor visual próprio: põe-se o bloco na página, ajusta-se o
 * estilo num painel, e a ferramenta escreve o HTML e o CSS por baixo. A teoria
 * fala da categoria — construtores visuais, editores de blocos — e não de uma
 * marca, porque o desbravador pode encontrar qualquer uma delas.
 *
 * O ponto da lição é o que a ferramenta faz por quem a usa, e o que ela não
 * faz: o código continua existindo, e é ele que o navegador lê. Quem fez o
 * módulo 4 à mão reconhece o código que a ferramenta escreveu.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Montar a página sem escrever código</h2>
<p class="mb-3">No módulo anterior você escreveu cada tag. Uma
<strong>ferramenta gráfica</strong> de site — chamada também de
<strong>construtor visual</strong> — deixa montar a mesma página sem digitar
código: põe-se um bloco de título na página — arrastando ou clicando, conforme
a ferramenta —, escreve-se o texto dele, escolhe-se a cor num painel, e a
página aparece pronta enquanto se monta. Construtores como o Google Sites, o Wix e o editor de blocos do
WordPress funcionam assim.</p>
<p class="mb-3">O nome técnico disso é <strong>WYSIWYG</strong>, do inglês
"what you see is what you get": o que você vê enquanto monta é o que vai sair.
É o mesmo jeito do editor de texto, em que o negrito aparece negrito na hora,
e não como uma marcação.</p>

<h3 class="font-bold mt-4 mb-2">O código continua lá</h3>
<p class="mb-3">O navegador só entende HTML, CSS e JavaScript. A ferramenta
gráfica não troca isso: ela <strong>escreve o código por você</strong>. Cada
bloco posto na página vira uma tag, e cada cor escolhida no painel vira uma regra de
CSS. Toda boa ferramenta deixa ver o código que escreveu — e quem fez a página
à mão no módulo 4 reconhece o <code>&lt;footer&gt;</code> e o
<code>text-align</code> que apareceram ali.</p>

<h3 class="font-bold mt-4 mb-2">O caminho de uma página na ferramenta</h3>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li>Arrastar os blocos da lateral para a página, na ordem em que aparecem:
cabeçalho, menu, conteúdo, formulário, rodapé.</li>
<li>Escrever o texto de cada bloco e ajustar o estilo no painel de
propriedades: cor, tamanho da letra, alinhamento.</li>
<li>Conferir na <strong>pré-visualização</strong>, inclusive no tamanho de um
celular.</li>
<li><strong>Exportar</strong> ou <strong>publicar</strong>: a ferramenta gera os
arquivos HTML e CSS.</li>
<li>Abrir no navegador e ver a página de verdade, fora da ferramenta.</li>
</ol>

<h3 class="font-bold mt-4 mb-2">O que ela faz por você, e o que não faz</h3>
<p class="mb-3">Ela poupa digitação, não esquece de fechar tag e mostra o
resultado na hora. Por isso é o caminho de muita gente que precisa de um site
e não programa.</p>
<p class="mb-3">Ela não decide por você: o título que não diz de que página se
trata, a cor clara demais sobre o fundo claro e o formulário sem rótulo saem da
ferramenta tão errados quanto sairiam à mão. E o código que ela escreve
costuma ser mais comprido que o escrito à mão, com camadas de caixas uma dentro
da outra — funciona, e é mais difícil de mexer fora dela.</p>
<p class="mb-3">Algumas ferramentas só existem na internet e guardam o site
nelas, com um endereço delas. Sair delas depois pode ser difícil. Quem escolhe
a ferramenta para o site do clube olha também isso: dá para exportar os
arquivos e levar para outro lugar?</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> a ferramenta gráfica monta a
página por blocos e escreve o HTML e o CSS por você. O código continua
existindo, as decisões continuam suas, e a página só está pronta quando abre
no navegador.</p>
</div>
`;

export const modulo5: Module = {
  code: 'AP064.5',
  title: 'A mesma página, sem escrever código',
  description: 'A página do requisito anterior montada numa ferramenta gráfica e aberta no navegador.',
  lessons: [
    {
      code: 'AP064.5-L1',
      title: 'O que uma ferramenta gráfica faz por você',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-5.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.5-L1-Q1', type: 'multiple_choice',
          prompt: 'O que é um construtor visual de sites?',
          data: { options: [
            { id: 'a', text: 'Uma ferramenta que monta a página por blocos.', correct: true },
            { id: 'b', text: 'Uma pessoa contratada para desenhar o site do clube à mão, numa folha de papel.',
              porque: 'O construtor é um programa: põe-se o bloco e ele escreve o código.' },
            { id: 'c', text: 'Um servidor que guarda o site.',
              porque: 'O servidor guarda e entrega. O construtor é onde se monta a página.' },
            { id: 'd', text: 'Um tipo de domínio.',
              porque: 'O domínio é o nome do site; o construtor é uma ferramenta de montar.' },
          ]},
          explanation: 'Arrasta-se o bloco, escreve-se o texto, escolhe-se a cor, e a página aparece enquanto se monta.',
        },
        {
          id: 'AP064.5-L1-Q2', type: 'multiple_choice',
          prompt: 'O que quer dizer WYSIWYG?',
          data: { options: [
            { id: 'a', text: 'O que você vê é o que vai sair.', correct: true },
            { id: 'b', text: 'Que a ferramenta funciona sem internet e sem nenhum programa instalado no computador.',
              porque: 'A sigla fala de ver o resultado enquanto se monta, e não de internet.' },
            { id: 'c', text: 'Que o site é gratuito.',
              porque: 'A sigla não diz nada de preço.' },
            { id: 'd', text: 'Que não existe código nenhum.',
              porque: 'O código existe: a ferramenta o escreve por você.' },
          ]},
          explanation: 'Como no editor de texto: o negrito aparece negrito na hora, e não como marcação.',
        },
        {
          id: 'AP064.5-L1-Q3', type: 'true_false',
          prompt: 'A página feita numa ferramenta gráfica funciona sem HTML e sem CSS.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'O navegador só entende HTML, CSS e JavaScript. A ferramenta escreve esse código por você.' },
          ]},
          explanation: 'Cada bloco vira uma tag, e cada cor escolhida vira uma regra de CSS.',
        },
        {
          id: 'AP064.5-L1-Q4', type: 'multiple_choice',
          prompt: 'No construtor, você escolheu centralizar o título no painel de propriedades. O que a ferramenta escreveu?',
          data: { options: [
            { id: 'a', text: 'Uma regra de CSS, como text-align: center.', correct: true },
            { id: 'b', text: 'Uma imagem do título já centralizado, para pôr no lugar do texto da página.',
              porque: 'Ela não troca o texto por imagem. O alinhamento vira uma regra de CSS.' },
            { id: 'c', text: 'Um novo domínio.',
              porque: 'O domínio não tem nada com o alinhamento.' },
            { id: 'd', text: 'Nada: o alinhamento só existe dentro da ferramenta.',
              porque: 'Se só existisse lá, o título sairia sem centralizar no navegador.' },
          ]},
          explanation: 'É o mesmo text-align do módulo 4 — só que foi a ferramenta que escreveu.',
        },
        {
          id: 'AP064.5-L1-Q5', type: 'ordering',
          prompt: 'Ordene o caminho de uma página feita na ferramenta gráfica.',
          data: { items: [
            { id: 'a', text: 'Arrastar os blocos para a página', order: 1 },
            { id: 'b', text: 'Escrever os textos e ajustar o estilo', order: 2 },
            { id: 'c', text: 'Exportar os arquivos', order: 3 },
            { id: 'd', text: 'Abrir no navegador', order: 4 },
          ]},
          explanation: 'Montar, ajustar, exportar e conferir fora da ferramenta.',
        },
        {
          id: 'AP064.5-L1-Q6', type: 'multiple_choice',
          prompt: 'O que a ferramenta gráfica não faz por você?',
          data: { options: [
            { id: 'a', text: 'Escolher um título que diga de que é a página.', correct: true },
            { id: 'b', text: 'Fechar as tags que abriu, para o navegador não se perder no meio da página.',
              porque: 'Isso ela faz: não esquece de fechar tag. As decisões de conteúdo é que são suas.' },
            { id: 'c', text: 'Mostrar a página enquanto se monta.',
              porque: 'Mostrar na hora é justamente o que ela faz.' },
            { id: 'd', text: 'Escrever o CSS da cor escolhida.',
              porque: 'Isso ela escreve por você.' },
          ]},
          explanation: 'Título ruim, cor sem contraste e formulário sem rótulo saem errados da ferramenta como sairiam à mão.',
        },
        {
          id: 'AP064.5-L1-Q7', type: 'multiple_choice',
          prompt: 'Por que abrir a página no navegador, fora da ferramenta, no fim?',
          data: { options: [
            { id: 'a', text: 'É lá que o visitante vai vê-la.', correct: true },
            { id: 'b', text: 'Porque a ferramenta apaga a página se ela não for aberta no navegador logo em seguida.',
              porque: 'A ferramenta não apaga nada. Conferir no navegador mostra o que o visitante vai ver.' },
            { id: 'c', text: 'Porque é o único jeito de salvar.',
              porque: 'Salvar e exportar são outra coisa. Abrir no navegador é conferir.' },
            { id: 'd', text: 'Não é preciso abrir.',
              porque: 'É: o requisito pede carregar no browser, e é o que mostra a página de verdade.' },
          ]},
          explanation: 'A página está pronta quando abre no navegador, e não quando parece pronta na ferramenta.',
        },
        {
          id: 'AP064.5-L1-Q8', type: 'multiple_choice',
          prompt: 'Ao escolher uma ferramenta gráfica para o site do clube, qual pergunta evita problema no futuro?',
          data: { options: [
            { id: 'a', text: 'Dá para exportar os arquivos?', correct: true },
            { id: 'b', text: 'Ela tem o maior número de cores disponíveis no painel de propriedades?',
              porque: 'Cor sobra em qualquer uma. Sair da ferramenta com o site é o que pode ficar difícil.' },
            { id: 'c', text: 'O nome dela é curto?',
              porque: 'O nome da ferramenta não muda nada no site.' },
            { id: 'd', text: 'Ela tem animações?',
              porque: 'Animação é detalhe. Levar o site para outro lugar é o que costuma travar.' },
          ]},
          explanation: 'Ferramenta que guarda o site só nela pode prender o clube quando ele quiser mudar.',
        },
      ],
    },
    {
      code: 'AP064.5-L2',
      title: 'Montando a página no construtor visual',
      type: 'lab',
      content: '',
      requirementCodes: ['AP064-5.1'],
      labType: 'construtor_de_site',
    },
  ],
};
