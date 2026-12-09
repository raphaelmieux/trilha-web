/**
 * O que cada lição de fazer da CC-BE002 abre: os arquivos de partida, com o
 * enunciado em comentário, onde ele fica à vista enquanto se escreve.
 *
 * Cada um abre sem nenhuma tarefa feita — `metasDaCcBe002.test.ts` confere —,
 * e as soluções de referência moram em `referenciasDaCcBe002.ts`, longe da
 * tela. O Program.cs das lições de classe e de herança é só de leitura: ele é
 * quem usa o que a pessoa escreve, e mudá-lo seria mudar a pergunta.
 */

export const MODELO_COMPILAR = `// A ficha de quem chega ao clube: o programa pergunta o nome e a
// idade, e diz quantos anos a pessoa vai fazer no próximo aniversário.
//
// Ele ainda não compila. Rode "dotnet run" no terminal e leia o que o
// compilador responde: o caminho, a linha, a coluna e o erro.

Console.Write("Nome: ");
string nome = Console.ReadLine();

Console.Write("Idade: ");
int idade = Console.ReadLine();

int proxima = idade + "1";
Console.WriteLine($"{nome} vai fazer {proxima} anos.");
`;

export const PROGRAMA_DOS_MEMBROS = `// Este arquivo usa a classe Membro, e não muda:
// quem você escreve é o Membro.cs.

var ana = new Membro("Ana", 12, "Águia");
var beto = new Membro("Beto", 13, "Falcão");

Console.WriteLine(ana.Apresentar());
Console.WriteLine(beto.Apresentar());

ana.FazerAniversario();
Console.WriteLine($"{ana.Nome} agora tem {ana.Idade} anos.");
`;

export const MODELO_MEMBRO = `// A classe Membro é o molde de cada desbravador do clube.
//
// Ela precisa de:
//  - três propriedades: Nome (texto), Idade (número) e Unidade (texto);
//  - um construtor que receba as três, nessa ordem;
//  - um método Apresentar, que devolve "Ana, 12 anos, unidade Águia";
//  - um método FazerAniversario, que soma um à idade.

class Membro
{
}
`;

export const PROGRAMA_DAS_ATIVIDADES = `// Este arquivo soma os pontos das atividades do mês, e não muda.
// Ele fala com cada atividade pela interface IAtividade, sem saber
// de que tipo ela é.

List<IAtividade> atividades =
[
    new Caminhada("Trilha do Morro", 8),
    new Acampamento("Acampamento de inverno", 2),
    new Caminhada("Volta do lago", 3),
];

int total = 0;
foreach (var a in atividades)
{
    Console.WriteLine($"{a.Nome}: {a.Pontos()} pontos");
    total += a.Pontos();
}
Console.WriteLine($"Total: {total} pontos");
`;

export const MODELO_ATIVIDADES = `// Toda atividade tem um nome e vale pontos.
//
// Escreva aqui:
//  - a interface IAtividade, com a propriedade Nome e o método Pontos();
//  - a classe abstrata Atividade, que implementa IAtividade e guarda o Nome;
//  - a Caminhada, que herda de Atividade e vale 10 pontos por quilômetro;
//  - o Acampamento, que herda de Atividade e vale 50 pontos por noite.
`;

export const MODELO_CAIXA = `// O caixa da unidade.
//
// Sacar mais do que tem deveria ser recusado: hoje o saldo fica
// negativo e ninguém fica sabendo.

class Caixa
{
    public decimal Saldo { get; private set; }

    public void Depositar(decimal valor) => Saldo += valor;

    public void Sacar(decimal valor)
    {
        Saldo -= valor;
    }
}
`;

export const MODELO_PROGRAMA_DO_CAIXA = `// O tesoureiro digita quanto vai sair do caixa, que começa com R$ 100.
// Rode com uma palavra na entrada, e depois com 500: nos dois casos o
// programa termina mal.

var caixa = new Caixa();
caixa.Depositar(100);

Console.Write("Quanto sacar? ");
decimal valor = decimal.Parse(Console.ReadLine() ?? "");
caixa.Sacar(valor);

Console.WriteLine($"Saldo: {caixa.Saldo:C}");
`;

