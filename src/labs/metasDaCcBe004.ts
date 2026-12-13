import {
  codigo, codigoDoCaderno, eixoIdentificado, figurasMostradas, palavras, secao, tabelasMostradas, texto,
  textoDasSaidas, textoEscrito, tipoDoEixo, type CelulaDoCaderno,
} from './cadernoDeAnalise';
import type { EixoDaFigura } from './nucleoDoCaderno';

/**
 * As nove lições de fazer da CC-BE004 — Pandas —, e o que cada uma cobra.
 *
 * ── Os dados são reais ───────────────────────────────────────────────────
 * Os municípios do IBGE, o Censo 2022 e o PIB dos municípios, como a API os
 * entrega (`scripts/dados-do-ibge.mjs`). Nada foi plantado: o município que
 * existe na lista e não no Censo, o nome que o Censo escreve com " - UF", os
 * 273 nomes repetidos e São Paulo com onze milhões de habitantes são do
 * Brasil, e é por eles que as lições de juntar, de ausentes e de atípicos
 * existem. Os números que as tarefas conferem saem desses arquivos — mudar os
 * arquivos muda o gabarito, e `metasDaCcBe004.test.ts` reprova.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * Três coisas, e cada tarefa diz qual:
 *
 * - **o espaço de nomes**: as `perguntas` da lição são expressões em Python
 *   que o núcleo avalia depois de cada célula, sobre os DataFrames que
 *   existem agora. Não se impõe nome de variável — pergunta-se se *algum*
 *   DataFrame tem as 246 linhas de Goiás, em ordem;
 * - **o que o caderno mostrou**: a saída guardada em cada célula. "Mostrar os
 *   tipos" é ter o `dtypes` na tela, e não ter chamado a função;
 * - **o gesto**: a aprovação da proposta e o "Reiniciar e executar tudo", que
 *   só existem fazendo.
 *
 * Reiniciar o núcleo esvazia o espaço de nomes, e as tarefas que perguntam a
 * ele voltam a vermelho até as células rodarem de novo. É de propósito: o
 * caderno que só funciona na ordem em que alguém o rodou à mão não é um
 * caderno que funciona.
 */

export type LicaoDaCcBe004 =
  | 'primeiro-olhar' | 'consulta-sql' | 'combinar' | 'filtrar' | 'ausentes'
  | 'agrupar' | 'graficos' | 'grafico-que-engana' | 'analise';

/** O que se fez que só se sabe fazendo. */
export interface RegistroDoCaderno {
  /** A proposta aprovada: quando, e qual pergunta estava escrita. */
  aprovacao?: { em: number; pergunta: string };
  /** A primeira célula de código executada nesta lição. */
  primeiraExecucaoEm?: number;
  /** As fontes de quando "Reiniciar e executar tudo" terminou sem erro. */
  tudoLimpoCom?: string;
}

export interface ContextoDoCaderno {
  celulas: CelulaDoCaderno[];
  /** As respostas das perguntas da lição, no espaço de nomes de agora. */
  respostas: Record<string, unknown>;
  registro: RegistroDoCaderno;
}

export interface MetaDoCaderno {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoCaderno) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoCaderno) => string | undefined;
}

export interface DefinicaoDaLicaoDeCaderno {
  /** O nome do arquivo, na aba do caderno. */
  arquivo: string;
  /** Os arquivos de dados da pasta, de `public/assets/dados/ibge/`. */
  dados: ArquivoDeDados[];
  partida: CelulaDoCaderno[];
  perguntas: Record<string, string>;
  metas: MetaDoCaderno[];
  /** A lição que pede a proposta aprovada antes do primeiro código. */
  pedeAprovacao?: boolean;
}

export type ArquivoDeDados = 'municipios.csv' | 'censo2022.csv' | 'pib_municipios.csv' | 'ibge.db';

/** Onde cada arquivo fica, dentro da pasta do caderno. */
export const caminhoNoCaderno = (a: ArquivoDeDados) => `dados/${a}`;

/** As fontes do caderno, para saber se o "executar tudo" ainda vale. */
export const impressaoDoCaderno = (celulas: CelulaDoCaderno[]) =>
  celulas.filter(c => c.tipo === 'codigo').map(c => c.fonte.trim()).join('\n\u0000\n');

/* ────────────────────────────────────────────────────────────────────────
   Pedaços que várias lições repetem
   ──────────────────────────────────────────────────────────────────────── */

