import type { Module } from '../../types';

/*
 * HM079 módulo 2 — a curva de Bézier.
 *
 * Requisito 6: o que é a curva e por que ela importa para a estrutura do
 * desenho. A importância se mede no que ela dá ao desenho, e não na
 * biografia de quem a inventou — por isso a história ocupa um parágrafo, e o
 * resto é o nó, a alça e o que acontece quando se mexe em cada um. É o que a
 * pessoa vai fazer com a caneta no laboratório do módulo 4.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">A curva que se desenha com dois pontos e duas alças</h2>
<p class="mb-3">A <strong>curva de Bézier</strong> é o jeito de descrever uma
curva com poucos números. Ela tem dois <strong>nós</strong>, o ponto onde a
curva começa e o ponto onde termina, e duas <strong>alças</strong>, uma saindo
de cada nó. A curva passa pelos nós, mas não passa pelas alças: cada alça
<strong>puxa</strong> a curva para o seu lado, como um ímã.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>a direção da alça</strong> diz para onde a curva sai do nó;</li>
<li><strong>o comprimento da alça</strong> diz o quanto ela puxa: alça comprida
faz uma curva mais aberta, alça curta faz uma curva mais fechada;</li>
<li><strong>sem alça nenhuma</strong>, o caminho entre os dois nós é uma reta.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">De onde ela veio</h3>
<p class="mb-3">O nome é de Pierre Bézier, engenheiro da fábrica de carros
Renault, que nos anos 1960 precisava descrever as curvas das carrocerias de um
jeito que uma máquina conseguisse repetir. Paul de Casteljau, na Citroën, tinha
chegado à mesma conta pouco antes. Mais tarde a ideia foi parar nos programas
de desenho, nas impressoras e nas letras das fontes.</p>

<h3 class="font-bold mt-4 mb-2">Nó suave e nó de canto</h3>
<p class="mb-3">Num caminho com várias curvas seguidas, cada nó do meio tem
duas alças: uma para a curva que chega e outra para a que sai. Quando as duas
ficam na mesma reta, o nó é <strong>suave</strong> e a curva passa por ele sem
quina — é assim que se desenha uma gota ou uma folha. Quando cada alça aponta
para um lado, o nó é de <strong>canto</strong>, e ali a linha faz uma ponta,
como a ponta de uma estrela.</p>

<h3 class="font-bold mt-4 mb-2">Por que ela é a estrutura do desenho vetorial</h3>
<p class="mb-3">Todo contorno curvo de um desenho vetorial é feito de curvas de
Bézier ligadas umas às outras. Com elas, qualquer forma — a letra "S", o
contorno de um animal, a borda de uma bandeira ondulando — vira uma lista curta
de nós e alças. Isso dá três coisas:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>a forma se refaz em qualquer tamanho</strong>, porque nós e alças
são números;</li>
<li><strong>a forma se edita</strong>: arrastar um nó ou girar uma alça muda a
curva na hora, sem redesenhar;</li>
<li><strong>poucos nós bastam</strong>: um círculo se faz com quatro nós suaves.
Nó demais deixa a linha ondulada e o arquivo pesado.</li>
</ul>
<p class="mb-3">A ferramenta <strong>Caneta</strong> dos programas de desenho
é a curva de Bézier na mão: cada clique põe um nó, e arrastar enquanto se clica
puxa as alças.</p>
`;

export const modulo2: Module = {
  code: 'HM079.2',
  title: 'A curva de Bézier',
  description: 'O nó, a alça e a curva que eles desenham, e por que todo desenho vetorial é feito delas.',
  lessons: [
    {
      code: 'HM079.2-L1',
      title: 'Nós, alças e a curva de Bézier',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['HM079-6.1'],
      perguntas: 5,
      questions: [
        {
          id: 'HM079.2-L1-Q1', type: 'multiple_choice',
          prompt: 'Do que é feita uma curva de Bézier?',
          data: { options: [
            { id: 'a', text: 'De dois nós e das alças que puxam a curva.', correct: true },
            { id: 'b', text: 'De muitos pixels enfileirados.', porque: 'Pixel é do raster. A curva de Bézier é descrita por poucos pontos.' },
            { id: 'c', text: 'De um centro e um raio.', porque: 'Isso descreve um círculo, e não uma curva qualquer.' },
            { id: 'd', text: 'De uma foto da curva.', porque: 'A curva é uma conta, e não uma imagem dela.' },
          ]},
          explanation: 'Dois nós por onde ela passa e duas alças que a puxam.',
        },
        {
          id: 'HM079.2-L1-Q2', type: 'true_false',
          prompt: 'A curva de Bézier passa pelas pontas das alças.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: a curva passa pelos nós, e as alças só a puxam para o lado delas.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'A alça é como um ímã: puxa a curva sem que ela encoste.',
        },
        {
          id: 'HM079.2-L1-Q3', type: 'scenario',
          prompt: 'A Lia arrastou a alça de um nó para mais longe dele. O que aconteceu com a curva?',
          data: { scenarios: [
            { id: 'a', text: 'Ficou mais aberta, puxada para o lado da alça.', correct: true },
            { id: 'b', text: 'Virou uma reta.', porque: 'Reta é quando não há alça. Alça mais comprida puxa mais.' },
            { id: 'c', text: 'Sumiu do desenho.', porque: 'Mexer na alça muda a forma da curva, e não a apaga.' },
            { id: 'd', text: 'Ganhou mais nós.', porque: 'A alça não cria nós. Quem cria nó é o clique da caneta.' },
          ]},
          explanation: 'O comprimento da alça diz o quanto ela puxa.',
        },
        {
          id: 'HM079.2-L1-Q4', type: 'matching',
          prompt: 'Ligue cada situação ao que ela desenha.',
          data: { pairs: [
            { left: 'Sem alça entre os dois nós', right: 'Uma reta' },
            { left: 'Alças na mesma reta, uma de cada lado do nó', right: 'Uma curva lisa, sem quina' },
            { left: 'Alças apontando para lados diferentes', right: 'Uma ponta, como a de uma estrela' },
            { left: 'Alça bem curta', right: 'Uma curva mais fechada' },
          ]},
          explanation: 'Nó suave passa liso; nó de canto faz ponta.',
        },
        {
          id: 'HM079.2-L1-Q5', type: 'multiple_choice',
          prompt: 'Por que a curva de Bézier é importante para o desenho vetorial?',
          data: { options: [
            { id: 'a', text: 'Porque descreve qualquer contorno curvo com poucos números editáveis.', correct: true },
            { id: 'b', text: 'Porque deixa as fotos mais nítidas.', porque: 'Foto é raster, e a curva não mexe nos pixels dela.' },
            { id: 'c', text: 'Porque só ela imprime colorido.', porque: 'A cor não depende da curva: depende do preenchimento e do contorno.' },
            { id: 'd', text: 'Porque dispensa o computador.', porque: 'Ela foi feita justamente para o computador conseguir refazer a curva.' },
          ]},
          explanation: 'Poucos nós e alças, refeitos em qualquer tamanho e editáveis a qualquer hora.',
        },
        {
          id: 'HM079.2-L1-Q6', type: 'scenario',
          prompt: 'O contorno do peixe que o Caio desenhou tem oitenta nós, e a linha ficou cheia de ondinhas. O que resolve?',
          data: { scenarios: [
            { id: 'a', text: 'Usar menos nós, com alças que façam a curva.', correct: true },
            { id: 'b', text: 'Pôr mais nós para alisar.', porque: 'Nó demais é o que faz as ondinhas. A curva lisa vem de poucos nós bem puxados.' },
            { id: 'c', text: 'Aumentar a espessura do contorno.', porque: 'A linha grossa esconde um pouco, mas as ondinhas continuam lá.' },
            { id: 'd', text: 'Transformar o peixe em foto.', porque: 'Virar raster tira a vantagem do vetor e não alisa nada.' },
          ]},
          explanation: 'Um círculo se faz com quatro nós: menos é mais liso e mais leve.',
        },
        {
          id: 'HM079.2-L1-Q7', type: 'multiple_choice',
          prompt: 'Pierre Bézier criou a curva para resolver que problema?',
          data: { options: [
            { id: 'a', text: 'Descrever as curvas das carrocerias de carro para uma máquina repetir.', correct: true },
            { id: 'b', text: 'Desenhar letras para os jornais.', porque: 'As fontes vieram depois. O problema dele eram os carros da Renault.' },
            { id: 'c', text: 'Melhorar a qualidade das fotos.', porque: 'Ele trabalhava com desenho de peças, e não com fotografia.' },
            { id: 'd', text: 'Criar jogos de computador.', porque: 'Nos anos 1960 o uso era industrial: carrocerias.' },
          ]},
          explanation: 'Era engenharia: uma curva que a máquina conseguisse reproduzir sempre igual.',
        },
        {
          id: 'HM079.2-L1-Q8', type: 'true_false',
          prompt: 'Na ferramenta Caneta, clicar e arrastar ao mesmo tempo puxa as alças do nó.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: o clique põe o nó, e o arrasto puxa as alças dele.' },
          ]},
          explanation: 'Clique simples faz canto; clique arrastado faz curva.',
        },
      ],
    },
  ],
};
