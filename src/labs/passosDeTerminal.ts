/**
 * O passo a passo de cada verificação do terminal.
 *
 * A moldura oferece isto depois de um tempo sem ninguém concluir nada, e aqui
 * ele pesa tanto quanto no laboratório de instalação. Quem trava num terminal
 * não trava por não saber o que quer: trava porque a linha de comando não
 * responde nada quando dá certo, e responde uma frase em inglês truncada
 * quando dá errado. Não há botão para procurar, não há menu para abrir — só a
 * tela preta.
 *
 * Por isso cada passo diz o comando inteiro, e não "use o comando de copiar".
 * Ninguém adivinha que copiar se escreve `cp`, que a opção que faz `ls` mostrar
 * o oculto é `-a`, ou que a mensagem do commit vai depois de `-m` e entre
 * aspas.
 */
export const PASSOS_DO_TERMINAL: Record<string, string[]> = {
  /* ── Andar pelo disco ── */
  pwd: [
    'Clique na tela preta e digite: pwd',
    'Aperte Enter. Ele responde o caminho da pasta em que você está.',
    'O nome vem de "print working directory" — escrever o diretório de trabalho.',
  ],
  entrou: [
    'Digite: ls — para ver que pastas existem aqui.',
    'Digite: cd projeto-do-clube',
    'Repare no prompt, à esquerda: o caminho depois dos dois-pontos mudou junto.',
  ],
  listou: [
    'Digite: ls',
    'Ele escreve o que existe na pasta atual, em ordem alfabética.',
    'Sem argumento, ele lista onde você está. Com um, lista a pasta que você nomear.',
  ],
  ocultos: [
    'Entre em projeto-do-clube, se ainda não estiver nela: cd projeto-do-clube',
    'Digite: ls -a',
    'Apareceu um .oculto que o ls comum não mostrava. Arquivo que começa com ponto fica escondido por convenção — é assim que programas guardam configuração sem encher a pasta.',
    'Os dois primeiros, . e .., são a pasta atual e a de cima.',
  ],
  leu: [
    'Digite: cat leiame.txt',
    'Ele escreve o conteúdo do arquivo na tela e devolve o prompt. Não abre editor nenhum.',
    'Para arquivos grandes existem outros comandos; para um leiame, cat basta.',
  ],
  'dois-caminhos': [
    'Caminho relativo parte de onde você está: cd documentos',
    'Caminho absoluto começa com / e vale de qualquer lugar: cd /home/desbravador/projeto-do-clube',
    'O ~ é um atalho para a sua casa, e também é absoluto: cd ~',
    'Faça os dois tipos ao menos uma vez.',
  ],

  /* ── Mexer em arquivos ── */
  'pasta-nova': [
    'Entre na pasta do projeto: cd ~/projeto-do-clube',
    'Digite: mkdir provas',
    'Confira com ls. Quando dá certo, o mkdir não responde nada — no terminal, silêncio é sucesso.',
  ],
  'arquivo-novo': [
    'Digite: touch provas/teste.txt',
    'O touch cria o arquivo vazio. Ele não abre editor e não escreve nada dentro.',
    'Confira com: ls provas',
  ],
  copiou: [
    'Digite: cp leiame.txt provas/',
    'Confira que o original continua onde estava: ls',
    'cp copia e deixa os dois. Quem quer levar embora usa mv — e é aí que o arquivo some do lugar de origem.',
  ],
  renomeou: [
    'Digite: mv provas/teste.txt provas/presenca.txt',
    'Não existe comando de renomear: renomear é mover para o mesmo lugar com outro nome.',
  ],
  removeu: [
    'Digite: rm provas/presenca.txt',
    'Não há lixeira aqui. O que o rm tira não volta.',
  ],
  'removeu-pasta': [
    'Tente primeiro: rm provas — ele recusa, porque é um diretório.',
    'Digite: rm -r provas',
    'O -r é de recursivo: ele entra na pasta e remove o que houver dentro, junto com ela.',
  ],

  /* ── O repositório ── */
  iniciou: [
    'Entre na pasta do projeto: cd ~/projeto-do-clube',
    'Digite: git init',
    'Ele cria uma pasta escondida .git ali dentro — é ela que guarda o histórico. Confira com ls -a.',
    'O repositório é a pasta com essa .git dentro. Iniciar na pasta errada põe o histórico no lugar errado.',
  ],
  preparou: [
    'Veja o que o git está enxergando: git status',
    'Digite: git add .',
    'O ponto quer dizer "tudo o que mudou aqui". Para um arquivo só: git add lista.py',
    'Preparar não registra nada — é dizer o que vai entrar no próximo commit.',
  ],
  'cinco-commits': [
    'Depois do add, registre: git commit -m "Cria o programa da lista de presença"',
    'Para o próximo, mude alguma coisa antes: editar lista.py, salve, e faça add e commit de novo.',
    'A mensagem diz o que mudou, e é lida por outra pessoa daqui a seis meses. "teste" e "x" não contam.',
    'São cinco commits com cinco mensagens diferentes.',
  ],
  'viu-historico': [
    'Digite: git log',
    'Ele mostra os commits do mais novo para o mais antigo.',
    'Para a versão curta, uma linha por commit: git log --oneline',
  ],

  /* ── Desfazer e ramificar ── */
  desfez: [
    'Estrague alguma coisa de propósito: editar lista.py, apague uma linha e salve.',
    'Veja o git perceber: git status',
    'Devolva: git restore lista.py',
    'Isso só funciona no que ainda não foi registrado. Depois do commit, desfazer é outra história.',
  ],
  'criou-ramo': [
    'Digite: git checkout -b experimento',
    'O -b cria e já entra. Sem ele, o checkout só troca para um ramo que já existe.',
    'Veja onde você está: git branch — o asterisco marca o atual.',
  ],
  'trabalhou-no-ramo': [
    'Já dentro do ramo, mude alguma coisa: editar lista.py, salve.',
    'Registre: git add . e depois git commit -m "Acrescenta a contagem de presentes"',
    'Volte para o main: git checkout main — e repare que a mudança sumiu.',
    'Ela não se perdeu: está no ramo. É para isso que ramo serve — experimentar sem mexer no principal.',
  ],
  mesclou: [
    'Certifique-se de estar no principal: git checkout main',
    'Digite: git merge experimento',
    'Agora a mudança do ramo está no main. Confira com cat e com git log.',
  ],

  /* ── O remoto ── */
  apontou: [
    'Digite: git remote add origin https://exemplo/clube.git',
    'origin é só o apelido do endereço — é o nome que quase todo mundo usa para o remoto principal.',
    'Confira com: git remote -v',
  ],
  enviou: [
    'Digite: git push',
    'Sobe o que já foi commitado. O que está solto no disco, sem commit, não vai — e é o engano mais comum.',
  ],
  recebeu: [
    'Depois do push, outra pessoa mexeu no mesmo repositório.',
    'Traga o que ela fez: git pull',
    'Confira o que mudou: cat leiame.txt',
  ],

  /* ── O README ── */
  existe: [
    'Na pasta do projeto: touch README.md',
    'Depois abra para escrever: editar README.md',
    'O painel abre ao lado. Escreva ali e clique em Salvar.',
  ],
  titulo: [
    'No editor, escreva na primeira linha: # Lista de presença da unidade',
    'Uma cerquilha e um espaço fazem um título. Duas fazem um subtítulo, e assim por diante até seis.',
  ],
  lista: [
    'Escreva cada item numa linha, começando com um traço e um espaço:',
    '- Guarda os nomes da unidade',
    '- Imprime a lista na tela',
    'Um item sozinho não é lista: escreva pelo menos dois.',
  ],
  codigo: [
    'Para um trecho no meio da frase, ponha entre crases: `python3 lista.py`',
    'Para um bloco inteiro, três crases numa linha, o código, e três crases de novo.',
    'A crase fica na tecla à esquerda do 1, ou ao lado do P, dependendo do teclado.',
  ],
  link: [
    'O texto entre colchetes, o endereço entre parênteses, colados:',
    '[Documentação do Python](https://docs.python.org/pt-br/3/)',
    'Sem espaço entre o ] e o ( — é isso que faz o Markdown reconhecer.',
  ],
  registrado: [
    'Escrever o arquivo não o põe no repositório.',
    'Digite: git add README.md',
    'Depois: git commit -m "Acrescenta o README explicando o programa"',
    'Confira com git log que ele está no histórico.',
  ],

  'viu-o-que-tem': [
    'Digite: pip list',
    'Ele mostra tudo o que está instalado, com a versão de cada um ao lado.',
    'O pip e o setuptools vêm com o Python — eles aparecem aqui e não no freeze.',
  ],
  'conferiu-antes': [
    'Antes de instalar, olhe quem publicou: pip show requests',
    'Repare em três coisas — o autor, quando foi publicado, e quantos usam.',
    'Experimente também pip show reqeusts, com as duas letras trocadas.',
    'Ele existe, e o que o denuncia está escrito ali: autor desconhecido, quatro dias, trinta e um downloads.',
  ],
  instalou: [
    'Digite: pip install requests',
    'Copie o nome da página oficial em vez de digitar de memória — é onde a armadilha mora.',
    'Se instalou o errado, desfaça com pip uninstall e instale o certo.',
    'Confira com pip list que ele entrou.',
  ],
  'gravou-a-lista': [
    'Digite: pip freeze > requirements.txt',
    'O freeze escreve a lista do que está instalado; o > manda essa lista para o arquivo.',
    'Confira com cat requirements.txt.',
    'Grave depois de instalar: com nada instalado, o arquivo sai vazio.',
  ],
  /* ── O projeto de programa (CC006) ── */
  quinzeCommits: [
    'Digite: git log --oneline — cada linha é um commit. Conte quantos há.',
    'Digite: git status — ele lista os arquivos mudados e ainda não guardados.',
    'Cada arquivo da lista é uma mudança só: ela vira um commit. É assim que se chega a quinze.',
  ],
  quatroDias: [
    'Digite: git log — embaixo de cada commit aparece a linha Date.',
    'Os onze de antes estão em três dias. Os que você fizer hoje entram com a data de hoje.',
    'Basta um commit hoje para o quarto dia aparecer.',
  ],
  umAssuntoPorCommit: [
    'Não use git add . — ele junta todas as mudanças num commit só.',
    'Escolha um arquivo do git status e veja o que mudou nele: git diff, seguido do nome do arquivo.',
    'Depois guarde só ele: git add, seguido do mesmo nome.',
    'E: git commit -m "uma frase dizendo o que aquela mudança fez"',
    'Repita para cada arquivo que o git status ainda listar.',
  ],
  mensagensQueDizem: [
    'A mensagem diz o que o commit fez, numa frase de três palavras ou mais.',
    'Leia o git diff do arquivo antes de escrever: ele mostra a linha que saiu (com -) e a que entrou (com +).',
    'Exemplo: git commit -m "Avisa quando a lista está vazia"',
    '"ajustes", "update" e "mudanças" não dizem nada a quem ler daqui a um mês.',
  ],
  arvoreLimpa: [
    'Digite: git status',
    'Enquanto aparecer arquivo na lista, ainda há mudança sem commit.',
    'Quando ele disser "árvore de trabalho limpa", acabou.',
  ],
  leiameDescreve: [
    'Digite: editar README.md — o painel do editor abre ao lado.',
    'Primeira linha: # Almoxarifado do clube',
    'Depois um título de seção: ## Descrição',
    'E uma ou duas frases dizendo o que o programa faz e para quem — por exemplo, que ele guarda o material do clube e quanto há de cada coisa.',
  ],
  leiameInstala: [
    'No README, abra a seção: ## Instalação',
    'Diga que é preciso ter o Python 3 instalado.',
    'E como pegar o projeto: baixar a pasta ou clonar o repositório. O banco se cria sozinho na primeira vez que roda.',
  ],
  leiameUsa: [
    'Abra a seção: ## Uso',
    'Escreva o comando que abre o programa: python principal.py',
    'E diga o que o menu oferece: cadastrar, listar, alterar a quantidade e remover.',
  ],
  leiameExemplo: [
    'Abra a seção: ## Exemplo de execução',
    'Abra um bloco com três crases numa linha sozinha.',
    'Cole o menu como ele aparece (1 - Cadastrar material, e assim por diante), uma escolha (Escolha: 2) e o que o programa respondeu.',
    'Feche o bloco com três crases numa linha sozinha.',
  ],
  leiameVersionado: [
    'Salve o README no painel do editor.',
    'Digite: git add README.md',
    'Depois: git commit -m "Escreve o README do almoxarifado"',
    'Mexeu de novo depois? git add e git commit outra vez.',
  ],
  /* ── O projeto de interface (CC-FE007) ── */
  vinteCommits: [
    'Digite: git log --oneline — cada linha é um commit. Conte quantos há.',
    'Digite: git status — ele lista os arquivos mudados e ainda não guardados.',
    'Cada arquivo da lista é uma mudança só: ela vira um commit. É assim que se chega a vinte.',
  ],
  cincoDias: [
    'Digite: git log — embaixo de cada commit aparece a linha Date.',
    'Os quinze de antes estão em quatro dias. Os que você fizer hoje entram com a data de hoje.',
    'Basta um commit hoje para o quinto dia aparecer.',
  ],
  leiameDoSiteDescreve: [
    'Digite: editar README.md — o painel do editor abre ao lado.',
    'Primeira linha: # Agenda do Clube',
    'Depois um título de seção: ## Descrição',
    'E uma ou duas frases dizendo o que a agenda mostra e para quem — os eventos do clube, para os desbravadores e as famílias.',
  ],
  leiameDoSiteInstala: [
    'No README, abra a seção: ## Instalação',
    'Diga que é preciso ter o Node.js instalado.',
    'E o comando que baixa as bibliotecas, na pasta do projeto: npm install',
  ],
  leiameDoSiteUsa: [
    'Abra a seção: ## Uso',
    'Escreva o comando que abre a agenda no navegador do computador: npm run dev',
    'Se quiser, diga também que npm run build constrói a pasta dist, que é o que a esteira publica.',
  ],
  leiameComLink: [
    'Na seção de descrição, escreva onde a agenda está no ar.',
    'Copie o endereço do laboratório de publicação: https://pioneiros.github.io/agenda-do-clube/',
    'É por ele que o examinador e as famílias chegam ao site sem instalar nada.',
  ],
  decisoesTres: [
    'Digite: editar DECISOES.md — o painel do editor abre ao lado.',
    'Primeira linha: # Decisões de interface',
    'Cada decisão é uma seção: ## e o nome dela, como "## A lista vira uma coluna no celular".',
    'Escreva três: o que mudou no celular, onde fica o menu, o que a tela faz quando a API falha.',
  ],
  decisoesJustificadas: [
    'Em cada seção, diga o que se escolheu e por quê — "porque", "para que".',
    'E a outra opção, que ficou de fora: "considerei rolar de lado, e descartei porque…", "em vez de uma gaveta…".',
    'Sem a alternativa, a decisão vira descrição; sem o porquê, quem chega depois a desfaz sem saber o que ela evitava.',
  ],
  documentosVersionados: [
    'Salve os dois arquivos no painel do editor.',
    'Digite: git add README.md DECISOES.md',
    'Depois: git commit -m "Escreve o README e o registro das decisões"',
    'Mexeu de novo depois? git add e git commit outra vez.',
  ],
  /* ── O aplicativo (CC-MB005) ── */
  leiameDoAppInstala: [
    'Digite: editar README.md — ele abre ao lado do terminal.',
    'Abra a seção: ## Instalação',
    'Escreva os passos numerados, um por linha: 1. 2. 3.',
    'No Android: o arquivo .apk, e o passo em que o celular pede para permitir instalar apps desconhecidos.',
    'No iPhone: instalar o TestFlight, aceitar o convite e tocar em Instalar.',
  ],
  leiameDoAppPermissoes: [
    'Veja quais licenças o app pede: cat no AndroidManifest.xml mostra as linhas uses-permission. No iPhone, a notificação é pedida no código.',
    'Abra a seção: ## Permissões',
    'Uma linha para cada licença, dizendo para que o app a usa: "Internet: para buscar os feriados na BrasilAPI."',
  ],
  leiameDoAppVersionado: [
    'Salve o README no painel do editor.',
    'Digite: git add README.md',
    'Depois: git commit -m "Escreve a instalação e as permissões no README"',
    'Mexeu de novo depois? git add e git commit outra vez.',
  ],
  arvoreLimpaSemSegredo: [
    'Depois dos commits, digite: git status. Ele tem de dizer que a árvore está limpa.',
    'O .env (ou o .Renviron) não aparece no git status porque o .gitignore o esconde: é assim que tem de ficar.',
    'Nunca use git add -f no arquivo do segredo. Se ele entrou num commit, apagar depois não o tira da história.',
  ],
  leiameDoServidorDoZero: [
    'Digite: editar README.md — ele abre ao lado do terminal.',
    'Abra a seção ## Instalação: o que instalar (o Node, o .NET, o JDK com o Maven, o Python ou o R) e o comando que baixa as dependências.',
    'Abra a seção ## Uso: o comando que sobe o projeto — npm start, dotnet run --project Clube, mvn compile exec:java, python fluxo.py ou Rscript fluxo.R.',
  ],
  leiameDoServidorVariaveis: [
    'Veja o que o código lê do ambiente: cat no arquivo principal mostra o nome da variável.',
    'Abra a seção ## Variáveis de ambiente, com uma linha por variável: o nome, para que serve e onde pôr o valor.',
    'Escreva o nome, e nunca o valor: o README vai para o repositório.',
  ],
  leiameDoServidorRotas: [
    'Numa API, abra a seção ## Rotas com uma linha por rota: o método, o caminho e o que ela faz — por exemplo, GET /saidas: lista as saídas do clube.',
    'Num fluxo de dados, abra a seção ## Etapas do fluxo com uma linha para a coleta, o tratamento, o banco e o relatório.',
    'Confira contra o código: toda rota que ele declara precisa estar no README.',
  ],
  leiameDoServidorVersionado: [
    'Depois de escrever o README inteiro: git add README.md.',
    'git commit -m "Escreve a instalação, as variáveis e as rotas no README".',
    'Mexeu no README depois? Faça outro commit.',
  ],
  /* ── O projeto de sistema (CC-SI005) ── */
  leiameDoSistemaCompila: [
    'Digite: editar README.md — ele abre ao lado do terminal.',
    'Abra a seção ## Compilação: o que instalar (o g++, o Go ou o Rust) e o comando que gera o executável.',
    'Use o comando da versão otimizada, que é a que se distribui: g++ -Wall -g -O2 -o busca busca.cpp, go build, ou cargo build --release.',
  ],
  leiameDoSistemaUso: [
    'Veja que opções o programa lê: cat no arquivo do programa mostra --arquivo, --nome e --consultas.',
    'Abra a seção ## Uso, com uma linha para cada opção: o nome dela e para que serve.',
    'E um exemplo de como se roda: ./busca --arquivo fichas.csv --nome "Ana Souza" (no Rust, ./target/release/busca).',
  ],
  leiameDoSistemaLimitacoes: [
    'Abra a seção ## Limitações.',
    'Uma por linha, começando com -: o que o programa não faz, ou quando ele se sai mal.',
    'Por exemplo: a tabela tem 1024 baldes fixos; o nome tem de vir escrito igual ao da ficha; o arquivo inteiro vai para a memória.',
  ],
  leiameDoSistemaVersionado: [
    'Depois de escrever o README inteiro: git add README.md.',
    'git commit -m "Escreve a compilação, o uso e as limitações no README".',
    'Mexeu no README depois? Faça outro commit.',
  ],
};
