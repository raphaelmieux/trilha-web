# Mobile: CC-MB001 a CC-MB005

Os simuladores de Dart, Kotlin e Swift, os aparelhos e o projeto mobile.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A CC-MB001 roda num simulador de Dart, e o CI confere o simulador contra o
Dart oficial.** Não existe compilador de Dart que rode no navegador — o
DartPad compila num servidor do Google, e mandar o código de quem estuda
para fora a cada execução não é opção. O dono da plataforma escolheu o
caminho: um interpretador do pedaço da linguagem que a vereda ensina, em
TypeScript — `dartLexico.ts`, `dartSintaxe.ts`, `dartTipos.ts`,
`dartAnalisador.ts`, `dartExecucao.ts`, e `dartSimulado.ts` juntando os
cinco —, com as mensagens do `dart run` de verdade. O `ci.yml` instala o SDK
oficial, numa versão fixa, e três travas rodam nele o que rodam no simulador:
os casos de `dartSimulado.test.ts`, cada exemplo da teoria e cada solução de
referência. Divergência sai numa anotação só, que a API de Checks devolve.
Fora do `ci.yml` a conferência é pulada; **nele ela é obrigatória** —
`dartDisponivel` reprova quando `EXIGE_DART` está ligado e o `dart` não está,
para a trava nunca passar por não ter olhado. A variável é do `ci.yml`, e não
o `CI` que todo workflow liga: ela foi o `CI` por um merge, e o `deploy.yml`,
que roda os mesmos testes sem Dart, parou a publicação inteira. Kotlin e Swift vão pelo mesmo caminho, e o Flutter foi por ele (logo abaixo).

A versão fixa é decisão: as mensagens do compilador são parte do que as
lições ensinam, e uma versão nova mudando uma delas deve ser atualização
deliberada, e não build vermelho num PR que não tem nada com isso.

**O compilador vem antes, e é a matéria do requisito 2.1.** Com um erro de
tipo na linha 9, as linhas de 1 a 8 também não rodam — o terminal mostra o
erro e nenhuma linha de saída. É a diferença que a CC004 nunca pôde mostrar,
e o primeiro laboratório abre justamente com um programa que não compila.
O executor só roda o que o analisador aprovou.

**O `int` do Dart é `bigint`, e o `double` é `number`.** No JavaScript `4 / 2`
e `2.0` se escrevem `2`; no Dart, `2.0`, e `7 ~/ 2` é `int`. Guardar o `int`
como `bigint` deixa o tipo viver junto com o número, e o `print` acerta o `.0`
sem adivinhar. O literal inteiro escrito onde se pede `double` —
`double preco = 10;` — vira `double` pela marca que o analisador deixa
(`comoDouble`): a decisão é de tipo, e quem sabe o tipo é ele.

**O analisador erra só quando sabe.** O que ele não consegue tipar vira
`dynamic`, e `dynamic` não gera erro. Recusar um programa certo é pior do que
deixar passar um errado: o errado ainda estoura ao rodar, e o certo recusado
não tem conserto que a pessoa consiga achar. Pelo mesmo motivo, membro que
existe na linguagem e o simulador não implementou é recusado como **limite
do simulador** ("Fora do simulador", em português), e não com a mensagem do
Dart — `MEMBROS_REAIS` separa o erro de digitação (`lista.lenght`) do método
que existe e não está aqui.

**A promoção é a do Dart, e a do campo público não existe.** Depois de
`if (apelido != null)` a variável local é `String` dentro do bloco; um campo
público de classe não é promovido, porque outro pedaço do programa poderia
mudá-lo entre o teste e o uso — e é exatamente o erro que a lição de nulo
seguro mostra. O campo privado e final se promove, como no Dart 3.2. Dentro
de função anônima, só a variável que nunca é reatribuída mantém a promoção.

