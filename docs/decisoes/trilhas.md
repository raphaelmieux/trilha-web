# Os laboratórios das trilhas

O navegador da AP034 e da AP044, a pesquisa e o diagrama da AP045, os laboratórios de escritório da AP042 à AP044, a AP063 e a AP064, a AP052 e a AP049, a HM079 e a HM090.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O laboratório de navegação da AP034 é um navegador.** Era uma pilha de
cartões da plataforma: um campo para colar endereço, botões de "Digitaria a
senha", uma consulta que abria uma aba de verdade e cinco nomes de arquivo com
três botões cada. Ensinava a ler endereço sem nunca mostrar a barra de
endereço, e a decidir download sem nunca mostrar a janela de salvar — os dois
lugares onde a decisão acontece. Hoje `NavegadorLab` tem abas, voltar e
avançar, a barra com o cadeado e o "Não seguro", a estrela e a barra de
favoritos, o histórico (Ctrl+H) e o painel de Downloads (Ctrl+J), sobre uma
pequena internet em `navegacaoDaAp034.ts`: o buscador, o site do clube, uma
Bíblia em quatro versões, o fórum, a enciclopédia, uma livraria e um site de
"Bíblia grátis". Endereço que a rede não conhece responde como a internet
responde — não acha o site —, e o número no lugar do nome para no aviso de
certificado, como para de verdade.

Os três itens do requisito 6 acontecem pelos gestos do programa. O 6.1 é a
primeira página de três sites — a do caminho "/", e não uma de dentro; o
buscador não conta, porque é a página inicial. O 6.2 é chegar à Bíblia
**clicando num resultado** (digitar o endereço de cor não conta) e guardar nos
favoritos três textos em três versões. O 6.3 é salvar o estudo pela janela de
salvar e abri-lo pelo painel. As duas habilidades que os cartões ensinavam
continuam: digitar um endereço com caminho e consulta — e a pesquisa digitada
na barra não vale, porque o endereço dos resultados também tem caminho e
consulta —, e a enquete do fórum, onde cada link abre no navegador e se lê na
barra antes de votar.

Quatro decisões erram calado se invertidas:

- **os operadores mudam o resultado de verdade.** As aspas exigem a expressão
  nessa ordem (a NVI escreve "tudo o que *for* verdadeiro", e não aparece),
  `site:` só deixa aquele site, o menos tira a livraria. Sem isso, pesquisar
  com precisão seria preencher um campo;
- **a janela de salvar diz o Tipo, e o link mente.** O link do site de
  downloads diz "Bíblia completa em PDF"; a janela mostra o nome sem a última
  extensão, como o Windows, e "Aplicativo (\*.exe)" em Tipo. É o lugar onde o
  disfarce se desfaz na vida, e é por isso que a decisão mora ali;
- **o voto e o download não se corrigem na hora.** A tarefa diz quanto confere
  e dá a dica a pedido, como toda escolha exata; a resposta do moderador, com o
  porquê de cada link, aparece quando os seis conferem;
- **o painel, a janela do cadeado e a de salvar ficam acima da bolha de
  tarefas**, pela regra de `camadas.ts`.

Os versículos são citação breve, com o crédito de cada editora no pé do site,
e conferidos contra as edições: um versículo com uma palavra trocada, com o
nome da versão ao lado, ensinaria a confiar no que não confere. A evidência vai
no evento `web_lab_completed`, no formato que o relatório já lia.

A janela do navegador mora em `navegador.tsx`, sem estado e com cada gesto
entrando pela presença do setter, e a pesquisa da AP045 passou a vesti-la: eram
duas barras de navegador diferentes na mesma trilha.

**Os sites educativos da AP044 também são um navegador, e o WebLab saiu.** O
laboratório do requisito 5.1 — acessar e descrever cinco sites educativos —
abria o WebLab de cartões, e o WebLab era o da AP034: a Bíblia, a enquete de
senha e os downloads, que são o requisito 6 de outra trilha. A lição dizia
"você vai abrir os cinco e escrever a descrição", e a tela pedia outra coisa.
Nada estourava; a pessoa só fazia o laboratório errado.

Hoje `SitesEducativosLab` abre o mesmo navegador sobre outra rede
(`navegacaoDaAp044.ts`): o Buscador e dez sites. Sete ensinam; três falam de
escola, de estudo ou de jogo e não ensinam — um faz o trabalho no lugar de quem
estuda, um vende material escolar, um é só para jogar —, e dois deles vêm como
**Patrocinado**, em cima de tudo, nas mesmas pesquisas. "Não os cinco primeiros
que aparecerem" só se aprende onde os primeiros que aparecem não servem. A
teoria ganhou a frase que decide: educativo é o site que **ensina**, e falar de
escola não basta.

A descrição mora num caderno ao lado do navegador, pela decisão da pesquisa da
AP045: o navegador não tem onde guardar o que a pessoa pensou. Cada ficha
responde às três perguntas da teoria — assunto, para quem, o que dá para fazer
— em `CampoComOrtografia`, e vale quando dá para conferir sem ler pensamento:

- **a primeira página foi aberta**, a do caminho "/", como na AP034;
- **cada pergunta tem resposta**, com um mínimo de palavras por pergunta — o
  assunto pode ser uma palavra; "para quem" e "o que dá para fazer" não cabem
  numa;
- **não copia o site**: oito palavras seguidas do texto dele são frase, e não
  termo;
- **o assunto não é o nome do site**, e **dois sites não têm a mesma ficha**.

Anotar o site que não ensina **é possível**, e a tarefa fica vermelha com ele
no caderno: impedir o Anotar ali diria qual é qual. A tarefa diz quanto
confere — "4 de 5 descritos — 1 anotado não ensina" — e a dica, a pedido,
pergunta pelo que decide ("o site ensina ou vende?").

O que é do programa saiu antes de a segunda rede existir, pela decisão de
`word.tsx`: a busca e o que a barra entende do que se digita em
`redeDoNavegador.ts`, as abas e os atalhos em `abasDoNavegador.ts`, e o
Buscador, o histórico e as páginas de erro em `paginasDoNavegador.tsx`. Os
sites de cada rede ficam no laboratório dela.

**A pesquisa da AP045 abre o mesmo Buscador.** Ela vestia a janela e desenhava
uma busca própria: outra caixa, outra página de resultados, um endereço de
mentira na barra (`buscador.exemplo`) e um voltar que só sabia três telas. Na
mesma plataforma eram dois Buscadores, e as aspas que a AP034 ensina não
faziam nada na AP045. Hoje ela anda por endereços com `useAbasDoNavegador`,
numa aba só, e desenha `InicioDoBuscador` e `ResultadosDoBuscador`; a barra
aceita o que se digita, e página que a rede não tem responde como nas outras
duas. Três decisões erram calado se invertidas:

- **a ordem continua sendo da AP045.** `buscar` não virou `buscarNoIndice`:
  lá cada rede só filtra, e aqui a ordem é a lição — no empate a não confiável
  sobe, e o primeiro resultado não é o especializado. Os operadores, esses,
  são os mesmos (`analyzeQuery`), porque a página de resultados diz "confira
  as aspas e os operadores" quando não acha nada, e não podia estar mentindo;
- **nenhum resultado é Patrocinado.** O primeiro sobe pelo título escrito para
  ser clicado, e não por pagar: marcá-lo como anúncio seria dizer que ele não
  é confiável, que é o que a tela nunca diz;
- **a busca anotada é a que se pede, e não a que se revê.** O caderno conta
  a busca em `ir`; voltar e avançar não passam por ali, e a mesma busca
  revista pelo voltar não conta como nova.

A data vai na frente do resumo do resultado, como o buscador de verdade a
põe — é uma das pistas de quando a página foi escrita.

As duas telas gravam o mesmo evento, `web_lab_completed`, com a lição — e por
isso `motorDoLaboratorio.ts` continua dizendo que os sites da AP044 são do
motor do navegador: é por ele que um evento gravado sem a lição acha o tipo
pela trilha.

