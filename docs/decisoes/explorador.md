# O Explorador: CC-ES001

A janela do Explorador, a seleção, o laço, o teclado e o desfazer.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A janela do Explorador saiu do laboratório que era dono dela.** Ela morava
dentro de `FileManagerLab.tsx` — barra de endereço, painel de navegação,
cabeçalhos, linha, os dois menus e a barra de tarefas —, tudo privado ao
exercício da AP043. A CC-ES001 precisava de um segundo laboratório de
Explorador, e copiar a janela é como a plataforma já teve dois "Word"
diferentes uma vez. `explorer.tsx` é ela, extraída **antes** de a cópia
existir: a mesma decisão de `word.tsx` e de `excel.tsx`, pelo motivo escrito
nos dois.

O que ficou em `explorer.tsx` é do **programa** — como uma linha se desenha, o
que a barra de endereço tem. O que ficou em cada laboratório é do
**exercício** — que comandos a barra oferece, que tarefas se cobram, de que
disco se parte. Nenhuma peça
guarda estado: uma janela com estado próprio obrigaria os dois lados a
concordar sobre a mesma árvore, que é a forma mais rápida de mostrarem coisas
diferentes.

Por causa dela, `ehRaiz` passou a ler a árvore em vez de uma lista de três
nomes. A CC-ES001 acrescenta duas raízes — o pen drive e o disco de cópia de
segurança —, e a lista fixa diria que elas têm pai: arrastáveis, renomeáveis e
excluíveis. Arrastar o pen drive para dentro de Documentos não estoura nada.
Some o dispositivo, aparece uma pasta, e nada explica.

**Um computador, sete lições.** Os sete laboratórios da CC-ES001 são o mesmo
Explorador, e o disco de partida é um só — `discoDoClube()`. Quem abre o módulo
5 reencontra a mesma Área de Trabalho bagunçada que o módulo 1 deixou, e é dela
que a lição fala; sete discos diferentes ensinariam que cada exercício acontece
numa máquina de mentira. É o arranjo do terminal da CC003, e vale o que está
escrito lá: o disco não vem do currículo, porque um currículo que pudesse
descrevê-lo poderia descrevê-lo com a hierarquia já montada.

E o Explorador não ganha botão conforme o exercício: tem todos os comandos o
tempo todo, porque é assim que um programa é. Um que só mostrasse "Compactar"
na lição de compactar ensinaria a procurar o botão que a tarefa quer, e não a
procurar no programa.

**Três lugares onde o erro precisa poder acontecer.** "Abrir com" lista todos
os programas e abre no que se escolher — errado, aparecem os bytes lidos como
texto, que é o que de fato acontece, e não um aviso que o Windows não dá.
Puxar o pen drive fica ao lado de Ejetar, porque no computador de verdade
puxar não precisa de menu nenhum: é a mão, e esconder isso faria o requisito
4.6 virar um botão com um caminho só. E renomear com a extensão escondida
**guarda** a extensão, que é o que o Windows faz: gravar o que está no campo
tiraria o `.jpg` de dez arquivos em silêncio, que é o defeito que o requisito
4.4 existe para nomear.

**O padrão de nomeação é próprio, e mesmo assim se confere.** O requisito 5
pede padrão **próprio**, então a trava não pode ditar um. Ela reduz cada nome a
um molde — números viram `#`, letras viram uma letra — e cobra dez no mesmo
molde; **separadamente**, cobra de cada nome uma data e uma versão. As duas
contas são necessárias e não se substituem: o molde é justamente o que apaga a
diferença entre uma data e um número qualquer (`ata-2026-03-14-v01` e
`ata-1-2-3-v03` têm o mesmo molde), e dez datados em dez moldes não ordenam.

**Verificação que só existe como gesto é a exceção, e se justifica uma a uma.**
O validador do Explorador lê o disco, e não o clique — apertar "Compactar" sem
nada selecionado não faz pacote nenhum, e um teste de clique aprovaria. Quatro
fogem disso porque não deixam marca: extrair um pacote cujo original continua
lá dá uma árvore igual à de quem copiou à mão, restaurar da Lixeira devolve a
árvore ao que ela era, e "Salvar como" grava um arquivo que qualquer caminho
gravaria.

E o contexto carrega o disco de agora **e** o de quando a lição abriu. Sem
isso, o histórico de versões que o relatório já traz diria que alguém salvou
por cima de um arquivo que nem abriu.

**Escolher vários é uma ferramenta, e ela mora fora dos dois laboratórios.**
A lista aceitava um item por vez, e com isso metade do requisito 4.5 não tinha
gesto: "compactar um conjunto de arquivos" só se alcançava compactando uma
**pasta**, que é o caminho que não exercita a escolha. `selecao.ts` tem as
regras — Ctrl alterna, Shift pega a faixa, Ctrl+Shift soma uma segunda faixa,
Ctrl+A pega tudo — e os dois Exploradores as usam. Duas seleções ligeiramente
diferentes seriam dois Windows, que é a mesma razão de `explorer.tsx` existir.

Quatro detalhes dela erram calado, e é por isso que são funções puras e não um
`if` dentro de um `onClick`:

- **o intervalo do Shift corre a ordem da tela**, e não a da árvore. Depois de
  classificar por data as duas deixam de coincidir, e a faixa pegaria linhas que
  não estão entre as duas em que a pessoa clicou;
- **o botão direito numa linha já selecionada preserva a seleção.** Sem isso,
  escolher cinco e mandar compactar pelo menu encolhe para um no caminho: o
  pacote sai com um arquivo, e a tarefa diz "o pacote tem menos de três itens"
  — acusando a pessoa de um erro que a tela cometeu. Arrastar segue a mesma
  regra;
