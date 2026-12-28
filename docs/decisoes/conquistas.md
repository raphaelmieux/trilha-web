# As conquistas

Insígnias de laboratório de vereda, ofensiva, XP, as sete classes, as escadas, as curiosidades, a Faixa e os Mestrados.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O laboratório de vereda rende a sua, e ela nasce do currículo.** Fica fora
de `INSIGNIAS`, como as de trilha e de vereda: `insigniasDosLaboratoriosDeVereda`
monta uma por laboratório das veredas abertas, e o laboratório novo entra
sozinho. O código é `lab_vereda_<vereda>_<lição>`, dos **ids** — que nunca
mudam —, e não o `lab_` sozinho dos de trilha: aqueles nascem de um `LabType`,
e a trava que cobra laboratório no currículo para todo `lab_<tipo>` acusaria
estes de órfãos. A classe fica um patamar abaixo da vereda, pela régua que já
põe o laboratório de trilha abaixo da trilha, e Amigo é o chão. O nome é o
título da lição, e a descrição diz de qual vereda ele é.

A conta sai de `conquistasNasVeredas`, do mesmo laço que soma as lições — duas
leituras dos mesmos eventos discordariam no primeiro ajuste. A conta inclui
vereda em construção, que é o certo para as escadas; a concessão não, porque
seria dar insígnia que a estante não tem onde pôr. E o laboratório de vereda
**continua fora** da escada de Laboratórios: ela conta `LabType`, e somar
duzentos laboratórios numa escada que vai até 28 a esvaziaria de sentido.

**E cai na hora.** Vencer uma lição de vereda gravava o evento e parava: nada
chamava `evaluateBadges`, e o prêmio esperava a próxima atividade numa trilha,
que quem só percorre veredas pode nunca fazer. `vencerLicaoDaVereda` grava e
avalia, e mora num arquivo próprio porque `gamification.ts` importa de
`veredas.ts` — o laço de ESM devolveria `undefined` calado.

**Duzentas de uma vez é muro, e a estante as parte por vereda.** Uma fileira só
com os duzentos e dezenove lugares seria o muro dos trinta e dois cartões de
vereda outra vez. `FileiraDaEstante` ganhou `grupos`: fechado, cada vereda diz
quantos dos laboratórios dela já vieram; aberto, um de cada vez, mostra os
lugares. `lugares` continua sendo a lista inteira, porque é por ela que a
estante se confere contra o banco. O painel não tem mais quadro de
insígnias: ele repetia a Faixa, e só a colocação no ranking, que a Faixa não
mostra, ficou lá, ao lado do nome.

**Quem já tinha vencido recebeu pela migration, com a data de quando venceu.**
`evaluateBadges` concederia na próxima atividade de cada um, mas com a data de
hoje, o contexto da ação que a disparou e trinta avisos de uma vez para quem
voltasse depois de três veredas. A `20261027160000` concede a partir dos
eventos `vereda_laboratorio` já gravados, lendo também o campo antigo
`trilha`, e `insignias.test.ts` confere que a tabela que liga evento a
insígnia dentro do SQL aponta para o laboratório certo.

**Número guardado não responde por "hoje".** A ofensiva — dias seguidos de
atividade — ficou meses parada em "2 dias", e não era conta errada: era conta
que ninguém refazia. `enrollments.streak_days` era escrita na hora da
atividade e lida na tela, e número guardado só muda quando alguém o muda, então
quem parava de estudar continuava vendo a ofensiva do último dia em que
estudou, para sempre. Nada disso estoura: o contador mostra um número
plausível, que é o que se espera de um contador funcionando.

Zerar pedia alguém rodando à meia-noite, e não há onde — o frontend é estático
no Pages e não existe agendador neste Supabase. Hoje ela se **deriva na
leitura**, em `src/lib/ofensiva.ts`, dos eventos datados que já existem.
Parar de estudar zera sozinho, sem nada rodando enquanto ninguém olha.

**A ofensiva é da pessoa, e a matrícula é da trilha.** `enrollments` tem uma
linha por trilha (`UNIQUE(user_id, specialty_id)`), então `streak_days` era a
sequência *dentro de uma trilha*, e a tela mostrava a maior entre elas. Quem
estudasse AP034 na segunda e AP042 na terça tinha duas matrículas com
sequência 1 e via **1** — dois dias seguidos contados como um. A regra é
"qualquer módulo na plataforma", e quem responde por "qualquer" é
`activity_events`, que é da pessoa.

Por tabela nenhuma nova: é a mesma decisão de "lição vencida é um evento". De
lambuja, a **vereda passou a contar** — ela não tem linha em `specialties`,
logo nunca teve matrícula onde marcar dia, e vencer a teoria de uma vereda não
mexia na ofensiva. E o histórico de quem já percorreu entra junto, porque os
eventos sempre estiveram lá.