**Comparação com null passa pela condição, e só ela.** A primeira versão
mandava toda comparação `==` à análise de condição, que mandava de volta à
de expressão: recursão sem fim no primeiro `nome == 'Ana'`. A condição trata
o `null` literal — promovendo quando o outro lado é variável local — e as
outras comparações só analisam os dois lados.

**"roda" só se cobra onde o modelo não compila.** Um `main` vazio roda, e
"o programa roda até o fim" seria tarefa verde de graça. Os laboratórios que
abrem com erro de compilação (o 1 e o 3) cobram `roda`; os outros cobram a
saída, que exige rodar **e** acertar.

**A entrada é do teclado, e acabar é nulo.** `stdin.readLineSync()` lê uma
linha por chamada e devolve `null` quando as linhas acabam — é o nulo que a
lição manda tratar, e por isso o laboratório de nulo seguro lê do terminal.
A entrada fica em cima do terminal, como no laboratório de Python, e mudá-la
envelhece a lista.

**As soluções de referência moram em `referenciasDaCcMb001.ts`.** Duas travas
as usam — a que roda o motor e a que clica —, e escritas duas vezes elas
divergiriam no primeiro ajuste. Importar de um arquivo de teste puxaria os
testes dele para dentro do outro.

**O simulador de Dart passou a esperar: `async`, `await` e o laço de eventos.**
A CC-MB002 pede consumir uma API mostrando o carregamento (4.5) e guardar no
aparelho (4.6), e as duas coisas são `await`. O executor é uma árvore de
chamadas comuns do JavaScript, e para parar no meio só o corpo da função
`async` é percorrido por um gerador (`instrG` e `expG`): o que ela chama
continua síncrono, porque no Dart também é — uma função comum não tem como
esperar. A função `async` roda até o primeiro `await` na hora da chamada, e o
resto numa microtarefa, nunca na mesma hora, nem quando o futuro já está pronto.

O tempo é de mentira, pela decisão do relógio do Node simulado: `Future.delayed`,
o `Timer` e a resposta da rede marcam um instante, e o laço salta de um ao
seguinte. O `dart run` só termina quando não sobra nada marcado, como o de
verdade. Duas decisões erram calado se invertidas:

- **o lado que o `&&`, o `||`, o `??` e o `?:` podem pular só é esperado se for
  alcançado.** No resto, cada `await` é esperado antes da conta em que está, na
  ordem do texto, e a conta roda depois com os valores que chegaram — a única
  diferença para o Dart é um efeito colateral escrito *antes* do `await` na
  mesma expressão, que a vereda não ensina;
- **os valores esperados vivem num mapa por ativação**, trocado antes de cada
  conta síncrona e devolvido depois: duas chamadas da mesma função `async`
  intercaladas leriam uma o `await` da outra.

Erro de futuro que ninguém esperou encerra o `dart run` com "Unhandled
exception", como o de verdade; num aplicativo, vai para o console e a tela
continua aberta (`aoErroNaoTratado`), como no Flutter.

**As bibliotecas além do núcleo são escritas em Dart, e o compilador as lê como
lê o programa.** `Duration`, `Uri`, o `Timer` do `dart:async`, o `jsonDecode` do
`dart:convert`, o Flutter inteiro, o `http` e o `shared_preferences` moram em
`bibliotecasDart.ts` e `bibliotecasFlutter.ts`, como texto Dart. Escrevê-los em
TypeScript seria uma segunda fonte de tipos: um parâmetro nomeado a mais, um
`required` esquecido, o `build` que um `StatelessWidget` não implementou —
tudo sai aqui pela mesma conta que confere as classes de quem estuda, com a
mesma mensagem do compilador. O que não se escreve em Dart (o relógio, a rede,
o disco, a tela) passa por `__nativo`, que só esses arquivos podem chamar.

