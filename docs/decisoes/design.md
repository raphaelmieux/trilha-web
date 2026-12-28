# Design: CC-DG001 a CC-DG006

O editor de design, o vetor, a foto, a identidade visual, a diagramação e o projeto.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O editor de design é um arranjo, e não uma marca.** A família de Design
abre um programa de desenho em quatro das seis veredas, e o desbravador pode
encontrar o Canva, o Figma ou o Inkscape. O que os três têm em comum é o
arranjo — prancha no meio, pranchas e camadas à esquerda, propriedades à
direita, barra de alinhar em cima —, e é ele que `editorDeDesign.tsx` desenha.
É a decisão do editor de código, pelo motivo escrito lá. A janela nasceu na
CC-DG001, **antes** de a cópia existir, pela decisão de `word.tsx`.

Ela guarda só o estado **da tela** — prancha à vista, seleção, menu aberto,
simulação de visão — e o histórico do Ctrl+Z, que é do programa em todo
programa. O arquivo é do laboratório: chega por `arte` e sai por `mudar`. O que
a pessoa viu sai por `aoVer` e `aoMedir`, e quem decide se aquilo conta para
alguma tarefa é o laboratório. Os dois avisos vão por ref: com a função na
lista de dependências, o efeito avisaria de novo a cada desenho.

**Cada princípio é uma conta, e a análise usa a mesma.** Hierarquia,
contraste, alinhamento, proximidade, repetição e espaço negativo são funções
de `design.ts`, e a lição que manda **criar** hierarquia no cartaz e a que
manda **julgar** a hierarquia de três peças prontas chamam a mesma. Uma conta
por lição divergiria na primeira, e a peça "bem resolvida" da análise passaria
a ser julgada por uma régua que o laboratório de refazer não usa. Por isso o
veredito da análise não está escrito à mão em lugar nenhum: a lição guarda a
classe de cada peça, e `arteDoClube.test.ts` confere que a bem resolvida passa
nos três, que a mal resolvida falha nos três, e que a discutível falha em um.

E quando falha, o elemento apontado tem de ser **o que falha**. Dizer que o
contraste do campori falha apontando o rodapé acerta a conclusão e erra o
lugar, e o lugar é o que se mostra ao examinador.

**O texto quebra pelo modelo.** `linhasDoTexto` quebra cada bloco com a
largura média do caractere de cada família, e o editor desenha **essas**
linhas, uma por elemento. Deixar o navegador quebrar daria uma altura na tela e
outra na conta, e a lição de proximidade mediria vãos que a pessoa não está
vendo. A largura por família é medida e não chutada: sem ela, trocar Times por
Verdana não mudaria a altura do bloco, e a lição de tipografia — que é sobre
isso — teria uma prancha que não reage.

**A simulação de daltonismo é a de Machado, em luz linear.** A matriz de
deuteranopia que circula pela internet, aplicada direto ao hexadecimal,
escurece o verde e clareia o vermelho: o par da escala da cantina, que quem tem
deuteranopia de fato confunde, saía da simulação a 3:1 — a lição mostrando o
problema resolvido justamente onde ele mora. É linear também que o
`feColorMatrix` trabalha por padrão, então o mesmo número serve à conta e ao
filtro da tela, e `arteDoClube.test.ts` confere que o verde e o vermelho de lá
viram a mesma cor depois dela.

**A prova de impressão é um modelo, e diz que é.** A fronteira de verdade do
que a tinta alcança depende do papel e da máquina. `foraDaGama` marca as cores
muito saturadas e de luminosidade média nas regiões em que a luz vai mais
longe que a tinta, que é o aviso que os programas de edição dão; a teoria
escreve que a prova é aproximação, e o que ela garante é dizer **qual** cor vai
perder o brilho.

**A peça desenhada leva a posição inline.** A tela de análise é da plataforma
e desenha a peça sem a folha do editor; com a posição só na folha, o campori
saiu com todos os blocos empilhados embaixo da foto. Quem viu foi o Chromium —
no jsdom não há layout para empilhar. Da mesma olhada: o título do campori
estava na metade escura da foto e se lia, e a peça "discutível" parecia bem
resolvida. Desceu para a metade das chamas, que é onde a medida dizia que ele
some.

**O medidor relata, e mede o que está à vista.** Ele grava a medida quando
mostra um texto, e não num botão a mais: abrir o plugin e clicar no texto é
medir, como num medidor de verdade. E diz a razão, o mínimo para aquele
tamanho de letra e se fica acima ou abaixo — nunca "tarefa cumprida".

