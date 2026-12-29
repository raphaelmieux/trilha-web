# A interface da plataforma

O fundo, o visual de placa, a trilha e a vereda em placas de marco, o painel de tarefas, o editor de código e a fonte, as duas marcas, a rolagem, o esqueleto de carregamento, o zoom do iPhone e a descrição da plataforma.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O fundo de toda tela é o moiré, e ele mora em dois arquivos.** Era uma
textura de globo em `body::before`, com vinheta em `body::after` — dois
pseudo-elementos e um SVG. O moiré precisa de cinco camadas, porque o que
produz o padrão é uma multiplicar contra a outra, e pseudo-elemento não dá
cinco.

A marcação ficou no `index.html`, e não num componente montado no `App` como o
`CodigoFonte`. São duas razões. O fundo é decoração do **documento**: não tem
estado, não tem texto, não muda de rota, e o que ele substitui também não
passava por React nenhum. E de lá ele é pintado no primeiro byte — montado no
`App`, toda abertura a frio começaria preta e ganharia o fundo depois que o
pacote de JavaScript baixasse e analisasse, que no computador do clube se vê.

O preço dessa escolha é que marcação e folha não sabem uma da outra. Apagar a
`div`, renomear uma classe ou tirar uma regra deixa a tela **preta** — e preto
é a cor que a plataforma já tinha, então ninguém estranha. `fundoDaPlataforma.test.ts`
compara os dois conjuntos de classes, com a guarda contra o vazio de sempre:
dois conjuntos vazios são iguais.

**O pixel mais claro do fundo é o que decide a escala de texto.** O card é
translúcido a 50%, então a superfície em que o texto pousa é metade da cor dele
mais metade do que passa por trás. O traço branco do globo chegava a
rgb(46,46,46) e punha o card em rgb(57,57,61); a base do moiré é rgb(29,29,29) e
põe em rgb(48.5,48.5,52.5) — por cima dela só há `multiply`, que nunca clareia, e
a vinheta, que vai de transparente a preto. Todas as razões de contraste
subiram meio ponto, e as declaradas ao lado de cada cor foram remedidas.

O granulado é a exceção: ele usa `screen`, que clareia, e está em opacidade
zero. A trava não o proíbe — ligá-lo é legítimo no dia em que uma tela de 8 bits
mostrar as faixas —, ela **inclui** a opacidade dele na conta. Clarear até o
texto cair abaixo de AA é que reprova.

E o fundo é de tela, nunca de papel: `position: fixed` cobrindo o viewport sai
no papel como um retângulo quase preto por cima da primeira página do que
alguém quis imprimir. A regra de `@media print` também é conferida.

**O que o Scratch pendura no `<body>` precisa passar por cima do `#root`.**
`#root` leva `position: relative; z-index: 1` para ficar acima do fundo, que é
`.moire` em 0, e isso o torna um contexto de empilhamento pintado depois de todo irmão
sem z-index próprio. O `scratch-gui` põe várias coisas ali fora — janelas em
510, menus e balões do Blockly em 1000 e acima —, e todas trazem o próprio
número. **Uma não traz**: o popover do `react-popover`, que é o seletor de
cores do editor de pintura. Ele existia, na posição certa e do tamanho certo, e
era desenhado debaixo do aplicativo inteiro: clicar em "Preencher" não mudava
nada na tela, o console ficava limpo, e trocar a cor de um ator — metade do que
se faz num editor de desenho — era impossível. `body > .Popover` sobe para 2 no
`index.css`, e `seletorDeCores.test.ts` compara os dois números na folha
publicada, não no arquivo de origem: quem um dia levantar o `#root` mexeria só
nele, e o seletor voltaria a sumir calado.

**O painel de tarefas é branco, e o que cai nele vem da plataforma.** `acoes`
é escrito pelo laboratório e desenhado pela moldura em **duas** superfícies: o
painel lateral do computador, branco como o do Word, e a bolha do celular, que é
escura. As classes de botão da plataforma foram medidas contra o aplicativo
escuro — `--color-text-soft` é 8.9:1 lá e **1.7:1** no branco, e
`--color-bg-hover` é branco a 9%, que sobre branco não é nada. "Recomeçar" saía
quase invisível em cinco laboratórios, sem erro em lugar nenhum, e "Recomeçar" é
a saída de quem estragou o exercício. Quem veste a superfície clara é a moldura,
em `CSS_DA_MOLDURA`, e só ela: na bolha escura as mesmas classes estão certas,
então a regra é escopada em `.lab-painel-claro` e não trocada em geral.

