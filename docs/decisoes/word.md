# O Word: CC-ES002

A folha, os estilos, a legenda e os campos, o controle de alterações, o pincel e a entrega.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A formatação direta é estado, e ela vence o estilo.** A CC-ES002 existe por
causa do requisito 6 — consertar um documento mal formatado trocando toda a
formatação direta por estilos, *sem alterar uma palavra do texto* —, e isso
pediu três coisas do modelo do documento.

O `Trecho` sabia carregar ênfase e sobrescrito, mas não o negrito-e-16pt que
alguém aplica apertando os botões da barra. Sem isso o documento não podia
**chegar** mal formatado, e o exercício ficaria dependendo de acreditar num
enunciado. E ela vence o estilo ao desenhar, como no Word: é essa precedência
que faz a lição existir — aplicar o estilo e nada mudar na tela significa que a
direta continua lá, ganhando.

**As definições de estilo moram no documento, e não num módulo.** Eram
constante global, o que basta enquanto ninguém as edita e fica impossível no
instante em que o requisito 8 pede para demonstrar que mudar um estilo muda o
documento inteiro. No Word o estilo é do arquivo — mexer em Título 1 aqui não
mexe no de outro documento —, e uma tabela global faria a plataforma inteira
trocar de aparência quando alguém editasse um exercício. `AjusteDeEstilo` não é
`CSSProperties` de propósito: a caixa "Modificar Estilo" oferece fonte, tamanho,
cor, negrito e itálico, e abrir a porta para qualquer propriedade CSS daria ao
laboratório poderes que o programa imitado não tem.

**"Sem alterar uma palavra" se mede contra o documento de partida.** Conferir
contra uma cópia tirada no meio do caminho deixaria passar o atalho mais rápido
e mais errado que existe: apagar o parágrafo feio e redigitá-lo — que num
documento de verdade é como se perde um parágrafo inteiro sem perceber.
`TEXTO_ORIGINAL` é derivado de `OFICIO_INICIAL`, e não escrito à parte: duas
cópias do mesmo texto divergiriam no primeiro ajuste de redação.

E é **condição, não tarefa**: viaja como conjunção de cada meta que mexe em
parágrafo. Como item próprio da lista ela abriria verde, que `veredas.test.ts`
reprova — e com razão, porque lista com item já marcado no segundo zero ensina a
não ler a lista.

**A folha desceu para `word.tsx`, e o tipo da lição não diz de que documento
ela parte.** O segundo laboratório de Word da vereda é outro componente
vestindo a mesma janela — `LaboratorioDeWord` é a **lição do módulo 1**, e não a
janela —, que é o arranjo de `FileManagerLab` e `LaboratorioDeExplorador` sobre
`explorer.tsx`. Então a folha, o parágrafo, a quebra de linha, as marcas e o
sumário desceram **antes** de a cópia existir.

E `tipo: 'word'` não basta para escolher a tela: os dois módulos abrem o Word e
partem de documentos diferentes. A lição diz `documento: 'oficio' | 'circular'`,
e é ele que o despacho lê — amarrar a tela ao **id** do módulo faria o terceiro
laboratório de Word pedir um `if` novo na página em vez de um campo no
currículo. É o mesmo campo que diz à trava de "abre sem nada consertado" qual
par documento/metas conferir: sem ele, ela olharia sempre para o primeiro e a
lição nova escaparia sem nada acusar — que é o defeito que o `switch` exaustivo
logo abaixo acabou de consertar do outro lado.

**Dois trechos sem quebra saem grudados, e é isso que um parágrafo é.** A
assinatura da circular tinha dois trechos e nenhuma quebra entre eles, e a tela
mostrou "PioneirosSobradinho" — que é exatamente o que um parágrafo sem quebra
de linha faz, e o defeito só apareceu no navegador. A correção não foi pôr a
quebra: com ela, o documento chegaria com a resposta do endereço desenhada
dentro dele. Virou uma linha só.

