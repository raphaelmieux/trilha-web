# A planilha: CC-ES003

O motor de fórmulas, a grade do Excel, a dispersão e a regressão.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A planilha passou a calcular, e é um motor só.** Ela não calculava: `valorDe`
entendia exatamente `=SOMA(A1:B2)` e `=MÉDIA(A1:B2)` e devolvia `#NOME?` para
todo o resto, e o laboratório da AP044 confere a fórmula do total por **prefixo
de texto**. Bastava enquanto o que se cobrava era ter escrito a fórmula.

A CC-ES003 cobra outra coisa. O requisito 7 manda achar, numa planilha
defeituosa, um **número armazenado como texto** — e isso só significa alguma
coisa se a `SOMA` de fato pular a célula e mostrar um total plausível e errado.
O 4.3 manda mostrar *quando* a referência absoluta é necessária, o que só se
entende arrastando a fórmula e vendo as relativas andarem enquanto as travadas
ficam. Nenhuma das duas se mede comparando texto.

`formulas.ts` é o motor, e `valorDe` passou a chamar dele. Dois avaliadores na
mesma base seriam os dois "Word" outra vez, com a divergência aparecendo como
número plausível — a pior forma de aparecer.

**O apóstrofo é o requisito 7 inteiro.** `'1620` é o gesto do Excel para dizer
"isto é texto"; ele aparece na barra de fórmulas e **não** aparece na célula.
Sem essa distinção, "número armazenado como texto" seria um enunciado sem nada
por trás: a `SOMA` somaria tudo e o defeito que a lição manda achar não
existiria. O que denuncia são duas coisas independentes — o alinhamento e a
`CONT.NÚM`, que conta um a menos do que a `CONT.VALORES`. É forma **e** cor
outra vez.

**E o alinhamento perguntava à pessoa errada.** Ele se lia `ehNumero(mostrado)`,
em cima do texto **já impresso** — e imprimir joga fora justamente a distinção
de que ele precisa: um `'1620` imprime `1620`, que é caractere por caractere o
que um número de verdade imprime. Então o motor entendia texto, a `SOMA` pulava
a célula, e a célula ia para a direita com todas as outras.

O estrago era a primeira das duas pistas, que é a que se usa primeiro: a lição
manda olhar a coluna, quem olhava via doze números arrumados e concluía que não
havia defeito ali. Duas pistas existem porque uma sozinha escapa de quem não
repara — com uma só, o requisito 7 passava a depender de alguém lembrar da
`CONT.NÚM`. E nada estourava: coluna bonita, total plausível e errado, que é o
que esta vereda inteira existe para ensinar a desconfiar.

Hoje `alinhamentoDe` recebe o **`Valor`**, e `valorCalculado` é quem o entrega —
`valorDe` passou a ser ele mais `mostrar`. Trocar a assinatura em vez de
acrescentar uma segunda função é a decisão: a antiga era estruturalmente
incapaz de acertar, e deixada de pé seria chamada pelo laboratório seguinte.
O compilador apontou os três lugares.

Nenhum teste sentiu isso por meses porque a AP043 não tem número guardado como
texto — sem apóstrofo em lugar nenhum, `ehNumero(mostrado)` e o tipo do valor
concordam sempre.

**E texto numérico entra na conta e não entra na função.** `=D4+0` devolve 1620
e `=SOMA(D2:D13)` pula a célula. A assimetria é do Excel e não nossa, e é ela
que esconde o defeito: quem confere uma célula por vez não vê nada de errado.
A regra exata é "texto vindo de **faixa** se ignora; texto escrito **direto** no
argumento se converte", e as duas metades são conferidas.