**Clicar numa peça de uma seleção maior fica só com ela, e decide no soltar.**
Depois do Ctrl+A e do Alinhar do módulo 2, as oito linhas do aviso ficavam
selecionadas, e clicar numa delas na prancha não estreitava nada: o aperto
mantinha a seleção quando a peça já estava nela, para arrastar o grupo
inteiro. O Y digitado em seguida ia para as oito, e o aviso virava uma pilha
de texto num lugar só — a tarefa de proximidade era impossível pelo caminho
natural, e a trava que clica não sentia, porque escolhia as linhas pela lista
de camadas. Hoje o aperto continua sem estreitar, e o soltar sem arrasto fica
só com a peça clicada, que é o que todo editor de desenho faz.

**Linha encostada na entrelinha não está em cima da outra.** "Até ficarem
quase coladas", como o passo a passo diz, punha as caixas das linhas quatro
pixels uma sobre a outra — e a entrelinha é ar, não letra: na tela nada se
tocava. `textosSobrepostos` media pela caixa inteira, acusava encavalar, e as
duas tarefas do módulo ficavam vermelhas sem nada explicando por quê. Ele mede
pela caixa da tinta agora (`caixaDaTinta`), sem a meia entrelinha de cima e a
de baixo.

**A ferramenta de forma desenha em cima de outra forma, e arrastar dá o
tamanho.** Com a Elipse na mão, apertar sobre uma forma que já existe não
fazia nada: a de baixo engolia o clique para se deixar escolher, e o círculo
menor por cima do maior — o primeiro passo do logotipo da CC-DG002, e do
símbolo da Ipê — não aparecia. Hoje o aperto desenha onde estiver, e o arrasto
dá a caixa, como em todo programa de desenho; o clique sem arrasto continua
deixando o tamanho padrão, e o arrasto inteiro é um passo só no Ctrl+Z.

**O traço fino tem faixa de toque.** A trilha da CC-DG002 tem 2 px, e só um
clique em cima do pixel a escolhia: dois pixels ao lado caía na placa
embaixo, e a espessura digitada em seguida engrossava a placa. Todo caminho
ganha uma faixa invisível de `ALCANCE_DO_TRACO` pixels de tela em volta da
linha, qualquer que seja o zoom — no dedo, sem ela, a trilha nem se escolhia.

**E o segundo Ctrl+V desce mais doze.** Colar três vezes empilhava as três
cópias no mesmo ponto, e a tela mostrava uma só — a página de usos incorretos
do manual da CC-DG004 pede três lado a lado. A cópia desce de doze em doze até
não cair exatamente em cima de nada; em outra prancha, a primeira continua no
mesmo lugar.

**Arrastar no vazio desenha o laço.** Escolher vários objetos pedia Shift +
clique um por um, ou a lista de camadas, e as lições de alinhar e distribuir
pedem quase sempre vários. O laço começa no vazio da prancha **e** no da mesa
em volta dela — numa peça com fundo do tamanho da prancha, a mesa é o único
vazio que existe, como em todo editor de desenho —, e o Shift soma ao que já
estava. `objetosNoLaco`, em `design.ts`, pega o que fica **inteiro** dentro,
como no PowerPoint e no Inkscape, e não o que ele toca: com "tocou, pegou", o
fundo entraria em todo laço, e o Alinhar seguinte alinharia as linhas pela
borda dele. O grupo entra inteiro ou não entra, e a guia do examinador fica
de fora, como no Ctrl+A. No dedo o arrasto rola a mesa, o navegador cancela o
ponteiro e o laço some sem escolher nada.

**Os programas de criação mostram o programa inteiro.** O editor de
design nasceu com cinco menus, o de foto com seis ferramentas e o diagramador
com três, e quem saía dali e abria o programa do clube achava dez menus de
trinta itens e uma coluna de vinte ferramentas que nunca tinha visto. É a
decisão das faixas do Office, trazida para o design: os menus inteiros e a
coluna de ferramentas de cada um moram em `menusDeCriacao.ts`, que é dado, e
as peças que os desenham — barra de menus, coluna de ferramentas com as cores
de preenchimento e traço embaixo, aba do documento e réguas — em
`suiteDeCriacao.tsx`, uma vez para todos. O animador da HM090 é o quarto e o
editor de vídeo é o quinto, e os dois entraram pela mesma porta: os menus
deles são dado, e a barra é a mesma. A janela entrega os comandos dela
**por rótulo**: o item que casa age, no lugar em que o programa o põe; o que
não casa avisa que existe no programa de verdade e não faz parte do exercício.
O que a janela tem e a lista não traz (os SVG para reabrir) entra logo depois
do último comando que casou, e nunca some.