Elas entram pela leitura do programa (`lerPrograma`): o `dart:core` sempre, os
outros quando importados, e os pacotes só se o `pubspec.yaml` os declara —
importar sem declarar dá o "Couldn't resolve the package" do `flutter run`. A
árvore delas é lida uma vez e guardada; a análise de quem estuda
(`analisarProgramaDart`) as pula, senão um `final` dentro do `Duration`
contaria como a pessoa usando `final`. E o import relativo passou a ser
relativo de verdade: `telas.dart` importado de `lib/main.dart` é
`lib/telas.dart`.

**Escrever o núcleo em Dart achou um defeito antigo do analisador.** As tabelas
de membros do núcleo eram procuradas com `tab[nome]?.()`, e
`tab['toString']` acha o `toString` do protótipo do objeto: `x.toString()`
num `int` devolvia um "membro" sem tipo, e o analisador estourava. A CC-MB001
nunca escreveu `.toString()` num número; o `Duration` escreve na primeira
linha. A procura é por `hasOwnProperty` agora.

**O Flutter da CC-MB002 é um hospedeiro em cima do simulador, e o estado mora
no elemento.** `appFlutter.ts` faz o que o motor do Flutter faz na parte que a
vereda ensina: a árvore de elementos que guarda o `State` entre uma
reconstrução e outra, o `setState` que reconstrói só aquele elemento e os de
baixo, a pilha do `Navigator`, o disco do aparelho e a rede da BrasilAPI
guardada. O desenho é de `TelaDoFlutter.tsx`, que traduz para HTML o que cada
widget pediu, no visual do Material 3. Três decisões erram calado se invertidas:

- **o estado sobrevive enquanto o elemento ocupa o mesmo lugar, com a mesma
  classe e a mesma chave.** É isso que faz mudar a variável sem `setState` não
  mudar a tela — a armadilha do placar, que a lição 4 existe para mostrar;
- **`setState` não reconstrói a árvore inteira.** Daria o mesmo desenho e outro
  console: o `print` do `build` do pai sairia a cada toque no filho, e a lição
  do ciclo de vida mostraria uma ordem que o Flutter não tem;
- **nada roda enquanto se desenha.** O que um `await` deixou para depois espera
  o quadro terminar, e só então o laço anda.

As mensagens do Flutter aparecem quando ele as daria, porque saem do mesmo
lugar: a `ListView` direto na `Column` é "Vertical viewport was given unbounded
height" (a coluna não dá altura aos filhos, e é por isso que o `Expanded`
existe), o `Expanded` fora de uma coluna é "Incorrect use of ParentDataWidget",
o temporizador que sobrevive ao `dispose` é "setState() called after dispose()".
Nenhuma é inventada pela plataforma.

Simplificações declaradas, todas na direção de aceitar: o `State` não é genérico
— o tipo do `widget` sai do `extends State<Contador>`, num caso só do
analisador —, o `Navigator.push` devolve `Future<dynamic>`, e o `const` não é
conferido. Esta última é a perigosa — `const Scaffold(appBar: AppBar(...))` não
compila no Flutter, porque o construtor do `AppBar` não é `const`, e aqui passa
—, e é por isso que o `ci.yml` instala o Flutter e passa cada solução de
referência e cada exemplo da teoria no `flutter analyze` de verdade
(`flutterDeVerdade.test.ts`), além de conferir que cada programa que o
simulador recusa o Flutter recusa também. A versão é fixa, 3.24.5, que traz o
mesmo Dart 3.5.4 do passo de cima.

**Os ícones do `Icons` são uma lista só.** `iconesDoFlutter.ts` monta a classe
`Icons` da biblioteca em Dart e diz à tela o desenho de cada um. Duas listas —
uma para o compilador aceitar o nome, outra para a tela achar o desenho —
discordariam no primeiro ícone novo, e o `Icons.hiking` passaria pelo
compilador para virar um quadrado vazio.

