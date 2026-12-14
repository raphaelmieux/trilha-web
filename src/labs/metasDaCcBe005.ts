import type { LinhaDoConsole, MetricasDoGrafico } from './nucleoDoR';

/**
 * As nove lições de fazer da CC-BE005 — R —, e o que cada uma cobra.
 *
 * ── Os dados são os da CC-BE004 ──────────────────────────────────────────
 * Os municípios do IBGE, o Censo 2022 e o PIB dos municípios, os mesmos
 * arquivos de `public/assets/dados/ibge/` — o dono da plataforma escolheu
 * assim para a lição de R e Python poder fazer a mesma conta nas duas
 * linguagens, sobre a mesma tabela. E o exemplo de correlação que não é causa
 * (requisito 3) sai deles: nas 27 UFs, quantos municípios a UF tem anda junto
 * do PIB dela (r = 0,63), e a população explica as duas — dividido por
 * habitante, o sinal vira (r = −0,38). Real porque a pessoa mede.
 *
 * ── O que se confere ─────────────────────────────────────────────────────
 * Quatro coisas, e cada tarefa diz qual:
 *
 * - **o ambiente global**: as `perguntas` da lição são expressões em R que a
 *   sessão avalia depois de cada comando. Não se impõe nome de variável —
 *   pergunta-se se *algum* data.frame tem as 5570 linhas do Censo;
 * - **o que o console mostrou**: "calcular a mediana" é o `[1] 11065` ter
 *   saído, e os números certos se calculam uma vez, dos próprios arquivos, nos
 *   `esperados` — mudar os dados muda o gabarito sem ninguém reescrever nada;
 * - **os gráficos que saíram**, com o que a sessão leu de cada página;
 * - **o que se escreveu**: o comentário novo no script, que não conta as
 *   instruções que vieram nele, e os arquivos .md das duas últimas lições.
 */

export type LicaoDaCcBe005 =
  | 'carregar' | 'descrever' | 'distribuicao' | 'correlacao' | 'amostra'
  | 'causalidade' | 'regressao' | 'r-e-python' | 'analise-propria';

export type ArquivoDoIbge = 'municipios.csv' | 'censo2022.csv' | 'pib_municipios.csv';

/** O que se fez que só se sabe fazendo. */
export interface RegistroDoR {
  /** O script de quando o Source terminou sem erro. */
  sourceLimpo?: string;
  /** O arquivo de dados próprio, enviado ou digitado na lição 9. */
  proprios?: { arquivo: string };
}

export interface ContextoDoR {
  /** O texto de cada arquivo aberto no editor, pelo nome. */
  arquivos: Record<string, string>;
  console: LinhaDoConsole[];
  graficos: MetricasDoGrafico[];
  respostas: Record<string, unknown>;
  esperados: Record<string, unknown>;
  registro: RegistroDoR;
}

export interface MetaDoR {
  id: string;
  titulo: string;
  passos: string[];
  feita: (ctx: ContextoDoR) => boolean;
  /** O que falta, dito sem dar a resposta. */
  motivo?: (ctx: ContextoDoR) => string | undefined;
}

export interface DefinicaoDaLicaoDeR {
  /** O script da lição, aberto no editor. */
  script: string;
  partida: string;
  /** Outros arquivos de texto do projeto, abertos ao lado do script. */
  textos?: Record<string, string>;
  dados: ArquivoDoIbge[];
  /** Perguntas ao ambiente global, refeitas depois de cada comando. */
  perguntas: (registro: RegistroDoR) => Record<string, string>;
  /** Os números certos, calculados uma vez dos arquivos. */
  esperados?: Record<string, string>;
  metas: MetaDoR[];
  /** A lição 9: os dados são da pessoa, enviados ou digitados. */
  dadosProprios?: boolean;
}

export const caminhoNoProjeto = (a: string) => `dados/${a}`;

/* ── Leituras do que aconteceu ──────────────────────────────────────────── */

const saidas = (ctx: ContextoDoR) => ctx.console.filter(l => l.tipo === 'saida').map(l => l.texto);

/** O console mostrou esta linha, igual. */
export const saiu = (ctx: ContextoDoR, linha: string) => saidas(ctx).some(t => t.trim() === linha.trim());

/** O console mostrou uma linha que casa. */
export const saiuComo = (ctx: ContextoDoR, re: RegExp) => saidas(ctx).some(t => re.test(t));

/** O valor esperado saiu impresso como o R imprime um número só: "[1] 11065". */
export function saiuValor(ctx: ContextoDoR, chave: string): boolean {
  const v = ctx.esperados[chave];
  if (v === undefined || v === null || v === '') return false;
  return saiu(ctx, `[1] ${String(v)}`);
}

const sim = (ctx: ContextoDoR, chave: string) => ctx.respostas[chave] === true;

/** As linhas de código, sem os comentários e sem o que fica depois de um #. */
export function codigoDoScript(script: string): string {
  return script.split('\n').map(l => tirarComentario(l)).join('\n');
}

