# As veredas

O que é uma vereda, como ela se registra, emite Token.Web(), exige outra e entra no relatório; a arte de trilha e de vereda.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**Vereda é percurso curto que vale sozinho.** Vereda é o caminho estreito que
sai da trilha principal, e é isso que ela é: nasce de uma trilha completa e se
solta dela — a sintaxe do HTML saiu da AP035 porque quem escreve HTML precisa
dela, tenha ou não feito a especialidade de Internet; presa ali, só quem
estivesse naquela trilha a encontraria. Chamou-se "mini-trilha" por uma hora,
nome que dizia o tamanho e não dizia o que a coisa é.

**Tem a forma de uma trilha, e não o peso dela.** Módulos, cada um com uma
lição de teoria e um laboratório a vencer, e progresso à vista — porque é assim
que o desbravador já sabe percorrer uma coisa aqui, e inventar uma segunda
gramática de percurso só para o material curto seria pedir que ele aprendesse
duas. O que ela não tem é requisito oficial, nota, ou entrada em percentual
nenhum. É **bônus**: rende insígnia e uma seção própria no relatório.

**Não vira uma `Specialty`**, e é decisão, não preguiça: uma especialidade
precisa de linha em `specialties`, `modules`, `lessons` e `requirements` para
gravar progresso, e a partir daí entra no percentual, na família do painel e
nas insígnias de trilha — o contrário de bônus. (No XP ela entrou depois, por
decisão própria e com peso pequeno: ver "O XP é por vitória".) O progresso da vereda sai
de eventos de atividade, que é onde as insígnias já procuram tudo.

A vereda aparece no painel como **último bloco de cursos, antes das
certificações** — junto dos percursos, porque é um; depois deles, porque é o
extra. Ficou uma vez no pé da página, atrás do mural de atividade, onde
ninguém procura curso.

**A lição de teoria da vereda é uma lição da plataforma**, e não um leitor.
Abria em tela cheia, escura, com sumário e setas, e se vencia rolando até o
fim — a pessoa entrava numa coisa que não se parecia com nenhuma lição daqui, e
o que a conclusão media era rolagem. Hoje é `TeoriaDaVereda`: o conteúdo
primeiro, as questões depois, o mesmo `QuestionRenderer` da trilha, e o mesmo
`LIMIAR_DOMINIO` para vencer.

`LeitorDeVereda` continua existindo como **referência**, por cima do editor
pelo ícone de livro, e não grava nada. Os dois desenham o mesmo conteúdo:
referência que diverge do que o laboratório mostra é pior do que referência
nenhuma. Cada exemplo roda num iframe sem `allow-scripts`, e o realce sai do
mesmo `realce.ts` do editor.

**A marca da lição é a mesma na trilha e na vereda.** `MarcaDaLicao` — um disco
com o ícone do tipo — nasceu na vereda e virou padrão. A trilha mostrava quatro
ícones soltos que só diziam feito/não feito: play não é teoria, estrela não é
laboratório, e o mesmo triângulo servia para tudo o que faltava. Agora o
**ícone diz o tipo** e o **disco diz o estado**.

**E é a mesma na insígnia que a lição rendeu.** O módulo de laboratório saía com
o erlenmeyer e a insígnia do mesmo laboratório com a proveta reta — dois vidros
diferentes, nada ligando um ao outro. Eram dois mapas de ícone, e dois mapas
divergem: agora é um só, `ICONE_DA_LICAO` em `components/ui/`, de onde
`MarcaDaLicao` e `BadgeIcon` tiram o desenho. Por isso o nome do ícone no
catálogo é `lab` e `theory`, e não `flask` e `book`: escolhe-se "o ícone do
laboratório", e o desenho vem atrás.

O nome do ícone também mora no banco, em `badges.icon`, semeado por migration —
e o `supabase.yml` corre em paralelo com o frontend, nunca antes. `iconeCanonico`
em `badgeIcons.ts` traduz os nomes velhos justamente por causa dessa janela, e
de quem restaura um dump antigo.

