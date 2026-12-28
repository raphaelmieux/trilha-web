import type { Module } from '../../types';

/*
 * HM090 módulo 1 — o que é arte digital, e quem a faz.
 *
 * Requisitos 1, 5 e 7 na primeira lição, porque são a mesma pergunta vista de
 * três lados: o que é, por que junta tantos saberes e por que é tão variada.
 * Requisitos 3 e 4 na segunda: o perfil do artista e as carreiras que ele
 * pode seguir.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Arte que nasce no computador</h2>
<p class="mb-3"><strong>Arte digital</strong> é a arte feita ou mostrada com um
aparelho digital: o computador, o tablet, o celular. Pode ser uma pintura feita
com uma caneta na tela, uma foto tratada, uma animação, um jogo, ou uma sala
inteira que muda quando alguém entra.</p>
<p class="mb-3">"Digital" quer dizer que tudo vira número. A cor de cada ponto,
a forma de cada traço e o som de cada nota são guardados como números num
arquivo. Por isso a obra se copia sem perder nada, se muda sem estragar o
original e viaja pela internet.</p>

<h3 class="font-bold mt-4 mb-2">Por que também se chama arte eletrônica</h3>
<p class="mb-3">Ela precisa de aparelhos eletrônicos para existir: para ser
feita e para ser vista. Sem o computador, a tela ou o projetor, não há obra
para olhar. Antes do computador pessoal, artistas já faziam arte com sinais
elétricos — nos anos 1950, um artista fotografava as linhas de luz que um
aparelho de laboratório desenhava numa tela redonda.</p>
<p class="mb-3">No Brasil, Waldemar Cordeiro, um dos primeiros artistas do país a
usar o computador, juntou as duas palavras e chamou essa arte de
<strong>arteônica</strong>: arte mais eletrônica.</p>

<h3 class="font-bold mt-4 mb-2">Por que ela é multidisciplinar</h3>
<p class="mb-3">Multidisciplinar é o que junta várias áreas do saber. A arte
digital junta a arte com a matemática, a física, a música e a programação:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>um <strong>fractal</strong> é uma conta de matemática repetida muitas vezes;</li>
<li>uma <strong>animação</strong> precisa de desenho, de movimento e de som;</li>
<li>um <strong>jogo</strong> junta ilustrador, programador, músico e quem escreve
a história.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Por que ela é tão abrangente e diversificada</h3>
<p class="mb-3">O computador faz o trabalho de muitas ferramentas — o pincel, a
câmera, a argila, a tesoura — e ainda inventa outras que não existiam: a obra
que responde ao toque, o mundo em três dimensões, a imagem que muda cada vez
que se abre. E tudo vira arquivo, então foto, desenho, som e movimento se
misturam na mesma obra. Para começar, basta um celular.</p>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Quem é o artista digital</h2>
<p class="mb-3">O artista digital é, antes de tudo, artista: ele observa a cor,
a luz e a forma, e tem uma ideia para contar. O computador é a ferramenta dele,
como o pincel é a do pintor. Saber desenhar no papel ajuda muito: a ferramenta
muda, o olho é o mesmo.</p>
<p class="mb-3">O perfil dele tem algumas marcas:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>criatividade e curiosidade</strong>, para ter ideias e testar caminhos;</li>
<li><strong>gosto por aprender</strong> programa novo, porque eles mudam sempre;</li>
<li><strong>paciência</strong> para fazer, desfazer e refazer;</li>
<li><strong>organização</strong> com os arquivos e as versões do trabalho;</li>
<li><strong>trabalho em equipe</strong>, porque muita obra digital é feita a muitas mãos;</li>
<li><strong>respeito à autoria</strong>: não copia, e dá o crédito a quem fez;</li>
<li><strong>cuidado com o corpo</strong>: pausa para os olhos e boa postura na tela.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">As carreiras</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>ilustrador</strong>: desenha para livros, revistas e sites;</li>
<li><strong>designer gráfico</strong>: faz cartazes, marcas e embalagens;</li>
<li><strong>animador</strong>: dá movimento a personagens, em desenhos e filmes;</li>
<li><strong>modelador 3D</strong>: constrói personagens, objetos e cenários em três dimensões;</li>
<li><strong>artista de jogos</strong>: cria os personagens, os cenários e os efeitos de um jogo;</li>
<li><strong>artista de conceito</strong>: desenha como um filme ou jogo vai ser, antes de ele existir;</li>
<li><strong>fotógrafo</strong> e <strong>editor de vídeo</strong>;</li>
<li><strong>artista de efeitos visuais</strong>: cria no computador o que não dá para filmar;</li>
<li><strong>designer de interfaces</strong>: desenha as telas dos aplicativos;</li>
<li><strong>professor</strong> de arte digital, e artista que expõe em galerias e museus.</li>
</ul>
`;

export const modulo1: Module = {
  code: 'HM090.1',
  title: 'O que é arte digital',
  description: 'O que faz uma obra ser arte digital, por que ela também se chama arte eletrônica, por que ela junta tantos saberes, e quem é o artista que a faz.',
  lessons: [
    {
      code: 'HM090.1-L1',
      title: 'Arte digital, arte eletrônica',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM090-1.1', 'HM090-5.1', 'HM090-7.1'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.1-L1-Q1', type: 'multiple_choice',
          prompt: 'O que faz uma obra ser arte digital?',
          data: { options: [
            { id: 'a', text: 'Ser feita ou mostrada com um aparelho digital.', correct: true },
            { id: 'b', text: 'Ser bonita, colorida e com muitos detalhes.', porque: 'A cor e o detalhe não dizem como a obra foi feita.' },
            { id: 'c', text: 'Ser vendida ou mostrada só pela internet.', porque: 'Vender pela internet não muda como a obra foi feita.' },
            { id: 'd', text: 'Ser feita por uma máquina, sem pessoa nenhuma.', porque: 'Quem cria é a pessoa. O computador é a ferramenta.' },
          ]},
          explanation: 'Arte digital nasce ou se mostra num aparelho digital.',
        },
        {
          id: 'HM090.1-L1-Q2', type: 'true_false',
          prompt: 'A arte digital também se chama arte eletrônica porque precisa de aparelhos eletrônicos para ser feita e vista.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: sem o computador, a tela ou o projetor, não há obra para olhar.' },
          ]},
          explanation: 'Eletrônica, porque vive em aparelhos eletrônicos.',
        },
        {
          id: 'HM090.1-L1-Q3', type: 'scenario',
          prompt: 'A Ana pintou um pôr do sol no tablet, com uma caneta digital. Por que a pintura é arte digital?',
          data: { scenarios: [
            { id: 'a', text: 'Porque foi feita num aparelho digital.', correct: true },
            { id: 'b', text: 'Porque tem cores quentes no céu.', porque: 'A cor não diz nada sobre a ferramenta.' },
            { id: 'c', text: 'Porque ficou pronta muito depressa.', porque: 'A pressa não muda o tipo de arte.' },
            { id: 'd', text: 'Porque não dá para imprimir depois.', porque: 'Dá para imprimir, e ela continua tendo nascido digital.' },
          ]},
          explanation: 'Feita no tablet, guardada como arquivo: é arte digital.',
        },
        {
          id: 'HM090.1-L1-Q4', type: 'multiple_choice',
          prompt: 'Por que a arte digital é multidisciplinar?',
          data: { options: [
            { id: 'a', text: 'Junta a arte com a matemática, a música e a programação.', correct: true },
            { id: 'b', text: 'Usa muitas cores e muitos tamanhos na mesma tela.', porque: 'Muitas cores é variedade, e não mistura de saberes.' },
            { id: 'c', text: 'É feita sempre por uma pessoa sozinha, em casa.', porque: 'Muitas obras digitais são feitas por equipes com saberes diferentes.' },
            { id: 'd', text: 'Só pode ser vista por quem tem um computador.', porque: 'Isso fala de onde se vê, e não dos saberes que ela junta.' },
          ]},
          explanation: 'Multidisciplinar é o que junta várias áreas do saber.',
        },
        {
          id: 'HM090.1-L1-Q5', type: 'matching',
          prompt: 'Ligue cada obra ao saber que ela mais usa, além da arte.',
          data: { pairs: [
            { left: 'Um fractal', right: 'Matemática' },
            { left: 'Um videoclipe animado', right: 'Música' },
            { left: 'Um jogo', right: 'Programação' },
          ]},
          explanation: 'Cada obra digital puxa um saber diferente para perto da arte.',
        },
        {
          id: 'HM090.1-L1-Q6', type: 'true_false',
          prompt: 'A arte digital é pouco variada, porque o computador só faz um tipo de imagem.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: o computador faz imagem, som, movimento e obras que respondem a quem olha.' },
          ]},
          explanation: 'Ela é das artes mais variadas que existem.',
        },
        {
          id: 'HM090.1-L1-Q7', type: 'multiple_choice',
          prompt: 'Por que a arte digital é tão abrangente e diversificada?',
          data: { options: [
            { id: 'a', text: 'O computador faz o papel de muitas ferramentas, e inventa outras.', correct: true },
            { id: 'b', text: 'Ela é a mais antiga de todas as artes que existem no mundo.', porque: 'Ela é das mais novas: começou nos anos 1950 e 1960.' },
            { id: 'c', text: 'Todo artista usa o mesmo programa, e por isso tudo combina.', porque: 'Há centenas de programas, e cada artista escolhe o seu.' },
            { id: 'd', text: 'Ela não precisa de ideia nenhuma para ficar pronta na tela.', porque: 'Toda obra precisa da ideia de quem a faz.' },
          ]},
          explanation: 'Pincel, câmera, argila e coisas que nunca existiram, num aparelho só.',
        },
      ],
    },
    {
      code: 'HM090.1-L2',
      title: 'O artista digital e as carreiras dele',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['HM090-3.1', 'HM090-4.1'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.1-L2-Q1', type: 'multiple_choice',
          prompt: 'Qual destas marcas faz parte do perfil do artista digital?',
          data: { options: [
            { id: 'a', text: 'Gostar de aprender programas novos.', correct: true },
            { id: 'b', text: 'Nunca precisar desenhar no papel.', porque: 'Desenhar no papel ajuda: o olho treinado é o mesmo na tela.' },
            { id: 'c', text: 'Trabalhar sempre sem ninguém junto.', porque: 'Muita obra digital é feita em equipe.' },
            { id: 'd', text: 'Copiar o que já está pronto na rede.', porque: 'O artista respeita a autoria e dá crédito a quem fez.' },
          ]},
          explanation: 'Os programas mudam sempre, e o artista aprende os novos.',
        },
        {
          id: 'HM090.1-L2-Q2', type: 'true_false',
          prompt: 'Para ser artista digital, basta saber usar o programa: observar cor, luz e forma não importa.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: o programa é a ferramenta, e quem faz a arte é o olho e a ideia.' },
          ]},
          explanation: 'Primeiro artista, depois digital.',
        },
        {
          id: 'HM090.1-L2-Q3', type: 'matching',
          prompt: 'Ligue cada carreira ao que ela faz.',
          data: { pairs: [
            { left: 'Animador', right: 'Dá movimento aos personagens' },
            { left: 'Modelador 3D', right: 'Constrói objetos em três dimensões' },
            { left: 'Artista de conceito', right: 'Desenha como o filme vai ser' },
            { left: 'Designer de interfaces', right: 'Desenha as telas dos aplicativos' },
          ]},
          explanation: 'Cada carreira cuida de uma parte da arte digital.',
        },
        {
          id: 'HM090.1-L2-Q4', type: 'scenario',
          prompt: 'O Caio gosta de desenhar personagens e inventar como eles se mexem. Que carreira combina mais com ele?',
          data: { scenarios: [
            { id: 'a', text: 'Animador.', correct: true },
            { id: 'b', text: 'Designer de interfaces.', porque: 'Esse desenha as telas de aplicativos, e não personagens.' },
            { id: 'c', text: 'Fotógrafo.', porque: 'O fotógrafo capta a luz com a câmera, e não inventa movimento.' },
            { id: 'd', text: 'Digitador.', porque: 'Não é uma carreira da arte digital.' },
          ]},
          explanation: 'Quem dá movimento aos personagens é o animador.',
        },
        {
          id: 'HM090.1-L2-Q5', type: 'multiple_choice',
          prompt: 'Por que o artista digital precisa de organização?',
          data: { options: [
            { id: 'a', text: 'Para achar os arquivos e as versões do trabalho.', correct: true },
            { id: 'b', text: 'Para o computador desenhar mais depressa.', porque: 'A organização não muda a velocidade do computador.' },
            { id: 'c', text: 'Para não precisar ter nenhuma ideia nova.', porque: 'Organizar não substitui a criatividade.' },
            { id: 'd', text: 'Para usar só uma cor em todas as obras.', porque: 'Organização é de arquivos, e não de cores.' },
          ]},
          explanation: 'Um projeto digital tem muitos arquivos, e perdê-los é perder o trabalho.',
        },
        {
          id: 'HM090.1-L2-Q6', type: 'true_false',
          prompt: 'Um artista de efeitos visuais cria no computador o que não dá para filmar.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o dragão do filme, a explosão no espaço, a cidade que não existe.' },
          ]},
          explanation: 'Efeito visual é o que a câmera não tem como pegar.',
        },
        {
          id: 'HM090.1-L2-Q7', type: 'scenario',
          prompt: 'A Lia passa a tarde inteira na mesa digitalizadora. O que o perfil do artista digital pede que ela faça?',
          data: { scenarios: [
            { id: 'a', text: 'Pausar para os olhos e cuidar da postura.', correct: true },
            { id: 'b', text: 'Ficar sem parar até acabar o desenho.', porque: 'O corpo cansa, e o cuidado faz parte do trabalho.' },
            { id: 'c', text: 'Trocar de programa a cada meia hora.', porque: 'Trocar de programa não descansa o corpo.' },
            { id: 'd', text: 'Desligar o brilho da tela por completo.', porque: 'Sem brilho não se vê o desenho. A pausa é o que descansa.' },
          ]},
          explanation: 'Cuidar do corpo também é parte do perfil.',
        },
      ],
    },
  ],
};
