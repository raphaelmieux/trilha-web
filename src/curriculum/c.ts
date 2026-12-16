/*
 * A vereda CC-SI001 C.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC004 Python Avançado, e a vereda se apoia nela o
 * tempo todo: o C é a linguagem que mostra o que o Python esconde — o
 * compilador que lê tudo antes, a variável que tem endereço, a lista que é
 * um bloco de memória pedido por alguém e devolvido por alguém. A vereda não
 * ensina programação de novo: compara.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os nove laboratórios constroem coisas do clube — a contagem da gincana, as
 * notas da unidade, as idades do acampamento, a lista de chamada, o campori.
 * A teoria fala da cantina — lanches, preços, vendas —, pela regra que as
 * outras veredas já seguem: o exemplo nunca é o exercício. Cada exemplo roda
 * no simulador e no gcc e no Valgrind de verdade, por `exemplosDeC.test.ts`,
 * e o quadro ao lado mostra o terminal.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A do documento, encaixada nos laboratórios: o compilador (2.1 e 4.1); o
 * ponteiro e o endereço (2.3, 2.4 e 4.2); os vetores, os textos e a lista do
 * Python (3 e 4.4); a pilha e a memória dinâmica (2.2 e 4.3); a falha de
 * segmentação (2.6); os vários arquivos (4.5); o vazamento (2.5 e 5); a
 * estrutura encadeada (6); e o problema do examinador (7).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_C } from './questoesDeC';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'compilar',
    topicos: [
      {
        id: 'compilador',
        titulo: 'O compilador',
        resumo: 'O programa que lê o seu inteiro e o traduz para a língua do processador.',
        explicacao: [
          'O processador não entende C, nem Python: entende instruções de máquina, números. Alguém precisa traduzir. No Python, quem traduz é o interpretador, uma linha de cada vez, enquanto o programa roda. No C, quem traduz é o **compilador**, e ele traduz o programa **inteiro**, de uma vez, **antes** de rodar.',
          'O compilador do C no Linux é o `gcc`. Ele lê o `cantina.c` e grava um **executável** — um arquivo novo, que é o programa já traduzido. Rodar é rodar esse arquivo, e não o `.c`.',
          'É por isso que o C é rápido: quando o programa roda, a tradução já foi feita. E é por isso que ele recusa coisas que o Python deixaria passar até a hora em que a linha errada fosse executada.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    printf("Cantina aberta!\\n");
    printf("Hoje tem pastel.\\n");
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
Cantina aberta!
Hoje tem pastel.`,
        marcas: ['compilador', 'gcc', 'executável', 'interpretador', 'main', 'printf'],
      },
      {
        id: 'compilar-e-rodar',
        titulo: 'Compilar e rodar pelo terminal',
        resumo: 'Dois comandos, um depois do outro — e o segundo roda o que o primeiro gravou.',
        explicacao: [
          'O primeiro comando é `gcc -Wall -g -o cantina cantina.c`. O `-o cantina` dá nome ao executável; sem ele, o gcc o chama de `a.out`. O `-Wall` liga os **avisos**, e o `-g` grava no executável as linhas do código, que as ferramentas de diagnóstico vão citar.',
          'O segundo comando é `./cantina`. O `./` quer dizer "nesta pasta": sem ele, o terminal procura um programa instalado no sistema com esse nome, e responde `command not found`.',
          'Quando o gcc não escreve nada, deu certo. Em C, silêncio é sucesso.',
        ],
        atencao: 'Mudou o código? Compile de novo. O `./cantina` roda o executável que o gcc gravou da última vez, e não o que está no editor — mudar o `.c` e rodar sem compilar mostra a versão de antes.',
        marcas: ['gcc', '-Wall', '-g', '-o', './', 'terminal', 'a.out'],
      },
      {
        id: 'erro-de-compilacao',
        titulo: 'Quando o gcc recusa',
        resumo: 'Um erro de compilação, e nenhuma linha do programa roda — nem as de antes do erro.',
        explicacao: [
          'O gcc escreve cada erro com o arquivo, a linha e a coluna — `cantina.c:5:5:` —, a mensagem, e a linha do código com uma marca embaixo, no lugar.',
          'Com erro, **não sai executável**. Nenhuma linha do programa roda, nem as que vêm antes do erro: o Python rodaria até a linha errada; o C não roda nada.',
          'Leia o **primeiro** erro antes dos outros. Um erro costuma provocar outros logo abaixo, que somem quando o primeiro é consertado.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    printf("Cantina aberta!\\n")
    printf("Hoje tem pastel.\\n");
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
cantina.c: In function ‘main’:
cantina.c:4:32: error: expected ‘;’ before ‘printf’
    4 |     printf("Cantina aberta!\\n")
      |                                ^
      |                                ;
    5 |     printf("Hoje tem pastel.\\n");
      |     ~~~~~~                      `,
        atencao: 'Quando falta o ponto e vírgula, o gcc só percebe na linha seguinte, onde começa outra coisa. A marca pode estar na linha de baixo: o defeito está na de cima.',
        marcas: ['erro', 'error', 'linha', 'coluna', 'ponto e vírgula'],
      },
      {
        id: 'avisos',
        titulo: 'Os avisos do -Wall',
        resumo: 'O programa compila, e o gcc aponta o que provavelmente está errado.',
        explicacao: [
          'Um **aviso** (`warning`) não impede o executável: o programa compila e roda. Mas o gcc só avisa quando o código faz algo que quase nunca é o que se queria — uma variável que ninguém usa, um formato do `printf` que não combina com o valor, uma variável lida antes de receber valor.',
          'Sem o `-Wall`, metade desses avisos fica calada, e o defeito aparece rodando, às vezes muito depois. Por isso todos os laboratórios compilam com ele, e nenhuma tarefa fecha com aviso.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    int pasteis = 12;
    int coxinhas = 8;
    printf("Pastéis: %d\\n", pasteis);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
cantina.c: In function ‘main’:
cantina.c:5:9: warning: unused variable ‘coxinhas’ [-Wunused-variable]
    5 |     int coxinhas = 8;
      |         ^~~~~~~~
$ ./cantina
Pastéis: 12`,
        marcas: ['aviso', 'warning', '-Wall', 'unused variable'],
      },
      {
        id: 'tipos',
        titulo: 'Tipos, e o printf que precisa saber deles',
        resumo: 'Toda variável declara o tipo, e o formato do printf tem de combinar com ele.',
        explicacao: [
          'No Python o valor carrega o tipo; no C, quem carrega é a **variável**, e ela é declarada com ele: `int` para inteiro, `double` para número com casas, `char` para um caractere.',
          'O `printf` não descobre o tipo sozinho: o formato diz. `%d` para `int`, `%f` para `double` — com `%.2f` para duas casas —, `%c` para `char` e `%s` para texto.',
          'Divisão entre dois inteiros dá inteiro, e joga fora o resto: `7 / 2` é `3`. Para ter `3.5`, um dos dois precisa ser `double`.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    int pasteis = 7;
    int pessoas = 2;
    double preco = 4.5;
    printf("%d por pessoa\\n", pasteis / pessoas);
    printf("%.1f por pessoa\\n", (double) pasteis / pessoas);
    printf("Total: R$ %.2f\\n", pasteis * preco);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
3 por pessoa
3.5 por pessoa
Total: R$ 31.50`,
        marcas: ['int', 'double', 'char', '%d', '%f', 'divisão inteira'],
      },
    ],
  },
  {
    id: 'ponteiros',
    topicos: [
      {
        id: 'endereco',
        titulo: 'Toda variável mora num endereço',
        resumo: 'A memória é uma fila de casas numeradas, e o & diz o número da casa.',
        explicacao: [
          'A memória do computador é uma fila enorme de bytes, e cada byte tem um número: o **endereço de memória**. Uma variável `int` ocupa quatro bytes seguidos, e o endereço dela é o do primeiro.',
          'O operador `&` dá o endereço de uma variável. O `printf` o escreve com `%p`, em hexadecimal: `0x7ffe…` é a região da **pilha**, onde moram as variáveis das funções.',
          'O número muda de uma execução para outra — o sistema sorteia onde a pilha começa, por segurança. O que não muda é a ideia: a variável tem um lugar.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    int pasteis = 12;
    printf("pasteis vale %d\\n", pasteis);
    printf("e mora em %p\\n", (void *) &pasteis);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
pasteis vale 12
e mora em 0x7fffffffddfc`,
        marcas: ['endereço', '&', '%p', 'byte', 'memória', 'hexadecimal'],
      },
      {
        id: 'ponteiro',
        titulo: 'O ponteiro',
        resumo: 'Uma variável que guarda o endereço de outra.',
        explicacao: [
          'Um **ponteiro** é uma variável cujo valor é um endereço. `int *p` declara um ponteiro para `int`: ele guarda onde mora um inteiro.',
          '`p = &pasteis` faz `p` apontar para `pasteis`. A partir daí, `*p` é a variável apontada: ler `*p` lê `pasteis`, e escrever em `*p` muda `pasteis`.',
          'O mesmo `*` aparece em dois papéis: na declaração (`int *p`) diz que é um ponteiro; numa expressão (`*p = 20`) diz "o que está no endereço".',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    int pasteis = 12;
    int *p = &pasteis;
    *p = *p + 3;
    printf("pasteis: %d\\n", pasteis);
    printf("p aponta para pasteis? %s\\n", p == &pasteis ? "sim" : "nao");
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
pasteis: 15
p aponta para pasteis? sim`,
        marcas: ['ponteiro', '*', 'int *', 'desreferenciar', 'apontar'],
      },
      {
        id: 'passar-endereco',
        titulo: 'A função que recebe cópias',
        resumo: 'O C passa o valor; para mudar a variável de quem chamou, passa-se o endereço.',
        explicacao: [
          'Quando uma função é chamada, ela recebe **cópias** dos valores. Mudar o parâmetro muda a cópia, e a variável de quem chamou fica como estava.',
          'Para a função mudar a variável de fora, ela recebe o **endereço**: o parâmetro é um ponteiro, e a chamada passa `&preco`. Dentro, `*preco` é a variável de quem chamou.',
          'É o que o `scanf` faz: `scanf("%d", &n)` passa o endereço de `n`, porque o `scanf` precisa escrever nela. Esquecer o `&` é um dos avisos que o `-Wall` dá.',
        ],
        exemplo: `#include <stdio.h>

void reajustar(double *preco) {
    *preco = *preco * 1.1;
}

int main(void) {
    double pastel = 5.0;
    reajustar(&pastel);
    printf("Pastel: R$ %.2f\\n", pastel);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
Pastel: R$ 5.50`,
        marcas: ['parâmetro', 'cópia', 'passagem por valor', 'scanf', '&'],
      },
      {
        id: 'null',
        titulo: 'O ponteiro que não aponta para nada',
        resumo: 'NULL quer dizer "nenhum lugar" — e seguir para nenhum lugar derruba o programa.',
        explicacao: [
          '`NULL` é o valor de um ponteiro que não aponta para nada. Funções que procuram alguma coisa costumam devolver `NULL` quando não acham, e o `malloc` devolve `NULL` quando não consegue memória.',
          'Seguir um `NULL` — escrever `*p` ou `p->nome` com `p` valendo `NULL` — não tem como dar certo: o endereço zero não é de ninguém. O programa cai, e a lição 5 é inteira sobre isso.',
          'Por isso, ponteiro que pode ser `NULL` se confere antes: `if (p == NULL)`.',
        ],
        marcas: ['NULL', 'ponteiro nulo', 'conferir'],
      },
    ],
  },
  {
    id: 'vetores',
    topicos: [
      {
        id: 'vetor',
        titulo: 'O vetor',
        resumo: 'Vários valores do mesmo tipo, lado a lado, contados a partir do zero.',
        explicacao: [
          '`double precos[4]` reserva quatro `double` seguidos na memória. O primeiro é `precos[0]` e o último é `precos[3]`: os índices vão de zero ao tamanho menos um.',
          'O tamanho é fixo, decidido ao escrever o programa. `sizeof(precos)` dá os bytes do vetor inteiro — 32, quatro vezes oito —, e `sizeof(precos) / sizeof(precos[0])` dá quantos elementos ele tem.',
          'O nome do vetor, usado sozinho, é o endereço do primeiro elemento. É por isso que um vetor passado para uma função não é copiado: ela recebe o endereço.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    double precos[4] = { 4.5, 6.0, 3.5, 7.0 };
    int n = sizeof(precos) / sizeof(precos[0]);
    double total = 0;
    for (int i = 0; i < n; i++)
        total = total + precos[i];
    printf("%d itens, total R$ %.2f\\n", n, total);
    printf("o primeiro custa %.2f\\n", precos[0]);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
4 itens, total R$ 21.00
o primeiro custa 4.50`,
        marcas: ['vetor', 'índice', 'sizeof', '[0]', 'tamanho fixo'],
      },
      {
        id: 'sem-limite',
        titulo: 'O C não confere o índice',
        resumo: 'precos[4] num vetor de quatro não dá erro: lê o que estiver depois.',
        explicacao: [
          'O Python recusa `lista[4]` numa lista de quatro, com `IndexError`. O C não confere nada: `precos[4]` é só "o que estiver quatro posições depois do começo", e lá mora outra coisa — outra variável, ou nada que seja seu.',
          'Ler além do fim devolve lixo, e o programa segue como se estivesse tudo certo. Escrever além do fim estraga o que estava lá. É o erro mais comum de C, e o mais difícil de achar, porque não aparece onde aconteceu.',
          'O laço certo é `for (i = 0; i < n; i++)`, com o menor que. O `<=` passa um do fim.',
        ],
        atencao: 'O gcc do Ubuntu põe uma guarda no fim dos vetores da pilha: escrever além deles costuma terminar em `*** stack smashing detected ***`. É uma rede de segurança, e não uma garantia — ela não pega toda escrita, e não pega leitura nenhuma.',
        marcas: ['índice', 'fora do vetor', 'IndexError', '<=', 'lixo'],
      },
      {
        id: 'lista-e-vetor',
        titulo: 'A lista do Python e o vetor do C',
        resumo: 'O que acontece na memória quando se cria uma lista, e por que o vetor é outra coisa.',
        explicacao: [
          'Um **vetor do C** é um bloco só: `int idades[5]` são vinte bytes seguidos, cinco inteiros, um ao lado do outro. Não há nada além dos números — nem o tamanho, nem o tipo de cada um. Quem sabe que são cinco é o programa.',
          'Uma **lista do Python** é bem mais coisa. `idades = [10, 11, 12]` cria um objeto lista, que guarda o tamanho e um bloco de **ponteiros**, e cada ponteiro aponta para um objeto inteiro separado, com o próprio tipo e o próprio valor. É por isso que uma lista aceita misturar `10` e `"Ana"`: o que ela guarda são endereços.',
          'E a lista cresce. O `append` usa um lugar que sobrou no bloco de ponteiros; quando não sobra, o Python pede um bloco maior, copia os ponteiros para lá e devolve o antigo — e pede com folga, para o próximo `append` não precisar copiar de novo. O vetor do C não cresce: para crescer, é o programa que pede outro bloco, com `realloc`, como na lição 9.',
          'O preço da lista é memória e tempo: cada inteiro do Python ocupa dezenas de bytes, onde o `int` do C ocupa quatro. O preço do vetor é que tudo isso — tamanho, limite, crescimento — passa a ser trabalho de quem programa.',
        ],
        marcas: ['lista', 'vetor', 'Python', 'append', 'ponteiros', 'objeto', 'crescer'],
      },
      {
        id: 'texto',
        titulo: 'Texto é um vetor de char',
        resumo: 'As letras, uma por byte, e um zero no fim dizendo onde acaba.',
        explicacao: [
          'O C não tem tipo de texto. Um texto é um vetor de `char`, uma letra por byte, terminado por um byte zero, escrito `\'\\0\'`. "Ana" ocupa quatro bytes: `A`, `n`, `a` e o zero.',
          'É o zero que diz onde o texto acaba: `strlen` conta as letras até ele, e o `printf` com `%s` escreve até ele. `sizeof` conta o vetor inteiro, usado ou não.',
          'As funções de texto moram no `<string.h>`: `strlen` mede, `strcpy` copia, `strcat` emenda.',
        ],
        exemplo: `#include <stdio.h>
#include <string.h>

int main(void) {
    char lanche[20] = "Pastel";
    printf("%s tem %d letras\\n", lanche, (int) strlen(lanche));
    printf("o vetor tem %d bytes\\n", (int) sizeof(lanche));
    strcat(lanche, " de queijo");
    printf("%s\\n", lanche);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
Pastel tem 6 letras
o vetor tem 20 bytes
Pastel de queijo`,
        marcas: ['char', 'texto', '\\0', 'strlen', 'strcpy', 'strcat', 'string.h'],
      },
      {
        id: 'ler-texto',
        titulo: 'Ler texto do teclado',
        resumo: 'O scanf para no espaço; o fgets lê a linha — e traz o Enter junto.',
        explicacao: [
          '`scanf("%19s", nome)` lê uma palavra: para no primeiro espaço. Sem `&` — `nome` já é o endereço do vetor —, e com o `19` para não passar dos vinte bytes.',
          '`fgets(nome, sizeof(nome), stdin)` lê a linha inteira, com os espaços, e guarda também o Enter do fim. Para tirá-lo: `nome[strcspn(nome, "\\n")] = \'\\0\'` — o `strcspn` acha a posição do Enter, e o zero corta ali.',
          'Misturar os dois tem uma armadilha: o `scanf("%d")` lê o número e deixa o Enter da linha esperando, e o `fgets` seguinte lê esse Enter como uma linha vazia. Um `getchar()` entre os dois o consome.',
        ],
        exemplo: `#include <stdio.h>
#include <string.h>

int main(void) {
    char pedido[40];
    fgets(pedido, sizeof(pedido), stdin);
    printf("[%s]\\n", pedido);
    pedido[strcspn(pedido, "\\n")] = '\\0';
    printf("[%s]\\n", pedido);
    return 0;
}`,
        exemploComo: 'c',
        exemploEntrada: ['Pastel de queijo'],
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
[Pastel de queijo
]
[Pastel de queijo]`,
        marcas: ['scanf', 'fgets', 'strcspn', 'Enter', 'getchar', 'stdin'],
      },
      {
        id: 'comparar-textos',
        titulo: 'Comparar textos',
        resumo: 'O == compara endereços; quem compara as letras é o strcmp.',
        explicacao: [
          'Dois vetores de `char` com as mesmas letras moram em lugares diferentes. `a == b` pergunta se são o **mesmo lugar**, e a resposta é não. O `-Wall` avisa: `comparison between two arrays`, e a nota diz que o que se está comparando são os endereços.',
          '`strcmp(a, b)` compara letra por letra e devolve zero quando são iguais. Por isso se escreve `strcmp(a, b) == 0`, que se lê "são iguais".',
        ],
        exemplo: `#include <stdio.h>
#include <string.h>

int main(void) {
    char pedido[20] = "pastel";
    char cardapio[20] = "pastel";
    printf("mesmo lugar? %s\\n", pedido == cardapio ? "sim" : "nao");
    printf("mesmas letras? %s\\n", strcmp(pedido, cardapio) == 0 ? "sim" : "nao");
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
cantina.c: In function ‘main’:
cantina.c:7:40: warning: comparison between two arrays [-Warray-compare]
    7 |     printf("mesmo lugar? %s\\n", pedido == cardapio ? "sim" : "nao");
      |                                        ^~
cantina.c:7:40: note: use ‘&pedido[0] == &cardapio[0]’ to compare the addresses
$ ./cantina
mesmo lugar? nao
mesmas letras? sim`,
        marcas: ['strcmp', '==', 'comparar', 'texto'],
      },
    ],
  },
  {
    id: 'memoria',
    topicos: [
      {
        id: 'pilha',
        titulo: 'A memória de pilha',
        resumo: 'Onde moram as variáveis das funções, que nascem na chamada e somem na volta.',
        explicacao: [
          'Cada chamada de função ganha um pedaço da **pilha**: é ali que moram as variáveis dela e os parâmetros. Quando a função volta, o pedaço é devolvido, e as variáveis deixam de existir.',
          'A pilha é rápida e se arruma sozinha — ninguém precisa devolver nada. Em troca, tem dois limites: o tamanho de cada variável é decidido ao escrever o programa (`int idades[5]` são cinco, sempre), e nada sobrevive à volta da função.',
          'E ela é pequena: oito megabytes, num Linux comum. Uma recursão que não para enche a pilha, e o programa cai.',
        ],
        marcas: ['pilha', 'stack', 'variável local', 'chamada', 'tamanho fixo'],
      },
      {
        id: 'malloc',
        titulo: 'A memória dinâmica',
        resumo: 'Um bloco pedido com malloc, do tamanho que o programa decidir enquanto roda.',
        explicacao: [
          'A **memória dinâmica** — o *heap* — é a que o programa pede quando precisa, com `malloc`, e devolve quando termina, com `free`. O tamanho é decidido rodando: dá para ler quantos são e só então pedir.',
          '`malloc` recebe o tamanho em **bytes** e devolve o endereço do começo do bloco. Para `n` inteiros, `malloc(n * sizeof(int))`. O bloco é usado como um vetor: `vendas[i]`.',
          'O bloco não some quando a função volta: ele vive até alguém chamar `free`. Esse é o poder, e o perigo, da memória dinâmica.',
        ],
        exemplo: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    scanf("%d", &n);
    int *vendas = malloc(n * sizeof(int));
    if (vendas == NULL)
        return 1;
    int total = 0;
    for (int i = 0; i < n; i++) {
        scanf("%d", &vendas[i]);
        total = total + vendas[i];
    }
    printf("%d dias, %d pastéis\\n", n, total);
    free(vendas);
    return 0;
}`,
        exemploComo: 'c',
        exemploEntrada: ['3', '12 15 9'],
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
3 dias, 36 pastéis`,
        marcas: ['malloc', 'heap', 'memória dinâmica', 'sizeof', 'stdlib.h', 'NULL'],
      },
      {
        id: 'free',
        titulo: 'Devolver com free',
        resumo: 'Cada bloco pedido tem de ser devolvido uma vez — e depois disso, não é mais seu.',
        explicacao: [
          '`free(vendas)` devolve o bloco. Cada `malloc` pede um `free`, e um só: devolver duas vezes o mesmo bloco derruba o programa, com `free(): double free detected`.',
          'Depois do `free`, o ponteiro continua guardando o endereço, mas o bloco não é mais do programa. Ler ou escrever ali é usar memória devolvida — o `-Wall` avisa quando percebe (`used after ‘free’`), e o Valgrind acusa sempre.',
          'Esquecer o `free` não dá erro nenhum: é o vazamento, da lição 7.',
        ],
        atencao: 'O `free` não zera o ponteiro. Quem quer se proteger escreve `vendas = NULL;` logo depois.',
        marcas: ['free', 'double free', 'use after free', 'devolver'],
      },
      {
        id: 'bytes',
        titulo: 'O malloc conta em bytes',
        resumo: 'malloc(n) dá n bytes, e um int ocupa quatro: o bloco sai pequeno, e ninguém avisa.',
        explicacao: [
          'O engano mais comum com `malloc` é pedir `malloc(n)` querendo `n` inteiros. Vêm `n` bytes, um quarto do necessário, e o programa escreve além do fim do bloco sem erro nenhum na hora.',
          'Quem acha é o **Valgrind**, uma ferramenta que roda o programa vigiando cada acesso à memória. `Invalid write of size 4` é ele dizendo: o programa escreveu um `int` fora de qualquer bloco seu — e diz a linha, e de que `malloc` era o bloco ao lado.',
        ],
        exemplo: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n = 3;
    int *vendas = malloc(n);
    for (int i = 0; i < n; i++)
        vendas[i] = 10 * (i + 1);
    printf("ultima venda: %d\\n", vendas[n - 1]);
    free(vendas);
    return 0;
}`,
        exemploComo: 'c',
        exemploValgrind: true,
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ valgrind --leak-check=full ./cantina
==4242== Memcheck, a memory error detector
==4242== Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.
==4242== Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info
==4242== Command: ./cantina
==4242== 
==4242== Invalid write of size 4
==4242==    at 0x109CDA: main (cantina.c:8)
==4242==  Address 0x4a7c040 is 0 bytes inside a block of size 3 alloc'd
==4242==    at 0x4846828: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==4242==    by 0x109C9C: main (cantina.c:6)
==4242== 
==4242== Invalid read of size 4
==4242==    at 0x109CF9: main (cantina.c:9)
==4242==  Address 0x4a7c048 is 5 bytes after a block of size 3 alloc'd
==4242==    at 0x4846828: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==4242==    by 0x109C9C: main (cantina.c:6)
==4242== 
ultima venda: 30
==4242== 
==4242== HEAP SUMMARY:
==4242==     in use at exit: 0 bytes in 0 blocks
==4242==   total heap usage: 2 allocs, 2 frees, 1,027 bytes allocated
==4242== 
==4242== All heap blocks were freed -- no leaks are possible
==4242== 
==4242== For lists of detected and suppressed errors, rerun with: -s
==4242== ERROR SUMMARY: 4 errors from 2 contexts (suppressed: 0 from 0)`,
        marcas: ['malloc', 'sizeof', 'bytes', 'Valgrind', 'Invalid write'],
      },
    ],
  },
  {
    id: 'segfault',
    topicos: [
      {
        id: 'falha',
        titulo: 'A falha de segmentação',
        resumo: 'O sistema derruba o programa que mexe em memória que não é dele.',
        explicacao: [
          'Cada programa só pode mexer na memória que é dele: a pilha, os blocos que pediu, as variáveis globais. Quando ele tenta ler ou escrever fora disso, o sistema o derruba na hora. É a **falha de segmentação**, e o terminal escreve `Segmentation fault (core dumped)`.',
          'Não há mensagem do programa, nem linha, nem nome de função: só isso. O que o programa escreveu antes, com `\\n`, aparece; o resto se perde.',
          'O código de saída é 139 — 128 mais 11, o número do sinal que o sistema mandou.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    int *estoque = NULL;
    printf("conferindo o estoque\\n");
    printf("pastéis: %d\\n", *estoque);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
conferindo o estoque
Segmentation fault (core dumped)`,
        marcas: ['falha de segmentação', 'segmentation fault', 'SIGSEGV', '139', 'core dumped'],
      },
      {
        id: 'causas',
        titulo: 'De onde ela vem',
        resumo: 'O ponteiro nulo, o ponteiro sem valor, o índice muito longe e a recursão sem fim.',
        explicacao: [
          'Quase toda falha de segmentação é uma destas quatro: seguir um ponteiro **NULL**; seguir um ponteiro que nunca recebeu valor; usar um índice muito além do fim de um vetor; e a **recursão** que nunca para, até a pilha acabar.',
          'Repare que nenhuma delas é erro de compilação. O gcc às vezes avisa — `is used uninitialized`, `infinite recursion` —, e é mais um motivo para ler os avisos.',
        ],
        marcas: ['NULL', 'não inicializado', 'índice', 'recursão', 'pilha'],
      },
      {
        id: 'valgrind-acha',
        titulo: 'O Valgrind diz a linha',
        resumo: 'Rodado pelo Valgrind, o mesmo programa cai dizendo onde e por quê.',
        explicacao: [
          '`valgrind ./cantina` roda o programa vigiado. Quando ele cai, o Valgrind escreve o que o programa tentou — `Invalid read of size 4` — e a **pilha de chamadas**: a função e a linha de cada uma, da mais funda para a de fora. A última linha, `main (cantina.c:…)`, diz de onde partiu.',
          'O endereço vem dito também. "not stack\'d, malloc\'d or (recently) free\'d" quer dizer que não era de ninguém; um endereço quase zero é a assinatura de um `NULL` seguido.',
          'As linhas aparecem porque o programa foi compilado com `-g`. Sem ele, o Valgrind só tem os endereços.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    int *estoque = NULL;
    printf("pastéis: %d\\n", *estoque);
    return 0;
}`,
        exemploComo: 'c',
        exemploValgrind: true,
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ valgrind --leak-check=full ./cantina
==4242== Memcheck, a memory error detector
==4242== Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.
==4242== Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info
==4242== Command: ./cantina
==4242== 
==4242== Invalid read of size 4
==4242==    at 0x109C7D: main (cantina.c:5)
==4242==  Address 0x0 is not stack'd, malloc'd or (recently) free'd
==4242== 
==4242== 
==4242== Process terminating with default action of signal 11 (SIGSEGV)
==4242==  Access not within mapped region at address 0x0
==4242==    at 0x109C7D: main (cantina.c:5)
==4242==  If you believe this happened as a result of a stack
==4242==  overflow in your program's main thread (unlikely but
==4242==  possible), you can try to increase the size of the
==4242==  main thread stack using the --main-stacksize= flag.
==4242==  The main thread stack size used in this run was 8388608.
==4242== 
==4242== HEAP SUMMARY:
==4242==     in use at exit: 0 bytes in 0 blocks
==4242==   total heap usage: 0 allocs, 0 frees, 0 bytes allocated
==4242== 
==4242== All heap blocks were freed -- no leaks are possible
==4242== 
==4242== For lists of detected and suppressed errors, rerun with: -s
==4242== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)
Segmentation fault (core dumped)`,
        marcas: ['Valgrind', 'Invalid read', 'pilha de chamadas', '-g', 'linha'],
      },
      {
        id: 'conferir',
        titulo: 'Conferir antes de seguir',
        resumo: 'O ponteiro que pode ser NULL se confere, e o caso de não achar vira uma resposta.',
        explicacao: [
          'O conserto quase nunca é na linha que caiu: é antes dela. A função que procura e não acha devolve `NULL` de propósito — é a resposta "não achei" —, e quem chamou precisa tratar essa resposta.',
          '`if (lanche == NULL) { printf("não tem\\n"); return 0; }` transforma a queda numa mensagem. O programa que trata o caso de não achar é o programa certo; o que confia que sempre vai achar é o que cai no primeiro pedido estranho.',
        ],
        marcas: ['NULL', 'conferir', 'if', 'tratar'],
      },
    ],
  },
  {
    id: 'arquivos',
    topicos: [
      {
        id: 'por-que-dividir',
        titulo: 'Um programa, vários arquivos',
        resumo: 'Cada assunto no seu .c, e o gcc junta todos num executável só.',
        explicacao: [
          'Um programa de verdade não cabe num arquivo. O C o divide em vários `.c`, cada um com um assunto: o `main.c` com o começo, o `estoque.c` com as funções do estoque.',
          'O gcc compila cada `.c` separado e depois **junta** todos num executável: `gcc -Wall -g -o cantina main.c estoque.c`. Todos os `.c` do programa vão na linha.',
        ],
        marcas: ['arquivo', '.c', 'dividir', 'gcc', 'módulo'],
      },
      {
        id: 'cabecalho',
        titulo: 'O cabeçalho .h',
        resumo: 'O arquivo que promete quais funções existem, para quem vai usá-las.',
        explicacao: [
          'Para o `main.c` chamar uma função escrita no `estoque.c`, ele precisa saber que ela existe e como se chama: o tipo da volta e dos parâmetros. Essa promessa é o **protótipo** — a primeira linha da função, terminada em ponto e vírgula: `int repor(int atual, int chegou);`.',
          'Os protótipos de um assunto moram num **cabeçalho**, o `estoque.h`, e quem usa escreve `#include "estoque.h"`. As aspas, e não os sinais de menor e maior, dizem "desta pasta". O próprio `estoque.c` também inclui o cabeçalho, e o gcc confere que a promessa e a função batem.',
          'O cabeçalho começa com `#ifndef ESTOQUE_H`, `#define ESTOQUE_H` e termina com `#endif`: é a **guarda de inclusão**, que faz o conteúdo valer uma vez só, mesmo que dois arquivos o incluam.',
        ],
        marcas: ['cabeçalho', '.h', 'protótipo', '#include', '#ifndef', 'guarda de inclusão'],
      },
      {
        id: 'prototipo',
        titulo: 'A função que ninguém declarou',
        resumo: 'Sem o protótipo, o gcc adivinha — e avisa que adivinhou.',
        explicacao: [
          'Chamar uma função antes de o gcc ter visto o protótipo dela dá o aviso `implicit declaration of function`. O gcc segue adivinhando que ela devolve `int` — e se ela devolve `double`, o número chega errado, sem erro nenhum.',
          'O conserto é sempre o mesmo: o protótipo antes do uso. Num arquivo só, basta a função vir antes do `main`, ou o protótipo lá em cima; em vários arquivos, é para isso que o cabeçalho existe.',
        ],
        exemplo: `#include <stdio.h>

int main(void) {
    printf("%d pastéis\\n", dobro(6));
    return 0;
}

int dobro(int x) {
    return 2 * x;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
cantina.c: In function ‘main’:
cantina.c:4:28: warning: implicit declaration of function ‘dobro’ [-Wimplicit-function-declaration]
    4 |     printf("%d pastéis\\n", dobro(6));
      |                            ^~~~~
$ ./cantina
12 pastéis`,
        marcas: ['implicit declaration', 'protótipo', 'declaração', 'aviso'],
      },
      {
        id: 'ligador',
        titulo: 'O ligador',
        resumo: 'O passo que junta os arquivos — e reclama da função prometida que ninguém escreveu.',
        explicacao: [
          'Compilar tem duas partes. Primeiro cada `.c` vira código de máquina, conferido contra os protótipos que ele viu. Depois o **ligador** — o `ld` — junta todos e liga cada chamada à função de verdade.',
          'Se o protótipo prometeu uma função e nenhum dos arquivos da linha a escreveu, o erro é do ligador: `undefined reference to`. O código está certo; falta um arquivo na linha do gcc, ou falta escrever a função.',
          'O contrário também acontece: a mesma função escrita em dois arquivos dá `multiple definition`. É o que se ganha incluindo um `.c` em vez do `.h`.',
        ],
        exemplo: `#include <stdio.h>

int repor(int atual, int chegou);

int main(void) {
    printf("%d pastéis\\n", repor(4, 20));
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
/usr/bin/ld: /tmp/ccTJEDnX.o: in function \`main':
/home/desbravador/projeto/cantina.c:6:(.text+0x13): undefined reference to \`repor'
collect2: error: ld returned 1 exit status`,
        marcas: ['ligador', 'ld', 'undefined reference', 'multiple definition', 'linker'],
      },
    ],
  },
  {
    id: 'vazamento',
    topicos: [
      {
        id: 'vazamento',
        titulo: 'O vazamento de memória',
        resumo: 'O bloco que ninguém devolveu, e que ninguém consegue mais devolver.',
        explicacao: [
          'Um **vazamento de memória** é um bloco pedido com `malloc` que nunca volta com `free` — e, pior, cujo endereço o programa perdeu: não há mais como devolvê-lo.',
          'Ele não dá erro, não muda a saída, e some quando o programa termina — o sistema recolhe tudo. É por isso que passa despercebido. O estrago é no programa que fica rodando: um servidor que vaza um pouco a cada pedido ocupa a memória do computador inteiro em alguns dias.',
          'No Python isso não acontece desse jeito: o coletor de lixo devolve o que ninguém mais usa. No C, quem devolve é quem programou.',
        ],
        marcas: ['vazamento', 'memory leak', 'malloc', 'free', 'coletor de lixo'],
      },
      {
        id: 'valgrind-vazamento',
        titulo: 'O Valgrind mostra o vazamento',
        resumo: 'O resumo da memória no fim, e com --leak-check=full, de qual malloc veio cada bloco.',
        explicacao: [
          'No fim de toda execução, o Valgrind escreve o **HEAP SUMMARY**: quanto ficou em uso, quantos blocos foram pedidos e quantos devolvidos. "All heap blocks were freed" é o programa limpo.',
          'Com `--leak-check=full`, ele diz também **de onde** veio cada bloco perdido: "definitely lost", o tamanho, e a pilha do `malloc` que o pediu — a função e a linha. É por aí que se acha o `free` que falta.',
          'Os números podem incluir blocos que não são seus: o `printf` e o `scanf` pedem um para a tela e um para o teclado. Eles são devolvidos sozinhos quando o programa termina normalmente.',
        ],
        exemplo: `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

char *anotar(const char *pedido) {
    char *copia = malloc(strlen(pedido) + 1);
    strcpy(copia, pedido);
    return copia;
}

int main(void) {
    char *um = anotar("pastel");
    char *dois = anotar("suco");
    printf("%s e %s\\n", um, dois);
    free(um);
    return 0;
}`,
        exemploComo: 'c',
        exemploValgrind: true,
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ valgrind --leak-check=full ./cantina
==4242== Memcheck, a memory error detector
==4242== Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.
==4242== Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info
==4242== Command: ./cantina
==4242== 
pastel e suco
==4242== 
==4242== HEAP SUMMARY:
==4242==     in use at exit: 5 bytes in 1 blocks
==4242==   total heap usage: 3 allocs, 2 frees, 1,036 bytes allocated
==4242== 
==4242== 5 bytes in 1 blocks are definitely lost in loss record 1 of 1
==4242==    at 0x4846828: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==4242==    by 0x10924E: anotar (cantina.c:6)
==4242==    by 0x109894: main (cantina.c:13)
==4242== 
==4242== LEAK SUMMARY:
==4242==    definitely lost: 5 bytes in 1 blocks
==4242==    indirectly lost: 0 bytes in 0 blocks
==4242==      possibly lost: 0 bytes in 0 blocks
==4242==    still reachable: 0 bytes in 0 blocks
==4242==         suppressed: 0 bytes in 0 blocks
==4242== 
==4242== For lists of detected and suppressed errors, rerun with: -s
==4242== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)`,
        marcas: ['Valgrind', 'HEAP SUMMARY', '--leak-check=full', 'definitely lost', 'All heap blocks were freed'],
      },
      {
        id: 'tipos-de-perda',
        titulo: 'Perdido de vez, perdido junto e ainda alcançável',
        resumo: 'As três palavras do resumo do Valgrind, e qual delas conserta qual.',
        explicacao: [
          '**definitely lost**: ninguém guarda o endereço do bloco. É o vazamento clássico, e é o primeiro a consertar.',
          '**indirectly lost**: o bloco só era alcançável por outro que se perdeu — os nós de uma lista cujo começo se perdeu. Consertar o primeiro costuma resolver estes.',
          '**still reachable**: o endereço ainda estava guardado, numa variável global, quando o programa acabou. Não é vazamento no sentido de perder, mas é memória que não voltou.',
        ],
        marcas: ['definitely lost', 'indirectly lost', 'still reachable', 'LEAK SUMMARY'],
      },
      {
        id: 'ordem',
        titulo: 'A ordem dos free',
        resumo: 'O bloco que guarda o caminho até os outros é o último a sair.',
        explicacao: [
          'Um vetor de textos pedido com `malloc`, cada texto pedido também com `malloc`, são vários blocos: o vetor e cada texto. Devolver o vetor primeiro perde o caminho até os textos — e ler `nomes[i]` depois do `free(nomes)` é ler memória devolvida.',
          'A regra é de dentro para fora: primeiro os textos, num laço, depois o vetor. O Valgrind acusa a ordem errada com `Invalid read`, apontando o bloco já devolvido.',
        ],
        exemplo: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *precos = malloc(5 * sizeof(int));
    for (int i = 0; i < 5; i++)
        precos[i] = 4 + i;
    free(precos);
    printf("o suco custava %d\\n", precos[4]);
    return 0;
}`,
        exemploComo: 'c',
        exemploValgrind: true,
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
cantina.c: In function ‘main’:
cantina.c:9:41: warning: pointer ‘precos’ used after ‘free’ [-Wuse-after-free]
    9 |     printf("o suco custava %d\\n", precos[4]);
      |                                         ^
cantina.c:8:5: note: call to ‘free’ here
    8 |     free(precos);
      |     ^~~~~~~~~~~~
$ valgrind --leak-check=full ./cantina
==4242== Memcheck, a memory error detector
==4242== Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.
==4242== Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info
==4242== Command: ./cantina
==4242== 
==4242== Invalid read of size 4
==4242==    at 0x109CF9: main (cantina.c:9)
==4242==  Address 0x4a7c050 is 16 bytes inside a block of size 20 free'd
==4242==    at 0x484988F: free (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==4242==    by 0x109CDA: main (cantina.c:8)
==4242==  Block was alloc'd at
==4242==    at 0x4846828: malloc (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==4242==    by 0x109C7D: main (cantina.c:5)
==4242== 
o suco custava 8
==4242== 
==4242== HEAP SUMMARY:
==4242==     in use at exit: 0 bytes in 0 blocks
==4242==   total heap usage: 2 allocs, 2 frees, 1,044 bytes allocated
==4242== 
==4242== All heap blocks were freed -- no leaks are possible
==4242== 
==4242== For lists of detected and suppressed errors, rerun with: -s
==4242== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)`,
        marcas: ['free', 'ordem', 'Invalid read', 'use after free'],
      },
    ],
  },
  {
    id: 'lista',
    topicos: [
      {
        id: 'struct',
        titulo: 'A struct',
        resumo: 'Vários campos de tipos diferentes, juntos sob um nome.',
        explicacao: [
          'Uma `struct` junta campos: `struct lanche { char nome[20]; double preco; };`. Uma variável `struct lanche l` tem os dois, e cada um se alcança com ponto: `l.preco`.',
          'Com um ponteiro para a struct, os campos se alcançam com a seta: `p->preco`, que quer dizer `(*p).preco`. É a forma que aparece em tudo o que é encadeado.',
        ],
        exemplo: `#include <stdio.h>

struct lanche {
    char nome[20];
    double preco;
};

int main(void) {
    struct lanche l = { "Pastel", 5.0 };
    struct lanche *p = &l;
    p->preco = p->preco + 0.5;
    printf("%s: R$ %.2f\\n", l.nome, l.preco);
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
Pastel: R$ 5.50`,
        marcas: ['struct', 'campo', '.', '->', 'ponteiro para struct'],
      },
      {
        id: 'no',
        titulo: 'O nó e a lista encadeada',
        resumo: 'Cada nó guarda um valor e o endereço do próximo; a lista é o endereço do primeiro.',
        explicacao: [
          'Uma **lista encadeada** é feita de **nós**, cada um pedido com `malloc`: o nó guarda um valor e um ponteiro para o próximo nó, `prox`. O último aponta para `NULL`, que quer dizer "acabou".',
          'A lista inteira é só o endereço do primeiro nó. Uma lista vazia é um ponteiro `NULL`.',
          'Diferente do vetor, os nós não ficam lado a lado na memória: cada um está onde o `malloc` o pôs, e é o `prox` que liga um ao outro. Por isso a lista cresce sem copiar nada — e por isso, para achar o décimo, é preciso passar pelos nove de antes.',
        ],
        exemplo: `#include <stdio.h>
#include <stdlib.h>

struct no {
    int pedido;
    struct no *prox;
};

int main(void) {
    struct no *fila = NULL;
    for (int i = 3; i >= 1; i--) {
        struct no *novo = malloc(sizeof(struct no));
        novo->pedido = i;
        novo->prox = fila;
        fila = novo;
    }
    for (struct no *p = fila; p != NULL; p = p->prox)
        printf("pedido %d\\n", p->pedido);
    while (fila != NULL) {
        struct no *prox = fila->prox;
        free(fila);
        fila = prox;
    }
    return 0;
}`,
        exemploComo: 'c',
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
pedido 1
pedido 2
pedido 3`,
        marcas: ['lista encadeada', 'nó', 'prox', 'NULL', 'malloc'],
      },
      {
        id: 'percorrer',
        titulo: 'Percorrer, buscar e inserir',
        resumo: 'Andar de nó em nó até o NULL — e pendurar o novo no começo ou no fim.',
        explicacao: [
          'Percorrer é sempre o mesmo laço: `for (p = lista; p != NULL; p = p->prox)`. **Buscar** é percorrer até achar — e devolver `NULL` quando chegar ao fim sem achar.',
          '**Inserir no começo** é o mais simples: o novo nó aponta para o antigo primeiro, e passa a ser o primeiro. **Inserir no fim** pede andar até o último nó, o que tem `prox` valendo `NULL`, e pendurar o novo nele — com o cuidado de que, na lista vazia, não há último: o novo é a lista.',
        ],
        marcas: ['percorrer', 'buscar', 'inserir', 'começo', 'fim'],
      },
      {
        id: 'remover',
        titulo: 'Remover',
        resumo: 'Religar o anterior ao seguinte, e só então devolver o nó.',
        explicacao: [
          'Para tirar um nó do meio, o nó **anterior** precisa passar a apontar para o **seguinte**: `anterior->prox = p->prox`. Por isso a remoção anda guardando o anterior.',
          'Se o nó tirado é o primeiro, não há anterior: o que muda é o começo da lista, `lista = p->prox` — e a função devolve o começo novo.',
          'Depois de religar, o nó sai com `free(p)`. Antes não: depois do `free`, ler `p->prox` é ler memória devolvida.',
        ],
        atencao: 'Os quatro casos que se testam: tirar o primeiro, um do meio, o último, e um que não está. O que quase todo mundo esquece é o primeiro.',
        marcas: ['remover', 'anterior', 'religar', 'free', 'primeiro nó'],
      },
    ],
  },
  {
    id: 'examinador',
    topicos: [
      {
        id: 'entender',
        titulo: 'Entender o problema antes de escrever',
        resumo: 'O que entra, o que sai, e um exemplo resolvido à mão.',
        explicacao: [
          'O requisito 7 é um problema que o examinador define na hora. O primeiro passo não é escrever código: é dizer em palavras o que entra (de onde, em que formato, quando acaba), o que sai (exatamente, com que texto) e resolver **um exemplo pequeno à mão**.',
          'O exemplo à mão é o primeiro teste do programa: quando ele rodar, a saída tem de bater com o que se escreveu no papel.',
        ],
        marcas: ['problema', 'entrada', 'saída', 'exemplo', 'planejar'],
      },
      {
        id: 'por-partes',
        titulo: 'Por partes, compilando sempre',
        resumo: 'Uma função de cada vez, e o gcc a cada passo.',
        explicacao: [
          'Escreva o programa em partes pequenas — ler a entrada, depois guardar, depois calcular, depois escrever — e compile depois de cada uma. Um erro de compilação em dez linhas novas se acha; em cem, não.',
          'Cada parte que vira função ganha nome e se testa sozinha. É o que o examinador vai ver quando pedir para explicar o programa.',
        ],
        marcas: ['funções', 'compilar', 'incremental', 'testar'],
      },
      {
        id: 'crescer',
        titulo: 'O vetor que cresce',
        resumo: 'Quando não se sabe quantos serão, pede-se mais com realloc.',
        explicacao: [
          'Quando o problema não diz quantos itens vêm, um vetor fixo vai faltar ou sobrar. A saída é o que a lista do Python faz por dentro: começar pequeno e, quando encher, pedir um bloco maior com `realloc(bloco, novoTamanho)`.',
          'O `realloc` devolve o endereço do bloco novo — que pode ser outro lugar, com o conteúdo copiado —, e o antigo deixa de valer. Por isso se guarda a volta numa variável nova e se confere `NULL` antes de trocar: se ele falhar, o antigo continua sendo seu.',
        ],
        exemplo: `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *vendas = NULL;
    int n = 0;
    int venda;
    while (scanf("%d", &venda) == 1) {
        int *maior = realloc(vendas, (n + 1) * sizeof(int));
        if (maior == NULL) {
            free(vendas);
            return 1;
        }
        vendas = maior;
        vendas[n] = venda;
        n++;
    }
    int total = 0;
    for (int i = 0; i < n; i++)
        total = total + vendas[i];
    printf("%d vendas, R$ %d\\n", n, total);
    free(vendas);
    return 0;
}`,
        exemploComo: 'c',
        exemploEntrada: ['5 7 4 6 5'],
        exemploSaida: `$ gcc -Wall -g -o cantina cantina.c
$ ./cantina
5 vendas, R$ 27`,
        marcas: ['realloc', 'crescer', 'NULL', 'vetor dinâmico'],
      },
      {
        id: 'conferir-tudo',
        titulo: 'Conferir como o examinador confere',
        resumo: 'O exemplo do enunciado, os casos da beirada, uma entrada grande e o Valgrind.',
        explicacao: [
          'Antes de entregar: rode com o exemplo do enunciado; depois com os casos da **beirada** — nada na entrada, um item só, o valor no limite da faixa —; depois com uma entrada grande, que derruba qualquer limite fixo; e por fim com o **Valgrind**, que tem de terminar com "All heap blocks were freed" e zero erros.',
          'O programa que só funciona com o exemplo do enunciado é o que o examinador derruba com o segundo exemplo.',
        ],
        marcas: ['testar', 'beirada', 'Valgrind', 'entrada grande', 'entregar'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, na ordem dos módulos — é por aqui que as travas os percorrem. */
