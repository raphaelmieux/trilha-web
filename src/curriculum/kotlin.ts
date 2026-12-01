/*
 * A vereda CC-MB003 Kotlin.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * Da CC-MB002. Quem chega aqui já fez um aplicativo em Flutter: sabe o que é
 * widget, estado, lista e permissão de guardar no aparelho. A vereda faz o
 * mesmo caminho sem camada nenhuma no meio — o Kotlin conversando direto com
 * o Android —, e é por isso que o requisito 3 pede comparar os dois.
 *
 * ── O motor ──────────────────────────────────────────────────────────────
 * O console roda no simulador de Kotlin (`kotlinSimulado.ts`), conferido
 * contra o `kotlinc` 2.0.21 no CI. O Android e o Compose estão escritos em
 * Kotlin por cima (`bibliotecasAndroid.ts`), e um hospedeiro faz o que o
 * Android faz na parte que a vereda ensina: o processo, a atividade e o ciclo
 * dela, a composição que guarda o `remember`, o pacote salvo, o `ViewModel`,
 * a permissão, a câmera e o sensor (`appAndroid.ts`). O CI compila cada
 * exemplo e cada solução de referência num projeto Android de verdade.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * O Kotlin primeiro, porque nada se escreve sem ele. Depois a ordem do
 * documento, com cada definição no módulo em que ela faz sentido: a máquina
 * virtual, a atividade e o manifesto com o projeto e o emulador (2.1 a 2.3
 * e 4.1); a interface nativa (4.2) e o estado dela; o ciclo de vida com a
 * preservação dos dados (2.5 e 5); a permissão com a câmera (2.4 e 4.3); o
 * sensor e o armazenamento (4.4); a comparação com o multiplataforma (3), que
 * só se faz depois de ter feito o nativo; e o aplicativo (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_KOTLIN } from './questoesDeKotlin';

/* O começo de toda atividade dos exemplos: o pacote e o que se importa. */
const IMPORTS = `package br.clube.app

import android.os.Bundle
import android.util.Log
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp`;

