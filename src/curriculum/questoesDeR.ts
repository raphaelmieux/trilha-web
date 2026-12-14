import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-BE005 R.
 *
 * ── O que elas medem ──────────────────────────────────────────────────────
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é o número que sai sem
 * erro e engana — a média puxada por um gigante, a correlação que é da
 * terceira variável, o valor-p minúsculo de uma relação fraca —, e as
 * questões partem desses casos, com a cantina dos exemplos e o clube.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_R: Record<string, Question[]> = {
  /* ── Módulo 1 — O R e os dados ── */
  'm1-teoria': [
    {
      id: 'BE5-M1-Q1', type: 'multiple_choice',
      prompt: 'No RStudio, em qual painel o R responde aos comandos?',
      data: { options: [
        { id: 'a', text: 'No console.', correct: true },
        { id: 'b', text: 'No script.', porque: 'O script é onde se escreve. O R responde no console, embaixo dele.' },
        { id: 'c', text: 'No Environment.', porque: 'O Environment lista o que está guardado, e não as respostas.' },
        { id: 'd', text: 'No Files.', porque: 'O Files mostra os arquivos da pasta do projeto.' },
      ]},
      explanation: 'O script guarda o código; o console é onde o R lê cada linha e escreve a resposta.',
    },
    {
      id: 'BE5-M1-Q2', type: 'multiple_choice',
      prompt: 'Depois de vendas <- c(30, 25, 12), o que vendas * 2 mostra?',
      data: { options: [
        { id: 'a', text: '[1] 60 50 24', correct: true },
        { id: 'b', text: '[1] 134', porque: 'Isso seria somar e dobrar. A conta num vetor é feita em cada valor dele.' },
        { id: 'c', text: '[1] 30 25 12 30 25 12', porque: 'Multiplicar não repete o vetor: dobra cada valor.' },
        { id: 'd', text: 'Um erro.', porque: 'O R faz contas em vetores inteiros sem reclamar.' },
      ]},
      explanation: 'Uma conta num vetor vale para cada valor dele de uma vez.',
    },
    {
      id: 'BE5-M1-Q3', type: 'scenario',
      prompt: 'O str() de uma tabela diz que a coluna idade é chr. O que isso quer dizer?',
      data: { scenarios: [
        { id: 'a', text: 'Que o R leu a idade como texto.', correct: true },
        { id: 'b', text: 'Que a idade tem números com vírgula.', porque: 'Número com vírgula é num. chr é texto.' },
        { id: 'c', text: 'Que falta alguma idade.', porque: 'O que falta aparece como NA, e a coluna continua numérica.' },
        { id: 'd', text: 'Que a coluna está certa.', porque: 'Idade como texto não deixa fazer média: alguma linha tem algo que não é número.' },
      ]},
      explanation: 'Basta uma linha com "doze" ou "12 anos" para a coluna inteira virar texto. O str() é onde isso aparece.',
    },
    {
      id: 'BE5-M1-Q4', type: 'multiple_choice',
      prompt: 'Uma coluna tem um NA. O que sum() devolve sem nenhuma opção a mais?',
      data: { options: [
        { id: 'a', text: 'NA', correct: true },
        { id: 'b', text: 'A soma dos outros valores.', porque: 'Isso só com na.rm = TRUE. Sem ela, o R não pula o ausente.' },
        { id: 'c', text: 'Zero.', porque: 'O R não troca o ausente por zero.' },
        { id: 'd', text: 'Um erro que para o script.', porque: 'Não é erro: a conta dá NA, e o script segue.' },
      ]},
      explanation: 'Somar com um valor desconhecido dá um valor desconhecido. na.rm = TRUE diz ao R para calcular só com o que existe.',
    },
    {
      id: 'BE5-M1-Q5', type: 'true_false',
      prompt: 'Em R, cantina$lanche tira da tabela cantina a coluna lanche.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O cifrão é justamente o jeito de pegar uma coluna pelo nome.' },
      ]},
      explanation: 'tabela$coluna devolve a coluna como vetor.',
    },
    {
      id: 'BE5-M1-Q6', type: 'matching',
      prompt: 'Ligue cada função ao que ela mostra de uma tabela.',
      data: { pairs: [
        { left: 'str()', right: 'As colunas e o tipo de cada uma' },
        { left: 'dim()', right: 'Quantas linhas e quantas colunas' },
        { left: 'head()', right: 'As primeiras linhas' },
        { left: 'summary()', right: 'Mínimo, média, mediana e máximo' },
      ]},
      explanation: 'São as quatro primeiras perguntas a uma tabela nova, antes de qualquer conta.',
    },
    {
      id: 'BE5-M1-Q7', type: 'multiple_choice',
      prompt: 'O que a linha censo <- read.csv("dados/censo.csv") faz?',
      data: { options: [
        { id: 'a', text: 'Lê o arquivo e guarda a tabela em censo.', correct: true },
        { id: 'b', text: 'Grava a tabela censo de volta no arquivo do disco.', porque: 'Gravar é write.csv. A seta guarda no nome o que o read.csv leu.' },
        { id: 'c', text: 'Mostra o arquivo no console.', porque: 'Com a seta, nada aparece no console: o resultado vai para o nome.' },
        { id: 'd', text: 'Abre o arquivo no Files.', porque: 'O Files só lista. A leitura acontece no R.' },
      ]},
      explanation: 'A seta guarda o resultado num nome, que aparece no Environment e vale nas linhas seguintes.',
    },
  ],

  /* ── Módulo 2 — Medidas de resumo ── */
  'm2-teoria': [
    {
      id: 'BE5-M2-Q1', type: 'multiple_choice',
      prompt: 'Qual é a mediana de 3, 9, 4, 20 e 5?',
      data: { options: [
        { id: 'a', text: '5', correct: true },
        { id: 'b', text: '4', porque: '4 é o do meio na ordem em que foram escritos. A mediana é o do meio depois de ordenar: 3, 4, 5, 9, 20.' },
        { id: 'c', text: '8,2', porque: '8,2 é a média, a soma dividida por 5.' },
        { id: 'd', text: '20', porque: '20 é o maior, e não o do meio.' },
      ]},
      explanation: 'Ordena-se primeiro: 3, 4, 5, 9, 20. O do meio é 5.',
    },
    {
      id: 'BE5-M2-Q2', type: 'scenario',
      prompt: 'Na cantina, a média de bolo vendido por dia ficou muito acima da mediana. O que é mais provável?',
      data: { scenarios: [
        { id: 'a', text: 'Algum dia vendeu muito mais que os outros.', correct: true },
        { id: 'b', text: 'A conta da média está errada.', porque: 'A conta pode estar certa: um valor muito alto puxa a média e não mexe na mediana.' },
        { id: 'c', text: 'Quase todos os dias venderam mais do que a média.', porque: 'É o contrário: se a média está acima da mediana, a maioria dos dias fica abaixo dela.' },
        { id: 'd', text: 'Faltam valores na coluna.', porque: 'Valor ausente não separa média e mediana desse jeito.' },
      ]},
      explanation: 'Um valor que destoa puxa a média para perto dele; a mediana só olha a posição e quase não se mexe.',
    },
    {
      id: 'BE5-M2-Q3', type: 'multiple_choice',
      prompt: 'O que mode(c(2, 2, 3)) devolve no R?',
      data: { options: [
        { id: 'a', text: '"numeric"', correct: true },
        { id: 'b', text: '2', porque: 'mode() não calcula a moda: diz o tipo do objeto.' },
        { id: 'c', text: '3', porque: 'mode() não olha os valores, e sim o tipo.' },
        { id: 'd', text: 'Um erro.', porque: 'A função existe e responde, só que sobre outra coisa.' },
      ]},
      explanation: 'O R não tem função de moda. A moda sai de table() com which.max().',
    },
    {
      id: 'BE5-M2-Q4', type: 'multiple_choice',
      prompt: 'Duas turmas têm média 7 na prova. Na A, o desvio padrão é 0,5; na B, 3. O que isso diz?',
      data: { options: [
        { id: 'a', text: 'Na B, as notas variam muito mais.', correct: true },
        { id: 'b', text: 'A turma B foi melhor do que a turma A.', porque: 'As médias são iguais. O desvio fala de espalhamento, e não de qual foi melhor.' },
        { id: 'c', text: 'Na A, alguém tirou nota baixa.', porque: 'Desvio pequeno quer dizer notas todas perto de 7.' },
        { id: 'd', text: 'As turmas são iguais.', porque: 'A média é igual, e o jeito de se espalhar é bem diferente.' },
      ]},
      explanation: 'O desvio padrão mede o quanto os valores costumam ficar longe da média.',
    },
    {
      id: 'BE5-M2-Q5', type: 'true_false',
      prompt: 'A moda pode ser usada numa coluna de texto, como o lanche mais vendido.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'A moda só conta quantas vezes cada valor aparece, e isso vale para texto.' },
      ]},
      explanation: 'Média e mediana pedem números; a moda, não.',
    },
    {
      id: 'BE5-M2-Q6', type: 'scenario',
      prompt: 'Para dizer quanto gasta uma família típica do clube num acampamento, com duas famílias que gastaram dez vezes mais que as outras, qual medida escolher?',
      data: { scenarios: [
        { id: 'a', text: 'A mediana.', correct: true },
        { id: 'b', text: 'A média.', porque: 'As duas famílias puxam a média para cima, e ela deixa de descrever a família típica.' },
        { id: 'c', text: 'O maior gasto.', porque: 'O maior é justamente o caso fora do comum.' },
        { id: 'd', text: 'O desvio padrão.', porque: 'O desvio diz o espalhamento, e não o gasto típico.' },
      ]},
      explanation: 'Com valores que destoam, a mediana descreve o caso comum melhor do que a média.',
    },
    {
      id: 'BE5-M2-Q7', type: 'multiple_choice',
      prompt: 'Qual destas o summary() de uma coluna de números não mostra?',
      data: { options: [
        { id: 'a', text: 'O desvio padrão.', correct: true },
        { id: 'b', text: 'A mediana.', porque: 'Ela aparece com o nome Median.' },
        { id: 'c', text: 'A média.', porque: 'Ela aparece com o nome Mean.' },
        { id: 'd', text: 'O menor valor, o mínimo.', porque: 'Ele aparece como Min.' },
      ]},
      explanation: 'O summary() mostra mínimo, quartis, mediana, média e máximo. O desvio é sd().',
    },
  ],

  /* ── Módulo 3 — A forma dos dados ── */
  'm3-teoria': [
    {
      id: 'BE5-M3-Q1', type: 'multiple_choice',
      prompt: 'O que a altura de cada barra de um histograma diz?',
      data: { options: [
        { id: 'a', text: 'Quantos valores caíram naquela faixa.', correct: true },
        { id: 'b', text: 'O tamanho de um valor da tabela, um por barra.', porque: 'Isso seria um gráfico de colunas, um valor por barra.' },
        { id: 'c', text: 'A média dos valores.', porque: 'O histograma conta, e não tira média.' },
        { id: 'd', text: 'Em que ordem os valores vieram.', porque: 'O histograma junta por faixa e esquece a ordem.' },
      ]},
      explanation: 'Cada barra é uma faixa da escala, e a altura é quantos valores caíram nela.',
    },
    {
      id: 'BE5-M3-Q2', type: 'scenario',
      prompt: 'O histograma da população dos municípios saiu com uma barra enorme no começo e o resto quase vazio. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Poucas cidades gigantes esticam a escala.', correct: true },
        { id: 'b', text: 'Os dados do Censo estão errados ou incompletos.', porque: 'Estão certos: a maioria dos municípios é pequena e poucos são enormes.' },
        { id: 'c', text: 'Faltam barras no histograma.', porque: 'As barras existem; quase todas ficam baixas.' },
        { id: 'd', text: 'O hist() não serve para números grandes.', porque: 'Serve, mas a escala vai até o maior valor, e os pequenos se amontoam.' },
      ]},
      explanation: 'Quando poucos valores são gigantes, a escala vai até eles e os outros caem todos na primeira faixa. O logaritmo resolve.',
    },
    {
      id: 'BE5-M3-Q3', type: 'multiple_choice',
      prompt: 'Quanto é log10(1000)?',
      data: { options: [
        { id: 'a', text: '3', correct: true },
        { id: 'b', text: '100', porque: 'O logaritmo não divide por 10: conta quantas vezes se multiplica 10.' },
        { id: 'c', text: '10', porque: '10 vezes 10 vezes 10 dá 1000: são três vezes.' },
        { id: 'd', text: '0,001', porque: 'Isso é 1 dividido por 1000.' },
      ]},
      explanation: '10 × 10 × 10 = 1000, então log10(1000) é 3.',
    },
    {
      id: 'BE5-M3-Q4', type: 'multiple_choice',
      prompt: 'No ggplot2, o que geom_histogram() acrescenta ao gráfico?',
      data: { options: [
        { id: 'a', text: 'A forma do desenho: as barras.', correct: true },
        { id: 'b', text: 'Os dados.', porque: 'Os dados vão em ggplot(dados, ...).' },
        { id: 'c', text: 'O título do gráfico e os nomes dos eixos.', porque: 'Os rótulos vão em labs().' },
        { id: 'd', text: 'A escala de logaritmo.', porque: 'A escala vai em scale_x_log10().' },
      ]},
      explanation: 'O ggplot2 monta o gráfico em camadas somadas com +: dados, forma, escala e rótulos.',
    },
    {
      id: 'BE5-M3-Q5', type: 'true_false',
      prompt: 'Um gráfico sem título nem eixos escritos ainda serve para mostrar a alguém que não viu o código.',
      data: { options: [
        { id: 'f', text: 'Falso', correct: true },
        { id: 'v', text: 'Verdadeiro', porque: 'Quem não viu o código não sabe o que "mes$suco" mede, nem em que unidade.' },
      ]},
      explanation: 'O rótulo de fábrica é o nome da coluna, que só faz sentido para quem escreveu.',
    },
    {
      id: 'BE5-M3-Q6', type: 'scenario',
      prompt: 'O histograma tem só duas barras, e não dá para ver onde os valores se amontoam. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Aumentar o número de barras, com bins.', correct: true },
        { id: 'b', text: 'Trocar o histograma por um gráfico de pizza.', porque: 'A pizza mostra partes de um todo, e não a distribuição.' },
        { id: 'c', text: 'Tirar os valores mais altos.', porque: 'Apagar dado esconde a distribuição, em vez de mostrá-la.' },
        { id: 'd', text: 'Calcular a média.', porque: 'A média resume num número só, e a forma some.' },
      ]},
      explanation: 'Poucas barras escondem a forma; muitas a picotam. O bins decide quantas.',
    },
    {
      id: 'BE5-M3-Q7', type: 'multiple_choice',
      prompt: 'O que acontece na primeira vez que se roda library(ggplot2) na plataforma?',
      data: { options: [
        { id: 'a', text: 'O pacote é instalado, e leva uns segundos.', correct: true },
        { id: 'b', text: 'Um gráfico aparece no Plots.', porque: 'Carregar o pacote não desenha nada.' },
        { id: 'c', text: 'O R é reiniciado.', porque: 'As variáveis continuam: o pacote só é acrescentado.' },
        { id: 'd', text: 'Um erro, porque o pacote não vem junto com o R.', porque: 'Ele não vem com o R, e por isso a plataforma o instala.' },
      ]},
      explanation: 'O ggplot2 é um pacote à parte. Depois de carregado, as funções dele valem até o R reiniciar.',
    },
  ],

  /* ── Módulo 4 — Correlação ── */
  'm4-teoria': [
    {
      id: 'BE5-M4-Q1', type: 'multiple_choice',
      prompt: 'Uma correlação de −0,9 entre horas de tela e horas de sono quer dizer o quê?',
      data: { options: [
        { id: 'a', text: 'Quem fica mais na tela costuma dormir menos.', correct: true },
        { id: 'b', text: 'Não há relação entre as duas.', porque: 'Sem relação, a correlação fica perto de zero.' },
        { id: 'c', text: 'Quem fica mais na tela dorme mais.', porque: 'O sinal negativo diz que uma sobe quando a outra desce.' },
        { id: 'd', text: 'A tela tira o sono de todo mundo que a usa à noite.', porque: 'Correlação descreve o grupo, e não prova causa nem vale para cada um.' },
      ]},
      explanation: 'O sinal diz a direção e o tamanho diz o quanto os pontos seguem uma reta.',
    },
    {
      id: 'BE5-M4-Q2', type: 'multiple_choice',
      prompt: 'Qual gráfico mostra se duas variáveis andam juntas?',
      data: { options: [
        { id: 'a', text: 'O de dispersão.', correct: true },
        { id: 'b', text: 'O histograma.', porque: 'O histograma mostra uma variável só.' },
        { id: 'c', text: 'O de pizza.', porque: 'A pizza mostra partes de um todo.' },
        { id: 'd', text: 'O de colunas.', porque: 'Colunas comparam grupos, e não duas medidas de cada caso.' },
      ]},
      explanation: 'Na dispersão cada caso é um ponto, com uma variável em cada eixo.',
    },
    {
      id: 'BE5-M4-Q3', type: 'scenario',
      prompt: 'Pearson deu 0,55 e Spearman deu 0,98 nas mesmas duas colunas. O que é mais provável?',
      data: { scenarios: [
        { id: 'a', text: 'Um valor muito longe dos outros puxa Pearson.', correct: true },
        { id: 'b', text: 'Uma das duas contas está errada, e é preciso refazer.', porque: 'As duas podem estar certas: medem coisas diferentes.' },
        { id: 'c', text: 'Não há relação nenhuma.', porque: 'Spearman de 0,98 diz que a ordem sobe junto quase sempre.' },
        { id: 'd', text: 'Os dados têm valores ausentes.', porque: 'Ausente não separa as duas desse jeito.' },
      ]},
      explanation: 'Spearman olha a ordem e não sente o tamanho do gigante. Quando as duas discordam, procure o valor que destoa.',
    },
    {
      id: 'BE5-M4-Q4', type: 'multiple_choice',
      prompt: 'Como se pede a correlação de Spearman no R?',
      data: { options: [
        { id: 'a', text: 'cor(x, y, method = "spearman")', correct: true },
        { id: 'b', text: 'cor(x, y)', porque: 'Sem dizer o método, sai a de Pearson.' },
        { id: 'c', text: 'cor.spearman(x, y, ordem = TRUE)', porque: 'Essa função não existe no R.' },
        { id: 'd', text: 'cor.test(x)', porque: 'Falta o segundo vetor, e o método continua sendo Pearson.' },
      ]},
      explanation: 'O cor() faz as duas; o method escolhe qual.',
    },
    {
      id: 'BE5-M4-Q5', type: 'true_false',
      prompt: 'Uma correlação perto de zero prova que as duas variáveis não têm relação nenhuma.',
      data: { options: [
        { id: 'f', text: 'Falso', correct: true },
        { id: 'v', text: 'Verdadeiro', porque: 'A correlação mede reta. Uma relação forte em curva pode dar perto de zero.' },
      ]},
      explanation: 'Por isso se desenha a dispersão antes de confiar no número.',
    },
    {
      id: 'BE5-M4-Q6', type: 'multiple_choice',
      prompt: 'Entre quais valores fica uma correlação?',
      data: { options: [
        { id: 'a', text: 'Entre −1 e 1.', correct: true },
        { id: 'b', text: 'Entre 0 e 1.', porque: 'Ela pode ser negativa, quando uma desce e a outra sobe.' },
        { id: 'c', text: 'Entre 0 e 100.', porque: 'Ela não é porcentagem.' },
        { id: 'd', text: 'Não tem limite.', porque: 'Ela é presa entre −1 e 1, seja qual for a unidade.' },
      ]},
      explanation: 'Os extremos são as retas perfeitas, subindo ou descendo; zero é nenhuma reta.',
    },
    {
      id: 'BE5-M4-Q7', type: 'scenario',
      prompt: 'Os pontos da dispersão formam uma nuvem redonda, sem direção. Qual correlação se espera?',
      data: { scenarios: [
        { id: 'a', text: 'Perto de 0.', correct: true },
        { id: 'b', text: 'Perto de 1.', porque: 'Isso pediria os pontos subindo quase numa reta.' },
        { id: 'c', text: 'Perto de −1.', porque: 'Isso pediria os pontos descendo quase numa reta.' },
        { id: 'd', text: 'Não dá para calcular.', porque: 'Dá: ela só sai pequena.' },
      ]},
      explanation: 'Sem direção, nenhuma reta descreve os pontos, e a correlação fica perto de zero.',
    },
  ],

  /* ── Módulo 5 — Amostra e significância ── */
  'm5-teoria': [
    {
      id: 'BE5-M5-Q1', type: 'scenario',
      prompt: 'Para saber a altura média dos desbravadores da Divisão, mediram 200 deles. Quem é a população?',
      data: { scenarios: [
        { id: 'a', text: 'Todos os desbravadores da Divisão.', correct: true },
        { id: 'b', text: 'Os 200 desbravadores que foram medidos.', porque: 'Os 200 são a amostra: a parte que se olhou de verdade.' },
        { id: 'c', text: 'Os moradores da cidade.', porque: 'População em estatística é o conjunto de casos que se quer conhecer, e não quem mora num lugar.' },
        { id: 'd', text: 'Os mais altos.', porque: 'A população inclui todos, e não um pedaço escolhido.' },
      ]},
      explanation: 'População é o conjunto inteiro sobre o qual se quer saber; amostra é a parte medida.',
    },
    {
      id: 'BE5-M5-Q2', type: 'multiple_choice',
      prompt: 'Para que serve o set.seed() antes do sample()?',
      data: { options: [
        { id: 'a', text: 'Para o sorteio sair igual de novo.', correct: true },
        { id: 'b', text: 'Para o sorteio ser mais justo.', porque: 'O sorteio já é justo. A semente só fixa qual sorteio sai.' },
        { id: 'c', text: 'Para escolher os melhores casos.', porque: 'A semente não escolhe nada: o sorteio continua ao acaso.' },
        { id: 'd', text: 'Para sortear sem repetir.', porque: 'O sample() já sorteia sem repetir por padrão.' },
      ]},
      explanation: 'Com a mesma semente sai a mesma amostra, e outra pessoa consegue refazer a análise.',
    },
    {
      id: 'BE5-M5-Q3', type: 'scenario',
      prompt: 'Uma pesquisa perguntou só a quem estava na reunião de sábado. O problema dessa amostra é...',
      data: { scenarios: [
        { id: 'a', text: 'Não foi sorteada: pode não parecer com todos.', correct: true },
        { id: 'b', text: 'Ela é pequena demais para dizer alguma coisa.', porque: 'Mesmo grande, quem vai à reunião pode ser diferente de quem não vai.' },
        { id: 'c', text: 'Ela tem gente demais e fica difícil de contar.', porque: 'Tamanho não é o problema aqui.' },
        { id: 'd', text: 'Não tem problema.', porque: 'Quem falta às reuniões ficou de fora, e a resposta deles pode ser outra.' },
      ]},
      explanation: 'Escolher pela conveniência faz a amostra parecer com quem foi fácil de achar, e não com a população.',
    },
    {
      id: 'BE5-M5-Q4', type: 'multiple_choice',
      prompt: 'O que um valor-p de 0,0001 diz sobre uma correlação?',
      data: { options: [
        { id: 'a', text: 'Que acaso explica mal o resultado.', correct: true },
        { id: 'b', text: 'Que a correlação é forte, perto de 1.', porque: 'O valor-p não mede força. Com muitos casos, uma correlação fraca dá valor-p minúsculo.' },
        { id: 'c', text: 'Que uma causa a outra.', porque: 'O teste não fala de causa.' },
        { id: 'd', text: 'Que a amostra é grande.', porque: 'Pode ser grande ou não: o valor-p mistura tamanho e força.' },
      ]},
      explanation: 'O valor-p responde "é acaso?". O tamanho da correlação responde "é grande?".',
    },
    {
      id: 'BE5-M5-Q5', type: 'true_false',
      prompt: 'A média de uma amostra sorteada é sempre igual à média da população.',
      data: { options: [
        { id: 'f', text: 'Falso', correct: true },
        { id: 'v', text: 'Verdadeiro', porque: 'Ela fica perto, e não igual: a diferença é o erro de amostragem.' },
      ]},
      explanation: 'Cada amostra erra um pouco. O erro diminui quando a amostra cresce.',
    },
    {
      id: 'BE5-M5-Q6', type: 'scenario',
      prompt: 'Com 5570 municípios, uma correlação de 0,07 saiu com valor-p muito pequeno. Como descrever?',
      data: { scenarios: [
        { id: 'a', text: 'Significativa, e fraca.', correct: true },
        { id: 'b', text: 'Forte, porque é significativa.', porque: 'Significativa não quer dizer forte: 0,07 é quase nada.' },
        { id: 'c', text: 'Sem importância, porque é fraca.', porque: 'É fraca, e mesmo assim o teste diz que dificilmente é acaso.' },
        { id: 'd', text: 'Errada, porque as duas coisas brigam.', porque: 'Não brigam: valor-p e força respondem perguntas diferentes.' },
      ]},
      explanation: 'Com muitos casos, até uma relação pequenininha fica clara demais para ser acaso.',
    },
    {
      id: 'BE5-M5-Q7', type: 'multiple_choice',
      prompt: 'Qual é o costume para chamar um resultado de estatisticamente significativo?',
      data: { options: [
        { id: 'a', text: 'Valor-p abaixo de 0,05.', correct: true },
        { id: 'b', text: 'Valor-p acima de 0,05.', porque: 'É o contrário: quanto menor o valor-p, mais difícil explicar por acaso.' },
        { id: 'c', text: 'Correlação acima de 0,5.', porque: 'Significância vem do valor-p, e não do tamanho da correlação.' },
        { id: 'd', text: 'Amostra acima de 100.', porque: 'Não há número mínimo de casos na definição.' },
      ]},
      explanation: 'O 0,05 é um costume, e não uma lei: ele diz quanto risco de engano por acaso se aceita.',
    },
  ],

  /* ── Módulo 6 — Correlação não é causa ── */
  'm6-teoria': [
    {
      id: 'BE5-M6-Q1', type: 'scenario',
      prompt: 'Nos dias em que a cantina vende mais suco, ela também vende mais sorvete. Qual é a explicação mais provável?',
      data: { scenarios: [
        { id: 'a', text: 'O calor faz vender os dois.', correct: true },
        { id: 'b', text: 'Quem toma suco fica com vontade de sorvete.', porque: 'Pode até acontecer, mas não é preciso: o calor sozinho explica os dois juntos.' },
        { id: 'c', text: 'O sorvete faz vender suco.', porque: 'Nada nos dados diz que um empurra o outro.' },
        { id: 'd', text: 'É coincidência.', porque: 'Com uma correlação forte num mês inteiro, coincidência explica mal.' },
      ]},
      explanation: 'Uma terceira variável, o calor, empurra as duas ao mesmo tempo.',
    },
    {
      id: 'BE5-M6-Q2', type: 'multiple_choice',
      prompt: 'Como se chama a terceira coisa que faz duas variáveis andarem juntas sem uma causar a outra?',
      data: { options: [
        { id: 'a', text: 'Variável de confusão.', correct: true },
        { id: 'b', text: 'Amostra de conveniência.', porque: 'Amostra é a parte dos casos que se observou.' },
        { id: 'c', text: 'Valor-p.', porque: 'O valor-p diz se o resultado poderia ser acaso.' },
        { id: 'd', text: 'Mediana.', porque: 'A mediana é o valor do meio.' },
      ]},
      explanation: 'Ela confunde porque faz a relação parecer causa.',
    },
    {
      id: 'BE5-M6-Q3', type: 'scenario',
      prompt: 'Entre dias de temperatura parecida, a correlação entre suco e sorvete quase some. O que isso mostra?',
      data: { scenarios: [
        { id: 'a', text: 'Que era a temperatura que ligava os dois.', correct: true },
        { id: 'b', text: 'Que a conta deu errado.', porque: 'A conta está certa: olhar dentro de dias parecidos tira a temperatura da frente.' },
        { id: 'c', text: 'Que o suco causa o sorvete, e não o contrário.', porque: 'Se causasse, a relação continuaria mesmo entre dias parecidos.' },
        { id: 'd', text: 'Que dias quentes vendem menos.', porque: 'A comparação é entre dias parecidos, e não entre quentes e frios.' },
      ]},
      explanation: 'Quando a terceira variável fica parada, a relação que dependia dela some.',
    },
    {
      id: 'BE5-M6-Q4', type: 'multiple_choice',
      prompt: 'O que prova que mudar uma coisa causa mudança em outra?',
      data: { options: [
        { id: 'a', text: 'Um experimento com sorteio.', correct: true },
        { id: 'b', text: 'Uma correlação perto de 1.', porque: 'Correlação forte ainda pode ser da terceira variável.' },
        { id: 'c', text: 'Um valor-p pequeno.', porque: 'O valor-p diz se é acaso, e não se é causa.' },
        { id: 'd', text: 'Um gráfico de dispersão.', porque: 'A dispersão mostra que andam juntas, e só isso.' },
      ]},
      explanation: 'Sorteando quem recebe a mudança, as outras diferenças se espalham pelos grupos e deixam de confundir.',
    },
    {
      id: 'BE5-M6-Q5', type: 'true_false',
      prompt: 'Se duas variáveis têm correlação forte, uma delas causa a outra.',
      data: { options: [
        { id: 'f', text: 'Falso', correct: true },
        { id: 'v', text: 'Verdadeiro', porque: 'Uma terceira variável pode empurrar as duas, como o calor com o suco e o sorvete.' },
      ]},
      explanation: 'Correlação diz que andam juntas; causa pede mais do que isso.',
    },
    {
      id: 'BE5-M6-Q6', type: 'scenario',
      prompt: 'Nas UFs, mais municípios andam com mais PIB. Divididos pela população, a relação vira negativa. Qual era a confusão?',
      data: { scenarios: [
        { id: 'a', text: 'O tamanho da população.', correct: true },
        { id: 'b', text: 'O número de municípios.', porque: 'Ele é uma das duas variáveis comparadas, e não a terceira.' },
        { id: 'c', text: 'O PIB.', porque: 'O PIB também é uma das duas comparadas.' },
        { id: 'd', text: 'Nenhuma: o sinal mudou por acaso.', porque: 'Dividir pela população tirou da frente justamente o que empurrava as duas.' },
      ]},
      explanation: 'UF com muita gente tem muitos municípios e muito PIB. Por habitante, o efeito do tamanho some.',
    },
    {
      id: 'BE5-M6-Q7', type: 'multiple_choice',
      prompt: 'Uma notícia diz: "quem toma café da manhã tira notas melhores". O que perguntar primeiro?',
      data: { options: [
        { id: 'a', text: 'Que outra coisa pode explicar as duas?', correct: true },
        { id: 'b', text: 'Qual era a média das notas dos dois grupos?', porque: 'A média não diz se é causa ou correlação.' },
        { id: 'c', text: 'O café da manhã era doce?', porque: 'O cardápio não muda o problema: falta saber o que mais separa os dois grupos.' },
        { id: 'd', text: 'Quantas notas foram anotadas?', porque: 'Mais notas deixam a correlação clara, e continua sendo correlação.' },
      ]},
      explanation: 'Famílias com mais rotina e cuidado podem dar café da manhã e acompanhar os estudos: uma terceira variável.',
    },
  ],

  /* ── Módulo 7 — Regressão linear ── */
  'm7-teoria': [
    {
      id: 'BE5-M7-Q1', type: 'multiple_choice',
      prompt: 'Em lm(suco ~ temperatura, data = mes), o que vem antes do ~?',
      data: { options: [
        { id: 'a', text: 'O que se quer explicar.', correct: true },
        { id: 'b', text: 'O que explica a variação.', porque: 'O que explica vem depois do ~.' },
        { id: 'c', text: 'O nome da tabela.', porque: 'A tabela vai em data =.' },
        { id: 'd', text: 'O nome do modelo.', porque: 'O nome é o que fica à esquerda da seta, fora do lm().' },
      ]},
      explanation: 'O ~ se lê "explicado por": suco explicado pela temperatura.',
    },
    {
      id: 'BE5-M7-Q2', type: 'scenario',
      prompt: 'A inclinação de suco pela temperatura é 2,1. O que isso diz?',
      data: { scenarios: [
        { id: 'a', text: 'Cada grau a mais vende uns 2 copos a mais.', correct: true },
        { id: 'b', text: 'Que se vendem uns 2,1 copos por dia, em média.', porque: 'Isso seria uma média. A inclinação diz o quanto muda a cada grau.' },
        { id: 'c', text: 'A correlação é 2,1.', porque: 'Correlação fica entre −1 e 1; inclinação está na unidade dos dados.' },
        { id: 'd', text: 'A 2,1 graus se vende zero.', porque: 'Onde a reta cruza o zero da temperatura é o intercepto.' },
      ]},
      explanation: 'A inclinação é quanto o y muda, em média, quando o x sobe uma unidade.',
    },
    {
      id: 'BE5-M7-Q3', type: 'multiple_choice',
      prompt: 'Um modelo deu R² de 0,30. O que isso quer dizer?',
      data: { options: [
        { id: 'a', text: 'Que ele explica 30% da variação.', correct: true },
        { id: 'b', text: 'Que ele acerta 30% das previsões que faz.', porque: 'O R² não conta acertos: mede a parte da variação explicada.' },
        { id: 'c', text: 'Que a conta está errada.', porque: 'R² baixo é resultado, e não erro: o resto vem de outras coisas.' },
        { id: 'd', text: 'Que a correlação é 0,30.', porque: 'O R² é a correlação ao quadrado: a correlação seria uns 0,55.' },
      ]},
      explanation: 'O R² vai de 0 a 1 e diz quanto da variação o modelo explica. O resto é de outras coisas.',
    },
    {
      id: 'BE5-M7-Q4', type: 'scenario',
      prompt: 'A reta de suco pela temperatura foi ajustada com dias de 14 a 29 graus. Usá-la para prever 50 graus é...',
      data: { scenarios: [
        { id: 'a', text: 'Arriscado, porque fica fora do observado.', correct: true },
        { id: 'b', text: 'Seguro, porque a reta continua para sempre.', porque: 'A reta continua no papel; a cantina e as pessoas, não.' },
        { id: 'c', text: 'Impossível, porque o predict recusa.', porque: 'O predict calcula qualquer valor, sem avisar.' },
        { id: 'd', text: 'Certo, porque o R² é alto.', porque: 'O R² vale para os dias observados, e não para fora deles.' },
      ]},
      explanation: 'A regressão descreve o que se observou. Fora dele, ninguém conferiu se a relação continua igual.',
    },
    {
      id: 'BE5-M7-Q5', type: 'true_false',
      prompt: 'No summary() do modelo, o Multiple R-squared é o R².',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É exatamente ele: a parte da variação que o modelo explica.' },
      ]},
      explanation: 'O summary() também traz as estimativas e o valor-p de cada coeficiente.',
    },
    {
      id: 'BE5-M7-Q6', type: 'multiple_choice',
      prompt: 'O que + geom_smooth(method = "lm") faz num ggplot de pontos?',
      data: { options: [
        { id: 'a', text: 'Desenha a reta da regressão.', correct: true },
        { id: 'b', text: 'Liga os pontos em ordem.', porque: 'Ligar os pontos seria geom_line().' },
        { id: 'c', text: 'Apaga os pontos que destoam da reta.', porque: 'Nenhum ponto some: a reta vai por cima.' },
        { id: 'd', text: 'Calcula o valor-p.', porque: 'O gráfico desenha; o valor-p está no summary().' },
      ]},
      explanation: 'A faixa cinza em volta mostra a incerteza da reta.',
    },
    {
      id: 'BE5-M7-Q7', type: 'scenario',
      prompt: 'O R escreveu "geom_smooth() using formula = y ~ x" em vermelho no console. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Um aviso de qual fórmula ele usou.', correct: true },
        { id: 'b', text: 'Um erro, e o gráfico não chegou a sair.', porque: 'O gráfico sai: é só uma mensagem dizendo como a reta foi feita.' },
        { id: 'c', text: 'Faltou instalar o ggplot2.', porque: 'Sem o pacote, a mensagem seria de função não encontrada.' },
        { id: 'd', text: 'A regressão deu R² baixo.', porque: 'A mensagem não fala de qualidade do ajuste.' },
      ]},
      explanation: 'Nem tudo que sai em vermelho é erro: erro começa com Error.',
    },
  ],

  /* ── Módulo 8 — R e Python ── */
  'm8-teoria': [
    {
      id: 'BE5-M8-Q1', type: 'multiple_choice',
      prompt: 'Qual é o jeito do R de fazer o que o groupby do pandas faz?',
      data: { options: [
        { id: 'a', text: 'aggregate()', correct: true },
        { id: 'b', text: 'read.csv()', porque: 'O read.csv() lê o arquivo, e não agrupa.' },
        { id: 'c', text: 'lm()', porque: 'O lm() ajusta uma regressão.' },
        { id: 'd', text: 'sample()', porque: 'O sample() sorteia.' },
      ]},
      explanation: 'aggregate(y ~ grupo, data = tabela, FUN = sum) agrupa e calcula em cada grupo.',
    },
    {
      id: 'BE5-M8-Q2', type: 'multiple_choice',
      prompt: 'A primeira linha de uma tabela é a número 1 em qual linguagem?',
      data: { options: [
        { id: 'a', text: 'Só no R.', correct: true },
        { id: 'b', text: 'No Python.', porque: 'No Python e no pandas a contagem começa do 0.' },
        { id: 'c', text: 'Nas duas.', porque: 'No pandas a primeira é a 0.' },
        { id: 'd', text: 'Em nenhuma.', porque: 'No R a contagem começa do 1.' },
      ]},
      explanation: 'É a diferença que mais confunde quem passa de uma para a outra.',
    },
    {
      id: 'BE5-M8-Q3', type: 'scenario',
      prompt: 'Uma pesquisa de saúde com testes e modelos, numa equipe que já usa R. Qual escolher?',
      data: { scenarios: [
        { id: 'a', text: 'R.', correct: true },
        { id: 'b', text: 'Python, porque é mais conhecido.', porque: 'Conhecido em geral não ajuda uma equipe que já trabalha em R.' },
        { id: 'c', text: 'Excel, porque é mais simples.', porque: 'Testes e modelos pedem mais do que a planilha dá, e não ficam reprodutíveis.' },
        { id: 'd', text: 'Tanto faz.', porque: 'A equipe e o tipo de trabalho pesam a favor do R.' },
      ]},
      explanation: 'Quando a estatística é o trabalho inteiro, e a equipe já usa R, ele serve melhor.',
    },
    {
      id: 'BE5-M8-Q4', type: 'scenario',
      prompt: 'Um site que mostra os números da Divisão e atualiza sozinho toda semana. Qual escolher?',
      data: { scenarios: [
        { id: 'a', text: 'Python.', correct: true },
        { id: 'b', text: 'R, porque faz estatística.', porque: 'A estatística é a menor parte: o resto é site e automação.' },
        { id: 'c', text: 'Nenhuma das duas.', porque: 'O Python faz as três partes numa linguagem só.' },
        { id: 'd', text: 'Tanto faz.', porque: 'Site e automação são o forte do Python.' },
      ]},
      explanation: 'Quando a análise é um pedaço de um programa maior, uma linguagem de uso geral serve melhor.',
    },
    {
      id: 'BE5-M8-Q5', type: 'true_false',
      prompt: 'Existe uma linguagem certa para análise de dados em qualquer situação.',
      data: { options: [
        { id: 'f', text: 'Falso', correct: true },
        { id: 'v', text: 'Verdadeiro', porque: 'Depende do trabalho e de quem vai usar. As duas fazem as mesmas contas.' },
      ]},
      explanation: 'Escolhe-se pelo trabalho e pela equipe.',
    },
    {
      id: 'BE5-M8-Q6', type: 'multiple_choice',
      prompt: 'Como o R chama o valor que falta, que o pandas chama de NaN?',
      data: { options: [
        { id: 'a', text: 'NA, de não disponível', correct: true },
        { id: 'b', text: 'NULL', porque: 'NULL no R é a ausência de um objeto inteiro, e não de um valor dentro da coluna.' },
        { id: 'c', text: 'None', porque: 'None é o nada do Python.' },
        { id: 'd', text: '0', porque: 'Zero é um número, e não a falta dele.' },
      ]},
      explanation: 'NA quer dizer "não disponível".',
    },
    {
      id: 'BE5-M8-Q7', type: 'multiple_choice',
      prompt: 'Onde um método novo da estatística costuma aparecer primeiro?',
      data: { options: [
        { id: 'a', text: 'Num pacote de R.', correct: true },
        { id: 'b', text: 'Numa planilha.', porque: 'As planilhas recebem métodos novos muito depois, quando recebem.' },
        { id: 'c', text: 'Num site.', porque: 'Site mostra resultado, e não traz métodos.' },
        { id: 'd', text: 'No pandas.', porque: 'O pandas cuida de tabelas; os métodos estatísticos novos aparecem antes no R.' },
      ]},
      explanation: 'Por ter nascido entre estatísticos, o R é onde eles publicam o que inventam.',
    },
  ],

  /* ── Módulo 9 — A sua análise ── */
  'm9-teoria': [
    {
      id: 'BE5-M9-Q1', type: 'scenario',
      prompt: 'Qual destas é uma boa pergunta para uma tabela de minutos de leitura por dia?',
      data: { scenarios: [
        { id: 'a', text: 'Eu leio mais nos fins de semana?', correct: true },
        { id: 'b', text: 'Ler é legal?', porque: 'Gosto não se mede numa tabela de minutos.' },
        { id: 'c', text: 'Qual é o melhor livro que eu já li?', porque: 'A tabela não tem nada sobre livros.' },
        { id: 'd', text: 'Quanto todo mundo lê no Brasil?', porque: 'Os dados são seus, e não do Brasil.' },
      ]},
      explanation: 'A pergunta boa é uma que os dados que você tem conseguem responder.',
    },
    {
      id: 'BE5-M9-Q2', type: 'multiple_choice',
      prompt: 'O que prova que um script de análise é reprodutível?',
      data: { options: [
        { id: 'a', text: 'Rodar inteiro com Source, sem erro.', correct: true },
        { id: 'b', text: 'Ter rodado todas as linhas com Ctrl+Enter.', porque: 'Aos pedaços, numa ordem que ninguém anotou, ele pode depender de algo que não está no script.' },
        { id: 'c', text: 'Ter comentários.', porque: 'Comentário ajuda a ler, e não prova que roda.' },
        { id: 'd', text: 'Ter um gráfico.', porque: 'O gráfico pode ter saído de uma linha que nem está no script.' },
      ]},
      explanation: 'O Source roda do começo ao fim: se dá certo, outra pessoa com os mesmos dados chega nos mesmos números.',
    },
    {
      id: 'BE5-M9-Q3', type: 'scenario',
      prompt: 'A interpretação diz: "a altura causa o aumento do peso". Com só os dados de um ano de uma pessoa, o que está errado?',
      data: { scenarios: [
        { id: 'a', text: 'Afirma causa a partir de correlação.', correct: true },
        { id: 'b', text: 'Usa palavras difíceis demais para a unidade.', porque: 'O problema é o que ela afirma, e não as palavras.' },
        { id: 'c', text: 'Não tem gráfico.', porque: 'Um gráfico não transformaria correlação em causa.' },
        { id: 'd', text: 'Nada está errado.', porque: 'As duas crescem com o tempo: o tempo é a terceira variável.' },
      ]},
      explanation: 'A interpretação diz o que os números mostram e o que eles não permitem afirmar.',
    },
    {
      id: 'BE5-M9-Q4', type: 'multiple_choice',
      prompt: 'Por que a análise precisa de pelo menos dez linhas?',
      data: { options: [
        { id: 'a', text: 'Com poucas, as contas dizem pouco.', correct: true },
        { id: 'b', text: 'O R não lê tabelas com menos de dez linhas.', porque: 'O R lê tabelas de qualquer tamanho.' },
        { id: 'c', text: 'O gráfico não sai.', porque: 'O gráfico sai com poucas linhas também.' },
        { id: 'd', text: 'É uma regra do read.csv().', porque: 'O read.csv() não tem mínimo.' },
      ]},
      explanation: 'Com poucos casos, uma correlação ou uma média mudam muito com um valor só, e a interpretação tem de dizer isso.',
    },
    {
      id: 'BE5-M9-Q5', type: 'true_false',
      prompt: 'Uma boa interpretação diz também o que os resultados não permitem afirmar.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Dizer os limites é o que faz alguém confiar no resto.' },
      ]},
      explanation: 'O que não se pode concluir é parte da conclusão.',
    },
    {
      id: 'BE5-M9-Q6', type: 'scenario',
      prompt: 'Você enviou um CSV com notas como 7,5 e o R leu a coluna como texto. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Escrever as notas com ponto: 7.5.', correct: true },
        { id: 'b', text: 'Apagar a coluna das notas e seguir sem ela.', porque: 'A coluna é o dado: é ela que se quer analisar.' },
        { id: 'c', text: 'Calcular a média assim mesmo.', porque: 'A média de texto não sai.' },
        { id: 'd', text: 'Trocar de linguagem.', porque: 'O problema é a vírgula no arquivo, e não a linguagem.' },
      ]},
      explanation: 'O read.csv() lê o ponto como casa decimal. A vírgula separa colunas no CSV.',
    },
    {
      id: 'BE5-M9-Q7', type: 'multiple_choice',
      prompt: 'Para que serve um comentário com # no script?',
      data: { options: [
        { id: 'a', text: 'Para explicar a quem vai ler.', correct: true },
        { id: 'b', text: 'Para o R rodar mais rápido.', porque: 'O R ignora o comentário: não muda a velocidade.' },
        { id: 'c', text: 'Para mostrar o texto no console.', porque: 'Quem mostra no console é o print, e não o #.' },
        { id: 'd', text: 'Para guardar um valor.', porque: 'Quem guarda é a seta <-.' },
      ]},
      explanation: 'O R pula tudo depois do #. É para quem lê, inclusive você daqui a um mês.',
    },
  ],
};
