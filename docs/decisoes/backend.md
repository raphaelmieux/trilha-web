# Back-end: CC-BE001 a CC-BE006

Express, ASP.NET Core, Java, pandas, R e o projeto de servidor.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**O servidor da CC-BE001 é o Express 5 escrito aqui, e conferido contra o
Express 5 de verdade.** O navegador não abre porta 3000 nenhuma, e o Express
de verdade vive de soquete e de quarenta pacotes. O que a vereda ensina é o
que se vê de fora — qual função responde a qual pedido, em que ordem os
middlewares rodam, o que volta quando ninguém responde, quando o erro é
tratado e quando derruba —, e isso mora em `servidorSimulado.ts`: o `http`, o
roteador, `express.json`, o tratador final com a página "Cannot GET" e o
ETag, e a sintaxe de caminho do Express 5 em `rotasDoExpress.ts`, que é a que
derruba o `app.get('*')` de tutorial antigo antes de o servidor ouvir.
`servidorSimulado.test.ts` sobe cada programa nos dois — aqui e no `node` da
máquina, com o `express` instalado como dependência de desenvolvimento, numa
porta livre trocada por um script que roda antes — e compara código,
cabeçalhos, corpo e terminal. A pilha do erro fica com as linhas do programa
da pessoa, e o lugar do erro que nasce dentro do Express aponta a linha que o
chamou, e não o `node_modules`: é a exceção declarada da comparação.

O processo não acaba quando o programa ouve numa porta: `iniciarNode` devolve
o processo vivo, e `pedir` é a única porta por onde o pedido chega — o laço de
eventos anda até a resposta sair. A rota sem `res.send` deixa o cliente
esperando com o servidor de pé; o erro que ninguém tratou derruba o processo,
e o pedido seguinte é recusado. São três coisas diferentes, e o cliente de
testes mostra três coisas diferentes. No navegador o processo mora num worker
(`servidorWorker.ts`) que vive entre os pedidos, com o prazo de
`servidorRuntime.ts` valendo para subir e para cada pedido.

**O `node:sqlite` é o sql.js, e não o SQLite do Pyodide.** O `DatabaseSync` é
síncrono, e doze megabytes de outra linguagem para responder a um JavaScript
seria pagar o motor inteiro pelo SQLite que vem dentro dele. O sql.js é o
mesmo SQLite em um megabyte, baixado só quando o programa importa
`node:sqlite`. O banco aberto por nome volta como bytes e sobrevive à
execução seguinte — é o requisito 4.4 —, e o `:memory:` não. Três decisões
erram calado se invertidas: a declaração é preparada de novo a cada uso, porque
exportar o banco fecha as declarações por dentro; o pragma de chave estrangeira
é religado depois de cada exportação, que o volta ao padrão; e `undefined` não
se liga a parâmetro nenhum — é o `req.body.nome` que não veio, e o Node recusa
em vez de gravar nulo.

**Os nove laboratórios da CC-BE001 são uma API só, e o servidor de pé não
muda sozinho.** Todos abrem a mesma janela (`LaboratorioDeServidor`): o
editor com a pasta do projeto, o terminal embaixo e o cliente de testes ao
lado, que pede ao localhost:3000. Cada lição parte da solução de referência da
anterior (`referenciasDaCcBe001.ts`), e a API dos membros do clube vai
crescendo. A primeira coisa estranha de um servidor é que o comando não
termina: `npm start` deixa o terminal sem prompt até o Ctrl+C, e mudar o
código não muda o que está respondendo. Por isso o pedido do cliente guarda
**as fontes do servidor que respondeu**, e a meta que pede o efeito de uma
mudança só aceita o pedido de uma subida feita depois dela. O terminal
(`terminalDoServidor.ts`) não roda nada, só diz o que subir. O `ls` esconde o
`.env`, como todo terminal, e a lição de ambiente conta com isso.

As tarefas leem duas coisas, como na CC-FE004. A **conferência** sobe o
programa de agora num processo escondido e manda os pedidos de cada cenário. A
**variante** troca os dados ou o `.env` antes de subir: a lista escrita dentro
da rota acerta o clube e erra a outra lista, e a chave escrita no código passa
na porta e não passa na chave. O **gesto** é o que a pessoa fez no cliente e no
terminal. Cada caminho errado que uma lição existe para mostrar tem trava
própria: o id comparado como texto, o middleware depois das rotas, o
`splice(-1)`, o corpo inteiro gravado com o `admin` do cliente, os membros
inseridos a cada subida, o `--env-file` esquecido. E cada referência é conferida
contra o Express de verdade em todo cenário. Na trava que clica, o servidor
sobe na mesma thread (`servidorNaMesmaThread.ts`), porque o jsdom não sobe
worker de módulo.

**O exemplo da teoria da CC-BE001 é a troca, e não o terminal.** Um servidor
não escreve a resposta na tela: ele a manda pela rede, e o terminal só diz
que subiu. `exemploComo: 'servidor'` mostra o código ao lado do que o
cliente de testes recebe, e `exemploPedidos` diz o que se pede a ele. A
transcrição mora em `exemploSaida`, e a monta `transcrever`, em
`exemploDeServidor.ts`: o comando, o terminal, e cada pedido com o código e o
corpo. O JSON vem arrumado para caber, com objeto raso numa linha e lista com
um item por linha. `exemplosDeServidor.test.ts` sobe cada exemplo no simulado
e cobra a transcrição caractere por caractere. Depois sobe no Express de
verdade e cobra as mesmas respostas, senão a lição mostraria uma troca que o
computador do clube não faria.

O exemplo é a cantina — lanches, preço —, e não os membros do clube que os
laboratórios constroem: exemplo que fosse o exercício viraria cópia. E um
exemplo está errado de propósito, o do `splice(-1)`, que apaga o suco de caju
ao remover um id que não existe. O aviso embaixo dele diz que é de propósito
e o que falta. Mostrar o defeito rodando ensina mais do que descrevê-lo, e a
trava confere que ele de fato acontece.

**A CC-BE002 roda num simulador de C#, e o CI o confere contra o .NET de
verdade.** O dono da plataforma escolheu o caminho das veredas de Dart, de
Kotlin e de Swift: um interpretador do pedaço da linguagem que a vereda
ensina, em TypeScript (`csharpLexico.ts`, `csharpSintaxe.ts`,
`csharpTipos.ts`, `csharpAnalisador.ts`, `csharpExecucao.ts`, juntados em
`csharpSimulado.ts`), e a biblioteca do .NET escrita em C# por cima
(`bibliotecasCsharp.ts`), com os corpos em `csharpNativos.ts`. O `ci.yml`
instala o SDK 8.0.134 e `csharpSimulado.test.ts` roda cada caso nos dois
(`EXIGE_DOTNET`); `csharpDeVerdade.ts` prende a versão com um `global.json`,
porque a imagem do runner já traz SDKs mais novos e o `dotnet` escolhe o mais
novo que achar.

**O computador é o do clube, e ele fala português pela metade.** O
compilador do .NET é traduzido: num computador em português ele escreve
`error CS1003: Erro de sintaxe, "," esperado`, e o simulador também — o dono
da plataforma decidiu, pelo motivo do TypeScript da CC-FE005. O runtime não é
traduzido: a exceção sai `Unhandled exception. System.FormatException: The
input string 'abc' was not in a correct format.`, em inglês, nos dois. E a
cultura é pt-BR, também por decisão: `Console.WriteLine(3.5)` escreve `3,5`,
dinheiro sai `R$ 10,50`, e `double.Parse("3.5")` devolve **35**, porque o
ponto é separador de milhar — a armadilha que todo programa brasileiro
encontra uma vez, e que acontece aqui de verdade. O teste liga as duas
coisas com `LANG` e `DOTNET_CLI_UI_LANGUAGE`, e desliga o servidor de
compilação antes, porque ele guarda a língua de quando subiu.

As mensagens em português têm as aspas do tradutor, e elas não são
uniformes: `‘string’ não contém uma definição para "Tamanho"` mistura aspas
curvas simples e retas duplas na mesma frase, e o CS8604 usa simples onde o
CS0029 usa duplas. Elas estão em `MSG` e `AVISO`, copiadas do compilador, e
nenhuma foi escrita de memória.

**Os números foram medidos, e não lembrados.** `csharpValores.ts` escreve o
`double` com os algarismos mais curtos que voltam ao mesmo número, e passa à
notação científica a partir do expoente 17 e abaixo de -4 (o `float`, a
partir do 9); o empate exato no `F2` vai para o par (`0,125` vira `0,12`,
porque o formato lê o valor exato do `double`); o `decimal` guarda a escala
(`10.50m` escreve `10,50`, e `10.50m / 3` dá `3,50`). E o `N` e o `P` sem
casas usam **três** em pt-BR no Linux — `1.234,500`, `25,600%` —, porque é o
que o ICU diz da cultura; no Windows seriam duas. O simulador segue o Linux,
que é contra quem ele é conferido.

