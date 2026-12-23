# Dados: CC-ES008 e CC-ES009

O formulário, a tabela dinâmica e o caderno da análise.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A CC-ES008 abre quatro telas, e a lição começa em uma delas.** Construtor de
formulários, planilha, editor de texto simples e a tela da plataforma do módulo
8. Onde a lição **começa** e onde ela **acaba** não são a mesma coisa: o módulo
6 parte da planilha, exporta o CSV e termina no editor, que é onde se vê o que
o arquivo de fato é. Por isso `LICOES_DA_CC_ES008` diz o programa de partida e
o componente guarda a tela de agora — um campo só diria que a lição acontece
num programa e ficaria mentindo na metade dela.

**Dois programas abertos querem dizer barra de tarefas.** É a regra do
laboratório de compactar da AP041, e só o módulo 6 a aciona: a planilha que
exporta e o editor que mostra o que saiu. Nas outras sete lições ela não
aparece, porque prometeria caminho para um programa que a lição não usa.

O editor é arquivo à parte — `blocoDeNotas.tsx` — pela razão do
`digitalizador.tsx`, e não porque uma cópia esteja a caminho: escrever um editor
de texto dentro do componente da lição faria daquele componente duas coisas. E
ele abre o arquivo **só de leitura**, por dois motivos que se somam: o CSV é o
retrato que saiu da planilha, e consertar dentro dele deixa os dois
discordando — é o PDF que congela, da CC-ES004 —; e num editor que aceitasse
digitação, digitar a aspa à mão fecharia a tarefa sem nada ter sido provocado.

**A fórmula passou a atravessar a aba, porque o requisito 3 manda.** Ele pede
a base numa aba e o total na outra, e `=SOMA(Respostas!E2:E17)` respondia
`#NOME?`: a lição pedia uma fórmula quebrada, e a tarefa ficava verde porque o
que ela confere é o texto. `Bruto` ganhou a aba — `(linha, coluna, aba?)` —,
`Ref` também, e a chave do cache junto; ausente, a aba continua sendo a de quem
escreveu, que é o que toda planilha de uma aba só sempre foi. O que separa
`Respostas!E2` de `SOMA(` é a exclamação, e é no tokenizador que se decide.

De lambuja apareceu a lição do módulo 5 inteira desenhada: a `SOMA` que
atravessa dá **38**, e o total digitado à mão ao lado dá **42**. Os dois
plausíveis, e a diferença são as duas diárias escritas com ponto.

**O relatório de tabela dinâmica recusa a digitação, e não a engole.** Ele é
desenhado por cima das células — está no modelo, como o filtro e a formatação
condicional, e por isso quem o pinta é a grade. Sem a guarda, digitar ali grava
por baixo: o texto entra na célula, o resumo continua desenhado em cima, e o
que foi escrito não aparece em lugar nenhum. `celulaProtegida` é opcional no
gancho, e só a CC-ES008 a passa; ela **avisa em vez de agir**, que é a decisão
do "selecione primeiro" do laboratório de Word.

**Três defeitos de layout que só o navegador mostra.** A área de trabalho era
`position: absolute` com inset zero, e inset mede o bloco de contenção — que
ali é a tela inteira, e não o miolo da moldura: o Excel passava **por baixo** do
painel de tarefas da plataforma, com a barra de tarefas atravessando a tela.
Depois de virar item de flex, ela precisou ser **coluna** e não fileira: numa
fileira o eixo principal é o horizontal, o item herda `min-width: auto` e se
recusa a encolher abaixo do conteúdo, e a grade larga empurrava a janela trinta
pixels para fora. E, sem barra de tarefas, a janela era filha de uma `div` sem
classe no meio do flex: ela parava vinte e quatro pixels antes do fim e as abas
das planilhas subiam para dentro da cápsula de tarefas — meio escondidas, numa
vereda cuja matéria é trocar de aba.

**O aviso de tela pequena mente numa tela que não imita programa.** Ele diz,
com todas as letras, que o laboratório imita um programa de computador e que no
celular os botões encolhem. O módulo 8 é uma lista de perguntas a classificar e
uma escolha a fazer: a frase é falsa, e ela manda a pessoa procurar um
computador para uma tela que funciona perfeitamente no telefone dela.
`imitaPrograma` é o que a moldura passou a perguntar, e é `true` por omissão —
laboratório que não imita nada continua sendo tela da plataforma, e tela da
plataforma não avisa nada sobre programa nenhum.

**A CC-ES009 abre duas telas, e a lição diz em qual ela começa.** A planilha é
o Excel de sempre — `excel.tsx` mais `useGradeDoExcel`, a base numa aba e os
cálculos na outra — e a outra é o **caderno da análise**, que é da plataforma.

Ele existe porque sete das dez lições terminam numa coisa que o Excel não tem
onde guardar: dizer em qual coluna a média descreve mal, julgar um valor de
ponta, escrever por que aquele gráfico responde àquela pergunta. Não há botão
de planilha nenhuma que faça isso, e desenhar um dentro da faixa seria pôr
coisa nossa dentro do programa imitado — o contrário do que a moldura existe
para fazer. É a razão pela qual o módulo 1 e os módulos 10 e 11 são tela da
plataforma inteira, como o módulo 8 da CC-ES008: laboratório que não imita nada
continua sendo tela da plataforma.

