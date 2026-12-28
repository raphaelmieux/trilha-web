# Programação: CC001 a CC006

Scratch, Python, o pip no terminal, o SQLite e o projeto de programa.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**Consertar é meia lição; a outra metade é dizer de que família era.** O
requisito 6 da CC002 pede identificar, corrigir **e classificar**. As duas
primeiras o computador já ajuda a fazer — o Python aponta a linha do erro de
sintaxe e escreve o traceback do de execução. Sobre o de lógica ele não escreve
nada, e é o de lógica que custa caro a vida inteira. Classificar é o que obriga
a olhar **quando** o erro apareceu, e é por aí que se acha o terceiro: é o que
sobra depois que o programa roda até o fim sem reclamar.

As famílias moram em `falhasDePython.ts`; as falhas de cada lição, no currículo,
em `falhas` — porque são conteúdo. O sintoma se escreve como quem vê a tela
veria: "a média sai sempre zero" é sintoma, "falta um int() na linha 4" é
gabarito, e gabarito faria o painel abrir resolvido.

**A classificação acontece no painel de Problemas, e não num formulário da
plataforma.** É a mesma regra do laboratório de IA, onde a avaliação crítica
mora no polegar que o próprio aplicativo tem. Todo editor de código tem um
painel de problemas embaixo — o que muda aqui é de quem é a resposta.

E quem erra recebe o que **teria visto** se a família marcada fosse a certa, e
nunca qual é a certa: com a resposta na tela, três botões viram três tentativas
e a tarefa passa a medir paciência. O painel tem altura fixa justamente porque
a moldura precisa desse número — a cápsula da plataforma sobe a altura do que o
programa imitado tem colado no pé, e painel que muda de tamanho com a tela não
dá número nenhum para subir.

**Escrever é meia lição; a outra metade é explicar o que se escreveu.** O
requisito 7 da CC002 pede um programa livre de quarenta linhas **e** apresentá-lo
dizendo o que cada parte faz — o mesmo requisito difícil da CC001, pela mesma
razão: escrever copiando é possível, explicar copiando não é. A apresentação
acontece fora do aplicativo e a plataforma não confere nada dela; o que ela faz
é preparar, lendo a estrutura e escrevendo em português o que cada pedaço faz,
para a pessoa treinar com o **próprio** programa na frente.

Quem lê o programa é o `ast`, dentro do Pyodide, e o que ele devolve é
estrutura — `esboco`, que vem junto dos achados porque as duas leituras são da
mesma árvore. As frases moram em `roteiroDePython.ts`, em TypeScript, onde se
testam sem subir doze megabytes de Pyodide. Primeira pessoa, porque é para
falar: "este laço soma as notas" se lê, "eu somo as notas" se fala.

Duas coisas que ele diz e que a árvore esconde: `x = x + 1` e `x += 1` viram a
mesma frase, porque quem escreveu a forma longa vai apresentar "somo 1"; e a
cadeia de `elif`, que na árvore é um `if` dentro do `else` do anterior, sai toda
no mesmo nível — falada, ela não é encaixada, é a próxima pergunta da mesma
série, e uma escada de degraus faria a pessoa dizer em voz alta a coisa errada
sobre o próprio programa. Função escrita e nunca chamada diz que nunca roda: é
a pilha sem chapéu da CC001, do outro lado da estante.

**O que a trava mede é a palavra da plataforma, e não a linha.** O roteiro cita
o código de quem escreveu, então uma variável chamada `faltaram` fazia a trava
do "descreve, e não julga" acusar a plataforma de uma palavra que ela não
disse. O esboço do teste é neutro por isso — um nó de cada tipo, com nomes que
não dizem nada.