**O `dotnet run` escreve os avisos, e eles são metade da lição.** O projeto
do `dotnet new console` liga `<Nullable>enable</Nullable>`, e a primeira
coisa que todo iniciante vê é `string nome = Console.ReadLine();` compilar
com o CS8600, e a classe com `public string Nome { get; set; }` compilar com
o CS8618. O analisador faz uma versão pequena da análise de nulo do
compilador: o estado de cada local dentro do método, estreitado por
`if (x != null)`, pelo `is not null` e pelo uso. Depois do CS8600 o local
continua talvez nulo — o compilador não o considera consertado pelo aviso —,
e usá-lo dá CS8602.

**A tentativa de uma sobrecarga não pode deixar rastro.** Para escolher entre
`WriteLine(int)` e `WriteLine(object)`, o analisador analisa cada argumento em
silêncio antes de decidir. A primeira versão silenciava só os problemas, e a
tentativa mudava o resto: declarava o `out var n` e o `is Conselheiro c` (a
passada de verdade os achava declarados e dava CS0128), marcava o `int x;`
como atribuído (o CS0165 nunca saía) e o `nome` como conferido (o CS8602
nunca saía). Hoje toda tentativa passa por `tentativa`, que analisa num
escopo jogado fora e devolve o estado de atribuição e de nulo ao de antes.

**Os diagnósticos se comparam como conjunto.** O compilador os escreve na
ordem em que as fases os acham — o CS0163 de fluxo depois dos de tipo,
mesmo estando antes no arquivo —, e o simulador os põe por linha e coluna,
que é como se leem. Comparar em ordem reprovaria o certo.

**`Task` e `Task<TResult>` são um tipo só na biblioteca.** Declarados como
dois, os dois se registravam com o mesmo nome, o de baixo virava mãe de si
mesmo, e todo laço que sobe pela herança girava para sempre: `Task.Delay(1)`
travava o analisador. Hoje é um `Task<TResult>`, que sem argumento é o
`Task` — e toda subida pela herança se protege de laço, porque uma
declaração errada não pode travar a aba de quem estuda.

O que o simulador não faz, e diz que não faz: a estrutura escrita por quem
estuda é copiada por referência, e não por valor; o `long` mora num número
do JavaScript, que guarda 53 bits; e o `async` roda até o fim na hora da
chamada, então duas tarefas esperando ao mesmo tempo não se intercalam. A
pilha da exceção traz só os quadros do programa, e não os do .NET por
dentro. Membro que existe no .NET e não está aqui é recusado como **limite
do simulador**, em português (`MEMBROS_REAIS`), e não como erro do programa.

**O servidor da CC-BE002 é o ASP.NET Core 8 escrito aqui, e conferido contra
ele.** O Minimal API mora em `aspnetSimulado.ts`, por cima do simulador de C#:
as assinaturas em `bibliotecasAspNet.ts`, como texto C#, e os corpos como
nativos que o executor recebe pela opção `nativos`. O programa roda de cima
para baixo até o `app.Run()`, que sai como `Ouvindo` pelo topo; as lambdas
das rotas continuam enxergando as variáveis do `Program.cs`, e cada pedido é
uma chamada a uma delas. `aspnetSimulado.test.ts` sobe cada caso de
`casosDoAspNet.ts` aqui e no ASP.NET de verdade (`aspnetDeVerdade.ts`, no
`ci.yml`, com o mesmo `EXIGE_DOTNET`), e compara o código, o tipo do
conteúdo, o `Location`, o `Allow`, o corpo e o terminal. Os casos levam os
dois `appsettings` do `dotnet new web` (`CONFIGURACAO_DO_MODELO`): sem eles o
log do ASP.NET fica em `Information` e cada pedido escreve quatro linhas.

Cinco regras do ASP.NET que erram calado se escritas do jeito óbvio:

- **ganha a rota mais específica, e não a primeira** (`rotasDoAspNet.ts`): o
  pedaço escrito vence o parâmetro com restrição, que vence o sem ela, e
  duas igualmente específicas são o `AmbiguousMatchException`. A restrição
  que não casa é 404, e não erro de conversão;
- **o parâmetro diz de onde vem, na ordem do `RequestDelegateFactory`**: o
  nome que está na rota, o tipo simples na busca, o serviço registrado no
  contêiner, o resto no corpo. É por isso que esquecer o `AddScoped` num GET
  dá "Body was inferred but the method does not allow inferred body
  parameters" — e dá em **todas** as rotas, porque o ASP.NET as monta juntas
  no primeiro pedido;
- **a raiz sai pelo tipo de verdade, e o que está dentro pelo declarado**: a
  lambda que diz devolver `Pessoa` manda o `Diretor` inteiro, e as
  propriedades da filha vêm antes das da mãe;
- **o JSON é o da web** (`jsonDoDotnet.ts`): camelCase pela regra do .NET
  (`URLBase` vira `urlBase`), número entre aspas lido como número, nome sem
  diferença de maiúscula, e o erro de sintaxe com o `Path` de onde o
  conversor estava e a posição contada em bytes de UTF-8;
- **o contêiner confere no `Build()`, no `Development`**: serviço que depende
  de quem ninguém registrou e singleton que guarda um scoped derrubam a
  subida com o `AggregateException` do .NET, e o scoped pedido à raiz é
  recusado.

A página de erro do `Development` e o log trazem os quadros do programa e
não os de dentro do ASP.NET; a comparação fica com o arquivo e a linha,
porque os nomes que o compilador dá às lambdas (`<>c.<<Main>$>b__0_6`)
dependem de quais capturam variável, e aqui saem pela ordem das rotas.

Três defeitos do simulador de C# apareceram escrevendo o servidor, e valiam
para todo programa: o `using` nunca chamava o `Dispose`; o genérico escrito
na chamada (`GetRequiredService<Contador>()`) era ignorado, e com ele o
`where` (o CS0311 do `AddScoped<IRepo, Repo>` com um `Repo` que não
implementa); e uma sobrecarga tentada em silêncio deixava a conversão dela
gravada na expressão — `lista.Max(m => m.Id) + 1` dava 0, porque o `m.Id`
ficava marcado para virar `decimal`. A sobrecarga com lambda também passou a
ser escolhida pelo que a lambda devolve.

**O EF Core da CC-BE002 traduz o LINQ para SQL, e o SQL roda no SQLite.**
`efCoreSimulado.ts` é o EF Core 8 com o provedor do SQLite, na parte que a
vereda ensina, e o caminho óbvio — rodar o `Where` na memória — daria a
lista certa na ordem errada: ordenar no SQLite segue a ordem dele
(maiúscula antes de minúscula, acento depois de tudo), e não a do C#. Então
a consulta vira o SQL que o EF Core escreveria, com os parâmetros dele
(`@__minimo_0`), roda no sql.js do `node:sqlite` da CC-BE001, e sai no
terminal como `Executed DbCommand`. O banco é o arquivo do `Data Source`, e
sobrevive a parar e subir o servidor. Os casos do EF moram em
`casosDoAspNet.ts`, com os outros, e `REINICIAR` entre dois pedidos é o
Ctrl+C e o `dotnet run` de novo, nos dois lados.

Seis coisas do EF Core erram calado se escritas do jeito óbvio:

- **o método do programa não traduz, e o EF Core recusa a consulta
  inteira** (`Util.Dobro(m.Idade)` no `Where`), com a mensagem dele. O que o
  tradutor daqui não sabe e o EF Core talvez saiba sai como limite do
  simulador, e não como recusa inventada;
- **o `decimal` é texto no SQLite**: ordenar e somar por ele é recusado, como
  no EF Core, porque a ordem de texto não é a de número;
- **o `SaveChanges` escreve só as colunas que mudaram**, na ordem do EF
  Core — as exclusões, as alterações e as inclusões —, e numa transação só
  quando há mais de um comando;
- **o contexto criado com `new` não escreve no log.** Só o que vem do
  `AddDbContext` usa o registro do ASP.NET; o do `OnConfiguring` usa o de
  dentro do EF Core, que não escreve em lugar nenhum. Mostrar o SQL dele
  ensinaria um terminal que o computador do clube não mostra;
- **o arquivo que já existe é perguntado se tem tabela, e o novo não**: o
  `EnsureCreated` da segunda subida escreve o `SELECT COUNT(*)` no
  `sqlite_master`, e o da primeira escreve o `PRAGMA journal_mode`;
- **a exceção no log do EF Core não tem os quadros do programa**, porque é
  escrita de dentro dele, antes de subir — e a interna do `DbUpdateException`
  nunca passa pelo programa.

E o `Date.UTC` do JavaScript lê os anos de 0 a 99 como 1900 a 1999: o
`DateTime` padrão, 01/01/0001, saía 1901 no JSON. Toda data do C# passa por
`utc`, em `csharpObjetos.ts`.

