import { Objeto, Colecao, Tarefa, EnumValor, ExcecaoCs, type Valor } from './csharpObjetos';
import { nom, semAnul, DYN } from './csharpTipos';
import type { Executor } from './csharpExecucao';
import type { Nativo } from './csharpNativos';
import { pedirNaRede, ehFalhaExterna, textoDoStatus } from './redeExterna';
import { deJson, ErroDoLeitor, ErroDeConversao } from './jsonDoDotnet';

/**
 * O pedaço do .NET que fala com o lado de fora do programa: o disco
 * (`System.IO`), o ambiente (`Environment`) e a rede (`HttpClient`).
 *
 * É o que a API da CC-BE006 precisa — o log num arquivo, a chave numa
 * variável de ambiente, a consulta à BrasilAPI — e as mensagens são as do
 * .NET 8 no Linux, conferidas em `csharpSimulado.test.ts` contra o SDK de
 * verdade: `Could not find a part of the path` para a pasta que não existe,
 * `Name or service not known (host:80)` para o nome que não se resolve, e
 * `Response status code does not indicate success: 503 (Service
 * Unavailable).` para o serviço fora do ar.
 *
 * O caminho é relativo à pasta do projeto, como o diretório de trabalho do
 * `dotnet run`, e as mensagens o escrevem inteiro, como o .NET escreve.
 *
 * A rede é a de `redeExterna.ts`, a mesma do Node da CC-BE006. O `async`
 * deste simulador roda até o fim na hora, e a resposta guardada também chega
 * na hora: o `await` devolve o que a internet devolveria.
 */

const relativo = (ex: Executor, caminho: string) => {
  let c = String(caminho).replace(/\\/g, '/');
  if (c.startsWith(`${ex.pasta}/`)) c = c.slice(ex.pasta.length + 1);
  while (c.startsWith('./')) c = c.slice(2);
  return c.replace(/\/+$/, '');
};
const absoluto = (ex: Executor, rel: string) => `${ex.pasta}/${rel}`;

const ehPasta = (ex: Executor, rel: string) => rel === '' || ex.pastasCriadas.has(rel)
  || [...ex.disco.keys()].some(n => n.startsWith(`${rel}/`));

const pastaDe = (rel: string) => (rel.includes('/') ? rel.slice(0, rel.lastIndexOf('/')) : '');

function gravar(ex: Executor, caminho: Valor, texto: string, acrescentar: boolean) {
  if (caminho === null || caminho === undefined) ex.lancar('ArgumentNullException', 'Value cannot be null. (Parameter \'path\')', { ParamName: 'path' });
  const rel = relativo(ex, String(caminho));
  if (!ehPasta(ex, pastaDe(rel))) ex.lancar('DirectoryNotFoundException', `Could not find a part of the path '${absoluto(ex, rel)}'.`);
  ex.disco.set(rel, (acrescentar ? ex.disco.get(rel) ?? '' : '') + texto);
}

function ler(ex: Executor, caminho: Valor): string {
  const rel = relativo(ex, String(caminho));
  const t = ex.disco.get(rel);
  if (t === undefined) {
    if (!ehPasta(ex, pastaDe(rel))) ex.lancar('DirectoryNotFoundException', `Could not find a part of the path '${absoluto(ex, rel)}'.`);
    ex.lancar('FileNotFoundException', `Could not find file '${absoluto(ex, rel)}'.`, { FileName: absoluto(ex, rel) });
  }
  return t;
}

/* ── A rede ── */

function statusEnum(ex: Executor, n: number): EnumValor {
  const info = ex.tipoDaBiblioteca('HttpStatusCode');
  const i = info.valores.findIndex((nome, j) => ex.valorDoEnum(info, nome, j) === n);
  return new EnumValor(info, i >= 0 ? info.valores[i] : String(n), n);
}

/** Um erro de rede do .NET, como o `await` o entrega: já lançado, como de uma tarefa que falhou. */
function falhaDeRede(ex: Executor, mensagem: string, statusCode?: number): Tarefa {
  try {
    ex.lancar('HttpRequestException', mensagem, statusCode === undefined ? {} : { StatusCode: statusEnum(ex, statusCode) });
  } catch (e) {
    if (e instanceof ExcecaoCs) return new Tarefa(null, e);
    throw e;
  }
}