**A virada do dia é meia-noite em Brasília, e o fuso se diz pelo nome.**
`new Date().toISOString().split('T')[0]` é o dia em **UTC**, que vira às 21h
daqui: quem estudava às 20h e voltava às 22h da mesma noite ganhava dois dias
por uma noite só, e quem estuda à noite — que é quando o clube se reúne —
vivia um dia à frente do calendário, com toda comparação a "ontem" caindo no
lugar errado. O fuso é `America/Sao_Paulo` por `Intl`, e não `-3` escrito à
mão: o Brasil acabou com o horário de verão em 2019, mas propostas de trazê-lo
de volta aparecem, e um `-3` erraria calado quatro meses por ano.

Eram **três** definições de dia na mesma base: UTC na ofensiva, o fuso do
aparelho em `diasAtivos`/`horas`/`diasDaSemana`, e nenhuma delas Brasília — as
insígnias de horário premiavam a configuração da máquina do clube. Hoje é uma
só, e `ofensiva.ts` é dona dela.

E a conta de dia é `Date.UTC`, nunca `Date.now() - 86400000`: 1º de março
menos um dia é 28 ou 29 de fevereiro, e nenhuma subtração de milissegundos
sabe disso.

**Tentativa reprovada não é módulo vencido.** O laboratório grava o evento
depois do `setCompleted`, e a teoria da vereda só chama o registro acima do
`LIMIAR_DOMINIO` — os dois só existem vencidos. A lição de trilha e a prova
final, não: elas gravam **toda** tentativa, com a nota junto. Sem o corte,
errar tudo numa lição valia um dia de ofensiva, e "completou um módulo"
passava a querer dizer "abriu e respondeu qualquer coisa", que é a
autodeclaração que a plataforma inteira evita. A nota sai da metadata que já
era gravada, então nada novo é escrito e o corte vale para o histórico.

Por causa disso o `LIMIAR_DOMINIO` saiu de `progress.ts` para
`limiarDeDominio.ts`, e continua sendo reexportado de lá. `progress.ts` importa
a conta de dia de `ofensiva.ts`, e `gamification.ts` também lê a ofensiva: as
três se fechariam em laço. Ciclo de ESM não estoura — devolve `undefined` no
meio da inicialização, e limiar `undefined` reprovaria toda lição em silêncio.

**A lista de eventos que contam existe duas vezes, e é conferida.** O painel
calcula no navegador e o ranking do clube calcula no Postgres — `leaderboard`
cruza dados de todo mundo e roda `security definer`, então a conta dele tem de
acontecer lá. `EVENTOS_DA_OFENSIVA` e `public.eventos_da_ofensiva()` são a
mesma lista em dois lugares, e duas cópias divergem no primeiro ajuste: o
clube veria dois números para a mesma pessoa na mesma tarde, nenhum com cara
de errado. `ofensiva.test.ts` lê o SQL publicado e compara nome por nome — e
lê também toda chamada de `logActivity` do repositório, cobrando que cada
evento esteja classificado como módulo vencido ou como passo do meio do
caminho (`text_saved`, `mail_sent`). Laboratório novo reprova ali até alguém
decidir de que lado ele fica; sem isso a ofensiva não andaria na lição dele e
nada mais reprovaria.

**A insígnia tem sete classes, e elas são as dos Desbravadores.** Eram bronze,
prata e ouro — escala de pódio, que não diz nada sobre percurso e não tem
degrau nenhum entre "comecei" e "terminei". Hoje são Amigo, Companheiro,
Pesquisador, Pioneiro, Excursionista, Guia e Líder: a única escala de sete que
o clube não precisa aprender, porque já sabe ordenar de cor.

**Forma e cor, e não só cor.** Cada classe tem um polígono — triângulo para
cima, triângulo para baixo, losango, pentágono, hexágono, heptágono, octógono
—, e o número de lados cresce com a classe. Cor sozinha não se lê: quem não
distingue vermelho de verde via duas insígnias idênticas, e numa estante
impressa em preto e branco ninguém via nenhuma. É o mesmo motivo de
`MarcaDaLicao` ter ícone **e** disco.

**A cor preenche a forma; o glifo vai por cima.** A composição era disco
translúcido com o glifo traçado na cor do nível, e medida contra o cartão da
plataforma — que é escuro — cinco das sete cores ficavam entre 1,1:1 e 3,0:1.
O marinho do topo media **1,10:1**, que é invisível. Com a cor no
preenchimento e o glifo em branco ou quase-preto, nenhuma classe fica abaixo
de 5,2:1. Qual dos dois se usa sai de comparar as duas contas, e não de um
limiar de luminosidade: o cinza do Pioneiro fica logo abaixo de qualquer corte
plausível e receberia branco a 2,7:1.

