import type { PastaCs } from './csharpSimulado';
import { USINGS_DO_MODELO_DE_TESTES } from './modeloDeTestes';
import { SAIDAS_DO_CLUBE, SAIDAS_DA_VARIANTE, type SaidaInicial, type EtapaDoServico } from './projetoDeServidor';

/**
 * A API das saídas do clube, em C#, etapa por etapa — a mesma API que
 * `saidasApiNode.ts` escreve em Node, com as mesmas rotas, os mesmos códigos
 * e os mesmos nomes de campo, porque as tarefas são escritas uma vez e
 * conferidas pelo que a API responde.
 *
 * O jeito é o do .NET: o Minimal API da CC-BE002, o repositório atrás de uma
 * interface — a memória vira banco trocando uma linha do contêiner, e não as
 * rotas —, o EF Core com SQLite, o xUnit num projeto ao lado, e a chave numa
 * variável de ambiente, que o `IConfiguration` lê sem código nenhum.
 *
 * A solução tem dois projetos, como a do `dotnet new` com testes: `Clube/` é
 * a API e `Clube.Testes/` é o xUnit que a referencia. É o arranjo da lição
 * de testes da CC-BE002, e é por ele que o `dotnet test` acha os dois.
 */

const ORDEM: EtapaDoServico[] = ['comeco', 'rotas', 'entrada', 'banco', 'acesso', 'falha', 'testes'];
const ja = (etapa: EtapaDoServico, desde: EtapaDoServico) => ORDEM.indexOf(etapa) >= ORDEM.indexOf(desde);

export const PROJETO_CSHARP = 'Clube';
export const PROJETO_DE_TESTES_CSHARP = 'Clube.Testes';
export const ARQUIVO_DOS_DADOS_CSHARP = `${PROJETO_CSHARP}/Dados.cs`;
export const PROGRAMA_CSHARP = `${PROJETO_CSHARP}/Program.cs`;

const aspas = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

export function dadosEmCsharp(saidas: SaidaInicial[]): string {
  const linhas = saidas.map(s => `        new Saida { Id = ${s.id}, Titulo = ${aspas(s.titulo)}, Data = ${aspas(s.data)}, Vagas = ${s.vagas} },`);
  return `namespace Clube;

// As saídas que o clube já tem marcadas quando a API sobe pela primeira vez.
public static class Dados
{
    public static List<Saida> Saidas => new()
    {
${linhas.join('\n')}
    };
}
`;
}

function modelos(etapa: EtapaDoServico): string {
  const feriado = ja(etapa, 'falha') ? '\n    public string? Feriado { get; set; }' : '';
  return `namespace Clube;

public class Saida
{
    public int Id { get; set; }
    public string Titulo { get; set; } = "";
    public string Data { get; set; } = "";
    public int Vagas { get; set; }${feriado}
}

public class Inscricao
{
    public int Id { get; set; }
    public int SaidaId { get; set; }
    public string Nome { get; set; } = "";
}

// O que chega no corpo do pedido. Tudo pode faltar, e é a validação que diz o quê.
public record SaidaPedido(string? Titulo, string? Data, int? Vagas);

public record InscricaoPedido(string? Nome);
${ja(etapa, 'falha') ? '\n// Um feriado como a BrasilAPI o devolve.\npublic record Feriado(string Date, string Name);\n' : ''}`;
}

const REPOSITORIO = `namespace Clube;

// O que as rotas pedem a quem guarda as saídas. A memória e o banco
// respondem às mesmas perguntas: trocar um pelo outro é trocar uma linha
// do contêiner, e as rotas não mudam.
public interface IRepositorio
{
    List<Saida> Listar();
    Saida? Buscar(int id);
    Saida Criar(Saida nova);
    Saida? Atualizar(int id, Saida dados);
    bool Apagar(int id);
    List<Inscricao> Inscritos(int saidaId);
    Inscricao Inscrever(int saidaId, string nome);
}
`;

