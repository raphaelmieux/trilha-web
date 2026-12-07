import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-MB005 Projeto Mobile.
 *
 * Elas valem para as três plataformas: o que se pergunta é o conceito, e
 * quando o nome da peça aparece, aparecem os três. O diagnóstico tem cara de
 * aplicativo de verdade: a anotação que sumiu ao fechar, o Carnaval que
 * herdou a anotação do outro, o indicador que gira no ônibus, a notificação
 * que não chega, o tablet que mostra a anotação do feriado de antes.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DO_PROJETO_MOBILE: Record<string, Question[]> = {
  /* ── Módulo 1 — A proposta ── */
  'm1-teoria': [
    {
      id: 'MB5-M1-Q1', type: 'multiple_choice',
      prompt: 'Por que a proposta é aprovada antes do código?',
      data: { options: [
        { id: 'a', text: 'Corrigir o papel custa menos.', correct: true },
        { id: 'b', text: 'Porque o examinador não sabe ler código.', porque: 'Não é sobre ler código: é sobre decidir antes de construir.' },
        { id: 'c', text: 'Porque o código precisa de licença para existir.', porque: 'Nada impede escrever. O requisito pede a ordem porque corrigir depois custa caro.' },
        { id: 'd', text: 'Porque a proposta vira o código sozinha.', porque: 'Ela é o plano. Quem escreve o código continua sendo você.' },
      ]},
      explanation: 'Uma tela pedida a mais é uma frase no papel, ou um arquivo inteiro reescrito.',
    },
    {
      id: 'MB5-M1-Q2', type: 'scenario',
      prompt: 'Na proposta, o público-alvo está escrito como "todo mundo". O que o examinador diz?',
      data: { scenarios: [
        { id: 'a', text: 'Que o público precisa ser gente de verdade.', correct: true },
        { id: 'b', text: 'Que está ótimo: quanto mais gente, melhor.', porque: 'Um aplicativo para todo mundo não serve bem a ninguém. O público diz para quem as telas são feitas.' },
        { id: 'c', text: 'Que falta o nome do aplicativo.', porque: 'O nome não é o problema. O público é que ficou vago.' },
        { id: 'd', text: 'Nada: o público não faz parte da proposta.', porque: 'O requisito 2 pede o público-alvo com todas as letras.' },
      ]},
      explanation: 'Os conselheiros e os desbravadores do clube é um público. Todo mundo, não.',
    },
    {
      id: 'MB5-M1-Q3', type: 'scenario',
      prompt: 'O mapa tem quatro telas, mas a de Sobre não tem nenhuma seta chegando nela. O que isso quer dizer?',
      data: { scenarios: [
        { id: 'a', text: 'Ninguém chega ao Sobre.', correct: true },
        { id: 'b', text: 'O Sobre é a primeira tela.', porque: 'A primeira tela é a de entrada, e é a primeira da lista. O Sobre é uma tela solta.' },
        { id: 'c', text: 'Nada: as setas são enfeite.', porque: 'As setas são os caminhos. Sem caminho, a tela não se alcança.' },
        { id: 'd', text: 'Que o Sobre recebe dados.', porque: 'Receber dados pede quem a abra. Sem seta, ela não recebe nada de ninguém.' },
      ]},
      explanation: 'Toda tela precisa de um caminho a partir da primeira.',
    },
    {
      id: 'MB5-M1-Q4', type: 'matching',
      prompt: 'Ligue cada recurso do aparelho à permissão que ele pede.',
      data: { pairs: [
        { left: 'Avisar a unidade na véspera', right: 'Notificações' },
        { left: 'Tirar a foto do crachá', right: 'Câmera' },
        { left: 'Mostrar o caminho até o acampamento', right: 'Localização' },
        { left: 'Contar passos na caminhada', right: 'Nenhuma: o sensor de movimento não pede' },
      ]},
      explanation: 'Cada recurso que mexe com a privacidade pede a sua.',
    },
    {
      id: 'MB5-M1-Q5', type: 'true_false',
      prompt: 'Uma permissão na proposta precisa dizer em que tela é usada e para quê.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Permissão sem motivo é a que a pessoa nega, e a que o examinador corta.' },
      ]},
      explanation: 'No iPhone, o motivo aparece na própria caixa de licença.',
    },
    {
      id: 'MB5-M1-Q6', type: 'true_false',
      prompt: 'Para instalar no iPhone de outra pessoa, basta o Xcode e uma conta gratuita da Apple.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A conta gratuita só instala nos aparelhos ligados ao seu Mac. Para outra pessoa, é a conta paga de desenvolvedor.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'É um custo da escolha do iPhone, e a proposta é a hora de saber dele.',
    },
    {
      id: 'MB5-M1-Q7', type: 'scenario',
      prompt: 'O clube inteiro tem celular Android, e o aplicativo é só para ele. Que escolha de plataforma faz sentido?',
      data: { scenarios: [
        { id: 'a', text: 'Kotlin, ou Flutter.', correct: true },
        { id: 'b', text: 'Só Swift.', porque: 'O Swift escreve para o iPhone. No Android, o app nem instala.' },
        { id: 'c', text: 'Nenhuma: precisa ser site.', porque: 'O requisito pede aplicativo instalável, e as duas servem ao Android.' },
        { id: 'd', text: 'As três ao mesmo tempo.', porque: 'Um aplicativo só basta. Fazer três é triplicar o trabalho.' },
      ]},
      explanation: 'O Kotlin fala com o Android direto; o Flutter também chega lá.',
    },
  ],

  /* ── Módulo 2 — As telas ── */
  'm2-teoria': [
    {
      id: 'MB5-M2-Q1', type: 'multiple_choice',
      prompt: 'O que o mapa de telas de um aplicativo mostra?',
      data: { options: [
        { id: 'a', text: 'As telas e o caminho até cada uma.', correct: true },
        { id: 'b', text: 'As cores e as fontes de cada tela.', porque: 'Isso é o estilo. O mapa diz quais telas existem e o caminho entre elas.' },
        { id: 'c', text: 'O código de cada tela, arquivo por arquivo.', porque: 'O mapa vem antes do código: ele é o plano, e não a construção.' },
        { id: 'd', text: 'Quantas pessoas abriram cada tela.', porque: 'Isso é uma estatística de uso. O mapa existe antes de alguém usar.' },
      ]},
      explanation: 'Tela que nenhum caminho alcança é tela que ninguém usa.',
    },
    {
      id: 'MB5-M2-Q2', type: 'scenario',
      prompt: 'A tela do feriado mostra "terça-feira, 2026-04-21" para qualquer feriado tocado. O que está errado?',
      data: { scenarios: [
        { id: 'a', text: 'Ela ignora o feriado recebido.', correct: true },
        { id: 'b', text: 'A lista de feriados está fora de ordem.', porque: 'A ordem da lista não mudaria o texto da outra tela. O texto foi escrito à mão.' },
        { id: 'c', text: 'Falta a seta de voltar.', porque: 'Voltar não muda o que a tela mostra. Ela mostra sempre o mesmo porque não lê o feriado.' },
        { id: 'd', text: 'A BrasilAPI respondeu errado.', porque: 'A resposta traz cada feriado com a sua data. O defeito está na tela, que ignora o que recebe.' },
      ]},
      explanation: 'A tela acerta Tiradentes e erra todos os outros: ela não recebeu nada, só parece.',
    },
    {
      id: 'MB5-M2-Q3', type: 'matching',
      prompt: 'Ligue cada plataforma ao jeito de abrir a tela do feriado com o feriado tocado.',
      data: { pairs: [
        { left: 'Flutter', right: 'Navigator.push com Detalhe(feriado: f)' },
        { left: 'Compose', right: 'Guardar a tela da vez e chamar Detalhe(feriado)' },
        { left: 'SwiftUI', right: 'NavigationLink com Detalhe(feriado: f)' },
      ]},
      explanation: 'O gesto é o mesmo nas três: quem abre a tela entrega o feriado a ela.',
    },
    {
      id: 'MB5-M2-Q4', type: 'true_false',
      prompt: 'No Android, sem BackHandler, o botão voltar do sistema fecha um app de uma atividade só, mesmo com a tela do feriado aberta.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Sem BackHandler, o voltar vai para a atividade, que termina. É ele que faz o voltar trocar de tela.' },
      ]},
      explanation: 'O BackHandler ligado responde antes da atividade.',
    },
    {
      id: 'MB5-M2-Q5', type: 'true_false',
      prompt: 'Uma tela que não tem caminho a partir da primeira continua fazendo parte do aplicativo para quem o usa.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Ela existe no código, mas ninguém chega a ela. Para quem usa, é como se não existisse.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Todo o app começa pela primeira tela. O que não se alcança dali, não se usa.',
    },
    {
      id: 'MB5-M2-Q6', type: 'scenario',
      prompt: 'Um teste troca a lista pelos feriados de 2027 e toca em Tiradentes. A tela diz "terça-feira, 2026-04-21". O que isso prova?',
      data: { scenarios: [
        { id: 'a', text: 'Que a data foi escrita à mão.', correct: true },
        { id: 'b', text: 'Que 2027 não tem Tiradentes.', porque: 'Tiradentes cai todo 21 de abril. A tela é que não leu o feriado de 2027.' },
        { id: 'c', text: 'Que o app não compila.', porque: 'Se não compilasse, nenhuma tela abriria.' },
        { id: 'd', text: 'Que a lista de feriados não carregou.', porque: 'Tiradentes estava na lista: foi tocando nele que a tela abriu.' },
      ]},
      explanation: 'Mudar os dados e conferir a tela é como se descobre o que foi escrito à mão.',
    },
    {
      id: 'MB5-M2-Q7', type: 'ordering',
      prompt: 'Ordene o caminho de quem quer ver as anotações e depois voltar a um feriado.',
      data: { items: [
        { id: 'a', text: 'Abrir o app na lista de feriados', order: 1 },
        { id: 'b', text: 'Tocar em Anotações', order: 2 },
        { id: 'c', text: 'Voltar para a lista', order: 3 },
        { id: 'd', text: 'Tocar no feriado', order: 4 },
      ]},
      explanation: 'A lista é o centro do mapa: as outras telas saem dela e voltam para ela.',
    },
  ],

  /* ── Módulo 3 — Guardar no aparelho ── */
  'm3-teoria': [
    {
      id: 'MB5-M3-Q1', type: 'multiple_choice',
      prompt: 'O que é o armazenamento local de um aplicativo?',
      data: { options: [
        { id: 'a', text: 'O que o app grava no próprio aparelho.', correct: true },
        { id: 'b', text: 'As variáveis do programa enquanto ele roda.', porque: 'Isso é a memória, e ela some quando o app fecha.' },
        { id: 'c', text: 'Uma cópia dos dados num servidor.', porque: 'Servidor é armazenamento remoto. O local mora no celular.' },
        { id: 'd', text: 'A pasta onde mora o código do app.', porque: 'O código vem com o app. O armazenamento guarda o que a pessoa escreveu.' },
      ]},
      explanation: 'Fechar o app apaga a memória e deixa o disco.',
    },
    {
      id: 'MB5-M3-Q2', type: 'scenario',
      prompt: 'A anotação aparece ao voltar da lista para o feriado, mas some quando o app é fechado e aberto de novo. Onde ela estava?',
      data: { scenarios: [
        { id: 'a', text: 'Só na memória.', correct: true },
        { id: 'b', text: 'No disco, com a chave errada.', porque: 'Com a chave errada, ela não voltaria nem antes de fechar. Ela voltava porque a memória ainda existia.' },
        { id: 'c', text: 'No servidor da BrasilAPI.', porque: 'A BrasilAPI só responde os feriados. Ela não guarda nada do clube.' },
        { id: 'd', text: 'Na tela de Anotações.', porque: 'Tela não guarda nada sozinha: ela mostra o que está guardado em algum lugar.' },
      ]},
      explanation: 'Voltar de uma tela para outra não prova nada. Fechar o app prova.',
    },
    {
      id: 'MB5-M3-Q3', type: 'matching',
      prompt: 'Ligue cada plataforma ao seu armazenamento de chave e valor.',
      data: { pairs: [
        { left: 'Flutter', right: 'shared_preferences' },
        { left: 'Android', right: 'SharedPreferences' },
        { left: 'iPhone', right: 'UserDefaults' },
      ]},
      explanation: 'Os três guardam pares: uma chave, um valor.',
    },
    {
      id: 'MB5-M3-Q4', type: 'scenario',
      prompt: 'Anotar "gincana" no Carnaval de segunda faz a anotação aparecer também no de terça. Qual foi a chave usada?',
      data: { scenarios: [
        { id: 'a', text: 'O nome do feriado.', correct: true },
        { id: 'b', text: 'A data do feriado.', porque: 'As duas datas são diferentes. Com a data, cada Carnaval teria a sua gaveta.' },
        { id: 'c', text: 'O dia da semana.', porque: 'Segunda e terça são dias diferentes: com eles, os dois não se misturariam.' },
        { id: 'd', text: 'Nenhuma: ficou na memória.', porque: 'Na memória também se usa uma chave. O que mistura os dois é ser a mesma.' },
      ]},
      explanation: 'Os dois se chamam Carnaval. A chave precisa ser única, e o nome não é.',
    },
    {
      id: 'MB5-M3-Q5', type: 'true_false',
      prompt: 'Salvar um texto vazio tira o feriado da lista de anotações.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O texto vazio fica guardado, e o feriado continua na lista sem nada escrito. Quem tira é apagar a chave.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Apagar é uma decisão: remove, removeObject ou o remove do mapa.',
    },
    {
      id: 'MB5-M3-Q6', type: 'true_false',
      prompt: 'Desinstalar o aplicativo apaga o que ele guardou no armazenamento local.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O armazenamento local é do app: some com ele. Fechar o app é que não apaga.' },
      ]},
      explanation: 'Fechar não apaga; desinstalar apaga.',
    },
    {
      id: 'MB5-M3-Q7', type: 'multiple_choice',
      prompt: 'Como guardar várias anotações numa chave só?',
      data: { options: [
        { id: 'a', text: 'Guardar o mapa como texto JSON.', correct: true },
        { id: 'b', text: 'Guardar o mapa direto, como está.', porque: 'A chave guarda textos, números e sim ou não. Um mapa vira texto antes.' },
        { id: 'c', text: 'Criar um app para cada anotação.', porque: 'Um app só guarda quantas anotações quiser.' },
        { id: 'd', text: 'Juntar tudo numa variável global.', porque: 'Variável é memória: some ao fechar o app.' },
      ]},
      explanation: 'O jsonEncode transforma o mapa em texto, e o jsonDecode faz o caminho de volta.',
    },
  ],

  /* ── Módulo 4 — Os dados de fora ── */
  'm4-teoria': [
    {
      id: 'MB5-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é uma API, para um aplicativo?',
      data: { options: [
        { id: 'a', text: 'Um endereço que responde com dados.', correct: true },
        { id: 'b', text: 'Uma tela pronta que se copia.', porque: 'A API não desenha nada: ela responde com dados, e o app desenha.' },
        { id: 'c', text: 'Uma biblioteca instalada no celular.', porque: 'A API mora do outro lado da rede. O app pergunta a ela pela internet.' },
        { id: 'd', text: 'O arquivo onde o app guarda as anotações.', porque: 'Isso é o armazenamento local, que fica no aparelho.' },
      ]},
      explanation: 'A BrasilAPI responde a lista de feriados em JSON.',
    },
    {
      id: 'MB5-M4-Q2', type: 'scenario',
      prompt: 'A lista de feriados está escrita à mão no código. O que acontece em janeiro do ano seguinte?',
      data: { scenarios: [
        { id: 'a', text: 'Mostra as datas do ano passado.', correct: true },
        { id: 'b', text: 'O aplicativo para de compilar no ano novo.', porque: 'Compila igual: o código continua certo. Só os dados ficam velhos.' },
        { id: 'c', text: 'Ela se atualiza sozinha.', porque: 'Nada no código sabe que o ano virou. Só uma fonte de fora traz o ano novo.' },
        { id: 'd', text: 'Ela fica vazia.', porque: 'A lista continua lá, inteira, com as datas antigas.' },
      ]},
      explanation: 'A Páscoa, o Carnaval e Corpus Christi mudam de data todo ano.',
    },
    {
      id: 'MB5-M4-Q3', type: 'scenario',
      prompt: 'Logo depois de abrir, o app mostra uma lista vazia por um segundo, e só então os feriados. Quem vê pensa o quê?',
      data: { scenarios: [
        { id: 'a', text: 'Que não há feriado nenhum.', correct: true },
        { id: 'b', text: 'Que o app está carregando.', porque: 'Nada na tela diz isso. É para essa dúvida que existe o indicador de carregamento.' },
        { id: 'c', text: 'Que a internet caiu.', porque: 'A lista vazia não fala de internet: ela só parece uma lista sem nada.' },
        { id: 'd', text: 'Nada: um segundo ninguém vê.', porque: 'Na rede do clube a espera passa fácil de um segundo, e é aí que a pessoa desiste.' },
      ]},
      explanation: 'Enquanto espera, a tela diz que está esperando.',
    },
    {
      id: 'MB5-M4-Q4', type: 'matching',
      prompt: 'Ligue cada plataforma ao jeito de esperar a rede sem travar a tela.',
      data: { pairs: [
        { left: 'Flutter', right: 'await http.get(...)' },
        { left: 'Kotlin', right: 'withContext(Dispatchers.IO) numa corrotina' },
        { left: 'Swift', right: 'try await URLSession.shared.data(from:)' },
      ]},
      explanation: 'Nas três, a busca é assíncrona: a tela continua enquanto a resposta não chega.',
    },
    {
      id: 'MB5-M4-Q5', type: 'true_false',
      prompt: 'No Android, buscar na rede direto no clique, fora de uma corrotina, derruba o app.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O Android lança NetworkOnMainThreadException: a tela congelaria até a resposta chegar.' },
      ]},
      explanation: 'A rede sai da linha da tela pelo Dispatchers.IO.',
    },
    {
      id: 'MB5-M4-Q6', type: 'true_false',
      prompt: 'No Android, a licença de internet aparece como uma caixa para a pessoa permitir.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A internet não tem caixa: é uma linha que o app declara no manifesto.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A linha android.permission.INTERNET vai no manifesto, e ninguém é perguntado.',
    },
    {
      id: 'MB5-M4-Q7', type: 'scenario',
      prompt: 'Com o celular sem internet, o app abre mostrando os feriados. O que isso indica sobre a lista?',
      data: { scenarios: [
        { id: 'a', text: 'Que ela não veio da rede.', correct: true },
        { id: 'b', text: 'Que a BrasilAPI funciona sem internet.', porque: 'A API mora do outro lado da rede. Sem rede, nenhuma resposta chega.' },
        { id: 'c', text: 'Que o app está certo.', porque: 'Na primeira vez, sem nada guardado, a lista não teria de onde vir. Ela estava no código.' },
        { id: 'd', text: 'Que o modo avião não funcionou.', porque: 'Pode ter funcionado. A lista só aparece porque não depende dele.' },
      ]},
      explanation: 'Desligar a rede é o jeito de conferir de onde a lista vem.',
    },
  ],

  /* ── Módulo 5 — Sem internet ── */
  'm5-teoria': [
    {
      id: 'MB5-M5-Q1', type: 'multiple_choice',
      prompt: 'O que é definir o comportamento do app sem conexão?',
      data: { options: [
        { id: 'a', text: 'Decidir o que ele mostra sem rede.', correct: true },
        { id: 'b', text: 'Impedir o app de abrir sem internet.', porque: 'Isso deixa o clube sem o app justo no acampamento. Definir é decidir o que mostrar.' },
        { id: 'c', text: 'Esperar a internet voltar sozinha.', porque: 'Esperar sem dizer nada é o indicador girando para sempre.' },
        { id: 'd', text: 'Pedir ao celular para ligar a rede.', porque: 'O app não liga a rede. Ele decide o que fazer sem ela.' },
      ]},
      explanation: 'Sem internet é o dia a dia do clube, e não uma exceção.',
    },
    {
      id: 'MB5-M5-Q2', type: 'matching',
      prompt: 'Ligue cada plataforma ao que acontece quando a busca falha sem ninguém tratar o erro.',
      data: { pairs: [
        { left: 'Flutter', right: 'O indicador gira para sempre' },
        { left: 'Android', right: 'O app fecha sozinho' },
        { left: 'Swift com try?', right: 'O erro some calado e o indicador continua' },
      ]},
      explanation: 'Nenhum dos três é um comportamento definido.',
    },
    {
      id: 'MB5-M5-Q3', type: 'scenario',
      prompt: 'Sem rede, o app mostra "Sem conexão" e mais nada. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Um jeito de tentar de novo.', correct: true },
        { id: 'b', text: 'Um aviso mais curto.', porque: 'O aviso diz o que houve. O que falta é a saída: o botão Tentar de novo.' },
        { id: 'c', text: 'O indicador de carregamento.', porque: 'O indicador diria que algo está acontecendo, e nada está.' },
        { id: 'd', text: 'Nada: a pessoa fecha e abre o app.', porque: 'Fechar e abrir é a saída de quem não recebeu uma. O botão é a saída que o app oferece.' },
      ]},
      explanation: 'O aviso diz o que houve e o que fazer, e o botão faz.',
    },
    {
      id: 'MB5-M5-Q4', type: 'true_false',
      prompt: 'Mostrando a lista salva sem internet, o app precisa avisar que ela é a salva.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Sem o aviso, a pessoa acha que está vendo a lista de agora, e confia num dado velho.' },
      ]},
      explanation: 'A lista salva é útil, e honesta só com o aviso.',
    },
    {
      id: 'MB5-M5-Q5', type: 'scenario',
      prompt: 'Na primeira vez que o app abre, a rede está desligada. Não há lista salva. O que ele deve fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Avisar, com Tentar de novo.', correct: true },
        { id: 'b', text: 'Mostrar a lista do ano passado.', porque: 'Não há lista nenhuma guardada: a primeira vez não deixou nada.' },
        { id: 'c', text: 'Girar até a rede voltar.', porque: 'Girar sem dizer nada é o comportamento que a lição existe para evitar.' },
        { id: 'd', text: 'Fechar com uma mensagem de erro.', porque: 'Fechar tira a pessoa do app. Avisar a mantém ali, com uma saída.' },
      ]},
      explanation: 'Sem nada guardado, o aviso com Tentar de novo é o comportamento.',
    },
    {
      id: 'MB5-M5-Q6', type: 'true_false',
      prompt: 'Em Swift, chamar a busca com try? trata o erro de falta de rede.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O try? engole o erro sem fazer nada com ele. Tratar é dizer o que fazer, no catch.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Calar o erro não é tratar. O do e o catch dizem o que fazer.',
    },
    {
      id: 'MB5-M5-Q7', type: 'ordering',
      prompt: 'Ordene o que o app faz quando abre sem internet, com uma lista já salva.',
      data: { items: [
        { id: 'a', text: 'Começar a busca e mostrar o indicador', order: 1 },
        { id: 'b', text: 'Receber o erro da rede', order: 2 },
        { id: 'c', text: 'Ler a lista guardada no aparelho', order: 3 },
        { id: 'd', text: 'Mostrar a lista com o aviso de que é a salva', order: 4 },
      ]},
      explanation: 'O app só sabe que a rede falta depois de tentar.',
    },
  ],

  /* ── Módulo 6 — O recurso do aparelho ── */
  'm6-teoria': [
    {
      id: 'MB5-M6-Q1', type: 'multiple_choice',
      prompt: 'Por que a notificação pede licença à pessoa?',
      data: { options: [
        { id: 'a', text: 'Porque ela interrompe a pessoa.', correct: true },
        { id: 'b', text: 'Porque ela gasta a internet do celular.', porque: 'A notificação local não usa a rede. Ela pede licença porque interrompe.' },
        { id: 'c', text: 'Porque é paga.', porque: 'Não há custo. O sistema pergunta porque a escolha de ser interrompido é da pessoa.' },
        { id: 'd', text: 'Porque só funciona no tablet.', porque: 'Funciona em qualquer celular, com a licença dada.' },
      ]},
      explanation: 'Câmera vê, localização diz onde, notificação interrompe: tudo com licença.',
    },
    {
      id: 'MB5-M6-Q2', type: 'scenario',
      prompt: 'O app pede licença para notificar assim que abre, antes de qualquer toque. O que é mais provável?',
      data: { scenarios: [
        { id: 'a', text: 'A pessoa negar.', correct: true },
        { id: 'b', text: 'A pessoa permitir, para ver o app.', porque: 'Ela ainda não sabe para que serve o aviso, e o não é a resposta mais segura.' },
        { id: 'c', text: 'O sistema permitir sozinho.', porque: 'O sistema nunca responde pela pessoa: ele mostra a caixa e espera.' },
        { id: 'd', text: 'A caixa não aparecer.', porque: 'Ela aparece, só que na hora errada.' },
      ]},
      explanation: 'O pedido vai na hora do uso: no toque em Avisar.',
    },
    {
      id: 'MB5-M6-Q3', type: 'true_false',
      prompt: 'Quem nega a notificação deve continuar usando a lista e as anotações.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Só o aviso depende da licença. O resto do app não tem por que parar.' },
      ]},
      explanation: 'Negar é um direito. O app diz que sem licença não avisa, e segue.',
    },
    {
      id: 'MB5-M6-Q4', type: 'scenario',
      prompt: 'No Android, a pessoa permitiu, o app chamou notify, e nada apareceu. O Logcat diz "No Channel found". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Criar o canal no onCreate.', correct: true },
        { id: 'b', text: 'Pedir a licença à pessoa mais uma vez.', porque: 'A licença foi dada. O Logcat aponta o canal.' },
        { id: 'c', text: 'Ligar a internet.', porque: 'A notificação local não usa a rede.' },
        { id: 'd', text: 'Pôr o ícone pequeno.', porque: 'Sem o ícone o app cai, com outra mensagem. Esta fala do canal.' },
      ]},
      explanation: 'Toda notificação mora num canal, criado uma vez no onCreate.',
    },
    {
      id: 'MB5-M6-Q5', type: 'scenario',
      prompt: 'No iPhone, o aviso foi agendado para daqui a um minuto. Com o app aberto na frente, a faixa não aparece. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Com o app na frente, não há faixa.', correct: true },
        { id: 'b', text: 'Faltou pedir a licença para notificar.', porque: 'Sem licença nada seria agendado. Com o app no fundo, a faixa apareceria.' },
        { id: 'c', text: 'O agendamento falhou.', porque: 'Ele está lá: indo para a tela inicial, a faixa chega.' },
        { id: 'd', text: 'Falta um canal.', porque: 'Canal é do Android. O iPhone não tem.' },
      ]},
      explanation: 'Para testar no iPhone, vá para a tela inicial e espere.',
    },
    {
      id: 'MB5-M6-Q6', type: 'true_false',
      prompt: 'No Android, sem a linha POST_NOTIFICATIONS no manifesto, a caixa de licença aparece normalmente.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Sem a linha, o pedido volta negado sem caixa nenhuma, e parece que a pessoa negou.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A licença que se pede à pessoa precisa estar declarada antes.',
    },
    {
      id: 'MB5-M6-Q7', type: 'matching',
      prompt: 'Ligue cada plataforma ao jeito de pedir a licença de notificar.',
      data: { pairs: [
        { left: 'Flutter', right: 'Permission.notification.request()' },
        { left: 'Compose', right: 'rememberLauncherForActivityResult' },
        { left: 'Swift', right: 'requestAuthorization(options:)' },
      ]},
      explanation: 'Nas três, o pedido mostra a caixa do sistema e espera a resposta.',
    },
  ],

  /* ── Módulo 7 — Telas de todo tamanho ── */
  'm7-teoria': [
    {
      id: 'MB5-M7-Q1', type: 'multiple_choice',
      prompt: 'O que decide se o app mostra uma coluna ou duas?',
      data: { options: [
        { id: 'a', text: 'A largura da tela.', correct: true },
        { id: 'b', text: 'O nome do aparelho.', porque: 'Celular deitado e tablet são aparelhos diferentes com a mesma decisão. Quem decide é a largura.' },
        { id: 'c', text: 'A plataforma escolhida.', porque: 'As três adaptam do mesmo jeito: pela largura, ou pela classe de tamanho.' },
        { id: 'd', text: 'A quantidade de feriados.', porque: 'A lista é a mesma em qualquer tela. O que muda é o espaço para ela.' },
      ]},
      explanation: 'No Flutter e no Compose, de 600 para cima; no SwiftUI, pela classe de tamanho.',
    },
    {
      id: 'MB5-M7-Q2', type: 'scenario',
      prompt: 'No Android, a pessoa escreve uma anotação e gira o celular. Ela volta para a lista e o texto some. O que estava num remember?',
      data: { scenarios: [
        { id: 'a', text: 'A tela da vez e o texto do campo.', correct: true },
        { id: 'b', text: 'A lista de feriados.', porque: 'A lista no ViewModel atravessa a rotação. O que sumiu foi a tela e o texto.' },
        { id: 'c', text: 'As anotações salvas.', porque: 'O que está no disco não se perde ao girar. Sumiu o que estava na tela.' },
        { id: 'd', text: 'Nada: o Android apaga tudo ao girar.', porque: 'O rememberSaveable e o ViewModel atravessam a rotação.' },
      ]},
      explanation: 'Girar destrói a atividade, e o remember vai junto.',
    },
    {
      id: 'MB5-M7-Q3', type: 'true_false',
      prompt: 'No iPhone, girar o aparelho recria a tela e apaga o @State.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'Recriar ao girar é coisa do Android. No iPhone a tela só se desenha de novo.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Girar no iPhone não recria nada.',
    },
    {
      id: 'MB5-M7-Q4', type: 'scenario',
      prompt: 'No tablet, a pessoa anota "barraca" em Tiradentes, salva e toca em Natal. O campo continua com "barraca". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Dar ao painel a identidade do feriado.', correct: true },
        { id: 'b', text: 'Salvar a anotação de novo antes de trocar.', porque: 'Já estava salvo. O defeito é o painel de Natal mostrar o estado do painel de Tiradentes.' },
        { id: 'c', text: 'Uma terceira coluna.', porque: 'O painel é um só e troca de feriado. O que falta é ele começar de novo.' },
        { id: 'd', text: 'Desligar e ligar o tablet.', porque: 'Isso apaga o sintoma por um instante. O defeito volta na próxima troca.' },
      ]},
      explanation: 'ValueKey no Flutter, .id no SwiftUI: com outra identidade, é outro painel.',
    },
    {
      id: 'MB5-M7-Q5', type: 'true_false',
      prompt: 'No SwiftUI, o iPhone deitado continua compacto na largura e passa a ser compacto na altura.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Só o iPad é regular na largura. O iPhone deitado muda é a altura.' },
      ]},
      explanation: 'Por isso o app olha as duas classes de tamanho.',
    },
    {
      id: 'MB5-M7-Q6', type: 'multiple_choice',
      prompt: 'Como conferir que girar não perde nada?',
      data: { options: [
        { id: 'a', text: 'Girar com texto não salvo.', correct: true },
        { id: 'b', text: 'Girar com o app recém-aberto.', porque: 'Uma tela vazia sempre sobrevive a girar: não há nada a perder.' },
        { id: 'c', text: 'Girar duas vezes seguidas.', porque: 'Girar de volta não prova nada se não havia nada a perder.' },
        { id: 'd', text: 'Olhar o código e não rodar.', porque: 'O que some ao girar só aparece rodando.' },
      ]},
      explanation: 'O teste precisa de algo que possa se perder.',
    },
    {
      id: 'MB5-M7-Q7', type: 'matching',
      prompt: 'Ligue cada tela ao arranjo que ela pede nas Saídas do clube.',
      data: { pairs: [
        { left: 'Celular em pé', right: 'A lista, e o feriado numa tela própria' },
        { left: 'Celular deitado', right: 'A lista e o feriado lado a lado' },
        { left: 'Tablet', right: 'A lista e o feriado lado a lado' },
      ]},
      explanation: 'O celular deitado já passa de 600 de largura.',
    },
  ],

  /* ── Módulo 8 — O instalável ── */
  'm8-teoria': [
    {
      id: 'MB5-M8-Q1', type: 'multiple_choice',
      prompt: 'Por que o botão de rodar da IDE não atende ao requisito 5?',
      data: { options: [
        { id: 'a', text: 'Ele não deixa um arquivo para outra pessoa.', correct: true },
        { id: 'b', text: 'Ele instala uma versão mais lenta do aplicativo.', porque: 'A velocidade não é o ponto; o ponto é quem consegue instalar.' },
        { id: 'c', text: 'Ele só funciona no emulador, e nunca no celular.', porque: 'Pelo cabo ele instala no celular também, mas só no que está ligado ao computador.' },
        { id: 'd', text: 'Ele apaga as anotações guardadas no aparelho.', porque: 'Rodar pela IDE não mexe no armazenamento do app.' },
      ]},
      explanation: 'A IDE instala por baixo dos panos. Quem não tem o projeto precisa do arquivo.',
    },
    {
      id: 'MB5-M8-Q2', type: 'scenario',
      prompt: 'A Ana recebe o app-release.aab e toca nele. Nada abre. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O .aab é para a loja, não para o celular.', correct: true },
        { id: 'b', text: 'Ela precisa permitir apps desconhecidos primeiro.', porque: 'Isso vale para o APK. O .aab não tem quem o abra, com licença ou sem.' },
        { id: 'c', text: 'O arquivo veio corrompido pelo chat do clube.', porque: 'O arquivo está inteiro; ele só não é um formato que o celular instala.' },
        { id: 'd', text: 'Faltou assinar o arquivo com a chave.', porque: 'O assistente já assina. O problema é o formato escolhido.' },
      ]},
      explanation: 'A Play Store monta o APK de cada aparelho a partir do App Bundle; o celular não o instala direto.',
    },
    {
      id: 'MB5-M8-Q3', type: 'scenario',
      prompt: 'Você mandou o app-release.apk que estava na pasta. A Ana instala e o app abre sem o botão Avisar. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'Era o APK de antes da última mudança.', correct: true },
        { id: 'b', text: 'O celular dela não tem notificações.', porque: 'O botão Avisar é do app; ele aparece mesmo antes de pedir a licença.' },
        { id: 'c', text: 'Ela precisa reiniciar o celular.', porque: 'Reiniciar não muda o código que está dentro do arquivo instalado.' },
        { id: 'd', text: 'O APK perde o aviso ao ser instalado fora da loja.', porque: 'O APK traz tudo o que o código tinha quando foi gerado, nem mais nem menos.' },
      ]},
      explanation: 'O arquivo congela o código da hora em que foi gerado. Confira a data, ou gere de novo.',
    },
    {
      id: 'MB5-M8-Q4', type: 'multiple_choice',
      prompt: 'O Android mostra: "seu telefone não tem permissão para instalar apps desconhecidos desta fonte". O que a Ana faz?',
      data: { options: [
        { id: 'a', text: 'Toca em Configurações e permite essa fonte.', correct: true },
        { id: 'b', text: 'Desinstala o chat e tenta pelo navegador.', porque: 'O navegador também é uma fonte, e pediria a mesma licença.' },
        { id: 'c', text: 'Desliga a proteção do celular de vez.', porque: 'A licença é por fonte, justamente para não abrir o celular inteiro.' },
        { id: 'd', text: 'Espera o app aparecer na Play Store.', porque: 'O app não está na loja; o caminho do requisito é o arquivo.' },
      ]},
      explanation: 'A licença é por aplicativo de origem: só para a fonte em que se confia, e só na hora.',
    },
    {
      id: 'MB5-M8-Q5', type: 'true_false',
      prompt: 'A senha da chave que assina o APK pode ser esquecida depois que o arquivo é gerado.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A próxima versão precisa da mesma chave, senão o celular recusa a atualização.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Sem a chave, cada versão nova obriga a desinstalar a antiga — e as anotações vão junto.',
    },
    {
      id: 'MB5-M8-Q6', type: 'scenario',
      prompt: 'Você enviou o build 2 ao TestFlight e convidou a Ana na hora. Ela instala e recebe o build 1. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O build 2 ainda estava em processamento.', correct: true },
        { id: 'b', text: 'O convite só vale para o primeiro build.', porque: 'O convite vale para o app; o TestFlight oferece sempre o build pronto mais novo.' },
        { id: 'c', text: 'Faltou mandar o .ipa pelo chat do clube.', porque: 'O .ipa da depuração só instala nos aparelhos registrados, e o da Ana não está.' },
        { id: 'd', text: 'O iPhone dela é antigo demais.', porque: 'O aparelho não escolhe o build; quem escolhe é o que está pronto.' },
      ]},
      explanation: 'Espere o build sair de Processando. Depois, ela atualiza pelo próprio TestFlight.',
    },
    {
      id: 'MB5-M8-Q7', type: 'ordering',
      prompt: 'Ordene o caminho do APK até o celular da Ana.',
      data: { items: [
        { id: 'a', text: 'Gerar o APK do código de agora', order: 1 },
        { id: 'b', text: 'Mandar o arquivo pelo chat', order: 2 },
        { id: 'c', text: 'Permitir apps desconhecidos', order: 3 },
        { id: 'd', text: 'Instalar e abrir o app', order: 4 },
      ]},
      explanation: 'A licença vem quando ela toca no arquivo, e não antes.',
    },
  ],
  /* ── Módulo 9 — Versões e README ── */
  'm9-teoria': [
    {
      id: 'MB5-M9-Q1', type: 'multiple_choice',
      prompt: 'O requisito pede vinte commits em cinco dias. O que essa conta mostra ao examinador?',
      data: { options: [
        { id: 'a', text: 'Que o app foi feito aos poucos.', correct: true },
        { id: 'b', text: 'Que o aplicativo tem vinte telas.', porque: 'Commit é uma mudança guardada, e não uma tela do aplicativo.' },
        { id: 'c', text: 'Que o código não tem nenhum erro.', porque: 'Guardar uma versão não confere se ela funciona; quem confere é rodar o app.' },
        { id: 'd', text: 'Que o projeto foi enviado para a loja.', porque: 'O repositório guarda o código; publicar na loja é outro caminho, que o requisito não pede.' },
      ]},
      explanation: 'O histórico datado é o registro de que o trabalho foi construído ao longo dos dias.',
    },
    {
      id: 'MB5-M9-Q2', type: 'scenario',
      prompt: 'O git status lista cinco arquivos mudados, cada um com um assunto diferente. Qual caminho deixa o histórico legível?',
      data: { scenarios: [
        { id: 'a', text: 'Um git add e um commit por arquivo.', correct: true },
        { id: 'b', text: 'git add . e um commit com tudo.', porque: 'As cinco mudanças viram uma só, e a mensagem não consegue dizer as cinco.' },
        { id: 'c', text: 'Apagar as mudanças e refazer amanhã.', porque: 'Perde o trabalho da noite, e amanhã o problema é o mesmo.' },
        { id: 'd', text: 'Esperar juntar mais mudanças.', porque: 'Quanto mais se junta, mais assuntos o mesmo commit carrega.' },
      ]},
      explanation: 'Um assunto por commit: dá para achar e desfazer cada um sem levar os outros.',
    },
    {
      id: 'MB5-M9-Q3', type: 'multiple_choice',
      prompt: 'Antes de escrever a mensagem do commit, que comando mostra a linha que saiu e a que entrou?',
      data: { options: [
        { id: 'a', text: 'git diff com o nome do arquivo.', correct: true },
        { id: 'b', text: 'git log, que mostra a data de cada commit.', porque: 'O log mostra os commits já feitos, e não o que mudou agora.' },
        { id: 'c', text: 'git status, que lista o que mudou e ainda não foi guardado.', porque: 'O status diz qual arquivo mudou, mas não qual linha.' },
        { id: 'd', text: 'git commit, que guarda a mudança no histórico.', porque: 'O commit guarda; ele não mostra o que está guardando.' },
      ]},
      explanation: 'O diff é o que se lê para escrever uma mensagem que diz o que mudou.',
    },
    {
      id: 'MB5-M9-Q4', type: 'scenario',
      prompt: 'O README diz "baixe o saidas.apk e abra". A Ana baixa, toca no arquivo e o Android recusa. O que faltou no README?',
      data: { scenarios: [
        { id: 'a', text: 'Permitir apps desconhecidos.', correct: true },
        { id: 'b', text: 'O nome de quem fez o aplicativo.', porque: 'O nome não muda nada na instalação; o que travou foi o arquivo de fora da loja.' },
        { id: 'c', text: 'O link para o Android Studio.', porque: 'Quem instala não precisa do Android Studio; é justamente o que o requisito 5 pede para não usar.' },
        { id: 'd', text: 'A versão do Flutter usada no projeto.', porque: 'Isso interessa a quem programa, e não a quem só quer instalar o aplicativo.' },
      ]},
      explanation: 'O Android recusa arquivo de fora da loja até alguém permitir. Esse passo é onde quem recebe trava.',
    },
    {
      id: 'MB5-M9-Q5', type: 'multiple_choice',
      prompt: 'Sem o Xcode, por onde alguém instala no iPhone o aplicativo que você fez?',
      data: { options: [
        { id: 'a', text: 'Pelo TestFlight.', correct: true },
        { id: 'b', text: 'Por um arquivo .apk mandado pelo grupo do clube.', porque: 'O .apk é do Android; o iPhone não abre esse arquivo.' },
        { id: 'c', text: 'Pelo navegador, abrindo o repositório do projeto.', porque: 'O repositório guarda o código; ele não instala nada no aparelho.' },
        { id: 'd', text: 'Pelo cabo, copiando a pasta do projeto para o iPhone.', porque: 'A pasta do projeto é código-fonte, que o iPhone não sabe rodar.' },
      ]},
      explanation: 'Instala-se o TestFlight, aceita-se o convite e toca-se em Instalar.',
    },
    {
      id: 'MB5-M9-Q6', type: 'multiple_choice',
      prompt: 'Qual linha do README atende ao requisito das permissões?',
      data: { options: [
        { id: 'a', text: 'Internet: para buscar os feriados na BrasilAPI.', correct: true },
        { id: 'b', text: 'Permissões: internet e notificações.', porque: 'Lista as permissões, mas não diz para que o app usa cada uma.' },
        { id: 'c', text: 'O app pede as permissões que precisa.', porque: 'Não diz quais são, nem para quê.' },
        { id: 'd', text: 'Câmera: para tirar foto do grupo.', porque: 'As Saídas não pedem a câmera: o README não pode prometer uma licença que o app não pede.' },
      ]},
      explanation: 'Cada permissão numa linha, com o motivo ao lado.',
    },
    {
      id: 'MB5-M9-Q7', type: 'true_false',
      prompt: 'A lista de permissões do README se confere no manifesto do aplicativo.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'No Android e no Flutter, as linhas uses-permission do manifesto são exatamente o que o app pede.' },
      ]},
      explanation: 'O manifesto é a lista; o README acrescenta o porquê.',
    },
  ],
  /* ── Módulo 10 — O teste e a apresentação ── */
  'm10-teoria': [
    {
      id: 'MB5-M10-Q1', type: 'multiple_choice',
      prompt: 'Quem deve fazer o teste de uso?',
      data: { options: [
        { id: 'a', text: 'Alguém que nunca viu o aplicativo.', correct: true },
        { id: 'b', text: 'O colega que ajudou a programar.', porque: 'Ele sabe onde fica cada botão, e não vai travar onde o usuário trava.' },
        { id: 'c', text: 'O examinador, que conhece a proposta.', porque: 'Ele viu o mapa de telas. O requisito pede quem não participou.' },
        { id: 'd', text: 'Você mesmo, fingindo não saber.', porque: 'Não dá para desaprender onde estão os botões que você pôs.' },
      ]},
      explanation: 'O teste mostra o que quem fez não consegue enxergar.',
    },
    {
      id: 'MB5-M10-Q2', type: 'scenario',
      prompt: 'Durante o teste, a pessoa procura o botão Salvar. O que você faz?',
      data: { scenarios: [
        { id: 'a', text: 'Fica quieto e anota.', correct: true },
        { id: 'b', text: 'Aponta o botão, para ela continuar.', porque: 'Ajudar apaga a dificuldade que o teste existe para achar.' },
        { id: 'c', text: 'Para o teste e explica as telas.', porque: 'Explicar é a instrução que o requisito pede para não dar.' },
        { id: 'd', text: 'Pega o celular e salva por ela.', porque: 'A dificuldade continua no aplicativo; só não ficou anotada.' },
      ]},
      explanation: 'A dificuldade que você resolve por ela é a que o próximo vai ter sozinho.',
    },
    {
      id: 'MB5-M10-Q3', type: 'multiple_choice',
      prompt: 'Qual anotação descreve uma dificuldade do jeito certo?',
      data: { options: [
        { id: 'a', text: 'No feriado, não achou o Salvar.', correct: true },
        { id: 'b', text: 'Ela não sabe usar celular.', porque: 'A anotação é sobre a tela, e não sobre a pessoa.' },
        { id: 'c', text: 'Foi tudo bem, mais ou menos.', porque: 'Não diz onde, nem o que ela tentou, nem o que aconteceu.' },
        { id: 'd', text: 'O aplicativo é difícil.', porque: 'Difícil onde? A anotação precisa dar o lugar para consertar.' },
      ]},
      explanation: 'Onde, o que ela tentou, e o que aconteceu.',
    },
    {
      id: 'MB5-M10-Q4', type: 'true_false',
      prompt: 'A mesma dificuldade acontecendo três vezes conta como as três que o requisito pede.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'São três vezes a mesma. O requisito pede três diferentes.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'Repetida, ela é uma só — e é a mais urgente de consertar.',
    },
    {
      id: 'MB5-M10-Q5', type: 'scenario',
      prompt: 'Na apresentação, você quer mostrar a anotação que sobrevive. O que fazer no aparelho?',
      data: { scenarios: [
        { id: 'a', text: 'Anotar, fechar o app e abrir.', correct: true },
        { id: 'b', text: 'Anotar e ir para outra tela.', porque: 'Trocar de tela não prova nada: a memória continua lá.' },
        { id: 'c', text: 'Mostrar o código do salvar.', porque: 'O requisito pede o funcionamento no aparelho, e não o código.' },
        { id: 'd', text: 'Girar o celular.', porque: 'Girar mostra a adaptação. O armazenamento aparece fechando o app.' },
      ]},
      explanation: 'Cada peça só aparece se alguém a provoca.',
    },
    {
      id: 'MB5-M10-Q6', type: 'scenario',
      prompt: 'Na hora da apresentação, a internet da sala cai. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Mostrar o app sem conexão.', correct: true },
        { id: 'b', text: 'Adiar a apresentação.', porque: 'O comportamento sem internet é uma das peças do aplicativo: é a hora de mostrá-lo.' },
        { id: 'c', text: 'Passar um vídeo gravado antes.', porque: 'O requisito pede o aparelho físico, e o vídeo não é o aplicativo funcionando.' },
        { id: 'd', text: 'Pular a parte do aparelho.', porque: 'É a parte obrigatória, e o app sabe funcionar sem rede.' },
      ]},
      explanation: 'Sem internet não é desastre: é a lista salva em cena.',
    },
    {
      id: 'MB5-M10-Q7', type: 'ordering',
      prompt: 'Ordene o caminho do teste de uso até a apresentação.',
      data: { items: [
        { id: 'a', text: 'Entregar o aparelho com uma tarefa', order: 1 },
        { id: 'b', text: 'Anotar as dificuldades em silêncio', order: 2 },
        { id: 'c', text: 'Mudar o aplicativo por causa delas', order: 3 },
        { id: 'd', text: 'Relatar as mudanças ao examinador', order: 4 },
      ]},
      explanation: 'O teste só serve se o aplicativo muda por causa dele.',
    },
  ],
};
