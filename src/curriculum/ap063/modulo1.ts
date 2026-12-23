import type { Module } from '../../types';

/*
 * AP063 módulo 1 — quatro definições do requisito 1 que andam juntas: a World
 * Wide Web (1.10), os links (1.9), a página estática (1.7) e a dinâmica (1.8).
 *
 * A ordem é a do caminho de quem chega: primeiro a teia, depois o fio que liga
 * uma página à outra, e só então a pergunta sobre o que está do outro lado do
 * fio — um arquivo que é sempre o mesmo, ou uma página montada na hora.
 *
 * A AP034 já definiu internet e navegador. Aqui a matéria é a diferença entre
 * as duas coisas que todo mundo chama de "internet": a rede e a web que corre
 * em cima dela.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">A internet é a estrada; a web é um dos carros</h2>
<p class="mb-3">Quase todo mundo diz "entrei na internet" para dizer "abri um
site". As duas coisas andam juntas, mas não são a mesma. A
<strong>internet</strong> é a rede: milhões de computadores ligados por cabos,
fibra e sinais sem fio, trocando dados. A <strong>World Wide Web</strong> — a
"teia do tamanho do mundo" — é um serviço que roda em cima dessa rede: o
conjunto de páginas que você abre no navegador.</p>
<p class="mb-3">Outros serviços usam a mesma rede e não são web: o e-mail que
chega no aplicativo de correio, a chamada de vídeo, o jogo on-line, a
atualização do celular. Todos andam pela internet. Só as páginas formam a
web.</p>

<h3 class="font-bold mt-4 mb-2">Por que "W3" e "www"</h3>
<p class="mb-3">World Wide Web tem três palavras que começam com W, e por isso
ela também é chamada de <strong>W3</strong> ou <strong>WWW</strong>. É daí que
vem o "www." no começo de tantos endereços — um costume, e não uma regra: muito
site funciona sem ele.</p>
<p class="mb-3">A web foi criada entre 1989 e 1991 por Tim Berners-Lee, um
físico que trabalhava num laboratório na Suíça e queria que os pesquisadores
lessem os documentos uns dos outros sem trocar disquete. Ele inventou três
peças que existem até hoje: o endereço de cada página (a URL), a linguagem em
que a página é escrita (o HTML) e o jeito de pedir a página a outro computador
(o HTTP).</p>

<h3 class="font-bold mt-4 mb-2">O fio da teia: o link</h3>
<p class="mb-3">O que transforma um monte de páginas soltas numa teia é o
<strong>link</strong> — também chamado de <strong>hiperlink</strong>. Link é um
pedaço da página, um texto ou uma imagem, que leva a outro lugar quando você
clica. Na maioria dos sites o texto do link aparece sublinhado ou de outra cor,
e o ponteiro do mouse vira uma mãozinha em cima dele.</p>
<p class="mb-3">Um link pode levar:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>a <strong>outra página do mesmo site</strong> — do início do site do clube
para a página das unidades;</li>
<li>a <strong>outro site</strong> — da página do clube para o site da
associação;</li>
<li>a <strong>outro ponto da mesma página</strong> — o "voltar ao topo" no fim
de uma página comprida;</li>
<li>a <strong>um arquivo</strong> — a ficha de inscrição em PDF para
baixar.</li>
</ul>
<p class="mb-3">Quando o endereço que o link guarda não existe mais, você
clica e cai numa página de erro. É o <strong>link quebrado</strong>: o fio que
leva a lugar nenhum. Quem cuida de um site confere os links de tempos em
tempos, porque página que muda de endereço deixa para trás links quebrados nos
sites de outras pessoas.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> a internet é a rede; a web
(W3) é o conjunto de páginas que corre nela; e o link é o que liga uma página
à outra.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O que está do outro lado do link</h2>
<p class="mb-3">Toda vez que você abre uma página, o navegador pede um arquivo a
outro computador, chamado <strong>servidor</strong>, e mostra o que recebeu. A
pergunta desta lição é: esse arquivo já estava pronto, esperando, ou foi
montado na hora, só para você?</p>

<h3 class="font-bold mt-4 mb-2">Página estática: escrita uma vez, igual para todos</h3>
<p class="mb-3">A <strong>página estática</strong> é um arquivo escrito antes e
guardado no servidor. Todo mundo que abre recebe exatamente o mesmo arquivo, e
o que está nele só muda quando alguém o edita e salva de novo.</p>
<p class="mb-3">Pense na página do clube com o horário das reuniões: "sábados,
das 14h às 17h, no salão da igreja". Ela foi escrita uma vez. Quem abre hoje e
quem abre daqui a três meses vê o mesmo texto — até que o secretário mude o
horário no arquivo.</p>
<p class="mb-3">Estática não quer dizer parada. Uma página estática pode ter
imagem, animação e botão que abre um menu: o que a define é que o
<strong>arquivo</strong> que chega é sempre o mesmo.</p>

<h3 class="font-bold mt-4 mb-2">Página dinâmica: montada a cada visita</h3>
<p class="mb-3">A <strong>página dinâmica</strong> não existe pronta. Quando
alguém a pede, um programa no servidor busca o que precisa — quase sempre num
banco de dados — e monta a página naquele momento. Duas pessoas podem abrir o
mesmo endereço e receber páginas diferentes.</p>
<p class="mb-3">Exemplos que você conhece:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>o painel desta plataforma, que mostra o <strong>seu</strong> nome e o
<strong>seu</strong> progresso;</li>
<li>a página de resultados de um buscador, montada com as palavras que você
digitou;</li>
<li>a loja que mostra quantas unidades de um produto ainda restam;</li>
<li>a lista de inscritos de um evento, que cresce a cada inscrição.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Qual escolher</h3>
<p class="mb-3">A estática é mais simples: basta um arquivo, e ela abre rápido
porque não há nada a montar. Serve para o que muda pouco — a apresentação do
clube, a história dele, o endereço da sede.</p>
<p class="mb-3">A dinâmica serve quando o conteúdo depende de quem pede ou muda
o tempo todo: login, cadastro, formulário que guarda o que alguém escreveu,
lista que cresce. Ela pede mais: um programa no servidor e, quase sempre, um
banco de dados.</p>
<p class="mb-3">Neste nível você vai escrever uma página estática. A página
dinâmica do clube, com cadastro e contato, é o assunto da Web Designer,
Avançado.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>O teste que separa as duas:</strong> se dois
visitantes, no mesmo momento, sempre recebem o mesmo arquivo, a página é
estática. Se a página é montada na hora, com dados de quem pede ou do momento,
ela é dinâmica.</p>
</div>
`;

export const modulo1: Module = {
  code: 'AP063.1',
  title: 'A teia e o que anda nela',
  description: 'A World Wide Web, os links que a costuram, e a diferença entre a página que é sempre a mesma e a que muda.',
  lessons: [
    {
      code: 'AP063.1-L1',
      title: 'A web e os links que a costuram',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP063-1.10', 'AP063-1.9'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.1-L1-Q1', type: 'multiple_choice',
          prompt: 'Qual é a diferença entre a internet e a World Wide Web?',
          data: { options: [
            { id: 'a', text: 'A internet é a rede; a web são as páginas que andam nela.', correct: true },
            { id: 'b', text: 'São dois nomes para a mesma coisa, um em português e outro em inglês.',
              porque: 'Não são a mesma coisa: o e-mail e a chamada de vídeo usam a internet e não fazem parte da web.' },
            { id: 'c', text: 'A web é a rede de cabos, e a internet é o que aparece no navegador.',
              porque: 'É ao contrário: a internet é a rede, e a web é o serviço de páginas que corre em cima dela.' },
            { id: 'd', text: 'A internet só existe no computador, e a web só existe no celular.',
              porque: 'As duas existem em qualquer aparelho ligado à rede. A diferença é entre rede e serviço, e não entre aparelhos.' },
          ]},
          explanation: 'A internet é a estrada; a web é um dos serviços que andam nela, ao lado do e-mail, do jogo on-line e da chamada de vídeo.',
        },
        {
          id: 'AP063.1-L1-Q2', type: 'multiple_choice',
          prompt: 'O Tiago mandou uma mensagem de e-mail para o diretor do clube pelo aplicativo de correio do celular. O que ele usou?',
          data: { options: [
            { id: 'a', text: 'A internet, mas não a web: o e-mail é outro serviço da mesma rede.', correct: true },
            { id: 'b', text: 'A web, porque toda mensagem que viaja pela rede faz parte dela.',
              porque: 'Nem tudo o que viaja pela rede é web. A web é o conjunto de páginas abertas no navegador.' },
            { id: 'c', text: 'Nem a internet nem a web, porque o celular manda e-mail pela antena da operadora.',
              porque: 'A antena da operadora é justamente um dos caminhos pelos quais o celular entra na internet.' },
            { id: 'd', text: 'Um link, porque o e-mail leva de um aparelho a outro.',
              porque: 'Link é o pedaço de uma página que leva a outro lugar. Uma mensagem de e-mail não é um link.' },
          ]},
          explanation: 'Aplicativo de correio, chamada de vídeo e jogo on-line usam a internet sem passar pela web.',
        },
        {
          id: 'AP063.1-L1-Q3', type: 'multiple_choice',
          prompt: 'Por que a World Wide Web também é chamada de W3?',
          data: { options: [
            { id: 'a', text: 'Porque o nome tem três palavras que começam com W.', correct: true },
            { id: 'b', text: 'Porque ela é a terceira versão da internet.',
              porque: 'Não é uma versão da internet: é um serviço que corre nela. O 3 conta as letras W do nome.' },
            { id: 'c', text: 'Porque precisa de três computadores para abrir uma página.',
              porque: 'Uma página precisa de dois: o seu, que pede, e o servidor, que responde. O 3 vem do nome.' },
            { id: 'd', text: 'Porque foi criada no ano de 2003.',
              porque: 'A web foi criada entre 1989 e 1991. O 3 conta as letras W de World Wide Web.' },
          ]},
          explanation: 'World, Wide e Web: três W. Daí W3, WWW e o "www." no começo de muitos endereços.',
        },
        {
          id: 'AP063.1-L1-Q4', type: 'multiple_choice',
          prompt: 'O que é um link?',
          data: { options: [
            { id: 'a', text: 'Um texto ou imagem que leva a outro lugar no clique.', correct: true },
            { id: 'b', text: 'O cabo que liga o computador ao roteador.',
              porque: 'Esse cabo faz parte da rede. Link é um pedaço da página que leva a outro lugar.' },
            { id: 'c', text: 'O endereço da página, escrito na barra do alto do navegador.',
              porque: 'O endereço é a URL. O link guarda um endereço, mas é o texto ou a imagem em que se clica.' },
            { id: 'd', text: 'A senha que libera a entrada num site.',
              porque: 'Senha não leva a lugar nenhum. O link é o fio que liga uma página à outra.' },
          ]},
          explanation: 'É o link, ou hiperlink, que transforma páginas soltas numa teia.',
        },
        {
          id: 'AP063.1-L1-Q5', type: 'multiple_choice',
          prompt: 'A Lívia clicou no link "Inscrições 2025" no site do clube e caiu numa página de erro. O que aconteceu, mais provavelmente?',
          data: { options: [
            { id: 'a', text: 'O link está quebrado: o endereço dele não existe mais.', correct: true },
            { id: 'b', text: 'O navegador dela não sabe abrir os links das fichas de inscrição.',
              porque: 'Todo navegador abre qualquer link. O problema está no endereço para onde o link aponta.' },
            { id: 'c', text: 'A internet acabou naquele momento no bairro dela.',
              porque: 'Sem internet, nem a página do clube teria aberto. A página de erro mostra que a rede funciona e o endereço é que sumiu.' },
            { id: 'd', text: 'Ela clicou com o botão errado do mouse.',
              porque: 'O botão direito abre um menu, e não uma página de erro. A página de erro vem do endereço que não existe.' },
          ]},
          explanation: 'Página que muda de endereço ou é apagada deixa para trás links quebrados — por isso quem cuida de um site confere os links.',
        },
        {
          id: 'AP063.1-L1-Q6', type: 'matching',
          prompt: 'Ligue cada link ao lugar para onde ele leva.',
          data: { pairs: [
            { left: '"Unidades", no menu do site do clube', right: 'Outra página do mesmo site' },
            { left: '"Site da associação", no rodapé', right: 'Outro site' },
            { left: '"Voltar ao topo", no fim da página', right: 'Outro ponto da mesma página' },
            { left: '"Ficha de inscrição (PDF)"', right: 'Um arquivo para baixar' },
          ]},
          explanation: 'O link pode levar a outra página do site, a outro site, a outro ponto da mesma página ou a um arquivo.',
        },
        {
          id: 'AP063.1-L1-Q7', type: 'true_false',
          prompt: 'Um site só funciona se o endereço dele começar com "www.".',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o "www." é um costume que vem do nome World Wide Web, e muito site funciona sem ele.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O "www." veio do nome da web, mas é costume, e não regra.',
        },
        {
          id: 'AP063.1-L1-Q8', type: 'multiple_choice',
          prompt: 'Quais três peças Tim Berners-Lee inventou para a web, e que existem até hoje?',
          data: { options: [
            { id: 'a', text: 'A URL, o HTML e o HTTP.', correct: true },
            { id: 'b', text: 'O cabo de rede, o roteador e o modem.',
              porque: 'Essas peças fazem parte da rede, a internet, que já existia antes da web.' },
            { id: 'c', text: 'O e-mail, a chamada de vídeo e o jogo on-line.',
              porque: 'Esses são outros serviços da internet, e não peças da web.' },
            { id: 'd', text: 'O teclado, o mouse e o monitor.',
              porque: 'São periféricos do computador, bem mais antigos que a web.' },
          ]},
          explanation: 'URL, HTML e HTTP: o endereço, a linguagem e o jeito de pedir uma página.',
        },
      ],
    },
    {
      code: 'AP063.1-L2',
      title: 'A página que é sempre a mesma, e a que muda',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP063-1.7', 'AP063-1.8'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.1-L2-Q1', type: 'multiple_choice',
          prompt: 'O que define uma página estática?',
          data: { options: [
            { id: 'a', text: 'O arquivo chega igual para todo mundo que abre.', correct: true },
            { id: 'b', text: 'A página não tem nenhuma imagem nem animação.',
              porque: 'Página estática pode ter imagem e animação. O que a define é o arquivo ser sempre o mesmo.' },
            { id: 'c', text: 'A página fica parada sem ninguém conseguir rolar a tela.',
              porque: '"Estática" fala do arquivo, e não da tela: toda página rola.' },
            { id: 'd', text: 'A página só abre sem internet.',
              porque: 'A página estática fica guardada num servidor e abre pela internet, como qualquer outra.' },
          ]},
          explanation: 'Escrita uma vez e igual para todos: o conteúdo só muda quando alguém edita o arquivo.',
        },
        {
          id: 'AP063.1-L2-Q2', type: 'multiple_choice',
          prompt: 'O que acontece no servidor quando alguém abre uma página dinâmica?',
          data: { options: [
            { id: 'a', text: 'Um programa busca os dados e monta a página naquele momento.', correct: true },
            { id: 'b', text: 'O servidor manda um arquivo que foi escrito antes e nunca muda.',
              porque: 'Esse é o caso da página estática. A dinâmica não existe pronta: é montada a cada visita.' },
            { id: 'c', text: 'O servidor desliga e liga de novo para atualizar.',
              porque: 'O servidor continua ligado. Quem monta a página é um programa que roda nele.' },
            { id: 'd', text: 'Quem visita precisa escrever o HTML da página.',
              porque: 'Quem visita só pede a página. Quem a monta é o programa no servidor.' },
          ]},
          explanation: 'A dinâmica é montada na hora, quase sempre com dados de um banco de dados.',
        },
        {
          id: 'AP063.1-L2-Q3', type: 'multiple_choice',
          prompt: 'Qual destas páginas é dinâmica?',
          data: { options: [
            { id: 'a', text: 'O painel que mostra o seu nome e o seu progresso na plataforma.', correct: true },
            { id: 'b', text: 'A página com o horário das reuniões, escrita uma vez pelo secretário.',
              porque: 'Escrita uma vez e igual para todos: é estática, até alguém editar o arquivo.' },
            { id: 'c', text: 'A história do clube, que não muda há anos.',
              porque: 'O arquivo é sempre o mesmo para quem abre, então ela é estática.' },
            { id: 'd', text: 'O endereço da sede, com o mapa desenhado na página.',
              porque: 'Um mapa desenhado não muda conforme quem abre. A página é estática.' },
          ]},
          explanation: 'O painel é montado na hora, com os dados de quem pede — duas pessoas recebem páginas diferentes.',
        },
        {
          id: 'AP063.1-L2-Q4', type: 'multiple_choice',
          prompt: 'A página do clube tem um botão que abre um menu com animação, e o arquivo dela nunca muda. Ela é:',
          data: { options: [
            { id: 'a', text: 'Estática: o arquivo é sempre o mesmo.', correct: true },
            { id: 'b', text: 'Dinâmica, porque tem animação.',
              porque: 'Animação não faz a página ser dinâmica. O que conta é se o arquivo é montado na hora.' },
            { id: 'c', text: 'Dinâmica, porque tem um botão.',
              porque: 'Botão também cabe numa página estática. Dinâmica é a página montada pelo servidor a cada visita.' },
            { id: 'd', text: 'Nenhuma das duas, porque menu não é página.',
              porque: 'O menu faz parte da página, e a página é estática: o arquivo é sempre o mesmo.' },
          ]},
          explanation: 'Estática não quer dizer parada: o que a define é o arquivo, e não o movimento na tela.',
        },
        {
          id: 'AP063.1-L2-Q5', type: 'multiple_choice',
          prompt: 'O clube quer que as famílias se inscrevam no acampamento pelo site, e que a lista de inscritos cresça sozinha. Que tipo de página isso pede?',
          data: { options: [
            { id: 'a', text: 'Dinâmica, com um banco de dados guardando as inscrições.', correct: true },
            { id: 'b', text: 'Estática, porque basta escrever a lista de inscritos uma vez só.',
              porque: 'Escrita uma vez, a lista não cresceria com cada inscrição. É preciso guardar o que cada família envia.' },
            { id: 'c', text: 'Estática, desde que tenha bastante imagem.',
              porque: 'Imagem não guarda inscrição nenhuma. Guardar o que alguém envia pede programa e banco de dados.' },
            { id: 'd', text: 'Nenhuma: inscrição só se faz em papel.',
              porque: 'Inscrição pela web é o exemplo mais comum de página dinâmica.' },
          ]},
          explanation: 'Formulário que guarda o que alguém escreveu e lista que cresce são o território da página dinâmica.',
        },
        {
          id: 'AP063.1-L2-Q6', type: 'true_false',
          prompt: 'Duas pessoas que abrem a mesma página estática, no mesmo momento, recebem o mesmo arquivo.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: a página estática é um arquivo pronto, e todo mundo recebe o mesmo.' },
          ]},
          explanation: 'É o teste que separa as duas: arquivo igual para todos é estática.',
        },
        {
          id: 'AP063.1-L2-Q7', type: 'multiple_choice',
          prompt: 'Por que uma página estática costuma abrir mais rápido que uma dinâmica?',
          data: { options: [
            { id: 'a', text: 'Porque o arquivo já está pronto.', correct: true },
            { id: 'b', text: 'Porque ela não tem texto.',
              porque: 'Página estática tem texto como qualquer outra. A diferença é não precisar ser montada.' },
            { id: 'c', text: 'Porque o navegador já a conhece de cor.',
              porque: 'O navegador pede a página ao servidor do mesmo jeito. Ela só chega mais rápido porque está pronta.' },
            { id: 'd', text: 'Porque ela usa uma internet mais rápida que as outras.',
              porque: 'A rede é a mesma para as duas. O que muda é o trabalho do servidor antes de responder.' },
          ]},
          explanation: 'Nada a buscar no banco e nada a montar: o servidor só entrega o arquivo.',
        },
        {
          id: 'AP063.1-L2-Q8', type: 'multiple_choice',
          prompt: 'A reunião do clube mudou para as 15h. O que faz a página estática com o horário mostrar a hora nova?',
          data: { options: [
            { id: 'a', text: 'Alguém editar o arquivo e salvar de novo.', correct: true },
            { id: 'b', text: 'Os visitantes apertarem F5 várias vezes.',
              porque: 'Recarregar pede o mesmo arquivo de novo. Enquanto ninguém o editar, a hora antiga continua lá.' },
            { id: 'c', text: 'Esperar o servidor perceber a mudança sozinho.',
              porque: 'Na página estática não há programa nenhum montando nada: o arquivo só muda quando alguém o muda.' },
            { id: 'd', text: 'Mandar um e-mail para o servidor.',
              porque: 'O servidor da página estática só entrega o arquivo que tem. Quem muda o conteúdo é quem edita o arquivo.' },
          ]},
          explanation: 'Na estática, o conteúdo só muda quando alguém edita o arquivo e salva.',
        },
      ],
    },
  ],
};