**Tabela e imagem não são parágrafo, e o bloco virou união.** O `Bloco` tinha
`trechos` e ponto, e o módulo 3 da CC-ES002 precisa dos dois. Pendurar
`tabela?:` dentro do parágrafo deixaria representável o parágrafo que é tabela
**e** tem trechos, que não existe, e cada leitor teria de lembrar qual dos dois
vale. Hoje `Bloco` é `Paragrafo | TabelaDoDoc | ImagemDoDoc`, discriminado por
`tipo`, com o que é comum — `id`, `secao`, `quebraDePagina` — numa base.

O compilador apontou os vinte e seis lugares que supunham parágrafo, e a
correção quase sempre foi pedir `paragrafos(d)` ao modelo em vez de
`d.blocos`. Dois deles importavam: `paragrafosVazios` contaria a imagem, que
não tem texto nenhum — e aí a meta do módulo 2 passaria a exigir que se
apagasse a foto para ficar verde; e `titulosDoDoc` leria estilo de um bloco que
não tem.

A legenda, essa, **é** parágrafo: no Word ela é um parágrafo de estilo Legenda
com um campo dentro. Pendurá-la na imagem tiraria dela o estilo, e com ele o
índice de figuras e metade do requisito 4.3.

**A legenda é campo, e campo não guarda número.** É a armadilha inteira do
requisito 4.3: quem digita "Figura 1" entrega um documento em que a Figura 2
vem antes da Figura 1 depois da primeira revisão, e nada avisa. `Trecho.campo`
é `'figura' | 'tabela'` e o `texto` dele fica **vazio** — o número sai de
`numeroDoCampo`, que é a posição dele entre os campos do mesmo tipo na ordem do
documento. Um campo que gravasse `'Figura 1'` seria texto digitado com outro
nome.

Figura e tabela contam em séries separadas, como no Word: a Figura 1 e a
Tabela 1 convivem, e contar tudo junto daria "Tabela 2" à primeira tabela do
documento — um número plausível apontando para nada.

São duas leituras, e é de propósito: `textoDoBloco` devolve o que foi
**digitado** (é ele que responde por "sem alterar uma palavra do texto") e
`textoDoTrecho` devolve o que se **lê**. A distância entre as duas é a lição —
na legenda digitada elas dizem a mesma coisa, e é por isso que ela não se
corrige sozinha.

E o que separa as duas na tela é o **sombreado cinza do campo**, que é do Word
e não nosso. Sem ele as duas legendas ficam idênticas e a diferença só existe
dentro do modelo; um aviso da plataforma poria na nossa tela a resposta que o
programa imitado já dá na dele.

**A tabulação some no HTML, e com ela o defeito que a lição mostra.** A lista
de inscritos do módulo 3 chega alinhada com Tab — é o defeito do requisito 4.2,
e o único dos três documentos da vereda que se vê na primeira olhada. Só que
`white-space: normal` colapsa `\t` num espaço, e a lista saía **reta**: o
exercício virava "converta porque a tarefa mandou".

O jsdom não denuncia — lá o `\t` continua no `textContent`, e a trava passava.
Quem viu foi o Chromium. `.wd-tab` liga `pre-wrap` e uma `tab-size` medida:
de 28 a 38 os quatro nomes curtos param na mesma coluna e só o comprido salta
para a parada seguinte. Ficou 32, no meio da faixa, porque o número depende da
métrica da fonte e um valor na beirada viraria "alinhado" noutra máquina sem
nada acusar.

**Float não vale em item de flex.** A folha é `display: flex` por causa da
altura mínima dela, e com os blocos soltos ali dentro o navegador ignora o
`float` — Quadrada e Próxima prometiam que o texto contorna a imagem e faziam
exatamente o que Acima e Abaixo faz. Três das seis disposições idênticas, sem
erro nenhum, numa lição cujo assunto **é** a diferença entre elas. Os blocos
moram num `.wd-corpo` comum dentro do flex, e o float volta a valer entre
irmãos.

