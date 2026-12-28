# Sistemas: CC-SI001 a CC-SI005

Os simuladores de C, C++, Go e Rust, o Valgrind e o projeto de sistema.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A CC-SI001 roda num simulador de C, e o CI o confere contra o gcc 13.3 e o
Valgrind 3.22.** É o caminho das veredas de Dart, de Kotlin, de Swift, de C#
e de Java, pela escolha do dono da plataforma: um interpretador do pedaço da
linguagem que a vereda ensina, em TypeScript (`cLexico.ts` com o
pré-processador, `cSintaxe.ts`, `cTipos.ts`, `cAnalisador.ts`,
`cDiagnosticos.ts`, `cMemoria.ts`, `cExecucao.ts`, `cFormatos.ts`, juntados em
`cSimulado.ts`). O comando é `gcc -Wall -g`, e as mensagens são as dele num
terminal em `C.UTF-8`, com as aspas curvas, a calha de cinco colunas, o til
embaixo do resto e os rótulos do aviso de formato descendo em escada. Os
casos de `casosDeC.ts` foram tirados do gcc e do Valgrind de verdade, e
`cSimulado.test.ts` roda cada um nos dois (`EXIGE_GCC`; fora do CI,
`GCC_LOCAL`).

**A versão do gcc é a da imagem, e a imagem se fixa pelo nome.** A conferência
mora num job próprio do `ci.yml`, o `c`, em `ubuntu-24.04`, que traz o gcc 13.3
e o Valgrind 3.22. Ela já esteve dentro do `check`, em `ubuntu-latest`, e a
imagem trocou de gcc por baixo dele: o PR do simulador ficou vermelho sem ter
mudado nada de C — o gcc 15 escreve outras mensagens. `ubuntu-latest` é um nome
que muda de dono, e versão de compilador conferida contra ele é versão que
ninguém escolheu.

**Cada variável mora num endereço, e a memória é de bytes.** É isso que faz o
ponteiro existir de verdade: `&x` é um número, `*p` lê os bytes que estão
lá, o arranjo que passa do fim escreve na variável do lado, e seguir o nulo
derruba o programa com "Segmentation fault (core dumped)" — porque o
endereço 0 não pertence a região nenhuma, e não porque alguém escreveu um
`if`. Os endereços são os de um executável PIE no Linux (0x5555… e 0x7fff…),
e o heap é o da glibc: o pedaço do `malloc`, o tcache que devolve o mesmo
endereço ao próximo do mesmo tamanho, e o bloco liberado com o próximo da
lista embaralhado pelo safe-linking — é por isso que ler depois do `free`
devolve 5, e não o que estava lá.

**A saída tem o buffer da glibc, e o buffer morre com o processo.** No
terminal ela sai a cada linha; num cano, só quando enche ou quando o
programa termina. O programa que escreve "antes" e cai mostra "antes" no
terminal do laboratório e não mostra nada no cano das travas, que é o que
acontece no computador do clube. O mesmo buffer entra na conta do Valgrind:
são os 1.024 ou 4.096 bytes a mais do "total heap usage", devolvidos quando
o processo termina direito e "still reachable" quando ele cai.