Isso inverteu a regra da presença do setter **nos menus**: sem `aoExportar`, o
Exportar continua no menu Arquivo e avisa, em vez de o menu sumir. A regra
continua valendo para o que só faz sentido com o laboratório por trás — a
alça de preenchimento, a caixa de pesquisa do Explorador. Três decisões erram
calado se invertidas:

- **atalho só se escreve no item que funciona.** O dado traz os atalhos do
  programa de verdade, e a barra só os mostra no item que a janela faz agir:
  "Ctrl+N" ao lado de Novo abriria uma janela do navegador. Foi assim que o
  Shift+Ctrl+I de Inverter seleção apareceu escrito no editor de foto sem
  nada no teclado — hoje ele inverte;
- **o rótulo não se repete no mesmo menu**, senão o comando casa com o item
  errado. `suiteDeCriacao.test.tsx` confere;
- **a cor e a régua não são da janela.** As peças `cr-` leem a cor de
  destaque de `--cr-acento`, que cada janela declara, e a coluna vira fileira
  no celular por uma regra **na folha de cada janela**, dentro do corte de
  largura dela: os três cortam em larguras diferentes, e uma regra só viraria
  fileira dentro de uma janela ainda em colunas.

A régua é presa à prancha e começa no zero dela; no diagramador, a sangria
sai com número negativo, como nos programas de verdade. Ela só recebe clique
onde a janela entrega `aoPuxar`, que é o editor de design puxando guia — nas
outras ela engoliria o laço de quem começa a arrastar rente à borda, sem dar
nada em troca —, e Ctrl+R a liga e desliga: o programa toma o atalho antes de
o navegador recarregar a página. O menu do editor de foto passou a se chamar
**Selecionar**, que é o nome nos programas de foto em português.

**A fonte se escolhe vendo a fonte.** A lista de famílias era um `<select>`,
e o `<select>` nativo escreve toda opção na letra do sistema: "Georgia —
serifada" e "Impact — decorativa" saíam iguais, e quem escolhia escolhia pelo
nome — o contrário do que a lição de tipografia pede. `SeletorDeFonte` desenha
cada nome na própria fonte, agrupado pela classificação (que deixou de ser
sufixo e virou o título do grupo), com uma prévia em cima: o texto que está
selecionado na prancha, escrito na fonte sob o ponteiro, sem mudar nada até o
clique. É um combobox: abre na seta, a caixa de procurar acha por nome e por
classificação, as setas andam, Enter escolhe e Esc fecha devolvendo o foco. As
contas moram em `listaDeFontes.ts`.

**A CC-DG002 desenha forma nova, e o editor ganhou o vetor de verdade.** A
CC-DG001 arruma peças que chegam prontas; esta desenha. As ferramentas entraram
na janela compartilhada, e não num segundo editor — a caneta, a edição de nós,
as três booleanas, o grupo, o traço com extremidade e o texto em curvas —,
porque a vereda de identidade visual vai abrir o mesmo programa. O modelo mora
em `vetor.ts`: nó com as alças em coordenada absoluta, curva cúbica, e nada
mais. Alça relativa ao nó economizaria uma soma e obrigaria cada leitor a
lembrar de que lado ela está.

**As booleanas achatam a curva antes de cortar.** Recortar curva contra curva
de forma exata é um problema que nenhuma biblioteca compatível com a AGPL
resolve; o `polygon-clipping` (MIT) recorta polígonos. O contorno é achatado em
dezesseis passos por curva, e o resultado volta como nós de canto. Na tela não
se vê, e o que a lição mede é a silhueta, não os nós: quem passa uma lua pela
subtração recebe a lua certa. O preço é que ela sai com mais nós que a de um
programa comercial, e `semPontosNaReta` tira os que sobram no meio das retas,
que são os únicos que se veriam ao editar.

**Subtrair corta a de baixo pela de cima, e o clique não decide.** No
Illustrator e no Inkscape é a ordem das camadas que manda, e a lição de lua
existe para mostrar isso: quem selecionou na ordem "certa" e viu a lua sumir
precisa aprender a olhar a lista, e não a clicar de novo noutra ordem.