Da mesma volta: a legenda de uma figura que flutua flutua junto, na largura
dela. Sem isso ela é um parágrafo comum depois do float, e o "Figura 1 — ..."
sai ao lado da foto em vez de embaixo — com cara de documento mal montado pelo
desbravador, e não de defeito nosso.

**"Ajustar ao texto" não é qualquer disposição.** Atrás e à frente tiram a
imagem da linha, o que parece resolver, e é o contrário do que o requisito
pede: elas fazem o texto **ignorar** a imagem. É a família do "abrir com" que
não é "definir padrão". As seis existem no menu, porque um programa tem todos
os comandos; a meta aceita as três que arrumam o texto em volta, e o
laboratório explica por que as outras duas não respondem — e as desenha
cobrindo o texto, porque desenhar as seis iguais faria a recusa parecer
capricho.

**A folha reparte de verdade, e foi o requisito 4.4 que cobrou.** Havia uma
folha só, e a quebra de página era uma régua tracejada desenhada no meio dela.
Servia enquanto nenhuma lição falava do que se repete **por página** — e a
partir do módulo 4 não serve: cabeçalho que se repete numa folha só não se
repete, e número de página que nunca muda não mostra a diferença entre o campo
e o número digitado, que é a lição inteira.

`paginasDoDoc` reparte pelas quebras que o documento carrega, e não pela altura
do que cabe. A diferença não custa a lição — o que os requisitos 4.4 e 4.5
pedem é ver a faixa se repetir e o número mudar, e para isso basta haver mais
de uma folha —, e simular o corte por altura pediria medir texto no modelo, que
é trabalho do navegador: daria uma paginação que muda com a fonte de quem está
olhando. A régua tracejada saiu junto, porque uma quebra que abre folha nova e
ainda desenha um aviso de quebra diz duas vezes a mesma coisa. Os três
laboratórios anteriores ganharam isso de lambuja, e o do módulo 2 passou a
mostrar duas folhas onde mostrava uma linha pontilhada — que é o que uma quebra
de página de fato faz.

**O número da página é campo, e é de outra natureza que os outros dois.**
Figura e Tabela contam quantos vieram antes no texto; o da página conta em que
folha ele está sendo desenhado, e a **mesma** ocorrência dele — uma só, no
rodapé — mostra um número diferente em cada página. No Word são dois campos
diferentes pelo mesmo motivo, SEQ e PAGE, e aqui `CAMPOS_EM_SERIE` separa os
dois comportamentos: `textoDoTrecho` recebe a folha e resolve o da página com
ela.

E ele **não é editável na tela**. Deixar digitar por cima ensinaria que dá para
consertar o número errado escrevendo o certo, que é exatamente o gesto que a
lição existe para desfazer — e o documento chega com "Página 2" digitado em
todas as quatro folhas, certo numa e errado em três.

**O sumário guarda a folha, e não a posição da linha.** Ele imprimia `i + 1`,
que é o índice da entrada: num documento de quatro folhas o sumário mandava
todo mundo para as folhas 1, 2, 3, 4 na ordem em que os títulos aparecem, o que
só por acaso bate com o papel. `ItemDeSumario` grava `pagina`, e
`sumarioAtualizado` compara também por ela — porque é o número de página que
envelhece primeiro num documento de verdade: acrescentar uma seção no meio
empurra todas as seguintes sem mudar uma palavra de título nenhum, e um sumário
que só comparasse texto e nível continuaria se dizendo em dia.

**E ele fica embaixo do título, e quem diz isso é a seção.** Ele abria a folha
1, acima do nome do documento: quem abre o relatório lia a lista das seções
antes de saber de que documento elas eram. `sumario` é campo do documento e não
bloco posicionado — ele guarda o que leu, e isso não muda —, então a posição sai
de uma regra, e a regra é a `secao`: o sumário fecha a **abertura**, que é o
título e as linhas que viajam com ele.