**Três coisas do motor erram calado se escritas do jeito óbvio.** O menos unário
liga mais forte que a potência — `=-2^2` é 4 no Excel, e não −4: copiar a
matemática da escola faria a plataforma discordar do programa que ela imita. A
comparação de texto sai por `localeCompare` em pt-BR e nunca por `<` entre
strings, porque `á` vale 225 em UTF-16 e cairia depois de `z` — numa coluna de
unidades isso põe Águia atrás de Tucano, e quem paga é o PROCV aproximado, que
lê a coluna como ordenada e para na linha errada. E `PROCV` sem o quarto
argumento procura **aproximado**, que é o padrão do Excel: numa tabela fora de
ordem — que é toda tabela digitada à mão — ele devolve a linha errada com toda
a confiança, e acerta em algumas e erra em outras, que é pior do que errar
sempre.

**Referência circular não devolve zero.** O Excel recusa a fórmula numa caixa de
diálogo e deixa zero na célula, com um aviso na barra de status que ninguém lê.
Zero aqui seria o número plausível e errado que esta plataforma existe para não
mostrar, e quem digita `=A1` em A1 é justamente quem não faz ideia do que
aconteceu. A célula diz `Ref. circular` — e a guarda em si não é opcional: sem
ela a recursão trava a aba e leva junto o trabalho da lição inteira.

**O modelo da planilha desceu para `planilha.ts`.** A célula, a grade, a faixa
e o valor moravam em `metasDaAp043.ts`, junto das tarefas daquele laboratório —
e `planilha.ts`, que só tinha as operações, importava de lá: as contas
dependiam das metas de um exercício. Desceram no dia em que a CC-ES003 precisou
da mesma grade com formato de célula, formatação condicional e mais de uma aba,
e desceram **antes** de a cópia existir, que é a decisão de `word.tsx`, de
`explorer.tsx` e do próprio `excel.tsx`. O que ficou em `metasDaAp043.ts` é do
**exercício**: o conteúdo da planilha de partida e o que se cobra dela.

**Uma pasta de trabalho, sete lições.** As sete planilhas da CC-ES003 são abas
de um arquivo só — `Caderno` —, e é o arranjo do `discoDoClube()` da CC-ES001 e
do terminal da CC003, pelo motivo escrito nos dois: sete arquivos diferentes
ensinariam que cada exercício acontece numa planilha de mentira.

**Ordenar mexe nos dados; filtrar e congelar são de tela.** Filtro esconde
linha e nunca apaga nenhuma — e a escondida continua na `SOMA`, que é a lição
que a AP044 já cobra. Ordenar é o contrário: a linha troca de lugar de verdade,
e por isso ela anda **sempre inteira**. Ordenar só a coluna da chave embaralha
o cadastro — o nome de uma unidade passa a ficar ao lado do telefone de outra,
sem erro nenhum e sem volta. É também por isso que `tabela` é **declarada** na
planilha em vez de adivinhada pelo que está preenchido: uma planilha de verdade
tem título solto e bloco de cálculos ao lado, e ordenar "a tabela" adivinhada
levaria o título junto.

**O cabeçalho nunca é escondido pelo filtro.** Sem ele não haveria onde clicar
para tirar o filtro, e a tabela ficaria escondida para sempre — o desbravador
veria a planilha vazia e concluiria que apagou tudo.

**A célula vazia vale zero na formatação condicional, e isso é o Excel.** A
primeira versão a excluía, e estava errada nos dois sentidos. Era **código
morto** — a guarda de "regra sem valor de comparação" já cobria tudo o que ela
alcançava, e a mutação que a apagou não derrubou teste nenhum, que foi como ela
apareceu. E era mentira sobre o programa: no Excel, "menor que 10" pinta a
metade em branco da coluna, e é uma das reclamações mais antigas que a
formatação condicional tem. Simulação que "conserta" isso ensina errado — a
mesma regra no computador do clube acenderia a coluna inteira, sem nada aqui
tendo avisado. A lição de módulo 5 nomeia o caso: a faixa da regra vai até a
última linha com dado, e não até o fim da coluna.

O que **não** casa é a regra com o campo de comparação em branco, e essa guarda
é nossa: `Number('')` é **zero**, e não NaN, então "maior que" em branco
pintaria toda célula positiva da faixa e "igual a" em branco pintaria todas as
vazias. Nos dois casos a planilha fica colorida e a regra parece ter
funcionado. É "zero link não é zero link quebrado" outra vez.

