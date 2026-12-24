import type { Module } from '../../types';

/*
 * AP052 módulo 4 — os jeitos de organizar um programa. O paradigma (3.17) é a
 * palavra que junta os outros quatro: a programação linear (3.5), a
 * estruturada (3.7), a modular (3.6) e a orientada a objetos (3.8).
 *
 * A ordem é a da história e a do tamanho do programa: o linear serve enquanto
 * ele cabe numa folha, o estruturado põe ordem nos desvios, o modular divide o
 * que ficou grande demais para uma pessoa, e os objetos juntam os dados às
 * ações que mexem neles. O exemplo é um só, o programa do clube, organizado de
 * cada jeito.
 *
 * "Programação linear" tem um homônimo na matemática — o método de otimização
 * —, e quem pesquisar o termo na lição de história vai esbarrar nele. A lição
 * avisa, para a pesquisa não trazer a definição errada.
 */

const conteudo_L1 = `
<h2 class="text-xl font-bold mb-3">Um jeito de pensar o programa</h2>
<p class="mb-3"><strong>Paradigma de programação</strong> é um modelo, um
jeito de pensar e organizar um programa. O mesmo problema — controlar as
presenças do clube — pode ser resolvido de várias maneiras, e cada paradigma
escolhe uma: uma lista de passos de cima a baixo, blocos bem encaixados,
partes separadas que conversam entre si, ou objetos que guardam os próprios
dados.</p>
<p class="mb-3">Algumas linguagens nasceram para um paradigma; outras aceitam
vários. O Python, por exemplo, deixa escrever de forma estruturada, modular e
orientada a objetos, e muitos programas misturam os três.</p>

<h3 class="font-bold mt-4 mb-2">Programação linear: tudo numa fila só</h3>
<p class="mb-3">Na <strong>programação linear</strong>, o programa é uma
sequência única de instruções, executada de cima para baixo, num bloco só, sem
divisão em partes. Quando precisava voltar ou pular, o programador antigo usava
a instrução <code>GOTO</code> — "vá para a linha 100" —, comum no BASIC dos
primeiros computadores pessoais.</p>
<p class="mb-3">Para um programa de dez linhas, funciona. O problema aparece
quando ele cresce: os saltos para cá e para lá se cruzam, e ninguém mais
consegue seguir o caminho. Esse emaranhado ganhou o apelido de
<strong>código espaguete</strong>.</p>
<p class="mb-3">Cuidado ao pesquisar: na matemática, "programação linear" é
outra coisa — um método de cálculo para achar o melhor resultado possível,
como a forma mais barata de comprar a comida do acampamento. O nome é igual,
o assunto não.</p>

<h3 class="font-bold mt-4 mb-2">Programação estruturada: três peças e nenhum salto</h3>
<p class="mb-3">A <strong>programação estruturada</strong> nasceu para acabar
com o espaguete. Ela monta o programa só com as três peças que você já
conhece — <strong>sequência</strong>, <strong>decisão</strong> e
<strong>repetição</strong> — e cada bloco tem uma entrada e uma saída. Nada de
saltar para o meio de outro bloco.</p>
<p class="mb-3">Nos anos 1960, os matemáticos Corrado Böhm e Giuseppe Jacopini
mostraram que qualquer programa pode ser escrito só com essas três peças, e o
cientista Edsger Dijkstra escreveu um texto famoso pedindo o fim do
<code>GOTO</code>. Linguagens como Pascal e C foram feitas assim. O resultado
é um programa que se lê de cima para baixo, como um texto bem dividido em
parágrafos.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> paradigma é o jeito de
organizar o programa. A programação linear põe tudo numa fila, com saltos; a
estruturada usa só sequência, decisão e repetição, em blocos de uma entrada e
uma saída.</p>
</div>
`;

