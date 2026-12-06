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
};
