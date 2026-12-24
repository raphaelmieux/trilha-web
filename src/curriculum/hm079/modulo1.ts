import type { Module } from '../../types';

/*
 * HM079 módulo 1 — o desenho feito de contas.
 *
 * Requisitos 1, 4 e 5: o que é desenho vetorial, a diferença para o raster, e
 * por que o vetor não perde qualidade quando se amplia. Os três são uma ideia
 * só vista de três lados, e é por isso que moram juntos: quem entende que o
 * vetor guarda a receita da forma, e o raster guarda a forma já pintada,
 * responde os três.
 *
 * O exemplo é o emblema da unidade, que vai do crachá à faixa de três metros:
 * é a ampliação que o clube faz de verdade, e é ali que a diferença aparece.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Um desenho guardado como receita</h2>
<p class="mb-3"><strong>Desenho vetorial</strong> é um desenho que o computador
guarda como uma descrição das formas, e não como uma lista de pontinhos
coloridos. Em vez de anotar a cor de cada pedacinho da tela, ele anota coisas
como "um círculo com centro aqui, deste tamanho, pintado de verde" ou "uma linha
que sai deste ponto e faz esta curva até aquele".</p>
<p class="mb-3">Cada coisa desenhada é um <strong>objeto</strong>: tem forma,
posição, tamanho, cor de preenchimento e cor de contorno. Um emblema feito em
vetor é um punhado de objetos empilhados — um escudo, uma estrela por cima, o
nome da unidade por cima de tudo.</p>

<h3 class="font-bold mt-4 mb-2">De que é feito</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>pontos</strong>, que o programa chama de nós: os lugares por onde a
forma passa;</li>
<li><strong>linhas e curvas</strong> que ligam um ponto ao outro;</li>
<li><strong>preenchimento</strong>: a cor de dentro da forma;</li>
<li><strong>contorno</strong>: a cor e a espessura da linha em volta.</li>
</ul>
<p class="mb-3">Como tudo é descrito por números — onde fica cada ponto, qual a
cor, qual a espessura —, o computador consegue refazer o desenho em qualquer
tamanho. É daí que vem o nome: na matemática, um vetor diz uma direção e um
tamanho, e é assim que o desenho vetorial diz para onde cada linha vai.</p>

<h3 class="font-bold mt-4 mb-2">Onde ele aparece</h3>
<p class="mb-3">Logotipos, emblemas, ícones, mapas, letras de fonte e
ilustrações de cores chapadas são quase sempre vetor. O adesivo cortado na
máquina de recorte e a placa de acrílico cortada a laser também: a máquina segue
o caminho da linha, e precisa saber por onde ela passa.</p>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">O raster: uma grade de pontinhos</h2>
<p class="mb-3">O outro jeito de guardar uma imagem é o <strong>raster</strong>,
também chamado de <strong>bitmap</strong>: uma grade de quadradinhos, os
<strong>pixels</strong>, cada um com uma cor. Uma foto de celular é raster. Ela
não sabe que tem uma pessoa ou uma árvore: sabe só a cor de cada um de milhões de
quadradinhos.</p>

<h3 class="font-bold mt-4 mb-2">As diferenças que importam</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>o que se guarda</strong>: o vetor guarda formas; o raster guarda a
cor de cada pixel;</li>
<li><strong>o que se edita</strong>: no vetor se pega a estrela e se move; no
raster se pinta e se apaga pixel, e a estrela não existe como coisa separada;</li>
<li><strong>para que serve melhor</strong>: o vetor é bom para cor chapada e
contorno nítido; o raster é bom para foto, sombra suave e textura, que têm cor
diferente em cada ponto;</li>
<li><strong>tamanho do arquivo</strong>: o emblema em vetor tem poucos objetos e
fica leve em qualquer tamanho; o raster pesa mais quanto mais pixels tem.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">O que acontece ao ampliar</h3>
<p class="mb-3">Amplie uma foto pequena para o tamanho de uma faixa e os pixels
crescem junto: cada quadradinho vira um quadrado grande, as bordas ficam em
degraus — o <strong>serrilhado</strong> — ou o programa inventa cores no meio e
tudo fica borrado. A foto não tem mais detalhe para mostrar, porque o detalhe que
ela tinha era o dos pixels que já existiam.</p>
<p class="mb-3">O vetor não guarda pixels, então não tem o que esticar. Ampliar é
mandar o computador fazer a mesma conta com números maiores: o círculo de raio 2
vira um círculo de raio 200, desenhado de novo, com a borda tão lisa quanto
antes. Por isso o mesmo arquivo do emblema serve para o crachá, para a camiseta
e para a faixa de três metros do campori.</p>
<p class="mb-3">Na hora de aparecer na tela ou sair na impressora, o vetor também
vira pontinhos — a tela só sabe mostrar pixels. A diferença é que isso acontece
no tamanho final, toda vez, e nunca a partir de uma versão pequena.</p>
`;

export const modulo1: Module = {
  code: 'HM079.1',
  title: 'O desenho feito de contas',
  description: 'O que é desenho vetorial, a diferença para o raster e por que o vetor não perde qualidade quando se amplia.',
  lessons: [
    {
      code: 'HM079.1-L1',
      title: 'O que é desenho vetorial',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM079-1.1'],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.1-L1-Q1', type: 'multiple_choice',
          prompt: 'Como o computador guarda um desenho vetorial?',
          data: { options: [
            { id: 'a', text: 'Como uma descrição das formas: pontos, curvas e cores.', correct: true },
            { id: 'b', text: 'Como a cor de cada pixel da imagem.', porque: 'Isso é o raster. O vetor guarda a forma, e não os pontinhos.' },
            { id: 'c', text: 'Como uma foto em preto e branco.', porque: 'Cor não tem nada a ver: um vetor pode ter todas as cores.' },
            { id: 'd', text: 'Como um texto que descreve o desenho em palavras.', porque: 'A descrição é feita de números — posição, tamanho, cor —, e não de frases.' },
          ]},
          explanation: 'O vetor guarda a receita da forma, e o computador a refaz quando precisa mostrar.',
        },
        {
          id: 'HM079.1-L1-Q2', type: 'matching',
          prompt: 'Ligue cada parte de um objeto vetorial ao que ela diz.',
          data: { pairs: [
            { left: 'Nó', right: 'Um ponto por onde a forma passa' },
            { left: 'Curva', right: 'O caminho entre dois pontos' },
            { left: 'Preenchimento', right: 'A cor de dentro da forma' },
            { left: 'Contorno', right: 'A linha em volta, com cor e espessura' },
          ]},
          explanation: 'Todo objeto vetorial se descreve por essas quatro coisas.',
        },
        {
          id: 'HM079.1-L1-Q3', type: 'scenario',
          prompt: 'O emblema da unidade foi feito em vetor: um escudo, uma estrela e o nome. A Lia quer mudar só a cor da estrela. O que ela faz?',
          data: { scenarios: [
            { id: 'a', text: 'Seleciona a estrela e troca a cor dela.', correct: true },
            { id: 'b', text: 'Pinta por cima da estrela com um pincel.', porque: 'No vetor a estrela é um objeto: basta escolhê-la e mudar a cor, sem pintar nada.' },
            { id: 'c', text: 'Desenha o emblema inteiro de novo.', porque: 'Cada objeto se edita sozinho. Refazer tudo seria jogar fora o que o vetor tem de bom.' },
            { id: 'd', text: 'Apaga o escudo para chegar na estrela.', porque: 'Os objetos ficam empilhados, mas cada um se escolhe sozinho, sem apagar o de baixo.' },
          ]},
          explanation: 'Cada coisa desenhada é um objeto separado, com a sua cor.',
        },
        {
          id: 'HM079.1-L1-Q4', type: 'multiple_choice',
          prompt: 'Qual destes costuma ser feito em vetor?',
          data: { options: [
            { id: 'a', text: 'O logotipo do clube.', correct: true },
            { id: 'b', text: 'A foto da turma no acampamento.', porque: 'Foto é raster: cada ponto tem uma cor diferente, e é assim que a câmera a grava.' },
            { id: 'c', text: 'O vídeo do desfile.', porque: 'Vídeo é uma sequência de fotos, e foto é raster.' },
            { id: 'd', text: 'A imagem escaneada de uma ficha.', porque: 'O escâner grava pontinhos, como a câmera.' },
          ]},
          explanation: 'Logotipo tem cor chapada e precisa servir em qualquer tamanho: é o caso do vetor.',
        },
        {
          id: 'HM079.1-L1-Q5', type: 'true_false',
          prompt: 'A máquina que corta adesivos precisa de um desenho vetorial, porque segue o caminho da linha.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: a lâmina anda por onde a linha passa, e só o vetor diz por onde ela passa.' },
          ]},
          explanation: 'Corte de adesivo e de acrílico seguem o contorno, e o contorno é o que o vetor descreve.',
        },
        {
          id: 'HM079.1-L1-Q6', type: 'scenario',
          prompt: 'O Davi diz que o emblema em vetor "é uma foto muito boa". O que está errado na frase?',
          data: { scenarios: [
            { id: 'a', text: 'O vetor não é foto: guarda formas, e não pontos de cor.', correct: true },
            { id: 'b', text: 'Nada: vetor é foto de alta qualidade.', porque: 'Foto é raster, por melhor que seja. O vetor é outra maneira de guardar a imagem.' },
            { id: 'c', text: 'O vetor só pode ter duas cores.', porque: 'O vetor tem quantas cores o desenho quiser.' },
            { id: 'd', text: 'O vetor não pode ser mostrado na tela.', porque: 'Pode: o computador o desenha em pixels na hora de mostrar.' },
          ]},
          explanation: 'Qualidade não transforma raster em vetor: são duas formas diferentes de guardar.',
        },
        {
          id: 'HM079.1-L1-Q7', type: 'true_false',
          prompt: 'No desenho vetorial, a posição e o tamanho de cada forma são guardados como números.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: é por serem números que o desenho pode ser refeito em outro tamanho.' },
          ]},
          explanation: 'Posição, tamanho, cor e espessura: tudo número.',
        },
      ],
    },
    {
      code: 'HM079.1-L2',
      title: 'Vetor, raster e o que acontece ao ampliar',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['HM079-4.1', 'HM079-5.1'],
      perguntas: 5,
      questions: [
        {
          id: 'HM079.1-L2-Q1', type: 'multiple_choice',
          prompt: 'O que é uma imagem raster?',
          data: { options: [
            { id: 'a', text: 'Uma grade de pixels, cada um com uma cor.', correct: true },
            { id: 'b', text: 'Um desenho feito de curvas e nós.', porque: 'Isso é o vetor.' },
            { id: 'c', text: 'Uma imagem que só existe impressa.', porque: 'Raster existe na tela e no arquivo, como toda foto de celular.' },
            { id: 'd', text: 'Uma imagem sem cores.', porque: 'Cada pixel tem a sua cor, e pode ser qualquer uma.' },
          ]},
          explanation: 'Raster, ou bitmap, é o mapa de pontinhos coloridos.',
        },
        {
          id: 'HM079.1-L2-Q2', type: 'scenario',
          prompt: 'A diretoria ampliou uma foto pequena do emblema para fazer a faixa do campori, e as bordas saíram em degraus. Por quê?',
          data: { scenarios: [
            { id: 'a', text: 'A foto é raster, e ampliar fez cada pixel virar um quadrado grande.', correct: true },
            { id: 'b', text: 'A impressora estava com pouca tinta.', porque: 'Tinta fraca deixa a cor clara, e não as bordas em degraus.' },
            { id: 'c', text: 'O emblema tinha cores demais.', porque: 'O número de cores não faz degrau. O que faz é esticar pixels.' },
            { id: 'd', text: 'Faixas não aceitam imagens.', porque: 'Aceitam. O problema é ampliar uma imagem que tinha poucos pixels.' },
          ]},
          explanation: 'O raster só tem os pixels que tem: ampliar não cria detalhe, só estica o que existe.',
        },
        {
          id: 'HM079.1-L2-Q3', type: 'multiple_choice',
          prompt: 'Por que o mesmo emblema em vetor fica nítido no crachá e na faixa de três metros?',
          data: { options: [
            { id: 'a', text: 'O computador refaz as formas no tamanho novo.', correct: true },
            { id: 'b', text: 'O arquivo vetorial tem pixels muito pequenos.', porque: 'O vetor não guarda pixel nenhum: guarda a forma, e a refaz.' },
            { id: 'c', text: 'A gráfica corrige o desenho à mão.', porque: 'Ninguém precisa corrigir: a conta é feita de novo, com números maiores.' },
            { id: 'd', text: 'Vetor só serve para tamanhos grandes.', porque: 'Serve para qualquer tamanho, e é exatamente essa a vantagem.' },
          ]},
          explanation: 'Ampliar um vetor é refazer a mesma conta em escala maior.',
        },
        {
          id: 'HM079.1-L2-Q4', type: 'matching',
          prompt: 'Ligue cada termo ao que ele quer dizer.',
          data: { pairs: [
            { left: 'Pixel', right: 'Um quadradinho de uma cor só na grade' },
            { left: 'Bitmap', right: 'Outro nome para a imagem raster' },
            { left: 'Serrilhado', right: 'A borda em degraus de um raster ampliado' },
            { left: 'Ampliar um vetor', right: 'Refazer a forma num tamanho maior' },
          ]},
          explanation: 'O raster é feito de pixels, e ampliá-lo estica os pixels; o vetor é refeito.',
        },
        {
          id: 'HM079.1-L2-Q5', type: 'true_false',
          prompt: 'Para aparecer na tela, o desenho vetorial também vira pixels.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: a tela só mostra pixels. A diferença é que o vetor vira pixel no tamanho final, toda vez.' },
          ]},
          explanation: 'O vetor é convertido na hora, e nunca a partir de uma versão pequena.',
        },
        {
          id: 'HM079.1-L2-Q6', type: 'scenario',
          prompt: 'No raster, a Bia quer mover a estrela do emblema para o lado. O que acontece?',
          data: { scenarios: [
            { id: 'a', text: 'A estrela não é um objeto: ela precisa selecionar os pixels dela e tapar o buraco que fica.', correct: true },
            { id: 'b', text: 'É só clicar na estrela e arrastar.', porque: 'Isso é no vetor. No raster a estrela é só um punhado de pixels pintados.' },
            { id: 'c', text: 'O programa não deixa mexer em fotos.', porque: 'Deixa, mas mexe em pixels, e não em objetos.' },
            { id: 'd', text: 'A estrela vira vetor sozinha.', porque: 'Nada vira vetor sozinho. Isso pede outra ferramenta, que se vê adiante.' },
          ]},
          explanation: 'No raster não existem objetos: só pixels.',
        },
        {
          id: 'HM079.1-L2-Q7', type: 'multiple_choice',
          prompt: 'Qual tem o arquivo mais leve para um logotipo simples, de três cores?',
          data: { options: [
            { id: 'a', text: 'O vetor, porque guarda só as poucas formas.', correct: true },
            { id: 'b', text: 'O raster, porque é uma imagem só.', porque: 'O raster guarda a cor de cada pixel, e um logo grande tem muitos pixels.' },
            { id: 'c', text: 'Os dois pesam sempre a mesma coisa.', porque: 'O raster pesa conforme os pixels; o vetor, conforme as formas.' },
            { id: 'd', text: 'Depende só da cor de fundo.', porque: 'O fundo pouco importa. O que pesa é quantos pixels ou quantas formas há.' },
          ]},
          explanation: 'Poucas formas, poucos números: o vetor fica leve em qualquer tamanho.',
        },
        {
          id: 'HM079.1-L2-Q8', type: 'true_false',
          prompt: 'Para uma foto com sombras suaves e textura de pele, o raster é a escolha melhor.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: cada ponto da foto tem uma cor diferente, e o raster guarda exatamente isso.' },
          ]},
          explanation: 'O vetor brilha na cor chapada; a foto pede o raster.',
        },
      ],
    },
  ],
};