**E a evidência do relatório passou a ser por trilha.** O relatório lia só o
último `web_lab_completed` e o aplicava pelo **número** do item: os três sites
da AP034 apareciam escritos no requisito 6.1 da AP044, que é o banco de dados,
e quem fechasse a AP044 depois da AP034 perdia a Bíblia do relatório. Hoje
`evidenciaPorTrilha` guarda a conclusão mais nova de cada trilha, e cada
requisito se casa pelo código inteiro (`AP034-6.1`, `AP044-5.1`). O PDF da
ficha de pesquisa saiu junto com o WebLab: só ele o gerava.

**Trilha nova não estende o laboratório da trilha anterior.** O requisito 7 da
AP044 pede nove coisas num editor de texto, e o caminho barato era acrescentar
nove tarefas ao laboratório de formatação da AP042. Seria mudar o que a trilha
anterior avalia como concluído: quem já entregou aquele documento veria tarefas
novas aparecerem num exercício que ele fechou. `EstilosTextoLab` é outro
laboratório, na **mesma janela** de `word.tsx` — o desbravador reencontra a
faixa que já conhece, com grupos novos onde eles de fato estão: Estilos em
Início, Colunas em Layout, Sumário e Nota de Rodapé em Referências, que é uma
guia que ele nunca teve motivo de abrir.

E o documento dele chega **escrito por inteiro**, o que é o contrário da regra
de sempre e é o ponto: título, três seções, oito itens, versículo. Na tela
parece um manual acabado, e é por isso que o painel abre com nove tarefas
vermelhas sem que se veja o que falta. O que falta aparece num clique — mandar
gerar o sumário, que sai vazio porque não há um único parágrafo marcado como
título.

**O sumário guarda o que leu, e é essa a metade da lição que ninguém conta.** No
Word ele não se refaz sozinho: trocar um título depois de gerar deixa o sumário
mostrando o texto velho, e nada na tela avisa. Se a tarefa apenas conferisse
"existe sumário", o desbravador entregaria um manual cujo sumário diz MANUAL DO
ACAMPAMENTO DE INVERNO em caixa alta — o título que ele consertou — e a
plataforma daria por bom. A trava confere que ele está em dia, e o botão
Atualizar Sumário existe porque é o que o alcança.

**Estilo de parágrafo e estilo de caractere não são a mesma coisa**, e não é
detalhe de implementação: é a razão de Ênfase não entrar no sumário e Título 2
entrar. Os dois moram lado a lado na mesma galeria, que é onde o Word os põe.
Realce entra pela mesma porta: ele pinta e não diz nada ao programa, então o
sumário não fica sabendo dele.

**Ninguém digita vinte e cinco fichas para provar que sabe montar um banco.**
O requisito 6 da AP044 pede uma agenda com nome, endereço, telefone e e-mail de
vinte e cinco pessoas, e digitar cem campos numa tela simulada ensina a digitar.
O que se mede é **montar**: declarar os campos, dizer o tipo de cada um, e então
pôr os dados lá dentro — e o jeito de verdade de pôr vinte e cinco pessoas num
banco é **importar**.

O assistente de importação é a teoria inteira virando gesto: ele pergunta,
coluna por coluna, a que campo ela corresponde. E ele **erra**, porque as
colunas do clube se chamam "Zap" e "Onde mora" — sem nome para casar, ele cai no
palpite por posição e troca duas. Assistente que chegasse certo seria uma tarefa
que abre resolvida; aceitar o palpite põe endereço no telefone e nada estoura,
que é exatamente o que a lição de teoria diz sobre o dado na coluna errada.

**Telefone parece número e é texto**, e escolher Número não estoura: a coluna
aceita, e o que se perde são os parênteses, o traço e o zero da frente. Aqui o
programa diz isso em vez de deixar acontecer calado — é a mesma decisão do
"selecione primeiro" do laboratório de Word. Por isso todo telefone da lista de
origem vem escrito `(61) 99999-0000`: sem parêntese e sem traço, a armadilha não
teria o que destruir, e `metasDaAp044.test.ts` cobra a forma.

**O tipo diz o que cabe; a regra de validação diz o que vale.** São tarefas
separadas porque são coisas separadas, e a teoria da CC-AP044 dizia que existia
um "tipo e-mail" — o que nem o Access nem o LibreOffice Base têm. Foi o
laboratório que expôs a divergência, e ela se corrige no lado da lição:
referência que diverge do que o laboratório mostra é pior do que referência
nenhuma. Uma ficha da lista tem e-mail sem arroba justamente para a regra ter o
que recusar; sem ela, escrever a regra seria um clique que não muda nada na
tela.

**O que não viaja dentro do arquivo não conta.** Inserir vídeo tem dois
caminhos que se parecem na hora de clicar: incorporar põe o arquivo dentro da
apresentação, vincular guarda só o endereço. Os dois se chamam "inserir", e a
diferença aparece longe de casa — no computador do clube, com o quadro preto e
ninguém entendendo por quê. Se a tarefa aceitasse os dois, o desbravador
entregaria uma apresentação que abre quebrada e a plataforma daria por boa.

A diferença é mostrada onde o PowerPoint de verdade a mostra: o vinculado
escreve o caminho do arquivo embaixo do quadro, que é o que o painel de
informações relata. Inventar um "prévia no pen drive" dentro do programa imitado
seria pôr coisa da plataforma dentro dele — o contrário do que a moldura existe
para fazer.

**Quatro gestos são quatro condições, e não um número de slides.** O item c) do
requisito 9 pede criar, duplicar, reorganizar e excluir. Contar slides deixaria
passar quem excluiu dois e criou dois: o total fecha e nada foi aprendido. Cada
gesto tem a marca dele — o vazio sumiu, o encerramento está no fim, existe cópia
de um slide que já existia, e existe um slide que ninguém tinha.

**E o PDF congela o que existir na hora**, como o sumário do Word guarda o que
leu. Exportar cedo e continuar mexendo é o que se faz sem pensar, e o PDF
entregue fica sem os slides que vieram depois, sem nada na tela dizendo isso.

**A janela do Excel saiu do laboratório e virou `excel.tsx`.** Ela morava
dentro de `PlanilhaLab.tsx`, e saiu no dia em que a AP044 precisou de um segundo
laboratório de planilha — antes de a cópia existir, e não depois. É a mesma
decisão de `word.tsx`, e pelo mesmo motivo escrito lá: duas cópias divergem no
primeiro ajuste, e a plataforma passa a mostrar dois "Excel" diferentes. O
`PlanilhaAvancadaLab.test.tsx` monta os dois laboratórios e compara a fileira de
guias, a barra de título, as abas do pé e a barra de status.

**Os dois números da planilha filtrada.** A tela mostra ao mesmo tempo a célula
do total, que é a `SOMA`, e a barra de status, que soma o que está à vista —
como o Excel de verdade faz. Com filtro aplicado eles **não batem**, e é aí que
a lição acontece: quem não sabe disso lê o número da célula e o manda para a
liderança. `SUBTOTAL` é a fórmula que respeita o filtro.

A tarefa exige as duas coisas — a fórmula trocada **e** um filtro aplicado.
Escrever `SUBTOTAL` numa planilha sem filtro é trocar uma coisa que não estava
errada, e a lição inteira é a diferença entre os dois números, que só existe com
linha escondida.

**E o tipo do gráfico sai da pergunta.** A pergunta aqui é de evolução — como a
inscrição cresceu mês a mês —, e só a linha responde. Pizza e colunas desenham
sem erro nenhum: se a tarefa aceitasse qualquer tipo, ela mediria ter clicado em
Inserir. O programa explica por que a escolha errada não responde, em vez de só
deixar a tarefa vermelha.

**Cco não é "o terceiro campo".** Uma mensagem com uma família no Cco e as
outras cinquenta e nove no Para tem o campo preenchido e vazou tudo. O que a
tarefa mede é o **vazamento não ter acontecido** — quantos endereços ficam
visíveis —, e não o Cco estar vazio ou não.

