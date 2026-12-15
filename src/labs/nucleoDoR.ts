/**
 * O R da CC-BE005: o console de verdade, e o que a tela precisa saber dele.
 *
 * ── O console é o REPL do R, e não uma imitação ──────────────────────────
 * O webR roda o R inteiro num worker, com o laço de leitura do próprio R. A
 * sessão escreve uma linha, lê o que o R escreveu até ele pedir a próxima, e
 * a linha seguinte só vai depois do prompt. É por isso que o "+" da linha que
 * continua, o "Warning message:" depois do comando, o "There were 12
 * warnings" e o "Error: unexpected symbol in" saem exatamente como no
 * RStudio: quem os escreve é o R. Escrever um avaliador próprio por cima
 * erraria nos detalhes que a lição manda ler.
 *
 * E é por isso também que "Source" manda `source("analise.R")` ao console,
 * que é o que o botão do RStudio faz: os valores soltos no script não
 * aparecem, porque `source()` não imprime o que não se manda imprimir — e é a
 * primeira surpresa de quem passa do console para o script.
 *
 * ── Enquanto o R espera, a sessão pergunta coisas a ele ──────────────────
 * Entre um comando e outro o worker atende pedidos avulsos, e é assim que se
 * leem o painel Environment, os gráficos e as perguntas das tarefas, sem
 * nada passar pelo console de quem estuda.
 *
 * ── Os gráficos são PNG, e a página aberta continua aberta ───────────────
 * O dispositivo padrão é um `png()` numa pasta da sessão. Depois de cada
 * comando a página aberta é gravada e reaberta com o mesmo desenho, porque no
 * RStudio o `lines()` do comando seguinte desenha em cima do gráfico que já
 * está lá — fechar o dispositivo daria "plot.new has not been called yet". A
 * página que só foi reaberta, sem nada novo, não vira gráfico novo.
 */

import type { PacoteDoR } from '../../scripts/pacotesDoR.mjs';
import { fechoNaLista } from './fechoDoR';
import { descomprimir, lerTar } from './tarDoR';

export const PASTA_DO_PROJETO = '/home/web_user/clube';
const PASTA_DA_SESSAO = '/trilha';
const PASTA_DOS_GRAFICOS = `${PASTA_DA_SESSAO}/graficos`;
export const BIBLIOTECA = `${PASTA_DA_SESSAO}/lib`;

/** O tamanho do painel Plots, em pixels a 96 por polegada. */
export const LARGURA_DO_GRAFICO = 720;
export const ALTURA_DO_GRAFICO = 480;

/** Quanto um comando pode rodar antes de o R ser interrompido. */
export const PRAZO_DO_COMANDO_MS = 30_000;