**O triângulo é quem manda na geometria.** As sete formas têm a mesma altura,
então o círculo inscrito do triângulo — altura sobre três — é o menor dos
sete, e é ele que decide o glifo máximo. A 61,8% da altura em diâmetro sobram
7,9%; acima de 66,7% o desenho sai pelos lados do Amigo e do Companheiro, **e
só nesses dois** — nas outras cinco continua bonito, que é o que faria ninguém
perceber. E o glifo se centra no **centro do polígono**, que no triângulo é o
centroide e não o meio da caixa: centrar na caixa o empurra para fora pela
ponta.

**"Mesmo tamanho" é o disco que a tinta ocupa, e não o fator de escala.** Os
catorze desenhos preenchem a caixa de 24 de maneiras muito diferentes — de
10,00 a 12,81 de raio, 28%. Com um fator único a chama sai visivelmente menor
que o troféu e a fileira parece desalinhada sem nenhuma conta estar errada.
Cada glifo é normalizado por `RAIO_DA_TINTA`, e o traço desfaz a escala para
os catorze saírem com a mesma espessura. Esses números são medidos fora do
repositório; trocar um ícone por outro de tamanho parecido passa pela trava, e
aí o número tem de ser remedido à mão.

**O glifo tem uma fonte só, e é a do PDF.** Havia um mapa de componentes do
lucide na tela e os traçados crus em `badgeIcons.ts` — os mesmos desenhos
escritos duas vezes. Pior: um componente do lucide renderiza um `<svg>`
inteiro, e aninhado dentro do `<g>` que escala o glifo ele abriria viewport
próprio, ignoraria a escala e jogaria o ícone no canto em tamanho fixo. Hoje
os dois lados desenham de `iconShape`.

**Toda família de conquista vai de ponta a ponta da escala.** São treze
escadas de sete degraus — requisitos, lições, módulos, laboratórios, ofensiva,
constância, sem erro, avaliações, nota máxima, trilhas, veredas, Token.Web() e
XP. Antes cada família tinha o número de marcas que coubesse, e "quinze
módulos" e "cinquenta lições" eram as duas de ouro sem custar nem de longe o
mesmo.

As escadas foram montadas **em volta dos limiares que já existiam**: 5, 10, 25
e 50 lições continuam sendo 5, 10, 25 e 50, com os mesmos códigos e os mesmos
nomes. Nenhum dos 79 códigos antigos foi aposentado — 36 degraus herdam o que
havia, 55 são novos. E o topo mira a plataforma **escrita**, e não a de hoje:
os degraus altos existem antes de serem alcançáveis de propósito, porque é o
conteúdo que vai subir até eles.

**O sétimo degrau das escadas de conteúdo é "tudo".** Requisitos, Lições,
Módulos, Laboratórios, Sem erro, Token.Web() e XP terminam em "todos" — o
total da plataforma, tirado do registro por `totaisDaPlataforma.ts` —, e o
"tudo" só vale quando nada mais estiver anunciado: a Faixa fecha no fim da
plataforma escrita, e não no fim do que existe hoje. Os números fixos de antes
fechavam essas escadas em menos de um quinto do caminho. Lições, Módulos e
Requisitos aceitam também "concluiu todas as trilhas e veredas", porque um
buraco no histórico (laboratório antigo sem tentativa gravada) deixaria quem
fez tudo um número abaixo do total para sempre.

**A plataforma ficou toda escrita quando a HM090 abriu**, a última trilha
anunciada, com todas as veredas já abertas. Desde esse push o "tudo" vale, e
ninguém precisou mexer nas escadas: o degrau existia desde o primeiro dia
esperando por isto. As travas que liam "há alguma coisa anunciada" no registro
de verdade passariam a não conferir nada, e trocaram de forma. A das escadas
confere a regra nos dois estados, trocando a resposta de `nadaAnunciado`. A dos
laboratórios previstos cobra que todo número da tabela tenha sido conferido,
aberto ou anunciado. Trilha ou vereda nova que entrar anunciada fecha o "tudo"
de novo até abrir, e é o que deve acontecer: o topo volta a dizer "tudo".

Os sete topos de antes (`requisitos_192`, `licoes_110`, `modulos_45`,
`laboratorios_28`, `semerro_90`, `tokens_40`, `xp_12000`) saíram das escadas e
ficaram um tempo no catálogo como **edição antiga**, só para quem os tinha. Não
acrescentavam nada à Faixa, e o dono da plataforma os aposentou **com** as
conquistas, em `20261115170000_aposenta_a_edicao_antiga`: cada um deles virou o
sexto degrau de uma escada que quem o tinha já tem. `escadasAteOFim.test.ts`
cobra que nenhum volte, ao código, às escadas ou ao banco.

**A classe da insígnia de identidade vem da dificuldade do que ela marca.** A
trilha pelo nível dela, o laboratório pelo nível da trilha a que pertence — um
patamar abaixo, porque um laboratório é uma lição dentro dela e não pode valer
o mesmo que fechá-la —, e a vereda pelo tamanho, que é a única medida honesta
dela: vereda não tem nível, grava `'basico'` justamente para não reivindicar
grau nenhum.

