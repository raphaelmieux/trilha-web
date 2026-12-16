/**
 * As soluções de referência da CC-SI001, uma por lição de fazer.
 *
 * Moram fora do teste porque três travas as usam — a do motor, a que clica e
 * a que roda o gcc e o Valgrind de verdade —, e escritas três vezes elas
 * divergiriam no primeiro ajuste. Não moram no currículo: gabarito no
 * currículo fica a um import de distância da tela.
 */

export const REFERENCIA_COMPILAR = `#include <stdio.h>

int main(void) {
    int desbravadores = 24;
    int unidades = 4;
    printf("Clube Pioneiros\\n");
    printf("%d desbravadores em %d unidades\\n", desbravadores, unidades);
    printf("%d por unidade\\n", desbravadores / unidades);
    return 0;
}
`;

export const REFERENCIA_PONTEIROS = `#include <stdio.h>

void trocar(int *a, int *b) {
    int guarda = *a;
    *a = *b;
    *b = guarda;
}

int main(void) {
    int falcao, onca;
    scanf("%d %d", &falcao, &onca);
    printf("Falcao: %d  Onca: %d\\n", falcao, onca);
    trocar(&falcao, &onca);
    printf("Falcao: %d  Onca: %d\\n", falcao, onca);
    printf("falcao mora em %p\\n", (void *) &falcao);
    return 0;
}
`;

export const REFERENCIA_VETORES = `#include <stdio.h>
#include <string.h>

int main(void) {
    int notas[5];
    char nome[40];
    int total = 0;
    int n = sizeof(notas) / sizeof(notas[0]);
    for (int i = 0; i < n; i++)
        scanf("%d", &notas[i]);
    for (int i = 0; i < n; i++)
        total = total + notas[i];
    getchar();
    fgets(nome, sizeof(nome), stdin);
    nome[strcspn(nome, "\\n")] = '\\0';
    printf("Total: %d\\n", total);
    printf("Media: %.1f\\n", total / 5.0);
    printf("%s: %d letras\\n", nome, (int) strlen(nome));
    return 0;
}
`;

export const REFERENCIA_MEMORIA = `#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int n;
    scanf("%d", &n);
    int *idades = malloc(n * sizeof(int));
    if (idades == NULL)
        return 1;
    int soma = 0;
    for (int i = 0; i < n; i++) {
        scanf("%d", &idades[i]);
        soma = soma + idades[i];
    }
    printf("Media: %.1f\\n", (double) soma / n);
    free(idades);
    return 0;
}
`;

export const REFERENCIA_SEGFAULT = `#include <stdio.h>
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
    if (m == NULL) {
        printf("%s nao esta no clube\\n", nome);
        return 0;
    }
    printf("%s: unidade %s\\n", m->nome, m->unidade);
    return 0;
}
`;

export const REFERENCIA_ARQUIVOS_H = `#ifndef UNIDADE_H
#define UNIDADE_H

int contar(int idades[], int n);
double media(int idades[], int n);

#endif
`;

export const REFERENCIA_VAZAMENTO = `#include <stdio.h>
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
    for (int i = 0; i < n; i++)
        free(nomes[i]);
    free(nomes);
    return 0;
}
`;

export const REFERENCIA_LISTA = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct no {
    char nome[30];
    struct no *prox;
};

struct no *inserir(struct no *lista, const char *nome) {
    struct no *novo = malloc(sizeof(struct no));
    strcpy(novo->nome, nome);
    novo->prox = NULL;
    if (lista == NULL)
        return novo;
    struct no *p = lista;
    while (p->prox != NULL)
        p = p->prox;
    p->prox = novo;
    return lista;
}

struct no *buscar(struct no *lista, const char *nome) {
    for (struct no *p = lista; p != NULL; p = p->prox)
        if (strcmp(p->nome, nome) == 0)
            return p;
    return NULL;
}

struct no *remover(struct no *lista, const char *nome) {
    struct no *anterior = NULL;
    for (struct no *p = lista; p != NULL; p = p->prox) {
        if (strcmp(p->nome, nome) == 0) {
            if (anterior == NULL)
                lista = p->prox;
            else
                anterior->prox = p->prox;
            free(p);
            return lista;
        }
        anterior = p;
    }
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

void liberar(struct no *lista) {
    while (lista != NULL) {
        struct no *prox = lista->prox;
        free(lista);
        lista = prox;
    }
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

export const REFERENCIA_EXAMINADOR = `#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct unidade {
    char nome[30];
    int inscritos;
    int somaDasIdades;
};

int main(void) {
    struct unidade *unidades = NULL;
    int quantas = 0;
    char nome[30];
    char unidade[30];
    int idade;
    while (scanf("%29s", nome) == 1 && strcmp(nome, ".") != 0) {
        if (scanf("%d %29s", &idade, unidade) != 2)
            break;
        if (idade < 10 || idade > 15) {
            printf("%s: idade %d fora da faixa\\n", nome, idade);
            continue;
        }
        int i = 0;
        while (i < quantas && strcmp(unidades[i].nome, unidade) != 0)
            i++;
        if (i == quantas) {
            struct unidade *maior = realloc(unidades, (quantas + 1) * sizeof(struct unidade));
            if (maior == NULL) {
                free(unidades);
                return 1;
            }
            unidades = maior;
            strcpy(unidades[i].nome, unidade);
            unidades[i].inscritos = 0;
            unidades[i].somaDasIdades = 0;
            quantas++;
        }
        unidades[i].inscritos++;
        unidades[i].somaDasIdades += idade;
    }
    for (int i = 0; i < quantas; i++)
        printf("%s: %d inscritos, media %.1f\\n", unidades[i].nome, unidades[i].inscritos,
               (double) unidades[i].somaDasIdades / unidades[i].inscritos);
    free(unidades);
    return 0;
}
`;
