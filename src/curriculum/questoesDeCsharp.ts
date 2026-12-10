import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-BE002 C#.
 *
 * ── O que elas medem ──────────────────────────────────────────────────────
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é o programa que não
 * roda nada por causa de uma linha, e o servidor que responde, com cara de
 * certo, a coisa errada: o 201 de um lanche que nunca chegou ao banco, o
 * contador que volta a 1 a cada pedido. As questões partem desses casos.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_CSHARP: Record<string, Question[]> = {
  /* ── Módulo 1 — Compilar antes de rodar ── */
  'm1-teoria': [
    {
      id: 'BE2-M1-Q1', type: 'multiple_choice',
      prompt: 'O que o compilador do C# faz antes de o programa rodar?',
      data: { options: [
        { id: 'a', text: 'Lê o programa inteiro e confere cada linha.', correct: true },
        { id: 'b', text: 'Roda a primeira linha e vê se ela funciona.', porque: 'Nenhuma linha roda antes de o programa inteiro compilar. É o contrário do Python, que vai rodando linha por linha.' },
        { id: 'c', text: 'Procura erros de digitação nos comentários.', porque: 'O compilador ignora os comentários. Ele confere nomes, tipos e a forma de cada linha do código.' },
        { id: 'd', text: 'Baixa da internet as bibliotecas que faltam.', porque: 'Quem baixa pacotes é o restore do dotnet, um passo separado. O compilador traduz e confere o código.' },
      ]},
      explanation: 'Compilar é traduzir e conferir o programa inteiro de uma vez. Só o que compila roda.',
    },
    {
      id: 'BE2-M1-Q2', type: 'scenario',
      prompt: 'O programa da Lia tem dez linhas. A linha 7 tem um erro de tipo. Ela roda dotnet run. O que aparece?',
      data: { scenarios: [
        { id: 'a', text: 'Só o erro da linha 7, e nada da saída.', correct: true },
        { id: 'b', text: 'A saída das seis primeiras linhas, e o erro.', porque: 'Isso seria o Python. No C# o erro de compilação segura o programa inteiro, inclusive o que vem antes dele.' },
        { id: 'c', text: 'A saída das dez linhas, com a 7 em branco.', porque: 'O compilador não pula linha com erro. Com um erro, nenhuma linha roda.' },
        { id: 'd', text: 'Nada: o terminal fica parado sem mensagem.', porque: 'O compilador sempre diz o que está errado: o arquivo, a linha, a coluna e o código do erro.' },
      ]},
      explanation: 'Com erro de compilação, nada roda. O terminal mostra o erro com a linha e a coluna.',
    },
    {
      id: 'BE2-M1-Q3', type: 'matching',
      prompt: 'Ligue cada diferença ao lado em que ela acontece.',
      data: { pairs: [
        { left: 'O erro de tipo aparece antes de rodar', right: 'C#, tipagem estática' },
        { left: 'O erro de tipo só aparece quando a linha roda', right: 'Python, tipagem dinâmica' },
        { left: 'A variável guarda um tipo só, para sempre', right: 'Variável do C#' },
        { left: 'A variável recebe texto depois de um número', right: 'Variável do Python' },
      ]},
      explanation: 'São as duas diferenças: quando o erro de tipo aparece, e se a variável pode mudar de tipo.',
    },
    {
      id: 'BE2-M1-Q4', type: 'true_false',
      prompt: 'Com var, a variável do C# pode receber um número e depois um texto.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O var não é tipo livre: o compilador olha o primeiro valor e fixa o tipo. Depois de var x = 10, x é int para sempre.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O var só poupa escrever o tipo. Quem decide é o compilador, e a decisão não muda.',
    },
    {
      id: 'BE2-M1-Q5', type: 'scenario',
      prompt: 'O Caio escreveu int idade = Console.ReadLine(); e o compilador recusou. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O ReadLine devolve texto, e não número.', correct: true },
        { id: 'b', text: 'Faltou escrever var no lugar de int.', porque: 'Com var a variável vira texto, e a conta com a idade é que passa a falhar. O que falta é converter com int.Parse.' },
        { id: 'c', text: 'O ReadLine só funciona com Console.Write antes.', porque: 'O ReadLine lê a linha com ou sem pergunta escrita antes. O problema é o tipo do que ele devolve.' },
        { id: 'd', text: 'Idade é palavra reservada do C#.', porque: 'idade é um nome comum. O erro é o CS0029, de tipo: texto não vira int sozinho.' },
      ]},
      explanation: 'O Console.ReadLine devolve string? e o int.Parse converte o texto em número.',
    },
    {
      id: 'BE2-M1-Q6', type: 'true_false',
      prompt: 'Um aviso do compilador, como o CS8600, impede o programa de rodar.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Aviso não segura nada: o programa compila e roda. Só o erro impede.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Aviso é o compilador dizendo que ali pode dar problema — aqui, um nulo onde não se espera nulo.',
    },
    {
      id: 'BE2-M1-Q7', type: 'multiple_choice',
      prompt: 'O que quer dizer o ponto de interrogação em string?',
      data: { options: [
        { id: 'a', text: 'Texto, ou nada.', correct: true },
        { id: 'b', text: 'Um texto que ainda vai ser digitado.', porque: 'O tipo não sabe de teclado. string? quer dizer que o valor pode ser null, venha de onde vier.' },
        { id: 'c', text: 'Um texto com só um caractere.', porque: 'Um caractere é char. O ponto de interrogação diz que o valor pode faltar.' },
        { id: 'd', text: 'Um texto que pode virar número.', porque: 'Nenhum tipo vira outro sozinho. A conversão é int.Parse, à parte.' },
      ]},
      explanation: 'O ? diz que o valor pode ser null. O ?? diz o que usar quando ele for.',
    },
  ],

  /* ── Módulo 2 — Classes ── */
  'm2-teoria': [
    {
      id: 'BE2-M2-Q1', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre classe e objeto?',
      data: { options: [
        { id: 'a', text: 'A classe é o molde; o objeto é feito com ele.', correct: true },
        { id: 'b', text: 'São dois nomes para a mesma coisa.', porque: 'A classe Lanche não é lanche nenhum. Cada new Lanche() é um objeto, com os próprios valores.' },
        { id: 'c', text: 'O objeto é o molde; a classe é feita com ele.', porque: 'É o contrário: escreve-se a classe uma vez, e criam-se quantos objetos se quiser com new.' },
        { id: 'd', text: 'A classe guarda texto e o objeto guarda número.', porque: 'Os dois podem ter qualquer tipo de dado. A diferença é ser molde ou ser feito com o molde.' },
      ]},
      explanation: 'Uma classe, muitos objetos, cada um com os próprios valores.',
    },
    {
      id: 'BE2-M2-Q2', type: 'scenario',
      prompt: 'O programa cria pastel e suco com new Lanche() e muda o preço do pastel para 7. O que acontece com o preço do suco?',
      data: { scenarios: [
        { id: 'a', text: 'Continua o mesmo.', correct: true },
        { id: 'b', text: 'Também vira 7.', porque: 'Cada objeto guarda os próprios valores. Mudar o pastel não encosta no suco.' },
        { id: 'c', text: 'Vira zero.', porque: 'Nada no suco foi mexido. O valor dele continua o que era.' },
        { id: 'd', text: 'O programa não compila.', porque: 'Mudar a propriedade de um objeto é permitido quando ela tem set público.' },
      ]},
      explanation: 'Os valores moram no objeto, e não na classe.',
    },
    {
      id: 'BE2-M2-Q3', type: 'true_false',
      prompt: 'Com um construtor que pede nome e preço, o compilador recusa new Lanche() sem nada.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Escrito o construtor com parâmetros, ele é o único jeito de criar. Sem os dados, o erro é o CS7036.' },
      ]},
      explanation: 'É para isso que o construtor serve: nenhum lanche nasce sem os dados obrigatórios.',
    },
    {
      id: 'BE2-M2-Q4', type: 'scenario',
      prompt: 'A classe tem public int Estoque { get; private set; }. Uma linha fora da classe escreve pastel.Estoque = -5. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O compilador recusa, com o CS0272.', correct: true },
        { id: 'b', text: 'O estoque vira -5.', porque: 'O private set deixa mudar só de dentro da classe. De fora, nem compila.' },
        { id: 'c', text: 'O programa cai ao rodar aquela linha.', porque: 'Não chega a rodar: o compilador pega antes, porque sabe de onde a linha está tentando mudar.' },
        { id: 'd', text: 'A linha é ignorada e o estoque fica igual.', porque: 'O C# não ignora linha. Ou compila e faz, ou recusa e diz por quê.' },
      ]},
      explanation: 'Com private set, de fora se lê; mudar, só pelos métodos da própria classe.',
    },
    {
      id: 'BE2-M2-Q5', type: 'multiple_choice',
      prompt: 'Por que pastel.Descrever() não precisa receber o nome e o preço?',
      data: { options: [
        { id: 'a', text: 'O método enxerga as propriedades do objeto.', correct: true },
        { id: 'b', text: 'O C# adivinha os parâmetros que faltam.', porque: 'O C# não adivinha nada. O método mora dentro da classe e lê os dados do objeto em que foi chamado.' },
        { id: 'c', text: 'Descrever é um método pronto do .NET.', porque: 'Descrever foi escrito na classe Lanche. O que ele usa são as propriedades do pastel.' },
        { id: 'd', text: 'Os parâmetros vêm do construtor de novo.', porque: 'O construtor roda uma vez, no new. Depois disso os dados estão guardados nas propriedades.' },
      ]},
      explanation: 'Chamar pastel.Descrever() é chamar o método sobre o pastel, com os dados dele.',
    },
    {
      id: 'BE2-M2-Q6', type: 'true_false',
      prompt: 'Um método void devolve um valor para quem o chamou.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'void quer dizer que o método não devolve nada: ele só faz alguma coisa, como tirar do estoque.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Quem devolve escreve o tipo do valor na frente do nome, e usa return.',
    },
    {
      id: 'BE2-M2-Q7', type: 'ordering',
      prompt: 'Ordene o que acontece em var p = new Lanche("Pastel", 6); seguido de Console.WriteLine(p.Descrever());',
      data: { items: [
        { id: 'a', text: 'O new cria o objeto', order: 1 },
        { id: 'b', text: 'O construtor guarda nome e preço', order: 2 },
        { id: 'c', text: 'A variável p passa a apontar para ele', order: 3 },
        { id: 'd', text: 'O Descrever lê as propriedades de p', order: 4 },
        { id: 'e', text: 'O texto aparece no terminal', order: 5 },
      ]},
      explanation: 'O construtor roda dentro do new, antes de a variável receber o objeto pronto.',
    },
  ],

  /* ── Módulo 3 — Interface e herança ── */
  'm3-teoria': [
    {
      id: 'BE2-M3-Q1', type: 'multiple_choice',
      prompt: 'O que uma interface diz sobre a classe que a implementa?',
      data: { options: [
        { id: 'a', text: 'O que ela precisa ter, e não como.', correct: true },
        { id: 'b', text: 'Como cada método deve ser escrito por dentro.', porque: 'A interface só lista o que existe. Como funciona é escrito em cada classe.' },
        { id: 'c', text: 'Quais dados a classe guarda e em que ordem.', porque: 'A interface promete membros, e não arrumação de dados. Cada classe guarda do seu jeito.' },
        { id: 'd', text: 'De qual classe ela herda o código.', porque: 'Isso é a classe base. A interface não traz código: é só a lista do que se promete.' },
      ]},
      explanation: 'A interface é um contrato: quem implementa promete ter cada item da lista.',
    },
    {
      id: 'BE2-M3-Q2', type: 'scenario',
      prompt: 'A classe Pastel diz que implementa IVendavel, mas esqueceu o método Preco(). O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O compilador recusa, com o CS0535.', correct: true },
        { id: 'b', text: 'O pastel passa a custar zero.', porque: 'O C# não inventa o método que falta. O programa nem compila.' },
        { id: 'c', text: 'O programa cai quando alguém chama Preco().', porque: 'O erro é pego antes de rodar: o compilador confere a promessa da interface.' },
        { id: 'd', text: 'O Pastel usa o Preco() de outra classe.', porque: 'Classes que implementam a mesma interface não emprestam código umas às outras.' },
      ]},
      explanation: 'Prometer a interface e não cumprir é erro de compilação.',
    },
    {
      id: 'BE2-M3-Q3', type: 'true_false',
      prompt: 'Uma classe do C# pode herdar de duas classes base ao mesmo tempo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A herança é de uma base só. O que pode ser vários são as interfaces implementadas.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Uma base, quantas interfaces se quiser.',
    },
    {
      id: 'BE2-M3-Q4', type: 'multiple_choice',
      prompt: 'Para que serve o : base(nome) no construtor da classe filha?',
      data: { options: [
        { id: 'a', text: 'Passar o nome ao construtor da mãe.', correct: true },
        { id: 'b', text: 'Criar uma segunda propriedade Nome na filha.', porque: 'A filha já tem o Nome da mãe. O base só entrega o valor para quem o guarda.' },
        { id: 'c', text: 'Dizer de qual interface a filha é.', porque: 'A interface vai depois dos dois pontos na linha da classe. O base é do construtor.' },
        { id: 'd', text: 'Apagar o construtor da mãe.', porque: 'O construtor da mãe continua, e é justamente ele que o base chama.' },
      ]},
      explanation: 'O nome fica guardado num lugar só, na mãe, e cada filha o entrega a ela.',
    },
    {
      id: 'BE2-M3-Q5', type: 'scenario',
      prompt: 'A lista tem um Pastel e um Suco, os dois filhos de Lanche, e o laço chama l.Preco() em cada um. Que conta roda?',
      data: { scenarios: [
        { id: 'a', text: 'A de cada um: a do Pastel e a do Suco.', correct: true },
        { id: 'b', text: 'A do Lanche, para os dois.', porque: 'O Preco() do Lanche é abstract, sem conta nenhuma. Quem responde é o override de cada filha.' },
        { id: 'c', text: 'A do primeiro da lista, para os dois.', porque: 'Cada objeto responde com a própria conta, qualquer que seja a posição na lista.' },
        { id: 'd', text: 'Nenhuma: a lista é de Lanche e não compila.', porque: 'Uma lista de Lanche aceita qualquer filho dele. É o que deixa o laço ser um só.' },
      ]},
      explanation: 'É o polimorfismo: uma chamada só, e cada objeto responde do seu jeito.',
    },
    {
      id: 'BE2-M3-Q6', type: 'true_false',
      prompt: 'new Lanche() funciona mesmo quando Lanche é uma classe abstract.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Classe abstrata não se cria sozinha. Cria-se uma filha dela, como Pastel ou Suco.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A classe abstrata é a base de uma família, e não um objeto que exista sozinho.',
    },
    {
      id: 'BE2-M3-Q7', type: 'matching',
      prompt: 'Ligue cada palavra ao que ela faz.',
      data: { pairs: [
        { left: 'interface', right: 'Lista o que a classe promete ter' },
        { left: 'abstract', right: 'Marca o que só a filha completa' },
        { left: 'override', right: 'Escreve na filha o método da mãe' },
        { left: ': base(...)', right: 'Chama o construtor da mãe' },
      ]},
      explanation: 'Interface promete; abstract deixa para a filha; override cumpre; base chama a mãe.',
    },
  ],

  /* ── Módulo 4 — Exceções ── */
  'm4-teoria': [
    {
      id: 'BE2-M4-Q1', type: 'multiple_choice',
      prompt: 'Por que int.Parse("três") compila e mesmo assim dá errado?',
      data: { options: [
        { id: 'a', text: 'O texto só é conhecido rodando.', correct: true },
        { id: 'b', text: 'O compilador não conhece o int.Parse.', porque: 'Conhece, e confere que ele recebe texto e devolve int. O que ele não sabe é qual texto vai chegar.' },
        { id: 'c', text: 'Faltou um ponto e vírgula na linha.', porque: 'Erro de forma o compilador pegaria. Esse aparece só rodando, com a palavra na mão.' },
        { id: 'd', text: 'O C# não aceita acento em texto.', porque: 'Aceita. O problema é que "três" não é um número, com ou sem acento.' },
      ]},
      explanation: 'O compilador confere tipos. O que depende do valor só aparece ao rodar, como exceção.',
    },
    {
      id: 'BE2-M4-Q2', type: 'true_false',
      prompt: 'Uma exceção que ninguém trata derruba o programa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Sem catch, o programa para ali, e o terminal mostra Unhandled exception com o tipo e a linha.' },
      ]},
      explanation: 'O que vinha depois da linha da exceção não roda.',
    },
    {
      id: 'BE2-M4-Q3', type: 'scenario',
      prompt: 'O programa tem try com int.Parse e um catch (FormatException). A pessoa digita 5. O que roda?',
      data: { scenarios: [
        { id: 'a', text: 'Só o try, e o catch é pulado.', correct: true },
        { id: 'b', text: 'O try e depois o catch.', porque: 'O catch só roda se a exceção que ele pega acontecer. Com 5, nada deu errado.' },
        { id: 'c', text: 'Só o catch.', porque: 'O try sempre roda primeiro. O catch é o plano B.' },
        { id: 'd', text: 'Nada: o try espera um erro.', porque: 'O try roda normalmente. Ele só marca o trecho que pode dar errado.' },
      ]},
      explanation: 'Sem exceção, o catch não roda.',
    },
    {
      id: 'BE2-M4-Q4', type: 'multiple_choice',
      prompt: 'Por que pegar catch (FormatException) é melhor do que um catch que pega tudo?',
      data: { options: [
        { id: 'a', text: 'Não esconde os erros que ninguém previu.', correct: true },
        { id: 'b', text: 'Porque o catch genérico não compila.', porque: 'Compila. O problema é que ele trata do mesmo jeito um texto errado e um defeito no código.' },
        { id: 'c', text: 'Porque é mais rápido de rodar.', porque: 'A diferença não é velocidade. É qual erro fica escondido.' },
        { id: 'd', text: 'Porque a FormatException não para o programa.', porque: 'Para, se ninguém tratar. O catch específico trata essa e deixa as outras aparecerem.' },
      ]},
      explanation: 'O catch certo trata o que se esperava, e deixa o inesperado aparecer para ser consertado.',
    },
    {
      id: 'BE2-M4-Q5', type: 'scenario',
      prompt: 'O método Vender da cantina recebe mais do que há no estoque. Quem deve escrever o aviso na tela?',
      data: { scenarios: [
        { id: 'a', text: 'Quem chamou, ao pegar a exceção.', correct: true },
        { id: 'b', text: 'O próprio Vender, com Console.WriteLine.', porque: 'A classe não sabe se está num terminal ou num servidor. Ela recusa com throw; quem chamou decide o aviso.' },
        { id: 'c', text: 'O .NET, sozinho.', porque: 'Estoque é regra da cantina, e não do .NET. Sem throw, o estoque ficaria negativo em silêncio.' },
        { id: 'd', text: 'Ninguém: basta não vender.', porque: 'Sem aviso, quem pediu não sabe por que não recebeu. A exceção leva o motivo junto.' },
      ]},
      explanation: 'A classe recusa; quem a usa decide o que fazer com a recusa.',
    },
    {
      id: 'BE2-M4-Q6', type: 'true_false',
      prompt: 'Uma exceção própria, como EstoqueInsuficienteException, precisa herdar de Exception.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Só o que herda de Exception pode ser lançado com throw e pego com catch.' },
      ]},
      explanation: 'Herdando, ela ganha a mensagem e entra na família que o throw e o catch conhecem.',
    },
    {
      id: 'BE2-M4-Q7', type: 'ordering',
      prompt: 'Ordene o que acontece quando Vender(5) encontra só 2 no estoque, dentro de um try.',
      data: { items: [
        { id: 'a', text: 'O Vender confere o estoque', order: 1 },
        { id: 'b', text: 'O throw lança a exceção', order: 2 },
        { id: 'c', text: 'O resto do Vender não roda', order: 3 },
        { id: 'd', text: 'O catch de quem chamou pega', order: 4 },
        { id: 'e', text: 'O programa continua depois do catch', order: 5 },
      ]},
      explanation: 'O throw interrompe o método na hora, e a exceção sobe até o primeiro catch que a pega.',
    },
  ],

  /* ── Módulo 5 — Uma API em C# ── */
  'm5-teoria': [
    {
      id: 'BE2-M5-Q1', type: 'multiple_choice',
      prompt: 'O que faz a linha app.Run() de uma Minimal API?',
      data: { options: [
        { id: 'a', text: 'Abre a porta e fica esperando pedidos.', correct: true },
        { id: 'b', text: 'Roda cada rota uma vez e termina.', porque: 'As rotas só rodam quando chega um pedido para elas. O app.Run não termina até o Ctrl+C.' },
        { id: 'c', text: 'Compila o programa.', porque: 'Quem compila é o dotnet, antes. O app.Run já é o programa rodando.' },
        { id: 'd', text: 'Manda um pedido de teste para o servidor.', porque: 'Quem manda pedido é o cliente. O servidor só espera e responde.' },
      ]},
      explanation: 'Depois do app.Run o terminal fica ocupado: o servidor está de pé.',
    },
    {
      id: 'BE2-M5-Q2', type: 'scenario',
      prompt: 'A rota é /lanches/{id:int}. Chega GET /lanches/9, e não há lanche 9. O que a rota deve responder?',
      data: { scenarios: [
        { id: 'a', text: '404, com Results.NotFound().', correct: true },
        { id: 'b', text: '200 com o corpo vazio.', porque: '200 quer dizer que deu certo. Quem lê acharia que o lanche 9 existe e está em branco.' },
        { id: 'c', text: '500, porque deu erro.', porque: '500 é defeito no servidor. Pedir o que não existe é um pedido normal, com resposta própria.' },
        { id: 'd', text: '201, porque o lanche vai ser criado.', porque: 'GET só lê. Quem cria é o POST.' },
      ]},
      explanation: 'O 404 diz exatamente o que houve: o que se pediu não existe.',
    },
    {
      id: 'BE2-M5-Q3', type: 'matching',
      prompt: 'Ligue cada operação ao método do pedido.',
      data: { pairs: [
        { left: 'Ler um ou todos', right: 'GET' },
        { left: 'Criar um novo', right: 'POST' },
        { left: 'Mudar os dados de um', right: 'PUT' },
        { left: 'Apagar um', right: 'DELETE' },
      ]},
      explanation: 'São as quatro operações do CRUD, uma para cada método.',
    },
    {
      id: 'BE2-M5-Q4', type: 'true_false',
      prompt: 'Num POST, quem pede escolhe o id do lanche novo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O servidor dá o id. Deixar o cliente escolher abre a porta para dois lanches com o mesmo id.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O servidor dá o id e o devolve no 201, com o endereço no Location.',
    },
    {
      id: 'BE2-M5-Q5', type: 'scenario',
      prompt: 'O POST chega com o nome vazio. O que o servidor deve fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Responder 400 dizendo que falta o nome.', correct: true },
        { id: 'b', text: 'Guardar assim mesmo e responder 201.', porque: 'Um lanche sem nome entra na lista e confunde todo mundo depois. Recusar na porta é mais barato.' },
        { id: 'c', text: 'Responder 404.', porque: '404 é o que não existe. Aqui o pedido chegou certo à rota e veio com dado errado: é 400.' },
        { id: 'd', text: 'Não responder nada.', porque: 'Quem pediu fica esperando sem saber o que fazer. A resposta com a mensagem é o que deixa consertar.' },
      ]},
      explanation: 'O 400 com uma mensagem diz o que consertar no pedido.',
    },
    {
      id: 'BE2-M5-Q6', type: 'true_false',
      prompt: 'Uma classe com a propriedade Nome aparece no JSON como "nome", com minúscula.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O ASP.NET escreve os nomes com a primeira letra minúscula, que é o costume do JSON. E lê o pedido com qualquer uma das duas.' },
      ]},
      explanation: 'No C# a propriedade é Nome; no JSON que viaja, é nome.',
    },
    {
      id: 'BE2-M5-Q7', type: 'multiple_choice',
      prompt: 'O que quer dizer a resposta 204 No Content a um DELETE?',
      data: { options: [
        { id: 'a', text: 'Deu certo, e não há nada a devolver.', correct: true },
        { id: 'b', text: 'O lanche não foi encontrado.', porque: 'Não encontrado é 404. O 204 diz que a operação deu certo.' },
        { id: 'c', text: 'O servidor ainda vai apagar depois.', porque: 'Quando o 204 chega, o lanche já saiu. O corpo vem vazio porque não há o que mostrar.' },
        { id: 'd', text: 'O pedido veio sem corpo e foi recusado.', porque: 'DELETE não precisa de corpo. Recusar seria 400.' },
      ]},
      explanation: 'O 204 é a resposta comum ao PUT e ao DELETE que deram certo.',
    },
  ],

  /* ── Módulo 6 — Injeção de dependência ── */
  'm6-teoria': [
    {
      id: 'BE2-M6-Q1', type: 'multiple_choice',
      prompt: 'Na injeção de dependência, quem entrega à rota o repositório de que ela precisa?',
      data: { options: [
        { id: 'a', text: 'O contêiner do ASP.NET.', correct: true },
        { id: 'b', text: 'A própria rota, com new.', porque: 'É o que a injeção evita. A rota só pede, como parâmetro.' },
        { id: 'c', text: 'Uma variável solta no começo do arquivo.', porque: 'Era o jeito antes da injeção. Aí trocar o repositório pedia mexer em toda rota.' },
        { id: 'd', text: 'O cliente, no corpo do pedido.', porque: 'O cliente manda dados, e não objetos do servidor. O repositório mora do lado de cá.' },
      ]},
      explanation: 'Registra-se no contêiner uma vez; cada rota pede, e o ASP.NET entrega.',
    },
    {
      id: 'BE2-M6-Q2', type: 'scenario',
      prompt: 'A rota pede IRepositorioDeLanches, mas ninguém escreveu o AddSingleton. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O primeiro pedido responde 500.', correct: true },
        { id: 'b', text: 'O compilador recusa o programa.', porque: 'O compilador não sabe o que o contêiner vai ter. O programa compila e sobe.' },
        { id: 'c', text: 'A rota recebe null e responde vazio.', porque: 'O ASP.NET não entrega null. Ele acha que o parâmetro vem do corpo, e o GET não tem corpo.' },
        { id: 'd', text: 'O ASP.NET cria o repositório sozinho.', porque: 'Ele não escolhe por você qual classe implementa a interface. Sem registro, não há o que entregar.' },
      ]},
      explanation: 'A mensagem é Body was inferred: o ASP.NET procurou no corpo o que devia estar no contêiner.',
    },
    {
      id: 'BE2-M6-Q3', type: 'true_false',
      prompt: 'Com a rota pedindo a interface, trocar a lista por um banco muda só o registro.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'As rotas só conhecem a interface. A linha do registro é a única que diz qual classe responde.' },
      ]},
      explanation: 'É a vantagem de pedir pela interface: quem está do outro lado pode mudar sem as rotas saberem.',
    },
    {
      id: 'BE2-M6-Q4', type: 'matching',
      prompt: 'Ligue cada tempo de vida ao que ele faz.',
      data: { pairs: [
        { left: 'Singleton', right: 'Um só, enquanto o servidor estiver de pé' },
        { left: 'Scoped', right: 'Um novo a cada pedido' },
        { left: 'Transient', right: 'Um novo cada vez que alguém pede' },
      ]},
      explanation: 'O tempo de vida diz por quanto tempo o contêiner guarda o objeto que entrega.',
    },
    {
      id: 'BE2-M6-Q5', type: 'scenario',
      prompt: 'O repositório na memória foi registrado com AddScoped. O POST cria um lanche, e o GET seguinte não o mostra. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Cada pedido recebeu um repositório novo.', correct: true },
        { id: 'b', text: 'O POST não chamou SaveChanges.', porque: 'SaveChanges é do banco. Aqui a lista mora no objeto, e o objeto morreu no fim do pedido.' },
        { id: 'c', text: 'O GET está com a rota errada.', porque: 'O GET responde, só que com a lista de um repositório que acabou de nascer.' },
        { id: 'd', text: 'O servidor reiniciou entre os pedidos.', porque: 'Não reiniciou. Com Scoped, cada pedido ganha o seu objeto, mesmo com o servidor de pé.' },
      ]},
      explanation: 'Repositório que guarda na memória precisa viver tanto quanto o servidor: Singleton.',
    },
    {
      id: 'BE2-M6-Q6', type: 'true_false',
      prompt: 'O contexto do Entity Framework costuma ser Scoped porque quem guarda os dados é o banco.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O AddDbContext registra como Scoped. Cada pedido abre o seu, e o banco é que guarda de um pedido para o outro.' },
      ]},
      explanation: 'Com banco, o objeto pode morrer a cada pedido: o dado não morava nele.',
    },
    {
      id: 'BE2-M6-Q7', type: 'multiple_choice',
      prompt: 'O que é uma dependência, aqui?',
      data: { options: [
        { id: 'a', text: 'Algo de que uma parte precisa para trabalhar.', correct: true },
        { id: 'b', text: 'Um pacote baixado da internet.', porque: 'Pacote também é chamado de dependência no projeto, mas aqui é o objeto que a rota usa, como o repositório.' },
        { id: 'c', text: 'Uma rota que só funciona depois de outra.', porque: 'As rotas não dependem umas das outras. Elas dependem do que usam, como o lugar onde os dados estão.' },
        { id: 'd', text: 'Um erro que aparece por causa de outro.', porque: 'Isso é erro em cascata. Dependência é o que a rota precisa receber.' },
      ]},
      explanation: 'A rota de lanches depende de um lugar onde os lanches estão. A injeção entrega esse lugar.',
    },
  ],

  /* ── Módulo 7 — O banco pelo ORM ── */
  'm7-teoria': [
    {
      id: 'BE2-M7-Q1', type: 'multiple_choice',
      prompt: 'O que um ORM faz?',
      data: { options: [
        { id: 'a', text: 'Traduz entre classes do C# e tabelas do banco.', correct: true },
        { id: 'b', text: 'Guarda os dados na memória, sem banco.', porque: 'O ORM fala com um banco de verdade. Ele só poupa escrever o SQL à mão.' },
        { id: 'c', text: 'Cria o servidor e as rotas da API.', porque: 'Isso é o ASP.NET. O ORM é a ponte entre os objetos e as tabelas.' },
        { id: 'd', text: 'Proíbe o uso de SQL no programa.', porque: 'O SQL continua existindo, e o terminal o mostra. Quem o escreve passa a ser o ORM.' },
      ]},
      explanation: 'Classe vira tabela, objeto vira linha, e a consulta se escreve em C#.',
    },
    {
      id: 'BE2-M7-Q2', type: 'scenario',
      prompt: 'O POST faz db.Lanches.Add(novo) e responde 201, mas esqueceu o SaveChanges. O GET seguinte mostra o lanche?',
      data: { scenarios: [
        { id: 'a', text: 'Não: ele nunca chegou ao banco.', correct: true },
        { id: 'b', text: 'Sim: o Add já grava.', porque: 'O Add só anota. Quem manda o INSERT ao banco é o SaveChanges.' },
        { id: 'c', text: 'Sim, mas só até reiniciar.', porque: 'Nem isso: cada pedido tem o seu contexto, e a anotação morreu com o do POST.' },
        { id: 'd', text: 'O programa não compila sem o SaveChanges.', porque: 'Compila e responde 201. É o erro mais calado que há: tudo parece certo.' },
      ]},
      explanation: 'Add anota; SaveChanges grava. Sem o segundo, o 201 é de mentira.',
    },
    {
      id: 'BE2-M7-Q3', type: 'true_false',
      prompt: 'Uma consulta como db.Lanches.Where(l => l.Preco < 6) vira SQL e roda no banco.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O Entity Framework traduz o Where num SELECT com WHERE, e o terminal mostra o SQL que foi mandado.' },
      ]},
      explanation: 'O banco é quem filtra; o C# só descreveu o filtro.',
    },
    {
      id: 'BE2-M7-Q4', type: 'matching',
      prompt: 'Ligue cada peça do Entity Framework ao que ela é no banco.',
      data: { pairs: [
        { left: 'A classe que herda de DbContext', right: 'O banco inteiro' },
        { left: 'Uma propriedade DbSet', right: 'Uma tabela' },
        { left: 'Um objeto Lanche', right: 'Uma linha' },
        { left: 'A propriedade Id', right: 'A chave primária' },
      ]},
      explanation: 'É a ponte do ORM, peça por peça.',
    },
    {
      id: 'BE2-M7-Q5', type: 'scenario',
      prompt: 'O servidor guarda os lanches numa List. Ele é parado com Ctrl+C e sobe de novo. O que sobrou?',
      data: { scenarios: [
        { id: 'a', text: 'Só os lanches escritos no código.', correct: true },
        { id: 'b', text: 'Todos os lanches criados pelo POST.', porque: 'A lista mora na memória, e a memória é devolvida quando o programa para.' },
        { id: 'c', text: 'Nada, nem os do código.', porque: 'Os do código são criados de novo a cada subida. O que some é o que veio pelos pedidos.' },
        { id: 'd', text: 'Os criados até o último GET.', porque: 'O GET não guarda nada. A memória inteira some no Ctrl+C.' },
      ]},
      explanation: 'Memória é volátil. Para durar, o dado precisa ir para um arquivo, como o banco.',
    },
    {
      id: 'BE2-M7-Q6', type: 'true_false',
      prompt: 'O EnsureCreated apaga a tabela e cria de novo a cada vez que o servidor sobe.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Ele só cria o que não existe. Na segunda subida vê a tabela lá e não mexe em nada.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'É por isso que o dado sobrevive a subir o servidor de novo.',
    },
    {
      id: 'BE2-M7-Q7', type: 'ordering',
      prompt: 'Ordene a demonstração da persistência ao examinador.',
      data: { items: [
        { id: 'a', text: 'dotnet run sobe o servidor', order: 1 },
        { id: 'b', text: 'O cliente cria um lanche pelo POST', order: 2 },
        { id: 'c', text: 'Ctrl+C para o servidor', order: 3 },
        { id: 'd', text: 'dotnet run sobe de novo', order: 4 },
        { id: 'e', text: 'O GET mostra o lanche criado', order: 5 },
      ]},
      explanation: 'Só vale como prova se o GET vier depois de o servidor ter parado e voltado.',
    },
  ],

  /* ── Módulo 8 — Testes automatizados ── */
  'm8-teoria': [
    {
      id: 'BE2-M8-Q1', type: 'multiple_choice',
      prompt: 'O que um teste automatizado faz?',
      data: { options: [
        { id: 'a', text: 'Roda o código e confere o resultado sozinho.', correct: true },
        { id: 'b', text: 'Mostra o programa para alguém conferir.', porque: 'Conferir olhando é o teste manual. O automatizado confere com um Assert, sem ninguém olhar.' },
        { id: 'c', text: 'Conserta o código quando acha um erro.', porque: 'O teste só acusa. Quem conserta é quem lê a mensagem.' },
        { id: 'd', text: 'Compila o programa mais depressa.', porque: 'Testar não muda a compilação. É um programa que confere outro.' },
      ]},
      explanation: 'Escreve-se uma vez, e roda inteiro com dotnet test sempre que o código mudar.',
    },
    {
      id: 'BE2-M8-Q2', type: 'scenario',
      prompt: 'O teste mostra Expected: 8 e Actual: 9. O que isso diz?',
      data: { scenarios: [
        { id: 'a', text: 'O teste esperava 8, e o código deu 9.', correct: true },
        { id: 'b', text: 'O código esperava 8, e o teste deu 9.', porque: 'Quem espera é o teste. O Actual é o que o código devolveu.' },
        { id: 'c', text: 'Faltaram 8 testes de 9.', porque: 'Os números são do valor conferido, e não da contagem de testes.' },
        { id: 'd', text: 'O teste está errado e deve ser apagado.', porque: 'Talvez esteja, talvez não. Primeiro se descobre qual dos dois está certo.' },
      ]},
      explanation: 'Expected é o que o teste esperava; Actual é o que de fato veio.',
    },
    {
      id: 'BE2-M8-Q3', type: 'true_false',
      prompt: 'No Assert.Equal, o valor esperado vem primeiro.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É Assert.Equal(esperado, obtido). Trocar a ordem faz a mensagem de falha mostrar os dois trocados.' },
      ]},
      explanation: 'Na ordem certa, o Expected e o Actual da mensagem dizem a verdade.',
    },
    {
      id: 'BE2-M8-Q4', type: 'scenario',
      prompt: 'A classe Calculadora no projeto do clube não tem public. O teste, no projeto de testes, faz new Calculadora(). O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O compilador recusa, com o CS0122.', correct: true },
        { id: 'b', text: 'O teste passa sem conferir nada.', porque: 'Nem chega a rodar: sem public a classe é internal, e outro projeto não a enxerga.' },
        { id: 'c', text: 'O teste falha com Expected e Actual.', porque: 'Falha de Assert é ao rodar. Este erro é de compilação, antes de qualquer teste.' },
        { id: 'd', text: 'Nada: classes sem public são públicas.', porque: 'Sem nada escrito, a classe é internal: só o próprio projeto a vê.' },
      ]},
      explanation: 'Os testes moram em outro projeto. O que se testa precisa ser public.',
    },
    {
      id: 'BE2-M8-Q5', type: 'multiple_choice',
      prompt: 'Para que serve o [Theory] com várias linhas de [InlineData]?',
      data: { options: [
        { id: 'a', text: 'Rodar o mesmo teste com dados diferentes.', correct: true },
        { id: 'b', text: 'Marcar um teste que ainda não funciona.', porque: 'Teste ainda não pronto se marca de outro jeito. O Theory roda de verdade, uma vez por linha.' },
        { id: 'c', text: 'Explicar em texto o que o teste confere.', porque: 'O InlineData leva valores, e não explicação. Cada linha é um caso.' },
        { id: 'd', text: 'Juntar todos os testes num só resultado.', porque: 'É o contrário: cada InlineData conta como um teste separado.' },
      ]},
      explanation: 'Três linhas de InlineData são três testes, e a falha diz com quais valores.',
    },
    {
      id: 'BE2-M8-Q6', type: 'true_false',
      prompt: 'Um teste que passa com qualquer código, certo ou errado, protege o programa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Um teste que nunca falha não acusa nada. Estragar o código de propósito é como se descobre isso.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O teste existe para falhar no dia em que o código quebrar.',
    },
    {
      id: 'BE2-M8-Q7', type: 'scenario',
      prompt: 'A regra é que vender zero é recusado. Que teste confere isso?',
      data: { scenarios: [
        { id: 'a', text: 'Assert.Throws com a venda de zero.', correct: true },
        { id: 'b', text: 'Assert.Equal(0, estoque) depois de vender zero.', porque: 'Isso confere o estoque, e passaria mesmo se a venda de zero fosse aceita em silêncio.' },
        { id: 'c', text: 'Um teste sem Assert, que só chama Vender(0).', porque: 'Sem Assert nada é conferido. E se o Vender lançar, o teste cai em vez de passar.' },
        { id: 'd', text: 'Assert.Throws com a venda de 3.', porque: 'Vender 3 é permitido. O teste falharia mesmo com a regra certa.' },
      ]},
      explanation: 'A recusa é comportamento, e o Assert.Throws confere que ela acontece.',
    },
  ],
};
