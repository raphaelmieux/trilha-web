import type { Module } from '../../types';

/*
 * AP052 módulo 1 — o começo do caminho de todo programa: a lógica (2.1), o
 * código fonte em que ela é escrita (3.1), as regras de escrita da linguagem
 * (3.18) e o código de máquina em que o código fonte vira (3.2).
 *
 * A lógica vem primeiro porque ela não depende de linguagem nenhuma: é o que
 * se pensa antes de escrever, e é o que continua igual quando se troca de
 * linguagem. As três palavras da segunda lição são o mesmo programa visto de
 * três lugares — o texto que a pessoa escreve, as regras que esse texto
 * obedece e o que a máquina de fato executa.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">O computador faz exatamente o que se manda</h2>
<p class="mb-3">Peça a um colega de unidade: "monta a barraca". Ele monta,
porque sabe o que fazer sem que ninguém diga cada passo. Peça o mesmo a um
computador e nada acontece. O computador não adivinha, não completa o que
faltou e não entende "do jeito de sempre". Ele segue, um por um, os passos que
alguém escreveu — e só eles.</p>
<p class="mb-3"><strong>Lógica de programação</strong> é organizar o raciocínio
em passos ordenados, claros e sem dupla interpretação, para resolver um
problema de um jeito que uma máquina consiga seguir. É pensar antes de
escrever: o que precisa acontecer primeiro, o que depende do quê, quando parar.</p>

<h3 class="font-bold mt-4 mb-2">Algoritmo: a receita do programa</h3>
<p class="mb-3">A sequência de passos que resolve um problema se chama
<strong>algoritmo</strong>. Uma receita de bolo é um algoritmo; o roteiro para
fazer a chamada da unidade também. Todo algoritmo tem começo, tem fim e não
deixa nenhum passo para a pessoa decidir na hora.</p>
<p class="mb-3">Veja a chamada da unidade escrita como algoritmo:</p>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li>Pegar a lista de membros.</li>
<li>Ler o próximo nome da lista.</li>
<li>Se a pessoa responder "presente", marcar presença; se não, marcar falta.</li>
<li>Se ainda houver nome na lista, voltar ao passo 2.</li>
<li>Contar as presenças e anotar o total.</li>
</ol>

<h3 class="font-bold mt-4 mb-2">As três peças de qualquer lógica</h3>
<p class="mb-3">Por maior que seja o programa, ele é montado com três peças:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Sequência</strong>: um passo depois do outro, na ordem — abrir a
mochila, tirar o cantil, beber a água.</li>
<li><strong>Decisão</strong>: um caminho ou outro, conforme uma condição —
<em>se</em> chover, armar a lona.</li>
<li><strong>Repetição</strong>: o mesmo passo várias vezes — <em>enquanto</em>
houver estaca, bater mais uma.</li>
</ul>
<p class="mb-3">No passo 3 da chamada há uma decisão; no passo 4, uma repetição.
O resto é sequência.</p>

<h3 class="font-bold mt-4 mb-2">A lógica não é de linguagem nenhuma</h3>
<p class="mb-3">A mesma chamada pode ser escrita em Scratch, em Python, em
JavaScript ou num papel. O que muda de uma para outra são as palavras e os
sinais; a lógica — pegar, ler, decidir, repetir, contar — é a mesma. Por isso
quem aprendeu lógica numa linguagem aprende a segunda muito mais rápido: só
precisa descobrir como ela escreve o que ele já sabe pensar.</p>
<p class="mb-3">Antes de escrever na linguagem, muita gente rascunha a lógica
em português simples, um passo por linha, como a lista acima. Esse rascunho se
chama <strong>pseudocódigo</strong>. Outra forma é o desenho de caixas ligadas
por setas, o <strong>fluxograma</strong>.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> lógica de programação é
pensar o problema em passos ordenados e sem ambiguidade. Algoritmo é a lista
desses passos. Sequência, decisão e repetição são as três peças com que todo
programa é montado.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O mesmo programa, visto de três lugares</h2>
<p class="mb-3">Pense no programa que soma as presenças da unidade. Ele existe
em três formas: o texto que uma pessoa escreveu, as regras que esse texto
precisa obedecer e o que o processador de fato executa.</p>

<h3 class="font-bold mt-4 mb-2">Código fonte: o que a pessoa escreve</h3>
<p class="mb-3"><strong>Código fonte</strong> é o texto do programa, escrito
por pessoas numa linguagem de programação. Ele é legível: quem conhece a
linguagem abre o arquivo e entende o que o programa faz. Em Python, a soma das
presenças poderia ser assim:</p>
<pre class="p-3 rounded-lg mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.35)"><code>presentes = 0
for resposta in respostas:
    if resposta == "presente":
        presentes = presentes + 1
print("Presentes:", presentes)</code></pre>
<p class="mb-3">O código fonte fica guardado em arquivos de texto comuns, com a
extensão da linguagem: <code>.py</code> para Python, <code>.c</code> para C,
<code>.js</code> para JavaScript. É ele que se corrige, se melhora e se mostra
para outra pessoa entender.</p>

<h3 class="font-bold mt-4 mb-2">Sintaxe: as regras de escrita</h3>
<p class="mb-3">Toda linguagem de programação tem regras de escrita, como a
língua portuguesa tem as dela. Essas regras são a <strong>sintaxe</strong>:
que palavras a linguagem reconhece, onde vão os parênteses, as aspas, os
dois-pontos e os espaços.</p>
<p class="mb-3">Cada linguagem tem a sua. Para escrever "Oi" na tela:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>em Python: <code>print("Oi")</code></li>
<li>em JavaScript: <code>console.log("Oi")</code></li>
<li>em C: <code>printf("Oi\\n");</code> — com ponto e vírgula no fim.</li>
</ul>
<p class="mb-3">Quem quebra uma regra comete um <strong>erro de sintaxe</strong>,
e o programa nem começa: esquecer de fechar as aspas, trocar os dois-pontos por
ponto, escrever <code>pirnt</code>. É diferente do erro de lógica, em que o
programa roda até o fim e entrega a resposta errada — por exemplo, contar quem
faltou no lugar de quem veio. A sintaxe certa garante que o computador entende
o texto; só a lógica certa garante que ele faz o que se queria.</p>

<h3 class="font-bold mt-4 mb-2">Código de máquina: o que o processador executa</h3>
<p class="mb-3">O processador não entende Python, nem C, nem português. Ele
entende instruções muito simples — somar dois números, copiar um valor de um
lugar para outro, pular para outra instrução — escritas em
<strong>código binário</strong>, só com zeros e uns. Esse conjunto de
instruções é o <strong>código de máquina</strong>.</p>
<p class="mb-3">Cada família de processador tem o seu código de máquina. O do
computador de mesa costuma ser diferente do do celular, e é por isso que um
programa preparado para um não abre no outro sem ser preparado de novo.</p>
<p class="mb-3">Quase ninguém escreve código de máquina à mão: uma única linha
de Python pode virar dezenas de instruções. Entre o código fonte que a pessoa
escreve e o código de máquina que o processador executa existe sempre um
tradutor — e ele é o assunto do próximo módulo.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> código fonte é o texto do
programa, escrito por pessoas. Sintaxe são as regras de escrita da linguagem.
Código de máquina são as instruções em binário que o processador executa.</p>
</div>
`;

export const modulo1: Module = {
  code: 'AP052.1',
  title: 'Da ideia ao código',
  description: 'Lógica de programação, o código fonte que se escreve, a sintaxe que ele obedece e o código de máquina em que ele vira.',
  lessons: [
    {
      code: 'AP052.1-L1',
      title: 'O que é lógica de programação',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP052-2.1'],
      perguntas: 4,
      questions: [
        {
          id: 'AP052.1-L1-Q1', type: 'multiple_choice',
          prompt: 'O que é lógica de programação?',
          data: { options: [
            { id: 'a', text: 'Pensar o problema em passos ordenados e sem ambiguidade.', correct: true },
            { id: 'b', text: 'Decorar os comandos de uma linguagem de programação até saber todos de cor.',
              porque: 'Os comandos mudam de uma linguagem para outra. A lógica é o que continua igual quando se troca de linguagem.' },
            { id: 'c', text: 'Saber consertar o computador quando ele trava.',
              porque: 'Isso é manutenção. Lógica de programação é organizar os passos que o programa vai seguir.' },
            { id: 'd', text: 'Digitar código depressa.',
              porque: 'Velocidade de digitação não resolve problema nenhum. A lógica vem antes de digitar.' },
          ]},
          explanation: 'Lógica de programação é o raciocínio organizado em passos que uma máquina consegue seguir.',
        },
        {
          id: 'AP052.1-L1-Q2', type: 'scenario',
          prompt: 'A Bia escreveu para um robô de cozinha: "faça um sanduíche". O robô não fez nada. Qual é o problema?',
          data: { scenarios: [
            { id: 'a', text: 'A instrução não diz os passos, e a máquina só segue passos exatos.', correct: true },
            { id: 'b', text: 'O robô está quebrado.',
              porque: 'Um robô funcionando faria o mesmo: "faça um sanduíche" não diz o que fazer primeiro, nem como.' },
            { id: 'c', text: 'Faltou escrever "por favor".',
              porque: 'A máquina não responde a educação. Ela precisa de passos: pegar o pão, abrir, passar a manteiga.' },
            { id: 'd', text: 'Sanduíche é uma palavra difícil demais.',
              porque: 'Não é a palavra: é a falta de passos. Uma palavra só não diz a ordem nem o jeito.' },
          ]},
          explanation: 'O computador não completa o que faltou. Cada passo precisa estar escrito, na ordem.',
        },
        {
          id: 'AP052.1-L1-Q3', type: 'ordering',
          prompt: 'Ordene os passos do algoritmo da chamada da unidade.',
          data: { items: [
            { id: 'a', text: 'Pegar a lista de membros', order: 1 },
            { id: 'b', text: 'Ler o próximo nome da lista', order: 2 },
            { id: 'c', text: 'Marcar presença ou falta, conforme a resposta', order: 3 },
            { id: 'd', text: 'Voltar a ler, se ainda houver nome', order: 4 },
            { id: 'e', text: 'Contar as presenças e anotar o total', order: 5 },
          ]},
          explanation: 'A lista vem antes da leitura, a decisão depende da resposta, e o total só se conta depois que a lista acaba.',
        },
        {
          id: 'AP052.1-L1-Q4', type: 'matching',
          prompt: 'Ligue cada peça da lógica ao exemplo dela.',
          data: { pairs: [
            { left: 'Sequência', right: 'Abrir a mochila, tirar o cantil, beber a água' },
            { left: 'Decisão', right: 'Se chover, armar a lona' },
            { left: 'Repetição', right: 'Enquanto houver estaca, bater mais uma' },
          ]},
          explanation: 'Sequência é um passo depois do outro; decisão escolhe um caminho; repetição faz o mesmo passo várias vezes.',
        },
        {
          id: 'AP052.1-L1-Q5', type: 'true_false',
          prompt: 'A mesma lógica pode ser escrita em Scratch, em Python ou num papel.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o que muda de uma linguagem para outra são as palavras e os sinais, e não os passos.' },
          ]},
          explanation: 'A lógica não pertence a linguagem nenhuma. É por isso que a segunda linguagem se aprende mais rápido.',
        },
        {
          id: 'AP052.1-L1-Q6', type: 'true_false',
          prompt: 'Um algoritmo pode ter um passo que diga "faça do jeito que achar melhor".',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: a máquina não acha nada. Todo passo precisa dizer exatamente o que fazer.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Algoritmo não deixa decisão para a hora. Quando há escolha, ela é uma decisão escrita: "se isto, então aquilo".',
        },
        {
          id: 'AP052.1-L1-Q7', type: 'multiple_choice',
          prompt: 'O que é um algoritmo?',
          data: { options: [
            { id: 'a', text: 'Uma sequência de passos que resolve um problema.', correct: true },
            { id: 'b', text: 'Um tipo de computador muito rápido, usado em laboratórios.',
              porque: 'Algoritmo não é máquina: é a lista de passos que uma máquina, ou uma pessoa, segue.' },
            { id: 'c', text: 'Um programa que só funciona ligado à internet.',
              porque: 'Algoritmo não depende de internet. Uma receita de bolo também é um algoritmo.' },
            { id: 'd', text: 'O nome do erro que aparece quando o programa trava.',
              porque: 'Erro é outra coisa. Algoritmo é o caminho certo, escrito em passos.' },
          ]},
          explanation: 'A receita de bolo e o roteiro da chamada são algoritmos: começo, passos na ordem e fim.',
        },
      ],
    },
    {
      code: 'AP052.1-L2',
      title: 'Código fonte, sintaxe e código de máquina',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP052-3.1', 'AP052-3.18', 'AP052-3.2'],
      perguntas: 5,
      questions: [
        {
          id: 'AP052.1-L2-Q1', type: 'multiple_choice',
          prompt: 'O que é código fonte?',
          data: { options: [
            { id: 'a', text: 'O texto do programa, escrito por pessoas numa linguagem.', correct: true },
            { id: 'b', text: 'Os zeros e uns que o processador executa diretamente.',
              porque: 'Isso é o código de máquina. O código fonte é o texto que a pessoa escreve e lê.' },
            { id: 'c', text: 'A tomada de onde vem a energia do computador.',
              porque: 'A "fonte" aqui é de onde o programa nasce: o texto escrito na linguagem.' },
            { id: 'd', text: 'O site de onde se baixa um programa.',
              porque: 'O site só entrega o arquivo. O código fonte é o texto do programa em si.' },
          ]},
          explanation: 'Código fonte é o programa em forma de texto, legível para quem conhece a linguagem.',
        },
        {
          id: 'AP052.1-L2-Q2', type: 'multiple_choice',
          prompt: 'O que é a sintaxe de uma linguagem de programação?',
          data: { options: [
            { id: 'a', text: 'As regras de escrita da linguagem.', correct: true },
            { id: 'b', text: 'A velocidade com que o programa roda.',
              porque: 'Velocidade não tem a ver com sintaxe. Sintaxe é onde vão as palavras, os parênteses e as aspas.' },
            { id: 'c', text: 'A lista de pessoas que criaram a linguagem e cuidam dela até hoje.',
              porque: 'Sintaxe são regras de escrita, como a gramática de uma língua.' },
            { id: 'd', text: 'O resultado que o programa mostra na tela.',
              porque: 'O resultado depende da lógica. A sintaxe diz como o texto precisa ser escrito.' },
          ]},
          explanation: 'Cada linguagem tem a sua sintaxe, como cada língua tem a sua gramática.',
        },
        {
          id: 'AP052.1-L2-Q3', type: 'scenario',
          prompt: 'O Davi escreveu print("Presentes: 12) e esqueceu de fechar as aspas. O que acontece quando ele manda rodar?',
          data: { scenarios: [
            { id: 'a', text: 'O programa nem começa: é um erro de sintaxe.', correct: true },
            { id: 'b', text: 'O programa roda e mostra um número errado.',
              porque: 'Isso seria erro de lógica. Com as aspas abertas, o Python nem entende o texto, então não roda nada.' },
            { id: 'c', text: 'O computador fecha as aspas sozinho e segue.',
              porque: 'O computador não adivinha onde as aspas deveriam fechar. Ele recusa o texto.' },
            { id: 'd', text: 'O programa roda normalmente, porque aspas não fazem diferença.',
              porque: 'Aspas fazem diferença: são elas que dizem onde o texto começa e termina.' },
          ]},
          explanation: 'Erro de sintaxe impede o programa de começar. Erro de lógica deixa rodar e entrega a resposta errada.',
        },
        {
          id: 'AP052.1-L2-Q4', type: 'multiple_choice',
          prompt: 'Um programa contou quem faltou quando devia contar quem veio. Que tipo de erro é esse?',
          data: { options: [
            { id: 'a', text: 'Erro de lógica.', correct: true },
            { id: 'b', text: 'Erro de sintaxe, porque o programa está escrito errado.',
              porque: 'Se fosse de sintaxe, o programa nem rodaria. Ele rodou e entregou a conta errada: é lógica.' },
            { id: 'c', text: 'Erro do processador.',
              porque: 'O processador fez exatamente o que foi mandado. Quem mandou contar a coisa errada foi o programa.' },
            { id: 'd', text: 'Não é erro, porque o programa terminou.',
              porque: 'Terminar não é acertar. O resultado está errado, e o defeito está nos passos.' },
          ]},
          explanation: 'A sintaxe certa só garante que o computador entende. A lógica certa garante que ele faz o que se queria.',
        },
        {
          id: 'AP052.1-L2-Q5', type: 'multiple_choice',
          prompt: 'O que é código de máquina?',
          data: { options: [
            { id: 'a', text: 'Instruções em binário que o processador executa.', correct: true },
            { id: 'b', text: 'A senha que libera o uso do computador.',
              porque: 'Senha é outra coisa. Código de máquina são as instruções, em zeros e uns, que o processador entende.' },
            { id: 'c', text: 'O código fonte escrito em Python.',
              porque: 'Python é código fonte. O processador não entende Python; ele executa código de máquina.' },
            { id: 'd', text: 'O número de série gravado na etiqueta do computador.',
              porque: 'O número de série identifica o aparelho. Código de máquina é o que o processador executa.' },
          ]},
          explanation: 'Somar, copiar, pular para outra instrução: o código de máquina são instruções simples, em binário.',
        },
        {
          id: 'AP052.1-L2-Q6', type: 'true_false',
          prompt: 'O mesmo código de máquina roda em qualquer processador.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: cada família de processador tem o seu código de máquina, e o do computador de mesa costuma ser diferente do do celular.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'É por isso que um programa preparado para um tipo de processador precisa ser preparado de novo para outro.',
        },
        {
          id: 'AP052.1-L2-Q7', type: 'matching',
          prompt: 'Ligue cada linha ao que ela é.',
          data: { pairs: [
            { left: 'print("Oi")', right: 'Código fonte em Python' },
            { left: '10110000 01100001', right: 'Código de máquina' },
            { left: 'Esquecer de fechar as aspas', right: 'Erro de sintaxe' },
          ]},
          explanation: 'A pessoa escreve o código fonte, o processador executa o código de máquina, e a regra quebrada é erro de sintaxe.',
        },
        {
          id: 'AP052.1-L2-Q8', type: 'true_false',
          prompt: 'Linguagens diferentes podem escrever a mesma coisa com sinais diferentes.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: print("Oi") em Python, console.log("Oi") em JavaScript e printf em C escrevem o mesmo "Oi".' },
          ]},
          explanation: 'O que se quer é o mesmo; a sintaxe de cada linguagem é que muda.',
        },
      ],
    },
  ],
};
