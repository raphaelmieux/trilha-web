# Contas, nuvem e correio: CC-ES005 a CC-ES007

O correio, o cofre e a conta, a nuvem, a agenda e a sala de reunião.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A janela do correio saiu antes da cópia, e a da AP034 não é uma janela.**
A CC-ES005 precisa de uma segunda caixa de correio — o requisito 5 manda
analisar três mensagens fraudulentas —, então `correio.tsx` saiu de
`CorreioLab.tsx` pelo motivo escrito em `word.tsx`, `excel.tsx`, `explorer.tsx`
e `leitorDePdf.tsx`: extrair **antes** de a cópia existir.

O laboratório de correio da AP034 ficou de fora por um tempo, como cartão da
plataforma que não imitava programa nenhum. Depois entrou: ver logo abaixo.

**Os quatro correios são uma caixa de entrada só, e ela é um correio de
verdade.** A janela tinha as peças e não tinha memória: a mensagem aberta
continuava igual à que ninguém abriu, não havia barra em cima da lista, não
havia como escolher várias, a estrela só avisava que não fazia parte do
exercício, e o MailLab da AP034 nem janela era — eram três cartões da
plataforma. Quem saía dali não reconhecia o correio do clube. Nada disso
estourava: as lições fechavam, e o que faltava era o programa.

Hoje a AP034, a AP044, a CC-ES005 e a CC-ES007 abrem a mesma caixa, e ela tem
o que todo correio de navegador tem: a não lida em negrito e contada na
lateral, a caixinha de cima com o menu de critérios, a barra que troca pelos
comandos da escolha quando há escolha, a estrela e a pasta Com estrela, o
Spam, a data na ponta da linha (a hora, se foi hoje), as ações que aparecem
ao passar o ponteiro, a mensagem com o círculo de quem mandou, o "para mim"
que abre os detalhes do envio, as setas para a vizinha com "2 de 5", os
anexos em cartão, Responder e Encaminhar embaixo, a janelinha que minimiza e
maximiza, o aviso com Desfazer e os atalhos de uma letra.

São três arquivos, e cada um tem um papel. `correio.tsx` desenha as peças e
só exporta componentes. `caixaDoCorreio.ts` guarda as regras puras e a
memória de cada mensagem — lida, estrela, escolhida, pasta. `caixaDeEntrada.tsx`
liga as duas: o que abrir faz com a lida, o que a caixinha escolhe, para onde
o `j` leva, o que volta com o Desfazer. São quarenta decisões pequenas, e
quatro laboratórios tomando cada uma do seu jeito dariam quatro correios. O
gancho do teclado e o do aviso moram em `comportamentoDoCorreio.ts`.

O laboratório entrega as mensagens já com a pasta em que estão, porque é o
exercício que sabe onde ela está: a AP044 guarda o arquivamento, a CC-ES007
guarda a pasta e a lida no contexto, a CC-ES005 e a AP034 guardam na memória
do correio. E `aoMover` é a única porta por onde uma mensagem muda de pasta,
que é por onde o laboratório decide as consequências. Quatro decisões erram
calado se invertidas:

- **a lida pode vir de fora** (`controle`): na CC-ES007 ela é do contexto, e
  arquivar a marca. Uma segunda cópia na memória do correio divergiria no
  primeiro clique;
- **nos dois laboratórios de golpe, denunciar spam é dar o veredito.** O
  "É golpe" do painel e o botão da barra levam a mensagem ao Spam; o "É
  verdadeira" a tira de lá. A pasta e o veredito discordando seria a pior
  lição possível sobre o que o Spam é. E o Desfazer devolve os dois juntos;
- **abrir não é ler, para a tarefa.** O MailLab registra a abertura à parte
  da marca de lida: marcar como não lida de novo, que é gesto de todo dia, não
  pode desfazer o "leu as cinco";
- **os atalhos nunca valem dentro de campo de texto**: o `e` de quem escreve
  "enviei" arquivaria a mensagem aberta.

Enviar continua sem Desfazer, de propósito: a lição da AP044 é que o que sai
não volta. Arquivar a mensagem aberta volta sozinho à lista, como no correio
de verdade. E o aviso fica no meio, embaixo, e não no canto esquerdo onde o
correio o põe: ali mora a cápsula de volta da moldura, numa camada acima, que
o cobriria inteiro.

Um tropeço do caminho: o MailLab nasceu com classes `ml-`, e esse é também o
prefixo do `ml-auto` do Tailwind. `classesDoPrograma.test.ts` passou a ler
`ml-` como prefixo de programa e acusou dez telas que usam `ml-auto`. É o caso
do `pl-` da planilha, e o MailLab trocou para `cm-`.