/*
  O núcleo, em R. Mora num ambiente anexado como "tools:trilha", que é como o
  RStudio pendura as funções dele ("tools:rstudio"): fica no caminho de busca e
  fora do `ls()`, que olha só para o ambiente global.

  Qual função de gráfico de base desenhou a página, e quais rótulos foram
  escritos à mão, a sessão lê da pilha de chamadas no gancho "before.plot.new",
  e não embrulhando hist() e companhia. Embrulhar mudaria o que o R diz: o
  erro de um objeto que não existe sairia "Error in eval(cl, parent.frame())"
  no lugar da mensagem que o RStudio mostra, e digitar hist mostraria o
  embrulho. O título e os rótulos que de fato saíram na página vêm da lista de
  desenho do dispositivo, que guarda o que se desenhou, inclusive o padrão.
*/
export const NUCLEO_DO_R = String.raw`
local({
  amb <- attach(NULL, name = "tools:trilha")
  est <- new.env()
  est$abertura <- 0L
  est$aberturas <- integer()
  est$paginas <- list()
  est$historico <- list()
  est$tipo <- NULL
  est$gg <- NULL
  est$base <- NULL
  est$repete <- -1L
  est$continua <- FALSE
  est$reproduzindo <- FALSE
  est$reaberta <- 0L
  est$visualizar <- list()
  assign(".estado", est, envir = amb)
  GRAFICOS_DE_BASE <- c("hist", "boxplot", "barplot", "plot", "pie", "curve", "dotchart",
    "stripchart", "matplot", "pairs", "mosaicplot", "image", "contour")

  json <- function(x) {
    if (is.null(x)) return("null")
    if (is.list(x)) {
      partes <- vapply(x, json, "")
      if (!is.null(names(x)) && all(nzchar(names(x))))
        return(paste0("{", paste0(vapply(names(x), json1, ""), ":", partes, collapse = ","), "}"))
      return(paste0("[", paste(partes, collapse = ","), "]"))
    }
    if (is.factor(x)) x <- as.character(x)
    if (length(x) == 1L && is.null(names(x)) && !isTRUE(attr(x, "lista"))) return(json1(x))
    paste0("[", paste(vapply(seq_along(x), function(i) json1(x[i]), ""), collapse = ","), "]")
  }
  json1 <- function(v) {
    if (length(v) != 1L) return(json(as.list(v)))
    if (is.na(v)) return("null")
    if (is.logical(v)) return(if (v) "true" else "false")
    if (is.numeric(v)) {
      if (!is.finite(v)) return("null")
      return(format(v, digits = 15, scientific = FALSE, trim = TRUE))
    }
    v <- enc2utf8(as.character(v))
    v <- gsub("\\\\", "\\\\\\\\", v)
    v <- gsub("\"", "\\\\\"", v)
    v <- gsub("\n", "\\\\n", v)
    v <- gsub("\r", "\\\\r", v)
    v <- gsub("\t", "\\\\t", v)
    paste0("\"", v, "\"")
  }
  lista <- function(x) { if (is.null(x)) x <- character(); attr(x, "lista") <- TRUE; x }
  assign(".json", json, envir = amb)
  assign(".lista", lista, envir = amb)

  abrir <- function(...) {
    est$abertura <- est$abertura + 1L
    est$aberturas <- c(est$aberturas, est$abertura)
    grDevices::png(sprintf("${PASTA_DOS_GRAFICOS}/a%04d_%%03d.png", est$abertura),
      width = ${LARGURA_DO_GRAFICO}, height = ${ALTURA_DO_GRAFICO}, res = 96)
    grDevices::dev.control("enable")
    est$dispositivo <- grDevices::dev.cur()
    est$atual <- est$abertura
    # O tipo da página fica: o ggplot chama grid.newpage() antes de haver
    # dispositivo, o gancho anota "grid", e só então o R abre este png.
    # Zerar aqui faria o primeiro ggplot da sessão sair sem nada lido.
    invisible(NULL)
  }
  options(device = abrir)

  # O ggplot2, ao ser anexado numa sessão interativa, mostra uma dica sorteada
  # uma vez em cada dez. No RStudio ela aparece ou não ao acaso; aqui o console
  # é comparado com o texto da lição, e a mesma linha daria duas respostas.
  # Trocar o .onAttach no gancho de carga é o que cala só ela: o carregamento
  # já selou o pacote, e o assignInNamespace é a porta que o R tem para isso.
  setHook(packageEvent("ggplot2", "onLoad"), function(...) {
    try(utils::assignInNamespace(".onAttach", function(...) invisible(), "ggplot2"), silent = TRUE)
  })

  texto <- function(v) {
    if (is.null(v)) return(NULL)
    if (is.language(v) || is.expression(v)) v <- paste(deparse(v), collapse = " ")
    v <- as.character(v)
    if (!length(v) || is.na(v[1])) NULL else paste(v, collapse = " ")
  }

  metricasBase <- function(dl) {
    titulo <- NULL; x <- NULL; y <- NULL
    retangulos <- 0L; pontos <- 0L; linhas <- 0L; cheias <- 0L
    for (it in dl) {
      args <- it[[2]]
      f <- args[[1]]
      nome <- if (is.list(f) && !is.null(f$name)) f$name else ""
      if (nome == "C_title") {
        if (!is.null(texto(args[[2]]))) titulo <- texto(args[[2]])
        if (!is.null(texto(args[[4]]))) x <- texto(args[[4]])
        if (!is.null(texto(args[[5]]))) y <- texto(args[[5]])
      } else if (nome == "C_rect") {
        retangulos <- retangulos + length(args[[2]])
        cheias <- cheias + sum(abs(as.numeric(args[[5]]) - as.numeric(args[[3]])) > 0, na.rm = TRUE)
      } else if (nome == "C_plotXY" || nome == "C_plotxy") {
        xy <- args[[2]]
        tipo <- args[[3]]
        n <- if (is.list(xy) && !is.null(xy$x)) length(xy$x) else 0L
        if (identical(tipo, "l") || identical(tipo, "b") || identical(tipo, "o")) linhas <- linhas + 1L
        if (!identical(tipo, "l") && !identical(tipo, "n")) pontos <- pontos + n
      }
    }
    b <- est$base
    list(
      motor = "base",
      funcao = if (is.null(b)) NULL else b$funcao,
      titulo = titulo, x = x, y = y,
      explicitos = lista(if (is.null(b)) character() else b$explicitos),
      camadas = lista(character()),
      retangulos = retangulos, pontos = pontos, linhas = linhas,
      barras = retangulos, barrasCheias = cheias,
      transformacoes = lista(character())
    )
  }

  metricasGg <- function(p) {
    rot <- tryCatch(as.list(p$labels), error = function(e) list())
    camadas <- vapply(p$layers, function(l) class(l$geom)[1], "")
    estatisticas <- vapply(p$layers, function(l) class(l$stat)[1], "")
    mapa <- tryCatch(names(p$mapping), error = function(e) character())
    construido <- tryCatch(ggplot2::ggplot_build(p)$data, error = function(e) list())
    barras <- 0L; cheias <- 0L; pontos <- 0L
    for (i in seq_along(construido)) {
      d <- construido[[i]]
      if (i <= length(estatisticas) && estatisticas[i] == "StatBin" && !is.null(d$count)) {
        barras <- barras + nrow(d); cheias <- cheias + sum(d$count > 0)
      }
      if (i <= length(camadas) && camadas[i] == "GeomPoint") pontos <- pontos + nrow(d)
    }
    transformacao <- function(eixo) tryCatch({
      e <- p$scales$get_scales(eixo)
      if (is.null(e)) NULL else e$get_transformation()$name
    }, error = function(e) NULL)
    tr <- c(x = transformacao("x"), y = transformacao("y"))
    tr <- tr[!is.na(tr) & tr != "identity"]
    list(
      motor = "ggplot2",
      funcao = "ggplot",
      titulo = texto(rot$title), x = texto(rot$x), y = texto(rot$y),
      explicitos = lista(intersect(c("title", "x", "y"), names(rot))),
      camadas = lista(camadas),
      estatisticas = lista(estatisticas),
      mapeamento = lista(if (is.null(mapa)) character() else mapa),
      facetas = !inherits(p$facet, "FacetNull"),
      barras = barras, barrasCheias = cheias, pontos = pontos,
      transformacoes = lista(if (length(tr)) paste0(names(tr), ":", tr) else character())
    )
  }

  metricas <- function() {
    dl <- grDevices::recordPlot()[[1]]
    if (identical(est$tipo, "grid") && !is.null(est$gg)) metricasGg(est$gg)
    else if (identical(est$tipo, "grid")) list(motor = "grid")
    else metricasBase(dl)
  }

  fecharPagina <- function() {
    if (est$reproduzindo) return(invisible(NULL))
    if (grDevices::dev.cur() > 1L && identical(grDevices::dev.cur(), est$dispositivo)) {
      n <- length(grDevices::recordPlot()[[1]])
      if (n > 0L) {
        m <- metricas()
        m$repetida <- identical(n, est$repete)
        m$continuacao <- est$continua
        m$abertura <- est$atual
        est$paginas[[length(est$paginas) + 1L]] <- m
      }
    }
    est$repete <- -1L
    est$continua <- FALSE
    invisible(NULL)
  }

  quemDesenha <- function() {
    for (cl in sys.calls()) {
      f <- cl[[1]]
      nome <- if (is.symbol(f)) as.character(f)
        else if (is.call(f) && length(f) == 3L && as.character(f[[1]]) %in% c("::", ":::")) as.character(f[[3]])
        else ""
      if (nome %in% GRAFICOS_DE_BASE) {
        return(list(funcao = nome, explicitos = intersect(c("main", "xlab", "ylab"), names(cl))))
      }
    }
    NULL
  }
  setHook("before.plot.new", function(...) {
    fecharPagina()
    est$tipo <- "base"
    est$gg <- NULL
    est$base <- quemDesenha()
  })
  setHook("before.grid.newpage", function(...) {
    fecharPagina()
    est$tipo <- "grid"
    est$gg <- if ("ggplot2" %in% loadedNamespaces()) tryCatch(ggplot2::get_last_plot(), error = function(e) NULL) else NULL
    est$base <- NULL
  })

  assign("View", function(x, title) {
    nome <- if (missing(title)) paste(deparse(substitute(x)), collapse = " ") else title
    d <- as.data.frame(x)
    cab <- utils::head(d, 1000L)
    colunas <- lapply(cab, function(v) {
      v <- if (is.numeric(v)) format(v, trim = TRUE, digits = 7) else as.character(v)
      v[is.na(v)] <- "NA"
      lista(v)
    })
    est$visualizar[[length(est$visualizar) + 1L]] <- list(
      nome = nome, linhas = nrow(d), colunas = lista(names(d)), dados = unname(colunas)
    )
    invisible(NULL)
  }, envir = amb)

  coletar <- function() {
    # A reaberta do comando anterior: reabrir, mais abaixo, troca o número.
    reaberta <- est$reaberta
    if (grDevices::dev.cur() > 1L && identical(grDevices::dev.cur(), est$dispositivo)) {
      gravado <- grDevices::recordPlot()
      n <- length(gravado[[1]])
      if (n > 0L) {
        m <- metricas()
        m$repetida <- identical(n, est$repete)
        m$continuacao <- est$continua
        m$abertura <- est$atual
        est$paginas[[length(est$paginas) + 1L]] <- m
      }
      tipo <- est$tipo; gg <- est$gg; base <- est$base
      grDevices::dev.off()
      arquivos <- sort(unlist(lapply(est$aberturas, function(a)
        list.files("${PASTA_DOS_GRAFICOS}", pattern = sprintf("^a%04d_", a), full.names = TRUE))))
      paginas <- est$paginas
      est$paginas <- list()
      est$aberturas <- integer()
      if (n > 0L) {
        abrir()
        est$reproduzindo <- TRUE
        on.exit(est$reproduzindo <- FALSE)
        grDevices::replayPlot(gravado)
        est$reproduzindo <- FALSE
        est$tipo <- tipo; est$gg <- gg; est$base <- base
        est$repete <- n
        est$continua <- TRUE
        est$reaberta <- est$abertura
      }
    } else {
      arquivos <- sort(unlist(lapply(est$aberturas, function(a)
        list.files("${PASTA_DOS_GRAFICOS}", pattern = sprintf("^a%04d_", a), full.names = TRUE))))
      paginas <- est$paginas
      est$paginas <- list()
      est$aberturas <- if (grDevices::dev.cur() > 1L && identical(grDevices::dev.cur(), est$dispositivo)) est$abertura else integer()
    }
    # Cada png se casa com a página que o desenhou pela abertura e pela
    # ordem dentro dela, e não pela posição na lista: a página reaberta que
    # se fechou sem nada novo deixa um png sem página, e contar por posição
    # daria a ela as medidas do gráfico seguinte.
    aberturaDe <- function(m) if (is.null(m$abertura)) -1L else m$abertura
    saida <- list()
    for (arquivo in arquivos) {
      partes <- regmatches(basename(arquivo), regexec("^a([0-9]+)_([0-9]+)\\.png$", basename(arquivo)))[[1]]
      a <- as.integer(partes[2]); k <- as.integer(partes[3])
      daAbertura <- Filter(function(m) aberturaDe(m) == a, paginas)
      m <- if (k <= length(daAbertura)) daAbertura[[k]] else NULL
      if (!is.null(m) && isTRUE(m$repetida)) { file.remove(arquivo); next }
      # A página reaberta para o comando seguinte, fechada por dev.off() ou
      # graphics.off() sem nada novo: o png sai no disco, e é o gráfico de
      # antes, que já foi mostrado. Sem gancho no fechamento, não há o que
      # medir — e o que se desenhou por cima e se fechou no mesmo comando
      # se perde com ela, que é o caso raro.
      if (is.null(m) && identical(a, reaberta) && k == 1L) { file.remove(arquivo); next }
      if (!is.null(m)) m$abertura <- NULL
      saida[[length(saida) + 1L]] <- list(arquivo = arquivo, metricas = m)
      if (!is.null(m)) est$historico[[length(est$historico) + 1L]] <- m
    }
    vistas <- est$visualizar
    est$visualizar <- list()
    json(list(graficos = saida, visualizar = vistas))
  }
  assign(".coletar", coletar, envir = amb)

  resumo <- function(x) {
    if (is.data.frame(x)) {
      return(sprintf("%d obs. of %d variable%s", nrow(x), ncol(x), if (ncol(x) == 1L) "" else "s"))
    }
    if (is.function(x)) return(paste(deparse(args(x))[1], collapse = ""))
    linhas <- tryCatch(utils::capture.output(utils::str(x, give.attr = FALSE, vec.len = 2)), error = function(e) class(x)[1])
    trimws(linhas[1])
  }
  ambiente <- function() {
    nomes <- sort(ls(globalenv()))
    itens <- lapply(nomes, function(n) {
      x <- get(n, envir = globalenv())
      list(
        nome = n,
        tipo = if (is.data.frame(x)) "dados" else if (is.function(x)) "funcao" else "valor",
        classe = class(x)[1],
        resumo = resumo(x)
      )
    })
    json(itens)
  }
  assign(".ambiente", ambiente, envir = amb)

  quadros <- function() {
    nomes <- ls(globalenv())
    Filter(Negate(is.null), lapply(stats::setNames(nomes, nomes), function(n) {
      x <- get(n, envir = globalenv()); if (is.data.frame(x)) x else NULL
    }))
  }
  graficos <- function() est$historico
  perguntar <- function(perguntas) {
    ajudantes <- new.env(parent = globalenv())
    ajudantes$quadros <- quadros
    ajudantes$graficos <- graficos
    respostas <- lapply(perguntas, function(p) {
      r <- tryCatch(withCallingHandlers(eval(parse(text = p), ajudantes),
        warning = function(w) invokeRestart("muffleWarning")), error = function(e) FALSE)
      if (is.logical(r) && length(r) == 1L && !is.na(r)) r
      else if (is.numeric(r) && length(r) == 1L) r
      else if (is.character(r) && length(r) == 1L) r
      else FALSE
    })
    json(stats::setNames(respostas, names(perguntas)))
  }
  assign(".perguntar", perguntar, envir = amb)

  dir.create("${PASTA_DOS_GRAFICOS}", recursive = TRUE, showWarnings = FALSE)
  dir.create("${BIBLIOTECA}", recursive = TRUE, showWarnings = FALSE)
  dir.create("${PASTA_DO_PROJETO}", recursive = TRUE, showWarnings = FALSE)
  .libPaths(c("${BIBLIOTECA}", .libPaths()))
  setwd("${PASTA_DO_PROJETO}")
  invisible(NULL)
})
`;

