import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-MB002 Flutter.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Aqui o diagnóstico tem cara de tela: o botão que não muda o
 * número, a lista que não aparece, o cronômetro que acelera — e a pergunta
 * que vale é "o que está faltando, e por quê?".
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_FLUTTER: Record<string, Question[]> = {
  /* ── Módulo 1 — O primeiro aplicativo ── */
  'm1-teoria': [
    {
      id: 'FL-M1-Q1', type: 'multiple_choice',
      prompt: 'Qual é a relação entre o Dart e o Flutter?',
      data: { options: [
        { id: 'a', text: 'O Flutter é um framework escrito em Dart.', correct: true },
        { id: 'b', text: 'O Dart é um framework escrito em Flutter.', porque: 'É o contrário: o Dart é a linguagem, e o Flutter é o conjunto de peças escrito nela.' },
        { id: 'c', text: 'São dois nomes para a mesma linguagem.', porque: 'O Dart roda sem o Flutter, num programa de terminal como os da CC-MB001. O Flutter é o que se põe em cima dele para fazer telas.' },
        { id: 'd', text: 'O Flutter traduz Dart para JavaScript.', porque: 'O Flutter compila o Dart para o código de máquina de cada aparelho. Traduzir para JavaScript não é o papel dele.' },
      ]},
      explanation: 'A linguagem dá o jeito de escrever; o framework dá as peças prontas e o motor que as desenha.',
    },
    {
      id: 'FL-M1-Q2', type: 'scenario',
      prompt: 'No código de um aplicativo aparecem void main, class, MaterialApp e AppBar. Quais vêm do Flutter, e não do Dart?',
      data: { scenarios: [
        { id: 'a', text: 'MaterialApp e AppBar.', correct: true },
        { id: 'b', text: 'void main e class.', porque: 'A função main e as classes são da linguagem: existiam nos programas de terminal da CC-MB001, sem Flutter nenhum.' },
        { id: 'c', text: 'Todos os quatro.', porque: 'main e class são do Dart. Só as peças de tela, como MaterialApp e AppBar, vêm do Flutter.' },
        { id: 'd', text: 'Só o AppBar.', porque: 'O MaterialApp também é uma classe do Flutter: é ele que arruma o aplicativo no estilo do Android.' },
      ]},
      explanation: 'MaterialApp e AppBar são classes escritas em Dart pela equipe do Flutter; você as usa como usaria qualquer classe.',
    },
    {
      id: 'FL-M1-Q3', type: 'multiple_choice',
      prompt: 'O que quer dizer compilação multiplataforma?',
      data: { options: [
        { id: 'a', text: 'Compilar o mesmo código para cada plataforma.', correct: true },
        { id: 'b', text: 'Escrever um aplicativo diferente para cada plataforma.', porque: 'Era o que se fazia antes, em Kotlin e em Swift. Multiplataforma é justamente não precisar escrever duas vezes.' },
        { id: 'c', text: 'Rodar o aplicativo só no navegador.', porque: 'O Flutter também gera para a web, mas multiplataforma é sobre gerar para várias, incluindo Android e iPhone.' },
        { id: 'd', text: 'Compilar sem precisar de computador.', porque: 'A compilação acontece no computador. Para o iPhone, inclusive, precisa de um Mac com o Xcode.' },
      ]},
      explanation: 'Um código só, um instalável para cada plataforma.',
    },
    {
      id: 'FL-M1-Q4', type: 'scenario',
      prompt: 'O mesmo aplicativo em Flutter aparece com a tela igual no Android e no iPhone. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O Flutter desenha os widgets ele mesmo.', correct: true },
        { id: 'b', text: 'O iPhone imita o Android.', porque: 'Os sistemas continuam diferentes. Quem garante a tela igual é o Flutter, que desenha tudo sem pedir os botões de cada sistema.' },
        { id: 'c', text: 'Os dois aparelhos usam o mesmo sistema.', porque: 'O Android e o iOS são sistemas diferentes, e é por isso que antes se escreviam dois aplicativos.' },
        { id: 'd', text: 'O aplicativo roda num servidor da internet.', porque: 'O aplicativo roda no próprio aparelho, compilado para ele. Nada é desenhado num servidor.' },
      ]},
      explanation: 'O motor do Flutter pinta cada ponto da tela, e o desenho sai igual em qualquer plataforma.',
    },
    {
      id: 'FL-M1-Q5', type: 'true_false',
      prompt: 'Para gerar o aplicativo de iPhone, é preciso um Mac com o Xcode.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'A Apple só deixa compilar para iOS no sistema dela. O de Android sai de qualquer computador; o de iPhone, só de um Mac.' },
      ]},
      explanation: 'O código é o mesmo, mas a ferramenta que gera o instalável de iOS só existe no Mac.',
    },
    {
      id: 'FL-M1-Q6', type: 'true_false',
      prompt: 'Um programa em Flutter que nunca chama runApp mostra a tela do MaterialApp mesmo assim.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Sem o runApp, ninguém entrega ao Flutter um widget para desenhar: o main roda, termina, e a tela fica vazia.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O runApp é a ponte entre o seu main e o Flutter: ele entrega o widget de cima.',
    },
    {
      id: 'FL-M1-Q7', type: 'matching',
      prompt: 'Ligue cada peça da primeira tela ao que ela faz.',
      data: { pairs: [
        { left: 'runApp', right: 'Entrega o widget de cima ao Flutter' },
        { left: 'MaterialApp', right: 'Arruma o aplicativo no estilo do Android' },
        { left: 'Scaffold', right: 'Esqueleto da tela, com barra e meio' },
        { left: 'AppBar', right: 'A barra do alto' },
      ]},
      explanation: 'Quase todo aplicativo começa com essas quatro peças, nessa ordem de fora para dentro.',
    },
  ],

  /* ── Módulo 2 — Widgets e a árvore ── */
  'm2-teoria': [
    {
      id: 'FL-M2-Q1', type: 'multiple_choice',
      prompt: 'O que é um widget?',
      data: { options: [
        { id: 'a', text: 'A descrição de um pedaço da tela.', correct: true },
        { id: 'b', text: 'Um arquivo de imagem do aplicativo.', porque: 'Uma imagem pode aparecer dentro de um widget, mas widget é a descrição de qualquer pedaço da tela: texto, botão, espaço.' },
        { id: 'c', text: 'Só os botões que se podem tocar.', porque: 'O texto, o ícone e até o espaço em volta (Padding) também são widgets, e nenhum deles se toca.' },
        { id: 'd', text: 'O nome do aplicativo na loja.', porque: 'O nome na loja fica no pubspec e na publicação. Widget é peça de tela.' },
      ]},
      explanation: 'No Flutter, tudo o que forma a tela é widget — o que se vê e o que só arruma.',
    },
    {
      id: 'FL-M2-Q2', type: 'scenario',
      prompt: 'Um Center não aparece na tela: não tem cor, nem texto, nem borda. Ele é um widget?',
      data: { scenarios: [
        { id: 'a', text: 'É, porque descreve onde pôr o filho.', correct: true },
        { id: 'b', text: 'Não, porque widget é o que se vê.', porque: 'O Center descreve uma posição — no meio —, e descrever a tela é o que um widget faz, visível ou não.' },
        { id: 'c', text: 'Só quando tem um texto dentro.', porque: 'O Center é widget com ou sem filho; o filho só diz o que vai ficar no meio.' },
        { id: 'd', text: 'Não, porque é uma função do Dart.', porque: 'Center é uma classe do Flutter, e Center(...) chama o construtor dela, como qualquer widget.' },
      ]},
      explanation: 'Center, Padding e SizedBox são widgets de arrumação: não pintam nada, mas mudam onde os outros ficam.',
    },
    {
      id: 'FL-M2-Q3', type: 'multiple_choice',
      prompt: 'O que é a árvore de widgets?',
      data: { options: [
        { id: 'a', text: 'Os widgets encaixados uns dentro dos outros.', correct: true },
        { id: 'b', text: 'A lista dos widgets em ordem alfabética.', porque: 'A árvore não é uma lista: cada widget guarda outros dentro dele, e é esse encaixe que forma galhos.' },
        { id: 'c', text: 'A pasta onde ficam os arquivos do projeto.', porque: 'As pastas são do projeto. A árvore de widgets é a da tela, montada pelos child e children.' },
        { id: 'd', text: 'O histórico das versões do aplicativo.', porque: 'Histórico é assunto do Git. A árvore de widgets é como a tela está montada agora.' },
      ]},
      explanation: 'O de cima é a raiz; cada child e children é um galho para dentro.',
    },
    {
      id: 'FL-M2-Q4', type: 'scenario',
      prompt: 'Uma Column precisa mostrar três textos. Em qual parâmetro eles vão?',
      data: { scenarios: [
        { id: 'a', text: 'children, numa lista.', correct: true },
        { id: 'b', text: 'child, um depois do outro.', porque: 'O child guarda um widget só. Para vários, a Column tem o children, que recebe uma lista.' },
        { id: 'c', text: 'text, separados por vírgula.', porque: 'A Column não tem parâmetro text. Os textos são widgets Text, dentro da lista children.' },
        { id: 'd', text: 'body, no Scaffold de cada um.', porque: 'O body é do Scaffold, e uma tela tem um Scaffold só. Os três textos vão no children da Column.' },
      ]},
      explanation: 'child para um, children para vários — é assim em todo widget que guarda outros.',
    },
    {
      id: 'FL-M2-Q5', type: 'true_false',
      prompt: 'A árvore que o inspetor mostra é maior do que o código que você escreveu.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Os widgets prontos também são feitos de outros widgets, e o inspetor mostra todos eles, inclusive os que você não escreveu.' },
      ]},
      explanation: 'É por isso que o inspetor ajuda: ele mostra onde, na árvore inteira, está o seu widget.',
    },
    {
      id: 'FL-M2-Q6', type: 'true_false',
      prompt: 'Text(\'Davi\', colour: Colors.red) compila, e o Flutter ignora o parâmetro que não conhece.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O compilador recusa parâmetro nomeado que não existe. O Text não tem colour; a cor vai em style: TextStyle(color: ...).' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Widget é classe Dart, e o compilador confere os parâmetros dela como confere os de qualquer construtor.',
    },
    {
      id: 'FL-M2-Q7', type: 'ordering',
      prompt: 'Ordene, de fora para dentro, a árvore de uma tela com um texto centralizado.',
      data: { items: [
        { id: 'a', text: 'MaterialApp', order: 1 },
        { id: 'b', text: 'Scaffold', order: 2 },
        { id: 'c', text: 'Center', order: 3 },
        { id: 'd', text: 'Text', order: 4 },
      ]},
      explanation: 'O aplicativo guarda a tela, a tela guarda o Center no body, e o Center guarda o texto.',
    },
  ],

  /* ── Módulo 3 — Vertical e horizontal ── */
  'm3-teoria': [
    {
      id: 'FL-M3-Q1', type: 'multiple_choice',
      prompt: 'Qual widget põe os filhos lado a lado?',
      data: { options: [
        { id: 'a', text: 'Row', correct: true },
        { id: 'b', text: 'Column', porque: 'A Column empilha os filhos de cima para baixo. Lado a lado é a Row.' },
        { id: 'c', text: 'Center', porque: 'O Center guarda um filho só e o põe no meio. Para vários lado a lado, a Row.' },
        { id: 'd', text: 'Padding', porque: 'O Padding deixa espaço em volta de um filho. Quem arruma na horizontal é a Row.' },
      ]},
      explanation: 'Row na horizontal, Column na vertical — e quase toda tela é uma combinação das duas.',
    },
    {
      id: 'FL-M3-Q2', type: 'scenario',
      prompt: 'Numa Row com um ícone, um nome e os pontos, os pontos ficam colados no nome em vez de ir para a ponta direita. O que resolve?',
      data: { scenarios: [
        { id: 'a', text: 'Pôr o nome dentro de um Expanded.', correct: true },
        { id: 'b', text: 'Trocar a Row por uma Column.', porque: 'A Column empilharia os três um embaixo do outro. O que se quer é a mesma linha, com o nome ocupando o que sobra.' },
        { id: 'c', text: 'Escrever espaços antes dos pontos.', porque: 'Espaços no texto mudam de tamanho com a tela e com a letra. O Expanded ocupa o que sobrar, qualquer que seja a largura.' },
        { id: 'd', text: 'Pôr os pontos num Center.', porque: 'O Center ocuparia o meio do que sobrou, e não a ponta. Quem empurra para a ponta é o Expanded no nome.' },
      ]},
      explanation: 'O Expanded dá ao filho o espaço que sobra, e empurra o que vem depois para a borda.',
    },
    {
      id: 'FL-M3-Q3', type: 'multiple_choice',
      prompt: 'Numa Column, qual é o eixo principal?',
      data: { options: [
        { id: 'a', text: 'O vertical.', correct: true },
        { id: 'b', text: 'O horizontal.', porque: 'O horizontal é o eixo principal da Row. Na Column, que arruma de cima para baixo, o principal é o vertical.' },
        { id: 'c', text: 'Os dois, ao mesmo tempo.', porque: 'Cada uma tem um eixo principal e um cruzado. Na Column, o principal é o vertical e o cruzado é o horizontal.' },
        { id: 'd', text: 'O da diagonal.', porque: 'Não há eixo diagonal. O principal é a direção em que ela arruma, que na Column é a vertical.' },
      ]},
      explanation: 'O eixo principal é a direção em que o widget arruma; o cruzado é o outro.',
    },
    {
      id: 'FL-M3-Q4', type: 'scenario',
      prompt: 'Uma tela mostra três unidades escritas à mão, e a secretaria cadastrou a quarta. O que acontece na tela?',
      data: { scenarios: [
        { id: 'a', text: 'Continua mostrando três.', correct: true },
        { id: 'b', text: 'Mostra quatro, sozinha.', porque: 'Linhas escritas à mão não leem a lista. Só um for dentro do children montaria a quarta.' },
        { id: 'c', text: 'O aplicativo para com erro.', porque: 'Nada quebra: a tela simplesmente ignora o que está fora do que foi escrito, que é o pior jeito de errar.' },
        { id: 'd', text: 'Mostra a quarta no lugar da terceira.', porque: 'As linhas escritas continuam com os textos escritos. A quarta só aparece se a tela for montada a partir da lista.' },
      ]},
      explanation: 'Montar com for dentro do children faz a tela acompanhar os dados.',
    },
    {
      id: 'FL-M3-Q5', type: 'true_false',
      prompt: 'O SizedBox(width: 12) entre dois widgets de uma Row deixa um espaço fixo entre eles.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Um SizedBox sem filho é exatamente isso: um espaço do tamanho pedido. Numa Row, a largura dele vira distância entre os vizinhos.' },
      ]},
      explanation: 'É o jeito mais simples de afastar duas coisas numa linha ou numa coluna.',
    },
    {
      id: 'FL-M3-Q6', type: 'true_false',
      prompt: 'O Padding com EdgeInsets.all(16) deixa espaço só embaixo do filho.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O all põe o mesmo espaço nos quatro lados. Só embaixo seria EdgeInsets.only(bottom: 16).' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'all nos quatro lados, symmetric nos pares, only em quem se escolher.',
    },
    {
      id: 'FL-M3-Q7', type: 'matching',
      prompt: 'Ligue cada widget ao espaço que ele cuida.',
      data: { pairs: [
        { left: 'Padding', right: 'Espaço em volta do filho' },
        { left: 'SizedBox', right: 'Espaço de tamanho fixo' },
        { left: 'Expanded', right: 'O espaço que sobra' },
      ]},
      explanation: 'Os três resolvem quase todo problema de distância numa tela.',
    },
  ],

  /* ── Módulo 4 — Com estado e sem estado ── */
  'm4-teoria': [
    {
      id: 'FL-M4-Q1', type: 'multiple_choice',
      prompt: 'O que diferencia um widget com estado de um sem estado?',
      data: { options: [
        { id: 'a', text: 'Ele guarda o que muda com a tela aberta.', correct: true },
        { id: 'b', text: 'Ele pode ter mais filhos.', porque: 'Os dois podem ter quantos filhos quiserem. A diferença é ter um State que guarda o que muda.' },
        { id: 'c', text: 'Ele é desenhado mais depressa.', porque: 'Velocidade não é a diferença. O com estado tem um objeto State ao lado, que guarda o que muda.' },
        { id: 'd', text: 'Ele não tem método build.', porque: 'Os dois desenham pelo build. No com estado, o build fica no State.' },
      ]},
      explanation: 'O placar, a caixa marcada e o texto digitado são estado: mudam enquanto a tela está aberta.',
    },
    {
      id: 'FL-M4-Q2', type: 'scenario',
      prompt: 'O botão de um placar faz pontos++ e um print. O console mostra 1, 2, 3, e a tela continua no 0. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Fazer a conta dentro do setState.', correct: true },
        { id: 'b', text: 'Trocar o print por um Text.', porque: 'O print só mostra que a conta sobe. A tela não muda porque ninguém avisou o Flutter para redesenhar.' },
        { id: 'c', text: 'Escrever pontos = pontos + 1.', porque: 'É a mesma conta escrita de outro jeito. Sem setState, a tela continua sem saber que mudou.' },
        { id: 'd', text: 'Executar o aplicativo de novo.', porque: 'Executar de novo zera o placar. O que falta é o setState, que redesenha a cada toque.' },
      ]},
      explanation: 'A variável muda; o setState é o aviso de que a tela precisa ser desenhada de novo.',
    },
    {
      id: 'FL-M4-Q3', type: 'multiple_choice',
      prompt: 'Num StatefulWidget, onde fica o método build?',
      data: { options: [
        { id: 'a', text: 'No State.', correct: true },
        { id: 'b', text: 'No próprio StatefulWidget.', porque: 'O StatefulWidget só tem o construtor e o createState. O build mora no State, junto das variáveis que mudam.' },
        { id: 'c', text: 'No main.', porque: 'O main só chama o runApp. Cada widget com estado desenha pelo build do seu State.' },
        { id: 'd', text: 'Num arquivo separado.', porque: 'O arquivo não importa. O que importa é que o build fica na classe State, que estende State<...>.' },
      ]},
      explanation: 'O widget é a casca imutável; o State guarda o que muda e desenha a partir disso.',
    },
    {
      id: 'FL-M4-Q4', type: 'scenario',
      prompt: 'O placar fica no widget de cima, e o botão de somar é um widget sem estado embaixo. Como o botão faz o placar subir?',
      data: { scenarios: [
        { id: 'a', text: 'Chamando uma função que recebeu.', correct: true },
        { id: 'b', text: 'Mudando o placar direto.', porque: 'O placar é do State de cima, e o botão não o enxerga. Ele chama a função que o de cima passou pelo construtor.' },
        { id: 'c', text: 'Virando um widget com estado também.', porque: 'Aí haveria dois placares, um em cada State. O estado mora num lugar só, e o botão avisa por uma função.' },
        { id: 'd', text: 'Lendo o placar no main.', porque: 'O main roda uma vez, no começo. Quem muda o placar é o State de cima, quando a função dele é chamada.' },
      ]},
      explanation: 'O valor desce pelo construtor; o aviso sobe pela função.',
    },
    {
      id: 'FL-M4-Q5', type: 'true_false',
      prompt: 'Um título que só mostra o nome que recebeu pode ser um widget sem estado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Quem só mostra o que recebeu pelo construtor não guarda nada que mude: é o caso de livro do StatelessWidget.' },
      ]},
      explanation: 'Sem estado é o tipo mais simples, e deve ser o primeiro a se tentar.',
    },
    {
      id: 'FL-M4-Q6', type: 'true_false',
      prompt: 'Chamar setState sem mudar variável nenhuma muda o número mostrado na tela.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O setState redesenha, mas redesenha com os mesmos valores. Sem mudar a variável, o número continua o mesmo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O setState não inventa mudança: ele desenha de novo o que as variáveis dizem agora.',
    },
    {
      id: 'FL-M4-Q7', type: 'ordering',
      prompt: 'Ordene o que acontece quando se toca no botão de um placar feito do jeito certo.',
      data: { items: [
        { id: 'a', text: 'O onPressed do botão é chamado', order: 1 },
        { id: 'b', text: 'O setState muda pontos de 2 para 3', order: 2 },
        { id: 'c', text: 'O Flutter chama o build de novo', order: 3 },
        { id: 'd', text: 'A tela mostra 3', order: 4 },
      ]},
      explanation: 'O toque chama a função, o setState muda e avisa, e o build desenha o valor novo.',
    },
  ],

  /* ── Módulo 5 — O ciclo de vida ── */
  'm5-teoria': [
    {
      id: 'FL-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é o ciclo de vida de uma tela?',
      data: { options: [
        { id: 'a', text: 'A ordem em que o Flutter chama os métodos do State.', correct: true },
        { id: 'b', text: 'O tempo que o aplicativo leva para abrir.', porque: 'O tempo de abrir é desempenho. O ciclo de vida é a ordem: initState, build, dispose.' },
        { id: 'c', text: 'As versões do aplicativo publicadas na loja.', porque: 'Versões são do instalável. O ciclo de vida é o caminho do State desde que aparece até sair.' },
        { id: 'd', text: 'A animação de abrir uma tela nova.', porque: 'A animação é só o efeito visual. O ciclo de vida é a sequência de métodos que o Flutter chama.' },
      ]},
      explanation: 'Conhecer a ordem diz onde cada coisa vai: começar no initState, desligar no dispose.',
    },
    {
      id: 'FL-M5-Q2', type: 'scenario',
      prompt: 'Um cronômetro conta 1, 3, 7, 15 em vez de 1, 2, 3, 4. Onde está, provavelmente, o Timer.periodic?',
      data: { scenarios: [
        { id: 'a', text: 'Dentro do build.', correct: true },
        { id: 'b', text: 'Dentro do initState.', porque: 'No initState ele seria criado uma vez só, e contaria um por segundo. Dentro do build, cada desenho cria mais um.' },
        { id: 'c', text: 'Dentro do dispose.', porque: 'No dispose o temporizador seria criado ao sair da tela, e não contaria nada na tela aberta.' },
        { id: 'd', text: 'No main, antes do runApp.', porque: 'No main ele seria criado uma vez. A contagem que dobra mostra um temporizador novo a cada build.' },
      ]},
      explanation: 'Cada temporizador chama setState, que chama build, que cria mais um — e a contagem dispara.',
    },
    {
      id: 'FL-M5-Q3', type: 'multiple_choice',
      prompt: 'Quantas vezes o initState roda na vida de um State?',
      data: { options: [
        { id: 'a', text: 'Uma vez.', correct: true },
        { id: 'b', text: 'A cada setState.', porque: 'A cada setState roda o build. O initState roda uma vez só, antes do primeiro desenho.' },
        { id: 'c', text: 'Toda vez que o aparelho gira.', porque: 'Girar faz o build rodar de novo. O initState continua tendo rodado uma vez só.' },
        { id: 'd', text: 'Nenhuma, se não houver botão.', porque: 'O initState não depende de botão: o Flutter o chama sozinho quando o State nasce.' },
      ]},
      explanation: 'É por rodar uma vez que ele é o lugar de começar o que vale para a tela inteira.',
    },
    {
      id: 'FL-M5-Q4', type: 'scenario',
      prompt: 'Depois de sair de uma tela, o console mostra setState() called after dispose(). O que faltou?',
      data: { scenarios: [
        { id: 'a', text: 'Cancelar o temporizador no dispose.', correct: true },
        { id: 'b', text: 'Chamar setState no dispose.', porque: 'Chamar setState no dispose é o próprio erro. O que falta é desligar quem continua chamando setState.' },
        { id: 'c', text: 'Criar o temporizador no build.', porque: 'No build ele seria criado mais vezes, e o erro pioraria. Ele é criado no initState e cancelado no dispose.' },
        { id: 'd', text: 'Tirar o super.dispose().', porque: 'O super.dispose() é obrigatório. O erro vem do temporizador que ninguém cancelou.' },
      ]},
      explanation: 'O que o initState liga, o dispose desliga — senão sobra alguém chamando um State que já saiu.',
    },
    {
      id: 'FL-M5-Q5', type: 'true_false',
      prompt: 'O build pode rodar várias vezes enquanto a tela está aberta.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O build roda na primeira vez, a cada setState, ao girar o aparelho e quando o widget de cima se desenha de novo.' },
      ]},
      explanation: 'Por isso o build só descreve a tela e nunca começa nada.',
    },
    {
      id: 'FL-M5-Q6', type: 'true_false',
      prompt: 'O dispose roda logo depois do initState, antes do primeiro build.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O dispose é o último: roda quando o widget sai da árvore. Depois do initState vem o build.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'initState no começo, build no meio, dispose no fim.',
    },
    {
      id: 'FL-M5-Q7', type: 'ordering',
      prompt: 'Ordene o ciclo de vida de um State, do começo ao fim.',
      data: { items: [
        { id: 'a', text: 'createState', order: 1 },
        { id: 'b', text: 'initState', order: 2 },
        { id: 'c', text: 'build', order: 3 },
        { id: 'd', text: 'dispose', order: 4 },
      ]},
      explanation: 'O State nasce, se prepara uma vez, desenha quantas vezes for preciso e sai.',
    },
  ],

  /* ── Módulo 6 — Navegar entre telas ── */
  'm6-teoria': [
    {
      id: 'FL-M6-Q1', type: 'multiple_choice',
      prompt: 'Como o Navigator guarda as telas abertas?',
      data: { options: [
        { id: 'a', text: 'Numa pilha.', correct: true },
        { id: 'b', text: 'Numa lista em ordem alfabética.', porque: 'A ordem não é pelo nome, e sim pela abertura: a última aberta fica em cima, como num monte de pratos.' },
        { id: 'c', text: 'Uma de cada vez, apagando a anterior.', porque: 'A de baixo continua lá, com o estado dela. Ao voltar, ela reaparece como estava.' },
        { id: 'd', text: 'Num arquivo no disco.', porque: 'A pilha de telas vive na memória do aplicativo. O disco é para o que precisa sobreviver a fechar.' },
      ]},
      explanation: 'push põe em cima; pop tira a de cima; a que se vê é sempre a do topo.',
    },
    {
      id: 'FL-M6-Q2', type: 'scenario',
      prompt: 'A tela Detalhe precisa saber qual especialidade foi tocada na lista. Como ela recebe?',
      data: { scenarios: [
        { id: 'a', text: 'Pelo construtor do Detalhe.', correct: true },
        { id: 'b', text: 'Por uma variável global.', porque: 'Uma variável global compartilhada se perde com duas telas abertas ao mesmo tempo. O caminho é o construtor: Detalhe(especialidade: e).' },
        { id: 'c', text: 'Pelo Navigator.pop.', porque: 'O pop leva dados no sentido contrário, da tela de cima para a de baixo. Para a frente, é o construtor.' },
        { id: 'd', text: 'Lendo o texto do ListTile tocado.', porque: 'Uma tela não lê o texto da outra. O dado vai junto, no construtor da tela nova.' },
      ]},
      explanation: 'A tela nova é um widget, e widget recebe o que precisa pelo construtor.',
    },
    {
      id: 'FL-M6-Q3', type: 'multiple_choice',
      prompt: 'O que o Navigator.push devolve?',
      data: { options: [
        { id: 'a', text: 'Um Future com o resultado da tela.', correct: true },
        { id: 'b', text: 'O widget da tela nova.', porque: 'O widget vai dentro da rota, pelo builder. O push devolve um Future que termina quando a tela sai.' },
        { id: 'c', text: 'Nada, porque é void.', porque: 'O push devolve um Future: é por ele que a tela de baixo espera o que a de cima entregar no pop.' },
        { id: 'd', text: 'O número de telas abertas.', porque: 'Ele devolve a promessa do resultado. Quantas telas há não é o que ele entrega.' },
      ]},
      explanation: 'Com await, a tela de baixo espera a de cima sair e recebe o que ela entregou no pop.',
    },
    {
      id: 'FL-M6-Q4', type: 'scenario',
      prompt: 'A lista espera com final feito = await Navigator.push(...). A pessoa volta pela seta da barra, sem tocar em Concluir. O que chega em feito?',
      data: { scenarios: [
        { id: 'a', text: 'null', correct: true },
        { id: 'b', text: 'true', porque: 'O true só chega se a tela de cima entregar true no pop. Voltar pela seta não entrega nada.' },
        { id: 'c', text: 'false', porque: 'Ninguém entregou false. Sem resultado no pop, o que chega é null.' },
        { id: 'd', text: 'Um erro, e o aplicativo para.', porque: 'Voltar pela seta é normal, e não é erro. O Future termina com null.' },
      ]},
      explanation: 'Por isso o teste é if (feito == true): o null de quem voltou pela seta não marca nada.',
    },
    {
      id: 'FL-M6-Q5', type: 'true_false',
      prompt: 'Ao voltar com pop, a tela de baixo aparece com o estado que tinha antes.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'A tela de baixo nunca saiu da pilha: o State dela continuou vivo, e reaparece como estava.' },
      ]},
      explanation: 'Abrir uma tela por cima não fecha a de baixo — só a cobre.',
    },
    {
      id: 'FL-M6-Q6', type: 'true_false',
      prompt: 'O botão voltar do Android faz uma coisa diferente do Navigator.pop.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O botão voltar do sistema e a seta da barra fazem o mesmo pop: tiram a tela de cima.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Os três caminhos de voltar — seta, botão do sistema e pop no código — tiram a tela de cima.',
    },
    {
      id: 'FL-M6-Q7', type: 'matching',
      prompt: 'Ligue cada peça da navegação ao que ela faz.',
      data: { pairs: [
        { left: 'Navigator.push', right: 'Põe uma tela em cima da pilha' },
        { left: 'Navigator.pop', right: 'Tira a tela de cima' },
        { left: 'MaterialPageRoute', right: 'A rota que monta a tela nova' },
        { left: 'await', right: 'Espera o resultado da tela de cima' },
      ]},
      explanation: 'Com essas quatro peças se vai e se volta entre telas levando e trazendo dados.',
    },
  ],

  /* ── Módulo 7 — Listas, retrato e paisagem ── */
  'm7-teoria': [
    {
      id: 'FL-M7-Q1', type: 'multiple_choice',
      prompt: 'Qual é a vantagem da ListView.builder sobre a ListView com children?',
      data: { options: [
        { id: 'a', text: 'Monta cada item só quando ele vai aparecer.', correct: true },
        { id: 'b', text: 'Deixa a lista rolar.', porque: 'As duas rolam. A builder monta os itens sob demanda, e é isso que pesa numa lista grande.' },
        { id: 'c', text: 'Ordena os itens sozinha.', porque: 'Nenhuma das duas ordena. A ordem é a da lista que se passa.' },
        { id: 'd', text: 'Dispensa o itemCount.', porque: 'É a builder que recebe o itemCount, para saber quantos itens a lista tem.' },
      ]},
      explanation: 'Com mil membros, a builder monta os que cabem na tela, e não os mil.',
    },
    {
      id: 'FL-M7-Q2', type: 'scenario',
      prompt: 'Uma ListView posta direto dentro de uma Column não aparece, e o console diz Vertical viewport was given unbounded height. O que resolve?',
      data: { scenarios: [
        { id: 'a', text: 'Envolver a lista num Expanded.', correct: true },
        { id: 'b', text: 'Trocar a ListView por uma Row.', porque: 'A Row não rola e poria os itens lado a lado. O que falta é dizer à lista até onde ela vai.' },
        { id: 'c', text: 'Tirar a Column e pôr um Center.', porque: 'O Center não resolve a altura da lista e deixaria o resto da coluna de fora. O Expanded dá a ela o espaço que sobra.' },
        { id: 'd', text: 'Diminuir o tamanho da letra.', porque: 'O problema não é caber: a lista quer altura sem fim, e a coluna não a limita. O Expanded limita.' },
      ]},
      explanation: 'A coluna deixa cada filho ter a altura que quiser; a lista quer altura infinita. O Expanded põe um limite.',
    },
    {
      id: 'FL-M7-Q3', type: 'multiple_choice',
      prompt: 'Como o código descobre se o aparelho está deitado?',
      data: { options: [
        { id: 'a', text: 'Pela orientation do MediaQuery.', correct: true },
        { id: 'b', text: 'Pelo tamanho da letra do aparelho.', porque: 'O tamanho da letra não diz nada sobre a posição. Quem diz é MediaQuery.of(context).orientation.' },
        { id: 'c', text: 'Perguntando ao usuário num botão.', porque: 'Não é preciso perguntar: o Flutter sabe, e conta pelo MediaQuery.' },
        { id: 'd', text: 'Pelo nome do aparelho.', porque: 'O nome não muda quando o aparelho gira. A orientação vem do MediaQuery.' },
      ]},
      explanation: 'Orientation.portrait é em pé; Orientation.landscape é deitado.',
    },
    {
      id: 'FL-M7-Q4', type: 'scenario',
      prompt: 'Uma tela com uma lista longa funciona em pé. Deitado, sobra muito espaço dos lados. O que aproveitaria melhor a tela?',
      data: { scenarios: [
        { id: 'a', text: 'Uma grade de duas colunas, deitado.', correct: true },
        { id: 'b', text: 'Travar o aplicativo em pé.', porque: 'Travar resolve o espaço sobrando escondendo o problema, e o requisito pede adaptar a tela às duas posições.' },
        { id: 'c', text: 'Aumentar a letra quando deitar.', porque: 'Letra maior ocupa a largura, mas mostra menos itens na altura baixa. Uma grade mostra mais de uma vez.' },
        { id: 'd', text: 'Mostrar a mesma lista, igual.', porque: 'É o que já acontece, com metade da tela vazia. Adaptar é mudar o arranjo com a posição.' },
      ]},
      explanation: 'Em pé, uma coluna; deitado, duas — o build escolhe pela orientação.',
    },
    {
      id: 'FL-M7-Q5', type: 'true_false',
      prompt: 'Girar o aparelho faz o build rodar de novo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Girar muda o tamanho da tela, e quem perguntou o tamanho ou a orientação é desenhado de novo.' },
      ]},
      explanation: 'É por isso que o build consegue escolher outro arranjo para a nova posição.',
    },
    {
      id: 'FL-M7-Q6', type: 'true_false',
      prompt: 'O ListTile só aceita texto no title, e nunca um ícone ao lado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O ListTile tem o leading, à esquerda, e o trailing, à direita, justamente para ícones e outros widgets.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'leading, title, subtitle e trailing: a linha de lista pronta.',
    },
    {
      id: 'FL-M7-Q7', type: 'matching',
      prompt: 'Ligue cada parte do ListTile ao lugar dela na linha.',
      data: { pairs: [
        { left: 'leading', right: 'À esquerda' },
        { left: 'title', right: 'O texto principal' },
        { left: 'subtitle', right: 'O texto menor, embaixo' },
        { left: 'trailing', right: 'À direita' },
      ]},
      explanation: 'É a linha que quase toda lista de aplicativo usa.',
    },
  ],

  /* ── Módulo 8 — Consumir uma API ── */
  'm8-teoria': [
    {
      id: 'FL-M8-Q1', type: 'multiple_choice',
      prompt: 'Para que serve o pubspec.yaml?',
      data: { options: [
        { id: 'a', text: 'Declarar o projeto e os pacotes dele.', correct: true },
        { id: 'b', text: 'Guardar as telas do aplicativo.', porque: 'As telas ficam nos arquivos .dart da pasta lib. O pubspec diz o nome do projeto e os pacotes que ele usa.' },
        { id: 'c', text: 'Guardar os dados que o usuário digitou.', porque: 'O que o usuário digita fica no aparelho, gravado pelo aplicativo. O pubspec é do projeto, e não dos dados.' },
        { id: 'd', text: 'Listar os erros de compilação.', porque: 'Os erros saem no console. O pubspec é a ficha do projeto.' },
      ]},
      explanation: 'O import diz o que o código quer; o pubspec diz o que o projeto tem.',
    },
    {
      id: 'FL-M8-Q2', type: 'scenario',
      prompt: 'O código importa package:http/http.dart, e o flutter run responde Couldn\'t resolve the package \'http\'. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Declarar o http no pubspec.yaml.', correct: true },
        { id: 'b', text: 'Ligar a internet do computador.', porque: 'O erro é de compilação, antes de qualquer pedido. O pacote não foi declarado no pubspec.' },
        { id: 'c', text: 'Escrever o import em maiúsculas.', porque: 'Os nomes de pacote são em minúsculas. O que falta é a linha do http embaixo de dependencies.' },
        { id: 'd', text: 'Apagar o import e chamar get sozinho.', porque: 'Sem o import, o get nem existiria. O import fica; o que falta é o pacote no pubspec.' },
      ]},
      explanation: 'Todo pacote do pub.dev que o código importa precisa estar em dependencies.',
    },
    {
      id: 'FL-M8-Q3', type: 'multiple_choice',
      prompt: 'O que é um Future?',
      data: { options: [
        { id: 'a', text: 'Um valor que ainda vai chegar.', correct: true },
        { id: 'b', text: 'Uma tela que vai abrir depois.', porque: 'Telas abrem pelo Navigator. O Future é a promessa de um valor, como a resposta da internet.' },
        { id: 'c', text: 'Uma variável que nunca muda.', porque: 'Isso é final ou const. O Future é algo que termina depois, com um valor ou com um erro.' },
        { id: 'd', text: 'Um erro que acontece no futuro.', porque: 'Um Future pode terminar com erro, mas ele é a promessa do resultado, qualquer que seja.' },
      ]},
      explanation: 'O await espera o Future terminar e entrega o valor que veio.',
    },
    {
      id: 'FL-M8-Q4', type: 'scenario',
      prompt: 'Sem internet, a tela de feriados fica girando para sempre. O que está faltando no código?',
      data: { scenarios: [
        { id: 'a', text: 'Um try e catch em volta do http.get.', correct: true },
        { id: 'b', text: 'Um CircularProgressIndicator maior.', porque: 'O indicador já está lá. O que falta é parar de girar quando o pedido falha, e é o catch que fica sabendo da falha.' },
        { id: 'c', text: 'Um await a mais no build.', porque: 'O build não pode esperar. Quem espera é a função async, e quem trata a falha é o catch.' },
        { id: 'd', text: 'Declarar o http de novo no pubspec.', porque: 'O pacote está declarado, ou nada compilaria. Sem rede o get lança uma exceção, e sem catch ninguém a trata.' },
      ]},
      explanation: 'Sem rede o get lança exceção; o catch muda carregando para false e mostra uma mensagem.',
    },
    {
      id: 'FL-M8-Q5', type: 'true_false',
      prompt: 'Enquanto o await espera a resposta da internet, a tela continua respondendo ao toque.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O await espera sem travar o aplicativo: o resto continua rodando, e é por isso que o indicador de carregamento gira.' },
      ]},
      explanation: 'Esperar sem travar é o motivo de existirem o Future, o async e o await.',
    },
    {
      id: 'FL-M8-Q6', type: 'true_false',
      prompt: 'O jsonDecode transforma o texto da resposta direto em widgets na tela.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O jsonDecode transforma texto em listas e mapas do Dart. Quem os transforma em widgets é o build, com um ListTile por item.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Resposta vira dados com o jsonDecode; dados viram tela com o build.',
    },
    {
      id: 'FL-M8-Q7', type: 'ordering',
      prompt: 'Ordene o que acontece numa tela que busca os feriados ao abrir.',
      data: { items: [
        { id: 'a', text: 'O initState chama a função carregar', order: 1 },
        { id: 'b', text: 'A tela mostra o indicador de carregamento', order: 2 },
        { id: 'c', text: 'A resposta chega e o jsonDecode lê o corpo', order: 3 },
        { id: 'd', text: 'O setState troca o indicador pela lista', order: 4 },
      ]},
      explanation: 'O pedido sai no initState; a tela desenha o indicador; a resposta chega depois e o setState mostra os dados.',
    },
  ],

  /* ── Módulo 9 — Guardar no aparelho ── */
  'm9-teoria': [
    {
      id: 'FL-M9-Q1', type: 'multiple_choice',
      prompt: 'Por que um nome guardado numa variável some ao fechar o aplicativo?',
      data: { options: [
        { id: 'a', text: 'A memória do aplicativo é apagada.', correct: true },
        { id: 'b', text: 'O aparelho apaga as variáveis à noite.', porque: 'Não há hora marcada. A memória do aplicativo é apagada quando ele fecha, seja quando for.' },
        { id: 'c', text: 'A variável não tinha tipo escrito.', porque: 'Com ou sem tipo, a variável vive na memória, e a memória some com o aplicativo.' },
        { id: 'd', text: 'Faltou um setState.', porque: 'O setState redesenha a tela, mas não grava nada. Para sobreviver a fechar, é preciso gravar no disco.' },
      ]},
      explanation: 'Memória é do aplicativo aberto; disco é do aparelho.',
    },
    {
      id: 'FL-M9-Q2', type: 'scenario',
      prompt: 'Um aplicativo grava o nome com setString(\'nome\', ...) e lê com getString(\'Nome\'). Ao abrir de novo, o campo vem vazio. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'As chaves são diferentes.', correct: true },
        { id: 'b', text: 'O disco apagou o nome.', porque: 'O nome continua gravado em nome, com minúscula. A leitura procurou em Nome, que é outro lugar.' },
        { id: 'c', text: 'Faltou um await no setString.', porque: 'O nome foi gravado. O problema está na leitura, que usou outra chave.' },
        { id: 'd', text: 'O getString só funciona com números.', porque: 'O getString é para texto; para número é o getInt. O problema é a chave com letra diferente.' },
      ]},
      explanation: 'A chave é o endereço no disco, e precisa ser idêntica na gravação e na leitura.',
    },
    {
      id: 'FL-M9-Q3', type: 'multiple_choice',
      prompt: 'Para que serve o shared_preferences?',
      data: { options: [
        { id: 'a', text: 'Guardar coisas pequenas no disco.', correct: true },
        { id: 'b', text: 'Compartilhar o aplicativo com amigos.', porque: 'O nome engana: ele guarda preferências no disco do aparelho, e não compartilha nada.' },
        { id: 'c', text: 'Guardar a chamada inteira do ano.', porque: 'Para muitos registros, o caminho é um banco de dados. Ele serve para pares de chave e valor pequenos.' },
        { id: 'd', text: 'Buscar dados na internet.', porque: 'Buscar na internet é o http. O shared_preferences guarda no próprio aparelho.' },
      ]},
      explanation: 'O nome, uma chave ligada, a última aba aberta: coisas pequenas que precisam sobreviver a fechar.',
    },
    {
      id: 'FL-M9-Q4', type: 'scenario',
      prompt: 'Onde se lê o que está gravado, para a tela já abrir com o nome?',
      data: { scenarios: [
        { id: 'a', text: 'No initState, com setState no fim.', correct: true },
        { id: 'b', text: 'No build, a cada desenho.', porque: 'O build roda muitas vezes e não pode esperar. A leitura acontece uma vez, no initState.' },
        { id: 'c', text: 'No dispose, ao sair.', porque: 'No dispose a tela já está saindo. Ler é no começo, e gravar é quando o valor muda.' },
        { id: 'd', text: 'No main, antes do runApp.', porque: 'Daria para ler ali, mas a tela é que precisa do valor: o lugar dela é o initState do State que o mostra.' },
      ]},
      explanation: 'Lê-se uma vez, no começo; o valor entra na tela pelo setState, porque chega um instante depois.',
    },
    {
      id: 'FL-M9-Q5', type: 'true_false',
      prompt: 'O que o shared_preferences grava continua lá depois de fechar e abrir o aplicativo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É para isso que ele existe: grava no disco do aparelho, que não se apaga quando o aplicativo fecha.' },
      ]},
      explanation: 'Só desinstalar o aplicativo apaga o que ele gravou.',
    },
    {
      id: 'FL-M9-Q6', type: 'true_false',
      prompt: 'O getString devolve um texto vazio quando a chave nunca foi gravada.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Ele devolve null, e não texto vazio. É por isso que se escreve prefs.getString(\'nome\') ?? \'\'.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O nulo seguro da CC-MB001 aparece aqui: a leitura pode não achar nada.',
    },
    {
      id: 'FL-M9-Q7', type: 'matching',
      prompt: 'Ligue cada chamada ao que ela faz.',
      data: { pairs: [
        { left: 'SharedPreferences.getInstance()', right: 'Dá acesso ao disco' },
        { left: 'setString', right: 'Grava um texto' },
        { left: 'getString', right: 'Lê um texto, ou null' },
        { left: 'setBool', right: 'Grava verdadeiro ou falso' },
      ]},
      explanation: 'Acesso, gravar e ler — com o tipo certo de cada valor.',
    },
  ],

  /* ── Módulo 10 — O aplicativo instalado ── */
  'm10-teoria': [
    {
      id: 'FL-M10-Q1', type: 'multiple_choice',
      prompt: 'O que o flutter build apk gera?',
      data: { options: [
        { id: 'a', text: 'Um arquivo que se instala no Android.', correct: true },
        { id: 'b', text: 'Um aplicativo de iPhone.', porque: 'O APK é do Android. O de iPhone se gera com outra ferramenta, num Mac.' },
        { id: 'c', text: 'Uma página da web.', porque: 'A web tem o flutter build web. O APK é o instalável do Android.' },
        { id: 'd', text: 'O código do aplicativo em texto.', porque: 'O código continua nos arquivos .dart. O APK é o aplicativo compilado, pronto para instalar.' },
      ]},
      explanation: 'O APK é o instalável do Android, em modo de lançamento.',
    },
    {
      id: 'FL-M10-Q2', type: 'scenario',
      prompt: 'Alguém gerou o APK, mudou o título da tela e instalou o mesmo APK no emulador. Qual título aparece?',
      data: { scenarios: [
        { id: 'a', text: 'O antigo.', correct: true },
        { id: 'b', text: 'O novo.', porque: 'O APK guarda o código de quando foi gerado. Para o título novo aparecer, é preciso gerar de novo.' },
        { id: 'c', text: 'Nenhum: o aplicativo não abre.', porque: 'O APK antigo abre normalmente, só que com o código antigo.' },
        { id: 'd', text: 'Os dois, um depois do outro.', porque: 'O APK tem uma versão só do código: a de quando foi gerado.' },
      ]},
      explanation: 'Mudou o código, gere o instalável de novo.',
    },
    {
      id: 'FL-M10-Q3', type: 'multiple_choice',
      prompt: 'Qual é uma diferença entre o modo de depuração e o de lançamento?',
      data: { options: [
        { id: 'a', text: 'A depuração mostra a faixa DEBUG.', correct: true },
        { id: 'b', text: 'O lançamento não roda no emulador.', porque: 'O APK de lançamento instala e roda no emulador, como no aparelho.' },
        { id: 'c', text: 'A depuração não mostra os erros.', porque: 'É o contrário: a depuração escreve os erros no console, e é para isso que ela serve.' },
        { id: 'd', text: 'O lançamento é mais lento.', porque: 'O lançamento é compilado inteiro para o código de máquina, e fica mais rápido.' },
      ]},
      explanation: 'Depuração é para escrever; lançamento é para entregar.',
    },
    {
      id: 'FL-M10-Q4', type: 'scenario',
      prompt: 'O flutter devices não mostra o celular ligado no computador pelo cabo. O que costuma faltar?',
      data: { scenarios: [
        { id: 'a', text: 'Ligar a depuração USB no celular.', correct: true },
        { id: 'b', text: 'Gerar o APK antes.', porque: 'O flutter devices lista aparelhos, com ou sem APK. Sem a depuração USB, o celular não aparece.' },
        { id: 'c', text: 'Desinstalar o emulador.', porque: 'O emulador e o aparelho convivem na lista. O celular some quando a depuração USB está desligada.' },
        { id: 'd', text: 'Declarar o celular no pubspec.yaml.', porque: 'O pubspec é do projeto, e não lista aparelhos. A depuração USB fica nas opções de desenvolvedor do celular.' },
      ]},
      explanation: 'A depuração USB é o que deixa o computador mandar o aplicativo para o celular.',
    },
    {
      id: 'FL-M10-Q5', type: 'true_false',
      prompt: 'O emulador é um celular Android de mentira, rodando no computador.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O emulador imita um celular Android dentro do computador, e vem com o Android Studio.' },
      ]},
      explanation: 'Ótimo para escrever; o aparelho físico mostra o que o emulador esconde.',
    },
    {
      id: 'FL-M10-Q6', type: 'true_false',
      prompt: 'Um aplicativo com três telas e persistência precisa gravar no disco tudo o que aparece na tela.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Persistência é guardar o que importa sobreviver a fechar, e não tudo. O resto pode ser montado de novo ao abrir.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Escolha o que a pessoa ficaria brava de perder, e grave isso.',
    },
    {
      id: 'FL-M10-Q7', type: 'ordering',
      prompt: 'Ordene os passos para ver o aplicativo instalado no emulador.',
      data: { items: [
        { id: 'a', text: 'Terminar e conferir o código', order: 1 },
        { id: 'b', text: 'Gerar o APK com flutter build apk', order: 2 },
        { id: 'c', text: 'Instalar com flutter install', order: 3 },
        { id: 'd', text: 'Tocar no ícone na tela inicial', order: 4 },
      ]},
      explanation: 'Gerar depois do código pronto, instalar o que se gerou, abrir o que se instalou.',
    },
  ],
};