**A mensagem mostra o endereço inteiro, e é premissa da lição seguinte.** O
primeiro indício de uma mensagem fraudulenta é o domínio de quem a mandou —
"Banco do Brasil" escrevendo de `bancodobrasil-verificacao.com`. Um correio
que mostrasse só o nome de exibição apagaria esse indício da tela, e o
requisito 5 passaria a pedir que se apontasse o que não está à vista.
`correio.test.tsx` cobra.

**E a lateral deita no celular, que é comportamento novo.** Ela era uma coluna
de 190px ao lado da lista, e no celular isso deixava a mensagem sem largura
nenhuma — ler a mensagem é justamente o que a lição seguinte pede. Vira uma
fileira de 50px no alto, com as quatro pastas no lugar: reduzir a tela nunca
reduz o que dá para fazer nela. A trava confere que a regra não esconde pasta
nenhuma, e não só que ela existe.

**A CC-ES005 é a primeira vereda com três programas, e por isso o `tipo` é um
só.** Cofre de senhas, página de configurações da conta e correio. Um `tipo`
por programa daria três variantes quase iguais em `veredas.ts`, e o que muda
entre elas não é o que a lição **é** — é em qual janela ela abre, e isso já
está escrito em `LICOES_DA_CC_ES005`. Então o campo é `licao`, e é ele que diz
as duas coisas: de que estado se parte e qual programa abre. O componente
despacha por `switch` exaustivo com `never` no `default`.

O registro mora **fora do teste**, como o de planilha e o de PDF: quem o lê é
a tela, que monta a lição, **e** a trava, que confere que nenhuma meta abre
verde. Escrito só na trava, a tela repetiria a escolha e as duas divergiriam
na primeira lição nova, com a trava continuando verde conferindo uma lição
que a tela não abre.

**Reutilizar senha não é "quatro vezes pior".** O requisito 3 manda comparar
repetir a senha com usar uma senha curta num serviço só, e a assimetria é a
lição inteira: a curta depende de alguém escolher **você**; a repetida depende
de alguém escolher **qualquer um** dos serviços em que ela está. `cairiamJunto`
responde a metade que nenhuma entrada do cofre mostra sozinha — quem vazou foi
um serviço, e quem cai são todos os que repetem aquela senha, nenhum deles
atacado e nenhum deles com defeito.

E senha de lista é frágil por mais classes que tenha, antes de qualquer conta:
`Senha@123` tem as quatro, doze caracteres, e passa em qualquer cadastro.
Ninguém a adivinha — alguém a tenta. No resto quem manda é o comprimento, e
não a classe.

**De quem é a conta se declara, e não se adivinha pelo endereço.** Adivinhar
exigiria uma lista de nomes de gente, e erraria nos dois sentidos:
`tesouraria.pioneiros` parece nome de pessoa e é do clube. É a mesma decisão
da `tabela` declarada na planilha.

E as duas contas do requisito 7 **não se substituem**, que é o par inteiro:
conta no nome de uma pessoa que duas pessoas abrem continua morrendo com o
endereço dela, porque é para lá que vai a recuperação; conta do clube que só
uma pessoa abre continua se perdendo no dia em que essa pessoa some. Corrigir
uma e declarar o cofre resolvido é o que o par existe para não deixar
acontecer, e há trava para cada sentido.

**Tirar o acesso de quem saiu não apaga a senha da memória dela.** É a meta
silenciosa do módulo 8, e a mais fácil de escrever errado: o cofre passa a
dizer que a pessoa não tem acesso, ela continua entrando em tudo, e as duas
telas concordam. Saber **quais** senhas ela chegou a usar exige o cofre de
quando a lição abriu — é a mesma razão de a CC-ES001 carregar o disco de agora
e o de quando abriu.

**Ligar as duas etapas é um clique; ficar com a conta não é.** `ativa` e
`codigosGuardados` são campos separados de propósito. O serviço mostra os
códigos de reserva uma vez, fechar a caixa sem baixá-los é um clique, a tela
continua escrita "ativada", e a conta se perde no dia em que o telefone se
perder. É "zero link não é zero link quebrado" aplicado à caixa de duas etapas,
e a caixa **fecha sem guardar** de propósito: uma que só fechasse depois de
baixar apagaria o gesto que a lição existe para mostrar.

