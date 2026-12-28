import type { Module } from '../../types';

/*
 * HM090 módulo 4 — as categorias de arte digital.
 *
 * Requisito 9: são doze categorias, e cabem em três lições pelo parentesco.
 * A primeira junta o que tem irmão fora do computador — a pintura, a gravura,
 * a escultura e a fotografia. A segunda, o que se move ou mora na rede. A
 * terceira, o que se distingue pela forma de guardar a imagem, e a de
 * escolha, que o 9.12 pede.
 *
 * As questões discriminam entre o que se confunde: a digigravura e a pintura
 * digital, o vídeo e a animação, a pixel art e o vetor.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Pintura digital</h2>
<p class="mb-3">É pintar na tela, com uma caneta digital, uma mesa
digitalizadora ou o dedo. O programa imita pincéis, lápis, carvão e aquarela,
e dá o que o papel não dá: <strong>camadas</strong> que se pintam separadas,
desfazer o último traço, e cores escolhidas pelo número. Krita, Photoshop e
Procreate são programas de pintura digital. Ilustração de livro, capa de jogo e
cenário de filme costumam ser feitos assim.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Digigravura</h2>
<p class="mb-3">Gravura é a arte de fazer cópias de uma mesma obra, numa
<strong>tiragem</strong> pequena, cada cópia numerada e assinada. A
<strong>digigravura</strong> é a gravura da arte digital: a obra feita no
computador é impressa em papel de qualidade, com tintas que duram muito, numa
tiragem limitada. Cada cópia leva o número dela — "7/30" quer dizer a sétima
de trinta — e a assinatura do artista. É o que transforma uma imagem que se
copia sem fim numa obra que se pode colecionar.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Modelagem digital</h2>
<p class="mb-3">É construir objetos em três dimensões no computador. O modelo é
uma <strong>malha</strong> de pontos ligados, e o artista o puxa, corta e
esculpe como argila. Depois vêm a cor, a textura e a luz. O mesmo modelo pode
virar personagem de jogo, cenário de filme ou peça de uma impressora 3D. Blender
é um programa gratuito de modelagem.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Fotografia digital</h2>
<p class="mb-3">A câmera digital, e a do celular, guarda a luz num
<strong>sensor</strong>, que a transforma em pixels. A foto vira arquivo, e o
fotógrafo a trata no computador: endireita, recorta, acerta a luz e a cor. A
arte está no olhar — o que fotografar, de onde, com que luz.</p>
<p class="mb-3">Tratar não é enganar. Numa foto que mostra o que aconteceu, como
a de um jornal ou a do acampamento do clube, apagar ou acrescentar coisas sem
avisar é mentir com a imagem.</p>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Animação digital</h2>
<p class="mb-3">Animação é uma sequência de imagens, os <strong>quadros</strong>,
que passam tão depressa que o olho vê movimento. No cinema são 24 quadros por
segundo; na animação desenhada, muitas vezes 12. Há dois jeitos de animar no
computador:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>quadro a quadro</strong>: cada quadro é desenhado. O
<strong>papel de cebola</strong> mostra, bem clarinho, o quadro de antes, para o
desenho seguinte andar só um pouco;</li>
<li><strong>quadros-chave</strong>: o artista desenha as posições principais, e
o programa preenche o caminho entre elas.</li>
</ul>
<p class="mb-3">Desenho animado, filme em 3D, figurinha que se mexe e abertura de
vídeo são animação digital.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Vídeo digital</h2>
<p class="mb-3">O vídeo <strong>grava</strong> o que acontece diante da câmera:
imagem e som. A arte está no que se filma e, depois, na
<strong>edição</strong>: numa linha do tempo, o editor corta, escolhe a ordem
das cenas, põe transições, título e música. A diferença para a animação é essa:
o vídeo grava o movimento que existiu; a animação cria cada quadro do
movimento.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Ciberart</h2>
<p class="mb-3"><strong>Ciberart</strong>, ou ciberarte, é a arte feita para o
ciberespaço, a rede que liga os computadores. Ela não está num papel nem numa
tela só: existe na internet. Pode ser um site que é a própria obra, uma obra
que muitas pessoas de lugares diferentes constroem juntas, ou uma que usa dados
que chegam pela rede, como o tempo do dia ou as palavras que as pessoas estão
procurando. Desligada a rede, a obra deixa de ser o que é.</p>
`;

const conteudo_L3 = `
<h2 class="text-xl font-bold mb-3">Arte digital 2D</h2>
<p class="mb-3">É a imagem plana: tem largura e altura, como o papel. Ilustração,
pintura digital, pixel art e desenho vetorial são 2D. Um personagem 2D é
desenhado de cada lado que se quer mostrar.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Arte digital 3D</h2>
<p class="mb-3">Tem largura, altura e <strong>profundidade</strong>. O objeto
existe no computador como um modelo, e pode ser visto de qualquer lado: basta
girar a câmera. A <strong>renderização</strong> é o computador transformar a
cena — modelo, luz e câmera — numa imagem ou num vídeo. Os jogos em 3D fazem
isso dezenas de vezes por segundo.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Pixel art</h2>
<p class="mb-3">Toda imagem digital de foto é feita de pixels, mas na
<strong>pixel art</strong> cada pixel é escolhido de propósito, um por um, numa
grade pequena e com poucas cores. É o visual dos videogames antigos, e virou
estilo. Ampliada, ela se amplia de pixel em pixel, e os quadradinhos aparecem —
o que aqui é o desenho, e não um defeito.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Desenho vetorial</h2>
<p class="mb-3">O desenho vetorial guarda <strong>formas</strong>: pontos,
curvas e cores. O computador redesenha as formas toda vez que mostra, em
qualquer tamanho, e por isso o desenho se amplia sem perder qualidade. Marcas,
logotipos, emblemas e ícones são feitos assim. É a especialidade HM079
inteira.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Mais uma, de sua escolha</h2>
<p class="mb-3">O requisito pede que você explique outra forma de arte digital.
Algumas que existem:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>arte generativa</strong>: o artista escreve as regras, num
programa, e a obra nasce delas — cada vez um pouco diferente;</li>
<li><strong>glitch art</strong>: o erro do computador, a imagem que trava e se
embaralha, usado de propósito como efeito;</li>
<li><strong>projeção mapeada</strong>: vídeo projetado sobre a fachada de um
prédio, encaixado nas janelas e colunas dele;</li>
<li><strong>realidade aumentada</strong>: a obra aparece pela câmera do
celular, por cima do mundo de verdade;</li>
<li><strong>arte com inteligência artificial</strong>: imagens feitas a partir
de um pedido escrito. A discussão sobre de quem é a autoria dela ainda está
aberta, e é bom saber disso antes de usá-la.</li>
</ul>
<p class="mb-3">Para explicar a sua escolha, diga o que ela é, como se faz e dê um
exemplo.</p>
`;

export const modulo4: Module = {
  code: 'HM090.4',
  title: 'As categorias de arte digital',
  description: 'Da pintura digital à pixel art, as categorias que a folha pede, e uma de sua escolha.',
  lessons: [
    {
      code: 'HM090.4-L1',
      title: 'Pintura, digigravura, modelagem e fotografia',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM090-9.1', 'HM090-9.2', 'HM090-9.3', 'HM090-9.4'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.4-L1-Q1', type: 'multiple_choice',
          prompt: 'O que a pintura digital dá que o papel não dá?',
          data: { options: [
            { id: 'a', text: 'Camadas separadas e desfazer o último traço.', correct: true },
            { id: 'b', text: 'Uma pintura que se amplia sem perder nada.', porque: 'Pintura digital é feita de pixels, e perde ao ampliar demais.' },
            { id: 'c', text: 'Um desenho que se pinta sem ideia nenhuma.', porque: 'A ideia continua sendo do artista.' },
            { id: 'd', text: 'Uma imagem que muda quando alguém a toca.', porque: 'Responder ao toque é da arte interativa.' },
          ]},
          explanation: 'Camadas e desfazer são o que o programa acrescenta.',
        },
        {
          id: 'HM090.4-L1-Q2', type: 'multiple_choice',
          prompt: 'O que faz uma impressão ser uma digigravura?',
          data: { options: [
            { id: 'a', text: 'Tiragem limitada, numerada e assinada.', correct: true },
            { id: 'b', text: 'Ser impressa em qualquer papel comum.', porque: 'A digigravura usa papel e tinta de qualidade, que duram.' },
            { id: 'c', text: 'Ser impressa quantas vezes alguém quiser.', porque: 'Sem limite, a tiragem não é de gravura.' },
            { id: 'd', text: 'Ser desenhada à mão sobre o papel impresso.', porque: 'Ela nasce no computador; a mão entra na assinatura.' },
          ]},
          explanation: 'É a gravura da arte digital: poucas cópias, cada uma numerada.',
        },
        {
          id: 'HM090.4-L1-Q3', type: 'scenario',
          prompt: 'Uma cópia da obra diz "12/40" embaixo, com a assinatura. O que esse número quer dizer?',
          data: { scenarios: [
            { id: 'a', text: 'É a décima segunda de quarenta cópias.', correct: true },
            { id: 'b', text: 'Foi feita no dia 12 de um mês qualquer.', porque: 'Na gravura, o número é a cópia e a tiragem.' },
            { id: 'c', text: 'Custou doze reais e tem quarenta cores.', porque: 'O número não fala de preço nem de cores.' },
            { id: 'd', text: 'Ficou pronta às doze horas e quarenta.', porque: 'Não é hora: é a cópia sobre o total.' },
          ]},
          explanation: 'Cópia sobre tiragem: 12 de 40.',
        },
        {
          id: 'HM090.4-L1-Q4', type: 'multiple_choice',
          prompt: 'O que se faz na modelagem digital?',
          data: { options: [
            { id: 'a', text: 'Constrói-se um objeto em três dimensões.', correct: true },
            { id: 'b', text: 'Fotografa-se um objeto com o celular.', porque: 'Foto é fotografia digital, e é plana.' },
            { id: 'c', text: 'Pinta-se uma tela com pincel de verdade.', porque: 'A modelagem acontece no computador.' },
            { id: 'd', text: 'Escreve-se um texto sobre a escultura.', porque: 'Texto não constrói objeto nenhum.' },
          ]},
          explanation: 'Modelar é esculpir no computador.',
        },
        {
          id: 'HM090.4-L1-Q5', type: 'matching',
          prompt: 'Ligue cada categoria ao irmão dela fora do computador.',
          data: { pairs: [
            { left: 'Pintura digital', right: 'Pintura na tela com pincel' },
            { left: 'Digigravura', right: 'Gravura numerada e assinada' },
            { left: 'Modelagem digital', right: 'Escultura em argila' },
            { left: 'Fotografia digital', right: 'Foto em filme' },
          ]},
          explanation: 'As quatro têm parente nas artes de antes do computador.',
        },
        {
          id: 'HM090.4-L1-Q6', type: 'true_false',
          prompt: 'Numa foto do acampamento do clube, apagar uma pessoa sem avisar é só tratamento, e não muda o que a foto diz.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: a foto que mostra o que aconteceu passa a mentir.' },
          ]},
          explanation: 'Tratar a luz é uma coisa; mudar o que aconteceu é outra.',
        },
        {
          id: 'HM090.4-L1-Q7', type: 'true_false',
          prompt: 'A câmera do celular guarda a luz num sensor, que a transforma em pixels.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o sensor troca a luz por números, e a foto vira arquivo.' },
          ]},
          explanation: 'Sensor, pixels, arquivo.',
        },
      ],
    },
    {
      code: 'HM090.4-L2',
      title: 'Animação, vídeo e ciberart',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['HM090-9.5', 'HM090-9.6', 'HM090-9.7'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.4-L2-Q1', type: 'multiple_choice',
          prompt: 'Por que uma sequência de quadros parece se mexer?',
          data: { options: [
            { id: 'a', text: 'Os quadros passam tão depressa que o olho vê movimento.', correct: true },
            { id: 'b', text: 'Cada quadro tem um pedaço de vídeo gravado dentro dele.', porque: 'Na animação cada quadro é desenhado, e não gravado.' },
            { id: 'c', text: 'O programa mexe os olhos de quem está assistindo.', porque: 'O movimento é uma ilusão do olho, e não do programa.' },
            { id: 'd', text: 'Os quadros são todos iguais, um em cima do outro.', porque: 'Quadros iguais não dão movimento nenhum.' },
          ]},
          explanation: 'Doze ou vinte e quatro por segundo, e o olho emenda.',
        },
        {
          id: 'HM090.4-L2-Q2', type: 'multiple_choice',
          prompt: 'Para que serve o papel de cebola na animação quadro a quadro?',
          data: { options: [
            { id: 'a', text: 'Mostrar o quadro de antes, bem clarinho.', correct: true },
            { id: 'b', text: 'Apagar o quadro de antes, para sempre.', porque: 'Ele só mostra o de antes, sem apagar nada.' },
            { id: 'c', text: 'Pôr a música no lugar certo do filme.', porque: 'Música se acerta na linha do tempo.' },
            { id: 'd', text: 'Imprimir a animação em papel fino.', porque: 'O nome vem do papel, mas ele vive na tela.' },
          ]},
          explanation: 'Vendo o de antes, o desenho seguinte anda só um pouco.',
        },
        {
          id: 'HM090.4-L2-Q3', type: 'scenario',
          prompt: 'O Pedro filmou a corrida de revezamento e, no computador, cortou as partes paradas e pôs uma música. O que ele fez?',
          data: { scenarios: [
            { id: 'a', text: 'Um vídeo digital, gravado e editado.', correct: true },
            { id: 'b', text: 'Uma animação, desenhada quadro a quadro.', porque: 'Ele gravou a corrida, não desenhou quadro nenhum.' },
            { id: 'c', text: 'Uma digigravura, numerada e assinada.', porque: 'Digigravura é impressão, e não filme.' },
            { id: 'd', text: 'Uma pixel art de um videogame antigo.', porque: 'Pixel art é imagem feita ponto por ponto.' },
          ]},
          explanation: 'Gravar e editar é vídeo; desenhar cada quadro é animação.',
        },
        {
          id: 'HM090.4-L2-Q4', type: 'true_false',
          prompt: 'A animação cria cada quadro do movimento, e o vídeo grava o movimento que existiu.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: é essa a diferença entre os dois.' },
          ]},
          explanation: 'Criar ou gravar: é isso que separa os dois.',
        },
        {
          id: 'HM090.4-L2-Q5', type: 'multiple_choice',
          prompt: 'O que faz uma obra ser ciberart?',
          data: { options: [
            { id: 'a', text: 'Ela existe na rede e depende dela.', correct: true },
            { id: 'b', text: 'Ela foi fotografada com um celular.', porque: 'Foto de celular é fotografia digital.' },
            { id: 'c', text: 'Ela tem robôs desenhados no meio.', porque: 'O tema não faz a categoria. O lugar onde ela vive, sim.' },
            { id: 'd', text: 'Ela foi impressa em tiragem pequena.', porque: 'Isso é a digigravura.' },
          ]},
          explanation: 'Ciberart é a arte do ciberespaço.',
        },
        {
          id: 'HM090.4-L2-Q6', type: 'matching',
          prompt: 'Ligue cada jeito de animar ao que ele faz.',
          data: { pairs: [
            { left: 'Quadro a quadro', right: 'Cada quadro é desenhado' },
            { left: 'Quadros-chave', right: 'O programa preenche o caminho' },
            { left: 'Edição de vídeo', right: 'Corta e ordena o que foi gravado' },
          ]},
          explanation: 'Dois jeitos de criar o movimento, e um de montar o que se gravou.',
        },
        {
          id: 'HM090.4-L2-Q7', type: 'true_false',
          prompt: 'Uma obra de ciberart continua a mesma quando a internet é desligada.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: ela vive na rede, e sem rede deixa de ser o que é.' },
          ]},
          explanation: 'Sem rede, não há ciberart.',
        },
      ],
    },
    {
      code: 'HM090.4-L3',
      title: '2D, 3D, pixel, vetor e mais uma',
      type: 'theory',
      content: conteudo_L3,
      requirementCodes: ['HM090-9.8', 'HM090-9.9', 'HM090-9.10', 'HM090-9.11', 'HM090-9.12'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.4-L3-Q1', type: 'multiple_choice',
          prompt: 'O que a arte 3D tem que a 2D não tem?',
          data: { options: [
            { id: 'a', text: 'Profundidade: o objeto se vê de qualquer lado.', correct: true },
            { id: 'b', text: 'Cor: a arte 2D só pode ser em preto e branco.', porque: 'A arte 2D pode ter todas as cores.' },
            { id: 'c', text: 'Tamanho: a arte 3D é sempre maior na tela.', porque: 'O tamanho não separa as duas.' },
            { id: 'd', text: 'Som: todo objeto 3D vem com música própria.', porque: 'O modelo 3D não traz som.' },
          ]},
          explanation: 'Largura, altura e profundidade.',
        },
        {
          id: 'HM090.4-L3-Q2', type: 'multiple_choice',
          prompt: 'O que é renderizar uma cena 3D?',
          data: { options: [
            { id: 'a', text: 'Transformar modelo, luz e câmera numa imagem.', correct: true },
            { id: 'b', text: 'Apagar o modelo depois de pronto, para economizar.', porque: 'O modelo continua lá. A imagem sai dele.' },
            { id: 'c', text: 'Desenhar cada lado do objeto à mão, em papel.', porque: 'É o computador que gera a imagem.' },
            { id: 'd', text: 'Imprimir o objeto numa impressora comum.', porque: 'Impressora 3D é outra coisa; renderizar gera imagem.' },
          ]},
          explanation: 'A renderização faz a cena virar imagem ou vídeo.',
        },
        {
          id: 'HM090.4-L3-Q3', type: 'scenario',
          prompt: 'A Bia ampliou um desenho e os quadradinhos apareceram, como num jogo antigo. Ela fez pixel art de propósito. Isso é defeito?',
          data: { scenarios: [
            { id: 'a', text: 'Não: na pixel art o quadradinho é o desenho.', correct: true },
            { id: 'b', text: 'Sim: todo desenho digital tem de ficar liso.', porque: 'Na pixel art, cada pixel é escolhido de propósito.' },
            { id: 'c', text: 'Sim: ela devia ter usado mais cores.', porque: 'Poucas cores são parte do estilo.' },
            { id: 'd', text: 'Não, porque o desenho é vetorial.', porque: 'Vetor não mostra quadradinhos ao ampliar.' },
          ]},
          explanation: 'Na pixel art, o pixel aparente é escolha.',
        },
        {
          id: 'HM090.4-L3-Q4', type: 'multiple_choice',
          prompt: 'Por que o desenho vetorial se amplia sem perder qualidade?',
          data: { options: [
            { id: 'a', text: 'O computador redesenha as formas em cada tamanho.', correct: true },
            { id: 'b', text: 'Ele guarda muitos pixels a mais do que precisa.', porque: 'O vetor não guarda pixels: guarda formas.' },
            { id: 'c', text: 'Ele é sempre impresso em papel de qualidade.', porque: 'O papel não muda como o desenho se amplia.' },
            { id: 'd', text: 'Ele só pode ser visto em telas pequenas.', porque: 'Ele serve a qualquer tamanho, do ícone ao outdoor.' },
          ]},
          explanation: 'Formas, e não pontos: refeitas a cada tamanho.',
        },
        {
          id: 'HM090.4-L3-Q5', type: 'matching',
          prompt: 'Ligue cada forma de arte digital ao que ela é.',
          data: { pairs: [
            { left: 'Arte generativa', right: 'Regras num programa fazem a obra' },
            { left: 'Glitch art', right: 'O erro do computador usado de propósito' },
            { left: 'Projeção mapeada', right: 'Vídeo encaixado na fachada de um prédio' },
            { left: 'Realidade aumentada', right: 'Obra que aparece pela câmera do celular' },
          ]},
          explanation: 'Outras formas, para o requisito 9.12.',
        },
        {
          id: 'HM090.4-L3-Q6', type: 'true_false',
          prompt: 'Pixel art, pintura digital e desenho vetorial são todos arte 2D.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: os três são imagens planas, de largura e altura.' },
          ]},
          explanation: 'Plana é 2D, qualquer que seja o jeito de guardar.',
        },
        {
          id: 'HM090.4-L3-Q7', type: 'multiple_choice',
          prompt: 'Para explicar uma forma de arte digital de sua escolha, o que você diz?',
          data: { options: [
            { id: 'a', text: 'O que ela é, como se faz e um exemplo.', correct: true },
            { id: 'b', text: 'Só o nome dela, que já basta.', porque: 'O nome sozinho não explica nada.' },
            { id: 'c', text: 'Que ela é a mais bonita de todas.', porque: 'Gosto não explica o que ela é.' },
            { id: 'd', text: 'O preço do programa que ela usa.', porque: 'O preço não diz o que a arte é.' },
          ]},
          explanation: 'O que é, como se faz, e um exemplo.',
        },
      ],
    },
  ],
};
