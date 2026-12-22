/**
 * As soluções de referência dos laboratórios da CC-SI004. Elas moram fora do
 * teste porque duas travas as usam — a que confere as tarefas pelo motor
 * (`metasDaCcSi004.test.ts`) e a que roda tudo no Rust 1.97.0 de verdade
 * (`referenciasDaCcSi004.test.ts`) — e escritas duas vezes divergiriam no
 * primeiro ajuste. Fora do currículo, também: gabarito no currículo fica a um
 * import de distância da tela.
 */

export const REF_CARGO = `fn main() {
    let clube = "Clube Pioneiros";
    let unidades = ["Águia", "Falcão", "Gavião", "Tucano"];
    println!("{}", clube);
    let mut total = 0;
    for u in unidades {
        total += 1;
        println!("{}. {}", total, u);
    }
    println!("{} unidades", total);
}
`;

export const REF_POSSE = `use std::io::{self, BufRead};

fn mostrar(lista: &[String]) {
    println!("Inscritos: {}", lista.len());
    for nome in lista {
        println!("- {}", nome);
    }
}

fn inscrever(lista: &mut Vec<String>, nome: &str) {
    lista.push(nome.to_string());
}

fn encerrar(lista: Vec<String>) {
    println!("Inscrições encerradas com {} nomes.", lista.len());
}

fn main() {
    let mut lista = Vec::new();
    for linha in io::stdin().lock().lines() {
        let nome = linha.unwrap();
        if !nome.trim().is_empty() {
            lista.push(nome.trim().to_string());
        }
    }
    mostrar(&lista);
    inscrever(&mut lista, "Diretor Paulo");
    mostrar(&lista);
    encerrar(lista);
}
`;

export const REF_OPTION = `use std::io::{self, BufRead};

struct Membro {
    nome: String,
    unidade: String,
    apelido: Option<String>,
}

fn membro(nome: &str, unidade: &str, apelido: Option<&str>) -> Membro {
    Membro {
        nome: nome.to_string(),
        unidade: unidade.to_string(),
        apelido: apelido.map(|a| a.to_string()),
    }
}

fn procurar<'a>(lista: &'a [Membro], nome: &str) -> Option<&'a Membro> {
    lista.iter().find(|m| m.nome == nome)
}

fn main() {
    let lista = vec![
        membro("Ana", "Águia", Some("Aninha")),
        membro("Bia", "Falcão", None),
        membro("Caio", "Gavião", Some("Caiozinho")),
        membro("Davi", "Tucano", None),
    ];
    for linha in io::stdin().lock().lines() {
        let linha = linha.unwrap();
        let nome = linha.trim();
        if nome.is_empty() {
            continue;
        }
        match procurar(&lista, nome) {
            Some(m) => match &m.apelido {
                Some(apelido) => println!("{} ({}): {}", m.nome, apelido, m.unidade),
                None => println!("{}: {}", m.nome, m.unidade),
            },
            None => println!("{}: não é membro", nome),
        }
    }
}
`;

export const REF_RESULT = `use std::io::{self, BufRead};

fn ler_linha(linha: &str) -> Result<(String, u32), String> {
    let (nome, idade) = linha.split_once(';').ok_or(String::from("falta o ponto e vírgula"))?;
    let idade: u32 = idade.trim().parse().map_err(|_| format!("idade inválida \\"{}\\"", idade.trim()))?;
    Ok((nome.trim().to_string(), idade))
}

fn main() {
    let mut soma = 0;
    let mut quantos = 0;
    for (i, linha) in io::stdin().lock().lines().enumerate() {
        let linha = linha.unwrap();
        if linha.trim().is_empty() {
            continue;
        }
        match ler_linha(&linha) {
            Ok((_nome, idade)) => {
                soma += idade;
                quantos += 1;
            }
            Err(e) => println!("linha {} ignorada: {}", i + 1, e),
        }
    }
    println!("{} membros, média {:.2}", quantos, soma as f64 / quantos as f64);
}
`;

export const REF_TRACO = `use std::fmt;

trait Resumo {
    fn resumo(&self) -> String;
}

struct Membro {
    nome: String,
    idade: u32,
}

struct Unidade {
    nome: String,
    membros: Vec<Membro>,
}

impl Resumo for Membro {
    fn resumo(&self) -> String {
        format!("{}, {} anos", self.nome, self.idade)
    }
}

impl Resumo for Unidade {
    fn resumo(&self) -> String {
        format!("Unidade {}: {} membros", self.nome, self.membros.len())
    }
}

impl fmt::Display for Unidade {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{} ({})", self.nome, self.membros.len())
    }
}

fn mural<T: Resumo>(itens: &[T]) {
    for item in itens {
        println!("* {}", item.resumo());
    }
}

fn main() {
    let aguia = Unidade {
        nome: String::from("Águia"),
        membros: vec![
            Membro { nome: String::from("Ana"), idade: 12 },
            Membro { nome: String::from("Bia"), idade: 11 },
        ],
    };
    let falcao = Unidade {
        nome: String::from("Falcão"),
        membros: vec![Membro { nome: String::from("Caio"), idade: 13 }],
    };
    let unidades = vec![aguia, falcao];
    mural(&unidades[0].membros);
    mural(&unidades);
    for u in &unidades {
        println!("{}", u);
    }
}
`;