Os três métodos existem porque um programa tem todos os comandos, e cada um
traz **o que ele não cobre** escrito ao lado. Um método sem esse lado seria a
plataforma recomendando dentro do programa imitado, e a escolha do requisito
4.2 deixaria de ser da pessoa.

**O que se lê de um aplicativo autorizado é o último uso, e não um `emUso`.**
Um campo booleano seria a resposta impressa na tela: o desbravador leria "em
uso" e revogaria o resto sem ter olhado nada, que é o contrário de *revisar*.
E revogar todos é mais rápido e quebra a inscrição do acampamento, que passa
pelo aplicativo dos formulários — quem o desligou não vai desconfiar dele
quando as inscrições pararem de chegar.

**Meta de preservação abre verde, e por isso vira condição.** "Sem tirar o que
o clube usa" e "sem sumir da busca" são verdadeiras no segundo zero, e como
item próprio da lista ensinariam a não ler a lista. `metasDaCcEs005.test.ts`
reprovou as duas na primeira execução. Elas viajam como conjunção de cada meta
que revoga ou que fecha — a decisão de "sem alterar uma palavra do texto" na
CC-ES002 —, e aí "Deixar tudo privado" deixa as **duas** metas de privacidade
vermelhas, e não uma terceira que a pessoa leria como detalhe à parte.

**Consulta de vazamento que não acha nada não é atestado.** Ela responde sobre
as listas públicas que consultou, e o programa diz isso em vez de escrever
"você está seguro" — é o erro mais fácil de ensinar aqui. O que dá para onde ir
ao requisito 4.4 é `vazamentosQueAindaValem`: vazamento de 2022 cuja senha já
foi trocada é história, vazamento de abril cuja senha nunca mudou é a conta
aberta agora. A comparação é de mês, e as duas datas são `AAAA-MM` porque dia
e hora seriam precisão que a lista pública não tem.

**A ordem do requisito 6 custa, e a simulação deixa isso acontecer.** Encerrar
as sessões antes de trocar a senha põe para fora alguém que **ainda sabe a
senha**: ele volta no minuto seguinte, e o que se perdeu foi o celular de quem
trabalha no clube. Uma simulação que o mantivesse fora depois de um clique
ensinaria que a ordem dá na mesma, que é o que o requisito existe para
desmentir.

E `portasAbertas` nomeia as três que a senha nova **não** fecha — a recuperação
que ele trocou para o endereço dele, o crachá de aplicativo que é separado da
senha, e a regra de encaminhamento, que nem precisa que ele volte: a conta
manda tudo sozinha, todo dia, e a caixa de entrada continua exatamente igual.
Cada uma sobrevive ao fechamento das outras, e isso é testado nas três
direções.

**Os indícios de uma mensagem se comparam por conjunto igual, e não por
conjunto que contém.** Exigir só que os verdadeiros estejam marcados deixaria
"marque todos os sete em todas" passar com louvor. E há **mensagem verdadeira**
na caixa, pela mesma razão do Aceitar Todas: sem ela, "denuncie tudo" é a
resposta certa, e o que a lição ensina é desconfiar de toda mensagem — que é
inútil, porque ninguém vive assim e todo mundo volta a clicar em tudo na semana
seguinte.

As duas verdadeiras derrubam as duas regras erradas que alguém aprenderia
depressa: a da secretária **tem prazo** e não é golpe, porque o indício é a
ameaça junto do prazo; a do provedor **tem link** e não é golpe, porque o
indício é o link cujo texto discorda do destino. E o destino de verdade aparece
na barra de baixo ao apontar, como no navegador — escrevê-lo ao lado do link
poria na nossa tela a resposta que o programa imitado já dá na dele.

**Toda mensagem pede um veredito, e são dois botões e não um que alterna.** A
trava que clica achou isto: sem um gesto para "li e é verdadeira", a mensagem
honesta ficava sem análise nenhuma, e não ter opinião era indistinguível de
nunca ter aberto a mensagem — quem fizesse exatamente o que a lição pede não
conseguia fechá-la.

**O gerador entregava a mesma senha duas vezes.** Ele sorteava ao montar e
guardava o valor, então usar a senha gerada em duas contas punha a **mesma**
senha nas duas: o cofre da plataforma cometendo exatamente a reutilização que
a lição existe para desfazer, com o medidor dizendo "forte" nas duas. Um
gerenciador de verdade sorteia outra assim que a anterior é usada.

