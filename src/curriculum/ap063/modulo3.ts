import type { Module } from '../../types';

/*
 * AP063 módulo 3 — o requisito 2: apresentar, em ilustração ou multimídia, a
 * função do Visual Studio Code (2.1) e do Figma (2.2).
 *
 * A teoria explica o que cada um faz e em que momento do trabalho ele entra; o
 * laboratório é a apresentação de verdade, no PowerPoint da plataforma, com um
 * slide para cada ferramenta, a tela dela e a explicação da função no corpo.
 *
 * As telas que o laboratório oferece não são capturas dos programas
 * comerciais: a licença do repositório não comporta arte de terceiros. São
 * desenhos do arranjo que os dois têm — o editor com a árvore de arquivos e o
 * código colorido, a mesa de design com as pranchas e as camadas —, que é o
 * que se reconhece depois no computador de verdade.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Duas ferramentas, dois momentos do trabalho</h2>
<p class="mb-3">Um site passa por duas fases antes de ir ao ar: alguém
<strong>desenha</strong> como ele vai ser, e alguém <strong>escreve</strong> o
código que faz ele existir. Cada fase tem a sua ferramenta favorita no mercado,
e as duas desta lição estão entre as mais usadas do mundo.</p>

<h3 class="font-bold mt-4 mb-2">Figma: onde o site é desenhado</h3>
<p class="mb-3">O <strong>Figma</strong> é uma ferramenta de design de
interfaces. Nele se desenham as telas do site antes de existir uma linha de
código: onde fica o logotipo, como é o menu, que cor tem o botão, como a página
fica no celular.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Pranchas</strong> (ou quadros): cada tela do site é uma prancha,
no tamanho de um computador ou de um celular.</li>
<li><strong>Componentes</strong>: o botão desenhado uma vez e reaproveitado em
todas as telas; mudar o original muda todas as cópias.</li>
<li><strong>Protótipo</strong>: ligar as pranchas com setas para que um clique
num botão leve à outra tela, e testar o site antes de ele existir.</li>
<li><strong>Trabalho junto</strong>: roda no navegador, e várias pessoas mexem
no mesmo arquivo ao mesmo tempo, cada uma com o seu cursor, deixando
comentários.</li>
</ul>
<p class="mb-3">O que sai do Figma é o <strong>layout</strong> pronto, com as
medidas e as cores que quem vai programar precisa seguir.</p>

<h3 class="font-bold mt-4 mb-2">Visual Studio Code: onde o site é escrito</h3>
<p class="mb-3">O <strong>Visual Studio Code</strong> — chamado de VS Code — é
um editor de código gratuito, da Microsoft. É nele que o HTML, o CSS e o
JavaScript são escritos.</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Cores no código</strong>: cada tipo de coisa ganha uma cor — tag,
atributo, texto —, e o erro de digitação salta aos olhos.</li>
<li><strong>Autocompletar</strong>: começa-se a digitar uma tag e ele sugere o
resto, e fecha a tag sozinho.</li>
<li><strong>A pasta do projeto inteira</strong>: na lateral, todos os arquivos
do site, para pular de um para outro.</li>
<li><strong>Extensões</strong>: recursos a mais que se instalam, como a que
abre a página no navegador e a atualiza a cada vez que se salva.</li>
<li><strong>Terminal</strong> embutido, para rodar comandos sem sair do
editor.</li>
</ul>
<p class="mb-3">Não confunda com o <strong>Visual Studio</strong>, sem o
"Code": é outro programa da mesma empresa, maior e mais pesado, feito para
outro tipo de projeto.</p>

<h3 class="font-bold mt-4 mb-2">O caminho de um site</h3>
<p class="mb-3">O layout nasce no Figma, é aprovado por quem pediu o site, e só
então vai para o VS Code, onde vira código. Quando a equipe é pequena — às vezes
uma pessoa só —, é a mesma pessoa nos dois programas, em dias diferentes.</p>

<h3 class="font-bold mt-4 mb-2">E por que a página do módulo 4 é no bloco de notas?</h3>
<p class="mb-3">Porque o requisito 3 pede assim, e tem razão em pedir. No bloco
de notas não há cor, não há autocompletar, não há nada fazendo por você: cada
sinal de menor e cada tag de fechamento é você quem escreve. Quem escreve uma
página assim uma vez descobre que a página é só texto — e passa a entender o
que o VS Code está fazendo quando completa uma tag.</p>

<h3 class="font-bold mt-4 mb-2">Como apresentar a função de uma ferramenta</h3>
<p class="mb-3">O requisito pede ilustração ou multimídia. Uma apresentação
curta resolve bem: um slide para cada ferramenta, com o <strong>nome</strong>
no título, a <strong>tela</strong> dela para quem nunca viu reconhecer depois,
e no corpo <strong>para que ela serve</strong>, em frases suas. "O Figma é um
programa legal" não diz função nenhuma; "No Figma eu desenho as telas do site
antes de programar" diz.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> no Figma se desenha o site;
no VS Code se escreve o código dele. Um entra antes, o outro depois.</p>
</div>
`;

export const modulo3: Module = {
  code: 'AP063.3',
  title: 'As ferramentas do ofício',
  description: 'Para que serve o Visual Studio Code, para que serve o Figma, e uma apresentação que explica os dois.',
  lessons: [
    {
      code: 'AP063.3-L1',
      title: 'Para que serve o VS Code, e para que serve o Figma',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP063-2.1', 'AP063-2.2'],
      perguntas: 5,
      questions: [
        {
          id: 'AP063.3-L1-Q1', type: 'multiple_choice',
          prompt: 'Para que serve o Figma, no trabalho de fazer um site?',
          data: { options: [
            { id: 'a', text: 'Para desenhar as telas antes do código.', correct: true },
            { id: 'b', text: 'Para escrever o HTML e o CSS das páginas.',
              porque: 'Escrever o código é trabalho do editor de código, como o VS Code. O Figma é onde o site é desenhado.' },
            { id: 'c', text: 'Para colocar o site no ar num servidor.',
              porque: 'Pôr no ar é hospedar o site. O Figma fica antes de tudo, no desenho das telas.' },
            { id: 'd', text: 'Para navegar pelos sites dos outros.',
              porque: 'Navegar é trabalho do navegador. O Figma roda no navegador, mas serve para desenhar interfaces.' },
          ]},
          explanation: 'O Figma é a ferramenta de design: as telas, os componentes e o protótipo nascem nele.',
        },
        {
          id: 'AP063.3-L1-Q2', type: 'multiple_choice',
          prompt: 'Para que serve o Visual Studio Code?',
          data: { options: [
            { id: 'a', text: 'Para escrever o HTML, o CSS e o JavaScript.', correct: true },
            { id: 'b', text: 'Para desenhar o logotipo e escolher as cores do site.',
              porque: 'Desenhar é trabalho da ferramenta de design. O VS Code é um editor de código.' },
            { id: 'c', text: 'Para editar fotos do acampamento.',
              porque: 'Foto se edita num editor de imagem. O VS Code edita texto de programa.' },
            { id: 'd', text: 'Para fazer chamadas de vídeo com a equipe.',
              porque: 'O VS Code não faz chamada de vídeo: ele é o lugar onde o código é escrito.' },
          ]},
          explanation: 'O VS Code é um editor de código gratuito, com cores, autocompletar e a pasta do projeto à mão.',
        },
        {
          id: 'AP063.3-L1-Q3', type: 'ordering',
          prompt: 'Ordene o caminho de um site, do começo ao fim.',
          data: { items: [
            { id: 'a', text: 'Desenhar as telas no Figma', order: 1 },
            { id: 'b', text: 'Quem pediu o site aprova o layout', order: 2 },
            { id: 'c', text: 'Escrever o código no VS Code', order: 3 },
            { id: 'd', text: 'Abrir a página no navegador para conferir', order: 4 },
          ]},
          explanation: 'Desenhar, aprovar, escrever e conferir: o layout vem antes do código.',
        },
        {
          id: 'AP063.3-L1-Q4', type: 'multiple_choice',
          prompt: 'O que é um componente no Figma?',
          data: { options: [
            { id: 'a', text: 'Uma peça desenhada uma vez e reaproveitada nas telas.', correct: true },
            { id: 'b', text: 'Uma peça física do computador, como a memória.',
              porque: 'No Figma, componente é uma peça do desenho reaproveitada nas telas, e não uma peça do computador.' },
            { id: 'c', text: 'Uma tela inteira do site.',
              porque: 'Cada tela é uma prancha. O componente é uma peça repetida dentro delas, como um botão.' },
            { id: 'd', text: 'Um comentário deixado no desenho por outra pessoa da equipe.',
              porque: 'Comentário é comentário. Componente é a peça que se desenha uma vez e se repete.' },
          ]},
          explanation: 'O botão desenhado uma vez vira componente, e todas as telas usam cópias dele.',
        },
        {
          id: 'AP063.3-L1-Q5', type: 'multiple_choice',
          prompt: 'No VS Code, a Ana começou a digitar <foo e o editor sugeriu fechar a tag para ela. Que recurso é esse?',
          data: { options: [
            { id: 'a', text: 'O autocompletar.', correct: true },
            { id: 'b', text: 'O protótipo.',
              porque: 'Protótipo é do Figma: pranchas ligadas para testar o clique. O que completa a tag é o autocompletar.' },
            { id: 'c', text: 'O terminal.',
              porque: 'O terminal roda comandos. Quem sugere o resto da tag é o autocompletar.' },
            { id: 'd', text: 'O componente do botão.',
              porque: 'Componente é uma peça reaproveitada no Figma. Completar a tag é o autocompletar do editor.' },
          ]},
          explanation: 'Autocompletar sugere o resto e fecha as tags: menos digitação e menos erro.',
        },
        {
          id: 'AP063.3-L1-Q6', type: 'multiple_choice',
          prompt: 'Por que o requisito 3 pede a página escrita no bloco de notas, e não no VS Code?',
          data: { options: [
            { id: 'a', text: 'Porque sem ajuda se vê que a página é só texto.', correct: true },
            { id: 'b', text: 'Porque o VS Code não abre arquivos HTML.',
              porque: 'O VS Code abre HTML, e é feito para isso. O bloco de notas foi escolhido justamente por não ajudar.' },
            { id: 'c', text: 'Porque página feita no VS Code não abre no navegador.',
              porque: 'Abre, sim. O arquivo é o mesmo texto; só muda quanto o editor ajudou a escrever.' },
            { id: 'd', text: 'Porque o bloco de notas deixa a página mais bonita.',
              porque: 'O bloco de notas não muda a aparência de nada: a página fica igual, escrita em qualquer editor.' },
          ]},
          explanation: 'Escrever cada sinal à mão uma vez é o que faz entender o que o editor de código faz depois.',
        },
        {
          id: 'AP063.3-L1-Q7', type: 'true_false',
          prompt: 'Visual Studio e Visual Studio Code são o mesmo programa, com dois nomes.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: são dois programas da mesma empresa. O Visual Studio é maior e feito para outro tipo de projeto.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'O "Code" no nome faz diferença: o VS Code é o editor leve e gratuito.',
        },
        {
          id: 'AP063.3-L1-Q8', type: 'multiple_choice',
          prompt: 'Num slide que apresenta o Figma, qual frase diz a função dele?',
          data: { options: [
            { id: 'a', text: '"No Figma eu desenho as telas do site."', correct: true },
            { id: 'b', text: '"O Figma é um programa muito legal e famoso."',
              porque: 'Dizer que é legal não conta o que ele faz. A função é o que se faz com ele.' },
            { id: 'c', text: '"O Figma tem um nome curto."',
              porque: 'O nome não diz nada sobre o trabalho. A frase precisa dizer para que a ferramenta serve.' },
            { id: 'd', text: '"Muita gente usa o Figma."',
              porque: 'Ser popular não é função. A função é desenhar as telas do site.' },
          ]},
          explanation: 'Apresentar a função é dizer o que se faz com a ferramenta, e em que momento do trabalho.',
        },
      ],
    },
    {
      code: 'AP063.3-L2',
      title: 'Apresentando as duas ferramentas',
      type: 'lab',
      content: '',
      requirementCodes: ['AP063-2.1', 'AP063-2.2'],
      labType: 'apresentacao_de_ferramentas',
    },
  ],
};