**O Valgrind é o heap dele.** Debaixo dele os blocos moram em 0x4a7c…, com
uma faixa vigiada de cada lado, e o acesso que cai fora de um bloco vivo vira
"Invalid read" ou "Invalid write", com onde o bloco foi alocado e onde foi
liberado; o erro repetido no mesmo lugar conta uma vez por contexto. O
vazamento se classifica como ele classifica: alcançável pelas globais é
"still reachable", alcançável só por um perdido é "indirectly lost", e o
resto é "definitely lost", agrupado pela pilha da alocação, do menor para o
maior. Duas coisas não se imitam e os casos dizem: o valor sem iniciar lido
dentro da glibc ("Conditional jump or move depends on uninitialised
value(s)", com os quadros de `__printf_buffer`), e a linha do estouro de
pilha, que varia de uma execução para outra no Valgrind de verdade.

**Os avisos saem na ordem do gcc, que são duas passadas.** Primeiro os da
leitura, função por função, com as variáveis sem uso no fim de cada uma, da
última declarada para a primeira. Depois os que vêm da otimização mesmo em
`-O0`, na unidade inteira: o valor usado sem ter recebido nenhum, o
ponteiro usado depois do `free`, a recursão infinita e o fim de função sem
`return`. E "unused" e "set but not used" são regras diferentes: a variável
iniciada e nunca lida é "unused"; a que recebeu valor depois — ela, um
elemento ou um campo — é "set but not used"; o valor de uma atribuição
usado numa condição conta como leitura.

**O analisador avisa só quando sabe.** A nota do gcc que aponta a linha do
cabeçalho do sistema (`/usr/include/string.h:407`) não sai, porque o
simulador não tem o cabeçalho; o aviso sai. E depois de um erro de sintaxe a
leitura pula até o próximo ponto e vírgula, como o gcc: o `int n = 3` sem
ponto e vírgula engole o `printf` seguinte, e o `n` sai como "unused".

**Esquecer o arquivo na linha do gcc é erro do ligador.** Cada `.c` é uma
unidade, com os próprios `#include`: o `main.c` compila sozinho com o
protótipo que o `lista.h` prometeu, e só ao juntar se descobre que ninguém
escreveu a função — "undefined reference to `soma'", com o caminho inteiro
que o `-g` grava e o `collect2` no fim.

**Acima do quadro do main há pilha, e o `%s` cai dentro do printf.** Duas
coisas que as primeiras lições acharam rodando contra o gcc de verdade. O main
começava colado no topo da pilha, e o primeiro índice além de um vetor local
derrubava o programa — no Linux ele lê o que o sistema empilhou antes do main
(o endereço de volta, os argumentos, o ambiente) e segue: o laço que passa um
do fim é o erro mais comum de C, e não costuma cair. E o texto ruim no `%s`
cai no `strlen` que o Valgrind põe no lugar do da glibc, de dentro dos quadros
do printf, e é esse o rastro que ele escreve.

E o `-fstack-protector` não se imita. O gcc do Ubuntu o liga sem ninguém
pedir: escrever além de um vetor local mata o programa na volta da função
com `*** stack smashing detected ***`. O simulador não tem o canário, e por
isso nenhuma lição escreve além de um vetor da pilha — a escrita além do
bloco se ensina no heap, onde o Valgrind a acusa igual nos dois.

O que o simulador não faz, e diz: o `long` mora num número do JavaScript, que
guarda 53 bits; a memória sem iniciar começa zerada; e a pilha comporta
`PROFUNDIDADE_MAXIMA` chamadas encaixadas — a de verdade comporta muito
mais, mas cada chamada de C gasta vários quadros do JavaScript, e o limite
fica abaixo do de qualquer navegador para a queda ser a mesma em todo lugar.
O que a linguagem tem e o simulador não (`goto`, inicializador com nome de
campo, literal composto) sai como `[simulador]`, em português.

**Os nove laboratórios da CC-SI001 são um terminal de Linux com o gcc e o
Valgrind.** `LaboratorioDeC` é o editor com a pasta e o terminal
(`terminalDoC.ts`): `gcc -Wall -g -o clube clube.c` deixa o executável na
pasta — ele aparece na lateral —, e `./clube` roda **o executável**, e não o
código do editor. Mudar e rodar sem compilar roda a versão de antes, e a
primeira lição cobra esse gesto (`velho`): é a diferença entre compilado e
interpretado, que a vereda existe para mostrar. Os botões digitam o comando,
pela razão do Executar da CC-FE005.

O gcc do terminal é sempre o `gcc -Wall -g`: a linha sem os dois é recusada
com `[simulador]`, e não compilada calada com os avisos de um gcc que a pessoa
não pediu. As mensagens do bash ficam em inglês, porque o terminal é um Linux
em `C.UTF-8` — é a língua das mensagens do gcc que o simulador imita.

**Cada modelo carrega o defeito da lição, e o defeito é o que o gcc de
verdade faz igual.** O laço das notas começa no 1 em vez de passar do fim, e o
vetor das idades recusa mais de cinco em vez de transbordar: escrever além de
um vetor da pilha encontra o `-fstack-protector`, que o simulador não imita, e
ler além dele lê o que o sistema pôs ali — no laboratório que nasceu com o
`<=`, o total saía certo no gcc de verdade, e a lição prometia um defeito que
não acontecia. `referenciasDaCcSi001.test.ts` roda cada modelo e cada
referência no gcc e no Valgrind de verdade, com toda entrada que as tarefas
usam, no job `c` do `ci.yml`.

As tarefas (`metasDaCcSi001.ts`) leem o código de agora, compilando e rodando
por baixo com entradas que a pessoa não escolheu, e o Valgrind por baixo
também: o programa que escreve as linhas certas vazando, ou escrevendo fora do
bloco, não fecha. Toda tarefa que confere o código cobra que ele compile sem
aviso. E "o programa pediu memória" se conta pelos blocos do próprio programa
(`blocosPedidos`, do executor), e não pelo resumo do Valgrind menos dois: os
dois blocos da glibc só existem se o programa leu do teclado e escreveu na
tela.

**O exemplo da teoria da CC-SI001 é o terminal dos dois comandos.**
`exemploComo: 'c'` mostra o gcc e o `./cantina` — ou o `valgrind
--leak-check=full ./cantina`, com `exemploValgrind` —, montados por
`exemploDeC.ts` do simulador com a saída na tela. `exemplosDeC.test.ts` cobra
o texto da lição, e roda cada programa no gcc e no Valgrind de verdade. Ela
achou três coisas: o `-Warray-compare` de dois vetores comparados com `==`, o
`p[0]` usado depois do `free` que o gcc aponta na chamada inteira, e a leitura
de um bloco devolvido que dá número sorteado — a glibc escreve nos primeiros
dezesseis bytes um ponteiro embaralhado e uma chave, e o exemplo lê depois
deles.

**A CC-SI002 roda num simulador de C++, e o CI o confere contra o g++ 13.3 e
o Valgrind 3.22.** É o caminho da CC-SI001, pela escolha do dono da
plataforma, e reaproveita dela o pré-processador, a memória de bytes e o heap
da glibc (`cMemoria.ts`): os blocos que o `new` pede são os mesmos pedaços, e
o resumo do Valgrind sai da mesma conta. Em cima vem o que é do C++
(`cppSintaxe.ts`, `cppTipos.ts`, `cppAnalisador.ts` com
`cppAnalisadorExpr.ts` e `cppAnalisadorStd.ts`, `cppExecucao.ts`,
`cppBiblioteca.ts`, juntados em `cppSimulado.ts`). O comando é
`g++ -Wall -g`, e `cppSimulado.test.ts` roda cada caso de `casosDeCpp.ts` nos
dois, no mesmo job `c` do `ci.yml`, com o mesmo `EXIGE_GCC` (fora do CI,
`GCC_LOCAL`). Os casos se geram rodando os programas no g++ de verdade, por
`gppDeVerdade.ts`, e não se escrevem à mão.

**A biblioteca é a libstdc++ por fora: o que se mede é o heap.** O Valgrind
de uma lição de C++ conta os bytes de cada `std::string`, de cada nó de
`map` e de cada bloco de controle de `shared_ptr`, então o simulador pede o
que ela pede. A string guarda até quinze letras dentro de si e, crescendo,
dobra a capacidade; o vector cresce para o dobro, e a lista entre chaves pede
o tamanho exato; o nó de `map` é 32 bytes mais o par, arredondado a oito; o
`make_shared` põe a contagem junto do objeto (16 + T) e o `shared_ptr(new T)`
a põe num bloco à parte de 24. A exceção mora num bloco de 128 + sizeof(T),
e a mensagem de um `runtime_error` num texto com contagem de referências, de
tamanho + 25. Tudo foi medido, e os casos cobram.

**O bloco de 72 KiB só existe quando o programa liga a libstdc++.** O g++ do
Ubuntu liga com `--as-needed`: o `#include <iostream>` sozinho já liga,
porque inicia os fluxos padrão, mas `<vector>` incluído e não usado, o `pair`
e os algoritmos, que moram todos no cabeçalho, não ligam nada. Contar pelo
`#include` punha o bloco num programa que não o tem. `marcarBiblioteca` liga
pelo uso: um tipo da biblioteca que apareça, um `new`, um `throw`.

**Uma exceção que ninguém pega não desfaz a pilha.** É a primeira fase do
Itanium ABI: antes de desfazer, o runtime procura quem pegue, e sem ninguém o
`terminate` roda ali mesmo, no `throw`. Nenhum destrutor roda, o buffer da
saída se perde no abort, e a pilha continua inteira para o Valgrind ler —
por isso o vector de `main` aparece "still reachable", e não perdido. O
objeto da exceção é "possibly lost", porque o runtime guarda um ponteiro
para o meio dele, e a mensagem é achada "via heuristic: stdstring". O
handler do terminate pede o nome demangled ao `__cxa_demangle`, que aloca a
menor potência de dois que caiba no nome, e o resumo conta esse bloco. A
mesma regra vale para toda queda: `morrendo` liga no sinal, e nenhum `finally`
do executor roda destrutor depois disso.

**A regra do aviso de variável sem uso é a do C++, e não a do C.** O `++` e o
`+=` contam como uso, e só o `=` puro deixa a variável "set but not used";
escrever por uma referência também conta. A referência sem uso avisa sempre;
o objeto de classe com destrutor nunca. A struct sem destrutor depende de como
começou: copiada de outro objeto é "set but not used", construída por um
construtor do programa não ganha aviso, porque a chamada conta como uso. E o
"set but not used" some da função que teve erro, enquanto o "unused" fica.
`casosDeCpp.ts` tem um caso para cada forma.

**O g++ dá nome de biblioteca ao elemento, e a dedução tira o nome.** `v[0] +
1` num vector de struct diz ‘__gnu_cxx::__alloc_traits<std::allocator<P>,
P>::value_type’ {aka ‘P’}, e o `m["a"]` diz o `mapped_type` do map
(`elementoDe`). O `auto` e o modelo deduzem o tipo de verdade, sem o apelido
(`semApelido`): `auto e = v[0]` é ‘P’, e o `[with T = P]`. Com `v[0]` de um
lado da conta, o g++ mostra a linha e não sabe onde pôr o acento — e o
simulador também não põe (`semMarca`). Dentro de um modelo, ele sublinha a
expressão inteira, sem rótulo.

**Duas conversões do programa não se encadeiam.** `U a("A")` com
`U(std::string)` é uma conversão da biblioteca dentro de um construtor
escolhido diretamente; como argumento de `U(const U&)` seriam duas, e o C++
proíbe. Sem essa regra o simulador acusava ambiguidade entre os dois
construtores num programa que o g++ compila calado.

**O relógio é de mentira e mede passos.** O `chrono::steady_clock::now()` lê
os passos do programa vezes `CUSTO_DO_PASSO_NS`, medido contra o g++ -O0 para
o número sair da mesma ordem de grandeza. O absoluto é da máquina; o que os
requisitos 5 e 6 pedem é a razão entre duas soluções, e o relógio guarda essa
razão sem depender de quem está rodando o navegador ao lado.

**E no g++ de verdade o relógio é o da máquina, então caso não imprime veredito
de tempo.** Os programas de `casosDeCpp.ts` também rodam no g++ do CI, e lá o
relógio divide o processador com os outros testes. O caso do `chrono` imprimia
"memo ganha" quando o Fibonacci ingênuo levava dez vezes o da memoização; com
n = 20 o ingênuo leva uns 46 µs, e um atraso na alocação do `vector` bastava
para sair "?" e reprovar o CI. O caso agora confere o que a norma garante — o
`steady_clock` nunca anda para trás —, e a razão entre as soluções continua
cobrada onde o relógio é de mentira.

**E a biblioteca soma ao relógio o que os passos não contam.** Dentro de um
`std::set` há alocação, comparação e rebalanceamento, que no g++ -O0 custam
uns duzentos nanossegundos por elemento, e aqui seriam um passo só: a
primeira versão da lição de medir saía com o conjunto quatrocentas vezes mais
rápido que a lista, onde o computador do clube mostra sete. Os custos foram
medidos contra o g++ — procurar na árvore, pôr um nó novo, o `push_back`, a
volta do for de intervalo, que no -O0 são três chamadas ao iterador — e
entram em `gastar`, fora do limite de passos: o limite existe para o laço sem
fim, e não para o relógio. Com eles, a lista e o conjunto da lição saem a
1.840 e 312 µs, contra 1.756 e 263 no g++.

**Três defeitos do simulador que só os laboratórios acharam**, todos hoje com
caso em `casosDeCpp.ts`. O `std::ws` não existia, e é o que come o Enter que
o `cin >>` deixa antes do `getline`. Atribuir um temporário a uma struct
(`total = total + v`) saía ambíguo entre a atribuição por cópia e a por
movimento: o desempate da ligação de referência — a `&&` no temporário ganha
da `const&` — faltava (`rankDaReferencia`). E o `min_element` ignorava o
`operator<` que o programa escreveu, e comparava como se fosse número.

**Ler um double pelo `cin` pede memória, e o Valgrind conta.** O `num_get`
da libstdc++ junta os caracteres num texto do ABI antigo, com `reserve(32)`:
um bloco de 57 bytes por leitura que passa da sentinela, devolvido no fim, e
que dobra além de 32 caracteres. Sem isso, o "total heap usage" de qualquer
programa que lê nota saía com três blocos a menos que o do g++.

**A nota do `cout` cita a linha do `#include`.** "In file included from
main.cpp:2" é a linha onde o `<iostream>` entrou, e não a primeira do
arquivo: o modelo que abre com o enunciado num comentário mostrava o número
errado. O pré-processador guarda onde cada cabeçalho da biblioteca entrou
(`incluidoEm`).

**Os laboratórios da CC-SI002 são a tela da CC-SI001 com outro compilador.**
`LaboratorioDeC` virou `LaboratorioDeCompilador`, e o que muda de uma vereda
para a outra é a `Linguagem` — o comando, o realce, as extensões — e o
`Compilador` do terminal (`terminalDoC.ts`, com o `GPP` em
`terminalDoCpp.ts`). O executável velho, o ./ esquecido e o Valgrind são o
mesmo bash, e escritos duas vezes divergiriam no primeiro ajuste. Do mesmo
trabalho: o terminal escrevia as mensagens do driver com as do gcc antigo; o
de verdade diz `cc1plus: fatal error: x.cpp: No such file or directory`
(`cc1` no C), e as aspas do "missing filename after ‘-o’" são curvas.

As tarefas são o arranjo da CC-SI001: compilam e rodam o código de agora,
com uma **variante** de entrada, e o Valgrind por baixo onde a lição é de
memória. O que é do C++ se confere no código só onde a saída não responde,
porque a saída certa pelo jeito do C passaria em todas: a troca por
referência e não por ponteiro, a classe, o contêiner e não o vetor de
tamanho chutado, o modelo e não as três cópias, nenhum `new` nem `delete`.

**Privado é o que o g++ protege, e quem confere é ele.** A lição de classes
cola no fim do arquivo uma função que tenta mexer em `nome` e em `membros` de
fora (`ESPIA`) e cobra que o g++ recuse duas vezes, com "is private within
this context". Procurar `private:` no texto aprovaria a classe com os campos
depois do `public:`.

**O tempo medido se confere sem saber quanto ele vale.** A lição de medir
cobra que a lista maior leve mais tempo que a menor, e que o conjunto saia
mais rápido que a lista; a de desempenho, que dez mil passagens fiquem abaixo
de 10 ms e levem mais que cinco mil. O número escrito à mão passa na primeira
conta e cai na segunda. A justificativa mora num arquivo de texto ao lado do
código e tem de citar os tempos que o programa de agora mede.

**A lição pesada espera a pessoa parar de digitar.** Conferir roda o
programa com milhares de dados, e conferir a cada tecla travaria o editor:
`conferirDepoisDe` atrasa as tarefas, e `limiteDePassos` dá ao terminal o
teto da lição em que o programa demora de propósito — a conta de laço dentro
de laço com quinhentas passagens. Com dez mil, o terminal desiste e diz que o
laço "não termina, ou demora demais", que é a frase do simulador para os
dois casos.

**A teoria da CC-SI002 é a cantina, e cada exemplo roda no g++.** O
`exemploComo: 'cpp'` é o terminal da CC-SI001 com o g++ (`exemploDeCpp.ts`),
montado do simulador, e `exemplosDeCpp.test.ts` cobra o texto da lição e roda
cada programa no g++ e no Valgrind de verdade. O tempo é a exceção: o quadro
mostra o do relógio do simulador, e a comparação troca os números por N dos
dois lados. A teoria escreve isso para quem lê, no tópico do `std::chrono`:
no computador do clube o número muda, e a razão entre as soluções fica.
Escrever os exemplos achou um limite que ficou: o for de intervalo sobre uma
lista entre chaves, `for (int n : {100, 200, 400})`, sai como limite do
simulador.

O que o simulador não faz, e diz: herança e função virtual (a vereda trabalha
com classes que não herdam), as funções de entrada e saída do C (escreve-se
pelos fluxos), o `-Wuninitialized` (cuja posição sai da otimização, e cujo
valor lido é lixo que muda de execução para execução), e o inteiro de 64 bits
sem sinal perto de 2^64, onde o número do JavaScript colapsa os valores no
`npos`.

**A CC-SI003 roda num simulador de Go, e o CI o confere contra o Go 1.24.7.**
É o caminho das veredas de C, de C++, de C# e de Java, pela escolha do dono
da plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`goLexico.ts`, `goSintaxe.ts`, `goTipos.ts`, `goAnalisador.ts` com
`goAnalisadorExpr.ts`, `goValores.ts`, `goExecucao.ts`, juntados em
`goSimulado.ts`), e a biblioteca escrita em Go por cima (`goBiblioteca.ts`):
as funções sem corpo são as que o Go escreve em assembly ou no runtime, e o
executor as atende pelo nome, em `goNativos.ts`. É por ser Go de verdade que
`fmt.Println` "returns 2 values" na mensagem e `time.Duration` sai "int64 type
time.Duration": são as declarações, e não uma tabela ao lado. `casosDeGo.ts`
foi tirado do Go de verdade (`goDeVerdade.ts`, com o gerador fora do
repositório), e `goSimulado.test.ts` roda cada caso nos dois — no job `c` do
`ci.yml`, com `EXIGE_GO` (fora do CI, `GO_LOCAL`).

