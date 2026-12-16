/**
 * Os programas com que cada lição de fazer da CC-SI001 abre.
 *
 * Cada um chega com o defeito que a lição existe para mostrar — o ponto e
 * vírgula que falta, a função que recebe cópias, o laço que passa do fim, o
 * bloco pequeno demais, o ponteiro nulo seguido, a função sem protótipo, a
 * memória que ninguém devolve —, e o enunciado mora no comentário do topo,
 * que é onde ele fica à vista enquanto se escreve. A saída esperada está lá
 * com todas as letras: quem confere o próprio programa precisa saber o que
 * ele deveria escrever.
 *
 * O gabarito não mora aqui: fica em `referenciasDaCcSi001.ts`, ao lado das
 * travas.
 */

export const MODELO_COMPILAR = `/* Lição 1 — compilar e rodar.

   Este programa não compila. Compile com
       gcc -Wall -g -o clube clube.c
   leia o que o gcc escreve, conserte e compile de novo, até sair sem erro
   e sem aviso. Depois rode com ./clube. A saída tem de ser:

   Clube Pioneiros
   24 desbravadores em 4 unidades
   6 por unidade
*/
#include <stdio.h>

int main(void) {
    int desbravadores = 24;
    int unidades = 4
    printf("Clube Pioneiros\\n");
    printf("%d desbravadores em %d unidades\\n", desbravadores, unidades);
    printf("%d por unidade\\n", desbravadores / unidade);
    return 0;
}
`;

export const MODELO_PONTEIROS = `/* Lição 2 — ponteiros.

   A contagem de pontos da gincana foi anotada ao contrário: o programa lê
   os pontos do Falcão e da Onça e deveria trocá-los de lugar. A função
   trocar não troca nada: ela recebe cópias dos números. Faça trocar
   receber os ENDEREÇOS das duas variáveis e trocar o que está neles.

   Com a entrada 12 30, a saída tem de ser:

   Falcao: 12  Onca: 30
   Falcao: 30  Onca: 12

   E, numa terceira linha, mostre ONDE mora a variável falcao: o endereço
   dela, com %p.
*/
#include <stdio.h>

void trocar(int a, int b) {
    int guarda = a;
    a = b;
    b = guarda;
}

int main(void) {
    int falcao, onca;
    scanf("%d %d", &falcao, &onca);
    printf("Falcao: %d  Onca: %d\\n", falcao, onca);
    trocar(falcao, onca);
    printf("Falcao: %d  Onca: %d\\n", falcao, onca);
    return 0;
}
`;

export const MODELO_VETORES = `/* Lição 3 — vetores e textos.

   O programa lê as notas de 5 provas de uma unidade e o nome da unidade.
   Ele tem dois defeitos:

   1. o laço da soma começa no lugar errado, e o total sai errado;
   2. o nome é lido com scanf("%s"), que para no primeiro espaço: "Lobo
      Guara" vira "Lobo".

   Com a entrada
       8 7 10 6 9
       Lobo Guara
   a saída tem de ser:

   Total: 40
   Media: 8.0
   Lobo Guara: 10 letras

   (as letras contam o espaço, e não contam o Enter do fim da linha).
*/
#include <stdio.h>
#include <string.h>

int main(void) {
    int notas[5];
    char nome[40];
    int total = 0;
    for (int i = 0; i < 5; i++)
        scanf("%d", &notas[i]);
    for (int i = 1; i < 5; i++)
        total = total + notas[i];
    scanf("%s", nome);
    printf("Total: %d\\n", total);
    printf("Media: %.1f\\n", total / 5.0);
    printf("%s: %d letras\\n", nome, (int) strlen(nome));
    return 0;
}
`;