/** Uma atividade que só desenha `Tela()`. */
const comTela = (tela: string) => `${IMPORTS}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Tela() }
    }
}

${tela}`;

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'kotlin',
    topicos: [
      {
        id: 'kotlin-e-android',
        titulo: 'O Kotlin e o Android',
        resumo: 'A linguagem que o Android escolheu, e o primeiro programa.',
        explicacao: [
          'O **Kotlin** é a linguagem que o Google recomenda para escrever aplicativos de Android desde 2019. Ele foi criado pela JetBrains, a empresa que faz o Android Studio por baixo.',
          'Na CC-MB002, o Dart era a língua e o Flutter desenhava a tela por cima do Android. Aqui não há camada no meio: o Kotlin chama o Android direto, e é isso que se chama **aplicativo nativo**.',
          'O programa de console começa por uma função `main`, como no Dart. A palavra `fun` declara função, e o `println` escreve uma linha. Não há ponto e vírgula no fim da linha.',
        ],
        exemplo: `fun main() {
    println("Olá, Clube Pioneiros!")
    println("O Kotlin roda direto no Android.")
}`,
        exemploComo: 'kotlin',
        exemploSaida: 'Olá, Clube Pioneiros!\nO Kotlin roda direto no Android.',
        marcas: ['Kotlin', 'nativo', 'fun main', 'println'],
      },
      {
        id: 'val-e-var',
        titulo: 'val, var e os tipos',
        resumo: 'O que não muda, o que muda, e o tipo que o Kotlin descobre sozinho.',
        explicacao: [
          '`val` cria um nome que **não muda** depois de criado — é o `final` do Dart. `var` cria um que pode mudar. Use `val` sempre que puder: o que não muda não erra.',
          'O tipo vem **depois** do nome, com dois-pontos: `val idade: Int = 12`. Quase sempre dá para não escrever: o Kotlin descobre pelo valor (`val idade = 12` já é `Int`).',
          'Os tipos começam com maiúscula: `Int`, `Double`, `String`, `Boolean`. Dentro de um texto, `$nome` põe o valor de uma variável, e `${conta}` o de uma conta.',
          'Como no Dart, o compilador confere tudo **antes** de rodar. Com um erro, nenhuma linha roda — nem as que vêm antes dele.',
        ],
        exemplo: `fun main() {
    val nome = "Davi"
    var pontos = 10
    println("$nome tem $pontos pontos")
    pontos = pontos + 5
    nome = "Bia"
}`,
        exemploComo: 'kotlin',
        exemploSaida: 'clube.kt:6:5: error: \'val\' cannot be reassigned.',
        atencao: 'O println da linha 4 não apareceu: com o erro da linha 6, o programa nem chega a rodar.',
        marcas: ['val', 'var', 'Int', 'String', 'modelo de texto'],
      },
      {
        id: 'nulo-seguro',
        titulo: 'O nulo, conferido antes',
        resumo: 'String e String? são tipos diferentes, e o compilador cobra a diferença.',
        explicacao: [
          'Um tipo sem `?` **nunca** é nulo: o compilador recusa `val nome: String = null`. Com `?`, ele aceita nulo — e cobra que você trate antes de usar.',
          '`?.` só continua se o valor não for nulo; se for, a conta inteira vira nulo. `?:` (o elvis) diz o que usar quando der nulo. Juntos: `nome?.length ?: 0`.',
          'O `!!` diz ao compilador "confie em mim, não é nulo". Quando é, o programa cai com `NullPointerException`. Ele existe, e quase sempre é o atalho errado.',
          'O `readlnOrNull()` lê uma linha do teclado e devolve `String?`: quando a entrada acaba, vem nulo.',
        ],
        exemplo: `fun main() {
    val apelido: String? = null
    println(apelido?.uppercase() ?: "sem apelido")
    val nome: String? = "Bia"
    println(nome?.uppercase() ?: "sem nome")
    println(nome?.length ?: 0)
}`,
        exemploComo: 'kotlin',
        exemploSaida: 'sem apelido\nBIA\n3',
        marcas: ['String?', '?.', '?:', '!!', 'readlnOrNull'],
      },
      {
        id: 'data-class-e-when',
        titulo: 'data class e when',
        resumo: 'A classe de dados pronta, e a escolha entre muitos casos.',
        explicacao: [
          'Uma `data class` é uma classe feita para guardar dados. Ela ganha de graça o `toString` (que escreve os campos), o `equals` (que compara pelos campos) e o `copy` (que copia mudando um campo).',
          'Os campos vão direto entre parênteses: `data class Unidade(val nome: String, val pontos: Int)` já é a classe inteira.',
          'O `when` escolhe entre vários casos, e é uma **expressão**: dá um valor, que se guarda numa variável. Sem argumento, cada ramo é uma condição; o primeiro verdadeiro vence, e o `else` pega o resto.',
        ],
        exemplo: `data class Unidade(val nome: String, val pontos: Int)

fun main() {
    val aguia = Unidade("Águia", 120)
    println(aguia)
    val medalha = when {
        aguia.pontos >= 110 -> "Ouro"
        aguia.pontos >= 100 -> "Prata"
        else -> "Bronze"
    }
    println(medalha)
    println(aguia.copy(pontos = 90))
}`,
        exemploComo: 'kotlin',
        exemploSaida: 'Unidade(nome=Águia, pontos=120)\nOuro\nUnidade(nome=Águia, pontos=90)',
        marcas: ['data class', 'toString', 'copy', 'when', 'else'],
      },
      {
        id: 'listas-e-lambdas',
        titulo: 'Listas e funções anônimas',
        resumo: 'listOf, for e as funções que recebem uma função.',
        explicacao: [
          '`listOf(...)` cria uma lista que não muda; `mutableListOf(...)` cria uma que aceita `add` e `remove`. O `for (u in lista)` passa por cada item.',
          'Funções como `filter`, `map` e `find` recebem uma **função anônima** entre chaves. Quando ela tem um parâmetro só, ele se chama `it`.',
          'Quando a função anônima é o último argumento, ela sai dos parênteses: `lista.filter { it.pontos > 100 }`. É desse jeito que o Compose inteiro é escrito, e por isso vale reconhecer.',
        ],
        exemplo: `data class Unidade(val nome: String, val pontos: Int)

fun main() {
    val unidades = listOf(Unidade("Águia", 120), Unidade("Falcão", 95), Unidade("Tucano", 110))
    for (u in unidades) println(u.nome)
    println(unidades.filter { it.pontos > 100 }.map { it.nome })
    println(unidades.find { it.nome == "Arara" }?.pontos ?: "não achou")
}`,
        exemploComo: 'kotlin',
        exemploSaida: 'Águia\nFalcão\nTucano\n[Águia, Tucano]\nnão achou',
        marcas: ['listOf', 'for', 'filter', 'map', 'find', 'it'],
      },
    ],
  },
  {
    id: 'projeto',
    topicos: [
      {
        id: 'maquina-virtual',
        titulo: 'A máquina virtual Java',
        resumo: 'Um computador de mentira que roda o mesmo código em qualquer computador.',
        explicacao: [
          'O compilador do Kotlin não gera código de máquina do seu processador. Ele gera **bytecode**: instruções para uma máquina que não existe de verdade, a **máquina virtual Java** (JVM).',
          'A JVM é um programa que roda esse bytecode. Como existe uma JVM para Windows, Linux e Mac, o mesmo bytecode roda nos três. É por isso que o console da lição anterior virou um `.jar` e rodou com `java -jar`.',
          'O Android não usa a JVM, mas a ideia é a mesma: o bytecode passa por uma ferramenta chamada `d8`, vira **DEX**, e quem roda é o **ART** (Android Runtime), a máquina virtual do Android.',
          'Ter uma máquina virtual no meio é o que deixa o Kotlin usar as bibliotecas escritas em Java — o Android inteiro foi escrito assim, e conversa com o seu código sem tradução.',
        ],
        exemplo: `Clube.kt ── kotlinc ──► Clube.class (bytecode)
                                  │
            no computador ◄───────┤──────► no Android
         java -jar (JVM)          │      d8 ──► classes.dex
                                  │      ART roda o DEX`,
        exemploComo: 'texto',
        marcas: ['JVM', 'bytecode', 'DEX', 'ART', 'máquina virtual'],
      },
      {
        id: 'projeto-android',
        titulo: 'O projeto do Android Studio',
        resumo: 'Onde mora cada coisa: o manifesto, o código e o Gradle.',
        explicacao: [
          'O **Android Studio** cria o projeto pelo assistente **New Project**. O modelo **Empty Activity** já traz uma atividade com uma tela em Compose.',
          'O **Package name** é o nome do aplicativo no mundo, escrito como um endereço ao contrário: `br.clube.app`. Ele não pode mudar depois de publicado, e o código mora numa pasta com esse nome.',
          'O **Minimum SDK** é a versão mais antiga do Android em que o app roda. Mais antiga alcança mais aparelhos, e deixa de usar o que veio depois.',
          'O **Gradle** é quem compila e monta o instalável. O `build.gradle.kts` do módulo diz o pacote (`applicationId`), as versões do Android e as bibliotecas que o app usa.',
        ],
        exemplo: `Clube/
└── app/
    ├── build.gradle.kts           ← pacote, versões e bibliotecas
    └── src/main/
        ├── AndroidManifest.xml    ← o que o Android precisa saber
        └── java/br/clube/app/
            └── MainActivity.kt    ← a primeira tela`,
        exemploComo: 'texto',
        marcas: ['Android Studio', 'Empty Activity', 'Package name', 'Minimum SDK', 'Gradle'],
      },
      {
        id: 'atividade',
        titulo: 'A atividade',
        resumo: 'Uma tela do app, e a porta por onde o Android entra.',
        explicacao: [
          'Uma **atividade** (`Activity`) é uma tela do aplicativo que o Android sabe abrir. Ela é uma classe: a `MainActivity` estende `ComponentActivity`, que é a atividade pronta para Compose.',
          'O Android não chama um `main`. Ele cria a atividade e chama o `onCreate` dela, e é ali que o app diz o que desenhar, com `setContent { ... }`.',
          'O `super.onCreate(savedInstanceState)` vem primeiro: ele faz a parte do Android. Esquecê-lo derruba o app na hora.',
          'O `Log.d("Clube", "texto")` escreve no **Logcat**, que é o console do Android. O primeiro texto é a **tag**, por onde se filtra.',
        ],
        exemplo: `${IMPORTS}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Log.d("Clube", "A atividade foi criada")
        setContent {
            Text("Olá, desbravador!")
        }
    }
}`,
        exemploComo: 'android',
        exemploTela: ['Olá, desbravador!'],
        marcas: ['atividade', 'Activity', 'onCreate', 'setContent', 'Logcat'],
      },
      {
        id: 'manifesto',
        titulo: 'O manifesto do aplicativo',
        resumo: 'O arquivo que apresenta o app ao Android.',
        explicacao: [
          'O **manifesto** (`AndroidManifest.xml`) é o que o Android lê antes de abrir qualquer coisa. Ele diz o nome do app, quais atividades existem e o que o app pede para usar.',
          'O `android:label` da tag `<application>` é o nome embaixo do ícone.',
          'Cada atividade tem uma tag `<activity>`. A que tem o **filtro** com `MAIN` e `LAUNCHER` é a que abre quando se toca no ícone. Sem nenhuma assim, o app instala e não tem por onde entrar.',
          'As permissões ficam em `<uses-permission>`, fora da `<application>`. Sem a linha no manifesto, o Android nem pergunta à pessoa: a resposta é não.',
        ],
        exemplo: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.CAMERA" />

    <application android:label="Clube Pioneiros">
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`,
        exemploComo: 'texto',
        marcas: ['manifesto', 'AndroidManifest.xml', 'android:label', 'LAUNCHER', 'uses-permission'],
      },
      {
        id: 'emulador',
        titulo: 'O emulador e o Run',
        resumo: 'Um celular de mentira no computador, e o botão que instala nele.',
        explicacao: [
          'O **emulador** é um celular Android rodando dentro do computador. Ele se cria no **Device Manager**: escolhe-se um aparelho (o tamanho da tela) e uma imagem do sistema (a versão do Android).',
          'O botão **Run** compila o projeto, gera o instalável, instala no aparelho escolhido e abre a atividade de entrada. Com erro de compilação, nada é instalado: o erro aparece na aba **Build**.',
          'O emulador tem os botões de qualquer Android: voltar, início, girar. E tem os **controles estendidos**, que fingem o que o computador não tem — a luz que o sensor lê, a localização, a câmera.',
        ],
        marcas: ['emulador', 'Device Manager', 'Run', 'Build'],
      },
    ],
  },
  {
    id: 'interface',
    topicos: [
      {
        id: 'compose',
        titulo: 'Interface com componentes nativos',
        resumo: 'Funções que descrevem a tela, com as peças do próprio Android.',
        explicacao: [
          'O **Jetpack Compose** é o jeito atual de fazer telas no Android. Uma tela é uma função marcada com `@Composable` que descreve o que aparece — como o `build` de um widget no Flutter.',
          'Os componentes — `Text`, `Button`, `Card`, `TextField` — são os do **Material 3**, o padrão de desenho do próprio Android. São nativos: é a mesma peça que o sistema usa nas telas dele.',
          'Uma função `@Composable` só pode ser chamada de dentro de outra `@Composable` (ou do `setContent`). Chamar `Text` dentro do `onCreate`, fora do `setContent`, é erro de compilação.',
        ],
        exemplo: comTela(`@Composable
fun Tela() {
    Column(modifier = Modifier.padding(16.dp)) {
        Text("Clube Pioneiros", fontSize = 24.sp)
        Text("Reunião no sábado, às 9h")
        Button(onClick = { }) { Text("Confirmar presença") }
    }
}`),
        exemploComo: 'android',
        exemploTela: ['Clube Pioneiros', 'Reunião no sábado, às 9h', 'Confirmar presença'],
        marcas: ['Compose', '@Composable', 'Material 3', 'Text', 'Button'],
      },
      {
        id: 'coluna-linha-caixa',
        titulo: 'Column, Row e Box',
        resumo: 'Um embaixo do outro, um ao lado do outro, um por cima do outro.',
        explicacao: [
          '`Column` empilha de cima para baixo; `Row` põe lado a lado; `Box` sobrepõe. São os mesmos dois eixos do Flutter, com os mesmos nomes de ideia.',
          'O `Arrangement` diz como distribuir no eixo principal (`spacedBy(8.dp)` deixa 8 de espaço entre cada um), e o `Alignment` diz como alinhar no outro eixo.',
          'Em Compose, o conteúdo vai entre chaves, como uma função anônima no fim — e não numa lista de `children`.',
        ],
        exemplo: comTela(`@Composable
fun Tela() {
    Column(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.padding(16.dp)) {
        Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
            Text("Águia")
            Text("120 pts")
        }
        Row(horizontalArrangement = Arrangement.SpaceBetween, modifier = Modifier.fillMaxWidth()) {
            Text("Falcão")
            Text("95 pts")
        }
    }
}`),
        exemploComo: 'android',
        exemploTela: ['Águia', '120 pts', 'Falcão', '95 pts'],
        marcas: ['Column', 'Row', 'Box', 'Arrangement', 'Alignment'],
      },
      {
        id: 'modifier',
        titulo: 'O Modifier',
        resumo: 'Tamanho, espaço, fundo e toque, encadeados na ordem.',
        explicacao: [
          'O `Modifier` muda como um componente ocupa o espaço: `padding`, `fillMaxWidth`, `size`, `background`, `clickable`. Cada um devolve um novo `Modifier`, e eles se encadeiam com ponto.',
          'A **ordem conta**: `Modifier.padding(16.dp).background(cor)` deixa o espaço de fora sem cor; `Modifier.background(cor).padding(16.dp)` pinta o espaço também.',
          'Todo componente bem escrito recebe um `modifier` como parâmetro, para quem o usa poder arrumá-lo de fora.',
        ],
        marcas: ['Modifier', 'padding', 'fillMaxWidth', 'dp', 'ordem'],
      },
      {
        id: 'scaffold',
        titulo: 'Scaffold e a barra do alto',
        resumo: 'O esqueleto de uma tela do Android.',
        explicacao: [
          'O `Scaffold` arruma as partes de uma tela: a barra do alto (`topBar`), a de baixo, o botão flutuante e o conteúdo do meio.',
          'O conteúdo recebe um `padding` do Scaffold: é o espaço que as barras ocupam. Esquecer de usá-lo deixa o começo da lista escondido atrás da barra.',
          'A `TopAppBar` do Material 3 ainda é marcada como experimental. Quem a usa escreve `@OptIn(ExperimentalMaterial3Api::class)` em cima da função — é o aviso de que ela ainda pode mudar.',
        ],
        exemplo: `${IMPORTS}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent { Tela() }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Tela() {
    Scaffold(topBar = { TopAppBar(title = { Text("Unidades") }) }) { padding ->
        Text("O quadro vai aqui.", modifier = Modifier.padding(padding))
    }
}`,
        exemploComo: 'android',
        exemploTela: ['Unidades', 'O quadro vai aqui.'],
        marcas: ['Scaffold', 'TopAppBar', 'topBar', '@OptIn'],
      },
      {
        id: 'lista-e-cartao',
        titulo: 'LazyColumn e Card',
        resumo: 'A lista que rola, montada a partir dos dados.',
        explicacao: [
          'A `Column` desenha tudo de uma vez. A `LazyColumn` desenha só o que cabe na tela e rola — é o `ListView.builder` do Flutter.',
          'Dentro dela, `items(lista) { u -> ... }` desenha uma vez para cada item. Monte a tela a partir da lista, e não escrevendo cada cartão: a lista muda, e a tela acompanha.',
          'O `Card` é a caixa com cantos arredondados e sombra do Material 3, para agrupar o que é de um item só.',
        ],
        exemplo: comTela(`data class Unidade(val nome: String, val pontos: Int)

val unidades = listOf(Unidade("Águia", 120), Unidade("Falcão", 95))

@Composable
fun Tela() {
    LazyColumn {
        items(unidades) { u ->
            Card(modifier = Modifier.fillMaxWidth().padding(8.dp)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(u.nome)
                    Text("\${u.pontos} pts")
                }
            }
        }
    }
}`),
        exemploComo: 'android',
        exemploTela: ['Águia', '120 pts', 'Falcão', '95 pts'],
        marcas: ['LazyColumn', 'items', 'Card', 'rolar'],
      },
    ],
  },
  {
    id: 'estado',
    topicos: [
      {
        id: 'recomposicao',
        titulo: 'Estado e recomposição',
        resumo: 'A tela é redesenhada quando um estado muda — e só então.',
        explicacao: [
          'Desenhar de novo, em Compose, se chama **recomposição**: a função `@Composable` roda outra vez e a tela passa a mostrar o novo resultado.',
          'O Compose só recompõe quando um **estado** que a função lê muda. Um estado se cria com `mutableStateOf(valor)`. Uma variável comum muda e ninguém fica sabendo — a tela continua com o número velho.',
          'Com `var n by remember { mutableStateOf(0) }`, ler `n` lê o estado e `n++` o muda, e a mudança chama a recomposição. Toque no botão do exemplo.',
        ],
        exemplo: comTela(`@Composable
fun Tela() {
    var presentes by remember { mutableStateOf(0) }
    Column(modifier = Modifier.padding(16.dp)) {
        Text("Presentes: $presentes")
        Button(onClick = { presentes++ }) { Text("Chegou mais um") }
    }
}`),
        exemploComo: 'android',
        exemploTela: ['Presentes: 0', 'Chegou mais um'],
        marcas: ['estado', 'recomposição', 'mutableStateOf', 'by'],
      },
      {
        id: 'remember',
        titulo: 'remember',
        resumo: 'Lembrar o estado de uma recomposição para a outra.',
        explicacao: [
          'Como a função roda de novo a cada recomposição, um `mutableStateOf(0)` solto seria criado outra vez — e voltaria a 0 a cada toque.',
          'O `remember { ... }` guarda o valor na primeira vez e devolve o mesmo nas seguintes. Quem guarda é a composição, pelo **lugar** da chamada na tela, e não pelo nome da variável.',
          'O que o `remember` lembra vive enquanto aquele pedaço da tela existir. Saiu da tela (um `if` deixou de desenhá-lo), esqueceu.',
        ],
        marcas: ['remember', 'composição', 'lugar da chamada'],
      },
      {
        id: 'elevar-o-estado',
        titulo: 'Elevar o estado',
        resumo: 'Guardar em cima o que mais de um pedaço da tela precisa ver.',
        explicacao: [
          'Se cada linha de uma lista guarda a própria marca, um botão "Limpar" fora da lista não alcança nenhuma. A saída é **elevar o estado**: guardá-lo no pai, e mandar para baixo o valor e o que fazer quando mudar.',
          'O componente de baixo fica **sem estado**: recebe `marcado` e `aoMarcar`, e só desenha. O de cima decide.',
          'Para uma lista que muda, há `mutableStateListOf()`: uma lista em que `add`, `remove` e `clear` também chamam a recomposição.',
        ],
        exemplo: comTela(`@Composable
fun Linha(nome: String, marcado: Boolean, aoMarcar: (Boolean) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Checkbox(checked = marcado, onCheckedChange = aoMarcar)
        Text(nome)
    }
}