O que muda de máquina para máquina sai normalizado dos dois lados
(`normalizarGo`): a pasta, o `+0x…` de cada quadro, os argumentos em
hexadecimal, os quadros de dentro do próprio Go e o número das rotinas que não
são a main, que depende de quantas o runtime criou antes. O detector de
corrida de verdade escolhe qual acesso relata primeiro pela ordem em que as
rotinas rodaram; contra ele, os casos de corrida conferem só os avisos, as
linhas e o código de saída.

Quatro regras do Go que erram calado se escritas do jeito óbvio:

- **variável sem uso é erro, e só se acha no fim da função.** O compilador
  guarda os dez primeiros erros na ordem em que acha, ordena por linha e
  escreve "too many errors" com a posição do décimo; numa função cheia de
  erros, o "declared and not used" pode ficar de fora. E atribuir não é usar:
  `y = 2` deixa `y` sem uso, e `x++` conta como uso;
- **a constante é exata.** `0.1 + 0.2` é uma conta entre constantes, feita
  em fração (`racionalDe`), e vira 0.3 de float64: `x := 0.1 + 0.2` imprime
  0.3 e `x == 0.3` é verdade. Somar dois `float64` guardados em variáveis
  dá 0.30000000000000004, como em qualquer linguagem;
- **o `%v` de um float é o `%g` mais curto, com expoente a partir da sexta
  casa**, e não da vigésima primeira, como no JavaScript: `1e6` sai `1e+06` e
  `123456.0` sai `123456`. O `float32` sai pelo mais curto que volta ao mesmo
  float32 (0.33333334);
