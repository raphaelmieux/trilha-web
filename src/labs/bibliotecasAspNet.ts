/**
 * O pedaço do ASP.NET Core que a CC-BE002 usa, escrito como declaração C#.
 *
 * É a mesma decisão de `bibliotecasCsharp.ts`: o analisador lê as
 * assinaturas como lê o programa de quem estuda, e a mensagem de um
 * argumento a mais no `MapGet` sai igual à do `dotnet build`. Os corpos
 * moram em `aspnetSimulado.ts`, porque são o servidor: guardar a rota,
 * montar o serviço, responder ao pedido.
 *
 * O `MapGet` é método de extensão de `IEndpointRouteBuilder`, como no .NET,
 * e não método do `WebApplication`: é o que deixa a mesma rota ser mapeada
 * num grupo (`MapGroup`) ou numa função que recebe as rotas por parâmetro.
 *
 * Os `Results` devolvem `IResult`, e não os tipos de `TypedResults`: é o que
 * o `Results.Ok(x)` de verdade devolve, e é por isso que os dois lados de um
 * `?:` com `Results.Ok` e `Results.NotFound` se juntam sem molde.
 */
export const BIBLIOTECAS_ASPNET: Record<string, string> = {
  'Microsoft.AspNetCore.Builder': `
namespace Microsoft.AspNetCore.Builder;

public sealed class WebApplication : IEndpointRouteBuilder, IDisposable
{
    public static WebApplicationBuilder CreateBuilder();
    public static WebApplicationBuilder CreateBuilder(string[] args);
    public static WebApplication Create(string[]? args = null);
    public IServiceProvider Services { get; }
    public IConfiguration Configuration { get; }
    public IWebHostEnvironment Environment { get; }
    public ILogger Logger { get; }
    public void Run(string? url = null);
    public Task RunAsync(string? url = null);
    public void Dispose();
}

public sealed class WebApplicationBuilder
{
    public IServiceCollection Services { get; }
    public ConfigurationManager Configuration { get; }
    public IWebHostEnvironment Environment { get; }
    public WebApplication Build();
}

public sealed class RouteHandlerBuilder
{
    public RouteHandlerBuilder WithName(string endpointName);
}

public static class EndpointRouteBuilderExtensions
{
    public static RouteHandlerBuilder MapGet(this IEndpointRouteBuilder endpoints, string pattern, Delegate handler);
    public static RouteHandlerBuilder MapPost(this IEndpointRouteBuilder endpoints, string pattern, Delegate handler);
    public static RouteHandlerBuilder MapPut(this IEndpointRouteBuilder endpoints, string pattern, Delegate handler);
    public static RouteHandlerBuilder MapDelete(this IEndpointRouteBuilder endpoints, string pattern, Delegate handler);
    public static RouteHandlerBuilder MapPatch(this IEndpointRouteBuilder endpoints, string pattern, Delegate handler);
    public static RouteGroupBuilder MapGroup(this IEndpointRouteBuilder endpoints, string prefix);
}
`,

  'Microsoft.AspNetCore.Routing': `
namespace Microsoft.AspNetCore.Routing;

public interface IEndpointRouteBuilder
{
    IServiceProvider ServiceProvider { get; }
}

public sealed class RouteGroupBuilder : IEndpointRouteBuilder
{
    public IServiceProvider ServiceProvider { get; }
}
`,

  'Microsoft.AspNetCore.Http': `
namespace Microsoft.AspNetCore.Http;

public interface IResult
{
}

public abstract class HttpContext
{
}

public static class Results
{
    public static IResult Ok(object? value = null);
    public static IResult Created(string? uri, object? value);
    public static IResult Accepted(string? uri = null, object? value = null);
    public static IResult NoContent();
    public static IResult BadRequest(object? error = null);
    public static IResult NotFound(object? value = null);
    public static IResult Conflict(object? error = null);
    public static IResult UnprocessableEntity(object? error = null);
    public static IResult Unauthorized();
    public static IResult Json(object? data);
    public static IResult Text(string? content, string? contentType = null);
    public static IResult Content(string? content, string? contentType = null);
    public static IResult StatusCode(int statusCode);
    public static IResult Problem(string? detail = null, string? instance = null, int? statusCode = null, string? title = null);
    public static IResult Redirect(string url);
}

public static class StatusCodes
{
    public const int Status200OK = 200;
    public const int Status201Created = 201;
    public const int Status204NoContent = 204;
    public const int Status400BadRequest = 400;
    public const int Status401Unauthorized = 401;
    public const int Status404NotFound = 404;
    public const int Status409Conflict = 409;
    public const int Status422UnprocessableEntity = 422;
    public const int Status500InternalServerError = 500;
}
`,

  'Microsoft.AspNetCore.Hosting': `
namespace Microsoft.AspNetCore.Hosting;

public interface IWebHostEnvironment
{
    string EnvironmentName { get; }
    string ApplicationName { get; }
    string ContentRootPath { get; }
}
`,

  'Microsoft.Extensions.Hosting': `
namespace Microsoft.Extensions.Hosting;

public static class HostEnvironmentEnvExtensions
{
    public static bool IsDevelopment(this IWebHostEnvironment hostEnvironment);
    public static bool IsProduction(this IWebHostEnvironment hostEnvironment);
    public static bool IsEnvironment(this IWebHostEnvironment hostEnvironment, string environmentName);
}
`,

  'Microsoft.Extensions.Configuration': `
namespace Microsoft.Extensions.Configuration;

public interface IConfiguration
{
    string? this[string key] { get; set; }
}

public sealed class ConfigurationManager : IConfiguration
{
    public string? this[string key] { get; set; }
}

public static class ConfigurationExtensions
{
    public static string? GetConnectionString(this IConfiguration configuration, string name);
}
`,

  'Microsoft.Extensions.DependencyInjection': `
namespace Microsoft.Extensions.DependencyInjection;

public interface IServiceCollection
{
    int Count { get; }
}

public interface IServiceScope : IDisposable
{
    IServiceProvider ServiceProvider { get; }
}

public static class ServiceCollectionServiceExtensions
{
    public static IServiceCollection AddSingleton<TService, TImplementation>(this IServiceCollection services) where TService : class where TImplementation : class, TService;
    public static IServiceCollection AddSingleton<TService>(this IServiceCollection services) where TService : class;
    public static IServiceCollection AddSingleton<TService>(this IServiceCollection services, TService implementationInstance) where TService : class;
    public static IServiceCollection AddScoped<TService, TImplementation>(this IServiceCollection services) where TService : class where TImplementation : class, TService;
    public static IServiceCollection AddScoped<TService>(this IServiceCollection services) where TService : class;
    public static IServiceCollection AddTransient<TService, TImplementation>(this IServiceCollection services) where TService : class where TImplementation : class, TService;
    public static IServiceCollection AddTransient<TService>(this IServiceCollection services) where TService : class;
}

public static class ServiceProviderServiceExtensions
{
    public static T GetRequiredService<T>(this IServiceProvider provider) where T : notnull;
    public static T? GetService<T>(this IServiceProvider provider);
    public static IServiceScope CreateScope(this IServiceProvider provider);
}
`,

  'Microsoft.EntityFrameworkCore': `
namespace Microsoft.EntityFrameworkCore;

public class DbContext : IDisposable
{
    public DbContext(DbContextOptions options);
    protected DbContext();
    public DatabaseFacade Database { get; }
    public virtual int SaveChanges();
    public virtual Task<int> SaveChangesAsync();
    public virtual DbSet<TEntity> Set<TEntity>() where TEntity : class;
    protected virtual void OnConfiguring(DbContextOptionsBuilder optionsBuilder);
    public virtual void Dispose();
}

public abstract class DbContextOptions
{
}

public class DbContextOptions<TContext> : DbContextOptions where TContext : DbContext
{
}

public class DbContextOptionsBuilder
{
}

public abstract class DbSet<TEntity> : IQueryable<TEntity> where TEntity : class
{
    public virtual void Add(TEntity entity);
    public virtual void AddRange(params TEntity[] entities);
    public virtual void Remove(TEntity entity);
    public virtual void Update(TEntity entity);
    public virtual TEntity? Find(params object?[] keyValues);
    public virtual Task<TEntity?> FindAsync(params object?[] keyValues);
}

public class DatabaseFacade
{
    public virtual bool EnsureCreated();
    public virtual bool EnsureDeleted();
}

public static class SqliteDbContextOptionsBuilderExtensions
{
    public static DbContextOptionsBuilder UseSqlite(this DbContextOptionsBuilder optionsBuilder, string? connectionString);
}

public static class EntityFrameworkQueryableExtensions
{
    public static IQueryable<TEntity> AsNoTracking<TEntity>(this IQueryable<TEntity> source) where TEntity : class;
    public static Task<List<TSource>> ToListAsync<TSource>(this IQueryable<TSource> source);
    public static Task<TSource[]> ToArrayAsync<TSource>(this IQueryable<TSource> source);
    public static Task<TSource?> FirstOrDefaultAsync<TSource>(this IQueryable<TSource> source);
    public static Task<TSource?> FirstOrDefaultAsync<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static Task<TSource?> SingleOrDefaultAsync<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static Task<bool> AnyAsync<TSource>(this IQueryable<TSource> source);
    public static Task<bool> AnyAsync<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
    public static Task<int> CountAsync<TSource>(this IQueryable<TSource> source);
    public static Task<int> CountAsync<TSource>(this IQueryable<TSource> source, Func<TSource, bool> predicate);
}

public class DbUpdateException : Exception
{
    public DbUpdateException(string message);
}

public class DbUpdateConcurrencyException : DbUpdateException
{
    public DbUpdateConcurrencyException(string message);
}
`,

  'Microsoft.Data.Sqlite': `
namespace Microsoft.Data.Sqlite;

public class SqliteException : Exception
{
    public SqliteException(string? message, int errorCode);
    public int SqliteErrorCode { get; }
}
`,

  'Microsoft.Extensions.DependencyInjection.EntityFramework': `
namespace Microsoft.Extensions.DependencyInjection;

public static class EntityFrameworkServiceCollectionExtensions
{
    public static IServiceCollection AddDbContext<TContext>(this IServiceCollection serviceCollection, Action<DbContextOptionsBuilder>? optionsAction = null) where TContext : DbContext;
}
`,

  'Microsoft.Extensions.Logging': `
namespace Microsoft.Extensions.Logging;

public interface ILogger
{
}

public interface ILogger<out TCategoryName> : ILogger
{
}

public static class LoggerExtensions
{
    public static void LogInformation(this ILogger logger, string? message, params object?[] args);
    public static void LogWarning(this ILogger logger, string? message, params object?[] args);
    public static void LogError(this ILogger logger, string? message, params object?[] args);
}
`,
};

/**
 * O que o projeto web do `dotnet new web` importa sozinho
 * (`Microsoft.NET.Sdk.Web` com `<ImplicitUsings>enable</ImplicitUsings>`):
 * é por isso que `WebApplication`, `Results` e `AddScoped` aparecem no
 * `Program.cs` sem nenhum `using`.
 */
export const USINGS_IMPLICITOS_DA_WEB = [
  'System', 'System.Collections.Generic', 'System.IO', 'System.Linq', 'System.Net.Http', 'System.Net.Http.Json',
  'System.Threading', 'System.Threading.Tasks', 'Microsoft.AspNetCore.Builder', 'Microsoft.AspNetCore.Hosting',
  'Microsoft.AspNetCore.Http', 'Microsoft.AspNetCore.Routing', 'Microsoft.Extensions.Configuration',
  'Microsoft.Extensions.DependencyInjection', 'Microsoft.Extensions.Hosting', 'Microsoft.Extensions.Logging',
];