@Composable
fun Tela() {
    val marcados = remember { mutableStateListOf<String>() }
    Column {
        Text("Presentes: \${marcados.size}")
        for (nome in listOf("Ana", "Bia")) {
            Linha(nome, nome in marcados) { if (it) marcados.add(nome) else marcados.remove(nome) }
        }
        Button(onClick = { marcados.clear() }) { Text("Limpar") }
    }
}`),
        exemploComo: 'android',
        exemploTela: ['Presentes: 0', 'Ana', 'Bia', 'Limpar'],
        marcas: ['elevar o estado', 'sem estado', 'mutableStateListOf'],
      },
      {
        id: 'chave',
        titulo: 'A chave da lista',
        resumo: 'O estado de uma linha fica com o item, e não com a posição.',
        explicacao: [
          'Numa `LazyColumn`, o `remember` de cada linha é guardado pela **posição**. Tirando o primeiro item, o segundo passa a ocupar o lugar dele — e herda o estado que era do primeiro.',
          'A **chave** liga o estado ao item: `items(lista, key = { it.id }) { ... }`. Com ela, a marca de quem saiu vai embora, e as dos outros ficam com eles.',
          'A chave precisa ser única e não mudar: um código, um nome que não se repete. A posição não serve, porque é ela que muda.',
        ],
        marcas: ['key', 'chave', 'posição'],
      },
    ],
  },
  {
    id: 'ciclo',
    topicos: [
      {
        id: 'ciclo-de-vida',
        titulo: 'O ciclo de vida de uma atividade',
        resumo: 'Os seis momentos em que o Android avisa a atividade.',
        explicacao: [
          'Uma atividade passa por estados: é **criada**, fica **visível**, fica **em primeiro plano**, e depois volta pelos mesmos passos. Em cada passagem o Android chama um método.',
          '`onCreate` (criou), `onStart` (ficou visível), `onResume` (está na frente, recebendo toques). Na volta: `onPause` (deixou de estar na frente), `onStop` (não está mais visível), `onDestroy` (vai ser destruída).',
          'Ir para a tela inicial passa por `onPause` e `onStop`, e a atividade continua viva. Voltar passa por `onRestart`, `onStart` e `onResume`. O botão voltar vai até o `onDestroy`.',
          'Cada método sobrescrito chama o `super` primeiro: o Android faz a parte dele ali.',
        ],
        exemplo: `criada ──onCreate──► ──onStart──► visível ──onResume──► na frente
                                                                │
