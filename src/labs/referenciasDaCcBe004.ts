import { codigo, texto, type CelulaDoCaderno } from './cadernoDeAnalise';
import type { LicaoDaCcBe004 } from './metasDaCcBe004';

/**
 * O que se acrescenta ao caderno de partida de cada lição para fechar todas as
 * tarefas dela — a solução de referência.
 *
 * Mora fora do teste porque duas travas a leem: a do motor, que roda as
 * células no pandas de verdade, e a que clica, que as digita na tela. Escrita
 * duas vezes, divergiria no primeiro ajuste.
 */
export const REFERENCIAS_DA_CC_BE004: Record<LicaoDaCcBe004, () => CelulaDoCaderno[]> = {
  'primeiro-olhar': () => [
    codigo('municipios = pd.read_csv("dados/municipios.csv")\nmunicipios.shape'),
    codigo('municipios.dtypes'),
    codigo('municipios["uf"].value_counts()'),
  ],
  'consulta-sql': () => [
    codigo(
      'consulta = """\nSELECT u.sigla, p.ano, p.pib_mil_reais\nFROM pib_uf p JOIN uf u ON u.codigo = p.uf\n'
      + 'WHERE p.ano = 2023\nORDER BY p.pib_mil_reais DESC\n"""\npib = pd.read_sql_query(consulta, banco)\npib.shape',
    ),
    codigo('pib.dtypes'),
    codigo('municipios.isna().sum()'),
  ],
  combinar: () => [
    codigo('brasil = municipios.merge(censo, on="codigo", how="left")\nbrasil.shape'),
    codigo('brasil[brasil["populacao"].isna()]'),
  ],
  filtrar: () => [
    codigo('goias = brasil[brasil["uf"] == "GO"]\ngoias = goias.sort_values("populacao", ascending=False)\ngoias = goias[["nome", "populacao"]]'),
    codigo('goias.head(10)'),
  ],
  ausentes: () => [
    codigo('brasil.isna().sum()'),
    codigo('brasil = brasil.dropna(subset=["populacao"])\nbrasil.shape'),
    texto(
      'Boa Esperança do Norte foi criado depois do Censo de 2022, por isso ninguém contou a população '
      + 'nem a área dele. Tirei a linha da análise porque preencher com a média inventaria uma cidade '
      + 'que o Censo nunca contou, e um município só não muda as contas do Brasil.',
    ),
  ],
  agrupar: () => [
    codigo('brasil.groupby("regiao")["populacao"].sum()'),
    codigo('regioes = brasil.groupby("regiao")["populacao"].agg(["mean", "median"])\nregioes'),
    codigo(
      'q1 = brasil["populacao"].quantile(0.25)\nq3 = brasil["populacao"].quantile(0.75)\n'
      + 'limite = q3 + 1.5 * (q3 - q1)\natipicos = brasil[brasil["populacao"] > limite]\natipicos.shape',
    ),
    texto(
      'No Sudeste a média passa de 50 mil e a mediana fica perto de 11 mil, porque São Paulo, o Rio e as '
      + 'outras cidades enormes puxam a soma para cima. A mediana olha só o município do meio da fila, '
      + 'então não liga para o tamanho de quem está na ponta.',
    ),
  ],
  graficos: () => [
    codigo(
      'por_regiao = brasil.groupby("regiao")["populacao"].sum()\n'
      + 'por_regiao.plot.bar(title="População por região", xlabel="região", ylabel="habitantes");',
    ),
    codigo(
      'go = pib_uf[pib_uf["sigla"] == "GO"]\n'
      + 'go.plot.line(x="ano", y="pib_mil_reais", title="PIB de Goiás", xlabel="ano", ylabel="mil reais");',
    ),
    codigo('brasil.plot.scatter(x="area_km2", y="populacao", title="Área e população", xlabel="área (km²)", ylabel="habitantes");'),
  ],
  'grafico-que-engana': () => [
    codigo('ax = medianas.plot.bar(title="Mediana da população dos municípios", xlabel="região", ylabel="habitantes")\nax.set_ylim(0, 16000);'),
    texto(
      'O gráfico do jornal começava o eixo em 7.000 habitantes, então a coluna do Sul ficava quase sem altura '
      + 'e parecia muito menor que a do Norte. Com o eixo começando no zero, a altura passa a ser proporcional '
      + 'ao número, e dá para ver que a mediana do Norte é só o dobro da do Sul.',
    ),
  ],
  analise: () => [
    codigo('import pandas as pd\n\nmunicipios = pd.read_csv("dados/municipios.csv")\ncenso = pd.read_csv("dados/censo2022.csv")\n'
      + 'pib = pd.read_csv("dados/pib_municipios.csv")\npib = pib[pib["ano"] == 2022]'),
    codigo('brasil = municipios.merge(censo, on="codigo").merge(pib, on="codigo")\n'
      + 'brasil["pib_per_capita"] = brasil["pib_mil_reais"] * 1000 / brasil["populacao"]\nbrasil.shape'),
    codigo('brasil.plot.scatter(x="populacao", y="pib_per_capita", logx=True, title="Tamanho e riqueza", '
      + 'xlabel="habitantes (escala log)", ylabel="PIB por habitante (R$)");'),
    codigo('brasil.groupby("regiao")["pib_per_capita"].median().plot.bar(title="PIB por habitante, mediana", '
      + 'xlabel="região", ylabel="R$");'),
    codigo('brasil[["populacao", "pib_per_capita"]].corr(method="spearman")'),
  ],
};

/**
 * A proposta e o relatório da lição 9, que vão nas células de texto da
 * partida. A pergunta é a que o examinador aprova.
 */
export const RELATORIO_DE_REFERENCIA = {
  pergunta: '# Pergunta\n\nOs municípios mais populosos são também os mais ricos por habitante?',
  dados: '## Dados\n\nmunicipios.csv, censo2022.csv e pib_municipios.csv, do IBGE.',
  metodo: '## Método\n\nJuntei a lista de municípios com o Censo 2022 e com o PIB de 2022 pelo código do IBGE, '
    + 'deixando de fora o município que não tem Censo. Calculei o PIB por habitante dividindo o PIB pela '
    + 'população, desenhei a população contra o PIB por habitante e calculei a correlação de Spearman, que '
    + 'compara as posições e não liga para os valores extremos.',
  conclusao: '## Conclusão\n\nNão: a correlação entre o tamanho do município e o PIB por habitante é quase zero, e no '
    + 'gráfico há municípios pequenos muito ricos e grandes no meio da fila. A diferença maior está entre as '
    + 'regiões, e não entre tamanhos. Estes dados não dizem por quê: o PIB por habitante não mostra como a '
    + 'riqueza se divide entre as pessoas.',
};
