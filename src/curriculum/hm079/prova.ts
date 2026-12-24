import type { Question } from '../../types';

/*
 * A prova final da HM079.
 *
 * Mora num arquivo próprio, e não no meio de `finalExams.ts`, que já passa de
 * quatro mil linhas; o registro das provas a importa.
 *
 * Toda questão declara o requisito que mede. Os de teoria — do 1 ao 7 — têm
 * cada um pelo menos duas. Os de prática são medidos pela decisão que governa
 * o gesto, e nunca por "você fez?": que programa se escolhe e por quê, qual
 * desenho pede guia e qual pede mão livre, o que fazer com o comentário de um
 * profissional.
 */

export const provaHm079: Question[] = [
  {
    id: 'HM079-F-Q1', type: 'multiple_choice',
    requisitos: ['HM079-1.1'],
    prompt: 'O que o arquivo de um desenho vetorial guarda?',
    data: { options: [
      { id: 'a', text: 'A descrição de cada forma: pontos, curvas e cores.', correct: true },
      { id: 'b', text: 'A cor de cada pixel.', porque: 'Isso é o raster. O vetor guarda as formas.' },
      { id: 'c', text: 'Uma foto do desenho.', porque: 'Foto é raster. O vetor é uma receita, refeita quando se mostra.' },
      { id: 'd', text: 'Só o contorno, sem as cores.', porque: 'Ele guarda o preenchimento e o contorno de cada forma.' },
    ]},
    explanation: 'Desenho vetorial é desenho descrito por formas e números.',
  },
  {
    id: 'HM079-F-Q2', type: 'true_false',
    requisitos: ['HM079-1.1'],
    prompt: 'No desenho vetorial, cada forma é um objeto que se seleciona e se muda sozinho.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', correct: true },
      { id: 'b', text: 'Falso', porque: 'É verdadeiro: a estrela do emblema se escolhe e muda de cor sem mexer no escudo.' },
    ]},
    explanation: 'Objeto é a unidade do desenho vetorial.',
  },
  {
    id: 'HM079-F-Q3', type: 'matching',
    requisitos: ['HM079-2.1', 'HM079-7.1'],
    prompt: 'Ligue cada programa ao tipo de editor que ele é.',
    data: { pairs: [
      { left: 'CorelDRAW', right: 'Editor vetorial' },
      { left: 'GIMP', right: 'Editor de bitmap' },
      { left: 'Krita', right: 'Editor de bitmap feito para pintura' },
      { left: 'Inkscape', right: 'Editor vetorial gratuito' },
    ]},
    explanation: 'Vetoriais: Inkscape, Illustrator, CorelDRAW. Bitmap: Photoshop, GIMP, Krita.',
  },
  {
    id: 'HM079-F-Q4', type: 'multiple_choice',
    requisitos: ['HM079-2.1'],
    prompt: 'Qual destes grupos tem só programas de desenho vetorial?',
    data: { options: [
      { id: 'a', text: 'Inkscape, Illustrator e CorelDRAW.', correct: true },
      { id: 'b', text: 'Photoshop, GIMP e Krita.', porque: 'Os três são editores de bitmap.' },
      { id: 'c', text: 'Inkscape, GIMP e Word.', porque: 'O GIMP é de bitmap e o Word é de texto.' },
      { id: 'd', text: 'Illustrator, Photoshop e Paint.', porque: 'Photoshop e Paint mexem em pixels.' },
    ]},
    explanation: 'Os três vetoriais mais conhecidos.',
  },
  {
    id: 'HM079-F-Q5', type: 'multiple_choice',
    requisitos: ['HM079-3.1'],
    prompt: 'Quais são formatos de imagem vetorial?',
    data: { options: [
      { id: 'a', text: 'SVG, AI, CDR, EPS e PDF.', correct: true },
      { id: 'b', text: 'JPG, PNG, GIF, BMP e WEBP.', porque: 'Os cinco guardam pixels: são raster.' },
      { id: 'c', text: 'DOCX, XLSX, PPTX, TXT e CSV.', porque: 'São documentos e planilhas, e não imagens.' },
      { id: 'd', text: 'MP3, MP4, WAV, AVI e MOV.', porque: 'São som e vídeo.' },
    ]},
    explanation: 'Os cinco vetoriais mais comuns.',
  },
  {
    id: 'HM079-F-Q6', type: 'scenario',
    requisitos: ['HM079-3.1'],
    prompt: 'A gráfica do clube pediu o arquivo "no formato do CorelDRAW". Qual a terminação?',
    data: { scenarios: [
      { id: 'a', text: '.cdr', correct: true },
      { id: 'b', text: '.ai', porque: '.ai é o formato do Illustrator.' },
      { id: 'c', text: '.svg', porque: '.svg é o formato aberto da internet.' },
      { id: 'd', text: '.png', porque: '.png é raster.' },
    ]},
    explanation: 'CDR é do CorelDRAW; AI é do Illustrator; SVG é aberto.',
  },
  {
    id: 'HM079-F-Q7', type: 'true_false',
    requisitos: ['HM079-3.1'],
    prompt: 'Salvar o emblema em PNG mantém ele como desenho vetorial.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: o PNG guarda pixels, e o desenho deixa de ser vetor.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'PNG e JPG transformam o desenho em raster.',
  },
  {
    id: 'HM079-F-Q8', type: 'multiple_choice',
    requisitos: ['HM079-4.1'],
    prompt: 'Qual é a diferença principal entre vetor e raster?',
    data: { options: [
      { id: 'a', text: 'O vetor guarda formas; o raster guarda a cor de cada pixel.', correct: true },
      { id: 'b', text: 'O vetor é colorido e o raster é preto e branco.', porque: 'Os dois podem ter todas as cores.' },
      { id: 'c', text: 'O raster só existe impresso.', porque: 'Toda foto de celular é raster, na tela.' },
      { id: 'd', text: 'O vetor é sempre mais bonito.', porque: 'Cada um é melhor numa coisa: o vetor em cor chapada, o raster em foto.' },
    ]},
    explanation: 'Formas de um lado, pixels do outro.',
  },
  {
    id: 'HM079-F-Q9', type: 'multiple_choice',
    requisitos: ['HM079-4.1'],
    prompt: 'Para qual destas imagens o raster serve melhor que o vetor?',
    data: { options: [
      { id: 'a', text: 'A foto da turma no acampamento.', correct: true },
      { id: 'b', text: 'O ícone de uma barraca para o site.', porque: 'Ícone tem cor chapada e precisa de qualquer tamanho: é vetor.' },
      { id: 'c', text: 'O emblema que vai para a faixa.', porque: 'O emblema amplia sem perder só se for vetor.' },
      { id: 'd', text: 'O adesivo cortado na máquina.', porque: 'A máquina segue a linha, e a linha é do vetor.' },
    ]},
    explanation: 'Foto tem cor diferente em cada ponto: é o caso do raster.',
  },
  {
    id: 'HM079-F-Q10', type: 'scenario',
    requisitos: ['HM079-4.1'],
    prompt: 'Num raster, a Bia apagou a estrela do emblema com a borracha. O que ficou no lugar?',
    data: { scenarios: [
      { id: 'a', text: 'Um buraco, porque o escudo atrás não existia como objeto.', correct: true },
      { id: 'b', text: 'O escudo inteiro, que estava embaixo.', porque: 'Isso é no vetor. No raster, os pixels da estrela eram os únicos daquele lugar.' },
      { id: 'c', text: 'Outra estrela, desenhada sozinha.', porque: 'A borracha apaga e não cria nada.' },
      { id: 'd', text: 'Nada muda: no raster não dá para apagar.', porque: 'Dá: a borracha apaga pixels.' },
    ]},
    explanation: 'No raster não há pilha de objetos: só a camada de pixels.',
  },
  {
    id: 'HM079-F-Q11', type: 'multiple_choice',
    requisitos: ['HM079-5.1'],
    prompt: 'Por que o vetor não perde qualidade ao ser ampliado?',
    data: { options: [
      { id: 'a', text: 'Porque o computador refaz a forma no tamanho novo.', correct: true },
      { id: 'b', text: 'Porque ele tem pixels muito pequenos.', porque: 'O vetor não tem pixels guardados: tem a receita da forma.' },
      { id: 'c', text: 'Porque a impressora corrige as bordas.', porque: 'Não é a impressora: o desenho é refeito antes de imprimir.' },
      { id: 'd', text: 'Porque o arquivo cresce junto.', porque: 'O arquivo continua do mesmo tamanho: só a conta muda.' },
    ]},
    explanation: 'Ampliar um vetor é fazer a mesma conta com números maiores.',
  },
  {
    id: 'HM079-F-Q12', type: 'scenario',
    requisitos: ['HM079-5.1'],
    prompt: 'O mesmo arquivo do emblema vai para o crachá e para a faixa de três metros. O que se espera da faixa?',
    data: { scenarios: [
      { id: 'a', text: 'Bordas tão nítidas quanto no crachá.', correct: true },
      { id: 'b', text: 'Bordas em degraus, porque ampliou muito.', porque: 'Isso acontece com raster. O vetor é refeito no tamanho da faixa.' },
      { id: 'c', text: 'Cores mais claras, porque esticou.', porque: 'A cor é um número guardado: não muda com o tamanho.' },
      { id: 'd', text: 'Um desenho borrado.', porque: 'Borrão é o que o programa inventa ao ampliar raster.' },
    ]},
    explanation: 'Do crachá à faixa, o vetor continua liso.',
  },
  {
    id: 'HM079-F-Q13', type: 'true_false',
    requisitos: ['HM079-5.1'],
    prompt: 'Ampliar uma foto pequena para o tamanho de uma faixa cria os detalhes que faltavam.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: a foto só tem os pixels que tinha, e ampliar só os estica.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Raster ampliado serrilha ou borra.',
  },
  {
    id: 'HM079-F-Q14', type: 'multiple_choice',
    requisitos: ['HM079-6.1'],
    prompt: 'O que são as alças de uma curva de Bézier?',
    data: { options: [
      { id: 'a', text: 'Linhas que saem dos nós e puxam a curva para o lado delas.', correct: true },
      { id: 'b', text: 'Os pontos por onde a curva passa.', porque: 'Esses são os nós. As alças puxam, sem que a curva passe por elas.' },
      { id: 'c', text: 'A cor de dentro da curva.', porque: 'A cor é o preenchimento.' },
      { id: 'd', text: 'O contorno grosso da curva.', porque: 'O contorno é a linha desenhada. A alça não aparece no desenho final.' },
    ]},
    explanation: 'A direção da alça diz para onde a curva vai; o comprimento, o quanto puxa.',
  },
  {
    id: 'HM079-F-Q15', type: 'scenario',
    requisitos: ['HM079-6.1'],
    prompt: 'O Davi precisa da ponta de uma estrela, sem curva. Que tipo de nó ele usa?',
    data: { scenarios: [
      { id: 'a', text: 'Um nó de canto.', correct: true },
      { id: 'b', text: 'Um nó suave.', porque: 'O nó suave passa liso, sem quina: o contrário de uma ponta.' },
      { id: 'c', text: 'Muitos nós juntos.', porque: 'Nó demais deixa a linha ondulada, e não faz a ponta.' },
      { id: 'd', text: 'Nenhum nó.', porque: 'Toda forma passa por nós. A ponta está num nó de canto.' },
    ]},
    explanation: 'Nó de canto faz ponta; nó suave faz curva lisa.',
  },
  {
    id: 'HM079-F-Q16', type: 'multiple_choice',
    requisitos: ['HM079-6.1'],
    prompt: 'Por que a curva de Bézier é a estrutura do desenho vetorial?',
    data: { options: [
      { id: 'a', text: 'Porque todo contorno curvo é feito delas, com poucos nós editáveis.', correct: true },
      { id: 'b', text: 'Porque ela deixa os arquivos coloridos.', porque: 'A cor vem do preenchimento, e não da curva.' },
      { id: 'c', text: 'Porque só ela pode ser impressa.', porque: 'Tudo se imprime. A questão é como a forma se descreve.' },
      { id: 'd', text: 'Porque ela transforma fotos em vetor.', porque: 'Isso é o rastreador. A curva é como o contorno é descrito.' },
    ]},
    explanation: 'Letra, emblema, animal: todo contorno curvo é uma lista de nós e alças.',
  },
  {
    id: 'HM079-F-Q17', type: 'scenario',
    requisitos: ['HM079-7.1'],
    prompt: 'A diretoria precisa tirar uma mancha de uma foto antiga do clube. Que editor abre?',
    data: { scenarios: [
      { id: 'a', text: 'Um editor de bitmap, como o Photoshop ou o GIMP.', correct: true },
      { id: 'b', text: 'Um editor vetorial, como o Illustrator.', porque: 'A foto é raster, e a mancha são pixels: quem os conserta é o editor de bitmap.' },
      { id: 'c', text: 'O CorelDRAW, porque a gráfica usa.', porque: 'O CorelDRAW é vetorial. Foto se trata no editor de bitmap.' },
      { id: 'd', text: 'Um editor de texto.', porque: 'Editor de texto não abre foto.' },
    ]},
    explanation: 'Foto e pixel: editor de bitmap.',
  },
  {
    id: 'HM079-F-Q18', type: 'multiple_choice',
    requisitos: ['HM079-7.1'],
    prompt: 'Qual destas ferramentas é típica do editor vetorial?',
    data: { options: [
      { id: 'a', text: 'A edição de nós.', correct: true },
      { id: 'b', text: 'O carimbo.', porque: 'O carimbo copia pixels de um lugar para outro: é do bitmap.' },
      { id: 'c', text: 'O balde que pinta uma área de pixels.', porque: 'Pintar área de pixels é do bitmap.' },
      { id: 'd', text: 'A borracha que apaga pixels.', porque: 'Apagar pixel é do bitmap. No vetor se apaga o objeto.' },
    ]},
    explanation: 'Nós são do vetor; pixel é do bitmap.',
  },
  {
    id: 'HM079-F-Q19', type: 'scenario',
    requisitos: ['HM079-8.1'],
    prompt: 'A Lia escolheu o Inkscape e precisa explicar por quê. Qual explicação responde à escolha?',
    data: { scenarios: [
      { id: 'a', text: 'É gratuito, roda no computador do clube e salva em SVG, que o site aceita.', correct: true },
      { id: 'b', text: 'Uma amiga disse que é bom.', porque: 'A opinião da amiga não diz por que ele serve para o que a Lia vai fazer.' },
      { id: 'c', text: 'É o primeiro da lista.', porque: 'A posição na lista não responde a nenhuma das perguntas da escolha.' },
      { id: 'd', text: 'Tem um ícone bonito.', porque: 'O ícone não muda o que o programa faz.' },
    ]},
    explanation: 'Custo, computador, formato, idioma, desenho: a justificativa é da situação de quem escolhe.',
  },
  {
    id: 'HM079-F-Q20', type: 'true_false',
    requisitos: ['HM079-8.1'],
    prompt: 'Para cumprir o requisito, vale demonstrar os atalhos de qualquer programa, mesmo que não seja o escolhido.',
    data: { options: [
      { id: 'a', text: 'Verdadeiro', porque: 'É falso: o requisito pede os atalhos do programa escolhido, e eles mudam de um para outro.' },
      { id: 'b', text: 'Falso', correct: true },
    ]},
    explanation: 'Os atalhos de um programa não funcionam todos no outro.',
  },
  {
    id: 'HM079-F-Q21', type: 'scenario',
    requisitos: ['HM079-8.2'],
    prompt: 'O Caio quer mostrar a ferramenta de espelhar. O que ele faz?',
    data: { scenarios: [
      { id: 'a', text: 'Espelha uma asa do emblema e diz que ela virou para o outro lado.', correct: true },
      { id: 'b', text: 'Clica no botão de espelhar sem nada selecionado.', porque: 'Sem objeto, a ferramenta não faz nada para mostrar.' },
      { id: 'c', text: 'Diz o nome da ferramenta.', porque: 'Dizer o nome não é demonstrar o uso.' },
      { id: 'd', text: 'Mostra um vídeo de outra pessoa usando.', porque: 'A demonstração é dele, no programa dele.' },
    ]},
    explanation: 'Demonstrar é usar a ferramenta no desenho e dizer o que ela fez.',
  },
  {
    id: 'HM079-F-Q22', type: 'matching',
    requisitos: ['HM079-9.1', 'HM079-9.2', 'HM079-9.5'],
    prompt: 'Ligue cada desenho à técnica que ele pede.',
    data: { pairs: [
      { left: 'O emblema D1', right: 'Linhas guia e régua' },
      { left: 'Um desenho de sua escolha', right: 'A ferramenta de mão livre' },
      { left: 'O rosto a partir de uma foto', right: 'O rastreador de bitmap e a transparência' },
    ]},
    explanation: 'Cada desenho do requisito 9 mostra uma técnica.',
  },
  {
    id: 'HM079-F-Q23', type: 'scenario',
    requisitos: ['HM079-9.4'],
    prompt: 'O cartaz do campori tem o nome do evento pequeno no canto e um parágrafo longo no meio. O que muda primeiro?',
    data: { scenarios: [
      { id: 'a', text: 'O nome do evento fica grande, e o parágrafo sai para o folheto.', correct: true },
      { id: 'b', text: 'Pôr mais cores no fundo.', porque: 'Cor no fundo não resolve a hierarquia: o nome continuaria escondido.' },
      { id: 'c', text: 'Diminuir a data para caber o parágrafo.', porque: 'A data é o que mais precisa se ler.' },
      { id: 'd', text: 'Nada: o cartaz tem tudo escrito.', porque: 'Ter tudo escrito não adianta se ninguém lê de passagem.' },
    ]},
    explanation: 'O quê, quando e onde, nessa ordem de tamanho.',
  },
  {
    id: 'HM079-F-Q24', type: 'scenario',
    requisitos: ['HM079-9.3'],
    prompt: 'O tucano da Bia ficou com cara de silhueta. O que dá vida a ele?',
    data: { scenarios: [
      { id: 'a', text: 'Detalhes por cima: o olho com brilho, a sombra e as penas.', correct: true },
      { id: 'b', text: 'Aumentar o desenho.', porque: 'Maior, a silhueta continua silhueta.' },
      { id: 'c', text: 'Trocar a cor do corpo.', porque: 'A cor nova continua chapada, sem volume.' },
      { id: 'd', text: 'Apagar o contorno.', porque: 'Tirar o contorno deixa o desenho ainda mais simples.' },
    ]},
    explanation: 'Do grande para o pequeno: o detalhe vem por cima da forma grande.',
  },
  {
    id: 'HM079-F-Q25', type: 'matching',
    requisitos: ['HM079-10.1'],
    prompt: 'Ligue cada comentário de profissional ao que fazer com ele.',
    data: { pairs: [
      { left: 'O texto não está em curvas', right: 'Consertar: é problema' },
      { left: 'A sombra ficaria melhor mais escura', right: 'Testar e decidir: é sugestão' },
      { left: 'Eu preferia o fundo roxo', right: 'Ouvir e decidir: é gosto' },
    ]},
    explanation: 'Problema se conserta; sugestão se testa; gosto se ouve.',
  },
  {
    id: 'HM079-F-Q26', type: 'scenario',
    requisitos: ['HM079-10.1'],
    prompt: 'O que se apresenta ao instrutor depois da avaliação dos profissionais?',
    data: { scenarios: [
      { id: 'a', text: 'O desenho de antes, os comentários, o de depois e o porquê de cada mudança.', correct: true },
      { id: 'b', text: 'Só o desenho final.', porque: 'Sem o antes e os comentários, ninguém vê o que a avaliação mudou.' },
      { id: 'c', text: 'Só os elogios.', porque: 'O que importa são as propostas de alteração e o que se fez com elas.' },
      { id: 'd', text: 'O contato dos profissionais.', porque: 'O requisito pede os comentários e as alterações, e não o contato.' },
    ]},
    explanation: 'Antes, comentário, depois, e o motivo de cada decisão.',
  },
];