destruída ◄─onDestroy── ◄─onStop── fora da tela ◄─onPause───────┘`,
        exemploComo: 'texto',
        marcas: ['ciclo de vida', 'onCreate', 'onStart', 'onResume', 'onPause', 'onStop', 'onDestroy'],
      },
      {
        id: 'girar-recria',
        titulo: 'Girar o aparelho recria a atividade',
        resumo: 'E o que estava no remember vai embora junto.',
        explicacao: [
          'Girar o aparelho muda a **configuração** (a tela fica mais larga que alta). O Android responde destruindo a atividade e criando outra: os seis métodos passam, um atrás do outro.',
          'A composição nasce de novo com a atividade nova. O `remember` guardava o valor nela — então o valor some. Digite no campo do exemplo e gire: o de cima esvazia.',
          'O `rememberSaveable` guarda o valor também no **pacote salvo** (`Bundle`) que o Android entrega à atividade nova. Digite no de baixo e gire: ele fica.',
        ],
        exemplo: comTela(`@Composable
fun Tela() {
    var lembrado by remember { mutableStateOf("") }
    var salvo by rememberSaveable { mutableStateOf("") }
    Column(modifier = Modifier.padding(16.dp)) {
        OutlinedTextField(value = lembrado, onValueChange = { lembrado = it }, label = { Text("Com remember") })
        OutlinedTextField(value = salvo, onValueChange = { salvo = it }, label = { Text("Com rememberSaveable") })
    }
}`),
        exemploComo: 'android',
        exemploTela: ['Com remember', 'Com rememberSaveable'],
        marcas: ['configuração', 'girar', 'rememberSaveable', 'Bundle'],
      },
      {
        id: 'viewmodel',
        titulo: 'O ViewModel',
        resumo: 'O que é da tela, guardado fora da atividade.',
        explicacao: [
          'O pacote salvo é pequeno e só aceita o que o Android sabe guardar: números, textos, listas simples. Uma lista de estado ou uma classe sua não cabem — o app cai ao girar.',
          'O `ViewModel` é uma classe que o Android guarda **fora** da atividade. Girar destrói a atividade e mantém o ViewModel: a tela nova recebe o mesmo, com os dados dentro.',
          'Na tela, ele vem de `viewModel()`. Quando a atividade termina de vez — o voltar, ou tirar o app dos recentes —, o ViewModel é descartado, e o `onCleared` dele é chamado.',
        ],
        marcas: ['ViewModel', 'viewModel()', 'onCleared'],
      },
      {
        id: 'morte-do-processo',
        titulo: 'Quando o sistema encerra o app',
        resumo: 'Em segundo plano, o app pode morrer sem aviso.',
        explicacao: [
          'Com o app em segundo plano, o Android pode encerrar o **processo** inteiro para liberar memória para o que está na frente. Nenhum método é chamado: o app simplesmente deixa de existir.',
          'Quando a pessoa volta, o Android cria a atividade de novo e entrega o pacote salvo. O `rememberSaveable` volta. O `ViewModel` não: ele morava no processo que morreu.',
          'O que tem de sobreviver a tudo — inclusive a fechar o app — vai para o **disco**. A regra: o que se perde ao girar é bug; o que se perde ao fechar pode ser escolha.',
        ],
        exemplo: `                        girar   encerrado em 2º plano   fechar o app
