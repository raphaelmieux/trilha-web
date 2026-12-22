/**
 * Os programas com que cada lição da CC-SI004 abre. Cada um carrega o defeito
 * da lição — e o defeito é o que o rustc de verdade faz igual:
 * `referenciasDaCcSi004.test.ts` roda cada modelo no Rust 1.97.0 do CI e
 * confere que o simulador escreve o mesmo.
 *
 * O enunciado mora no próprio arquivo, em comentário, como nas veredas de C e
 * de Go: é onde ele fica à vista enquanto se escreve.
 */

export const MODELO_CARGO = `// Lição 1 — do cargo init ao executável.
//
// Esta pasta ainda não é um pacote do Rust: falta o Cargo.toml.
// 1. Rode cargo init. Ele cria o Cargo.toml e guarda este arquivo.
// 2. Rode cargo build e leia o erro: o rustc recusa antes de rodar.
// 3. Conserte, compile e rode ./target/debug/clube.
//
// A saída esperada é:
// Clube Pioneiros
// 1. Águia
// 2. Falcão
// 3. Gavião
// 4. Tucano
// 4 unidades

fn main() {
    let clube = "Clube Pioneiros";
    let unidades = ["Águia", "Falcão", "Gavião", "Tucano"];
    println!("{}", clube);
    let total = 0;
    for u in unidades {
        total += 1;
        println!("{}. {}", total, u);
    }
    println!("{} unidades", total);
}
`;

export const MODELO_POSSE = `// Lição 2 — posse: transferir e emprestar.
//
// O programa lê os nomes dos inscritos, um por linha, mostra a lista,
// inscreve o diretor e encerra as inscrições. Ele não compila: leia o erro.
//
// O que cada função precisa:
// - mostrar só lê a lista: ela deve EMPRESTAR (&).
// - inscrever muda a lista: ela deve emprestar para mudar (&mut).
// - encerrar é a última a usar a lista: ela pode ficar com ela.
// Sem clone(): copiar a lista inteira esconde o problema em vez de resolvê-lo.
//
// Com a entrada de exemplo, a saída é:
// Inscritos: 3
// - Ana
// - Bia
// - Caio
// Inscritos: 4
// - Ana
// - Bia
// - Caio
// - Diretor Paulo
// Inscrições encerradas com 4 nomes.

use std::io::{self, BufRead};

fn mostrar(lista: Vec<String>) {
    println!("Inscritos: {}", lista.len());
    for nome in lista {
        println!("- {}", nome);
    }
}

fn inscrever(lista: Vec<String>, nome: &str) {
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
    mostrar(lista);
    inscrever(lista, "Diretor Paulo");
    mostrar(lista);
    encerrar(lista);
}
`;

export const ENTRADA_POSSE = 'Ana\nBia\nCaio\n';

export const MODELO_OPTION = `// Lição 3 — Option: o valor que pode não existir.
//
// O programa procura cada nome da entrada entre os membros e diz a unidade.
// Com um nome que não está na lista ele cai: unwrap num None é pânico.
// E nem todo membro tem apelido.
//
// 1. Troque o unwrap de procurar por um match (ou if let) que diga:
//    Zeca: não é membro
// 2. Faça o apelido aparecer só quando existe:
//    Ana (Aninha): Águia
//    Bia: Falcão
// O unwrap da leitura da linha pode ficar; os outros, não.
//
// Com a entrada de exemplo, a saída é:
// Ana (Aninha): Águia
// Bia: Falcão
// Zeca: não é membro
// Caio (Caiozinho): Gavião

use std::io::{self, BufRead};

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
        let m = procurar(&lista, nome).unwrap();
        let apelido = m.apelido.as_ref().unwrap();
        println!("{} ({}): {}", m.nome, apelido, m.unidade);
    }
}
`;

export const ENTRADA_OPTION = 'Ana\nBia\nZeca\nCaio\n';