**A forma que a meta cobra se compara por silhueta normalizada.** Desenhar a
lua um pouco maior ou noutro canto da prancha não é errar a lua, e conferir por
coordenada reprovaria quem desenhou certo em outro lugar. `coincidencia` é a
razão entre interseção e união das duas silhuetas, depois de levar cada uma à
origem e à mesma largura — escala **uniforme**, senão esticar passaria por
manter a proporção, que é o requisito 5 inteiro. O limiar do logotipo, 0,8, é
medido: um traçado humano erra dois a quatro pixels por borda, e isso dá 0,85.
Um limiar de 0,95 faria a lição medir mão firme.

**O texto vira curva letra por letra, e não pela linha inteira.** O `opentype.js`
(MIT) desenha a linha aplicando as substituições da fonte, e a Space Mono traz
uma que ele não implementa — o caminho da linha inteira estoura. `charToGlyph`
por letra não passa por elas, e uma fonte monoespaçada não tem ligadura que
mude o desenho. E os contornos de fonte TrueType nem sempre trazem o comando de
fechar: um novo `M` fecha o anterior, e o fim fecha o último, senão o O sai sem
o furo.

**Só converte a fonte cujo arquivo a plataforma tem.** É a Space Mono, que já
mora em `public/assets/fonts/` para o PDF. Converter Arial pediria embutir a
Arial, que não é livre; o editor recusa dizendo que o arquivo da fonte não está
no computador, que é exatamente o que um programa de verdade diz — e é a lição
do módulo 6 acontecendo do lado de cá.

**O nome do clube em curvas é gravado, e uma trava refaz a conta.** As metas
precisam do caminho que a conversão produz para provar que a meta fecha, e
converter no teste de motor exige baixar e analisar a fonte em cada execução.
`nomeDoClubeEmCurvas.ts` guarda o `d` que a fonte de verdade desenha, e
`nomeDoClubeEmCurvas.test.ts` converte de novo e compara: trocar a fonte ou o
texto sem regerar o arquivo reprova ali, e não em silêncio numa meta.

**O SVG exportado é para ser lido.** Um elemento por linha, o `id` e o nome da
camada em cada um, números curtos e caminhos em comandos absolutos. É o
requisito 7: abrir no editor de texto e **achar** a forma. Um SVG minificado
numa linha só, que é o que muito programa exporta, faria a lição ser sobre
achar agulha. A guia do examinador não sai no arquivo, porque é dele e não do
desenho.

E ler o arquivo de volta **recusa** o que não entende, dizendo em qual
elemento. Abrir vazio seria a pior resposta possível a quem acabou de apagar
uma aspa: o desenho some, e a pessoa conclui que mudar o número apagou tudo.

**O editor de texto edita só quando o laboratório deixa.** `aoSalvar` liga o
modo de escrever, pela regra do `aoBuscar` do Explorador: na CC-ES008 o CSV
continua só de leitura, pelo motivo escrito lá, e aqui o SVG se escreve. Os dois
leem a mesma pasta do laboratório, e é essa travessia que mostra o efeito do
número mudado. Exportar de novo **escreve por cima**, como em todo sistema: a
mudança feita à mão some, e a teoria diz isso.

**A caneta e os nós medem a prancha pela caixa dela.** No jsdom a caixa mede
zero, e a trava que clica passa com coordenada de prancha direta. Quem conferiu
a escala foi o Chromium, a 390 px de largura com o zoom em 84% — e o primeiro
roteiro errou por clicar fora da tela depois de o campo de Y rolar a mesa, não
por defeito do editor.

**A CC-DG003 trata foto, e o motor é de pixel de verdade.** Ela abre outro
programa — pontos, e não formas —, e por isso o editor de foto é arquivo
próprio, `editorDeFoto.tsx`, e não a janela de design com mais botões. O motor,
`raster.ts`, é feito de funções puras sobre `Uint8ClampedArray`: girar,
recortar, reamostrar, ajustar, carimbar, selecionar por cor, máscara. Nada
nele toca canvas, e é por isso que as metas se conferem sem navegador.

**A perda se mede, e não se declara.** O JPG daqui é um JPG pequeno de
verdade — blocos de 8×8, a transformada do cosseno, as tabelas do anexo K,
cor em 4:2:0 —, e o tamanho sai dos coeficientes que sobram. A "perda
perceptível" é uma semelhança estrutural em janelas de 8×8. Sem isso, "reduzir
sessenta por cento sem perda perceptível" seria um número escolhido por nós,
e baixar a qualidade até 5 passaria pela tarefa. O WEBP é premissa
declarada — o JPG vezes `FRACAO_DO_WEBP` mais o canal alfa — porque o
formato de verdade não cabe aqui, e a trava confere que a premissa continua
dizendo o que a lição diz.

