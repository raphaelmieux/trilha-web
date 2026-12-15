import type { ModoDaRede } from './redeExterna';
import type { MotorSqlJs } from './sqliteNoNode';
import { versionados } from './projetoDeServidor';
import {
  CLUBES, TOKEN_DO_CLUBE, TOKEN_DA_CONFERENCIA, UNIDADES, paginasDo, totalCruoDo,
  type ClubeDaAssociacao, type InscricaoTratada,
} from './associacaoGuardada';
import type { EtapaDosDados } from './fluxoDoClubePython';

/**
 * O projeto de servidor da CC-BE006, na modalidade Dados: o fluxo que coleta
 * as inscrições do campori na associação, trata, guarda num banco e publica
 * um relatório (requisito 3.2), escrito uma vez e conferido em Python e em R.
 *
 * ── Um fluxo, duas linguagens ────────────────────────────────────────────
 * É a decisão da modalidade Serviço, pelo motivo escrito lá: as tarefas
 * moram aqui e leem só o que o fluxo deixou na pasta — a coleta crua, a
 * tabela tratada, o banco, o relatório, o log — e o que os testes
 * escreveram. Nunca o código de uma linguagem: há muitos fluxos certos para
 * o mesmo resultado. O passo a passo, esse, é de cada uma.
 *
 * ── O que o fluxo deixa na pasta ─────────────────────────────────────────
 * `dados/inscricoes_brutas.json` (a coleta como chegou, todas as páginas),
 * `dados/inscricoes.csv` (uma linha por inscrição, tratada),
 * `dados/clube.db` (a tabela `inscricoes`), `relatorio.md` (o total, os
 * pendentes e a contagem por unidade) e `logs/fluxo.log`.
 *
 * ── As seis lições ocupam os lugares das do Serviço ──────────────────────
 * A vereda tem nove laboratórios, e as duas modalidades os dividem do mesmo
 * jeito: a coleta no lugar das rotas, o tratamento no da entrada, o banco e
 * o relatório no do banco, o segredo no do acesso, a falha e o log no da
 * falha, os testes no dos testes.
 *
 * ── A variante é o token ─────────────────────────────────────────────────
 * Até a lição do segredo o token está escrito no código, e a conferência
 * fala com o Clube Pioneiros. Dali em diante ela põe no ambiente o token de
 * outro clube, e espera as inscrições dele: quem deixou o token no código,
 * ou escreveu o relatório à mão, erra.
 */

export type LicaoDeDados = Exclude<EtapaDosDados, 'comeco'>;
export const LICOES_DE_DADOS: LicaoDeDados[] = ['coleta', 'tratamento', 'banco', 'segredo', 'falha', 'testes'];
const ORDEM: EtapaDosDados[] = ['comeco', ...LICOES_DE_DADOS];
export const partidaDosDados = (licao: LicaoDeDados): EtapaDosDados => ORDEM[ORDEM.indexOf(licao) - 1];
const ja = (licao: LicaoDeDados, desde: LicaoDeDados) => ORDEM.indexOf(licao) >= ORDEM.indexOf(desde);

export const VARIAVEL_DO_TOKEN = 'ASSOCIACAO_TOKEN';

export const ARQUIVOS_DO_FLUXO = {
  brutas: 'dados/inscricoes_brutas.json',
  tratadas: 'dados/inscricoes.csv',
  banco: 'dados/clube.db',
  relatorio: 'relatorio.md',
  log: 'logs/fluxo.log',
} as const;

/* ────────────────────────────────────────────────────────────────────────
   Como cada linguagem roda o fluxo
   ──────────────────────────────────────────────────────────────────────── */

/** O que o programa deixou na pasta, fora o código: é o que passa de uma execução para a seguinte. */
export interface EstadoDaPasta {
  arquivos: Record<string, string>;
  binarios: Record<string, Uint8Array>;
}

export interface ExecucaoDeDados extends EstadoDaPasta {
  saida: string;
  erro: string;
  codigo: number;
}

export interface ResultadoDosTestesDeDados {
  total: number;
  falharam: number;
  saida: string;
  codigo: number;
}

/** O que a conferência pede à linguagem: rodar o fluxo e rodar os testes. */
export interface RodarDados {
  fluxo(o: { ambiente: Record<string, string>; rede: ModoDaRede; antes?: EstadoDaPasta }): Promise<ExecucaoDeDados>;
  testes(o: { rede: ModoDaRede }): Promise<ResultadoDosTestesDeDados>;
}

/** O que só a linguagem sabe dizer do projeto. */
export interface LeituraDosDados {
  nome: string;
  comandoDoFluxo: string;
  comandoDeTeste: string;
  /** Os arquivos de teste do projeto. */
  arquivosDeTeste: (arquivos: Record<string, string>) => string[];
  /** O arquivo de teste chama o que o projeto declara, e não uma cópia. */
  importaOProjeto: (texto: string) => boolean;
}

/* ────────────────────────────────────────────────────────────────────────
   A conferência
   ──────────────────────────────────────────────────────────────────────── */

export type CenarioDeDados = 'normal' | 'de-novo' | 'fora-do-ar' | 'sem-internet' | 'sem-token';

export interface ConferenciaDeDados {
  /** Cada cenário com as execuções em ordem: a segunda, quando houver, parte do que a primeira deixou. */
  cenarios: Partial<Record<CenarioDeDados, ExecucaoDeDados[]>>;
  testes: ResultadoDosTestesDeDados | null;
  testesSemInternet: ResultadoDosTestesDeDados | null;
  /** O clube cujas inscrições a conferência espera. */
  clube: ClubeDaAssociacao;
}

