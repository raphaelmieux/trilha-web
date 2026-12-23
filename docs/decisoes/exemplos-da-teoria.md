# Os exemplos da teoria

As telas fotografadas do próprio laboratório, vereda por vereda, e o exemplo que não pode ser o gabarito.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**Vereda que ensina interface mostra a interface: o exemplo é a tela.** As
veredas de escritório e de design nasceram com exemplos em `'texto'` — um
quadro em fonte de máquina de escrever com "Inserir › Tabela › 3 colunas × 5
linhas", uma tabela desenhada com traços, uma seta entre "18h" e "19h". Era o
molde do W3Schools sem o que ele tem de bom, que é o exemplo **rodar**: quem
lia via um esboço de algoritmo repetindo o parágrafo de cima, e não via o
programa. Nada estoura — o quadro aparece, bem formatado, e não ensina nada.

Hoje o exemplo de um tópico de interface é uma sequência de `telas`: a janela
do **próprio laboratório**, fotografada passo a passo, com o botão a apertar
circulado e uma legenda dizendo o que mudou. `PassoAPasso` as desenha uma por
vez, sobrepostas na mesma célula, para trocar de passo não esperar download nem
pular a página. Exemplo que só resumia a explicação saiu, e o que ele tinha de
útil foi para a explicação; `exemplo` passou a ser opcional por isso.

Não é captura de programa comercial, e é decisão: a licença do repositório não
comporta arte de terceiros, e a tela que importa é a que a pessoa vai encontrar
no laboratório, com os mesmos botões nos mesmos lugares. E o documento
fotografado **nunca é o do exercício** — o programa do campori, a lista da
cantina, a ata da diretoria —, porque fotografar o gesto no arquivo da lição
seria pôr o gabarito na teoria.

As imagens se refazem por receita, e não à mão. `exemplos.html` é uma página
de bastidor que só existe no servidor de desenvolvimento: monta uma cena de
`src/exemplos/cenas.tsx` — um laboratório aberto com o arquivo de exemplo, que
ele recebe por `inicial` — e `NoBastidor` tira de cena a moldura da plataforma.
`scripts/capturar-exemplos.mjs` segue os roteiros de `src/exemplos/roteiros/`,
clica e digita como o desbravador faria, e grava em
`public/assets/exemplos/<vereda>/<tópico>-<n>.png`. Imagem guardada sem
receita ficaria mostrando o programa de seis meses atrás no dia em que a faixa
mudasse, e referência que diverge do laboratório é pior do que nenhuma: mexeu
na janela, rode o script da vereda e confira as telas.

O nome de cada imagem sai de `telasDoTopico`, e não é escrito à mão, e mora em
`telas.ts` e não em `veredas.ts`: os arquivos de conteúdo são importados por
ela, e a função de volta fecharia o laço de ESM que devolve `undefined` calado.
`telasDasLicoes.test.ts` cobra que toda tela citada exista, que o roteiro
produza exatamente as telas do tópico, que nenhuma imagem sobre na pasta e que
toda tela tenha legenda **e** descrição diferentes — a descrição é o que o
leitor de tela lê, e igual à legenda ela diria a mesma frase duas vezes sem
nunca dizer o que a tela mostra.

Dois erros que só a tela mostrou. A teoria da substituição dizia que trocar
"ana" por "Ana" sem "palavras inteiras" transformava "manhã" em "mAnahã" — e
"manhã" não tem "ana" nenhum; o quadro de texto afirmava o que nenhum Word
faria. E a janela de 1100 px cortava as guias contextuais no fim da fileira,
que são justamente o assunto do tópico de tabela: o padrão é 1280, e os
roteiros de tabela fotografam a 1440.

As veredas de design seguem a mesma receita, com o editor de design montado
direto em `cenasDeDesign.tsx` — ele já é um programa inteiro e não precisa do
laboratório em volta. A paleta das telas da CC-DG001 é a da unidade Jatobá, e
não a do cartaz do laboratório: aquela é a resposta do módulo 4, e a teoria a
citava inteira, com as justificativas.

A primeira captura com Shift + clique mostrou um defeito do próprio editor: o
navegador pintava, por cima da peça, a faixa de texto entre um clique e outro.
A letra da prancha é desenho; a mesa tem `user-select: none`.