**O `dotnet test` da CC-BE002 roda dois projetos, e o que não é `public` num
não se vê no outro.** O requisito 5 pede testes automatizados, e eles moram
onde moram no computador do clube: `Clube/` é a API e `Clube.Testes/` é o
`dotnet new xunit` com `dotnet add reference ../Clube`. `xunitSimulado.ts`
compila os dois juntos, cada um com os seus `using` implícitos e o seu
`global using`, acha os testes pelos atributos e roda cada um num objeto
novo. O analisador ganhou a noção de projeto por isso — a pasta de cima do
arquivo —, porque o primeiro tropeço de quem escreve o primeiro teste é a
`class Conta` sem `public`, que é `internal` e dá CS0122 no teste.

O xUnit é o 2.4.2, que é o que o `dotnet new xunit` do SDK 8 instala, e as
mensagens do `Assert` são as dele, em inglês: o texto aponta a primeira letra
diferente com ↓ e ↑, a lista aponta o primeiro item, e o `double` sai com
dezessete algarismos — `0,1 + 0,2` aparece `0,30000000000000004`, e o `0,3`
esperado aparece `0,29999999999999999`. `xunitSimulado.test.ts` confere oito
casos contra o `dotnet test` de verdade, e quatro coisas erram calado se
escritas do jeito óbvio:

- **a ordem é a do arquivo aqui, e a de um hash lá.** O xUnit ordena os testes
  de uma classe pelo hash do nome; a comparação os põe em ordem de nome dos
  dois lados, e o simulador mostra a do arquivo, que é a que se lê;
- **`Assert.Equal(10, conta.Saldo)` é `Equal<decimal>`.** Com dois candidatos
  para o mesmo `T`, a inferência fica com o tipo para o qual o outro se
  converte — `unificar`, em `csharpTipos.ts`. Ficar com o primeiro recusava o
  teste mais comum que existe;
- **com erro nas declarações, o compilador não diz nada dos corpos.** Sem o
  `using Xunit`, o `[Fact]` não se acha e o `Assert` logo abaixo não é
  acusado: o Roslyn nem chega a conferir o corpo. O analisador lê os corpos
  calado quando há erro de declaração;
- **a pilha do `Assert.Throws` é a da exceção de dentro**, com a lambda nela e
  sem o método de teste, escrita duas vezes em volta do "Inner Stack Trace".

**Os oito laboratórios da CC-BE002 são uma janela só, e o terminal diz qual
dos três comandos.** `LaboratorioDeDotnet` é o editor com a pasta, o terminal
do `dotnet` embaixo e, nas três lições de API, o cliente de testes da CC-BE001
ao lado — o mesmo componente, `ClienteDeTestes`, porque dois clientes
divergiriam no primeiro ajuste. A lição diz o modo (`console`, `servidor` ou
`testes`), e o modo diz quais botões existem: o programa de console tem a
entrada do `Console.ReadLine()` em cima, o servidor tem o Parar, e a lição de
testes não tem `dotnet run`, porque o que se roda ali são os dois projetos.
Os três comandos são botões que **digitam** no terminal, pelo motivo do
Executar da CC-FE005: o `dotnet build` existe ao lado do `run` porque compilar
vem antes de rodar, e um programa que não compila não roda linha nenhuma.

O C# roda na mesma thread da tela, sem worker: o simulador conta passos e
para sozinho no laço sem fim, e o EF Core lê o banco pelo sql.js, que só baixa
na lição que tem servidor. As tarefas leem o código de agora — compilando,
rodando com a entrada da lição e uma variante, e subindo o servidor escondido
com o roteiro de cada uma —, e o registro do terminal e do cliente para o que
só acontece fazendo: ver o compilador recusar, ver a palavra derrubar o
`int.Parse`, ver o dado voltar depois de subir de novo. Cada caminho errado
tem trava em `metasDaCcBe002.test.ts`, e cada referência é conferida contra o
.NET de verdade em `referenciasDaCcBe002.test.ts`.

**O exemplo da teoria da CC-BE002 tem três quadros, e os três se conferem no
.NET de verdade.** `exemploComo: 'csharp'` mostra o terminal do `dotnet run`
— os avisos e os erros do compilador antes de qualquer saída, e, com erro,
nada mais, que é a lição da vereda —; `'aspnet'` mostra a troca com o cliente
de testes, pela decisão do exemplo de servidor da CC-BE001; e `'xunit'` mostra
o resumo do `dotnet test`. As três transcrições moram em `exemploDeCsharp.ts`,
e `exemplosDeCsharp.test.ts` as monta do simulador e do SDK, do ASP.NET e do
xUnit de verdade no CI. O quadro fica com o que a lição lê e tira o que muda
de máquina para máquina: a pilha da exceção (que traz a pasta de quem rodou),
as cinco linhas de registro do ASP.NET ao subir, a página de erro do
Development depois da primeira linha, e a versão e a duração do `dotnet test`.
O exemplo é a cantina, e não o clube dos laboratórios.

**A CC-BE003 roda num simulador de Java, e o CI o confere contra o JDK 21.**
É o caminho das veredas de Dart, de Kotlin, de Swift e de C#, pela escolha
do dono da plataforma: um interpretador do pedaço da linguagem que a vereda
ensina, em TypeScript (`javaLexico.ts`, `javaSintaxe.ts`, `javaTipos.ts`,
`javaAnalisador.ts`, `javaFluxo.ts`, `javaExecucao.ts`, `javaValores.ts`,
juntados em `javaSimulado.ts`), e a biblioteca escrita em Java por cima
(`bibliotecasJava.ts`), com os corpos `native` em `javaNativos.ts`. O
`ci.yml` instala o Temurin 21 ao lado do 17 que o Android pede, e
`javaSimulado.test.ts` roda cada caso nos dois (`EXIGE_JAVA`; fora do CI,
`JAVA_LOCAL` para quem tem o JDK). As expectativas foram tiradas do JDK, e
não escritas de memória.

O `javac` não tem tradução, então as mensagens saem em inglês, no formato
dele: o arquivo e a linha, a linha do código e o acento embaixo do lugar. O
computador é o do clube, em pt-BR: o `printf` escreve `3,50` e o `println`
escreve `3.5`, e o `Scanner` lê `3,5` e recusa `3.5` com
`InputMismatchException` — a mesma armadilha da CC-BE002, do outro lado.
Quatro coisas erram calado se escritas do jeito óbvio:

- **a análise de fluxo só roda na classe sem erro de tipo, e em quatro
  passadas sobre a classe inteira** — o alcançável, o atribuído, as
  exceções verificadas e as capturas, nesta ordem. A exceção não tratada só
  sai quando o método termina, então um "never thrown" da linha 21 vem antes
  de um "unreported exception" da linha 13, como no `javac`;
- **o texto do programa e o texto feito em tempo de execução são objetos
  diferentes**: o literal é a string do JavaScript, o lido do teclado é um
  `String` embrulhado, e é isso que faz `nome == "Ana"` dar `false` — a lição
  de `equals` existe para mostrar. O `Integer` guarda o cache de -128 a 127,
  pelo mesmo motivo;
- **o `HashMap` é o do Java, balde por balde**, para o `println(mapa)` sair
  na ordem que sai lá. O `merge` e o `computeIfAbsent` põem a chave nova na
  frente do balde e o `put` no fim — duas chaves no mesmo balde trocam de
  ordem conforme o método que as pôs;
- **o rastro da exceção mostra só os quadros do programa.** O `java` mostra
  também os de dentro do JDK (`java.base/...`), e a trava os tira do lado de
  lá antes de comparar.

A `NullPointerException` diz de onde veio o nulo, como o Java 21 diz — e o
nome da variável só aparece com `-g`, que é o padrão do Maven; sem ele,
`<local1>`. A conferência compila com `-g` por isso.

**O Maven da CC-BE003 é o 3.9.11, e o que se confere é a saída inteira.** O
requisito 5 pede demonstrar um gerenciador de dependências e uma ferramenta
de build, e o que se demonstra é o terminal: o cabeçalho do projeto, cada
plugin na ordem do ciclo de vida, o `BUILD SUCCESS` e, quando falha, o bloco
de `[ERROR]` com o `-> [Help 1]`. `mavenSimulado.ts` faz isso por cima do
compilador e do `java` do simulador, e `mavenSimulado.test.ts` roda as
mesmas sequências de comandos no Maven de verdade (`EXIGE_MAVEN`; fora do
CI, `MAVEN_LOCAL`) e compara linha por linha, sem as linhas de download e
de tempo dos dois lados. O `ci.yml` baixa exatamente o 3.9.11: cada
`--- compiler:3.13.0:compile` nomeia a versão de plugin que ele liga, e o
Maven da imagem do runner muda sem aviso. O `exec-maven-plugin` não vem com
o Maven — sem versão no `pom.xml` o prefixo busca a última publicada —, e
por isso as lições e os casos a fixam.

