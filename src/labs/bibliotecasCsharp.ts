/**
 * A biblioteca do .NET da plataforma, escrita como declaração C#.
 *
 * São só as assinaturas — o que a referência de um assembly mostra —, e o
 * analisador as lê como lê o programa de quem estuda. Escrevê-las em
 * TypeScript seria uma segunda fonte de tipos: um `?` esquecido no retorno
 * do `ReadLine`, um parâmetro a mais no `Split`, e a mensagem do compilador
 * sairia diferente da do `dotnet build` sem nada avisar. O corpo de cada uma
 * está no executor (`csharpExecucao.ts`), pelo nome do tipo e do membro.
 *
 * Os tipos predefinidos se declaram pelo nome do .NET (`Int32`, `String`),
 * porque `int` é palavra reservada; o analisador os chama pela palavra do C#,
 * que é como o compilador os escreve nas mensagens.
 *
 * É o pedaço que a CC-BE002 usa. O que falta é recusado como membro que não
 * existe — e, quando existe no .NET de verdade, como limite do simulador
 * (`MEMBROS_REAIS` no analisador).
 *
 * Os delegados (`Func`, `Action`, `Predicate`) não se declaram aqui: o leitor
 * não lê `delegate`, e o analisador os conhece pela aridade.
 */
export const BIBLIOTECAS_CSHARP: Record<string, string> = {
  System: `
namespace System;

public class Object
{
    public Object();
    public virtual string? ToString();
    public virtual bool Equals(object? obj);
    public virtual int GetHashCode();
    public Type GetType();
    public static bool ReferenceEquals(object? objA, object? objB);
}

public class Type
{
    public string Name { get; }
    public string? FullName { get; }
}

public struct Int32 : IComparable<int>, IEquatable<int>
{
    public static int MaxValue { get; }
    public static int MinValue { get; }
    public static int Parse(string s);
    public static bool TryParse(string? s, out int result);
    public int CompareTo(int value);
    public bool Equals(int obj);
    public string ToString(string? format);
}

public struct Int64 : IComparable<long>, IEquatable<long>
{
    public static long MaxValue { get; }
    public static long MinValue { get; }
    public static long Parse(string s);
    public static bool TryParse(string? s, out long result);
    public int CompareTo(long value);
    public string ToString(string? format);
}

public struct Double : IComparable<double>, IEquatable<double>
{
    public static double MaxValue { get; }
    public static double MinValue { get; }
    public static double NaN { get; }
    public static double PositiveInfinity { get; }
    public static double NegativeInfinity { get; }
    public static double Epsilon { get; }
    public static double Parse(string s);
    public static bool TryParse(string? s, out double result);
    public static bool IsNaN(double d);
    public int CompareTo(double value);
    public string ToString(string? format);
}

public struct Single : IComparable<float>
{
    public static float Parse(string s);
    public string ToString(string? format);
}

public struct Decimal : IComparable<decimal>, IEquatable<decimal>
{
    public static decimal Parse(string s);
    public static bool TryParse(string? s, out decimal result);
    public static decimal Round(decimal d, int decimals);
    public int CompareTo(decimal value);
    public string ToString(string? format);
}

public struct Boolean : IComparable<bool>, IEquatable<bool>
{
    public static bool Parse(string value);
    public static bool TryParse(string? value, out bool result);
}

public struct Char : IComparable<char>, IEquatable<char>
{
    public static bool IsDigit(char c);
    public static bool IsLetter(char c);
    public static bool IsLetterOrDigit(char c);
    public static bool IsUpper(char c);
    public static bool IsLower(char c);
    public static bool IsWhiteSpace(char c);
    public static char ToUpper(char c);
    public static char ToLower(char c);
}

public sealed class String : IEnumerable<char>, IComparable<string>, IEquatable<string>
{
    public static string Empty { get; }
    public int Length { get; }
    public char this[int index] { get; }
    public static bool IsNullOrEmpty(string? value);
    public static bool IsNullOrWhiteSpace(string? value);
    public static string Join(string? separator, IEnumerable<string?> values);
    public static string Join<T>(string? separator, IEnumerable<T> values);
    public static string Join(string? separator, params object?[] values);
    public static string Concat(params object?[] args);
    public static string Format(string format, params object?[] args);
    public static int Compare(string? strA, string? strB);
    public string ToUpper();
    public string ToLower();
    public string ToUpperInvariant();
    public string ToLowerInvariant();
    public string Trim();
    public string TrimStart();
    public string TrimEnd();
    public bool Contains(string value);
    public bool Contains(char value);
    public bool StartsWith(string value);
    public bool EndsWith(string value);
    public int IndexOf(string value);
    public int IndexOf(char value);
    public int LastIndexOf(string value);
    public string Substring(int startIndex);
    public string Substring(int startIndex, int length);
    public string Replace(string oldValue, string? newValue);
    public string Replace(char oldChar, char newChar);
    public string[] Split(char separator);
    public string[] Split(string? separator);
    public string[] Split(params char[] separator);
    public string PadLeft(int totalWidth);
    public string PadLeft(int totalWidth, char paddingChar);
    public string PadRight(int totalWidth);
    public string PadRight(int totalWidth, char paddingChar);
    public string Insert(int startIndex, string value);
    public string Remove(int startIndex);
    public string Remove(int startIndex, int count);
    public char[] ToCharArray();
    public bool Equals(string? value);
    public int CompareTo(string? strB);
}

public struct DateTime : IComparable<DateTime>
{
    public DateTime(int year, int month, int day);
    public DateTime(int year, int month, int day, int hour, int minute, int second);
    public DateTime(int year, int month, int day, int hour, int minute, int second, int millisecond);
    public static DateTime Now { get; }
    public static DateTime Today { get; }
    public int Year { get; }
    public int Month { get; }
    public int Day { get; }
    public int Hour { get; }
    public int Minute { get; }
    public int Second { get; }
    public DayOfWeek DayOfWeek { get; }
    public DateTime Date { get; }
    public DateTime AddDays(double value);
    public DateTime AddMonths(int months);
    public DateTime AddYears(int value);
    public DateTime AddHours(double value);
    public string ToString(string? format);
    public string ToShortDateString();
    public static DateTime Parse(string s);
}

/* O dia sem hora. A leitura exata é a do .NET: "yyyy-MM-dd" quer quatro,
   dois e dois algarismos, e o dia precisa existir no calendário. */
public readonly struct DateOnly : IComparable<DateOnly>
{
    public DateOnly(int year, int month, int day);
    public int Year { get; }
    public int Month { get; }
    public int Day { get; }
    public DayOfWeek DayOfWeek { get; }
    public DateOnly AddDays(int value);
    public DateOnly AddMonths(int value);
    public DateOnly AddYears(int value);
    public string ToString(string? format);
    public static bool TryParseExact(string? s, string format, out DateOnly result);
    public static DateOnly ParseExact(string s, string format);
    public static DateOnly FromDateTime(DateTime dateTime);
}

public enum DayOfWeek { Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday }

public struct TimeSpan
{
    public int Days { get; }
    public double TotalDays { get; }
    public double TotalHours { get; }
}

public struct Guid
{
    public static Guid NewGuid();
}

public struct Nullable<T>
{
    public bool HasValue { get; }
    public T Value { get; }
    public T GetValueOrDefault();
    public T GetValueOrDefault(T defaultValue);
}

public static class Console
{
    public static void WriteLine();
    public static void WriteLine(object? value);
    public static void WriteLine(string format, params object?[] arg);
    public static void Write(object? value);
    public static void Write(string format, params object?[] arg);
    public static string? ReadLine();
}

public static class Math
{
    public static double PI { get; }
    public static double E { get; }
    public static int Abs(int value);
    public static long Abs(long value);
    public static double Abs(double value);
    public static decimal Abs(decimal value);
    public static int Max(int val1, int val2);
    public static long Max(long val1, long val2);
    public static double Max(double val1, double val2);
    public static decimal Max(decimal val1, decimal val2);
    public static int Min(int val1, int val2);
    public static long Min(long val1, long val2);
    public static double Min(double val1, double val2);
    public static decimal Min(decimal val1, decimal val2);
    public static double Pow(double x, double y);
    public static double Sqrt(double d);
    public static double Round(double a);
    public static double Round(double value, int digits);
    public static decimal Round(decimal d);
    public static decimal Round(decimal d, int decimals);
    public static double Floor(double d);
    public static double Ceiling(double a);
    public static double Truncate(double d);
    public static int Clamp(int value, int min, int max);
    public static double Clamp(double value, double min, double max);
    public static int Sign(double value);
}

public static class Convert
{
    public static int ToInt32(string? value);
    public static int ToInt32(double value);
    public static int ToInt32(decimal value);
    public static int ToInt32(object? value);
    public static double ToDouble(string? value);
    public static double ToDouble(int value);
    public static double ToDouble(object? value);
    public static decimal ToDecimal(string? value);
    public static decimal ToDecimal(double value);
    public static string? ToString(object? value);
    public static bool ToBoolean(string? value);
}

public class Random
{
    public Random();
    public Random(int Seed);
    public static Random Shared { get; }
    public int Next();
    public int Next(int maxValue);
    public int Next(int minValue, int maxValue);
    public double NextDouble();
}

public interface IComparable<in T>
{
    int CompareTo(T? other);
}

public interface IEquatable<T>
{
    bool Equals(T? other);
}

public interface IDisposable
{
    void Dispose();
}

public abstract class Delegate
{
}

public interface IServiceProvider
{
    object? GetService(Type serviceType);
}

public abstract class Attribute
{
}

public static class Environment
{
    public static string? GetEnvironmentVariable(string variable);
    public static string NewLine { get; }
    public static string CurrentDirectory { get; }
}

public class Exception
{
    public Exception();
    public Exception(string? message);
    public Exception(string? message, Exception? innerException);
    public virtual string Message { get; }
    public Exception? InnerException { get; }
    public virtual string? StackTrace { get; }
}

public class SystemException : Exception
{
    public SystemException();
    public SystemException(string? message);
}

public class ArgumentException : SystemException
{
    public ArgumentException();
    public ArgumentException(string? message);
    public ArgumentException(string? message, string? paramName);
    public virtual string? ParamName { get; }
}

public class ArgumentNullException : ArgumentException
{
    public ArgumentNullException();
    public ArgumentNullException(string? paramName);
    public ArgumentNullException(string? paramName, string? message);
    public static void ThrowIfNull(object? argument, string? paramName = null);
}

public class ArgumentOutOfRangeException : ArgumentException
{
    public ArgumentOutOfRangeException();
    public ArgumentOutOfRangeException(string? paramName);
    public ArgumentOutOfRangeException(string? paramName, string? message);
}

public class InvalidOperationException : SystemException
{
    public InvalidOperationException();
    public InvalidOperationException(string? message);
}

public class NotImplementedException : SystemException
{
    public NotImplementedException();
    public NotImplementedException(string? message);
}

public class NotSupportedException : SystemException
{
    public NotSupportedException();
    public NotSupportedException(string? message);
}

public class FormatException : SystemException
{
    public FormatException();
    public FormatException(string? message);
}

public class NullReferenceException : SystemException
{
    public NullReferenceException();
    public NullReferenceException(string? message);
}

public class IndexOutOfRangeException : SystemException
{
    public IndexOutOfRangeException();
    public IndexOutOfRangeException(string? message);
}

public class ArithmeticException : SystemException
{
    public ArithmeticException();
    public ArithmeticException(string? message);
}

public class DivideByZeroException : ArithmeticException
{
    public DivideByZeroException();
    public DivideByZeroException(string? message);
}

public class OverflowException : ArithmeticException
{
    public OverflowException();
    public OverflowException(string? message);
}

public class InvalidCastException : SystemException
{
    public InvalidCastException();
    public InvalidCastException(string? message);
}

public class ObjectDisposedException : InvalidOperationException
{
    public ObjectDisposedException(string? objectName);
}

public class AggregateException : Exception
{
    public AggregateException();
    public AggregateException(string? message);
}
`,

  'System.IO': `
namespace System.IO;

public static class File
{
    public static string ReadAllText(string path);
    public static string[] ReadAllLines(string path);
    public static void WriteAllText(string path, string? contents);
    public static void AppendAllText(string path, string? contents);
    public static bool Exists(string? path);
    public static void Delete(string path);
}

public sealed class DirectoryInfo
{
    public string Name { get; }
    public string FullName { get; }
    public bool Exists { get; }
}

public static class Directory
{
    public static DirectoryInfo CreateDirectory(string path);
    public static bool Exists(string? path);
}

public static class Path
{
    public static string Combine(string path1, string path2);
    public static string Combine(string path1, string path2, string path3);
    public static string GetFileName(string? path);
    public static string? GetDirectoryName(string? path);
}

public class IOException : SystemException
{
    public IOException();
    public IOException(string? message);
}

public class FileNotFoundException : IOException
{
    public FileNotFoundException();
    public FileNotFoundException(string? message);
    public string? FileName { get; }
}

public class DirectoryNotFoundException : IOException
{
    public DirectoryNotFoundException();
    public DirectoryNotFoundException(string? message);
}
`,

  'System.Net': `
namespace System.Net;

public enum HttpStatusCode
{
    OK = 200,
    Created = 201,
    NoContent = 204,
    BadRequest = 400,
    Unauthorized = 401,
    Forbidden = 403,
    NotFound = 404,
    Conflict = 409,
    InternalServerError = 500,
    BadGateway = 502,
    ServiceUnavailable = 503,
    GatewayTimeout = 504
}
`,

  'System.Net.Http': `
namespace System.Net.Http;

public class HttpClient : IDisposable
{
    public HttpClient();
    public TimeSpan Timeout { get; set; }
    public Task<HttpResponseMessage> GetAsync(string? requestUri);
    public Task<string> GetStringAsync(string? requestUri);
    public void Dispose();
}

public abstract class HttpContent : IDisposable
{
    public Task<string> ReadAsStringAsync();
    public void Dispose();
}

public class HttpResponseMessage : IDisposable
{
    public HttpStatusCode StatusCode { get; }
    public bool IsSuccessStatusCode { get; }
    public string? ReasonPhrase { get; }
    public HttpContent Content { get; }
    public HttpResponseMessage EnsureSuccessStatusCode();
    public void Dispose();
}

public class HttpRequestException : Exception
{
    public HttpRequestException();
    public HttpRequestException(string? message);
    public HttpStatusCode? StatusCode { get; }
}
`,

  /* Só o que a web configura: a leitura do número escrito entre aspas. */
  'System.Text.Json': `
namespace System.Text.Json;

public sealed class JsonSerializerOptions
{
    public System.Text.Json.Serialization.JsonNumberHandling NumberHandling { get; set; }
    public bool PropertyNameCaseInsensitive { get; set; }
}

public class JsonException : Exception
{
    public JsonException();
    public JsonException(string? message);
}
`,

  'System.Text.Json.Serialization': `
namespace System.Text.Json.Serialization;

public enum JsonNumberHandling
{
    Strict = 0,
    AllowReadingFromString = 1,
    WriteAsString = 2,
    AllowNamedFloatingPointLiterals = 4
}
`,

  'System.Net.Http.Json': `
namespace System.Net.Http.Json;

public static class HttpClientJsonExtensions
{
    public static Task<TValue?> GetFromJsonAsync<TValue>(this HttpClient client, string? requestUri);
}

public static class HttpContentJsonExtensions
{
    public static Task<T?> ReadFromJsonAsync<T>(this HttpContent content);
}
`,

  'System.Collections.Generic': `
namespace System.Collections.Generic;

public interface IEnumerable<out T>
{
}

public interface IReadOnlyCollection<out T> : IEnumerable<T>
{
    int Count { get; }
}

public interface IReadOnlyList<out T> : IReadOnlyCollection<T>
{
    T this[int index] { get; }
}

public interface ICollection<T> : IEnumerable<T>
{
    int Count { get; }
    void Add(T item);
    void Clear();
    bool Contains(T item);
    bool Remove(T item);
}

public interface IList<T> : ICollection<T>
{
    T this[int index] { get; set; }
    int IndexOf(T item);
    void Insert(int index, T item);
    void RemoveAt(int index);
}

public class List<T> : IList<T>, IReadOnlyList<T>
{
    public List();
    public List(IEnumerable<T> collection);
    public List(int capacity);
    public int Count { get; }
    public T this[int index] { get; set; }
    public void Add(T item);
    public void AddRange(IEnumerable<T> collection);
    public void Clear();
    public bool Contains(T item);
    public bool Remove(T item);
    public void RemoveAt(int index);
    public int RemoveAll(Predicate<T> match);
    public void Insert(int index, T item);
    public int IndexOf(T item);
    public T? Find(Predicate<T> match);
    public List<T> FindAll(Predicate<T> match);
    public int FindIndex(Predicate<T> match);
    public bool Exists(Predicate<T> match);
    public void ForEach(Action<T> action);
    public void Sort();
    public void Sort(Comparison<T> comparison);
    public void Reverse();
    public T[] ToArray();
}

public struct KeyValuePair<TKey, TValue>
{
    public KeyValuePair(TKey key, TValue value);
    public TKey Key { get; }
    public TValue Value { get; }
}

public interface IDictionary<TKey, TValue> : ICollection<KeyValuePair<TKey, TValue>>
{
    TValue this[TKey key] { get; set; }
}

public class Dictionary<TKey, TValue> : IDictionary<TKey, TValue>, IReadOnlyCollection<KeyValuePair<TKey, TValue>>
{
    public Dictionary();
    public int Count { get; }
    public TValue this[TKey key] { get; set; }
    public ICollection<TKey> Keys { get; }
    public ICollection<TValue> Values { get; }
    public void Add(TKey key, TValue value);
    public bool TryAdd(TKey key, TValue value);
    public bool ContainsKey(TKey key);
    public bool ContainsValue(TValue value);
    public bool Remove(TKey key);
    public bool TryGetValue(TKey key, out TValue value);
    public void Clear();
    public TValue GetValueOrDefault(TKey key);
    public TValue GetValueOrDefault(TKey key, TValue defaultValue);
}

public class HashSet<T> : ICollection<T>, IReadOnlyCollection<T>
{
    public HashSet();
    public HashSet(IEnumerable<T> collection);
    public int Count { get; }
    public bool Add(T item);
    public bool Contains(T item);
    public bool Remove(T item);
    public void Clear();
    public void UnionWith(IEnumerable<T> other);
    public void IntersectWith(IEnumerable<T> other);
}

public class Queue<T> : IReadOnlyCollection<T>
{
    public Queue();
    public int Count { get; }
    public void Enqueue(T item);
    public T Dequeue();
    public T Peek();
}

public class Stack<T> : IReadOnlyCollection<T>
{
    public Stack();
    public int Count { get; }
    public void Push(T item);
    public T Pop();
    public T Peek();
}

public class KeyNotFoundException : SystemException
{
    public KeyNotFoundException();
    public KeyNotFoundException(string? message);
}
`,

  'System.Linq': `
namespace System.Linq;

public interface IOrderedEnumerable<out TElement> : IEnumerable<TElement>
{
}

/* A consulta que ainda não rodou: o EF Core a traduz para SQL. Os métodos do
   Queryable recebem Func aqui, e não Expression<Func<...>>: o simulador lê a
   lambda escrita, que é o que a árvore de expressão guardaria. */
public interface IQueryable<out T> : IEnumerable<T>
{
}

public interface IOrderedQueryable<out T> : IQueryable<T>
{
}

public static class Queryable
{
    public static IQueryable<TSource> Where<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static IQueryable<TResult> Select<TSource, TResult>(this IQueryable<TSource> source, Func<TSource, TResult> selector);
    public static IOrderedQueryable<TSource> OrderBy<TSource, TKey>(this IQueryable<TSource> source, Func<TSource, TKey> keySelector);
    public static IOrderedQueryable<TSource> OrderByDescending<TSource, TKey>(this IQueryable<TSource> source, Func<TSource, TKey> keySelector);
    public static IOrderedQueryable<TSource> ThenBy<TSource, TKey>(this IOrderedQueryable<TSource> source, Func<TSource, TKey> keySelector);
    public static IOrderedQueryable<TSource> ThenByDescending<TSource, TKey>(this IOrderedQueryable<TSource> source, Func<TSource, TKey> keySelector);
    public static IQueryable<TSource> Skip<TSource>(this IQueryable<TSource> source, int count);
    public static IQueryable<TSource> Take<TSource>(this IQueryable<TSource> source, int count);
    public static TSource First<TSource>(this IQueryable<TSource> source);
    public static TSource First<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static TSource? FirstOrDefault<TSource>(this IQueryable<TSource> source);
    public static TSource? FirstOrDefault<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static TSource Single<TSource>(this IQueryable<TSource> source);
    public static TSource Single<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static TSource? SingleOrDefault<TSource>(this IQueryable<TSource> source);
    public static TSource? SingleOrDefault<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static bool Any<TSource>(this IQueryable<TSource> source);
    public static bool Any<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static bool All<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static int Count<TSource>(this IQueryable<TSource> source);
    public static int Count<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static int Sum<TSource>(this IQueryable<TSource> source, Func<TSource, int> selector);
    public static double Sum<TSource>(this IQueryable<TSource> source, Func<TSource, double> selector);
    public static long Sum<TSource>(this IQueryable<TSource> source, Func<TSource, long> selector);
    public static decimal Sum<TSource>(this IQueryable<TSource> source, Func<TSource, decimal> selector);
    public static int? Sum<TSource>(this IQueryable<TSource> source, Func<TSource, int?> selector);
    public static double? Sum<TSource>(this IQueryable<TSource> source, Func<TSource, double?> selector);
    public static decimal? Sum<TSource>(this IQueryable<TSource> source, Func<TSource, decimal?> selector);
    public static double Average<TSource>(this IQueryable<TSource> source, Func<TSource, int> selector);
    public static double Average<TSource>(this IQueryable<TSource> source, Func<TSource, double> selector);
    public static double Average<TSource>(this IQueryable<TSource> source, Func<TSource, long> selector);
    public static decimal Average<TSource>(this IQueryable<TSource> source, Func<TSource, decimal> selector);
    public static TResult? Max<TSource, TResult>(this IQueryable<TSource> source, Func<TSource, TResult> selector);
    public static TResult? Min<TSource, TResult>(this IQueryable<TSource> source, Func<TSource, TResult> selector);
}

public interface IGrouping<out TKey, out TElement> : IEnumerable<TElement>
{
    TKey Key { get; }
}

public static class Enumerable
{
    public static IEnumerable<TSource> Where<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static IEnumerable<TResult> Select<TSource, TResult>(this IEnumerable<TSource> source, Func<TSource, TResult> selector);
    public static IEnumerable<TResult> SelectMany<TSource, TResult>(this IEnumerable<TSource> source, Func<TSource, IEnumerable<TResult>> selector);
    public static IOrderedEnumerable<TSource> OrderBy<TSource, TKey>(this IEnumerable<TSource> source, Func<TSource, TKey> keySelector);
    public static IOrderedEnumerable<TSource> OrderByDescending<TSource, TKey>(this IEnumerable<TSource> source, Func<TSource, TKey> keySelector);
    public static IOrderedEnumerable<TSource> ThenBy<TSource, TKey>(this IOrderedEnumerable<TSource> source, Func<TSource, TKey> keySelector);
    public static IOrderedEnumerable<TSource> ThenByDescending<TSource, TKey>(this IOrderedEnumerable<TSource> source, Func<TSource, TKey> keySelector);
    public static IEnumerable<IGrouping<TKey, TSource>> GroupBy<TSource, TKey>(this IEnumerable<TSource> source, Func<TSource, TKey> keySelector);
    public static List<TSource> ToList<TSource>(this IEnumerable<TSource> source);
    public static TSource[] ToArray<TSource>(this IEnumerable<TSource> source);
    public static Dictionary<TKey, TSource> ToDictionary<TSource, TKey>(this IEnumerable<TSource> source, Func<TSource, TKey> keySelector);
    public static HashSet<TSource> ToHashSet<TSource>(this IEnumerable<TSource> source);
    public static TSource First<TSource>(this IEnumerable<TSource> source);
    public static TSource First<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static TSource? FirstOrDefault<TSource>(this IEnumerable<TSource> source);
    public static TSource? FirstOrDefault<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static TSource Last<TSource>(this IEnumerable<TSource> source);
    public static TSource? LastOrDefault<TSource>(this IEnumerable<TSource> source);
    public static TSource Single<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static TSource? SingleOrDefault<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static bool Any<TSource>(this IEnumerable<TSource> source);
    public static bool Any<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static bool All<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static bool Contains<TSource>(this IEnumerable<TSource> source, TSource value);
    public static int Count<TSource>(this IEnumerable<TSource> source);
    public static int Count<TSource>(this IEnumerable<TSource> source, Func<TSource, bool> predicate);
    public static int Sum(this IEnumerable<int> source);
    public static double Sum(this IEnumerable<double> source);
    public static decimal Sum(this IEnumerable<decimal> source);
    public static int Sum<TSource>(this IEnumerable<TSource> source, Func<TSource, int> selector);
    public static double Sum<TSource>(this IEnumerable<TSource> source, Func<TSource, double> selector);
    public static decimal Sum<TSource>(this IEnumerable<TSource> source, Func<TSource, decimal> selector);
    public static double Average(this IEnumerable<int> source);
    public static double Average(this IEnumerable<double> source);
    public static decimal Average(this IEnumerable<decimal> source);
    public static double Average<TSource>(this IEnumerable<TSource> source, Func<TSource, int> selector);
    public static double Average<TSource>(this IEnumerable<TSource> source, Func<TSource, double> selector);
    public static decimal Average<TSource>(this IEnumerable<TSource> source, Func<TSource, decimal> selector);
    public static int Max(this IEnumerable<int> source);
    public static double Max(this IEnumerable<double> source);
    public static decimal Max(this IEnumerable<decimal> source);
    public static int Max<TSource>(this IEnumerable<TSource> source, Func<TSource, int> selector);
    public static double Max<TSource>(this IEnumerable<TSource> source, Func<TSource, double> selector);
    public static decimal Max<TSource>(this IEnumerable<TSource> source, Func<TSource, decimal> selector);
    public static TResult? Max<TSource, TResult>(this IEnumerable<TSource> source, Func<TSource, TResult> selector);
    public static int Min(this IEnumerable<int> source);
    public static double Min(this IEnumerable<double> source);
    public static decimal Min(this IEnumerable<decimal> source);
    public static int Min<TSource>(this IEnumerable<TSource> source, Func<TSource, int> selector);
    public static double Min<TSource>(this IEnumerable<TSource> source, Func<TSource, double> selector);
    public static decimal Min<TSource>(this IEnumerable<TSource> source, Func<TSource, decimal> selector);
    public static TResult? Min<TSource, TResult>(this IEnumerable<TSource> source, Func<TSource, TResult> selector);
    public static IEnumerable<TSource> Distinct<TSource>(this IEnumerable<TSource> source);
    public static IEnumerable<TSource> Take<TSource>(this IEnumerable<TSource> source, int count);
    public static IEnumerable<TSource> Skip<TSource>(this IEnumerable<TSource> source, int count);
    public static IEnumerable<TSource> Reverse<TSource>(this IEnumerable<TSource> source);
    public static IEnumerable<TSource> Concat<TSource>(this IEnumerable<TSource> first, IEnumerable<TSource> second);
    public static IEnumerable<int> Range(int start, int count);
    public static IEnumerable<TResult> Empty<TResult>();
}
`,

  'System.Threading.Tasks': `
namespace System.Threading.Tasks;

/* O \`Task\` e o \`Task<TResult>\` são um tipo só aqui: o mesmo nome com e
   sem argumento. Dois tipos com o mesmo nome se registrariam um por cima do
   outro, e o de baixo viraria mãe de si mesmo. */
public class Task<TResult>
{
    public static Task CompletedTask { get; }
    public static Task Delay(int millisecondsDelay);
    public static Task<T> FromResult<T>(T result);
    public static Task WhenAll(params Task[] tasks);
    public bool IsCompleted { get; }
    public void Wait();
    public TResult Result { get; }
}
`,

  'System.Text': `
namespace System.Text;

public sealed class StringBuilder
{
    public StringBuilder();
    public StringBuilder(string? value);
    public int Length { get; }
    public StringBuilder Append(object? value);
    public StringBuilder AppendLine();
    public StringBuilder AppendLine(string? value);
    public StringBuilder Clear();
    public StringBuilder Insert(int index, string? value);
    public override string ToString();
}
`,
};

/**
 * O que o projeto de console do `dotnet new` importa sozinho
 * (`<ImplicitUsings>enable</ImplicitUsings>`): é por isso que `Console`,
 * `List` e `Where` aparecem sem nenhum `using` no `Program.cs`.
 */
export const USINGS_IMPLICITOS_DE_CONSOLE = [
  'System', 'System.Collections.Generic', 'System.IO', 'System.Linq', 'System.Net.Http', 'System.Threading',
  'System.Threading.Tasks',
];

/** Os tipos predefinidos e o nome do .NET com que a biblioteca os declara. */
export const PREDEFINIDO_NA_BIBLIOTECA: Record<string, string> = {
  int: 'Int32', long: 'Int64', double: 'Double', float: 'Single', decimal: 'Decimal', bool: 'Boolean', char: 'Char',
  string: 'String', object: 'Object',
};