**E vale a última regra que casa, não a primeira.** Regras se empilham, como no
Excel. Devolver a primeira faria a regra recém-criada não pintar nada, e quem
acabou de criá-la concluiria que ela não funciona.

**A CC-ES003 parte de uma pasta de trabalho, e cada lição parte de um estado
dela.** A pasta é uma só — `Inscrições`, `Custos`, `Unidades`, `Orçamento`,
`Conferir` —, mas o módulo 1 recebe a aba de inscrições bagunçada e o módulo 2
recebe a mesma aba **já arrumada**. Começar a segunda lição mandando refazer a
primeira ensinaria que o trabalho anterior não conta, e as quatro tarefas do
módulo 1 apareceriam cumpridas ou não ao acaso. É o campo `documento` da
CC-ES002 outra vez, pelo motivo escrito lá.

**A estrutura vem rotulada; a arrumação, não.** O requisito 3 pede explicar por
que a planilha separa dado bruto, cálculo e apresentação. "Organize como achar
melhor" mediria gosto; uma planilha que chegasse já separada não mediria nada.
Então a zona de Cálculos chega escrita, com os rótulos do que se quer, e o que
se cobra é pôr cada coisa na zona dela. A coluna entre os dois blocos fica
vazia de propósito: é a calha que os separa, e sem ela ordenar os dados levaria
os cálculos junto.

**Arrumar não é apagar.** A tarefa de limpar o bloco de dados exige que os doze
inscritos continuem lá. Sem isso, apagar a tabela inteira deixaria a tarefa
verde — o bloco ficaria "só com dado" por não ter dado nenhum. É "zero link não
é zero link quebrado" aplicado a uma limpeza, e numa lista de tarefas isso é
uma tarefa verde de graça.

**A tarefa confere a função e o resultado, nunca só um dos dois.** Conferir só
o texto deixaria passar `=SOMA(D3:D13)` — a função certa sobre o intervalo
errado, que é o erro de planilha mais comum que existe e o que o requisito 2.1
existe para evitar. Conferir só o número deixaria passar o número digitado.

**E o que separa a fórmula do número digitado é simular a mudança.** A tarefa
"ver a conta se refazer" muda uma diária **dentro da conferência**, olha se o
total acompanhou, e descarta a planilha alterada. Pedir que a mudança aconteça
de verdade obrigaria a lembrar de desfazer, e deixaria a tarefa verde numa
planilha alterada — a lição seguinte partiria de dados errados.

É a mesma conta no módulo 3, e lá ela pega o caso que mais ninguém pega:
`=B4*45`, com o valor da diária digitado dentro da fórmula, sai com os doze
valores certos e passa pelas duas primeiras tarefas. A planilha do ano que vem,
com a diária a 50, sairia inteira errada sem nada acusar.

**O cifrão que a trava cobra é o que a tarefa precisa, e não os dois.**
Arrastando **para baixo**, quem precisa ficar parada é a linha: `B$1` está
certo. Exigir `$B$1` reprovaria uma fórmula correta e ensinaria a decorar a
forma em vez de entender o que cada cifrão faz. A lição explica os dois.

**A função de procura é o PROCX, e o PROCV ficou para leitura.** O requisito
4.5 diz "função de procura" e não nomeia nenhuma. O módulo ensinava o PROCV, e
a lição inteira girava em volta do defeito dele: a tabela fora de ordem e o
quarto argumento que, esquecido, procura aproximado e devolve o conselheiro de
outra unidade. O PROCV é legado — só procura na primeira coluna da tabela,
conta a coluna da resposta por número e procura aproximado por padrão —, e o
PROCX aponta onde procurar e de onde trazer, procura exato sem pedir e tem um
argumento próprio para o que não achou. O dono da plataforma decidiu: a lição
e o laboratório cobram só o PROCX, e o PROCV aparece numa questão de **ler**
planilha antiga, porque é o que o desbravador vai encontrar nas do clube.

