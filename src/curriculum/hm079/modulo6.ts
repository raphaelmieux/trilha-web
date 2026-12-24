import type { Module } from '../../types';

/*
 * HM079 módulo 6 — a avaliação dos profissionais.
 *
 * Requisito 10: levar os desenhos a profissionais da área e apresentar ao
 * instrutor os comentários e as alterações propostas. O dono da plataforma
 * decidiu por uma banca simulada no laboratório, em que cada comentário sai do
 * que o desenho de fato tem e cada alteração proposta é feita; a teoria
 * prepara para ela e para a banca de verdade, que a lição recomenda procurar.
 *
 * A teoria não cita o 10.1, pela razão escrita nos módulos 4 e 5: quem cumpre
 * o requisito é o laboratório.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Quem são os profissionais</h2>
<p class="mb-3">Três tipos de profissional olham um desenho vetorial de jeitos
diferentes, e os três ajudam:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>o <strong>ilustrador</strong> olha o desenho em si: a proporção, o traço, o
detalhe, se o animal parece vivo;</li>
<li>o <strong>designer gráfico</strong> olha a comunicação: se o cartaz se lê de
longe, se o emblema funciona pequeno, se as cores combinam e têm contraste;</li>
<li>quem trabalha numa <strong>gráfica</strong> ou em comunicação visual olha o
arquivo: se está em vetor de verdade, se o texto está em curvas, se tem nó
sobrando, se o formato é o que a máquina aceita.</li>
</ul>
<p class="mb-3">Para achar um, pergunte no clube, na igreja ou na escola: muitos
pais, ex-desbravadores e professores trabalham com isso. A gráfica que faz as
faixas do clube também costuma ter alguém disposto a olhar.</p>

<h3 class="font-bold mt-4 mb-2">Como pedir a avaliação</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>leve o <strong>arquivo</strong>, e não só a imagem: quem é da gráfica quer
abrir e ver os nós;</li>
<li>diga <strong>para que serve</strong> cada desenho: "este cartaz vai ficar na
porta da igreja" muda o que o profissional olha;</li>
<li>faça uma <strong>pergunta específica</strong>, além do "o que você achou?":
"a data se lê de longe?";</li>
<li><strong>anote</strong> o que ele disse, com as palavras dele, e de quem
veio cada comentário.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O que fazer com os comentários</h3>
<p class="mb-3">Nem todo comentário é igual. Separe três tipos:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>problema</strong>: algo que impede o desenho de cumprir a tarefa — a
data que não se lê, o texto que não está em curvas. Esse se conserta;</li>
<li><strong>sugestão</strong>: algo que melhora — "a sombra ficaria melhor um
tom mais escura". Esse se testa, e se decide;</li>
<li><strong>gosto</strong>: "eu prefiro azul". Esse se ouve, e a decisão é sua.</li>
</ul>
<p class="mb-3">Apresentar ao instrutor é mostrar o desenho de antes, o
comentário e o desenho de depois, e dizer o que mudou e por quê. O comentário
que você decidiu não seguir também se apresenta, com o motivo: decidir não
mudar, sabendo por quê, também é trabalho de quem desenha.</p>
`;

export const modulo6: Module = {
  code: 'HM079.6',
  title: 'A avaliação dos profissionais',
  description: 'Levar os desenhos a quem trabalha com isso, ouvir o que dizem e mostrar o que se mudou por causa disso.',
  lessons: [
    {
      code: 'HM079.6-L1',
      title: 'O que um profissional olha num desenho',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.6-L1-Q1', type: 'matching',
          prompt: 'Ligue cada profissional ao que ele mais olha.',
          data: { pairs: [
            { left: 'Ilustrador', right: 'A proporção, o traço e o detalhe' },
            { left: 'Designer gráfico', right: 'Se o desenho comunica e se lê' },
            { left: 'Gráfica', right: 'Se o arquivo está pronto para a máquina' },
          ]},
          explanation: 'Três olhares diferentes sobre o mesmo desenho.',
        },
        {
          id: 'HM079.6-L1-Q2', type: 'scenario',
          prompt: 'A Lia vai mostrar o cartaz a um designer. O que ela leva?',
          data: { scenarios: [
            { id: 'a', text: 'O arquivo, dizendo onde o cartaz vai ficar.', correct: true },
            { id: 'b', text: 'Uma foto do cartaz na tela do celular.', porque: 'A foto não deixa abrir o arquivo nem ver os nós.' },
            { id: 'c', text: 'Só o nome do evento.', porque: 'Sem o desenho, não há o que avaliar.' },
            { id: 'd', text: 'Os outros dois desenhos, mas não o cartaz.', porque: 'A avaliação é do desenho que ela quer melhorar.' },
          ]},
          explanation: 'Arquivo e para que serve: os dois mudam o que o profissional olha.',
        },
        {
          id: 'HM079.6-L1-Q3', type: 'multiple_choice',
          prompt: 'Qual destas é uma pergunta específica para o profissional?',
          data: { options: [
            { id: 'a', text: 'A data se lê de longe?', correct: true },
            { id: 'b', text: 'O que você achou?', porque: 'Serve para começar, mas não diz o que você quer saber.' },
            { id: 'c', text: 'Está bonito?', porque: 'Bonito é gosto. A pergunta específica diz o que se quer conferir.' },
            { id: 'd', text: 'Você gostou?', porque: 'Gostar ou não pouco ajuda a decidir o que mudar.' },
          ]},
          explanation: 'Pergunta específica traz resposta que dá para usar.',
        },
        {
          id: 'HM079.6-L1-Q4', type: 'matching',
          prompt: 'Ligue cada comentário ao tipo dele.',
          data: { pairs: [
            { left: 'O texto não está em curvas, e a gráfica não tem a fonte', right: 'Problema' },
            { left: 'A sombra ficaria melhor um tom mais escura', right: 'Sugestão' },
            { left: 'Eu prefiro o emblema em azul', right: 'Gosto' },
          ]},
          explanation: 'Problema se conserta; sugestão se testa; gosto se ouve.',
        },
        {
          id: 'HM079.6-L1-Q5', type: 'scenario',
          prompt: 'O profissional disse que preferia o fundo roxo, e o Caio decidiu manter o verde da unidade. O que ele apresenta ao instrutor?',
          data: { scenarios: [
            { id: 'a', text: 'O comentário e por que decidiu manter o verde.', correct: true },
            { id: 'b', text: 'Nada: comentário não seguido não se mostra.', porque: 'Mostrar a decisão, com o motivo, faz parte do trabalho.' },
            { id: 'c', text: 'Um fundo roxo, para agradar.', porque: 'Gosto se ouve, e a decisão é de quem desenha.' },
            { id: 'd', text: 'Só os comentários que ele seguiu.', porque: 'Esconder o resto apaga uma decisão que ele tomou.' },
          ]},
          explanation: 'Decidir não mudar, sabendo por quê, também se apresenta.',
        },
        {
          id: 'HM079.6-L1-Q6', type: 'true_false',
          prompt: 'Apresentar ao instrutor é mostrar o desenho de antes, o comentário e o desenho de depois.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: é assim que se vê o que o comentário mudou.' },
          ]},
          explanation: 'Antes, comentário, depois, e o porquê.',
        },
        {
          id: 'HM079.6-L1-Q7', type: 'multiple_choice',
          prompt: 'Onde é mais fácil achar um profissional para avaliar os desenhos?',
          data: { options: [
            { id: 'a', text: 'Perguntando no clube, na igreja, na escola e na gráfica das faixas.', correct: true },
            { id: 'b', text: 'Mandando o desenho para desconhecidos na internet.', porque: 'Desconhecido na internet não é avaliação de profissional, e expõe o seu trabalho.' },
            { id: 'c', text: 'Não precisa: o próprio desenhista se avalia.', porque: 'O requisito pede o olhar de quem trabalha com isso.' },
            { id: 'd', text: 'Só em agências de publicidade grandes.', porque: 'Muita gente perto de você trabalha com isso.' },
          ]},
          explanation: 'Pais, ex-desbravadores, professores e a gráfica que o clube já conhece.',
        },
      ],
    },
    {
      code: 'HM079.6-L2',
      title: 'Submetendo os desenhos à banca de profissionais',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-10.1'],
      labType: 'banca_de_profissionais',
    },
  ],
};