function memoria(etapa: EtapaDoServico): string {
  const feriado = ja(etapa, 'falha') ? '\n        s.Feriado = dados.Feriado;' : '';
  return `namespace Clube;

// Por enquanto as saídas moram na memória: parar o servidor apaga o que mudou.
public class Memoria : IRepositorio
{
    private readonly List<Saida> _saidas = Dados.Saidas;
    private readonly List<Inscricao> _inscricoes = new();

    public List<Saida> Listar() => _saidas.OrderBy(s => s.Data).ThenBy(s => s.Id).ToList();

    public Saida? Buscar(int id) => _saidas.FirstOrDefault(s => s.Id == id);

    public Saida Criar(Saida nova)
    {
        nova.Id = _saidas.Count == 0 ? 1 : _saidas.Max(s => s.Id) + 1;
        _saidas.Add(nova);
        return nova;
    }

    public Saida? Atualizar(int id, Saida dados)
    {
        var s = Buscar(id);
        if (s is null) return null;
        s.Titulo = dados.Titulo;
        s.Data = dados.Data;
        s.Vagas = dados.Vagas;${feriado}
        return s;
    }

    public bool Apagar(int id) => _saidas.RemoveAll(s => s.Id == id) > 0;

    public List<Inscricao> Inscritos(int saidaId) => _inscricoes.Where(i => i.SaidaId == saidaId).ToList();

    public Inscricao Inscrever(int saidaId, string nome)
    {
        var nova = new Inscricao { Id = _inscricoes.Count + 1, SaidaId = saidaId, Nome = nome };
        _inscricoes.Add(nova);
        return nova;
    }
}
`;
}

function banco(etapa: EtapaDoServico): string {
  const feriado = ja(etapa, 'falha') ? '\n        s.Feriado = dados.Feriado;' : '';
  return `using Microsoft.EntityFrameworkCore;

namespace Clube;

// O banco mora no arquivo saidas.db: parar e subir de novo não apaga nada.
public class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> opcoes) : base(opcoes) { }
    public DbSet<Saida> Saidas => Set<Saida>();
    public DbSet<Inscricao> Inscricoes => Set<Inscricao>();
}

public class Banco : IRepositorio
{
    private readonly ClubeDb _db;

    public Banco(ClubeDb db) { _db = db; }

    public List<Saida> Listar() => _db.Saidas.OrderBy(s => s.Data).ThenBy(s => s.Id).ToList();

    public Saida? Buscar(int id) => _db.Saidas.Find(id);

    public Saida Criar(Saida nova)
    {
        _db.Saidas.Add(nova);
        _db.SaveChanges();
        return nova;
    }

    public Saida? Atualizar(int id, Saida dados)
    {
        var s = Buscar(id);
        if (s is null) return null;
        s.Titulo = dados.Titulo;
        s.Data = dados.Data;
        s.Vagas = dados.Vagas;${feriado}
        _db.SaveChanges();
        return s;
    }

    public bool Apagar(int id)
    {
        var s = Buscar(id);
        if (s is null) return false;
        _db.Saidas.Remove(s);
        _db.SaveChanges();
        return true;
    }

    public List<Inscricao> Inscritos(int saidaId) => _db.Inscricoes.Where(i => i.SaidaId == saidaId).OrderBy(i => i.Id).ToList();

    public Inscricao Inscrever(int saidaId, string nome)
    {
        var nova = new Inscricao { SaidaId = saidaId, Nome = nome };
        _db.Inscricoes.Add(nova);
        _db.SaveChanges();
        return nova;
    }
}
`;
}