Três decisões do laboratório erram calado se invertidas:

- **a tabela vem com o conselheiro à esquerda da unidade**, que é como a
  secretaria a escreve. É a procura que o PROCV não faz sem reorganizar a
  tabela, e a tarefa recusa o PROCV mesmo assim: com a tabela reorganizada ao
  lado, ele acertaria os doze, e a lição deixaria de ser a do PROCX;
- **a Arara não está na tabela**, e o caso de "não encontrado" é por isso.
  Sem ele, o quarto argumento do PROCX seria uma frase que nunca aparece. A
  tarefa cobra o argumento escrito e **não vazio**: `""` deixa a célula em
  branco ao lado de dois desbravadores sem conselheiro, que parece dado que
  ninguém preencheu. A constante `CONSELHEIROS` continua inteira — o correio da
  CC-ES007 a lê —, e quem tira a Arara é o desenho da aba;
- **a lista do FILTRO lê K1**, e a conferência troca a unidade de K1 e olha
  se ela acompanhou. Os nomes digitados e o FILTRO com "Onça" escrito na
  fórmula acertam a primeira conta e erram a segunda. E a célula derramada se
  lê por `valorCalculado`, e não por `mostradoEm`: lida sozinha ela está
  vazia, e a lista teria um nome só.

O FILTRO está aqui, e não ao lado do filtro da guia Dados no módulo 5, porque
ele é procura — "quem é da Onça?" é a pergunta do PROCX com várias respostas.
A teoria e uma questão separam os dois: a função escreve a lista em outro
lugar, o filtro de tela esconde linhas.

**`usaFuncao` procura o nome seguido de parêntese, e não o nome.** `SOMA`
dentro de `SOMASE` casaria, e a tarefa da soma ficaria verde com uma fórmula
que soma condicionalmente — um número plausível a mais.

**A tarefa de formatação condicional confere o que ficou pintado, e não a
regra.** Há mais de uma regra certa — "menor que 3" e "igual a 2" acendem as
mesmas três linhas —, e cobrar uma delas mediria ter adivinhado a nossa. E
conferindo o resultado ela cobra de lambuja o detalhe que a lição existe para
ensinar: a faixa da regra para na última linha com dado. Esticada até o fim da
coluna, a metade em branco acende — célula vazia vale zero, e zero é menor que
três —, e planilha toda colorida não destaca coisa nenhuma.

**Ordenar sem levar a linha inteira não estoura, e não tem volta.** A tabela
continua com doze linhas, doze nomes e doze unidades, todos plausíveis, e cada
nome ao lado da unidade de outro. Por isso a tarefa não confere só que houve
ordenação: confere que os pares continuam de pé.

**O gráfico da CC-ES003 responde outra pergunta que o da AP044.** Lá é
evolução — como a inscrição cresceu mês a mês —, e só a linha responde. Aqui é
**composição**: para onde vai o dinheiro do acampamento, que é o que a pizza
responde. Repetir a pergunta mediria de novo o que já foi medido; ligar
Alimentação a Transporte com um traço afirma que uma virou a outra.

**Total que começa por igual ainda pode ser um número parado.**
`=820+910+1180` começa por `=`, devolve o número certo, e não acompanha nada;
`=33` é a versão curta do mesmo. O requisito 6 pede que nenhum total seja
digitado, e quem mede isso é **mexer num gasto dentro da conferência e olhar
se o total andou** — a mesma conta simulada do módulo 2 e do módulo 7.

**Os três defeitos do requisito 7 são de três naturezas, e é por isso que são
estes três.** A fórmula quebrada **grita**: `#REF!` aparece na célula e é o
único que se acha olhando a tela. O número guardado como texto **não grita**,
e tem duas pistas independentes — encosta à esquerda, e a `CONT.NÚM` conta onze
onde a `CONT.VALORES` conta doze; uma pista sozinha escaparia de quem não
repara em alinhamento. O total digitado à mão **não tem pista nenhuma**: está
certo hoje, e continua mostrando o número de hoje amanhã. É a família do
"número guardado não responde por hoje", a mesma da ofensiva parada em dois
dias.