remember                  some          some                some
rememberSaveable          fica          fica                some
ViewModel                 fica          some                some
disco (SharedPreferences) fica          fica                fica`,
        exemploComo: 'texto',
        marcas: ['processo', 'segundo plano', 'pacote salvo', 'disco'],
      },
    ],
  },
  {
    id: 'permissao',
    topicos: [
      {
        id: 'permissao',
        titulo: 'Permissão',
        resumo: 'O app pede; a pessoa decide.',
        explicacao: [
          'Uma **permissão** é a autorização para o app usar algo que é da pessoa: a câmera, o microfone, a localização, os contatos.',
          'As permissões **perigosas** — as que mexem com a privacidade — se pedem em duas partes: a linha `<uses-permission>` no manifesto, e o pedido **na hora de usar**, que abre a caixa do Android.',
          'A caixa tem três respostas: **Durante o uso do app**, **Apenas esta vez** e **Não permitir**. Quem decide é a pessoa, e a pessoa pode mudar de ideia depois, nas configurações do app.',
        ],
        marcas: ['permissão', 'perigosa', 'uses-permission', 'privacidade'],
      },
      {
        id: 'pedir',
        titulo: 'Pedir na hora de usar',
        resumo: 'Um lançador para o pedido, e a resposta chega depois.',
        explicacao: [
          'Em Compose, o pedido se faz com `rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { ok -> ... }`. Ele devolve um **lançador**.',
          'Chamar `lancador.launch(Manifest.permission.CAMERA)` abre a caixa. A resposta não volta ali: ela chega depois, no bloco do fim, com `ok` verdadeiro ou falso.',
          'Peça no momento em que a pessoa toca no botão que precisa da permissão — e não ao abrir o app. Assim ela entende por que está sendo perguntada.',
          'Se a permissão já foi concedida, o lançador responde sim na hora, sem caixa nenhuma.',
        ],
        marcas: ['RequestPermission', 'launch', 'resposta', 'Manifest.permission'],
      },
      {
        id: 'recusa',
        titulo: 'Tratar a recusa',
        resumo: 'O app continua funcionando, e explica antes de pedir de novo.',
        explicacao: [
          'Negar é uma resposta normal, e o app tem de continuar de pé: diga o que fica faltando sem a permissão, e deixe o resto funcionando.',
          'Depois de uma recusa, `ActivityCompat.shouldShowRequestPermissionRationale(atividade, permissão)` passa a dizer verdadeiro: é a hora de mostrar uma explicação do app antes de pedir de novo.',
          'Na segunda recusa, o Android para de mostrar a caixa: o pedido volta não na hora. Daí em diante, só as configurações do app mudam isso.',
        ],
        marcas: ['recusa', 'shouldShowRequestPermissionRationale', 'configurações'],
      },
      {
        id: 'camera',
        titulo: 'A câmera',
        resumo: 'Tirar uma foto com o aplicativo de câmera do aparelho.',
        explicacao: [
          'O jeito mais simples de tirar uma foto é pedir ao aplicativo de câmera do aparelho: `ActivityResultContracts.TakePicturePreview()`. A foto volta como um `Bitmap?` — nulo se a pessoa cancelar.',
          'Para mostrar, `Image(bitmap = foto.asImageBitmap(), contentDescription = "...")`. A descrição é o que o leitor de tela lê.',
          'A armadilha: se o manifesto **declara** a permissão da câmera e ela não foi concedida, abrir a câmera derruba o app com `SecurityException`. Quem declara tem de pedir.',
        ],
        marcas: ['TakePicturePreview', 'Bitmap', 'Image', 'SecurityException'],
      },
    ],
  },
  {
    id: 'sensor',
    topicos: [
      {
        id: 'recursos',
        titulo: 'Os recursos do aparelho',
        resumo: 'O que o celular tem que o computador não tem.',
        explicacao: [
          'Um celular tem **sensores**: de luz, de movimento (acelerômetro), de giro, de proximidade. Tem câmera, microfone, localização e um **armazenamento** que sobrevive a desligar.',
          'Cada recurso tem o seu jeito de acessar, e alguns pedem permissão. O sensor de luz não pede: ele não revela nada sobre a pessoa.',
          'No emulador, os **controles estendidos** fingem os sensores: dá para mudar a luz com um controle deslizante e ver o app reagir.',
        ],
        marcas: ['sensor', 'acelerômetro', 'armazenamento', 'controles estendidos'],
      },
      {
        id: 'sensor-de-luz',
        titulo: 'Ler o sensor de luz',
        resumo: 'O SensorManager, o ouvinte e cada leitura nova.',
        explicacao: [
          'O `SensorManager` vem de `getSystemService(SENSOR_SERVICE)`. Dele se pede o sensor: `getDefaultSensor(Sensor.TYPE_LIGHT)`.',
          'Quem quer as leituras implementa `SensorEventListener` e se registra com `registerListener`. Cada leitura nova chega em `onSensorChanged(event)`.',
          'No sensor de luz, `event.values[0]` é a luz em **lux**: perto de 0 no escuro, centenas dentro de casa, dezenas de milhares ao sol.',
        ],
        marcas: ['SensorManager', 'TYPE_LIGHT', 'SensorEventListener', 'onSensorChanged', 'lux'],
      },
      {
        id: 'registrar',
        titulo: 'Registrar e desregistrar',
        resumo: 'Escutar o sensor só enquanto a tela está na frente.',
        explicacao: [
          'Sensor ligado gasta bateria. A regra: registrar no `onResume` e desregistrar no `onPause` — o app só escuta enquanto está na frente.',
          'Registrar no `onCreate` e nunca desregistrar parece funcionar. Mas girar cria outra atividade, que registra outro ouvinte, e o da atividade velha continua lá, preso — recebendo leituras para uma tela que não existe mais.',
          'É o ciclo de vida do módulo 5 em outra roupa: cada recurso que se liga num método do ciclo se desliga no método par dele.',
        ],
        marcas: ['registerListener', 'unregisterListener', 'onResume', 'onPause', 'bateria'],
      },
      {
        id: 'shared-preferences',
        titulo: 'Guardar no aparelho',
        resumo: 'SharedPreferences: pares de nome e valor, no disco.',
        explicacao: [
          'O `SharedPreferences` guarda pares de **chave e valor** no armazenamento do aparelho. Sobrevive a girar, ao sistema encerrar o app e a fechá-lo — só some se o app for desinstalado.',
          'Abre-se com `getSharedPreferences("nome", MODE_PRIVATE)`. Lê-se com `getInt("chave", padrão)`, `getString`, `getBoolean` — o padrão é o que vem quando nada foi gravado.',
          'Grava-se pelo editor: `prefs.edit().putInt("chave", valor).apply()`. O `apply` grava sem fazer a tela esperar.',
          'É a mesma ideia do `shared_preferences` da CC-MB002 — que, por baixo, no Android, usa exatamente este.',
        ],
        marcas: ['SharedPreferences', 'getInt', 'putInt', 'apply', 'chave e valor'],
      },
    ],
  },
  {
    id: 'comparar',
    topicos: [
      {
        id: 'nativo',
        titulo: 'Desenvolvimento nativo',
        resumo: 'Um aplicativo escrito na língua do sistema.',
        explicacao: [
          'Um aplicativo **nativo** é escrito com a linguagem e as ferramentas do próprio sistema: Kotlin e o Android Studio para o Android, Swift e o Xcode para o iPhone.',
          'Ele conversa com o sistema sem intermediário: as telas usam os componentes do sistema, e cada recurso novo do sistema está disponível no dia em que sai.',
          'O preço é que cada sistema pede o seu aplicativo. O mesmo app de clube, para Android e para iPhone, são dois programas, em duas linguagens.',
        ],
        marcas: ['nativo', 'Kotlin', 'Swift', 'Android Studio', 'Xcode'],
      },
      {
        id: 'multiplataforma',
        titulo: 'Desenvolvimento multiplataforma',
        resumo: 'Um código só, para vários sistemas.',
        explicacao: [
          'Um aplicativo **multiplataforma** é escrito uma vez e roda em vários sistemas. O Flutter da CC-MB002 é um; o React Native e o Kotlin Multiplatform são outros.',
          'Cada um resolve a diferença entre os sistemas de um jeito: o Flutter desenha tudo ele mesmo; o React Native usa os componentes de cada sistema por baixo.',
          'O que o sistema tem e a ferramenta não alcança — um recurso novo, um sensor raro — chega por um **plugin**, que alguém escreve em Kotlin e em Swift.',
        ],
        marcas: ['multiplataforma', 'Flutter', 'React Native', 'plugin'],
      },
      {
        id: 'comparar',
        titulo: 'Comparando os dois',
        resumo: 'O que cada um ganha, e o que cada um paga.',
        explicacao: [
          'O nativo ganha em acesso: toda a API do sistema, os componentes do próprio sistema, as novidades no dia em que saem, e aplicativos que não levam um motor de desenho junto.',
          'O nativo paga em trabalho: para estar nos dois sistemas são dois aplicativos, duas linguagens, e as duas versões tendem a ficar diferentes com o tempo.',
          'Desconfie dos mitos: aplicativo multiplataforma usa câmera e sensores, vai para a loja como qualquer outro, e quase nunca é lento a ponto de alguém perceber.',
          'Não há resposta certa sem a pergunta: um clube que só tem tempo para manter um app, nos dois sistemas, ganha com o multiplataforma; um app que vive de um recurso que só o Android tem ganha com o nativo.',
        ],
        marcas: ['vantagens', 'desvantagens', 'mitos', 'escolha'],
      },
    ],
  },
  {
    id: 'final',
    topicos: [
      {
        id: 'planejar',
        titulo: 'Planejar o aplicativo',
        resumo: 'O que ele faz, o que ele guarda, o que sobrevive a quê.',
        explicacao: [
          'Antes do código: o que a pessoa faz no app, numa frase? No diário do acampamento, é anotar o que aconteceu e encontrar depois.',
          'Depois, para cada dado, pergunte do que ele precisa sobreviver. O texto que se está digitando, a girar. As anotações, a tudo — inclusive a fechar o app. É essa pergunta que escolhe entre `remember`, `rememberSaveable`, `ViewModel` e o disco.',
          'E o que o app pede: se precisar de permissão, ela vai no manifesto e no botão que a usa.',
        ],
        marcas: ['planejar', 'persistência', 'escolha do estado'],
      },
      {
        id: 'demonstrar',
        titulo: 'Demonstrar o aplicativo',
        resumo: 'Mostrar o app funcionando, e o que acontece quando o aparelho mexe.',
        explicacao: [
          'Na demonstração, mostre o app abrindo pelo ícone com o nome dele, faça a tarefa principal, gire o aparelho e mostre que nada se perdeu, feche e abra de novo e mostre que as anotações ficaram.',
          'Mostre o Logcat: ele é a prova do que o app fez por dentro.',
          'E explique uma decisão sua — por que guardou no disco e não no `ViewModel`, por que usou uma `LazyColumn`. É isso que mostra que o app é seu.',
        ],
        marcas: ['demonstrar', 'Logcat', 'decisão'],
      },
    ],
  },
];

const cap = (id: string) => {
  const c = CAPITULOS.find(x => x.id === id);
  if (!c) throw new Error(`Capítulo de Kotlin inexistente: ${id}`);
  return c.topicos;
};

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: import('../labs/metasDaCcMb003').LicaoDaCcMb003; verificacoes: string[] }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DE_KOTLIN[`m${n}-teoria`], perguntas: 4, titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'android', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: lab.verificacoes },
  ],
});

export const MODULOS_DE_KOTLIN: ModuloDeVereda[] = [
  modulo('kotlin', 1, 'Do Dart ao Kotlin', 'A linguagem do Android, para quem já escreve Dart.',
    { titulo: 'Kotlin para quem já escreve Dart', resumo: 'val e var, o nulo conferido, data class, when e listas.' },
    { titulo: 'O quadro da gincana', resumo: 'Consertar o que não compila, a medalha no when e a busca sem !!.', licao: 'kotlin', verificacoes: ['compila', 'dataClass', 'quadro', 'busca', 'semExclamacao'] }),
  modulo('projeto', 2, 'O projeto Android', 'A máquina virtual, a atividade, o manifesto e o emulador.',
    { titulo: 'Máquina virtual, atividade e manifesto', resumo: 'Onde o código roda, por onde o Android entra e o que ele lê antes.' },
    { titulo: 'O primeiro projeto', resumo: 'Criar pelo assistente, criar o emulador, mudar o nome e a saudação.', licao: 'projeto', verificacoes: ['criou', 'emulador', 'rotulo', 'saudacao', 'logcat'] }),
  modulo('interface', 3, 'A interface nativa', 'O Compose e os componentes do Material 3.',
    { titulo: 'Interface com componentes nativos', resumo: 'Funções que descrevem a tela, linhas, colunas, barra e lista.' },
    { titulo: 'O quadro das unidades', resumo: 'A barra, um cartão por unidade e a busca.', licao: 'interface', verificacoes: ['barra', 'cartoes', 'rola', 'busca'] }),
  modulo('estado', 4, 'O estado da tela', 'O que muda, e o que faz a tela mudar junto.',
    { titulo: 'Estado, remember e recomposição', resumo: 'Por que a variável comum não muda a tela, e onde o estado mora.' },
    { titulo: 'A chamada da unidade', resumo: 'A contagem que não mudava, o Limpar e as marcas que pulavam.', licao: 'estado', verificacoes: ['conta', 'limpar', 'saiu'] }),
  modulo('ciclo', 5, 'O ciclo de vida', 'O que acontece com a tela quando o aparelho mexe.',
    { titulo: 'Ciclo de vida e preservação dos dados', resumo: 'Os seis métodos, girar, o ViewModel e o processo encerrado.' },
    { titulo: 'A inscrição do acampamento', resumo: 'O ciclo no Logcat, e o que sobrevive a girar e a ser encerrado.', licao: 'ciclo', verificacoes: ['logs', 'nomeGira', 'nomeProcesso', 'listaGira'] }),
  modulo('permissao', 6, 'Permissões', 'Pedir, tratar a recusa e usar a câmera.',
    { titulo: 'Permissão e câmera', resumo: 'O manifesto, o pedido na hora de usar e a recusa.' },
    { titulo: 'A foto da ficha', resumo: 'O app que caía, o pedido, a recusa e a explicação.', licao: 'permissao', verificacoes: ['pedeEMostra', 'negar', 'explica'] }),
  modulo('sensor', 7, 'Os recursos do aparelho', 'Um sensor e o armazenamento.',
    { titulo: 'Sensor e armazenamento', resumo: 'O sensor de luz, quando escutá-lo, e o SharedPreferences.' },
    { titulo: 'O luxímetro da barraca', resumo: 'A leitura, o escuro, os ouvintes que vazavam e a maior leitura.', licao: 'sensor', verificacoes: ['leitura', 'escuro', 'semVazar', 'maior'] }),
  modulo('comparar', 8, 'Nativo ou multiplataforma', 'O que cada caminho ganha e o que paga.',
    { titulo: 'Nativo e multiplataforma', resumo: 'Os dois jeitos de fazer um app, e como escolher.' },
    { titulo: 'O caderno da comparação', resumo: 'Três vantagens, três desvantagens e os mitos.', licao: 'comparar', verificacoes: ['vantagens', 'desvantagens', 'mitos'] }),
  modulo('final', 9, 'O aplicativo nativo', 'Juntar tudo num aplicativo e demonstrá-lo.',
    { titulo: 'Planejar e demonstrar', resumo: 'O que o app guarda, e o que mostrar ao examinador.' },
    { titulo: 'O diário do acampamento', resumo: 'Um aplicativo inteiro, que guarda as anotações no aparelho.', licao: 'final', verificacoes: ['nome', 'anota', 'contagem', 'vazia', 'guarda'] }),
];
