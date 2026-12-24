import type { Module } from '../../types';

/*
 * HM079 módulo 3 — programas, editores e formatos.
 *
 * Requisitos 2, 7 e 3. O 2 pede três programas de desenho vetorial e o 7
 * pede a diferença entre editor de bitmap e editor vetorial, com dois exemplos
 * de cada: são a mesma pergunta — que programa se abre para quê —, e moram na
 * mesma lição. O 3 pede os cinco formatos mais comuns, e cada formato vem com
 * a pergunta que ele responde: para quem o arquivo vai.
 *
 * Os programas citados são os que existem de verdade e os que o desbravador
 * vai encontrar no clube e na gráfica. Preço e licença mudam com o tempo, e
 * por isso a lição diz só o que é estável: quem é gratuito e livre, e quem é
 * pago.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Os programas de desenho vetorial</h2>
<p class="mb-3">Os programas especializados em desenho vetorial têm as mesmas
ferramentas básicas — caneta, formas, nós, preenchimento e contorno — e mudam na
aparência, no preço e em quem os usa:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Inkscape</strong>: gratuito e de código aberto, roda em Windows,
macOS e Linux, e guarda os desenhos em SVG;</li>
<li><strong>Adobe Illustrator</strong>: pago, o mais usado por agências e
estúdios de design;</li>
<li><strong>CorelDRAW</strong>: pago, muito usado em gráficas e empresas de
comunicação visual no Brasil — a faixa e o adesivo do clube muitas vezes passam
por ele;</li>
<li><strong>Affinity</strong>: da Canva, gratuito desde o fim de 2025, para Windows
e macOS; junta no mesmo programa o desenho vetorial, a foto e a diagramação, e
pede uma conta gratuita da Canva para baixar;</li>
<li><strong>Figma</strong>: roda no navegador e é feito para desenhar telas de
aplicativos e sites, mas desenha vetor também.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Editor de bitmap e editor vetorial</h3>
<p class="mb-3">O <strong>editor de bitmap</strong> mexe em pixels. Ele tem
pincel, borracha, balde de tinta, carimbo e seleção de área: tudo pinta ou
apaga pontinhos. É o programa de tratar foto, de pintar digitalmente e de
recortar uma pessoa do fundo. Exemplos: <strong>Adobe Photoshop</strong>,
<strong>GIMP</strong> (gratuito) e <strong>Krita</strong> (gratuito, feito para
pintura).</p>
<p class="mb-3">O <strong>editor vetorial</strong> mexe em objetos. Ele tem
caneta, nós, formas e alinhamento: tudo cria ou edita formas. Exemplos:
<strong>Inkscape</strong>, <strong>Adobe Illustrator</strong> e
<strong>CorelDRAW</strong>.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>o que se seleciona</strong>: no bitmap, uma área de pixels; no
vetor, um objeto inteiro, mesmo que esteja embaixo de outro;</li>
<li><strong>o que acontece ao ampliar</strong>: no bitmap, o trabalho perde
nitidez; no vetor, continua igual;</li>
<li><strong>o que acontece ao apagar</strong>: no bitmap, a borracha deixa um
buraco no que estava atrás; no vetor, o objeto sai e o de baixo aparece
inteiro;</li>
<li><strong>para que serve</strong>: o bitmap trata foto e pinta com textura; o
vetor desenha logotipo, emblema, ícone e cartaz de cor chapada.</li>
</ul>
<p class="mb-3">Os dois se misturam: o editor vetorial aceita uma foto dentro do
desenho, e o de bitmap aceita uma forma vetorial. Mas cada um é bom no seu
tipo, e escolher o programa certo é metade do trabalho.</p>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Os cinco formatos mais comuns</h2>
<p class="mb-3">O formato é a maneira como o desenho fica guardado no arquivo, e
a terminação do nome mostra qual é. Os cinco que mais se encontram:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>SVG</strong> (<code>.svg</code>): o formato aberto da internet. É
texto: dá para abrir num editor de texto e ler onde fica cada forma. Todo
navegador mostra, e o Inkscape o usa como formato próprio;</li>
<li><strong>AI</strong> (<code>.ai</code>): o formato do Adobe Illustrator;</li>
<li><strong>CDR</strong> (<code>.cdr</code>): o formato do CorelDRAW, muito
pedido em gráfica;</li>
<li><strong>EPS</strong> (<code>.eps</code>): um formato antigo, feito para
impressão, que quase todo programa e toda gráfica abrem;</li>
<li><strong>PDF</strong> (<code>.pdf</code>): o documento que abre igual em
qualquer computador. Pode guardar vetor, e por isso é o jeito mais comum de
mandar um arquivo pronto para a gráfica.</li>
</ul>
<p class="mb-3">Aparecem também o <strong>DXF</strong>, usado em máquinas de
corte a laser e em programas de desenho técnico, e o <strong>EMF</strong>, das
figuras de documentos do Windows.</p>

<h3 class="font-bold mt-4 mb-2">Qual mandar para quem</h3>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li>para o <strong>site do clube</strong>: SVG, que o navegador mostra direto;</li>
<li>para a <strong>gráfica</strong>: PDF, ou o formato que a gráfica pedir —
muitas pedem CDR;</li>
<li>para <strong>outra pessoa continuar editando</strong>: o formato do programa
que ela usa, ou SVG, que todos os programas vetoriais abrem;</li>
<li>para <strong>guardar o original</strong>: o formato do programa em que foi
feito, que não perde nada.</li>
</ul>
<p class="mb-3">Um cuidado: salvar em PNG ou JPG transforma o desenho em raster.
O arquivo abre em qualquer lugar, mas deixou de ser vetor, e ampliá-lo depois
volta a serrilhar.</p>
`;

export const modulo3: Module = {
  code: 'HM079.3',
  title: 'Programas, editores e formatos',
  description: 'Os programas especializados em desenho vetorial, a diferença entre editar pontos e editar formas, e os formatos em que um desenho vetorial é guardado.',
  lessons: [
    {
      code: 'HM079.3-L1',
      title: 'Os programas e os dois tipos de editor',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM079-2.1', 'HM079-7.1'],
      perguntas: 5,
      questions: [
        {
          id: 'HM079.3-L1-Q1', type: 'multiple_choice',
          prompt: 'Qual destes é um programa especializado em desenho vetorial?',
          data: { options: [
            { id: 'a', text: 'Inkscape.', correct: true },
            { id: 'b', text: 'GIMP.', porque: 'O GIMP é editor de bitmap: mexe em pixels.' },
            { id: 'c', text: 'Krita.', porque: 'O Krita é feito para pintura digital, em pixels.' },
            { id: 'd', text: 'Bloco de Notas.', porque: 'O Bloco de Notas edita texto, e não desenho.' },
          ]},
          explanation: 'Inkscape, Illustrator e CorelDRAW são os vetoriais mais conhecidos.',
        },
        {
          id: 'HM079.3-L1-Q2', type: 'matching',
          prompt: 'Ligue cada programa ao tipo de editor que ele é.',
          data: { pairs: [
            { left: 'Adobe Illustrator', right: 'Vetorial, pago' },
            { left: 'Inkscape', right: 'Vetorial, gratuito' },
            { left: 'Adobe Photoshop', right: 'Bitmap, pago' },
            { left: 'GIMP', right: 'Bitmap, gratuito' },
          ]},
          explanation: 'Dois vetoriais e dois de bitmap: um pago e um gratuito de cada.',
        },
        {
          id: 'HM079.3-L1-Q3', type: 'scenario',
          prompt: 'A diretoria quer tirar o fundo de uma foto da turma. Que tipo de programa abre?',
          data: { scenarios: [
            { id: 'a', text: 'Um editor de bitmap, como o GIMP.', correct: true },
            { id: 'b', text: 'Um editor vetorial, como o Inkscape.', porque: 'A foto é feita de pixels, e quem trata pixel é o editor de bitmap.' },
            { id: 'c', text: 'Um editor de texto.', porque: 'Editor de texto não mexe em imagem nenhuma.' },
            { id: 'd', text: 'Qualquer um: dá na mesma.', porque: 'Não dá: o vetorial edita formas, e a foto não tem formas para editar.' },
          ]},
          explanation: 'Foto é bitmap, e se trata no editor de bitmap.',
        },
        {
          id: 'HM079.3-L1-Q4', type: 'multiple_choice',
          prompt: 'No editor vetorial, o que acontece quando se apaga um objeto que estava por cima de outro?',
          data: { options: [
            { id: 'a', text: 'O objeto de baixo aparece inteiro.', correct: true },
            { id: 'b', text: 'Fica um buraco branco no lugar.', porque: 'Isso é a borracha do bitmap. No vetor, o objeto de baixo nunca deixou de existir.' },
            { id: 'c', text: 'Os dois objetos são apagados.', porque: 'Cada objeto se apaga sozinho.' },
            { id: 'd', text: 'O programa não deixa apagar.', porque: 'Deixa: basta selecionar o objeto e apagar.' },
          ]},
          explanation: 'No vetor, cada objeto é uma coisa separada na pilha.',
        },
        {
          id: 'HM079.3-L1-Q5', type: 'true_false',
          prompt: 'O CorelDRAW é muito usado em gráficas e empresas de comunicação visual no Brasil.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: muitas gráficas pedem o arquivo nele, em CDR.' },
          ]},
          explanation: 'É por isso que vale saber que ele existe, mesmo usando outro programa.',
        },
        {
          id: 'HM079.3-L1-Q6', type: 'scenario',
          prompt: 'O Caio vai desenhar o emblema da unidade para virar adesivo. Que tipo de editor serve melhor?',
          data: { scenarios: [
            { id: 'a', text: 'O vetorial: o emblema tem cor chapada e precisa de contorno para o corte.', correct: true },
            { id: 'b', text: 'O de bitmap, porque tem pincel.', porque: 'O pincel pinta pixels. O adesivo precisa do contorno, que só o vetor descreve.' },
            { id: 'c', text: 'O de bitmap, porque o adesivo é pequeno.', porque: 'O tamanho não decide. O que decide é a máquina de corte seguir a linha.' },
            { id: 'd', text: 'Nenhum: adesivo se desenha à mão.', porque: 'A máquina de corte segue um arquivo vetorial.' },
          ]},
          explanation: 'Cor chapada, contorno e qualquer tamanho: é trabalho de editor vetorial.',
        },
        {
          id: 'HM079.3-L1-Q7', type: 'multiple_choice',
          prompt: 'Qual destas é uma diferença entre o editor de bitmap e o vetorial?',
          data: { options: [
            { id: 'a', text: 'O de bitmap seleciona áreas de pixels; o vetorial seleciona objetos.', correct: true },
            { id: 'b', text: 'Só o de bitmap aceita cores.', porque: 'Os dois trabalham com cores.' },
            { id: 'c', text: 'Só o vetorial salva arquivos.', porque: 'Os dois salvam, cada um nos seus formatos.' },
            { id: 'd', text: 'O vetorial só funciona na internet.', porque: 'Inkscape, Illustrator e CorelDRAW rodam no computador.' },
          ]},
          explanation: 'A unidade de trabalho muda: pixel num, objeto no outro.',
        },
        {
          id: 'HM079.3-L1-Q8', type: 'true_false',
          prompt: 'Um editor vetorial não aceita foto dentro do desenho.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: ele aceita, só que a foto continua sendo raster lá dentro.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Os dois tipos se misturam, mas cada um é bom no seu.',
        },
      ],
    },
    {
      code: 'HM079.3-L2',
      title: 'Os formatos das imagens vetoriais',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['HM079-3.1'],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.3-L2-Q1', type: 'multiple_choice',
          prompt: 'Qual destes é um formato de imagem vetorial?',
          data: { options: [
            { id: 'a', text: 'SVG.', correct: true },
            { id: 'b', text: 'JPG.', porque: 'JPG guarda pixels: é raster.' },
            { id: 'c', text: 'PNG.', porque: 'PNG também guarda pixels.' },
            { id: 'd', text: 'MP3.', porque: 'MP3 é som, e não imagem.' },
          ]},
          explanation: 'SVG, AI, CDR, EPS e PDF são os cinco vetoriais mais comuns.',
        },
        {
          id: 'HM079.3-L2-Q2', type: 'matching',
          prompt: 'Ligue cada formato ao que ele é.',
          data: { pairs: [
            { left: 'SVG', right: 'O formato aberto da internet, que é texto' },
            { left: 'AI', right: 'O formato do Adobe Illustrator' },
            { left: 'CDR', right: 'O formato do CorelDRAW' },
            { left: 'EPS', right: 'Um formato antigo feito para impressão' },
          ]},
          explanation: 'O quinto é o PDF, o documento que abre igual em qualquer lugar.',
        },
        {
          id: 'HM079.3-L2-Q3', type: 'scenario',
          prompt: 'O emblema vai para o site do clube. Em que formato ele vai?',
          data: { scenarios: [
            { id: 'a', text: 'SVG.', correct: true },
            { id: 'b', text: 'CDR.', porque: 'O navegador não abre CDR: ele é do CorelDRAW.' },
            { id: 'c', text: 'AI.', porque: 'O navegador não abre AI: ele é do Illustrator.' },
            { id: 'd', text: 'EPS.', porque: 'EPS é para impressão, e o navegador não o mostra.' },
          ]},
          explanation: 'SVG é o vetor que todo navegador mostra.',
        },
        {
          id: 'HM079.3-L2-Q4', type: 'scenario',
          prompt: 'A Bia exportou o emblema em PNG e mandou para a gráfica imprimir a faixa de três metros. O que pode dar errado?',
          data: { scenarios: [
            { id: 'a', text: 'PNG é raster, e ampliado para a faixa pode serrilhar.', correct: true },
            { id: 'b', text: 'Nada: PNG é vetor.', porque: 'PNG guarda pixels. Salvar nele deixa o desenho de ser vetor.' },
            { id: 'c', text: 'A gráfica não abre PNG.', porque: 'Ela abre, o problema é a qualidade ao ampliar.' },
            { id: 'd', text: 'As cores somem.', porque: 'PNG guarda as cores. O que se perde é poder ampliar sem serrilhar.' },
          ]},
          explanation: 'Para a gráfica vai PDF, ou o formato que ela pedir: vetor.',
        },
        {
          id: 'HM079.3-L2-Q5', type: 'true_false',
          prompt: 'Um arquivo SVG pode ser aberto num editor de texto, e dá para ler onde fica cada forma.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o SVG é escrito em texto, como uma página da internet.' },
          ]},
          explanation: 'É por isso que o SVG é aberto: qualquer pessoa consegue ler o que ele guarda.',
        },
        {
          id: 'HM079.3-L2-Q6', type: 'multiple_choice',
          prompt: 'Qual é o jeito mais comum de mandar um desenho vetorial pronto para a gráfica?',
          data: { options: [
            { id: 'a', text: 'PDF.', correct: true },
            { id: 'b', text: 'JPG.', porque: 'JPG é raster e perde nitidez ao ampliar.' },
            { id: 'c', text: 'DOCX.', porque: 'DOCX é documento de texto do Word.' },
            { id: 'd', text: 'GIF.', porque: 'GIF é uma imagem de pixels, feita para a internet.' },
          ]},
          explanation: 'O PDF guarda vetor e abre igual em qualquer computador.',
        },
        {
          id: 'HM079.3-L2-Q7', type: 'scenario',
          prompt: 'A máquina de corte a laser do clube parceiro pede o desenho num formato de desenho técnico. Qual?',
          data: { scenarios: [
            { id: 'a', text: 'DXF.', correct: true },
            { id: 'b', text: 'PNG.', porque: 'PNG é raster: a máquina não tem linha para seguir.' },
            { id: 'c', text: 'MP4.', porque: 'MP4 é vídeo.' },
            { id: 'd', text: 'TXT.', porque: 'TXT é texto puro, sem desenho nenhum.' },
          ]},
          explanation: 'DXF é o formato das máquinas de corte e dos programas de desenho técnico.',
        },
      ],
    },
  ],
};