export const MODELO_MEMORIA = `/* Lição 4 — memória dinâmica.

   O programa lê quantos desbravadores foram ao acampamento e a idade de
   cada um, e escreve a média. O vetor das idades mora na pilha, com
   tamanho fixo — e o acampamento deste ano teve 8, que não cabem.

   Troque o vetor fixo por um bloco do tamanho certo, pedido com malloc
   DEPOIS de ler quantos são, e devolva o bloco com free no fim. O limite
   de 5 tem de sumir: o programa vale para 3 ou para 300.

   Com a entrada
       8
       10 11 12 12 13 11 14 13
   a saída tem de ser:

   Media: 12.0
*/
#include <stdio.h>

#define MAXIMO 5

int main(void) {
    int n;
    int idades[MAXIMO];
    scanf("%d", &n);
    if (n > MAXIMO) {
        printf("So cabem %d idades\\n", MAXIMO);
        return 1;
    }
    int soma = 0;
    for (int i = 0; i < n; i++) {
        scanf("%d", &idades[i]);
        soma = soma + idades[i];
    }
    printf("Media: %.1f\\n", (double) soma / n);
    return 0;
}
`;

export const MODELO_SEGFAULT = `/* Lição 5 — falha de segmentação.

   O programa procura um desbravador pelo nome e diz de que unidade ele é.
   A função procurar devolve NULL quando não acha ninguém — e o main segue
   o ponteiro assim mesmo.

   Rode com um nome que existe (Ana) e depois com um que não existe (Zeca),
   e veja o programa cair. Depois conserte: quando não achar, o programa
   tem de escrever, por exemplo,

   Zeca nao esta no clube

   e, quando achar,

   Ana: unidade Falcao
*/
#include <stdio.h>
#include <string.h>

struct membro {
    char nome[20];
    char unidade[20];
};

struct membro clube[4] = {
    { "Ana", "Falcao" },
    { "Bia", "Onca" },
    { "Caio", "Lobo" },
    { "Davi", "Falcao" },
};

struct membro *procurar(const char *nome) {
    for (int i = 0; i < 4; i++)
        if (strcmp(clube[i].nome, nome) == 0)
            return &clube[i];
    return NULL;
}

int main(void) {
    char nome[20];
    scanf("%19s", nome);
    struct membro *m = procurar(nome);
    printf("%s: unidade %s\\n", m->nome, m->unidade);
    return 0;
}
`;

export const MODELO_ARQUIVOS_MAIN = `/* Lição 6 — vários arquivos.

   O programa está dividido em três arquivos: este main.c, o unidade.h e o
   unidade.c. Compile primeiro só este:
       gcc -Wall -g -o clube main.c
   e leia o que o ligador escreve. Depois compile os dois .c juntos.

   O unidade.h está incompleto: falta a declaração de uma das funções, e
   o gcc reclama. Complete o cabeçalho até compilar sem aviso nenhum.

   A saída tem de ser:

   Falcao: 3 membros
   Falcao: media 12.0 anos
*/
#include <stdio.h>
#include "unidade.h"

int main(void) {
    int idades[3] = { 11, 12, 13 };
    printf("Falcao: %d membros\\n", contar(idades, 3));
    printf("Falcao: media %.1f anos\\n", media(idades, 3));
    return 0;
}
`;

export const MODELO_ARQUIVOS_H = `#ifndef UNIDADE_H
#define UNIDADE_H

int contar(int idades[], int n);

#endif
`;

export const MODELO_ARQUIVOS_C = `#include "unidade.h"

int contar(int idades[], int n) {
    int c = 0;
    for (int i = 0; i < n; i++)
        if (idades[i] > 0)
            c++;
    return c;
}

double media(int idades[], int n) {
    int soma = 0;
    for (int i = 0; i < n; i++)
        soma = soma + idades[i];
    return (double) soma / n;
}
`;

