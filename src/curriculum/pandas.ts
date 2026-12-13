/*
 * A vereda CC-BE004 Pandas.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede duas: a CC004, porque o pandas é Python e a vereda não
 * ensina Python de novo, e a CC005, porque o dado que chega por consulta SQL
 * é o SQL de lá. A origem é a de Python, de onde ela continua.
 *
 * ── O exemplo é a cantina, e não o Brasil ────────────────────────────────
 * Os nove laboratórios abrem os municípios do IBGE, que é dado real e grande.
 * A teoria fala das vendas da cantina num fim de semana — oito linhas, que
 * cabem inteiras ao lado do código —, pela regra das outras veredas: o
 * exemplo nunca é o exercício. Cada exemplo roda no pandas de verdade, por
 * `exemplosDePandas.test.ts`, e o quadro mostra o que a célula mostrou.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A dos laboratórios: o conjunto de dados, o DataFrame e a Série (2.1 a 2.3,
 * 4.1 e 4.2); a consulta SQL e os ausentes à vista (4.1 e 4.2); combinar
 * (4.6), que vem antes de filtrar porque é a junção que traz a população;
 * filtrar, ordenar e selecionar (4.3); os ausentes (2.4 e 4.4); agrupar e os
 * atípicos (2.5, 2.6 e 4.5); os gráficos (5); o gráfico que engana (6); e as
 * etapas da análise com o relatório (3 e 7).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_PANDAS } from './questoesDePandas';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'primeiro-olhar',
    topicos: [
      {
        id: 'conjunto-de-dados',
        titulo: 'O conjunto de dados',
        resumo: 'Uma tabela em que cada linha é uma coisa observada e cada coluna é uma característica dela.',
        explicacao: [
          'Um **conjunto de dados** é uma coleção de observações organizada para ser estudada. Quase sempre ele é uma tabela: cada **linha** é uma coisa que foi observada — uma venda, um município, um desbravador — e cada **coluna** é uma característica dela — o dia, o nome, a idade.',
          'O formato mais comum para guardar uma tabela é o **CSV**, de *valores separados por vírgula*: um arquivo de texto em que cada linha da tabela é uma linha do arquivo, e as colunas são separadas por vírgulas. A primeira linha diz o nome das colunas.',
          'Na cantina, cada linha é o que se vendeu de um lanche num dia. Repare na pipoca de sábado: a quantidade está em branco. Ninguém anotou. Isso é comum em dado de verdade, e a vereda volta a isso.',
        ],
        exemplo: 'dia,lanche,quantidade,preco\nsábado,pastel,30,6.0\nsábado,suco,25,4.0\nsábado,pipoca,,3.0',
        exemploComo: 'texto',
        marcas: ['conjunto de dados', 'linha', 'coluna', 'csv', 'observação', 'variável'],
      },
      {
        id: 'dataframe',
        titulo: 'O DataFrame',
        resumo: 'A tabela do pandas: linhas com índice, colunas com nome, e um tipo em cada coluna.',
        explicacao: [
          'O **pandas** é a biblioteca do Python para trabalhar com tabelas. A tabela dele se chama **DataFrame**: linhas, colunas com nome, e à esquerda o **índice**, que numera as linhas a partir de zero.',
          '`pd.read_csv("cantina.csv")` lê o arquivo e devolve um DataFrame. Guardado numa variável, ele fica no caderno: a célula seguinte pode usá-lo sem ler o arquivo de novo.',
          'No caderno, a última linha da célula aparece embaixo dela. Escrever só o nome do DataFrame mostra a tabela; `vendas.head(3)` mostra só as três primeiras linhas, que é o que se faz com uma tabela grande.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas.head(3)',
        exemploComo: 'pandas',
        exemploSaida: `      dia  lanche  quantidade  preco
0  sábado  pastel        30.0    6.0
1  sábado    suco        25.0    4.0
2  sábado  pipoca         NaN    3.0`,
        marcas: ['pandas', 'dataframe', 'read_csv', 'índice', 'head'],
      },
      {
        id: 'serie',
        titulo: 'A Série',
        resumo: 'Uma coluna sozinha, com o índice junto.',
        explicacao: [
          'Uma coluna do DataFrame, tirada sozinha, é uma **Série**: os valores em ordem, com o índice ao lado. `vendas["lanche"]` é a Série dos lanches.',
          'Uma Série tem as contas dela. `value_counts()` conta quantas vezes cada valor aparece, do mais comum para o menos comum — é a primeira pergunta que se faz a uma coluna de categorias.',
          'Repare no fim da saída: `Name` é o nome da coluna de onde a Série veio, e `dtype` é o tipo dos valores.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas["dia"].value_counts()',
        exemploComo: 'pandas',
        exemploSaida: `dia
sábado     4
domingo    4
Name: count, dtype: int64`,
        marcas: ['série', 'series', 'value_counts', 'coluna', 'name'],
      },
      {
        id: 'inspecionar',
        titulo: 'Inspecionar: tamanho e tipos',
        resumo: 'Antes de qualquer conta: quantas linhas, quantas colunas, e o que há em cada uma.',
        explicacao: [
          '`vendas.shape` diz as **dimensões**: um par com o número de linhas e o de colunas. É a primeira coisa a olhar, porque uma tabela com metade das linhas que devia ter já é uma resposta.',
          '`vendas.dtypes` diz o **tipo** de cada coluna: `int64` é número inteiro, `float64` é número com vírgula, `str` é texto.',
          'A quantidade, que devia ser inteira, veio `float64`. Não é erro: o pandas marca o valor que falta com `NaN`, e o `NaN` só existe entre os números com vírgula. Uma coluna inteira com um buraco vira `float64` sozinha — e isso é pista de que falta alguma coisa.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nprint(vendas.shape)\nvendas.dtypes',
        exemploComo: 'pandas',
        exemploSaida: `(8, 4)
dia               str
lanche            str
quantidade    float64
preco         float64
dtype: object`,
        marcas: ['shape', 'dtypes', 'int64', 'float64', 'str', 'dimensões'],
      },
    ],
  },
  {
    id: 'consulta-sql',
    topicos: [
      {
        id: 'sql-no-pandas',
        titulo: 'O dado que vem de um banco',
        resumo: 'pd.read_sql_query leva o resultado de uma consulta para um DataFrame.',
        explicacao: [
          'Nem todo dado chega em CSV: muito dado mora num banco, e para tirá-lo de lá se escreve SQL, como na CC005. O pandas recebe o resultado pronto: `pd.read_sql_query(consulta, conexao)` roda a consulta e devolve um DataFrame com as colunas que ela trouxe.',
          'A conexão é a do `sqlite3`, a mesma da CC005: `sqlite3.connect("cantina.db")`. O filtro, a junção e a ordem podem ser feitos no SQL, antes de o dado chegar ao pandas — e para tabelas grandes isso é mais rápido.',
        ],
        exemplo: 'import pandas as pd\nimport sqlite3\n\nbanco = sqlite3.connect("cantina.db")\nestoque = pd.read_sql_query("SELECT lanche, unidades FROM estoque WHERE unidades < 30", banco)\nestoque',
        exemploComo: 'pandas',
        exemploSaida: `   lanche  unidades
0  pipoca        25
1    bolo         8`,
        marcas: ['read_sql_query', 'sqlite3', 'connect', 'consulta', 'banco'],
      },
      {
        id: 'ausentes-a-vista',
        titulo: 'Os ausentes à vista',
        resumo: 'isna() marca o que falta, e sum() conta por coluna.',
        explicacao: [
          '`vendas.isna()` devolve uma tabela do mesmo tamanho, com `True` onde falta valor e `False` onde não falta.',
          'Somar essa tabela conta os `True` de cada coluna, porque `True` vale 1 e `False` vale 0: `vendas.isna().sum()` diz, coluna por coluna, quantos valores faltam. É a inspeção que vem logo depois do `shape` e do `dtypes`.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas.isna().sum()',
        exemploComo: 'pandas',
        exemploSaida: `dia           0
lanche        0
quantidade    1
preco         0
dtype: int64`,
        marcas: ['isna', 'sum', 'nan', 'ausente'],
      },
    ],
  },
  {
    id: 'combinar',
    topicos: [
      {
        id: 'chave',
        titulo: 'A chave que liga duas tabelas',
        resumo: 'Juntar exige uma coluna que diga, sem dúvida, qual linha de uma é qual linha da outra.',
        explicacao: [
          'Quase sempre a resposta está em duas tabelas: as vendas numa, o tipo de cada lanche noutra. **Combinar** é juntar as linhas que falam da mesma coisa.',
          'Para isso é preciso uma **chave**: uma coluna que exista nas duas, escrita do mesmo jeito, e que não se repita. Um nome escrito de dois jeitos — "pastel" numa tabela e "Pastel" na outra — não acha o par, e a linha some da junção sem aviso nenhum. Nome que se repete, como duas cidades com o mesmo nome em estados diferentes, junta a linha errada.',
          'Por isso dado oficial vem com **código**: o número que identifica a coisa e não muda de grafia.',
        ],
        marcas: ['chave', 'combinar', 'código', 'juntar'],
      },
      {
        id: 'merge',
        titulo: 'O merge',
        resumo: 'vendas.merge(lanches, on="lanche") junta as linhas com a mesma chave.',
        explicacao: [
          '`vendas.merge(lanches, on="lanche")` procura, para cada venda, a linha de `lanches` com o mesmo lanche, e junta as colunas das duas.',
          'Repare no que sumiu: a pipoca não está em `lanches`, e as duas linhas dela não aparecem no resultado. O `merge` de fábrica é **interno** — só fica quem tem par dos dois lados. E o cachorro-quente, que está em `lanches` e não foi vendido, também não aparece.',
          'Quando as colunas têm nomes diferentes nas duas tabelas, diz-se qual é qual: `left_on="lanche", right_on="nome"`.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nlanches = pd.read_csv("lanches.csv")\nvendas.merge(lanches, on="lanche")',
        exemploComo: 'pandas',
        exemploSaida: `       dia  lanche  quantidade  preco     tipo
0   sábado  pastel        30.0    6.0  salgado
1   sábado    suco        25.0    4.0   bebida
2   sábado    bolo        12.0    5.0     doce
3  domingo  pastel        41.0    6.0  salgado
4  domingo    suco        33.0    4.0   bebida
5  domingo    bolo       150.0    5.0     doce`,
        marcas: ['merge', 'on', 'left_on', 'right_on', 'interno'],
      },
      {
        id: 'quem-ficou-de-fora',
        titulo: 'Quem ficou sem par',
        resumo: 'how="left" guarda toda linha da primeira tabela, e mostra quem não tinha par.',
        explicacao: [
          '`how="left"` guarda **todas** as linhas da tabela da esquerda, tenham par ou não. Quem não tinha par fica com as colunas da outra tabela em branco — `NaN`.',
          'É o jeito de não perder ninguém calado. Depois da junção, procurar os vazios mostra exatamente quem não achou par: `juntas[juntas["tipo"].isna()]`. A pipoca aparece, e agora dá para decidir o que fazer com ela.',
          'Conferir o número de linhas antes e depois é o hábito que pega o erro: se a junção devolve menos linhas do que a tabela tinha, alguém ficou de fora.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nlanches = pd.read_csv("lanches.csv")\njuntas = vendas.merge(lanches, on="lanche", how="left")\nprint(vendas.shape, juntas.shape)\njuntas[juntas["tipo"].isna()]',
        exemploComo: 'pandas',
        exemploSaida: `(8, 4) (8, 5)
       dia  lanche  quantidade  preco tipo
2   sábado  pipoca         NaN    3.0  NaN
6  domingo  pipoca        18.0    3.0  NaN`,
        marcas: ['how', 'left', 'inner', 'sem par'],
      },
    ],
  },
  {
    id: 'filtrar',
    topicos: [
      {
        id: 'filtrar',
        titulo: 'Filtrar linhas',
        resumo: 'Uma condição sobre a coluna escolhe as linhas que ficam.',
        explicacao: [
          '`vendas["dia"] == "domingo"` não é uma tabela: é uma Série de `True` e `False`, uma por linha. Posta entre colchetes, ela **filtra**: `vendas[vendas["dia"] == "domingo"]` fica só com as linhas em que a condição é verdadeira.',
          'Duas condições se juntam com `&` (e) ou `|` (ou), cada uma entre parênteses: `vendas[(vendas["dia"] == "domingo") & (vendas["preco"] > 4)]`.',
          'Repare no índice: as linhas de domingo continuam numeradas de 4 a 7. O filtro não renumera — e isso é útil, porque o número diz de onde a linha veio.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas[(vendas["dia"] == "domingo") & (vendas["preco"] > 4)]',
        exemploComo: 'pandas',
        exemploSaida: `       dia  lanche  quantidade  preco
4  domingo  pastel        41.0    6.0
7  domingo    bolo       150.0    5.0`,
        marcas: ['filtrar', 'condição', 'true', 'false', '&', '|'],
      },
      {
        id: 'ordenar',
        titulo: 'Ordenar',
        resumo: 'sort_values põe as linhas em ordem por uma coluna.',
        explicacao: [
          '`vendas.sort_values("quantidade")` põe as linhas da menor quantidade para a maior. `ascending=False` inverte: do maior para o menor, que é como se faz um ranking.',
          'O valor que falta vai para o fim, nos dois sentidos. E ordenar devolve uma tabela nova: para guardar a ordem, guarde o resultado — `vendas = vendas.sort_values(…)`.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas.sort_values("quantidade", ascending=False).head(3)',
        exemploComo: 'pandas',
        exemploSaida: `       dia  lanche  quantidade  preco
7  domingo    bolo       150.0    5.0
4  domingo  pastel        41.0    6.0
5  domingo    suco        33.0    4.0`,
        marcas: ['sort_values', 'ascending', 'ordenar', 'ranking'],
      },
      {
        id: 'selecionar',
        titulo: 'Selecionar colunas',
        resumo: 'Uma lista de nomes entre colchetes fica só com aquelas colunas.',
        explicacao: [
          'Com uma lista de nomes entre colchetes, o DataFrame fica só com aquelas colunas, na ordem da lista: `vendas[["lanche", "quantidade"]]`. Os colchetes são dois: o de fora seleciona, o de dentro é a lista.',
          'Com um nome só e um par de colchetes, o resultado é uma Série; com a lista de um nome só, `vendas[["lanche"]]`, continua um DataFrame de uma coluna.',
          'Filtrar, ordenar e selecionar se encadeiam, cada um devolvendo a tabela para o seguinte.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nsabado = vendas[vendas["dia"] == "sábado"]\nsabado.sort_values("preco")[["lanche", "preco"]]',
        exemploComo: 'pandas',
        exemploSaida: `   lanche  preco
2  pipoca    3.0
1    suco    4.0
3    bolo    5.0
0  pastel    6.0`,
        marcas: ['selecionar', 'colunas', 'lista', 'encadear'],
      },
    ],
  },
  {
    id: 'ausentes',
    topicos: [
      {
        id: 'dado-ausente',
        titulo: 'O dado ausente',
        resumo: 'O valor que devia existir e não existe, marcado como NaN.',
        explicacao: [
          'Um **dado ausente** é um valor que devia estar na tabela e não está: a quantidade de pipoca que ninguém anotou, a resposta que alguém pulou no formulário, o município que não existia no dia do Censo. O pandas o marca como `NaN`, de *not a number*.',
          'Ausente não é zero. Zero pipocas vendidas é uma informação; pipoca sem anotação é a falta dela. Trocar um pelo outro muda as contas: a média das quantidades com o zero cai, e sem ele não.',
          'As contas do pandas pulam o `NaN` sozinhas: `vendas["quantidade"].mean()` é a média de quem tem valor. Por isso o ausente passa despercebido — a conta sai, e ninguém vê que ela foi feita sobre menos linhas.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nprint(vendas["quantidade"].mean())\nprint(vendas["quantidade"].fillna(0).mean())',
        exemploComo: 'pandas',
        exemploSaida: `44.142857142857146
38.625`,
        marcas: ['ausente', 'nan', 'not a number', 'zero', 'mean'],
      },
      {
        id: 'estrategias',
        titulo: 'Três estratégias, e nenhuma é sempre a certa',
        resumo: 'Tirar a linha, preencher com um valor, ou deixar e avisar.',
        explicacao: [
          '**Tirar a linha**: `vendas.dropna(subset=["quantidade"])`. Serve quando são poucas linhas e o motivo da falta não tem a ver com a pergunta. Custa as linhas: se faltam muitas, a análise fica sobre um pedaço que pode não representar o todo.',
          '**Preencher**: `fillna(valor)`. Serve quando se sabe o valor — uma coluna de "observação" em branco é "nenhuma" —, ou para um gráfico que não aceita buraco. Preencher com a média é inventar um dado que parece medido: ele entra nas contas como se alguém tivesse contado.',
          '**Deixar e dizer**: manter o `NaN`, deixar as contas pularem, e escrever no relatório quantas linhas ficaram de fora e por quê.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nsem_buraco = vendas.dropna(subset=["quantidade"])\nprint(vendas.shape, sem_buraco.shape)',
        exemploComo: 'pandas',
        exemploSaida: `(8, 4) (7, 4)`,
        marcas: ['dropna', 'fillna', 'subset', 'estratégia', 'preencher'],
      },
      {
        id: 'justificar',
        titulo: 'Escrever por quê',
        resumo: 'A estratégia vem com a razão, escrita no caderno, ao lado do código.',
        explicacao: [
          'Quem lê a análise precisa saber o que foi feito com o que faltava, porque a decisão muda o resultado. O caderno tem lugar para isso: a **célula de texto**, em Markdown, logo depois da célula que tratou os ausentes.',
          'Uma boa justificativa diz três coisas: **o que** faltava e quanto, **por que** faltava, se dá para saber, e **por que** a estratégia escolhida não distorce a pergunta. "Tirei porque sim" não justifica nada; "tirei a pipoca de sábado porque a quantidade não foi anotada e preencher inventaria uma venda" justifica.',
        ],
        marcas: ['justificativa', 'markdown', 'célula de texto', 'por quê'],
      },
    ],
  },
  {
    id: 'agrupar',
    topicos: [
      {
        id: 'agregacao',
        titulo: 'A agregação',
        resumo: 'Resumir muitas linhas num número: uma soma, uma média, uma contagem.',
        explicacao: [
          '**Agregar** é resumir muitos valores num só: a soma das vendas, a média do preço, quantas linhas há. É o que transforma uma tabela comprida numa resposta.',
          'O `groupby` agrega **por grupo**: `vendas.groupby("dia")["quantidade"].sum()` separa as linhas pelo dia, e soma a quantidade de cada grupo. O resultado tem uma linha por grupo, com o grupo no índice.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas.groupby("dia")["quantidade"].sum()',
        exemploComo: 'pandas',
        exemploSaida: `dia
domingo    242.0
sábado      67.0
Name: quantidade, dtype: float64`,
        marcas: ['agregação', 'groupby', 'sum', 'grupo', 'resumir'],
      },
      {
        id: 'varias-contas',
        titulo: 'Várias contas de uma vez',
        resumo: 'agg faz a média, a mediana e a contagem de cada grupo numa tabela só.',
        explicacao: [
          '`agg(["mean", "median", "count"])` faz várias agregações de uma vez, uma por coluna do resultado: a **média**, a **mediana** — o valor do meio quando se põe tudo em ordem — e a **contagem** de valores que existem.',
          'Repare no sábado: a contagem é 3, e não 4. A pipoca sem anotação não conta, e a média é a de três vendas.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas.groupby("dia")["quantidade"].agg(["mean", "median", "count"])',
        exemploComo: 'pandas',
        exemploSaida: `              mean  median  count
dia                              
domingo  60.500000    37.0      4
sábado   22.333333    25.0      3`,
        marcas: ['agg', 'mean', 'median', 'count', 'mediana', 'média'],
      },
      {
        id: 'atipico',
        titulo: 'O dado atípico',
        resumo: 'O valor que destoa dos outros, e o que ele faz com a média.',
        explicacao: [
          'Um **dado atípico** é um valor muito diferente dos outros: os 150 bolos de domingo, numa cantina que vende uns trinta de cada coisa. Pode ser erro de digitação — alguém escreveu 150 no lugar de 15 — ou pode ser verdade — uma encomenda para uma festa.',
          'O atípico puxa a **média** e quase não mexe na **mediana**. Domingo, a média das quantidades passa de 60 e a mediana fica em 37: a média sozinha diria que o domingo vendeu o dobro do que de fato se vendeu de cada lanche.',
          'Uma regra comum para achá-los usa os **quartis**: `q1` é o valor abaixo do qual fica um quarto dos dados, e `q3` o de três quartos. Fica atípico o que passa de `q3 + 1.5 * (q3 - q1)`. A regra aponta; quem decide se é erro é quem conhece o dado.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nq1 = vendas["quantidade"].quantile(0.25)\nq3 = vendas["quantidade"].quantile(0.75)\nlimite = q3 + 1.5 * (q3 - q1)\nprint(limite)\nvendas[vendas["quantidade"] > limite]',
        exemploComo: 'pandas',
        exemploSaida: `60.25
       dia lanche  quantidade  preco
7  domingo   bolo       150.0    5.0`,
        marcas: ['atípico', 'outlier', 'quartil', 'quantile', 'mediana', 'média'],
      },
    ],
  },
  {
    id: 'graficos',
    topicos: [
      {
        id: 'escolher-o-grafico',
        titulo: 'Qual gráfico para qual pergunta',
        resumo: 'Colunas comparam grupos, linhas mostram o tempo, pontos mostram uma relação.',
        explicacao: [
          'O tipo do gráfico sai da pergunta. **Colunas** comparam grupos: quanto cada lanche vendeu. **Linhas** mostram como uma coisa muda no tempo: a venda dia a dia ao longo do ano — a linha liga um ponto ao seguinte, e só faz sentido quando existe "seguinte". **Dispersão**, os pontos soltos, mostra a relação entre duas medidas: o preço e a quantidade de cada venda.',
          'O **histograma** parece colunas, mas responde outra pergunta: como os valores de uma medida se espalham — quantas vendas ficaram entre 10 e 20, entre 20 e 30.',
          'A **pizza** mostra as partes de um todo, e só quando as partes somam o todo. Comparar fatias parecidas a olho é difícil; colunas lado a lado quase sempre dizem mais.',
        ],
        marcas: ['colunas', 'linhas', 'dispersão', 'histograma', 'pizza', 'tipo de gráfico'],
      },
      {
        id: 'titulo-e-eixos',
        titulo: 'O título e os eixos',
        resumo: 'Um gráfico que não diz o que mede não afirma nada.',
        explicacao: [
          'Todo gráfico precisa dizer três coisas: **do que ele é** (o título), **o que está no eixo x** e **o que está no eixo y**, com a unidade. "Quantidade" de quê? Em reais, em unidades, em milhares?',
          'No pandas, os três vão como parâmetros do gráfico: `title=`, `xlabel=` e `ylabel=`. O ponto e vírgula no fim da linha esconde o texto que o matplotlib devolveria embaixo da figura.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\npor_lanche = vendas.groupby("lanche")["quantidade"].sum()\npor_lanche.plot.bar(title="Lanches vendidos no fim de semana", xlabel="lanche", ylabel="unidades");',
        exemploComo: 'pandas',
        exemploSaida: `[Gráfico — "Lanches vendidos no fim de semana"; 4 barras; eixo x: lanche; eixo y: unidades]`,
        marcas: ['title', 'xlabel', 'ylabel', 'eixo', 'unidade', 'plot'],
      },
      {
        id: 'plot-do-pandas',
        titulo: 'Linhas e pontos',
        resumo: 'plot.line e plot.scatter, com as colunas escolhidas.',
        explicacao: [
          '`df.plot.line(x="dia", y="quantidade")` desenha uma linha com uma coluna no eixo x e outra no y. `df.plot.scatter(x="preco", y="quantidade")` desenha um ponto por linha da tabela.',
          'O gráfico de dispersão do exemplo tem oito linhas e mostra sete pontos: a pipoca de sábado não tem quantidade, e o ponto sem y não se desenha. O gráfico, como a conta, pula o ausente em silêncio.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\nvendas.plot.scatter(x="preco", y="quantidade", title="Preço e quantidade", xlabel="preço (R$)", ylabel="unidades");',
        exemploComo: 'pandas',
        exemploSaida: `[Gráfico — "Preço e quantidade"; 7 pontos; eixo x: preço (R$); eixo y: unidades]`,
        marcas: ['plot.line', 'plot.scatter', 'plot.bar', 'plot.hist', 'matplotlib'],
      },
    ],
  },
  {
    id: 'grafico-que-engana',
    topicos: [
      {
        id: 'eixo-cortado',
        titulo: 'O eixo que não começa no zero',
        resumo: 'Numa coluna, a altura é a mensagem — e o eixo cortado mente sobre ela.',
        explicacao: [
          'Num gráfico de colunas, quem lê compara **alturas**: uma coluna duas vezes mais alta parece duas vezes maior. Isso só é verdade quando o eixo começa no **zero**.',
          'Comece o eixo em 28 e a coluna de 30 vira um toco, e a de 33 parece muito maior que ela — sem um número mudar. É o truque mais comum dos gráficos que enganam, e funciona porque ninguém lê o eixo antes de olhar as colunas.',
          'O exemplo corta o eixo em 28: o suco de domingo parece vender mais que o dobro do pastel de sábado, quando a diferença é de três unidades.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\ndois = vendas.loc[[0, 5]]\nax = dois.plot.bar(x="lanche", y="quantidade", title="Pastel de sábado e suco de domingo", xlabel="lanche", ylabel="unidades", legend=False)\nax.set_ylim(28, 34);',
        exemploComo: 'pandas',
        exemploSaida: `[Gráfico — "Pastel de sábado e suco de domingo"; 2 barras; eixo x: lanche; eixo y: unidades]`,
        marcas: ['eixo', 'zero', 'set_ylim', 'enganar', 'proporção'],
      },
      {
        id: 'outras-armadilhas',
        titulo: 'Outras armadilhas',
        resumo: 'O período escolhido a dedo, a pizza que não soma, o gráfico sem unidade.',
        explicacao: [
          '**O recorte do período**: mostrar só as semanas em que a venda subiu esconde as em que caiu. A pergunta a fazer é sempre: o que ficou de fora do gráfico?',
          '**A pizza que não soma o todo**: fatias de pesquisas em que cada pessoa marcou mais de uma opção passam de 100%, e a pizza desenha assim mesmo.',
          '**A linha entre coisas que não têm ordem**: ligar a venda do pastel à do suco com uma linha sugere que uma virou a outra. Linha é para o tempo.',
          '**Sem unidade**: "vendas" em reais e em unidades dão gráficos diferentes. O eixo sem unidade deixa quem lê escolher a que preferir.',
        ],
        marcas: ['recorte', 'período', 'pizza', 'unidade', 'armadilha'],
      },
      {
        id: 'corrigir',
        titulo: 'A versão corrigida, ao lado da original',
        resumo: 'Mostrar o erro e o conserto lado a lado é o que convence.',
        explicacao: [
          'Para mostrar que um gráfico engana, guarde o original e faça a versão corrigida logo abaixo, com os **mesmos dados**: a diferença só pode ser a que você corrigiu. Corrigir o eixo é tirar o `set_ylim`, ou começá-lo no zero: `ax.set_ylim(0, 35)`.',
          'E escreva, numa célula de texto, o que o original fazia concluir e por que estava errado. Quem só vê o gráfico corrigido não fica sabendo que havia o que corrigir.',
        ],
        exemplo: 'import pandas as pd\n\nvendas = pd.read_csv("cantina.csv")\ndois = vendas.loc[[0, 5]]\nax = dois.plot.bar(x="lanche", y="quantidade", title="Pastel de sábado e suco de domingo", xlabel="lanche", ylabel="unidades", legend=False)\nax.set_ylim(0, 35);',
        exemploComo: 'pandas',
        exemploSaida: `[Gráfico — "Pastel de sábado e suco de domingo"; 2 barras; eixo x: lanche; eixo y: unidades]`,
        marcas: ['corrigir', 'original', 'comparar', 'set_ylim'],
      },
    ],
  },
  {
    id: 'analise',
    topicos: [
      {
        id: 'etapas',
        titulo: 'As etapas de uma análise',
        resumo: 'Da pergunta à comunicação, passando pelo dado, pela limpeza e pela exploração.',
        explicacao: [
          'Uma análise de dados segue etapas, e cada uma depende da anterior:',
          '**1. A pergunta.** O que se quer descobrir, escrito como pergunta que os dados podem responder. "A cantina vende mais no domingo?" é uma pergunta; "estudar a cantina" não é.',
          '**2. A obtenção.** De onde vem o dado: um CSV, um banco, uma pesquisa. Quem produziu, quando, e o que cada coluna significa.',
          '**3. A inspeção.** O tamanho, os tipos, os ausentes, os atípicos: conhecer o dado antes de fazer conta com ele.',
          '**4. A limpeza.** Tratar o que falta e o que está errado, e anotar o que foi feito.',
          '**5. A exploração e a análise.** Filtrar, agrupar, combinar, calcular e desenhar — até a resposta aparecer, ou até descobrir que os dados não a têm.',
          '**6. A comunicação.** Contar a resposta a quem fez a pergunta: com os gráficos certos, o método, e o que os dados não permitem afirmar.',
        ],
        marcas: ['etapas', 'pergunta', 'obtenção', 'inspeção', 'limpeza', 'exploração', 'comunicação'],
      },
      {
        id: 'reprodutivel',
        titulo: 'O caderno que roda inteiro',
        resumo: 'Reiniciar e executar tudo é a prova de que o caderno faz o que mostra.',
        explicacao: [
          'No caderno dá para rodar as células em qualquer ordem, e é fácil chegar a um resultado que depende de uma célula que já foi apagada, ou de ter rodado uma célula duas vezes. A tela continua mostrando a saída de antes, e o caderno parece funcionar.',
          'A prova é **Reiniciar e executar tudo**: o núcleo esquece todas as variáveis, e as células rodam de cima para baixo, uma vez cada. Se terminar sem erro, quem receber o caderno vai chegar aos mesmos números.',
        ],
        marcas: ['reiniciar', 'executar tudo', 'núcleo', 'reprodutível', 'ordem'],
      },
      {
        id: 'relatorio',
        titulo: 'O relatório',
        resumo: 'Pergunta, dados, método, gráficos e conclusão — com o que não se pode afirmar.',
        explicacao: [
          'O relatório de uma análise conta, em ordem: **a pergunta**; **os dados** — de onde vieram; **o método** — o que se fez com eles, as junções, a limpeza, as contas; **os gráficos** que ajudam a responder; e **a conclusão**, que responde à pergunta.',
          'A conclusão boa diz também o que os dados **não** permitem afirmar. Que domingo vende mais do que sábado na cantina não diz **por quê**; que dois números andam juntos não quer dizer que um causa o outro.',
          'No caderno o relatório mora nas células de texto, entre as de código — e a pergunta é aprovada antes do primeiro código, porque a pergunta decide o resto.',
        ],
        marcas: ['relatório', 'conclusão', 'método', 'limitação', 'proposta'],
      },
    ],
  },
];

const cap = (id: string) => CAPITULOS.find(c => c.id === id)!.topicos;

export const TOPICOS_DE_PANDAS = CAPITULOS.flatMap(c => c.topicos);

type Modulo = { id: string; titulo: string; resumo: string; teoria: [string, string]; lab: [string, string, string[]] };

const MODULOS: (Modulo & { capitulo: string; licao: import('../labs/metasDaCcBe004').LicaoDaCcBe004 })[] = [
  {
    id: 'm1', capitulo: 'primeiro-olhar', licao: 'primeiro-olhar',
    titulo: 'O primeiro olhar', resumo: 'O conjunto de dados, o DataFrame, a Série e a inspeção.',
    teoria: ['A tabela do pandas', 'Conjunto de dados, DataFrame, Série, dimensões e tipos.'],
    lab: ['Os municípios do Brasil', 'O CSV do IBGE num DataFrame: tamanho, tipos e municípios por UF.',
      ['carregou', 'forma', 'tipos', 'por-uf']],
  },
  {
    id: 'm2', capitulo: 'consulta-sql', licao: 'consulta-sql',
    titulo: 'O dado que vem de um banco', resumo: 'A consulta SQL que vira DataFrame, e os ausentes à vista.',
    teoria: ['Do banco para o pandas', 'read_sql_query, e a conta dos valores que faltam.'],
    lab: ['O PIB das UFs', 'O PIB de 2023 de cada UF, por SQL, e os ausentes dos municípios.',
      ['leu-sql', 'um-ano', 'dimensoes-do-banco', 'ausentes']],
  },
  {
    id: 'm3', capitulo: 'combinar', licao: 'combinar',
    titulo: 'Combinar', resumo: 'A chave, o merge e quem fica sem par.',
    teoria: ['Duas tabelas numa', 'A chave que liga, o merge e o how="left".'],
    lab: ['A lista e o Censo', 'A junção pelo nome que não acha ninguém, e a junção pelo código.',
      ['viu-vazio', 'juntou', 'quem-ficou-sem-par']],
  },
  {
    id: 'm4', capitulo: 'filtrar', licao: 'filtrar',
    titulo: 'Filtrar, ordenar e selecionar', resumo: 'Ficar com as linhas e as colunas que a pergunta pede.',
    teoria: ['Escolher o que fica', 'A condição que filtra, a ordem e as colunas.'],
    lab: ['Os municípios de Goiás', 'Goiás, do mais populoso ao menos, com o nome e a população.',
      ['filtrou', 'ordenou', 'selecionou', 'dez-primeiros']],
  },
  {
    id: 'm5', capitulo: 'ausentes', licao: 'ausentes',
    titulo: 'Os dados ausentes', resumo: 'O que falta, as estratégias, e a justificativa.',
    teoria: ['O que falta', 'O NaN, tirar, preencher ou deixar, e escrever por quê.'],
    lab: ['O município sem população', 'O município que o Censo não contou, tratado e justificado.',
      ['encontrou', 'tratou', 'justificou']],
  },
  {
    id: 'm6', capitulo: 'agrupar', licao: 'agrupar',
    titulo: 'Agrupar', resumo: 'A agregação por grupo, e os atípicos que puxam a média.',
    teoria: ['Resumir por grupo', 'groupby, agg, média, mediana e o dado atípico.'],
    lab: ['As regiões', 'A população por região, a média e a mediana, e os atípicos.',
      ['somou', 'media-e-mediana', 'atipicos', 'explicou']],
  },
  {
    id: 'm7', capitulo: 'graficos', licao: 'graficos',
    titulo: 'Gráficos', resumo: 'O tipo que responde à pergunta, com título e eixos.',
    teoria: ['O desenho certo', 'Colunas, linhas, pontos, histograma, e o título e os eixos.'],
    lab: ['Três gráficos', 'Colunas, linhas e dispersão, cada um com título e os dois eixos.',
      ['colunas', 'linhas', 'dispersao']],
  },
  {
    id: 'm8', capitulo: 'grafico-que-engana', licao: 'grafico-que-engana',
    titulo: 'O gráfico que engana', resumo: 'O eixo cortado, as outras armadilhas, e a versão corrigida.',
    teoria: ['Quando o desenho mente', 'O eixo que não começa no zero, e como mostrar o conserto.'],
    lab: ['O gráfico do jornal', 'O gráfico de colunas com o eixo cortado, e a versão corrigida.',
      ['original', 'corrigido', 'explicou']],
  },
  {
    id: 'm9', capitulo: 'analise', licao: 'analise',
    titulo: 'A análise completa', resumo: 'As etapas, o caderno reprodutível e o relatório.',
    teoria: ['Da pergunta à conclusão', 'As etapas de uma análise, o executar tudo e o relatório.'],
    lab: ['A análise dos municípios', 'Uma pergunta aprovada, respondida com os dados do IBGE num relatório.',
      ['aprovada', 'metodo', 'graficos', 'conclusao', 'reprodutivel']],
  },
];

export const MODULOS_DE_PANDAS: ModuloDeVereda[] = MODULOS.map(m => ({
  id: m.id,
  titulo: m.titulo,
  resumo: m.resumo,
  licoes: [
    {
      id: `${m.id}-teoria`, tipo: 'teoria',
      questoes: QUESTOES_DE_PANDAS[`${m.id}-teoria`], perguntas: 4,
      titulo: m.teoria[0], resumo: m.teoria[1], topicos: cap(m.capitulo),
    },
    {
      id: `${m.id}-lab`, tipo: 'caderno', licao: m.licao,
      titulo: m.lab[0], resumo: m.lab[1], verificacoes: m.lab[2],
    },
  ],
}));