**As curiosidades ficam fora da escala.** São cinquenta e oito, em cinco
temas — calendário da computação, ritmo, jeito de estudar, explorador e
segredos — e medem **como** e **quando** se estuda, e não quanto: não são
acúmulo e não formam escada. Dar a elas uma das sete fingiria uma ordem que
não existe. Na estante vão em círculo off-white, a forma que nenhuma classe
usa; na Faixa, em pin recortado na forma do desenho.

O catálogo mora em `catalogoDeCuriosidades.ts` e as regras em
`curiosidades.ts`, separados para a tela que só quer um nome não arrastar o
currículo junto. Cada regra devolve **quando** foi alcançada, e
`evaluateBadges` grava essa data e anuncia só o que acabou de acontecer: quem
volta depois de um semestre não recebe trinta avisos sobre coisas que não
acabou de fazer. As regras existem uma vez só, em TypeScript — por isso nenhuma
migration concede curiosidade a partir do histórico.

Regra de toda curiosidade: **alcançável por quem percorre tudo, sem fazer nada
ruim.** Por ela a Coruja (estudar entre meia-noite e cinco) se aposentou —
quem a tinha recebeu o Madrugador, com a data original —, e ficaram de fora
"voltar depois de um mês parado" e "reprovar e depois vencer". O dia tem
quatro turnos, de Brasília: Madrugador (0h), Pessoa da Manhã (6h), Pessoa da
Tarde (12h) e Noturno (18h). O segredo vazio mostra a dica, e não o nome, que
é a resposta.

**As curiosidades gravam por uma porta só, e uma vez.** Metade delas nasce
em lugar que não sabe quem entrou — a moldura dos laboratórios, o terminal, a
grade do Excel, a página pública de verificação. `registrarCuriosidade`, em
`registroDeCuriosidades.ts`, é ligado pelo `AuthProvider` ao **id** da conta,
como o dicionário pessoal, e grava cada evento com o mesmo conteúdo uma vez por
conta neste navegador: abrir o menu do botão direito é gesto de todo minuto, e
cada um virando linha em `activity_events` encheria a tabela de coisa que a
regra lê uma vez. Sem ninguém entrado, não grava nada. Depois de gravar, avalia
as insígnias — senão o segredo achado só renderia na próxima lição.

Os nomes dos eventos moram em `eventosDasCuriosidades.ts`, sem importação
nenhuma, porque quem grava é o laboratório e `curiosidades.ts` importa o
currículo inteiro: importar as regras para saber um nome fecharia o laço de
ESM. Eles não são módulo vencido, não rendem XP e **ficam fora do mural** — o
filtro é na consulta, antes do `limit`, senão dez atalhos empurrariam para fora
o que a pessoa estudou.

O atalho e o menu se ouvem **na moldura**, e não em cada programa:
`curiosidadesDaMoldura.ts` conta o que o programa imitado *atendeu*, que é o
`preventDefault`, lido depois de o evento passar por todo mundo — um
laboratório que se inscreve na janela depois da moldura ouviria depois dela.

Os segredos existem de verdade nos programas: `--help`, `whoami` e `git
checkout <id>` no terminal (a visita ao commit antigo recusa commit até a
volta, porque commit em HEAD destacado é o que ninguém acha depois); os itens
ocultos e as extensões no Explorador da CC-ES001, que ganhou um bilhete oculto
em Documentos e um convite antigo na Lixeira — esvaziar continua contando só o
que a pessoa excluiu; `import this`, `sqlite_master`, Ctrl+↓ até a última
linha da grade, `=rand()` no Word, e a fantasia repintada no Scratch. O que
está em comentário ou em texto não conta, senão o enunciado de uma lição que
citasse o segredo o daria a quem a abrisse. O texto do `=rand()` é nosso — o do
Word é da Microsoft — e passa pelo corretor, como todo documento.

**A Faixa é a estante presa num tecido, e o desenho é o mesmo para todo
mundo.** Patches das trilhas, buttons das veredas e dos Mestrados, pins das
escadas, dos laboratórios e das curiosidades, numa faixa verde que corre na
horizontal. Todo lugar existe desde o primeiro dia, as anunciadas inclusive —
a largura é o que há para fazer —, e vai se acendendo.

Ela substituiu a página da Estante, e `/estante` continua respondendo com um
redirecionamento para `/faixa`, pelo motivo do `/admin`: o aviso de conquista,
o favorito e o botão voltar ainda apontam para lá. Link escrito numa tela, não:
ele aponta para o endereço de hoje, e `App.test.tsx` reprova o que voltar a
escrever `/estante`. `lib/estante.ts` ficou sem tela e continua sendo a régua —
o catálogo de lugares que se confere contra o banco e contra a Faixa.

