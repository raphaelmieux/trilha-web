# Infraestrutura: CC-IE001 a CC-IE003

Bash, Docker, ssh, Caddy e a implantação.

Este arquivo saiu do CLAUDE.md, que chegou a 748 KB e era lido inteiro em toda
sessão. As regras que valem para a plataforma inteira continuam lá; aqui fica
o porquê das decisões deste assunto, com as mesmas palavras de quando foram
tomadas. Decisão nova deste assunto entra aqui.

**A CC-IE001 roda num simulador de bash, e o CI o confere contra o bash
5.2.21.** É o caminho das veredas de C, de Go e de Rust, pela escolha do dono
da plataforma, e não um Linux inteiro emulado: dezenas de megabytes e um boot
no computador do clube para mostrar a mesma tela. São sete arquivos —
`bashSintaxe.ts` (a leitura), `bashPadrao.ts` (curinga e expressão regular),
`bashSistema.ts` (o disco com dono, permissão e hora), `bashExecucao.ts` (o
shell), `bashUtilitarios.ts` (o coreutils, o grep, o sed e o find), `bashCron.ts`
e a porta, `bashSimulado.ts`. `casosDeBash.ts` foi tirado do bash, do coreutils
9.4, do grep 3.11 e do sed 4.9 do Ubuntu 24.04, e `bashSimulado.test.ts` roda
cada caso nos dois — no job `c` do `ci.yml`, com `EXIGE_BASH` (fora do CI,
`BASH_LOCAL`).

O terminal é um Linux em `C.UTF-8`, pela decisão das veredas de sistema, e as
mensagens saem em inglês, com as aspas de cada programa: o GNU escreve
`mkdir: cannot create directory ‘x’` com aspas curvas e `ls: cannot access 'x'`
com retas, e copiar uma regra só para os dois erra metade. A conferência roda
como `nobody` quando a máquina é root: o root lê o arquivo sem permissão de
leitura, e o runner do CI não é root — gerar os casos como root daria ao
requisito 4.4 a resposta errada.

Seis coisas do bash erram calado se escritas do jeito óbvio, e todas foram
medidas nele:

- **ele lê uma linha e roda antes de ler a seguinte.** O script com um `if` sem
  `fi` na linha 4 escreve o que as linhas 1 a 3 mandaram, e só então reclama
  da linha 5. Lido de uma vez, o erro do fim impediria o começo de rodar;
- **o erro da conta abandona a linha, e não o script.** `$((10/0))` desiste do
  resto da linha em que está e segue para a seguinte; o `set -u` com variável
  vazia sai do shell, com 127 num `-c` e 1 num script;
- **a atribuição na frente de um comando de dentro vale no shell enquanto ele
  roda.** `IFS=, read a b` grava `a` e `b` no shell de quem chamou, e a
  atribuição volta ao que era depois. Posta num shell de cópia, como a de um
  programa de fora, o `read` gravaria num shell que já não existe;
- **o `>` trunca antes de o comando rodar.** `sort lista > lista` deixa o
  arquivo vazio, sem erro nenhum, e é o primeiro desastre de redirecionamento
  de todo mundo;
- **o script com a quebra de linha do Windows não roda**, e o bash 5.2 diz só
  `cannot execute: required file not found`, com 127: o `\r` gruda no nome do
  interpretador;
- **cada lado do cano é um subshell.** `cat arquivo | while read` conta dentro
  do laço e perde a conta na saída, e `while read ... done < arquivo` guarda.

O que não se imita, e as travas sabem: a ordem em que `find` e `grep -r` andam
uma pasta (no disco de verdade é a da tabela da pasta, e aqui a alfabética; os
casos marcam `ordenar`), o dono e a hora do `ls -l` (trocados por USUARIO e
DATA dos dois lados), e o `ls` em colunas, que depende da largura do terminal.
O `awk` ficou de fora: o Ubuntu traz o mawk e o runner, o gawk.

**O cron não se confere contra o de verdade, e o que dele se conferiu foi
medido à mão.** É um serviço, e esperar um dia não cabe numa trava. As
mensagens do `crontab` são as do cron 3.0pl1 do Ubuntu 24.04, com o número de
linha estranho dele — conta as quebras que já passaram, então o erro no meio da
linha 1 sai como linha 0 —, e `bashCron.test.ts` as cobra. O tempo do
laboratório anda quando se pede (`passarTempo`), e cada minuto marcado roda o
comando como o cron roda: na casa, com o PATH curto, pelo `/bin/sh`, que no
Ubuntu é o dash e escreve `/bin/sh: 1: backup.sh: not found`. E o `%` corta a
linha: `date +%F` funciona no terminal e, no crontab, vira o comando `date +`
com o resto na entrada. A saída que ninguém redirecionou vai para o correio,
que ninguém lê, e o laboratório a mostra quando a pessoa pergunta por que
nada aconteceu.

