import type { Module } from '../../types';

/*
 * AP064 módulo 6 — a página dinâmica do clube, com cadastro de usuário e
 * formulário de contato (6.1).
 *
 * O documento diz "PHP ou uma linguagem de sua preferência". O dono da
 * plataforma escolheu Node com Express, o mesmo servidor simulado da vereda
 * CC-BE001, com o banco do node:sqlite. A teoria explica o caminho de um
 * formulário que grava — o navegador manda, o servidor confere e guarda, e
 * devolve uma página — de um jeito que serve a qualquer linguagem, e cita o
 * PHP porque é o que o documento cita e o que o desbravador vai encontrar em
 * muito site.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Uma página que lembra o que você mandou</h2>
<p class="mb-3">A página estática do módulo 4 conferia o e-mail e mostrava um
alerta — e esquecia tudo. A página <strong>dinâmica</strong> guarda: o membro
que se cadastrou continua cadastrado amanhã, e a mensagem do formulário de
contato chega à secretaria. Para isso ela precisa de duas coisas que a
estática não tem: um <strong>programa no servidor</strong> e um
<strong>banco de dados</strong>.</p>

<h3 class="font-bold mt-4 mb-2">O caminho de um formulário que grava</h3>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li>O formulário diz para onde e como mandar:
<code>&lt;form action="/contato" method="post"&gt;</code>. O
<code>post</code> manda os campos dentro do pedido, e não escritos no
endereço.</li>
<li>O navegador manda um <strong>pedido</strong> ao servidor com o nome e o
valor de cada campo — é por isso que cada campo precisa de
<code>name</code>.</li>
<li>O programa do servidor <strong>recebe</strong>, <strong>confere</strong> de
novo (o e-mail tem arroba? a mensagem não está vazia?) e
<strong>grava</strong> no banco.</li>
<li>O servidor devolve uma <strong>resposta</strong>: a página "Mensagem
recebida", ou a página do formulário com o erro explicado.</li>
</ol>

<h3 class="font-bold mt-4 mb-2">Com que linguagem</h3>
<p class="mb-3">O programa do servidor pode ser escrito em várias linguagens.
O <strong>PHP</strong> é antigo e está em muito site, inclusive em CMS como o
WordPress. Aqui você vai usar <strong>JavaScript no servidor</strong>, com o
<strong>Node</strong> e a biblioteca <strong>Express</strong>: a mesma
linguagem da página, agora rodando do outro lado. Cada caminho do site vira uma
rota:</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.25)">app.post('/contato', (req, res) =&gt; {
  const { nome, email, mensagem } = req.body;
  if (!email.includes('@')) return res.status(400).send('Confira o e-mail.');
  banco.prepare('INSERT INTO contatos (nome, email, mensagem) VALUES (?, ?, ?)')
       .run(nome, email, mensagem);
  res.send('Mensagem recebida. Obrigado!');
});</pre>

<h3 class="font-bold mt-4 mb-2">Três cuidados que não são opcionais</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Os pontos de interrogação.</strong> O que a pessoa escreveu vai
separado do comando de SQL, nos <code>?</code>, e nunca colado dentro dele.
Colado, quem escreve um pedaço de SQL no campo do nome manda o banco fazer o
que quiser — a <strong>injeção de SQL</strong>, um dos ataques mais antigos e
mais comuns.</li>
<li><strong>A senha nunca é guardada como foi digitada.</strong> O cadastro
guarda uma versão embaralhada dela (o <em>hash</em>), que não se desfaz. Se o
banco vazar, quem pegou não lê a senha de ninguém.</li>
<li><strong>Só o que precisa.</strong> O cadastro de um clube de crianças pede
o que serve ao clube, e nada além. Dado pessoal de menor de idade se guarda com
autorização dos responsáveis, e é a lei brasileira de proteção de dados, a
LGPD, que diz isso.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Quem vê o que foi guardado</h3>
<p class="mb-3">As mensagens do formulário de contato são para a secretaria, e
não para quem visita o site. A página que lista os cadastrados e as mensagens
fica atrás de uma senha da diretoria; a página pública mostra só o que é
público.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o formulário manda; o
servidor confere de novo, grava com os pontos de interrogação e devolve uma
página. A senha vai embaralhada, e só se guarda o que o clube precisa.</p>
</div>
`;

export const modulo6: Module = {
  code: 'AP064.6',
  title: 'A página que muda: cadastro e contato',
  description: 'O site dinâmico do clube, com cadastro de usuário e formulário de contato guardados no servidor.',
  lessons: [
    {
      code: 'AP064.6-L1',
      title: 'Servidor, banco e o formulário que grava',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-6.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.6-L1-Q1', type: 'multiple_choice',
          prompt: 'O que a página dinâmica de contato precisa ter que a estática não tem?',
          data: { options: [
            { id: 'a', text: 'Um programa no servidor e um banco.', correct: true },
            { id: 'b', text: 'Mais imagens e uma animação no alto, para parecer que a página está viva.',
              porque: 'Imagem e animação não guardam nada. Guardar pede programa no servidor e banco de dados.' },
            { id: 'c', text: 'Um center.',
              porque: 'O center só centraliza. Quem guarda é o servidor com o banco.' },
            { id: 'd', text: 'Um domínio mais curto.',
              porque: 'O nome não muda o que a página faz. O que muda é ter quem receba e guarde.' },
          ]},
          explanation: 'A estática esquece; a dinâmica recebe, guarda e devolve.',
        },
        {
          id: 'AP064.6-L1-Q2', type: 'ordering',
          prompt: 'Ordene o caminho de uma mensagem do formulário de contato.',
          data: { items: [
            { id: 'a', text: 'O navegador manda os campos ao servidor', order: 1 },
            { id: 'b', text: 'O servidor confere o que chegou', order: 2 },
            { id: 'c', text: 'O servidor grava a mensagem no banco', order: 3 },
            { id: 'd', text: 'O servidor devolve a página de recebido', order: 4 },
          ]},
          explanation: 'Mandar, conferir, gravar e responder.',
        },
        {
          id: 'AP064.6-L1-Q3', type: 'multiple_choice',
          prompt: 'Por que cada campo do formulário precisa do atributo name?',
          data: { options: [
            { id: 'a', text: 'É o nome com que o valor chega ao servidor.', correct: true },
            { id: 'b', text: 'Porque o navegador escreve o name em cima do campo como rótulo para quem preenche.',
              porque: 'O rótulo é o label. O name é a etiqueta com que o valor viaja até o servidor.' },
            { id: 'c', text: 'Porque sem ele o campo não aparece.',
              porque: 'O campo aparece sem name. O que não acontece é o valor chegar ao servidor.' },
            { id: 'd', text: 'Porque o name escolhe a cor do campo.',
              porque: 'Cor é CSS. O name identifica o valor no envio.' },
          ]},
          explanation: 'Sem name, o campo aparece, a pessoa preenche, e nada chega do outro lado.',
        },
        {
          id: 'AP064.6-L1-Q4', type: 'multiple_choice',
          prompt: 'O que o method="post" faz no formulário?',
          data: { options: [
            { id: 'a', text: 'Manda os campos dentro do pedido.', correct: true },
            { id: 'b', text: 'Manda o formulário pelo correio para a secretaria do clube, como uma carta.',
              porque: 'O "post" do nome é de enviar, e não de correio. Os campos vão dentro do pedido ao servidor.' },
            { id: 'c', text: 'Escreve os campos no endereço.',
              porque: 'É o get que escreve no endereço. O post leva os campos dentro do pedido.' },
            { id: 'd', text: 'Confere o e-mail.',
              porque: 'Conferir é outro trabalho, do script e do servidor.' },
          ]},
          explanation: 'Com o get, a mensagem apareceria escrita na barra de endereço e no histórico.',
        },
        {
          id: 'AP064.6-L1-Q5', type: 'multiple_choice',
          prompt: 'Por que o que a pessoa escreveu vai nos pontos de interrogação, e não colado no comando de SQL?',
          data: { options: [
            { id: 'a', text: 'Para evitar a injeção de SQL.', correct: true },
            { id: 'b', text: 'Porque o banco de dados não aceita letras maiúsculas dentro dos comandos de SQL.',
              porque: 'O banco aceita maiúsculas. Os pontos de interrogação separam o dado do comando.' },
            { id: 'c', text: 'Para o comando ficar mais curto.',
              porque: 'O tamanho não importa. O motivo é segurança.' },
            { id: 'd', text: 'Para a página carregar mais rápido.',
              porque: 'Não é velocidade: é não deixar ninguém mandar comandos ao banco pelo formulário.' },
          ]},
          explanation: 'Colado, quem escreve SQL no campo do nome manda o banco fazer o que quiser.',
        },
        {
          id: 'AP064.6-L1-Q6', type: 'true_false',
          prompt: 'O cadastro de usuário deve guardar a senha exatamente como a pessoa digitou, para poder mostrar quando ela esquecer.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'A senha se guarda embaralhada, num hash que não se desfaz. Quem esquece cria uma nova.' },
          ]},
          explanation: 'Se o banco vazar, ninguém lê a senha de ninguém.',
        },
        {
          id: 'AP064.6-L1-Q7', type: 'multiple_choice',
          prompt: 'O que o cadastro de membros do clube deve pedir?',
          data: { options: [
            { id: 'a', text: 'Só o que serve ao clube.', correct: true },
            { id: 'b', text: 'Tudo o que der para pedir, porque um dia pode ser útil para alguma coisa do clube.',
              porque: 'Dado guardado sem uso é risco sem ganho. A LGPD pede só o necessário.' },
            { id: 'c', text: 'Nada: cadastro não guarda dados.',
              porque: 'Cadastro guarda dados, e por isso pede cuidado.' },
            { id: 'd', text: 'O número do cartão dos pais.',
              porque: 'Isso o clube não precisa para cadastrar um membro, e é dado que ninguém deve pedir assim.' },
          ]},
          explanation: 'Dado de menor de idade se guarda com autorização dos responsáveis, e só o que for preciso.',
        },
        {
          id: 'AP064.6-L1-Q8', type: 'multiple_choice',
          prompt: 'Quem deve ver a lista de mensagens que chegaram pelo formulário de contato?',
          data: { options: [
            { id: 'a', text: 'A secretaria, com senha.', correct: true },
            { id: 'b', text: 'Qualquer visitante do site, para todo mundo saber o que os outros perguntaram.',
              porque: 'As mensagens têm e-mail e telefone de quem escreveu. Ficam atrás da senha da diretoria.' },
            { id: 'c', text: 'Ninguém: elas só existem no banco.',
              porque: 'Se ninguém as lê, o formulário não serve. A secretaria lê, com senha.' },
            { id: 'd', text: 'Só quem fez o site.',
              porque: 'A mensagem é para o clube, e não para quem programou.' },
          ]},
          explanation: 'A página pública mostra o que é público; o que as pessoas mandaram fica com quem precisa ler.',
        },
      ],
    },
    {
      code: 'AP064.6-L2',
      title: 'Construindo o site do clube com cadastro e contato',
      type: 'lab',
      content: '',
      requirementCodes: ['AP064-6.1'],
      labType: 'site_dinamico',
    },
  ],
};
