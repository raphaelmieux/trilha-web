import { fichasDoCampori } from './fichasDoCampori';

/**
 * A busca nas fichas do campori da CC-SI005, etapa por etapa, nas três
 * linguagens: o programa de onde cada lição parte e o que ela deixa pronto.
 *
 * ── Uma fonte por linguagem, e não sete ─────────────────────────────────
 * Cada etapa é o programa da anterior com o conserto de uma lição a mais. Sete
 * textos escritos à mão por linguagem divergiriam no primeiro ajuste: o
 * conserto da lição de erros sumiria da etapa de medição, e a pessoa veria o
 * programa desfazer o que ela já tinha feito. Por isso cada linguagem tem um
 * molde só, e a etapa liga o que já foi consertado.
 *
 * ── Cada etapa traz a armadilha da lição seguinte ────────────────────────
 * - **opções**: o arquivo e o nome escritos no código. Acertam o clube e erram
 *   o arquivo de outro nome;
 * - **leitura**: o modo de consultas ainda não existe, e quem o escreve sem
 *   pular a linha em branco conta o nada como um nome procurado;
 * - **erros**: o arquivo que falta derruba o programa (o `unwrap` do Rust, o
 *   `panic` do Go) ou passa calado (o C++ lê zero fichas e diz que deu
 *   certo); a idade "doze" derruba o C++ e o Rust, e no Go vira zero sem
 *   ninguém saber, porque o erro do `Atoi` foi jogado no `_`;
 * - **estrutura**: a busca olha ficha por ficha, e o tempo cresce com o
 *   arquivo;
 * - **vazamentos**: o vazamento que cada linguagem de fato tem. No C++, a
 *   ficha pedida com `new` e nunca devolvida; no Rust, o `leak` que quem briga
 *   com o tempo de vida acaba escrevendo; no Go, a rotina do progresso
 *   esperando para sempre num canal que ninguém fecha.
 *
 * A saída é a mesma nas três, linha por linha, menos a da memória, que só o
 * Go escreve: o C++ e o Rust medem o pico de fora, com o DHAT do Valgrind.
 */

export type LinguagemDoSistema = 'cpp' | 'go' | 'rust';
export type EtapaDoSistema = 'comeco' | 'opcoes' | 'leitura' | 'erros' | 'estrutura' | 'vazamentos' | 'medicao';
export const ETAPAS_DO_SISTEMA: EtapaDoSistema[] = ['comeco', 'opcoes', 'leitura', 'erros', 'estrutura', 'vazamentos', 'medicao'];

/** O nome que a primeira versão procura, escrito no código: uma ficha que existe. */
export const NOME_DO_COMECO = fichasDoCampori()[7].nome;

/** O arquivo de cada linguagem, que é o que o editor abre. */
export const ARQUIVO_DO_PROGRAMA: Record<LinguagemDoSistema, string> = { cpp: 'busca.cpp', go: 'main.go', rust: 'src/main.rs' };

const desde = (etapa: EtapaDoSistema, licao: EtapaDoSistema) => ETAPAS_DO_SISTEMA.indexOf(etapa) >= ETAPAS_DO_SISTEMA.indexOf(licao);

/* ────────────────────────────────────────────────────────────────────────
   C++
   ──────────────────────────────────────────────────────────────────────── */