const VALIDAR = `namespace Clube;

// As regras de cada campo, num lugar só: a rota que cria e a que atualiza
// recusam a mesma coisa, e os testes conferem as duas de uma vez.
public static class Validar
{
    // A data precisa estar escrita como AAAA-MM-DD e existir no calendário:
    // o TryParseExact recusa 2026-02-30 e aceita 2028-02-29.
    public static bool DataExiste(string? texto) => DateOnly.TryParseExact(texto, "yyyy-MM-dd", out _);

    public static List<string> Saida(SaidaPedido pedido)
    {
        var erros = new List<string>();
        var titulo = pedido.Titulo?.Trim() ?? "";
        if (titulo == "") erros.Add("titulo é obrigatório");
        else if (titulo.Length > 80) erros.Add("titulo passa de 80 caracteres");
        if (!DataExiste(pedido.Data)) erros.Add("data precisa ser uma data real, no formato AAAA-MM-DD");
        var vagas = pedido.Vagas ?? 0;
        if (vagas < 1 || vagas > 100) erros.Add("vagas precisa ser um número inteiro de 1 a 100");
        return erros;
    }

    public static List<string> Inscricao(InscricaoPedido pedido)
    {
        var nome = pedido.Nome?.Trim() ?? "";
        if (nome == "") return new List<string> { "nome é obrigatório" };
        if (nome.Length > 60) return new List<string> { "nome passa de 60 caracteres" };
        return new List<string>();
    }
}
`;

const LOG = `namespace Clube;

// O log mora num arquivo, e não só no terminal: o terminal some quando o
// servidor para, e o arquivo continua lá para quem precisar consultar.
public static class Log
{
    public static void Registrar(string texto)
    {
        Directory.CreateDirectory("logs");
        File.AppendAllText("logs/api.log", $"{DateTime.Now:yyyy-MM-ddTHH:mm:ss} {texto}\\n");
    }
}
`;

const FERIADOS = `using System.Net.Http.Json;

namespace Clube;

// Consulta a BrasilAPI para saber se a data da saída cai num feriado
// nacional. Se o serviço falhar — fora do ar, ou sem internet —, a saída é
// criada assim mesmo, sem o feriado, e o log registra o que aconteceu.
public static class Feriados
{
    private static readonly HttpClient Http = new();

    public static async Task<string?> De(string data)
    {
        var ano = data.Substring(0, 4);
        try
        {
            var resposta = await Http.GetAsync($"https://brasilapi.com.br/api/feriados/v1/{ano}");
            resposta.EnsureSuccessStatusCode();
            var feriados = await resposta.Content.ReadFromJsonAsync<List<Feriado>>() ?? new List<Feriado>();
            return feriados.FirstOrDefault(f => f.Date == data)?.Name;
        }
        catch (HttpRequestException e)
        {
            Log.Registrar($"AVISO feriado de {data} não consultado: {e.Message}");
            return null;
        }
    }
}
`;

