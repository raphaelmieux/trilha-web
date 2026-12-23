# A janela do Office

A casca comum do Word, do Excel, do PowerPoint e do Access, e a edição com cursor e teclado.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**Word, Excel, PowerPoint e Access são uma janela só, e ela mora em
`office.tsx`.** Cada um desenhava a própria moldura, e as quatro já tinham
divergido onde mais se vê: o Word e o Excel tinham a barra de título clara do
Microsoft 365, o PowerPoint a tinha laranja e o Access vermelha, do tema
colorido do Office 2016. Quem saía da apresentação para a planilha via dois
pacotes Office no mesmo computador. É a decisão de `word.tsx`, um andar acima:
a barra de título com o acesso rápido (AutoSalvamento, Salvar, Desfazer,
Refazer), a fileira de guias com Comentários e Compartilhar na ponta, a faixa
em cartão branco de cantos redondos, a barra de status com os modos de exibição
e o zoom. O que muda é a cor e o que vai dentro da faixa.

As classes antigas continuam (`wd-guia`, `pl-titulo`, `pp-status`): as travas
de cada laboratório as procuram, e a peça nova as recebe por parâmetro em vez de
inventar outras.

**Guia que o exercício não usa abre assim mesmo.** Ela aparecia cinza, e o
clique respondia com um aviso. Programa nenhum tem guia cinza: quem abria
"Layout" por curiosidade recebia um muro, e muro ensina a andar no trilho.
Hoje toda guia abre a faixa inteira do programa de verdade — os grupos, os
nomes e os botões em português —, e o aviso só chega no botão. As faixas moram
em `faixasDoOffice.ts`, que é dado e não tela.

Isso acontece na fileira de guias, e não em cada laboratório. Ela guarda qual
guia está sendo espiada e desenha a faixa dela logo abaixo de si; a faixa do
laboratório, que vem logo depois na marcação, se esconde pela folha
(`.of-faixa-padrao + .wd-faixa`). Vinte e cinco laboratórios ganharam o
comportamento sem mudar uma linha — e por isso `office.test.tsx` lê o fonte de
cada um e cobra que a faixa seja a irmã seguinte da fileira: qualquer coisa
posta entre as duas mostraria duas faixas empilhadas, sem erro nenhum.

**E a faixa do laboratório é completada com os grupos que faltam.** Cada
laboratório desenha os grupos de que o exercício precisa, e só eles: a faixa de
Início do Word saía com quatro grupos onde o programa tem oito, e a do Excel
com seis botões sem nome. Faixa magra ensina que o resto não existe. A fileira
de guias lê os nomes dos grupos que a faixa irmã desenhou, põe os do programa
que não estão lá por portal dentro dela e ordena todos por `order`, na ordem do
programa de verdade. Três detalhes erram calado:

- **nome encurtado é o mesmo grupo.** "Classificar" é o começo de "Classificar
  e Filtrar", e "Editando" é o nome que o laboratório deu ao grupo Edição: pôr
  o do programa ao lado daria dois grupos para os mesmos botões;
- **comando que o laboratório já desenhou não se repete.** O do exercício é o
  que funciona; repeti-lo como enfeite poria na mesma faixa dois "Atualizar
  Tudo", um que faz e outro que avisa — e a trava que procura pelo `title`
  acharia o que avisa, que vem antes no DOM depois que a faixa troca de guia;
- **a faixa muda sem a fileira saber** — um grupo que aparece com o cursor na
  tabela —, e por isso um `MutationObserver` relê os nomes. Os grupos que ele
  mesmo pôs ficam fora da leitura, senão a releitura não pararia.

**Negrito é N, e Sublinhado é S.** O ícone de "bold" dos pacotes de ícones é um
B, e um B na faixa manda procurar uma letra que o computador do clube não
mostra. `IconeNegrito`, `IconeItalico` e `IconeSublinhado` moram em
`office.tsx`, e os atalhos escritos nas dicas são os do Office em português:
Ctrl+N, Ctrl+I, Ctrl+S, e Ctrl+B para salvar.

**A barra de status do Excel conta a seleção, e não escreve o endereço.** Ela
mostrava "A1" no canto, que é o que a caixa de nome já diz e o Excel não
repete. O que ele mostra ali, com mais de uma célula preenchida selecionada, é
Média, Contagem e Soma — e é o primeiro lugar em que o número guardado como
texto se denuncia sem fórmula nenhuma: a Contagem conta a célula e a Soma não.
`contaDaSelecao` mora em `planilha.ts`, e o `BarraDeStatusDoExcel` guarda o que
o laboratório escreve num bloco próprio, porque a trava da AP044 procura o
último `span` dele.

**O Word das operações de arquivo era um terceiro Word.** A janela do editor
dentro do laboratório de compactar desenhava a fileira de guias à mão, e a
primeira guia dela se chamava "Página Inicial" — em todo outro laboratório de
Word ela é "Início". Hoje é a `GuiasDoWord`, com a guia Arquivo abrindo os
bastidores.

