import type { PacoteDoR } from '../../scripts/pacotesDoR.mjs';
import { BIBLIOTECA, instalarPacotesDoR, semControle, type WebRDaSessao } from './nucleoDoR';
import { fechoNaLista } from './fechoDoR';
import { textoDoStatus, type FalhaExterna, type RespostaExterna } from './redeExterna';

/**
 * O `Rscript` da CC-BE006: um programa de R rodado de ponta a ponta, como no
 * terminal do clube, no R de verdade do webR.
 *
 * ── O R é o de verdade; o que se imita é o Rscript em volta ──────────────
 * Não há processo no navegador para abrir um `Rscript`. O que há é o console
 * do R, e o Rscript é o console lendo o arquivo: o R lê uma expressão, roda,
 * imprime o aviso que ela deixou, e lê a seguinte. Então o programa entra no
 * console, uma expressão completa por vez, e quem escreve "Warning message:",
 * "In addition:", "There were 12 warnings" e "Error in g(x) : deu errado" é o
 * próprio R. O "Calls: f -> g" que só o Rscript mostra é a opção
 * `showErrorCalls`, que o R liga sozinho fora do console e aqui se liga à mão;
 * `sys.nframe()` é 0 no nível de cima, e é por isso que o
 * `if (sys.nframe() == 0)` do fluxo funciona aqui como lá.
 *
 * O que o console não faz e o Rscript faz, se faz aqui, conferido contra o
 * Rscript de verdade em `rscriptDeVerdade.test.ts`:
 *
 * - **para no primeiro erro**, escreve "Execution halted" e sai com 1. O
 *   console seguiria para a linha de baixo. Quem avisa do erro é a opção
 *   `error`, que o R chama depois de escrever a mensagem;
 * - **`quit(status = n)`** sai com n. O `quit` do R encerraria o webR inteiro;
 * - **o arquivo que acaba no meio de uma expressão** dá "Error: unexpected end
 *   of input". O console ficaria esperando o resto com "+ ".
 *
 * ── A rede é a guardada, e o pedido novo recomeça a execução ─────────────
 * O `download.file` do R é trocado por um que lê a resposta de uma tabela, com
 * as mensagens do libcurl: "trying URL", a barra de 50 sinais de igual, e no
 * 503 o aviso com o status seguido do erro "cannot open URL" (a resposta de
 * erro da rede guardada vem sem Content-Length: com ele, o libcurl do R 4.3
 * põe antes um aviso "downloaded length 0 != reported length 0", que é
 * defeito daquela versão e tiraria o 503 do primeiro aviso). A tabela vem de
 * `redeExterna.ts`, que mora fora do R — e o R, no meio de um comando, não tem
 * como esperar a resposta de fora. Por isso o endereço que a tabela ainda não
 * tem interrompe a execução (o "abort" do R, que nenhum `tryCatch` pega), a
 * resposta entra na tabela, e a execução recomeça do zero com a pasta como
 * estava. O programa é o mesmo e a rede responde igual, então ele chega ao
 * mesmo ponto e passa. Só a última volta aparece na tela.
 *
 * ── Entre execuções, o R volta ao começo ─────────────────────────────────
 * O webR vive entre um comando e outro, porque ligar o R de novo custa
 * segundos. O que um Rscript novo não teria é limpo antes de cada execução: as
 * variáveis, os pacotes anexados pelo programa, as opções, as variáveis de
 * ambiente, as conexões abertas e a pasta de trabalho.
 */

export const PASTA_DO_RSCRIPT = '/home/web_user/fluxo';
const PASTA_DA_REDE = '/trilha/rede';

/** Quantas vezes a execução pode recomeçar por um endereço novo. */
const VOLTAS_MAXIMAS = 40;
/** Quanto um comando pode rodar antes de o R ser interrompido. */
export const PRAZO_DO_RSCRIPT_MS = 30_000;

/** O R da sessão, na parte que o Rscript usa. */
export type RDoRscript = Pick<WebRDaSessao, 'init' | 'read' | 'writeConsole' | 'interrupt' | 'close' | 'evalRVoid' | 'evalRString' | 'FS'>;

export interface OpcoesDoRscript {
  criarWebR: () => RDoRscript;
  lerPacote: (arquivo: string) => Promise<Uint8Array>;
  pacotes: PacoteDoR[];
  prazoMs?: number;
}