**Os laboratórios da CC-MB002 conferem o aplicativo rodando.** Cada meta abre o
aplicativo do zero (`AppFlutter`), toca, digita, gira, desliga a rede, fecha e
reabre, deixa o tempo passar, e lê o que ficou na tela — é a regra da CC-FE004
e da CC-FE006. A **variante** troca o `lib/dados.dart` antes de abrir: quem
escreveu as três unidades à mão acerta a lição e erra a de quatro. As
armadilhas acontecem de verdade, cada uma na lição dela: o placar sem
`setState`, o cronômetro que cria um temporizador a cada `build` e passa a
contar cada vez mais depressa, a lista dentro da coluna, o pacote importado sem
estar no `pubspec`, o indicador que gira para sempre sem `try`, a chave gravada
com uma letra e lida com outra.

O tempo do laboratório é o da página: a resposta da rede leva quase um segundo,
e é nesse quase um segundo que o indicador aparece. As metas não esperam — elas
pulam o relógio para a frente. Todo Executar começa do zero, que é o reinício
completo do Flutter, e não a recarga que guarda o estado: a recarga de verdade
trocaria o código por baixo de objetos vivos, e um simulador que fingisse isso
ensinaria um comportamento que o Flutter não tem. O disco do aparelho
sobrevive a fechar o app e a executar de novo; só Recomeçar, que é desinstalar,
o apaga.

A lição do instalável tem terminal, com `flutter build apk` e `flutter install`,
e o APK guarda o código de quando foi gerado — mudou o código, a meta do APK
volta a vermelho, e o aplicativo instalado continua mostrando o de antes. O que
o terminal responde fora do Flutter de verdade (instalar antes de gerar) vem
marcado `[simulador]`, em português: uma mensagem em inglês inventada com cara
de `flutter` ensinaria a reconhecer o que o computador do clube não mostra.

**O exemplo de Flutter da teoria roda.** `exemploComo: 'flutter'` desenha o
código e, ao lado, o celular com o próprio exemplo rodando, que responde ao
toque — a lição de estado e a de navegação só se entendem tocando. O componente
(`ExemploDeFlutter`) é carregado só quando um exemplo de Flutter aparece, para
a teoria das outras veredas não baixar o simulador. `exemploTela` diz o que a
tela mostra nos três primeiros segundos, e `exemplosDeFlutter.test.ts` confere.

**As soluções de referência da CC-MB002 moram em `referenciasDaCcMb002.ts`**,
pelo motivo da CC-MB001: duas travas as usam, e o CI as passa no Flutter de
verdade.

**A CC-MB003 roda num simulador de Kotlin, e o Android dela é escrito em
Kotlin por cima.** É a decisão da CC-MB001, com a resposta do dono da
plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`kotlinLexico.ts`, `kotlinSintaxe.ts`, `kotlinTipos.ts`,
`kotlinAnalisador.ts`, `kotlinExecucao.ts`, juntados em `kotlinSimulado.ts`),
com as mensagens do `kotlinc` 2.0.21 — e o `ci.yml` instala esse `kotlinc` e
roda nele os casos de `kotlinSimulado.test.ts`, cada exemplo de console da
teoria e a referência do console (`EXIGE_KOTLIN`). Fora do CI o
`kotlinDeVerdade.ts` acha o compilador que vem dentro do Gradle, se houver.

O Android e o Compose moram em `bibliotecasAndroid.ts`, como texto Kotlin, pela
razão das bibliotecas do Flutter: o analisador os lê como lê o programa, e a
`@Composable` chamada fora de lugar sai com a mensagem do compilador. Os
pacotes e os nomes são os do Android de verdade, porque o `import` que se
escreve aqui é o que o Android Studio escreveria. E uma biblioteca escrita à
mão erra calada, então o `ci.yml` instala o Gradle e compila cada referência,
cada modelo e cada exemplo de Android num projeto com o Compose de verdade, e
confere que o que o simulador recusa o Kotlin também recusa
(`androidDeVerdade.test.ts`, `EXIGE_ANDROID`). O SDK é o que a imagem do runner
já traz.