Cinco coisas erram calado se escritas do jeito óbvio:

- **as mensagens do `javac` dentro do Maven têm os nomes inteiros.** O
  plugin chama o compilador pela API `javax.tools`, que devolve a mensagem
  sem o acabamento da linha de comando: `java.lang.String cannot be converted
  to int`, `location: class clube.App`. `comNomesQualificados`, em
  `javaTipos.ts`, liga isso só durante a compilação que o Maven faz — o
  `javac` do terminal continua encurtando;
- **o `target` guarda o que foi compilado, e não o que está escrito.** Mudar
  o código e rodar `exec:java` sem compilar roda a versão de antes, e é por
  esse retrato que o plugin diz "Nothing to compile" ou "Recompiling the
  module because of changed source code". Depois de uma compilação que
  falha, o `target/classes` fica vazio, e o `exec:java` não acha a classe;
- **o computador já usou o Maven uma vez.** Os plugins estão no repositório
  local, e o que se baixa na frente de quem estuda é só a dependência do
  projeto, na primeira vez que o `pom.xml` a pede. As dezenas de downloads de
  plugin de um computador zerado ensinariam que o Maven é uma cachoeira de
  linhas, e não que ele busca o que o projeto declara;
- **o lançador do `java` fala português num computador em pt-BR**, e a
  exceção que escapa do `main`, não: "Erro: Não foi possível localizar nem
  carregar a classe principal", "nenhum atributo de manifesto principal em
  target/clube-1.0.jar", mas `Exception in thread "main"`. "Unable to access
  jarfile" vem do código em C do lançador e continua em inglês;
- **o erro de XML do `pom.xml` é o do MXParser**, com a descrição de posição
  dele — o trecho volta até o `<` mais de dez caracteres antes do começo do
  texto, e nunca mais de 65. A etiqueta fechada com outro nome é
  "Non-parseable", e o arquivo que termina com etiqueta aberta é
  "Non-readable", sem linha nem coluna.

O que o simulador não faz — site, deploy, testes em Java, plugin que não
seja `exec:java` ou `dependency:tree`, `pom.xml` sem
`<maven.compiler.release>21</maven.compiler.release>` — sai como limite dele,
`[simulador]`, em português. Sem a versão, o Maven compila como Java 8, e o
simulador só conhece o 21.

**O driver existe por causa do `pom.xml`.** `java.sql` está sempre na
biblioteca; `org.sqlite` só quando a dependência está no classpath — pelo
`pom.xml`, ou pelo jar do repositório local no `-cp` do `java`. Sem ela,
`import org.sqlite...` é `package org.sqlite does not exist` e o
`DriverManager` responde "No suitable driver found for jdbc:sqlite:clube.db".
É a lição do gerenciador de dependências inteira, e ela acontece de verdade.
O analisador passou a conferir os `import` por isso: antes, o pacote que não
existe só falhava no uso, e quem importava sem usar compilava.

**O JDBC é o sqlite-jdbc 3.47.1.0 por cima do sql.js, e as esquisitices
ficam.** `javaJdbc.ts` guarda e consulta no mesmo SQLite das CC-BE001 e
CC-BE002, e as conversões do `ResultSet` passam por ele: `getString` de um
real é o `CAST` que o SQLite faz (`7.0`, `1.0e+20`), e não uma conta em
TypeScript. As mensagens são as do driver, com o nome e a frase do
`SQLiteErrorCode` em volta da do SQLite —
`[SQLITE_CONSTRAINT_UNIQUE] A UNIQUE constraint failed (UNIQUE constraint
failed: membro.nome)` —, e o `UNIQUE` sobre a chave primária é
`SQLITE_CONSTRAINT_PRIMARYKEY`, decidido pela `PRAGMA table_info`. E o que o
driver faz de estranho, o simulador faz: ler antes do `next()` devolve a
primeira linha, ler depois do fim devolve nulo, executar de novo o mesmo
comando reaproveita o mesmo `ResultSet`, o `Statement` fechado continua
executando, `executeQuery` de um `INSERT` insere e só depois reclama, e a
chave estrangeira só vale com `PRAGMA foreign_keys = ON`. `javaJdbc.test.ts`
confere tudo isso contra o driver de verdade.

Duas conexões para o mesmo arquivo dividem o mesmo banco, porque é assim o
primeiro DAO de todo mundo, com uma conexão por método. O banco volta para
os bytes do projeto quando a última conexão fecha e no fim do programa, e o
que estava numa transação sem `commit` volta atrás, como volta quando o
processo termina.

**E elas se travam como no SQLite, porque o primeiro DAO trava.** A leitura
que ainda tem linha por ler segura o arquivo, e a escrita de outra conexão
espera os três segundos do driver e desiste com `SQLITE_BUSY`: contar as
linhas e, com o `ResultSet` aberto, inserir pelo método que abre a própria
conexão é o construtor de banco que todo mundo escreve. O simulador deixava
passar, e quem achou foi a referência da CC-BE006 subindo no Javalin de
verdade. Medido no driver: a leitura esgotada, vazia ou fechada solta o
arquivo; a da mesma conexão não atrapalha; dentro de uma transação escrever
só reserva, e quem espera a leitura alheia é o `commit`; e o `SELECT` que não
lê tabela não segura nada. O que lê e o que escreve sai do opcode
`Transaction` do `EXPLAIN`, e não do texto: o `CREATE TABLE IF NOT EXISTS` de
uma tabela que existe não escreve, e o de uma nova escreve. O que não se
imita: quem lê durante a transação de outra conexão vê aqui o que ainda não
teve `commit`, porque o banco do sql.js é um só.

**Os oito laboratórios da CC-BE003 são uma tela só, com dois terminais.**
`LaboratorioDeJava` é o editor com a pasta e o terminal: nas seis primeiras
lições, o `javac` e o `java` de um JDK; nas duas últimas, o `mvn` e o `java
-cp` de um projeto Maven, com o banco. A lição diz o modo, e o terminal
(`terminalDoJava.ts`) não guarda nada: recebe a pasta e o estado — o que o
`javac` deixou, o projeto do Maven — e devolve o que escreveria e o estado
novo.

**A JVM roda o que foi compilado, e a tela mostra isso.** `javac Main.java`
deixa os `.class` na lateral, e `java Main` roda esses, e não o `.java`
aberto no editor. Mudar o código e rodar sem compilar roda a versão de antes
— a primeira lição cobra esse gesto (`classe-antiga`), porque é a JVM se
explicando sozinha: ninguém precisa acreditar que existe um bytecode quando
viu ele ficar velho. Por isso os dois comandos são dois botões, e não um
"Executar". O `java Main.java`, o lançador de um arquivo só, compila na
memória aquele arquivo e não acha a classe do arquivo ao lado, como no JDK
21.

As tarefas leem o código de agora e o registro do terminal. O código se
confere compilando e rodando por baixo, com o `Main` da variante — quem
escreveu "Clube Pioneiros: 2 unidades" direto no `resumo()` acerta a lição e
erra a variante — e com programas de teste escondidos (o do caixa, o da
inscrição, o do DAO) que chamam as classes da pessoa com outros valores. O
registro é o que só acontece fazendo: ver o `javac` recusar, ver o campo
privado protegido pelo compilador, ver o `unreported exception` cobrar o
tratamento, ver o driver faltar sem a dependência e o banco guardar de uma
execução para a outra. `metasDaCcBe003.test.ts` leva cada lição pelo
terminal, como a pessoa levaria, e `referenciasDaCcBe003.test.ts` roda as
referências, as variantes e os testes escondidos no JDK e no Maven de
verdade: o texto que a tarefa espera é o que o Java escreve.

Dois detalhes que a primeira versão errou. O nome com apóstrofo, Zé
d'Ávila, está no teste do DAO de propósito: ele quebra o SQL colado com `+`
e passa pelo `PreparedStatement`, e é a diferença que a tarefa existe para
cobrar. E a tarefa de persistência conta só as linhas que o programa
escreveu: a primeira execução do Maven tem as quatro linhas de download a
mais, e contar tudo dizia que a segunda execução tinha encolhido.

**O exemplo da teoria da CC-BE003 é o terminal dos dois comandos.**
`exemploComo: 'java'` mostra o `javac Main.java` e o `java Main` um depois do
outro, e com erro de compilação o segundo nem aparece — é a lição da vereda,
dita pelo quadro: sem `.class`, a JVM não tem o que rodar. `'maven'` mostra um
dos dois arquivos de um projeto, o `pom.xml` ou o `App.java`
(`exemploArquivo`), e os comandos do terminal em `exemploPedidos`; o outro
arquivo é o da cantina, em `exemploDeJava.ts`. As linhas de download e de
tempo do Maven saem dos dois lados, e com elas o traço repetido que sobra.
`exemplosDeJava.test.ts` monta cada quadro do simulador e cobra o texto da
lição caractere por caractere, e no CI cobra o mesmo do JDK 21 e do Maven
3.9.11. O exemplo é a cantina, e não o clube dos laboratórios.