Três peças, e nenhuma sabe de tela. `catalogoDaFaixa.ts` monta as unidades a
partir do registro, sem lista escrita à mão: trilha nova traz o patch e os
laboratórios, anunciada traz os previstos. `empacotarFaixa.ts` prende cada
unidade no lugar mais à esquerda do grupo dela em que nenhuma **peça** toca
peça de outra unidade — peça a peça, e não uma elipse em volta da unidade,
para o anel de uma vereda se encaixar no vão da vizinha —, com a altura
sorteada da chave dela por semente fixa. E `estadoDaFaixa.ts` acende cada peça
por uma pergunta só: a pessoa tem a insígnia dela? A exceção é o Token.Web()
revogado, que apaga a peça sem tirá-la do lugar (D6).

O que se conquista acende, e não se move: o empacotamento não lê nada da
pessoa, e todo lugar existe para todo mundo. `empacotarFaixa.test.ts` cobra que
nenhuma peça toque outra, que toda insígnia que a estante tem lugar para
receber tenha lugar na Faixa, e que duas chamadas deem o mesmo desenho.

Toda peça é botão, e a Faixa é uma parada de Tab só. A acesa abre o que
rendeu; o lugar vazio abre o que falta (`lugarVazio.ts`): o nome, a classe e a
família, como se conquista, o caminho até a trilha ou a vereda, e, no Mestrado,
a família inteira com o que já foi feito. Um quadro de metas que não diz qual é
a meta é só desenho — e por meses foi assim, com seiscentos contornos de giz
que não respondiam ao clique. São setecentas peças, e setecentas paradas de Tab
fariam a Faixa impossível de atravessar pelo teclado: o foco é itinerante, as
setas andam de peça em peça na ordem de leitura e Home e End vão às pontas.

O segredo vazio é anônimo até ser achado. Na Faixa é um "?" de giz do tamanho
de um pin, qualquer que seja a peça que ele vai virar — o ME006 é um patch, e a
forma dele seria metade da resposta —, e o cartão dele diz "Segredo" e a dica,
sem nome, sem família e sem caminho. `lugarVazio.test.ts` confere todo segredo
do catálogo.

**E o lugar vazio diz quanto falta, e não só o que é.** "Concluir a trilha
inteira" era a mesma frase para quem tinha feito onze das doze lições e para
quem nunca abriu a trilha, e "quanto falta?" ficava para a pessoa contar
abrindo trilha por trilha. Com o progresso da pessoa (`useProgressoDaFaixa`),
o cartão mostra a barra com o número, os módulos com o que falta em cada um
(cada um é link para a primeira lição que falta nele), o que tranca antes —
pré-requisito, veredas essenciais, veredas exigidas — e um botão até a
**próxima lição**, e não até a capa. Com tranca, o botão some: levaria a uma
lição que abre fechada. O laboratório leva à lição dele; o degrau, ao número
da escada; o Mestrado, a cada trilha que falta; a curiosidade de contagem, ao
que já veio ("faltam terça e sábado"); a de calendário, à próxima janela.

Nenhuma conta é escrita de novo. A da trilha e da vereda é a de `continuar.ts`,
a do degrau é a `medir` da escada, e a da curiosidade é a da própria regra: as
contagens moram numa tabela só em `curiosidades.ts`, lida por
`curiosidadesConquistadas` ("chegou?") e por `contagensDasCuriosidades`
("quanto falta?"), e a janela de calendário (`proximaJanela`) varre a mesma
`DATAS`. Duas cópias diriam "falta um" a quem a regra já premiou. O resumo e
a história saem de `montarResumoEHistoria`, a mesma passada de
`evaluateBadges`. Sem o progresso — antes de ele chegar, ou sem ninguém
entrado — o cartão diz o que dizia, e nenhum número é inventado; o segredo
continua sem número nenhum.

**A arte dos pins de curiosidade mora em `public/assets/pins/<code>.png`**, e o
nome do arquivo é o código, com sublinhado: a primeira leva chegou com
`arquivo-escondido.png`, que a Faixa nunca pediria. Todo pin cabe num quadrado
e a arte se ajusta dentro dele; a exceção é declarada em `tamanho`, no
catálogo, para a arte desenhada fora da tela regular de 641 pontos — a ponte,
o teclado, a semana, o bolo, o `fim_da_planilha`. Ela guarda a escala da arte
sobre essa tela, e não a do quadrado: espremida no quadrado, a ponte sairia com
dois terços do tamanho que tem ao lado das outras. E nenhuma sai menor que o
pin-padrão — a arte cujo lado maior não chega a 641 cresce até chegar. O número
é necessário antes de a imagem carregar, porque o empacotamento reserva o lugar
sem ler arte nenhuma, e `formaDoPin.test.ts` refaz a conta a partir do arquivo,
junto com o nome de cada arte e a dos segredos inteiros.

E toda arte maior que a tela declara o tamanho, por pouco que passe. A trava
conferia uma lista escrita à mão, e nove pins de 643 a 701 pontos ficaram fora
dela: espremidos no quadrado, saíam até 9% menores que os vizinhos, com o
contorno mais fino que o deles. Hoje ela lê o cabeçalho de cada arquivo, e a
leva do Calendário entrou com dez tamanhos declarados sem ninguém escrever a
lista.