**A foto leva a cena consigo.** Girar e recortar mudam onde está a barraca na
grade de pixels, e as metas precisam achá-la depois — "a barraca inteira no
quadro", "só a garrafa saiu". Cada imagem carrega o `mapa` afim da cena, que
os dois gestos compõem, como uma câmera grava a orientação no arquivo. Medir
por coordenada fixa reprovaria quem recortou com dez pixels de diferença.

**A foto chega com todos os defeitos, e cada lição parte do conserto da
anterior.** Torta, escura, acinzentada, azulada e com uma garrafa no chão, como
o celular a tira. O módulo 3 recebe a foto nivelada e o 4 a ajustada — mandar
refazer o recorte para poder ajustar a luz ensinaria que o trabalho anterior
não conta. É o campo `documento` da CC-ES002 outra vez.

**Três medidas que erravam pelo caminho óbvio.** O horizonte se lê em duas
colunas perto das bordas, e não no meio — no meio fica a copa da árvore, e a
sonda achava folha em vez de serra. O remendo se distingue pela **aspereza do
miolo** da área da garrafa contra a da grama: o desvio de uma caixa inteira
aprovava a mancha de pincel verde, porque a borda dela com a grama já dava
variação. E "o resto intacto" **conta pixels mudados**, e não a diferença
média: espalhada pela foto inteira, a média diluía uma pincelada de duzentos
pixels até ela sumir.

**A luz não tem teto, e o estouro é que é.** "Clarear até a luz da tarde" tem
mínimo e não tem máximo, porque quem passa do ponto passa estourando, e o
estouro já tem conta própria. Um teto de luminosidade média reprovaria uma foto
certa de dia claro.

**O diálogo de exportar não avisa que o JPG perde a transparência.** O
programa de verdade avisa em letra miúda, às vezes; o daqui não avisa, porque é
a lição do módulo 6 inteira: o fundo voltar branco no cartaz é o que se
descobre exportando. Avisar poria a resposta na nossa tela, que é a regra do
painel de Problemas e da régua de status.

**A pasta é do laboratório, e exportar com o mesmo nome escreve por cima.** É
o que torna verdadeira a tarefa de guardar o original — e o módulo 8 e o 10
cobram que ele continue lá. O diálogo diz que o nome existe e troca o botão
para "Substituir", como todo sistema; não impede.

**De quem é uma imagem se decide no caderno, e não no editor.** O requisito 6
é a decisão antes de baixar, e nenhum programa de foto tem onde guardá-la. Por
isso o módulo 9 é tela da plataforma inteira, como o módulo 8 da CC-ES008.

**Tela da plataforma dentro da moldura ia sobre a mesa clara.** A moldura
pintava tudo de `#E6E6E6`, que é a mesa de um programa de escritório e fica
coberta pela janela imitada. Tela da plataforma não cobre nada: os cartões são
translúcidos e o texto é quase branco, medido contra a base do moiré. Sobre o
cinza claro eles viravam um véu com letra branca — o caderno da CC-ES009, o da
CC-DG002 e o módulo 8 da CC-ES008 saíram assim por semanas, e nada estourou.
Quem viu foi o Chromium, abrindo o caderno desta vereda. Com `imitaPrograma`
falso o fundo agora é a base do moiré, e a trava amarra a cor à folha.

**No celular o corpo do editor rola inteiro.** Numa coluna de flex a barra de
ferramentas, que rola de lado, aceitava altura zero e sumia, e o painel de
ajustes empurrava a foto para cima dela. Nenhuma faixa encolhe ali: a mesa tem
altura própria, e o resto desce.

**A CC-DG004 constrói uma marca só, e é a da unidade Ipê.** O requisito 4
manda criar a identidade de uma unidade, projeto ou evento, e as nove lições
são etapas da mesma marca: o conceito, os dez rascunhos, o símbolo, as três
versões, a paleta, a proteção, as aplicações, o manual e a defesa. Cada lição
parte de onde a anterior chegou — o arranjo do `discoDoClube()` da CC-ES001
e do caderno da CC-ES003, pelo motivo escrito lá. A marca que a pessoa
defende diante do examinador é a dela; o que a vereda ensina é o caminho.

A copa é roxa, e não amarela. O ipê-amarelo seria o mais famoso, e amarelo
sobre branco dá 1,8:1: a versão colorida não passaria na conta de contraste da
marca no crachá, e a lição de versões teria de começar pedindo outra cor.