/**
 * O main de outro clube, que troca o da lição para conferir os impl: quem
 * escreveu o resumo à mão, com os nomes da lição, acerta a lição e erra este.
 */
export const MAIN_VARIANTE_TRACO = `fn main() {
    let tucano = Unidade {
        nome: String::from("Tucano"),
        membros: vec![
            Membro { nome: String::from("Davi"), idade: 14 },
            Membro { nome: String::from("Eva"), idade: 10 },
            Membro { nome: String::from("Fábio"), idade: 12 },
        ],
    };
    let unidades = vec![tucano];
    mural(&unidades[0].membros);
    mural(&unidades);
    for u in &unidades {
        println!("{}", u);
    }
}
`;

export const REF_VERIFICADOR = `fn juntar(nomes: &[String]) -> String {
    nomes.join(", ")
}

fn chamada() {
    let nomes = vec![String::from("Ana"), String::from("Bia"), String::from("Caio")];
    let texto = juntar(&nomes);
    println!("Chamada: {} ({} nomes)", texto, nomes.len());
}

fn novato() {
    let mut nomes = vec![String::from("Ana"), String::from("Bia")];
    let primeira = nomes[0].clone();
    nomes.push(String::from("Davi"));
    println!("Primeira: {}, agora são {}", primeira, nomes.len());
}

fn maior<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn mais_comprido() {
    let primeiro = String::from("Gavião");
    let segundo = String::from("Falcão Peregrino");
    let resultado = maior(&primeiro, &segundo);
    println!("Maior nome: {}", resultado);
}

fn main() {
    chamada();
    novato();
    mais_comprido();
}
`;

export const REF_EXPLICACAO = `# Os três erros do verificador

## Erro 1 (chamada)

O erro foi o E0382. A função juntar recebia o vetor por valor, então a posse dos
nomes passou para ela e o vetor foi movido. Depois disso, nomes.len() usava um
valor que já não era mais de chamada. Em C isso compilaria e leria memória que
outra parte do programa poderia ter liberado. Consertei fazendo juntar emprestar
a lista com &[String], e a posse ficou em chamada.

## Erro 2 (novato)

O erro foi o E0502. A variável primeira guardava um empréstimo de leitura do
vetor, e o push pedia um empréstimo para mudar enquanto o outro ainda era usado.
O push pode mudar o vetor de lugar na memória, e a referência ficaria apontando
para o lugar antigo. Consertei copiando o nome com clone antes do push.

## Erro 3 (mais_comprido)

O erro foi o E0597. O resultado era uma referência para o texto de segundo, mas
segundo deixava de viver no fim do bloco, antes do println. A referência ficaria
pendurada num valor que já foi liberado, como um ponteiro solto em C. Consertei
tirando o bloco, para segundo viver até o fim da função.
`;

export const REF_LISTA = `use std::io::{self, BufRead};

struct No {
    nome: String,
    proximo: Option<Box<No>>,
}

impl Drop for No {
    fn drop(&mut self) {
        println!("liberado: {}", self.nome);
    }
}

struct Lista {
    inicio: Option<Box<No>>,
}

impl Lista {
    fn nova() -> Lista {
        Lista { inicio: None }
    }

    fn inserir(&mut self, nome: &str) {
        let mut atual = &mut self.inicio;
        while let Some(no) = atual {
            atual = &mut no.proximo;
        }
        *atual = Some(Box::new(No { nome: nome.to_string(), proximo: None }));
    }

    fn buscar(&self, nome: &str) -> bool {
        let mut atual = &self.inicio;
        while let Some(no) = atual {
            if no.nome == nome {
                return true;
            }
            atual = &no.proximo;
        }
        false
    }

    fn remover(&mut self, nome: &str) -> bool {
        let mut atual = &mut self.inicio;
        loop {
            match atual {
                None => return false,
                Some(no) if no.nome == nome => {
                    let mut tirado = atual.take().unwrap();
                    *atual = tirado.proximo.take();
                    return true;
                }
                Some(no) => atual = &mut no.proximo,
            }
        }
    }

    fn mostrar(&self) {
        if self.inicio.is_none() {
            println!("(vazia)");
            return;
        }
        let mut atual = &self.inicio;
        let mut texto = String::new();
        while let Some(no) = atual {
            texto.push_str(&no.nome);
            texto.push_str(" -> ");
            atual = &no.proximo;
        }
        texto.push_str("(fim)");
        println!("{}", texto);
    }
}

fn main() {
    let mut lista = Lista::nova();
    for linha in io::stdin().lock().lines() {
        let linha = linha.unwrap();
        let linha = linha.trim();
        if linha.is_empty() {
            continue;
        }
        let (comando, nome) = linha.split_at(1);
        let nome = nome.trim();
        match comando {
            "+" => lista.inserir(nome),
            "?" => {
                if lista.buscar(nome) {
                    println!("{}: esta", nome);
                } else {
                    println!("{}: nao esta", nome);
                }
            }
            "-" => {
                if !lista.remover(nome) {
                    println!("{}: nao esta", nome);
                }
            }
            "=" => lista.mostrar(),
            _ => println!("comando desconhecido: {}", comando),
        }
    }
}
`;

