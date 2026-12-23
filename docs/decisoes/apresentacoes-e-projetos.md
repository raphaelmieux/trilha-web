# Apresentações e projetos: CC-ES011 a CC-ES013

O PowerPoint, o projeto documental e o projeto de dados.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A janela do PowerPoint saiu antes da cópia, e o palco já era a cópia.** Ela
morava dentro de `ApresentacaoLab.tsx` — barra de título, as onze guias, a
faixa, a tira de slides, o palco, os bastidores —, tudo privado ao requisito 9
da AP044. A CC-ES011 é a vereda de Apresentações e precisa dela, então
`powerpoint.tsx` saiu pela decisão de `word.tsx`, `excel.tsx`, `explorer.tsx`,
`leitorDePdf.tsx` e `correio.tsx`.

E dentro dela o palco já era um **segundo desenho** do mesmo slide, já
divergido: ele fixava `alignItems: 'flex-start'` onde a tira lê
`imagensAlinhadas`, então um par de fotos desalinhadas aparecia diferente nos
dois lugares. Ele era um segundo desenho só porque precisava de um título
digitável — `FolhaDoSlide` recebe `aoEscreverNoTitulo`, que é a regra do
`aoBuscar` do Explorador, e palco, tira e prévia voltaram a ser um.

O modelo desceu junto, para `apresentacao.ts`: `Modelo`, `Layout`, `Slide` e as
cores dos temas moravam ao lado da apresentação de partida e das sete metas da
AP044, então o tipo de um slide dependia das metas de um exercício. É o encaixe
que `planilha.ts` tinha com `metasDaAp043.ts`. Na mesma volta `planilhaDe`
desceu de `cadernoDoClube.ts` para `planilha.ts`, porque uma planilha de custos
na CC-ES011 a importaria do caderno da CC-ES003.

**O slide mestre é o estilo da CC-ES002 pelo outro lado, e a direta vence os
dois.** É por isso que o requisito 1 exige aquela vereda. A aparência sai de
`SlideMestre` e a formatação aplicada à mão vence ela ao desenhar — e é essa
precedência que faz a lição existir: mexe-se no mestre, **nada muda na tela**,
porque a direta continua lá ganhando. Limpar Formatação não encosta no texto, e
redigitar o slide "também resolve", que é como se perde um slide inteiro sem
perceber. `FolhaDoSlide` recebe o mestre, e não uma tabela de cores: uma fonte
só de aparência, em vez de duas.

**O desalinho não existe num slide: existe na diferença entre dois.** Quem
desenha caixa de texto à mão acerta a posição de um e erra a do seguinte por
alguns milímetros; abra qualquer um, está bonito; passe de um para o outro, o
título pula. Por isso `desalinhoDasCaixas` mede a **diferença** e nunca a
posição: medir um slide aprovaria uma apresentação inteira torta desde que o
primeiro estivesse bom, que é exatamente como ela chega. E a descoberta sai de
ver dois slides seguidos, e não de entrar na apresentação — marcá-la na entrada
premiaria o clique e não a observação.

**A folha desenha igual com imagem boa ou ruim, e é essa a premissa.** Resolução
não aparece no desenho: a foto pequena esticada fica bonita no monitor e
serrilhada no telão, que é por que tanta apresentação chega assim. É a decisão
de `leitorDePdf.tsx` — a folha desenha igual com texto dentro ou sem —, e se a
tela marcasse qual é qual o requisito 4.3 não teria o que demonstrar. Quem
relata a medida é o programa, onde o PowerPoint a relata: o painel de
Acessibilidade, em Revisão, que escreve "contraste insuficiente" e nunca se a
tarefa está cumprida.

**E o ppi da caixa Compactar Imagens é por polegada de slide, não por pixel de
tela.** A primeira conta aqui dividia por 96, e dava 1760 pixels onde o
PowerPoint dá 1173. `POLEGADAS_DO_SLIDE` — 960 pontos a 72 por polegada — é a
ponte entre os dois números que o requisito fala, e com ela os três valores que
a caixa oferece custam coisas diferentes: 96 ppi serrilha, 150 e 220 não. Sem
ela, a escolha seria um número que não muda nada.

