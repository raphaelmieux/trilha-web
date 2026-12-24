import type { Module } from '../../types';

/*
 * AP049 módulo 4 — a UML.
 *
 * Requisito 6: "descrever o uso da UML para as fases de desenvolvimento de um
 * software". A palavra que decide é "fases": a UML não é um diagrama, são
 * vários, e cada fase do módulo 3 tem os seus. A teoria passa por elas na
 * ordem, com um diagrama do mesmo sistema do clube em cada uma — a inscrição
 * para o acampamento —, para que o que muda de um diagrama para outro seja a
 * pergunta que ele responde, e não o assunto.
 *
 * O laboratório do módulo desenha o diagrama de casos de uso e o de classes de
 * outro sistema do clube, e não deste: os atores, os casos de uso e a
 * multiplicidade que a teoria percorre aqui seriam o gabarito, se o exercício
 * fosse sobre a inscrição. É o empréstimo do almoxarifado, e o modelo dele
 * mora em `src/labs/umlDoClube.ts`.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">O que é a UML</h2>
<p class="mb-3">A <strong>UML</strong> (Unified Modeling Language, ou Linguagem
de Modelagem Unificada) é um jeito padronizado de desenhar um software antes e
durante a construção dele. Ela nasceu nos anos 1990, da união das notações de
três autores, e virou padrão em 1997, mantido por um consórcio de empresas, o
OMG.</p>
<p class="mb-3">Duas coisas que ela <strong>não</strong> é: não é linguagem de
programação — não se roda um diagrama —, e não é um método que diz em que ordem
trabalhar. É a notação, e por isso serve tanto ao RUP quanto a uma equipe ágil
que rabisca um diagrama no quadro.</p>
<p class="mb-3">Ser padrão é o que a torna útil: um losango, uma seta com
triângulo, um boneco palito querem dizer a mesma coisa para qualquer pessoa que
conheça a UML, em qualquer empresa.</p>

<h3 class="font-bold mt-4 mb-2">Um diagrama para cada pergunta</h3>
<p class="mb-3">O sistema de inscrição do acampamento, fase por fase:</p>

<p class="mb-1 font-semibold">Requisitos — o diagrama de casos de uso</p>
<p class="mb-3">Responde <em>quem usa o sistema e para fazer o quê</em>. Os
<strong>atores</strong> são bonecos palito do lado de fora (o desbravador, o
tesoureiro, a secretaria); os <strong>casos de uso</strong> são elipses dentro
de um retângulo, que é a fronteira do sistema ("inscrever-se", "pagar a taxa",
"confirmar a vaga"); uma linha liga cada ator ao que ele faz. É o diagrama que
se mostra a quem pediu o sistema, porque não tem nada de técnico.</p>

<p class="mb-1 font-semibold">Análise e projeto — o diagrama de classes</p>
<p class="mb-3">Responde <em>que coisas o sistema guarda e como elas se
ligam</em>. Cada <strong>classe</strong> é um retângulo em três partes: o nome,
os atributos e os métodos. Desbravador tem nome e unidade; Inscrição tem a data
e se está paga. A linha entre elas diz quantos de cada lado — um desbravador
pode ter várias inscrições, uma por acampamento, e cada inscrição é de um
desbravador só. Isso é a <strong>multiplicidade</strong>, escrita nas pontas da
linha (1 de um lado, * do outro).</p>

<p class="mb-1 font-semibold">Análise e projeto — os diagramas do comportamento</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>sequência</strong>: as mensagens trocadas entre as partes, na ordem
do tempo, de cima para baixo — o desbravador pede a inscrição, o sistema
confere a vaga, o tesoureiro recebe o aviso;</li>
<li><strong>atividades</strong>: o fluxo de um processo, com decisões, parecido
com o fluxograma;</li>
<li><strong>estados</strong>: por quais situações uma coisa passa — a inscrição
nasce pendente, vira paga, depois confirmada ou cancelada.</li>
</ul>

<p class="mb-1 font-semibold">Implementação e implantação</p>
<p class="mb-3">O diagrama de <strong>componentes</strong> mostra em que peças o
código se divide; o de <strong>implantação</strong> mostra em que máquinas cada
peça roda — o site no servidor, o banco de dados em outro, o aplicativo no
celular.</p>

<h3 class="font-bold mt-4 mb-2">Não se desenha tudo</h3>
<p class="mb-3">A UML tem mais de uma dezena de diagramas, e nenhum projeto usa
todos. Desenha-se o que responde a uma pergunta que alguém tem. Num sistema do
clube, o de casos de uso e o de classes costumam bastar; num sistema de banco,
a equipe pode precisar de quase todos.</p>
`;

export const modulo4: Module = {
  code: 'AP049.4',
  title: 'A UML',
  description: 'Os diagramas da UML em cada fase do desenvolvimento, e os de um sistema do clube desenhados à mão.',
  lessons: [
    {
      code: 'AP049.4-L1',
      title: 'A UML em cada fase do desenvolvimento',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP049-6.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP049.4-L1-Q1', type: 'multiple_choice',
          prompt: 'O que é a UML?',
          data: { options: [
            { id: 'a', text: 'Um jeito padronizado de desenhar um software.', correct: true },
            { id: 'b', text: 'Uma linguagem de programação.', porque: 'Diagrama não se roda. A UML desenha o software; quem o escreve é outra linguagem.' },
            { id: 'c', text: 'Um método que diz em que ordem trabalhar.', porque: 'A ordem é do processo, como o RUP ou o Scrum. A UML é só a notação.' },
            { id: 'd', text: 'Um banco de dados.', porque: 'A UML pode desenhar os dados, mas não guarda nenhum.' },
          ]},
          explanation: 'É a notação: os mesmos desenhos querem dizer a mesma coisa para todo mundo.',
        },
        {
          id: 'AP049.4-L1-Q2', type: 'matching',
          prompt: 'Ligue cada diagrama à pergunta que ele responde.',
          data: { pairs: [
            { left: 'Casos de uso', right: 'Quem usa o sistema, e para fazer o quê' },
            { left: 'Classes', right: 'Que coisas o sistema guarda e como se ligam' },
            { left: 'Sequência', right: 'Que mensagens as partes trocam, e em que ordem' },
            { left: 'Estados', right: 'Por quais situações uma coisa passa' },
            { left: 'Implantação', right: 'Em que máquinas cada parte roda' },
          ]},
          explanation: 'Cada diagrama responde a uma pergunta, e é por ela que se escolhe qual desenhar.',
        },
        {
          id: 'AP049.4-L1-Q3', type: 'scenario',
          prompt: 'A diretoria quer ver, sem nada técnico, quem vai usar o sistema de inscrição e para quê. Que diagrama se mostra?',
          data: { scenarios: [
            { id: 'a', text: 'O de casos de uso.', correct: true },
            { id: 'b', text: 'O de classes.', porque: 'O de classes fala de atributos e multiplicidade: é para quem vai programar.' },
            { id: 'c', text: 'O de implantação.', porque: 'Ele mostra máquinas e servidores, e não o que cada pessoa faz.' },
            { id: 'd', text: 'O de componentes.', porque: 'Componentes são as peças do código, assunto da implementação.' },
          ]},
          explanation: 'Bonecos e elipses: o diagrama de casos de uso é o que quem pediu o sistema entende.',
        },
        {
          id: 'AP049.4-L1-Q4', type: 'multiple_choice',
          prompt: 'No diagrama de casos de uso, o que é o boneco palito?',
          data: { options: [
            { id: 'a', text: 'Um ator, quem usa o sistema de fora.', correct: true },
            { id: 'b', text: 'Uma classe.', porque: 'A classe é um retângulo em três partes, no diagrama de classes.' },
            { id: 'c', text: 'Um caso de uso.', porque: 'O caso de uso é a elipse: o que o ator faz.' },
            { id: 'd', text: 'Um servidor.', porque: 'Servidor aparece no diagrama de implantação.' },
          ]},
          explanation: 'O ator fica fora da fronteira; os casos de uso, dentro.',
        },
        {
          id: 'AP049.4-L1-Q5', type: 'scenario',
          prompt: 'No diagrama de classes, um desbravador tem várias inscrições e cada inscrição é de um desbravador só. O que se escreve nas pontas da linha?',
          data: { scenarios: [
            { id: 'a', text: '1 do lado do desbravador e * do lado da inscrição.', correct: true },
            { id: 'b', text: '* dos dois lados.', porque: 'Isso diria que uma inscrição pode ser de vários desbravadores, e cada uma é de um só.' },
            { id: 'c', text: '1 dos dois lados.', porque: 'Isso diria que cada desbravador tem uma inscrição só, e ele tem uma por acampamento.' },
            { id: 'd', text: 'Nada: a linha basta.', porque: 'A linha diz que há ligação; a multiplicidade diz quantos de cada lado.' },
          ]},
          explanation: 'A multiplicidade vai na ponta: um desbravador, muitas inscrições.',
        },
        {
          id: 'AP049.4-L1-Q6', type: 'scenario',
          prompt: 'A inscrição nasce pendente, vira paga e depois confirmada ou cancelada. Que diagrama desenha isso?',
          data: { scenarios: [
            { id: 'a', text: 'O de estados.', correct: true },
            { id: 'b', text: 'O de casos de uso.', porque: 'Ele mostra quem faz o quê, e não as situações de uma inscrição.' },
            { id: 'c', text: 'O de implantação.', porque: 'Ele mostra as máquinas onde o sistema roda.' },
            { id: 'd', text: 'O de classes.', porque: 'Ele mostra os atributos da inscrição, e não por quais situações ela passa ao longo do tempo.' },
          ]},
          explanation: 'Pendente, paga, confirmada: cada situação é um estado, e as setas dizem como se passa de uma para outra.',
        },
        {
          id: 'AP049.4-L1-Q7', type: 'true_false',
          prompt: 'Todo projeto precisa desenhar todos os diagramas da UML.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: desenha-se o que responde a uma pergunta que alguém tem. No clube, dois costumam bastar.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'A UML é uma caixa de ferramentas, e não uma lista de obrigações.',
        },
        {
          id: 'AP049.4-L1-Q8', type: 'true_false',
          prompt: 'Uma equipe ágil também pode usar a UML.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: a UML é só a notação, e um diagrama rabiscado no quadro também é UML.' },
          ]},
          explanation: 'A UML não manda em como se trabalha: serve ao RUP e serve ao ágil.',
        },
      ],
    },
    {
      code: 'AP049.4-L2',
      title: 'Desenhando os diagramas do sistema do clube',
      type: 'lab',
      content: '',
      requirementCodes: ['AP049-6.1'],
      labType: 'uml_do_clube',
    },
  ],
};
