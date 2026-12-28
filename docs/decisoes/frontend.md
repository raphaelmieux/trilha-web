# Front-end: CC-FE003 a CC-FE007

O Node simulado, a página viva, o TypeScript, o React e a publicação.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A CC-FE003 roda JavaScript no próprio navegador, imitando o Node.** A CC002
precisou de doze megabytes de Pyodide porque o navegador não fala Python;
JavaScript ele fala, e o V8 do Chrome é o mesmo do Node — as mensagens de erro
saem dele, com as mesmas palavras. O que falta é o que o Node põe em volta do
programa, e é só isso que `nodeSimulado.ts` monta: o `console.log` que escreve
texto, a pasta de mentira por trás do `fs`, o `require`, o `import` e o
`process`. Roda num worker, um por execução, pela razão do worker do Python: o
primeiro `while` de todo mundo não termina.

**O `console.log` do navegador não serve, e o do Node se imita.** O do navegador
desenha uma árvore clicável e não devolve texto; o do Node escreve
`{ nome: 'Ana', idade: 12 }`, com aspas simples e espaço dentro das chaves, quebra
em oitenta colunas e arruma em colunas o arranjo de mais de seis números. Um
laboratório que escrevesse outra coisa ensinaria a reconhecer uma saída que o
programa nunca vai produzir no terminal do clube. `inspecionar.ts` é a regra de
`util.inspect`, e `inspecionar.test.ts` compara com o `util.format` do próprio
Node. A quebra é em **oitenta**, e não nos 128 que a documentação sugere: quem
mostrou foi medir.

**O Node de hoje roda `import` num `.js` sem configuração, e a lição ensina
`import`.** Desde a versão 22 ele detecta o formato pelo arquivo: com `import`,
`export` ou `await` no topo, é módulo ES; sem, é CommonJS. `new Function` não
compila módulo, então `esm.ts` lê o arquivo pelo `acorn` e troca a sintaxe de
módulo por código comum **no mesmo lugar e com as mesmas linhas** — é o que
deixa o número da linha do erro bater com o que a pessoa escreveu. Os enganos
do caminho saem com as palavras do Node: `import` sem a extensão sugere o nome
certo, `require` num arquivo com `import` diz que não existe ali, e `require`
com `await` no topo recusa escolher.

**O relógio é de mentira.** `setTimeout` entra numa fila ordenada, e a fila anda
quando a parte síncrona termina e as promessas assentam — `Date.now()` anda
junto. Esperar três segundos devolve na hora, na mesma ordem em que o Node
devolveria. Sem isso a lição de assíncrono seria lição de paciência, e a trava
que roda os exemplos levaria minutos.

**Toda promessa sai `<pending>`.** O Node consulta o estado interno dela, que o
JavaScript não alcança. É o caso que importa — esquecer o `await` é o engano que
a lição mostra, e nele ela está pendente —, e o exemplo da teoria espera de
verdade antes de devolver, para os dois concordarem.

**A seta do erro vai onde o Node a põe, e isso depende de como o erro chegou.**
Num `throw` síncrono, o Node aponta o `throw`; numa promessa rejeitada — e o
corpo de um módulo ES é uma promessa —, aponta onde o erro foi criado. E quando
quem lança é uma função do próprio Node, o `readFileSync` que não acha o
arquivo, ele aponta para dentro de `node:fs`, numa linha que ninguém escreveu;
o simulado aponta a linha do programa que chamou, que é onde está o engano, e a
trava compara só a mensagem nesse caso.

**O simulado é conferido contra o Node de verdade, e não contra a memória de
quem o escreveu.** `nodeDeVerdade.ts` roda o mesmo programa no `node` da
máquina, numa pasta temporária, e as travas comparam saída, erro e a pasta
depois. São três: os enganos que as lições mostram (`nodeSimulado.test.ts`),
cada exemplo da teoria (`exemplosDeJavascript.test.ts`), e cada solução de
referência dos laboratórios (`laboratoriosDeJavascript.test.ts`). Se os dois
discordarem, o laboratório aprova um programa que lá fora faria outra coisa.

