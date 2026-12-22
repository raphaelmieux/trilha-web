import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-SI004 Rust.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico é quase sempre ler uma recusa do
 * compilador e dizer o que ela protege — o valor movido, o empréstimo que se
 * cruza com a mudança, a referência que vive mais que o valor —, ou
 * reconhecer o unwrap que vai cair na frente de quem usa.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_RUST: Record<string, Question[]> = {
  /* ── Módulo 1 — O cargo ── */
  'm1-teoria': [
    {
      id: 'SI4-M1-Q1', type: 'multiple_choice',
      prompt: 'O que o cargo run faz com o programa?',
      data: { options: [
        { id: 'a', text: 'Compila o que mudou e roda o executável.', correct: true },
        { id: 'b', text: 'Lê o main.rs uma linha por vez.', porque: 'Isso é um interpretador. O Rust é compilado: o programa inteiro é traduzido antes de rodar.' },
        { id: 'c', text: 'Só confere se o código compila.', porque: 'Esse é o cargo check, que para antes de gerar o executável.' },
        { id: 'd', text: 'Cria o Cargo.toml do pacote.', porque: 'Quem cria o Cargo.toml é o cargo init, uma vez só.' },
      ]},
      explanation: 'O cargo run compila o que mudou e roda o executável que fica em target/debug.',
    },
    {
      id: 'SI4-M1-Q2', type: 'scenario',
      prompt: 'O rustc recusa "vendidos += 1" com o erro E0384. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Declarar a variável com let mut.', correct: true },
        { id: 'b', text: 'Trocar += por um = comum.', porque: 'Qualquer atribuição depois da primeira é recusada: o que falta é dizer que a variável muda.' },
        { id: 'c', text: 'Rodar com cargo run em vez de build.', porque: 'Os dois compilam do mesmo jeito, e os dois recusam o programa.' },
        { id: 'd', text: 'Pôr o laço dentro de uma função.', porque: 'O lugar do laço não importa. Sem mut, a variável não muda em lugar nenhum.' },
      ]},
      explanation: 'Em Rust a variável não muda por padrão. O mut diz que ela muda, e o próprio erro sugere isso.',
    },
    {
      id: 'SI4-M1-Q3', type: 'true_false',
      prompt: 'Com um erro de compilação na linha 9, as linhas de 1 a 8 rodam antes de o programa parar.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Isso aconteceria num interpretador. O rustc recusa o programa inteiro, e nenhuma linha roda.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Compilado quer dizer que o programa inteiro passa pelo compilador antes. Com erro, não existe executável para rodar.',
    },
    {
      id: 'SI4-M1-Q4', type: 'scenario',
      prompt: 'Alguém corrigiu o código, não compilou de novo e rodou ./target/debug/cantina. O que aparece?',
      data: { scenarios: [
        { id: 'a', text: 'O resultado da versão de antes.', correct: true },
        { id: 'b', text: 'O resultado da versão corrigida.', porque: 'O executável é o que o último build gravou. A correção só entra depois de compilar.' },
        { id: 'c', text: 'Um aviso de que o código mudou.', porque: 'O executável não sabe do código. Ele só roda o que já tem dentro.' },
        { id: 'd', text: 'Um erro de compilação.', porque: 'Rodar o executável não compila nada, então não há erro de compilação nenhum.' },
      ]},
      explanation: 'O ./target/debug/cantina roda o executável gravado. Quem compila o que mudou é o cargo build ou o cargo run.',
    },
    {
      id: 'SI4-M1-Q5', type: 'multiple_choice',
      prompt: 'Para que serve o cargo check?',
      data: { options: [
        { id: 'a', text: 'Saber depressa se o programa compila.', correct: true },
        { id: 'b', text: 'Rodar o programa com os testes.', porque: 'O cargo check não roda nada. Ele para antes de gerar o executável.' },
        { id: 'c', text: 'Gerar um executável mais rápido.', porque: 'Ele não gera executável nenhum, e é por isso que termina mais depressa.' },
        { id: 'd', text: 'Conferir só a gramática, sem os tipos.', porque: 'Ele faz tudo o que o compilador faz, tipos e empréstimos inclusive.' },
      ]},
      explanation: 'O cargo check passa por todas as conferências do compilador e para antes do executável.',
    },
    {
      id: 'SI4-M1-Q6', type: 'multiple_choice',
      prompt: 'Num pacote criado pelo cargo, onde mora o código do programa?',
      data: { options: [
        { id: 'a', text: 'Em src/main.rs.', correct: true },
        { id: 'b', text: 'No Cargo.toml.', porque: 'O Cargo.toml descreve o pacote: o nome, a versão, a edição. O código fica em src.' },
        { id: 'c', text: 'Em target/debug.', porque: 'Ali fica o que o cargo gera, o executável. O código fica em src/main.rs.' },
        { id: 'd', text: 'Em qualquer arquivo .rs da pasta.', porque: 'O cargo procura o programa em src/main.rs. Um arquivo solto na pasta não é compilado.' },
      ]},
      explanation: 'O Cargo.toml diz o que é o pacote, o src/main.rs tem o código, e o target guarda o que o cargo gera.',
    },
    {
      id: 'SI4-M1-Q7', type: 'true_false',
      prompt: 'O executável que o cargo gera só roda com o cargo instalado na máquina.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O executável roda sozinho. O cargo serve para gerá-lo, e não para rodá-lo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O executável é o programa inteiro em instruções de máquina, e roda chamado direto pelo caminho.',
    },
  ],

  /* ── Módulo 2 — Posse e empréstimo ── */
  'm2-teoria': [
    {
      id: 'SI4-M2-Q1', type: 'multiple_choice',
      prompt: 'O que é a posse, em Rust?',
      data: { options: [
        { id: 'a', text: 'Cada valor tem um dono, que o libera.', correct: true },
        { id: 'b', text: 'Uma variável pode ser lida por todos.', porque: 'Isso fala de leitura. A posse diz quem é o dono do valor e quando ele é liberado.' },
        { id: 'c', text: 'O valor fica guardado até o fim do programa.', porque: 'O valor é liberado quando o dono sai de cena, no fim do bloco, e não no fim do programa.' },
        { id: 'd', text: 'A função que cria o valor nunca o entrega.', porque: 'O valor pode mudar de dono. Entregar a posse é o que se chama de mover.' },
      ]},
      explanation: 'Cada valor tem um dono, e quando o dono sai de cena o valor é liberado — o free do C acontecendo sozinho.',
    },
    {
      id: 'SI4-M2-Q2', type: 'scenario',
      prompt: 'Depois de anunciar(lanche), o println com lanche é recusado com E0382. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A posse foi para a função.', correct: true },
        { id: 'b', text: 'O lanche foi apagado pelo println.', porque: 'O println nem chegou a rodar: o compilador recusou antes, porque lanche já não tinha nada.' },
        { id: 'c', text: 'Faltou o mut no lanche.', porque: 'O mut é para mudar o valor. O erro fala de valor movido.' },
        { id: 'd', text: 'Um String não pode ir para uma função.', porque: 'Pode, e foi. O problema é usar a variável depois de entregar o valor.' },
      ]},
      explanation: 'Passar o String para a função move a posse. Depois disso, a variável antiga não tem mais nada para usar.',
    },
    {
      id: 'SI4-M2-Q3', type: 'multiple_choice',
      prompt: 'Qual conserto deixa a função ler o lanche e o main continuar com ele?',
      data: { options: [
        { id: 'a', text: 'Receber &str e passar &lanche.', correct: true },
        { id: 'b', text: 'Pôr mut no lanche do main.', porque: 'O mut não impede o movimento. A posse iria para a função do mesmo jeito.' },
        { id: 'c', text: 'Chamar a função duas vezes.', porque: 'A primeira chamada já move o valor, e a segunda seria recusada também.' },
        { id: 'd', text: 'Escrever o println antes da função.', porque: 'Isso só esconde o problema: depois da chamada, lanche continuaria sem valor.' },
      ]},
      explanation: 'Emprestar com & deixa a função usar o valor sem ficar com ele. A posse continua no main.',
    },
    {
      id: 'SI4-M2-Q4', type: 'true_false',
      prompt: 'Passar um i32 para uma função também move a posse, e a variável fica inutilizável.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Números pequenos são copiados, e não movidos. A variável continua valendo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Tipos pequenos como i32 e f64 são copiados. Quem se move é o que mora no heap, como String e Vec.',
    },
    {
      id: 'SI4-M2-Q5', type: 'multiple_choice',
      prompt: 'Qual é a regra do verificador para os empréstimos?',
      data: { options: [
        { id: 'a', text: 'Vários para ler, ou um só para mudar.', correct: true },
        { id: 'b', text: 'Um só empréstimo de cada vez.', porque: 'Vários empréstimos de leitura ao mesmo tempo são permitidos: ler junto não estraga nada.' },
        { id: 'c', text: 'Quantos se quiser, de qualquer tipo.', porque: 'Ler e mudar ao mesmo tempo é exatamente o que a regra proíbe.' },
        { id: 'd', text: 'Mudar só depois de três leituras.', porque: 'Não há contagem de leituras. A regra é não misturar leitura e mudança ao mesmo tempo.' },
      ]},
      explanation: 'Vários empréstimos de leitura ao mesmo tempo, ou um só para mudar — nunca os dois juntos.',
    },
    {
      id: 'SI4-M2-Q6', type: 'scenario',
      prompt: 'A função repor precisa pôr um item no estoque do main. Como fica a chamada?',
      data: { scenarios: [
        { id: 'a', text: 'repor(&mut estoque), com let mut estoque.', correct: true },
        { id: 'b', text: 'repor(&estoque), com let estoque.', porque: 'O & sozinho empresta só para ler. A função não conseguiria pôr nada no vetor.' },
        { id: 'c', text: 'repor(estoque), e usar o estoque depois.', porque: 'Sem &, a posse vai para a função, e o estoque não pode ser usado depois.' },
        { id: 'd', text: 'repor(mut estoque).', porque: 'Isso não é um empréstimo. O empréstimo para mudar se escreve &mut.' },
      ]},
      explanation: 'O &mut empresta para mudar, e o dono precisa ter declarado a variável com mut.',
    },
    {
      id: 'SI4-M2-Q7', type: 'multiple_choice',
      prompt: 'Quando entregar a posse, em vez de emprestar, é a escolha certa?',
      data: { options: [
        { id: 'a', text: 'Quando quem recebe é o último a usar.', correct: true },
        { id: 'b', text: 'Sempre: emprestar é mais lento.', porque: 'Emprestar não copia nada. Entregar só é certo quando quem entrega não vai usar o valor de novo.' },
        { id: 'c', text: 'Nunca: a posse não pode mudar de dono.', porque: 'Pode, e é o que acontece ao passar um String para uma função sem &.' },
        { id: 'd', text: 'Quando o valor é um número pequeno.', porque: 'Números pequenos são copiados. Para eles, entregar e emprestar dão no mesmo.' },
      ]},
      explanation: 'Entregar é certo quando o valor não vai mais ser usado por quem entrega. Senão, empresta-se.',
    },
  ],

  /* ── Módulo 3 — Option ── */
  'm3-teoria': [
    {
      id: 'SI4-M3-Q1', type: 'multiple_choice',
      prompt: 'O que é um Option?',
      data: { options: [
        { id: 'a', text: 'Um valor que pode existir ou não.', correct: true },
        { id: 'b', text: 'Uma configuração opcional do cargo.', porque: 'Isso não existe com esse nome. O Option é um tipo: Some com o valor, ou None.' },
        { id: 'c', text: 'Um ponteiro que pode ser nulo.', porque: 'O Rust não tem nulo. O Option é justamente o que substitui o ponteiro nulo do C.' },
        { id: 'd', text: 'Uma operação que pode dar erro.', porque: 'Isso é o Result, que diz por que falhou. O Option só diz se existe ou não.' },
      ]},
      explanation: 'Some(valor) quando existe, None quando não. O tipo avisa que pode faltar.',
    },
    {
      id: 'SI4-M3-Q2', type: 'scenario',
      prompt: 'A busca pelo nome devolve Option. O que o compilador exige antes de usar o membro achado?',
      data: { scenarios: [
        { id: 'a', text: 'Perguntar se veio Some ou None.', correct: true },
        { id: 'b', text: 'Nada: o valor já vem pronto.', porque: 'O valor vem dentro do Some, e o compilador não deixa usá-lo sem tirar de lá.' },
        { id: 'c', text: 'Comparar o resultado com NULL.', porque: 'Não existe NULL em Rust. Pergunta-se com match ou if let.' },
        { id: 'd', text: 'Declarar a variável com mut.', porque: 'O mut é para mudar o valor, e não tem nada a ver com ele poder faltar.' },
      ]},
      explanation: 'O compilador obriga a tratar os dois casos — com match, if let ou um valor de reserva.',
    },
    {
      id: 'SI4-M3-Q3', type: 'true_false',
      prompt: 'O unwrap() num None entra em pânico: o programa para e sai com o código 101.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O unwrap aposta que há valor. Com None, ele entra em pânico e o programa cai.' },
      ]},
      explanation: 'O unwrap é uma aposta. Quando ela falha, o programa cai na frente de quem usa.',
    },
    {
      id: 'SI4-M3-Q4', type: 'scenario',
      prompt: 'A ferramenta procura um nome digitado por quem usa, e às vezes o nome não está na lista. Qual escolha está certa?',
      data: { scenarios: [
        { id: 'a', text: 'Tratar o None e avisar que não achou.', correct: true },
        { id: 'b', text: 'Usar unwrap: quase sempre o nome está lá.', porque: 'Quando faltar é normal, o unwrap derruba o programa justamente no caso esperado.' },
        { id: 'c', text: 'Devolver um nome vazio no lugar.', porque: 'O nome vazio esconde o que aconteceu e faz o resto do programa achar que achou.' },
        { id: 'd', text: 'Repetir a busca até achar.', porque: 'Se o nome não está na lista, a busca nunca vai achar, e o programa não termina.' },
      ]},
      explanation: 'Quando faltar é normal, trata-se o None. O unwrap é para quando faltar seria defeito do programa.',
    },
    {
      id: 'SI4-M3-Q5', type: 'multiple_choice',
      prompt: 'O que devolve opcao.unwrap_or(0) quando opcao é None?',
      data: { options: [
        { id: 'a', text: 'O número 0.', correct: true },
        { id: 'b', text: 'Um pânico com código 101.', porque: 'Esse é o unwrap sozinho. O unwrap_or tem a reserva justamente para não cair.' },
        { id: 'c', text: 'O próprio None.', porque: 'O unwrap_or sempre devolve um valor de dentro: o do Some, ou a reserva.' },
        { id: 'd', text: 'Um erro de compilação.', porque: 'O programa compila: o unwrap_or trata os dois casos.' },
      ]},
      explanation: 'O unwrap_or devolve o valor de dentro do Some, ou a reserva quando é None.',
    },
    {
      id: 'SI4-M3-Q6', type: 'multiple_choice',
      prompt: 'Qual destes devolve um Option?',
      data: { options: [
        { id: 'a', text: 'O get de um vetor.', correct: true },
        { id: 'b', text: 'O len de um vetor.', porque: 'Um vetor sempre tem tamanho, mesmo que zero. O len devolve o número direto.' },
        { id: 'c', text: 'O push de um vetor.', porque: 'O push põe o item no fim e não devolve nada para tratar.' },
        { id: 'd', text: 'O println!.', porque: 'O println escreve na tela e não devolve valor nenhum para tratar.' },
      ]},
      explanation: 'O get pode pedir uma posição que não existe, e por isso devolve Some ou None.',
    },
    {
      id: 'SI4-M3-Q7', type: 'scenario',
      prompt: 'Em C, a busca devolvia NULL quando não achava, e esquecer de conferir derrubava o programa. O que muda em Rust?',
      data: { scenarios: [
        { id: 'a', text: 'O compilador não deixa esquecer.', correct: true },
        { id: 'b', text: 'O programa confere sozinho ao rodar.', porque: 'Não há conferência na execução: o que muda é o compilador recusar o uso sem tratar.' },
        { id: 'c', text: 'Nada: o None derruba igual.', porque: 'O None só derruba com unwrap, que é uma escolha escrita. Sem ela, o compilador exige o tratamento.' },
        { id: 'd', text: 'O Rust devolve um valor padrão.', porque: 'Não há valor padrão escondido. Quem decide a reserva é quem escreve o unwrap_or.' },
      ]},
      explanation: 'O tipo diz que pode faltar, e o compilador cobra o tratamento antes de o programa existir.',
    },
  ],

  /* ── Módulo 4 — Result ── */
  'm4-teoria': [
    {
      id: 'SI4-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é um Result?',
      data: { options: [
        { id: 'a', text: 'O resultado de algo que pode falhar.', correct: true },
        { id: 'b', text: 'O valor final que o main imprime.', porque: 'O Result é um tipo: Ok com o valor, ou Err com o motivo da falha.' },
        { id: 'c', text: 'Um valor que pode não existir.', porque: 'Esse é o Option. O Result diz também por que falhou.' },
        { id: 'd', text: 'O código de saída do programa.', porque: 'O código de saída é um número para quem chamou. O Result é um tipo dentro do programa.' },
      ]},
      explanation: 'Ok(valor) quando deu certo, Err(motivo) quando não. É o Option que diz por quê.',
    },
    {
      id: 'SI4-M4-Q2', type: 'scenario',
      prompt: '"doze".parse::<u32>() dá Err. O que o programa deveria fazer com essa linha da lista?',
      data: { scenarios: [
        { id: 'a', text: 'Avisar e seguir para a próxima.', correct: true },
        { id: 'b', text: 'Usar unwrap e confiar na lista.', porque: 'Com unwrap, a linha ruim derruba o programa e as boas que vinham depois nunca são lidas.' },
        { id: 'c', text: 'Contar a idade como zero.', porque: 'Zero é um número plausível e errado: a média sairia baixa sem ninguém saber por quê.' },
        { id: 'd', text: 'Parar o programa sem dizer nada.', porque: 'Quem usa ficaria sem saber qual linha estava errada nem o que fazer.' },
      ]},
      explanation: 'Trata-se o Err: a linha ruim é avisada e o resto segue.',
    },
    {
      id: 'SI4-M4-Q3', type: 'multiple_choice',
      prompt: 'O que faz o ? depois de uma operação que devolve Result?',
      data: { options: [
        { id: 'a', text: 'Com Err, a função devolve o erro ali.', correct: true },
        { id: 'b', text: 'Com Err, o programa entra em pânico.', porque: 'Isso é o unwrap. O ? passa o erro adiante, para quem chamou.' },
        { id: 'c', text: 'Ignora o erro e segue.', porque: 'O ? não ignora nada: com Err, a função para e devolve o erro.' },
        { id: 'd', text: 'Pergunta a quem usa o que fazer.', porque: 'O ? não fala com quem usa. Ele devolve o erro para a função que chamou.' },
      ]},
      explanation: 'Com Ok, segue com o valor; com Err, a função devolve o erro e quem chamou decide.',
    },
    {
      id: 'SI4-M4-Q4', type: 'true_false',
      prompt: 'O ? funciona em qualquer função, mesmo numa que não devolve Result.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O ? devolve o erro, e para isso a função precisa devolver um Result de erro compatível.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O ? só cabe numa função que devolve Result (ou Option), com o tipo de erro combinando.',
    },
    {
      id: 'SI4-M4-Q5', type: 'scenario',
      prompt: 'A função devolve Result<u32, String>, e o parse dá um erro de outro tipo. O que se põe antes do ?',
      data: { scenarios: [
        { id: 'a', text: 'Um map_err que troca pela mensagem.', correct: true },
        { id: 'b', text: 'Um unwrap.', porque: 'O unwrap derrubaria o programa com o Err, e o ? nem chegaria a ser usado.' },
        { id: 'c', text: 'Um ok_or.', porque: 'O ok_or transforma um Option em Result. Aqui já é um Result, só com outro erro.' },
        { id: 'd', text: 'Nada: o ? converte qualquer erro em texto.', porque: 'O tipo do erro precisa combinar com o da função. É o map_err que faz a troca.' },
      ]},
      explanation: 'O map_err troca o erro pelo tipo que a função devolve, e o ? passa adiante.',
    },
    {
      id: 'SI4-M4-Q6', type: 'multiple_choice',
      prompt: 'Em C, o erro era um valor especial que a função devolvia. O que muda com o Result?',
      data: { options: [
        { id: 'a', text: 'O tipo obriga a olhar o erro.', correct: true },
        { id: 'b', text: 'O erro passa a ser impossível.', porque: 'A operação continua podendo falhar. O que muda é que ninguém consegue ignorar a falha sem escrever isso.' },
        { id: 'c', text: 'O erro é escrito na tela sozinho.', porque: 'Ninguém escreve nada sozinho. Quem trata o Err decide o que mostrar.' },
        { id: 'd', text: 'Nada: continua sendo um número.', porque: 'O Result é um tipo com dois casos, e o compilador não deixa usar o valor sem separá-los.' },
      ]},
      explanation: 'Em C ninguém era obrigado a conferir o valor especial. Com Result, o compilador cobra.',
    },
    {
      id: 'SI4-M4-Q7', type: 'scenario',
      prompt: 'O programa caiu com "called Result::unwrap() on an Err value: ParseIntError". O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Um parse falhou e foi desembrulhado.', correct: true },
        { id: 'b', text: 'O rustc recusou o programa.', porque: 'A mensagem é de pânico, durante a execução. O programa compilou e rodou até ali.' },
        { id: 'c', text: 'Um Option veio None.', porque: 'A mensagem fala de Result e de Err, e o erro de dentro é do parse.' },
        { id: 'd', text: 'Faltou memória para o número.', porque: 'ParseIntError diz que o texto não era um número, e não que faltou memória.' },
      ]},
      explanation: 'O unwrap de um Result cai com o Err e mostra o erro de dentro — aqui, um texto que não era número.',
    },
  ],

  /* ── Módulo 5 — Traços ── */
  'm5-teoria': [
    {
      id: 'SI4-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é um traço (trait)?',
      data: { options: [
        { id: 'a', text: 'Um comportamento que tipos podem ter.', correct: true },
        { id: 'b', text: 'Um campo que toda struct tem.', porque: 'O traço não é campo: é uma lista de métodos que o tipo precisa saber fazer.' },
        { id: 'c', text: 'Um tipo que guarda outros tipos.', porque: 'Isso parece um Vec ou uma struct. O traço descreve o que um tipo faz, não o que guarda.' },
        { id: 'd', text: 'Um aviso do compilador.', porque: 'O traço é escrito por quem programa, com trait e impl.' },
      ]},
      explanation: 'O traço lista o que um tipo precisa saber fazer, e o impl dá esse comportamento a um tipo.',
    },
    {
      id: 'SI4-M5-Q2', type: 'scenario',
      prompt: 'Lanche e Bebida precisam escrever uma etiqueta, cada um do seu jeito. Como se escreve isso?',
      data: { scenarios: [
        { id: 'a', text: 'Um trait e um impl para cada tipo.', correct: true },
        { id: 'b', text: 'Uma função etiqueta igual para os dois.', porque: 'Os dois escrevem a etiqueta de jeitos diferentes, e uma função só não sabe qual é qual.' },
        { id: 'c', text: 'Uma struct que junta os dois tipos.', porque: 'Juntar os campos não dá a cada tipo o próprio jeito de escrever.' },
        { id: 'd', text: 'Copiar o método nos dois, sem trait.', porque: 'Funciona para chamar direto, mas nenhuma função genérica aceitaria os dois juntos.' },
      ]},
      explanation: 'O trait diz o que fazer; cada impl diz como, para o seu tipo.',
    },
    {
      id: 'SI4-M5-Q3', type: 'multiple_choice',
      prompt: 'O que diz fn imprimir<T: Etiqueta>(itens: &[T])?',
      data: { options: [
        { id: 'a', text: 'Aceita qualquer tipo que tenha Etiqueta.', correct: true },
        { id: 'b', text: 'Aceita só o tipo chamado T.', porque: 'T é um nome para qualquer tipo, e o T: Etiqueta limita a quem tem o traço.' },
        { id: 'c', text: 'Aceita qualquer tipo, sem limite.', porque: 'O : Etiqueta é o limite. Sem ele, a função não poderia chamar etiqueta().' },
        { id: 'd', text: 'Cria uma Etiqueta para cada item.', porque: 'A função não cria nada: usa a etiqueta que cada tipo já sabe escrever.' },
      ]},
      explanation: 'O T: Etiqueta é o limite do genérico: qualquer tipo, desde que tenha o traço.',
    },
    {
      id: 'SI4-M5-Q4', type: 'scenario',
      prompt: 'imprimir(&mesas) é recusado com E0277, "the trait bound Mesa: Etiqueta is not satisfied". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Um impl Etiqueta for Mesa.', correct: true },
        { id: 'b', text: 'Tirar o & da chamada.', porque: 'O erro fala do traço, e não do empréstimo. Sem o impl, a Mesa continua sem etiqueta.' },
        { id: 'c', text: 'Declarar mesas com mut.', porque: 'O mut não dá traço nenhum ao tipo.' },
        { id: 'd', text: 'Trocar Mesa por String.', porque: 'String também não tem Etiqueta. O que falta é ensinar a Mesa.' },
      ]},
      explanation: 'O limite pede o traço, e a Mesa não tem. O impl dá o traço ao tipo.',
    },
    {
      id: 'SI4-M5-Q5', type: 'multiple_choice',
      prompt: 'O que o println!("{}", lanche) pede do tipo Lanche?',
      data: { options: [
        { id: 'a', text: 'O traço fmt::Display.', correct: true },
        { id: 'b', text: 'Um campo chamado nome.', porque: 'O println não procura campo. Ele pede o traço que diz como o tipo aparece.' },
        { id: 'c', text: 'Um método chamado print.', porque: 'O {} pede o Display, com o método fmt.' },
        { id: 'd', text: 'Nada: imprime os campos sozinho.', porque: 'Tipo próprio não tem Display até alguém escrever o impl.' },
      ]},
      explanation: 'O {} pede o Display. Com o impl, o método fmt diz como o tipo deve aparecer.',
    },
    {
      id: 'SI4-M5-Q6', type: 'true_false',
      prompt: 'Um método que recebe &mut self pode mudar o próprio valor.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O &mut self é o empréstimo para mudar, aplicado ao próprio objeto.' },
      ]},
      explanation: 'O &self empresta para ler, o &mut self para mudar — as regras de empréstimo de sempre.',
    },
    {
      id: 'SI4-M5-Q7', type: 'scenario',
      prompt: 'Onde se escreve Lanche::novo, que cria um lanche sem receber self?',
      data: { scenarios: [
        { id: 'a', text: 'No impl Lanche.', correct: true },
        { id: 'b', text: 'Dentro da struct Lanche.', porque: 'A struct só lista campos. Funções e métodos ficam no bloco impl.' },
        { id: 'c', text: 'No trait Etiqueta.', porque: 'O trait lista um comportamento compartilhado. Criar o lanche é do próprio Lanche.' },
        { id: 'd', text: 'No Cargo.toml.', porque: 'O Cargo.toml descreve o pacote e não tem código.' },
      ]},
      explanation: 'O impl Lanche guarda os métodos e as funções do tipo, como o novo que cria o valor.',
    },
  ],

  /* ── Módulo 6 — O verificador de empréstimos ── */
  'm6-teoria': [
    {
      id: 'SI4-M6-Q1', type: 'multiple_choice',
      prompt: 'Quando o verificador de empréstimos roda?',
      data: { options: [
        { id: 'a', text: 'Na compilação, antes de existir o programa.', correct: true },
        { id: 'b', text: 'Durante a execução, a cada linha.', porque: 'Isso seria como o Valgrind. O verificador é parte do compilador e roda antes.' },
        { id: 'c', text: 'Só quando o programa cai.', porque: 'Ele não espera nada cair: recusa o programa antes de ele rodar.' },
        { id: 'd', text: 'Só no cargo run, nunca no check.', porque: 'O cargo check faz todas as conferências, o verificador inclusive.' },
      ]},
      explanation: 'O verificador confere donos e empréstimos na compilação, e recusa antes de qualquer linha rodar.',
    },
    {
      id: 'SI4-M6-Q2', type: 'scenario',
      prompt: 'primeiro = &fila[0], depois fila.push(...), depois println com primeiro. O rustc recusa com E0502. O que ele evita?',
      data: { scenarios: [
        { id: 'a', text: 'A referência apontar para o lugar antigo.', correct: true },
        { id: 'b', text: 'A fila ficar com nomes repetidos.', porque: 'O verificador não olha os valores. Ele olha que ler e mudar se cruzaram.' },
        { id: 'c', text: 'O push ser lento demais.', porque: 'Não é questão de velocidade: o push pode mudar o vetor de lugar na memória.' },
        { id: 'd', text: 'O println escrever em outra ordem.', porque: 'A ordem não é o problema. O primeiro ficaria apontando para memória que mudou.' },
      ]},
      explanation: 'O push pode mudar o vetor de lugar, e o primeiro apontaria para memória velha. Em C isso compilaria.',
    },
    {
      id: 'SI4-M6-Q3', type: 'multiple_choice',
      prompt: 'Qual conserto resolve o E0502 do exemplo da fila sem mudar o que o programa escreve?',
      data: { options: [
        { id: 'a', text: 'Usar primeiro antes do push.', correct: true },
        { id: 'b', text: 'Declarar primeiro com mut.', porque: 'O mut não muda nada: o empréstimo de leitura continuaria vivo durante o push.' },
        { id: 'c', text: 'Chamar o push duas vezes.', porque: 'O cruzamento continuaria, agora em dois lugares.' },
        { id: 'd', text: 'Tirar o & de &fila[0].', porque: 'Sem o &, seria mover um String para fora do vetor, o que o Rust também recusa.' },
      ]},
      explanation: 'Usar o empréstimo de leitura antes do push faz os dois não se cruzarem. Clonar também resolveria.',
    },
    {
      id: 'SI4-M6-Q4', type: 'multiple_choice',
      prompt: 'O que é o tempo de vida de um valor?',
      data: { options: [
        { id: 'a', text: 'O trecho do programa em que ele existe.', correct: true },
        { id: 'b', text: 'Quantos segundos o programa roda.', porque: 'É sobre trechos de código, do let até o fim do bloco, e não sobre relógio.' },
        { id: 'c', text: 'Quantas vezes o valor foi lido.', porque: 'Ler não muda o tempo de vida. Ele vai do let até o dono sair de cena.' },
        { id: 'd', text: 'Quanto da memória o valor ocupa.', porque: 'Isso é tamanho. O tempo de vida é por onde o valor vale no código.' },
      ]},
      explanation: 'O tempo de vida vai do let até o fim do bloco. Uma referência não pode durar mais que ele.',
    },
    {
      id: 'SI4-M6-Q5', type: 'scenario',
      prompt: 'texto = &sabor dentro de um bloco, e o println com texto depois do bloco. O rustc diz "sabor does not live long enough". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O sabor morre antes de o texto ser usado.', correct: true },
        { id: 'b', text: 'O texto foi declarado sem mut.', porque: 'O erro fala de quanto o sabor vive, e não de mudar o texto.' },
        { id: 'c', text: 'O sabor é grande demais.', porque: 'O tamanho não importa: o sabor é liberado no fim do bloco, antes do uso.' },
        { id: 'd', text: 'O println não aceita referências.', porque: 'Aceita. O problema é a referência apontar para um valor que já saiu de cena.' },
      ]},
      explanation: 'É o ponteiro solto do C. O rustc mostra onde o valor morre e onde a referência ainda seria usada.',
    },
    {
      id: 'SI4-M6-Q6', type: 'true_false',
      prompt: 'A marca de tempo de vida, como o \'a, faz um valor viver mais tempo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A marca não muda quanto ninguém vive. Ela só conta ao compilador de onde vem a referência.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A marca descreve o que o código já faz, para o compilador conferir. Ela não estica vida de nada.',
    },
    {
      id: 'SI4-M6-Q7', type: 'multiple_choice',
      prompt: 'O Valgrind achava os defeitos de memória do C. O que o Rust faz diferente?',
      data: { options: [
        { id: 'a', text: 'Recusa os defeitos antes de rodar.', correct: true },
        { id: 'b', text: 'Roda o Valgrind sozinho a cada execução.', porque: 'Não há Valgrind nenhum. As regras são conferidas pelo compilador, antes.' },
        { id: 'c', text: 'Só acha o que a execução encontra.', porque: 'Esse é o limite do Valgrind: só via o que acontecia naquela execução.' },
        { id: 'd', text: 'Corrige os defeitos sem avisar.', porque: 'O compilador não corrige: recusa e diz o motivo. Quem conserta é quem escreve.' },
      ]},
      explanation: 'O Valgrind achava rodando, só o que acontecia naquela vez. O rustc recusa antes, para qualquer entrada.',
    },
  ],

  /* ── Módulo 7 — A lista em Rust ── */
  'm7-teoria': [
    {
      id: 'SI4-M7-Q1', type: 'multiple_choice',
      prompt: 'O que faz Box::new(valor)?',
      data: { options: [
        { id: 'a', text: 'Põe o valor no heap, com um dono.', correct: true },
        { id: 'b', text: 'Copia o valor para a pilha.', porque: 'É o contrário: a Box guarda o valor no heap, como o malloc do C.' },
        { id: 'c', text: 'Cria um ponteiro que pode ser nulo.', porque: 'A Box sempre aponta para um valor. O que pode faltar se escreve com Option.' },
        { id: 'd', text: 'Pede memória que é preciso liberar à mão.', porque: 'A Box tem dono e é liberada sozinha quando o dono sai de cena.' },
      ]},
      explanation: 'A Box é o malloc do C com dono: quando o dono sai de cena, a memória volta sozinha.',
    },
    {
      id: 'SI4-M7-Q2', type: 'scenario',
      prompt: 'struct No { nome: String, proximo: No } é recusada. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Um tipo não pode conter a si mesmo direto.', correct: true },
        { id: 'b', text: 'Uma struct não pode ter String.', porque: 'Pode. O problema é o No dentro do No, que teria tamanho infinito.' },
        { id: 'c', text: 'Faltou o mut no campo proximo.', porque: 'Campos não levam mut. O problema é o tamanho do tipo.' },
        { id: 'd', text: 'O nome proximo é reservado.', porque: 'Não é. O que falta é a Box: Option<Box<No>> tem tamanho fixo.' },
      ]},
      explanation: 'Cada No conteria outro No inteiro, sem fim. Com Option<Box<No>>, guarda-se uma Box de tamanho fixo, ou None no fim.',
    },
    {
      id: 'SI4-M7-Q3', type: 'multiple_choice',
      prompt: 'Por que o fim da lista é None, e não um ponteiro NULL?',
      data: { options: [
        { id: 'a', text: 'O Rust não tem nulo; o que falta é Option.', correct: true },
        { id: 'b', text: 'None ocupa menos memória que NULL.', porque: 'A razão não é tamanho: é que o compilador obriga a tratar o fim antes de seguir.' },
        { id: 'c', text: 'NULL só existe em listas grandes.', porque: 'NULL simplesmente não existe em Rust, em lista nenhuma.' },
        { id: 'd', text: 'Tanto faz, os dois são iguais.', porque: 'Não são: esquecer de conferir o NULL compila em C; esquecer o None não compila em Rust.' },
      ]},
      explanation: 'O próximo pode faltar, e isso se diz com Option. O compilador cobra o tratamento do fim da lista.',
    },
    {
      id: 'SI4-M7-Q4', type: 'true_false',
      prompt: 'Na lista em Rust, é preciso escrever um laço que libera nó por nó no fim do programa, como o free do C.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Quando a cabeça sai de cena, cada Box libera a próxima, sozinha. Não há free para escrever.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A cabeça tem dono, cada nó tem dono, e o drop libera tudo uma vez só, na hora certa.',
    },
    {
      id: 'SI4-M7-Q5', type: 'scenario',
      prompt: 'Um pedido criado dentro de um bloco implementa Drop e escreve "liberado". Quando a mensagem aparece?',
      data: { scenarios: [
        { id: 'a', text: 'No fim do bloco em que foi criado.', correct: true },
        { id: 'b', text: 'No fim do main, junto com os outros.', porque: 'O dono dele é uma variável do bloco, e ela sai de cena no fim do bloco.' },
        { id: 'c', text: 'Nunca: é preciso chamar o drop à mão.', porque: 'O drop roda sozinho quando o dono sai de cena. Chamar à mão só adianta.' },
        { id: 'd', text: 'Assim que o pedido é criado.', porque: 'Criar não libera nada. O drop é a saída, e não a entrada.' },
      ]},
      explanation: 'O Drop roda quando o dono sai de cena — no fim do bloco, ou na hora de um drop(p).',
    },
    {
      id: 'SI4-M7-Q6', type: 'multiple_choice',
      prompt: 'O free duplo do C — devolver o mesmo bloco duas vezes — pode acontecer com uma Box?',
      data: { options: [
        { id: 'a', text: 'Não: o dono é um só e libera uma vez.', correct: true },
        { id: 'b', text: 'Sim, se dois nós apontarem para ela.', porque: 'Dois donos da mesma Box não compilam: a posse se move, e o antigo fica sem nada.' },
        { id: 'c', text: 'Sim, se o programa cair no meio.', porque: 'Cair não libera duas vezes. A regra de um dono só vale em todo caminho.' },
        { id: 'd', text: 'Só sem o cargo check.', porque: 'A regra é do compilador, e vale no build e no check do mesmo jeito.' },
      ]},
      explanation: 'Um dono só, que libera uma vez só. O free duplo não compila.',
    },
    {
      id: 'SI4-M7-Q7', type: 'scenario',
      prompt: 'Para tirar o primeiro nó, usa-se cabeca.take(). O que acontece com o nó tirado?',
      data: { scenarios: [
        { id: 'a', text: 'Fica sem dono e é liberado.', correct: true },
        { id: 'b', text: 'Fica perdido na memória para sempre.', porque: 'Isso seria o vazamento do C. Em Rust, o valor sem dono é liberado na hora.' },
        { id: 'c', text: 'Volta para o fim da lista.', porque: 'O take tira o valor e deixa None no lugar. Nada volta para a lista.' },
        { id: 'd', text: 'Continua acessível pela cabeça.', porque: 'A cabeça passa a apontar para o próximo. O nó tirado não é mais alcançável.' },
      ]},
      explanation: 'O take tira o nó e deixa None. Sem dono, o drop dele roda ali mesmo — o free escrito pelo compilador.',
    },
  ],

  /* ── Módulo 8 — A ferramenta ── */
  'm8-teoria': [
    {
      id: 'SI4-M8-Q1', type: 'multiple_choice',
      prompt: 'Em cargo run -- pastel 3, para que serve o --?',
      data: { options: [
        { id: 'a', text: 'Separa o que vai para o programa.', correct: true },
        { id: 'b', text: 'Liga o modo de compilação rápido.', porque: 'O -- não muda a compilação. Ele diz que o que vem depois é do programa, e não do cargo.' },
        { id: 'c', text: 'Comenta o resto da linha.', porque: 'No terminal o -- não comenta nada: pastel e 3 chegam ao programa.' },
        { id: 'd', text: 'Roda o programa duas vezes.', porque: 'O programa roda uma vez, recebendo pastel e 3 como argumentos.' },
      ]},
      explanation: 'O que vem antes do -- é para o cargo; o que vem depois chega ao programa pelo std::env::args().',
    },
    {
      id: 'SI4-M8-Q2', type: 'scenario',
      prompt: 'A quantidade é o terceiro argumento e pode não vir. Como o programa pega ela?',
      data: { scenarios: [
        { id: 'a', text: 'Com args.get(2), que devolve Option.', correct: true },
        { id: 'b', text: 'Com args[2], que dá vazio se faltar.', porque: 'O índice direto num vetor curto entra em pânico. O get devolve None em vez de cair.' },
        { id: 'c', text: 'Lendo do teclado em vez dos argumentos.', porque: 'O argumento vem da linha de comando. Ler do teclado esperaria alguém digitar.' },
        { id: 'd', text: 'Com args.get(2).unwrap().', porque: 'O unwrap cai justamente quando o argumento não vem, que é o caso a tratar.' },
      ]},
      explanation: 'O argumento que pode faltar é um Option, e o get trata a falta sem pânico.',
    },
    {
      id: 'SI4-M8-Q3', type: 'multiple_choice',
      prompt: 'Para onde o eprintln! escreve?',
      data: { options: [
        { id: 'a', text: 'Para o canal de erro.', correct: true },
        { id: 'b', text: 'Para um arquivo de registro.', porque: 'O eprintln não abre arquivo nenhum. Ele escreve no canal de erro do terminal.' },
        { id: 'c', text: 'Para a saída normal, em vermelho.', porque: 'A saída normal é a do println. O eprintln usa outro canal, separado.' },
        { id: 'd', text: 'Para o compilador.', porque: 'O eprintln roda junto com o programa, e não na compilação.' },
      ]},
      explanation: 'O eprintln escreve no canal de erro, separado da saída — quem guarda a saída num arquivo continua vendo o erro.',
    },
    {
      id: 'SI4-M8-Q4', type: 'scenario',
      prompt: 'Quem usa digitou o nome de um arquivo que não existe. O que a ferramenta deve fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Avisar no canal de erro e sair com 1.', correct: true },
        { id: 'b', text: 'Usar unwrap e cair com pânico.', porque: 'O arquivo que falta é erro de quem usa, e não defeito do programa. Cair não diz o que fazer.' },
        { id: 'c', text: 'Seguir como se a lista estivesse vazia.', porque: 'Mostrar zero membros esconde o erro: quem usa acha que o arquivo estava vazio.' },
        { id: 'd', text: 'Criar um arquivo vazio com esse nome.', porque: 'A ferramenta leria um arquivo inventado e daria um resultado sem sentido.' },
      ]},
      explanation: 'Erro de quem usa se avisa, com eprintln e código diferente de zero. Não é motivo de pânico.',
    },
    {
      id: 'SI4-M8-Q5', type: 'true_false',
      prompt: 'Um programa que termina com std::process::exit(1) diz a quem o chamou que algo não deu certo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O código zero quer dizer sucesso; qualquer outro, falha. É assim que o terminal e outros programas sabem.' },
      ]},
      explanation: 'O código de saída diferente de zero é como um programa diz "não deu certo".',
    },
    {
      id: 'SI4-M8-Q6', type: 'multiple_choice',
      prompt: 'O que devolve fs::read_to_string(nome)?',
      data: { options: [
        { id: 'a', text: 'Um Result com o texto ou o motivo.', correct: true },
        { id: 'b', text: 'O texto, ou vazio se não achar.', porque: 'Vazio esconderia a falta do arquivo. Ele devolve Err com o motivo escrito.' },
        { id: 'c', text: 'Um Option com o texto.', porque: 'Ler pode falhar por vários motivos, e o Result diz qual. O Option não diria.' },
        { id: 'd', text: 'Um pânico se o arquivo não existir.', porque: 'Ele não cai: devolve Err. Só cai quem fizer unwrap.' },
      ]},
      explanation: 'Ler arquivo pode falhar, e o Result traz o motivo — como "No such file or directory".',
    },
    {
      id: 'SI4-M8-Q7', type: 'scenario',
      prompt: 'Na apresentação, qual demonstração mostra melhor que a ferramenta está pronta para quem usa?',
      data: { scenarios: [
        { id: 'a', text: 'Rodar com um arquivo que não existe.', correct: true },
        { id: 'b', text: 'Mostrar só o código no editor.', porque: 'O código mostra o que se escreveu, e não o que acontece quando algo vem errado.' },
        { id: 'c', text: 'Rodar uma vez com o arquivo certo.', porque: 'O caminho certo é o que todo mundo testa. A prova está no erro tratado.' },
        { id: 'd', text: 'Contar quantas linhas o programa tem.', porque: 'O tamanho não diz se a ferramenta avisa em vez de cair.' },
      ]},
      explanation: 'O erro de propósito mostra que a ferramenta avisa em vez de cair — é o que o README promete.',
    },
  ],
};
