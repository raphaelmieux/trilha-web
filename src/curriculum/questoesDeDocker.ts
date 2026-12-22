import type { Question } from '../types';

/*
 * As questões das lições de teoria da CC-IE002 Docker.
 *
 * A definição vale uma vez; depois vêm consequência, discriminação e
 * diagnóstico. Nesta vereda o diagnóstico é quase sempre ler uma linha de
 * comando ou um log e dizer o que aconteceu de verdade: o dado que sumiu com o
 * contêiner, o build que reinstalou tudo, o programa que chegou antes do
 * banco, o fluxo verde que não confere nada.
 *
 * Toda alternativa errada diz por que está errada, no campo `porque`, e a
 * certa não carrega motivo nenhum. Nada de crase nem de asterisco: a questão
 * vai para o `QuestionRenderer`, que imprime texto puro.
 */

export const QUESTOES_DE_DOCKER: Record<string, Question[]> = {
  /* ── Módulo 1 — Imagem e contêiner ── */
  'm1-teoria': [
    {
      id: 'IE2-M1-Q1', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre uma imagem e um contêiner?',
      data: { options: [
        { id: 'a', text: 'A imagem é o pacote; o contêiner é ele rodando.', correct: true },
        { id: 'b', text: 'A imagem é a foto da tela do programa.', porque: 'A imagem é um pacote com o programa e tudo o que ele precisa, e não uma figura.' },
        { id: 'c', text: 'São dois nomes para a mesma coisa.', porque: 'Da mesma imagem saem vários contêineres, e cada um tem a sua camada de escrita.' },
        { id: 'd', text: 'O contêiner é o pacote; a imagem é ele rodando.', porque: 'É o contrário: a imagem fica parada, só de leitura, e o contêiner é o que roda.' },
      ]},
      explanation: 'A imagem é só de leitura. O Docker põe por cima dela uma camada onde o programa escreve e roda o programa isolado: isso é o contêiner.',
    },
    {
      id: 'IE2-M1-Q2', type: 'multiple_choice',
      prompt: 'O que é um registro de imagens?',
      data: { options: [
        { id: 'a', text: 'Um servidor de onde as imagens são baixadas.', correct: true },
        { id: 'b', text: 'A lista dos contêineres que estão rodando.', porque: 'Essa lista é o docker ps. O registro guarda imagens para quem quiser baixá-las.' },
        { id: 'c', text: 'O arquivo onde o contêiner escreve o log.', porque: 'O log é lido com o docker logs. O registro é um servidor, como o Docker Hub.' },
        { id: 'd', text: 'A pasta do computador onde fica o Docker.', porque: 'As imagens baixadas ficam no computador, mas o registro é o servidor de onde elas vêm.' },
      ]},
      explanation: 'O Docker Hub é o registro mais usado. É de lá que vêm o python, o nginx e o postgres.',
    },
    {
      id: 'IE2-M1-Q3', type: 'scenario',
      prompt: 'Um Dockerfile começa com "FROM python". Seis meses depois, o mesmo build passa a falhar. O que mais provavelmente mudou?',
      data: { scenarios: [
        { id: 'a', text: 'A versão do Python que veio na imagem.', correct: true },
        { id: 'b', text: 'O Dockerfile, que se alterou sozinho.', porque: 'O arquivo continua igual. O que muda é o que o nome sem etiqueta aponta no registro.' },
        { id: 'c', text: 'Nada, porque a imagem é sempre a mesma.', porque: 'Sem etiqueta o Docker usa latest, que é a mais nova do dia: a imagem muda sem ninguém pedir.' },
        { id: 'd', text: 'O Docker Hub apagou a imagem python.', porque: 'A imagem continua lá. O que mudou foi qual versão o latest quer dizer.' },
      ]},
      explanation: 'Sem etiqueta, o nome é python:latest. Escrever a etiqueta, como python:3.12-slim, fixa a versão.',
    },
    {
      id: 'IE2-M1-Q4', type: 'multiple_choice',
      prompt: 'Por que um contêiner liga muito mais depressa que uma máquina virtual?',
      data: { options: [
        { id: 'a', text: 'Ele usa o núcleo do sistema que já está rodando.', correct: true },
        { id: 'b', text: 'Ele roda num computador mais rápido.', porque: 'Os dois rodam no mesmo computador. A diferença é o que cada um precisa ligar.' },
        { id: 'c', text: 'Ele não tem arquivos, só o programa.', porque: 'O contêiner tem os arquivos da imagem. O que ele não tem é um sistema operacional próprio para ligar.' },
        { id: 'd', text: 'Ele não fica isolado do resto do computador.', porque: 'O contêiner é isolado: enxerga os próprios arquivos, processos e rede.' },
      ]},
      explanation: 'A máquina virtual imita um computador inteiro e liga um sistema completo. O contêiner divide o núcleo de quem o roda, isolado.',
    },
    {
      id: 'IE2-M1-Q5', type: 'true_false',
      prompt: 'No Windows, os contêineres de Linux rodam dentro de uma máquina virtual Linux pequena que o Docker liga.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O contêiner de Linux precisa de um núcleo Linux, e no Windows quem o fornece é essa máquina virtual.' },
      ]},
      explanation: 'O contêiner depende do núcleo de quem o roda. No Windows e no Mac, o Docker liga um Linux pequeno por baixo.',
    },
    {
      id: 'IE2-M1-Q6', type: 'scenario',
      prompt: 'O nginx roda com "docker run -d nginx:1.27-alpine", sem -p. O navegador não abre nada em localhost. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Nenhuma porta do computador leva ao contêiner.', correct: true },
        { id: 'b', text: 'O -d impede o servidor de atender.', porque: 'O -d só põe o contêiner em segundo plano. O servidor está atendendo, mas só por dentro.' },
        { id: 'c', text: 'O nginx não funciona dentro de contêiner.', porque: 'Ele funciona; só ninguém de fora alcança a porta 80 dele.' },
        { id: 'd', text: 'A imagem alpine não tem navegador.', porque: 'Quem abre é o navegador do computador. O que falta é a porta publicada com o -p.' },
      ]},
      explanation: 'O servidor ouve uma porta dentro do contêiner. O -p 8080:80 é que liga a 8080 do computador à 80 dele.',
    },
    {
      id: 'IE2-M1-Q7', type: 'scenario',
      prompt: 'Depois de "docker stop vitrine", o "docker run --name vitrine ..." recusa com o nome em uso. O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'Apagar o contêiner parado com docker rm.', correct: true },
        { id: 'b', text: 'Parar de novo com docker stop.', porque: 'Ele já está parado. Parado, ele continua existindo e segurando o nome.' },
        { id: 'c', text: 'Apagar a imagem do nginx.', porque: 'O nome é do contêiner, e não da imagem. A imagem pode ficar.' },
        { id: 'd', text: 'Reiniciar o computador.', porque: 'O contêiner parado continua lá depois de reiniciar. Quem o apaga é o docker rm.' },
      ]},
      explanation: 'O stop para e o rm apaga. O --rm no docker run faz o Docker apagar sozinho quando o programa termina.',
    },
    {
      id: 'IE2-M1-Q8', type: 'multiple_choice',
      prompt: 'Para que serve o docker logs?',
      data: { options: [
        { id: 'a', text: 'Para ver o que o programa do contêiner escreveu.', correct: true },
        { id: 'b', text: 'Para listar os contêineres que estão de pé.', porque: 'Isso é o docker ps. O logs mostra a saída do programa de um contêiner.' },
        { id: 'c', text: 'Para entrar no contêiner e digitar comandos.', porque: 'Para rodar um comando num contêiner de pé é o docker exec.' },
        { id: 'd', text: 'Para baixar uma imagem do registro.', porque: 'Quem baixa é o docker pull, ou o docker run quando não acha a imagem.' },
      ]},
      explanation: 'Um contêiner em segundo plano não escreve na tela. O que ele escreveu fica guardado, e o docker logs mostra.',
    },
  ],

  /* ── Módulo 2 — O Dockerfile ── */
  'm2-teoria': [
    {
      id: 'IE2-M2-Q1', type: 'multiple_choice',
      prompt: 'O que é um Dockerfile?',
      data: { options: [
        { id: 'a', text: 'A receita que diz como construir a imagem.', correct: true },
        { id: 'b', text: 'O arquivo onde o contêiner guarda os dados.', porque: 'Dados se guardam num volume. O Dockerfile diz como montar a imagem, passo por passo.' },
        { id: 'c', text: 'A lista das imagens baixadas.', porque: 'Essa lista é o docker images. O Dockerfile é um arquivo do seu projeto.' },
        { id: 'd', text: 'O programa que roda dentro do contêiner.', porque: 'O programa vai para dentro da imagem pelo COPY, mas o Dockerfile é a receita.' },
      ]},
      explanation: 'O FROM diz de onde partir, o WORKDIR onde trabalhar, o COPY o que pôr dentro, o RUN o que fazer ao construir e o CMD o que rodar.',
    },
    {
      id: 'IE2-M2-Q2', type: 'scenario',
      prompt: 'Qual é a diferença entre o RUN e o CMD de um Dockerfile?',
      data: { scenarios: [
        { id: 'a', text: 'O RUN roda ao construir; o CMD, ao rodar o contêiner.', correct: true },
        { id: 'b', text: 'Os dois rodam ao construir a imagem.', porque: 'Só o RUN roda no build. O CMD é o comando que o contêiner roda quando sobe.' },
        { id: 'c', text: 'O RUN é para Python e o CMD para o sistema.', porque: 'Os dois aceitam qualquer comando. A diferença é a hora em que cada um roda.' },
        { id: 'd', text: 'O CMD roda uma vez e o RUN a cada contêiner.', porque: 'É o contrário: o RUN roda uma vez, no build, e o CMD a cada contêiner que sobe.' },
      ]},
      explanation: 'O pip install vai num RUN, porque as bibliotecas ficam na imagem. O programa vai no CMD, porque roda cada vez que alguém sobe o contêiner.',
    },
    {
      id: 'IE2-M2-Q3', type: 'scenario',
      prompt: 'O Dockerfile tem "COPY total.py ." mas o programa lê vendas.csv, que ficou de fora. O que acontece ao rodar?',
      data: { scenarios: [
        { id: 'a', text: 'O programa cai sem achar o vendas.csv.', correct: true },
        { id: 'b', text: 'O Docker copia o vendas.csv sozinho.', porque: 'Só entra na imagem o que o COPY diz. O resto da pasta fica de fora.' },
        { id: 'c', text: 'O build recusa a imagem.', porque: 'O build não sabe o que o programa vai ler. Ele termina, e o erro só aparece ao rodar.' },
        { id: 'd', text: 'O programa lê o arquivo do seu computador.', porque: 'O contêiner enxerga os arquivos da imagem, e não a pasta de quem o roda.' },
      ]},
      explanation: 'O contêiner só tem o que a imagem tem. O que o programa lê precisa entrar por um COPY, ou chegar por um volume.',
    },
    {
      id: 'IE2-M2-Q4', type: 'scenario',
      prompt: 'Um programa que pergunta o nome com input() cai com EOFError ao rodar com "docker run --rm imagem". O que falta?',
      data: { scenarios: [
        { id: 'a', text: 'O -i, que liga o teclado ao contêiner.', correct: true },
        { id: 'b', text: 'O -d, que deixa o contêiner de pé.', porque: 'O -d põe em segundo plano, e aí ninguém digita nada mesmo. O que liga a entrada é o -i.' },
        { id: 'c', text: 'Instalar o input com pip.', porque: 'O input é do próprio Python. Ele cai porque a entrada do contêiner está fechada.' },
        { id: 'd', text: 'O -p, que publica uma porta.', porque: 'A porta é para servidores. O programa que lê o teclado precisa da entrada ligada.' },
      ]},
      explanation: 'Por padrão o contêiner não tem teclado nenhum. O -i liga a entrada dele à do terminal.',
    },
    {
      id: 'IE2-M2-Q5', type: 'multiple_choice',
      prompt: 'Para que serve o .dockerignore?',
      data: { options: [
        { id: 'a', text: 'Para deixar arquivos fora do COPY.', correct: true },
        { id: 'b', text: 'Para o Docker ignorar erros do build.', porque: 'Ele não tem nada a ver com erros. Ele lista o que não vai para dentro da imagem.' },
        { id: 'c', text: 'Para o git não enviar o Dockerfile.', porque: 'Isso seria o .gitignore. O .dockerignore vale para o que o Docker copia.' },
        { id: 'd', text: 'Para apagar as imagens que não se usam.', porque: 'Quem apaga imagem é o docker rmi. O .dockerignore só escolhe o que entra.' },
      ]},
      explanation: 'Com COPY . ., a pasta inteira vai para a imagem. O .dockerignore deixa de fora o .env, o banco de testes e o que mais não for do programa.',
    },
    {
      id: 'IE2-M2-Q6', type: 'true_false',
      prompt: 'Um .env copiado para dentro de uma imagem pública pode ser lido por qualquer pessoa que baixe a imagem.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O que entra na imagem vai junto com ela. Quem a baixa pode abrir qualquer arquivo de dentro.' },
      ]},
      explanation: 'Imagem com senha dentro, num registro público, é senha publicada. Por isso o .env vai no .dockerignore.',
    },
    {
      id: 'IE2-M2-Q7', type: 'multiple_choice',
      prompt: 'O que o WORKDIR /app faz?',
      data: { options: [
        { id: 'a', text: 'Faz os passos seguintes trabalharem em /app.', correct: true },
        { id: 'b', text: 'Copia a pasta do projeto para /app.', porque: 'Quem copia é o COPY. O WORKDIR só diz em que pasta os próximos passos rodam.' },
        { id: 'c', text: 'Liga a pasta do computador a /app.', porque: 'Isso é o -v do docker run. O WORKDIR vale dentro da imagem.' },
        { id: 'd', text: 'Apaga o que havia em /app.', porque: 'Ele cria a pasta se ela não existir, e não apaga nada.' },
      ]},
      explanation: 'Depois do WORKDIR, o COPY . e o CMD trabalham nessa pasta. Ela é criada se ainda não existir.',
    },
    {
      id: 'IE2-M2-Q8', type: 'scenario',
      prompt: 'A pessoa construiu a imagem e depois corrigiu o total.py. O contêiner continua com o defeito. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A imagem tem a cópia de antes; falta construir de novo.', correct: true },
        { id: 'b', text: 'O contêiner lê o total.py da pasta a cada vez.', porque: 'Ele lê a cópia que entrou na imagem no build. A pasta só chega por um -v.' },
        { id: 'c', text: 'O Docker guarda o erro e repete.', porque: 'O Docker não guarda erros. O que ficou velho foi a cópia do programa na imagem.' },
        { id: 'd', text: 'É preciso apagar o Docker e instalar de novo.', porque: 'Basta o docker build de novo, que copia o total.py corrigido.' },
      ]},
      explanation: 'O COPY copia na hora do build. Mudou o programa, constrói a imagem de novo.',
    },
  ],

  /* ── Módulo 3 — Camadas e etiquetas ── */
  'm3-teoria': [
    {
      id: 'IE2-M3-Q1', type: 'multiple_choice',
      prompt: 'O que quer dizer CACHED num passo do docker build?',
      data: { options: [
        { id: 'a', text: 'Que o passo foi reaproveitado do build anterior.', correct: true },
        { id: 'b', text: 'Que o passo falhou e foi pulado.', porque: 'Um passo que falha para o build. O CACHED é o Docker usando o que já tinha.' },
        { id: 'c', text: 'Que o passo vai rodar na próxima vez.', porque: 'Ele não roda agora porque o resultado já estava guardado.' },
        { id: 'd', text: 'Que o passo baixou algo da internet.', porque: 'É o contrário: com o CACHED, nada é baixado nem refeito.' },
      ]},
      explanation: 'Cada instrução vira uma camada guardada. Se nada mudou até ela, o Docker reaproveita.',
    },
    {
      id: 'IE2-M3-Q2', type: 'scenario',
      prompt: 'O Dockerfile tem "COPY . ." antes de "RUN pip install -r requirements.txt". Muda-se uma linha do programa. O que o build seguinte faz?',
      data: { scenarios: [
        { id: 'a', text: 'Reinstala as bibliotecas inteiras.', correct: true },
        { id: 'b', text: 'Reaproveita o pip install do cache.', porque: 'O COPY . . mudou, e todo passo depois de um que muda é refeito, o pip install junto.' },
        { id: 'c', text: 'Copia só a linha que mudou.', porque: 'O Docker refaz a camada inteira do COPY, e todas as que vêm depois dela.' },
        { id: 'd', text: 'Recusa o build, porque a ordem está errada.', porque: 'A ordem funciona, só que é lenta. O build termina reinstalando tudo.' },
      ]},
      explanation: 'Copie primeiro só o requirements.txt e instale; depois copie o resto. Mudar o programa passa a refazer só o último COPY.',
    },
    {
      id: 'IE2-M3-Q3', type: 'true_false',
      prompt: 'Um passo que muda faz o Docker refazer todos os passos que vêm depois dele no Dockerfile.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'Cada camada é feita em cima da anterior. Se uma muda, as de cima não servem mais.' },
      ]},
      explanation: 'Por isso o que muda pouco vai em cima e o que muda muito vai embaixo.',
    },
    {
      id: 'IE2-M3-Q4', type: 'multiple_choice',
      prompt: 'Em "relatorio:1.1", o que é o "1.1"?',
      data: { options: [
        { id: 'a', text: 'A etiqueta, que diz a versão da imagem.', correct: true },
        { id: 'b', text: 'A versão do Docker que construiu.', porque: 'A etiqueta é de quem dá o nome à imagem, e não do Docker.' },
        { id: 'c', text: 'O número de camadas da imagem.', porque: 'É só um nome. Quem escolhe o que ele quer dizer é quem constrói.' },
        { id: 'd', text: 'A porta onde o contêiner vai ouvir.', porque: 'A porta se diz com o -p do docker run, e não no nome da imagem.' },
      ]},
      explanation: 'O nome é repositório e etiqueta, separados por dois-pontos. Cada versão ganha a sua etiqueta.',
    },
    {
      id: 'IE2-M3-Q5', type: 'scenario',
      prompt: 'A pessoa construiu a versão nova com a mesma etiqueta, relatorio:1.0, e ela saiu com defeito. O que aconteceu com a versão anterior?',
      data: { scenarios: [
        { id: 'a', text: 'Ficou sem nome, e o 1.0 aponta para a nova.', correct: true },
        { id: 'b', text: 'Ficou com o nome, e a nova ganhou outro.', porque: 'O nome passa para a imagem que acabou de ser construída. A antiga fica sem etiqueta.' },
        { id: 'c', text: 'As duas convivem com o mesmo nome.', porque: 'Um nome aponta para uma imagem só, e o build o leva para a nova.' },
        { id: 'd', text: 'O Docker recusou o build.', porque: 'O Docker aceita reaproveitar a etiqueta, sem avisar.' },
      ]},
      explanation: 'Para poder voltar, cada versão ganha a sua etiqueta: relatorio:1.0 e relatorio:1.1 lado a lado.',
    },
    {
      id: 'IE2-M3-Q6', type: 'multiple_choice',
      prompt: 'Para que serve o docker push?',
      data: { options: [
        { id: 'a', text: 'Para enviar a imagem a um registro.', correct: true },
        { id: 'b', text: 'Para enviar o código ao GitHub.', porque: 'Isso é o git push. O docker push leva a imagem já construída.' },
        { id: 'c', text: 'Para subir um contêiner em segundo plano.', porque: 'Isso é o docker run com -d.' },
        { id: 'd', text: 'Para baixar a versão nova de uma imagem.', porque: 'Quem baixa é o docker pull. O push faz o caminho contrário.' },
      ]},
      explanation: 'Com a imagem no registro, outra pessoa a baixa com docker pull e roda sem construir nada.',
    },
    {
      id: 'IE2-M3-Q7', type: 'scenario',
      prompt: 'Para enviar ao registro na conta "pioneiros", que nome a imagem precisa ter?',
      data: { scenarios: [
        { id: 'a', text: 'pioneiros/relatorio:1.1', correct: true },
        { id: 'b', text: 'relatorio:1.1/pioneiros', porque: 'A conta vem antes do nome, separada por barra.' },
        { id: 'c', text: 'relatorio:pioneiros', porque: 'Depois dos dois-pontos vem a etiqueta, e não a conta.' },
        { id: 'd', text: 'pioneiros:relatorio', porque: 'Assim o Docker leria pioneiros como repositório e relatorio como etiqueta.' },
      ]},
      explanation: 'O docker tag relatorio:1.1 pioneiros/relatorio:1.1 dá o nome; o docker push o envia.',
    },
    {
      id: 'IE2-M3-Q8', type: 'scenario',
      prompt: 'Uma imagem com a senha do banco dentro foi enviada a um registro público. O que resolve?',
      data: { scenarios: [
        { id: 'a', text: 'Trocar a senha, porque ela já vazou.', correct: true },
        { id: 'b', text: 'Apagar a imagem do registro e pronto.', porque: 'Alguém pode já ter baixado. Apagar não desfaz isso; a senha precisa mudar.' },
        { id: 'c', text: 'Mandar a mesma imagem com outra etiqueta.', porque: 'A imagem continua com a senha dentro, só com outro nome.' },
        { id: 'd', text: 'Nada, porque ninguém olha dentro de imagens.', porque: 'Qualquer um abre os arquivos de uma imagem pública, e há quem procure senhas assim.' },
      ]},
      explanation: 'Segredo publicado é segredo trocado. Para não acontecer, ele fica fora da imagem, no .env e no .dockerignore.',
    },
  ],

  /* ── Módulo 4 — Volumes ── */
  'm4-teoria': [
    {
      id: 'IE2-M4-Q1', type: 'multiple_choice',
      prompt: 'O que é um volume?',
      data: { options: [
        { id: 'a', text: 'Um lugar de guardar que sobrevive ao contêiner.', correct: true },
        { id: 'b', text: 'O tamanho da imagem em megabytes.', porque: 'O tamanho aparece no docker images. O volume é onde os dados ficam guardados.' },
        { id: 'c', text: 'A camada de escrita do contêiner.', porque: 'Essa camada some com o contêiner. O volume é do Docker e fica.' },
        { id: 'd', text: 'Um contêiner que guarda outros contêineres.', porque: 'O volume é uma pasta guardada pelo Docker, fora de qualquer contêiner.' },
      ]},
      explanation: 'O -v caixa:/dados monta o volume caixa em /dados. O que se escreve ali fica guardado para o próximo contêiner.',
    },
    {
      id: 'IE2-M4-Q2', type: 'scenario',
      prompt: 'Um programa grava o banco em /app/dados.db e roda com "docker run --rm". Na segunda vez, o banco está vazio. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O banco ficou na camada do contêiner, que se apagou.', correct: true },
        { id: 'b', text: 'O SQLite apaga o banco ao fechar.', porque: 'O SQLite guarda no arquivo. Quem levou o arquivo foi o --rm, junto com o contêiner.' },
        { id: 'c', text: 'O programa não chamou o commit.', porque: 'Mesmo com o commit, o arquivo some com o contêiner se não estiver num volume.' },
        { id: 'd', text: 'A imagem foi construída de novo.', porque: 'Ninguém construiu nada. Cada contêiner novo começa com o que a imagem tem.' },
      ]},
      explanation: 'O que o contêiner escreve vai para a camada dele. Para ficar, os dados precisam estar num volume.',
    },
    {
      id: 'IE2-M4-Q3', type: 'scenario',
      prompt: 'O contêiner roda com "-v dados:/dados", mas o programa grava o banco em /app. Os dados ficam?',
      data: { scenarios: [
        { id: 'a', text: 'Não, porque só o que vai em /dados fica.', correct: true },
        { id: 'b', text: 'Sim, porque o contêiner tem um volume.', porque: 'O volume guarda só a pasta onde foi montado. O /app continua na camada do contêiner.' },
        { id: 'c', text: 'Sim, porque o Docker copia /app para o volume.', porque: 'O Docker não move nada. O programa precisa gravar na pasta do volume.' },
        { id: 'd', text: 'Não, porque volume só guarda texto.', porque: 'O volume guarda qualquer arquivo. O problema é a pasta.' },
      ]},
      explanation: 'O programa precisa gravar na pasta do volume. Um volume em /dados não guarda nada de quem grava em /app.',
    },
    {
      id: 'IE2-M4-Q4', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre "-v caixa:/dados" e "-v "$PWD:/app""?',
      data: { options: [
        { id: 'a', text: 'O primeiro é um volume; o segundo, uma pasta do computador.', correct: true },
        { id: 'b', text: 'Os dois são volumes com nomes diferentes.', porque: 'Com caminho no lugar do nome, o -v monta uma pasta do computador, e não um volume.' },
        { id: 'c', text: 'O primeiro é só de leitura.', porque: 'Os dois aceitam escrita. A diferença é onde os arquivos moram.' },
        { id: 'd', text: 'O segundo copia a pasta para a imagem.', porque: 'Nada vai para a imagem. A pasta aparece dentro do contêiner enquanto ele roda.' },
      ]},
      explanation: 'O volume é guardado pelo Docker. A pasta montada é a do computador, e os dois lados veem o mesmo arquivo.',
    },
    {
      id: 'IE2-M4-Q5', type: 'true_false',
      prompt: 'Para entregar um programa a outra pessoa, a pasta do computador montada com $PWD é melhor que um volume com nome.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'A pasta montada depende de uma pasta que só existe no seu computador. O volume com nome funciona em qualquer um.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'A pasta montada serve para trabalhar no código. Para guardar dados de um programa entregue, o volume com nome é melhor.',
    },
    {
      id: 'IE2-M4-Q6', type: 'multiple_choice',
      prompt: 'Qual comando lista os volumes?',
      data: { options: [
        { id: 'a', text: 'docker volume ls', correct: true },
        { id: 'b', text: 'docker ps', porque: 'O ps lista os contêineres. Os volumes têm o seu comando.' },
        { id: 'c', text: 'docker images', porque: 'O images lista as imagens.' },
        { id: 'd', text: 'ls /dados', porque: 'Isso lista o que há numa pasta. O docker volume ls diz quais volumes existem.' },
      ]},
      explanation: 'O volume se cria sozinho na primeira vez que é montado, e aparece no docker volume ls.',
    },
    {
      id: 'IE2-M4-Q7', type: 'scenario',
      prompt: 'O programa grava em /dados, montado com "-v vendas:/dados". A pessoa roda de novo com "-v caixa:/dados". O que o programa encontra?',
      data: { scenarios: [
        { id: 'a', text: 'Uma pasta vazia, porque caixa é outro volume.', correct: true },
        { id: 'b', text: 'Os dados de antes, porque a pasta é a mesma.', porque: 'A pasta dentro do contêiner é a mesma, mas o volume montado nela é outro.' },
        { id: 'c', text: 'Um erro, porque o volume não existe.', porque: 'O volume que não existe se cria sozinho, vazio.' },
        { id: 'd', text: 'Os dois volumes juntos.', porque: 'Numa pasta se monta um volume só.' },
      ]},
      explanation: 'O que guarda os dados é o nome do volume. Trocar o nome é começar de um volume vazio.',
    },
    {
      id: 'IE2-M4-Q8', type: 'scenario',
      prompt: 'Com "-v "$PWD:/app"", o programa escreve resumo.txt em /app. Onde o arquivo aparece?',
      data: { scenarios: [
        { id: 'a', text: 'Na pasta do computador, junto do código.', correct: true },
        { id: 'b', text: 'Só dentro do contêiner.', porque: 'A pasta montada é a do computador: o que o contêiner escreve nela aparece lá.' },
        { id: 'c', text: 'Num volume chamado app.', porque: 'Com caminho no -v não há volume. É a própria pasta do computador.' },
        { id: 'd', text: 'Na imagem, para o próximo contêiner.', porque: 'A imagem não muda quando o contêiner escreve.' },
      ]},
      explanation: 'Os dois lados veem o mesmo arquivo. O que se muda na pasta aparece no contêiner na hora, e o contrário também.',
    },
  ],

  /* ── Módulo 5 — YAML ── */
  'm5-teoria': [
    {
      id: 'IE2-M5-Q1', type: 'multiple_choice',
      prompt: 'Como o YAML diz que uma chave está dentro de outra?',
      data: { options: [
        { id: 'a', text: 'Pelo recuo com espaços.', correct: true },
        { id: 'b', text: 'Com chaves, como o JSON.', porque: 'O YAML aceita chaves, mas o jeito dele é o recuo.' },
        { id: 'c', text: 'Com um traço antes da chave.', porque: 'O traço começa um item de lista.' },
        { id: 'd', text: 'Com aspas em volta do nome.', porque: 'As aspas não dizem nada sobre o que está dentro de quê.' },
      ]},
      explanation: 'No YAML, o recuo é a estrutura. O que está mais à direita está dentro da chave de cima.',
    },
    {
      id: 'IE2-M5-Q2', type: 'multiple_choice',
      prompt: 'Qual destas o YAML tem e o JSON não tem?',
      data: { options: [
        { id: 'a', text: 'Comentário com #.', correct: true },
        { id: 'b', text: 'Listas de valores.', porque: 'O JSON tem listas, com colchetes.' },
        { id: 'c', text: 'Números e texto.', porque: 'Os dois têm números e texto.' },
        { id: 'd', text: 'Verdadeiro e falso.', porque: 'O JSON também tem true e false.' },
      ]},
      explanation: 'O JSON não tem comentário nenhum. No YAML, o que vem depois de # é para quem lê.',
    },
    {
      id: 'IE2-M5-Q3', type: 'true_false',
      prompt: 'Todo arquivo JSON também é um arquivo YAML válido.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O YAML aceita as chaves e os colchetes do JSON, então um JSON se lê como YAML sem mudar nada.' },
      ]},
      explanation: 'O contrário não vale: um YAML com comentário ou com recuo não é JSON.',
    },
    {
      id: 'IE2-M5-Q4', type: 'scenario',
      prompt: 'Num arquivo YAML está escrito "versao: 3.10". O que o programa lê?',
      data: { scenarios: [
        { id: 'a', text: 'O número 3,1.', correct: true },
        { id: 'b', text: 'O texto 3.10.', porque: 'Sem aspas, o YAML lê como número, e o zero do fim some.' },
        { id: 'c', text: 'Um erro, porque versão não é número.', porque: 'O YAML não sabe o que é versão. Ele vê um número e lê como número.' },
        { id: 'd', text: 'O número 310.', porque: 'O ponto é a casa decimal. O YAML lê 3,1.' },
      ]},
      explanation: 'Quando o valor é um nome que parece número, vão as aspas: versao: "3.10".',
    },
    {
      id: 'IE2-M5-Q5', type: 'scenario',
      prompt: 'O docker compose up recusa o arquivo com "found character that cannot start any token". O que procurar?',
      data: { scenarios: [
        { id: 'a', text: 'Um Tab no recuo, na linha que o erro diz.', correct: true },
        { id: 'b', text: 'Uma imagem que não existe.', porque: 'Imagem que não existe dá outro erro, ao baixar. Este é do YAML, antes de qualquer coisa.' },
        { id: 'c', text: 'Uma senha errada no .env.', porque: 'A senha só importa depois que o arquivo é lido. O erro diz que ele não foi lido.' },
        { id: 'd', text: 'A internet desligada.', porque: 'O erro é de leitura do arquivo, que acontece sem rede nenhuma.' },
      ]},
      explanation: 'O Tab é proibido no recuo do YAML. O erro diz a linha: olhe nela e na de cima.',
    },
    {
      id: 'IE2-M5-Q6', type: 'multiple_choice',
      prompt: 'Como se escreve uma lista em YAML?',
      data: { options: [
        { id: 'a', text: 'Um item por linha, começando por traço e espaço.', correct: true },
        { id: 'b', text: 'Os itens separados por vírgula numa linha só.', porque: 'Isso funciona dentro de colchetes, à moda do JSON. O jeito do YAML é o traço.' },
        { id: 'c', text: 'Cada item numa chave numerada.', porque: 'Chaves numeradas fazem um mapa, e não uma lista.' },
        { id: 'd', text: 'Os itens entre aspas.', porque: 'As aspas só dizem que o valor é texto.' },
      ]},
      explanation: 'Um item de lista pode ser um valor simples ou um mapa inteiro, como cada produto com nome e preço.',
    },
    {
      id: 'IE2-M5-Q7', type: 'scenario',
      prompt: 'Por que "ports: - "8000:8000"" leva aspas?',
      data: { scenarios: [
        { id: 'a', text: 'Os dois-pontos confundiriam o YAML.', correct: true },
        { id: 'b', text: 'Porque porta é sempre texto.', porque: 'Porta é número. As aspas estão ali por causa dos dois-pontos no meio.' },
        { id: 'c', text: 'Porque o Docker exige aspas em tudo.', porque: 'A maioria dos valores do compose vai sem aspas.' },
        { id: 'd', text: 'Para o valor não virar comentário.', porque: 'O comentário começa com #, e não há # ali.' },
      ]},
      explanation: 'Os dois-pontos são o que separa chave de valor. Num valor que os tem, as aspas evitam a confusão.',
    },
    {
      id: 'IE2-M5-Q8', type: 'true_false',
      prompt: 'No YAML, um espaço a mais no recuo pode mudar o que o arquivo diz sem dar erro nenhum.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O recuo é a estrutura: um espaço a mais pode pôr uma chave dentro de outra, e o arquivo continua válido.' },
      ]},
      explanation: 'O JSON marca a estrutura com pontuação. O YAML marca com o recuo, e por isso o recuo errado às vezes não dá erro: dá outro arquivo.',
    },
  ],

  /* ── Módulo 6 — O compose ── */
  'm6-teoria': [
    {
      id: 'IE2-M6-Q1', type: 'multiple_choice',
      prompt: 'O que o compose.yaml descreve?',
      data: { options: [
        { id: 'a', text: 'Os serviços que sobem juntos, e como.', correct: true },
        { id: 'b', text: 'Os passos para construir uma imagem.', porque: 'Isso é o Dockerfile. O compose diz quais contêineres sobem e com o quê.' },
        { id: 'c', text: 'O código do programa.', porque: 'O programa fica nos arquivos dele. O compose fala dos contêineres.' },
        { id: 'd', text: 'A lista de imagens do registro.', porque: 'O compose cita imagens, mas descreve os serviços do projeto.' },
      ]},
      explanation: 'Cada serviço diz de onde vem, com image ou build, e as portas, variáveis e volumes. O docker compose up sobe todos.',
    },
    {
      id: 'IE2-M6-Q2', type: 'scenario',
      prompt: 'No compose, o serviço web conecta no banco pelo endereço "banco". Por que funciona?',
      data: { scenarios: [
        { id: 'a', text: 'Na rede do projeto, o nome do serviço é o endereço.', correct: true },
        { id: 'b', text: 'Porque o Postgres se chama banco por padrão.', porque: 'O nome vem do serviço que você escreveu no compose, e não do Postgres.' },
        { id: 'c', text: 'Porque banco é um endereço da internet.', porque: 'O nome só vale dentro da rede que o compose cria.' },
        { id: 'd', text: 'Porque os dois rodam no mesmo contêiner.', porque: 'São dois contêineres. O que os liga é a rede do projeto.' },
      ]},
      explanation: 'O compose põe os serviços numa rede só deles, onde cada nome de serviço é um endereço.',
    },
    {
      id: 'IE2-M6-Q3', type: 'scenario',
      prompt: 'Um contêiner rodado com docker run, fora do compose, tenta achar "banco". O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'Não acha, porque está fora da rede do projeto.', correct: true },
        { id: 'b', text: 'Acha, porque todos os contêineres se veem.', porque: 'O docker run cai na rede de fábrica, onde ninguém tem nome.' },
        { id: 'c', text: 'Acha, se o banco estiver de pé.', porque: 'Mesmo de pé, o nome banco só existe dentro da rede do compose.' },
        { id: 'd', text: 'Sobe um banco novo sozinho.', porque: 'O docker run não sobe nada além do contêiner que se pediu.' },
      ]},
      explanation: 'O nome do serviço é endereço só na rede do projeto. Fora dela, a busca pelo nome falha.',
    },
    {
      id: 'IE2-M6-Q4', type: 'scenario',
      prompt: 'O web tem "depends_on: - banco" e cai com "Connection refused" ao subir. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'A lista só espera o contêiner começar, e não o banco atender.', correct: true },
        { id: 'b', text: 'O depends_on não funciona com Postgres.', porque: 'Funciona. Em lista, ele só espera o contêiner do banco começar.' },
        { id: 'c', text: 'A senha do banco está errada.', porque: 'Senha errada é recusa de autenticação. Connection refused é ninguém atendendo ainda.' },
        { id: 'd', text: 'O banco está em outra rede.', porque: 'Está na mesma rede, e o nome se achou. Ele só não aceitava conexão ainda.' },
      ]},
      explanation: 'Com healthcheck no banco e condition: service_healthy no web, o compose espera o banco dizer que está pronto.',
    },
    {
      id: 'IE2-M6-Q5', type: 'multiple_choice',
      prompt: 'Para que serve o healthcheck do serviço do banco?',
      data: { options: [
        { id: 'a', text: 'Para o Docker saber quando o banco atende.', correct: true },
        { id: 'b', text: 'Para reiniciar o computador quando o banco cai.', porque: 'Ele não reinicia nada. Ele é um comando que diz se o serviço está saudável.' },
        { id: 'c', text: 'Para guardar uma cópia do banco.', porque: 'Cópia é com volume e backup. O healthcheck só pergunta se o banco atende.' },
        { id: 'd', text: 'Para trocar a senha de tempos em tempos.', porque: 'A senha não muda. O healthcheck roda o pg_isready de tempos em tempos.' },
      ]},
      explanation: 'O Docker roda o comando do healthcheck de tempos em tempos. Para o Postgres, o pg_isready.',
    },
    {
      id: 'IE2-M6-Q6', type: 'scenario',
      prompt: 'Onde fica a senha do banco num projeto com compose que vai para o GitHub?',
      data: { scenarios: [
        { id: 'a', text: 'No .env, e no compose só o ${SENHA_DO_BANCO}.', correct: true },
        { id: 'b', text: 'No compose.yaml, que é o arquivo do banco.', porque: 'O compose vai para o repositório, e quem o ler vê a senha.' },
        { id: 'c', text: 'No Dockerfile do programa.', porque: 'O Dockerfile também vai para o repositório, e a senha iria para a imagem.' },
        { id: 'd', text: 'No README, para quem for rodar.', porque: 'O README é público. Ele diz como criar o .env, e não a senha.' },
      ]},
      explanation: 'O compose troca o ${SENHA_DO_BANCO} pelo valor do .env. O .env vai no .gitignore e no .dockerignore.',
    },
    {
      id: 'IE2-M6-Q7', type: 'scenario',
      prompt: 'Depois de "docker compose down" e "docker compose up -d", os pratos cadastrados continuam lá. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O banco guarda os dados num volume, que o down não apaga.', correct: true },
        { id: 'b', text: 'O down só para os contêineres, sem apagar.', porque: 'O down apaga os contêineres. O que sobrevive é o volume.' },
        { id: 'c', text: 'O programa guardou uma cópia no computador.', porque: 'Os dados estão no banco, e o banco grava no volume.' },
        { id: 'd', text: 'A imagem do Postgres guarda os dados.', porque: 'A imagem é só de leitura. O que guarda é o volume.' },
      ]},
      explanation: 'O down apaga os contêineres e guarda o volume. O down -v apaga os dois.',
    },
    {
      id: 'IE2-M6-Q8', type: 'true_false',
      prompt: 'O "docker compose down -v" apaga também os volumes, com os dados do banco.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', correct: true },
        { id: 'f', text: 'Falso', porque: 'O -v é justamente o que leva os volumes junto. É como começar o banco do zero, e como perder tudo sem querer.' },
      ]},
      explanation: 'Sem o -v, o volume fica. Com ele, o banco começa vazio na próxima vez.',
    },
  ],

  /* ── Módulo 7 — Diagnosticar ── */
  'm7-teoria': [
    {
      id: 'IE2-M7-Q1', type: 'scenario',
      prompt: 'O docker compose ps -a mostra o web como "exited". Qual é o próximo passo?',
      data: { scenarios: [
        { id: 'a', text: 'Ler o docker compose logs web.', correct: true },
        { id: 'b', text: 'Apagar tudo e subir de novo.', porque: 'Sem saber o motivo, o mesmo erro volta. O log diz o que aconteceu.' },
        { id: 'c', text: 'Mudar o compose.yaml até funcionar.', porque: 'O arquivo quase nunca diz o motivo. Leia antes de mexer.' },
        { id: 'd', text: 'Construir a imagem de novo.', porque: 'Pode não ser a imagem. O log mostra o que o programa escreveu antes de parar.' },
      ]},
      explanation: 'O ps -a diz quem parou; o logs diz por quê.',
    },
    {
      id: 'IE2-M7-Q2', type: 'multiple_choice',
      prompt: 'Num rastro de erro do Python, qual linha ler primeiro?',
      data: { options: [
        { id: 'a', text: 'A última, que diz o que aconteceu.', correct: true },
        { id: 'b', text: 'A primeira, que diz o arquivo.', porque: 'As de cima dizem onde. A última diz qual foi o erro.' },
        { id: 'c', text: 'A do meio, que é a mais longa.', porque: 'O tamanho não diz nada. O erro está na última linha.' },
        { id: 'd', text: 'Nenhuma, porque o rastro é para o computador.', porque: 'O rastro é escrito para quem lê, e a última linha costuma bastar.' },
      ]},
      explanation: 'A última linha diz o tipo do erro e a mensagem. As de cima dizem por onde o programa passou.',
    },
    {
      id: 'IE2-M7-Q3', type: 'scenario',
      prompt: 'O servidor de um contêiner ouve em 127.0.0.1, e a porta está publicada. O curl de fora sai com "Connection reset by peer". Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'Ali 127.0.0.1 é só o próprio contêiner.', correct: true },
        { id: 'b', text: 'A porta publicada está errada.', porque: 'A conexão chegou ao contêiner, e por isso foi cortada lá, e não recusada.' },
        { id: 'c', text: 'O servidor caiu.', porque: 'Ele está de pé, atendendo quem estiver dentro do contêiner.' },
        { id: 'd', text: 'O curl não fala com contêineres.', porque: 'O curl fala com qualquer porta. Quem não atende é o servidor, por ouvir só dentro.' },
      ]},
      explanation: 'O servidor de um contêiner ouve em 0.0.0.0, que são todos os endereços dele.',
    },
    {
      id: 'IE2-M7-Q4', type: 'scenario',
      prompt: 'O programa do contêiner faz print("abriu") e fica esperando pedidos. O docker logs vem vazio. Por quê?',
      data: { scenarios: [
        { id: 'a', text: 'O Python guardou a saída num bloco que não encheu.', correct: true },
        { id: 'b', text: 'O print não funciona dentro de contêiner.', porque: 'Ele funciona; fora de um terminal o Python só junta a saída antes de escrever.' },
        { id: 'c', text: 'O docker logs só mostra erros.', porque: 'O logs mostra a saída e o erro. A linha ainda não tinha saído do Python.' },
        { id: 'd', text: 'O programa não chegou no print.', porque: 'Chegou, mas a linha ficou no bloco do Python esperando encher.' },
      ]},
      explanation: 'Com print(..., flush=True), ou com PYTHONUNBUFFERED=1 no contêiner, a linha sai na hora.',
    },
    {
      id: 'IE2-M7-Q5', type: 'multiple_choice',
      prompt: 'O que o "docker compose exec banco psql" faz?',
      data: { options: [
        { id: 'a', text: 'Abre o cliente do Postgres dentro do contêiner do banco.', correct: true },
        { id: 'b', text: 'Sobe um banco novo.', porque: 'O exec roda um comando num contêiner que já está de pé.' },
        { id: 'c', text: 'Apaga o banco e começa de novo.', porque: 'O psql só conversa com o banco. Nada é apagado.' },
        { id: 'd', text: 'Mostra o log do banco.', porque: 'O log é o docker compose logs banco.' },
      ]},
      explanation: 'Com o psql se vê o que o banco tem de verdade, sem passar pelo programa.',
    },
    {
      id: 'IE2-M7-Q6', type: 'scenario',
      prompt: 'O programa diz que salvou o prato, mas o SELECT no psql não o mostra. Onde está o defeito?',
      data: { scenarios: [
        { id: 'a', text: 'No programa, que não gravou de verdade.', correct: true },
        { id: 'b', text: 'No psql, que mostra dados velhos.', porque: 'O psql lê o banco agora. Se o prato não está lá, ninguém o gravou.' },
        { id: 'c', text: 'No volume, que perdeu o prato.', porque: 'O volume guarda o que o banco grava. O prato não chegou a ser gravado.' },
        { id: 'd', text: 'No Docker, que atrasou a gravação.', porque: 'O Docker não segura gravações. Quem não gravou foi o programa.' },
      ]},
      explanation: 'Quando o programa diz uma coisa e o banco diz outra, o defeito está no programa: por exemplo, um commit que faltou.',
    },
    {
      id: 'IE2-M7-Q7', type: 'true_false',
      prompt: 'Um contêiner que caiu continua aparecendo no docker ps, sem o -a.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O docker ps mostra só os que estão de pé. O parado só aparece com o -a.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O contêiner que caiu some da lista do ps e continua no ps -a, com o estado exited.',
    },
    {
      id: 'IE2-M7-Q8', type: 'scenario',
      prompt: 'O log do web diz "Connection refused" ao conectar no banco, e o banco está de pé. Qual conserto?',
      data: { scenarios: [
        { id: 'a', text: 'Fazer o web esperar o healthcheck do banco.', correct: true },
        { id: 'b', text: 'Trocar a senha do banco.', porque: 'A senha nem chegou a ser conferida. Ninguém atendia a conexão ainda.' },
        { id: 'c', text: 'Pôr o web e o banco no mesmo contêiner.', porque: 'Isso desfaz o que o compose oferece. Basta o web esperar o banco ficar pronto.' },
        { id: 'd', text: 'Publicar a porta do banco com -p.', porque: 'O web fala com o banco pela rede do projeto, sem porta publicada.' },
      ]},
      explanation: 'O Postgres leva alguns segundos para atender. O depends_on com service_healthy espera por isso.',
    },
  ],

  /* ── Módulo 8 — Integração contínua ── */
  'm8-teoria': [
    {
      id: 'IE2-M8-Q1', type: 'multiple_choice',
      prompt: 'O que é integração contínua?',
      data: { options: [
        { id: 'a', text: 'Conferir o código sozinho a cada envio.', correct: true },
        { id: 'b', text: 'Juntar o código de todos numa pasta só.', porque: 'Juntar é o que o git faz. A integração contínua é conferir cada envio automaticamente.' },
        { id: 'c', text: 'Deixar o programa rodando sem parar.', porque: 'Isso é um servidor de pé. A integração contínua roda os testes a cada push.' },
        { id: 'd', text: 'Revisar o código de outra pessoa à mão.', porque: 'Revisar ajuda, mas aqui quem confere é uma máquina, sem ninguém lembrar.' },
      ]},
      explanation: 'O defeito aparece no commit que o trouxe, enquanto quem escreveu ainda lembra o que mudou.',
    },
    {
      id: 'IE2-M8-Q2', type: 'multiple_choice',
      prompt: 'Onde o GitHub Actions procura os fluxos de um repositório?',
      data: { options: [
        { id: 'a', text: 'Na pasta .github/workflows.', correct: true },
        { id: 'b', text: 'No README.md.', porque: 'O README é para pessoas. Os fluxos são arquivos YAML numa pasta própria.' },
        { id: 'c', text: 'No compose.yaml.', porque: 'O compose sobe contêineres. O GitHub lê os fluxos de .github/workflows.' },
        { id: 'd', text: 'No Dockerfile.', porque: 'O Dockerfile constrói a imagem. Quem diz quando construir é o fluxo.' },
      ]},
      explanation: 'Um arquivo YAML por fluxo. O on: push diz que ele roda a cada envio.',
    },
    {
      id: 'IE2-M8-Q3', type: 'scenario',
      prompt: 'Um fluxo tem "run: docker build -t relatorio ." como passo, mas nenhum checkout antes. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O build falha, porque a máquina não tem o código.', correct: true },
        { id: 'b', text: 'O build funciona, porque o GitHub já tem o código.', porque: 'O código está no repositório, mas a máquina do fluxo chega vazia.' },
        { id: 'c', text: 'O fluxo pula o build.', porque: 'O passo roda, e falha por não achar o Dockerfile.' },
        { id: 'd', text: 'O build usa o código do último commit verde.', porque: 'A máquina não guarda nada de antes. Sem checkout, não há código.' },
      ]},
      explanation: 'O primeiro passo é quase sempre o actions/checkout, que traz o repositório para a máquina.',
    },
    {
      id: 'IE2-M8-Q4', type: 'scenario',
      prompt: 'Um fluxo só constrói a imagem, e fica verde. O que isso garante sobre o programa?',
      data: { scenarios: [
        { id: 'a', text: 'Só que a imagem constrói.', correct: true },
        { id: 'b', text: 'Que o programa faz o que deve.', porque: 'Nada conferiu o que o programa faz. Um programa errado também constrói.' },
        { id: 'c', text: 'Que os testes passaram.', porque: 'Nenhum teste rodou. O verde vale o que o fluxo confere.' },
        { id: 'd', text: 'Que o programa já está no ar.', porque: 'Pôr no ar seria entrega contínua, e esse fluxo não faz isso.' },
      ]},
      explanation: 'O sinal verde só vale o que os testes conferem. Por isso o fluxo roda os testes dentro da imagem.',
    },
    {
      id: 'IE2-M8-Q5', type: 'scenario',
      prompt: 'Como provar que o fluxo de verificação de fato reprova um código errado?',
      data: { scenarios: [
        { id: 'a', text: 'Quebrar o código de propósito e ver ficar vermelho.', correct: true },
        { id: 'b', text: 'Esperar alguém achar um defeito.', porque: 'Aí o defeito já passou. A prova é ver o fluxo reprovar antes.' },
        { id: 'c', text: 'Ver que ele ficou verde várias vezes.', porque: 'Um fluxo que não confere nada também fica sempre verde.' },
        { id: 'd', text: 'Ler o arquivo do fluxo.', porque: 'Ler ajuda, mas a prova é vê-lo reprovar um commit errado.' },
      ]},
      explanation: 'Envie um commit com o código quebrado; o fluxo precisa reprovar. Depois conserte e veja voltar ao verde.',
    },
    {
      id: 'IE2-M8-Q6', type: 'multiple_choice',
      prompt: 'Por que rodar os testes dentro da imagem, e não direto na máquina do fluxo?',
      data: { options: [
        { id: 'a', text: 'Para conferir o programa como vai ser entregue.', correct: true },
        { id: 'b', text: 'Porque a máquina do fluxo não tem Python.', porque: 'A máquina tem Python. Mas não o mesmo, nem as mesmas bibliotecas da imagem.' },
        { id: 'c', text: 'Porque é mais rápido.', porque: 'Não é a rapidez. É conferir o mesmo Python, bibliotecas e arquivos da entrega.' },
        { id: 'd', text: 'Porque o GitHub exige.', porque: 'O GitHub aceita os dois. Rodar na imagem é escolha de quem quer conferir a entrega.' },
      ]},
      explanation: 'Um teste que passa no seu computador e falha na imagem achou um arquivo que ficou de fora.',
    },
    {
      id: 'IE2-M8-Q7', type: 'multiple_choice',
      prompt: 'Qual é a diferença entre entrega contínua e implantação contínua?',
      data: { options: [
        { id: 'a', text: 'Na implantação, o próprio fluxo põe no ar.', correct: true },
        { id: 'b', text: 'A entrega roda os testes e a implantação não.', porque: 'As duas vêm depois da conferência. A diferença é quem decide publicar.' },
        { id: 'c', text: 'Uma é do GitHub e a outra do Docker.', porque: 'As duas são jeitos de trabalhar, com qualquer ferramenta.' },
        { id: 'd', text: 'Nenhuma: são dois nomes da mesma coisa.', porque: 'Na entrega, uma pessoa decide a hora de publicar. Na implantação, o fluxo publica sozinho.' },
      ]},
      explanation: 'Na entrega contínua, cada commit aprovado vira uma versão pronta. Na implantação contínua, ela vai ao ar sem ninguém apertar botão.',
    },
    {
      id: 'IE2-M8-Q8', type: 'scenario',
      prompt: 'Num passo "run:" com três comandos, o segundo falha. O que acontece com o terceiro?',
      data: { scenarios: [
        { id: 'a', text: 'Não roda, e o passo falha.', correct: true },
        { id: 'b', text: 'Roda, e o passo fica verde.', porque: 'O primeiro comando que falha para o passo, e o passo que falha para o trabalho.' },
        { id: 'c', text: 'Roda numa máquina nova.', porque: 'Nada recomeça. O passo para ali.' },
        { id: 'd', text: 'O GitHub o roda depois, sozinho.', porque: 'Ninguém roda de novo sem um envio novo, ou alguém pedir.' },
      ]},
      explanation: 'O passo que falha para o trabalho, e o commit ganha o sinal vermelho.',
    },
  ],

  /* ── Módulo 9 — Para outra pessoa ── */
  'm9-teoria': [
    {
      id: 'IE2-M9-Q1', type: 'multiple_choice',
      prompt: 'O que alguém precisa ter instalado para rodar o programa que vem numa imagem?',
      data: { options: [
        { id: 'a', text: 'Só o Docker.', correct: true },
        { id: 'b', text: 'O Python e as bibliotecas do programa.', porque: 'O Python e as bibliotecas vêm dentro da imagem.' },
        { id: 'c', text: 'O mesmo sistema de quem escreveu.', porque: 'O contêiner leva o sistema pequeno dele. Basta o Docker.' },
        { id: 'd', text: 'O código-fonte e um editor.', porque: 'Para rodar basta a imagem, ou o repositório para construí-la.' },
      ]},
      explanation: 'É por isso que a imagem fixa as versões: o programa roda igual em qualquer computador com Docker.',
    },
    {
      id: 'IE2-M9-Q2', type: 'scenario',
      prompt: 'Por que o requirements.txt traz "tabulate==0.9.0", e não só "tabulate"?',
      data: { scenarios: [
        { id: 'a', text: 'Para a imagem sair igual em qualquer dia.', correct: true },
        { id: 'b', text: 'Porque sem a versão o pip recusa.', porque: 'O pip aceita sem versão, e instala a mais nova do dia.' },
        { id: 'c', text: 'Porque a 0.9.0 é a única que existe.', porque: 'Existem outras. A versão fixa é escolha para o resultado não mudar.' },
        { id: 'd', text: 'Para o programa rodar mais depressa.', porque: 'A rapidez não muda. O que muda é a imagem ser a mesma sempre.' },
      ]},
      explanation: 'Sem versão, cada build pode trazer uma biblioteca diferente, e o programa muda sem ninguém mexer nele.',
    },
    {
      id: 'IE2-M9-Q3', type: 'multiple_choice',
      prompt: 'O que um README de um programa em contêiner precisa dizer?',
      data: { options: [
        { id: 'a', text: 'Para que serve, o que é preciso e os comandos.', correct: true },
        { id: 'b', text: 'Só o nome do programa.', porque: 'Quem chega não saberia o que fazer. Os comandos são o mais importante.' },
        { id: 'c', text: 'A senha do banco, para quem for rodar.', porque: 'O README é público. Ele diz como criar o .env, e não a senha.' },
        { id: 'd', text: 'O código inteiro do programa.', porque: 'O código já está no repositório. O README diz como usar.' },
      ]},
      explanation: 'Os comandos vão num bloco, um por linha, exatamente como se digitam: quem lê vai copiar e colar.',
    },
    {
      id: 'IE2-M9-Q4', type: 'scenario',
      prompt: 'O README manda "docker run --rm almoxarifado", e o programa pergunta o nome do material. O que acontece com quem segue?',
      data: { scenarios: [
        { id: 'a', text: 'O programa cai na primeira pergunta.', correct: true },
        { id: 'b', text: 'Funciona, porque o README está certo.', porque: 'Sem o -i, a entrada do contêiner está fechada, e o input cai com EOFError.' },
        { id: 'c', text: 'O Docker pergunta se quer ligar o teclado.', porque: 'O Docker não pergunta. Sem o -i, a entrada fica fechada.' },
        { id: 'd', text: 'O programa espera para sempre.', porque: 'Com a entrada fechada, o input não espera: ele cai.' },
      ]},
      explanation: 'Um comando com um detalhe faltando é um comando que falha no computador de outra pessoa.',
    },
    {
      id: 'IE2-M9-Q5', type: 'scenario',
      prompt: 'O Dockerfile foi salvo e nunca commitado. Outra pessoa clona o repositório e segue o README. O que acontece?',
      data: { scenarios: [
        { id: 'a', text: 'O build falha sem o Dockerfile.', correct: true },
        { id: 'b', text: 'Funciona, porque o arquivo está na sua pasta.', porque: 'Ela recebe o que foi enviado, e não o que está na sua pasta.' },
        { id: 'c', text: 'O GitHub manda o arquivo sozinho.', porque: 'O GitHub só tem o que o push levou.' },
        { id: 'd', text: 'O Docker cria um Dockerfile padrão.', porque: 'O Docker não inventa Dockerfile. Sem ele, o build não tem receita.' },
      ]},
      explanation: 'O git status mostra o que ficou para trás. A prova é seguir o README num computador que não tem nada seu.',
    },
    {
      id: 'IE2-M9-Q6', type: 'true_false',
      prompt: 'Quem clona o repositório recebe também o .env que está no .gitignore.',
      data: { options: [
        { id: 'v', text: 'Verdadeiro', porque: 'O que está no .gitignore não vai para o repositório. É de propósito: o .env tem a senha.' },
        { id: 'f', text: 'Falso', correct: true },
      ]},
      explanation: 'O .env fica de fora, e o README diz como a pessoa cria o dela.',
    },
    {
      id: 'IE2-M9-Q7', type: 'scenario',
      prompt: 'O almoxarifado guarda o banco em /dados, mas o README não traz o -v. Quem segue o README perde o quê?',
      data: { scenarios: [
        { id: 'a', text: 'Os materiais, a cada vez que o contêiner acaba.', correct: true },
        { id: 'b', text: 'Nada, porque o banco fica na imagem.', porque: 'A imagem é só de leitura. Sem volume, o banco fica na camada do contêiner, que some.' },
        { id: 'c', text: 'Só o último material cadastrado.', porque: 'Some o banco inteiro, porque o contêiner inteiro vai embora.' },
        { id: 'd', text: 'O programa, que precisa ser baixado de novo.', porque: 'A imagem continua lá. O que some são os dados.' },
      ]},
      explanation: 'Para um programa que guarda, o README traz o -v com um volume montado na pasta onde ele grava.',
    },
    {
      id: 'IE2-M9-Q8', type: 'multiple_choice',
      prompt: 'Qual é a melhor prova de que outra pessoa consegue rodar o projeto?',
      data: { options: [
        { id: 'a', text: 'Seguir o README num computador sem nada seu.', correct: true },
        { id: 'b', text: 'Rodar de novo no seu computador.', porque: 'O seu computador tem o que ficou para trás. Ele não prova nada para os outros.' },
        { id: 'c', text: 'Ler o README com atenção.', porque: 'Ler não acha o comando que falha. Seguir acha.' },
        { id: 'd', text: 'Ver que o Dockerfile está bem escrito.', porque: 'O Dockerfile pode estar certo e o README esquecer o -v ou o -i.' },
      ]},
      explanation: 'É isso que a esteira faz a cada push: uma máquina vazia, que só recebe o que foi enviado.',
    },
  ],
};
