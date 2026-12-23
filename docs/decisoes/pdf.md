# Os documentos portáteis: CC-ES004

O motor de PDF, o reconhecimento, a assinatura e o digitalizador.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O PDF calcula, porque a CC-ES004 cobra o que não se vê.** O requisito 5
manda digitalizar um papel, reconhecer o texto e **comprovar o resultado
localizando uma palavra dentro do arquivo** — enunciado vazio se a procura
achar a palavra de qualquer jeito. O 4.4 manda reduzir o tamanho *explicando o
que se perde*, o que não se explica sem haver perda. O 6 manda distinguir a
assinatura colada da verificável, e as duas desenham o mesmo rabisco na mesma
página.

Então `documentoPdf.ts` é motor: a procura lê a camada de texto que existir, a
compressão tira nitidez de quem é imagem, o reconhecimento erra quando a
captura está ruim, e a assinatura verificável guarda o documento de quando foi
assinada.

**A página desenha igual, com texto dentro ou sem.** `linhas` é a tinta e
existe sempre; `texto` é a camada por baixo, e `undefined` nela é documento em
imagem. `procurar` lê `texto` e nunca `linhas` — lendo o desenho, a palavra
apareceria em qualquer documento, inclusive na foto de papel que não tem uma
letra dentro, e a comprovação do requisito 5 passaria a comprovar nada.

**O reconhecimento erra, e erra parecido.** Captura torta, escura ou sem
nitidez não devolve garrancho: devolve `Acarnpamento`, com o `m` virando `rn`,
que é a troca mais famosa que existe e a mais cruel — lida rápido, ela é a
palavra certa. Texto que **falta** se percebe olhando o tamanho; texto **quase
certo** não se percebe de jeito nenhum, e os dois falham na procura igual. Do
lado de fora o arquivo passou a ser "pesquisável", e é essa a parte que
engana.

**A ordem entre comprimir e reconhecer custa, e nada avisa.** A nitidez só
desce. Comprimir **antes** deixa o reconhecimento com menos do que ler e o
texto sai furado; comprimir **depois** não mexe no texto, que é leve e já está
gravado — o arquivo continua pesquisável e só a foto fica feia. Nos dois casos
o arquivo encolhe o mesmo tanto. É a família do sumário que guarda o que leu e
do PDF que congela.

**E a foto de papel pesar muito mais que a página digitada é premissa, não
constante solta.** É dela que sai por que comprimir um documento digitado não
adianta e comprimir um digitalizado adianta muito. Igualadas as duas, todas as
contas relativas continuariam passando e o requisito 4.4 viraria um botão que
mexe num número — por isso ela tem trava própria.

**Reconhecer não passa por cima de quem já tem texto**, e a trava disso precisa
de uma digitalizada **já reconhecida**, nunca de uma digital: a digital não tem
captura, então a primeira metade da guarda sozinha já a protege e a segunda
nunca é exercitada. O caso de verdade é o do requisito 8 — juntam-se cinco
documentos, manda-se reconhecer o dossiê inteiro, e as páginas que estavam
boas são relidas, trocando texto exato por texto adivinhado num arquivo que
continua dizendo "pesquisável".

**A assinatura colada e a verificável são iguais no dia de assinar.** O que
muda é **depois**: a verificável guarda a impressão do documento e quebra se
alguém mexer; a colada é um desenho, não tem o que comparar, e por isso nunca
acusa nada — que é exatamente por que ela não prova. Quem escolhe pela tela
escolhe no escuro. A impressão lê também os campos de formulário, senão daria
para assinar a ficha em branco e preencher depois.

**Juntar não leva assinatura adiante.** A verificável afirma sobre o documento
que foi assinado, e o juntado é outro: sobrevivendo à junção, ela estaria
afirmando sobre páginas que nunca viu, e mostrando "válida" para quem
conferisse.