O exemplo do jar achou um defeito do simulador: `java -cp
target/cantina-1.0.jar cantina.App` respondia que não achava a classe. O jar
do projeto no caminho de classes não era lido — só a pasta `target/classes` —,
e é justamente o jeito de rodar o jar que não diz onde está o `main`, que a
lição do Maven ensina depois do "nenhum atributo de manifesto principal".

**Quem roda o Maven de verdade nas travas não pode segurar o worker.** A
comparação chamava cada `mvn` por `spawnSync`, e um caso de três passos leva
mais de um minuto no runner. O worker do vitest parado esse tempo todo não
responde ao processo principal, e a execução saiu vermelha por "Timeout
calling onTaskUpdate" com todos os testes passando: o arquivo simplesmente
nunca relatou. `rodarNoMaven` é assíncrono por isso. Ferramenta de verdade
que leva minutos se chama sem bloquear.

**A CC-BE004 roda o pandas de verdade, e as rodas moram no nosso domínio.**
O Pyodide que a plataforma já servia traz o pandas 3.0.2 e o matplotlib 3.10.8
no lock, e o dono da plataforma escolheu os dois de verdade, e não um
simulador. Só que o pacote do npm traz o interpretador e mais nada: as rodas
moram no CDN do Pyodide, e CDN bloqueado no computador do clube dá
laboratório que não abre. `scripts/pacotesDoPyodide.mjs` baixa as treze rodas
que os dois pedem, confere cada uma pelo sha256 do `pyodide-lock.json` e as
guarda em `.cache/pyodide-pacotes/`; o `copiar-assets.mjs` as põe em
`public/pyodide/`, ao lado do Pyodide, onde o lock as procura. As travas leem
o mesmo cache, e o `ci.yml` e o `deploy.yml` o guardam entre execuções.
Ninguém baixa os dezessete megabytes ao abrir a teoria: o worker carrega o que
os `import` da célula pedem, e o matplotlib quando a célula desenha
(`pacotesDaCelula`) — o `df.plot()` importa o matplotlib por dentro, e o
Pyodide só baixa o que vê escrito.

**O núcleo é o que o IPython põe em volta, e mora num worker que guarda
estado.** `nucleoDoCaderno.ts` é Python num texto, rodado igual pelo worker e
pelas travas: as variáveis valem de uma célula para a seguinte, a última
expressão aparece como `Out[n]` — o ponto e vírgula a cala, e a coluna do
`ast` é em bytes, senão um "preço" antes dele a deslocaria —, `display()`
mostra no meio, a figura sai no fim da célula ou no `plt.show()` por um
backend próprio (`trilha_inline`, o inline do Jupyter), e o erro mostra só as
linhas das células. Os avisos seguem os filtros do IPython: os do Python, mais
o `DeprecationWarning` da própria célula. Mostrar todos fazia o
`ResourceWarning` de uma conexão esquecida numa célula aparecer em outra.

O worker é outro, e não o do Python das veredas anteriores, porque aquele roda
cada programa do zero e pode ser encerrado à vontade; este, encerrado, leva as
variáveis junto. Sem SharedArrayBuffer não há como interromper só a célula:
"Interromper" e a célula que passa do prazo encerram o worker, a tela diz que
as variáveis se perderam, e o runtime devolve a pasta da lição ao núcleo novo.
Quem esperava a resposta é solto na hora, e não no fim do prazo de carga.

**A tabela chega como dado, e não como HTML.** O Jupyter desenha o
`_repr_html_` direto na página; aqui qualquer objeto poderia ter um que
devolvesse o que quisesse. O núcleo lê o HTML que o pandas gerou — que tem o
corte, o "…" e as dimensões iguais aos do Jupyter — e devolve as células como
texto, e o React desenha. O Markdown das células de texto também é React, e
nunca HTML: o `<img onerror>` escrito numa célula aparece como texto. Cada
figura chega com o que se lê nela — título, rótulos, limites, e quantas
barras, linhas, pontos e fatias —, e a dispersão conta só o ponto desenhado: a
de oito linhas com um ausente mostra sete.

**Os dados são reais em todos os laboratórios, e nada foi plantado.** O dono
da plataforma escolheu os municípios do IBGE, o Censo 2022 e o PIB dos
municípios, tirados da API de dados por `scripts/dados-do-ibge.mjs`, que roda
à mão. Os arquivos ficam versionados em `public/assets/dados/ibge/`, porque as
lições citam números deles e as travas os conferem. O que a API traz de
esquisito fica: o município que existe na lista e não no Censo (Boa Esperança
do Norte), o nome que o Censo escreve com " - UF", os 273 nomes repetidos,
São Paulo com onze milhões. É por eles que as lições de juntar, de ausentes e
de atípicos existem. `metasDaCcBe004.test.ts` confere os fatos que os
enunciados citam.

**As tarefas perguntam ao núcleo, e não impõem nome de variável.** Cada lição
declara `perguntas`, expressões em Python que o núcleo avalia depois de cada
célula sobre o espaço de nomes de agora, com `quadros()`, `series()` e
`linha()` à mão: "algum DataFrame tem as 246 linhas de Goiás, em ordem". As
outras duas leituras são o que o caderno mostrou — ter o `dtypes` na tela, e
não ter chamado a função — e o gesto: a proposta aprovada antes do primeiro
código e o "Reiniciar e executar tudo" sobre as fontes de agora. Reiniciar
esvazia o espaço de nomes e as tarefas que perguntam a ele voltam a vermelho,
de propósito: o caderno que só funciona na ordem em que alguém o rodou à mão
não funciona. Duas armadilhas da conta: o Censo sozinho tem 5.570 linhas sem
ausente, e por isso "tratou os ausentes" pede a coluna `uf`, que só a junção
tem; e rodar as células que a lição entrega já fecha as tarefas de ver o
erro, que são gestos — a trava de "abre sem nada feito" olha o caderno sem
nada rodado.

**O caderno é o JupyterLab, com as teclas dele.** Edição e comando, a barra
verde e a azul, Shift + Enter roda e desce, A e B abrem célula, D D apaga, M e
Y trocam o tipo. A saída fica na célula e esmaece quando o código muda, e
reiniciar a mantém na tela com as variáveis vazias, como lá. O exemplo da
teoria é a cantina — oito vendas com um ausente, um atípico e uma segunda
tabela —, e `exemploComo: 'pandas'` mostra a transcrição do que a célula
mostrou, com a tabela como o pandas a escreve; `exemplosDePandas.test.ts` roda
cada um no núcleo e compara caractere por caractere. Gerar os exemplos achou
os três defeitos do núcleo escritos acima.

**A CC-BE005 roda o R de verdade, e o console é o REPL dele.** O dono da
plataforma escolheu o webR — o R 4.6 compilado para WebAssembly — e não um
simulador. O pacote do npm traz o R inteiro (48 MB) e `copiar-assets.mjs` o
põe em `public/webr/`, ao lado do Pyodide; ninguém o baixa antes de abrir um
laboratório da vereda. A licença dos binários do webR é a GPL-3, que se
combina com a AGPL pela seção 13 das duas.

A sessão (`nucleoDoR.ts`) não avalia nada por conta própria: escreve uma linha
no console do R, lê o que ele escreveu até pedir a próxima, e só então manda a
seguinte. É por isso que o "+" da linha que continua, o "Warning message:"
depois do comando, o "There were 12 warnings" e o "Error: unexpected symbol
in" saem exatamente como no RStudio — quem os escreve é o R. E o "Source" manda
`source("analise.R")`, que é o que o botão do RStudio faz: o valor solto no
script não aparece, que é a primeira surpresa de quem sai do console.

Entre um comando e outro o worker do webR atende pedidos avulsos, e é assim que
a tela lê o Environment, os gráficos e as perguntas das tarefas sem nada passar
pelo console. O núcleo em R mora num ambiente anexado como `tools:trilha`, como
o RStudio pendura o dele: no caminho de busca e fora do `ls()`. Três decisões
erram calado se invertidas:

- **a função do gráfico se lê da pilha, e não de um embrulho.** Embrulhar
  `hist()` para saber quem desenhou mudaria o que o R diz: o objeto que não
  existe sairia "Error in eval(cl, parent.frame())" no lugar de "Error: object
  'x' not found". O gancho `before.plot.new` lê `sys.calls()`, e o título e os
  rótulos que saíram vêm da lista de desenho do dispositivo, o padrão
  inclusive. O ggplot se lê no gancho `before.grid.newpage`, pelo
  `get_last_plot()`;