E enviar errado não é bloqueado: a prévia diz, antes do clique, quantos
endereços cada pessoa vai ver; depois do clique a mensagem está enviada, a
tarefa continua vermelha, e o jeito de consertar é escrever de novo. Simulação
que vira muro no primeiro desvio ensina a andar no trilho, e "o que sai não
volta" é a lição.

**A assinatura configurada e nunca usada não demonstra nada** — é a família do
"zero link não é zero link quebrado", e a tarefa exige que ela tenha saído numa
mensagem.

**A ferramenta é a mesma; o disco responde por si.** A máquina do laboratório de
Configurações tem um SSD e um HD, e é isso que faz a lição do requisito 13
existir: na janela de otimizar, a coluna "Tipo de mídia" diz qual é qual, e o
botão troca de nome sozinho — Otimizar no SSD, Desfragmentar no HD. Ensinar a
desfragmentar SSD é ensinar a gastar a vida útil do disco à toa, e o Windows de
verdade já mostra isso escrito ali. A tarefa exige passar pelos dois: com um
disco só, a diferença não é vista.

**E "abrir com" não é "definir padrão".** Um vale para aquele arquivo, desta
vez; o outro muda a regra para todos os arquivos daquele tipo. A tarefa do
"abrir com" só fecha se o padrão **não** tiver mudado junto — é a diferença que
faz alguém abrir uma foto no editor uma vez e passar a abrir todas ali.

**Um texto por projeto, e não por trilha.** `text_projects` era único em
`(user_id, specialty_code)`, e bastava enquanto toda trilha pedia uma redação
só. A AP045 pede duas — a evolução da computação e o bug do milênio —, e o
segundo upsert sobrescreveria o primeiro calado. A chave hoje é `projeto`: o
código da trilha quando ela pede um texto, um nome próprio quando pede mais
(`AP045-bug-do-milenio`). O roteiro da redação e o do servidor se acham pela
mesma chave, e o relatório entregue ao clube lista todos os textos da trilha.