Ela não pergunta por título de propósito. O ofício do módulo 1 chega com os
cinco títulos em negrito à mão e nenhum com estilo — é o defeito que a lição
existe para mostrar —, e uma regra que procurasse estilo de título não acharia
nenhum: jogaria o sumário vazio no pé da última folha, que é justamente onde
ninguém lê "Nenhuma entrada de sumário foi encontrada". A `secao` responde o
mesmo antes e depois de os estilos entrarem, então o sumário também não muda de
lugar enquanto se trabalha nele.

E a trava é de **ordem no DOM**, e não de existência: voltar o sumário para o
topo deixa as cinco metas verdes, as folhas certas e nada mais reclamando.

**Faixa aberta e nunca escrita não conta.** Abrir o cabeçalho é um clique, e um
cabeçalho vazio se repete em toda folha dizendo nada. É "zero link não é zero
link quebrado" aplicado à faixa, e por isso `cabecalhoEscrito` olha o texto e
não a existência.

**O documento do módulo 5 tem duas autorias, e é o único.** Os quatro
anteriores chegam errados e quem conserta é quem abre; este chega **já mexido
por outra pessoa** — a liderança leu, marcou duas alterações e deixou uma
pergunta na margem. É o requisito 5, e ele só existe com duas pessoas, o que
obrigou `Autor` a entrar no modelo. Ele é união de dois valores e não o nome
de quem quer que seja: com nome livre, "aceite as marcas da liderança" viraria
comparação de texto, e um erro de digitação deixaria a tarefa impossível sem
nada acusar.

**A marca é do trecho, e não do parágrafo.** No Word o mesmo parágrafo tem
palavra inserida, palavra riscada e palavra intocada ao mesmo tempo. Marca por
parágrafo obrigaria a lição a riscar a frase inteira para trocar uma palavra,
que é o contrário do que o recurso mostra. E nada disso é definitivo: um
`'excluido'` continua na tela, riscado, e volta inteiro se for rejeitado — é a
distância entre `textoDoDoc`, que responde pelo que foi digitado, e
`textoVisivel`, que responde pelo que a página diz.

**Aceitar e rejeitar são a mesma operação espelhada, e por isso são uma
função.** Aceitar um inserido é tirar a marca e deixar o texto; aceitar um
excluído é apagar o trecho, e rejeitar troca os dois. Escritas como dois `if`
separados elas divergiram na primeira correção: aceitar deixou de apagar o
excluído, e o texto riscado ficava no documento final sem marca nenhuma
explicando por que estava ali.

**Uma marca certa e uma errada, para que os dois botões grossos falhem.**
Aceitar Todas e Rejeitar Todas estão na faixa porque um programa tem todos os
comandos. Com a correção de um erro de digitação e uma troca de data que o
próprio documento desmente em outros dois lugares, nenhum dos dois fecha a
tarefa — e é isso que põe o desbravador a percorrer marca a marca, que é o que
o recurso existe para ensinar. A evidência de qual rejeitar está **dentro do
documento**: sem ela, rejeitar seria adivinhação.

**A substituição precisa poder errar, e erra.** A teoria diz com todas as
letras que o programa não protege — ele oferece as caixas. O documento traz a
palavra no singular e no plural, e um Substituir Tudo sem "palavras inteiras"
deixa "desbravadors" em dois lugares, de uma vez, sem nada avisar. Há dois
caminhos certos, e não um: marcar a caixa e fazer duas passagens, ou trocar o
**plural primeiro**, que funciona com as caixas desmarcadas. As quatro frases
trocadas são escolhidas para sobreviver à troca — "cada", "quarenta e nove" e
"mais de trinta" não têm gênero, e uma frase mal escolhida entregaria
"Nenhuma desbravador", fazendo o exercício premiar um texto que ninguém
entregaria.

