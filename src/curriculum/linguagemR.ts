/*
 * A vereda CC-BE005 R.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC-BE004: a análise de dados já foi feita uma vez, no
 * pandas, e a vereda não ensina de novo o que é uma tabela, um ausente ou um
 * gráfico que engana. Ela ensina a estatística que a CC-BE004 deixou de fora
 * — média e desvio, correlação, amostra, significância e regressão — numa
 * linguagem feita para ela.
 *
 * ── O exemplo é a cantina, e não o Brasil ────────────────────────────────
 * Os nove laboratórios abrem os municípios do IBGE. A teoria fala da cantina:
 * o fim de semana da CC-BE004, para a lição de R e Python fazer a mesma conta
 * nas duas linguagens, e um mês de vendas com a temperatura de cada dia, para
 * haver correlação, amostra e regressão. Cada exemplo roda no R de verdade,
 * por `exemplosDeR.test.ts`, e o quadro mostra o console como o RStudio o
 * mostra.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A dos laboratórios: carregar e inspecionar (4.1); média, mediana, moda e
 * desvio (2.2, 2.3 e 4.2); a distribuição (4.3); a correlação (2.4 e 4.4);
 * amostra e significância (2.1 e 2.5); correlação que não é causa (3); a
 * regressão (4.5); R e Python (5); e a análise dos próprios dados (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_R } from './questoesDeR';
import type { LicaoDaCcBe005 } from '../labs/metasDaCcBe005';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'carregar',
    topicos: [
      {
        id: 'r-e-rstudio',
        titulo: 'O R e o RStudio',
        resumo: 'Uma linguagem feita para estatística, e o programa em que se escreve nela.',
        explicacao: [
          'O **R** é uma linguagem de programação feita por estatísticos, para estatística. Média, desvio padrão, correlação, regressão e testes já vêm com ela: não é preciso instalar nada para calcular nenhuma dessas.',
          'O **RStudio** é o programa em que quase todo mundo escreve R. Ele tem quatro painéis: o **script** em cima à esquerda, onde se escreve; o **console** embaixo, onde o R responde; o **Environment** em cima à direita, com o que está guardado; e **Files** e **Plots** embaixo, com os arquivos e os gráficos.',
          'No console o R lê uma linha de cada vez. O sinal `>` é o **prompt**: o R está esperando um comando. A resposta aparece embaixo, com um `[1]` na frente, que é a posição do primeiro valor da linha.',
        ],
        exemplo: '2 + 3\nsqrt(16)\n10 / 4',
        exemploComo: 'r',
        exemploSaida: "> 2 + 3\n[1] 5\n> sqrt(16)\n[1] 4\n> 10 / 4\n[1] 2.5",
        marcas: ['r', 'rstudio', 'console', 'script', 'prompt'],
      },
      {
        id: 'vetores',
        titulo: 'Guardar valores',
        resumo: 'A seta guarda, e o c() junta vários valores num vetor.',
        explicacao: [
          'Em R se guarda um valor com a seta `<-`: `vendas <- 30` guarda 30 no nome `vendas`. O nome aparece no painel Environment, e daí em diante vale até alguém mudá-lo.',
          'Quase tudo em R é um **vetor**: uma fila de valores do mesmo tipo. `c(30, 25, 12)` junta três números num vetor só. Uma conta feita num vetor é feita em cada valor dele de uma vez — `vendas * 2` dobra os três.',
          'As funções de resumo recebem o vetor inteiro: `sum()` soma, `length()` conta quantos são.',
        ],
        exemplo: 'vendas <- c(30, 25, 12)\nsum(vendas)\nvendas * 2\nlength(vendas)',
        exemploComo: 'r',
        exemploSaida: "> vendas <- c(30, 25, 12)\n> sum(vendas)\n[1] 67\n> vendas * 2\n[1] 60 50 24\n> length(vendas)\n[1] 3",
        marcas: ['<-', 'vetor', 'c(', 'sum', 'length'],
      },
      {
        id: 'read-csv',
        titulo: 'Ler uma tabela',
        resumo: 'O read.csv() devolve um data.frame, e o str() diz como ele é.',
        explicacao: [
          '`read.csv("cantina.csv")` lê o arquivo e devolve um **data.frame**, que é a tabela do R: cada coluna é um vetor, todos do mesmo tamanho.',
          'Antes de calcular qualquer coisa, olhe para a tabela. `str()` mostra a **estrutura**: quantas observações (linhas) e quantas variáveis (colunas), e o tipo de cada coluna — `int` é número inteiro, `num` é número com vírgula, `chr` é texto.',
          'O `NA` na coluna da quantidade é o valor que falta: ninguém anotou quantas pipocas se venderam no sábado. É o mesmo ausente que o pandas chama de NaN.',
        ],
        exemplo: 'cantina <- read.csv("cantina.csv")\nstr(cantina)',
        exemploComo: 'r',
        exemploSaida: "> cantina <- read.csv(\"cantina.csv\")\n> str(cantina)\n'data.frame':\t8 obs. of  4 variables:\n $ dia       : chr  \"sábado\" \"sábado\" \"sábado\" \"sábado\" ...\n $ lanche    : chr  \"pastel\" \"suco\" \"pipoca\" \"bolo\" ...\n $ quantidade: int  30 25 NA 12 41 33 18 150\n $ preco     : num  6 4 3 5 6 4 3 5",
        marcas: ['read.csv', 'data.frame', 'str', 'obs', 'variables', 'na'],
      },
      {
        id: 'coluna',
        titulo: 'Uma coluna de cada vez',
        resumo: 'O cifrão tira uma coluna, e o NA contamina a conta.',
        explicacao: [
          '`cantina$quantidade` tira da tabela a coluna `quantidade`, como um vetor. `dim()` diz o tamanho da tabela — linhas primeiro, colunas depois — e `head()` mostra as seis primeiras linhas.',
          'Uma conta com um valor que falta dá `NA`: o R não sabe quanto é 30 mais "não sei". Ele não pula o ausente por conta própria, e isso é de propósito — pular sem avisar é como um resultado errado passa por certo.',
          'Para calcular só com o que existe, diga isso a ele: `na.rm = TRUE`, que quer dizer "remova os NA".',
        ],
        exemplo: 'cantina <- read.csv("cantina.csv")\ndim(cantina)\nsum(cantina$quantidade)\nsum(cantina$quantidade, na.rm = TRUE)',
        exemploComo: 'r',
        exemploSaida: "> cantina <- read.csv(\"cantina.csv\")\n> dim(cantina)\n[1] 8 4\n> sum(cantina$quantidade)\n[1] NA\n> sum(cantina$quantidade, na.rm = TRUE)\n[1] 309",
        marcas: ['$', 'dim', 'head', 'na.rm', 'na'],
      },
    ],
  },
  {
    id: 'descrever',
    topicos: [
      {
        id: 'media-e-mediana',
        titulo: 'Média e mediana',
        resumo: 'Duas maneiras de dizer o valor do meio, e por que elas se separam.',
        explicacao: [
          'A **média** soma tudo e divide pela quantidade. A **mediana** põe os valores em ordem e pega o do meio — com um número par de valores, a média dos dois do meio.',
          'As duas dizem "o valor típico", mas reagem diferente a um valor que destoa. No domingo venderam 150 fatias de bolo, quando nos outros dias vendem umas 12. A média sobe muito por causa desse um; a mediana quase não se mexe, porque só olha a posição.',
          'Quando a média e a mediana ficam longe uma da outra, é sinal de que há valores que destoam puxando a média. A mediana descreve melhor o caso comum.',
        ],
        exemplo: 'cantina <- read.csv("cantina.csv")\nmean(cantina$quantidade, na.rm = TRUE)\nmedian(cantina$quantidade, na.rm = TRUE)',
        exemploComo: 'r',
        exemploSaida: "> cantina <- read.csv(\"cantina.csv\")\n> mean(cantina$quantidade, na.rm = TRUE)\n[1] 44.14286\n> median(cantina$quantidade, na.rm = TRUE)\n[1] 30",
        marcas: ['média', 'mediana', 'mean', 'median', 'atípico'],
      },
      {
        id: 'moda',
        titulo: 'Moda',
        resumo: 'O valor que mais aparece, contado pelo table().',
        explicacao: [
          'A **moda** é o valor que mais aparece. Serve também para texto, onde não existe média: o lanche mais vendido, a UF com mais municípios.',
          'O R não tem uma função de moda. `table()` conta quantas vezes cada valor aparece; `which.max()` acha a posição da maior contagem; e `names()` diz de quem ela é.',
          'Cuidado com a função `mode()`: ela existe, mas diz o **tipo** do objeto — `"numeric"`, `"character"` — e não a moda dos valores.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\ntable(mes$chuva)\nnames(which.max(table(mes$temperatura)))',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> table(mes$chuva)\n\nnao sim \n 22   8 \n> names(which.max(table(mes$temperatura)))\n[1] \"24\"",
        marcas: ['moda', 'table', 'which.max', 'names', 'mode'],
      },
      {
        id: 'desvio-padrao',
        titulo: 'Desvio padrão',
        resumo: 'O quanto os valores costumam se afastar da média.',
        explicacao: [
          'Duas colunas podem ter médias parecidas e ser muito diferentes: uma com todos os valores perto da média, outra com valores espalhados. O **desvio padrão** mede esse espalhamento — é, mais ou menos, o quanto um valor costuma ficar longe da média.',
          'No mês da cantina, o suco vende em média 22 copos por dia, com desvio de 10 — houve dias de 4 e dias de 43. O desvio é grande perto da média: a venda muda muito de um dia para o outro.',
          '`summary()` mostra de uma vez o mínimo, os quartis, a mediana, a média e o máximo. O desvio padrão não está nele: é `sd()`.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\nmean(mes$suco)\nsd(mes$suco)\nsummary(mes$suco)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> mean(mes$suco)\n[1] 22.33333\n> sd(mes$suco)\n[1] 10.08698\n> summary(mes$suco)\n   Min. 1st Qu.  Median    Mean 3rd Qu.    Max. \n   4.00   16.00   22.50   22.33   31.75   43.00 ",
        marcas: ['desvio padrão', 'sd', 'summary', 'quartil', 'espalhamento'],
      },
    ],
  },
  {
    id: 'distribuicao',
    topicos: [
      {
        id: 'histograma',
        titulo: 'O histograma',
        resumo: 'As barras que mostram onde os valores se concentram.',
        explicacao: [
          'A **distribuição** de uma variável é o jeito como os valores dela se espalham: onde se amontoam, onde rareiam, se há valores longe de todos.',
          'O **histograma** desenha isso. Ele divide a escala em faixas iguais e faz uma barra por faixa, com a altura dizendo quantos valores caíram nela. `hist()` faz um no R, sem pacote nenhum.',
          'O gráfico aparece no painel Plots. Sem título nem eixos escritos, o R escreve o nome da coluna — e "Histogram of mes$suco" não diz nada a quem não viu o código.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\nhist(mes$suco, main = "Suco vendido por dia", xlab = "Copos", ylab = "Dias")',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> hist(mes$suco, main = \"Suco vendido por dia\", xlab = \"Copos\", ylab = \"Dias\")\n[Plots: histograma; 9 barras; título \"Suco vendido por dia\"; eixo x: Copos; eixo y: Dias]",
        marcas: ['distribuição', 'histograma', 'hist', 'faixa', 'plots'],
      },
      {
        id: 'ggplot2',
        titulo: 'O ggplot2',
        resumo: 'O gráfico montado em camadas, e o rótulo escrito à mão.',
        explicacao: [
          'O **ggplot2** é o pacote de gráficos mais usado no R. Ele monta o gráfico em camadas, somadas com `+`: os dados e o que vai em cada eixo em `ggplot(dados, aes(x = coluna))`; a forma do desenho, como `geom_histogram()`; e os rótulos, em `labs()`.',
          'Ele não vem com o R. Carrega-se com `library(ggplot2)` no começo do script — na primeira vez a plataforma ainda o instala, e leva uns segundos.',
          'O `bins` diz quantas barras: poucas escondem a forma, muitas a picotam. E o título e os eixos se escrevem em `labs(title = ..., x = ..., y = ...)`.',
        ],
        exemplo: 'library(ggplot2)\nmes <- read.csv("mes.csv")\nggplot(mes, aes(x = suco)) +\n  geom_histogram(bins = 6) +\n  labs(title = "Suco vendido por dia", x = "Copos", y = "Dias")',
        exemploComo: 'r',
        exemploSaida: "> library(ggplot2)\n> mes <- read.csv(\"mes.csv\")\n> ggplot(mes, aes(x = suco)) +\n+   geom_histogram(bins = 6) +\n+   labs(title = \"Suco vendido por dia\", x = \"Copos\", y = \"Dias\")\n[Plots: histograma; 6 barras; título \"Suco vendido por dia\"; eixo x: Copos; eixo y: Dias]",
        marcas: ['ggplot2', 'ggplot', 'aes', 'geom_histogram', 'labs', 'bins'],
      },
      {
        id: 'escala-de-log',
        titulo: 'Quando poucos valores são enormes',
        resumo: 'A escala de logaritmo põe os pequenos e os gigantes no mesmo desenho.',
        explicacao: [
          'Há variáveis em que quase todos os valores são pequenos e uns poucos são gigantes: a população das cidades, o dinheiro das pessoas. O histograma delas é uma barra só, enorme, no começo, e o resto vazio — os gigantes esticam a escala, e todos os outros caem na primeira faixa.',
          'A saída é olhar para o **logaritmo**. `log10()` diz quantas vezes se multiplica 10 para chegar no número: 10 vira 1, 100 vira 2, 1 000 vira 3. Cada passo da escala passa a ser **dez vezes mais**, e os pequenos e os gigantes cabem juntos.',
          'No ggplot2, `+ scale_x_log10()` faz isso no eixo e continua escrevendo os números de verdade nele.',
        ],
        exemplo: 'log10(c(10, 100, 1000, 10000))\nlog10(11000000)',
        exemploComo: 'r',
        exemploSaida: "> log10(c(10, 100, 1000, 10000))\n[1] 1 2 3 4\n> log10(11000000)\n[1] 7.041393",
        marcas: ['logaritmo', 'log10', 'scale_x_log10', 'assimetria'],
      },
    ],
  },
  {
    id: 'correlacao',
    topicos: [
      {
        id: 'dispersao',
        titulo: 'A dispersão',
        resumo: 'Um ponto por observação, uma variável em cada eixo.',
        explicacao: [
          'Para ver se duas variáveis andam juntas, desenhe uma contra a outra: cada dia vira um ponto, com a temperatura no eixo de baixo e o suco vendido no eixo de lado. É o **gráfico de dispersão**, `geom_point()` no ggplot2.',
          'Se os pontos sobem da esquerda para a direita, as duas crescem juntas. Se descem, quando uma cresce a outra diminui. Se formam uma nuvem sem direção, não há relação que se veja.',
        ],
        exemplo: 'library(ggplot2)\nmes <- read.csv("mes.csv")\nggplot(mes, aes(x = temperatura, y = suco)) +\n  geom_point() +\n  labs(title = "Calor e suco", x = "Temperatura (°C)", y = "Copos de suco")',
        exemploComo: 'r',
        exemploSaida: "> library(ggplot2)\n> mes <- read.csv(\"mes.csv\")\n> ggplot(mes, aes(x = temperatura, y = suco)) +\n+   geom_point() +\n+   labs(title = \"Calor e suco\", x = \"Temperatura (°C)\", y = \"Copos de suco\")\n[Plots: pontos; 30 pontos; título \"Calor e suco\"; eixo x: Temperatura (°C); eixo y: Copos de suco]",
        marcas: ['dispersão', 'geom_point', 'pontos', 'relação'],
      },
      {
        id: 'pearson',
        titulo: 'A correlação de Pearson',
        resumo: 'Um número de −1 a 1 que diz o quanto os pontos seguem uma reta.',
        explicacao: [
          'A **correlação** resume num número o que a dispersão mostra. Ela vai de **−1** a **1**: perto de 1, os pontos sobem quase numa reta; perto de −1, descem quase numa reta; perto de 0, não seguem reta nenhuma.',
          '`cor(x, y)` calcula a de **Pearson**, que é a de fábrica. No mês da cantina, temperatura e suco dão 0,93: forte. O sinal diz a direção, e o tamanho diz o quanto os pontos ficam perto da reta.',
          'Correlação mede uma **reta**. Duas variáveis podem ter uma relação forte em curva e correlação perto de zero.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\ncor(mes$temperatura, mes$suco)\ncor(mes$temperatura, mes$sorvete)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> cor(mes$temperatura, mes$suco)\n[1] 0.9313233\n> cor(mes$temperatura, mes$sorvete)\n[1] 0.9200883",
        marcas: ['correlação', 'pearson', 'cor', 'reta', '-1', '1'],
      },
      {
        id: 'spearman',
        titulo: 'A correlação de Spearman',
        resumo: 'A mesma ideia, olhando só a ordem — e um ponto enorme pesa menos.',
        explicacao: [
          'A de Pearson usa os valores, e um ponto muito longe de todos puxa a conta para ele. A de **Spearman** troca cada valor pela posição dele na fila — o menor vira 1, o seguinte 2 — e só então calcula. Ela pergunta "quando um sobe, o outro sobe?", e não "seguem uma reta?".',
          'No exemplo, nove pontos sobem juntinhos e o décimo é 200. Pearson fica abaixo de 0,6, puxado pelo gigante; Spearman dá perto de 1, porque a ordem está quase toda certa.',
          '`cor(x, y, method = "spearman")`. Quando as duas discordam muito, há valores que destoam mandando na de Pearson.',
        ],
        exemplo: 'x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)\ny <- c(2, 4, 5, 4, 6, 7, 8, 9, 10, 200)\ncor(x, y)\ncor(x, y, method = "spearman")',
        exemploComo: 'r',
        exemploSaida: "> x <- c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10)\n> y <- c(2, 4, 5, 4, 6, 7, 8, 9, 10, 200)\n> cor(x, y)\n[1] 0.5553014\n> cor(x, y, method = \"spearman\")\n[1] 0.9787279",
        marcas: ['spearman', 'ordem', 'posição', 'method'],
      },
    ],
  },
  {
    id: 'amostra',
    topicos: [
      {
        id: 'populacao-e-amostra',
        titulo: 'População e amostra',
        resumo: 'Todos os casos, ou uma parte deles escolhida para estudar.',
        explicacao: [
          'Em estatística, **população** é o conjunto inteiro de casos sobre o qual se quer saber alguma coisa — todos os dias do mês, todos os municípios do Brasil, todos os desbravadores da Divisão. Não tem nada a ver com gente: é **todos os casos**.',
          'Quase nunca dá para olhar todos. Uma **amostra** é a parte que se olha de verdade: uns dias, umas cidades, umas unidades. O que se descobre nela serve para a população só se ela for parecida com a população — e o jeito mais simples de não escolher a dedo é **sortear**.',
          '`sample()` sorteia. `set.seed()` fixa o ponto de partida do sorteio: com a mesma semente sai a mesma amostra, e outra pessoa consegue refazer a sua análise.',
        ],
        exemplo: 'set.seed(10)\nsample(1:30, 5)\nset.seed(10)\nsample(1:30, 5)',
        exemploComo: 'r',
        exemploSaida: "> set.seed(10)\n> sample(1:30, 5)\n[1] 11  9 10 16 12\n> set.seed(10)\n> sample(1:30, 5)\n[1] 11  9 10 16 12",
        marcas: ['população', 'amostra', 'sortear', 'sample', 'set.seed', 'semente'],
      },
      {
        id: 'amostra-e-media',
        titulo: 'A amostra quase acerta',
        resumo: 'A média de uma amostra fica perto da de todos, e não igual.',
        explicacao: [
          'Sorteie 8 dias do mês e calcule a média do suco neles. No exemplo deu 28 copos, e a média dos 30 dias é 22: a amostra errou por 6. Outra semente daria outro número, mais perto ou mais longe.',
          'Essa diferença é o **erro de amostragem**, e ela diminui quando a amostra cresce. Com 8 dias se erra por vários copos; com 25, por bem menos.',
          'Por isso um resultado de amostra pequena pede cuidado: um número que pareceu diferente pode ser só o acaso de quem caiu no sorteio.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\nmean(mes$suco)\nset.seed(3)\ndias <- mes[sample(nrow(mes), 8), ]\nmean(dias$suco)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> mean(mes$suco)\n[1] 22.33333\n> set.seed(3)\n> dias <- mes[sample(nrow(mes), 8), ]\n> mean(dias$suco)\n[1] 28.125",
        marcas: ['erro de amostragem', 'acaso', 'nrow', 'média da amostra'],
      },
      {
        id: 'significancia',
        titulo: 'Significância estatística',
        resumo: 'O valor-p diz se o resultado poderia ser só acaso — e não se ele é grande.',
        explicacao: [
          'Numa amostra, uma correlação diferente de zero pode aparecer só por acaso, mesmo que na população não haja relação nenhuma. O **teste** pergunta: se não houvesse relação de verdade, qual seria a chance de ver uma correlação assim ou mais forte? Essa chance é o **valor-p**.',
          'Valor-p pequeno — o costume é abaixo de 0,05 — quer dizer que acaso é uma explicação difícil, e o resultado se chama **estatisticamente significativo**. `cor.test()` faz o teste e escreve o `p-value`.',
          'Significativo não quer dizer forte nem importante. Com milhares de casos, uma correlação fraquinha sai significativa; com poucos, uma forte pode não sair. O valor-p responde "é acaso?", e o tamanho da correlação responde "é grande?".',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\ncor.test(mes$temperatura, mes$suco)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> cor.test(mes$temperatura, mes$suco)\n\n\tPearson's product-moment correlation\n\ndata:  mes$temperatura and mes$suco\nt = 13.532, df = 28, p-value = 8.327e-14\nalternative hypothesis: true correlation is not equal to 0\n95 percent confidence interval:\n 0.8594091 0.9671032\nsample estimates:\n      cor \n0.9313233 \n",
        marcas: ['significância', 'valor-p', 'p-value', 'cor.test', 'acaso', '0,05'],
      },
    ],
  },
  {
    id: 'causalidade',
    topicos: [
      {
        id: 'terceira-variavel',
        titulo: 'A terceira variável',
        resumo: 'Duas coisas andam juntas porque uma terceira empurra as duas.',
        explicacao: [
          'No mês da cantina, o suco e o sorvete têm correlação de 0,89. Vender suco faz vender sorvete? Não: os dois vendem mais **nos dias quentes**. A temperatura empurra os dois ao mesmo tempo, e por isso eles andam juntos sem que um cause o outro.',
          'Essa terceira coisa se chama **variável de confusão**. Ela é o motivo mais comum de uma correlação forte não ser causa — e quase nunca está na tabela que se tem na mão.',
          'Correlação diz que duas coisas andam juntas. **Causa** diz que mudar uma muda a outra. A primeira se mede com `cor()`; a segunda pede mais do que isso.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\ncor(mes$suco, mes$sorvete)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> cor(mes$suco, mes$sorvete)\n[1] 0.891209",
        marcas: ['causa', 'confusão', 'terceira variável', 'correlação não é causa'],
      },
      {
        id: 'tirar-a-terceira',
        titulo: 'Tirar a terceira da frente',
        resumo: 'Olhar dentro de um mesmo nível dela, e ver a relação sumir.',
        explicacao: [
          'Um jeito de testar a desconfiança é comparar só dias **parecidos na temperatura**. Se o suco causasse o sorvete, a relação continuaria forte entre dias igualmente quentes. Se a temperatura é que empurrava os dois, ela enfraquece.',
          'Nos 12 dias entre 22 e 26 graus, a correlação entre suco e sorvete cai de 0,89 para 0,03 — praticamente zero. A temperatura explicava tudo.',
          'Outro jeito é dividir pelo que confunde, como "por habitante" quando a confusão é o tamanho. É o que o laboratório faz com as UFs.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\nparecidos <- subset(mes, temperatura >= 22 & temperatura <= 26)\nnrow(parecidos)\ncor(parecidos$suco, parecidos$sorvete)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> parecidos <- subset(mes, temperatura >= 22 & temperatura <= 26)\n> nrow(parecidos)\n[1] 12\n> cor(parecidos$suco, parecidos$sorvete)\n[1] 0.02825515",
        marcas: ['subset', 'controlar', 'mesmo nível', 'por habitante'],
      },
      {
        id: 'experimento',
        titulo: 'O que prova causa',
        resumo: 'Mudar uma coisa de propósito, e só ela.',
        explicacao: [
          'O que prova causa é o **experimento**: mudar uma coisa de propósito, deixar todo o resto igual, e ver o que acontece. Para saber se o suco gelado vende mais, a cantina pode servir suco gelado em dias sorteados e natural nos outros — o sorteio espalha o calor pelos dois grupos, e o calor deixa de confundir.',
          'Quando o experimento é impossível — ninguém sorteia quantos municípios uma UF tem —, a análise dos dados mostra relações, e a conclusão diz com todas as letras que é relação, e não causa.',
          'Frases como "quem faz X tem Y" quase sempre vêm de correlação. Pergunte qual terceira coisa poderia empurrar as duas.',
        ],
        marcas: ['experimento', 'sorteio', 'causa', 'conclusão'],
      },
    ],
  },
  {
    id: 'regressao',
    topicos: [
      {
        id: 'lm',
        titulo: 'A regressão linear',
        resumo: 'A reta que melhor passa pelos pontos, com a inclinação dizendo quanto um muda com o outro.',
        explicacao: [
          'A correlação diz **se** os pontos seguem uma reta. A **regressão linear simples** acha **qual** reta: a que passa mais perto de todos os pontos ao mesmo tempo.',
          '`lm(suco ~ temperatura, data = mes)` ajusta a reta. O `~` se lê "explicado por": o que vem antes é o que se quer explicar, e o que vem depois é o que explica.',
          'A reta tem dois números. O **intercepto** é onde ela cruza o zero da temperatura. A **inclinação** diz quanto o suco muda, em média, a cada grau a mais: 2,1 copos.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\nmodelo <- lm(suco ~ temperatura, data = mes)\nmodelo',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> modelo <- lm(suco ~ temperatura, data = mes)\n> modelo\n\nCall:\nlm(formula = suco ~ temperatura, data = mes)\n\nCoefficients:\n(Intercept)  temperatura  \n    -24.503        2.132  \n",
        marcas: ['regressão', 'lm', '~', 'intercepto', 'inclinação', 'coeficiente'],
      },
      {
        id: 'summary-do-modelo',
        titulo: 'O resumo do modelo',
        resumo: 'O R² diz quanto a reta explica, e o resto é de outras coisas.',
        explicacao: [
          '`summary(modelo)` mostra tudo do modelo. Em `Coefficients`, a coluna `Estimate` traz o intercepto e a inclinação, e `Pr(>|t|)` é o valor-p de cada um.',
          '`Multiple R-squared` é o **R²**: a parte da variação do suco que a temperatura explica, de 0 a 1. Aqui, 0,87 — quase nove décimos. O que sobra vem de outras coisas: o dia da semana, se havia jogo no clube, o acaso.',
          'Um R² baixo não quer dizer que a conta está errada: quer dizer que a variável explica pouco, e que o resto do mundo explica muito.',
        ],
        exemplo: 'mes <- read.csv("mes.csv")\nmodelo <- lm(suco ~ temperatura, data = mes)\nsummary(modelo)',
        exemploComo: 'r',
        exemploSaida: "> mes <- read.csv(\"mes.csv\")\n> modelo <- lm(suco ~ temperatura, data = mes)\n> summary(modelo)\n\nCall:\nlm(formula = suco ~ temperatura, data = mes)\n\nResiduals:\n    Min      1Q  Median      3Q     Max \n-9.1401 -2.0222 -0.1973  2.4733  6.3885 \n\nCoefficients:\n            Estimate Std. Error t value Pr(>|t|)    \n(Intercept) -24.5030     3.5279  -6.945 1.50e-07 ***\ntemperatura   2.1322     0.1576  13.532 8.33e-14 ***\n---\nSignif. codes:  0 ‘***’ 0.001 ‘**’ 0.01 ‘*’ 0.05 ‘.’ 0.1 ‘ ’ 1\n\nResidual standard error: 3.739 on 28 degrees of freedom\nMultiple R-squared:  0.8674,\tAdjusted R-squared:  0.8626 \nF-statistic: 183.1 on 1 and 28 DF,  p-value: 8.327e-14\n",
        marcas: ['summary', 'r²', 'r-squared', 'estimate', 'explica'],
      },
      {
        id: 'reta-e-previsao',
        titulo: 'A reta no gráfico, e a previsão',
        resumo: 'O geom_smooth desenha a reta; o predict usa ela — dentro do que se observou.',
        explicacao: [
          'No ggplot2, `+ geom_smooth(method = "lm")` desenha a reta da regressão por cima dos pontos, com uma faixa cinza da incerteza dela. O R avisa no console que fórmula usou, e não é erro.',
          '`predict()` usa a reta para prever: num dia de 30 graus, uns 39 copos. A previsão só faz sentido **dentro** do que se observou, de 14 a 29 graus. A reta continua para 50 graus, e a cantina não.',
        ],
        exemplo: 'library(ggplot2)\nmes <- read.csv("mes.csv")\nmodelo <- lm(suco ~ temperatura, data = mes)\npredict(modelo, data.frame(temperatura = 30))\nggplot(mes, aes(x = temperatura, y = suco)) +\n  geom_point() +\n  geom_smooth(method = "lm") +\n  labs(title = "Calor e suco", x = "Temperatura (°C)", y = "Copos de suco")',
        exemploComo: 'r',
        exemploSaida: "> library(ggplot2)\n> mes <- read.csv(\"mes.csv\")\n> modelo <- lm(suco ~ temperatura, data = mes)\n> predict(modelo, data.frame(temperatura = 30))\n       1 \n39.46166 \n> ggplot(mes, aes(x = temperatura, y = suco)) +\n+   geom_point() +\n+   geom_smooth(method = \"lm\") +\n+   labs(title = \"Calor e suco\", x = \"Temperatura (°C)\", y = \"Copos de suco\")\n`geom_smooth()` using formula = 'y ~ x'\n[Plots: pontos com a reta; 30 pontos; título \"Calor e suco\"; eixo x: Temperatura (°C); eixo y: Copos de suco]",
        marcas: ['geom_smooth', 'predict', 'previsão', 'extrapolar'],
      },
    ],
  },
  {
    id: 'r-e-python',
    topicos: [
      {
        id: 'mesma-conta',
        titulo: 'A mesma conta nas duas',
        resumo: 'O groupby do pandas é o aggregate do R.',
        explicacao: [
          'Na CC-BE004 você somou as vendas por lanche com `vendas.groupby("lanche")["quantidade"].sum()`. Em R a mesma conta é `aggregate(quantidade ~ lanche, data = cantina, FUN = sum)`: o `~` diz que a quantidade é agrupada pelo lanche, e `FUN` é a conta feita em cada grupo.',
          'As duas linguagens fazem as mesmas contas. O que muda é a maneira de escrever, e alguns costumes: no R a primeira linha é a 1, e no pandas é a 0; o R guarda o ausente como `NA`, e o pandas como `NaN`; e o `aggregate` pula a linha com ausente sem avisar, onde o `sum()` sozinho daria `NA`.',
        ],
        exemplo: 'cantina <- read.csv("cantina.csv")\naggregate(quantidade ~ lanche, data = cantina, FUN = sum)',
        exemploComo: 'r',
        exemploSaida: "> cantina <- read.csv(\"cantina.csv\")\n> aggregate(quantidade ~ lanche, data = cantina, FUN = sum)\n  lanche quantidade\n1   bolo        162\n2 pastel         71\n3 pipoca         18\n4   suco         58",
        marcas: ['aggregate', 'groupby', 'pandas', 'fun'],
      },
      {
        id: 'quando-r',
        titulo: 'Quando o R é melhor',
        resumo: 'Quando o trabalho é estatística do começo ao fim.',
        explicacao: [
          'O R nasceu para estatística, e isso aparece: teste, regressão e modelo vêm com ele, o resultado sai no formato que os estatísticos leem, e quase todo método novo da estatística aparece primeiro como pacote de R.',
          'Ele é a escolha natural quando a análise **é** o trabalho: um estudo com testes e modelos, um relatório com tabelas e gráficos, uma pesquisa de saúde ou de biologia em que a equipe inteira já usa R.',
        ],
        marcas: ['estatística', 'pacote', 'relatório', 'pesquisa'],
      },
      {
        id: 'quando-python',
        titulo: 'Quando o Python é melhor',
        resumo: 'Quando a análise é um pedaço de um programa maior.',
        explicacao: [
          'O Python é uma linguagem de uso geral: com ele se faz site, aplicativo, automação, jogo e inteligência artificial. O pandas é só uma das bibliotecas dele.',
          'Ele é a escolha natural quando a análise é **um pedaço** de algo maior: um site que mostra os números da Divisão, um robô que baixa a planilha toda semana, um modelo de inteligência artificial treinado com os dados. Tudo numa linguagem só.',
          'Não há linguagem certa em geral. Há a que serve melhor ao trabalho, e a que a equipe já sabe usar.',
        ],
        marcas: ['uso geral', 'site', 'automação', 'inteligência artificial'],
      },
    ],
  },
  {
    id: 'analise-propria',
    topicos: [
      {
        id: 'seus-dados',
        titulo: 'Os seus dados',
        resumo: 'Uma tabela sua, com uma pergunta que ela consegue responder.',
        explicacao: [
          'A última lição é com dados seus. Podem ser medidas que você mesmo anotou — a sua altura todo mês, os minutos de leitura por dia, os gols de cada jogo — ou uma tabela que você montou com a unidade.',
          'Comece pela **pergunta**: o que você quer saber? "A unidade lê mais nas férias?" é uma pergunta que uma tabela de minutos por dia responde. "A unidade é legal?" não é.',
          'Precisa de pelo menos dez linhas e duas colunas de números. Com menos, nenhuma conta diz muita coisa — e a interpretação tem de dizer isso.',
        ],
        marcas: ['pergunta', 'dados próprios', 'dez linhas', 'colunas'],
      },
      {
        id: 'script-reprodutivel',
        titulo: 'O script que roda sozinho',
        resumo: 'A análise inteira num arquivo, do read.csv ao último gráfico.',
        explicacao: [
          'Uma análise que só existe aos pedaços no console não pode ser conferida por ninguém. A sua precisa estar inteira no script: ler os dados, descrever, desenhar e calcular, na ordem.',
          'A prova é o botão **Source**: ele roda o script do começo ao fim, num R que não sabe nada do que você digitou antes. Se ele roda sem erro, outra pessoa com o mesmo arquivo de dados chega nos mesmos números.',
          'Escreva comentários com `#` dizendo o que cada parte faz. O comentário é para quem vai ler, inclusive você daqui a um mês.',
        ],
        exemplo: '# A cantina vende mais suco nos dias quentes?\nmes <- read.csv("mes.csv")\nsummary(mes$suco)\ncor.test(mes$temperatura, mes$suco)$p.value',
        exemploComo: 'r',
        exemploSaida: "> # A cantina vende mais suco nos dias quentes?\n> mes <- read.csv(\"mes.csv\")\n> summary(mes$suco)\n   Min. 1st Qu.  Median    Mean 3rd Qu.    Max. \n   4.00   16.00   22.50   22.33   31.75   43.00 \n> cor.test(mes$temperatura, mes$suco)$p.value\n[1] 8.327226e-14",
        marcas: ['source', 'reprodutível', 'comentário', '#'],
      },
      {
        id: 'interpretar',
        titulo: 'Escrever o que os números dizem',
        resumo: 'O resultado, o tamanho dele, e o que ele não permite dizer.',
        explicacao: [
          'A **interpretação** é o texto que diz, com palavras, o que a análise mostrou. Ela cita os números — "correlação de 0,93, com valor-p abaixo de 0,001" — e diz o que eles querem dizer: nos dias mais quentes, a cantina vende mais suco.',
          'Ela também diz o que os números **não** permitem afirmar. Foi um mês só, de uma cantina só; a correlação não prova que o calor causa a venda, ainda que seja a explicação mais provável; e o mês não diz nada sobre o inverno, que nunca esteve na tabela.',
          'Uma interpretação honesta é mais curta do que a vontade de concluir. É isso que faz alguém confiar nela.',
        ],
        marcas: ['interpretação', 'conclusão', 'limitação', 'honesta'],
      },
    ],
  },
];

const porId = new Map(CAPITULOS.map(c => [c.id, c.topicos]));
const cap = (id: string): TopicoDeVereda[] => {
  const t = porId.get(id);
  if (!t) throw new Error(`capítulo da CC-BE005 sem tópicos: ${id}`);
  return t;
};

const MODULOS: {
  id: string; capitulo: string; licao: LicaoDaCcBe005; titulo: string; resumo: string;
  teoria: [string, string]; lab: [string, string, string[]];
}[] = [
  {
    id: 'm1', capitulo: 'carregar', licao: 'carregar',
    titulo: 'O R e os dados', resumo: 'O RStudio, o console, o vetor e a tabela.',
    teoria: ['O primeiro contato', 'O R, o RStudio, a seta, o vetor e o data.frame.'],
    lab: ['Os municípios no R', 'A lista dos municípios e o Censo, carregados e inspecionados.',
      ['carregou', 'estrutura', 'dimensoes', 'primeiras-linhas', 'reproduzivel']],
  },
  {
    id: 'm2', capitulo: 'descrever', licao: 'descrever',
    titulo: 'Medidas de resumo', resumo: 'Média, mediana, moda e desvio padrão.',
    teoria: ['O valor típico e o espalhamento', 'Média, mediana, moda e desvio padrão, e quando cada um engana.'],
    lab: ['A população dos municípios', 'Média, mediana e desvio da população, e a UF que mais aparece.',
      ['media', 'mediana', 'desvio', 'moda', 'explicou']],
  },
  {
    id: 'm3', capitulo: 'distribuicao', licao: 'distribuicao',
    titulo: 'A forma dos dados', resumo: 'O histograma, o ggplot2 e a escala de logaritmo.',
    teoria: ['Onde os valores se amontoam', 'Distribuição, histograma, ggplot2 e o logaritmo.'],
    lab: ['A população em barras', 'O histograma que amontoa tudo, e o que mostra a forma.',
      ['amontoado', 'forma', 'apresentavel']],
  },
  {
    id: 'm4', capitulo: 'correlacao', licao: 'correlacao',
    titulo: 'Correlação', resumo: 'A dispersão, a de Pearson e a de Spearman.',
    teoria: ['Duas variáveis juntas', 'O gráfico de dispersão e as duas correlações.'],
    lab: ['População e PIB', 'O Censo com o PIB de 2023, a dispersão e as duas correlações.',
      ['juntou', 'dispersao', 'pearson', 'spearman', 'explicou']],
  },
  {
    id: 'm5', capitulo: 'amostra', licao: 'amostra',
    titulo: 'Amostra e significância', resumo: 'População, amostra, sorteio e valor-p.',
    teoria: ['Uma parte pelo todo', 'População e amostra, o sorteio e o que o valor-p diz.'],
    lab: ['Trinta municípios', 'Uma amostra sorteada, a média dela e o teste nos 5570 e nos 30.',
      ['amostra', 'semente', 'compara-medias', 'teste-todos', 'teste-amostra', 'explicou']],
  },
  {
    id: 'm6', capitulo: 'causalidade', licao: 'causalidade',
    titulo: 'Correlação não é causa', resumo: 'A terceira variável, e o que prova causa.',
    teoria: ['Andar junto não é causar', 'A variável de confusão, controlar por ela e o experimento.'],
    lab: ['Mais municípios, mais riqueza?', 'A correlação das UFs que vira do avesso por habitante.',
      ['por-uf', 'correlacao-bruta', 'por-habitante', 'explicou']],
  },
  {
    id: 'm7', capitulo: 'regressao', licao: 'regressao',
    titulo: 'Regressão linear', resumo: 'A reta, a inclinação, o R² e a previsão.',
    teoria: ['A reta que melhor passa', 'lm, a inclinação, o R², a reta no gráfico e a previsão.'],
    lab: ['O PIB pela população', 'A regressão em logaritmo, o resumo, a reta e a interpretação.',
      ['ajustou', 'resumo', 'reta', 'interpretou']],
  },
  {
    id: 'm8', capitulo: 'r-e-python', licao: 'r-e-python',
    titulo: 'R e Python', resumo: 'A mesma conta nas duas, e quando cada uma serve melhor.',
    teoria: ['Duas linguagens, as mesmas contas', 'O aggregate e o groupby, e onde cada linguagem brilha.'],
    lab: ['A mesma conta em R', 'A mediana por região, feita no pandas na CC-BE004, agora em R.',
      ['mesma-conta', 'situacao-r', 'situacao-python']],
  },
  {
    id: 'm9', capitulo: 'analise-propria', licao: 'analise-propria',
    titulo: 'A sua análise', resumo: 'Dados seus, um script reprodutível e a interpretação.',
    teoria: ['Da pergunta à interpretação', 'Os seus dados, o script que roda sozinho e o texto honesto.'],
    lab: ['A minha análise', 'Os seus dados, descritos, desenhados, relacionados e interpretados.',
      ['dados', 'carregou', 'descreveu', 'grafico', 'relacao', 'interpretou', 'reproduzivel']],
  },
];

export const MODULOS_DE_R: ModuloDeVereda[] = MODULOS.map(m => ({
  id: m.id,
  titulo: m.titulo,
  resumo: m.resumo,
  licoes: [
    {
      id: `${m.id}-teoria`, tipo: 'teoria',
      questoes: QUESTOES_DE_R[`${m.id}-teoria`], perguntas: 4,
      titulo: m.teoria[0], resumo: m.teoria[1], topicos: cap(m.capitulo),
    },
    {
      id: `${m.id}-lab`, tipo: 'rstudio', licao: m.licao,
      titulo: m.lab[0], resumo: m.lab[1], verificacoes: m.lab[2],
    },
  ],
}));