**Os oito laboratórios da CC-IE001 são um computador só, e a tarefa refaz o
que se digitou.** `LaboratorioDeBash` é o terminal da CC003 sobre o bash
simulado, com um editor ao lado (`editar` ou `nano` abre o arquivo, e salvar
guarda o modo que ele tinha) e, nas lições de agendar, o relógio que faz o cron
rodar e o correio do sistema. O computador é o do clube, de
`computadorDaCcIe001.ts`, e cada lição parte de um estado dele: o módulo 6
recebe o script do 5 pronto e **sem o x**, que é a lição do 6.

As tarefas (`metasDaCcIe001.ts`) leem o disco, e não a tela: o arquivo que
ficou, o modo dele, a crontab instalada. E a contagem se confere **refazendo a
linha** que a pessoa digitou, no computador de outro clube: o número escrito à
mão num arquivo acerta a lição e erra a outra lista; o cano de três programas
acerta as duas. O script se confere rodando por baixo, com argumentos que a
pessoa não escolheu — sem nenhum, com um arquivo que não existe, e em dez dias
seguidos, que é quando o backup que não apaga a cópia de hoje copia uma para
dentro da outra e o que não apaga as velhas enche o disco. O que só acontece
fazendo — ver o "Permission denied" antes do `chmod`, ver o cron rodar sem
ninguém olhando — é **gesto** (`gesto: true`), e o que se fez fica feito; o
resto lê o disco de agora, e o script que funcionou e foi estragado depois
volta ao vermelho.

O requisito 6 é a cópia de segurança das fichas, e é decisão do dono da
plataforma: uma tarefa fixa do clube, a mesma para todo mundo, conferida em dias
simulados — a cópia com a data no nome, as sete mais novas, a linha no log, o
`--help` como documentação de uso, e a linha do cron que a agenda toda noite.

**O exemplo da teoria da CC-IE001 é o terminal, na pasta da cantina.**
`exemploComo: 'bash'` mostra as linhas digitadas e o que cada uma escreveu, ou,
com `exemploPedidos`, o script `fechamento.sh` e os comandos que o rodam.
`exemploDeBash.ts` monta o quadro do simulador, com a saída num cano para o `ls`
não depender da largura de quem lê, e `exemplosDeBash.test.ts` roda a mesma
sessão no bash de verdade, num processo só, para o `cd` e o `export` valerem de
uma linha para a outra. O prompt entre as linhas é um `printf`, e ele mudaria o
`$?` que o exemplo do código de saída lê: o código é guardado antes e devolvido
depois, e a primeira execução sem isso achou o zero onde o bash diz 2. Os três
tópicos do cron ficam em texto, pelo motivo do cron acima.

**A CC-IE002 roda num simulador de Docker, e o CI o confere contra o Docker
29.9.3.** É o caminho da CC-IE001, pela escolha do dono da plataforma: o
daemon, as imagens, o `docker build` e os volumes em TypeScript
(`dockerEstado.ts`, `dockerImagens.ts`, `dockerfile.ts`, `dockerBuild.ts`,
`dockerProcessos.ts`, `dockerServicos.ts`, `dockerCli.ts`, juntados em
`dockerSimulado.ts`), e o `docker` é um programa do bash da CC-IE001, ligado
pelo gancho `externos` do shell. Por isso o `-v "$PWD:/app"` se expande, o
`docker ps | grep` funciona e o `&&` encadeia. O que roda dentro do contêiner
é o bash da CC-IE001 (o `/bin/sh` de uma Debian é o dash) e o CPython do
Pyodide (`pythonNoContainer.ts`), que é o Python do almoxarifado da CC006.

O motor é síncrono, de propósito: o Pyodide é síncrono por dentro, e um
`python` chamado do meio de um `sh -c` precisa voltar antes de o shell seguir.
No navegador o motor inteiro mora num worker junto do Pyodide; nas travas, na
mesma thread.

`casosDeDocker.ts` tem cinquenta casos — linhas digitadas numa pasta de
projeto —, e `casosDeDockerEsperados.ts` o que o Docker de verdade deu para
cada linha, gerado rodando os casos nele (o comando está no topo de
`dockerSimulado.test.ts`). O job `docker` do `ci.yml` instala o 29.9.3 por apt,
porque o 28 da imagem do runner escreve o `docker images` e o fim do `docker
build` de outro jeito, e puxa as quatro imagens por digest do espelho do Google
(`mirror.gcr.io`): o Docker Hub limita quem puxa sem conta, e foi ele que
recusou com "429 Too Many Requests" no meio da medida. `EXIGE_DOCKER` torna a
conferência obrigatória; fora do CI, `DOCKER_LOCAL`.

