import type { LicaoDaCcBe005 } from './metasDaCcBe005';

/**
 * Uma solução de cada lição da CC-BE005, para as travas provarem que toda
 * tarefa se fecha — a que roda o R e a que clica leem daqui, e escritas duas
 * vezes elas divergiriam no primeiro ajuste.
 *
 * `script` é o que a pessoa teria escrito e rodado com Ctrl+Enter; `textos`,
 * os arquivos .md; `proprios`, o arquivo de dados da lição 9.
 */
export interface ReferenciaDeR {
  script: string;
  textos?: Record<string, string>;
  proprios?: { arquivo: string; conteudo: string };
}

export const REFERENCIAS_DA_CC_BE005: Record<LicaoDaCcBe005, ReferenciaDeR> = {
  carregar: {
    script: `municipios <- read.csv("dados/municipios.csv")
censo <- read.csv("dados/censo2022.csv")
str(municipios)
dim(censo)
head(censo)
`,
  },
  descrever: {
    script: `municipios <- read.csv("dados/municipios.csv")
censo <- read.csv("dados/censo2022.csv")
mean(censo$populacao)
median(censo$populacao)
sd(censo$populacao)
names(which.max(table(municipios$uf)))
# A média fica muito acima da mediana porque poucas cidades enormes, como São
# Paulo e o Rio, puxam a soma para cima; a mediana só olha o município do meio.
`,
  },
  distribuicao: {
    script: `library(ggplot2)
censo <- read.csv("dados/censo2022.csv")
hist(censo$populacao)
hist(log10(censo$populacao))
ggplot(censo, aes(x = populacao)) +
  geom_histogram(bins = 30) +
  scale_x_log10() +
  labs(title = "População dos municípios em 2022", x = "Habitantes (escala de log)", y = "Municípios")
`,
  },
  correlacao: {
    script: `library(ggplot2)
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(censo, subset(pib, ano == 2023), by = "codigo")
ggplot(juntos, aes(x = populacao, y = pib_mil_reais)) +
  geom_point() + scale_x_log10() + scale_y_log10() +
  labs(title = "População e PIB dos municípios", x = "Habitantes", y = "PIB em mil reais")
cor(juntos$populacao, juntos$pib_mil_reais)
cor(juntos$populacao, juntos$pib_mil_reais, method = "spearman")
# O de Pearson mede se os pontos seguem uma reta, e as poucas cidades enormes
# pesam muito nele; o de Spearman só compara a ordem, e cada cidade pesa igual.
`,
  },
  amostra: {
    script: `censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(censo, subset(pib, ano == 2023), by = "codigo")
juntos$pib_per_capita <- juntos$pib_mil_reais * 1000 / juntos$populacao
set.seed(2022)
amostra <- juntos[sample(nrow(juntos), 30), ]
mean(amostra$populacao)
mean(juntos$populacao)
cor.test(log10(juntos$populacao), log10(juntos$pib_per_capita))
cor.test(log10(amostra$populacao), log10(amostra$pib_per_capita))
# Com os 5570 municípios o valor-p é minúsculo, mas a correlação é fraca: a
# significância só diz que é improvável a relação ser zero, e não que ela é
# forte. Com 30 municípios o mesmo efeito fraco não aparece como significativo.
`,
  },
  causalidade: {
    script: `municipios <- read.csv("dados/municipios.csv")
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(merge(municipios, censo, by = "codigo"), subset(pib, ano == 2023), by = "codigo")
uf <- aggregate(cbind(populacao, pib_mil_reais) ~ uf, data = juntos, FUN = sum)
uf$municipios <- as.vector(table(juntos$uf)[uf$uf])
cor(uf$municipios, uf$pib_mil_reais)
cor(uf$municipios / uf$populacao, uf$pib_mil_reais / uf$populacao)
# A primeira correlação é forte porque as duas coisas dependem de uma terceira,
# a população: UF com muita gente tem muitos municípios e também muito PIB.
# Quando dividimos pela população, tirando essa terceira coisa da frente, a
# correlação fica negativa. Criar municípios não traz riqueza nenhuma.
`,
  },
  regressao: {
    script: `library(ggplot2)
censo <- read.csv("dados/censo2022.csv")
pib <- read.csv("dados/pib_municipios.csv")
juntos <- merge(censo, subset(pib, ano == 2023), by = "codigo")
modelo <- lm(log10(pib_mil_reais) ~ log10(populacao), data = juntos)
summary(modelo)
ggplot(juntos, aes(x = populacao, y = pib_mil_reais)) +
  geom_point() + geom_smooth(method = "lm") + scale_x_log10() + scale_y_log10() +
  labs(title = "PIB pela população", x = "Habitantes", y = "PIB em mil reais")
# A inclinação perto de 1,04 diz que um município dez vezes maior tem, em média,
# um PIB um pouco mais de dez vezes maior. O R² de 0,76 diz que a população
# explica três quartos da variação do PIB; o resto vem de outras coisas, como
# indústria, agricultura e turismo, que a regressão simples não vê.
`,
  },
  'r-e-python': {
    script: `municipios <- read.csv("dados/municipios.csv")
censo <- read.csv("dados/censo2022.csv")
juntos <- merge(municipios, censo, by = "codigo")
aggregate(populacao ~ regiao, data = juntos, FUN = median)
`,
    textos: {
      'comparacao.md': `# R ou Python?

## Uma situação em que o R é preferível

Quando o trabalho é estatística do começo ao fim, como testar uma correlação e ajustar uma regressão
para um relatório, o R já traz cor.test, lm e summary prontos, com a saída que os estatísticos leem.

## Uma situação em que o Python é preferível

Quando a análise é um pedaço de um programa maior, como um site que lê os dados, calcula e mostra
o resultado, o Python faz as três partes na mesma linguagem e tem bibliotecas para cada uma delas.
`,
    },
  },
  'analise-propria': {
    proprios: {
      arquivo: 'crescimento.csv',
      conteudo: `mes,altura_cm,massa_kg
1,141.0,33.5
2,141.4,33.9
3,141.9,34.1
4,142.3,34.6
5,142.6,34.8
6,143.2,35.4
7,143.5,35.5
8,144.1,36.2
9,144.4,36.3
10,144.9,36.9
11,145.3,37.2
12,145.8,37.6
`,
    },
    script: `library(ggplot2)
meus <- read.csv("dados/crescimento.csv")
summary(meus)
ggplot(meus, aes(x = altura_cm, y = massa_kg)) + geom_point() +
  labs(title = "Altura e massa em um ano", x = "Altura (cm)", y = "Massa (kg)")
cor.test(meus$altura_cm, meus$massa_kg)
`,
    textos: {
      'interpretacao.md': `# O que os meus dados dizem

Medi a minha altura e a minha massa no primeiro dia de cada mês, durante um ano. A altura foi de
141 para quase 146 centímetros, e a massa de 33,5 para 37,6 quilos. O resumo mostra que a mediana da
altura ficou em 143.35 centímetros, bem perto da média, porque não houve nenhum mês fora do normal.

A correlação entre altura e massa é muito alta, perto de 1, e o valor-p é minúsculo. Isso quer dizer
que, nesses doze meses, quando uma subiu a outra também subiu. Não quer dizer que crescer em altura
causa ganhar massa: as duas acompanham uma terceira coisa, que é o tempo passando enquanto eu cresço.
Com só doze medidas, de uma pessoa só, também não dá para dizer nada sobre os outros desbravadores.
`,
    },
  },
};
