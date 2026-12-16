import { TOKEN_DO_CLUBE, ENDERECO_DAS_INSCRICOES } from './associacaoGuardada';
import type { EtapaDosDados } from './fluxoDoClubePython';

/**
 * O fluxo de dados do clube em R, etapa por etapa — o mesmo fluxo de
 * `fluxoDoClubePython.ts`, pela decisão de lá: cada etapa é a referência de
 * uma lição e a partida da seguinte.
 *
 * O que muda é o que o R pede:
 *
 * - **o principal mora em `if (sys.nframe() == 0)`.** É o `if __name__ ==
 *   '__main__':` do R: no Rscript o nível de cima tem zero quadros, e dentro do
 *   `source()` que o teste faz, não. Sem ele, o teste que carrega o fluxo para
 *   conferir o `tratar` dispararia a coleta;
 * - **a coleta é `download.file` mais `jsonlite`**, e o 503 chega em duas
 *   partes: o aviso, com "HTTP status was '503 Service Unavailable'", e só
 *   depois o erro, que diz apenas "cannot open URL". Quem trata só o `error`
 *   perde o 503 do log; o `tryCatch` pega o `warning` também;
 * - **sem token, `message()` e `quit(status = 1)`**, e não `stop()`: o
 *   `stop()` sai como "Error in token()" e "Execution halted", que é o
 *   programa caindo, e não o programa explicando o que falta;
 * - **as inscrições cruas ficam listas**, lidas com `simplifyVector = FALSE`.
 *   Simplificadas, a idade que veio como "12" e a que veio como 12 viram a
 *   mesma coluna de texto, e a coleta deixa de ser o que a associação mandou.
 */

export const PROGRAMA_R = 'fluxo.R';
export const TESTE_R = 'tests/test-fluxo.R';
export const COMANDO_DE_TESTE_R = 'testthat::test_dir("tests")';

const ORDEM: EtapaDosDados[] = ['comeco', 'coleta', 'tratamento', 'banco', 'segredo', 'falha', 'testes'];
const ja = (etapa: EtapaDosDados, desde: EtapaDosDados) => ORDEM.indexOf(etapa) >= ORDEM.indexOf(desde);