- **o `int` mora num número do JavaScript.** A conta que passa de 2^53 dá a
  volta pelos 64 bits em BigInt, e o `MaxInt64` se escreve certo, mas o número
  guardado perde os últimos bits — é limite do simulador.

**O escalonador tem quatro núcleos e um relógio por rotina.** Anda sempre a
rotina pronta que está mais atrás no tempo, no núcleo que se livra primeiro:
com até quatro rotinas, cada uma corre no seu núcleo e o tempo total é o da
mais lenta; com mais, elas disputam os quatro. Dormir é adiantar o próprio
relógio, e as esperas de rotinas diferentes se sobrepõem — três `Sleep` de
100 ms em fila dão 300 ms, em três rotinas dão 100. O custo de cada instrução
(`CUSTO_DA_INSTRUCAO_NS`) foi medido contra o Go num laço de primos: o
sequencial deu 1,07 ms aqui e 0,84 ms lá, e o ganho do concorrente, 2,4× nos
dois. O número absoluto é da máquina do simulador; o que o requisito 5 compara
é a razão.

A primeira versão andava em rodadas, um passo de cada rotina por vez, e a
rodada custava o passo mais caro dos quatro: as rotinas se dessincronizam, e
quatro rotinas de trabalho igual davam 2,8× em vez de quase 4.

**A corrida acontece de verdade, e é por onde a pausa cai.** Com mais de uma
rotina viva, toda instrução pausa, e o `total++` lê, pausa e escreve. A pausa
vem **antes** do custo da instrução: o trecho entre duas pausas paga o que ele
executa. Cobrada antes da pausa, a leitura ficava de graça, a rotina que
acabou de ler continuava sendo a mais atrasada e escrevia antes de qualquer
outra ler — e nenhum incremento se perdia, sem erro nenhum. Com `-race`, cada
célula guarda quem a escreveu e leu por último, com o relógio vetorial de cada
rotina; o canal, o `Mutex` e o `WaitGroup` sincronizam os relógios, e o
acesso sem ordem garantida com o anterior vira o "WARNING: DATA RACE", uma vez
por par de linhas, com "Found N data race(s)" e código 66 no fim.

**A rotina nova leva um microssegundo para entrar num núcleo**
(`PARTIDA_DA_ROTINA_NS`). Sem isso, `go fmt.Println("talvez nunca")` seguido
do fim da main imprimia as duas linhas, e o Go de verdade quase nunca imprime
a primeira: a main segue e termina antes. É a lição de o programa não esperar
quem ele criou.

E a ordem do `range` num mapa é sorteada a cada laço, como no Go, com
semente fixa: imprimir um mapa pelo `fmt` ordena as chaves, percorrer não.

**O `GOMAXPROCS` muda os núcleos do escalonador, e é o requisito 3 rodando.**
A função e a variável de ambiente (`GOMAXPROCS=1 ./clube`) mudam quantos dos
quatro núcleos as rotinas usam. Com um só, elas continuam existindo e se
revezando — concorrência —, e o tempo da versão concorrente volta a ser o da
sequencial, porque só uma anda de cada vez. É a diferença entre concorrência e
paralelismo medida no relógio, e não só dita numa frase.

**Os laboratórios da CC-SI003 são o Linux da CC-SI001 com o `go`.**
`terminalDoGo.ts` imita o `go mod init`, que escreve o `go.mod` na pasta, o
`go build`, que deixa ali um arquivo só com o nome do módulo, o `go run` e o
`./clube` — com as mensagens copiadas de uma execução do `go` de verdade: o
`go.mod` que falta, o "no go files listed", o "unknown command", e o
"exit status N" que só o `go run` escreve. O `./clube` roda o binário do
último `go build`, e não o código do editor. A variável na frente do comando
vale para aquela execução, e o `GOOS=windows go build` deixa um `clube.exe`
que o Linux recusa com "Exec format error" — é o binário único do requisito
2.5, um arquivo com tudo dentro, para outro sistema.

O que o programa escreve em arquivo volta para a pasta, e o terminal devolve a
pasta nova com o `go.mod` também: é a primeira tela de compilador em que o
comando muda os arquivos, e não só o estado.

As tarefas (`metasDaCcSi003.ts`) seguem o arranjo da CC-SI001, com três
diferenças. **A ordem das rotinas não se confere**: quatro avisos que chegam
juntos saem em qualquer ordem no Go de verdade, e a tarefa compara o conjunto.
**O tempo é medido, e a variante prova que é**: a mesma conta com um limite
maior tem de levar mais tempo, e o número escrito à mão não cresce. E **o texto
sobre o tempo cita o tempo de agora** — a comparação e a explicação têm de
trazer os números que o programa de agora mede, e não os do exemplo do
comentário, que são outros de propósito.

**A corrida nem sempre aparece no total do Go de verdade.** Dez mil
incrementos por rotina perdem somas no simulador, que pausa entre ler e
escrever; no computador do clube, quatro rotinas curtas muitas vezes terminam
uma antes de a outra começar, e o total sai 40000. A lição não promete o total
errado: ela manda procurar com o `-race`, que acusa a corrida pelo que o
programa pode fazer, e o passo a passo diz isso. A trava contra o Go de
verdade compara o relatório do detector, e não o total do modelo.

**O servidor do projeto da CC-SI003 é o `net/http` escrito na biblioteca do
simulador, e conferido contra o Go 1.24.7.** O requisito 6 deixa a pessoa
escolher entre uma ferramenta de linha de comando e um serviço, e o serviço
precisa de `net/http` e `encoding/json`. Eles moram em `goBibliotecaWeb.ts`,
escritos em Go onde a regra se escreve em Go — o `HandlerFunc` que chama a si
mesmo, o `Header` que é um mapa com métodos, o `Encoder` que escreve no
`io.Writer` que receber, o `io.ReadAll` —, e nativos em `goNativosWeb.ts` e
`goJson.ts` onde o Go de verdade usa reflexão ou o sistema. As funções da
biblioteca escritas em Go não aparecem na pilha de quem estuda (`biblioteca`,
no `FuncInfo`), como as do Go também saem da pilha que as travas comparam.

`ProcessoGo` (`goServidor.ts`) roda o programa até o `ListenAndServe` e para
ali, com a rotina principal em "IO wait": sem servidor, ninguém pronto é
impasse; com ele, é o processo esperando o próximo pedido. Cada pedido vira
uma rotina nova, criada "by net/http.(*Server).Serve in goroutine 1", como a
de cada conexão do Go. `goServidor.test.ts` sobe cada caso de
`casosDeGoHttp.ts` no simulador e, no job `c` do `ci.yml`, no Go de verdade
(`goHttpDeVerdade.ts`), e compara código, cabeçalhos na ordem em que o Go os
escreve, corpo e terminal. Quatro regras do `net/http` erram calado se
escritas do jeito óbvio, e todas foram medidas nele:

- **ganha o padrão mais específico, e não o primeiro registrado** — as regras
  do Go 1.22, com método, curinga, `{resto...}` e `{$}`. Dois padrões em que
  nenhum é mais específico que o outro derrubam o programa no registro, com a
  linha de cada um; o caminho sem a barra do fim é redirecionado com 301; e o
  caminho que existe com outro método responde 405 com `Allow`, e não 404;
- **os cabeçalhos valem no momento do `WriteHeader`**: mexer depois não muda
  nada, e o segundo `WriteHeader` não muda o código — escreve "superfluous
  response.WriteHeader call" no log, com a linha de quem chamou;