**O nome do bloco na lição é o nome que está na paleta — sem tradução nossa.**
A CC001 abre o Scratch de verdade, em português, e as lições diziam
"quando a bandeira verde for clicada" (a paleta diz "quando ⚑ for clicado", com
a bandeira desenhada no lugar da palavra), "defina placar para 0" (é "mude
placar para 0"), "mude placar em 1" (é "adicione 1 a placar"), "pare tudo" (é
"pare todos"), "próximo traje" (é "próxima fantasia"), "suba 10 passos" (é
"adicione 10 a y"). E chamava o ator de "personagem", que é a palavra que a
tela não usa: sprite é **ator** no Scratch em português, costume é **fantasia**,
e o controle vermelho é um octógono de parar, e não uma bandeira.

Nada disso estoura. O desbravador lê a lição, vai procurar na gaveta, não acha,
e conclui que está no lugar errado — é o mesmo defeito de pintar o bloco da cor
errada, só que nas palavras.

A resposta vem de `scratch-l10n`, o arquivo de tradução do próprio MIT, que é o
que o editor embutido carrega; não há segunda fonte. `blocosDaLicao.test.ts`
confere cada bloco escrito nas lições contra ele, e confere também os rótulos do
editor de reserva — uma reserva com outros nomes ensinaria uma paleta que não
existe. O molde tem buracos (`mova %1 passos`), então a comparação é por padrão,
e o bloco de parar mostra que o item de menu é uma tradução à parte: o texto que
se lê é "pare" mais "todos".

**Em Python o resultado é o que sai escrito, e ele é conferido rodando.** O
tópico traz o código e, ao lado, a saída que ele produz — `exemploSaida`, com
`exemploEntrada` quando o exemplo pergunta alguma coisa. Escrever essa saída de
cabeça erra por pouco e com frequência: `10 / 3` não é 3.33, é
3.3333333333333335; `print("a", 1)` põe um espaço e `print("a" + "1")` não põe;
`input()` escreve a pergunta e não ecoa a resposta. Nada disso estoura, e quem
confere o próprio programa contra um exemplo errado conclui que o **seu**
programa é que está errado. `exemplosDePython.test.ts` roda cada exemplo no
Pyodide — o mesmo CPython do navegador — e compara linha por linha.

**As cores do realce moram num lugar só.** Elas eram do editor e ninguém mais as
tinha: o exemplo da teoria emitia as mesmas classes e nenhuma regra as pintava,
então todo bloco de código das lições saía cinza do primeiro ao último
caractere, em todas as veredas. `CORES_DO_REALCE` sai de `ide.tsx` e serve às
duas telas — duas cópias divergiriam no primeiro ajuste, e a lição passaria a
mostrar uma paleta que o editor não usa.

**Vereda em construção pode ter conteúdo, e a trava disso mudou.** A antiga
exigia que toda vereda `emConstrucao` estivesse vazia, o que deixou de ser
verdade quando a teoria da CC002 chegou antes dos laboratórios. O que continua
valendo são duas contas: vereda sem lição nenhuma nunca conta como concluída, e
vereda em construção não conta nem com tudo o que ela já tem vencido.

**"O programa roda até o fim" é verdade num arquivo só de comentários**, e por
isso `roda` quase não é cobrado: quem carrega o peso é `saidaEsperada`, que
exige rodar **e** acertar. Ele fica onde significa alguma coisa — no laboratório
de consertar, cujo modelo não roda mesmo, e no programa livre, que não tem saída
fixa para comparar. O enunciado mora dentro do próprio modelo, em comentário, e
não num cartão fora do editor: é onde ele fica à vista enquanto se escreve.

**O programa da lição pode ter mais de um arquivo.** `arquivosDoProjeto`, na
lição de laboratório de Python, é o que existe na pasta ao lado do que se
digita: o CSV que a lição entrega para ser lido (só de leitura, como a
`marcacao` do CSS) e o segundo arquivo-fonte do requisito 8 (`editavel`, porque
escrevê-lo é o exercício). Quem os escreve em disco antes de executar é
`preambuloDoProjeto`, e quatro coisas ali erram calado — todas porque o worker
é um só e o Pyodide vive entre execuções.