**A regra do botão desligado vem depois da do principal, e não antes.** Mesma
especificidade, então escrita primeiro ela perde: o botão principal desligado
saía azul e branco, com cara de clicável, e clicar não fazia nada — que é o que
ensina a desconfiar do programa. Estava nas **duas** janelas novas. É a mesma
ordem que o diálogo do celular precisou na CC-ES001 e na CC-ES004, e errá-la
não estoura nada; a trava lê a **ordem** na folha, e uma segunda cobra que o
desligado troque o fundo, porque um retângulo azul continua parecendo botão por
mais clara que fique a palavra dentro dele.

**E a crase dentro de comentário de template de CSS fechou a string pela
quinta vez**, no primeiro arquivo escrito no dia. Está escrito acima, aconteceu
de novo, e o `tsc` pegou — como sempre pega.

**A alternativa certa era a mais comprida em 79% das questões.** Não foi
descuido pontual: é um hábito de escrita, o de pôr o porquê dentro da
alternativa certa enquanto as erradas ficam secas. Quem nunca estudou passaria
escolhendo a mais longa, que é exatamente a estratégia que
`qualidade.test.ts` existe para reprovar — e ele reprovou. O porquê já tem
lugar próprio, o campo `explanation`, e a certa voltou a ser uma afirmação
curta: 79% viraram 4,7%.

**A CC-ES006 é um programa em duas telas, e por isso o `tipo` é um só.** A
lista de arquivos da nuvem e o editor de documento são duas telas do mesmo
serviço, como a tela inicial e o documento são duas telas do leitor de PDF — e
quase toda lição começa numa e termina na outra. Dois tipos diriam que são
dois programas, e a lição teria de escolher entre eles. O campo é `licao`,
como na CC-ES005, e um `Record` sobre a união faz a décima não compilar até
alguém dizer de que estado ela parte e que arquivo ela abre.

**O documento não nasce aqui.** É o `Doc` da CC-ES002, com os trechos, as
marcas de revisão por autor e os comentários com resposta e resolução — e o
papel continua sendo desenhado por `FolhaDoWord`. Não é economia: é a razão de
o requisito 1 pedir aquela vereda antes desta. O modo de sugestão do editor de
navegador **é** a marca de revisão do Word vista de outro ângulo, e os
comentários são os mesmos comentários. O que muda entre os dois programas é a
**casca**: o Word tem barra de título, faixa e guias; o editor de navegador
tem o nome do arquivo em cima, um menu de palavras e as bolhas de quem está
junto.

**E a folha passou a aceitar digitação, em `word.tsx`.** Os laboratórios da
CC-ES002 formatam, e nunca escrevem; esta vereda escreve. `aoEscreverNoParagrafo`
entra pela presença do setter, então aqueles quatro laboratórios não mudam —
e entra **na janela compartilhada**, e não numa segunda folha ao lado, pela
razão de `word.tsx` existir. Só parágrafo simples a aceita: digitar por cima
de um campo apagaria a diferença entre o número calculado e o digitado, e por
cima de uma marca de revisão desfaria calado a proposta de outra pessoa.

**A primeira vereda a abrir com duas exigências.** CC-ES002 e CC-ES005, e está
escrito no requisito 1. A lista já existia — as de escritório anunciadas
declaram duas e até três —, e esta é a primeira em que ela vale para alguém:
guardar só a primeira abriria a vereda para quem não fez a outra, e
`veredasQueFaltamAntes` nomeia as duas em vez de mandar a pessoa concluir uma
e voltar para descobrir que falta outra.

**A permissão da pasta alcança o que está dentro, e vence a do arquivo.**
`papelDe` toma o mais permissivo entre o que o arquivo dá e o que cada pasta
acima dele dá. O efeito é o que ninguém espera: pôr um arquivo restrito dentro
de uma pasta compartilhada com o clube **não o restringe** — ele continua com
o "só você" escrito na caixa dele, e todo mundo o abre. É a ficha médica das
crianças, e o conserto é **mover**: tirar o nome de cada pessoa da caixa do
arquivo não tira nada, porque não há nome nenhum lá.

**E a janela não pode contar isso.** A lista nunca escreve o papel de ninguém,
nem como texto para leitor de tela — resolveria o requisito 5 numa palavra, e
só para uma parte das pessoas. O selo "Compartilhado" lê o acesso **próprio**,
e não o efetivo: lido do efetivo, ele marcaria a ficha médica e diria em uma
sílaba o que a lição manda descobrir. E quem herda pela pasta aparece
**recolhido**, como a nuvem de verdade faz — expandido poria a resposta na
nossa tela, escondido faria o programa mentir. Recolhido, ninguém abre, que é
por que o arquivo fica aberto sem ninguém saber.