**O corpo do slide é uma caixa de texto só, e foi a trava que clica quem
cobrou.** Ele era um campo por tópico, e aí **não havia gesto nenhum para
apagar um**: a meta de seis tópicos por slide era impossível de fechar com o
motor inteiramente correto, que é pior do que uma tarefa que abre verde — uma
dá uma tarefa de graça, a outra deixa quem fez tudo certo olhando uma lista
vermelha sem nada na tela explicando. Uma caixa só é o que um espaço reservado
de conteúdo é, e dela o apagar sai de graça. As linhas vazias **do fim** saem,
porque Enter no fim da lista cria uma que ninguém vê; as do meio ficam, porque
linha em branco entre dois tópicos é escolha de quem escreve.

**As dez informações essenciais são declaradas, e há duas maneiras de carregar
uma.** Medir "perda de conteúdo essencial" lendo a prosa seria máquina frágil
que um dia para de achar o que procura e aprova tudo calada. Declaradas, a
lição pode **dizer** quais são — que é o que um examinador faz: ele não pede
para adivinhar o que considera essencial. E o custo deixa de ser texto no
módulo 7, quando a tabela digitada vira gráfico: procurar as dez no texto
acusaria de perda justamente quem cumpriu o requisito 4.4, então `peloGrafico`
é um campo e não uma exceção escondida numa condição.

**O telão com a luz da sala é da plataforma; o modo do apresentador é do
programa.** Nenhum programa simula projetor, então o botão que acende a luz
mora no painel de tarefas, onde as coisas da plataforma moram — é a decisão do
caderno da CC-ES009. O modo do apresentador é do PowerPoint e fica na faixa. A
mesma régua separou o caderno, que recebe a classificação dos três erros, a
justificativa de cada corte e a abertura da fala: três coisas que o PowerPoint
não tem onde guardar.

**E o painel desce para baixo do palco no celular, inteiro.** Ele é o único
lugar onde o programa relata o contraste, que é o caminho do requisito 2.5:
esconder o painel tiraria a tarefa da tela estreita. É a regra de sempre —
reduzir a tela nunca reduz o que dá para fazer nela —, e é o que a margem de
revisão da CC-ES002 faz do lado dela.

**Cortar slide e cortar palavra são duas contas, e as minhas duas soluções de
referência erraram as duas.** A que encurtava cada tópico nas oito primeiras
palavras jogou fora o "dezenove horas" da saída do ônibus; a que tirava tópicos
até o slide caber em vinte palavras jogou fora a Chácara Recanto Verde e o Pix.
Cortar palavra é **reescrever a linha mais curta**, e não apagar a linha — por
isso as dez essenciais viajam conjugadas com as metas que encurtam, e não só
com a do corte. E o corte entrega slides acima do orçamento de propósito: se
ele já resolvesse as vinte palavras, o módulo 10 abriria verde.

**Trava que mede vocabulário em vez de papel reprova o certo.**
`desenhoDoGrafico.test.ts` procurava o nome `DesenhoDoGrafico` em qualquer
lugar de um arquivo de tela, e reprovou `powerpoint.tsx` por um **comentário**
que diz de onde o desenho vem. Aquela janela não desenha gráfico nenhum. Hoje a
varredura procura a chamada de JSX no código já sem comentários, e a guarda do
apagador olha para o resto do arquivo. O jeito de satisfazer a versão antiga
seria apagar do comentário o nome do lugar onde o desenho mora, que é o defeito
que o aviso do digitalizador já teve.

**Trava cujo custo cresce com o repositório falha com cara de acaso.** Três
delas leem a folha **publicada** — a da marca, a do fundo e a do seletor de
cores do Scratch —, e compor a folha roda o Tailwind sobre o `content` inteiro.
A da marca a compunha duas vezes, uma por `it`, e no dia em que a CC-ES011
entrou as duas passagens cruzaram o limite de cinco segundos: vermelha sem
ninguém ter mexido na folha, passando numa máquina e perdendo noutra, e sem
ninguém desconfiar do código. `folhaPublicada` a compõe uma vez e a guarda, e
as três declaram o orçamento, porque ele é de um passo de build e não de uma
asserção.

**O vínculo entre duas peças não é de nenhuma das duas.** A CC-ES012 é a
vereda de integração: as cinco peças que o requisito 3 pede já foram
ensinadas, cada uma na vereda que o requisito 1 exige antes dela. O que ela
ensina é o que nenhuma podia ensinar sozinha — que as cinco são um conjunto, e
que um conjunto tem **uma** fonte da verdade.