const CENARIOS: Record<LicaoDeDados, CenarioDeDados[]> = {
  coleta: ['normal', 'de-novo'],
  tratamento: ['normal'],
  banco: ['normal', 'de-novo'],
  segredo: ['normal', 'sem-token'],
  falha: ['normal', 'fora-do-ar', 'sem-internet'],
  testes: ['normal'],
};

const sobra = (e: ExecucaoDeDados): EstadoDaPasta => ({ arquivos: e.arquivos, binarios: e.binarios });

/**
 * Roda os cenários da lição. Até a lição do segredo o ambiente é o da
 * pessoa, e o clube é o do token escrito no código; dali em diante a
 * conferência põe o token de outro clube.
 */
export async function conferirDados(licao: LicaoDeDados, rodar: RodarDados, ambienteDaPessoa: Record<string, string>): Promise<ConferenciaDeDados> {
  const comToken = ja(licao, 'segredo');
  const ambiente = comToken ? { ...ambienteDaPessoa, [VARIAVEL_DO_TOKEN]: TOKEN_DA_CONFERENCIA } : ambienteDaPessoa;
  const clube = CLUBES.find(c => c.token === (comToken ? TOKEN_DA_CONFERENCIA : TOKEN_DO_CLUBE))!;
  const cenarios: ConferenciaDeDados['cenarios'] = {};
  for (const c of CENARIOS[licao]) {
    if (c === 'sem-token') {
      const semToken = { ...ambienteDaPessoa };
      delete semToken[VARIAVEL_DO_TOKEN];
      cenarios[c] = [await rodar.fluxo({ ambiente: semToken, rede: 'normal' })];
      continue;
    }
    const primeira = await rodar.fluxo({ ambiente, rede: 'normal' });
    if (c === 'normal') { cenarios[c] = [primeira]; continue; }
    const rede: ModoDaRede = c === 'de-novo' ? 'normal' : c;
    cenarios[c] = [primeira, await rodar.fluxo({ ambiente, rede, antes: sobra(primeira) })];
  }
  const pedeTestes = licao === 'testes';
  return {
    cenarios, clube,
    testes: pedeTestes ? await rodar.testes({ rede: 'normal' }) : null,
    testesSemInternet: pedeTestes ? await rodar.testes({ rede: 'sem-internet' }) : null,
  };
}

/* ────────────────────────────────────────────────────────────────────────
   Lendo o que o fluxo deixou
   ──────────────────────────────────────────────────────────────────────── */

export interface ContextoDosDados {
  arquivos: Record<string, string>;
  conferencia: ConferenciaDeDados | null;
  linguagem: LeituraDosDados;
  sqlite: MotorSqlJs;
}

const execucao = (ctx: ContextoDosDados, c: CenarioDeDados, i = 0) => ctx.conferencia?.cenarios[c]?.[i];