const conteudo_L2 = `
<h2 class="text-xl font-bold mb-3">Quando o programa fica grande</h2>
<p class="mb-3">Um programa estruturado de cem linhas se lê bem. Um de dez mil,
não, por mais bem escrito que seja. Os dois paradigmas desta lição resolvem o
tamanho.</p>

<h3 class="font-bold mt-4 mb-2">Programação modular: dividir em partes</h3>
<p class="mb-3">A <strong>programação modular</strong> divide o programa em
partes independentes, os <strong>módulos</strong>, cada uma com uma tarefa e
um nome. O programa do clube pode ter um módulo de inscrições, um de presenças
e um de mensalidades. Dentro deles, cada tarefa menor vira uma
<strong>função</strong>:</p>
<pre class="p-3 rounded-lg mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.35)"><code>def total_de_presencas(respostas):
    return respostas.count("presente")</code></pre>
<p class="mb-3">Dividir traz três ganhos:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Reaproveitar</strong>: a função que conta presenças serve para o
sábado, para o acampamento e para o campori.</li>
<li><strong>Consertar sem medo</strong>: um erro nas mensalidades se procura no
módulo das mensalidades, e mexer ali não estraga as presenças.</li>
<li><strong>Trabalhar em equipe</strong>: cada pessoa cuida de um módulo ao
mesmo tempo.</li>
</ul>

<h3 class="font-bold mt-4 mb-2">Programação orientada a objetos: dados e ações juntos</h3>
<p class="mb-3">A <strong>programação orientada a objetos</strong> organiza o
programa em <strong>objetos</strong>, e cada objeto junta os dados de uma
coisa — os <strong>atributos</strong> — com as ações que mexem nesses dados —
os <strong>métodos</strong>.</p>
<p class="mb-3">Os objetos saem de uma <strong>classe</strong>, que é o molde.
A classe <code>Membro</code> diz que todo membro tem nome, idade e unidade, e
sabe pagar a mensalidade. Cada desbravador do clube é um objeto feito desse
molde, com os próprios dados:</p>
<pre class="p-3 rounded-lg mb-3 text-sm overflow-x-auto" style="background: rgba(0,0,0,.35)"><code>class Membro:
    def __init__(self, nome, unidade):
        self.nome = nome
        self.unidade = unidade
        self.pagou = False

    def pagar_mensalidade(self):
        self.pagou = True

lia = Membro("Lia", "Falcão")
lia.pagar_mensalidade()</code></pre>
<p class="mb-3">Duas ideias vêm com os objetos:</p>
<ul class="list-disc pl-5 mb-3 space-y-1">
<li><strong>Encapsulamento</strong>: quem usa o objeto chama o método e não
precisa saber como ele funciona por dentro, como quem aperta o botão do
elevador.</li>
<li><strong>Herança</strong>: uma classe pode herdar de outra. Desbravador e
Conselheiro herdam tudo de Membro e acrescentam o que é só deles.</li>
</ul>
<p class="mb-3">Java, C#, C++ e Python são linguagens usadas com objetos.</p>

<div class="p-3 rounded-lg mt-4" style="background: rgba(59,130,246,.12)">
<p class="text-sm"><strong>Para guardar:</strong> a programação modular divide
o programa em módulos e funções, cada um com uma tarefa. A orientada a objetos
junta dados e ações em objetos, feitos a partir de classes.</p>
</div>
`;