Guardar o vínculo no documento faria `documento.ts` importar `planilha.ts`, e
a CC-ES002 passaria a depender da CC-ES003 por causa de uma vereda que vem
depois das duas. Guardá-lo na planilha seria pior: ela não sabe quem a lê, e é
isso que a torna fonte. Ele é do **conjunto**, e mora em `projetoDocumental.ts`.

**E as peças chegam quase prontas, de propósito.** Produzi-las é o que as
veredas do requisito 1 mediram, uma a uma, e repetir a tarefa aqui mediria de
novo o que já foi medido — é a decisão do módulo 6 da CC-ES004. O que falta em
cada uma é o que a faz parte de um conjunto: o documento não carrega a
identidade nem diz onde estão as outras quatro; a planilha calcula sobre
números digitados; o formulário coleta num formato que a planilha não lê sem
alguém redigitar; o gráfico da apresentação é figura colada; o dossiê não
existe. Nenhuma dessas faltas aparece olhando a peça sozinha, e é isso que
torna cinco arquivos soltos indistinguíveis de um conjunto. Por isso são
**premissas**, com trava própria: consertar uma por engano apagaria a lição
daquele módulo sem reprovar nada.

**`incorporado` lê diferente aqui, e não é contradição.** `ComoChegou` alarga a
`VindoDaPlanilha` da CC-ES011, e o quarto valor é o que o comentário dela nomeia
como "o que nenhuma delas é": digitar o número na peça. Lá `incorporado` é "a
única que acompanha e viaja sozinha", e continua sendo — para a pergunta de lá,
que é "o quadro mostra os números do ano passado?". A pergunta daqui é outra:
"mexer na planilha de controle chega até ele?". Não chega: o que ele acompanha é
a cópia que viaja dentro dele, que é uma segunda fonte. As duas leituras são
verdadeiras, e a distância entre elas é a vereda inteira.

**O `como` do gráfico é do gráfico, e virou segunda fonte por um dia.**
`GraficoNoSlide.como` é onde a CC-ES011 o pôs e de onde a janela do PowerPoint
o desenha; o conjunto guardava uma cópia no número. A derivação do módulo 6
vinculava o gráfico e deixava o número dizendo `imagem`, então o requisito 8
nunca fechava — com o gráfico certo na tela, lendo a planilha, e a conta do
conjunto chamando-o de figura. `comoChegou` pergunta a quem guarda a resposta.

**A conta da identidade pergunta por campo que a peça pode carregar.** Ela
perguntava por valor — "`undefined` não diverge" —, e aí um documento com a cor
certa e **nenhuma** fonte passava. Chave presente com `undefined` é "pode e não
carrega", e isso é divergir; chave ausente é "não tem onde guardar", e aí não há
o que comparar. A planilha carrega cor e mais nada, porque `Celula` tem cor e
negrito, que é o que a guia Início oferece por célula.

**O dono não é um acesso concedido.** `papelDe` inclui a propriedade, então
quem criou a pasta sempre "tem acesso" a ela e aparecia como fora da função — a
conta acusava a pessoa de ter criado a pasta. De quem é o conjunto é o
requisito 7, e é lá que a propriedade passa para a conta que fica no clube.

**Permissão por função é disciplina, e o que a torna conferível é a equipe
declarada.** A nuvem compartilha com pessoas: ela não sabe quem é tesoureiro.
"Por função" se confere comparando quem tem acesso a uma pasta com quem exerce
a função que ela serve — e as duas direções custam, por motivos diferentes:
acesso a mais é a pasta de contas aberta para quem não é dela, acesso a menos é
a tesoureira pedindo o arquivo por mensagem e criando a cópia que diverge.

**O dossiê é o que sai do clube, e o que sai é decisão.** O requisito 3.5 pede
reunir as peças **destinadas a distribuição**, e não as cinco. Juntar a planilha
de controle "porque faz parte do conjunto" entrega às famílias o que o clube
gasta e o nome de cada conselheiro. E reunir se conta por **origem**: o mesmo
documento combinado três vezes dá um arquivo de três páginas sem ter reunido
nada — o número está certo, e não é o número que a tarefa queria.

