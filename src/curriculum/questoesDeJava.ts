import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-BE003 Java.
 *
 * ── O que elas medem ──────────────────────────────────────────────────────
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é o programa que muda e
 * continua igual — o .class velho, a variável que aponta para o mesmo
 * objeto —, e a mensagem do javac em inglês que diz exatamente o que falta.
 * As questões partem desses casos.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_JAVA: Record<string, Question[]> = {
  /* ── Módulo 1 — A JVM ── */
  'm1-teoria': [
    {
      id: 'BE3-M1-Q1', type: 'multiple_choice',
      prompt: 'O que a JVM faz?',
      data: { options: [
        { id: 'a', text: 'Roda o bytecode que o javac gravou.', correct: true },
        { id: 'b', text: 'Confere os tipos do arquivo .java.', porque: 'Quem confere os tipos é o javac, o compilador, antes de existir qualquer .class.' },
        { id: 'c', text: 'Traduz o .java direto para o processador.', porque: 'O javac traduz para bytecode, e não para o processador. A JVM é quem roda o bytecode.' },
        { id: 'd', text: 'Baixa as bibliotecas do projeto.', porque: 'Baixar bibliotecas é trabalho do Maven, o gerenciador de dependências.' },
      ]},
      explanation: 'A JVM é a Máquina Virtual Java: ela lê o bytecode do .class e o executa no computador em que está instalada.',
    },
    {
      id: 'BE3-M1-Q2', type: 'scenario',
      prompt: 'A Bia mudou a frase do Main.java e rodou java Main. Apareceu a frase antiga. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Ela não compilou de novo antes de rodar.', correct: true },
        { id: 'b', text: 'O java Main lê o arquivo, mas guarda cópia.', porque: 'O java Main não lê o .java: ele roda o Main.class, que continua sendo o da compilação anterior.' },
        { id: 'c', text: 'A JVM só aceita a frase na segunda vez.', porque: 'A JVM roda o que estiver no .class, sempre. Sem javac, o .class continua o mesmo.' },
        { id: 'd', text: 'O println guarda o texto da primeira vez.', porque: 'O println escreve o que o programa compilado manda. O programa compilado é o de antes.' },
      ]},
      explanation: 'A JVM roda o .class, e o .class só muda quando o javac compila de novo.',
    },
    {
      id: 'BE3-M1-Q3', type: 'scenario',
      prompt: 'O programa tem oito linhas no main, e a linha 6 tem um erro de tipo. O que o terminal mostra depois do javac?',
      data: { scenarios: [
        { id: 'a', text: 'Só o erro da linha 6, e nada da saída.', correct: true },
        { id: 'b', text: 'A saída das cinco primeiras linhas, e o erro.', porque: 'Isso seria o Python. No Java o javac recusa o programa inteiro, e não há .class para rodar.' },
        { id: 'c', text: 'A saída das oito linhas, pulando a sexta.', porque: 'O compilador não pula linha com erro. Com um erro, o .class nem é gravado.' },
        { id: 'd', text: 'Um aviso, e então o programa roda.', porque: 'Erro de tipo é erro, e não aviso. O javac para ali.' },
      ]},
      explanation: 'Com erro de compilação nenhuma linha roda, nem as de antes do erro.',
    },
    {
      id: 'BE3-M1-Q4', type: 'true_false',
      prompt: 'O mesmo Main.class pode rodar num computador com Windows e noutro com Linux.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O bytecode é feito para a JVM, e cada sistema tem a sua JVM. Quem muda é a JVM, e não o .class.' },
      ]},
      explanation: 'É a portabilidade do Java: escreva uma vez, rode em qualquer lugar que tenha JVM.',
    },
    {
      id: 'BE3-M1-Q5', type: 'matching',
      prompt: 'Ligue cada coisa ao que ela é.',
      data: { pairs: [
        { left: 'javac', right: 'O compilador' },
        { left: 'java', right: 'O comando que liga a JVM' },
        { left: 'Main.class', right: 'O bytecode gravado' },
        { left: 'Main.java', right: 'O código que você escreve' },
      ]},
      explanation: 'Você escreve o .java, o javac grava o .class, e o java liga a JVM para rodá-lo.',
    },
    {
      id: 'BE3-M1-Q6', type: 'scenario',
      prompt: 'O javac respondeu: incompatible types: String cannot be converted to int. O que está errado?',
      data: { scenarios: [
        { id: 'a', text: 'Um texto foi posto onde se espera int.', correct: true },
        { id: 'b', text: 'Falta um ponto e vírgula no fim da linha.', porque: 'Falta de ponto e vírgula dá outra mensagem, com expected. Esta fala de tipos.' },
        { id: 'c', text: 'O int não existe no Java 21.', porque: 'int é um dos tipos mais básicos do Java. O problema é o valor ser texto.' },
        { id: 'd', text: 'O programa caiu ao rodar a linha.', porque: 'É erro de compilação: o programa nem chegou a rodar.' },
      ]},
      explanation: 'String é texto e int é número inteiro. O compilador não converte um no outro sozinho.',
    },
    {
      id: 'BE3-M1-Q7', type: 'true_false',
      prompt: 'O nextInt do Scanner devolve texto, que depois precisa ser convertido em número.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O nextInt já devolve um int. Quem lê texto é o nextLine.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Cada método do Scanner devolve um tipo: nextLine dá String, nextInt dá int.',
    },
  ],

  /* ── Módulo 2 — Classes e objetos ── */
  'm2-teoria': [
    {
      id: 'BE3-M2-Q1', type: 'multiple_choice',
      prompt: 'Qual a diferença entre a classe Lanche e o objeto criado com new Lanche()?',
      data: { options: [
        { id: 'a', text: 'A classe é o molde; o objeto saiu dele.', correct: true },
        { id: 'b', text: 'São dois nomes para a mesma coisa.', porque: 'A classe sozinha não guarda nenhum preço. Cada objeto guarda os próprios valores.' },
        { id: 'c', text: 'O objeto é o molde; a classe é a cópia.', porque: 'É o contrário: do molde, que é a classe, saem quantos objetos se quiser.' },
        { id: 'd', text: 'A classe é a lista de todos os objetos.', porque: 'A classe não guarda os objetos que saíram dela. Para guardar vários, usa-se uma lista.' },
      ]},
      explanation: 'A classe diz o que um lanche tem; cada new cria uma instância, com os próprios valores.',
    },
    {
      id: 'BE3-M2-Q2', type: 'scenario',
      prompt: 'O Léo escreveu Lanche b = a; e depois b.preco = 9;. Quanto vale a.preco?',
      data: { scenarios: [
        { id: 'a', text: '9, porque a e b são o mesmo objeto.', correct: true },
        { id: 'b', text: 'O preço de antes, porque b é uma cópia.', porque: 'O sinal de igual entre variáveis de objeto copia a referência, e não o objeto. Só existe um lanche.' },
        { id: 'c', text: 'Zero, porque o igual apagou o objeto a.', porque: 'Nada foi apagado: b passou a apontar para o mesmo objeto que a.' },
        { id: 'd', text: 'Erro de compilação, porque não pode.', porque: 'Compila: duas variáveis do mesmo tipo podem apontar para o mesmo objeto.' },
      ]},
      explanation: 'A variável guarda a referência. Sem um segundo new, existe um objeto só.',
    },
    {
      id: 'BE3-M2-Q3', type: 'true_false',
      prompt: 'Instância é o nome que se dá a cada objeto quando se quer dizer de que classe ele saiu.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Um objeto feito com new Lanche() é uma instância de Lanche. As palavras dizem quase o mesmo.' },
      ]},
      explanation: 'Objeto é a coisa; instância de Lanche diz de que molde ela saiu.',
    },
    {
      id: 'BE3-M2-Q4', type: 'multiple_choice',
      prompt: 'O que o construtor resolve?',
      data: { options: [
        { id: 'a', text: 'O objeto já nasce com o que precisa.', correct: true },
        { id: 'b', text: 'Ele apaga o objeto quando não serve mais.', porque: 'Quem apaga objetos sem uso é a JVM, sozinha. O construtor roda no começo, no new.' },
        { id: 'c', text: 'Ele cria a classe a partir do objeto.', porque: 'A classe existe antes. O construtor prepara cada objeto que sai dela.' },
        { id: 'd', text: 'Ele copia os valores de outro objeto.', porque: 'O construtor recebe os valores que você passar no new, e não os de outro objeto.' },
      ]},
      explanation: 'Com um construtor que pede nome e preço, não existe lanche sem nome nem preço.',
    },
    {
      id: 'BE3-M2-Q5', type: 'scenario',
      prompt: 'Dentro do construtor, a linha this.preco = preco; faz o quê?',
      data: { scenarios: [
        { id: 'a', text: 'Guarda o parâmetro no campo do objeto.', correct: true },
        { id: 'b', text: 'Guarda o campo no parâmetro.', porque: 'O igual guarda o lado direito no esquerdo. this.preco é o campo, e recebe o parâmetro.' },
        { id: 'c', text: 'Nada: as duas são a mesma variável.', porque: 'São duas: o this.preco é o campo, e preco sozinho é o parâmetro com o mesmo nome.' },
        { id: 'd', text: 'Cria um objeto novo com esse preço.', porque: 'Quem cria objeto é o new. O construtor só preenche o objeto que o new criou.' },
      ]},
      explanation: 'O this separa o campo do parâmetro quando os dois têm o mesmo nome.',
    },
    {
      id: 'BE3-M2-Q6', type: 'matching',
      prompt: 'Ligue cada frase do sistema da cantina ao jeito de escrevê-la em Java.',
      data: { pairs: [
        { left: 'A cantina tem vários lanches', right: 'List<Lanche> cardapio' },
        { left: 'O pedido tem um lanche', right: 'Lanche lanche' },
        { left: 'O lanche tem um preço', right: 'int preco' },
        { left: 'O lanche tem um nome', right: 'String nome' },
      ]},
      explanation: 'Quando um objeto tem outro, o campo é do tipo da outra classe; quando tem vários, é uma lista.',
    },
    {
      id: 'BE3-M2-Q7', type: 'ordering',
      prompt: 'Ordene o que acontece em Lanche p = new Lanche("Pastel", 6);',
      data: { items: [
        { id: 'a', text: 'O new reserva o objeto', order: 1 },
        { id: 'b', text: 'O construtor guarda nome e preço', order: 2 },
        { id: 'c', text: 'A variável p passa a apontar para ele', order: 3 },
      ]},
      explanation: 'O construtor roda dentro do new, antes de a variável receber a referência.',
    },
  ],

  /* ── Módulo 3 — Encapsulamento ── */
  'm3-teoria': [
    {
      id: 'BE3-M3-Q1', type: 'multiple_choice',
      prompt: 'O que um campo private garante?',
      data: { options: [
        { id: 'a', text: 'Só a própria classe mexe nele.', correct: true },
        { id: 'b', text: 'O valor dele nunca muda.', porque: 'Isso seria o final. Um campo private muda, mas só por dentro da classe.' },
        { id: 'c', text: 'Ele não aparece quando se imprime o objeto.', porque: 'O private não tem nada a ver com o que se imprime. Ele decide quem pode usar o campo.' },
        { id: 'd', text: 'Ele é guardado em segredo no disco.', porque: 'O private é uma regra do compilador sobre quem enxerga o campo, e não um lugar de guardar.' },
      ]},
      explanation: 'Fora da classe, ler ou escrever um campo private é erro de compilação.',
    },
    {
      id: 'BE3-M3-Q2', type: 'scenario',
      prompt: 'O javac respondeu: quantidade has private access in Estoque. Qual o conserto certo?',
      data: { scenarios: [
        { id: 'a', text: 'Usar um método do Estoque, como vender().', correct: true },
        { id: 'b', text: 'Trocar o private do campo por public.', porque: 'Compila, mas joga fora a proteção: qualquer linha volta a poder pôr o estoque em -5.' },
        { id: 'c', text: 'Criar um setQuantidade que aceita tudo.', porque: 'Um set que aceita qualquer valor é o public com outro nome. A regra some do mesmo jeito.' },
        { id: 'd', text: 'Copiar o campo para a classe Main.', porque: 'Seriam dois estoques diferentes, e o de verdade continuaria sem mudar.' },
      ]},
      explanation: 'Com o campo fechado, quem quer mudar pede à classe, e a classe confere.',
    },
    {
      id: 'BE3-M3-Q3', type: 'true_false',
      prompt: 'Com o campo private, a proteção vem do compilador, e não do cuidado de quem programa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O javac recusa o programa que mexe num campo private de fora. Não depende de ninguém lembrar.' },
      ]},
      explanation: 'O private é uma porta trancada que o compilador vigia.',
    },
    {
      id: 'BE3-M3-Q4', type: 'scenario',
      prompt: 'O estoque tem 1 pastel. O programa chama vender() três vezes. O que acontece com o método que confere?',
      data: { scenarios: [
        { id: 'a', text: 'Vende um, e recusa os outros dois.', correct: true },
        { id: 'b', text: 'Vende os três, e o estoque fica em -2.', porque: 'O vender() confere antes de diminuir. É para isso que a regra mora dentro da classe.' },
        { id: 'c', text: 'Recusa os três, porque 1 é pouco.', porque: 'Com 1 no estoque, a primeira venda é possível. Só as seguintes são recusadas.' },
        { id: 'd', text: 'O compilador recusa o programa.', porque: 'Chamar um método público três vezes compila. A recusa é do método, rodando.' },
      ]},
      explanation: 'O método guarda a regra: o estoque nunca fica num estado impossível.',
    },
    {
      id: 'BE3-M3-Q5', type: 'multiple_choice',
      prompt: 'Por que o getQuantidade() existe sem um setQuantidade() ao lado?',
      data: { options: [
        { id: 'a', text: 'Para ler sem abrir uma porta para mudar.', correct: true },
        { id: 'b', text: 'Porque o Java não deixa set e get juntos.', porque: 'O Java deixa os dois. A escolha de não ter o set é de quem desenhou a classe.' },
        { id: 'c', text: 'Porque o get é mais rápido que o set.', porque: 'Não é questão de velocidade. É questão de quem pode mudar o valor.' },
        { id: 'd', text: 'Porque private só aceita métodos get.', porque: 'Uma classe pode ter qualquer método. Os que mudam o campo é que precisam conferir.' },
      ]},
      explanation: 'Mudar só pelos métodos que conferem — vender, repor — mantém a regra num lugar só.',
    },
    {
      id: 'BE3-M3-Q6', type: 'true_false',
      prompt: 'Encapsular permite mudar o jeito de guardar o dado por dentro sem mudar quem usa a classe.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Quem usa a classe só chama os métodos. Se o miolo muda e os métodos continuam iguais, ninguém de fora percebe.' },
      ]},
      explanation: 'É o segundo motivo de esconder: o miolo pode mudar sem quebrar o resto do programa.',
    },
    {
      id: 'BE3-M3-Q7', type: 'scenario',
      prompt: 'Num programa grande, o estoque apareceu negativo e ninguém sabe de qual linha. O campo é public. O que teria evitado isso?',
      data: { scenarios: [
        { id: 'a', text: 'O campo private, mudado só por métodos.', correct: true },
        { id: 'b', text: 'Um comentário pedindo cuidado.', porque: 'Comentário não impede nada. O compilador ignora comentários.' },
        { id: 'c', text: 'Imprimir o estoque a cada linha.', porque: 'Imprimir ajuda a achar o erro depois, mas não impede que ele aconteça.' },
        { id: 'd', text: 'Usar double no lugar de int.', porque: 'O tipo não muda nada: -5 é tão possível num double quanto num int.' },
      ]},
      explanation: 'Com private, só a classe mexe no campo, e ela confere antes.',
    },
  ],

  /* ── Módulo 4 — Herança ── */
  'm4-teoria': [
    {
      id: 'BE3-M4-Q1', type: 'multiple_choice',
      prompt: 'O que class Bebida extends Produto quer dizer?',
      data: { options: [
        { id: 'a', text: 'Toda bebida é um produto, e herda o que ele tem.', correct: true },
        { id: 'b', text: 'Todo produto é uma bebida.', porque: 'É o contrário: a bebida é um caso de produto. Um salgado também é produto e não é bebida.' },
        { id: 'c', text: 'A bebida guarda uma lista de produtos.', porque: 'Guardar uma lista seria um campo List<Produto>. O extends diz que bebida é um produto.' },
        { id: 'd', text: 'A bebida copia o código do produto ao compilar.', porque: 'Nada é copiado no arquivo. A filha herda os campos e métodos da mãe.' },
      ]},
      explanation: 'A herança diz que a filha é um caso da mãe: tem tudo o que ela tem, e mais o que é só dela.',
    },
    {
      id: 'BE3-M4-Q2', type: 'scenario',
      prompt: 'O construtor da Bebida não chama super, e o Produto só tem o construtor (String nome, int preco). O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O javac recusa: falta entregar nome e preço.', correct: true },
        { id: 'b', text: 'Compila, e o nome fica nulo.', porque: 'Sem super, o Java tenta o construtor sem argumentos da mãe, que não existe. O programa nem compila.' },
        { id: 'c', text: 'Compila, e a bebida não tem nome.', porque: 'O Java não deixa pular o construtor da mãe. A mensagem diz required: String,int e found: no arguments.' },
        { id: 'd', text: 'Cai ao rodar, no new.', porque: 'É erro de compilação. O javac confere os construtores antes de existir .class.' },
      ]},
      explanation: 'O super(nome, preco) precisa ser a primeira linha do construtor da filha.',
    },
    {
      id: 'BE3-M4-Q3', type: 'true_false',
      prompt: 'Em Java, uma classe pode herdar de duas classes ao mesmo tempo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O extends aceita uma classe só. Para cumprir vários contratos, usam-se interfaces.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Herança de classe é com uma mãe só; interfaces, quantas forem.',
    },
    {
      id: 'BE3-M4-Q4', type: 'multiple_choice',
      prompt: 'Para que serve o @Override em cima de um método?',
      data: { options: [
        { id: 'a', text: 'O compilador confere que ele substitui um da mãe.', correct: true },
        { id: 'b', text: 'Ele faz o método rodar mais rápido.', porque: 'O @Override não muda a velocidade. Ele é uma conferência do compilador.' },
        { id: 'c', text: 'Ele impede a filha de mudar o método.', porque: 'É o contrário: ele marca que a filha está trocando o método da mãe.' },
        { id: 'd', text: 'Ele chama a versão da mãe antes.', porque: 'Quem chama a versão da mãe é o super.descricao(). O @Override só confere a assinatura.' },
      ]},
      explanation: 'Errando o nome com @Override, o compilador avisa; sem ele, nasce um método novo sem ninguém perceber.',
    },
    {
      id: 'BE3-M4-Q5', type: 'scenario',
      prompt: 'Uma lista List<Produto> tem um Produto e uma Bebida, e a Bebida sobrescreve descricao(). O laço chama p.descricao(). O que a bebida responde?',
      data: { scenarios: [
        { id: 'a', text: 'A versão da Bebida, com o tamanho.', correct: true },
        { id: 'b', text: 'A versão do Produto, porque a lista é de Produto.', porque: 'O tipo da lista não escolhe o método. Quem escolhe é o objeto, que é uma Bebida.' },
        { id: 'c', text: 'As duas versões, uma depois da outra.', porque: 'Roda uma só, a do objeto. A da mãe só roda se a filha chamar super.descricao().' },
        { id: 'd', text: 'Erro, porque Bebida não cabe na lista.', porque: 'Bebida é um Produto, então cabe numa lista de Produto.' },
      ]},
      explanation: 'A versão que roda é a do objeto, e não a da variável ou da lista.',
    },
    {
      id: 'BE3-M4-Q6', type: 'true_false',
      prompt: 'Dentro de um método sobrescrito, super.descricao() chama a versão da classe mãe.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O super aponta para a mãe. É assim que a filha aproveita o que a mãe já diz e acrescenta o seu.' },
      ]},
      explanation: 'O super.metodo() aproveita a resposta da mãe dentro da sobrescrita.',
    },
    {
      id: 'BE3-M4-Q7', type: 'ordering',
      prompt: 'Ordene o que acontece em new Bebida("Suco", 4, 300).',
      data: { items: [
        { id: 'a', text: 'O construtor da Bebida começa', order: 1 },
        { id: 'b', text: 'O super(nome, preco) roda o do Produto', order: 2 },
        { id: 'c', text: 'O Produto guarda nome e preço', order: 3 },
        { id: 'd', text: 'A Bebida guarda os mililitros', order: 4 },
      ]},
      explanation: 'A mãe se prepara primeiro, pelo super; só então a filha guarda o que é dela.',
    },
  ],

  /* ── Módulo 5 — Interfaces e polimorfismo ── */
  'm5-teoria': [
    {
      id: 'BE3-M5-Q1', type: 'multiple_choice',
      prompt: 'O que uma interface diz?',
      data: { options: [
        { id: 'a', text: 'O que uma classe sabe fazer, sem dizer como.', correct: true },
        { id: 'b', text: 'Como a tela do programa vai ficar.', porque: 'Interface aqui não é a tela. É o contrato de métodos que uma classe promete ter.' },
        { id: 'c', text: 'Que campos a classe guarda.', porque: 'A interface lista métodos, e não campos. Os dados ficam com cada classe.' },
        { id: 'd', text: 'De qual classe mãe uma classe herda.', porque: 'Isso é o extends. A interface se cumpre com implements.' },
      ]},
      explanation: 'A interface é uma lista de métodos sem corpo: o contrato.',
    },
    {
      id: 'BE3-M5-Q2', type: 'scenario',
      prompt: 'A classe Rifa implements Vendavel, mas esqueceu o método preco(). O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O javac recusa a classe Rifa.', correct: true },
        { id: 'b', text: 'Compila, e preco() devolve zero.', porque: 'O compilador cobra o contrato: faltando um método da interface, a classe não compila.' },
        { id: 'c', text: 'Compila, e cai ao chamar preco().', porque: 'Não chega a rodar. A mensagem diz que Rifa não sobrescreve o método abstrato preco().' },
        { id: 'd', text: 'A Rifa deixa de ser Vendavel sozinha.', porque: 'O implements continua lá. É o compilador que recusa a promessa descumprida.' },
      ]},
      explanation: 'Implementar uma interface é uma promessa que o compilador cobra.',
    },
    {
      id: 'BE3-M5-Q3', type: 'true_false',
      prompt: 'Uma classe pode implementar várias interfaces.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'A limitação de uma só é do extends. Com implements, a classe assina quantos contratos quiser.' },
      ]},
      explanation: 'Uma mãe só pelo extends; quantas interfaces quiser pelo implements.',
    },
    {
      id: 'BE3-M5-Q4', type: 'multiple_choice',
      prompt: 'O caixa soma preco() de cada item de uma List<Vendavel>. Apareceu um produto novo, o Picolé. O que muda na soma?',
      data: { options: [
        { id: 'a', text: 'Nada, se o Picolé cumprir o contrato.', correct: true },
        { id: 'b', text: 'Um if novo para o tipo Picolé.', porque: 'É justamente o que o polimorfismo evita: a soma pede preco() e não pergunta o tipo.' },
        { id: 'c', text: 'Uma lista nova só de picolés.', porque: 'O Picolé cabe na mesma lista, desde que seja Vendavel.' },
        { id: 'd', text: 'A interface Vendavel inteira.', porque: 'O contrato continua o mesmo. Só aparece uma classe nova que o cumpre.' },
      ]},
      explanation: 'A conta não muda quando aparece um tipo novo. Basta a classe nova implementar a interface.',
    },
    {
      id: 'BE3-M5-Q5', type: 'matching',
      prompt: 'Ligue cada pilar ao que se aponta no seu código para mostrá-lo.',
      data: { pairs: [
        { left: 'Encapsulamento', right: 'O campo private e o método que confere' },
        { left: 'Herança', right: 'O extends e o super(...)' },
        { left: 'Polimorfismo', right: 'O laço que chama o mesmo método em objetos diferentes' },
        { left: 'Abstração', right: 'A interface que diz o que se faz sem dizer como' },
      ]},
      explanation: 'Para cada pilar, aponte a linha onde ele aparece e diga o que daria errado sem ele.',
    },
    {
      id: 'BE3-M5-Q6', type: 'scenario',
      prompt: 'O Davi escreveu if (item instanceof Rifa) ... else if (item instanceof Combo) ... para somar o caixa. O que se perde?',
      data: { scenarios: [
        { id: 'a', text: 'Cada tipo novo pede mais um if.', correct: true },
        { id: 'b', text: 'Nada: é o mesmo que o polimorfismo.', porque: 'No polimorfismo a soma não muda com tipos novos. Na escada de if, cada tipo novo é um lugar para esquecer.' },
        { id: 'c', text: 'O programa não compila com instanceof.', porque: 'O instanceof compila. O problema é a soma passar a depender de conhecer todos os tipos.' },
        { id: 'd', text: 'Os campos private da Rifa.', porque: 'O instanceof não abre os campos privados. O que se perde é a facilidade de crescer.' },
      ]},
      explanation: 'O polimorfismo deixa cada objeto responder do seu jeito, sem a soma perguntar o tipo.',
    },
    {
      id: 'BE3-M5-Q7', type: 'true_false',
      prompt: 'Duas classes sem nenhuma relação de herança podem cumprir a mesma interface.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Uma rifa e um combo não têm mãe em comum, e os dois podem implementar Vendavel.' },
      ]},
      explanation: 'A interface liga classes pelo que elas sabem fazer, e não por quem é a mãe delas.',
    },
  ],

  /* ── Módulo 6 — Exceções ── */
  'm6-teoria': [
    {
      id: 'BE3-M6-Q1', type: 'multiple_choice',
      prompt: 'O que é uma exceção?',
      data: { options: [
        { id: 'a', text: 'Um erro que aparece com o programa rodando.', correct: true },
        { id: 'b', text: 'Um erro que o javac acha antes de rodar.', porque: 'Esse é o erro de compilação. A exceção acontece depois, rodando.' },
        { id: 'c', text: 'Um aviso que pode ser ignorado.', porque: 'Sem tratamento, a exceção derruba o programa. Não é aviso.' },
        { id: 'd', text: 'Uma linha que o programa pula.', porque: 'A exceção interrompe o caminho; não é um pulo combinado.' },
      ]},
      explanation: 'O compilador não sabe o que vão digitar; o erro que depende disso só aparece rodando.',
    },
    {
      id: 'BE3-M6-Q2', type: 'scenario',
      prompt: 'O programa escreveu "Somando o caixa..." e caiu com NumberFormatException na linha seguinte. O que aconteceu com a primeira frase?',
      data: { scenarios: [
        { id: 'a', text: 'Ela apareceu, porque rodou antes da queda.', correct: true },
        { id: 'b', text: 'Ela some, porque o programa caiu.', porque: 'O que já foi escrito no terminal fica. A exceção interrompe o que vem depois.' },
        { id: 'c', text: 'Ela nem roda, como no erro de compilação.', porque: 'No erro de compilação nada roda. Na exceção, roda tudo até a linha que caiu.' },
        { id: 'd', text: 'Ela aparece depois da mensagem de erro.', porque: 'Ela foi escrita antes, então aparece antes.' },
      ]},
      explanation: 'A exceção acontece rodando: o que veio antes já rodou.',
    },
    {
      id: 'BE3-M6-Q3', type: 'matching',
      prompt: 'Ligue cada exceção à família dela.',
      data: { pairs: [
        { left: 'NumberFormatException', right: 'Não verificada' },
        { left: 'ArithmeticException', right: 'Não verificada, como a de cima' },
        { left: 'SQLException', right: 'Verificada' },
        { left: 'class EstoqueEsgotado extends Exception', right: 'Verificada, como a de cima' },
      ]},
      explanation: 'Quem estende RuntimeException é não verificada; quem estende Exception direto é verificada.',
    },
    {
      id: 'BE3-M6-Q4', type: 'scenario',
      prompt: 'O javac respondeu: unreported exception EstoqueEsgotado; must be caught or declared to be thrown. Quais são os dois consertos?',
      data: { scenarios: [
        { id: 'a', text: 'Tratar com try e catch, ou avisar com throws.', correct: true },
        { id: 'b', text: 'Apagar o throw, ou trocar por println.', porque: 'Apagar o throw esconde o estoque esgotado: o programa segue como se tivesse vendido.' },
        { id: 'c', text: 'Rodar de novo, ou compilar com outra versão.', porque: 'A cobrança é do compilador, sempre. Quem chama precisa tratar ou declarar.' },
        { id: 'd', text: 'Pôr a chamada dentro de um if, ou de um for.', porque: 'if e for não tratam exceção. Só try e catch tratam, e throws passa adiante.' },
      ]},
      explanation: 'Exceção verificada: o compilador obriga a tratar ali ou declarar com throws.',
    },
    {
      id: 'BE3-M6-Q5', type: 'true_false',
      prompt: 'O compilador obriga a tratar a NumberFormatException do Integer.parseInt.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'NumberFormatException estende RuntimeException: é não verificada, e o compilador não cobra.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'As não verificadas ficam a cargo de quem programa; o compilador só cobra as verificadas.',
    },
    {
      id: 'BE3-M6-Q6', type: 'scenario',
      prompt: 'Num try, a primeira linha lança exceção e há um catch para ela. O que acontece com as outras linhas do try?',
      data: { scenarios: [
        { id: 'a', text: 'São puladas, e o catch roda.', correct: true },
        { id: 'b', text: 'Rodam, e depois o catch roda.', porque: 'Quando uma linha lança, o resto do try é pulado na hora.' },
        { id: 'c', text: 'Rodam, e o catch é ignorado.', porque: 'O catch existe justamente para esse caso. Ele roda quando o tipo da exceção bate.' },
        { id: 'd', text: 'O programa cai do mesmo jeito.', porque: 'Com um catch do tipo certo, a exceção é tratada e o programa segue.' },
      ]},
      explanation: 'Do ponto em que lançou, o programa vai direto para o catch, e depois segue.',
    },
    {
      id: 'BE3-M6-Q7', type: 'true_false',
      prompt: 'Um catch vazio, que não faz nada, é um jeito seguro de tratar uma exceção.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O catch vazio engole o erro: o programa segue como se tivesse dado certo, e ninguém fica sabendo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Tratar é decidir o que fazer: avisar, pedir de novo, desistir. Esconder não é tratar.',
    },
  ],

  /* ── Módulo 7 — O Maven ── */
  'm7-teoria': [
    {
      id: 'BE3-M7-Q1', type: 'multiple_choice',
      prompt: 'Para que serve o Maven?',
      data: { options: [
        { id: 'a', text: 'Baixar as dependências e montar o projeto.', correct: true },
        { id: 'b', text: 'Escrever o código Java por você.', porque: 'O Maven não escreve código. Ele baixa o que o projeto pede, compila e empacota.' },
        { id: 'c', text: 'Rodar o bytecode no lugar da JVM.', porque: 'Quem roda o bytecode é sempre a JVM. O Maven só a chama.' },
        { id: 'd', text: 'Guardar os dados do programa.', porque: 'Os dados vão para o banco. O Maven cuida do projeto, e não do que o programa guarda.' },
      ]},
      explanation: 'O Maven é o gerenciador de dependências e a ferramenta de build do Java.',
    },
    {
      id: 'BE3-M7-Q2', type: 'scenario',
      prompt: 'O programa responde No suitable driver found for jdbc:sqlite:cantina.db. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'A dependência do sqlite-jdbc no pom.xml.', correct: true },
        { id: 'b', text: 'Criar o arquivo cantina.db à mão.', porque: 'O SQLite cria o arquivo sozinho. O que falta é o driver que sabe falar com ele.' },
        { id: 'c', text: 'Um try e catch em volta da conexão.', porque: 'O try só trataria a falha. O driver continuaria faltando.' },
        { id: 'd', text: 'Trocar o java.sql por outro import.', porque: 'O java.sql está sempre lá. O que falta é a biblioteca do SQLite, que o Maven traz.' },
      ]},
      explanation: 'Sem a dependência no pom.xml, ninguém sabe falar jdbc:sqlite.',
    },
    {
      id: 'BE3-M7-Q3', type: 'matching',
      prompt: 'Ligue cada parte do pom.xml ao que ela diz.',
      data: { pairs: [
        { left: 'groupId', right: 'O grupo de quem fez' },
        { left: 'artifactId', right: 'O nome do projeto' },
        { left: 'version', right: 'A versão' },
        { left: 'dependency', right: 'Uma biblioteca que o projeto usa' },
      ]},
      explanation: 'Grupo, nome e versão identificam qualquer coisa no Maven, o seu projeto e as dependências.',
    },
    {
      id: 'BE3-M7-Q4', type: 'true_false',
      prompt: 'Uma dependência pode trazer outras junto, sem você escrevê-las no pom.xml.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'São as dependências transitivas: o que a sua dependência pede, o Maven traz também.' },
      ]},
      explanation: 'O mvn dependency:tree mostra a árvore inteira, com o que veio junto.',
    },
    {
      id: 'BE3-M7-Q5', type: 'ordering',
      prompt: 'Ordene as fases que o mvn package roda.',
      data: { items: [
        { id: 'a', text: 'validate', order: 1 },
        { id: 'b', text: 'compile', order: 2 },
        { id: 'c', text: 'test', order: 3 },
        { id: 'd', text: 'package', order: 4 },
      ]},
      explanation: 'Pedir uma fase roda todas as de antes dela, sempre na mesma ordem.',
    },
    {
      id: 'BE3-M7-Q6', type: 'scenario',
      prompt: 'java -jar target/cantina-1.0.jar respondeu: nenhum atributo de manifesto principal. O que roda o programa?',
      data: { scenarios: [
        { id: 'a', text: 'java -cp target/cantina-1.0.jar cantina.App', correct: true },
        { id: 'b', text: 'mvn package de novo, até dar certo.', porque: 'O jar sai igual a cada package: ele não diz onde está o main. É preciso dizer a classe.' },
        { id: 'c', text: 'java target/cantina-1.0.jar, sem o -jar.', porque: 'Sem o -jar, o java procura uma classe com esse nome, que não existe.' },
        { id: 'd', text: 'javac target/cantina-1.0.jar', porque: 'O javac compila .java. O jar já está compilado.' },
      ]},
      explanation: 'O jar do Maven não diz qual classe tem o main. Com o -cp, você diz.',
    },
    {
      id: 'BE3-M7-Q7', type: 'true_false',
      prompt: 'Na segunda vez que o projeto compila, o Maven baixa as dependências de novo da internet.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O que já foi baixado fica no repositório local, o .m2, e o Maven usa de lá.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O repositório local guarda o que já foi baixado uma vez.',
    },
  ],

  /* ── Módulo 8 — O aplicativo com banco ── */
  'm8-teoria': [
    {
      id: 'BE3-M8-Q1', type: 'multiple_choice',
      prompt: 'O que o next() do ResultSet faz?',
      data: { options: [
        { id: 'a', text: 'Anda uma linha e diz se ainda havia linha.', correct: true },
        { id: 'b', text: 'Manda o próximo comando SQL.', porque: 'O ResultSet só percorre o que o SELECT devolveu. Comando novo vai pelo Statement.' },
        { id: 'c', text: 'Pula para a última linha do resultado.', porque: 'O next anda uma por vez. É por isso que se usa num while.' },
        { id: 'd', text: 'Abre a conexão com o banco.', porque: 'Quem abre a conexão é o DriverManager.getConnection.' },
      ]},
      explanation: 'while (r.next()) percorre o resultado linha por linha, até acabar.',
    },
    {
      id: 'BE3-M8-Q2', type: 'scenario',
      prompt: 'O nome Biscoito d\'Ana, colado no SQL com +, quebrou o comando. Qual o conserto?',
      data: { scenarios: [
        { id: 'a', text: 'Um PreparedStatement, com ? e setString.', correct: true },
        { id: 'b', text: 'Apagar o apóstrofo do nome.', porque: 'O nome é da pessoa, e está certo. Quem precisa mudar é o jeito de mandar o comando.' },
        { id: 'c', text: 'Pôr o nome entre aspas duplas.', porque: 'Outro nome com aspas duplas quebraria de novo. O valor precisa ir separado do comando.' },
        { id: 'd', text: 'Um try em volta do INSERT.', porque: 'O try só esconderia a falha. O nome continuaria sem entrar.' },
      ]},
      explanation: 'Com ? e set, o valor vai separado e nunca se confunde com o comando.',
    },
    {
      id: 'BE3-M8-Q3', type: 'true_false',
      prompt: 'Colar com + o que alguém digitou no SQL deixa essa pessoa mandar comandos ao banco.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É a injeção de SQL: quem digita um pedaço de comando faz o banco executá-lo.' },
      ]},
      explanation: 'Todo valor que veio de fora vai por ? e set, e nunca colado.',
    },
    {
      id: 'BE3-M8-Q4', type: 'scenario',
      prompt: 'O close() da conexão está na última linha do método, e uma exceção acontece no meio. O que acontece com a conexão?',
      data: { scenarios: [
        { id: 'a', text: 'Fica aberta, porque o close() foi pulado.', correct: true },
        { id: 'b', text: 'Fecha sozinha quando a exceção acontece.', porque: 'Só fecha sozinha com o try-with-resources. Aqui, o caminho pulou o close().' },
        { id: 'c', text: 'Fecha na próxima vez que o programa rodar.', porque: 'Cada execução abre a sua. A que ficou aberta continua ocupando o banco.' },
        { id: 'd', text: 'O compilador não deixa esse código existir.', porque: 'Compila. Esquecer de fechar é um defeito que só aparece rodando.' },
      ]},
      explanation: 'O try-with-resources fecha por qualquer caminho, até numa exceção.',
    },
    {
      id: 'BE3-M8-Q5', type: 'multiple_choice',
      prompt: 'O que um LancheDao concentra?',
      data: { options: [
        { id: 'a', text: 'Todo o SQL que guarda e busca lanches.', correct: true },
        { id: 'b', text: 'As regras de preço de cada lanche.', porque: 'A regra de preço é do Lanche. O DAO só guarda e busca.' },
        { id: 'c', text: 'A tela que mostra os lanches.', porque: 'O DAO não desenha nada. Ele fala com o banco para o resto do programa.' },
        { id: 'd', text: 'As dependências do pom.xml.', porque: 'Quem cuida das dependências é o Maven.' },
      ]},
      explanation: 'Com o DAO, o resto do programa trabalha com objetos e nunca escreve SQL.',
    },
    {
      id: 'BE3-M8-Q6', type: 'scenario',
      prompt: 'Na apresentação, a Ana rodou o programa duas vezes e mostrou os membros da primeira na segunda. O que isso prova?',
      data: { scenarios: [
        { id: 'a', text: 'Que os dados ficaram no banco, e não na memória.', correct: true },
        { id: 'b', text: 'Que o programa compilou duas vezes.', porque: 'Compilar não guarda dado nenhum. Os membros voltaram porque estão no arquivo do banco.' },
        { id: 'c', text: 'Que a JVM lembra da execução anterior.', porque: 'Cada execução começa com a memória vazia. Quem lembra é o banco.' },
        { id: 'd', text: 'Que o ResultSet guarda as linhas.', porque: 'O ResultSet some com a execução. Os dados estão no arquivo .db.' },
      ]},
      explanation: 'Persistência é o dado sobreviver ao fim do programa. A segunda execução é a prova.',
    },
    {
      id: 'BE3-M8-Q7', type: 'matching',
      prompt: 'Ligue cada peça do JDBC ao que ela faz.',
      data: { pairs: [
        { left: 'DriverManager', right: 'Abre a conexão pelo endereço' },
        { left: 'Connection', right: 'A conversa aberta com o banco' },
        { left: 'PreparedStatement', right: 'O comando com os valores à parte' },
        { left: 'ResultSet', right: 'As linhas que o SELECT devolveu' },
      ]},
      explanation: 'Abre-se a conexão, manda-se o comando, e percorre-se o resultado.',
    },
  ],
};