export const MODELO_RESULT = `// Lição 4 — Result: a operação que pode falhar, e diz por quê.
//
// Cada linha da entrada é "nome;idade". O programa calcula a média das
// idades. Com uma linha escrita errada ele cai.
//
// 1. Faça ler_linha devolver Result<(String, u32), String>: Ok com o nome e a
//    idade, ou Err com a frase do problema.
// 2. Dentro de ler_linha, use o ? para devolver o erro na hora em que ele aparece.
// 3. Em main, some só as linhas boas e escreva as ruins assim:
//    linha 3 ignorada: idade inválida "doze"
//    linha 5 ignorada: falta o ponto e vírgula
//
// Com a entrada de exemplo, a saída é:
// linha 3 ignorada: idade inválida "doze"
// linha 5 ignorada: falta o ponto e vírgula
// 3 membros, média 12.33

use std::io::{self, BufRead};

fn ler_linha(linha: &str) -> (String, u32) {
    let (nome, idade) = linha.split_once(';').unwrap();
    let idade: u32 = idade.trim().parse().unwrap();
    (nome.trim().to_string(), idade)
}

fn main() {
    let mut soma = 0;
    let mut quantos = 0;
    for linha in io::stdin().lock().lines() {
        let linha = linha.unwrap();
        if linha.trim().is_empty() {
            continue;
        }
        let (_nome, idade) = ler_linha(&linha);
        soma += idade;
        quantos += 1;
    }
    println!("{} membros, média {:.2}", quantos, soma as f64 / quantos as f64);
}
`;

export const ENTRADA_RESULT = 'Ana;12\nBia;11\nCaio;doze\nDavi;14\nEva 13\n';

export const MODELO_TRACO = `// Lição 5 — traços: o mesmo comportamento em tipos diferentes.
//
// O traço Resumo diz o que é preciso para aparecer no mural: um resumo de
// uma linha. A função mural aceita qualquer coisa que tenha Resumo.
// Falta o impl, e o programa não compila: leia o erro.
//
// 1. Implemente Resumo para Membro:  Ana, 12 anos
// 2. Implemente Resumo para Unidade: Unidade Águia: 2 membros
// 3. Implemente fmt::Display para Unidade, para o println!("{}", u) funcionar:
//    Águia (2)
//
// A saída esperada é:
// * Ana, 12 anos
// * Bia, 11 anos
// * Unidade Águia: 2 membros
// * Unidade Falcão: 1 membros
// Águia (2)
// Falcão (1)

use std::fmt;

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

export const MODELO_VERIFICADOR = `// Lição 6 — três recusas do verificador de empréstimos.
//
// O cargo build mostra três erros, um em cada função. Cada um é um uso da
// memória que, em C, compilaria — e daria problema só na execução, ou nunca.
//
// Para cada erro:
// 1. leia a mensagem e conserte o código sem tirar o que a função faz;
// 2. explique em EXPLICACAO.md, na seção do erro, por que o Rust recusou.
//
// A saída esperada é:
// Chamada: Ana, Bia, Caio (3 nomes)
// Primeira: Ana, agora são 3
// Maior nome: Falcão Peregrino

fn juntar(nomes: Vec<String>) -> String {
    nomes.join(", ")
}

fn chamada() {
    let nomes = vec![String::from("Ana"), String::from("Bia"), String::from("Caio")];
    let texto = juntar(nomes);
    println!("Chamada: {} ({} nomes)", texto, nomes.len());
}

fn novato() {
    let mut nomes = vec![String::from("Ana"), String::from("Bia")];
    let primeira = &nomes[0];
    nomes.push(String::from("Davi"));
    println!("Primeira: {}, agora são {}", primeira, nomes.len());
}

fn maior<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}

fn mais_comprido() {
    let resultado;
    let primeiro = String::from("Gavião");
    {
        let segundo = String::from("Falcão Peregrino");
        resultado = maior(&primeiro, &segundo);
    }
    println!("Maior nome: {}", resultado);
}

fn main() {
    chamada();
    novato();
    mais_comprido();
}
`;

export const EXPLICACAO_INICIAL = `# Os três erros do verificador

Para cada erro: o que o código tentava fazer, o que o Rust recusou e por quê,
e como você consertou.

## Erro 1 (chamada)


## Erro 2 (novato)


## Erro 3 (mais_comprido)