function tirarComentario(linha: string): string {
  let aspas: string | null = null;
  for (let i = 0; i < linha.length; i++) {
    const c = linha[i];
    if (aspas) {
      if (c === '\\') i++;
      else if (c === aspas) aspas = null;
    } else if (c === '"' || c === "'") aspas = c;
    else if (c === '#') return linha.slice(0, i);
  }
  return linha;
}

/**
 * Os comentários que a pessoa escreveu: os do script de agora que não vieram
 * na partida. As instruções da lição são comentários também, e contá-las
 * daria a explicação por escrita no segundo zero.
 */
export function comentariosNovos(script: string, partida: string): string {
  const deFabrica = new Set(partida.split('\n').map(l => l.trim()).filter(l => l.startsWith('#')));
  return script.split('\n')
    .map(l => l.trim())
    .filter(l => l.startsWith('#') && !deFabrica.has(l))
    .map(l => l.replace(/^#+\s?/, ''))
    .join('\n');
}

export const palavras = (texto: string) => texto.split(/\s+/).filter(p => /[\p{L}\p{N}]/u.test(p)).length;

const tem = (texto: string, ...padroes: RegExp[]) => padroes.every(p => p.test(texto));

/** O corpo de uma seção "## título" de um .md, até a próxima seção. */
export function secao(md: string, titulo: RegExp): string {
  const linhas = md.split('\n');
  const i = linhas.findIndex(l => /^#{1,6}\s/.test(l) && titulo.test(l));
  if (i < 0) return '';
  const fim = linhas.findIndex((l, j) => j > i && /^#{1,6}\s/.test(l));
  return linhas.slice(i + 1, fim < 0 ? undefined : fim).join('\n');
}

const ehHistograma = (g: MetricasDoGrafico) =>
  g.funcao === 'hist' || (g.estatisticas ?? []).includes('StatBin');
const rotulado = (g: MetricasDoGrafico) => {
  const e = g.explicitos ?? [];
  return g.motor === 'ggplot2'
    ? ['title', 'x', 'y'].every(r => e.includes(r))
    : ['main', 'xlab', 'ylab'].every(r => e.includes(r));
};
const mostraAForma = (g: MetricasDoGrafico) =>
  ehHistograma(g) && (g.barras ?? 0) >= 8 && (g.barrasCheias ?? 0) / (g.barras ?? 1) >= 0.75;

/**
 * O comando terminou sem erro. Aviso não conta: o `geom_smooth()` escreve no
 * canal de erro que fórmula usou, e o histograma de um log de zero avisa e
 * desenha — o RStudio pinta os dois de vermelho, e nenhum dos dois parou nada.
 */
export const terminouSemErro = (linhas: LinhaDoConsole[]) =>
  !linhas.some(l => l.tipo === 'erro' && /^Error\b/.test(l.texto.trimStart()));

/** O Source rodou o script de agora sem erro. */
const sourceLimpo = (ctx: ContextoDoR, script: string) => ctx.registro.sourceLimpo === ctx.arquivos[script];

/* Os quadros que as perguntas procuram, por forma: qualquer nome serve. */
const QUADRO = (condicao: string) =>
  `any(vapply(quadros(), function(q) isTRUE(${condicao}), TRUE))`;

const JUNTOS_2023 = QUADRO(
  'nrow(q) == 5570 && all(c("populacao", "pib_mil_reais") %in% names(q)) && (!("ano" %in% names(q)) || all(q$ano == 2023))',
);

/* O que os esperados leem: os arquivos da pasta, e nada do ambiente. */
const LER = {
  municipios: 'read.csv("dados/municipios.csv")',
  censo: 'read.csv("dados/censo2022.csv")',
  pib: 'read.csv("dados/pib_municipios.csv")',
};
const JUNTOS = `merge(${LER.censo}, subset(${LER.pib}, ano == 2023), by = "codigo")`;
const numero = (expr: string) => `format(${expr}, digits = 7)`;

/* ── As lições ──────────────────────────────────────────────────────────── */

const PARTIDA_CARREGAR = `# Os municípios do Brasil
#
# Os dois arquivos do IBGE estão na pasta dados/, no painel Files:
#   dados/municipios.csv - a lista dos municípios, com a UF e a região
#   dados/censo2022.csv  - a população e a área de cada um, do Censo 2022
#
# Escreva aqui embaixo o que carrega os dois arquivos e olha para eles.
# Ctrl+Enter roda a linha em que o cursor está; o botão Source roda o
# arquivo inteiro, do começo ao fim.

`;

const carregar: DefinicaoDaLicaoDeR = {
  script: 'municipios.R',
  partida: PARTIDA_CARREGAR,
  dados: ['municipios.csv', 'censo2022.csv'],
  perguntas: () => ({
    lista: QUADRO('nrow(q) == 5571 && "uf" %in% names(q)'),
    censo: QUADRO('nrow(q) == 5570 && "populacao" %in% names(q)'),
  }),
  metas: [
    {
      id: 'carregou',
      titulo: 'Carregar os dois arquivos em data.frames',
      passos: [
        'Escreva municipios <- read.csv("dados/municipios.csv") e rode com Ctrl+Enter.',
        'Faça o mesmo com dados/censo2022.csv, guardando em outro nome, como censo.',
        'Os dois aparecem no painel Environment, com o número de linhas ao lado.',
      ],
      feita: ctx => sim(ctx, 'lista') && sim(ctx, 'censo'),
      motivo: ctx => (!sim(ctx, 'lista') ? 'A lista dos municípios ainda não está no Environment.'
        : !sim(ctx, 'censo') ? 'O Censo ainda não está no Environment.' : undefined),
    },
    {
      id: 'estrutura',
      titulo: 'Ver a estrutura da lista: as colunas e o tipo de cada uma',
      passos: [
        'Rode str() com o nome do data.frame da lista dentro dos parênteses.',
        'A primeira linha diz quantas observações e variáveis; as outras, o tipo de cada coluna.',
      ],
      feita: ctx => saiuComo(ctx, /^'data\.frame':\s+5571 obs\. of\s+5 variables:/),
    },
    {
      id: 'dimensoes',
      titulo: 'Ver as dimensões do Censo',
      passos: ['Rode dim() com o data.frame do Censo: o primeiro número são as linhas, o segundo, as colunas.'],
      feita: ctx => saiuComo(ctx, /^\[1\] 5570\s+4$/),
    },
    {
      id: 'primeiras-linhas',
      titulo: 'Ver as primeiras linhas do Censo',
      passos: ['Rode head() com o data.frame do Censo.', 'Repare como o nome do município vem escrito nesse arquivo.'],
      feita: ctx => saiuComo(ctx, /^\s*codigo\s+municipio\s+populacao\s+area_km2\s*$/),
    },
    {
      id: 'reproduzivel',
      titulo: 'Deixar o script carregando os dois arquivos, e rodá-lo inteiro com Source',
      passos: [
        'As linhas que você rodou com Ctrl+Enter precisam estar escritas no script.',
        'Aperte Source: o script roda do começo ao fim, sem nenhum erro no console.',
      ],
      feita: ctx => sourceLimpo(ctx, 'municipios.R')
        && tem(codigoDoScript(ctx.arquivos['municipios.R'] ?? ''), /municipios\.csv/, /censo2022\.csv/),
      motivo: ctx => (!tem(codigoDoScript(ctx.arquivos['municipios.R'] ?? ''), /municipios\.csv/, /censo2022\.csv/)
        ? 'O script ainda não lê os dois arquivos.'
        : 'O script de agora ainda não rodou inteiro com Source sem erro.'),
    },
  ],
};

const PARTIDA_DESCREVER = `# A população dos municípios
municipios <- read.csv("dados/municipios.csv")
censo <- read.csv("dados/censo2022.csv")

# Calcule a média, a mediana e o desvio padrão da população dos municípios,
# e a moda da UF: qual UF tem mais municípios?
#
# Depois escreva, num comentário seu, por que a média e a mediana da
# população ficam tão longe uma da outra.

`;

const descrever: DefinicaoDaLicaoDeR = {
  script: 'estatisticas.R',
  partida: PARTIDA_DESCREVER,
  dados: ['municipios.csv', 'censo2022.csv'],
  perguntas: () => ({}),
  esperados: {
    media: numero(`mean(${LER.censo}$populacao)`),
    mediana: numero(`median(${LER.censo}$populacao)`),
    desvio: numero(`sd(${LER.censo}$populacao)`),
    moda: `names(which.max(table(${LER.municipios}$uf)))`,
  },
  metas: [
    {
      id: 'media',
      titulo: 'Calcular a média da população',
      passos: ['Rode mean() com a coluna populacao do Censo: censo$populacao.'],
      feita: ctx => saiuValor(ctx, 'media'),
    },
    {
      id: 'mediana',
      titulo: 'Calcular a mediana da população',
      passos: ['Rode median() com a mesma coluna.'],
      feita: ctx => saiuValor(ctx, 'mediana'),
    },
    {
      id: 'desvio',
      titulo: 'Calcular o desvio padrão da população',
      passos: ['Rode sd() com a mesma coluna.', 'Compare com a média: o desvio é maior do que ela?'],
      feita: ctx => saiuValor(ctx, 'desvio'),
    },
    {
      id: 'moda',
      titulo: 'Achar a moda da UF: a que mais aparece na lista',
      passos: [
        'O R não tem uma função de moda: table() conta quantas vezes cada UF aparece.',
        'which.max() diz a posição da maior contagem, e names() diz de quem ela é.',
        'Junte as três numa linha só e rode.',
      ],
      feita: ctx => saiu(ctx, `[1] "${String(ctx.esperados.moda ?? '')}"`),
      motivo: ctx => (saiu(ctx, '[1] "numeric"') || saiu(ctx, '[1] "character"')
        ? 'A função mode() do R diz o tipo do objeto, e não a moda dos valores.' : undefined),
    },
    {
      id: 'explicou',
      titulo: 'Explicar num comentário por que a média e a mediana ficam longe',
      passos: [
        'Escreva uma linha começando com # depois das contas.',
        'Diga o que puxa a média para cima e por que a mediana não se mexe: pense nas maiores cidades.',
        'Use as palavras média e mediana, e pelo menos quinze palavras.',
      ],
      feita: ctx => {
        const c = comentariosNovos(ctx.arquivos['estatisticas.R'] ?? '', PARTIDA_DESCREVER);
        return palavras(c) >= 15 && tem(c, /m[ée]dia/i, /mediana/i);
      },
    },
  ],
};

const PARTIDA_DISTRIBUICAO = `# Como a população se distribui pelos municípios
library(ggplot2)
censo <- read.csv("dados/censo2022.csv")

# Primeiro, um histograma simples da população. O que acontece com as barras?
# Depois, um histograma que mostre a forma da distribuição, feito no ggplot2,
# com título e os dois eixos escritos por você.

`;

const distribuicao: DefinicaoDaLicaoDeR = {
  script: 'distribuicao.R',
  partida: PARTIDA_DISTRIBUICAO,
  dados: ['censo2022.csv'],
  perguntas: () => ({}),
  metas: [
    {
      id: 'amontoado',
      titulo: 'Fazer o histograma da população como ela é, e ver as barras se amontoarem',
      passos: [
        'Rode hist() com censo$populacao.',
        'Quase todos os municípios caem na primeira barra: a escala vai até São Paulo, com mais de onze milhões.',
      ],
      feita: ctx => ctx.graficos.some(g => ehHistograma(g) && (g.barrasCheias ?? 0) / Math.max(1, g.barras ?? 0) < 0.6),
    },
    {
      id: 'forma',
      titulo: 'Fazer um histograma em que quase todas as barras têm municípios',
      passos: [
        'Em vez da população, desenhe o logaritmo dela: log10(censo$populacao).',
        'Ou, no ggplot2, acrescente + scale_x_log10() ao histograma.',
        'Cada passo do eixo passa a multiplicar por dez: 1 000, 10 000, 100 000.',
      ],
      feita: ctx => ctx.graficos.some(mostraAForma),
    },
    {
      id: 'apresentavel',
      titulo: 'Fazer esse histograma no ggplot2, com título e os dois eixos escritos',
      passos: [
        'ggplot(censo, aes(x = populacao)) + geom_histogram(bins = 30) + scale_x_log10()',
        'Acrescente + labs(title = "...", x = "...", y = "...") com o que cada eixo mede.',
      ],
      feita: ctx => ctx.graficos.some(g => g.motor === 'ggplot2' && mostraAForma(g) && rotulado(g)),
      motivo: ctx => (ctx.graficos.some(g => g.motor === 'ggplot2' && mostraAForma(g))
        ? 'O histograma do ggplot2 ainda não tem título e os dois eixos escritos por você.' : undefined),
    },
  ],
};

const PARTIDA_CORRELACAO = `# A população e o PIB andam juntos?
library(ggplot2)
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")

# O arquivo do PIB tem três anos para cada município. Junte o Censo ao PIB
# de 2023, desenhe a dispersão, e calcule a correlação de Pearson e a de
# Spearman entre a população e o PIB.
#
# Depois escreva, num comentário seu, por que as duas dão números diferentes.

`;

const correlacao: DefinicaoDaLicaoDeR = {
  script: 'correlacao.R',
  partida: PARTIDA_CORRELACAO,
  dados: ['censo2022.csv', 'pib_municipios.csv'],
  perguntas: () => ({ juntos: JUNTOS_2023 }),
  esperados: {
    pearson: numero(`with(${JUNTOS}, cor(populacao, pib_mil_reais))`),
    spearman: numero(`with(${JUNTOS}, cor(populacao, pib_mil_reais, method = "spearman"))`),
  },
  metas: [
    {
      id: 'juntou',
      titulo: 'Juntar o Censo ao PIB de 2023, um município por linha',
      passos: [
        'subset(pib, ano == 2023) deixa só o ano do Censo.',
        'merge(censo, ..., by = "codigo") junta os dois pelo código do município.',
        'O resultado tem 5570 linhas: uma por município.',
      ],
      feita: ctx => sim(ctx, 'juntos'),
      motivo: () => 'Nenhum data.frame tem os 5570 municípios, cada um com a população e o PIB de 2023.',
    },
    {
      id: 'dispersao',
      titulo: 'Desenhar a dispersão da população contra o PIB, com título e eixos',
      passos: [
        'ggplot(juntos, aes(x = populacao, y = pib_mil_reais)) + geom_point()',
        'Com + scale_x_log10() + scale_y_log10() os pontos deixam de se amontoar num canto.',
        'Acrescente + labs(title = "...", x = "...", y = "...").',
      ],
      feita: ctx => ctx.graficos.some(g => (g.pontos ?? 0) >= 5000 && rotulado(g)),
    },
    {
      id: 'pearson',
      titulo: 'Calcular a correlação de Pearson entre a população e o PIB',
      passos: ['cor(juntos$populacao, juntos$pib_mil_reais)'],
      feita: ctx => saiuValor(ctx, 'pearson'),
    },
    {
      id: 'spearman',
      titulo: 'Calcular a correlação de Spearman entre as mesmas duas',
      passos: ['A mesma chamada, com method = "spearman".'],
      feita: ctx => saiuValor(ctx, 'spearman'),
    },
    {
      id: 'explicou',
      titulo: 'Explicar num comentário por que Pearson e Spearman dão números diferentes',
      passos: [
        'O de Pearson mede o quanto os pontos seguem uma reta; o de Spearman compara só a ordem.',
        'Pense no que meia dúzia de cidades enormes faz com cada um.',
        'Use as palavras Pearson e Spearman, e pelo menos vinte palavras.',
      ],
      feita: ctx => {
        const c = comentariosNovos(ctx.arquivos['correlacao.R'] ?? '', PARTIDA_CORRELACAO);
        return palavras(c) >= 20 && tem(c, /pearson/i, /spearman/i);
      },
    },
  ],
};

const PARTIDA_AMOSTRA = `# Amostra e população
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(censo, subset(pib, ano == 2023), by = "codigo")
juntos$pib_per_capita <- juntos$pib_mil_reais * 1000 / juntos$populacao

# Os 5570 municípios são a população inteira. Sorteie uma amostra de 30,
# de um jeito que dê para sortear a mesma de novo, e compare a média da
# população da amostra com a de todos.
#
# Depois teste a correlação entre log10(populacao) e log10(pib_per_capita)
# nos 5570 e nos 30, com cor.test(), e escreva num comentário seu o que o
# valor-p diz e o que ele não diz.

`;

const amostra: DefinicaoDaLicaoDeR = {
  script: 'amostra.R',
  partida: PARTIDA_AMOSTRA,
  dados: ['censo2022.csv', 'pib_municipios.csv'],
  perguntas: () => ({
    amostra: QUADRO('nrow(q) == 30 && "populacao" %in% names(q) && all(q$codigo %in% read.csv("dados/censo2022.csv")$codigo)'),
    mediaDaAmostra: `{ a <- Filter(function(q) nrow(q) == 30 && "populacao" %in% names(q), quadros()); if (length(a)) format(mean(a[[1]]$populacao), digits = 7) else "" }`,
  }),
  esperados: { media: numero(`mean(${LER.censo}$populacao)`) },
  metas: [
    {
      id: 'amostra',
      titulo: 'Sortear uma amostra de 30 municípios',
      passos: [
        'sample(nrow(juntos), 30) sorteia 30 números de linha.',
        'juntos[ ... , ] guarda as linhas sorteadas num data.frame novo.',
      ],
      feita: ctx => sim(ctx, 'amostra'),
    },
    {
      id: 'semente',
      titulo: 'Fixar a semente, para o sorteio sair igual de novo',
      passos: ['Escreva set.seed() com um número qualquer antes do sample(), no script.'],
      feita: ctx => /set\.seed\s*\([^)]*\)[\s\S]*sample\s*\(/.test(codigoDoScript(ctx.arquivos['amostra.R'] ?? '')),
    },
    {
      id: 'compara-medias',
      titulo: 'Mostrar a média da população na amostra e em todos os municípios',
      passos: ['Rode mean() da populacao na amostra, e depois em juntos.', 'As duas são próximas? Rode o sorteio com outra semente e compare de novo.'],
      feita: ctx => saiuValor(ctx, 'media')
        && typeof ctx.respostas.mediaDaAmostra === 'string' && ctx.respostas.mediaDaAmostra !== ''
        && saiu(ctx, `[1] ${ctx.respostas.mediaDaAmostra}`),
    },
    {
      id: 'teste-todos',
      titulo: 'Testar a correlação nos 5570 municípios',
      passos: ['cor.test(log10(juntos$populacao), log10(juntos$pib_per_capita))', 'Leia o cor (a correlação) e o p-value.'],
      feita: ctx => saiuComo(ctx, /^t = .*, df = 5568, p-value/),
    },
    {
      id: 'teste-amostra',
      titulo: 'Testar a mesma correlação só na amostra de 30',
      passos: ['A mesma chamada, com as colunas da amostra.', 'Compare o p-value com o dos 5570.'],
      feita: ctx => saiuComo(ctx, /^t = .*, df = 28, p-value/),
    },
    {
      id: 'explicou',
      titulo: 'Explicar num comentário o que o valor-p diz e o que ele não diz',
      passos: [
        'A correlação nos 5570 é fraca e mesmo assim o valor-p é minúsculo. Por quê?',
        'Significância diz se dá para confiar que existe alguma relação; não diz se a relação é forte.',
        'Escreva pelo menos vinte e cinco palavras, usando valor-p e significância.',
      ],
      feita: ctx => {
        const c = comentariosNovos(ctx.arquivos['amostra.R'] ?? '', PARTIDA_AMOSTRA);
        return palavras(c) >= 25 && tem(c, /valor[- ]?p|p[- ]?valor|p-value/i, /signific/i);
      },
    },
  ],
};

const PARTIDA_CAUSALIDADE = `# Mais municípios, mais riqueza?
municipios <- read.csv("dados/municipios.csv")
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(merge(municipios, censo, by = "codigo"),
                subset(pib, ano == 2023), by = "codigo")

# Monte uma tabela com uma linha por UF: quantos municípios ela tem, a
# população e o PIB de 2023 somados.
#
# Calcule a correlação entre o número de municípios e o PIB da UF. Depois
# divida os dois pela população da UF e calcule de novo.
#
# Escreva num comentário seu por que a primeira correlação não quer dizer
# que criar municípios deixa uma UF mais rica.

`;

const causalidade: DefinicaoDaLicaoDeR = {
  script: 'causalidade.R',
  partida: PARTIDA_CAUSALIDADE,
  dados: ['municipios.csv', 'censo2022.csv', 'pib_municipios.csv'],
  perguntas: () => ({
    porUf: QUADRO('nrow(q) == 27 && any(vapply(q, function(v) is.numeric(v) && sum(v) == 5570, TRUE))'),
  }),
  esperados: (() => {
    const uf = `local({ j <- merge(merge(${LER.municipios}, ${LER.censo}, by = "codigo"), subset(${LER.pib}, ano == 2023), by = "codigo"); `
      + 'u <- aggregate(cbind(populacao, pib_mil_reais) ~ uf, data = j, FUN = sum); u$n <- as.vector(table(j$uf)[u$uf]); u })';
    return {
      bruta: numero(`with(${uf}, cor(n, pib_mil_reais))`),
      porHabitante: numero(`with(${uf}, cor(n / populacao, pib_mil_reais / populacao))`),
    };
  })(),
  metas: [
    {
      id: 'por-uf',
      titulo: 'Montar a tabela das 27 UFs, com quantos municípios cada uma tem',
      passos: [
        'aggregate(cbind(populacao, pib_mil_reais) ~ uf, data = juntos, FUN = sum) soma por UF.',
        'table(juntos$uf) conta os municípios de cada UF: guarde numa coluna nova da tabela.',
        'A coluna dos municípios soma 5570.',
      ],
      feita: ctx => sim(ctx, 'porUf'),
    },
    {
      id: 'correlacao-bruta',
      titulo: 'Calcular a correlação entre o número de municípios e o PIB da UF',
      passos: ['cor() com a coluna dos municípios e a do PIB.', 'Ela é positiva e forte. Mais municípios fazem a UF mais rica?'],
      feita: ctx => saiuValor(ctx, 'bruta'),
    },
    {
      id: 'por-habitante',
      titulo: 'Calcular de novo, com as duas divididas pela população da UF',
      passos: [
        'Divida a coluna dos municípios pela população, e a do PIB também.',
        'Calcule cor() entre as duas divisões. O que aconteceu com o sinal?',
      ],
      feita: ctx => saiuValor(ctx, 'porHabitante'),
    },
    {
      id: 'explicou',
      titulo: 'Explicar num comentário por que a primeira correlação não é causa',
      passos: [
        'Qual terceira coisa faz uma UF ter, ao mesmo tempo, muitos municípios e muito PIB?',
        'Diga o que a segunda conta mostrou quando essa terceira coisa saiu da frente.',
        'Use a palavra população, e pelo menos quarenta palavras.',
      ],
      feita: ctx => {
        const c = comentariosNovos(ctx.arquivos['causalidade.R'] ?? '', PARTIDA_CAUSALIDADE);
        return palavras(c) >= 40 && tem(c, /popula/i);
      },
    },
  ],
};

const PARTIDA_REGRESSAO = `# Quanto o PIB cresce com a população?
library(ggplot2)
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(censo, subset(pib, ano == 2023), by = "codigo")

# Ajuste uma regressão linear simples do PIB pela população, as duas em
# escala de logaritmo, e veja o resumo dela.
#
# Desenhe os pontos com a reta da regressão por cima.
#
# Escreva num comentário seu o que a inclinação e o R² dizem.

`;

const regressao: DefinicaoDaLicaoDeR = {
  script: 'regressao.R',
  partida: PARTIDA_REGRESSAO,
  dados: ['censo2022.csv', 'pib_municipios.csv'],
  perguntas: () => ({
    r2: `{ ms <- Filter(function(m) inherits(m, "lm") && length(all.vars(formula(m))) == 2 && grepl("pib", all.vars(formula(m))[1]) && grepl("popula", all.vars(formula(m))[2]), mget(ls(globalenv()), envir = globalenv())); if (length(ms)) summary(ms[[1]])$r.squared else -1 }`,
  }),
  metas: [
    {
      id: 'ajustou',
      titulo: 'Ajustar a regressão do PIB pela população, as duas em logaritmo',
      passos: [
        'modelo <- lm(log10(pib_mil_reais) ~ log10(populacao), data = juntos)',
        'O que vem antes do ~ é o que se quer explicar; o que vem depois, o que explica.',
      ],
      feita: ctx => typeof ctx.respostas.r2 === 'number' && ctx.respostas.r2 >= 0.74 && ctx.respostas.r2 <= 0.78,
      motivo: ctx => (typeof ctx.respostas.r2 === 'number' && ctx.respostas.r2 >= 0
        ? 'Há um modelo do PIB pela população, mas não nas duas escalas de logaritmo.'
        : 'Ainda não há um modelo lm() do PIB pela população no Environment.'),
    },
    {
      id: 'resumo',
      titulo: 'Ver o resumo do modelo',
      passos: ['summary(modelo)', 'Procure a linha Multiple R-squared e a coluna Estimate.'],
      feita: ctx => saiuComo(ctx, /^Multiple R-squared:\s+0\.75\d+/),
    },
    {
      id: 'reta',
      titulo: 'Desenhar os pontos com a reta da regressão por cima',
      passos: [
        'ggplot(juntos, aes(x = populacao, y = pib_mil_reais)) + geom_point() + geom_smooth(method = "lm")',
        'Com + scale_x_log10() + scale_y_log10(), a reta é a mesma do modelo.',
        'Escreva título e os dois eixos com labs().',
      ],
      feita: ctx => ctx.graficos.some(g => (g.estatisticas ?? []).includes('StatSmooth') && (g.camadas ?? []).includes('GeomPoint') && rotulado(g)),
    },
    {
      id: 'interpretou',
      titulo: 'Escrever num comentário o que a inclinação e o R² dizem',
      passos: [
        'A inclinação perto de 1 diz o que acontece com o PIB quando a população fica dez vezes maior.',
        'O R² diz quanto da variação do PIB a população explica, e o que sobra é de outras coisas.',
        'Use as palavras inclinação e R², e pelo menos quarenta palavras.',
      ],
      feita: ctx => {
        const c = comentariosNovos(ctx.arquivos['regressao.R'] ?? '', PARTIDA_REGRESSAO);
        return palavras(c) >= 40 && tem(c, /inclina|coeficiente/i, /R²|R2|R-squared|R ao quadrado/i);
      },
    },
  ],
};

const PARTIDA_R_E_PYTHON = `# A mesma conta, em R
#
# Na CC-BE004 você fez esta conta no pandas:
#
#   municipios = pd.read_csv("dados/municipios.csv")
#   censo = pd.read_csv("dados/censo2022.csv")
#   juntos = municipios.merge(censo, on="codigo")
#   juntos.groupby("regiao")["populacao"].median()
#
# Faça a mesma conta aqui, em R: a mediana da população por região.

`;

const PARTIDA_COMPARACAO = `# R ou Python?

## Uma situação em que o R é preferível


## Uma situação em que o Python é preferível

`;

const rEPython: DefinicaoDaLicaoDeR = {
  script: 'mesma-conta.R',
  partida: PARTIDA_R_E_PYTHON,
  textos: { 'comparacao.md': PARTIDA_COMPARACAO },
  dados: ['municipios.csv', 'censo2022.csv'],
  perguntas: () => ({}),
  esperados: {
    medianas: `paste(format(aggregate(populacao ~ regiao, data = merge(${LER.municipios}, ${LER.censo}, by = "codigo"), FUN = median)$populacao, trim = TRUE), collapse = " ")`,
  },
  metas: [
    {
      id: 'mesma-conta',
      titulo: 'Calcular em R a mediana da população por região',
      passos: [
        'merge(municipios, censo, by = "codigo") junta os dois, como o merge do pandas.',
        'aggregate(populacao ~ regiao, data = juntos, FUN = median) faz o groupby e a mediana.',
        'Ou tapply(juntos$populacao, juntos$regiao, median).',
      ],
      feita: ctx => {
        const esperadas = String(ctx.esperados.medianas ?? '').split(' ').filter(Boolean);
        const texto = saidas(ctx).join(' ');
        return esperadas.length === 5 && esperadas.every(v => new RegExp(`(^|\\s)${v.replace('.', '\\.')}(\\s|$)`).test(texto));
      },
    },
    {
      id: 'situacao-r',
      titulo: 'Descrever em comparacao.md uma situação em que o R é preferível',
      passos: [
        'Abra comparacao.md na aba do editor.',
        'Debaixo do primeiro título, conte uma situação concreta e diga por que o R serve melhor ali.',
        'Pelo menos vinte e cinco palavras.',
      ],
      feita: ctx => palavras(secao(ctx.arquivos['comparacao.md'] ?? '', /R é preferível/)) >= 25,
    },
    {
      id: 'situacao-python',
      titulo: 'Descrever em comparacao.md uma situação em que o Python é preferível',
      passos: [
        'Debaixo do segundo título, conte outra situação, e por que o Python serve melhor ali.',
        'Pelo menos vinte e cinco palavras.',
      ],
      feita: ctx => palavras(secao(ctx.arquivos['comparacao.md'] ?? '', /Python é preferível/)) >= 25,
    },
  ],
};

const PARTIDA_ANALISE = `# A minha análise
#
# Envie um arquivo CSV seu no painel Files (Upload), ou monte uma tabela
# nova lá (Nova tabela). Precisa de pelo menos dez linhas e duas colunas
# de números: pode ser a sua altura em cada mês, as notas da unidade, os
# minutos de leitura por dia, os gols de cada jogo.
#
# Aqui embaixo: carregue os dados, descreva-os, faça um gráfico com título
# e eixos, e calcule a correlação ou ajuste uma regressão entre duas
# colunas. A interpretação vai em interpretacao.md.

`;

const PARTIDA_INTERPRETACAO = `# O que os meus dados dizem

`;

const DO_IBGE = /^(municipios|censo2022|pib_municipios)\.csv$/;

const analisePropria: DefinicaoDaLicaoDeR = {
  script: 'analise.R',
  partida: PARTIDA_ANALISE,
  textos: { 'interpretacao.md': PARTIDA_INTERPRETACAO },
  dados: [],
  dadosProprios: true,
  perguntas: (registro): Record<string, string> => {
    const arquivo = registro.proprios?.arquivo;
    if (!arquivo) return {};
    const caminho = JSON.stringify(caminhoNoProjeto(arquivo));
    return {
      linhas: `nrow(read.csv(${caminho}))`,
      numericas: `sum(vapply(read.csv(${caminho}), is.numeric, TRUE))`,
      carregados: QUADRO(`nrow(q) == nrow(read.csv(${caminho})) && identical(names(q), names(read.csv(${caminho})))`),
    };
  },
  metas: [
    {
      id: 'dados',
      titulo: 'Trazer os seus dados: pelo menos dez linhas e duas colunas de números',
      passos: [
        'No painel Files, Upload envia um CSV do seu computador; Nova tabela abre uma tabela para digitar.',
        'O arquivo vai para a pasta dados/ do projeto.',
      ],
      feita: ctx => !!ctx.registro.proprios && !DO_IBGE.test(ctx.registro.proprios.arquivo)
        && Number(ctx.respostas.linhas) >= 10 && Number(ctx.respostas.numericas) >= 2,
      motivo: ctx => (!ctx.registro.proprios ? 'Ainda não há um arquivo seu na pasta dados/.'
        : Number(ctx.respostas.linhas) < 10 ? 'O arquivo tem menos de dez linhas.'
          : Number(ctx.respostas.numericas) < 2 ? 'O R lê menos de duas colunas como número: confira se os números usam ponto na casa decimal.'
            : undefined),
    },
    {
      id: 'carregou',
      titulo: 'Carregar o arquivo num data.frame',
      passos: ['read.csv("dados/<o nome do seu arquivo>") e guarde num nome seu.'],
      feita: ctx => sim(ctx, 'carregados'),
    },
    {
      id: 'descreveu',
      titulo: 'Calcular as estatísticas descritivas',
      passos: ['summary() com o data.frame mostra mínimo, quartis, mediana, média e máximo de cada coluna.', 'sd() dá o desvio padrão de uma coluna.'],
      feita: ctx => saiuComo(ctx, /Min\.\s*:|Min\.\s+1st Qu\./),
    },
    {
      id: 'grafico',
      titulo: 'Fazer um gráfico com título e os dois eixos escritos',
      passos: ['Um histograma de uma coluna, ou a dispersão de duas.', 'labs(title = "...", x = "...", y = "...") no ggplot2, ou main, xlab e ylab no R base.'],
      feita: ctx => ctx.graficos.some(rotulado),
    },
    {
      id: 'relacao',
      titulo: 'Calcular a correlação ou ajustar uma regressão entre duas colunas',
      passos: ['cor.test() entre duas colunas de números, ou summary(lm(y ~ x, data = ...)).'],
      feita: ctx => saiuComo(ctx, /^t = .*, df = \d+, p-value/) || saiuComo(ctx, /^Multiple R-squared:/),
    },
    {
      id: 'interpretou',
      titulo: 'Escrever a interpretação em interpretacao.md, citando os resultados',
      passos: [
        'O que os números dizem sobre os seus dados, e o que eles não dizem.',
        'Cite pelo menos um número que saiu no console.',
        'Pelo menos cento e vinte palavras.',
      ],
      feita: ctx => {
        const md = ctx.arquivos['interpretacao.md'] ?? '';
        if (palavras(md) < 120) return false;
        const numeros = md.match(/\d+(?:[.,]\d+)?/g) ?? [];
        const console = saidas(ctx).join(' ');
        return numeros.some(n => n.replace(/\D/g, '').length >= 2 && console.includes(n.replace(',', '.')));
      },
      motivo: ctx => (palavras(ctx.arquivos['interpretacao.md'] ?? '') < 120
        ? 'A interpretação ainda tem menos de cento e vinte palavras.'
        : 'A interpretação ainda não cita nenhum número que saiu no console.'),
    },
    {
      id: 'reproduzivel',
      titulo: 'Deixar a análise inteira no script, e rodá-la com Source',
      passos: ['O script lê o seu arquivo, descreve, desenha e calcula.', 'Aperte Source: ele roda do começo ao fim, sem nenhum erro.'],
      feita: ctx => sourceLimpo(ctx, 'analise.R') && !!ctx.registro.proprios
        && codigoDoScript(ctx.arquivos['analise.R'] ?? '').includes(ctx.registro.proprios.arquivo),
    },
  ],
};

export const LICOES_DA_CC_BE005: Record<LicaoDaCcBe005, DefinicaoDaLicaoDeR> = {
  carregar,
  descrever,
  distribuicao,
  correlacao,
  amostra,
  causalidade,
  regressao,
  'r-e-python': rEPython,
  'analise-propria': analisePropria,
};

/** Os arquivos de texto que a lição abre no editor, com a partida de cada um. */
export function arquivosDaLicao(d: DefinicaoDaLicaoDeR): Record<string, string> {
  return { [d.script]: d.partida, ...(d.textos ?? {}) };
}