O laboratório é o mesmo editor da trilha — as peças saem de `ide.tsx` —, e o
que ele cobra é uma lista de ids de `htmlValidator` escrita na lição. Assim um
laboratório novo é uma lista, e não uma tela.

**Lição vencida é um evento, e não tabela nova.** `vereda_teoria` e
`vereda_laboratorio` gravam cada lição na primeira vez; a vereda está concluída
quando todas apareceram — a teoria respondida **e** os laboratórios feitos. Fica no servidor, e não no navegador, porque quem lê
metade no celular e metade no computador do clube nunca chegaria ao fim se cada
aparelho contasse a sua metade. O mural de Atividade Recente não mostra o
evento de tópico: vinte e dois deles viraria o registro de rolagem de página de
alguém.

O registro antigo continua sendo **lido**: os nomes de quando a vereda se
chamava mini-trilha, e a regra de quando abrir todos os tópicos vencia a
teoria. Nada novo entra por esses caminhos — o evento de tópico deixou de ser
escrito —, mas quem percorreu a vereda antes não perde o que fez. Uma decisão
nossa não se cobra de quem já andou.

**Emblema de trilha é oval; o de vereda é círculo.** A arte da especialidade é
o patch que se costura na faixa, 710×558 deitado; a da vereda é um disco de
592×592. O `Emblema` travava largura e altura no mesmo número e espremia o oval
para dentro de um quadrado — a trilha saía como um círculo achatado, com o texto
do emblema estreitado junto, e ninguém tinha desenhado aquele círculo. Hoje a
proporção sai da própria imagem no `onLoad` e a moldura toma a forma dela:
`border-radius: 50%` numa caixa 1.27:1 é elipse, numa caixa 1:1 é círculo. Sem
lista de códigos por forma — arte nova, em qualquer proporção, chega certa.

O outro lado dessa decisão é que a **forma passou a ser responsabilidade do
arquivo**, e não do código. Emblema de trilha entregue quadrado não estoura
nada: é desenhado como um círculo perfeito, e o que o desbravador lê no painel é
"isto é uma vereda". O contrário também. Com quarenta e três desenhos no
repositório e mais por vir, conferir isso a olho é conferir a primeira leva e
confiar no resto — `formaDaArte.test.ts` lê o cabeçalho de cada PNG e compara a
proporção com o tipo do percurso. Ela olha só o que já chegou, porque arte é
condição para abrir e não para anunciar; quem cobra a existência do arquivo são
as travas de `index.test.ts` e `veredas.test.ts`.

O espaço reservado continua quadrado, para que as duas formas se alinhem na
mesma coluna. E o selo de estado pousa **sobre a curva, a 45°**, e não no canto
da caixa: no círculo o canto quase encosta na borda, na elipse fica longe dela.

**Cartão que anuncia um prêmio leva até ele, num clique.** O cartão da trilha
concluída mostrava "Token.Web() emitido!" num `<div>` dentro do `<Link>` do
cartão: um aviso com cara de botão, que fazia o que todo o resto do cartão faz —
abrir a trilha. Quem via o aviso clicava ali esperando o documento, chegava na
trilha, e só então achava o botão de verdade no cabeçalho. Dois cliques para o
certificado, e o primeiro deles parecendo o certo, que é pior do que não ter
botão nenhum: ensina que aquele caminho não funciona.

Por isso o cartão **deixou de ser um `<Link>` só**. Âncora dentro de âncora é
HTML inválido — o navegador desmancha o encaixe e decide sozinho o que o clique
de dentro faz —, então a caixa virou um `<div>` com dois links irmãos: um para o
percurso e outro para o documento. É o mesmo defeito do `<button>` dentro de
`<button>` que o laboratório de Configurações já teve.

O bloco é um só, em `TokenNoCartao`, e serve à trilha e à vereda: as duas emitem
o mesmo documento, e duas cópias divergem no primeiro ajuste — foi por serem
duas telas diferentes que a vereda ficou anos sem ele.

