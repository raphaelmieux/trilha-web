import type { Module } from '../../types';

/*
 * AP052 módulo 5 — o requisito 1: pesquisar a história das linguagens de
 * programação e apresentar um relatório.
 *
 * A teoria conta a história em ordem, com as pessoas que a fizeram, porque é
 * isso que o relatório vai contar e o que a pesquisa vai conferir. Ela vem
 * depois dos quatro módulos de conceitos de propósito: "o primeiro compilador"
 * e "a primeira linguagem de alto nível" só dizem alguma coisa a quem já sabe
 * o que é compilar e o que é nível.
 *
 * A pesquisa em sites especializados e o relatório escrito a partir das fichas
 * são os dois laboratórios deste módulo: as telas da AP045 com outro assunto,
 * que mora em `labs/pesquisaDasLinguagens.ts`.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Das engrenagens ao Python</h2>
<p class="mb-3">As linguagens de programação têm menos de cem anos, e cada uma
nasceu para resolver um incômodo da anterior. Contar essa história é contar
como as pessoas foram se afastando dos zeros e uns e se aproximando do
problema que queriam resolver.</p>

<h3 class="font-bold mt-4 mb-2">Antes do computador: Ada Lovelace</h3>
<p class="mb-3">No século XIX, o inglês Charles Babbage projetou uma máquina de
calcular com engrenagens, a Máquina Analítica, que nunca chegou a ser
construída. A matemática <strong>Ada Lovelace</strong> estudou o projeto e, em
1843, escreveu os passos para a máquina calcular uma sequência de números. É
considerado o primeiro algoritmo escrito para uma máquina, e por isso Ada é
lembrada como a primeira pessoa a programar.</p>

<h3 class="font-bold mt-4 mb-2">Cabos, chaves e zeros e uns</h3>
<p class="mb-3">Os primeiros computadores eletrônicos, nos anos 1940, ocupavam
salas inteiras. O ENIAC, nos Estados Unidos, era programado ligando cabos e
virando chaves, e quem fazia isso era uma equipe de seis mulheres matemáticas.
Logo os programas passaram a ser escritos direto em
<strong>código de máquina</strong>, e depois em <strong>Assembly</strong>, que
trocou os números por palavrinhas.</p>
<p class="mb-3">Desse tempo vem uma história famosa: em 1947, a equipe do
computador Mark II, em Harvard, achou uma mariposa presa num dos relés da
máquina e colou o inseto no caderno de anotações, com a frase "primeiro caso
real de inseto encontrado". A palavra <em>bug</em> já era usada para defeito,
mas a mariposa ajudou a torná-la famosa na computação.</p>

<h3 class="font-bold mt-4 mb-2">O compilador e as primeiras linguagens de alto nível</h3>
<p class="mb-3">A americana <strong>Grace Hopper</strong>, que trabalhou no
Mark II, acreditava que se podia programar com palavras em vez de números. No
começo dos anos 1950 ela criou um dos primeiros compiladores, e suas ideias
levaram ao <strong>COBOL</strong>, de 1959, feito para programas de empresas e
bancos.</p>
<p class="mb-3">Pouco antes, em 1957, uma equipe da IBM liderada por
<strong>John Backus</strong> lançou o <strong>Fortran</strong>, para cálculos
de ciência e engenharia. Foi a primeira linguagem de alto nível a ser usada em
larga escala. Em 1958 veio o <strong>Lisp</strong>, de John McCarthy, ligado
às primeiras pesquisas de inteligência artificial.</p>

<h3 class="font-bold mt-4 mb-2">Linguagens para aprender e para construir sistemas</h3>
<p class="mb-3">Em 1964, dois professores de uma universidade americana criaram
o <strong>BASIC</strong>, para que estudantes de qualquer curso aprendessem a
programar. Ele chegou aos primeiros computadores pessoais e foi a primeira
linguagem de muita gente.</p>
<p class="mb-3">Em 1972, <strong>Dennis Ritchie</strong>, nos laboratórios Bell,
criou o <strong>C</strong>, usado para escrever o sistema operacional Unix.
Muitas linguagens posteriores copiaram o jeito de escrever do C, e o Linux é
escrito nele até hoje. Nessa época também ganharam força a programação
estruturada, com o <strong>Pascal</strong>, e a orientada a objetos, com o
<strong>Smalltalk</strong> e depois o <strong>C++</strong>.</p>

<h3 class="font-bold mt-4 mb-2">A internet e as linguagens de hoje</h3>
<p class="mb-3">Em 1991, o holandês <strong>Guido van Rossum</strong> lançou o
<strong>Python</strong>, pensado para ser fácil de ler. Em 1995 apareceram o
<strong>Java</strong>, que prometia escrever uma vez e rodar em qualquer
computador, e o <strong>JavaScript</strong>, criado em poucos dias para dar
movimento às páginas da web.</p>
<p class="mb-3">O Brasil também tem uma linguagem conhecida no mundo todo: o
<strong>Lua</strong>, criado em 1993 na PUC do Rio de Janeiro e usado dentro de
muitos jogos. E em 2007 o MIT lançou o <strong>Scratch</strong>, em que se
programa encaixando blocos — a linguagem com que muita gente da sua idade
começa.</p>

<h3 class="font-bold mt-4 mb-2">Como pesquisar essa história</h3>
<p class="mb-3">Datas e nomes são exatamente o tipo de coisa que circula errada
na internet. Na pesquisa deste módulo, cada fato precisa sair de uma página que
diga quem a escreveu, quando, e de onde tirou o que afirma — e o relatório vai
citar essas páginas no fim.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> Ada Lovelace escreveu o
primeiro algoritmo para uma máquina; os primeiros computadores usavam código de
máquina e Assembly; Grace Hopper e John Backus abriram caminho para as
linguagens de alto nível; depois vieram BASIC, C, Python, Java, JavaScript e
Scratch.</p>
</div>
`;

export const modulo5: Module = {
  code: 'AP052.5',
  title: 'A história das linguagens',
  description: 'De onde vieram as linguagens de programação, uma pesquisa em sites especializados e o relatório dela.',
  lessons: [
    {
      code: 'AP052.5-L1',
      title: 'Das válvulas ao Python: a história das linguagens',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP052-1.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP052.5-L1-Q1', type: 'multiple_choice',
          prompt: 'Por que Ada Lovelace é lembrada como a primeira pessoa a programar?',
          data: { options: [
            { id: 'a', text: 'Escreveu o primeiro algoritmo para uma máquina.', correct: true },
            { id: 'b', text: 'Construiu o primeiro computador eletrônico, que ocupava uma sala inteira.',
              porque: 'A máquina que ela estudou, de Babbage, nem chegou a ser construída. O que ela fez foi escrever os passos.' },
            { id: 'c', text: 'Criou a linguagem Python.',
              porque: 'O Python é de Guido van Rossum, mais de um século depois.' },
            { id: 'd', text: 'Inventou a internet.',
              porque: 'A internet veio muito depois. Ada escreveu os passos de um cálculo para a Máquina Analítica.' },
          ]},
          explanation: 'Os passos que ela escreveu para a Máquina Analítica são considerados o primeiro algoritmo feito para uma máquina.',
        },
        {
          id: 'AP052.5-L1-Q2', type: 'ordering',
          prompt: 'Ordene estes momentos da história das linguagens, do mais antigo ao mais recente.',
          data: { items: [
            { id: 'a', text: 'Ada Lovelace escreve os passos para a Máquina Analítica', order: 1 },
            { id: 'b', text: 'O ENIAC é programado ligando cabos e virando chaves', order: 2 },
            { id: 'c', text: 'A equipe de John Backus lança o Fortran', order: 3 },
            { id: 'd', text: 'Dennis Ritchie cria o C para escrever o Unix', order: 4 },
            { id: 'e', text: 'O MIT lança o Scratch, de blocos encaixáveis', order: 5 },
          ]},
          explanation: 'Engrenagens, cabos, alto nível, sistemas operacionais e, por fim, blocos para quem está começando.',
        },
        {
          id: 'AP052.5-L1-Q3', type: 'matching',
          prompt: 'Ligue cada pessoa à contribuição dela.',
          data: { pairs: [
            { left: 'Grace Hopper', right: 'Um dos primeiros compiladores' },
            { left: 'John Backus', right: 'O Fortran' },
            { left: 'Dennis Ritchie', right: 'A linguagem C' },
            { left: 'Guido van Rossum', right: 'O Python' },
          ]},
          explanation: 'Compilador, primeira linguagem de alto nível usada em larga escala, a linguagem do Unix, e a linguagem pensada para ser fácil de ler.',
        },
        {
          id: 'AP052.5-L1-Q4', type: 'multiple_choice',
          prompt: 'Para que o Fortran foi criado?',
          data: { options: [
            { id: 'a', text: 'Para cálculos de ciência e engenharia.', correct: true },
            { id: 'b', text: 'Para dar movimento às páginas da web.',
              porque: 'Esse é o JavaScript, criado décadas depois, quando a web já existia.' },
            { id: 'c', text: 'Para crianças programarem encaixando blocos coloridos na tela.',
              porque: 'Esse é o Scratch. O Fortran nasceu para cálculos científicos.' },
            { id: 'd', text: 'Para os programas de bancos e empresas.',
              porque: 'Esse foi o objetivo do COBOL. O Fortran era de ciência e engenharia.' },
          ]},
          explanation: 'Fortran vem de "FORmula TRANslation": traduzir fórmulas para a máquina.',
        },
        {
          id: 'AP052.5-L1-Q5', type: 'true_false',
          prompt: 'A linguagem Lua, usada em muitos jogos, foi criada no Brasil.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o Lua nasceu na PUC do Rio de Janeiro e é usado no mundo todo.' },
          ]},
          explanation: 'O Lua é uma das linguagens brasileiras mais conhecidas fora do país.',
        },
        {
          id: 'AP052.5-L1-Q6', type: 'true_false',
          prompt: 'A palavra bug foi inventada no dia em que acharam a mariposa no Mark II.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: bug já era usada para defeito antes disso. A mariposa ajudou a palavra a ficar famosa na computação.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O caderno dizia "primeiro caso real de inseto encontrado": a graça era justamente que a palavra já existia.',
        },
        {
          id: 'AP052.5-L1-Q7', type: 'multiple_choice',
          prompt: 'Qual linguagem foi criada para estudantes de qualquer curso aprenderem a programar e chegou aos primeiros computadores pessoais?',
          data: { options: [
            { id: 'a', text: 'BASIC', correct: true },
            { id: 'b', text: 'Assembly',
              porque: 'O Assembly é de baixo nível e difícil. O BASIC foi feito para iniciantes.' },
            { id: 'c', text: 'Lisp',
              porque: 'O Lisp nasceu ligado às pesquisas de inteligência artificial.' },
            { id: 'd', text: 'C',
              porque: 'O C foi criado para escrever o sistema operacional Unix.' },
          ]},
          explanation: 'O BASIC foi a primeira linguagem de muita gente nos computadores pessoais.',
        },
        {
          id: 'AP052.5-L1-Q8', type: 'scenario',
          prompt: 'Um site diz que o Python foi criado em 1975 e não cita autor nem fonte. O que fazer na pesquisa?',
          data: { scenarios: [
            { id: 'a', text: 'Conferir em páginas que digam quem escreveu e de onde tiraram a data.', correct: true },
            { id: 'b', text: 'Usar a data, porque está escrita num site.',
              porque: 'Estar num site não prova nada. Data e nome são o que mais circula errado.' },
            { id: 'c', text: 'Escolher a data que parecer mais bonita no relatório.',
              porque: 'Relatório se escreve com o que a fonte confiável diz, e não com o que fica bonito.' },
            { id: 'd', text: 'Deixar o Python de fora do relatório.',
              porque: 'Não precisa: basta achar a data em fonte confiável. O Python saiu em 1991.' },
          ]},
          explanation: 'Página sem autor e sem fonte não basta. O Python foi lançado em 1991.',
        },
      ],
    },
    {
      code: 'AP052.5-L2',
      title: 'Pesquisando a história das linguagens',
      type: 'lab',
      content: '',
      requirementCodes: ['AP052-1.1'],
      labType: 'pesquisa_das_linguagens',
    },
    {
      code: 'AP052.5-L3',
      title: 'Escrevendo o relatório da pesquisa',
      type: 'lab',
      content: '',
      requirementCodes: ['AP052-1.1'],
      labType: 'relatorio_das_linguagens',
    },
  ],
};
