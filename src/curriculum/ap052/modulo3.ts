import type { Module } from '../../types';

/*
 * AP052 módulo 3 — três jeitos de classificar linguagens e dados: o nível
 * (3.10 alto, 3.11 médio, 3.12 baixo), as gerações (3.13) e os tipos com que
 * o programa guarda o que sabe (3.9).
 *
 * O nível e a geração contam a mesma história de dois lados: quanto mais nova a
 * geração, mais longe da máquina e mais perto da pessoa. Por isso o exemplo é
 * um só — somar as presenças de dois sábados — escrito em cada degrau.
 *
 * "Estruturas de tipos" não tem uma definição única nos livros, e a lição a lê
 * do jeito que serve a quem programa: os tipos simples de dado (número, texto,
 * verdadeiro ou falso) e as estruturas que juntam vários deles (a lista e o
 * registro). A questão que importa é a consequência: "12" + "3" não é 15.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Perto da máquina ou perto da pessoa</h2>
<p class="mb-3">Linguagens de programação ficam em algum ponto entre dois
extremos: a língua do processador, feita de zeros e uns, e a língua das
pessoas. O <strong>nível</strong> de uma linguagem diz onde ela fica nesse
caminho.</p>

<h3 class="font-bold mt-4 mb-2">Baixo nível: a língua da máquina</h3>
<p class="mb-3">A <strong>programação de baixo nível</strong> é feita em
código de máquina ou em <strong>Assembly</strong>, que troca os zeros e uns
por palavrinhas curtas — <code>MOV</code> para mover um valor,
<code>ADD</code> para somar. Quem escreve em baixo nível diz ao processador
cada movimento: pegue este número, guarde naquele lugar da memória, some com
aquele outro.</p>
<p class="mb-3">Ela dá controle total da máquina e programas muito rápidos e
pequenos, mas é difícil, longa e presa a um tipo de processador. Hoje se usa
para pedaços muito específicos: a parte do sistema operacional que conversa
direto com o hardware, ou o chip minúsculo de um controle remoto.</p>

<h3 class="font-bold mt-4 mb-2">Alto nível: a língua de quem resolve o problema</h3>
<p class="mb-3">A <strong>programação de alto nível</strong> usa palavras
parecidas com as de uma língua humana — quase sempre o inglês — e deixa os
detalhes da máquina com o tradutor. Python, JavaScript e Java são de alto
nível. Somar as presenças de dois sábados em Python é uma linha:</p>
<pre class="p-3 rounded-lg mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.35)"><code>total = sabado1 + sabado2</code></pre>
<p class="mb-3">Ninguém precisa saber em que lugar da memória os números estão.
Em troca, a pessoa tem menos controle sobre o que a máquina faz por baixo. O
mesmo programa roda em computadores diferentes, porque o tradutor de cada um
cuida da diferença.</p>

<h3 class="font-bold mt-4 mb-2">Médio nível: um pé em cada lado</h3>
<p class="mb-3">A <strong>programação de médio nível</strong> fica no meio: tem
as estruturas de uma linguagem de alto nível — decisões, repetições, funções —
e ainda deixa mexer direto na memória, pelo endereço de cada dado. O exemplo
clássico é a linguagem <strong>C</strong>. É por isso que sistemas operacionais
como o Linux e os programas que controlam aparelhos costumam ser escritos
nela: ela é legível como as de alto nível e chega perto da máquina como as de
baixo.</p>
<p class="mb-3">A régua não é exata, e os livros discordam na beirada: há quem
chame o C de alto nível, comparado ao Assembly. O nível é sempre uma
comparação.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> baixo nível é perto da
máquina (código de máquina e Assembly); alto nível é perto da pessoa (Python,
JavaScript); médio nível, como o C, junta as duas coisas.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Cinco degraus, da máquina à pergunta</h2>
<p class="mb-3">As linguagens costumam ser divididas em
<strong>gerações</strong>. Cada geração nova se afasta um pouco mais da
máquina e se aproxima de como as pessoas pensam o problema. A classificação
mais usada conta <strong>cinco</strong>.</p>

<h3 class="font-bold mt-4 mb-2">1ª geração: linguagem de máquina</h3>
<p class="mb-3">Os primeiros computadores eram programados direto em código de
máquina — zeros e uns, às vezes ligando fios e chaves. Cada instrução era um
número, e um erro de um único dígito estragava o programa.</p>

<h3 class="font-bold mt-4 mb-2">2ª geração: Assembly</h3>
<p class="mb-3">O <strong>Assembly</strong> trocou os números por palavrinhas
(<code>MOV</code>, <code>ADD</code>), mais fáceis de lembrar. Um programa
chamado montador traduz cada palavrinha na instrução de máquina
correspondente. Continua sendo uma instrução para cada movimento do
processador.</p>

<h3 class="font-bold mt-4 mb-2">3ª geração: as linguagens de alto nível</h3>
<p class="mb-3">Com a terceira geração, uma linha passa a valer muitas
instruções de máquina, e o mesmo programa roda em computadores diferentes. O
<strong>Fortran</strong>, criado na IBM nos anos 1950, foi uma das primeiras;
vieram depois COBOL, BASIC, Pascal e C. Java, Python e JavaScript também
costumam ser contadas aqui. É a geração em que a maioria dos programas ainda é
escrita.</p>

<h3 class="font-bold mt-4 mb-2">4ª geração: diga o que você quer</h3>
<p class="mb-3">Nas linguagens de quarta geração, a pessoa diz <em>o que</em>
quer, e não <em>como</em> fazer. São feitas para um tipo de trabalho. O
exemplo mais conhecido é o <strong>SQL</strong>, que consulta bancos de dados:</p>
<pre class="p-3 rounded-lg mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.35)"><code>SELECT nome FROM membros WHERE unidade = 'Falcão';</code></pre>
<p class="mb-3">Ninguém escreve o laço que percorre a tabela: pede-se a lista,
e o banco descobre como entregá-la.</p>

<h3 class="font-bold mt-4 mb-2">5ª geração: regras e restrições</h3>
<p class="mb-3">Na quinta geração, o programa é um conjunto de fatos, regras e
restrições, e o computador procura sozinho a resposta que satisfaz todos. O
exemplo clássico é o <strong>Prolog</strong>, muito usado em pesquisas de
inteligência artificial. Diz-se que Ana é mãe de Bia e que mãe de mãe é avó, e
pergunta-se quem é avó de quem.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> são cinco gerações —
linguagem de máquina, Assembly, linguagens de alto nível como Fortran e
Python, linguagens de pedir o resultado como o SQL, e linguagens de regras
como o Prolog.</p>
</div>
`;

const conteudo_L3 = `
<h2 class="text-xl font-bold mb-3">Que tipo de coisa está guardada aí?</h2>
<p class="mb-3">Todo programa guarda dados: o nome de quem se inscreveu, a
idade, se pagou a taxa. Para o computador, cada dado tem um
<strong>tipo</strong>, e o tipo decide o que dá para fazer com ele.</p>

<h3 class="font-bold mt-4 mb-2">Os tipos simples</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Inteiro</strong>: número sem vírgula — a idade, 12; a quantidade
de barracas, 8.</li>
<li><strong>Real</strong> (ou ponto flutuante): número com casas decimais — a
taxa de inscrição, 37,50.</li>
<li><strong>Texto</strong> (ou <em>string</em>): uma sequência de letras,
números e sinais — o nome "Lívia", o telefone "(61) 99999-0000".</li>
<li><strong>Lógico</strong> (ou <em>booleano</em>): só dois valores,
verdadeiro ou falso — pagou ou não pagou.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O tipo muda a conta</h3>
<p class="mb-3">Para números, o <code>+</code> soma: <code>12 + 3</code> dá 15.
Para textos, o <code>+</code> emenda: <code>"12" + "3"</code> dá
<code>"123"</code>. Um programa que leu a idade como texto e tentou somar
um ano entrega "121" no lugar de 13 — ou para com erro, dependendo da
linguagem. É por isso que o telefone fica guardado como texto: ninguém soma
telefones, e o zero da frente não pode sumir.</p>
<p class="mb-3">Algumas linguagens pedem que se diga o tipo ao criar a
variável — em C se escreve <code>int idade = 12;</code>. Outras descobrem o
tipo pelo valor — em Python basta <code>idade = 12</code>. Nos dois casos o
tipo existe; o que muda é quem o declara.</p>

<h3 class="font-bold mt-4 mb-2">Estruturas: vários dados juntos</h3>
<p class="mb-3">Os tipos simples se combinam em <strong>estruturas</strong>
que guardam muitos dados de uma vez:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>A <strong>lista</strong> (ou vetor, ou <em>array</em>) guarda vários
valores em ordem, cada um numa posição: os nomes de todos os membros da
unidade.</li>
<li>O <strong>registro</strong> (ou estrutura, ou <em>struct</em>) junta
dados de tipos diferentes sobre a mesma coisa: a ficha de um membro, com nome
(texto), idade (inteiro) e taxa paga (lógico).</li>
</ul>
<p class="mb-3">Uma lista de registros é, por exemplo, a lista de fichas de
todo o clube — e é com estruturas assim que quase todo programa útil
trabalha.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> os tipos simples são
inteiro, real, texto e lógico, e o tipo decide o que se pode fazer com o dado.
As estruturas, como a lista e o registro, juntam vários dados num só.</p>
</div>
`;

export const modulo3: Module = {
  code: 'AP052.3',
  title: 'Níveis, gerações e tipos',
  description: 'O quanto uma linguagem está perto da máquina ou da pessoa, as gerações em que elas se dividem e os tipos com que guardam os dados.',
  lessons: [
    {
      code: 'AP052.3-L1',
      title: 'Alto, médio e baixo nível',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP052-3.10', 'AP052-3.11', 'AP052-3.12'],
      perguntas: 4,
      questions: [
        {
          id: 'AP052.3-L1-Q1', type: 'multiple_choice',
          prompt: 'O que caracteriza a programação de baixo nível?',
          data: { options: [
            { id: 'a', text: 'Ela fica perto da máquina, instrução por instrução.', correct: true },
            { id: 'b', text: 'Ela é feita por quem ainda está começando a programar.',
              porque: 'Baixo nível não quer dizer fácil: é o contrário, porque cada movimento do processador precisa ser escrito.' },
            { id: 'c', text: 'Ela usa palavras parecidas com o inglês e esconde os detalhes da máquina.',
              porque: 'Isso descreve o alto nível. O baixo nível mostra os detalhes da máquina.' },
            { id: 'd', text: 'Ela só funciona em computadores velhos.',
              porque: 'Ela ainda é usada hoje, em sistemas operacionais e em chips pequenos.' },
          ]},
          explanation: 'Código de máquina e Assembly são de baixo nível: dizem ao processador cada movimento.',
        },
        {
          id: 'AP052.3-L1-Q2', type: 'matching',
          prompt: 'Ligue cada linguagem ao nível em que ela costuma ser classificada.',
          data: { pairs: [
            { left: 'Assembly', right: 'Baixo nível' },
            { left: 'C', right: 'Médio nível' },
            { left: 'Python', right: 'Alto nível' },
          ]},
          explanation: 'Assembly fala com o processador; C junta estrutura e acesso à memória; Python fica perto de quem resolve o problema.',
        },
        {
          id: 'AP052.3-L1-Q3', type: 'multiple_choice',
          prompt: 'Por que o C costuma ser chamado de linguagem de médio nível?',
          data: { options: [
            { id: 'a', text: 'Porque tem estruturas de alto nível e deixa mexer direto na memória.', correct: true },
            { id: 'b', text: 'Porque é meio compilada e meio interpretada.',
              porque: 'O nível não tem a ver com o tradutor. O C fica no meio entre a pessoa e a máquina.' },
            { id: 'c', text: 'Porque só se aprende depois de terminar a escola.',
              porque: 'Nível é a distância da máquina, e não a idade de quem aprende.' },
            { id: 'd', text: 'Porque roda na metade da velocidade das outras.',
              porque: 'C costuma ser muito rápido. O "médio" diz onde ela fica entre a pessoa e a máquina.' },
          ]},
          explanation: 'Decisões, repetições e funções de um lado; endereço de memória do outro: o C tem um pé em cada lado.',
        },
        {
          id: 'AP052.3-L1-Q4', type: 'scenario',
          prompt: 'A unidade quer um programa simples para somar as presenças dos sábados. Que tipo de linguagem é a escolha mais sensata?',
          data: { scenarios: [
            { id: 'a', text: 'Uma de alto nível, como Python.', correct: true },
            { id: 'b', text: 'Assembly, para ter controle total do processador e escrever cada instrução de soma à mão.',
              porque: 'Controle total não ajuda numa soma. Em Assembly o programa ficaria longo e preso a um processador.' },
            { id: 'c', text: 'Código de máquina, escrito em zeros e uns.',
              porque: 'Seria a forma mais difícil e mais fácil de errar. Para uma soma, o alto nível resolve numa linha.' },
            { id: 'd', text: 'Nenhuma: programa simples não precisa de linguagem.',
              porque: 'Todo programa é escrito em alguma linguagem. A de alto nível é a mais curta para este caso.' },
          ]},
          explanation: 'Para resolver problemas do dia a dia, o alto nível deixa a pessoa pensar no problema, e não na máquina.',
        },
        {
          id: 'AP052.3-L1-Q5', type: 'true_false',
          prompt: 'Um programa de alto nível pode rodar em computadores diferentes, porque o tradutor de cada um cuida da diferença.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: quem escreve em alto nível não fala com um processador específico, e o tradutor de cada máquina faz essa parte.' },
          ]},
          explanation: 'Essa é uma das maiores vantagens do alto nível sobre o baixo.',
        },
        {
          id: 'AP052.3-L1-Q6', type: 'true_false',
          prompt: 'Linguagem de baixo nível é a mais fácil de aprender.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: "baixo" é a distância da máquina, e escrever cada movimento do processador é o jeito mais difícil de programar.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O nome engana: baixo nível é o mais perto da máquina, e por isso o mais trabalhoso.',
        },
        {
          id: 'AP052.3-L1-Q7', type: 'multiple_choice',
          prompt: 'O que a programação de alto nível troca em nome da facilidade?',
          data: { options: [
            { id: 'a', text: 'Parte do controle sobre o que a máquina faz por baixo.', correct: true },
            { id: 'b', text: 'A possibilidade de usar números.',
              porque: 'Linguagens de alto nível usam números à vontade. O que se perde é o controle fino da máquina.' },
            { id: 'c', text: 'A chance de o programa ter qualquer erro, porque ela não deixa errar.',
              porque: 'Programas de alto nível também têm erros. A troca é de controle, e não de erro.' },
            { id: 'd', text: 'O direito de salvar o código fonte.',
              porque: 'Todo código fonte se salva. A troca é entre facilidade e controle.' },
          ]},
          explanation: 'Quem escreve em alto nível não escolhe o lugar da memória de cada dado: o tradutor escolhe.',
        },
      ],
    },
    {
      code: 'AP052.3-L2',
      title: 'As gerações das linguagens',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP052-3.13'],
      perguntas: 4,
      questions: [
        {
          id: 'AP052.3-L2-Q1', type: 'multiple_choice',
          prompt: 'Quantas gerações de linguagens conta a classificação mais usada?',
          data: { options: [
            { id: 'a', text: 'Cinco.', correct: true },
            { id: 'b', text: 'Duas: a da máquina e a das pessoas.',
              porque: 'Essas são as pontas. Entre elas a classificação mais usada põe mais três degraus.' },
            { id: 'c', text: 'Três.',
              porque: 'A terceira é a das linguagens de alto nível, mas depois dela ainda vêm a quarta e a quinta.' },
            { id: 'd', text: 'Uma para cada linguagem que existe.',
              porque: 'Geração junta muitas linguagens parecidas. A terceira sozinha tem Fortran, C, Python e muitas outras.' },
          ]},
          explanation: 'Máquina, Assembly, alto nível, quarta geração e quinta geração.',
        },
        {
          id: 'AP052.3-L2-Q2', type: 'ordering',
          prompt: 'Ordene as gerações, da primeira à quinta.',
          data: { items: [
            { id: 'a', text: 'Linguagem de máquina, em zeros e uns', order: 1 },
            { id: 'b', text: 'Assembly, com palavrinhas como MOV e ADD', order: 2 },
            { id: 'c', text: 'Linguagens de alto nível, como Fortran e Python', order: 3 },
            { id: 'd', text: 'Linguagens de pedir o resultado, como o SQL', order: 4 },
            { id: 'e', text: 'Linguagens de regras e restrições, como o Prolog', order: 5 },
          ]},
          explanation: 'Cada geração se afasta da máquina e chega mais perto de como as pessoas pensam o problema.',
        },
        {
          id: 'AP052.3-L2-Q3', type: 'multiple_choice',
          prompt: 'O que diferencia uma linguagem de quarta geração, como o SQL?',
          data: { options: [
            { id: 'a', text: 'Diz-se o que se quer, e não como fazer.', correct: true },
            { id: 'b', text: 'Escreve-se em zeros e uns.',
              porque: 'Isso é a primeira geração. No SQL se pede o resultado em palavras.' },
            { id: 'c', text: 'Cada linha vira exatamente uma instrução de máquina, do jeito que o Assembly faz.',
              porque: 'Isso é a segunda geração. No SQL uma linha pode virar uma busca inteira na tabela.' },
            { id: 'd', text: 'Ela só funciona em computadores da quarta geração.',
              porque: 'A geração é da linguagem, e não do computador.' },
          ]},
          explanation: 'Pede-se a lista dos membros da unidade Falcão, e o banco descobre como entregá-la.',
        },
        {
          id: 'AP052.3-L2-Q4', type: 'matching',
          prompt: 'Ligue cada linguagem à geração dela.',
          data: { pairs: [
            { left: 'Assembly', right: '2ª geração' },
            { left: 'Fortran', right: '3ª geração' },
            { left: 'SQL', right: '4ª geração' },
            { left: 'Prolog', right: '5ª geração' },
          ]},
          explanation: 'Assembly troca números por palavrinhas; Fortran é alto nível; SQL pede o resultado; Prolog trabalha com regras.',
        },
        {
          id: 'AP052.3-L2-Q5', type: 'true_false',
          prompt: 'Python costuma ser contada na terceira geração, junto com Fortran e C.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: ser mais nova não muda a geração. Python, como C, é uma linguagem de alto nível em que se escreve o passo a passo.' },
          ]},
          explanation: 'Geração não é data de criação: é o tipo de linguagem.',
        },
        {
          id: 'AP052.3-L2-Q6', type: 'multiple_choice',
          prompt: 'O que o montador faz na segunda geração?',
          data: { options: [
            { id: 'a', text: 'Traduz cada palavrinha do Assembly na instrução de máquina dela.', correct: true },
            { id: 'b', text: 'Monta o computador peça por peça.',
              porque: 'Montador aqui é um programa, e não uma pessoa: ele traduz o Assembly.' },
            { id: 'c', text: 'Consulta o banco de dados e devolve uma lista.',
              porque: 'Isso é o que faz uma linguagem de quarta geração como o SQL.' },
            { id: 'd', text: 'Procura a resposta que obedece a todas as regras.',
              porque: 'Isso é a quinta geração, como o Prolog.' },
          ]},
          explanation: 'No Assembly ainda é uma instrução para cada movimento; o montador só troca a palavrinha pelo número.',
        },
        {
          id: 'AP052.3-L2-Q7', type: 'true_false',
          prompt: 'Numa linguagem de quinta geração, a pessoa escreve o passo a passo de como achar a resposta.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: na quinta geração se escrevem fatos e regras, e o computador procura sozinho a resposta que satisfaz todos.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'No Prolog se diz que mãe de mãe é avó, e pergunta-se quem é avó de quem.',
        },
      ],
    },
    {
      code: 'AP052.3-L3',
      title: 'Estruturas de tipos',
      type: 'theory',
      content: conteudo_L3,
      requirementCodes: ['AP052-3.9'],
      perguntas: 4,
      questions: [
        {
          id: 'AP052.3-L3-Q1', type: 'matching',
          prompt: 'Ligue cada dado ao tipo mais adequado para guardá-lo.',
          data: { pairs: [
            { left: 'A idade, 12', right: 'Inteiro' },
            { left: 'A taxa de inscrição, 37,50', right: 'Real' },
            { left: 'O nome "Lívia"', right: 'Texto' },
            { left: 'Pagou ou não pagou', right: 'Lógico' },
          ]},
          explanation: 'Número sem vírgula, número com vírgula, letras e sinais, verdadeiro ou falso.',
        },
        {
          id: 'AP052.3-L3-Q2', type: 'multiple_choice',
          prompt: 'Num programa, "12" + "3" foi tratado como texto. Qual é o resultado?',
          data: { options: [
            { id: 'a', text: '"123"', correct: true },
            { id: 'b', text: '15',
              porque: '15 seria a soma de dois números. Para textos, o + emenda um no outro.' },
            { id: 'c', text: '9',
              porque: 'Nenhuma operação dá 9 aqui. Com textos, o + junta "12" e "3".' },
            { id: 'd', text: '"12 3"',
              porque: 'O + não põe espaço entre os textos: ele emenda direto.' },
          ]},
          explanation: 'O tipo decide a conta: para números o + soma; para textos, emenda.',
        },
        {
          id: 'AP052.3-L3-Q3', type: 'scenario',
          prompt: 'Em que tipo o programa do clube deve guardar o telefone "(61) 99999-0000"?',
          data: { scenarios: [
            { id: 'a', text: 'Texto.', correct: true },
            { id: 'b', text: 'Inteiro, porque telefone é feito de números.',
              porque: 'Ninguém soma telefones, e como número os parênteses, o traço e o zero da frente se perdem.' },
            { id: 'c', text: 'Lógico.',
              porque: 'Lógico só guarda verdadeiro ou falso. Um telefone não é nenhum dos dois.' },
            { id: 'd', text: 'Real, porque é um número grande demais para caber num inteiro.',
              porque: 'O problema não é o tamanho: é que telefone não é quantidade, e precisa guardar sinais.' },
          ]},
          explanation: 'Dado que não entra em conta e tem sinais, como telefone e CEP, fica como texto.',
        },
        {
          id: 'AP052.3-L3-Q4', type: 'multiple_choice',
          prompt: 'O que é um registro (ou struct)?',
          data: { options: [
            { id: 'a', text: 'Dados de tipos diferentes sobre a mesma coisa, juntos.', correct: true },
            { id: 'b', text: 'Uma lista de valores do mesmo tipo, um em cada posição.',
              porque: 'Isso é a lista. O registro junta tipos diferentes: nome, idade, taxa paga.' },
            { id: 'c', text: 'O arquivo em que o programa é salvo.',
              porque: 'O arquivo guarda o código. O registro é uma estrutura de dados.' },
            { id: 'd', text: 'O livro de atas do clube.',
              porque: 'Aqui "registro" é uma estrutura do programa, como a ficha de um membro.' },
          ]},
          explanation: 'A ficha de um membro, com nome, idade e taxa paga, é um registro.',
        },
        {
          id: 'AP052.3-L3-Q5', type: 'true_false',
          prompt: 'O tipo lógico guarda só dois valores: verdadeiro ou falso.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o lógico, ou booleano, serve para respostas de sim ou não, como pagou ou não pagou.' },
          ]},
          explanation: 'Pagou? Veio? Tem autorização? O tipo lógico responde.',
        },
        {
          id: 'AP052.3-L3-Q6', type: 'true_false',
          prompt: 'Em Python não existem tipos, porque não se escreve o tipo ao criar a variável.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o tipo existe sempre. Em Python ele é descoberto pelo valor; em C, declarado por quem escreve.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'idade = 12 em Python também guarda um inteiro. A diferença é quem declara o tipo.',
        },
        {
          id: 'AP052.3-L3-Q7', type: 'multiple_choice',
          prompt: 'Que estrutura guarda os nomes de todos os membros da unidade, em ordem?',
          data: { options: [
            { id: 'a', text: 'Uma lista.', correct: true },
            { id: 'b', text: 'Um valor lógico.',
              porque: 'O lógico guarda só verdadeiro ou falso, e não uma porção de nomes.' },
            { id: 'c', text: 'Um número real.',
              porque: 'Nome é texto, e muitos nomes juntos ficam numa lista.' },
            { id: 'd', text: 'Um único texto com todos os nomes colados, sem separação nenhuma entre eles.',
              porque: 'Assim não se chega a um nome sozinho. A lista guarda cada nome na sua posição.' },
          ]},
          explanation: 'A lista guarda vários valores em ordem, cada um na sua posição.',
        },
      ],
    },
  ],
};