function brutasDe(e: ExecucaoDeDados | undefined): unknown[] | null {
  const t = e?.arquivos[ARQUIVOS_DO_FLUXO.brutas];
  if (t === undefined) return null;
  try {
    const v = JSON.parse(t) as unknown;
    return Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

/** Lê um CSV como o pandas e o `write.csv` do R o escrevem: vírgula, aspas dobradas. */
export function lerCsv(texto: string): Record<string, string>[] {
  const linhas: string[][] = [];
  let campo = '';
  let linha: string[] = [];
  let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ',') { linha.push(campo); campo = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      linha.push(campo);
      linhas.push(linha);
      linha = [];
      campo = '';
    } else campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const [cab, ...resto] = linhas.filter(l => l.some(x => x !== ''));
  if (!cab) return [];
  return resto.map(l => Object.fromEntries(cab.map((k, i) => [k, l[i] ?? ''])));
}

function tratadasDe(e: ExecucaoDeDados | undefined): Record<string, string>[] | null {
  const t = e?.arquivos[ARQUIVOS_DO_FLUXO.tratadas];
  return t === undefined ? null : lerCsv(t);
}

function bancoDe(ctx: ContextoDosDados, e: ExecucaoDeDados | undefined): { erro: string } | Record<string, unknown>[] | null {
  const b = e?.binarios[ARQUIVOS_DO_FLUXO.banco];
  if (!b) return null;
  const db = new ctx.sqlite.Database(b);
  try {
    const r = db.exec('SELECT * FROM inscricoes') as { columns: string[]; values: unknown[][] }[];
    if (!r.length) return [];
    const { columns, values } = r[0];
    return values.map(v => Object.fromEntries(columns.map((k, i) => [k, v[i]])));
  } catch (err) {
    return { erro: err instanceof Error ? err.message : String(err) };
  } finally {
    db.close();
  }
}

const vazio = (v: unknown) => v === null || v === undefined || v === '' || v === 'NA' || v === 'nan' || v === 'NaN';
const mesmoNumero = (v: unknown, n: number | null) => (n === null ? vazio(v) : !vazio(v) && Number(v) === n);
const caiu = (e: ExecucaoDeDados | undefined) => !!e && /Traceback \(most recent call last\)|^Error in |Execução interrompida/m.test(`${e.saida}\n${e.erro}`);

/** Os erros de uma tabela tratada contra o que o tratamento tem de entregar, um por tipo. */
function conferirTabela(linhas: Record<string, unknown>[], esperadas: InscricaoTratada[]) {
  const porId = new Map(esperadas.map(x => [x.id, x]));
  const ids = linhas.map(l => String(l.id ?? ''));
  const repetidos = ids.filter((x, i) => ids.indexOf(x) !== i);
  const faltam = esperadas.filter(x => !ids.includes(x.id)).map(x => x.id);
  const estranhos = ids.filter(x => !porId.has(x));
  const unidadeErrada = linhas.filter(l => porId.get(String(l.id))?.unidade !== l.unidade);
  const idadeErrada = linhas.filter(l => {
    const x = porId.get(String(l.id));
    return x && !mesmoNumero(l.idade, x.idade);
  });
  const dataErrada = linhas.filter(l => {
    const x = porId.get(String(l.id));
    return x && x.inscrito_em !== l.inscrito_em;
  });
  return { repetidos, faltam, estranhos, unidadeErrada, idadeErrada, dataErrada };
}

/* ────────────────────────────────────────────────────────────────────────
   As tarefas
   ──────────────────────────────────────────────────────────────────────── */

export type PassosDosDados = { pandas: string[]; r: string[] };

export interface MetaDosDados {
  id: string;
  titulo: string;
  passos: PassosDosDados;
  feita: (ctx: ContextoDosDados) => boolean;
  motivo: (ctx: ContextoDosDados) => string | undefined;
}

/** O que impede qualquer tarefa da lição de ser lida: ninguém conferiu, ou o fluxo caiu. */
function motivoComum(ctx: ContextoDosDados, cenario: CenarioDeDados = 'normal'): string | undefined {
  if (!ctx.conferencia) return 'Aperte Conferir: a conferência roda o fluxo e lê o que ele deixou na pasta.';
  const e = execucao(ctx, cenario);
  if (!e) return 'A conferência não rodou este cenário.';
  if (caiu(e)) {
    const ultima = `${e.erro}\n${e.saida}`.trim().split('\n').filter(Boolean).pop() ?? '';
    return `O fluxo caiu antes de terminar: ${ultima}`;
  }
  return undefined;
}

const nomeDoClube = (ctx: ContextoDosDados) => ctx.conferencia!.clube.nome;

function todasAsPaginas(ctx: ContextoDosDados, i = 0): boolean {
  const b = brutasDe(execucao(ctx, ctx.conferencia?.cenarios['de-novo'] && i ? 'de-novo' : 'normal', i));
  if (!b || !ctx.conferencia) return false;
  const esperado = paginasDo(ctx.conferencia.clube).flat();
  return b.length === esperado.length && JSON.stringify(b) === JSON.stringify(esperado);
}

function motivoDasBrutas(ctx: ContextoDosDados, e: ExecucaoDeDados | undefined): string | undefined {
  const b = brutasDe(e);
  if (!b) return `O fluxo não deixou ${ARQUIVOS_DO_FLUXO.brutas}, ou ele não é uma lista JSON.`;
  const clube = ctx.conferencia!.clube;
  const total = totalCruoDo(clube);
  if (b.length === paginasDo(clube)[0].length) return `Vieram ${b.length} inscrições, que é só a primeira página: leia total_paginas na resposta e peça as outras.`;
  if (b.length !== total) return `Vieram ${b.length} inscrições, e a associação tem ${total} somando as ${paginasDo(clube).length} páginas.`;
  return 'A coleta tem o tamanho certo, mas não é o que a associação mandou: guarde as inscrições como chegaram, na ordem das páginas, sem tratar nem tirar repetidas — isso é trabalho do tratamento.';
}

const COLETA: MetaDosDados[] = [
  {
    id: 'todas-as-paginas',
    titulo: 'Coletar todas as páginas',
    passos: {
      pandas: [
        'A resposta da associação traz total_paginas: peça a página 1, leia esse número e peça da 2 até ele, com ?pagina=N no endereço.',
        'Junte as inscrições de todas as páginas numa lista só, na ordem em que chegaram.',
        'Rode python fluxo.py no terminal e abra dados/inscricoes_brutas.json para ver quantas vieram.',
      ],
      r: [
        'A resposta da associação traz total_paginas: peça a página 1, leia esse número e peça da 2 até ele, com ?pagina=N no endereço.',
        'Junte as inscrições com c(inscricoes, pagina$inscricoes): cada página é uma lista, e c() emenda uma na outra.',
        'Rode Rscript fluxo.R no terminal e abra dados/inscricoes_brutas.json para ver quantas vieram.',
      ],
    },
    feita: ctx => !motivoComum(ctx) && brutasDe(execucao(ctx, 'normal'))?.length === (ctx.conferencia ? totalCruoDo(ctx.conferencia.clube) : -1),
    motivo: ctx => motivoComum(ctx) ?? motivoDasBrutas(ctx, execucao(ctx, 'normal')),
  },
  {
    id: 'como-chegou',
    titulo: 'Guardar a coleta como chegou',
    passos: {
      pandas: [
        'A coleta crua é a prova do que a associação mandou: grave a lista com json.dump, sem tratar nada.',
        'A inscrição repetida entre a página 1 e a 2 fica: é o tratamento, na lição seguinte, que a tira.',
      ],
      r: [
        'Leia cada página com fromJSON(arquivo, simplifyVector = FALSE): simplificada, a idade que veio como "12" e a que veio como 12 viram o mesmo texto.',
        'Grave com write_json(inscricoes, ..., auto_unbox = TRUE, null = "null"), sem tratar nada: a repetida entre a página 1 e a 2 fica para o tratamento.',
      ],
    },
    feita: ctx => !motivoComum(ctx) && todasAsPaginas(ctx),
    motivo: ctx => motivoComum(ctx) ?? motivoDasBrutas(ctx, execucao(ctx, 'normal')),
  },
  {
    id: 'de-novo',
    titulo: 'Rodar de novo troca a coleta, e não soma outra',
    passos: {
      pandas: [
        'Abra o arquivo com open(..., \'w\'), que escreve do zero, e não com \'a\', que acrescenta ao fim.',
        'Rode python fluxo.py duas vezes seguidas e confira que o arquivo continua do mesmo tamanho.',
      ],
      r: [
        'write_json escreve o arquivo do zero a cada vez; cat(..., append = TRUE) acrescenta ao fim.',
        'Rode Rscript fluxo.R duas vezes seguidas e confira que o arquivo continua do mesmo tamanho.',
      ],
    },
    feita: ctx => !motivoComum(ctx, 'de-novo') && todasAsPaginas(ctx) && todasAsPaginas(ctx, 1),
    motivo: ctx => {
      const m = motivoComum(ctx, 'de-novo') ?? motivoComum(ctx);
      if (m) return m;
      if (!todasAsPaginas(ctx)) return 'Antes, a primeira coleta precisa trazer todas as páginas, como chegaram.';
      const n = brutasDe(execucao(ctx, 'de-novo', 1))?.length ?? 0;
      return `Na segunda execução o arquivo ficou com ${n} inscrições: o fluxo juntou a coleta nova à de antes.`;
    },
  },
];

function motivoDaTabela(linhas: Record<string, unknown>[] | null, esperadas: InscricaoTratada[], onde: string, so?: 'linhas' | 'unidade' | 'idade' | 'data'): string | undefined {
  if (!linhas) return `O fluxo não deixou ${onde}.`;
  const t = conferirTabela(linhas, esperadas);
  if (!so || so === 'linhas') {
    if (t.repetidos.length) return `${onde} tem ${t.repetidos.length} inscrição(ões) repetida(s), como ${t.repetidos[0]}: tire as repetidas pelo id.`;
    if (t.faltam.length) return `Faltam ${t.faltam.length} inscrições em ${onde}, como ${t.faltam[0]}.`;
    if (t.estranhos.length) return `${onde} tem inscrições que a associação não mandou, como ${t.estranhos[0]}.`;
  }
  if ((!so || so === 'unidade') && t.unidadeErrada.length) {
    const l = t.unidadeErrada[0];
    return `${t.unidadeErrada.length} linha(s) com a unidade fora do cadastro, como "${String(l.unidade)}" em ${String(l.id)}: as unidades são ${UNIDADES.join(', ')}, com acento e maiúscula.`;
  }
  if ((!so || so === 'idade') && t.idadeErrada.length) {
    const l = t.idadeErrada[0];
    const x = esperadas.find(e => e.id === l.id)!;
    return x.idade === null
      ? `A idade de ${String(l.id)} não veio, e ficou "${String(l.idade)}": a que falta continua faltando — zero ou a média seriam uma idade que ninguém disse.`
      : `A idade de ${String(l.id)} ficou "${String(l.idade)}", e devia ser ${x.idade}: algumas vêm como texto, e viram número.`;
  }
  if ((!so || so === 'data') && t.dataErrada.length) {
    const l = t.dataErrada[0];
    return `A data de ${String(l.id)} ficou "${String(l.inscrito_em)}": todas no formato AAAA-MM-DD, inclusive as que chegaram como DD/MM/AAAA.`;
  }
  return undefined;
}

const tabelaCerta = (linhas: Record<string, unknown>[] | null, esperadas: InscricaoTratada[], so?: 'linhas' | 'unidade' | 'idade' | 'data') =>
  !!linhas && !motivoDaTabela(linhas, esperadas, '', so);

const metaDaTabela = (id: string, titulo: string, so: 'linhas' | 'unidade' | 'idade' | 'data', passos: PassosDosDados): MetaDosDados => ({
  id, titulo, passos,
  feita: ctx => !motivoComum(ctx) && tabelaCerta(tratadasDe(execucao(ctx, 'normal')), ctx.conferencia!.clube.tratadas, so),
  motivo: ctx => motivoComum(ctx) ?? motivoDaTabela(tratadasDe(execucao(ctx, 'normal')), ctx.conferencia!.clube.tratadas, ARQUIVOS_DO_FLUXO.tratadas, so),
});

const TRATAMENTO: MetaDosDados[] = [
  metaDaTabela('uma-por-inscricao', 'Uma linha por inscrição', 'linhas', {
    pandas: [
      'Monte um DataFrame com as inscrições coletadas e tire as repetidas com drop_duplicates(subset=\'id\').',
      'Grave com df.to_csv(\'dados/inscricoes.csv\', index=False).',
    ],
    r: [
      'Monte a tabela com fromJSON(toJSON(inscricoes, auto_unbox = TRUE, null = "null")) e tire as repetidas com df[!duplicated(df$id), ].',
      'Grave com write.csv(df, "dados/inscricoes.csv", row.names = FALSE).',
    ],
  }),
  metaDaTabela('unidade', 'A unidade escrita de um jeito só', 'unidade', {
    pandas: [
      'Para comparar, reduza cada unidade a uma chave: sem acento (unicodedata.normalize(\'NFD\', ...)), sem espaço nas pontas e em minúsculas.',
      'Monte um dicionário da chave para o nome do cadastro — Águia, Arara, Falcão, Onça, Tucano — e troque cada unidade pelo nome dele.',
    ],
    r: [
      'Para comparar, reduza cada unidade a uma chave: sem acento (chartr("ÁÃÇ...", "AAC...", texto)), sem espaço nas pontas (trimws) e em minúsculas (tolower).',
      'Monte um vetor com nomes, da chave para o nome do cadastro — Águia, Arara, Falcão, Onça, Tucano — e troque cada unidade pelo nome dele.',
    ],
  }),
  metaDaTabela('idade', 'A idade como número, e a que falta continua faltando', 'idade', {
    pandas: [
      'pd.to_numeric(df[\'idade\']) transforma "12" em 12.',
      'Com uma idade faltando a coluna vira float e o 12 é gravado como 12.0: .astype(\'Int64\') guarda inteiro e deixa a falta vazia.',
      'Não preencha a que falta com zero nem com a média: seria uma idade que ninguém disse.',
    ],
    r: [
      'as.integer(df$idade) transforma "12" em 12, e a que falta continua NA.',
      'Não preencha o NA com zero nem com a média: seria uma idade que ninguém disse.',
    ],
  }),
  metaDaTabela('data', 'A data num formato só', 'data', {
    pandas: [
      'Algumas datas chegam como 05/03/2027: troque por 2027-03-05.',
      'Uma função que separa dia, mês e ano pela barra resolve, e deixa as que já estão em AAAA-MM-DD como estão.',
    ],
    r: [
      'Algumas datas chegam como 05/03/2027: troque por 2027-03-05.',
      'format(as.Date(texto, format = "%d/%m/%Y"), "%Y-%m-%d") converte, só nas que têm barra.',
    ],
  }),
];

function motivoDoRelatorio(texto: string | undefined, clube: ClubeDaAssociacao): string | undefined {
  if (texto === undefined) return `O fluxo não deixou ${ARQUIVOS_DO_FLUXO.relatorio}.`;
  const linhas = texto.split('\n');
  const temLinha = (pred: (l: string) => boolean) => linhas.some(pred);
  const numero = (l: string, n: number) => new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(l);
  const total = clube.tratadas.length;
  if (!temLinha(l => /total/i.test(l) && numero(l, total))) return `O relatório não diz o total: falta uma linha com "Total" e ${total}.`;
  const pendentes = clube.tratadas.filter(x => !x.pagou).length;
  if (!temLinha(l => /pend/i.test(l) && numero(l, pendentes))) return `O relatório não diz quantos estão com o pagamento pendente (${pendentes}).`;
  for (const u of UNIDADES) {
    const n = clube.tratadas.filter(x => x.unidade === u).length;
    if (!temLinha(l => l.includes(u) && numero(l, n))) return `O relatório não diz quantos são da unidade ${u} (${n}), na mesma linha.`;
  }
  return undefined;
}

const BANCO: MetaDosDados[] = [
  {
    id: 'no-banco',
    titulo: 'Guardar as inscrições tratadas no banco',
    passos: {
      pandas: [
        'Abra o banco com sqlite3.connect(\'dados/clube.db\').',
        'df.to_sql(\'inscricoes\', conexao, index=False) grava o DataFrame tratado numa tabela inscricoes.',
      ],
      r: [
        'Abra o banco com dbConnect(RSQLite::SQLite(), "dados/clube.db"), com library(DBI) no começo.',
        'dbWriteTable(conexao, "inscricoes", df) grava a tabela tratada, e on.exit(dbDisconnect(conexao)) fecha o banco no fim da função.',
      ],
    },
    feita: ctx => {
      if (motivoComum(ctx)) return false;
      const t = bancoDe(ctx, execucao(ctx, 'normal'));
      return Array.isArray(t) && tabelaCerta(t, ctx.conferencia!.clube.tratadas);
    },
    motivo: ctx => {
      const m = motivoComum(ctx);
      if (m) return m;
      const t = bancoDe(ctx, execucao(ctx, 'normal'));
      if (t && !Array.isArray(t)) return `O banco ${ARQUIVOS_DO_FLUXO.banco} existe, mas a tabela inscricoes não se lê: ${t.erro}.`;
      return motivoDaTabela(t, ctx.conferencia!.clube.tratadas, `a tabela inscricoes de ${ARQUIVOS_DO_FLUXO.banco}`);
    },
  },
  {
    id: 'banco-de-novo',
    titulo: 'Rodar de novo não duplica o banco',
    passos: {
      pandas: [
        'to_sql com if_exists=\'append\' soma a coleta nova à de antes: na segunda execução cada inscrição aparece duas vezes.',
        'if_exists=\'replace\' troca a tabela inteira pela coleta de agora.',
      ],
      r: [
        'dbWriteTable com append = TRUE soma a coleta nova à de antes: na segunda execução cada inscrição aparece duas vezes.',
        'overwrite = TRUE troca a tabela inteira pela coleta de agora.',
      ],
    },
    feita: ctx => {
      if (motivoComum(ctx, 'de-novo')) return false;
      const t = bancoDe(ctx, execucao(ctx, 'de-novo', 1));
      return Array.isArray(t) && tabelaCerta(t, ctx.conferencia!.clube.tratadas);
    },
    motivo: ctx => {
      const m = motivoComum(ctx, 'de-novo');
      if (m) return m;
      const t = bancoDe(ctx, execucao(ctx, 'de-novo', 1));
      if (!Array.isArray(t)) return 'Antes, o fluxo precisa guardar a tabela inscricoes no banco.';
      return `Depois da segunda execução a tabela inscricoes tem ${t.length} linhas: ${motivoDaTabela(t, ctx.conferencia!.clube.tratadas, 'ela') ?? ''}`.trim();
    },
  },
  {
    id: 'relatorio',
    titulo: 'Publicar o relatório: o total, os pendentes e cada unidade',
    passos: {
      pandas: [
        'Depois de guardar, leia do banco: SELECT COUNT(*), o COUNT(*) com WHERE NOT pagou e o COUNT(*) com GROUP BY unidade.',
        'Escreva relatorio.md com uma linha para o total, uma para os pendentes e uma por unidade, com o nome e o número.',
      ],
      r: [
        'Depois de guardar, leia do banco com dbGetQuery: o COUNT(*), o COUNT(*) com WHERE NOT pagou e o COUNT(*) com GROUP BY unidade.',
        'Escreva relatorio.md com writeLines: uma linha para o total, uma para os pendentes e uma por unidade, com o nome e o número.',
      ],
    },
    feita: ctx => !motivoComum(ctx) && !motivoDoRelatorio(execucao(ctx, 'normal')?.arquivos[ARQUIVOS_DO_FLUXO.relatorio], ctx.conferencia!.clube),
    motivo: ctx => motivoComum(ctx) ?? motivoDoRelatorio(execucao(ctx, 'normal')?.arquivos[ARQUIVOS_DO_FLUXO.relatorio], ctx.conferencia!.clube),
  },
];

const TOKENS = [TOKEN_DO_CLUBE, TOKEN_DA_CONFERENCIA];

const SEGREDO: MetaDosDados[] = [
  {
    id: 'token-do-ambiente',
    titulo: 'Ler o token do ambiente',
    passos: {
      pandas: [
        'Troque o TOKEN escrito no código por os.environ.get(\'ASSOCIACAO_TOKEN\').',
        'No terminal, export ASSOCIACAO_TOKEN=... antes do python fluxo.py.',
        'A conferência põe no ambiente o token de outro clube e espera as inscrições dele.',
      ],
      r: [
        'Troque o TOKEN escrito no código por Sys.getenv("ASSOCIACAO_TOKEN").',
        'No terminal, export ASSOCIACAO_TOKEN=... antes do Rscript fluxo.R.',
        'A conferência põe no ambiente o token de outro clube e espera as inscrições dele.',
      ],
    },
    feita: ctx => {
      if (motivoComum(ctx)) return false;
      const t = bancoDe(ctx, execucao(ctx, 'normal'));
      return Array.isArray(t) && tabelaCerta(t, ctx.conferencia!.clube.tratadas, 'linhas');
    },
    motivo: ctx => {
      const m = motivoComum(ctx);
      if (m) return m;
      const t = bancoDe(ctx, execucao(ctx, 'normal'));
      if (Array.isArray(t) && t.some(l => String(l.id).startsWith('PIO-'))) {
        return `Com o token do ${nomeDoClube(ctx)} no ambiente, o fluxo trouxe as inscrições do Clube Pioneiros: o token ainda está escrito no código.`;
      }
      return motivoDaTabela(Array.isArray(t) ? t : null, ctx.conferencia!.clube.tratadas, `a tabela inscricoes de ${ARQUIVOS_DO_FLUXO.banco}`, 'linhas');
    },
  },
  {
    id: 'sem-token',
    titulo: 'Sem token, o fluxo explica e para',
    passos: {
      pandas: [
        'os.environ[\'ASSOCIACAO_TOKEN\'] sem o export cai com KeyError; os.environ.get devolve None, e o pedido vai com "Bearer None" e volta 401.',
        'Confira antes de pedir: if not token: sys.exit(\'Falta o token da associação: rode export ASSOCIACAO_TOKEN=...\').',
      ],
      r: [
        'Sem o export, Sys.getenv devolve "", e o pedido vai com "Bearer " e volta 401.',
        'Confira antes de pedir: if (valor == "") { message("Falta o token: rode export ASSOCIACAO_TOKEN=..."); quit(status = 1) }. O stop() sairia como o programa caindo, com "Execution halted".',
      ],
    },
    feita: ctx => {
      const e = execucao(ctx, 'sem-token');
      return !!e && e.codigo !== 0 && !caiu(e) && `${e.saida}\n${e.erro}`.includes(VARIAVEL_DO_TOKEN);
    },
    motivo: ctx => {
      if (!ctx.conferencia) return motivoComum(ctx);
      const e = execucao(ctx, 'sem-token');
      if (!e) return 'A conferência não rodou o fluxo sem o token.';
      if (caiu(e)) return `Sem o token no ambiente o fluxo caiu com um erro: ${`${e.erro}`.trim().split('\n').pop()}. Diga o que falta e pare.`;
      if (e.codigo === 0) return 'Sem o token no ambiente o fluxo terminou como se nada faltasse: pare com um código de erro, para quem agenda o fluxo saber.';
      return `Sem o token o fluxo parou, mas a mensagem não diz qual variável falta: cite ${VARIAVEL_DO_TOKEN}.`;
    },
  },
  {
    id: 'token-fora-do-codigo',
    titulo: 'O token não fica em arquivo nenhum do repositório',
    passos: {
      pandas: [
        'Tire o token do fluxo.py: ele vive só no ambiente do terminal.',
        'Se guardar num arquivo para não digitar de novo, ponha o arquivo no .gitignore.',
      ],
      r: [
        'Tire o token do fluxo.R: ele vive só no ambiente do terminal.',
        'Se guardar num arquivo para não digitar de novo, ponha o arquivo no .gitignore.',
      ],
    },
    feita: ctx => !!ctx.conferencia && versionados(ctx.arquivos).every(n => !TOKENS.some(t => ctx.arquivos[n].includes(t))),
    motivo: ctx => {
      if (!ctx.conferencia) return motivoComum(ctx);
      const onde = versionados(ctx.arquivos).filter(n => TOKENS.some(t => ctx.arquivos[n].includes(t)));
      return `O token está em ${onde.join(', ')}, que vai para o repositório: quem lê o repositório usa o token do clube.`;
    },
  },
];

function linhasNovas(antes: string | undefined, depois: string | undefined): string[] {
  const a = (antes ?? '').split('\n').filter(Boolean);
  const d = (depois ?? '').split('\n').filter(Boolean);
  return d.length > a.length && d.slice(0, a.length).join('\n') === a.join('\n') ? d.slice(a.length) : d.length > a.length ? d.slice(a.length) : [];
}

const HORA = /\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/;

function metaDaFalha(cenario: 'fora-do-ar' | 'sem-internet', titulo: string, passos: PassosDosDados): MetaDosDados {
  const motivo = (ctx: ContextoDosDados) => {
    const m = motivoComum(ctx);
    if (m) return m;
    const [a, b] = ctx.conferencia!.cenarios[cenario] ?? [];
    if (!a || !b) return 'A conferência não rodou este cenário.';
    if (caiu(b)) return `Com a associação ${cenario === 'fora-do-ar' ? 'fora do ar (503)' : 'inalcançável, sem internet'}, o fluxo caiu: ${`${b.erro}`.trim().split('\n').pop()}.`;
    const tb = bancoDe(ctx, b);
    const ta = bancoDe(ctx, a);
    if (!Array.isArray(ta)) return 'Antes, a execução normal precisa guardar a tabela inscricoes no banco.';
    if (!Array.isArray(tb) || tb.length !== ta.length) return `A falha ${Array.isArray(tb) ? `deixou a tabela com ${tb.length} linhas` : 'levou o banco junto'}: o fluxo apagou o que tinha antes de saber se a coleta nova vinha. Só troque o banco depois de coletar.`;
    if (b.arquivos[ARQUIVOS_DO_FLUXO.relatorio] !== a.arquivos[ARQUIVOS_DO_FLUXO.relatorio]) return 'A falha mudou o relatório: com a coleta falhando, ele continua o da última coleta que deu certo.';
    return undefined;
  };
  return { id: cenario, titulo, passos, feita: ctx => !motivo(ctx), motivo };
}

const FALHA: MetaDosDados[] = [
  metaDaFalha('fora-do-ar', 'Com a associação fora do ar, o fluxo não cai e o banco fica', {
    pandas: [
      'Fora do ar a associação responde 503, e o urlopen levanta urllib.error.HTTPError.',
      'Ponha a coleta num try, e só trate, guarde e publique depois que ela deu certo: o banco e o relatório continuam os da última coleta.',
    ],
    r: [
      'Fora do ar a associação responde 503, e o download.file avisa (warning) com o status e depois para (error) com "cannot open URL".',
      'Ponha a coleta num tryCatch, e só trate, guarde e publique depois que ela deu certo: o banco e o relatório continuam os da última coleta.',
    ],
  }),
  metaDaFalha('sem-internet', 'Sem internet, também não', {
    pandas: [
      'Sem internet o urlopen levanta urllib.error.URLError, que não é HTTPError: quem trata só o HTTPError cai aqui.',
      'HTTPError é filha de URLError: except urllib.error.URLError pega os dois.',
    ],
    r: [
      'Sem internet o download.file avisa que o nome não se resolve, e para do mesmo jeito.',
      'O mesmo tryCatch pega os dois casos; na função de falha, registre e saia com quit(status = 1).',
    ],
  }),
  {
    id: 'log-da-falha',
    titulo: 'A falha fica no log, com a hora',
    passos: {
      pandas: [
        'logging.basicConfig(filename=\'logs/fluxo.log\', level=logging.INFO, format=\'%(asctime)s %(levelname)s %(message)s\'), com os.makedirs(\'logs\', exist_ok=True) antes.',
        'No except, logging.error(\'Coleta falhou: %s\', erro): o 503 aparece no texto do erro.',
      ],
      r: [
        'Escreva no log com cat(sprintf("%s %s %s\\n", format(Sys.time(), "%Y-%m-%d %H:%M:%S"), nivel, texto), file = "logs/fluxo.log", append = TRUE), com dir.create("logs") antes.',
        'O 503 só aparece no aviso: tryCatch(coletar(chave), warning = falhou, error = falhou), com conditionMessage(erro) na linha do log.',
      ],
    },
    feita: ctx => !motivoDoLog(ctx),
    motivo: ctx => motivoDoLog(ctx),
  },
  {
    id: 'log-do-sucesso',
    titulo: 'A coleta que deu certo também fica no log',
    passos: {
      pandas: [
        'Depois de publicar, logging.info(\'Coleta ok: %d inscrições\', len(df)): quem lê o log no dia seguinte sabe que a última deu certo e com quantas.',
      ],
      r: [
        'Depois de publicar, registre a coleta que deu certo com quantas inscrições: quem lê o log no dia seguinte sabe que a última deu certo.',
      ],
    },
    feita: ctx => !motivoDoSucesso(ctx),
    motivo: ctx => motivoDoSucesso(ctx),
  },
];

function motivoDoLog(ctx: ContextoDosDados): string | undefined {
  const m = motivoComum(ctx);
  if (m) return m;
  for (const c of ['fora-do-ar', 'sem-internet'] as const) {
    const [a, b] = ctx.conferencia!.cenarios[c] ?? [];
    if (!a || !b) return 'A conferência não rodou os cenários de falha.';
    const novas = linhasNovas(a.arquivos[ARQUIVOS_DO_FLUXO.log], b.arquivos[ARQUIVOS_DO_FLUXO.log]);
    if (!novas.length) return `Depois da falha ${c === 'fora-do-ar' ? 'do 503' : 'sem internet'}, ${ARQUIVOS_DO_FLUXO.log} não ganhou linha nenhuma.`;
    if (!novas.some(l => HORA.test(l))) return 'A linha da falha no log não tem a data e a hora: sem elas, ninguém sabe quando a coleta falhou.';
    if (c === 'fora-do-ar' && !novas.some(l => /503/.test(l))) return 'A linha da falha no log não diz o que aconteceu: escreva o erro, que traz o 503.';
  }
  return undefined;
}

function motivoDoSucesso(ctx: ContextoDosDados): string | undefined {
  const m = motivoComum(ctx);
  if (m) return m;
  const log = execucao(ctx, 'normal')?.arquivos[ARQUIVOS_DO_FLUXO.log];
  if (log === undefined) return `O fluxo não deixou ${ARQUIVOS_DO_FLUXO.log}.`;
  const n = ctx.conferencia!.clube.tratadas.length;
  const linhas = log.split('\n').filter(Boolean);
  if (!linhas.some(l => HORA.test(l) && new RegExp(`(^|[^0-9])${n}([^0-9]|$)`).test(l))) return `Depois de uma coleta que deu certo, o log não tem uma linha com a hora e as ${n} inscrições.`;
  return undefined;
}

const TESTES: MetaDosDados[] = [
  {
    id: 'tres-testes',
    titulo: 'Três testes ou mais, passando',
    passos: {
      pandas: [
        'Crie test_fluxo.py com uma classe que herda de unittest.TestCase e métodos que começam com test_.',
        'Teste o tratamento: a data brasileira vira ISO, a unidade escrita de outro jeito vira a do cadastro, a repetida conta uma vez.',
        'Rode python -m unittest no terminal.',
      ],
      r: [
        'Crie tests/test-fluxo.R com blocos test_that("...", { expect_equal(...) }).',
        'Teste o tratamento: a data brasileira vira ISO, a unidade escrita de outro jeito vira a do cadastro, a repetida conta uma vez.',
        'Rode Rscript -e \'testthat::test_dir("tests")\' no terminal.',
      ],
    },
    feita: ctx => !motivoDosTestes(ctx),
    motivo: ctx => motivoDosTestes(ctx),
  },
  {
    id: 'testes-chamam-o-projeto',
    titulo: 'Os testes chamam o fluxo, e não uma cópia dele',
    passos: {
      pandas: [
        'No test_fluxo.py, from fluxo import tratar, data_iso: o teste confere a função que o fluxo usa.',
        'É o if __name__ == \'__main__\': do fluxo.py que deixa importar sem disparar a coleta.',
      ],
      r: [
        'No começo do teste, source("../fluxo.R"): o test_dir roda o teste de dentro da pasta tests, e o teste confere a função que o fluxo usa.',
        'É o if (sys.nframe() == 0) do fluxo.R que deixa carregar as funções sem disparar a coleta.',
      ],
    },
    feita: ctx => {
      const testes = ctx.linguagem.arquivosDeTeste(ctx.arquivos);
      return !!ctx.conferencia && testes.length > 0 && testes.every(n => ctx.linguagem.importaOProjeto(ctx.arquivos[n]));
    },
    motivo: ctx => {
      if (!ctx.conferencia) return motivoComum(ctx);
      const testes = ctx.linguagem.arquivosDeTeste(ctx.arquivos);
      if (!testes.length) return 'O projeto ainda não tem arquivo de teste.';
      const copia = testes.find(n => !ctx.linguagem.importaOProjeto(ctx.arquivos[n]));
      return `${copia} não importa nada do fluxo: um teste que confere uma cópia passa mesmo com o fluxo quebrado.`;
    },
  },
  {
    id: 'testes-sem-internet',
    titulo: 'Os testes passam sem internet',
    passos: {
      pandas: [
        'Teste o tratamento com inscrições escritas no próprio teste, e não com a coleta: teste que depende da associação cai quando ela cai.',
      ],
      r: [
        'Teste o tratamento com inscrições escritas no próprio teste, e não com a coleta: teste que depende da associação cai quando ela cai.',
      ],
    },
    feita: ctx => {
      const t = ctx.conferencia?.testesSemInternet;
      return !!t && t.total >= 3 && t.falharam === 0 && t.codigo === 0;
    },
    motivo: ctx => {
      if (!ctx.conferencia) return motivoComum(ctx);
      const t = ctx.conferencia.testesSemInternet;
      if (!t || t.total === 0) return 'Sem internet nenhum teste rodou.';
      if (t.falharam) return `Sem internet ${t.falharam} teste(s) falharam: algum depende da associação responder.`;
      return 'Sem internet os testes não terminaram bem.';
    },
  },
];

function motivoDosTestes(ctx: ContextoDosDados): string | undefined {
  if (!ctx.conferencia) return motivoComum(ctx);
  const t = ctx.conferencia.testes;
  if (!t || t.total === 0) return `${ctx.linguagem.comandoDeTeste} não achou teste nenhum.`;
  if (t.total < 3) return `Rodaram ${t.total} teste(s): o requisito pede pelo menos três.`;
  if (t.falharam) return `${t.falharam} teste(s) falharam: ${ctx.linguagem.comandoDeTeste} no terminal mostra qual.`;
  /* Os testes valem sobre o fluxo que funciona: o fluxo inteiro continua de pé. */
  const m = motivoComum(ctx);
  if (m) return m;
  const banco = bancoDe(ctx, execucao(ctx, 'normal'));
  if (!Array.isArray(banco) || !tabelaCerta(banco, ctx.conferencia.clube.tratadas)) return 'Os testes passam, mas o fluxo deixou de guardar as inscrições certas no banco.';
  return undefined;
}

export const METAS_DOS_DADOS: Record<LicaoDeDados, MetaDosDados[]> = {
  coleta: COLETA,
  tratamento: TRATAMENTO,
  banco: BANCO,
  segredo: SEGREDO,
  falha: FALHA,
  testes: TESTES,
};
