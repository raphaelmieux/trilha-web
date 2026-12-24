import type { Module } from '../../types';

/*
 * AP049 módulo 5 — o desenvolvimento ágil.
 *
 * Requisito 7: "que técnicas são mais bem aplicadas em desenvolvimento ágil?
 * Apresentar um estudo de caso sobre essa técnica." São duas metades, e a
 * teoria cobre a primeira: o manifesto, o Scrum, o Kanban e as práticas do XP,
 * cada um com o tipo de trabalho a que serve melhor — "mais bem aplicada" é
 * uma pergunta de encaixe, e não de ranking.
 *
 * A segunda metade é fazer: o dono da plataforma escolheu o Scrum, numa sprint
 * de um projeto do clube planejada no laboratório e contada depois no estudo de
 * caso. A sprint mora em `src/labs/sprintDoClube.ts`, e a teoria já diz o que
 * um estudo de caso precisa ter, para que a pessoa chegue lá sabendo.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">O que é desenvolvimento ágil</h2>
<p class="mb-3">Em 2001, dezessete programadores escreveram o
<strong>Manifesto Ágil</strong>, cansados de projetos que passavam meses
escrevendo documentos e entregavam, no fim, o que ninguém queria mais. Ele diz
que valorizam:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>pessoas e conversas</strong> mais que processos e ferramentas;</li>
<li><strong>software funcionando</strong> mais que documentação extensa;</li>
<li><strong>colaborar com o cliente</strong> mais que negociar contrato;</li>
<li><strong>responder a mudanças</strong> mais que seguir um plano.</li>
</ul>
<p class="mb-3">"Mais que" não é "em vez de": documento e plano continuam
existindo, só não mandam no projeto. A ideia que junta tudo é entregar pouco e
cedo, mostrar a quem vai usar e ajustar com o que se ouviu.</p>

<h3 class="font-bold mt-4 mb-2">Scrum</h3>
<p class="mb-3">O <strong>Scrum</strong> organiza o trabalho em
<strong>sprints</strong>: ciclos curtos, de duas a quatro semanas, que terminam
com um pedaço do software pronto para usar.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Papéis</strong>: o <em>Product Owner</em> (dono do produto) decide o
que é mais importante; o <em>Scrum Master</em> ajuda a equipe e tira os
obstáculos do caminho; os <em>desenvolvedores</em> fazem o trabalho.</li>
<li><strong>Artefatos</strong>: o <em>Product Backlog</em> é a lista de tudo o
que o produto precisa, em ordem de importância; o <em>Sprint Backlog</em> é o
pedaço dessa lista escolhido para a sprint; o <em>incremento</em> é o que ficou
pronto no fim.</li>
<li><strong>Eventos</strong>: a <em>planning</em> abre a sprint e escolhe o que
cabe nela; a <em>daily</em>, de quinze minutos, todo dia, mostra o que cada um
fez e o que atrapalha; a <em>review</em> mostra o incremento a quem pediu; a
<em>retrospectiva</em> pergunta como a equipe pode trabalhar melhor na próxima.</li>
</ul>
<p class="mb-3">Cada item do backlog costuma ser escrito como uma
<strong>história de usuário</strong>: "Como tesoureiro, quero ver quem não pagou
a taxa, para cobrar antes do acampamento." Ela diz quem quer, o quê e para quê —
e o "para quê" é o que ajuda a decidir o que vem primeiro.</p>

<h3 class="font-bold mt-4 mb-2">Kanban</h3>
<p class="mb-3">O <strong>Kanban</strong> é um quadro com colunas — a fazer,
fazendo, feito — em que cada tarefa é um cartão que anda da esquerda para a
direita. A regra que faz ele funcionar é o <strong>limite</strong>: só pode haver
um número fixo de cartões em "fazendo". Quem termina puxa o próximo. Sem
sprints: o trabalho flui.</p>

<h3 class="font-bold mt-4 mb-2">XP</h3>
<p class="mb-3">O <strong>XP</strong> (Extreme Programming) reúne práticas para
o código sair bom: <strong>programação em par</strong>, duas pessoas num
computador, uma escrevendo e outra revisando; <strong>teste antes do
código</strong>, escrevendo primeiro o teste que o programa tem de passar;
<strong>integração contínua</strong>, juntando o código de todos várias vezes
por dia; e <strong>entregas pequenas</strong>.</p>

<h3 class="font-bold mt-4 mb-2">Qual se aplica melhor</h3>
<p class="mb-3">Depende do trabalho, e é isso que o requisito pergunta:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Scrum</strong> para um produto novo, com uma equipe fixa e pedidos
que mudam: a sprint dá ritmo e a review traz a opinião de quem vai usar;</li>
<li><strong>Kanban</strong> para um fluxo que não para, como corrigir problemas
que vão chegando: não faz sentido esperar a sprint seguinte;</li>
<li><strong>práticas do XP</strong> por dentro dos dois, quando o código precisa
ser confiável.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O estudo de caso</h3>
<p class="mb-3">Um <strong>estudo de caso</strong> conta como uma técnica foi
usada num projeto de verdade, para que outra pessoa aprenda com ele. Ele tem
cinco partes:</p>
<ol class="list-decimal pl-5 mb-3 space-y-1">
<li><strong>o contexto</strong>: que projeto, para quem, com que equipe;</li>
<li><strong>a técnica</strong>: qual foi escolhida, e por quê;</li>
<li><strong>como foi aplicada</strong>: o que se fez, com os nomes certos — a
planning, o backlog, a daily;</li>
<li><strong>o resultado</strong>: o que ficou pronto, e o que não ficou;</li>
<li><strong>o que se aprendeu</strong>: o que a equipe faria de outro jeito.</li>
</ol>
<p class="mb-3">O estudo de caso não é propaganda: o que deu errado é a parte
que mais ensina, e escondê-la faz o leitor repetir o mesmo erro.</p>
`;

export const modulo5: Module = {
  code: 'AP049.5',
  title: 'As técnicas ágeis',
  description: 'As técnicas do desenvolvimento ágil, uma sprint de um projeto do clube planejada com Scrum, e o estudo de caso dela.',
  lessons: [
    {
      code: 'AP049.5-L1',
      title: 'As técnicas do desenvolvimento ágil',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP049-7.1'],
      perguntas: 6,
      questions: [
        {
          id: 'AP049.5-L1-Q1', type: 'multiple_choice',
          prompt: 'O que o Manifesto Ágil valoriza mais que seguir um plano?',
          data: { options: [
            { id: 'a', text: 'Responder a mudanças.', correct: true },
            { id: 'b', text: 'Escrever mais documentos.', porque: 'O manifesto valoriza software funcionando mais que documentação extensa.' },
            { id: 'c', text: 'Negociar o contrato.', porque: 'Ele valoriza colaborar com o cliente mais que negociar contrato.' },
            { id: 'd', text: 'Usar mais ferramentas.', porque: 'Ele valoriza pessoas e conversas mais que processos e ferramentas.' },
          ]},
          explanation: 'O plano existe, mas quando o pedido muda, é a mudança que manda.',
        },
        {
          id: 'AP049.5-L1-Q2', type: 'true_false',
          prompt: 'No desenvolvimento ágil, não se escreve documento nenhum.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: "mais que" não é "em vez de". O documento existe, só não manda no projeto.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O manifesto põe o software funcionando na frente, sem jogar o documento fora.',
        },
        {
          id: 'AP049.5-L1-Q3', type: 'matching',
          prompt: 'Ligue cada papel do Scrum ao que ele faz.',
          data: { pairs: [
            { left: 'Product Owner', right: 'Decide o que é mais importante no produto' },
            { left: 'Scrum Master', right: 'Ajuda a equipe e tira os obstáculos do caminho' },
            { left: 'Desenvolvedores', right: 'Fazem o trabalho da sprint' },
          ]},
          explanation: 'O dono decide o quê, a equipe decide como, e o Scrum Master cuida para nada atrapalhar.',
        },
        {
          id: 'AP049.5-L1-Q4', type: 'ordering',
          prompt: 'Ordene os eventos de uma sprint.',
          data: { items: [
            { id: 'a', text: 'Planning', order: 1 },
            { id: 'b', text: 'Dailies, ao longo da sprint', order: 2 },
            { id: 'c', text: 'Review', order: 3 },
            { id: 'd', text: 'Retrospectiva', order: 4 },
          ]},
          explanation: 'Escolher o que cabe, acompanhar todo dia, mostrar o que ficou pronto, e pensar em como melhorar.',
        },
        {
          id: 'AP049.5-L1-Q5', type: 'scenario',
          prompt: 'Na review, a diretoria viu a tela de inscrição e pediu para mostrar a unidade de cada um. O que o Scrum faz com isso?',
          data: { scenarios: [
            { id: 'a', text: 'Entra no backlog, para uma das próximas sprints.', correct: true },
            { id: 'b', text: 'Ignora, porque o plano já estava feito.', porque: 'Responder a mudanças vale mais que seguir o plano: é para isso que a review existe.' },
            { id: 'c', text: 'Recomeça o projeto do zero.', porque: 'Um pedido novo é um item a mais no backlog, e não motivo para jogar fora o que ficou pronto.' },
            { id: 'd', text: 'Muda a sprint que já terminou.', porque: 'A sprint terminou. O pedido vai para o backlog e entra numa das próximas.' },
          ]},
          explanation: 'A review traz a opinião de quem vai usar, e o backlog guarda o que ela pediu.',
        },
        {
          id: 'AP049.5-L1-Q6', type: 'multiple_choice',
          prompt: 'Qual destas é uma história de usuário bem escrita?',
          data: { options: [
            { id: 'a', text: 'Como tesoureiro, quero ver quem não pagou, para cobrar antes do acampamento.', correct: true },
            { id: 'b', text: 'Fazer a tela.', porque: 'Não diz quem quer nem para quê, e sem o para quê não dá para decidir o que vem antes.' },
            { id: 'c', text: 'O sistema precisa ser bom.', porque: 'Bom para quem, fazendo o quê? A história diz um usuário e uma necessidade.' },
            { id: 'd', text: 'Usar Python.', porque: 'Isso é decisão técnica, e não o que um usuário precisa.' },
          ]},
          explanation: 'Quem quer, o quê, e para quê.',
        },
        {
          id: 'AP049.5-L1-Q7', type: 'scenario',
          prompt: 'A secretaria manda problemas do cadastro a qualquer hora, um de cada vez. Que técnica se aplica melhor?',
          data: { scenarios: [
            { id: 'a', text: 'Kanban.', correct: true },
            { id: 'b', text: 'Scrum, esperando a sprint seguinte.', porque: 'Num fluxo que não para, esperar a próxima sprint deixa o problema parado por semanas.' },
            { id: 'c', text: 'RUP, com as quatro fases.', porque: 'O RUP é pesado para corrigir problemas avulsos.' },
            { id: 'd', text: 'Nenhuma: problema não se organiza.', porque: 'Organiza: o quadro mostra o que está esperando e o que está sendo feito.' },
          ]},
          explanation: 'Trabalho que chega sem parar cabe num quadro com limite, e não em ciclos fixos.',
        },
        {
          id: 'AP049.5-L1-Q8', type: 'multiple_choice',
          prompt: 'O que faz o limite de cartões na coluna "fazendo" do Kanban?',
          data: { options: [
            { id: 'a', text: 'Obriga a terminar antes de começar outra coisa.', correct: true },
            { id: 'b', text: 'Deixa começar tudo ao mesmo tempo.', porque: 'É o contrário: o limite impede começar sem terminar.' },
            { id: 'c', text: 'Define a duração da sprint.', porque: 'O Kanban não tem sprint: o trabalho flui.' },
            { id: 'd', text: 'Escolhe o Product Owner.', porque: 'O Product Owner é papel do Scrum, e o limite não escolhe ninguém.' },
          ]},
          explanation: 'Com o limite cheio, só se puxa um cartão novo quando um anterior chega a "feito".',
        },
        {
          id: 'AP049.5-L1-Q9', type: 'matching',
          prompt: 'Ligue cada prática do XP ao que ela é.',
          data: { pairs: [
            { left: 'Programação em par', right: 'Duas pessoas num computador, uma escreve e outra revisa' },
            { left: 'Teste antes do código', right: 'Escrever primeiro o teste que o programa tem de passar' },
            { left: 'Integração contínua', right: 'Juntar o código de todos várias vezes por dia' },
          ]},
          explanation: 'São práticas para o código sair confiável, e cabem dentro do Scrum ou do Kanban.',
        },
        {
          id: 'AP049.5-L1-Q10', type: 'multiple_choice',
          prompt: 'Num estudo de caso, por que contar o que deu errado?',
          data: { options: [
            { id: 'a', text: 'Porque é a parte que mais ensina a quem lê.', correct: true },
            { id: 'b', text: 'Não se conta: o estudo de caso é para mostrar o sucesso.', porque: 'Estudo de caso não é propaganda. Esconder o erro faz o leitor repeti-lo.' },
            { id: 'c', text: 'Para culpar alguém da equipe.', porque: 'A ideia é aprender, e não achar culpado.' },
            { id: 'd', text: 'Porque é obrigatório ter erro.', porque: 'Não é obrigação: se houve, é o que mais ensina.' },
          ]},
          explanation: 'O que a equipe faria diferente é o que poupa outra equipe do mesmo erro.',
        },
      ],
    },
    {
      code: 'AP049.5-L2',
      title: 'Planejando a sprint do projeto do clube',
      type: 'lab',
      content: '',
      requirementCodes: ['AP049-7.1'],
      labType: 'sprint_do_clube',
    },
    {
      code: 'AP049.5-L3',
      title: 'Escrevendo o estudo de caso da sprint',
      type: 'lab',
      content: '',
      requirementCodes: ['AP049-7.1'],
      labType: 'estudo_de_caso_agil',
    },
  ],
};