function buscaEmCpp(etapa: EtapaDoSistema): string {
  const opcoes = desde(etapa, 'opcoes');
  const consultas = desde(etapa, 'leitura');
  const erros = desde(etapa, 'erros');
  const tabela = desde(etapa, 'estrutura');
  const semVazar = desde(etapa, 'vazamentos');
  const guarda = semVazar ? 'std::vector<Ficha> fichas;' : 'std::vector<Ficha*> fichas;';
  const insere = semVazar ? 'fichas.push_back(Ficha{id, nome, unidade, idade});' : 'fichas.push_back(new Ficha{id, nome, unidade, idade});';
  const ponteiroDe = (x: string) => (semVazar ? `&${x}` : x);
  const campoDe = (x: string) => (semVazar ? `${x}.nome` : `${x}->nome`);
  const colecao = tabela
    ? `std::uint32_t dispersao(const std::string& s) {
    std::uint32_t h = 5381;
    for (unsigned char c : s) h = h * 33 ^ c;
    return h;
}

// A tabela de dispersão: cada balde guarda as posições das fichas cujo
// nome cai nele.
class Tabela {
public:
    explicit Tabela(std::size_t n) : baldes(n) {}
    void inserir(int id, const std::string& nome, const std::string& unidade, int idade) {
        baldes[dispersao(nome) % baldes.size()].push_back(fichas.size());
        ${insere}
    }
    std::vector<const Ficha*> buscar(const std::string& nome) const {
        std::vector<const Ficha*> achadas;
        for (std::size_t p : baldes[dispersao(nome) % baldes.size()])
            if (${campoDe('fichas[p]')} == nome) achadas.push_back(${ponteiroDe('fichas[p]')});
        return achadas;
    }
    std::size_t tamanho() const { return fichas.size(); }
private:
    std::vector<std::vector<std::size_t>> baldes;
    ${guarda}
};`
    : `// As fichas, uma atrás da outra: procurar é olhar uma por uma.
class Lista {
public:
    void inserir(int id, const std::string& nome, const std::string& unidade, int idade) {
        ${insere}
    }
    std::vector<const Ficha*> buscar(const std::string& nome) const {
        std::vector<const Ficha*> achadas;
        for (${semVazar ? 'const Ficha& f' : 'const Ficha* f'} : fichas)
            if (${campoDe('f')} == nome) achadas.push_back(${ponteiroDe('f')});
        return achadas;
    }
    std::size_t tamanho() const { return fichas.size(); }
private:
    ${guarda}
};`;
  const leArgs = opcoes
    ? `    std::string arquivo = opcao(argc, argv, "--arquivo");
    std::string nome = opcao(argc, argv, "--nome");${consultas ? `
    std::string consultas = opcao(argc, argv, "--consultas");` : ''}
    if (arquivo.empty() || ${consultas ? '(nome.empty() && consultas.empty())' : 'nome.empty()'}) {
        std::cerr << "uso: busca --arquivo fichas.csv ${consultas ? '(--nome NOME | --consultas nomes.txt)' : '--nome NOME'}\\n";
        return 2;
    }`
    : `    std::string arquivo = "fichas.csv";
    std::string nome = "${NOME_DO_COMECO}";`;
  const abre = (variavel: string, caminho: string) => `    std::ifstream ${variavel}(${caminho});${erros ? `
    if (!${variavel}) {
        std::cerr << "busca: não consegui abrir " << ${caminho} << "\\n";
        return 1;
    }` : ''}`;
  const corpoDaLinha = erros
    ? `        if (p.size() != 4) {
            ignoradas++;
            continue;
        }
        int id, idade;
        try {
            id = std::stoi(p[0]);
            idade = std::stoi(p[3]);
        } catch (const std::exception&) {
            ignoradas++;
            continue;
        }
        tabela.inserir(id, p[1], p[2], idade);`
    : '        tabela.inserir(std::stoi(p.at(0)), p.at(1), p.at(2), std::stoi(p.at(3)));';
  return `#include <chrono>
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

${colecao}
${opcoes ? `
std::string opcao(int argc, char* argv[], const std::string& nome) {
    for (int i = 1; i + 1 < argc; i++)
        if (argv[i] == nome) return argv[i + 1];
    return "";
}
` : ''}
long long microssegundosDesde(std::chrono::steady_clock::time_point inicio) {
    return std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now() - inicio).count();
}

int main(${opcoes ? 'int argc, char* argv[]' : ''}) {
${leArgs}
${abre('f', 'arquivo')}

    auto inicio = std::chrono::steady_clock::now();
    ${tabela ? 'Tabela tabela(1024);' : 'Lista tabela;'}${erros ? `
    int ignoradas = 0;` : ''}
    std::string linha;
    std::getline(f, linha);
    while (std::getline(f, linha)) {
        std::vector<std::string> p = partir(linha);
${corpoDaLinha}
    }
    std::cout << tabela.tamanho() << " fichas carregadas em " << microssegundosDesde(inicio) << " µs\\n";${erros ? `
    if (ignoradas > 0) std::cerr << "busca: " << ignoradas << " linhas ignoradas\\n";` : ''}

    ${consultas ? 'if (!nome.empty()) {' : '{'}
        std::vector<const Ficha*> achadas = tabela.buscar(nome);
        if (achadas.empty()) std::cout << "nenhuma ficha com o nome " << nome << "\\n";
        for (const Ficha* a : achadas)
            std::cout << a->id << " | " << a->nome << " | " << a->unidade << " | " << a->idade << " anos\\n";
    }${consultas ? ` else {
${abre('lista', 'consultas').replace(/^/gm, '    ')}
        auto inicio2 = std::chrono::steady_clock::now();
        int total = 0, achados = 0;
        while (std::getline(lista, linha)) {
            if (linha.empty()) continue;
            total++;
            if (!tabela.buscar(linha).empty()) achados++;
        }
        std::cout << achados << " de " << total << " nomes encontrados em " << microssegundosDesde(inicio2) << " µs\\n";
    }` : ''}
    return 0;
}
`;
}