**Dar permissão de editar não é dar a conta.** O arquivo mora na conta do
dono, e some com ela — por mais gente que tenha acesso. Transferir a
propriedade é gesto separado, e mora **dentro** do seletor de papel, que é
onde a nuvem o esconde: é por isso que o requisito 4.6 existe como
demonstração. E transferir não é perder: quem entrega continua editor, senão
ninguém transferiria nunca e o clube ficaria com tudo na conta de uma pessoa.

**Restaurar uma versão não apaga as mais novas: acrescenta uma.** É a metade
do requisito 4.5 que decide se alguém usa o recurso — quem acha que restaurar
destrói o que veio depois nunca restaura, e refaz o trabalho à mão. O painel
**escreve** isso, e um painel sem essa linha funciona perfeitamente e ensina o
medo. E o histórico nomeia quem **escreveu**, nunca quem leu: um histórico que
contasse leitura deixaria "produzimos juntos" verdadeiro para quem só abriu, e
para quem colou o texto das outras duas.

**O conflito é do arquivo sincronizado, e a cópia vai para a lixeira.** No
navegador não há conflito: as duas edições entram e nada precisa ser
resolvido. O conflito nasce na pasta que sincroniza com o computador, quando a
internet de alguém volta — e a nuvem guarda as duas, com a segunda virando um
arquivo ao lado. O trabalho não se perde por ser sobrescrito: se perde por
ficar num arquivo que ninguém abre, na mesma pasta, com nome quase igual.

Resolver pede as duas metades, e a cópia vai para a **lixeira** em vez de
deixar de existir. Apagá-la de verdade deixaria a nuvem igualzinha à de quem
nunca teve conflito nenhum, e aí "não há cópia em conflito na pasta" seria
verdade no segundo zero: a meta abriria verde.

**A meta que apagava a própria prova.** "Provocar o conflito" lia
`copiasEmConflito`, e a meta duas linhas abaixo manda tirar a cópia da pasta —
quem fizesse tudo certo via a primeira tarefa ficar vermelha de novo no fim,
com uma lista que nunca fecha. É o defeito que a CC-ES004 teve na lição de
assinar, e desta vez a trava o achou antes de alguém clicar. "Propor em modo
de Sugestão" tinha a mesma forma, e lê a descoberta — que não sai de graça: ela
só é gravada quando o que se digita vira marca em vez de virar texto.

**As metas de preservação são condição, e não item da lista.** O link deixado
restrito, a pasta do clube deixada compartilhada, nenhuma cópia solta na mão
do Ronaldo — as três são verdadeiras antes de alguém fazer qualquer coisa, e
como item ensinariam a não ler a lista. Cada uma viaja conjugada com a meta que
de fato pede um gesto, de modo que o caminho rápido e errado deixa **aquela**
meta vermelha.

**Enter leva o cursor junto.** `paragrafoDepoisDe` devolve o id do parágrafo
novo, e o editor o seleciona. Sem isso aparece uma linha em branco e o que se
digita continua entrando na linha de cima: a tecla parece quebrada e nada
estoura. Foi a trava que clica quem achou, junto com "Mover para a lixeira"
travado por propriedade — a cópia em conflito é do dono do **original**, e não
de quem a provocou, então o único gesto que o requisito 6 pede vinha
desligado.

**E as outras pessoas escrevem depois da sua primeira edição, e não num
relógio.** Um temporizador faria a lição depender de esperar, e uma trava que
clica nunca saberia quanto. Além disso, o que o requisito 4.2 manda ver é que
as duas edições entram sem uma esperar a outra — o que só se vê quando a sua
já está lá. Cada consequência acontece uma vez: uma linha da Marta por tecla
seria um documento que ninguém lê.

**O contador de folhas media 2,64:1, desde a CC-ES002.** `#A19F9D` é o cinza
do Word, e ele funciona lá porque a interface inteira daquele programa é
clara; aqui ele pousa numa mesa mais escura, a 9px, e é a única legenda que a
folha tem. Hoje é `#706E6C`, a 5,08:1. E as bolhas de presença desenhavam
"Você" duas vezes, porque você costuma estar na lista de acesso **e** ser quem
abriu — duas bolhas iguais dizem que há duas pessoas com o seu nome dentro do
documento, numa lição cujo assunto é quem está ali.