Os cartões saíram do painel com a página inicial nova, em dezembro de 2026, e o
`TokenNoCartao` saiu com eles: o painel passou a ser um passo e um mapa
([`interface.md`](interface.md)), e no mapa cada trilha é um emblema. A regra
fica para o que vier — **prêmio anunciado leva a ele num clique**. No painel,
quem anuncia o Token.Web() é o `PainelDeTokens`, com um link por documento; o
nó concluído do mapa mostra só o selo de estado, o mesmo da tela da trilha, e
leva à trilha, onde o botão do documento está no cabeçalho.

**E a vereda concluída mostrava um cartão de 100% sem prêmio nenhum à vista.**
Ela nem recebia a certificação: sem `cert`, o emblema nunca chegava a
`'certificado'` e o bloco não existia. Quem terminava via um cartão igual ao de
quem não tinha recebido nada, e o Token.Web() só aparecia entrando na vereda. A
seção passou a ler `useCertifications`, o mesmo gancho do painel — a emissão
grava o `code` da vereda em `curriculum_code`, então `getByCurriculum` acha o
dela sem nada novo.

**E o cabeçalho da página usa o `Emblema`, não um `<img>`.** O defeito voltou por
ali depois de corrigido no cartão: a tela da trilha desenhava a arte por conta
própria, num `w-14 h-14`, e o oval chegava espremido de novo. Quem sabe a forma
da arte é o componente — toda tela que mostra emblema passa por ele, no tamanho
do cartão do painel, para que a medalha que se clicou seja a que se reencontra.

**Vereda tem os campos de uma trilha, e o cartão de uma trilha.** `code`,
`name`, `familia`, `description`, `emConstrucao` — os mesmos nomes de
`Specialty`, para que `nomeCompleto` sirva aos dois e o cartão seja o mesmo
cartão. Quem aprendeu a ler o de uma trilha não deveria ter de aprender outro.

**O `id` da vereda é interno e nunca muda.** É por ele que a insígnia se chama
e que os eventos de percurso são gravados; o `code` da tela pode ser renomeado
— o da vereda de HTML já foi, de `VD01` para `CC-FE001` — sem que ninguém
perca o que percorreu. Por isso a de HTML ainda tem `id: 'html'` e insígnia
`vereda_html`.

**Vereda anunciada tem zero lições, e zero de zero é tudo.** As trinta e uma
por escrever apareciam concluídas para todo mundo, com insígnia, porque
"vencidas === total" é verdade quando os dois são zero. `veredasConcluidas`
exige que exista lição, e só olha para `veredasAbertas()` — a mesma armadilha
do "zero link não é zero link quebrado". As travas de conteúdo e a de insígnia
também só valem para as abertas: semear insígnia de percurso que não existe é
prometer prêmio por nada.

**Trinta e duas de uma vez é muro, não convite.** Eram duas, e listar tudo era
listar tudo. Com as seis famílias registradas a seção passou a despejar trinta e
dois cartões — dezesseis fileiras — em cima de quem só queria chegar às
certificações logo abaixo. Fechada, ela mostra quatro, e as **abertas vêm
primeiro**: resumo feito só de cartão cinza anuncia que ali não há o que fazer.
Aberta, volta a grade por família — fechado é o convite, aberto é o catálogo, e
catálogo sem família não se navega.

**A vereda emite Token.Web(), e é o mesmo documento.** O clube não tem por que
aprender dois: mesma tabela `certifications`, mesma verificação pública em
`/verificar`, mesmo PDF, e conta nas insígnias de certificado. O que impedia
era `specialty_id NOT NULL` — a vereda não tem linha em `specialties`, e não
ter é a decisão que a mantém fora do percentual. Nenhuma tela lia essa
coluna, então ela passou a aceitar nulo.

A emissão confere **o evento**, e não requisitos: a trilha guarda os requisitos
no banco, a vereda não guarda nada — o conteúdo é código. A confiança é a
mesma dos dois lados, porque `requirement_progress` também é escrito pelo
aplicativo de quem estuda; quem protege é a RLS.

**E sai sozinho, como o da trilha.** Era botão, e a razão de então era boa: o
pedido atravessa a rede, e falhar em silêncio na hora da vitória é a pior hora.
Só que silêncio não era a única saída, e o que o botão produzia era uma vereda
concluída com o prêmio parado atrás de um clique que quem terminou não tinha
razão nenhuma para saber que existia. Hoje `TokenDaVereda` emite ao aparecer, e
o que se temia continua coberto: a falha aparece escrita, com o botão de tentar
de novo ao lado, e voltar à vereda tenta outra vez sozinho.