/* ────────────────────────────────────────────────────────────────────────
   Go
   ──────────────────────────────────────────────────────────────────────── */

function buscaEmGo(etapa: EtapaDoSistema): string {
  const opcoes = desde(etapa, 'opcoes');
  const consultas = desde(etapa, 'leitura');
  const erros = desde(etapa, 'erros');
  const tabela = desde(etapa, 'estrutura');
  const semVazar = desde(etapa, 'vazamentos');
  const colecao = tabela
    ? `func dispersao(s string) uint32 {
	var h uint32 = 5381
	for i := 0; i < len(s); i++ {
		h = h*33 ^ uint32(s[i])
	}
	return h
}

// A tabela de dispersão: cada balde guarda as posições das fichas cujo
// nome cai nele.
type Tabela struct {
	baldes [][]int
	fichas []Ficha
}

func NovaTabela(n int) *Tabela {
	return &Tabela{baldes: make([][]int, n)}
}

func (t *Tabela) Inserir(f Ficha) {
	b := int(dispersao(f.Nome) % uint32(len(t.baldes)))
	t.baldes[b] = append(t.baldes[b], len(t.fichas))
	t.fichas = append(t.fichas, f)
}

func (t *Tabela) Buscar(nome string) []*Ficha {
	var achadas []*Ficha
	for _, p := range t.baldes[dispersao(nome)%uint32(len(t.baldes))] {
		if t.fichas[p].Nome == nome {
			achadas = append(achadas, &t.fichas[p])
		}
	}
	return achadas
}

func (t *Tabela) Tamanho() int { return len(t.fichas) }`
    : `// As fichas, uma atrás da outra: procurar é olhar uma por uma.
type Lista struct {
	fichas []Ficha
}

func (l *Lista) Inserir(f Ficha) { l.fichas = append(l.fichas, f) }

func (l *Lista) Buscar(nome string) []*Ficha {
	var achadas []*Ficha
	for i := range l.fichas {
		if l.fichas[i].Nome == nome {
			achadas = append(achadas, &l.fichas[i])
		}
	}
	return achadas
}

func (l *Lista) Tamanho() int { return len(l.fichas) }`;
  const progresso = semVazar
    ? `// O progresso: a cada mil linhas, um aviso no erro padrão. Ela termina
// quando o canal fecha, e avisa no WaitGroup que terminou.
func mostrarProgresso(lidas <-chan int, feito *sync.WaitGroup) {
	defer feito.Done()
	for n := range lidas {
		fmt.Fprintf(os.Stderr, "busca: %d linhas lidas\\n", n)
	}
}`
    : `// O progresso: a cada mil linhas, um aviso no erro padrão.
func mostrarProgresso(lidas <-chan int) {
	for n := range lidas {
		fmt.Fprintf(os.Stderr, "busca: %d linhas lidas\\n", n)
	}
}`;
  const leArgs = opcoes
    ? `	arquivo := flag.String("arquivo", "", "o arquivo das fichas")
	nome := flag.String("nome", "", "o nome a procurar")${consultas ? `
	consultas := flag.String("consultas", "", "um arquivo com um nome por linha")` : ''}
	flag.Parse()
	if *arquivo == "" || ${consultas ? '(*nome == "" && *consultas == "")' : '*nome == ""'} {
		fmt.Fprintln(os.Stderr, "uso: busca --arquivo fichas.csv ${consultas ? '(--nome NOME | --consultas nomes.txt)' : '--nome NOME'}")
		os.Exit(2)
	}`
    : `	arquivo := "fichas.csv"
	nome := "${NOME_DO_COMECO}"`;
  const ref = (x: string) => (opcoes ? `*${x}` : x);
  const abre = (variavel: string, caminho: string) => (erros
    ? `	${variavel}, err := os.Open(${caminho})
	if err != nil {
		fmt.Fprintln(os.Stderr, "busca: não consegui abrir", ${caminho})
		os.Exit(1)
	}
	defer ${variavel}.Close()`
    : `	${variavel}, err := os.Open(${caminho})
	if err != nil {
		panic(err)
	}
	defer ${variavel}.Close()`);
  const corpoDaLinha = erros
    ? `		p := strings.Split(leitor.Text(), ";")
		if len(p) != 4 {
			ignoradas++
			continue
		}
		id, e1 := strconv.Atoi(p[0])
		idade, e2 := strconv.Atoi(p[3])
		if e1 != nil || e2 != nil {
			ignoradas++
			continue
		}
		tabela.Inserir(Ficha{id, p[1], p[2], idade})`
    : `		p := strings.Split(leitor.Text(), ";")
		id, _ := strconv.Atoi(p[0])
		idade, _ := strconv.Atoi(p[3])
		tabela.Inserir(Ficha{id, p[1], p[2], idade})`;
  const imports = ['bufio', ...(opcoes ? ['flag'] : []), 'fmt', 'os', 'runtime', 'strconv', 'strings', ...(semVazar ? ['sync'] : []), 'time'];
  return `package main

import (
${imports.map(i => `\t"${i}"`).join('\n')}
)

type Ficha struct {
	ID      int
	Nome    string
	Unidade string
	Idade   int
}

${colecao}

${progresso}

func main() {
${leArgs}
${abre('f', ref('arquivo'))}

	progresso := make(chan int)${semVazar ? `
	var feito sync.WaitGroup
	feito.Add(1)
	go mostrarProgresso(progresso, &feito)` : `
	go mostrarProgresso(progresso)`}

	inicio := time.Now()
	tabela := ${tabela ? 'NovaTabela(1024)' : '&Lista{}'}${erros ? `
	ignoradas := 0` : ''}
	leitor := bufio.NewScanner(f)
	leitor.Scan()
	lidas := 0
	for leitor.Scan() {
		lidas++
		if lidas%1000 == 0 {
			progresso <- lidas
		}
${corpoDaLinha}
	}${semVazar ? `
	close(progresso)
	feito.Wait()` : ''}
	fmt.Printf("%d fichas carregadas em %d µs\\n", tabela.Tamanho(), time.Since(inicio).Microseconds())${erros ? `
	if ignoradas > 0 {
		fmt.Fprintf(os.Stderr, "busca: %d linhas ignoradas\\n", ignoradas)
	}` : ''}

	${consultas ? 'if *nome != "" {' : '{'}
		achadas := tabela.Buscar(${ref('nome')})
		if len(achadas) == 0 {
			fmt.Println("nenhuma ficha com o nome", ${ref('nome')})
		}
		for _, a := range achadas {
			fmt.Printf("%d | %s | %s | %d anos\\n", a.ID, a.Nome, a.Unidade, a.Idade)
		}
	}${consultas ? ` else {
${abre('lista', '*consultas').replace(/^/gm, '\t')}
		inicio2 := time.Now()
		total, achados := 0, 0
		lc := bufio.NewScanner(lista)
		for lc.Scan() {
			if lc.Text() == "" {
				continue
			}
			total++
			if len(tabela.Buscar(lc.Text())) > 0 {
				achados++
			}
		}
		fmt.Printf("%d de %d nomes encontrados em %d µs\\n", achados, total, time.Since(inicio2).Microseconds())
	}` : ''}

	runtime.GC()
	var m runtime.MemStats
	runtime.ReadMemStats(&m)
	fmt.Printf("memória em uso: %d KiB, rotinas: %d\\n", m.HeapAlloc/1024, runtime.NumGoroutine())
}
`;
}

