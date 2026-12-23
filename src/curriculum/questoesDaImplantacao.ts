import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-IE003 Projeto de Implantação.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico é quase sempre um sintoma do
 * serviço no ar — o site sem cadeado, a senha que não entra, o push que não
 * publica — e a pergunta é onde ele nasceu.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DA_IMPLANTACAO: Record<string, Question[]> = {
  /* ── Módulo 1 — O plano ── */
  'm1-teoria': [
    {
      id: 'IE3-M1-Q1', type: 'multiple_choice',
      prompt: 'Por que o plano de implantação é aprovado antes de existir servidor?',
      data: { options: [
        { id: 'a', text: 'Mudar no papel custa menos que refazer o servidor.', correct: true },
        { id: 'b', text: 'O provedor só aluga servidor para quem mostra o plano aprovado.', porque: 'O provedor aluga para qualquer um. A aprovação é do examinador, e o motivo é o custo de mudar depois.' },
        { id: 'c', text: 'Sem plano, o docker compose não sobe.', porque: 'O compose não lê plano nenhum. O plano decide como ele vai ser escrito.' },
        { id: 'd', text: 'O plano substitui o manual de operação.', porque: 'São coisas diferentes: o plano decide antes, o manual ensina a operar depois.' },
      ]},
      explanation: 'Uma decisão errada no papel se conserta com uma frase. No servidor, às vezes só refazendo tudo.',
    },
    {
      id: 'IE3-M1-Q2', type: 'scenario',
      prompt: 'O plano da Bia põe o banco no mesmo contêiner do aplicativo, para ter um contêiner só. O que acontece na primeira atualização?',
      data: { scenarios: [
        { id: 'a', text: 'O banco é recriado junto, e os dados se perdem.', correct: true },
        { id: 'b', text: 'Nada: o contêiner guarda os dados de uma versão para a outra.', porque: 'A atualização recria o contêiner do aplicativo, e o que estava escrito nele vai embora.' },
        { id: 'c', text: 'O compose separa os dois sozinho.', porque: 'O compose sobe o que está escrito. Ele não decide onde o banco deveria estar.' },
        { id: 'd', text: 'O aplicativo fica mais rápido, sem efeito nos dados.', porque: 'O efeito é nos dados: eles moram num contêiner que é jogado fora a cada versão.' },
      ]},
      explanation: 'O banco fica num contêiner próprio, com um volume para os dados, e sobrevive às versões do aplicativo.',
    },
    {
      id: 'IE3-M1-Q3', type: 'multiple_choice',
      prompt: 'Por que o endereço do serviço é um nome do domínio, e não o IP do servidor?',
      data: { options: [
        { id: 'a', text: 'O IP muda quando o servidor é refeito.', correct: true },
        { id: 'b', text: 'Porque o IP é segredo e não pode aparecer.', porque: 'O IP é público: qualquer um que resolve o nome o vê. O problema é que ele muda.' },
        { id: 'c', text: 'Porque o navegador não abre endereço por número.', porque: 'Abre, sim. Mas certificado nenhum é emitido para ele, e ele muda com o servidor.' },
        { id: 'd', text: 'Porque o nome deixa o site mais rápido.', porque: 'O nome vira o mesmo IP antes da conexão. O ganho é ele ficar igual quando o servidor muda.' },
      ]},
      explanation: 'Refazer o servidor dá outro IP. Com um nome, basta mudar o registro, e todo mundo continua usando o mesmo endereço.',
    },
    {
      id: 'IE3-M1-Q4', type: 'scenario',
      prompt: 'O plano diz: cópia do banco toda noite, guardada no próprio servidor. O que o examinador responde?',
      data: { scenarios: [
        { id: 'a', text: 'Que a cópia some no mesmo dia que o servidor.', correct: true },
        { id: 'b', text: 'Que está bom, porque a cópia existe e é feita todo dia.', porque: 'A cópia existe enquanto o servidor existe. É justamente quando ele some que ela faz falta.' },
        { id: 'c', text: 'Que a cópia deveria ser semanal.', porque: 'A frequência não é o problema. O lugar é: ela precisa sair do servidor.' },
        { id: 'd', text: 'Que o volume do Docker já é a cópia.', porque: 'O volume também mora no servidor, e some com ele.' },
      ]},
      explanation: 'Uma cópia só protege do que acontece com o original se morar noutro lugar.',
    },
    {
      id: 'IE3-M1-Q5', type: 'multiple_choice',
      prompt: 'O que o plano diz quando conta para quem o serviço fica no ar?',
      data: { options: [
        { id: 'a', text: 'Quem usa, e o que muda para essas pessoas.', correct: true },
        { id: 'b', text: 'O nome do provedor e o preço mensal do servidor.', porque: 'Isso é onde ele roda. Para quem é outra pergunta: quem usa e o que ganha com isso.' },
        { id: 'c', text: 'A lista de senhas de cada conselheiro.', porque: 'Senha não entra no plano, e não responde para quem o serviço existe.' },
        { id: 'd', text: 'Os comandos que sobem os contêineres.', porque: 'Os comandos são do manual. O plano diz quem precisa do serviço.' },
      ]},
      explanation: 'Saber quem usa decide também o que fazer quando ele cai: quem fica sem, e por quanto tempo dá para esperar.',
    },
  ],

  /* ── Módulo 2 — O servidor ── */
  'm2-teoria': [
    {
      id: 'IE3-M2-Q1', type: 'multiple_choice',
      prompt: 'Que chave o painel do provedor pede ao criar o servidor?',
      data: { options: [
        { id: 'a', text: 'A pública, o arquivo terminado em .pub.', correct: true },
        { id: 'b', text: 'A privada, para o servidor reconhecer você.', porque: 'A privada nunca sai do seu computador. Quem a tem entra como você.' },
        { id: 'c', text: 'As duas, coladas uma depois da outra.', porque: 'Só a pública vai para o servidor. A privada fica em casa.' },
        { id: 'd', text: 'A senha do seu e-mail.', porque: 'O ssh com chave não usa senha de e-mail nenhum. O painel pede a chave pública.' },
      ]},
      explanation: 'O servidor guarda a pública e só deixa entrar quem prova ter a privada do par.',
    },
    {
      id: 'IE3-M2-Q2', type: 'scenario',
      prompt: 'Na primeira vez, o ssh pergunta se você confia na impressão do servidor. O que ele faz com o yes?',
      data: { scenarios: [
        { id: 'a', text: 'Guarda a impressão no known_hosts e confere nas próximas.', correct: true },
        { id: 'b', text: 'Desliga a verificação daquele servidor dali em diante, para sempre.', porque: 'É o contrário: a partir daí ele confere, e avisa se a impressão mudar.' },
        { id: 'c', text: 'Manda a sua chave privada para o servidor.', porque: 'A chave privada nunca vai. O yes guarda a impressão do servidor do seu lado.' },
        { id: 'd', text: 'Cria um usuário novo no servidor.', porque: 'O usuário já existe. O yes só diz que você confia naquela máquina.' },
      ]},
      explanation: 'Se um dia a impressão for outra, o ssh recusa e avisa: pode ser o servidor refeito, ou alguém no meio do caminho.',
    },
    {
      id: 'IE3-M2-Q3', type: 'multiple_choice',
      prompt: 'Por que o código chega ao servidor com git clone, e não com scp -r?',
      data: { options: [
        { id: 'a', text: 'Com o clone, o servidor sabe se atualizar.', correct: true },
        { id: 'b', text: 'O scp -r não copia pastas.', porque: 'O -r copia pastas, sim. O que fica de fora é o .git, e com ele o caminho para a próxima versão.' },
        { id: 'c', text: 'O clone também traz o .env que está no computador de casa.', porque: 'O .env não está no repositório, e por isso não vem no clone. Ele se escreve no servidor.' },
        { id: 'd', text: 'O scp não funciona com servidor alugado.', porque: 'Funciona. Só não leva a história, e o servidor fica sem git pull.' },
      ]},
      explanation: 'O clone traz a história e o vínculo com o GitHub: a próxima mudança chega com um git pull.',
    },
    {
      id: 'IE3-M2-Q4', type: 'scenario',
      prompt: 'O docker compose ps no servidor mostra os dois contêineres de pé, e o curl de casa não responde. Onde procurar?',
      data: { scenarios: [
        { id: 'a', text: 'Na porta que o aplicativo ouve e publica.', correct: true },
        { id: 'b', text: 'No banco, que deve estar sem nenhum material cadastrado.', porque: 'Banco sem dados ainda responde página. O curl nem chegar ao aplicativo é outra coisa.' },
        { id: 'c', text: 'Na chave do ssh, que deve ter vencido.', porque: 'O ssh já entrou, ou o compose ps não teria rodado. O que falha é chegar de fora à porta.' },
        { id: 'd', text: 'No GitHub, que deve estar fora do ar.', porque: 'O código já está no servidor. O curl não passa pelo GitHub.' },
      ]},
      explanation: 'De pé dentro do servidor não é no ar. O teste de fora mostra se a porta está publicada e se o programa ouve para fora.',
    },
    {
      id: 'IE3-M2-Q5', type: 'multiple_choice',
      prompt: 'Qual destes arquivos não chega ao servidor pelo git clone?',
      data: { options: [
        { id: 'a', text: 'O .env.', correct: true },
        { id: 'b', text: 'O compose.yaml.', porque: 'O compose.yaml está no repositório, e vem no clone.' },
        { id: 'c', text: 'O Dockerfile.', porque: 'O Dockerfile está no repositório: é ele que constrói a imagem no servidor.' },
        { id: 'd', text: 'O app.py.', porque: 'O código do aplicativo está no repositório, e é o que o clone traz.' },
      ]},
      explanation: 'O .env tem a senha e fica fora do repositório. No servidor, ele se escreve à mão, com uma senha só dele.',
    },
  ],

  /* ── Módulo 3 — As senhas ── */
  'm3-teoria': [
    {
      id: 'IE3-M3-Q1', type: 'multiple_choice',
      prompt: 'O .env foi parar num commit. O que o git rm --cached .env resolve?',
      data: { options: [
        { id: 'a', text: 'Tira o arquivo dos próximos commits.', correct: true },
        { id: 'b', text: 'Apaga a senha de todos os commits antigos.', porque: 'Os commits antigos continuam com o arquivo. Ele só deixa de entrar nos próximos.' },
        { id: 'c', text: 'Troca a senha do banco.', porque: 'O git não mexe no banco. Trocar a senha é outro passo, e é o que de fato conserta.' },
        { id: 'd', text: 'Apaga o .env do disco.', porque: 'O --cached tira o arquivo do acompanhamento e deixa o arquivo no disco.' },
      ]},
      explanation: 'A senha que entrou num commit está na história, e quem clonou antes a tem. O conserto de verdade é trocá-la.',
    },
    {
      id: 'IE3-M3-Q2', type: 'scenario',
      prompt: 'Rafa trocou a senha no .env do servidor e subiu de novo. Agora o aplicativo não entra no banco. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O banco guardou a senha antiga, de quando nasceu.', correct: true },
        { id: 'b', text: 'O .env precisa ser commitado no repositório para passar a valer.', porque: 'O .env não vai para o repositório. O compose o lê direto do disco do servidor.' },
        { id: 'c', text: 'A senha nova é curta demais para o Postgres.', porque: 'O Postgres aceitaria a senha. Ele só não a lê de novo com o volume já cheio.' },
        { id: 'd', text: 'O Caddy bloqueia senha nova por uma semana.', porque: 'O Caddy não sabe da senha do banco. O que está velho é o banco.' },
      ]},
      explanation: 'O Postgres lê a senha só ao criar o banco. Num volume que já tem banco, ela se troca com ALTER USER, e depois no .env.',
    },
    {
      id: 'IE3-M3-Q3', type: 'multiple_choice',
      prompt: 'O que vai no .env.example?',
      data: { options: [
        { id: 'a', text: 'Os nomes das variáveis, com valores falsos.', correct: true },
        { id: 'b', text: 'Uma cópia do .env de verdade.', porque: 'O exemplo vai para o repositório. Com a senha de verdade, ele seria o .env vazado com outro nome.' },
        { id: 'c', text: 'Os comandos que sobem o projeto, um em cada linha.', porque: 'Os comandos ficam no README e no manual. O exemplo diz que variáveis escrever.' },
        { id: 'd', text: 'A senha cifrada do banco.', porque: 'Senha cifrada continua sendo a senha. O exemplo traz só o nome da variável.' },
      ]},
      explanation: 'Quem clona sabe o que escrever no próprio .env, e ninguém descobre a senha de ninguém.',
    },
    {
      id: 'IE3-M3-Q4', type: 'scenario',
      prompt: 'Para a senha nova valer, alguém rodou docker compose down -v e subiu. O site voltou. O que se perdeu?',
      data: { scenarios: [
        { id: 'a', text: 'O material do almoxarifado inteiro.', correct: true },
        { id: 'b', text: 'Nada: o -v só desliga os avisos.', porque: 'O -v apaga os volumes, e o banco morava num deles.' },
        { id: 'c', text: 'Só o certificado do HTTPS.', porque: 'O certificado é do Caddy. O que o -v apagou foi o volume do banco.' },
        { id: 'd', text: 'O código do aplicativo.', porque: 'O código está no repositório e na imagem. O que sumiu foram os dados.' },
      ]},
      explanation: 'O banco nasceu de novo, com a senha nova e vazio. A senha se troca dentro do banco, sem apagar o volume.',
    },
    {
      id: 'IE3-M3-Q5', type: 'multiple_choice',
      prompt: 'A senha do banco vazou num commit antigo. Qual é o conserto?',
      data: { options: [
        { id: 'a', text: 'Trocar a senha.', correct: true },
        { id: 'b', text: 'Apagar o repositório e criar outro.', porque: 'Quem clonou antes continua com a senha. Ela só deixa de valer quando é trocada.' },
        { id: 'c', text: 'Pôr o .env no .gitignore.', porque: 'O .gitignore não tira o que já está num commit.' },
        { id: 'd', text: 'Deixar o repositório privado.', porque: 'Quem já tinha acesso continua tendo a senha, e o histórico continua com ela.' },
      ]},
      explanation: 'Uma senha que saiu não volta. O que se faz é ela deixar de abrir o banco.',
    },
  ],

  /* ── Módulo 4 — O nome e o cadeado ── */
  'm4-teoria': [
    {
      id: 'IE3-M4-Q1', type: 'multiple_choice',
      prompt: 'O que um registro A no painel do domínio diz?',
      data: { options: [
        { id: 'a', text: 'Que um nome é um endereço IP.', correct: true },
        { id: 'b', text: 'Que o site tem certificado.', porque: 'O certificado é emitido pelo Let\'s Encrypt. O registro só liga o nome ao endereço.' },
        { id: 'c', text: 'Que porta o aplicativo ouve.', porque: 'O registro A não sabe de porta. Ele diz para que endereço o nome leva.' },
        { id: 'd', text: 'Quem é o dono do servidor.', porque: 'O registro não diz dono nenhum. Ele aponta um nome para um IP.' },
      ]},
      explanation: 'almoxarifado.pioneiros.example é 203.0.113.10: é isso que o registro A escreve.',
    },
    {
      id: 'IE3-M4-Q2', type: 'scenario',
      prompt: 'O Caddy subiu e o site abre sem cadeado. O log diz que o desafio do Let\'s Encrypt falhou. O que conferir primeiro?',
      data: { scenarios: [
        { id: 'a', text: 'Se o nome aponta para o servidor.', correct: true },
        { id: 'b', text: 'Se a senha do banco está certa.', porque: 'O certificado não depende do banco. O Let\'s Encrypt confere o nome e a porta 80.' },
        { id: 'c', text: 'Se a esteira rodou depois do push.', porque: 'A esteira não emite certificado. Quem pede é o Caddy, e quem confere é o Let\'s Encrypt.' },
        { id: 'd', text: 'Se o .env.example está no repositório.', porque: 'O exemplo não entra no desafio. O que entra é o nome apontando e a porta 80 aberta.' },
      ]},
      explanation: 'Para emitir, o Let\'s Encrypt resolve o nome e bate na porta 80 do endereço. Sem o registro, ele não acha o servidor.',
    },
    {
      id: 'IE3-M4-Q3', type: 'multiple_choice',
      prompt: 'Por que o aplicativo publica a porta como 127.0.0.1:8000:8000 com o Caddy na frente?',
      data: { options: [
        { id: 'a', text: 'Para ninguém de fora chegar sem o HTTPS.', correct: true },
        { id: 'b', text: 'Para o aplicativo responder mais rápido a quem abre.', porque: 'A velocidade é a mesma. O 127.0.0.1 fecha a porta para fora.' },
        { id: 'c', text: 'Porque o Caddy só fala com esse número.', porque: 'O Caddy fala com qualquer endereço. O ponto é fechar a 8000 para quem está fora.' },
        { id: 'd', text: 'Para o banco poder se conectar.', porque: 'O banco nem usa essa porta: é o aplicativo que conecta nele, pela rede do compose.' },
      ]},
      explanation: 'Com 8000:8000, o almoxarifado continua aberto em HTTP puro, por baixo do site com cadeado.',
    },
    {
      id: 'IE3-M4-Q4', type: 'scenario',
      prompt: 'Toda vez que o Caddy é recriado ele pede outro certificado. Na sexta vez na semana, o site fica sem cadeado. O que faltou?',
      data: { scenarios: [
        { id: 'a', text: 'Um volume em /data para guardar o certificado.', correct: true },
        { id: 'b', text: 'Um registro A novo no domínio para cada certificado pedido.', porque: 'Um registro basta. O que faltou foi o certificado sobreviver ao contêiner.' },
        { id: 'c', text: 'Pagar o plano do Let\'s Encrypt.', porque: 'O Let\'s Encrypt é gratuito. O limite é de cinco por semana para o mesmo nome.' },
        { id: 'd', text: 'Abrir a porta 8000 para fora.', porque: 'Abrir a 8000 deixaria o aplicativo sem HTTPS. O certificado precisa de um lugar para morar.' },
      ]},
      explanation: 'Sem volume, o certificado mora no contêiner e some com ele. O Let\'s Encrypt recusa o sexto da semana.',
    },
    {
      id: 'IE3-M4-Q5', type: 'multiple_choice',
      prompt: 'O servidor foi refeito e ganhou outro IP. O que precisa mudar para o nome continuar funcionando?',
      data: { options: [
        { id: 'a', text: 'O registro A do domínio.', correct: true },
        { id: 'b', text: 'O nome do domínio.', porque: 'O nome fica igual, e é por isso que se usa um. O que muda é para onde ele aponta.' },
        { id: 'c', text: 'O Caddyfile.', porque: 'O Caddyfile diz o nome, e o nome não mudou.' },
        { id: 'd', text: 'O compose.yaml.', porque: 'O compose não sabe do IP público. Quem liga nome e IP é o registro.' },
      ]},
      explanation: 'O nome é o que todo mundo usa; o registro é o que acompanha o servidor.',
    },
  ],

  /* ── Módulo 5 — A esteira ── */
  'm5-teoria': [
    {
      id: 'IE3-M5-Q1', type: 'multiple_choice',
      prompt: 'Por que a esteira ganha uma chave só dela, e não a sua?',
      data: { options: [
        { id: 'a', text: 'Se vazar, apaga-se só a dela.', correct: true },
        { id: 'b', text: 'Porque a sua não funciona no GitHub.', porque: 'Funcionaria. Mas aí o vazamento dela seria o vazamento da sua.' },
        { id: 'c', text: 'Porque a da esteira não precisa de segredo.', porque: 'Precisa, sim: a privada dela vai num segredo do GitHub.' },
        { id: 'd', text: 'Para ela entrar sem o ssh.', porque: 'Ela entra pelo ssh, como você. A diferença é a chave.' },
      ]},
      explanation: 'Uma chave por quem entra: cada uma se apaga sozinha, sem levar as outras junto.',
    },
    {
      id: 'IE3-M5-Q2', type: 'scenario',
      prompt: 'O passo de publicar falha com o aviso de que a chave privada pode ser lida por outros, e o ssh a ignora. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Um chmod 600 no arquivo da chave.', correct: true },
        { id: 'b', text: 'Escrever a chave no compose.yaml.', porque: 'A chave não vai em arquivo do repositório. Ela vem do segredo e precisa estar fechada no runner.' },
        { id: 'c', text: 'Trocar a chave pública no servidor.', porque: 'A pública está certa. O ssh nem chega a usar a privada, porque ela está aberta demais.' },
        { id: 'd', text: 'Um needs no passo de publicar.', porque: 'O needs decide a ordem dos trabalhos. O aviso é sobre a permissão do arquivo.' },
      ]},
      explanation: 'O ssh recusa usar a chave privada que outros usuários poderiam ler. O chmod 600 a fecha.',
    },
    {
      id: 'IE3-M5-Q3', type: 'multiple_choice',
      prompt: 'O que o needs: verificar faz no trabalho de publicar?',
      data: { options: [
        { id: 'a', text: 'Faz ele esperar, e pular se a verificação falhar.', correct: true },
        { id: 'b', text: 'Faz ele rodar ao mesmo tempo que a verificação, lado a lado.', porque: 'Sem o needs é que os dois correm juntos. Com ele, publicar espera.' },
        { id: 'c', text: 'Faz ele verificar o código de novo.', porque: 'Ele não verifica nada: depende de quem verificou.' },
        { id: 'd', text: 'Faz ele rodar só se alguém aprovar.', porque: 'Não há aprovação de pessoa. O que decide é a verificação ter passado.' },
      ]},
      explanation: 'Com o needs, o código quebrado não chega ao servidor: a publicação é pulada, e o que está no ar continua o que funcionava.',
    },
    {
      id: 'IE3-M5-Q4', type: 'scenario',
      prompt: 'No log da execução, onde estaria a chave aparecem três asteriscos. O que isso quer dizer?',
      data: { scenarios: [
        { id: 'a', text: 'O GitHub escondeu o valor do segredo no log.', correct: true },
        { id: 'b', text: 'O segredo está vazio.', porque: 'Vazio não seria escondido. O GitHub troca o valor por asteriscos onde ele aparecer.' },
        { id: 'c', text: 'A chave está errada.', porque: 'Os asteriscos aparecem com a chave certa também. Eles só escondem o valor.' },
        { id: 'd', text: 'O passo foi pulado.', porque: 'O passo rodou, ou não haveria linha. O valor foi só escondido.' },
      ]},
      explanation: 'O log de uma execução é lido por muita gente. O segredo aparece como três asteriscos, e nunca o valor.',
    },
    {
      id: 'IE3-M5-Q5', type: 'multiple_choice',
      prompt: 'Depois que a esteira funciona, como uma mudança chega ao servidor?',
      data: { options: [
        { id: 'a', text: 'Com um push no main.', correct: true },
        { id: 'b', text: 'Entrando no servidor e editando o arquivo.', porque: 'É o que a esteira existe para dispensar, e o próximo push desfaria a edição.' },
        { id: 'c', text: 'Mandando o arquivo por scp.', porque: 'O scp passa por fora da verificação, e o main não fica sabendo da mudança.' },
        { id: 'd', text: 'Recriando o servidor.', porque: 'Recriar é para quando ele some. A mudança de todo dia vai pelo push.' },
      ]},
      explanation: 'O push no main é a publicação: a esteira verifica, entra no servidor, puxa e sobe.',
    },
  ],

  /* ── Módulo 6 — O erro de produção ── */
  'm6-teoria': [
    {
      id: 'IE3-M6-Q1', type: 'multiple_choice',
      prompt: 'Onde se lê o que o aplicativo escreveu quando deu erro no servidor?',
      data: { options: [
        { id: 'a', text: 'No docker compose logs.', correct: true },
        { id: 'b', text: 'Na página que o visitante recebeu.', porque: 'O visitante recebe pouco ou nada. O porquê fica no log.' },
        { id: 'c', text: 'No histórico do git.', porque: 'O git guarda o código, e não o que o programa fez rodando.' },
        { id: 'd', text: 'No painel do domínio.', porque: 'O domínio só liga o nome ao endereço. O que o programa escreve vai para o log do contêiner.' },
      ]},
      explanation: 'O log guarda o traceback, com o erro e a linha do código.',
    },
    {
      id: 'IE3-M6-Q2', type: 'scenario',
      prompt: 'Alguém cadastrou um material com quantidade 7891000315507 e recebeu uma resposta vazia. O log diz integer out of range. O que aconteceu?',
      data: { scenarios: [
        { id: 'a', text: 'O número não cabe na coluna, e o banco recusou.', correct: true },
        { id: 'b', text: 'O banco estava fora do ar justamente naquele momento.', porque: 'Fora do ar o erro seria de conexão. Este diz que o número não cabe.' },
        { id: 'c', text: 'O aplicativo recusou o número por ser grande.', porque: 'O aplicativo só conferia se eram dígitos, e eram. Quem recusou foi o banco.' },
        { id: 'd', text: 'O certificado do site venceu.', porque: 'Certificado vencido não chega ao banco. O erro é o número grande demais.' },
      ]},
      explanation: 'Um código de barras lido no campo errado é feito de dígitos, e passa pela conferência. A coluna integer vai até dois bilhões e pouco.',
    },
    {
      id: 'IE3-M6-Q3', type: 'multiple_choice',
      prompt: 'Qual é o conserto do código de barras na quantidade?',
      data: { options: [
        { id: 'a', text: 'Recusar a quantidade grande antes do banco.', correct: true },
        { id: 'b', text: 'Aumentar a coluna para caber qualquer número.', porque: 'Caberia, e o almoxarifado passaria a ter sete trilhões de lonas sem ninguém avisar.' },
        { id: 'c', text: 'Apagar o log para ele não encher.', porque: 'O log é a única pista do erro. O problema continua.' },
        { id: 'd', text: 'Reiniciar o aplicativo toda noite.', porque: 'O erro volta no próximo código de barras. Reiniciar não muda o que o programa aceita.' },
      ]},
      explanation: 'A quantidade de material não passa de alguns milhares. O aplicativo recusa e diz a quem digitou o que está errado.',
    },
    {
      id: 'IE3-M6-Q4', type: 'scenario',
      prompt: 'Davi consertou o erro editando o app.py direto no servidor. No dia seguinte, depois de um push, o erro voltou. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A esteira trouxe o código do main, sem o conserto.', correct: true },
        { id: 'b', text: 'O servidor desfaz sozinho as edições feitas à mão, à meia-noite.', porque: 'Nada desfaz sozinho. O push trouxe a versão do main, que não tinha o conserto.' },
        { id: 'c', text: 'O conserto estava errado.', porque: 'O conserto funcionava enquanto estava lá. Ele foi apagado pela publicação.' },
        { id: 'd', text: 'O banco guardou a versão antiga do código.', porque: 'O banco guarda dados, e não código. Quem trouxe a versão antiga foi o git pull.' },
      ]},
      explanation: 'O conserto vai pelo caminho de sempre: em casa, commit, push, e a esteira publica.',
    },
    {
      id: 'IE3-M6-Q5', type: 'multiple_choice',
      prompt: 'O que torna um erro um erro de produção?',
      data: { options: [
        { id: 'a', text: 'Ele aparece com o uso de verdade.', correct: true },
        { id: 'b', text: 'Ele derruba o servidor inteiro.', porque: 'A maioria não derruba nada: um pedido falha e o resto segue.' },
        { id: 'c', text: 'Ele aparece só no computador de casa.', porque: 'É o contrário: em casa ele nunca apareceu.' },
        { id: 'd', text: 'Ele vem do provedor do servidor.', porque: 'Quase sempre vem do programa, encontrando um dado que ninguém testou.' },
      ]},
      explanation: 'O código de barras na quantidade é o tipo de dado que ninguém digitaria em casa testando.',
    },
  ],

  /* ── Módulo 7 — A cópia ── */
  'm7-teoria': [
    {
      id: 'IE3-M7-Q1', type: 'multiple_choice',
      prompt: 'Por que o volume do banco não basta como cópia?',
      data: { options: [
        { id: 'a', text: 'Ele some junto com o servidor.', correct: true },
        { id: 'b', text: 'Ele só guarda os dados por uma semana.', porque: 'O volume guarda enquanto existir. O problema é onde ele mora.' },
        { id: 'c', text: 'Ele não guarda os dados do Postgres.', porque: 'Guarda, sim: é onde o banco escreve. Mas mora no servidor.' },
        { id: 'd', text: 'Ele apaga os dados a cada push.', porque: 'O push recria o aplicativo, e o volume do banco fica. Ele só não sobrevive ao servidor.' },
      ]},
      explanation: 'A cópia é um arquivo que sai do servidor. O volume é o original.',
    },
    {
      id: 'IE3-M7-Q2', type: 'scenario',
      prompt: 'O script de cópia funciona no terminal. No crontab, a linha com date +%F no nome do arquivo não faz nada certo. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'No crontab, o % corta a linha.', correct: true },
        { id: 'b', text: 'O cron não tem o comando date.', porque: 'O date existe para o cron. O que estraga é o % dentro da linha do crontab.' },
        { id: 'c', text: 'O cron só roda aos domingos.', porque: 'O cron roda quando a linha manda. O defeito é o caractere %.' },
        { id: 'd', text: 'O pg_dump não aceita nome com data.', porque: 'Aceita qualquer nome. O crontab é que entende o % de outro jeito.' },
      ]},
      explanation: 'No crontab, o % vira quebra de linha. Por isso a data fica dentro do script, e a linha do cron só chama o script.',
    },
    {
      id: 'IE3-M7-Q3', type: 'multiple_choice',
      prompt: 'O que a linha 5 3 * * * do crontab marca?',
      data: { options: [
        { id: 'a', text: 'Todo dia, às três e cinco da manhã.', correct: true },
        { id: 'b', text: 'Todo dia, às cinco e três da manhã.', porque: 'O primeiro número é o minuto, e o segundo é a hora.' },
        { id: 'c', text: 'Dia 5 de março, uma vez por ano.', porque: 'Dia e mês são o terceiro e o quarto campos, e ali estão asteriscos.' },
        { id: 'd', text: 'A cada cinco minutos, três vezes.', porque: 'Isso seria escrito com uma barra. Os números soltos são minuto e hora.' },
      ]},
      explanation: 'Minuto, hora, dia do mês, mês e dia da semana. Asterisco é todos.',
    },
    {
      id: 'IE3-M7-Q4', type: 'scenario',
      prompt: 'Rodar o backup.sh à mão funciona. O cron roda a linha e nada aparece. O log do cron diz que o script não foi achado. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Chamar o script pelo caminho inteiro.', correct: true },
        { id: 'b', text: 'Rodar o crontab como root.', porque: 'O usuário não é o problema. O cron só não sabe em que pasta procurar.' },
        { id: 'c', text: 'Pôr o script no .gitignore.', porque: 'O .gitignore não muda onde o cron procura. O script precisa do caminho inteiro.' },
        { id: 'd', text: 'Trocar o pg_dump pelo psql.', porque: 'O cron nem chegou ao pg_dump. Ele não achou o script.' },
      ]},
      explanation: 'O cron roda com um PATH curto. O script se chama por /home/deploy/almoxarifado/backup.sh.',
    },
    {
      id: 'IE3-M7-Q5', type: 'multiple_choice',
      prompt: 'Como se sabe que uma cópia de segurança vale?',
      data: { options: [
        { id: 'a', text: 'Devolvendo-a num banco vazio.', correct: true },
        { id: 'b', text: 'Vendo que o arquivo tem a data de hoje.', porque: 'A data diz que o script rodou. Só restaurar mostra que o que saiu serve.' },
        { id: 'c', text: 'Vendo que o arquivo não está vazio.', porque: 'Um arquivo cheio de erro também não está vazio. Restaurar é o teste.' },
        { id: 'd', text: 'Abrindo-a no navegador.', porque: 'A cópia é um roteiro de SQL. Ela se confere pelo psql, num banco vazio.' },
      ]},
      explanation: 'Uma cópia que nunca foi restaurada é uma promessa. Devolvê-la de vez em quando é o que a confere.',
    },
  ],

  /* ── Módulo 8 — A recuperação ── */
  'm8-teoria': [
    {
      id: 'IE3-M8-Q1', type: 'multiple_choice',
      prompt: 'Para quem o OPERACAO.md é escrito?',
      data: { options: [
        { id: 'a', text: 'Para quem nunca entrou no servidor.', correct: true },
        { id: 'b', text: 'Para o examinador conferir a nota.', porque: 'O examinador o lê, mas o manual existe para quem vai operar sem ter feito.' },
        { id: 'c', text: 'Para o provedor do servidor.', porque: 'O provedor não lê o seu repositório. O manual é para quem cuida do serviço.' },
        { id: 'd', text: 'Só para quem escreveu o projeto.', porque: 'Quem escreveu tem a memória. O manual serve quando essa pessoa não está.' },
      ]},
      explanation: 'A próxima diretoria, ou você daqui a um ano: cada passo é um comando que se copia.',
    },
    {
      id: 'IE3-M8-Q2', type: 'scenario',
      prompt: 'Na restauração, Bia subiu os contêineres antes de escrever o .env. O que acontece com o banco?',
      data: { scenarios: [
        { id: 'a', text: 'Ele nasce com a senha vazia.', correct: true },
        { id: 'b', text: 'Ele espera o .env aparecer.', porque: 'O compose não espera arquivo. Sem a variável, o banco nasce com a senha vazia.' },
        { id: 'c', text: 'Ele usa a senha antiga, do servidor destruído.', porque: 'O servidor novo não tem nada do antigo. A senha vem do .env, que ainda não existia.' },
        { id: 'd', text: 'Nada: o .env só vale para o aplicativo.', porque: 'O banco também lê a senha dali, e só na primeira vez.' },
      ]},
      explanation: 'O .env vem antes de subir. Depois que o banco nasce, a senha dele não muda pelo .env.',
    },
    {
      id: 'IE3-M8-Q3', type: 'multiple_choice',
      prompt: 'Por que o exercício de recuperação se faz sem o histórico de comandos?',
      data: { options: [
        { id: 'a', text: 'Para provar que o manual basta.', correct: true },
        { id: 'b', text: 'Para ficar mais difícil e valer mais nota.', porque: 'Não é dificuldade pela dificuldade: é conferir que o manual traz tudo.' },
        { id: 'c', text: 'Porque o histórico some com o servidor.', porque: 'O histórico de casa continuaria lá. O exercício o deixa de fora para testar o manual.' },
        { id: 'd', text: 'Porque o histórico guarda senhas.', porque: 'Pode guardar, mas o motivo do requisito é outro: o manual tem de bastar.' },
      ]},
      explanation: 'O histórico é a memória de quem fez. O manual é o que sobra quando essa pessoa não está.',
    },
    {
      id: 'IE3-M8-Q4', type: 'scenario',
      prompt: 'O site voltou com o material de antes, e dias depois um push não publicou nada. O que ficou para trás?',
      data: { scenarios: [
        { id: 'a', text: 'Cadastrar a chave da esteira no servidor novo.', correct: true },
        { id: 'b', text: 'Devolver o banco do almoxarifado pela cópia de ontem.', porque: 'O banco voltou: o material está lá. O que falha é a esteira entrar no servidor.' },
        { id: 'c', text: 'Apontar o domínio para o servidor novo.', porque: 'O site voltou pelo nome, então o domínio aponta certo.' },
        { id: 'd', text: 'Renovar o certificado à mão.', porque: 'O Caddy pede sozinho. O push não publicar é a chave da esteira que faltou.' },
      ]},
      explanation: 'O servidor novo só conhece as chaves que se cadastraram nele. A da esteira é a mais fácil de esquecer.',
    },
    {
      id: 'IE3-M8-Q5', type: 'multiple_choice',
      prompt: 'O psql de restauração reclama que as tabelas já existem. O que conferir?',
      data: { options: [
        { id: 'a', text: 'Se o material voltou no site.', correct: true },
        { id: 'b', text: 'Se o código de saída do psql é zero.', porque: 'O psql segue depois de cada erro e sai com zero mesmo assim.' },
        { id: 'c', text: 'Se a última linha diz que deu certo.', porque: 'A última linha costuma ser um erro inofensivo. Quem diz se deu certo são os dados.' },
        { id: 'd', text: 'Se o registro A foi criado.', porque: 'O registro não tem a ver com o banco. O que confere a restauração é o material de volta.' },
      ]},
      explanation: 'Com o aplicativo já de pé, a tabela vazia existe, e os dados entram mesmo com as reclamações. O site com o material de antes é a prova.',
    },
  ],

  /* ── Módulo 9 — A apresentação ── */
  'm9-teoria': [
    {
      id: 'IE3-M9-Q1', type: 'multiple_choice',
      prompt: 'Por que docker compose down não serve como derrubar o serviço na apresentação?',
      data: { options: [
        { id: 'a', text: 'O servidor e o volume continuam lá.', correct: true },
        { id: 'b', text: 'Porque ele apaga o banco.', porque: 'Sem o -v ele não apaga. E por isso subir de novo não restaura nada.' },
        { id: 'c', text: 'Porque ele demora mais de quinze minutos.', porque: 'Ele leva segundos. O problema é que não derruba de verdade.' },
        { id: 'd', text: 'Porque o examinador não vê o terminal.', porque: 'Vê, sim. O que não se vê é a restauração, porque não há o que restaurar.' },
      ]},
      explanation: 'O requisito pede derrubar o serviço e restaurá-lo pelo manual. Com tudo ainda de pé, subir de novo não mostra nada.',
    },
    {
      id: 'IE3-M9-Q2', type: 'scenario',
      prompt: 'Rafa quer deixar um segundo servidor pronto e só trocar o domínio na hora. O que o examinador responde?',
      data: { scenarios: [
        { id: 'a', text: 'Que assim o manual não é usado.', correct: true },
        { id: 'b', text: 'Que está ótimo, porque é mais rápido.', porque: 'É mais rápido porque pula a restauração, que é o que se veio mostrar.' },
        { id: 'c', text: 'Que dois servidores custam caro.', porque: 'O custo não é o ponto. O ponto é a restauração pelo manual não acontecer.' },
        { id: 'd', text: 'Que o domínio não se troca ao vivo.', porque: 'Troca-se, sim. Só que trocar não restaura nada.' },
      ]},
      explanation: 'Servidor de reserva é boa prática no dia a dia. Na apresentação, o que se mostra é o manual devolvendo o serviço.',
    },
    {
      id: 'IE3-M9-Q3', type: 'multiple_choice',
      prompt: 'Num roteiro de quinze minutos, quanto tempo a restauração ao vivo pede, no mínimo?',
      data: { options: [
        { id: 'a', text: 'Uns sete minutos.', correct: true },
        { id: 'b', text: 'Um minuto, se o manual for bom.', porque: 'Criar o servidor, apontar o nome, subir e devolver o banco não cabem em um.' },
        { id: 'c', text: 'Os quinze inteiros.', porque: 'Sobraria nada para o serviço no ar e o erro de produção, que também estão no roteiro.' },
        { id: 'd', text: 'Não importa, o examinador espera.', porque: 'O requisito dá quinze minutos para tudo. O roteiro precisa caber.' },
      ]},
      explanation: 'Ensaiar com o relógio, como no requisito 6, é o que diz quanto ela leva de verdade.',
    },
    {
      id: 'IE3-M9-Q4', type: 'scenario',
      prompt: 'Na apresentação, o site voltou, mas com o almoxarifado vazio. O que isso mostra?',
      data: { scenarios: [
        { id: 'a', text: 'Que a cópia não foi devolvida.', correct: true },
        { id: 'b', text: 'Que a restauração deu certo.', porque: 'Um site vazio é um site novo. A restauração traz o material de antes.' },
        { id: 'c', text: 'Que o certificado ainda não chegou.', porque: 'O certificado não guarda material. O que faltou foi o banco.' },
        { id: 'd', text: 'Que o domínio aponta para o servidor velho.', porque: 'O site abriu, então aponta para um servidor de pé: o novo, sem os dados.' },
      ]},
      explanation: 'O material de antes no site é a prova de que a cópia funcionou.',
    },
    {
      id: 'IE3-M9-Q5', type: 'multiple_choice',
      prompt: 'Por que o vídeo da recuperação feita em casa não vale como demonstração?',
      data: { options: [
        { id: 'a', text: 'Não acontece na frente do examinador.', correct: true },
        { id: 'b', text: 'Porque vídeo não abre no computador do clube.', porque: 'Abriria. O problema é ser uma recuperação que já aconteceu.' },
        { id: 'c', text: 'Porque o vídeo mostra a senha.', porque: 'Pode até mostrar, mas o motivo é o requisito: derrubar e restaurar ao vivo.' },
        { id: 'd', text: 'Porque é longo demais.', porque: 'Mesmo curto, ele mostra algo que já passou. O requisito pede ao vivo.' },
      ]},
      explanation: 'O requisito 8 diz derrubar e restaurar durante a apresentação.',
    },
  ],
};