`normalizarDocker` tira dos dois lados o que muda de máquina para máquina, e
três coisas dela não são cosmética. O BuildKit resolve os passos do cache em
paralelo e os escreve na ordem em que ficam prontos — a mesma construção sai
com o COPY antes do WORKDIR —, então os blocos só de CACHED se ordenam pelo
passo e os números dos blocos se refazem. O FROM de uma imagem que ainda não
foi desempacotada volta repetido em volta das linhas de "extracting". E o
Postgres escreve os pontos do "waiting for server to start" conforme o tempo.
O aviso do BuildKit — o `JSONArgsRecommended` do CMD em forma de shell — sai
às vezes dentro do bloco que leu o Dockerfile e às vezes só no resumo do fim,
conforme o progresso chega antes ou depois de o bloco fechar: a linha do meio
sai dos dois lados, e o resumo, que sai sempre, continua conferido.
A normalização tem de ser idempotente, e uma trava cobra: os esperados guardados
já passaram por ela.

Seis coisas do Docker que erram calado se escritas do jeito óbvio, todas medidas
nele:

- **o `run` prende o terminal ao servidor.** O nginx rodado sem `-d` não volta
  para o prompt: o motor marca `primeiroPlano`, e quem solta é o Ctrl+C
  (`interromperPrimeiroPlano`);
- **sem `-i`, a entrada está fechada.** O primeiro `input()` do almoxarifado
  cai com `EOFError`, e a pergunta sai antes da queda. O `input()` do Pyodide se
  acha num terminal e a pergunta se perdia; o harness o troca pelo de quem não
  está num terminal, e escreve a saída em bytes, porque o modo de linhas só
  entregava a linha que acabou;
- **o Pyodide é o Python 3.14 e a imagem é a 3.12.16.** O 3.14 desenha os `^` do
  traceback por outra regra; o harness desenha pela do 3.12, com as âncoras de
  operação e de índice e nenhuma de chamada. E o errno de um arquivo que falta é
  o 44 do Emscripten, que vira o 2 do Linux;
- **o `sleep` é o processo 1 e ignora o SIGTERM.** O `docker stop` espera dez
  segundos e mata, e o contêiner sai com 137, e não com 0;
- **volume novo recebe o que a imagem tem no lugar.** É por isso que o Postgres
  acha a pasta dos dados pronta na primeira vez e um banco na segunda, e o
  `PG_VERSION` é o que o entrypoint confere para pular a inicialização. O VOLUME
  que a imagem declara e ninguém montou vira volume anônimo, como no Docker;
- **o `transferring dockerfile` não é o tamanho do arquivo.** É o tamanho mais o
  cabeçalho com o nome, mais o tamanho escrito duas vezes em varint: 37 bytes a
  mais num Dockerfile pequeno, 39 num de mais de 127.

E a tabela do `docker ps` é o `tabwriter` do Go com largura mínima 10: é por isso
que a coluna PORTS vazia ocupa dez caracteres e o "DRIVER" do `docker volume ls`
ganha quatro espaços.

O que o simulador ainda não faz, e diz com `[simulador]`: o `inspect`, o `push`
e o programa que a Debian tem e o laboratório não roda. O `curl` do computador
só fala com um contêiner publicado. O índice do `pip` é guardado, pela razão da
BrasilAPI.

**O `docker compose` é o 5.7.1, e o compose de verdade roda em paralelo.** Ele
cria, inicia e para os recursos ao mesmo tempo, e as linhas de "Started" saem
numa ordem diferente a cada execução — comparar a saída seria sortear. A
conferência roda o compose de verdade com `COMPOSE_PARALLEL_LIMIT=1`, que o faz
terminar um recurso antes do seguinte, e o que ainda sobra de sorteio a
normalização desfaz: blocos vizinhos do mesmo tipo e com os mesmos passos se
ordenam pelo nome (`ordenarIrmaosDoCompose`), e as linhas do `--wait`, que
espera todos ao mesmo tempo mesmo com o limite, se agrupam por contêiner. O
simulador escreve uma das formas que o compose escreve. O `ci.yml` fixa o
compose e o buildx junto do Docker, porque o compose constrói pelo bake do
buildx e a saída do build muda com ele.

E a espera que um contêiner derruba tem um sorteio a mais. Quando o aplicativo
sai no meio do `--wait`, o compose para de esperar os outros, e o "Healthy" do
banco que ficou saudável naquele mesmo instante sai ou não conforme quem chegou
primeiro: a senha trocada só no `.env` reprovou o `ci.yml` assim, num PR que
não mexia em Docker. Nessa espera, o "Healthy" de quem não saiu sai da
comparação, dos dois lados; a espera que termina bem continua com ele, porque
é a que o `depends_on` lê.

O arquivo é lido em `composeArquivo.ts` pela biblioteca `yaml` (ISC), e as
recusas são as do go-yaml que o compose usa: "found character that cannot start
any token" para o tab, "mapping values are not allowed in this context" para o
recuo a mais, e a chave repetida com a linha em que ela apareceu primeiro.
Mensagem nossa no lugar dessas ensinaria a reconhecer o que o computador do
clube não escreve. As outras recusas são do compose, e erram calado se
"arrumadas": a chave desconhecida do serviço diz "false schema", a do topo diz
"additional properties", e o `environment: A=1` diz que devia ser um
"mapping" — que é metade da verdade, porque a lista também vale.

