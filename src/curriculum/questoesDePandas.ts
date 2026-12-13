import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-BE004 Pandas.
 *
 * ── O que elas medem ──────────────────────────────────────────────────────
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é a conta que sai sem
 * erro e está errada — a linha que sumiu na junção, o NaN que a média pulou,
 * o eixo que não começa no zero —, e as questões partem desses casos, com a
 * cantina dos exemplos e o clube.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_PANDAS: Record<string, Question[]> = {
  /* ── Módulo 1 — O primeiro olhar ── */
  'm1-teoria': [
    {
      id: 'BE4-M1-Q1', type: 'multiple_choice',
      prompt: 'Numa tabela de vendas da cantina, o que é cada linha?',
      data: { options: [
        { id: 'a', text: 'Uma venda que foi observada.', correct: true },
        { id: 'b', text: 'Uma característica das vendas.', porque: 'A característica, como o preço ou o dia, é a coluna. A linha é a coisa observada.' },
        { id: 'c', text: 'O total vendido no dia.', porque: 'O total é uma conta feita sobre as linhas, e não uma delas.' },
        { id: 'd', text: 'O nome de uma coluna.', porque: 'Os nomes das colunas ficam no cabeçalho, a primeira linha do CSV.' },
      ]},
      explanation: 'Num conjunto de dados cada linha é uma observação, e cada coluna é uma característica dela.',
    },
    {
      id: 'BE4-M1-Q2', type: 'matching',
      prompt: 'Ligue cada coisa ao que ela é no pandas.',
      data: { pairs: [
        { left: 'DataFrame', right: 'A tabela inteira, com linhas e colunas' },
        { left: 'Série', right: 'Uma coluna sozinha, com o índice' },
        { left: 'índice', right: 'Os rótulos das linhas, à esquerda' },
        { left: 'dtype', right: 'O tipo dos valores de uma coluna' },
      ]},
      explanation: 'O DataFrame é feito de Séries, uma por coluna, todas com o mesmo índice.',
    },
    {
      id: 'BE4-M1-Q3', type: 'scenario',
      prompt: 'A coluna quantidade devia ter só números inteiros, e o dtypes mostrou float64. O que isso sugere?',
      data: { scenarios: [
        { id: 'a', text: 'Que falta algum valor na coluna.', correct: true },
        { id: 'b', text: 'Que alguém vendeu meio pastel.', porque: 'Pode ser, mas a causa mais comum é outra: o NaN que marca o ausente só existe entre os números com vírgula.' },
        { id: 'c', text: 'Que o CSV foi lido errado pelo pandas.', porque: 'A leitura deu certo. O pandas trocou o tipo para conseguir guardar o valor que falta.' },
        { id: 'd', text: 'Que a coluna é de texto.', porque: 'Texto aparece como str, e não como float64.' },
      ]},
      explanation: 'Uma coluna inteira com um buraco vira float64, porque o NaN é um número com vírgula. É pista de ausente.',
    },
    {
      id: 'BE4-M1-Q4', type: 'multiple_choice',
      prompt: 'O que vendas.shape devolve para uma tabela de 8 vendas com 4 colunas?',
      data: { options: [
        { id: 'a', text: '(8, 4)', correct: true },
        { id: 'b', text: '(4, 8)', porque: 'O shape diz primeiro as linhas, depois as colunas.' },
        { id: 'c', text: '32', porque: 'O shape não multiplica: ele devolve o par de dimensões.' },
        { id: 'd', text: 'As 8 primeiras linhas', porque: 'Quem mostra as primeiras linhas é o head().' },
      ]},
      explanation: 'shape é o par (linhas, colunas). É a primeira coisa a olhar numa tabela nova.',
    },
    {
      id: 'BE4-M1-Q5', type: 'true_false',
      prompt: 'Depois de vendas = pd.read_csv("cantina.csv"), a célula seguinte do caderno pode usar vendas sem ler o arquivo de novo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'As variáveis de uma célula ficam no núcleo e valem nas seguintes, até alguém reiniciá-lo.' },
      ]},
      explanation: 'O caderno guarda as variáveis entre as células. É por isso que a ordem em que elas rodaram importa.',
    },
    {
      id: 'BE4-M1-Q6', type: 'scenario',
      prompt: 'O Davi escreveu vendas["dia"].value_counts(). O que aparece?',
      data: { scenarios: [
        { id: 'a', text: 'Quantas linhas tem cada dia.', correct: true },
        { id: 'b', text: 'A soma das quantidades por dia.', porque: 'value_counts conta linhas, sem olhar a quantidade. Somar por dia é trabalho do groupby.' },
        { id: 'c', text: 'Os dias em ordem alfabética.', porque: 'A saída vem do mais comum para o menos comum, com a contagem ao lado.' },
        { id: 'd', text: 'A tabela inteira, ordenada por dia.', porque: 'vendas["dia"] já é só uma coluna, uma Série. A tabela não aparece.' },
      ]},
      explanation: 'value_counts conta quantas vezes cada valor aparece na Série.',
    },
    {
      id: 'BE4-M1-Q7', type: 'true_false',
      prompt: 'Num CSV, a primeira linha costuma trazer os nomes das colunas.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O cabeçalho com os nomes das colunas é a primeira linha, e o read_csv o usa sozinho.' },
      ]},
      explanation: 'O read_csv lê a primeira linha como os nomes das colunas, a menos que se diga o contrário.',
    },
  ],

  /* ── Módulo 2 — O dado que vem de um banco ── */
  'm2-teoria': [
    {
      id: 'BE4-M2-Q1', type: 'multiple_choice',
      prompt: 'O que pd.read_sql_query(consulta, banco) devolve?',
      data: { options: [
        { id: 'a', text: 'Um DataFrame com o resultado.', correct: true },
        { id: 'b', text: 'O texto da consulta, conferido.', porque: 'A consulta roda no banco, e o que volta é o resultado dela, numa tabela.' },
        { id: 'c', text: 'O banco inteiro, com todas as tabelas.', porque: 'Volta só o que a consulta pediu, com as colunas do SELECT.' },
        { id: 'd', text: 'Uma lista de tuplas, como o fetchall.', porque: 'O fetchall do sqlite3 devolve tuplas. O pandas monta o DataFrame.' },
      ]},
      explanation: 'read_sql_query roda a consulta na conexão e entrega o resultado como DataFrame.',
    },
    {
      id: 'BE4-M2-Q2', type: 'scenario',
      prompt: 'A tabela de PIB tem 22 anos de cada uma das 27 UFs. A Ana quer só 2023. Onde ela pode filtrar?',
      data: { scenarios: [
        { id: 'a', text: 'No SQL ou no pandas, tanto faz o resultado.', correct: true },
        { id: 'b', text: 'Só no pandas, depois de trazer tudo.', porque: 'O WHERE do SQL filtra antes de o dado chegar, e o resultado é o mesmo.' },
        { id: 'c', text: 'Só no SQL, porque o pandas não filtra ano.', porque: 'O pandas filtra qualquer coluna com uma condição entre colchetes.' },
        { id: 'd', text: 'Em nenhum dos dois: precisa de outro banco.', porque: 'O ano é uma coluna da tabela, e qualquer um dos dois filtra por ela.' },
      ]},
      explanation: 'O WHERE filtra no banco; a condição entre colchetes filtra no pandas. Com tabela grande, filtrar no banco traz menos dado.',
    },
    {
      id: 'BE4-M2-Q3', type: 'multiple_choice',
      prompt: 'O que vendas.isna().sum() mostra?',
      data: { options: [
        { id: 'a', text: 'Quantos valores faltam em cada coluna.', correct: true },
        { id: 'b', text: 'A soma de cada coluna, sem os ausentes.', porque: 'A soma é dos True do isna, e não dos valores. O resultado é uma contagem de ausentes.' },
        { id: 'c', text: 'As linhas que têm algum ausente.', porque: 'O sum junta tudo por coluna: não sobra linha nenhuma para mostrar.' },
        { id: 'd', text: 'Quantos valores existem em cada coluna.', porque: 'É o contrário: o isna marca o que falta, e é isso que se conta.' },
      ]},
      explanation: 'isna marca True onde falta valor, e somar conta os True de cada coluna.',
    },
    {
      id: 'BE4-M2-Q4', type: 'true_false',
      prompt: 'Para levar o resultado de uma consulta SQL para o pandas, é preciso salvar um CSV antes.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O read_sql_query lê direto da conexão, sem arquivo no meio.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Com a conexão do sqlite3, o pandas recebe o resultado da consulta sem passar por arquivo nenhum.',
    },
    {
      id: 'BE4-M2-Q5', type: 'scenario',
      prompt: 'A consulta SELECT u.sigla, p.pib FROM pib_uf p JOIN uf u ON u.codigo = p.uf WHERE p.ano = 2023 trouxe 27 linhas. O que o JOIN fez?',
      data: { scenarios: [
        { id: 'a', text: 'Trouxe a sigla da tabela uf para cada PIB.', correct: true },
        { id: 'b', text: 'Somou o PIB de todos os anos de cada UF.', porque: 'O JOIN liga linhas; somar seria o SUM. E o WHERE deixou só um ano.' },
        { id: 'c', text: 'Apagou as UFs sem PIB do banco.', porque: 'Uma consulta lê, não apaga nada.' },
        { id: 'd', text: 'Ordenou as UFs pela sigla.', porque: 'Ordenar seria o ORDER BY, que a consulta não tem.' },
      ]},
      explanation: 'O JOIN liga cada linha de pib_uf à linha de uf com o mesmo código, e traz as colunas das duas.',
    },
    {
      id: 'BE4-M2-Q6', type: 'scenario',
      prompt: 'O isna().sum() da tabela de municípios deu 1 na coluna microrregiao e 0 nas outras. O que se sabe agora?',
      data: { scenarios: [
        { id: 'a', text: 'Que um município está sem microrregião.', correct: true },
        { id: 'b', text: 'Que a tabela tem uma linha a menos.', porque: 'A linha está lá; o que falta é um valor numa coluna dela.' },
        { id: 'c', text: 'Que a microrregião vale 1 em algum lugar.', porque: 'O 1 é a contagem de ausentes, e não um valor da coluna.' },
        { id: 'd', text: 'Que o arquivo foi lido com erro.', porque: 'Dado real tem buracos. A leitura deu certo e mostrou um.' },
      ]},
      explanation: 'A contagem diz onde estão os buracos. Descobrir por que o valor falta é o passo seguinte.',
    },
    {
      id: 'BE4-M2-Q7', type: 'true_false',
      prompt: 'Uma coluna de texto com um valor ausente vira float64 no pandas.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Só a coluna de números inteiros muda de tipo. A de texto continua texto, com o ausente marcado.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O float64 aparece quando uma coluna de inteiros ganha um NaN. A coluna de texto guarda o ausente sem mudar de tipo.',
    },
  ],

  /* ── Módulo 3 — Combinar ── */
  'm3-teoria': [
    {
      id: 'BE4-M3-Q1', type: 'multiple_choice',
      prompt: 'O que faz uma boa chave para juntar duas tabelas?',
      data: { options: [
        { id: 'a', text: 'Existir nas duas, igual, sem se repetir.', correct: true },
        { id: 'b', text: 'Ser a primeira coluna das duas.', porque: 'A posição não importa: o merge procura a coluna pelo nome.' },
        { id: 'c', text: 'Ser um texto, como o nome.', porque: 'Nome se escreve de vários jeitos e se repete. Código costuma ser melhor chave.' },
        { id: 'd', text: 'Ter os maiores números de todas as colunas.', porque: 'O tamanho do valor não faz uma chave boa: o que importa é identificar sem dúvida.' },
      ]},
      explanation: 'A chave identifica cada linha sem dúvida, e é escrita igual nas duas tabelas.',
    },
    {
      id: 'BE4-M3-Q2', type: 'scenario',
      prompt: 'A Bia juntou a lista de municípios com o Censo pelo nome e o shape deu (0, 9). O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Os nomes estão escritos de jeitos diferentes.', correct: true },
        { id: 'b', text: 'O Censo não tem nenhum município.', porque: 'O Censo tem as linhas; elas só não acharam par pelo nome.' },
        { id: 'c', text: 'O merge precisa de how="left" para funcionar.', porque: 'Com how="left" as linhas ficariam, mas sem par: a junção pelo nome continuaria errada.' },
        { id: 'd', text: 'Juntar pelo nome sempre dá zero.', porque: 'Daria certo se os nomes fossem escritos igual e não se repetissem. Aqui não são.' },
      ]},
      explanation: 'Se o Censo escreve "Ariquemes - RO" e a lista escreve "Ariquemes", nenhum nome acha o seu par.',
    },
    {
      id: 'BE4-M3-Q3', type: 'multiple_choice',
      prompt: 'O merge sem o parâmetro how fica com quais linhas?',
      data: { options: [
        { id: 'a', text: 'Só as que têm par dos dois lados.', correct: true },
        { id: 'b', text: 'Todas as da tabela da esquerda.', porque: 'Isso é o how="left". O de fábrica é o interno.' },
        { id: 'c', text: 'Todas as linhas das duas tabelas.', porque: 'Isso seria o how="outer", que também não é o de fábrica.' },
        { id: 'd', text: 'Só as que não têm par.', porque: 'É o contrário: quem não tem par some.' },
      ]},
      explanation: 'O merge de fábrica é interno: quem não acha par some, sem aviso.',
    },
    {
      id: 'BE4-M3-Q4', type: 'scenario',
      prompt: 'A lista tem 5.571 municípios. Depois do merge com o Censo, o shape deu 5.570 linhas. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Procurar quem ficou de fora.', correct: true },
        { id: 'b', text: 'Nada: uma linha não faz diferença.', porque: 'Antes de decidir se faz diferença, é preciso saber quem é e por que sumiu.' },
        { id: 'c', text: 'Ler o arquivo de novo.', porque: 'O arquivo foi lido certo. A linha sumiu na junção, por não ter par.' },
        { id: 'd', text: 'Trocar o merge por uma soma.', porque: 'Somar não junta tabelas. O que falta é descobrir a linha sem par.' },
      ]},
      explanation: 'Conferir o número de linhas antes e depois é o que pega a linha que a junção perdeu calada.',
    },
    {
      id: 'BE4-M3-Q5', type: 'true_false',
      prompt: 'Com how="left", a linha da esquerda sem par fica no resultado, com as colunas da direita em branco.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É para isso que o how="left" existe: guardar toda linha da esquerda, com NaN onde falta o par.' },
      ]},
      explanation: 'O how="left" não perde ninguém, e o NaN mostra quem não achou par.',
    },
    {
      id: 'BE4-M3-Q6', type: 'scenario',
      prompt: 'A coluna se chama lanche numa tabela e nome na outra. Como juntar?',
      data: { scenarios: [
        { id: 'a', text: 'left_on="lanche", right_on="nome"', correct: true },
        { id: 'b', text: 'on="lanche"', porque: 'O on exige o mesmo nome nas duas tabelas, e a da direita não tem lanche.' },
        { id: 'c', text: 'Não dá: os nomes precisam ser iguais.', porque: 'O left_on e o right_on existem para isso.' },
        { id: 'd', text: 'how="left"', porque: 'O how diz quem fica, e não por qual coluna juntar.' },
      ]},
      explanation: 'left_on diz a coluna da tabela da esquerda, e right_on a da direita.',
    },
    {
      id: 'BE4-M3-Q7', type: 'scenario',
      prompt: 'No Brasil há dezenas de nomes de município repetidos em estados diferentes. Juntar pelo nome faria o quê?',
      data: { scenarios: [
        { id: 'a', text: 'Ligaria cidades de estados diferentes.', correct: true },
        { id: 'b', text: 'Daria erro na hora de juntar.', porque: 'O merge não reclama de chave repetida: ele junta todas as combinações, calado.' },
        { id: 'c', text: 'Juntaria só a primeira de cada nome.', porque: 'O merge junta todas as combinações com o mesmo nome, e não só a primeira.' },
        { id: 'd', text: 'Nada, porque o pandas usa o índice.', porque: 'Com on="nome", quem decide o par é o nome, e não o índice.' },
      ]},
      explanation: 'Chave que se repete junta linhas que não têm nada a ver. O código do IBGE não se repete.',
    },
  ],

  /* ── Módulo 4 — Filtrar, ordenar e selecionar ── */
  'm4-teoria': [
    {
      id: 'BE4-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é vendas["dia"] == "domingo", sozinho?',
      data: { options: [
        { id: 'a', text: 'Uma Série de True e False.', correct: true },
        { id: 'b', text: 'As linhas de domingo.', porque: 'As linhas só aparecem quando a condição vai entre colchetes: vendas[condição].' },
        { id: 'c', text: 'Uma única resposta True.', porque: 'A comparação é feita linha por linha, e devolve uma resposta para cada uma.' },
        { id: 'd', text: 'Um erro: falta o filtro.', porque: 'A comparação funciona sozinha. Ela só não filtra nada ainda.' },
      ]},
      explanation: 'A comparação devolve uma Série de True e False, uma por linha. Entre colchetes, ela filtra.',
    },
    {
      id: 'BE4-M4-Q2', type: 'scenario',
      prompt: 'O Léo filtrou as vendas de domingo e o índice ficou 4, 5, 6, 7. Por que não 0, 1, 2, 3?',
      data: { scenarios: [
        { id: 'a', text: 'O filtro guarda o índice de onde a linha veio.', correct: true },
        { id: 'b', text: 'O filtro apagou as quatro primeiras linhas do arquivo.', porque: 'O filtro devolve uma tabela nova. A original e o arquivo continuam iguais.' },
        { id: 'c', text: 'Faltou ordenar antes.', porque: 'Ordenar também guarda o índice. A numeração vem da tabela original.' },
        { id: 'd', text: 'É um erro do pandas.', porque: 'É de propósito: o índice diz de onde cada linha veio.' },
      ]},
      explanation: 'Filtrar não renumera as linhas. O índice continua apontando para a linha original.',
    },
    {
      id: 'BE4-M4-Q3', type: 'multiple_choice',
      prompt: 'Como ordenar os municípios do mais populoso para o menos populoso?',
      data: { options: [
        { id: 'a', text: 'sort_values("populacao", ascending=False)', correct: true },
        { id: 'b', text: 'sort_values("populacao")', porque: 'De fábrica a ordem é do menor para o maior.' },
        { id: 'c', text: 'value_counts("populacao", ascending=False)', porque: 'value_counts conta repetições, e não ordena linhas.' },
        { id: 'd', text: 'head("populacao")', porque: 'head mostra as primeiras linhas, na ordem em que estão.' },
      ]},
      explanation: 'ascending=False inverte a ordem: do maior para o menor.',
    },
    {
      id: 'BE4-M4-Q4', type: 'true_false',
      prompt: 'vendas.sort_values("preco") muda a ordem da tabela vendas, mesmo sem guardar o resultado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'sort_values devolve uma tabela nova. Para guardar a ordem, é preciso vendas = vendas.sort_values(…).' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'As operações do pandas devolvem uma tabela nova, e a original fica como estava.',
    },
    {
      id: 'BE4-M4-Q5', type: 'multiple_choice',
      prompt: 'Qual destas linhas devolve um DataFrame com duas colunas?',
      data: { options: [
        { id: 'a', text: 'vendas[["lanche", "preco"]]', correct: true },
        { id: 'b', text: 'vendas["lanche", "preco"]', porque: 'Sem a lista, o pandas procura uma única coluna com esse nome duplo, e dá erro.' },
        { id: 'c', text: 'vendas["lanche"]["preco"]', porque: 'vendas["lanche"] já é uma Série de lanches, e ela não tem preço.' },
        { id: 'd', text: 'vendas("lanche", "preco")', porque: 'O DataFrame não é chamado com parênteses. Colunas se escolhem com colchetes.' },
      ]},
      explanation: 'Os colchetes de fora selecionam; os de dentro formam a lista de colunas.',
    },
    {
      id: 'BE4-M4-Q6', type: 'scenario',
      prompt: 'O filtro vendas[vendas["dia"] == "domingo" & vendas["preco"] > 4] deu erro. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Parênteses em volta de cada condição.', correct: true },
        { id: 'b', text: 'Trocar o & por and.', porque: 'O and não funciona com Séries. O & está certo; faltam os parênteses.' },
        { id: 'c', text: 'Ordenar antes de filtrar.', porque: 'A ordem não muda nada no filtro. O problema é a precedência do &.' },
        { id: 'd', text: 'Filtrar uma condição por vez, sempre.', porque: 'Dá para juntar as duas: basta pôr cada uma entre parênteses.' },
      ]},
      explanation: 'O & é calculado antes do == e do >. Com parênteses, cada comparação é feita primeiro.',
    },
    {
      id: 'BE4-M4-Q7', type: 'ordering',
      prompt: 'Ordene os passos para mostrar os 3 lanches mais vendidos de domingo, com o nome e a quantidade.',
      data: { items: [
        { id: 'a', text: 'Filtrar as linhas de domingo', order: 1 },
        { id: 'b', text: 'Ordenar pela quantidade, do maior para o menor', order: 2 },
        { id: 'c', text: 'Selecionar as colunas lanche e quantidade', order: 3 },
        { id: 'd', text: 'Mostrar as três primeiras linhas com head(3)', order: 4 },
      ]},
      explanation: 'Cada passo devolve uma tabela para o seguinte. Ordenar antes do head é o que faz os três primeiros serem os maiores.',
    },
  ],

  /* ── Módulo 5 — Os dados ausentes ── */
  'm5-teoria': [
    {
      id: 'BE4-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é um dado ausente?',
      data: { options: [
        { id: 'a', text: 'Um valor que devia existir e não existe.', correct: true },
        { id: 'b', text: 'Um valor igual a zero.', porque: 'Zero é uma informação. Ausente é a falta dela.' },
        { id: 'c', text: 'Um valor muito diferente dos outros.', porque: 'Esse é o dado atípico. O ausente nem tem valor.' },
        { id: 'd', text: 'Uma coluna que ninguém usa em nenhuma conta.', porque: 'A coluna existe e tem valores. Ausente é um valor que falta numa linha.' },
      ]},
      explanation: 'O pandas marca o dado ausente como NaN, e as contas o pulam sem avisar.',
    },
    {
      id: 'BE4-M5-Q2', type: 'scenario',
      prompt: 'A quantidade de pipoca de sábado não foi anotada. A Ana preencheu com 0. O que muda na média do sábado?',
      data: { scenarios: [
        { id: 'a', text: 'Ela cai, porque um zero entrou na conta.', correct: true },
        { id: 'b', text: 'Nada, porque o zero não soma nada à conta.', porque: 'O zero não soma, mas conta mais uma linha na divisão, e a média cai.' },
        { id: 'c', text: 'Ela sobe, porque há mais uma linha.', porque: 'Mais uma linha com zero divide a mesma soma por mais, e a média cai.' },
        { id: 'd', text: 'A média dá erro com o zero.', porque: 'O zero é um número como outro qualquer. A conta sai, só que diferente.' },
      ]},
      explanation: 'Preencher com zero afirma que não se vendeu nada. Não é a mesma coisa que não ter anotado.',
    },
    {
      id: 'BE4-M5-Q3', type: 'true_false',
      prompt: 'A média do pandas, sem nenhum cuidado extra, pula os valores NaN.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'As contas do pandas pulam o NaN sozinhas, e por isso o ausente passa despercebido.' },
      ]},
      explanation: 'A conta sai sobre menos linhas, e ninguém vê. É por isso que se contam os ausentes antes.',
    },
    {
      id: 'BE4-M5-Q4', type: 'scenario',
      prompt: 'Um município foi criado depois do Censo e ficou sem população. Qual estratégia faz mais sentido?',
      data: { scenarios: [
        { id: 'a', text: 'Tirar a linha e escrever por quê.', correct: true },
        { id: 'b', text: 'Preencher com a média do Brasil.', porque: 'Seria inventar uma população que ninguém contou, e ela entraria nas contas como se fosse medida.' },
        { id: 'c', text: 'Preencher com zero.', porque: 'Zero afirma que ninguém mora lá, o que é falso.' },
        { id: 'd', text: 'Apagar a coluna de população.', porque: 'A coluna é a pergunta inteira. Falta o valor de uma linha só.' },
      ]},
      explanation: 'Um município entre milhares, ausente por um motivo conhecido: tirar a linha não distorce nada, e a justificativa diz isso.',
    },
    {
      id: 'BE4-M5-Q5', type: 'multiple_choice',
      prompt: 'O que vendas.dropna(subset=["quantidade"]) faz?',
      data: { options: [
        { id: 'a', text: 'Tira as linhas sem quantidade.', correct: true },
        { id: 'b', text: 'Tira a coluna quantidade.', porque: 'O dropna com subset tira linhas, olhando só a coluna dita.' },
        { id: 'c', text: 'Troca o NaN da quantidade por zero.', porque: 'Trocar por um valor é o fillna.' },
        { id: 'd', text: 'Tira as linhas com qualquer ausente.', porque: 'Com subset, só o ausente da quantidade conta. Sem ele, qualquer coluna contaria.' },
      ]},
      explanation: 'O subset diz quais colunas olhar. Sem ele, uma microrregião em branco tiraria a linha também.',
    },
    {
      id: 'BE4-M5-Q6', type: 'scenario',
      prompt: 'Num formulário, a coluna "observação" veio em branco para quem não tinha nada a dizer. Qual estratégia serve?',
      data: { scenarios: [
        { id: 'a', text: 'Preencher com "nenhuma".', correct: true },
        { id: 'b', text: 'Tirar todas essas linhas.', porque: 'Seria jogar fora pessoas inteiras porque não tinham observação, que é informação válida.' },
        { id: 'c', text: 'Preencher com a observação mais comum.', porque: 'Seria atribuir a alguém uma observação que ele não fez.' },
        { id: 'd', text: 'Preencher com zero.', porque: 'A coluna é de texto, e zero não diz nada sobre uma observação.' },
      ]},
      explanation: 'Quando se sabe o que o branco quer dizer, preencher com esse valor é registrar o que se sabe.',
    },
    {
      id: 'BE4-M5-Q7', type: 'true_false',
      prompt: 'Tirar a linha com ausente dispensa explicar isso no relatório, porque a linha não está mais lá.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'É justamente por não estar mais lá que quem lê precisa saber que ela existiu e por que saiu.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Toda estratégia para o ausente muda o resultado, e quem lê a análise precisa saber qual foi.',
    },
  ],

  /* ── Módulo 6 — Agrupar ── */
  'm6-teoria': [
    {
      id: 'BE4-M6-Q1', type: 'multiple_choice',
      prompt: 'O que é agregar dados?',
      data: { options: [
        { id: 'a', text: 'Resumir muitos valores num só.', correct: true },
        { id: 'b', text: 'Juntar duas tabelas pela chave.', porque: 'Isso é combinar, com o merge.' },
        { id: 'c', text: 'Acrescentar linhas novas.', porque: 'Agregar diminui o número de linhas: muitas viram uma.' },
        { id: 'd', text: 'Filtrar as linhas de um grupo.', porque: 'Filtrar escolhe linhas. Agregar faz uma conta sobre elas.' },
      ]},
      explanation: 'Soma, média, contagem e mediana são agregações: cada uma resume muitas linhas num número.',
    },
    {
      id: 'BE4-M6-Q2', type: 'scenario',
      prompt: 'O Davi escreveu vendas.groupby("dia")["quantidade"].sum(). Quantas linhas tem o resultado, com sábado e domingo nos dados?',
      data: { scenarios: [
        { id: 'a', text: 'Duas, uma por dia.', correct: true },
        { id: 'b', text: 'Oito, uma por venda.', porque: 'O groupby junta as vendas de cada dia: as oito viram duas.' },
        { id: 'c', text: 'Uma, com o total geral.', porque: 'O total geral seria sem o groupby. Com ele, sai um total por grupo.' },
        { id: 'd', text: 'Quatro, uma por lanche.', porque: 'O grupo é o dia, e não o lanche.' },
      ]},
      explanation: 'O resultado tem uma linha por grupo, com o grupo no índice.',
    },
    {
      id: 'BE4-M6-Q3', type: 'multiple_choice',
      prompt: 'O que é a mediana de uma coluna?',
      data: { options: [
        { id: 'a', text: 'O valor do meio, com tudo em ordem.', correct: true },
        { id: 'b', text: 'A soma de todos dividida pela quantidade.', porque: 'Essa é a média.' },
        { id: 'c', text: 'O valor que mais aparece.', porque: 'Esse é a moda.' },
        { id: 'd', text: 'A metade do maior valor.', porque: 'A mediana depende da posição dos valores em ordem, e não do maior.' },
      ]},
      explanation: 'Com os valores em ordem, a mediana é o do meio. Metade fica abaixo dela e metade acima.',
    },
    {
      id: 'BE4-M6-Q4', type: 'scenario',
      prompt: 'Domingo a média das quantidades passou de 60 e a mediana ficou em 37. O que explica a diferença?',
      data: { scenarios: [
        { id: 'a', text: 'Um valor atípico puxando a média.', correct: true },
        { id: 'b', text: 'Um erro na conta da mediana.', porque: 'As duas contas estão certas. Elas respondem a coisas diferentes.' },
        { id: 'c', text: 'Faltam vendas no domingo.', porque: 'Faltar venda mudaria as duas. Aqui uma venda enorme mexe muito numa e pouco na outra.' },
        { id: 'd', text: 'A média só conta os números inteiros.', porque: 'A média conta todos os valores. É o tamanho de um deles que a puxa.' },
      ]},
      explanation: 'Os 150 bolos puxam a média para cima, e quase não mexem no valor do meio.',
    },
    {
      id: 'BE4-M6-Q5', type: 'true_false',
      prompt: 'Um dado atípico é sempre um erro de digitação, e deve ser apagado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Pode ser verdade, como uma encomenda grande. Quem decide se é erro é quem conhece o dado.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A regra dos quartis aponta o atípico; ela não diz se ele é erro.',
    },
    {
      id: 'BE4-M6-Q6', type: 'multiple_choice',
      prompt: 'Na regra dos quartis, o que fica acima de q3 + 1.5 * (q3 - q1)?',
      data: { options: [
        { id: 'a', text: 'Os valores atípicos de cima.', correct: true },
        { id: 'b', text: 'Os ausentes.', porque: 'O ausente nem tem valor para ficar acima de nada.' },
        { id: 'c', text: 'A metade mais alta dos dados.', porque: 'A metade mais alta começa na mediana, bem abaixo desse limite.' },
        { id: 'd', text: 'O quarto mais alto dos dados.', porque: 'O quarto mais alto começa no q3. O limite fica bem acima dele.' },
      ]},
      explanation: 'q3 - q1 mede o espalhamento do meio dos dados. Fica atípico o que passa muito além dele.',
    },
    {
      id: 'BE4-M6-Q7', type: 'scenario',
      prompt: 'A contagem do sábado deu 3, e há 4 vendas de sábado na tabela. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Uma das quantidades está em branco.', correct: true },
        { id: 'b', text: 'O count conta só os valores diferentes.', porque: 'Contar valores diferentes é o nunique. O count conta os que existem.' },
        { id: 'c', text: 'O groupby tirou uma linha.', porque: 'O groupby separa as linhas, sem tirar nenhuma. Quem pula o ausente é a conta.' },
        { id: 'd', text: 'Uma venda é de outro dia.', porque: 'As quatro são de sábado. Uma só não tem quantidade.' },
      ]},
      explanation: 'O count conta os valores que existem: a pipoca sem anotação não entra.',
    },
  ],

  /* ── Módulo 7 — Gráficos ── */
  'm7-teoria': [
    {
      id: 'BE4-M7-Q1', type: 'matching',
      prompt: 'Ligue cada pergunta ao gráfico que a responde.',
      data: { pairs: [
        { left: 'Quanto cada lanche vendeu?', right: 'Colunas' },
        { left: 'Como a venda mudou mês a mês?', right: 'Linhas' },
        { left: 'O preço tem a ver com a quantidade?', right: 'Dispersão' },
        { left: 'Como as quantidades se espalham?', right: 'Histograma' },
      ]},
      explanation: 'O tipo sai da pergunta: comparar grupos, ver o tempo, ver uma relação, ou ver como os valores se espalham.',
    },
    {
      id: 'BE4-M7-Q2', type: 'scenario',
      prompt: 'O Léo ligou com uma linha a venda do pastel, a do suco e a do bolo. O que esse gráfico sugere de errado?',
      data: { scenarios: [
        { id: 'a', text: 'Que um lanche virou o seguinte.', correct: true },
        { id: 'b', text: 'Nada: linha e colunas dizem o mesmo.', porque: 'A linha liga um ponto ao seguinte, como no tempo. Entre lanches não há seguinte.' },
        { id: 'c', text: 'Que as vendas foram somadas.', porque: 'A linha não soma nada. O problema é a ligação entre coisas sem ordem.' },
        { id: 'd', text: 'Que os lanches estão em ordem de preço.', porque: 'A ordem é a das linhas da tabela, e a linha a faz parecer importante.' },
      ]},
      explanation: 'Linha é para o tempo. Entre categorias sem ordem, colunas lado a lado.',
    },
    {
      id: 'BE4-M7-Q3', type: 'multiple_choice',
      prompt: 'Qual destes faz um gráfico de colunas com título e os dois eixos?',
      data: { options: [
        { id: 'a', text: 'serie.plot.bar(title="T", xlabel="X", ylabel="Y")', correct: true },
        { id: 'b', text: 'serie.plot.bar("T", "X", "Y")', porque: 'Sem os nomes dos parâmetros, o pandas não sabe que T é o título.' },
        { id: 'c', text: 'serie.plot.bar(title="T")', porque: 'Tem o título, mas os eixos ficam sem nome.' },
        { id: 'd', text: 'serie.plot.line(title="T", xlabel="X", ylabel="Y")', porque: 'Tem tudo, mas é um gráfico de linhas.' },
      ]},
      explanation: 'title, xlabel e ylabel vão como parâmetros do gráfico, cada um pelo nome.',
    },
    {
      id: 'BE4-M7-Q4', type: 'true_false',
      prompt: 'Um eixo com o nome "vendas" está bem identificado, mesmo sem dizer se é em reais ou em unidades.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Em reais e em unidades dão gráficos diferentes. Sem a unidade, quem lê escolhe a que quiser.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O nome do eixo diz o que se mede e em que unidade.',
    },
    {
      id: 'BE4-M7-Q5', type: 'scenario',
      prompt: 'A tabela tem 8 vendas e o gráfico de dispersão mostrou 7 pontos. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Uma venda não tem quantidade.', correct: true },
        { id: 'b', text: 'Dois pontos caíram um em cima do outro.', porque: 'Pode acontecer, mas aqui a pipoca de sábado não tem y e não foi desenhada.' },
        { id: 'c', text: 'O gráfico mostra só sete por padrão.', porque: 'O gráfico desenha uma linha por ponto, quantas houver.' },
        { id: 'd', text: 'O scatter pula a primeira linha.', porque: 'Não pula: o ponto que falta é o que não tem valor.' },
      ]},
      explanation: 'O gráfico, como a conta, pula o ausente sem avisar.',
    },
    {
      id: 'BE4-M7-Q6', type: 'multiple_choice',
      prompt: 'Para que serve o ponto e vírgula no fim de df.plot.bar(...); no caderno?',
      data: { options: [
        { id: 'a', text: 'Esconder o texto que o matplotlib devolve.', correct: true },
        { id: 'b', text: 'Fazer o gráfico aparecer embaixo da célula.', porque: 'O gráfico aparece com ou sem ele. O ponto e vírgula só cala o Out.' },
        { id: 'c', text: 'Terminar a linha, como no Java.', porque: 'No Python a linha termina sozinha. No caderno, o ponto e vírgula cala o último valor.' },
        { id: 'd', text: 'Salvar a figura num arquivo.', porque: 'Salvar é o savefig. O ponto e vírgula não grava nada.' },
      ]},
      explanation: 'A última expressão da célula aparece embaixo dela; o ponto e vírgula a cala, e fica só a figura.',
    },
    {
      id: 'BE4-M7-Q7', type: 'scenario',
      prompt: 'A pesquisa do clube deixava marcar mais de um esporte, e as fatias somaram 140%. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Trocar a pizza por colunas.', correct: true },
        { id: 'b', text: 'Diminuir cada fatia até somar 100%.', porque: 'Seria mudar os números para caber no desenho. O desenho é que não serve.' },
        { id: 'c', text: 'Manter a pizza, que desenha mesmo assim.', porque: 'Ela desenha, e mente: fatias de um todo que não existe.' },
        { id: 'd', text: 'Tirar quem marcou mais de um.', porque: 'Jogaria fora respostas válidas para salvar o gráfico.' },
      ]},
      explanation: 'A pizza só serve quando as partes somam o todo. Colunas comparam cada esporte sem fingir isso.',
    },
  ],

  /* ── Módulo 8 — O gráfico que engana ── */
  'm8-teoria': [
    {
      id: 'BE4-M8-Q1', type: 'multiple_choice',
      prompt: 'Por que um gráfico de colunas precisa do eixo começando no zero?',
      data: { options: [
        { id: 'a', text: 'Porque quem lê compara as alturas.', correct: true },
        { id: 'b', text: 'Porque o matplotlib exige.', porque: 'O matplotlib aceita qualquer começo. Quem precisa do zero é quem lê.' },
        { id: 'c', text: 'Para caber o título.', porque: 'O título fica fora do eixo, e não depende dele.' },
        { id: 'd', text: 'Para os números saírem inteiros.', porque: 'O começo do eixo não muda os números, só a altura das colunas.' },
      ]},
      explanation: 'Uma coluna duas vezes mais alta só é duas vezes maior se a altura começar do zero.',
    },
    {
      id: 'BE4-M8-Q2', type: 'scenario',
      prompt: 'O eixo começa em 28. A coluna de 30 está bem baixa e a de 33 está alta. O que o leitor tende a concluir?',
      data: { scenarios: [
        { id: 'a', text: 'Que a diferença é muito maior do que é.', correct: true },
        { id: 'b', text: 'Que os dois valores são quase iguais.', porque: 'É o que eles são, mas a altura das colunas diz o contrário.' },
        { id: 'c', text: 'Que o eixo começa no zero.', porque: 'Quase ninguém lê o eixo antes de olhar as colunas. É por isso que o truque funciona.' },
        { id: 'd', text: 'Que faltam dados.', porque: 'Os dados estão todos lá. O desenho é que exagera a diferença.' },
      ]},
      explanation: 'Do 28 para cima, 30 sobe 2 e 33 sobe 5: a coluna maior parece duas vezes e meia a outra.',
    },
    {
      id: 'BE4-M8-Q3', type: 'true_false',
      prompt: 'Para mostrar que um gráfico engana, basta apresentar a versão corrigida.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Quem só vê a versão corrigida não fica sabendo que havia o que corrigir. Original e corrigida vão lado a lado.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O original ao lado da corrigida, com os mesmos dados, mostra que a diferença é só a correção.',
    },
    {
      id: 'BE4-M8-Q4', type: 'scenario',
      prompt: 'Um gráfico mostra só as semanas em que a venda da cantina subiu. Qual é a armadilha?',
      data: { scenarios: [
        { id: 'a', text: 'O recorte esconde as semanas que caíram.', correct: true },
        { id: 'b', text: 'O eixo não começa no zero.', porque: 'O eixo pode estar certo. O problema é o que ficou de fora do período.' },
        { id: 'c', text: 'Faltam o título e os eixos.', porque: 'Pode ter tudo isso e enganar pelo recorte.' },
        { id: 'd', text: 'Nenhuma: se a venda subiu, ela subiu mesmo.', porque: 'Subiu naquelas semanas. Escolhidas a dedo, elas não contam a história toda.' },
      ]},
      explanation: 'A pergunta a fazer a todo gráfico é: o que ficou de fora?',
    },
    {
      id: 'BE4-M8-Q5', type: 'multiple_choice',
      prompt: 'Qual linha corrige um gráfico de colunas com o eixo cortado em 28?',
      data: { options: [
        { id: 'a', text: 'ax.set_ylim(0, 35)', correct: true },
        { id: 'b', text: 'ax.set_ylim(28, 35)', porque: 'Continua começando em 28: só aumentou o teto.' },
        { id: 'c', text: 'ax.set_xlim(0, 35)', porque: 'O xlim mexe no eixo horizontal. As alturas estão no eixo y.' },
        { id: 'd', text: 'ax.set_title("Corrigido")', porque: 'Mudar o título não muda as alturas.' },
      ]},
      explanation: 'O eixo y começando no zero faz a altura voltar a ser proporcional ao número.',
    },
    {
      id: 'BE4-M8-Q6', type: 'scenario',
      prompt: 'O gráfico da Ana mostra vendas sem dizer se são reais ou unidades. Em reais o pastel ganha; em unidades, o suco. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'A unidade no nome do eixo.', correct: true },
        { id: 'b', text: 'Começar o eixo vertical no zero.', porque: 'O eixo pode começar no zero e continuar sem dizer o que mede.' },
        { id: 'c', text: 'Mais cores nas colunas.', porque: 'Cor não diz se é real ou unidade.' },
        { id: 'd', text: 'Um gráfico de pizza.', porque: 'A pizza teria o mesmo problema: sem unidade, ninguém sabe o que se divide.' },
      ]},
      explanation: 'Sem unidade, quem lê escolhe a leitura que preferir, e as duas dão respostas diferentes.',
    },
    {
      id: 'BE4-M8-Q7', type: 'true_false',
      prompt: 'Num gráfico de linhas que mostra a temperatura ao longo do dia, o eixo y pode começar fora do zero.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Na linha quem lê olha a subida e a descida, e não a altura até o chão. O zero é regra das colunas.' },
      ]},
      explanation: 'A regra do zero vale para colunas, em que a altura é a mensagem. Na linha, a mensagem é a variação.',
    },
  ],

  /* ── Módulo 9 — A análise completa ── */
  'm9-teoria': [
    {
      id: 'BE4-M9-Q1', type: 'ordering',
      prompt: 'Ordene as etapas de uma análise de dados.',
      data: { items: [
        { id: 'a', text: 'Escrever a pergunta', order: 1 },
        { id: 'b', text: 'Obter os dados', order: 2 },
        { id: 'c', text: 'Inspecionar tamanho, tipos e ausentes', order: 3 },
        { id: 'd', text: 'Limpar o que falta ou está errado', order: 4 },
        { id: 'e', text: 'Explorar, agrupar e desenhar', order: 5 },
        { id: 'f', text: 'Comunicar a resposta', order: 6 },
      ]},
      explanation: 'Cada etapa depende da anterior: sem pergunta não se sabe que dado buscar, e sem inspeção não se sabe o que limpar.',
    },
    {
      id: 'BE4-M9-Q2', type: 'multiple_choice',
      prompt: 'Qual destas é uma pergunta que os dados podem responder?',
      data: { options: [
        { id: 'a', text: 'A cantina vende mais no domingo?', correct: true },
        { id: 'b', text: 'Estudar a cantina.', porque: 'É um assunto, e não uma pergunta: não se sabe quando ele está respondido.' },
        { id: 'c', text: 'A cantina do clube é boa ou não é boa?', porque: 'Boa em quê? Sem dizer o que se mede, nenhum número responde.' },
        { id: 'd', text: 'Tudo sobre as vendas.', porque: 'Não há como saber quando "tudo" foi respondido.' },
      ]},
      explanation: 'Uma boa pergunta diz o que se compara e tem uma resposta que os dados podem dar.',
    },
    {
      id: 'BE4-M9-Q3', type: 'scenario',
      prompt: 'O caderno do Léo funciona na tela, e no Reiniciar e executar tudo deu NameError na célula 5. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'A célula 5 usa algo que ninguém cria antes.', correct: true },
        { id: 'b', text: 'O núcleo apagou a célula 5.', porque: 'Reiniciar esquece variáveis, e não células. A célula continua lá.' },
        { id: 'c', text: 'O pandas não funciona depois de reiniciar.', porque: 'Funciona: o import roda de novo na primeira célula.' },
        { id: 'd', text: 'Executar tudo pula células.', porque: 'Executar tudo roda todas, de cima para baixo, uma vez cada.' },
      ]},
      explanation: 'A variável existia porque alguma célula apagada ou de baixo rodou antes. O executar tudo é a prova de que o caderno não depende disso.',
    },
    {
      id: 'BE4-M9-Q4', type: 'true_false',
      prompt: 'Se a média de vendas sobe quando faz calor, o calor é a causa de vender mais.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Andar junto não prova causa: pode ser que nos dias quentes haja mais gente no clube.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Que dois números andam juntos não quer dizer que um causa o outro. A conclusão diz isso.',
    },
    {
      id: 'BE4-M9-Q5', type: 'multiple_choice',
      prompt: 'O que vai na seção Método do relatório?',
      data: { options: [
        { id: 'a', text: 'O que se fez com os dados.', correct: true },
        { id: 'b', text: 'A pergunta que se quer responder.', porque: 'A pergunta tem seção própria, no começo.' },
        { id: 'c', text: 'A resposta à pergunta.', porque: 'A resposta é a conclusão, no fim.' },
        { id: 'd', text: 'O código inteiro, copiado.', porque: 'O código já está nas células. O método conta o que ele faz, em palavras.' },
      ]},
      explanation: 'O método conta as junções, a limpeza e as contas, para quem lê poder conferir e repetir.',
    },
    {
      id: 'BE4-M9-Q6', type: 'scenario',
      prompt: 'Por que a pergunta da análise é aprovada antes do primeiro código?',
      data: { scenarios: [
        { id: 'a', text: 'Porque a pergunta decide o resto.', correct: true },
        { id: 'b', text: 'Porque o pandas só roda com aprovação.', porque: 'O pandas roda sempre. A aprovação é do examinador, e não do programa.' },
        { id: 'c', text: 'Para o código ficar mais curto.', porque: 'A aprovação não muda o tamanho do código. Ela evita escrever código para a pergunta errada.' },
        { id: 'd', text: 'Porque depois não dá mais para mudar.', porque: 'Dá para mudar, e aí se pede aprovação de novo. O que se evita é o trabalho jogado fora.' },
      ]},
      explanation: 'Com a pergunta errada, todo o código vai para o lixo. Aprovar antes evita isso.',
    },
    {
      id: 'BE4-M9-Q7', type: 'scenario',
      prompt: 'A conclusão diz: "Domingo vende mais." O que falta nela?',
      data: { scenarios: [
        { id: 'a', text: 'Dizer o que os dados não permitem afirmar.', correct: true },
        { id: 'b', text: 'Repetir todos os números das tabelas e gráficos.', porque: 'Os números estão nas tabelas e nos gráficos. A conclusão responde e diz os limites.' },
        { id: 'c', text: 'Um gráfico novo, feito só para ela.', porque: 'Os gráficos têm seção própria. A conclusão fala deles.' },
        { id: 'd', text: 'Nada: ela respondeu à pergunta.', porque: 'Respondeu, mas não disse o que fica de fora — por exemplo, por que domingo vende mais.' },
      ]},
      explanation: 'A conclusão boa responde à pergunta e diz o que os dados não mostram.',
    },
  ],
};
