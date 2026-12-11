/*
 * A vereda CC-BE003 Java.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede duas: a CC004, porque o Java é comparado o tempo todo
 * com o Python que a pessoa já escreve — o compilador que lê o programa
 * inteiro, a classe que o Python deixava opcional —, e a CC005, porque o
 * aplicativo do fim guarda os dados num banco e o SQL é o de lá. A vereda
 * não ensina nenhuma das duas de novo.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os oito laboratórios constroem coisas do clube — o clube com as unidades,
 * o caixa da unidade, os membros, os pontos, a inscrição e o banco dos
 * membros. A teoria fala da cantina — lanches, preço, estoque —, pela regra
 * que as outras veredas já seguem: o exemplo nunca é o exercício, senão a
 * lição vira cópia. Cada exemplo roda no simulador e no JDK e no Maven de
 * verdade, por `exemplosDeJava.test.ts`, e o quadro ao lado mostra o que os
 * dois escrevem.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A do documento, encaixada nos laboratórios: a JVM (2.1); a classe, o objeto
 * e a instância, e as quatro classes relacionadas (2.2 e 4.1); o
 * encapsulamento (2.3 e 4.2); a herança com sobrescrita (2.4 e 4.3); a
 * interface e o polimorfismo (2.5, 2.6 e 4.4); as exceções verificadas e não
 * verificadas (4.5); o Maven (5); e o aplicativo com banco, apresentado com
 * os pilares explicados no próprio código (3 e 6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_JAVA } from './questoesDeJava';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'jvm',
    topicos: [
      {
        id: 'jdk-e-jvm',
        titulo: 'O JDK e a JVM',
        resumo: 'O compilador que traduz o programa, e a máquina que roda o que ele traduziu.',
        explicacao: [
          'Para programar em Java se instala o **JDK**, que traz duas ferramentas: o `javac`, o **compilador**, e o `java`, que liga a **JVM** — a Máquina Virtual Java, o programa que de fato roda o seu.',
          'São dois comandos, um depois do outro. `javac Main.java` lê o arquivo e, se estiver tudo certo, grava o `Main.class`. `java Main` liga a JVM e roda o `Main.class`. Repare que o segundo comando não tem `.java` no fim: ele roda a classe, e não o arquivo que você escreveu.',
          'Todo programa Java começa num método com um nome fixo, `public static void main(String[] args)`, dentro de uma classe. É por ali que a JVM entra.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        System.out.println("Cantina aberta!");
        System.out.println("Hoje tem pastel.");
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Cantina aberta!
Hoje tem pastel.`,
        marcas: ['jdk', 'jvm', 'javac', 'java', 'main', 'System.out.println'],
      },
      {
        id: 'bytecode',
        titulo: 'O bytecode e o .class',
        resumo: 'O javac não traduz para o processador: traduz para a JVM, e o mesmo .class roda em qualquer computador.',
        explicacao: [
          'O que o `javac` grava no `.class` não é a linguagem do processador do seu computador. É o **bytecode**, uma linguagem feita para a JVM. Cada sistema — Windows, Linux, Mac, até o Android — tem a sua JVM, e todas leem o mesmo bytecode.',
          'É daí que vem a frase famosa do Java: "escreva uma vez, rode em qualquer lugar". Quem muda de computador para computador é a JVM, e não o seu programa.',
          'E a JVM só roda o que foi compilado. Se você mudar o `Main.java` e rodar `java Main` sem compilar de novo, ela roda o `.class` antigo, com o comportamento de antes. O primeiro laboratório faz você ver isso acontecer.',
        ],
        atencao: 'Mudou o código? Compile de novo antes de rodar. "Mudei e nada mudou" quase sempre é um .class velho.',
        marcas: ['bytecode', '.class', 'jvm', 'portabilidade', 'compilar de novo'],
      },
      {
        id: 'compilacao',
        titulo: 'O compilador recusa antes de rodar',
        resumo: 'Com um erro de compilação, nenhuma linha roda — nem as que vêm antes do erro.',
        explicacao: [
          'O `javac` lê o programa inteiro antes de deixar a JVM rodar uma linha. Se ele acha um erro, não grava o `.class`, e o `java Main` nem tem o que rodar.',
          'O erro vem com o arquivo e a linha (`Main.java:4`), a frase do problema, a linha do código e um acento circunflexo `^` embaixo do lugar exato. No fim, a contagem: `1 error`.',
          'No exemplo, a linha 3 está certa, e mesmo assim "Antes do erro" nunca aparece: o `javac` recusou o programa, e o `java Main` não foi nem chamado. No Python, que não compila antes, a linha 3 teria rodado.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        System.out.println("Antes do erro");
        int preco = "cinco";
        System.out.println(preco);
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
Main.java:4: error: incompatible types: String cannot be converted to int
        int preco = "cinco";
                    ^
1 error`,
        atencao: 'O javac é escrito em inglês. "incompatible types: String cannot be converted to int" quer dizer: você pôs texto onde o programa espera um número inteiro.',
        marcas: ['compilação', 'erro de compilação', 'incompatible types', '1 error', 'tipagem estática'],
      },
      {
        id: 'ler-do-teclado',
        titulo: 'Ler do teclado',
        resumo: 'O Scanner lê o que a pessoa digita, e cada tipo tem o seu método.',
        explicacao: [
          'O `Scanner` é a ferramenta do Java para ler o teclado. Cria-se um, ligado ao `System.in`, e pede-se a ele o que vem: `nextLine()` lê uma linha de texto, `nextInt()` lê um número inteiro.',
          'Como o Java tem tipos fixos, ler um número já devolve um `int` — não há texto para converter depois, como no `input()` do Python. Mas, se a pessoa digitar uma palavra onde o programa pede um número, o `nextInt()` não tem o que devolver, e o programa cai com uma exceção. O módulo de exceções volta nisso.',
          'O `printf` escreve com formato: `%d` é um número inteiro, `%s` é um texto, e `%n` é a quebra de linha.',
        ],
        exemplo: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner teclado = new Scanner(System.in);
        String lanche = teclado.nextLine();
        int quantos = teclado.nextInt();
        System.out.printf("%d x %s%n", quantos, lanche);
    }
}`,
        exemploComo: 'java',
        exemploEntrada: ['Pastel', '3'],
        exemploSaida: `$ javac Main.java
$ java Main
3 x Pastel`,
        marcas: ['Scanner', 'System.in', 'nextLine', 'nextInt', 'printf', 'import'],
      },
    ],
  },
  {
    id: 'classes',
    topicos: [
      {
        id: 'classe-e-objeto',
        titulo: 'Classe, objeto e instância',
        resumo: 'A classe é o molde; cada objeto feito com new é uma instância, com os próprios valores.',
        explicacao: [
          'Uma **classe** é um molde: ela diz que dados uma coisa guarda e o que ela sabe fazer. A classe `Lanche` diz que todo lanche tem nome e preço. Ela sozinha não é lanche nenhum.',
          'Um **objeto** é uma coisa feita com o molde, com `new`. Cada objeto é uma **instância** da classe — as duas palavras querem dizer quase o mesmo: "objeto" é a coisa, "instância de Lanche" diz de que molde ela saiu.',
          'Cada instância guarda os próprios valores nos **campos** da classe. Mudar o preço do pastel não muda o preço do suco: são dois objetos, cada um com o seu.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Lanche pastel = new Lanche();
        pastel.nome = "Pastel";
        pastel.preco = 6;

        Lanche suco = new Lanche();
        suco.nome = "Suco";
        suco.preco = 4;

        System.out.println(pastel.nome + ": R$ " + pastel.preco);
        System.out.println(suco.nome + ": R$ " + suco.preco);
    }
}

class Lanche {
    String nome;
    int preco;
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Pastel: R$ 6
Suco: R$ 4`,
        marcas: ['classe', 'objeto', 'instância', 'new', 'campo'],
      },
      {
        id: 'referencia',
        titulo: 'A variável guarda o caminho até o objeto',
        resumo: 'Duas variáveis podem apontar para a mesma instância, e mudar por uma muda pela outra.',
        explicacao: [
          'A variável de um objeto não guarda o objeto: guarda uma **referência**, o caminho até ele. `Lanche outro = pastel;` não cria lanche nenhum — faz `outro` apontar para o mesmo pastel.',
          'Por isso mudar `outro.preco` muda o preço que `pastel` vê. Só existe **um** objeto ali, com dois nomes. Para ter dois lanches, é preciso dois `new`.',
          'É o engano mais comum de quem começa: copiar a variável achando que copiou o objeto, e depois não entender por que o original mudou sozinho.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Lanche pastel = new Lanche();
        pastel.preco = 6;

        Lanche outro = pastel;
        outro.preco = 9;

        System.out.println("Pastel: R$ " + pastel.preco);
    }
}

class Lanche {
    int preco;
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Pastel: R$ 9`,
        atencao: 'Um sinal de igual entre duas variáveis de objeto não copia nada. Para ter outro objeto, só com new.',
        marcas: ['referência', 'instância', 'new', 'cópia'],
      },
      {
        id: 'construtor',
        titulo: 'O construtor',
        resumo: 'O método que roda no new e deixa o objeto pronto, com os valores que ele precisa.',
        explicacao: [
          'Preencher campo por campo depois do `new` é fácil de esquecer: um lanche sem preço é um lanche que vale zero. O **construtor** resolve isso. Ele tem o nome da classe, não tem tipo de retorno, e roda no momento do `new`.',
          'Com um construtor que pede nome e preço, `new Lanche("Pastel", 6)` já sai pronto, e `new Lanche()` sem nada passa a ser erro de compilação: o molde diz que lanche sem nome não existe.',
          'Dentro do construtor, `this.nome` é o campo do objeto, e `nome` sozinho é o parâmetro. O `this` separa os dois quando eles têm o mesmo nome.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Lanche pastel = new Lanche("Pastel", 6);
        Lanche suco = new Lanche("Suco", 4);
        System.out.println(pastel.descricao());
        System.out.println(suco.descricao());
    }
}

class Lanche {
    String nome;
    int preco;

    Lanche(String nome, int preco) {
        this.nome = nome;
        this.preco = preco;
    }

    String descricao() {
        return nome + " por R$ " + preco;
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Pastel por R$ 6
Suco por R$ 4`,
        marcas: ['construtor', 'this', 'parâmetro', 'método', 'return'],
      },
      {
        id: 'relacionadas',
        titulo: 'Classes que se relacionam',
        resumo: 'Um objeto pode guardar outros: a cantina tem lanches, o pedido tem um lanche.',
        explicacao: [
          'Um sistema de verdade tem várias classes, e elas se ligam. A cantina **tem** vários lanches; um pedido **tem** um lanche e uma quantidade. Em Java isso é um campo cujo tipo é outra classe.',
          'Para guardar vários, usa-se uma lista: `List<Lanche> cardapio = new ArrayList<>();`. O `<Lanche>` diz o que vai dentro, e o compilador recusa pôr ali qualquer outra coisa.',
          'Repare no exemplo: o `Pedido` não sabe o preço sozinho. Ele pergunta ao lanche que guarda. Cada classe cuida do que é dela, e é assim que um sistema grande continua fácil de mexer.',
        ],
        exemplo: `import java.util.ArrayList;
import java.util.List;

public class Main {
    public static void main(String[] args) {
        Lanche pastel = new Lanche("Pastel", 6);
        Lanche suco = new Lanche("Suco", 4);

        Cantina cantina = new Cantina();
        cantina.cardapio.add(pastel);
        cantina.cardapio.add(suco);
        System.out.println("Itens no cardápio: " + cantina.cardapio.size());

        Pedido pedido = new Pedido(pastel, 3);
        System.out.println("Total do pedido: R$ " + pedido.total());
    }
}

class Lanche {
    String nome;
    int preco;
    Lanche(String nome, int preco) { this.nome = nome; this.preco = preco; }
}

class Cantina {
    List<Lanche> cardapio = new ArrayList<>();
}

class Pedido {
    Lanche lanche;
    int quantidade;
    Pedido(Lanche lanche, int quantidade) { this.lanche = lanche; this.quantidade = quantidade; }
    int total() { return lanche.preco * quantidade; }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Itens no cardápio: 2
Total do pedido: R$ 18`,
        marcas: ['relacionamento', 'List', 'ArrayList', 'tem um', 'modelo'],
      },
    ],
  },
  {
    id: 'encapsulamento',
    topicos: [
      {
        id: 'private',
        titulo: 'O campo private',
        resumo: 'O que é private só a própria classe enxerga, e o compilador cuida disso.',
        explicacao: [
          '**Encapsular** é esconder os dados de um objeto e deixar mexer neles só pelos métodos que ele oferece. Em Java isso se diz com uma palavra: `private`.',
          'Um campo `private` só é visto dentro da própria classe. Qualquer outra que tente ler ou escrever nele é recusada pelo **compilador** — o programa nem chega a rodar. Não é um aviso para quem programa ter cuidado: é uma porta trancada.',
          'O contrário de `private` é `public`, que todo mundo vê. Métodos costumam ser `public`; campos, quase sempre, `private`.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Estoque pasteis = new Estoque();
        pasteis.quantidade = -5;
    }
}

class Estoque {
    private int quantidade;
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
Main.java:4: error: quantidade has private access in Estoque
        pasteis.quantidade = -5;
               ^
1 error`,
        marcas: ['encapsulamento', 'private', 'public', 'has private access'],
      },
      {
        id: 'metodos-guardam-a-regra',
        titulo: 'Os métodos guardam a regra',
        resumo: 'Quem quer mudar o dado pede ao objeto, e o objeto recusa o que não faz sentido.',
        explicacao: [
          'Com o campo fechado, quem quer mexer nele pede por um método. E o método confere antes: vender só se há estoque, repor só quantidade positiva. A **regra mora num lugar só**, dentro da classe.',
          'Para ler o valor, o costume é um método que só devolve: `getQuantidade()`. Não existe `setQuantidade` qualquer, de propósito — se existisse, qualquer um poria o estoque em -5 por ele, e o `private` não teria protegido nada.',
          'No exemplo, a terceira venda é recusada pelo próprio estoque. Ninguém de fora precisou lembrar de conferir.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Estoque pasteis = new Estoque();
        pasteis.repor(2);
        System.out.println(pasteis.vender());
        System.out.println(pasteis.vender());
        System.out.println(pasteis.vender());
        System.out.println("Sobraram " + pasteis.getQuantidade());
    }
}

class Estoque {
    private int quantidade;

    public void repor(int quantos) {
        if (quantos > 0) {
            quantidade += quantos;
        }
    }

    public boolean vender() {
        if (quantidade == 0) {
            return false;
        }
        quantidade--;
        return true;
    }

    public int getQuantidade() {
        return quantidade;
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
true
true
false
Sobraram 0`,
        marcas: ['encapsulamento', 'getter', 'método', 'regra', 'invariante'],
      },
      {
        id: 'por-que-encapsular',
        titulo: 'Por que esconder',
        resumo: 'Para o dado nunca ficar num estado impossível, e para mudar a classe sem quebrar quem a usa.',
        explicacao: [
          'O primeiro motivo é que o dado **nunca fica impossível**: com o campo `public`, um estoque de -5 pastéis aparece de alguma linha distante, e descobrir de qual é um trabalho de horas. Com `private`, só a classe muda o campo, e ela confere.',
          'O segundo é poder **mudar por dentro sem quebrar por fora**. Se um dia o estoque passar a ser contado em caixas, só o miolo do `Estoque` muda; quem chama `vender()` continua chamando igual.',
          'É o primeiro dos quatro pilares da orientação a objetos. Os outros três — herança, polimorfismo e a ideia de contrato, que a interface carrega — vêm nos próximos módulos.',
        ],
        marcas: ['encapsulamento', 'pilar', 'private', 'manutenção'],
      },
    ],
  },
  {
    id: 'heranca',
    topicos: [
      {
        id: 'extends',
        titulo: 'Herança',
        resumo: 'A classe filha recebe tudo o que a mãe tem, e acrescenta o que é só dela.',
        explicacao: [
          'Toda bebida da cantina é um produto: tem nome e preço. Mas a bebida tem também o tamanho, que o salgado não tem. Em vez de escrever nome e preço duas vezes, a `Bebida` **herda** do `Produto`: `class Bebida extends Produto`.',
          'A filha recebe os campos e os métodos da mãe e acrescenta os seus. Uma `Bebida` **é um** `Produto`, com tudo o que um produto tem, mais o tamanho.',
          'Em Java uma classe herda de **uma** só. Se precisar de mais de um contrato, é a interface que resolve — o próximo módulo.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Bebida suco = new Bebida("Suco de caju", 4, 300);
        System.out.println(suco.nome + ", R$ " + suco.preco + ", " + suco.mililitros + " ml");
    }
}

class Produto {
    String nome;
    int preco;
    Produto(String nome, int preco) { this.nome = nome; this.preco = preco; }
}

class Bebida extends Produto {
    int mililitros;
    Bebida(String nome, int preco, int mililitros) {
        super(nome, preco);
        this.mililitros = mililitros;
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Suco de caju, R$ 4, 300 ml`,
        marcas: ['herança', 'extends', 'é um', 'classe mãe', 'classe filha'],
      },
      {
        id: 'super',
        titulo: 'O construtor da mãe vem primeiro',
        resumo: 'O super(...) entrega à mãe o que ela precisa, e tem de ser a primeira linha.',
        explicacao: [
          'Quando a mãe tem um construtor que pede nome e preço, a filha tem de entregar esses dois antes de qualquer coisa. É o que faz `super(nome, preco);` — chama o construtor da mãe, e precisa ser a **primeira linha** do construtor da filha.',
          'Sem ele, o Java tenta chamar a mãe sem nada, e a mãe não tem esse construtor. O `javac` recusa, com uma mensagem que assusta e diz exatamente isso: o construtor `Produto` não pode ser aplicado aos tipos dados — ele queria `String,int` e não recebeu nada.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Bebida suco = new Bebida("Suco de caju", 4, 300);
        System.out.println(suco.nome);
    }
}

class Produto {
    String nome;
    int preco;
    Produto(String nome, int preco) { this.nome = nome; this.preco = preco; }
}

class Bebida extends Produto {
    int mililitros;
    Bebida(String nome, int preco, int mililitros) {
        this.mililitros = mililitros;
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
Main.java:16: error: constructor Produto in class Produto cannot be applied to given types;
    Bebida(String nome, int preco, int mililitros) {
                                                   ^
  required: String,int
  found:    no arguments
  reason: actual and formal argument lists differ in length
1 error`,
        atencao: 'Leia o "required" e o "found" da mensagem: required é o que a mãe pede, found é o que chegou. "no arguments" quer dizer que faltou o super.',
        marcas: ['super', 'construtor', 'herança', 'cannot be applied'],
      },
      {
        id: 'override',
        titulo: 'Sobrescrever um método',
        resumo: 'A filha pode responder do jeito dela ao mesmo método, e ainda aproveitar a resposta da mãe.',
        explicacao: [
          'A filha herda os métodos da mãe, mas pode trocar o que um deles faz. Isso é **sobrescrever**: escrever na filha um método com o mesmo nome e os mesmos parâmetros. O `@Override` em cima diz ao compilador "isto substitui um método da mãe" — e, se você errar o nome, ele avisa em vez de criar um método novo sem ninguém perceber.',
          'Dentro do método sobrescrito, `super.descricao()` chama a versão da mãe. Assim a bebida não reescreve o que todo produto já diz: aproveita e acrescenta o tamanho.',
          'E qual versão roda? A do **objeto**, e não a da variável. No exemplo, a lista é de `Produto`, e mesmo assim o suco responde como bebida.',
        ],
        exemplo: `import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Produto> vitrine = List.of(
            new Produto("Pastel", 6),
            new Bebida("Suco de caju", 4, 300)
        );
        for (Produto p : vitrine) {
            System.out.println(p.descricao());
        }
    }
}

class Produto {
    String nome;
    int preco;
    Produto(String nome, int preco) { this.nome = nome; this.preco = preco; }
    String descricao() { return nome + " por R$ " + preco; }
}

class Bebida extends Produto {
    int mililitros;
    Bebida(String nome, int preco, int mililitros) {
        super(nome, preco);
        this.mililitros = mililitros;
    }

    @Override
    String descricao() {
        return super.descricao() + " (" + mililitros + " ml)";
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Pastel por R$ 6
Suco de caju por R$ 4 (300 ml)`,
        marcas: ['sobrescrita', '@Override', 'super', 'herança', 'override'],
      },
    ],
  },
  {
    id: 'interfaces',
    topicos: [
      {
        id: 'interface',
        titulo: 'A interface é um contrato',
        resumo: 'Diz o que uma classe sabe fazer, sem dizer como; quem implementa, promete cumprir.',
        explicacao: [
          'Uma **interface** é uma lista de métodos sem corpo — o que fazer, sem o como. `interface Vendavel { int preco(); }` diz: "tudo que é vendável sabe dizer o próprio preço".',
          'Uma classe assina o contrato com `implements`, e a partir daí o **compilador cobra**: se faltar um método da interface, a classe não compila. A promessa vira obrigação.',
          'A diferença para a herança: uma classe herda de uma mãe só, mas pode implementar quantas interfaces quiser. E classes que não têm nada a ver uma com a outra — um lanche e uma rifa — podem cumprir o mesmo contrato.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Vendavel rifa = new Rifa();
        System.out.println("Rifa: R$ " + rifa.preco());
    }
}

interface Vendavel {
    int preco();
}

class Rifa implements Vendavel {
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
Main.java:12: error: Rifa is not abstract and does not override abstract method preco() in Vendavel
class Rifa implements Vendavel {
^
1 error`,
        atencao: 'A mensagem diz o que faltou: o método e a interface. Basta escrever o método na classe, com o mesmo nome e os mesmos parâmetros.',
        marcas: ['interface', 'implements', 'contrato', 'is not abstract'],
      },
      {
        id: 'polimorfismo',
        titulo: 'Polimorfismo',
        resumo: 'O mesmo pedido, feito a objetos diferentes, recebe a resposta de cada um.',
        explicacao: [
          '**Polimorfismo** quer dizer "muitas formas". Uma lista de `Vendavel` pode guardar um combo, uma rifa e uma camiseta. Quem soma o caixa pede `preco()` a cada um e não pergunta de que tipo ele é.',
          'Cada um responde do seu jeito: o combo soma os itens com desconto, a rifa vale fixo, a camiseta depende do tamanho. A conta do caixa **não muda** quando aparece um produto novo — basta a classe nova cumprir o contrato.',
          'É isso que separa um programa que cresce de um que vira uma escada de `if (tipo == ...)`: cada `if` a mais é um lugar a mais para esquecer o tipo novo.',
        ],
        exemplo: `import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Vendavel> vendas = List.of(new Rifa(), new Combo(6, 4), new Rifa());
        int caixa = 0;
        for (Vendavel v : vendas) {
            caixa += v.preco();
        }
        System.out.println("Caixa do dia: R$ " + caixa);
    }
}

interface Vendavel {
    int preco();
}

class Rifa implements Vendavel {
    public int preco() { return 2; }
}

class Combo implements Vendavel {
    private int lanche;
    private int bebida;
    Combo(int lanche, int bebida) { this.lanche = lanche; this.bebida = bebida; }
    public int preco() { return lanche + bebida - 1; }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Caixa do dia: R$ 13`,
        marcas: ['polimorfismo', 'interface', 'List', 'contrato', 'muitas formas'],
      },
      {
        id: 'os-quatro-pilares',
        titulo: 'Os quatro pilares no seu código',
        resumo: 'Encapsulamento, herança, polimorfismo e abstração — e como mostrar cada um no que você escreveu.',
        explicacao: [
          'Os quatro pilares da orientação a objetos são o que o requisito 3 pede para explicar **com o seu próprio código**. Decorar a definição não basta: o examinador vai pedir que você aponte a linha.',
          '**Encapsulamento**: o campo `private` e o método que confere antes de mudar. Mostre o campo, e mostre a regra que o método guarda. **Herança**: o `extends`, o `super(...)` e um `@Override`. Mostre o que a filha ganhou sem escrever de novo.',
          '**Polimorfismo**: a lista de um tipo com objetos de classes diferentes, e o laço que chama o mesmo método em todos. Mostre a resposta diferente de cada um. **Abstração**: a interface, que diz o que se faz sem dizer como. Mostre que quem usa a interface não sabe — nem precisa saber — que classe está do outro lado.',
          'Um roteiro que funciona: para cada pilar, uma frase do que ele é, a linha do seu código onde ele aparece, e o que daria errado sem ele.',
        ],
        marcas: ['pilares', 'encapsulamento', 'herança', 'polimorfismo', 'abstração', 'apresentar'],
      },
    ],
  },
  {
    id: 'excecoes',
    topicos: [
      {
        id: 'excecao',
        titulo: 'A exceção: o erro que só aparece rodando',
        resumo: 'O programa compila, roda, e cai numa linha — com o nome do problema e o caminho até ele.',
        explicacao: [
          'Nem todo erro o compilador vê. Converter "dez" em número compila sem reclamar — o `javac` não sabe o que vão digitar. O erro só aparece **rodando**, e aí é uma **exceção**.',
          'Sem ninguém tratar, ela derruba o programa. O terminal mostra `Exception in thread "main"`, o nome da exceção, a mensagem, e o **rastro**: as linhas `at` dizem por onde o programa passou até cair, de dentro para fora. A linha que interessa é a do seu arquivo.',
          'O que veio antes da linha que caiu já rodou — é a diferença para o erro de compilação, em que nada roda.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        System.out.println("Somando o caixa...");
        int pasteis = Integer.parseInt("dez");
        System.out.println("Pastéis: " + pasteis);
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Somando o caixa...
Exception in thread "main" java.lang.NumberFormatException: For input string: "dez"
\tat Main.main(Main.java:4)`,
        marcas: ['exceção', 'NumberFormatException', 'rastro', 'stack trace', 'Integer.parseInt'],
      },
      {
        id: 'verificada',
        titulo: 'Verificadas e não verificadas',
        resumo: 'Umas o compilador obriga a tratar; outras ele deixa a cargo de quem programa.',
        explicacao: [
          'O Java separa as exceções em duas famílias. As **não verificadas** estendem `RuntimeException`: são erro de quem programou — dividir por zero, número mal escrito, lista vazia. O compilador não cobra tratamento delas, porque o certo é o programa não deixar acontecer.',
          'As **verificadas** estendem `Exception` e não `RuntimeException`: são coisas que podem dar errado mesmo com o programa perfeito — o arquivo que sumiu, o banco fora do ar, o estoque que acabou. Para essas, o **compilador obriga**: quem chama o método tem de tratar com `try`/`catch` ou avisar, com `throws`, que deixa a exceção passar adiante.',
          'Um método que pode lançar uma verificada diz isso na assinatura: `void vender() throws EstoqueEsgotado`. No exemplo, o `main` chama `vender()` sem tratar e sem avisar, e o programa não compila.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Estoque pasteis = new Estoque();
        pasteis.vender();
    }
}

class EstoqueEsgotado extends Exception {
    EstoqueEsgotado(String mensagem) { super(mensagem); }
}

class Estoque {
    private int quantidade;
    void vender() throws EstoqueEsgotado {
        if (quantidade == 0) throw new EstoqueEsgotado("Acabaram os pastéis");
        quantidade--;
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
Main.java:4: error: unreported exception EstoqueEsgotado; must be caught or declared to be thrown
        pasteis.vender();
                      ^
1 error`,
        atencao: '"must be caught or declared to be thrown" quer dizer: trate aqui com try e catch, ou escreva throws na assinatura para quem chamou tratar.',
        marcas: ['exceção verificada', 'exceção não verificada', 'checked', 'unchecked', 'RuntimeException', 'throws', 'unreported exception'],
      },
      {
        id: 'try-catch',
        titulo: 'Tratar com try e catch',
        resumo: 'O try tenta, o catch decide o que fazer quando dá errado, e o programa segue.',
        explicacao: [
          'O `try` envolve as linhas que podem dar errado. Se uma delas lança, o resto do `try` é pulado e o programa vai para o `catch` que pega aquele tipo de exceção. Depois, segue normalmente.',
          'Pode haver um `catch` para cada tipo, cada um com a sua resposta: para o estoque esgotado, avisar e sugerir outro lanche; para o número mal digitado, pedir de novo. O `getMessage()` devolve a mensagem com que a exceção foi criada.',
          'Tratar não é esconder. Um `catch` vazio, que engole a exceção e não faz nada, é pior do que deixar cair: o programa segue como se tivesse dado certo, e ninguém fica sabendo.',
        ],
        exemplo: `public class Main {
    public static void main(String[] args) {
        Estoque pasteis = new Estoque();
        for (String pedido : new String[] { "1", "dois", "1" }) {
            try {
                int quantos = Integer.parseInt(pedido);
                pasteis.vender(quantos);
                System.out.println("Vendido: " + quantos);
            } catch (NumberFormatException e) {
                System.out.println("Pedido ilegível: " + pedido);
            } catch (EstoqueEsgotado e) {
                System.out.println(e.getMessage());
            }
        }
        System.out.println("Fim do expediente.");
    }
}

class EstoqueEsgotado extends Exception {
    EstoqueEsgotado(String mensagem) { super(mensagem); }
}

class Estoque {
    private int quantidade = 1;
    void vender(int quantos) throws EstoqueEsgotado {
        if (quantos > quantidade) throw new EstoqueEsgotado("Sem pastel para vender " + quantos);
        quantidade -= quantos;
    }
}`,
        exemploComo: 'java',
        exemploSaida: `$ javac Main.java
$ java Main
Vendido: 1
Pedido ilegível: dois
Sem pastel para vender 1
Fim do expediente.`,
        marcas: ['try', 'catch', 'getMessage', 'tratamento', 'throw'],
      },
    ],
  },
  {
    id: 'maven',
    topicos: [
      {
        id: 'maven',
        titulo: 'O Maven e o pom.xml',
        resumo: 'O projeto descrito num arquivo: o nome, a versão do Java, e as bibliotecas de que ele depende.',
        explicacao: [
          'Um projeto de verdade usa bibliotecas que outras pessoas escreveram — um driver de banco, uma leitura de planilha. Baixar cada uma à mão, achar a versão certa e pô-la no `javac` é trabalho que ninguém faz duas vezes. O **Maven** faz por você: ele é o **gerenciador de dependências** e a **ferramenta de build** do Java.',
          'O projeto se descreve no `pom.xml`: o grupo e o nome (`groupId` e `artifactId`), a versão, a versão do Java, e a lista de **dependências**. Cada dependência é um grupo, um nome e uma versão — o mesmo trio que identifica o seu projeto.',
          'O código mora sempre no mesmo lugar, `src/main/java`, numa pasta por pacote. É essa convenção que deixa o Maven achar tudo sem você dizer nada.',
        ],
        exemplo: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>br.cantina</groupId>
  <artifactId>cantina</artifactId>
  <version>1.0</version>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.xerial</groupId>
      <artifactId>sqlite-jdbc</artifactId>
      <version>3.47.1.0</version>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.codehaus.mojo</groupId>
        <artifactId>exec-maven-plugin</artifactId>
        <version>3.5.0</version>
        <configuration>
          <mainClass>cantina.App</mainClass>
        </configuration>
      </plugin>
    </plugins>
  </build>
</project>`,
        exemploComo: 'maven',
        exemploArquivo: 'pom.xml',
        exemploPedidos: ['mvn -q compile exec:java'],
        exemploSaida: `$ mvn -q compile exec:java
Cantina conectada ao banco.`,
        marcas: ['maven', 'pom.xml', 'dependência', 'groupId', 'artifactId', 'gerenciador de dependências', 'build'],
      },
      {
        id: 'arvore',
        titulo: 'A árvore de dependências',
        resumo: 'O dependency:tree mostra o que o projeto pede, e o que cada dependência pede junto.',
        explicacao: [
          'Uma dependência pode depender de outras, e o Maven traz essas também — sem você escrever nada. São as **dependências transitivas**. Para ver o que de fato entrou no projeto, há um comando: `mvn dependency:tree`.',
          'A primeira linha da árvore é o seu projeto, com o grupo, o nome, o tipo e a versão. Embaixo, cada dependência, com o **escopo** no fim: `compile` quer dizer que ela entra na compilação e na hora de rodar.',
          'A primeira vez, o Maven **baixa** o que falta da internet e guarda numa pasta do seu computador, o repositório local (`~/.m2/repository`). Da segunda em diante, usa o que já está lá.',
        ],
        exemplo: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>br.cantina</groupId>
  <artifactId>cantina</artifactId>
  <version>1.0</version>

  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <project.build.sourceEncoding>UTF-8</project.build.sourceEncoding>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.xerial</groupId>
      <artifactId>sqlite-jdbc</artifactId>
      <version>3.47.1.0</version>
    </dependency>
  </dependencies>
</project>`,
        exemploComo: 'maven',
        exemploArquivo: 'pom.xml',
        exemploPedidos: ['mvn dependency:tree'],
        exemploSaida: `$ mvn dependency:tree
[INFO] Scanning for projects...
[INFO] 
[INFO] -------------------------< br.cantina:cantina >-------------------------
[INFO] Building cantina 1.0
[INFO]   from pom.xml
[INFO] --------------------------------[ jar ]---------------------------------
[INFO] 
[INFO] --- dependency:3.7.0:tree (default-cli) @ cantina ---
[INFO] br.cantina:cantina:jar:1.0
[INFO] \\- org.xerial:sqlite-jdbc:jar:3.47.1.0:compile
[INFO] ------------------------------------------------------------------------
[INFO] BUILD SUCCESS
[INFO] ------------------------------------------------------------------------`,
        marcas: ['dependency:tree', 'transitiva', 'escopo', 'repositório local', '.m2'],
      },
      {
        id: 'ciclo-de-vida',
        titulo: 'O build: compilar e empacotar',
        resumo: 'compile, test e package são fases em ordem; o package grava um jar com o projeto inteiro.',
        explicacao: [
          'O Maven trabalha em **fases**, sempre na mesma ordem: `validate`, `compile`, `test`, `package`. Pedir uma fase roda todas as de antes dela. `mvn compile` compila; `mvn package` compila, roda os testes e **empacota**.',
          'Empacotar é juntar os `.class` num arquivo só, o **jar**, que vai parar em `target/`. O nome vem do `pom.xml`: `cantina-1.0.jar`.',
          'Só que o jar que o Maven faz não diz qual classe tem o `main`. `java -jar` precisa saber, e recusa. Dizendo a classe à mão, com o jar no `-cp` (o caminho de classes), roda. No laboratório você vai encontrar essa mesma recusa.',
        ],
        exemplo: `package cantina;

public class App {
    public static void main(String[] args) {
        System.out.println("Cantina empacotada!");
    }
}`,
        exemploComo: 'maven',
        exemploArquivo: 'App.java',
        exemploPedidos: ['mvn -q package', 'java -jar target/cantina-1.0.jar', 'java -cp target/cantina-1.0.jar cantina.App'],
        exemploSaida: `$ mvn -q package
$ java -jar target/cantina-1.0.jar
nenhum atributo de manifesto principal em target/cantina-1.0.jar
$ java -cp target/cantina-1.0.jar cantina.App
Cantina empacotada!`,
        atencao: '"nenhum atributo de manifesto principal" quer dizer que o jar não diz onde está o main. Diga você: java -cp com o jar, e o nome da classe.',
        marcas: ['fase', 'package', 'jar', 'target', 'classpath', 'manifesto'],
      },
    ],
  },
  {
    id: 'app',
    topicos: [
      {
        id: 'jdbc',
        titulo: 'O banco pelo JDBC',
        resumo: 'A conexão, o comando e o ResultSet que se percorre linha por linha.',
        explicacao: [
          'O **JDBC** é o jeito do Java de falar com banco de dados. O programa pede uma **conexão** ao `DriverManager`, com um endereço que diz qual banco: `jdbc:sqlite:cantina.db` é o SQLite, no arquivo `cantina.db`. Quem sabe falar com o SQLite é o **driver**, a dependência que o `pom.xml` trouxe.',
          'Pela conexão, cria-se um `Statement` e manda-se o SQL. Um `SELECT` devolve um `ResultSet`, que se percorre com `next()`: cada chamada anda uma linha e responde se ainda havia linha. Dentro do laço, `getString("nome")` e `getInt("preco")` leem as colunas.',
          'E o banco **é um arquivo**: rodar o programa de novo encontra o que a execução anterior gravou. No exemplo, cada execução grava uma venda, e a segunda já encontra duas.',
        ],
        exemplo: `package cantina;

import java.sql.*;

public class App {
    public static void main(String[] args) throws SQLException {
        try (Connection c = DriverManager.getConnection("jdbc:sqlite:cantina.db")) {
            Statement s = c.createStatement();
            s.execute("CREATE TABLE IF NOT EXISTS venda (lanche TEXT, preco INTEGER)");
            s.execute("INSERT INTO venda VALUES ('Pastel', 6)");
            ResultSet r = s.executeQuery("SELECT COUNT(*) AS vendas, SUM(preco) AS total FROM venda");
            r.next();
            System.out.println("Vendas: " + r.getInt("vendas") + ", total R$ " + r.getInt("total"));
        }
    }
}`,
        exemploComo: 'maven',
        exemploArquivo: 'App.java',
        exemploPedidos: ['mvn -q compile exec:java', 'mvn -q exec:java'],
        exemploSaida: `$ mvn -q compile exec:java
Vendas: 1, total R$ 6
$ mvn -q exec:java
Vendas: 2, total R$ 12`,
        marcas: ['jdbc', 'Connection', 'DriverManager', 'Statement', 'ResultSet', 'next', 'driver', 'persistência'],
      },
      {
        id: 'preparedstatement',
        titulo: 'Os valores separados do comando',
        resumo: 'O PreparedStatement manda o SQL com ? e os valores à parte, e um apóstrofo não quebra mais nada.',
        explicacao: [
          'Montar o SQL colando texto com `+` funciona até o dia em que o nome tem um apóstrofo. "Biscoito d\'Ana" fecha a aspa do SQL no meio da palavra, e o banco recebe um comando quebrado. Pior: quem digita o nome pode escrever um pedaço de SQL de propósito, e o banco o executa. Isso se chama **injeção de SQL**.',
          'O `PreparedStatement` resolve as duas coisas. O comando vai com `?` no lugar de cada valor, e os valores vão separados, com `setString(1, nome)` e `setInt(2, preco)` — o número é a posição do `?`. O banco nunca confunde o valor com o comando.',
          'No exemplo, o mesmo nome quebra o comando colado e entra inteiro pelo preparado.',
        ],
        exemplo: `package cantina;

import java.sql.*;

public class App {
    public static void main(String[] args) throws SQLException {
        String nome = "Biscoito d'Ana";
        try (Connection c = DriverManager.getConnection("jdbc:sqlite:cantina.db")) {
            c.createStatement().execute("CREATE TABLE IF NOT EXISTS lanche (nome TEXT, preco INTEGER)");
            try {
                c.createStatement().execute("INSERT INTO lanche VALUES ('" + nome + "', 3)");
            } catch (SQLException e) {
                System.out.println("Colado: " + e.getMessage());
            }
            PreparedStatement p = c.prepareStatement("INSERT INTO lanche VALUES (?, ?)");
            p.setString(1, nome);
            p.setInt(2, 3);
            p.executeUpdate();
            ResultSet r = c.createStatement().executeQuery("SELECT nome FROM lanche");
            while (r.next()) {
                System.out.println("Gravado: " + r.getString("nome"));
            }
        }
    }
}`,
        exemploComo: 'maven',
        exemploArquivo: 'App.java',
        exemploPedidos: ['mvn -q compile exec:java'],
        exemploSaida: `$ mvn -q compile exec:java
Colado: [SQLITE_ERROR] SQL error or missing database (near "Ana": syntax error)
Gravado: Biscoito d'Ana`,
        atencao: 'Nunca cole com + um valor que veio de fora no SQL. Todo valor vai por ? e set.',
        marcas: ['PreparedStatement', 'injeção de SQL', 'parâmetro', '?', 'setString', 'executeUpdate'],
      },
      {
        id: 'fechar',
        titulo: 'Fechar a conexão em todo caminho',
        resumo: 'O try-with-resources fecha sozinho, até quando uma exceção interrompe o caminho.',
        explicacao: [
          'Toda conexão aberta ocupa o banco até ser fechada. Chamar `close()` no fim do método parece bastar, mas se uma exceção acontecer no meio, o programa pula o resto — e o `close()` junto. A conexão fica aberta, e um servidor que faz isso mil vezes por dia para.',
          'O **try-with-resources** fecha sozinho: o que se abre entre os parênteses do `try` é fechado ao sair do bloco, por qualquer caminho — no fim normal, num `return` ou numa exceção. É por isso que os exemplos desta lição abrem a conexão assim.',
          'Cabe mais de um recurso nos parênteses, separados por ponto e vírgula, e eles são fechados na ordem contrária à que foram abertos.',
        ],
        marcas: ['try-with-resources', 'close', 'conexão', 'recurso', 'AutoCloseable'],
      },
      {
        id: 'dao',
        titulo: 'O DAO: um lugar só para falar com o banco',
        resumo: 'A classe que guarda e busca objetos, para o resto do programa nunca escrever SQL.',
        explicacao: [
          'Espalhar SQL pelo programa inteiro repete o problema que o encapsulamento resolveu: a regra fica em vinte lugares. O **DAO** — objeto de acesso a dados — é a classe que concentra isso. `LancheDao` tem `salvar(lanche)` e `listar()`, e é a única que sabe que existe uma tabela.',
          'Quem usa o DAO trabalha com objetos: entrega um `Lanche` e recebe uma `List<Lanche>`. Se um dia o banco mudar, só o DAO muda.',
          'É também o que se mostra ao examinador no requisito 6: as classes do domínio, o DAO que as guarda, e a prova de que os dados continuam lá numa execução seguinte do programa.',
        ],
        marcas: ['DAO', 'persistência', 'camada', 'encapsulamento', 'apresentar'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, na ordem dos módulos — é por aqui que as travas os percorrem. */