**"Não permitir copiar" é pedido, e não trava.** O campo se chama
`pedeAoLeitor` por isso. `copiarTexto` devolve o texto **apesar** dele, de
propósito: fazer a simulação obedecer ensinaria que a restrição é uma trava —
que é a crença que o requisito 7 existe para desfazer — e ensinaria pela via
pior, a de quem confiou e mandou o documento adiante. Pelo mesmo motivo
`removerSenha` existe: quem sabe a senha salva sem senha, e a partir daí o
arquivo circula aberto. A ferramenta que faz isso não é de invasor, é o
próprio programa.

**O leitor de PDF saiu antes de a cópia existir.** A CC-ES004 abre o mesmo
leitor em cinco dos sete módulos — juntar, comprimir, preencher, assinar e
montar o dossiê. `leitorDePdf.tsx` é a janela, e é a mesma decisão de
`word.tsx`, `excel.tsx` e `explorer.tsx`, pelo motivo escrito nos três. Como
eles, ela exporta **peças sem estado**: quem guarda página ativa e documento é
o laboratório, que é quem responde à verificação.

**A folha desenha igual, e é a premissa da vereda.** As duas espécies de
página chegam ao desenho iguais, e nada na função que as pinta consegue
distingui-las — porque não há o que distinguir **na tinta**. Se a folha
marcasse na tela qual é qual, o requisito 5 não teria o que comprovar:
bastaria olhar.

O que muda é a foto de papel: a inclinação, a margem sobrando e o contraste
aparecem de verdade, senão corrigir o enquadramento seria um clique que não
muda nada na tela e a tarefa passaria a medir obediência.

**O aviso de digitalização some assim que existir qualquer texto.** Inclusive o
que um reconhecimento malfeito produziu — e é o que o leitor de verdade faz.
Um aviso que continuasse enquanto o texto estivesse ruim poria na nossa tela a
resposta que a lição existe para o desbravador achar sozinho, e faria a
procura virar enfeite. Conferido no Chromium: o aviso sai, o documento passa a
dizer "pesquisável", e a palavra continua sem aparecer.

**A marca de "imagem" na miniatura ficava com altura visível zero no
celular.** A tira tinha teto de altura, e a conta não fechava: prévia mais
número mais marca passavam do teto, e o que sobrava de fora era a última
linha — justamente a que diz que aquela página não tem texto dentro. Hoje a
tira encolhe a **prévia**, e não o painel. É "peça que só funciona numa largura
de tela é peça que some", e quem viu foi o navegador: no jsdom não há altura
nenhuma para estourar, então o que se testa é a promessa.

**E o nome do botão é o que ele faz.** Um comando da faixa nasceu com rótulo
"Organizar páginas" e dica "Extrair ou dividir páginas", e a trava reprovou na
hora — ela lê o **rótulo**, que é o que a pessoa lê, e não o `title`. Ler o
`title` deixaria passar um botão cujo nome na tela discordasse da dica.

**O digitalizador é arquivo à parte porque é outro programa**, e não porque
uma cópia esteja a caminho — hoje só a CC-ES004 digitaliza. A arquitetura da
casa separa o programa do exercício, e escrevê-lo dentro do componente da
lição faria daquele componente duas coisas. Ele imita o arranjo que o Adobe
Scan, o Microsoft Lens e a digitalização do Google Drive têm em comum: câmera
com a borda detectada sozinha, tela de recorte com quatro cantos, fileira de
filtros, e só então salvar.

**E ele chega errado de propósito.** O requisito 5 manda **corrigir**
enquadramento e contraste; um aplicativo que detectasse a borda certa e
escolhesse o filtro bom sozinho entregaria a lição resolvida — e aqui seria
pior do que de costume, porque o gesto que ele apagaria é o gesto que o
requisito nomeia. A detecção erra como erra de verdade: pega a beirada da mesa
em vez da folha.

**O filtro é como o celular corrige contraste, e ele muda o que dá para ler.**
Original deixa a foto acinzentada e o reconhecimento erra; Preto e branco lê o
texto inteiro. Se escolher um ou outro desse na mesma qualidade de leitura, a
fileira viraria enfeite e a metade do requisito 5 que fala de contraste
deixaria de existir. A ordem da fileira sobe em contraste, e o **primeiro** é o
pior — porque é onde a foto cai sozinha.