export const TOPICOS_DE_C: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_C: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'O compilador',
    resumo: 'O gcc que traduz o programa inteiro, e o executável que ele grava.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m1-teoria'], perguntas: 4,
        titulo: 'Compilar, e só então rodar',
        resumo: 'O compilador, os dois comandos, o erro que segura tudo e os avisos.',
        topicos: cap('compilar'),
      },
      {
        id: 'm1-lab', tipo: 'c', licao: 'compilar',
        titulo: 'O primeiro programa em C',
        resumo: 'O gcc que recusa, o programa consertado, e o executável velho que roda a versão de antes.',
        verificacoes: ['recusou', 'limpo', 'rodou', 'velho'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'Ponteiros',
    resumo: 'O endereço de cada variável, e a variável que guarda um endereço.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m2-teoria'], perguntas: 4,
        titulo: 'Onde moram as variáveis',
        resumo: 'O endereço, o ponteiro, a função que recebe cópias e o NULL.',
        topicos: cap('ponteiros'),
      },
      {
        id: 'm2-lab', tipo: 'c', licao: 'ponteiros',
        titulo: 'A contagem da gincana',
        resumo: 'A função que troca os pontos de lugar, e o endereço da variável escrito na tela.',
        verificacoes: ['troca', 'endereco'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Vetores e textos',
    resumo: 'Valores lado a lado, o texto que termina num zero, e a lista do Python por dentro.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m3-teoria'], perguntas: 4,
        titulo: 'Lado a lado na memória',
        resumo: 'O vetor, o índice sem conferência, a lista do Python, o texto e o strcmp.',
        topicos: cap('vetores'),
      },
      {
        id: 'm3-lab', tipo: 'c', licao: 'vetores',
        titulo: 'As notas da unidade',
        resumo: 'O laço que começa no lugar certo, e o nome lido inteiro, com o espaço.',
        verificacoes: ['soma', 'nome'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Memória dinâmica',
    resumo: 'A pilha que se arruma sozinha, e o bloco que se pede e se devolve.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m4-teoria'], perguntas: 4,
        titulo: 'Pedir e devolver',
        resumo: 'A pilha, o malloc, o free e o bloco que sai pequeno.',
        topicos: cap('memoria'),
      },
      {
        id: 'm4-lab', tipo: 'c', licao: 'memoria',
        titulo: 'As idades do acampamento',
        resumo: 'O vetor fixo que não cabe, o bloco do tamanho certo e o free no fim.',
        verificacoes: ['media', 'tamanho', 'free'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'Falha de segmentação',
    resumo: 'O programa que mexe no que não é dele, e o sistema que o derruba.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m5-teoria'], perguntas: 4,
        titulo: 'Quando o sistema derruba',
        resumo: 'A falha de segmentação, as causas, o Valgrind que diz a linha e o conserto antes dela.',
        topicos: cap('segfault'),
      },
      {
        id: 'm5-lab', tipo: 'c', licao: 'segfault',
        titulo: 'Quem é do clube',
        resumo: 'O nome que não está na lista, o NULL seguido, e o programa que responde em vez de cair.',
        verificacoes: ['caiu', 'onde', 'trata'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'Vários arquivos',
    resumo: 'O programa dividido, o cabeçalho que promete e o ligador que cobra.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m6-teoria'], perguntas: 4,
        titulo: 'Dividir o programa',
        resumo: 'Os vários .c, o cabeçalho, o protótipo e o ligador.',
        topicos: cap('arquivos'),
      },
      {
        id: 'm6-lab', tipo: 'c', licao: 'arquivos',
        titulo: 'As contas da unidade',
        resumo: 'O ligador que não acha a função, o cabeçalho completo e os dois arquivos juntos.',
        verificacoes: ['ligador', 'cabecalho', 'rodou'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'Vazamento de memória',
    resumo: 'O bloco que ninguém devolve, e a ferramenta que o encontra.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m7-teoria'], perguntas: 4,
        titulo: 'A memória que não volta',
        resumo: 'O vazamento, o Valgrind, as três perdas e a ordem dos free.',
        topicos: cap('vazamento'),
      },
      {
        id: 'm7-lab', tipo: 'c', licao: 'vazamento',
        titulo: 'A lista do acampamento',
        resumo: 'Provocar o vazamento, mostrá-lo com o Valgrind e devolver tudo, na ordem certa.',
        verificacoes: ['mostrou', 'consertou', 'conferiu'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'Lista encadeada',
    resumo: 'Os nós ligados por ponteiros, e as três operações.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m8-teoria'], perguntas: 4,
        titulo: 'Nó por nó',
        resumo: 'A struct, o nó, percorrer, inserir e remover.',
        topicos: cap('lista'),
      },
      {
        id: 'm8-lab', tipo: 'c', licao: 'lista',
        titulo: 'A lista de chamada',
        resumo: 'Inserir no fim, buscar pelo nome, remover de qualquer lugar e devolver todos os nós.',
        verificacoes: ['inserir', 'buscar', 'remover', 'liberar'],
      },
    ],
  },
  {
    id: 'm9',
    titulo: 'O problema do examinador',
    resumo: 'Um problema de verdade, resolvido por partes e conferido como o examinador confere.',
    licoes: [
      {
        id: 'm9-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_C['m9-teoria'], perguntas: 4,
        titulo: 'Do enunciado ao programa',
        resumo: 'Entender, dividir, crescer com realloc e conferir.',
        topicos: cap('examinador'),
      },
      {
        id: 'm9-lab', tipo: 'c', licao: 'examinador',
        titulo: 'As inscrições do campori',
        resumo: 'A recusa na hora, o resumo por unidade, sem limite fixo, e a memória devolvida.',
        verificacoes: ['recusa', 'unidades', 'sem-limite', 'memoria'],
      },
    ],
  },
];
