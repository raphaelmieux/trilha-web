import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Rscript, ResultadoDoRscript, LimiteDoRscript, PedirNaRede } from './rscript';
import { pacotesPedidos } from './rscript';
import { rscriptDeTeste } from './rDeTeste';

/*
  O Rscript da CC-BE006 roda no R de verdade do webR, e estas travas conferem
  o que se faz em volta dele. As saídas esperadas foram copiadas do Rscript
  4.3 de verdade; `rscriptDeVerdade.test.ts` as confere de novo no CI.
*/

let r: Rscript;
beforeAll(async () => { r = await rscriptDeTeste(4_000); }, 120_000);
afterAll(() => r?.encerrar());

const semRede: PedirNaRede = () => ({ falha: 'endereco', codigo: 'ENOTFOUND', host: 'x', mensagem: 'x' });
const rodar = async (programa: string, extra: Partial<Parameters<Rscript['rodar']>[0]> = {}) => {
  const res = await r.rodar({ comando: { arquivo: 'a.R' }, arquivos: { 'a.R': programa }, rede: { chave: 'nenhuma', pedir: semRede }, ...extra });
  if ('limite' in res) throw new Error(res.limite);
  return res;
};
const tela = (res: ResultadoDoRscript) => res.linhas.map(l => l.texto).join('\n');

describe('o Rscript', () => {
  it('para no primeiro erro, com o Calls e os avisos que o R escreve', async () => {
    const res = await rodar([
      'cat("comeco\\n")',
      'f <- function(x) g(x)',
      'g <- function(x) { warning("cuidado"); stop("deu errado aqui") }',
      'x <- as.integer("a")',
      'message("uma mensagem")',
      'f(1)',
      'cat("nunca\\n")',
    ].join('\n'));
    expect(res.saida).toBe('comeco\n');
    expect(res.erro).toBe([
      'Warning message:', 'NAs introduced by coercion ', 'uma mensagem',
      'Error in g(x) : deu errado aqui', 'Calls: f -> g', 'In addition: Warning message:', 'In g(x) : cuidado',
      'Execution halted', '',
    ].join('\n'));
    expect(res.codigo).toBe(1);
  });

  it('roda as linhas de antes do erro de sintaxe, e para nele', async () => {
    const res = await rodar('cat("um\\n")\nx <- c(1,\n 2)\nx y\ncat("dois\\n")\n');
    expect(tela(res)).toBe('um\nError: unexpected symbol in "x y"\nExecution halted');
    expect(res.codigo).toBe(1);
  });

  it('o arquivo que acaba no meio de uma expressão', async () => {
    const res = await rodar('cat("a\\n")\nx <- function() {\n  1\n');
    expect(tela(res)).toBe('a\nError: unexpected end of input\nExecution halted');
    expect(res.codigo).toBe(1);
  });

  it('quit(status = n) sai com n, sem "Execution halted"', async () => {
    const res = await rodar('message("faltou")\nquit(status = 3)\ncat("x\\n")\n');
    expect(tela(res)).toBe('faltou');
    expect(res.codigo).toBe(3);
  });

  it('os avisos saem depois de cada expressão, e doze viram uma linha', async () => {
    const res = await rodar('f <- function() warning("w1")\nfor (i in 1:12) f()\ncat("fim\\n")\nlog(-1)\nwarning("solto")\n');
    expect(tela(res)).toBe([
      'There were 12 warnings (use warnings() to see them)', 'fim', '[1] NaN',
      'Warning message:', 'In log(-1) : NaNs produced', 'Warning message:', 'solto ',
    ].join('\n'));
    expect(res.codigo).toBe(0);
  });

  it('sys.nframe() é 0 em cima, e o source de outro arquivo não roda o principal dele', async () => {
    const res = await rodar('source("b.R")\ncat("principal\\n")\n', {
      arquivos: { 'a.R': 'source("b.R")\ncat("principal\\n")\n', 'b.R': 'dobro <- function(x) 2 * x\nif (sys.nframe() == 0) cat("b rodou sozinho\\n")\n' },
    });
    expect(res.saida).toBe('principal\n');
  });

  it('cada execução começa do zero: sem variáveis, sem ambiente de antes, na pasta refeita', async () => {
    await rodar('x <- 10\nSys.setenv(OUTRA = "1")\nwriteLines("a", "sobra.txt")\noptions(digits = 3)\n');
    const res = await rodar('cat(exists("x"), Sys.getenv("OUTRA"), Sys.getenv("TOKEN"), file.exists("sobra.txt"), getOption("digits"), basename(getwd()), "\\n")\n', {
      ambiente: { TOKEN: 'abc' },
    });
    expect(res.saida).toBe('FALSE  abc FALSE 7 fluxo \n');
  });

  it('devolve a pasta como ficou, os binários à parte', async () => {
    const res = await rodar('dir.create("dados")\nwriteLines("olá", "dados/a.txt")\nwriteBin(as.raw(c(0, 255, 1)), "b.bin")\n');
    expect(res.arquivos['dados/a.txt']).toBe('olá\n');
    expect([...res.binarios['b.bin']]).toEqual([0, 255, 1]);
  });

  it('o arquivo que não existe', async () => {
    const res = await r.rodar({ comando: { arquivo: 'nada.R' }, arquivos: {}, rede: { chave: 'x', pedir: semRede } }) as ResultadoDoRscript;
    expect(res.erro).toBe("Fatal error: cannot open file 'nada.R': No such file or directory\n");
    expect(res.codigo).toBe(2);
  });

  it('o laço sem fim é interrompido, e o R seguinte funciona', async () => {
    const res = await r.rodar({ comando: { arquivo: 'a.R' }, arquivos: { 'a.R': 'while (TRUE) {}\n' }, rede: { chave: 'x', pedir: semRede } }) as LimiteDoRscript;
    expect(res.limite).toMatch(/laço que nunca termina/);
    expect((await rodar('cat("de pé\\n")\n')).saida).toBe('de pé\n');
  }, 30_000);
});