Três decisões da substituição são do Word e erram calado se invertidas. **O
que está riscado não se substitui**: ele já saiu do texto, e trocar palavra
dentro dele mudaria o texto que voltaria se alguém rejeitasse a marca. **Com o
controle ligado a troca sai marcada**, porque o controle marca toda edição,
inclusive a que se fez de uma vez em quatro lugares. E **o pedaço de antes fica
com o id original**: comentário se pendura em id de trecho, e renumerar tudo
faria a margem esvaziar sozinha na primeira substituição. Essa última só erra
quando a palavra abre o trecho **e** o controle está ligado — nas outras três
combinações o id sobrevive sozinho, e é por isso que ela se testa construída,
em `documento.test.ts`.

**Desfazer é peça desta lição, e não enfeite.** A teoria promete que o Ctrl+Z
desfaz um Substituir Tudo inteiro e é a primeira coisa a apertar quando o
documento fica estranho. Sem ele, a referência divergiria do que o laboratório
faz — que é pior do que referência nenhuma —, e quem estragasse o texto só
teria Recomeçar, que joga fora tudo o mais que já foi feito. A pilha guarda o
documento inteiro a cada comando: é barato, e não tem como divergir do que está
na tela.

**Resolver é um clique, e responder não.** O comentário da liderança faz uma
pergunta, e a meta exige a resposta **e** o resolvido: sem isso ela premiaria
fechar o assunto sem dizer nada a quem perguntou — "zero link não é zero link
quebrado" aplicado a uma conversa. Pelo mesmo motivo, rejeitar em silêncio não
basta: a outra meta pede um comentário próprio no parágrafo da data, porque
rejeitar sem explicar devolve o documento com a marca sumida e quem revisou
achando que você não viu.

**A cor do revisor vai inline, e a folha não alcança.** `aparenciaDoTrecho`
devolve `style` inline — é ela que carrega a formatação direta —, e estilo
inline vence classe. A regra de folha existia, media 7,3:1 e 5,4:1 sobre o
papel branco, e **nunca chegava à tela**: as duas marcas saíam na cor do corpo
do documento, com o traço e o sublinhado certos e a autoria dizendo nada. Quem
viu foi o Chromium; no jsdom não há cascata para atropelar, então o que se
testa é a promessa — a cor está no elemento, e não à espera de uma regra. É a
irmã do `float` ignorado em item de flex, e do `\t` colapsado.

E é riscado **e** sublinhado, além da cor: quem não distingue as duas cores
continua vendo o traço. Mesma razão de a insígnia ter forma e cor.

**A margem de revisão é irmã da folha, e não filha.** No Word os balões ficam
fora do papel: desenhá-los dentro faria o comentário sair na impressão e
empurrar o texto, que é justamente o que a lição diz que ele não faz. No
celular não há 210 px de sobra ao lado, e ela desce para baixo do papel
**inteira** — esconder os balões tiraria o único caminho até duas das cinco
tarefas, e reduzir a tela nunca reduz o que dá para fazer nela.

**O controle de alterações marca o que o Word marca, e no tamanho que o Word
marca.** Ele marcava texto digitado e texto apagado, e parava aí — e quatro
coisas erravam caladas, todas no motor (`edicao.ts`), e por isso em todo lugar
que o usa: a revisão e a entrega da CC-ES002 e o modo Sugestão da CC-ES006.

- **Cada tecla apagada virava uma marca.** Três Backspaces riscavam "ve " em
  três pedaços, a régua contava três marcas, Próxima andava letra por letra e
  Aceitar resolvia uma letra de cada vez. `fundirMarcas` junta a marca recém-
  feita com a vizinha igual — mesmo autor, mesmo tipo, mesma formatação —, e só
  a recém-feita: duas marcas que chegaram vizinhas no documento de partida
  continuam duas, porque uma meta pode seguir cada id. Quando funde, fica o id
  que já existia, e trecho com comentário nunca some;
