import type { Module } from '../../types';

/*
 * AP064 módulo 8 — sites e a pregação do evangelho (8.1).
 *
 * O documento pergunta se criar sites pode ajudar na pregação, como, e pede
 * exemplos que já existem. Os exemplos são sites que existem de verdade e são
 * da própria igreja ou de quem trabalha com ela, e a lição os cita pelo que
 * cada um faz, e não pelo que o site tem na página inicial hoje — página
 * inicial muda toda semana. Os cuidados vêm junto, porque um site de clube
 * fala em nome da igreja: o que se escreve é verdade, respeita quem lê, e
 * foto de criança só vai com autorização.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">A mensagem que chega a quem não vai à igreja</h2>
<p class="mb-3">Muita gente procura na internet o que nunca perguntaria em voz
alta: o que a Bíblia diz sobre ansiedade, onde há uma igreja perto, que horas
começa o culto. Um site pode estar lá na hora da pergunta — de dia ou de
madrugada, em qualquer cidade —, e é assim que ele ajuda a pregar o
evangelho: leva a mensagem aonde a pessoa já está.</p>

<h3 class="font-bold mt-4 mb-2">Como um site ajuda</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Dá acesso à Bíblia e ao estudo.</strong> Ler, ouvir, comparar
versões, seguir um plano de leitura.</li>
<li><strong>Leva conteúdo que alimenta a fé.</strong> Programas, músicas,
mensagens e estudos que se veem quando se pode.</li>
<li><strong>Mostra onde a igreja está.</strong> O endereço, o horário e quem
procurar — o primeiro passo de quem quer visitar.</li>
<li><strong>Mostra a igreja agindo.</strong> As ações sociais, o clube
ajudando o bairro, o que os desbravadores fazem na comunidade. O testemunho do
que se faz fala junto com o que se diz.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Exemplos que já existem na rede</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>adventistas.org</strong> — o portal da Igreja Adventista na
América do Sul, com notícias, estudos e a busca de igrejas por cidade.</li>
<li><strong>novotempo.com</strong> — a rede Novo Tempo, com a TV e a rádio ao
vivo, programas e estudos bíblicos.</li>
<li><strong>adventist.org</strong> — o site da igreja mundial, em inglês e
outras línguas.</li>
<li><strong>bible.com</strong> — a Bíblia da YouVersion, em centenas de
línguas, com planos de leitura e o aplicativo de celular.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">E o site do clube?</h3>
<p class="mb-3">O site do clube também prega: mostra o que os desbravadores
fazem, convida para o clube e para a igreja, e põe o versículo do ano na página
inicial. Três cuidados não são opcionais, porque o site fala em nome da
igreja:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Verdade.</strong> Nada inventado, nada exagerado, e a fonte do
que se cita.</li>
<li><strong>Respeito.</strong> Convida, e não ataca outras igrejas nem quem
pensa diferente.</li>
<li><strong>Cuidado com quem aparece.</strong> Foto e nome de criança só com
autorização dos responsáveis.</li>
</ul>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> sim, um site ajuda a pregar,
porque leva a Bíblia, o estudo, o endereço da igreja e o que ela faz aonde a
pessoa já procura. E, como fala em nome da igreja, diz a verdade, respeita, e
protege quem aparece nele.</p>
</div>
`;

export const modulo8: Module = {
  code: 'AP064.8',
  title: 'Sites que anunciam o evangelho',
  description: 'Como um site pode ajudar na pregação, e exemplos que já existem.',
  lessons: [
    {
      code: 'AP064.8-L1',
      title: 'Um site pode anunciar o evangelho?',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-8.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.8-L1-Q1', type: 'multiple_choice',
          prompt: 'Por que um site ajuda a levar o evangelho a quem não vai à igreja?',
          data: { options: [
            { id: 'a', text: 'Ele está onde a pessoa já procura.', correct: true },
            { id: 'b', text: 'Porque quem tem um site não precisa mais conversar com ninguém sobre a Bíblia.',
              porque: 'O site não substitui a conversa. Ele abre a porta para ela.' },
            { id: 'c', text: 'Porque todo site aparece primeiro na busca.',
              porque: 'Nenhum site aparece primeiro sempre. O que importa é estar lá na hora da pergunta.' },
            { id: 'd', text: 'Porque site não custa nada.',
              porque: 'Custa domínio, hospedagem e tempo. O motivo é alcançar quem procura.' },
          ]},
          explanation: 'O site está disponível de dia e de madrugada, em qualquer cidade.',
        },
        {
          id: 'AP064.8-L1-Q2', type: 'matching',
          prompt: 'Ligue cada site ao que ele oferece.',
          data: { pairs: [
            { left: 'bible.com', right: 'A Bíblia em centenas de línguas, com planos de leitura' },
            { left: 'novotempo.com', right: 'A TV e a rádio Novo Tempo ao vivo' },
            { left: 'adventistas.org', right: 'O portal da igreja na América do Sul, com a busca de igrejas' },
            { left: 'adventist.org', right: 'O site da igreja mundial' },
          ]},
          explanation: 'Cada um prega de um jeito: a Bíblia, os programas, o endereço, a notícia.',
        },
        {
          id: 'AP064.8-L1-Q3', type: 'multiple_choice',
          prompt: 'Uma pessoa quer visitar a igreja no sábado. O que o site precisa mostrar a ela?',
          data: { options: [
            { id: 'a', text: 'O endereço, o horário e quem procurar.', correct: true },
            { id: 'b', text: 'A história completa da denominação, desde a fundação, com todas as datas.',
              porque: 'A história pode ter seu lugar. Quem quer visitar precisa saber onde e quando.' },
            { id: 'c', text: 'Só o versículo do ano.',
              porque: 'O versículo é bonito, mas não diz aonde ir.' },
            { id: 'd', text: 'O cadastro do clube.',
              porque: 'O cadastro é para membro. A visita pede endereço e horário.' },
          ]},
          explanation: 'É o primeiro passo de quem quer visitar.',
        },
        {
          id: 'AP064.8-L1-Q4', type: 'true_false',
          prompt: 'O site do clube pode publicar a foto e o nome de um desbravador sem pedir aos responsáveis, porque é para pregar.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'O bom motivo não dispensa a autorização. Criança só aparece com o consentimento dos responsáveis.' },
          ]},
          explanation: 'O site fala em nome da igreja, e protege quem aparece nele.',
        },
        {
          id: 'AP064.8-L1-Q5', type: 'multiple_choice',
          prompt: 'Como o site do clube convida sem atacar ninguém?',
          data: { options: [
            { id: 'a', text: 'Mostra o que o clube faz.', correct: true },
            { id: 'b', text: 'Explica, numa página própria, tudo o que as outras igrejas da cidade ensinam de errado.',
              porque: 'Atacar afasta. O convite é o que o clube é e faz.' },
            { id: 'c', text: 'Esconde que é de uma igreja.',
              porque: 'Esconder não é respeito. O site diz de quem é e convida.' },
            { id: 'd', text: 'Não fala de fé.',
              porque: 'Pode e deve falar de fé, com respeito a quem pensa diferente.' },
          ]},
          explanation: 'O testemunho do que se faz fala junto com o que se diz.',
        },
        {
          id: 'AP064.8-L1-Q6', type: 'multiple_choice',
          prompt: 'O site do clube vai citar uma notícia sobre a ação social da igreja. O que não pode faltar?',
          data: { options: [
            { id: 'a', text: 'A fonte da notícia.', correct: true },
            { id: 'b', text: 'Números maiores do que os de verdade, para a ação parecer mais importante.',
              porque: 'Exagerar é mentir. O site diz a verdade e a fonte.' },
            { id: 'c', text: 'Uma animação.',
              porque: 'Animação é enfeite. O que dá confiança é a fonte.' },
            { id: 'd', text: 'Uma música de fundo.',
              porque: 'Não muda a confiança na notícia. A fonte muda.' },
          ]},
          explanation: 'Verdade é o primeiro cuidado de quem fala em nome da igreja.',
        },
        {
          id: 'AP064.8-L1-Q7', type: 'multiple_choice',
          prompt: 'Qual destas é uma forma de um site pregar o evangelho?',
          data: { options: [
            { id: 'a', text: 'Oferecer um plano de leitura da Bíblia.', correct: true },
            { id: 'b', text: 'Mostrar anúncios de produtos que não têm nada a ver com a igreja.',
              porque: 'Anúncio sem relação distrai. Plano de leitura leva à Bíblia.' },
            { id: 'c', text: 'Pedir a senha do e-mail do visitante.',
              porque: 'Nenhum site sério pede isso. É golpe, como a AP034 mostrou.' },
            { id: 'd', text: 'Ter só a página inicial.',
              porque: 'Uma página sozinha raramente leva a Bíblia ou o estudo a alguém.' },
          ]},
          explanation: 'Dar acesso à Bíblia e ao estudo é um dos jeitos mais diretos.',
        },
        {
          id: 'AP064.8-L1-Q8', type: 'true_false',
          prompt: 'Mostrar o que os desbravadores fazem pela comunidade também é uma forma de o site pregar.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'O testemunho do que se faz é pregação, e muitas vezes é o que primeiro chama a atenção.' },
          ]},
          explanation: 'A igreja agindo fala junto com a igreja ensinando.',
        },
      ],
    },
  ],
};
