/*
 * A vereda CC-BE002 C#.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede duas: a CC004, porque a vereda compara o tempo todo o
 * C# com o Python que a pessoa já escreve, e a CC005, porque o servidor do
 * fim guarda os dados num banco e as tabelas são as de lá. A vereda não
 * ensina nenhuma das duas de novo. Ensina o que o Python não tinha: um
 * compilador que lê o programa inteiro antes de deixar rodar uma linha.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os oito laboratórios constroem coisas do clube — a ficha de quem chega, os
 * membros, as atividades do mês, o caixa da unidade, a API dos membros e a
 * calculadora da taxa. A teoria fala da cantina — lanches, preço, estoque —,
 * pela regra que as outras veredas já seguem: o exemplo nunca é o
 * exercício, senão a lição vira cópia. Cada exemplo roda no simulador e no
 * .NET de verdade, por `exemplosDeCsharp.test.ts`, e o quadro ao lado mostra
 * o que os dois escrevem.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A do documento, encaixada nos laboratórios: o .NET, a compilação e as duas
 * diferenças da tipagem (2.1, 2.2 e 3); a classe (2.3 e 4.1); a interface e
 * a herança (2.3 e 4.2); as exceções (4.3); a API (4.4); a injeção de
 * dependência (2.4); o ORM e o servidor que guarda (2.5, 4.5 e 6); e os
 * testes (5).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_CSHARP } from './questoesDeCsharp';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'compilar',
    topicos: [
      {
        id: 'dotnet',
        titulo: 'O .NET',
        resumo: 'A plataforma em que o C# roda: o compilador, as bibliotecas e o comando dotnet.',
        explicacao: [
          'O **.NET** é a plataforma da Microsoft para rodar programas escritos em C#. Ela tem três partes que andam juntas: o **compilador**, que transforma o que você escreveu em algo que o computador executa; as **bibliotecas**, com milhares de coisas prontas, como ler o teclado ou falar com um banco; e o **runtime**, que roda o programa compilado.',
          'Tudo isso se usa por um comando só, o `dotnet`. `dotnet new console` cria um projeto, `dotnet build` compila e `dotnet run` compila e roda. O projeto é uma pasta com um arquivo `.csproj`, que diz o que ele é, e o `Program.cs`, onde o programa começa.',
          'O .NET é gratuito, de código aberto, e roda no Windows, no Linux e no Mac. O mesmo C# serve para programa de terminal, para servidor e para jogo — o Unity, de muitos jogos que você conhece, usa C#.',
        ],
        exemplo: `Console.WriteLine("Cantina aberta!");
Console.WriteLine("Hoje tem pastel.");`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Cantina aberta!
Hoje tem pastel.`,
        marcas: ['.net', 'dotnet', 'sdk', 'runtime', 'dotnet run', 'csproj'],
      },
      {
        id: 'compilacao',
        titulo: 'Compilação',
        resumo: 'O compilador lê o programa inteiro antes de rodar, e com um erro não roda nada.',
        explicacao: [
          '**Compilar** é traduzir o programa inteiro, de uma vez, antes de ele rodar. O compilador do C# lê todas as linhas e confere se cada uma faz sentido: se o nome existe, se o tipo bate, se não falta um ponto e vírgula.',
          'Se ele acha um erro, **nenhuma linha roda** — nem as que vêm antes do erro. O terminal mostra o arquivo, a linha e a coluna, entre parênteses, e o código do erro, como `CS0029`. Esse código serve para procurar a explicação na internet.',
          'No exemplo, a linha 1 está certa, e mesmo assim "Antes do erro" nunca aparece: o erro da linha 2 segurou o programa inteiro. No Python, que não compila antes, a linha 1 teria rodado.',
        ],
        exemplo: `Console.WriteLine("Antes do erro");
int preco = "cinco";
Console.WriteLine(preco);`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Program.cs(2,13): error CS0029: Não é possível converter implicitamente tipo "string" em "int"`,
        atencao: 'Ler só a última linha do terminal costuma esconder o erro. O primeiro erro da lista é o que vale consertar primeiro — os seguintes muitas vezes são consequência dele.',
        marcas: ['compilação', 'compilador', 'erro de compilação', 'CS0029', 'linha e coluna'],
      },
      {
        id: 'tipagem',
        titulo: 'Tipagem estática e dinâmica',
        resumo: 'No C# cada variável tem um tipo fixo, conferido antes de rodar; no Python, o tipo é do valor.',
        explicacao: [
          'No C# a variável nasce com um **tipo**, e ele não muda. `int estoque = 10;` é uma caixa que só aceita número inteiro. Até `var estoque = 10;` tem tipo: o compilador olha o 10 e decide que é `int`, para sempre. Isso se chama **tipagem estática**.',
          'O Python tem **tipagem dinâmica**: o tipo é do valor, e não da variável. `estoque = 10` e depois `estoque = "dez"` funciona, e o erro só aparece se alguma conta tentar somar texto com número — e só **quando aquela linha rodar**.',
          'São duas diferenças que andam juntas. A primeira é **quando** o erro aparece: no C# antes de rodar, no programa inteiro; no Python, só na linha que roda, e uma linha que nunca roda nunca reclama. A segunda é o que a variável pode guardar: no C# um tipo só, no Python qualquer coisa, a qualquer momento.',
        ],
        exemplo: `var estoque = 10;
Console.WriteLine(estoque);
estoque = "dez";`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Program.cs(3,11): error CS0029: Não é possível converter implicitamente tipo "string" em "int"`,
        marcas: ['tipagem estática', 'tipagem dinâmica', 'var', 'int', 'tipo'],
      },
      {
        id: 'ler-e-converter',
        titulo: 'Ler do teclado e converter',
        resumo: 'O Console.ReadLine() devolve texto que pode ser nulo, e int.Parse transforma texto em número.',
        explicacao: [
          '`Console.ReadLine()` lê uma linha do teclado e devolve **texto**, sempre — mesmo que a pessoa digite 12. Para fazer conta, é preciso converter: `int.Parse("12")` devolve o número 12.',
          'E o texto pode nem existir: quando a entrada acaba, o `ReadLine` devolve `null`. Por isso o tipo dele é `string?`, com ponto de interrogação, que quer dizer "texto, ou nada". Guardar isso numa variável `string`, sem interrogação, dá o **aviso** CS8600: o programa compila, mas o compilador avisa que ali pode vir nulo.',
          'O jeito de dizer o que fazer quando vier nulo é o `??`: `Console.ReadLine() ?? ""` quer dizer "o que foi digitado, ou um texto vazio se não veio nada".',
        ],
        exemplo: `string lanche = Console.ReadLine();
int quantos = int.Parse(Console.ReadLine() ?? "0");
Console.WriteLine($"{quantos} x {lanche}");`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Program.cs(1,17): warning CS8600: Conversão de literal nula ou possível valor nulo em tipo não anulável.
3 x Pastel`,
        exemploEntrada: ['Pastel', '3'],
        atencao: 'Aviso não é erro: o programa roda. Mas aviso ignorado é o erro de amanhã — o dia em que a entrada vier vazia.',
        marcas: ['Console.ReadLine', 'int.Parse', 'string?', 'nulo', '??', 'CS8600', 'aviso'],
      },
    ],
  },
  {
    id: 'classes',
    topicos: [
      {
        id: 'classe',
        titulo: 'Classe e objeto',
        resumo: 'A classe é o molde; cada objeto feito com new tem os seus próprios valores.',
        explicacao: [
          'Uma **classe** é um molde: ela diz que dados uma coisa tem e o que ela sabe fazer. A classe `Lanche` diz que todo lanche tem nome e preço. Ela sozinha não é lanche nenhum.',
          'Um **objeto** é uma coisa feita com o molde, com `new`. `new Lanche()` cria um lanche, e cada lanche guarda os próprios valores: mudar o preço do pastel não muda o preço do suco.',
          'Os dados da classe são **propriedades**, escritas com `{ get; set; }`. `get` deixa ler, `set` deixa mudar. O `public` na frente deixa o resto do programa ver a propriedade.',
        ],
        exemplo: `var pastel = new Lanche();
pastel.Nome = "Pastel";
pastel.Preco = 6;

var suco = new Lanche();
suco.Nome = "Suco";
suco.Preco = 4;

Console.WriteLine($"{pastel.Nome}: R$ {pastel.Preco}");
Console.WriteLine($"{suco.Nome}: R$ {suco.Preco}");

class Lanche
{
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Pastel: R$ 6
Suco: R$ 4`,
        marcas: ['classe', 'objeto', 'new', 'propriedade', 'get', 'set', 'public'],
      },
      {
        id: 'construtor',
        titulo: 'Construtor',
        resumo: 'O método que roda ao criar o objeto, e que obriga a dar os dados que faltam.',
        explicacao: [
          'O **construtor** é um método com o mesmo nome da classe, que roda no `new`. Ele recebe os dados e os guarda, e assim nenhum lanche nasce sem nome.',
          'Sem construtor, dá para esquecer o preço e criar um lanche que custa zero. Com ele, `new Lanche("Pastel", 6)` é o único jeito de criar — e o compilador recusa o `new Lanche()` sem nada, com o erro CS7036.',
          'Dentro do construtor, cada parâmetro vai para a propriedade dele: `Nome = nome;`. O parâmetro começa com minúscula e a propriedade com maiúscula, que é a convenção do C#.',
        ],
        exemplo: `var pastel = new Lanche("Pastel", 6);
Console.WriteLine($"{pastel.Nome}: R$ {pastel.Preco}");

class Lanche
{
    public string Nome { get; set; }
    public int Preco { get; set; }

    public Lanche(string nome, int preco)
    {
        Nome = nome;
        Preco = preco;
    }
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Pastel: R$ 6`,
        marcas: ['construtor', 'parâmetro', 'CS7036', 'new'],
      },
      {
        id: 'metodo',
        titulo: 'Métodos',
        resumo: 'O que o objeto sabe fazer, usando os próprios dados.',
        explicacao: [
          'Um **método** é uma função que mora dentro da classe. Ele enxerga as propriedades do objeto, e por isso `pastel.Descrever()` sabe que é do pastel que se fala — sem precisar receber o nome e o preço.',
          'Um método pode **devolver** um valor, com `return` e o tipo na frente do nome (`string Descrever()`), ou só **fazer** alguma coisa, com `void` (`void Vender(int quantos)`).',
          'O método com uma linha só pode ser escrito com `=>`: `public string Descrever() => $"{Nome}: R$ {Preco}";` é o mesmo que escrever as chaves e o `return`.',
        ],
        exemplo: `var pastel = new Lanche("Pastel", 6, 10);
pastel.Vender(3);
Console.WriteLine(pastel.Descrever());

class Lanche
{
    public string Nome { get; set; }
    public int Preco { get; set; }
    public int Estoque { get; set; }

    public Lanche(string nome, int preco, int estoque)
    {
        Nome = nome;
        Preco = preco;
        Estoque = estoque;
    }

    public void Vender(int quantos) => Estoque -= quantos;

    public string Descrever() => $"{Nome}: R$ {Preco}, sobram {Estoque}";
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Pastel: R$ 6, sobram 7`,
        marcas: ['método', 'void', 'return', '=>'],
      },
      {
        id: 'encapsular',
        titulo: 'Quem pode mudar o quê',
        resumo: 'O private set deixa ler de fora e mudar só por dentro, pelos métodos da classe.',
        explicacao: [
          'Com `{ get; set; }`, qualquer parte do programa muda o estoque para o número que quiser — até negativo. O jeito de proteger é o **private set**: de fora se lê, mas só a própria classe muda.',
          'Aí a única porta é o método, e o método pode conferir: `Vender` só tira do estoque o que existe. Isso se chama **encapsular**: a classe cuida dos próprios dados.',
          'Tentar mudar de fora dá o erro CS0272, e o programa nem roda. É o compilador protegendo a regra antes de alguém quebrá-la.',
        ],
        exemplo: `var pastel = new Lanche("Pastel", 10);
pastel.Estoque = -5;

class Lanche
{
    public string Nome { get; }
    public int Estoque { get; private set; }

    public Lanche(string nome, int estoque)
    {
        Nome = nome;
        Estoque = estoque;
    }
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Program.cs(2,1): error CS0272: A propriedade ou o indexador "Lanche.Estoque" não pode ser usado neste contexto porque o acessador set é inacessível`,
        marcas: ['private set', 'encapsular', 'private', 'CS0272'],
      },
    ],
  },
  {
    id: 'heranca',
    topicos: [
      {
        id: 'interface',
        titulo: 'Interface',
        resumo: 'Um contrato: diz o que a classe precisa ter, sem dizer como.',
        explicacao: [
          'Uma **interface** é uma lista do que uma classe promete ter. `interface IVendavel` diz que todo vendável tem `Nome` e um método `Preco()` — e não diz como o preço é calculado. O nome começa com `I` maiúsculo, que é a convenção.',
          'Quem implementa a interface escreve `class Pastel : IVendavel` e é obrigado a cumprir a lista. Faltou um item, o compilador recusa com o CS0535.',
          'A vantagem aparece em quem usa: uma `List<IVendavel>` guarda pastel, suco e combo juntos, e o laço chama `Preco()` de cada um sem saber de que tipo ele é.',
        ],
        exemplo: `List<IVendavel> pedido = [new Pastel(), new Suco()];
foreach (var item in pedido)
    Console.WriteLine($"{item.Nome}: R$ {item.Preco()}");

interface IVendavel
{
    string Nome { get; }
    int Preco();
}

class Pastel : IVendavel
{
    public string Nome => "Pastel";
    public int Preco() => 6;
}

class Suco : IVendavel
{
    public string Nome => "Suco";
    public int Preco() => 4;
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Pastel: R$ 6
Suco: R$ 4`,
        marcas: ['interface', 'contrato', 'implementar', 'CS0535', 'List'],
      },
      {
        id: 'heranca',
        titulo: 'Herança',
        resumo: 'A classe filha recebe o que a mãe tem, e escreve só o que muda.',
        explicacao: [
          'Na **herança**, uma classe nasce de outra: `class Combo : Lanche` quer dizer que todo combo **é** um lanche, com tudo o que o lanche tem. A classe de cima se chama **base**, ou mãe; a de baixo, **derivada**, ou filha.',
          'A filha passa os dados para o construtor da mãe com `: base(...)`. Assim o nome é guardado num lugar só, e não copiado em cada filha.',
          'Interface e herança se parecem e não são a mesma coisa. A interface só promete; a classe base já traz propriedade e código prontos. Uma classe herda de **uma** base só, mas pode implementar várias interfaces.',
        ],
        exemplo: `var combo = new Combo("Combo lanche", 9);
Console.WriteLine(combo.Etiqueta());

class Lanche
{
    public string Nome { get; }
    public Lanche(string nome) => Nome = nome;
    public string Etiqueta() => $"[{Nome}]";
}

class Combo : Lanche
{
    public int Preco { get; }
    public Combo(string nome, int preco) : base(nome) => Preco = preco;
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
[Combo lanche]`,
        marcas: ['herança', 'base', 'classe derivada', ': base', 'é um'],
      },
      {
        id: 'abstrata',
        titulo: 'Classe abstrata e override',
        resumo: 'A base que não se cria sozinha, e o método que cada filha calcula do seu jeito.',
        explicacao: [
          'Uma classe **abstract** é uma base que não existe sozinha: ninguém compra "um lanche", compra um pastel ou um suco. `new` numa classe abstrata é recusado.',
          'Ela pode ter um método **abstract**, sem corpo, que cada filha é obrigada a escrever com **override**. A base diz que todo lanche tem preço; cada filha diz qual é.',
          'Quem chama não precisa saber qual filha tem na mão: chama `Preco()` e cada objeto responde com a sua conta. Isso se chama **polimorfismo** — muitas formas, uma chamada só.',
        ],
        exemplo: `List<Lanche> pedido = [new Pastel(2), new Suco(1)];
int total = 0;
foreach (var l in pedido) total += l.Preco();
Console.WriteLine($"Total: R$ {total}");

abstract class Lanche
{
    public int Quantidade { get; }
    protected Lanche(int quantidade) => Quantidade = quantidade;
    public abstract int Preco();
}

class Pastel : Lanche
{
    public Pastel(int q) : base(q) { }
    public override int Preco() => 6 * Quantidade;
}

class Suco : Lanche
{
    public Suco(int q) : base(q) { }
    public override int Preco() => 4 * Quantidade;
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Total: R$ 16`,
        marcas: ['abstract', 'override', 'polimorfismo', 'protected'],
      },
    ],
  },
  {
    id: 'excecoes',
    topicos: [
      {
        id: 'excecao',
        titulo: 'Exceção',
        resumo: 'O erro que só aparece rodando, e derruba o programa se ninguém tratar.',
        explicacao: [
          'O compilador não pega tudo. Ele não sabe o que a pessoa vai digitar: `int.Parse("três")` compila, e só na hora de rodar descobre que "três" não é número. Aí o .NET **lança uma exceção**.',
          'Exceção que ninguém trata derruba o programa. O terminal mostra `Unhandled exception`, o tipo da exceção — aqui `System.FormatException` —, a mensagem, e a linha em que ela aconteceu.',
          'É a outra metade da tipagem estática: o compilador garante que o tipo bate, e o que depende do que acontece rodando continua podendo dar errado.',
        ],
        exemplo: `Console.WriteLine("Pedido recebido");
int quantos = int.Parse("três");
Console.WriteLine(quantos);`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Pedido recebido
Unhandled exception. System.FormatException: The input string 'três' was not in a correct format.`,
        marcas: ['exceção', 'Unhandled exception', 'FormatException', 'lançar'],
      },
      {
        id: 'try-catch',
        titulo: 'try e catch',
        resumo: 'Tentar, e dizer o que fazer se der errado, em vez de cair.',
        explicacao: [
          'O `try` marca um trecho que pode dar errado, e o `catch` diz o que fazer se der. Se nada der errado, o `catch` nem roda.',
          'O `catch` diz qual exceção ele trata: `catch (FormatException)` pega o texto que não é número e deixa passar o resto. Pegar a exceção certa é melhor do que pegar todas — um `catch` genérico esconderia também os erros que ninguém previu.',
          'Para converter número, há ainda o caminho sem exceção: `int.TryParse(texto, out int n)` devolve verdadeiro ou falso, e o número vem no `out`.',
        ],
        exemplo: `foreach (var digitado in new[] { "3", "três" })
{
    try
    {
        int quantos = int.Parse(digitado);
        Console.WriteLine($"{quantos} pastéis");
    }
    catch (FormatException)
    {
        Console.WriteLine($"\\"{digitado}\\" não é um número");
    }
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
3 pastéis
"três" não é um número`,
        marcas: ['try', 'catch', 'TryParse', 'out'],
      },
      {
        id: 'throw',
        titulo: 'Lançar a sua exceção',
        resumo: 'Quando a regra é quebrada, a classe recusa com throw, e quem chamou decide o que fazer.',
        explicacao: [
          'A classe também pode recusar. Vender mais pastel do que há no estoque não é erro do .NET — é regra da cantina. O método confere e, se a regra for quebrada, **lança**: `throw new EstoqueInsuficienteException(...)`.',
          'A exceção própria é uma classe que herda de `Exception`, e passa a mensagem para a base. Ter um tipo próprio deixa quem chama pegar **essa** exceção, e não qualquer uma.',
          'Repare quem faz o quê: a classe recusa, e quem chamou decide o que fazer — avisar, pedir outro número, desistir. A classe não escreve nada na tela, porque ela não sabe se está num programa de terminal ou num servidor.',
        ],
        exemplo: `var pastel = new Estoque(2);
try
{
    pastel.Vender(5);
}
catch (EstoqueInsuficienteException e)
{
    Console.WriteLine($"Recusado: {e.Message}");
}
Console.WriteLine($"Ainda há {pastel.Quantidade}");

class Estoque
{
    public int Quantidade { get; private set; }
    public Estoque(int q) => Quantidade = q;

    public void Vender(int n)
    {
        if (n > Quantidade) throw new EstoqueInsuficienteException($"só há {Quantidade}");
        Quantidade -= n;
    }
}

class EstoqueInsuficienteException : Exception
{
    public EstoqueInsuficienteException(string mensagem) : base(mensagem) { }
}`,
        exemploComo: 'csharp',
        exemploSaida: `$ dotnet run
Recusado: só há 2
Ainda há 2`,
        marcas: ['throw', 'Exception', 'exceção própria', 'Message'],
      },
    ],
  },
  {
    id: 'api',
    topicos: [
      {
        id: 'minimal-api',
        titulo: 'Uma API com o ASP.NET Core',
        resumo: 'O servidor do .NET: o WebApplication, uma rota por pedido, e o app.Run que não termina.',
        explicacao: [
          'O **ASP.NET Core** é a parte do .NET que faz servidor. O jeito mais curto é a **Minimal API**: `WebApplication.CreateBuilder` prepara, `Build` monta, cada `MapGet` diz o que responder a um caminho, e `app.Run()` abre a porta e fica esperando.',
          'O que a rota devolve vai para o cliente. Um objeto ou uma lista vira **JSON** sozinho, e o nome das propriedades vira minúscula: `Nome` vai como `nome`.',
          'Como na CC-BE001, o servidor não termina: o `dotnet run` deixa o terminal ocupado até o Ctrl+C. E mudar o código não muda o servidor que está de pé — é preciso parar e rodar de novo.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var lanches = new List<Lanche>
{
    new() { Id = 1, Nome = "Pastel", Preco = 6 },
    new() { Id = 2, Nome = "Suco", Preco = 4 },
};

app.MapGet("/lanches", () => lanches);

app.Run();

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ GET /lanches
← 200 OK
[
  { "id": 1, "nome": "Pastel", "preco": 6 },
  { "id": 2, "nome": "Suco", "preco": 4 }
]`,
        exemploPedidos: ['GET /lanches'],
        marcas: ['ASP.NET Core', 'Minimal API', 'MapGet', 'app.Run', 'WebApplication'],
      },
      {
        id: 'rota-com-id',
        titulo: 'O id na rota',
        resumo: 'A parte do caminho que muda vira parâmetro, e o que não existe é 404.',
        explicacao: [
          'Em `/lanches/{id:int}`, a parte entre chaves muda a cada pedido, e chega à função como parâmetro com o mesmo nome. O `:int` é uma **restrição**: `/lanches/pastel` nem entra nesta rota.',
          'A função escolhe a resposta com `Results`: `Results.Ok(lanche)` é o 200 com o lanche, e `Results.NotFound()` é o 404. Devolver `null` daria 204 sem corpo, que diz "deu certo, não há nada" — o contrário de "isso não existe".',
          'O `FirstOrDefault` procura o primeiro que satisfaz a condição, e devolve `null` se não achar nenhum.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var lanches = new List<Lanche>
{
    new() { Id = 1, Nome = "Pastel", Preco = 6 },
    new() { Id = 2, Nome = "Suco", Preco = 4 },
};

app.MapGet("/lanches/{id:int}", (int id) =>
{
    var l = lanches.FirstOrDefault(x => x.Id == id);
    return l is null ? Results.NotFound() : Results.Ok(l);
});

app.Run();

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ GET /lanches/2
← 200 OK
{ "id": 2, "nome": "Suco", "preco": 4 }

→ GET /lanches/9
← 404 Not Found`,
        exemploPedidos: ['GET /lanches/2', 'GET /lanches/9'],
        marcas: ['parâmetro de rota', 'restrição', 'Results.Ok', 'Results.NotFound', '404', 'FirstOrDefault'],
      },
      {
        id: 'criar',
        titulo: 'Criar pelo POST',
        resumo: 'O corpo do pedido vira objeto, o servidor confere, e responde 201 com o endereço do novo.',
        explicacao: [
          'No `MapPost`, um parâmetro de classe vem do **corpo** do pedido: o JSON `{"nome":"Coxinha","preco":5}` chega como um `Lanche` pronto.',
          'O servidor dá o id — quem pede não escolhe — e responde **201 Created** com `Results.Created`, que leva o endereço do lanche novo no cabeçalho `Location`.',
          'Antes de guardar, ele confere. Nome vazio não é lanche: `Results.BadRequest` responde **400**, com um corpo que diz o que está errado. Recusar com mensagem é o que deixa quem usa a API consertar o pedido.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var lanches = new List<Lanche> { new() { Id = 1, Nome = "Pastel", Preco = 6 } };

app.MapPost("/lanches", (Lanche novo) =>
{
    if (string.IsNullOrWhiteSpace(novo.Nome))
        return Results.BadRequest(new { erro = "O nome é obrigatório." });
    novo.Id = lanches.Max(l => l.Id) + 1;
    lanches.Add(novo);
    return Results.Created($"/lanches/{novo.Id}", novo);
});

app.Run();

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ POST /lanches {"nome":"Coxinha","preco":5}
← 201 Created
{ "id": 2, "nome": "Coxinha", "preco": 5 }

→ POST /lanches {"nome":"","preco":5}
← 400 Bad Request
{ "erro": "O nome é obrigatório." }`,
        exemploPedidos: ['POST /lanches {"nome":"Coxinha","preco":5}', 'POST /lanches {"nome":"","preco":5}'],
        marcas: ['MapPost', 'corpo', '201', 'Results.Created', 'Location', '400', 'BadRequest'],
      },
      {
        id: 'mudar-e-apagar',
        titulo: 'Mudar e apagar',
        resumo: 'O PUT troca os dados, o DELETE tira da lista, e os dois respondem 204 ou 404.',
        explicacao: [
          'Com o GET, o POST, o **PUT** e o **DELETE**, a API faz as quatro operações de um cadastro — criar, ler, mudar e apagar, que se chamam juntas de **CRUD**.',
          'O PUT recebe o id na rota e os dados novos no corpo. O DELETE só precisa do id. Os dois respondem **204 No Content** quando dão certo — deu certo, e não há nada a devolver — e 404 quando o id não existe.',
          'Antes de mudar ou apagar, procure o lanche. Apagar sem conferir se ele existe faz o servidor responder "apagado" para uma coisa que nunca esteve lá.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var lanches = new List<Lanche>
{
    new() { Id = 1, Nome = "Pastel", Preco = 6 },
    new() { Id = 2, Nome = "Suco", Preco = 4 },
};

app.MapGet("/lanches", () => lanches);

app.MapPut("/lanches/{id:int}", (int id, Lanche dados) =>
{
    var l = lanches.FirstOrDefault(x => x.Id == id);
    if (l is null) return Results.NotFound();
    l.Preco = dados.Preco;
    return Results.NoContent();
});

app.MapDelete("/lanches/{id:int}", (int id) =>
{
    var l = lanches.FirstOrDefault(x => x.Id == id);
    if (l is null) return Results.NotFound();
    lanches.Remove(l);
    return Results.NoContent();
});

app.Run();

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ PUT /lanches/1 {"nome":"Pastel","preco":7}
← 204 No Content

→ DELETE /lanches/2
← 204 No Content

→ DELETE /lanches/2
← 404 Not Found

→ GET /lanches
← 200 OK
[{ "id": 1, "nome": "Pastel", "preco": 7 }]`,
        exemploPedidos: ['PUT /lanches/1 {"nome":"Pastel","preco":7}', 'DELETE /lanches/2', 'DELETE /lanches/2', 'GET /lanches'],
        marcas: ['MapPut', 'MapDelete', 'CRUD', '204', 'NoContent'],
      },
    ],
  },
  {
    id: 'injecao',
    topicos: [
      {
        id: 'dependencia',
        titulo: 'Injeção de dependência',
        resumo: 'A rota não cria o que usa: ela pede, e o ASP.NET entrega.',
        explicacao: [
          'Uma **dependência** é algo de que uma parte do programa precisa para trabalhar. A rota de lanches precisa de um lugar onde os lanches estão guardados.',
          'Na **injeção de dependência**, a rota não cria esse lugar nem procura por ele numa variável solta. Ela só **pede**, como parâmetro, e quem entrega é o **contêiner** do ASP.NET, onde as dependências foram registradas no começo do programa.',
          'O pedido se faz pela interface: a rota pede um `IRepositorioDeLanches`, e não sabe se do outro lado há uma lista na memória ou um banco. Trocar um pelo outro passa a ser uma linha no registro, e nenhuma rota muda.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IRepositorioDeLanches, LanchesNaMemoria>();
var app = builder.Build();

app.MapGet("/lanches", (IRepositorioDeLanches repo) => repo.Todos());

app.Run();

interface IRepositorioDeLanches
{
    List<Lanche> Todos();
}

class LanchesNaMemoria : IRepositorioDeLanches
{
    private readonly List<Lanche> _lanches = [new() { Id = 1, Nome = "Pastel", Preco = 6 }];
    public List<Lanche> Todos() => _lanches;
}

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ GET /lanches
← 200 OK
[{ "id": 1, "nome": "Pastel", "preco": 6 }]`,
        exemploPedidos: ['GET /lanches'],
        marcas: ['injeção de dependência', 'dependência', 'contêiner', 'AddSingleton', 'repositório'],
      },
      {
        id: 'sem-registro',
        titulo: 'O que não foi registrado',
        resumo: 'Pedir o que o contêiner não tem faz o ASP.NET achar que vem do corpo, e todas as rotas param.',
        explicacao: [
          'O contêiner só entrega o que foi registrado. Esquecer o `AddSingleton` não dá erro de compilação: o C# não sabe o que o contêiner vai ter.',
          'O erro aparece no primeiro pedido. O ASP.NET olha o parâmetro, não o acha no contêiner, conclui que ele devia vir do **corpo** — e num GET não há corpo. A resposta é 500, e a mensagem diz "Body was inferred but the method does not allow inferred body parameters".',
          'E não para só nesta rota: o ASP.NET monta todas juntas, então um registro esquecido derruba a API inteira. A mensagem estranha quase sempre quer dizer isto: faltou registrar.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/lanches", (IRepositorioDeLanches repo) => repo.Todos());

app.Run();

interface IRepositorioDeLanches
{
    List<string> Todos();
}

class LanchesNaMemoria : IRepositorioDeLanches
{
    public List<string> Todos() => ["Pastel"];
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ GET /lanches
← 500 Internal Server Error
System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.`,
        exemploPedidos: ['GET /lanches'],
        marcas: ['registrar', 'Body was inferred', '500', 'contêiner'],
      },
      {
        id: 'tempo-de-vida',
        titulo: 'Singleton, Scoped e Transient',
        resumo: 'Por quanto tempo o contêiner guarda o objeto que entrega.',
        explicacao: [
          'Ao registrar, diz-se também quanto o objeto vive. **Singleton**: um só, do servidor subir até cair — todo pedido recebe o mesmo. **Scoped**: um novo a cada pedido, que some quando a resposta sai. **Transient**: um novo cada vez que alguém pede, mesmo dentro do mesmo pedido.',
          'Para um repositório que guarda na memória, a escolha decide tudo. Com Scoped, o lanche criado no POST vive num objeto que morre no fim daquele pedido — e o GET seguinte recebe um repositório novo, com a lista do começo.',
          'Com banco é o contrário: o contexto do Entity Framework é registrado como Scoped, porque quem guarda é o banco, e cada pedido abre e fecha o seu.',
        ],
        exemplo: `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<Contador>();
var app = builder.Build();

app.MapGet("/visitas", (Contador c) => ++c.Visitas);

app.Run();

class Contador
{
    public int Visitas { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ GET /visitas
← 200 OK
1

→ GET /visitas
← 200 OK
1`,
        exemploPedidos: ['GET /visitas', 'GET /visitas'],
        atencao: 'Trocar AddScoped por AddSingleton faz o mesmo exemplo contar 1, 2, 3 — e é a diferença entre um contador que funciona e um que esquece tudo a cada pedido.',
        marcas: ['Singleton', 'Scoped', 'Transient', 'tempo de vida', 'AddScoped'],
      },
    ],
  },
  {
    id: 'banco',
    topicos: [
      {
        id: 'orm',
        titulo: 'ORM e Entity Framework',
        resumo: 'Classes do C# de um lado, tabelas do banco do outro, e o ORM traduzindo entre os dois.',
        explicacao: [
          'Na CC005 você escrevia SQL à mão: `SELECT * FROM lanches WHERE preco < 6`. Um **ORM** — mapeamento objeto-relacional — faz essa ponte: cada classe vira uma tabela, cada objeto uma linha, e a consulta se escreve em C#.',
          'O ORM do .NET é o **Entity Framework Core**. A classe que fala com o banco herda de `DbContext`, e cada tabela é uma propriedade `DbSet<Lanche>`. O id vira chave primária sozinho, pelo nome.',
          'Uma consulta em C# como `db.Lanches.Where(l => l.Preco < 6)` vira SQL de verdade, que o terminal mostra quando roda. O SQL não sumiu — ele passou a ser escrito por outro programa.',
        ],
        exemplo: `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<CantinaDb>(o => o.UseSqlite("Data Source=cantina.db"));
var app = builder.Build();

using (var escopo = app.Services.CreateScope())
{
    var db = escopo.ServiceProvider.GetRequiredService<CantinaDb>();
    db.Database.EnsureCreated();
    if (!db.Lanches.Any())
    {
        db.Lanches.Add(new Lanche { Nome = "Pastel", Preco = 6 });
        db.Lanches.Add(new Lanche { Nome = "Suco", Preco = 4 });
        db.SaveChanges();
    }
}

app.MapGet("/baratos", (CantinaDb db) => db.Lanches.Where(l => l.Preco < 6).ToList());

app.Run();

class CantinaDb : DbContext
{
    public CantinaDb(DbContextOptions<CantinaDb> o) : base(o) { }
    public DbSet<Lanche> Lanches => Set<Lanche>();
}

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ GET /baratos
← 200 OK
[{ "id": 2, "nome": "Suco", "preco": 4 }]`,
        exemploPedidos: ['GET /baratos'],
        marcas: ['ORM', 'Entity Framework Core', 'DbContext', 'DbSet', 'UseSqlite', 'LINQ'],
      },
      {
        id: 'salvar',
        titulo: 'Add e SaveChanges',
        resumo: 'Mudar o objeto não muda o banco: quem grava é o SaveChanges.',
        explicacao: [
          '`db.Lanches.Add(novo)` não grava nada ainda. O contexto só **anota** que há um lanche novo. Mudar uma propriedade de um lanche lido do banco também só é anotado.',
          'Quem grava é o `db.SaveChanges()`: ele transforma tudo o que foi anotado em `INSERT`, `UPDATE` e `DELETE`, manda para o banco, e põe no objeto novo o id que o banco deu.',
          'Esquecer o `SaveChanges` é o erro mais comum, e o mais calado: o POST responde 201 com o lanche, e o GET seguinte não o encontra, porque ele nunca chegou ao banco.',
        ],
        exemplo: `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<CantinaDb>(o => o.UseSqlite("Data Source=cantina.db"));
var app = builder.Build();

using (var escopo = app.Services.CreateScope())
    escopo.ServiceProvider.GetRequiredService<CantinaDb>().Database.EnsureCreated();

app.MapGet("/lanches", (CantinaDb db) => db.Lanches.ToList());

app.MapPost("/lanches", (Lanche novo, CantinaDb db) =>
{
    db.Lanches.Add(novo);
    db.SaveChanges();
    return Results.Created($"/lanches/{novo.Id}", novo);
});

app.Run();

class CantinaDb : DbContext
{
    public CantinaDb(DbContextOptions<CantinaDb> o) : base(o) { }
    public DbSet<Lanche> Lanches => Set<Lanche>();
}

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ POST /lanches {"nome":"Coxinha","preco":5}
← 201 Created
{ "id": 1, "nome": "Coxinha", "preco": 5 }

→ GET /lanches
← 200 OK
[{ "id": 1, "nome": "Coxinha", "preco": 5 }]`,
        exemploPedidos: ['POST /lanches {"nome":"Coxinha","preco":5}', 'GET /lanches'],
        marcas: ['SaveChanges', 'Add', 'INSERT', 'EnsureCreated'],
      },
      {
        id: 'persistencia',
        titulo: 'O que sobrevive ao Ctrl+C',
        resumo: 'A lista morre com o servidor; o arquivo do banco continua na pasta.',
        explicacao: [
          'Uma `List` mora na memória do programa. Parou o servidor, a memória é devolvida, e tudo o que foi criado some. Isso se chama dado **volátil**.',
          'O banco é um arquivo, o `cantina.db`, e arquivo fica na pasta depois que o programa termina. Subir o servidor de novo abre o mesmo arquivo, e o que foi gravado está lá. Isso se chama **persistência**.',
          'É isso que se mostra ao examinador: criar pelo cliente, parar com Ctrl+C, subir de novo, e pedir a lista. O `EnsureCreated` da segunda subida vê que a tabela já existe e não apaga nada.',
        ],
        exemplo: `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<CantinaDb>(o => o.UseSqlite("Data Source=cantina.db"));
var app = builder.Build();

using (var escopo = app.Services.CreateScope())
    escopo.ServiceProvider.GetRequiredService<CantinaDb>().Database.EnsureCreated();

app.MapGet("/lanches", (CantinaDb db) => db.Lanches.ToList());

app.MapPost("/lanches", (Lanche novo, CantinaDb db) =>
{
    db.Lanches.Add(novo);
    db.SaveChanges();
    return Results.Created($"/lanches/{novo.Id}", novo);
});

app.Run();

class CantinaDb : DbContext
{
    public CantinaDb(DbContextOptions<CantinaDb> o) : base(o) { }
    public DbSet<Lanche> Lanches => Set<Lanche>();
}

class Lanche
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Preco { get; set; }
}`,
        exemploComo: 'aspnet',
        exemploSaida: `$ dotnet run
Now listening on: http://localhost:5000

→ POST /lanches {"nome":"Pamonha","preco":7}
← 201 Created
{ "id": 1, "nome": "Pamonha", "preco": 7 }

^C
$ dotnet run
Now listening on: http://localhost:5000

→ GET /lanches
← 200 OK
[{ "id": 1, "nome": "Pamonha", "preco": 7 }]`,
        exemploPedidos: ['POST /lanches {"nome":"Pamonha","preco":7}', 'REINICIAR', 'GET /lanches'],
        marcas: ['persistência', 'volátil', 'arquivo', 'reiniciar'],
      },
    ],
  },
  {
    id: 'testes',
    topicos: [
      {
        id: 'teste-automatizado',
        titulo: 'Teste automatizado',
        resumo: 'Um programa que confere outro programa, e roda inteiro com um comando.',
        explicacao: [
          'Até aqui, conferir era rodar e olhar. Um **teste automatizado** é um método que monta uma situação, chama o código e confere o resultado com um `Assert` — e roda sozinho, quantas vezes for preciso, com `dotnet test`.',
          'No .NET o mais usado é o **xUnit**. Cada teste é um método `public void` marcado com `[Fact]`, e `Assert.Equal(esperado, obtido)` falha quando os dois são diferentes. O esperado vem **primeiro**.',
          'Os testes moram num **projeto separado**, ao lado do projeto do programa, com uma referência para ele. Por isso o que se testa precisa ser `public`: classe sem `public` é `internal` e não se enxerga de outro projeto — o erro é o CS0122.',
        ],
        exemplo: `public class Cantina
{
    public int Estoque { get; private set; } = 10;
    public void Vender(int n) => Estoque -= n;
}

public class CantinaTestes
{
    [Fact]
    public void VenderTiraDoEstoque()
    {
        var c = new Cantina();
        c.Vender(3);
        Assert.Equal(7, c.Estoque);
    }

    [Fact]
    public void ComecaComDez()
    {
        Assert.Equal(10, new Cantina().Estoque);
    }
}`,
        exemploComo: 'xunit',
        exemploSaida: `$ dotnet test
Aprovado! – Com falha: 0, Aprovado: 2, Ignorado: 0, Total: 2`,
        marcas: ['teste automatizado', 'xUnit', '[Fact]', 'Assert.Equal', 'dotnet test', 'CS0122'],
      },
      {
        id: 'teste-que-falha',
        titulo: 'O teste que falha',
        resumo: 'A mensagem do Assert diz o que se esperava e o que veio.',
        explicacao: [
          'Um teste existe para falhar no dia em que o código quebrar. Quando falha, o `dotnet test` diz qual teste foi, e o `Assert.Equal` escreve o **Expected** — o que o teste esperava — e o **Actual** — o que de fato veio.',
          'Aqui o defeito está no código: vender dois tira só um. O teste não diz onde está o erro, mas diz qual comportamento quebrou, e isso já aponta para onde olhar.',
          'Um teste que nunca falha, com qualquer código, não testa nada. Um jeito de conferir é estragar o código de propósito e ver se algum teste acusa.',
        ],
        exemplo: `public class Cantina
{
    public int Estoque { get; private set; } = 10;
    public void Vender(int n) => Estoque -= 1;
}

public class CantinaTestes
{
    [Fact]
    public void VenderDoisTiraDois()
    {
        var c = new Cantina();
        c.Vender(2);
        Assert.Equal(8, c.Estoque);
    }
}`,
        exemploComo: 'xunit',
        exemploSaida: `$ dotnet test
Com falha CantinaTestes.VenderDoisTiraDois
  Assert.Equal() Failure
  Expected: 8
  Actual:   9
Com falha! – Com falha: 1, Aprovado: 0, Ignorado: 0, Total: 1`,
        marcas: ['Expected', 'Actual', 'falha', 'defeito'],
      },
      {
        id: 'theory',
        titulo: 'Vários casos com [Theory]',
        resumo: 'O mesmo teste com dados diferentes, uma linha de [InlineData] por caso.',
        explicacao: [
          'Quando o teste é o mesmo e só os números mudam, o `[Theory]` evita copiar o método. Cada `[InlineData(...)]` é um caso, e os valores chegam como parâmetros do método.',
          'O `dotnet test` conta cada caso como um teste. Três linhas de `InlineData` são três testes, e se um falha a mensagem diz com quais valores.',
          'Escolha casos que importam: o comum, o da beirada (vender exatamente o que há) e o que deveria ser recusado. Três casos do meio iguais testam a mesma coisa três vezes.',
        ],
        exemplo: `public class Precos
{
    public static int Total(int pasteis, int sucos) => pasteis * 6 + sucos * 4;
}

public class PrecosTestes
{
    [Theory]
    [InlineData(1, 0, 6)]
    [InlineData(0, 2, 8)]
    [InlineData(2, 1, 16)]
    public void SomaOPedido(int pasteis, int sucos, int esperado)
    {
        Assert.Equal(esperado, Precos.Total(pasteis, sucos));
    }
}`,
        exemploComo: 'xunit',
        exemploSaida: `$ dotnet test
Aprovado! – Com falha: 0, Aprovado: 3, Ignorado: 0, Total: 3`,
        marcas: ['[Theory]', '[InlineData]', 'casos', 'beirada'],
      },
      {
        id: 'assert-throws',
        titulo: 'Testar a recusa',
        resumo: 'Assert.Throws confere que o código lança a exceção certa.',
        explicacao: [
          'A recusa também é comportamento, e também se testa. `Assert.Throws<ArgumentException>(() => ...)` roda o trecho e passa só se ele lançar exatamente essa exceção.',
          'O trecho vai dentro de uma função `() => ...`, para o xUnit poder chamá-lo por conta própria e pegar o que for lançado. Escrito direto, ele lançaria antes do `Assert` existir, e o teste cairia.',
          'Se o código não lança nada, o teste falha com "No exception was thrown". É assim que se descobre a regra que deixou de ser conferida.',
        ],
        exemplo: `public class Cantina
{
    public int Estoque { get; private set; } = 10;
    public void Vender(int n)
    {
        if (n <= 0) throw new ArgumentException("Venda de zero ou menos.");
        Estoque -= n;
    }
}

public class CantinaTestes
{
    [Fact]
    public void VendaDeZeroERecusada()
    {
        var c = new Cantina();
        Assert.Throws<ArgumentException>(() => c.Vender(0));
    }
}`,
        exemploComo: 'xunit',
        exemploSaida: `$ dotnet test
Aprovado! – Com falha: 0, Aprovado: 1, Ignorado: 0, Total: 1`,
        marcas: ['Assert.Throws', 'ArgumentException', 'recusa', 'lambda'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, para as travas que conferem os exemplos. */