**E apagar não é consertar.** Apagar a célula do número-como-texto tira o
apóstrofo junto e deixa a coluna com onze valores e um buraco — o defeito
"consertado" virando outro defeito. A conferência pede as duas coisas: sem
apóstrofo, **e** com o número lá.

**O exemplo da teoria declara resultado, e quem o confere é o motor.** É a
mesma trava de `exemplosDePython.test.ts`, pelo mesmo motivo escrito lá:
escrever de cabeça o que uma fórmula devolve erra por pouco e com frequência,
nada estoura, e quem confere a **própria** planilha contra um exemplo errado
conclui que a planilha dele é que está errada. Lá o resultado sai do CPython do
navegador; aqui sai de `formulas.ts`, que é o mesmo motor que responde ao
desbravador — lição e laboratório não podem discordar.

A diferença para a de Python é o contexto. Um programa traz tudo consigo; uma
fórmula só significa alguma coisa sobre uma planilha. A planilha do exemplo era
**desenhada** no texto, com setas, e a grade se declarava no teste; hoje o
exemplo é a tela do Excel fotografada sobre a pasta da excursão de outubro
(`src/exemplos/excursaoDeOutubro.ts`), e a conta se faz sobre essa pasta, pelo
motor. A divisão continua a mesma: a **conta** se faz no teste, e a
**afirmação** se lê da legenda. Mudar a pasta sem refazer as telas reprova, que
é a falha certa — a imagem continuaria mostrando a pasta antiga. E a guarda
contra o vazio cobra o número de tópicos com tela: sem elas, cada trava leria
texto vazio e passaria.

Ela achou, na primeira execução, o alinhamento que perguntava ao texto impresso.

**O roteiro da apresentação lê a forma da fórmula, e não uma árvore.** O
`roteiroDePython.ts` percorre o `ast` porque um programa tem forma livre; uma
fórmula de planilha, nesta vereda, tem um punhado de formas, e são as que as
lições ensinam. Descrever genericamente daria frases que ninguém diz em voz
alta — "aplico a função SOMA ao argumento D3:D14". O preço é que função nova
pede frase nova, e a trava cobra: toda fórmula que as sete lições produzem sai
com frase própria, nunca com a de último recurso.

E a coluna arrastada vira **uma** entrada, e não doze: doze frases idênticas
não são um roteiro, são o que faz alguém parar de ler. Ele fala em primeira
pessoa, porque é para falar, e **descreve sem julgar** — é a mesma trava do
roteiro de Python, pelo mesmo motivo escrito lá.

**A grade do Excel saiu do laboratório que era dono dela.** Ela morava dentro
de `PlanilhaLab.tsx` — cabeçalhos com letra e número, alças de redimensionar,
seleção de faixa por arrasto, edição na célula —, tudo privado à AP043. A
CC-ES003 precisa da mesma grade, e copiá-la é como a plataforma já teve dois
"Word". `GradeDoExcel` é ela, extraída **antes** de a cópia existir: a mesma
decisão de `word.tsx`, de `explorer.tsx` e do próprio `excel.tsx`.

O que ficou em `excel.tsx` é do **programa** — como uma célula se desenha, onde
ficam as alças, o que a faixa selecionada mostra. O que ficou em cada
laboratório é do **exercício**. E ela não guarda estado nenhum: uma grade com
seleção própria obrigaria os dois lados a concordar sobre a mesma célula ativa,
que é a forma mais rápida de mostrarem coisas diferentes.

**Formatação condicional, filtro e congelamento saem do modelo.** A planilha
guarda as regras, o filtro e quantas linhas estão congeladas, então a mesma
grade desenha as duas telas — e a da AP043 simplesmente não tem nenhuma das
três. Sem isso, cada laboratório teria de dizer à grade como pintar, e dois
laboratórios pintariam diferente, que é a razão de a grade existir.

