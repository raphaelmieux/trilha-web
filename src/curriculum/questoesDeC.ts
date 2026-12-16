import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-SI001 C.
 *
 * ── O que elas medem ──────────────────────────────────────────────────────
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é o programa que não
 * dá erro e está errado: o executável velho, o laço que começa no 1, o
 * malloc sem sizeof, o free que ninguém escreveu. As questões partem desses
 * casos, e da mensagem do gcc ou do Valgrind que os denuncia.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_C: Record<string, Question[]> = {
  /* ── Módulo 1 — O compilador ── */
  'm1-teoria': [
    {
      id: 'SI1-M1-Q1', type: 'multiple_choice',
      prompt: 'O que faz um compilador?',
      data: { options: [
        { id: 'a', text: 'Traduz o programa inteiro antes de rodar.', correct: true },
        { id: 'b', text: 'Roda o programa uma linha de cada vez.', porque: 'Isso é o interpretador, como o do Python. O compilador traduz tudo antes, e grava o resultado.' },
        { id: 'c', text: 'Procura erros de lógica no resultado.', porque: 'O compilador confere se o programa está escrito certo, e não se ele faz a conta certa.' },
        { id: 'd', text: 'Guarda o programa na memória do disco.', porque: 'Quem guarda o arquivo é o editor. O compilador lê o .c e grava outro arquivo, o executável.' },
      ]},
      explanation: 'O gcc lê o .c inteiro e grava um executável em código de máquina. Rodar é rodar esse arquivo.',
    },
    {
      id: 'SI1-M1-Q2', type: 'scenario',
      prompt: 'A Bia mudou o texto de um printf, rodou ./cantina e viu o texto antigo. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Ela não compilou de novo depois de mudar.', correct: true },
        { id: 'b', text: 'O ./cantina guarda uma cópia do .c antigo.', porque: 'O ./cantina não lê o .c: ele é o executável que o gcc gravou da última vez.' },
        { id: 'c', text: 'O printf só muda depois de rodar duas vezes.', porque: 'Rodar de novo roda o mesmo executável, e ele continua sendo o de antes.' },
        { id: 'd', text: 'O terminal guardou a saída da vez anterior.', porque: 'O terminal mostra o que o programa escreve agora. O programa é que é o de antes.' },
      ]},
      explanation: 'O executável é o retrato do código na hora do gcc. Mudou o código, compila de novo.',
    },
    {
      id: 'SI1-M1-Q3', type: 'true_false',
      prompt: 'Com um erro de compilação na linha 9, as linhas de 1 a 8 do programa ainda rodam.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Com erro de compilação não sai executável, e sem executável nenhuma linha roda.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'É a diferença para o Python, que roda até a linha errada. O C não roda nada.',
    },
    {
      id: 'SI1-M1-Q4', type: 'matching',
      prompt: 'Ligue cada parte do comando ao que ela faz.',
      data: { pairs: [
        { left: '-Wall', right: 'Liga os avisos' },
        { left: '-g', right: 'Grava as linhas para o diagnóstico' },
        { left: '-o cantina', right: 'Dá nome ao executável' },
        { left: './cantina', right: 'Roda o executável desta pasta' },
      ]},
      explanation: 'gcc -Wall -g -o cantina cantina.c compila; ./cantina roda o que ele gravou.',
    },
    {
      id: 'SI1-M1-Q5', type: 'scenario',
      prompt: 'O gcc diz "expected ‘;’ before ‘printf’" na linha 6. Onde está o ponto e vírgula que falta?',
      data: { scenarios: [
        { id: 'a', text: 'No fim da linha de antes da 6.', correct: true },
        { id: 'b', text: 'No começo da linha 6.', porque: 'O ponto e vírgula fecha um comando. Quem ficou sem fechar foi o comando de cima.' },
        { id: 'c', text: 'No fim da linha 6.', porque: 'A linha 6 é onde o gcc percebeu, porque ali começa outro printf. O que faltou foi antes.' },
        { id: 'd', text: 'Dentro do texto do printf.', porque: 'O ponto e vírgula fica fora das aspas, no fim do comando.' },
      ]},
      explanation: 'O gcc só percebe a falta quando começa outra coisa. O defeito está na linha de cima.',
    },
    {
      id: 'SI1-M1-Q6', type: 'multiple_choice',
      prompt: 'O que o programa escreve com printf("%d", 7 / 2)?',
      data: { options: [
        { id: 'a', text: '3', correct: true },
        { id: 'b', text: '3.5', porque: 'Os dois são int, e divisão entre int dá int: o resto é jogado fora.' },
        { id: 'c', text: '4', porque: 'A divisão inteira corta, não arredonda: 3,5 vira 3.' },
        { id: 'd', text: 'Um erro do gcc', porque: 'Dividir dois int é permitido. O resultado é que é inteiro.' },
      ]},
      explanation: 'Para ter 3.5, um dos dois tem de ser double: (double) 7 / 2.',
    },
    {
      id: 'SI1-M1-Q7', type: 'true_false',
      prompt: 'Um programa que compila com aviso não gera executável.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Aviso não impede o executável: o programa roda. É por isso que é fácil ignorá-lo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O aviso aponta o que quase sempre é defeito, mas não segura a compilação.',
    },
  ],

  /* ── Módulo 2 — Ponteiros ── */
  'm2-teoria': [
    {
      id: 'SI1-M2-Q1', type: 'multiple_choice',
      prompt: 'O que é um endereço de memória?',
      data: { options: [
        { id: 'a', text: 'O número do lugar onde um dado mora.', correct: true },
        { id: 'b', text: 'O nome que se dá a uma variável.', porque: 'O nome é para quem programa. O endereço é o número que o computador usa.' },
        { id: 'c', text: 'O tamanho que uma variável ocupa.', porque: 'O tamanho se mede com sizeof. O endereço diz onde, e não quanto.' },
        { id: 'd', text: 'O valor guardado dentro da variável.', porque: 'O valor fica no endereço. São duas coisas: onde e o quê.' },
      ]},
      explanation: 'Cada byte da memória tem um número, e o endereço de uma variável é o do primeiro byte dela.',
    },
    {
      id: 'SI1-M2-Q2', type: 'multiple_choice',
      prompt: 'Depois de int *p = &x; e *p = 9;, quanto vale x?',
      data: { options: [
        { id: 'a', text: '9', correct: true },
        { id: 'b', text: 'O valor de antes', porque: 'p aponta para x, e *p é o próprio x: escrever em *p escreve em x.' },
        { id: 'c', text: 'O endereço de p', porque: '*p não é o endereço: é a variável apontada.' },
        { id: 'd', text: 'Não compila', porque: 'É exatamente como um ponteiro se usa: &x dá o endereço, *p alcança a variável.' },
      ]},
      explanation: 'O * numa expressão quer dizer "o que está no endereço". Escrever ali muda x.',
    },
    {
      id: 'SI1-M2-Q3', type: 'scenario',
      prompt: 'A função void zerar(int n) { n = 0; } é chamada com zerar(estoque). Depois disso, estoque vale quanto?',
      data: { scenarios: [
        { id: 'a', text: 'O mesmo de antes da chamada.', correct: true },
        { id: 'b', text: 'Zero, porque a função zerou.', porque: 'A função zerou a cópia que recebeu. A variável de quem chamou não foi tocada.' },
        { id: 'c', text: 'Lixo, porque n saiu da memória.', porque: 'n some quando a função volta, mas estoque é outra variável, que nunca mudou.' },
        { id: 'd', text: 'Não compila sem ponteiro.', porque: 'Compila: a função recebe um int, e recebe. Só não muda nada fora dela.' },
      ]},
      explanation: 'O C passa cópias. Para mudar estoque, a função recebe int * e a chamada passa &estoque.',
    },
    {
      id: 'SI1-M2-Q4', type: 'matching',
      prompt: 'Ligue cada escrita ao que ela quer dizer.',
      data: { pairs: [
        { left: 'int *p', right: 'Declara um ponteiro para int' },
        { left: '&x', right: 'O endereço de x' },
        { left: '*p', right: 'A variável que p aponta' },
        { left: 'NULL', right: 'Ponteiro que não aponta para nada' },
      ]},
      explanation: 'O mesmo * declara o ponteiro e, numa expressão, segue o endereço.',
    },
    {
      id: 'SI1-M2-Q5', type: 'scenario',
      prompt: 'O gcc avisa que scanf("%d", n) espera int * e recebeu int. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'O & antes do n.', correct: true },
        { id: 'b', text: 'Trocar %d por %p.', porque: 'O formato está certo: é um número. O scanf precisa é do endereço onde escrever.' },
        { id: 'c', text: 'Declarar n como ponteiro.', porque: 'n é o número que se quer ler. Quem precisa do endereço é o scanf: &n.' },
        { id: 'd', text: 'Nada, o aviso é exagero.', porque: 'Sem o &, o scanf escreve num endereço que é o valor de n — um lugar qualquer.' },
      ]},
      explanation: 'O scanf escreve na variável, e por isso recebe o endereço dela.',
    },
    {
      id: 'SI1-M2-Q6', type: 'true_false',
      prompt: 'O endereço que o printf mostra com %p é o mesmo em toda execução do programa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O sistema sorteia onde a pilha começa a cada execução, por segurança.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O lugar muda de uma vez para outra. O que não muda é que a variável tem um lugar.',
    },
    {
      id: 'SI1-M2-Q7', type: 'multiple_choice',
      prompt: 'Uma função de busca devolve NULL. O que isso costuma querer dizer?',
      data: { options: [
        { id: 'a', text: 'Que ela não achou.', correct: true },
        { id: 'b', text: 'Que deu erro de compilação.', porque: 'NULL é um valor que o programa recebe rodando. Erro de compilação nem deixa rodar.' },
        { id: 'c', text: 'Que achou o primeiro item.', porque: 'O primeiro item tem endereço de verdade. NULL é a ausência de endereço.' },
        { id: 'd', text: 'Que a memória acabou.', porque: 'É o que o malloc quer dizer com NULL. Numa busca, é a resposta "não achei".' },
      ]},
      explanation: 'NULL é o ponteiro que não aponta para nada: na busca, a resposta de não ter achado.',
    },
  ],

  /* ── Módulo 3 — Vetores e textos ── */
  'm3-teoria': [
    {
      id: 'SI1-M3-Q1', type: 'multiple_choice',
      prompt: 'Num vetor int v[5], qual é o último elemento?',
      data: { options: [
        { id: 'a', text: 'v[4]', correct: true },
        { id: 'b', text: 'v[5]', porque: 'Os índices começam no zero: de v[0] a v[4]. v[5] é o lugar depois do fim.' },
        { id: 'c', text: 'v[1]', porque: 'v[1] é o segundo. O primeiro é v[0].' },
        { id: 'd', text: 'v[-1]', porque: 'No Python, -1 é o último. No C, v[-1] é o lugar antes do começo.' },
      ]},
      explanation: 'Cinco elementos, índices de 0 a 4.',
    },
    {
      id: 'SI1-M3-Q2', type: 'scenario',
      prompt: 'O laço for (i = 0; i <= 5; i++) soma um vetor de cinco notas. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Soma também o que vem depois do fim.', correct: true },
        { id: 'b', text: 'O programa para com IndexError.', porque: 'É o Python que confere o índice. O C lê o que estiver lá, sem avisar.' },
        { id: 'c', text: 'O gcc recusa o laço.', porque: 'O gcc não sabe que valor i vai ter. O laço compila.' },
        { id: 'd', text: 'Soma só as cinco notas.', porque: 'O <= deixa o laço rodar com i valendo 5, e v[5] já não é do vetor.' },
      ]},
      explanation: 'O laço certo é i < 5. O C não confere índice: lê lixo e segue.',
    },
    {
      id: 'SI1-M3-Q3', type: 'multiple_choice',
      prompt: 'O que uma lista do Python guarda por dentro?',
      data: { options: [
        { id: 'a', text: 'Ponteiros para objetos separados.', correct: true },
        { id: 'b', text: 'Os números lado a lado, como o C.', porque: 'Esse é o vetor do C. A lista guarda endereços, e cada elemento é um objeto à parte.' },
        { id: 'c', text: 'Um texto com os valores.', porque: 'A lista não guarda texto: guarda referências a objetos, de qualquer tipo.' },
        { id: 'd', text: 'Só o primeiro e o último.', porque: 'Isso lembra uma lista encadeada. A do Python tem um bloco com todos os endereços.' },
      ]},
      explanation: 'É por guardar endereços que a lista aceita tipos misturados e cresce sem saber de antemão.',
    },
    {
      id: 'SI1-M3-Q4', type: 'scenario',
      prompt: 'Uma lista do Python está cheia e recebe mais um append. O que o Python faz?',
      data: { scenarios: [
        { id: 'a', text: 'Pede um bloco maior e copia.', correct: true },
        { id: 'b', text: 'Recusa, como o vetor do C.', porque: 'A lista cresce sozinha. Quem não cresce é o vetor do C.' },
        { id: 'c', text: 'Escreve depois do fim do bloco.', porque: 'Isso seria o erro do C. O Python pede outro bloco antes de escrever.' },
        { id: 'd', text: 'Apaga o primeiro para caber.', porque: 'Nada é apagado: os endereços são copiados para o bloco novo, todos.' },
      ]},
      explanation: 'E pede com folga, para o próximo append não precisar copiar de novo. No C, isso é o realloc.',
    },
    {
      id: 'SI1-M3-Q5', type: 'multiple_choice',
      prompt: 'Quantos bytes o texto "Ana" ocupa num vetor de char?',
      data: { options: [
        { id: 'a', text: '4', correct: true },
        { id: 'b', text: '3', porque: 'As três letras mais o zero do fim, que diz onde o texto acaba.' },
        { id: 'c', text: '6', porque: 'Cada letra de "Ana" ocupa um byte. São três, mais o zero.' },
        { id: 'd', text: '8', porque: '8 é o tamanho de um ponteiro. O texto são as letras e o zero.' },
      ]},
      explanation: 'O texto termina num byte zero, e o strlen conta só as letras: 3.',
    },
    {
      id: 'SI1-M3-Q6', type: 'scenario',
      prompt: 'O programa lê o nome com fgets e escreve "[Lobo Guara" e, na linha de baixo, "]". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O fgets guardou o Enter.', correct: true },
        { id: 'b', text: 'O printf pôs um \\n a mais.', porque: 'O printf escreveu o que estava no texto. O Enter veio do teclado, pelo fgets.' },
        { id: 'c', text: 'O nome tem um espaço.', porque: 'O espaço está entre as palavras, e o fgets o lê certo. A quebra vem do fim.' },
        { id: 'd', text: 'O vetor é pequeno demais.', porque: 'O nome coube. O que sobra é o Enter, que o fgets guarda junto.' },
      ]},
      explanation: 'nome[strcspn(nome, "\\n")] = 0 corta o texto no Enter.',
    },
    {
      id: 'SI1-M3-Q7', type: 'true_false',
      prompt: 'Para saber se dois textos têm as mesmas letras, compara-se com ==.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O == compara os endereços dos vetores, que são lugares diferentes. Quem compara letras é o strcmp.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'strcmp(a, b) == 0 quer dizer "mesmas letras".',
    },
  ],

  /* ── Módulo 4 — Memória dinâmica ── */
  'm4-teoria': [
    {
      id: 'SI1-M4-Q1', type: 'multiple_choice',
      prompt: 'O que acontece com as variáveis de uma função quando ela volta?',
      data: { options: [
        { id: 'a', text: 'Deixam de existir.', correct: true },
        { id: 'b', text: 'Ficam até o fim do programa.', porque: 'Isso é o bloco do malloc. As variáveis locais moram na pilha, e somem na volta.' },
        { id: 'c', text: 'Esperam um free.', porque: 'Ninguém devolve variável local: a pilha se arruma sozinha.' },
        { id: 'd', text: 'Voltam para quem chamou.', porque: 'Só o valor do return volta. As variáveis da função somem com ela.' },
      ]},
      explanation: 'A memória de pilha é da chamada: nasce com ela e vai embora com ela.',
    },
    {
      id: 'SI1-M4-Q2', type: 'matching',
      prompt: 'Ligue cada memória ao que é dela.',
      data: { pairs: [
        { left: 'Pilha', right: 'Variáveis da função' },
        { left: 'Memória dinâmica', right: 'Blocos do malloc' },
        { left: 'free', right: 'Devolve um bloco' },
        { left: 'Fim da função', right: 'Devolve a pilha dela' },
      ]},
      explanation: 'A pilha se arruma sozinha; a memória dinâmica volta quando alguém chama free.',
    },
    {
      id: 'SI1-M4-Q3', type: 'scenario',
      prompt: 'O programa precisa guardar tantas idades quantas a pessoa disser. Onde elas devem morar?',
      data: { scenarios: [
        { id: 'a', text: 'Num bloco pedido com malloc.', correct: true },
        { id: 'b', text: 'Num vetor int idades[5].', porque: 'O tamanho do vetor é decidido ao escrever o programa. Cinco pode faltar.' },
        { id: 'c', text: 'Num vetor de mil, por garantia.', porque: 'Mil ainda é um limite, e gasta memória à toa quando são três.' },
        { id: 'd', text: 'Numa variável int só.', porque: 'Uma variável guarda uma idade. São várias.' },
      ]},
      explanation: 'A memória dinâmica é pedida rodando, do tamanho que o programa acabou de descobrir.',
    },
    {
      id: 'SI1-M4-Q4', type: 'multiple_choice',
      prompt: 'Para guardar n inteiros, quanto se pede ao malloc?',
      data: { options: [
        { id: 'a', text: 'n * sizeof(int)', correct: true },
        { id: 'b', text: 'n', porque: 'O malloc conta bytes, e um int tem quatro. n bytes dão um quarto do necessário.' },
        { id: 'c', text: 'sizeof(n)', porque: 'sizeof(n) é o tamanho da variável n, quatro bytes, e não de n inteiros.' },
        { id: 'd', text: 'n + 1', porque: 'O mais um é o zero do fim de um texto. Inteiros não têm isso.' },
      ]},
      explanation: 'O tamanho em bytes é a quantidade vezes o tamanho de cada um.',
    },
    {
      id: 'SI1-M4-Q5', type: 'scenario',
      prompt: 'O Valgrind escreve "Invalid write of size 4" na linha que preenche o bloco. O que é o mais provável?',
      data: { scenarios: [
        { id: 'a', text: 'O bloco foi pedido pequeno demais.', correct: true },
        { id: 'b', text: 'Faltou o free no fim.', porque: 'Falta de free aparece como memória perdida, no resumo. Invalid write é escrita fora do bloco.' },
        { id: 'c', text: 'O int tem tamanho errado.', porque: 'O 4 é o tamanho certo de um int. O problema é onde ele foi escrito.' },
        { id: 'd', text: 'O gcc compilou sem -Wall.', porque: 'O -Wall muda os avisos do gcc, e não o que o programa faz rodando.' },
      ]},
      explanation: 'Escrever um int fora de qualquer bloco é o malloc(n) que esqueceu o sizeof.',
    },
    {
      id: 'SI1-M4-Q6', type: 'true_false',
      prompt: 'Depois do free(p), o ponteiro p passa a valer NULL sozinho.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O free devolve o bloco e não toca no ponteiro: p continua guardando o endereço, que não é mais seu.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Quem quer se proteger escreve p = NULL logo depois do free.',
    },
    {
      id: 'SI1-M4-Q7', type: 'ordering',
      prompt: 'Ordene a vida de um bloco de memória dinâmica.',
      data: { items: [
        { id: 'a', text: 'Pedir com malloc', order: 1 },
        { id: 'b', text: 'Conferir se veio NULL', order: 2 },
        { id: 'c', text: 'Usar o bloco', order: 3 },
        { id: 'd', text: 'Devolver com free', order: 4 },
      ]},
      explanation: 'Pede, confere, usa e devolve — e depois do free, não usa mais.',
    },
  ],

  /* ── Módulo 5 — Falha de segmentação ── */
  'm5-teoria': [
    {
      id: 'SI1-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é uma falha de segmentação?',
      data: { options: [
        { id: 'a', text: 'O sistema derrubando quem mexe no que não é seu.', correct: true },
        { id: 'b', text: 'Um erro que o gcc acha ao compilar.', porque: 'Ela acontece rodando. O gcc às vezes avisa antes, mas a falha é do programa em execução.' },
        { id: 'c', text: 'Uma divisão por zero.', porque: 'Divisão por zero é outro sinal, a exceção de ponto flutuante. Esta é de memória.' },
        { id: 'd', text: 'Um laço que nunca termina.', porque: 'O laço sem fim deixa o programa rodando para sempre. A falha o derruba na hora.' },
      ]},
      explanation: 'Ler ou escrever fora da memória do programa faz o sistema matá-lo: Segmentation fault.',
    },
    {
      id: 'SI1-M5-Q2', type: 'scenario',
      prompt: 'O programa caiu com Segmentation fault logo depois de procurar um nome que não existe. Onde olhar primeiro?',
      data: { scenarios: [
        { id: 'a', text: 'No uso do ponteiro que a busca devolveu.', correct: true },
        { id: 'b', text: 'No #include do stdio.h.', porque: 'O include já passou pelo gcc. A queda é na hora de rodar, numa linha que segue um ponteiro.' },
        { id: 'c', text: 'Na quantidade de memória do computador.', porque: 'Faltar memória faz o malloc devolver NULL. Aqui o NULL veio da busca que não achou.' },
        { id: 'd', text: 'No nome digitado errado.', porque: 'Digitar um nome que não existe é legítimo. O defeito é o programa não tratar o caso.' },
      ]},
      explanation: 'A busca devolve NULL quando não acha, e seguir esse NULL derruba o programa.',
    },
    {
      id: 'SI1-M5-Q3', type: 'matching',
      prompt: 'Ligue cada causa ao que ela é.',
      data: { pairs: [
        { left: 'Seguir NULL', right: 'Ir a nenhum lugar' },
        { left: 'Ponteiro sem valor', right: 'Ir a um lugar sorteado' },
        { left: 'Índice muito longe', right: 'Passar do fim do vetor' },
        { left: 'Recursão sem fim', right: 'Encher a pilha' },
      ]},
      explanation: 'As quatro dão a mesma mensagem, e se distinguem pelo Valgrind.',
    },
    {
      id: 'SI1-M5-Q4', type: 'true_false',
      prompt: 'Depois de um Segmentation fault, o terminal diz a linha do código em que o programa caiu.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O terminal só escreve Segmentation fault (core dumped). A linha quem diz é o Valgrind.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'valgrind ./cantina roda o mesmo programa e escreve a pilha de chamadas da queda.',
    },
    {
      id: 'SI1-M5-Q5', type: 'scenario',
      prompt: 'O Valgrind escreveu "Invalid read of size 4" e "Address 0x0 is not stack\'d, malloc\'d or (recently) free\'d". O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'O programa seguiu um ponteiro NULL.', correct: true },
        { id: 'b', text: 'O programa leu depois do free.', porque: 'Depois do free o Valgrind diria "inside a block free\'d". Aqui o endereço não é de ninguém.' },
        { id: 'c', text: 'O vetor passou um do fim.', porque: 'Passar um do fim de um bloco o Valgrind chama de "bytes after a block". O endereço aqui é zero.' },
        { id: 'd', text: 'O programa vazou memória.', porque: 'Vazamento aparece no resumo do fim, como "definitely lost". Isto é uma leitura inválida.' },
      ]},
      explanation: 'O endereço zero é a assinatura do NULL.',
    },
    {
      id: 'SI1-M5-Q6', type: 'multiple_choice',
      prompt: 'Por que o Valgrind consegue dizer a linha da queda?',
      data: { options: [
        { id: 'a', text: 'Porque o programa foi compilado com -g.', correct: true },
        { id: 'b', text: 'Porque ele lê o arquivo .c.', porque: 'Ele roda o executável. As linhas vêm do que o -g gravou dentro dele.' },
        { id: 'c', text: 'Porque o gcc avisou antes.', porque: 'O aviso do gcc é outra coisa. O Valgrind sabe a linha pelo -g.' },
        { id: 'd', text: 'Porque o terminal guarda as linhas.', porque: 'O terminal só mostra o que os programas escrevem.' },
      ]},
      explanation: 'Sem -g, o Valgrind só teria os endereços das instruções.',
    },
    {
      id: 'SI1-M5-Q7', type: 'multiple_choice',
      prompt: 'Onde costuma ficar o conserto de uma falha por ponteiro NULL?',
      data: { options: [
        { id: 'a', text: 'Antes da linha que caiu.', correct: true },
        { id: 'b', text: 'Na própria linha que caiu.', porque: 'A linha que caiu só seguiu o ponteiro. O defeito é não ter conferido antes.' },
        { id: 'c', text: 'No fim do programa.', porque: 'Quando o fim chegaria, o programa já caiu. O cuidado vem antes do uso.' },
        { id: 'd', text: 'No comando do gcc.', porque: 'Nenhuma opção do gcc impede seguir um NULL. O programa precisa conferir.' },
      ]},
      explanation: 'if (p == NULL) antes do uso transforma a queda numa resposta.',
    },
  ],

  /* ── Módulo 6 — Vários arquivos ── */
  'm6-teoria': [
    {
      id: 'SI1-M6-Q1', type: 'multiple_choice',
      prompt: 'O que vai num cabeçalho .h?',
      data: { options: [
        { id: 'a', text: 'Os protótipos das funções.', correct: true },
        { id: 'b', text: 'O corpo de cada função.', porque: 'O corpo fica no .c. Escrito no .h, ele seria repetido em todo arquivo que o inclui.' },
        { id: 'c', text: 'A função main.', porque: 'O main fica num .c só. O cabeçalho promete funções para quem vai usá-las.' },
        { id: 'd', text: 'O executável pronto.', porque: 'O executável é o que o gcc grava. O cabeçalho é texto que o #include lê.' },
      ]},
      explanation: 'O protótipo é a primeira linha da função, com ponto e vírgula: a promessa de que ela existe.',
    },
    {
      id: 'SI1-M6-Q2', type: 'scenario',
      prompt: 'O gcc avisa "implicit declaration of function ‘media’". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'O protótipo de media antes do uso.', correct: true },
        { id: 'b', text: 'O corpo da função media.', porque: 'Se faltasse o corpo, quem reclamaria seria o ligador. O aviso é de quem usou sem ter visto a declaração.' },
        { id: 'c', text: 'Um #include <media.h>.', porque: 'Não existe um media.h no sistema. O protótipo vai no cabeçalho do programa.' },
        { id: 'd', text: 'Nada, o aviso pode ficar.', porque: 'Sem protótipo o gcc supõe int, e uma média double chega errada, sem erro.' },
      ]},
      explanation: 'O gcc adivinha que a função devolve int, e avisa que adivinhou.',
    },
    {
      id: 'SI1-M6-Q3', type: 'scenario',
      prompt: 'Compilando só o main.c, o gcc escreve "undefined reference" para a função contar. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Faltou o outro .c na linha do gcc.', correct: true },
        { id: 'b', text: 'O main.c tem erro de digitação.', porque: 'O main.c compilou: o erro é do ligador, que juntou e não achou a função.' },
        { id: 'c', text: 'O cabeçalho está sem a guarda.', porque: 'Sem a guarda, o erro seria de definição repetida. Este é de função que falta.' },
        { id: 'd', text: 'A função contar não tem protótipo.', porque: 'Com protótipo faltando, o gcc avisaria antes. Aqui ele aceitou e o ligador não achou o corpo.' },
      ]},
      explanation: 'gcc -Wall -g -o clube main.c unidade.c: todos os .c do programa vão na linha.',
    },
    {
      id: 'SI1-M6-Q4', type: 'matching',
      prompt: 'Ligue cada mensagem a quem a escreve.',
      data: { pairs: [
        { left: 'expected ‘;’', right: 'O compilador' },
        { left: 'undefined reference', right: 'O ligador' },
        { left: 'unused variable', right: 'O aviso do -Wall' },
        { left: 'Segmentation fault', right: 'O terminal, rodando' },
      ]},
      explanation: 'Saber de quem é a mensagem diz em que passo está o defeito.',
    },
    {
      id: 'SI1-M6-Q5', type: 'multiple_choice',
      prompt: 'Para que serve o #ifndef no começo de um cabeçalho?',
      data: { options: [
        { id: 'a', text: 'Para valer uma vez só.', correct: true },
        { id: 'b', text: 'Para esconder as funções.', porque: 'Nada fica escondido. A guarda só impede que o mesmo conteúdo entre duas vezes.' },
        { id: 'c', text: 'Para o gcc achar o arquivo.', porque: 'Quem acha o arquivo é o #include com aspas. O #ifndef cuida da repetição.' },
        { id: 'd', text: 'Para compilar mais rápido.', porque: 'Pode até ajudar, mas não é a razão: sem ela, a mesma struct apareceria duas vezes e daria erro.' },
      ]},
      explanation: 'É a guarda de inclusão: #ifndef, #define e #endif em volta do cabeçalho.',
    },
    {
      id: 'SI1-M6-Q6', type: 'true_false',
      prompt: 'Escrever #include "unidade.c" no main.c é um jeito certo de usar as funções do outro arquivo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Inclui o corpo das funções no main.c, e compilando os dois juntos elas aparecem duas vezes: multiple definition.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Inclui-se o cabeçalho, que promete; o .c vai na linha do gcc.',
    },
    {
      id: 'SI1-M6-Q7', type: 'ordering',
      prompt: 'Ordene o que o gcc faz com dois arquivos .c.',
      data: { items: [
        { id: 'a', text: 'Lê os #include de cada um', order: 1 },
        { id: 'b', text: 'Traduz cada um separado', order: 2 },
        { id: 'c', text: 'O ligador junta os dois', order: 3 },
        { id: 'd', text: 'Grava o executável', order: 4 },
      ]},
      explanation: 'Cada .c é compilado sozinho; só no fim o ligador descobre se alguma função faltou.',
    },
  ],

  /* ── Módulo 7 — Vazamento de memória ── */
  'm7-teoria': [
    {
      id: 'SI1-M7-Q1', type: 'multiple_choice',
      prompt: 'O que é um vazamento de memória?',
      data: { options: [
        { id: 'a', text: 'Um bloco pedido que nunca é devolvido.', correct: true },
        { id: 'b', text: 'Um dado que vai para fora do computador.', porque: 'Vazamento de dados é outra coisa. Aqui é a memória que o programa pediu e não devolveu.' },
        { id: 'c', text: 'Escrever além do fim de um vetor.', porque: 'Isso é escrita fora do bloco, um Invalid write. O vazamento é o free que falta.' },
        { id: 'd', text: 'Uma variável que ninguém usa.', porque: 'Variável sem uso é um aviso do gcc, e mora na pilha. O vazamento é na memória dinâmica.' },
      ]},
      explanation: 'O malloc sem free, e pior quando o endereço se perde e não há mais como devolver.',
    },
    {
      id: 'SI1-M7-Q2', type: 'scenario',
      prompt: 'Um programa vaza um pouco de memória e termina em um segundo. Um servidor com o mesmo defeito fica ligado um mês. O que muda?',
      data: { scenarios: [
        { id: 'a', text: 'O servidor vai ocupando cada vez mais memória.', correct: true },
        { id: 'b', text: 'Nada: os dois vazam igual.', porque: 'O programa curto devolve tudo ao terminar. O servidor não termina, e o vazamento se acumula.' },
        { id: 'c', text: 'O servidor cai com Segmentation fault.', porque: 'Vazar não é mexer no que não é seu. Ele cresce até faltar memória.' },
        { id: 'd', text: 'O gcc avisa só no servidor.', porque: 'O gcc não sabe quanto tempo o programa vai ficar ligado. Não avisa em nenhum.' },
      ]},
      explanation: 'O sistema recolhe a memória quando o programa termina; quem não termina acumula.',
    },
    {
      id: 'SI1-M7-Q3', type: 'multiple_choice',
      prompt: 'O que o --leak-check=full acrescenta ao Valgrind?',
      data: { options: [
        { id: 'a', text: 'De qual malloc veio cada bloco perdido.', correct: true },
        { id: 'b', text: 'O conserto do vazamento.', porque: 'O Valgrind mostra, e não conserta. Quem escreve o free é quem programa.' },
        { id: 'c', text: 'Os avisos do -Wall.', porque: 'Os avisos são do gcc, na compilação. O Valgrind olha o programa rodando.' },
        { id: 'd', text: 'A saída do programa.', porque: 'A saída aparece com ou sem a opção. Ela acrescenta a pilha do malloc de cada bloco.' },
      ]},
      explanation: 'A pilha do malloc diz a função e a linha onde o bloco perdido foi pedido.',
    },
    {
      id: 'SI1-M7-Q4', type: 'matching',
      prompt: 'Ligue cada linha do resumo do Valgrind ao que ela quer dizer.',
      data: { pairs: [
        { left: 'definitely lost', right: 'Ninguém guarda o endereço' },
        { left: 'indirectly lost', right: 'Só se chegava por outro perdido' },
        { left: 'still reachable', right: 'Ainda guardado, e não devolvido' },
        { left: 'All heap blocks were freed', right: 'Tudo voltou' },
      ]},
      explanation: 'Conserte primeiro o definitely lost: os indiretos costumam ir junto.',
    },
    {
      id: 'SI1-M7-Q5', type: 'scenario',
      prompt: 'Um vetor de nomes foi pedido com malloc, e cada nome também. Em que ordem devolver?',
      data: { scenarios: [
        { id: 'a', text: 'Primeiro os nomes, depois o vetor.', correct: true },
        { id: 'b', text: 'Primeiro o vetor, depois os nomes.', porque: 'Depois do free do vetor, ler nomes[i] é ler memória devolvida.' },
        { id: 'c', text: 'Só o vetor: os nomes vão junto.', porque: 'Cada malloc é um bloco. O free do vetor devolve o vetor, e os nomes vazam.' },
        { id: 'd', text: 'Tanto faz a ordem.', porque: 'O vetor guarda o caminho até os nomes. Devolvido antes, o caminho se perde.' },
      ]},
      explanation: 'De dentro para fora: quem guarda o caminho até os outros sai por último.',
    },
    {
      id: 'SI1-M7-Q6', type: 'true_false',
      prompt: 'Um programa que vaza memória sempre escreve uma saída errada.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O vazamento não muda a saída: é por isso que passa despercebido. Só uma ferramenta o mostra.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A saída sai certa; a memória é que não volta.',
    },
    {
      id: 'SI1-M7-Q7', type: 'multiple_choice',
      prompt: 'Por que o Python não tem vazamento do jeito que o C tem?',
      data: { options: [
        { id: 'a', text: 'O coletor de lixo devolve o que ninguém usa.', correct: true },
        { id: 'b', text: 'O Python não usa memória dinâmica.', porque: 'Usa o tempo todo: cada objeto mora num bloco. Quem devolve é o coletor.' },
        { id: 'c', text: 'O Python não tem ponteiros.', porque: 'Tem, por dentro: a lista guarda endereços. Só não deixa quem programa mexer neles.' },
        { id: 'd', text: 'O Python apaga tudo a cada linha.', porque: 'Os objetos vivem enquanto alguém os usa. O coletor devolve quando ninguém mais usa.' },
      ]},
      explanation: 'No C, quem devolve é quem programou, com free.',
    },
  ],

  /* ── Módulo 8 — Lista encadeada ── */
  'm8-teoria': [
    {
      id: 'SI1-M8-Q1', type: 'multiple_choice',
      prompt: 'O que um nó de uma lista encadeada guarda?',
      data: { options: [
        { id: 'a', text: 'Um valor e o endereço do próximo.', correct: true },
        { id: 'b', text: 'Todos os valores da lista.', porque: 'Isso seria um vetor. Cada nó guarda o seu valor e aponta para o seguinte.' },
        { id: 'c', text: 'Só o endereço do primeiro.', porque: 'O endereço do primeiro é a lista inteira, guardada fora dos nós.' },
        { id: 'd', text: 'O tamanho da lista.', porque: 'O nó não sabe quantos são. Conta-se percorrendo até o NULL.' },
      ]},
      explanation: 'O prox liga os nós, e o último aponta para NULL.',
    },
    {
      id: 'SI1-M8-Q2', type: 'multiple_choice',
      prompt: 'Com struct no *p, como se alcança o campo nome?',
      data: { options: [
        { id: 'a', text: 'p->nome', correct: true },
        { id: 'b', text: 'p.nome', porque: 'O ponto é para a struct em si. Com ponteiro, usa-se a seta, que segue o endereço.' },
        { id: 'c', text: '*p.nome', porque: 'O ponto vem antes do asterisco, e o C tentaria p.nome primeiro. Seria (*p).nome, que é a seta.' },
        { id: 'd', text: '&p.nome', porque: 'O & pede o endereço, e não o campo.' },
      ]},
      explanation: 'p->nome quer dizer (*p).nome: siga o endereço, e pegue o campo.',
    },
    {
      id: 'SI1-M8-Q3', type: 'scenario',
      prompt: 'O remover funciona no meio e no fim, mas tirar o primeiro nó não muda a lista. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Mudar o começo da lista para o segundo nó.', correct: true },
        { id: 'b', text: 'Um free a mais no fim.', porque: 'O nó até pode ter sido devolvido. O que não mudou foi o ponteiro do começo, que ainda aponta para ele.' },
        { id: 'c', text: 'Percorrer a lista de trás para frente.', porque: 'A lista só anda para a frente. O caso do primeiro é o que não tem anterior.' },
        { id: 'd', text: 'Inserir de novo o segundo nó.', porque: 'O segundo já está lá. Ele só precisa virar o começo.' },
      ]},
      explanation: 'Sem anterior, quem muda é o começo: lista = p->prox, e a função devolve o começo novo.',
    },
    {
      id: 'SI1-M8-Q4', type: 'ordering',
      prompt: 'Ordene a remoção de um nó do meio da lista.',
      data: { items: [
        { id: 'a', text: 'Achar o nó e o anterior', order: 1 },
        { id: 'b', text: 'Ligar o anterior ao seguinte', order: 2 },
        { id: 'c', text: 'Devolver o nó com free', order: 3 },
      ]},
      explanation: 'Religa primeiro; o free vem por último, porque depois dele o nó não é mais seu.',
    },
    {
      id: 'SI1-M8-Q5', type: 'scenario',
      prompt: 'O liberar faz free(lista); lista = lista->prox;. O que o Valgrind diz?',
      data: { scenarios: [
        { id: 'a', text: 'Que leu um bloco já devolvido.', correct: true },
        { id: 'b', text: 'Que vazou o resto da lista.', porque: 'O laço continua andando, e devolve os outros. O problema é ler o prox depois do free.' },
        { id: 'c', text: 'Nada, a lista termina limpa.', porque: 'Termina devolvida, mas lendo memória que já não era do programa: o Valgrind acusa.' },
        { id: 'd', text: 'Que o free foi duplo.', porque: 'Cada nó é devolvido uma vez. O erro é a leitura do prox, depois do free.' },
      ]},
      explanation: 'Guarda-se o prox antes: struct no *prox = lista->prox; free(lista); lista = prox;.',
    },
    {
      id: 'SI1-M8-Q6', type: 'multiple_choice',
      prompt: 'Para achar o décimo item, o que é mais rápido?',
      data: { options: [
        { id: 'a', text: 'O vetor, que vai direto ao lugar.', correct: true },
        { id: 'b', text: 'A lista, que guarda os endereços.', porque: 'Cada nó só sabe do próximo: para chegar ao décimo, passa-se pelos nove de antes.' },
        { id: 'c', text: 'Os dois levam o mesmo tempo.', porque: 'O vetor calcula a posição na hora; a lista precisa andar nó por nó.' },
        { id: 'd', text: 'Depende do tamanho do item.', porque: 'O que pesa é a forma: no vetor o décimo está numa conta; na lista, no fim de uma caminhada.' },
      ]},
      explanation: 'Em troca, a lista cresce e encolhe sem copiar nada, e o vetor não.',
    },
    {
      id: 'SI1-M8-Q7', type: 'true_false',
      prompt: 'Os nós de uma lista encadeada ficam lado a lado na memória, como os elementos de um vetor.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Cada nó está onde o malloc o pôs. É o prox que liga um ao outro, e não a posição.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O vetor é um bloco só; a lista são blocos soltos, ligados pelos ponteiros.',
    },
  ],

  /* ── Módulo 9 — O problema do examinador ── */
  'm9-teoria': [
    {
      id: 'SI1-M9-Q1', type: 'multiple_choice',
      prompt: 'Qual é o primeiro passo diante do problema do examinador?',
      data: { options: [
        { id: 'a', text: 'Resolver um exemplo pequeno à mão.', correct: true },
        { id: 'b', text: 'Escrever o programa inteiro de uma vez.', porque: 'Sem saber exatamente o que entra e o que sai, o programa inteiro sai inteiro errado.' },
        { id: 'c', text: 'Rodar o Valgrind.', porque: 'O Valgrind confere um programa que já existe. Primeiro é entender o problema.' },
        { id: 'd', text: 'Escolher os nomes das variáveis.', porque: 'Nomes vêm depois de saber o que guardar. O exemplo à mão diz isso.' },
      ]},
      explanation: 'O exemplo resolvido à mão vira o primeiro teste do programa.',
    },
    {
      id: 'SI1-M9-Q2', type: 'scenario',
      prompt: 'O enunciado não diz quantas inscrições vão chegar. Como guardá-las?',
      data: { scenarios: [
        { id: 'a', text: 'Num bloco que cresce com realloc.', correct: true },
        { id: 'b', text: 'Num vetor de cem, que deve bastar.', porque: 'Cem é um limite, e o examinador confere com mais. Deve bastar não é garantia.' },
        { id: 'c', text: 'Pedindo o número antes de ler.', porque: 'O enunciado manda ler até o ponto final: o número não vem.' },
        { id: 'd', text: 'Escrevendo tudo na tela, sem guardar.', porque: 'O resumo do fim precisa do que veio antes. Alguma coisa tem de ser guardada.' },
      ]},
      explanation: 'Começa pequeno e cresce quando enche: é o que a lista do Python faz por dentro.',
    },
    {
      id: 'SI1-M9-Q3', type: 'multiple_choice',
      prompt: 'Por que a volta do realloc vai para uma variável nova antes de trocar a antiga?',
      data: { options: [
        { id: 'a', text: 'Para não perder o bloco se ele falhar.', correct: true },
        { id: 'b', text: 'Porque o realloc não aceita a mesma.', porque: 'Aceita. O cuidado é com o NULL: escrito por cima, o bloco antigo se perde.' },
        { id: 'c', text: 'Para o programa ficar mais rápido.', porque: 'A velocidade é a mesma. É uma questão de não perder o endereço.' },
        { id: 'd', text: 'Porque o bloco antigo vira lixo.', porque: 'Se o realloc falhar, o antigo continua válido, e é preciso devolvê-lo.' },
      ]},
      explanation: 'Se vier NULL, o antigo ainda é seu: devolve-se com free e se avisa do erro.',
    },
    {
      id: 'SI1-M9-Q4', type: 'ordering',
      prompt: 'Ordene a conferência antes de entregar o programa.',
      data: { items: [
        { id: 'a', text: 'O exemplo do enunciado', order: 1 },
        { id: 'b', text: 'Os casos da beirada', order: 2 },
        { id: 'c', text: 'Uma entrada grande', order: 3 },
        { id: 'd', text: 'O Valgrind', order: 4 },
      ]},
      explanation: 'Primeiro o que o enunciado garante, depois o que ele não diz, e por fim a memória.',
    },
    {
      id: 'SI1-M9-Q5', type: 'scenario',
      prompt: 'O programa acerta o exemplo do enunciado e cai com uma entrada de duzentas linhas. O que é o mais provável?',
      data: { scenarios: [
        { id: 'a', text: 'Algum limite fixo que estourou.', correct: true },
        { id: 'b', text: 'O exemplo do enunciado estava errado.', porque: 'O exemplo passou. O que muda com duzentas linhas é a quantidade, não a regra.' },
        { id: 'c', text: 'Faltou um aviso do gcc.', porque: 'Os avisos são os mesmos com qualquer entrada. O que cresce é o que o programa guarda.' },
        { id: 'd', text: 'O computador do examinador é lento.', porque: 'Lentidão não derruba. Cair com muita entrada é escrever além de algum vetor fixo.' },
      ]},
      explanation: 'É o motivo de conferir com uma entrada grande: ela derruba qualquer limite que se esqueceu.',
    },
    {
      id: 'SI1-M9-Q6', type: 'true_false',
      prompt: 'Compilar só no fim, com o programa todo escrito, economiza tempo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Um erro em dez linhas novas se acha; em cem, os erros se misturam e um provoca outros.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Escreve-se por partes, e o gcc roda a cada parte.',
    },
    {
      id: 'SI1-M9-Q7', type: 'multiple_choice',
      prompt: 'O que o Valgrind tem de dizer no fim, para o programa estar pronto?',
      data: { options: [
        { id: 'a', text: 'Zero erros, e todo bloco devolvido.', correct: true },
        { id: 'b', text: 'Que o programa rodou rápido.', porque: 'O Valgrind deixa o programa mais lento de propósito. Ele confere a memória, não a velocidade.' },
        { id: 'c', text: 'Que a saída está certa.', porque: 'A saída quem confere é você, contra o exemplo. O Valgrind confere a memória.' },
        { id: 'd', text: 'Que nenhum malloc foi usado.', porque: 'Usar malloc é o certo quando o tamanho não é conhecido. O que conta é devolver.' },
      ]},
      explanation: 'ERROR SUMMARY: 0 errors e All heap blocks were freed.',
    },
  ],
};