**E a frase de "não faz parte" saía dobrada em seis laboratórios.** Eles
passavam à fileira de guias e aos enfeites da faixa uma função que embrulha um
**nome** numa frase, e as duas peças já entregavam a frase pronta: "Itálico
existe no Word de verdade, e está aqui para a faixa ficar igual — mas não faz
parte deste exercício. existe no Word de verdade…". Agora as peças do Office
têm os dois canais separados — `aoAvisar` recebe o recado pronto, e
`aoNaoFazParte`, quando o laboratório o entrega, recebe só o nome do comando.

**O Word se edita com cursor, e não escolhendo parágrafo.** Os laboratórios de
Word se pareciam com o Word e não funcionavam como ele: clicava-se num
parágrafo, ele ganhava um contorno, e os botões agiam sobre o parágrafo
inteiro. Juntar duas linhas do endereço com quebra de linha era um botão da
faixa, "Juntar com Quebra de Linha", porque não havia onde apertar Shift+Enter;
apagar um parágrafo vazio era outro botão, porque não havia Backspace. O
desbravador aprendia um programa que não existe, e o gesto que a lição pedia
nunca acontecia.

A folha agora é `contenteditable`, e o cursor é o do próprio navegador: setas,
Home, End, Shift+seta, clique duplo, arrasto e as alças de seleção do celular
fazem o que fazem no Word, de graça. O que o navegador **não** faz é escrever:
toda tecla que mudaria o texto é parada (`keydown` para Enter, Backspace,
Delete e Tab; `beforeinput` para o resto, que é por onde o teclado do celular
passa), vira um comando de `edicao.ts`, e a folha se redesenha do modelo. Se o
DOM fosse a fonte da verdade, o Ctrl+B do Chrome poria um `<b>` dentro de um
trecho, e as metas leriam um documento que a tela não mostra. A composição —
acento de tecla morta, teclado do celular — não se pode impedir: deixa-se
compor, o resultado entra pelo caminho de sempre e a folha é remontada.

`cursorNaFolha.ts` traduz o cursor do navegador para posição do modelo, e
`useEdicaoDoWord` guarda o cursor, a formatação pendente e o Ctrl+Z. O
laboratório continua dono do documento, e os comandos dele passam por `mudar`
para entrar no mesmo desfazer das teclas.

Três decisões do motor erram calado se invertidas:

- **a posição conta unidades**: letra, quebra de linha e campo valem uma cada.
  O campo é um só, e o cursor pula a "Figura 1" inteira — entrar nele e
  digitar apagaria a diferença entre o número calculado e o digitado;
- **o pedaço de antes fica com o id**: partir um trecho deixa o original à
  esquerda, e o Enter no começo de um parágrafo cria o vazio **antes** dele.
  Metas e comentários seguem id; com o texto empurrado para um id novo, abrir
  uma linha acima da assinatura faria a meta da assinatura deixar de achá-la;
- **tirar o negrito apaga o negrito direto**, em vez de gravar "negrito:
  falso". Gravar o falso deixaria formatação direta para sempre, e a meta que
  pede o documento sem ela nunca fecharia para quem desfez à mão.

A formatação vale para a seleção, como no Word: sem seleção, dentro de uma
palavra, vale para a palavra; num espaço, fica pendente para o que se digitar.
O estilo de parágrafo vale para todo parágrafo que a seleção toca. A borracha
("Limpar Toda a Formatação") tira também o estilo, e o Ctrl+Espaço tira só a de
caractere — a diferença é do programa, e a lição do módulo 1 da CC-ES002 a usa.
Com o controle de alterações ligado, o que se digita sai marcado e o que se
apaga sai riscado; o que o próprio autor acabou de inserir sai de verdade.

**As metas leem o texto, e não o id do trecho de partida.** Com seleção de
verdade, quem arrasta sobre "até 20 de junho" pega uma letra a mais ou a menos,
e o motor parte os trechos onde a seleção começa e acaba. Uma meta presa ao id
aprovaria quem pegou a mais e reprovaria quem começou um caractere depois.
Pelo mesmo motivo as soluções de referência das travas são feitas com as
mesmas chamadas do motor que as teclas fazem, e as travas que clicam digitam
por `tecladoDaFolha.ts`, que dispara os eventos que o navegador dispararia.

**A fonte do documento veste o papel, e não a janela.** Ela ia no `style` da
janela inteira, e escolher Georgia na circular trocava a letra da faixa, das
guias e da barra de título junto. A letra do papel também passou a ser medida
em pontos da folha: 11 no estilo é 11 pontos, e desenhado como 11 px o texto
saía do tamanho de uma folha com zoom de 80%.

**O ¶ da folha editável é desenhado pela folha de estilo.** Ele era um
elemento que não se edita no fim do parágrafo, e num parágrafo vazio o Chromium
tirava o cursor dali: o Enter abria a linha nova e o que se digitava ia para o
começo da de baixo. Quem viu foi o Chromium; no jsdom não há cursor para
empurrar.

