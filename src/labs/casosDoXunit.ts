import type { ResultadoDoTeste } from './xunitDeVerdade';

/**
 * Os testes com que o `dotnet test` simulado é conferido, e o que o
 * `dotnet test` de verdade — SDK 8.0.134, xUnit 2.4.2, o computador em
 * português — escreveu para cada um.
 *
 * O terminal foi tirado do .NET de verdade, e não escrito de cabeça: o
 * `ci.yml` roda cada caso nele de novo e confere que ainda escreve o
 * mesmo. Ele vem normalizado por `normalizarTeste` — da execução em diante,
 * sem a pasta, sem os tempos, com os testes em ordem de nome e da pilha só o
 * arquivo e a linha de cada quadro.
 *
 * Os arquivos são os da pasta da solução: `Clube/` é a API e
 * `Clube.Testes/` os testes. O `GlobalUsings.cs` do modelo e as
 * configurações do `Clube` entram sozinhos, e um caso os troca escrevendo
 * por cima.
 */

export interface CasoDeTeste {
  nome: string;
  arquivos: Record<string, string>;
  esperado: Partial<ResultadoDoTeste>;
}

export const CASOS_DE_TESTE: CasoDeTeste[] = [
  {
    nome: "três passando",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube/Conta.cs": `namespace Clube;

public class Conta
{
    public decimal Saldo { get; private set; }

    public void Depositar(decimal valor)
    {
        if (valor <= 0) throw new ArgumentException("O valor precisa ser positivo.", nameof(valor));
        Saldo += valor;
    }

    public void Sacar(decimal valor)
    {
        if (valor > Saldo) throw new InvalidOperationException("Saldo insuficiente.");
        Saldo -= valor;
    }
}
`,
      "Clube.Testes/ContaTestes.cs": `using Clube;

namespace Clube.Testes;

public class ContaTestes
{
    [Fact]
    public void DepositarSomaAoSaldo()
    {
        var conta = new Conta();
        conta.Depositar(10);
        Assert.Equal(10, conta.Saldo);
    }

    [Fact]
    public void DepositoNegativoEhRecusado()
    {
        var conta = new Conta();
        var erro = Assert.Throws<ArgumentException>(() => conta.Depositar(-5));
        Assert.Equal("valor", erro.ParamName);
    }

    [Theory]
    [InlineData(10, 3, 7)]
    [InlineData(5, 5, 0)]
    public void SacarTiraDoSaldo(int deposito, int saque, int esperado)
    {
        var conta = new Conta();
        conta.Depositar(deposito);
        conta.Sacar(saque);
        Assert.Equal(esperado, conta.Saldo);
    }
}
`,
    },
    esperado: {
      terminal: "Execução de teste para <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll (.NETCoreApp,Version=v8.0)\nFerramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)\nCopyright (c) Microsoft Corporation. Todos os direitos reservados.\n\nIniciando execução de teste, espere...\n1 arquivos de teste no total corresponderam ao padrão especificado.\n\nAprovado!  – Com falha:     0, Aprovado:     4, Ignorado:     0, Total:     4, Duração: 0 ms - Clube.Testes.dll (net8.0)\n",
    },
  },
  {
    nome: "falhas",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube/Conta.cs": `namespace Clube;

public class Conta
{
    public decimal Saldo { get; private set; }

    public void Depositar(decimal valor)
    {
        if (valor <= 0) throw new ArgumentException("O valor precisa ser positivo.", nameof(valor));
        Saldo += valor;
    }

    public void Sacar(decimal valor)
    {
        if (valor > Saldo) throw new InvalidOperationException("Saldo insuficiente.");
        Saldo -= valor;
    }
}
`,
      "Clube.Testes/ContaTestes.cs": `using Clube;

namespace Clube.Testes;

public class ContaTestes
{
    [Fact]
    public void SaldoErrado()
    {
        var conta = new Conta();
        conta.Depositar(10.5m);
        Assert.Equal(10, conta.Saldo);
    }

    [Theory]
    [InlineData(1, 2, 3)]
    [InlineData(2, 2, 5)]
    public void Soma(int a, int b, int esperado)
    {
        Assert.Equal(esperado, a + b);
    }

    [Fact]
    public void TextoDiferente() => Assert.Equal("Águia", "Aguia");

    [Fact]
    public void Verdade() => Assert.True(1 > 2);

    [Fact]
    public void Falso() => Assert.False(2 > 1);

    [Fact]
    public void Estoura()
    {
        var conta = new Conta();
        conta.Sacar(1);
    }

    [Fact]
    public void ExcecaoErrada()
    {
        var conta = new Conta();
        Assert.Throws<ArgumentException>(() => conta.Sacar(1));
    }

    [Fact]
    public void SemExcecao()
    {
        var conta = new Conta();
        Assert.Throws<ArgumentException>(() => conta.Depositar(1));
    }

    [Fact(Skip = "ainda não")]
    public void Pulado() { }
}
`,
    },
    esperado: {
      terminal: "Execução de teste para <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll (.NETCoreApp,Version=v8.0)\nFerramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)\nCopyright (c) Microsoft Corporation. Todos os direitos reservados.\n\nIniciando execução de teste, espere...\n1 arquivos de teste no total corresponderam ao padrão especificado.\n  Com falha Clube.Testes.ContaTestes.Estoura [0 ms]\n  Mensagem de erro:\n   System.InvalidOperationException : Saldo insuficiente.\n  Rastreamento de pilha:\n   at <pasta>/Clube/Conta.cs:line 15\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 36\n  Com falha Clube.Testes.ContaTestes.ExcecaoErrada [0 ms]\n  Mensagem de erro:\n   Assert.Throws() Failure\nExpected: typeof(System.ArgumentException)\nActual:   typeof(System.InvalidOperationException): Saldo insuficiente.\n---- System.InvalidOperationException : Saldo insuficiente.\n  Rastreamento de pilha:\n   at <pasta>/Clube/Conta.cs:line 15\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 43\n----- Inner Stack Trace -----\n   at <pasta>/Clube/Conta.cs:line 15\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 43\n  Com falha Clube.Testes.ContaTestes.Falso [0 ms]\n  Mensagem de erro:\n   Assert.False() Failure\nExpected: False\nActual:   True\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 30\n  Ignorado Clube.Testes.ContaTestes.Pulado [0 ms]\n  Com falha Clube.Testes.ContaTestes.SaldoErrado [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\nExpected: 10\nActual:   10,5\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 12\n  Com falha Clube.Testes.ContaTestes.SemExcecao [0 ms]\n  Mensagem de erro:\n   Assert.Throws() Failure\nExpected: typeof(System.ArgumentException)\nActual:   (No exception was thrown)\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 50\n  Com falha Clube.Testes.ContaTestes.Soma(a: 2, b: 2, esperado: 5) [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\nExpected: 5\nActual:   4\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 20\n  Com falha Clube.Testes.ContaTestes.TextoDiferente [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\n          ↓ (pos 0)\nExpected: Águia\nActual:   Aguia\n          ↑ (pos 0)\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 24\n  Com falha Clube.Testes.ContaTestes.Verdade [0 ms]\n  Mensagem de erro:\n   Assert.True() Failure\nExpected: True\nActual:   False\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ContaTestes.cs:line 27\n\nCom falha! – Com falha:     8, Aprovado:     1, Ignorado:     1, Total:    10, Duração: 0 ms - Clube.Testes.dll (net8.0)\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.Estoura [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.ExcecaoErrada [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.Falso [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.Pulado [SKIP]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.SaldoErrado [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.SemExcecao [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.Soma(a: 2, b: 2, esperado: 5) [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.TextoDiferente [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.ContaTestes.Verdade [FAIL]",
    },
  },
  {
    nome: "classe interna",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube/Conta.cs": `namespace Clube;

class Conta
{
    public decimal Saldo { get; private set; }

    public void Depositar(decimal valor)
    {
        if (valor <= 0) throw new ArgumentException("O valor precisa ser positivo.", nameof(valor));
        Saldo += valor;
    }

    public void Sacar(decimal valor)
    {
        if (valor > Saldo) throw new InvalidOperationException("Saldo insuficiente.");
        Saldo -= valor;
    }
}
`,
      "Clube.Testes/ContaTestes.cs": `using Clube;

namespace Clube.Testes;

public class ContaTestes
{
    [Fact]
    public void DepositarSomaAoSaldo()
    {
        var conta = new Conta();
        conta.Depositar(10);
        Assert.Equal(10, conta.Saldo);
    }
}
`,
    },
    esperado: {
      erros: ["Clube.Testes/ContaTestes.cs(10,25): error CS0122: \"Conta\" é inacessível devido ao seu nível de proteção","Clube.Testes/ContaTestes.cs(11,15): error CS0122: \"Conta.Depositar(decimal)\" é inacessível devido ao seu nível de proteção","Clube.Testes/ContaTestes.cs(12,32): error CS0122: \"Conta.Saldo\" é inacessível devido ao seu nível de proteção"],
    },
  },
  {
    nome: "sem using do xunit",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube.Testes/GlobalUsings.cs": ``,
      "Clube.Testes/UmTeste.cs": `namespace Clube.Testes;

public class UmTeste
{
    [Fact]
    public void Passa() => Assert.True(true);
}
`,
    },
    esperado: {
      erros: ["Clube.Testes/UmTeste.cs(5,6): error CS0246: O nome do tipo ou do namespace \"Fact\" não pode ser encontrado (está faltando uma diretiva using ou uma referência de assembly?)","Clube.Testes/UmTeste.cs(5,6): error CS0246: O nome do tipo ou do namespace \"FactAttribute\" não pode ser encontrado (está faltando uma diretiva using ou uma referência de assembly?)"],
    },
  },
  {
    nome: "outras afirmações",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube.Testes/Afirmacoes.cs": `namespace Clube.Testes;

public class Afirmacoes
{
    [Fact] public void Nulo() { string? s = "a"; Assert.Null(s); }
    [Fact] public void NaoNulo() { string? s = null; Assert.NotNull(s); }
    [Fact] public void Vazio() => Assert.Empty(new List<int> { 1, 2 });
    [Fact] public void NaoVazio() => Assert.NotEmpty(new List<int>());
    [Fact] public void ContemNaLista() => Assert.Contains(4, new List<int> { 1, 2, 3 });
    [Fact] public void ContemNoTexto() => Assert.Contains("ave", "Águia");
    [Fact] public void NaoContem() => Assert.DoesNotContain(2, new List<int> { 1, 2, 3 });
    [Fact] public void Diferente() => Assert.NotEqual(3, 1 + 2);
    [Fact] public void Listas() => Assert.Equal(new List<int> { 1, 2, 3 }, new List<int> { 1, 5, 3 });
    [Fact] public void Unico() => Assert.Single(new List<string> { "a", "b" });
    [Fact] public void Tipo() => Assert.IsType<string>(3);
    [Fact] public void Decimais() => Assert.Equal(0.3, 0.1 + 0.2);
    [Fact] public void ComPrecisao() => Assert.Equal(0.3, 0.1 + 0.2, 5);
    [Fact] public void Intervalo() => Assert.InRange(15, 1, 10);
    [Fact] public void Mensagem() => Assert.True(false, "o clube precisa ter nome");
    [Fact] public void TextoLongo() => Assert.Equal("Clube de Desbravadores Pioneiros", "Clube de Desbravadores Pioneros");
    [Fact] public void Nulos() => Assert.Equal("a", null);
}
`,
    },
    esperado: {
      terminal: "Execução de teste para <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll (.NETCoreApp,Version=v8.0)\nFerramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)\nCopyright (c) Microsoft Corporation. Todos os direitos reservados.\n\nIniciando execução de teste, espere...\n1 arquivos de teste no total corresponderam ao padrão especificado.\n  Com falha Clube.Testes.Afirmacoes.ContemNaLista [0 ms]\n  Mensagem de erro:\n   Assert.Contains() Failure\nNot found: 4\nIn value:  List<Int32> [1, 2, 3]\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 9\n  Com falha Clube.Testes.Afirmacoes.ContemNoTexto [0 ms]\n  Mensagem de erro:\n   Assert.Contains() Failure\nNot found: ave\nIn value:  Águia\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 10\n  Com falha Clube.Testes.Afirmacoes.Decimais [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\nExpected: 0,29999999999999999\nActual:   0,30000000000000004\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 16\n  Com falha Clube.Testes.Afirmacoes.Diferente [0 ms]\n  Mensagem de erro:\n   Assert.NotEqual() Failure\nExpected: Not 3\nActual:   3\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 12\n  Com falha Clube.Testes.Afirmacoes.Intervalo [0 ms]\n  Mensagem de erro:\n   Assert.InRange() Failure\nRange:  (1 - 10)\nActual: 15\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 18\n  Com falha Clube.Testes.Afirmacoes.Listas [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\n              ↓ (pos 1)\nExpected: [1, 2, 3]\nActual:   [1, 5, 3]\n              ↑ (pos 1)\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 13\n  Com falha Clube.Testes.Afirmacoes.Mensagem [0 ms]\n  Mensagem de erro:\n   o clube precisa ter nome\nExpected: True\nActual:   False\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 19\n  Com falha Clube.Testes.Afirmacoes.NaoContem [0 ms]\n  Mensagem de erro:\n   Assert.DoesNotContain() Failure\nFound:    2\nIn value: List<Int32> [1, 2, 3]\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 11\n  Com falha Clube.Testes.Afirmacoes.NaoNulo [0 ms]\n  Mensagem de erro:\n   Assert.NotNull() Failure\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 6\n  Com falha Clube.Testes.Afirmacoes.NaoVazio [0 ms]\n  Mensagem de erro:\n   Assert.NotEmpty() Failure\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 8\n  Com falha Clube.Testes.Afirmacoes.Nulo [0 ms]\n  Mensagem de erro:\n   Assert.Null() Failure\nExpected: (null)\nActual:   a\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 5\n  Com falha Clube.Testes.Afirmacoes.Nulos [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\nExpected: a\nActual:   (null)\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 21\n  Com falha Clube.Testes.Afirmacoes.TextoLongo [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\n                                 ↓ (pos 28)\nExpected: ··· Desbravadores Pioneiros\nActual:   ··· Desbravadores Pioneros\n                                 ↑ (pos 28)\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 20\n  Com falha Clube.Testes.Afirmacoes.Tipo [0 ms]\n  Mensagem de erro:\n   Assert.IsType() Failure\nExpected: System.String\nActual:   System.Int32\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 15\n  Com falha Clube.Testes.Afirmacoes.Unico [0 ms]\n  Mensagem de erro:\n   The collection was expected to contain a single element, but it contained 2 elements.\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 14\n  Com falha Clube.Testes.Afirmacoes.Vazio [0 ms]\n  Mensagem de erro:\n   Assert.Empty() Failure\nExpected: <empty>\nActual:   [1, 2]\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/Afirmacoes.cs:line 7\n\nCom falha! – Com falha:    16, Aprovado:     1, Ignorado:     0, Total:    17, Duração: 0 ms - Clube.Testes.dll (net8.0)\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.ContemNaLista [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.ContemNoTexto [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Decimais [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Diferente [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Intervalo [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Listas [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Mensagem [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.NaoContem [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.NaoNulo [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.NaoVazio [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Nulo [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Nulos [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.TextoLongo [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Tipo [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Unico [FAIL]\n[xUnit.net 00:00:00.00]     Clube.Testes.Afirmacoes.Vazio [FAIL]",
    },
  },
  {
    nome: "assíncrono",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube/Servico.cs": `namespace Clube;

public class Servico
{
    public async Task<int> ContarAsync()
    {
        await Task.Delay(10);
        return 3;
    }

    public async Task FalharAsync()
    {
        await Task.Delay(10);
        throw new InvalidOperationException("Não deu.");
    }
}
`,
      "Clube.Testes/ServicoTestes.cs": `using Clube;

namespace Clube.Testes;

public class ServicoTestes
{
    [Fact]
    public async Task Conta()
    {
        var s = new Servico();
        Assert.Equal(3, await s.ContarAsync());
    }

    [Fact]
    public async Task Falha()
    {
        var s = new Servico();
        await Assert.ThrowsAsync<InvalidOperationException>(() => s.FalharAsync());
    }

    [Fact]
    public async Task ContaErrado()
    {
        var s = new Servico();
        Assert.Equal(4, await s.ContarAsync());
    }
}
`,
    },
    esperado: {
      terminal: "Execução de teste para <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll (.NETCoreApp,Version=v8.0)\nFerramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)\nCopyright (c) Microsoft Corporation. Todos os direitos reservados.\n\nIniciando execução de teste, espere...\n1 arquivos de teste no total corresponderam ao padrão especificado.\n  Com falha Clube.Testes.ServicoTestes.ContaErrado [0 ms]\n  Mensagem de erro:\n   Assert.Equal() Failure\nExpected: 4\nActual:   3\n  Rastreamento de pilha:\n   at <pasta>/Clube.Testes/ServicoTestes.cs:line 25\n\nCom falha! – Com falha:     1, Aprovado:     2, Ignorado:     0, Total:     3, Duração: 0 ms - Clube.Testes.dll (net8.0)\n[xUnit.net 00:00:00.00]     Clube.Testes.ServicoTestes.ContaErrado [FAIL]",
    },
  },
  {
    nome: "nenhum teste",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube.Testes/Vazio.cs": `namespace Clube.Testes;

public class Vazio
{
    public void NaoEhTeste() { }
}
`,
    },
    esperado: {
      terminal: "Execução de teste para <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll (.NETCoreApp,Version=v8.0)\nFerramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)\nCopyright (c) Microsoft Corporation. Todos os direitos reservados.\n\nIniciando execução de teste, espere...\n1 arquivos de teste no total corresponderam ao padrão especificado.\nNão há nenhum teste disponível em <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll. Verifique se o detector e os executores de teste estão registrados e se as configurações de versão da estrutura da plataforma & são apropriadas e tente novamente.\n",
    },
  },
  {
    nome: "construtor por teste",
    arquivos: {
      "Clube/Program.cs": `var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();
app.MapGet("/", () => "Olá");
app.Run();
`,
      "Clube.Testes/Contador.cs": `namespace Clube.Testes;

public class Contador
{
    private readonly List<string> _nomes = new();

    public Contador()
    {
        _nomes.Add("Ana");
    }

    [Fact]
    public void Primeiro()
    {
        _nomes.Add("Beto");
        Assert.Equal(2, _nomes.Count);
    }

    [Fact]
    public void Segundo()
    {
        _nomes.Add("Caio");
        Assert.Equal(2, _nomes.Count);
    }
}
`,
    },
    esperado: {
      terminal: "Execução de teste para <pasta>/Clube.Testes/bin/Debug/net8.0/Clube.Testes.dll (.NETCoreApp,Version=v8.0)\nFerramenta de Linha de Comando de Execução de Teste da Microsoft (R) Versão 17.8.1 (x64)\nCopyright (c) Microsoft Corporation. Todos os direitos reservados.\n\nIniciando execução de teste, espere...\n1 arquivos de teste no total corresponderam ao padrão especificado.\n\nAprovado!  – Com falha:     0, Aprovado:     2, Ignorado:     0, Total:     2, Duração: 0 ms - Clube.Testes.dll (net8.0)\n",
    },
  },
];
