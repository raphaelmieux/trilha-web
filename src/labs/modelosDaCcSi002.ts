/**
 * Os programas com que cada lição de fazer da CC-SI002 abre.
 *
 * Cada um chega com o que a lição existe para trocar: o cout sem std:: e a
 * troca que recebe cópias, a struct aberta, o vetor de tamanho chutado, a
 * mesma conta escrita três vezes, o new sem delete no caminho do erro, a
 * soma que não passa os segundos, a busca que ninguém mediu e a conta que
 * não termina com o campori inteiro. O enunciado mora no comentário do
 * topo, com a saída esperada escrita por inteiro.
 *
 * Todos foram conferidos no g++ 13.3 e no Valgrind 3.22 de verdade, com as
 * entradas das tarefas (`referenciasDaCcSi002.test.ts`). O gabarito mora em
 * `referenciasDaCcSi002.ts`.
 */

export const MODELO_COMPILAR = `/* Lição 1 — do C ao C++.

   A contagem da gincana veio do C e ainda não compila no g++. Compile com
       g++ -Wall -g -o clube main.cpp
   e conserte o que ele apontar. Depois rode com a entrada da caixa: 12 30
   na primeira linha e o nome de uma unidade na segunda. A saída tem de ser:

   Falcao: 12  Onca: 30
   Falcao: 30  Onca: 12
   Lobo Guara: 10 letras

   Duas coisas ainda estão erradas depois de compilar: a troca não troca,
   e o nome sai cortado no espaço. As duas se consertam com o que o C++
   tem e o C não tem.
*/
#include <iostream>
#include <string>

void trocar(int a, int b) {
    int t = a;
    a = b;
    b = t;
}

int main() {
    int falcao, onca;
    std::cin >> falcao >> onca;
    cout << "Falcao: " << falcao << "  Onca: " << onca << endl;
    trocar(falcao, onca);
    std::cout << "Falcao: " << falcao << "  Onca: " << onca << std::endl;

    std::string nome;
    std::cin >> nome;
    std::cout << nome << ": " << nome.size() << " letras" << std::endl;
    return 0;
}
`;

export const MODELO_CLASSE = `/* Lição 2 — classes.

   As unidades do clube ainda são do jeito do C: uma struct aberta, que
   qualquer linha do programa muda — inclusive para um número sem sentido.
   Transforme Unidade numa classe que cuida dos próprios dados:

   - nome e membros privados: só a própria classe mexe neles;
   - um construtor que recebe o nome e os membros e escreve
     "Unidade <nome> criada";
   - um destrutor que escreve "Unidade <nome> desfeita";
   - um método mostrar() e um método entrar(), que soma um membro.

   Com a entrada da caixa, a saída tem de ser:

   Unidade Falcao criada
   Unidade Onca criada
   Falcao: 6 membros
   Onca: 5 membros
   Falcao: 7 membros
   Unidade Onca desfeita
   Unidade Falcao desfeita
*/
#include <iostream>
#include <string>

struct Unidade {
    std::string nome;
    int membros;
};

void mostrar(Unidade u) {
    std::cout << u.nome << ": " << u.membros << " membros" << std::endl;
}

int main() {
    std::string n1, n2;
    int m1, m2;
    std::cin >> n1 >> m1 >> n2 >> m2;

    Unidade a;
    a.nome = n1;
    a.membros = m1;
    Unidade b;
    b.nome = n2;
    b.membros = m2;

    mostrar(a);
    mostrar(b);
    a.membros = a.membros + 1;   // alguém entrou no Falcão
    b.membros = -3;              // e nada impede um número sem sentido
    mostrar(a);
    return 0;
}
`;

export const MODELO_CONTEINERES = `/* Lição 3 — contêineres.

   A lista de inscritos do campori. Cada linha da entrada traz um nome e a
   unidade, até a entrada acabar. O programa deve dizer quantos se
   inscreveram e quantos são de cada unidade, em ordem alfabética:

   6 inscritos
   Falcao: 3
   Lobo: 1
   Onca: 2

   Este guarda os nomes num vetor de tamanho fixo, chutado, e só sabe
   contar as unidades que alguém escreveu no código — a Lobo ficou de fora.
   Guarde os nomes num std::vector, que cresce com a entrada, e conte as
   unidades num std::map, que conhece qualquer unidade e já as guarda em
   ordem.
*/
#include <iostream>
#include <string>

int main() {
    std::string nomes[100];
    int total = 0;
    int falcao = 0, onca = 0;

    std::string nome, unidade;
    while (std::cin >> nome >> unidade) {
        nomes[total] = nome;
        total++;
        if (unidade == "Falcao") falcao++;
        if (unidade == "Onca") onca++;
    }

    std::cout << total << " inscritos" << std::endl;
    std::cout << "Falcao: " << falcao << std::endl;
    std::cout << "Onca: " << onca << std::endl;
    return 0;
}
`;

