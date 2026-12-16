import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-BE006 Projeto de Servidor.
 *
 * Elas valem para as duas modalidades: o que se pergunta é o conceito, e o
 * diagnóstico tem cara de projeto de verdade — a coleta que só trouxe vinte
 * inscrições, o acampamento repetido três vezes no banco, o token que voltou
 * para o repositório, o 503 que derrubou o fluxo sem internet.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DO_PROJETO_DE_SERVIDOR: Record<string, Question[]> = {
  /* ── Módulo 1 — A proposta ── */
  'm1-teoria': [
    {
      id: 'BE6-M1-Q1', type: 'multiple_choice',
      prompt: 'O que a proposta do requisito 2 precisa dizer?',
      data: { options: [
        { id: 'a', text: 'Modalidade, problema, origem dos dados e quem consome.', correct: true },
        { id: 'b', text: 'A linguagem e o nome de cada função.', porque: 'A linguagem e as funções vêm depois. A proposta diz o que o projeto resolve e para quem.' },
        { id: 'c', text: 'O código das rotas, já escrito.', porque: 'Código antes da aprovação é justamente o que o requisito proíbe.' },
        { id: 'd', text: 'Só o problema, numa frase.', porque: 'O problema é uma das quatro partes. Sem a origem e quem consome, o examinador não tem o que aprovar.' },
      ]},
      explanation: 'O requisito 2 lista as quatro: a modalidade escolhida, o problema, a origem dos dados e quem consumirá o resultado.',
    },
    {
      id: 'BE6-M1-Q2', type: 'scenario',
      prompt: 'Lia concluiu a CC-BE004 Pandas e nenhuma vereda de Serviço. Que modalidade ela pode propor?',
      data: { scenarios: [
        { id: 'a', text: 'Dados.', correct: true },
        { id: 'b', text: 'Serviço, porque pandas também é Python.', porque: 'O Serviço pede a CC-BE001, a CC-BE002 ou a CC-BE003. A CC-BE004 libera os Dados.' },
        { id: 'c', text: 'As duas, à escolha dela.', porque: 'Cada modalidade pede as veredas dela. Sem nenhuma de Serviço, só os Dados estão liberados.' },
        { id: 'd', text: 'Nenhuma: falta a CC-BE005.', porque: 'Basta uma das duas veredas de Dados: a CC-BE004 ou a CC-BE005.' },
      ]},
      explanation: 'O requisito 1 amarra a modalidade a uma das veredas anteriores, e basta uma.',
    },
    {
      id: 'BE6-M1-Q3', type: 'scenario',
      prompt: 'A proposta de um fluxo de dados diz: "os dados vêm de uma planilha que a secretária digita". O que o examinador responde?',
      data: { scenarios: [
        { id: 'a', text: 'Que um fluxo busca numa fonte de fora.', correct: true },
        { id: 'b', text: 'Que está certo: planilha é dado.', porque: 'Dado é, mas o requisito 3.2 pede coletar de fonte externa. A planilha digitada é o trabalho à mão que o fluxo devia tirar de alguém.' },
        { id: 'c', text: 'Que falta dizer a linguagem.', porque: 'A linguagem não é parte da proposta. A origem é que não serve à modalidade.' },
        { id: 'd', text: 'Que vira uma API.', porque: 'Uma API recebe pelas rotas, e a planilha digitada também não chega por rota.' },
      ]},
      explanation: 'Na API os dados chegam pelas rotas; no fluxo, são buscados numa fonte de fora. A planilha digitada não é nenhuma das duas.',
    },
    {
      id: 'BE6-M1-Q4', type: 'multiple_choice',
      prompt: 'Qual destas é a origem dos dados de uma API?',
      data: { options: [
        { id: 'a', text: 'Quem a usa, mandando pelas rotas.', correct: true },
        { id: 'b', text: 'O banco de dados.', porque: 'O banco é onde a API guarda o que chegou. A origem é quem mandou.' },
        { id: 'c', text: 'O arquivo de log.', porque: 'O log registra o que aconteceu. Ele não é fonte de dado nenhum.' },
        { id: 'd', text: 'O README do projeto.', porque: 'O README explica o projeto. Os dados chegam por quem usa a API.' },
      ]},
      explanation: 'O site do clube manda uma saída nova pela rota, e a API guarda: a origem é quem usa.',
    },
    {
      id: 'BE6-M1-Q5', type: 'multiple_choice',
      prompt: 'Por que "todo mundo" não serve como quem consome o resultado?',
      data: { options: [
        { id: 'a', text: 'Quem consome decide o formato.', correct: true },
        { id: 'b', text: 'Porque o projeto precisa ser secreto.', porque: 'Não é sobre segredo. É que sem saber quem lê, não se sabe o que entregar.' },
        { id: 'c', text: 'Porque só um computador pode ler.', porque: 'Gente e programa podem consumir. O problema é não dizer qual.' },
        { id: 'd', text: 'Porque o examinador não gosta da expressão.', porque: 'A expressão é vaga, e por isso não decide nada: nem o formato, nem o que vai no relatório.' },
      ]},
      explanation: 'A secretaria quer o total e os pendentes num relatório; o site do clube quer JSON e o código de status.',
    },
  ],

  /* ── Módulo 2 — Os dados chegando ── */
  'm2-teoria': [
    {
      id: 'BE6-M2-Q1', type: 'matching',
      prompt: 'Ligue cada situação ao código de status que a API devolve.',
      data: { pairs: [
        { left: 'Criou a saída nova', right: '201' },
        { left: 'Pediu a saída 999, que não existe', right: '404' },
        { left: 'Inscreveu alguém numa saída lotada', right: '409' },
        { left: 'Listou as saídas', right: '200' },
      ]},
      explanation: '201 é criado, 404 é não existe, 409 é conflito com o que já está lá, e 200 é deu certo.',
    },
    {
      id: 'BE6-M2-Q2', type: 'scenario',
      prompt: 'A associação tem 57 inscrições, e o relatório do fluxo mostra 20. O fluxo não deu erro. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'A coleta pegou só a primeira página.', correct: true },
        { id: 'b', text: 'O banco apagou 37 inscrições.', porque: 'O banco guarda o que recebe. Vinte é exatamente o tamanho de uma página da fonte.' },
        { id: 'c', text: 'A internet caiu no meio.', porque: 'Sem internet o pedido falha, e não volta com vinte. Vinte redondas é uma página.' },
        { id: 'd', text: 'O tratamento tirou as repetidas.', porque: 'Repetidas são poucas. Trinta e sete a menos é uma página inteira, ou mais, que nunca foi pedida.' },
      ]},
      explanation: 'A fonte entrega de vinte em vinte. Pedir só a primeira não dá erro: só faltam as outras.',
    },
    {
      id: 'BE6-M2-Q3', type: 'scenario',
      prompt: 'No segundo dia, o arquivo da coleta tem cada inscrição duas vezes. Qual é o defeito?',
      data: { scenarios: [
        { id: 'a', text: 'A coleta acrescenta em vez de trocar.', correct: true },
        { id: 'b', text: 'A associação mandou em dobro.', porque: 'A associação manda o que tem. Quem dobrou foi o fluxo, somando hoje ao arquivo de ontem.' },
        { id: 'c', text: 'Faltou pedir a segunda página.', porque: 'Faltar página dá menos inscrições, e não o dobro.' },
        { id: 'd', text: 'O log ficou grande demais.', porque: 'O log não muda a coleta. O arquivo de hoje devia substituir o de ontem.' },
      ]},
      explanation: 'Um fluxo roda muitas vezes. Rodar de novo troca o resultado, e não soma outro.',
    },
    {
      id: 'BE6-M2-Q4', type: 'multiple_choice',
      prompt: 'Por que a coleta guarda o que veio como chegou, antes de tratar?',
      data: { options: [
        { id: 'a', text: 'Para tratar de novo sem pedir de novo.', correct: true },
        { id: 'b', text: 'Para o relatório sair com os erros da fonte.', porque: 'O relatório sai do banco, que tem o dado tratado. O bruto é guardado à parte.' },
        { id: 'c', text: 'Porque o banco não aceita dado tratado.', porque: 'O banco aceita, e é ele que guarda o tratado. O bruto é a cópia de segurança da coleta.' },
        { id: 'd', text: 'Para a fonte saber o que mandou.', porque: 'A fonte não lê os arquivos do fluxo. O bruto serve a quem trata.' },
      ]},
      explanation: 'Se o tratamento errar, o dado bruto continua lá, e dá para tratar de novo sem incomodar a fonte.',
    },
    {
      id: 'BE6-M2-Q5', type: 'multiple_choice',
      prompt: 'Uma API responde 200 com "não achei essa saída" no corpo. Qual é o problema?',
      data: { options: [
        { id: 'a', text: 'O programa do outro lado acha que deu certo.', correct: true },
        { id: 'b', text: 'Nenhum: a mensagem explica.', porque: 'Quem lê a mensagem é gente. O programa lê o código, e 200 quer dizer que deu certo.' },
        { id: 'c', text: 'O corpo devia estar vazio.', porque: 'A mensagem pode ficar. O código é que precisa ser 404.' },
        { id: 'd', text: 'A rota devia ser POST.', porque: 'Buscar é GET. O que está errado é o código da resposta.' },
      ]},
      explanation: 'O código de status é o que o programa do outro lado lê primeiro.',
    },
  ],

  /* ── Módulo 3 — Conferir o que chega ── */
  'm3-teoria': [
    {
      id: 'BE6-M3-Q1', type: 'scenario',
      prompt: 'Chega um POST /saidas com o título certo e a data 2026-02-30. O que a API faz?',
      data: { scenarios: [
        { id: 'a', text: 'Responde 400 e não guarda nada.', correct: true },
        { id: 'b', text: 'Guarda o título e deixa a data vazia.', porque: 'Guardar meia saída é pior do que não guardar nenhuma: depois ninguém sabe qual está incompleta.' },
        { id: 'c', text: 'Troca a data por 2026-03-02 e guarda.', porque: 'Isso é inventar a data. Quem mandou precisa saber que errou, e o 400 diz isso.' },
        { id: 'd', text: 'Responde 201, porque o título veio.', porque: '201 diz que a saída foi criada. Com a data inválida, ela não pode ser.' },
      ]},
      explanation: 'O que não passa na validação volta 400, e nada é guardado.',
    },
    {
      id: 'BE6-M3-Q2', type: 'multiple_choice',
      prompt: 'O site do clube já confere os campos antes de mandar. A API ainda precisa validar?',
      data: { options: [
        { id: 'a', text: 'Sim: qualquer um pode chamar a API direto.', correct: true },
        { id: 'b', text: 'Não: o site já conferiu.', porque: 'O pedido pode vir de outro lugar, sem passar pelo site. A API confere o que ela recebe.' },
        { id: 'c', text: 'Só se o site cair.', porque: 'A API não sabe de onde o pedido veio. Ela valida sempre.' },
        { id: 'd', text: 'Só nas rotas de leitura.', porque: 'As de leitura não recebem corpo. É nas de escrita que a validação importa.' },
      ]},
      explanation: 'O requisito 3.1 pede validar toda entrada recebida, venha de onde vier.',
    },
    {
      id: 'BE6-M3-Q3', type: 'scenario',
      prompt: 'Uma inscrição chega sem a idade. O que o tratamento faz com ela?',
      data: { scenarios: [
        { id: 'a', text: 'Deixa a idade faltando.', correct: true },
        { id: 'b', text: 'Põe zero no lugar.', porque: 'Zero é uma idade, e ninguém tem zero anos no campori. O dado que falta continua faltando.' },
        { id: 'c', text: 'Põe a média das outras idades.', porque: 'É inventar a idade de alguém. A média vira um dado que ninguém deu.' },
        { id: 'd', text: 'Apaga a inscrição inteira.', porque: 'A inscrição existe, e só a idade falta. Apagar tira do relatório alguém que se inscreveu.' },
      ]},
      explanation: 'Trocar o que falta por um número é inventar um dado.',
    },
    {
      id: 'BE6-M3-Q4', type: 'multiple_choice',
      prompt: 'A mesma inscrição aparece no fim de uma página e no começo da seguinte. Quantas vezes ela entra no banco?',
      data: { options: [
        { id: 'a', text: 'Uma.', correct: true },
        { id: 'b', text: 'Duas, uma por página.', porque: 'É a mesma inscrição, com o mesmo número. Contada duas vezes, o relatório mente.' },
        { id: 'c', text: 'Nenhuma, por segurança.', porque: 'Ela é uma inscrição de verdade. Tirar as duas apaga alguém que se inscreveu.' },
        { id: 'd', text: 'Depende da página.', porque: 'A página não muda quem se inscreveu. O tratamento tira as repetidas pelo número.' },
      ]},
      explanation: 'A inscrição repetida conta uma vez: é uma linha por inscrição.',
    },
    {
      id: 'BE6-M3-Q5', type: 'multiple_choice',
      prompt: 'Por que a API recusa o dado torto e o fluxo o arruma?',
      data: { options: [
        { id: 'a', text: 'Quem manda para a API pode corrigir.', correct: true },
        { id: 'b', text: 'Porque a API é mais rígida que o fluxo.', porque: 'Não é rigidez. É que na API quem mandou está esperando a resposta e corrige; a fonte do fluxo não vai corrigir nada.' },
        { id: 'c', text: 'Porque o fluxo não usa banco.', porque: 'O fluxo usa banco, e guarda o dado limpo nele, como a API.' },
        { id: 'd', text: 'Porque a API não sabe tratar.', porque: 'Saberia. Mas quem mandou errado precisa saber que errou, e o 400 diz isso.' },
      ]},
      explanation: 'Nos dois casos o banco recebe o dado limpo. A diferença é quem conserta.',
    },
  ],

  /* ── Módulo 4 — O banco ── */
  'm4-teoria': [
    {
      id: 'BE6-M4-Q1', type: 'scenario',
      prompt: 'A API guardava as saídas numa lista. O computador reiniciou, e as saídas criadas ontem sumiram. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A lista mora na memória, e a memória apaga.', correct: true },
        { id: 'b', text: 'A rota de criar não funcionava.', porque: 'Funcionava: as saídas apareceram ontem. Elas sumiram ao reiniciar, porque não estavam num arquivo.' },
        { id: 'c', text: 'O log apagou as saídas.', porque: 'O log só registra. Quem perdeu foi a memória, que não sobrevive a parar.' },
        { id: 'd', text: 'Faltou a chave no pedido.', porque: 'Sem chave a saída nem seria criada. Ela foi criada e se perdeu ao reiniciar.' },
      ]},
      explanation: 'O banco guarda num arquivo, e o que está nele sobrevive a parar e subir.',
    },
    {
      id: 'BE6-M4-Q2', type: 'scenario',
      prompt: 'Depois de subir a API três vezes, o clube tem três acampamentos de inverno iguais. Qual é o defeito?',
      data: { scenarios: [
        { id: 'a', text: 'As saídas iniciais são inseridas a cada subida.', correct: true },
        { id: 'b', text: 'Três pessoas criaram a mesma saída.', porque: 'Pode acontecer, mas aqui elas aparecem a cada subida, sem ninguém criar nada.' },
        { id: 'c', text: 'O banco não aceita nomes iguais.', porque: 'Se não aceitasse, não haveria três. O defeito é inserir de novo o que já está lá.' },
        { id: 'd', text: 'A rota GET duplica o que lista.', porque: 'Ler não escreve nada. Quem escreveu três vezes foi a subida.' },
      ]},
      explanation: 'A pergunta é sempre a mesma: se rodar de novo agora, o banco fica igual?',
    },
    {
      id: 'BE6-M4-Q3', type: 'multiple_choice',
      prompt: 'De onde o fluxo tira os números do relatório?',
      data: { options: [
        { id: 'a', text: 'Do banco, que tem o dado tratado.', correct: true },
        { id: 'b', text: 'Da coleta crua, que tem tudo.', porque: 'A crua tem a unidade escrita de cinco jeitos e as repetidas. O relatório contaria errado.' },
        { id: 'c', text: 'Do log, que tem a hora.', porque: 'O log diz o que aconteceu, e não quantas inscrições há.' },
        { id: 'd', text: 'Do README.', porque: 'O README explica o projeto. Os números saem do banco.' },
      ]},
      explanation: 'O relatório é escrito a partir do banco, que tem o dado tratado.',
    },
    {
      id: 'BE6-M4-Q4', type: 'multiple_choice',
      prompt: 'Por que o arquivo saidas.db fica no .gitignore?',
      data: { options: [
        { id: 'a', text: 'Ele é de cada máquina.', correct: true },
        { id: 'b', text: 'Porque o Git não guarda banco.', porque: 'Guardaria, como qualquer arquivo. Mas o banco de cada máquina é diferente, e versioná-lo mistura os dados de todo mundo.' },
        { id: 'c', text: 'Porque ele guarda a chave da API.', porque: 'A chave mora no ambiente. O banco tem as saídas.' },
        { id: 'd', text: 'Para ele não ser apagado.', porque: 'O .gitignore não protege de apagar. Ele só diz ao Git o que não versionar.' },
      ]},
      explanation: 'O banco é criado e preenchido em cada máquina que roda o projeto.',
    },
    {
      id: 'BE6-M4-Q5', type: 'multiple_choice',
      prompt: 'Como a API publica o que está no banco?',
      data: { options: [
        { id: 'a', text: 'Pelas rotas de leitura, como GET /saidas.', correct: true },
        { id: 'b', text: 'Mandando o arquivo do banco por e-mail.', porque: 'O banco é para o programa. Quem consome a API pede pelas rotas.' },
        { id: 'c', text: 'Escrevendo tudo no log.', porque: 'O log registra acontecimentos, e não serve a quem consome.' },
        { id: 'd', text: 'Imprimindo no terminal do servidor.', porque: 'O terminal some quando o servidor para, e quem consome não o vê.' },
      ]},
      explanation: 'A API publica pelas rotas; o fluxo publica num relatório.',
    },
  ],

  /* ── Módulo 5 — O segredo ── */
  'm5-teoria': [
    {
      id: 'BE6-M5-Q1', type: 'multiple_choice',
      prompt: 'Onde mora a chave da API, no projeto certo?',
      data: { options: [
        { id: 'a', text: 'Numa variável de ambiente.', correct: true },
        { id: 'b', text: 'Numa constante no topo do código.', porque: 'O código vai para o repositório, e a chave vai junto.' },
        { id: 'c', text: 'No README, para todo mundo saber.', porque: 'O README vai para o repositório. Ele diz o nome da variável, e nunca o valor.' },
        { id: 'd', text: 'Num comentário do código.', porque: 'Comentário também está no arquivo, e o arquivo vai para o repositório.' },
      ]},
      explanation: 'O código só tem o nome: process.env.CHAVE_DA_API, Sys.getenv("ASSOCIACAO_TOKEN").',
    },
    {
      id: 'BE6-M5-Q2', type: 'scenario',
      prompt: 'Davi commitou o .env com a chave, e no dia seguinte apagou o arquivo e commitou de novo. A chave está segura?',
      data: { scenarios: [
        { id: 'a', text: 'Não: ela continua no commit de ontem.', correct: true },
        { id: 'b', text: 'Sim: o arquivo foi apagado.', porque: 'Apagado da versão de hoje. O commit de ontem continua na história, com a chave dentro.' },
        { id: 'c', text: 'Sim, se ninguém viu ontem.', porque: 'A história fica para sempre. Quem clonar o repositório amanhã vê o commit de ontem.' },
        { id: 'd', text: 'Só se o .gitignore tiver o .env.', porque: 'O .gitignore só esconde o que ainda não entrou. O que entrou continua na história.' },
      ]},
      explanation: 'Segredo que entrou num commit vazou. O certo é trocar o segredo.',
    },
    {
      id: 'BE6-M5-Q3', type: 'multiple_choice',
      prompt: 'O que faz a linha .env no .gitignore?',
      data: { options: [
        { id: 'a', text: 'O git status deixa de mostrar o .env.', correct: true },
        { id: 'b', text: 'Apaga o .env da máquina.', porque: 'O arquivo continua na máquina, que é onde ele precisa estar. Só o Git deixa de vê-lo.' },
        { id: 'c', text: 'Criptografa a chave.', porque: 'O .gitignore não muda o arquivo. Ele só diz ao Git o que não versionar.' },
        { id: 'd', text: 'Tira o .env dos commits antigos.', porque: 'A história não muda. O .gitignore vale para o que ainda não entrou.' },
      ]},
      explanation: 'O .env fica na máquina e fora do repositório.',
    },
    {
      id: 'BE6-M5-Q4', type: 'scenario',
      prompt: 'Chega um DELETE /saidas/2 sem o cabeçalho Authorization. O que a API faz?',
      data: { scenarios: [
        { id: 'a', text: 'Responde 401 e não apaga nada.', correct: true },
        { id: 'b', text: 'Apaga, porque a saída existe.', porque: 'Existir não basta. Apagar pede a chave, e o pedido veio sem.' },
        { id: 'c', text: 'Responde 404.', porque: 'A saída existe. O que falta é a chave, e isso é 401.' },
        { id: 'd', text: 'Responde 400.', porque: '400 é dado errado. Faltar a chave é 401: quem pediu não se identificou.' },
      ]},
      explanation: 'As rotas que mudam o banco pedem a chave; sem ela, 401.',
    },
    {
      id: 'BE6-M5-Q5', type: 'scenario',
      prompt: 'O fluxo roda sem o token no ambiente. O que ele deve fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Parar e dizer que falta o token.', correct: true },
        { id: 'b', text: 'Pedir à associação sem token, e ver o que vem.', porque: 'Vem um 401, e o fluxo cai com um erro de rede que não diz o que fazer.' },
        { id: 'c', text: 'Usar um token escrito no código.', porque: 'É o segredo dentro do repositório, que o requisito 4.1 proíbe.' },
        { id: 'd', text: 'Gerar um relatório vazio.', porque: 'O relatório vazio parece certo e não é. Melhor parar e explicar.' },
      ]},
      explanation: 'Sem token, o fluxo para e explica, em vez de cair.',
    },
  ],

  /* ── Módulo 6 — A falha de fora ── */
  'm6-teoria': [
    {
      id: 'BE6-M6-Q1', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre a associação fora do ar e a falta de internet?',
      data: { options: [
        { id: 'a', text: 'Fora do ar responde 503; sem internet não responde.', correct: true },
        { id: 'b', text: 'Nenhuma: as duas dão 503.', porque: 'Sem internet não chega resposta nenhuma, nem 503. O pedido termina com erro de rede.' },
        { id: 'c', text: 'Sem internet responde 404.', porque: '404 é que a página não existe. Sem internet, nada responde.' },
        { id: 'd', text: 'Fora do ar apaga o banco.', porque: 'A associação não mexe no banco do clube. Ela só não responde direito.' },
      ]},
      explanation: 'São duas falhas, e tratar uma não trata a outra.',
    },
    {
      id: 'BE6-M6-Q2', type: 'scenario',
      prompt: 'O fluxo em Python trata o HTTPError. No acampamento, sem internet, ele cai. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Sem internet o erro é outro.', correct: true },
        { id: 'b', text: 'O HTTPError só vale com internet ruim.', porque: 'O HTTPError é a resposta de erro. Sem internet não há resposta, e o erro é o URLError.' },
        { id: 'c', text: 'Porque o banco estava cheio.', porque: 'O banco nem foi tocado. O fluxo caiu no pedido à associação.' },
        { id: 'd', text: 'Porque faltou o token.', porque: 'Sem token a associação responderia 401. Aqui nada respondeu.' },
      ]},
      explanation: 'Tratar o 503 não trata a falta de rede: é preciso tratar os dois.',
    },
    {
      id: 'BE6-M6-Q3', type: 'scenario',
      prompt: 'A BrasilAPI caiu. O que a API das saídas faz quando alguém cria uma saída?',
      data: { scenarios: [
        { id: 'a', text: 'Cria a saída, sem a informação do feriado.', correct: true },
        { id: 'b', text: 'Recusa a saída até a BrasilAPI voltar.', porque: 'A saída não depende do feriado para existir. Recusar transforma a falha dos outros numa falha do clube.' },
        { id: 'c', text: 'Para o servidor inteiro.', porque: 'É o que o requisito 4.3 pede para não acontecer.' },
        { id: 'd', text: 'Inventa que não é feriado.', porque: 'Inventar é mentir. Melhor deixar a informação de fora e registrar a falha.' },
      ]},
      explanation: 'A falha de fora não derruba o que não depende dela.',
    },
    {
      id: 'BE6-M6-Q4', type: 'multiple_choice',
      prompt: 'Por que o log mora num arquivo, e não só no terminal?',
      data: { options: [
        { id: 'a', text: 'O terminal some quando o servidor para.', correct: true },
        { id: 'b', text: 'Porque o terminal não aceita texto longo.', porque: 'Aceita. O problema é que ele some, e o arquivo fica.' },
        { id: 'c', text: 'Para o log ir para o repositório.', porque: 'O log é de cada máquina, e fica no .gitignore.' },
        { id: 'd', text: 'Porque o arquivo é mais rápido.', porque: 'Não é velocidade. É poder consultar amanhã o que aconteceu hoje.' },
      ]},
      explanation: 'O requisito 4.2 pede um log consultável.',
    },
    {
      id: 'BE6-M6-Q5', type: 'scenario',
      prompt: 'O fluxo apaga o banco e depois coleta. Hoje a associação caiu. Como ficou o relatório?',
      data: { scenarios: [
        { id: 'a', text: 'Vazio, porque o banco foi apagado antes.', correct: true },
        { id: 'b', text: 'Igual ao de ontem.', porque: 'Seria, se o banco não tivesse sido apagado antes da coleta que falhou.' },
        { id: 'c', text: 'Com as inscrições de hoje.', porque: 'Não houve coleta hoje: a associação caiu.' },
        { id: 'd', text: 'Com as de ontem em dobro.', porque: 'O banco foi apagado, e nada entrou depois.' },
      ]},
      explanation: 'Coletar primeiro, e só trocar o banco quando a coleta deu certo.',
    },
  ],

  /* ── Módulo 7 — Os testes ── */
  'm7-teoria': [
    {
      id: 'BE6-M7-Q1', type: 'multiple_choice',
      prompt: 'O que um teste automatizado faz?',
      data: { options: [
        { id: 'a', text: 'Chama o código e confere a saída.', correct: true },
        { id: 'b', text: 'Corrige o código sozinho.', porque: 'O teste só avisa. Quem corrige é quem programa.' },
        { id: 'c', text: 'Roda o projeto para o examinador.', porque: 'O teste roda partes do projeto e confere. A demonstração é outra coisa.' },
        { id: 'd', text: 'Mede quanto tempo o projeto leva.', porque: 'Isso é medir desempenho. O teste confere se a resposta está certa.' },
      ]},
      explanation: 'Entrada conhecida, saída esperada, e a conferência.',
    },
    {
      id: 'BE6-M7-Q2', type: 'scenario',
      prompt: 'O teste copiou a função de validar para dentro do arquivo de teste. Mudaram a função no projeto, e o teste continuou passando. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'O teste confere a cópia, e não o projeto.', correct: true },
        { id: 'b', text: 'A mudança estava certa.', porque: 'Pode ter estado ou não: o teste nem olhou para ela. Ele confere a cópia.' },
        { id: 'c', text: 'O teste é muito bom.', porque: 'Um teste que não vê a mudança não protege nada.' },
        { id: 'd', text: 'Faltou rodar com internet.', porque: 'A internet não muda nada aqui. O teste não importa o código do projeto.' },
      ]},
      explanation: 'O teste importa a função do projeto, e é ela que ele confere.',
    },
    {
      id: 'BE6-M7-Q3', type: 'multiple_choice',
      prompt: 'Por que os testes do fluxo testam o tratamento, e não a coleta de verdade?',
      data: { options: [
        { id: 'a', text: 'Para não depender da internet.', correct: true },
        { id: 'b', text: 'Porque a coleta não tem erro.', porque: 'Pode ter. Mas o teste que chama a associação falha quando ela cai, sem o código ter mudado.' },
        { id: 'c', text: 'Porque o tratamento é mais curto.', porque: 'O tamanho não decide. O tratamento não precisa da rede, e por isso o teste é confiável.' },
        { id: 'd', text: 'Porque a associação proíbe testes.', porque: 'Não proíbe. O problema é o teste passar ou falhar conforme a rede, e não o código.' },
      ]},
      explanation: 'O teste que precisa da rede falha quando a rede falta.',
    },
    {
      id: 'BE6-M7-Q4', type: 'multiple_choice',
      prompt: 'Qual destes conta como um dos três testes do requisito 4.4?',
      data: { options: [
        { id: 'a', text: 'Conferir que a data 2026-02-30 é recusada.', correct: true },
        { id: 'b', text: 'assert True, para garantir um teste a mais.', porque: 'Passa sem conferir nada. Conta no número e não protege coisa nenhuma.' },
        { id: 'c', text: 'Rodar o servidor e olhar se abriu.', porque: 'Olhar é verificar à mão. O teste automatizado confere sozinho.' },
        { id: 'd', text: 'Um teste que falha, para mostrar o erro.', porque: 'O requisito pede três que passem.' },
      ]},
      explanation: 'Um teste confere uma coisa de verdade, com um comando só.',
    },
    {
      id: 'BE6-M7-Q5', type: 'matching',
      prompt: 'Ligue cada linguagem ao comando que roda os testes.',
      data: { pairs: [
        { left: 'Node', right: 'npm test' },
        { left: 'C#', right: 'dotnet test' },
        { left: 'Java com Maven', right: 'mvn test' },
        { left: 'Python', right: 'python -m unittest' },
      ]},
      explanation: 'Cada linguagem tem o seu, e o README diz qual.',
    },
  ],

  /* ── Módulo 8 — Versões e README ── */
  'm8-teoria': [
    {
      id: 'BE6-M8-Q1', type: 'scenario',
      prompt: 'Há cinco mudanças sem commit, em cinco arquivos, e o histórico tem quinze commits. Davi faz git add . e um commit. Quantos commits ficam?',
      data: { scenarios: [
        { id: 'a', text: 'Dezesseis.', correct: true },
        { id: 'b', text: 'Vinte.', porque: 'Seriam vinte com um commit por mudança. O git add . juntou as cinco num só.' },
        { id: 'c', text: 'Quinze.', porque: 'O commit novo conta. São dezesseis.' },
        { id: 'd', text: 'Vinte e um.', porque: 'Um commit só entrou. São dezesseis.' },
      ]},
      explanation: 'Um assunto por commit chega aos vinte; o git add . junta cinco assuntos num.',
    },
    {
      id: 'BE6-M8-Q2', type: 'multiple_choice',
      prompt: 'Qual destas mensagens de commit diz o que mudou?',
      data: { options: [
        { id: 'a', text: 'Recusa a data que não existe', correct: true },
        { id: 'b', text: 'ajustes', porque: 'Daqui a um mês ninguém sabe o que foi ajustado.' },
        { id: 'c', text: 'wip', porque: 'Diz que o trabalho está em andamento, e não o que mudou.' },
        { id: 'd', text: 'mudanças', porque: 'Todo commit é uma mudança. A mensagem diz qual.' },
      ]},
      explanation: 'A mensagem diz o que o commit fez.',
    },
    {
      id: 'BE6-M8-Q3', type: 'scenario',
      prompt: 'O README diz "rode o projeto" e mais nada. Ana, num computador limpo, tenta. Onde ela trava?',
      data: { scenarios: [
        { id: 'a', text: 'Não sabe o que instalar nem que comando usar.', correct: true },
        { id: 'b', text: 'Em lugar nenhum: o README existe.', porque: 'Existir não basta. Ele precisa dizer o que instalar, o que pôr no ambiente e o comando.' },
        { id: 'c', text: 'Só no banco.', porque: 'Antes do banco ela já trava: nem as dependências foram instaladas.' },
        { id: 'd', text: 'Só nos testes.', porque: 'Ela nem chegou a subir o projeto.' },
      ]},
      explanation: 'O requisito 6 pede que outra pessoa rode o projeto do zero.',
    },
    {
      id: 'BE6-M8-Q4', type: 'multiple_choice',
      prompt: 'Como o README fala da variável de ambiente da chave?',
      data: { options: [
        { id: 'a', text: 'Diz o nome e para que serve, sem o valor.', correct: true },
        { id: 'b', text: 'Escreve o valor, para ninguém errar.', porque: 'O README vai para o repositório: o valor escrito ali é o segredo vazado.' },
        { id: 'c', text: 'Não fala: é segredo.', porque: 'Sem o nome, quem roda do zero não sabe o que pôr no ambiente.' },
        { id: 'd', text: 'Manda pedir no grupo do clube.', porque: 'O README precisa dizer o nome da variável e onde pôr o valor.' },
      ]},
      explanation: 'O nome sim, o valor nunca.',
    },
    {
      id: 'BE6-M8-Q5', type: 'multiple_choice',
      prompt: 'Num fluxo de dados, o que o README descreve no lugar das rotas?',
      data: { options: [
        { id: 'a', text: 'Cada etapa do fluxo.', correct: true },
        { id: 'b', text: 'Nada: fluxo não tem rotas.', porque: 'Não tem rotas, mas tem etapas, e o requisito 6 pede cada uma.' },
        { id: 'c', text: 'O código inteiro, colado.', porque: 'O código já está no repositório. O README explica o que cada etapa faz.' },
        { id: 'd', text: 'A lista de commits.', porque: 'O git log mostra isso. O README explica o projeto.' },
      ]},
      explanation: 'A coleta, o tratamento, o banco e o relatório, uma linha cada.',
    },
  ],

  /* ── Módulo 9 — A apresentação ── */
  'm9-teoria': [
    {
      id: 'BE6-M9-Q1', type: 'multiple_choice',
      prompt: 'Qual parte da apresentação leva a maior fatia dos quinze minutos?',
      data: { options: [
        { id: 'a', text: 'O projeto funcionando.', correct: true },
        { id: 'b', text: 'A falha provocada.', porque: 'A falha só ensina depois de se ver o que ela interrompe.' },
        { id: 'c', text: 'As perguntas.', porque: 'As perguntas vêm no fim. O centro é o projeto rodando.' },
        { id: 'd', text: 'O problema.', porque: 'O problema abre a apresentação, e cabe em dois minutos.' },
      ]},
      explanation: 'O projeto funcionando é o centro do roteiro.',
    },
    {
      id: 'BE6-M9-Q2', type: 'scenario',
      prompt: 'Para provocar a falha, Lucas planeja desligar o servidor. O que falta nesse plano?',
      data: { scenarios: [
        { id: 'a', text: 'Uma reação para explicar.', correct: true },
        { id: 'b', text: 'Nada: desligar é uma falha.', porque: 'É, mas o sistema não reage: ele só some, e não há tratamento para mostrar.' },
        { id: 'c', text: 'Desligar também o banco.', porque: 'Continuaria sem reação nenhuma para explicar.' },
        { id: 'd', text: 'Gravar um vídeo antes.', porque: 'O vídeo não é provocado durante a demonstração.' },
      ]},
      explanation: 'A falha provocada é uma que o sistema trata: a de fora, ou o dado errado.',
    },
    {
      id: 'BE6-M9-Q3', type: 'multiple_choice',
      prompt: 'O que a explicação da reação precisa dizer?',
      data: { options: [
        { id: 'a', text: 'O que se viu e o que ficou no log.', correct: true },
        { id: 'b', text: 'Que deu erro.', porque: 'Todo mundo viu que deu erro. A explicação diz como o sistema reagiu a ele.' },
        { id: 'c', text: 'Quem é culpado pela falha.', porque: 'A falha foi provocada de propósito. O que importa é a reação.' },
        { id: 'd', text: 'Quanto tempo a falha durou.', porque: 'O tempo está no log, mas a explicação é o que quem usava viu e onde ficou registrado.' },
      ]},
      explanation: 'O código ou a mensagem que apareceu, e a linha no log com a hora.',
    },
    {
      id: 'BE6-M9-Q4', type: 'multiple_choice',
      prompt: 'Por que abrir o arquivo de log na frente do examinador?',
      data: { options: [
        { id: 'a', text: 'É a prova de que ele é consultável.', correct: true },
        { id: 'b', text: 'Para encher o tempo.', porque: 'Os quinze minutos são curtos. O log aberto prova o requisito 4.2.' },
        { id: 'c', text: 'Porque o terminal não funciona.', porque: 'O terminal funciona, mas some. O arquivo é o que fica.' },
        { id: 'd', text: 'Para mostrar a chave da API.', porque: 'O log não deve ter a chave. Ele mostra o que aconteceu.' },
      ]},
      explanation: 'O log consultável se prova consultando.',
    },
    {
      id: 'BE6-M9-Q5', type: 'scenario',
      prompt: 'O roteiro soma dezoito minutos. O que fazer?',
      data: { scenarios: [
        { id: 'a', text: 'Cortar até caber em quinze.', correct: true },
        { id: 'b', text: 'Falar mais rápido.', porque: 'O examinador não acompanha, e a falha provocada passa sem ser entendida.' },
        { id: 'c', text: 'Tirar a falha provocada.', porque: 'A falha é obrigatória. Corta-se de outra parte.' },
        { id: 'd', text: 'Pedir mais tempo ao examinador.', porque: 'O requisito dá até quinze minutos.' },
      ]},
      explanation: 'Ensaiar com relógio revela o que cortar.',
    },
  ],
};
