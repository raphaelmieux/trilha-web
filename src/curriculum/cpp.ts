/*
 * A vereda CC-SI002 C++.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC-SI001 C, e a vereda se apoia nela o tempo todo: o
 * C++ é o C com o que o C deixava para quem programa — o objeto que sabe se
 * desfazer, a lista que cresce sozinha, a conta escrita uma vez para todo
 * tipo, o ponteiro que devolve a memória. Cada novidade é apresentada como a
 * resposta a um defeito que a pessoa já viu na vereda anterior.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os oito laboratórios constroem coisas do clube — a gincana, as unidades, o
 * campori, as fichas médicas, a corrida de orientação. A teoria fala da
 * cantina, pela regra que as outras veredas seguem: o exemplo nunca é o
 * exercício. Cada exemplo roda no simulador e no g++ e no Valgrind de
 * verdade (`exemplosDeCpp.test.ts`), e o quadro ao lado mostra o terminal.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A do documento, encaixada nos laboratórios: o que o C++ acrescenta e a
 * referência (2 e 3); a classe, o construtor e o destrutor (2 e 4.1); a STL
 * (2 e 4.2); os modelos (2 e 4.3); os ponteiros inteligentes (2 e 4.4); a
 * sobrecarga (4.5); medir duas soluções (5); e o programa de desempenho (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_CPP } from './questoesDeCpp';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'do-c',
    topicos: [
      {
        id: 'gpp',
        titulo: 'O C++ e o g++',
        resumo: 'O C com mais coisas, compilado do mesmo jeito.',
        explicacao: [
          'O C++ nasceu do C: quase todo programa em C também é C++. O que muda é o que vem **a mais** — classes, referências, modelos, uma biblioteca inteira de listas e mapas, e ponteiros que devolvem a memória sozinhos.',
          'O jeito de rodar é o mesmo da CC-SI001: um compilador traduz o programa inteiro e grava um executável. No C++ ele se chama `g++`, e o arquivo termina em `.cpp`. Sem compilar de novo, o `./cantina` continua rodando a versão de antes.',
          'Para escrever na tela, o C++ tem o `std::cout`: o texto vai com `<<`, e o `std::endl` termina a linha. O `std::` diz que o nome é da biblioteca padrão, que mora num lugar chamado `std`.',
        ],
        exemplo: `#include <iostream>

int main() {
    std::cout << "Cantina aberta!" << std::endl;
    std::cout << "Pastel hoje: " << 12 << " reais" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Cantina aberta!
Pastel hoje: 12 reais`,
        marcas: ['g++', 'C++', 'std::cout', 'std::endl', '.cpp'],
      },
      {
        id: 'esqueceu-std',
        titulo: 'O nome que mora em std',
        resumo: 'Sem o std::, o g++ não acha o cout — e diz onde ele está.',
        explicacao: [
          'O `cout` não é uma palavra da linguagem: é um nome da biblioteca, guardado em `std`. Escrito sozinho, o g++ procura e não acha.',
          'A mensagem ajuda: ela diz `did you mean ‘std::cout’?` e ainda aponta o arquivo da biblioteca onde ele foi declarado. É o mesmo hábito da CC-SI001 — ler o primeiro erro, com a linha e a coluna.',
          'Há quem escreva `using namespace std;` no topo para não repetir o `std::`. Funciona, e esconde de onde cada nome vem; nesta vereda os exemplos escrevem o `std::` inteiro.',
        ],
        exemplo: `#include <iostream>

int main() {
    cout << "Suco: 5 reais" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
cantina.cpp: In function ‘int main()’:
cantina.cpp:4:5: error: ‘cout’ was not declared in this scope; did you mean ‘std::cout’?
    4 |     cout << "Suco: 5 reais" << std::endl;
      |     ^~~~
      |     std::cout
In file included from cantina.cpp:1:
/usr/include/c++/13/iostream:63:18: note: ‘std::cout’ declared here
   63 |   extern ostream cout;          ///< Linked to standard output
      |                  ^~~~`,
        marcas: ['std', 'namespace', 'was not declared', 'using namespace'],
      },
      {
        id: 'string',
        titulo: 'O std::string',
        resumo: 'O texto que sabe o próprio tamanho e cresce quando precisa.',
        explicacao: [
          'No C, texto era um vetor de `char` terminado em zero, de tamanho escolhido antes: escrever além dele estragava a memória. O `std::string` guarda o texto e cuida do espaço sozinho.',
          'Ele junta com `+`, compara com `==`, e diz quantas letras tem com `.size()`. O `std::cin >> nome` lê uma palavra; para ler a linha inteira, com os espaços, é o `std::getline`.',
          'Quando o `getline` vem depois de um `cin >>`, sobra o Enter da linha anterior esperando, e o `getline` lê uma linha vazia. O `std::cin >> std::ws` pula esses brancos antes.',
        ],
        exemplo: `#include <iostream>
#include <string>

int main() {
    int mesa;
    std::string pedido;
    std::cin >> mesa;
    std::getline(std::cin >> std::ws, pedido);
    std::string recado = "Mesa " + std::to_string(mesa) + ": " + pedido;
    std::cout << recado << std::endl;
    std::cout << recado.size() << " letras" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploEntrada: ['4', 'pastel de queijo'],
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Mesa 4: pastel de queijo
24 letras`,
        atencao: 'O cin >> para no primeiro espaço: "pastel de queijo" viraria só "pastel".',
        marcas: ['std::string', 'getline', 'std::ws', 'size', 'to_string'],
      },
      {
        id: 'referencia',
        titulo: 'A referência',
        resumo: 'Outro nome para uma variável que já existe.',
        explicacao: [
          'Uma **referência** é um apelido: `int& r = x;` faz `r` e `x` serem a mesma variável. Mudar um muda o outro, porque só existe uma.',
          'É isso que resolve a função que recebe cópias. No C, para uma função mudar a variável de quem chamou, era preciso passar o endereço e escrever `*p` dentro. Com referência, o parâmetro `int& preco` já é a variável de fora, e o corpo escreve `preco` como sempre.',
          'Ela também evita cópias grandes: `const std::string& nome` lê o texto de quem chamou sem copiá-lo, e o `const` promete que a função não vai mudá-lo.',
        ],
        exemplo: `#include <iostream>

void reajustar(int& preco, int aumento) {
    preco = preco + aumento;
}

int main() {
    int pastel = 12;
    reajustar(pastel, 2);
    std::cout << "Pastel: " << pastel << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Pastel: 14`,
        atencao: 'Sem o &, a função recebe uma cópia: ela soma na cópia, e o preço de fora continua 12.',
        marcas: ['referência', '&', 'const', 'cópia', 'parâmetro'],
      },
      {
        id: 'o-que-acrescenta',
        titulo: 'O que o C++ acrescenta ao C',
        resumo: 'Três coisas que mudam o jeito de escrever, e o defeito que cada uma evita.',
        explicacao: [
          '**Classes.** No C, os dados de uma coisa ficavam numa `struct` aberta, e qualquer linha podia pôr um número sem sentido lá dentro. A classe junta os dados e as funções que mexem neles, e esconde o que ninguém de fora deve mexer.',
          '**Modelos e a biblioteca padrão.** No C, uma lista de números e uma lista de nomes eram dois códigos diferentes, e um vetor tinha o tamanho que alguém chutou. O modelo escreve a conta uma vez para qualquer tipo, e a STL traz listas, mapas e conjuntos prontos, que crescem sozinhos.',
          '**Ponteiros inteligentes.** No C, todo `malloc` precisava do seu `free`, e o caminho que esquecia um vazava memória. O ponteiro inteligente devolve a memória quando sai de cena, por qualquer caminho.',
          'E há a referência, que já apareceu, e a sobrecarga de operadores, que faz um tipo seu somar com `+`. Nada disso deixa o programa mais lento: o g++ traduz tudo antes, como no C.',
        ],
        marcas: ['classe', 'modelo', 'STL', 'ponteiro inteligente', 'sobrecarga'],
      },
    ],
  },
  {
    id: 'classes',
    topicos: [
      {
        id: 'classe-objeto',
        titulo: 'Classe e objeto',
        resumo: 'A classe é o molde; o objeto é cada coisa feita com ele.',
        explicacao: [
          'Uma **classe** descreve um tipo de coisa: que dados ela guarda e o que ela sabe fazer. Um **objeto** é uma coisa feita com esse molde, com os seus próprios dados.',
          'Na cantina, `Produto` é a classe: todo produto tem nome, preço e estoque. O pastel e o suco são objetos — cada um com o seu preço.',
          'As funções de dentro da classe se chamam **métodos**, e se usam com ponto: `pastel.mostrar()`. O método enxerga os dados do objeto em que foi chamado, sem precisar recebê-los.',
        ],
        exemplo: `#include <iostream>
#include <string>

class Produto {
public:
    std::string nome;
    int preco;
    void mostrar() const {
        std::cout << nome << ": " << preco << " reais" << std::endl;
    }
};

int main() {
    Produto pastel{"Pastel", 12};
    Produto suco{"Suco", 5};
    pastel.mostrar();
    suco.mostrar();
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Pastel: 12 reais
Suco: 5 reais`,
        marcas: ['classe', 'objeto', 'método', 'ponto', 'const'],
      },
      {
        id: 'privado',
        titulo: 'Privado e público',
        resumo: 'O que só a própria classe mexe, o compilador protege.',
        explicacao: [
          'Na classe, o que vem depois de `public:` qualquer um usa; o que vem antes — ou depois de `private:` — só os métodos da própria classe enxergam. Numa `class`, tudo começa privado.',
          'Quem protege é o g++: uma linha de fora que tenta mexer no campo privado não compila, e a mensagem diz `is private within this context`.',
          'Assim o estoque só muda pelo método `vender`, que confere se há o que vender. Ninguém consegue pôr -3 lá dentro por engano, porque não há caminho até lá.',
        ],
        exemplo: `#include <iostream>

class Produto {
    int estoque;
public:
    Produto(int e) : estoque(e) {}
    void vender() { if (estoque > 0) estoque--; }
};

int main() {
    Produto pastel(10);
    pastel.vender();
    pastel.estoque = -3;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
cantina.cpp: In function ‘int main()’:
cantina.cpp:13:12: error: ‘int Produto::estoque’ is private within this context
   13 |     pastel.estoque = -3;
      |            ^~~~~~~
cantina.cpp:4:9: note: declared private here
    4 |     int estoque;
      |         ^~~~~~~`,
        marcas: ['private', 'public', 'is private within this context', 'encapsular'],
      },
      {
        id: 'construtor',
        titulo: 'O construtor',
        resumo: 'O método que roda quando o objeto nasce.',
        explicacao: [
          'O **construtor** tem o nome da classe e não devolve nada. Ele roda sozinho quando o objeto é criado, e é ali que os dados ganham o primeiro valor — um objeto nunca existe pela metade.',
          'A lista depois dos dois pontos, `: nome(n), preco(p)`, inicia cada campo direto com o valor que chegou.',
          'Se a classe tem construtor que pede argumentos, criar o objeto sem eles não compila: `Produto x;` recebe `no matching function for call to ‘Produto::Produto()’`.',
        ],
        exemplo: `#include <iostream>
#include <string>

class Produto {
    std::string nome;
    int preco;
public:
    Produto(std::string n, int p) : nome(n), preco(p) {
        std::cout << "Cadastrado: " << nome << std::endl;
    }
    int valor() const { return preco; }
};

int main() {
    Produto pastel("Pastel", 12);
    Produto coxinha("Coxinha", 7);
    std::cout << "Os dois: " << pastel.valor() + coxinha.valor() << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Cadastrado: Pastel
Cadastrado: Coxinha
Os dois: 19`,
        marcas: ['construtor', 'lista de iniciação', 'no matching function'],
      },
      {
        id: 'destrutor',
        titulo: 'O destrutor',
        resumo: 'O método que roda quando o objeto sai de cena — sem ninguém chamar.',
        explicacao: [
          'O **destrutor** é o `~` seguido do nome da classe. Ele roda sozinho quando o objeto deixa de existir: no fim do bloco em que foi criado, ou quando o programa sai do `main`.',
          'A ordem é a inversa da criação: quem nasceu por último sai primeiro. É uma pilha, como a das variáveis da CC-SI001.',
          'É no destrutor que se devolve o que o objeto pediu — memória, um arquivo aberto. Como ele sempre roda, nada fica para trás. É a ideia que os ponteiros inteligentes usam, mais adiante.',
        ],
        exemplo: `#include <iostream>
#include <string>

class Caixa {
    std::string turno;
public:
    Caixa(std::string t) : turno(t) { std::cout << "Abre o caixa da " << turno << std::endl; }
    ~Caixa() { std::cout << "Fecha o caixa da " << turno << std::endl; }
};

int main() {
    Caixa manha("manha");
    {
        Caixa tarde("tarde");
        std::cout << "Vendendo..." << std::endl;
    }
    std::cout << "Fim do dia" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Abre o caixa da manha
Abre o caixa da tarde
Vendendo...
Fecha o caixa da tarde
Fim do dia
Fecha o caixa da manha`,
        atencao: 'Ninguém escreve tarde.~Caixa(): o destrutor roda quando o bloco fecha, e chamar à mão faria ele rodar duas vezes.',
        marcas: ['destrutor', '~', 'ordem inversa', 'escopo', 'RAII'],
      },
    ],
  },
  {
    id: 'conteineres',
    topicos: [
      {
        id: 'stl',
        titulo: 'A STL',
        resumo: 'A biblioteca de contêineres e algoritmos que vem com o C++.',
        explicacao: [
          'A **STL** — biblioteca padrão de modelos — traz prontos os jeitos de guardar muitas coisas: o `std::vector` (uma fila de valores, que cresce), o `std::map` (chave e valor, em ordem), o `std::set` (um conjunto sem repetição). Cada um é um **contêiner**.',
          'E traz algoritmos que trabalham com qualquer contêiner: `std::sort` ordena, `std::find` procura, `std::count` conta.',
          'Tudo isso é escrito com modelos, e por isso serve a qualquer tipo: `std::vector<int>`, `std::vector<std::string>`, `std::vector<Produto>`. Entre os sinais de menor e maior vai o tipo do que se guarda.',
        ],
        marcas: ['STL', 'contêiner', 'vector', 'map', 'set', 'algoritmo'],
      },
      {
        id: 'vector',
        titulo: 'O std::vector',
        resumo: 'O vetor do C que sabe o tamanho e cresce sozinho.',
        explicacao: [
          'O `std::vector` guarda os valores lado a lado, como o vetor do C, e se usa com `[]`. A diferença é que ele cresce: `push_back` põe um valor no fim, e o `vector` pede mais memória quando precisa — e a devolve quando sai de cena.',
          'O `.size()` diz quantos são. O for de intervalo, `for (int x : precos)`, passa por cada um sem índice nenhum.',
          'Com `&` no for, `for (int& x : precos)`, cada `x` é o próprio valor do vetor, e mudá-lo muda o que está guardado.',
        ],
        exemplo: `#include <iostream>
#include <vector>

int main() {
    std::vector<int> vendas;
    int v;
    while (std::cin >> v) vendas.push_back(v);
    int total = 0;
    for (int x : vendas) total += x;
    std::cout << vendas.size() << " vendas, " << total << " reais" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploEntrada: ['12 5 7 12', '5 12'],
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
6 vendas, 53 reais`,
        atencao: 'O vector cresce no push_back, e não no []: escrever em vendas[10] num vector de seis estraga a memória, como no C.',
        marcas: ['vector', 'push_back', 'size', 'for de intervalo'],
      },
      {
        id: 'map',
        titulo: 'O std::map',
        resumo: 'Um valor para cada chave, com as chaves em ordem.',
        explicacao: [
          'O `std::map<std::string, int>` liga cada texto a um número: é a tabela "produto → quantos vendeu". Cada chave aparece uma vez só.',
          'O `vendidos["Pastel"]++` faz tudo de uma vez: se o pastel ainda não estava lá, ele entra valendo 0, e o `++` faz 1.',
          'Percorrido com for, o `map` entrega as chaves **em ordem** — alfabética, para texto. Cada item tem duas partes, e o `const auto& [produto, quantos]` dá um nome a cada uma.',
        ],
        exemplo: `#include <iostream>
#include <map>
#include <string>

int main() {
    std::map<std::string, int> vendidos;
    std::string p;
    while (std::cin >> p) vendidos[p]++;
    for (const auto& [produto, quantos] : vendidos) {
        std::cout << produto << ": " << quantos << std::endl;
    }
    return 0;
}`,
        exemploComo: 'cpp',
        exemploEntrada: ['Suco Pastel Pastel', 'Coxinha Pastel Suco'],
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Coxinha: 1
Pastel: 3
Suco: 2`,
        marcas: ['map', 'chave', 'valor', 'ordem', 'auto'],
      },
      {
        id: 'sort',
        titulo: 'Ordenar com std::sort',
        resumo: 'O algoritmo que ordena qualquer faixa de um contêiner.',
        explicacao: [
          'O `std::sort(v.begin(), v.end())` ordena o vetor inteiro, do menor para o maior. O `begin()` e o `end()` marcam o começo e o fim da faixa: são **iteradores**, os marcadores de posição da STL.',
          'Para ordenar ao contrário, ou por outro critério, passa-se um terceiro argumento: uma função que diz se o primeiro vem antes do segundo.',
          'O `sort` usa o `<` do tipo. Números e textos já sabem se comparar; um tipo seu precisa dizer como, e é isso que a sobrecarga do `operator<` faz, no módulo 6.',
        ],
        exemplo: `#include <algorithm>
#include <iostream>
#include <vector>

bool maiorPrimeiro(int a, int b) { return a > b; }

int main() {
    std::vector<int> precos = {7, 12, 5, 9};
    std::sort(precos.begin(), precos.end());
    for (int p : precos) std::cout << p << " ";
    std::cout << std::endl;
    std::sort(precos.begin(), precos.end(), maiorPrimeiro);
    for (int p : precos) std::cout << p << " ";
    std::cout << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
5 7 9 12 
12 9 7 5 `,
        marcas: ['sort', 'begin', 'end', 'iterador', 'comparador'],
      },
    ],
  },
  {
    id: 'modelos',
    topicos: [
      {
        id: 'modelo-funcao',
        titulo: 'O modelo de função',
        resumo: 'A conta escrita uma vez, com o tipo no lugar de um nome.',
        explicacao: [
          'Somar uma lista de `int` e uma de `double` é a mesma conta, e no C precisaria de duas funções. O **modelo** escreve uma: `template <typename T>` diz que `T` é um tipo que ainda vai ser escolhido.',
          'Quem escolhe é o g++, pelo argumento: `somar(inteiros)` monta a versão com `T = int`, e `somar(reais)` monta outra com `T = double`. Cada versão é compilada como se tivesse sido escrita à mão — por isso não custa nada na hora de rodar.',
          'Consertar a conta é consertar num lugar só, e as duas versões saem consertadas.',
        ],
        exemplo: `#include <iostream>
#include <vector>

template <typename T>
T somar(const std::vector<T>& v) {
    T total = 0;
    for (const T& x : v) total += x;
    return total;
}

int main() {
    std::vector<int> unidades = {3, 5, 2};
    std::vector<double> pesos = {0.5, 1.25, 2.0};
    std::cout << "Unidades: " << somar(unidades) << std::endl;
    std::cout << "Quilos: " << somar(pesos) << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Unidades: 10
Quilos: 3.75`,
        marcas: ['template', 'typename', 'T', 'modelo', 'instanciar'],
      },
      {
        id: 'modelo-classe',
        titulo: 'O modelo de classe',
        resumo: 'A classe que guarda qualquer tipo — é assim que o vector é feito.',
        explicacao: [
          'Uma classe também pode ser modelo: `template <typename T> class Fila` descreve uma fila de qualquer coisa, e `Fila<std::string>` é uma fila de nomes.',
          'É exatamente assim que a STL é escrita: `std::vector<int>` é o modelo `vector` montado com `T = int`.',
          'Dentro da classe, `T` é usado como qualquer tipo — no campo, no parâmetro, no retorno.',
        ],
        exemplo: `#include <iostream>
#include <string>
#include <vector>

template <typename T>
class Fila {
    std::vector<T> itens;
public:
    void entrar(const T& x) { itens.push_back(x); }
    T primeiro() const { return itens[0]; }
    int tamanho() const { return static_cast<int>(itens.size()); }
};

int main() {
    Fila<std::string> pedidos;
    pedidos.entrar("Pastel");
    pedidos.entrar("Suco");
    std::cout << pedidos.tamanho() << " pedidos; primeiro: " << pedidos.primeiro() << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
2 pedidos; primeiro: Pastel`,
        marcas: ['modelo de classe', 'template', 'Fila<T>', 'vector'],
      },
      {
        id: 'modelo-recusa',
        titulo: 'Quando o tipo não serve ao modelo',
        resumo: 'O erro aparece na hora de montar, e diz com qual tipo.',
        explicacao: [
          'O modelo pede do tipo o que a conta usa. Um modelo que compara com `<` só serve a tipos que sabem se comparar.',
          'Chamado com um tipo que não sabe, o g++ tenta montar a versão e falha **dentro** do modelo. A mensagem começa por `In instantiation of`, diz com qual `T` ele estava montando, e aponta a linha da conta.',
          'O conserto é dar ao tipo o que falta — um `operator<`, no módulo 6 — ou não usar aquele modelo com ele.',
        ],
        exemplo: `#include <string>
#include <vector>

template <typename T>
T menor(const std::vector<T>& v) {
    T m = v[0];
    for (const T& x : v) if (x < m) m = x;
    return m;
}

struct Produto { std::string nome; };

int main() {
    std::vector<Produto> cardapio = {{"Pastel"}, {"Suco"}};
    menor(cardapio);
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
cantina.cpp: In instantiation of ‘T menor(const std::vector<T>&) [with T = Produto]’:
cantina.cpp:15:10:   required from here
cantina.cpp:7:32: error: no match for ‘operator<’ (operand types are ‘const Produto’ and ‘Produto’)
    7 |     for (const T& x : v) if (x < m) m = x;
      |                              ~~^~~`,
        marcas: ['In instantiation of', 'required from here', 'no match for operator<'],
      },
    ],
  },
  {
    id: 'inteligentes',
    topicos: [
      {
        id: 'new-delete',
        titulo: 'O new e o delete',
        resumo: 'O malloc e o free do C++ — com o mesmo jeito de vazar.',
        explicacao: [
          'O `new Produto(...)` pede memória para um objeto e roda o construtor; o `delete p` roda o destrutor e devolve a memória. São o `malloc` e o `free` do C, que agora sabem do construtor e do destrutor.',
          'E vazam do mesmo jeito: todo `new` precisa do seu `delete`, e o caminho que sai antes — um `return` no meio, um erro — leva o `delete` embora. O Valgrind da CC-SI001 acha: `definitely lost`.',
        ],
        exemplo: `#include <iostream>
#include <string>

class Produto {
    std::string nome;
public:
    Produto(std::string n) : nome(n) {}
    std::string qual() const { return nome; }
};

int main() {
    Produto* p = new Produto("Pastel");
    std::cout << "No balcao: " << p->qual() << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploValgrind: true,
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ valgrind --leak-check=full ./cantina
==4343== Memcheck, a memory error detector
==4343== Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.
==4343== Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info
==4343== Command: ./cantina
==4343== 
No balcao: Pastel
==4343== 
==4343== HEAP SUMMARY:
==4343==     in use at exit: 32 bytes in 1 blocks
==4343==   total heap usage: 3 allocs, 2 frees, 74,784 bytes allocated
==4343== 
==4343== 32 bytes in 1 blocks are definitely lost in loss record 1 of 1
==4343==    at 0x4846FA3: operator new(unsigned long) (in /usr/libexec/valgrind/vgpreload_memcheck-amd64-linux.so)
==4343==    by 0x109417: main (cantina.cpp:12)
==4343== 
==4343== LEAK SUMMARY:
==4343==    definitely lost: 32 bytes in 1 blocks
==4343==    indirectly lost: 0 bytes in 0 blocks
==4343==      possibly lost: 0 bytes in 0 blocks
==4343==    still reachable: 0 bytes in 0 blocks
==4343==         suppressed: 0 bytes in 0 blocks
==4343== 
==4343== For lists of detected and suppressed errors, rerun with: -s
==4343== ERROR SUMMARY: 1 errors from 1 contexts (suppressed: 0 from 0)`,
        marcas: ['new', 'delete', 'vazamento', 'definitely lost', '->'],
      },
      {
        id: 'unique-ptr',
        titulo: 'O std::unique_ptr',
        resumo: 'O ponteiro que é dono do objeto, e o devolve quando sai de cena.',
        explicacao: [
          'O `std::unique_ptr<Produto>` guarda o endereço como um ponteiro, e tem um destrutor que faz o `delete`. Como todo destrutor roda quando o objeto sai de cena, a memória volta por **qualquer** caminho: o fim do `main`, um `return` no meio, um erro.',
          'Ele se cria com `std::make_unique<Produto>("Pastel")`, e se usa com `->`, como um ponteiro. No código não sobra nenhum `new` nem `delete`.',
          'Ele é **único**: não se copia — o g++ recusa com `use of deleted function`. Dois donos para o mesmo objeto fariam dois `delete`.',
        ],
        exemplo: `#include <iostream>
#include <memory>
#include <string>

class Produto {
    std::string nome;
public:
    Produto(std::string n) : nome(n) {}
    std::string qual() const { return nome; }
};

int main() {
    std::unique_ptr<Produto> p = std::make_unique<Produto>("Pastel");
    std::cout << "No balcao: " << p->qual() << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploValgrind: true,
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ valgrind --leak-check=full ./cantina
==4343== Memcheck, a memory error detector
==4343== Copyright (C) 2002-2022, and GNU GPL'd, by Julian Seward et al.
==4343== Using Valgrind-3.22.0 and LibVEX; rerun with -h for copyright info
==4343== Command: ./cantina
==4343== 
No balcao: Pastel
==4343== 
==4343== HEAP SUMMARY:
==4343==     in use at exit: 0 bytes in 0 blocks
==4343==   total heap usage: 3 allocs, 3 frees, 74,784 bytes allocated
==4343== 
==4343== All heap blocks were freed -- no leaks are possible
==4343== 
==4343== For lists of detected and suppressed errors, rerun with: -s
==4343== ERROR SUMMARY: 0 errors from 0 contexts (suppressed: 0 from 0)`,
        marcas: ['unique_ptr', 'make_unique', 'dono', 'use of deleted function'],
      },
      {
        id: 'shared-ptr',
        titulo: 'O std::shared_ptr',
        resumo: 'Vários donos, e o último a sair apaga a luz.',
        explicacao: [
          'Às vezes o mesmo objeto é usado por vários lugares, e nenhum sabe quem termina por último. O `std::shared_ptr` conta quantos donos há: copiar soma um, sair de cena tira um, e quando a conta chega a zero ele faz o `delete`.',
          'O `.use_count()` mostra a conta. O `std::make_shared` cria o objeto e a conta juntos.',
          'Na dúvida, `unique_ptr`: é mais simples e não paga a conta. O `shared_ptr` é para quando há, de fato, vários donos.',
        ],
        exemplo: `#include <iostream>
#include <memory>

int main() {
    std::shared_ptr<int> estoque = std::make_shared<int>(30);
    std::cout << "Donos: " << estoque.use_count() << std::endl;
    {
        std::shared_ptr<int> outro = estoque;
        *outro -= 5;
        std::cout << "Donos: " << estoque.use_count() << ", estoque " << *estoque << std::endl;
    }
    std::cout << "Donos: " << estoque.use_count() << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Donos: 1
Donos: 2, estoque 25
Donos: 1`,
        marcas: ['shared_ptr', 'make_shared', 'use_count', 'contagem'],
      },
    ],
  },
  {
    id: 'sobrecarga',
    topicos: [
      {
        id: 'operador-mais',
        titulo: 'O operator+',
        resumo: 'Ensinar um tipo seu a somar com +.',
        explicacao: [
          'Para um tipo seu, o `+` não significa nada: `a + b` com dois `Valor` não compila, e o g++ diz `no match for ‘operator+’`.',
          'A **sobrecarga** de operador é uma função com nome especial: `Valor operator+(const Valor& a, const Valor& b)`. Escrita ela, `a + b` chama essa função.',
          'O operador deve fazer o que o sinal promete. Um `+` que subtrai compila do mesmo jeito, e engana todo mundo que ler o código.',
        ],
        exemplo: `#include <iostream>

struct Valor {
    int reais;
    int centavos;
};

Valor operator+(const Valor& a, const Valor& b) {
    int c = a.centavos + b.centavos;
    return Valor{a.reais + b.reais + c / 100, c % 100};
}

int main() {
    Valor pastel{12, 50};
    Valor suco{5, 75};
    Valor conta = pastel + suco;
    std::cout << "Conta: " << conta.reais << " reais e " << conta.centavos << " centavos" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Conta: 18 reais e 25 centavos`,
        marcas: ['operator+', 'sobrecarga', 'no match for operator+'],
      },
      {
        id: 'operador-saida',
        titulo: 'O operator<<',
        resumo: 'Ensinar um tipo seu a sair no std::cout.',
        explicacao: [
          'O `std::cout << x` também é um operador: o `<<` entre um `std::ostream` e um valor. Para um tipo seu, escreve-se `std::ostream& operator<<(std::ostream& o, const Valor& v)`.',
          'A função escreve no `o` — e não no `std::cout`, para servir a qualquer saída — e **devolve o `o`**. É a devolução que deixa encadear: `std::cout << "Conta: " << conta << std::endl`.',
        ],
        exemplo: `#include <iostream>

struct Valor {
    int reais;
    int centavos;
};

std::ostream& operator<<(std::ostream& o, const Valor& v) {
    o << "R$ " << v.reais << ",";
    if (v.centavos < 10) o << "0";
    o << v.centavos;
    return o;
}

int main() {
    Valor coxinha{7, 5};
    std::cout << "Coxinha: " << coxinha << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Coxinha: R$ 7,05`,
        marcas: ['operator<<', 'ostream', 'encadear'],
      },
      {
        id: 'operador-menor',
        titulo: 'O operator<',
        resumo: 'Ensinar um tipo seu a se comparar — e a servir aos algoritmos.',
        explicacao: [
          'Com o `operator<`, `a < b` passa a funcionar para o seu tipo. E todo algoritmo da STL que compara passa a funcionar junto: `std::sort`, `std::min_element`, o `std::set`, o modelo que usa `<`.',
          'Ele devolve `bool`, e não deve mudar nada nos dois lados — por isso os dois parâmetros são `const&`.',
        ],
        exemplo: `#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Produto {
    std::string nome;
    int preco;
};

bool operator<(const Produto& a, const Produto& b) {
    return a.preco < b.preco;
}

int main() {
    std::vector<Produto> cardapio = {{"Pastel", 12}, {"Suco", 5}, {"Coxinha", 7}};
    std::sort(cardapio.begin(), cardapio.end());
    for (const Produto& p : cardapio) std::cout << p.nome << " " << p.preco << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Suco 5
Coxinha 7
Pastel 12`,
        marcas: ['operator<', 'sort', 'min_element', 'bool'],
      },
    ],
  },
  {
    id: 'tempo',
    topicos: [
      {
        id: 'chrono',
        titulo: 'Medir com o std::chrono',
        resumo: 'Marcar a hora antes e depois, e subtrair.',
        explicacao: [
          'O `std::chrono::steady_clock::now()` lê um relógio que só anda para a frente. Lido antes e depois de um pedaço do programa, a diferença é quanto ele levou.',
          'A diferença vem numa unidade interna; o `duration_cast<microseconds>(...).count()` a converte em microssegundos — milionésimos de segundo, escritos `us` por falta do µ no teclado.',
          'O número é da máquina: o mesmo programa leva outro tempo noutro computador, e até no mesmo, de uma vez para outra. O que vale comparar é a **razão** entre duas soluções medidas no mesmo lugar.',
        ],
        exemplo: `#include <chrono>
#include <iostream>

using namespace std::chrono;

int main() {
    auto inicio = steady_clock::now();
    long soma = 0;
    for (int i = 0; i < 100000; i++) soma += i % 7;
    auto fim = steady_clock::now();
    std::cout << "Soma: " << soma << std::endl;
    std::cout << "Levou " << duration_cast<microseconds>(fim - inicio).count() << " us" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Soma: 299995
Levou 168 us`,
        atencao: 'O relógio desta plataforma é simulado: ele conta o que o programa faz. No computador do clube o número muda, e a razão entre duas soluções fica parecida.',
        marcas: ['chrono', 'steady_clock', 'duration_cast', 'microseconds', 'us'],
      },
      {
        id: 'duas-solucoes',
        titulo: 'Duas soluções para a mesma pergunta',
        resumo: 'Procurar um por um, ou perguntar a quem já guardou em ordem.',
        explicacao: [
          'Saber se um produto está no cardápio: procurar na lista, um por um, faz uma comparação para cada produto — com mil produtos, até mil comparações por pergunta.',
          'O `std::set` guarda os valores em ordem, numa árvore: cada comparação descarta metade do que sobrou. Com mil produtos, umas dez comparações bastam.',
          'Medir as duas com o mesmo relógio, na mesma máquina, mostra a diferença em números — e a diferença cresce com o tamanho: com dez vezes mais produtos, a lista faz dez vezes mais comparações, e o conjunto, só umas três a mais.',
        ],
        exemplo: `#include <chrono>
#include <iostream>
#include <set>
#include <vector>

using namespace std::chrono;

int main() {
    std::vector<int> codigos;
    for (int i = 0; i < 400; i++) codigos.push_back(i * 3);
    auto a = steady_clock::now();
    int naLista = 0;
    for (int c = 0; c < 400; c++)
        for (int x : codigos) if (x == c) { naLista++; break; }
    auto b = steady_clock::now();
    std::set<int> conjunto(codigos.begin(), codigos.end());
    int noConjunto = 0;
    for (int c = 0; c < 400; c++) if (conjunto.count(c) > 0) noConjunto++;
    auto d = steady_clock::now();
    std::cout << "Lista: " << naLista << " em " << duration_cast<microseconds>(b - a).count() << " us" << std::endl;
    std::cout << "Conjunto: " << noConjunto << " em " << duration_cast<microseconds>(d - b).count() << " us" << std::endl;
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
Lista: 134 em 427 us
Conjunto: 134 em 142 us`,
        marcas: ['comparar soluções', 'set', 'árvore', 'busca linear', 'crescimento'],
      },
      {
        id: 'medir-direito',
        titulo: 'Medir direito',
        resumo: 'Só o trabalho, as duas soluções do mesmo jeito, e mais de uma vez.',
        explicacao: [
          'O relógio deve abraçar só o que se quer medir. Ler a entrada e escrever na tela custam tempo e não fazem parte da conta: medidos junto, escondem a diferença entre as soluções.',
          'As duas soluções têm de responder à **mesma** pergunta, com os mesmos dados — e dar o mesmo resultado. Uma solução rápida que erra não é solução.',
          'Um número só pode enganar: o computador está fazendo outras coisas ao mesmo tempo. Medir algumas vezes e com tamanhos diferentes mostra se a diferença é de verdade.',
        ],
        marcas: ['medir', 'mesma pergunta', 'repetir', 'tamanho da entrada'],
      },
    ],
  },
  {
    id: 'desempenho',
    topicos: [
      {
        id: 'laco-dentro-de-laco',
        titulo: 'O laço dentro do laço',
        resumo: 'Dobrar a entrada pode quadruplicar o tempo.',
        explicacao: [
          'Um laço que passa por cada um dos `n` itens, e para cada um passa por todos de novo, faz `n × n` voltas. Com 100 itens, dez mil voltas; com 1.000, um milhão; com 10 mil, cem milhões.',
          'É o programa que funciona no teste pequeno e não termina com os dados de verdade. O defeito não aparece em nenhuma linha: aparece no **tamanho**.',
          'O conserto quase sempre é guardar o que já se viu num lugar onde perguntar é rápido — um `map`, um `set` —, e passar pela lista uma vez só.',
        ],
        exemplo: `#include <chrono>
#include <iostream>
#include <vector>

using namespace std::chrono;

int repetidos(const std::vector<int>& v) {
    int r = 0;
    for (size_t i = 0; i < v.size(); i++)
        for (size_t j = 0; j < i; j++)
            if (v[i] == v[j]) { r++; break; }
    return r;
}

int main() {
    for (int n = 100; n <= 400; n *= 2) {
        std::vector<int> pedidos;
        for (int i = 0; i < n; i++) pedidos.push_back(i % (n / 2));
        auto a = steady_clock::now();
        int r = repetidos(pedidos);
        auto b = steady_clock::now();
        std::cout << n << " pedidos: " << r << " repetidos em " << duration_cast<microseconds>(b - a).count() << " us" << std::endl;
    }
    return 0;
}`,
        exemploComo: 'cpp',
        exemploSaida: `$ g++ -Wall -g -o cantina cantina.cpp
$ ./cantina
100 pedidos: 50 repetidos em 5 us
200 pedidos: 100 repetidos em 19 us
400 pedidos: 200 repetidos em 79 us`,
        marcas: ['n × n', 'laço aninhado', 'crescimento', 'tamanho da entrada'],
      },
      {
        id: 'escolher-o-conteiner',
        titulo: 'Escolher o contêiner',
        resumo: 'Cada pergunta tem o lugar onde ela é respondida depressa.',
        explicacao: [
          '**"Quantos de cada?"** — um `std::map` de contagem: cada item entra uma vez, e a pergunta sai pronta e em ordem.',
          '**"Já vi este?"** — um `std::set`: perguntar custa umas poucas comparações, e não uma por item.',
          '**"Qual é o maior, o menor, os primeiros?"** — ordenar uma vez com `std::sort`, e responder pelas pontas.',
          'O `std::vector` continua sendo a escolha para guardar em sequência e passar por todos: ele é o mais rápido para isso. O que custa caro é **procurar** nele, uma vez para cada item.',
        ],
        marcas: ['map', 'set', 'sort', 'vector', 'escolha'],
      },
      {
        id: 'apresentar',
        titulo: 'Apresentar a medição',
        resumo: 'O número, de onde ele saiu, e o que mudou para chegar nele.',
        explicacao: [
          'Um programa de desempenho se apresenta com a medição: quanto tempo leva, **com que entrada**, e medido em quê. "Rápido" não é medição; "2,3 ms com 10 mil passagens, só a contagem" é.',
          'A apresentação diz também o que se trocou: a versão antiga dava uma volta pela lista inteira para cada item, e a nova dá uma volta só, guardando num `map`. É essa frase que explica o número.',
          'E o resultado tem de ser o mesmo nas duas versões: medir um programa que ficou rápido e passou a errar não apresenta nada.',
        ],
        marcas: ['apresentar', 'medição', 'entrada', 'antes e depois'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, na ordem dos módulos — é por aqui que as travas os percorrem. */
