import type { Module } from '../../types';

/*
 * AP049 módulo 2 — os estudos de programação.
 *
 * Requisito 3, os quatro jeitos de organizar um programa, com dois termos do
 * requisito 4 que eles usam: o fluxograma, que é como a programação
 * estruturada se desenha, e o escopo, que é a primeira coisa que a
 * programação funcional pede para levar a sério.
 *
 * Os quatro são cobrados pela diferença, e não pela definição decorada: o
 * mesmo problema do clube — a lista de presença — aparece nos quatro, para que
 * o que muda de um para o outro seja o jeito, e não o assunto.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Fluxograma</h2>
<p class="mb-3"><strong>Fluxograma</strong> é um desenho dos passos de um
algoritmo, com formas que dizem o tipo de cada passo e setas que dizem a ordem.
Ele serve para pensar antes de programar e para mostrar a outra pessoa como o
programa vai funcionar, sem que ela precise ler código.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>oval</strong>: o início e o fim;</li>
<li><strong>retângulo</strong>: um passo que faz alguma coisa — somar, guardar;</li>
<li><strong>losango</strong>: uma pergunta de sim ou não, com uma seta para cada
resposta;</li>
<li><strong>paralelogramo</strong>: entrada ou saída — ler o que foi digitado,
mostrar o resultado;</li>
<li><strong>setas</strong>: para onde se vai depois de cada passo.</li>
</ul>
<p class="mb-3">A chamada da unidade, desenhada: começa (oval), lê o nome
(paralelogramo), pergunta "está presente?" (losango); se sim, soma 1 aos
presentes (retângulo); depois pergunta "tem mais alguém?" (losango) e, se tiver,
volta ao nome; se não, mostra o total (paralelogramo) e termina (oval).</p>

<h3 class="font-bold mt-4 mb-2">Programação estruturada</h3>
<p class="mb-3"><strong>Programação estruturada</strong> é escrever o programa
usando só três estruturas, encaixadas umas nas outras:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>sequência</strong>: um passo depois do outro;</li>
<li><strong>decisão</strong>: fazer uma coisa ou outra, conforme uma condição
(o <code>if</code>);</li>
<li><strong>repetição</strong>: repetir enquanto uma condição valer (o
<code>while</code> e o <code>for</code>).</li>
</ul>
<p class="mb-3">Ela nasceu contra o costume de pular de um ponto qualquer do
programa para outro com o comando <code>goto</code>, que deixava o caminho do
programa impossível de seguir. Em 1966, dois matemáticos mostraram que qualquer
programa pode ser escrito só com as três estruturas, e daí em diante elas
viraram regra.</p>
<p class="mb-3">O fluxograma da chamada tem exatamente as três: os passos em
sequência, o losango do "está presente?" e a volta do "tem mais alguém?". Um
programa estruturado entra por cima e sai por baixo de cada bloco, e por isso se
lê de cima para baixo.</p>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Escopo</h2>
<p class="mb-3"><strong>Escopo</strong> é a parte do programa em que um nome
existe. Uma variável criada dentro de uma função só existe lá dentro: é
<strong>local</strong>. Uma criada fora de todas as funções vale no programa
inteiro: é <strong>global</strong>.</p>
<pre class="p-3 rounded mb-3 text-sm overflow-x-auto" style="background: var(--color-bg-input)">
def contar(chamada):
    presentes = 0
    for nome in chamada:
        presentes = presentes + 1
    return presentes

print(contar(["Ana", "Bia"]))   # 2
print(presentes)                # erro: presentes não existe aqui
</pre>
<p class="mb-3">A última linha dá erro porque <code>presentes</code> nasceu
dentro de <code>contar</code> e deixou de existir quando a função terminou. Isso
é bom: duas funções podem ter uma variável chamada <code>total</code> sem uma
estragar a da outra.</p>
<p class="mb-3">Variável global demais é um risco. Qualquer parte do programa
pode mudá-la, e quando o valor sai errado não há como saber quem mudou.</p>

<h3 class="font-bold mt-4 mb-2">Programação funcional</h3>
<p class="mb-3"><strong>Programação funcional</strong> é escrever o programa
como uma combinação de funções, no sentido da matemática: a função recebe
valores e devolve um resultado, e só isso. Três ideias a separam das outras:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>função pura</strong>: com a mesma entrada, devolve sempre a mesma
saída, e não mexe em nada fora dela — não muda variável global, não grava
arquivo;</li>
<li><strong>imutabilidade</strong>: em vez de mudar uma lista, cria-se uma lista
nova com a mudança;</li>
<li><strong>função como valor</strong>: uma função pode ser passada para outra,
como se passa um número.</li>
</ul>
<p class="mb-3">Contar os presentes, no estilo funcional, é dar à lista uma
função que diz quem fica: <code>len(list(filter(esta_presente, chamada)))</code>.
Nada é mudado no caminho; cada passo devolve um valor novo.</p>
<p class="mb-3">Haskell e Lisp são linguagens funcionais. Python e JavaScript
permitem esse estilo, misturado a outros.</p>
<p class="mb-3">Escopo e programação funcional andam juntos: a função pura só
olha o que recebeu e as variáveis do próprio escopo, e é isso que deixa testá-la
sozinha.</p>
`;

const conteudo_L3 = `
<h2 class="text-xl font-bold mb-3">Programação orientada a objetos</h2>
<p class="mb-3"><strong>Programação orientada a objetos</strong> organiza o
programa em <strong>objetos</strong>: cada um junta os dados de uma coisa e o que
essa coisa sabe fazer. O desbravador do cadastro é um objeto, com
<strong>atributos</strong> (nome, unidade, data de nascimento) e
<strong>métodos</strong> (calcular a idade, trocar de unidade).</p>
<p class="mb-3">A <strong>classe</strong> é o molde. A classe Desbravador diz que
todo desbravador tem nome e unidade; a Ana e a Bia são dois objetos feitos desse
molde, cada uma com os seus valores.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>encapsulamento</strong>: o objeto esconde como faz as coisas por
dentro, e quem usa só chama o método;</li>
<li><strong>herança</strong>: uma classe nova aproveita outra — o Conselheiro é
um Membro, com alguma coisa a mais;</li>
<li><strong>polimorfismo</strong>: o mesmo pedido, feito a objetos diferentes,
dá respostas diferentes — "apresente-se" faz o desbravador dizer a unidade e o
conselheiro dizer a classe que dá.</li>
</ul>
<p class="mb-3">Java, C# e Python são linguagens orientadas a objetos.</p>

<h3 class="font-bold mt-4 mb-2">Programação orientada a eventos</h3>
<p class="mb-3"><strong>Programação orientada a eventos</strong> organiza o
programa em respostas: ele fica esperando alguma coisa acontecer — um clique, uma
tecla, uma mensagem que chegou, um horário — e roda o pedaço de código ligado
àquele acontecimento. Esse pedaço se chama <strong>tratador do evento</strong>.</p>
<p class="mb-3">É assim que quase todo programa com tela funciona. A lista de
presença no celular não roda de cima para baixo e termina: ela abre, espera, e
quando alguém toca em "presente" ao lado de um nome, marca aquele nome. Quem
decide a ordem é quem usa, e não quem escreveu.</p>
<p class="mb-3">No Scratch cada pilha começa por um bloco amarelo da gaveta
Eventos: a pilha espera, e só roda quando o evento acontece.</p>

<h3 class="font-bold mt-4 mb-2">Um não exclui o outro</h3>
<p class="mb-3">Os quatro estudos não são times rivais. Um aplicativo de verdade
costuma ter um pouco de cada: objetos para organizar os dados, eventos para
responder à tela, funções puras para os cálculos e, dentro de cada função,
sequência, decisão e repetição.</p>
`;

export const modulo2: Module = {
  code: 'AP049.2',
  title: 'Os estudos de programação',
  description: 'Programação estruturada, funcional, orientada a objetos e orientada a eventos, com o fluxograma e o escopo que elas usam.',
  lessons: [
    {
      code: 'AP049.2-L1',
      title: 'Fluxograma e programação estruturada',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP049-4.3', 'AP049-3.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.2-L1-Q1', type: 'matching',
          prompt: 'Ligue cada forma do fluxograma ao que ela marca.',
          data: { pairs: [
            { left: 'Oval', right: 'O início e o fim' },
            { left: 'Retângulo', right: 'Um passo que faz alguma coisa' },
            { left: 'Losango', right: 'Uma pergunta de sim ou não' },
            { left: 'Paralelogramo', right: 'Ler um dado ou mostrar um resultado' },
          ]},
          explanation: 'A forma diz o tipo do passo, e a seta diz para onde se vai depois.',
        },
        {
          id: 'AP049.2-L1-Q2', type: 'scenario',
          prompt: 'No fluxograma da chamada, que forma tem o passo "está presente?"?',
          data: { scenarios: [
            { id: 'a', text: 'Losango, com uma seta para o sim e outra para o não.', correct: true },
            { id: 'b', text: 'Retângulo.', porque: 'O retângulo faz alguma coisa. Aqui se pergunta, e a resposta escolhe o caminho.' },
            { id: 'c', text: 'Oval.', porque: 'O oval é só o começo e o fim.' },
            { id: 'd', text: 'Paralelogramo.', porque: 'O paralelogramo lê ou mostra. A pergunta de sim ou não é o losango.' },
          ]},
          explanation: 'Toda pergunta com dois caminhos é um losango.',
        },
        {
          id: 'AP049.2-L1-Q3', type: 'multiple_choice',
          prompt: 'Quais são as três estruturas da programação estruturada?',
          data: { options: [
            { id: 'a', text: 'Sequência, decisão e repetição.', correct: true },
            { id: 'b', text: 'Classe, objeto e método.', porque: 'Essas são peças da orientação a objetos.' },
            { id: 'c', text: 'Entrada, base de dados e saída.', porque: 'Isso descreve o que um programa recebe e entrega, e não como ele se organiza.' },
            { id: 'd', text: 'Evento, tratador e espera.', porque: 'Essas são da programação orientada a eventos.' },
          ]},
          explanation: 'Um passo depois do outro, escolher um caminho, repetir enquanto valer.',
        },
        {
          id: 'AP049.2-L1-Q4', type: 'multiple_choice',
          prompt: 'Contra o que a programação estruturada nasceu?',
          data: { options: [
            { id: 'a', text: 'Contra pular de um ponto qualquer para outro com goto.', correct: true },
            { id: 'b', text: 'Contra usar variáveis.', porque: 'Programa estruturado usa variáveis normalmente.' },
            { id: 'c', text: 'Contra escrever funções.', porque: 'Funções são bem-vindas: cada uma é um bloco com entrada e saída.' },
            { id: 'd', text: 'Contra o computador binário.', porque: 'A questão é como se organiza o programa, e não como a máquina guarda os dados.' },
          ]},
          explanation: 'Com goto o caminho do programa virava um emaranhado que ninguém conseguia seguir.',
        },
        {
          id: 'AP049.2-L1-Q5', type: 'true_false',
          prompt: 'Qualquer programa pode ser escrito usando só sequência, decisão e repetição.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: foi isso que se provou nos anos 1960, e é por isso que as três viraram regra.' },
          ]},
          explanation: 'As três estruturas bastam, encaixadas umas nas outras.',
        },
        {
          id: 'AP049.2-L1-Q6', type: 'scenario',
          prompt: 'A Bia vai explicar ao diretor como o programa da chamada funciona, e ele não lê código. O que ela leva?',
          data: { scenarios: [
            { id: 'a', text: 'O fluxograma.', correct: true },
            { id: 'b', text: 'O código fonte impresso.', porque: 'Quem não lê código não vai entender o programa pelo texto dele.' },
            { id: 'c', text: 'O executável.', porque: 'O executável roda o programa, mas não explica como ele funciona.' },
            { id: 'd', text: 'A base de dados.', porque: 'Os dados mostram o que foi guardado, e não os passos do programa.' },
          ]},
          explanation: 'O fluxograma mostra os passos com formas e setas, sem código.',
        },
        {
          id: 'AP049.2-L1-Q7', type: 'ordering',
          prompt: 'Ordene os passos do fluxograma da chamada, do começo ao fim.',
          data: { items: [
            { id: 'a', text: 'Começar', order: 1 },
            { id: 'b', text: 'Ler o nome', order: 2 },
            { id: 'c', text: 'Perguntar se está presente', order: 3 },
            { id: 'd', text: 'Perguntar se tem mais alguém', order: 4 },
            { id: 'e', text: 'Mostrar o total', order: 5 },
          ]},
          explanation: 'A volta do "tem mais alguém?" leva de novo ao nome; quando não tem, o total sai.',
        },
        {
          id: 'AP049.2-L1-Q8', type: 'true_false',
          prompt: 'O fluxograma só serve depois que o programa está pronto.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: ele serve para pensar antes de programar, e é aí que ele economiza mais trabalho.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Desenhar antes deixa ver o caminho errado quando ele ainda é só um rabisco.',
        },
      ],
    },
    {
      code: 'AP049.2-L2',
      title: 'Escopo e programação funcional',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP049-4.2', 'AP049-3.2'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.2-L2-Q1', type: 'scenario',
          prompt: 'A variável presentes foi criada dentro da função contar. O que acontece ao usá-la fora dela?',
          data: { scenarios: [
            { id: 'a', text: 'Dá erro: fora da função ela não existe.', correct: true },
            { id: 'b', text: 'Ela vale zero.', porque: 'Ela não vale nada fora da função: simplesmente não existe ali.' },
            { id: 'c', text: 'Ela tem o último valor que teve lá dentro.', porque: 'Quando a função terminou, a variável local deixou de existir.' },
            { id: 'd', text: 'O programa cria outra igual.', porque: 'Ler um nome que não existe não cria nada: dá erro.' },
          ]},
          explanation: 'Variável local só existe no escopo da função em que nasceu.',
        },
        {
          id: 'AP049.2-L2-Q2', type: 'multiple_choice',
          prompt: 'Por que é bom que cada função tenha as próprias variáveis locais?',
          data: { options: [
            { id: 'a', text: 'Duas funções podem usar o mesmo nome sem uma estragar a outra.', correct: true },
            { id: 'b', text: 'Porque assim o programa fica mais rápido.', porque: 'A vantagem não é de velocidade, e sim de cada função cuidar do que é dela.' },
            { id: 'c', text: 'Porque variável global não existe.', porque: 'Existe, e vale no programa inteiro. O risco é qualquer parte poder mudá-la.' },
            { id: 'd', text: 'Porque o compilador exige.', porque: 'Não é exigência: é organização, que evita que uma função mexa no que é da outra.' },
          ]},
          explanation: 'Escopo separa: o total de uma função não é o total da outra.',
        },
        {
          id: 'AP049.2-L2-Q3', type: 'multiple_choice',
          prompt: 'O que é uma função pura?',
          data: { options: [
            { id: 'a', text: 'A que devolve sempre o mesmo para a mesma entrada, sem mexer fora dela.', correct: true },
            { id: 'b', text: 'A que tem só uma linha.', porque: 'O tamanho não importa. Importa não depender nem mudar nada fora dela.' },
            { id: 'c', text: 'A que imprime o resultado na tela.', porque: 'Imprimir já é mexer fora da função. A pura só devolve.' },
            { id: 'd', text: 'A que não recebe nada.', porque: 'A pura pode receber quantos valores quiser.' },
          ]},
          explanation: 'Mesma entrada, mesma saída, e nada mudado no caminho.',
        },
        {
          id: 'AP049.2-L2-Q4', type: 'scenario',
          prompt: 'Uma função soma os pontos e, de passagem, muda uma variável global com o total. O que ela deixou de ser?',
          data: { scenarios: [
            { id: 'a', text: 'Uma função pura.', correct: true },
            { id: 'b', text: 'Uma função.', porque: 'Continua sendo função. Só deixou de ser pura, porque mexeu fora de si.' },
            { id: 'c', text: 'Um programa estruturado.', porque: 'A estrutura do programa não muda por isso. O que muda é a pureza da função.' },
            { id: 'd', text: 'Um objeto.', porque: 'Ela não era objeto. A questão é ela mudar o que está fora do escopo dela.' },
          ]},
          explanation: 'Mexer numa variável global é efeito colateral, e função pura não tem.',
        },
        {
          id: 'AP049.2-L2-Q5', type: 'true_false',
          prompt: 'Na programação funcional, em vez de mudar uma lista, costuma-se criar uma lista nova com a mudança.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: é a imutabilidade, e é ela que impede uma parte do programa de estragar os dados da outra.' },
          ]},
          explanation: 'Imutabilidade: o valor antigo continua lá, e a mudança vira um valor novo.',
        },
        {
          id: 'AP049.2-L2-Q6', type: 'multiple_choice',
          prompt: 'Qual destas é uma linguagem funcional?',
          data: { options: [
            { id: 'a', text: 'Haskell.', correct: true },
            { id: 'b', text: 'Assembly.', porque: 'Assembly é de baixo nível, instrução por instrução.' },
            { id: 'c', text: 'HTML.', porque: 'HTML marca o conteúdo de uma página. Não é linguagem de programação.' },
            { id: 'd', text: 'C.', porque: 'C é estruturada: sequência, decisão e repetição, com variáveis que mudam.' },
          ]},
          explanation: 'Haskell e Lisp são funcionais; Python e JavaScript permitem o estilo.',
        },
        {
          id: 'AP049.2-L2-Q7', type: 'true_false',
          prompt: 'Na programação funcional, uma função pode ser passada para outra função como valor.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: é o filter, que recebe a função que diz quem fica na lista.' },
          ]},
          explanation: 'Função como valor: passa-se uma função como se passa um número.',
        },
        {
          id: 'AP049.2-L2-Q8', type: 'scenario',
          prompt: 'O total do placar sai errado, e ele é uma variável global que oito partes do programa mudam. Qual é o problema?',
          data: { scenarios: [
            { id: 'a', text: 'Não há como saber qual das oito mudou o valor.', correct: true },
            { id: 'b', text: 'Variável global não guarda número.', porque: 'Guarda. O problema é que qualquer parte pode mudá-la.' },
            { id: 'c', text: 'O computador esquece variáveis globais.', porque: 'Ele não esquece. Ela fica lá, e qualquer um mexe.' },
            { id: 'd', text: 'Faltam variáveis globais.', porque: 'É o contrário: quanto mais partes mexem numa global, mais difícil achar o erro.' },
          ]},
          explanation: 'Quanto maior o escopo de uma variável, mais lugares podem ter estragado o valor.',
        },
      ],
    },
    {
      code: 'AP049.2-L3',
      title: 'Programação orientada a objetos e a eventos',
      type: 'theory',
      content: conteudo_L3,
      requirementCodes: ['AP049-3.3', 'AP049-3.4'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.2-L3-Q1', type: 'multiple_choice',
          prompt: 'Na orientação a objetos, o que é a classe?',
          data: { options: [
            { id: 'a', text: 'O molde de que os objetos são feitos.', correct: true },
            { id: 'b', text: 'Um objeto específico, como a Ana.', porque: 'A Ana é um objeto. A classe é o molde que diz o que todo desbravador tem.' },
            { id: 'c', text: 'Uma variável global.', porque: 'A classe descreve atributos e métodos. Não é uma variável solta.' },
            { id: 'd', text: 'O evento de clique.', porque: 'Clique é evento, da programação orientada a eventos.' },
          ]},
          explanation: 'A classe Desbravador é o molde; a Ana e a Bia são objetos feitos dele.',
        },
        {
          id: 'AP049.2-L3-Q2', type: 'matching',
          prompt: 'No objeto do desbravador, ligue cada coisa ao que ela é.',
          data: { pairs: [
            { left: 'Nome', right: 'Atributo' },
            { left: 'Calcular a idade', right: 'Método' },
            { left: 'Desbravador', right: 'Classe' },
            { left: 'A Ana', right: 'Objeto' },
          ]},
          explanation: 'Atributo é dado, método é o que o objeto faz, classe é o molde, objeto é um feito dele.',
        },
        {
          id: 'AP049.2-L3-Q3', type: 'scenario',
          prompt: 'A classe Conselheiro aproveita tudo o que a classe Membro tem e acrescenta a classe que ele dá. Que ideia é essa?',
          data: { scenarios: [
            { id: 'a', text: 'Herança.', correct: true },
            { id: 'b', text: 'Encapsulamento.', porque: 'Encapsulamento é esconder como o objeto faz as coisas por dentro.' },
            { id: 'c', text: 'Polimorfismo.', porque: 'Polimorfismo é o mesmo pedido dar respostas diferentes em objetos diferentes.' },
            { id: 'd', text: 'Escopo.', porque: 'Escopo é onde um nome existe. Aqui uma classe aproveita outra.' },
          ]},
          explanation: 'O Conselheiro é um Membro com alguma coisa a mais: herança.',
        },
        {
          id: 'AP049.2-L3-Q4', type: 'multiple_choice',
          prompt: 'O que faz um programa orientado a eventos?',
          data: { options: [
            { id: 'a', text: 'Espera algo acontecer e roda o código ligado àquilo.', correct: true },
            { id: 'b', text: 'Roda de cima para baixo e termina.', porque: 'Esse é o programa que não espera nada. O orientado a eventos fica esperando.' },
            { id: 'c', text: 'Só funciona sem tela.', porque: 'É o contrário: quase todo programa com tela é orientado a eventos.' },
            { id: 'd', text: 'Organiza tudo em classes.', porque: 'Isso é orientação a objetos, que pode até vir junto, mas é outra ideia.' },
          ]},
          explanation: 'O clique, a tecla, a mensagem: cada evento dispara o seu tratador.',
        },
        {
          id: 'AP049.2-L3-Q5', type: 'scenario',
          prompt: 'Na lista de presença do celular, quem decide em que ordem os nomes são marcados?',
          data: { scenarios: [
            { id: 'a', text: 'Quem usa, tocando nos nomes.', correct: true },
            { id: 'b', text: 'Quem programou, de cima para baixo.', porque: 'Num programa por eventos o código espera. A ordem vem dos toques de quem usa.' },
            { id: 'c', text: 'O compilador.', porque: 'O compilador traduz o programa antes; ele não decide nada enquanto o programa roda.' },
            { id: 'd', text: 'A base de dados.', porque: 'A base só guarda o que foi marcado.' },
          ]},
          explanation: 'No programa orientado a eventos, a ordem é a dos acontecimentos.',
        },
        {
          id: 'AP049.2-L3-Q6', type: 'true_false',
          prompt: 'Um aplicativo de verdade só pode seguir um dos quatro estudos de programação.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o mesmo aplicativo costuma ter objetos, eventos, funções puras e estruturas, cada um onde serve.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Os quatro não são times rivais: um programa mistura os jeitos.',
        },
        {
          id: 'AP049.2-L3-Q7', type: 'scenario',
          prompt: 'Pede-se a cada membro "apresente-se": o desbravador diz a unidade, o conselheiro diz a classe que dá. Que ideia é essa?',
          data: { scenarios: [
            { id: 'a', text: 'Polimorfismo.', correct: true },
            { id: 'b', text: 'Herança.', porque: 'A herança é o Conselheiro aproveitar o Membro. Aqui o mesmo pedido dá respostas diferentes.' },
            { id: 'c', text: 'Encapsulamento.', porque: 'Encapsulamento é esconder o funcionamento por dentro, e não variar a resposta.' },
            { id: 'd', text: 'Imutabilidade.', porque: 'Imutabilidade é da programação funcional: não mudar o valor, criar outro.' },
          ]},
          explanation: 'O mesmo pedido, objetos diferentes, respostas diferentes.',
        },
        {
          id: 'AP049.2-L3-Q8', type: 'multiple_choice',
          prompt: 'Qual destas coisas é um evento para um programa?',
          data: { options: [
            { id: 'a', text: 'O toque num botão da tela.', correct: true },
            { id: 'b', text: 'O nome de uma variável.', porque: 'O nome de uma variável não acontece: é só uma etiqueta no código.' },
            { id: 'c', text: 'A classe Desbravador.', porque: 'A classe é um molde, da orientação a objetos.' },
            { id: 'd', text: 'Um comentário no código.', porque: 'O comentário é ignorado pelo programa: nada acontece com ele.' },
          ]},
          explanation: 'Evento é algo que acontece: clique, tecla, mensagem, horário.',
        },
      ],
    },
  ],
};
