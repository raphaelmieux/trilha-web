import type { Module } from '../../types';

/*
 * HM079 módulo 4 — o programa na mão.
 *
 * Requisito 8: escolher um programa de desenho vetorial, dizer por que, e
 * demonstrar cinco atalhos e vinte ferramentas dele. O dono da plataforma
 * decidiu que a demonstração acontece no editor da plataforma, que segue o
 * arranjo e os atalhos comuns aos programas de verdade, e que a escolha
 * justificada é de um programa de verdade — o que a pessoa usaria no
 * computador de casa ou do clube.
 *
 * A teoria não cita o 8.1 nem o 8.2. Passar no questionário dela gravaria os
 * dois como cumpridos, e a demonstração do laboratório deixaria de ser
 * necessária para a trilha fechar: quem cumpre o requisito 8 é o laboratório,
 * e só ele. Por isso os atalhos daqui são os que valem em quase todo programa,
 * com o aviso de que cada um tem a sua lista — escrever a lista de um programa
 * como se fosse de todos ensinaria um atalho que não funciona no outro.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Escolher o programa</h2>
<p class="mb-3">Não existe o programa certo para todo mundo: existe o programa
certo para o que se vai fazer, no computador que se tem. Cinco perguntas
ajudam a escolher:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>quanto custa</strong>: o Inkscape é gratuito; o Illustrator e o
CorelDRAW são pagos. Programa copiado sem licença não é opção — e o gratuito
faz tudo o que esta trilha pede;</li>
<li><strong>em que computador roda</strong>: Windows, macOS, Linux, ou só no
navegador;</li>
<li><strong>com quem o arquivo vai conversar</strong>: se a gráfica do clube
pede CDR, ajuda saber o que ela usa;</li>
<li><strong>se está em português</strong> e se há tutoriais fáceis de achar;</li>
<li><strong>o que se vai desenhar</strong>: emblema e cartaz qualquer um faz;
tela de aplicativo pede um programa feito para isso.</li>
</ul>
<p class="mb-3">Explicar a escolha é responder essas perguntas com a sua
situação: "escolhi o Inkscape porque é gratuito, roda no computador do clube,
que é Linux, e salva em SVG, que a gráfica e o site aceitam".</p>

<h3 class="font-bold mt-4 mb-2">Atalhos: o caminho curto</h3>
<p class="mb-3">Atalho é fazer com o teclado, ou com um gesto do mouse, o que
levaria vários cliques no menu. Quem desenha muito usa atalho o tempo todo,
porque a mão fica no desenho e não no menu. Estes valem na maioria dos
programas:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Ctrl + Z</strong>: desfazer o último passo;</li>
<li><strong>Ctrl + C</strong> e <strong>Ctrl + V</strong>: copiar e colar;</li>
<li><strong>Ctrl + G</strong>: agrupar os objetos selecionados;</li>
<li><strong>Delete</strong>: apagar o objeto selecionado;</li>
<li><strong>setas do teclado</strong>: empurrar o objeto um pouquinho, com mais
precisão do que o mouse;</li>
<li><strong>Shift + clique</strong>: somar mais um objeto à seleção;</li>
<li><strong>Shift enquanto arrasta a alça de tamanho</strong>: mudar o tamanho
sem esticar, mantendo a proporção.</li>
</ul>
<p class="mb-3">Cada programa tem também os seus, e a lista completa fica no
menu Ajuda. Uma letra sozinha costuma escolher uma ferramenta, e a letra muda
de programa para programa. É por isso que o requisito pede os atalhos
<strong>do programa escolhido</strong>: decorar a lista de outro programa não
serve.</p>

<h3 class="font-bold mt-4 mb-2">As ferramentas</h3>
<p class="mb-3">Ferramenta é cada coisa que o programa oferece para criar ou
mudar o desenho. Elas se juntam em famílias:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>escolher</strong>: seleção, edição de nós, zoom e mão;</li>
<li><strong>desenhar</strong>: caneta, lápis, linha, retângulo, elipse,
polígono, estrela e texto;</li>
<li><strong>pintar</strong>: cor de preenchimento, cor de contorno, gradiente e
conta-gotas;</li>
<li><strong>transformar</strong>: girar, mudar de tamanho, espelhar, alinhar e
distribuir;</li>
<li><strong>combinar</strong>: agrupar, unir duas formas, recortar uma pela
outra e mudar a ordem da pilha.</li>
</ul>
<p class="mb-3">Demonstrar uma ferramenta é usá-la para fazer alguma coisa no
desenho, e dizer o que ela fez: "com o conta-gotas, peguei o verde do escudo e
pintei a estrela". Clicar no botão e não fazer nada não mostra ferramenta
nenhuma.</p>
`;

export const modulo4: Module = {
  code: 'HM079.4',
  title: 'O programa na mão',
  description: 'Escolher um programa de desenho vetorial, dizer por quê, e mostrar atalhos e vinte ferramentas dele.',
  lessons: [
    {
      code: 'HM079.4-L1',
      title: 'Escolher o programa e aprender o caminho curto',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: [],
      perguntas: 4,
      questions: [
        {
          id: 'HM079.4-L1-Q1', type: 'scenario',
          prompt: 'O computador do clube é Linux, e o clube não tem dinheiro para licença. Que programa vetorial faz sentido?',
          data: { scenarios: [
            { id: 'a', text: 'O Inkscape: é gratuito e roda em Linux.', correct: true },
            { id: 'b', text: 'Uma cópia do Illustrator sem licença.', porque: 'Programa copiado sem licença não é opção, e o gratuito faz o que o clube precisa.' },
            { id: 'c', text: 'O GIMP.', porque: 'O GIMP é de bitmap. Para desenho vetorial, o gratuito é o Inkscape.' },
            { id: 'd', text: 'Nenhum: Linux não desenha.', porque: 'O Inkscape roda em Linux.' },
          ]},
          explanation: 'Custo e sistema são duas das perguntas que decidem a escolha.',
        },
        {
          id: 'HM079.4-L1-Q2', type: 'multiple_choice',
          prompt: 'Qual destas é uma boa justificativa para escolher um programa?',
          data: { options: [
            { id: 'a', text: 'Ele salva no formato que a gráfica do clube pede.', correct: true },
            { id: 'b', text: 'O ícone dele é bonito.', porque: 'O ícone não diz nada sobre o que o programa faz pelo seu desenho.' },
            { id: 'c', text: 'Foi o primeiro que apareceu na busca.', porque: 'Aparecer primeiro não responde a nenhuma das perguntas da escolha.' },
            { id: 'd', text: 'Todo mundo diz que é o melhor.', porque: 'Melhor para quem? A justificativa diz por que ele serve para você.' },
          ]},
          explanation: 'Justificar é ligar o programa à sua situação: custo, computador, gráfica, idioma, desenho.',
        },
        {
          id: 'HM079.4-L1-Q3', type: 'matching',
          prompt: 'Ligue cada atalho ao que ele faz na maioria dos programas.',
          data: { pairs: [
            { left: 'Ctrl + Z', right: 'Desfazer o último passo' },
            { left: 'Ctrl + G', right: 'Agrupar os objetos selecionados' },
            { left: 'Shift + clique', right: 'Somar um objeto à seleção' },
            { left: 'Setas do teclado', right: 'Empurrar o objeto um pouquinho' },
          ]},
          explanation: 'São atalhos comuns. Cada programa tem também os seus, no menu Ajuda.',
        },
        {
          id: 'HM079.4-L1-Q4', type: 'scenario',
          prompt: 'A Lia quer aumentar o escudo sem esticá-lo. O que ela segura enquanto arrasta a alça de tamanho?',
          data: { scenarios: [
            { id: 'a', text: 'Shift.', correct: true },
            { id: 'b', text: 'Delete.', porque: 'Delete apaga o objeto selecionado.' },
            { id: 'c', text: 'Ctrl + Z.', porque: 'Ctrl + Z desfaz. Não é para segurar enquanto se arrasta.' },
            { id: 'd', text: 'Nada: o programa não deixa mudar o tamanho.', porque: 'Deixa: o Shift só mantém a proporção enquanto se muda.' },
          ]},
          explanation: 'Shift durante o arrasto mantém a proporção.',
        },
        {
          id: 'HM079.4-L1-Q5', type: 'true_false',
          prompt: 'A letra que escolhe uma ferramenta é a mesma em todos os programas de desenho vetorial.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: a letra muda de programa para programa, e por isso vale aprender a do programa escolhido.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Os atalhos com Ctrl costumam coincidir; as letras sozinhas, não.',
        },
        {
          id: 'HM079.4-L1-Q6', type: 'matching',
          prompt: 'Ligue cada ferramenta à família dela.',
          data: { pairs: [
            { left: 'Conta-gotas', right: 'Pintar' },
            { left: 'Edição de nós', right: 'Escolher' },
            { left: 'Estrela', right: 'Desenhar' },
            { left: 'Espelhar', right: 'Transformar' },
          ]},
          explanation: 'Escolher, desenhar, pintar, transformar e combinar.',
        },
        {
          id: 'HM079.4-L1-Q7', type: 'scenario',
          prompt: 'O Davi clicou no botão do gradiente e mudou de ferramenta sem pintar nada. Ele demonstrou o gradiente?',
          data: { scenarios: [
            { id: 'a', text: 'Não: demonstrar é usar a ferramenta para fazer algo no desenho.', correct: true },
            { id: 'b', text: 'Sim: clicar no botão já conta.', porque: 'Clicar no botão não mostra o que a ferramenta faz.' },
            { id: 'c', text: 'Sim, se ele disser o nome dela.', porque: 'Dizer o nome não é usar. A demonstração mostra o efeito no desenho.' },
            { id: 'd', text: 'Não: gradiente não é ferramenta.', porque: 'Gradiente é ferramenta da família de pintar.' },
          ]},
          explanation: 'A demonstração é o efeito no desenho, com a explicação do que mudou.',
        },
      ],
    },
    {
      code: 'HM079.4-L2',
      title: 'Mostrando os atalhos e as ferramentas do programa',
      type: 'lab',
      content: '',
      requirementCodes: ['HM079-8.1', 'HM079-8.2'],
      labType: 'ferramentas_do_programa',
    },
  ],
};