function programa(etapa: EtapaDoServico): string {
  const valida = ja(etapa, 'entrada');
  const noBanco = ja(etapa, 'banco');
  const chave = ja(etapa, 'acesso');
  const falha = ja(etapa, 'falha');
  const usings = ['using Clube;'];
  if (valida) usings.push('using System.Text.Json.Serialization;');
  if (chave) usings.push('using Microsoft.AspNetCore.Mvc;');
  if (noBanco) usings.push('using Microsoft.EntityFrameworkCore;');
  const p: string[] = [usings.sort().join('\n'), '', 'var builder = WebApplication.CreateBuilder(args);'];
  if (valida) {
    p.push(`// A web lê "10" como 10 se ninguém disser nada. Estrito, o número escrito
// entre aspas não vira número, e a validação recusa.
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);`);
  }
  if (noBanco) {
    p.push(`builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=saidas.db"));
builder.Services.AddScoped<IRepositorio, Banco>();`);
  } else p.push('builder.Services.AddSingleton<IRepositorio, Memoria>();');
  p.push('var app = builder.Build();');
  if (noBanco) {
    p.push(`
// O arquivo do banco é criado na primeira subida, e as saídas iniciais entram
// só quando a tabela está vazia: subir de novo não as duplica.
using (var escopo = app.Services.CreateScope())
{
    var db = escopo.ServiceProvider.GetRequiredService<ClubeDb>();
    db.Database.EnsureCreated();
    if (!db.Saidas.Any())
    {
        db.Saidas.AddRange(Dados.Saidas);
        db.SaveChanges();
    }
}`);
  }
  if (chave) {
    p.push(`
// Quem muda as saídas precisa da chave. Ela vem da variável de ambiente
// CHAVE_DA_API, que o IConfiguration lê sozinho: nada dela mora no código.
var chave = app.Configuration["CHAVE_DA_API"];
bool TemChave(string? autorizacao) => !string.IsNullOrEmpty(chave) && autorizacao == $"Bearer {chave}";`);
  }
  if (valida) {
    const log = falha ? '\n    Log.Registrar($"{contexto.Request.Method} {contexto.Request.Path} {contexto.Response.StatusCode}");' : '';
    p.push(`
// O corpo que não é JSON vira uma BadHttpRequestException antes de chegar à
// rota: é erro de quem pediu, e a resposta sai em JSON como as outras.${falha ? '\n// E cada pedido vira uma linha no log quando a resposta sai.' : ''}
app.Use(async (contexto, proximo) =>
{
    try
    {
        await proximo();
    }
    catch (BadHttpRequestException)
    {
        contexto.Response.StatusCode = 400;
        await contexto.Response.WriteAsJsonAsync(new { erro = "O corpo não é um JSON válido" });
    }${log}
});`);
  }
  const cab = chave ? ', [FromHeader(Name = "Authorization")] string? autorizacao' : '';
  const exige = chave ? '\n    if (!TemChave(autorizacao)) return Results.Unauthorized();' : '';
  const assincrona = falha ? 'async ' : '';
  const checar = valida ? '\n    var erros = Validar.Saida(pedido);\n    if (erros.Count > 0) return Results.BadRequest(new { erros });' : '';
  const feriado = falha ? ', Feriado = await Feriados.De(pedido.Data!)' : '';
  const titulo = valida ? 'pedido.Titulo!.Trim()' : 'pedido.Titulo ?? ""';
  const dados = `new Saida { Titulo = ${titulo}, Data = pedido.Data${valida ? '!' : ' ?? ""'}, Vagas = pedido.Vagas${valida ? '!.Value' : ' ?? 0'}${feriado} }`;
  const checarInscricao = valida ? '\n    var erros = Validar.Inscricao(pedido);\n    if (erros.Count > 0) return Results.BadRequest(new { erros });' : '';
  const nome = valida ? 'pedido.Nome!.Trim()' : 'pedido.Nome ?? ""';
  p.push(`
IResult NaoAchou() => Results.NotFound(new { erro = "Saída não encontrada" });

app.MapGet("/saidas", (IRepositorio repo) => repo.Listar());

app.MapGet("/saidas/{id:int}", (int id, IRepositorio repo) =>
    repo.Buscar(id) is Saida s ? Results.Ok(s) : NaoAchou());

app.MapPost("/saidas", ${assincrona}(SaidaPedido pedido, IRepositorio repo${cab}) =>
{${exige}${checar}
    var nova = repo.Criar(${dados});
    return Results.Created($"/saidas/{nova.Id}", nova);
});

app.MapPut("/saidas/{id:int}", ${assincrona}(int id, SaidaPedido pedido, IRepositorio repo${cab}) =>
{${exige}
    if (repo.Buscar(id) is null) return NaoAchou();${checar}
    return Results.Ok(repo.Atualizar(id, ${dados}));
});

app.MapDelete("/saidas/{id:int}", (int id, IRepositorio repo${cab}) =>
{${exige}
    return repo.Apagar(id) ? Results.NoContent() : NaoAchou();
});

app.MapGet("/saidas/{id:int}/inscricoes", (int id, IRepositorio repo) =>
    repo.Buscar(id) is null ? NaoAchou() : Results.Ok(repo.Inscritos(id)));

// Inscrever-se é de quem vai: não pede a chave. Saída cheia é 409, conflito
// com o estado dela, e não erro de quem pediu.
app.MapPost("/saidas/{id:int}/inscricoes", (int id, InscricaoPedido pedido, IRepositorio repo) =>
{
    var saida = repo.Buscar(id);
    if (saida is null) return NaoAchou();${checarInscricao}
    if (repo.Inscritos(id).Count >= saida.Vagas) return Results.Conflict(new { erro = "Saída lotada" });
    var nova = repo.Inscrever(id, ${nome});
    return Results.Created($"/saidas/{id}/inscricoes/{nova.Id}", nova);
});

app.Run("http://localhost:3000");
`);
  return p.join('\n');
}

