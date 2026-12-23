import type { Module } from '../../types';

/*
 * AP064 módulo 4 — a página do requisito 4: HTML, CSS e JavaScript, com
 * title, body, menu, center e footer (4.1 a 4.5) e um formulário que confere o
 * e-mail e avisa com um alerta (4.6).
 *
 * O `<center>` é o caso que pediu decisão. O W3C o tirou do HTML há muitos
 * anos, e os navegadores continuam a desenhá-lo para não quebrar páginas
 * antigas. O dono da plataforma decidiu: a lição cobra o `<center>`, porque o
 * requisito pede, e mostra ao lado o jeito de hoje, que é o CSS. Quem sai
 * daqui sabe ler a página antiga e escrever a nova.
 *
 * O título, o body e o menu já foram ensinados na AP063, e aqui só se
 * relembram: a matéria nova é o center, o CSS que centraliza e o JavaScript que
 * confere.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">A mesma página, agora com as três línguas</h2>
<p class="mb-3">Na Web Designer você escreveu uma página só com HTML. Agora ela
ganha as outras duas línguas: o <strong>CSS</strong>, que diz como cada coisa
aparece, e o <strong>JavaScript</strong>, que faz a página reagir. São três
arquivos, e o HTML chama os outros dois:</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.25)">&lt;head&gt;
  &lt;meta charset="utf-8"&gt;
  &lt;title&gt;Clube Pioneiros — Contato&lt;/title&gt;
  &lt;link rel="stylesheet" href="estilo.css"&gt;
  &lt;script src="script.js" defer&gt;&lt;/script&gt;
&lt;/head&gt;</pre>
<p class="mb-3">O <code>defer</code> faz o script esperar a página terminar de
carregar antes de rodar. Sem ele, o script roda antes de o formulário existir,
procura o formulário e não acha nada.</p>

<h3 class="font-bold mt-4 mb-2">Relembrando: title, body e menu</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>o <code>&lt;title&gt;</code>, dentro do head, é o nome na aba do
navegador;</li>
<li>o <code>&lt;body&gt;</code> guarda tudo o que aparece na página;</li>
<li>o <code>&lt;menu&gt;</code> lista as opções, cada uma num
<code>&lt;li&gt;</code>, quase sempre com um link dentro. Com CSS ele deixa de
ser uma lista com bolinhas e vira uma barra.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O &lt;center&gt;, e o jeito de hoje</h3>
<p class="mb-3">O <code>&lt;center&gt;</code> centraliza o que estiver dentro
dele:</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.25)">&lt;center&gt;
  &lt;h1&gt;Clube Pioneiros&lt;/h1&gt;
  &lt;p&gt;Reuniões aos sábados, às 14h.&lt;/p&gt;
&lt;/center&gt;</pre>
<p class="mb-3">Ele é uma tag antiga. O W3C a tirou do HTML porque ela mistura
duas coisas que a web aprendeu a separar: o que o conteúdo <em>é</em> (trabalho
do HTML) e como ele <em>aparece</em> (trabalho do CSS). Os navegadores
continuam a desenhá-la para não quebrar as páginas antigas — e é por isso que
ela ainda aparece em muito site, e que o requisito a pede.</p>
<p class="mb-3">Hoje se centraliza com CSS. Para centralizar o texto de um
bloco, <code>text-align: center</code>; para centralizar o próprio bloco na
página, largura definida e margem automática dos lados:</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.25)">.chamada { text-align: center; }
.caixa   { max-width: 600px; margin: 0 auto; }</pre>
<p class="mb-3">A vantagem aparece no dia de mudar: com CSS, centralizar ou não
os títulos do site inteiro é trocar uma linha da folha de estilo, e não abrir
página por página tirando <code>&lt;center&gt;</code>.</p>

<h3 class="font-bold mt-4 mb-2">O &lt;footer&gt;</h3>
<p class="mb-3">O rodapé fecha a página com o que todo mundo procura no mesmo
lugar: o endereço da sede, o contato, o horário. Com CSS ele ganha uma cor de
fundo que o separa do resto, e uma letra menor.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o HTML chama a folha de
estilo pelo link e o script pelo script com defer. O &lt;center&gt; funciona e é
antigo; o jeito de hoje é o text-align e a margem automática do CSS.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Conferir antes de enviar</h2>
<p class="mb-3"><strong>Validar</strong> é conferir se o que a pessoa escreveu
faz sentido antes de mandar. O e-mail é o caso clássico: escrito sem arroba,
ele chega ao clube, e a resposta nunca chega a quem escreveu.</p>

<h3 class="font-bold mt-4 mb-2">O que o navegador já confere</h3>
<p class="mb-3">Um campo <code>&lt;input type="email"&gt;</code> já recusa o
envio quando falta a arroba, e o <code>required</code> recusa o campo vazio. É a
primeira camada, e é de graça. O requisito pede mais: a conferência escrita em
JavaScript, e um <strong>alerta</strong> no fim.</p>

<h3 class="font-bold mt-4 mb-2">O JavaScript que confere</h3>
<p class="mb-3">O script espera o envio do formulário, confere o e-mail e decide:
se está errado, avisa e impede o envio; se está certo, avisa que deu certo.</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.25)">const form = document.querySelector('#contato');
form.addEventListener('submit', (evento) =&gt; {
  const email = document.querySelector('#email').value.trim();
  const valido = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
  if (!valido) {
    evento.preventDefault();
    alert('Confira o e-mail: ele precisa de um @ e de um ponto depois dele.');
    return;
  }
  evento.preventDefault();
  alert('Mensagem enviada. Obrigado!');
});</pre>
<p class="mb-3">Linha por linha:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><code>addEventListener('submit', ...)</code> espera o envio — o clique no
botão e o Enter dentro do campo, os dois;</li>
<li><code>.value.trim()</code> pega o que foi digitado e tira os espaços das
pontas, que quem copia e cola sempre traz junto;</li>
<li>a expressão entre barras confere o formato: alguma coisa, uma arroba,
alguma coisa, um ponto, alguma coisa — e nenhum espaço no meio;</li>
<li><code>preventDefault()</code> segura o envio. Sem ele, o formulário vai
embora e a página recarrega, levando o aviso junto;</li>
<li><code>alert(...)</code> abre a caixinha de aviso do navegador, com o botão
OK.</li>
</ul>
<p class="mb-3">Nesta página estática não há servidor para receber a mensagem,
e por isso o caso certo também segura o envio e só avisa. Na página dinâmica do
módulo 6, o envio certo segue para o servidor.</p>

<h3 class="font-bold mt-4 mb-2">Conferir no navegador não basta</h3>
<p class="mb-3">A conferência do navegador ajuda quem errou sem querer. Quem
quer mandar coisa errada de propósito desliga o JavaScript, ou manda direto
para o servidor. Por isso o servidor sempre confere de novo, por conta
própria — é o que o módulo 6 faz.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> esperar o submit, conferir o
formato, segurar o envio com preventDefault e avisar com alert — no erro e no
acerto.</p>
</div>
`;

export const modulo4: Module = {
  code: 'AP064.4',
  title: 'Uma página com HTML, CSS e JavaScript',
  description: 'O menu, o center e o footer, e um formulário que confere o e-mail e avisa com um alerta.',
  lessons: [
    {
      code: 'AP064.4-L1',
      title: 'O menu, o center e o footer',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-4.1', 'AP064-4.2', 'AP064-4.3', 'AP064-4.4', 'AP064-4.5'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.4-L1-Q1', type: 'multiple_choice',
          prompt: 'Como a página HTML chama a folha de estilo estilo.css?',
          data: { options: [
            { id: 'a', text: 'Com <link rel="stylesheet" href="estilo.css">', correct: true },
            { id: 'b', text: 'Com <script src="estilo.css"></script> no fim do body, depois de todo o conteúdo',
              porque: 'O script chama JavaScript. A folha de estilo entra pelo link, no head.' },
            { id: 'c', text: 'Com <a href="estilo.css">',
              porque: 'O a faz um link para o visitante clicar; não aplica estilo nenhum.' },
            { id: 'd', text: 'Escrevendo o nome do arquivo no title',
              porque: 'O title é o nome da aba. A folha entra pelo link.' },
          ]},
          explanation: 'O link no head diz ao navegador onde está a folha de estilo da página.',
        },
        {
          id: 'AP064.4-L1-Q2', type: 'multiple_choice',
          prompt: 'O script está no head sem defer e não acha o formulário. Por quê?',
          data: { options: [
            { id: 'a', text: 'Ele rodou antes de o formulário existir.', correct: true },
            { id: 'b', text: 'Porque o JavaScript só funciona quando está escrito dentro do próprio formulário.',
              porque: 'O script pode morar em arquivo à parte. O problema é ele rodar antes da hora.' },
            { id: 'c', text: 'Porque faltou o center.',
              porque: 'O center só centraliza. O script rodou antes de a página carregar.' },
            { id: 'd', text: 'Porque o CSS bloqueia o JavaScript.',
              porque: 'O CSS não bloqueia o script. O defer é que faz ele esperar.' },
          ]},
          explanation: 'Com defer, o script espera a página terminar de carregar e encontra o formulário.',
        },
        {
          id: 'AP064.4-L1-Q3', type: 'multiple_choice',
          prompt: 'O que o <center> faz?',
          data: { options: [
            { id: 'a', text: 'Centraliza o que estiver dentro dele.', correct: true },
            { id: 'b', text: 'Põe o conteúdo dele no meio da tela do celular e esconde no computador.',
              porque: 'Ele centraliza em qualquer tela, sem esconder nada.' },
            { id: 'c', text: 'Cria o menu do site.',
              porque: 'O menu é o <menu>. O center só centraliza.' },
            { id: 'd', text: 'Liga a página ao centro de dados.',
              porque: '"Center" é centro no sentido de meio da página, e não de servidor.' },
          ]},
          explanation: 'Título e frase dentro do center aparecem no meio da largura da página.',
        },
        {
          id: 'AP064.4-L1-Q4', type: 'true_false',
          prompt: 'O <center> foi tirado do HTML pelo W3C, mas os navegadores continuam a desenhá-lo.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: ele saiu do padrão e continua funcionando para não quebrar as páginas antigas.' },
          ]},
          explanation: 'É por isso que ele ainda aparece em muito site, e por isso a página dele abre.',
        },
        {
          id: 'AP064.4-L1-Q5', type: 'multiple_choice',
          prompt: 'Por que o W3C tirou o <center> do HTML?',
          data: { options: [
            { id: 'a', text: 'Aparência é trabalho do CSS.', correct: true },
            { id: 'b', text: 'Porque ele deixava as páginas muito pesadas para abrir no celular dos visitantes.',
              porque: 'Ele não pesa quase nada. O motivo é separar o que o conteúdo é de como ele aparece.' },
            { id: 'c', text: 'Porque ele não funcionava.',
              porque: 'Ele funciona até hoje. Saiu porque mistura aparência com conteúdo.' },
            { id: 'd', text: 'Porque foi trocado pelo <footer>.',
              porque: 'O footer é o rodapé. Quem faz o trabalho do center hoje é o CSS.' },
          ]},
          explanation: 'O HTML diz o que cada coisa é; o CSS, como ela aparece.',
        },
        {
          id: 'AP064.4-L1-Q6', type: 'multiple_choice',
          prompt: 'Qual regra de CSS centraliza o texto de um bloco?',
          data: { options: [
            { id: 'a', text: 'text-align: center;', correct: true },
            { id: 'b', text: 'display: center; com a largura do bloco escrita depois, em pixels',
              porque: 'Não existe display: center. O texto se centraliza com text-align.' },
            { id: 'c', text: 'color: center;',
              porque: 'Color é a cor da letra; não aceita center.' },
            { id: 'd', text: 'font: center;',
              porque: 'Font é a letra. Quem alinha é o text-align.' },
          ]},
          explanation: 'Para centralizar o bloco inteiro, largura definida e margin: 0 auto.',
        },
        {
          id: 'AP064.4-L1-Q7', type: 'multiple_choice',
          prompt: 'O site tem vinte páginas e o clube decide que os títulos não vão mais ser centralizados. Com qual jeito isso dá menos trabalho?',
          data: { options: [
            { id: 'a', text: 'Com o CSS, mudando uma linha da folha.', correct: true },
            { id: 'b', text: 'Com o <center>, abrindo as vinte páginas e tirando a tag de cada título, uma por uma.',
              porque: 'É justamente o trabalho que o CSS poupa: uma regra vale para o site inteiro.' },
            { id: 'c', text: 'Os dois dão o mesmo trabalho.',
              porque: 'Com o CSS é uma linha; com o center são vinte páginas.' },
            { id: 'd', text: 'Nenhum dos dois consegue.',
              porque: 'Os dois conseguem. A diferença é quanto trabalho cada um dá.' },
          ]},
          explanation: 'Aparência numa folha só é aparência que se muda num lugar só.',
        },
        {
          id: 'AP064.4-L1-Q8', type: 'matching',
          prompt: 'Ligue cada elemento ao que ele faz na página do requisito 4.',
          data: { pairs: [
            { left: '<title>', right: 'O nome na aba do navegador' },
            { left: '<menu>', right: 'A lista de opções com links' },
            { left: '<center>', right: 'Centraliza o que está dentro' },
            { left: '<footer>', right: 'O rodapé com o endereço e o contato' },
            { left: '<body>', right: 'Guarda tudo o que aparece' },
          ]},
          explanation: 'Os cinco elementos do requisito 4, cada um com o seu papel.',
        },
      ],
    },
    {
      code: 'AP064.4-L2',
      title: 'Conferindo o e-mail e avisando com um alerta',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP064-4.6'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.4-L2-Q1', type: 'multiple_choice',
          prompt: 'O que é validar um campo do formulário?',
          data: { options: [
            { id: 'a', text: 'Conferir se o que foi escrito faz sentido.', correct: true },
            { id: 'b', text: 'Guardar o que foi escrito no banco de dados do servidor para sempre.',
              porque: 'Guardar é outro passo. Validar é conferir antes de mandar.' },
            { id: 'c', text: 'Apagar o que foi escrito.',
              porque: 'Validar não apaga: confere e avisa.' },
            { id: 'd', text: 'Pintar o campo de verde.',
              porque: 'A cor pode mostrar o resultado; validar é a conferência.' },
          ]},
          explanation: 'O e-mail sem arroba é o caso clássico: a resposta nunca chegaria a quem escreveu.',
        },
        {
          id: 'AP064.4-L2-Q2', type: 'multiple_choice',
          prompt: 'O que o preventDefault() faz no envio do formulário?',
          data: { options: [
            { id: 'a', text: 'Segura o envio.', correct: true },
            { id: 'b', text: 'Apaga tudo o que foi escrito nos campos para a pessoa começar de novo.',
              porque: 'Ele não apaga nada. Ele impede o formulário de ir embora e a página de recarregar.' },
            { id: 'c', text: 'Abre o alerta.',
              porque: 'Quem abre o alerta é o alert(). O preventDefault segura o envio.' },
            { id: 'd', text: 'Confere o e-mail.',
              porque: 'Quem confere é a expressão. O preventDefault só segura o envio.' },
          ]},
          explanation: 'Sem ele, o formulário vai embora e a página recarrega, levando o aviso junto.',
        },
        {
          id: 'AP064.4-L2-Q3', type: 'multiple_choice',
          prompt: 'Qual destes e-mails a conferência da lição aceita?',
          data: { options: [
            { id: 'a', text: 'secretaria@clube.org.br', correct: true },
            { id: 'b', text: 'secretaria.clube.org.br, sem a arroba que separa o nome do domínio',
              porque: 'Falta a arroba, e a expressão exige uma.' },
            { id: 'c', text: 'secretaria@clube',
              porque: 'Falta o ponto depois da arroba, e a expressão exige um.' },
            { id: 'd', text: 'secretaria @clube.org.br',
              porque: 'Tem um espaço no meio, e a expressão não aceita espaço.' },
          ]},
          explanation: 'Alguma coisa, arroba, alguma coisa, ponto, alguma coisa — e nenhum espaço.',
        },
        {
          id: 'AP064.4-L2-Q4', type: 'true_false',
          prompt: 'Um campo <input type="email"> já recusa o envio quando falta a arroba, mesmo sem JavaScript.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o tipo email faz o navegador conferir a arroba antes de enviar.' },
          ]},
          explanation: 'É a primeira camada, e de graça. O requisito pede também a conferência em JavaScript e o alerta.',
        },
        {
          id: 'AP064.4-L2-Q5', type: 'multiple_choice',
          prompt: 'Por que o código usa .trim() no e-mail digitado?',
          data: { options: [
            { id: 'a', text: 'Para tirar os espaços das pontas.', correct: true },
            { id: 'b', text: 'Para transformar todas as letras do e-mail em maiúsculas antes de conferir.',
              porque: 'O trim não muda letra nenhuma. Ele tira espaços do começo e do fim.' },
            { id: 'c', text: 'Para abrir o alerta.',
              porque: 'Quem abre o alerta é o alert().' },
            { id: 'd', text: 'Para apagar a arroba.',
              porque: 'A arroba continua. Só os espaços das pontas saem.' },
          ]},
          explanation: 'Quem copia e cola o e-mail quase sempre traz um espaço junto, e o espaço faria a conferência recusar um e-mail certo.',
        },
        {
          id: 'AP064.4-L2-Q6', type: 'ordering',
          prompt: 'Ordene o que o script faz quando alguém envia o formulário.',
          data: { items: [
            { id: 'a', text: 'Percebe o envio pelo evento submit', order: 1 },
            { id: 'b', text: 'Pega o e-mail digitado e tira os espaços', order: 2 },
            { id: 'c', text: 'Confere o formato do e-mail', order: 3 },
            { id: 'd', text: 'Segura o envio e mostra o alerta', order: 4 },
          ]},
          explanation: 'Esperar, ler, conferir e avisar.',
        },
        {
          id: 'AP064.4-L2-Q7', type: 'multiple_choice',
          prompt: 'Se o navegador já confere o e-mail, por que o servidor do módulo 6 confere de novo?',
          data: { options: [
            { id: 'a', text: 'Quem quer burlar desliga o JavaScript.', correct: true },
            { id: 'b', text: 'Porque o navegador sempre erra a conferência e deixa passar e-mails sem arroba.',
              porque: 'O navegador confere bem. O problema é quem pula a conferência de propósito.' },
            { id: 'c', text: 'Porque o servidor é mais bonito.',
              porque: 'A aparência não tem nada com isso. É segurança.' },
            { id: 'd', text: 'Não precisa conferir de novo.',
              porque: 'Precisa: a conferência do navegador ajuda quem errou sem querer, e não segura quem quer burlar.' },
          ]},
          explanation: 'O navegador confere para ajudar; o servidor confere para proteger.',
        },
        {
          id: 'AP064.4-L2-Q8', type: 'multiple_choice',
          prompt: 'O que a função alert() faz?',
          data: { options: [
            { id: 'a', text: 'Abre a caixinha de aviso do navegador.', correct: true },
            { id: 'b', text: 'Manda um e-mail de aviso para a secretaria do clube quando alguém escreve.',
              porque: 'Ela não manda nada: só mostra um aviso na tela de quem está na página.' },
            { id: 'c', text: 'Toca um som de alarme.',
              porque: 'Ela mostra uma caixa com o texto e o botão OK, sem som próprio.' },
            { id: 'd', text: 'Confere o formulário.',
              porque: 'A conferência é feita antes; o alert só avisa o resultado.' },
          ]},
          explanation: 'A caixa fica na frente da página até a pessoa apertar OK.',
        },
      ],
    },
    {
      code: 'AP064.4-L3',
      title: 'Escrevendo a página com validação',
      type: 'lab',
      content: '',
      requirementCodes: ['AP064-4.1', 'AP064-4.2', 'AP064-4.3', 'AP064-4.4', 'AP064-4.5', 'AP064-4.6'],
      labType: 'pagina_com_validacao',
    },
  ],
};