Pelo mesmo caminho apareceu `.btn-ghost`, que três laboratórios usavam e **não
existia em folha nenhuma** — saía como texto solto, sem área de clique. E o
parágrafo de ajuda do Explorador fixava `--color-text-dim`, que só podia acertar
numa das duas superfícies: hoje herda a cor de quem o desenha.
`painelDoLaboratorio.test.ts` refaz a conta sobre as folhas de verdade.

**Editor de código não imita marca.** Word e Explorador são *aquele* programa;
editor de código não é — o desbravador pode encontrar o VS Code, o Notepad++ ou
o editor do celular. O que se repete entre os três é o arranjo, e é ele que
`src/labs/ide.tsx` desenha: lateral com os arquivos, guias, números de linha,
cores por tipo de coisa, prévia ao lado e régua de status. O realce mora em
`src/labs/realce.ts`, e o que ele devolve vai para a página como HTML — por
isso **todo texto passa por `escapar` antes de sair**, sem exceção.

Vale para laboratório que imita um programa. Os que não imitam nada — ordenar,
classificar, escrever — continuam sendo tela da plataforma, e moldura de
aplicativo neles seria fantasia sem ganho.

**A letra do código é a Cascadia Code, embutida, e as ligaduras dela são
matéria.** As pilhas de letra já pediam a Cascadia Code, mas ela só existia em
quem tinha o Windows 11: lá `>=` virava ≥ e `!=` virava ≠, e no celular, no Mac
e no Linux a pilha caía em outra letra, sem ligadura nenhuma. Metade da turma
via um editor e a outra metade via outro, e uma lição sobre o desenho seria
mentira para uma das metades. O dono da plataforma escolheu embutir a fonte, e
não desligar as ligaduras.

Os arquivos são os da Microsoft, inteiros (152 KB o regular, baixado só quando
uma tela de código aparece). A fonte tem "Cascadia Code" como nome reservado, e
a OFL não deixa uma versão modificada usar o nome — recortar o subconjunto
latino, de 29 KB, é modificar. `fonteDeCodigo.test.ts` confere a impressão de
cada arquivo.

A regra das pilhas é uma só: **código junta, saída não junta.** O editor, o
exemplo de código da teoria e o código no meio da frase põem a Cascadia Code em
primeiro lugar — com `ui-monospace` na frente, o Safari escolhe a letra do
sistema e o iPhone volta a ver outro editor. Terminal, console, grade de
resultado e o painel de saída do exemplo desligam as ligaduras
(`font-variant-ligatures: none`), como o Windows Terminal, que usa a Cascadia
Mono, a irmã sem ligaduras. A trava reprova a pilha que não fizer nem uma coisa
nem outra.

Quem apresenta a ligadura é a CC002, no tópico "O que a tela desenha" do módulo
4, logo depois das comparações: é ali que `>=` e `!=` aparecem pela primeira vez
no caminho de quem programa, e toda vereda de programação depois dela passa por
ela. O sinal da aula de matemática é a ponte, e cada um vem lido em palavras —
≥, ≤ e ≠ costumam chegar só no 6º ou 7º ano. Três coisas a lição mostra, e
nenhuma é opinião: a ligadura ocupa duas casas porque são dois caracteres; a
saída do mesmo texto mostra as duas teclas; e o ≥ copiado de um texto é um
caractere só, que o Python recusa (`invalid character '≥' (U+2265)`). A
Cascadia Code não junta `==`, e o tópico seguinte se aproveita disso. Ao
escrever o tópico, as teclas vão em crases separadas (`` `>` e `=` ``): juntas,
a própria lição as desenharia como ligadura.

**São duas marcas, e a regra é a mesma.** `Trilha.Web()` é a plataforma;
`Token.Web()` é o certificado que ela emite, de trilha e de vereda. As duas em
Space Mono Bold, e nas duas os parênteses em `#C13516` — que é o
`--color-primary` da plataforma, e não um hexadecimal escrito à parte. Os
parênteses são o que diz que o nome é uma chamada de função, e não uma frase
com pontuação sobrando; sem eles pintados a marca lê como um nome com um par de
parênteses vazios esquecido no fim.

A regra é uma só de propósito. O clube encontra os dois nomes na **mesma tela** —
a de entrada traz a plataforma no alto e "Recebeu um Token.Web()?" logo abaixo —,
e vestir um e não o outro ensinaria que um deles é nome próprio e o outro é
texto comum, quando os dois são a mesma ideia.