- **sem `Content-Type`, o tipo é adivinhado dos primeiros bytes**, e um JSON
  escrito à mão sai como `text/plain`. Acima de 2048 bytes o corpo vai em
  pedaços, sem `Content-Length`;
- **o pânico num handler não derruba o servidor**: o `net/http` o recupera,
  escreve "http: panic serving" com a pilha e fecha a conexão sem resposta. O
  `log.Fatal` e o `os.Exit` derrubam, de dentro de um handler ou não, e o
  pedido seguinte é recusado.

O JSON tem as regras dele, também medidas: só campo exportado entra, com o
nome da tag; as chaves do mapa saem em ordem; `<`, `>` e `&` saem escapados;
o número sai no formato mais curto, com expoente só fora de 1e-6 a 1e21; ler
casa a chave sem diferença de maiúscula, ignora o campo que não existe e
continua depois de um erro de tipo. O `Unmarshal` confere a sintaxe do
documento inteiro antes de escrever ("unexpected end of JSON input"), e o
`Decoder` lê um valor e para ("unexpected EOF", e "EOF" no fluxo vazio).

E o `Fprint` passou a escrever em qualquer `io.Writer`, chamando o `Write`
dele: antes ele só sabia de arquivo, e o `fmt.Fprintf(w, ...)` de todo handler
iria parar num arquivo com o nome do `ResponseWriter`. O `strings.Reader` e o
arquivo aberto passaram a ler de verdade — o `Read` deles devolvia zero para
sempre, e o primeiro `io.ReadAll` travaria a aba —, e o `bufio.Scanner` sobre
um arquivo aberto lê o arquivo, e não o teclado.

**A mensagem de pânico com várias linhas é recuada**, como o runtime do Go
faz: cada linha depois da primeira ganha um tab. O conflito de rotas é a
primeira mensagem de várias linhas que o simulador escreve.

**E uma linha do caso pode ser incerta no Go de verdade.** A rotina que a
`main` não espera às vezes chega a imprimir antes de o processo acabar,
conforme a carga da máquina — e com os servidores rodando ao lado, no mesmo
job, passou a chegar. O caso declara a linha em `talvez`: o simulador escreve
o caso comum, e a conferência contra o Go aceita a linha a mais.

**O projeto da CC-SI003 é uma lição com duas modalidades, e a escolha é da
pessoa.** O requisito 6 diz "um serviço ou uma ferramenta de linha de
comando", e o dono da plataforma decidiu que as duas valem. A lição pergunta
antes de abrir e lembra a resposta neste navegador, por conta, pela decisão da
CC-BE006; cada modalidade tem o próprio rascunho, e trocar leva ao projeto da
outra como ele ficou. As tarefas moram em `projetoDaCcSi003.ts`, e não em
`LICOES_DA_CC_SI003`: são duas listas para uma lição só, com ids próprios
(`cli-` e `http-`), e o tipo da lição é `LicaoDoGo`, as sete de cima mais
`'projeto'`.

As duas pedem a mesma coisa por baixo — um binário só, que lê o que vem de
fora, devolve o que se pediu e **diz** o que deu errado em vez de cair —, e
conferem o programa rodando, nunca o código:

- a **ferramenta** roda com as opções da lição e de novo com o arquivo de
  outro clube, por outro nome: a lista escrita à mão e o `"membros.csv"`
  escrito no código acertam a primeira e erram a segunda. O resumo vai na
  ordem em que a unidade aparece no arquivo, e não na alfabética: em bytes,
  "Águia" vem depois de "Tucano", e "ordem alfabética" no enunciado seria uma
  armadilha que o `sort.Strings` não resolve;
- o **serviço** sobe escondido, um processo novo por cenário, e recebe os
  pedidos que o examinador mandaria, de novo com o `dados.go` de outro clube.
  A lista de inscrições antes da primeira tem de ser `[]`: a nunca criada sai
  `null` em JSON, e o motivo diz isso. O pedido errado volta 400, 404 ou 409,
  e o `http.Error` sem `return` inscreve mesmo assim — o cenário confere que
  só a inscrição certa entrou.

O gesto é o que se apresenta: o binário rodado no terminal com `-arquivo`, ou
uma resposta ao cliente de testes vinda do servidor das fontes de agora. E o
README é o roteiro da apresentação: ele cita cada opção que o código declara
com o pacote `flag`, ou cada rota que ele registra, lidas do próprio código.

**No terminal do Go, o servidor fica de pé.** O programa que chega ao
`ListenAndServe` não volta para o prompt: `interpretarGo` devolve o
`ProcessoGo` em `servidor`, e a tela o guarda, manda a ele os pedidos do
cliente de testes da CC-BE001 e o derruba no Ctrl+C. O que ele escreve chega
ao terminal conforme os pedidos chegam. O Ctrl+C do `go run` escreve
"signal: interrupt" depois do ^C, e o do `./clube` não escreve nada — medido
no Go de verdade (`textoDoCtrlC`). O `log.Fatal` num handler derruba o
processo, o prompt volta, e o `go run` diz o "exit status 1".

O `ProcessoGo` passou a tratar o que o simulador não imita como o
`executarGo` trata: escreve o `[simulador]` e encerra o processo, em vez de
deixar a exceção subir até a tela.

**O exemplo da teoria da CC-SI003 é o terminal do laboratório, com a
cantina.** `exemploComo: 'go'` mostra o `main.go` do módulo `cantina` e os
comandos que se digitariam — `go build` e `./cantina`, ou os que o tópico
escrever em `exemploPedidos`. Um passo que começa por um método (`GET
/cardapio`) é um pedido ao serviço que o comando anterior deixou de pé, e sai
como a troca da CC-BE001. Os quadros saem de `exemploDeGo.ts`, que roda o
mesmo `interpretarGo` do laboratório, e `exemplosDeGo.test.ts` roda os mesmos
comandos e pedidos no Go 1.24.7 de verdade. O que muda de uma execução para
outra sai normalizado dos dois lados: o tempo medido, e o relatório da
corrida, de que se compara o que ele acusa — o Go de verdade conta ora uma
corrida, ora duas, a da leitura e a da escrita da mesma linha. Os exemplos
com rotinas escrevem cada resultado na sua posição e a `main` escreve
depois, porque a ordem em que as rotinas terminam muda de uma execução para
outra, e o exemplo da main que não espera faz a rotina dormir antes de
escrever: sem isso, o Go de verdade às vezes a deixa escrever.

**A CC-SI004 roda num simulador de Rust, e o CI o confere contra o Rust
1.97.0.** É o caminho das veredas de C, de C++ e de Go, pela escolha do dono
da plataforma: um interpretador do pedaço da linguagem que a vereda ensina
(`rustLexico.ts`, `rustSintaxe.ts`, `rustAnalisador.ts`, `rustVerificador.ts`
para os tipos, `rustEmprestimo.ts` para o verificador de empréstimos,
`rustLints.ts` para os avisos, `rustExecucao.ts`, `rustNativos.ts` e
`rustValores.ts`, juntados em `rustSimulado.ts` e `rustCompilador.ts`), e a
biblioteca escrita em Rust por cima (`rustBiblioteca.ts`): as assinaturas são
Rust, e o executor atende os corpos pelo nome. `casosDeRust.ts` foi tirado do
cargo de verdade, e `rustSimulado.test.ts` roda cada caso nos dois — no job
`c` do `ci.yml`, que instala o 1.97.0 pelo `rustup` e liga `EXIGE_RUST`
(fora do CI, `RUST_LOCAL`). A versão é fixa porque as mensagens do rustc e do
verificador são o que as lições ensinam, e mudam de uma versão para outra.

O programa é um arquivo só, o `src/main.rs`: `mod` sai como `[simulador]`. E
método da biblioteca que existe no Rust e não está aqui sai como limite do
simulador, em português (`rustMembrosReais.ts`), e não como o E0599 de um
erro de digitação.

Quatro regras do rustc erram calado se escritas do jeito óbvio, e todas foram
medidas nele:

- **a struct não é "never constructed" se o código vivo nomeia o tipo** — numa
  assinatura de função viva, no corpo, ou no campo de outra struct viva, em
  cadeia. O campo que ninguém lê continua avisando;
- **o E0277 de um limite de genérico aponta três lugares**: o argumento
  ("unsatisfied trait bound"), o tipo sem o `impl` e o limite que pediu. O que
  vem no meio depende de quantos `impl` o traço tem: nenhum ("this trait has
  no implementations"), um (aponta o cabeçalho dele) ou vários (lista os
  tipos);
- **o Display de uma referência nomeia o tipo de dentro**, com a nota
  "required for `&T` to implement `std::fmt::Display`";
- **o pânico de uma função da biblioteca aponta para dentro dela**, no
  caminho `/rustc/<commit>/library/...` da versão fixa — o `split_at` no meio
  de um "ã" diz em que bytes do texto a letra está.

**O cargo guarda o que compilou, e o terminal mostra isso.**
`terminalDoRust.ts` imita o `cargo init` (que mantém um `src/main.rs` que já
existe e escreve o `.gitignore` com `/target`), o `cargo build`, o `cargo
check` e o `cargo run`, com as mensagens copiadas do cargo de verdade em
`terminalDoRust.test.ts`. Build sem mudança não compila de novo: o cargo
repete os avisos que já tinha dado, sem a linha "Compiling" — e build que
falhou compila de novo na vez seguinte. O pânico sai com o código 101, e o
`cargo run` não acrescenta nada quando o programa sai com outro código que
zero. O `./target/debug/clube` roda o executável do último build, e não o
código do editor, que é a primeira lição: mudar e rodar sem compilar roda a
versão de antes.

**Os oito laboratórios da CC-SI004 são um terminal de Linux com o cargo.**
`LaboratorioDeRust` é o editor com o `Cargo.toml` e o `src/main.rs`, e o
terminal embaixo. Os modelos moram em `modelosDaCcSi004.ts`, as referências
em `referenciasDaCcSi004.ts` (lidas pela trava de motor e pela que clica), e
as tarefas em `metasDaCcSi004.ts`, que compilam e rodam o código de agora com
uma **variante** de entrada ou de `main` — o mural escrito à mão acerta a
lição e erra a variante. `referenciasDaCcSi004.test.ts` roda cada modelo e
cada referência, com toda entrada que as tarefas usam, no rustc de verdade.

Três decisões erram calado se invertidas:

- **toda lição traz o `Cargo.toml`.** Sem ele o cargo de verdade responde
  "could not find `Cargo.toml`", e a trava de motor não sente — ela monta a
  pasta sozinha. Quem achou foi a trava que clica;
- **as três recusas do módulo 6 se veem pelo código do erro**, os três num
  `cargo check` só (E0382, E0502 e E0597), e o conserto se confere pelo
  programa escrevendo as mesmas três linhas de antes. Consertar não basta para
  o requisito 4.5, que pede explicar cada um: a `EXPLICACAO.md` tem uma seção
  por erro, e cada seção precisa falar do motivo daquela recusa — a posse, o
  empréstimo, até onde o valor vive. No módulo 2 é o contrário: o `.clone()`
  é recusado, porque copiar a lista inteira cala o compilador sem ensinar o
  empréstimo;
- **a lista de chamada do módulo 7 é a do módulo 8 da CC-SI001**, reescrita
  com `Option<Box<No>>`. O requisito 5 pede comparar a gestão de memória, e a
  comparação é a `COMPARACAO.md` ao lado do código, com as seções Em C, Em
  Rust e O que muda para quem escreve, citando o malloc e o free de lá e a
  Box e o drop daqui.

**O exemplo da teoria da CC-SI004 é o terminal do cargo, com a cantina.**
`exemploComo: 'rust'` mostra o `src/main.rs` do pacote `cantina` e o que o
terminal escreve no `cargo run` — ou nos comandos que o tópico escrever em
`exemploPedidos`, como `cargo check` ou `cargo run -- pastel 3`. Com erro de
compilação, nada roda depois. Os quadros saem de `exemploDeRust.ts`, que
guarda o que já compilou como o cargo — a segunda execução não escreve
"Compiling" —, e `exemplosDeRust.test.ts` roda os mesmos comandos no cargo de
verdade, num pacote chamado `cantina`. O que muda de máquina para máquina sai
normalizado dos dois lados: a pasta, o tempo do "Finished", o número da
thread do pânico e o "Blocking waiting for file lock on package cache", que o
cargo escreve quando várias compilações correm juntas. Essa última custou um
`ci.yml` vermelho com todos os programas certos.

Escrever os exemplos achou um defeito do simulador: o `as_deref` de um
`Option<Box<T>>` devolvia a própria Box, e o `match` sobre o resultado
quebrava o executor. O tipo esperado unificava cedo demais com o retorno
genérico, antes do ajuste que a biblioteca faz (`AJUSTADOS_DEPOIS`, em
`rustVerificador.ts`), e o nativo não atravessava a Box.

**O simulador de Rust tem heap, e ele foi medido, e não lembrado.** A CC-SI005
pede comprovar que o programa não vaza (requisito 3.4) e comparar a memória
com a versão em Python (5), e para isso o Valgrind precisa contar os blocos
que o Rust de verdade pediria. Os valores do executor são objetos do
JavaScript e não têm bloco nenhum: `rustHeap.ts` conta, ao lado deles, o que o
cargo 1.97 pede, e as regras saíram de um alocador global que escreve cada
pedido, rodado contra cada operação:

- o que se faz de uma vez (`to_string`, `clone`, `vec![]`, `String::from`,
  `read_to_string`) pede o tamanho exato, e zero não pede nada;
- crescer pede o maior entre o dobro, o que falta e o mínimo do tipo — 8 para
  bytes, 4 para itens de até 1 KiB —, e é um `realloc`, que o Valgrind conta
  como um pedido e uma devolução;
- o `collect` de uma fonte confiável (um vetor, uma faixa, o `map` deles) pede
  o exato; o de `split`, `filter` e `lines` começa no mínimo e dobra. Por isso
  os iteradores levam a dica de tamanho (`dica`), e cada nativo que devolve um
  iterador diz se a guarda ou a perde (`dicaDoIterador`);
- o `format!` com todos os argumentos literais sai exato, porque o rustc os põe
  no texto; com variável, estima o dobro dos pedaços literais (ou zero, se o
  texto começa por um argumento e os pedaços somam menos de 16) e cresce a cada
  escrita;
- o `HashMap` pede baldes em potência de dois, um byte de controle por balde
  mais 16, e uma tabela nova e não um `realloc`;
- o std pede nove blocos antes do `main`, 1 KiB na primeira escrita na saída e
  8 KiB na primeira leitura da entrada, e deixa 544 bytes alcançáveis no fim.

Quem registra é o executor: todo objeto que sai de uma expressão sem
registro é registrado no tamanho exato pelo tipo estático dela, e depois de
todo nativo o que ele mudou cresce se não coube. Só quem nasce de outro jeito
— `format!`, `collect`, `with_capacity`, `replace`, o rascunho da ordenação —
registra antes de sair. Assim um nativo novo que cria texto ou vetor já entra
na conta sem ninguém lembrar dele.

Quem devolve é uma varredura dos quadros vivos, entre uma instrução e outra,
quando o que se pediu desde a última passa de meio KiB ou de 0,5% do que está
vivo. Não é o `drop` na hora: os totais saem exatos, porque o Rust devolve no
fim tudo o que ninguém vazou, e o pico do DHAT sai igual ou acima do de
verdade, no máximo 1 KiB ou 1% acima. A trava confere essa margem, e só nela;
o resto é igual linha por linha. Com a varredura a cada instrução o pico
batia em 32 bytes, e o teste levava vinte segundos.

O DHAT mede o `realloc` devolvendo o bloco velho antes de contar o novo: com
a ordem contrária, o vetor das fichas dobrando faz um pico com as duas cópias
juntas, que o DHAT de verdade não mostra. E vazar é decisão explícita no Rust
— `leak`, `Box::leak`, `mem::forget` —: o bloco vazado sai da varredura, é
"definitely lost", e o que ele alcança é "indirectly lost".