**A análise pede uso, e não a palavra.** Função que ninguém chama não conta;
`let` que nunca muda não mostra a diferença para `const`; método de seta não
tem `this`; `reduce` sem valor inicial estoura no dia em que o arranjo
filtrado vier vazio. E o `fs` se chama dos dois jeitos — `fs.readFileSync` e
`readFileSync` sozinho, depois de `import { readFileSync }`, que é o que a lição
ensina. A primeira versão só via o primeiro, e `javascriptAnalise.test.ts`, com
um caso que passa e um que quase passa por conta, achou.

**O terminal mostra o comando, e a lateral mostra a pasta depois.** O painel da
direita é um terminal com `~/projeto$ node programa.js` em cima da saída, porque
o requisito 7 pede um programa executado **fora** do navegador, e a primeira vez
diante do terminal do clube não deveria ser a primeira vez que se vê aquilo. O
JSON que o programa gravou aparece na lateral como ficou, e o arquivo que ele
criou aparece também: gravar só se confere abrindo o arquivo. Não há campo de
entrada — o programa de linha de comando daqui lê de arquivo, que é o que o
requisito 6 ensina.

**O laço que escreve sem parar enche a saída antes do prazo.** A saída é
cortada em vinte mil caracteres, e o corte diz por quê: um `while` cuja condição
nunca muda, com um `console.log` dentro, é o primeiro laço sem fim de todo
mundo, e "a saída foi cortada" sozinho deixaria a pessoa achando que o defeito é
o tamanho.

**A CC-FE004 roda a página de verdade, e a página não fala com a
plataforma.** O laboratório tem três arquivos — `index.html`, `estilo.css` e
`script.js` — e uma prévia sem servidor por trás: não há de onde baixar a folha
e o script que a página chama. `paginaViva.ts` os põe **no lugar em que a
pessoa os chamou**: a folha como `<style>`, o script como endereço `data:` com o
texto dentro. Embutido no fim, ele apagaria o primeiro erro de DOM de todo
mundo — o script no `<head>` sem `defer`, que roda antes de o `<body>` existir;
um `<script>` embutido perderia o `defer`, e o `data:` o mantém. O painel
Elementos desenha as duas tags como a pessoa as escreveu.

A prévia é um `iframe` com `sandbox` **sem** `allow-same-origin`: o script de
quem estuda roda numa origem opaca e não alcança a sessão nem o armazenamento
da plataforma. Tudo atravessa por `postMessage`, e a tela só ouve o que vem
daquele `iframe` — uma mensagem com cara de parada que chegue de outra janela
não vira descoberta, e `LaboratorioDeDom.test.tsx` cobra.

