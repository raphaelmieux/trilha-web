import type { Module } from '../../types';

/*
 * HM090 módulo 2 — a história da arte digital.
 *
 * O requisito 2 pede uma pesquisa, e quem o cumpre são os dois laboratórios
 * que o dono da plataforma decidiu: o buscador, com páginas confiáveis e não
 * confiáveis misturadas (`labs/pesquisaDaArteDigital.ts`), e o relatório
 * escrito das fichas, na redação guiada. A teoria conta a
 * história que a pesquisa vai encontrar e ensina como se pesquisa, e não cita
 * o 2.1: passar no questionário daria a pesquisa por feita sem pesquisa
 * nenhuma.
 *
 * As datas e os nomes são os que as fontes de museu e de universidade trazem.
 * A questão de ordenar não carrega o ano, pela trava de `qualidade.test.ts`:
 * com o ano escrito, ordenar é ler números.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">De onde veio a arte digital</h2>
<p class="mb-3">A arte digital é nova: tem uns setenta anos. Os primeiros
artistas a usarem máquinas eletrônicas trabalhavam em laboratórios e
universidades, porque era só lá que havia computador.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Anos 1950</strong> — o americano Ben Laposky fotografa as linhas de
luz que um osciloscópio, aparelho de laboratório, desenha na tela. Chamou as
fotos de "abstrações eletrônicas".</li>
<li><strong>1963</strong> — Ivan Sutherland cria o Sketchpad, o primeiro programa
em que se desenha direto na tela, com uma caneta de luz.</li>
<li><strong>1965</strong> — as primeiras exposições de desenhos feitos por
computador, na Alemanha e nos Estados Unidos, com Georg Nees, Frieder Nake e
A. Michael Noll. Eram desenhos de linhas, traçados por uma máquina de plotar a
partir de um programa.</li>
<li><strong>1968</strong> — a exposição <em>Cybernetic Serendipity</em>, em
Londres, mostra ao público obras feitas com computador, música e robôs.</li>
<li><strong>Fim dos anos 1960</strong> — no Brasil, Waldemar Cordeiro faz obras
com o computador da Universidade de São Paulo, e em 1971 organiza a exposição
<em>Arteônica</em>.</li>
<li><strong>1975</strong> — o matemático Benoît Mandelbrot dá o nome de
<em>fractal</em> às formas que se repetem dentro de si mesmas, e o computador
passa a desenhá-las.</li>
<li><strong>Anos 1980</strong> — o computador pessoal chega às casas. Em 1985, o
pintor Andy Warhol faz um retrato num computador Amiga, diante do público.</li>
<li><strong>Anos 1990</strong> — os programas de pintura e de foto se espalham,
e em 1995 sai <em>Toy Story</em>, o primeiro longa-metragem todo animado em
computador.</li>
<li><strong>De 2000 para cá</strong> — a internet, os celulares, a realidade
virtual e as salas imersivas, em que a obra cobre as paredes e o chão.</li>
</ul>

<h2 class="text-xl font-bold mb-3 mt-6">Como se pesquisa uma história</h2>
<p class="mb-3">Pesquisar não é copiar a primeira página que aparece. É juntar o
que fontes confiáveis dizem, conferir, e contar com as suas palavras.</p>
<h3 class="font-bold mt-4 mb-2">Onde procurar</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>museus</strong> e <strong>universidades</strong>: guardam as obras e
estudam a história delas;</li>
<li><strong>enciclopédias e revistas</strong> que dizem de onde tiraram cada
informação;</li>
<li>a página do <strong>próprio artista</strong>, para o que ele diz da obra dele.</li>
</ul>
<h3 class="font-bold mt-4 mb-2">Como saber se a página é confiável</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>tem <strong>autor</strong> e diz quem ele é;</li>
<li>tem <strong>data</strong>;</li>
<li><strong>cita as fontes</strong> do que afirma;</li>
<li>não está ali para <strong>vender</strong> nada.</li>
</ul>
<p class="mb-3">Uma data ou um nome importante se confere em <strong>duas fontes
diferentes</strong>. Quando elas discordam, vale a que mostra de onde tirou a
informação.</p>
<h3 class="font-bold mt-4 mb-2">A ficha de cada fonte</h3>
<p class="mb-3">Para cada página lida, anote: o título, quem escreveu, a data, o
endereço e o que você aprendeu ali, com as suas palavras. Frase copiada vai
entre aspas, com o nome de quem escreveu. É das fichas que sai o relatório, e é
por elas que o instrutor confere de onde veio cada parte.</p>
`;

export const modulo2: Module = {
  code: 'HM090.2',
  title: 'A história da arte digital',
  description: 'Dos primeiros desenhos feitos por computador às obras de hoje, numa pesquisa com fontes de verdade e num relatório escrito delas.',
  lessons: [
    {
      code: 'HM090.2-L1',
      title: 'Como se pesquisa a história de uma arte',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.2-L1-Q1', type: 'ordering',
          prompt: 'Ordene estes momentos da arte digital, do mais antigo ao mais novo.',
          data: { items: [
            { id: 'a', text: 'As fotos das linhas de luz do osciloscópio', order: 1 },
            { id: 'b', text: 'O Sketchpad, primeiro desenho direto na tela', order: 2 },
            { id: 'c', text: 'A exposição Cybernetic Serendipity, em Londres', order: 3 },
            { id: 'd', text: 'O retrato de Andy Warhol num Amiga', order: 4 },
            { id: 'e', text: 'Toy Story, o primeiro longa todo em computador', order: 5 },
          ]},
          explanation: 'Do laboratório à casa, e da casa ao cinema.',
        },
        {
          id: 'HM090.2-L1-Q2', type: 'multiple_choice',
          prompt: 'Por que os primeiros artistas digitais trabalhavam em universidades e laboratórios?',
          data: { options: [
            { id: 'a', text: 'Porque só lá havia computador.', correct: true },
            { id: 'b', text: 'Porque era proibido fazer arte em casa.', porque: 'Não era proibido. O que não havia era computador em casa.' },
            { id: 'c', text: 'Porque lá ensinavam pintura a óleo.', porque: 'O motivo era a máquina, e não a pintura.' },
            { id: 'd', text: 'Porque as galerias não existiam.', porque: 'Galerias existiam, e foi nelas que essas obras foram expostas.' },
          ]},
          explanation: 'Antes dos anos 1980, computador era coisa de laboratório.',
        },
        {
          id: 'HM090.2-L1-Q3', type: 'multiple_choice',
          prompt: 'Quem foi Waldemar Cordeiro na história da arte digital?',
          data: { options: [
            { id: 'a', text: 'Um dos primeiros artistas do Brasil a usar o computador.', correct: true },
            { id: 'b', text: 'O inventor do primeiro computador pessoal no Brasil.', porque: 'Ele era artista, e usava o computador da universidade.' },
            { id: 'c', text: 'O matemático que deu nome aos fractais pela primeira vez.', porque: 'Quem deu o nome foi Benoît Mandelbrot.' },
            { id: 'd', text: 'O diretor do primeiro filme feito todo em computador.', porque: 'Esse filme foi Toy Story, nos Estados Unidos.' },
          ]},
          explanation: 'Cordeiro organizou a exposição Arteônica, em São Paulo.',
        },
        {
          id: 'HM090.2-L1-Q4', type: 'multiple_choice',
          prompt: 'Qual destas páginas é a fonte mais confiável sobre a história da arte digital?',
          data: { options: [
            { id: 'a', text: 'A de um museu, com autor, data e fontes.', correct: true },
            { id: 'b', text: 'A de uma loja que vende mesas digitalizadoras.', porque: 'Ela está ali para vender, e não para ensinar história.' },
            { id: 'c', text: 'Um texto sem autor que aparece em primeiro.', porque: 'Aparecer em primeiro não diz nada sobre ser confiável.' },
            { id: 'd', text: 'Um comentário numa rede social de um anônimo.', porque: 'Sem autor e sem fonte, não dá para conferir.' },
          ]},
          explanation: 'Autor, data, fontes e nada para vender.',
        },
        {
          id: 'HM090.2-L1-Q5', type: 'scenario',
          prompt: 'Duas páginas dão anos diferentes para a mesma exposição. O que o Davi faz?',
          data: { scenarios: [
            { id: 'a', text: 'Fica com a que mostra de onde tirou a data.', correct: true },
            { id: 'b', text: 'Fica com a que apareceu primeiro na busca.', porque: 'A ordem da busca não diz quem está certo.' },
            { id: 'c', text: 'Escreve os dois anos e não pensa mais nisso.', porque: 'Uma das duas está errada, e cabe a ele descobrir qual.' },
            { id: 'd', text: 'Inventa um ano no meio dos dois.', porque: 'Inventar é o contrário de pesquisar.' },
          ]},
          explanation: 'Quando as fontes discordam, vale a que mostra de onde tirou.',
        },
        {
          id: 'HM090.2-L1-Q6', type: 'true_false',
          prompt: 'Copiar o parágrafo de um site, sem aspas e sem o nome de quem escreveu, é fazer pesquisa.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: pesquisa conta com as suas palavras, e a frase copiada leva aspas e o nome do autor.' },
          ]},
          explanation: 'Copiar sem crédito é plágio.',
        },
        {
          id: 'HM090.2-L1-Q7', type: 'matching',
          prompt: 'Ligue cada parte da ficha ao que ela guarda.',
          data: { pairs: [
            { left: 'Título e autor', right: 'Quem escreveu a página' },
            { left: 'Data', right: 'Quando a página foi escrita' },
            { left: 'Endereço', right: 'Onde reencontrar a página' },
            { left: 'O que aprendi', right: 'A informação, com as suas palavras' },
          ]},
          explanation: 'É das fichas que sai o relatório.',
        },
      ],
    },
    {
      code: 'HM090.2-L2',
      title: 'Pesquisando a história da arte digital',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-2.1'],
      labType: 'pesquisa_da_arte_digital',
    },
    {
      code: 'HM090.2-L3',
      title: 'Escrevendo a história da arte digital',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-2.1'],
      labType: 'relatorio_da_arte_digital',
    },
  ],
};