describe('o download.file', () => {
  const pedidos: string[] = [];
  const rede: PedirNaRede = (url, cabecalhos) => {
    pedidos.push(`${url} ${JSON.stringify(cabecalhos)}`);
    if (url.endsWith('/503')) return { status: 503, statusText: 'Service Unavailable', cabecalhos: [['content-type', 'text/html']], corpo: 'fora' };
    if (url.includes('nao-existe')) return { falha: 'endereco', codigo: 'ENOTFOUND', host: 'nao-existe', mensagem: '' };
    const corpo = JSON.stringify({ pagina: 1, auth: cabecalhos.find(([k]) => k.toLowerCase() === 'authorization')?.[1] ?? null });
    return { status: 200, statusText: 'OK', cabecalhos: [['content-type', 'application/json; charset=utf-8']], corpo };
  };
  const comRede = (programa: string, chave = 'teste') => rodar(programa, { rede: { chave, pedir: rede } });

  it('baixa com as linhas do libcurl, e o cabeçalho chega', async () => {
    const res = await comRede('download.file("http://127.0.0.1:8766/ok", "a.json", headers = c(Authorization = "Bearer xyz"))\ncat(readLines("a.json", warn = FALSE), "\\n")\n');
    expect(tela(res)).toBe([
      "trying URL 'http://127.0.0.1:8766/ok'",
      "Content type 'application/json; charset=utf-8' length 32 bytes",
      '==================================================',
      'downloaded 32 bytes', '',
      '{"pagina":1,"auth":"Bearer xyz"} ',
    ].join('\n'));
  });

  it('o 503: o aviso com o status, e o erro', async () => {
    const res = await comRede('download.file("http://127.0.0.1:8766/503", "b.json")\n');
    expect(tela(res)).toBe([
      "trying URL 'http://127.0.0.1:8766/503'",
      'Error in download.file("http://127.0.0.1:8766/503", "b.json") : ',
      "  cannot open URL 'http://127.0.0.1:8766/503'",
      'In addition: Warning message:',
      'In download.file("http://127.0.0.1:8766/503", "b.json") :',
      "  cannot open URL 'http://127.0.0.1:8766/503': HTTP status was '503 Service Unavailable'",
      'Execution halted',
    ].join('\n'));
    expect(res.arquivos['b.json']).toBeUndefined();
  });

  it('o nome que não se resolve', async () => {
    const res = await comRede('r <- tryCatch(download.file("http://nao-existe.invalid/x", "c.json", quiet = TRUE), error = function(e) conditionMessage(e))\nprint(r)\n');
    expect(tela(res)).toBe([
      'Warning message:',
      'In download.file("http://nao-existe.invalid/x", "c.json", quiet = TRUE) :',
      "  URL 'http://nao-existe.invalid/x': status was 'Couldn't resolve host name'",
      '[1] "cannot open URL \'http://nao-existe.invalid/x\'"',
    ].join('\n'));
  });

  it('a pasta de destino que não existe avisa duas vezes e não para', async () => {
    const res = await comRede('download.file("http://127.0.0.1:8766/ok", "nada/a.json")\n');
    expect(tela(res)).toBe([
      'Warning messages:',
      '1: In download.file("http://127.0.0.1:8766/ok", "nada/a.json") :',
      "  URL http://127.0.0.1:8766/ok: cannot open destfile 'nada/a.json', reason 'No such file or directory'",
      '2: In download.file("http://127.0.0.1:8766/ok", "nada/a.json") :',
      '  download had nonzero exit status',
    ].join('\n'));
    expect(res.codigo).toBe(0);
  });

  it('o pedido novo recomeça a execução, e só a última volta aparece', async () => {
    pedidos.length = 0;
    const res = await comRede([
      'cat("antes\\n")',
      'for (p in 1:3) download.file(paste0("http://127.0.0.1:8766/ok?pagina=", p), paste0("p", p, ".json"), quiet = TRUE)',
      'cat("depois\\n")',
    ].join('\n'), 'outra');
    expect(res.saida).toBe('antes\ndepois\n');
    expect(Object.keys(res.arquivos).filter(n => n.endsWith('.json')).sort()).toEqual(['p1.json', 'p2.json', 'p3.json']);
    expect(pedidos).toHaveLength(3);
    await comRede('download.file("http://127.0.0.1:8766/ok?pagina=1", "p.json", quiet = TRUE)\n', 'outra');
    expect(pedidos).toHaveLength(3);
  });

  it('nenhum tryCatch pega o recomeço', async () => {
    const res = await comRede('x <- tryCatch(download.file("http://127.0.0.1:8766/ok?nova=1", "a.json", quiet = TRUE), error = function(e) "pegou", finally = cat("finally\\n"))\nprint(x)\n', 'terceira');
    expect(res.saida).toBe('finally\n[1] 0\n');
  });
});

describe('pacotesPedidos', () => {
  it('lê library, require e o ::', () => {
    expect(pacotesPedidos(['library(jsonlite)\nrequire("DBI")\nx <- RSQLite::SQLite()\n# http://x'])).toEqual(['jsonlite', 'DBI', 'RSQLite']);
  });
});