**A marca se acha pelo nome do logotipo.** Ela é um grupo com o texto "Ipê" e
pelo menos uma forma. Reconhecer pela silhueta falharia justamente nos usos
incorretos, que são a marca deformada; reconhecer pelo id falharia em toda
cópia colada, que ganha id novo. E um grupo com uma marca dentro é peça, e não
marca: a assinatura agrupada com o título de um cartaz continua sendo achada.

**Uso incorreto é medida, e não rótulo.** Esticada (a proporção do símbolo muda
mais de 4%), cor fora da paleta (preto e branco valem sempre), sem contraste
(a régua da marca é 3:1, a do texto grande), fonte trocada e vizinho na área
de proteção. Um "X" desenhado ao lado de uma marca intacta não ilustra nada.
Na página dos incorretos as marcas ficam lado a lado e invadiriam a área uma
da outra — cada exemplo ganharia de graça o defeito da proteção —, então ali
a vizinha não conta como invasão.

**A área de proteção é fração da altura do símbolo, e o fundo não invade.** Em
pixels ela serviria a um tamanho só. O que cobre a área inteira é fundo — a
cor da camiseta, a foto do post — e a marca pousa nele; o que entra pela
metade é vizinho. A borda da peça também conta.

**O tamanho mínimo declarado fica entre o medido e o dobro dele.** O medido é
o maior entre a largura em que a letra chega a 7 pixels e a em que a parte
mais fina do símbolo chega a 1,5; na Ipê é a letra que manda, com 38. Abaixo
do medido o mínimo permitiria uma marca ilegível; acima do dobro, proibiria a
marca no crachá, onde ela cabia.

**O editor ganhou copiar e colar, e o grupo passou a escalar.** Aplicar uma
marca é levar a mesma assinatura de prancha em prancha em tamanhos e cores
diferentes, e o editor não fazia nem uma coisa nem outra. Colar na mesma
prancha desloca a cópia doze pixels, senão ela some em cima da original e
parece que nada aconteceu. O grupo escala **por igual** pela largura — a letra
e o traço vão junto —, e `redimensionar` continua recusando o grupo: largura e
altura soltas obrigariam a escolher entre esticar a letra e mudar o corpo.
"Recolorir tudo" é o caminho até a versão de uma cor, e "Nova prancha" com
"Nome da prancha" é o caminho até as páginas do manual.

**Os rascunhos são à mão, e a plataforma só os registra.** Ela não tem como ver
papel. O que o caderno guarda é o que o requisito 7 pergunta: a ideia de cada
um, qual seguiu, e um motivo **próprio** para cada descarte — a mesma frase
nove vezes não justifica nenhum. Na defesa, o descarte contado não pode ser o
que seguiu, e o que ele ensinou não pode ser o motivo do caderno copiado.

**A CC-DG005 diagrama em milímetros, e o motor é dela.** O editor de design
mede em pixels de tela, e uma gráfica fala em milímetros, pontos e ppi: a
sangria são 3 mm, a letra do corpo é 9,5 pontos, a foto pede 300 ppi no
tamanho impresso. `diagramacao.ts` é outro modelo — malha, estilos de
parágrafo, quadros encadeados, página-mestre e o PDF com as opções da
gráfica —, e `diagramador.tsx` é outra janela, pela razão do editor de foto:
são pontos de outro programa, e não a janela de design com mais botões.

**O texto corre de quadro em quadro, e é por isso que o excedente existe.** A
matéria é uma só, os quadros têm ordem, e o fluxo quebra cada parágrafo na
largura do quadro com a largura média da família — a mesma decisão do
`linhasDoTexto` da CC-DG001, para a conta e a tela verem as mesmas linhas.
A foto **empurra** o texto: o quadro pula a faixa que ela ocupa, mais dois
milímetros de contorno. Sem isso, pôr a fogueira nas duas colunas não
mudaria nada no fluxo, e o "+" vermelho do módulo 3 seria enfeite. A matéria
foi medida para caber em seis quadros e não em cinco com a fogueira posta:
o quadro que falta na página 4 é a lição, e uma matéria curta demais a
apagaria sem reprovar nada.

**O ppi efetivo é do tamanho posto, e a escala é a de preencher.** A foto
enche o quadro sem distorcer, então a escala é a maior das duas razões e o
que sobra é cortado. Com a menor, um quadro largo e baixo daria à foto mais
ppi do que ela tem no papel. É a conta da CC-DG003 aplicada à página, e os
dois números da foto da unidade — 137 na largura da página, 285 numa
coluna — são a lição de resolução inteira.