Emitir sozinho cobra duas guardas que o clique não cobrava. Uma tentativa por
montagem, num `ref` — o `StrictMode` monta duas vezes de propósito, e duas
emissões simultâneas passariam as duas pela conferência de "já existe?" do
servidor, que é uma leitura seguida de uma escrita. E **revogado não se emite
de novo**: a conferência do servidor só enxerga os ativos, então olhar apenas
para o ativo devolveria um documento novo a cada visita — abrir a vereda
desfaria a revogação da liderança, e ninguém saberia. Por isso o cartão recebe
os certificados daquele percurso em **qualquer** estado, e só monta depois que
essa lista chegou.

**Quem escreve o mural é o servidor.** A emissão gravava `certification_issued`
dos dois lados — na Edge Function e no aplicativo —, e toda "Atividade Recente"
saía com duas linhas de "Certificado emitido" por certificado, uma com o código
e outra sem, porque os dois lados chamavam o campo por nomes diferentes. Com a
emissão tentando de novo sozinha isso viraria uma linha por tentativa. Só o
servidor escreve; `descreverAtividade` lê `code`, e continua lendo o `certCode`
antigo de quem já tem o registro gravado.

Vereda não tem nível, tem tamanho. Grava `'basico'` — o lado que reivindica
menos — e a tela pública não imprime grau nenhum para ela: escreve que é
vereda.

**Vereda com conteúdo é conferida, publicada ou não.** As travas olhavam para
`veredasAbertas()`, e uma vereda leva vários dias para ficar pronta: enquanto
`emConstrucao`, laboratório abrindo resolvido e questão repetida só reprovariam
no dia da abertura, com tudo já escrito. Hoje elas olham para
`veredasComConteudo()` — quem tem lição é conferido. Insígnia e certificado
continuam saindo das abertas: prometer prêmio por percurso que ninguém pode
percorrer é outra coisa.

**CSS não se vê sozinho, e não se verifica por busca de texto.** A lição de
laboratório diz a `linguagem` e traz a `marcacao` a que a folha se aplica —
fixa, aberta e só de leitura na lateral, porque sem ler o `class=` não há como
escrever seletor que acerte alguém. O validador (`cssValidator.ts`) analisa a
folha pelo CSSOM do próprio navegador: o que ele descarta não conta, que é
justamente a armadilha do CSS — `colr: red` não dá erro, some. E seletor que
não casa com a página não vale: regra para uma classe inexistente é CSS que não
pinta nada. `display: flex` sozinho também não passa — o requisito é
*alinhamento*, e quem alinha é a propriedade seguinte. E a propriedade se procura por
**família**, e não por nome exato: `border: 2px solid #333` não deixa nenhuma
declaração chamada `border` — o motor expande a forma curta, e cada um expande
de um jeito. A lista de nomes exatos passava no jsdom e reprovava no Chromium,
dizendo a quem escreveu a borda certa que ela não existe.

**O exemplo da teoria se desenha do jeito que o assunto é, e quem diz é o
tópico.** Havia um desenho só, e era o do W3Schools: "você escreve" à esquerda,
"o navegador mostra" à direita. Serve ao HTML, que foi onde a vereda nasceu, e
era aplicado a tudo — na CC001 o realce de HTML não achava tag nenhuma nas
pilhas de blocos e não pintava nada, e o quadro do navegador exibia o algoritmo
da bicicleta como parágrafo. `exemploComo` decide entre `html`, `css`, `blocos`
e `texto`, e é escrito à mão de propósito: adivinhar pelo conteúdo erraria
justamente nos casos mistos. Bloco vira bloco por `blocosDoScratch.ts`, com a
cor da categoria de verdade — cor errada manda procurar na gaveta errada da
paleta —, e o que não se reconhece sai cinza, porque cinza diz "não sei".

