import type { PastaCs } from './csharpSimulado';
import type { LicaoDaCcBe002 } from './metasDaCcBe002';

/**
 * As soluções de referência da CC-BE002: o que fecha cada lição. Moram fora
 * da tela, pela razão das da CC005 e da CC-BE001 — duas travas as usam, a do
 * motor e a que clica, e escritas duas vezes elas divergiriam no primeiro
 * ajuste. São só os arquivos que a pessoa escreve; o resto vem do modelo.
 */

const MEMBRO = `class Membro
{
    public string Nome { get; set; }
    public int Idade { get; private set; }
    public string Unidade { get; set; }

    public Membro(string nome, int idade, string unidade)
    {
        Nome = nome;
        Idade = idade;
        Unidade = unidade;
    }

    public string Apresentar() => $"{Nome}, {Idade} anos, unidade {Unidade}";

    public void FazerAniversario()
    {
        Idade++;
    }
}
`;

const ATIVIDADES = `interface IAtividade
{
    string Nome { get; }
    int Pontos();
}

abstract class Atividade : IAtividade
{
    public string Nome { get; }

    protected Atividade(string nome)
    {
        Nome = nome;
    }

    public abstract int Pontos();
}

class Caminhada : Atividade
{
    private readonly int _quilometros;

    public Caminhada(string nome, int quilometros) : base(nome)
    {
        _quilometros = quilometros;
    }

    public override int Pontos() => _quilometros * 10;
}

class Acampamento : Atividade
{
    private readonly int _noites;

    public Acampamento(string nome, int noites) : base(nome)
    {
        _noites = noites;
    }

    public override int Pontos() => _noites * 50;
}
`;

const CAIXA = `class SaldoInsuficienteException : Exception
{
    public SaldoInsuficienteException(string mensagem) : base(mensagem) { }
}

class Caixa
{
    public decimal Saldo { get; private set; }

    public void Depositar(decimal valor) => Saldo += valor;

    public void Sacar(decimal valor)
    {
        if (valor > Saldo) throw new SaldoInsuficienteException($"O caixa só tem {Saldo:C}.");
        Saldo -= valor;
    }
}
`;

const PROGRAMA_DO_CAIXA = `var caixa = new Caixa();
caixa.Depositar(100);

Console.Write("Quanto sacar? ");
try
{
    decimal valor = decimal.Parse(Console.ReadLine() ?? "");
    caixa.Sacar(valor);
}
catch (FormatException)
{
    Console.WriteLine("Digite um número, como 25 ou 12,50.");
}
catch (SaldoInsuficienteException e)
{
    Console.WriteLine(e.Message);
}

Console.WriteLine($"Saldo: {caixa.Saldo:C}");
`;

const API = `var builder = WebApplication.CreateBuilder(args);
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

const INJECAO = `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IRepositorioDeMembros, RepositorioNaMemoria>();
var app = builder.Build();

app.MapGet("/membros", (IRepositorioDeMembros repo) => repo.Todos());

app.MapGet("/membros/{id:int}", (int id, IRepositorioDeMembros repo) =>
    repo.Buscar(id) is Membro m ? Results.Ok(m) : Results.NotFound());

app.MapPost("/membros", (Membro novo, IRepositorioDeMembros repo) =>
{
    if (string.IsNullOrWhiteSpace(novo.Nome)) return Results.BadRequest(new { erro = "O nome é obrigatório." });
    var criado = repo.Criar(novo);
    return Results.Created($"/membros/{criado.Id}", criado);
});

app.MapPut("/membros/{id:int}", (int id, Membro dados, IRepositorioDeMembros repo) =>
    repo.Mudar(id, dados) ? Results.NoContent() : Results.NotFound());

app.MapDelete("/membros/{id:int}", (int id, IRepositorioDeMembros repo) =>
    repo.Apagar(id) ? Results.NoContent() : Results.NotFound());

app.Run();

interface IRepositorioDeMembros
{
    List<Membro> Todos();
    Membro? Buscar(int id);
    Membro Criar(Membro novo);
    bool Mudar(int id, Membro dados);
    bool Apagar(int id);
}

