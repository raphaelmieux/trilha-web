import type { InfoDeTipo, MetodoInfo } from './csharpAnalisador';
import type { ModoDaRede } from './redeExterna';
import { type Tipo, DYN, nom, semAnul, descrever } from './csharpTipos';
import { Executor, Falha, ExcecaoCs, SemFim, Ouvindo, Objeto, Funcao, Tarefa, Colecao, EnumValor, type Valor } from './csharpExecucao';
import type { Nativo } from './csharpNativos';
import { compilarCsharp, ordenarProblemas, problemaNoTerminal, type PastaCs, type Leitura } from './csharpSimulado';
import { BIBLIOTECAS_ASPNET, USINGS_IMPLICITOS_DA_WEB } from './bibliotecasAspNet';
import { paraJson, deJson, textoJson, ErroDoLeitor, ErroDeConversao, CicloNoJson, Falha as FalhaDoJson } from './jsonDoDotnet';
import { lerMolde, casar, compararEspecificidade, RotaInvalida, type MoldeDeRota } from './rotasDoAspNet';
import type { PedidoHttp, RespostaHttp, RotaRegistrada } from './servidorSimulado';
import type { FalhaDoPedido } from './nodeSimulado';
import { Car, Dec, lerInteiro } from './csharpValores';
import { EfCore } from './efCoreSimulado';
import type { Bancos, MotorSqlJs } from './sqliteNoNode';

/**
 * O `dotnet run` de um projeto web: o Kestrel, o roteamento, a injeção de
 * dependência e a resposta — o pedaço do ASP.NET Core que a CC-BE002 usa.
 *
 * ── O processo não acaba ─────────────────────────────────────────────────
 * O programa roda de cima para baixo, como o de console, até o `app.Run()`.
 * Ali ele para de descer (`Ouvindo`) e fica de pé: as lambdas que as rotas
 * guardaram continuam enxergando as variáveis do topo — a lista de membros
 * na memória —, e cada pedido do cliente de testes é uma chamada a uma delas.
 * É o que faz o POST aparecer no GET seguinte, e sumir quando o servidor é
 * parado e subido de novo.
 *
 * ── Quem responde é a rota mais específica ───────────────────────────────
 * `rotasDoAspNet.ts`. O caminho que casa com uma rota de outro método é 405,
 * com o `Allow` que diz quais servem; o que não casa com nenhuma é 404.
 *
 * ── O parâmetro diz de onde vem ──────────────────────────────────────────
 * É a regra do `RequestDelegateFactory`, na ordem dele: o nome que está na
 * rota vem da rota; o tipo simples (texto, número, data) vem da busca; o
 * tipo registrado como serviço vem do contêiner; o resto vem do corpo, em
 * JSON. E o GET não tem corpo: um parâmetro de tipo que ninguém registrou
 * num GET é o erro que todo mundo encontra ao esquecer o `AddScoped` —
 * "Body was inferred but the method does not allow inferred body
 * parameters", na primeira requisição.
 *
 * ── O que volta ──────────────────────────────────────────────────────────
 * Texto vai como `text/plain`; `IResult` diz o próprio código; o resto vai
 * em JSON (`jsonDoDotnet.ts`). Sem nada para devolver, 200 vazio.
 *
 * ── O erro, no ambiente de desenvolvimento ───────────────────────────────
 * O `dotnet run` lê o `launchSettings.json` e sobe em `Development`, onde a
 * exceção que ninguém tratou volta ao cliente como texto, com o tipo, a
 * mensagem e a linha do `Program.cs`, e sai também no terminal. A pilha
 * traz os quadros do programa e não os de dentro do ASP.NET — os nomes que o
 * compilador dá às lambdas (`<>c.<<Main>$>b__0_6`) são numerados pela ordem
 * das lambdas que não capturam nada, e aqui pela ordem das rotas.
 *
 * ── A injeção de dependência ─────────────────────────────────────────────
 * O contêiner é o do .NET na parte que a lição mostra: o tempo de vida
 * (`Singleton` um só, `Scoped` um por pedido, `Transient` um por pedido de
 * cada vez), o construtor escolhido pelo maior que dá para montar, e a
 * conferência que o `Development` faz no `Build()`: serviço que depende de
 * quem ninguém registrou, e singleton que guarda um scoped.
 */

export interface OpcoesDoAspNet {
  /** `Development` é o que o `dotnet run` usa, pelo `launchSettings.json`. */
  ambiente?: 'Development' | 'Production';
  /** O endereço em que o Kestrel ouve: `http://localhost:5000`. */
  url?: string;
  /** A pasta do projeto, que é o `Content root path`. */
  pasta?: string;
  agora?: () => number;
  entrada?: string[];
  /** O limite de passos de cada pedido e da subida. */
  passos?: number;
  /** O SQLite do EF Core, e os arquivos de banco da pasta: o que o programa grava fica aqui. */
  sqlite?: MotorSqlJs;
  bancos?: Bancos;
  /** Os arquivos que o programa lê e escreve pelo `System.IO` — o log. */
  disco?: Record<string, string>;
  /** As variáveis de ambiente do processo: o `IConfiguration` as lê por cima de tudo. */
  env?: Record<string, string>;
  /** O que o `dotnet user-secrets set` guardou, fora do projeto: vale no `Development`. */
  segredos?: Record<string, string>;
  /** Como a internet está para o `HttpClient`. */
  rede?: ModoDaRede;
}

export interface EstadoDoAspNet {
  /** O terminal: os avisos do compilador, o log do Kestrel e o que o programa escreveu. */
  saida: string;
  /** O erro que derrubou o processo, ou que não deixou compilar. */
  erro: string | null;
  semFim: boolean;
  avisos: string[];
  /** Os erros de compilação: com eles, nada roda. */
  compilou: boolean;
  portas: number[];
  rotas: RotaRegistrada[];
  vivo: boolean;
  bancos: Bancos;
  /** O disco depois do que o programa escreveu. */
  disco: Record<string, string>;
}

export interface ProcessoAspNet {
  estado(): EstadoDoAspNet;
  pedir(p: PedidoHttp): RespostaHttp | FalhaDoPedido;
  /** O Ctrl+C. */
  parar(): void;
  leitura: Leitura;
}

/* ────────────────────────────────────────────────────────────────────────
   O que o programa monta
   ──────────────────────────────────────────────────────────────────────── */

type Vida = 'Singleton' | 'Scoped' | 'Transient';

/** A resposta enquanto passa pelos middlewares. */
interface EstadoDaResposta {
  status: number;
  tipo: string | null;
  corpo: string;
  /** Um middleware escreveu no corpo: a resposta é a dele. */
  escrita: boolean;
  /** O que a rota respondeu, quando ela chegou a responder. */
  pronta: RespostaHttp | null;
}

interface Descritor {
  servico: string;
  /** O nome como o .NET o escreve na mensagem: `Clube.IRepositorio`. */
  nomeDoServico: string;
  vida: Vida;
  impl?: InfoDeTipo;
  instancia?: Valor;
  /** O serviço que o próprio ASP.NET monta: as opções do `AddDbContext`. */
  fabrica?: () => Valor;
}

interface Rota {
  metodo: string;
  molde: MoldeDeRota;
  f: Funcao;
  /** A ordem entre as lambdas das rotas, para o nome do quadro da pilha. */
  ordem: number;
}

interface Escopo {
  instancias: Map<Descritor, Valor>;
  descartaveis: Valor[];
  raiz: boolean;
}

/** O resultado de `Results.Ok(...)` e companhia: o que ele escreve quando o pedido acaba. */
interface Resultado {
  status: number;
  valor?: Valor;
  temValor: boolean;
  location?: string;
  tipoDoConteudo?: string;
  texto?: string;
  problema?: { detail?: Valor; title?: Valor; instance?: Valor };
}

const REASON: Record<number, string> = {
  200: 'OK', 201: 'Created', 202: 'Accepted', 204: 'No Content', 301: 'Moved Permanently', 302: 'Found', 400: 'Bad Request',
  401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed', 409: 'Conflict', 415: 'Unsupported Media Type',
  418: "I'm a teapot", 422: 'Unprocessable Entity', 500: 'Internal Server Error', 503: 'Service Unavailable',
};

const TITULO_DO_PROBLEMA: Record<number, [string, string]> = {
  400: ['https://tools.ietf.org/html/rfc9110#section-15.5.1', 'Bad Request'],
  404: ['https://tools.ietf.org/html/rfc9110#section-15.5.5', 'Not Found'],
  409: ['https://tools.ietf.org/html/rfc9110#section-15.5.10', 'Conflict'],
  422: ['https://tools.ietf.org/html/rfc9110#section-15.5.21', 'Unprocessable Entity'],
  500: ['https://tools.ietf.org/html/rfc9110#section-15.6.1', 'An error occurred while processing your request.'],
};