O caderno não é um sexto programa: é a folha ao lado da planilha, que é onde a
análise de verdade acontece. A travessia mora no painel de tarefas, onde as
coisas da plataforma já moram, e ela existe nos dois sentidos — quem escreve no
caderno cita números, e eles saem da aba Cálculos e não de memória. O módulo 2
não tem caderno, e por isso não oferece a travessia: um botão que abrisse uma
folha em branco prometeria trabalho que a lição não pede, que é a regra do
`aoBuscar` do Explorador aplicada à própria plataforma.

**A mudança do dado se vê num lugar só, e ele não é a célula.** A descoberta do
módulo 2 — ver a conta se refazer quando um dado muda — estava pendurada num
`aoConfirmar` da grade, que só enxerga a edição feita **dentro** da célula.
Quem escrevia pela barra de fórmulas, que é onde se escreve numa planilha,
passava por fora: a tarefa não fechava para ninguém, com o motor inteiramente
correto. Hoje a leitura está dentro do `mudar` do laboratório, por onde toda
mudança da planilha passa — e de lambuja ela cobre o Delete e o colar.

Quem achou foi a trava que clica, e é o defeito que ela existe para achar:
trava de motor não é trava de tela.

**Classificar a base não é mexer nela, e as duas contas são a mesma.** Duas
lições mandam ordenar a coluna e olhar as duas pontas, e ordenar leva a linha
inteira: nenhum registro muda, só a ordem deles. `assinaturaDaBase` compara as
linhas como **conjunto** por isso, e quem seguisse o passo a passo via duas
tarefas ficarem vermelhas por ter feito exatamente o que a lição pediu, sem
nada na tela explicando. Apagar uma linha, digitar por cima e limpar uma célula
continuam aparecendo, porque o conjunto muda nos três.

Ela é exportada, e é decisão: a meta pergunta "a base continua inteira?" e a
tela pergunta "o dado acabou de mudar?" — são a mesma leitura de dois lados, e
duas cópias divergiriam no primeiro ajuste com a divergência aparecendo como
tarefa que não fecha com a planilha certa na tela.

**O Ctrl+Z desfaz a planilha, e não o que a pessoa viu.** O gesto é da própria
lição: mexe-se num dado, olha-se a média andar, e devolve-se o dado ao que era.
Levando a descoberta junto, o passo final do passo a passo apagaria a única
coisa que a tarefa mede — a lista fechava e abria de novo no mesmo toque.

Gravar a descoberta fora do histórico não bastou, e é a parte que não se
adivinha: desfazer troca o presente **inteiro** pelo passado guardado, e o
passado é de antes de ela existir. As duas coisas são necessárias — fora do
histórico, para que um toque desfaça uma digitação só; e trazida adiante pelo
desfazer, porque descoberta é monotônica e o que se viu, viu-se.

**A caixa do gráfico abre com os eixos vazios.** O Excel nomeia a série pelo
cabeçalho da faixa e não escreve título de eixo nenhum — quem quer isso vai em
Elementos do Gráfico e digita. A primeira versão daqui trazia os cabeçalhos
prontos, o que entregava de graça a tarefa dos eixos, e ela existe justamente
porque gráfico sem eixo identificado não afirma nada. A pergunta da aba, essa,
a caixa repete: ela é o enunciado, e qual desenho a responde continua sendo
decisão de quem escolhe.

**A tabela dinâmica pousa ao lado do dado, e não em cima dele.**
`resumoConfere` não olha para `em`, então o relatório nascendo em A1 passava nas
travas — cobrindo o cabeçalho e as primeiras respostas da própria base que a
lição manda comparar com ele. A solução de referência o põe exatamente onde a
tela o põe: escrita de um jeito na trava e de outro na tela, é a divergência que
ninguém vê até alguém clicar.

**Os números que a teoria da CC-ES009 cita saem da base, e são conferidos.**
É a trava de `exemplosDePython.test.ts` e de `exemplosDePlanilha.test.ts` pela
terceira vez, e aqui a superfície é maior do que nas duas: esta vereda inteira
fala de números de uma base concreta. A média da idade aparece na teoria do
módulo 2, na do 3 e em três questões; a taxa do Falcão aparece na teoria do 6 e
em duas questões do 11. Mexer num inscrito muda todas, e nenhuma delas
reclamaria.

A divisão é a de `exemplosDePlanilha`: a **conta** se declara na trava e a
**afirmação** se lê da lição, então o número que o desbravador vê nunca é o que
o teste escreveu. O que ela não faz é varrer o texto atrás de números soltos —
isso seria máquina frágil que um dia para de achar o que procura e aprova tudo
calada. Cada afirmação é declarada, com piso na tabela e cobrança de que toda
entrada seja encontrada.

E há **duas** formas de número, de propósito. Onde ele é resultado que se
compara com a tela, a forma é a da plataforma — `mostrarNumero`, duas casas.
Onde ele só se lê na prosa, é a da prosa: a cerca de Tukey não aparece em
célula nenhuma, e cobrar "18,50" ali obrigaria a lição a escrever um zero que
ninguém escreve.

Ela achou três coisas na primeira execução, e a terceira não era de forma: a
questão sobre "quantos ficam **abaixo** da média" citava na explicação os
números de "quantos **chegam**" — 22 e 19 no lugar de 26 e 29 —, e a
alternativa certa dizia que os dois passam da metade, o que é verdade de um par
e falso do outro. Uma questão inteira em desacordo consigo mesma, com todos os
números plausíveis. Hoje as duas metades falam de "quantos chegam", que é a
conta que o laboratório de fato pede.
