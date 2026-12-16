import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import initSqlJs from 'sql.js';
import type { MotorSqlJs } from './sqliteNoNode';
import type { MotorDoFluxo } from './fluxoRuntime';
import { rscriptDeTeste } from './rDeTeste';
import { conferirComMotorR, definicaoDosDadosNoR, referenciaDosDadosNoR, motorDoR, LEITURA_R } from './fluxoNoR';
import { LICOES_DE_DADOS, METAS_DOS_DADOS, type ContextoDosDados, type LicaoDeDados } from './projetoDoFluxoDeDados';
import { PROGRAMA_R, TESTE_R } from './fluxoDoClubeR';

/*
  As seis lições da modalidade Dados, em R. As tarefas são as mesmas da
  versão em Python — leem o que o fluxo deixou na pasta —, e os caminhos
  errados são os do R: a primeira página só, o write_json que simplifica a
  coleta, o toTitleCase que perde o acento, a idade que falta virando zero, o
  dbWriteTable com append, o token no código, o stop() no lugar de explicar e
  sair, o tryCatch que só conhece o error e perde o 503 do log, e o teste que
  confere uma cópia.
*/

let SQL: MotorSqlJs;
let motor: MotorDoFluxo;
beforeAll(async () => {
  SQL = await initSqlJs() as unknown as MotorSqlJs;
  motor = motorDoR(await rscriptDeTeste(60_000));
}, 300000);
afterAll(() => motor?.encerrar());

async function contexto(licao: LicaoDeDados, arquivos: Record<string, string>, ambiente: Record<string, string>): Promise<ContextoDosDados> {
  const conferencia = await conferirComMotorR(licao, motor, arquivos, ambiente);
  return { arquivos, conferencia, linguagem: LEITURA_R, sqlite: SQL };
}

const feitas = (licao: LicaoDeDados, ctx: ContextoDosDados) =>
  Object.fromEntries(METAS_DOS_DADOS[licao].map(m => [m.id, m.feita(ctx)]));
const motivos = (licao: LicaoDeDados, ctx: ContextoDosDados) =>
  Object.fromEntries(METAS_DOS_DADOS[licao].filter(m => !m.feita(ctx)).map(m => [m.id, m.motivo(ctx)]));

describe.each(LICOES_DE_DADOS)('a lição %s, em R', licao => {
  it('abre sem nenhuma tarefa feita', async () => {
    const d = definicaoDosDadosNoR(licao);
    const ctx = await contexto(licao, d.arquivos, d.ambiente);
    expect(Object.entries(feitas(licao, ctx)).filter(([, v]) => v).map(([k]) => k)).toEqual([]);
  }, 120000);

  it('a referência fecha todas', async () => {
    const r = referenciaDosDadosNoR(licao);
    const ctx = await contexto(licao, r.arquivos, r.ambiente);
    expect(motivos(licao, ctx)).toEqual({});
  }, 120000);

  it('toda tarefa tem passo a passo de R', () => {
    for (const m of METAS_DOS_DADOS[licao]) expect(m.passos.r.length, m.id).toBeGreaterThan(0);
  });
});

const trocar = (pasta: Record<string, string>, arquivo: string, de: string | RegExp, para: string) => {
  const novo = pasta[arquivo].replace(de, para);
  if (novo === pasta[arquivo]) throw new Error(`nada trocado em ${arquivo}: ${String(de)}`);
  return { ...pasta, [arquivo]: novo };
};

async function errado(licao: LicaoDeDados, de: string | RegExp, para: string, arquivo = PROGRAMA_R) {
  const r = referenciaDosDadosNoR(licao);
  const ctx = await contexto(licao, trocar(r.arquivos, arquivo, de, para), r.ambiente);
  return { feitas: feitas(licao, ctx), motivos: motivos(licao, ctx) };
}

