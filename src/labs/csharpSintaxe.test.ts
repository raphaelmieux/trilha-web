import { describe, it, expect } from 'vitest';

/*
  O leitor de C# — a sintaxe que a CC-BE002 usa, a biblioteca escrita em C#
  e o código de cada erro de leitura. A mensagem e a posição de cada um são
  conferidas contra o .NET de verdade em `csharpSimulado.test.ts`.
*/
import { lerArquivoCs, ErroDeSintaxe } from './csharpSintaxe';
import { BIBLIOTECAS_CSHARP } from './bibliotecasCsharp';

const programas: Record<string, string> = {
  topo: `using System;
int idade = 12;
string nome = "Ana";
Console.WriteLine($"{nome} tem {idade} anos");
var notas = new List<int> { 7, 8, 9 };
double media = notas.Average();
Console.WriteLine($"Média: {media:F2}");
foreach (var n in notas.Where(x => x > 7).OrderBy(x => x)) Console.WriteLine(n);
if (idade >= 10 && nome is not null) { Console.WriteLine("ok"); } else Console.WriteLine("não");
int? talvez = null;
Console.WriteLine(talvez ?? 0);
for (int i = 0; i < 3; i++) { if (i == 1) continue; }
`,
  classes: `namespace Clube;
public interface IAnimal { string Som(); }
public abstract class Pessoa
{
    public string Nome { get; set; } = "";
    public int Idade { get; private set; }
    protected Pessoa(string nome, int idade) { Nome = nome; Idade = idade; }
    public abstract string Papel();
    public override string ToString() => $"{Nome} ({Papel()})";
}
public class Desbravador : Pessoa
{
    private readonly List<string> _especialidades = new();
    public Desbravador(string nome, int idade) : base(nome, idade) { }
    public override string Papel() => "desbravador";
    public void Adicionar(string e)
    {
        if (string.IsNullOrWhiteSpace(e)) throw new ArgumentException("vazia", nameof(e));
        _especialidades.Add(e);
    }
}
public record Membro(int Id, string Nome, int Idade);
public enum Unidade { Falcao, Tucano = 3, Onca }
`,
  api: `using Microsoft.EntityFrameworkCore;
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));
builder.Services.AddScoped<IServicoDeMembros, ServicoDeMembros>();
var app = builder.Build();
app.MapGet("/membros", async (ClubeDb db) => await db.Membros.ToListAsync());
app.MapGet("/membros/{id:int}", async (int id, ClubeDb db) =>
    await db.Membros.FindAsync(id) is Membro m ? Results.Ok(m) : Results.NotFound());
app.MapPost("/membros", async (Membro m, ClubeDb db) =>
{
    if (string.IsNullOrWhiteSpace(m.Nome)) return Results.BadRequest(new { erro = "nome" });
    db.Membros.Add(m);
    await db.SaveChangesAsync();
    return Results.Created($"/membros/{m.Id}", m);
});
app.Run();
class ClubeDb(DbContextOptions<ClubeDb> o) : DbContext(o)
{
    public DbSet<Membro> Membros => Set<Membro>();
}
`,
  padroes: `object x = 5;
string d = x switch { int n when n > 3 => "grande", int => "int", string s => s, null => "nulo", _ => "?" };
switch (d) { case "grande": Console.WriteLine(1); break; default: break; }
try { int.Parse("a"); } catch (FormatException e) when (e.Message != "") { Console.WriteLine(e.Message); } finally { }
if (x is int { } y and > 2) Console.WriteLine(y);
var t = (1, "a");
int[] v = { 1, 2 };
int[] w = new int[3];
var dic = new Dictionary<string, int> { ["a"] = 1 };
List<int> c = [1, 2, 3];
Func<int, int> dobro = n => n * 2;
if (int.TryParse("3", out var k)) Console.WriteLine(k);
var a = (double)k / 2;
var b = c.Count > 0 ? c[0] : -1;
k += 1; k <<= 1;
`,
  teste: `using Xunit;
public class TesteDoClube
{
    [Fact]
    public void SomaFunciona() { Assert.Equal(4, 2 + 2); }
    [Theory]
    [InlineData(1, 2)]
    public void Maior(int a, int b) => Assert.True(b > a);
}
`,
};

describe('o leitor de C# aceita o que a vereda escreve', () => {
  for (const [nome, fonte] of Object.entries(programas)) {
    it(nome, () => {
      try {
        const a = lerArquivoCs('Program.cs', fonte);
        expect(a.topo.length + a.tipos.length).toBeGreaterThan(0);
      } catch (e) {
        if (e instanceof ErroDeSintaxe) {
          const ln = fonte.slice(0, e.ini).split('\n');
          throw new Error(`${e.codigo} ${e.message} em ${ln.length}:${ln[ln.length - 1].length + 1}`);
        }
        throw e;
      }
    });
  }
  it('erros', () => {
    const casos: [string, string][] = [
      ['Console.WriteLine("oi")\n', 'CS1002'],
      ['int x = 3\nint y = 4;', 'CS1003'],
      ['x + 1;', 'CS0201'],
      ['Console.WriteLine("oi";', 'CS1026'],
    ];
    for (const [f, c] of casos) {
      let codigo = '';
      try { lerArquivoCs('Program.cs', f); } catch (e) { codigo = (e as ErroDeSintaxe).codigo; }
      expect(codigo, f).toBe(c);
    }
  });
});
describe('a biblioteca do .NET, escrita em C#, é lida pelo mesmo leitor', () => {
  for (const [k, f] of Object.entries(BIBLIOTECAS_CSHARP)) it(k, () => {
    try { const a = lerArquivoCs(`<${k}>`, f, true); expect(a.tipos.length).toBeGreaterThan(0); }
    catch (e) { const ln = f.slice(0, (e as ErroDeSintaxe).ini).split('\n'); throw new Error(`${(e as Error).message} em ${ln.length}`); }
  });
});