export const MODELO_MODELOS = `/* Lição 4 — modelos.

   Os recordes do campori: a maior idade, a maior nota e o último nome em
   ordem alfabética. A entrada traz, em cada linha, quantos valores vêm e
   os valores. Com a entrada da caixa, a saída tem de ser:

   Maior idade: 16
   Maior nota: 9.5
   Ultimo nome: Fabi

   A saída já está certa. O que está errado é a mesma conta escrita três
   vezes, uma para cada tipo: corrigir uma e esquecer as outras é questão
   de tempo. Escreva UMA função modelo, maior, que serve aos três tipos, e
   apague as três cópias.
*/
#include <iostream>
#include <string>
#include <vector>

int maiorIdade(const std::vector<int>& v) {
    int m = v[0];
    for (int x : v) if (m < x) m = x;
    return m;
}

double maiorNota(const std::vector<double>& v) {
    double m = v[0];
    for (double x : v) if (m < x) m = x;
    return m;
}

std::string ultimoNome(const std::vector<std::string>& v) {
    std::string m = v[0];
    for (const std::string& x : v) if (m < x) m = x;
    return m;
}

int main() {
    int n;
    std::cin >> n;
    std::vector<int> idades(n);
    for (int& x : idades) std::cin >> x;
    std::cin >> n;
    std::vector<double> notas(n);
    for (double& x : notas) std::cin >> x;
    std::cin >> n;
    std::vector<std::string> nomes(n);
    for (std::string& x : nomes) std::cin >> x;

    std::cout << "Maior idade: " << maiorIdade(idades) << std::endl;
    std::cout << "Maior nota: " << maiorNota(notas) << std::endl;
    std::cout << "Ultimo nome: " << ultimoNome(nomes) << std::endl;
    return 0;
}
`;

export const MODELO_INTELIGENTES = `/* Lição 5 — ponteiros inteligentes.

   As fichas médicas do acampamento. A primeira linha diz quantas fichas
   vêm; cada ficha traz o nome e a idade. Idade fora de 6 a 17 é ficha
   errada: o programa avisa e para ali, com o código 1.

   As fichas são criadas com new e devolvidas com delete no fim — e quando
   o programa para numa ficha errada, o fim nunca chega. Rode com o
   Valgrind e uma ficha errada na entrada para ver o que fica para trás.

   Troque o new e o delete por std::unique_ptr: o ponteiro inteligente
   devolve a ficha sozinho, por qualquer caminho que o programa saia. No
   fim não pode sobrar nenhum new nem nenhum delete no código.
*/
#include <iostream>
#include <string>
#include <vector>

class Ficha {
    std::string nome;
    int idade;
public:
    Ficha(std::string n, int i) : nome(n), idade(i) {}
    void mostrar() const { std::cout << nome << " (" << idade << " anos)" << std::endl; }
};

int main() {
    int n;
    std::cin >> n;
    std::vector<Ficha*> fichas;
    for (int i = 0; i < n; i++) {
        std::string nome;
        int idade;
        std::cin >> nome >> idade;
        if (idade < 6 || idade > 17) {
            std::cout << "Ficha errada: " << nome << std::endl;
            return 1;
        }
        fichas.push_back(new Ficha(nome, idade));
    }
    for (Ficha* f : fichas) f->mostrar();
    std::cout << fichas.size() << " fichas" << std::endl;
    for (Ficha* f : fichas) delete f;
    return 0;
}
`;