A pasta é apagada e refeita a cada execução: arquivo gravado numa execução
sobreviveria à seguinte, e um programa que grava errado, é corrigido para não
gravar mais nada e roda de novo passaria pela sobra. É o "laboratório que abre
resolvido" em outra roupa. Os módulos carregados de lá saem do `sys.modules`
antes: sem isso, editar o segundo arquivo-fonte e rodar de novo executa a
versão anterior dele, e quem está aprendendo a dividir um programa conclui que
dividir não funciona. O preâmbulo roda dentro de uma função, para os `import`
dele não valerem para quem estuda — um programa que esquecesse o `import json`
funcionaria aqui e estouraria no computador do clube. E ele sai da pasta antes
de apagá-la: o sistema de arquivos do Pyodide recusa remover o diretório de
trabalho atual, então a primeira execução funcionava e a **segunda** morria com
"Resource busy".

**A análise lê o projeto, e não o arquivo aberto.** Duas contas do requisito 8
não se respondem arquivo a arquivo — a definição da função mora num e as
chamadas moram no outro, e cada metade sozinha diz "não". O `ANALISADOR` recebe
todas as fontes por `preparoDaAnalise`, une os achados, e recalcula essas duas
sobre todas as árvores; o esboço e a lista de chamadas continuam saindo do
principal, porque servem ao roteiro da apresentação. E o erro de sintaxe passou
a dizer **em que arquivo**: num projeto de dois, apontar "programa.py, linha 4"
para um erro do `caixa.py` manda ler o arquivo errado.

**Os módulos 4, 5 e 6 da CC003 abrem no repositório que o módulo 3 deixou.**
O terminal não guarda nada de uma lição para a outra, e as seis abriam no
mesmo computador zerado. Para andar, mexer em arquivo e dar o primeiro
`git init` está certo; para desfazer, ramificar, enviar ao remoto e registrar
o README, não: quem seguia o passo a passo recebia `fatal: não é um
repositório git` em cada comando, e nada dizia que faltava refazer a lição
anterior. O computador `clube-versionado` (`repositorioDoClube.ts`) roda, pelo
próprio motor, os comandos do módulo 3 — entrar, iniciar, cinco commits — e
entrega a pessoa dentro da pasta, com a seta para cima vazia. Montado à mão,
ele seria um retrato do git simulado no dia, e divergiria dele na primeira
mudança. `terminalDaCc003.test.ts` vence os seis laboratórios com o passo a
passo de cada um, e reprova se algum comando da referência der erro.

**O `pip` mora no terminal da CC003, e não num segundo.** O requisito 7 da
CC004 pede demonstrar a instalação pelo gerenciador de pacotes, e ele vive na
linha de comando: um botão da plataforma ensinaria o gesto errado. Duas telas
de terminal diferentes ensinariam que cada vereda tem a sua, e ele é um só.

O `reqeusts` do catálogo é o `requests` com duas letras trocadas, e ele
**instala**, sem reclamar — porque é assim que a armadilha funciona: quem
publica pacote falso escolhe o erro de digitação comum. Se todo nome errado
respondesse "não encontrado", a lição seria a de que o pip protege, e ele não
protege. O que o denuncia está no `pip show` — autor desconhecido, quatro dias,
trinta e um downloads —, que é o que se leria na página do pacote, e não num
alerta escrito por cima.

**A CC005 roda o SQLite do Python, e é um motor só.** O Pyodide traz o
`sqlite3` embutido, com o SQLite de verdade dentro — e o requisito 7 pede um
programa Python conectado a um banco. O editor de SQL dos outros oito
laboratórios usa o mesmo motor, pelo mesmo worker: a consulta que a pessoa
escreve no editor é lida por quem o `cursor.execute` dela vai usar no módulo 9.
Uma biblioteca de SQL em JavaScript ao lado seria o segundo "Word" — discordaria
no `= NULL`, na afinidade de tipo, na mensagem de erro, e a pessoa aprenderia
um SQL que o programa dela não fala. O código Python do motor é montado em
`sqlite.ts`, e o worker e as travas executam o **mesmo** texto.

