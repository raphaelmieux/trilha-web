/**
 * A busca nas fichas do campori em C++: o programa inteiro da CC-SI005, do
 * jeito que a última lição o deixa — as opções da linha de comando, o
 * arquivo lido, a tabela de dispersão própria e o tempo de cada metade. É o
 * irmão de buscaEmRust.ts, e faz o mesmo.
 *
 * A dispersão é em std::uint32_t, e não em unsigned long: a conta de 64 bits
 * passa de 2^53 no terceiro caractere, e o simulador para em vez de perder os
 * bits de baixo (cppExecucao.ts). Os 32 bits dão a volta igual no g++ e aqui.
 *
 * É também o programa contra o qual o heap e o relógio do simulador de C++
 * foram medidos: mudar o que ele pede ao heap muda o que a trava confere.
 */
export const BUSCA_EM_CPP = `#include <chrono>
#include <cstdint>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>

struct Ficha {
    int id;
    std::string nome;
    std::string unidade;
    int idade;
};

// A tabela de dispersão: cada balde guarda as posições das fichas cujo
// nome cai nele.
class Tabela {
public:
    explicit Tabela(std::size_t n) : baldes(n) {}

    void inserir(const Ficha& f) {
        baldes[dispersao(f.nome) % baldes.size()].push_back(fichas.size());
        fichas.push_back(f);
    }

    std::vector<const Ficha*> buscar(const std::string& nome) const {
        std::vector<const Ficha*> achadas;
        for (std::size_t p : baldes[dispersao(nome) % baldes.size()]) {
            if (fichas[p].nome == nome) achadas.push_back(&fichas[p]);
        }
        return achadas;
    }

    std::size_t tamanho() const { return fichas.size(); }

private:
    static std::uint32_t dispersao(const std::string& s) {
        std::uint32_t h = 5381;
        for (unsigned char c : s) h = h * 33 ^ c;
        return h;
    }

    std::vector<std::vector<std::size_t>> baldes;
    std::vector<Ficha> fichas;
};

std::string opcao(int argc, char* argv[], const std::string& nome) {
    for (int i = 1; i + 1 < argc; i++) {
        if (argv[i] == nome) return argv[i + 1];
    }
    return "";
}

std::vector<std::string> partir(const std::string& linha) {
    std::vector<std::string> partes;
    std::string atual;
    for (char c : linha) {
        if (c == ';') {
            partes.push_back(atual);
            atual.clear();
        } else {
            atual += c;
        }
    }
    partes.push_back(atual);
    return partes;
}

int main(int argc, char* argv[]) {
    std::string arquivo = opcao(argc, argv, "--arquivo");
    if (arquivo.empty()) {
        std::cerr << "uso: busca --arquivo fichas.csv (--nome NOME | --consultas nomes.txt)\\n";
        return 2;
    }
    std::ifstream entrada(arquivo);
    if (!entrada) {
        std::cerr << "busca: não consegui abrir " << arquivo << "\\n";
        return 1;
    }

    auto inicio = std::chrono::steady_clock::now();
    Tabela tabela(1024);
    int ignoradas = 0;
    std::string linha;
    std::getline(entrada, linha);
    while (std::getline(entrada, linha)) {
        std::vector<std::string> p = partir(linha);
        if (p.size() != 4) {
            ignoradas++;
            continue;
        }
        try {
            tabela.inserir(Ficha{std::stoi(p[0]), p[1], p[2], std::stoi(p[3])});
        } catch (const std::exception&) {
            ignoradas++;
        }
    }
    auto carga = std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - inicio).count();
    std::cout << tabela.tamanho() << " fichas carregadas em " << carga << " µs\\n";
    if (ignoradas > 0) std::cerr << "busca: " << ignoradas << " linhas ignoradas\\n";

    std::string nome = opcao(argc, argv, "--nome");
    std::string consultas = opcao(argc, argv, "--consultas");
    if (!nome.empty()) {
        std::vector<const Ficha*> achadas = tabela.buscar(nome);
        if (achadas.empty()) std::cout << "nenhuma ficha com o nome " << nome << "\\n";
        for (const Ficha* f : achadas) {
            std::cout << f->id << " | " << f->nome << " | " << f->unidade << " | " << f->idade << " anos\\n";
        }
    } else if (!consultas.empty()) {
        std::ifstream lista(consultas);
        if (!lista) {
            std::cerr << "busca: não consegui abrir " << consultas << "\\n";
            return 1;
        }
        auto inicio2 = std::chrono::steady_clock::now();
        int total = 0, achados = 0;
        while (std::getline(lista, linha)) {
            total++;
            if (!tabela.buscar(linha).empty()) achados++;
        }
        auto busca = std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - inicio2).count();
        std::cout << achados << " de " << total << " nomes encontrados em " << busca << " µs\\n";
    }
    return 0;
}
`;