export const MODELO_SOBRECARGA = `/* Lição 6 — sobrecarga de operadores.

   Os tempos da corrida de orientação. A primeira linha diz quantas voltas;
   cada volta vem como "minutos segundos". Com a entrada da caixa, a saída
   tem de ser:

   Total: 10:25
   Melhor volta: 2:35

   A soma de agora escreve 9:85, porque ninguém passa os segundos que
   sobram para os minutos — e ela mora numa função, somar(a, b), quando um
   tempo devia somar como um número: a + b. Escreva para Tempo:

   - o operator+, que soma e passa 60 segundos para 1 minuto;
   - o operator<, que diz qual dos dois tempos é menor;
   - o operator<<, que escreve 2:35, e 4:05 com o zero.

   E use os três no main: total + v, v < melhor e std::cout << total.
*/
#include <iostream>
#include <vector>

struct Tempo {
    int min;
    int seg;
};

Tempo somar(Tempo a, Tempo b) {
    Tempo t;
    t.min = a.min + b.min;
    t.seg = a.seg + b.seg;
    return t;
}

void mostrar(Tempo t) {
    std::cout << t.min << ":" << t.seg;
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Tempo> voltas(n);
    for (Tempo& v : voltas) std::cin >> v.min >> v.seg;

    Tempo total = {0, 0};
    for (const Tempo& v : voltas) total = somar(total, v);
    std::cout << "Total: ";
    mostrar(total);
    std::cout << std::endl;
    return 0;
}
`;

export const MODELO_TEMPO = `/* Lição 7 — medir o tempo.

   Quem já está inscrito? A entrada traz quantos inscritos e quantas
   consultas; os números das pulseiras saem de uma conta, para que a mesma
   entrada dê sempre a mesma lista.

   Este programa procura cada consulta um por um na lista, e acerta. Agora:

   1. Meça quanto tempo a busca na lista leva, com std::chrono::steady_clock,
      e escreva "Na lista: <achados> achados em <tempo> us".
   2. Escreva uma segunda solução: guarde os inscritos num std::set e
      pergunte a ele. Meça também, e escreva
      "No conjunto: <achados> achados em <tempo> us".
   3. Em medicao.txt, escreva os dois tempos que o programa mediu e por que
      um é mais rápido que o outro.
*/
#include <iostream>
#include <vector>

int main() {
    int n, m;
    std::cin >> n >> m;
    std::vector<int> inscritos;
    for (int i = 0; i < n; i++) inscritos.push_back(i * 7919 % (2 * n));
    std::vector<int> consultas;
    for (int j = 0; j < m; j++) consultas.push_back(j * 104729 % (2 * n));

    int naLista = 0;
    for (int c : consultas) {
        for (int x : inscritos) {
            if (x == c) { naLista++; break; }
        }
    }

    std::cout << "Na lista: " << naLista << " achados" << std::endl;
    return 0;
}
`;

export const MODELO_DESEMPENHO = `/* Lição 8 — um programa de desempenho.

   O controle de entrada do campori: cada vez que alguém passa pelo portão,
   o leitor grava o número da pulseira. A entrada traz quantas passagens
   houve e a semente da conta que gera os números, para que a mesma entrada
   dê sempre a mesma lista.

   O programa responde quantas pulseiras diferentes passaram, qual passou
   mais vezes (no empate, a de número menor) e quanto tempo levou para
   descobrir. Com 500 passagens ele acerta. O campori de verdade tem 10 mil:
   rode com 10000 3 na entrada e veja o que acontece.

   1. Deixe o programa rápido o bastante para 10 mil passagens, com o mesmo
      resultado e a mesma saída.
   2. Em desempenho.txt, escreva o tempo que ele mede com 10000 3 e o que
      você mudou para chegar lá.
*/
#include <chrono>
#include <iostream>
#include <vector>

using namespace std::chrono;

int main() {
    int n;
    unsigned semente;
    std::cin >> n >> semente;
    std::vector<int> passagens;
    unsigned x = semente;
    for (int i = 0; i < n; i++) {
        x = x * 1103515245u + 12345u;
        passagens.push_back(static_cast<int>(x / 65536 % (n / 2 + 1)));
    }

    auto inicio = steady_clock::now();

    int distintas = 0;
    int campea = -1, vezesDaCampea = 0;
    for (int i = 0; i < n; i++) {
        bool viuAntes = false;
        for (int j = 0; j < i; j++) {
            if (passagens[j] == passagens[i]) { viuAntes = true; break; }
        }
        if (viuAntes) continue;
        distintas++;
        int vezes = 0;
        for (int j = 0; j < n; j++) {
            if (passagens[j] == passagens[i]) vezes++;
        }
        if (vezes > vezesDaCampea || (vezes == vezesDaCampea && passagens[i] < campea)) {
            campea = passagens[i];
            vezesDaCampea = vezes;
        }
    }

    auto fim = steady_clock::now();

    std::cout << "Pulseiras diferentes: " << distintas << std::endl;
    std::cout << "Mais vezes: " << campea << " (" << vezesDaCampea << " passagens)" << std::endl;
    std::cout << "Tempo: " << duration_cast<microseconds>(fim - inicio).count() << " us" << std::endl;
    return 0;
}
`;