function fluxo(etapa: EtapaDosDados): string {
  const tratamento = ja(etapa, 'tratamento');
  const banco = ja(etapa, 'banco');
  const segredo = ja(etapa, 'segredo');
  const falha = ja(etapa, 'falha');
  const arg = segredo ? ', chave' : '';

  const bibliotecas = ['library(jsonlite)', banco ? 'library(DBI)' : ''].filter(Boolean).join('\n');

  const token = segredo
    ? `

token <- function() {
  valor <- Sys.getenv("ASSOCIACAO_TOKEN")
  if (valor == "") {
    message("Falta o token da associação: rode export ASSOCIACAO_TOKEN=... antes do Rscript fluxo.R.")
    quit(status = 1)
  }
  valor
}`
    : '';

  const buscar = `buscar_pagina <- function(numero${segredo ? ', chave' : ''}) {
  destino <- tempfile(fileext = ".json")
  download.file(paste0(URL, "?pagina=", numero), destino, quiet = TRUE,
                headers = c(Authorization = paste("Bearer", ${segredo ? 'chave' : 'TOKEN'})))
  # Sem simplificar: a coleta crua guarda cada inscrição como chegou.
  fromJSON(destino, simplifyVector = FALSE)
}`;

  const coletar = etapa === 'comeco'
    ? `coletar <- function() {
  buscar_pagina(1)$inscricoes
}`
    : `coletar <- function(${segredo ? 'chave' : ''}) {
  primeira <- buscar_pagina(1${arg})
  inscricoes <- primeira$inscricoes
  for (numero in seq_len(primeira$total_paginas)[-1]) {
    inscricoes <- c(inscricoes, buscar_pagina(numero${arg})$inscricoes)
  }
  inscricoes
}`;

  const tratar = tratamento
    ? `

UNIDADES <- c("Águia", "Arara", "Falcão", "Onça", "Tucano")

chave_da_unidade <- function(texto) {
  sem_acento <- chartr("ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç", "AAAAEEIOOOUCaaaaeeiooouc", texto)
  tolower(trimws(sem_acento))
}

POR_CHAVE <- setNames(UNIDADES, chave_da_unidade(UNIDADES))

data_iso <- function(texto) {
  brasileira <- grepl("/", texto)
  texto[brasileira] <- format(as.Date(texto[brasileira], format = "%d/%m/%Y"), "%Y-%m-%d")
  texto
}

tratar <- function(inscricoes) {
  # A tabela: o null de quem não disse a idade vira NA, e "12" e 12 viram texto.
  df <- fromJSON(toJSON(inscricoes, auto_unbox = TRUE, null = "null"))
  df <- df[!duplicated(df$id), ]
  df$unidade <- unname(POR_CHAVE[chave_da_unidade(df$unidade)])
  # A idade que falta continua NA: nem zero, nem a média.
  df$idade <- as.integer(df$idade)
  df$inscrito_em <- data_iso(df$inscrito_em)
  rownames(df) <- NULL
  df
}`
    : '';

  const guardar = banco
    ? `

guardar <- function(df) {
  conexao <- dbConnect(RSQLite::SQLite(), "dados/clube.db")
  on.exit(dbDisconnect(conexao))
  # overwrite, e não append: rodar de novo troca a coleta, não soma outra.
  dbWriteTable(conexao, "inscricoes", df, overwrite = TRUE)
}

publicar <- function() {
  conexao <- dbConnect(RSQLite::SQLite(), "dados/clube.db")
  on.exit(dbDisconnect(conexao))
  total <- dbGetQuery(conexao, "SELECT COUNT(*) AS n FROM inscricoes")$n
  pendentes <- dbGetQuery(conexao, "SELECT COUNT(*) AS n FROM inscricoes WHERE NOT pagou")$n
  por_unidade <- dbGetQuery(conexao,
    "SELECT unidade, COUNT(*) AS n FROM inscricoes GROUP BY unidade ORDER BY unidade")
  linhas <- c("# Inscrições no campori", "", paste("Total:", total, "inscritos"),
              paste("Pagamento pendente:", pendentes), "", "| Unidade | Inscritos |", "|---|---|",
              sprintf("| %s | %d |", por_unidade$unidade, por_unidade$n))
  writeLines(linhas, "relatorio.md")
}`
    : '';

  const registrar = falha
    ? `

registrar <- function(nivel, texto) {
  dir.create("logs", showWarnings = FALSE)
  cat(sprintf("%s %s %s\\n", format(Sys.time(), "%Y-%m-%d %H:%M:%S"), nivel, texto),
      file = "logs/fluxo.log", append = TRUE)
}`
    : '';

  const coletaNoMain = segredo ? 'coletar(token())' : 'coletar()';
  let main: string;
  if (falha) {
    main = `if (sys.nframe() == 0) {
  chave <- token()
  # O download.file avisa com o 503 e só depois para com "cannot open URL":
  # o warning traz o que aconteceu, e é ele que o tryCatch pega primeiro.
  falhou <- function(erro) {
    registrar("ERROR", paste("Coleta falhou:", conditionMessage(erro),
                             "- o banco e o relatório ficaram como estavam."))
    message("A associação não respondeu (", conditionMessage(erro),
            "). O banco e o relatório continuam os da última coleta.")
    quit(status = 1)
  }
  inscricoes <- tryCatch(coletar(chave), warning = falhou, error = falhou)
  salvar_brutas(inscricoes)
  df <- tratar(inscricoes)
  write.csv(df, "dados/inscricoes.csv", row.names = FALSE)
  guardar(df)
  publicar()
  registrar("INFO", sprintf("Coleta ok: %d recebidas, %d inscrições depois do tratamento.",
                            length(inscricoes), nrow(df)))
  cat(nrow(df), "inscrições no banco, relatório publicado\\n")
}`;
  } else if (banco) {
    main = `if (sys.nframe() == 0) {
  inscricoes <- ${coletaNoMain}
  salvar_brutas(inscricoes)
  df <- tratar(inscricoes)
  write.csv(df, "dados/inscricoes.csv", row.names = FALSE)
  guardar(df)
  publicar()
  cat(nrow(df), "inscrições no banco, relatório publicado\\n")
}`;
  } else if (tratamento) {
    main = `if (sys.nframe() == 0) {
  inscricoes <- coletar()
  salvar_brutas(inscricoes)
  df <- tratar(inscricoes)
  write.csv(df, "dados/inscricoes.csv", row.names = FALSE)
  cat(length(inscricoes), "recebidas,", nrow(df), "depois do tratamento\\n")
}`;
  } else {
    main = `if (sys.nframe() == 0) {
  inscricoes <- coletar()
  salvar_brutas(inscricoes)
  cat(length(inscricoes), "inscrições coletadas\\n")
}`;
  }

  return `# O fluxo de dados do clube: coleta as inscrições do campori na associação${tratamento ? ', trata' : ''}${banco ? ', guarda no banco e publica o relatório' : ''}.
${bibliotecas}

URL <- "${ENDERECO_DAS_INSCRICOES}"${segredo ? '' : `\nTOKEN <- "${TOKEN_DO_CLUBE}"`}${token}

${buscar}

${coletar}

salvar_brutas <- function(inscricoes) {
  dir.create("dados", showWarnings = FALSE)
  write_json(inscricoes, "dados/inscricoes_brutas.json", auto_unbox = TRUE, null = "null", pretty = TRUE)
}${tratar}${guardar}${registrar}

${main}
`;
}