**A correta mais comprida se mede na vereda, e não no corpus.** A trava de
`qualidade.test.ts` soma todas as lições de todas as trilhas e veredas, e
sessenta e uma questões novas se diluem em mil e quinhentas: a CC-ES006 abriu
com 18% das questões entregando a resposta pelo tamanho — a pior com sessenta
e quatro caracteres de vantagem — e a trava passou. Ela está certa sobre o
corpus e não diz nada sobre o arquivo novo. Medir o arquivo sozinho, antes de
abrir, é o que pega isso; 18% viraram 8,2%.

E medir à mão, quando alguém lembra, é o que esta casa converte em trava:
`qualidade.test.ts` passou a medir **cada vereda sozinha**, com a lista saindo
de `veredasComConteudo()`. A conta é a da **vantagem visível** — a correta ser
mais de doze caracteres mais longa que todas as outras —, e não a de "é a mais
comprida": ganhar por um caractere é ruído de redação, e num arquivo de
quarenta questões o ruído sozinho põe metade delas do lado da correta sem que
ninguém consiga ver isso de relance.

Ela reprovou **uma** vereda na primeira execução, e reprovou com razão: a
CC-ES004 estava em 43%, com dezoito questões em que a correta se lia de longe —
a pior com sessenta e três caracteres de vantagem. As outras treze passaram, a
pior delas em 21%. O conserto é sempre o mesmo: a correta volta a ser uma
afirmação curta e o porquê vai para o `explanation`, que é o lugar dele.

**A CC-ES007 mede a decisão, e a AP044 media o gesto.** A trilha já tem um
laboratório de correio, e ele cobra pôr a lista grande no Cco, anexar,
assinar, arquivar. Os requisitos 3 e 4.2 desta vereda pedem outra coisa, com
todas as letras: "explicar quando se deve usar", "justificando a escolha".

A diferença aparece em cada peça. O Cco tem um lado em que ele é a escolha
**errada** — os quatro da direção precisam responder uns aos outros, e
esconder qualquer um deles tira dele a conversa; quem responde a todos de
dentro do Cco entrega que estava ali. E a conta não é "o campo está
preenchido": é quantos endereços cada quem-recebe consegue ler. Uma família no
Cco e cinquenta e uma no Para tem o campo cheio e entregou tudo.

**Lista de distribuição não é privacidade, e as duas se confundem porque as
duas encurtam a digitação.** A lista é um apelido: na entrega ela abre nos
endereços de todo mundo, e quem acha que mandou "para a lista" acha que não
mostrou nada.

**E ela envelhece em dois sentidos.** O Daniel saiu em fevereiro e continua
nela; a Helena entrou em março e não está. Esquecer de tirar manda a conversa
interna da unidade para quem não está mais nela; esquecer de pôr deixa alguém
de fora de tudo. Nenhum dos dois volta com erro, e uma lista errada de um jeito
só deixaria metade do requisito 4.4 sem o que exercitar.

**O assunto e o pedido são duas contas cada, e o prazo mora na frase do
pedido.** "Reunião do ônibus" nomeia a matéria e continua sendo o assunto que
um clube semanal não distingue; "Confirmação para quarta" não é vago e não diz
do que trata. É o molde e a data da CC-ES001, duas vezes.

E medir o prazo no corpo inteiro engana: quase toda mensagem de clube cita uma
data — a do acampamento, a da reunião —, então "a saída é dia 3 de julho"
passaria por prazo numa mensagem que não pede nada a ninguém. `pedidoComPrazo`
procura as duas coisas na **mesma frase**. As duas contas soltas continuam
existindo porque elas nomeiam erros diferentes, e é isso que a lição ensina.

**Arquivar e excluir só se separam pela busca.** Ela lê o arquivado e não lê a
lixeira, como em todo provedor. Sem essa assimetria as duas são a mesma coisa
com dois nomes — e é por acreditar que tirar da entrada é perder que alguém
passa três anos com quatro mil mensagens nela. E o que decide o que fica na
entrada não é um campo `pedeAcao` na mensagem: isso seria a resposta impressa
na tela, que é a decisão do `emUso` que a CC-ES005 recusou. Quem sabe é a
meta, e `metasDaCcEs007.test.ts` cobra que as duas listas juntas cubram a caixa
inteira — mensagem nova sem classificação reprova ali, como em
`ofensiva.test.ts`.

**A resposta automática tem três guardas, e duas ninguém liga.** Sem `ate` ela
responde em março que você está de férias. Com `soParaContatos` desligado ela
responde a quem atirou no escuro — e responder confirma que o endereço existe
e que tem gente lendo, que é o que quem atirou queria saber. E
`dizComQuemFalar` é a metade que a torna útil: sem ela, a resposta informa que
não vai haver resposta e nada mais.