/** O que a rede responde a um pedido do programa. */
export type PedirNaRede = (url: string, cabecalhos: [string, string][]) => RespostaExterna | FalhaExterna;

export interface ExecucaoDoRscript {
  /** `{ arquivo: 'fluxo.R' }` para `Rscript fluxo.R`; `{ expressao }` para `Rscript -e`. */
  comando: { arquivo: string } | { expressao: string };
  arquivos: Record<string, string>;
  binarios?: Record<string, Uint8Array>;
  ambiente?: Record<string, string>;
  /** Quem responde ao `download.file`. Muda a tabela inteira quando muda a chave. */
  rede: { chave: string; pedir: PedirNaRede };
}

export interface LinhaDoRscript { tipo: 'saida' | 'erro'; texto: string }

export interface ResultadoDoRscript {
  saida: string;
  erro: string;
  /** As duas correntes na ordem em que saíram, como o terminal mostra. */
  linhas: LinhaDoRscript[];
  codigo: number;
  arquivos: Record<string, string>;
  binarios: Record<string, Uint8Array>;
}

export interface LimiteDoRscript { limite: string }

/*
  O núcleo, em R, anexado como "tools:trilha": fica no caminho de busca antes
  dos pacotes do R, e é assim que o `download.file` e o `quit` daqui vencem os
  de lá. O `download.file` é trocado também dentro do pacote utils, para o
  `utils::download.file` escrito por extenso cair no mesmo lugar.
*/
const NUCLEO_DO_RSCRIPT = String.raw`
local({
  amb <- attach(NULL, name = "tools:trilha")
  est <- new.env()
  est$rede <- new.env()
  est$pendente <- NULL
  est$saida <- NULL
  est$erro <- FALSE
  assign(".estado", est, envir = amb)

  dir.create("${BIBLIOTECA}", recursive = TRUE, showWarnings = FALSE)
  .libPaths(c("${BIBLIOTECA}", .libPaths()))

  chave <- function(url, cabecalhos) {
    if (length(cabecalhos)) {
      nomes <- tolower(names(cabecalhos))
      ordem <- order(nomes)
      paste0(url, "\n", paste0(nomes[ordem], ": ", unname(cabecalhos)[ordem], collapse = "\n"))
    } else url
  }

  # O tamanho como o libcurl do R o escreve.
  tamanho <- function(n, prefixo) {
    if (n > 1024 * 1024) sprintf("%s%.0f bytes (%.1f MB)", prefixo, n, n / 1024 / 1024)
    else if (n > 10240) sprintf("%s%d bytes (%d KB)", prefixo, as.integer(n), as.integer(n / 1024))
    else sprintf("%s%d bytes", prefixo, as.integer(n))
  }
  baixado <- function(n) {
    if (n > 1024 * 1024) sprintf("downloaded %.1f MB\n\n", n / 1024 / 1024)
    else if (n > 10240) sprintf("downloaded %d KB\n\n", as.integer(n / 1024))
    else sprintf("downloaded %d bytes\n\n", as.integer(n))
  }

  download.file <- function(url, destfile, method, quiet = FALSE, mode = "w",
                            cacheOK = TRUE, extra = getOption("download.file.extra"),
                            headers = NULL, ...) {
    # O arquivo de destino abre antes de o pedido sair, como no libcurl do R.
    if (!dir.exists(dirname(destfile))) {
      warning(sprintf("URL %s: cannot open destfile '%s', reason 'No such file or directory'", url, destfile))
      warning("download had nonzero exit status")
      return(invisible(1L))
    }
    est <- get(".estado", "tools:trilha")
    r <- est$rede[[get(".chave", "tools:trilha")(url, headers)]]
    if (is.null(r)) {
      est$pendente <- list(chave = get(".chave", "tools:trilha")(url, headers), url = url,
        cabecalhos = as.list(if (length(headers)) headers else character()))
      invokeRestart("abort")
    }
    if (!quiet) cat(sprintf("trying URL '%s'\n", url), file = stderr())
    if (!is.null(r$falha)) {
      warning(sprintf("URL '%s': status was '%s'", url, r$falha))
      stop(sprintf("cannot open URL '%s'", url))
    }
    if (r$status >= 400) {
      warning(sprintf("cannot open URL '%s': HTTP status was '%d %s'", url, r$status, r$texto))
      stop(sprintf("cannot open URL '%s'", url))
    }
    file.copy(r$arquivo, destfile, overwrite = TRUE)
    if (!quiet) {
      cat(get(".tamanho", "tools:trilha")(r$bytes, sprintf("Content type '%s' length ", r$tipo)), "\n",
        strrep("=", 50), "\n", get(".baixado", "tools:trilha")(r$bytes), sep = "", file = stderr())
    }
    invisible(0L)
  }

  quit <- function(save = "default", status = 0, runLast = TRUE) {
    est <- get(".estado", "tools:trilha")
    est$saida <- as.integer(status)
    invokeRestart("abort")
  }

  assign(".chave", chave, envir = amb)
  assign(".tamanho", tamanho, envir = amb)
  assign(".baixado", baixado, envir = amb)
  assign("download.file", download.file, envir = amb)
  assign("quit", quit, envir = amb)
  assign("q", quit, envir = amb)
  for (onde in list(asNamespace("utils"), as.environment("package:utils"))) {
    unlockBinding("download.file", onde)
    assign("download.file", download.file, envir = onde)
    lockBinding("download.file", onde)
  }

  options(showErrorCalls = TRUE, width = 80,
    error = function() assign("erro", TRUE, envir = get(".estado", "tools:trilha")))
  est$busca <- search()
  est$opcoes <- options()
  est$ambiente <- Sys.getenv()
  est$conexoes <- getAllConnections()
  est$sinks <- sink.number()

  # Um Rscript novo: sem variáveis, sem os pacotes que o programa anexou, com as
  # opções e o ambiente de fábrica, sem conexões, na pasta do projeto.
  assign(".reiniciar", function(pasta, ambiente) suppressWarnings({
    setwd("/")
    rm(list = ls(globalenv(), all.names = TRUE), envir = globalenv())
    for (p in rev(setdiff(search(), est$busca))) try(detach(p, character.only = TRUE), silent = TRUE)
    novas <- setdiff(names(options()), names(est$opcoes))
    if (length(novas)) options(stats::setNames(rep(list(NULL), length(novas)), novas))
    options(est$opcoes)
    while (sink.number() > est$sinks) sink()
    # Só as conexões que o programa abriu: as do webR, abertas antes, ficam.
    for (n in setdiff(getAllConnections(), est$conexoes)) try(close(getConnection(n)), silent = TRUE)
    invisible(gc())
    sobrando <- setdiff(names(Sys.getenv()), names(est$ambiente))
    if (length(sobrando)) Sys.unsetenv(sobrando)
    do.call(Sys.setenv, as.list(est$ambiente))
    if (length(ambiente)) do.call(Sys.setenv, as.list(ambiente))
    unlink(pasta, recursive = TRUE)
    dir.create(pasta, recursive = TRUE)
    est$pendente <- NULL
    est$saida <- NULL
    est$erro <- FALSE
    invisible()
  }), envir = amb)

  assign(".entrar", function(pasta) setwd(pasta), envir = amb)

  # Uma expressão está completa, incompleta ou errada? É a pergunta que o
  # console faz antes de rodar, feita aqui antes de mandar a ele.
  assign(".completa", function(texto) {
    r <- tryCatch({ parse(text = texto, keep.source = FALSE); "completa" }, error = function(e) {
      m <- conditionMessage(e)
      if (grepl("unexpected end of input|INCOMPLETE_STRING", m)) "incompleta" else "errada"
    })
    r
  }, envir = amb)

  assign(".situacao", function() {
    p <- est$pendente
    paste0("{\"erro\":", if (isTRUE(est$erro)) "true" else "false",
      ",\"saida\":", if (is.null(est$saida)) "null" else est$saida,
      ",\"pendente\":", if (is.null(p)) "null" else paste0("{\"chave\":", deparse1s(p$chave),
        ",\"url\":", deparse1s(p$url), ",\"cabecalhos\":[",
        paste0(vapply(names(p$cabecalhos), function(n) paste0("[", deparse1s(n), ",", deparse1s(p$cabecalhos[[n]]), "]"), ""), collapse = ","),
        "]}"), "}")
  }, envir = amb)

  # Uma cadeia de R como texto JSON: escapes de barra, aspas e controle.
  deparse1s <- function(s) {
    s <- enc2utf8(as.character(s))
    s <- gsub("\\\\", "\\\\\\\\", s)
    s <- gsub("\"", "\\\\\"", s)
    s <- gsub("\n", "\\\\n", s)
    s <- gsub("\r", "\\\\r", s)
    s <- gsub("\t", "\\\\t", s)
    paste0("\"", s, "\"")
  }

  assign(".registrar", function(chave, resposta) assign(chave, resposta, envir = est$rede), envir = amb)
  assign(".esquecer", function() { rm(list = ls(est$rede, all.names = TRUE), envir = est$rede); invisible() }, envir = amb)
  assign(".pasta", function(pasta) {
    nomes <- list.files(pasta, recursive = TRUE, all.files = TRUE, no.. = TRUE)
    nomes <- nomes[!dir.exists(file.path(pasta, nomes))]
    paste0("[", paste0(vapply(nomes, deparse1s, ""), collapse = ","), "]")
  }, envir = amb)
})
invisible()
`;