**A pesquisa é um laboratório, e o relatório sai das fichas dela.** O requisito
6 da AP045 diz "sites especializados", e isso só se mede com páginas
confiáveis e não confiáveis misturadas no mesmo buscador, e com o primeiro
resultado sendo o que foi escrito para ser clicado. A tela nunca diz se uma
página é confiável — nem ao avaliar, nem ao fazer a ficha: dito na hora, dois
botões viram duas tentativas. O que ela diz é a conta, "6 de 8 conferem", e, a
pedido, a dica de uma página avaliada errado, que pergunta quem assina, quando
e o que cita; a `pista`, que é o veredito, continua só na tela de conclusão.
Antes era só vermelho, e a regra de toda escolha exata (ver "Toda escolha exata
diz quanto confere") vale também aqui. As fichas viajam no evento `pesquisa_concluida`, e o
relatório é a redação guiada com `projeto` e `fichas`: toda etapa de fato cita
ficha, cópia sem aspas trava a etapa, e as referências entram sozinhas e não
contam palavras.

**A ficha escolhe entre as sete perguntas, e não só entre as marcadas.** A
lista oferecia só o recorte, e quem chegava ao trecho antes de marcar — ou
tinha marcado outras — via "Escolha…" e mais nada: a ficha não se guardava, e
o aviso que explicava aparecia no painel de tarefas, longe, e sumia. Hoje as
marcadas vêm num grupo em cima e as outras embaixo; o grupo é a escolha da
pessoa, e não a certa, então não entrega o recorte. Ficha de pergunta fora do
recorte se guarda e não conta para a tarefa das fichas.

**O diagrama chega com uma seta ao contrário.** Monitor para CPU é o erro de
quem desenha isto pela primeira vez, e é ele que a simulação mostra parando. A
paleta lista as peças pelo nome, e não por papel: agrupar entrada e saída
escreveria na tela metade da resposta.

**A AP063 escreve a página no Bloco de Notas, e o Salvar como é a matéria.**
O requisito 3 diz "usando apenas o bloco de notas", e o Bloco de Notas faz
uma coisa que derruba a primeira página de todo mundo: com o tipo
"Documentos de texto", ele acrescenta `.txt` ao nome. A página sai
`contato.html.txt`, o Explorador esconde a última extensão e mostra
`contato.html`, e dois cliques abrem o arquivo como texto. O laboratório
(`PaginaNoBlocoDeNotasLab`) faz as três coisas acontecerem, e a tarefa da
extensão diz quando o nome terminou em `.html.txt`. O Salvar como mora em
`blocoDeNotas.tsx` e entra pela presença de `aoSalvarComo`: na CC-ES008 e na
CC-DG002 o editor continua como era.

Salvar não muda o navegador. A tarefa do navegador compara o que ele mostra
com o arquivo salvo, e só o F5 os junta — é o gesto que todo mundo esquece
na primeira vez e repete pelo resto da vida.

**As ferramentas da AP063 se apresentam em slides, e a tela se reconhece pela
captura.** O requisito 2 pede "ilustração ou multimídia", e o dono da
plataforma escolheu a apresentação: um slide por ferramenta, no PowerPoint da
AP044. A pasta Imagens traz quatro capturas com o nome que o Windows dá a uma
captura — data e hora —, e não "tela do Figma.png": com o nome dizendo de
quê, o slide certo sairia de ler o arquivo. Entre elas estão o Visual Studio
sem o Code, que é a confusão que a teoria nomeia, e o Bloco de Notas.

As capturas são desenhadas (`telasDeFerramentas.tsx`), e não fotografadas,
pela regra das telas da teoria: a licença não comporta captura de programa
comercial. O desenho guarda o que se reconhece e não leva logotipo nem o nome
do programa na barra de título. `FolhaDoSlide` ganhou `desenharImagem` para
isso, e sem ele a imagem continua o retângulo cinza da AP044.

A função se confere pela palavra do trabalho de cada uma — código para um,
desenho de tela para o outro — e por um mínimo de palavras, e não por uma
frase exata: o requisito diz "em frases suas". O mesmo corpo nos dois slides
não conta, porque a frase que fala das duas passaria nas duas. E apresentar
é ir do primeiro slide ao último, com o retrato do que foi mostrado: mexer
depois desfaz a tarefa.

**O laboratório de trilha novo que grava o evento de outro entra em
`motorDoLaboratorio.ts`.** A apresentação da AP063 grava
`apresentacao_concluida`, que é o da AP044, e a página grava
`site_lab_completed`, que é o da AP035. Com a lição no evento, o tipo sai
dela; sem a lição, é o motor que deixa a trilha desempatar.

**A AP064 abriu por partes, e a teoria veio primeiro.** Os oito módulos de
teoria e a prova entraram antes, conferidos pelas travas de currículo, que
olham `getAllSpecialties()` e não só as abertas; a trilha ficou `emConstrucao`
até os quatro laboratórios chegarem. Ela saiu de `anunciadas.ts` para
`ap064.ts` com o pré-requisito AP063 de sempre. As insígnias entraram no PR
que a abriu: semeadas antes, a estante cobraria lugar para laboratório de
trilha fechada.

**E abriu sem as veredas de HTML e de CSS como tranca.** Ela nasceu trancada
atrás das duas quando só se tinha o nome, como a AP063. Os requisitos dizem
outra coisa: a trilha ensina o que usa — o menu, o center e o footer, a
validação em JavaScript, o servidor com banco —, e o pré-requisito dela já
escreveu a página à mão. É a regra de `recomendacoes.ts`: trava só onde a
trilha supõe o que não ensina. As veredas de CSS, de DOM e de servidor ficam
recomendadas, e a trava de "a vereda concluída destrava" passou a usar a
AP049 — até a AP049 abrir sem tranca também (logo abaixo).

**As folhas corrigidas das trilhas chegaram, e só uma mudou um requisito.**
As treze folhas de trilha voltaram com erros de digitação consertados — letra
de item, espaço sobrando, a palavra hifenizada —, e quase nada disso tinha
chegado à plataforma. Uma mudança chegou: a AP035-3.5 dizia "<i><li>", que o
seed leu como dois elementos, e a corrigida diz "<i></i>". O requisito passou
a ser só o itálico, e o laboratório de HTML deixou de cobrar o <li> como
"exigido pela especialidade". O título corrigido vai ao banco por migration, e
`requisitosOficiais.test.ts` aprendeu a ler os `UPDATE` de título escritos
depois do seed: sem isso, consertar o currículo pela folha reprovaria a trava,
e a saída fácil seria deixá-lo errado.

**Dois laboratórios de trilha não dividem o nome.** O da AP063 se chamava
"Página escrita à mão", como o de HTML da AP035, e na Faixa os dois pins
diziam a mesma coisa. Virou "Página no Bloco de Notas", com o mesmo código —
ninguém perde nada —, e `insignias.test.ts` cobra. As de laboratório de vereda
repetem nome de propósito: é o título da lição, e a descrição diz a vereda.

**A página com validação da AP064 é a mesa da CC-FE004.**
`LaboratorioDaPaginaViva`, em `LaboratorioDeDom.tsx`, é o editor de três
arquivos com o navegador e as ferramentas, sem saber se a lição é de trilha ou
de vereda; a vereda o chama por `LaboratorioDeDom`, e a AP064 por
`PaginaComValidacaoLab`, que grava os requisitos e o `site_lab_completed` com
a lição. As páginas escondidas da conferência moram em `paginasEscondidas.ts`,
para o construtor visual conferir a página que exporta com os mesmos cenários.

O e-mail errado da conferência é **"ana@gmail"**: tem arroba e passa pelo
`type="email"` do navegador, e não passa pela expressão que a lição ensina, que
pede o ponto. Com um e-mail sem arroba o navegador recusaria sozinho, o script
nunca seria chamado, e a tarefa aprovaria uma página sem script. É também o que
derruba o `includes('@')`. O alerta que sai igual nos dois casos é o que sai
sempre, e não conta como conferência.

**O bastidor anota o `alert()`.** A conferência roda sem `allow-modals`, onde
o navegador ignora o alerta calado, e o jsdom não o implementa; o bastidor
guarda o texto em `alertas`, antes de passar a chamada adiante — na prévia a
caixinha abre de verdade. O passo `preencher` enche os campos obrigatórios
vazios, senão um nome obrigatório deixado vazio faria o navegador recusar o
envio antes de o script do e-mail ser chamado.

**O construtor visual da AP064 é um programa, e o que se confere é o arquivo
que ele exporta.** O requisito 5.1 pede a mesma página feita numa ferramenta
gráfica e aberta no navegador. `ConstrutorDeSiteLab` imita o arranjo que o
Wix, o Google Sites e o Webflow têm em comum — blocos à esquerda, a página no
meio, propriedades à direita, Configurações da página e Exportar em cima —, e
`construtorDeSite.ts` guarda o modelo (blocos com texto e estilo) e o que ele
escreve: `index.html`, `estilo.css` e, com o formulário que confere, o
`script.js`. As tarefas leem a página exportada pelos mesmos cenários da página
escrita à mão, nas páginas escondidas de `paginasEscondidas.ts`: o construtor
que escrevesse um formulário sem script passaria se a conferência olhasse o
modelo, e não o arquivo.

Três decisões erram calado se invertidas:

- **a exportação é um retrato.** Mudar a página depois de exportar deixa o
  arquivo baixado para trás, e as tarefas pedem exportar de novo; abrir no
  navegador abre o arquivo, e não o construtor. É o PDF que congela, da
  CC-ES004;
- **o centro é CSS, e não `<center>`.** O requisito diz "usando o CSS", e é o
  que toda ferramenta gráfica escreve: o bloco centralizado ganha a classe
  `cv-centro` e a folha diz `text-align: center` para ela. O `<center>` é cobrado
  na página escrita à mão do requisito 4, e a lição de lá mostra os dois jeitos;
- **o código é só de leitura.** "Ver código" mostra os três arquivos no editor
  da plataforma, e quem escreve neles é o construtor: editável, a pessoa
  consertaria à mão o que a ferramenta não faz, e a lição deixaria de ser a da
  ferramenta.

O bloco novo entra depois do escolhido e já escolhido, e o id dele sai de um
`ref` com o site de agora, e não de dentro de um atualizador de `setState`: o
React pode rodar o atualizador de novo, e a primeira versão escolhia um bloco
que ainda não existia.

**A página dinâmica da AP064 é a mesa da CC-BE001, com um navegador no lugar
do cliente de testes.** O requisito 6.1 pede cadastro de usuário e formulário
de contato "usando PHP ou uma linguagem de sua preferência", e o dono da
plataforma escolheu Node com Express, o servidor simulado da vereda, com o
banco do node:sqlite. `LaboratorioDeServidor` passou a receber a lição de fora
(`definicao`), a trilha no lugar da vereda e `navegador`: a página dinâmica se
usa como um visitante a usaria, clicando no link e enviando o formulário, e o
cliente de testes mostraria o pedido cru. `SiteDinamicoLab` grava o requisito
e o `site_lab_completed` com a lição, como os outros laboratórios de site.

O servidor chega com o banco aberto num arquivo, as duas tabelas criadas e a
função que escreve a página; as rotas do cadastro e do contato se escrevem.
As tarefas sobem o servidor escondido com os pedidos que um navegador
mandaria, em `x-www-form-urlencoded`, e quatro decisões erram calado se
invertidas:

- **a contagem se confere com três cadastros, e não com um**: o "1" escrito à
  mão acerta um e erra três;
- **o que ficou gravado se lê nos bytes do arquivo do banco** no fim do
  cenário (`bancos`, no resultado de `rodarCenario`): a senha digitada não pode
  estar lá, nem em base64, nem em hex, nem de trás para a frente — e o e-mail
  precisa estar, senão "não achei a senha" seria verdade num banco vazio;
- **o e-mail repetido é a recusa que mais ensina**: o banco o recusa pelo
  UNIQUE, e sem tratar o servidor responde 500, que a tarefa nomeia;
- **o apóstrofo do "Zé d'Ávila" é a injeção de SQL** que a teoria descreve:
  com o SQL colado ele fecha o texto antes da hora, e com os pontos de
  interrogação passa inteiro.

O banco na memória grava e esquece ao parar, e a conferência sobe o servidor
de novo para ver o cadastro continuar lá. Sem arquivo de banco nenhum, as
tarefas dizem isso, e não "falta o INSERT", que mandaria procurar no lugar
errado.

**O Node simulado tem `node:crypto`, e as contas são as de verdade.** A teoria
diz que a senha nunca é guardada como foi digitada, e sem crypto o laboratório
só podia dizê-lo em palavras. `cryptoNoNode.ts` tem o `scryptSync`, o
`randomBytes`, o `timingSafeEqual`, o `createHash('sha256')` e o
`randomUUID`, e dá os mesmos bytes que o OpenSSL do Node: um hash gravado por
um servidor simulado é conferido pelo próximo que o laboratório sobe. O Buffer
aprendeu hex e base64 pelo mesmo motivo. Os erros que o Node lança de dentro
do C++ trazem o código e não o escrevem entre colchetes no cabeçalho — o
`timingSafeEqual` de tamanhos diferentes é "RangeError: Input buffers…" —, e
`DO_NUCLEO` marca quais são.

**O navegador fala com o servidor simulado por um bastidor dentro da página.**
O servidor não tem porta de verdade, e o iframe não pede nada a ele. A página
vai para o iframe com um script pequeno (`navegadorDoServidor.ts`) que ouve o
clique no link e o envio do formulário, impede a saída e conta à tela; a tela
manda o pedido, segue o redirecionamento e põe a resposta no lugar. Três
decisões erram calado se invertidas:

- **quem confere o campo obrigatório e o `type="email"` é o navegador de
  verdade**: o envio só chega ao bastidor se ele deixou, como no computador do
  clube;
- **depois do 301, do 302 e do 303 o navegador pede com GET**, e o 307 repete;
  repetir o POST depois de um 303 cadastraria duas vezes quem recarregou;
- **a folha do site vai para dentro da página**, no lugar do `<link>`: o
  iframe não alcança o servidor, e a página sairia sem estilo nenhum.

Voltar e avançar mostram a página guardada; recarregar pede de novo com GET.
Cada pedido do navegador passa pelo mesmo `enviar` do cliente de testes, e por
isso fica registrado com as fontes do servidor que respondeu: a tarefa do
cadastro pelo navegador não vale com o servidor de antes da mudança.

**O projeto escrito do site é um caderno, e o mapa é um mapa.** O requisito 7
pede capa, justificativa, objetivo, conclusão e "todos os elementos
necessários para o desenvolvimento do site". As partes do meio são as que a
teoria do módulo 7 ensina — público, mapa, conteúdo e quem escreve, layout,
tecnologia, domínio, cronograma e quem cuida —, e cada uma tem um lugar no
caderno (`ProjetoDoSiteLab`), porque um editor de texto não tem onde guardar o
mapa como mapa. "Ver o documento" monta a folha que a diretoria lê, e a
revisão vale para o projeto daquela hora: mexer depois a envelhece, pela
regra do sumário que guarda o que leu. Quatro contas erram calado se
invertidas (`projetoDoSite.ts`):

- **o mapa pede caminho, e não link direto**: toda página se alcança a partir
  do Início, por quantos links for. A primeira versão tirava da fila dentro
  do `find` — uma vez por página comparada —, e a página de segundo nível
  ficava solta com o mapa certo;
- **o objetivo não é a justificativa reescrita**, nem o desejo vago com
  enchimento: "mostrar o clube para todo mundo ver na internet" é "divulgar o
  clube" mais comprido. É heurística, e escrita para não reprovar o certo;
- **o domínio fica no nome do clube**, e as duas pessoas da lista estão ali de
  propósito: quem programou e o conselheiro que pagou;
- **o cronograma anda para a frente e testa antes de publicar.**

**A AP052 conta a história das linguagens depois dos conceitos.** A pesquisa
da história é o requisito 1 da folha, e ela é o módulo 5 da trilha: "a
primeira linguagem compilada" e "a primeira de alto nível" não dizem nada a
quem ainda não sabe o que é compilar e o que é nível. As dezenove definições
dos requisitos 2 e 3 viram quatro módulos pelo assunto — do pensamento ao
código, quem traduz, níveis e gerações e tipos, e paradigmas —, e não pela
ordem das alíneas. Cada definição é cobrada pela consequência: o que acontece
ao rodar um programa com erro na linha 30, o que se entrega a quem vai usar,
por que "12" + "3" não dá 15.

Três decisões erram calado se invertidas:

- **"compilada" e "interpretada" dizem o costume, e a lição diz isso.** Existe
  interpretador de C e compilador de Python, e o Java compila para um código
  intermediário. Uma questão que tratasse a classificação como lei ensinaria
  uma coisa falsa que a pesquisa do módulo 5 desmentiria;
- **"programação linear" tem homônimo na matemática**, o método de
  otimização. Quem pesquisar o termo esbarra nele, e a lição avisa, para a
  pesquisa não trazer a definição errada;
- **a nota do topo da folha não vira requisito.** Quem tem certificado de um
  curso de programação está dispensado dos requisitos, e quem confere o
  certificado é a liderança do clube: é o jeito de não precisar da trilha, e
  não algo a cumprir nela.

A AP052 nasceu trancada atrás da CC001, quando só se tinha o nome dela e o
palpite era o de uma placa a programar. A folha diz outra coisa: a lógica é o
próprio requisito 2, ensinado no módulo 1, e o programa do requisito 4 é em
Python. O dono da plataforma escolheu **recomendar** a CC002 em vez de exigi-la,
e por isso o laboratório do programa parte de um que já roda e ensina o resto
pelo passo a passo.

**A pesquisa da AP045 virou um motor, e a AP052 é a segunda pesquisa.** O
modelo, a busca, as fichas e as metas saíram de `pesquisaDoBug.ts` para
`pesquisaEmSites.ts`; o que muda de uma trilha para outra é o dado — as
perguntas, as oito páginas, as dicas e o mito —, e `pesquisasDasLicoes.ts` diz
qual pesquisa cada lição abre. A tela continua uma só, e o relatório também: a
lição do relatório acha a pesquisa por `PESQUISA_DO_RELATORIO`. Duas telas de
pesquisa divergiriam no primeiro ajuste, e as aspas de uma trilha deixariam de
valer na outra.

O que faz a pesquisa ensinar alguma coisa mora no dado, e uma pesquisa nova
que esquecesse uma peça funcionaria sem erro nenhum. Por isso
`pesquisasDasLicoes.test.ts` confere toda pesquisa da lista: o recorte que não
vem todo em cima, as três espécies de página, nenhuma página respondendo ao
recorte sozinha, cada pergunta em mais de uma confiável, o primeiro resultado
da busca óbvia sendo o não confiável, e o mito com quem o desminta — numa
página confiável.

O mito da AP052 é que o JavaScript é o Java para sites. A teoria do módulo 5
não toca nisso de propósito: é a pesquisa que o encontra, numa página sem
autor, e é numa confiável que se acha quem criou cada uma. E o vídeo tem nome
de canal e data, e mesmo assim não é fonte: quem aprendeu a conferir só se há
nome e data erra ali.

**O programa da AP052 é o Python das veredas numa lição de trilha.** A tela é
`LaboratorioDePython`, a da CC002; o que é da trilha é quem grava a vitória
(`ProgramaParaOClubeLab`, com requisito e matrícula) e o que o laboratório
cobra (`programaParaOClube.ts`). O evento é `code_lab_completed` com a lição:
ele já conta na ofensiva e no XP, e um evento novo pediria a lista escrita de
novo no Postgres do ranking.

O programa de partida é o placar da gincana, e roda. O que falta é o que o
torna útil, e cada parte é um passo da teoria do módulo 6: somar as provas da
mesma unidade (o modelo guarda só a última, que é o erro que não estoura), não
cair quando alguém digita "doze" nos pontos, e dizer a campeã por uma função
que só devolve. A lição traz o próprio passo a passo (`passos`, no lugar do
geral de `passosDePython.ts`), escrito para quem nunca viu um `try` — o geral
fala de banco de dados e de menus. Sem o `continue` depois do aviso o programa
não cai: ele segue com os pontos da prova anterior, e o Falcão ganha os 30 da
Águia. É a saída que acusa, e há trava para isso.

**Os diagramas da AP049 são de outro sistema do clube, e os nomes saem do
pedido.** A teoria do módulo 4 percorre a inscrição do acampamento; o
laboratório desenha o empréstimo do almoxarifado (`umlDoClube.ts`), porque os
atores, os casos de uso e a multiplicidade de lá seriam o gabarito daqui. É um
editor de UML com uma aba por diagrama — o de casos de uso é da fase de
requisitos, o de classes é da análise e do projeto, e o requisito pede
justamente o uso da UML em cada fase —, e o pedido da diretoria mora no painel
de documentação, que é onde os editores de modelagem o guardam.

Num editor de UML o nome se digita. Aqui ele se escolhe entre os termos do
pedido, e a lista mistura gente, ações, coisas e propriedades, em ordem de
dicionário: Barraca posta como ator e Empréstimo como caso de uso são o erro
que a lição existe para mostrar, e a lista deixa cometê-lo. Sem isso a
conferência teria de adivinhar se "Emprestar material" e "Registrar o
empréstimo" são o mesmo caso de uso. Três decisões erram calado se invertidas:

- **a conta não é `andamentoDoConjunto`**: no desenho o mesmo nome aparece duas
  vezes — dois bonecos chamados Desbravador —, e a conta por conjunto diria
  "confere" ao lado de uma tarefa vermelha. `contaDoDesenho` conta o repetido
  como a mais;
- **ligar Desbravador direto a Material é recusado**: é o primeiro desenho de
  todo mundo, e não tem onde pôr a data de saída. Quem liga os dois é o
  empréstimo;
- **o muitos do lado do empréstimo é \*, e não 1..\***: o pedido diz que quem
  acabou de entrar no clube ainda não pegou nada. A dica pergunta por isso, e
  nunca escreve o número.

O evento é o `diagrama_concluido` da AP045, com a lição: já conta na ofensiva e
no XP, e por isso o motor do tipo é o diagrama da AP045.

**A sprint da AP049 acontece no laboratório, e o estudo de caso a conta.** O
requisito 7 pede as técnicas ágeis e um estudo de caso, e um estudo de caso
conta um projeto que aconteceu. O projeto é o mesmo sistema de empréstimo que
o módulo 4 desenhou, e a primeira sprint dele acontece num quadro ágil
(`sprintDoClube.ts`): o backlog que chega fora de ordem, a planning com a meta
e os doze pontos da equipe, dez dailies, a review e a retrospectiva. Quem
estima é quem faz, e por isso os pontos e a capacidade vêm escritos; a pessoa
decide o que o Scrum pede de quem conduz. Três decisões erram calado se
invertidas:

- **a sprint não termina bem, de propósito**: o computador para no segundo dia,
  e a devolução funciona no último sem ter sido testada. O quadro só fecha com
  ela fora de Feito — pronto é testado e mostrado —, e uma sprint em que tudo
  desse certo não ensinaria a parte que mais ensina;
- **a fala do terceiro dia depende de quem tirou o obstáculo**: igual para
  todo mundo, ela diria a resposta a quem escolheu errado;
- **a planning fecha antes de a sprint começar, e depois não muda**: deixar
  mexer no Sprint Backlog no meio ensinaria que a meta é uma sugestão.

O estudo de caso é a redação guiada com o roteiro da AP049, e o diário da
sprint — gravado no evento dela — fica ao lado de cada pergunta
(`EstudoDeCasoLab`). As cinco partes são as da teoria; a última é a de opinião.
Os eventos são os de outros laboratórios com a lição junto — o do diagrama da
AP045 e o da agenda da AP044 —, porque eles já contam na ofensiva e no XP.

**E a AP049 abriu sem a CC001 como tranca.** Ela nasceu trancada quando só se
tinha o nome e o palpite era o de uma trilha que supõe programar. Os
requisitos dizem outra coisa: a teoria define os termos sozinha, e os três
laboratórios não pedem uma linha de código. O dono da plataforma escolheu
recomendar, como na AP052. Nenhuma trilha trava hoje; a trava continua escrita
para a que um dia supuser o que não ensina, e `recomendacoes.test.ts` a
confere sobre uma linha posta só no teste.

**A HM079 pede três dos seis desenhos, e a conta passou a saber disso.** O
requisito 9 diz "completar três dos seguintes", e cada desenho é uma linha em
`requirements`: cada um se pode cumprir, e o relatório cita pelo nome da folha
os três que a pessoa fez. Contados um a um, como todo requisito, os seis seriam
exigidos — uma barra parada em 81% para quem fez exatamente o combinado, e o
certificado recusado no servidor, sem erro em lugar nenhum.

`gruposDeEscolha.ts` diz quais requisitos são alternativas entre si e quantos
bastam, e toda conta de progresso passa por `osQueContam`: fora de grupo cada
requisito conta um, e de cada grupo contam no máximo o mínimo, os mais
adiantados primeiro. O percentual, o status do módulo, a barra detalhada, a
contagem de requisitos do painel e do relatório, e a trilha e o módulo
concluídos das escadas de insígnia (`todosCumpridos`) leem daí. Três decisões
erram calado se invertidas:

- **os presentes valem até o mínimo, e não o mínimo sempre**: o módulo dos
  desenhos cita os seis e vale três, mas uma lição que cita um desenho só vale
  um;
- **o desenho que sobra depois de três deixa de ser "o que falta"**:
  `contagemDeLicoes` cobra três dos seis laboratórios e marca os outros como
  dispensados, a fila de continuar não os oferece, e a tela da trilha escreve
  "não precisa mais" ao lado deles e a regra do grupo no módulo;
- **a lista existe duas vezes**: a emissão do certificado confere os requisitos
  no servidor e não importa o aplicativo, então tem a sua cópia, e
  `gruposDeEscolha.test.ts` compara as duas, pelo motivo dos Mestrados.

O arquivo não importa nada, de propósito: `progress.ts` lê dele, e uma
importação ali fecharia o laço de ESM que devolve `undefined` calado.

**E a teoria da HM079 não cita requisito de prática.** Passar num
questionário grava "concluído" em todo requisito que a lição cita, e uma teoria
das técnicas que citasse os seis desenhos os daria por feitos sem um traço — e
o grupo de três, por tabela, a trilha. Os requisitos 8, 9 e 10 são citados só
pelos laboratórios; as lições que preparam para eles não citam requisito
nenhum e contam pela tentativa aprovada, como toda lição. A barra dessas lições
sai da tentativa, e não fica vazia ao lado do disco de concluída. E a teoria das
técnicas mora no mesmo módulo dos seis desenhos: um módulo feito só de lições
sem requisito mostraria 0% para sempre. `gruposDeEscolha.test.ts` reprova lição
de teoria que cite alternativa de grupo.

As outras três decisões da trilha foram do dono da plataforma: os seis desenhos
são oferecidos, e a pessoa escolhe três — o emblema D1 se desenha a partir da
construção geométrica, sem a arte oficial no repositório, e o rosto sai de uma
foto que a pessoa carrega e que é lida só no navegador; o requisito 8 se
demonstra no editor da plataforma, que segue o arranjo e os atalhos comuns aos
programas de verdade, e a escolha justificada é de um programa de verdade; e o
requisito 10 é uma banca simulada, em que cada comentário sai do que o desenho
tem.


**O requisito 8 da HM079 é um caderno e o editor.** A escolha de um programa
de verdade mora no caderno, com a tabela dos quatro da teoria e as cinco
perguntas dela, porque nenhum editor guarda por que foi escolhido. O porquê
se confere pelo que dá para conferir: cada critério marcado tem de aparecer no
texto, e o texto não pode afirmar do programa o que ele não é — chamar o
Illustrator de gratuito, ou dizer que o CorelDRAW roda no Linux do clube, é o
erro que o examinador pegaria. A demonstração conta o que o editor avisou
(`ferramentasDoPrograma.ts`): vinte ferramentas e cinco atalhos, cada um
depois de agir. Unir, subtrair e intersectar são uma ferramenta só, como o
painel que os junta, e as letras de ferramenta contam uma a uma, porque é o
tipo de atalho que muda de programa para programa. A contagem fica no
navegador até a entrega: são vinte e cinco gestos, e quem os perde ao
recarregar não recomeça.

Fato de programa envelhece, e a tabela foi conferida: o Affinity, que a
teoria chamava de pago, é da Canva e virou um programa só, gratuito, no fim de
2025.

**Os desenhos do requisito 9 são um componente e uma lista de contas.**
`DesenhoVetorialLab` é o editor de design com a moldura, e
`desenhosDaHm079.ts` diz, para cada desenho, de que prancha ele parte e o
que as tarefas conferem. Seis componentes seriam seis jeitos de guardar o
rascunho e de entregar. As tarefas medem o que a folha pede que o desenho
mostre — as guias e a régua, o lápis, os detalhes —, e nunca o gosto: se
ficou bonito, quem diz é o profissional do requisito 10. Tudo se lê da
prancha, porque é ela que vai para o instrutor: guia puxada e apagada não
mostra guia nenhuma no arquivo. O que só o gesto diz — Simplificar, a
suavização — vem do que o editor avisou que agiu. Na entrega, o SVG vai junto
do evento, e é ele que a banca abre, em qualquer aparelho.

O D1 é a construção, e não a arte. As duas páginas que descrevem o emblema
dos Desbravadores falam do triângulo de ponta para baixo, do escudo, da
espada e das quatro cores, e não dizem onde fica cada peça. O laboratório
confere o eixo, as alturas, o triângulo apoiado nas guias, o topo medido na
régua e as peças simétricas, e manda ter o emblema do uniforme na frente. A
única medida que ele dá é o tamanho do topo nesta prancha, que não é uma
proporção do emblema.

No animal, o corpo é a maior forma pintada que não cobre a prancha inteira, e
não o id da silhueta que chega: quem prefere outro bicho apaga o tucunaré e
desenha. E o detalhe que fica por baixo do corpo não conta, porque na tela ele
some atrás.

O cartaz chega como todo primeiro cartaz chega: o nome do evento no tamanho
do resto, amarelo no branco, um bloco colado na borda e um parágrafo que
ninguém lê passando, sem dizer quando nem onde. As contas são as da CC-DG001 —
hierarquia, contraste, margem —, e o evento é a feijoada do clube, que
nenhuma vereda usa. Quem prefere divulgar outro escreve por cima. A data se
reconhece como se escreve num cartaz, "18 de outubro" ou "18/10", e tem de
estar fora do nome: um título que carrega a data não diz quando a quem só lê
o resto.

No emblema do clube, o nome chega em Space Mono, a fonte cujo arquivo o
programa tem: converter outra é o "o arquivo da fonte não está neste
computador" que a lição ensina a esperar. Converter guarda o id e perde as
letras, então o laboratório guarda o último texto de cada bloco
(`escritos`), e é por ele que o nome em curvas continua sendo o nome. O
tamanho do crachá se confere pelo que o editor avisa que a pessoa olhou, e as
cores se contam com os traços e a letra.

**O rosto não sai do navegador, nem a foto nem o desenho.** O rosto é dado
pessoal, e quase sempre de criança. A foto é lida por um canvas, em memória, e
some ao recarregar: a lição não guarda rascunho nenhum, e a entrega leva só as
medidas do desenho (quantas cores, quantos caminhos), e não o SVG, que é o rosto
redesenhado. Escolher a foto só se libera depois da caixa da permissão, porque a
pergunta tem de vir antes da foto, e não depois de ela estar na tela.

O rastreador é nosso (`rastreadorDeBitmap.ts`), e é a conta do Vetorizar bitmap
do Inkscape: as cores reduzidas por k-means, uma máscara por cor empilhada da
mais clara para a mais escura, as regiões menores que o limite de manchas
descartadas, o contorno seguido pelas bordas dos pixels e alisado pela mesma
curva do lápis. Uma biblioteca de rastreio pronta resolveria, e as compatíveis
com a AGPL rastreiam por cor sem empilhar, o que deixa fresta branca entre duas
manchas. O alisamento só mantém a área até a suavização 2; acima disso a curva
passa por fora dos pixels, e é por isso que o padrão é 2. A foto lida tem 160
pontos no lado maior: o desenho não fica melhor com mais, e a conta fica lenta.

As tarefas leem o que a teoria ensina a ajustar: a foto por baixo com o filtro
de transparência, de duas a seis cores, nenhuma mancha menor que um milésimo da
foto, e um contorno acertado à mão por cima — o rastreio sozinho não mostra a
caneta, que é o que o requisito pede.

**A banca do requisito 10 comenta pelo que o desenho tem.** O dono da
plataforma decidiu por uma banca simulada: a ilustradora, o designer e a
gráfica dizem, cada um, uma coisa sobre cada um dos três desenhos levados, e
cada frase sai de uma conta (`bancaDaHm079.ts`): o texto que não chega ao
contraste da letra dele, a peça que passa da borda, o traço de menos de 1 px,
o texto ainda vivo, o caminho de nós demais, a margem apertada, as cores
demais, os traços todos da mesma espessura. O que não acha defeito diz um
gosto, que é o que um profissional diz quando o desenho funciona. E o desenho
inteiro certo ainda recebe uma mudança proposta — uma cor a menos, ou um
detalhe a mais —, porque o requisito pede as alterações, e uma banca que só
elogiasse não daria o que mostrar ao instrutor.

O comentário é do desenho **de quando foi levado**, e fica guardado assim.
Recalculado sobre o desenho de agora, ele sumiria no instante do conserto, e o
antes e o depois deixariam de existir. A entrega de cada desenho é o SVG do
evento de conclusão da lição; a banca o lê de volta (`pranchaDoSvg`) e o abre
no editor, uma prancha por desenho. O rosto não tem arquivo, pela decisão de
privacidade: a banca o comenta pelas medidas, nunca o chama de problema, e a
mudança dele se faz refazendo a lição, com a banca lendo a última entrega.

As tarefas cobram o que a teoria do módulo 6 separa:
- classificar cada comentário em problema, sugestão ou gosto, com a conta e a
  dica de toda escolha exata. A dica pergunta pelo que decide, e nunca diz o
  tipo;
- o problema só se responde consertando: recusar com motivo não o tira do
  desenho;
- a sugestão se segue, com a mudança no desenho, ou se recusa com motivo;
- o gosto se decide para qualquer lado, sempre com o porquê;
- cada desenho com arquivo tem ao menos uma mudança feita;
- e o que se vai dizer ao instrutor, desenho a desenho.

Recusar tudo com motivo é possível, e a tarefa de mudar fica vermelha: decidir
não seguir também se apresenta, mas uma banca que não mudou nada não é a que o
requisito pede. A lição recomenda levar os desenhos também a profissionais de
verdade, e diz onde achá-los.

A trilha abriu com os oito laboratórios. As seis insígnias de desenho existem
todas, embora o requisito peça três: quem fizer os seis ganha os seis, que é a
consequência de oferecer os seis.

**A HM090 começa pela teoria, e continua em construção até os sete
laboratórios chegarem.** É a irmã da HM079 na família que o painel chama de
Fina Arte, e chegou primeiro pela ficha: os requisitos e as lições estão no
banco, e o currículo tem os seis módulos de teoria e a prova. Ela saiu de
`anunciadas.ts` para `hm090.ts`, e o arquivo das anunciadas saiu junto: era a
última trilha lá, e a função que montava o cartão sem lição ficaria sem
ninguém para chamá-la. Trilha nova que chegar só com o nome volta a ter onde
morar no dia em que precisar.

O requisito 13 pede dois dos quatro projetos, e é o grupo de escolha da HM079
outra vez: `HM090-13`, mínimo dois, nas duas cópias da lista. A trilha conta
27 requisitos, e não 29. A teoria não cita o 2, o 8 nem o 13, pela razão da
HM079: passar num questionário daria a pesquisa, as cinco obras e os projetos
por feitos. As três lições que preparam para eles — como se pesquisa, o que
faz uma obra ser 100% sua — não citam requisito nenhum.

As três decisões da trilha foram do dono da plataforma: os quatro projetos são
oferecidos, e a pessoa escolhe dois — o que pede um editor de animação quadro
a quadro e um de vídeo que trabalha com os arquivos da própria pessoa, só no
navegador; as cinco obras moram num caderno com o link da fonte oficial de
cada uma, e a plataforma não hospeda arte de ninguém; e a pesquisa da história
é o buscador da AP045, com o relatório escrito das fichas.

A prova pergunta 24 de 33. O requisito de prática se mede pela decisão: que
fonte é confiável quando duas discordam, o que se diz de uma obra além de
achá-la bonita, o que pode e o que não pode entrar num projeto 100% seu — a
música do cantor favorito no vídeo e o clipart do programa no desenho são as
duas que todo mundo tenta.

**A pesquisa e o relatório da HM090 são as telas da AP045 com outro assunto.**
É o arranjo da AP052, pelo motivo escrito lá: o motor é um só
(`pesquisaEmSites.ts`), e a trilha traz só o dado — as sete perguntas, as oito
páginas, as dicas e o mito (`pesquisaDaArteDigital.ts`). O mito é o que quem
cresceu com o celular na mão acha: que a arte digital nasceu com a internet. A
página do museu o desmente com as exposições de 1965. O relatório é a redação
guiada com o projeto `HM090-historia-da-arte-digital`, e os fatos que o
servidor confere são os das cinco páginas confiáveis, e só eles.

**As cinco obras moram num caderno, e a imagem não mora em lugar nenhum.** O
requisito 8 pede apresentar as imagens e dizer o autor e a obra, e o dono da
plataforma decidiu que a plataforma não hospeda arte de ninguém. O caderno
(`obrasDeArteDigital.ts`) guarda o nome, o autor, o ano, o tipo e o link da
fonte, com o botão de abrir a fonte ao lado: é por ele que o instrutor vê a
imagem. A plataforma não tem como saber se a obra existe; o que ela confere é
o que deixa a apresentação de pé, e três decisões erram calado se invertidas:

- **a fonte se decide pela página, e o buscador pelo caminho.** A pesquisa de
  imagens do Google e o Pinterest só apontam para a obra, e o primeiro
  resultado é quase sempre um deles; mas a página de um museu no Google Arts &
  Culture é a fonte. Recusar o domínio inteiro reprovaria o link certo;
- **perfil que repostou, loja e buscador ficam na lista de origens**, com as
  oficiais: escondidos, a escolha pareceria óbvia, e é a primeira em que todo
  mundo erra;
- **as contas esperam cinco obras com nome e autor.** Antes disso nenhuma
  outra meta fecha: zero obra sem ano não é obra com ano.

A entrega grava `pesquisa_concluida` com a lição, que já conta na ofensiva e no
XP. O relatório da história lê só o evento da lição dele, então os dois não se
misturam.

**O projeto de desenho vetorial da HM090 é a tela dos desenhos da HM079.** O
motor é o mesmo — o editor de design, a moldura, o rascunho e a entrega em SVG
de `DesenhoVetorialLab` —, e o tipo é da HM090. A definição mora em
`projetoVetorialDaHm090.ts`, e não em `DESENHOS`: a banca da HM079 só conhece
os seis desenhos de lá, e um sétimo ali apareceria na banca de quem nunca fez a
HM079. A prancha abre em branco, e o que se confere é o que a prancha diz de um
desenho de autoria própria: formas desenhadas, nada colado por cima, uma curva
feita com a caneta, cores escolhidas e a assinatura. O cinza com que a forma
nasce não é cor escolhida, e o "Texto" com que o bloco nasce não é assinatura.

**O projeto de fotografia é o editor de foto da CC-DG003 com a foto da
pessoa.** A foto sai do aparelho e não volta para lugar nenhum, pela decisão do
rosto da HM079: fica na memória da tela, não vira rascunho, e a entrega leva as
medidas — o tamanho, se foi enquadrada, quanto a cor mudou, o nome do que foi
exportado. A tela diz isso antes de a pessoa abrir a foto, porque recarregar a
página a perde. Duas decisões erram calado se invertidas:

- **enquadrar e tratar são duas contas.** O tratamento se mede ponto a ponto
  contra a foto de antes, pela inversa do mapa da cena que o motor guarda.
  Comparar as médias deixaria o recorte passar por tratamento, porque cortar o
  céu muda a média das cores sem ninguém ter mexido na luz;
- **a original entra na pasta ao abrir**, e exportar com o nome dela escreve
  por cima, como na CC-DG003: é o que torna verdadeira a tarefa de não apagar a
  foto de verdade.

A autoria e a licença de quem aparece são as duas declarações que nenhum
programa faz por ninguém, e ficam no caderno, ao lado do editor.

**O projeto de animação da HM090 é quadro a quadro, num animador que é o
quarto programa da suíte de criação.** Barra de menus, coluna de ferramentas e
aba do documento são as dos outros três; o que só animador tem é a linha do
tempo no pé, com os quadros lado a lado, e a casca de cebola, que mostra o
quadro de antes em vermelho e o de depois em verde, clarinhos, por baixo do que
se desenha. É a ferramenta que torna a animação à mão possível, e por isso a
tarefa pede que ela seja usada em três quadros.

O quadro guarda os gestos, e não os pontos (`animacao.ts`): doze quadros de 480
por 360 em pontos não cabem no rascunho do navegador, e em traços cabem com
folga. A paleta é fixa, dezesseis cores chapadas e sem borda suavizada, e isso
paga duas coisas: o balde enche a região inteira, sem o halo cinza que a linha
suavizada deixa, e o GIF sai sem quantizar nada, porque cada ponto já é o
índice da tabela de cores. O GIF é escrito aqui, com o LZW da especificação, e o
teste o lê de volta com um decodificador escrito à parte.

Três decisões erram calado se invertidas:

- **"muda" compara a folha pintada, e não os gestos.** Um traço apagado inteiro
  pela borracha deixa o quadro igual ao anterior com uma lista de gestos
  diferente, e é a imagem que aparece na tela;
- **o GIF exportado guarda a versão de quando saiu.** Mexer depois de exportar
  deixa o arquivo baixado com a versão velha, e a tarefa volta a pedir, com a
  dica dizendo por quê;
- **a animação vira rascunho, e a foto não.** Desenho é de quem faz, e não dado
  de ninguém, e doze quadros desenhados à mão são trabalho de uma tarde. Na
  entrega o rascunho se descarta, e vão as medidas — quadros, velocidade,
  segundos, cores —, nunca os desenhos.

**O projeto de vídeo da HM090 é montado com os arquivos da própria pessoa,
num editor que é o quinto programa da suíte.** Mídia do projeto à esquerda,
monitor no meio, propriedades à direita e a linha do tempo no pé, com a faixa
dos letreiros em cima da faixa das cenas — o arranjo que todo editor de vídeo
tem. A edição não destrói nada (`montagemDeVideo.ts`): a cena é um trecho de um
arquivo, de tal segundo a tal segundo, e aparar, dividir e mudar de ordem só
mexem nesses números. É o que deixa desfazer tudo, e é o que deixa a montagem
caber no rascunho.

Os vídeos se abrem por um endereço que só existe na aba, e nada sai do
aparelho. A exportação é o gravador do próprio navegador: o canvas filmado e o
som misturado pelo Web Audio, tocando a montagem do começo ao fim. O
codificador em WebAssembly que gravaria mais rápido pesa dezenas de megabytes,
que o computador do clube baixaria para um vídeo de quinze segundos; a janela
de exportação diz antes de começar que vai tocar o vídeo inteiro. O formato é
o MP4 com H.264 onde o navegador grava, e o WebM onde não grava.

Três decisões erram calado se invertidas:

- **o rascunho guarda a montagem, e não os arquivos.** Vídeo de celular pesa
  centenas de megabytes e é o rosto de alguém no computador de todo mundo. A
  montagem volta, a mídia volta *off-line*, e abrir o mesmo arquivo de novo —
  mesmo nome e mesmo tamanho — a religa, que é o que os programas de edição
  fazem quando o disco dos vídeos não está ligado. Exportar com mídia
  off-line fica desligado, senão as cenas dela sairiam pretas;
- **o monitor não desenha enquanto um vídeo busca.** Durante a busca o
  navegador não entrega imagem nenhuma do vídeo, e desenhar ali punha um
  quadro preto entre dois certos: arrastar o indicador piscava a cada passo.
  O tocador diz quando todos os vídeos do instante estão no quadro, e o
  `seeked` chama o desenho de novo;
- **o crédito confere o fim do vídeo, e não onde foi escrito.** Esticar a
  última cena depois de escrever os créditos deixa o letreiro terminando antes
  do fim, e a dica diz até onde esticar. E o vídeo exportado guarda a versão de
  quando saiu, como o GIF da animação.

A licença de quem aparece é pergunta do caderno, com três respostas: ninguém
aparece, aparece e deixou, aparece e ainda não pedi. A terceira não fecha a
tarefa, e a dica diz que aparecer é escolha de quem aparece. A entrega leva as
medidas — cenas, segundos, transições, letreiros, quantos vídeos e fotos —,
nunca o nome dos arquivos de quem gravou.

**A HM090 abriu com os sete laboratórios e sete insígnias**, uma por
laboratório, mais a da trilha (`20261228180000_insignias_hm090`): as quatro
dos projetos existem embora o requisito peça dois, pela razão da HM079. Era a
última trilha anunciada — ver `conquistas.md`, sobre o que isso destrava.

**Os menus e as janelas de diálogo da suíte ficam acima da bolha de
tarefas.** Estavam na camada 20 e 40, e no celular a bolha ocupa a metade de
baixo da tela na 600: o menu Arquivo descia até três quartos da altura, e
Exportar saía atrás dela. É a regra de `camadas.ts`, e `camadas.test.ts`
passou a ler a folha dos cinco programas.
