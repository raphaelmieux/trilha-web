import type { ResultadoDoAspNet } from './aspnetDeVerdade';

/**
 * Os servidores com que o simulador do ASP.NET Core é conferido, e o que o
 * ASP.NET Core 8 de verdade respondeu a cada pedido deles.
 *
 * As respostas foram tiradas do .NET de verdade, e não escritas de cabeça:
 * o `ci.yml` sobe cada programa nele de novo e confere que ainda respondem o
 * mesmo. O corpo e o terminal vêm normalizados por `aspnetDeVerdade.ts` — a
 * página de erro sem os cabeçalhos repetidos e sem os quadros de dentro do
 * ASP.NET, o terminal sem a pasta e sem a porta.
 *
 * Mora fora do teste porque é dado: o teste do simulador e o do .NET de
 * verdade leem a mesma lista.
 */

export interface CasoWeb {
  nome: string;
  arquivos: Record<string, string>;
  /** `MÉTODO /caminho corpo`, na ordem em que o cliente de testes os manda. */
  pedidos: string[];
  /** As variáveis de ambiente do processo, que o `IConfiguration` lê por cima do appsettings. */
  env?: Record<string, string>;
  esperado: Partial<ResultadoDoAspNet>;
}

export const CASOS_WEB: CasoWeb[] = [
  {
    nome: "olá",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá, clube!");
app.Run();
`,
    },
    pedidos: [
      "GET /",
      "GET /nada",
      "POST /",
      "GET /?x=1",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Olá, clube!"},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":405,"tipo":null,"location":null,"allow":"GET","corpo":""},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Olá, clube!"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "crud em memória",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var membros = new List<Membro> { new(1, "Ana", 12), new(2, "Beto", 13) };
app.MapGet("/membros", () => membros);
app.MapGet("/membros/{id:int}", (int id) =>
    membros.FirstOrDefault(m => m.Id == id) is Membro m ? Results.Ok(m) : Results.NotFound());
app.MapPost("/membros", (Membro novo) =>
{
    if (string.IsNullOrWhiteSpace(novo.Nome)) return Results.BadRequest(new { erro = "O nome é obrigatório." });
    var criado = novo with { Id = membros.Max(m => m.Id) + 1 };
    membros.Add(criado);
    return Results.Created($"/membros/{criado.Id}", criado);
});
app.MapPut("/membros/{id:int}", (int id, Membro dados) =>
{
    var i = membros.FindIndex(m => m.Id == id);
    if (i < 0) return Results.NotFound();
    membros[i] = dados with { Id = id };
    return Results.NoContent();
});
app.MapDelete("/membros/{id:int}", (int id) =>
    membros.RemoveAll(m => m.Id == id) > 0 ? Results.NoContent() : Results.NotFound());
app.Run();
record Membro(int Id, string Nome, int Idade);
`,
    },
    pedidos: [
      "GET /membros",
      "GET /membros/2",
      "GET /membros/9",
      "GET /membros/abc",
      "POST /membros {\"nome\":\"Caio\",\"idade\":11}",
      "POST /membros {\"nome\":\"\",\"idade\":11}",
      "PUT /membros/1 {\"nome\":\"Ana Clara\",\"idade\":13}",
      "PUT /membros/7 {\"nome\":\"X\",\"idade\":1}",
      "DELETE /membros/2",
      "DELETE /membros/2",
      "GET /membros",
      "PATCH /membros",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":1,\"nome\":\"Ana\",\"idade\":12},{\"id\":2,\"nome\":\"Beto\",\"idade\":13}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":2,\"nome\":\"Beto\",\"idade\":13}"},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/membros/3","allow":null,"corpo":"{\"id\":3,\"nome\":\"Caio\",\"idade\":11}"},
        {"status":400,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"erro\":\"O nome é obrigatório.\"}"},
        {"status":204,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":204,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":1,\"nome\":\"Ana Clara\",\"idade\":13},{\"id\":3,\"nome\":\"Caio\",\"idade\":11}]"},
        {"status":405,"tipo":null,"location":null,"allow":"GET, POST","corpo":""},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "busca",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/q", (int pagina) => pagina);
app.MapGet("/opcional", (string? nome, int pagina = 1) => $"{nome}|{pagina}");
app.MapGet("/lista", (int[] ids) => ids.Sum());
app.MapGet("/dobro/{n}", (double n) => n * 2);
app.MapGet("/ativo", (bool ativo) => ativo ? "sim" : "não");
app.Run();
`,
    },
    pedidos: [
      "GET /q",
      "GET /q?pagina=3",
      "GET /q?pagina=abc",
      "GET /q?Pagina=4",
      "GET /opcional",
      "GET /opcional?nome=Ana&pagina=2",
      "GET /lista?ids=1&ids=2&ids=5",
      "GET /lista",
      "GET /dobro/2.5",
      "GET /dobro/x",
      "GET /ativo?ativo=True",
      "GET /ativo?ativo=sim",
    ],
    esperado: {
      respostas: [
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Required parameter \"int pagina\" was not provided from query string."},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"3"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to bind parameter \"int pagina\" from \"abc\"."},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"4"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"|1"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Ana|2"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"8"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"0"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"5"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to bind parameter \"double n\" from \"x\"."},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"sim"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to bind parameter \"bool ativo\" from \"sim\"."},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Required parameter \"int pagina\" was not provided from query string.\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to bind parameter \"int pagina\" from \"abc\".\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to bind parameter \"double n\" from \"x\".\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to bind parameter \"bool ativo\" from \"sim\".\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "corpo com erro",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapPost("/m", (Membro m) => m);
app.MapPost("/c", (Cad c) => c);
app.MapPost("/l", (List<Cad> l) => l.Count);
app.Run();
record Membro(int Id, string Nome, int Idade);
class Cad { public int Id { get; set; } public string? Nome { get; set; } public List<string>? Tags { get; set; } public Unidade Un { get; set; } public DateTime Quando { get; set; } public decimal Preco { get; set; } }
enum Unidade { Aguia, Falcao }
`,
    },
    pedidos: [
      "POST /m {\"id\":2",
      "POST /m {\"id\":2,}",
      "POST /m {\"id\":x}",
      "POST /m {id:2}",
      "POST /m {\"id\":2}x",
      "POST /m [1]",
      "POST /m \"a\"",
      "POST /m {\"id\":\"3\",\"nome\":\"A\",\"idade\":1.5}",
      "POST /m {\"id\":\"3\",\"nome\":5}",
      "POST /m {\"Id\":3,\"NOME\":\"Bia\",\"extra\":true}",
      "POST /c {\"id\":\"3\",\"nome\":5}",
      "POST /c {\"id\":1.5}",
      "POST /c {\"id\":3,\"tags\":[\"a\",1]}",
      "POST /c {\"id\":3,\"un\":\"Falcao\"}",
      "POST /c {\"id\":3,\"un\":1,\"quando\":\"2026-12-08\",\"preco\":10.50}",
      "POST /c {\"nome\":null}",
      "POST /l [{\"id\":1},{\"id\":2}]",
      "POST /m",
      "POST /c {\"id\":true}",
      "POST /c {\"nome\":\"é\\u00e9\\n\"}",
    ],
    esperado: {
      respostas: [
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: '2' is an invalid end of a number. Expected a delimiter. Path: $.id | LineNumber: 0 | BytePositionInLine: 7.\n ---> System.Text.Json.JsonReaderException: '2' is an invalid end of a number. Expected a delimiter. LineNumber: 0 | BytePositionInLine: 7.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON object contains a trailing comma at the end which is not supported in this mode. Change the reader options. Path: $ | LineNumber: 0 | BytePositionInLine: 8.\n ---> System.Text.Json.JsonReaderException: The JSON object contains a trailing comma at the end which is not supported in this mode. Change the reader options. LineNumber: 0 | BytePositionInLine: 8.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: 'x' is an invalid start of a value. Path: $.id | LineNumber: 0 | BytePositionInLine: 6.\n ---> System.Text.Json.JsonReaderException: 'x' is an invalid start of a value. LineNumber: 0 | BytePositionInLine: 6.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: 'i' is an invalid start of a property name. Expected a '\"'. Path: $ | LineNumber: 0 | BytePositionInLine: 1.\n ---> System.Text.Json.JsonReaderException: 'i' is an invalid start of a property name. Expected a '\"'. LineNumber: 0 | BytePositionInLine: 1.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: 'x' is invalid after a single JSON value. Expected end of data. Path: $ | LineNumber: 0 | BytePositionInLine: 8.\n ---> System.Text.Json.JsonReaderException: 'x' is invalid after a single JSON value. Expected end of data. LineNumber: 0 | BytePositionInLine: 8.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $ | LineNumber: 0 | BytePositionInLine: 1.\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $ | LineNumber: 0 | BytePositionInLine: 3.\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $.idade | LineNumber: 0 | BytePositionInLine: 32.\n ---> System.FormatException: Either the JSON value is not in a supported format, or is out of bounds for an Int32.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $.nome | LineNumber: 0 | BytePositionInLine: 18.\n ---> System.InvalidOperationException: Cannot get the value of a token type 'Number' as a string.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":3,\"nome\":\"Bia\",\"idade\":0}"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to System.String. Path: $.nome | LineNumber: 0 | BytePositionInLine: 18.\n ---> System.InvalidOperationException: Cannot get the value of a token type 'Number' as a string.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to System.Int32. Path: $.id | LineNumber: 0 | BytePositionInLine: 9.\n ---> System.FormatException: Either the JSON value is not in a supported format, or is out of bounds for an Int32.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to System.String. Path: $.tags[1] | LineNumber: 0 | BytePositionInLine: 21.\n ---> System.InvalidOperationException: Cannot get the value of a token type 'Number' as a string.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to Unidade. Path: $.un | LineNumber: 0 | BytePositionInLine: 21.\n   --- End of inner exception stack trace ---"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":3,\"nome\":null,\"tags\":null,\"un\":1,\"quando\":\"2026-12-08T00:00:00\",\"preco\":10.50}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":0,\"nome\":null,\"tags\":null,\"un\":0,\"quando\":\"0001-01-01T00:00:00\",\"preco\":0}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"2"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Implicit body inferred for parameter \"m\" but no body was provided. Did you mean to use a Service instead?"},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n ---> System.Text.Json.JsonException: The JSON value could not be converted to System.Int32. Path: $.id | LineNumber: 0 | BytePositionInLine: 10.\n ---> System.InvalidOperationException: Cannot get the value of a token type 'True' as a number.\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":0,\"nome\":\"éé\\n\",\"tags\":null,\"un\":0,\"quando\":\"0001-01-01T00:00:00\",\"preco\":0}"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: '2' is an invalid end of a number. Expected a delimiter. Path: $.id | LineNumber: 0 | BytePositionInLine: 7.\n       ---> System.Text.Json.JsonReaderException: '2' is an invalid end of a number. Expected a delimiter. LineNumber: 0 | BytePositionInLine: 7.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON object contains a trailing comma at the end which is not supported in this mode. Change the reader options. Path: $ | LineNumber: 0 | BytePositionInLine: 8.\n       ---> System.Text.Json.JsonReaderException: The JSON object contains a trailing comma at the end which is not supported in this mode. Change the reader options. LineNumber: 0 | BytePositionInLine: 8.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: 'x' is an invalid start of a value. Path: $.id | LineNumber: 0 | BytePositionInLine: 6.\n       ---> System.Text.Json.JsonReaderException: 'x' is an invalid start of a value. LineNumber: 0 | BytePositionInLine: 6.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: 'i' is an invalid start of a property name. Expected a '\"'. Path: $ | LineNumber: 0 | BytePositionInLine: 1.\n       ---> System.Text.Json.JsonReaderException: 'i' is an invalid start of a property name. Expected a '\"'. LineNumber: 0 | BytePositionInLine: 1.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: 'x' is invalid after a single JSON value. Expected end of data. Path: $ | LineNumber: 0 | BytePositionInLine: 8.\n       ---> System.Text.Json.JsonReaderException: 'x' is invalid after a single JSON value. Expected end of data. LineNumber: 0 | BytePositionInLine: 8.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $ | LineNumber: 0 | BytePositionInLine: 1.\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $ | LineNumber: 0 | BytePositionInLine: 3.\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $.idade | LineNumber: 0 | BytePositionInLine: 32.\n       ---> System.FormatException: Either the JSON value is not in a supported format, or is out of bounds for an Int32.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Membro m\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to Membro. Path: $.nome | LineNumber: 0 | BytePositionInLine: 18.\n       ---> System.InvalidOperationException: Cannot get the value of a token type 'Number' as a string.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to System.String. Path: $.nome | LineNumber: 0 | BytePositionInLine: 18.\n       ---> System.InvalidOperationException: Cannot get the value of a token type 'Number' as a string.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to System.Int32. Path: $.id | LineNumber: 0 | BytePositionInLine: 9.\n       ---> System.FormatException: Either the JSON value is not in a supported format, or is out of bounds for an Int32.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to System.String. Path: $.tags[1] | LineNumber: 0 | BytePositionInLine: 21.\n       ---> System.InvalidOperationException: Cannot get the value of a token type 'Number' as a string.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to Unidade. Path: $.un | LineNumber: 0 | BytePositionInLine: 21.\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Implicit body inferred for parameter \"m\" but no body was provided. Did you mean to use a Service instead?\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter \"Cad c\" from the request body as JSON.\n       ---> System.Text.Json.JsonException: The JSON value could not be converted to System.Int32. Path: $.id | LineNumber: 0 | BytePositionInLine: 10.\n       ---> System.InvalidOperationException: Cannot get the value of a token type 'True' as a number.\n         --- End of inner exception stack trace ---\n         --- End of inner exception stack trace ---\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "resultados",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/int", () => 42);
app.MapGet("/nulo", () => (Membro?)null);
app.MapGet("/vazio", () => { });
app.MapGet("/okstr", () => Results.Ok("texto"));
app.MapGet("/oknull", () => Results.Ok());
app.MapGet("/nf", () => Results.NotFound(new { erro = "não achei" }));
app.MapGet("/bad", () => Results.BadRequest());
app.MapGet("/text", () => Results.Text("olá", "text/html"));
app.MapGet("/text2", () => Results.Text("olá"));
app.MapGet("/problem", () => Results.Problem("deu ruim"));
app.MapGet("/problem404", () => Results.Problem("sumiu", statusCode: 404));
app.MapGet("/status", () => Results.StatusCode(418));
app.MapGet("/conflito", () => Results.Conflict(new { erro = "já existe" }));
app.MapGet("/json", () => Results.Json(new { a = 1 }));
app.MapGet("/redir", () => Results.Redirect("/novo"));
app.MapGet("/async", async () => { await Task.Delay(1); return new Membro(1, "Ana", 12); });
app.MapGet("/asyncres", async () => { await Task.Delay(1); return Results.NoContent(); });
app.Run();
record Membro(int Id, string Nome, int Idade);
`,
    },
    pedidos: [
      "GET /int",
      "GET /nulo",
      "GET /vazio",
      "GET /okstr",
      "GET /oknull",
      "GET /nf",
      "GET /bad",
      "GET /text",
      "GET /text2",
      "GET /problem",
      "GET /problem404",
      "GET /status",
      "GET /conflito",
      "GET /json",
      "GET /redir",
      "GET /async",
      "GET /asyncres",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"42"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"null"},
        {"status":200,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"\"texto\""},
        {"status":200,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":404,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"erro\":\"não achei\"}"},
        {"status":400,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"text/html","location":null,"allow":null,"corpo":"olá"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"olá"},
        {"status":500,"tipo":"application/problem+json","location":null,"allow":null,"corpo":"{\"type\":\"https://tools.ietf.org/html/rfc9110#section-15.6.1\",\"title\":\"An error occurred while processing your request.\",\"status\":500,\"detail\":\"deu ruim\"}"},
        {"status":404,"tipo":"application/problem+json","location":null,"allow":null,"corpo":"{\"type\":\"https://tools.ietf.org/html/rfc9110#section-15.5.5\",\"title\":\"Not Found\",\"status\":404,\"detail\":\"sumiu\"}"},
        {"status":418,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":409,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"erro\":\"já existe\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"a\":1}"},
        {"status":302,"tipo":null,"location":"/novo","allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":1,\"nome\":\"Ana\",\"idade\":12}"},
        {"status":204,"tipo":null,"location":null,"allow":null,"corpo":""},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "json",
    arquivos: {
      "Program.cs": "var builder = WebApplication.CreateBuilder(args);\nvar app = builder.Build();\napp.MapGet(\"/dec\", () => new { a = 10.50m, b = 3.0, c = 0.1 + 0.2, d = 1e20, e = (float)1.1, f = -0.5m, g = 1e-7 });\napp.MapGet(\"/esc\", () => new { s = \"<a href='x'>&\\\"\\\\\\n\\t ção ✓\" });\napp.MapGet(\"/data\", () => new { d = new DateTime(2026, 12, 8, 9, 3, 5), d2 = new DateTime(2026, 12, 8, 9, 3, 5, 120) });\napp.MapGet(\"/dict\", () => new Dictionary<string, int> { [\"Ana\"] = 1, [\"BetoX\"] = 2 });\napp.MapGet(\"/enum\", () => new { u = Unidade.Falcao, ID = 1, URLBase = \"x\", nomeCompleto = \"y\", IOStream = 2 });\napp.MapGet(\"/tupla\", () => (1, \"a\"));\napp.MapGet(\"/heranca\", () => new Diretor { Nome = \"Rute\", Cargo = \"Diretora\" });\napp.MapGet(\"/declarado\", () => (Pessoa)new Diretor { Nome = \"Rute\", Cargo = \"Diretora\" });\napp.MapGet(\"/objeto\", () => (object)new Diretor { Nome = \"Rute\", Cargo = \"Diretora\" });\napp.MapGet(\"/calc\", () => new Conta());\napp.MapGet(\"/aninhado\", () => new { unidade = \"Águia\", membros = new List<Pessoa> { new() { Nome = \"Ana\" } }, vazio = new int[0], letra = 'x', nada = (string?)null });\napp.Run();\nenum Unidade { Aguia, Falcao }\nclass Pessoa { public string Nome { get; set; } = \"\"; }\nclass Diretor : Pessoa { public string Cargo { get; set; } = \"\"; }\nclass Conta { public decimal Total => 10m; public int campo = 3; private int Segredo { get; set; } = 1; public static int Estatico { get; set; } }\n",
    },
    pedidos: [
      "GET /dec",
      "GET /esc",
      "GET /data",
      "GET /dict",
      "GET /enum",
      "GET /tupla",
      "GET /heranca",
      "GET /declarado",
      "GET /objeto",
      "GET /calc",
      "GET /aninhado",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"a\":10.50,\"b\":3,\"c\":0.30000000000000004,\"d\":1E+20,\"e\":1.1,\"f\":-0.5,\"g\":1E-07}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"s\":\"<a href='x'>&\\\"\\\\\\n\\t ção ✓\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"d\":\"2026-12-08T09:03:05\",\"d2\":\"2026-12-08T09:03:05.12\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"Ana\":1,\"BetoX\":2}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"u\":1,\"id\":1,\"urlBase\":\"x\",\"nomeCompleto\":\"y\",\"ioStream\":2}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"cargo\":\"Diretora\",\"nome\":\"Rute\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"cargo\":\"Diretora\",\"nome\":\"Rute\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"cargo\":\"Diretora\",\"nome\":\"Rute\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"total\":10}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"unidade\":\"Águia\",\"membros\":[{\"nome\":\"Ana\"}],\"vazio\":[],\"letra\":\"x\",\"nada\":null}"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "exceção na rota",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var caixa = new Caixa();
app.MapGet("/sacar/{valor:int}", (int valor) => caixa.Sacar(valor));
app.MapGet("/zero", () => 10 / int.Parse("0"));
app.MapGet("/ok", () => "ok");
app.Run();
class Caixa
{
    int saldo = 50;
    public int Sacar(int valor)
    {
        if (valor > saldo)
            throw new InvalidOperationException($"Saldo insuficiente: {saldo}");
        saldo -= valor;
        return saldo;
    }
}
`,
    },
    pedidos: [
      "GET /sacar/20",
      "GET /sacar/40",
      "GET /zero",
      "GET /ok",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"30"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.InvalidOperationException: Saldo insuficiente: 30\n   at Program.cs:line 14\n   at Program.cs:line 4"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.DivideByZeroException: Attempted to divide by zero.\n   at Program.cs:line 5"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"ok"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: Saldo insuficiente: 30\n         at Program.cs:line 14\n         at Program.cs:line 4\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.DivideByZeroException: Attempted to divide by zero.\n         at Program.cs:line 5\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "tempos de vida",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<Sing>();
builder.Services.AddScoped<Esc>();
builder.Services.AddTransient<Tra>();
var app = builder.Build();
app.MapGet("/s", (Sing a, Sing b) => $"{++a.N} {++b.N}");
app.MapGet("/e", (Esc a, Esc b) => $"{++a.N} {++b.N}");
app.MapGet("/t", (Tra a, Tra b) => $"{++a.N} {++b.N}");
app.Run();
class Sing { public int N; }
class Esc { public int N; }
class Tra { public int N; }
`,
    },
    pedidos: [
      "GET /s",
      "GET /s",
      "GET /e",
      "GET /e",
      "GET /t",
      "GET /t",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"1 2"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"3 4"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"1 2"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"1 2"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"1 1"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"1 1"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "interface no contêiner",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<IRepositorio, RepositorioEmMemoria>();
builder.Services.AddScoped<Cadastro>();
var app = builder.Build();
app.MapGet("/membros", (IRepositorio repo) => repo.Todos());
app.MapPost("/membros/{nome}", (string nome, Cadastro c) => c.Cadastrar(nome));
app.Run();
interface IRepositorio { List<string> Todos(); void Adicionar(string nome); }
class RepositorioEmMemoria : IRepositorio
{
    private readonly List<string> nomes = new() { "Ana" };
    public List<string> Todos() => nomes;
    public void Adicionar(string nome) => nomes.Add(nome);
}
class Cadastro
{
    private readonly IRepositorio repo;
    public Cadastro(IRepositorio repo) { this.repo = repo; }
    public IResult Cadastrar(string nome)
    {
        repo.Adicionar(nome);
        return Results.Created($"/membros/{nome}", nome);
    }
}
`,
    },
    pedidos: [
      "GET /membros",
      "POST /membros/Beto",
      "GET /membros",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[\"Ana\"]"},
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/membros/Beto","allow":null,"corpo":"\"Beto\""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[\"Ana\",\"Beto\"]"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "serviço sem registro",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/m", (IRepo r) => r.Nome());
app.MapGet("/ok", () => "ok");
app.Run();
interface IRepo { string Nome(); }
class Repo : IRepo { public string Nome() => "x"; }
`,
    },
    pedidos: [
      "GET /ok",
      "GET /m",
      "GET /ok",
    ],
    esperado: {
      respostas: [
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\nBelow is the list of parameters that we found: \n\nParameter           | Source                        \n---------------------------------------------------------------------------------\nr                   | Body (Inferred)\n\n\nDid you mean to register the \"Body (Inferred)\" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n\n"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\nBelow is the list of parameters that we found: \n\nParameter           | Source                        \n---------------------------------------------------------------------------------\nr                   | Body (Inferred)\n\n\nDid you mean to register the \"Body (Inferred)\" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n\n"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\nBelow is the list of parameters that we found: \n\nParameter           | Source                        \n---------------------------------------------------------------------------------\nr                   | Body (Inferred)\n\n\nDid you mean to register the \"Body (Inferred)\" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n\n"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\n      Below is the list of parameters that we found: \n      \n      Parameter           | Source                        \n      ---------------------------------------------------------------------------------\n      r                   | Body (Inferred)\n      \n      \n      Did you mean to register the \"Body (Inferred)\" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n      \n      \nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\n      Below is the list of parameters that we found: \n      \n      Parameter           | Source                        \n      ---------------------------------------------------------------------------------\n      r                   | Body (Inferred)\n      \n      \n      Did you mean to register the \"Body (Inferred)\" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n      \n      \nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\n      Below is the list of parameters that we found: \n      \n      Parameter           | Source                        \n      ---------------------------------------------------------------------------------\n      r                   | Body (Inferred)\n      \n      \n      Did you mean to register the \"Body (Inferred)\" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n      \n      \ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "singleton com scoped",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<Contador>();
builder.Services.AddSingleton<IRepo, Repo>();
var app = builder.Build();
app.MapGet("/m", (IRepo r) => r.Nome());
app.Run();
interface IRepo { string Nome(); }
class Contador { public int N { get; set; } }
class Repo : IRepo { Contador c; public Repo(Contador c) { this.c = c; } public string Nome() => $"{++c.N}"; }
`,
    },
    pedidos: [
      "GET /m",
    ],
    esperado: {
      queda: "Unhandled exception. System.AggregateException: Some services are not able to be constructed (Error while validating the service descriptor 'ServiceType: IRepo Lifetime: Singleton ImplementationType: Repo': Cannot consume scoped service 'Contador' from singleton 'IRepo'.) @ Program.cs:line 4",
    },
  },
  {
    nome: "dependência sem registro",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<IRepo, Repo>();
var app = builder.Build();
app.MapGet("/m", (IRepo r) => r.Nome());
app.Run();
interface IRepo { string Nome(); }
class Contador { public int N { get; set; } }
class Repo : IRepo { Contador c; public Repo(Contador c) { this.c = c; } public string Nome() => "x"; }
`,
    },
    pedidos: [
      "GET /m",
    ],
    esperado: {
      queda: "Unhandled exception. System.AggregateException: Some services are not able to be constructed (Error while validating the service descriptor 'ServiceType: IRepo Lifetime: Scoped ImplementationType: Repo': Unable to resolve service for type 'Contador' while attempting to activate 'Repo'.) @ Program.cs:line 3",
    },
  },
  {
    nome: "scoped pela raiz",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<Contador>();
var app = builder.Build();
using (var escopo = app.Services.CreateScope())
{
    var c = escopo.ServiceProvider.GetRequiredService<Contador>();
    Console.WriteLine($"No escopo: {++c.N}");
}
var raiz = app.Services.GetRequiredService<Contador>();
app.Run();
class Contador { public int N { get; set; } }
`,
    },
    pedidos: [

    ],
    esperado: {
      queda: "Unhandled exception. System.InvalidOperationException: Cannot resolve scoped service 'Contador' from root provider. @ Program.cs:line 9",
      terminal: "No escopo: 1\n",
    },
  },
  {
    nome: "log e configuração",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var clube = app.Configuration["Clube:Nome"];
var conexao = app.Configuration.GetConnectionString("Banco");
app.Logger.LogInformation("Clube {Nome}, banco {Banco}", clube, conexao);
app.MapGet("/", () => $"{clube} em {app.Environment.EnvironmentName} ({app.Environment.IsDevelopment()})");
app.MapGet("/aviso", () => { app.Logger.LogWarning("Cuidado com {N} pedidos", 3); return "ok"; });
app.Run();
`,
      "appsettings.json": `{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*",
  "Clube": { "Nome": "Pioneiros" },
  "ConnectionStrings": { "Banco": "Data Source=clube.db" }
}
`,
    },
    pedidos: [
      "GET /",
      "GET /aviso",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Pioneiros em Development (True)"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"ok"},
      ],
      terminal: "info: Clube[0]\n      Clube Pioneiros, banco Data Source=clube.db\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nwarn: Clube[0]\n      Cuidado com 3 pedidos\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "grupo e especificidade",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var membros = app.MapGroup("/membros");
membros.MapGet("/{id}", (string id) => $"id {id}");
membros.MapGet("/ativos", () => "ativos");
membros.MapGet("/{id:int}", (int id) => $"número {id}");
membros.MapGet("/", () => "todos");
app.MapGet("/a/{x}", (string x) => "um");
app.MapGet("/a/{y}", (string y) => "dois");
app.Run();
`,
    },
    pedidos: [
      "GET /membros/ativos",
      "GET /membros/7",
      "GET /membros/ana",
      "GET /membros",
      "GET /membros/",
      "GET /MEMBROS/ATIVOS",
      "GET /a/z",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"ativos"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"número 7"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"id ana"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"todos"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"todos"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"ativos"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Routing.Matching.AmbiguousMatchException: The request matched multiple endpoints. Matches: \n\nHTTP: GET /a/{x}\nHTTP: GET /a/{y}"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Routing.Matching.AmbiguousMatchException: The request matched multiple endpoints. Matches: \n      \n      HTTP: GET /a/{x}\n      HTTP: GET /a/{y}\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "queda na subida",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var limite = int.Parse("dez");
app.MapGet("/", () => limite);
app.Run();
`,
    },
    pedidos: [
      "GET /",
    ],
    esperado: {
      queda: "Unhandled exception. System.FormatException: The input string 'dez' was not in a correct format. @ Program.cs:line 3",
    },
  },
  {
    nome: "lambda sem tipo",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/a/{id}", id => id);
app.Run();
`,
    },
    pedidos: [

    ],
    esperado: {
      erros: ["Program.cs(3,29): error CS0029: Não é possível converter implicitamente tipo \"Microsoft.AspNetCore.Http.HttpContext\" em \"System.Threading.Tasks.Task\"","Program.cs(3,29): error CS1662: Não é possível converter expressão lambda para o tipo delegate pretendido porque alguns dos tipos de retorno no bloco não são implicitamente conversíveis para o tipo de retorno delegate"],
    },
  },
  {
    nome: "implementação que não implementa",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
builder.Services.AddScoped<IRepo, Repo>();
var app = builder.Build();
app.Run();
interface IRepo { string Nome(); }
class Repo { public string Nome() => "x"; }
`,
    },
    pedidos: [

    ],
    esperado: {
      erros: ["Program.cs(2,18): error CS0311: O tipo \"Repo\" não pode ser usado como parâmetro de tipo \"TImplementation\" no tipo ou método genérico \"ServiceCollectionServiceExtensions.AddScoped<TService, TImplementation>(IServiceCollection)\". Não há conversão de referência implícita de \"Repo\" em \"IRepo\"."],
    },
  },
  {
    nome: "console no meio",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
Console.WriteLine("Subindo o servidor do clube...");
var contador = 0;
app.MapPost("/visita", () => { contador++; return contador; });
app.MapGet("/visitas", () => new { total = contador });
app.Run();
`,
    },
    pedidos: [
      "POST /visita",
      "POST /visita",
      "GET /visitas",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"1"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"2"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"total\":2}"},
      ],
      terminal: "Subindo o servidor do clube...\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "ef: crud com banco",
    arquivos: {
      "Program.cs": `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));
var app = builder.Build();

using (var escopo = app.Services.CreateScope())
{
    var db = escopo.ServiceProvider.GetRequiredService<ClubeDb>();
    db.Database.EnsureCreated();
}

app.MapGet("/membros", async (ClubeDb db) => await db.Membros.OrderBy(m => m.Nome).ToListAsync());

app.MapGet("/membros/{id:int}", async (int id, ClubeDb db) =>
    await db.Membros.FindAsync(id) is Membro m ? Results.Ok(m) : Results.NotFound());

app.MapPost("/membros", async (Membro novo, ClubeDb db) =>
{
    db.Membros.Add(novo);
    await db.SaveChangesAsync();
    return Results.Created($"/membros/{novo.Id}", novo);
});

app.MapPut("/membros/{id:int}", async (int id, Membro dados, ClubeDb db) =>
{
    var m = await db.Membros.FindAsync(id);
    if (m is null) return Results.NotFound();
    m.Nome = dados.Nome;
    m.Idade = dados.Idade;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.MapDelete("/membros/{id:int}", async (int id, ClubeDb db) =>
{
    var m = await db.Membros.FindAsync(id);
    if (m is null) return Results.NotFound();
    db.Membros.Remove(m);
    await db.SaveChangesAsync();
    return Results.NoContent();
});

app.Run();

class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> options) : base(options) { }
    public DbSet<Membro> Membros => Set<Membro>();
}

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
    public int Idade { get; set; }
}
`,
    },
    pedidos: [
      "POST /membros {\"nome\":\"Ana\",\"idade\":12}",
      "POST /membros {\"nome\":\"Beto\",\"idade\":13}",
      "GET /membros",
      "PUT /membros/1 {\"nome\":\"Ana Clara\",\"idade\":12}",
      "GET /membros/1",
      "DELETE /membros/2",
      "DELETE /membros/2",
      "GET /membros",
      "REINICIAR",
      "GET /membros",
      "POST /membros {\"nome\":\"Caio\",\"idade\":11}",
      "GET /membros/3",
    ],
    esperado: {
      respostas: [
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/membros/1","allow":null,"corpo":"{\"id\":1,\"nome\":\"Ana\",\"idade\":12}"},
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/membros/2","allow":null,"corpo":"{\"id\":2,\"nome\":\"Beto\",\"idade\":13}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":1,\"nome\":\"Ana\",\"idade\":12},{\"id\":2,\"nome\":\"Beto\",\"idade\":13}]"},
        {"status":204,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":1,\"nome\":\"Ana Clara\",\"idade\":12}"},
        {"status":204,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":1,\"nome\":\"Ana Clara\",\"idade\":12}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":1,\"nome\":\"Ana Clara\",\"idade\":12}]"},
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/membros/3","allow":null,"corpo":"{\"id\":3,\"nome\":\"Caio\",\"idade\":11}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":3,\"nome\":\"Caio\",\"idade\":11}"},
      ],
      terminal: "info: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      PRAGMA journal_mode = 'wal';\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      CREATE TABLE \"Membros\" (\n          \"Id\" INTEGER NOT NULL CONSTRAINT \"PK_Membros\" PRIMARY KEY AUTOINCREMENT,\n          \"Nome\" TEXT NOT NULL,\n          \"Idade\" INTEGER NOT NULL\n      );\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Int32), @p1='?' (Size = 3)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Membros\" (\"Idade\", \"Nome\")\n      VALUES (@p0, @p1)\n      RETURNING \"Id\";\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Int32), @p1='?' (Size = 4)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Membros\" (\"Idade\", \"Nome\")\n      VALUES (@p0, @p1)\n      RETURNING \"Id\";\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      ORDER BY \"m\".\"Nome\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p1='?' (DbType = Int32), @p0='?' (Size = 9)], CommandType='Text', CommandTimeout='30']\n      UPDATE \"Membros\" SET \"Nome\" = @p0\n      WHERE \"Id\" = @p1\n      RETURNING 1;\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      DELETE FROM \"Membros\"\n      WHERE \"Id\" = @p0\n      RETURNING 1;\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      ORDER BY \"m\".\"Nome\"\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT COUNT(*) FROM \"sqlite_master\" WHERE \"type\" = 'table' AND \"rootpage\" IS NOT NULL;\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      ORDER BY \"m\".\"Nome\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Int32), @p1='?' (Size = 4)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Membros\" (\"Idade\", \"Nome\")\n      VALUES (@p0, @p1)\n      RETURNING \"Id\";\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Idade\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "ef: consultas traduzidas",
    arquivos: {
      "Program.cs": `using Microsoft.EntityFrameworkCore;
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));
var app = builder.Build();
using (var e = app.Services.CreateScope()) {
  var db = e.ServiceProvider.GetRequiredService<ClubeDb>();
  db.Database.EnsureCreated();
  db.Membros.AddRange(new Membro { Nome = "ana", Idade = 12, Unidade = "Águia" }, new Membro { Nome = "Beto", Idade = 13, Unidade = "Falcão", Ativo = true }, new Membro { Nome = "Ávila", Idade = 11, Unidade = "Águia", Apelido = "Avi" });
  db.SaveChanges();
}
string termo = "e";
int minimo = 12;
app.MapGet("/1", (ClubeDb db) => db.Membros.Where(m => m.Idade >= minimo && m.Nome != "x").OrderBy(m => m.Nome).ToList());
app.MapGet("/2", (ClubeDb db) => db.Membros.Where(m => m.Nome.Contains(termo) || m.Nome.StartsWith("A")).OrderByDescending(m => m.Idade).ThenBy(m => m.Id).ToList());
app.MapGet("/3", (ClubeDb db) => db.Membros.Count(m => m.Ativo));
app.MapGet("/4", (ClubeDb db) => db.Membros.Any(m => m.Apelido == null));
app.MapGet("/5", (ClubeDb db) => db.Membros.FirstOrDefault(m => m.Unidade == "Águia"));
app.MapGet("/6", (ClubeDb db, int pagina) => db.Membros.OrderBy(m => m.Id).Skip((pagina - 1) * 2).Take(2).ToList());
app.MapGet("/7", (ClubeDb db) => db.Membros.Select(m => m.Nome).ToList());
app.MapGet("/8", (ClubeDb db) => db.Membros.Where(m => !m.Ativo && m.Idade < 13).Select(m => new { m.Nome, m.Idade }).ToList());
app.MapGet("/9", (ClubeDb db) => db.Membros.Sum(m => m.Idade));
app.MapGet("/10", (ClubeDb db) => db.Membros.Max(m => m.Idade));
app.MapGet("/11", (ClubeDb db) => db.Membros.Where(m => m.Nome.ToLower() == "ana").Single());
app.MapGet("/12", (ClubeDb db) => db.Membros.Count());
app.MapGet("/13", (ClubeDb db) => db.Membros.Where(m => m.Nome.EndsWith("o")).ToList());
app.MapGet("/14", (ClubeDb db) => db.Membros.OrderBy(m => m.Unidade).ThenByDescending(m => m.Nome).Select(m => m.Unidade + ":" + m.Nome).ToList());
app.MapGet("/15", (ClubeDb db) => db.Membros.Average(m => m.Idade));
app.MapGet("/16", (ClubeDb db) => db.Membros.Where(m => m.Apelido != null).ToList());
app.MapGet("/17", (ClubeDb db) => db.Membros.Where(m => Util.Dobro(m.Idade) > 20).ToList());
app.MapGet("/18", (ClubeDb db, string unidade) => db.Membros.Where(m => m.Unidade == unidade).Select(m => m.Id).ToList());
app.MapGet("/19", (ClubeDb db) => db.Membros.Where(m => m.Idade == 12 || m.Idade == 13 && m.Ativo).ToList());
app.MapGet("/20", (ClubeDb db) => { var m = db.Membros.Find(2)!; m.Idade++; m.Apelido = "B"; db.SaveChanges(); var n = db.Membros.Find(3)!; db.Membros.Remove(n); return db.SaveChanges(); });
app.Run();
static class Util { public static int Dobro(int x) => x * 2; }
class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> options) : base(options) { }
    public DbSet<Membro> Membros => Set<Membro>();
}
class Membro { public int Id { get; set; } public string Nome { get; set; } = ""; public int Idade { get; set; } public string Unidade { get; set; } = ""; public string? Apelido { get; set; } public bool Ativo { get; set; } public double Altura { get; set; } public DateTime Entrada { get; set; } }
`,
    },
    pedidos: [
      "GET /1",
      "GET /2",
      "GET /3",
      "GET /4",
      "GET /5",
      "GET /6?pagina=2",
      "GET /7",
      "GET /8",
      "GET /9",
      "GET /10",
      "GET /11",
      "GET /12",
      "GET /13",
      "GET /14",
      "GET /15",
      "GET /16",
      "GET /17",
      "GET /18?unidade=%C3%81guia",
      "GET /19",
      "GET /20",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":2,\"nome\":\"Beto\",\"idade\":13,\"unidade\":\"Falcão\",\"apelido\":null,\"ativo\":true,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"},{\"id\":1,\"nome\":\"ana\",\"idade\":12,\"unidade\":\"Águia\",\"apelido\":null,\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":2,\"nome\":\"Beto\",\"idade\":13,\"unidade\":\"Falcão\",\"apelido\":null,\"ativo\":true,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"},{\"id\":1,\"nome\":\"ana\",\"idade\":12,\"unidade\":\"Águia\",\"apelido\":null,\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"1"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"true"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":1,\"nome\":\"ana\",\"idade\":12,\"unidade\":\"Águia\",\"apelido\":null,\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":3,\"nome\":\"Ávila\",\"idade\":11,\"unidade\":\"Águia\",\"apelido\":\"Avi\",\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[\"ana\",\"Beto\",\"Ávila\"]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"nome\":\"ana\",\"idade\":12},{\"nome\":\"Ávila\",\"idade\":11}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"36"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"13"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":1,\"nome\":\"ana\",\"idade\":12,\"unidade\":\"Águia\",\"apelido\":null,\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"3"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":2,\"nome\":\"Beto\",\"idade\":13,\"unidade\":\"Falcão\",\"apelido\":null,\"ativo\":true,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[\"Falcão:Beto\",\"Águia:Ávila\",\"Águia:ana\"]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"12"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":3,\"nome\":\"Ávila\",\"idade\":11,\"unidade\":\"Águia\",\"apelido\":\"Avi\",\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}]"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.InvalidOperationException: The LINQ expression 'DbSet<Membro>()\n    .Where(m => Util.Dobro(m.Idade) > 20)' could not be translated. Additional information: Translation of method 'Util.Dobro' failed. If this method can be mapped to your custom function, see https://go.microsoft.com/fwlink/?linkid=2132413 for more information. Either rewrite the query in a form that can be translated, or switch to client evaluation explicitly by inserting a call to 'AsEnumerable', 'AsAsyncEnumerable', 'ToList', or 'ToListAsync'. See https://go.microsoft.com/fwlink/?linkid=2101038 for more information.\n   at Program.cs:line 29"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[1,3]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"id\":1,\"nome\":\"ana\",\"idade\":12,\"unidade\":\"Águia\",\"apelido\":null,\"ativo\":false,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"},{\"id\":2,\"nome\":\"Beto\",\"idade\":13,\"unidade\":\"Falcão\",\"apelido\":null,\"ativo\":true,\"altura\":0,\"entrada\":\"0001-01-01T00:00:00\"}]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"1"},
      ],
      terminal: "info: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      PRAGMA journal_mode = 'wal';\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      CREATE TABLE \"Membros\" (\n          \"Id\" INTEGER NOT NULL CONSTRAINT \"PK_Membros\" PRIMARY KEY AUTOINCREMENT,\n          \"Nome\" TEXT NOT NULL,\n          \"Idade\" INTEGER NOT NULL,\n          \"Unidade\" TEXT NOT NULL,\n          \"Apelido\" TEXT NULL,\n          \"Ativo\" INTEGER NOT NULL,\n          \"Altura\" REAL NOT NULL,\n          \"Entrada\" TEXT NOT NULL\n      );\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Double), @p1='?', @p2='?' (DbType = Boolean), @p3='?' (DbType = DateTime), @p4='?' (DbType = Int32), @p5='?' (Size = 3), @p6='?' (Size = 5)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Membros\" (\"Altura\", \"Apelido\", \"Ativo\", \"Entrada\", \"Idade\", \"Nome\", \"Unidade\")\n      VALUES (@p0, @p1, @p2, @p3, @p4, @p5, @p6)\n      RETURNING \"Id\";\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Double), @p1='?', @p2='?' (DbType = Boolean), @p3='?' (DbType = DateTime), @p4='?' (DbType = Int32), @p5='?' (Size = 4), @p6='?' (Size = 6)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Membros\" (\"Altura\", \"Apelido\", \"Ativo\", \"Entrada\", \"Idade\", \"Nome\", \"Unidade\")\n      VALUES (@p0, @p1, @p2, @p3, @p4, @p5, @p6)\n      RETURNING \"Id\";\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Double), @p1='?' (Size = 3), @p2='?' (DbType = Boolean), @p3='?' (DbType = DateTime), @p4='?' (DbType = Int32), @p5='?' (Size = 5), @p6='?' (Size = 5)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Membros\" (\"Altura\", \"Apelido\", \"Ativo\", \"Entrada\", \"Idade\", \"Nome\", \"Unidade\")\n      VALUES (@p0, @p1, @p2, @p3, @p4, @p5, @p6)\n      RETURNING \"Id\";\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__minimo_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Idade\" >= @__minimo_0 AND \"m\".\"Nome\" <> 'x'\n      ORDER BY \"m\".\"Nome\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__termo_0='?' (Size = 1)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE instr(\"m\".\"Nome\", @__termo_0) > 0 OR \"m\".\"Nome\" LIKE 'A%'\n      ORDER BY \"m\".\"Idade\" DESC, \"m\".\"Id\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT COUNT(*)\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Ativo\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT EXISTS (\n          SELECT 1\n          FROM \"Membros\" AS \"m\"\n          WHERE \"m\".\"Apelido\" IS NULL)\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Unidade\" = 'Águia'\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      ORDER BY \"m\".\"Id\"\n      LIMIT @__p_0 OFFSET @__p_0\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Nome\", \"m\".\"Idade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE NOT (\"m\".\"Ativo\") AND \"m\".\"Idade\" < 13\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT COALESCE(SUM(\"m\".\"Idade\"), 0)\n      FROM \"Membros\" AS \"m\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT MAX(\"m\".\"Idade\")\n      FROM \"Membros\" AS \"m\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE lower(\"m\".\"Nome\") = 'ana'\n      LIMIT 2\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT COUNT(*)\n      FROM \"Membros\" AS \"m\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Nome\" LIKE '%o'\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Unidade\" || ':' || \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\n      ORDER BY \"m\".\"Unidade\", \"m\".\"Nome\" DESC\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT AVG(CAST(\"m\".\"Idade\" AS REAL))\n      FROM \"Membros\" AS \"m\"\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Apelido\" IS NOT NULL\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: The LINQ expression 'DbSet<Membro>()\n          .Where(m => Util.Dobro(m.Idade) > 20)' could not be translated. Additional information: Translation of method 'Util.Dobro' failed. If this method can be mapped to your custom function, see https://go.microsoft.com/fwlink/?linkid=2132413 for more information. Either rewrite the query in a form that can be translated, or switch to client evaluation explicitly by inserting a call to 'AsEnumerable', 'AsAsyncEnumerable', 'ToList', or 'ToListAsync'. See https://go.microsoft.com/fwlink/?linkid=2101038 for more information.\n         at Program.cs:line 29\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__unidade_0='?' (Size = 5)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Unidade\" = @__unidade_0\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Idade\" = 12 OR (\"m\".\"Idade\" = 13 AND \"m\".\"Ativo\")\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p2='?' (DbType = Int32), @p0='?' (Size = 1), @p1='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      UPDATE \"Membros\" SET \"Apelido\" = @p0, \"Idade\" = @p1\n      WHERE \"Id\" = @p2\n      RETURNING 1;\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@__p_0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Altura\", \"m\".\"Apelido\", \"m\".\"Ativo\", \"m\".\"Entrada\", \"m\".\"Idade\", \"m\".\"Nome\", \"m\".\"Unidade\"\n      FROM \"Membros\" AS \"m\"\n      WHERE \"m\".\"Id\" = @__p_0\n      LIMIT 1\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Int32)], CommandType='Text', CommandTimeout='30']\n      DELETE FROM \"Membros\"\n      WHERE \"Id\" = @p0\n      RETURNING 1;\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "ef: restrição e decimal",
    arquivos: {
      "Program.cs": `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));
var app = builder.Build();

using (var escopo = app.Services.CreateScope())
    escopo.ServiceProvider.GetRequiredService<ClubeDb>().Database.EnsureCreated();

app.MapPost("/unidades", async (Unidade u, ClubeDb db) =>
{
    db.Unidades.Add(u);
    await db.SaveChangesAsync();
    return Results.Created($"/unidades/{u.UnidadeId}", u);
});
app.MapGet("/unidades", (ClubeDb db) => db.Unidades.AsNoTracking().ToList());
app.MapGet("/conta", (ClubeDb db) => db.Unidades.Sum(u => u.Caixa));

app.Run();

class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> options) : base(options) { }
    public DbSet<Unidade> Unidades { get; set; } = null!;
}

class Unidade
{
    public int UnidadeId { get; set; }
    public string Nome { get; set; } = null!;
    public decimal Caixa { get; set; }
    public DateTime Fundada { get; set; }
}
`,
    },
    pedidos: [
      "POST /unidades {\"nome\":\"Águia\",\"caixa\":10.50,\"fundada\":\"2020-03-01T00:00:00\"}",
      "POST /unidades {\"caixa\":3}",
      "POST /unidades {\"nome\":\"Falcão\",\"caixa\":\"2.25\"}",
      "GET /unidades",
      "GET /conta",
    ],
    esperado: {
      respostas: [
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/unidades/1","allow":null,"corpo":"{\"unidadeId\":1,\"nome\":\"Águia\",\"caixa\":10.50,\"fundada\":\"2020-03-01T00:00:00\"}"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.EntityFrameworkCore.DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n ---> Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 19: 'NOT NULL constraint failed: Unidades.Nome'.\n   --- End of inner exception stack trace ---\n   at Program.cs:line 13"},
        {"status":201,"tipo":"application/json; charset=utf-8","location":"/unidades/2","allow":null,"corpo":"{\"unidadeId\":2,\"nome\":\"Falcão\",\"caixa\":2.25,\"fundada\":\"0001-01-01T00:00:00\"}"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[{\"unidadeId\":1,\"nome\":\"Águia\",\"caixa\":10.5,\"fundada\":\"2020-03-01T00:00:00\"},{\"unidadeId\":2,\"nome\":\"Falcão\",\"caixa\":2.25,\"fundada\":\"0001-01-01T00:00:00\"}]"},
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.NotSupportedException: SQLite cannot apply aggregate operator 'Sum' on expressions of type 'decimal'. Convert the values to a supported type, or use LINQ to Objects to aggregate the results on the client side.\n   at Program.cs:line 17"},
      ],
      terminal: "info: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      PRAGMA journal_mode = 'wal';\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      CREATE TABLE \"Unidades\" (\n          \"UnidadeId\" INTEGER NOT NULL CONSTRAINT \"PK_Unidades\" PRIMARY KEY AUTOINCREMENT,\n          \"Nome\" TEXT NOT NULL,\n          \"Caixa\" TEXT NOT NULL,\n          \"Fundada\" TEXT NOT NULL\n      );\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Decimal), @p1='?' (DbType = DateTime), @p2='?' (Size = 5)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Unidades\" (\"Caixa\", \"Fundada\", \"Nome\")\n      VALUES (@p0, @p1, @p2)\n      RETURNING \"UnidadeId\";\nfail: Microsoft.EntityFrameworkCore.Database.Command[20102]\n      Failed executing DbCommand (0ms) [Parameters=[@p0='?' (DbType = Decimal), @p1='?' (DbType = DateTime), @p2='?'], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Unidades\" (\"Caixa\", \"Fundada\", \"Nome\")\n      VALUES (@p0, @p1, @p2)\n      RETURNING \"UnidadeId\";\nfail: Microsoft.EntityFrameworkCore.Update[10000]\n      An exception occurred in the database while saving changes for context type 'ClubeDb'.\n      Microsoft.EntityFrameworkCore.DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n       ---> Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 19: 'NOT NULL constraint failed: Unidades.Nome'.\n         --- End of inner exception stack trace ---\n      Microsoft.EntityFrameworkCore.DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n       ---> Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 19: 'NOT NULL constraint failed: Unidades.Nome'.\n         --- End of inner exception stack trace ---\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.EntityFrameworkCore.DbUpdateException: An error occurred while saving the entity changes. See the inner exception for details.\n       ---> Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 19: 'NOT NULL constraint failed: Unidades.Nome'.\n         --- End of inner exception stack trace ---\n         at Program.cs:line 13\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[@p0='?' (DbType = Decimal), @p1='?' (DbType = DateTime), @p2='?' (Size = 6)], CommandType='Text', CommandTimeout='30']\n      INSERT INTO \"Unidades\" (\"Caixa\", \"Fundada\", \"Nome\")\n      VALUES (@p0, @p1, @p2)\n      RETURNING \"UnidadeId\";\ninfo: Microsoft.EntityFrameworkCore.Database.Command[20101]\n      Executed DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"u\".\"UnidadeId\", \"u\".\"Caixa\", \"u\".\"Fundada\", \"u\".\"Nome\"\n      FROM \"Unidades\" AS \"u\"\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.NotSupportedException: SQLite cannot apply aggregate operator 'Sum' on expressions of type 'decimal'. Convert the values to a supported type, or use LINQ to Objects to aggregate the results on the client side.\n         at Program.cs:line 17\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "ef: sem provedor",
    arquivos: {
      "Program.cs": `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>();
var app = builder.Build();
app.MapGet("/", (ClubeDb db) => db.Membros.Count());
app.Run();

class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> options) : base(options) { }
    public DbSet<Membro> Membros => Set<Membro>();
}

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
}
`,
    },
    pedidos: [
      "GET /",
    ],
    esperado: {
      respostas: [
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"System.InvalidOperationException: No database provider has been configured for this DbContext. A provider can be configured by overriding the 'DbContext.OnConfiguring' method or by using 'AddDbContext' on the application service provider. If 'AddDbContext' is used, then also ensure that your DbContext type accepts a DbContextOptions<TContext> object in its constructor and passes it to the base constructor for DbContext.\n   at Program.cs:line 12\n   at Program.cs:line 6"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: No database provider has been configured for this DbContext. A provider can be configured by overriding the 'DbContext.OnConfiguring' method or by using 'AddDbContext' on the application service provider. If 'AddDbContext' is used, then also ensure that your DbContext type accepts a DbContextOptions<TContext> object in its constructor and passes it to the base constructor for DbContext.\n         at Program.cs:line 12\n         at Program.cs:line 6\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "ef: sem tabela",
    arquivos: {
      "Program.cs": `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<ClubeDb>(o => o.UseSqlite("Data Source=clube.db"));
var app = builder.Build();
app.MapGet("/", (ClubeDb db) => db.Membros.ToList());
app.Run();

class ClubeDb : DbContext
{
    public ClubeDb(DbContextOptions<ClubeDb> options) : base(options) { }
    public DbSet<Membro> Membros => Set<Membro>();
}

class Membro
{
    public int Id { get; set; }
    public string Nome { get; set; } = "";
}
`,
    },
    pedidos: [
      "GET /",
    ],
    esperado: {
      respostas: [
        {"status":500,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 1: 'no such table: Membros'.\n   at Program.cs:line 6"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.EntityFrameworkCore.Database.Command[20102]\n      Failed executing DbCommand (0ms) [Parameters=[], CommandType='Text', CommandTimeout='30']\n      SELECT \"m\".\"Id\", \"m\".\"Nome\"\n      FROM \"Membros\" AS \"m\"\nfail: Microsoft.EntityFrameworkCore.Query[10100]\n      An exception occurred while iterating over the results of a query for context type 'ClubeDb'.\n      Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 1: 'no such table: Membros'.\n      Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 1: 'no such table: Membros'.\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.Data.Sqlite.SqliteException (0x80004005): SQLite Error 1: 'no such table: Membros'.\n         at Program.cs:line 6\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "ef: OnConfiguring",
    arquivos: {
      "Program.cs": `using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

using (var db = new ClubeDb())
{
    db.Database.EnsureCreated();
    if (!db.Tarefas.Any())
    {
        db.Tarefas.Add(new Tarefa { Titulo = "Montar a barraca" });
        db.Tarefas.Add(new Tarefa { Titulo = "Acender o fogo", Feita = true });
        db.SaveChanges();
    }
}

app.MapGet("/tarefas", () =>
{
    using var db = new ClubeDb();
    return db.Tarefas.Where(t => !t.Feita).Select(t => t.Titulo).ToList();
});

app.MapPost("/tarefas/{id}/feita", (int id) =>
{
    using var db = new ClubeDb();
    var t = db.Tarefas.Find(id);
    if (t is null) return Results.NotFound();
    t.Feita = true;
    db.SaveChanges();
    return Results.Ok(t);
});

app.Run();

class ClubeDb : DbContext
{
    public DbSet<Tarefa> Tarefas => Set<Tarefa>();
    protected override void OnConfiguring(DbContextOptionsBuilder o) => o.UseSqlite("Data Source=tarefas.db");
}

class Tarefa
{
    public int Id { get; set; }
    public string Titulo { get; set; } = "";
    public bool Feita { get; set; }
}
`,
    },
    pedidos: [
      "GET /tarefas",
      "POST /tarefas/1/feita",
      "POST /tarefas/9/feita",
      "GET /tarefas",
      "REINICIAR",
      "GET /tarefas",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[\"Montar a barraca\"]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"{\"id\":1,\"titulo\":\"Montar a barraca\",\"feita\":true}"},
        {"status":404,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[]"},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"[]"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\ninfo: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "cabeçalho e ambiente",
    arquivos: {
      "Program.cs": `using Microsoft.AspNetCore.Mvc;

var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
var chave = app.Configuration["CHAVE_DA_API"];
Directory.CreateDirectory("logs");
app.MapGet("/livre", () => "aberto");
app.MapPost("/fechado", ([FromHeader(Name = "Authorization")] string? autorizacao) =>
{
    File.AppendAllText("logs/api.log", $"POST /fechado {autorizacao ?? "(sem)"}\\n");
    return chave is not null && autorizacao == $"Bearer {chave}" ? Results.Ok("entrou") : Results.Unauthorized();
});
app.MapGet("/exige", ([FromHeader(Name = "X-Unidade")] string unidade) => unidade);
app.MapGet("/log", () => File.ReadAllText("logs/api.log"));
app.MapGet("/secao", (IConfiguration c) => c["Clube:Nome"] ?? "(sem)");
app.Run();
`,
    },
    env: { CHAVE_DA_API: "pinheiro-azul", Clube__Nome: "Pioneiros" },
    pedidos: [
      "GET /livre",
      "POST /fechado",
      "POST /fechado || Authorization: Bearer errada",
      "POST /fechado || Authorization: Bearer pinheiro-azul",
      "GET /exige",
      "GET /exige || X-Unidade: Falcão",
      "GET /log",
      "GET /secao",
    ],
    esperado: {
      respostas: [
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"aberto"},
        {"status":401,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":401,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"application/json; charset=utf-8","location":null,"allow":null,"corpo":"\"entrou\""},
        {"status":400,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Microsoft.AspNetCore.Http.BadHttpRequestException: Required parameter \"string unidade\" was not provided from header."},
        /* Um cabeçalho com acento não é ASCII, e o Kestrel o recusa antes de chegar à rota. */
        {"status":400,"tipo":null,"location":null,"allow":null,"corpo":""},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"POST /fechado (sem)\nPOST /fechado Bearer errada\nPOST /fechado Bearer pinheiro-azul\n"},
        {"status":200,"tipo":"text/plain; charset=utf-8","location":null,"allow":null,"corpo":"Pioneiros"},
      ],
      terminal: "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      Microsoft.AspNetCore.Http.BadHttpRequestException: Required parameter \"string unidade\" was not provided from header.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n",
    },
  },
  {
    nome: "FromHeader sem o using",
    arquivos: {
      "Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", ([FromHeader] string? x) => x);
app.Run();
`,
    },
    pedidos: ["GET /"],
    esperado: {
      erros: [
        "Program.cs(3,19): error CS0246: O nome do tipo ou do namespace \"FromHeaderAttribute\" não pode ser encontrado (está faltando uma diretiva using ou uma referência de assembly?)",
        "Program.cs(3,19): error CS0246: O nome do tipo ou do namespace \"FromHeader\" não pode ser encontrado (está faltando uma diretiva using ou uma referência de assembly?)",
      ],
      respostas: [],
    },
  },
  {
    nome: "middleware, JSON estrito e o corpo quebrado apanhado",
    arquivos: {
      "Program.cs": `using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.NumberHandling = JsonNumberHandling.Strict);
var app = builder.Build();
Directory.CreateDirectory("logs");
app.Use(async (contexto, proximo) =>
{
    try
    {
        await proximo();
    }
    catch (BadHttpRequestException e)
    {
        contexto.Response.StatusCode = e.StatusCode;
        await contexto.Response.WriteAsJsonAsync(new { erro = "O corpo não é um JSON válido" });
    }
    File.AppendAllText("logs/api.log", $"{contexto.Request.Method} {contexto.Request.Path}{contexto.Request.QueryString} {contexto.Response.StatusCode}\\n");
});
app.MapPost("/saidas", (Pedido p) => Results.Created($"/saidas/1", p));
app.MapGet("/saidas/{id:int}", (int id) => id == 1 ? Results.Ok(new { id }) : Results.NotFound());
app.MapGet("/quebra", () => { throw new InvalidOperationException("Quebrou aqui."); });
app.MapGet("/log", () => File.ReadAllText("logs/api.log"));
app.Run();
record Pedido(string? Titulo, string? Data, int? Vagas);
`,
    },
    pedidos: ['POST /saidas {"titulo":"A","data":"2026-01-01","vagas":10}', 'POST /saidas {"titulo":"A","data":"2026-01-01","vagas":"10"}', 'POST /saidas {"titulo":"A","data":', 'POST /saidas {"titulo":42}', 'GET /saidas/1?x=2', 'GET /saidas/9', 'GET /nada', 'GET /quebra', 'GET /log'],
    esperado: {"respostas": [{"status": 201, "tipo": "application/json; charset=utf-8", "location": "/saidas/1", "allow": null, "corpo": "{\"titulo\":\"A\",\"data\":\"2026-01-01\",\"vagas\":10}"}, {"status": 400, "tipo": "application/json; charset=utf-8", "location": null, "allow": null, "corpo": "{\"erro\":\"O corpo não é um JSON válido\"}"}, {"status": 400, "tipo": "application/json; charset=utf-8", "location": null, "allow": null, "corpo": "{\"erro\":\"O corpo não é um JSON válido\"}"}, {"status": 400, "tipo": "application/json; charset=utf-8", "location": null, "allow": null, "corpo": "{\"erro\":\"O corpo não é um JSON válido\"}"}, {"status": 200, "tipo": "application/json; charset=utf-8", "location": null, "allow": null, "corpo": "{\"id\":1}"}, {"status": 404, "tipo": null, "location": null, "allow": null, "corpo": ""}, {"status": 404, "tipo": null, "location": null, "allow": null, "corpo": ""}, {"status": 500, "tipo": "text/plain; charset=utf-8", "location": null, "allow": null, "corpo": "System.InvalidOperationException: Quebrou aqui.\n   at Program.cs:line 22\n   at Program.cs:line 11"}, {"status": 200, "tipo": "text/plain; charset=utf-8", "location": null, "allow": null, "corpo": "POST /saidas 201\nPOST /saidas 400\nPOST /saidas 400\nPOST /saidas 400\nGET /saidas/1?x=2 200\nGET /saidas/9 404\nGET /nada 404\n"}], "terminal": "info: Microsoft.Hosting.Lifetime[14]\n      Now listening on: http://localhost:<porta>\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application started. Press Ctrl+C to shut down.\ninfo: Microsoft.Hosting.Lifetime[0]\n      Hosting environment: Development\ninfo: Microsoft.Hosting.Lifetime[0]\n      Content root path: <pasta>\nfail: Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]\n      An unhandled exception has occurred while executing the request.\n      System.InvalidOperationException: Quebrou aqui.\n         at Program.cs:line 22\n         at Program.cs:line 11\ninfo: Microsoft.Hosting.Lifetime[0]\n      Application is shutting down...\n"},
  },
];