export const MODELO_API = `// A API dos membros do clube. Ela só sabe listar todos:
//   GET /membros
//
// Faltam as outras operações:
//   GET    /membros/{id}  — um membro, ou 404
//   POST   /membros       — cadastra, e responde 201 com o endereço do novo
//   PUT    /membros/{id}  — muda os dados, e responde 204, ou 404
//   DELETE /membros/{id}  — apaga, e responde 204, ou 404
//
// Rode "dotnet run" e mande pedidos pelo cliente de testes, ao lado.

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var membros = new List<Membro>
{
    new() { Id = 1, Nome = "Ana", Unidade = "Águia" },
    new() { Id = 2, Nome = "Beto", Unidade = "Falcão" },
};

app.MapGet("/membros", () => membros);

app.Run();

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Unidade { get; set; } = "";
}
`;

export const MODELO_INJECAO = `// A mesma API, agora com a lista solta no meio do programa.
//
// Mude para um repositório: uma interface IRepositorioDeMembros que diz o
// que se faz com os membros, uma classe que os guarda na memória, o
// registro dela no contêiner, e as rotas recebendo o repositório como
// parâmetro.

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var membros = new List<Membro>
{
    new() { Id = 1, Nome = "Ana", Unidade = "Águia" },
    new() { Id = 2, Nome = "Beto", Unidade = "Falcão" },
};

app.MapGet("/membros", () => membros);

app.MapGet("/membros/{id:int}", (int id) =>
    membros.FirstOrDefault(m => m.Id == id) is Membro m ? Results.Ok(m) : Results.NotFound());

app.MapPost("/membros", (Membro novo) =>
{
    if (string.IsNullOrWhiteSpace(novo.Nome)) return Results.BadRequest(new { erro = "O nome é obrigatório." });
    novo.Id = membros.Count == 0 ? 1 : membros.Max(m => m.Id) + 1;
    membros.Add(novo);
    return Results.Created($"/membros/{novo.Id}", novo);
});

app.MapPut("/membros/{id:int}", (int id, Membro dados) =>
{
    var m = membros.FirstOrDefault(x => x.Id == id);
    if (m is null) return Results.NotFound();
    m.Nome = dados.Nome;
    m.Unidade = dados.Unidade;
    return Results.NoContent();
});

app.MapDelete("/membros/{id:int}", (int id) =>
{
    var m = membros.FirstOrDefault(x => x.Id == id);
    if (m is null) return Results.NotFound();
    membros.Remove(m);
    return Results.NoContent();
});

app.Run();

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Unidade { get; set; } = "";
}
`;

export const MODELO_BANCO = `// A API dos membros, guardando na memória: desligou o servidor, perdeu
// tudo. Troque a lista por um banco SQLite, pelo Entity Framework Core.
//
// O pacote já está no projeto. Faltam:
//  - a classe ClubeDb, que herda de DbContext e tem a tabela Membros;
//  - o registro dela, ligado ao arquivo clube.db;
//  - criar a tabela quando o servidor sobe;
//  - as rotas recebendo o ClubeDb e gravando com SaveChanges.

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var membros = new List<Membro>();

app.MapGet("/membros", () => membros);

app.MapPost("/membros", (Membro novo) =>
{
    novo.Id = membros.Count + 1;
    membros.Add(novo);
    return Results.Created($"/membros/{novo.Id}", novo);
});

app.Run();

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Unidade { get; set; } = "";
}
`;

export const PROGRAMA_DO_SERVIDOR_DE_TESTES = `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var calc = new Clube.CalculadoraDeTaxa();
app.MapGet("/taxa/{idade:int}", (int idade) => calc.Taxa(idade));

app.Run();
`;

export const MODELO_TAXA = `namespace Clube;

// A taxa do acampamento: R$ 80 por pessoa; quem tem menos de 10 anos
// paga meia. Irmãos inscritos juntos têm 10% de desconto no total.
class CalculadoraDeTaxa
{
    public decimal Taxa(int idade)
    {
        if (idade < 0) throw new ArgumentOutOfRangeException(nameof(idade), "A idade não pode ser negativa.");
        return idade < 10 ? 40m : 80m;
    }

    public decimal TotalDosIrmaos(List<int> idades)
    {
        decimal total = 0;
        foreach (var idade in idades) total += Taxa(idade);
        return idades.Count >= 2 ? total * 0.9m : total;
    }
}
`;

export const MODELO_TESTES = `using Clube;

namespace Clube.Testes;

// Os testes da calculadora de taxa. Cada [Fact] é um teste: o dotnet test
// roda todos e diz quais passaram.
public class CalculadoraDeTaxaTestes
{
    private readonly CalculadoraDeTaxa _calc = new();

    [Fact]
    public void Exemplo()
    {
        Assert.True(true);
    }
}
`;