/** Os cabeçalhos do pedido na ordem em que o Kestrel os enumera: os conhecidos numa ordem fixa, o `Content-Length` por último. */
const ORDEM_DOS_CABECALHOS = [
  'accept', 'connection', 'host', 'user-agent', 'accept-charset', 'accept-encoding', 'accept-language', 'authorization',
  'cache-control', 'content-type', 'cookie', 'date', 'expect', 'from', 'if-match', 'if-modified-since', 'if-none-match',
  'origin', 'pragma', 'range', 'referer', 'te', 'upgrade', 'via', 'warning',
];

const SEM_CORPO = new Set(['GET', 'DELETE', 'HEAD', 'OPTIONS', 'TRACE', 'CONNECT']);

const SIMPLES = new Set(['string', 'int', 'long', 'short', 'byte', 'double', 'float', 'decimal', 'bool', 'char', 'DateTime', 'uint', 'ulong']);

function bytesUtf8(s: string): number { return new TextEncoder().encode(s).length; }

function dataHttp(ms: number): string {
  /* O relógio do simulador é o de parede de Brasília; o cabeçalho é em GMT. */
  return new Date(ms + 3 * 3600_000).toUTCString();
}

/** O log do console indenta toda linha da mensagem, as vazias também. */
function indentar(s: string, n: number): string {
  const p = ' '.repeat(n);
  return s.split('\n').map(l => p + l).join('\n');
}

/**
 * Os dois arquivos de configuração que o `dotnet new web` escreve. É por
 * eles que o log do ASP.NET fica em `Warning`: sem eles, cada pedido
 * escreveria quatro linhas no terminal.
 */
export const CONFIGURACAO_DO_MODELO: Record<string, string> = {
  'appsettings.json': '{\n  "Logging": {\n    "LogLevel": {\n      "Default": "Information",\n      "Microsoft.AspNetCore": "Warning"\n    }\n  },\n  "AllowedHosts": "*"\n}\n',
  'appsettings.Development.json': '{\n  "Logging": {\n    "LogLevel": {\n      "Default": "Information",\n      "Microsoft.AspNetCore": "Warning"\n    }\n  }\n}\n',
};

/** O `appsettings.json` achatado em chaves com dois-pontos, como o `IConfiguration` as lê. */
function lerConfiguracao(pasta: PastaCs, ambiente: string): Map<string, string> {
  const r = new Map<string, string>();
  const achatar = (v: unknown, prefixo: string) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const [k, x] of Object.entries(v as Record<string, unknown>)) achatar(x, prefixo ? `${prefixo}:${k}` : k);
    } else if (Array.isArray(v)) v.forEach((x, i) => achatar(x, `${prefixo}:${i}`));
    else if (v !== null && v !== undefined) r.set(prefixo.toLowerCase(), typeof v === 'boolean' ? (v ? 'True' : 'False') : String(v));
  };
  for (const nome of ['appsettings.json', `appsettings.${ambiente}.json`]) {
    const t = pasta[nome];
    if (!t) continue;
    try { achatar(JSON.parse(t), ''); } catch { /* o .NET reclamaria na subida; aqui o arquivo é ignorado */ }
  }
  return r;
}

/* ────────────────────────────────────────────────────────────────────────
   O servidor
   ──────────────────────────────────────────────────────────────────────── */

class Servidor {
  ex: Executor;
  ambiente: string;
  url: string;
  pasta: string;
  config: Map<string, string>;
  descritores: Descritor[] = [];
  rotas: Rota[] = [];
  raiz: Escopo = { instancias: new Map(), descartaveis: [], raiz: true };
  /** O valor do C# de cada peça do ASP.NET, com o que a peça guarda. */
  pecas = new WeakMap<Objeto, { k: string; escopo?: Escopo; prefixo?: string; resultado?: Resultado; categoria?: string; [x: string]: unknown }>();
  bancos: Bancos;
  ef: EfCore;
  construido = false;
  ouvindo = false;
  caiu = false;
  semFim = false;
  erro: string | null = null;
  /** O erro de montar as rotas, que vale para todo pedido: o ASP.NET as monta no primeiro. */
  erroDasRotas: string | null = null;
  rotasMontadas = false;
  limite: number;
  /** Os middlewares do app.Use, na ordem em que foram escritos. */
  middlewares: Funcao[] = [];
  dentroDoMeio = false;
  /** O texto que o ASP.NET escreve para cada exceção que ele mesmo lança no pedido. */
  textoDoErro = new WeakMap<Objeto, { status: number; texto: string }>();
  /** O ConfigureHttpJsonOptions com NumberHandling.Strict: "10" não vira 10. */
  numeroEstrito = false;

  constructor(public leitura: Leitura, public fontes: PastaCs, opcoes: OpcoesDoAspNet) {
    this.ambiente = opcoes.ambiente ?? 'Development';
    this.url = opcoes.url ?? 'http://localhost:5000';
    this.pasta = opcoes.pasta ?? '/home/desbravador/Clube';
    this.config = lerConfiguracao(fontes, this.ambiente);
    /* A ordem do ASP.NET: o appsettings, os segredos do usuário no
       Development, e as variáveis de ambiente por cima de tudo — o __ do nome
       vira os dois-pontos da seção. */
    if (this.ambiente === 'Development') for (const [k, v] of Object.entries(opcoes.segredos ?? {})) this.config.set(k.toLowerCase(), v);
    for (const [k, v] of Object.entries(opcoes.env ?? {})) this.config.set(k.replace(/__/g, ':').toLowerCase(), v);
    this.limite = opcoes.passos ?? 2_000_000;
    this.bancos = opcoes.bancos ?? {};
    const nativos: Record<string, Nativo> = {};
    this.ex = new Executor(leitura.analise!, leitura.arquivos, {
      entrada: opcoes.entrada, agora: opcoes.agora, pasta: this.pasta, passos: this.limite, nativos,
      disco: opcoes.disco, env: opcoes.env, rede: opcoes.rede,
    });
    this.ef = new EfCore({
      ex: this.ex, bancos: this.bancos, sqlite: opcoes.sqlite,
      log: (n, c, t) => this.log(n, c, t),
      permite: (c, n) => this.permite(c, n),
      peca: (k, tipo, extra) => this.peca(k, tipo, extra as Partial<{ escopo: Escopo }>),
      pecaDe: v => (v instanceof Objeto ? this.pecas.get(v) : undefined),
    });
    Object.assign(nativos, this.nativos(), this.ef.nativos());
  }

  /**
   * O nível do log que a configuração deixa sair: a chave mais comprida de
   * `Logging:LogLevel` que é começo da categoria, ou o `Default`.
   */
  permite(categoria: string, nivel: 'info' | 'warn' | 'fail'): boolean {
    const ordem = ['trace', 'debug', 'information', 'warning', 'error', 'critical', 'none'];
    let melhor = '';
    let valor = this.config.get('logging:loglevel:default') ?? 'Information';
    for (const [k, v] of this.config) {
      if (!k.startsWith('logging:loglevel:')) continue;
      const c = k.slice('logging:loglevel:'.length);
      if (c === 'default') continue;
      if ((categoria.toLowerCase() === c || categoria.toLowerCase().startsWith(`${c}.`)) && c.length > melhor.length) { melhor = c; valor = v; }
    }
    const minimo = ordem.indexOf(valor.toLowerCase());
    const pedido = ordem.indexOf(nivel === 'info' ? 'information' : nivel === 'warn' ? 'warning' : 'error');
    return pedido >= (minimo < 0 ? 2 : minimo);
  }

  get dev(): boolean { return this.ambiente === 'Development'; }

  agora(): number { return this.ex.agora(); }

  log(nivel: 'info' | 'warn' | 'fail', categoria: string, texto: string): void {
    if (!this.permite(categoria.replace(/\[\d+\]$/, ''), nivel)) return;
    this.ex.escrever(`${nivel}: ${categoria}\n${indentar(texto, 6)}\n`);
  }

  peca(k: string, tipo: string, extra: Partial<{ escopo: Escopo; prefixo: string; resultado: Resultado; categoria: string; [x: string]: unknown }> = {}): Objeto {
    const o = new Objeto(this.ex.tipoDaBiblioteca(tipo));
    this.pecas.set(o, { k, ...extra });
    return o;
  }

  /* ── A subida ── */

  subir(): void {
    try {
      this.ex.rodarPrograma();
      /* O programa acabou sem `app.Run()`: o processo termina, e ninguém ouve. */
    } catch (e) {
      if (e instanceof Ouvindo) {
        this.ouvindo = true;
        this.log('info', 'Microsoft.Hosting.Lifetime[14]', `Now listening on: ${this.url}`);
        this.log('info', 'Microsoft.Hosting.Lifetime[0]', 'Application started. Press Ctrl+C to shut down.');
        this.log('info', 'Microsoft.Hosting.Lifetime[0]', `Hosting environment: ${this.ambiente}`);
        this.log('info', 'Microsoft.Hosting.Lifetime[0]', `Content root path: ${this.pasta}`);
        return;
      }
      this.tratarQueda(e);
    }
  }