export const TOPICOS_DE_JAVA: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_JAVA: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'A JVM',
    resumo: 'O javac que traduz, a JVM que roda, e o .class entre os dois.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m1-teoria'], perguntas: 4,
        titulo: 'Compilar, e só então rodar',
        resumo: 'O JDK, a JVM, o bytecode, o compilador que recusa e o Scanner.',
        topicos: cap('jvm'),
      },
      {
        id: 'm1-lab', tipo: 'java', licao: 'jvm',
        titulo: 'O primeiro programa do clube',
        resumo: 'O javac que recusa, o .class que aparece, e a JVM rodando a versão de antes.',
        verificacoes: ['viu-recusar', 'compilou', 'rodou', 'classe-antiga'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'Classes e objetos',
    resumo: 'O molde, a instância, o construtor e as classes que se ligam.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m2-teoria'], perguntas: 4,
        titulo: 'O molde e o que sai dele',
        resumo: 'Classe, objeto, instância, referência, construtor e o modelo com várias classes.',
        topicos: cap('classes'),
      },
      {
        id: 'm2-lab', tipo: 'java', licao: 'classes',
        titulo: 'O clube em quatro classes',
        resumo: 'O clube, as unidades, os membros e a atividade, ligados uns aos outros.',
        verificacoes: ['campos', 'relacionadas', 'resumo-do-clube', 'resumo-das-unidades', 'resumo-da-atividade'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Encapsulamento',
    resumo: 'O campo fechado e o método que guarda a regra.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m3-teoria'], perguntas: 4,
        titulo: 'A porta trancada',
        resumo: 'O private, os métodos que conferem, e por que esconder.',
        topicos: cap('encapsulamento'),
      },
      {
        id: 'm3-lab', tipo: 'java', licao: 'encapsulamento',
        titulo: 'O caixa trancado',
        resumo: 'Os campos fechados, o compilador protegendo, e o depósito e o saque que conferem.',
        verificacoes: ['privados', 'viu-recusar', 'metodos', 'main'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Herança',
    resumo: 'A filha que recebe tudo da mãe e responde do seu jeito.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m4-teoria'], perguntas: 4,
        titulo: 'A família de classes',
        resumo: 'O extends, o super e a sobrescrita com @Override.',
        topicos: cap('heranca'),
      },
      {
        id: 'm4-lab', tipo: 'java', licao: 'heranca',
        titulo: 'Desbravadores e conselheiros',
        resumo: 'Os dois são membros: herdam do Membro e descrevem-se cada um do seu jeito.',
        verificacoes: ['estende', 'super', 'sobrescreve', 'saida'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'Interfaces e polimorfismo',
    resumo: 'O contrato, a mesma pergunta a objetos diferentes, e os quatro pilares.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m5-teoria'], perguntas: 4,
        titulo: 'O contrato e as muitas formas',
        resumo: 'A interface, o polimorfismo e como mostrar cada pilar no seu código.',
        topicos: cap('interfaces'),
      },
      {
        id: 'm5-lab', tipo: 'java', licao: 'interfaces',
        titulo: 'Os pontos da unidade',
        resumo: 'Especialidade, acampamento e serviço rendem pontos, e o total não pergunta o tipo de ninguém.',
        verificacoes: ['interface', 'implementa', 'pontos'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'Exceções',
    resumo: 'O erro que só aparece rodando, e as duas famílias que o Java separa.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m6-teoria'], perguntas: 4,
        titulo: 'Quando dá errado rodando',
        resumo: 'A exceção e o rastro, as verificadas e as não verificadas, e o try e o catch.',
        topicos: cap('excecoes'),
      },
      {
        id: 'm6-lab', tipo: 'java', licao: 'excecoes',
        titulo: 'A inscrição no acampamento',
        resumo: 'A idade por extenso que derruba, a recusa verificada, e o programa que trata as duas.',
        verificacoes: ['viu-cair', 'verificada', 'lanca', 'viu-obrigar', 'trata'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'O Maven',
    resumo: 'As dependências pedidas num arquivo, e o build em fases.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m7-teoria'], perguntas: 4,
        titulo: 'O projeto que se monta sozinho',
        resumo: 'O pom.xml, a árvore de dependências, e o compile e o package.',
        topicos: cap('maven'),
      },
      {
        id: 'm7-lab', tipo: 'java', licao: 'maven',
        titulo: 'O driver do banco',
        resumo: 'O programa que não acha o driver, a dependência no pom.xml, a árvore e o jar.',
        verificacoes: ['sem-driver', 'dependencia', 'arvore', 'rodou', 'pacote'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'O aplicativo com banco',
    resumo: 'O JDBC, o comando preparado e os membros que continuam lá amanhã.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_JAVA['m8-teoria'], perguntas: 4,
        titulo: 'Objetos que sobrevivem ao programa',
        resumo: 'A conexão, o PreparedStatement, o try-with-resources e o DAO.',
        topicos: cap('app'),
      },
      {
        id: 'm8-lab', tipo: 'java', licao: 'app',
        titulo: 'Os membros guardados',
        resumo: 'O MembroDao que grava e lê, os valores separados do comando, e os membros na execução seguinte.',
        verificacoes: ['dao', 'preparado', 'fecha', 'persiste'],
      },
    ],
  },
];