**Número digitado e número de campo convivem, e é o defeito do módulo 4.**
Ligar o número automático na mestre não apaga os três que alguém digitou, e
a página sai com dois números um em cima do outro. A meta cobra as duas
metades — o campo ligado **e** nenhum digitado —, e a capa sem mestre é uma
terceira, porque com a mestre A ela sai com o número 1 por cima da foto.

**O PDF é retrato, e a sangria dele não inventa foto.** Exportar com 3 mm de
sangria um documento sem sangria dá 3 mm de branco em volta da capa: a meta
lê a sangria do PDF **e** a do documento. E o retrato envelhece como o da
CC-ES002: o PDF de antes de uma correção não vale pelo de depois.

**A gráfica é tela da plataforma, e a tabela dela é para aprender a ler.** O
requisito 5 manda consultar uma gráfica de verdade, e a plataforma não tem
como ver a resposta. A tabela de serviços da Gráfica Cerrado mistura o que se
pede do arquivo com o que ela não aceita, e a meta compara por **conjunto
igual**: marcar todas as exigências da lista passaria por quem leu, e não
leu. A gramatura vale por faixa, e não por um número — capa em 250 ou 300,
miolo em 75, 90 ou 120 —, porque a tabela oferece mais de um papel certo.

**O quadro se arrasta, e a borda encaixa na guia.** O diagramador escolhia o
quadro no clique e não o movia: a posição só mudava pelos campos, e quem
arrastava a foto até a coluna via a foto parada. Hoje ela anda com a mão, e
cada borda é puxada para a guia de coluna, a margem ou a linha da sangria
mais perto, a seis pixels de tela — a tolerância de `naMalha`, meio
milímetro, é menos que um pixel, e sem o ímã a malha só se alcançava pelos
campos.

**E a mesa recebe o foco no clique.** Clicar na página não dava o foco a nada,
e o Delete e o Ctrl+Z de quem acabou de escolher um quadro caíam no corpo da
página, longe da janela: "exclua o quadro do clipart" só funcionava pelo menu.

**O passo a passo do ppi dizia o que não funciona.** "Diminua a largura até
passar de 240" — e a foto enche o quadro, então quem decide a escala é a
maior das duas razões: com a altura parada em 70 mm, a foto da unidade ficava
em 174 ppi em qualquer largura. O passo manda pôr a largura de uma coluna e
apertar **Ajustar altura à foto**, que é o botão que a teoria já ensinava.

**A prova de cores reaproveita o `foraDaGama` da CC-DG001.** É o mesmo
modelo, com o mesmo aviso de que é aproximação, e as cores que perdem o
brilho na prova são as que ele marca. Escrever outra lista à mão para esta
vereda daria duas respostas para a mesma pergunta.

**A CC-DG006 não ensina programa nenhum, e por isso não tem janela nova.**
As quatro peças do requisito 3 já foram ensinadas, cada uma na vereda que o
requisito 1 exige antes: o símbolo no editor de vetor, a foto no editor de
pontos, o convite no programa de diagramação e o post no editor de design.
O que ela ensina é o que liga as quatro, e `projetoDeDesign.ts` guarda só
isso — a proposta aprovada antes, o símbolo que é o mesmo nas duas peças, a
origem de cada imagem, as versões, a pasta e o retorno. É a decisão do
`projetoDocumental.ts` da CC-ES012, pelo motivo escrito lá. As janelas ganharam
o que todo programa de verdade tem e o projeto precisou: a prancha muda de
tamanho para os formatos do feed, e o diagramador põe imagem vetorial e
acrescenta parágrafo.

**A versão descartada sai do arquivo, e não de uma lista.** O requisito 4 pede
apresentar as versões descartadas e a razão de cada uma, e uma lista escrita à
parte seria contar um processo, e não mostrá-lo. As versões são as pranchas
do arquivo que não são as duas peças finais: a primeira ideia do símbolo e o
post encolhido, que só existem porque alguém duplicou antes de refazer — e é
por isso que a meta do post cobra a prancha guardada.

**O post encolhido é o convite com outra largura, e é a lição inteira.**
Proporção de folha A5, que nenhum feed usa; a letra do papel, que no celular
chega a sete pixels; e o parágrafo inteiro. O post adaptado perde a hora no
corte — e é a hora que o público aponta no módulo 8. Essa premissa tem trava
própria: um post de referência que já trouxesse a hora apagaria o retorno sem
reprovar meta nenhuma.