  tratarQueda(e: unknown): void {
    this.caiu = true;
    this.ouvindo = false;
    if (e instanceof SemFim) {
      this.semFim = true;
      this.erro = '[simulador] O programa não terminou: ele passou do limite de passos do simulador. Procure um laço cuja condição nunca fica falsa.';
    } else if (e instanceof ExcecaoCs) this.erro = this.ex.textoDaExcecao(e.obj);
    else if (e instanceof Falha || e instanceof FalhaDoJson) {
      this.erro = `[simulador] O simulador de C# não tem ${e.message}. É um limite do simulador, e não um erro do programa.`;
    } else if (e instanceof RangeError) this.erro = 'Stack overflow.';
    else throw e;
  }

  parar(): void {
    if (!this.ouvindo) return;
    this.log('info', 'Microsoft.Hosting.Lifetime[0]', 'Application is shutting down...');
    this.ouvindo = false;
    this.descartarEscopo(this.raiz);
  }

  /* ── O contêiner ── */

  nomeNoNet(t: Tipo): string {
    const s = semAnul(t);
    if (s.k === 'nom') {
      const info = this.ex.analise.tipos.get(s.nome);
      if (info && !info.biblioteca) return info.nomeCompleto;
    }
    return this.ex.nomeDotnet(s);
  }

  acharDescritor(t: Tipo): Descritor | undefined {
    const s = semAnul(t);
    if (s.k !== 'nom') return undefined;
    for (let i = this.descritores.length - 1; i >= 0; i--) if (this.descritores[i].servico === s.nome) return this.descritores[i];
    return undefined;
  }

  ehServico(t: Tipo): boolean {
    const s = semAnul(t);
    if (s.k !== 'nom') return false;
    if (['IServiceProvider', 'IConfiguration', 'IWebHostEnvironment', 'ILogger'].includes(s.nome)) return true;
    return !!this.acharDescritor(s);
  }

  /** O construtor que o contêiner usa: o de mais parâmetros que ele consegue montar. */
  escolherConstrutor(info: InfoDeTipo): { ctor: MetodoInfo; faltou?: undefined } | { ctor?: undefined; faltou: string } {
    const publicos = info.construtores.filter(c => c.acesso === 'public').sort((a, b) => b.params.length - a.params.length);
    let faltou: string | undefined;
    for (const c of publicos) {
      const falta = c.params.find(p => !p.temPadrao && !this.ehServico(p.tipo));
      if (!falta) return { ctor: c };
      faltou ??= `Unable to resolve service for type '${this.nomeNoNet(falta.tipo)}' while attempting to activate '${info.nomeCompleto}'.`;
    }
    return { faltou: faltou ?? `A suitable constructor for type '${info.nomeCompleto}' could not be located. Ensure the type is concrete and services are registered for all parameters of a public constructor.` };
  }

  /** A conferência do `Build()` no `Development`: cada serviço precisa poder ser montado, e singleton não guarda scoped. */
  validar(): string[] {
    const erros: string[] = [];
    for (const d of this.descritores) {
      if (!d.impl) continue;
      const desc = `ServiceType: ${d.nomeDoServico} Lifetime: ${d.vida} ImplementationType: ${d.impl.nomeCompleto}`;
      const problema = this.conferirArvore(d, d.vida === 'Singleton' ? d : null, [d.servico]);
      if (problema) erros.push(`Error while validating the service descriptor '${desc}': ${problema}`);
    }
    return erros;
  }

  conferirArvore(d: Descritor, singleton: Descritor | null, caminho: string[]): string | null {
    if (!d.impl) return null;
    const c = this.escolherConstrutor(d.impl);
    if (!c.ctor) return c.faltou;
    for (const p of c.ctor.params) {
      const dep = this.acharDescritor(p.tipo);
      if (!dep) continue;
      if (caminho.includes(dep.servico)) {
        return `A circular dependency was detected for the service of type '${dep.nomeDoServico}'.\n${[...caminho, dep.servico].map(n => this.acharDescritor(nom(n))?.nomeDoServico ?? n).join(' -> ')}`;
      }
      if (singleton && dep.vida === 'Scoped') return `Cannot consume scoped service '${dep.nomeDoServico}' from singleton '${singleton.nomeDoServico}'.`;
      const r = this.conferirArvore(dep, singleton, [...caminho, dep.servico]);
      if (r) return r;
    }
    return null;
  }

  /** Monta o serviço `t` no escopo, ou lança o erro do .NET. */
  resolver(t: Tipo, escopo: Escopo, obrigatorio: boolean): Valor {
    const s = semAnul(t);
    if (s.k === 'nom') {
      if (s.nome === 'IServiceProvider') return this.peca('provedor', 'IServiceProvider', { escopo });
      if (s.nome === 'IConfiguration') return this.peca('configuracao', 'ConfigurationManager');
      if (s.nome === 'IWebHostEnvironment') return this.peca('ambiente', 'IWebHostEnvironment');
      if (s.nome === 'ILogger') {
        const arg = s.args[0];
        return this.peca('logger', 'ILogger', { categoria: arg ? this.nomeNoNet(arg) : 'Clube' });
      }
    }
    const d = this.acharDescritor(t);
    if (!d) {
      if (obrigatorio) this.lancarInvalida(`No service for type '${this.nomeNoNet(t)}' has been registered.`);
      return null;
    }
    if (d.vida === 'Scoped' && escopo.raiz && this.dev) {
      this.lancarInvalida(`Cannot resolve scoped service '${d.nomeDoServico}' from root provider.`);
    }
    const guardado = d.vida === 'Singleton' ? this.raiz : d.vida === 'Scoped' ? escopo : null;
    if (guardado?.instancias.has(d)) return guardado.instancias.get(d);
    let v: Valor;
    if (d.instancia !== undefined) v = d.instancia;
    else if (d.fabrica) v = d.fabrica();
    else {
      const c = this.escolherConstrutor(d.impl!);
      if (!c.ctor) this.lancarInvalida(c.faltou);
      const valores = c.ctor.params.map(p => (this.ehServico(p.tipo) ? this.resolver(p.tipo, d.vida === 'Singleton' ? this.raiz : escopo, true) : this.ex.padraoDe(p.tipo)));
      v = this.ex.construir(d.impl!, [], c.ctor, valores);
      if (this.descartavel(v)) (guardado ?? escopo).descartaveis.push(v);
    }
    guardado?.instancias.set(d, v);
    return v;
  }

  descartavel(v: Valor): boolean {
    return v instanceof Objeto && this.ex.cadeia(v.tipo).some(n => n.interfaces.some(i => i.k === 'nom' && i.nome === 'IDisposable'));
  }

  descartarEscopo(e: Escopo): void {
    this.ex.descartar(e.descartaveis);
    e.descartaveis = [];
  }

  lancarInvalida(msg: string): never {
    this.ex.lancar('InvalidOperationException', msg);
  }

  /* ── Os corpos ── */