**A conta do total simula a mudança, porque nenhuma outra o separa.** `=240`
começa por igual, devolve o valor certo e não acompanha nada — é a família do
`=820+910+1180` da CC-ES003, e nenhuma conta sobre o estado de agora o distingue
de `=B3*B5`. A planilha alterada é descartada, pela razão escrita no módulo 2 da
CC-ES003.

**Conjunção redundante não mede nada, e mede errado onde as duas discordam.** A
meta do acesso por função carregava um segundo "a diretoria ainda acha o
conjunto", lido da lista de acesso da raiz. `acessosForaDaFuncao` já cobra isso,
porque a diretoria é a função que a raiz serve — e no dia em que a raiz fosse
dela, o dono não aparece na lista de acesso e a conjunção reprovaria um
repositório certo. Quem mostrou foi a mutação: ela sobreviveu.

**Classe de programa imitado usada na tela e definida em folha nenhuma.**
`.btn-ghost` é o caso que esta casa já pagou: três laboratórios o usavam e ele
não existia em folha nenhuma — saía como texto solto, sem área de clique, sem
erro no console. Escrevendo a CC-ES012 eu inventei oito nomes plausíveis
(`fb-barra-lab`, `fb-bt-lab`, `fb-tabela-respostas`, `fb-recado`,
`fb-tipo-fixo`, `pp-mini`, `pp-mini-numero`, `pp-regua`), com `tsc` e lint
verdes nos oito: no navegador a tela desenha quase certo, a barra sem fundo e a
tabela sem borda, e ninguém estranha porque ninguém sabe como devia ser.

`classesDoPrograma.test.ts` cobra isso. As do Tailwind ficam de fora — são
geradas e são milhares —, e o prefixo sai das folhas, para a janela nova ser
coberta no dia em que nascer. O sufixo numérico é pulado porque o prefixo da
planilha é `pl-`, que é também o `padding-left` do Tailwind: `pl-4` e `pl-bt`
dividem o prefixo e só um dos dois mora numa folha escrita à mão.

Ela achou oito pré-existentes, cada uma usada uma vez só. Sete eram embrulhos
cujo layout vem das peças de dentro, então a classe não pintava nada — e tirar
uma classe que folha nenhuma casa não muda o que se desenha, que é o único
conserto provável sem navegador. A oitava não era neutra: `wd-item` era item de
menu do Word, e `.wd-menu-item` é a classe que `word.tsx` define e que os outros
quatro laboratórios de Word usam. Aquele laboratório tinha nome próprio,
pintando nada, e o teste dele procurava por esse nome — a trava estava amarrada
ao defeito.

**A fileira de abas e a barra de fórmulas do Excel estavam escritas cinco vezes
cada.** A fileira morava em `excel.tsx` para a pasta de uma planilha só e à mão
dentro de quatro laboratórios para as de várias; a barra morava nos cinco e em
lugar nenhum. E as fileiras já tinham divergido no lugar mais visível: o botão
"+" aparecia em duas e faltava nas outras três, então a mesma suíte mostrava
dois Excel conforme a lição. `aoTrocar` entra pela presença do setter, como o
`aoBuscar` do Explorador: sem ele a pasta é de uma planilha só, e prometer o
gesto numa pasta de uma aba seria prometer um clique que não muda nada.

A `BarraDeTarefas` foi a terceira: ela tinha os dois nomes escritos dentro, e a
CC-ES012 abre o construtor de formulários com a planilha. A lista é parâmetro
agora, e mora no **laboratório** — quais programas estão abertos é decisão do
exercício, e não da janela.

**A primeira guia do Word é "Início"; a do Excel é "Página Inicial".** Escrever
a do Excel na lista de guias usáveis do Word não estoura nada: a guia sai
desenhada em cinza, avisando que não faz parte do exercício, e a faixa fica
**vazia** — porque a condição que escolhe o grupo compara com um nome que
nenhuma guia tem. Foi a trava que clica quem achou.

**Lição cujas metas moram em dois programas precisa dos dois abertos.** Duas das
três metas do módulo 5 são fórmulas na aba Controle, e a lição começa no
construtor, que é onde as respostas chegam. Com uma tela só ela era impossível
de vencer com o motor inteiramente correto — e a asserção fraca da trava que
clica ("fechou ao menos uma") escondia isso. Dois programas abertos querem dizer
barra de tarefas, que é a regra do laboratório de compactar da AP041.