**O botão da faixa não rouba o foco.** `BotaoDaFaixa` impede o `mousedown`,
senão clicar em Negrito tiraria o cursor do documento e a seleção sumiria antes
de o botão agir. Quem desenha botão de faixa à mão precisa fazer o mesmo.

**Os atalhos são os do programa imitado.** O Word em português é Ctrl+N, Ctrl+I
e Ctrl+S; o editor de navegador da CC-ES006 não traduz nada e é Ctrl+B, Ctrl+I
e Ctrl+U. A folha recebe `atalhos` do gancho, e o Ctrl+B do Word é parado sem
fazer nada — no Chrome ele escreveria `<b>` no DOM.

**A AP042 e a AP043 escrevem na mesma folha.** Os dois laboratórios de Word
das trilhas ficaram para trás quando a folha ganhou cursor: um escolhia
parágrafo num menu, o outro tinha painel próprio de margens fora da faixa. Hoje
os dois são a folha de `word.tsx` com `useEdicaoDoWord`, e as metas moram em
`metasDaAp042.ts` e `metasDaAp043.ts`, lendo o documento e não o clique.

**Parágrafo é formato do parágrafo, e lista é número calculado.** Alinhamento,
entrelinha, recuo e lista moram em `Paragrafo.formato`, e não nos trechos: no
Word eles valem para o parágrafo inteiro, e guardá-los letra a letra deixaria
meio parágrafo centralizado. O marcador e o número **não são texto** — saem de
`marcadorDaLista`, contando os vizinhos, e a folha os desenha por `::before` a
partir de `data-marcador`. Número digitado à mão é a armadilha do "Figura 1"
outra vez: apagar o item 2 deixaria um 1 e um 3.

E os comandos de parágrafo valem para **todo parágrafo que a seleção toca**, por
`paragrafosAlcancados`. Um clique triplo seleciona o título e pega o começo do
parágrafo seguinte na posição zero; contado como tocado, o Ctrl+E centralizava
os dois. Posição zero do último não conta, que é o que o Word faz.

**A folha tem tamanho, orientação e margem, e é do documento.** `Doc.pagina`,
com as medidas reais em centímetros: A4 é 21 × 29,7, Carta é 21,59 × 27,94, e
as margens Estreita, Moderada, Normal e Larga são as do Word. Um painel da
plataforma ao lado da folha ensinava a procurar margem no lugar errado; ela mora
em Layout › Configurar Página, e a folha muda de forma na hora.

**A área de transferência é do Word, e não do navegador.** Copiar guarda um
fragmento com a formatação (`fragmentoDaSelecao`), colar o insere pelo motor
(`colarFragmento`). O navegador colaria HTML de qualquer lugar e o modelo não o
leria — a tela mostraria o que o documento não tem.

**O botão direito da folha é o menu do Word, e não o do navegador.** Sem ele, o
clique direito abria "Salvar página como" e "Inspecionar" em cima do documento
— que é o primeiro lugar onde quem não sabe atalho procura Copiar. O menu traz a
mini barra (Negrito, Itálico, Sublinhado) e Recortar, Copiar e Colar, que
passam pelo motor como as teclas; Recortar e Copiar ficam desligados sem
seleção, porque é o que o Word faz e porque agir sobre nada pareceria funcionar.
Ele vai para o `body`, sem véu: não tem nada que precisar cobrir, e fecha no
clique fora, no Esc e na rolagem.

Três gestos que só se notam quando faltam:

- **arrastar numa linha só é seleção, e não clique.** A folha reconhecia o
  clique pela seleção "velha" e a recolhia: arrastar sobre duas palavras da
  mesma linha selecionava e desfazia no mesmo gesto. Hoje o `mousedown` guarda
  o ponto, e mais de três pixels até o `click` é arrasto;