As funções de ordem superior da biblioteca padrão herdam o contexto
`@Composable` de quem as chama — `foto?.let { Image(...) }` e
`nomes.forEach { Text(it) }` compilam —, porque no Kotlin elas são `inline`.
O `lazy` é a exceção, e é só ele que a regra (`emLinha`) separa.

**O hospedeiro do Android guarda cada coisa onde o Android guarda.**
`appAndroid.ts` faz o que o Android e o Compose fazem na parte que a vereda
ensina, e o requisito 5 inteiro está nas três saídas da tela: **girar** destrói
a atividade e mantém o processo — o `remember` some, o `rememberSaveable` e o
`ViewModel` ficam; o sistema **encerrar o processo** em segundo plano não chama
método nenhum — o `ViewModel` some, o `rememberSaveable` volta pelo pacote;
**fechar o app** descarta tudo, menos o disco. Quatro decisões erram calado se
invertidas:

- **o `remember` mora no lugar da chamada**: a chave é a posição na
  composição — o ponto do código e quantas vezes ele já apareceu ali —, e não
  o nome da variável. É isso que faz a marca da lista pular de pessoa sem a
  `key`, que é a armadilha da lição de estado;
- **recompõe quando um estado muda, e só então**: a variável comum muda no
  `onClick` e a tela fica com o número velho;
- **o pacote recusa o que o Compose recusa**: uma `SnapshotStateList` ou uma
  classe própria no `rememberSaveable` derruba o app ao girar, com a mensagem
  do `SaveableStateRegistry`. Aceitar faria a lição de `ViewModel` parecer
  desnecessária;
- **a permissão segue o Android de verdade**: sem a linha no manifesto o
  pedido volta não sem caixa; a segunda recusa vira permanente; revogar nas
  configurações mata o processo; e abrir a câmera com a permissão declarada e
  não concedida derruba o app com `SecurityException`, que é a armadilha da
  lição de permissão.

O app quebrado vira a caixa "Clube parou" e o `FATAL EXCEPTION` no Logcat, com
a linha do arquivo certo — o executor sabe de que arquivo é cada função,
função anônima e classe. A caixa do app é modal: tocar fora dela é o
`onDismissRequest`. O desenho é o de `TelaDoFlutter.tsx`, porque o Compose e o
Flutter usam o mesmo Material 3; o Android ganhou lá a imagem, o tocável e a
câmera do emulador.

**Os nove laboratórios da CC-MB003 conferem o app rodando**, pela regra da
CC-MB002: cada meta abre o app do zero, gira, manda para o início, deixa o
sistema encerrar o processo, responde à caixa de permissão, mexe na luz do
emulador, e lê o que ficou na tela. A **variante** troca o `Dados.kt`. Cada
modelo carrega a armadilha da sua lição, e `metasDaCcMb003.test.ts` roda cada
uma contra o modelo e confere que nenhuma meta abre verde e que a referência
fecha todas.

Três lições fogem do arranjo, e são o mesmo componente (`LaboratorioDeAndroid`):
o **console** do Kotlin, sem emulador, porque nada se escreve para o Android
sem a linguagem; o **projeto novo**, que começa sem projeto e sem emulador e os
cria pelos assistentes do Android Studio — o pacote é o requisito, e o
assistente propõe `com.example`, como o de verdade; e o **caderno** de nativo
e multiplataforma, que é tela da plataforma, pela régua do caderno da
CC-ES009. O caderno tem mitos ao lado das vantagens e desvantagens, e a meta
compara por conjunto igual: marcar tudo como vantagem não fecha nada.

O sensor do emulador entrega leituras a todo ouvinte registrado, inclusive ao
de uma atividade que já morreu, e conta essas (`leiturasPerdidas`): o sensor
registrado no `onCreate` e nunca desregistrado parece funcionar, e é a
contagem de ouvintes embaixo do emulador que mostra o vazamento.

