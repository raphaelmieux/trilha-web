/**
 * A busca nas fichas do campori em Rust: o programa inteiro da CC-SI005, do
 * jeito que a última lição o deixa — as opções da linha de comando, o
 * arquivo lido, a tabela de dispersão própria e o tempo de cada metade.
 *
 * É também o programa contra o qual o heap e o relógio do simulador de Rust
 * foram medidos (rustHeap.ts, rustExecucao.ts): mudar o que ele pede ao heap
 * muda o que a trava do Valgrind confere.
 */
export const BUSCA_EM_RUST = `use std::env;
use std::fs;
use std::process;
use std::time::Instant;

struct Ficha {
    id: u32,
    nome: String,
    unidade: String,
    idade: u32,
}

// A tabela de dispersão: cada balde guarda as posições das fichas cujo
// nome cai nele.
struct Tabela {
    baldes: Vec<Vec<usize>>,
    fichas: Vec<Ficha>,
}

fn dispersao(texto: &str) -> usize {
    let mut h: u64 = 5381;
    for b in texto.bytes() {
        h = h.wrapping_mul(33) ^ (b as u64);
    }
    h as usize
}

impl Tabela {
    fn nova(baldes: usize) -> Tabela {
        Tabela { baldes: vec![Vec::new(); baldes], fichas: Vec::new() }
    }

    fn inserir(&mut self, ficha: Ficha) {
        let i = dispersao(&ficha.nome) % self.baldes.len();
        self.baldes[i].push(self.fichas.len());
        self.fichas.push(ficha);
    }

    fn buscar(&self, nome: &str) -> Vec<&Ficha> {
        let i = dispersao(nome) % self.baldes.len();
        let mut achadas = Vec::new();
        for &p in &self.baldes[i] {
            if self.fichas[p].nome == nome {
                achadas.push(&self.fichas[p]);
            }
        }
        achadas
    }
}

fn opcao(args: &[String], nome: &str) -> Option<String> {
    let mut i = 0;
    while i + 1 < args.len() {
        if args[i] == nome {
            return Some(args[i + 1].clone());
        }
        i += 1;
    }
    None
}

fn main() {
    let args: Vec<String> = env::args().collect();
    let arquivo = match opcao(&args, "--arquivo") {
        Some(a) => a,
        None => {
            eprintln!("uso: busca --arquivo fichas.csv (--nome NOME | --consultas nomes.txt)");
            process::exit(2);
        }
    };
    let texto = match fs::read_to_string(&arquivo) {
        Ok(t) => t,
        Err(_) => {
            eprintln!("busca: não consegui abrir {}", arquivo);
            process::exit(1);
        }
    };

    let inicio = Instant::now();
    let mut tabela = Tabela::nova(1024);
    let mut ignoradas = 0;
    for linha in texto.lines().skip(1) {
        let partes: Vec<&str> = linha.split(';').collect();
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
        tabela.inserir(Ficha { id, nome: partes[1].to_string(), unidade: partes[2].to_string(), idade });
    }
    let carga = inicio.elapsed().as_micros();
    println!("{} fichas carregadas em {} µs", tabela.fichas.len(), carga);
    if ignoradas > 0 {
        eprintln!("busca: {} linhas ignoradas", ignoradas);
    }

    if let Some(nome) = opcao(&args, "--nome") {
        let achadas = tabela.buscar(&nome);
        if achadas.is_empty() {
            println!("nenhuma ficha com o nome {}", nome);
        }
        for f in achadas {
            println!("{} | {} | {} | {} anos", f.id, f.nome, f.unidade, f.idade);
        }
    } else if let Some(consultas) = opcao(&args, "--consultas") {
        let lista = match fs::read_to_string(&consultas) {
            Ok(t) => t,
            Err(_) => {
                eprintln!("busca: não consegui abrir {}", consultas);
                process::exit(1);
            }
        };
        let inicio = Instant::now();
        let mut total = 0;
        let mut achados = 0;
        for nome in lista.lines() {
            total += 1;
            if !tabela.buscar(nome).is_empty() {
                achados += 1;
            }
        }
        let busca = inicio.elapsed().as_micros();
        println!("{} de {} nomes encontrados em {} µs", achados, total, busca);
    }
}
`;