describe('os caminhos errados de R', () => {
  it('ler só a primeira página', async () => {
    const r = await errado('coleta', / {2}for \(numero in seq_len[^\n]*\n[^\n]*\n[^\n]*\n/, '');
    expect(r.feitas['todas-as-paginas']).toBe(false);
    expect(r.motivos['todas-as-paginas']).toMatch(/só a primeira página/);
  }, 120000);

  it('acrescentar ao arquivo em vez de escrever de novo', async () => {
    const r = await errado('coleta', /write_json\(inscricoes, "dados\/inscricoes_brutas.json"[^\n]*\n/,
      'cat(toJSON(inscricoes, auto_unbox = TRUE, null = "null"), "\\n", file = "dados/inscricoes_brutas.json", append = TRUE)\n');
    expect(r.feitas['de-novo']).toBe(false);
    expect(r.feitas['todas-as-paginas']).toBe(true);
  }, 120000);

  it('ler a coleta simplificada muda o que a associação mandou', async () => {
    const r = await errado('coleta', 'fromJSON(destino, simplifyVector = FALSE)', 'fromJSON(destino)');
    expect(r.feitas['como-chegou']).toBe(false);
  }, 120000);

  it('a unidade com toTitleCase perde o acento', async () => {
    const r = await errado('tratamento', 'unname(POR_CHAVE[chave_da_unidade(df$unidade)])', 'tools::toTitleCase(tolower(trimws(df$unidade)))');
    expect(r.feitas.unidade).toBe(false);
    expect(r.feitas['uma-por-inscricao']).toBe(true);
  }, 120000);

  it('a idade que falta vira zero', async () => {
    const r = await errado('tratamento', 'df$idade <- as.integer(df$idade)', 'df$idade <- as.integer(df$idade)\n  df$idade[is.na(df$idade)] <- 0L');
    expect(r.feitas.idade).toBe(false);
    expect(r.motivos.idade).toMatch(/continua faltando/);
  }, 120000);

  it('dbWriteTable com append duplica na segunda execução', async () => {
    const r = await errado('banco', 'overwrite = TRUE', 'append = TRUE');
    expect(r.feitas['banco-de-novo']).toBe(false);
    expect(r.feitas['no-banco']).toBe(true);
  }, 120000);

  it('o token escrito no código traz o clube errado e vai para o repositório', async () => {
    const r = await errado('segredo', 'valor <- Sys.getenv("ASSOCIACAO_TOKEN")', 'valor <- "pioneiros-7f3a9c2e"');
    expect(r.feitas['token-do-ambiente']).toBe(false);
    expect(r.motivos['token-do-ambiente']).toMatch(/Clube Pioneiros/);
    expect(r.feitas['token-fora-do-codigo']).toBe(false);
  }, 120000);

  it('stop() no lugar de explicar e sair é o programa caindo', async () => {
    const r = await errado('segredo', /message\("Falta o token[^\n]*\n {4}quit\(status = 1\)/, 'stop("Falta o token: export ASSOCIACAO_TOKEN=...")');
    expect(r.feitas['sem-token']).toBe(false);
    expect(r.motivos['sem-token']).toMatch(/caiu/);
    expect(r.feitas['token-do-ambiente']).toBe(true);
  }, 120000);

  it('o tryCatch sem o warning perde o 503 do log, e mesmo assim não cai', async () => {
    const r = await errado('falha', 'tryCatch(coletar(chave), warning = falhou, error = falhou)', 'tryCatch(coletar(chave), error = falhou)');
    expect(r.feitas['fora-do-ar']).toBe(true);
    expect(r.feitas['sem-internet']).toBe(true);
    expect(r.feitas['log-da-falha']).toBe(false);
    expect(r.motivos['log-da-falha']).toMatch(/503/);
  }, 120000);

  it('sem tryCatch nenhum, a falha derruba o fluxo', async () => {
    const r = await errado('falha', 'tryCatch(coletar(chave), warning = falhou, error = falhou)', 'coletar(chave)');
    expect(r.feitas['fora-do-ar']).toBe(false);
    expect(r.motivos['fora-do-ar']).toMatch(/caiu/);
  }, 120000);

  it('apagar o banco antes de coletar perde tudo na falha', async () => {
    const r = await errado('falha', '  inscricoes <- tryCatch(',
      '  dir.create("dados", showWarnings = FALSE)\n  unlink("dados/clube.db")\n  inscricoes <- tryCatch(');
    expect(r.feitas['fora-do-ar']).toBe(false);
    expect(r.motivos['fora-do-ar']).toMatch(/levou o banco junto|deixou a tabela/);
  }, 120000);

  it('o log sem a hora não diz quando falhou', async () => {
    const r = await errado('falha', 'sprintf("%s %s %s\\n", format(Sys.time(), "%Y-%m-%d %H:%M:%S"), nivel, texto)', 'sprintf("%s %s\\n", nivel, texto)');
    expect(r.feitas['log-da-falha']).toBe(false);
    expect(r.feitas['log-do-sucesso']).toBe(false);
  }, 120000);

  it('o teste que copia a função não chama o fluxo', async () => {
    const r = await errado('testes', 'source("../fluxo.R")',
      'library(jsonlite)\nUNIDADES <- c("Águia", "Arara", "Falcão", "Onça", "Tucano")\n'
      + 'chave_da_unidade <- function(t) tolower(trimws(chartr("ÁÃÇ", "AAC", t)))\n'
      + 'data_iso <- function(t) ifelse(grepl("/", t), format(as.Date(t, "%d/%m/%Y")), t)\n'
      + 'tratar <- function(i) { df <- fromJSON(toJSON(i, auto_unbox = TRUE, null = "null")); df <- df[!duplicated(df$id), ]; df$unidade <- "Falcão"; df$idade <- as.integer(df$idade); df }', TESTE_R);
    expect(r.feitas['testes-chamam-o-projeto']).toBe(false);
    expect(r.feitas['tres-testes']).toBe(true);
  }, 120000);

  it('o teste que coleta da associação cai sem internet', async () => {
    const r = await errado('testes', 'test_that("a data brasileira vira ISO", {',
      'test_that("a coleta traz todas", {\n  expect_equal(length(coletar("pioneiros-7f3a9c2e")), 47)\n})\n\ntest_that("a data brasileira vira ISO", {', TESTE_R);
    expect(r.feitas['tres-testes']).toBe(true);
    expect(r.feitas['testes-sem-internet']).toBe(false);
  }, 120000);
});
