import type { Module } from '../../types';

/*
 * AP064 módulo 2 — o caminho do nome até o servidor: DNS (2.3), FTP (2.10) e
 * hyperlink (2.11), e os passos para criar e registrar um domínio (3.1).
 *
 * O registro é o do Brasil, no Registro.br, que é quem cuida dos endereços
 * terminados em .br. A lição não escreve preço: o valor da anuidade muda, e o
 * que não muda é o fato de que ela se paga todo ano e que o domínio esquecido
 * fica livre para outro. E diz com todas as letras que quem registra é um
 * adulto: o registro pede CPF ou CNPJ, e um clube registra pelo da associação
 * ou de um responsável — o desbravador de dez anos não tem como, e a lição não
 * vai fingir que tem.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">O nome que a gente digita, e o número que o computador usa</h2>
<p class="mb-3">Todo computador ligado à internet tem um endereço de números,
o <strong>endereço IP</strong> — algo como 200.160.2.3. É por ele que os
dados chegam ao lugar certo. Só que ninguém decora número: a gente digita
<em>clubepioneiros.org.br</em>.</p>

<h3 class="font-bold mt-4 mb-2">DNS: a lista telefônica da internet</h3>
<p class="mb-3">O <strong>DNS</strong> (Domain Name System, sistema de nomes de
domínio) é o serviço que traduz o nome no número. Quando você digita um
endereço, o computador pergunta a um servidor de DNS "qual é o número de
clubepioneiros.org.br?", recebe a resposta e só então vai buscar a página.
Tudo isso leva uma fração de segundo.</p>
<p class="mb-3">É como a agenda do celular: você toca no nome "Diretor do
clube" e o telefone liga para o número guardado ali. Se o número mudar, basta
atualizar a agenda — o nome continua o mesmo. Com o site é igual: trocar o
site de servidor muda o número, e quem cuida dele atualiza o DNS; o endereço
que todo mundo conhece não muda.</p>

<h3 class="font-bold mt-4 mb-2">FTP: o caminho dos arquivos até o servidor</h3>
<p class="mb-3">Uma página pronta no seu computador ainda não está na internet:
ela precisa ir para o <strong>servidor</strong>, o computador que fica ligado o
tempo todo e entrega a página a quem pede. O <strong>FTP</strong> (File
Transfer Protocol, protocolo de transferência de arquivos) é um jeito antigo e
muito usado de mandar arquivos para lá: um programa mostra as pastas do seu
computador de um lado e as do servidor do outro, e você arrasta.</p>
<p class="mb-3">O FTP comum manda a senha sem proteção nenhuma, e qualquer um no
caminho pode lê-la. Hoje se usa a versão protegida, o <strong>SFTP</strong>
ou o FTPS, ou o painel de envio da própria hospedagem.</p>

<h3 class="font-bold mt-4 mb-2">Hyperlink: o que liga uma página à outra</h3>
<p class="mb-3"><strong>Hyperlink</strong>, ou só link, é o texto ou a imagem
que leva a outro endereço quando é clicado. No HTML é a tag
<code>&lt;a&gt;</code>, e o endereço vai no atributo <code>href</code>:</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.25)">&lt;a href="https://clubepioneiros.org.br/unidades.html"&gt;Nossas unidades&lt;/a&gt;</pre>
<p class="mb-3">O link carrega um endereço inteiro, com o nome de domínio
dentro. Clicado, ele passa pelo mesmo caminho de sempre: o DNS traduz o nome, e
o servidor entrega a página.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o DNS traduz o nome no
número; o FTP leva os arquivos até o servidor; o hyperlink leva quem lê de uma
página para outra.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O domínio é o nome do site</h2>
<p class="mb-3">O <strong>domínio</strong> é a parte do endereço que identifica
o site: em <em>www.clubepioneiros.org.br</em>, o domínio é
<em>clubepioneiros.org.br</em>. O fim dele diz de que tipo é: <em>.com.br</em>
para empresas, <em>.org.br</em> para organizações sem fins lucrativos — que é o
caso de uma igreja ou de uma associação —, <em>.gov.br</em> para o governo.</p>
<p class="mb-3">Ninguém compra um domínio para sempre: ele é
<strong>registrado</strong> e precisa ser <strong>renovado</strong> todo ano.
No Brasil, quem cuida dos domínios terminados em .br é o
<strong>Registro.br</strong>.</p>

<h3 class="font-bold mt-4 mb-2">Os passos para criar um domínio e fazê-lo funcionar</h3>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li><strong>Escolher o nome.</strong> Curto, fácil de falar e de escrever, sem
acento e sem hífen sobrando. Pense em alguém ouvindo o nome numa reunião e
digitando depois.</li>
<li><strong>Ver se está livre.</strong> No site do Registro.br há uma busca que
diz se o nome já tem dono.</li>
<li><strong>Registrar em nome de alguém.</strong> O registro pede CPF ou CNPJ.
Um clube registra pelo CNPJ da associação ou da igreja, ou pelo CPF de um adulto
responsável — e o .org.br pede CNPJ de organização. Por isso quem faz este
passo é a diretoria, e não o desbravador.</li>
<li><strong>Pagar a anuidade.</strong> Sem pagamento o registro não se
completa, e sem renovação, no ano seguinte o nome fica livre para outra
pessoa.</li>
<li><strong>Contratar a hospedagem.</strong> O domínio é só o nome; o site
precisa morar num servidor. A empresa de hospedagem dá os
<strong>servidores de DNS</strong> dela.</li>
<li><strong>Apontar o DNS.</strong> No painel do Registro.br se informam os
servidores de DNS da hospedagem. É esse passo que liga o nome ao servidor.</li>
<li><strong>Esperar a propagação.</strong> Os servidores de DNS do mundo levam
algumas horas para aprender o novo endereço. Até lá o site pode abrir para uns
e não para outros.</li>
<li><strong>Enviar o site.</strong> Por SFTP ou pelo painel da hospedagem, os
arquivos vão para o servidor, e o endereço passa a mostrar a página.</li>
</ol>

<h3 class="font-bold mt-4 mb-2">O que mais dá errado</h3>
<p class="mb-3">O domínio registrado no CPF de quem saiu do clube, e que ninguém
mais consegue renovar. O e-mail de aviso de renovação indo para uma caixa que
ninguém lê. E o nome esquecido de pagar, que alguém registra no dia seguinte
para vender de volta. Registrar no nome da associação e deixar a renovação
anotada na agenda da secretaria evita os três.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> escolher, conferir se está
livre, registrar em nome de um responsável, pagar, hospedar, apontar o DNS,
esperar e enviar — e renovar todo ano.</p>
</div>
`;

export const modulo2: Module = {
  code: 'AP064.2',
  title: 'Do nome ao servidor',
  description: 'DNS, FTP e hyperlink — e os passos para criar e registrar um domínio.',
  lessons: [
    {
      code: 'AP064.2-L1',
      title: 'DNS, FTP e hyperlink',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-2.3', 'AP064-2.10', 'AP064-2.11'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.2-L1-Q1', type: 'multiple_choice',
          prompt: 'O que o DNS faz?',
          data: { options: [
            { id: 'a', text: 'Traduz o nome do site no endereço IP.', correct: true },
            { id: 'b', text: 'Guarda todas as páginas da internet num único computador enorme.',
              porque: 'As páginas ficam nos servidores de cada site. O DNS só diz onde cada um está.' },
            { id: 'c', text: 'Manda os arquivos do site para o servidor.',
              porque: 'Isso é o FTP. O DNS traduz nomes em números.' },
            { id: 'd', text: 'Protege a senha de quem entra no site.',
              porque: 'Proteger a conexão é papel do HTTPS. O DNS responde qual é o número de um nome.' },
          ]},
          explanation: 'É a lista telefônica da internet: você diz o nome, ele devolve o número.',
        },
        {
          id: 'AP064.2-L1-Q2', type: 'multiple_choice',
          prompt: 'O site do clube mudou de servidor, e o endereço IP mudou junto. O que precisa acontecer para o mesmo nome continuar funcionando?',
          data: { options: [
            { id: 'a', text: 'Atualizar o DNS com o número novo.', correct: true },
            { id: 'b', text: 'Avisar todo mundo do clube para passar a digitar o número novo no navegador.',
              porque: 'O nome existe justamente para ninguém precisar decorar o número. Muda-se o DNS, e o nome continua.' },
            { id: 'c', text: 'Registrar um domínio novo.',
              porque: 'O domínio continua o mesmo. O que muda é para qual número ele aponta.' },
            { id: 'd', text: 'Trocar todos os links da página.',
              porque: 'Os links usam o nome, e o nome não mudou. Basta o DNS apontar para o servidor novo.' },
          ]},
          explanation: 'Como trocar o número de um contato na agenda: o nome continua, o número é outro.',
        },
        {
          id: 'AP064.2-L1-Q3', type: 'multiple_choice',
          prompt: 'Para que serve o FTP?',
          data: { options: [
            { id: 'a', text: 'Para mandar os arquivos até o servidor.', correct: true },
            { id: 'b', text: 'Para traduzir o nome do site no número do servidor quando alguém digita.',
              porque: 'Essa é a função do DNS. O FTP transfere arquivos.' },
            { id: 'c', text: 'Para desenhar as páginas do site.',
              porque: 'Desenha-se num programa de design. O FTP só leva arquivos de um lugar para outro.' },
            { id: 'd', text: 'Para abrir as páginas no celular.',
              porque: 'Quem abre página é o navegador. O FTP leva os arquivos até o servidor.' },
          ]},
          explanation: 'O programa de FTP mostra as pastas do seu computador e as do servidor, e você leva os arquivos de um lado para o outro.',
        },
        {
          id: 'AP064.2-L1-Q4', type: 'true_false',
          prompt: 'O FTP comum manda a senha sem proteção, e por isso hoje se prefere o SFTP.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o FTP antigo manda a senha como texto, e o SFTP protege a conexão.' },
          ]},
          explanation: 'Qualquer um no caminho poderia ler a senha do FTP comum.',
        },
        {
          id: 'AP064.2-L1-Q5', type: 'fill_blank',
          prompt: 'Complete as lacunas sobre o hyperlink no HTML.',
          data: {
            blanks: [
              { id: 'b1', answer: 'a', hint: 'A letra da tag que faz o link' },
              { id: 'b2', answer: 'href', hint: 'O atributo que guarda o endereço de destino' },
            ],
          },
          explanation: 'O link é <a href="endereço">texto</a>: a tag a com o endereço no href.',
        },
        {
          id: 'AP064.2-L1-Q6', type: 'ordering',
          prompt: 'Ordene o que acontece quando alguém clica no link de outro site.',
          data: { items: [
            { id: 'a', text: 'O navegador lê o endereço guardado no link', order: 1 },
            { id: 'b', text: 'O DNS traduz o nome no número do servidor', order: 2 },
            { id: 'c', text: 'O navegador pede a página a esse servidor', order: 3 },
            { id: 'd', text: 'O servidor entrega a página, e ela aparece', order: 4 },
          ]},
          explanation: 'O link carrega um nome; o DNS acha o número; o servidor entrega.',
        },
        {
          id: 'AP064.2-L1-Q7', type: 'multiple_choice',
          prompt: 'O que é um servidor?',
          data: { options: [
            { id: 'a', text: 'O computador que guarda o site e o entrega.', correct: true },
            { id: 'b', text: 'Quem cuida do site do clube e responde as mensagens que chegam por ele.',
              porque: 'Essa pessoa é o webmaster. O servidor é um computador.' },
            { id: 'c', text: 'O programa que abre as páginas.',
              porque: 'Esse é o navegador. O servidor fica do outro lado, entregando as páginas.' },
            { id: 'd', text: 'O cabo que liga a casa à internet.',
              porque: 'O cabo é parte da rede. O servidor é o computador que guarda e entrega o site.' },
          ]},
          explanation: 'O servidor fica ligado o tempo todo, e é dele que a página vem quando alguém pede.',
        },
        {
          id: 'AP064.2-L1-Q8', type: 'multiple_choice',
          prompt: 'O Felipe digitou o endereço do site do clube e a página abriu. Qual serviço achou o número do servidor?',
          data: { options: [
            { id: 'a', text: 'O DNS.', correct: true },
            { id: 'b', text: 'O FTP, que leva os arquivos de um computador para o outro.',
              porque: 'O FTP manda arquivos para o servidor. Quem traduz o nome no número é o DNS.' },
            { id: 'c', text: 'O próprio link.',
              porque: 'Ele digitou o endereço, sem link. E mesmo o link só guarda o nome.' },
            { id: 'd', text: 'O W3C.',
              porque: 'O W3C escreve as regras da web. Ele não responde a nenhum pedido de endereço.' },
          ]},
          explanation: 'Toda vez que um nome é digitado, o DNS é consultado antes de a página ser pedida.',
        },
      ],
    },
    {
      code: 'AP064.2-L2',
      title: 'Criando e registrando um domínio',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP064-3.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.2-L2-Q1', type: 'multiple_choice',
          prompt: 'No endereço www.clubepioneiros.org.br, qual é o domínio?',
          data: { options: [
            { id: 'a', text: 'clubepioneiros.org.br', correct: true },
            { id: 'b', text: 'www, que é a parte que todo endereço de site precisa ter no começo',
              porque: 'O www é um costume, e muito site funciona sem ele. O domínio é o nome com o fim .org.br.' },
            { id: 'c', text: '.br',
              porque: 'O .br diz o país. O domínio do clube é o nome inteiro, clubepioneiros.org.br.' },
            { id: 'd', text: 'org',
              porque: 'O org diz o tipo de organização. O domínio é o nome todo.' },
          ]},
          explanation: 'O domínio identifica o site; o fim dele diz o tipo e o país.',
        },
        {
          id: 'AP064.2-L2-Q2', type: 'ordering',
          prompt: 'Ordene os passos para o domínio do clube funcionar.',
          data: { items: [
            { id: 'a', text: 'Ver se o nome está livre', order: 1 },
            { id: 'b', text: 'Registrar e pagar a anuidade', order: 2 },
            { id: 'c', text: 'Apontar o DNS para a hospedagem', order: 3 },
            { id: 'd', text: 'Esperar a propagação', order: 4 },
          ]},
          explanation: 'Sem estar livre não se registra; sem registro não se aponta; e o mundo leva algumas horas para aprender o endereço.',
        },
        {
          id: 'AP064.2-L2-Q3', type: 'multiple_choice',
          prompt: 'Quem deve registrar o domínio do clube?',
          data: { options: [
            { id: 'a', text: 'A diretoria, pelo CNPJ da associação.', correct: true },
            { id: 'b', text: 'Qualquer desbravador que tiver feito a especialidade de Web Designer, Avançado.',
              porque: 'O registro pede CPF ou CNPJ e pagamento: é tarefa de adulto responsável.' },
            { id: 'c', text: 'Quem fez o site, no próprio nome, para sempre.',
              porque: 'Se essa pessoa sair do clube, ninguém mais renova o domínio.' },
            { id: 'd', text: 'Ninguém: o domínio é de graça.',
              porque: 'O domínio é registrado e pago todo ano.' },
          ]},
          explanation: 'No nome da associação, o domínio continua do clube mesmo quando as pessoas mudam.',
        },
        {
          id: 'AP064.2-L2-Q4', type: 'true_false',
          prompt: 'Um domínio registrado é do clube para sempre, mesmo que ninguém pague a renovação.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'Sem renovação o nome fica livre, e qualquer pessoa pode registrá-lo.' },
          ]},
          explanation: 'Domínio se registra por um período e se renova todo ano.',
        },
        {
          id: 'AP064.2-L2-Q5', type: 'multiple_choice',
          prompt: 'O domínio foi registrado e pago, mas o endereço ainda não abre o site. O que falta?',
          data: { options: [
            { id: 'a', text: 'Hospedar o site e apontar o DNS para lá.', correct: true },
            { id: 'b', text: 'Registrar de novo, porque o primeiro registro sempre dá errado na primeira tentativa.',
              porque: 'O registro deu certo. O nome só ainda não aponta para nenhum servidor.' },
            { id: 'c', text: 'Mudar o fim do domínio para .com.br.',
              porque: 'O fim não muda nada no funcionamento. Falta o servidor e o DNS apontado.' },
            { id: 'd', text: 'Pedir ao W3C para liberar.',
              porque: 'O W3C não libera domínios. Quem liga o nome ao site é o DNS.' },
          ]},
          explanation: 'O domínio é só o nome: o site precisa morar num servidor, e o DNS precisa apontar para ele.',
        },
        {
          id: 'AP064.2-L2-Q6', type: 'multiple_choice',
          prompt: 'Qual destes é um bom nome de domínio para o clube?',
          data: { options: [
            { id: 'a', text: 'clubepioneiros.org.br', correct: true },
            { id: 'b', text: 'clube-de-desbravadores-pioneiros-da-igreja-central.org.br',
              porque: 'Longo demais para falar numa reunião e digitar depois sem errar.' },
            { id: 'c', text: 'clubepioneiróssite.com.br',
              porque: 'Acento atrapalha quem digita, e o .com.br é de empresa.' },
            { id: 'd', text: 'cdp2026x.org.br',
              porque: 'Ninguém lembra de uma sigla com número e letra solta.' },
          ]},
          explanation: 'Curto, sem acento, fácil de falar e com o fim certo para uma organização.',
        },
        {
          id: 'AP064.2-L2-Q7', type: 'multiple_choice',
          prompt: 'Por que um site recém-apontado abre no celular de uns e não no de outros, nas primeiras horas?',
          data: { options: [
            { id: 'a', text: 'O novo endereço ainda está se propagando.', correct: true },
            { id: 'b', text: 'Porque o site só abre em celulares de uma marca específica, e não nas outras.',
              porque: 'Site não escolhe marca. Os servidores de DNS ainda estão aprendendo o endereço novo.' },
            { id: 'c', text: 'Porque o domínio foi mal escolhido.',
              porque: 'O nome não muda isso. É o tempo de propagação do DNS.' },
            { id: 'd', text: 'Porque o FTP está desligado.',
              porque: 'O FTP só envia arquivos. A diferença entre celulares é o DNS que cada um consulta.' },
          ]},
          explanation: 'Os servidores de DNS do mundo levam algumas horas para aprender o novo endereço.',
        },
        {
          id: 'AP064.2-L2-Q8', type: 'multiple_choice',
          prompt: 'Qual cuidado evita que o clube perca o domínio?',
          data: { options: [
            { id: 'a', text: 'Anotar a renovação na agenda da secretaria.', correct: true },
            { id: 'b', text: 'Deixar o domínio no CPF de quem fez o site, porque é quem mais entende do assunto.',
              porque: 'Quando essa pessoa sai, ninguém mais consegue renovar. Melhor no nome da associação.' },
            { id: 'c', text: 'Trocar de domínio todo ano.',
              porque: 'Trocar faz todo mundo perder o endereço que já conhecia.' },
            { id: 'd', text: 'Não contratar hospedagem.',
              porque: 'Sem hospedagem o site não existe; isso não protege o domínio.' },
          ]},
          explanation: 'O domínio esquecido de renovar fica livre, e alguém pode registrá-lo no dia seguinte.',
        },
      ],
    },
  ],
};
