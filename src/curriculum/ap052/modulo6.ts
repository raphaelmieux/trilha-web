import type { Module } from '../../types';

/*
 * AP052 módulo 6 — o requisito 4: programar um software que possa ser útil
 * para alguma atividade do clube, da igreja ou da região.
 *
 * "Útil" é a palavra que decide. A teoria ensina a achar o problema antes do
 * programa — a tarefa que alguém repete à mão, com começo e fim claros —, e a
 * escrever entrada, processamento e saída antes de qualquer linha de código,
 * porque é assim que se chega a um programa que alguém usaria de verdade.
 *
 * O laboratório é em Python, no mesmo interpretador da CC002, e o que ele
 * cobra mora em `labs/programaParaOClube.ts`. A trilha não exige a vereda: recomenda. O laboratório parte
 * de um programa que já roda e ensina o resto pelo passo a passo, para quem
 * nunca programou.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Primeiro o problema, depois o programa</h2>
<p class="mb-3">Um programa útil não começa no teclado. Começa numa tarefa que
alguém do clube faz à mão, toda semana, e que dá trabalho ou dá erro. Quem
escolhe o problema primeiro escreve um programa que vai ser usado; quem começa
pelo código costuma escrever um programa que ninguém pediu.</p>

<h3 class="font-bold mt-4 mb-2">Onde procurar</h3>
<p class="mb-3">Pergunte à secretaria, à tesouraria, aos conselheiros: o que
vocês fazem sempre do mesmo jeito? Alguns exemplos que aparecem em quase todo
clube:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>somar as presenças de cada unidade no fim do mês;</li>
<li>conferir quem já pagou a mensalidade e quanto falta receber;</li>
<li>controlar o que entrou e saiu do almoxarifado;</li>
<li>sortear as tarefas do acampamento sem repetir ninguém;</li>
<li>somar os pontos de cada unidade numa gincana.</li>
</ul>
<p class="mb-3">Um bom primeiro problema é pequeno, tem começo e fim claros, e
quem vai usar o programa existe e pode dizer se ele ajudou.</p>

<h3 class="font-bold mt-4 mb-2">Entrada, processamento e saída</h3>
<p class="mb-3">Antes de escrever código, responda três perguntas:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Entrada</strong>: que dados o programa recebe? Na gincana, o nome
de cada unidade e os pontos de cada prova.</li>
<li><strong>Processamento</strong>: o que ele faz com esses dados? Soma os
pontos de cada unidade e descobre a maior soma.</li>
<li><strong>Saída</strong>: o que ele entrega? A lista das unidades com o total
de cada uma, e a campeã.</li>
</ul>
<p class="mb-3">Com essas três respostas, o algoritmo quase se escreve sozinho
— e fica claro o que o programa <em>não</em> precisa fazer.</p>

<h3 class="font-bold mt-4 mb-2">Os passos até o programa pronto</h3>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li>Escolher o problema e quem vai usar o programa.</li>
<li>Escrever a entrada, o processamento e a saída.</li>
<li>Rascunhar o algoritmo em pseudocódigo.</li>
<li>Escrever o código, começando pela parte mais simples que já funcione.</li>
<li>Testar com dados de verdade, e também com os errados: uma nota em branco,
um nome escrito com letra minúscula, um número que não é número.</li>
<li>Mostrar para quem vai usar, ouvir o que falta e melhorar.</li>
</ol>
<p class="mb-3">O passo 4 diz "a parte mais simples que já funcione" de
propósito. Um programa que soma os pontos e mostra o total já é útil; o pódio
com medalhas pode vir depois. Programa que tenta fazer tudo de uma vez costuma
não fazer nada direito.</p>

<h3 class="font-bold mt-4 mb-2">Em que linguagem</h3>
<p class="mb-3">No laboratório deste módulo você escreve em
<strong>Python</strong>, uma linguagem de alto nível e interpretada: escreveu,
mandou rodar, viu o resultado. Se ainda não percorreu a vereda de Python
(CC002), não tem problema: o laboratório começa com um programa que já roda e
mostra, passo a passo, como chegar ao resto. A vereda continua recomendada
para quem quiser ir além.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> programa útil começa num
problema real, pequeno e com dono. Antes do código, escreva entrada,
processamento e saída; depois, comece pelo mais simples que funcione e teste
com dados de verdade.</p>
</div>
`;

export const modulo6: Module = {
  code: 'AP052.6',
  title: 'Um programa para o clube',
  description: 'Escolher uma tarefa do clube, da igreja ou da região que um programa resolve, e escrever esse programa.',
  lessons: [
    {
      code: 'AP052.6-L1',
      title: 'Um programa que o clube usaria',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP052-4.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP052.6-L1-Q1', type: 'multiple_choice',
          prompt: 'Qual é o melhor ponto de partida para um programa útil ao clube?',
          data: { options: [
            { id: 'a', text: 'Uma tarefa que alguém faz à mão sempre do mesmo jeito.', correct: true },
            { id: 'b', text: 'A linguagem mais famosa do momento, escolhida antes de saber o que o programa vai fazer.',
              porque: 'A linguagem vem depois. Primeiro o problema, porque é ele que diz o que o programa precisa fazer.' },
            { id: 'c', text: 'Um jogo, porque todo mundo gosta.',
              porque: 'Jogo pode ser divertido, mas o requisito pede algo útil para uma atividade do clube.' },
            { id: 'd', text: 'A tela mais bonita que der para desenhar.',
              porque: 'Tela bonita não resolve nada se o programa não ajuda em tarefa nenhuma.' },
          ]},
          explanation: 'Quem escolhe o problema primeiro escreve um programa que vai ser usado.',
        },
        {
          id: 'AP052.6-L1-Q2', type: 'matching',
          prompt: 'No programa da gincana, ligue cada parte ao que ela é.',
          data: { pairs: [
            { left: 'Entrada', right: 'Os pontos de cada unidade em cada prova' },
            { left: 'Processamento', right: 'Somar os pontos de cada unidade' },
            { left: 'Saída', right: 'A lista de totais e a unidade campeã' },
          ]},
          explanation: 'O que o programa recebe, o que ele faz com isso e o que ele entrega.',
        },
        {
          id: 'AP052.6-L1-Q3', type: 'ordering',
          prompt: 'Ordene os passos para chegar ao programa pronto.',
          data: { items: [
            { id: 'a', text: 'Escolher o problema e quem vai usar o programa', order: 1 },
            { id: 'b', text: 'Escrever a entrada, o processamento e a saída', order: 2 },
            { id: 'c', text: 'Rascunhar o algoritmo em pseudocódigo', order: 3 },
            { id: 'd', text: 'Escrever o código, começando pelo mais simples', order: 4 },
            { id: 'e', text: 'Testar com dados de verdade e mostrar a quem vai usar', order: 5 },
          ]},
          explanation: 'Problema, entradas e saídas, algoritmo, código e teste: o código é só o quarto passo.',
        },
        {
          id: 'AP052.6-L1-Q4', type: 'scenario',
          prompt: 'O programa de mensalidades soma direitinho os valores digitados. Que teste ainda vale fazer?',
          data: { scenarios: [
            { id: 'a', text: 'Deixar um valor em branco e digitar uma letra onde vai número.', correct: true },
            { id: 'b', text: 'Nenhum: se somou certo uma vez, está pronto.',
              porque: 'Uma soma certa com dados bons não diz o que acontece com dados errados, que sempre aparecem.' },
            { id: 'c', text: 'Rodar o mesmo teste dez vezes seguidas.',
              porque: 'O mesmo teste dá o mesmo resultado. O que falta é testar dado errado.' },
            { id: 'd', text: 'Trocar a cor do texto da tela.',
              porque: 'Cor não é teste. Testar é ver o programa diante de dados reais e errados.' },
          ]},
          explanation: 'Na vida real alguém deixa campo em branco e digita letra onde vai número. O teste precisa cobrir isso.',
        },
        {
          id: 'AP052.6-L1-Q5', type: 'true_false',
          prompt: 'É melhor começar pela parte mais simples do programa que já funcione e melhorar depois.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: um programa que soma os pontos já é útil, e o resto vem depois. Tentar fazer tudo de uma vez costuma não fazer nada direito.' },
          ]},
          explanation: 'O total da gincana primeiro; o pódio com medalhas, depois.',
        },
        {
          id: 'AP052.6-L1-Q6', type: 'true_false',
          prompt: 'Um programa só é útil se tiver muitas telas e muitos botões.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: útil é o programa que resolve a tarefa de alguém. Uma lista de totais pode bastar.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Utilidade se mede pelo problema resolvido, e não pelo número de botões.',
        },
        {
          id: 'AP052.6-L1-Q7', type: 'multiple_choice',
          prompt: 'Depois que o programa funciona, o que falta para ele ser útil de verdade?',
          data: { options: [
            { id: 'a', text: 'Mostrar a quem vai usar e melhorar com o que ouvir.', correct: true },
            { id: 'b', text: 'Apagar o código fonte, para ninguém mexer.',
              porque: 'Sem o código fonte, ninguém consegue melhorar nem consertar o programa depois.' },
            { id: 'c', text: 'Nada: funcionar é o mesmo que ser útil, mesmo que ninguém do clube tenha visto o programa.',
              porque: 'Útil é para alguém. Só quem usa diz se o programa ajudou e o que falta.' },
            { id: 'd', text: 'Trocar de linguagem.',
              porque: 'A linguagem não é o que falta. O que falta é ouvir quem vai usar.' },
          ]},
          explanation: 'O secretário que usa o programa é quem sabe se ele tirou trabalho dele.',
        },
        {
          id: 'AP052.6-L1-Q8', type: 'multiple_choice',
          prompt: 'Qual destes é um bom primeiro problema para um programa do clube?',
          data: { options: [
            { id: 'a', text: 'Somar os pontos de cada unidade na gincana.', correct: true },
            { id: 'b', text: 'Fazer um aplicativo que substitua tudo o que a secretaria faz.',
              porque: 'É grande demais para um primeiro programa. Problema bom é pequeno e tem começo e fim claros.' },
            { id: 'c', text: 'Um programa que adivinha o futuro do clube.',
              porque: 'Não tem entrada, processamento e saída claros. Programa resolve tarefa concreta.' },
            { id: 'd', text: 'Um programa sem nenhum usuário, só para treinar.',
              porque: 'Treinar é bom, mas o requisito pede algo útil, e útil é para alguém.' },
          ]},
          explanation: 'Pequeno, com começo e fim claros, e com alguém que vai usar.',
        },
      ],
    },
    {
      code: 'AP052.6-L2',
      title: 'Programando um software para o clube',
      type: 'lab',
      content: '',
      requirementCodes: ['AP052-4.1'],
      labType: 'programa_para_o_clube',
    },
  ],
};