- **a âncora não se move com o Shift.** Movê-la faria a faixa caminhar, e
  encolher a seleção clicando mais perto do começo passaria a ser impossível;
- **a seleção é podada contra o que está à vista.** O id de um arquivo excluído
  continuaria lá, e o comando seguinte agiria sobre o que ninguém vê.

**No celular não há Ctrl nem Shift, e a resposta é a do Windows.** O menu
Exibir ganhou "Caixas de seleção de item", que é como o Explorer de verdade
resolve isso — e elas nascem ligadas quando `(pointer: coarse)` diz que não há
mouse. A pergunta é essa, e não a largura: um tablet de dez polegadas tem a
largura de um computador e o mesmo problema. É a regra de sempre — reduzir a
tela nunca reduz o que dá para fazer nela.

**E as teclas que a barra prometia passaram a existir.** "Copiar (Ctrl+C)",
"Renomear (F2)", "Excluir (Del)" estavam escritas nos botões dos dois
laboratórios desde sempre, e **nenhuma fazia nada**: não havia ouvinte de
teclado em lugar nenhum. Dica que nomeia um gesto que o programa não tem é pior
do que dica nenhuma — o desbravador aperta, nada acontece, e conclui que errou.
`useAtalhosDoExplorador` ignora o que vem de campo de texto, senão o Ctrl+A de
dentro do campo de renomear selecionaria a pasta em vez do texto, e o Del
apagaria o arquivo em vez da letra. E fica **acima** do `if (salvo)` do
`FileManagerLab`: hook depois de um return antecipado deixa de ser chamado em
algumas renderizações, e o React conta os hooks pela ordem.

**E a lista anda pelo teclado.** As teclas eram só as de comando; setas,
Enter e Backspace não faziam nada. Hoje `useAtalhosDoExplorador` tem as do
Explorador de verdade: setas, Home e End andam, e com Shift estendem a partir
da âncora (`aoAndar`, em `selecao.ts`, mede da ponta da faixa, senão o segundo
Shift+↓ repetiria o primeiro); Enter abre; Backspace e Alt+← voltam, Alt+→
avança, Alt+↑ sobe um nível. Elas não valem com o foco num botão ou num item
de menu, onde o Enter é apertar aquele botão.

**E escolhe pelo laço.** Arrastar a partir do vazio abaixo das linhas
desenha o retângulo azul do Windows, e toda linha que a faixa cruza é
escolhida; com Ctrl, soma ao que havia (`aoLacar`, em `selecao.ts`). O
Windows **inverte** cada linha cruzada com o Ctrl, e aqui é soma de propósito:
é a regra que não tira nada de quem cercou duas faixas seguidas. Ele começa no
vazio e só nele, porque arrastar uma linha é levar o arquivo para outra
pasta. Mora em `AreaDaLista`, de `explorer.tsx`, para os dois Exploradores
terem o mesmo, e entra pela presença de `aoSelecionar`. Três detalhes erram
calado: a faixa é medida no **conteúdo**, e não na tela, senão ela escorregaria
das linhas quando a lista rola; o clique que o navegador dispara ao soltar cai
no vazio e desfaria a seleção que o laço acabou de fazer, então ele é
engolido; e o dedo não começa laço — arrastar o vazio no celular é rolar, e
lá quem escolhe vários são as caixas de seleção de item.

O diagramador e a lista da nuvem não ganharam laço, e é decisão: os dois
escolhem um item por vez, e laço numa tela de seleção única prometeria um
gesto que não faz nada.

**Trava de motor não é trava de tela.** `exploradorValidator.test.ts` prova que
cada verificação pode ficar verde chamando o motor. Isso não prova que a janela
chama alguma delas: um botão sem `onClick`, um menu que não abre, uma caixa de
pesquisa que não pesquisa — o motor continua correto e o laboratório fica
impossível de vencer, que é pior do que um que abre resolvido. Por isso as sete
lições são levadas até o fim pelos mesmos cliques que o desbravador daria.

**Peça que só funciona numa largura de tela é peça que some.** A caixa de
pesquisa desaparece abaixo de 1024 px, e na AP043 isso é o certo — lá ela é
enfeite. Na CC-ES001 ela é o requisito 4.3 inteiro, e sumir junto tirava o
único caminho até a tarefa no celular. Ela encolhe para o ícone, como o
Explorador de verdade faz, e quem diz qual das duas é qual é a presença de
`aoBuscar`.

Do mesmo dia: o diálogo do sistema subiu no celular, porque a cápsula de
tarefas mora no canto de baixo e um diálogo centrado punha Cancelar e
Confirmar debaixo dela — via-se o formulário inteiro e não se via como
confirmar. A regra que o sobe vem **depois** da que o centra: as duas têm a
mesma especificidade, e escrita antes ela não valeria nada, sem nada estourar.
`explorer.test.ts` confere a ordem, e não só a existência da regra.

**O Explorador desfaz.** Ctrl+Z desfaz mover, copiar, renomear, excluir e criar
pasta, e Ctrl+Y refaz, nos dois Exploradores — antes, renomear errado só tinha
volta digitando o nome de antes de memória. `useDesfazerDoDisco` guarda o disco
inteiro a cada operação, pela razão do Ctrl+Z do Word: é barato, e não tem como
divergir do que está na tela. O que **não** entra: o que outro programa fez
(salvar no editor de texto, restaurar uma versão pelas Propriedades), porque o
Ctrl+Z do Explorador também não desfaz o Bloco de Notas. E esvaziar a Lixeira e
ligar ou tirar o pen drive **apagam a história**: desfazer até antes disso
ressuscitaria o que saiu para sempre, ou mexeria num dispositivo que não está
mais ali, e o Windows também não desfaz nenhum dos dois.
