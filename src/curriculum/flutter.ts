/*
 * A vereda CC-MB002 Flutter.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * Da CC-MB001. Quem chega aqui já escreve Dart com classes, herança e o
 * nulo tratado antes de rodar — e é disso que um aplicativo em Flutter é
 * feito: toda tela é uma classe, todo widget é um objeto com construtor, e o
 * `widget.titulo` de uma tela é um campo de outra classe. A vereda não
 * ensina Dart de novo; ensina o que o Flutter põe em cima dele.
 *
 * ── O motor ──────────────────────────────────────────────────────────────
 * O laboratório roda no simulador de Dart da vereda anterior, com o Flutter
 * escrito em Dart por cima (`bibliotecasFlutter.ts`) e um hospedeiro que faz
 * o que o motor do Flutter faz na parte que a vereda ensina: a árvore de
 * elementos que guarda o estado, o `setState` que reconstrói só o que mudou,
 * a pilha de telas, o disco do aparelho e a rede (`appFlutter.ts`). O CI
 * passa os exemplos e as soluções de referência no `flutter analyze` de
 * verdade.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A do documento, com as definições no módulo em que fazem sentido:
 * linguagem e framework, e a compilação para vários aparelhos, abrem (2 e
 * 3.5); widget e árvore (3.1 e 3.3); linha e coluna (4.1); com e sem estado
 * (3.2 e 4.2); ciclo de vida (3.4); navegação (4.3); lista rolável, junto
 * com retrato e paisagem, porque é na lista que deitar o aparelho mais
 * muda (4.4 e 5); API (4.5); disco (4.6); e o instalável com o aplicativo
 * de três telas fecham (6 e 7).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_FLUTTER } from './questoesDeFlutter';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'primeiro',
    topicos: [
      {
        id: 'linguagem-e-framework',
        titulo: 'Linguagem e framework',
        resumo: 'O Dart é a língua; o Flutter é o kit de peças prontas escrito nela.',
        explicacao: [
          'Uma **linguagem** é o jeito de escrever instruções: tipos, variáveis, `if`, laços, classes. O **Dart** é uma linguagem, e foi ela que a vereda anterior ensinou.',
          'Um **framework** é um conjunto grande de peças prontas, escrito numa linguagem, com um jeito combinado de usar. O **Flutter** é um framework escrito em Dart: ele traz o botão, o texto, a lista e a barra do alto prontos, e um motor que desenha tudo isso na tela do celular.',
          'É como a diferença entre saber escrever em português e ter um caderno de fichas da secretaria já com os campos impressos. Você continua escrevendo em português — mas não precisa desenhar a ficha toda vez.',
          'No código abaixo, `void main`, `print` e `class` são do Dart. `MaterialApp`, `Scaffold`, `AppBar` e `Text` são do Flutter: são classes que alguém escreveu em Dart e você só usa.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() {
  print('O Dart roda, o Flutter desenha.');
  runApp(const MeuApp());
}

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Clube Pioneiros')),
        body: const Center(child: Text('Bem-vindo, desbravador!')),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Clube Pioneiros', 'Bem-vindo, desbravador!'],
        marcas: ['linguagem', 'framework', 'Dart', 'Flutter'],
      },
      {
        id: 'compilacao-multiplataforma',
        titulo: 'Compilação multiplataforma',
        resumo: 'O mesmo código vira um aplicativo de Android e outro de iPhone.',
        explicacao: [
          'Android e iPhone são **plataformas** diferentes: cada um tem o seu sistema e entende o seu tipo de programa. Antes do Flutter, o mesmo aplicativo era escrito duas vezes — em Kotlin para o Android e em Swift para o iPhone, que são as próximas veredas.',
          '**Compilação multiplataforma** é escrever uma vez e compilar para cada plataforma. O Flutter traduz o seu Dart para o código de máquina do Android quando você gera um APK, e para o do iPhone quando gera o aplicativo de iOS.',
          'A tela sai igual nos dois porque o Flutter **desenha os widgets ele mesmo**, ponto por ponto, em vez de pedir os botões prontos de cada sistema. É por isso que o laboratório mostra o mesmo aplicativo no Android e no iPhone sem mudar uma linha.',
          'Para gerar o aplicativo de iPhone é preciso um Mac com o Xcode — a Apple só deixa compilar para iOS no sistema dela. O de Android sai de qualquer computador.',
        ],
        marcas: ['multiplataforma', 'Android', 'iOS', 'APK'],
        atencao: 'Compilar para várias plataformas não é rodar igual em todas sem pensar: tela pequena, tela grande e aparelho deitado continuam sendo assunto seu.',
      },
      {
        id: 'main-e-runapp',
        titulo: 'main, runApp e a primeira tela',
        resumo: 'O main entrega ao Flutter o widget de cima, e o Flutter desenha o resto.',
        explicacao: [
          'Como todo programa em Dart, o aplicativo começa no `main`. A diferença é a última linha: `runApp`, que entrega ao Flutter o **widget de cima** — e a partir daí quem manda é ele.',
          'O `MaterialApp` arruma o aplicativo no estilo do Android (o Material Design): cores, letras e a navegação entre telas. O `Scaffold` é o esqueleto de uma tela, com lugar para a barra do alto (`appBar`), o meio (`body`) e o botão flutuante (`floatingActionButton`).',
          'Sem o `runApp`, o programa roda e termina, e a tela fica vazia: não houve widget nenhum para desenhar.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MeuApp());

class MeuApp extends StatelessWidget {
  const MeuApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      home: Scaffold(
        appBar: AppBar(title: const Text('Agenda')),
        body: const Center(child: Text('Reunião sábado, 15h')),
        floatingActionButton: FloatingActionButton(
          onPressed: null,
          child: const Icon(Icons.add),
        ),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Agenda', 'Reunião sábado, 15h'],
        marcas: ['main', 'runApp', 'MaterialApp', 'Scaffold'],
      },
    ],
  },
  {
    id: 'arvore',
    topicos: [
      {
        id: 'widget',
        titulo: 'Widget',
        resumo: 'Tudo o que aparece na tela é um widget — até o espaço vazio.',
        explicacao: [
          'Um **widget** é a descrição de um pedaço da tela. O `Text` descreve um texto, o `Icon` um ícone, o `ElevatedButton` um botão. E também o que não se vê: o `Center` descreve "ponha no meio", o `Padding` descreve "deixe um espaço em volta".',
          'Em Dart, um widget é um **objeto**: `Text(\'Davi\')` chama o construtor da classe `Text`. Os parâmetros nomeados (`style:`, `child:`, `onPressed:`) são as opções dele, e o compilador recusa uma opção que não existe — `Text(\'Davi\', colour: ...)` não compila.',
          'Um widget não muda depois de criado. Quando a tela precisa mudar, o Flutter monta widgets novos e compara com os de antes. Por isso montar widget é barato, e é feito o tempo todo.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Ficha()));

class Ficha extends StatelessWidget {
  const Ficha({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.hiking, size: 64),
            Text('Davi Souza'),
            Text('Unidade Falcão'),
          ],
        ),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Davi Souza', 'Unidade Falcão'],
        marcas: ['widget', 'Text', 'Icon', 'Center'],
      },
      {
        id: 'arvore-de-widgets',
        titulo: 'Árvore de widgets',
        resumo: 'Cada widget guarda outros dentro dele, e a tela inteira é uma árvore.',
        explicacao: [
          'O `Center` tem um `child`: um widget dentro dele. A `Column` tem `children`: vários. Como cada um desses pode ter os seus, a tela inteira forma uma **árvore de widgets** — o de cima é a raiz, e os de dentro são os galhos.',
          'Ler a árvore é ler o código de fora para dentro: o `MaterialApp` tem o `Scaffold`, que tem o `Center` no `body`, que tem a `Column`, que tem o ícone e os dois textos.',
          'O **inspetor de widgets** mostra a árvore inteira do aplicativo rodando. Ela é bem maior do que o que você escreveu, porque os widgets prontos também são feitos de outros widgets — e é ela que se olha quando a tela não sai como se esperava.',
        ],
        exemplo: `MaterialApp
└── Scaffold
    ├── appBar: AppBar
    │   └── title: Text('Ficha')
    └── body: Center
        └── child: Column
            ├── Icon(Icons.hiking)
            ├── Text('Davi Souza')
            └── Text('Unidade Falcão')`,
        exemploComo: 'texto',
        marcas: ['árvore de widgets', 'child', 'children', 'inspetor'],
      },
      {
        id: 'widget-proprio',
        titulo: 'O seu próprio widget',
        resumo: 'Uma classe que estende StatelessWidget e diz, no build, do que é feita.',
        explicacao: [
          'Os widgets prontos se combinam em widgets seus. Uma classe que **estende `StatelessWidget`** e escreve o método `build` é um widget: o `build` devolve a árvore de que ele é feito.',
          'Um widget seu se usa como os outros — `FichaDoMembro(nome: \'Ana\')` — e pode aparecer quantas vezes precisar. É a herança e o construtor da CC-MB001 trabalhando.',
          'O `const` na frente do construtor diz que o widget é sempre o mesmo para os mesmos parâmetros, e deixa o Flutter reaproveitá-lo em vez de montar de novo.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Membros()));

class Membros extends StatelessWidget {
  const Membros({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Column(
        children: [
          FichaDoMembro(nome: 'Ana Lima', unidade: 'Águia'),
          FichaDoMembro(nome: 'Caio Reis', unidade: 'Tucano'),
        ],
      ),
    );
  }
}

class FichaDoMembro extends StatelessWidget {
  final String nome;
  final String unidade;
  const FichaDoMembro({super.key, required this.nome, required this.unidade});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: const Icon(Icons.person),
      title: Text(nome),
      subtitle: Text('Unidade $unidade'),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Ana Lima', 'Unidade Águia', 'Caio Reis', 'Unidade Tucano'],
        marcas: ['StatelessWidget', 'build', 'const'],
      },
    ],
  },
  {
    id: 'layout',
    topicos: [
      {
        id: 'coluna-e-linha',
        titulo: 'Column e Row',
        resumo: 'A coluna empilha de cima para baixo; a linha põe lado a lado.',
        explicacao: [
          'A `Column` organiza os filhos na **vertical**, um embaixo do outro. A `Row` organiza na **horizontal**, um ao lado do outro. Quase toda tela é uma combinação das duas.',
          'Cada uma tem dois eixos. O **principal** é a direção em que ela arruma — o vertical na coluna, o horizontal na linha —, e se ajusta com `mainAxisAlignment` (`start`, `center`, `spaceBetween`...). O **cruzado** é o outro, ajustado com `crossAxisAlignment`.',
          'Na linha, `mainAxisAlignment: MainAxisAlignment.spaceBetween` empurra o primeiro filho para a esquerda e o último para a direita, com o espaço que sobrar entre eles.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Placar()));

class Placar extends StatelessWidget {
  const Placar({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text('Gincana', style: TextStyle(fontSize: 24)),
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceEvenly,
            children: [
              Text('Águia: 30'),
              Text('Tucano: 25'),
            ],
          ),
        ],
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Gincana', 'Águia: 30', 'Tucano: 25'],
        marcas: ['Column', 'Row', 'eixo principal', 'eixo cruzado'],
      },
      {
        id: 'espaco',
        titulo: 'Padding, SizedBox e Expanded',
        resumo: 'O espaço em volta, o espaço fixo e o espaço que sobra.',
        explicacao: [
          'O `Padding` deixa um espaço **em volta** do filho: `EdgeInsets.all(16)` nos quatro lados, `EdgeInsets.symmetric(horizontal: 8)` só dos lados.',
          'O `SizedBox` é um espaço de **tamanho fixo**: `SizedBox(width: 12)` entre dois widgets de uma linha é o jeito mais simples de afastá-los.',
          'O `Expanded` dá ao filho o **espaço que sobra** na linha ou na coluna. Numa linha com um ícone, um texto e os pontos, pôr o texto num `Expanded` empurra os pontos para a ponta direita, qualquer que seja a largura da tela.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Cartao()));

class Cartao extends StatelessWidget {
  const Cartao({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      body: Padding(
        padding: EdgeInsets.all(16),
        child: Row(
          children: [
            Icon(Icons.flag),
            SizedBox(width: 12),
            Expanded(child: Text('Unidade Arara')),
            Text('88 pts'),
          ],
        ),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Unidade Arara', '88 pts'],
        marcas: ['Padding', 'SizedBox', 'Expanded', 'EdgeInsets'],
      },
      {
        id: 'linhas-de-uma-lista',
        titulo: 'Uma linha para cada item da lista',
        resumo: 'O for dentro do children monta os widgets a partir dos dados.',
        explicacao: [
          'Os dados de uma tela quase nunca são escritos à mão no widget: eles vêm de uma lista. Dentro de `children`, um `for` monta **um widget por item** — `for (final u in unidades) Text(u.nome)`.',
          'A diferença aparece no dia em que a lista muda. Com o `for`, chegou uma unidade nova e a tela mostra uma linha a mais. Com as linhas escritas à mão, a tela continua mostrando as de antes.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Quadro()));

const unidades = ['Arara', 'Jaguar', 'Onça'];

class Quadro extends StatelessWidget {
  const Quadro({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          for (final u in unidades)
            Row(
              children: [
                const Icon(Icons.flag),
                Text(u),
              ],
            ),
        ],
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Arara', 'Jaguar', 'Onça'],
        marcas: ['for', 'children', 'dados'],
      },
    ],
  },
  {
    id: 'estado',
    topicos: [
      {
        id: 'sem-estado',
        titulo: 'Widget sem estado',
        resumo: 'Desenha a partir do que recebe, e não muda sozinho.',
        explicacao: [
          'Um **widget sem estado** (`StatelessWidget`) desenha a tela a partir do que recebe pelo construtor, e de mais nada. Com os mesmos parâmetros, desenha sempre igual.',
          'O título de uma tela, a ficha de um membro, o rótulo de um botão: tudo o que só mostra o que recebeu é sem estado. É o tipo mais simples, e deve ser o primeiro a se tentar.',
          'Ele pode mudar na tela — mas só quando quem está em cima dele o monta de novo com outros parâmetros.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Tela()));

class Tela extends StatelessWidget {
  const Tela({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Titulo(nome: 'Gincana de Outono')),
      body: const Center(child: Text('Começa às 9h')),
    );
  }
}

class Titulo extends StatelessWidget {
  final String nome;
  const Titulo({super.key, required this.nome});

  @override
  Widget build(BuildContext context) => Text(nome);
}`,
        exemploComo: 'flutter',
        exemploTela: ['Gincana de Outono', 'Começa às 9h'],
        marcas: ['StatelessWidget', 'sem estado'],
      },
      {
        id: 'com-estado',
        titulo: 'Widget com estado, e o setState',
        resumo: 'O estado é o que muda enquanto a tela está aberta — e o setState avisa.',
        explicacao: [
          'Um **widget com estado** (`StatefulWidget`) tem um objeto **`State`** ao lado dele, que guarda o que muda enquanto a tela está aberta: o placar, a caixa marcada, o texto digitado. O widget em si continua imutável; quem muda é o `State`.',
          'Mudar uma variável do `State` não muda a tela. É preciso fazer a mudança dentro do **`setState`**: ele muda o valor e avisa o Flutter de que aquele widget precisa ser desenhado de novo.',
          'Por isso o erro mais comum de todo começo é o botão que não faz nada: a conta sobe — um `print` mostraria —, mas sem `setState` ninguém mandou redesenhar, e a tela continua com o número de antes.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Contador()));

class Contador extends StatefulWidget {
  const Contador({super.key});

  @override
  State<Contador> createState() => _ContadorState();
}

class _ContadorState extends State<Contador> {
  int presentes = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(child: Text('Presentes: $presentes')),
      floatingActionButton: FloatingActionButton(
        onPressed: () => setState(() => presentes++),
        child: const Icon(Icons.add),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Presentes: 0'],
        marcas: ['StatefulWidget', 'State', 'setState'],
      },
      {
        id: 'quem-guarda',
        titulo: 'Quem guarda o estado',
        resumo: 'O estado sobe até quem precisa dele, e desce pelos construtores.',
        explicacao: [
          'Quando dois widgets precisam do mesmo valor — o placar que aparece em cima e o botão que soma embaixo —, o estado fica no widget de cima dos dois. Ele passa o valor para baixo pelo construtor, e passa também uma **função** para o de baixo chamar quando algo acontecer.',
          'Assim, o botão continua sem estado: ele só chama a função que recebeu. Quem muda o placar, dentro do `setState`, é quem o guarda.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Gincana()));

class Gincana extends StatefulWidget {
  const Gincana({super.key});

  @override
  State<Gincana> createState() => _GincanaState();
}

class _GincanaState extends State<Gincana> {
  int pontos = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text('Pontos: $pontos'),
          BotaoDeSomar(aoSomar: () => setState(() => pontos += 10)),
        ],
      ),
    );
  }
}

class BotaoDeSomar extends StatelessWidget {
  final void Function() aoSomar;
  const BotaoDeSomar({super.key, required this.aoSomar});

  @override
  Widget build(BuildContext context) {
    return ElevatedButton(onPressed: aoSomar, child: const Text('+10'));
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Pontos: 0', '+10'],
        marcas: ['estado', 'função', 'construtor'],
      },
    ],
  },
  {
    id: 'ciclo',
    topicos: [
      {
        id: 'ciclo-de-vida',
        titulo: 'O ciclo de vida de uma tela',
        resumo: 'Criar, preparar, desenhar muitas vezes, e sair.',
        explicacao: [
          'O **ciclo de vida** é a ordem em que o Flutter chama os métodos do `State` desde que a tela aparece até ela sair.',
          'Primeiro o `createState` cria o `State`. Depois vem o **`initState`**, uma vez só, antes de qualquer desenho. Aí o **`build`**, que roda na primeira vez e de novo a cada `setState`. Quando o widget sai da árvore — a tela fechou, a chave desligou o pedaço —, vem o **`dispose`**, também uma vez só.',
          'Quem conhece a ordem sabe onde pôr cada coisa: o que se prepara uma vez vai no `initState`, o que se desliga vai no `dispose`, e o `build` só descreve a tela.',
        ],
        exemplo: `createState  → o State nasce
initState    → uma vez, antes de desenhar
build        → desenha (e de novo a cada setState)
build
build
dispose      → uma vez, quando sai da árvore`,
        exemploComo: 'texto',
        marcas: ['ciclo de vida', 'initState', 'build', 'dispose'],
      },
      {
        id: 'initstate-e-dispose',
        titulo: 'O que vai no initState e no dispose',
        resumo: 'Começar uma vez, e desligar o que se começou.',
        explicacao: [
          'No **`initState`** se começa o que vale para a vida inteira da tela: ligar um temporizador, buscar dados na internet, ler o que está guardado no aparelho. A primeira linha é sempre `super.initState();`.',
          'No **`dispose`** se desliga o que o `initState` começou: cancelar o temporizador, liberar o controlador de um campo de texto. A última linha é sempre `super.dispose();`.',
          'Esquecer o `dispose` deixa o temporizador ligado depois de a tela sair. Ele continua chamando `setState` num `State` que não existe mais, e o console mostra o erro **setState() called after dispose()**.',
        ],
        exemplo: `import 'dart:async';
import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Relogio()));

class Relogio extends StatefulWidget {
  const Relogio({super.key});

  @override
  State<Relogio> createState() => _RelogioState();
}

class _RelogioState extends State<Relogio> {
  int segundos = 0;
  Timer? tique;

  @override
  void initState() {
    super.initState();
    tique = Timer.periodic(const Duration(seconds: 1), (t) {
      setState(() => segundos++);
    });
  }

  @override
  void dispose() {
    tique?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(body: Center(child: Text('$segundos s')));
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['0 s'],
        marcas: ['initState', 'dispose', 'Timer', 'super'],
      },
      {
        id: 'build-muitas-vezes',
        titulo: 'O build roda muitas vezes',
        resumo: 'Ele só descreve a tela — nunca começa nada.',
        explicacao: [
          'O `build` roda na primeira vez, a cada `setState`, quando o aparelho gira e quando o widget de cima se desenha de novo. Não dá para saber quantas vezes, e não deveria importar.',
          'Por isso o `build` só **descreve**: lê as variáveis e devolve widgets. Um temporizador criado dentro do `build` vira um temporizador novo a cada desenho — e o cronômetro passa a contar duas, quatro, oito vezes mais depressa, porque cada um deles chama `setState`, que chama o `build`, que cria mais um.',
        ],
        exemplo: `// Errado: um temporizador novo a cada desenho.
@override
Widget build(BuildContext context) {
  Timer.periodic(const Duration(seconds: 1), (t) {
    setState(() => segundos++);
  });
  return Text('$segundos s');
}

// Certo: um só, criado no initState.
@override
void initState() {
  super.initState();
  tique = Timer.periodic(const Duration(seconds: 1), (t) {
    setState(() => segundos++);
  });
}`,
        exemploComo: 'texto',
        marcas: ['build', 'setState'],
      },
    ],
  },
  {
    id: 'navegacao',
    topicos: [
      {
        id: 'pilha-de-telas',
        titulo: 'A pilha de telas',
        resumo: 'Abrir uma tela é empilhar; voltar é tirar a de cima.',
        explicacao: [
          'O **`Navigator`** guarda as telas do aplicativo numa **pilha**, como pratos: a de cima é a que se vê. `Navigator.push` põe uma tela nova em cima; `Navigator.pop` tira a de cima, e a de baixo aparece de novo — com o estado que tinha.',
          'A tela nova vai dentro de uma **rota**: `MaterialPageRoute(builder: (context) => Detalhe())`. O `builder` é a função que monta a tela quando ela for aparecer.',
          'O botão voltar do Android e a seta da barra do alto fazem o mesmo `pop`. A seta aparece sozinha quando há uma tela embaixo para onde voltar.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Inicio()));

class Inicio extends StatelessWidget {
  const Inicio({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Início')),
      body: Center(
        child: ElevatedButton(
          onPressed: () => Navigator.push(
            context,
            MaterialPageRoute(builder: (context) => const Sobre()),
          ),
          child: const Text('Sobre o clube'),
        ),
      ),
    );
  }
}

class Sobre extends StatelessWidget {
  const Sobre({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sobre')),
      body: const Center(child: Text('Fundado em 1998')),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Início', 'Sobre o clube'],
        marcas: ['Navigator', 'push', 'pop', 'rota'],
      },
      {
        id: 'passar-dados',
        titulo: 'Passar dados entre telas',
        resumo: 'Para a frente pelo construtor; de volta pelo pop.',
        explicacao: [
          'Para **levar** um dado à tela nova, ele vai no construtor dela: `Detalhe(especialidade: e)`. A tela nova o guarda num campo, como qualquer widget.',
          'Para **trazer** um dado de volta, a tela de cima o entrega no `pop`: `Navigator.pop(context, true)`. A de baixo espera com `await` — o `push` devolve um `Future` que só termina quando a tela de cima sai, com o que ela entregou.',
          'Se a pessoa voltar pela seta, sem passar pelo botão que entrega o dado, o que chega é `null`. Por isso o teste é `if (feito == true)`, e não só `if (feito)`.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Lista()));

class Lista extends StatefulWidget {
  const Lista({super.key});

  @override
  State<Lista> createState() => _ListaState();
}

class _ListaState extends State<Lista> {
  String resposta = 'ninguém respondeu ainda';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Text(resposta),
          ElevatedButton(
            onPressed: () async {
              final vai = await Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => const Convite(evento: 'Campori')),
              );
              setState(() => resposta = vai == true ? 'vai ao Campori' : 'não vai');
            },
            child: const Text('Abrir convite'),
          ),
        ],
      ),
    );
  }
}

class Convite extends StatelessWidget {
  final String evento;
  const Convite({super.key, required this.evento});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(evento)),
      body: Center(
        child: ElevatedButton(
          onPressed: () => Navigator.pop(context, true),
          child: const Text('Eu vou'),
        ),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['ninguém respondeu ainda', 'Abrir convite'],
        marcas: ['construtor', 'pop', 'await', 'Future'],
      },
    ],
  },
  {
    id: 'lista',
    topicos: [
      {
        id: 'listview',
        titulo: 'ListView e ListView.builder',
        resumo: 'A lista que rola, montada a partir de uma coleção.',
        explicacao: [
          'A **`ListView`** é uma coluna que **rola**: o que não cabe na tela fica embaixo, e o dedo traz. O `ListTile` é a linha pronta de lista, com `leading` (o ícone da esquerda), `title`, `subtitle` e `trailing` (o da direita).',
          'A **`ListView.builder`** monta cada linha só quando ela vai aparecer. Ela recebe quantas são (`itemCount`) e uma função que monta a linha número `i` (`itemBuilder`). Com mil membros, ela monta os que cabem na tela — e não os mil.',
          'É a forma de mostrar uma coleção de dados: a lista vem dos dados, e não de linhas escritas à mão.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Chamada()));

const membros = ['Ana', 'Bia', 'Caio', 'Davi', 'Eva'];

class Chamada extends StatelessWidget {
  const Chamada({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: ListView.builder(
        itemCount: membros.length,
        itemBuilder: (context, i) => ListTile(
          leading: const Icon(Icons.person),
          title: Text(membros[i]),
        ),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Ana', 'Bia', 'Caio', 'Davi', 'Eva'],
        marcas: ['ListView', 'ListView.builder', 'ListTile', 'itemBuilder'],
      },
      {
        id: 'lista-na-coluna',
        titulo: 'A lista dentro da coluna',
        resumo: 'A coluna não diz até onde a lista vai — o Expanded diz.',
        explicacao: [
          'Uma `ListView` direto dentro de uma `Column` não aparece: o console mostra **Vertical viewport was given unbounded height**. A coluna deixa cada filho ter a altura que quiser, e a lista quer ter a altura de todas as linhas dela — que, numa lista que rola, não tem fim.',
          'O conserto é dizer até onde ela vai. O **`Expanded`** em volta da lista dá a ela o espaço que sobra na coluna, e aí ela rola dentro desse espaço.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Chamada()));

class Chamada extends StatelessWidget {
  const Chamada({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Column(
        children: [
          const Text('Chamada de sábado'),
          Expanded(
            child: ListView(
              children: const [
                ListTile(title: Text('Ana')),
                ListTile(title: Text('Bia')),
              ],
            ),
          ),
        ],
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Chamada de sábado', 'Ana', 'Bia'],
        marcas: ['Expanded', 'viewport', 'Column'],
      },
      {
        id: 'retrato-e-paisagem',
        titulo: 'Retrato e paisagem',
        resumo: 'Perguntar como o aparelho está, e arrumar a tela de outro jeito.',
        explicacao: [
          'Com o aparelho em pé (**retrato**), a tela é estreita e alta; deitado (**paisagem**), é larga e baixa. Uma tela pensada só em pé desperdiça metade do espaço deitada — ou não cabe, e o Flutter mostra as listras amarelas e pretas de quando algo passa da borda.',
          '`MediaQuery.of(context).orientation` diz como o aparelho está: `Orientation.portrait` ou `Orientation.landscape`. Com isso o `build` escolhe outro arranjo: em pé, uma lista; deitado, uma grade de duas colunas com o `GridView.count`.',
          'Girar o aparelho faz o `build` rodar de novo. É a mesma regra do ciclo de vida: o `build` descreve a tela para o jeito que o aparelho está agora.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Unidades()));

const nomes = ['Águia', 'Falcão', 'Tucano', 'Arara'];

class Unidades extends StatelessWidget {
  const Unidades({super.key});

  @override
  Widget build(BuildContext context) {
    final deitado = MediaQuery.of(context).orientation == Orientation.landscape;
    return Scaffold(
      appBar: AppBar(title: Text(deitado ? 'Grade' : 'Lista')),
      body: deitado
          ? GridView.count(
              crossAxisCount: 2,
              childAspectRatio: 4,
              children: [for (final n in nomes) ListTile(title: Text(n))],
            )
          : ListView(
              children: [for (final n in nomes) ListTile(title: Text(n))],
            ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Lista', 'Águia', 'Falcão', 'Tucano', 'Arara'],
        marcas: ['retrato', 'paisagem', 'MediaQuery', 'GridView'],
      },
    ],
  },
  {
    id: 'api',
    topicos: [
      {
        id: 'pacotes',
        titulo: 'Pacotes e o pubspec.yaml',
        resumo: 'O que vem de fora se declara antes de usar.',
        explicacao: [
          'Um **pacote** é código que outra pessoa escreveu e publicou no **pub.dev**, o lugar dos pacotes do Dart e do Flutter. O `http`, que busca coisas na internet, é um pacote; o `shared_preferences`, que guarda no aparelho, é outro.',
          'Todo projeto tem um **`pubspec.yaml`**, com o nome do aplicativo e, embaixo de `dependencies:`, os pacotes que ele usa. O `flutter pub get` baixa o que está lá.',
          'Importar um pacote que não está no `pubspec.yaml` não compila: **Couldn\'t resolve the package \'http\'**. O import diz o que o código quer; o pubspec diz o que o projeto tem.',
          'O recuo importa: cada pacote vai na mesma margem do `flutter:`, dois espaços para dentro de `dependencies:`.',
        ],
        exemplo: `name: clube
description: Um aplicativo do Clube Pioneiros.

environment:
  sdk: '>=3.5.0 <4.0.0'

dependencies:
  flutter:
    sdk: flutter
  http: ^1.2.2`,
        exemploComo: 'texto',
        marcas: ['pacote', 'pubspec.yaml', 'pub.dev', 'dependencies'],
      },
      {
        id: 'async-await',
        titulo: 'Esperar sem travar a tela',
        resumo: 'async e await: a resposta chega depois, e a tela não para.',
        explicacao: [
          'Buscar algo na internet demora — às vezes um instante, às vezes segundos. Se o aplicativo parasse para esperar, a tela congelaria: nada de rolar, nada de tocar.',
          'Por isso essas operações devolvem um **`Future`**: a promessa de um valor que ainda vai chegar. Numa função marcada com **`async`**, o **`await`** espera o `Future` terminar e entrega o valor — e, enquanto espera, o resto do aplicativo continua rodando.',
          'É esse tempo de espera que o **indicador de carregamento** cobre: um `bool carregando = true` mostra o `CircularProgressIndicator`, e quando o `await` termina, dentro do `setState`, `carregando` vira `false` e a tela mostra os dados.',
        ],
        exemplo: `import 'package:flutter/material.dart';

void main() => runApp(const MaterialApp(home: Espera()));

class Espera extends StatefulWidget {
  const Espera({super.key});

  @override
  State<Espera> createState() => _EsperaState();
}

class _EsperaState extends State<Espera> {
  bool carregando = true;

  @override
  void initState() {
    super.initState();
    carregar();
  }

  Future<void> carregar() async {
    await Future.delayed(const Duration(seconds: 2));
    setState(() => carregando = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: carregando ? const CircularProgressIndicator() : const Text('Pronto!'),
      ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Pronto!'],
        marcas: ['Future', 'async', 'await', 'CircularProgressIndicator'],
      },
      {
        id: 'consumir-api',
        titulo: 'Consumir uma API',
        resumo: 'Pedir, conferir a resposta, ler o JSON — e tratar a falha.',
        explicacao: [
          'Uma **API** é um endereço que responde dados em vez de uma página. A BrasilAPI, que a CC-FE004 já usou, responde os feriados de um ano em **JSON**.',
          '`http.get(Uri.parse(endereco))` faz o pedido e devolve um `Future` com a resposta. A resposta tem o `statusCode` (200 quando deu certo) e o `body`, o texto do JSON. O `jsonDecode`, do `dart:convert`, transforma esse texto em listas e mapas do Dart.',
          'Sem internet, o `http.get` não devolve resposta nenhuma: ele **lança uma exceção**. Sem `try` e `catch`, o `carregando` nunca vira `false`, e o indicador gira para sempre. Com eles, o `catch` mostra uma mensagem.',
        ],
        exemplo: `import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

void main() => runApp(const MaterialApp(home: Estados()));

class Estados extends StatefulWidget {
  const Estados({super.key});

  @override
  State<Estados> createState() => _EstadosState();
}

class _EstadosState extends State<Estados> {
  List<dynamic> ufs = [];
  bool carregando = true;
  String? erro;

  @override
  void initState() {
    super.initState();
    buscar();
  }

  Future<void> buscar() async {
    try {
      final r = await http.get(Uri.parse('https://brasilapi.com.br/api/ibge/uf/v1'));
      setState(() {
        ufs = jsonDecode(r.body);
        carregando = false;
      });
    } catch (e) {
      setState(() {
        erro = 'Sem conexão';
        carregando = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: carregando
          ? const Center(child: CircularProgressIndicator())
          : erro != null
              ? Center(child: Text(erro!))
              : ListView.builder(
                  itemCount: ufs.length,
                  itemBuilder: (context, i) => ListTile(title: Text(ufs[i]['nome'])),
                ),
    );
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Rondônia', 'Acre', 'Amazonas'],
        marcas: ['API', 'http.get', 'jsonDecode', 'try', 'catch'],
      },
    ],
  },
  {
    id: 'disco',
    topicos: [
      {
        id: 'memoria-e-disco',
        titulo: 'Memória e disco',
        resumo: 'O que está na variável some quando o aplicativo fecha.',
        explicacao: [
          'Toda variável vive na **memória** do aparelho, e a memória do aplicativo é apagada quando ele fecha. Quem anotou o nome num campo, fechou e abriu de novo encontra o campo vazio.',
          'Para algo **sobreviver ao fechamento**, é preciso gravar no **disco** do aparelho — o armazenamento que continua lá depois de desligar. O pacote `shared_preferences` guarda coisas pequenas no disco: pares de **chave** e **valor**, como `nome` → `Ana`.',
          'Ele serve para preferências e pouca coisa: o nome, uma chave ligada, a última aba aberta. Para muitos registros — a chamada inteira do ano —, o caminho é um banco de dados no aparelho, como o da CC005.',
        ],
        exemplo: `import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() => runApp(const MaterialApp(home: Visitas()));

class Visitas extends StatefulWidget {
  const Visitas({super.key});

  @override
  State<Visitas> createState() => _VisitasState();
}

class _VisitasState extends State<Visitas> {
  int vezes = 0;

  @override
  void initState() {
    super.initState();
    contar();
  }

  Future<void> contar() async {
    final prefs = await SharedPreferences.getInstance();
    final agora = (prefs.getInt('vezes') ?? 0) + 1;
    await prefs.setInt('vezes', agora);
    setState(() => vezes = agora);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(body: Center(child: Text('Você abriu o app $vezes vez(es)')));
  }
}`,
        exemploComo: 'flutter',
        exemploTela: ['Você abriu o app 1 vez(es)'],
        marcas: ['memória', 'disco', 'shared_preferences', 'chave e valor'],
      },
      {
        id: 'gravar-e-ler',
        titulo: 'Gravar e ler de volta',
        resumo: 'Grava quando muda; lê quando a tela começa.',
        explicacao: [
          'Tudo começa com `await SharedPreferences.getInstance()`, que devolve o acesso ao disco. Para **gravar**: `prefs.setString(\'nome\', valor)`, `setInt`, `setBool`. Para **ler**: `prefs.getString(\'nome\')`, que devolve `null` quando nada foi gravado ainda — daí o `?? \'\'`.',
          'Grava-se quando o valor muda: no botão Salvar, ou na hora em que a chave é tocada. Lê-se uma vez, no `initState`, e o que se leu entra na tela dentro de um `setState`.',
          'A chave é o nome do lugar no disco, e precisa ser a mesma na hora de gravar e na de ler. Gravar em `\'nome\'` e ler de `\'Nome\'` devolve `null` sem erro nenhum.',
        ],
        marcas: ['setString', 'getString', 'initState', 'chave'],
        atencao: 'Ler o disco também é esperar: o valor chega um instante depois de a tela aparecer. Por isso ele entra pelo setState, e não direto na variável antes do primeiro desenho.',
      },
    ],
  },
  {
    id: 'instalavel',
    topicos: [
      {
        id: 'depuracao-e-instalavel',
        titulo: 'Depuração e instalável',
        resumo: 'O flutter run é para escrever; o APK é para entregar.',
        explicacao: [
          'O `flutter run` roda o aplicativo em **modo de depuração**: compila depressa, mostra a faixa DEBUG no canto, deixa recarregar o código sem fechar e escreve os erros no console. É o modo de quem está escrevendo.',
          'Para entregar, gera-se um **instalável** em modo de lançamento (*release*), compilado inteiro para o código de máquina do aparelho: mais rápido, menor e sem a faixa. No Android, `flutter build apk` gera o **APK**, um arquivo que se instala no aparelho. Para publicar na Google Play, o formato é o *app bundle* (`flutter build appbundle`).',
          'O instalável guarda o código **de quando foi gerado**. Mudou o código depois, o APK continua com a versão antiga até ser gerado de novo.',
        ],
        exemplo: `$ flutter build apk
Running Gradle task 'assembleRelease'...    41,6s
✓ Built build/app/outputs/flutter-apk/app-release.apk (18.1MB)`,
        exemploComo: 'texto',
        marcas: ['depuração', 'release', 'APK', 'flutter build apk'],
      },
      {
        id: 'emulador-e-aparelho',
        titulo: 'Emulador e aparelho físico',
        resumo: 'O celular de mentira do computador, e o de verdade pelo cabo.',
        explicacao: [
          'O **emulador** é um celular Android de mentira rodando no computador — vem com o Android Studio. O **aparelho físico** é o seu celular, ligado no computador pelo cabo USB com a **depuração USB** ligada nas opções de desenvolvedor dele.',
          '`flutter devices` lista os aparelhos que o Flutter enxerga. Com o APK gerado, `flutter install` instala no aparelho escolhido, e o aplicativo aparece na tela inicial com o ícone dele — como qualquer outro.',
          'O emulador é ótimo para escrever; o aparelho físico mostra o que o emulador esconde: o dedo de verdade, o tamanho de verdade, a internet de verdade caindo.',
        ],
        exemplo: `$ flutter devices
Found 1 connected device:
  sdk gphone64 x86 64 (mobile) • emulator-5554 • android-x64 • Android 15 (API 35) (emulator)

$ flutter install
Installing app-release.apk to sdk gphone64 x86 64...
Installing build/app/outputs/flutter-apk/app-release.apk...    2,8s`,
        exemploComo: 'texto',
        marcas: ['emulador', 'depuração USB', 'flutter devices', 'flutter install'],
      },
      {
        id: 'aplicativo-completo',
        titulo: 'O aplicativo de três telas',
        resumo: 'Planejar as telas, guardar o que importa e apresentar.',
        explicacao: [
          'O requisito 7 pede um aplicativo com **pelo menos três telas** e **persistência de dados**. Antes do código, vale desenhar no papel quais são as telas, o que cada uma mostra e como se vai de uma para a outra — o mapa de telas da CC-FE007, agora no celular.',
          'Persistência é o que sobrevive a fechar: no laboratório, quem vai a qual atividade. Escolha o que a pessoa ficaria brava de perder.',
          'Na apresentação ao examinador, mostre o aplicativo instalado rodando, percorra as três telas, feche e abra de novo para provar que o dado ficou, e explique uma decisão sua — por que aquele widget, por que guardar aquilo.',
        ],
        marcas: ['três telas', 'persistência', 'apresentação'],
      },
    ],
  },
];

const cap = (id: string) => {
  const c = CAPITULOS.find(x => x.id === id);
  if (!c) throw new Error(`Capítulo de Flutter inexistente: ${id}`);
  return c.topicos;
};

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: import('../labs/metasDaCcMb002').LicaoDaCcMb002; verificacoes: string[] }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DE_FLUTTER[`m${n}-teoria`], perguntas: 4, titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'flutter', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: lab.verificacoes },
  ],
});

export const MODULOS_DE_FLUTTER: ModuloDeVereda[] = [
  modulo('primeiro', 1, 'Linguagem e framework', 'O Dart, o Flutter, e o mesmo código no Android e no iPhone.',
    { titulo: 'Dart, Flutter e as plataformas', resumo: 'A língua, o kit de peças, e a compilação para cada aparelho.' },
    { titulo: 'O primeiro aplicativo', resumo: 'Mudar o título e o texto, escrever no console e rodar nos dois aparelhos.', licao: 'primeiro', verificacoes: ['tituloDoClube', 'boasVindas', 'printNoConsole', 'doisAparelhos'] }),
  modulo('arvore', 2, 'Widgets e a árvore', 'Tudo na tela é widget, e os widgets formam uma árvore.',
    { titulo: 'Widget e árvore de widgets', resumo: 'O que é um widget, como eles se encaixam, e o seu primeiro.' },
    { titulo: 'A árvore da ficha', resumo: 'Montar a árvore, tirar um widget seu e ver tudo no inspetor.', licao: 'arvore', verificacoes: ['centroComColuna', 'tresNaColuna', 'widgetProprio', 'abriuInspetor'] }),
  modulo('layout', 3, 'Vertical e horizontal', 'Column, Row e o espaço entre as coisas.',
    { titulo: 'Coluna, linha e espaço', resumo: 'Os dois eixos, o Expanded, e uma linha por item dos dados.' },
    { titulo: 'O quadro das unidades', resumo: 'Um cartão por unidade, com ícone, nome, conselheiro e pontos.', licao: 'layout', verificacoes: ['umCartaoPorUnidade', 'nomeSobreConselheiro', 'pontosNaPonta'] }),
  modulo('estado', 4, 'Com estado e sem estado', 'O que muda na tela, e quem avisa que mudou.',
    { titulo: 'Estado e setState', resumo: 'Sem estado, com estado, e onde o estado mora.' },
    { titulo: 'O placar da gincana', resumo: 'O botão que não mudava a tela, o Zerar e o título sem estado.', licao: 'estado', verificacoes: ['tocarMuda', 'comEstado', 'zerar', 'tituloSemEstado'] }),
  modulo('ciclo', 5, 'O ciclo de vida', 'initState, build e dispose, na ordem.',
    { titulo: 'O ciclo de vida da tela', resumo: 'Começar uma vez, desenhar muitas, desligar ao sair.' },
    { titulo: 'O cronômetro da prova', resumo: 'O temporizador no lugar certo, e desligado quando a tela sai.', licao: 'ciclo', verificacoes: ['umPorSegundo', 'paraAoDesligar', 'cicloNoConsole'] }),
  modulo('navegacao', 6, 'Navegar entre telas', 'A pilha de telas, e os dados que vão e voltam.',
    { titulo: 'Navigator e dados entre telas', resumo: 'push, pop, o construtor e o resultado.' },
    { titulo: 'As especialidades do semestre', resumo: 'Abrir o detalhe da tocada, voltar e marcar a concluída.', licao: 'navegacao', verificacoes: ['abreODetalhe', 'mostraOQueTocou', 'volta', 'devolveResultado'] }),
  modulo('lista', 7, 'Listas, retrato e paisagem', 'A lista que rola, e a tela que se arruma deitada.',
    { titulo: 'Lista rolável e orientação', resumo: 'ListView.builder, o Expanded na coluna, e o aparelho deitado.' },
    { titulo: 'Os membros do clube', resumo: 'Consertar o erro, montar sob demanda e virar grade deitado.', licao: 'lista', verificacoes: ['semEstouro', 'todosOsMembros', 'sobDemanda', 'gradeDeitado'] }),
  modulo('api', 8, 'Consumir uma API', 'Pacotes, async e await, e o indicador de carregamento.',
    { titulo: 'Pacotes, espera e API', resumo: 'O pubspec.yaml, o Future e o http.get com try.' },
    { titulo: 'Os feriados do ano', resumo: 'Buscar na BrasilAPI mostrando o carregamento, com e sem rede.', licao: 'api', verificacoes: ['pacoteDeclarado', 'mostraCarregando', 'mostraFeriados', 'semRede'] }),
  modulo('disco', 9, 'Guardar no aparelho', 'O que sobrevive a fechar o aplicativo.',
    { titulo: 'Memória, disco e shared_preferences', resumo: 'Por que a variável some, e como gravar e ler.' },
    { titulo: 'A ficha que não se perde', resumo: 'Gravar o nome e a chave, e lê-los ao abrir de novo.', licao: 'disco', verificacoes: ['pacoteDeclarado', 'grava', 'nomeVolta', 'chaveVolta'] }),
  modulo('instalavel', 10, 'O aplicativo instalado', 'O instalável, o emulador e o aplicativo de três telas.',
    { titulo: 'Instalável e projeto completo', resumo: 'Depuração e release, emulador e aparelho, e o que apresentar.' },
    { titulo: 'O aplicativo do clube', resumo: 'Terceira tela, persistência, APK e instalação no emulador.', licao: 'instalavel', verificacoes: ['tresTelas', 'participacaoGuardada', 'apkGerado', 'instaladoEAberto'] }),
];