É o requisito 4.5 encostando na CC-ES005, que é a vereda exigida aqui: a
resposta de ausência é a única mensagem que se escreve para **quem quer que
escreva**, e dizer que a família inteira está viajando de 10 a 25 é dizer isso
a todo mundo.

**O fuso se diz pelo nome, e o que o torna concreto é Rio Branco ser do mesmo
país.** Ninguém desconfia do fuso quando a reunião é com gente do Brasil.
Combinar 15h com quem está lá e criar o evento no fuso de Brasília o põe às
13h — na agenda dele, sem erro nenhum, com os dois convites certos e as duas
agendas concordando. A conta sai do `Intl` com o nome IANA, e `instanteDe`
corrige duas vezes: a segunda passada é para a virada do horário de verão,
onde o deslocamento do palpite e o do instante de verdade são diferentes.

**E escrever "15h, horário do Acre" na descrição não põe nada no campo.** A
descrição fica certa, o campo fica errado, e quem lê confia no calendário — que
é o que o calendário existe para ser. É o "Figura 1" digitado da CC-ES002, com
outro assunto.

**"Aguardando" cobre duas situações e uma delas nunca muda.** Um convite
mandado para um endereço errado espera para sempre, e na tela isso é
exatamente o que se vê de quem recebeu e não decidiu. É por isso que o
requisito 5.2 diz *acompanhar as confirmações* e não *enviar os convites*, e
por isso `trocarConvidado` põe o endereço novo como **aguardando**: quem acabou
de receber ainda não respondeu.

**Cancelar um sábado e cancelar o ano são dois itens da mesma caixa em letra
miúda.** "Todos os eventos" apaga a série e não pergunta de novo, e o que sumiu
sumiu da agenda de todo mundo ao mesmo tempo. "Este e os seguintes" não pode
reescrever o passado: mudar o horário a partir de agosto não toca em junho.

E série sem fim declarado é infinita de verdade — é o que o calendário oferece
por padrão, e é o que põe a reunião de sábado do clube em 2075.

**Os quatro níveis de calendário não são quatro graus de confiança.**
`livre-ocupado` é para quem precisa marcar hora com você e não tem nada que ver
com o que você faz; `gerenciar` é o único que se propaga. Cada um traz escrito
o que **não** deixa fazer, como os métodos de duas etapas da CC-ES005 — sem
esse lado, a fileira é quatro palavras parecidas e a escolha vira "clicar na
primeira".

O atalho errado é dar "fazer alterações" a todo mundo: resolve a reclamação de
que ninguém consegue marcar nada e põe o acampamento ao alcance de trinta
pessoas. Ninguém apaga de propósito — apaga arrastando.

**E o calendário público leva a descrição de cada evento junto**, para qualquer
pessoa e para os buscadores. A descrição é onde se escreve o telefone de quem
abre o salão.

**A grade de disponibilidade responde sobre as agendas que ela conseguiu
consultar.** Quem não compartilhou aparece **sem informação** — hachurado, e
nunca branco: livre e desconhecido cabem no mesmo espaço em branco, e é aí que
o requisito 5.5 acontece. Tratar "sem acesso" como ocupado esvaziaria a grade e
ensinaria que não dá para marcar nada; devolver "livre" seria o programa
afirmando o que não tem como saber. O rótulo lido em voz alta diz a mesma
coisa: um que dissesse "livre" resolveria o requisito numa palavra, e
resolveria errado, e só para uma parte das pessoas.

A primeira janela que a grade oferece é justamente a que o Tio Márcio não pode,
para a lição não ser "clique no primeiro buraco". E ele trabalha até as
**quatro**, e não até as seis, para que as duas contas da meta tenham caso: com
o corte às dezoito, nenhum horário servia a ele e atropelava alguém visível ao
mesmo tempo, e a conta de atropelar seria código que nenhum teste exercita.

**Conduzir uma reunião quer dizer que as três coisas que dão errado podem dar
errado.** A fala carrega o estado do microfone do instante em que saiu, então
abri-lo depois não faz ninguém ouvir o que já foi dito — uma simulação que
bloqueasse a tentativa ensinaria que o programa avisa a tempo, que é o
contrário do que acontece. A tela inteira entrega a notificação que chega por
cima; a janela continua mostrando a janela depois que você foi olhar outra
coisa. E só a guia leva som, e só com a caixa marcada: pela janela do navegador
o vídeo chega mudo.

A mensagem que chega no meio da reunião é da tesouraria, sobre dinheiro de uma
família, e é de propósito **não** constrangedora: uma inventada para ser
vexatória ensinaria a rir, esta ensina que a tela inteira entrega o que estiver
lá.