O tamanho da arte é medida; o **destaque** é decisão. O Zen do Python e o Gato
Pintado saem no dobro do tamanho na Faixa porque o dono da plataforma pediu, e isso mora em
`destaque`, e não em `tamanho`: escrito ali, o dobro faria a trava do arquivo
acusar a arte de um tamanho que ela não tem. A lista de quem tem destaque é
fechada no teste — pin não cresce sem alguém decidir.

E os pins do mesmo cacho não se encostam. A espiral foi medida para o pin
redondo provisório; com a arte, deitada, em pé e larga, os segredos caíram uns
por cima dos outros. Cada pin desce pela própria direção da espiral até a caixa
dele, girada, sair das que vieram antes.

O overloque do patch sai **da arte**: o contorno traçado da transparência
(240 raios do centro) e a cor da beirada, lidos do arquivo por canvas em
`bordaDaArte.ts`. É a regra das pastas de arte — arte nova chega com a borda
certa sem ninguém mexer no código. Sem canvas, o oval vermelho de reserva.

O patch, o button e o patch do ME006 abrem o Token.Web() **emoldurado**, o
certificado de verdade (`CertificateCanvas`) numa moldura com passe-partout e
vidro, presa num prego, com Baixar PDF e Imprimir. Imprimir manda só o
certificado para o papel, em A4 deitado: a classe `imprimindo-token` vai no
documento durante a impressão e sai no `afterprint`, senão a próxima impressão
da plataforma sairia em branco.

**O ME006 emite Token.Web(), e a conta dele existe duas vezes.** A Faixa pede
o documento sozinha quando a insígnia `mestrado_me006` aparece e não há
documento nenhum — as guardas de `TokenDaVereda`, pelos motivos escritos lá —,
e a Edge Function confere sete certificados **ativos** da lista: o Mestrado
não pode valer mais do que as trilhas em que se apoia. A lista existe no
aplicativo e na função, e `mestrados.test.ts` compara as duas, com o mínimo.
A arte do certificado dele é escura, e o nome, o código e a data saem em
branco (`coresDoCertificado`), na tela e no PDF.

**Insígnia nova não chega a quem já a tinha alcançado e parou.** Os Mestrados
nasceram depois de alguém ter fechado as sete trilhas de Internet e de
Computação, e `evaluateBadges` só roda na próxima atividade: a Faixa mostrava os
dois Mestrados e o ME006 a giz, com as trilhas todas concluídas. A
`20261115130000` concede pelos requisitos já vencidos, com a data da trilha que
fechou cada um — é a decisão dos laboratórios de vereda, pelo motivo escrito
lá. As listas dela são as de `mestrados.ts`, e `mestrados.test.ts` compara.
Família de trilha que abrir depois disto não precisa de nada: ninguém a terá
fechado antes de existir.

**O laboratório de trilha concluído também ficava sem pin.** Os laboratórios
gravam o requisito antes do evento de conclusão, e a avaliação que o requisito
dispara rodava com o evento ainda fora do banco: a insígnia `lab_<tipo>` sai
do evento, e não achava nada. A pesquisa da AP045 foi entregue, o requisito
ficou verde, e o pin dela continuou a giz — sem erro em lugar nenhum, até a
pessoa fazer outra coisa, que para quem acabou de fechar a trilha é nunca.
Hoje `logActivity` avalia **depois** de gravar o evento que conclui um
laboratório — o que `laboratorioDoEvento` reconhece e a ofensiva conta como
módulo vencido —, e a `20261115190000` deu o pin a quem já tinha concluído,
com a data da primeira conclusão. A tabela de lição para insígnia e a lista de
eventos dela são conferidas contra o código em `logActivity.test.ts`.

As duas avaliações passam a correr juntas e acham a mesma insígnia, e com
`insert` puro a segunda batia no UNIQUE e o lote **inteiro** era recusado,
levando junto a insígnia que só ela tinha achado. A gravação é `upsert` com
`ignoreDuplicates`, e anuncia só o que de fato entrou.

**A Faixa sai em PDF, desenhada pela própria tela.** Ela é DOM e CSS — o patch
é a arte numa máscara, com os fios em `mix-blend-mode` e sombra em
`drop-shadow` —, e redesenhá-la num canvas seria escrever cada material duas
vezes. O html2canvas, que vem com o jsPDF, não entende máscara nem mistura.
`exportarFaixa.ts` copia o pano para dentro de um `foreignObject`, com
`CSS_DA_FAIXA` e cada arte embutida como `data:` — uma imagem SVG não busca
nada fora dela, e arte que ficasse como endereço sairia em branco —, e o
navegador o pinta num canvas como pinta a página.