**E as peças novas aparecem pela presença do setter.** É a regra do `aoBuscar`
do Explorador: a alça de preenchimento só existe quando o laboratório passa
`aoPreencher`, e a setinha do filtro quando ele passa `aoAbrirFiltro`. A AP043
não passa nenhum dos dois, e desenhá-los lá prometeria gestos que aquele
laboratório não faz — gesto sem efeito é o que ensina a desconfiar do programa.
A setinha, além disso, só nasce nas colunas da tabela **declarada**: pô-la em
toda coluna prometeria filtrar a coluna vazia da direita.

**Um componente para as sete lições da CC-ES003.** Elas abrem a mesma pasta de
trabalho e usam os mesmos comandos: o que muda é de que estado se parte e o que
se cobra. Sete componentes seriam sete Excel. É o arranjo do
`LaboratorioDeExplorador` sobre `explorer.tsx`, e a escolha do caderno sai de um
`Record` sobre a união — com dois cadernos um ternário funcionava; com sete, o
`else` vira "todo o resto" e a lição nova cai calada na aba do módulo 1. A
oitava não compila até dizer de onde parte e o que cobra.

E o mapa dos cadernos mora **fora do teste**, ao contrário do de Word: quem o
lê é a tela, que monta a lição, **e** a trava, que confere que nenhuma meta
abre verde. Escrito só no teste, a tela repetiria a escolha e as duas
divergiriam no primeiro caderno novo.

**A alça de preenchimento é arrasto, e não clique.** A primeira versão
preenchia no clique e exigia a faixa já selecionada — o gesto ao contrário, que
ninguém que conhece Excel descobriria. Hoje ela começa um arrasto, a faixa
cresce debaixo do ponteiro, e soltar preenche para o lado que andou mais:
arrastar na diagonal é um gesto que o Excel resolve de um jeito só, e adivinhar
o outro faria a coluna aparecer preenchida onde ninguém pediu.

**A AutoSoma para na primeira célula vazia subindo.** Somar tudo o que está
acima pegaria o cabeçalho e o título, e daria erro ou um número maior. É a
conta que o Excel faz, e escrever outra aqui ensinaria um botão que não existe.

**`onPointerEnter` não se testa com `pointerenter`.** O React não escuta esse
evento — ele não borbulha —, e implementa `onPointerEnter` a partir de
`pointerover` na raiz. Uma trava que despachasse `pointerenter` veria a janela
não reagir e acusaria o componente de um defeito que é do teste: foi assim que
a trava de tela da CC-ES003 nasceu vermelha com o navegador verde, em cinco das
sete lições. É irmã do `float` ignorado em item de flex e do `\t` colapsado — o
jsdom mentindo em cima de uma diferença que o navegador não tem.

**Os laboratórios de planilha avisam juntos.** A lembrança do aviso de tela
pequena é por programa imitado, e o da AP043 dizia `programa="planilha"`
enquanto o da AP044 dizia `"excel"`: quem dispensava o aviso num era avisado de
novo no outro. Eram três quando isto se escreveu e hoje são cinco — as duas
trilhas, a CC-ES003, a CC-ES008 e a CC-ES009 —, então o estrago de uma chave
por laboratório seria de cinco avisos, e aviso que volta é o que ensina a
pessoa a não ler avisos. O nome do programa é `"excel"` em todos, e
`gradeDoExcel.test.tsx` cobra de cada um os mesmos gestos de teclado pela mesma
razão.

**A dispersão era uma dispersão só de nome.** Ela desenhava os pontos em
posições igualmente espaçadas pela **ordem da linha**, com o rótulo da linha
embaixo — nunca lia a segunda variável. O sintoma é que ela **muda de forma
quando alguém ordena a tabela**, e a dispersão de verdade é imune a isso: é a
mesma nuvem em qualquer ordem, porque a posição de cada ponto sai do dado e não
da linha em que ele está. Com o índice no lugar do x, o requisito 5.1 da
CC-ES010 — "dispersão entre duas variáveis" — seria um tipo de gráfico que
nunca lê a segunda.