Quatro decisões do compose erram calado se invertidas, e foram medidas nele:

- **a variável que falta vira texto vazio, com um aviso**, e nada para. É por
  isso que a senha esquecida não derruba o `up`: quem recusa é o banco, depois.
  O `.env` da pasta vale abaixo do ambiente do terminal;
- **o serviço acha o outro pelo nome, e só na rede do projeto.** Cada projeto
  tem a sua (`<projeto>_default`, na faixa 172.18 em diante), e o `docker run`
  cai na bridge de fábrica, onde ninguém tem nome: o mesmo
  `gethostbyname('banco')` acha o vizinho no compose e dá
  `[Errno -2] Name or service not known` fora dele;
- **mudou a configuração, o `up` recria; não mudou, diz "Running".** A
  assinatura é a imagem mais o que vai no contêiner, e o volume nomeado
  (`<projeto>_<nome>`) sobrevive ao `down` — só o `down -v` o apaga;
- **o `service_healthy` sem healthcheck é erro, e não espera.** E o `--wait`
  trata o contêiner sem healthcheck como saudável assim que ele sobe.

O Python de dentro do contêiner resolve nomes pela tabela que a rede dá
(`nomesDaRede`, em `dockerProcessos.ts`), trocada no `socket` a cada execução.

**O almoxarifado na web é o http.server do Python falando com o Postgres pelo
psycopg, e os três são conferidos contra o Docker de verdade.** O aplicativo
que a vereda empacota com o banco ao lado é o da CC006 virado servidor, e não
tem framework nenhum: o `http.server` da biblioteca padrão e o `psycopg` 3.2.3.
Nada disso roda como processo — o Pyodide é um só, e síncrono —, e o que se
simula é o que fica de fora dele:

- **o `serve_forever` não termina, e o contêiner fica de pé.** O
  `TCPServer` não abre soquete nenhum; o `serve_forever` levanta uma exceção
  própria que o harness pega e guarda o servidor pelo id do contêiner
  (`pythonDoServidor.ts`). Cada `curl` vira os bytes de um pedido entregues
  ao handler (`atenderNoPython`), e o que ele escreve volta como a resposta;
- **o `print` sem `flush` de um servidor nunca chega ao `docker logs`**, nem
  depois do `stop`: fora de um terminal a saída do Python vai num bloco de 8
  KiB, e o servidor que ficou de pé guarda o bloco. É o mesmo do Docker de
  verdade, e é por isso que o aplicativo de referência escreve `flush=True`;
- **o handler que cai escreve o bloco do socketserver no log e não responde
  nada** — o curl diz `(52) Empty reply from server`. Os seis quadros do
  socketserver e do http.server do 3.12 são fixos (`QUADROS_DO_HANDLER`);
- **o servidor que ouve no 127.0.0.1 de dentro do contêiner não é alcançado
  de fora**: o Docker aceita na porta publicada e a conexão cai, e o curl diz
  `(56) Recv failure: Connection reset by peer`. É o "funciona no contêiner e
  não no navegador" de quem esqueceu o 0.0.0.0.

O `psycopg` é um calço em Python (`pythonDoServidor.ts`) que atravessa para
`dockerBanco.ts` em JSON, e lá o nome do serviço vira o endereço do vizinho
pela rede do projeto. As classes de exceção são as do pacote, escolhidas pelo
SQLSTATE, e as linhas de dentro dele que o traceback de verdade mostra vão
junto (`_trilha_quadros`). Três coisas do banco erram calado se invertidas:

- **o Postgres recusa a conexão enquanto inicializa** (`prontoEm`: dois
  segundos na primeira vez, um quando o volume já tem banco). Durante o
  `initdb` o servidor só ouve o soquete de dentro, e o aplicativo que sobe
  junto cai com `Connection refused` — é o `depends_on` sem `service_healthy`,
  e o `pg_isready` do healthcheck responde pela mesma conta;
- **a senha errada é FATAL do lado de lá**, e só o log do banco diz o porquê,
  com a linha do `pg_hba.conf`. O aplicativo diz que falhou; o banco diz onde
  procurar;
- **o cluster mora no arquivo da pasta dos dados**, lido uma vez por subida e
  gravado a cada comando: duas conexões abertas veem o mesmo, e é ele que
  sobrevive no volume ao `down`.

O `pip` passou a resolver dependências e extras como o de verdade: em
largura, com o caminho de cada pedido no "from", a barra de progresso da roda
de mais de um megabyte, a instalação de quem é pedido antes de quem pede e o
resumo em ordem de nome. O `typing-extensions` é fixado no
`requirements.txt` do aplicativo, porque sem versão o pip traria a mais nova
e o esperado mudaria sozinho.

O traceback desenha o acento a partir da linha **como está no arquivo**, com o
recuo, e não da linha que o 3.14 devolve já aparada: aparada, todo acento de
dentro de uma função saía quatro colunas para a direita. O `raise` não leva
acento, porque no 3.12 a posição dele é a instrução inteira, e o `KeyError` do
`os.environ` mostra o quadro `<frozen os>` do 3.12, sem a linha.