**E consertar metade não basta, que é o ponto.** Medido no Chromium: a foto
cai torta, com mesa em volta e sem contraste, e o aviso diz "ruim". Depois de
endireitar e enquadrar pelos cantos ela fica reta e sem margem — e o aviso
continua dizendo "ruim", porque o contraste ainda é o de Original. Só com o
filtro trocado ele passa a "bom". As duas metades do requisito precisam
acontecer, e a do meio é a honesta: arrumou e ainda não serve.

**Os cantos são botões, e não só alvos de arrasto.** No celular arrastar um
alvo de 26px é difícil, e quem navega por teclado não arrasta nada. Apertar o
canto encaixa, que é o mesmo resultado do arrasto bem-feito — "reduzir a tela
nunca reduz o que dá para fazer nela", e o teclado vale a mesma regra.

**O aviso de qualidade diz o que o aplicativo mediu, nunca se a tarefa está
cumprida.** Digitalizador de verdade avisa "imagem escura" e "endireite a
página"; nenhum diz "seu exercício está errado". É a regra da régua de status
do Word e do painel de Problemas do Python.

A trava disso nasceu grossa demais: ela proibia a palavra "errado" e reprovou
a frase **verdadeira** "o texto pode sair errado", que é o aplicativo relatando
o que mediu. Ela passou a procurar o vocabulário do **exercício** — tarefa,
lição, cumprida —, porque trava que mede vocabulário em vez de papel reprova
o certo e ensina a contorná-la.

**O modelo do scanner desceu para `capturaDoScanner.ts`, e o corte caiu onde o
ícone começa.** A lista de filtros é conteúdo — o nome, o contraste que deixa,
o que custa — e o desenho é aparência. `FILTROS` nasceu carregando o
componente de ícone, o que a tornava meio modelo e meio tela; o ícone ficou em
`digitalizador.tsx`, **sem sair dele**, porque exportar um mapa que ninguém de
fora lê é oferecer segunda fonte para a mesma coisa. É a divisão de
`iconesDeLicao.ts`, e foi o próprio lint que a apontou.

**`input.value = x` não chega ao React.** Ele guarda o último valor que ele
mesmo pôs e descarta o evento quando os dois batem, então uma trava que
escrevesse direto veria a régua não reagir e acusaria o componente de um
defeito que é do teste. Quem desfaz isso é o setter nativo do protótipo. É a
mesma família do `pointerenter` que o React não escuta.

**Uma pasta do clube, sete lições.** Os documentos da CC-ES004 moram em
`dossieDoClube.ts` e são os mesmos nas sete: a ata, o orçamento, a
apresentação, a circular, as fichas e o recibo. É o arranjo do
`cadernoDoClube()` da CC-ES003, do `discoDoClube()` da CC-ES001 e do terminal
da CC003, pelo motivo escrito nos três — sete pastas diferentes ensinariam que
cada exercício acontece num computador de mentira. E cada lição parte de um
**estado** dela: o módulo 2 recebe os três PDFs que o módulo 1 gerou, e o
módulo 7 recebe o dossiê quase montado. É o campo `documento` da CC-ES002 e o
`caderno` da CC-ES003 outra vez.

**O reconhecimento ruim precisa cobrir a língua, e o buraco não se via.** A
lista de trocas do OCR começou com quatro — `m`→`rn`, `l`→`I`, `0`→`O`,
`ç`→`c` —, que é a lista das confusões famosas, e parecia bastar. Só que a
troca é **uma por palavra**, e palavra sem nenhuma dessas quatro letras saía
**intacta** de um reconhecimento péssimo: de oito palavras portuguesas comuns,
cinco passavam ilesas, e entre elas estavam "Ficha", "Recibo" e "Chácara" —
que são exatamente as três que as lições mandam procurar.

O estrago é o de sempre: a página ficava mal lida e **perfeitamente
pesquisável**. O aviso de digitalização sumia, o leitor passava a dizer
"pesquisável", a procura achava a palavra, e a armadilha do módulo 3 — reduzir
antes de reconhecer — deixava de existir para metade das buscas. Nada
estourava, e o requisito 5 comprovava coisa nenhuma.