**As soluções de referência da CC-MB003 moram em `referenciasDaCcMb003.ts`**,
pelo motivo da CC-MB002: três travas as usam — a do motor, a que clica e a do
Android de verdade.

**A CC-MB004 roda num simulador de Swift, e o SwiftUI dela é escrito em Swift
por cima.** É a decisão da CC-MB001 e da CC-MB003, com a resposta do dono da
plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`swiftLexico.ts`, `swiftSintaxe.ts`, `swiftTipos.ts`, `swiftAnalisador.ts`,
`swiftExecucao.ts`, juntados em `swiftSimulado.ts`), com as mensagens do
`swiftc` 6.0.3 — e o `ci.yml` baixa esse `swiftc` e roda nele os casos de
`swiftSimulado.test.ts`, cada exemplo de console da teoria e as três
referências de console (`EXIGE_SWIFT`). O módulo do programa é `clube`,
porque o terminal do laboratório compila com `swiftc main.swift -o clube`, e
é por isso que o erro fatal sai `clube/main.swift:3: Fatal error: …`.

O SwiftUI mora em `bibliotecasSwiftUI.ts`, como texto Swift, pela razão das
bibliotecas do Flutter e do Android. O SDK do iOS só existe no Mac, então a
conferência dele é um **job de macOS** no `ci.yml` (`swiftui`, Xcode 16.2,
`EXIGE_SWIFTUI`): `swiftuiDeVerdade.test.ts` passa no `swiftc -typecheck` do
Xcode cada referência, cada modelo de laboratório e cada exemplo da teoria, e
os enganos que as lições mostram, cobrando o mesmo destino e o mesmo
primeiro erro. É `-typecheck`, e não build: o que pode divergir é o que o
compilador aceita, e montar o app pediria assinatura sem conferir nada a mais.

Ele roda **só em pull request**. No push em `main` ele repetia o que o PR já
tinha conferido no mesmo código, e a fila de macOS do GitHub muitas vezes não
o atendia ("The job was not acquired by Runner of type hosted"): o job saía
cancelado, e `main` ficou vermelho em quatro de seis merges de dezembro de
2026 sem nenhum teste ter falhado. Vermelho que não quer dizer nada ensina a
não olhar a cor de `main`.

**E só no PR cujas mudanças alcançam o que ele confere.** A fila continuou
cancelando o job nos PRs, quase sempre na primeira tentativa e às vezes na
repetição também, e o merge da abertura da AP064 esperou por um job que não
tinha o que olhar: o PR não mexia em Swift. O dono da plataforma decidiu que
o macOS roda só quando precisa. O job `mudancas` passa a lista de arquivos do
PR por `scripts/precisaDoMacos.mjs`, que responde pelas importações do próprio
teste, lidas pelo esbuild, e não por uma lista escrita à mão: lista à mão
envelhece no primeiro arquivo novo, e o job deixaria de rodar justamente na
mudança que ele existia para pegar. O registro de veredas é fronteira — o
teste o importa só para achar a vereda de Swift, e por ele entrariam cento e
tantos arquivos de currículo —, e no lugar dele entra `swift.ts`. O workflow,
o `package.json`, o lockfile e o `vite.config.ts` sempre contam. Job pulado
não reprova a rodada; quando ele roda, o merge continua exigindo o verde
dele.

O parêntese esquecido no fim do arquivo ficou fora dos casos: o `swiftc`
6.0.3 o descreve só com uma nota, sem linha de erro que se compare.

**O hospedeiro do iPhone guarda cada coisa onde o iOS guarda.** `appIos.ts`
faz o que o SwiftUI faz na parte que a vereda ensina, e a lição de estado
está nas três saídas da tela: **girar** não recria nada — é a diferença para
o Android da CC-MB003, onde girar destrói a atividade —; **ir para o início**
deixa o app em segundo plano com tudo; **fechar pelo seletor** acaba com o
`@State`. Três decisões erram calado se invertidas:

- **o `@State` mora pela identidade na árvore**, o caminho mais o tipo, e não
  pelo nome da variável: a tela coberta pela navegação continua viva, e a
  que sai da pilha perde o dela;
- **o `body` só roda de novo quando o que ele lê mudou** — um estado dele, um
  objeto observado, ou o que a mãe passou. Rodar todos a cada toque daria o
  mesmo desenho e outro console, e a lição do ciclo de vida mostraria uma
  ordem que o SwiftUI não tem;
- **o `onAppear` e o `onDisappear` saem de comparar a árvore** antes e depois
  de cada desenho, e não de um evento do app: a tela que a navegação cobriu
  some, e a que volta aparece.

O print escreve `Optional(12)` porque o executor guarda o opcional achatado,
com um símbolo para o `nil`, e quem decide escrever a caixa é o tipo
estático — o mesmo que o compilador viu. Guardar caixas de verdade obrigaria
toda conta a abri-las, e o `if let` passaria a ser a única coisa que funciona.

**Os sete laboratórios são um componente só** (`LaboratorioDeXcode`): o
terminal do `swiftc` nas três lições da linguagem, com a entrada do
`readLine()` em cima, e o Xcode com o simulador de iPhone nas quatro do app,
pela régua do `LaboratorioDeAndroid`. A lição do projeto começa sem projeto,
e o assistente compõe o identificador do pacote com a organização e o nome,
como o Xcode — é ele que a App Store usa para dizer que dois envios são o
mesmo app. O console do Xcode recebe o `print` do app, e o app que cai mostra
a faixa vermelha "Thread 1" no editor, como no Xcode.

O requisito 3 — o que se exige para publicar — mora na teoria do módulo 4, e
não num laboratório: Mac, Xcode, Apple ID para rodar no próprio aparelho, e o
Apple Developer Program, pago por ano e assinado por um adulto, para a loja.
Não há programa que se imite para isso.

**As soluções de referência da CC-MB004 moram em `referenciasDaCcMb004.ts`**,
pelo motivo da CC-MB003: as travas do motor, a que clica, a do `swiftc` e a
do Xcode as usam.

**O aparelho dos três simuladores, para a CC-MB005.** A vereda de projeto
pede um app que guarde no aparelho, busque dados de fora com um
comportamento sem rede definido, use um recurso do aparelho e se adapte a
dois tamanhos de tela — na plataforma que a pessoa escolher. O dono da
plataforma escolheu as três e, como recurso, a **notificação**. Então os
três hospedeiros ganharam o mesmo aparelho, cada um do jeito do sistema
dele: o disco que sobrevive a fechar o app e some ao desinstalar, o modo
avião, a licença de notificar com a caixa do sistema, a faixa no alto da
tela, e o tablet (o iPad no iPhone). O relógio do aparelho anda com o da
página nos três laboratórios, até o próximo evento marcado — a resposta da
rede leva quase um segundo, e é nele que o "Carregando…" aparece.

Os programas que conferem cada aparelho moram num arquivo próprio
(`aparelhoIosDeExemplo.ts`, `aparelhoAndroidDeExemplo.ts`,
`aparelhoFlutterDeExemplo.ts`), porque duas travas os leem: a do simulador e
a do compilador de verdade no CI. A licença e os canais são do aparelho, e
não do app: executar de novo não os apaga.

**O Kotlin ganhou `suspend`, e o ponto de suspensão não tem palavra.** No
Swift e no Dart quem pausa é o `await`, que se lê no texto; no Kotlin é toda
chamada a função `suspend`, e só a análise sabe quais são
(`Analise.suspensoes`). O executor percorre o corpo suspenso por gerador,
como os outros dois, e espera os pontos de uma expressão antes de rodá-la —
os de dentro dos argumentos antes da chamada. O `if`, o `when`, o `try`, o
`?:` e o `&&` com suspensão dentro são percorridos pelo gerador, e não
pré-avaliados, porque só um dos lados deles roda. Função anônima colada no
lugar (`forEach`, `let`) não pausa no simulador, e a recusa diz que é limite
do simulador, e não erro do Kotlin.