- **o Enter não era marcado.** Partia o parágrafo, a contagem não mudava e nem
  Rejeitar Todas o desfazia. E o Backspace no começo de um parágrafo não fazia
  nada. A quebra é um caractere no Word, e aqui ela ganhou marca:
  `Paragrafo.revisaoDaQuebra`, a do ¶ que fecha o parágrafo. Inserida, ela se
  rejeita juntando os dois de volta, com o id de antes; excluída, os dois
  continuam separados na tela até alguém aceitar. Ela entra em
  `revisoesPendentes` como um trecho de um caractere com id `idDaQuebra`, para
  Próxima, Aceitar e Rejeitar a percorrerem sem cada laboratório saber que há
  dois tipos de marca, e aparece sempre, na cor de quem a fez;
- **apagar a sugestão de outra pessoa a transformava em texto comum riscado.**
  Rejeitar a própria exclusão devolvia o pedaço como se sempre tivesse estado
  ali, solto no meio da sugestão dela. `Revisao.sobre` guarda de quem era, e
  rejeitar devolve a sugestão;
- **o Delete sobre a própria inserção pulava a letra seguinte.** O texto sai de
  verdade, a letra de depois vem para debaixo do cursor, e andar a pularia.

Rejeitar Todas e Aceitar Todas refazem a lista a cada passo: resolver uma quebra
junta dois parágrafos, e a marca da quebra de baixo passa a morar no de cima,
com outro id — percorrida uma vez, a lista a deixaria de pé. E a marca em que o
cursor está saiu dos três laboratórios para `marcaEmVolta`: era a mesma conta
escrita três vezes, e nenhuma das três sabia da quebra.

**E marca formatação, com o estado de antes guardado.** O negrito aplicado com
o controle ligado entrava calado: nenhuma marca a mais na contagem, Rejeitar
Todas não o desfazia, e quem revisava recebia outro documento sem nada dizendo
onde. Hoje é o "Formatado: Negrito" do Word: `Trecho.formatacao` guarda quem
formatou e a aparência de **antes** — a exata, para Rejeitar devolver os 14 pt
que o trecho já tinha, e não um "sem negrito" genérico —, e
`Paragrafo.formatacaoDoParagrafo` guarda estilo e grupo Parágrafo. Na lista de
marcas elas entram com id próprio (`ƒ:` e `ƒ¶:`), como o ¶ da quebra: o
pedaço que a liderança inseriu e você pôs em negrito tem **duas** marcas, e
Aceitar uma não pode aceitar a outra.

Quem cria a marca é `comFormatacaoMarcada`, que compara o documento antes e
depois do comando, e não um parâmetro em cada botão. São quinze comandos de
formatar, e o que esquecesse de passar o autor adiante formataria calado — que
é o defeito inteiro. Quatro decisões dela erram calado se invertidas:

- **compara-se o trecho que cobria o mesmo lugar**, e não o do mesmo id:
  formatar meia palavra parte o trecho, e o pedaço novo nasce com outro id. Só
  vale em parágrafo cujo texto não mudou — e é por isso que Maiúsculas e
  Minúsculas, que troca as letras, fica de fora sozinha;
- **o antes é o da primeira mudança**: negrito e depois tirar o negrito não
  deixa rastro, como no Word;
- **o que a própria pessoa acabou de inserir não ganha marca de formatação**:
  aquilo ainda é proposta dela, e a formatação vai junto com a proposta;
- **pedaços vizinhos marcados no mesmo comando viram uma marca só**, senão
  Próxima andaria pedaço por pedaço.