export const MODELO_VAZAMENTO = `/* Lição 7 — vazamento de memória.

   O programa lê os nomes de quem vai ao acampamento, guarda cada um num
   bloco pedido com malloc e escreve a lista. Ele funciona — e nunca
   devolve nada do que pediu.

   Rode com
       valgrind --leak-check=full ./clube
   e leia o que o Valgrind diz sobre a memória perdida. Depois conserte, até
   o Valgrind escrever "All heap blocks were freed" — sem mudar a saída.

   Com a entrada
       3
       Ana
       Bia
       Caio
   a saída tem de ser:

   1. Ana
   2. Bia
   3. Caio
*/
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    int n;
    scanf("%d", &n);
    char **nomes = malloc(n * sizeof(char *));
    for (int i = 0; i < n; i++) {
        char lido[30];
        scanf("%29s", lido);
        nomes[i] = malloc(strlen(lido) + 1);
        strcpy(nomes[i], lido);
    }
    for (int i = 0; i < n; i++)
        printf("%d. %s\\n", i + 1, nomes[i]);
    return 0;
}
`;

export const MODELO_LISTA = `/* Lição 8 — lista encadeada.

   A lista de chamada do clube é uma lista encadeada: cada nó guarda um
   nome e aponta para o próximo. O main já lê os comandos; faltam as
   funções. Cada linha da entrada é um comando:

       + Ana     insere Ana no FIM da lista
       ? Ana     escreve "Ana: esta" ou "Ana: nao esta"
       - Ana     tira Ana da lista; se não estiver, escreve "Ana: nao esta"
       =         escreve a lista: "Ana -> Bia -> (fim)", ou "(vazia)"

   No fim, liberar tem de devolver todos os nós: o Valgrind confere.

   Com a entrada
       + Ana
       + Bia
       + Caio
       ? Bia
       - Bia
       ? Bia
       =
   a saída tem de ser:

   Bia: esta
   Bia: nao esta
   Ana -> Caio -> (fim)
*/
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct no {
    char nome[30];
    struct no *prox;
};

/* Põe um nó novo com o nome no fim da lista e devolve o começo dela. */
struct no *inserir(struct no *lista, const char *nome) {
    return lista;
}

/* Devolve o nó com o nome, ou NULL. */
struct no *buscar(struct no *lista, const char *nome) {
    return NULL;
}

/* Tira o nó com o nome, se houver, e devolve o começo da lista. */
struct no *remover(struct no *lista, const char *nome) {
    return lista;
}

void escrever(struct no *lista) {
    if (lista == NULL) {
        printf("(vazia)\\n");
        return;
    }
    for (struct no *p = lista; p != NULL; p = p->prox)
        printf("%s -> ", p->nome);
    printf("(fim)\\n");
}

/* Devolve todos os nós. */
void liberar(struct no *lista) {
}

int main(void) {
    struct no *lista = NULL;
    char op;
    char nome[30];
    while (scanf(" %c", &op) == 1) {
        if (op == '=') {
            escrever(lista);
            continue;
        }
        if (scanf("%29s", nome) != 1)
            break;
        if (op == '+')
            lista = inserir(lista, nome);
        else if (op == '?')
            printf("%s: %s\\n", nome, buscar(lista, nome) ? "esta" : "nao esta");
        else if (op == '-') {
            if (buscar(lista, nome) == NULL)
                printf("%s: nao esta\\n", nome);
            lista = remover(lista, nome);
        }
    }
    liberar(lista);
    return 0;
}
`;

export const MODELO_EXAMINADOR = `/* Lição 9 — o problema do examinador.

   O examinador pede: as inscrições do campori chegam uma por linha, com
   o nome, a idade e a unidade:

       Ana 12 Falcao
       Bia 11 Onca
       Caio 16 Falcao
       ...

   A lista termina com uma linha que é só um ponto: .

   Escreva um programa que:

   1. recuse quem não tem de 10 a 15 anos, escrevendo
          Caio: idade 16 fora da faixa
      na hora em que ler a linha;
   2. no fim, escreva cada unidade na ordem em que ela apareceu pela
      primeira vez, com quantos inscritos aceitos e a média de idade:
          Falcao: 2 inscritos, media 11.5
   3. não tenha limite fixo de inscrições nem de unidades: o campori
      pode ter 3 ou 300. Peça a memória com malloc (ou realloc) e
      devolva tudo no fim — o Valgrind confere.

   Os nomes e as unidades têm no máximo 29 letras, sem espaço.
*/
#include <stdio.h>

int main(void) {
    return 0;
}
`;
