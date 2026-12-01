import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-MB003 Kotlin.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. O diagnóstico aqui tem cara de aparelho: o número que não
 * muda, o nome que some ao girar, o app que cai ao abrir a câmera — e a
 * pergunta que vale é "o que está faltando, e por quê?".
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_KOTLIN: Record<string, Question[]> = {
  /* ── Módulo 1 — Kotlin para quem já escreve Dart ── */
  'm1-teoria': [
    {
      id: 'KT-M1-Q1', type: 'multiple_choice',
      prompt: 'O que muda entre val e var no Kotlin?',
      data: { options: [
        { id: 'a', text: 'O val não aceita outro valor depois de criado.', correct: true },
        { id: 'b', text: 'O val guarda texto, e o var guarda números.', porque: 'Os dois guardam qualquer tipo. O que muda é se o nome pode receber outro valor.' },
        { id: 'c', text: 'O var é mais rápido, e o val mais seguro.', porque: 'Não há diferença de velocidade. A diferença é poder ou não trocar o valor.' },
        { id: 'd', text: 'O val só existe dentro de classes.', porque: 'O val vale em qualquer lugar: dentro de função, de classe ou no arquivo.' },
      ]},
      explanation: 'O val é o final do Dart: criado uma vez, não muda. O var muda.',
    },
    {
      id: 'KT-M1-Q2', type: 'scenario',
      prompt: 'Um programa tem um println na linha 3 e, na linha 6, uma atribuição a um val. O que o terminal mostra?',
      data: { scenarios: [
        { id: 'a', text: 'Só o erro da linha 6.', correct: true },
        { id: 'b', text: 'A linha do println, e depois o erro.', porque: 'O Kotlin compila antes de rodar. Com erro de compilação, nenhuma linha roda, nem as de cima.' },
        { id: 'c', text: 'A linha do println, e o programa para em silêncio.', porque: 'O compilador avisa o erro com o arquivo, a linha e a coluna. E nada roda.' },
        { id: 'd', text: 'Nada: o Kotlin ignora a linha errada.', porque: 'O compilador nunca ignora um erro. Ele recusa o programa inteiro.' },
      ]},
      explanation: 'Compilar vem antes de rodar. É a mesma lição do Dart, e a diferença para o Python.',
    },
    {
      id: 'KT-M1-Q3', type: 'multiple_choice',
      prompt: 'O que o compilador cobra de uma variável do tipo String?, com o ponto de interrogação?',
      data: { options: [
        { id: 'a', text: 'Que o nulo seja tratado antes de usar.', correct: true },
        { id: 'b', text: 'Que ela seja lida do teclado.', porque: 'O ponto de interrogação diz que pode ser nulo, venha de onde vier.' },
        { id: 'c', text: 'Que ela nunca seja nula.', porque: 'É o contrário: sem o ponto de interrogação é que ela nunca é nula.' },
        { id: 'd', text: 'Que ela tenha pelo menos uma letra.', porque: 'O tipo não diz nada sobre o tamanho. Uma String vazia não é nula.' },
      ]},
      explanation: 'String? aceita nulo, e por isso ?., ?: ou um if contra nulo vêm antes de usar.',
    },
    {
      id: 'KT-M1-Q4', type: 'scenario',
      prompt: 'O código faz println(nome!!.length), e o nome veio nulo. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O programa cai com NullPointerException.', correct: true },
        { id: 'b', text: 'Escreve 0.', porque: 'Quem devolve um valor no lugar do nulo é o ?:. O !! não tem valor reserva: ele estoura.' },
        { id: 'c', text: 'Escreve null.', porque: 'Quem continua com nulo é o ?.. O !! afirma que não é nulo, e quando é, o programa cai.' },
        { id: 'd', text: 'Não compila.', porque: 'Compila: o !! é justamente o jeito de calar o compilador. O erro aparece rodando.' },
      ]},
      explanation: 'O !! troca um erro que o compilador mostraria por um que só aparece rodando.',
    },
    {
      id: 'KT-M1-Q5', type: 'true_false',
      prompt: 'Uma data class ganha sozinha um toString que escreve os campos.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É uma das três coisas que ela ganha: toString, equals e copy.' },
      ]},
      explanation: 'println de uma data class escreve Unidade(nome=Águia, pontos=120).',
    },
    {
      id: 'KT-M1-Q6', type: 'true_false',
      prompt: 'No Kotlin, o when só serve como comando, e não dá um valor.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O when é uma expressão: o valor do ramo escolhido pode ir direto para uma variável.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'val medalha = when { ... } guarda o valor do primeiro ramo verdadeiro.',
    },
    {
      id: 'KT-M1-Q7', type: 'matching',
      prompt: 'Ligue cada trecho ao que ele faz.',
      data: { pairs: [
        { left: 'nome?.length', right: 'Continua só se não for nulo' },
        { left: 'nome ?: "anônimo"', right: 'Dá um valor quando é nulo' },
        { left: 'nome!!', right: 'Afirma que não é nulo, e cai se for' },
        { left: 'readlnOrNull()', right: 'Lê uma linha, ou nulo se acabou' },
      ]},
      explanation: 'O ?. e o ?: tratam o nulo; o !! o ignora.',
    },
    {
      id: 'KT-M1-Q8', type: 'scenario',
      prompt: 'A lista tem Águia, Falcão e Tucano. O que dá unidades.find { it.nome == "Arara" }?',
      data: { scenarios: [
        { id: 'a', text: 'null', correct: true },
        { id: 'b', text: 'Uma lista vazia.', porque: 'O find devolve um item, e não uma lista. Quem devolve lista é o filter.' },
        { id: 'c', text: 'A Águia, a primeira da lista.', porque: 'O find devolve o primeiro que satisfaz a condição. Nenhum satisfaz.' },
        { id: 'd', text: 'Um erro, porque Arara não existe.', porque: 'Não achar não é erro: o find devolve nulo, e o tipo dele tem ponto de interrogação.' },
      ]},
      explanation: 'Por isso o find devolve Unidade?: é o nulo que o ?: depois trata.',
    },
  ],

  /* ── Módulo 2 — Máquina virtual, atividade e manifesto ── */
  'm2-teoria': [
    {
      id: 'KT-M2-Q1', type: 'multiple_choice',
      prompt: 'O que é a máquina virtual Java?',
      data: { options: [
        { id: 'a', text: 'Um programa que roda bytecode.', correct: true },
        { id: 'b', text: 'Um celular de mentira no computador.', porque: 'Esse é o emulador. A máquina virtual roda o bytecode que o compilador gerou.' },
        { id: 'c', text: 'O compilador do Kotlin.', porque: 'O compilador gera o bytecode; a máquina virtual é quem o roda depois.' },
        { id: 'd', text: 'Um computador na internet.', porque: 'Ela roda no próprio computador. Virtual quer dizer que é um programa, e não uma peça.' },
      ]},
      explanation: 'O bytecode é para uma máquina que não existe; a JVM é o programa que finge ser ela.',
    },
    {
      id: 'KT-M2-Q2', type: 'scenario',
      prompt: 'O mesmo arquivo .jar roda no Windows e no Linux, sem compilar de novo. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Os dois têm uma JVM que lê o mesmo bytecode.', correct: true },
        { id: 'b', text: 'O Windows e o Linux usam o mesmo processador.', porque: 'Mesmo com o mesmo processador, os sistemas são diferentes. Quem resolve é a JVM de cada um.' },
        { id: 'c', text: 'O .jar leva uma cópia de cada sistema.', porque: 'O .jar leva bytecode. A máquina virtual é instalada no sistema, e não vai dentro dele.' },
        { id: 'd', text: 'O Kotlin compila na hora em que se abre.', porque: 'O kotlinc compila uma vez. O que roda nos dois é o resultado.' },
      ]},
      explanation: 'É a vantagem da máquina virtual: compilar uma vez, rodar onde houver uma.',
    },
    {
      id: 'KT-M2-Q3', type: 'multiple_choice',
      prompt: 'Para o Android, o que é uma atividade?',
      data: { options: [
        { id: 'a', text: 'Uma tela que ele sabe abrir.', correct: true },
        { id: 'b', text: 'Uma tarefa que roda em segundo plano.', porque: 'O que roda escondido é um serviço. A atividade é uma tela, com a pessoa olhando para ela.' },
        { id: 'c', text: 'Um arquivo de configuração.', porque: 'O de configuração é o manifesto. A atividade é uma classe com uma tela.' },
        { id: 'd', text: 'Um botão da tela inicial.', porque: 'O ícone abre uma atividade; ele mesmo não é uma.' },
      ]},
      explanation: 'A MainActivity é a tela que abre quando se toca no ícone.',
    },
    {
      id: 'KT-M2-Q4', type: 'scenario',
      prompt: 'O app instala, mas nenhum ícone aparece na tela inicial. O que falta no manifesto?',
      data: { scenarios: [
        { id: 'a', text: 'Uma atividade com MAIN e LAUNCHER.', correct: true },
        { id: 'b', text: 'Uma permissão de mostrar ícone.', porque: 'Essa permissão não existe. O ícone aparece para a atividade marcada como de entrada.' },
        { id: 'c', text: 'O android:label.', porque: 'Sem o label o ícone aparece com outro nome. Sem a atividade de entrada, não aparece.' },
        { id: 'd', text: 'O minSdk no manifesto.', porque: 'O minSdk mora no Gradle e decide em quais aparelhos instala, e não o ícone.' },
      ]},
      explanation: 'O filtro MAIN e LAUNCHER é o que diz ao Android por onde se entra no app.',
    },
    {
      id: 'KT-M2-Q5', type: 'true_false',
      prompt: 'O nome que aparece embaixo do ícone vem do android:label do manifesto.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O nome embaixo do ícone é o android:label da tag application.' },
      ]},
      explanation: 'Mudar o label e rodar de novo muda o nome na tela inicial.',
    },
    {
      id: 'KT-M2-Q6', type: 'true_false',
      prompt: 'O Package name pode ser trocado à vontade depois de o app estar na loja.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O pacote é a identidade do app na loja e no aparelho. Trocar faz dele outro aplicativo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'br.clube.app é o nome do app no mundo; por isso se escolhe com cuidado.',
    },
    {
      id: 'KT-M2-Q7', type: 'ordering',
      prompt: 'Ordene o caminho do código até rodar no Android.',
      data: { items: [
        { id: 'a', text: 'Escrever o .kt', order: 1 },
        { id: 'b', text: 'O kotlinc gerar o bytecode', order: 2 },
        { id: 'c', text: 'O d8 transformar em DEX', order: 3 },
        { id: 'd', text: 'O ART rodar no aparelho', order: 4 },
      ]},
      explanation: 'O Android não usa a JVM, mas parte do mesmo bytecode.',
    },
    {
      id: 'KT-M2-Q8', type: 'scenario',
      prompt: 'Alguém sobrescreveu o onCreate e esqueceu o super.onCreate. O que acontece ao abrir?',
      data: { scenarios: [
        { id: 'a', text: 'O app cai na hora.', correct: true },
        { id: 'b', text: 'Abre normalmente, sem a barra do alto.', porque: 'O Android confere que o super foi chamado e derruba a atividade que não chamou.' },
        { id: 'c', text: 'Não compila.', porque: 'Compila: o compilador não sabe que o super é obrigatório. O Android é que cobra, rodando.' },
        { id: 'd', text: 'Abre com a tela em branco.', porque: 'Não chega a abrir: a falta do super derruba a atividade antes.' },
      ]},
      explanation: 'O super.onCreate faz a parte do Android, e ele verifica que ela foi feita.',
    },
  ],

  /* ── Módulo 3 — Interface com componentes nativos ── */
  'm3-teoria': [
    {
      id: 'KT-M3-Q1', type: 'multiple_choice',
      prompt: 'Em Compose, o que é uma função marcada com @Composable?',
      data: { options: [
        { id: 'a', text: 'Uma função que descreve um pedaço da tela.', correct: true },
        { id: 'b', text: 'Uma função que roda em segundo plano.', porque: 'Ela roda para desenhar a tela, e não escondida.' },
        { id: 'c', text: 'Uma classe que guarda dados.', porque: 'Quem guarda dados é a data class. A função Composable descreve tela.' },
        { id: 'd', text: 'Uma função que só roda uma vez.', porque: 'Ela roda de novo a cada recomposição, sempre que um estado que ela lê muda.' },
      ]},
      explanation: 'É o build do Flutter, escrito como função.',
    },
    {
      id: 'KT-M3-Q2', type: 'scenario',
      prompt: 'Alguém escreveu Text("Olá") direto no onCreate, fora do setContent. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Não compila.', correct: true },
        { id: 'b', text: 'O texto aparece no alto da tela.', porque: 'O Text é Composable, e o onCreate não é. O compilador recusa antes de rodar.' },
        { id: 'c', text: 'O texto vai para o Logcat.', porque: 'Quem escreve no Logcat é o Log. O Text é uma peça de tela, e ali nem compila.' },
        { id: 'd', text: 'O app abre e cai.', porque: 'Nem chega a abrir: o erro é de compilação.' },
      ]},
      explanation: 'Composable só se chama de dentro de outro Composable, ou do setContent.',
    },
    {
      id: 'KT-M3-Q3', type: 'multiple_choice',
      prompt: 'Qual a diferença entre Column e LazyColumn?',
      data: { options: [
        { id: 'a', text: 'A LazyColumn desenha só o que aparece, e rola.', correct: true },
        { id: 'b', text: 'A LazyColumn é mais lenta, e mais bonita.', porque: 'Ela é feita para listas grandes: desenha só o que cabe na tela.' },
        { id: 'c', text: 'A Column só aceita texto.', porque: 'A Column aceita qualquer componente. Ela só não rola nem desenha sob demanda.' },
        { id: 'd', text: 'Nenhuma: são dois nomes para a mesma coisa.', porque: 'A Column desenha tudo de uma vez; numa lista de cem itens isso pesa.' },
      ]},
      explanation: 'É a diferença entre a Column e o ListView.builder do Flutter.',
    },
    {
      id: 'KT-M3-Q4', type: 'true_false',
      prompt: 'Os componentes do Material 3 em Compose são os mesmos que o próprio Android usa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'São os componentes nativos do Android: o Compose é o kit de telas do próprio sistema.' },
      ]},
      explanation: 'É por isso que se chama interface com componentes nativos.',
    },
    {
      id: 'KT-M3-Q5', type: 'scenario',
      prompt: 'A lista do Scaffold começa escondida atrás da barra do alto. O que faltou?',
      data: { scenarios: [
        { id: 'a', text: 'Usar o padding que o Scaffold entrega.', correct: true },
        { id: 'b', text: 'Pôr a lista dentro de uma Row.', porque: 'A Row põe lado a lado. O espaço das barras vem no padding do Scaffold.' },
        { id: 'c', text: 'Tirar a TopAppBar.', porque: 'Resolveria escondendo a barra. O certo é usar o padding que diz quanto ela ocupa.' },
        { id: 'd', text: 'Trocar a LazyColumn por Column.', porque: 'A Column ficaria atrás da barra igual. O que falta é o padding.' },
      ]},
      explanation: 'O conteúdo do Scaffold recebe o padding das barras; é para usar.',
    },
    {
      id: 'KT-M3-Q6', type: 'true_false',
      prompt: 'No Modifier, a ordem em que padding e background aparecem não muda nada.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A ordem muda: o background antes do padding pinta o espaço também; depois, não.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Cada Modifier se aplica ao que veio antes dele na corrente.',
    },
    {
      id: 'KT-M3-Q7', type: 'matching',
      prompt: 'Ligue cada componente ao que ele faz.',
      data: { pairs: [
        { left: 'Scaffold', right: 'Arruma barra, botão e conteúdo' },
        { left: 'Row', right: 'Põe lado a lado' },
        { left: 'Card', right: 'Agrupa o que é de um item' },
        { left: 'OutlinedTextField', right: 'Campo para digitar' },
      ]},
      explanation: 'Quase toda tela se monta com essas peças.',
    },
    {
      id: 'KT-M3-Q8', type: 'scenario',
      prompt: 'A tela mostra um cartão para cada unidade, escrito à mão. A secretaria manda uma unidade nova. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'A nova não aparece até alguém mudar o código.', correct: true },
        { id: 'b', text: 'Aparece sozinha, no fim.', porque: 'Os cartões escritos à mão não leem a lista. Só o items(unidades) acompanha.' },
        { id: 'c', text: 'O app cai.', porque: 'Não cai: ele só continua mostrando os cartões de antes.' },
        { id: 'd', text: 'Aparece no lugar da primeira.', porque: 'Nada é lido da lista: a tela fica como foi escrita.' },
      ]},
      explanation: 'Monte a tela a partir dos dados, e ela acompanha os dados.',
    },
  ],

  /* ── Módulo 4 — Estado, remember e recomposição ── */
  'm4-teoria': [
    {
      id: 'KT-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é recomposição?',
      data: { options: [
        { id: 'a', text: 'Rodar de novo a função, para a tela mostrar o novo.', correct: true },
        { id: 'b', text: 'Compilar o app de novo.', porque: 'Nada é compilado: a função que descreve a tela roda outra vez, com o app aberto.' },
        { id: 'c', text: 'Reiniciar a atividade.', porque: 'Reiniciar a atividade é o que girar faz. A recomposição acontece dentro da mesma.' },
        { id: 'd', text: 'Desfazer a última mudança.', porque: 'Recompor é desenhar de novo com os valores de agora, e não voltar atrás.' },
      ]},
      explanation: 'Um estado mudou, a função que o lê roda de novo.',
    },
    {
      id: 'KT-M4-Q2', type: 'scenario',
      prompt: 'O botão faz contador++, com var contador = 0 comum. O Logcat mostra a conta subindo, e a tela continua em 0. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Uma variável comum não avisa o Compose.', correct: true },
        { id: 'b', text: 'O Logcat está atrasado.', porque: 'O Logcat está certo: a conta sobe. A tela não sabe que precisa ser redesenhada.' },
        { id: 'c', text: 'O botão está desligado.', porque: 'O clique chega: a conta sobe. Falta um estado para chamar a recomposição.' },
        { id: 'd', text: 'Falta o super no onCreate.', porque: 'Sem o super o app nem abriria. O que falta é o mutableStateOf.' },
      ]},
      explanation: 'Só o estado criado com mutableStateOf faz o Compose redesenhar.',
    },
    {
      id: 'KT-M4-Q3', type: 'scenario',
      prompt: 'O contador usa mutableStateOf(0) sem remember. A cada toque, a tela mostra 0 de novo. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Cada recomposição cria um estado novo, com 0.', correct: true },
        { id: 'b', text: 'O mutableStateOf só aceita textos.', porque: 'Ele aceita qualquer tipo. O problema é ser criado de novo a cada vez.' },
        { id: 'c', text: 'O toque não chega ao botão.', porque: 'O toque chega e muda o estado — que a recomposição seguinte joga fora.' },
        { id: 'd', text: 'O Compose não aceita números.', porque: 'Aceita. O que faltou foi guardar o estado entre uma vez e outra.' },
      ]},
      explanation: 'O remember guarda o estado de uma recomposição para a outra.',
    },
    {
      id: 'KT-M4-Q4', type: 'true_false',
      prompt: 'O remember guarda o valor pelo lugar da chamada na tela, e não pelo nome da variável.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'A composição guarda pelo lugar. É por isso que a chave da lista importa.' },
      ]},
      explanation: 'Trocar o nome da variável não muda nada; mudar de lugar, muda.',
    },
    {
      id: 'KT-M4-Q5', type: 'multiple_choice',
      prompt: 'Para que serve elevar o estado?',
      data: { options: [
        { id: 'a', text: 'Para mais de um pedaço da tela ver o mesmo estado.', correct: true },
        { id: 'b', text: 'Para o estado sobreviver a girar.', porque: 'Quem sobrevive a girar é o rememberSaveable ou o ViewModel. Elevar é sobre quem enxerga.' },
        { id: 'c', text: 'Para o app gastar menos memória.', porque: 'Não é sobre memória: é sobre o estado ficar onde quem precisa dele alcança.' },
        { id: 'd', text: 'Para o estado ir para o disco.', porque: 'Elevar é subir para o componente pai, e não gravar.' },
      ]},
      explanation: 'O Limpar não alcança a marca guardada dentro de cada linha; no pai, alcança.',
    },
    {
      id: 'KT-M4-Q6', type: 'scenario',
      prompt: 'Cada linha da LazyColumn guarda a sua marca, sem chave. Marcam a Bia, a segunda, e tiram a Ana, a primeira. Quem fica marcado?',
      data: { scenarios: [
        { id: 'a', text: 'Quem passou a ser a segunda.', correct: true },
        { id: 'b', text: 'A Bia, como deveria.', porque: 'Sem chave, o estado fica com a posição. A Bia vira a primeira e herda a marca da Ana.' },
        { id: 'c', text: 'Ninguém: as marcas se apagam.', porque: 'As marcas ficam, cada uma na sua posição. É por isso que pulam de pessoa.' },
        { id: 'd', text: 'Todo mundo.', porque: 'Só a posição que estava marcada continua marcada.' },
      ]},
      explanation: 'A chave liga o estado ao item, e não à posição.',
    },
    {
      id: 'KT-M4-Q7', type: 'true_false',
      prompt: 'Uma lista comum, de mutableListOf, redesenha a tela quando se faz add nela.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A lista comum muda calada. Quem avisa o Compose é a mutableStateListOf.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Para uma lista que muda a tela, mutableStateListOf.',
    },
    {
      id: 'KT-M4-Q8', type: 'ordering',
      prompt: 'Ordene o que acontece quando se toca num botão que faz presentes++, com presentes num estado.',
      data: { items: [
        { id: 'a', text: 'O onClick roda', order: 1 },
        { id: 'b', text: 'O estado muda de valor', order: 2 },
        { id: 'c', text: 'O Compose recompõe quem o lê', order: 3 },
        { id: 'd', text: 'A tela mostra o número novo', order: 4 },
      ]},
      explanation: 'É o mesmo caminho do setState no Flutter, sem precisar chamar nada.',
    },
  ],

  /* ── Módulo 5 — Ciclo de vida e preservação dos dados ── */
  'm5-teoria': [
    {
      id: 'KT-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é o ciclo de vida de uma atividade?',
      data: { options: [
        { id: 'a', text: 'Os estados por que ela passa, e os avisos de cada um.', correct: true },
        { id: 'b', text: 'Quanto tempo ela fica aberta.', porque: 'Não é sobre tempo: é sobre os estados — criada, visível, na frente — e os métodos que o Android chama.' },
        { id: 'c', text: 'A ordem das telas do app.', porque: 'A ordem das telas é navegação. O ciclo é de uma atividade só.' },
        { id: 'd', text: 'A versão do Android em que ela roda.', porque: 'Isso é o SDK. O ciclo de vida existe em toda versão.' },
      ]},
      explanation: 'onCreate, onStart, onResume, onPause, onStop, onDestroy.',
    },
    {
      id: 'KT-M5-Q2', type: 'ordering',
      prompt: 'Ordene os métodos chamados quando o app abre e depois se gira o aparelho.',
      data: { items: [
        { id: 'a', text: 'onCreate', order: 1 },
        { id: 'b', text: 'onResume', order: 2 },
        { id: 'c', text: 'onPause', order: 3 },
        { id: 'd', text: 'onDestroy', order: 4 },
        { id: 'e', text: 'onCreate da atividade nova', order: 5 },
      ]},
      explanation: 'Girar destrói a atividade e cria outra; o ciclo passa inteiro.',
    },
    {
      id: 'KT-M5-Q3', type: 'scenario',
      prompt: 'A pessoa digita o nome num campo guardado com remember e gira o aparelho. O que acontece com o nome?',
      data: { scenarios: [
        { id: 'a', text: 'Some, porque a atividade foi recriada.', correct: true },
        { id: 'b', text: 'Fica, porque o remember guarda.', porque: 'O remember guarda na composição, que morre com a atividade. Girar cria outra.' },
        { id: 'c', text: 'Vai para o Logcat.', porque: 'Nada vai para o Logcat sozinho. O nome simplesmente se perde.' },
        { id: 'd', text: 'O app cai.', porque: 'Não cai: ele volta com o campo vazio, o que é pior, porque ninguém percebe o porquê.' },
      ]},
      explanation: 'Para sobreviver a girar, rememberSaveable ou ViewModel.',
    },
    {
      id: 'KT-M5-Q4', type: 'scenario',
      prompt: 'Com o app em segundo plano, o sistema encerrou o processo. A pessoa volta. O que reaparece?',
      data: { scenarios: [
        { id: 'a', text: 'O rememberSaveable, e o que estiver no disco.', correct: true },
        { id: 'b', text: 'O ViewModel, e o que estiver no disco.', porque: 'O ViewModel morava no processo que morreu. O pacote salvo, não: ele volta.' },
        { id: 'c', text: 'Tudo, porque o app só estava parado.', porque: 'O processo foi encerrado de verdade. Só volta o que foi salvo fora dele.' },
        { id: 'd', text: 'Nada: o app abre do zero.', porque: 'O Android entrega o pacote salvo à atividade nova, e o disco continua lá.' },
      ]},
      explanation: 'É a diferença que o ViewModel não cobre e o rememberSaveable cobre.',
    },
    {
      id: 'KT-M5-Q5', type: 'true_false',
      prompt: 'O ViewModel continua com os dados depois de o aparelho girar.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Ele foi feito para isso: o Android o guarda fora da atividade que girar destrói.' },
      ]},
      explanation: 'O ViewModel atravessa a rotação; morre ao fechar o app ou com o processo.',
    },
    {
      id: 'KT-M5-Q6', type: 'true_false',
      prompt: 'Quando o sistema encerra o processo em segundo plano, o onDestroy é chamado antes.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Nenhum método é chamado: o processo simplesmente deixa de existir.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Por isso não se deixa para salvar no onDestroy o que não pode se perder.',
    },
    {
      id: 'KT-M5-Q7', type: 'scenario',
      prompt: 'Uma lista de estado, de mutableStateListOf, foi guardada com rememberSaveable. O que acontece ao girar?',
      data: { scenarios: [
        { id: 'a', text: 'O app cai, porque ela não cabe no pacote salvo.', correct: true },
        { id: 'b', text: 'A lista volta inteira.', porque: 'O pacote só aceita o que o Android sabe guardar, e essa lista não está entre eles.' },
        { id: 'c', text: 'A lista volta vazia.', porque: 'Nem chega a voltar: ao tentar salvar, o Compose recusa e o app cai.' },
        { id: 'd', text: 'Nada muda: ela nem é recriada.', porque: 'Girar recria a atividade; é na hora de salvar que o erro aparece.' },
      ]},
      explanation: 'Para uma lista assim, ViewModel.',
    },
    {
      id: 'KT-M5-Q8', type: 'multiple_choice',
      prompt: 'Onde guardar o que precisa sobreviver até a fechar o app?',
      data: { options: [
        { id: 'a', text: 'No disco, como o SharedPreferences.', correct: true },
        { id: 'b', text: 'No ViewModel.', porque: 'Fechar o app descarta o ViewModel. Só o disco sobrevive a fechar.' },
        { id: 'c', text: 'No rememberSaveable.', porque: 'O pacote salvo some quando a pessoa fecha o app de propósito.' },
        { id: 'd', text: 'Numa variável fora da classe.', porque: 'Ela mora no processo, e o processo acaba ao fechar.' },
      ]},
      explanation: 'Girar, ser encerrado e fechar: só o disco atravessa os três.',
    },
  ],

  /* ── Módulo 6 — Permissão e câmera ── */
  'm6-teoria': [
    {
      id: 'KT-M6-Q1', type: 'multiple_choice',
      prompt: 'O que é uma permissão, no Android?',
      data: { options: [
        { id: 'a', text: 'A autorização para usar algo que é da pessoa.', correct: true },
        { id: 'b', text: 'A senha da conta do Google.', porque: 'A permissão não tem senha: é a pessoa dizendo sim ou não ao app.' },
        { id: 'c', text: 'Um arquivo que o app baixa da loja.', porque: 'Não é arquivo: é uma decisão da pessoa, guardada pelo Android.' },
        { id: 'd', text: 'A licença do Android Studio.', porque: 'A permissão é do app, no aparelho, e não da ferramenta.' },
      ]},
      explanation: 'Câmera, microfone, localização: a pessoa decide quem usa.',
    },
    {
      id: 'KT-M6-Q2', type: 'scenario',
      prompt: 'O app pede a câmera, mas esqueceram a linha uses-permission no manifesto. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O pedido volta não, sem caixa nenhuma.', correct: true },
        { id: 'b', text: 'A caixa aparece normalmente.', porque: 'O Android só pergunta pelo que o manifesto declara. Sem a linha, ele responde não.' },
        { id: 'c', text: 'O app não compila.', porque: 'Compila: o manifesto não é conferido contra o pedido. A falta aparece rodando.' },
        { id: 'd', text: 'A câmera abre sem perguntar.', porque: 'Pelo contrário: sem a declaração, a resposta é sempre não.' },
      ]},
      explanation: 'As duas partes são necessárias: a linha no manifesto e o pedido no código.',
    },
    {
      id: 'KT-M6-Q3', type: 'scenario',
      prompt: 'O manifesto declara a câmera, e o botão abre a câmera direto, sem pedir. O que acontece ao tocar?',
      data: { scenarios: [
        { id: 'a', text: 'O app cai com SecurityException.', correct: true },
        { id: 'b', text: 'A câmera abre normalmente.', porque: 'Quem declara a câmera tem de pedi-la. Sem a permissão, abrir é proibido.' },
        { id: 'c', text: 'A caixa de permissão aparece sozinha.', porque: 'A caixa só aparece quando o app pede. Abrir direto não pede nada.' },
        { id: 'd', text: 'A foto vem nula, sem erro.', porque: 'Nula ela vem quando a pessoa cancela. Aqui o Android recusa e o app cai.' },
      ]},
      explanation: 'Declarar e não pedir é a armadilha clássica da câmera.',
    },
    {
      id: 'KT-M6-Q4', type: 'true_false',
      prompt: 'O resultado do pedido de permissão volta na mesma linha do launch.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Ele chega depois, no bloco passado ao rememberLauncherForActivityResult, quando a pessoa responde.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A resposta é da pessoa, e a pessoa leva o tempo dela.',
    },
    {
      id: 'KT-M6-Q5', type: 'multiple_choice',
      prompt: 'Qual o melhor momento para pedir a permissão da câmera?',
      data: { options: [
        { id: 'a', text: 'Quando a pessoa toca no botão da foto.', correct: true },
        { id: 'b', text: 'Assim que o app abre.', porque: 'Pedir na abertura não diz para quê. Quem não entende o pedido nega.' },
        { id: 'c', text: 'Na hora de instalar.', porque: 'As permissões perigosas se pedem rodando, e não na instalação.' },
        { id: 'd', text: 'Depois de tirar a foto.', porque: 'Sem a permissão, a foto não sai. O pedido vem antes.' },
      ]},
      explanation: 'Pedido na hora de usar se explica sozinho.',
    },
    {
      id: 'KT-M6-Q6', type: 'true_false',
      prompt: 'Depois de uma recusa, shouldShowRequestPermissionRationale diz que vale explicar antes de pedir de novo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É para isso que ele existe: depois de um não, ele passa a dizer verdadeiro.' },
      ]},
      explanation: 'A explicação é do app; a caixa, do Android.',
    },
    {
      id: 'KT-M6-Q7', type: 'scenario',
      prompt: 'A pessoa negou a câmera duas vezes. O app pede de novo. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Volta não na hora, sem caixa.', correct: true },
        { id: 'b', text: 'A caixa aparece de novo.', porque: 'Depois da segunda recusa o Android para de perguntar, para o app não insistir.' },
        { id: 'c', text: 'O app cai.', porque: 'Não cai: o pedido simplesmente volta não.' },
        { id: 'd', text: 'A câmera abre.', porque: 'A pessoa disse não duas vezes. Só as configurações mudam isso agora.' },
      ]},
      explanation: 'A partir daí, o caminho é a pessoa ir às configurações do app.',
    },
    {
      id: 'KT-M6-Q8', type: 'matching',
      prompt: 'Ligue cada resposta da caixa ao que ela faz.',
      data: { pairs: [
        { left: 'Durante o uso do app', right: 'Vale até a pessoa mudar' },
        { left: 'Apenas esta vez', right: 'Vale até o app ser encerrado' },
        { left: 'Não permitir', right: 'O pedido volta não' },
        { left: 'Segunda recusa', right: 'A caixa não aparece mais' },
      ]},
      explanation: 'Quem decide é a pessoa, e o app trata as três respostas.',
    },
  ],

  /* ── Módulo 7 — Sensor e armazenamento ── */
  'm7-teoria': [
    {
      id: 'KT-M7-Q1', type: 'multiple_choice',
      prompt: 'Onde chega cada leitura nova do sensor de luz?',
      data: { options: [
        { id: 'a', text: 'No onSensorChanged do ouvinte.', correct: true },
        { id: 'b', text: 'No onCreate da atividade.', porque: 'O onCreate roda uma vez. As leituras chegam muitas vezes, no ouvinte.' },
        { id: 'c', text: 'No Logcat, sozinha.', porque: 'Nada vai para o Logcat sem um Log. A leitura chega no ouvinte registrado.' },
        { id: 'd', text: 'No manifesto.', porque: 'O manifesto é lido antes de abrir; não recebe nada rodando.' },
      ]},
      explanation: 'O ouvinte se registra, e o Android o avisa a cada mudança.',
    },
    {
      id: 'KT-M7-Q2', type: 'scenario',
      prompt: 'O ouvinte do sensor é registrado no onCreate e nunca desregistrado. A pessoa gira o aparelho três vezes. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Ficam quatro ouvintes, três de telas mortas.', correct: true },
        { id: 'b', text: 'Fica um ouvinte só.', porque: 'Cada atividade nova registra o seu, e os das velhas não saem.' },
        { id: 'c', text: 'O sensor para de funcionar.', porque: 'Ele funciona, e demais: entrega leituras para quatro ouvintes.' },
        { id: 'd', text: 'Não compila.', porque: 'Compila e roda. O vazamento só aparece com o tempo, na bateria.' },
      ]},
      explanation: 'Registrar no onResume e desregistrar no onPause.',
    },
    {
      id: 'KT-M7-Q3', type: 'true_false',
      prompt: 'O sensor de luz precisa de permissão da pessoa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A luz do ambiente não revela nada da pessoa, e o sensor se lê sem pedir.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Permissão é para o que mexe com a privacidade: câmera, microfone, localização.',
    },
    {
      id: 'KT-M7-Q4', type: 'multiple_choice',
      prompt: 'Por que desregistrar o sensor no onPause?',
      data: { options: [
        { id: 'a', text: 'Para não gastar bateria com o app fora da tela.', correct: true },
        { id: 'b', text: 'Porque o sensor quebra se ficar ligado.', porque: 'Ele não quebra. Ligado à toa, só gasta bateria.' },
        { id: 'c', text: 'Porque o onPause é o último método.', porque: 'O último é o onDestroy. O onPause é o par do onResume, onde se registrou.' },
        { id: 'd', text: 'Para o valor ir para o disco.', porque: 'Desregistrar não grava nada. Quem grava é o SharedPreferences.' },
      ]},
      explanation: 'O que se liga num método do ciclo se desliga no par dele.',
    },
    {
      id: 'KT-M7-Q5', type: 'scenario',
      prompt: 'O app lê prefs.getInt("maior", 0) na primeira vez que roda, sem nada gravado. O que vem?',
      data: { scenarios: [
        { id: 'a', text: '0, o padrão.', correct: true },
        { id: 'b', text: 'null.', porque: 'O getInt devolve Int, sem nulo: quando não há nada, vem o padrão.' },
        { id: 'c', text: 'Um erro, porque a chave não existe.', porque: 'Não existir é normal na primeira vez. É para isso que o padrão existe.' },
        { id: 'd', text: 'O maior Int que existe.', porque: 'Vem exatamente o padrão que se passou.' },
      ]},
      explanation: 'O segundo argumento é o que vem quando nada foi gravado.',
    },
    {
      id: 'KT-M7-Q6', type: 'true_false',
      prompt: 'O que está no SharedPreferences sobrevive a fechar o app.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Ele mora no armazenamento do aparelho: só some se o app for desinstalado.' },
      ]},
      explanation: 'É o único dos quatro jeitos que atravessa fechar.',
    },
    {
      id: 'KT-M7-Q7', type: 'scenario',
      prompt: 'O código faz prefs.edit().putInt("maior", 900), sem mais nada. Fecham e abrem o app. O que o getInt devolve?',
      data: { scenarios: [
        { id: 'a', text: 'O que estava antes: nada foi gravado.', correct: true },
        { id: 'b', text: '900.', porque: 'O editor só grava com apply ou commit no fim. Sem eles, a mudança se perde.' },
        { id: 'c', text: 'Um erro.', porque: 'Não há erro: a mudança simplesmente não foi gravada.' },
        { id: 'd', text: 'null.', porque: 'O getInt não devolve nulo. Vem o que estava, ou o padrão.' },
      ]},
      explanation: 'edit, put, e apply no fim.',
    },
    {
      id: 'KT-M7-Q8', type: 'matching',
      prompt: 'Ligue cada peça do sensor ao que ela faz.',
      data: { pairs: [
        { left: 'SensorManager', right: 'Dá acesso aos sensores' },
        { left: 'getDefaultSensor', right: 'Pega o sensor de um tipo' },
        { left: 'registerListener', right: 'Começa a receber leituras' },
        { left: 'event.values[0]', right: 'A luz, em lux' },
      ]},
      explanation: 'Do serviço ao número: quatro passos.',
    },
  ],

  /* ── Módulo 8 — Nativo e multiplataforma ── */
  'm8-teoria': [
    {
      id: 'KT-M8-Q1', type: 'multiple_choice',
      prompt: 'O que é um aplicativo nativo?',
      data: { options: [
        { id: 'a', text: 'Um app escrito com as ferramentas do próprio sistema.', correct: true },
        { id: 'b', text: 'Um app que já vem instalado no celular.', porque: 'Vir de fábrica não é o que o faz nativo: é ser escrito na língua do sistema.' },
        { id: 'c', text: 'Um app que funciona sem internet.', porque: 'Funcionar sem internet é outra coisa. Nativo é sobre a linguagem e as ferramentas.' },
        { id: 'd', text: 'Um app feito no Brasil.', porque: 'Nativo aqui é do sistema, e não do país.' },
      ]},
      explanation: 'Kotlin para o Android, Swift para o iPhone.',
    },
    {
      id: 'KT-M8-Q2', type: 'scenario',
      prompt: 'O clube quer o mesmo app no Android e no iPhone, e só tem uma pessoa para mantê-lo. O que pesa mais?',
      data: { scenarios: [
        { id: 'a', text: 'Um código só para os dois, multiplataforma.', correct: true },
        { id: 'b', text: 'Dois apps nativos, para cada um ficar perfeito.', porque: 'São dois programas, em duas linguagens, para uma pessoa só manter iguais.' },
        { id: 'c', text: 'Só o de Android, em Kotlin.', porque: 'Deixaria de fora quem tem iPhone, que o clube quer alcançar.' },
        { id: 'd', text: 'Não dá para fazer app nos dois.', porque: 'Dá: é exatamente o que o multiplataforma resolve.' },
      ]},
      explanation: 'A escolha sai da pergunta; aqui, o trabalho pesa mais.',
    },
    {
      id: 'KT-M8-Q3', type: 'true_false',
      prompt: 'Um aplicativo multiplataforma não consegue usar a câmera do celular.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Consegue, por plugins escritos em Kotlin e Swift por baixo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'É um dos mitos mais comuns sobre o multiplataforma.',
    },
    {
      id: 'KT-M8-Q4', type: 'true_false',
      prompt: 'Um recurso novo do Android pode ser usado no app nativo no dia em que sai.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O nativo chama a API do sistema direto, sem esperar plugin nenhum.' },
      ]},
      explanation: 'É uma das vantagens do nativo.',
    },
    {
      id: 'KT-M8-Q5', type: 'multiple_choice',
      prompt: 'Qual destas é uma desvantagem do nativo, comparado ao multiplataforma?',
      data: { options: [
        { id: 'a', text: 'Ter de escrever o app de novo para o iPhone.', correct: true },
        { id: 'b', text: 'Não poder usar os sensores.', porque: 'O nativo usa todos os sensores, direto. Essa não é desvantagem dele.' },
        { id: 'c', text: 'Não poder ir para a Play Store.', porque: 'O nativo vai para a loja como qualquer app.' },
        { id: 'd', text: 'Ser sempre mais lento.', porque: 'O nativo não é mais lento: não tem camada no meio.' },
      ]},
      explanation: 'O preço do nativo é o trabalho dobrado.',
    },
    {
      id: 'KT-M8-Q6', type: 'scenario',
      prompt: 'O Flutter da CC-MB002 desenhou o mesmo app no Android e no iPhone. Como ele resolve a diferença entre os sistemas?',
      data: { scenarios: [
        { id: 'a', text: 'Ele mesmo desenha cada componente.', correct: true },
        { id: 'b', text: 'Ele converte o app para Kotlin e Swift.', porque: 'O Flutter compila o Dart para código de máquina e desenha tudo com o próprio motor.' },
        { id: 'c', text: 'Ele usa os botões de cada sistema.', porque: 'Esse é o jeito do React Native. O Flutter desenha os dele.' },
        { id: 'd', text: 'Ele roda num servidor e manda a tela.', porque: 'Roda no aparelho, compilado para ele.' },
      ]},
      explanation: 'É por isso que o app Flutter leva o motor junto, e fica maior.',
    },
    {
      id: 'KT-M8-Q7', type: 'matching',
      prompt: 'Ligue cada ferramenta ao tipo de desenvolvimento.',
      data: { pairs: [
        { left: 'Kotlin e Compose', right: 'Nativo de Android' },
        { left: 'Swift e Xcode', right: 'Nativo de iPhone' },
        { left: 'Flutter', right: 'Multiplataforma com motor próprio' },
        { left: 'React Native', right: 'Multiplataforma com peças do sistema' },
      ]},
      explanation: 'Dois nativos, dois multiplataforma.',
    },
  ],

  /* ── Módulo 9 — Planejar e demonstrar ── */
  'm9-teoria': [
    {
      id: 'KT-M9-Q1', type: 'scenario',
      prompt: 'No diário, as anotações precisam continuar lá depois de fechar o app. Onde guardá-las?',
      data: { scenarios: [
        { id: 'a', text: 'No disco, com SharedPreferences.', correct: true },
        { id: 'b', text: 'Num ViewModel.', porque: 'O ViewModel atravessa girar, mas morre ao fechar o app.' },
        { id: 'c', text: 'Num rememberSaveable.', porque: 'O pacote salvo some quando a pessoa fecha o app.' },
        { id: 'd', text: 'Num remember.', porque: 'O remember não atravessa nem girar.' },
      ]},
      explanation: 'A pergunta do que sobrevive a quê escolhe onde guardar.',
    },
    {
      id: 'KT-M9-Q2', type: 'scenario',
      prompt: 'O texto que a pessoa está digitando no campo do diário precisa sobreviver a girar. O que basta?',
      data: { scenarios: [
        { id: 'a', text: 'rememberSaveable.', correct: true },
        { id: 'b', text: 'remember.', porque: 'O remember some com a atividade que girar destrói.' },
        { id: 'c', text: 'Uma variável comum.', porque: 'Ela nem redesenha a tela, quanto mais sobrevive a girar.' },
        { id: 'd', text: 'O manifesto.', porque: 'O manifesto não guarda dado nenhum do app rodando.' },
      ]},
      explanation: 'Um texto cabe no pacote salvo.',
    },
    {
      id: 'KT-M9-Q3', type: 'true_false',
      prompt: 'Na demonstração, girar o aparelho e fechar o app são jeitos de provar que os dados ficam.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'São justamente os momentos em que os dados se perdem, quando não estão no lugar certo.' },
      ]},
      explanation: 'O examinador quer ver o app sobreviver ao que o aparelho faz.',
    },
    {
      id: 'KT-M9-Q4', type: 'true_false',
      prompt: 'Um app que pede a câmera precisa declará-la só no código, e não no manifesto.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'São as duas partes: a linha no manifesto e o pedido no código.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Sem a linha no manifesto, o pedido volta não.',
    },
    {
      id: 'KT-M9-Q5', type: 'multiple_choice',
      prompt: 'O que mostrar no Logcat durante a demonstração?',
      data: { options: [
        { id: 'a', text: 'As linhas que o app escreveu, como prova do que fez.', correct: true },
        { id: 'b', text: 'O código-fonte do app.', porque: 'O código está no editor. O Logcat mostra o que aconteceu rodando.' },
        { id: 'c', text: 'A lista de apps do aparelho.', porque: 'O Logcat é o console do app, e não uma lista de apps.' },
        { id: 'd', text: 'O manifesto.', porque: 'O manifesto se lê no editor; o Logcat mostra o app rodando.' },
      ]},
      explanation: 'O Logcat é a prova do que o app fez por dentro.',
    },
    {
      id: 'KT-M9-Q6', type: 'scenario',
      prompt: 'O Anotar põe na lista uma anotação em branco quando o campo está vazio. Como evitar?',
      data: { scenarios: [
        { id: 'a', text: 'Só acrescentar se o texto não estiver em branco.', correct: true },
        { id: 'b', text: 'Apagar o botão.', porque: 'Sem o botão não se anota nada. A conferência vai no clique.' },
        { id: 'c', text: 'Guardar a lista no disco.', porque: 'Gravar não impede a anotação vazia: só a grava também.' },
        { id: 'd', text: 'Trocar o OutlinedTextField por um Text.', porque: 'Um Text não aceita digitação. A conferência vai no Anotar.' },
      ]},
      explanation: 'if (texto.isNotBlank()) antes de acrescentar.',
    },
    {
      id: 'KT-M9-Q7', type: 'ordering',
      prompt: 'Ordene uma demonstração do diário.',
      data: { items: [
        { id: 'a', text: 'Abrir pelo ícone, com o nome do app', order: 1 },
        { id: 'b', text: 'Fazer duas anotações', order: 2 },
        { id: 'c', text: 'Girar o aparelho', order: 3 },
        { id: 'd', text: 'Fechar e abrir de novo', order: 4 },
      ]},
      explanation: 'Do mais simples ao que prova a persistência.',
    },
  ],
};