**A lição escreve código no meio da frase, e a tela precisa saber disso.** A
prosa das veredas nomeia código entre crases — `int`, `NameError`,
`placar = placar + 1` — e destaca uma palavra entre asteriscos, e a tela imprimia
tudo cru. Numa vereda de HTML isso aparecia três vezes e passava por descuido;
numa de Python aparece em quase todo parágrafo, porque é assim que se escreve
sobre código. `TextoDaLicao` entende as duas marcações, e só as duas — não é
markdown, e não vai ser: a lição já tem lugar próprio para título, exemplo e
aviso. Ele devolve um `span` só, porque a caixa de atenção é `display: flex` e
uma lista de pedaços soltos sai partida em linhas.

**De onde a vereda saiu nem sempre é uma trilha.** A de CSS sai da de HTML, e a
de Python sai da de blocos; a tela dizia "saiu da trilha CC-FE001" de uma
vereda, e chamar de trilha o que não é ensina errado justamente sobre a
distinção que a plataforma passou meses estabelecendo. `textoDaOrigem` escolhe a
palavra procurando o código em `VEREDAS`, e `veredas.test.ts` cobra que toda
origem declarada exista de verdade.

**Toda trilha aconselha veredas, e a de origem aconselha as que saíram dela.**
O cartão "Veredas que ajudam nesta trilha" existia em sete trilhas e faltava
em seis — entre elas a AP043 e a AP044, de onde a CC-ES001, a CC-ES002, a
CC-ES003 e a CC-ES007 dizem ter saído. A vereda sabia da trilha, e a trilha
não sabia da vereda: quem estava na AP043 nunca ficava sabendo que havia uma
vereda feita a partir daquela tela. Nada reprovava, porque trilha sem
recomendação só deixa de desenhar o cartão, e a página fica com cara de
completa. O dono da plataforma pediu que todas aconselhem, no mesmo cartão e
sem trava nenhuma. `recomendacoes.test.ts` cobra a trilha aberta calada e a
vereda com origem numa trilha que essa trilha não cita, e a ordem da lista:
a vereda que abre a outra vem antes dela, senão o primeiro conselho leva a uma
tela trancada.

**E aconselha todas as que ajudam, só pelos emblemas.** A tabela listava duas
ou três por trilha, e quase sempre as de entrada, que se fazem sem
pré-requisito: a AP064 publica um site com domínio e não apontava a vereda de
implantação, a AP049 só citava as duas primeiras de seis veredas de
programação. Recomendar só a primeira de cada grupo é dizer "comece por aqui"
e calar o resto do caminho. O dono da plataforma pediu todas, e pediu sem
texto: o cartão de nome e explicação virou um quadro de emblemas antes dos
marcos da trilha. A vereda concluída tem o anel dourado e o selo do
certificado; a que ainda exige outra aparece trancada, com o cadeado; as demais
ficam sem selo, porque um círculo vazio repetido em nove emblemas é ruído. O
nome continua no `title` e no `aria-label` de cada link, e o leitor de tela
ouve também se está concluída ou bloqueada.

O `porque` ficou só para a recomendação essencial, que é a única que aparece
por escrito — na tela da trilha trancada, onde quem está do lado de fora
precisa ler por que ela vem antes. `recomendacoes.test.ts` cobra que a
essencial diga, e que nenhuma trilha recomende só veredas de entrada.

**A exigência de uma vereda é uma lista, mesmo quando é uma só.** Era um campo
único, e bastava enquanto nenhuma vereda dependia de mais de uma. As de
escritório não são assim: Trabalho Compartilhado pede Editor de Texto **e**
Contas e Segurança, Dados e Formulários pede duas, Projeto Documental pede
três. Guardar só a primeira abriria a vereda para quem não fez as outras. É
lista sempre, e não "ou um ou vários": união de escalar e lista dá duas formas
para a mesma coisa e todo leitor precisa lembrar qual veio. `veredasQueFaltamAntes`
devolve **quais** faltam, porque com três exigências dizer "conclua a anterior"
manda a pessoa concluir uma e voltar para descobrir que falta outra — a tela
nomeia todas, e põe um botão para cada.