Os quadros do bloco perdido são os do programa — `<busca::Tabela>::inserir
(main.rs:34)`, `busca::main (main.rs:80)` —, com a linha da chamada em cada
um. Os de dentro do std (`alloc::raw_vec::...`) não saem: o Valgrind de
verdade os escreve, e a comparação os tira antes de comparar. O DHAT também
não conta leituras e escritas no heap, e diz isso numa linha `[simulador]` no
lugar das duas dele.

**O `Instant` anda pelos passos e pelos pedidos.** O relógio do Rust é
`passos × custo do passo + pedidos × custo do pedido`, um par para o
executável de depuração e outro para o otimizado (`RELOGIO_RUST`), medido na
busca do campori: carregar o arquivo pede um bloco a cada texto, e buscar
quase não pede nenhum. Com um custo só, uma das duas metades sairia com o
dobro do tempo da outra. E `cargo build --release` deixa
`target/release/<pacote>`, que roda no relógio otimizado.

O nome do pacote saiu do `Cargo.toml`: era `clube` escrito no terminal, e a
CC-SI005 chama o executável de `busca` nas três linguagens.

**O simulador de C++ abre arquivo, recebe argumentos e mede o pico.** A
busca da CC-SI005 lê as fichas com `std::ifstream`, escolhe o que fazer pela
linha de comando e se mede no DHAT. O `ifstream` pede o que a glibc pede — 472
bytes do `FILE` ao abrir, e 8 KiB de buffer só se abriu —, o `main` com dois
parâmetros recebe o `argv` no alto da pilha, como o Linux o põe, e o terminal
entende `-O2` e `valgrind --tool=dhat`. O pico sai da `Memoria` (`vivos` e
`pico`), que conta também os blocos da biblioteca: o DHAT os conta.
`cppMedicao.test.ts` compara a busca com o g++ e o Valgrind de verdade, linha a
linha no memcheck e nas três linhas do DHAT.

**O temporário que se rouba é o que a expressão produziu.** O executor movia
toda célula marcada como temporária, e um `const Ficha& f` ligado ao
`Ficha{...}` de quem chamou é a célula do temporário com nome de lvalue: o
`fichas.push_back(f)` movia em vez de copiar, e o Valgrind contava uma cópia
de texto a menos por ficha do que o g++ — 25.718 pedidos onde o de verdade fez
32.444. `temporarioDe` pergunta a categoria da expressão, e o que uma conversão
acabou de criar conta como temporário mesmo vindo de um lvalue: é o
`"texto"` que vira `std::string`.

**A conta de 64 bits que passaria de 2^53 para, e diz.** O `unsigned long`
mora num número do JavaScript, que guarda 53 bits: o djb2 em 64 bits perdia os
bits de baixo no terceiro caractere, e são eles que decidem o `% 1024`. As
quatro mil fichas caíam no balde zero, a tabela parecia lenta, e nada na tela
dizia por quê. Hoje a conta inteira de 8 bytes cujo resultado exato passa de
2^53 é `[simulador]`, e o recado manda fazer a dispersão em `std::uint32_t`,
que dá a volta igual no g++ e aqui. A busca de referência é escrita assim.
O simulador de Go tem a mesma guarda, na conta e no deslocamento à esquerda
(`deslocarAEsquerda`), com o recado do `uint32`. A pergunta é de exatidão
(`naoCabeNoNumero`), e não de faixa segura: uma potência de dois grande cabe
inteira no número, e `int64(-1) << 63` continua dando o menor int64.

**O nome do arquivo na linha "Command:" do Valgrind é escapado como ele
escapa.** O espaço vira `\ `, a barra invertida vira `\\`, e todo byte fora do
ASCII imprimível vira `_` — um por byte, então o "ã" de Kauã vira `__`. As
aspas ficam como estão. É uma regra só para C, C++ e Rust
(`argumentoNaLinhaDoValgrind`), porque é o Valgrind quem escreve a linha.

**O relógio do C++ cobra a biblioteca do texto, e tem duas tabelas.** Com os
custos da CC-SI002, que foram medidos em laços de inteiros e num `std::set`, a
busca saía três a onze vezes mais rápida que o g++ -O0 em tudo o que mexe com
`std::string`. Cada pedido ao heap, cada acréscimo e cada comparação de
textos, o `stoi`, o objeto que um vetor muda de buffer e o `getline` ganharam
custo próprio, medidos um a um no g++ -O0, e o nó novo do conjunto desceu de
60 para 44 porque o pedido dele passou a ser cobrado à parte: as duas lições
de tempo da CC-SI002 continuam saindo onde saíam. O `-O2` tem a sua tabela
(`CUSTOS_DO_O2`): o passo quase some, e o malloc e o `getline` custam o mesmo,
porque a glibc e a libstdc++ são as mesmas nos dois.

**O `HeapAlloc` do simulador de Go é o que se alcança, e não o que se
pediu.** O Go não conta bloco nenhum que o programa veja; depois de um
`runtime.GC()`, o `runtime.ReadMemStats` diz a soma dos objetos vivos, cada um
na classe de tamanho do alocador. `goHeap.ts` faz essa conta: percorre o que as
rotinas vivas e as globais do programa alcançam, e soma o runtime e os pacotes
importados como medidos no Go 1.24.7 (86.816 bytes, e o `net/http` acrescenta
47.944). A busca do campori sai a 527.360 bytes, e no Go a 528.776 a 534.024, conforme a
execução. Quatro coisas erram calado se feitas do jeito óbvio:

- **o pedaço guarda a linha inteira.** O `strings.Split` devolve fatias da
  linha, e não cópias: o nome de uma ficha segura os trinta bytes da linha de
  onde saiu. O texto do JavaScript não tem identidade, então os pedaços se
  registram pelo conteúdo, com a fila das linhas de onde saíram
  (`OrigensDeTexto`), e o pedaço vivo prefere a linha que outro pedaço já
  segura — sem isso, um nome repetido em duas fichas puxaria a linha da outra.
  Contando cada pedaço por si, a busca dava 8% a menos;
- **o objeto com ponteiros acima de 512 bytes leva um cabeçalho de 8.** É do
  Go 1.22 em diante, e muda a classe: uma fatia de fichas de 48 bytes cresce
  para 18 depois de 8, e para em 4.266 e não em 5.120. O `capacidadeNova` errava
  isso, e com ele o `cap()` que o programa imprime;
- **o mapa é uma tabela suíça**, de oito lugares por grupo e até 1024 por
  tabela, e cada pedaço dele se arredonda sozinho — arredondar a soma contava
  5% a mais;
- **o campo que o simulador não calcula é recusado.** O `MemStats` é declarado
  inteiro, para ter a forma de verdade, e ler `TotalAlloc` ou `Mallocs` sai
  como `[simulador]`: zero seria um número plausível e errado.

O que fica de fora, e por isso o número sai perto e não igual: a vivacidade das
variáveis (no Go, a que o resto da função não usa já não segura nada) e a
análise de escape. A trava, `goHeap.test.ts`, compara o crescimento das
fatias byte a byte, os pedaços e os mapas a 1% e 2%, e a busca a 2% e, com o Go
na máquina, a 3% dele.

**O relógio do Go cobra a biblioteca, como o do C++.** Sem custo nenhum fora
das instruções, carregar as fichas saía três vezes mais rápido que o Go. O
`Scan`, o `Text`, o `Split`, o `Atoi`, o pedido ao alocador, cada byte de
memória nova e a comparação de textos ganharam custo próprio
(`CUSTOS_DA_BIBLIOTECA_GO`, em `goValores.ts`, e não em `goExecucao.ts`: o
`goNativos.ts` o importa, e o laço de ESM devolveria `undefined`). Medidos fase
por fase no Go 1.24.7: a busca sai a 1.294 µs para carregar e 451 para as duas
mil consultas, e no Go, na mediana de quinze execuções, a 1.208 e 452. As lições
de tempo da CC-SI003 continuam onde estavam.