`GERAR_SO="nome|outro"` refaz só os esperados desses casos e guarda os outros
como estão: regravar os cinquenta e tantos casos para acrescentar um levava a
máquina inteira e mudava esperados que ninguém tinha mexido.

**Os nove laboratórios da CC-IE002 são um computador só, com o Docker e o
git.** `LaboratorioDeDocker` é o terminal do bash da CC-IE001 com o Docker e o
git ligados como programas (`externos`), o editor ao lado e uma guia GitHub.
Cada lição parte de um estado do computador do clube (`computadorDaCcIe002.ts`),
com o almoxarifado da CC006 na pasta: o módulo 6 recebe o Dockerfile do 2
pronto, o 7 recebe um projeto montado às pressas com quatro defeitos. O relógio
anda com o da página entre um comando e outro, porque o Postgres leva segundos
para atender e é nesses segundos que o `depends_on` sem condição cai.

As tarefas (`metasDaCcIe002.ts`) leem o que o Docker tem agora e o que a pessoa
fez: o contêiner de pé, o volume com o banco, o `docker logs` lido antes de
mexer. O que o projeto faz se confere **construindo de novo numa sessão
limpa**, com a pasta de agora: a imagem construída e o Dockerfile apagado
depois não valem, porque é o Dockerfile que vai para outra pessoa. A
conferência é guardada pela impressão da pasta, senão cada tecla reconstruiria
a imagem.

**O git do terminal é o 2.43 do Ubuntu 24.04, com os hashes de verdade.**
`gitNoBash.ts` calcula o SHA-1 do blob, da árvore e do commit como o git, e
`gitNoBash.test.ts` compara com o git de verdade: o job `docker` do `ci.yml`
volta antes ao git do noble, porque a imagem do runner traz um mais novo, de
outro arquivo, que escreve o `status` de outro jeito. O bloco de progresso do
push sai, porque depende da rede.

**O GitHub Actions da lição de integração roda de verdade, no simulador.**
`esteiraDoGithub.ts` lê os fluxos de `.github/workflows` a cada push, roda cada
`run:` no bash com `set -eo pipefail` numa máquina nova
(`/home/runner/work/almoxarifado/almoxarifado`) e marca o commit com o sinal.
Três decisões erram calado se invertidas:

- **a máquina chega vazia**: sem o `actions/checkout`, o build não acha o
  Dockerfile, como no GitHub;
- **o fluxo que só constrói fica verde**, e a tarefa reprova assim mesmo: ela
  roda o fluxo duas vezes, com o código como está e com o `banco.py` quebrado
  de propósito, e só fecha se a segunda reprovar;
- **o `python` solto na máquina do runner** ganha uma dica `[simulador]`: o
  Python que se confere é o da imagem, e um fluxo que rodasse os testes fora
  dela conferiria outro programa.

**Empacotar para outra pessoa se confere no computador dela.** A última tarefa
clona o que foi enviado ao GitHub, e não a pasta, e roda os comandos do README
um por um: o Dockerfile salvo e nunca commitado, o `-v` esquecido e o `-i` de
um programa que pergunta reprovam ali, cada um com o motivo dele.

**O exemplo da teoria é a cantina, e o terminal é o do laboratório.**
`exemploComo: 'docker'` mostra as linhas digitadas na pasta da cantina, ou o
arquivo do exemplo — o Dockerfile, o compose.yaml, o .dockerignore — e as
linhas digitadas depois de salvá-lo. As saídas não se escrevem à mão:
`saidasDosExemplosDeDocker.ts` sai do simulador
(`GERAR_EXEMPLOS_DOCKER=1 npx vitest run src/curriculum/exemplosDeDocker.test.ts`),
e `exemplosDeDocker.test.ts` cobra que ele continue escrevendo o mesmo e, no
job `docker`, que o Docker de verdade escreva o mesmo, normalizado. São dois
passos do job, e não um: os dois arquivos limpam o Docker de verdade entre um
caso e outro, e o vitest os rodaria ao mesmo tempo.

A pasta da cantina mora em `cantinaNoDocker.ts`, sem o motor: a lição importa
dali o Dockerfile e o compose que cita, e importar o simulador da lição o
levaria ao pacote de toda tela. Ficam em texto o YAML, que se lê e não se
roda, a máquina virtual e a esteira, que só roda depois de um push.

Escrever os exemplos achou três defeitos do simulador, os três calados:

- **a saída do Python redirecionada pelo `sh` do contêiner sumia.** O arquivo
  que o Python viu ao começar era o que o shell tinha acabado de esvaziar, e
  devolvê-lo depois da saída apagava o que ela tinha escrito nele: o
  `python total.py > resumo.txt` deixava o arquivo vazio. Os arquivos voltam
  antes da saída agora;