- **a página aberta continua aberta.** O dispositivo é um `png()` com a lista
  de desenho ligada; depois de cada comando a página é gravada e reaberta com
  o mesmo desenho, senão o `abline()` do comando seguinte daria "plot.new has
  not been called yet". A reaberta sem nada novo não vira gráfico, e a que
  ganhou algo por cima vem marcada `continuacao`, para o painel Plots trocar a
  imagem em vez de acrescentar outra;
- **o comando que não termina reinicia o R.** O GitHub Pages não liga o
  isolamento de origem, o webR fala com o R por mensagens, e por mensagem a
  interrupção não chega. Passado o prazo, o worker é encerrado e um R novo
  sobe com a pasta do projeto de volta — e o console diz que as variáveis se
  perderam. No Node, onde o canal é o de memória compartilhada, a interrupção
  chega e o R continua com as variáveis.

**O ggplot2 vem do repositório do webR, e a lista é nossa.** O dono da
plataforma escolheu o R base mais o ggplot2. O ggplot2 compilado mora no
repositório do projeto webR, que guarda só a versão mais nova de cada pacote:
o que a plataforma usa — nome, versão, arquivo e MD5 — está fixado em
`scripts/pacotesDoR.json`, e a build baixa e confere por ele, como as rodas do
Pyodide pelo lock. Se uma versão sair do repositório, a build para dizendo
qual, e `node scripts/pacotesDoR.mjs --atualizar` refaz a lista com o fecho das
dependências.

Os .tgz se desempacotam em JavaScript (`tarDoR.ts`), na primeira linha que
pede o ggplot2, e não pelo `untar()` do R: no canal de mensagens ele não volta.
Do mesmo canal veio o defeito que mais custou achar: **o servidor de
desenvolvimento manda todo .gz com "Content-Encoding: gzip"**, o navegador
descomprime antes, e o webR recebe imagens da instalação do R que já não são
gzip — todo gráfico, de qualquer dispositivo, morria com um erro sem mensagem,
só no `npm run dev`. O `vite.config.ts` serve os .gz do webR como arquivo.

**O laboratório da CC-BE005 é o RStudio, e os nomes dos painéis ficam em
inglês.** Script em cima à esquerda, console embaixo, Environment em cima à
direita, Files e Plots embaixo — o arranjo que o desbravador abre no
computador do clube. O RStudio não tem tradução para o português, e
"Ambiente" na tela daqui mandaria procurar uma aba que lá não existe; o que é
da plataforma (a Nova tabela, os avisos, as tarefas) fala português. As peças
moram em `rstudioJanela.tsx`, sem estado; as regras puras, em `rstudio.ts`.

Três decisões erram calado se invertidas:

- **o Ctrl+Enter manda a instrução, e não a linha.** Um ggplot escrito em
  quatro linhas terminando em "+" vai inteiro, como no RStudio. Mandar só a
  linha do cursor deixaria o console no "+ ", esperando o resto, e o gráfico
  certo não sairia. A conta é a que o R faz para mostrar o "+ ": parêntese
  aberto, aspas abertas ou linha terminando em operador (`instrucoes`);
- **o Source limpo vale para o script de agora.** O registro guarda o texto
  que rodou inteiro sem erro, e mexer no script depois desfaz a prova: o que
  só rodou aos pedaços, numa ordem que ninguém anotou, não é análise que outra
  pessoa refaça. Aviso não conta como erro (`terminouSemErro`) — o
  `geom_smooth()` escreve no canal de erro que fórmula usou;
- **comando que não chega ao R devolve o console.** Um pacote que não baixou
  rejeita o pedido dentro da sessão, e sem o `catch` a tela ficava em "O R está
  trabalhando…" para sempre. Ela escreve o motivo no console, com
  `[plataforma]` na frente, porque não foi o R que disse.

O Upload e a Nova tabela gravam em `dados/`, e o nome de um arquivo da lição é
recusado: senão o Censo do exercício seria trocado pelo arquivo de alguém, e
os números esperados, que se calculam desses arquivos, mudariam junto.

**O primeiro ggplot de um R novo saía sem nada lido.** O ggplot chama
`grid.newpage()` antes de haver dispositivo: o gancho anotava "grid", e só
então o R abria o png — e a abertura zerava o tipo da página. As métricas
saíam de um gráfico de base vazio, e as tarefas de histograma e de dispersão
não fechavam para quem desenhasse no ggplot antes de qualquer `hist()`. A
trava de motor não sentia, porque as lições de referência rodavam um `hist()`
antes. Do mesmo dia: fechar o dispositivo com `dev.off()` deixava no disco o
png da página reaberta, e ele vinha casado por posição com as medidas do
gráfico seguinte. Hoje cada png se casa com a página pela abertura e pela
ordem dentro dela.

**E o ggplot2 sorteia uma dica de boas-vindas.** Anexado numa sessão
interativa, ele escreve uma dica uma vez em cada dez, e o console é comparado
com o texto da lição: o `ci.yml` reprovou o exemplo de R de um PR que não
mexia em R. O núcleo troca o `.onAttach` do pacote no gancho de carga, e a
trava fixa a semente que cai na dica.

**O editor de código tem um tema claro, e o caderno da CC-BE004 precisava
dele.** As cores do editor são do tema escuro, e a célula do Jupyter é
branca: o código do caderno saía em cinza-claro sobre quase branco, a 1,4:1.
Nada estourava — o texto estava lá, e o realce também. `.ide-claro` veste as
cores do tema claro do VS Code, e o RStudio e o Jupyter a usam;
`temaClaroDoEditor.test.ts` mede cada cor nos dois fundos.

**O exemplo de R é a cantina, e o mês dela é inventado de propósito.** A
teoria da CC-BE005 roda no R de verdade (`exemplosDeR.test.ts`), com o fim de
semana da CC-BE004 — para a lição de R e Python fazer a mesma conta sobre a
mesma tabela — e um mês de vendas com a temperatura de cada dia, porque oito
linhas não dão correlação, amostra nem regressão. A regra do mês é uma só: o
calor vende suco e vende sorvete, e nada mais liga os dois; entre dias de 22 a
26 graus a correlação deles cai de 0,89 para 0,03.

A primeira versão do mês tinha a chuva baixando as duas vendas, e aí a
ligação não sumia em faixa nenhuma; achar uma faixa estreita em que ela
sumisse seria escolher o recorte pelo resultado, que é o erro que o módulo
ensina a desconfiar. A faixa foi fixada antes, e o mês foi refeito até a
ilustração sair limpa — num exemplo inventado isso é montar a história, e o
comentário em `exemploDeR.ts` diz isso.

**Os números da prosa de R são conferidos, e não só os quadros.** Escrevendo a
teoria de memória, seis números saíram errados e plausíveis: a correlação, a
inclinação, o R², a previsão, a média da amostra. O quadro de cada exemplo é
comparado com o console; o que a prosa cita fora dele fica numa tabela em
`exemplosDeR.test.ts`, cada trecho com a conta em R que tem de dar o mesmo
número.