E o grafo não pode ter ciclo. A exigência de si mesma era o único caso
cobrado — o ciclo de tamanho um. Com dezenove veredas em grafo, um laço de três
passa por qualquer revisão e tranca todas as veredas dele para sempre, cada uma
esperando a seguinte. `veredas.test.ts` percorre e nomeia o caminho inteiro.

**Vereda pode exigir outra, e a exigência é por `id`.** A CC002 se apoia nos
blocos em toda página — "o sempre é o `while`", "a boca do bloco é o recuo" —, e
quem chega sem ter percorrido a CC001 lê comparações com uma coisa que não viu.
`preRequisitoDaVeredaCumprido` é a irmã de `preRequisitoCumprido` das trilhas, e
a diferença é o que ela recebe: o **id**, e não o código. Escrever
`preRequisito: 'CC001'` compila, passa por qualquer revisão, e tranca a vereda
seguinte para sempre — nenhum percurso é gravado com esse nome, então a resposta
é sempre não. `veredas.test.ts` cobra isso, mais o pré-requisito que aponta para
vereda em construção (que também nunca destrava) e o que aponta para si mesma.

E, enquanto o percurso carrega, a resposta é **sim**: responder "não" faria a
tela de quem já concluiu a CC001 piscar bloqueada, e ver "bloqueada" onde havia
acesso é a forma mais rápida de alguém achar que perdeu o que fez. O outro lado
do erro é inofensivo — quem não cumpriu vê a vereda um instante e ela se fecha.

O cartão bloqueado diz **qual** é a chave, e não só que está trancado: "em
construção" significa que não há o que fazer, e "conclua a CC001" significa que a
chave existe e é sua. Dois cartões cinzas sem essa diferença mandam alguém
esperar por uma coisa que já está pronta.

**O painel de certificações nomeia os dois currículos.** Ele chamava
`getSpecialty(cert.curriculum_code)` direto, que só conhece trilha: a linha de
uma vereda caía no `??` e saía escrita "CC001", só o código, ao lado de "AP034
Internet". Quem percorreu a vereda inteira via o documento dela sem nome
próprio, na única tela que lista os certificados. É a mesma falta que o painel
administrativo já teve, consertada lá e não aqui.

`percursoDoCertificado` já respondia pelos dois — é ela que a página pública
usa — e passou a escrever o par por `nomeCompleto`, e não montado à mão com
travessão. Sem isso, a vereda ganharia nome e o painel ficaria com dois
formatos na mesma grade.

**A contabilidade do clube conta vereda também.** O painel administrativo
listava uma linha por trilha aberta — e vereda não é `Specialty`, então ela
sumia: a que já tinha emitido Token.Web() aparecia com o código cru no lugar do
nome, e a que ainda não tinha emitido não aparecia de jeito nenhum. Vereda emite
o mesmo documento, pela mesma tabela; a lista sai dos dois currículos, com uma
coluna dizendo qual é qual.

E **contagem que falhou não pode parecer contagem zero**. A RPC é
`security definer` e reprova quem não for admin; num banco restaurado sem ela, a
resposta é 404. Nos dois casos o `data` volta vazio e a tabela saía com zero em
toda linha, igualzinha a um clube que ainda não certificou ninguém. O erro agora
aparece escrito, dizendo que os números não valem.

**O relatório fala das veredas, e não só das concluídas.** Ele citava vereda
apenas quando ela estava inteira — e quem está no meio de uma, que é quase todo
mundo, não aparecia: a seção sumia, e o documento entregue ao clube dizia por
omissão que a pessoa não fez nada além das trilhas. Pior, no PDF nem a versão
concluída entrava; a seção existia só na tela, e o papel é o que o clube
arquiva.

O texto mora em `relatorioDeVeredas.ts`, fora da tela, porque o texto é a
entrega. Ele abre explicando **o que é uma vereda** — quem lê conhece a ficha
das especialidades e nunca ouviu falar disto —, lista uma por uma com o ponto em
que a pessoa está, e fecha com o que o percurso rendeu. Desempenho aqui é
percurso, e não nota: a vereda não tem nota, os eventos gravam qual lição foi
vencida e nada mais, e inventar um número seria pior do que não ter. O que se
diz é quantas lições, de que metade — teoria ou prática —, e se saiu
Token.Web(). Vereda com zero lições vencidas não vira linha: um relatório de
aprendizagem fala do que foi feito.

