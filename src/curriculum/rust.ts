/*
 * A vereda CC-SI004 Rust.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC-SI001 C. O Rust é compilado como o C e vira um
 * executável como o C, e a vereda inteira é sobre a diferença: os erros de
 * memória que lá apareciam rodando — o free esquecido, o ponteiro que aponta
 * para o que já foi devolvido, o vetor que muda de lugar debaixo de quem o
 * lia — aqui são recusados pelo compilador, antes de o programa existir.
 *
 * ── O exemplo é a cantina, e não o clube ─────────────────────────────────
 * Os oito laboratórios constroem coisas do clube. A teoria fala da cantina,
 * pela regra que as outras veredas seguem: o exemplo nunca é o exercício.
 * Cada exemplo roda no simulador e no Rust 1.97.0 de verdade
 * (`exemplosDeRust.test.ts`), e o quadro ao lado mostra o terminal do cargo.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A dos laboratórios: o cargo e o imutável; posse e empréstimo (2 e 4.1); o
 * Option (2 e 4.2); o Result (2 e 4.3); os traços (4.4); o verificador e o
 * tempo de vida (2, 3 e 4.5); a lista de chamada com Box e Drop (5); e o
 * projeto de linha de comando (6).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_RUST } from './questoesDeRust';

const CAPITULOS: { id: string; topicos: TopicoDeVereda[] }[] = [
  {
    id: 'cargo',
    topicos: [
      {
        id: 'cargo-run',
        titulo: 'O Rust e o cargo',
        resumo: 'Compilado como o C, e com o cargo cuidando do pacote.',
        explicacao: [
          'O Rust é **compilado**, como o C da CC-SI001: o programa inteiro é traduzido antes de rodar, e o que sai é um executável.',
          'Quem cuida disso é o **cargo**. A pasta do programa é um **pacote**, e o arquivo `Cargo.toml` diz o nome dele. O código mora em `src/main.rs`. O `cargo init` cria o `Cargo.toml` uma vez, e o `cargo run` compila e roda.',
          'O executável fica em `target/debug/cantina`. Ele roda sozinho, sem o cargo: é só chamar `./target/debug/cantina`.',
        ],
        exemplo: `fn main() {
    println!("Cantina aberta!");
    let pastel = 6;
    println!("Pastel hoje: {} reais", pastel);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
Cantina aberta!
Pastel hoje: 6 reais`,
        marcas: ['cargo', 'Cargo.toml', 'src/main.rs', 'cargo run', 'println!'],
      },
      {
        id: 'imutavel',
        titulo: 'O que não muda, a menos que se diga',
        resumo: 'O let cria uma variável que não muda; o let mut, uma que muda.',
        explicacao: [
          'Em Rust, `let preco = 6;` cria uma variável que **não muda**. Para mudar, é preciso dizer antes: `let mut preco = 6;`.',
          'Parece chato, e é de propósito. Quem lê o programa sabe, só de olhar o `let`, quais valores podem mudar e quais não. E o compilador cobra: mudar o que não tem `mut` é o erro E0384, e nenhuma linha roda.',
          'Repare que o erro ainda sugere o conserto: "consider making this binding mutable". O rustc escreve mensagens longas, e vale lê-las inteiras.',
        ],
        exemplo: `fn main() {
    let vendidos = 0;
    for _ in 0..3 {
        vendidos += 1;
    }
    println!("{} pastéis", vendidos);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
error[E0384]: cannot assign twice to immutable variable \`vendidos\`
 --> src/main.rs:4:9
  |
2 |     let vendidos = 0;
  |         -------- first assignment to \`vendidos\`
3 |     for _ in 0..3 {
4 |         vendidos += 1;
  |         ^^^^^^^^^^^^^ cannot assign twice to immutable variable
  |
help: consider making this binding mutable
  |
2 |     let mut vendidos = 0;
  |         +++

For more information about this error, try \`rustc --explain E0384\`.
error: could not compile \`cantina\` (bin "cantina") due to 1 previous error`,
        marcas: ['let', 'let mut', 'E0384', 'imutável'],
      },
      {
        id: 'cargo-check',
        titulo: 'O cargo check e o executável velho',
        resumo: 'Conferir sem gerar nada, e lembrar que o executável é de quando foi compilado.',
        explicacao: [
          'O `cargo check` faz tudo o que o compilador faz — inclusive o verificador de empréstimos — e para antes de gerar o executável. É o jeito mais rápido de saber se o programa compila.',
          'O `cargo build` gera o executável, e o `./target/debug/cantina` roda **esse** executável, e não o código do editor. Mudou o código e rodou sem compilar? Roda a versão de antes. O `cargo run` compila o que mudou antes de rodar, e por isso não cai nessa.',
          'Um build sem mudança nenhuma não compila de novo: o cargo só repete os avisos que já tinha dado e escreve o Finished.',
        ],
        exemplo: `fn main() {
    let lanche = "misto";
    let preco = 8;
    println!("Hoje tem {}", lanche);
}`,
        exemploComo: 'rust',
        exemploPedidos: ['cargo check'],
        exemploSaida: `$ cargo check
    Checking cantina v0.1.0 (/home/desbravador/cantina)
warning: unused variable: \`preco\`
 --> src/main.rs:3:9
  |
3 |     let preco = 8;
  |         ^^^^^ help: if this is intentional, prefix it with an underscore: \`_preco\`
  |
  = note: \`#[warn(unused_variables)]\` (part of \`#[warn(unused)]\`) on by default

warning: \`cantina\` (bin "cantina") generated 1 warning (run \`cargo fix --bin "cantina" -p cantina\` to apply 1 suggestion)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s`,
        marcas: ['cargo check', 'cargo build', 'target/debug', 'aviso'],
      },
    ],
  },
  {
    id: 'posse',
    topicos: [
      {
        id: 'posse',
        titulo: 'Cada valor tem um dono',
        resumo: 'A posse: quem é dono libera, e entregar o valor é mudar o dono.',
        explicacao: [
          '**Posse** é a regra central do Rust: cada valor tem **um dono**, que é a variável que o guarda. Quando o dono sai de cena — no fim do bloco —, o valor é liberado. É o free do C acontecendo sozinho, na hora certa.',
          'Entregar o valor para uma função, ou para outra variável, **move** a posse. Depois do movimento, a variável antiga não tem mais nada, e usá-la é o erro E0382, "use of moved value".',
          'Números pequenos, como `i32` e `f64`, são copiados em vez de movidos: copiar um número custa nada. Um `String` ou um `Vec` moram na memória do heap, e esses se movem.',
        ],
        exemplo: `fn anunciar(lanche: String) {
    println!("Saindo: {}", lanche);
}

fn main() {
    let lanche = String::from("pastel");
    anunciar(lanche);
    println!("Acabou o {}", lanche);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
error[E0382]: borrow of moved value: \`lanche\`
 --> src/main.rs:8:29
  |
6 |     let lanche = String::from("pastel");
  |         ------ move occurs because \`lanche\` has type \`String\`, which does not implement the \`Copy\` trait
7 |     anunciar(lanche);
  |              ------ value moved here
8 |     println!("Acabou o {}", lanche);
  |                             ^^^^^^ value borrowed here after move
  |
note: consider changing this parameter type in function \`anunciar\` to borrow instead if owning the value isn't necessary
 --> src/main.rs:1:21
  |
1 | fn anunciar(lanche: String) {
  |    --------         ^^^^^^ this parameter takes ownership of the value
  |    |
  |    in this function
help: consider cloning the value if the performance cost is acceptable
  |
7 |     anunciar(lanche.clone());
  |                    ++++++++

For more information about this error, try \`rustc --explain E0382\`.
error: could not compile \`cantina\` (bin "cantina") due to 1 previous error`,
        marcas: ['posse', 'mover', 'E0382', 'drop', 'String'],
      },
      {
        id: 'emprestar',
        titulo: 'Emprestar em vez de entregar',
        resumo: 'O & empresta o valor para ler, e o dono continua sendo o mesmo.',
        explicacao: [
          '**Empréstimo** é usar um valor sem ficar com ele. Escreve-se com `&`: a função recebe `&String` (ou `&str`) e a chamada passa `&lanche`. A posse fica com quem já tinha.',
          'Um empréstimo é uma **referência**: em C seria um ponteiro, mas com uma garantia que o C não dá — ela nunca aponta para algo que já foi liberado.',
          'Pode haver quantos empréstimos de leitura se quiser ao mesmo tempo: ler junto não estraga nada.',
        ],
        exemplo: `fn anunciar(lanche: &str) {
    println!("Saindo: {}", lanche);
}

fn main() {
    let lanche = String::from("pastel");
    anunciar(&lanche);
    anunciar(&lanche);
    println!("Ainda é meu: {}", lanche);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
Saindo: pastel
Saindo: pastel
Ainda é meu: pastel`,
        marcas: ['empréstimo', '&', 'referência', '&str'],
      },
      {
        id: 'emprestar-para-mudar',
        titulo: 'Emprestar para mudar',
        resumo: 'O &mut empresta com licença de mudar, um de cada vez.',
        explicacao: [
          'Para a função mudar o valor, o empréstimo é `&mut`: `fn repor(estoque: &mut Vec<String>)` e a chamada `repor(&mut estoque)`. A variável do dono precisa ter `mut`.',
          'A regra do verificador é curta: **vários empréstimos de leitura, ou um só para mudar** — nunca os dois ao mesmo tempo. É o que impede alguém de ler uma lista no instante em que outro a está mudando.',
          'Entregar a posse continua existindo, e é o certo quando quem recebe é o último a usar o valor.',
        ],
        exemplo: `fn repor(estoque: &mut Vec<String>) {
    estoque.push(String::from("suco"));
}

fn main() {
    let mut estoque = vec![String::from("pastel")];
    repor(&mut estoque);
    println!("{} itens: {:?}", estoque.len(), estoque);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
2 itens: ["pastel", "suco"]`,
        marcas: ['&mut', 'empréstimo mutável', 'Vec', 'push'],
      },
    ],
  },
  {
    id: 'option',
    topicos: [
      {
        id: 'option',
        titulo: 'O valor que pode não existir',
        resumo: 'O Option: Some com o valor, ou None — e nada de ponteiro nulo.',
        explicacao: [
          'Em C, "não achei" costumava ser um ponteiro `NULL`, e esquecer de conferir derrubava o programa. Rust não tem nulo. O que pode faltar é um **Option**: `Some(valor)` quando existe, `None` quando não.',
          'O tipo diz que pode faltar, e o compilador não deixa usar o valor sem antes perguntar qual dos dois é. O jeito mais claro de perguntar é o `match`, com um braço para cada caso.',
          'Muita coisa da biblioteca devolve Option: o `find` de uma lista, o `get` de um vetor, o `first`.',
        ],
        exemplo: `fn preco(lanche: &str) -> Option<u32> {
    match lanche {
        "pastel" => Some(6),
        "suco" => Some(4),
        _ => None,
    }
}

fn main() {
    for pedido in ["pastel", "pizza"] {
        match preco(pedido) {
            Some(p) => println!("{}: {} reais", pedido, p),
            None => println!("{}: não tem hoje", pedido),
        }
    }
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
pastel: 6 reais
pizza: não tem hoje`,
        marcas: ['Option', 'Some', 'None', 'match', 'nulo'],
      },
      {
        id: 'unwrap',
        titulo: 'O unwrap que cai',
        resumo: 'O unwrap pega o valor e entra em pânico se não houver nada.',
        explicacao: [
          'O `unwrap()` é o atalho: devolve o valor de dentro do `Some`, e com `None` entra em **pânico** — o programa para, escreve a mensagem e sai com o código 101.',
          'O pânico é melhor que o defeito silencioso do C, porque diz onde foi. Mas continua sendo o programa caindo na frente de quem usa. Cada `unwrap` é uma aposta de que o valor sempre vai estar lá.',
          'Quando faltar é normal — um nome que não está na lista —, o certo é tratar o `None`, e não apostar.',
        ],
        exemplo: `fn main() {
    let cardapio = vec!["pastel", "suco"];
    let terceiro = cardapio.get(2);
    println!("Terceiro item: {}", terceiro.unwrap());
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`

thread 'main' (4417) panicked at src/main.rs:4:44:
called \`Option::unwrap()\` on a \`None\` value
note: run with \`RUST_BACKTRACE=1\` environment variable to display a backtrace`,
        marcas: ['unwrap', 'pânico', 'panic', '101'],
      },
      {
        id: 'if-let',
        titulo: 'O if let e o valor de reserva',
        resumo: 'Quando só um dos casos importa, e quando há um valor para usar na falta.',
        explicacao: [
          'O `if let Some(x) = opcao { ... }` é o `match` com um braço só: roda o bloco quando há valor, e não faz nada quando não há.',
          'O `unwrap_or(reserva)` devolve o valor de dentro, ou a reserva quando é `None` — sem pânico nenhum.',
          'Um campo também pode ser Option: num lanche, a `observacao` pode existir ou não, e o tipo diz isso.',
        ],
        exemplo: `struct Pedido {
    lanche: String,
    observacao: Option<String>,
}

fn main() {
    let pedidos = vec![
        Pedido { lanche: String::from("pastel"), observacao: Some(String::from("sem cebola")) },
        Pedido { lanche: String::from("suco"), observacao: None },
    ];
    for p in &pedidos {
        if let Some(obs) = &p.observacao {
            println!("{} ({})", p.lanche, obs);
        } else {
            println!("{}", p.lanche);
        }
    }
    let mesa: Option<u32> = None;
    println!("Mesa {}", mesa.unwrap_or(0));
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
pastel (sem cebola)
suco
Mesa 0`,
        marcas: ['if let', 'unwrap_or', 'Option em campo'],
      },
    ],
  },
  {
    id: 'result',
    topicos: [
      {
        id: 'result',
        titulo: 'A operação que pode falhar',
        resumo: 'O Result: Ok com o valor, ou Err com o motivo.',
        explicacao: [
          'Um **Result** é o Option que diz por quê: `Ok(valor)` quando deu certo, `Err(motivo)` quando não. Ler um número de um texto pode falhar, e o `parse` devolve um Result.',
          'Como no Option, o compilador não deixa usar o valor sem perguntar antes. O `match` trata os dois casos, e o programa segue com a linha ruim avisada em vez de cair.',
          'Em C, o erro era um valor especial que a função devolvia — e que ninguém era obrigado a olhar. Aqui o tipo obriga.',
        ],
        exemplo: `fn main() {
    for texto in ["12", "doze"] {
        match texto.parse::<u32>() {
            Ok(n) => println!("{} pastéis", n),
            Err(e) => println!("\\"{}\\" não é número: {}", texto, e),
        }
    }
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
12 pastéis
"doze" não é número: invalid digit found in string`,
        marcas: ['Result', 'Ok', 'Err', 'parse'],
      },
      {
        id: 'interrogacao',
        titulo: 'O ? passa o erro adiante',
        resumo: 'Numa função que devolve Result, o ? devolve o erro na hora.',
        explicacao: [
          'Dentro de uma função que devolve Result, o `?` depois de uma operação faz o trabalho de um `match` inteiro: se for `Ok`, segue com o valor; se for `Err`, a função devolve esse erro ali mesmo.',
          'O tipo do erro precisa combinar com o da função. O `map_err` troca a mensagem antes do `?`, e o `ok_or` transforma um Option em Result.',
          'Quem decide o que fazer com o erro passa a ser quem chama — que é quem sabe se é para avisar, tentar de novo ou desistir.',
        ],
        exemplo: `fn ler_pedido(linha: &str) -> Result<(String, u32), String> {
    let (lanche, qtd) = linha.split_once(':').ok_or(String::from("falta o dois-pontos"))?;
    let qtd: u32 = qtd.trim().parse().map_err(|_| format!("quantidade inválida: {}", qtd.trim()))?;
    Ok((lanche.to_string(), qtd))
}

fn main() {
    for linha in ["pastel: 3", "suco 2", "coxinha: muitas"] {
        match ler_pedido(linha) {
            Ok((l, q)) => println!("{} x {}", q, l),
            Err(e) => println!("pedido ignorado: {}", e),
        }
    }
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
3 x pastel
pedido ignorado: falta o dois-pontos
pedido ignorado: quantidade inválida: muitas`,
        marcas: ['?', 'map_err', 'ok_or', 'propagar o erro'],
      },
      {
        id: 'unwrap-no-result',
        titulo: 'O unwrap no Result também cai',
        resumo: 'O pânico diz qual foi o erro, mas o programa para do mesmo jeito.',
        explicacao: [
          'O `unwrap()` de um Result devolve o valor do `Ok` e entra em pânico com o `Err` — e a mensagem traz o erro de dentro, como `ParseIntError { kind: InvalidDigit }`.',
          'É útil num teste rápido. Num programa que alguém usa, uma linha mal escrita no arquivo não pode derrubar tudo: as linhas boas que vinham depois nunca seriam lidas.',
        ],
        exemplo: `fn main() {
    let quantidades = ["3", "2", "x"];
    let mut total = 0;
    for q in quantidades {
        let n: u32 = q.parse().unwrap();
        total += n;
    }
    println!("{} pastéis", total);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`

thread 'main' (4417) panicked at src/main.rs:5:32:
called \`Result::unwrap()\` on an \`Err\` value: ParseIntError { kind: InvalidDigit }
note: run with \`RUST_BACKTRACE=1\` environment variable to display a backtrace`,
        marcas: ['unwrap', 'Result', 'pânico', 'ParseIntError'],
      },
    ],
  },
  {
    id: 'tracos',
    topicos: [
      {
        id: 'struct-impl',
        titulo: 'Tipos próprios e seus métodos',
        resumo: 'A struct junta os dados, e o impl dá a ela o que ela sabe fazer.',
        explicacao: [
          'Uma `struct` junta dados que andam juntos, como no C: um lanche tem nome e preço. Diferente do C, ela pode ter **métodos**, escritos num bloco `impl`.',
          'O método recebe `&self` para ler o próprio valor, ou `&mut self` para mudar. São as mesmas regras de empréstimo de antes, aplicadas ao próprio objeto.',
          'Uma função dentro do `impl` sem `self`, como `Lanche::novo(...)`, é a forma de criar o valor.',
        ],
        exemplo: `struct Lanche {
    nome: String,
    preco: u32,
}

impl Lanche {
    fn novo(nome: &str, preco: u32) -> Lanche {
        Lanche { nome: nome.to_string(), preco }
    }

    fn com_desconto(&self) -> u32 {
        self.preco - 1
    }
}

fn main() {
    let l = Lanche::novo("pastel", 6);
    println!("{}: de {} por {}", l.nome, l.preco, l.com_desconto());
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
pastel: de 6 por 5`,
        marcas: ['struct', 'impl', 'self', 'método'],
      },
      {
        id: 'traco',
        titulo: 'O traço: o mesmo comportamento em tipos diferentes',
        resumo: 'O trait diz o que um tipo precisa saber fazer, e o impl ... for diz que ele sabe.',
        explicacao: [
          'Um **traço** (`trait`) é uma lista do que um tipo precisa saber fazer. `trait Etiqueta { fn etiqueta(&self) -> String; }` diz: quem tem Etiqueta sabe escrever uma etiqueta.',
          '`impl Etiqueta for Lanche { ... }` dá o traço ao tipo Lanche, com o corpo do método. Outro tipo, como Bebida, pode ter a mesma Etiqueta com outro corpo.',
          'É parecido com a interface de outras linguagens, e serve para a mesma coisa: escrever uma função que funciona com qualquer tipo que saiba fazer aquilo.',
        ],
        exemplo: `trait Etiqueta {
    fn etiqueta(&self) -> String;
}

struct Lanche {
    nome: String,
    preco: u32,
}

struct Bebida {
    nome: String,
    ml: u32,
}

impl Etiqueta for Lanche {
    fn etiqueta(&self) -> String {
        format!("{} - {} reais", self.nome, self.preco)
    }
}

impl Etiqueta for Bebida {
    fn etiqueta(&self) -> String {
        format!("{} ({} ml)", self.nome, self.ml)
    }
}

fn main() {
    let l = Lanche { nome: String::from("pastel"), preco: 6 };
    let b = Bebida { nome: String::from("suco"), ml: 300 };
    println!("{}", l.etiqueta());
    println!("{}", b.etiqueta());
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
pastel - 6 reais
suco (300 ml)`,
        marcas: ['trait', 'traço', 'impl for'],
      },
      {
        id: 'generico',
        titulo: 'Uma função para qualquer tipo com o traço',
        resumo: 'O T: Etiqueta diz que a função aceita qualquer T que tenha o traço.',
        explicacao: [
          '`fn imprimir<T: Etiqueta>(itens: &[T])` aceita uma lista de qualquer tipo T, **desde que** T tenha o traço Etiqueta. Esse "desde que" é o **limite** do genérico.',
          'Chamar com um tipo sem o traço é o erro E0277, "the trait bound is not satisfied", e o rustc aponta três coisas: o argumento, o tipo sem o `impl` e o limite que pediu.',
        ],
        exemplo: `trait Etiqueta {
    fn etiqueta(&self) -> String;
}

struct Lanche {
    nome: String,
}

struct Mesa {
    numero: u32,
}

impl Etiqueta for Lanche {
    fn etiqueta(&self) -> String {
        format!("[{}]", self.nome)
    }
}

fn imprimir<T: Etiqueta>(itens: &[T]) {
    for item in itens {
        println!("{}", item.etiqueta());
    }
}

fn main() {
    let lanches = vec![Lanche { nome: String::from("pastel") }];
    let mesas = vec![Mesa { numero: 3 }];
    imprimir(&lanches);
    imprimir(&mesas);
}`,
        exemploComo: 'rust',
        exemploPedidos: ['cargo check'],
        exemploSaida: `$ cargo check
    Checking cantina v0.1.0 (/home/desbravador/cantina)
error[E0277]: the trait bound \`Mesa: Etiqueta\` is not satisfied
  --> src/main.rs:29:14
   |
29 |     imprimir(&mesas);
   |     -------- ^^^^^^ unsatisfied trait bound
   |     |
   |     required by a bound introduced by this call
   |
help: the trait \`Etiqueta\` is not implemented for \`Mesa\`
  --> src/main.rs:9:1
   |
 9 | struct Mesa {
   | ^^^^^^^^^^^
help: the trait \`Etiqueta\` is implemented for \`Lanche\`
  --> src/main.rs:13:1
   |
13 | impl Etiqueta for Lanche {
   | ^^^^^^^^^^^^^^^^^^^^^^^^
note: required by a bound in \`imprimir\`
  --> src/main.rs:19:16
   |
19 | fn imprimir<T: Etiqueta>(itens: &[T]) {
   |                ^^^^^^^^ required by this bound in \`imprimir\`

For more information about this error, try \`rustc --explain E0277\`.
error: could not compile \`cantina\` (bin "cantina") due to 1 previous error`,
        marcas: ['genérico', 'limite', 'E0277', 'T: Traço'],
      },
      {
        id: 'display',
        titulo: 'O traço da biblioteca: Display',
        resumo: 'Implementar fmt::Display faz o tipo aparecer num println!("{}").',
        explicacao: [
          'Os traços da biblioteca funcionam igual. O `println!("{}", x)` pede que x tenha o traço `fmt::Display`. Um tipo próprio não tem, até alguém escrever o `impl`.',
          'O método é `fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result`, e dentro dele `write!(f, ...)` escreve como o tipo deve aparecer.',
        ],
        exemplo: `use std::fmt;

struct Lanche {
    nome: String,
    preco: u32,
}

impl fmt::Display for Lanche {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        write!(f, "{} por {} reais", self.nome, self.preco)
    }
}

fn main() {
    let l = Lanche { nome: String::from("pastel"), preco: 6 };
    println!("Hoje: {}", l);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
Hoje: pastel por 6 reais`,
        marcas: ['Display', 'fmt', 'write!'],
      },
    ],
  },
  {
    id: 'verificador',
    topicos: [
      {
        id: 'verificador',
        titulo: 'O verificador de empréstimos',
        resumo: 'A parte do compilador que confere posse e empréstimos antes de o programa rodar.',
        explicacao: [
          'O **verificador de empréstimos** é a parte do compilador que confere, para cada linha, quem é dono de cada valor e quem o pegou emprestado. Ele roda no `cargo check` e no `cargo build`, e não durante a execução.',
          'No exemplo, `primeiro` é um empréstimo de leitura do vetor, e o `push` pede um empréstimo para mudar enquanto o primeiro ainda vai ser usado. O push pode mudar o vetor de lugar na memória, e a referência ficaria apontando para o lugar antigo. O rustc recusa com o E0502.',
          'Em C, esse mesmo programa compilaria. O defeito apareceria às vezes, rodando — ou nunca, até o dia em que aparecesse.',
        ],
        exemplo: `fn main() {
    let mut fila = vec![String::from("Ana"), String::from("Bia")];
    let primeiro = &fila[0];
    fila.push(String::from("Caio"));
    println!("Primeiro da fila: {}", primeiro);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
error[E0502]: cannot borrow \`fila\` as mutable because it is also borrowed as immutable
 --> src/main.rs:4:5
  |
3 |     let primeiro = &fila[0];
  |                     ---- immutable borrow occurs here
4 |     fila.push(String::from("Caio"));
  |     ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ mutable borrow occurs here
5 |     println!("Primeiro da fila: {}", primeiro);
  |                                      -------- immutable borrow later used here

For more information about this error, try \`rustc --explain E0502\`.
error: could not compile \`cantina\` (bin "cantina") due to 1 previous error`,
        marcas: ['verificador de empréstimos', 'borrow checker', 'E0502'],
      },
      {
        id: 'tempo-de-vida',
        titulo: 'Até onde o valor vive',
        resumo: 'O tempo de vida: a referência não pode durar mais que o valor.',
        explicacao: [
          'O **tempo de vida** de um valor é o trecho do programa em que ele existe — do `let` até o fim do bloco. Uma referência não pode durar mais que o valor a que se refere.',
          'No exemplo, `texto` aponta para `sabor`, que morre no fim do bloco de dentro, antes do `println`. É o ponteiro solto do C. O rustc recusa com o E0597, "does not live long enough", e aponta onde o valor morre.',
          'Quando uma função devolve uma referência, às vezes é preciso dizer de qual parâmetro ela vem, com uma marca como `\'a`: `fn maior<\'a>(x: &\'a str, y: &\'a str) -> &\'a str`. A marca não muda quanto ninguém vive; ela só conta ao compilador o que o código já faz.',
        ],
        exemplo: `fn main() {
    let texto;
    {
        let sabor = String::from("pastel de queijo");
        texto = &sabor;
    }
    println!("Pedido: {}", texto);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
error[E0597]: \`sabor\` does not live long enough
 --> src/main.rs:5:17
  |
4 |         let sabor = String::from("pastel de queijo");
  |             ----- binding \`sabor\` declared here
5 |         texto = &sabor;
  |                 ^^^^^^ borrowed value does not live long enough
6 |     }
  |     - \`sabor\` dropped here while still borrowed
7 |     println!("Pedido: {}", texto);
  |                            ----- borrow later used here

For more information about this error, try \`rustc --explain E0597\`.
error: could not compile \`cantina\` (bin "cantina") due to 1 previous error`,
        marcas: ['tempo de vida', 'lifetime', "'a", 'E0597'],
      },
      {
        id: 'o-que-o-c-deixava',
        titulo: 'O que o C deixava passar',
        resumo: 'Os erros que em C só apareciam rodando, e que aqui não compilam.',
        explicacao: [
          'Na CC-SI001, o Valgrind achava os defeitos **rodando** o programa: ler um bloco depois do free, devolver o mesmo bloco duas vezes, esquecer de devolver. Só achava o que acontecia naquela execução, com aquela entrada.',
          'O Rust troca isso por regras que o compilador confere **antes**: cada valor tem um dono, que o libera uma vez só (nada de free duplo nem de vazamento comum); a referência não vive mais que o valor (nada de ponteiro solto); e ler e mudar ao mesmo tempo não pode (nada de lista mudando debaixo de quem lê).',
          'O preço é aprender as regras e ler as recusas. A troca é que o erro aparece para quem escreve, na hora, e não para quem usa, um dia qualquer.',
        ],
        marcas: ['compilação', 'execução', 'free', 'Valgrind', 'segurança de memória'],
      },
    ],
  },
  {
    id: 'lista',
    topicos: [
      {
        id: 'box',
        titulo: 'A Box: um valor no heap com um dono',
        resumo: 'O Box::new põe o valor no heap, e o dono da Box é dono dele.',
        explicacao: [
          'Em C, o `malloc` pedia um pedaço do heap e devolvia um ponteiro. Em Rust, `Box::new(valor)` põe o valor no heap — e a Box tem **dono**, como qualquer outro valor.',
          'Quando o dono da Box sai de cena, a memória do heap volta sozinha. Não há free para lembrar, nem para escrever duas vezes.',
          'Uma lista encadeada precisa de Box porque cada nó guarda o próximo, e um tipo não pode conter a si mesmo direto: ele teria tamanho infinito. Com `Option<Box<No>>`, cada nó guarda uma Box — de tamanho fixo — ou None no fim.',
        ],
        exemplo: `struct No {
    lanche: String,
    proximo: Option<Box<No>>,
}

fn main() {
    let fila = No {
        lanche: String::from("pastel"),
        proximo: Some(Box::new(No { lanche: String::from("suco"), proximo: None })),
    };
    let mut atual = Some(&fila);
    while let Some(no) = atual {
        println!("{}", no.lanche);
        atual = no.proximo.as_deref();
    }
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
pastel
suco`,
        marcas: ['Box', 'heap', 'Option<Box<No>>', 'lista encadeada'],
      },
      {
        id: 'drop',
        titulo: 'O Drop: o free que acontece sozinho',
        resumo: 'O drop roda quando o dono sai de cena, e dá para ver quando.',
        explicacao: [
          'Quando um valor é liberado, o Rust chama o **drop** dele. Para a maior parte dos tipos não há nada a escrever. Mas dá para implementar o traço `Drop` e ver o momento exato.',
          'No exemplo, o pedido de dentro do bloco é liberado no fim do bloco; o `drop(p)` libera na hora em que é chamado; e o último sai no fim do main. Cada um uma vez só.',
          'Na lista, tirar um nó com `take()` deixa o nó sem dono, e o drop dele roda ali mesmo — que é o free do C escrito pelo compilador.',
        ],
        exemplo: `struct Pedido {
    lanche: String,
}

impl Drop for Pedido {
    fn drop(&mut self) {
        println!("liberado: {}", self.lanche);
    }
}

fn main() {
    let _a = Pedido { lanche: String::from("pastel") };
    {
        let _b = Pedido { lanche: String::from("suco") };
        println!("fim do bloco");
    }
    let c = Pedido { lanche: String::from("coxinha") };
    drop(c);
    println!("fim do main");
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
fim do bloco
liberado: suco
liberado: coxinha
fim do main
liberado: pastel`,
        marcas: ['Drop', 'drop', 'liberar', 'take'],
      },
    ],
  },
  {
    id: 'projeto',
    topicos: [
      {
        id: 'args',
        titulo: 'O que vem pela linha de comando',
        resumo: 'O env::args traz as palavras escritas depois do nome do programa.',
        explicacao: [
          'Uma ferramenta de linha de comando recebe o que se escreve depois do nome dela. `std::env::args()` devolve essas palavras, e a primeira é o próprio programa.',
          'Pelo cargo, os argumentos vão depois de `--`: `cargo run -- pastel 3`. O `--` separa o que é para o cargo do que é para o programa.',
          'Um argumento que pode não vir é um Option: `args.get(2)` devolve `Some` com ele, ou `None`.',
        ],
        exemplo: `use std::env;

fn main() {
    let args: Vec<String> = env::args().collect();
    let lanche = &args[1];
    match args.get(2) {
        Some(qtd) => println!("{} x {}", qtd, lanche),
        None => println!("1 x {}", lanche),
    }
}`,
        exemploComo: 'rust',
        exemploPedidos: ['cargo run -- pastel 3', 'cargo run -- suco'],
        exemploSaida: `$ cargo run -- pastel 3
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina pastel 3\`
3 x pastel
$ cargo run -- suco
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina suco\`
1 x suco`,
        marcas: ['env::args', 'cargo run --', 'argumentos'],
      },
      {
        id: 'erros-de-quem-usa',
        titulo: 'Os erros de quem usa, sem pânico',
        resumo: 'Dizer o que deu errado no canal de erro e sair com um código.',
        explicacao: [
          'Quem usa a ferramenta erra: esquece o argumento, digita o nome do arquivo errado. Isso não é defeito do programa, e o programa não deve cair por causa disso.',
          'O `eprintln!` escreve no **canal de erro**, separado da saída normal, e o `std::process::exit(1)` encerra com um código diferente de zero — que é como um programa diz "não deu certo" para quem o chamou.',
          'Ler um arquivo devolve um Result: `fs::read_to_string(nome)` é `Ok` com o texto, ou `Err` com o motivo, que já vem escrito em palavras.',
        ],
        exemplo: `use std::fs;
use std::process;

fn main() {
    let nome = "cardapio.txt";
    let texto = match fs::read_to_string(nome) {
        Ok(t) => t,
        Err(e) => {
            eprintln!("não consegui ler {}: {}", nome, e);
            process::exit(1);
        }
    };
    println!("{}", texto);
}`,
        exemploComo: 'rust',
        exemploSaida: `$ cargo run
   Compiling cantina v0.1.0 (/home/desbravador/cantina)
    Finished \`dev\` profile [unoptimized + debuginfo] target(s) in 0.42s
     Running \`target/debug/cantina\`
não consegui ler cardapio.txt: No such file or directory (os error 2)`,
        marcas: ['eprintln!', 'process::exit', 'read_to_string', 'canal de erro'],
      },
      {
        id: 'apresentar',
        titulo: 'Apresentar o que se construiu',
        resumo: 'O README, o comando na frente de quem examina, e o erro mostrado de propósito.',
        explicacao: [
          'Um programa que só quem escreveu sabe usar não está pronto. O **README** diz o que ele faz, como se roda — o comando inteiro, com os argumentos — e o que acontece quando algo vem errado.',
          'Na apresentação, rode de verdade: o comando com o arquivo, o comando com o filtro, e um erro de propósito — o arquivo que não existe —, para mostrar que a ferramenta avisa em vez de cair.',
          'E conte uma decisão: por que um Result aqui e não um unwrap, por que emprestar a lista em vez de entregá-la. É aí que se vê quem entendeu o que escreveu.',
        ],
        marcas: ['README', 'apresentação', 'decisão'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos;

/** Todos os tópicos, na ordem dos módulos — é por aqui que as travas os percorrem. */
export const TOPICOS_DE_RUST: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos);