/** O que o R escreveu no console, na ordem em que escreveu. */
export interface LinhaDoConsole {
  tipo: 'entrada' | 'saida' | 'erro';
  texto: string;
  /** O prompt com que a linha foi lida: "> " ou "+ ". Só nas entradas. */
  prompt?: string;
}

export interface MetricasDoGrafico {
  motor: 'base' | 'ggplot2' | 'grid';
  funcao?: string | null;
  titulo?: string | null;
  x?: string | null;
  y?: string | null;
  /** Os rótulos escritos à mão: "main", "xlab", "ylab" no R base; "title", "x", "y" no ggplot2. */
  explicitos?: string[];
  camadas?: string[];
  estatisticas?: string[];
  mapeamento?: string[];
  facetas?: boolean;
  /**
   * A página é a do gráfico anterior, com algo desenhado por cima depois —
   * um lines() ou um abline() no comando seguinte. O painel Plots troca a
   * imagem em vez de acrescentar outra ao histórico, como o do RStudio.
   */
  continuacao?: boolean;
  retangulos?: number;
  pontos?: number;
  linhas?: number;
  /** As barras de histograma desenhadas, e quantas têm altura: o histograma da população crua tem quase todas vazias. */
  barras?: number;
  barrasCheias?: number;
  /** A escala de cada eixo do ggplot que não é a identidade, como "x:log-10". */
  transformacoes?: string[];
}