Hoje são doze trocas, todas confusões que o reconhecimento comete de verdade,
e a cobertura é **conferida**: `documentoPdf.test.ts` passa uma lista de
palavras portuguesas comuns e cobra que nenhuma escape. A trava nomeia a
palavra que escapou, porque "alguma escapou" não diz onde procurar.

**O dossiê abre com quatro documentos, e o quinto é o recibo do módulo 4.** Ele
abria com cinco, e a meta "reunir cinco" nascia verde — a própria trava de
"nenhuma meta abre verde" pegou o desenho de quem a escreveu. Consertar
mudando a meta para seis seria contornar a trava; o que estava errado era a
pasta. Reunir **é** metade do que o requisito 8 manda fazer, e o documento que
falta é justamente o que o desbravador digitalizou dois módulos atrás.

**O padrão de nome é o da CC-ES001, e as funções são as de lá.** O requisito 8
manda nomear "conforme o padrão adotado na vereda CC-ES001", e a lição repete
isso com todas as letras. Então `moldeDoNome` e `nomeTemDataEVersao` são
importadas, e não reescritas — e escritas aqui elas **já tinham divergido**:
as daqui aceitavam `v 2` com espaço e a data em dia-mês-ano, que as de lá
recusam. O desbravador levaria bronca num nome que a outra vereda aprovou, ou
o contrário, e nenhuma das duas telas teria como saber.

A mutação é que mostrou isso. Trocar `moldes.size === 1` por `>= 1` **não
derrubou teste nenhum**: o caso que eu tinha escrito para o molde divergente
vinha sem versão, então reprovava pela conta da versão e a do molde nunca era
exercitada. É a trava passando por acaso, que é indistinguível de estar certa.

**As duas descobertas do módulo 6 não deixam marca no documento.** Ver a
assinatura quebrar e copiar o texto apesar de "não permitir copiar" não mudam
nada no arquivo — são o desbravador **olhando**, e o requisito 6 e o 7 são
sobre isso. É a família das quatro verificações do Explorador que só existem
como gesto, e como lá se justifica uma a uma: `descobertas` é uma lista na
pasta, e não um campo do PDF, porque o que aconteceu foi com quem estuda.

Elas também não podem sair de graça: assinar não basta para "viu quebrar", e
pôr senha não basta para "senha não protege". Contá-las pelo estado do
documento premiaria o clique e não a descoberta, que é o contrário do que as
duas lições existem para mostrar.

**Juntar é juntar coisas diferentes.** A meta contava páginas, e o mesmo
documento combinado consigo mesmo três vezes dava um arquivo de três páginas
sem nada reunido. Ela conta origens distintas. É "zero link não é zero link
quebrado" na forma que mais engana: o número está certo, e não é o número que
a tarefa queria.

Pelo mesmo caminho, "o PDF congela" se mede pela **divergência** entre o PDF e
a origem, e não por "editou": um documento que voltasse ao texto original
depois da edição deixaria a tarefa verde sem ter mostrado nada.

**As sete lições da CC-ES004 são um componente só, e o mapa mora fora do
teste.** É o arranjo do `LaboratorioDePlanilha` sobre `excel.tsx` e do
`LaboratorioDeExplorador` sobre `explorer.tsx`, pelo motivo escrito nos dois:
sete componentes seriam sete leitores de PDF. `PASTAS_DA_CC_ES004` traz o
estado de partida **junto** das metas, e mora no mesmo arquivo que a tela lê —
escrito só na trava, como o de Word já foi, a tela repetiria a escolha e as
duas divergiriam na primeira pasta nova, com a trava continuando verde
conferindo uma pasta que a tela não abre.

**A tela inicial do leitor é do programa, e não do exercício.** Todo leitor de
PDF tem uma — Recentes no Acrobat, Início no Foxit —, então ela mora em
`leitorDePdf.tsx` e não dentro do laboratório. E ela **não** é uma janela do
Explorador: a CC-ES001 é a vereda do Explorador, e imitá-lo aqui seria a
terceira cópia de um programa que esta vereda não ensina. Os arquivos que ainda
não são PDF aparecem na mesma lista, porque é assim que a pasta do clube está —
esconder os outros formatos tiraria da tela o gesto inteiro do requisito 4.1,
que é partir de um arquivo que não é PDF.