**O bastidor entra antes do que a pessoa escreveu.** `paginaViva.harness.js`
mora logo depois do `<head>`: anota o `console.log` com a forma do console do
navegador (`(3) [72, 38, 55]`, `<li#total>`), o erro com o arquivo e a linha, a
promessa rejeitada sem ninguém tratando ("Uncaught (in promise) TypeError:
Failed to fetch"), e o envio de formulário que ninguém impediu — que ele
impede, mas anota como recarga, e a prévia remonta a página: o efeito que a
pessoa vê é o de verdade, e a conferência sabe que aconteceu.

**A BrasilAPI responde de uma cópia guardada, e quem responde é a
plataforma.** `brasilApiGuardada.ts` tem os 27 estados e os feriados nacionais
de qualquer ano entre 1900 e 2199, calculados pela Páscoa como a API calcula,
com o 404 dela fora do intervalo. O `fetch` da página pergunta ao anfitrião por
mensagem e a resposta chega 120 ms depois — sem a espera, o "Carregando…" do
módulo 7 nunca apareceria. A página não sai para a internet por dois motivos:
o resultado tem de ser o mesmo todo dia, e a conferência não pode depender da
rede do computador do clube. "Sem conexão", no painel Rede, faz o `fetch`
rejeitar com "Failed to fetch", que é o que o requisito 5 manda tratar.

**A conferência roda a página, e a variante separa o certo do decorado.** Cada
meta lê o resultado de cenários — a página montada de novo num `iframe`
escondido, com cliques, digitação e leituras que o bastidor faz. Há muitos
scripts certos para a mesma tela, então o que se confere é o que aparece. E
quem escreveu `5` no contador ou os catorze feriados à mão acerta a página da
lição: a variante muda a página ou as constantes antes de rodar, e o decorado
erra a de seis avisos e o ano de 2025. O jsdom não faz o `<script>` externo
bloquear a leitura, então "o script mora no lugar certo" é conferido lendo o
HTML, e não rodando.

**A parada anota, e não congela.** No navegador de verdade o programa para na
linha. A prévia não tem como segurar a página no meio, então a linha ganha uma
chamada ao bastidor que anota as variáveis daquele instante, e o painel Fontes
mostra cada passagem — o que o navegador mostraria se tivesse parado, e a
teoria diz isso com essas palavras. A chamada entra **na mesma linha**, para o
número do erro continuar batendo com o que a pessoa vê, e lê cada variável sem
estourar a zona morta de um `let` ainda não declarado.

**Esperar é esperar a página terminar, e não um número de milissegundos.**
O passo `esperar` do bastidor esperava a rede e mais uns dez milissegundos. A
troca de rota do roteador é uma transição, e o React a desenha em fatias —
cada uma um `setTimeout` de zero no jsdom e uma mensagem de `MessageChannel`
no navegador —, com a tela nova entrando só na última. Com a máquina ocupada
as fatias demoram, e a leitura pegava a tela de antes: o `ci.yml` de `main`
reprovou a CC-FE007 com "A tela do evento mudou", com a página certa e um
merge que só trazia imagens. É flake só na aparência: num computador lento
do clube, o "Conferir" diria o mesmo à pessoa. O bastidor conta o
`setTimeout` curto que a página agenda (até 4 ms) e as mensagens que ela
manda por `MessagePort`, e `assentar` espera os dois acabarem, com o mesmo
teto de três segundos. Os temporizadores do próprio bastidor usam o
`setTimeout` de antes da troca, senão a espera contaria a si mesma.

**A setinha de escolher fica em toda guia**, como no navegador: escolher na
página é o caminho mais curto até Elementos, e quem está no Console não deveria
precisar abri-la antes. Ela nasceu só na guia Elementos, e o roteiro no
Chromium não a achou.

**A trava que clica roda a conferência no jsdom.** O jsdom não executa o
`srcdoc` de um `iframe` com sandbox, e `LaboratorioDeDom` recebe por
`rodarCenario` quem roda cada cenário — na tela, a página escondida; na trava,
`rodarPaginaNoJsdom` com a mesma página montada. As soluções de referência
moram em `referenciasDaCcFe004.ts`, como as da CC005, para a trava de motor e
a que clica escreverem o mesmo texto. As nove venceram também no Chromium, com
os `iframe` de verdade.

**Os exemplos da teoria rodam na mesma página viva.** `exemploComo: 'dom'`
desenha o código e, ao lado, a página do tópico com o script dele rodando e o
console embaixo; `exemplosDeDom.test.ts` roda cada um no jsdom, cobra que
nenhum dê erro e que o console diga o que o tópico declara. Achou o primeiro na
primeira execução: comparando com `<`, Paraná sai **antes** de Paraíba — o
`n` vem antes do `í` no código —, e a lição tinha escrito a ordem de cabeça.

**A CC-FE005 compila com o `tsc` de verdade, e ele só chega a quem abre a
vereda.** É a regra da CC002 e da CC005: o motor que confere é o que o
computador do clube vai usar, e um verificador de tipos escrito aqui
discordaria do TypeScript no primeiro caso que ninguém previu. O pacote é
Apache-2.0 e passou a `dependencies`, porque agora vai para quem usa a
plataforma. Tem nove megabytes: `typescriptWorker.ts` o importa na primeira
compilação, e cada `lib.*.d.ts` vira um pedaço baixado só quando uma
compilação o pede. Por isso os workers saem como módulo ES (`worker.format`
no `vite.config.ts`): o IIFE de fábrica recusa o import sob demanda, e todos
os workers já eram criados com `type: 'module'`.

`compiladorTs.ts` não importa o `typescript`, recebe o módulo — a tela que só
desenha a lição não o arrasta. As travas o leem do `node_modules` por
`compiladorNoNode.ts`, com as mesmas mensagens.

**As mensagens são as do próprio pacote, em português, e uma vem quebrada.**
`setLocalizedDiagnosticMessages` existe e não está nos tipos; `emPortugues` a
chama. A TS2820 — o "Diretor" com maiúscula do módulo de união — chega no
pacote com o primeiro valor perdido e os outros trocados: "O tipo '' não pode
ser atribuído ao tipo "Diretor" 'Cargo'". É a mensagem que aquela lição
existe para mostrar. `TRADUCOES_CONSERTADAS` a corrige, e
`exemplosDeTypescript.test.ts` confere a frase inteira.

**O programa roda no Node simulado, e o compilador só vê o que ele tem.** O
`.js` gerado roda no `nodeSimulado` da CC-FE003. Declarar o `@types/node`
inteiro diria ao compilador que existe o que o simulado não tem, e o programa
passaria pela verificação para estourar ao rodar. `tiposDoNodeSimulado.ts`
declara o `console`, o `process`, os temporizadores, o `fs` e o `path` que
ele de fato tem. Sem `lib` no tsconfig, o TypeScript escolheria a versão com
`.full`, que traz o DOM: fica a mesma versão sem o navegador, senão um
`document` passaria.

**O `tsc` avisa e não impede, e o terminal mostra isso.** Com erro de tipo, o
`tsc` de fábrica aponta e gera o `.js` mesmo assim, e o `node` roda o que foi
gerado. É o comportamento de verdade, e é a lição: `tsc && node programa.js`
não chega ao `node` porque o `tsc` sai com código diferente de zero, e
`noEmitOnError` faz o erro segurar a saída. O botão Executar **digita** essa
linha no terminal, em vez de esconder o que roda. Sem tsconfig, o `tsc`
mostra a ajuda; com o nome do arquivo na linha, ignora o projeto e compila
sem modo estrito — as duas coisas que o `tsc` de verdade faz.

Com `noEmitOnError`, a emissão devolve de novo os erros da verificação, e
somar as duas listas dizia "Encontrados 2 erros" de um erro só. Quem viu foi o
Chromium, no laboratório do campori. `compilarPasta` tira as repetições.

**Duas leituras do mesmo código.** O painel de Problemas é o compilador lendo
a cada pausa da digitação, como o editor do clube; o terminal é o `tsc` e o
`node` rodados. As tarefas leem as duas, e a saída só vale se o `tsc` e o
`node` rodaram sobre as fontes de agora — o `node` roda o `.js` do último
`tsc`, e um `.ts` mexido depois dele é outro programa (`saidaDeAgora`).

**Contar o que foi escrito, e não só se compila.** "Sem erro" passa num arquivo
cheio de `any`, e "o parâmetro tem tipo" passa num arquivo sem função.
`analiseTs.ts` lê a árvore do próprio compilador e conta os parâmetros sem
tipo, as interfaces, as uniões, os genéricos, o `any` escrito, o `as`, o `!`
e o `@ts-ignore`. Os três últimos e o `any` são o atalho que todo mundo tenta,
e cada tarefa que pede eliminar o erro os recusa: calar não é resolver.

**O programa a converter é o da CC-FE003, pela referência.** O requisito 6
pede o programa da vereda anterior, e o que a pessoa entregou lá não fica
guardado depois da entrega. A lição parte do programa de referência do
ranking da gincana, que faz a mesma coisa, com a mesma saída.

**A CC-FE006 roda o React de verdade na página viva da CC-FE004.** O projeto
é o que o `npm create vite` deixa — `index.html` com a `<div id="root">`,
`main.tsx` que monta o `App`, os componentes em `.tsx` —, e o `index.html`, o
`main.tsx`, a folha e o `dados.ts` chegam só de leitura: a lição é o
componente. `compiladorReact.ts` verifica com o TypeScript da CC-FE005 e as
declarações de verdade (`@types/react`, `@types/react-dom`, `csstype` e as do
`react-router-dom`), que o worker baixa só na primeira compilação de React, e
transforma cada arquivo em CommonJS com `jsx: react-jsx`. `paginaDeReact.ts`
troca o script do `index.html` pelos arquivos de navegador dos mesmos pacotes
(servidos pela plataforma por `?url`; nas travas, postos dentro da página), o
carregador `paginaDeReact.runtime.js` e cada módulo, e o resto é a página viva
de sempre — o mesmo bastidor, a mesma BrasilAPI guardada, os mesmos cenários.

**O roteador da prévia é montado, e não copiado.** O React 18 publica o arquivo
de navegador que a prévia carrega como `<script>`; o roteador publicava até a
versão 6 e deixou de publicar na 7. `scripts/roteadorDoNavegador.mjs` monta o
`react-router-dom` instalado num arquivo só, com o React e o ReactDOM lidos da
janela, e o `copiar-assets.mjs` o grava em `public/react/` antes do servidor e
da construção. Levar o React junto seria pôr dois na página, e o contexto que o
`HashRouter` cria não chegaria no `Link`. `roteadorDoNavegador.test.ts` cobra
isso e cobra que o arquivo seja o da versão que o package-lock fixa.

**A plataforma e a vereda estão na versão 7 do roteador, juntas.** Na 6 o
`npm audit` acusava quatro avisos, um deles de gravidade alta (redirecionamento
aberto pela barra invertida no `Link`), e o conserto só saiu na 7. Subir só a
plataforma deixaria a lição ensinando a versão que a própria Trilha.Web() já
não usa, e a frase "o mesmo que a própria Trilha.Web() usa" passaria a ser
falsa. Na 7 o `HashRouter` não tem mais `future`: as duas chaves que a 6 pedia
para calar os avisos viraram o comportamento normal. Por isso elas saíram do
`main.tsx` das lições — continuar com elas seria um erro de tipo no painel de
Problemas, num arquivo que a pessoa não escreveu.

A 7 também confere, antes de cada navegação, se o destino é da mesma origem
que a página. Na prévia o destino é `about:srcdoc#/rota` e a página é a base de
mentira que o carregador dá ao `URL` (`http://localhost:5173/`), e as duas
pareceriam de origens diferentes: toda rota parava em "External navigation is
not allowed", com a lição certa. O carregador trata as duas como o mesmo lugar,
só quando a base é a de mentira. As travas da CC-FE006 e da CC-FE007 que
seguem rotas pegam isso: sem a regra, reprovam as seis.

Os tipos da 7 moram em arquivos com um código no nome (`data-DNyB6ouY.d.ts`)
que muda a cada versão. Por isso a pasta deles vai inteira
(`PASTAS_DE_DECLARACAO`), e não arquivo por arquivo: escrita à mão, a lista
quebraria na primeira atualização do roteador. `compiladorReact.test.ts` cobra
que o roteador tenha tipo de verdade — `Link` sem `to` é erro, e não `any`.
Pasta vazia deixaria todo import do roteador sem tipo e o compilador passando.

Três decisões dele erram calado se invertidas:

- **a página roda com erro de tipo**, porque o Vite não espera a verificação; o
  painel de Problemas é o editor sublinhando. Só o erro de sintaxe a segura,
  com a tela vermelha do Vite por cima;
- **o `react/jsx-runtime` é um calço** que repassa ao `createElement` com os
  filhos como argumentos — `jsx` com um, `jsxs` com a lista espalhada. O React
  de desenvolvimento só confere a chave dos filhos que recebe como argumento:
  repassar `props.children` inteiro calaria o aviso de chave que a lição 5 lê;
- **o React é o de desenvolvimento**, dez vezes maior, porque é o que avisa da
  lista sem chave, do campo descontrolado e do `class`, e duas tarefas leem
  esses avisos.

**O roteador não roda num `about:srcdoc` sem dois consertos.** O `pushState`
do `HashRouter` resolve `#/rota` contra a base que o `iframe` herda de quem o
abriu, aponta para fora da origem opaca e é recusado — o `<Link>` caía num
`location.assign` que saía da página. A página leva `<base href="about:srcdoc">`.
E o roteador monta cada rota com `new URL('/rota', location.href)`, que contra
`about:srcdoc` é "Invalid URL": a primeira tela já saía em branco. O carregador
troca o `URL` por um que, **só** com base `about:`, usa uma base de mentira com
caminho. Quem viu os dois foi o Chromium; o jsdom das travas roda com o mesmo
endereço, `about:srcdoc`, e tropeçava igual. `BrowserRouter` não serve na
prévia, e a lição diz por que o `HashRouter` é o que a própria plataforma usa.

**O bastidor passou a servir aos dois laboratórios.** O campo se escreve pelo
setter do protótipo, e não por `el.value =`: o React guarda o último valor que
pôs num campo controlado, e um `el.value =` atualizaria a lembrança junto — o
`input` chegaria sem diferença e o `onChange` não dispararia. O console troca
`%s` como o do navegador, senão o aviso de chave sairia com "%s%s" no meio. A
barra de endereço acompanha o `pushState`, que não dispara `hashchange`. Os
arquivos da pessoa, para a linha de cada log, vêm da configuração; sem ela,
valem os `script*.js` da CC-FE004.

**A linha do erro volta ao `.tsx` pelo mapa de fontes.** O JSX gerado não fica
nas linhas do escrito, e a pilha que chega ao bastidor aponta o gerado. O
navegador de verdade traduz pelo mapa que o Vite serve; aqui quem traduz é a
tela, com o mapa que o TypeScript gerou (`mapaDeFontes.ts`) — na linha da
entrada do console, na pilha de componentes escrita no aviso, e no motivo das
tarefas.

**A tarefa confere a tela, e a árvore só onde a tela não responde.** A lista
montada pelo `document` aparece igual à descrita no JSX; o cartão que importa
os dados sozinho desenha certo; o título escrito no corpo do componente muda
certo. Para essas três, `analiseReact.ts` lê a árvore. O resto é cenário, com
variante trocando o `dados.ts`, e os caminhos errados que cada lição existe
para mostrar têm trava própria: a chave na posição deixa a marca de feito pular
para a vizinha, o efeito sem lista salva a cada letra da busca, o `fetch` sem
conferir `resposta.ok` deixa o 404 passar calado.

**O exemplo da teoria de React não é a página viva.** Montá-la pediria o
compilador de nove megabytes só para ler a teoria. O quadro mostra a página
linha a linha, e `exemplosDeReact.test.ts` compila cada exemplo, roda com o
React de verdade e compara — e cobra também zero problema e zero aviso, porque
o exemplo não pode ensinar o que o laboratório recusa. Ela achou um na primeira
execução: `presentes === 1` com `presentes` constante 4 é comparação que o
TypeScript recusa.

**A CC-FE007 não ensina ferramenta nova, e a aplicação é uma só.** O React é o
da CC-FE006, o TypeScript é o da CC-FE005, o Git é o da CC003: o que ela
ensina é o que liga os três, como a CC006 do lado da tela. A aplicação é a
agenda do clube — os eventos, a tela de cada evento e os feriados da
BrasilAPI —, e as versões dela moram em `agendaDoClube.ts`, uma por etapa: a
referência de uma lição é a partida da seguinte, e a trava confere que cada
uma fecha a outra. O laboratório de publicação põe no ar o repositório que as
lições de React deixaram, e o terminal guarda esse mesmo repositório, com a
data de cada pedaço. Um projeto à parte para cada tela ensinaria que cada
etapa acontece num programa de mentira.

**O responsivo se confere lendo a folha, e não rodando a página.** O jsdom não
avalia `@media` nem calcula largura, então "uma coluna no celular" rodado ali
seria verde em qualquer folha. `cssSimples.ts` lê as regras, a faixa de cada
consulta de mídia e o valor de uma propriedade numa largura dada — 375 e 1280
—, e as metas perguntam isso: a viewport no `index.html`, nenhuma largura fixa
maior que o celular, as colunas da `.lista` nas duas larguras e o cabeçalho
que empilha. `auto-fit` conta como zero colunas, de propósito: o número
depende da largura dos cartões, que a folha sozinha não diz.

**A publicação é o site do repositório, e as três armadilhas acontecem de
verdade.** `LaboratorioDeHospedagem` tem o código, as execuções da esteira e a
configuração do Pages, e numa guia ao lado o site publicado. O repositório
chega com um `evento.lugar` que o `npm run dev` deixava passar e o `tsc -b` do
build recusa — com o registro da execução dizendo o arquivo, a linha e o TS —;
publicar pelo ramo entrega o `index.html` pedindo `/main.tsx`; e a base de
fábrica deixa a página **em branco**, com o 404 só no console. É a página viva
da CC-FE006 quando funciona, e `paginaDoSite` monta a branca quando não: a
armadilha só custa se a tela mostrar o que de fato se vê. Calar o compilador
com `any` ou `@ts-ignore` deixa a esteira verde e a tarefa do build vermelha
(`caladoNoRepositorio`), e o link público só conta com visitas a um site que
funciona — pela barra de endereço, que é por onde o examinador chega, e é
também por onde a trava que clica chega, porque o `iframe` com sandbox não
roda no jsdom.

**O histórico chega com quinze, e o `git add .` chega a dezesseis.** O
requisito 5 pede vinte commits em cinco dias, e a plataforma não faz o
calendário andar: a agenda foi escrita em quatro dias, com quinze commits, e a
lição é o quinto, com cinco mudanças sem commit em cinco arquivos. Um commit
por mudança chega aos vinte e aos cinco dias juntos; o `git add .` chega aos
cinco dias com dezesseis — é a conta que separa os dois caminhos sem a trava
precisar adivinhar intenção. Os passos de `umAssuntoPorCommit` e
`mensagensQueDizem` deixaram de citar o `entrada.py` do almoxarifado: as duas
veredas os usam, e o passo a passo de uma não pode mandar abrir o arquivo da
outra.

**O README de um site traz o link, e uma decisão traz o que foi descartado.**
`leiameComLink` cobra o endereço público — sem ele, quem só queria ver a agenda
acha que precisa construí-la —, e o README se instala com `npm install` e roda
com `npm run dev`, com verificações próprias e não as do almoxarifado, cujos
passos falam de Python. O registro das decisões é o `DECISOES.md`: três seções,
cada uma dizendo o porquê **e** a alternativa (`decisaoCompleta`). Sem a
alternativa é descrição, e a trava tem o registro descritivo como caso que
reprova.

**O mapa de telas se percorre inteiro, e o rascunho tem por onde tocar.** O
caderno da proposta (`projetoDeInterface.ts`) não confere gosto: confere que
toda tela se alcança a partir da primeira, que é a de entrada, que cada tela
que leva a outra tem no rascunho um bloco que leva — menu, lista de cartões,
botão —, e que alguma tela prevê a mensagem de erro, que é o estado que
ninguém desenha e que o requisito 3.5 cobra depois. A aprovação antes de
programar é o `comecouAntes` da CC006. Na apresentação, a janela estreitada e
as capturas de tela existem como opções, porque são o que todo mundo pensa
primeiro; só o celular de verdade fecha, e captura não é plano B.