**O relatório tem capa, sumário e páginas numeradas.** Ele é entregue impresso
à liderança e arquivado junto da ficha do desbravador, e começava no meio de um
bloco de identificação — a única linha que dizia de longe do que ele tratava
era `Trilha.Web() — Especialidades A, B e C`, escrita com um `doc.text` sem
quebra nenhuma: com três especialidades ela já saía pelas margens.

A capa responde ao que se pergunta **antes** de ler: de quem é, de que clube,
de quando, sobre quais trilhas — uma por linha, que é o que conserta a linha
estourada — e o que vem anexado. São trilhas e o rótulo diz trilhas: o
relatório cobre as especialidades escolhidas na tela, e as veredas entram numa
seção própria mais adiante. O que a capa não tem é emblema: eles são a arte dos
certificados e chegam inteiros, sangrados, nas folhas de anexo.

O sumário se escreve em folhas **reservadas antes** do corpo, porque só se sabe
em que página uma seção caiu depois de compor, e inserir folhas depois
empurraria todas as seguintes — todo número apontaria para a anterior à certa.
A reserva e a quebra contam **entradas**, e não milímetros, pelo mesmo motivo
que `sortearCobrindo` e `minimoParaCobrir` dividem o laço: duas contas
parecidas discordam um dia, e aí a última entrada cai numa folha que não existe.

A capa não se numera, que é a convenção de todo impresso, e as folhas de anexo
também não — carimbar número por cima da arte seria escrever no documento que
a pessoa vai emoldurar. Elas contam no total, porque quem recebe um documento
de nove folhas precisa saber que recebeu as nove.

E as conquistas saem **da mais antiga para a mais nova, com a data ao lado**.
`useBadges` traz decrescente, que é o certo na estante — lá a pergunta é "o que
eu ganhei agora?" —, mas o documento conta um percurso, e percurso se lê do
começo. A que não tiver data vai para o fim: pô-la no começo afirmaria que foi
a primeira, que é justamente o que não se sabe.

**Toda trilha e toda vereda registrada tem emblema e fundo de certificado.** A
regra foi esta, virou "arte é condição para abrir e não para anunciar", e
voltou — e o vaivém é o registro de uma circunstância, não de uma indecisão.

Ela valia para as anunciadas também, "porque a arte chega antes do conteúdo
para que o cartão anunciado mostre o que vem". As dezenove veredas de
escritório e de design, e as duas especialidades de Artes e Habilidades
Manuais, inverteram a ordem: os requisitos oficiais saíram e a arte ainda
estava sendo desenhada. Cobrar arte para anunciar deixava duas saídas ruins —
segurar o registro do percurso inteiro até o último desenho ficar pronto, ou
pôr no repositório vinte e uma imagens de mentira que alguém teria de lembrar
de trocar. Então as travas passaram a filtrar por `emConstrucao`.

A arte definitiva chegou inteira: **as sessenta e quatro** — treze trilhas e
cinquenta e uma veredas — têm as duas imagens. A exceção acabou junto com o
motivo dela, e o que se ganha voltando é o dia em que alguém registrar o
próximo percurso: com o filtro, ele entraria sem arte e ninguém saberia até o
dia de abrir, que é quando o desbravador já está dentro. Sem ele, a falta
aparece no primeiro `ci.yml`.

As duas travas continuam com a guarda contra o vazio: lista vazia deixaria a
build verde por não ter conferido nada, que é a armadilha do "zero link não é
zero link quebrado" aplicada à própria trava. E `formaDaArte.test.ts` ganhou a
dela na mesma volta — ela lia só o que existia, tolerância que virou buraco no
dia em que as outras duas passaram a cobrar de todo mundo: arte que sumisse
encolheria a lista de formas em silêncio. Hoje ela confere a lista contra o
registro inteiro antes de medir qualquer coisa.