export const TOPICOS_DE_CSHARP: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_CSHARP: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'Compilar antes de rodar',
    resumo: 'O .NET, o compilador que lê tudo antes, e o tipo que não muda.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m1-teoria'], perguntas: 4,
        titulo: 'O compilador vem antes',
        resumo: 'O .NET e o dotnet, a compilação, as duas diferenças da tipagem estática, e o texto que pode ser nulo.',
        topicos: cap('compilar'),
      },
      {
        id: 'm1-lab', tipo: 'dotnet', licao: 'compilar',
        titulo: 'A ficha de quem chega',
        resumo: 'Um programa que não compila: ler o erro, consertar o tipo, tirar o aviso de nulo e acertar a conta.',
        verificacoes: ['viu-recusar', 'compila', 'sem-avisos', 'proxima-idade', 'rodou'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'Classes',
    resumo: 'O molde, o construtor, os métodos e quem pode mudar o quê.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m2-teoria'], perguntas: 4,
        titulo: 'A classe e o objeto',
        resumo: 'Propriedade, construtor, método e o private set.',
        topicos: cap('classes'),
      },
      {
        id: 'm2-lab', tipo: 'dotnet', licao: 'classes',
        titulo: 'O Membro do clube',
        resumo: 'A classe com nome, idade e unidade, o construtor, a apresentação e o aniversário.',
        verificacoes: ['propriedades', 'construtor', 'apresentar', 'aniversario', 'idade-guardada'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Interface e herança',
    resumo: 'O contrato, a base que se herda e o método que cada filha calcula.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m3-teoria'], perguntas: 4,
        titulo: 'Contrato e família',
        resumo: 'A interface, a herança, a classe abstrata e o override.',
        topicos: cap('heranca'),
      },
      {
        id: 'm3-lab', tipo: 'dotnet', licao: 'heranca',
        titulo: 'As atividades do mês',
        resumo: 'A interface IAtividade, a base Atividade, e a Caminhada e o Acampamento herdando dela.',
        verificacoes: ['interface', 'base', 'herdam', 'pontos'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Exceções',
    resumo: 'O erro que só aparece rodando, e o programa que não cai.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m4-teoria'], perguntas: 4,
        titulo: 'Quando dá errado rodando',
        resumo: 'A exceção, o try e o catch, e a exceção própria lançada com throw.',
        topicos: cap('excecoes'),
      },
      {
        id: 'm4-lab', tipo: 'dotnet', licao: 'excecoes',
        titulo: 'O caixa da unidade',
        resumo: 'O texto que derrubava o programa, o saque que deixava o saldo negativo, e o aviso ao tesoureiro.',
        verificacoes: ['viu-cair', 'texto-nao-derruba', 'excecao-propria', 'sacar-recusa', 'trata-saldo'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'Uma API em C#',
    resumo: 'O ASP.NET Core e as quatro operações de um cadastro.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m5-teoria'], perguntas: 4,
        titulo: 'O servidor do .NET',
        resumo: 'A Minimal API, o id na rota, o POST que confere e o PUT e o DELETE.',
        topicos: cap('api'),
      },
      {
        id: 'm5-lab', tipo: 'dotnet', licao: 'api',
        titulo: 'A API dos membros',
        resumo: 'Buscar, cadastrar, mudar e apagar membros, com o código certo em cada resposta.',
        verificacoes: ['um', 'criar', 'mudar', 'apagar', 'nome', 'cliente'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'Injeção de dependência',
    resumo: 'A rota que pede o que precisa, e o contêiner que entrega.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m6-teoria'], perguntas: 4,
        titulo: 'Pedir em vez de criar',
        resumo: 'A dependência pela interface, o registro esquecido e o tempo de vida de cada uma.',
        topicos: cap('injecao'),
      },
      {
        id: 'm6-lab', tipo: 'dotnet', licao: 'injecao',
        titulo: 'O repositório dos membros',
        resumo: 'A interface do repositório, a classe na memória, o registro no contêiner e as rotas recebendo.',
        verificacoes: ['interface', 'implementa', 'registrado', 'rotas-recebem', 'guarda'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'O banco pelo ORM',
    resumo: 'O Entity Framework, o SaveChanges e o servidor que guarda.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m7-teoria'], perguntas: 4,
        titulo: 'Classes de um lado, tabelas do outro',
        resumo: 'O ORM, o Add e o SaveChanges, e o dado que sobrevive a desligar o servidor.',
        topicos: cap('banco'),
      },
      {
        id: 'm7-lab', tipo: 'dotnet', licao: 'banco',
        titulo: 'Os membros no banco',
        resumo: 'O ClubeDb no SQLite, a tabela criada ao subir, e os membros que voltam depois do Ctrl+C.',
        verificacoes: ['contexto', 'registrado', 'tabela', 'guarda', 'sobrevive', 'viu-sobreviver'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'Testes automatizados',
    resumo: 'O código que confere o código, rodado com o dotnet test.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CSHARP['m8-teoria'], perguntas: 4,
        titulo: 'Conferir sem olhar',
        resumo: 'O xUnit, o teste que falha, o [Theory] e o teste da recusa.',
        topicos: cap('testes'),
      },
      {
        id: 'm8-lab', tipo: 'dotnet', licao: 'testes',
        titulo: 'A taxa do acampamento',
        resumo: 'Os testes da calculadora da taxa: três que passam, vários casos, a recusa, e um defeito pego.',
        verificacoes: ['enxerga', 'tres', 'teoria', 'excecao', 'pega-defeito', 'rodou'],
      },
    ],
  },
];
