/*
 * A vereda CC-MB004 Swift.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * Da CC-MB002. Quem chega aqui já fez um aplicativo em Flutter, que roda no
 * iPhone também: sabe o que é widget, estado e navegação. A vereda faz o
 * mesmo caminho na língua do próprio iPhone — o Swift conversando direto com
 * o iOS, e a interface escrita em SwiftUI.
 *
 * ── O motor ──────────────────────────────────────────────────────────────
 * O console roda no simulador de Swift (`swiftSimulado.ts`), conferido contra
 * o `swiftc` 6.0.3 no CI. O SwiftUI está escrito em Swift por cima
 * (`bibliotecasSwiftUI.ts`), e um hospedeiro faz o que o iOS faz na parte que
 * a vereda ensina: a tela que se redesenha quando o estado muda, a pilha de
 * navegação, o aparecer e o sumir de cada tela, girar e ir para o início sem
 * perder nada, e fechar o app, que perde tudo (`appIos.ts`). O CI compila cada
 * exemplo e cada solução de referência com o Xcode de verdade, num Mac.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A linguagem primeiro, porque nada se escreve sem ela, e com ela as três
 * definições que são dela: o opcional (2.1, com o 4.4), a estrutura e a
 * classe (2.2, com o 5) e o protocolo (2.3). Depois o Xcode: o ambiente (2.5),
 * o projeto no simulador (4.1) e o que se pede para publicar (3). E então a
 * tela: a interface declarativa (4.2), o estado e o ciclo de vida dela (2.4 e
 * 4.3), e o aplicativo (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_SWIFT } from './questoesDeSwift';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'opcional',
    topicos: [
      {
        id: 'swift-e-iphone',
        titulo: 'O Swift e o iPhone',
        resumo: 'A linguagem que a Apple criou, e o primeiro programa.',
        explicacao: [
          'O **Swift** é a linguagem com que se escreve para iPhone, iPad, Mac e Apple Watch. A Apple o criou em 2014, para substituir o Objective-C.',
          'Na CC-MB002, o Flutter desenhava a tela por cima do iOS. Aqui não há camada no meio: o Swift chama o iOS direto, e é isso que se chama **aplicativo nativo**.',
          'O programa de console é um arquivo `main.swift`, e ele começa na primeira linha — não precisa de função `main`. O `print` escreve uma linha, e não há ponto e vírgula no fim.',
        ],
        exemplo: `print("Olá, Clube Pioneiros!")
print("O Swift roda direto no iPhone.")`,
        exemploComo: 'swift',
        exemploSaida: 'Olá, Clube Pioneiros!\nO Swift roda direto no iPhone.',
        marcas: ['Swift', 'nativo', 'main.swift', 'print'],
      },
      {
        id: 'let-e-var',
        titulo: 'let, var e os tipos',
        resumo: 'O que não muda, o que muda, e o tipo que o Swift descobre sozinho.',
        explicacao: [
          '`let` cria um nome que **não muda** depois de criado — é o `final` do Dart. `var` cria um que pode mudar. Use `let` sempre que puder: o compilador até avisa quando um `var` nunca mudou.',
          'O tipo vem depois do nome, com dois-pontos: `let idade: Int = 12`. Quase sempre dá para não escrever: o Swift descobre pelo valor (`let idade = 12` já é `Int`).',
          'Dentro de um texto, `\\(nome)` põe o valor de uma variável, e `\\(pontos * 2)` o de uma conta.',
          'Como no Dart, o compilador confere tudo **antes** de rodar. Com um erro, nenhuma linha roda — nem as que vêm antes dele.',
        ],
        exemplo: `let nome = "Davi"
var pontos = 10
print("\\(nome) tem \\(pontos) pontos")
pontos += 5
nome = "Bia"`,
        exemploComo: 'swift',
        exemploSaida: "main.swift:5:1: error: cannot assign to value: 'nome' is a 'let' constant",
        atencao: 'O print da linha 3 não apareceu: com o erro da linha 5, o programa nem chega a rodar.',
        marcas: ['let', 'var', 'Int', 'String', 'interpolação'],
      },
      {
        id: 'opcional',
        titulo: 'O opcional',
        resumo: 'Um valor que pode estar lá ou não, e o tipo que diz isso.',
        explicacao: [
          'Um **opcional** é uma caixa que pode ter um valor dentro ou estar vazia. Vazia, ela vale `nil`. O tipo se escreve com `?`: `String?` é "um texto, ou nada".',
          'Um tipo sem `?` **nunca** é `nil`: o compilador recusa `var vagas: Int = nil`. É a mesma ideia do nulo seguro do Dart.',
          'Muita coisa devolve opcional porque pode falhar. `Int("12")` devolve `12`, mas `Int("doze")` devolve `nil` — não há número em "doze". E `readLine()` devolve `nil` quando a entrada acaba.',
          'Um opcional não se usa direto: `apelido.count` não compila se o apelido for `String?`. Primeiro se abre a caixa.',
        ],
        exemplo: `let idade = Int("12")
let outra = Int("doze")
print(idade)
print(outra)`,
        exemploComo: 'swift',
        exemploSaida: 'Optional(12)\nnil',
        atencao: 'O print escreve "Optional(12)", e não "12": a caixa ainda está fechada. O compilador até avisa isso.',
        marcas: ['opcional', 'nil', 'String?', 'Int("…")'],
      },
      {
        id: 'abrir-a-caixa',
        titulo: 'Abrir a caixa com segurança',
        resumo: 'if let, guard let e ??.',
        explicacao: [
          '`if let idade = Int(texto) { … }` abre a caixa: dentro das chaves, `idade` é um `Int` de verdade. Se a caixa estava vazia, o bloco não roda — e o `else` roda no lugar.',
          '`guard let nome = readLine() else { return … }` faz o contrário: se estiver vazia, **sai** da função na hora. Depois do `guard`, o `nome` vale até o fim da função. É o jeito de tratar o caso ruim primeiro e seguir com o bom.',
          '`??` dá um valor reserva: `apelido ?? "sem apelido"` é o apelido, ou o texto de reserva quando ele é `nil`.',
        ],
        exemplo: `func cumprimentar(_ nome: String?) -> String {
    guard let nome = nome else {
        return "Quem é você?"
    }
    return "Olá, \\(nome)!"
}

print(cumprimentar("Bia"))
print(cumprimentar(nil))

let apelido: String? = nil
print(apelido ?? "sem apelido")

if let idade = Int("11") {
    print("Daqui a um ano: \\(idade + 1)")
}`,
        exemploComo: 'swift',
        exemploSaida: 'Olá, Bia!\nQuem é você?\nsem apelido\nDaqui a um ano: 12',
        marcas: ['if let', 'guard let', '??', 'else'],
      },
      {
        id: 'exclamacao',
        titulo: 'O ponto de exclamação',
        resumo: 'O atalho que derruba o programa.',
        explicacao: [
          'O `!` depois de um opcional diz ao Swift: "confie em mim, aqui nunca é `nil`". Ele abre a caixa sem olhar.',
          'Quando a caixa está vazia, o programa **cai** na hora, com "Unexpectedly found nil while unwrapping an Optional value". Num aplicativo, o app fecha na mão de quem estava usando.',
          'O `!` existe, e quase sempre é o atalho errado: cada vez que ele aparece, alguém deixou de decidir o que fazer quando o valor falta.',
        ],
        exemplo: `let apelido: String? = nil
print("Ficha da Bia")
print(apelido!)`,
        exemploComo: 'swift',
        exemploSaida: 'Ficha da Bia\nclube/main.swift:3: Fatal error: Unexpectedly found nil while unwrapping an Optional value',
        atencao: 'Ao contrário do erro de compilação, aqui a linha 2 rodou: o programa só caiu quando chegou no !.',
        marcas: ['!', 'Fatal error', 'Unexpectedly found nil'],
      },
    ],
  },
  {
    id: 'estrutura',
    topicos: [
      {
        id: 'estrutura',
        titulo: 'Estrutura',
        resumo: 'struct: um tipo novo, feito de campos.',
        explicacao: [
          'Uma **estrutura** (`struct`) junta campos num tipo novo: `struct Ficha { var nome: String; var idade: Int }`. O Swift escreve sozinho o inicializador, com um rótulo por campo: `Ficha(nome: "Ana", idade: 12)`.',
          'Uma estrutura é um **valor**, como um número. Atribuir a outra variável faz uma **cópia**: mudar a cópia não mexe no original.',
          'Um método que muda um campo da estrutura leva a palavra `mutating` na frente — é o aviso de que chamar aquilo muda o valor.',
        ],
        exemplo: `struct Ficha {
    var nome: String
    var pontos: Int

    mutating func marcar(_ n: Int) {
        pontos += n
    }
}

let ana = Ficha(nome: "Ana", pontos: 10)
var copia = ana
copia.marcar(5)
print("Ana: \\(ana.pontos)")
print("Cópia: \\(copia.pontos)")`,
        exemploComo: 'swift',
        exemploSaida: 'Ana: 10\nCópia: 15',
        marcas: ['struct', 'valor', 'cópia', 'mutating'],
      },
      {
        id: 'classe',
        titulo: 'Classe',
        resumo: 'class: um objeto que todo mundo compartilha.',
        explicacao: [
          'Uma **classe** (`class`) também junta campos e métodos. A diferença está em atribuir: a variável não guarda o objeto, guarda **onde ele está**. Atribuir a outra variável dá a ela o mesmo endereço — é uma **referência**.',
          'Duas variáveis que apontam para o mesmo objeto veem a mesma mudança: mexer por uma aparece na outra.',
          'A classe não ganha inicializador de graça: escreve-se o `init`, com `self.nome = nome` para separar o campo do parâmetro. E uma classe pode **herdar** de outra, que a estrutura não pode.',
        ],
        exemplo: `class Unidade {
    var nome: String
    var conselheiro: String

    init(nome: String, conselheiro: String) {
        self.nome = nome
        self.conselheiro = conselheiro
    }
}

let aguia = Unidade(nome: "Águia", conselheiro: "Tia Rute")
let mesma = aguia
mesma.conselheiro = "Tio Davi"
print(aguia.conselheiro)`,
        exemploComo: 'swift',
        exemploSaida: 'Tio Davi',
        atencao: 'O conselheiro mudou pela variável mesma, e a águia viu: as duas são o mesmo objeto.',
        marcas: ['class', 'referência', 'init', 'self', 'herança'],
      },
      {
        id: 'quando-usar',
        titulo: 'Estrutura ou classe?',
        resumo: 'A pergunta que escolhe entre as duas.',
        explicacao: [
          'A pergunta é: **quando alguém mexer nisso, todo mundo deve ver?** Se cada um deve ter a sua cópia, é estrutura. Se todos olham para a mesma coisa, é classe.',
          'Uma ficha de inscrição é estrutura: quem guarda uma cópia antes de mudar quer a versão de antes intacta. Uma unidade do clube é classe: quando ela troca de conselheiro, todos os membros dela têm o conselheiro novo.',
          'Na dúvida, a Apple recomenda começar pela **estrutura**: cópias não surpreendem ninguém. E quase todo o SwiftUI é feito de estruturas — cada tela é uma `struct`.',
        ],
        exemplo: `struct Ficha {
    var especialidades: [String]
}

var ana = Ficha(especialidades: ["Nós"])
let antes = ana
ana.especialidades.append("Primeiros socorros")
print(antes.especialidades.count)
print(ana.especialidades.count)`,
        exemploComo: 'swift',
        exemploSaida: '1\n2',
        marcas: ['estrutura', 'classe', 'quando usar', 'cópia', 'compartilhar'],
      },
      {
        id: 'let-em-cada-uma',
        titulo: 'O let nas duas',
        resumo: 'Por que um let de classe deixa mudar o campo.',
        explicacao: [
          'Numa estrutura, `let` trava **tudo**: o valor inteiro, com todos os campos. `let p = Ponto(); p.x = 3` não compila.',
          'Numa classe, `let` trava só **o endereço**: a variável não pode apontar para outro objeto, mas os campos do objeto mudam à vontade. Foi assim que `mesma.conselheiro` mudou acima, com `mesma` sendo `let`.',
          'É mais um jeito de ler a diferença: a estrutura é o valor, e a classe é o objeto lá longe.',
        ],
        exemplo: `struct Ponto {
    var x = 0
}

let p = Ponto()
p.x = 3`,
        exemploComo: 'swift',
        exemploSaida: "main.swift:6:3: error: cannot assign to property: 'p' is a 'let' constant",
        marcas: ['let', 'estrutura', 'classe', 'imutável'],
      },
    ],
  },
  {
    id: 'protocolo',
    topicos: [
      {
        id: 'protocolo',
        titulo: 'Protocolo',
        resumo: 'Um contrato: o que um tipo promete ter.',
        explicacao: [
          'Um **protocolo** lista o que um tipo precisa ter — métodos e propriedades —, sem dizer como. `protocol Atividade { var nome: String { get }; func pontos() -> Int }` é o contrato.',
          'Um tipo **adota** o protocolo escrevendo o nome depois de dois-pontos: `struct Prova: Atividade`. A partir daí, o compilador cobra: se faltar um item do contrato, não compila.',
          'É parecido com a classe abstrata do Dart, com uma diferença grande: estrutura também adota protocolo, e um tipo adota quantos quiser.',
        ],
        exemplo: `protocol Atividade {
    var nome: String { get }
    func pontos() -> Int
}

struct Prova: Atividade {
    var nome: String
    var acertos: Int

    func pontos() -> Int {
        acertos * 10
    }
}

let prova = Prova(nome: "Nós", acertos: 4)
print("\\(prova.nome): \\(prova.pontos())")`,
        exemploComo: 'swift',
        exemploSaida: 'Nós: 40',
        marcas: ['protocol', 'contrato', 'adotar', 'conformar'],
      },
      {
        id: 'contrato-cobrado',
        titulo: 'O compilador cobra o contrato',
        resumo: 'Adotar e não cumprir não compila.',
        explicacao: [
          'Quem escreve `struct Corrida: Atividade` e esquece o `pontos()` recebe "does not conform to protocol". O erro aponta o tipo, e não a linha que falta.',
          'É a vantagem do contrato: quem usa uma `Atividade` sabe que ela tem `pontos()`, sem precisar olhar qual atividade é.',
        ],
        exemplo: `protocol Atividade {
    func pontos() -> Int
}

struct Corrida: Atividade {
    var colocacao: Int
}`,
        exemploComo: 'swift',
        exemploSaida: "main.swift:5:8: error: type 'Corrida' does not conform to protocol 'Atividade'",
        marcas: ['does not conform', 'contrato', 'compilador'],
      },
      {
        id: 'lista-de-protocolo',
        titulo: 'Uma lista de tipos diferentes',
        resumo: 'O protocolo como tipo.',
        explicacao: [
          'O protocolo também serve de tipo: `[Atividade]` é uma lista em que cada item pode ser de um tipo diferente, desde que todos cumpram o contrato.',
          'Percorrendo a lista, cada item responde ao `pontos()` do jeito dele — a prova conta acertos, a corrida conta a colocação. Quem soma não precisa saber qual é qual.',
        ],
        exemplo: `protocol Atividade {
    func pontos() -> Int
}

struct Prova: Atividade {
    var acertos: Int
    func pontos() -> Int { acertos * 10 }
}

struct Corrida: Atividade {
    var colocacao: Int
    func pontos() -> Int { colocacao == 1 ? 30 : 10 }
}

let gincana: [Atividade] = [Prova(acertos: 3), Corrida(colocacao: 1), Prova(acertos: 5)]
var total = 0
for atividade in gincana {
    total += atividade.pontos()
}
print("Total: \\(total)")`,
        exemploComo: 'swift',
        exemploSaida: 'Total: 110',
        marcas: ['[Atividade]', 'polimorfismo', 'for in'],
      },
      {
        id: 'extensao',
        titulo: 'Extensão',
        resumo: 'Um método escrito uma vez para todos que adotam.',
        explicacao: [
          'Uma **extensão** (`extension`) acrescenta métodos a um tipo que já existe. Feita num protocolo, ela dá o método a **todos** os tipos que o adotam.',
          'É assim que se evita escrever o mesmo `resumo()` em três estruturas: ele mora na extensão do protocolo, e usa o que o contrato garante.',
          'O SwiftUI faz isso o tempo todo: `.padding()` e `.font()` são métodos de uma extensão do protocolo `View`, e por isso servem a qualquer tela.',
        ],
        exemplo: `protocol Atividade {
    var nome: String { get }
    func pontos() -> Int
}

extension Atividade {
    func resumo() -> String {
        "\\(nome): \\(pontos()) pontos"
    }
}

struct Desafio: Atividade {
    var nome: String
    var completou: Bool
    func pontos() -> Int { completou ? 50 : 0 }
}

print(Desafio(nome: "Trilha noturna", completou: true).resumo())`,
        exemploComo: 'swift',
        exemploSaida: 'Trilha noturna: 50 pontos',
        marcas: ['extension', 'método de protocolo', 'reaproveitar'],
      },
    ],
  },
  {
    id: 'projeto',
    topicos: [
      {
        id: 'xcode',
        titulo: 'O Xcode',
        resumo: 'O ambiente de desenvolvimento da Apple.',
        explicacao: [
          'O **ambiente de desenvolvimento** da plataforma é o conjunto de programas com que se escreve, compila, testa e publica um app. Para iPhone, ele é o **Xcode**, da Apple: editor, compilador, simulador e o envio para a loja, tudo junto.',
          'O Xcode só existe para **Mac**. Não há versão para Windows nem para Linux — é a primeira exigência de quem quer fazer app de iPhone.',
          'Ele é gratuito, baixado da App Store do Mac. Junto vem o SDK do iOS: as bibliotecas do sistema, como o SwiftUI, que o app usa.',
        ],
        marcas: ['ambiente de desenvolvimento', 'Xcode', 'Mac', 'SDK'],
      },
      {
        id: 'projeto-novo',
        titulo: 'O projeto novo',
        resumo: 'O assistente, o identificador e os dois arquivos.',
        explicacao: [
          'Em File › New › Project, o Xcode pergunta o modelo — **App** — e depois o nome do produto, a organização, a interface e a linguagem.',
          'O **identificador da organização** é um domínio ao contrário: `br.clube`. Junto do nome, ele forma o **identificador do pacote**, `br.clube.Clube`, que é o que a App Store usa para saber que dois envios são o mesmo app. Ele não muda depois de publicado.',
          'O projeto nasce com dois arquivos. O `ClubeApp.swift` tem o `@main`: é por ali que o iOS entra. O `ContentView.swift` tem a primeira tela, com um globo e "Hello, world!".',
        ],
        exemplo: `import SwiftUI

struct ContentView: View {
    var body: some View {
        VStack {
            Image(systemName: "globe")
                .imageScale(.large)
                .foregroundStyle(.tint)
            Text("Hello, world!")
        }
        .padding()
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Hello, world!'],
        marcas: ['New Project', 'identificador do pacote', '@main', 'ContentView'],
      },
      {
        id: 'simulador',
        titulo: 'O simulador',
        resumo: 'Um iPhone dentro do Mac.',
        explicacao: [
          'O **simulador** é um iPhone de mentira que roda no Mac. Escolhe-se o modelo no alto da janela — iPhone 16, iPhone SE — e aperta-se **Run** (⌘R): o Xcode compila, instala e abre o app.',
          'Com erro de compilação, nada abre: o navegador de problemas lista os erros, e o app que estava aberto continua sendo o da execução anterior.',
          'O que o app escreve com `print` aparece no **console**, embaixo do editor. É lá que se olha o que o app fez por dentro.',
        ],
        marcas: ['simulador', 'Run', 'console', 'erro de compilação'],
      },
      {
        id: 'publicar',
        titulo: 'O que se precisa para publicar',
        resumo: 'O equipamento e as contas que a App Store exige.',
        explicacao: [
          '**Equipamento:** um Mac, com uma versão recente do macOS e do Xcode — a Apple só aceita apps feitos com o Xcode dos últimos anos. Para testar num iPhone de verdade, um iPhone e o cabo (ou a mesma rede).',
          '**Conta:** um **Apple ID**, que é a conta comum da Apple, basta para rodar o app no seu próprio iPhone. Para publicar na App Store, é preciso entrar no **Apple Developer Program**, que é pago por ano (US$ 99) e pede um adulto responsável — menor de idade não assina o contrato.',
          'Com a conta paga, o app é **assinado** com um certificado que prova quem o fez, sobe para o **App Store Connect** — onde se escrevem nome, descrição, capturas de tela e a política de privacidade —, pode ser testado por convidados pelo **TestFlight**, e passa pela **revisão** da Apple antes de aparecer na loja.',
          'Compare com o Android da CC-MB003: lá a conta de desenvolvedor do Google Play é paga uma vez só, e o Android Studio roda em Windows, Mac e Linux.',
        ],
        marcas: ['Mac', 'Apple ID', 'Apple Developer Program', 'App Store Connect', 'TestFlight', 'revisão'],
      },
    ],
  },
  {
    id: 'interface',
    topicos: [
      {
        id: 'declarativa',
        titulo: 'Interface declarativa',
        resumo: 'Dizer como a tela é, e não como montá-la.',
        explicacao: [
          'No SwiftUI, a tela se **declara**: o código diz o que ela mostra — um texto, embaixo uma imagem —, e o sistema se encarrega de desenhar. É a mesma ideia dos widgets do Flutter.',
          'Cada tela é uma `struct` que adota o protocolo `View` e tem uma propriedade `body`, que devolve o que mostrar. O `some View` diz "alguma tela, que o compilador sabe qual".',
          'Os modificadores vêm depois, encadeados com ponto: `.font(.title)`, `.padding()`, `.foregroundStyle(.secondary)`. Cada um devolve uma tela nova, com o ajuste.',
        ],
        exemplo: `import SwiftUI

struct ContentView: View {
    var body: some View {
        VStack(spacing: 12) {
            Text("Clube Pioneiros")
                .font(.title)
                .bold()
            Text("Reunião aos domingos")
                .foregroundStyle(.secondary)
        }
        .padding()
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Clube Pioneiros', 'Reunião aos domingos'],
        marcas: ['declarativa', 'View', 'body', 'some View', 'modificador'],
      },
      {
        id: 'pilhas',
        titulo: 'Pilhas e espaço',
        resumo: 'VStack, HStack, ZStack e o Spacer.',
        explicacao: [
          '`VStack` empilha de cima para baixo, `HStack` lado a lado e `ZStack` um por cima do outro. Elas se encaixam: uma linha da lista costuma ser um `HStack` dentro de um `VStack`.',
          'O `Spacer()` ocupa todo o espaço que sobra. Num `HStack`, ele empurra o que vem depois para a ponta direita.',
          'O `Image(systemName:)` usa os **SF Symbols**, os milhares de ícones que vêm com o iOS: "flame", "star.fill", "person.3".',
        ],
        exemplo: `import SwiftUI

struct ContentView: View {
    var body: some View {
        HStack {
            Image(systemName: "flame")
            Text("Fogueira")
            Spacer()
            Text("19h")
                .foregroundStyle(.secondary)
        }
        .padding()
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Fogueira', '19h'],
        marcas: ['VStack', 'HStack', 'ZStack', 'Spacer', 'SF Symbols'],
      },
      {
        id: 'lista',
        titulo: 'A lista',
        resumo: 'List e ForEach: uma linha por item.',
        explicacao: [
          'A `List` desenha linhas no estilo do iPhone, e rola sozinha quando não cabem. Com uma lista de dados, `ForEach` faz uma linha para cada item.',
          'O SwiftUI precisa saber quem é cada linha, para não confundir uma com outra quando a lista muda. Um tipo que adota `Identifiable` tem um `id`, e ele basta. Uma lista de textos usa `id: \\.self` — o próprio texto é o id.',
        ],
        exemplo: `import SwiftUI

let unidades = ["Águia", "Falcão", "Tucano"]

struct ContentView: View {
    var body: some View {
        List(unidades, id: \\.self) { unidade in
            Label(unidade, systemImage: "flag")
        }
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Águia', 'Falcão', 'Tucano'],
        marcas: ['List', 'ForEach', 'Identifiable', 'id: \\.self', 'Label'],
      },
      {
        id: 'navegacao',
        titulo: 'Navegação',
        resumo: 'NavigationStack, título e NavigationLink.',
        explicacao: [
          'O `NavigationStack` dá à tela a barra de cima, com o título grande que se escreve com `.navigationTitle("Unidades")`.',
          'O `NavigationLink` é uma linha que, tocada, abre outra tela por cima, com a seta de voltar no canto. Ela vem empilhada: voltar tira a de cima e mostra a de baixo como estava.',
          'Como no Flutter, cada tela é sua: a tela de detalhe é outra `struct`, que recebe o que precisa mostrar.',
        ],
        exemplo: `import SwiftUI

struct Detalhe: View {
    let unidade: String

    var body: some View {
        Text("Conselheiro da \\(unidade)")
            .navigationTitle(unidade)
    }
}

struct ContentView: View {
    var body: some View {
        NavigationStack {
            List {
                NavigationLink("Águia") {
                    Detalhe(unidade: "Águia")
                }
                NavigationLink("Falcão") {
                    Detalhe(unidade: "Falcão")
                }
            }
            .navigationTitle("Unidades")
        }
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Unidades', 'Águia', 'Falcão'],
        marcas: ['NavigationStack', 'navigationTitle', 'NavigationLink', 'voltar'],
      },
    ],
  },
  {
    id: 'estado',
    topicos: [
      {
        id: 'estado',
        titulo: 'O estado da tela',
        resumo: '@State: o valor que, quando muda, redesenha a tela.',
        explicacao: [
          'O `body` não é a tela desenhada: é a receita dela. O SwiftUI chama o `body` de novo toda vez que algo que a tela usa muda — e só então a tela muda.',
          'Quem avisa que mudou é o `@State`. `@State private var pontos = 0` guarda o valor fora da `struct`, no SwiftUI, e cada mudança nele refaz a tela. É o `setState` do Flutter, sem precisar chamar nada.',
          'Uma variável comum dentro de uma `View` nem compila quando o botão tenta mudá-la: a tela é uma `struct`, e dentro do `body` ela não muda. É o compilador avisando que aquilo não ia redesenhar nada.',
        ],
        exemplo: `import SwiftUI

struct ContentView: View {
    @State private var pontos = 0

    var body: some View {
        VStack(spacing: 16) {
            Text("Águia: \\(pontos) pontos")
                .font(.title2)
            Button("+10") {
                pontos += 10
            }
            .buttonStyle(.borderedProminent)
        }
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Águia: 0 pontos', '+10'],
        marcas: ['@State', 'body', 'redesenhar', 'Button'],
      },
      {
        id: 'binding',
        titulo: 'Emprestar o estado',
        resumo: '@Binding e o $.',
        explicacao: [
          'Uma tela filha que precisa **mudar** o estado da mãe não recebe uma cópia: recebe um empréstimo. Ela declara `@Binding var presente: Bool`, e a mãe passa `$presente` — o `$` é o empréstimo.',
          'Mudar pelo `@Binding` muda o `@State` da mãe, e as duas telas se redesenham juntas. É assim que um `Toggle` funciona: `Toggle("Ana", isOn: $presente)`.',
          'Esquecer o `$` não compila: sem ele, passa-se o valor, e um valor não tem como ser mudado de volta.',
        ],
        exemplo: `import SwiftUI

struct Linha: View {
    let nome: String
    @Binding var presente: Bool

    var body: some View {
        Toggle(nome, isOn: $presente)
    }
}

struct ContentView: View {
    @State private var ana = false
    @State private var bia = true

    var body: some View {
        List {
            Linha(nome: "Ana", presente: $ana)
            Linha(nome: "Bia", presente: $bia)
            Text("Presentes: \\([ana, bia].filter { $0 }.count)")
        }
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Ana', 'Bia', 'Presentes: 1'],
        marcas: ['@Binding', '$', 'Toggle', 'empréstimo'],
      },
      {
        id: 'ciclo-de-vida',
        titulo: 'O ciclo de vida da tela',
        resumo: 'onAppear e onDisappear.',
        explicacao: [
          'O **ciclo de vida de visualização** é o caminho de uma tela desde aparecer até sumir. No SwiftUI, dois momentos importam: `.onAppear { … }` roda quando a tela aparece, e `.onDisappear { … }` quando ela sai de vista.',
          'Abrir um detalhe pela navegação faz o detalhe aparecer — e a lista, coberta, **sumir**. Voltar faz o contrário. O console mostra a ordem exata.',
          'O `onAppear` é o lugar de buscar dados para a tela; o `onDisappear`, o de parar o que só fazia sentido com ela à vista.',
        ],
        exemplo: `import SwiftUI

struct ContentView: View {
    var body: some View {
        NavigationStack {
            NavigationLink("Ver o resumo") {
                Text("Resumo do dia")
                    .onAppear { print("resumo apareceu") }
                    .onDisappear { print("resumo sumiu") }
            }
            .navigationTitle("Chamada")
            .onAppear { print("chamada apareceu") }
            .onDisappear { print("chamada sumiu") }
        }
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Chamada', 'Ver o resumo'],
        atencao: 'Toque em "Ver o resumo" e depois volte, olhando o console embaixo do celular.',
        marcas: ['ciclo de vida', 'onAppear', 'onDisappear'],
      },
      {
        id: 'o-que-sobrevive',
        titulo: 'O que o estado aguenta',
        resumo: 'Girar, ir para o início e fechar o app.',
        explicacao: [
          'No iPhone, **girar** não recria a tela: o `@State` continua com o mesmo valor, e a tela só se redesenha no formato novo. É diferente do Android da CC-MB003, onde girar destrói a atividade.',
          'Ir para a **tela de início** deixa o app em segundo plano, com o estado intacto: voltando pelo ícone, tudo está como estava.',
          '**Fechar o app** pelo seletor de apps acaba com ele, e o `@State` vai junto: abrir de novo começa do zero. O que precisa sobreviver a isso tem de ir para o armazenamento do aparelho — que é assunto da CC-MB005.',
          'E uma tela que sai da navegação perde o estado dela; a que só ficou coberta por outra, não.',
        ],
        marcas: ['girar', 'segundo plano', 'fechar o app', 'estado'],
      },
    ],
  },
  {
    id: 'final',
    topicos: [
      {
        id: 'planejar',
        titulo: 'Planejar o aplicativo',
        resumo: 'O que ele mostra, o que muda e quem guarda.',
        explicacao: [
          'Antes do código: o que a pessoa faz no app, numa frase? No placar da gincana, é dar pontos às unidades e ver quem lidera.',
          'Depois, o que **muda**: os pontos. Isso é `@State`, numa tela só. O que **não muda** — a lista de unidades — vem de fora, num arquivo de dados, e a tela lê de lá: se o clube ganhar uma unidade nova, a tela acompanha sem mudar uma linha.',
          'E o que pode dar errado: zerar o placar sem querer. Ação que apaga merece uma pergunta antes, e o SwiftUI tem o `.alert` para isso.',
        ],
        marcas: ['planejar', '@State', 'dados de fora', 'alert'],
      },
      {
        id: 'alerta',
        titulo: 'Perguntar antes de apagar',
        resumo: 'O .alert, com os dois botões.',
        explicacao: [
          '`.alert("Zerar o placar?", isPresented: $confirmando) { … }` mostra uma caixa por cima da tela quando `confirmando` vira `true`. Os botões vão dentro das chaves.',
          'Tocar em qualquer botão fecha a caixa sozinho — o SwiftUI põe `confirmando` de volta em `false`. Só o botão que confirma faz alguma coisa.',
        ],
        exemplo: `import SwiftUI

struct ContentView: View {
    @State private var pontos = 30
    @State private var confirmando = false

    var body: some View {
        VStack(spacing: 16) {
            Text("Falcão: \\(pontos) pontos")
            Button("Zerar placar") {
                confirmando = true
            }
        }
        .alert("Zerar o placar?", isPresented: $confirmando) {
            Button("Zerar") { pontos = 0 }
            Button("Cancelar") { }
        }
    }
}`,
        exemploComo: 'swiftui',
        exemploTela: ['Falcão: 30 pontos', 'Zerar placar'],
        marcas: ['alert', 'isPresented', 'confirmar'],
      },
      {
        id: 'demonstrar',
        titulo: 'Demonstrar o aplicativo',
        resumo: 'Mostrar o app funcionando, e o que acontece quando o aparelho mexe.',
        explicacao: [
          'Na demonstração, mostre o app abrindo pelo ícone, faça a tarefa principal, gire o aparelho e mostre que nada se perdeu, vá para o início e volte.',
          'Feche o app e abra de novo, e explique por que o placar voltou a zero — e o que seria preciso para não voltar.',
          'E explique uma decisão sua: por que a lista de unidades mora num arquivo à parte, por que o líder é calculado e não guardado. É isso que mostra que o app é seu.',
        ],
        marcas: ['demonstrar', 'girar', 'decisão'],
      },
    ],
  },
];

const cap = (id: string) => {
  const c = CAPITULOS.find(x => x.id === id);
  if (!c) throw new Error(`Capítulo de Swift inexistente: ${id}`);
  return c.topicos;
};

const modulo = (id: string, n: number, titulo: string, resumo: string, teoria: { titulo: string; resumo: string },
  lab: { titulo: string; resumo: string; licao: import('../labs/metasDaCcMb004').LicaoDaCcMb004; verificacoes: string[] }): ModuloDeVereda => ({
  id: `m${n}`,
  titulo,
  resumo,
  licoes: [
    { id: `m${n}-teoria`, tipo: 'teoria', questoes: QUESTOES_DE_SWIFT[`m${n}-teoria`], perguntas: 4, titulo: teoria.titulo, resumo: teoria.resumo, topicos: cap(id) },
    { id: `m${n}-lab`, tipo: 'swift', titulo: lab.titulo, resumo: lab.resumo, licao: lab.licao, verificacoes: lab.verificacoes },
  ],
});

export const MODULOS_DE_SWIFT: ModuloDeVereda[] = [
  modulo('opcional', 1, 'Do Dart ao Swift', 'A linguagem do iPhone, e o valor que pode faltar.',
    { titulo: 'Swift e o opcional', resumo: 'let e var, o opcional, if let, guard let, ?? e o perigo do !.' },
    { titulo: 'O crachá do acampamento', resumo: 'Ler nome, apelido e idade sem o programa cair quando falta algum.', licao: 'opcional', verificacoes: ['cracha', 'semApelido', 'idadeEscrita', 'semEntrada', 'semExclamacao'] }),
  modulo('estrutura', 2, 'Estrutura e classe', 'Dois jeitos de criar um tipo, e a diferença que custa caro.',
    { titulo: 'Estrutura, classe e quando usar cada uma', resumo: 'Valor e referência, cópia e compartilhamento.' },
    { titulo: 'Fichas e unidades', resumo: 'A ficha que mudava a cópia, e a unidade que não mudava para todos.', licao: 'estrutura', verificacoes: ['copia', 'unidade', 'fichaEstrutura', 'unidadeClasse'] }),
  modulo('protocolo', 3, 'Protocolos', 'O contrato que tipos diferentes cumprem.',
    { titulo: 'Protocolo e extensão', resumo: 'O contrato, a lista de tipos diferentes e o método escrito uma vez.' },
    { titulo: 'O placar da gincana', resumo: 'Três atividades, um protocolo, e o total de todas.', licao: 'protocolo', verificacoes: ['compila', 'resumo', 'corrida', 'desafio', 'total'] }),
  modulo('projeto', 4, 'O projeto no Xcode', 'O ambiente, o simulador e o que a loja exige.',
    { titulo: 'Xcode, simulador e publicação', resumo: 'O ambiente da Apple, o projeto novo, o simulador e as contas.' },
    { titulo: 'O primeiro projeto', resumo: 'Criar pelo assistente, rodar no simulador e trocar a saudação.', licao: 'projeto', verificacoes: ['criou', 'rodou', 'saudacao', 'console'] }),
  modulo('interface', 5, 'A interface declarativa', 'O SwiftUI: dizer o que a tela mostra.',
    { titulo: 'Interface em SwiftUI', resumo: 'View e body, pilhas, lista e navegação.' },
    { titulo: 'O quadro das unidades', resumo: 'A lista com símbolo e membros, e o detalhe de cada unidade.', licao: 'interface', verificacoes: ['titulo', 'linhas', 'simbolo', 'detalhe'] }),
  modulo('estado', 6, 'O estado e o ciclo de vida', 'O que muda na tela, e quando a tela aparece e some.',
    { titulo: '@State, @Binding e o ciclo de vida', resumo: 'O valor que redesenha, o empréstimo, o aparecer e o sumir.' },
    { titulo: 'A chamada da unidade', resumo: 'A contagem que não compilava, o Limpar, o resumo e o que sobrevive.', licao: 'estado', verificacoes: ['conta', 'limpa', 'resumo', 'sobrevive', 'variante'] }),
  modulo('final', 7, 'O aplicativo', 'Juntar tudo num aplicativo e demonstrá-lo.',
    { titulo: 'Planejar e demonstrar', resumo: 'O que muda, o que vem de fora, e o que mostrar ao examinador.' },
    { titulo: 'O placar da gincana no iPhone', resumo: 'Um aplicativo inteiro, com os pontos, o líder e o zerar que pergunta.', licao: 'final', verificacoes: ['lista', 'somar', 'lider', 'zerar', 'sobrevive'] }),
];