**Duas metas que leem o estado de agora se excluem.** "Mostrou a planilha" e
"mostrou o vídeo" liam o que a sala está vendo, e só uma apresentação acontece
por vez: quem fizesse as duas ficava com uma lista que nunca fecha. É o defeito
da lição de assinar da CC-ES004, e desta vez apareceu escrevendo, e não
clicando. As duas contas são históricas, sobre `apresentacoes`.

E a escolha da tela inteira **fica no registro**: o que vazou vazou, do jeito
que uma mensagem enviada não volta. A meta não trava por causa dela — travar
deixaria a lição impossível de fechar —, ela mede a escolha: mostrar a planilha
pela tela inteira não fecha aquela tarefa nunca.

**A sala não guarda descobertas.** O que a pessoa viu é dela, e quem guarda é o
contexto da lição, que é o mesmo para os três programas. Um segundo campo em
`Reuniao` era segunda fonte para a mesma coisa, e as duas divergiram
imediatamente — a solução de referência anotava de um lado e a meta lia do
outro.

**O contexto da CC-ES007 é um só para três programas, e é o contrário da
CC-ES005.** Lá cada programa tinha o seu. Aqui a caixa, a agenda e a sala
viajam juntas porque o clube é um e as lições se atravessam: a reunião se
agenda no calendário, e quem não respondeu ao convite se cobra por mensagem.
Três contextos separados obrigariam cada lição a escolher um programa e ficar
nele, que não é como um clube trabalha.

E os gestos que atravessam moram onde o programa de verdade os põe: o
calendário escreve aos convidados, porque todo calendário tem esse envelope ao
lado da lista; a sala agenda no calendário, porque é o que o botão "Agendar" de
toda sala faz. Nenhum dos dois é a plataforma costurando dois programas.

**Meta que depende de um id que a tela nunca produz é impossível de fechar.**
`marcou-quando-todos-podem` exigia `id === 'conselheiros'`, e o calendário dá um
id novo a cada evento criado — como todo calendário. O motor fechava a lista e
a janela não. Ela procura pelo **dia** agora, que é a decisão que `regional` já
tinha tomado procurando pelo título. Quem achou foi a trava que clica: trava de
motor não é trava de tela.

**Dois botões com o mesmo nome, um atrás do diálogo, são ambíguos.** Escolher
"Este evento" e confirmar reabria a caixa em vez de confirmá-la, porque o
evento atrás dela também tem um botão "Excluir". Quem navega por teclado ou por
leitor de tela tem o mesmo problema, e o calendário de verdade confirma com OK.

**O cinza dos dias do mês vizinho media 2,53:1.** `#9AA0A6` é o cinza do
calendário de verdade, e num número de 12px que é a única coisa escrita na
célula ele some. E parece **certo**: dia de outro mês tem de sair apagado,
então ninguém estranha um apagado demais. É o contador de folhas da CC-ES002
outra vez, achado do mesmo jeito — no Chromium, porque o jsdom não calcula
contraste nenhum. Eles não são enfeite: é por eles que se lê que a semana
começa no dia 28 de junho.

**E a crase dentro de comentário de template de CSS fechou a string pela oitava
e pela nona vez**, as duas no mesmo dia, nos arquivos novos da CC-ES008 — e a
segunda custou como sempre custa: eu medi no navegador antes de rodar o `tsc`,
o servidor de desenvolvimento continuou servindo o módulo anterior, e a medida
era de um arquivo que não existia mais. Está escrito abaixo desde a quarta vez.

**E a crase dentro de comentário de template de CSS fechou a string pela sétima
vez** — e desta vez custou mais: eu medi no navegador **antes** de rodar o
`tsc`, então o servidor de desenvolvimento ainda servia o módulo anterior e a
medida era de um arquivo que não existia mais. Está escrito acima, e é
exatamente para isso: rode o `tsc` antes de medir qualquer coisa no navegador.

**A trava que mede o tamanho da alternativa certa precisa de um caso que só ela
reprove.** Duas mutações sobreviveram à primeira passada das metas, e nas duas
o que faltava era o caminho errado que distingue a conta: medir o vazamento por
"o Cco está preenchido" passava porque o meu caminho errado mandava com o Cco
vazio; e a conta de quem pode apagar o acampamento passava porque dar "fazer
alterações" a um conselheiro derruba também a conta dos conselheiros. Quem
recebe o acesso a mais tem de estar **fora** dos dois grupos que a meta já
confere.