  nativos(): Record<string, Nativo> {
    const pecaDe = (v: Valor) => (v instanceof Objeto ? this.pecas.get(v) : undefined);
    const enumDe = (nome: string, n: number): EnumValor => {
      const info = this.ex.analise.tipos.get(nome)!;
      const i = info.valores.findIndex((v, k) => this.ex.valorDoEnum(info, v, k) === n);
      return new EnumValor(info, i >= 0 ? info.valores[i] : String(n), n);
    };
    const resultado = (r: Partial<Resultado> & { status: number }): Objeto => this.peca('resultado', 'IResult', { resultado: { temValor: false, ...r } });
    const comValor = (status: number) => (_ex: Executor, _e: Valor, a: Valor[]) => resultado({ status, valor: a[0], temValor: a[0] !== null && a[0] !== undefined });
    const mapear = (metodo: string): Nativo => (_ex, _e, a) => {
      const receptor = pecaDe(a[0]);
      const prefixo = receptor?.prefixo ?? '';
      const texto = `${prefixo}/${String(a[1]).replace(/^\/+/, '')}`.replace(/\/+$/, '') || '/';
      let molde: MoldeDeRota;
      try { molde = lerMolde(texto); } catch (e) {
        if (e instanceof RotaInvalida) { this.erroDasRotas ??= `System.InvalidOperationException: ${e.message}`; molde = { texto, pedacos: [] }; }
        else throw e;
      }
      const f = a[2] as Funcao;
      this.rotas.push({ metodo, molde, f, ordem: this.rotas.length });
      return this.peca('rota', 'RouteHandlerBuilder');
    };
    const registrar = (vida: Vida): Nativo => (_ex, _e, a, info) => {
      const ts = info.genericos?.get('TService') ?? DYN;
      const ti = info.genericos?.get('TImplementation') ?? (a.length > 1 ? undefined : ts);
      const serv = semAnul(ts);
      if (serv.k !== 'nom') throw new Falha(`registrar este serviço ${JSON.stringify([...(info.genericos ?? new Map()).entries()])}`);
      const impl = ti && semAnul(ti).k === 'nom' ? this.ex.analise.tipos.get((semAnul(ti) as Tipo & { k: 'nom' }).nome) : undefined;
      this.descritores.push({
        servico: serv.nome, nomeDoServico: this.nomeNoNet(serv), vida,
        ...(a.length > 1 ? { instancia: a[1] } : { impl }),
      });
      return a[0];
    };
    return {
      'WebApplication.CreateBuilder': () => this.peca('construtor', 'WebApplicationBuilder'),
      'WebApplication.Create': () => { this.construido = true; return this.peca('app', 'WebApplication'); },
      'WebApplicationBuilder.Services.get': () => this.peca('servicos', 'IServiceCollection'),
      'WebApplicationBuilder.Configuration.get': () => this.peca('configuracao', 'ConfigurationManager'),
      'WebApplicationBuilder.Environment.get': () => this.peca('ambiente', 'IWebHostEnvironment'),
      'WebApplicationBuilder.Build': () => {
        if (this.construido) this.lancarInvalida('Build can only be called once.');
        this.construido = true;
        if (this.dev) {
          const erros = this.validar();
          if (erros.length) {
            const raiz = this.ex.criarExcecao('InvalidOperationException', erros[0].replace(/^Error while validating the service descriptor '[^']*': /, ''));
            const meio = this.ex.criarExcecao('InvalidOperationException', erros[0]);
            meio.campos.set('InnerException', raiz);
            const agg = this.ex.criarExcecao('AggregateException', `Some services are not able to be constructed ${erros.map(e => `(${e})`).join(' ')}`);
            agg.campos.set('InnerException', meio);
            throw this.ex.excecao(agg);
          }
        }
        return this.peca('app', 'WebApplication');
      },
      'IServiceCollection.Count.get': () => this.descritores.length,
      'WebApplication.Services.get': () => this.peca('provedor', 'IServiceProvider', { escopo: this.raiz }),
      'WebApplication.Configuration.get': () => this.peca('configuracao', 'ConfigurationManager'),
      'WebApplication.Environment.get': () => this.peca('ambiente', 'IWebHostEnvironment'),
      'WebApplication.Logger.get': () => this.peca('logger', 'ILogger', { categoria: 'Clube' }),
      'WebApplication.Run': (_ex, _e, a) => {
        if (typeof a[0] === 'string') this.url = a[0];
        throw new Ouvindo();
      },
      'WebApplication.RunAsync': (_ex, _e, a) => {
        if (typeof a[0] === 'string') this.url = a[0];
        throw new Ouvindo();
      },
      'WebApplication.Dispose': () => undefined,
      'IEndpointRouteBuilder.ServiceProvider.get': () => this.peca('provedor', 'IServiceProvider', { escopo: this.raiz }),
      'RouteGroupBuilder.ServiceProvider.get': () => this.peca('provedor', 'IServiceProvider', { escopo: this.raiz }),
      'EndpointRouteBuilderExtensions.MapGet': mapear('GET'),
      'EndpointRouteBuilderExtensions.MapPost': mapear('POST'),
      'EndpointRouteBuilderExtensions.MapPut': mapear('PUT'),
      'EndpointRouteBuilderExtensions.MapDelete': mapear('DELETE'),
      'EndpointRouteBuilderExtensions.MapPatch': mapear('PATCH'),
      'EndpointRouteBuilderExtensions.MapGroup': (_ex, _e, a) => {
        const prefixo = `${pecaDe(a[0])?.prefixo ?? ''}/${String(a[1]).replace(/^\/+/, '').replace(/\/+$/, '')}`;
        return this.peca('grupo', 'RouteGroupBuilder', { prefixo });
      },
      'RouteHandlerBuilder.WithName': (_ex, este) => este,
      'Results.Ok': comValor(200),
      'Results.Json': (_ex, _e, a) => resultado({ status: 200, valor: a[0], temValor: true }),
      'Results.NotFound': comValor(404),
      'Results.BadRequest': comValor(400),
      'Results.Conflict': comValor(409),
      'Results.UnprocessableEntity': comValor(422),
      'Results.Unauthorized': () => resultado({ status: 401 }),
      'Results.NoContent': () => resultado({ status: 204 }),
      'Results.StatusCode': (_ex, _e, a) => resultado({ status: a[0] as number }),
      'Results.Created': (_ex, _e, a) => resultado({ status: 201, location: a[0] as string | undefined, valor: a[1], temValor: a[1] !== null && a[1] !== undefined }),
      'Results.Accepted': (_ex, _e, a) => resultado({ status: 202, location: (a[0] as string | null) ?? undefined, valor: a[1], temValor: a[1] !== null && a[1] !== undefined }),
      'Results.Text': (_ex, _e, a) => resultado({ status: 200, texto: (a[0] as string | null) ?? '', tipoDoConteudo: (a[1] as string | null) ?? 'text/plain; charset=utf-8' }),
      'Results.Content': (_ex, _e, a) => resultado({ status: 200, texto: (a[0] as string | null) ?? '', tipoDoConteudo: (a[1] as string | null) ?? 'text/plain; charset=utf-8' }),
      'Results.Redirect': (_ex, _e, a) => resultado({ status: 302, location: a[0] as string }),
      'Results.Problem': (_ex, _e, a) => resultado({ status: (a[2] as number | null) ?? 500, problema: { detail: a[0], instance: a[1], title: a[3] } }),
      'EntityFrameworkServiceCollectionExtensions.AddDbContext': (_ex, _e, a, info) => {
        const t = semAnul(info.genericos?.get('TContext') ?? DYN);
        if (t.k !== 'nom') throw new Falha('o AddDbContext deste tipo');
        const impl = this.ex.analise.tipos.get(t.nome);
        const acao = a[1] instanceof Funcao ? a[1] : null;
        this.descritores.push({ servico: 'DbContextOptions', nomeDoServico: `Microsoft.EntityFrameworkCore.DbContextOptions\`1[${impl?.nomeCompleto ?? t.nome}]`, vida: 'Scoped',
          fabrica: () => {
            const op = this.peca('opcoes', 'DbContextOptionsBuilder', { arquivo: null, daInjecao: true });
            if (acao) acao.chamar([op]);
            return op;
          } });
        this.descritores.push({ servico: t.nome, nomeDoServico: this.nomeNoNet(t), vida: 'Scoped', impl });
        return a[0];
      },
      'ServiceCollectionServiceExtensions.AddSingleton': registrar('Singleton'),
      'ServiceCollectionServiceExtensions.AddScoped': registrar('Scoped'),
      'ServiceCollectionServiceExtensions.AddTransient': registrar('Transient'),
      'ServiceProviderServiceExtensions.GetRequiredService': (_ex, _e, a, info) => this.resolver(info.genericos?.get('T') ?? DYN, pecaDe(a[0])?.escopo ?? this.raiz, true),
      'ServiceProviderServiceExtensions.GetService': (_ex, _e, a, info) => this.resolver(info.genericos?.get('T') ?? DYN, pecaDe(a[0])?.escopo ?? this.raiz, false),
      'ServiceProviderServiceExtensions.CreateScope': () => {
        const escopo: Escopo = { instancias: new Map(), descartaveis: [], raiz: false };
        return this.peca('escopo', 'IServiceScope', { escopo });
      },
      'IServiceScope.ServiceProvider.get': (_ex, este) => this.peca('provedor', 'IServiceProvider', { escopo: pecaDe(este)?.escopo }),
      'IServiceScope.Dispose': (_ex, este) => { const e = pecaDe(este)?.escopo; if (e) this.descartarEscopo(e); return undefined; },
      'IWebHostEnvironment.EnvironmentName.get': () => this.ambiente,
      'IWebHostEnvironment.ApplicationName.get': () => 'Clube',
      'IWebHostEnvironment.ContentRootPath.get': () => this.pasta,
      'HostEnvironmentEnvExtensions.IsDevelopment': () => this.ambiente === 'Development',
      'HostEnvironmentEnvExtensions.IsProduction': () => this.ambiente === 'Production',
      'HostEnvironmentEnvExtensions.IsEnvironment': (_ex, _e, a) => String(a[1]).toLowerCase() === this.ambiente.toLowerCase(),
      'ConfigurationManager.this.get': (_ex, _e, a) => this.config.get(String(a[0]).toLowerCase()) ?? null,
      'ConfigurationExtensions.GetConnectionString': (_ex, _e, a) => this.config.get(`connectionstrings:${String(a[1]).toLowerCase()}`) ?? null,
      'UseExtensions.Use': (_ex, _e, a) => { this.middlewares.push(a[1] as Funcao); return a[0]; },
      'HttpJsonServiceExtensions.ConfigureHttpJsonOptions': (_ex, _e, a) => {
        (a[1] as Funcao).chamar([this.peca('opcoesDoJson', 'JsonOptions')]);
        return a[0];
      },
      'JsonOptions.SerializerOptions.get': () => this.peca('serializador', 'JsonSerializerOptions'),
      'JsonSerializerOptions.NumberHandling.get': (_ex, este) => (pecaDe(este)?.k === 'serializador'
        ? enumDe('JsonNumberHandling', this.numeroEstrito ? 0 : 1)
        : (este as Objeto).campos.get('NumberHandling') ?? enumDe('JsonNumberHandling', 0)),
      'JsonSerializerOptions.NumberHandling.set': (_ex, este, a) => {
        const v = a[0] as EnumValor;
        if (pecaDe(este)?.k === 'serializador') this.numeroEstrito = (v.num & 1) === 0;
        else (este as Objeto).campos.set('NumberHandling', v);
        return undefined;
      },
      'JsonSerializerOptions.PropertyNameCaseInsensitive.get': (_ex, este) => (este as Objeto).campos.get('PropertyNameCaseInsensitive') ?? false,
      'JsonSerializerOptions.PropertyNameCaseInsensitive.set': (_ex, este, a) => { (este as Objeto).campos.set('PropertyNameCaseInsensitive', a[0]); return undefined; },
      'HttpContext.Request.get': (_ex, este) => this.peca('pedido', 'HttpRequest', { ...pecaDe(este) }),
      'HttpContext.Response.get': (_ex, este) => this.peca('resposta', 'HttpResponse', { ...pecaDe(este) }),
      'HttpRequest.Method.get': (_ex, este) => (pecaDe(este)?.pedido as PedidoHttp).metodo.toUpperCase(),
      'HttpRequest.Path.get': (_ex, este) => this.peca('caminho', 'PathString', { valor: (pecaDe(este)?.pedido as PedidoHttp).caminho.split('?')[0] }),
      'HttpRequest.QueryString.get': (_ex, este) => {
        const busca = (pecaDe(este)?.pedido as PedidoHttp).caminho.split('?')[1];
        return this.peca('busca', 'QueryString', { valor: busca === undefined ? null : `?${busca}` });
      },
      'PathString.Value.get': (_ex, este) => pecaDe(este)?.valor as string,
      'PathString.ToString': (_ex, este) => pecaDe(este)?.valor as string,
      'QueryString.Value.get': (_ex, este) => (pecaDe(este)?.valor as string | null) ?? null,
      'QueryString.HasValue.get': (_ex, este) => !!pecaDe(este)?.valor,
      'QueryString.ToString': (_ex, este) => (pecaDe(este)?.valor as string | null) ?? '',
      'HttpResponse.StatusCode.get': (_ex, este) => (pecaDe(este)?.estado as EstadoDaResposta).status,
      'HttpResponse.StatusCode.set': (_ex, este, a) => {
        const e = pecaDe(este)?.estado as EstadoDaResposta;
        if (e.escrita || (e.pronta && e.pronta.corpo !== '')) this.lancarInvalida('StatusCode cannot be set because the response has already started.');
        e.status = a[0] as number;
        return undefined;
      },
      'HttpResponse.ContentType.get': (_ex, este) => (pecaDe(este)?.estado as EstadoDaResposta).tipo,
      'HttpResponse.ContentType.set': (_ex, este, a) => { (pecaDe(este)?.estado as EstadoDaResposta).tipo = a[0] as string | null; return undefined; },
      'HttpResponse.HasStarted.get': (_ex, este) => {
        const e = pecaDe(este)?.estado as EstadoDaResposta;
        return e.escrita || (!!e.pronta && e.pronta.corpo !== '');
      },
      'HttpResponseWritingExtensions.WriteAsync': (_ex, _e, a) => {
        const e = pecaDe(a[0])?.estado as EstadoDaResposta;
        e.escrita = true;
        e.corpo += String(a[1] ?? '');
        e.tipo ??= null;
        return new Tarefa(undefined);
      },
      'HttpResponseJsonExtensions.WriteAsJsonAsync': (_ex, _e, a) => {
        const e = pecaDe(a[0])?.estado as EstadoDaResposta;
        e.escrita = true;
        e.tipo = 'application/json; charset=utf-8';
        e.corpo += paraJson(this.ex, a[1], DYN);
        return new Tarefa(undefined);
      },
      'BadHttpRequestException.StatusCode.get': (_ex, este) => (este as Objeto).campos.get('StatusCode') ?? 400,
      'LoggerExtensions.LogInformation': (_ex, _e, a) => { this.logar('info', a); return undefined; },
      'LoggerExtensions.LogWarning': (_ex, _e, a) => { this.logar('warn', a); return undefined; },
      'LoggerExtensions.LogError': (_ex, _e, a) => { this.logar('fail', a); return undefined; },
    };
  }

  logar(nivel: 'info' | 'warn' | 'fail', a: Valor[]): void {
    const categoria = (a[0] instanceof Objeto ? this.pecas.get(a[0])?.categoria : undefined) ?? 'Clube';
    const args = a[2] instanceof Colecao ? a[2].itens : [];
    let i = 0;
    const msg = String(a[1] ?? '').replace(/\{[^{}]+\}/g, m => (i < args.length ? this.ex.texto(args[i++]) : m));
    this.log(nivel, `${categoria}[0]`, msg);
  }

  /* ── O pedido ── */

  pedir(p: PedidoHttp): RespostaHttp | FalhaDoPedido {
    if (!this.ouvindo) return { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` };
    const porta = Number(new URL(this.url).port || 80);
    if (p.porta !== porta) return { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` };
    /* O Kestrel lê o cabeçalho como ASCII e recusa o pedido inteiro que traz
       outra coisa, antes de qualquer rota: "Falcão" num cabeçalho é 400, sem
       corpo e sem linha no log, que ele só escreve no nível Debug. */
    if (p.cabecalhos.some(([k, v]) => [...k + v].some(c => c.charCodeAt(0) > 0x7f))) return this.resposta(400, [], '');
    this.ex.passos = 0;
    try {
      return this.responder(p);
    } catch (e) {
      if (e instanceof SemFim) {
        this.semFim = true;
        this.tratarQueda(e);
        return { falha: 'caiu', mensagem: 'socket hang up' };
      }
      if (e instanceof Falha || e instanceof FalhaDoJson) {
        this.erro = `[simulador] O simulador de C# não tem ${e.message}. É um limite do simulador, e não um erro do programa.`;
        return this.resposta(500, [], '');
      }
      throw e;
    }
  }

  resposta(status: number, cabecalhos: [string, string][], corpo: string, comprimento: 'fixo' | 'pedacos' = corpo ? 'pedacos' : 'fixo'): RespostaHttp {
    const tipo = cabecalhos.find(([k]) => k === 'Content-Type');
    const outros = cabecalhos.filter(([k]) => k !== 'Content-Type');
    const c: [string, string][] = [];
    if (comprimento === 'fixo') c.push(['Content-Length', String(bytesUtf8(corpo))]);
    if (tipo) c.push(tipo);
    c.push(['Date', dataHttp(this.agora())], ['Server', 'Kestrel']);
    for (const [k, v] of outros) c.push([k, v]);
    if (comprimento === 'pedacos') c.push(['Transfer-Encoding', 'chunked']);
    return { status, mensagem: REASON[status] ?? '', cabecalhos: c, corpo, bytes: bytesUtf8(corpo) };
  }

  /** A página de exceção do `Development`: o texto da exceção e os cabeçalhos do pedido. */
  paginaDeErro(status: number, texto: string, p: PedidoHttp, logar = true): RespostaHttp {
    if (logar) this.log('fail', 'Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddleware[1]', `An unhandled exception has occurred while executing the request.\n${texto}`);
    if (!this.dev) return this.resposta(status, [], '');
    const pos = (k: string) => { const i = ORDEM_DOS_CABECALHOS.indexOf(k.toLowerCase()); return i < 0 ? (k.toLowerCase() === 'content-length' ? 1000 : 500) : i; };
    const cab = [...p.cabecalhos].map((c, i) => ({ c, i })).sort((a, b) => pos(a.c[0]) - pos(b.c[0]) || a.i - b.i)
      .map(({ c: [k, v] }) => `${k.toLowerCase() === 'user-agent' ? 'User-Agent' : k.replace(/(^|-)([a-z])/g, (_m, a: string, b: string) => a + b.toUpperCase())}: ${v}`);
    return this.resposta(status, [['Content-Type', 'text/plain; charset=utf-8']], `${texto}\n\nHEADERS\n=======\n${cab.join('\n')}\n`);
  }

  /**
   * O erro que o próprio ASP.NET acha no pedido. Sem middleware, vira a
   * página de exceção na hora; com middleware, vira a exceção do .NET, que
   * sobe pela fila e pode ser apanhada — é assim que o corpo quebrado vira a
   * BadHttpRequestException do catch de quem escreveu o middleware.
   */
  falha(status: number, texto: string, p: PedidoHttp): RespostaHttp {
    if (!this.dentroDoMeio) return this.paginaDeErro(status, texto, p);
    const m = /^([\w.`]+): ([^\n]*)/.exec(texto);
    const curto = m ? m[1].split('.').pop()! : '';
    const obj = this.ex.criarExcecao(curto && this.ex.analise.tipos.get(curto)?.biblioteca ? curto : 'InvalidOperationException', m ? m[2] : texto);
    if (curto === 'BadHttpRequestException') obj.campos.set('StatusCode', status);
    this.textoDoErro.set(obj, { status, texto });
    throw this.ex.excecao(obj);
  }

  /** A página de uma exceção que chegou até o fim da fila sem ninguém apanhar. */
  paginaDaExcecao(obj: Objeto, p: PedidoHttp): RespostaHttp {
    const proprio = this.textoDoErro.get(obj);
    if (proprio) return this.paginaDeErro(proprio.status, proprio.texto, p);
    const texto = `${this.ex.excecaoComoTexto(obj)}\n   at Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddlewareImpl.Invoke(HttpContext context)`;
    return this.paginaDeErro(500, texto, p);
  }

  /**
   * O pedido passando pelos middlewares do app.Use, na ordem em que foram
   * escritos, até a rota. Cada um recebe o contexto e o próximo; o que ele
   * faz depois do await proximo() vê o código que a rota deixou.
   */
  responderComMeio(p: PedidoHttp): RespostaHttp {
    const estado: EstadoDaResposta = { status: 200, tipo: null, corpo: '', escrita: false, pronta: null };
    const contexto = this.peca('contexto', 'HttpContext', { estado, pedido: p });
    const ate = (i: number): Tarefa => {
      if (i >= this.middlewares.length) {
        this.dentroDoMeio = true;
        try {
          const r = this.responder(p);
          estado.pronta = r;
          estado.status = r.status;
          return new Tarefa(undefined);
        } catch (e) {
          if (e instanceof ExcecaoCs) return new Tarefa(undefined, e);
          throw e;
        } finally {
          this.dentroDoMeio = false;
        }
      }
      let veio: ExcecaoCs | null = null;
      const proximo = new Funcao(() => { const t = ate(i + 1); veio = t.erro; return t; }, nom('Func', [nom('Task')]));
      let t: Tarefa;
      try {
        const v = this.middlewares[i].chamar([contexto, proximo]);
        t = v instanceof Tarefa ? v : new Tarefa(undefined);
      } catch (e) {
        if (e instanceof ExcecaoCs) t = new Tarefa(undefined, e);
        else throw e;
      }
      /* A exceção que atravessou o await proximo() ganha o quadro do middleware,
         como a pilha de um método assíncrono do .NET ganha o de quem esperou. */
      if (t.erro && veio && t.erro.obj === (veio as ExcecaoCs).obj) this.quadroDoMeio(i, t.erro.obj);
      return t;
    };
    const t = ate(0);
    if (t.erro) {
      if (estado.escrita) return this.resposta(estado.status, estado.tipo ? [['Content-Type', estado.tipo]] : [], estado.corpo);
      return this.paginaDaExcecao(t.erro.obj, p);
    }
    if (estado.escrita) return this.resposta(estado.status, estado.tipo ? [['Content-Type', estado.tipo]] : [], estado.corpo);
    if (estado.pronta) {
      if (estado.pronta.status === estado.status) return estado.pronta;
      return { ...estado.pronta, status: estado.status, mensagem: REASON[estado.status] ?? '' };
    }
    return this.resposta(estado.status, estado.tipo ? [['Content-Type', estado.tipo]] : [], '');
  }

  /** O quadro do middleware na pilha: a linha do proximo() que ele esperou. */
  quadroDoMeio(i: number, obj: Objeto): void {
    const lam = this.middlewares[i].lambda;
    if (!lam || !obj.pilha) return;
    const nome = lam.params[1]?.nome ?? 'next';
    /* O app.Use mora no arquivo das instruções de topo, que é o que tem o app. */
    const principal = [...this.ex.arquivos.values()].find(a => a.topo.length);
    for (const a of principal ? [principal] : []) {
      const arquivo = a.nome;
      const trecho = a.fonte.slice(lam.ini, lam.corpo.fim);
      const m = new RegExp(`\\b${nome}\\s*\\(`).exec(trecho);
      if (!m) continue;
      const linha = a.fonte.slice(0, lam.ini + m.index).split('\n').length;
      obj.pilha.push(`   at Program.<>c.<<<Main>$>b__0_${i}>d.MoveNext() in ${this.pasta}/${arquivo}:line ${linha}`);
      return;
    }
  }

  responder(p: PedidoHttp): RespostaHttp {
    if (this.middlewares.length && !this.dentroDoMeio) return this.responderComMeio(p);
    const [caminhoCru, busca = ''] = p.caminho.split('?');
    if (this.erroDasRotas) return this.falha(500, this.erroDasRotas, p);
    const casadas = this.rotas.map(r => ({ r, v: casar(r.molde, caminhoCru) })).filter(x => x.v) as { r: Rota; v: Record<string, string> }[];
    if (!casadas.length) return this.resposta(404, [], '');
    const doMetodo = casadas.filter(x => x.r.metodo === p.metodo.toUpperCase());
    if (!doMetodo.length) {
      const metodos = [...new Set(casadas.map(x => x.r.metodo))];
      return this.resposta(405, [['Allow', metodos.join(', ')]], '');
    }
    doMetodo.sort((a, b) => compararEspecificidade(a.r.molde, b.r.molde) || a.r.ordem - b.r.ordem);
    if (doMetodo.length > 1 && compararEspecificidade(doMetodo[0].r.molde, doMetodo[1].r.molde) === 0) {
      const empate = doMetodo.filter(x => compararEspecificidade(x.r.molde, doMetodo[0].r.molde) === 0);
      const texto = `Microsoft.AspNetCore.Routing.Matching.AmbiguousMatchException: The request matched multiple endpoints. Matches: \n\n${empate.map(x => `HTTP: ${x.r.metodo} ${x.r.molde.texto}`).join('\n')}`;
      return this.falha(500, texto, p);
    }
    const { r, v } = doMetodo[0];
    /* O ASP.NET monta todas as rotas no primeiro pedido, e o erro de uma vale para todas. */
    if (!this.rotasMontadas) {
      this.rotasMontadas = true;
      for (const x of this.rotas) {
        const erro = this.conferirParametros(x);
        if (erro) { this.erroDasRotas = erro; break; }
      }
      if (this.erroDasRotas) return this.falha(500, this.erroDasRotas, p);
    }
    const escopo: Escopo = { instancias: new Map(), descartaveis: [], raiz: false };
    try {
      return this.chamar(r, v, new URLSearchParams(busca), p, escopo);
    } finally {
      this.descartarEscopo(escopo);
    }
  }

  /** Os parâmetros da lambda, com o tipo de cada um. */
  parametros(r: Rota): { nome: string; tipo: Tipo; opcional: boolean; atributos: string[]; cabecalho: string }[] {
    const lam = r.f.lambda;
    const t = semAnul(r.f.tipo);
    const tipos = t.k === 'nom' ? (t.nome === 'Action' ? t.args : t.args.slice(0, -1)) : [];
    if (!lam) return [];
    return lam.params.map((p, i) => ({
      nome: p.nome, tipo: tipos[i] ?? DYN, opcional: !!p.padrao || (tipos[i]?.k === 'anul'),
      atributos: p.atributos.map(a => a.nome.replace(/Attribute$/, '')),
      /* O nome do cabeçalho do [FromHeader(Name = "...")], ou o do parâmetro. */
      cabecalho: (() => {
        const at = p.atributos.find(a => a.nome.replace(/Attribute$/, '') === 'FromHeader');
        for (const arg of at?.args ?? []) {
          const e = arg.e;
          if (e.k === 'atrib' && e.alvo.k === 'nome' && e.alvo.nome === 'Name' && e.e.k === 'texto') return e.e.v;
        }
        return p.nome;
      })(),
    }));
  }

  origem(r: Rota, p: { nome: string; tipo: Tipo; atributos: string[] }): 'rota' | 'busca' | 'servico' | 'corpo' | 'cabecalho' {
    if (p.atributos.includes('FromServices')) return 'servico';
    if (p.atributos.includes('FromHeader')) return 'cabecalho';
    if (p.atributos.includes('FromBody')) return 'corpo';
    if (p.atributos.includes('FromQuery')) return 'busca';
    if (p.atributos.includes('FromRoute')) return 'rota';
    if (r.molde.pedacos.some(x => x.k === 'param' && x.nome.toLowerCase() === p.nome.toLowerCase())) return 'rota';
    const s = semAnul(p.tipo);
    if (this.simples(s)) return 'busca';
    if (s.k === 'vetor' && this.simples(s.t)) return SEM_CORPO.has(r.metodo) ? 'busca' : 'corpo';
    if (this.ehServico(s)) return 'servico';
    return 'corpo';
  }

  simples(t: Tipo): boolean {
    const s = semAnul(t);
    if (s.k !== 'nom') return false;
    return SIMPLES.has(s.nome) || this.ex.analise.tipos.get(s.nome)?.tipo === 'enum';
  }

  /** O que o `RequestDelegateFactory` recusa ao montar a rota. */
  conferirParametros(r: Rota): string | null {
    const ps = this.parametros(r);
    if (!r.f.lambda && ps.length === 0 && semAnul(r.f.tipo).k === 'nom' && (semAnul(r.f.tipo) as Tipo & { k: 'nom' }).nome === 'Func'
      && (semAnul(r.f.tipo) as Tipo & { k: 'nom' }).args[0]?.k === 'nom' && ((semAnul(r.f.tipo) as Tipo & { k: 'nom' }).args[0] as Tipo & { k: 'nom' }).nome === 'HttpContext') {
      throw new Falha('a rota que recebe o HttpContext direto');
    }
    const corpo = ps.filter(p => this.origem(r, p) === 'corpo');
    if (corpo.length && SEM_CORPO.has(r.metodo) && !corpo.some(p => p.atributos.includes('FromBody'))) {
      const linhas = ps.map(p => `${p.nome.padEnd(20)}| ${({ rota: 'Route (Inferred)', busca: 'Query String (Inferred)', servico: 'Services (Inferred)', corpo: 'Body (Inferred)', cabecalho: 'Header (Attribute)' } as const)[this.origem(r, p)]}`);
      return 'System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.\n'
        + `Below is the list of parameters that we found: \n\n${'Parameter'.padEnd(20)}| ${'Source'.padEnd(30)}\n${'-'.repeat(81)}\n${linhas.join('\n')}\n\n\n`
        + 'Did you mean to register the "Body (Inferred)" parameter(s) as a Service or apply the [FromServices] or [FromBody] attribute?\n\n';
    }
    if (corpo.length > 1) {
      return 'System.InvalidOperationException: Failure to infer one or more parameters.\n'
        + `Below is the list of parameters that we found: \n\n${'Parameter'.padEnd(20)}| ${'Source'.padEnd(30)}\n${'-'.repeat(81)}\n`
        + `${ps.map(p => `${p.nome.padEnd(20)}| ${this.origem(r, p) === 'corpo' ? 'UNKNOWN' : this.origem(r, p)}`).join('\n')}\n\n\n`
        + 'Did you mean to register the "UNKNOWN" parameters as a Service?\n\n';
    }
    return null;
  }

  descricaoDoParametro(p: { nome: string; tipo: Tipo }): string {
    return `${descrever(p.tipo)} ${p.nome}`;
  }

  /** O texto da busca ou da rota no tipo do parâmetro, como o `TryParse` dele leria. */
  converterTexto(texto: string, t: Tipo): { ok: true; v: Valor } | { ok: false } {
    const s = semAnul(t);
    if (s.k !== 'nom') return { ok: false };
    switch (s.nome) {
      case 'string': return { ok: true, v: texto };
      case 'int': case 'long': case 'short': case 'byte': case 'uint': case 'ulong': {
        const n = lerInteiro(texto);
        const lim: Record<string, [number, number]> = { int: [-2147483648, 2147483647], short: [-32768, 32767], byte: [0, 255], uint: [0, 4294967295] };
        if (n === null || (lim[s.nome] && (n < lim[s.nome][0] || n > lim[s.nome][1]))) return { ok: false };
        return { ok: true, v: n };
      }
      case 'double': case 'float': {
        /* O `TryParse` da busca usa a cultura invariante: o ponto é a vírgula decimal. */
        if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?\s*$/.test(texto)) return { ok: false };
        return { ok: true, v: Number(texto) };
      }
      case 'decimal': {
        if (!/^\s*[+-]?(\d+\.?\d*|\.\d+)\s*$/.test(texto)) return { ok: false };
        return { ok: true, v: Dec.de(texto.trim().replace(/^\+/, '').replace(/\.$/, '')) };
      }
      case 'bool': {
        if (/^\s*true\s*$/i.test(texto)) return { ok: true, v: true };
        if (/^\s*false\s*$/i.test(texto)) return { ok: true, v: false };
        return { ok: false };
      }
      case 'char': return texto.length === 1 ? { ok: true, v: new Car(texto.charCodeAt(0)) } : { ok: false };
      default: {
        const info = this.ex.analise.tipos.get(s.nome);
        if (info?.tipo === 'enum') {
          const i = info.valores.findIndex(n => n.toLowerCase() === texto.toLowerCase());
          if (i >= 0) return { ok: true, v: new EnumValor(info, info.valores[i], this.ex.valorDoEnum(info, info.valores[i], i)) };
          const n = lerInteiro(texto);
          if (n !== null) {
            const k = info.valores.findIndex((nome, j) => this.ex.valorDoEnum(info, nome, j) === n);
            return { ok: true, v: new EnumValor(info, k >= 0 ? info.valores[k] : String(n), n) };
          }
        }
        return { ok: false };
      }
    }
  }

  chamar(r: Rota, valoresDaRota: Record<string, string>, busca: URLSearchParams, p: PedidoHttp, escopo: Escopo): RespostaHttp {
    const ps = this.parametros(r);
    const args: Valor[] = [];
    const erro400 = (texto: string) => this.falha(400, `Microsoft.AspNetCore.Http.BadHttpRequestException: ${texto}`, p);
    for (const prm of ps) {
      const origem = this.origem(r, prm);
      if (origem === 'servico') {
        args.push(this.resolver(prm.tipo, escopo, true));
        continue;
      }
      if (origem === 'cabecalho') {
        const nome = prm.cabecalho.toLowerCase();
        const valores = p.cabecalhos.filter(([k]) => k.toLowerCase() === nome).map(([, v]) => v);
        if (valores.length === 0) {
          if (prm.opcional) { args.push(null); continue; }
          return erro400(`Required parameter "${this.descricaoDoParametro(prm)}" was not provided from header.`);
        }
        const c = this.converterTexto(valores.join(','), prm.tipo);
        if (!c.ok) return erro400(`Failed to bind parameter "${this.descricaoDoParametro(prm)}" from "${valores.join(',')}".`);
        args.push(c.v);
        continue;
      }
      if (origem === 'rota' || origem === 'busca') {
        const s = semAnul(prm.tipo);
        if (s.k === 'vetor') {
          const textos = busca.getAll(prm.nome);
          const itens: Valor[] = [];
          for (const t of textos) {
            const c = this.converterTexto(t, s.t);
            if (!c.ok) return erro400(`Failed to bind parameter "${this.descricaoDoParametro(prm)}" from "${t}".`);
            itens.push(c.v);
          }
          args.push(new Colecao('Array', itens, s.t));
          continue;
        }
        const chave = Object.keys(valoresDaRota).find(k => k.toLowerCase() === prm.nome.toLowerCase());
        const texto = origem === 'rota' ? (chave ? valoresDaRota[chave] : null) : [...busca.keys()].find(k => k.toLowerCase() === prm.nome.toLowerCase()) !== undefined
          ? busca.get([...busca.keys()].find(k => k.toLowerCase() === prm.nome.toLowerCase())!) : null;
        if (texto === null || texto === undefined || (texto === '' && semAnul(prm.tipo).k === 'nom' && (semAnul(prm.tipo) as Tipo & { k: 'nom' }).nome !== 'string')) {
          if (prm.opcional) { args.push(undefined); continue; }
          return erro400(`Required parameter "${this.descricaoDoParametro(prm)}" was not provided from ${origem === 'rota' ? 'route' : 'query string'}.`);
        }
        const c = this.converterTexto(texto, prm.tipo);
        if (!c.ok) return erro400(`Failed to bind parameter "${this.descricaoDoParametro(prm)}" from "${texto}".`);
        args.push(c.v);
        continue;
      }
      /* O corpo, em JSON. */
      const tipoDoCorpo = p.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? '';
      if (!p.corpo) {
        if (prm.opcional) { args.push(null); continue; }
        return erro400(`Implicit body inferred for parameter "${prm.nome}" but no body was provided. Did you mean to use a Service instead?`);
      }
      if (!/^application\/([a-z0-9.+-]*\+)?json\s*(;|$)/i.test(tipoDoCorpo)) {
        return this.resposta(415, [], '');
      }
      try {
        args.push(deJson(this.ex, p.corpo, prm.tipo, { estrito: this.numeroEstrito }));
      } catch (e) {
        const inicio = `Microsoft.AspNetCore.Http.BadHttpRequestException: Failed to read parameter "${this.descricaoDoParametro(prm)}" from the request body as JSON.`;
        if (e instanceof ErroDoLeitor) {
          const onde = `LineNumber: ${e.linha} | BytePositionInLine: ${e.posicao}.`;
          return this.falha(400, `${inicio}\n ---> System.Text.Json.JsonException: ${e.mensagem} Path: ${e.caminho} | ${onde}\n ---> System.Text.Json.JsonReaderException: ${e.mensagem} ${onde}\n   --- End of inner exception stack trace ---\n   --- End of inner exception stack trace ---`, p);
        }
        if (e instanceof ErroDeConversao) {
          const onde = `Path: ${e.caminho} | LineNumber: ${e.linha} | BytePositionInLine: ${e.posicao}.`;
          const dentro = e.interno ? `\n ---> ${e.interno.tipo}: ${e.interno.mensagem}\n   --- End of inner exception stack trace ---` : '';
          return this.falha(400, `${inicio}\n ---> System.Text.Json.JsonException: ${e.mensagem} ${onde}${dentro}\n   --- End of inner exception stack trace ---`, p);
        }
        throw e;
      }
    }
    /* A lambda roda com um quadro próprio na pilha, que é o que a exceção mostra. */
    const ordem = [...this.rotas].filter(x => x.f.lambda).sort((a, b) => a.f.lambda!.ini - b.f.lambda!.ini).indexOf(r);
    const lam = r.f.lambda;
    const nomesDosTipos = ps.map(x => `${this.ex.nomeCurtoDotnet(x.tipo)} ${x.nome}`).join(', ');
    this.ex.pilha.push({ nome: `Program.<>c.<<Main>$>b__0_${Math.max(ordem, 0)}(${nomesDosTipos})`, arquivo: 'Program.cs', ini: lam?.corpo.ini ?? 0 });
    let v: Valor;
    try {
      v = r.f.chamar(args);
      if (v instanceof Tarefa) {
        if (v.erro) throw v.erro;
        v = v.valor;
      }
    } catch (e) {
      if (e instanceof ExcecaoCs) {
        /* Com middleware, a exceção sobe por ele: quem chamou o proximo() pode apanhá-la. */
        if (this.dentroDoMeio) throw e;
        return this.paginaDaExcecao(e.obj, p);
      }
      throw e;
    } finally {
      this.ex.pilha.pop();
    }
    return this.escrever(v, this.tipoDeRetorno(r), p);
  }

  tipoDeRetorno(r: Rota): Tipo {
    const t = semAnul(r.f.tipo);
    if (t.k !== 'nom') return DYN;
    if (t.nome === 'Action') return nom('void');
    let ret = t.args[t.args.length - 1] ?? DYN;
    const sr = semAnul(ret);
    if (sr.k === 'nom' && (sr.nome === 'Task' || sr.nome === 'ValueTask')) ret = sr.args[0] ?? nom('void');
    return ret;
  }

  /** Escreve o que a lambda devolveu: o texto, o `IResult`, ou o JSON. */
  escrever(v: Valor, tipo: Tipo, p: PedidoHttp): RespostaHttp {
    const s = semAnul(tipo);
    if (s.k === 'nom' && s.nome === 'void') return this.resposta(200, [], '');
    const r = v instanceof Objeto ? this.pecas.get(v)?.resultado : undefined;
    if (r) return this.escreverResultado(r, p);
    if (typeof v === 'string' || (s.k === 'nom' && s.nome === 'string')) {
      if (v === null || v === undefined) {
        const texto = "System.ArgumentNullException: Value cannot be null. (Parameter 'text')\n   at Microsoft.AspNetCore.Diagnostics.DeveloperExceptionPageMiddlewareImpl.Invoke(HttpContext context)";
        return this.falha(500, texto, p);
      }
      return this.resposta(200, [['Content-Type', 'text/plain; charset=utf-8']], v as string);
    }
    /* O objeto da raiz sai pelo tipo de verdade, e não pelo declarado: o ASP.NET
       serializa o `Diretor` inteiro mesmo quando a lambda diz que devolve `Pessoa`. */
    return this.json(200, v, v instanceof Objeto || (s.k === 'nom' && (s.nome === 'object' || s.nome === 'IResult')) ? DYN : tipo, p);
  }

  json(status: number, v: Valor, tipo: Tipo, p: PedidoHttp, extra: [string, string][] = [], tipoDoConteudo = 'application/json; charset=utf-8'): RespostaHttp {
    try {
      return this.resposta(status, [['Content-Type', tipoDoConteudo], ...extra], paraJson(this.ex, v, tipo));
    } catch (e) {
      if (e instanceof CicloNoJson) {
        const texto = 'System.Text.Json.JsonException: A possible object cycle was detected. This can either be due to a cycle or if the object depth is larger than the maximum allowed depth of 64. Consider using ReferenceHandler.Preserve on JsonSerializerOptions to support cycles.';
        return this.falha(500, texto, p);
      }
      throw e;
    }
  }

  escreverResultado(r: Resultado, p: PedidoHttp): RespostaHttp {
    const extra: [string, string][] = r.location !== undefined && r.location !== null ? [['Location', r.location]] : [];
    if (r.texto !== undefined) {
      return this.resposta(r.status, [['Content-Type', r.tipoDoConteudo!], ...extra], r.texto, 'fixo');
    }
    if (r.problema) {
      const [tipo, titulo] = TITULO_DO_PROBLEMA[r.status] ?? ['', ''];
      const partes: string[] = [];
      if (tipo) partes.push(`"type":${textoJson(tipo)}`);
      const t = r.problema.title ?? titulo;
      if (t) partes.push(`"title":${textoJson(String(t))}`);
      partes.push(`"status":${r.status}`);
      if (r.problema.detail !== null && r.problema.detail !== undefined) partes.push(`"detail":${textoJson(String(r.problema.detail))}`);
      if (r.problema.instance !== null && r.problema.instance !== undefined) partes.push(`"instance":${textoJson(String(r.problema.instance))}`);
      return this.resposta(r.status, [['Content-Type', 'application/problem+json'], ...extra], `{${partes.join(',')}}`);
    }
    if (r.temValor) {
      if (typeof r.valor === 'string') return this.json(r.status, r.valor, nom('string'), p, extra);
      return this.json(r.status, r.valor, DYN, p, extra);
    }
    return this.resposta(r.status, extra, '');
  }
}

/* ────────────────────────────────────────────────────────────────────────
   A porta de fora
   ──────────────────────────────────────────────────────────────────────── */

/**
 * O `dotnet run` do projeto web: compila, e, se compilar, sobe. O que volta
 * é o processo, vivo ou não, com o terminal até aqui.
 */
export function iniciarAspNet(pasta: PastaCs, opcoes: OpcoesDoAspNet = {}): ProcessoAspNet {
  const leitura = compilarCsharp(pasta, { bibliotecas: BIBLIOTECAS_ASPNET, usings: USINGS_IMPLICITOS_DA_WEB });
  const avisos = ordenarProblemas(leitura.avisos).map(p => problemaNoTerminal(p, pasta, 'warning'));
  if (leitura.problemas.length || !leitura.analise) {
    const erro = ordenarProblemas(leitura.problemas).map(p => problemaNoTerminal(p, pasta)).join('\n');
    const estado: EstadoDoAspNet = { saida: '', erro, semFim: false, avisos, compilou: false, portas: [], rotas: [], vivo: false, bancos: opcoes.bancos ?? {}, disco: { ...(opcoes.disco ?? {}) } };
    return { estado: () => estado, pedir: p => ({ falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` }), parar: () => undefined, leitura };
  }
  const s = new Servidor(leitura, pasta, opcoes);
  s.subir();
  return {
    leitura,
    estado: () => ({
      saida: s.ex.saida,
      erro: s.erro,
      semFim: s.semFim,
      avisos,
      compilou: true,
      portas: s.ouvindo ? [Number(new URL(s.url).port || 80)] : [],
      rotas: s.rotas.map(r => ({ metodo: r.metodo, caminho: r.molde.texto })),
      vivo: s.ouvindo,
      bancos: s.bancos,
      disco: Object.fromEntries(s.ex.disco),
    }),
    pedir: p => s.pedir(p),
    parar: () => s.parar(),
  };
}