Formatação não se lê no texto — o negrito novo é só negrito —, então ela tem
**balão na margem** (`BaloesDeFormatacao`), e o texto ganha um pontilhado na
cor de quem formatou, que é a linha que o Word puxa até o balão. Na nuvem, o
modo Sugestão mostra "Formatar: Negrito" no balão da sugestão. E a marca que
Próxima ou o balão escolheu vale enquanto a seleção estiver **dentro** dela, e
não igual a ela: a folha devolve a seleção que o navegador desenhou, e a do
parágrafo inteiro volta com outra ponta — medido no Chromium, onde Rejeitar
resolvia o negrito de dentro do parágrafo em vez do alinhamento dele.

**O Pincel de Formatação leva a aparência como ela se vê.** O botão estava na
faixa e só avisava que não fazia parte do exercício. Hoje um clique pega a
formatação de onde o cursor está e pinta o próximo trecho selecionado, e dois
cliques o deixam preso na mão até o Esc. Três decisões dele erram calado se
invertidas:

- **leva o efetivo, e não a direta**: um título é negrito pelo estilo, sem
  negrito direto nenhum, e copiar só a direta levaria nada — o pincel pareceria
  quebrado logo no primeiro uso, que é copiar a cara de um título;
- **grava como direta só o que difere do estilo de destino**: pintar a cara do
  Normal num Normal tira a direta em vez de gravar "negrito: falso", pela
  regra de tirar o negrito — senão a meta da CC-ES002 que pede o documento sem
  formatação direta nunca fecharia para quem usou o pincel para consertá-lo;
- **pinta quando o botão do mouse sobe**, e não a cada mudança de seleção: o
  `aoSoltar` da folha é chamado no clique que fecha o gesto, e pintar a cada
  `selectionchange` pintaria o caminho da mão em vez do que ela escolheu.

O parágrafo vai junto quando a origem é o cursor parado ou o parágrafo inteiro,
como no Word. Com o controle de alterações ligado, a pintura sai marcada como
formatação, porque passa pelo mesmo `comFormatacaoMarcada`.

**A contagem de palavras é uma peça só.** Cinco laboratórios de Word tinham a
sua conta e quatro não tinham nenhuma — a mesma barra de status dizendo uma
coisa num documento e calando no seguinte. `ContagemDePalavras` escreve "245
palavras", e com texto selecionado "12 de 245 palavras", como o Word. O texto
riscado de uma revisão não conta: quem corta com o controle ligado precisa ver
o número cair.

**Comando sem alvo escolhido não age.** Aceitar e Rejeitar sem marca
selecionada avisam, em vez de agir na primeira pendente: agir pareceria
funcionar e resolveria a marca errada — a pessoa clicaria pensando no nome do
clube e aceitaria a data. É a mesma decisão do "selecione primeiro" do
laboratório de Word e do cursor na célula do módulo 3, e nenhum teste de motor
a sente.

**O documento do módulo 6 chega pronto, e é o único.** As quatro peças que o
requisito 7 nomeia — sumário, cabeçalho, imagem legendada e tabela — já estão
lá, porque construí-las é o que os módulos 3 e 4 cobraram, e repetir a tarefa
aqui mediria de novo o que já foi medido. O que falta é a **entrega**, e quem
garante que as quatro peças estão no documento é a trava do repositório, e não
um item da lista: tarefa que abre verde ensina a não ler a lista.

**Duas coisas ficaram para trás, e nenhuma se vê.** Uma marca de revisão que
ninguém resolveu e o sumário, gerado quando o relatório tinha três folhas.
Exportar agora é o gesto que se faz sem pensar, e o PDF sai com as duas
dentro. As duas são uma meta só — "terminar antes de exportar" —, porque o
assunto dela é a **ordem**, e não cada um dos dois consertos; mas ela exige as
duas metades, senão a que ficasse de fora entraria no PDF com a lista verde.

