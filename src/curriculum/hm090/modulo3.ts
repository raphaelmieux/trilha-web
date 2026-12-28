import type { Module } from '../../types';

/*
 * HM090 módulo 3 — os tipos de arte digital.
 *
 * Requisito 6: a arte fractal, a interativa e a imersiva. As três se
 * confundem, porque uma obra pode ser mais de uma ao mesmo tempo, e as
 * questões perguntam o que distingue uma da outra: a fractal se define pela
 * forma, a interativa pela resposta a quem participa, e a imersiva por cercar
 * o corpo de quem entra.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Arte fractal</h2>
<p class="mb-3">Um <strong>fractal</strong> é uma forma que se repete dentro de
si mesma, cada vez menor. Olhe uma folha de samambaia: cada folhinha tem o
desenho da folha inteira, e cada pedacinho da folhinha também. O brócolis, os
galhos de uma árvore, o raio e o litoral de uma ilha são fractais da
natureza.</p>
<p class="mb-3">No computador, o fractal nasce de uma <strong>fórmula de
matemática repetida</strong> milhares de vezes. O mais famoso é o conjunto de
Mandelbrot: dá para aproximar a imagem para sempre, e sempre aparecem novas
espirais. A máquina faz as contas; o artista escolhe a fórmula, as cores, o
pedaço que vai mostrar e o enquadramento. É isso que transforma uma conta numa
obra.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Arte interativa</h2>
<p class="mb-3">Na arte <strong>interativa</strong>, a obra muda com o que a
pessoa faz: tocar, mexer o corpo, falar, apertar um botão, chegar mais perto.
Sem alguém participando, ela não se completa. Quem olha deixa de só olhar e
passa a fazer parte da obra.</p>
<p class="mb-3">Um exemplo antigo é o <em>Videoplace</em>, de Myron Krueger, dos
anos 1970: a silhueta da pessoa aparecia numa tela e brincava com formas
desenhadas pelo computador. Hoje há paredes que respondem ao toque, chãos que
mudam de cor quando se pisa, e obras na internet em que cada clique muda a
imagem. Por trás, há sensores, câmeras e um programa que decide como a obra
responde.</p>

<h2 class="text-xl font-bold mb-3 mt-6">Arte imersiva</h2>
<p class="mb-3">Na arte <strong>imersiva</strong>, a pessoa entra na obra. Ela
envolve o corpo inteiro: imagens projetadas nas paredes, no teto e no chão, som
em volta, às vezes luz e cheiro. Em vez de olhar um quadro na parede, a pessoa
anda por dentro dele.</p>
<p class="mb-3">Os óculos de <strong>realidade virtual</strong> também fazem
isso: para onde a pessoa vira a cabeça, a obra continua. Exposições que
projetam as pinturas de Van Gogh em salas inteiras, e os museus do coletivo
japonês teamLab, são exemplos conhecidos.</p>

<h3 class="font-bold mt-4 mb-2">Uma obra pode ser as três</h3>
<p class="mb-3">Uma sala com fractais projetados em volta, que mudam quando a
pessoa caminha, é fractal pela forma, imersiva porque cerca quem entra e
interativa porque responde. Para dizer o tipo, pergunte o que a obra faz:
repete a forma? Responde a quem participa? Envolve o corpo?</p>
`;

export const modulo3: Module = {
  code: 'HM090.3',
  title: 'Os tipos de arte digital',
  description: 'A arte fractal, a interativa e a imersiva.',
  lessons: [
    {
      code: 'HM090.3-L1',
      title: 'Fractal, interativa e imersiva',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM090-6.1', 'HM090-6.2', 'HM090-6.3'],
      perguntas: 4,
      questions: [
        {
          id: 'HM090.3-L1-Q1', type: 'multiple_choice',
          prompt: 'O que faz uma imagem ser um fractal?',
          data: { options: [
            { id: 'a', text: 'A forma se repete dentro de si, cada vez menor.', correct: true },
            { id: 'b', text: 'Ela muda de cor quando alguém toca na tela.', porque: 'Responder ao toque é da arte interativa.' },
            { id: 'c', text: 'Ela é projetada nas paredes e no chão da sala.', porque: 'Cercar quem entra é da arte imersiva.' },
            { id: 'd', text: 'Ela é feita de pontos grandes, um por um.', porque: 'Isso é pixel art.' },
          ]},
          explanation: 'Fractal é a forma que se repete em escala menor.',
        },
        {
          id: 'HM090.3-L1-Q2', type: 'true_false',
          prompt: 'A folha de samambaia é um exemplo de fractal na natureza.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: cada folhinha tem o desenho da folha inteira.' },
          ]},
          explanation: 'Samambaia, brócolis, galhos e raios são fractais naturais.',
        },
        {
          id: 'HM090.3-L1-Q3', type: 'multiple_choice',
          prompt: 'Na arte fractal feita no computador, o que é trabalho do artista?',
          data: { options: [
            { id: 'a', text: 'Escolher a fórmula, as cores e o enquadramento.', correct: true },
            { id: 'b', text: 'Fazer à mão as milhares de contas da fórmula.', porque: 'As contas o computador faz. O artista escolhe o resto.' },
            { id: 'c', text: 'Nada: a imagem sai pronta da máquina sozinha.', porque: 'Sem as escolhas do artista, é só uma conta.' },
            { id: 'd', text: 'Pintar cada espiral com um pincel de verdade.', porque: 'Não há pincel: quem desenha as espirais é a fórmula.' },
          ]},
          explanation: 'A máquina calcula; o artista escolhe.',
        },
        {
          id: 'HM090.3-L1-Q4', type: 'scenario',
          prompt: 'Num museu, um chão muda de cor onde as crianças pisam. Que tipo de arte é esse, antes de tudo?',
          data: { scenarios: [
            { id: 'a', text: 'Interativa, porque responde a quem pisa.', correct: true },
            { id: 'b', text: 'Fractal, porque tem muitas cores.', porque: 'Cor não faz fractal. O que faz é a forma repetida.' },
            { id: 'c', text: 'Pintura digital, porque tem cor.', porque: 'A pintura não muda com quem passa por ela.' },
            { id: 'd', text: 'Fotografia digital, porque é imagem.', porque: 'Foto não responde a quem pisa.' },
          ]},
          explanation: 'Responde à ação de quem participa: é interativa.',
        },
        {
          id: 'HM090.3-L1-Q5', type: 'multiple_choice',
          prompt: 'O que distingue a arte imersiva?',
          data: { options: [
            { id: 'a', text: 'Ela envolve o corpo inteiro de quem entra.', correct: true },
            { id: 'b', text: 'Ela só existe impressa em papel especial.', porque: 'Impressão numerada é a digigravura.' },
            { id: 'c', text: 'Ela é sempre pequena, do tamanho da mão.', porque: 'É o contrário: ela cerca a pessoa.' },
            { id: 'd', text: 'Ela é desenhada só com pontos e curvas.', porque: 'Isso é o desenho vetorial.' },
          ]},
          explanation: 'Na imersiva, a pessoa entra na obra.',
        },
        {
          id: 'HM090.3-L1-Q6', type: 'true_false',
          prompt: 'Uma obra não pode ser interativa e imersiva ao mesmo tempo.',
          data: { options: [
            { id: 'a', text: 'Falso', correct: true },
            { id: 'b', text: 'Verdadeiro', porque: 'É falso: uma sala que cerca a pessoa e muda quando ela anda é as duas coisas.' },
          ]},
          explanation: 'Os tipos se somam numa obra só.',
        },
        {
          id: 'HM090.3-L1-Q7', type: 'matching',
          prompt: 'Ligue cada tipo à pergunta que o identifica.',
          data: { pairs: [
            { left: 'Fractal', right: 'A forma se repete dentro de si?' },
            { left: 'Interativa', right: 'Ela responde a quem participa?' },
            { left: 'Imersiva', right: 'Ela envolve o corpo de quem entra?' },
          ]},
          explanation: 'Forma, resposta e corpo: uma pergunta para cada tipo.',
        },
      ],
    },
  ],
};