- **o `serve_forever` de um `python -c` derrubava o contêiner** em vez de
  deixá-lo de pé, e o servidor que a lição manda ouvir em 127.0.0.1 nem
  chegava a ouvir;
- **o `grep -A`, `-B` e `-C` não faziam nada**, sem erro: a opção era lida e
  ignorada. Elas escrevem o contexto agora, com o `-` no lugar do `:` e o `--`
  entre os grupos e entre os arquivos, conferidas contra o grep 3.11.

E a conferência achou um sorteio do BuildKit: o FROM e o "load build context"
correm juntos, e qualquer um dos dois sai primeiro. `normalizarDocker` põe o
contexto na frente, dos dois lados, antes de refazer os números dos blocos.

**A CC-IE003 põe o almoxarifado num servidor público, e o servidor é simulado.**
O dono da plataforma escolheu: só o almoxarifado da CC006 como projeto, um
servidor simulado e conferido no CI, e o Caddy para o certificado. Um VPS de
verdade por desbravador custaria dinheiro e um cartão de adulto, e o
Let's Encrypt de verdade não se chama de um teste — cada execução gastaria o
limite semanal de alguém. A internet mora em `internet.ts`: as máquinas, a
zona de DNS e a pergunta no meio do comando; `terminalEmRede.ts` é o terminal
que entra de uma máquina na outra, e `programasNaRede.ts` dá a cada máquina o
`docker` dela, o `ssh` e o `curl` que sai pela rede.

**O ssh é o OpenSSH 9.6 do Ubuntu 24.04, e as chaves são de verdade.**
`chavesSsh.ts` monta a chave no formato do OpenSSH, a impressão SHA256 e o
desenho da chave pelo algoritmo do próprio OpenSSH, e o known_hosts embaralha
os nomes com HMAC-SHA1 como o do Ubuntu. Três coisas erram calado se
invertidas: a chave privada que outros leem é **ignorada**, com o aviso de
UNPROTECTED PRIVATE KEY FILE, e o ssh segue para a próxima — copiar a chave
com `echo` para um arquivo novo deixa ela em 0644, e é por isso que o deploy
pela esteira falha; o servidor sem login por senha recusa com
`(publickey)`; e o servidor reconstruído tem outra chave de host, e o ssh
**recusa** com o bloco de REMOTE HOST IDENTIFICATION HAS CHANGED até o
`ssh-keygen -R`. A pergunta pelo host desconhecido para o comando e o refaz
com a resposta, pelo mecanismo de `perguntar`, que por isso só pergunta antes
de mexer em qualquer coisa. `sshDeVerdade.test.ts` compara contra dois
contêineres de `.github/rigs/openssh`, e o OpenSSH termina as linhas com
`\r\n`, que a comparação desfaz.

**O Caddy é o 2.10.2, e quem emite é um Let's Encrypt simulado.**
`caddySimulado.ts` lê o Caddyfile com as frases de erro do adaptador, sobe com
a sequência de log do Caddy de verdade e pede o certificado de cada nome de
site. A autoridade (`Internet.acme`) valida como a de verdade: resolve o nome
pela zona e bate na porta 80 da máquina pelo endereço. O DNS que não aponta,
a porta fechada e a porta de outro contêiner falham, e o Caddy tenta de novo
nos intervalos do certmagic, no ambiente de testes do Let's Encrypt a partir
da segunda tentativa. Quatro decisões erram calado se invertidas:

- **o certificado mora em `/data`, e a imagem não declara VOLUME.** Sem um
  volume ali, cada contêiner novo pede outro, e o sexto da semana para o mesmo
  nome é recusado com o 429 do Let's Encrypt — o site fica sem HTTPS até a
  semana passar, sem nada dizendo isso fora do log;
- **a porta 80 só redireciona**, com o 308 e os cabeçalhos do Caddy, e o
  HTTPS sai em HTTP/2, com os cabeçalhos em minúsculas e em ordem de nome,
  `via` acrescentado e a data no fim quando o upstream não a escreveu;
- **o upstream se acha pelo nome na rede do compose**: o que não está de pé
  dá 502 e a linha `http.log.error` com o "no such host" do resolvedor do
  Docker, e o `localhost` de dentro do contêiner do Caddy é o próprio Caddy;
- **o `caddy reload` recusa a configuração errada inteira** e deixa valendo
  a de antes; é o gesto de trocar sem tirar o site do ar.

As frases de erro do Let's Encrypt de produção (o NXDOMAIN, o 429) são as do
Boulder, e são a única parte que nenhuma trava confere: o Pebble, que é o
servidor de testes do próprio Let's Encrypt e o que o CI tem, escreve com
outras palavras. `caddyDeVerdade.test.ts` sobe o Caddy de verdade com o
Pebble no lugar do Let's Encrypt e o challtestsrv no lugar do DNS público, e
compara a sequência do log e o que o curl escreve. Três coisas saem da
comparação por serem corrida de goroutines no Caddy de verdade: a ordem das
linhas de subida, a limpeza do armazenamento, e por qual desafio ele começa
— começando pelo http-01 e falhando, ele tenta o tls-alpn-01; começando pelo
tls-alpn-01, para ali. E uma quarta, que só apareceu depois de dezenas de
execuções verdes: os dois avisos da porta 80, sem HTTP/2 e sem HTTP/3, saem no
mesmo instante em que o primeiro certificado é pedido, e vão para antes dele.

