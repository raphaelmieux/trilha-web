import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import type { PedirNaRede, Rscript, ResultadoDoRscript } from './rscript';
import { rscriptDeTeste } from './rDeTeste';
import { rodarNoRscript, rscriptDisponivel } from './rscriptDeVerdade';

/*
  O Rscript da CC-BE006 contra o Rscript de verdade: cada programa roda nos
  dois, e a saída, os erros e o código de saída têm de ser os mesmos. A rede
  do lado de lá é um servidor local que responde o mesmo que a tabela daqui.
*/

const ROTAS: Record<string, { status: number; texto: string; tipo: string; corpo: string }> = {
  '/ok': { status: 200, texto: 'OK', tipo: 'application/json; charset=utf-8', corpo: '{"pagina":1,"inscricoes":[]}' },
  '/grande': { status: 200, texto: 'OK', tipo: 'application/json; charset=utf-8', corpo: JSON.stringify({ x: 'a'.repeat(20000) }) },
  '/503': { status: 503, texto: 'Service Unavailable', tipo: 'text/html; charset=utf-8', corpo: '<h1>503</h1>' },
  '/401': { status: 401, texto: 'Unauthorized', tipo: 'application/json; charset=utf-8', corpo: '{"erro":"token"}' },
};

let servidor: http.Server;
let base = '';
let r: Rscript;

const pedir: PedirNaRede = url => {
  if (url.includes('.invalid')) return { falha: 'endereco', codigo: 'ENOTFOUND', host: '', mensagem: '' };
  const rota = ROTAS[new URL(url).pathname];
  return { status: rota.status, statusText: rota.texto, cabecalhos: [['content-type', rota.tipo]], corpo: rota.corpo };
};

beforeAll(async () => {
  if (!rscriptDisponivel()) return;
  servidor = http.createServer((req, res) => {
    const rota = ROTAS[new URL(req.url ?? '/', 'http://x').pathname];
    const corpo = Buffer.from(rota.corpo);
    /* A resposta de erro vai sem Content-Length, como a da rede guardada: com
       ele, o libcurl do R 4.3 acrescenta um aviso "downloaded length 0 !=
       reported length 0" antes do status, que é defeito daquela versão. */
    res.writeHead(rota.status, rota.texto, rota.status < 400 ? { 'content-type': rota.tipo, 'content-length': corpo.length } : { 'content-type': rota.tipo });
    res.end(corpo);
  });
  await new Promise<void>(ok => servidor.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  r = await rscriptDeTeste(20_000);
}, 120_000);
afterAll(() => { servidor?.close(); r?.encerrar(); });

const CASOS: [string, () => string][] = [
  ['para no primeiro erro, com o Calls e os avisos', () => [
    'cat("comeco\\n")', 'f <- function(x) g(x)', 'g <- function(x) { warning("cuidado"); stop("deu errado aqui") }',
    'x <- as.integer("a")', 'message("uma mensagem")', 'f(1)', 'cat("nunca\\n")',
  ].join('\n')],
  ['o erro de sintaxe', () => 'cat("um\\n")\nx <- c(1,\n 2)\nx y\ncat("dois\\n")\n'],
  ['o fim no meio de uma expressão', () => 'cat("a\\n")\nx <- function() {\n  1\n'],
  ['quit com status', () => 'message("faltou")\nquit(status = 3)\ncat("x\\n")\n'],
  ['os avisos', () => 'f <- function() warning("w1")\nfor (i in 1:12) f()\ncat("fim\\n")\nlog(-1)\nwarning("solto")\n'],
  ['o erro dentro do tryCatch', () => 'f <- function() stop("ruim")\ntryCatch(f(), error = function(e) stop(e))\n'],
  ['o valor solto é impresso, e o invisível não', () => 'x <- 1:3\nx\ninvisible(x)\nprint("a")\n'],
  ['download.file: baixa, e as linhas do libcurl', () => `download.file("${base}/ok", "a.json")\ncat(readLines("a.json", warn = FALSE), "\\n")\n`],
  ['download.file: o tamanho em KB', () => `download.file("${base}/grande", "g.json")\ncat(file.size("g.json"), "\\n")\n`],
  ['download.file: quieto', () => `download.file("${base}/ok", "a.json", quiet = TRUE)\ncat(file.exists("a.json"), "\\n")\n`],
  ['download.file: o 503 derruba', () => `download.file("${base}/503", "b.json")\n`],
  ['download.file: o 401 no tryCatch', () => `r <- tryCatch(download.file("${base}/401", "b.json", quiet = TRUE), error = function(e) conditionMessage(e))\nprint(r)\ncat(file.exists("b.json"), "\\n")\n`],
  ['download.file: o tryCatch com warning pega o status', () => `r <- tryCatch(download.file("${base}/503", "b.json", quiet = TRUE), warning = function(w) conditionMessage(w))\nprint(r)\n`],
  ['download.file: o nome que não se resolve', () => 'download.file("http://nao-existe.invalid/x", "c.json")\n'],
  ['download.file: a pasta de destino que não existe', () => `x <- download.file("${base}/ok", "nada/a.json")\nprint(x)\n`],
  ['download.file: cabeçalho e utils::', () => `utils::download.file("${base}/ok", "a.json", quiet = TRUE, headers = c(Authorization = "Bearer x"))\ncat("ok\\n")\n`],
];

/* A frase do nome que não se resolve é do libcurl, e não do R: o de antes escrevia
   "Couldn't resolve host name", o de hoje escreve "Could not resolve hostname". O simulador
   segue o de hoje, e a máquina que confere pode ter qualquer dos dois. */
function comLibcurlDeHoje(erro: string): string {
  return erro.replace(/Couldn't resolve host name/g, 'Could not resolve hostname');
}

describe.runIf(rscriptDisponivel())('o Rscript, contra o de verdade', () => {
  it.each(CASOS)('%s', async (_, programa) => {
    const texto = programa();
    const verdade = await rodarNoRscript({ 'a.R': texto });
    const aqui = await r.rodar({ comando: { arquivo: 'a.R' }, arquivos: { 'a.R': texto }, rede: { chave: base, pedir } }) as ResultadoDoRscript;
    expect({ saida: aqui.saida, erro: aqui.erro, codigo: aqui.codigo }).toEqual({ ...verdade, erro: comLibcurlDeHoje(verdade.erro) });
  }, 90_000);
});