As da CC-DG002 acharam mais dois. Com zoom de 800% a prancha passava da mesa,
e o `justify-content: center` a empurrava para a esquerda além do alcance da
rolagem: a borda esquerda da peça ficava inalcançável, justamente a que a
lição de ampliar manda olhar. Ela se centra por `margin: auto`, que vira zero
quando não cabe. E um caminho sem preenchimento mostrava "Vários" no campo de
cor — que é o que o campo diz de uma seleção com cores diferentes —; sem
preenchimento o campo some, e a caixa "Sem preenchimento" diz o estado.

O roteiro também fala com o mouse: `ponto` aperta num lugar do elemento, em
fração da caixa dele, e solta ali ou depois de arrastar. É assim que a gota
das telas é desenhada com a caneta, nó por nó.

A CC-DG003 fotografa o editor de foto com fotos próprias — o lago e o emblema
de `src/exemplos/fotosDeExemplo.ts`, geradas pelo mesmo motor do laboratório
—, e não a do acampamento: a inclinação, o recorte e a cor da placa daquela
são a resposta das lições. O `ponto` passou a aceitar `com`, que segura o
Shift do clique que soma à seleção da varinha.

E a primeira captura achou um defeito do editor: digitar **-50** na
Temperatura gravava **50**. Com só o "-" no campo de número o navegador lê
vazio, `Number('')` é zero, e o React reescrevia o campo com o zero, apagando
o sinal — a foto esquentava em vez de esfriar, sem nada explicar. O campo
guarda o texto agora (`CampoDeNumero`), e `LaboratorioDeFoto.test.tsx` cobra.

A CC-DG004 era o caso mais claro de gabarito na teoria: o laboratório
constrói a marca da Ipê, e a teoria mostrava a Ipê pronta — o conceito, a
paleta inteira com os cinco códigos, o mínimo de 38. As telas usam a marca
da unidade Buriti, de `src/exemplos/marcaDoBuriti.ts`, com outras formas,
outras cores e outra letra, e `exemplosDaIdentidadeVisual.test.ts` reprova se
a paleta ou o mínimo das duas coincidirem. As questões continuam falando da
Ipê, e são conferidas contra ela.

A CC-DG005 fotografa o diagramador com o guia da caminhada ecológica, de
`src/exemplos/guiaDaCaminhada.ts`: três colunas de 36 mm em vez de duas de 57,
outros estilos, o lobo-guará a 191 e 293 ppi em vez da foto da unidade a 137 e
285, e outras cores na prova. `exemplosDaDiagramacao.test.ts` confere a teoria
contra o guia, as questões contra o boletim, e reprova se os dois passarem a
dividir uma malha, um par de ppi ou uma cor.

A primeira captura achou um defeito do diagramador: com a ferramenta de imagem
ou de texto na mão, clicar em cima de um quadro de texto não fazia nada. O
quadro engolia o clique para se deixar selecionar, e a página nunca o
recebia — a foto não se punha em cima de uma coluna de texto, que é
justamente onde ela vai, e o botão parecia quebrado. O laboratório não sentia
porque as fotos dele chegam postas. Com ferramenta de criar, o clique passa;
`LaboratorioDeDiagramacao.test.tsx` cobra.

A CC-DG006 tinha o caso mais grave: a teoria percorria o próprio convite do
Acampamento das Famílias, e os quadros traziam os três rascunhos, o motivo de
cada descarte, a hora que o público pede e os nomes dos finais — as respostas
dos módulos 6, 7 e 8. A teoria fala do mutirão do córrego, de
`src/exemplos/mutiraoDoCorrego.ts`, e os sete tópicos que ensinam um gesto
o mostram nas janelas das veredas exigidas: o editor de design para o
símbolo e o post, o de foto para exportar sem perder o original, o
diagramador para o vetor no papel e a nuvem para separar e nomear. Os tópicos
que só existem no caderno da lição ficam em prosa, porque o caderno lê as
imagens e as respostas do convite direto, e fotografá-lo seria mostrar o
gabarito. `EntregaNaNuvem` ganhou `pastaDoProjeto`, com a do convite por
padrão, para abrir na pasta de outro projeto.

