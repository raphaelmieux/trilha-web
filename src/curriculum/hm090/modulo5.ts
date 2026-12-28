import type { Module } from '../../types';

/*
 * HM090 módulo 5 — a arte digital no mundo.
 *
 * Requisitos 10, 11 e 12 na lição de teoria: as comunidades virtuais, a arte
 * contemporânea, e a fusão de arte, ciência e tecnologia. O requisito 8 —
 * apresentar cinco obras com autor e nome — é do laboratório, um caderno que
 * guarda o título, o autor, o ano, o tipo e o link da fonte oficial de cada
 * obra (`labs/obrasDeArteDigital.ts`); o dono da plataforma decidiu que a plataforma não hospeda imagem de
 * ninguém. A teoria não cita o 8.1, pela razão de sempre.
 *
 * As comunidades virtuais têm idade mínima, e a lição diz isso: a maior parte
 * das redes pede treze anos, e o público daqui começa aos dez. O conselho é o
 * que dá para seguir — postar com os pais ou pelo perfil do clube.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">As comunidades virtuais</h2>
<p class="mb-3">Uma <strong>comunidade virtual</strong> é um grupo de pessoas que
se encontra pela internet em volta de um interesse. Para a arte digital, elas
fazem o que as galerias e as escolas de arte faziam sozinhas:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>mostram</strong> a obra a gente do mundo inteiro, de graça;</li>
<li>trazem <strong>comentários</strong> de outros artistas, que ajudam a melhorar;</li>
<li><strong>ensinam</strong>: tutoriais, vídeos de processo, pincéis e dicas trocadas;</li>
<li>fazem <strong>desafios</strong>, como desenhar um tema por dia durante um mês;</li>
<li>levam a <strong>trabalho</strong>: o portfólio publicado é por onde muito
artista é chamado para o primeiro emprego.</li>
</ul>
<p class="mb-3">Uma obra boa chega a milhares de pessoas sem passar por museu
nenhum, e é por isso que tantos artistas digitais começaram assim.</p>
<h3 class="font-bold mt-4 mb-2">Com cuidado</h3>
<p class="mb-3">A maior parte das redes pede <strong>treze anos</strong> para
criar conta. Antes disso, publique com os seus pais ou pelo perfil do clube.
Nunca ponha nome completo, escola, endereço ou foto do uniforme junto da obra. E
dê o crédito: quem repostar a arte de outro diz de quem ela é.</p>

<h2 class="text-xl font-bold mb-3 mt-6">A arte contemporânea</h2>
<p class="mb-3"><strong>Arte contemporânea</strong> é a arte do nosso tempo, de
meados do século XX para cá. Ela mudou o que se espera de uma obra:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>a <strong>ideia</strong> e o <strong>processo</strong> valem tanto quanto o
objeto pronto;</li>
<li>ela <strong>mistura</strong> linguagens: imagem, som, movimento, texto;</li>
<li>o <strong>público participa</strong>, e a obra pode mudar com ele;</li>
<li>ela usa a <strong>tecnologia do seu tempo</strong> para falar do seu tempo.</li>
</ul>
<p class="mb-3">A arte digital nasceu nesse tempo, e só se entende com essas
ideias. Uma obra que é um programa, que muda a cada vez, que não tem um
original único, que só existe quando alguém participa — nada disso caberia na
ideia antiga de quadro na parede. É a arte contemporânea que abre espaço para
ela.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Arte, ciência e tecnologia</h2>
<p class="mb-3">Cada vez que a ciência inventa uma ferramenta, a arte ganha uma
forma nova:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>a <strong>matemática</strong> dos fractais virou imagem;</li>
<li>os <strong>algoritmos</strong> viraram arte generativa;</li>
<li>os <strong>sensores</strong> e as câmeras deram a arte interativa;</li>
<li>a <strong>realidade virtual</strong> deu a arte imersiva;</li>
<li>a <strong>impressora 3D</strong> leva o modelo digital para a mão;</li>
<li>a <strong>inteligência artificial</strong> abre perguntas novas sobre
autoria.</li>
</ul>
<p class="mb-3">E o caminho tem duas mãos: artistas e cientistas trabalham
juntos em laboratórios, e muitas ferramentas — o primeiro programa de desenho
na tela, os primeiros filmes em 3D — nasceram de gente que queria fazer arte
com a máquina.</p>
`;

export const modulo5: Module = {
  code: 'HM090.5',
  title: 'A arte digital no mundo',
  description: 'As comunidades virtuais, a arte contemporânea, a ciência e a tecnologia, e cinco obras de verdade com o nome do autor e da obra.',
  lessons: [
    {
      code: 'HM090.5-L1',
      title: 'Comunidades, arte contemporânea e ciência',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM090-10.1', 'HM090-11.1', 'HM090-12.1'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.5-L1-Q1', type: 'multiple_choice',
          prompt: 'Como as comunidades virtuais ajudam a divulgar a arte digital?',
          data: { options: [
            { id: 'a', text: 'Levam a obra a gente do mundo inteiro, de graça.', correct: true },
            { id: 'b', text: 'Tiram a obra da internet para pôr num museu.', porque: 'É o contrário: elas mostram sem passar por museu.' },
            { id: 'c', text: 'Só deixam publicar quem já é artista famoso.', porque: 'Qualquer um mostra a obra, e muitos começaram assim.' },
            { id: 'd', text: 'Vendem a obra sem o artista ficar sabendo.', porque: 'Isso seria roubo, e não divulgação.' },
          ]},
          explanation: 'Mostrar, comentar, ensinar e levar a trabalho.',
        },
        {
          id: 'HM090.5-L1-Q2', type: 'scenario',
          prompt: 'O Léo tem onze anos e quer mostrar os desenhos dele numa rede que pede treze. O que ele faz?',
          data: { scenarios: [
            { id: 'a', text: 'Publica com os pais ou pelo perfil do clube.', correct: true },
            { id: 'b', text: 'Cria a conta dizendo que tem treze anos.', porque: 'Mentir a idade tira dele a proteção que a regra dá.' },
            { id: 'c', text: 'Publica com o nome completo e a escola.', porque: 'Dados pessoais não vão junto da obra.' },
            { id: 'd', text: 'Desiste de desenhar até fazer treze.', porque: 'Ele pode desenhar e mostrar, com quem cuida dele.' },
          ]},
          explanation: 'Com os pais ou com o clube, e sem dados pessoais.',
        },
        {
          id: 'HM090.5-L1-Q3', type: 'true_false',
          prompt: 'Ao repostar a arte de outra pessoa, é preciso dizer de quem ela é.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: sem crédito, quem vê acha que a obra é de quem repostou.' },
          ]},
          explanation: 'O crédito é parte de respeitar a autoria.',
        },
        {
          id: 'HM090.5-L1-Q4', type: 'multiple_choice',
          prompt: 'Por que a arte digital só se entende dentro da arte contemporânea?',
          data: { options: [
            { id: 'a', text: 'Porque nela a ideia, o processo e a participação também contam.', correct: true },
            { id: 'b', text: 'Porque a arte contemporânea proíbe a pintura com pincel.', porque: 'Pincel continua valendo. O que mudou foi o que se espera da obra.' },
            { id: 'c', text: 'Porque toda arte contemporânea é feita no computador.', porque: 'Muita arte contemporânea não usa computador nenhum.' },
            { id: 'd', text: 'Porque a arte digital é mais antiga que o século XX.', porque: 'Ela começou nos anos 1950: é do nosso tempo.' },
          ]},
          explanation: 'Obra que é programa, que muda e que pede o público cabe nessas ideias.',
        },
        {
          id: 'HM090.5-L1-Q5', type: 'true_false',
          prompt: 'Na arte contemporânea, a obra precisa ser um objeto único, como um quadro, para valer como arte.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: a ideia e o processo contam, e a obra digital nem tem original único.' },
          ]},
          explanation: 'É essa abertura que dá lugar à arte digital.',
        },
        {
          id: 'HM090.5-L1-Q6', type: 'matching',
          prompt: 'Ligue cada avanço da ciência à arte que ele trouxe.',
          data: { pairs: [
            { left: 'Matemática dos fractais', right: 'Arte fractal' },
            { left: 'Sensores e câmeras', right: 'Arte interativa' },
            { left: 'Realidade virtual', right: 'Arte imersiva' },
            { left: 'Algoritmos', right: 'Arte generativa' },
          ]},
          explanation: 'Cada ferramenta nova abre uma forma de arte.',
        },
        {
          id: 'HM090.5-L1-Q7', type: 'multiple_choice',
          prompt: 'Como a fusão de arte, ciência e tecnologia amplia a arte digital?',
          data: { options: [
            { id: 'a', text: 'Cada ferramenta nova abre uma forma nova de arte.', correct: true },
            { id: 'b', text: 'A ciência substitui o artista por uma máquina.', porque: 'A máquina é ferramenta; a ideia continua sendo do artista.' },
            { id: 'c', text: 'A tecnologia deixa a arte igual em todo lugar.', porque: 'É o contrário: ela multiplica as formas.' },
            { id: 'd', text: 'A arte deixa de precisar de qualquer ideia.', porque: 'Toda forma nova ainda pede a ideia de alguém.' },
          ]},
          explanation: 'Fractal, interativa, imersiva, generativa: todas vieram assim.',
        },
      ],
    },
    {
      code: 'HM090.5-L2',
      title: 'Apresentando cinco obras de arte digital',
      type: 'lab',
      content: '',
      requirementCodes: ['HM090-8.1'],
      labType: 'obras_de_arte_digital',
    },
  ],
};