export const MODULOS_DE_RUST: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'O cargo e o imutável',
    resumo: 'O Cargo.toml, o cargo run, o let sem mut e o executável que fica velho.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m1-teoria'], perguntas: 4,
        titulo: 'Compilado como o C, com o cargo',
        resumo: 'O pacote, o cargo run e o cargo check, e a variável que não muda sem mut.',
        topicos: cap('cargo'),
      },
      {
        id: 'm1-lab', tipo: 'rust', licao: 'cargo',
        titulo: 'As unidades pelo cargo',
        resumo: 'O pacote criado, o E0384 lido, o executável rodado e a versão velha vista.',
        verificacoes: ['pacote', 'recusou', 'executavel', 'velho'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'Posse e empréstimo',
    resumo: 'Cada valor tem um dono, e emprestar é usar sem ficar com ele.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m2-teoria'], perguntas: 4,
        titulo: 'Quem é dono de quê',
        resumo: 'A posse, o valor movido, o empréstimo para ler e o empréstimo para mudar.',
        topicos: cap('posse'),
      },
      {
        id: 'm2-lab', tipo: 'rust', licao: 'posse',
        titulo: 'A lista de inscritos',
        resumo: 'O E0382 lido, e a lista emprestada para ler, emprestada para mudar e entregue no fim.',
        verificacoes: ['movido', 'emprestar', 'mudar', 'transferir'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Option',
    resumo: 'O valor que pode não existir, sem ponteiro nulo.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m3-teoria'], perguntas: 4,
        titulo: 'Some ou None',
        resumo: 'O Option, o match, o unwrap que cai e o if let.',
        topicos: cap('option'),
      },
      {
        id: 'm3-lab', tipo: 'rust', licao: 'option',
        titulo: 'Quem é membro',
        resumo: 'O nome que não está na lista e o apelido que nem todo mundo tem, sem unwrap.',
        verificacoes: ['panico', 'procurar', 'apelido', 'semUnwrap'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'Result',
    resumo: 'A operação que pode falhar, e diz por quê.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m4-teoria'], perguntas: 4,
        titulo: 'Ok ou Err',
        resumo: 'O Result, o ? que passa o erro adiante e o unwrap que derruba tudo.',
        topicos: cap('result'),
      },
      {
        id: 'm4-lab', tipo: 'rust', licao: 'result',
        titulo: 'A média das idades',
        resumo: 'A linha ruim avisada pelo Result, com o ?, e as boas somadas.',
        verificacoes: ['panico', 'devolve', 'interrogacao', 'ignorar'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'Traços',
    resumo: 'O mesmo comportamento em tipos diferentes.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m5-teoria'], perguntas: 4,
        titulo: 'O que um tipo sabe fazer',
        resumo: 'A struct e o impl, o trait, o genérico com limite e o Display.',
        topicos: cap('tracos'),
      },
      {
        id: 'm5-lab', tipo: 'rust', licao: 'traco',
        titulo: 'O mural das unidades',
        resumo: 'O E0277 lido, e o Resumo para Membro e Unidade, e o Display.',
        verificacoes: ['recusou', 'membro', 'unidade', 'display'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'O verificador',
    resumo: 'O que o compilador recusa, e por que em C isso passaria.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m6-teoria'], perguntas: 4,
        titulo: 'Recusado antes de rodar',
        resumo: 'O verificador de empréstimos, o tempo de vida e o que o C deixava passar.',
        topicos: cap('verificador'),
      },
      {
        id: 'm6-lab', tipo: 'rust', licao: 'verificador',
        titulo: 'Três recusas',
        resumo: 'O E0382, o E0502 e o E0597 consertados, e cada um explicado.',
        verificacoes: ['tres', 'conserto', 'explicacao'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'A lista de chamada',
    resumo: 'A lista encadeada da CC-SI001, com Box e Drop no lugar de malloc e free.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m7-teoria'], perguntas: 4,
        titulo: 'O free que se escreve sozinho',
        resumo: 'A Box no heap, o Option<Box<No>> e o Drop.',
        topicos: cap('lista'),
      },
      {
        id: 'm7-lab', tipo: 'rust', licao: 'lista',
        titulo: 'A lista de chamada em Rust',
        resumo: 'Inserir, buscar e remover, cada nó liberado na hora, e a comparação com o C.',
        verificacoes: ['inserir', 'buscar', 'remover', 'drop', 'comparacao'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'O projeto',
    resumo: 'Uma ferramenta de linha de comando, apresentada rodando.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_RUST['m8-teoria'], perguntas: 4,
        titulo: 'Um programa que alguém usa',
        resumo: 'Os argumentos, os erros de quem usa e a apresentação.',
        topicos: cap('projeto'),
      },
      {
        id: 'm8-lab', tipo: 'rust', licao: 'projeto',
        titulo: 'A ferramenta clube',
        resumo: 'O resumo por unidade, o filtro, a linha com defeito, os erros sem pânico e o README.',
        verificacoes: ['resumo', 'filtro', 'defeito', 'erros', 'readme', 'apresentar'],
      },
    ],
  },
];