**O PDF congela porque guarda um retrato, e o retrato não é só o texto.** Ele
inclui o sumário gravado e as marcas pendentes, porque as três coisas aparecem
no papel: marca não resolvida sai impressa, e sumário velho manda o leitor para
a folha errada. Um retrato só de texto deixaria as duas passarem, e o arquivo
entregue sairia errado com a tarefa verde. O conserto é exportar de novo — quem
conserta dentro do PDF acaba com dois documentos diferentes, e o editável, que é
o que vai ser usado no ano que vem, fica sendo o errado.

**A entrega dupla pede três coisas, e nenhuma se substitui**: os dois arquivos
existirem, terem o mesmo nome, e o **editável** estar em dia como o PDF. Um
.docx salvo antes de terminar ao lado de um PDF novo é o pior dos dois mundos —
o papel mostra o relatório pronto e o arquivo que a próxima diretoria abre é o
de antes, com os dois na pasta e o mesmo nome.

**O padrão de nome daqui é mais frouxo que o da CC-ES001, e é de propósito.**
Lá o requisito pede padrão **próprio**, e a conferência reduz dez nomes a um
molde comum. Aqui o que a teoria escreve é só "mesmo nome, mesma data, mesma
versão", e cobrar o molde de um nome só não mediria nada: um nome sozinho sempre
tem o próprio molde. Data e versão são duas contas separadas, porque faltar uma
ou faltar a outra são erros diferentes.

**A CC-ES002 abriu com doze lições, e a classe da insígnia saiu do tamanho.**
São seis módulos, cada um com teoria e laboratório; doze cai na faixa que vai
até treze, que é Pioneiro. Vereda não tem nível — grava `'basico'` justamente
para não reivindicar grau nenhum —, então o tamanho é a única medida honesta
dela, e escrever outra classe na migration não estouraria nada: a tela lê a do
banco, e `insignias.test.ts` compara as duas justamente porque elas já
divergiram em silêncio por meses.

**A janela compartilhada tinha dentro dela o documento de um exercício.** A
prévia de impressão de `BastidoresDoWord` era o texto do relatório da AP042,
escrito na janela: o segundo laboratório a abrir Imprimir mostraria a prévia do
documento do outro — prévia que diverge do documento é pior do que prévia
nenhuma, e é o mesmo defeito do `LeitorDeVereda` que discorda do laboratório.
Ela passou a vir de fora, e a AP042 leva a dela.

Pelo mesmo caminho, duas peças da janela passaram a decidir por **presença de
setter**, como o `aoBuscar` do Explorador: o nome do arquivo vira campo de
digitar quando o laboratório entrega `aoMudarNome` — na AP042 ele é enfeite, e
um campo editável ali prometeria um gesto que não muda nada; na CC-ES002 ele é o
requisito, e um campo travado tiraria o único caminho até a tarefa. E a guia
**Arquivo** abre os bastidores quando o laboratório entrega `aoAbrirArquivo`, em
vez de só avisar que não faz parte: sem isso, quem precisa da porta redesenha a
fileira de guias à mão — que foi o que o laboratório de operações fez, e é como
a plataforma ficou com dois "Words" uma vez.

**A régua de status conta o que está na pasta, e não julga o arquivo.** Ela diz
os nomes gravados e não escreve "PDF desatualizado": o Word não sabe disso, e
escrevê-lo poria na nossa tela a resposta que a lição existe para o desbravador
descobrir sozinho, olhando a ordem. É a mesma regra do polegar do laboratório de
IA e do painel de Problemas do de Python.

**Despacho de três telas não é ternário.** Com dois documentos de Word o
`documento === 'circular' ? A : B` funcionava; com três, o `else` passa a ser
"todo o resto" e um documento novo cairia calado no laboratório do módulo 1 —
o desbravador abriria a lição certa e encontraria o documento errado. Hoje é um
`Record` sobre a união, então a quarta lição de Word não compila até ter tela.
É a mesma decisão do `switch` exaustivo das travas da vereda, do outro lado da
mesma ponte.