**A lição de assinar era impossível de vencer, e as duas metas se excluíam.**
"Assinou" pede assinatura válida; "viu quebrar" pede ter mexido depois de
assinar, o que derruba a primeira. Quem fizesse as duas coisas ficaria com uma
lista que nunca fecha — e a trava de motor passava, porque a solução de
referência dela **pulava o meio do caminho**: assinava, protegia, e carimbava
as duas descobertas à mão.

O conserto não foi afrouxar a meta, e sim escrever a sequência que a pessoa
faz: assinar, mexer para ver o selo virar "não confere", e **assinar de novo**.
É o que se faz na vida, e entregar um documento com assinatura que não confere
é o contrário do que o requisito 6 ensina. A solução de referência passou a
fazer o mesmo — solução que pula o meio prova o fim e não prova o caminho.

Quem achou foi a trava que **clica**. É a diferença que `exploradorValidator`
já documentou: trava de motor não é trava de tela.

**Dois documentos com o mesmo nome: o segundo apaga o primeiro, calado.**
`comPdf` casa por nome, então a digitalização do módulo 4 substituía a foto que
o dossiê do módulo 7 já tinha — a pessoa punha o quinto documento na pasta e
continuava com quatro, sem nada na tela dizendo que alguma coisa sumiu. As duas
são fotos do mesmo celular, e agora têm a data de cada uma no nome:
`IMG_20260719_101204` para a lista de presença, `IMG_20260702_143512` para o
recibo.

**No celular o diálogo sobe, e a regra vem depois da que o centra.** A cápsula
de tarefas mora no canto de baixo: centrado, o diálogo mais alto — o de
Imprimir — terminava a **19px** do aviso de tela pequena. Dezenove pixels não
são uma decisão. É o conserto que a CC-ES001 já fez no diálogo do sistema, e a
ordem importa: as duas regras têm a mesma especificidade, e escrita antes a que
sobe não valeria nada, sem nada estourar. A trava lê a folha e confere a
**ordem**, e não só a existência.

**E a crase dentro de comentário de template de CSS fechou a string pela
quarta vez.** Um nome de arquivo entre crases num comentário de
`CSS_DO_LABORATORIO` virou erro de sintaxe, e o servidor de desenvolvimento
continuou servindo o módulo antigo — a tela parecia certa e a medida que se
fazia nela era de um arquivo que não existia mais. Está escrito acima e
continua valendo: rode o `tsc` **antes** de medir qualquer coisa no navegador.

**A classe da insígnia de vereda nunca era conferida, e este documento
afirmava que era.** Está escrito acima, na migration da CC-ES003 e na da
CC-ES002: "escrever outra classe na migration não estouraria nada — a tela lê
a do banco, e `insignias.test.ts` compara as duas". Ela não comparava. A trava
filtra por `INSIGNIAS`, e a insígnia de vereda **não está lá**: ela nasce da
estante, de `classeDaVereda` e do ícone `route`. O filtro passava por cima
dela em silêncio.

O efeito é o de sempre: qualquer classe escrita numa migration de vereda
passava, e a estante mostraria um degrau que a plataforma não calculou. Achou-se
mutando `excursionista` para `pioneiro` na migration da CC-ES004 — nenhum teste
caiu. E o sintoma de que alguma coisa estava errada estava à vista havia meses:
`classeDaVereda` é exportada de `insignias.ts` e **não é usada lá dentro**.

A comparação nova sai da **estante**, e não do catálogo, porque é a estante
que a tela desenha — e ela cobre de uma vez as três origens de insígnia:
degrau de escada, trilha e vereda. Família nova entra sozinha. Com a guarda
contra o vazio de sempre, que aqui é um piso de cinquenta: uma estante que
esvaziasse, ou um filtro que tirasse tudo, deixaria a trava verde por não ter
conferido nada.
