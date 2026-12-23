import type { Module } from '../../types';

/*
 * AP064 módulo 7 — o projeto escrito do site (7.1).
 *
 * O documento pede capa, justificativa, objetivo e conclusão, e "todos os
 * elementos necessários para o desenvolvimento do site". As quatro partes
 * nomeadas são as de qualquer projeto escrito; as do meio são as que fazem
 * dele um projeto de **site**, e são elas que a lição detalha: para quem é, o
 * mapa das páginas, o conteúdo e quem o escreve, a cara do site, com que ele é
 * feito, onde ele mora, em quanto tempo e com quem. Sem elas a capa embrulha
 * uma intenção, e não um plano que alguém consiga seguir.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Antes de abrir o editor, um papel</h2>
<p class="mb-3">Um site do clube feito sem plano costuma sair assim: a página
inicial bonita, três páginas pela metade e ninguém sabendo quem atualiza a
agenda. O <strong>projeto escrito</strong> é o papel que se faz antes: diz por
que o site existe, para quem, o que ele terá, como será feito e quem cuida dele.
É o que a diretoria lê para aprovar, e o que quem programa segue.</p>

<h3 class="font-bold mt-4 mb-2">As quatro partes que todo projeto tem</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Capa.</strong> O nome do projeto, o clube, quem escreveu, a cidade e
a data. É a primeira coisa que se lê, e a que diz de quem é o papel.</li>
<li><strong>Justificativa.</strong> <em>Por que</em> fazer. Um problema de
verdade: as famílias perguntam a mesma coisa toda semana no grupo, ninguém acha
a autorização do acampamento, quem chega à cidade não acha o clube.</li>
<li><strong>Objetivo.</strong> <em>O que</em> o site vai conseguir, numa frase
que dá para conferir depois: "reunir em um lugar a agenda, as autorizações e o
contato do clube". "Divulgar o clube" é desejo, e não objetivo, porque não se
confere.</li>
<li><strong>Conclusão.</strong> Fecha o projeto: o que se espera do site
pronto e o próximo passo — quem aprova, e quando começa.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O meio: o que faz dele um projeto de site</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Público.</strong> Quem vai usar: as famílias, os desbravadores, a
igreja, quem procura um clube para o filho. Cada um procura uma coisa.</li>
<li><strong>Mapa do site.</strong> A lista das páginas e de como uma leva à
outra: Início, Sobre o clube, Agenda, Galeria, Cadastro, Contato.</li>
<li><strong>Conteúdo.</strong> O que vai em cada página e <em>quem escreve</em>:
a agenda é da secretaria, as fotos são do conselheiro de comunicação.</li>
<li><strong>Layout.</strong> A cara do site: as cores do clube, o emblema, o
rascunho das telas no celular e no computador.</li>
<li><strong>Tecnologia.</strong> Com que se faz: HTML, CSS e JavaScript, um
servidor para o cadastro, ou um CMS.</li>
<li><strong>Domínio e hospedagem.</strong> O endereço e onde os arquivos
moram — registrados no nome de quem responde pelo clube, como o módulo 2
explicou.</li>
<li><strong>Cronograma.</strong> As etapas, com datas: o rascunho, as páginas,
o teste com algumas famílias, a publicação.</li>
<li><strong>Responsáveis.</strong> Quem faz cada parte, e quem cuida do site
depois que ele estiver no ar.</li>
</ul>

<p class="mb-3">A justificativa responde ao <em>porquê</em> e o objetivo ao
<em>o quê</em>; as duas não se repetem. Se o objetivo é só a justificativa
reescrita, falta dizer aonde se quer chegar.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> capa, justificativa, objetivo e
conclusão são o começo e o fim. O que fica no meio — público, mapa, conteúdo,
layout, tecnologia, domínio, cronograma e responsáveis — é o que alguém precisa
para conseguir fazer o site.</p>
</div>
`;

export const modulo7: Module = {
  code: 'AP064.7',
  title: 'O projeto do site do clube',
  description: 'Capa, justificativa, objetivo e conclusão: o projeto escrito do site.',
  lessons: [
    {
      code: 'AP064.7-L1',
      title: 'Capa, justificativa, objetivo e conclusão',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP064-7.1'],
      perguntas: 5,
      questions: [
        {
          id: 'AP064.7-L1-Q1', type: 'multiple_choice',
          prompt: 'Qual parte do projeto responde por que o site precisa existir?',
          data: { options: [
            { id: 'a', text: 'A justificativa.', correct: true },
            { id: 'b', text: 'A capa, porque é nela que aparece o nome do projeto e de quem o escreveu.',
              porque: 'A capa diz de quem é o papel. O porquê está na justificativa.' },
            { id: 'c', text: 'O cronograma.',
              porque: 'O cronograma diz quando. O porquê é a justificativa.' },
            { id: 'd', text: 'O mapa do site.',
              porque: 'O mapa lista as páginas. Não explica por que fazê-las.' },
          ]},
          explanation: 'Justificativa é o problema de verdade que o site resolve.',
        },
        {
          id: 'AP064.7-L1-Q2', type: 'multiple_choice',
          prompt: 'Qual destas frases é um objetivo que dá para conferir depois?',
          data: { options: [
            { id: 'a', text: 'Reunir num lugar a agenda, as autorizações e o contato.', correct: true },
            { id: 'b', text: 'Divulgar o clube para muita gente e deixar todo mundo animado.',
              porque: 'É desejo: não diz como saber se aconteceu.' },
            { id: 'c', text: 'Fazer um site bonito.',
              porque: 'Bonito é gosto. Objetivo diz o que o site vai conseguir.' },
            { id: 'd', text: 'Usar HTML.',
              porque: 'Isso é tecnologia, e não o que o site vai conseguir.' },
          ]},
          explanation: 'Um objetivo bom deixa conferir, depois de pronto, se foi alcançado.',
        },
        {
          id: 'AP064.7-L1-Q3', type: 'matching',
          prompt: 'Ligue cada parte do projeto ao que ela traz.',
          data: { pairs: [
            { left: 'Capa', right: 'O nome do projeto, o clube, quem escreveu e a data' },
            { left: 'Mapa do site', right: 'As páginas e como uma leva à outra' },
            { left: 'Cronograma', right: 'As etapas, com datas' },
            { left: 'Responsáveis', right: 'Quem faz cada parte e quem cuida depois' },
            { left: 'Conclusão', right: 'O que se espera e o próximo passo' },
          ]},
          explanation: 'Cada parte responde a uma pergunta diferente sobre o site.',
        },
        {
          id: 'AP064.7-L1-Q4', type: 'multiple_choice',
          prompt: 'O projeto tem capa, justificativa, objetivo e conclusão, e nada entre eles. O que falta?',
          data: { options: [
            { id: 'a', text: 'O plano do site.', correct: true },
            { id: 'b', text: 'Nada, porque essas são as quatro partes que o documento oficial cita pelo nome.',
              porque: 'O documento também pede "todos os elementos necessários para o desenvolvimento". Sem o meio, ninguém consegue fazer o site.' },
            { id: 'c', text: 'Uma segunda capa.',
              porque: 'A capa já está lá. Falta o público, o mapa, o conteúdo e o resto.' },
            { id: 'd', text: 'Uma conclusão mais longa.',
              porque: 'O tamanho da conclusão não substitui o mapa, o cronograma e os responsáveis.' },
          ]},
          explanation: 'Sem o meio, a capa embrulha uma intenção, e não um plano.',
        },
        {
          id: 'AP064.7-L1-Q5', type: 'true_false',
          prompt: 'No projeto, a parte do conteúdo diz o que vai em cada página e também quem escreve cada coisa.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'Sem dizer quem escreve, a agenda fica parada no primeiro mês.' },
          ]},
          explanation: 'A agenda é da secretaria, as fotos são de quem cuida da comunicação.',
        },
        {
          id: 'AP064.7-L1-Q6', type: 'multiple_choice',
          prompt: 'Em nome de quem o projeto deve prever o registro do domínio?',
          data: { options: [
            { id: 'a', text: 'De quem responde pelo clube.', correct: true },
            { id: 'b', text: 'No nome do desbravador que fez o site, porque foi ele quem programou as páginas.',
              porque: 'Quem fez muda de clube. O domínio fica com quem responde pelo clube, maior de idade.' },
            { id: 'c', text: 'Em nome de ninguém.',
              porque: 'Domínio sempre tem um titular. Precisa ser de quem responde pelo clube.' },
            { id: 'd', text: 'Da empresa de hospedagem.',
              porque: 'A hospedagem guarda os arquivos. O domínio é do clube.' },
          ]},
          explanation: 'O módulo 2 explicou: um adulto responsável, ou a associação, registra.',
        },
        {
          id: 'AP064.7-L1-Q7', type: 'multiple_choice',
          prompt: 'A justificativa diz que as famílias não acham a autorização do acampamento. O objetivo repete: "as famílias não acham a autorização". O que está errado?',
          data: { options: [
            { id: 'a', text: 'O objetivo não diz aonde chegar.', correct: true },
            { id: 'b', text: 'Nada, porque é bom repetir a mesma frase em duas partes do projeto para fixar.',
              porque: 'A justificativa é o porquê, o objetivo é o o quê. Repetida, falta a meta.' },
            { id: 'c', text: 'A justificativa deveria vir depois.',
              porque: 'A ordem está certa. O problema é o objetivo não ter meta.' },
            { id: 'd', text: 'Falta a capa.',
              porque: 'A capa não resolve o objetivo repetido.' },
          ]},
          explanation: 'Um objetivo que serve: "deixar a autorização a dois cliques da página inicial".',
        },
        {
          id: 'AP064.7-L1-Q8', type: 'ordering',
          prompt: 'Ordene as etapas de um cronograma do site do clube.',
          data: { items: [
            { id: 'a', text: 'Aprovar o projeto com a diretoria', order: 1 },
            { id: 'b', text: 'Desenhar o rascunho das telas', order: 2 },
            { id: 'c', text: 'Fazer as páginas', order: 3 },
            { id: 'd', text: 'Testar com algumas famílias', order: 4 },
            { id: 'e', text: 'Publicar o site', order: 5 },
          ]},
          explanation: 'Aprovar antes de fazer, e testar antes de publicar.',
        },
      ],
    },
    {
      code: 'AP064.7-L2',
      title: 'Escrevendo o projeto do site do clube',
      type: 'lab',
      content: '',
      requirementCodes: ['AP064-7.1'],
      labType: 'projeto_do_site',
    },
  ],
};