A CC-ES001 tinha um quadro de texto em cada um dos vinte e três tópicos — a
listagem de pasta, a árvore desenhada com traços, o "ERRADO / CERTO" de dois
nomes —, que é o molde da CC003 e serve lá porque o terminal **é** texto. No
Explorador não serve: as telas mostram onze gestos no laboratório, e os doze
tópicos sem botão (formato aberto, 3-2-1, o que esvaziar deixa no disco)
ficaram em prosa. O computador fotografado é o notebook da unidade Tucano, de
`src/exemplos/discoDaUnidade.ts`, e não o do clube: lá os dez nomes da Área de
Trabalho, o relatório na versão errada e os inscritos que só sobraram na cópia
são as respostas. `LaboratorioDeExplorador` ganhou `disco` por isso, com o do
clube por padrão, e `exemplosDeArquivos.test.ts` reprova se os dois
computadores dividirem um nome.

A CC-ES003 era o caso mais grave: a teoria percorria a própria pasta do
acampamento que o laboratório arruma. A diária de 45, os doze inscritos, a
tabela de conselheiros sem a Arara e a lista da Onça que o FILTRO traz, os
gastos de 820, 910 e 1180 — tudo resposta de alguma lição. As telas fotografam
a excursão de outubro, de `src/exemplos/excursaoDeOutubro.ts`: a refeição a
18, dez participantes, uma tabela de ônibus em que a Jaguar não tem ônibus. `LaboratorioDePlanilha`
ganhou `inicial` e `arquivo` por isso, com a pasta do acampamento por padrão.

A primeira captura achou um defeito que valia para todo laboratório de
planilha: **nenhuma coluna cortava nada**. A grade tinha `table-layout: fixed`
e a célula tinha `overflow: hidden`, mas a tabela não tinha largura declarada —
e o navegador só obedece ao layout fixo com largura declarada. Sem ela, a
coluna se alargava até caber o conteúdo, e a tarefa do módulo 1 da CC-ES003,
que diz que "nenhum nome cabe na coluna A", aparecia em cima de uma tela com
todos os nomes inteiros. A tabela declara a soma das colunas agora, e o número
que não cabe vira cerquilhas, como no Excel. A medida do número
(`larguraDoNumero`) conta pontuação e espaço pela metade: contando tudo a sete,
como a conta dos dois cliques na borda (`larguraQuePede`), o total em moeda da
AP044 virava `####` numa coluna em que ele cabe com folga — e foi a trava que
clica daquele laboratório quem pegou. A do número nunca passa da outra, então a
coluna recém-ajustada nunca mostra `####` no número que a ajustou.

E o arrasto da alça, no roteiro, se mede contra a alça e não contra a célula:
o canto da célula fica por baixo da alça, mas o navegador entrega o clique à
célula, e o arrasto vira seleção em vez de preenchimento.

A CC-ES004 também citava a pasta do laboratório: a caixa de Imprimir desenhada
com colchetes em cima da ata, a procura por "Chácara" no recibo, o "Filcia"
que o reconhecimento grava, a pergunta da Tia Rute na margem. As telas
fotografam a gincana da primavera, de `src/exemplos/gincanaDaPrimavera.ts` —
outros arquivos, outro papel fotografado (a nota da papelaria) e outras
pessoas —, e `LaboratorioDePdf` ganhou `outra` para abrir nela: a pasta, a
atividade, o papel do digitalizador e quem assina e comenta, com os do
acampamento por padrão. `exemplosDePdf.test.ts` confere as legendas pelo
motor e reprova se as duas pastas dividirem um arquivo ou uma linha.

E a captura achou dois defeitos do laboratório, os dois invisíveis no jsdom.
**O digitalizador nunca teve moldura.** Os três embrulhos dele tinham nomes
que folha nenhuma definia, e a limpeza de classes da CC-ES012 os tirou com
razão — mas a folha do digitalizador desenha as mesmas peças com outros nomes,
`scan-celular`, `scan-palco` e `scan-controles`, que ninguém usava. O
aplicativo saía colado embaixo do leitor, sem a mesa em volta do papel, e
enquadrar perdia o sentido: a mesa é o que se tira da foto. Hoje ele abre por
cima do leitor, como o celular por cima da mesa.

**E o contador da procura ficava fora da tela.** A faixa do leitor não
quebrava linha e rolava de lado, e os onze comandos com nome já ocupam 1230
px: a caixa de procurar e o "1 página" ficavam além da borda direita em
qualquer notebook. É o número que o requisito 5 manda ler como prova, e ele
estava atrás de uma rolagem que ninguém faz. A faixa quebra linha agora.