**A transferência de propriedade sai da linha de quem recebe.** `SeletorDePapel`
desenha "Proprietário" na linha do dono e **descarta** o `aoTransferir`: no
Drive se transfere da linha de quem recebe, e é por isso que só se transfere
para quem já tem acesso. Pendurado na linha do dono, o único gesto que o
requisito 7 pede não desenhava nada. A caixa ganhou o passo de dar acesso que a
ordem de verdade exige.

**`setState` dentro do atualizador de outro não tem promessa.** O React pode
rodar o atualizador de novo e jogar o resultado fora, e o efeito colateral vai
junto. Nenhuma trava daqui separa as duas formas — a que clica passa com as
duas —, e é por isso que o comentário em `projetoNaPlanilha.tsx` diz que ela
não achou isto: o que decide é a regra, e não um teste.

**Seis superfícies e uma moldura.** As outras veredas abrem **um** programa, e
por isso cabem num componente. Esta abre seis, e um componente com os seis
dentro passaria de duas mil linhas e teria seis assuntos. Cada superfície mora
no arquivo da janela que ela veste; o que fica na moldura é o estado do
conjunto, a lista de tarefas, o aviso e o despacho — que é um `Record`, então a
décima primeira lição não compila até alguém dizer em que tela ela abre.

E os nomes de programa imitado são os **mesmos** das outras veredas — `word`,
`excel`, `powerpoint`, `leitor-de-pdf`, `nuvem`, `formulario-na-web` —, porque a
lembrança do aviso de tela pequena é por programa: nome próprio por vereda daria
seis avisos a quem já tinha dispensado os seis.

**A vantagem da correta se mede na vereda antes de abrir.** A CC-ES012 abriu com
seis questões em que a correta se lia pelo tamanho, a pior com dezenove
caracteres de vantagem — 8,6% das setenta. Diluída no corpus isso não diz nada
sobre o arquivo novo, e é por isso que `qualidade.test.ts` mede cada vereda
sozinha. As seis voltaram a ser afirmações curtas, e a conta foi a zero.

**A CC-ES013 é a primeira vereda em que a base chega suja, e a bruta continua
bruta.** A CC-ES009 e a CC-ES010 entregam a base fechada e arrumada: lá, mexer no
dado é o atalho que as duas existem para recusar. Aqui arrumá-la é o trabalho —
é o requisito 4 —, com uma condição que as anteriores não tinham como cobrar: o
requisito 9 pede a bruta **e** a tratada na entrega, e só entrega a bruta quem
limpou numa cópia. Por isso toda meta de limpeza viaja conjugada com
`brutaIntacta`, que compara a grade inteira — inclusive uma `CONT.VALORES`
escrita ao lado para conferir os sessenta, que já a deixa de ser como chegou.

**A base é o clube da CC-ES009, com folga de um.** Os mesmos sessenta e um
membros, com os nomes, as unidades e as idades de lá, cruzados com um
questionário de transporte — e a trava confere a idade de cada inscrito contra
a base do acampamento. A folga curta é a lição do requisito 4 encostando no 3:
excluir as quatro linhas de quem não respondeu derruba a base para cinquenta e
sete, abaixo do mínimo, e joga fora quatro presenças verdadeiras. As quatro
perdem as **duas** colunas do questionário juntas, e é isso que deixa a média
por grupo de `SOMASE ÷ CONT.SE` certa sem `MÉDIASE` — quem não tem grupo não
entra na soma nem na contagem de grupo nenhum.

**O certo e os defeitos se escrevem separados, e a bruta sai dos dois.**
`MEMBROS` é a base como devia ser; `DEFEITOS` é o que a exportação fez com ela.
Escrever a bruta e a tratada à mão seriam duas cópias da mesma gente, e a
primeira correção de um nome numa delas faria a trava cobrar um conserto que
não existe. E é `DEFEITOS` que diz o que cada conserto devia produzir —
inclusive quando o conserto certo é a célula **vazia**. A tratada se confere
por **pessoa**, nome e unidade, e não por linha: classificar a tratada é
legítimo, e há duas Ana Clara Ribeiro.