const aspas = (s: string) => JSON.stringify(s);
const decodificar = new TextDecoder('utf-8', { fatal: true });
const codificar = new TextEncoder();

/** Os pacotes que o programa pede, pelo que está escrito: `library(x)`, `require(x)` e `x::`. */
export function pacotesPedidos(textos: string[]): string[] {
  const nomes = new Set<string>();
  for (const t of textos) {
    for (const m of t.matchAll(/\b(?:library|require|requireNamespace)\s*\(\s*["']?([A-Za-z][A-Za-z0-9.]*)/g)) nomes.add(m[1]);
    for (const m of t.matchAll(/\b([A-Za-z][A-Za-z0-9.]*):::?/g)) nomes.add(m[1]);
  }
  return [...nomes];
}

/** As expressões de um texto de R, como o console as lê: uma linha por vez, até ficar completa. */
interface Pedaco { linhas: string[]; situacao: 'completa' | 'incompleta' | 'errada' }

export class Rscript {
  private r: RDoRscript | null = null;
  private ligando: Promise<void> | null = null;
  private instalados = new Set<string>();
  private chaveDaRede: string | null = null;
  private registradas = 0;
  private fila: Promise<unknown> = Promise.resolve();

  constructor(private readonly opcoes: OpcoesDoRscript) {}

  private emFila<T>(f: () => Promise<T>): Promise<T> {
    const vez = this.fila.then(f, f);
    this.fila = vez.catch(() => {});
    return vez;
  }

  private async ligado(): Promise<RDoRscript> {
    if (!this.ligando) {
      this.ligando = (async () => {
        const r = this.opcoes.criarWebR();
        await r.init();
        await this.lerAtePrompt(r, Infinity);
        await r.evalRVoid(NUCLEO_DO_RSCRIPT);
        await r.FS.mkdir('/trilha').catch(() => {});
        await r.FS.mkdir(PASTA_DA_REDE).catch(() => {});
        this.r = r;
        this.instalados = new Set();
        this.chaveDaRede = null;
      })();
    }
    await this.ligando;
    return this.r!;
  }

  private async lerAtePrompt(r: RDoRscript, prazo: number): Promise<{ linhas: LinhaDoRscript[]; venceu: boolean; prompt: string }> {
    const linhas: LinhaDoRscript[] = [];
    const fim = Date.now() + prazo;
    for (;;) {
      const restante = fim - Date.now();
      const m = await Promise.race([
        r.read(),
        new Promise<null>(res => setTimeout(() => res(null), Math.max(0, Math.min(restante, 2 ** 31 - 1)))),
      ]);
      if (m === null) return { linhas, venceu: true, prompt: '' };
      if (m.type === 'prompt') return { linhas, venceu: false, prompt: String(m.data) };
      if (m.type === 'stdout') linhas.push({ tipo: 'saida', texto: semControle(String(m.data)) });
      else if (m.type === 'stderr') linhas.push({ tipo: 'erro', texto: semControle(String(m.data)) });
      else if (m.type === 'closed') return { linhas, venceu: true, prompt: '' };
    }
  }

  /** Os pedaços do programa: cada um, uma expressão completa, ou o que sobrou no fim. */
  private async pedacos(r: RDoRscript, texto: string): Promise<Pedaco[]> {
    const linhas = texto.replace(/\r\n?/g, '\n').split('\n');
    if (linhas.length && linhas[linhas.length - 1] === '') linhas.pop();
    const pedacos: Pedaco[] = [];
    let atual: string[] = [];
    for (const linha of linhas) {
      atual.push(linha);
      const situacao = await r.evalRString(`get(".completa", "tools:trilha")(${aspas(atual.join('\n'))})`) as Pedaco['situacao'];
      if (situacao === 'incompleta') continue;
      pedacos.push({ linhas: atual, situacao });
      atual = [];
      if (situacao === 'errada') return pedacos;
    }
    if (atual.length) pedacos.push({ linhas: atual, situacao: 'incompleta' });
    return pedacos;
  }

  private async instalar(r: RDoRscript, textos: string[]) {
    const lista = new Set(this.opcoes.pacotes.map(p => p.nome));
    const pedidos = pacotesPedidos(textos).filter(n => lista.has(n) && !this.instalados.has(n));
    if (!pedidos.length) return;
    const faltam = fechoNaLista(this.opcoes.pacotes, pedidos).filter(p => !this.instalados.has(p.nome));
    await instalarPacotesDoR(r, faltam, this.opcoes.lerPacote);
    for (const p of faltam) this.instalados.add(p.nome);
  }

  private async gravar(r: RDoRscript, caminho: string, dados: Uint8Array) {
    const partes = caminho.split('/').filter(Boolean);
    let pasta = '';
    for (const p of partes.slice(0, -1)) {
      pasta += `/${p}`;
      await r.FS.mkdir(pasta).catch(() => {});
    }
    await r.FS.writeFile(caminho, dados);
  }

  private async responder(r: RDoRscript, pendente: { chave: string; url: string; cabecalhos: [string, string][] }, pedir: PedirNaRede) {
    const resposta = pedir(pendente.url, pendente.cabecalhos);
    let valor: string;
    if ('falha' in resposta) {
      /* O libcurl não distingue o nome que não existe do nome que não se resolve por falta de rede.
         A frase é a do libcurl de hoje; o de antes escrevia "Couldn't resolve host name", e o R
         repete a de quem estiver instalado. */
      valor = 'list(falha = "Could not resolve hostname")';
    } else {
      const bytes = codificar.encode(resposta.corpo);
      const arquivo = `${PASTA_DA_REDE}/${++this.registradas}`;
      await r.FS.writeFile(arquivo, bytes);
      const tipo = resposta.cabecalhos.find(([k]) => k.toLowerCase() === 'content-type')?.[1] ?? 'application/octet-stream';
      valor = `list(status = ${resposta.status}L, texto = ${aspas(resposta.statusText || textoDoStatus(resposta.status))}, `
        + `tipo = ${aspas(tipo)}, bytes = ${bytes.length}, arquivo = ${aspas(arquivo)})`;
    }
    await r.evalRVoid(`get(".registrar", "tools:trilha")(${aspas(pendente.chave)}, ${valor})`);
  }

  /** Roda o programa como o `Rscript`, e devolve o que ele escreveu e a pasta como ficou. */
  rodar(e: ExecucaoDoRscript): Promise<ResultadoDoRscript | LimiteDoRscript> {
    return this.emFila(async () => {
      let r = await this.ligado();
      const programa = 'arquivo' in e.comando ? e.arquivos[e.comando.arquivo] : e.comando.expressao;
      if (programa === undefined) {
        const nome = (e.comando as { arquivo: string }).arquivo;
        const texto = `Fatal error: cannot open file '${nome}': No such file or directory`;
        return { saida: '', erro: `${texto}\n`, linhas: [{ tipo: 'erro', texto }], codigo: 2, arquivos: { ...e.arquivos }, binarios: { ...(e.binarios ?? {}) } };
      }
      await this.instalar(r, [programa, ...Object.entries(e.arquivos).filter(([n]) => /\.R$/i.test(n)).map(([, t]) => t)]);
      if (this.chaveDaRede !== e.rede.chave) {
        await r.evalRVoid('get(".esquecer", "tools:trilha")()');
        this.chaveDaRede = e.rede.chave;
      }
      const prazo = this.opcoes.prazoMs ?? PRAZO_DO_RSCRIPT_MS;
      const ambiente = Object.entries(e.ambiente ?? {}).map(([k, v]) => `${aspas(k)} = ${aspas(v)}`).join(', ');

      const pedacos = await this.pedacos(r, programa);
      for (let volta = 0; volta < VOLTAS_MAXIMAS; volta++) {
        await r.evalRVoid(`get(".reiniciar", "tools:trilha")(${aspas(PASTA_DO_RSCRIPT)}, c(${ambiente}))`);
        for (const [nome, texto] of Object.entries(e.arquivos)) await this.gravar(r, `${PASTA_DO_RSCRIPT}/${nome}`, codificar.encode(texto));
        for (const [nome, dados] of Object.entries(e.binarios ?? {})) await this.gravar(r, `${PASTA_DO_RSCRIPT}/${nome}`, dados);
        await r.evalRVoid(`get(".entrar", "tools:trilha")(${aspas(PASTA_DO_RSCRIPT)})`);

        const linhas: LinhaDoRscript[] = [];
        let codigo = 0;
        let parou = false;
        let recomecar = false;
        for (const pedaco of pedacos) {
          if (pedaco.situacao === 'incompleta') {
            linhas.push({ tipo: 'erro', texto: 'Error: unexpected end of input' });
            parou = true;
            break;
          }
          let lido: Awaited<ReturnType<Rscript['lerAtePrompt']>> = { linhas: [], venceu: false, prompt: '> ' };
          for (const linha of pedaco.linhas) {
            r.writeConsole(linha);
            lido = await this.lerAtePrompt(r, prazo);
            linhas.push(...lido.linhas);
            if (lido.venceu) break;
          }
          if (lido.venceu) {
            r = await this.recomecarOR(r);
            return { limite: `O programa passou de ${prazo / 1000} segundos e foi interrompido: procure um laço que nunca termina.` };
          }
          const s = JSON.parse(await r.evalRString('get(".situacao", "tools:trilha")()')) as {
            erro: boolean; saida: number | null; pendente: { chave: string; url: string; cabecalhos: [string, string][] } | null;
          };
          if (s.pendente) {
            await this.responder(r, s.pendente, e.rede.pedir);
            recomecar = true;
            break;
          }
          if (s.saida !== null) { codigo = s.saida; break; }
          if (s.erro || pedaco.situacao === 'errada') { parou = true; break; }
        }
        if (recomecar) continue;
        if (parou) {
          linhas.push({ tipo: 'erro', texto: 'Execution halted' });
          codigo = 1;
        }
        const pasta = await this.lerPasta(r);
        const juntar = (tipo: LinhaDoRscript['tipo']) => linhas.filter(l => l.tipo === tipo).map(l => `${l.texto}\n`).join('');
        return { saida: juntar('saida'), erro: juntar('erro'), linhas, codigo, ...pasta };
      }
      return { limite: `O programa pediu mais de ${VOLTAS_MAXIMAS} endereços diferentes à rede, e foi interrompido.` };
    });
  }

  private async lerPasta(r: RDoRscript): Promise<{ arquivos: Record<string, string>; binarios: Record<string, Uint8Array> }> {
    const nomes = JSON.parse(await r.evalRString(`get(".pasta", "tools:trilha")(${aspas(PASTA_DO_RSCRIPT)})`)) as string[];
    const arquivos: Record<string, string> = {};
    const binarios: Record<string, Uint8Array> = {};
    for (const nome of nomes) {
      const dados = await r.FS.readFile(`${PASTA_DO_RSCRIPT}/${nome}`);
      try {
        arquivos[nome] = decodificar.decode(dados);
      } catch {
        binarios[nome] = dados;
      }
    }
    return { arquivos, binarios };
  }

  /** O comando que não terminou: sem a interrupção chegar, o R é trocado por um novo. */
  private async recomecarOR(r: RDoRscript): Promise<RDoRscript> {
    r.interrupt();
    const depois = await this.lerAtePrompt(r, 2_000);
    if (!depois.venceu) return r;
    r.close();
    this.r = null;
    this.ligando = null;
    return this.ligado();
  }

  encerrar() {
    this.r?.close();
    this.r = null;
    this.ligando = null;
  }
}