`;

export const MODELO_LISTA = `// Lição 7 — a lista de chamada da CC-SI001, agora em Rust.
//
// Os comandos são os mesmos de lá, um por linha da entrada:
//   + Ana   inscreve no fim
//   - Ana   tira da lista
//   ? Ana   diz se está ("Ana: esta" ou "Ana: nao esta")
//   =       mostra a lista ("Ana -> Bia -> (fim)", ou "(vazia)")
//
// Em C, cada nó vinha de um malloc e voltava com um free, na hora certa.
// Aqui, cada nó mora numa Box, e quem devolve a memória é o drop.
//
// 1. Escreva inserir, buscar e remover.
// 2. Implemente Drop para No, escrevendo "liberado: Ana" quando o nó sai.
//    Rode e repare QUANDO cada nó é liberado — sem nenhum free no código.
// 3. Compare as duas gestões de memória em COMPARACAO.md.
//
// Com a entrada de exemplo, a saída é:
// Bia: esta
// liberado: Bia
// Bia: nao esta
// Ana -> Caio -> (fim)
// liberado: Ana
// liberado: Caio

use std::io::{self, BufRead};

struct No {
    nome: String,
    proximo: Option<Box<No>>,
}

struct Lista {
    inicio: Option<Box<No>>,
}

impl Lista {
    fn nova() -> Lista {
        Lista { inicio: None }
    }

    fn inserir(&mut self, nome: &str) {
        // ande pelos próximos até o último e pendure o nó novo nele
    }

    fn buscar(&self, nome: &str) -> bool {
        false
    }

    fn remover(&mut self, nome: &str) -> bool {
        false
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

export const ENTRADA_LISTA = '+ Ana\n+ Bia\n+ Caio\n? Bia\n- Bia\n? Bia\n=\n';

export const COMPARACAO_INICIAL = `# A lista de chamada em C e em Rust

## Em C


## Em Rust


## O que muda para quem escreve

`;

export const MEMBROS_CSV = `nome;unidade;idade
Ana;Águia;12
Bia;Falcão;11
Caio;Águia;13
Davi;Tucano;12
Eva;Falcão;treze
Fábio;Falcão;12
Gabi;Águia;11
`;

export const MODELO_PROJETO = `// Lição 8 — a ferramenta clube, pela linha de comando.
//
// Ela lê a lista de membros de um arquivo e responde:
//   cargo run -- membros.csv           um resumo por unidade
//   cargo run -- membros.csv Falcão    só a unidade pedida
//
// Cada linha do arquivo é nome;unidade;idade, e a primeira é o cabeçalho.
// As unidades aparecem na ordem em que surgem no arquivo:
//   Águia: 3 membros, média 12.00
//   Falcão: 2 membros, média 11.50
//   Tucano: 1 membros, média 12.00
// A linha com defeito não derruba a ferramenta — ela avisa no canal de erro:
//   linha 6 ignorada: idade inválida "treze"
//
// E os erros de quem usa também não derrubam:
//   sem arquivo:          uso: clube <arquivo> [unidade]       (código 2)
//   arquivo que não há:   não consegui ler faltando.csv: ...   (código 1)
//   unidade sem ninguém:  nenhum membro na unidade Onça         (código 1)
//
// Escreva o README.md dizendo como rodar e o que cada argumento faz.

use std::env;
use std::fs;

fn main() {
    let args: Vec<String> = env::args().collect();
    let texto = fs::read_to_string(&args[1]).unwrap();
    for linha in texto.lines().skip(1) {
        println!("{}", linha);
    }
}
`;

export const README_INICIAL = `# clube

`;

/**
 * O arquivo de outro clube, que a pessoa não vê: a ferramenta que escreve a
 * lista à mão acerta o membros.csv e erra este. Ele tem uma linha vazia, uma
 * idade escrita por extenso e uma linha sem a idade.
 */
export const OUTRO_CSV = `nome;unidade;idade
Hugo;Tucano;14
Iara;Onça;10

Juca;Tucano;doze
Lia;Tucano;12
Mano;Onça;11
Nina;Lobo;13
Otto;Onça
`;
