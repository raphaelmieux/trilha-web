import type { Module } from '../../types';

/*
 * AP063 módulo 2 — as outras seis definições do requisito 1: HTML (1.2), tags
 * (1.5), body (1.6), layout (1.1), CSS (1.3) e JavaScript (1.4).
 *
 * Duas lições, e a divisão é a do trabalho: a primeira é sobre o que a página
 * DIZ — o HTML, escrito em tags, com o conteúdo dentro do body —; a segunda é
 * sobre como ela APARECE e o que ela FAZ — o layout que se desenha antes, o
 * CSS que o realiza e o JavaScript que responde ao clique.
 *
 * Os exemplos de código são curtos e completos: quem vai escrever a página no
 * bloco de notas, no módulo 4, precisa ter visto antes como uma tag abre e
 * fecha.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">A página é um texto com etiquetas</h2>
<p class="mb-3">Abra qualquer página e peça ao navegador para "exibir o código
fonte" (Ctrl+U). O que aparece não é um desenho: é texto, cheio de palavras
entre os sinais de menor e maior. Esse texto está escrito em
<strong>HTML</strong>, e é ele que o navegador lê para montar o que você
vê.</p>

<h3 class="font-bold mt-4 mb-2">HTML</h3>
<p class="mb-3">HTML quer dizer <em>HyperText Markup Language</em> — linguagem
de marcação de hipertexto. "Marcação" é a palavra que importa: o HTML não
calcula nada, ele <strong>marca</strong> cada pedaço do texto dizendo o que ele
é. Isto é um título. Isto é um parágrafo. Isto é um link. Isto é uma imagem.
"Hipertexto" é o texto com links, que leva a outros textos.</p>

<h3 class="font-bold mt-4 mb-2">Tags</h3>
<p class="mb-3">Cada marca do HTML se chama <strong>tag</strong> (etiqueta, em
inglês). A tag é escrita entre <code>&lt;</code> e <code>&gt;</code>, e a
maioria vem em par: uma tag de abertura e uma de fechamento, que tem uma barra
antes do nome. O que fica entre as duas é o conteúdo marcado.</p>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;h1&gt;Clube Pioneiros&lt;/h1&gt;
&lt;p&gt;Reuniões aos sábados, às 14h.&lt;/p&gt;</code></pre>
<p class="mb-3">Aqui, <code>&lt;h1&gt;</code> marca o título principal e
<code>&lt;p&gt;</code> marca um parágrafo. Algumas tags não têm conteúdo e por
isso não têm par: <code>&lt;br&gt;</code> quebra a linha e
<code>&lt;img&gt;</code> põe uma imagem.</p>
<p class="mb-3">Uma tag pode levar <strong>atributos</strong>, informações a
mais escritas dentro dela. O link é uma tag <code>&lt;a&gt;</code> com o
atributo <code>href</code>, que diz para onde ele leva:</p>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;a href="unidades.html"&gt;Conheça as unidades&lt;/a&gt;</code></pre>

<h3 class="font-bold mt-4 mb-2">Body</h3>
<p class="mb-3">Toda página HTML tem duas partes principais, uma dentro da
outra, e as duas moram dentro da tag <code>&lt;html&gt;</code>:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>o <code>&lt;head&gt;</code> (cabeça), com o que o navegador precisa saber
e não aparece dentro da página — como o título que vai na aba;</li>
<li>o <code>&lt;body&gt;</code> (corpo), com <strong>tudo o que aparece</strong>
na janela: textos, imagens, links, formulários.</li>
</ul>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;!DOCTYPE html&gt;
&lt;html lang="pt-BR"&gt;
  &lt;head&gt;
    &lt;meta charset="utf-8"&gt;
    &lt;title&gt;Clube Pioneiros&lt;/title&gt;
  &lt;/head&gt;
  &lt;body&gt;
    &lt;h1&gt;Clube Pioneiros&lt;/h1&gt;
    &lt;p&gt;Reuniões aos sábados, às 14h.&lt;/p&gt;
  &lt;/body&gt;
&lt;/html&gt;</code></pre>
<p class="mb-3">O <strong>body</strong> é, então, o corpo da página: se uma
coisa precisa aparecer na tela, ela vai dentro dele. O que estiver fora do body
e fora do head não tem lugar certo, e cada navegador decide sozinho o que fazer
com isso.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o HTML marca o que cada
pedaço do texto é; cada marca é uma tag, quase sempre em par de abertura e
fechamento; e tudo o que aparece na janela mora dentro do body.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O que a página diz, como ela aparece, o que ela faz</h2>
<p class="mb-3">O HTML diz o que cada coisa é. Mas uma página só com HTML
parece um documento de 1995: texto preto em fundo branco, tudo empilhado na
margem esquerda. O que dá forma e movimento a ela são outras três ideias.</p>

<h3 class="font-bold mt-4 mb-2">Layout: o desenho antes da página</h3>
<p class="mb-3"><strong>Layout</strong> é a arrumação dos elementos na tela:
onde fica o logotipo, onde fica o menu, quantas colunas o texto tem, onde vai o
rodapé, quanto espaço sobra entre uma coisa e outra. Um bom layout faz o olho
achar o que procura sem pensar.</p>
<p class="mb-3">Quem trabalha com sites desenha o layout <strong>antes</strong>
de escrever o código — num papel, ou numa ferramenta de design. Escrever
primeiro e arrumar depois é como montar a barraca sem olhar onde ficam as
estacas: dá trabalho dobrado.</p>

<h3 class="font-bold mt-4 mb-2">CSS: a aparência</h3>
<p class="mb-3"><strong>CSS</strong> quer dizer <em>Cascading Style Sheets</em>
— folhas de estilo em cascata. É a linguagem que diz como cada elemento
<strong>aparece</strong>: cor, tamanho da letra, fonte, espaçamento, bordas, e
em que lugar da tela ele fica. É com o CSS que o layout desenhado sai do papel.</p>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>h1 {
  color: darkgreen;
  text-align: center;
}</code></pre>
<p class="mb-3">Essa regra diz: todo <code>&lt;h1&gt;</code> da página fica
verde-escuro e centralizado. A mesma folha de estilo pode servir a todas as
páginas do site, e trocar a cor do título em todas elas passa a ser mudar uma
linha.</p>

<h3 class="font-bold mt-4 mb-2">JavaScript: o comportamento</h3>
<p class="mb-3"><strong>JavaScript</strong> é uma linguagem de programação que
o navegador executa. Ele dá <strong>comportamento</strong> à página: responder
a um clique, abrir e fechar um menu, conferir se o e-mail digitado tem arroba
antes de enviar, mostrar um aviso.</p>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;button onclick="alert('Bem-vindo ao clube!')"&gt;Entrar&lt;/button&gt;</code></pre>
<p class="mb-3">O nome engana: JavaScript não tem nada a ver com a linguagem
Java. São duas linguagens diferentes, criadas por pessoas diferentes, que só
dividem o começo do nome.</p>

<h3 class="font-bold mt-4 mb-2">As três juntas</h3>
<p class="mb-3">Pense num desbravador de uniforme: o <strong>HTML</strong> é o
corpo, o <strong>CSS</strong> é o uniforme e o <strong>JavaScript</strong> é o
movimento. E o <strong>layout</strong> é o desenho de como tudo vai ficar,
feito antes de começar.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> layout é a arrumação da tela;
CSS é a linguagem da aparência; JavaScript é a linguagem do comportamento — e
não é a linguagem Java.</p>
</div>
`;

export const modulo2: Module = {
  code: 'AP063.2',
  title: 'As três línguas de uma página',
  description: 'HTML, CSS e JavaScript — e as palavras que vêm com elas: tags, body e layout.',
  lessons: [
    {
      code: 'AP063.2-L1',
      title: 'HTML, as tags e o body',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP063-1.2', 'AP063-1.5', 'AP063-1.6'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.2-L1-Q1', type: 'multiple_choice',
          prompt: 'Por que o HTML é chamado de linguagem de marcação?',
          data: { options: [
            { id: 'a', text: 'Porque ele marca o que cada pedaço do texto é.', correct: true },
            { id: 'b', text: 'Porque ele marca a hora em que a página foi aberta.',
              porque: 'O HTML não guarda hora nenhuma. "Marcação" quer dizer marcar o que é título, parágrafo, link.' },
            { id: 'c', text: 'Porque ele faz contas para desenhar a página.',
              porque: 'O HTML não calcula nada: ele só marca o que cada pedaço do texto é.' },
            { id: 'd', text: 'Porque cada página tem uma marca d\'água escondida.',
              porque: 'Não há marca d\'água. "Marcar", aqui, é etiquetar o texto com tags.' },
          ]},
          explanation: 'HyperText Markup Language: a linguagem que marca o texto e o liga a outros textos.',
        },
        {
          id: 'AP063.2-L1-Q2', type: 'multiple_choice',
          prompt: 'Em <p>Reuniões aos sábados.</p>, qual é a tag de fechamento?',
          data: { options: [
            { id: 'a', text: '</p>', correct: true },
            { id: 'b', text: '<p>',
              porque: '<p> abre o parágrafo. A de fechamento tem a barra antes do nome: </p>.' },
            { id: 'c', text: 'Reuniões aos sábados.',
              porque: 'Esse é o conteúdo marcado, que fica entre as duas tags.' },
            { id: 'd', text: '<p/>',
              porque: 'A barra da tag de fechamento vem antes do nome, logo depois do sinal de menor: </p>.' },
          ]},
          explanation: 'A tag de fechamento repete o nome da de abertura, com uma barra antes dele.',
        },
        {
          id: 'AP063.2-L1-Q3', type: 'multiple_choice',
          prompt: 'Onde fica tudo o que aparece dentro da janela do navegador?',
          data: { options: [
            { id: 'a', text: 'Dentro do <body>.', correct: true },
            { id: 'b', text: 'Dentro do <head>.',
              porque: 'O head guarda o que o navegador precisa saber e não aparece dentro da página, como o título da aba.' },
            { id: 'c', text: 'Depois do </html>.',
              porque: 'Fora do html a coisa fica sem lugar certo, e cada navegador decide o que fazer com ela.' },
            { id: 'd', text: 'Dentro do <title>.',
              porque: 'O title tem só o texto que vai na aba do navegador.' },
          ]},
          explanation: 'O body é o corpo da página: tudo o que aparece mora nele.',
        },
        {
          id: 'AP063.2-L1-Q4', type: 'multiple_choice',
          prompt: 'O que é o href em <a href="unidades.html">Unidades</a>?',
          data: { options: [
            { id: 'a', text: 'Um atributo que diz para onde o link leva.', correct: true },
            { id: 'b', text: 'Uma segunda tag, escrita dentro da primeira.',
              porque: 'Tag dentro de tag teria os próprios sinais de menor e maior. O href é um atributo da tag a.' },
            { id: 'c', text: 'O texto que aparece sublinhado na tela.',
              porque: 'O texto que aparece é "Unidades", entre as tags. O href guarda o endereço.' },
            { id: 'd', text: 'O nome do arquivo em que a página atual está salva.',
              porque: 'O href guarda o endereço de destino do link, e não o da página atual.' },
          ]},
          explanation: 'Atributo é a informação a mais escrita dentro da tag; no link, o href guarda o destino.',
        },
        {
          id: 'AP063.2-L1-Q5', type: 'true_false',
          prompt: 'Toda tag do HTML precisa de uma tag de fechamento.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: tags sem conteúdo, como <br> e <img>, não têm par.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'A maioria vem em par; as que não marcam conteúdo, como <br> e <img>, vêm sozinhas.',
        },
        {
          id: 'AP063.2-L1-Q6', type: 'ordering',
          prompt: 'Ordene as linhas de uma página mínima, de cima para baixo.',
          data: { items: [
            { id: 'a', text: '<html>', order: 1 },
            { id: 'b', text: '<head> com o <title> dentro', order: 2 },
            { id: 'c', text: '<body> com o conteúdo dentro', order: 3 },
            { id: 'd', text: '</html>', order: 4 },
          ]},
          explanation: 'O html abre tudo, o head vem antes do body, e o html fecha no fim.',
        },
        {
          id: 'AP063.2-L1-Q7', type: 'multiple_choice',
          prompt: 'O Caio escreveu <h1>Clube Pioneiros e esqueceu de fechar a tag. O que acontece?',
          data: { options: [
            { id: 'a', text: 'O resto da página pode sair com cara de título.', correct: true },
            { id: 'b', text: 'O computador para de funcionar até a tag ser fechada.',
              porque: 'Tag esquecida não trava o computador: o navegador mostra a página do jeito que consegue.' },
            { id: 'c', text: 'Nada muda, porque o navegador ignora o h1.',
              porque: 'O navegador lê o h1, e sem o fechamento não sabe onde parar de tratar o texto como título.' },
            { id: 'd', text: 'A página abre em branco.',
              porque: 'O navegador não deixa a página em branco por uma tag aberta: ele tenta adivinhar onde ela termina.' },
          ]},
          explanation: 'Sem o </h1>, o navegador tem de adivinhar onde o título acaba — e costuma adivinhar errado.',
        },
        {
          id: 'AP063.2-L1-Q8', type: 'multiple_choice',
          prompt: 'O que o atalho Ctrl+U mostra no navegador?',
          data: { options: [
            { id: 'a', text: 'O HTML que o navegador leu.', correct: true },
            { id: 'b', text: 'A lista de sites que você visitou.',
              porque: 'O histórico abre com Ctrl+H. O Ctrl+U mostra o código fonte da página aberta.' },
            { id: 'c', text: 'Uma versão maior da página, com zoom.',
              porque: 'O zoom é Ctrl e o sinal de mais. O Ctrl+U mostra o texto em HTML por trás da página.' },
            { id: 'd', text: 'A senha guardada para aquele site.',
              porque: 'As senhas ficam nas configurações do navegador. O Ctrl+U mostra o código da página.' },
          ]},
          explanation: 'Ver o código fonte é o jeito mais rápido de descobrir que toda página é texto com tags.',
        },
      ],
    },
    {
      code: 'AP063.2-L2',
      title: 'Layout, CSS e JavaScript',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP063-1.1', 'AP063-1.3', 'AP063-1.4'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.2-L2-Q1', type: 'multiple_choice',
          prompt: 'O que é o layout de uma página?',
          data: { options: [
            { id: 'a', text: 'A arrumação dos elementos na tela.', correct: true },
            { id: 'b', text: 'O endereço da página, que vai na barra do navegador.',
              porque: 'O endereço é a URL. Layout é a arrumação dos elementos na tela.' },
            { id: 'c', text: 'O programa que abre a página.',
              porque: 'O programa que abre a página é o navegador. Layout é como ela está arrumada.' },
            { id: 'd', text: 'A senha de quem cuida do site.',
              porque: 'Layout não tem nada a ver com acesso: é a arrumação visual da página.' },
          ]},
          explanation: 'Logotipo, menu, colunas, rodapé e espaços: o layout decide onde cada um fica.',
        },
        {
          id: 'AP063.2-L2-Q2', type: 'multiple_choice',
          prompt: 'Por que se desenha o layout antes de escrever o código?',
          data: { options: [
            { id: 'a', text: 'Porque arrumar depois dá trabalho dobrado.', correct: true },
            { id: 'b', text: 'Porque o navegador não abre página sem desenho junto.',
              porque: 'O navegador abre só o código. Desenhar antes é para quem faz não refazer o trabalho.' },
            { id: 'c', text: 'Porque o desenho vira código sozinho.',
              porque: 'O desenho mostra o caminho, mas alguém ainda precisa escrever o HTML e o CSS.' },
            { id: 'd', text: 'Porque é proibido escrever código sem um desenho aprovado.',
              porque: 'Não é proibido. É que mudar um desenho custa um rabisco, e mudar o código custa refazer.' },
          ]},
          explanation: 'Mudar o desenho é apagar um rabisco; mudar o código pronto é refazer o trabalho.',
        },
        {
          id: 'AP063.2-L2-Q3', type: 'matching',
          prompt: 'Ligue cada parte da página ao que ela cuida.',
          data: { pairs: [
            { left: 'HTML', right: 'O que cada pedaço do conteúdo é' },
            { left: 'CSS', right: 'Como cada elemento aparece: cor, fonte, espaço' },
            { left: 'JavaScript', right: 'O que a página faz quando alguém clica ou digita' },
            { left: 'Layout', right: 'A arrumação da tela, desenhada antes' },
          ]},
          explanation: 'Conteúdo, aparência, comportamento e o desenho que vem antes dos três.',
        },
        {
          id: 'AP063.2-L2-Q4', type: 'multiple_choice',
          prompt: 'O que a regra de CSS h1 { color: darkgreen; } faz?',
          data: { options: [
            { id: 'a', text: 'Deixa verde-escuro todo título h1 da página.', correct: true },
            { id: 'b', text: 'Cria um título novo escrito "darkgreen".',
              porque: 'O CSS não cria conteúdo: ele muda a aparência do que o HTML já marcou.' },
            { id: 'c', text: 'Pinta o fundo da página inteira de verde.',
              porque: 'A regra começa com h1, e por isso vale só para os títulos h1, e não para a página toda.' },
            { id: 'd', text: 'Mostra uma mensagem verde quando alguém clica no título.',
              porque: 'Responder a clique é trabalho do JavaScript. O CSS só cuida da aparência.' },
          ]},
          explanation: 'A regra diz a quem vale (h1) e o que muda (a cor).',
        },
        {
          id: 'AP063.2-L2-Q5', type: 'multiple_choice',
          prompt: 'Qual destas tarefas é trabalho do JavaScript?',
          data: { options: [
            { id: 'a', text: 'Conferir se o e-mail tem arroba antes de enviar.', correct: true },
            { id: 'b', text: 'Dizer que um texto é um parágrafo.',
              porque: 'Marcar o que o texto é cabe ao HTML, com a tag <p>.' },
            { id: 'c', text: 'Escolher a fonte dos títulos.',
              porque: 'Fonte é aparência, e aparência é trabalho do CSS.' },
            { id: 'd', text: 'Decidir num papel onde o menu e o rodapé vão ficar.',
              porque: 'Isso é desenhar o layout, que vem antes de qualquer código.' },
          ]},
          explanation: 'Responder ao que a pessoa faz — clicar, digitar, enviar — é o território do JavaScript.',
        },
        {
          id: 'AP063.2-L2-Q6', type: 'true_false',
          prompt: 'JavaScript é uma versão da linguagem Java feita para a web.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: são duas linguagens diferentes, criadas por pessoas diferentes, que só dividem o começo do nome.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O nome engana: JavaScript e Java não são a mesma linguagem.',
        },
        {
          id: 'AP063.2-L2-Q7', type: 'multiple_choice',
          prompt: 'O site do clube tem dez páginas, todas usando a mesma folha de estilo. O diretor quer o título verde em vez de azul. O que muda?',
          data: { options: [
            { id: 'a', text: 'Uma linha na folha de estilo.', correct: true },
            { id: 'b', text: 'As dez páginas, uma por uma.',
              porque: 'Com a aparência numa folha de estilo só, mudar uma regra muda todas as páginas que a usam.' },
            { id: 'c', text: 'O HTML dos títulos, trocando a tag h1 por outra.',
              porque: 'A tag diz o que o texto é. A cor é aparência, e mora no CSS.' },
            { id: 'd', text: 'O JavaScript, que pinta o título a cada clique.',
              porque: 'Cor fixa não pede comportamento nenhum: é uma regra de CSS.' },
          ]},
          explanation: 'É a grande vantagem do CSS: a aparência de todo o site num lugar só.',
        },
        {
          id: 'AP063.2-L2-Q8', type: 'multiple_choice',
          prompt: 'O que quer dizer a sigla CSS?',
          data: { options: [
            { id: 'a', text: 'Folhas de estilo em cascata.', correct: true },
            { id: 'b', text: 'Código de servidor seguro.',
              porque: 'CSS é Cascading Style Sheets: folhas de estilo em cascata, a linguagem da aparência.' },
            { id: 'c', text: 'Central de suporte do site.',
              porque: 'CSS não é um setor: é a linguagem que cuida da aparência da página.' },
            { id: 'd', text: 'Cópia de segurança do sistema.',
              porque: 'Cópia de segurança é backup. CSS é a linguagem das folhas de estilo.' },
          ]},
          explanation: 'Cascading Style Sheets: as regras de aparência, aplicadas em cascata.',
        },
      ],
    },
  ],
};