Vale **em toda parte**: a digitação da tela de entrada, a barra fixa, o nome
citado no meio de um parágrafo e os rodapés das fichas em PDF. O cursor da
digitação é do mesmo vermelho — era `currentColor`, que na barra fixa é branco.

**Nenhuma tela escreve nenhum dos dois à mão.** Eles moram partidos em
`src/lib/marca.ts`, em `MARCAS` — TypeScript puro, sem React, porque quem
desenha no papel é o jsPDF, que não lê folha de estilo. Na tela vem
`<MarcaEmTexto />` para a plataforma e `<MarcaEmTexto marca="token" />` para o
certificado, ou `comMarca(frase)` quando o nome chega no meio de um texto já
montado por interpolação: a frase continua sendo `string`, que é o que vai para
o PDF, e quem veste a marca é a tela na hora de desenhar. `partirNaMarca`
procura as duas numa alternação só, e não uma de cada vez — partir duas vezes
devolveria os pedaços fora de ordem na frase que cita as duas, e há uma dessas
na tela de entrada.

A trava de `marca.test.tsx` olha para o **texto do JSX**, e não para toda
ocorrência dos nomes — `pdf.ts`, `reportNarrative.ts`, `relatorioDeVeredas.ts` e
o `ReportPage` guardam o nome em literal de propósito. Atributo também é
literal, e é onde os dois seguem crus com razão: o `title` do selo do `Emblema`
e o `aria-label` da estante de insígnias são texto que o navegador **lê**, e não
texto que ele pinta — é também por isso que os nomes de insígnia no catálogo
(`Primeiro Token.Web()`) não pedem migration nova. Ela apaga comentários e
literais antes de procurar, e confere que ainda enxerga um nome plantado no meio
do JSX: um apagador que engolisse o arquivo inteiro aprovaria qualquer coisa,
calado.

**No PDF vem a cor e vem a fonte — e antes não vinha.** A decisão anterior era
"a cor vem, a fonte não": o jsPDF desenha em Helvetica, uma das 14 do padrão, e
embutir a Space Mono parecia caro para servir a três rodapés. A conta mudou
quando o relatório ganhou capa: a marca deixou de ser rodapé e passou a abrir o
documento que o clube arquiva, que é onde ela mais é vista fora da tela — e uma
marca em Helvetica no papel e em Space Mono na tela são duas marcas.

O custo também acabou. O TTF **não** entra no pacote: ele fica em
`public/assets/fonts/`, ao lado do woff2 que a folha de estilo já carrega, e
`marcaEmPdf.ts` o busca na hora de gerar o PDF — o mesmo caminho pelo qual a
arte do certificado já vem. Quem nunca gera um PDF nunca baixa a fonte. Se ela
não chegar, o documento sai em Helvetica com a cor certa: derrubar a emissão de
um certificado porque uma fonte não carregou é trocar defeito de estilo por
defeito de função, na hora da vitória de alguém.

A fonte veste o **nome inteiro**, e por isso `partirNaMarca` devolve três
partes e não duas: `fora`, `miolo` e `parenteses`. Com dois estados o miolo
vinha marcado como prosa comum e saía em Helvetica bem no meio da marca. E
medir passou a ser trabalho: a Space Mono é mais larga, então centralizar pela
largura em Helvetica tira a linha do meio da página — quem mede é
`larguraComMarca`, somando pedaço a pedaço com a fonte certa em cada um.

Centralizar já cobrava desenhar à mão: `align: 'center'` centraliza cada chamada
de `text` separadamente, então os pedaços sairiam empilhados no mesmo ponto. O
corpo do relatório em PDF continua de fora: lá o nome cai no meio de parágrafo
quebrado em linhas, e colorir dentro da quebra pediria reimplementar a quebra.

**Toda tela abre no começo dela.** Num aplicativo de uma página só, trocar de
rota **não** mexe na rolagem: o navegador guarda o ponto em que a pessoa estava
e a tela nova nasce ali. Quem rolasse o painel até as certificações e abrisse
uma trilha chegava na trilha já rolada — emblema, nome e progresso acima da
dobra, e o meio da página como primeira coisa a aparecer. Pior: a rolagem que
sobra não é nem a mesma, porque a página nova tem outra altura — medido no
Chromium, 2500 na saída viravam **2758** na chegada.

O `react-router` não faz isso sozinho, e o `HashRouter` menos ainda:
`ScrollRestoration` só existe nos roteadores de dados (`createBrowserRouter`),
que não é o daqui. Nada estoura, e é por isso que durou: a tela abre inteira,
certa, e no lugar errado — o desbravador conclui que a trilha começa no meio ou
que falta conteúdo em cima. E o sintoma **some de quem vai conferir**: abre-se a
página direto, ela está no topo, e nada parece errado; ele só existe para quem
chegou rolado, que é quem estava usando a plataforma.

