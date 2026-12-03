import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-MB004 Swift.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. O diagnóstico aqui tem cara de iPhone: o app que cai ao ler a
 * idade, a contagem que não compila, a unidade que não trocou de conselheiro
 * — e a pergunta que vale é "o que está faltando, e por quê?".
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_SWIFT: Record<string, Question[]> = {
  /* ── Módulo 1 — Swift e o opcional ── */
  'm1-teoria': [
    {
      id: 'SW-M1-Q1', type: 'multiple_choice',
      prompt: 'O que é um opcional no Swift?',
      data: { options: [
        { id: 'a', text: 'Um valor que pode estar lá ou ser nil.', correct: true },
        { id: 'b', text: 'Um parâmetro que se pode deixar de passar.', porque: 'Parâmetro com valor padrão é outra coisa. O opcional é um tipo: uma caixa que pode estar vazia.' },
        { id: 'c', text: 'Uma variável que o compilador não confere.', porque: 'O compilador confere o opcional mais que tudo: cobra que a caixa seja aberta antes do uso.' },
        { id: 'd', text: 'Um texto que pode ficar sem letras.', porque: 'Texto vazio ainda é um texto. Opcional vazio é nil, a ausência de valor.' },
      ]},
      explanation: 'String? é um texto, ou nada. O ponto de interrogação faz parte do tipo.',
    },
    {
      id: 'SW-M1-Q2', type: 'scenario',
      prompt: 'O programa faz let idade = Int("doze"). O que fica em idade?',
      data: { scenarios: [
        { id: 'a', text: 'nil', correct: true },
        { id: 'b', text: '12', porque: 'O Int lê dígitos, e não números por extenso. Não há número em "doze".' },
        { id: 'c', text: '0', porque: 'Zero seria um número inventado. Quando não dá para converter, o Swift devolve nil.' },
        { id: 'd', text: 'O programa não compila.', porque: 'Compila: Int de um texto sempre devolve Int?, justamente porque pode falhar.' },
      ]},
      explanation: 'Int("…") devolve Int?: um número quando o texto é número, nil quando não é.',
    },
    {
      id: 'SW-M1-Q3', type: 'scenario',
      prompt: 'Um programa tem um print na linha 2 e, na linha 4, uma atribuição a um let. O que o terminal mostra?',
      data: { scenarios: [
        { id: 'a', text: 'Só o erro da linha 4.', correct: true },
        { id: 'b', text: 'O print da linha 2, e depois o erro.', porque: 'O Swift compila antes de rodar. Com erro de compilação, nenhuma linha roda.' },
        { id: 'c', text: 'O print, e o programa para em silêncio.', porque: 'O compilador sempre diz o arquivo, a linha e a coluna do erro.' },
        { id: 'd', text: 'Nada: o Swift pula a linha errada.', porque: 'O compilador recusa o programa inteiro; ele não pula linha nenhuma.' },
      ]},
      explanation: 'É a mesma lição do Dart: compilar vem antes de rodar.',
    },
    {
      id: 'SW-M1-Q4', type: 'scenario',
      prompt: 'O código faz print(apelido!) e o apelido é nil. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O programa cai com Fatal error.', correct: true },
        { id: 'b', text: 'Escreve um texto vazio.', porque: 'O ! não tem valor de reserva. Quem dá um valor no lugar do nil é o ??.' },
        { id: 'c', text: 'Escreve nil.', porque: 'O ! abre a caixa sem olhar; vazia, o programa cai antes de escrever.' },
        { id: 'd', text: 'Não compila.', porque: 'Compila: o ! é o jeito de calar o compilador. O erro só aparece rodando.' },
      ]},
      explanation: 'Unexpectedly found nil while unwrapping an Optional value: o app fecha na mão de quem usava.',
    },
    {
      id: 'SW-M1-Q5', type: 'matching',
      prompt: 'Ligue cada trecho ao que ele faz.',
      data: { pairs: [
        { left: 'if let n = nome', right: 'Roda o bloco só se houver valor' },
        { left: 'guard let n = nome else', right: 'Sai da função se não houver valor' },
        { left: 'nome ?? "anônimo"', right: 'Dá um valor de reserva' },
        { left: 'nome!', right: 'Abre sem olhar, e cai se for nil' },
      ]},
      explanation: 'if let, guard let e ?? tratam o nil; o ! o ignora.',
    },
    {
      id: 'SW-M1-Q6', type: 'true_false',
      prompt: 'Uma variável do tipo Int, sem ponto de interrogação, pode receber nil.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O compilador recusa: só o tipo com ? aceita nil.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'var vagas: Int = nil não compila. Para aceitar nil, o tipo é Int?.',
    },
    {
      id: 'SW-M1-Q7', type: 'true_false',
      prompt: 'Depois de guard let nome = nome else { return }, o nome vale até o fim da função.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Ao contrário do if let, o nome aberto pelo guard continua valendo depois dele.' },
      ]},
      explanation: 'O guard trata o caso ruim primeiro e deixa o resto da função com o valor aberto.',
    },
    {
      id: 'SW-M1-Q8', type: 'multiple_choice',
      prompt: 'O readLine() devolve String?. Quando ele devolve nil?',
      data: { options: [
        { id: 'a', text: 'Quando a entrada acabou.', correct: true },
        { id: 'b', text: 'Quando a pessoa aperta Enter sem digitar.', porque: 'Linha em branco é um texto vazio, e não nil.' },
        { id: 'c', text: 'Quando a linha tem só números.', porque: 'Números são texto para o readLine. Quem converte é o Int(…).' },
        { id: 'd', text: 'Quando a linha tem acento.', porque: 'Acento é letra como outra qualquer.' },
      ]},
      explanation: 'Linha em branco é "" e entrada que acabou é nil: são dois casos diferentes, e o crachá trata os dois.',
    },
    {
      id: 'SW-M1-Q9', type: 'scenario',
      prompt: 'O print(Int("12")) escreveu Optional(12), e não 12. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A caixa do opcional não foi aberta.', correct: true },
        { id: 'b', text: 'O 12 foi lido como texto.', porque: 'Foi lido como número: o 12 está lá dentro. O que falta é abrir a caixa.' },
        { id: 'c', text: 'O print só escreve texto.', porque: 'O print escreve números sem problema. O Optional aparece porque o valor é Int?.' },
        { id: 'd', text: 'Faltou o import Foundation.', porque: 'Nenhuma biblioteca muda isso. O tipo é Int?, e o print mostra a caixa.' },
      ]},
      explanation: 'Com if let ou ??, o print recebe um Int de verdade e escreve 12.',
    },
  ],

  /* ── Módulo 2 — Estrutura e classe ── */
  'm2-teoria': [
    {
      id: 'SW-M2-Q1', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre estrutura e classe ao atribuir a outra variável?',
      data: { options: [
        { id: 'a', text: 'A estrutura copia; a classe compartilha.', correct: true },
        { id: 'b', text: 'A classe copia; a estrutura compartilha.', porque: 'É o contrário: a estrutura é valor, e a classe é referência.' },
        { id: 'c', text: 'As duas copiam o valor inteiro.', porque: 'Só a estrutura copia. A classe passa o endereço do mesmo objeto.' },
        { id: 'd', text: 'As duas compartilham o mesmo objeto.', porque: 'Só a classe compartilha. A estrutura vira uma cópia independente.' },
      ]},
      explanation: 'Estrutura é valor, como um número; classe é referência a um objeto que todos veem.',
    },
    {
      id: 'SW-M2-Q2', type: 'scenario',
      prompt: 'ana é uma estrutura Ficha. Faz-se let antes = ana e depois ana.pontos += 5. Quanto vale antes.pontos?',
      data: { scenarios: [
        { id: 'a', text: 'O valor de antes da soma.', correct: true },
        { id: 'b', text: 'O valor com os 5 somados.', porque: 'antes é uma cópia: mudar a ana não mexe nela.' },
        { id: 'c', text: 'Zero.', porque: 'A cópia leva os valores que a ana tinha na hora de copiar.' },
        { id: 'd', text: 'Não compila.', porque: 'Compila: copiar uma estrutura é só atribuir.' },
      ]},
      explanation: 'Guardar uma cópia antes de mudar só funciona porque a estrutura é valor.',
    },
    {
      id: 'SW-M2-Q3', type: 'scenario',
      prompt: 'Unidade é uma classe. Bia e Caio têm a mesma unidade, e o conselheiro é trocado pela unidade da Bia. O que o Caio vê?',
      data: { scenarios: [
        { id: 'a', text: 'O conselheiro novo.', correct: true },
        { id: 'b', text: 'O conselheiro antigo.', porque: 'Os dois apontam para o mesmo objeto. Não há cópia para ficar antiga.' },
        { id: 'c', text: 'Nenhum conselheiro.', porque: 'O campo continua lá, com o valor novo.' },
        { id: 'd', text: 'Depende de quem foi criado antes.', porque: 'A ordem não importa: é um objeto só, visto pelos dois.' },
      ]},
      explanation: 'É o que se quer de uma unidade: mudou para um, mudou para todos.',
    },
    {
      id: 'SW-M2-Q4', type: 'matching',
      prompt: 'Ligue cada caso ao tipo que ele pede.',
      data: { pairs: [
        { left: 'Ficha de inscrição de cada um', right: 'Estrutura' },
        { left: 'Unidade que todos os membros veem', right: 'Classe' },
        { left: 'Ponto de uma coordenada', right: 'Valor que se copia' },
        { left: 'Conta compartilhada do clube', right: 'Objeto que se compartilha' },
      ]},
      explanation: 'A pergunta é: quando alguém mexer, todo mundo deve ver?',
    },
    {
      id: 'SW-M2-Q5', type: 'true_false',
      prompt: 'Na dúvida entre estrutura e classe, a Apple recomenda começar pela estrutura.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'A recomendação é a estrutura: cópias não surpreendem ninguém.' },
      ]},
      explanation: 'E as telas do SwiftUI são todas estruturas.',
    },
    {
      id: 'SW-M2-Q6', type: 'scenario',
      prompt: 'Um método de estrutura soma nos pontos e o compilador acusa self is immutable. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'A palavra mutating no método.', correct: true },
        { id: 'b', text: 'Trocar var por let no campo.', porque: 'Com let o campo não muda nunca. O que falta é avisar que o método muda o valor.' },
        { id: 'c', text: 'Um ! depois do self.', porque: 'self não é opcional. O ! não tem nada a abrir ali.' },
        { id: 'd', text: 'Transformar o método em global.', porque: 'O método pode ficar onde está; ele só precisa ser marcado mutating.' },
      ]},
      explanation: 'mutating avisa que chamar o método muda a estrutura.',
    },
    {
      id: 'SW-M2-Q7', type: 'true_false',
      prompt: 'Com let aguia = Unidade(…), sendo Unidade uma classe, aguia.conselheiro = "Tio Davi" não compila.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Na classe, o let trava o endereço, e não os campos. A mudança compila.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Na estrutura, o let trava tudo; na classe, só para onde a variável aponta.',
    },
    {
      id: 'SW-M2-Q8', type: 'multiple_choice',
      prompt: 'O que a classe tem e a estrutura não tem?',
      data: { options: [
        { id: 'a', text: 'Herança.', correct: true },
        { id: 'b', text: 'Métodos.', porque: 'Estrutura também tem métodos, inclusive os mutating.' },
        { id: 'c', text: 'Protocolos.', porque: 'Estrutura também adota protocolos, quantos quiser.' },
        { id: 'd', text: 'Campos com var.', porque: 'Estrutura também tem campos var.' },
      ]},
      explanation: 'Uma classe pode herdar de outra; uma estrutura, não.',
    },
  ],

  /* ── Módulo 3 — Protocolo e extensão ── */
  'm3-teoria': [
    {
      id: 'SW-M3-Q1', type: 'multiple_choice',
      prompt: 'O que é um protocolo no Swift?',
      data: { options: [
        { id: 'a', text: 'Um contrato do que um tipo deve ter.', correct: true },
        { id: 'b', text: 'Uma classe que não se pode criar.', porque: 'Protocolo não é classe: ele só lista exigências, e estrutura também o adota.' },
        { id: 'c', text: 'Uma regra de rede para o app.', porque: 'Na rede a palavra tem outro sentido. No Swift, é o contrato de um tipo.' },
        { id: 'd', text: 'Um arquivo que o Xcode exige.', porque: 'Protocolo é parte do código, e não um arquivo do projeto.' },
      ]},
      explanation: 'O protocolo diz o quê; cada tipo que o adota diz como.',
    },
    {
      id: 'SW-M3-Q2', type: 'scenario',
      prompt: 'struct Corrida: Atividade foi escrita sem o pontos() que o protocolo pede. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Não compila: não conforma ao protocolo.', correct: true },
        { id: 'b', text: 'Compila, e pontos() devolve zero.', porque: 'O Swift não inventa o método. Quem adota e não cumpre é recusado.' },
        { id: 'c', text: 'Compila, e cai ao chamar pontos().', porque: 'O erro é pego antes: o compilador cobra o contrato inteiro.' },
        { id: 'd', text: 'Compila, mas a Corrida sai da lista.', porque: 'Nada sai calado. O compilador aponta o tipo que não cumpre.' },
      ]},
      explanation: 'does not conform to protocol: o erro aponta o tipo, e não o método que falta.',
    },
    {
      id: 'SW-M3-Q3', type: 'true_false',
      prompt: 'Uma estrutura pode adotar mais de um protocolo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Adota quantos quiser, separados por vírgula: struct Membro: Identifiable, Equatable.' },
      ]},
      explanation: 'É uma das diferenças para a herança, que é de um pai só.',
    },
    {
      id: 'SW-M3-Q4', type: 'scenario',
      prompt: 'A lista é do tipo [Atividade] e tem uma Prova e uma Corrida. O que o for faz ao chamar pontos() em cada uma?',
      data: { scenarios: [
        { id: 'a', text: 'Cada uma conta do seu jeito.', correct: true },
        { id: 'b', text: 'Todas contam como a Prova.', porque: 'Cada item responde pelo próprio tipo; a Corrida conta a colocação.' },
        { id: 'c', text: 'Não compila: os tipos são diferentes.', porque: 'É para isso que o protocolo serve de tipo: misturar quem cumpre o contrato.' },
        { id: 'd', text: 'Pula a Corrida.', porque: 'Todos os itens cumprem o contrato, e todos são percorridos.' },
      ]},
      explanation: 'Quem soma não precisa saber qual atividade é qual.',
    },
    {
      id: 'SW-M3-Q5', type: 'multiple_choice',
      prompt: 'Para que serve uma extensão de protocolo?',
      data: { options: [
        { id: 'a', text: 'Dar um método a todos que o adotam.', correct: true },
        { id: 'b', text: 'Aumentar o tamanho do arquivo.', porque: 'Extensão acrescenta código, e não espaço. Ela dá métodos a um tipo.' },
        { id: 'c', text: 'Criar uma cópia do protocolo.', porque: 'Não há cópia: os métodos entram no mesmo protocolo.' },
        { id: 'd', text: 'Apagar um item do contrato.', porque: 'Extensão só acrescenta. O contrato continua igual.' },
      ]},
      explanation: 'O resumo() escrito uma vez serve à Prova, à Corrida e ao Desafio.',
    },
    {
      id: 'SW-M3-Q6', type: 'true_false',
      prompt: 'O .padding() do SwiftUI vem de uma extensão do protocolo View.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É exatamente isso: por estar na extensão de View, ele serve a qualquer tela.' },
      ]},
      explanation: 'Os modificadores do SwiftUI são métodos de extensão de View.',
    },
    {
      id: 'SW-M3-Q7', type: 'matching',
      prompt: 'Ligue cada palavra ao que ela faz.',
      data: { pairs: [
        { left: 'protocol', right: 'Declara o contrato' },
        { left: 'struct Prova: Atividade', right: 'Adota o contrato' },
        { left: 'extension Atividade', right: 'Acrescenta métodos a quem adota' },
        { left: '[Atividade]', right: 'Lista de tipos que cumprem o contrato' },
      ]},
      explanation: 'Contrato, quem cumpre, o que se ganha cumprindo, e onde se usa.',
    },
    {
      id: 'SW-M3-Q8', type: 'scenario',
      prompt: 'Três estruturas têm o mesmo resumo() copiado. Qual é o melhor conserto?',
      data: { scenarios: [
        { id: 'a', text: 'Mover o resumo para a extensão.', correct: true },
        { id: 'b', text: 'Juntar as três numa classe.', porque: 'Perde a diferença entre elas e troca valor por referência sem motivo.' },
        { id: 'c', text: 'Deixar as três cópias.', porque: 'Três cópias divergem no primeiro ajuste.' },
        { id: 'd', text: 'Apagar o resumo de duas.', porque: 'As duas ficariam sem resumo; o contrato não o garante a ninguém.' },
      ]},
      explanation: 'A extensão usa o que o contrato garante, e escreve o resumo uma vez.',
    },
  ],

  /* ── Módulo 4 — Xcode, simulador e publicação ── */
  'm4-teoria': [
    {
      id: 'SW-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é o ambiente de desenvolvimento da plataforma, no caso do iPhone?',
      data: { options: [
        { id: 'a', text: 'O Xcode, com editor, simulador e envio.', correct: true },
        { id: 'b', text: 'O iPhone em que o app vai rodar.', porque: 'O iPhone é onde o app roda. O ambiente é onde ele se escreve e testa.' },
        { id: 'c', text: 'A App Store, onde o app aparece.', porque: 'A loja é o destino. O ambiente é o conjunto de programas de quem desenvolve.' },
        { id: 'd', text: 'O Swift, só a linguagem.', porque: 'A linguagem é uma parte. O ambiente junta editor, compilador e simulador.' },
      ]},
      explanation: 'Para Android é o Android Studio; para iPhone, o Xcode.',
    },
    {
      id: 'SW-M4-Q2', type: 'true_false',
      prompt: 'O Xcode tem versão para Windows.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O Xcode só existe para Mac. É a primeira exigência de quem faz app de iPhone.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Sem Mac, não há Xcode, e sem Xcode não se publica app de iPhone.',
    },
    {
      id: 'SW-M4-Q3', type: 'multiple_choice',
      prompt: 'O que é preciso para publicar na App Store, além do Mac?',
      data: { options: [
        { id: 'a', text: 'A conta do Apple Developer Program.', correct: true },
        { id: 'b', text: 'Só um Apple ID comum.', porque: 'O Apple ID basta para rodar no próprio iPhone. Publicar pede a conta paga do programa.' },
        { id: 'c', text: 'Uma conta do Google Play.', porque: 'Essa é a loja do Android. A App Store é da Apple.' },
        { id: 'd', text: 'Nada: a loja aceita qualquer app.', porque: 'Todo app passa pela conta paga, pela assinatura e pela revisão da Apple.' },
      ]},
      explanation: 'O programa é pago por ano e exige um adulto responsável pelo contrato.',
    },
    {
      id: 'SW-M4-Q4', type: 'ordering',
      prompt: 'Ordene o caminho do app até aparecer na App Store.',
      data: { items: [
        { id: 'a', text: 'Entrar no Apple Developer Program', order: 1 },
        { id: 'b', text: 'Assinar e enviar pelo Xcode', order: 2 },
        { id: 'c', text: 'Preencher a página no App Store Connect', order: 3 },
        { id: 'd', text: 'Passar pela revisão da Apple', order: 4 },
      ]},
      explanation: 'O TestFlight, para convidados testarem, cabe entre o envio e a revisão.',
    },
    {
      id: 'SW-M4-Q5', type: 'scenario',
      prompt: 'O identificador da organização é br.clube e o produto se chama Clube. Qual é o identificador do pacote?',
      data: { scenarios: [
        { id: 'a', text: 'br.clube.Clube', correct: true },
        { id: 'b', text: 'Clube.br.clube', porque: 'O pacote começa pela organização, que é o domínio ao contrário.' },
        { id: 'c', text: 'clube.br', porque: 'Esse é o domínio na ordem comum, e falta o nome do produto.' },
        { id: 'd', text: 'Clube', porque: 'O nome sozinho não é único no mundo. O pacote junta a organização.' },
      ]},
      explanation: 'É ele que a App Store usa para saber que dois envios são o mesmo app.',
    },
    {
      id: 'SW-M4-Q6', type: 'scenario',
      prompt: 'Alguém apertou Run com um erro de compilação. O que o simulador mostra?',
      data: { scenarios: [
        { id: 'a', text: 'O app da execução anterior, ou nada.', correct: true },
        { id: 'b', text: 'O app novo, sem a linha errada.', porque: 'O Xcode não pula linha. Sem compilar, não há app novo para abrir.' },
        { id: 'c', text: 'O app novo, que cai ao abrir.', porque: 'Quem não compila nem chega a ser instalado.' },
        { id: 'd', text: 'Uma tela vermelha com o erro.', porque: 'O erro aparece no Xcode, no navegador de problemas, e não no simulador.' },
      ]},
      explanation: 'Os erros ficam no Xcode; o simulador só recebe o que compilou.',
    },
    {
      id: 'SW-M4-Q7', type: 'matching',
      prompt: 'Ligue cada parte ao que ela é.',
      data: { pairs: [
        { left: 'ClubeApp.swift', right: 'Onde o iOS entra, com o @main' },
        { left: 'ContentView.swift', right: 'A primeira tela' },
        { left: 'Simulador', right: 'Um iPhone de mentira no Mac' },
        { left: 'Console', right: 'Onde sai o que o print escreve' },
      ]},
      explanation: 'O projeto nasce com os dois arquivos, e roda no simulador escolhido.',
    },
    {
      id: 'SW-M4-Q8', type: 'true_false',
      prompt: 'Para testar o app no próprio iPhone, basta um Apple ID comum.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Rodar no próprio aparelho é de graça. A conta paga é para publicar na loja.' },
      ]},
      explanation: 'A conta paga do Apple Developer Program só é exigida para publicar.',
    },
  ],

  /* ── Módulo 5 — Interface em SwiftUI ── */
  'm5-teoria': [
    {
      id: 'SW-M5-Q1', type: 'multiple_choice',
      prompt: 'O que quer dizer que a interface do SwiftUI é declarativa?',
      data: { options: [
        { id: 'a', text: 'O código diz o que a tela mostra.', correct: true },
        { id: 'b', text: 'Cada botão é desenhado pixel a pixel.', porque: 'É o contrário: quem desenha é o sistema; o código só descreve.' },
        { id: 'c', text: 'A tela é montada pelo arrastar do mouse.', porque: 'No SwiftUI a tela se escreve em código, numa struct.' },
        { id: 'd', text: 'A tela só pode ter texto.', porque: 'Declarativa fala de como se escreve, e não do que cabe na tela.' },
      ]},
      explanation: 'É a ideia dos widgets do Flutter: descrever, e o sistema desenha.',
    },
    {
      id: 'SW-M5-Q2', type: 'matching',
      prompt: 'Ligue cada peça ao que ela faz.',
      data: { pairs: [
        { left: 'VStack', right: 'Empilha de cima para baixo' },
        { left: 'HStack', right: 'Põe lado a lado' },
        { left: 'Spacer()', right: 'Ocupa o espaço que sobra' },
        { left: 'List', right: 'Linhas no estilo do iPhone' },
      ]},
      explanation: 'As pilhas se encaixam: uma linha costuma ser um HStack.',
    },
    {
      id: 'SW-M5-Q3', type: 'scenario',
      prompt: 'Num HStack com um texto, um Spacer() e outro texto, onde fica o segundo texto?',
      data: { scenarios: [
        { id: 'a', text: 'Na ponta direita.', correct: true },
        { id: 'b', text: 'Colado no primeiro.', porque: 'O Spacer ocupa o espaço entre os dois e empurra o segundo.' },
        { id: 'c', text: 'Embaixo do primeiro.', porque: 'HStack põe lado a lado. Embaixo seria VStack.' },
        { id: 'd', text: 'No centro.', porque: 'O Spacer não divide o espaço; ele toma todo o que sobra.' },
      ]},
      explanation: 'É o jeito de pôr a hora na ponta da linha da programação.',
    },
    {
      id: 'SW-M5-Q4', type: 'true_false',
      prompt: 'Toda tela do SwiftUI é uma struct que adota o protocolo View e tem um body.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É a forma de toda tela: struct, View e o body que devolve o que mostrar.' },
      ]},
      explanation: 'O body é a receita da tela.',
    },
    {
      id: 'SW-M5-Q5', type: 'scenario',
      prompt: 'O ForEach recebe uma lista de estruturas Membro e o compilador reclama de Identifiable. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Um jeito de saber quem é cada linha.', correct: true },
        { id: 'b', text: 'Transformar Membro em classe.', porque: 'Classe também não diz quem é cada linha. O que falta é um id.' },
        { id: 'c', text: 'Pôr a lista dentro de um VStack.', porque: 'A pilha não muda nada. O ForEach precisa de um id por item.' },
        { id: 'd', text: 'Escrever import UIKit.', porque: 'A biblioteca está certa. O que falta é o Identifiable ou o id:.' },
      ]},
      explanation: 'Adote Identifiable com um id, ou passe id: \\.self numa lista de textos.',
    },
    {
      id: 'SW-M5-Q6', type: 'multiple_choice',
      prompt: 'O que o .navigationTitle("Unidades") faz?',
      data: { options: [
        { id: 'a', text: 'Põe o título na barra da navegação.', correct: true },
        { id: 'b', text: 'Muda o nome do app no ícone.', porque: 'O nome do ícone vem do projeto. O modificador vale só para a tela.' },
        { id: 'c', text: 'Abre a tela de unidades.', porque: 'Quem abre outra tela é o NavigationLink.' },
        { id: 'd', text: 'Cria uma variável chamada Unidades.', porque: 'É um texto mostrado na barra, e não um nome no código.' },
      ]},
      explanation: 'Ele precisa estar dentro de um NavigationStack para aparecer.',
    },
    {
      id: 'SW-M5-Q7', type: 'scenario',
      prompt: 'A pessoa tocou num NavigationLink e depois na seta de voltar. O que ela vê?',
      data: { scenarios: [
        { id: 'a', text: 'A lista como estava antes.', correct: true },
        { id: 'b', text: 'A lista vazia.', porque: 'A lista só foi coberta. Voltar tira a tela de cima e a mostra como estava.' },
        { id: 'c', text: 'A tela de início do iPhone.', porque: 'Voltar volta uma tela, e não sai do app.' },
        { id: 'd', text: 'O detalhe de novo.', porque: 'O detalhe foi tirado da pilha. Volta-se à tela de baixo.' },
      ]},
      explanation: 'As telas se empilham: abrir põe uma por cima, voltar a tira.',
    },
    {
      id: 'SW-M5-Q8', type: 'true_false',
      prompt: 'Image(systemName: "flame") precisa que a imagem da chama esteja nos arquivos do projeto.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O systemName usa os SF Symbols, que já vêm com o iOS.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Os SF Symbols são milhares de ícones que o sistema traz.',
    },
  ],

  /* ── Módulo 6 — @State, @Binding e o ciclo de vida ── */
  'm6-teoria': [
    {
      id: 'SW-M6-Q1', type: 'multiple_choice',
      prompt: 'Para que serve o @State?',
      data: { options: [
        { id: 'a', text: 'Guardar um valor que redesenha a tela.', correct: true },
        { id: 'b', text: 'Guardar um valor no disco do iPhone.', porque: 'O @State vive com a tela; fechar o app o apaga.' },
        { id: 'c', text: 'Deixar a variável pública para outras telas.', porque: 'É o contrário: ele costuma ser private, da tela que o tem.' },
        { id: 'd', text: 'Impedir que o valor mude.', porque: 'Quem não muda é o let. O @State existe justamente para mudar.' },
      ]},
      explanation: 'Cada mudança no @State faz o SwiftUI chamar o body de novo.',
    },
    {
      id: 'SW-M6-Q2', type: 'scenario',
      prompt: 'O botão faz presentes += 1, com presentes sendo um var comum da tela, sem @State. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Não compila: self é imutável.', correct: true },
        { id: 'b', text: 'Compila, e a contagem sobe.', porque: 'A tela é uma struct; dentro do body ela não muda. O compilador recusa.' },
        { id: 'c', text: 'Compila, e a contagem fica parada.', porque: 'Nem chega a rodar: mudar o campo de uma struct ali não compila.' },
        { id: 'd', text: 'O app cai ao tocar.', porque: 'O erro é de compilação, e não aparece rodando.' },
      ]},
      explanation: 'O @State guarda o valor fora da struct, e é por isso que ele pode mudar.',
    },
    {
      id: 'SW-M6-Q3', type: 'scenario',
      prompt: 'A tela filha declara @Binding var presente: Bool. Como a mãe passa o estado dela?',
      data: { scenarios: [
        { id: 'a', text: 'Com $presente.', correct: true },
        { id: 'b', text: 'Com presente, sem o $.', porque: 'Sem o $ passa-se o valor, que não tem como ser mudado de volta.' },
        { id: 'c', text: 'Com presente!.', porque: 'O ! abre opcionais, e o Bool não é opcional.' },
        { id: 'd', text: 'Com @State presente.', porque: 'O @State se escreve na declaração, e não na passagem.' },
      ]},
      explanation: 'O $ empresta o estado: mudar na filha muda na mãe.',
    },
    {
      id: 'SW-M6-Q4', type: 'multiple_choice',
      prompt: 'O que é o ciclo de vida de visualização?',
      data: { options: [
        { id: 'a', text: 'O caminho de uma tela de aparecer a sumir.', correct: true },
        { id: 'b', text: 'O tempo que o app fica instalado.', porque: 'Isso é da instalação. O ciclo de vida é de cada tela.' },
        { id: 'c', text: 'A ordem dos arquivos no projeto.', porque: 'Os arquivos não mudam com o uso. O ciclo é da tela à vista.' },
        { id: 'd', text: 'A bateria que a tela gasta.', porque: 'Bateria é outra conta. O ciclo diz quando a tela aparece e some.' },
      ]},
      explanation: 'No SwiftUI, os dois momentos são o onAppear e o onDisappear.',
    },
    {
      id: 'SW-M6-Q5', type: 'scenario',
      prompt: 'A chamada está aberta e a pessoa toca em Ver o resumo. Que linhas novas o console escreve?',
      data: { scenarios: [
        { id: 'a', text: 'chamada sumiu e resumo apareceu', correct: true },
        { id: 'b', text: 'só resumo apareceu', porque: 'A chamada ficou coberta: ela sai de vista, e o onDisappear dela roda.' },
        { id: 'c', text: 'só chamada sumiu', porque: 'O resumo entrou em vista, e o onAppear dele roda.' },
        { id: 'd', text: 'nenhuma, até voltar', porque: 'Os dois momentos acontecem no toque, e não na volta.' },
      ]},
      explanation: 'Abrir pela navegação faz uma tela aparecer e cobre a outra, que some.',
    },
    {
      id: 'SW-M6-Q6', type: 'scenario',
      prompt: 'A pessoa marcou três presenças e girou o iPhone. O que acontece com a contagem?',
      data: { scenarios: [
        { id: 'a', text: 'Continua em três.', correct: true },
        { id: 'b', text: 'Volta a zero.', porque: 'No iPhone, girar não recria a tela. O @State continua o mesmo.' },
        { id: 'c', text: 'O app fecha.', porque: 'Girar só redesenha no formato novo.' },
        { id: 'd', text: 'Dobra para seis.', porque: 'Nada é somado. A tela se redesenha com o mesmo estado.' },
      ]},
      explanation: 'É diferente do Android da CC-MB003, em que girar destrói a atividade.',
    },
    {
      id: 'SW-M6-Q7', type: 'true_false',
      prompt: 'Fechar o app pelo seletor de apps e abrir de novo apaga o @State.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Fechar acaba com o app, e o estado vai junto. Só o disco sobrevive.' },
      ]},
      explanation: 'Ir para o início guarda tudo; fechar começa do zero.',
    },
    {
      id: 'SW-M6-Q8', type: 'matching',
      prompt: 'Ligue cada saída da tela ao que acontece com o @State.',
      data: { pairs: [
        { left: 'Girar o iPhone', right: 'Continua igual' },
        { left: 'Ir para o início e voltar', right: 'Continua igual, em segundo plano' },
        { left: 'Fechar pelo seletor de apps', right: 'Começa do zero' },
        { left: 'Tirar a tela da navegação', right: 'Perde o estado daquela tela' },
      ]},
      explanation: 'Só o que precisa sobreviver a fechar o app vai para o disco.',
    },
  ],

  /* ── Módulo 7 — Planejar e demonstrar ── */
  'm7-teoria': [
    {
      id: 'SW-M7-Q1', type: 'scenario',
      prompt: 'No placar da gincana, onde deve morar a lista de unidades?',
      data: { scenarios: [
        { id: 'a', text: 'Num arquivo de dados que a tela lê.', correct: true },
        { id: 'b', text: 'Escrita à mão dentro do body.', porque: 'Uma unidade nova obrigaria a mudar a tela. Vinda de fora, a tela acompanha.' },
        { id: 'c', text: 'Num @State da tela.', porque: 'A lista não muda com o uso. @State é para o que muda: os pontos.' },
        { id: 'd', text: 'Em cada botão, separada.', porque: 'Espalhada, ela diverge no primeiro ajuste.' },
      ]},
      explanation: 'O que muda é @State; o que não muda vem de fora.',
    },
    {
      id: 'SW-M7-Q2', type: 'multiple_choice',
      prompt: 'Por que o botão de zerar o placar pergunta antes?',
      data: { options: [
        { id: 'a', text: 'Porque zerar apaga o que não volta.', correct: true },
        { id: 'b', text: 'Porque a App Store exige.', porque: 'A loja não pede isso. É uma decisão para proteger quem usa.' },
        { id: 'c', text: 'Porque o @State só muda com alerta.', porque: 'O @State muda em qualquer botão. A pergunta é cuidado, e não regra técnica.' },
        { id: 'd', text: 'Porque o simulador trava sem ela.', porque: 'O simulador zera sem problema. O alerta evita o toque sem querer.' },
      ]},
      explanation: 'Ação que apaga merece uma confirmação.',
    },
    {
      id: 'SW-M7-Q3', type: 'scenario',
      prompt: 'O .alert aparece quando confirmando vira true. O que acontece com confirmando ao tocar em Cancelar?',
      data: { scenarios: [
        { id: 'a', text: 'Volta a false sozinho.', correct: true },
        { id: 'b', text: 'Fica true até alguém mudar.', porque: 'O SwiftUI fecha a caixa e põe o valor em false por conta própria.' },
        { id: 'c', text: 'Vira nil.', porque: 'É um Bool, e não um opcional. Ele volta a false.' },
        { id: 'd', text: 'O placar zera do mesmo jeito.', porque: 'Só o botão Zerar faz alguma coisa. Cancelar só fecha.' },
      ]},
      explanation: 'Qualquer botão fecha a caixa; só o de confirmar age.',
    },
    {
      id: 'SW-M7-Q4', type: 'true_false',
      prompt: 'O nome do líder deve ser guardado num @State à parte, atualizado a cada ponto.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Guardado à parte, ele pode discordar dos pontos. Calculado a partir deles, não.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O líder se calcula dos pontos, numa propriedade computada.',
    },
    {
      id: 'SW-M7-Q5', type: 'ordering',
      prompt: 'Ordene uma demonstração do placar ao examinador.',
      data: { items: [
        { id: 'a', text: 'Abrir o app pelo ícone', order: 1 },
        { id: 'b', text: 'Dar pontos e mostrar o líder', order: 2 },
        { id: 'c', text: 'Girar e mostrar que nada se perdeu', order: 3 },
        { id: 'd', text: 'Fechar, abrir e explicar o zero', order: 4 },
      ]},
      explanation: 'Primeiro a tarefa, depois o que acontece quando o aparelho mexe.',
    },
    {
      id: 'SW-M7-Q6', type: 'scenario',
      prompt: 'O examinador fechou o app e o placar voltou a zero. Qual é a explicação certa?',
      data: { scenarios: [
        { id: 'a', text: 'O @State não sobrevive a fechar o app.', correct: true },
        { id: 'b', text: 'O app tem um defeito que apaga tudo.', porque: 'É o comportamento esperado do @State, e não um defeito.' },
        { id: 'c', text: 'O simulador apaga tudo a cada hora.', porque: 'O simulador não apaga nada sozinho. Fechar o app é que acaba com o estado.' },
        { id: 'd', text: 'O alerta de zerar foi aceito.', porque: 'Ninguém tocou em Zerar. Fechar o app basta para começar do zero.' },
      ]},
      explanation: 'Sobreviver a fechar pede guardar no aparelho, que é assunto da CC-MB005.',
    },
    {
      id: 'SW-M7-Q7', type: 'multiple_choice',
      prompt: 'O clube ganhou uma unidade nova. O que precisa mudar no app bem planejado?',
      data: { options: [
        { id: 'a', text: 'Só o arquivo de dados.', correct: true },
        { id: 'b', text: 'A tela inteira.', porque: 'A tela lê a lista de fora; ela acompanha sem mudar uma linha.' },
        { id: 'c', text: 'Um botão a mais à mão.', porque: 'O ForEach faz um botão por unidade, sozinho.' },
        { id: 'd', text: 'Nada; ela não aparece.', porque: 'Ela aparece, desde que entre no arquivo de dados.' },
      ]},
      explanation: 'É a razão de a lista morar fora da tela.',
    },
    {
      id: 'SW-M7-Q8', type: 'true_false',
      prompt: 'Explicar uma decisão própria faz parte de demonstrar o aplicativo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'É o que mostra que o app é seu: por que cada coisa mora onde mora.' },
      ]},
      explanation: 'Demonstrar é mostrar funcionando e explicar as escolhas.',
    },
  ],
};
