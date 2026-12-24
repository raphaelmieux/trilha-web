import type { Module } from '../../types';

/*
 * AP052 módulo 2 — quem leva o código fonte até o código de máquina: o
 * compilador (3.3) e o interpretador (3.4), e as três palavras que saem deles —
 * linguagem compilada (3.14), interpretada (3.16) e de script (3.15).
 *
 * A comparação é a do tradutor de livro e a do intérprete de palestra, porque
 * é a diferença que se vê: um traduz tudo antes e entrega pronto, o outro
 * traduz frase a frase enquanto se fala. A segunda lição diz o que muda para
 * quem escreve e para quem recebe o programa, e conta a verdade incômoda: a
 * mesma linguagem pode ter compilador e interpretador, e "compilada" quer dizer
 * "do jeito que ela costuma ser usada".
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Alguém precisa traduzir</h2>
<p class="mb-3">O processador só executa código de máquina, e quase ninguém
escreve código de máquina. Entre o texto que a pessoa escreve e o processador
existe sempre um programa tradutor. São dois jeitos de traduzir, e cada um tem
um nome.</p>

<h3 class="font-bold mt-4 mb-2">O compilador traduz tudo antes</h3>
<p class="mb-3">O <strong>compilador</strong> lê o código fonte inteiro,
confere se ele obedece à sintaxe e traduz tudo de uma vez para código de
máquina. O resultado é um arquivo novo, o <strong>executável</strong> — no
Windows, aquele que termina em <code>.exe</code>. A partir daí, o executável
roda sozinho, sem o compilador e sem o código fonte.</p>
<p class="mb-3">É como traduzir um livro inteiro antes de entregá-lo: dá
trabalho no começo, mas quem recebe lê direto, na língua dele, quantas vezes
quiser. Se houver erro de sintaxe em qualquer página, o compilador avisa
antes, e nenhum executável sai.</p>

<h3 class="font-bold mt-4 mb-2">O interpretador traduz enquanto executa</h3>
<p class="mb-3">O <strong>interpretador</strong> não gera arquivo nenhum. Ele
lê o código fonte e executa as instruções aos poucos, uma depois da outra,
toda vez que o programa roda. Para rodar, o interpretador precisa estar
instalado no computador.</p>
<p class="mb-3">É como o intérprete de uma palestra, que traduz frase por
frase enquanto o palestrante fala. Se a frase 30 estiver errada, as 29
anteriores já foram ditas: o erro aparece quando a linha é alcançada, e não
antes.</p>

<h3 class="font-bold mt-4 mb-2">O que cada um ganha</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>O programa compilado costuma <strong>rodar mais rápido</strong>, porque a
tradução já foi feita.</li>
<li>O interpretado mostra o resultado <strong>na hora</strong>: escreveu,
mandou rodar, viu. É ótimo para aprender e para testar.</li>
<li>O compilador acha os erros de sintaxe <strong>antes</strong> de qualquer
linha rodar; o interpretador só acha o erro quando chega nele.</li>
</ul>
<p class="mb-3">Na prática, muitas linguagens misturam os dois. O Java é
compilado para um código intermediário, que depois é executado por um programa
chamado máquina virtual. O Python faz parecido por dentro, sem você perceber.
Os dois nomes descrevem o jeito de traduzir, e uma linguagem pode ter mais de
um tradutor.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> o compilador traduz o
programa inteiro antes e gera um executável. O interpretador traduz e executa
aos poucos, toda vez que o programa roda.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Do tradutor ao nome da linguagem</h2>
<p class="mb-3">Cada linguagem costuma ser usada com um tipo de tradutor, e é
daí que vem o nome que ela recebe.</p>

<h3 class="font-bold mt-4 mb-2">Linguagem compilada</h3>
<p class="mb-3"><strong>Linguagem compilada</strong> é a que normalmente passa
por um compilador antes de rodar: C, C++, Go e Rust são exemplos. Quem
escreve compila, e o que se entrega a outras pessoas é o executável. Quem
recebe não precisa instalar compilador nenhum — mas o executável feito para o
Windows não abre no celular, e é preciso compilar de novo para cada tipo de
computador.</p>

<h3 class="font-bold mt-4 mb-2">Linguagem interpretada</h3>
<p class="mb-3"><strong>Linguagem interpretada</strong> é a que normalmente
roda por meio de um interpretador: Python, JavaScript, PHP e Ruby são
exemplos. O que se entrega é o próprio código fonte, e quem recebe precisa ter
o interpretador instalado — o JavaScript, por exemplo, roda no interpretador
que vem dentro de todo navegador. Em troca, o mesmo arquivo serve em qualquer
computador que tenha o interpretador.</p>
<p class="mb-3">"Compilada" e "interpretada" dizem como a linguagem
<em>costuma</em> ser usada, e não uma lei: existe interpretador de C e existe
compilador de Python. Quando alguém diz que Python é interpretada, quer dizer
que o jeito comum de rodar Python é por um interpretador.</p>

<h3 class="font-bold mt-4 mb-2">Linguagem de script</h3>
<p class="mb-3"><em>Script</em> quer dizer roteiro, como o roteiro de uma peça
de teatro. <strong>Linguagem de script</strong> é uma linguagem, quase sempre
interpretada, feita para escrever roteiros curtos que automatizam tarefas e
comandam outros programas.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>O <strong>bash</strong>, do terminal do Linux, roda um roteiro que copia
as fichas do clube para a pasta de backup toda noite.</li>
<li>O <strong>JavaScript</strong> numa página faz o formulário avisar que o
e-mail ficou sem o @.</li>
<li>O <strong>Python</strong> renomeia de uma vez as cem fotos do
acampamento.</li>
<li>O <strong>Lua</strong> comanda o que os personagens fazem dentro de muitos
jogos.</li>
</ul>
<p class="mb-3">Um script não costuma ser um programa grande com janelas e
menus: é a receita de uma tarefa que alguém faria à mão, repetida pelo
computador sempre que for preciso.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> a linguagem compilada entrega
um executável; a interpretada entrega o código fonte e precisa do
interpretador; a de script escreve roteiros curtos que automatizam tarefas e
comandam outros programas.</p>
</div>
`;

export const modulo2: Module = {
  code: 'AP052.2',
  title: 'Quem traduz o programa',
  description: 'Compiladores e interpretadores, e o que eles fazem de uma linguagem compilada, interpretada ou de script.',
  lessons: [
    {
      code: 'AP052.2-L1',
      title: 'Compiladores e interpretadores',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP052-3.3', 'AP052-3.4'],
      perguntas: 4,
      questions: [
        {
          id: 'AP052.2-L1-Q1', type: 'multiple_choice',
          prompt: 'O que faz um compilador?',
          data: { options: [
            { id: 'a', text: 'Traduz o programa inteiro antes e gera um executável.', correct: true },
            { id: 'b', text: 'Executa o código fonte linha por linha, enquanto o programa roda.',
              porque: 'Esse é o interpretador. O compilador traduz tudo antes, de uma vez.' },
            { id: 'c', text: 'Junta vários arquivos num só para ocupar menos espaço.',
              porque: 'Isso é compactar. O compilador traduz o código fonte para código de máquina.' },
            { id: 'd', text: 'Corrige a lógica do programa sozinho.',
              porque: 'O compilador acha erro de sintaxe, mas não conserta a lógica: se o programa conta a coisa errada, continua contando.' },
          ]},
          explanation: 'Compilar é traduzir tudo antes. O executável que sai roda sem o compilador.',
        },
        {
          id: 'AP052.2-L1-Q2', type: 'multiple_choice',
          prompt: 'O que faz um interpretador?',
          data: { options: [
            { id: 'a', text: 'Lê e executa o código fonte aos poucos, cada vez que o programa roda.', correct: true },
            { id: 'b', text: 'Gera um arquivo .exe para distribuir.',
              porque: 'Gerar executável é o trabalho do compilador. O interpretador não gera arquivo nenhum.' },
            { id: 'c', text: 'Traduz o programa para outra língua humana, como o inglês.',
              porque: 'O interpretador traduz para a máquina, e não para pessoas.' },
            { id: 'd', text: 'Desenha a tela do programa.',
              porque: 'Desenhar a tela é coisa do próprio programa. O interpretador é quem o executa.' },
          ]},
          explanation: 'O interpretador é como o intérprete de uma palestra: traduz frase por frase, enquanto se fala.',
        },
        {
          id: 'AP052.2-L1-Q3', type: 'scenario',
          prompt: 'O programa da Ana tem um erro de sintaxe na linha 30. Ela usa um interpretador. O que acontece ao rodar?',
          data: { scenarios: [
            { id: 'a', text: 'As linhas antes da 30 rodam, e o erro aparece ao chegar nela.', correct: true },
            { id: 'b', text: 'Nada roda: o erro aparece antes de qualquer linha.',
              porque: 'É o que faria um compilador, que confere tudo antes. O interpretador só acha o erro quando chega nele.' },
            { id: 'c', text: 'O interpretador pula a linha 30 e termina o programa.',
              porque: 'Ele não pula linha com erro: para ali e avisa.' },
            { id: 'd', text: 'O computador desliga.',
              porque: 'Um erro de sintaxe para o programa, e não o computador.' },
          ]},
          explanation: 'O interpretador traduz e executa aos poucos, então o erro só aparece quando a linha é alcançada.',
        },
        {
          id: 'AP052.2-L1-Q4', type: 'true_false',
          prompt: 'Um programa compilado precisa do compilador instalado para rodar no computador de quem o recebe.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o executável já é código de máquina e roda sozinho, sem o compilador.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Quem precisa do compilador é quem escreve. Quem recebe o executável só o abre.',
        },
        {
          id: 'AP052.2-L1-Q5', type: 'matching',
          prompt: 'Ligue cada comparação ao tradutor que ela descreve.',
          data: { pairs: [
            { left: 'O tradutor que entrega o livro inteiro traduzido', right: 'Compilador' },
            { left: 'O intérprete que traduz a palestra frase por frase', right: 'Interpretador' },
          ]},
          explanation: 'Um traduz tudo antes; o outro, enquanto se fala.',
        },
        {
          id: 'AP052.2-L1-Q6', type: 'multiple_choice',
          prompt: 'Qual destas é uma vantagem de usar um interpretador para aprender?',
          data: { options: [
            { id: 'a', text: 'Ver o resultado logo depois de escrever.', correct: true },
            { id: 'b', text: 'O programa sempre roda mais rápido do que compilado.',
              porque: 'Em geral é o contrário: o compilado costuma ser mais rápido, porque a tradução já foi feita.' },
            { id: 'c', text: 'Não ter erro de sintaxe nunca, porque o interpretador aceita qualquer texto e adivinha o resto.',
              porque: 'O interpretador também recusa erro de sintaxe. Ele só o encontra mais tarde.' },
            { id: 'd', text: 'Não precisar instalar nada.',
              porque: 'O interpretador precisa estar instalado para o programa rodar.' },
          ]},
          explanation: 'Escreveu, mandou rodar, viu: é por isso que tanta gente começa por uma linguagem interpretada.',
        },
        {
          id: 'AP052.2-L1-Q7', type: 'true_false',
          prompt: 'Uma mesma linguagem pode ter compilador e interpretador.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: os nomes descrevem o jeito de traduzir, e o Java, por exemplo, compila para um código intermediário que depois é executado.' },
          ]},
          explanation: 'Compilar e interpretar são jeitos de traduzir, e muitas linguagens misturam os dois.',
        },
      ],
    },
    {
      code: 'AP052.2-L2',
      title: 'Linguagem compilada, interpretada e de script',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP052-3.14', 'AP052-3.16', 'AP052-3.15'],
      perguntas: 5,
      questions: [
        {
          id: 'AP052.2-L2-Q1', type: 'multiple_choice',
          prompt: 'O que se entrega a quem vai usar um programa escrito numa linguagem compilada?',
          data: { options: [
            { id: 'a', text: 'O executável.', correct: true },
            { id: 'b', text: 'O código fonte, para a pessoa compilar em casa.',
              porque: 'É possível, mas não é o comum. Quem escreve compila e entrega o executável pronto.' },
            { id: 'c', text: 'O interpretador da linguagem, junto com o código fonte e um manual de instalação.',
              porque: 'Linguagem compilada não precisa de interpretador para rodar: o executável já é código de máquina.' },
            { id: 'd', text: 'Uma foto da tela do programa.',
              porque: 'Uma foto não roda. O que se entrega é o executável.' },
          ]},
          explanation: 'Na linguagem compilada, quem escreve compila; quem recebe só abre o executável.',
        },
        {
          id: 'AP052.2-L2-Q2', type: 'multiple_choice',
          prompt: 'O que precisa estar no computador de quem vai rodar um programa em Python?',
          data: { options: [
            { id: 'a', text: 'O interpretador do Python.', correct: true },
            { id: 'b', text: 'Um compilador de C.',
              porque: 'C é outra linguagem. O Python roda pelo interpretador dele.' },
            { id: 'c', text: 'Nada, porque o Python vem dentro do processador.',
              porque: 'O processador só entende código de máquina. Quem lê o Python é o interpretador.' },
            { id: 'd', text: 'Uma conexão com a internet.',
              porque: 'O programa pode rodar sem internet; o que ele precisa é do interpretador.' },
          ]},
          explanation: 'Na linguagem interpretada, o código fonte vai junto, e o interpretador o executa.',
        },
        {
          id: 'AP052.2-L2-Q3', type: 'matching',
          prompt: 'Ligue cada linguagem ao jeito como ela costuma ser usada.',
          data: { pairs: [
            { left: 'C', right: 'Compilada' },
            { left: 'Python', right: 'Interpretada' },
            { left: 'Bash', right: 'De script' },
          ]},
          explanation: 'C costuma ser compilada, Python interpretada, e o bash escreve roteiros que automatizam tarefas no terminal.',
        },
        {
          id: 'AP052.2-L2-Q4', type: 'multiple_choice',
          prompt: 'O que é uma linguagem de script?',
          data: { options: [
            { id: 'a', text: 'Uma linguagem de roteiros curtos que automatizam tarefas.', correct: true },
            { id: 'b', text: 'Uma linguagem que só serve para escrever peças de teatro.',
              porque: 'Script quer dizer roteiro, mas o roteiro aqui é de tarefas para o computador.' },
            { id: 'c', text: 'Qualquer linguagem compilada que gera um executável grande, com janelas e menus.',
              porque: 'Script costuma ser interpretado e curto: a receita de uma tarefa, e não um programa grande.' },
            { id: 'd', text: 'A linguagem do código de máquina.',
              porque: 'Código de máquina é binário. Script é escrito por pessoas, num roteiro legível.' },
          ]},
          explanation: 'Copiar as fichas toda noite, renomear cem fotos: o script faz pelo computador o que alguém faria à mão.',
        },
        {
          id: 'AP052.2-L2-Q5', type: 'scenario',
          prompt: 'O secretário do clube copia as fichas para a pasta de backup toda noite, à mão. O que resolve isso melhor?',
          data: { scenarios: [
            { id: 'a', text: 'Um script que faz a cópia sozinho.', correct: true },
            { id: 'b', text: 'Escrever um programa compilado enorme, com janelas e menus.',
              porque: 'Para repetir uma tarefa simples, um roteiro curto basta, e é exatamente o que um script é.' },
            { id: 'c', text: 'Imprimir as fichas e guardar numa gaveta.',
              porque: 'Isso não é backup de arquivo e não tira o trabalho manual de ninguém.' },
            { id: 'd', text: 'Deixar de fazer backup.',
              porque: 'Sem backup, perder o computador é perder as fichas. O script tira o trabalho e mantém a cópia.' },
          ]},
          explanation: 'Tarefa repetida, sempre igual, é o que a linguagem de script existe para automatizar.',
        },
        {
          id: 'AP052.2-L2-Q6', type: 'true_false',
          prompt: 'O executável compilado para Windows abre em qualquer celular.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: o executável é código de máquina de um tipo de computador, e para outro é preciso compilar de novo.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'A linguagem compilada precisa ser compilada de novo para cada tipo de computador.',
        },
        {
          id: 'AP052.2-L2-Q7', type: 'true_false',
          prompt: 'O JavaScript de uma página roda no interpretador que vem dentro do navegador.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: todo navegador traz um interpretador de JavaScript, e é por isso que a página não pede instalação nenhuma.' },
          ]},
          explanation: 'Quem abre a página já tem o interpretador: ele veio com o navegador.',
        },
        {
          id: 'AP052.2-L2-Q8', type: 'multiple_choice',
          prompt: 'Quando alguém diz que "Python é interpretada", o que quer dizer?',
          data: { options: [
            { id: 'a', text: 'Que o jeito comum de rodar Python é por um interpretador.', correct: true },
            { id: 'b', text: 'Que é impossível existir um compilador de Python.',
              porque: 'Existe. "Interpretada" diz como a linguagem costuma ser usada, e não uma lei.' },
            { id: 'c', text: 'Que o Python traduz os programas para o português.',
              porque: 'O interpretador traduz para a máquina, e não para uma língua humana.' },
            { id: 'd', text: 'Que o Python só funciona dentro do navegador.',
              porque: 'Quem roda no navegador é o JavaScript. O Python tem o interpretador dele, instalado no computador.' },
          ]},
          explanation: 'Compilada e interpretada descrevem o costume. Existe interpretador de C e compilador de Python.',
        },
      ],
    },
  ],
};
