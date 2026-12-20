import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-SI002 C++.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é o programa que compila
 * e faz a coisa errada pelo jeito do C: a função que recebe cópia, o campo
 * aberto, o vetor que alguém chutou, o new sem delete no caminho do erro, o
 * laço dentro do laço que não termina com os dados de verdade.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_CPP: Record<string, Question[]> = {
  /* ── Módulo 1 — Do C ao C++ ── */
  'm1-teoria': [
    {
      id: 'SI2-M1-Q1', type: 'multiple_choice',
      prompt: 'Como um programa em C++ chega a rodar?',
      data: { options: [
        { id: 'a', text: 'O g++ traduz tudo e grava um executável.', correct: true },
        { id: 'b', text: 'O g++ roda o .cpp uma linha por vez.', porque: 'Isso é o que um interpretador faz. O g++ é compilador, como o gcc: traduz o programa inteiro antes.' },
        { id: 'c', text: 'O navegador lê o .cpp e mostra o resultado.', porque: 'O .cpp não roda direto em lugar nenhum: precisa virar executável antes.' },
        { id: 'd', text: 'O ./cantina compila e roda na mesma hora.', porque: 'O ./cantina só roda o que o g++ já gravou. Mudou o código, é preciso compilar de novo.' },
      ]},
      explanation: 'O C++ é compilado como o C: g++ traduz e grava o executável, e o ./cantina roda esse arquivo.',
    },
    {
      id: 'SI2-M1-Q2', type: 'scenario',
      prompt: 'O g++ diz "‘cout’ was not declared in this scope; did you mean ‘std::cout’?". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Escrever std:: antes do cout.', correct: true },
        { id: 'b', text: 'Trocar o cout por printf.', porque: 'O printf também funciona, mas não é o que a mensagem pede: o cout existe, só mora em outro lugar.' },
        { id: 'c', text: 'Declarar uma variável chamada cout.', porque: 'O cout é da biblioteca, e já está declarado lá dentro de std. Uma variável sua não escreveria na tela.' },
        { id: 'd', text: 'Compilar com o gcc em vez do g++.', porque: 'O gcc é para C e não conhece o cout de jeito nenhum.' },
      ]},
      explanation: 'O cout mora em std. A própria mensagem sugere o nome completo, std::cout.',
    },
    {
      id: 'SI2-M1-Q3', type: 'multiple_choice',
      prompt: 'Com a entrada "pastel de queijo", o que o std::cin >> pedido guarda num std::string?',
      data: { options: [
        { id: 'a', text: 'pastel', correct: true },
        { id: 'b', text: 'pastel de queijo', porque: 'O cin >> para no primeiro espaço. Para ler a linha inteira é o std::getline.' },
        { id: 'c', text: 'Nada, porque o texto tem espaço.', porque: 'Ele lê, sim: lê a primeira palavra e deixa o resto esperando na entrada.' },
        { id: 'd', text: 'queijo', porque: 'Ele lê do começo, e para no primeiro espaço.' },
      ]},
      explanation: 'O cin >> lê uma palavra. A linha inteira, com espaços, vem pelo std::getline.',
    },
    {
      id: 'SI2-M1-Q4', type: 'scenario',
      prompt: 'A função void reajustar(int preco) soma 2 ao preco, mas o preço de quem chamou continua igual. Qual é o conserto do C++?',
      data: { scenarios: [
        { id: 'a', text: 'Receber int& preco.', correct: true },
        { id: 'b', text: 'Devolver o preco com return e não mudar mais nada.', porque: 'Devolver funciona se quem chama guardar o resultado; a chamada de agora joga fora. A referência faz a função mexer na variável de fora.' },
        { id: 'c', text: 'Declarar o preco como const.', porque: 'O const proíbe mudar. A função continuaria recebendo uma cópia, e ainda não poderia somar.' },
        { id: 'd', text: 'Escrever preco = preco + 2 duas vezes.', porque: 'Somar duas vezes na cópia continua sendo somar na cópia.' },
      ]},
      explanation: 'Com int&, o parâmetro é outro nome para a variável de quem chamou, e mudar um muda o outro.',
    },
    {
      id: 'SI2-M1-Q5', type: 'true_false',
      prompt: 'Depois de int& r = x;, existem duas variáveis com o mesmo valor.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Existe uma só: r é outro nome para x. Mudar r é mudar x.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A referência é um apelido. Não há cópia nenhuma: os dois nomes são a mesma variável.',
    },
    {
      id: 'SI2-M1-Q6', type: 'matching',
      prompt: 'Ligue o que o C++ acrescenta ao defeito do C que ele evita.',
      data: { pairs: [
        { left: 'Classe com campos privados', right: 'Número sem sentido posto por qualquer linha' },
        { left: 'std::vector', right: 'Vetor com o tamanho que alguém chutou' },
        { left: 'Modelo', right: 'A mesma conta escrita para cada tipo' },
        { left: 'Ponteiro inteligente', right: 'O free esquecido num caminho de erro' },
      ]},
      explanation: 'Cada novidade do C++ responde a um defeito que a CC-SI001 mostrou.',
    },
    {
      id: 'SI2-M1-Q7', type: 'scenario',
      prompt: 'O programa lê a mesa com std::cin >> mesa e, logo depois, o pedido com std::getline. O pedido sai vazio. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Sobrou o Enter da linha da mesa.', correct: true },
        { id: 'b', text: 'O getline não lê depois de um número.', porque: 'Lê, sim: o problema é o que ficou na entrada antes dele.' },
        { id: 'c', text: 'O std::string ainda não tinha tamanho.', porque: 'O std::string cresce sozinho conforme o que entra.' },
        { id: 'd', text: 'O getline lê só a última linha da entrada.', porque: 'Ele lê a próxima linha, que no caso é o resto vazio da linha da mesa.' },
      ]},
      explanation: 'O cin >> para antes do Enter, e o getline lê até ele. O std::cin >> std::ws pula esse Enter.',
    },
    {
      id: 'SI2-M1-Q8', type: 'true_false',
      prompt: 'Quase todo programa em C também compila como C++.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O C++ nasceu do C e manteve quase tudo dele. O que ele traz é o que vem a mais.' },
      ]},
      explanation: 'O C++ é o C com classes, modelos, referências e uma biblioteca maior.',
    },
  ],

  /* ── Módulo 2 — Classes ── */
  'm2-teoria': [
    {
      id: 'SI2-M2-Q1', type: 'multiple_choice',
      prompt: 'Na cantina, qual é a diferença entre Produto e pastel?',
      data: { options: [
        { id: 'a', text: 'Produto é a classe; pastel, um objeto dela.', correct: true },
        { id: 'b', text: 'Os dois são classes de tamanhos diferentes.', porque: 'Produto descreve o que todo produto tem; o pastel é uma coisa feita com esse molde.' },
        { id: 'c', text: 'Produto é o objeto; pastel, a classe.', porque: 'É o contrário: o molde é a classe, e cada produto da vitrine é um objeto.' },
        { id: 'd', text: 'Não há diferença: são dois nomes.', porque: 'Pode haver muitos objetos da mesma classe, cada um com seus dados.' },
      ]},
      explanation: 'A classe descreve os dados e os métodos; cada objeto tem os seus próprios valores.',
    },
    {
      id: 'SI2-M2-Q2', type: 'scenario',
      prompt: 'O g++ recusa pastel.estoque = -3 com "is private within this context". O que isso quer dizer?',
      data: { scenarios: [
        { id: 'a', text: 'Só a classe pode mexer no estoque.', correct: true },
        { id: 'b', text: 'O estoque não pode ser negativo.', porque: 'O g++ não confere o valor: recusaria também estoque = 5 escrito de fora.' },
        { id: 'c', text: 'Falta declarar o estoque.', porque: 'Ele existe; só não pode ser alcançado daquela linha.' },
        { id: 'd', text: 'O pastel ainda não foi criado.', porque: 'O objeto existe. O que o g++ protege é o campo dele.' },
      ]},
      explanation: 'Campo privado só muda pelos métodos da própria classe, e quem garante é o compilador.',
    },
    {
      id: 'SI2-M2-Q3', type: 'true_false',
      prompt: 'Numa class, o que vem antes do public: é privado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Numa class, tudo começa privado até aparecer um public:. Na struct é o contrário.' },
      ]},
      explanation: 'class começa privada; struct começa pública.',
    },
    {
      id: 'SI2-M2-Q4', type: 'multiple_choice',
      prompt: 'Quando o construtor de uma classe roda?',
      data: { options: [
        { id: 'a', text: 'Quando o objeto é criado.', correct: true },
        { id: 'b', text: 'Quando alguém o chama pelo nome, depois de criar.', porque: 'Ninguém chama o construtor à mão: criar o objeto já o roda.' },
        { id: 'c', text: 'No fim do programa.', porque: 'No fim roda o destrutor, que é o contrário do construtor.' },
        { id: 'd', text: 'Na primeira vez que um método é usado.', porque: 'Antes de qualquer método, o objeto já nasceu pelo construtor.' },
      ]},
      explanation: 'Criar o objeto roda o construtor; um objeto nunca existe pela metade.',
    },
    {
      id: 'SI2-M2-Q5', type: 'ordering',
      prompt: 'O main cria a, depois b, e termina. Ordene o que acontece.',
      data: { items: [
        { id: 'a', text: 'Construtor de a', order: 1 },
        { id: 'b', text: 'Construtor de b', order: 2 },
        { id: 'c', text: 'Destrutor de b', order: 3 },
        { id: 'd', text: 'Destrutor de a', order: 4 },
      ]},
      explanation: 'Os destrutores rodam na ordem inversa: quem nasceu por último sai primeiro.',
    },
    {
      id: 'SI2-M2-Q6', type: 'scenario',
      prompt: 'A classe Produto tem só o construtor Produto(std::string, int). A linha Produto x; não compila. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Não há construtor sem argumentos.', correct: true },
        { id: 'b', text: 'Falta o new.', porque: 'Objeto se cria sem new também. O que falta é um construtor que aceite nenhum argumento.' },
        { id: 'c', text: 'x é um nome proibido.', porque: 'O nome está certo; é a criação sem argumentos que não tem construtor que a atenda.' },
        { id: 'd', text: 'Os campos são privados.', porque: 'Campos privados não impedem criar o objeto: impedem mexer neles de fora.' },
      ]},
      explanation: 'O g++ procura um construtor que caiba nos argumentos, e escreve "no matching function for call to Produto::Produto()".',
    },
    {
      id: 'SI2-M2-Q7', type: 'multiple_choice',
      prompt: 'Para que serve o const em void mostrar() const?',
      data: { options: [
        { id: 'a', text: 'Promete não mudar o objeto.', correct: true },
        { id: 'b', text: 'Faz o método rodar uma vez só.', porque: 'O const não limita quantas vezes: limita o que o método pode mudar.' },
        { id: 'c', text: 'Deixa o método privado.', porque: 'Privado e público vêm do private e do public. O const é outra promessa.' },
        { id: 'd', text: 'Impede de chamar o método de fora.', porque: 'Qualquer um chama; o const só garante que ele não mexe nos dados.' },
      ]},
      explanation: 'O método const pode ser chamado até num objeto const, porque não muda nada nele.',
    },
  ],

  /* ── Módulo 3 — Contêineres ── */
  'm3-teoria': [
    {
      id: 'SI2-M3-Q1', type: 'multiple_choice',
      prompt: 'O que é a STL?',
      data: { options: [
        { id: 'a', text: 'A biblioteca de contêineres e algoritmos.', correct: true },
        { id: 'b', text: 'O compilador do C++.', porque: 'O compilador é o g++. A STL é o que vem pronto para usar dentro do programa.' },
        { id: 'c', text: 'Uma ferramenta que acha vazamento.', porque: 'Quem acha vazamento é o Valgrind.' },
        { id: 'd', text: 'O nome do arquivo de cabeçalho principal.', porque: 'Ela está espalhada em vários cabeçalhos: <vector>, <map>, <algorithm>.' },
      ]},
      explanation: 'A STL traz vector, map, set e algoritmos como sort e find, para qualquer tipo.',
    },
    {
      id: 'SI2-M3-Q2', type: 'scenario',
      prompt: 'A cantina não sabe quantos pedidos virão hoje. Onde guardar os valores?',
      data: { scenarios: [
        { id: 'a', text: 'Num std::vector com push_back.', correct: true },
        { id: 'b', text: 'Num vetor int pedidos[100].', porque: 'Cem é um chute: o dia com mais pedidos escreve além do fim, como na CC-SI001.' },
        { id: 'c', text: 'Em cem variáveis separadas.', porque: 'Também é um chute, e nenhum laço passaria por elas.' },
        { id: 'd', text: 'Num std::string, separados por vírgula.', porque: 'Daria para guardar, mas cada conta teria de desmontar o texto antes.' },
      ]},
      explanation: 'O vector cresce no push_back e sabe o próprio tamanho pelo size().',
    },
    {
      id: 'SI2-M3-Q3', type: 'true_false',
      prompt: 'Escrever em vendas[10] num std::vector de seis valores faz ele crescer até onze.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O [] não cresce nada: escreve além do fim, como no C. Quem cresce é o push_back.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O vector cresce pelo push_back. O [] confia no índice, e o índice errado estraga a memória.',
    },
    {
      id: 'SI2-M3-Q4', type: 'multiple_choice',
      prompt: 'Num std::map<std::string, int> vendidos vazio, o que vendidos["Suco"]++ faz?',
      data: { options: [
        { id: 'a', text: 'Põe Suco valendo 1.', correct: true },
        { id: 'b', text: 'Dá erro, porque Suco não existe.', porque: 'O [] do map cria a chave que falta, valendo 0, e o ++ a faz 1.' },
        { id: 'c', text: 'Põe Suco valendo 0.', porque: 'Ela entra com 0, e o ++ vem logo depois.' },
        { id: 'd', text: 'Não faz nada até alguém escrever Suco antes.', porque: 'O próprio [] escreve a chave quando ela não está lá.' },
      ]},
      explanation: 'Contar com map é isto: a primeira vez cria com 0 e soma; as outras só somam.',
    },
    {
      id: 'SI2-M3-Q5', type: 'scenario',
      prompt: 'O for que percorre o map de vendas escreve Coxinha, Pastel e Suco, nessa ordem, embora o Suco tenha sido vendido primeiro. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O map guarda as chaves em ordem.', correct: true },
        { id: 'b', text: 'O map embaralha as chaves de propósito.', porque: 'Não há sorteio nenhum: a ordem é a das chaves, que para texto é a alfabética.' },
        { id: 'c', text: 'O for percorre do último para o primeiro.', porque: 'Ele percorre do começo; e o começo do map é a menor chave.' },
        { id: 'd', text: 'A entrada foi lida fora de ordem.', porque: 'A ordem de chegada não importa: o map arruma as chaves.' },
      ]},
      explanation: 'O std::map mantém as chaves ordenadas, e o for as entrega nessa ordem.',
    },
    {
      id: 'SI2-M3-Q6', type: 'matching',
      prompt: 'Para que serve cada recurso do vector e da STL?',
      data: { pairs: [
        { left: 'push_back', right: 'Põe um valor no fim do vector' },
        { left: 'size()', right: 'Diz quantos valores há' },
        { left: 'begin() e end()', right: 'Marcam o começo e o fim da faixa' },
        { left: 'std::sort', right: 'Ordena a faixa' },
      ]},
      explanation: 'O vector guarda, o size conta, os iteradores marcam a faixa e o sort ordena.',
    },
    {
      id: 'SI2-M3-Q7', type: 'scenario',
      prompt: 'Num for (int x : precos), o programa faz x = x + 1, mas os preços do vector não mudam. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'O &: for (int& x : precos).', correct: true },
        { id: 'b', text: 'Um índice no lugar do for de intervalo.', porque: 'Daria certo com índice, mas não é preciso: com & o for de intervalo também muda os valores.' },
        { id: 'c', text: 'Chamar precos.size() antes.', porque: 'O tamanho não tem nada a ver: cada x é uma cópia do valor guardado.' },
        { id: 'd', text: 'Declarar o vector como const.', porque: 'Com const ninguém poderia mudar nada nele.' },
      ]},
      explanation: 'Sem &, cada x é uma cópia. Com &, cada x é o próprio valor do vector.',
    },
  ],

  /* ── Módulo 4 — Modelos ── */
  'm4-teoria': [
    {
      id: 'SI2-M4-Q1', type: 'multiple_choice',
      prompt: 'O que o template <typename T> diz ao g++?',
      data: { options: [
        { id: 'a', text: 'Que T é um tipo escolhido depois.', correct: true },
        { id: 'b', text: 'Que T é uma variável que guarda um tipo.', porque: 'T não é variável do programa: é um lugar para o g++ pôr um tipo na hora de montar a função.' },
        { id: 'c', text: 'Que a função aceita qualquer coisa sem conferir.', porque: 'O g++ confere, sim: monta a versão para cada tipo e recusa o que não serve.' },
        { id: 'd', text: 'Que a função roda mais devagar.', porque: 'Cada versão é compilada como se escrita à mão; não custa nada ao rodar.' },
      ]},
      explanation: 'T é o tipo que o g++ escolhe pelo argumento, montando uma versão da função para cada um.',
    },
    {
      id: 'SI2-M4-Q2', type: 'scenario',
      prompt: 'O programa chama somar(unidades) com um vector<int> e somar(pesos) com um vector<double>. Quantas versões de somar o g++ monta?',
      data: { scenarios: [
        { id: 'a', text: 'Duas: uma para int e uma para double.', correct: true },
        { id: 'b', text: 'Uma só, que serve aos dois na hora de rodar.', porque: 'O modelo vira uma função por tipo usado, cada uma compilada à parte.' },
        { id: 'c', text: 'Nenhuma: modelo não é compilado.', porque: 'É compilado, sim, para cada tipo com que é chamado.' },
        { id: 'd', text: 'Uma para cada valor dos vetores.', porque: 'O que muda as versões é o tipo, e não os valores.' },
      ]},
      explanation: 'O g++ monta somar com T = int e somar com T = double, como se as duas tivessem sido escritas.',
    },
    {
      id: 'SI2-M4-Q3', type: 'true_false',
      prompt: 'Consertar a conta dentro de um modelo conserta todas as versões dele.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'As versões saem todas do mesmo texto: consertado o texto, todas saem consertadas na próxima compilação.' },
      ]},
      explanation: 'É a razão de existir do modelo: a conta mora num lugar só.',
    },
    {
      id: 'SI2-M4-Q4', type: 'scenario',
      prompt: 'O g++ escreve "In instantiation of ‘T menor(...) [with T = Produto]’" e depois "no match for ‘operator<’". O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Produto não sabe se comparar com <.', correct: true },
        { id: 'b', text: 'O modelo está escrito errado.', porque: 'O mesmo modelo funciona com int e com texto. O que falta é o Produto saber fazer a conta que ele usa.' },
        { id: 'c', text: 'O vector de Produto está vazio.', porque: 'O erro é de compilação: o g++ nem sabe o que vai ter dentro do vector.' },
        { id: 'd', text: 'Faltou o #include do modelo.', porque: 'O modelo foi achado e montado; a montagem é que falhou na linha do <.' },
      ]},
      explanation: 'O modelo pede do tipo o que a conta usa. Sem operator<, o Produto não serve a um modelo que compara.',
    },
    {
      id: 'SI2-M4-Q5', type: 'multiple_choice',
      prompt: 'O que std::vector<int> tem a ver com modelos?',
      data: { options: [
        { id: 'a', text: 'É o modelo vector montado com int.', correct: true },
        { id: 'b', text: 'Nada: o vector é uma classe comum.', porque: 'O vector é um modelo de classe; os sinais de menor e maior trazem o tipo escolhido.' },
        { id: 'c', text: 'O int vira o tamanho do vetor.', porque: 'Entre os sinais vai o tipo dos valores, e não quantos são.' },
        { id: 'd', text: 'É um vetor que só aceita números até 100.', porque: 'Não há limite de valor: o int diz só que cada valor guardado é um int.' },
      ]},
      explanation: 'A STL é feita de modelos de classe: vector, map e set servem a qualquer tipo.',
    },
    {
      id: 'SI2-M4-Q6', type: 'scenario',
      prompt: 'O programa tem maiorIdade, maiorNota e ultimoNome, com o mesmo corpo para três tipos. A maiorNota tem um defeito que as outras não têm. O que isso mostra?',
      data: { scenarios: [
        { id: 'a', text: 'Cópias divergem: era caso de modelo.', correct: true },
        { id: 'b', text: 'Que notas precisam de uma conta diferente.', porque: 'A conta é a mesma para os três: alguém consertou numa cópia e esqueceu as outras.' },
        { id: 'c', text: 'Que o double é sempre mais lento.', porque: 'O defeito é de código, e não de velocidade.' },
        { id: 'd', text: 'Que o g++ compila cada cópia de um jeito.', porque: 'O g++ compila o que está escrito. As cópias é que ficaram diferentes.' },
      ]},
      explanation: 'Três cópias da mesma conta divergem no primeiro ajuste. O modelo a escreve uma vez.',
    },
    {
      id: 'SI2-M4-Q7', type: 'matching',
      prompt: 'Ligue cada trecho ao que ele é.',
      data: { pairs: [
        { left: 'template <typename T>', right: 'Abre um modelo' },
        { left: 'Fila<std::string>', right: 'Modelo de classe montado com texto' },
        { left: 'In instantiation of', right: 'Erro ao montar uma versão do modelo' },
        { left: 'T total = 0', right: 'Variável do tipo que ainda vai ser escolhido' },
      ]},
      explanation: 'O template abre o modelo, o tipo entre sinais escolhe a versão, e o erro de montagem diz com qual T.',
    },
  ],

  /* ── Módulo 5 — Ponteiros inteligentes ── */
  'm5-teoria': [
    {
      id: 'SI2-M5-Q1', type: 'multiple_choice',
      prompt: 'O que o new faz que o malloc do C não fazia?',
      data: { options: [
        { id: 'a', text: 'Roda o construtor do objeto.', correct: true },
        { id: 'b', text: 'Devolve a memória sozinho no fim.', porque: 'O new não devolve nada: precisa do delete, como o malloc precisava do free.' },
        { id: 'c', text: 'Nunca vaza memória.', porque: 'Vaza do mesmo jeito, se o delete não acontecer.' },
        { id: 'd', text: 'Pede memória na pilha.', porque: 'O new pede no heap, como o malloc.' },
      ]},
      explanation: 'O new pede memória e roda o construtor; o delete roda o destrutor e devolve.',
    },
    {
      id: 'SI2-M5-Q2', type: 'scenario',
      prompt: 'Um programa faz new para cada ficha e delete no fim, mas para com return 1 quando acha uma ficha errada. O Valgrind diz "definitely lost". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O return pulou os delete.', correct: true },
        { id: 'b', text: 'O new da ficha errada falhou.', porque: 'A ficha errada nem foi criada. As que vazaram são as de antes dela.' },
        { id: 'c', text: 'O Valgrind conta a ficha errada como perdida.', porque: 'Ele conta o que foi pedido e não voltou: as fichas boas criadas antes do erro.' },
        { id: 'd', text: 'O delete só funciona dentro de laço.', porque: 'O delete funciona em qualquer lugar; aqui ele só nunca foi alcançado.' },
      ]},
      explanation: 'O caminho que sai antes leva o delete embora. É o defeito que o ponteiro inteligente resolve.',
    },
    {
      id: 'SI2-M5-Q3', type: 'true_false',
      prompt: 'O std::unique_ptr devolve o objeto mesmo quando o programa sai por um return no meio.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Ele devolve no destrutor, e o destrutor roda por qualquer caminho que tire o ponteiro de cena.' },
      ]},
      explanation: 'O destrutor do unique_ptr faz o delete, e destrutor sempre roda quando o objeto sai de cena.',
    },
    {
      id: 'SI2-M5-Q4', type: 'scenario',
      prompt: 'A linha std::unique_ptr<int> q = p; não compila: "use of deleted function". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O unique_ptr não se copia.', correct: true },
        { id: 'b', text: 'Faltou o make_unique na segunda linha.', porque: 'O problema não é criar: é ter dois donos do mesmo objeto.' },
        { id: 'c', text: 'O p já foi apagado.', porque: 'O p existe. É a cópia que o g++ recusa.' },
        { id: 'd', text: 'int não pode ir num ponteiro inteligente.', porque: 'Pode: std::make_unique<int>(3) funciona.' },
      ]},
      explanation: 'Dois unique_ptr do mesmo objeto fariam dois delete. Por isso a cópia foi apagada da classe.',
    },
    {
      id: 'SI2-M5-Q5', type: 'multiple_choice',
      prompt: 'Um shared_ptr com use_count() igual a 2 sai de cena. O que acontece com o objeto?',
      data: { options: [
        { id: 'a', text: 'Continua: a conta cai para 1.', correct: true },
        { id: 'b', text: 'É apagado na hora.', porque: 'Só quando o último dono sai a conta chega a zero e o objeto é apagado.' },
        { id: 'c', text: 'Fica vazando para sempre.', porque: 'Quando o outro dono sair, a conta zera e o objeto é devolvido.' },
        { id: 'd', text: 'Passa a valer zero.', porque: 'O valor guardado não muda; muda a conta de donos.' },
      ]},
      explanation: 'O shared_ptr conta os donos; o último a sair faz o delete.',
    },
    {
      id: 'SI2-M5-Q6', type: 'scenario',
      prompt: 'Cada pedido da cantina tem um dono só, a fila de pedidos. Qual ponteiro usar?',
      data: { scenarios: [
        { id: 'a', text: 'std::unique_ptr.', correct: true },
        { id: 'b', text: 'std::shared_ptr, por garantia.', porque: 'Com um dono só, a contagem do shared_ptr é custo sem motivo.' },
        { id: 'c', text: 'Ponteiro comum, com delete no fim.', porque: 'É o jeito que vaza no primeiro return antes do fim.' },
        { id: 'd', text: 'Nenhum: pedido não pode ir no heap.', porque: 'Pode, e é para isso que o ponteiro inteligente existe.' },
      ]},
      explanation: 'Um dono só pede unique_ptr; o shared_ptr é para quando há vários donos de verdade.',
    },
    {
      id: 'SI2-M5-Q7', type: 'ordering',
      prompt: 'Ordene a vida de uma ficha num std::unique_ptr.',
      data: { items: [
        { id: 'a', text: 'make_unique cria a ficha', order: 1 },
        { id: 'b', text: 'O programa usa a ficha com ->', order: 2 },
        { id: 'c', text: 'O unique_ptr sai de cena', order: 3 },
        { id: 'd', text: 'O destrutor dele devolve a ficha', order: 4 },
      ]},
      explanation: 'Cria, usa, e a saída de cena devolve. Nenhum delete escrito à mão.',
    },
  ],

  /* ── Módulo 6 — Sobrecarga de operadores ── */
  'm6-teoria': [
    {
      id: 'SI2-M6-Q1', type: 'multiple_choice',
      prompt: 'O que é sobrecarregar o operator+ para um tipo seu?',
      data: { options: [
        { id: 'a', text: 'Dizer o que a + b faz com ele.', correct: true },
        { id: 'b', text: 'Fazer o + somar mais depressa.', porque: 'A sobrecarga não acelera nada: ela dá sentido ao + para um tipo que não tinha.' },
        { id: 'c', text: 'Trocar o + por uma função chamada somar.', porque: 'É o contrário: é escrever a função para que o + possa ser usado.' },
        { id: 'd', text: 'Proibir o + no tipo.', porque: 'Sem sobrecarga ele já não funciona; a sobrecarga é que o permite.' },
      ]},
      explanation: 'operator+ é uma função de nome especial, e escrever a + b passa a chamá-la.',
    },
    {
      id: 'SI2-M6-Q2', type: 'scenario',
      prompt: 'O g++ recusa conta = pastel + suco com "no match for ‘operator+’ (operand types are ‘Valor’ and ‘Valor’)". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Escrever o operator+ para Valor.', correct: true },
        { id: 'b', text: 'Incluir o <iostream>.', porque: 'O cabeçalho não ensina o tipo a somar. Quem ensina é a função operator+.' },
        { id: 'c', text: 'Declarar conta antes.', porque: 'A conta não é o problema: o + entre dois Valor não tem sentido nenhum ainda.' },
        { id: 'd', text: 'Usar int no lugar de Valor.', porque: 'Funcionaria, e perderia os centavos e o tipo próprio.' },
      ]},
      explanation: 'Para um tipo seu, o + não significa nada até alguém escrever o operator+.',
    },
    {
      id: 'SI2-M6-Q3', type: 'true_false',
      prompt: 'Um operator+ que subtrai é recusado pelo g++.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O g++ confere os tipos, e não o sentido: um + que subtrai compila, e engana quem lê.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O compilador não sabe o que o sinal promete. Quem escreve o operador deve cumprir a promessa.',
    },
    {
      id: 'SI2-M6-Q4', type: 'multiple_choice',
      prompt: 'Por que o operator<< devolve o std::ostream& que recebeu?',
      data: { options: [
        { id: 'a', text: 'Para encadear vários <<.', correct: true },
        { id: 'b', text: 'Para não escrever nada na tela.', porque: 'Ele escreve, sim; a devolução é o que deixa o próximo << continuar.' },
        { id: 'c', text: 'Porque o g++ exige que toda função devolva algo.', porque: 'Funções podem ser void. O << devolve o fluxo por causa do encadeamento.' },
        { id: 'd', text: 'Para copiar a saída para um arquivo.', porque: 'Copiar para arquivo é outro assunto; a devolução serve ao encadeamento.' },
      ]},
      explanation: 'std::cout << "Conta: " << conta << std::endl só funciona porque cada << devolve o fluxo.',
    },
    {
      id: 'SI2-M6-Q5', type: 'scenario',
      prompt: 'Depois de escrever o operator< para Produto, o que mais passa a funcionar sem mudança nenhuma?',
      data: { scenarios: [
        { id: 'a', text: 'O std::sort de um vector de Produto.', correct: true },
        { id: 'b', text: 'O + entre dois produtos.', porque: 'Cada operador é uma função à parte: o < não ensina o +.' },
        { id: 'c', text: 'Escrever o produto no cout.', porque: 'Isso pede o operator<<, que é outro.' },
        { id: 'd', text: 'Copiar um unique_ptr de Produto.', porque: 'O unique_ptr continua sem cópia, qualquer que seja o tipo dentro.' },
      ]},
      explanation: 'Todo algoritmo que compara usa o < do tipo: sort, min_element, set e os modelos.',
    },
    {
      id: 'SI2-M6-Q6', type: 'multiple_choice',
      prompt: 'O operator<< de Valor escreve no parâmetro o, e não direto no std::cout. Por quê?',
      data: { options: [
        { id: 'a', text: 'Para servir a qualquer saída.', correct: true },
        { id: 'b', text: 'Porque o cout não existe dentro da função.', porque: 'Existe; mas escrever nele prenderia o operador à tela.' },
        { id: 'c', text: 'Porque o o é mais rápido que o cout.', porque: 'Na chamada com cout, o o é o próprio cout: a velocidade é a mesma.' },
        { id: 'd', text: 'Para esconder o valor.', porque: 'O valor é escrito do mesmo jeito; só o destino fica escolhido por quem chama.' },
      ]},
      explanation: 'Escrevendo no o, o mesmo operador serve ao cout, ao cerr ou a um arquivo.',
    },
    {
      id: 'SI2-M6-Q7', type: 'matching',
      prompt: 'Ligue cada operador ao que ele ensina ao tipo.',
      data: { pairs: [
        { left: 'operator+', right: 'Somar dois valores' },
        { left: 'operator<', right: 'Dizer qual vem antes' },
        { left: 'operator<<', right: 'Sair no std::cout' },
        { left: 'operator==', right: 'Dizer se são iguais' },
      ]},
      explanation: 'Cada operador é uma função própria, escrita para o tipo.',
    },
  ],

  /* ── Módulo 7 — Medir o tempo ── */
  'm7-teoria': [
    {
      id: 'SI2-M7-Q1', type: 'multiple_choice',
      prompt: 'Como se mede quanto um pedaço do programa leva?',
      data: { options: [
        { id: 'a', text: 'Lendo o relógio antes e depois.', correct: true },
        { id: 'b', text: 'Contando as linhas do pedaço.', porque: 'Uma linha pode rodar milhões de vezes num laço; o número de linhas não diz o tempo.' },
        { id: 'c', text: 'Olhando quanto o g++ levou para compilar.', porque: 'Compilar e rodar são tempos diferentes. O que se mede é a execução.' },
        { id: 'd', text: 'Pelo tamanho do executável.', porque: 'Um executável pequeno pode levar muito tempo, e um grande, pouco.' },
      ]},
      explanation: 'steady_clock::now() antes e depois; a diferença é o tempo daquele pedaço.',
    },
    {
      id: 'SI2-M7-Q2', type: 'scenario',
      prompt: 'O mesmo programa mediu 1.840 us na plataforma e 1.756 us no computador do clube. O que isso mostra?',
      data: { scenarios: [
        { id: 'a', text: 'O tempo depende da máquina.', correct: true },
        { id: 'b', text: 'Que um dos dois programas está errado.', porque: 'É o mesmo programa. Máquinas diferentes levam tempos diferentes.' },
        { id: 'c', text: 'Que o relógio do computador do clube está atrasado.', porque: 'O relógio mede o que a máquina faz; máquinas diferentes fazem em tempos diferentes.' },
        { id: 'd', text: 'Que a medição só vale na primeira vez.', porque: 'Vale sempre, para aquela máquina. O que se compara são soluções medidas no mesmo lugar.' },
      ]},
      explanation: 'O número absoluto é da máquina; a razão entre duas soluções, medidas juntas, é o que se compara.',
    },
    {
      id: 'SI2-M7-Q3', type: 'multiple_choice',
      prompt: 'Com mil produtos, quantas comparações a busca na lista faz, no pior caso, para cada pergunta?',
      data: { options: [
        { id: 'a', text: 'Mil.', correct: true },
        { id: 'b', text: 'Dez.', porque: 'Dez é mais ou menos o que o conjunto faz, porque cada comparação descarta metade.' },
        { id: 'c', text: 'Uma.', porque: 'Uma só se o produto for o primeiro da lista.' },
        { id: 'd', text: 'Um milhão.', porque: 'Um milhão seria mil perguntas de mil comparações cada; uma pergunta só faz mil.' },
      ]},
      explanation: 'A lista compara um por um; com o produto no fim, ou fora dela, compara todos.',
    },
    {
      id: 'SI2-M7-Q4', type: 'scenario',
      prompt: 'O cardápio passou de mil para dez mil produtos. O que acontece com as duas buscas?',
      data: { scenarios: [
        { id: 'a', text: 'A lista fica dez vezes mais lenta.', correct: true },
        { id: 'b', text: 'As duas ficam dez vezes mais lentas.', porque: 'O conjunto descarta metade a cada comparação: dez vezes mais produtos são só umas três comparações a mais.' },
        { id: 'c', text: 'Nenhuma muda: a máquina é a mesma.', porque: 'A máquina é a mesma, e o trabalho da lista cresceu dez vezes.' },
        { id: 'd', text: 'O conjunto fica mais lento que a lista.', porque: 'É o contrário: quanto maior a entrada, maior a vantagem do conjunto.' },
      ]},
      explanation: 'A diferença entre as soluções cresce com o tamanho da entrada. Por isso se mede com tamanhos diferentes.',
    },
    {
      id: 'SI2-M7-Q5', type: 'true_false',
      prompt: 'Para comparar duas soluções, vale medir uma lendo a entrada junto e a outra sem ler.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Medidas de jeitos diferentes não se comparam: ler a entrada entraria na conta de uma só.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'As duas soluções se medem do mesmo jeito, com os mesmos dados, abraçando só o trabalho.',
    },
    {
      id: 'SI2-M7-Q6', type: 'scenario',
      prompt: 'A solução nova levou um décimo do tempo da antiga, e achou 40 produtos onde a antiga achava 41. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Consertar a nova antes de medir.', correct: true },
        { id: 'b', text: 'Ficar com a nova, que é dez vezes mais rápida.', porque: 'Rápida e errada não é solução: as duas têm de dar o mesmo resultado.' },
        { id: 'c', text: 'Medir de novo até os números baterem.', porque: 'Medir de novo não muda o resultado: o defeito está no código.' },
        { id: 'd', text: 'Ficar com a antiga e esquecer a medição.', porque: 'A antiga está certa, mas a nova pode ficar certa também, e rápida.' },
      ]},
      explanation: 'Só se comparam soluções que respondem à mesma pergunta com o mesmo resultado.',
    },
    {
      id: 'SI2-M7-Q7', type: 'matching',
      prompt: 'Ligue cada pedaço da medição ao que ele faz.',
      data: { pairs: [
        { left: 'steady_clock::now()', right: 'Lê o relógio' },
        { left: 'fim - inicio', right: 'Quanto tempo passou' },
        { left: 'duration_cast<microseconds>', right: 'Converte para microssegundos' },
        { left: '.count()', right: 'Dá o número para escrever' },
      ]},
      explanation: 'Lê antes e depois, subtrai, converte a unidade e pega o número.',
    },
  ],

  /* ── Módulo 8 — Um programa de desempenho ── */
  'm8-teoria': [
    {
      id: 'SI2-M8-Q1', type: 'multiple_choice',
      prompt: 'Um laço passa pelos n pedidos e, para cada um, passa por todos de novo. Quantas voltas com mil pedidos?',
      data: { options: [
        { id: 'a', text: 'Um milhão.', correct: true },
        { id: 'b', text: 'Duas mil.', porque: 'Seriam dois laços um depois do outro. Um dentro do outro multiplica: mil vezes mil.' },
        { id: 'c', text: 'Mil.', porque: 'Mil é o laço de fora sozinho; cada volta dele faz mil voltas do de dentro.' },
        { id: 'd', text: 'Dez mil.', porque: 'Mil vezes mil é um milhão.' },
      ]},
      explanation: 'Laço dentro de laço faz n vezes n voltas.',
    },
    {
      id: 'SI2-M8-Q2', type: 'scenario',
      prompt: 'O programa responde na hora com 500 pedidos e não termina com 10 mil. Onde está o defeito?',
      data: { scenarios: [
        { id: 'a', text: 'No crescimento: laço dentro de laço.', correct: true },
        { id: 'b', text: 'Num erro de sintaxe que só aparece com muitos dados.', porque: 'Erro de sintaxe nem compila. O programa funciona; é o tamanho que o derruba.' },
        { id: 'c', text: 'Na memória, que acabou.', porque: 'Dez mil números cabem com folga; o que explode é o número de voltas.' },
        { id: 'd', text: 'No computador, que é lento.', porque: 'Num computador dez vezes mais rápido, ele continuaria demorando demais.' },
      ]},
      explanation: 'Vinte vezes mais pedidos num laço n vezes n são quatrocentas vezes mais voltas.',
    },
    {
      id: 'SI2-M8-Q3', type: 'matching',
      prompt: 'Ligue cada pergunta ao lugar onde ela se responde depressa.',
      data: { pairs: [
        { left: 'Quantos de cada?', right: 'std::map de contagem' },
        { left: 'Já vi este?', right: 'std::set' },
        { left: 'Quais são os maiores?', right: 'Ordenar com std::sort' },
        { left: 'Guardar e passar por todos', right: 'std::vector' },
      ]},
      explanation: 'Cada pergunta tem o contêiner que a responde sem uma volta inteira por item.',
    },
    {
      id: 'SI2-M8-Q4', type: 'true_false',
      prompt: 'O std::vector é sempre a pior escolha para um programa rápido.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Para guardar em sequência e passar por todos, o vector é o mais rápido. O caro é procurar nele uma vez por item.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O que custa caro não é o vector: é a procura repetida dentro dele.',
    },
    {
      id: 'SI2-M8-Q5', type: 'multiple_choice',
      prompt: 'Qual frase apresenta uma medição?',
      data: { options: [
        { id: 'a', text: '2,3 ms com 10 mil passagens, só a contagem.', correct: true },
        { id: 'b', text: 'O programa ficou muito mais rápido.', porque: 'Não diz quanto, com que entrada, nem medido em quê.' },
        { id: 'c', text: 'Agora ele roda instantâneo.', porque: 'Instantâneo não é número: alguém que rodar com outra entrada não tem com o que comparar.' },
        { id: 'd', text: 'Usei um map e funcionou.', porque: 'Diz o que mudou, e não quanto mede.' },
      ]},
      explanation: 'Medição tem número, entrada e o que foi medido.',
    },
    {
      id: 'SI2-M8-Q6', type: 'scenario',
      prompt: 'Para contar as pulseiras repetidas, o programa novo usa um map e dá uma volta só. Como explicar o ganho?',
      data: { scenarios: [
        { id: 'a', text: 'Antes, uma volta inteira por item; agora, uma só.', correct: true },
        { id: 'b', text: 'O map é mais moderno que o vector.', porque: 'Moderno não explica número nenhum. O que explica é a quantidade de voltas.' },
        { id: 'c', text: 'O g++ otimiza o map e não o vector.', porque: 'O g++ compila os dois do mesmo jeito; mudou a quantidade de trabalho.' },
        { id: 'd', text: 'O map usa menos memória.', porque: 'Ele até usa mais; o ganho é de voltas, e não de memória.' },
      ]},
      explanation: 'A explicação do número é o trabalho: n vezes n voltas viraram n consultas ao map.',
    },
    {
      id: 'SI2-M8-Q7', type: 'ordering',
      prompt: 'Ordene o trabalho de deixar um programa rápido.',
      data: { items: [
        { id: 'a', text: 'Medir com a entrada de verdade', order: 1 },
        { id: 'b', text: 'Achar o laço que cresce demais', order: 2 },
        { id: 'c', text: 'Trocar pelo contêiner certo', order: 3 },
        { id: 'd', text: 'Medir de novo e conferir o resultado', order: 4 },
      ]},
      explanation: 'Mede, acha o defeito, troca, e mede de novo — com o mesmo resultado.',
    },
  ],
};
