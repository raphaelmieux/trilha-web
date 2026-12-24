import type { Module } from '../../types';

/*
 * AP049 módulo 1 — o software e o caminho do código à máquina.
 *
 * Requisitos 1, 2, 4.1, 4.4, 4.5 e 4.6. Eles vêm juntos porque se explicam um
 * pelo outro: o software existe para controlar informação, e a informação mora
 * numa base de dados; programar é escrever esse software numa linguagem; e a
 * linguagem só vira o que a máquina executa pela compilação, que termina em
 * código binário.
 *
 * A AP052 ensina as mesmas palavras com mais demora — compilador,
 * interpretador, níveis —, e esta trilha não a exige. Por isso a teoria daqui
 * se basta, e vai até onde o requisito pede: definir.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">O que é software</h2>
<p class="mb-3">O computador tem duas partes que não se separam. O
<strong>hardware</strong> é o que se pega com a mão: o teclado, a tela, o
processador. O <strong>software</strong> é o que diz ao hardware o que fazer:
os programas, os aplicativos, o sistema operacional. Um celular sem software
liga a tela e não faz mais nada.</p>
<p class="mb-3">Software não é só o aplicativo que se abre. O sistema
operacional, que cuida da memória e dos arquivos, também é software, e é ele
que deixa os outros programas funcionarem.</p>

<h3 class="font-bold mt-4 mb-2">O que o software faz com a informação</h3>
<p class="mb-3">Quase todo software existe para <strong>controlar e manipular
informação</strong>. Pense na secretaria do clube, que guarda o cadastro dos
desbravadores. Um programa de cadastro faz cinco coisas com essa
informação:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>recebe</strong>: alguém digita o nome, a data de nascimento e a
unidade de quem entrou;</li>
<li><strong>guarda</strong>: o dado fica gravado e continua lá amanhã;</li>
<li><strong>processa</strong>: calcula a idade, soma quantos há em cada
unidade, confere se faltou algum campo;</li>
<li><strong>mostra</strong>: lista os aniversariantes do mês, imprime a ficha;</li>
<li><strong>protege</strong>: só a secretaria muda o cadastro, e a cópia de
segurança evita perder tudo.</li>
</ul>
<p class="mb-3">Com o dado guardado, o programa faz quatro operações com ele, e
elas aparecem em quase todo sistema: <strong>criar</strong> um registro novo,
<strong>consultar</strong> o que existe, <strong>alterar</strong> o que mudou e
<strong>excluir</strong> o que não vale mais.</p>

<h3 class="font-bold mt-4 mb-2">Base de dados</h3>
<p class="mb-3"><strong>Base de dados</strong> (ou banco de dados) é um conjunto
de dados guardados de forma organizada, para que um programa consiga
encontrar, mudar e cruzar esses dados depressa. A organização mais comum é em
tabelas:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>cada <strong>tabela</strong> guarda um tipo de coisa — desbravadores,
unidades, mensalidades;</li>
<li>cada <strong>registro</strong> (uma linha) é um item — a ficha da Ana;</li>
<li>cada <strong>campo</strong> (uma coluna) é uma informação do item — o nome,
a data de nascimento.</li>
</ul>
<p class="mb-3">Um caderno com nomes anotados também guarda dados, mas não é
uma base de dados no sentido do requisito: não há como pedir a ele "quem faz
aniversário em março?" e receber a resposta. O que torna a base útil é a
organização que deixa o programa perguntar.</p>
<p class="mb-3">Quem guarda e busca os dados é um programa próprio, o
<strong>sistema gerenciador de banco de dados</strong> (SGBD). O cadastro do
clube pede ao SGBD; não mexe no arquivo direto.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong>
software diz ao hardware o que fazer, e quase sempre o que ele faz é receber,
guardar, processar, mostrar e proteger informação. A base de dados é onde essa
informação fica organizada.</p></div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O que é programar</h2>
<p class="mb-3"><strong>Programação</strong> é escrever as instruções que o
computador vai seguir para resolver um problema. A palavra cobre mais do que
digitar código: programar é entender o problema, decidir os passos, escrevê-los
numa linguagem que o computador aceite e testar até funcionar.</p>
<p class="mb-3">O computador não adivinha. Ele faz exatamente o que está
escrito, na ordem em que está escrito. Se o programa manda somar antes de ler o
número, ele soma o que houver — e o erro é de quem escreveu.</p>

<h3 class="font-bold mt-4 mb-2">Linguagem de programação</h3>
<p class="mb-3"><strong>Linguagem de programação</strong> é um conjunto de
palavras e regras para escrever essas instruções. Ela tem duas partes:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>a <strong>sintaxe</strong>, que é a forma: onde vão os parênteses, como se
fecha um bloco, que palavra abre uma repetição;</li>
<li>a <strong>semântica</strong>, que é o sentido: o que acontece quando aquela
instrução roda.</li>
</ul>
<p class="mb-3">Diferente do português, a linguagem de programação não aceita
"mais ou menos". Uma vírgula fora do lugar e o programa nem começa.</p>

<h3 class="font-bold mt-4 mb-2">Alto nível e baixo nível</h3>
<p class="mb-3">"Nível" diz a distância entre a linguagem e a máquina.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Baixo nível</strong> é perto da máquina. O código de máquina é feito
de números que o processador entende direto, e o Assembly troca esses números
por palavras curtas, como MOV e ADD. Cada instrução faz uma coisa pequena, e o
código só funciona naquele tipo de processador.</li>
<li><strong>Alto nível</strong> é perto de quem escreve. Python, Java e
JavaScript usam palavras parecidas com inglês e contas como as da escola. Uma
linha faz muito trabalho, e o mesmo programa roda em máquinas diferentes.</li>
</ul>
<p class="mb-3">Somar dois números e mostrar o resultado é uma linha em Python:
<code>print(2 + 3)</code>. Em Assembly são várias, uma para pôr cada número num
lugar do processador, outra para somar, outras para escrever na tela.</p>
<p class="mb-3">Alto nível não é "melhor". É mais fácil de escrever e de ler; o
baixo nível dá controle sobre cada detalhe da máquina, e é usado onde isso
importa: no sistema operacional, nos aparelhos com pouca memória.</p>
`;

const conteudo_L3 = `
<h2 class="text-xl font-bold mb-3">Código binário</h2>
<p class="mb-3">Por dentro, o computador só distingue dois estados: passa
corrente ou não passa. Por isso tudo o que ele guarda e processa é escrito com
dois símbolos, <strong>0</strong> e <strong>1</strong>. Isso é o
<strong>código binário</strong>, e cada 0 ou 1 é um <strong>bit</strong>.</p>
<p class="mb-3">Oito bits formam um <strong>byte</strong>, e com eles se escreve
qualquer coisa: o número 5 é <code>00000101</code>; a letra A, no código ASCII,
é <code>01000001</code>. Uma foto, uma música e um programa também são, no fim,
uma fila enorme de zeros e uns.</p>
<p class="mb-3">O binário conta em base 2. Na base 10, de todo dia, cada casa
vale dez vezes a da direita; na base 2, vale o dobro. Por isso
<code>101</code> em binário é 4 + 0 + 1, que dá 5.</p>

<h3 class="font-bold mt-4 mb-2">Compilação</h3>
<p class="mb-3">O programa é escrito numa linguagem de alto nível, e o
processador só executa binário. Alguém precisa traduzir. <strong>Compilação</strong>
é essa tradução feita de uma vez, antes de o programa rodar: o
<strong>compilador</strong> lê o código fonte inteiro e gera um arquivo em
código de máquina, que é o que se executa.</p>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li>Quem programa escreve o código fonte, por exemplo em C.</li>
<li>O compilador confere o texto todo. Se houver erro de sintaxe, ele avisa e
não gera nada.</li>
<li>Sem erros, ele gera o executável.</li>
<li>O executável roda, sem precisar do compilador nem do código fonte.</li>
</ol>
<p class="mb-3">É por isso que, numa linguagem compilada, um erro na última
linha impede o programa inteiro de rodar: o compilador recusa o arquivo antes de
qualquer linha executar.</p>
<p class="mb-3">A outra maneira de traduzir é a <strong>interpretação</strong>:
o interpretador lê e executa o programa aos poucos, enquanto ele roda. Python e
JavaScript costumam ser interpretadas; C e Rust, compiladas.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o
computador só entende 0 e 1. Compilar é traduzir o programa inteiro para esse
código antes de rodar, e o compilador recusa o arquivo se achar erro.</p></div>
`;

export const modulo1: Module = {
  code: 'AP049.1',
  title: 'Software e programação',
  description: 'O que é software e o que ele faz com a informação, o que é programar, e o caminho do código à máquina.',
  lessons: [
    {
      code: 'AP049.1-L1',
      title: 'O que é software, e o que ele faz com a informação',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP049-1.1', 'AP049-4.5'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.1-L1-Q1', type: 'multiple_choice',
          prompt: 'Um celular novo liga, acende a tela e não abre nada. O que falta nele?',
          data: { options: [
            { id: 'a', text: 'Software.', correct: true },
            { id: 'b', text: 'Hardware.', porque: 'A tela acendeu: o hardware está lá. Falta quem diga a ele o que fazer.' },
            { id: 'c', text: 'Uma base de dados.', porque: 'A base guarda dados, mas sem programa nenhum ninguém a abre.' },
            { id: 'd', text: 'Internet.', porque: 'Muita coisa funciona sem internet. Sem software, nada funciona.' },
          ]},
          explanation: 'O hardware sem software não sabe o que fazer: é o programa que diz.',
        },
        {
          id: 'AP049.1-L1-Q2', type: 'matching',
          prompt: 'No cadastro do clube, ligue cada coisa que o programa faz ao exemplo.',
          data: { pairs: [
            { left: 'Recebe', right: 'A secretaria digita o nome de quem entrou' },
            { left: 'Guarda', right: 'A ficha continua lá na semana seguinte' },
            { left: 'Processa', right: 'Calcula a idade pela data de nascimento' },
            { left: 'Mostra', right: 'Lista os aniversariantes do mês' },
            { left: 'Protege', right: 'Só a secretaria pode mudar o cadastro' },
          ]},
          explanation: 'Receber, guardar, processar, mostrar e proteger: é o que quase todo software faz com a informação.',
        },
        {
          id: 'AP049.1-L1-Q3', type: 'scenario',
          prompt: 'A Ana mudou de unidade, do Falcão para a Águia. Qual das quatro operações o cadastro faz?',
          data: { scenarios: [
            { id: 'a', text: 'Alterar o registro dela.', correct: true },
            { id: 'b', text: 'Criar um registro novo.', porque: 'A Ana já está no cadastro. Criar outro deixaria duas Anas, uma em cada unidade.' },
            { id: 'c', text: 'Excluir o registro dela.', porque: 'Ela continua no clube. Excluir apagaria o histórico dela.' },
            { id: 'd', text: 'Só consultar.', porque: 'Consultar não muda nada, e a unidade dela mudou.' },
          ]},
          explanation: 'O que mudou se altera; o que é novo se cria.',
        },
        {
          id: 'AP049.1-L1-Q4', type: 'multiple_choice',
          prompt: 'Na tabela de desbravadores, o que é um registro?',
          data: { options: [
            { id: 'a', text: 'A linha com os dados de uma pessoa.', correct: true },
            { id: 'b', text: 'A coluna com a data de nascimento de todos.', porque: 'A coluna é um campo: a mesma informação de todos os registros.' },
            { id: 'c', text: 'A tabela inteira.', porque: 'A tabela é o conjunto dos registros, e não um deles.' },
            { id: 'd', text: 'O programa que guarda a tabela.', porque: 'Esse é o sistema gerenciador do banco, e não um registro.' },
          ]},
          explanation: 'Registro é a linha, campo é a coluna, tabela é o conjunto.',
        },
        {
          id: 'AP049.1-L1-Q5', type: 'true_false',
          prompt: 'Um caderno com os nomes anotados à mão já é uma base de dados no sentido do requisito.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o caderno guarda dados, mas nenhum programa consegue perguntar a ele quem faz aniversário em março.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O que faz a base de dados é a organização que deixa um programa encontrar e cruzar os dados.',
        },
        {
          id: 'AP049.1-L1-Q6', type: 'true_false',
          prompt: 'O sistema operacional também é software.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: ele não se pega com a mão, e é ele que deixa os outros programas funcionarem.' },
          ]},
          explanation: 'Software é tudo o que diz ao hardware o que fazer, inclusive o sistema que cuida da máquina.',
        },
        {
          id: 'AP049.1-L1-Q7', type: 'multiple_choice',
          prompt: 'Para que serve o sistema gerenciador de banco de dados?',
          data: { options: [
            { id: 'a', text: 'Guardar e buscar os dados quando um programa pede.', correct: true },
            { id: 'b', text: 'Desenhar as telas do cadastro.', porque: 'As telas são do programa de cadastro. O gerenciador cuida dos dados.' },
            { id: 'c', text: 'Ligar o computador.', porque: 'Isso é do hardware e do sistema operacional.' },
            { id: 'd', text: 'Traduzir o programa para binário.', porque: 'Traduzir é trabalho do compilador ou do interpretador.' },
          ]},
          explanation: 'O cadastro pede ao gerenciador, e é o gerenciador quem mexe nos dados guardados.',
        },
        {
          id: 'AP049.1-L1-Q8', type: 'scenario',
          prompt: 'O computador da secretaria queimou, e o cadastro voltou inteiro da cópia de segurança. Que função do software isso mostra?',
          data: { scenarios: [
            { id: 'a', text: 'Proteger a informação.', correct: true },
            { id: 'b', text: 'Processar a informação.', porque: 'Processar é calcular com o dado. Aqui o dado foi salvo de se perder.' },
            { id: 'c', text: 'Mostrar a informação.', porque: 'Mostrar é exibir. O que salvou o cadastro foi a cópia guardada antes.' },
            { id: 'd', text: 'Receber a informação.', porque: 'Ninguém digitou nada de novo: o dado já existia e foi preservado.' },
          ]},
          explanation: 'A cópia de segurança protege a informação de se perder.',
        },
      ],
    },
    {
      code: 'AP049.1-L2',
      title: 'Programação e linguagem de programação',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP049-4.4', 'AP049-2.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.1-L2-Q1', type: 'multiple_choice',
          prompt: 'O que a palavra programação inclui, além de digitar código?',
          data: { options: [
            { id: 'a', text: 'Entender o problema, decidir os passos e testar.', correct: true },
            { id: 'b', text: 'Nada: programar é só digitar.', porque: 'Digitar é uma parte. Antes vem entender o problema, e depois vem testar.' },
            { id: 'c', text: 'Montar o computador.', porque: 'Montar o computador é trabalho com hardware.' },
            { id: 'd', text: 'Escolher a cor da tela.', porque: 'A cor é detalhe. Programar é resolver o problema com instruções.' },
          ]},
          explanation: 'Programar é ir do problema até as instruções que funcionam, testadas.',
        },
        {
          id: 'AP049.1-L2-Q2', type: 'scenario',
          prompt: 'O programa soma a nota antes de ler o número, e o resultado sai errado. De quem é o erro?',
          data: { scenarios: [
            { id: 'a', text: 'De quem escreveu os passos naquela ordem.', correct: true },
            { id: 'b', text: 'Do computador, que devia ter percebido.', porque: 'O computador faz o que está escrito, na ordem escrita. Ele não adivinha a intenção.' },
            { id: 'c', text: 'Da linguagem, que é ruim.', porque: 'Qualquer linguagem faria o mesmo com os passos fora de ordem.' },
            { id: 'd', text: 'Do teclado.', porque: 'O teclado só levou o que foi digitado. O erro está na ordem dos passos.' },
          ]},
          explanation: 'O computador segue exatamente o que está escrito. A ordem é responsabilidade de quem programa.',
        },
        {
          id: 'AP049.1-L2-Q3', type: 'matching',
          prompt: 'Ligue cada parte de uma linguagem de programação ao que ela é.',
          data: { pairs: [
            { left: 'Sintaxe', right: 'A forma de escrever: parênteses, blocos, palavras' },
            { left: 'Semântica', right: 'O que acontece quando a instrução roda' },
          ]},
          explanation: 'A sintaxe diz como se escreve; a semântica diz o que aquilo faz.',
        },
        {
          id: 'AP049.1-L2-Q4', type: 'multiple_choice',
          prompt: 'Qual destes é de baixo nível?',
          data: { options: [
            { id: 'a', text: 'Assembly.', correct: true },
            { id: 'b', text: 'Python.', porque: 'Python usa palavras parecidas com inglês e faz muito numa linha: é de alto nível.' },
            { id: 'c', text: 'JavaScript.', porque: 'JavaScript é de alto nível, e roda em navegadores de máquinas diferentes.' },
            { id: 'd', text: 'Java.', porque: 'Java é de alto nível: quem o escreve não lida com as instruções do processador.' },
          ]},
          explanation: 'Assembly troca os números do código de máquina por palavras curtas, uma instrução pequena de cada vez.',
        },
        {
          id: 'AP049.1-L2-Q5', type: 'true_false',
          prompt: 'Um programa em Assembly escrito para um tipo de processador roda igual em qualquer outro.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o baixo nível fala as instruções daquele processador, e outro processador tem outras.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Perto da máquina quer dizer preso à máquina: muda o processador, muda o código.',
        },
        {
          id: 'AP049.1-L2-Q6', type: 'true_false',
          prompt: 'Alto nível quer dizer que a linguagem é melhor em tudo do que as de baixo nível.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o alto nível é mais fácil de ler, e o baixo nível dá controle sobre cada detalhe, que o sistema operacional precisa.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Nível é distância da máquina, e não nota. Cada um serve a um tipo de trabalho.',
        },
        {
          id: 'AP049.1-L2-Q7', type: 'scenario',
          prompt: 'Faltou fechar um parêntese, e o programa nem começou. O que estava errado?',
          data: { scenarios: [
            { id: 'a', text: 'A sintaxe.', correct: true },
            { id: 'b', text: 'A semântica.', porque: 'Semântica é o que a instrução faz. Aqui o programa nem chegou a fazer nada: a forma estava errada.' },
            { id: 'c', text: 'O hardware.', porque: 'A máquina está boa. Quem recusou foi a regra de escrita da linguagem.' },
            { id: 'd', text: 'A base de dados.', porque: 'Nenhum dado foi lido: o programa parou antes, na escrita.' },
          ]},
          explanation: 'A linguagem não aceita "mais ou menos": parêntese aberto é erro de sintaxe.',
        },
        {
          id: 'AP049.1-L2-Q8', type: 'multiple_choice',
          prompt: 'Onde o baixo nível costuma ser a escolha certa?',
          data: { options: [
            { id: 'a', text: 'Num aparelho com pouquíssima memória.', correct: true },
            { id: 'b', text: 'No primeiro programa de quem está aprendendo.', porque: 'Para começar, o alto nível é mais fácil de ler e de corrigir.' },
            { id: 'c', text: 'Num cadastro simples da secretaria.', porque: 'O cadastro não precisa de controle fino da máquina, e fica mais claro em alto nível.' },
            { id: 'd', text: 'Num site de notícias.', porque: 'Sites são feitos em linguagens de alto nível, como JavaScript.' },
          ]},
          explanation: 'Quando cada byte importa, o controle do baixo nível compensa o trabalho a mais.',
        },
      ],
    },
    {
      code: 'AP049.1-L3',
      title: 'Do código binário à compilação',
      type: 'theory',
      content: conteudo_L3,
      requirementCodes: ['AP049-4.1', 'AP049-4.6'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.1-L3-Q1', type: 'multiple_choice',
          prompt: 'Por que o computador trabalha em código binário?',
          data: { options: [
            { id: 'a', text: 'Porque por dentro ele só distingue dois estados.', correct: true },
            { id: 'b', text: 'Porque é mais bonito.', porque: 'Não é questão de gosto: o circuito só tem passa corrente e não passa.' },
            { id: 'c', text: 'Porque foi uma decisão da internet.', porque: 'O binário vem do circuito, e é mais antigo que a internet.' },
            { id: 'd', text: 'Porque o teclado só tem duas teclas.', porque: 'O teclado tem muitas teclas, e cada uma vira uma sequência de bits.' },
          ]},
          explanation: 'Dois estados, dois símbolos: 0 e 1.',
        },
        {
          id: 'AP049.1-L3-Q2', type: 'multiple_choice',
          prompt: 'Quanto vale 101 em binário?',
          data: { options: [
            { id: 'a', text: '5', correct: true },
            { id: 'b', text: '101', porque: 'Isso é lê-lo em base 10. Em base 2 cada casa vale o dobro da direita: 4 + 0 + 1.' },
            { id: 'c', text: '3', porque: 'Três é 11 em binário. 101 tem uma casa a mais, que vale 4.' },
            { id: 'd', text: '2', porque: 'Dois é 10 em binário.' },
          ]},
          explanation: 'Da direita para a esquerda as casas valem 1, 2 e 4: 4 + 0 + 1 = 5.',
        },
        {
          id: 'AP049.1-L3-Q3', type: 'matching',
          prompt: 'Ligue cada palavra ao que ela é.',
          data: { pairs: [
            { left: 'Bit', right: 'Um único 0 ou 1' },
            { left: 'Byte', right: 'Um grupo de oito bits' },
            { left: 'Compilador', right: 'O programa que traduz o código fonte inteiro' },
            { left: 'Executável', right: 'O arquivo em código de máquina que roda' },
          ]},
          explanation: 'Do menor pedaço de informação ao programa pronto para rodar.',
        },
        {
          id: 'AP049.1-L3-Q4', type: 'ordering',
          prompt: 'Ordene o caminho de um programa compilado.',
          data: { items: [
            { id: 'a', text: 'Escrever o código fonte', order: 1 },
            { id: 'b', text: 'O compilador confere o texto todo', order: 2 },
            { id: 'c', text: 'O compilador gera o executável', order: 3 },
            { id: 'd', text: 'O executável roda na máquina', order: 4 },
          ]},
          explanation: 'Traduz tudo antes, roda depois — e o executável já não precisa do compilador.',
        },
        {
          id: 'AP049.1-L3-Q5', type: 'scenario',
          prompt: 'Num programa em C, há um erro de sintaxe na última linha. O que acontece com as linhas de cima?',
          data: { scenarios: [
            { id: 'a', text: 'Nenhuma roda: o compilador recusa o arquivo.', correct: true },
            { id: 'b', text: 'Todas rodam, e o programa para no fim.', porque: 'Isso seria interpretação. O compilador confere tudo antes, e sem executável nada roda.' },
            { id: 'c', text: 'Só a primeira roda.', porque: 'Não roda nenhuma: o compilador não gera o executável enquanto houver erro.' },
            { id: 'd', text: 'O compilador corrige o erro sozinho.', porque: 'O compilador avisa onde está o erro, mas quem corrige é quem programa.' },
          ]},
          explanation: 'Na compilação o arquivo inteiro passa pela conferência antes de qualquer linha executar.',
        },
        {
          id: 'AP049.1-L3-Q6', type: 'true_false',
          prompt: 'Depois de compilado, o programa precisa do compilador instalado para rodar.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o executável já está em código de máquina, e roda sozinho.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O compilador trabalha antes; o executável roda sem ele.',
        },
        {
          id: 'AP049.1-L3-Q7', type: 'multiple_choice',
          prompt: 'Qual é a diferença entre compilar e interpretar?',
          data: { options: [
            { id: 'a', text: 'Compilar traduz tudo antes; interpretar traduz aos poucos.', correct: true },
            { id: 'b', text: 'Não há diferença.', porque: 'As duas traduzem, mas em momentos diferentes: antes de rodar, ou enquanto roda.' },
            { id: 'c', text: 'Só a interpretação gera um executável.', porque: 'É o contrário: quem gera o executável é a compilação.' },
            { id: 'd', text: 'Interpretar é só para programas em binário.', porque: 'O interpretador lê código fonte de alto nível, como Python.' },
          ]},
          explanation: 'As duas traduzem o programa; muda o momento em que a tradução acontece.',
        },
        {
          id: 'AP049.1-L3-Q8', type: 'true_false',
          prompt: 'Uma foto guardada no celular também é, no fim, uma sequência de zeros e uns.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: a cor de cada ponto da foto vira números, e os números viram bits.' },
          ]},
          explanation: 'Tudo o que o computador guarda — texto, foto, música, programa — vira binário.',
        },
      ],
    },
  ],
};