`AoTopoAoNavegar` mora no `App`, e é a decisão do `CodigoFonte` pelo motivo
escrito lá: página que esquecesse seria página servida aberta no meio, e a
falta não aparece em lugar nenhum. Já havia começado a acontecer — a
`LessonPage` tinha a conta dela sozinha e as outras doze telas não tinham
nenhuma. (A da lição era outra coisa e continua: é o "refazer", gesto da pessoa
**dentro** da mesma página, e lá suave está certo.)

Três detalhes erram calado:

- **só o caminho, e não a busca.** Trocar um filtro ou uma aba pela query não é
  trocar de página, e jogar a pessoa ao topo a cada ajuste faria ela perder o
  lugar em que estava lendo — o conserto virando o defeito do outro lado;
- **`useLayoutEffect`, e não `useEffect`.** O layout corre antes de pintar. Com
  o efeito comum há um quadro em que a tela nova aparece na rolagem antiga e
  salta em seguida — um pisca que parece defeito, e que aparece justamente nas
  páginas longas, que são as que precisam do conserto;
- **`behavior: 'instant'` escrito, e não omitido.** Omitido, ele obedece ao
  `scroll-behavior` da folha, e o dia em que alguém escrever `smooth` ali a
  troca de página passa a **deslizar** dois mil pixels por um conteúdo que já
  não é o da tela em que se está — e passa a desobedecer a quem pediu menos
  movimento.

E **`history.scrollRestoration = 'manual'`**, senão o navegador devolve a
rolagem antiga *depois* do nosso efeito: o conserto funcionaria para a frente e
falharia no botão voltar, de maneira intermitente, que é a pior forma de falhar
porque tem cara de acaso.

O jsdom não rola nada — `window.scrollTo` não é implementado lá, e
`history.scrollRestoration` não existe —, então a trava confere a **promessa**:
o pedido que o componente faz e com que argumentos, com a propriedade declarada
no teste para a guarda ter o que escrever. Quem viu o defeito foi o Chromium,
como no `float` em item de flex e no `\t` colapsado.

**E a tela que troca sem trocar de caminho chama o mesmo conserto.** A lição
da vereda abre por estado dentro de `/vereda/:code`, então nem a entrada nem
a saída mudam o caminho, e o `AoTopoAoNavegar` nunca disparava ali: quem
terminava uma teoria lida até o fim voltava para a lista da vereda rolada até
a metade, e quem abria uma lição do pé da lista entrava nela pela metade. A
conta saiu do componente para `useAoTopo(chave)`, com os três detalhes
escritos lá, e a `VeredaPage` a chama com a lição aberta. Tela nova que troca
de conteúdo por estado chama `useAoTopo` com a chave do que está aberto — o
`App` não tem como saber dela.

**O que está pela metade é uma fila só, e leva à lição.** O painel lista tudo
o que existe — treze trilhas por família, cinquenta e uma veredas —, e quem
está no meio de três coisas tinha de achar as três ali e, dentro de cada uma,
a lição que faltava. O topo mostra o que está pela metade, da mais
recente para a mais antiga, trilha e vereda misturadas: separadas, "o que eu
estava fazendo?" teria duas respostas em dois lugares. A regra mora em
`lib/continuar.ts`, e a ordem sai do que já é gravado — o `updated_at` da
matrícula na trilha, o `created_at` do evento mais recente na vereda.

O botão do destaque e cada cartão pequeno levam à **próxima lição**, e não à
trilha: é o que prometem. A próxima é a **primeira por fazer** na ordem do currículo, e
não a seguinte à última feita — quem pulou a lição 1 tem a 1 por fazer. Na
vereda, que abre lição por estado, o endereço ganhou `?licao=<id>`, lido só na
montagem e tirado ao sair: sem isso, recarregar reabriria a lição de que a
pessoa acabou de sair.

**A tela de carregamento é o esqueleto da tela, e a página entra inteira.**
O painel se desenhava aos pedaços: as trilhas logo, e o "Continue
aprendendo" — que mora **em cima** delas — bem depois, empurrando para baixo
a lista que a pessoa já estava lendo, às vezes no instante do clique. Os
contadores trocavam de 0 para o número de verdade, e a colocação no ranking
surgia embaixo do nome. Nada estourava: toda parte terminava certa, e o
caminho até lá era o defeito.