class RepositorioNaMemoria : IRepositorioDeMembros
{
    private readonly List<Membro> _membros =
    [
        new() { Id = 1, Nome = "Ana", Unidade = "Águia" },
        new() { Id = 2, Nome = "Beto", Unidade = "Falcão" },
    ];

    public List<Membro> Todos() => _membros;

    public Membro? Buscar(int id) => _membros.FirstOrDefault(m => m.Id == id);

    public Membro Criar(Membro novo)
    {
        novo.Id = _membros.Count == 0 ? 1 : _membros.Max(m => m.Id) + 1;
        _membros.Add(novo);
        return novo;
    }

    public bool Mudar(int id, Membro dados)
    {
        var m = Buscar(id);
        if (m is null) return false;
        m.Nome = dados.Nome;
        m.Unidade = dados.Unidade;
        return true;
    }

    public bool Apagar(int id)
    {
        var m = Buscar(id);
        if (m is null) return false;
        _membros.Remove(m);
        return true;
    }
}

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Unidade { get; set; } = "";
}
`;

const BANCO = `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));
var app = builder.Build();

using (var escopo = app.Services.CreateScope())
{
    escopo.ServiceProvider.GetRequiredService<ClubeDb>().Database.EnsureCreated();
}

app.MapGet("/membros", (ClubeDb db) => db.Membros.OrderBy(m => m.Id).ToList());

app.MapPost("/membros", (Membro novo, ClubeDb db) =>
{
    db.Membros.Add(novo);
    db.SaveChanges();
    return Results.Created($"/membros/{novo.Id}", novo);
});

app.Run();

class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> opcoes) : base(opcoes) { }
    public DbSet<Membro> Membros => Set<Membro>();
}

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public string Unidade { get; set; } = "";
}
`;

const TAXA = `namespace Clube;

// A taxa do acampamento: R$ 80 por pessoa; quem tem menos de 10 anos
// paga meia. Irmãos inscritos juntos têm 10% de desconto no total.
public class CalculadoraDeTaxa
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

const TESTES = `using Clube;

namespace Clube.Testes;

public class CalculadoraDeTaxaTestes
{
    private readonly CalculadoraDeTaxa _calc = new();

    [Theory]
    [InlineData(9, 40)]
    [InlineData(10, 80)]
    [InlineData(15, 80)]
    public void TaxaPelaIdade(int idade, decimal esperado)
    {
        Assert.Equal(esperado, _calc.Taxa(idade));
    }

    [Fact]
    public void IrmaosTemDesconto()
    {
        Assert.Equal(108m, _calc.TotalDosIrmaos(new List<int> { 8, 12 }));
    }

    [Fact]
    public void SozinhoNaoTemDesconto()
    {
        Assert.Equal(80m, _calc.TotalDosIrmaos(new List<int> { 12 }));
    }

    [Fact]
    public void IdadeNegativaEhRecusada()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => _calc.Taxa(-1));
    }
}
`;

export const REFERENCIAS_DA_CC_BE002: Record<LicaoDaCcBe002, PastaCs> = {
  compilar: {
    'Program.cs': `Console.Write("Nome: ");
string nome = Console.ReadLine() ?? "";

Console.Write("Idade: ");
int idade = int.Parse(Console.ReadLine() ?? "0");

int proxima = idade + 1;
Console.WriteLine($"{nome} vai fazer {proxima} anos.");
`,
  },
  classes: { 'Membro.cs': MEMBRO },
  heranca: { 'Atividades.cs': ATIVIDADES },
  excecoes: { 'Caixa.cs': CAIXA, 'Program.cs': PROGRAMA_DO_CAIXA },
  api: { 'Program.cs': API },
  injecao: { 'Program.cs': INJECAO },
  banco: { 'Program.cs': BANCO },
  testes: { 'Clube/CalculadoraDeTaxa.cs': TAXA, 'Clube.Testes/CalculadoraDeTaxaTestes.cs': TESTES },
};
