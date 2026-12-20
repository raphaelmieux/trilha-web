/**
 * As soluções de referência da CC-SI002, uma por lição de fazer.
 *
 * Moram fora do teste porque três travas as usam — a do motor, a que clica e
 * a que roda o g++ e o Valgrind de verdade —, e escritas três vezes elas
 * divergiriam no primeiro ajuste. Não moram no currículo: gabarito no
 * currículo fica a um import de distância da tela.
 */

export const REFERENCIA_COMPILAR = `#include <iostream>
#include <string>

void trocar(int& a, int& b) {
    int t = a;
    a = b;
    b = t;
}

int main() {
    int falcao, onca;
    std::cin >> falcao >> onca;
    std::cout << "Falcao: " << falcao << "  Onca: " << onca << std::endl;
    trocar(falcao, onca);
    std::cout << "Falcao: " << falcao << "  Onca: " << onca << std::endl;

    std::string nome;
    std::getline(std::cin >> std::ws, nome);
    std::cout << nome << ": " << nome.size() << " letras" << std::endl;
    return 0;
}
`;

export const REFERENCIA_CLASSE = `#include <iostream>
#include <string>

class Unidade {
    std::string nome;
    int membros;
public:
    Unidade(std::string n, int m) : nome(n), membros(m) {
        std::cout << "Unidade " << nome << " criada" << std::endl;
    }
    ~Unidade() {
        std::cout << "Unidade " << nome << " desfeita" << std::endl;
    }
    void mostrar() const {
        std::cout << nome << ": " << membros << " membros" << std::endl;
    }
    void entrar() {
        membros++;
    }
};

int main() {
    std::string n1, n2;
    int m1, m2;
    std::cin >> n1 >> m1 >> n2 >> m2;

    Unidade a(n1, m1);
    Unidade b(n2, m2);
    a.mostrar();
    b.mostrar();
    a.entrar();
    a.mostrar();
    return 0;
}
`;

export const REFERENCIA_CONTEINERES = `#include <iostream>
#include <string>
#include <vector>
#include <map>

int main() {
    std::vector<std::string> nomes;
    std::map<std::string, int> porUnidade;

    std::string nome, unidade;
    while (std::cin >> nome >> unidade) {
        nomes.push_back(nome);
        porUnidade[unidade]++;
    }

    std::cout << nomes.size() << " inscritos" << std::endl;
    for (const auto& [u, quantos] : porUnidade) {
        std::cout << u << ": " << quantos << std::endl;
    }
    return 0;
}
`;

export const REFERENCIA_MODELOS = `#include <iostream>
#include <string>
#include <vector>

template <typename T>
T maior(const std::vector<T>& v) {
    T m = v[0];
    for (const T& x : v) if (m < x) m = x;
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

    std::cout << "Maior idade: " << maior(idades) << std::endl;
    std::cout << "Maior nota: " << maior(notas) << std::endl;
    std::cout << "Ultimo nome: " << maior(nomes) << std::endl;
    return 0;
}
`;

export const REFERENCIA_INTELIGENTES = `#include <iostream>
#include <memory>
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
    std::vector<std::unique_ptr<Ficha>> fichas;
    for (int i = 0; i < n; i++) {
        std::string nome;
        int idade;
        std::cin >> nome >> idade;
        if (idade < 6 || idade > 17) {
            std::cout << "Ficha errada: " << nome << std::endl;
            return 1;
        }
        fichas.push_back(std::make_unique<Ficha>(nome, idade));
    }
    for (const auto& f : fichas) f->mostrar();
    std::cout << fichas.size() << " fichas" << std::endl;
    return 0;
}
`;

export const REFERENCIA_SOBRECARGA = `#include <iostream>
#include <vector>

struct Tempo {
    int min;
    int seg;
};

Tempo operator+(const Tempo& a, const Tempo& b) {
    int s = a.seg + b.seg;
    return Tempo{a.min + b.min + s / 60, s % 60};
}

bool operator<(const Tempo& a, const Tempo& b) {
    return a.min * 60 + a.seg < b.min * 60 + b.seg;
}

std::ostream& operator<<(std::ostream& o, const Tempo& t) {
    o << t.min << ":" << (t.seg < 10 ? "0" : "") << t.seg;
    return o;
}

int main() {
    int n;
    std::cin >> n;
    std::vector<Tempo> voltas(n);
    for (Tempo& v : voltas) std::cin >> v.min >> v.seg;

    Tempo total = {0, 0};
    Tempo melhor = voltas[0];
    for (const Tempo& v : voltas) {
        total = total + v;
        if (v < melhor) melhor = v;
    }
    std::cout << "Total: " << total << std::endl;
    std::cout << "Melhor volta: " << melhor << std::endl;
    return 0;
}
`;

export const REFERENCIA_TEMPO = `#include <chrono>
#include <iostream>
#include <set>
#include <vector>

using namespace std::chrono;

int main() {
    int n, m;
    std::cin >> n >> m;
    std::vector<int> inscritos;
    for (int i = 0; i < n; i++) inscritos.push_back(i * 7919 % (2 * n));
    std::vector<int> consultas;
    for (int j = 0; j < m; j++) consultas.push_back(j * 104729 % (2 * n));

    auto t0 = steady_clock::now();
    int naLista = 0;
    for (int c : consultas) {
        for (int x : inscritos) {
            if (x == c) { naLista++; break; }
        }
    }
    auto t1 = steady_clock::now();

    std::set<int> conjunto(inscritos.begin(), inscritos.end());
    int noConjunto = 0;
    for (int c : consultas) {
        if (conjunto.count(c) > 0) noConjunto++;
    }
    auto t2 = steady_clock::now();

    std::cout << "Na lista: " << naLista << " achados em "
              << duration_cast<microseconds>(t1 - t0).count() << " us" << std::endl;
    std::cout << "No conjunto: " << noConjunto << " achados em "
              << duration_cast<microseconds>(t2 - t1).count() << " us" << std::endl;
    return 0;
}
`;

export const REFERENCIA_DESEMPENHO = `#include <chrono>
#include <iostream>
#include <map>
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

    std::map<int, int> vezes;
    for (int p : passagens) vezes[p]++;
    int campea = -1, vezesDaCampea = 0;
    for (const auto& [pulseira, quantas] : vezes) {
        if (quantas > vezesDaCampea) { campea = pulseira; vezesDaCampea = quantas; }
    }

    auto fim = steady_clock::now();

    std::cout << "Pulseiras diferentes: " << vezes.size() << std::endl;
    std::cout << "Mais vezes: " << campea << " (" << vezesDaCampea << " passagens)" << std::endl;
    std::cout << "Tempo: " << duration_cast<microseconds>(fim - inicio).count() << " us" << std::endl;
    return 0;
}
`;