**A CC-SI005 é um programa, e a pessoa escolhe em que linguagem.** O
requisito 1 pede uma das veredas CC-SI002, CC-SI003 ou CC-SI004, e o dono da
plataforma decidiu que as três valem: a busca nas fichas do campori em C++, em
Go ou em Rust. As tarefas são escritas uma vez, em `projetoDeSistema.ts`, e
falam com o programa pelo que ele faz de fora — a saída, o erro, o código de
saída, o que o Valgrind e o runtime do Go dizem dele —, pela decisão da
CC-BE006. Cada linguagem entra por como compila e roda (`RodarSistema`, em
`sistemaNoSimulador.ts`), e o passo a passo é dela.

O programa de cada etapa sai de um molde só por linguagem
(`buscaDoSistema.ts`), e a etapa liga o que as lições anteriores consertaram:
sete textos à mão divergiriam no primeiro ajuste, e a lição seguinte desfaria
o que a pessoa já fez. Cada etapa traz a armadilha da lição seguinte, e cada
armadilha é a que a linguagem tem de verdade:

- **o erro.** O arquivo que falta derruba o Rust (o `unwrap`) e o Go (o
  `panic`), e passa calado no C++, que lê zero fichas e diz que deu certo. A
  idade "doze" derruba o C++ e o Rust, e no Go vira zero sem ninguém saber,
  porque o erro do `Atoi` foi jogado no `_`;
- **o vazamento.** No C++, a ficha pedida com `new` e nunca devolvida; no
  Rust, o `leak` que quem briga com o tempo de vida acaba escrevendo; no Go, a
  rotina do progresso esperando para sempre num canal que ninguém fecha. No Go
  a ferramenta é o próprio runtime: "rotinas: 2" na última linha;
- **a estrutura.** A lista que olha ficha por ficha demora quatro vezes mais
  com quatro vezes mais fichas, e a tabela de dispersão quase não muda. A
  tarefa confere essa razão, e não um tempo: o tempo é da máquina, a razão é
  da estrutura.

A linha em branco no arquivo de consultas é a armadilha da leitura nas três,
e o CRLF não é: o `lines()` do Rust e o Scanner do Go já tiram o `\r`, e só o
`getline` do C++ o deixa.

`referenciasDaCcSi005.test.ts` roda cada etapa, nas três linguagens e em cada
cenário da conferência, no g++ e no Valgrind, no Go e no cargo de verdade, e
compara saída, erro, código e o que ficou perdido de vez. Ela achou que o
`Debug` de um `io::Error` no simulador de Rust repetia o "(os error 2)" dentro
do `message`. Antes da lição de vazamentos, a rotina do progresso do Go
escreve quando o escalonador deixa — às vezes depois do resto, às vezes nem
antes do `os.Exit` —, e essas linhas saem da comparação dos dois lados.

**A medição compara com o Python de verdade, e o tempo dele é sem o
tracemalloc.** O requisito 5 pede tempo e memória contra uma versão em Python,
e ela é o CPython do Pyodide rodando `busca.py`, a mesma busca com a mesma
tabela, entregue só de leitura: a lição mede a comparação, e não a tradução. O
`python` do terminal passa pelo motor do fluxo da CC-BE006. O `tracemalloc`
deixa a carga das fichas uns cinco vezes mais lenta, então ele só liga com
`--memoria`, e tempo e memória são duas execuções — a regra do lado compilado,
onde o tempo vem de uma execução sem o Valgrind e a memória, do DHAT. E o
executável de depuração não vale: comparar o `-g` sem otimização com o Python
seria comparar com uma mão amarrada, e a tarefa pede o `-O2` e o `--release`.

O Pyodide vive entre execuções, e o `tracemalloc` ligado por uma continuava
ligado na seguinte: a medida de tempo sem `--memoria` saía mais lenta que a
com ele, e o pico subia de uma vez para outra. O harness do fluxo o desliga e
recolhe o lixo antes de cada execução, como um processo novo nasceria.

A tabela do `MEDICAO.md` vale se citar números que alguma das últimas medidas
deu — o tempo do Python muda a cada execução, como muda no computador do
clube —, e a conclusão diz quantas vezes um procura mais depressa que o outro,
conferida contra as medidas com folga de um quarto. Número que nenhuma
execução deu é número que ninguém mediu.

**A conferência da CC-SI005 é um botão, e envelhece.** Rodar a busca com
quatro mil fichas leva segundos no simulador, e conferir a cada tecla travaria
o editor. `Conferir` roda o programa com os arquivos de teste e vale para as
fontes daquela hora; mudar uma letra a deixa velha, e a tarefa manda conferir
de novo. O que só acontece no terminal — o build, o diagnóstico, as medidas —
fica no registro, e cada um vale só para o código de quando foi feito.

**A CC-SI005 pede uma das três, e nenhuma de todo mundo.** O requisito 1 é
"no mínimo uma" entre a CC-SI002, a CC-SI003 e a CC-SI004, sem obrigatória ao
lado. As três vão em `umaDestas`, `preRequisitos` fica de fora, e a origem é a
CC-SI001, de onde as três saem. É o campo da CC-BE006 sem a metade de cima, e
`preRequisitoDaVeredaCumprido` já dava conta: lista vazia de obrigatórias não
tranca nada, e nenhuma das três tranca tudo.

**A justificativa é do problema, e não da pessoa.** O requisito 2 pede por que
o problema exige uma linguagem de sistema — desempenho, memória, concorrência
ou o aparelho. "É a linguagem que eu sei" e "é a mais usada" estão na lista,
porque são a primeira resposta de todo mundo, e a proposta as devolve: elas
respondem por que esta das três, e não por que uma das três. E a razão marcada
precisa estar escrita na justificativa, com o vocabulário dela; marcar
"memória" e escrever sobre tempo não justifica a memória
(`propostaDoSistema.ts`).

**A medição da apresentação roda na hora, e é o requisito 8 inteiro.** "Executando
a medição durante a apresentação" exclui a tabela do `MEDICAO.md`, a captura de
tela e o executável de depuração, que compila mais depressa — os três aparecem
como opções porque são o que se faz quando o tempo aperta. Os comandos do
roteiro são conferidos: a compilação otimizada, o executável dela, o `busca.py`,
e o mesmo `--arquivo` nos dois, senão a diferença de tempo pode ser do arquivo.
E a leitura do número diz quantas vezes, de tempo e de memória, e por quê.

**O repositório das versões é a busca da pessoa, e o MEDICAO.md da história é
medido.** Os quinze commits trazem o programa de cada etapa das lições, o
ESTRUTURA.md e o MEDICAO.md como a referência os escreve
(`referenciasDaCcSi005.ts`, de onde a trava das metas também os lê), e as
cinco mudanças do quinto dia são as mesmas nas três linguagens. Uma tabela de
números na história seria o "número que ninguém mediu" que a lição da medição
recusa, então `repositorioDoSistema.test.ts` mede de novo: o lado compilado
sai igual, porque o simulador conta passos, e o do Python entra numa folga de
duas vezes, porque o relógio do Pyodide muda. O executável fica no
`.gitignore` desde o segundo commit: distribui-se o binário, e versiona-se o
que o produz.

**O README de um programa de sistema diz como compilar, como usar e o que ele
não faz.** É o requisito 7, e cada parte é cobrada contra o código
(`leituraDoRepositorioDoSistema.ts`): a compilação traz o comando da versão
otimizada, porque é a que se distribui e a que se mediu; o uso explica cada
opção que o programa lê — `opcao(..., "--x")` no C++ e no Rust, `flag.String`
no Go —; e as limitações são pelo menos duas, cada uma dizendo quando o
programa se sai mal, com "nenhuma" recusada. A leitura mora fora da do
servidor porque a pasta da busca tem o `busca.py`, e lida por lá ela seria um
fluxo de dados em Python.