**A porta publicada tem endereço.** `127.0.0.1:8000:8000` só se alcança da
própria máquina, e é como o aplicativo fica atrás do Caddy sem ninguém de
fora o alcançar por baixo do HTTPS. Esquecer de tirar o `8000:8000` do
compose deixa o almoxarifado aberto em HTTP puro, ao lado do site certo.

**O curl de rede é o 8.5.0, e cada parada tem o erro dela.** `curlNaRede.ts`:
o nome sem registro é `(6)`, o endereço que ninguém tem espera mais de dois
minutos e é `(28)`, a porta sem ninguém é `(7)` na hora, o Caddy sem
certificado para o nome recusa o aperto de mão com `(35)`, e pedir pelo IP
nunca acha certificado. `pedirNaRede` é a mesma porta para o navegador do
laboratório.

**A esteira publica pelo ssh, e as três armadilhas acontecem nela.** O
GitHub Actions simulado entende `${{ secrets.X }}` e `${{ github.sha }}`, o
`needs:` (o trabalho que espera um que falhou é pulado) e põe o runner na
internet simulada, de onde o passo de publicar entra no servidor. O segredo
sai como `***` no log, linha a linha. A chave escrita com `echo` num arquivo
novo fica em 0644 e o ssh a ignora; sem o `ssh-keyscan` no known_hosts, o
runner não tem a quem perguntar e o ssh recusa; e o contexto escrito errado
(`secret.X`) reprova o arquivo inteiro com a linha, como no GitHub — sem isso
ele viraria texto vazio e o erro apareceria lá na frente, com cara de chave
errada.

**O erro de produção da vereda é um código de barras.** O almoxarifado só
confere que a quantidade é dígito, e `7891000315507` é dígito: o Postgres
recusa com "integer out of range", o psycopg levanta `NumericValueOutOfRange`,
ninguém apanha, e o handler cai — o visitante vê uma resposta vazia e o
`docker compose logs` mostra o traceback. O número que não cabe sai com as
duas frases do Postgres: o literal e o parâmetro dizem só "integer out of
range"; o texto convertido diz o valor e a posição.

**O pg_dump e o restauro são os do Postgres 16.16, byte a byte.** `pgDump.ts`
escreve o formato de texto com o `\restrict` de chave sorteada, o `COPY` dos
dados, o `setval` com o número gasto (e não com o maior id) e as restrições
só no fim. O `psql < backup.sql` lê o roteiro como o de verdade: o COPY leva
as linhas até o `\.`, a linha que falha leva o COPY inteiro com o
`CONTEXT:  COPY materiais, line 1`, e o psql **segue** depois de cada erro e
sai com zero. Isso arma a pegadinha do restauro: com o aplicativo já de pé, a
tabela vazia existe, e o restauro diz "already exists" em quase tudo e ainda
assim copia os dados — quem lê só o fim acha que falhou, e quem lê só o
código de saída acha que tudo deu certo.

**A senha do banco mora no volume, e o `.env` só vale na primeira vez.** O
`POSTGRES_PASSWORD` é lido pelo `initdb`, e o volume que já tem banco o
ignora: trocar a senha no `.env` e subir de novo não muda o que o banco
aceita. O simulado guarda a senha no cluster, e só o `ALTER USER ... PASSWORD`
a troca, com a tag `ALTER ROLE` do 16. E o caso que o Docker de verdade
escreveu ensinou a ordem: trocado só o `.env`, o aplicativo **morre ao
subir** — o `criar_tabela()` do começo não entra —, e depois do `ALTER USER`
ele continua morto até outro `up`. A lição de segredos manda fazer nessa
ordem, e o `down -v` que "resolve" recomeça o banco sem o material do clube.

**O mundo da CC-IE003 é um só: o computador de casa, a internet e três
painéis.** `mundoDaImplantacao.ts` tem as máquinas, a zona do domínio
`pioneiros.example` (o domínio reservado, que não é de ninguém), o GitHub que
todas as máquinas veem e os painéis — o do provedor, onde se cadastra a chave
e se cria o servidor; o do domínio, onde se cria o registro A; e os segredos
do GitHub. Os painéis são da plataforma, e não um programa imitado: cada
provedor desenha o seu, e o que eles pedem — a chave pública, o endereço, o
segredo pelo nome — é o que todos pedem. Três decisões erram calado se
invertidas:

- **o git é de cada máquina, e o GitHub é de todas.** Cada máquina tem o seu
  `EstadoDoGit`, com o mesmo objeto de `remotos`: o servidor reconstruído
  chega sem o clone de antes, e o push de casa é o que o servidor puxa;