/** O pedido de verdade: devolve a resposta, ou a tarefa que falhou. */
function pedir(ex: Executor, endereco: Valor): Objeto | Tarefa {
  if (endereco === null || endereco === undefined) {
    try { ex.lancar('InvalidOperationException', 'An invalid request URI was provided. Either the request URI must be an absolute URI or BaseAddress must be set.'); } catch (e) {
      if (e instanceof ExcecaoCs) return new Tarefa(null, e);
      throw e;
    }
  }
  let url: URL;
  try { url = new URL(String(endereco)); } catch {
    try { ex.lancar('InvalidOperationException', 'An invalid request URI was provided. Either the request URI must be an absolute URI or BaseAddress must be set.'); } catch (e) {
      if (e instanceof ExcecaoCs) return new Tarefa(null, e);
      throw e;
    }
  }
  const porta = url.port || (url.protocol === 'https:' ? '443' : '80');
  if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return falhaDeRede(ex, `Connection refused (${url.hostname}:${porta})`);
  const r = pedirNaRede(url.href, { modo: ex.rede });
  if (ehFalhaExterna(r)) {
    const texto = r.codigo === 'ENOTFOUND' ? 'Name or service not known' : 'Resource temporarily unavailable';
    return falhaDeRede(ex, `${texto} (${url.hostname}:${porta})`);
  }
  const conteudo = new Objeto(ex.tipoDaBiblioteca('HttpContent'));
  conteudo.campos.set('__texto', r.corpo);
  const resposta = new Objeto(ex.tipoDaBiblioteca('HttpResponseMessage'));
  resposta.campos.set('StatusCode', statusEnum(ex, r.status));
  resposta.campos.set('IsSuccessStatusCode', r.status >= 200 && r.status < 300);
  resposta.campos.set('ReasonPhrase', r.statusText || textoDoStatus(r.status) || null);
  resposta.campos.set('Content', conteudo);
  return resposta;
}

const naoDeuCerto = (resposta: Objeto) => {
  const st = resposta.campos.get('StatusCode') as EnumValor;
  return `Response status code does not indicate success: ${st.num} (${String(resposta.campos.get('ReasonPhrase') ?? '')}).`;
};

/** As propriedades que só leem o que o objeto guarda. */
const campo = (nome: string): Nativo => (_ex, este) => (este as Objeto).campos.get(nome) ?? null;