const TESTES = `# Os testes do tratamento. O source carrega as funções do fluxo sem rodar a
# coleta: dentro dele, sys.nframe() não é 0.
source("../fluxo.R")

inscricao <- function(...) {
  base <- list(id = "PIO-9001", nome = "Ana", idade = 12, unidade = "Falcão",
               pagou = TRUE, inscrito_em = "2027-03-05")
  modifyList(base, list(...), keep.null = TRUE)
}

test_that("a data brasileira vira ISO", {
  expect_equal(data_iso("05/03/2027"), "2027-03-05")
})

test_that("a data ISO fica como está", {
  expect_equal(data_iso("2027-03-05"), "2027-03-05")
})

test_that("a unidade escrita de outro jeito vira a do cadastro", {
  expect_equal(chave_da_unidade(" FALCÃO "), chave_da_unidade("falcao"))
  df <- tratar(list(inscricao(unidade = " FALCAO ")))
  expect_equal(df$unidade[1], "Falcão")
})

test_that("a inscrição repetida conta uma vez", {
  df <- tratar(list(inscricao(), inscricao(), inscricao(id = "PIO-9002")))
  expect_equal(nrow(df), 2)
})

test_that("a idade que falta continua faltando", {
  df <- tratar(list(inscricao(idade = NULL), inscricao(id = "PIO-9002", idade = "13")))
  expect_true(is.na(df$idade[1]))
  expect_equal(df$idade[2], 13)
})
`;

/** O projeto R de uma etapa: o fluxo, o `.gitignore` e, nos testes, o arquivo de teste. */
export function projetoRDaEtapa(etapa: EtapaDosDados): Record<string, string> {
  const r: Record<string, string> = {
    [PROGRAMA_R]: fluxo(etapa),
    '.gitignore': ja(etapa, 'segredo') ? '.Rhistory\n.RData\ndados/\nlogs/\n' : '.Rhistory\n.RData\n',
  };
  if (ja(etapa, 'testes')) r[TESTE_R] = TESTES;
  return r;
}