Ela sai **dobrada em quatro fileiras**, porque a Faixa inteira tem vinte e
cinco vezes a altura em largura e não cabe em tela nenhuma. A dobra não é uma
reta: nas veredas os anéis se encaixam nos vãos dos vizinhos e não há reta que
passe sem partir alguém. Cada unidade vai inteira para a fileira do centro
dela, e cada fileira desenha só as suas peças. E é PDF, e não PNG, por
medida: a textura do tecido deu quinze megabytes em PNG e quatro em JPEG da
mesma qualidade visível, e a imagem dobrada tem quase a proporção de uma A4
deitada — sai pronta para imprimir.

**Os Mestrados fecham famílias.** Um por família de trilha e de vereda, ao
concluir todas as dela, e o **ME006**, oficial: sete das onze trilhas daqui que
estão na lista do Mestrado em Ciência e Tecnologia. A plataforma conta só as
trilhas que confere — Física e Química, que estão na lista, não existem aqui, e
dizer "eu fiz" seria autodeclaração. O da plataforma diz no cartão que é da
plataforma: o relatório não pode apresentá-lo como Mestrado da Divisão. O
código é `mestrado_<família>` com sublinhado, nunca hífen — o leitor das
migrations só reconhece `[a-z0-9_]`, e o código com hífen ficaria invisível
para as travas do catálogo.

**Cada tipo de laboratório pertence a uma trilha só.** A insígnia é
`lab_<tipo>`, do tipo e não da lição: um tipo em duas trilhas rende uma
insígnia só para as duas, e o pin dele não tem como orbitar dois patches na
Faixa. O **motor** pode ser o mesmo — a redação guiada monta o relatório da
AP034, da AP041 e da AP045 —; o tipo, não. `motorDoLaboratorio.ts` diz qual tela
monta cada tipo, e `laboratoriosPrevistos.test.ts` reprova o tipo repetido.

**As trilhas e veredas anunciadas declaram quantos laboratórios terão**, em
`laboratoriosPrevistos.ts`, porque a Faixa reserva o lugar dos satélites antes
de a lição existir. É compromisso: abrir com outro número reprova até a tabela
ser mudada junto.

**O XP é por vitória, cada uma uma vez.** Era 10 por atividade de trilha,
somado também na lição refeita, e a vereda não rendia nada. Hoje ele é
derivado das vitórias já gravadas em `activity_events` (`lib/xp.ts`): lição de
trilha 15, laboratório 30, prova final 60, trilha concluída 150; teoria de
vereda 1, laboratório de vereda 2, vereda concluída 4. As trilhas ficam com pelo
menos três quartos do XP total, e `xp.test.ts` confere — a vereda entrou no XP,
e continua sendo bônus. A vitória conta na data da primeira vez: refazer não
traz a lição para a semana do ranking. `enrollments.xp` e `xp_events` deixaram
de ser escritos e lidos.

A conta existe duas vezes: aqui, para o painel (`useXp`), e dentro do
`leaderboard`, no Postgres — **dentro**, e não numa função à parte, pelo motivo
da ofensiva: uma função solta com `security definer` responderia o XP de quem
desmarcou o ranking. `xp.test.ts` lê o SQL publicado e compara valores, chaves,
limiar e lista de eventos.

**A escada Sem erro conta a teoria de vereda feita sem errar.** O evento
`vereda_teoria` passou a gravar a nota, e a teoria já vencida refeita com nota
cheia grava `vereda_teoria_perfeita`: sem ele, quem venceu com 80% nunca
alcançaria o topo da escada, e a Faixa não fecharia para quem fez tudo certo
depois.

**A estante mostra o topo de cada família, e a escada abre no clique.** Com
treze escadas, quem está adiantado tem dezenas de insígnias, e despejar todas
daria noventa e uma numa tela — o muro que os trinta e dois cartões de vereda
já foram uma vez. Na escada aberta o degrau por vencer aparece em contorno
**com a forma da classe dele**, e não como silhueta genérica: ver que o
próximo é um pentágono é o que o degrau por vencer tem a dizer.

**O catálogo em TypeScript e o banco são conferidos tupla a tupla.** O `tier`
de `insignias.ts` **nunca era lido** — a tela lê o do banco —, então os dois
divergiram em silêncio por meses: `primeira_licao` era `theory` aqui e
`footprints` na migration; `licoes_5` era `theory` aqui e `layers` lá. A trava
antiga só conferia que o **código** existia nos dois lados.
`insignias.test.ts` passou a comparar ícone e classe também.

**Apagar linha de `badges` tira insígnia da estante de alguém, e não avisa.**
`user_badges.badge_id` é `REFERENCES badges(id) ON DELETE CASCADE`: o DELETE no
catálogo leva junto toda conquista pendurada nele, sem erro e sem sinal — a
pessoa abre o perfil com uma insígnia a menos e nada explica.

Apagar é legítimo quando a insígnia foi renomeada ou dividida, que foi o caso
de `mini_html` (a vereda de HTML de quando ela se chamava mini-trilha) e
`lab_image_lab` (o laboratório de imagens antes de virar dois). O que não é
legítimo é apagar **sem antes dar a de hoje a quem tem a de ontem**, com o
`awarded_at` original — reescrever a data faria o perfil dizer que a pessoa
conquistou hoje o que conquistou no ano passado.

