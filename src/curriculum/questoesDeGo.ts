import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-SI003 Go.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico mais comum é o programa que compila
 * e erra calado: o erro jogado fora com o _, a main que acaba antes das
 * rotinas, o canal que ninguém fecha, o total que perde somas, a versão
 * rápida que conta diferente.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_GO: Record<string, Question[]> = {
  /* ── Módulo 1 — Um binário só ── */
  'm1-teoria': [
    {
      id: 'SI3-M1-Q1', type: 'multiple_choice',
      prompt: 'Como um programa em Go chega a rodar?',
      data: { options: [
        { id: 'a', text: 'O go build traduz tudo e grava um executável.', correct: true },
        { id: 'b', text: 'O Go lê o main.go uma linha por vez.', porque: 'Isso é o que um interpretador faz. O Go é compilado, como o C: traduz o programa inteiro antes.' },
        { id: 'c', text: 'O navegador roda o main.go e mostra o resultado.', porque: 'O main.go não roda direto em lugar nenhum: o go build o transforma em executável.' },
        { id: 'd', text: 'O ./cantina recompila o código a cada vez.', porque: 'O ./cantina roda o que o último go build gravou. Mudou o código, é preciso compilar de novo.' },
      ]},
      explanation: 'O Go é compilado: o go build grava o executável, e o ./cantina roda esse arquivo.',
    },
    {
      id: 'SI3-M1-Q2', type: 'scenario',
      prompt: 'O go build responde "go.mod file not found in current directory". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Criar o módulo com go mod init cantina.', correct: true },
        { id: 'b', text: 'Escrever package main no topo do arquivo.', porque: 'O package main diz que o arquivo é um programa, mas a mensagem fala do go.mod, que diz que a pasta é um módulo.' },
        { id: 'c', text: 'Instalar o Go de novo no computador.', porque: 'O Go está lá: foi ele que respondeu. O que falta é o arquivo go.mod na pasta.' },
        { id: 'd', text: 'Rodar ./cantina antes de compilar.', porque: 'Sem compilar não há ./cantina para rodar, e o go build continua pedindo o go.mod.' },
      ]},
      explanation: 'A pasta precisa ser um módulo. O go mod init cria o go.mod uma vez, e daí em diante o go build funciona.',
    },
    {
      id: 'SI3-M1-Q3', type: 'true_false',
      prompt: 'Em Go, uma variável criada e nunca usada é só um aviso: o programa compila mesmo assim.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'No C era aviso; no Go é erro. O go build recusa o programa com declared and not used.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Variável e import sem uso são erros no Go: o programa não compila até tirá-los.',
    },
    {
      id: 'SI3-M1-Q4', type: 'scenario',
      prompt: 'Alguém comentou a única linha que usava a variável total, e o go build passou a recusar o programa. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O total passou a sobrar, e isso é erro.', correct: true },
        { id: 'b', text: 'Comentário dentro da função não é permitido.', porque: 'Comentários são permitidos em qualquer lugar. O problema é o que a variável virou sem a linha.' },
        { id: 'c', text: 'O total precisava ser declarado de novo.', porque: 'Declarar de novo não resolve: ela continuaria sem ninguém que a use.' },
        { id: 'd', text: 'O go build não lê arquivos com comentário.', porque: 'Ele lê, e ignora o comentário. Foi justamente por ignorar que a variável ficou sem uso.' },
      ]},
      explanation: 'Sem a linha que a usava, a variável sobrou, e no Go o que sobra não compila.',
    },
    {
      id: 'SI3-M1-Q5', type: 'multiple_choice',
      prompt: 'O que vai dentro do binário que o go build deixa?',
      data: { options: [
        { id: 'a', text: 'O programa e o que ele usa da biblioteca do Go.', correct: true },
        { id: 'b', text: 'Só o programa: a biblioteca vem do Go instalado.', porque: 'É o contrário: a biblioteca vai junto, e por isso ele roda onde o Go não está instalado.' },
        { id: 'c', text: 'O código-fonte, para compilar no outro computador.', porque: 'O binário são instruções de máquina, e não o código. Nada se compila no destino.' },
        { id: 'd', text: 'Só um atalho para o main.go.', porque: 'O binário é o programa inteiro, e roda mesmo sem o main.go na pasta.' },
      ]},
      explanation: 'É um binário único: o programa e a biblioteca num arquivo só, que roda sem o Go instalado.',
    },
    {
      id: 'SI3-M1-Q6', type: 'scenario',
      prompt: 'O computador da secretaria é Windows, e o programa foi feito no Linux. Qual é o caminho do Go?',
      data: { scenarios: [
        { id: 'a', text: 'GOOS=windows go build, e levar o .exe.', correct: true },
        { id: 'b', text: 'Levar o binário do Linux, que roda em todo sistema.', porque: 'O binário é feito para um sistema. O do Linux não roda no Windows.' },
        { id: 'c', text: 'Instalar o Go na secretaria e levar o main.go.', porque: 'Funciona, mas desperdiça a vantagem do binário único: o Go gera o do Windows daqui mesmo.' },
        { id: 'd', text: 'Renomear o binário para cantina.exe.', porque: 'Mudar o nome não muda as instruções de dentro, que continuam sendo para o Linux.' },
      ]},
      explanation: 'O GOOS na frente do go build escolhe o sistema: sai um cantina.exe, um arquivo só, que roda no Windows.',
    },
    {
      id: 'SI3-M1-Q7', type: 'matching',
      prompt: 'Ligue cada coisa ao que ela faz.',
      data: { pairs: [
        { left: 'go mod init cantina', right: 'Faz da pasta um módulo' },
        { left: 'go build', right: 'Grava o executável na pasta' },
        { left: './cantina', right: 'Roda o executável gravado' },
        { left: ':=', right: 'Cria a variável e escolhe o tipo' },
      ]},
      explanation: 'O módulo uma vez, o build a cada mudança, e o ./cantina para rodar o que o build deixou.',
    },
  ],

  /* ── Módulo 2 — O erro como valor ── */
  'm2-teoria': [
    {
      id: 'SI3-M2-Q1', type: 'multiple_choice',
      prompt: 'Como uma função em Go avisa que deu errado?',
      data: { options: [
        { id: 'a', text: 'Devolve um valor do tipo error.', correct: true },
        { id: 'b', text: 'Lança uma exceção que alguém pega.', porque: 'O Go não lança exceção para erro comum: o erro volta como valor, e quem chama confere.' },
        { id: 'c', text: 'Escreve o erro na tela sozinha.', porque: 'Ela não escreve nada: devolve o erro, e quem chamou decide o que fazer com ele.' },
        { id: 'd', text: 'Devolve -1 no lugar do resultado.', porque: 'Isso era um costume do C. Em Go o erro tem o seu próprio valor, separado do resultado.' },
      ]},
      explanation: 'O erro é o último valor que a função devolve, e o nil quer dizer que deu tudo certo.',
    },
    {
      id: 'SI3-M2-Q2', type: 'scenario',
      prompt: 'preco, _ := strconv.Atoi(texto) recebeu "doze". O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O preco vira 0, e ninguém fica sabendo.', correct: true },
        { id: 'b', text: 'O programa cai com um erro na tela.', porque: 'Ele não cai: o _ aceitou o erro e o jogou fora.' },
        { id: 'c', text: 'O preco vira 12, porque o Go entende o texto.', porque: 'O Atoi só lê algarismos. Escrito por extenso, o número não é lido.' },
        { id: 'd', text: 'O go build recusa a linha.', porque: 'A linha compila: o _ é permitido. O defeito aparece na hora de rodar, calado.' },
      ]},
      explanation: 'O _ jogou o erro fora: o Atoi devolveu 0, e o zero seguiu como se fosse um preço.',
    },
    {
      id: 'SI3-M2-Q3', type: 'true_false',
      prompt: 'Quando uma função devolve um erro diferente de nil, o valor que vem junto não deve ser usado como resultado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Com erro, o valor é só o zero do tipo, posto ali porque a função tem de devolver alguma coisa.' },
      ]},
      explanation: 'Com erro, o valor é o zero do tipo. Quem usa esse zero como resultado faz a conta errada sem saber.',
    },
    {
      id: 'SI3-M2-Q4', type: 'multiple_choice',
      prompt: 'Qual é a assinatura de uma função que lê um preço e pode dar errado?',
      data: { options: [
        { id: 'a', text: 'func lerPreco(t string) (int, error)', correct: true },
        { id: 'b', text: 'func lerPreco(t string) error int', porque: 'Os dois valores que voltam vão entre parênteses, e o error costuma vir por último.' },
        { id: 'c', text: 'func lerPreco(t string, err error) int', porque: 'Assim o erro é um parâmetro que entra, e não um valor que volta.' },
        { id: 'd', text: 'func lerPreco(t string) int', porque: 'Só com o int, a função não tem como avisar que o texto não era número.' },
      ]},
      explanation: 'O que a função devolve vem entre parênteses, com o error por último.',
    },
    {
      id: 'SI3-M2-Q5', type: 'scenario',
      prompt: 'A ferramenta não acha o arquivo que o usuário digitou. Qual é a reação certa?',
      data: { scenarios: [
        { id: 'a', text: 'Erro no os.Stderr e os.Exit(1).', correct: true },
        { id: 'b', text: 'panic(err), para mostrar a pilha inteira.', porque: 'O panic é para o que não devia acontecer nunca. Arquivo digitado errado acontece, e merece uma frase, não a pilha.' },
        { id: 'c', text: 'Escrever o erro na saída e terminar com zero.', porque: 'Na saída o erro se mistura com o resultado, e o zero diz a quem chamou que deu certo.' },
        { id: 'd', text: 'Seguir com a lista vazia, sem dizer nada.', porque: 'Calado, o usuário acha que o arquivo estava vazio, e não que ele não existe.' },
      ]},
      explanation: 'O erro vai para o erro padrão, e o código 1 diz a quem chamou que deu errado.',
    },
    {
      id: 'SI3-M2-Q6', type: 'multiple_choice',
      prompt: 'Para que serve o %w em fmt.Errorf("linha %d: %w", n, err)?',
      data: { options: [
        { id: 'a', text: 'Embrulhar o erro de dentro.', correct: true },
        { id: 'b', text: 'Escrever o erro em letras maiúsculas.', porque: 'O %w não muda o texto: ele guarda o erro original dentro do novo.' },
        { id: 'c', text: 'Ignorar o erro que veio de dentro.', porque: 'É o contrário: o erro de dentro continua lá, com o lugar onde aconteceu na frente.' },
        { id: 'd', text: 'Transformar o erro num número.', porque: 'O resultado continua sendo um error, agora com mais contexto.' },
      ]},
      explanation: 'O %w acrescenta onde aconteceu e mantém o que aconteceu: a linha e o motivo vêm juntos.',
    },
    {
      id: 'SI3-M2-Q7', type: 'ordering',
      prompt: 'Ordene o jeito Go de chamar uma função que pode dar errado.',
      data: { items: [
        { id: 'a', text: 'Chamar: valor, err := funcao()', order: 1 },
        { id: 'b', text: 'Conferir: if err != nil', order: 2 },
        { id: 'c', text: 'Com erro, dizer o que houve e sair', order: 3 },
        { id: 'd', text: 'Sem erro, seguir usando o valor', order: 4 },
      ]},
      explanation: 'Chama, confere logo embaixo, trata o erro, e só então usa o valor.',
    },
  ],

  /* ── Módulo 3 — Rotinas leves ── */
  'm3-teoria': [
    {
      id: 'SI3-M3-Q1', type: 'multiple_choice',
      prompt: 'O que é uma rotina leve, a goroutine?',
      data: { options: [
        { id: 'a', text: 'Uma função rodando ao mesmo tempo que o resto.', correct: true },
        { id: 'b', text: 'Uma função que roda mais devagar para gastar menos.', porque: 'Leve quer dizer que custa pouca memória para criar, e não que roda devagar.' },
        { id: 'c', text: 'Um programa separado, com o seu próprio executável.', porque: 'A rotina mora dentro do mesmo programa e enxerga as mesmas variáveis.' },
        { id: 'd', text: 'Uma função que só roda depois que a main termina.', porque: 'Ela roda junto com a main. E quando a main termina, o programa acaba com ela.' },
      ]},
      explanation: 'O go na frente da chamada começa a função e segue para a linha de baixo na hora, sem esperar.',
    },
    {
      id: 'SI3-M3-Q2', type: 'scenario',
      prompt: 'A main faz go avisar() e termina logo depois. O aviso nunca aparece. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O programa acabou com a rotina no meio.', correct: true },
        { id: 'b', text: 'O go só funciona com funções sem nome.', porque: 'Funciona com qualquer função. O problema é ninguém esperar a rotina terminar.' },
        { id: 'c', text: 'A rotina escreve num lugar que a tela não mostra.', porque: 'Ela escreve na mesma saída da main. Não deu tempo de escrever.' },
        { id: 'd', text: 'O Go roda as rotinas só no fim do programa.', porque: 'Elas começam na hora. Mas o fim da main é o fim do programa, e leva junto quem não terminou.' },
      ]},
      explanation: 'Quando a main termina, o programa acaba, e as rotinas que ainda estavam no meio acabam junto.',
    },
    {
      id: 'SI3-M3-Q3', type: 'scenario',
      prompt: 'Para esperar as rotinas, alguém pôs time.Sleep(time.Second) no fim da main. O que há de errado?',
      data: { scenarios: [
        { id: 'a', text: 'O tempo chutado pode não bastar.', correct: true },
        { id: 'b', text: 'O time.Sleep não existe em Go.', porque: 'Existe. O problema é que ele espera um tempo, e não as rotinas.' },
        { id: 'c', text: 'Nada: um segundo é sempre suficiente.', porque: 'Num computador mais lento, ou com mais trabalho, um segundo deixa de bastar sem aviso.' },
        { id: 'd', text: 'O Sleep faz as rotinas pararem também.', porque: 'Ele para só a main. As rotinas seguem — e podem não ter terminado quando ele acabar.' },
      ]},
      explanation: 'Esperar um tempo não é esperar as rotinas. O WaitGroup espera exatamente até a última terminar.',
    },
    {
      id: 'SI3-M3-Q4', type: 'ordering',
      prompt: 'Ordene o uso do sync.WaitGroup.',
      data: { items: [
        { id: 'a', text: 'wg.Add(1) antes de criar a rotina', order: 1 },
        { id: 'b', text: 'go func() com defer wg.Done()', order: 2 },
        { id: 'c', text: 'wg.Wait() na main', order: 3 },
        { id: 'd', text: 'Usar o que as rotinas produziram', order: 4 },
      ]},
      explanation: 'Conta antes de sair, desconta quando termina, e a main espera o contador zerar antes de usar o resultado.',
    },
    {
      id: 'SI3-M3-Q5', type: 'true_false',
      prompt: 'Um programa em Go com mil rotinas ao mesmo tempo é comum, porque cada uma custa pouca memória.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Cada rotina começa com uns poucos kilobytes, e quem as reveza é o próprio Go. Mil é pouco.' },
      ]},
      explanation: 'É por custar pouco que ela se chama leve: uma rotina por tarefa é o jeito comum de escrever em Go.',
    },
    {
      id: 'SI3-M3-Q6', type: 'scenario',
      prompt: 'Três rotinas escrevem "pronto" na tela, e a ordem muda de uma execução para outra. Como deixar a ordem fixa?',
      data: { scenarios: [
        { id: 'a', text: 'Cada uma guarda na sua posição.', correct: true },
        { id: 'b', text: 'Criar as rotinas em ordem alfabética.', porque: 'A ordem em que elas começam não é a ordem em que terminam.' },
        { id: 'c', text: 'Pôr um time.Sleep diferente em cada uma.', porque: 'Tempos chutados dão a ordem certa às vezes, e erram no computador mais lento.' },
        { id: 'd', text: 'Não tem jeito: rotina não guarda resultado.', porque: 'Tem: cada uma escreve numa posição da lista, e a main lê a lista depois do Wait.' },
      ]},
      explanation: 'As rotinas terminam em qualquer ordem. Guardando cada resultado no seu lugar, a main escreve na ordem que quiser.',
    },
    {
      id: 'SI3-M3-Q7', type: 'multiple_choice',
      prompt: 'Por que o defer wg.Done() vai na primeira linha da rotina?',
      data: { options: [
        { id: 'a', text: 'Para rodar por qualquer saída.', correct: true },
        { id: 'b', text: 'Para o Done rodar antes do trabalho.', porque: 'O defer adia: o Done roda quando a função termina, e não na hora em que está escrito.' },
        { id: 'c', text: 'Porque o Go não deixa escrever Done no fim.', porque: 'Deixa. O defer só garante que ele não seja esquecido num return do meio.' },
        { id: 'd', text: 'Para a rotina rodar mais depressa.', porque: 'O defer não muda a velocidade: muda quando o Done acontece.' },
      ]},
      explanation: 'O defer roda na saída da função, por qualquer caminho: o contador nunca fica esperando alguém que já saiu.',
    },
  ],

  /* ── Módulo 4 — Canais ── */
  'm4-teoria': [
    {
      id: 'SI3-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é um canal em Go?',
      data: { options: [
        { id: 'a', text: 'Um cano por onde rotinas trocam valores.', correct: true },
        { id: 'b', text: 'Uma variável que todas as rotinas podem mudar.', porque: 'Isso é o que causa corrida. O canal entrega o valor de uma rotina para outra.' },
        { id: 'c', text: 'Um arquivo onde as rotinas escrevem.', porque: 'O canal mora na memória do programa, e não no disco.' },
        { id: 'd', text: 'Outro nome para a rotina leve.', porque: 'A rotina é quem trabalha; o canal é por onde ela entrega o trabalho.' },
      ]},
      explanation: 'O canal tem tipo, e quem põe com <- entrega o valor a quem tira do outro lado.',
    },
    {
      id: 'SI3-M4-Q2', type: 'scenario',
      prompt: 'O programa termina com "all goroutines are asleep - deadlock!". O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Todas esperavam; nenhuma andava.', correct: true },
        { id: 'b', text: 'Uma rotina dividiu por zero.', porque: 'Divisão por zero dá outro erro. O deadlock é todo mundo esperando.' },
        { id: 'c', text: 'O programa usou memória demais.', porque: 'A mensagem não fala de memória: diz que todas as rotinas estão dormindo, esperando.' },
        { id: 'd', text: 'O canal foi fechado duas vezes.', porque: 'Fechar duas vezes dá outro pânico. O deadlock é esperar o que ninguém vai mandar.' },
      ]},
      explanation: 'O impasse: cada rotina espera alguma coisa que só outra poderia fazer, e nenhuma pode andar. O Go para e diz onde.',
    },
    {
      id: 'SI3-M4-Q3', type: 'scenario',
      prompt: 'Um for p := range pedidos escreve todos os pedidos e depois o programa trava num impasse. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Quem põe no canal fechar com close.', correct: true },
        { id: 'b', text: 'Um time.Sleep depois do laço.', porque: 'O laço nem termina: ele continua esperando um próximo pedido que nunca vem.' },
        { id: 'c', text: 'Trocar o range por um laço de 1 a 10.', porque: 'Funcionaria só se fossem sempre dez. O close é o que avisa que acabou, qualquer que seja o número.' },
        { id: 'd', text: 'Criar o canal com folga.', porque: 'A folga adia a espera de quem põe; quem lê com range continua esperando o close.' },
      ]},
      explanation: 'O range lê até o canal fechar. Sem o close, ele espera o próximo para sempre.',
    },
    {
      id: 'SI3-M4-Q4', type: 'true_false',
      prompt: 'Num canal sem folga, quem põe um valor espera até alguém tirar.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Sem folga, o canal é um encontro: o valor só passa quando os dois lados estão lá.' },
      ]},
      explanation: 'Sem folga, pôr e tirar acontecem juntos. É por isso que o canal também sincroniza.',
    },
    {
      id: 'SI3-M4-Q5', type: 'multiple_choice',
      prompt: 'Quem deve fechar o canal?',
      data: { options: [
        { id: 'a', text: 'Quem põe os valores nele.', correct: true },
        { id: 'b', text: 'Quem tira os valores dele.', porque: 'Quem tira não sabe se vem mais. E pôr num canal fechado derruba o programa.' },
        { id: 'c', text: 'Ninguém: o Go fecha sozinho.', porque: 'O Go não adivinha que acabou. Sem o close, o range espera para sempre.' },
        { id: 'd', text: 'Qualquer rotina, assim que der.', porque: 'Fechar antes de terminar de pôr derruba quem ainda ia pôr.' },
      ]},
      explanation: 'Só quem põe sabe que terminou. Com várias rotinas pondo, quem fecha é quem esperou todas terminarem.',
    },
    {
      id: 'SI3-M4-Q6', type: 'scenario',
      prompt: 'fila := make(chan string, 3) recebe três valores seguidos da mesma rotina, sem ninguém tirando. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Os três cabem, e a rotina segue.', correct: true },
        { id: 'b', text: 'Impasse logo no primeiro valor.', porque: 'Isso aconteceria sem folga. Com folga para três, os três cabem.' },
        { id: 'c', text: 'O terceiro substitui o primeiro.', porque: 'O canal não joga valor fora: guarda os três em ordem.' },
        { id: 'd', text: 'O go build recusa a terceira linha.', porque: 'O compilador não conta quantos cabem. Tudo isso acontece na hora de rodar.' },
      ]},
      explanation: 'A folga guarda até três sem ninguém do outro lado. O quarto esperaria alguém tirar.',
    },
    {
      id: 'SI3-M4-Q7', type: 'matching',
      prompt: 'Ligue cada linha ao que ela faz.',
      data: { pairs: [
        { left: 'c := make(chan int)', right: 'Cria um canal de inteiros' },
        { left: 'c <- 5', right: 'Põe o 5 no canal' },
        { left: 'x := <-c', right: 'Tira um valor do canal' },
        { left: 'close(c)', right: 'Avisa que não vem mais nada' },
      ]},
      explanation: 'A seta aponta para onde o valor vai: para dentro do canal, ou para fora dele.',
    },
  ],

  /* ── Módulo 5 — A condição de corrida ── */
  'm5-teoria': [
    {
      id: 'SI3-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é uma condição de corrida?',
      data: { options: [
        { id: 'a', text: 'Duas rotinas na mesma variável.', correct: true },
        { id: 'b', text: 'Duas rotinas que terminam ao mesmo tempo.', porque: 'Terminar junto não estraga nada. O defeito é mexer na mesma variável sem ordem.' },
        { id: 'c', text: 'Um programa que roda rápido demais.', porque: 'Corrida não é velocidade: é o resultado depender de quem chega antes na variável.' },
        { id: 'd', text: 'Uma rotina esperando outra para sempre.', porque: 'Isso é o impasse. Na corrida ninguém espera: as duas mexem ao mesmo tempo.' },
      ]},
      explanation: 'Duas rotinas tocando a mesma variável ao mesmo tempo, com pelo menos uma escrevendo, e o resultado depende de quem chega antes.',
    },
    {
      id: 'SI3-M5-Q2', type: 'scenario',
      prompt: 'Duas rotinas fazem caixa++ mil vezes cada, e o total sai 1.874. Onde foram parar as outras vendas?',
      data: { scenarios: [
        { id: 'a', text: 'Duas leram o mesmo valor.', correct: true },
        { id: 'b', text: 'Uma das rotinas não chegou a rodar.', porque: 'As duas rodaram: o total passou de mil. Somas se perderam no meio.' },
        { id: 'c', text: 'O Go arredondou o total para baixo.', porque: 'Não há arredondamento com inteiros. O caixa++ é ler, somar e escrever, e as duas se atropelaram.' },
        { id: 'd', text: 'O int não guarda números acima de mil.', porque: 'O int guarda números muito maiores. O total certo, 2.000, caberia folgado.' },
      ]},
      explanation: 'O caixa++ são três passos. Quando as duas leem o mesmo valor antes de escrever, uma soma some.',
    },
    {
      id: 'SI3-M5-Q3', type: 'true_false',
      prompt: 'Se o programa com corrida deu o total certo uma vez, então ele não tem corrida.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A corrida depende de quem chega antes: acerta numa execução e erra na outra.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O acerto de uma vez não prova nada. É por isso que existe o detector, que acusa pelo que o programa pode fazer.',
    },
    {
      id: 'SI3-M5-Q4', type: 'multiple_choice',
      prompt: 'O que o go run -race faz?',
      data: { options: [
        { id: 'a', text: 'Aponta as linhas da corrida.', correct: true },
        { id: 'b', text: 'Conserta a corrida sozinho.', porque: 'Ele só aponta. Consertar é trabalho de quem escreve o programa.' },
        { id: 'c', text: 'Faz o programa rodar mais rápido.', porque: 'É o contrário: vigiado, o programa fica mais lento.' },
        { id: 'd', text: 'Roda as rotinas uma de cada vez.', porque: 'As rotinas continuam juntas. O detector anota quem mexeu em cada variável.' },
      ]},
      explanation: 'Com o -race, cada acesso é anotado, e a corrida sai com as duas linhas e onde cada rotina foi criada.',
    },
    {
      id: 'SI3-M5-Q5', type: 'scenario',
      prompt: 'Para acabar com a corrida, alguém tirou o go e passou a chamar as funções uma depois da outra. O que se perdeu?',
      data: { scenarios: [
        { id: 'a', text: 'A concorrência.', correct: true },
        { id: 'b', text: 'Nada: era só isso que faltava.', porque: 'A conta ficou certa, mas o motivo de ter rotinas era fazer as coisas ao mesmo tempo.' },
        { id: 'c', text: 'O total passou a sair errado.', porque: 'O total fica certo, com uma rotina só. O que some é a concorrência.' },
        { id: 'd', text: 'O programa parou de compilar.', porque: 'Ele compila e acerta. O conserto certo mantém as rotinas e põe uma ordem no acesso.' },
      ]},
      explanation: 'Tirar as rotinas acerta a conta e joga fora o que elas faziam. O Mutex ou o canal acertam sem perder isso.',
    },
    {
      id: 'SI3-M5-Q6', type: 'ordering',
      prompt: 'Ordene o que uma rotina faz para somar no caixa com o Mutex.',
      data: { items: [
        { id: 'a', text: 'mu.Lock()', order: 1 },
        { id: 'b', text: 'Ler o caixa', order: 2 },
        { id: 'c', text: 'Escrever o caixa mais um', order: 3 },
        { id: 'd', text: 'mu.Unlock()', order: 4 },
      ]},
      explanation: 'Entre o Lock e o Unlock, só uma rotina mexe no caixa: ler e escrever acontecem inteiros antes da próxima.',
    },
    {
      id: 'SI3-M5-Q7', type: 'multiple_choice',
      prompt: 'Qual destes também acaba com a corrida no caixa, sem tirar as rotinas?',
      data: { options: [
        { id: 'a', text: 'As rotinas entregam a uma só, pelo canal.', correct: true },
        { id: 'b', text: 'Declarar o caixa com var em vez de :=.', porque: 'O jeito de criar a variável não muda quem mexe nela ao mesmo tempo.' },
        { id: 'c', text: 'Escrever caixa = caixa + 1 em vez de caixa++.', porque: 'São os mesmos três passos — ler, somar, escrever — com outra grafia.' },
        { id: 'd', text: 'Rodar com go run -race.', porque: 'O detector aponta a corrida; ele não a conserta.' },
      ]},
      explanation: 'Se só uma rotina mexe no caixa e as outras entregam pelo canal, não há duas tocando a mesma variável.',
    },
  ],

  /* ── Módulo 6 — O relógio das duas versões ── */
  'm6-teoria': [
    {
      id: 'SI3-M6-Q1', type: 'multiple_choice',
      prompt: 'Como se mede quanto tempo um trecho levou em Go?',
      data: { options: [
        { id: 'a', text: 'Com time.Now e time.Since.', correct: true },
        { id: 'b', text: 'Contando as linhas do trecho.', porque: 'Linhas não dizem tempo: um laço de duas linhas pode levar mais que cem linhas soltas.' },
        { id: 'c', text: 'time.Sleep no começo e no fim.', porque: 'O Sleep espera, e não mede. Ele só aumentaria o tempo.' },
        { id: 'd', text: 'Olhando o relógio da parede.', porque: 'Os tempos aqui são de milissegundos: o relógio da parede não chega lá.' },
      ]},
      explanation: 'O time.Now guarda a hora, e o time.Since devolve uma Duration com quanto passou.',
    },
    {
      id: 'SI3-M6-Q2', type: 'scenario',
      prompt: 'A versão concorrente levou 1 ms e deu 9.590; a sequencial levou 4 ms e deu 9.592. O que se conclui?',
      data: { scenarios: [
        { id: 'a', text: 'A concorrente está errada.', correct: true },
        { id: 'b', text: 'A concorrente é melhor, quatro vezes mais rápida.', porque: 'Rápida e errada não é melhor. As duas têm de dar o mesmo resultado antes de comparar tempos.' },
        { id: 'c', text: 'As duas estão certas: a diferença é pequena.', porque: 'A conta é a mesma, então o resultado tem de ser o mesmo. Dois a menos é um defeito.' },
        { id: 'd', text: 'A sequencial está errada, por ser mais lenta.', porque: 'Ser lenta não é errar. O resultado diferente é que denuncia uma das duas.' },
      ]},
      explanation: 'Comparar tempos só faz sentido entre versões que dão o mesmo resultado. Um pedaço esquecido conta diferente.',
    },
    {
      id: 'SI3-M6-Q3', type: 'true_false',
      prompt: 'O tempo medido de um programa é o mesmo em qualquer computador.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Muda com o processador, com quantos núcleos ele tem e com o que mais está rodando.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O número muda de máquina para máquina. O que se compara é a razão entre duas versões medidas do mesmo jeito.',
    },
    {
      id: 'SI3-M6-Q4', type: 'multiple_choice',
      prompt: 'Com quatro pedaços iguais em quatro núcleos, a versão concorrente costuma ficar quanto mais rápida?',
      data: { options: [
        { id: 'a', text: 'Perto de quatro vezes.', correct: true },
        { id: 'b', text: 'Exatamente quatro vezes, sempre.', porque: 'Partir o trabalho e juntar os resultados também custam, e os pedaços não terminam juntos.' },
        { id: 'c', text: 'Dezesseis vezes, quatro por quatro.', porque: 'Cada núcleo faz um quarto do trabalho: o ganho máximo é quatro.' },
        { id: 'd', text: 'Igual à sequencial: núcleo não muda nada.', porque: 'Com núcleos livres, os pedaços andam de verdade ao mesmo tempo, e o tempo cai.' },
      ]},
      explanation: 'Quatro núcleos dividem o trabalho por até quatro. Partir e juntar custam um pouco, e o ganho fica abaixo disso.',
    },
    {
      id: 'SI3-M6-Q5', type: 'scenario',
      prompt: 'A medição começa antes de ler o arquivo e termina depois de escrever tudo na tela. O que ela mede?',
      data: { scenarios: [
        { id: 'a', text: 'O trabalho e a tela juntos.', correct: true },
        { id: 'b', text: 'Só a conta, que é o que interessa.', porque: 'A leitura e a escrita estão dentro do intervalo, e entram no número.' },
        { id: 'c', text: 'Só o tempo de compilar.', porque: 'A compilação acontece antes, no go build, e não entra em nenhum time.Now.' },
        { id: 'd', text: 'Nada: o time.Since só mede rotinas.', porque: 'Ele mede qualquer intervalo entre o time.Now e ele.' },
      ]},
      explanation: 'Mede-se só o trabalho que se quer comparar. Ler o arquivo e escrever na tela ficam fora do intervalo.',
    },
    {
      id: 'SI3-M6-Q6', type: 'ordering',
      prompt: 'Ordene a versão concorrente de uma conta grande.',
      data: { items: [
        { id: 'a', text: 'Partir o trabalho em pedaços', order: 1 },
        { id: 'b', text: 'Uma rotina para cada pedaço', order: 2 },
        { id: 'c', text: 'Cada rotina entrega o seu resultado pelo canal', order: 3 },
        { id: 'd', text: 'A main soma o que chegou', order: 4 },
      ]},
      explanation: 'Partir, dar um pedaço para cada rotina, receber pelo canal e juntar.',
    },
    {
      id: 'SI3-M6-Q7', type: 'multiple_choice',
      prompt: 'O que torna honesta a comparação entre a versão sequencial e a concorrente?',
      data: { options: [
        { id: 'a', text: 'Mesma entrada, mesmo resultado.', correct: true },
        { id: 'b', text: 'Rodar cada uma uma vez só, para não cansar.', porque: 'Uma execução engana: a primeira costuma ser mais lenta, e o computador pode estar ocupado.' },
        { id: 'c', text: 'Dar uma entrada menor para a mais lenta.', porque: 'Com entradas diferentes, a comparação mede as entradas, e não as versões.' },
        { id: 'd', text: 'Medir cada uma num computador diferente.', porque: 'Cada computador tem a sua velocidade: o número passaria a medir a máquina.' },
      ]},
      explanation: 'Mesma entrada, mesmo resultado, mesmo computador, e mais de uma execução.',
    },
  ],

  /* ── Módulo 7 — Concorrência e paralelismo ── */
  'm7-teoria': [
    {
      id: 'SI3-M7-Q1', type: 'multiple_choice',
      prompt: 'O que é concorrência?',
      data: { options: [
        { id: 'a', text: 'Revezar entre várias tarefas.', correct: true },
        { id: 'b', text: 'Fazer várias tarefas no mesmo instante.', porque: 'Isso é paralelismo. A concorrência pode revezar: uma coisa de cada vez, várias em andamento.' },
        { id: 'c', text: 'Dois programas disputando o mesmo arquivo.', porque: 'Disputar um recurso pode acontecer, mas concorrência é o jeito de organizar várias tarefas em andamento.' },
        { id: 'd', text: 'Rodar o programa em vários computadores.', porque: 'Tudo acontece num computador só. Concorrência é sobre como o programa está organizado.' },
      ]},
      explanation: 'Concorrência é estar no meio de várias tarefas, revezando entre elas. Paralelismo é fazê-las no mesmo instante.',
    },
    {
      id: 'SI3-M7-Q2', type: 'scenario',
      prompt: 'Uma cozinheira sozinha põe o pastel no óleo, bate o suco enquanto ele frita, e volta para virá-lo. Isso é:',
      data: { scenarios: [
        { id: 'a', text: 'Concorrência sem paralelismo.', correct: true },
        { id: 'b', text: 'Paralelismo, porque são dois pedidos.', porque: 'Em cada instante ela faz uma coisa só. Paralelismo pediria duas mãos trabalhando ao mesmo tempo.' },
        { id: 'c', text: 'Nem um nem outro: é fazer em sequência.', porque: 'Em sequência ela terminaria o pastel antes de começar o suco. Ela revezou.' },
        { id: 'd', text: 'Concorrência e paralelismo ao mesmo tempo.', porque: 'Para ter paralelismo faltaria a segunda cozinheira.' },
      ]},
      explanation: 'Ela cuida dos dois pedidos no mesmo período, revezando: concorrência. Com uma pessoa só, não há paralelismo.',
    },
    {
      id: 'SI3-M7-Q3', type: 'true_false',
      prompt: 'Um programa concorrente pode rodar sem paralelismo nenhum.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Com um núcleo só, as rotinas continuam existindo e revezando: concorrência sem paralelismo.' },
      ]},
      explanation: 'Concorrência é como o programa está escrito; paralelismo depende de haver núcleos para andar junto.',
    },
    {
      id: 'SI3-M7-Q4', type: 'multiple_choice',
      prompt: 'O que muda ao rodar GOMAXPROCS=1 ./cantina?',
      data: { options: [
        { id: 'a', text: 'As rotinas passam a usar um núcleo só.', correct: true },
        { id: 'b', text: 'O programa passa a ter uma rotina só.', porque: 'As rotinas continuam todas lá. O que muda é quantas andam no mesmo instante.' },
        { id: 'c', text: 'O programa é compilado de novo.', porque: 'É o mesmo binário. A variável muda como ele roda, e não o que ele é.' },
        { id: 'd', text: 'O programa roda uma vez só, em vez de várias.', porque: 'O número diz quantos núcleos, e não quantas execuções.' },
      ]},
      explanation: 'O GOMAXPROCS diz quantos núcleos as rotinas podem usar. Com um, elas revezam, e o paralelismo some.',
    },
    {
      id: 'SI3-M7-Q5', type: 'scenario',
      prompt: 'A versão concorrente levou 1 ms com todos os núcleos e 4 ms com GOMAXPROCS=1. O que essa diferença mostra?',
      data: { scenarios: [
        { id: 'a', text: 'O ganho vinha do paralelismo.', correct: true },
        { id: 'b', text: 'O programa deixou de ser concorrente com um núcleo.', porque: 'Ele continua concorrente: as rotinas revezam. O que sumiu foi o andar junto.' },
        { id: 'c', text: 'O GOMAXPROCS=1 deixa o processador mais lento.', porque: 'O núcleo é o mesmo. Só que agora um faz o trabalho que quatro faziam juntos.' },
        { id: 'd', text: 'A medição está errada: deveria dar o mesmo.', porque: 'Dar o mesmo seria o estranho. Sem núcleos para andar junto, o tempo volta ao da sequencial.' },
      ]},
      explanation: 'Com um núcleo, a mesma concorrência vira revezamento, e o tempo volta ao da versão sequencial.',
    },
    {
      id: 'SI3-M7-Q6', type: 'matching',
      prompt: 'Ligue cada situação da cantina ao que ela é.',
      data: { pairs: [
        { left: 'Uma cozinheira revezando pastel e suco', right: 'Concorrência' },
        { left: 'Duas cozinheiras, cada uma num pedido', right: 'Paralelismo' },
        { left: 'Fazer o pastel inteiro e só depois o suco', right: 'Sequencial' },
        { left: 'As duas na mesma panela ao mesmo tempo', right: 'Condição de corrida' },
      ]},
      explanation: 'Revezar é concorrência, mãos diferentes ao mesmo tempo é paralelismo, e duas mexendo na mesma coisa sem ordem é corrida.',
    },
    {
      id: 'SI3-M7-Q7', type: 'multiple_choice',
      prompt: 'No computador, o que faz o papel das cozinheiras do paralelismo?',
      data: { options: [
        { id: 'a', text: 'Os núcleos.', correct: true },
        { id: 'b', text: 'As linhas do programa.', porque: 'Linhas são o que se faz; quem faz ao mesmo tempo são os núcleos.' },
        { id: 'c', text: 'Os arquivos .go da pasta.', porque: 'Os arquivos formam um programa só. Quem trabalha em paralelo são os núcleos.' },
        { id: 'd', text: 'A memória do computador.', porque: 'A memória guarda; quem trabalha são os núcleos.' },
      ]},
      explanation: 'Cada núcleo é uma mão: com quatro núcleos, quatro rotinas podem andar no mesmo instante.',
    },
  ],

  /* ── Módulo 8 — O projeto ── */
  'm8-teoria': [
    {
      id: 'SI3-M8-Q1', type: 'multiple_choice',
      prompt: 'Para que serve o pacote flag?',
      data: { options: [
        { id: 'a', text: 'Ler as opções da linha.', correct: true },
        { id: 'b', text: 'Marcar as linhas do código que têm erro.', porque: 'Quem aponta erro é o compilador. O flag lê o que se escreve depois do ./cantina.' },
        { id: 'c', text: 'Desenhar uma bandeira na tela.', porque: 'O nome é flag, mas o pacote cuida das opções como -item suco.' },
        { id: 'd', text: 'Ligar o detector de corrida.', porque: 'O detector se liga com -race no go run ou no go build, e não pelo pacote flag.' },
      ]},
      explanation: 'O flag declara as opções, com valor padrão e texto de ajuda, e o flag.Parse as lê da linha.',
    },
    {
      id: 'SI3-M8-Q2', type: 'scenario',
      prompt: 'item := flag.String("item", "pastel", "o que pedir"). Como se lê o valor depois do flag.Parse?',
      data: { scenarios: [
        { id: 'a', text: 'Com *item.', correct: true },
        { id: 'b', text: 'Com item, direto.', porque: 'O flag.String devolve um ponteiro. O valor se lê com o asterisco.' },
        { id: 'c', text: 'Com flag.item.', porque: 'O nome item é da sua variável, e não do pacote.' },
        { id: 'd', text: 'Com os.Args[1].', porque: 'O os.Args traz a linha crua. O flag já separou e guardou o valor no ponteiro.' },
      ]},
      explanation: 'O flag.String devolve um ponteiro para o valor, que o flag.Parse preenche. Lê-se com *item.',
    },
    {
      id: 'SI3-M8-Q3', type: 'true_false',
      prompt: 'Um serviço feito com o net/http termina quando acaba a função main.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A main fica parada no ListenAndServe, que só volta se o serviço cair. O serviço fica de pé até o Ctrl+C.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O ListenAndServe não volta: o serviço fica de pé esperando pedidos até alguém pará-lo.',
    },
    {
      id: 'SI3-M8-Q4', type: 'scenario',
      prompt: 'O handler chama http.Error para um corpo inválido, mas a inscrição entra assim mesmo. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Um return depois do http.Error.', correct: true },
        { id: 'b', text: 'Chamar o http.Error duas vezes.', porque: 'Escrever o erro duas vezes não para a função: ela segue para a inscrição do mesmo jeito.' },
        { id: 'c', text: 'Trocar o 400 por 500.', porque: 'O código está certo. O problema é a função continuar depois de responder.' },
        { id: 'd', text: 'Usar fmt.Println no lugar do http.Error.', porque: 'O Println escreve no terminal do serviço, e não na resposta. E a função seguiria igual.' },
      ]},
      explanation: 'O http.Error escreve a resposta, mas não sai da função. Sem o return, ela continua e inscreve.',
    },
    {
      id: 'SI3-M8-Q5', type: 'matching',
      prompt: 'Ligue cada código ao que ele diz.',
      data: { pairs: [
        { left: '200', right: 'Deu certo' },
        { left: '201', right: 'Criado' },
        { left: '400', right: 'O pedido está mal escrito' },
        { left: '404', right: 'O que se pediu não existe' },
      ]},
      explanation: 'O código diz o que houve sem ninguém precisar ler a mensagem.',
    },
    {
      id: 'SI3-M8-Q6', type: 'multiple_choice',
      prompt: 'Por que a lista de pedidos de um serviço em Go precisa de tranca?',
      data: { options: [
        { id: 'a', text: 'Cada pedido roda numa rotina própria.', correct: true },
        { id: 'b', text: 'Porque o JSON não aceita listas sem tranca.', porque: 'O JSON não sabe de tranca nenhuma. O motivo é haver várias rotinas mexendo na lista.' },
        { id: 'c', text: 'Para o serviço responder mais depressa.', porque: 'A tranca faz esperar; ela existe para não perder dados, e não para ganhar tempo.' },
        { id: 'd', text: 'Não precisa: o serviço atende um pedido por vez.', porque: 'O net/http atende cada pedido numa rotina, e dois podem chegar juntos.' },
      ]},
      explanation: 'O serviço é concorrente sem ninguém escrever go: dois pedidos juntos são duas rotinas na mesma lista.',
    },
    {
      id: 'SI3-M8-Q7', type: 'scenario',
      prompt: 'Na apresentação do projeto, o que mostra melhor que ele funciona?',
      data: { scenarios: [
        { id: 'a', text: 'Ele rodando, inclusive no erro.', correct: true },
        { id: 'b', text: 'Uma foto da tela de quando funcionou.', porque: 'Uma foto mostra que funcionou uma vez, e não o que ele faz com o que o examinador pedir.' },
        { id: 'c', text: 'O código inteiro lido em voz alta.', porque: 'Ler o código não mostra o programa trabalhando. O README conta o que cada parte faz.' },
        { id: 'd', text: 'Dizer que não deu erro nenhum.', porque: 'Sem rodar, é uma afirmação que ninguém confere.' },
      ]},
      explanation: 'O programa rodando na frente do examinador, com o arquivo que não existe ou o pedido mal escrito, mostra o que ele faz.',
    },
  ],
};