export const modulo4: Module = {
  code: 'AP052.4',
  title: 'Os jeitos de organizar um programa',
  description: 'O que é um paradigma, e a programação linear, estruturada, modular e orientada a objetos.',
  lessons: [
    {
      code: 'AP052.4-L1',
      title: 'Paradigma, programação linear e estruturada',
      type: 'theory',
      content: conteudo_L1,
      requirementCodes: ['AP052-3.17', 'AP052-3.5', 'AP052-3.7'],
      perguntas: 5,
      questions: [
        {
          id: 'AP052.4-L1-Q1', type: 'multiple_choice',
          prompt: 'O que é um paradigma de programação?',
          data: { options: [
            { id: 'a', text: 'Um jeito de pensar e organizar um programa.', correct: true },
            { id: 'b', text: 'Um erro que aparece quando duas linguagens são usadas no mesmo computador.',
              porque: 'Não é erro. Paradigma é o modelo que se segue para organizar o programa.' },
            { id: 'c', text: 'O nome do arquivo principal do programa.',
              porque: 'Arquivo é onde o código fica. Paradigma é o jeito de organizá-lo.' },
            { id: 'd', text: 'Uma linguagem de programação muito antiga.',
              porque: 'Paradigma não é uma linguagem: várias linguagens seguem o mesmo paradigma.' },
          ]},
          explanation: 'Estruturado, modular e orientado a objetos são paradigmas: jeitos diferentes de organizar o mesmo problema.',
        },
        {
          id: 'AP052.4-L1-Q2', type: 'multiple_choice',
          prompt: 'Como é um programa feito em programação linear?',
          data: { options: [
            { id: 'a', text: 'Uma fila única de instruções, de cima para baixo, num bloco só.', correct: true },
            { id: 'b', text: 'Dividido em módulos com nome, cada um com uma tarefa.',
              porque: 'Isso é a programação modular. A linear não divide o programa em partes.' },
            { id: 'c', text: 'Organizado em objetos com atributos e métodos.',
              porque: 'Isso é orientação a objetos. A linear é uma fila só.' },
            { id: 'd', text: 'Um conjunto de regras em que o computador procura a resposta sozinho.',
              porque: 'Isso lembra a quinta geração. A linear é passo depois de passo, numa sequência.' },
          ]},
          explanation: 'Linear é tudo numa fila só; para voltar ou pular, usava-se o GOTO.',
        },
        {
          id: 'AP052.4-L1-Q3', type: 'multiple_choice',
          prompt: 'O que é "código espaguete"?',
          data: { options: [
            { id: 'a', text: 'Um programa cheio de saltos que se cruzam.', correct: true },
            { id: 'b', text: 'Um programa escrito em italiano.',
              porque: 'A língua não importa. O apelido descreve o caminho embolado dos saltos.' },
            { id: 'c', text: 'Um programa organizado em módulos bem separados.',
              porque: 'É o contrário: módulos bem separados são justamente o que desfaz o espaguete.' },
            { id: 'd', text: 'Um programa que demora para carregar.',
              porque: 'Não é sobre velocidade, e sim sobre o caminho que ninguém consegue seguir.' },
          ]},
          explanation: 'Quando os GOTO se cruzam, o caminho do programa vira um prato de macarrão.',
        },
        {
          id: 'AP052.4-L1-Q4', type: 'multiple_choice',
          prompt: 'Quais são as peças da programação estruturada?',
          data: { options: [
            { id: 'a', text: 'Sequência, decisão e repetição.', correct: true },
            { id: 'b', text: 'Classes, objetos e herança.',
              porque: 'Essas são peças da orientação a objetos. A estruturada usa sequência, decisão e repetição.' },
            { id: 'c', text: 'GOTO e números de linha.',
              porque: 'É o que a programação estruturada veio tirar. Ela não salta para o meio de outro bloco.' },
            { id: 'd', text: 'Compilador, interpretador e montador.',
              porque: 'Esses são tradutores, e não peças de organização do programa.' },
          ]},
          explanation: 'Böhm e Jacopini mostraram que qualquer programa pode ser escrito só com essas três peças.',
        },
        {
          id: 'AP052.4-L1-Q5', type: 'true_false',
          prompt: 'Na programação estruturada, cada bloco tem uma entrada e uma saída.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: é essa regra que impede os saltos para o meio dos blocos e deixa o programa legível de cima para baixo.' },
          ]},
          explanation: 'Uma entrada, uma saída, e o programa se lê como um texto dividido em parágrafos.',
        },
        {
          id: 'AP052.4-L1-Q6', type: 'scenario',
          prompt: 'O Pedro pesquisou "programação linear" e achou um método para comprar a comida do acampamento pelo menor preço. O que aconteceu?',
          data: { scenarios: [
            { id: 'a', text: 'Ele achou o homônimo da matemática.', correct: true },
            { id: 'b', text: 'Ele achou a definição certa: programação linear é economizar no programa.',
              porque: 'Na matemática, o termo é um método de cálculo. No requisito, é a fila única de instruções.' },
            { id: 'c', text: 'O site está errado, porque programação linear não existe.',
              porque: 'Existe, e com dois sentidos. O que ele achou é o da matemática.' },
            { id: 'd', text: 'Ele achou uma linguagem de programação chamada Linear.',
              porque: 'Não é uma linguagem. É um método de otimização com o mesmo nome.' },
          ]},
          explanation: 'Mesmo nome, outro assunto: na pesquisa, é preciso conferir de qual "programação linear" o texto fala.',
        },
        {
          id: 'AP052.4-L1-Q7', type: 'true_false',
          prompt: 'Cada linguagem de programação só aceita um paradigma.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: muitas aceitam vários. O Python deixa escrever de forma estruturada, modular e orientada a objetos.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Algumas nasceram para um paradigma, outras aceitam vários, e muitos programas misturam.',
        },
        {
          id: 'AP052.4-L1-Q8', type: 'multiple_choice',
          prompt: 'Para que tipo de programa a programação linear ainda funciona bem?',
          data: { options: [
            { id: 'a', text: 'Um programa bem pequeno.', correct: true },
            { id: 'b', text: 'O sistema de inscrições de todos os clubes da associação.',
              porque: 'Num programa grande, os saltos se cruzam e viram espaguete.' },
            { id: 'c', text: 'Um programa feito por uma equipe de vinte pessoas.',
              porque: 'Sem divisão em partes, vinte pessoas mexeriam no mesmo bloco ao mesmo tempo.' },
            { id: 'd', text: 'Qualquer programa, de qualquer tamanho, desde que use bastante GOTO para ir e voltar.',
              porque: 'Muito GOTO é justamente o que transforma o programa em espaguete.' },
          ]},
          explanation: 'Dez linhas numa fila só se leem bem. O problema é quando o programa cresce.',
        },
      ],
    },
    {
      code: 'AP052.4-L2',
      title: 'Programação modular e orientada a objetos',
      type: 'theory',
      content: conteudo_L2,
      requirementCodes: ['AP052-3.6', 'AP052-3.8'],
      perguntas: 5,
      questions: [
        {
          id: 'AP052.4-L2-Q1', type: 'multiple_choice',
          prompt: 'O que faz a programação modular?',
          data: { options: [
            { id: 'a', text: 'Divide o programa em partes, cada uma com uma tarefa.', correct: true },
            { id: 'b', text: 'Escreve o programa inteiro num bloco só, de cima para baixo.',
              porque: 'Isso é a programação linear. A modular divide em módulos.' },
            { id: 'c', text: 'Traduz o programa para código de máquina.',
              porque: 'Traduzir é trabalho do compilador ou do interpretador, e não de um paradigma.' },
            { id: 'd', text: 'Deixa o programa mais bonito na tela.',
              porque: 'A aparência é outra coisa. Modular é sobre como o código é dividido.' },
          ]},
          explanation: 'Inscrições num módulo, presenças em outro, mensalidades em outro: cada parte com sua tarefa.',
        },
        {
          id: 'AP052.4-L2-Q2', type: 'scenario',
          prompt: 'O programa do clube calcula as mensalidades errado. Com o programa dividido em módulos, onde o erro se procura primeiro?',
          data: { scenarios: [
            { id: 'a', text: 'No módulo das mensalidades.', correct: true },
            { id: 'b', text: 'No programa inteiro, linha por linha, desde o começo.',
              porque: 'É exatamente o trabalho que a divisão em módulos evita.' },
            { id: 'c', text: 'No módulo das presenças.',
              porque: 'As presenças têm outra tarefa. O erro de mensalidade mora no módulo das mensalidades.' },
            { id: 'd', text: 'No compilador.',
              porque: 'O compilador traduziu o que estava escrito. O erro está no código das mensalidades.' },
          ]},
          explanation: 'Cada módulo tem uma tarefa, e o erro de uma tarefa se procura no módulo dela.',
        },
        {
          id: 'AP052.4-L2-Q3', type: 'multiple_choice',
          prompt: 'Na orientação a objetos, o que é uma classe?',
          data: { options: [
            { id: 'a', text: 'O molde de onde os objetos saem.', correct: true },
            { id: 'b', text: 'Uma sala de aula do curso de programação.',
              porque: 'Aqui "classe" é um molde do programa, como a forma de onde saem os objetos.' },
            { id: 'c', text: 'Cada desbravador do clube guardado no programa, com o nome e a unidade dele.',
              porque: 'Cada desbravador é um objeto. A classe é o molde que diz o que todo membro tem.' },
            { id: 'd', text: 'Uma lista de números em ordem.',
              porque: 'Isso é uma lista. A classe descreve atributos e métodos.' },
          ]},
          explanation: 'A classe Membro diz o que todo membro tem e sabe fazer; cada membro é um objeto feito dela.',
        },
        {
          id: 'AP052.4-L2-Q4', type: 'matching',
          prompt: 'Ligue cada palavra da orientação a objetos ao exemplo dela no programa do clube.',
          data: { pairs: [
            { left: 'Classe', right: 'Membro, o molde de todos os membros' },
            { left: 'Objeto', right: 'A Lia, da unidade Falcão' },
            { left: 'Atributo', right: 'A unidade de cada membro' },
            { left: 'Método', right: 'Pagar a mensalidade' },
          ]},
          explanation: 'A classe é o molde; o objeto, cada um feito dele; o atributo, um dado; o método, uma ação.',
        },
        {
          id: 'AP052.4-L2-Q5', type: 'multiple_choice',
          prompt: 'Desbravador e Conselheiro aproveitam tudo o que Membro tem e acrescentam o que é deles. Como isso se chama?',
          data: { options: [
            { id: 'a', text: 'Herança.', correct: true },
            { id: 'b', text: 'Compilação.',
              porque: 'Compilação é traduzir o programa. Aproveitar o que outra classe tem é herança.' },
            { id: 'c', text: 'Código espaguete.',
              porque: 'Espaguete é o emaranhado de saltos da programação linear.' },
            { id: 'd', text: 'Repetição.',
              porque: 'Repetição é uma das três peças da lógica. Aqui as classes herdam de outra.' },
          ]},
          explanation: 'Na herança, a classe nova recebe tudo da antiga e acrescenta o que é só dela.',
        },
        {
          id: 'AP052.4-L2-Q6', type: 'true_false',
          prompt: 'Para usar o método de um objeto, é preciso saber como ele funciona por dentro.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', porque: 'É falso: pelo encapsulamento, basta chamar o método, como quem aperta o botão do elevador sem conhecer o motor.' },
            { id: 'b', text: 'Falso', correct: true },
          ]},
          explanation: 'Encapsulamento esconde o funcionamento por dentro e deixa à mostra só o que se usa.',
        },
        {
          id: 'AP052.4-L2-Q7', type: 'true_false',
          prompt: 'Uma função que conta presenças pode ser usada no sábado, no acampamento e no campori.',
          data: { options: [
            { id: 'a', text: 'Verdadeiro', correct: true },
            { id: 'b', text: 'Falso', porque: 'É verdadeiro: reaproveitar a mesma parte em vários lugares é um dos ganhos de dividir o programa.' },
          ]},
          explanation: 'Escreve-se uma vez, usa-se em todo lugar que precisar contar presenças.',
        },
        {
          id: 'AP052.4-L2-Q8', type: 'multiple_choice',
          prompt: 'O que um objeto junta?',
          data: { options: [
            { id: 'a', text: 'Os dados de uma coisa e as ações que mexem neles.', correct: true },
            { id: 'b', text: 'Todos os módulos do programa num arquivo só, para facilitar o envio por e-mail.',
              porque: 'Isso não é um objeto. O objeto junta atributos e métodos de uma coisa.' },
            { id: 'c', text: 'O código fonte e o código de máquina.',
              porque: 'Isso são formas do programa. O objeto é uma peça dentro dele.' },
            { id: 'd', text: 'As três peças da lógica.',
              porque: 'Sequência, decisão e repetição são peças da estruturada. O objeto junta dados e ações.' },
          ]},
          explanation: 'Atributos e métodos juntos: é isso que faz um objeto.',
        },
      ],
    },
  ],
};