**A CC-BE006 tem duas modalidades e cinco linguagens, e as tarefas de cada
modalidade são escritas uma vez.** O requisito 1 deixa a pessoa fazer o
projeto em Serviço (Node, C# ou Java) ou em Dados (Pandas ou R), conforme a
vereda que concluiu, e o dono da plataforma decidiu que todas valem. É a
decisão da CC-MB005, um andar acima: `projetoDeServidor.ts` guarda o contrato
da API das saídas do clube, os cenários da conferência e as tarefas das seis
lições de construção, e cada tarefa lê só o que a API respondeu e o que ficou
no log. Cada linguagem entra por como sobe a API (`SubirApi`) e como roda os
testes; o passo a passo é dela. Três cópias das tarefas divergiriam no
primeiro ajuste, e a mesma lição cobraria coisas diferentes conforme a
linguagem.

As tarefas que abririam verdes — aceitar o certo da beirada, não duplicar as
saídas iniciais, ler sem chave, a API continuar respondendo depois dos testes
— viajam como condição da tarefa que pede a mudança, pela regra de sempre.

**A internet dos projetos é guardada, e falha de dois jeitos.** O `fetch` do
Node simulado ia ao `fetch` do navegador — à rede de verdade, de dentro de um
laboratório. Hoje ele responde do `localhost` (o servidor que o próprio
programa subiu, que é como um teste conversa com a API) e de `redeExterna.ts`,
que tem modo: **fora do ar** a BrasilAPI responde 503, e o pedido volta com
resposta; **sem internet** o nome nem se resolve, e o `fetch` rejeita com
`fetch failed`. São o `if (!resposta.ok)` e o `catch`, e cada um esquece um
deles. Os outros motores vão perguntar ao mesmo módulo.

**O `node --test` é o do Node 22, e o `node:assert` escreve as mensagens
dele.** Cada arquivo roda num processo só dele, a saída é a do repórter
`spec`, e a mensagem da asserção que falha segue as regras do Node — a forma
curta quando os dois valores cabem em doze caracteres, a diferença com
`+ actual - expected`, a seta embaixo da primeira letra diferente, o código do
`assert.ok` que falhou. `testesNoNode.test.ts` compara com o `node --test` de
verdade, tirando as durações e o rastro de dentro do Node. O arquivo que deixa
um servidor ouvindo faria o de verdade esperar para sempre; aqui ele é
encerrado e o terminal diz por quê, com `[simulador]`.

E o `fs` simulado passou a ter pastas — `mkdirSync` e arquivo em `logs/` —,
porque o log consultável do requisito 4.2 mora num arquivo, e o `require`
relativo passou a partir da pasta de quem pede: o teste em `test/` pede
`../validar`.

**Em C#, a mesma API em dois projetos, e a memória vira banco no contêiner.**
A solução é a da lição de testes da CC-BE002 — a API em `Clube/`, o xUnit em
`Clube.Testes/` —, e o terminal abre na pasta dela: o `dotnet run` pede o
`--project Clube`, com a frase do SDK, e o `dotnet test` acha os dois. As
rotas recebem um `IRepositorio`, e a lição do banco troca o
`AddSingleton<IRepositorio, Memoria>` pelo `AddScoped<IRepositorio, Banco>`
sem mexer em rota nenhuma — é a injeção da CC-BE002 servindo para alguma
coisa. O `AddScoped` na memória é o caminho errado da lição de rotas: cada
pedido ganha uma lista nova, e a saída criada some no pedido seguinte.

A chave é uma variável de ambiente, que é o que o requisito 4.1 diz: o
`export` do terminal a põe, o `IConfiguration` a lê sem código nenhum, e a
conferência troca o valor do ambiente. Na de Node ela mora no `.env`, porque o
Node tem `--env-file`; o .NET não lê `.env`. Chave no `appsettings.json`
funciona e reprova o segredo: o arquivo vai para o repositório.

Três coisas do ASP.NET que a validação precisou, conferidas contra o de
verdade. **A web lê `"10"` como 10** se ninguém disser nada: o
`ConfigureHttpJsonOptions` com `JsonNumberHandling.Strict` é o que faz a
"vaga como texto" ser recusada, e `jsonDoDotnet.ts` passou a obedecê-lo. **O
corpo quebrado é uma `BadHttpRequestException`** lançada antes da rota, que
no Development sai na página de exceção, em texto: quem a responde em JSON é
um middleware com `try`/`catch` em volta do `await proximo()`. Por isso o
`app.Use` entrou no simulador, com o `HttpContext` que ele lê — o método, o
caminho, o `StatusCode` —, e o erro que o próprio ASP.NET acha no pedido vira
exceção do .NET quando há middleware, em vez de página na hora. E a exceção
que atravessa o `await proximo()` ganha o quadro do middleware na pilha, como
no .NET. **A data se confere com `DateOnly.TryParseExact`**, que quer quatro,
dois e dois algarismos e um dia que exista.

O simulador de C# tinha quatro buracos que só um projeto de verdade achou: a
propriedade estática com corpo (`public static List<Saida> Saidas => new()
{...}`) devolvia nulo; o setter de uma propriedade da biblioteca nunca
chegava ao corpo nativo dela; o `ReadFromJsonAsync` de uma página HTML
estourava em JavaScript, em vez de lançar a `JsonException`; e o ano da data
saía sem os zeros (`01/01/1`). E o Kestrel recusa com 400, antes de qualquer
rota, o cabeçalho que não é ASCII.

Cada referência de C# responde, em todo cenário de rotas, entrada, banco e
acesso, o mesmo que o ASP.NET Core 8 de verdade (`metasDaCcBe006Csharp.test.ts`,
com `EXIGE_DOTNET`). O programa ouve na 3000, e o comparador tira o endereço
do `app.Run` para o de verdade subir na porta que ele escolhe.

**Em Java, a API é do Javalin 6.7.0, e o corpo se lê como árvore.** O projeto
é Maven, `mvn compile exec:java` sobe a API e não termina, e o terminal fica
sem prompt até o Ctrl+C, como no `dotnet run`. A chave vem do ambiente pelo
`System.getenv`, com `export`, que o terminal do Java e o do .NET leem do
mesmo `ambienteDoShell.ts` — duas cópias aceitariam o mesmo `export` num
laboratório e o recusariam no outro. O log que a API escreve aparece na
pasta, só de leitura.

A armadilha da entrada é a do C# do outro lado: ligar o corpo a um registro
deixa o Jackson converter `"10"` em 10 e 2.5 em 2, e a validação passa por
quem nunca validou. A referência lê `ctx.bodyAsClass(JsonNode.class)`, e a
leitura de um `JsonNode` não converte nada.

Na lição da falha o registro `Saida` ganha o feriado, e o `Dados.java`, que é
só de leitura, deixava de compilar — a trava de motor passava porque usava a
referência inteira, e só a lição clicada viu. O registro guarda um segundo
construtor, de quatro valores, que passa `null`: é como um registro cresce
sem quebrar quem o usa.

Cada referência de Java responde, em todo cenário de rotas, entrada, banco e
acesso, o mesmo que o Javalin, o Jackson e o sqlite-jdbc de verdade
(`metasDaCcBe006Java.test.ts`, com `EXIGE_MAVEN`), parando e subindo de novo
na mesma pasta quando o cenário pede. O `ci.yml` baixa antes o que esses
testes usam, porque três arquivos de teste baixando no mesmo `~/.m2` ao
mesmo tempo é o que já fez o do sqlite-jdbc ser baixado à parte.

**A modalidade Dados coleta de uma associação guardada, e o token escolhe o
clube.** O requisito 3.2 pede um fluxo que colete de fora, trate, guarde e
publique, e o fora é a API de inscrições do campori em `api.associacao.example`
(`associacaoGuardada.ts`), num domínio reservado para não parecer o sistema de
ninguém. Ela tem o que um formulário exportado tem: páginas de vinte, a mesma
inscrição no fim de uma página e no começo da seguinte, a unidade escrita de
cinco jeitos, a idade como texto ou nula e a data em dois formatos. E cada
clube tem o seu token: a conferência põe no ambiente o de outro clube, e quem
deixou o token no código, ou escreveu o relatório à mão, traz o clube errado.

As seis lições ocupam os lugares das do Serviço — a coleta no das rotas, o
tratamento no da entrada, o banco e o relatório no do banco, o segredo no do
acesso, a falha e o log no da falha, os testes no dos testes —, porque a vereda
tem nove laboratórios e as duas modalidades os dividem igual. As tarefas
moram em `projetoDoFluxoDeDados.ts` — e não em `projetoDeDados.ts`, que é o da
CC-ES013 — e leem só o que o fluxo deixou na pasta: a coleta crua, o CSV
tratado, a tabela do banco, o relatório e o log.

**O Python do fluxo é o de verdade; só a rede é guardada.** `fluxoDePython.ts`
roda `python fluxo.py` e `python -m unittest` no CPython do Pyodide, com o
pandas, e troca o `urlopen` por um que pergunta a `redeExterna.ts`. As exceções
são as classes do próprio `urllib`, e por isso as mensagens são as de verdade:
"HTTP Error 503: Service Unavailable" e `<urlopen error [Errno -3] Temporary
failure in name resolution>`. A armadilha do Python não é a do Node:
`HTTPError` é filha de `URLError`, e quem trata só o `HTTPError` cai sem
internet. O interpretador vive entre execuções, e três coisas dele viveriam
erradas: os módulos do projeto (o teste importaria o `fluxo.py` de antes), os
manipuladores do `logging` (o segundo `basicConfig` não faz nada, e o log iria
para o arquivo da primeira execução) e o diretório. As três se refazem a cada
comando. O rastro de erro fica com as linhas da pasta do projeto, pelo caminho
absoluto, como o Python escreve desde a 3.9.

O laboratório (`LaboratorioDoFluxoEmPython`) tem um seletor de rede na barra do
terminal — normal, associação fora do ar, sem internet —, porque falha que
nunca acontece não se trata, e o requisito 7 pede provocar uma na
apresentação. O que o fluxo deixou passa para a execução seguinte, como num
computador: é assim que rodar duas vezes mostra se a segunda duplica.

**O R do fluxo também é o de verdade, e o Rscript em volta dele é nosso.** Não
há processo para abrir no navegador, mas há o console do webR, e o Rscript é o
console lendo o arquivo: `rscript.ts` manda o programa ao console uma expressão
completa por vez, e quem escreve "Warning message:", "In addition:", "There
were 12 warnings" e o "Calls: f -> g" (a opção `showErrorCalls`, que o R só
liga sozinho fora do console) é o próprio R. `sys.nframe()` é 0 no nível de
cima, e é por isso que o `if (sys.nframe() == 0)` do fluxo — o `if __name__`
do R — funciona aqui como lá. O que o console não faz e o Rscript faz se faz
por cima: parar no primeiro erro com "Execution halted", `quit(status = n)`
(o `quit` do R encerraria o webR) e o "unexpected end of input" do arquivo que
acaba no meio de uma expressão. `rscriptDeVerdade.test.ts` compara tudo isso,
e o `download.file`, com o Rscript de verdade (`EXIGE_RSCRIPT`; o CI instala o
r-base-core do Ubuntu).