Hoje toda espera é um esqueleto (`components/ui/Esqueleto.tsx`): blocos
cinzas na forma do que vem, com o rótulo para o leitor de tela e o brilho
parado para quem pediu menos movimento. E a tela que depende de várias
consultas espera **todas** antes de se desenhar: o painel, a trilha, a
vereda, a Faixa, o relatório e o perfil. Por isso o topo e os mapas do
painel não buscam os próprios dados — recebem do painel, que busca uma vez e
põe tudo na mesma conta de `pronto`. Gancho novo
no painel entra nessa conta, senão a seção dele volta a chegar atrasada;
`DashboardPage.test.tsx` cobra uma por uma.

O `loading` de um gancho tem de valer para a pergunta de agora. O de
`useMinhasPosicoes` era o `false` da pergunta anterior no quadro em que o
painel descobria que a pessoa participa do ranking, e o painel se desenhava
sem a colocação e voltava ao esqueleto no quadro seguinte. Ele guarda para
qual chave a resposta vale.

A espera é só a primeira: o `recarregar` da vereda e o `refresh` dos
certificados não ligam `loading` de novo, e é de propósito — voltar de um
laboratório não deve apagar a lista para redesenhá-la.

**E o grupo parado oferece o próximo passo.** Só o que está pela metade
deixava de fora quem terminou uma coisa e não começou a seguinte: concluir a
CC-ES002 tirava as veredas de Escritório inteiras da seção, e a CC-ES003,
aberta e esperando, só se achava rolando o catálogo — a seção encolhia
justamente para quem estava avançando. Cada grupo — as famílias de trilha e as
de vereda, **separadas**, porque a trilha de Computação pela metade não diz
nada sobre as veredas de Computação — que não tem nada em andamento oferece a
primeira que dá para começar: liberada, nem começada nem concluída, na ordem
do grupo. Grupo com algo pela metade não oferece nada: dois caminhos para o
mesmo grupo dividiriam a pessoa. E "liberada" é a regra da tela inteira — o
pré-requisito e as veredas essenciais na trilha, as exigidas na vereda —,
porque o cartão que diz "Começar" não pode abrir num cadeado.

O de começar é só o emblema, sem anel de progresso: uma fileira de anéis em 0%
diria o que a pessoa não fez, que é o contrário de convite. Quem nunca começou
nada vê o topo também, com "Comece por aqui" e um começo por grupo — é quem
mais precisa de por onde começar.

**A página inicial é um passo e um mapa.** Ela era a lista de tudo, em cartões
do mesmo tamanho, e o dono da plataforma a achou sem graça — e era pior do que
sem graça: tudo pedia a mesma atenção, e nada dizia por onde ir. Entre os
desenhos propostos, ficou o de um passo em cima e o mapa embaixo.

O passo é uma lição só, com um botão: o nome dela em letra de título, a trilha
ou vereda e o marco ("Marco 3 de 6"), e os mesmos losangos da tela da trilha.
Quem entra para estudar quer uma resposta — o que eu faço agora? —, e quatro
cartões iguais eram quatro respostas. Ao lado, três quadros pequenos: a semana
da ofensiva, com os dias estudados pintados, o XP com a colocação no ranking, e
as últimas peças que entraram na Faixa (`ultimasDaFaixa`), desenhadas pelas
mesmas peças da Faixa e não por imagem. Embaixo vem o resto do que está pela
metade, até três, e uma fileira de emblemas para começar.

O mapa das trilhas é uma fileira por família, e a linha entre dois emblemas é o
pré-requisito; o das veredas é uma árvore por grupo, com abas, porque cinquenta
e uma de uma vez é parede. A árvore se monta sozinha a partir do que cada vereda
exige (`disporMapa`, em `lib/mapaDoInicio.ts`): a coluna é a profundidade da
exigência mais funda, e não a da primeira — senão a vereda que pede duas cairia
ao lado de uma delas —, e cada coluna se ordena pela média das linhas de quem
ela exige, o que deixa as curvas quase sem cruzar. A linha é cheia e vermelha
quando a vereda de origem foi concluída, e tracejada enquanto não.

O mapa diz quatro estados, na legenda e em voz alta: concluída, em andamento,
pode começar e trancada. E **quem decide o estado é a regra da tela inteira** —
`preRequisitoCumprido` e `trilhaTravada` na trilha, `preRequisitoDaVeredaCumprido`
na vereda —, e não uma conta do mapa: o mapa que mostrasse aberto o que o topo
trata como trancado ofereceria, a um clique, a porta que o "Começar" acabou de
não oferecer. O emblema do passo de cima recebe "Você está aqui" no mapa
(`aria-current="step"`), e só ele.