**Os quatro comandos de limpeza têm o caminho errado que o Excel tem.** Mover ou
Copiar com a caixa "Criar uma cópia" desmarcada, como ela nasce, só troca a aba
de lugar. Substituir Tudo com uma célula só selecionada procura na planilha
inteira, e sem "célula inteira" transforma o Pedro Aguiar em Pedro Águiar — com
a contagem de trocas parecendo a esperada. Remover Duplicatas compara o que
está escrito, então antes de padronizar não acha a Carla repetida, e com só o
nome marcado apaga uma das Anas. E o cabeçalho "Distância (km)" também tem
"km": quem seleciona a coluna pela letra apaga o do título junto.

Nenhum deles avisa, porque o Excel não avisa; quem avisa é a lista de tarefas.
E o último custou uma decisão: a aba tratada era achada pelo cabeçalho inteiro,
e o "km" apagado a fazia deixar de ser reconhecida — todas as metas da lição
apagavam sem nada na tela explicando. Hoje ela é achada pelo "Nome" em A1, e o
cabeçalho intacto é uma conta própria, que diz o que aconteceu.

**Dois impossíveis, duas decisões.** O 1.250 da Isabela é o único defeito que a
planilha aceita como número — mil duzentos e cinquenta — e puxa a média da
distância da bruta de seis para trinta quilômetros sem nenhuma célula com cara
de errada. Ele tem evidência do certo: ela vem a pé, e a mesma coluna tem outros
números com ponto no lugar da vírgula. O 41 da Ana Clara não tem — pode ser 11
ou 14 —, e o conserto certo é a célula vazia com a linha mantida. Adivinhar 14
reprova, e apagar a linha também.

**A conta confere a aba que ela lê, e não só o resultado.** A mediana da
presença sai **igual** na bruta e na tratada — a bruta só tem a linha repetida
a mais. Conferindo só o número, a conta sobre a base suja passaria, e é
justamente a que a limpeza existe para não deixar alguém fazer. É a terceira
metade da regra da CC-ES003 e da CC-ES009: a função, a aba e o resultado.

**O gráfico lia a conta que atravessa a aba contra a própria aba.**
`pontosDoGrafico` e `pontosDaDispersao` liam pela `valorDaGrade`, cujo acessador
ignora o nome antes da exclamação: uma tabela de `CONT.SE(Tratada!D2:D62;A2)`
resolvia a conta contra a própria aba de resumo, e o gráfico desenhava barras
plausíveis e erradas ao lado de células que mostravam o certo — porque a grade
já recebia a pasta e o desenho não. É o defeito que `contaConfere` da CC-ES009
registrou do lado da conferência, agora do lado do desenho. Os dois leem por
`valorCalculado` com a pasta junto, e sem a pasta a referência a outra aba lê
vazio, que é o que a célula também lê.

**O painel cobra a pergunta no título, e o tipo sai dela.** As regras de tipo
são as da CC-ES009, e não critério novo: linha nunca, porque a base não tem
tempo; pizza só sobre uma coluna de "Quantos", porque média não soma todo
nenhum; dispersão só sobre as duas medidas da tratada. As duas abas de resumo
que faltam chegam prontas, pela decisão do módulo 6 da CC-ES004 — as contas
delas são `CONT.SE` e `SOMASE`, que o módulo 6 já mediu.

**O rascunho da conclusão tinha 560 palavras, e a lição era sobre cortá-lo.** A
meta das duas páginas abria vermelha só porque a parte do "não permitem
afirmar" estava vazia; o rascunho cabia, e a lição de "duas páginas é o limite"
não tinha o que ensinar. Nenhuma trava de motor sentiu — quem viu foi a trava
que clica, lendo a régua de palavras. Hoje o rascunho reconta a limpeza e o
painel, que é como a primeira versão de todo relatório sai, e a premissa tem
trava própria.

**Duas conjunções das metas eram redundantes, e a mutação as achou.**
`nomesIntactos` repetia o que `colunaCerta` já cobra — a linha precisa designar
alguém que existe, e o Pedro Águiar não existe —, e `todoMundoNaBase` nas metas
dos impossíveis e das ausências repetia o que as próprias contas já exigiam da
linha delas. Saíram, e a guarda contra apagar alguém por engano foi para onde
ela significa alguma coisa: o "sem estragar o resto" da primeira meta de
número, que agora conta as sessenta e uma pessoas.