Três decisões do Android erram calado se invertidas:

- **a rede na thread da tela derruba o app** com
  `NetworkOnMainThreadException`, como o Android faz: é por isso que o
  `withContext(Dispatchers.IO)` existe, e um simulador que deixasse passar
  ensinaria um código que quebra no primeiro celular;
- **girar cancela a corrotina do `LaunchedEffect`** e a começa de novo — a
  atividade morre na rotação —, e o `viewModelScope` só acaba com o
  `ViewModel`. O trabalho cancelado não volta mais, e o que ele escreveria na
  tela não escreve;
- **a notificação falha de três jeitos, e só um avisa**: sem ícone pequeno o
  app cai com `IllegalArgumentException`; sem canal ela some com uma linha de
  `NotificationService` no Logcat; sem a licença ela some calada. A caixa da
  licença de notificar tem dois botões, porque no Android 13 ela não tem "só
  desta vez".

No Flutter a licença vem do `permission_handler` e a notificação do
`flutter_local_notifications`, que cria o canal sozinho. No pacote de
verdade `request()` e `isGranted` são extensões; aqui são membros, que se
escrevem igual. O Android pergunta duas vezes e o iPhone uma; e, com o
manifesto no projeto, a linha de `POST_NOTIFICATIONS` que falta devolve
"negada para sempre" sem perguntar — é o que o pacote de verdade faz. O
`main` assíncrono, que espera o plugin antes do `runApp`, monta a tela quando
o `runApp` chega.

**A CC-MB005 é um aplicativo, e a pessoa escolhe em que plataforma.** O
requisito diz "construir um aplicativo", e não em qual; o dono da plataforma
decidiu que cada um faz o seu em Flutter, em Kotlin ou em Swift. As Saídas do
clube — os feriados da BrasilAPI, a anotação de cada um, o aviso e o tablet —
existem nas três (`saidasDoClubeFlutter.ts`, `saidasDoClubeAndroid.ts`,
`saidasDoClubeIos.ts`), etapa por etapa, e as tarefas são escritas **uma vez**:
elas falam com `AppDoProjeto`, que cada simulador atende do jeito dele, e cada
tarefa leva o passo a passo das três. Três listas de tarefas divergiriam no
primeiro ajuste. A escolha fica no navegador, por conta: perdê-la só faz a
pergunta voltar.

**Quatro das dez lições não acontecem dentro do app, e mesmo assim são da
plataforma escolhida.** A proposta e o teste de uso são caderno
(`projetoDeAplicativo.ts`), iguais para as três. As versões abrem o terminal da
CC003 no repositório da plataforma (`repositorioDasSaidas.ts`): a história é o
texto de cada etapa das lições, quinze commits em quatro dias, e cinco mudanças
de um assunto cada no quinto — a conta da agenda da CC-FE007. O README de um
aplicativo é cobrado pelo que o repositório pede, e não por uma lista escrita
à mão: as permissões saem das linhas `uses-permission` do manifesto, ou do
pedido de notificação no Swift (`permissoesDoApp`). E a instalação tem de trazer
o passo de permitir apps desconhecidos, porque é ali que quem recebe trava.

**O instalável vai ao celular de outra pessoa, e o que se confere é o celular
dela.** `instalavelDoApp.ts` tem o computador de um lado e o celular da Ana do
outro, e três armadilhas que acontecem de verdade: o APK da semana passada
na pasta de saída, com o mesmo nome do novo; o App Bundle, que o assistente do
Android Studio propõe primeiro e o celular não abre; e o convite do TestFlight
mandado antes de o build novo sair do processamento, que instala o velho. O app
que abre no celular da Ana é o simulador das lições na etapa do arquivo
instalado (`hospedeiroDoProjeto`), e é tocando num feriado sem o botão Avisar
que se descobre que ele era o velho.