Três detalhes erram calado se mexidos. O nó se põe pelo **centro do anel**, e
não pelo topo do bloco: é por ali que a linha passa, e o anel muda de tamanho
no celular. O nome embaixo do nó tem **fundo próprio**, porque na árvore a
linha de outra exigência passa por trás dele. E a fileira é **alta o bastante
para um nome de três linhas**: a rolagem de lado corta o que passa embaixo, e
"Desenvolvimento de Software" saía pela metade.

No celular a árvore das veredas fica de pé, o nó mostra só o código, e o passo
das trilhas foi medido para as cinco de Computação caberem em 390 px sem rolar:
rolar de lado dentro de uma página que já rola para baixo é gesto que um
desbravador de dez anos não descobre.

**A tela de entrar mostra a Faixa inteira, atravessando atrás do cartão.** O
dono da plataforma pediu que a entrada fosse alguma coisa, e escolheu, entre
os desenhos, a Faixa passando de lado a lado. São as setecentas e tantas peças
que dá para ganhar — patches das trilhas, buttons das veredas, Mestrados e os
pins de cada laboratório e curiosidade — no mesmo desenho de `PecaSolta` que a
Faixa de quem as conquista usa, e não figuras delas. Ela atravessa em diagonal,
correndo vinte e poucos pixels por segundo, e começa de um ponto sorteado: quem
entra todo dia não vê sempre o mesmo trecho. Quem pediu menos movimento recebe
o pano parado nesse ponto, com a animação pausada e não desligada, que a
levaria de volta ao começo.

O pano é largo para caber **duas peças grandes, uma embaixo da outra** — foi o
segundo pedido, porque uma fileira só parecia fita, e não faixa. As peças
entram em colunas que se enchem até a altura útil de dois patches, e cada
material se espalha pela fila inteira: intercalando por rodadas, os catorze
patches acabavam no primeiro minuto e o resto do pano era só pin. A volta não
duplica a fila: repete no fim só as primeiras colunas, o bastante para cobrir a
diagonal de uma tela grande.

Ele é enfeite e só: `aria-hidden`, sem clique, num portal no `<body>` entre o
moiré e o aplicativo — atrás do rodapé também, e longe do vidro de qualquer
cartão, que prenderia o `fixed` num retângulo menor que a tela. Chega por
`lazy()` depois do formulário, e `pacoteDeEntrada.test.ts` reprova se ele
entrar no pacote que a tela de verificar um Token.Web() também baixa. Quem
pediu para economizar dados não o recebe. No celular o cartão ocupa a largura,
e o pano sobe para o alto da tela, menor; o espaço dele é reservado desde o
primeiro quadro, senão o cartão desceria no meio da digitação.

**E pede miniatura, não o emblema.** As cento e trinta e seis artes da Faixa
somam quase dez megabytes em PNG, feitas para o certificado; no pano a maior
peça tem noventa pixels de altura. O build faz uma miniatura WebP de cada uma
(`scripts/miniaturasDaFaixa.mjs`, chamado pelo `copiar-assets`), com o dobro da
altura em que a peça aparece, para a tela de densidade dupla, e o pano inteiro
baixa pouco mais de um megabyte. Elas não entram no repositório: são derivadas,
e arte nova ganha a sua no build seguinte sem ninguém lembrar. Quem as faz é o
`sharp`, Apache-2.0; o libvips que ele traz é LGPL-3.0, o que a AGPL aceita, e
roda só no build — nada dele vai para o site.

**No iPhone, tocar num campo não dá zoom na página.** O Safari do iPhone amplia
a página inteira quando alguém toca num campo com fonte abaixo de 16 px, e na
plataforma isso é a regra: o editor de código tem 12,5 px, e a varredura de
dezembro de 2026, no tamanho do iPhone 13, achou campo assim em 398 das 1.131
páginas. Dentro da moldura de tela cheia o zoom tira de vista a barra de
título, as tarefas e às vezes o próprio campo, e quem tem dez anos não sabe que
é com dois dedos que se desfaz.

O conserto é a viewport, e só no iOS: `ajustarViewport`, em
`src/lib/viewportDoIphone.ts`, acrescenta `maximum-scale=1` antes de a primeira
tela montar. Lá, desde o iOS 10, o Safari ignora o limite para o gesto de
pinça, e quem quiser ampliar ainda amplia; o que some é só o zoom ao focar. No
Android o mesmo atributo tiraria a pinça de verdade, e o Chrome de lá não dá
zoom ao focar, então ele **não** vai para o `index.html`. O iPad do iPadOS 13
em diante se apresenta como Mac, e o que o separa de um Mac é a tela de toque.