A CC-ES005 fotografa as contas dos Aventureiros Estrela Guia, de
`src/exemplos/aventureirosEstrelaGuia.ts` — o clube das crianças menores, com
outra diretoria, outras senhas, outros aplicativos, outro vazamento e outras
mensagens —, e não as do Clube Pioneiros: lá a senha repetida em quatro
contas, o formulário no endereço da Marta, a FotoMágica que lê as mensagens e
a loja de camisetas que vazou são as respostas. São três programas, e a cena
escolhe qual pela lição, como o laboratório; `LaboratorioDeContas` ganhou
`outra` por isso, com as contas do clube por padrão, e
`exemplosDeContas.test.ts` reprova se os dois clubes dividirem um endereço,
uma senha, um aplicativo ou uma mensagem. A senha de lista fica de fora dessa
conta, de propósito: `Senha@123` está no cofre do laboratório porque todo
mundo a escolhe, e ensinar que ela está nas listas é a matéria.

O motor reconhece o aplicativo do intruso pelo **id**, `acesso-remoto`, e não
pelo nome. O exemplo nasceu com outro id, e a tela mostrava o aplicativo
estranho na lista enquanto `portasAbertas` dizia que só havia duas portas —
a legenda das três portas afirmava o que o motor não via. Apareceu
escrevendo a trava que conta as portas, antes de ela rodar.

A CC-ES007 fotografa a fanfarra do clube, de `src/exemplos/fanfarraDoClube.ts`
— a mesma secretaria cuidando de outra frente, com outras mensagens, outra
lista, outros eventos, outras pessoas e outra sala —, e não o acampamento: lá
as cinquenta e duas famílias no Cco, o Daniel que saiu da lista do Falcão e a
Helena que entrou, a reunião com o Acre às 15h, o endereço do Tio Samuel e o
Tio Márcio sem agenda compartilhada são as respostas. O que continua igual é
o programa: o endereço da secretaria e o domínio, que a pessoa reencontra no
laboratório. Esta vereda era a mais amarrada às constantes do clube — os
grupos do campo de endereço, quem cabe numa lista, o arquivo grande, a grade
de disponibilidade e as janelas da sala estavam escritos no componente —, e
`LaboratorioDeComunicacao` ganhou `outra` para cada uma, com as do clube por
padrão. `exemplosDaComunicacao.test.ts` reprova se a fanfarra dividir uma
mensagem, uma pessoa, um evento ou um endereço com o acampamento.

Escrever as legendas achou uma divergência: a teoria ensina três opções na
caixa de excluir um evento que se repete, e a caixa do laboratório tinha
duas. "Este e os seguintes" existia no motor (`mudarDaquiEmDiante`) e não na
tela, e é a opção que corta a série sem apagar o que já passou.
`LaboratorioDeComunicacao.test.tsx` cobra que ela corta julho e deixa junho.

E a captura passou a abrir o Chromium em português. O idioma da página não
mexe nos campos nativos de data e hora; quem manda é a variável `LANG` do
processo. Sem ela saíam "07/08/2026" e "07:00 PM" na tela do calendário, e
uma data digitada no roteiro caía com dia e mês trocados. Para campo de data
o roteiro usa `preencher`, que entrega o valor no formato da máquina.

A CC-ES006 fotografa a pasta da fanfarra na mesma nuvem, de
`src/exemplos/nuvemDaFanfarra.ts` — a Marta, o Ronaldo e a Cleide de sempre,
com outros arquivos e outros defeitos do mesmo tipo —, e não a do
acampamento: lá a lista de materiais que vai por anexo, as fichas médicas
abertas pela pasta, a pergunta sobre a Onça, o dia 17 contra o 19 e a ata que
perdeu as decisões são as respostas. `LaboratorioDaNuvem` ganhou `outra` por
isso: a nuvem de partida, o arquivo que abre, quem escreve junto e quem
provoca o conflito, com os do acampamento por padrão. O cursor da outra
pessoa estava preso à Marta e ao parágrafo do combinado, e passou a vir de
lá também. `exemplosDaNuvem.test.ts` confere as legendas pelo motor e
reprova se as duas pastas dividirem um arquivo ou uma linha.