**O post se mede pelo que sai nele.** Trocar o tamanho da prancha não move
nada, como em todo programa de desenho — e do convite em A5 para o quadrado
de 1080, o crédito miúdo e o clipart do pé ficam inteiros abaixo da borda,
cortados e invisíveis. Contados, eles deixavam "Letra de celular" vermelha por
um texto que não aparece na tela nem no arquivo exportado. As metas do post
leem `oQueSaiNoPost`: o que toca a prancha. O que está meio dentro continua
contando, porque esse aparece cortado.

**O retorno muda a peça, e o registro sozinho não fecha.** Cada comentário que
pede mudança traz a conta que diz se a peça o atende; elogio, gosto e opinião
de quem não é do público não trazem conta nenhuma, e por isso não fecham a
meta. Registrar "pus a hora" sem pôr não muda o post, e pôr a hora num
parágrafo que estoura as trinta palavras quebra o que a lição anterior fechou.

**Foto com `resolucao` é desenhada ponto a ponto.** O campo existe para a
imagem de poucos pontos da CC-DG002, cujo serrilhado é a lição. Posto numa
foto de 1640 pontos, o editor tentou desenhar dois milhões e setecentos mil
quadrados e o teste que clica morreu sem memória. A foto do post não o leva.

**O diálogo da nuvem também sobe no celular.** A caixa de mover ficava
centrada com o Concluído debaixo da cápsula de tarefas — o defeito que a
CC-ES001 e a CC-ES004 já tinham corrigido nas janelas delas, e que a nuvem
ainda carregava desde a CC-ES006. A regra que sobe vem depois da que centra,
e `nuvem.test.tsx` confere a ordem.

**O editor de design passou de trinta ferramentas, e cada uma avisa quando
age.** A HM079 manda demonstrar vinte ferramentas e cinco atalhos do programa
escolhido, e o dono da plataforma decidiu que a demonstração é neste editor.
Com as sete de antes não havia vinte para escolher. A coluna ganhou as que os
programas vetoriais têm em comum — prancheta, curvatura, lápis, linha,
polígono, estrela, pincel, borracha, tesoura, girar, refletir, escala,
conta-gotas, mão e zoom —, as guias que se puxam da régua, e as letras de cada
uma no teclado. As contas moram em `ferramentasVetoriais.ts`, sem tela.

`aoUsar` diz o nome da ferramenta quando ela **fez** alguma coisa, e `aoAtalho`
o do atalho quando ele **agiu**: Ctrl+C sem nada escolhido não avisa, e
escolher o lápis na coluna também não — o aviso sai quando o risco vira
caminho. É o "clicar no botão e não fazer nada não mostra ferramenta nenhuma"
da teoria do módulo 4, e o laboratório só conta o que chegou por ali. Os
nomes são texto nas duas pontas, e `ferramentasDoPrograma.test.ts` lê a fonte
do editor e reprova o nome do catálogo que ele nunca avisa: trocado num lado
só, a ferramenta deixaria de contar sem erro em lugar nenhum.

Quatro decisões erram calado se invertidas:

- **o lápis simplifica antes de alisar.** O ponteiro manda um ponto por
  movimento, e um risco de dois segundos tem duzentos; com duzentos nós o
  caminho não se edita. Fica o ponto que está a mais de dois pixels de tela da
  reta entre os que sobraram, e a curva de Catmull-Rom passa pelos que ficaram;
- **girar converte retângulo e elipse em caminho**, porque o modelo guarda a
  forma pela caixa e uma caixa não fica torta. Texto e foto não giram aqui, e
  a janela diz isso em vez de girar só o resto calada;
- **a borracha só apaga o que tem área**, e a passada que não tocou nada não
  vira passo no Ctrl+Z. O rastro é a união de discos ao longo do caminho, por
  `unirTodos`, e não par-ímpar: dois discos sobrepostos abririam um buraco
  justamente onde a borracha passou duas vezes;
- **as guias só encaixam à vista.** Guia escondida que continuasse puxando
  faria a forma pular para uma linha que ninguém vê. Encaixam a borda, o meio e
  a outra borda de quem se arrasta, o canto de quem se desenha e o nó da
  caneta — é o que faz a construção do emblema D1 sair exata.

As guias também se põem pelo número, no painel da prancha: puxar da régua é
gesto de mouse, e no celular o dedo na régua rola a mesa.

A teoria do módulo 5 promete a **suavização** do lápis e o **Simplificar**
caminho, e os dois existem: a barra de controle mostra a suavização quando o
lápis ou o pincel está na mão, e Objeto › Simplificar caminho refaz o caminho
escolhido pela mesma conta, com a mesma suavização. Referência que promete o
que o programa não tem é pior do que referência nenhuma.