Subir a fonte de todo campo para 16 px no celular seria o outro caminho, e
quebraria o editor de código: o realce é desenhado por baixo do campo, e os dois
precisam da mesma letra para o cursor cair em cima do que a pessoa vê.

Nenhum navegador daqui reproduz o zoom do Safari: medido no Chromium foi o
que a viewport diz em cada aparelho. `viewportDoIphone.test.ts` cobra a
promessa — o limite no iOS, nenhum fora dele, nenhum no `index.html`, e o ajuste
antes do `createRoot`.

**A descrição da plataforma não cita trilha.** Ela aparece fora da plataforma,
na prévia do link mandado no grupo do clube, no buscador e na janela de
instalar como aplicativo, e por isso nenhuma tela reprovava quando ela
envelhecia: dizia "para as especialidades AP034 e AP035" com treze trilhas e
cinquenta e uma veredas abertas. Mora no `index.html` e no `manifest.json`, que
não sabem um do outro, e `descricaoDaPlataforma.test.ts` cobra que digam o
mesmo e que não citem código nenhum.

**O visual é placa de trilha sobre vidro.** O dono da plataforma pediu um
visual mais arrojado e escolheu entre três caminhos desenhados em cima das
telas de verdade: o da placa de trilha, com a condição de não perder o moiré e
o vidro, que eram o que ele queria guardar. Ficou o vidro de sempre com uma
moldura de placa — borda mais clara, canto de 8 px e uma sombra vermelha
deslocada, sem desfoque. A primeira versão da sombra, cheia, pesava mais do que
o conteúdo do cartão, e ele pediu mais suave: hoje são 4 px a 72% de opacidade.
O botão principal é a mesma placa, em caixa alta, com sombra dura que ele perde
ao levantar; a barra de cima ganhou a faixa vermelha embaixo.

**A letra é a Archivo, e o título de tela é a Archivo Black em caixa alta.**
Até aqui a plataforma não baixava letra nenhuma para o texto. As duas são OFL e
vão embutidas, só o recorte latino — 35 KB e 18 KB —, pelo mesmo motivo da
Space Mono: nenhum pedido a terceiros antes de desenhar, e letra também sem
rede. Recortar é modificar, e a OFL só proíbe isso a quem reserva o nome; a
Cascadia Code reserva e vai inteira, as duas Archivo não reservam.

Duas coisas ficam de fora, e as duas erram caladas se a regra voltar a ser
geral. O **programa imitado** dentro da moldura continua com a letra de antes:
quem imita o Windows já diz Segoe UI, mas quem não diz nada herdava a Helvetica
do corpo e herdaria a Archivo — e o "Título 1" do Word em Archivo Black
maiúscula deixaria de ser o que o desbravador vai reconhecer no computador do
clube. E o **relatório** entregue ao clube é documento, não tela. A marca
também não muda de caixa dentro de um título: "TOKEN.WEB()" não é o nome.
`fonteDaPlataforma.test.ts` cobra as quatro coisas.

A Black só tem um peso, e título com `font-bold` pediria 700: o navegador
engrossaria a letra à mão. `font-synthesis: none` faz ele usar o peso que
existe.

**O enfeite é vermelho, e o âmbar é só de estado.** Também foi pedido: as cores
de destaque se reduzem ao vermelho, no tom dos parênteses da marca. O
`--color-primary` é escuro demais para letra em cima do vidro — 2.35:1 no pior
pixel do cartão —, então o que se escreve ou desenha em vermelho usa o
`--color-destaque`, #EF7A5E, que mede 4.73:1 ali. O azul-marinho saiu inteiro:
`--color-tertiary` virou o vermelho escuro do botão da avaliação, onde o branco
mede 8.7:1, e o claro dele é o destaque.

O âmbar ficou com os estados, e só com eles: o que está **a recuperar** (a
avaliação que não alcançou o domínio, a tarefa com andamento pela metade, o
"Travou?", o aviso de "confira este ponto"), o **Token.Web() emitido**, que é
ouro, e o que está **em construção**. Enfeite âmbar ao lado de estado âmbar
faria a pessoa procurar, na estrela do XP, o defeito que ela não tem. As
medalhas do ranking continuam ouro, prata e bronze: são medalhas. O verde de
concluído e o vermelho de erro não mudaram. `fundoDaPlataforma.test.ts` refaz
a conta de contraste do destaque e do âmbar contra o pior pixel do cartão.