const ACHOU = (ctx: ContextoDoCaderno, chave: string) => {
  const r = ctx.respostas[chave];
  return Array.isArray(r) && r.length > 0;
};
/* Um nome que responde às duas perguntas: as três condições num DataFrame só. */
const MESMO = (ctx: ContextoDoCaderno, ...chaves: string[]) => {
  const listas = chaves.map(c => (Array.isArray(ctx.respostas[c]) ? ctx.respostas[c] as string[] : []));
  return listas[0].some(n => listas.every(l => l.includes(n)));
};
const MOSTROU = (ctx: ContextoDoCaderno, padrao: RegExp) => padrao.test(textoDasSaidas(ctx.celulas));
const ESCREVEU = (ctx: ContextoDoCaderno, padrao: RegExp) => padrao.test(codigoDoCaderno(ctx.celulas));

/* A justificativa: escrita por quem estuda, com tamanho de explicação, e
   dizendo por quê. Não se mede se ela está certa — isso é do examinador —,
   mede-se que ela existe e que não é uma palavra solta. */
function justificativa(ctx: ContextoDoCaderno, partida: CelulaDoCaderno[], minimo: number, assunto: RegExp) {
  return textoEscrito(ctx.celulas, partida).some(t =>
    palavras(t).length >= minimo && assunto.test(t)
    && /\b(porque|pois|já que|como|por isso|então|logo)\b/i.test(t));
}

const eixos = (ctx: ContextoDoCaderno): EixoDaFigura[] =>
  figurasMostradas(ctx.celulas).flatMap(f => f.eixos);

const IMPORT = 'import pandas as pd';
const LER_MUNICIPIOS = 'municipios = pd.read_csv("dados/municipios.csv")';
const LER_CENSO = 'censo = pd.read_csv("dados/censo2022.csv")';
const JUNTAR = 'brasil = municipios.merge(censo, on="codigo", how="left")';
const SEM_AUSENTES = 'brasil = brasil.dropna(subset=["populacao"])';

const enunciado = (titulo: string, corpo: string) => texto(`# ${titulo}\n\n${corpo}`);