export const NATIVOS_DO_SISTEMA: Record<string, Nativo> = {
  'DirectoryInfo.Name.get': campo('Name'),
  'DirectoryInfo.FullName.get': campo('FullName'),
  'DirectoryInfo.Exists.get': campo('Exists'),
  'FileNotFoundException.FileName.get': campo('FileName'),
  'HttpRequestException.StatusCode.get': campo('StatusCode'),
  'HttpResponseMessage.StatusCode.get': campo('StatusCode'),
  'HttpResponseMessage.IsSuccessStatusCode.get': campo('IsSuccessStatusCode'),
  'HttpResponseMessage.ReasonPhrase.get': campo('ReasonPhrase'),
  'HttpResponseMessage.Content.get': campo('Content'),

  /* ── Environment ── */
  'Environment.GetEnvironmentVariable': (ex, _e, [nome]) => {
    if (nome === null || nome === undefined) ex.lancar('ArgumentNullException', 'Value cannot be null. (Parameter \'variable\')', { ParamName: 'variable' });
    return ex.env[String(nome)] ?? null;
  },
  'Environment.NewLine.get': () => '\n',
  'Environment.CurrentDirectory.get': ex => ex.pasta,

  /* ── File ── */
  'File.ReadAllText': (ex, _e, [c]) => ler(ex, c),
  'File.ReadAllLines': (ex, _e, [c]) => {
    const linhas = ler(ex, c).split('\n');
    if (linhas[linhas.length - 1] === '') linhas.pop();
    return new Colecao('Array', linhas.map(l => l.replace(/\r$/, '')), nom('string'));
  },
  'File.WriteAllText': (ex, _e, [c, t]) => { gravar(ex, c, t === null || t === undefined ? '' : String(t), false); return undefined; },
  'File.AppendAllText': (ex, _e, [c, t]) => { gravar(ex, c, t === null || t === undefined ? '' : String(t), true); return undefined; },
  'File.Exists': (ex, _e, [c]) => c !== null && c !== undefined && ex.disco.has(relativo(ex, String(c))),
  'File.Delete': (ex, _e, [c]) => {
    const rel = relativo(ex, String(c));
    if (!ehPasta(ex, pastaDe(rel))) ex.lancar('DirectoryNotFoundException', `Could not find a part of the path '${absoluto(ex, rel)}'.`);
    ex.disco.delete(rel);
    return undefined;
  },

  /* ── Directory e Path ── */
  'Directory.CreateDirectory': (ex, _e, [c]) => {
    const rel = relativo(ex, String(c));
    const partes = rel.split('/');
    for (let i = 1; i <= partes.length; i++) ex.pastasCriadas.add(partes.slice(0, i).join('/'));
    const d = new Objeto(ex.tipoDaBiblioteca('DirectoryInfo'));
    d.campos.set('Name', partes[partes.length - 1]);
    d.campos.set('FullName', absoluto(ex, rel));
    d.campos.set('Exists', true);
    return d;
  },
  'Directory.Exists': (ex, _e, [c]) => c !== null && c !== undefined && ehPasta(ex, relativo(ex, String(c))),
  'Path.Combine': (_ex, _e, partes) => partes.map(String).reduce((a, b) => (b.startsWith('/') ? b : a === '' ? b : `${a.replace(/\/$/, '')}/${b}`), ''),
  'Path.GetFileName': (_ex, _e, [c]) => (c === null || c === undefined ? null : String(c).split('/').pop() ?? ''),
  'Path.GetDirectoryName': (_ex, _e, [c]) => {
    if (c === null || c === undefined) return null;
    const s = String(c);
    return s.includes('/') ? s.slice(0, s.lastIndexOf('/')) : '';
  },

  /* ── HttpClient ── */
  'HttpClient..new': ex => new Objeto(ex.tipoDaBiblioteca('HttpClient')),
  'HttpClient.Dispose': () => undefined,
  'HttpClient.Timeout.get': (ex, este) => (este as Objeto).campos.get('Timeout') ?? ex.corpoNativo('TimeSpan.FromSeconds')?.(ex, null, [100], { m: null, tipos: [] }) ?? null,
  'HttpClient.Timeout.set': (_ex, este, [v]) => { (este as Objeto).campos.set('Timeout', v); return undefined; },
  'HttpClient.GetAsync': (ex, _e, [u]) => {
    const r = pedir(ex, u);
    return r instanceof Tarefa ? r : new Tarefa(r, null, nom('Task', [nom('HttpResponseMessage')]));
  },
  'HttpClient.GetStringAsync': (ex, _e, [u]) => {
    const r = pedir(ex, u);
    if (r instanceof Tarefa) return r;
    if (!r.campos.get('IsSuccessStatusCode')) return falhaDeRede(ex, naoDeuCerto(r), (r.campos.get('StatusCode') as EnumValor).num);
    return new Tarefa(((r.campos.get('Content') as Objeto).campos.get('__texto')) as string);
  },
  'HttpClientJsonExtensions.GetFromJsonAsync': (ex, _e, [, u], info) => {
    const r = pedir(ex, u);
    if (r instanceof Tarefa) return r;
    if (!r.campos.get('IsSuccessStatusCode')) return falhaDeRede(ex, naoDeuCerto(r), (r.campos.get('StatusCode') as EnumValor).num);
    const t = info.genericos?.get('TValue') ?? (info.ret ? (semAnul(info.ret) as { args?: unknown[] }).args?.[0] : undefined) ?? DYN;
    return lerJson(ex, (r.campos.get('Content') as Objeto).campos.get('__texto') as string, t as never);
  },
  'HttpResponseMessage.EnsureSuccessStatusCode': (ex, este) => {
    const r = este as Objeto;
    if (!r.campos.get('IsSuccessStatusCode')) ex.lancar('HttpRequestException', naoDeuCerto(r), { StatusCode: r.campos.get('StatusCode') as Valor });
    return r;
  },
  'HttpResponseMessage.Dispose': () => undefined,
  'HttpContent.ReadAsStringAsync': (_ex, este) => new Tarefa((este as Objeto).campos.get('__texto') as string),
  'HttpContent.Dispose': () => undefined,
  'HttpContentJsonExtensions.ReadFromJsonAsync': (ex, _e, [c], info) => {
    const t = info.genericos?.get('T') ?? DYN;
    return lerJson(ex, (c as Objeto).campos.get('__texto') as string, t);
  },
};

/**
 * O corpo da resposta lido como JSON. O que não é JSON — a página de erro em
 * HTML que um serviço fora do ar devolve — vira a JsonException do .NET, na
 * tarefa: é o await que a lança, onde o catch de quem chamou a apanha.
 */
function lerJson(ex: Executor, texto: string, t: Parameters<typeof deJson>[2]): Tarefa {
  try {
    return new Tarefa(deJson(ex, texto, t));
  } catch (e) {
    if (e instanceof ErroDoLeitor || e instanceof ErroDeConversao) {
      const caminho = 'caminho' in e && typeof e.caminho === 'string' ? e.caminho : '$';
      const obj = ex.criarExcecao('JsonException', `${e.mensagem} Path: ${caminho} | LineNumber: ${e.linha} | BytePositionInLine: ${e.posicao}.`);
      return new Tarefa(null, ex.excecao(obj));
    }
    throw e;
  }
}