export interface GraficoDoR {
  png: Uint8Array;
  metricas: MetricasDoGrafico | null;
}

export interface ItemDoAmbiente {
  nome: string;
  tipo: 'dados' | 'valor' | 'funcao';
  classe: string;
  resumo: string;
}

export interface TabelaVista {
  nome: string;
  linhas: number;
  colunas: string[];
  /** Coluna por coluna, já como texto, até as mil primeiras linhas. */
  dados: string[][];
}

export interface RespostaDoR {
  linhas: LinhaDoConsole[];
  graficos: GraficoDoR[];
  ambiente: ItemDoAmbiente[];
  visualizar: TabelaVista[];
  /** O prompt que o R mostra agora: "> " pronto, "+ " esperando o resto da linha. */
  prompt: string;
  /** O comando não terminou no prazo e o R foi reiniciado. */
  reiniciado?: boolean;
}

/** O pedaço do webR que a sessão usa, para as travas poderem trocar. */
export interface WebRDaSessao {
  init(): Promise<void>;
  read(): Promise<{ type: string; data: unknown }>;
  writeConsole(linha: string): void;
  interrupt(): void;
  close(): void;
  evalRVoid(codigo: string): Promise<void>;
  evalRString(codigo: string): Promise<string>;
  FS: {
    writeFile(caminho: string, dados: Uint8Array): Promise<unknown>;
    readFile(caminho: string): Promise<Uint8Array>;
    mkdir(caminho: string): Promise<unknown>;
    unlink(caminho: string): Promise<unknown>;
  };
}