/* ────────────────────────────────────────────────────────────────────────
   1. O primeiro olhar: carregar um CSV e inspecionar
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_PRIMEIRO_OLHAR = [
  enunciado('Os municípios do Brasil',
    'O arquivo `dados/municipios.csv` é a lista de municípios do IBGE. Carregue o arquivo num DataFrame '
    + 'e descubra o tamanho dele, o tipo de cada coluna e quantos municípios cada UF tem.\n\n'
    + 'Rode cada célula com **Shift + Enter**.'),
  codigo(IMPORT),
];

const PRIMEIRO_OLHAR: DefinicaoDaLicaoDeCaderno = {
  arquivo: '01-municipios.ipynb',
  dados: ['municipios.csv'],
  partida: PARTIDA_PRIMEIRO_OLHAR,
  perguntas: {
    carregou: "[n for n, v in quadros() if len(v) == 5571 and {'codigo', 'nome', 'uf', 'regiao'} <= set(v.columns)]",
  },
  metas: [
    {
      id: 'carregou',
      titulo: 'Carregar os municípios num DataFrame',
      passos: [
        'Numa célula nova, escreva: municipios = pd.read_csv("dados/municipios.csv")',
        'Rode com Shift + Enter. Não aparece nada embaixo, porque a linha guarda e não mostra.',
        'Numa célula seguinte, escreva só municipios e rode: a tabela aparece.',
      ],
      feita: ctx => ACHOU(ctx, 'carregou'),
      motivo: ctx => (ESCREVEU(ctx, /read_csv/) ? 'Rode a célula do read_csv: o DataFrame ainda não existe no núcleo.' : undefined),
    },
    {
      id: 'forma',
      titulo: 'Mostrar as dimensões: quantas linhas e quantas colunas',
      passos: ['Numa célula, escreva municipios.shape e rode.', 'A resposta vem como (linhas, colunas).'],
      feita: ctx => MOSTROU(ctx, /\(5571, 5\)/),
    },
    {
      id: 'tipos',
      titulo: 'Mostrar o tipo de cada coluna',
      passos: [
        'Numa célula, escreva municipios.dtypes e rode.',
        'Repare: o código é int64, um número; o nome é str, um texto.',
      ],
      feita: ctx => MOSTROU(ctx, /codigo\s+int64/),
    },
    {
      id: 'por-uf',
      titulo: 'Contar quantos municípios cada UF tem',
      passos: [
        'Uma coluna sozinha é uma Série: municipios["uf"].',
        'Conte os valores dela: municipios["uf"].value_counts()',
        'Rode. A UF com mais municípios aparece em cima.',
      ],
      feita: ctx => MOSTROU(ctx, /MG\s+853/),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   2. A consulta SQL, e os ausentes à vista
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_CONSULTA = [
  enunciado('O PIB das UFs, de um banco',
    'Nem todo dado chega em CSV. O arquivo `dados/ibge.db` é um banco SQLite com duas tabelas: `uf` '
    + '(código, sigla, nome, região) e `pib_uf` (uf, ano, pib_mil_reais), com o PIB de cada UF desde 2002.\n\n'
    + 'Traga para um DataFrame o PIB de **2023** de cada UF, com a sigla, usando uma consulta SQL. '
    + 'Depois inspecione também os municípios: quantos valores faltam em cada coluna?'),
  codigo(`${IMPORT}\nimport sqlite3\n\nbanco = sqlite3.connect("dados/ibge.db")\n${LER_MUNICIPIOS}`),
];

const CONSULTA_SQL: DefinicaoDaLicaoDeCaderno = {
  arquivo: '02-consulta-sql.ipynb',
  dados: ['ibge.db', 'municipios.csv'],
  partida: PARTIDA_CONSULTA,
  perguntas: {
    doBanco: "[n for n, v in quadros() if 'pib_mil_reais' in v.columns and 'sigla' in v.columns]",
    umAno: "[n for n, v in quadros() if 'pib_mil_reais' in v.columns and 'sigla' in v.columns and len(v) == 27 and v['sigla'].is_unique]",
  },
  metas: [
    {
      id: 'leu-sql',
      titulo: 'Trazer o PIB com a sigla da UF por uma consulta SQL',
      passos: [
        'As duas tabelas se ligam pelo código: pib_uf.uf é uf.codigo.',
        'Escreva a consulta: SELECT u.sigla, p.ano, p.pib_mil_reais FROM pib_uf p JOIN uf u ON u.codigo = p.uf',
        'Leve para o pandas: pib = pd.read_sql_query("…a consulta…", banco)',
      ],
      feita: ctx => ACHOU(ctx, 'doBanco') && ESCREVEU(ctx, /read_sql/),
      motivo: ctx => (ACHOU(ctx, 'doBanco') ? 'O DataFrame tem de vir de pd.read_sql_query, e não montado à mão.' : undefined),
    },
    {
      id: 'um-ano',
      titulo: 'Só o ano de 2023: uma linha por UF',
      passos: [
        'Sem filtro, a consulta traz 22 anos de cada UF.',
        'Acrescente WHERE p.ano = 2023 no fim da consulta e rode de novo.',
        'Confira com .shape: são 27 linhas, uma por UF.',
      ],
      feita: ctx => ACHOU(ctx, 'umAno'),
    },
    {
      id: 'dimensoes-do-banco',
      titulo: 'Mostrar as dimensões e os tipos do que veio do banco',
      passos: ['Mostre pib.shape numa célula e pib.dtypes em outra.'],
      feita: ctx => MOSTROU(ctx, /\(27, \d+\)/) && MOSTROU(ctx, /pib_mil_reais\s+int64/),
    },
    {
      id: 'ausentes',
      titulo: 'Contar os valores ausentes de cada coluna dos municípios',
      passos: [
        'municipios.isna() diz, célula por célula, se falta o valor.',
        'Some por coluna: municipios.isna().sum()',
        'Uma coluna tem um valor faltando. Qual?',
      ],
      feita: ctx => MOSTROU(ctx, /microrregiao\s+1\b/),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   3. Combinar dois conjuntos
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_COMBINAR = [
  enunciado('A lista e o Censo',
    'A lista de municípios tem a UF e a região; o Censo 2022 tem a população e a área. Junte os dois '
    + 'num DataFrame só, sem perder nenhum município da lista.\n\n'
    + 'A célula de baixo foi a primeira tentativa, juntando pelo nome. Rode e veja o que deu.'),
  codigo(`${IMPORT}\n\n${LER_MUNICIPIOS}\n${LER_CENSO}`),
  codigo('pelo_nome = municipios.merge(censo, left_on="nome", right_on="municipio")\npelo_nome.shape'),
];

const COMBINAR: DefinicaoDaLicaoDeCaderno = {
  arquivo: '03-combinar.ipynb',
  dados: ['municipios.csv', 'censo2022.csv'],
  partida: PARTIDA_COMBINAR,
  perguntas: {
    juntou: "[n for n, v in quadros() if len(v) == 5571 and {'nome', 'uf', 'populacao', 'area_km2'} <= set(v.columns)]",
  },
  metas: [
    {
      id: 'viu-vazio',
      titulo: 'Ver a junção pelo nome não achar ninguém',
      passos: [
        'Rode a célula do pelo_nome.',
        'Mostre censo.head(): o Censo escreve "Ariquemes - RO", e a lista escreve "Ariquemes".',
      ],
      feita: ctx => MOSTROU(ctx, /\(0, 9\)/),
    },
    {
      id: 'juntou',
      titulo: 'Juntar pelo código, sem perder nenhum município',
      passos: [
        'O código do IBGE é o mesmo nas duas tabelas, e não se repete.',
        'Junte por ele: brasil = municipios.merge(censo, on="codigo", how="left")',
        'how="left" guarda toda linha da lista, mesmo a que não tem par no Censo.',
        'Confira com brasil.shape: 5571 linhas.',
      ],
      feita: ctx => ACHOU(ctx, 'juntou'),
      motivo: ctx => (MOSTROU(ctx, /\(5570, \d+\)/)
        ? 'Uma junção deixou um município de fora: sem how="left", só fica quem tem par nas duas tabelas.'
        : undefined),
    },
    {
      id: 'quem-ficou-sem-par',
      titulo: 'Mostrar o município que não tem par no Censo',
      passos: [
        'Quem não tem par fica com a população vazia.',
        'Mostre só essa linha: brasil[brasil["populacao"].isna()]',
      ],
      feita: ctx => tabelasMostradas(ctx.celulas).some(t =>
        t.forma[0] === 1 && t.corpo.some(l => l.valores.some(v => v.texto === 'Boa Esperança do Norte'))),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   4. Filtrar, ordenar e selecionar
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_FILTRAR = [
  enunciado('Os municípios de Goiás',
    'Monte um DataFrame só com os municípios de Goiás (UF GO), do mais populoso para o menos populoso, '
    + 'com duas colunas: o nome e a população. Depois mostre os dez primeiros.'),
  codigo(`${IMPORT}\n\n${LER_MUNICIPIOS}\n${LER_CENSO}\n${JUNTAR}`),
];

const FILTRAR: DefinicaoDaLicaoDeCaderno = {
  arquivo: '04-filtrar.ipynb',
  dados: ['municipios.csv', 'censo2022.csv'],
  partida: PARTIDA_FILTRAR,
  perguntas: {
    goias: "[n for n, v in quadros() if len(v) == 246 and 'nome' in v.columns and 'Goiânia' in set(v['nome']) and 'Brasília' not in set(v['nome'])]",
    ordenado: "[n for n, v in quadros() if len(v) == 246 and 'populacao' in v.columns and v['populacao'].is_monotonic_decreasing]",
    selecionado: "[n for n, v in quadros() if len(v) == 246 and set(v.columns) == {'nome', 'populacao'}]",
  },
  metas: [
    {
      id: 'filtrou',
      titulo: 'Ficar só com os municípios de Goiás',
      passos: [
        'brasil["uf"] == "GO" dá True ou False para cada linha.',
        'Use isso entre colchetes para filtrar: goias = brasil[brasil["uf"] == "GO"]',
        'Confira com goias.shape: são 246.',
      ],
      feita: ctx => ACHOU(ctx, 'goias'),
    },
    {
      id: 'ordenou',
      titulo: 'Ordenar do mais populoso para o menos',
      passos: [
        'goias.sort_values("populacao") ordena do menor para o maior.',
        'Para inverter: goias.sort_values("populacao", ascending=False)',
        'Guarde o resultado: goias = goias.sort_values(…)',
      ],
      feita: ctx => MESMO(ctx, 'goias', 'ordenado'),
    },
    {
      id: 'selecionou',
      titulo: 'Ficar só com o nome e a população',
      passos: ['Uma lista de colunas entre colchetes: goias = goias[["nome", "populacao"]]'],
      feita: ctx => MESMO(ctx, 'goias', 'ordenado', 'selecionado'),
    },
    {
      id: 'dez-primeiros',
      titulo: 'Mostrar os dez mais populosos',
      passos: ['goias.head(10) mostra as dez primeiras linhas.'],
      feita: ctx => tabelasMostradas(ctx.celulas).some(t =>
        t.forma[0] === 10 && t.corpo[0]?.valores[0]?.texto === 'Goiânia'),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   5. Tratar os ausentes, e dizer por quê
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_AUSENTES = [
  enunciado('O município sem população',
    'Depois de juntar a lista com o Censo, um município ficou sem população e sem área. '
    + 'Ache quem é, decida o que fazer com ele, e escreva numa célula de texto **por que** essa é a '
    + 'estratégia certa para este caso.'),
  codigo(`${IMPORT}\n\n${LER_MUNICIPIOS}\n${LER_CENSO}\n${JUNTAR}`),
];

const AUSENTES: DefinicaoDaLicaoDeCaderno = {
  arquivo: '05-ausentes.ipynb',
  dados: ['municipios.csv', 'censo2022.csv'],
  partida: PARTIDA_AUSENTES,
  perguntas: {
    /* Pede a UF: o próprio Censo tem 5570 linhas sem ausente nenhum, e não é
       tratamento de ninguém. */
    tratado: "[n for n, v in quadros() if len(v) == 5570 and {'uf', 'populacao'} <= set(v.columns) and v['populacao'].notna().all() and v['area_km2'].notna().all()]",
    inventado: "[n for n, v in quadros() if len(v) == 5571 and {'uf', 'populacao'} <= set(v.columns) and v['populacao'].notna().all()]",
  },
  metas: [
    {
      id: 'encontrou',
      titulo: 'Contar os ausentes de cada coluna depois da junção',
      passos: ['brasil.isna().sum() conta, coluna por coluna, quantos valores faltam.'],
      feita: ctx => MOSTROU(ctx, /populacao\s+1\b/) && MOSTROU(ctx, /area_km2\s+1\b/),
    },
    {
      id: 'tratou',
      titulo: 'Tratar o município sem população sem inventar um número',
      passos: [
        'Ele não existia no dia do Censo: não há população para pôr.',
        'Encher com a média (fillna) inventaria uma cidade de 36 mil habitantes.',
        'Tire a linha da análise: brasil = brasil.dropna(subset=["populacao"])',
        'Confira: 5570 linhas, e brasil["populacao"].isna().sum() dá 0.',
      ],
      feita: ctx => ACHOU(ctx, 'tratado') && !ACHOU(ctx, 'inventado'),
      motivo: ctx => (ACHOU(ctx, 'inventado')
        ? 'Algum DataFrame tem as 5571 linhas com a população preenchida: um número foi inventado para o município que o Censo não contou.'
        : undefined),
    },
    {
      id: 'justificou',
      titulo: 'Escrever por que essa estratégia, numa célula de texto',
      passos: [
        'Crie uma célula, e troque o tipo dela para Markdown (tecla M, ou a caixa na barra).',
        'Escreva com as suas palavras: quem é o município, por que ele não tem população, e por que tirar a linha é melhor do que preencher.',
        'Rode a célula para ela virar texto.',
      ],
      feita: ctx => justificativa(ctx, PARTIDA_AUSENTES, 20, /popula|censo|munic/i),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   6. Agrupar, e os atípicos
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_AGRUPAR = [
  enunciado('As regiões',
    'Some a população de cada região, e calcule a média e a mediana da população dos municípios de '
    + 'cada uma. Na região Sudeste a média sai quase cinco vezes maior que a mediana: ache os municípios '
    + 'atípicos e explique, numa célula de texto, por que isso acontece.'),
  codigo(`${IMPORT}\n\n${LER_MUNICIPIOS}\n${LER_CENSO}\n${JUNTAR}\n${SEM_AUSENTES}`),
];

const AGRUPAR: DefinicaoDaLicaoDeCaderno = {
  arquivo: '06-regioes.ipynb',
  dados: ['municipios.csv', 'censo2022.csv'],
  partida: PARTIDA_AGRUPAR,
  perguntas: {
    total: "[n for n, v in list(quadros()) + list(series()) if len(v) == 5 and any(abs(x - 84840113) < 1 for x in linha(v, 'Sudeste'))]",
    medias: "[n for n, v in quadros() if len(v) == 5 and any(abs(x - 50863.38) < 1 for x in linha(v, 'Sudeste')) and any(abs(x - 10883.5) < 1 for x in linha(v, 'Sudeste'))]",
    atipicos: "[n for n, v in quadros() if len(v) == 605 and 'nome' in v.columns and 'São Paulo' in set(v['nome'])]",
  },
  metas: [
    {
      id: 'somou',
      titulo: 'Somar a população de cada região',
      passos: [
        'groupby junta as linhas que têm a mesma região: brasil.groupby("regiao")',
        'Escolha a coluna e a conta: brasil.groupby("regiao")["populacao"].sum()',
      ],
      feita: ctx => ACHOU(ctx, 'total') || MOSTROU(ctx, /Sudeste\s+84840113/),
    },
    {
      id: 'media-e-mediana',
      titulo: 'A média e a mediana de cada região, numa tabela',
      passos: [
        'agg faz várias contas de uma vez: brasil.groupby("regiao")["populacao"].agg(["mean", "median"])',
        'Guarde o resultado numa variável, como regioes = …',
      ],
      feita: ctx => ACHOU(ctx, 'medias'),
    },
    {
      id: 'atipicos',
      titulo: 'Achar os municípios atípicos pela regra dos quartis',
      passos: [
        'q1 = brasil["populacao"].quantile(0.25) e q3 = brasil["populacao"].quantile(0.75)',
        'O limite é q3 + 1.5 * (q3 - q1).',
        'atipicos = brasil[brasil["populacao"] > limite]',
        'Confira com atipicos.shape, e ache São Paulo entre eles.',
      ],
      feita: ctx => ACHOU(ctx, 'atipicos'),
    },
    {
      id: 'explicou',
      titulo: 'Explicar por que a média e a mediana discordam',
      passos: [
        'Crie uma célula de texto (Markdown).',
        'Diga com as suas palavras o que os municípios atípicos fazem com a média, e por que a mediana não muda tanto.',
      ],
      feita: ctx => justificativa(ctx, PARTIDA_AGRUPAR, 20, /m[ée]dia/i) && textoEscrito(ctx.celulas, PARTIDA_AGRUPAR)
        .some(t => /mediana/i.test(t)),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   7. Três gráficos de tipos diferentes
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_GRAFICOS = [
  enunciado('Três gráficos',
    'Faça três gráficos, cada um de um tipo, e cada um com **título** e os **dois eixos** com nome:\n\n'
    + '- colunas: a população de cada região;\n'
    + '- linhas: o PIB de uma UF ano a ano, do banco;\n'
    + '- dispersão: a área contra a população dos municípios.'),
  codigo(`${IMPORT}\nimport sqlite3\nimport matplotlib.pyplot as plt\n\n${LER_MUNICIPIOS}\n${LER_CENSO}\n${JUNTAR}\n${SEM_AUSENTES}\n\n`
    + 'banco = sqlite3.connect("dados/ibge.db")\n'
    + 'pib_uf = pd.read_sql_query("SELECT u.sigla, p.ano, p.pib_mil_reais FROM pib_uf p JOIN uf u ON u.codigo = p.uf", banco)'),
];

const graficoDoTipo = (tipo: 'barras' | 'linhas' | 'pontos') => (ctx: ContextoDoCaderno) =>
  eixos(ctx).some(e => tipoDoEixo(e) === tipo && eixoIdentificado(e));

const motivoDoGrafico = (tipo: 'barras' | 'linhas' | 'pontos') => (ctx: ContextoDoCaderno) => {
  const do_tipo = eixos(ctx).filter(e => tipoDoEixo(e) === tipo);
  if (!do_tipo.length) return undefined;
  const e = do_tipo[0];
  const falta = [!e.titulo.trim() && 'o título', !e.rotuloX.trim() && 'o nome do eixo x', !e.rotuloY.trim() && 'o nome do eixo y']
    .filter(Boolean);
  return `O gráfico existe e falta ${falta.join(' e ')}.`;
};

const GRAFICOS: DefinicaoDaLicaoDeCaderno = {
  arquivo: '07-graficos.ipynb',
  dados: ['municipios.csv', 'censo2022.csv', 'ibge.db'],
  partida: PARTIDA_GRAFICOS,
  perguntas: {},
  metas: [
    {
      id: 'colunas',
      titulo: 'Um gráfico de colunas, com título e os dois eixos',
      passos: [
        'por_regiao = brasil.groupby("regiao")["populacao"].sum()',
        'por_regiao.plot.bar(title="População por região", xlabel="região", ylabel="habitantes");',
        'O ponto e vírgula no fim esconde o texto que o matplotlib devolve.',
      ],
      feita: graficoDoTipo('barras'),
      motivo: motivoDoGrafico('barras'),
    },
    {
      id: 'linhas',
      titulo: 'Um gráfico de linhas, com título e os dois eixos',
      passos: [
        'Escolha uma UF: go = pib_uf[pib_uf["sigla"] == "GO"]',
        'go.plot.line(x="ano", y="pib_mil_reais", title="PIB de Goiás", xlabel="ano", ylabel="mil reais");',
      ],
      feita: graficoDoTipo('linhas'),
      motivo: motivoDoGrafico('linhas'),
    },
    {
      id: 'dispersao',
      titulo: 'Um gráfico de dispersão, com título e os dois eixos',
      passos: [
        'brasil.plot.scatter(x="area_km2", y="populacao", title="Área e população", xlabel="área (km²)", ylabel="habitantes");',
        'Cada ponto é um município.',
      ],
      feita: graficoDoTipo('pontos'),
      motivo: motivoDoGrafico('pontos'),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   8. O gráfico que engana
   ──────────────────────────────────────────────────────────────────────── */

const PARTIDA_ENGANA = [
  enunciado('O gráfico que engana',
    'O gráfico de baixo saiu num jornal do clube, dizendo que "os municípios do Sul são minúsculos perto '
    + 'dos do Norte". Rode a célula e olhe o gráfico.\n\n'
    + 'Depois, **sem apagar o original**, faça a versão corrigida, e explique numa célula de texto o que o '
    + 'gráfico do jornal fazia o leitor concluir e por que estava errado.'),
  codigo(`${IMPORT}\n\n${LER_MUNICIPIOS}\n${LER_CENSO}\n${JUNTAR}\n${SEM_AUSENTES}\n\n`
    + 'medianas = brasil.groupby("regiao")["populacao"].median()'),
  codigo('ax = medianas.plot.bar(title="Mediana da população dos municípios", xlabel="região", ylabel="habitantes")\n'
    + 'ax.set_ylim(7000, 16000);'),
];

const barrasDasMedianas = (e: EixoDaFigura) => tipoDoEixo(e) === 'barras' && e.barras === 5;

const GRAFICO_QUE_ENGANA: DefinicaoDaLicaoDeCaderno = {
  arquivo: '08-grafico-que-engana.ipynb',
  dados: ['municipios.csv', 'censo2022.csv'],
  partida: PARTIDA_ENGANA,
  perguntas: {},
  metas: [
    {
      id: 'original',
      titulo: 'Rodar o gráfico do jornal, e deixá-lo no caderno',
      passos: ['Rode as duas células de código, de cima para baixo.', 'Não apague a célula do gráfico: a comparação é a lição.'],
      feita: ctx => eixos(ctx).some(e => barrasDasMedianas(e) && e.limitesY[0] > 0),
    },
    {
      id: 'corrigido',
      titulo: 'Fazer a versão corrigida, com o eixo começando no zero',
      passos: [
        'Numa célula nova, desenhe o mesmo gráfico sem o set_ylim, ou com ax.set_ylim(0, 16000).',
        'Ponha título e os nomes dos eixos, como no original.',
      ],
      feita: ctx => eixos(ctx).some(e => barrasDasMedianas(e) && e.limitesY[0] <= 0 && eixoIdentificado(e)),
    },
    {
      id: 'explicou',
      titulo: 'Explicar o que o gráfico do jornal fazia concluir, e o erro',
      passos: [
        'Crie uma célula de texto (Markdown).',
        'Diga o que a altura das colunas fazia parecer, onde começava o eixo, e o que muda quando ele começa no zero.',
      ],
      feita: ctx => justificativa(ctx, PARTIDA_ENGANA, 25, /eixo|zero|7\.?000/i),
    },
  ],
};

/* ────────────────────────────────────────────────────────────────────────
   9. A análise completa
   ──────────────────────────────────────────────────────────────────────── */

const VAZIO = '(escreva aqui)';

const PARTIDA_ANALISE = [
  texto(`# Pergunta\n\n${VAZIO}`),
  texto(`## Dados\n\n${VAZIO}`),
  texto(`## Método\n\n${VAZIO}`),
  texto(`## Gráficos\n\nOs gráficos ficam nas células de código abaixo desta.`),
  texto(`## Conclusão\n\n${VAZIO}`),
];

const escrito = (s: string | null) => (s ?? '').replace(VAZIO, '').trim();

/** A pergunta da proposta: a primeira frase com ponto de interrogação. */
export const perguntaDaProposta = (celulas: CelulaDoCaderno[]) => {
  const s = escrito(secao(celulas, /pergunta/i));
  return /\?/.test(s) ? s : '';
};

/** Os dados da proposta: um dos arquivos do IBGE, citado pelo nome. */
export const dadosDaProposta = (celulas: CelulaDoCaderno[]) =>
  /municipios|censo|pib|ibge\.db/i.test(escrito(secao(celulas, /dados/i)));

const ANALISE: DefinicaoDaLicaoDeCaderno = {
  arquivo: '09-analise.ipynb',
  dados: ['municipios.csv', 'censo2022.csv', 'pib_municipios.csv', 'ibge.db'],
  partida: PARTIDA_ANALISE,
  pedeAprovacao: true,
  perguntas: {},
  metas: [
    {
      id: 'aprovada',
      titulo: 'Ter a proposta aprovada antes de escrever o primeiro código',
      passos: [
        'Escreva a pergunta na seção Pergunta, terminando em "?".',
        'Diga na seção Dados quais arquivos vai usar.',
        'Peça a aprovação no painel de tarefas, antes de rodar qualquer célula de código.',
      ],
      feita: ctx => {
        const a = ctx.registro.aprovacao;
        if (!a) return false;
        if (ctx.registro.primeiraExecucaoEm !== undefined && ctx.registro.primeiraExecucaoEm < a.em) return false;
        return a.pergunta === perguntaDaProposta(ctx.celulas);
      },
      motivo: ctx => {
        const a = ctx.registro.aprovacao;
        if (!a) return undefined;
        if (ctx.registro.primeiraExecucaoEm !== undefined && ctx.registro.primeiraExecucaoEm < a.em) {
          return 'O código começou antes da aprovação.';
        }
        return 'A pergunta mudou depois da aprovação: peça de novo.';
      },
    },
    {
      id: 'metodo',
      titulo: 'Descrever o método: de onde veio o dado e o que se fez com ele',
      passos: [
        'Na seção Método, conte as etapas: que arquivos, como juntou, o que fez com os ausentes, que contas fez.',
        'Pelo menos umas trinta palavras.',
      ],
      feita: ctx => palavras(escrito(secao(ctx.celulas, /m[ée]todo/i))).length >= 30,
    },
    {
      id: 'graficos',
      titulo: 'Dois gráficos que ajudam a responder, com título e eixos',
      passos: ['Faça os gráficos em células de código, depois da seção Gráficos.', 'Cada um com título e os dois eixos com nome.'],
      feita: ctx => eixos(ctx).filter(eixoIdentificado).length >= 2,
    },
    {
      id: 'conclusao',
      titulo: 'Escrever a conclusão, respondendo à pergunta',
      passos: [
        'Na seção Conclusão, responda à pergunta com o que os números e os gráficos mostraram.',
        'Diga também o que estes dados não permitem afirmar.',
        'Pelo menos umas quarenta palavras.',
      ],
      feita: ctx => palavras(escrito(secao(ctx.celulas, /conclus/i))).length >= 40,
    },
    {
      id: 'reprodutivel',
      titulo: 'Reiniciar e executar tudo, de cima a baixo, sem erro',
      passos: [
        'No menu do núcleo, use "Reiniciar e executar tudo".',
        'Se alguma célula der erro, conserte e repita: o caderno entregue roda inteiro.',
      ],
      feita: ctx => ctx.registro.tudoLimpoCom !== undefined
        && ctx.registro.tudoLimpoCom === impressaoDoCaderno(ctx.celulas)
        && ctx.celulas.some(c => c.tipo === 'codigo' && /read_(csv|sql)/.test(c.fonte)),
      motivo: ctx => (ctx.registro.tudoLimpoCom !== undefined
        ? 'O código mudou depois da última execução completa.' : undefined),
    },
  ],
};

export const LICOES_DA_CC_BE004: Record<LicaoDaCcBe004, DefinicaoDaLicaoDeCaderno> = {
  'primeiro-olhar': PRIMEIRO_OLHAR,
  'consulta-sql': CONSULTA_SQL,
  combinar: COMBINAR,
  filtrar: FILTRAR,
  ausentes: AUSENTES,
  agrupar: AGRUPAR,
  graficos: GRAFICOS,
  'grafico-que-engana': GRAFICO_QUE_ENGANA,
  analise: ANALISE,
};

export const VAZIO_DA_PROPOSTA = VAZIO;

/**
 * O que falta na proposta, nas palavras de quem a devolve. Vazio é completa.
 *
 * É o arranjo da CC006: o examinador não aprova pergunta sem ponto de
 * interrogação, nem análise que não diz de onde vêm os dados — sem isso não
 * há o que aprovar, e "previamente aprovado" vira carimbo.
 */
export function faltasDaProposta(celulas: CelulaDoCaderno[]): string[] {
  const faltas: string[] = [];
  const pergunta = perguntaDaProposta(celulas);
  if (!pergunta) faltas.push('A seção Pergunta precisa de uma pergunta, terminando em "?".');
  else if (palavras(pergunta).length < 5) faltas.push('A pergunta está curta demais para dizer o que se quer descobrir.');
  if (!dadosDaProposta(celulas)) faltas.push('A seção Dados precisa dizer quais arquivos do IBGE a análise vai usar.');
  return faltas;
}