export const TOPICOS_DE_CPP: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_CPP: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'Do C ao C++',
    resumo: 'O g++, o std::cout, o std::string e a referência.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m1-teoria'], perguntas: 4,
        titulo: 'O C com mais coisas',
        resumo: 'O g++, o nome que mora em std, o texto que cresce, a referência e o que o C++ acrescenta.',
        topicos: cap('do-c'),
      },
      {
        id: 'm1-lab', tipo: 'cpp', licao: 'compilar',
        titulo: 'A gincana em C++',
        resumo: 'O programa do C que o g++ recusa, a troca por referência e o nome inteiro num std::string.',
        verificacoes: ['recusou', 'limpo', 'troca', 'nome'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'Classes',
    resumo: 'O objeto que cuida dos próprios dados, nasce pelo construtor e sai pelo destrutor.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m2-teoria'], perguntas: 4,
        titulo: 'O molde e as coisas feitas com ele',
        resumo: 'Classe e objeto, privado e público, o construtor e o destrutor.',
        topicos: cap('classes'),
      },
      {
        id: 'm2-lab', tipo: 'cpp', licao: 'classe',
        titulo: 'As unidades do clube',
        resumo: 'A struct aberta que vira classe, com construtor, métodos, campos privados e destrutor.',
        verificacoes: ['construtor', 'metodos', 'privado', 'destrutor'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Contêineres',
    resumo: 'A STL: o vector que cresce, o map que conta e o sort que ordena.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m3-teoria'], perguntas: 4,
        titulo: 'Guardar muitas coisas',
        resumo: 'A STL, o vector, o map e o sort.',
        topicos: cap('conteineres'),
      },
      {
        id: 'm3-lab', tipo: 'cpp', licao: 'conteineres',
        titulo: 'Os inscritos do campori',
        resumo: 'Os nomes num vector, e as unidades contadas num map, em ordem.',
        verificacoes: ['vetor', 'mapa'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Modelos',
    resumo: 'A conta escrita uma vez para qualquer tipo.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m4-teoria'], perguntas: 4,
        titulo: 'Uma vez para todo tipo',
        resumo: 'O modelo de função, o de classe e o erro de quando o tipo não serve.',
        topicos: cap('modelos'),
      },
      {
        id: 'm4-lab', tipo: 'cpp', licao: 'modelos',
        titulo: 'Os recordes do campori',
        resumo: 'Três cópias da mesma conta trocadas por um modelo, e o g++ recusando um tipo sem comparação.',
        verificacoes: ['modelo', 'recusa'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'Ponteiros inteligentes',
    resumo: 'O new e o delete, e o ponteiro que devolve a memória sozinho.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m5-teoria'], perguntas: 4,
        titulo: 'A memória que volta sozinha',
        resumo: 'O new e o delete, o unique_ptr e o shared_ptr.',
        topicos: cap('inteligentes'),
      },
      {
        id: 'm5-lab', tipo: 'cpp', licao: 'inteligentes',
        titulo: 'As fichas médicas',
        resumo: 'As fichas que vazam quando uma está errada, e o unique_ptr que as devolve por qualquer caminho.',
        verificacoes: ['vazou', 'inteligente'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'Sobrecarga de operadores',
    resumo: 'Um tipo seu que soma, compara e sai no cout.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m6-teoria'], perguntas: 4,
        titulo: 'Os sinais para um tipo seu',
        resumo: 'O operator+, o operator<< e o operator<.',
        topicos: cap('sobrecarga'),
      },
      {
        id: 'm6-lab', tipo: 'cpp', licao: 'sobrecarga',
        titulo: 'Os tempos da orientação',
        resumo: 'O tempo que soma com +, compara com < e sai no cout com o zero.',
        verificacoes: ['mais', 'menor', 'saida'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'Medir o tempo',
    resumo: 'Duas soluções, o mesmo relógio, e o porquê da diferença.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m7-teoria'], perguntas: 4,
        titulo: 'Antes e depois no relógio',
        resumo: 'O std::chrono, duas soluções para a mesma pergunta e medir direito.',
        topicos: cap('tempo'),
      },
      {
        id: 'm7-lab', tipo: 'cpp', licao: 'tempo',
        titulo: 'Quem já está inscrito?',
        resumo: 'A busca na lista e no conjunto, medidas, e a diferença explicada.',
        verificacoes: ['mediu', 'conjunto', 'justificou'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'Um programa de desempenho',
    resumo: 'O programa que não dava conta, deixado rápido e apresentado com a medição.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_CPP['m8-teoria'], perguntas: 4,
        titulo: 'Quando o tamanho é o defeito',
        resumo: 'O laço dentro do laço, escolher o contêiner e apresentar a medição.',
        topicos: cap('desempenho'),
      },
      {
        id: 'm8-lab', tipo: 'cpp', licao: 'desempenho',
        titulo: 'O portão do campori',
        resumo: 'Dez mil passagens contadas em menos de 10 ms, e a medição escrita.',
        verificacoes: ['lento', 'rapido', 'relatorio'],
      },
    ],
  },
];