O `download.file` é trocado por um que lê da rede guardada, com as mensagens
do libcurl — "trying URL", a barra de cinquenta sinais de igual, e no 503 um
aviso com o status seguido do erro "cannot open URL". É essa ordem que faz a
armadilha do R: quem escreve `tryCatch(..., error = )` não cai, mas o 503 só
estava no aviso, e o log fica dizendo "cannot open URL" sem o porquê. O R, no
meio de um comando, não tem como esperar resposta de fora; então o endereço
que a tabela ainda não tem interrompe a execução (o "abort", que nenhum
`tryCatch` pega), a resposta entra na tabela, e a execução recomeça do zero
com a pasta como estava. Só a última volta aparece. A resposta de erro da
rede guardada vem sem Content-Length: com ele, o libcurl do R 4.3 põe antes um
aviso "downloaded length 0 != reported length 0", que é defeito daquela versão.
E o nome que não se resolve sai com a frase do libcurl de hoje, "Could not resolve
hostname": o R só repete a do libcurl instalado, e o de antes escrevia "Couldn't
resolve host name". A máquina que confere pode ter qualquer dos dois — o runner do CI
e a sessão de desenvolvimento, com o mesmo 8.5.0 no número, deram um cada —, e a
trava traduz a antiga antes de comparar.

Entre execuções o webR continua de pé, porque ligá-lo custa segundos, e o que
um Rscript novo não teria é limpo antes de cada uma: as variáveis, os pacotes
que o programa anexou, as opções, o ambiente, as conexões e a pasta. Só as
conexões que o programa abriu: `closeAllConnections()` fecharia as do webR, e
o R morre ali com "non-local transfer of control".

**O RSQLite, o bit e o bit64 vêm da pasta do R 4.5 do repositório do webR.**
Os da pasta 4.6 não carregam no webR que a plataforma usa — o carregador para
em `bit.so` —, e o "RSQLite" de lá nem é o de sempre: leva o número de versão
do SQLite e chama o libcurl. Os de 4.5 funcionam no R 4.6. `DA_PASTA`, em
`pacotesDoR.mjs`, diz quais, e cada pacote da lista guarda de quem depende,
para o R instalar só o fecho do que o programa pede: o ggplot2 da CC-BE005 não
arrasta o testthat, e o fluxo não arrasta o ggplot2.

Os testes do R são do testthat, em `tests/test-fluxo.R`, com `source("../fluxo.R")`
no começo — o `test_dir` roda de dentro da pasta tests —, e o terminal roda
`Rscript -e 'testthat::test_dir("tests")'`. O resumo do testthat conta
expectativas, e o requisito fala de testes: a conferência pede ao resultado do
`test_dir` quantos blocos `test_that` rodaram e quantos falharam. E sem token
o fluxo de R diz o que falta com `message()` e sai com `quit(status = 1)`: o
`stop()` sairia como "Error in token()" e "Execution halted", que é o programa
caindo.

A tela é uma só para as duas linguagens, `LaboratorioDoFluxoDeDados`, e o que
muda entre elas é `LinguagemDoFluxo`: os comandos, o motor, a conferência, o
realce e o passo a passo (`passos.pandas` e `passos.r`, que toda tarefa tem).
O R diz em que ordem a saída e o erro saíram, e o terminal os mostra
misturados como o Rscript os escreve.

**A CC-BE006 pede a CC006 e uma de cinco, e "uma destas" é campo próprio.**
O requisito 1 pede a CC006 **e**, conforme a modalidade, uma das cinco veredas
de Back-end. Em `preRequisitos` as cinco seriam exigidas juntas; sem elas, a
vereda abriria para quem não fez nenhuma. `umaDestas` guarda as alternativas,
e `alternativasQueFaltam` devolve as cinco quando nenhuma está concluída, e
nada quando uma está. A tela as nomeia ligadas por "uma destas", e nunca por
"e": com "e", a pessoa iria fazer as cinco. Não é uma lista de listas em
`preRequisitos`, pela razão escrita lá: duas formas para a mesma coisa.

Qual das cinco vale para qual modalidade quem decide é o laboratório
(`LaboratorioDoProjetoDeServidor`): ele só oferece a linguagem cuja vereda está
concluída, e mostra as outras trancadas com o nome da vereda que as abre.
Escondê-las faria a pessoa achar que a vereda tem uma linguagem só. A escolha
fica no navegador, por conta, como a plataforma da CC-MB005, e a escolha
guardada de uma linguagem que deixou de estar liberada volta à pergunta.

**Nove lugares, e as duas modalidades nos mesmos seis.** As seis lições de
construção de cada modalidade ocupam seis lugares, um assunto cada
(`LICAO_DO_LUGAR`, em `metasDaCcBe006.ts`): os dados chegando, conferir o que
chega, o banco, o segredo, a falha de fora e os testes. A teoria de cada lugar
fala das duas, e o laboratório abre a da pessoa. A insígnia é do laboratório,
e não da linguagem: fazer em Node ou em R rende a mesma. As outras três lições
são de todo mundo: a proposta e a apresentação são caderno
(`propostaDoServidor.ts`), e as versões são o terminal no repositório da
linguagem.

**A proposta só aceita a modalidade liberada, e a origem decide a
modalidade.** O caderno recebe as modalidades cujas veredas estão concluídas, e
o examinador devolve a proposta que escolhe outra, com o nome das veredas que
faltam. A origem dos dados é uma escolha, e não só um texto: um serviço recebe
de quem o usa, pelas rotas, e um fluxo busca numa fonte de fora. A planilha que
alguém do clube digita não é nenhuma das duas, e é a primeira em que todo mundo
pensa. Na apresentação, desligar o servidor e o vídeo gravado não valem como
falha provocada: o primeiro não tem reação para explicar, o segundo não é
provocado durante nada. E a reação explicada diz o que quem usava viu **e** a
linha do log — sem o log, é uma afirmação que ninguém na sala confere.

**O terminal obedece ao `.gitignore`, porque o requisito 4.1 é sobre ele.** O
terminal da CC003 não lia `.gitignore`, e o `git add .` levaria o `.env` de
todo mundo. Hoje o arquivo novo que o `.gitignore` da raiz esconde some do
`git status` e do `git add .`; pelo nome, o Git recusa e diz como forçar, e o
`git add -f` força. O que já está num commit continua acompanhado, como no Git:
pôr o `.env` no `.gitignore` depois de commitá-lo não o tira da história. As
regras moram em `gitignore.ts`, sem importar nada, porque o terminal e as
tarefas da CC-BE006 leem o mesmo arquivo.

**O repositório das versões é o projeto da pessoa, na linguagem dela, e o
segredo nunca esteve nele.** `repositorioDoServidor.ts` monta cinco histórias
com o texto de cada etapa das lições de construção, quinze commits em quatro
dias e cinco mudanças sem commit em cinco arquivos — a conta da CC-MB005. O
fluxo de dados tem menos arquivos que a API, e os cinco testes entram um por
commit. As lições de coleta começam com o token escrito no código; na história,
as versões de antes trazem um lugar marcado no lugar dele, porque um commit com
o token o deixaria no repositório para sempre e a tarefa do segredo nunca
fecharia. O `.env` do Node está no disco, como estaria na máquina de quem
escreveu, e o `.gitignore` o esconde.

**A árvore limpa daqui pede também o segredo fora de todo commit.** Como tarefa
própria ela abriria verde — a história chega limpa —, e por isso viaja junto da
árvore limpa (`arvoreLimpaSemSegredo`). Ela confere todo commit de todo ramo, o
arquivo `.env` ou `.Renviron` e o valor dele dentro de qualquer outro arquivo:
o token copiado para o `.Renviron.example` vaza por outra porta. E diz o
conserto que existe: apagar não tira da história, e o certo é trocar o segredo.

**O README da API é cobrado contra o código.** As rotas que ele descreve são as
que o código declara (Express, Minimal API e Javalin, cada um do seu jeito, com
`:id`, `{id}` e `{id:int}` comparados como a mesma coisa), e as variáveis de
ambiente são as que o código lê — `leituraDoRepositorioDeServidor.ts`. É a
decisão das permissões do README da CC-MB005. Num fluxo, que não declara rota,
o README descreve as quatro etapas. A variável vai pelo nome, e nunca pelo
valor: o README vai para o repositório. E a seção se acha pelo título dela, e
não pelo primeiro título que casa: "# Fluxo das inscrições do campori" casava
com "fluxo", e a trava lia a descrição como se fosse a seção das etapas.