A exceção é quando não há a de hoje e o dono da plataforma decide apagar a
conquista junto, que foi o caso da edição antiga. A migration declara isso numa
linha, `aposentadas sem herdeira: a, b`, e `migrations.test.ts` confere que ela
nomeia **exatamente** os códigos que o DELETE apaga: uma declaração genérica
viraria a porta por onde o próximo DELETE passaria sem ninguém decidir nada.

O destino de cada uma não foi escolha nova: `veredasConcluidas` já lê os
eventos de mini-trilha, e `LABORATORIO_DO_EVENTO` já traduz
`image_lab_completed` para `image_compress`. A migration só alcança quem não
voltou desde a mudança — `evaluateBadges` roda quando a pessoa faz alguma
coisa, e quem parou antes nunca foi reavaliado.

**O que a vereda rende não contava em escada nenhuma.** As escadas de Lições e
de Módulos se alimentam de duas coisas que a vereda não tem: `lesson_attempts`,
que só a lição de trilha escreve, e requisito cumprido, que ela não guarda de
propósito. O efeito era que catorze lições de vereda vencidas somavam **zero**
em toda escada menos a de Veredas — quem percorresse três veredas inteiras e
nenhuma trilha via a estante dizer que não tinha estudado. É a família do
"número guardado não responde por hoje": o contador mostra um número plausível,
que é o que se espera de um contador funcionando.

Contar o que a vereda tem não desfaz a decisão de ela não virar uma
`Specialty`. Requisito oficial ela continua não tendo, e inventar um a puxaria
para dentro do percentual e do XP, que é o contrário de bônus. O que ela tem
são lições a vencer e módulos a fechar, e é exatamente isso que essas escadas
contam.

**E a de Requisitos também, porque a trilha já a conta assim.** Lá, passar numa
lição grava o `requirement_progress` dos códigos que ela cita: a mesma lição
anda na escada de Lições **e** na de Requisitos. Deixar a vereda fora da
segunda não seria neutralidade, seria dar à lição dela metade do valor da lição
de trilha — pela falta de um código oficial que ela não vai ter. Quem responde
é a lição, que é a unidade que a vereda pede que se demonstre.

São dois nomes para o mesmo número hoje, e mesmo assim `requisitos` é campo
separado em `ConquistasNasVeredas`: somar `licoes` nas duas escadas lá dentro
do resumo esconderia a escolha numa linha com cara de erro de digitação. O
número alimenta uma escada só — `escadasDeInsignia` é o único leitor —, e não
entra em percentual nenhum.

`conquistasNasVeredas` mora em `lib/veredas.ts`, com as outras regras puras, e
não dentro de `montarResumo`: o resumo fala com o banco, e conta escondida lá
dentro só se testaria subindo um. Ela lê os mesmos eventos que o resumo já
buscou — nenhuma consulta nova, nenhum campo novo —, e o histórico de quem
percorreu vereda antes disto entra junto, porque os eventos sempre estiveram lá.

Duas guardas. Módulo sem lição nenhuma não conta, que é o "zero de zero é tudo"
de novo, agora premiando módulo que ninguém percorreu; e o registro de vereda é
**parâmetro** com o de verdade por padrão, porque hoje vereda anunciada vem com
a lista de módulos vazia e não com módulo vazio dentro — sem o parâmetro, a
guarda seria código que ninguém nunca leu e a trava passaria sem conferir nada.

E há um buraco entre a conta e a soma que é calado dos dois lados: campo novo
aqui vale zero na estante de todo mundo sem nada reprovar, porque toda trava
deste arquivo continua verde conferindo a conta, que está certa. A trava lê a
fonte de `montarResumo` e cobra **cada** campo do retorno — tirados do próprio
retorno, e não de uma lista escrita à mão, que é o que deixou de conferir a
AP043 e a AP044 no dia em que elas abriram.

**O mural mostrava "Vereda teoria".** Os eventos de vereda não tinham frase, e
caíam na saída de último recurso: o `event_type` cru com os sublinhados
trocados por espaço. Catorze lições viravam catorze linhas iguais, sem dizer de
qual vereda nem de qual lição, ao lado de "AP041 · Laboratório concluído:
Mexendo em pastas e arquivos" no mesmo mural, para a mesma pessoa.

Tudo o que a frase precisa já estava gravado: o **id** da vereda e o **id** da
lição. O nome de campo antigo também é lido — quando a vereda se chamava
mini-trilha o id dela ia em `trilha` —, pela regra de sempre: uma decisão nossa
não se cobra de quem já andou.

E a trava que cobra isso não procura a palavra "vereda" na frase, porque as
frases certas também a têm: ela compara com o que a saída de último recurso
produziria. Evento de vereda novo sem frase reprova ali.