/* ────────────────────────────────────────────────────────────────────────
   Rust
   ──────────────────────────────────────────────────────────────────────── */

function buscaEmRust(etapa: EtapaDoSistema): string {
  const opcoes = desde(etapa, 'opcoes');
  const consultas = desde(etapa, 'leitura');
  const erros = desde(etapa, 'erros');
  const tabela = desde(etapa, 'estrutura');
  const semVazar = desde(etapa, 'vazamentos');
  const tipoDoTexto = semVazar ? 'String' : '&\'static str';
  const guardaTexto = (x: string) => (semVazar ? `${x}.to_string()` : `${x}.to_string().leak()`);
  const colecao = tabela
    ? `fn dispersao(texto: &str) -> u32 {
    let mut h: u32 = 5381;
    for b in texto.bytes() {
        h = h.wrapping_mul(33) ^ (b as u32);
    }
    h
}

// A tabela de dispersão: cada balde guarda as posições das fichas cujo
// nome cai nele.
struct Tabela {
    baldes: Vec<Vec<usize>>,
    fichas: Vec<Ficha>,
}

impl Tabela {
    fn nova(baldes: usize) -> Tabela {
        Tabela { baldes: vec![Vec::new(); baldes], fichas: Vec::new() }
    }

    fn inserir(&mut self, ficha: Ficha) {
        let i = dispersao(&ficha.nome) as usize % self.baldes.len();
        self.baldes[i].push(self.fichas.len());
        self.fichas.push(ficha);
    }

    fn buscar(&self, nome: &str) -> Vec<&Ficha> {
        let i = dispersao(nome) as usize % self.baldes.len();
        let mut achadas = Vec::new();
        for &p in &self.baldes[i] {
            if self.fichas[p].nome == nome {
                achadas.push(&self.fichas[p]);
            }
        }
        achadas
    }
}`
    : `// As fichas, uma atrás da outra: procurar é olhar uma por uma.
struct Lista {
    fichas: Vec<Ficha>,
}

impl Lista {
    fn inserir(&mut self, ficha: Ficha) {
        self.fichas.push(ficha);
    }

    fn buscar(&self, nome: &str) -> Vec<&Ficha> {
        let mut achadas = Vec::new();
        for f in &self.fichas {
            if f.nome == nome {
                achadas.push(f);
            }
        }
        achadas
    }
}`;
  const opcao = opcoes ? `
fn opcao(args: &[String], nome: &str) -> Option<String> {
    let mut i = 1;
    while i + 1 < args.len() {
        if args[i] == nome {
            return Some(args[i + 1].clone());
        }
        i += 1;
    }
    None
}
` : '';
  const uso = `uso: busca --arquivo fichas.csv ${consultas ? '(--nome NOME | --consultas nomes.txt)' : '--nome NOME'}`;
  const leArgs = opcoes
    ? `    let args: Vec<String> = env::args().collect();
    let arquivo = opcao(&args, "--arquivo");
    let nome = opcao(&args, "--nome");${consultas ? `
    let consultas = opcao(&args, "--consultas");` : ''}
    let arquivo = match arquivo {
        Some(a) if ${consultas ? 'nome.is_some() || consultas.is_some()' : 'nome.is_some()'} => a,
        _ => {
            eprintln!("${uso}");
            process::exit(2);
        }
    };`
    : `    let arquivo = "fichas.csv";
    let nome = "${NOME_DO_COMECO}";`;
  const le = (variavel: string, caminho: string) => (erros
    ? `    let ${variavel} = match fs::read_to_string(${opcoes ? '&' : ''}${caminho}) {
        Ok(t) => t,
        Err(_) => {
            eprintln!("busca: não consegui abrir {}", ${caminho});
            process::exit(1);
        }
    };`
    : `    let ${variavel} = fs::read_to_string(${opcoes ? '&' : ''}${caminho}).unwrap();`);
  const corpoDaLinha = erros
    ? `        let partes: Vec<&str> = linha.split(';').collect();
        if partes.len() != 4 {
            ignoradas += 1;
            continue;
        }
        let (id, idade) = match (partes[0].parse::<u32>(), partes[3].parse::<u32>()) {
            (Ok(id), Ok(idade)) => (id, idade),
            _ => {
                ignoradas += 1;
                continue;
            }
        };
        tabela.inserir(Ficha { id, nome: ${guardaTexto('partes[1]')}, unidade: ${guardaTexto('partes[2]')}, idade });`
    : `        let partes: Vec<&str> = linha.split(';').collect();
        let id: u32 = partes[0].parse().unwrap();
        let idade: u32 = partes[3].parse().unwrap();
        tabela.inserir(Ficha { id, nome: ${guardaTexto('partes[1]')}, unidade: ${guardaTexto('partes[2]')}, idade });`;
  const usos = [...(opcoes ? ['use std::env;'] : []), 'use std::fs;', ...(opcoes || erros ? ['use std::process;'] : []), 'use std::time::Instant;'];
  const mostrar = (nome: string) => `        let achadas = tabela.buscar(${nome});
        if achadas.is_empty() {
            println!("nenhuma ficha com o nome {}", ${nome});
        }
        for f in achadas {
            println!("{} | {} | {} | {} anos", f.id, f.nome, f.unidade, f.idade);
        }`;
  const busca = consultas
    ? `    if let Some(nome) = nome {
${mostrar('&nome')}
    } else if let Some(consultas) = consultas {
${le('lista', 'consultas').replace(/^/gm, '    ')}
        let inicio = Instant::now();
        let mut total = 0;
        let mut achados = 0;
        for nome in lista.lines() {
            if nome.is_empty() {
                continue;
            }
            total += 1;
            if !tabela.buscar(nome).is_empty() {
                achados += 1;
            }
        }
        println!("{} de {} nomes encontrados em {} µs", achados, total, inicio.elapsed().as_micros());
    }`
    : `    {${opcoes ? `
        let nome = nome.unwrap();` : ''}
${mostrar(opcoes ? '&nome' : 'nome')}
    }`;
  return `${usos.join('\n')}

struct Ficha {
    id: u32,
    nome: ${tipoDoTexto},
    unidade: ${tipoDoTexto},
    idade: u32,
}
${semVazar ? '' : `
// Os textos das fichas são guardados com leak: assim eles vivem até o fim do
// programa, e a ficha não precisa de tempo de vida nenhum.
`}
${colecao}
${opcao}
fn main() {
${leArgs}
${le('texto', 'arquivo')}

    let inicio = Instant::now();
    let mut tabela = ${tabela ? 'Tabela::nova(1024)' : 'Lista { fichas: Vec::new() }'};${erros ? `
    let mut ignoradas = 0;` : ''}
    for linha in texto.lines().skip(1) {
${corpoDaLinha}
    }
    println!("{} fichas carregadas em {} µs", tabela.fichas.len(), inicio.elapsed().as_micros());${erros ? `
    if ignoradas > 0 {
        eprintln!("busca: {} linhas ignoradas", ignoradas);
    }` : ''}

${busca}
}
`;
}

const CARGO_TOML = '[package]\nname = "busca"\nversion = "0.1.0"\nedition = "2021"\n\n[dependencies]\n';
const GO_MOD = 'module busca\n\ngo 1.24\n';

/** A pasta do programa numa etapa: o que o editor abre, sem os dados. */
export function programaDaEtapa(linguagem: LinguagemDoSistema, etapa: EtapaDoSistema): Record<string, string> {
  switch (linguagem) {
    case 'cpp': return { 'busca.cpp': buscaEmCpp(etapa) };
    case 'go': return { 'go.mod': GO_MOD, 'main.go': buscaEmGo(etapa) };
    case 'rust': return { 'Cargo.toml': CARGO_TOML, 'src/main.rs': buscaEmRust(etapa) };
  }
}