**A trilha é uma linha com placas de marco.** Os módulos eram uma pilha de
cartões iguais, e "onde eu estou" só se lia somando percentuais. O dono da
plataforma escolheu, entre três desenhos sobre a tela de verdade, o das placas:
a linha à esquerda é o caminho, cada módulo é um marco com o número no poste, e
a avaliação final é a chegada, com "Fim" e uma bandeira. A linha vem vermelha
até o marco da próxima lição e apagada dali em diante; a lição da vez tem a
borda vermelha e o rótulo "Continuar" (no celular não cabe ao lado dela, e o
leitor de tela ouve o `aria-current`).

A próxima lição é a mesma do cartão do painel, por `proximaDaTrilha`: duas
contas apontariam, no primeiro ajuste, para duas lições diferentes. Com o
Token.Web() emitido não há próxima, e a trilha inteira aparece andada.

Cada placa desenha o seu trecho da linha, do meio do próprio losango ao meio do
seguinte, então a linha acompanha cartões de qualquer altura sem que nada meça
a tela. A chegada não mostra percentual nem contagem: a prova não tem requisito
próprio, e "0 de 0 lições" ali não mediria nada. O percentual do módulo fica
discreto até fechar em verde — "0%" vermelho em cada placa por fazer competia
com a linha, que é quem diz onde a pessoa está.

**A vereda é a mesma linha, e a chegada é o que ela rende.** O dono da
plataforma pediu o mesmo tratamento nas duas: a tela da vereda era a pilha de
cartões que a trilha tinha deixado de ser. Os módulos são marcos, a próxima
lição tem a borda vermelha e o "Continuar", e a próxima sai de
`proximaDaVereda` — a mesma conta do cartão do painel, pela mesma razão que a
da trilha. A vereda não tem avaliação final, então o poste "Fim" fecha com a
chegada: a insígnia e o Token.Web(), que é o que ela de fato entrega.

**O ranking abre em quem lê, e sobe pelas mesmas placas.** Era uma lista de
cinquenta linhas iguais, com a de quem lê pintada de leve no meio delas — e
quem estava em 23º precisava rolar para descobrir isso. O dono da plataforma
escolheu juntar duas das três opções desenhadas: o alto de uma, o resto da
outra. No alto, a posição em número grande, entre quem está logo acima e logo
abaixo; embaixo, o pódio dos três primeiros; e do quarto em diante, a subida,
nas placas de marco da trilha. A linha pintada vai do pódio até a placa de
quem lê, e para nela: é o trecho que falta subir, e o olho para onde a pessoa
está.

O que falta é dito em lições, e não só em XP: "Faltam 35 XP para subir: 3
lições de trilha". XP é um número; lição é uma coisa que se faz hoje à tarde, e
"35 XP" não diz ao desbravador de dez anos se é muito. A conta é por lição de
trilha, a vitória mais miúda das trilhas, e arredonda para cima: prometer menos
trabalho do que falta seria mentir. A posição é contada da lista **inteira**
que a função devolve, e não das cinquenta que a subida desenha — quem está em
70º fica fora da subida, mas não fica sem saber onde está. Mora em
`vizinhosNoRanking.ts`, e conta do mesmo jeito que `useMinhasPosicoes`: o lugar
é o da linha, porque uma segunda regra de ordenação é como duas telas passam a
discordar sobre quem está em primeiro.

São quatro frases para quatro situações, e trocar uma pela outra não estoura,
só mente. Em primeiro não há ninguém acima, e a tela não inventa um. No empate
não há XP a ganhar para empatar — o desempate é pelo nome, e "faltam 0 XP"
mandaria fazer o que já está feito —, então ela diz que uma lição põe a pessoa
na frente. Quem não aparece no ranking semanal pode só não ter pontuado na
semana, e não está fora do ranking: por isso a página pergunta a preferência,
em vez de adivinhar pela ausência. E quem desligou o ranking lê que está fora,
e onde se liga.

Quem participa lê, embaixo do título, que aparece ali porque ativou o ranking,
com o caminho para desativar. É criança mostrando o nome a gente que não
conhece, e quem entrou num dia precisa saber por onde se sai.

O pódio é escrito na ordem 1, 2, 3, que é a de quem ouve a página, e quem põe o
segundo à esquerda é a coluna da grade. O rosto é a foto, as iniciais do nome
público ou, para quem escolheu ficar anônimo, a silhueta — a foto dessa pessoa
nem chega do banco, e um círculo vazio pareceria foto que falhou ao carregar.
