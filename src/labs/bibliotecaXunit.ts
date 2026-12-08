/**
 * O xUnit 2.4.2 — o que o `dotnet new xunit` do SDK 8 instala —, na parte
 * que a CC-BE002 ensina: o `[Fact]`, o `[Theory]` com `[InlineData]`, e o
 * `Assert`. Escrito em C#, como as outras bibliotecas: o analisador confere
 * a chamada de quem estuda contra estas assinaturas, e os corpos moram em
 * `xunitSimulado.ts`, com as mensagens do xUnit de verdade.
 *
 * O `Assert.Equal` é um genérico só, como no xUnit: é ele que compara listas
 * item a item, e não uma sobrecarga para coleções. O texto tem a sua, que é
 * a que aponta a posição da primeira letra diferente.
 */
export const BIBLIOTECA_XUNIT: Record<string, string> = {
  'System.Attribute': `
namespace System;

public abstract class Attribute
{
}
`,

  Xunit: `
namespace Xunit;

public class FactAttribute : Attribute
{
    public string? DisplayName { get; set; }
    public string? Skip { get; set; }
}

public class TheoryAttribute : FactAttribute
{
}

public sealed class InlineDataAttribute : Attribute
{
    public InlineDataAttribute(params object?[] data);
    public string? Skip { get; set; }
}

public static class Assert
{
    public static void Equal<T>(T expected, T actual);
    public static void Equal(string? expected, string? actual);
    public static void Equal(double expected, double actual, int precision);
    public static void Equal(decimal expected, decimal actual, int precision);
    public static void NotEqual<T>(T expected, T actual);
    public static void True(bool condition);
    public static void True(bool condition, string? userMessage);
    public static void False(bool condition);
    public static void False(bool condition, string? userMessage);
    public static void Null(object? @object);
    public static void NotNull(object? @object);
    public static void Empty<T>(IEnumerable<T> collection);
    public static void NotEmpty<T>(IEnumerable<T> collection);
    public static void Contains<T>(T expected, IEnumerable<T> collection);
    public static void Contains(string expectedSubstring, string? actualString);
    public static void DoesNotContain<T>(T expected, IEnumerable<T> collection);
    public static void DoesNotContain(string expectedSubstring, string? actualString);
    public static T Single<T>(IEnumerable<T> collection);
    public static T IsType<T>(object? @object);
    public static void InRange<T>(T actual, T low, T high);
    public static void Same(object? expected, object? actual);
    public static T Throws<T>(Action testCode) where T : Exception;
    public static T Throws<T>(Func<object?> testCode) where T : Exception;
    public static Task<T> ThrowsAsync<T>(Func<Task> testCode) where T : Exception;
}
`,

  'Xunit.Sdk': `
namespace Xunit.Sdk;

public class XunitException : Exception
{
    public XunitException(string? message);
}
`,
};

/** Os `using` que o `Clube.Testes.csproj` do modelo liga sozinho, como os de um projeto de console. */
export const USINGS_IMPLICITOS_DE_TESTES = [
  'System', 'System.Collections.Generic', 'System.IO', 'System.Linq', 'System.Net.Http', 'System.Threading', 'System.Threading.Tasks',
];