- **o endereço do servidor novo é o seguinte da lista**, da faixa de
  documentação 203.0.113.0/24: reconstruir é ganhar outro IP, e o registro do
  domínio precisa mudar junto;
- **cada Docker tem a sua semente.** Com a mesma, dois daemons dariam os mesmos
  ids de contêiner, e o servidor do Python de um seria achado pelo outro.

As tarefas não batem no site para conferir. Cada pedido ao almoxarifado vira
uma linha no log dele, e o log é o que a lição 6 manda ler: uma tela que
conferisse batendo poria no log visitas que ninguém fez. O que se confere é o
que ficou no servidor (o disco, os contêineres, o cluster no volume), o que o
GitHub tem e já teve, e o gesto registrado — o `curl` de casa, a visita do
navegador.

**Cada lição parte do mundo que a anterior deixou, montado pelas
referências.** `mundoDaLicao` aplica as referências das lições de antes, e não
um estado escrito à parte: escrito duas vezes, o começo de uma divergiria do fim
da anterior no primeiro ajuste. A lição de segredos acrescenta o que aconteceu
na semana — alguém pôs o `.env` do servidor no repositório com um `git add -f`,
"para ninguém precisar perguntar a senha" —, e é por isso que tirar o arquivo
do main não basta: a senha está nos commits de antes, e quem clonou antes a tem.
A tarefa confere a senha que o **volume** aceita contra todo texto que já passou
por um commit.

E o `git pull` apaga o arquivo que saiu do repositório: o `.env` do servidor,
que estava acompanhado, some na hora em que o main deixa de tê-lo. A tarefa diz
isso quando o servidor fica sem `.env`, porque é a surpresa da lição.

**O `scp -r` copia a pasta, e sem o `-r` recusa com as palavras do OpenSSH.**
"local ... is not a regular file", código 1 e as outras fontes seguem. A lição
do servidor cobra o `git clone`, e a pasta copiada inteira chega sem o `.git` —
sem de onde se atualizar. `sshDeVerdade.test.ts` confere a ida e a volta.

**A cópia só vale se rodou sozinha, e se saiu do servidor.** A lição de backup
confere o gesto do cron, e não o script rodado à mão: a tarefa casa uma
execução do cron que saiu com zero com um dump cujo horário cai nela. Rodar o
`backup.sh` no terminal mostra que ele funciona; só o cron mostra que ele roda
sem ninguém olhando, com o PATH curto e o `%` cortando a linha. O tempo não
anda sozinho até as três da manhã, e por isso a lição tem o relógio do mundo e
os botões de esperar, que andam o relógio de todas as máquinas e rodam o cron
do servidor. E a cópia que só existe no servidor some com ele: a terceira
tarefa pede o arquivo no computador de casa.

**A recuperação se mede contra o relógio, e sem o histórico.** O requisito 6
pede derrubar o serviço por completo e restaurar só pela documentação, sem o
histórico de comandos. A lição começa do Destruir no painel do provedor, o
cronômetro conta dali, e a seta para cima do terminal não devolve nada nessa
lição: o que vale é o `OPERACAO.md` que a pessoa escreveu antes. Restaurar
pede o servidor novo, o registro do domínio apontando para o endereço novo (o
servidor reconstruído ganha outro IP), o banco de volta pelo `psql` e a chave
da esteira cadastrada de novo — sem ela, o próximo push não publica, e o site
parece de volta até a primeira mudança.

**O plano e a apresentação da CC-IE003 são caderno, e o plano é feito de
decisões.** O requisito 2 pede o plano aprovado antes de começar; o caderno
(`propostaDaImplantacao.ts`) tem sete decisões — onde roda, o banco, as
senhas, o endereço, o HTTPS, a publicação e a cópia —, e cada uma traz ao lado
a opção que se escolhe quando o tempo aperta: o banco no contêiner do
aplicativo, a senha no compose, o IP, o certificado autoassinado, o `git pull`
à mão, a cópia que fica no servidor. O examinador devolve com o que cada uma
custa, e não só dizendo que está errada. Implantar antes da aprovação é o
`comecouAntes` da CC006. O projeto é o almoxarifado, e escolhê-lo ainda é um
gesto, porque o requisito diz "um projeto concluído" e o plano diz qual.

Na apresentação, parar os contêineres, o servidor reserva e o vídeo aparecem
como opção e não derrubam nada: o `down` deixa servidor, volume e certificado
de pé, e a reserva restaura sem o manual, que é o que se veio mostrar. A
restauração se escreve um passo por linha, e a ordem se confere: o `.env`
antes de subir, a cópia depois de o banco estar de pé, e o domínio e a chave
da esteira depois de o servidor existir.

As duas lições moram no mesmo tipo `implantacao` das outras sete:
`LicaoDaImplantacao` é a união, e o laboratório desenha o caderno quando a
lição não é do mundo (`ehLicaoDoMundo`). Foi a última vereda anunciada, e o
ajudante `anunciada` saiu de `veredas.ts` com ela.