Escrever as legendas achou duas divergências. A teoria falava em aceitar
todas as sugestões de uma vez, e o editor não tinha onde: o menu Ferramentas
ganhou "Aceitar todas" e "Rejeitar todas", como o editor de navegador de
verdade. E o histórico de versões listava as versões e nunca mostrava
nenhuma: escolher a de 4 de agosto deixava na folha o texto de agora, e a
lição de restaurar pedia para conferir o que a versão antiga dizia sem ter
onde ler. A versão escolhida aparece na folha, só para ler, e
`LaboratorioDaNuvem.test.tsx` cobra.

A CC-ES008 fotografa a encomenda da camiseta do clube, de
`src/exemplos/camisetaDoClube.ts` — o mesmo clube e as mesmas unidades,
pedindo outra coisa —, e não a inscrição do acampamento: lá o Falcão escrito
de quatro jeitos, a família sem unidade que é do Tucano, as diárias com ponto
e a agenda das vinte e cinco famílias são as respostas. As três telas do
laboratório aparecem, cada uma no seu tópico: o construtor, o Excel e o Bloco
de Notas. `LaboratorioDeDados` ganhou `outra`, com o contexto de partida, o
nome do arquivo na barra de título e o do CSV exportado, e
`exemplosDosDados.test.ts` confere as legendas pelos motores e reprova se a
encomenda dividir uma pessoa, um telefone ou um endereço com o laboratório. Os
três tópicos do dado pessoal ficam em prosa: classificar e escolher cuidado
são tela da plataforma, e não programa.

A primeira captura achou dois defeitos do construtor. **Visualizar empilhava a
prévia embaixo das perguntas**, numa faixa de meia tela: o campo recusado e a
recusa ficavam abaixo da dobra, e a recusa é o que o módulo 2 manda ver. A
prévia toma o lugar das perguntas agora, como o formulário aberto para quem
responde. E **o campo "Até" vazava pela borda direita** do diálogo de
validação: as duas metades da faixa guardavam a largura natural do campo, e só
`min-width: 0` as deixa encolher. `LaboratorioDeDados.test.tsx` cobra as duas.

A CC-ES011 fotografa a apresentação do Dia de Portas Abertas, de
`src/exemplos/diaDePortasAbertas.ts` — o mesmo clube apresentando outro
evento, com o laranja e o azul do cartaz no lugar do ouro e do verde —, e não
a do acampamento: lá os tópicos enxutos de cada slide, as cores escurecidas,
os custos que mudaram na planilha e os slides que se juntam no corte são as
respostas. Cada estado do evento parte do conserto do anterior, como as
lições. `LaboratorioDeApresentacao` ganhou `outra`, com o estado de partida e
o que a janela mostra com nome — o arquivo, a planilha, as fotos da pasta e os
tons do seletor de cor —, e `exemplosDasApresentacoes.test.ts` confere as
razões de contraste, as palavras da régua, os pixels e os megabytes das
legendas pelo motor, e reprova se as duas apresentações dividirem um título
ou um tópico em qualquer estado. Foi assim que o título "Programação" saiu.

O exemplo nasceu como a Feira de Especialidades, e não pode ser: a feira é o
projeto do laboratório da CC-ES012, no terceiro sábado de agosto, no salão da
igreja. Um exemplo com a mesma feira em outro dia e outro lugar faria duas
veredas contarem dois eventos com o mesmo nome. **Evento de exemplo não
reaproveita evento de laboratório de vereda nenhuma**, e não só da sua.

Da mesma volta: o aviso de Limpar Formatação dizia "saiu dos dezesseis", e
dezesseis é o tamanho da apresentação de partida — depois do corte, ou em
qualquer outra, o número mentia. Ele conta os slides que há.

A teoria ensinava a buscar escrevendo `tipo:imagem` na caixa, e a janela do
laboratório filtra numa caixa com Tipo e Data: a lição descrevia um gesto que
a pessoa não ia encontrar. E a primeira captura achou um defeito do
laboratório: no diálogo de versões anteriores o rótulo encostava na data —
"domingo28/10" —, porque `.win-bt` não é flex e o `space-between` escrito no
botão nunca valeu.

