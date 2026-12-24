import type { Module } from '../../types';

/*
 * AP049 módulo 3 — do problema ao software.
 *
 * Requisito 5, os passos para criar um software, e requisito 8, o RUP. O RUP
 * vem logo depois dos passos porque ele é uma maneira de organizá-los: as
 * mesmas atividades, repetidas em ciclos, dentro de quatro fases. Quem entende
 * os passos primeiro reconhece cada um dentro do RUP; quem começasse pelo RUP
 * decoraria quatro nomes de fase sem saber o que acontece em cada uma.
 *
 * A pergunta do requisito 8 tem duas metades — em que projeto, e quais fases
 * —, e as questões cobram as duas. A primeira é a que costuma faltar: o RUP é
 * pesado de propósito, e saber onde ele não cabe é metade de saber usá-lo.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Os passos para criar um software</h2>
<p class="mb-3">Um software não começa no teclado e não termina quando o
programa roda pela primeira vez. Os passos principais são estes, e cada um tem
um produto que o próximo usa:</p>
<ol class="list-decimal pl-5 mb-3 space-y-2">
<li><strong>Levantamento de requisitos.</strong> Descobrir o que o software
precisa fazer, conversando com quem vai usar. Na secretaria do clube: quem
cadastra, o que precisa constar na ficha, que relatório a diretoria pede. O
produto é a lista de requisitos.</li>
<li><strong>Análise e projeto.</strong> Decidir como o software vai fazer isso:
que telas terá, que dados guardará, como as partes conversam. O produto são os
desenhos e os diagramas.</li>
<li><strong>Implementação.</strong> Escrever o código, seguindo o projeto.</li>
<li><strong>Testes.</strong> Conferir se o software faz o que os requisitos
pedem, com dados certos e com dados errados.</li>
<li><strong>Implantação.</strong> Entregar: instalar no computador da
secretaria, passar os dados antigos, ensinar quem vai usar.</li>
<li><strong>Manutenção.</strong> Corrigir o que aparecer e melhorar com o uso.
É o passo mais longo: o software vive anos depois da entrega.</li>
</ol>

<h3 class="font-bold mt-4 mb-2">Por que a ordem importa</h3>
<p class="mb-3">Um erro custa mais quanto mais tarde é achado. Esquecer, no
levantamento, que a ficha precisa do telefone do responsável custa uma linha na
lista. Descobrir isso depois da implantação custa mudar a tela, o banco de dados,
os relatórios e os dados que já foram cadastrados sem o campo.</p>
<p class="mb-3">A ordem não quer dizer fazer cada passo uma vez só. É comum
repetir o ciclo inteiro em pedaços pequenos: levantar, projetar, programar e
testar uma parte, entregar, e voltar para a próxima. É assim que trabalham o RUP
e os métodos ágeis.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> requisitos, análise e projeto,
implementação, testes, implantação e manutenção. O código é só o terceiro
passo.</p></div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O RUP</h2>
<p class="mb-3">O <strong>RUP</strong> (Rational Unified Process, ou Processo
Unificado da Rational) é um processo de desenvolvimento de software criado pela
empresa Rational Software, que depois foi comprada pela IBM. Ele organiza os
passos do desenvolvimento em <strong>fases</strong> e em
<strong>iterações</strong>: o trabalho é feito em ciclos, e cada ciclo entrega um
pedaço do sistema funcionando.</p>

<h3 class="font-bold mt-4 mb-2">As quatro fases</h3>
<ol class="list-decimal pl-5 mb-3 space-y-2">
<li><strong>Concepção</strong> (também chamada de iniciação): entender o
problema, definir o escopo, ver se o projeto vale a pena e quanto vai custar. No
fim dela se decide se o projeto continua.</li>
<li><strong>Elaboração</strong>: detalhar os requisitos, desenhar a arquitetura
do sistema e enfrentar os maiores riscos primeiro, enquanto mudar ainda é
barato.</li>
<li><strong>Construção</strong>: programar e testar o sistema, iteração por
iteração, até ele estar completo.</li>
<li><strong>Transição</strong>: entregar aos usuários, testar com eles, corrigir
o que aparecer e ensinar a usar.</li>
</ol>
<p class="mb-3">Os passos do desenvolvimento acontecem em todas as fases, em
doses diferentes. Na concepção se levanta muito requisito e se programa pouco;
na construção é o contrário. Por isso o RUP fala em
<strong>disciplinas</strong> — requisitos, análise e projeto, implementação,
testes, implantação — que atravessam as quatro fases.</p>
<p class="mb-3">O RUP é guiado por <strong>casos de uso</strong>, que descrevem o
que cada usuário faz com o sistema, e usa a UML para desenhá-los, como mostra o
próximo módulo.</p>

<h3 class="font-bold mt-4 mb-2">Em que projetos ele cabe</h3>
<p class="mb-3">O RUP pede papéis definidos, muitos documentos e marcos de
aprovação no fim de cada fase. Isso é um peso de propósito, e ele compensa em
alguns projetos:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>grandes</strong>, com muita gente trabalhando ao mesmo tempo;</li>
<li><strong>longos</strong>, de meses ou anos, em que alguém entra no meio e
precisa entender o que já foi decidido;</li>
<li><strong>com contrato ou com regras</strong> a cumprir, como sistemas de
banco, de saúde ou de governo, em que é preciso mostrar o que foi feito e por
quê;</li>
<li><strong>com risco alto</strong>, em que errar a arquitetura sai caro.</li>
</ul>
<p class="mb-3">Num projeto pequeno — o cadastro do clube feito por duas
pessoas em algumas semanas — o RUP gastaria mais tempo em documento do que em
programa. Ali cabe melhor um método ágil, que é o assunto do módulo 5.</p>
`;

export const modulo3: Module = {
  code: 'AP049.3',
  title: 'Do problema ao software',
  description: 'Os passos para criar um software, e o RUP: em que projeto ele cabe e em que fases ele divide o trabalho.',
  lessons: [
    {
      code: 'AP049.3-L1',
      title: 'Os passos para criar um software',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP049-5.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.3-L1-Q1', type: 'ordering',
          prompt: 'Ordene os passos para criar um software.',
          data: { items: [
            { id: 'a', text: 'Levantamento de requisitos', order: 1 },
            { id: 'b', text: 'Análise e projeto', order: 2 },
            { id: 'c', text: 'Implementação', order: 3 },
            { id: 'd', text: 'Testes', order: 4 },
            { id: 'e', text: 'Implantação', order: 5 },
            { id: 'f', text: 'Manutenção', order: 6 },
          ]},
          explanation: 'Entender o que fazer, decidir como, escrever, conferir, entregar e cuidar.',
        },
        {
          id: 'AP049.3-L1-Q2', type: 'scenario',
          prompt: 'A diretoria conversa com a secretaria para saber o que a ficha precisa ter. Em que passo eles estão?',
          data: { scenarios: [
            { id: 'a', text: 'Levantamento de requisitos.', correct: true },
            { id: 'b', text: 'Implementação.', porque: 'Ninguém está programando ainda: estão descobrindo o que o software precisa fazer.' },
            { id: 'c', text: 'Testes.', porque: 'Não há software para testar. Estão no começo, ouvindo quem vai usar.' },
            { id: 'd', text: 'Manutenção.', porque: 'Manutenção é depois da entrega. Aqui o software nem existe.' },
          ]},
          explanation: 'Conversar com quem vai usar para saber o que o software precisa fazer é levantar requisitos.',
        },
        {
          id: 'AP049.3-L1-Q3', type: 'matching',
          prompt: 'Ligue cada passo ao que ele entrega.',
          data: { pairs: [
            { left: 'Levantamento de requisitos', right: 'A lista do que o software precisa fazer' },
            { left: 'Análise e projeto', right: 'Os desenhos das telas e dos dados' },
            { left: 'Implementação', right: 'O código escrito' },
            { left: 'Implantação', right: 'O software instalado e as pessoas treinadas' },
          ]},
          explanation: 'Cada passo tem um produto, e o passo seguinte trabalha sobre ele.',
        },
        {
          id: 'AP049.3-L1-Q4', type: 'scenario',
          prompt: 'Depois da implantação, descobriu-se que a ficha não tem o telefone do responsável. Por que isso sai caro agora?',
          data: { scenarios: [
            { id: 'a', text: 'Muda a tela, o banco, os relatórios e os dados já cadastrados.', correct: true },
            { id: 'b', text: 'Não sai caro: é só acrescentar o campo.', porque: 'O campo novo mexe em tudo o que já foi feito, e as fichas antigas ficam sem o telefone.' },
            { id: 'c', text: 'Porque o compilador cobra por mudança.', porque: 'O compilador não cobra nada. O custo é o trabalho de refazer o que já estava pronto.' },
            { id: 'd', text: 'Porque é proibido mudar software implantado.', porque: 'Não é proibido: é a manutenção. Só é muito mais trabalho do que teria sido no começo.' },
          ]},
          explanation: 'Um requisito esquecido custa uma linha no levantamento e uma reforma depois da entrega.',
        },
        {
          id: 'AP049.3-L1-Q5', type: 'true_false',
          prompt: 'Quando o programa roda pela primeira vez, o trabalho com o software acabou.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: ainda faltam testes, implantação e a manutenção, que dura anos.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'A manutenção é o passo mais longo: o software vive muito depois da entrega.',
        },
        {
          id: 'AP049.3-L1-Q6', type: 'multiple_choice',
          prompt: 'Qual passo costuma durar mais tempo na vida de um software?',
          data: { options: [
            { id: 'a', text: 'A manutenção.', correct: true },
            { id: 'b', text: 'A implementação.', porque: 'Escrever o código leva semanas ou meses. Corrigir e melhorar continua por anos.' },
            { id: 'c', text: 'O levantamento de requisitos.', porque: 'É importante, mas acontece no começo e termina.' },
            { id: 'd', text: 'A implantação.', porque: 'Instalar e treinar leva dias. Depois disso o software segue sendo cuidado.' },
          ]},
          explanation: 'O software continua sendo corrigido e melhorado enquanto é usado.',
        },
        {
          id: 'AP049.3-L1-Q7', type: 'true_false',
          prompt: 'Seguir a ordem dos passos quer dizer fazer cada um uma vez só, para o sistema inteiro.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: é comum repetir o ciclo em pedaços pequenos, entregando uma parte de cada vez.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O RUP e os métodos ágeis repetem os passos em ciclos curtos.',
        },
        {
          id: 'AP049.3-L1-Q8', type: 'scenario',
          prompt: 'O software está pronto, e alguém vai ao clube instalar e passar as fichas antigas para ele. Que passo é esse?',
          data: { scenarios: [
            { id: 'a', text: 'Implantação.', correct: true },
            { id: 'b', text: 'Análise e projeto.', porque: 'O projeto já foi feito. Agora o software está sendo entregue.' },
            { id: 'c', text: 'Levantamento de requisitos.', porque: 'Os requisitos vieram no começo. Aqui o software chega a quem vai usar.' },
            { id: 'd', text: 'Implementação.', porque: 'O código já está escrito. Instalar e migrar os dados é entregar.' },
          ]},
          explanation: 'Instalar, passar os dados antigos e ensinar quem vai usar é implantar.',
        },
      ],
    },
    {
      code: 'AP049.3-L2',
      title: 'O RUP: em que projeto, e em que fases',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP049-8.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.3-L2-Q1', type: 'ordering',
          prompt: 'Ordene as fases do RUP.',
          data: { items: [
            { id: 'a', text: 'Concepção', order: 1 },
            { id: 'b', text: 'Elaboração', order: 2 },
            { id: 'c', text: 'Construção', order: 3 },
            { id: 'd', text: 'Transição', order: 4 },
          ]},
          explanation: 'Entender e decidir, desenhar a arquitetura, construir, entregar.',
        },
        {
          id: 'AP049.3-L2-Q2', type: 'matching',
          prompt: 'Ligue cada fase do RUP ao que acontece nela.',
          data: { pairs: [
            { left: 'Concepção', right: 'Ver se o projeto vale a pena e definir o escopo' },
            { left: 'Elaboração', right: 'Desenhar a arquitetura e enfrentar os maiores riscos' },
            { left: 'Construção', right: 'Programar e testar até o sistema estar completo' },
            { left: 'Transição', right: 'Entregar aos usuários e ensinar a usar' },
          ]},
          explanation: 'Cada fase termina num marco, em que se decide se o projeto segue.',
        },
        {
          id: 'AP049.3-L2-Q3', type: 'scenario',
          prompt: 'Um banco vai construir, com cinquenta pessoas e por dois anos, um sistema que precisa mostrar aos fiscais o que foi decidido. O RUP cabe?',
          data: { scenarios: [
            { id: 'a', text: 'Cabe: é grande, longo e precisa de documento.', correct: true },
            { id: 'b', text: 'Não cabe: o RUP é só para projetos pequenos.', porque: 'É o contrário: o peso dele compensa justamente nos projetos grandes.' },
            { id: 'c', text: 'Não cabe: bancos não usam processo.', porque: 'Sistema de banco tem regras a cumprir, e é aí que um processo documentado ajuda.' },
            { id: 'd', text: 'Cabe só se não houver documentação.', porque: 'A documentação é parte do RUP, e é o que esse projeto precisa mostrar.' },
          ]},
          explanation: 'Muita gente, muito tempo e regras a cumprir: é o projeto para que o RUP foi pensado.',
        },
        {
          id: 'AP049.3-L2-Q4', type: 'scenario',
          prompt: 'Duas pessoas vão fazer o cadastro do clube em quatro semanas. Por que o RUP não é a melhor escolha?',
          data: { scenarios: [
            { id: 'a', text: 'Gastaria mais tempo em documento do que em programa.', correct: true },
            { id: 'b', text: 'Porque o RUP proíbe equipes pequenas.', porque: 'Não proíbe: é que o peso dele não compensa num projeto tão curto.' },
            { id: 'c', text: 'Porque o RUP não tem fase de construção.', porque: 'Tem: é a terceira fase. O problema é o peso do processo inteiro.' },
            { id: 'd', text: 'Porque cadastro não é software.', porque: 'Cadastro é software. A questão é o tamanho do projeto.' },
          ]},
          explanation: 'Projeto pequeno e curto pede um método leve, como os ágeis.',
        },
        {
          id: 'AP049.3-L2-Q5', type: 'multiple_choice',
          prompt: 'O que quer dizer que o RUP é iterativo?',
          data: { options: [
            { id: 'a', text: 'O trabalho é feito em ciclos, e cada um entrega um pedaço funcionando.', correct: true },
            { id: 'b', text: 'Cada fase é feita uma vez só, sem voltar.', porque: 'Isso seria o contrário de iterativo: dentro das fases o trabalho se repete em ciclos.' },
            { id: 'c', text: 'Não tem fases.', porque: 'Tem quatro fases, e as iterações acontecem dentro delas.' },
            { id: 'd', text: 'Só se programa no fim.', porque: 'Programa-se desde cedo, um pedaço por ciclo.' },
          ]},
          explanation: 'Iteração é um ciclo curto que termina com algo funcionando.',
        },
        {
          id: 'AP049.3-L2-Q6', type: 'true_false',
          prompt: 'No RUP, a disciplina de requisitos só acontece na fase de concepção.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: as disciplinas atravessam as quatro fases, em doses diferentes.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Na concepção há muito requisito; na construção, menos — mas há nas duas.',
        },
        {
          id: 'AP049.3-L2-Q7', type: 'multiple_choice',
          prompt: 'Por que a elaboração enfrenta os maiores riscos primeiro?',
          data: { options: [
            { id: 'a', text: 'Porque mudar ainda é barato.', correct: true },
            { id: 'b', text: 'Porque riscos não aparecem depois.', porque: 'Aparecem, e é por isso que é melhor descobri-los cedo.' },
            { id: 'c', text: 'Porque a elaboração é a fase mais longa.', porque: 'A mais longa costuma ser a construção. A razão é o custo de mudar mais tarde.' },
            { id: 'd', text: 'Porque é a fase em que se entrega ao usuário.', porque: 'A entrega é na transição.' },
          ]},
          explanation: 'Errar a arquitetura cedo custa um desenho; errar no fim custa o sistema.',
        },
        {
          id: 'AP049.3-L2-Q8', type: 'true_false',
          prompt: 'O RUP usa casos de uso para descrever o que cada usuário faz com o sistema.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o RUP é guiado por casos de uso, desenhados em UML.' },
          ]},
          explanation: 'Os casos de uso guiam o RUP, e a UML é a linguagem em que eles se desenham.',
        },
      ],
    },
  ],
};