**O banco volta ao estado da lição a cada execução.** É a pasta do Python da
CC004 outra vez: o arquivo `.sql` é a receita inteira, e rodá-lo duas vezes
não insere em dobro. No banco de verdade não há volta, e a lição do módulo 8 diz
isso — é por isso que se escreve o `WHERE` antes do `SET`, e é por isso que a
transação existe.

**A meta confere o que a consulta respondeu, e não como ela foi escrita.** Há
muitas consultas certas para a mesma pergunta, e cobrar uma delas mediria ter
adivinhado a nossa. As colunas se comparam pelo conteúdo, e não pelo nome nem
pela posição — `SELECT idade, nome` responde o mesmo que `SELECT nome, idade`.
Coluna a mais não passa onde ela muda a resposta (`SELECT *` não é "o nome e a
idade"), e passa onde não muda (o id ao lado da lista de inscritos). O resultado
errado aqui é sempre plausível: sessenta e uma linhas onde eram sessenta e duas,
trezentas e setenta e duas onde eram sessenta e uma, o Tucano com média 11.

**O banco é o clube das outras veredas, e as armadilhas já estavam nele.** As
duas Ana Clara Ribeiro são a razão de o nome não servir de chave e de o
`UPDATE ... WHERE nome = ...` mudar as duas; a idade em branco da do Tucano é o
`= NULL` que não acha ninguém e a média que `SUM / COUNT(*)` erra. O que entrou
de novo foi um recém-chegado sem unidade, que é o que faz a junção comum perder
alguém em silêncio, e o telefone antigo da Tia Rute copiado na lista do
acampamento, que é o problema real de dado repetido do requisito 4.

**O comando começa no código, e não no comentário de antes.** O corte entre
comandos é do próprio SQLite (`complete_statement`), e o pedaço entre dois
pontos e vírgulas trazia junto os comentários que vinham antes. Na aba
Mensagens isso punha o enunciado inteiro no lugar do comando, e a meta que
reconhece a recusa da chave estrangeira pelo começo do texto deixava de achar
o `INSERT` que vinha depois de um comentário. Quem viu foi o Chromium.

**Executar no primeiro segundo perdia o clique.** O worker atende um pedido por
vez e recusa o segundo, e a lateral pede o banco de partida assim que a tela
abre. Quem apertava Executar antes de essa abertura terminar via o botão não
fazer nada. A execução espera a abertura agora; o jsdom não sente isso, porque
lá o Python de teste responde na hora.

**A cardinalidade é um gesto, e a coluna é outro.** O requisito 5 pede o
diagrama "indicando chaves e cardinalidade". Um modelador que tirasse a
cardinalidade da coluna estrangeira sozinho nunca a teria indicada por
ninguém. Aqui a coluna diz para onde aponta e a ligação diz quantos de cada
lado, e a meta confere que as duas concordam — no um-para-muitos, quem aponta
é o lado muitos. A ligação N:N existe no menu, porque todo modelador a oferece,
e nunca concorda: nenhuma coluna guarda uma lista, e é a tabela do meio que o
módulo cobra. A janela **não pinta** a ligação incoerente, pela regra do painel
de Problemas.

**O diagrama chega com a chave errada.** Os membros vêm identificados pelo
nome, que é como a secretaria os identificaria numa conversa. É a primeira
tarefa, e é ela que impede o diagrama de abrir com "todas as tabelas têm
chave" já verde.

**O módulo 9 é o laboratório de Python, com o banco na pasta.** Uma terceira
janela de Python seria o segundo "Word". A lição declara `banco`, e o worker o
grava em `/projeto` antes do programa e o lê depois **por uma conexão nova** —
é essa leitura que separa quem fez commit de quem não fez, porque sem commit o
programa vê o registro novo na própria consulta e o arquivo não tem nada. O
nome do membro novo tem apóstrofo, e é o que separa o `?` do comando colado:
com f-string o `INSERT` quebra no meio do sobrenome. `usaParametros` também
recusa o comando de mudança com o valor escrito dentro, mesmo com a aspa
dobrada certinho — o requisito pede o valor separado, e o próximo virá de uma
variável.

**A CC006 não ensina ferramenta nova, e por isso não tem janela nova.** O
Python é o da CC004, o banco é o da CC005, o Git é o da CC003 — e as seis
lições de fazer que acontecem num programa abrem nos laboratórios deles. O que
ela ensina é o que liga os três: um programa proposto antes, escrito em
partes, versionado ao longo de dias, explicado e defendido. As três lições que
nenhum programa guarda — a proposta, o diário de bordo e o roteiro da
apresentação — são o caderno do projeto, tela da plataforma, pela regra do
caderno da CC-ES009.

**Um programa só, em quatro etapas, e a referência de uma é o modelo da
seguinte.** As versões do almoxarifado moram em `almoxarifado.ts`, e não no
teste: o esqueleto do módulo 2 é o modelo do 3, o CRUD do 3 é o do 4, e o
programa validado do 4 é o do 5. Mandar reescrever o esqueleto para poder
fazer o menu ensinaria que o trabalho anterior não conta. E o repositório das
lições de Git guarda **essas mesmas** versões, com a data em que cada uma foi
escrita — um projeto inventado para o terminal ensinaria que cada etapa
acontece num programa de mentira.

**O banco nasce vazio, e é o programa que cria a tabela.** É o que todo
programa com banco faz no computador de quem o baixa, e é o que separa o
`CREATE TABLE IF NOT EXISTS` do `CREATE TABLE`. Por isso o laboratório do
esqueleto não cobra `roda` — arquivo só de comentário roda —, e sim a tabela
estar no arquivo depois.

**O módulo 5 não cobra o banco, e é de propósito.** A primeira Corda entra
antes e depois do conserto: o banco no fim é o mesmo com o programa que cai e
com o que avisa, e cobrá-lo abriria verde. Quem separa os dois é rodar até o
fim **e** dizer as frases combinadas — `avisaOsErros`, que existe porque
tratar erro tem duas metades: não cair, e dizer. O programa que apanha o
`IntegrityError` e segue calado não cai, e quem tentou cadastrar sai achando
que cadastrou.

**O requisito 4 pede quatro dias, e a plataforma não faz o calendário andar.**
O que ela faz é o que acontece na vida: o almoxarifado foi escrito em três
dias, com onze commits, e a lição de versionar é o quarto — com quatro
mudanças feitas e não guardadas, a noite em que se escreveu e não se commitou.
Um repositório com quinze abriria a lição verde; um vazio pediria quinze
commits num dia só, que é o contrário do requisito. O terminal ganhou `hoje`
na máquina e a data em cada commit, e o `git log` passou a mostrá-la.

**E o terminal ganhou o `git diff`.** Um assunto por commit pede saber **o
que** mudou em cada arquivo, e o `git status` só diz o nome. Sem o diff, a
mensagem se escreve comparando o arquivo de memória — que é como se acaba
escrevendo "ajustes". A trava de "um assunto por commit" confere os commits de
hoje, e um `git add .` com as quatro mudanças deixa a árvore limpa, os quatro
dias certos e essa tarefa vermelha.

**Qual computador a lição de terminal abre é campo da lição, e o disco
continua fora do currículo.** `computador` escolhe numa tabela de
`computadores.ts` — um `Record` sobre a união, lido pela tela e pela trava de
"abre sem nada feito". É a razão de `maquinaInicial()` não vir do currículo,
de pé: o currículo diz qual máquina, e não o que há nela.

**A aprovação da proposta é véspera do primeiro commit.** 16 de outubro, e o
primeiro commit do almoxarifado é do dia 17: a ordem que o requisito 2 pede
está escrita na própria história do repositório, e uma trava confere as duas
datas. O "começar a programar" antes da aprovação é o `comecouAntes` da
CC-ES012, pelo motivo escrito lá.

**O verbo da funcionalidade se lê inteiro onde o começo engana.** A proposta
precisa das quatro operações, e o examinador as acha pelo verbo. "cri" acharia
"crianças" e "list" acharia "lista" — que aparece em funcionalidade de qualquer
operação —, e a proposta que esqueceu de prever o cadastro passaria por
completa.