A CC-ES012 fotografa o conjunto do Dia de Portas Abertas, de
`src/exemplos/conjuntoDasPortas.ts` — o mesmo domingo que a CC-ES011
fotografa, agora com o regulamento, a planilha de controle, a inscrição de
barraca, a apresentação e as pastas dele —, e não a feira: lá a seção "Onde
está cada peça", os quatro nomes de pasta errados, o 240 digitado, o "seis" e
o "5 ou 6" e o Ronaldo na pasta da tesouraria são as respostas. As janelas
tinham a feira escrita dentro — o nome do arquivo na barra de título, a seção
que "Seção nova" escreve, as respostas que chegam depois de partir a
pergunta, os nomes das pastas no padrão —, e um clique da foto escreveria a
seção da feira no regulamento do outro evento. `ConteudoDoConjunto`, em
`metasDaCcEs012.ts`, é o que é da feira, com ela por padrão em toda
derivação; `LaboratorioDoProjeto` ganhou `outra`, e
`exemplosDoProjetoDocumental.test.ts` reprova se os dois conjuntos dividirem
uma linha, uma resposta, um slide ou uma pasta.

A primeira captura achou três defeitos do laboratório, os três invisíveis no
jsdom. **Os botões do repositório e os campos das instruções nunca
apareceram**: moravam dentro da régua de espaço usado da lateral, que tem
quatro pixels de altura e esconde o que transborda — as lições 8 e 9 tinham
os gestos no DOM e nada na tela. Hoje é `.nv-extra`, e os campos da
plataforma ali dizem a própria cor, porque pousam no branco da nuvem. **A
contagem que atravessa a aba saía zero na grade**: o Excel da CC-ES012 não
passava a pasta à `GradeDoExcel`, que lia `Respostas!B2:B20` contra a própria
aba — a tarefa fechava pelo motor e a célula mostrava 0 ao lado de seis
respostas. E **a régua do dossiê dizia "Página 0 de 5"**, com as origens no
id do motor, sem acento.

A CC-ES013 fotografa outra pergunta do mesmo clube — **quem passa mais tempo
no celular dorme menos?** —, sobre o questionário do sono de
`src/exemplos/telaESono.ts`, e não a chamada do semestre: lá a média de 15,39,
a mediana de 5 km, a Carla repetida, o 1.250 da Isabela e a correlação de
-0,70 são as respostas, e a teoria citava todos eles. A base de exemplo tem os
mesmos tipos de defeito em outros lugares — a grafia do Jaguar e do Falcão, a
Nina Oliveira repetida, dois João Victor Alves, "4 h" e "3.5", o 35 com
evidência e o 21 sem, três famílias sem resposta. As **questões** continuam
falando da chamada e são conferidas contra ela, como as da CC-DG004; a
**teoria** é conferida contra a base do sono, e
`exemplosDoProjetoDeDados.test.ts` reprova se ela voltar a citar um número ou
uma pessoa da chamada. `LaboratorioDoProjetoDeDados` ganhou `outra`.

A captura achou um defeito do motor da planilha, e ele valia para toda vereda:
**Classificar não era uma ordem** numa coluna com número e texto misturados.
Comparava número com número pelo valor e qualquer par com texto pela letra, e
isso não é transitivo — na coluna da tela, em ordem decrescente, o 5 ficava
acima do 35, e o impossível que a lição manda achar nas pontas não chegava a
ponta nenhuma. Hoje são três blocos, como no Excel: em ordem crescente o
número vem antes do texto, em decrescente o texto vem antes, e o vazio fica no
fim nos dois sentidos.

A CC-ES009 fotografa a inscrição do Campori de Primavera, de
`src/exemplos/camporiDePrimavera.ts` — o mesmo clube, os **mesmos campos** e
as mesmas abas do laboratório —, e não a do acampamento de inverno: lá os
12,40 anos, os 2,85 acampamentos, os 4,71 da Arara, os 81,25% do Falcão e o
1,05 do Davi são as respostas. A base de exemplo arma as mesmas lições com
outros números: a idade em que as três medidas concordam, os acampamentos em
que dois veteranos puxam a média, a altura com o 1,61 digitado 1,16, e o
Falcão deixando mais gente de fora e mobilizando melhor. `contextoInicial`
ganhou a base como parâmetro, `LaboratorioDaAnalise` ganhou `outra`, e
`exemplosDaAnalise.test.ts` confere a teoria contra o campori e as questões
contra o acampamento.