Nada disso estourava, que é a família inteira: um gráfico errado continua sendo
um gráfico. Por isso ela é o único tipo que **não lê rótulo** — nos outros três
a primeira coluna nomeia a categoria, nela as duas colunas são medidas —, e por
isso `pontosDaDispersao` é outra função e não um parâmetro de
`pontosDoGrafico`: os dois retornos têm formas diferentes, e uma união faria
cada leitor lembrar qual veio.

E os dois eixos dela começam no **menor valor observado**, e não em zero — que
é o contrário do que o eixo de uma coluna faz, e é o que o Excel faz numa
dispersão. Forçar o zero espremeria a nuvem de alturas entre 1,05 e 1,79 num
canto do desenho, e a relação que a lição manda ver sumiria.

**A linha de tendência é elemento do gráfico, e a equação é outra caixa.** No
Excel são duas: Elementos do Gráfico → Linha de Tendência, e "Exibir Equação no
gráfico". Dá para ver a reta sem nunca ler a equação dela, que é o que quase
todo mundo faz — e o requisito 5.3 pede as duas metades, "ajustar a linha **e
obter sua equação**". Uma dispersão que já viesse com a reta apagaria o
primeiro gesto; uma reta que já viesse com a equação apagaria o segundo.

Por causa disso o `aria-label` só dita a equação quando a caixa dela está
marcada. Ditá-la assim que a reta existe entregaria metade do requisito de
graça, e entregaria **só a quem usa leitor de tela** — que é a decisão da lista
da nuvem da CC-ES006, que não escreve o papel de ninguém nem como texto para
leitor de tela. Vendo ou ouvindo, recebe-se o mesmo: a reta sem a equação.

**A ordem dos argumentos da regressão é a armadilha, e ela é do Excel.**
`CORREL` é simétrica — trocar as duas faixas devolve o mesmo número, porque a
correlação não tem lado. `INCLINAÇÃO`, `INTERCEPÇÃO` e `RQUAD` não são: elas
recebem **o y primeiro**, e trocá-las devolve a reta ao contrário, com cara de
reta certa. Quem escreve `=INCLINAÇÃO(idades; alturas)` pensando "idade explica
altura" recebe a inclinação de idade sobre altura, que é outra reta, sem erro
nenhum. Escrever as quatro com a mesma ordem "arrumaria" isso e ensinaria uma
planilha que não existe.

`RQUAD` é o quadrado de `CORREL`, e não uma conta à parte — duas
implementações da mesma coisa divergiriam no primeiro ajuste, e a divergência
apareceria como dois números plausíveis para a mesma qualidade de ajuste. E
`PREVISÃO` responde para **qualquer** x, inclusive muito fora do intervalo
observado, com a mesma cara de certeza: é por ela que o requisito 5.4 acontece,
e recusar a extrapolação seria a plataforma protegendo de um erro que a
planilha do clube não protege.

O par cai **inteiro** quando qualquer um dos dois lados não é número, nos dois
lugares que fazem pares (`paresDe` em `formulas.ts` e `pontosDaDispersao` em
`planilha.ts`). Descartar meio par desalinharia todo o resto — a altura de uma
linha passaria a ser comparada com a idade da seguinte —, e substituir o lado
que falta por zero é a forma que mais engana: ela não desalinha nada e planta
um ponto em cima do eixo, que puxa a reta para baixo sem nada na tela
explicando. Faixas de tamanhos diferentes são `#N/D`, e não a conta do menor:
cortar no menor responderia sobre parte da base sem dizer que parte.

E a reta que a **janela** desenha não é a que o **motor** calcula: `excel.tsx`
é da janela e não importa o motor do exercício, então a conta está escrita nos
dois. Elas se conferem uma contra a outra, como número e não como texto — os
dois formatadores são outros, o do eixo dá uma casa e o da célula dá duas, e
comparar as cadeias conferiria a formatação em vez da conta.