export const REF_COMPARACAO = `# A lista de chamada em C e em Rust

## Em C

Cada nó vinha de um malloc, e quem escrevia o programa tinha de lembrar do free
de cada um, na hora certa: depois de religar a lista ao remover, e no fim para
todos. Esquecer um free deixava memória vazando, e ler um nó depois do free
lia memória devolvida. O compilador aceitava as duas coisas, e só o Valgrind
mostrava o defeito na execução.

## Em Rust

Cada nó mora numa Box, e a lista é dona dos nós. Quando um nó sai da lista no
remover, ninguém mais é dono dele e o drop roda ali mesmo, devolvendo a memória.
No fim do main a lista sai de cena e os nós são liberados em ordem, sem nenhum
free escrito. O verificador recusa usar um nó depois que ele foi tirado.

## O que muda para quem escreve

Em C a responsabilidade é de quem programa, e o erro aparece tarde. Em Rust a
posse diz quem libera cada coisa, e o erro aparece na compilação.
`;

export const REF_PROJETO = `use std::env;
use std::fs;
use std::process;

struct Unidade {
    nome: String,
    idades: Vec<u32>,
}

fn ler_linha(linha: &str) -> Result<(String, String, u32), String> {
    let partes: Vec<&str> = linha.split(';').collect();
    if partes.len() != 3 {
        return Err(String::from("esperava nome;unidade;idade"));
    }
    let idade: u32 = partes[2].trim().parse().map_err(|_| format!("idade inválida \\"{}\\"", partes[2].trim()))?;
    Ok((partes[0].trim().to_string(), partes[1].trim().to_string(), idade))
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        eprintln!("uso: clube <arquivo> [unidade]");
        process::exit(2);
    }
    let texto = match fs::read_to_string(&args[1]) {
        Ok(t) => t,
        Err(e) => {
            eprintln!("não consegui ler {}: {}", args[1], e);
            process::exit(1);
        }
    };
    let mut unidades: Vec<Unidade> = Vec::new();
    for (i, linha) in texto.lines().enumerate().skip(1) {
        if linha.trim().is_empty() {
            continue;
        }
        match ler_linha(linha) {
            Ok((_nome, unidade, idade)) => match unidades.iter_mut().find(|u| u.nome == unidade) {
                Some(u) => u.idades.push(idade),
                None => unidades.push(Unidade { nome: unidade, idades: vec![idade] }),
            },
            Err(e) => eprintln!("linha {} ignorada: {}", i + 1, e),
        }
    }
    let filtro = args.get(2);
    let mut achou = false;
    for u in &unidades {
        if let Some(f) = filtro {
            if &u.nome != f {
                continue;
            }
        }
        achou = true;
        let soma: u32 = u.idades.iter().sum();
        let media = soma as f64 / u.idades.len() as f64;
        println!("{}: {} membros, média {:.2}", u.nome, u.idades.len(), media);
    }
    if !achou {
        if let Some(f) = filtro {
            eprintln!("nenhum membro na unidade {}", f);
            process::exit(1);
        }
    }
}
`;

export const REF_README = `# clube

Uma ferramenta de linha de comando que lê a lista de membros do clube e mostra
quantos membros cada unidade tem e a média das idades.

## Como rodar

    cargo run -- membros.csv

mostra um resumo de cada unidade, na ordem em que aparecem no arquivo.

    cargo run -- membros.csv Falcão

mostra só a unidade Falcão.

## O arquivo

Cada linha é nome;unidade;idade, e a primeira linha é o cabeçalho. Uma linha
com defeito é ignorada com um aviso, e o resto continua.

## Erros

Sem o arquivo, a ferramenta mostra como usar e sai com o código 2. Um arquivo
que não existe ou uma unidade sem ninguém saem com o código 1.
`;