A CC-ES010 fotografa a mesma inscrição do campori, e pelo mesmo motivo: a
teoria citava o r de 0,91, a reta de 8,4 centímetros por ano, os 2,58 m aos
25 anos, o r² de 0,83 a 0,94 e a Arara contra a Águia, e todos são respostas
das lições. O campori tem o mesmo arranjo com outros números — o par espúrio
entre altura e acampamentos, um atípico só na altura, uma reta que extrapola
para o absurdo —, e o que a lição pergunta a teoria pergunta de outro jeito:
prevê para 12 e 22 anos, e não para 13 e 25, e embaralha a Arara com o
Jaguar, e não com a Águia. `contextoInicial` ganhou a base como parâmetro,
`LaboratorioDaEstatistica` ganhou `outra` — com o arquivo e as duas unidades
do embaralho —, e `exemplosDaEstatistica.test.ts` confere a teoria contra o
campori e as questões contra o acampamento.

O atípico do campori é uma digitação, o 1,61 trocado por 1,16, e não alguém
muito baixo. A teoria usa isso: o motivo de excluir é bom e mesmo assim se
relata, porque o r² que salta de 0,62 para 0,86 é o que alguém levaria para
a reunião sem dizer que saiu de quarenta e uma pessoas.

A foto do embaralho é cortada na altura do primeiro cartão. O segundo lista as
leituras do resultado, e elas citam a frequência e a diferença do
acampamento: são as alternativas da lição.

**A trilha também mostra a tela, e no meio do texto.** A teoria de trilha é
HTML corrido, e não tópicos: não havia onde pôr o passo a passo, e a AP034
explicava webmail, anexo e golpe por e-mail só em lista. O texto marca o lugar
com `<div data-telas="<id>"></div>`, e a lição diz em `telas` as imagens de
cada id. `partirNasTelas` (`lib/telasDaLicao.ts`) parte o HTML ali e a
`LessonPage` desenha o mesmo `PassoAPasso` das veredas entre os pedaços — no pé
da lição, o webmail apareceria três seções depois de alguém ter lido sobre
ele. A receita é a mesma: roteiro em `src/exemplos/roteiros/`, imagens em
`public/assets/exemplos/<código da trilha>/`, e `telasDasLicoes.test.ts` confere
as trilhas junto das veredas, mais o marcador sem telas e as telas sem marcador.
O marcador mora sozinho entre dois blocos, nunca dentro de lista ou parágrafo:
partir um `<ul>` no meio deixaria dois pedaços que o navegador fecharia cada um
do seu jeito.

A AP034 fotografa o webmail do laboratório de correio com a caixa do Davi, dos
Sentinelas do Cerrado (`src/exemplos/caixaDosSentinelas.ts`), e não a do
exercício: lá as cinco mensagens são a resposta de quais são golpe e qual anexo
é programa. O `MailLab` ganhou `outra` por isso, e a caixa do exercício saiu do
componente para `caixaDaAp034.ts`, onde `exemplosDoCorreio.test.ts` a compara
com a do exemplo e confere o que as legendas afirmam — o .scr, o link que diz
um domínio e leva a outro. O navegador e a busca ainda não têm tela na
teoria: o laboratório de navegação virou navegador depois (logo abaixo), e
fotografá-lo pede uma rede de exemplo que não seja a do exercício.

**No CSS, o quadro do resultado precisa de uma página, e ela é escrita à mão.**
Folha de estilo posta dentro do `<body>` é só texto: o quadro mostrava a regra
escrita na tela em vez do efeito dela. Hoje a folha vai no `<style>` e o que ela
pinta é o `exemploMarcacao` do tópico — pequeno e específico, porque uma página
cheia esconderia o efeito da regra no meio de tudo o mais. Sem marcação não há
quadro nenhum: os tópicos de consulta de mídia não têm, porque um quadro de
largura fixa mostraria um estado só e ensinaria o contrário.

E a marcação erra em silêncio, que é o de sempre: as duas caixas continuam
aparecendo e a da direita mostra a página intacta. `exemplosDaTeoria.test.ts`
cobra que todo seletor da lição ache alguém — a mesma regra que o
`cssValidator` já cobra de quem estuda. Escrever a marcação obriga a olhar o
quadro: `#topo { background-color: rgb(27, 77, 62); }` saía com o texto escuro
padrão em cima do verde-escuro, e "a margem entre os dois cartões é a soma
destas duas" estava errado — margens verticais vizinhas se fundem numa só.