export interface OpcoesDaSessao {
  /** Cria um webR ainda não iniciado. */
  criarWebR: () => WebRDaSessao;
  /** Os bytes de um pacote da lista, pelo nome do arquivo. */
  lerPacote: (arquivo: string) => Promise<Uint8Array>;
  pacotes: PacoteDoR[];
  prazoMs?: number;
}

/** A linha pede o ggplot2? Quem pergunta é a sessão, antes de mandá-la ao R. */
export function pedeGgplot2(texto: string): boolean {
  return /\b(?:library|require|requireNamespace)\s*\(\s*["']?ggplot2\b|\bggplot2::/.test(texto);
}

export const AVISO_DE_REINICIO_DO_R =
  'O comando não terminou em 30 segundos, e o R foi reiniciado (Session › Restart R). '
  + 'As variáveis se perderam: rode o script de novo. Quase sempre é um laço "while" cuja condição nunca fica falsa.';

/*
  O pacote cli, que o ggplot2 usa, escreve códigos de terminal para esconder e
  mostrar o cursor. O console do RStudio os engole; aqui eles sairiam como
  "[?25h" no meio da saída.
*/
// eslint-disable-next-line no-control-regex
export const semControle = (texto: string) => texto.replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');

const codificar = new TextEncoder();
const aspas = (s: string) => JSON.stringify(s);

/**
 * Desempacota os pacotes na biblioteca da sessão, que já está no `.libPaths()`.
 * Os .tgz se abrem aqui, e não pelo `untar()` do R: no canal de mensagens ele
 * não volta.
 */
export async function instalarPacotesDoR(
  webR: Pick<WebRDaSessao, 'FS'>,
  pacotes: PacoteDoR[],
  lerPacote: (arquivo: string) => Promise<Uint8Array>,
): Promise<void> {
  const criadas = new Set<string>();
  const criar = async (pasta: string) => {
    let atual = '';
    for (const parte of pasta.split('/').filter(Boolean)) {
      atual += `/${parte}`;
      if (criadas.has(atual)) continue;
      await webR.FS.mkdir(atual).catch(() => {});
      criadas.add(atual);
    }
  };
  for (const pacote of pacotes) {
    const tar = await descomprimir(await lerPacote(pacote.arquivo));
    for (const arquivo of lerTar(tar)) {
      const destino = `${BIBLIOTECA}/${arquivo.caminho}`;
      if (arquivo.pasta) { await criar(destino); continue; }
      await criar(destino.slice(0, destino.lastIndexOf('/')));
      await webR.FS.writeFile(destino, arquivo.dados);
    }
  }
}

/** Um console do R, do jeito que o RStudio o mostra. */
export class SessaoDoR {
  private webR: WebRDaSessao | null = null;
  private iniciando: Promise<LinhaDoConsole[]> | null = null;
  private fila: Promise<unknown> = Promise.resolve();
  private prompt = '> ';
  private comGgplot2 = false;
  /** Os arquivos do projeto, para um R novo depois de um reinício. */
  private arquivos: Record<string, string | Uint8Array> = {};

  constructor(private readonly opcoes: OpcoesDaSessao) {}

  private emFila<T>(f: () => Promise<T>): Promise<T> {
    const vez = this.fila.then(f, f);
    this.fila = vez.catch(() => {});
    return vez;
  }

  /** Liga o R e devolve a mensagem de boas-vindas dele, como o RStudio a mostra. */
  iniciar(): Promise<LinhaDoConsole[]> {
    if (!this.iniciando) this.iniciando = this.emFila(() => this.ligar());
    return this.iniciando;
  }

  private async ligar(): Promise<LinhaDoConsole[]> {
    const webR = this.opcoes.criarWebR();
    await webR.init();
    this.webR = webR;
    this.prompt = '> ';
    this.comGgplot2 = false;
    const boasVindas = await this.lerAtePrompt(webR, Infinity);
    await webR.evalRVoid(NUCLEO_DO_R);
    await this.gravarNoR(webR, this.arquivos);
    return boasVindas.linhas;
  }

  private async lerAtePrompt(webR: WebRDaSessao, prazo: number): Promise<{ linhas: LinhaDoConsole[]; venceu: boolean }> {
    const linhas: LinhaDoConsole[] = [];
    const fim = Date.now() + prazo;
    for (;;) {
      const restante = fim - Date.now();
      const m = await Promise.race([
        webR.read(),
        new Promise<null>(r => setTimeout(() => r(null), Math.max(0, Math.min(restante, 2 ** 31 - 1)))),
      ]);
      if (m === null) return { linhas, venceu: true };
      if (m.type === 'prompt') {
        this.prompt = String(m.data);
        return { linhas, venceu: false };
      }
      if (m.type === 'stdout') linhas.push({ tipo: 'saida', texto: semControle(String(m.data)) });
      else if (m.type === 'stderr') linhas.push({ tipo: 'erro', texto: semControle(String(m.data)) });
      else if (m.type === 'closed') return { linhas, venceu: true };
    }
  }

  private async gravarNoR(webR: WebRDaSessao, arquivos: Record<string, string | Uint8Array>) {
    for (const [caminho, conteudo] of Object.entries(arquivos)) {
      const completo = `${PASTA_DO_PROJETO}/${caminho}`;
      const partes = completo.split('/').slice(1, -1);
      let pasta = '';
      for (const p of partes) {
        pasta += `/${p}`;
        await webR.FS.mkdir(pasta).catch(() => {});
      }
      await webR.FS.writeFile(completo, typeof conteudo === 'string' ? codificar.encode(conteudo) : conteudo);
    }
  }

  /** Grava arquivos na pasta do projeto, relativos a ela. */
  gravar(arquivos: Record<string, string | Uint8Array>): Promise<void> {
    Object.assign(this.arquivos, arquivos);
    return this.emFila(async () => {
      if (this.webR) await this.gravarNoR(this.webR, arquivos);
    });
  }

  private async garantirGgplot2(webR: WebRDaSessao) {
    if (this.comGgplot2) return;
    await instalarPacotesDoR(webR, fechoNaLista(this.opcoes.pacotes, ['ggplot2']), this.opcoes.lerPacote);
    this.comGgplot2 = true;
  }

  /**
   * Manda o texto ao console, uma linha por vez, como o Ctrl+Enter do RStudio:
   * cada linha espera o prompt da anterior, e um erro não impede as seguintes.
   */
  enviar(texto: string): Promise<RespostaDoR> {
    return this.emFila(async () => {
      await this.garantirLigado();
      return this.rodar(texto.replace(/\r\n?/g, '\n').split('\n'));
    });
  }

  /** O "Source" do RStudio: grava o script e manda `source()` ao console. */
  executarArquivo(nome: string, texto: string): Promise<RespostaDoR> {
    this.arquivos[nome] = texto;
    return this.emFila(async () => {
      await this.garantirLigado();
      await this.gravarNoR(this.webR!, { [nome]: texto });
      if (pedeGgplot2(texto)) await this.garantirGgplot2(this.webR!);
      return this.rodar([`source(${aspas(nome)})`]);
    });
  }

  private async garantirLigado() {
    if (!this.webR) {
      if (!this.iniciando) this.iniciando = this.ligar();
      await this.iniciando;
    }
  }

  private async rodar(linhas: string[]): Promise<RespostaDoR> {
    const webR = this.webR!;
    const transcricao: LinhaDoConsole[] = [];
    const prazo = this.opcoes.prazoMs ?? PRAZO_DO_COMANDO_MS;
    /* Linhas em branco no fim de uma seleção não são comando. */
    while (linhas.length > 1 && !linhas[linhas.length - 1].trim()) linhas.pop();
    for (const linha of linhas) {
      if (pedeGgplot2(linha)) await this.garantirGgplot2(webR);
      transcricao.push({ tipo: 'entrada', prompt: this.prompt, texto: linha });
      webR.writeConsole(linha);
      const lido = await this.lerAtePrompt(webR, prazo);
      transcricao.push(...lido.linhas);
      if (lido.venceu) {
        /* Sem SharedArrayBuffer a interrupção não chega ao R: o que se
           encerra é o worker, e as variáveis vão junto. */
        webR.interrupt();
        const depois = await this.lerAtePrompt(webR, 2_000);
        transcricao.push(...depois.linhas);
        if (depois.venceu) {
          webR.close();
          this.webR = null;
          this.iniciando = null;
          const boasVindas = await (this.iniciando = this.ligar());
          transcricao.push({ tipo: 'erro', texto: AVISO_DE_REINICIO_DO_R }, ...boasVindas);
          return { ...(await this.estado(this.webR!)), linhas: transcricao, reiniciado: true };
        }
        break;
      }
    }
    return { ...(await this.estado(webR)), linhas: transcricao };
  }

  private async estado(webR: WebRDaSessao): Promise<Omit<RespostaDoR, 'linhas'>> {
    const coletado = JSON.parse(await webR.evalRString('get(".coletar", "tools:trilha")()')) as {
      graficos: { arquivo: string; metricas: MetricasDoGrafico | null }[];
      visualizar: TabelaVista[];
    };
    const graficos: GraficoDoR[] = [];
    for (const g of coletado.graficos) {
      const png = await webR.FS.readFile(g.arquivo);
      await webR.FS.unlink(g.arquivo).catch(() => {});
      graficos.push({ png, metricas: g.metricas });
    }
    const ambiente = JSON.parse(await webR.evalRString('get(".ambiente", "tools:trilha")()')) as ItemDoAmbiente[];
    return { graficos, ambiente, visualizar: coletado.visualizar, prompt: this.prompt };
  }

  /** As perguntas das tarefas, respondidas no ambiente global de agora. */
  perguntar(perguntas: Record<string, string>): Promise<Record<string, unknown>> {
    return this.emFila(async () => {
      await this.garantirLigado();
      if (Object.values(perguntas).some(pedeGgplot2)) await this.garantirGgplot2(this.webR!);
      const vetor = `c(${Object.entries(perguntas).map(([k, v]) => `${aspas(k)} = ${aspas(v)}`).join(', ')})`;
      if (!Object.keys(perguntas).length) return {};
      return JSON.parse(await this.webR!.evalRString(`get(".perguntar", "tools:trilha")(as.list(${vetor}))`));
    });
  }

  /** O que está na pasta do projeto, como o painel Files mostra. */
  pasta(): Promise<{ nome: string; bytes: number }[]> {
    return this.emFila(async () => {
      await this.garantirLigado();
      const r = await this.webR!.evalRString(
        `get(".json", "tools:trilha")(lapply(list.files(recursive = TRUE), function(f) list(nome = f, bytes = file.size(f))))`,
      );
      return JSON.parse(r);
    });
  }

  /** Um arquivo da pasta do projeto, como o painel Files o abre. */
  ler(nome: string): Promise<Uint8Array> {
    return this.emFila(async () => {
      await this.garantirLigado();
      return this.webR!.FS.readFile(`${PASTA_DO_PROJETO}/${nome}`);
    });
  }

  /** O "Restart R" do RStudio: um R novo, a pasta do projeto de volta, nenhuma variável. */
  reiniciar(): Promise<LinhaDoConsole[]> {
    return this.emFila(async () => {
      this.webR?.close();
      this.webR = null;
      this.iniciando = this.ligar();
      return this.iniciando;
    });
  }

  encerrar() {
    this.webR?.close();
    this.webR = null;
    this.iniciando = null;
  }
}
