import type { Module } from '../../types';

/*
 * AP063 módulo 4 — o requisito 3: uma página estática simples, escrita só no
 * bloco de notas e aberta no navegador, com <title>, <header>, <body>, <menu>,
 * <footer> e um formulário com nome, e-mail, telefone e mensagem.
 *
 * Duas lições de teoria — a estrutura e o formulário — e o laboratório, que é o
 * bloco de notas de verdade: escrever, salvar com a extensão certa, achar o
 * arquivo na pasta e abri-lo no navegador. O que se confere é o arquivo salvo,
 * e não o que está na tela do editor: o navegador só mostra o que foi salvo.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">As partes de uma página</h2>
<p class="mb-3">No módulo 2 você viu o esqueleto de toda página: o
<code>&lt;html&gt;</code> por fora, o <code>&lt;head&gt;</code> e o
<code>&lt;body&gt;</code> dentro dele. Agora entram as peças que dão nome a cada
região da página — as mesmas que um leitor de tela usa para levar quem não
enxerga direto ao menu ou ao rodapé.</p>

<h3 class="font-bold mt-4 mb-2">&lt;title&gt;: o nome na aba</h3>
<p class="mb-3">O <code>&lt;title&gt;</code> mora dentro do
<code>&lt;head&gt;</code> e não aparece na página: aparece na
<strong>aba</strong> do navegador, no nome do favorito quando alguém salva a
página, e no título azul do resultado de busca. Por isso ele precisa dizer de
que página se trata: "Clube Pioneiros — Contato" ajuda; "Página 1" não ajuda
ninguém.</p>

<h3 class="font-bold mt-4 mb-2">&lt;body&gt;: o corpo, onde vai o resto</h3>
<p class="mb-3">Tudo o que vem a seguir — cabeçalho, menu, conteúdo, rodapé —
fica dentro do <code>&lt;body&gt;</code>, na ordem em que deve aparecer.</p>

<h3 class="font-bold mt-4 mb-2">&lt;header&gt;: o cabeçalho</h3>
<p class="mb-3">O <code>&lt;header&gt;</code> é a faixa de apresentação no alto
da página: o nome do clube, o logotipo, às vezes uma frase. É o que diz a quem
chegou onde ele está.</p>

<h3 class="font-bold mt-4 mb-2">&lt;menu&gt;: a lista de opções</h3>
<p class="mb-3">O <code>&lt;menu&gt;</code> marca uma lista de itens, e cada
item vai numa tag <code>&lt;li&gt;</code>. Num site, os itens costumam ser links
para as outras páginas:</p>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;menu&gt;
  &lt;li&gt;&lt;a href="index.html"&gt;Início&lt;/a&gt;&lt;/li&gt;
  &lt;li&gt;&lt;a href="unidades.html"&gt;Unidades&lt;/a&gt;&lt;/li&gt;
  &lt;li&gt;&lt;a href="contato.html"&gt;Contato&lt;/a&gt;&lt;/li&gt;
&lt;/menu&gt;</code></pre>
<p class="mb-3">Sem CSS, o navegador desenha o menu como uma lista com
marcadores, um item embaixo do outro. Deixá-lo em linha, com cara de barra de
navegação, é trabalho do CSS. Você vai ver também a tag
<code>&lt;nav&gt;</code> em muito site: ela embrulha a navegação principal, e o
menu pode morar dentro dela.</p>

<h3 class="font-bold mt-4 mb-2">&lt;footer&gt;: o rodapé</h3>
<p class="mb-3">O <code>&lt;footer&gt;</code> é o rodapé, a faixa do fim da
página. Ali vão as informações que todo mundo procura no mesmo lugar: o
endereço da sede, o contato, o horário das reuniões, o ano.</p>

<h3 class="font-bold mt-4 mb-2">Juntando tudo</h3>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;!DOCTYPE html&gt;
&lt;html lang="pt-BR"&gt;
  &lt;head&gt;
    &lt;meta charset="utf-8"&gt;
    &lt;title&gt;Clube Pioneiros — Contato&lt;/title&gt;
  &lt;/head&gt;
  &lt;body&gt;
    &lt;header&gt;
      &lt;h1&gt;Clube Pioneiros&lt;/h1&gt;
    &lt;/header&gt;
    &lt;menu&gt;
      &lt;li&gt;&lt;a href="index.html"&gt;Início&lt;/a&gt;&lt;/li&gt;
      &lt;li&gt;&lt;a href="contato.html"&gt;Contato&lt;/a&gt;&lt;/li&gt;
    &lt;/menu&gt;
    &lt;p&gt;Fale com a diretoria pelo formulário abaixo.&lt;/p&gt;
    &lt;footer&gt;
      &lt;p&gt;Sábados, das 14h às 17h, no salão da igreja.&lt;/p&gt;
    &lt;/footer&gt;
  &lt;/body&gt;
&lt;/html&gt;</code></pre>
<p class="mb-3">A linha <code>&lt;meta charset="utf-8"&gt;</code> diz ao
navegador como ler as letras do arquivo. Sem ela, os acentos de "Sábados" podem
aparecer como símbolos estranhos.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o title vai na aba; o header
abre a página; o menu lista as opções em itens li; o footer fecha a página com
as informações de sempre; e todos os três moram dentro do body.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O formulário de contato</h2>
<p class="mb-3">Um formulário é o pedaço da página onde quem visita escreve
alguma coisa. O de contato do clube pede quatro campos: nome, e-mail, telefone e
mensagem.</p>

<h3 class="font-bold mt-4 mb-2">A caixa: &lt;form&gt;</h3>
<p class="mb-3">Todos os campos ficam dentro de uma tag
<code>&lt;form&gt;</code>, que junta o que pertence ao mesmo envio. No fim vai o
botão que envia.</p>

<h3 class="font-bold mt-4 mb-2">Cada campo com o seu rótulo</h3>
<p class="mb-3">O campo de uma linha é a tag <code>&lt;input&gt;</code>, e o
atributo <code>type</code> diz que tipo de dado ele espera. Cada campo leva um
<code>&lt;label&gt;</code>, o rótulo que diz o que escrever ali; o
<code>for</code> do rótulo repete o <code>id</code> do campo, e assim clicar no
rótulo põe o cursor no campo certo — e o leitor de tela lê o rótulo quando o
campo recebe o foco.</p>
<pre class="p-3 rounded-lg mb-3 overflow-x-auto text-sm" style="background: rgba(0,0,0,.35)"><code>&lt;form&gt;
  &lt;label for="nome"&gt;Nome&lt;/label&gt;
  &lt;input type="text" id="nome" name="nome"&gt;

  &lt;label for="email"&gt;E-mail&lt;/label&gt;
  &lt;input type="email" id="email" name="email"&gt;

  &lt;label for="telefone"&gt;Telefone&lt;/label&gt;
  &lt;input type="tel" id="telefone" name="telefone"&gt;

  &lt;label for="mensagem"&gt;Mensagem&lt;/label&gt;
  &lt;textarea id="mensagem" name="mensagem"&gt;&lt;/textarea&gt;

  &lt;button type="submit"&gt;Enviar&lt;/button&gt;
&lt;/form&gt;</code></pre>

<h3 class="font-bold mt-4 mb-2">Por que um tipo para cada campo</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><code>type="text"</code> aceita qualquer texto: serve para o nome.</li>
<li><code>type="email"</code> faz o navegador recusar o envio quando falta a
arroba, e no celular abre o teclado com o @ à mão.</li>
<li><code>type="tel"</code> abre, no celular, o teclado de números de
telefone.</li>
<li>A mensagem pode ter várias linhas, e por isso não é um
<code>&lt;input&gt;</code>: é um <code>&lt;textarea&gt;</code>, que tem tag de
fechamento.</li>
</ul>
<p class="mb-3">O atributo <code>name</code> é o nome com que cada resposta
viaja quando o formulário é enviado. Sem ele, o campo aparece na tela, a pessoa
escreve, e aquilo não vai a lugar nenhum.</p>

<h3 class="font-bold mt-4 mb-2">E para onde vai o que se escreve?</h3>
<p class="mb-3">Numa página estática, para lugar nenhum: o formulário aparece,
os campos funcionam, o botão envia — mas não há nada do outro lado guardando a
mensagem. Para guardar é preciso um programa no servidor, que é a página
dinâmica. Neste requisito, o que se pede é o formulário escrito; quem o faz
receber as mensagens de verdade é a Web Designer, Avançado.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o form junta os campos; cada
campo tem um label; o type certo ajuda quem preenche; a mensagem é um
textarea; e sem name a resposta não viaja.</p>
</div>
`;

export const modulo4: Module = {
  code: 'AP063.4',
  title: 'Uma página escrita à mão',
  description: 'A estrutura de uma página e um formulário de contato, escritos no bloco de notas e abertos no navegador.',
  lessons: [
    {
      code: 'AP063.4-L1',
      title: 'As partes de uma página: title, header, body, menu e footer',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP063-3.1', 'AP063-3.2', 'AP063-3.3', 'AP063-3.4', 'AP063-3.5'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.4-L1-Q1', type: 'multiple_choice',
          prompt: 'Onde aparece o texto escrito no <title>?',
          data: { options: [
            { id: 'a', text: 'Na aba do navegador.', correct: true },
            { id: 'b', text: 'Em letras grandes no alto da página.',
              porque: 'O título grande no alto é um h1, dentro do header. O title vai na aba.' },
            { id: 'c', text: 'No rodapé, ao lado do endereço.',
              porque: 'O rodapé é o footer. O title fica no head e aparece na aba.' },
            { id: 'd', text: 'Em lugar nenhum: ele é só um comentário.',
              porque: 'Ele aparece na aba, no nome do favorito e no resultado de busca.' },
          ]},
          explanation: 'O title mora no head e dá nome à aba, ao favorito e ao resultado de busca.',
        },
        {
          id: 'AP063.4-L1-Q2', type: 'matching',
          prompt: 'Ligue cada tag à região da página que ela marca.',
          data: { pairs: [
            { left: '<header>', right: 'A faixa de apresentação no alto, com o nome do clube' },
            { left: '<menu>', right: 'A lista de opções, cada uma num li' },
            { left: '<footer>', right: 'A faixa do fim, com endereço e contato' },
            { left: '<body>', right: 'Tudo o que aparece na janela' },
          ]},
          explanation: 'Cabeçalho, lista de opções, rodapé, e o corpo que guarda os três.',
        },
        {
          id: 'AP063.4-L1-Q3', type: 'multiple_choice',
          prompt: 'Dentro de um <menu>, cada item vai em que tag?',
          data: { options: [
            { id: 'a', text: '<li>', correct: true },
            { id: 'b', text: '<p>',
              porque: 'O p marca parágrafo. Os itens de uma lista, como o menu, vão em li.' },
            { id: 'c', text: '<title>',
              porque: 'O title fica no head e dá nome à aba. Item de menu é li.' },
            { id: 'd', text: '<footer>',
              porque: 'O footer é o rodapé inteiro. Cada item do menu vai num li.' },
          ]},
          explanation: 'O menu é uma lista, e todo item de lista é um li.',
        },
        {
          id: 'AP063.4-L1-Q4', type: 'multiple_choice',
          prompt: 'O que costuma ir dentro do <footer> do site do clube?',
          data: { options: [
            { id: 'a', text: 'O endereço, o contato e o horário das reuniões.', correct: true },
            { id: 'b', text: 'O título que aparece na aba do navegador.',
              porque: 'O título da aba é o title, no head. O footer é o rodapé da página.' },
            { id: 'c', text: 'O logotipo grande que apresenta o clube a quem chega.',
              porque: 'A apresentação do alto é o header. O footer fecha a página.' },
            { id: 'd', text: 'A configuração de como o navegador lê os acentos.',
              porque: 'Isso é o meta charset, no head. O footer tem as informações do fim da página.' },
          ]},
          explanation: 'O rodapé guarda o que todo mundo procura no fim: endereço, contato, horário.',
        },
        {
          id: 'AP063.4-L1-Q5', type: 'multiple_choice',
          prompt: 'O Pedro abriu a página dele e viu "SÃ¡bados" no lugar de "Sábados". O que faltou?',
          data: { options: [
            { id: 'a', text: 'A linha <meta charset="utf-8"> no head.', correct: true },
            { id: 'b', text: 'Fechar a tag <footer>.',
              porque: 'Tag aberta muda onde as coisas aparecem, mas não troca letra por símbolo. Isso é o charset.' },
            { id: 'c', text: 'Um <title> mais comprido.',
              porque: 'O title só dá nome à aba. Quem diz como ler os acentos é o meta charset.' },
            { id: 'd', text: 'Escrever a página toda em letras maiúsculas.',
              porque: 'Maiúscula também tem acento. O navegador precisa saber a codificação do arquivo.' },
          ]},
          explanation: 'O meta charset diz ao navegador como ler as letras do arquivo; sem ele, o acento vira símbolo.',
        },
        {
          id: 'AP063.4-L1-Q6', type: 'true_false',
          prompt: 'Sem nenhum CSS, o navegador desenha o <menu> como uma lista com marcadores, um item embaixo do outro.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o menu é uma lista, e deixá-lo em linha, como barra de navegação, é trabalho do CSS.' },
          ]},
          explanation: 'A cara de barra de navegação vem do CSS; o HTML só diz que é uma lista de opções.',
        },
        {
          id: 'AP063.4-L1-Q7', type: 'multiple_choice',
          prompt: 'Qual destes é o melhor <title> para a página de contato do clube?',
          data: { options: [
            { id: 'a', text: 'Clube Pioneiros — Contato', correct: true },
            { id: 'b', text: 'Bem-vindo à minha página na internet',
              porque: 'Serve a qualquer página de qualquer site: não diz de quem é, nem que é a de contato.' },
            { id: 'c', text: 'Sem título',
              porque: 'É o que aparece quando ninguém escreveu o title. Ele precisa dizer que página é.' },
            { id: 'd', text: 'index',
              porque: 'O nome do arquivo não ajuda quem lê a aba. O title diz o site e a página.' },
          ]},
          explanation: 'O title aparece na aba, no favorito e na busca: precisa dizer de que página se trata.',
        },
        {
          id: 'AP063.4-L1-Q8', type: 'ordering',
          prompt: 'Ordene as regiões dentro do <body>, de cima para baixo, como na página de exemplo.',
          data: { items: [
            { id: 'a', text: '<header> com o nome do clube', order: 1 },
            { id: 'b', text: '<menu> com os links', order: 2 },
            { id: 'c', text: 'O conteúdo da página', order: 3 },
            { id: 'd', text: '<footer> com o endereço', order: 4 },
          ]},
          explanation: 'O navegador mostra na ordem em que está escrito: cabeçalho, menu, conteúdo e rodapé.',
        },
      ],
    },
    {
      code: 'AP063.4-L2',
      title: 'O formulário de contato',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP063-3.6.1', 'AP063-3.6.2', 'AP063-3.6.3', 'AP063-3.6.4'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.4-L2-Q1', type: 'multiple_choice',
          prompt: 'Qual campo serve para a mensagem, que pode ter várias linhas?',
          data: { options: [
            { id: 'a', text: '<textarea>', correct: true },
            { id: 'b', text: '<input type="text">',
              porque: 'O input é um campo de uma linha só. Para várias linhas, o campo é o textarea.' },
            { id: 'c', text: '<label>',
              porque: 'O label é o rótulo que diz o que escrever. O campo de várias linhas é o textarea.' },
            { id: 'd', text: '<form>',
              porque: 'O form é a caixa que junta os campos. O campo de várias linhas é o textarea.' },
          ]},
          explanation: 'Mensagem tem várias linhas, e por isso é um textarea, que tem tag de fechamento.',
        },
        {
          id: 'AP063.4-L2-Q2', type: 'multiple_choice',
          prompt: 'O que o type="email" faz que o type="text" não faz?',
          data: { options: [
            { id: 'a', text: 'O navegador recusa o envio quando falta a arroba.', correct: true },
            { id: 'b', text: 'Manda um e-mail de confirmação para quem preencheu.',
              porque: 'Nenhum campo manda e-mail sozinho. O tipo email faz o navegador conferir o formato.' },
            { id: 'c', text: 'Deixa o campo com a letra maior.',
              porque: 'Tamanho de letra é CSS. O tipo email muda a conferência e o teclado do celular.' },
            { id: 'd', text: 'Guarda o e-mail num banco de dados.',
              porque: 'Guardar pede um programa no servidor. O tipo só confere o formato antes do envio.' },
          ]},
          explanation: 'O tipo email confere a arroba e, no celular, abre o teclado com o @ à mão.',
        },
        {
          id: 'AP063.4-L2-Q3', type: 'multiple_choice',
          prompt: 'Para que serve o for em <label for="telefone">?',
          data: { options: [
            { id: 'a', text: 'Ligar o rótulo ao campo de id telefone.', correct: true },
            { id: 'b', text: 'Repetir o campo várias vezes.',
              porque: 'O for não tem nada de laço aqui: ele aponta o id do campo a que o rótulo pertence.' },
            { id: 'c', text: 'Dizer que o campo é obrigatório de preencher.',
              porque: 'Obrigatório é o atributo required. O for liga o rótulo ao campo.' },
            { id: 'd', text: 'Escolher a cor do rótulo.',
              porque: 'Cor é CSS. O for liga o rótulo ao campo, para o clique e para o leitor de tela.' },
          ]},
          explanation: 'O for repete o id do campo; o leitor de tela lê o rótulo quando o campo recebe o foco.',
        },
        {
          id: 'AP063.4-L2-Q4', type: 'multiple_choice',
          prompt: 'A Júlia esqueceu o name no campo do telefone. O que acontece quando o formulário é enviado?',
          data: { options: [
            { id: 'a', text: 'O campo aparece, mas a resposta não vai no envio.', correct: true },
            { id: 'b', text: 'O campo some da página.',
              porque: 'O campo continua na tela. Sem name, só o que ele recebeu não vai junto no envio.' },
            { id: 'c', text: 'O navegador mostra um erro e não abre a página.',
              porque: 'O navegador abre a página normalmente. A falta do name só aparece no que foi enviado.' },
            { id: 'd', text: 'O telefone é enviado com o nome "telefone" mesmo assim.',
              porque: 'O nome da resposta é justamente o name. Sem ele, não há com que nome enviar.' },
          ]},
          explanation: 'O name é o nome com que a resposta viaja; sem ele, a pessoa escreve e aquilo não vai a lugar nenhum.',
        },
        {
          id: 'AP063.4-L2-Q5', type: 'matching',
          prompt: 'Ligue cada campo do formulário ao tipo certo.',
          data: { pairs: [
            { left: 'Nome', right: '<input type="text">' },
            { left: 'E-mail', right: '<input type="email">' },
            { left: 'Telefone', right: '<input type="tel">' },
            { left: 'Mensagem', right: '<textarea>' },
          ]},
          explanation: 'Texto para o nome, email para o e-mail, tel para o telefone e textarea para a mensagem.',
        },
        {
          id: 'AP063.4-L2-Q6', type: 'multiple_choice',
          prompt: 'Numa página estática, para onde vai a mensagem quando alguém aperta Enviar?',
          data: { options: [
            { id: 'a', text: 'Para lugar nenhum: não há quem a guarde.', correct: true },
            { id: 'b', text: 'Para o e-mail do diretor, automaticamente.',
              porque: 'Nada é enviado por e-mail sozinho. Guardar ou encaminhar a mensagem pede um programa no servidor.' },
            { id: 'c', text: 'Para um arquivo novo no computador de quem visitou.',
              porque: 'O formulário não cria arquivo no computador de ninguém. Sem servidor, a mensagem não fica guardada.' },
            { id: 'd', text: 'Para o banco de dados do navegador.',
              porque: 'O navegador não guarda o formulário enviado. Isso é trabalho de uma página dinâmica.' },
          ]},
          explanation: 'Receber a mensagem de verdade é trabalho da página dinâmica, assunto da Web Designer, Avançado.',
        },
        {
          id: 'AP063.4-L2-Q7', type: 'true_false',
          prompt: 'No celular, o campo de type="tel" abre o teclado de números de telefone.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o tipo tel diz ao celular que o campo espera um telefone, e ele abre o teclado numérico.' },
          ]},
          explanation: 'O tipo certo ajuda quem preenche: o teclado já vem do jeito do campo.',
        },
        {
          id: 'AP063.4-L2-Q8', type: 'multiple_choice',
          prompt: 'Onde fica o botão que envia o formulário?',
          data: { options: [
            { id: 'a', text: 'Dentro do <form>, depois dos campos.', correct: true },
            { id: 'b', text: 'Dentro do <head>.',
              porque: 'O head não aparece na página. O botão precisa ficar dentro do form, com os campos.' },
            { id: 'c', text: 'Dentro do <title>.',
              porque: 'O title só dá nome à aba. O botão de enviar fica dentro do form.' },
            { id: 'd', text: 'Em outra página do site, ligada por um link.',
              porque: 'O botão precisa estar no mesmo form dos campos, senão ele não sabe o que enviar.' },
          ]},
          explanation: 'O form junta os campos e o botão: o que está dentro dele vai no mesmo envio.',
        },
      ],
    },
    {
      code: 'AP063.4-L3',
      title: 'Escrevendo a página no bloco de notas',
      type: 'lab',
      content: '',
      requirementCodes: ['AP063-3.1', 'AP063-3.2', 'AP063-3.3', 'AP063-3.4', 'AP063-3.5', 'AP063-3.6.1', 'AP063-3.6.2', 'AP063-3.6.3', 'AP063-3.6.4'],
      labType: 'pagina_no_bloco_de_notas',
    },
  ],
};