- **Ctrl+] e Ctrl+[ mudam um ponto por vez**, e o Ctrl+Shift+> sobe pela escada
  de tamanhos. São dois atalhos no Word e os dois existem aqui. Voltar ao
  tamanho do estilo apaga a direta, pela regra de tirar o negrito;
- **na tabela, Tab anda e o Tab da última célula abre uma linha**, e as setas
  sobem e descem. O Tab saía da tabela e caía na faixa, e preencher uma tabela
  pedia o mouse a cada célula. Inserir a tabela já põe o cursor na primeira.

**O Excel tem modos, e a barra de status diz qual.** Pronto, Inserir, Editar e
Apontar, como no programa: de onde a edição começou decide o que a seta faz.
Escrevendo uma fórmula logo depois de `=`, de um operador, de `(` ou de `;`, a
seta e o clique **apontam** — escrevem a referência no texto, e cada referência
da fórmula ganha o contorno da sua cor na grade. Depois de um número, clicar
noutra célula é sair da edição. As regras puras moram em `teclasDaPlanilha.ts`:

- **F4 gira em quatro passos**, `A1` → `$A$1` → `A$1` → `$A1`, e não liga e
  desliga: o cifrão só da linha é o que a CC-ES003 cobra ao arrastar para
  baixo, e um botão de dois estados nunca o produziria. `LOG10(` não é
  referência, e o F4 não o toca;
- **Ctrl+seta para na borda do bloco de dados**, e não na da grade;
- **Tab e depois Enter volta à coluna de onde o Tab começou**, que é como se
  preenche uma tabela linha a linha sem tirar a mão do teclado.

**Copiar marca a origem, e recortar só tira quando cola.** O Excel desenha a
borda tracejada em volta do que foi copiado ou recortado, e o Esc a tira. O
recortado continua na origem até o Ctrl+V: recortar e desistir não custa o
dado, e a primeira versão daqui o apagava no Ctrl+X. Colar uma cópia transpõe as
referências relativas da fórmula pela distância, como arrastar a alça;
mover não transpõe, porque a fórmula que foi levada continua apontando para as
mesmas células. As bordas são `::after` com um lado por classe — escritas como
fundo, a segunda classe da mesma célula apagaria o lado da primeira.

**A planilha sabe o que é uma data, e data é número.** Ela não sabia: 08/11/2026
digitado ficava texto — encostava à esquerda, não ordenava (02/10 vinha antes
de 10/09, pela letra) e não fazia conta —, que é o número guardado como texto
da CC-ES003 com barras no meio. Hoje é como no Excel: a data é o número de
dias desde 30/12/1899, e o que a célula mostra é só o formato por cima. Mudar a
coluna para Geral faz aparecer 46334, e isso não é defeito, é o que a data é
por dentro. As regras moram em `datas.ts`, e o dia de hoje é o de Brasília, do
mesmo relógio da ofensiva — que saiu de `ofensiva.ts` para `diaEmBrasilia.ts`
e continua reexportado de lá, porque `ofensiva.ts` importa o currículo inteiro
e a planilha não pode arrastá-lo junto.

Cinco decisões erram calado se invertidas:

- **o dia que não existe continua texto.** 31/02/2026 não vira 03/03 calado:
  seria a planilha inventando uma data que ninguém escreveu;
- **o formato de data é gravado ao confirmar, e não deduzido ao mostrar.** A
  data digitada, o `=HOJE()`, o `=DATA(...)` e a data mais um número ganham o
  formato na célula, que fica nela — escrever 5 por cima de uma data mostra
  05/01/1900, como no Excel. Deduzido na hora de mostrar, ele passaria por
  cima de quem escolheu Geral de propósito, e o Ctrl+Shift+~ não mudaria nada
  na tela. Foi o Chromium que mostrou;
- **duas datas na mesma conta não herdam o formato.** `=B2-A2` é uma
  quantidade de dias, e mostrá-la como 03/01/1900 seria o defeito que todo
  mundo já viu e ninguém entendeu;
- **DIAS recebe o fim primeiro e DATADIF o começo**, cada uma com a sua ordem,
  como no Excel — arrumar uma para ficar igual à outra ensinaria uma planilha
  que não existe. E DATADIF conta anos **completos**: quem nasceu em
  14/11/2014 tem 11 anos em 08/11/2026, e `=ANO(B1)-ANO(A1)` dá 12, que é o
  número plausível e errado que ela existe para não dar. As unidades são as
  letras do inglês mesmo no Excel em português, "Y", "M" e "D", e "A" dá
  `#NÚM!` lá e aqui;
- **os números antes de março de 1900 carregam o dia que não existiu.** O
  Excel conta um 29/02/1900, e é ali que cai o número pequeno numa célula com
  formato de data: 5 é 05/01/1900 no Excel, e mostrar 04/01, que é o dia
  certo, faria a planilha discordar do programa justamente no caso que a
  pessoa vai encontrar.

Os gestos são os do Excel: o ano se completa ao confirmar (15/7 vira
15/07/2026, senão a célula mudaria de ano sozinha no réveillon), Ctrl+; escreve
a data de hoje, a alça **anda os dias** em vez de copiar a mesma data, e
Ctrl+Shift+#, $, % e ~ trocam o formato — lidos pela tecla física, porque o
til do teclado brasileiro é tecla morta. A lista de funções ganhou HOJE, DATA,
DIA, MÊS, ANO, DIAS e DIA.DA.SEMANA; DATADIF calcula e fica fora da lista,
porque o Excel a esconde.

**A lista de funções e a dica de sintaxe são do Excel.** Digitar `=SO` abre a
lista com SOMA e SOMASE; as setas escolhem, o Tab escreve o nome com o
parêntese aberto, e o Esc fecha só a lista — o segundo Esc desiste da edição.
Com o parêntese aberto aparece o molde, `SOMA(núm1; [núm2]; ...)`, com o
argumento da vez em negrito: é ali que o ponto e vírgula brasileiro está
escrito. O catálogo (`ajudaDeFormulas.ts`) é só o que `formulas.ts` calcula:
sugerir uma função que o motor responde com `#NOME?` seria a plataforma
ensinando a fórmula errada, e `ajudaDeFormulas.test.ts` confere cada nome.

**E a procura que a lista oferece é o PROCX, em toda planilha.** A lista ia em
ordem alfabética, e `=PROC` com Tab escrevia PROCV só porque V vem antes de X:
em todo simulador de Excel da plataforma — as duas trilhas e as veredas — o
atalho ensinava a função que a CC-ES003 manda deixar. A antiga declara
`substituidaPor` no catálogo, vai para o fim da lista e diz na descrição que é
antiga e qual usar. Ela continua no catálogo e no motor, porque as planilhas
do clube ainda a têm e quem as abre precisa ler o que está escrito.
`gradeDoExcel.test.tsx` cobra o Tab escrevendo PROCX em cada laboratório de
planilha da mesa.

**E a tarefa que pede procura recusa o PROCV, mesmo com o número certo.** A
CC-ES003 já recusava; a CC-ES009 aceitava, porque confere o resultado, e a
coluna Membros da adesão saía igual com `=PROCV(...;2;FALSO)`. Ali o número
bate por acaso — a unidade está na primeira coluna da tabela —, e aceitar
ensinaria que dá no mesmo, que numa tabela fora de ordem não dá. A recusa mora
em `contaConfere`, então vale para toda conta da vereda. O dono da plataforma
decidiu: o PROCX é o padrão, e o PROCV só aparece para ser lido.

**E toda menção ao PROCV diz qual usar.** A lista de funções avisa a quem a
abre, mas quem escreve `=PROCV(` de memória nunca a vê: a dica de sintaxe que
aparece enquanto se digita diz "Função antiga: prefira o PROCX", e sai de
`substituidaPor`, no catálogo. E o roteiro da apresentação, que descreve sem
julgar, tem uma exceção só, decidida pelo dono da plataforma: a frase do PROCV
diz que numa planilha nova se escreveria o PROCX. Ela fala da função, e não da
planilha de quem apresenta, e passa pela mesma trava de julgamento.

**O botão direito na grade abre Recortar, Copiar, Colar e Limpar** em toda
planilha, pelo gancho. A AP043 entrega o seu `aoContexto`, com inserir e excluir
linha, e aí desenha o seu; os outros recebem o básico. O menu e o véu ficam
**dentro** da janela: a moldura da plataforma é uma camada própria, e o véu
posto no `body` ficaria por baixo dela — o clique fora não fecharia nada. A
lista de funções vai para o `body`, porque não tem véu e a caixa que rola a
cortaria.

E, depois de um Esc, a edição seguinte não andava com o Tab: a marca de edição
já resolvida ficava de pé. Toda abertura de edição passa por `comecarEdicao`,
que a zera.

**Dois cliques na alça preenchem até onde a vizinha tem dado**, que é a regra
do Excel (`fimDoPreenchimento`): a coluna da esquerda, e vazia ela, a da
direita, até a primeira célula vazia — o Excel não pula buraco, e sem vizinho
não preenche nada, em vez de ir até o fim da planilha. Mora no gancho, e não
num `onDoubleClick` da grade: os laboratórios ganham o gesto sem passar nada
novo, e dois toques do dedo também valem — no celular arrastar a alça por
duzentas linhas é impossível.

**Ctrl++ e Ctrl+− inserem e excluem**, na AP043, que é a planilha que tem os
comandos. Como no Excel, agem sobre a linha ou a coluna **inteira**
selecionada (Shift+Espaço, Ctrl+Espaço); com uma célula só o Excel pergunta o
que deslocar, e aqui, sem deslocamento de células, o atalho diz o que
selecionar antes em vez de adivinhar e apagar a errada.

**Quebrar Texto Automaticamente e Alt+Enter existem em toda planilha.** Seis
dos oito laboratórios não desenhavam o grupo Alinhamento, e a faixa completada
o mostrava com botões que só avisavam que não faziam parte do exercício — num
programa em que alinhar e quebrar texto é gesto de todo dia. Os comandos moram
no gancho (`alinhar`, `quebrarTexto`), e `GrupoDeAlinhamentoDoExcel` é o grupo
dos seis; os dois que já tinham o seu, com o Mesclar do exercício, ganharam
`BotaoQuebrarTexto`. Três decisões erram calado se invertidas:

- **o campo da célula e a barra de fórmulas são `<textarea>`.** Um `<input>`
  tira as quebras de linha do valor por especificação: a célula de duas linhas,
  aberta na barra e confirmada, voltaria com uma só. O textarea abre com o
  cursor no começo, e por isso o da célula o põe no fim ao receber o foco —
  sem isso, começar a digitar por cima escrevia "na" antes do "A" da primeira
  tecla. Teste que escreve na barra usa o setter do **protótipo do elemento**,
  e não o de `HTMLInputElement`, que recusa um textarea;
- **desligar a quebra apaga o campo**, e não grava `false`: ligar e desligar
  devolve a célula ao que era, e conferências que comparam a grade inteira não
  acusam diferença onde nada mudou;
- **a linha cresce sozinha**, porque a altura de linha de tabela é um mínimo e
  não um teto — é o AutoAjuste que o Excel faz ao ligar a quebra. Confirmar
  texto com quebra de linha liga a quebra, como o Alt+Enter do Excel.

**A fórmula pode devolver uma tabela, e a tabela derrama.** É o Excel de hoje
e o Planilhas Google: `=C2:C40*D2:D40`, `=FILTRO(...)`, `=SEQUÊNCIA(5)` ocupam
as células abaixo e à direita de onde foram escritas, e só a de cima à
esquerda guarda a fórmula. A planilha não calculava isso — `=A1:A5+1` dava
#VALOR! —, e quem aprendia aqui levava ao computador do clube uma planilha de
dez anos atrás. As funções que vieram junto são as que só existem por causa
disso: PROCX, CORRESPX, FILTRO, CLASSIFICAR, CLASSIFICARPOR, ÚNICO, SEQUÊNCIA,
TRANSPOR, EMPILHARV e EMPILHARH, ESCOLHERCOLS e ESCOLHERLINS, APARARINTERVALO
e a ARRAYFORMULA do Google; e as que o par precisa, ÍNDICE, CORRESP, SEERRO e
SOMARPRODUTO. As de um valor só — SE, ANO, PROCV, CONT.SE — se aplicam a cada
elemento quando recebem uma coluna onde esperavam um valor.

A matriz é um tipo **do motor** e não sai dele. `valorDaCelula` continua
devolvendo um valor, o da célula pedida, e nenhuma meta de laboratório mudou;
quem quer saber de que fórmula um valor derramado veio pergunta à sessão.
Cinco decisões erram calado se invertidas:

- **escrever no caminho tranca, e não apaga.** Qualquer coisa escrita numa
  célula do caminho — um espaço, outra fórmula —, a borda da grade, ou outro
  derramamento que começa **antes** na ordem de leitura faz a fórmula dizer
  `#DESPEJAR!`. A ordem de leitura é regra nossa: o Excel decide pela ordem de
  cálculo, que ninguém vê, e a mesma planilha trancaria ora uma, ora a outra;
- **vazio na origem é 0 no derramamento**, como no Excel. É o zero que todo
  mundo já viu e ninguém entendeu, e é por ele que `A:.A` existe;
- **quem derrama se decide pela forma, sem calcular.** Para saber se uma
  célula vazia recebe valor, o motor olha as fórmulas acima e à esquerda que
  *podem* devolver matriz (`podeSerMatriz`). Calcular todas faria `=B5` em A1
  depender de A1 para saber se A1 derrama sobre B5 — um ciclo que não existe;
- **a fórmula que lê o próprio derramamento é circular**, e não um número. A
  célula vazia lida enquanto a fórmula ainda calcula fica anotada, e se no fim
  ela cair dentro do resultado a conta é recusada;
- **a sessão vale para um estado da planilha.** A grade desenha célula por
  célula, e cada uma, calculada do zero, refaria as fórmulas de matriz da aba
  inteira. `sessaoDaPlanilha` guarda o que calculou enquanto a planilha for o
  mesmo objeto, e as fórmulas de cada grade se guardam pela identidade dela —
  que vale porque nenhuma mudança da planilha é feita no lugar.

A constante de matriz separa colunas com **barra invertida**, `{1\2;3\4}`: a
vírgula já é a casa decimal e o ponto e vírgula já separa argumento, e é o que o
Excel e o Planilhas Google em português usam. `A3#` lê o derramamento inteiro,
`A:A` a coluna até a borda da grade, e `.:.`, `.:` e `:.` aparam as pontas
vazias — o ponto fica do lado aparado. Aparar uma faixa inteira vazia é
`#REF!`: uma SOMA zero ali pareceria verdadeira.

Na grade, a célula derramada mostra o valor e a barra mostra a fórmula de
origem **em cinza**, que é como se sabe que apagar ali não apaga nada; a faixa
ganha a borda azul, tracejada quando trancada, que é por onde se acha o que
está no caminho. A borda fica por dentro da célula: posta um pixel para fora,
como as formiguinhas do copiado, a célula a cortava inteira — e as
formiguinhas só sobrevivem porque têm dois.

O padrão de cada função é o do Excel, armadilha inclusive: PROCX e CORRESPX
procuram **exato**, CORRESP procura **aproximado**, como o PROCV, pelo motivo
escrito lá. O curinga existe só no modo 2 do PROCX e do CORRESPX, onde a
fórmula o pede pelo nome — no CONT.SE ele continua fora, pela decisão escrita
em `testarCriterio`. E a pesquisa binária é binária de verdade: numa lista fora
de ordem ela erra, que é o preço do modo rápido.

**O parêntese esquecido se fecha ao confirmar**, como no Excel:
`=MÁXIMO(PROCX(D9:D12;A3:A20;B3:B20` grava com os dois `)` no fim. Encaixar
uma função na outra é onde todo mundo perde a conta, e sem isso a fórmula
inteira virava `#NOME?`, que manda procurar um nome errado onde não há nenhum.
`fecharParenteses` só fecha o que dá para fechar sem adivinhar: parêntese
dentro de aspas não conta, e com aspas abertas ou `)` sobrando nada se mexe —
completar ali seria escolher por alguém onde o texto acaba.

Da mesma volta: **copiar uma fórmula perdia a aba.** `transporFormula`
reescrevia `=Respostas!E2` como `=E3`, e a cópia passava a ler a coluna E da
própria aba, com cara de cópia certa. A aba vai junto agora.

**A AP044 deixou de ter uma planilha só dela.** Ela desenhava uma tabela HTML,
com o total num painel ao lado e a fórmula num botão: as setas, o F2 e a barra
de fórmulas que a AP043 acabara de ensinar não existiam ali. Hoje é uma pasta de
verdade na `GradeDoExcel`, e por isso entrou na mesa de `gradeDoExcel.test.tsx`.
O total mora em D123, embaixo do que soma; os meses moram **noutra aba**, porque
o filtro esconde a linha inteira — uma tabela ao lado da lista sumiria junto, e
o gráfico perderia pontos sem explicação.

E ela achou quatro coisas que falhavam caladas em todas as planilhas:

- **o motor não tinha `SUBTOTAL`.** A tarefa conferia o texto da fórmula, e o
  número na célula vinha de outra conta. Hoje ele pergunta a `linhaEscondida` —
  a mesma pergunta que a grade faz para esconder a linha —, ignora outro
  `SUBTOTAL` dentro da faixa e trata 9 e 109 igual, porque a linha que o filtro
  esconde sai dos dois;
- **a Soma da barra de status contava as linhas escondidas**, e então nunca
  discordava do `=SOMA` — que é a discórdia que a lição manda notar;
- **o formato da célula era gravado e nunca desenhado.** Moeda não fazia nada
  na tela, em nenhuma vereda;
- **a linha congelada não ficava presa.** O `top` ia na `<tr>`, e quem gruda é
  a célula, que não o herda. E as letras das colunas rolavam embora — na linha
  80 ninguém sabia que coluna era qual.

**O gráfico flutua sobre as células, e não sobre a janela.** Pendurado na
janela, ele cobria a barra de título e a faixa — justamente onde mora Design do
Gráfico. Hoje vai por `sobreposicao`, dentro da caixa que rola, como no Excel,
e o que se faz nele (escrever o título) não vira tecla da grade. A guia
contextual só existe com o gráfico escolhido, e o título se escreve **no
gráfico**, com o convite cinza "Título do Gráfico" — que não conta como título.

**A setinha do filtro mora na célula do cabeçalho**, e não na letra da coluna:
é onde o Excel a põe e onde quem leu a teoria vai procurá-la. A lista abre
embaixo dela.

**O corpo do slide se escreve no slide.** Era um campo de texto à parte embaixo
do palco — um formulário da plataforma onde o PowerPoint tem o espaço
reservado. `FolhaDoSlide` recebe `aoEscreverNoCorpo` e desenha uma lista
editável com os marcadores: Enter abre o tópico seguinte, Backspace tira um, e
colar entra como texto. O DOM é de quem digita; o modelo só o reescreve quando
os dois discordam, e as duas leituras aparam as linhas vazias do fim **do mesmo
jeito** — senão o Enter no último tópico abria a linha, o modelo a aparava, e
ela sumia debaixo do cursor.

**A tira de miniaturas tem o teclado e o menu do PowerPoint.** Ela estava
escrita três vezes, e as três só sabiam ser clicadas. `TiraDeSlides`, em
`powerpoint.tsx`, é uma só: setas, Home e End andam; Enter cria o slide
seguinte, Delete apaga o escolhido, Ctrl+D duplica e Ctrl+seta move; o botão
direito abre Novo, Duplicar e Excluir. Só a miniatura atual fica na ordem do
Tab, e o foco acompanha o slide depois de criar ou excluir — senão a seta
seguinte cairia num botão que já saiu. Ctrl+M cria slide de qualquer ponto da
janela, com o cursor no título também. As ações entram pela presença de
`acoes`: a tira da CC-ES012 só navega, porque aquela apresentação não se monta.

**Tab rebaixa o tópico.** Ele tirava o cursor do slide e o levava para a faixa.
O nível mora no texto, como tabulações no começo da linha (`nivelDoTopico`, em
`apresentacao.ts`): `topicos` continua sendo uma lista de linhas, e as contas de
palavras e de tópicos não precisam saber de nível nenhum.

**F5 apresenta do começo, Shift+F5 do slide atual**, nos dois laboratórios que
apresentam; no telão as setas, o espaço e o Page Down andam, e o Esc sai. A AP044
ganhou a guia Apresentação de Slides, com os dois botões onde o PowerPoint os
põe.

**Arrastar a miniatura reordena**, com uma linha mostrando onde ela cai. Mover
passou a tirar e reinserir, e não a trocar com o destino: para uma posição dá
no mesmo, e arrastar três lugares para baixo leva só ela — trocar traria o
slide de lá para cá.

**A caixa desenhada à mão se arrasta, e arrastar não é aplicar layout.** O
primeiro clique escolhe a caixa, com as oito alças; arrastar a leva, as alças
dos lados mudam a largura (a altura acompanha o texto, como numa caixa de
texto do PowerPoint), as setas empurram — com Ctrl, de pouquinho —, o Delete
apaga, e o segundo clique, F2 ou Enter entram no texto. A tarefa do requisito
4.2 da CC-ES011 confere que não sobrou caixa nenhuma, e não que as caixas
estão na mesma altura: arrastar até parecer alinhado é o que todo mundo tenta
antes do layout, e a simulação deixa tentar. Proibir o arrasto ensinaria que
caixa solta não se mexe, e ela se mexe em todo programa. Entra pela presença
de `aoMexerNaCaixa`, e na miniatura ela continua sendo desenho.

**O PowerPoint desfaz.** Não desfazia: excluir o slide errado ou apagar uma
caixa só tinha Recomeçar como volta, e o Desfazer da barra de acesso rápido
dizia que não fazia parte do exercício. `useDesfazerDaApresentacao` guarda as
versões do modelo, do mestre e dos slides — e **não** o PDF exportado: Ctrl+Z
depois de exportar não apaga o arquivo da pasta, e desfazê-lo reabriria a
tarefa do PDF sem ninguém ter mexido nele. As letras de um título se juntam
num passo, senão o Ctrl+Z apagaria o título de trás para a frente; dois
comandos seguidos continuam sendo dois. Dentro de um campo de texto o Ctrl+Z é
do campo. Na CC-ES011 desfaz-se a apresentação e não o contexto: o que a
pessoa descobriu não volta com o Ctrl+Z.

**A lista da nuvem se comporta como a de uma nuvem.** Pastas primeiro, o resto
em ordem de dicionário (`emOrdemDaLista`, com número como número: Ata 9 antes de
Ata 10), e o cabeçalho do Nome inverte. O menu abre **onde se clicou** — abria
sempre no mesmo canto, longe da linha, sem dizer de qual arquivo falava — e não
sai da janela. Com um arquivo escolhido aparece a barra da seleção, que ocupa o
lugar mesmo vazia para a lista não pular a cada clique. O dono vem com a bolha
dele.

E o teclado é o da lista de arquivos: as setas, Home e End mudam a escolhida e
levam o foco junto, o Delete manda para a lixeira, e o Esc e o clique no vazio
desfazem a escolha. A vizinha é procurada no DOM, pela ordem da tela, como o
Shift da seleção do Explorador. O Delete entra pela presença de `aoExcluir`, e
o laboratório só o passa onde a lixeira existe e a pessoa pode editar — o mesmo
que desliga o item do menu. A vizinha se procura na lista inteira, e não entre
irmãs: a entrega da CC-DG006 e o repositório da CC-ES012 embrulham cada linha
numa caixa para pôr o campo de renomear no lugar dela, e lá a linha não tinha
irmã nenhuma — a seta não andava.

**Atalho anunciado é atalho que funciona.** O editor de foto escrevia Ctrl+D,
Ctrl+O, Ctrl+Shift+E e Alt+Ctrl+I ao lado dos itens do menu, e o teclado não
fazia nada com nenhum. Ao lado disso, três que faltavam no programa imitado: o
Ctrl+X do editor de design (recortar e colar devolve a peça ao mesmo lugar,
porque o deslocamento do colar existe para a cópia não cair em cima da
original), o Ctrl+L e o Ctrl+U do Word, que abrem o Localizar e Substituir onde
o laboratório tem a caixa (`aoLocalizar`), e o Ctrl+F do leitor de PDF, que
leva à caixa dele — a busca do navegador procura no desenho da página e
acharia a palavra no documento em imagem, que é o contrário da lição.

E o atalho é o do programa imitado: Ctrl+[ e Ctrl+] são um ponto de fonte no
Word e o recuo no editor de navegador, que é o que o botão de lá anuncia. O do
Word tinha vazado para a CC-ES006.

**Arrastar o texto selecionado move, e com Ctrl copia.** É o primeiro jeito
que muita gente tenta de trocar duas frases de lugar, e a folha o recusava. O
arrasto é do navegador, para o cursor de soltar aparecer onde a mão está; a
soltura é nossa — vira o comando `mover`, num passo de desfazer só, e o
desenho vem do modelo. Texto arrastado de outra janela entra como digitado.
Três decisões de `moverSelecao` erram calado se invertidas:

- **o destino se mede do fim do parágrafo**, e não do começo: o que vem
  depois da seleção não muda quando ela sai, com o controle de alterações ou
  sem ele, e contar do começo erraria num dos dois;
- **soltar dentro da seleção, ou na beirada dela, não faz nada**, que é o que
  acontece quando a mão treme no meio de um clique;
- **os espaços se acertam**, que é o recortar e colar inteligente ligado de
  fábrica no Word: o clique duplo pega a palavra sem o espaço, e sem o ajuste
  ficariam dois espaços onde ela estava e nenhum onde chegou. Com o controle de
  alterações o ajuste não acontece, porque cada espaço viraria mais uma marca.
  E vale também para recortar e colar (`recortarSelecao`, `colarSemGrudar`),
  como no Word: no celular não há arrasto, e a palavra vai pela barra do
  sistema — que dispara os mesmos `cut` e `paste` da folha.