/** A versão de partida: só a rota que lista, e a memória. */
const PROGRAMA_DO_COMECO = `using Clube;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IRepositorio, Memoria>();
var app = builder.Build();

app.MapGet("/saidas", (IRepositorio repo) => repo.Listar());

// Faltam as rotas de buscar uma saída, criar, atualizar, apagar e inscrever.

app.Run("http://localhost:3000");
`;

const TESTES = `using Clube;

namespace Clube.Testes;

public class ValidarTestes
{
    private static readonly SaidaPedido Valida = new("Acampamento de inverno", "2026-07-10", 30);

    [Fact]
    public void AceitaUmaSaidaCerta()
    {
        Assert.Empty(Validar.Saida(Valida));
    }

    [Fact]
    public void RecusaADataQueNaoExiste()
    {
        Assert.False(Validar.DataExiste("2026-02-30"));
        Assert.True(Validar.DataExiste("2028-02-29"));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(101)]
    public void RecusaVagasForaDoLimite(int vagas)
    {
        Assert.Equal(1, Validar.Saida(Valida with { Vagas = vagas }).Count);
    }

    [Fact]
    public void RecusaAInscricaoSemNome()
    {
        Assert.Equal(1, Validar.Inscricao(new InscricaoPedido("   ")).Count);
    }
}
`;

/** A pasta da solução numa etapa: a API em Clube/ e, a partir dos testes, o xUnit ao lado. */
export function projetoCsharpDaEtapa(etapa: EtapaDoServico, saidas: SaidaInicial[] = SAIDAS_DO_CLUBE): PastaCs {
  const c = (n: string) => `${PROJETO_CSHARP}/${n}`;
  const pasta: PastaCs = {
    '.gitignore': ja(etapa, 'banco') ? 'bin/\nobj/\nsaidas.db\nlogs/\n' : 'bin/\nobj/\n',
    [PROGRAMA_CSHARP]: etapa === 'comeco' ? PROGRAMA_DO_COMECO : programa(etapa),
    [c('Modelos.cs')]: modelos(etapa),
    [ARQUIVO_DOS_DADOS_CSHARP]: dadosEmCsharp(saidas),
    [c('Repositorio.cs')]: REPOSITORIO,
  };
  if (ja(etapa, 'banco')) pasta[c('Banco.cs')] = banco(etapa);
  else pasta[c('Memoria.cs')] = memoria(etapa);
  if (ja(etapa, 'entrada')) pasta[c('Validar.cs')] = VALIDAR;
  if (ja(etapa, 'falha')) { pasta[c('Log.cs')] = LOG; pasta[c('Feriados.cs')] = FERIADOS; }
  if (ja(etapa, 'testes')) Object.assign(pasta, USINGS_DO_MODELO_DE_TESTES, { [`${PROJETO_DE_TESTES_CSHARP}/ValidarTestes.cs`]: TESTES });
  return pasta;
}

export const varianteDosDadosCsharp = () => ({ [ARQUIVO_DOS_DADOS_CSHARP]: dadosEmCsharp(SAIDAS_DA_VARIANTE) });
