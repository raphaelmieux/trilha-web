/*
 * A vereda CC-IE002 Docker.
 *
 * ── De onde ela vem ──────────────────────────────────────────────────────
 * O requisito 1 pede a CC006, onde se escreveu o almoxarifado, e a CC-IE001,
 * onde o terminal virou ferramenta. Aqui o programa da CC006 sai do
 * computador de quem o escreveu: vai numa imagem, roda num contêiner, guarda
 * os dados num volume, ganha um banco ao lado, é conferido a cada push e
 * chega a outra pessoa que só tem o Docker.
 *
 * ── O exemplo é a cantina, e não o almoxarifado ──────────────────────────
 * Os nove laboratórios empacotam o almoxarifado. A teoria empacota a cantina
 * — o programa que soma as vendas, o relatório com o tabulate e o cardápio na
 * web, com o Postgres ao lado —, pela regra de toda vereda: o exemplo nunca é
 * o exercício. Cada exemplo de terminal roda no simulador e no Docker 29.9.3
 * de verdade (`exemplosDeDocker.test.ts`).
 *
 * Ficam em texto o YAML, que se lê e não se roda; a máquina virtual, que não
 * se liga num quadro; e a esteira do GitHub, que só roda depois de um push a
 * um servidor que o CI não tem.
 *
 * ── A ordem ──────────────────────────────────────────────────────────────
 * A dos laboratórios: imagem, contêiner e registro, e a máquina virtual (2.1,
 * 2.2, 2.4, 3, 5.1); o Dockerfile (5.2); as camadas e as etiquetas (5.3); o
 * volume (2.3, 5.4); o YAML (4); o compose (5.5); o diagnóstico pelo log; a
 * integração e a entrega contínuas (2.5, 2.6, 6); e o projeto para outra
 * pessoa (7).
 */

import type { ModuloDeVereda, TopicoDeVereda } from './veredas';
import { QUESTOES_DE_DOCKER } from './questoesDeDocker';
import { SAIDAS_DOS_EXEMPLOS_DE_DOCKER } from './saidasDosExemplosDeDocker';
import { COMPOSE_DA_CANTINA, DOCKERFILE_DO_TOTAL } from '../labs/cantinaNoDocker';

const DOCKERFILE_DO_TOTAL_NA_TEORIA = DOCKERFILE_DO_TOTAL;
const DOCKERFILE_DO_RELATORIO_NA_TEORIA = `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY relatorio.py vendas.csv ./
CMD ["python", "relatorio.py"]
`;
const COMPOSE_DA_CANTINA_NA_TEORIA = COMPOSE_DA_CANTINA;
const COMPOSE_DA_CANTINA_COM_TAB = COMPOSE_DA_CANTINA.replace('    image: postgres:16', '\timage: postgres:16');
const COMPOSE_DA_CANTINA_SEM_ESPERAR = COMPOSE_DA_CANTINA.replace('    depends_on:\n      banco:\n        condition: service_healthy\n', '    depends_on:\n      - banco\n');

const comSaida = (t: Omit<TopicoDeVereda, 'exemploSaida'>): TopicoDeVereda =>
  (t.exemploComo === 'docker' ? { ...t, exemploSaida: SAIDAS_DOS_EXEMPLOS_DE_DOCKER[t.id] } : t);

const CAPITULOS: { id: string; topicos: Omit<TopicoDeVereda, 'exemploSaida'>[] }[] = [
  {
    id: 'conteiner',
    topicos: [
      {
        id: 'imagem-e-conteiner',
        titulo: 'Imagem e contêiner',
        resumo: 'A imagem é o pacote; o contêiner é o pacote rodando.',
        explicacao: [
          'Uma **imagem** é um pacote só de leitura com um programa e tudo o que ele precisa para rodar: os arquivos de um sistema pequeno, o Python, as bibliotecas e o próprio programa. A imagem `python:3.12-slim` traz um Debian mínimo com o Python 3.12 instalado.',
          'Um **contêiner** é uma imagem rodando. O Docker pega a imagem, põe por cima dela uma camada onde o programa pode escrever e roda o programa isolado do resto do computador. Da mesma imagem saem quantos contêineres se quiser, e cada um tem a sua camada.',
          'O `docker run` faz as duas coisas de uma vez: cria o contêiner a partir da imagem e roda o comando dentro dele. O `--rm` apaga o contêiner quando o comando termina.',
        ],
        exemplo: `docker images
docker run --rm python:3.12-slim python --version`,
        exemploComo: 'docker',
        marcas: ['imagem', 'contêiner', 'docker run', 'docker images', '--rm'],
      },
      {
        id: 'registro',
        titulo: 'O registro de imagens',
        resumo: 'O lugar de onde as imagens vêm, com nome e etiqueta.',
        explicacao: [
          'Um **registro de imagens** é um servidor que guarda imagens para quem quiser baixá-las. O mais usado é o Docker Hub, e é de lá que vêm o `python`, o `nginx` e o `postgres`.',
          'O nome de uma imagem tem duas partes: o **repositório** e a **etiqueta**, separados por dois-pontos. Em `nginx:1.27-alpine`, o repositório é `nginx` e a etiqueta é `1.27-alpine`. Sem etiqueta, o Docker usa `latest`, que é a mais nova do dia — e o programa muda de versão sem ninguém pedir.',
          'Quando o `docker run` não acha a imagem no computador, ele a baixa do registro sozinho. Depois disso ela fica guardada, e a próxima vez não baixa de novo.',
        ],
        exemplo: 'docker run hello-world',
        exemploComo: 'docker',
        marcas: ['registro', 'Docker Hub', 'etiqueta', 'latest', 'repositório'],
      },
      {
        id: 'maquina-virtual',
        titulo: 'Contêiner não é máquina virtual',
        resumo: 'A máquina virtual imita um computador inteiro; o contêiner divide o sistema de quem o roda.',
        explicacao: [
          'Uma **máquina virtual** imita um computador inteiro: o processador, a memória, o disco. Dentro dela roda um sistema operacional completo, com o próprio núcleo, como se fosse outro computador. Por isso ela demora para ligar e ocupa gigabytes.',
          'Um **contêiner** não imita computador nenhum. Ele roda no mesmo núcleo do sistema de quem o roda, só que isolado: enxerga os próprios arquivos, os próprios processos e a própria rede. Por isso liga em menos de um segundo e a imagem cabe em dezenas de megabytes.',
          'O preço é que o contêiner depende do núcleo de quem o roda. Um contêiner de Linux precisa de um núcleo Linux; no Windows e no Mac, o Docker liga uma máquina virtual Linux pequena por baixo, e os contêineres rodam dentro dela.',
        ],
        atencao: 'Isolado não quer dizer separado de tudo: um contêiner com uma porta publicada ou uma pasta do computador montada alcança o que lhe deram.',
        marcas: ['máquina virtual', 'núcleo', 'isolamento', 'contêiner'],
      },
      {
        id: 'segundo-plano',
        titulo: 'O contêiner que fica de pé',
        resumo: 'O -d, a porta publicada, o ps, o logs, o stop e o rm.',
        explicacao: [
          'Um servidor não termina: ele fica esperando pedidos. Rodado com `-d`, o contêiner fica em segundo plano e o terminal volta.',
          'O servidor ouve uma porta **dentro** do contêiner. O `-p 8080:80` publica: o que chegar na porta 8080 do computador vai para a 80 do contêiner. Sem o `-p`, ninguém de fora alcança o servidor.',
          'O `docker ps` lista os contêineres de pé, e o `docker logs` mostra o que o programa escreveu. O `docker stop` para o contêiner, que continua existindo parado até o `docker rm`.',
        ],
        exemplo: `docker run -d --name vitrine -p 8080:80 nginx:1.27-alpine
sleep 2
curl -s localhost:8080 | head -4
docker ps --format '{{.Names}} {{.Ports}}'
docker stop vitrine
docker rm vitrine`,
        exemploComo: 'docker',
        marcas: ['-d', '-p', 'docker ps', 'docker logs', 'docker stop', 'docker rm', 'porta'],
      },
    ],
  },
  {
    id: 'dockerfile',
    topicos: [
      {
        id: 'dockerfile',
        titulo: 'O Dockerfile',
        resumo: 'A receita da imagem: de onde partir, o que copiar, e o que rodar.',
        explicacao: [
          'O **Dockerfile** é o arquivo que diz como construir a imagem de um programa. Cada linha é uma instrução, em maiúsculas, seguida dos argumentos.',
          '`FROM` diz de que imagem partir — sempre com a etiqueta da versão. `WORKDIR` escolhe a pasta de trabalho dentro da imagem. `COPY` copia arquivos da pasta do projeto para dentro dela. `CMD` diz o comando que o contêiner roda quando ninguém diz outro.',
          'O `docker build -t total .` constrói a imagem e lhe dá o nome `total`. O ponto no fim é a pasta do projeto: é dela que o `COPY` copia.',
        ],
        exemplo: DOCKERFILE_DO_TOTAL_NA_TEORIA,
        exemploArquivo: 'Dockerfile',
        exemploPedidos: ['docker build -q -t total . > /dev/null', 'docker run --rm total'],
        exemploComo: 'docker',
        marcas: ['Dockerfile', 'FROM', 'WORKDIR', 'COPY', 'CMD', 'docker build', '-t'],
      },
      {
        id: 'teclado',
        titulo: 'O teclado do contêiner',
        resumo: 'Sem o -i, o contêiner não tem teclado, e o primeiro input cai.',
        explicacao: [
          'Um programa que pergunta alguma coisa lê o teclado. O contêiner, por padrão, não tem teclado nenhum ligado: o `input()` do Python encontra a entrada fechada e cai com `EOFError`.',
          'O `-i` liga a entrada do contêiner à do terminal. Assim o que se digita, ou o que chega por um cano, chega ao programa de dentro.',
        ],
        exemplo: `docker run --rm python:3.12-slim python -c 'print("Pedido:", input("Produto: "))'
printf 'pastel\\n' | docker run -i --rm python:3.12-slim python -c 'print("Pedido:", input("Produto: "))'`,
        exemploComo: 'docker',
        marcas: ['-i', 'input', 'EOFError', 'entrada'],
      },
      {
        id: 'dockerignore',
        titulo: 'O que não vai para a imagem',
        resumo: 'O .dockerignore tira da cópia o que não é do programa.',
        explicacao: [
          'O `COPY . .` copia a pasta inteira: o programa, e também o que não devia ir — o banco de testes de quem programou, o `.env` com a senha, a pasta `__pycache__`. Quem receber a imagem recebe tudo isso junto.',
          'O **.dockerignore** lista o que o Docker deixa de fora, com o mesmo jeito de escrever do `.gitignore`: um nome por linha, e `*` para qualquer coisa.',
        ],
        exemplo: `.env
*.db
__pycache__/
`,
        exemploArquivo: '.dockerignore',
        exemploPedidos: ['touch rascunho.db', "printf 'FROM python:3.12-slim\\nWORKDIR /app\\nCOPY . .\\n' > Dockerfile", 'docker build -q -t tudo . > /dev/null', 'docker run --rm tudo ls -a'],
        exemploComo: 'docker',
        marcas: ['.dockerignore', 'COPY . .', '.env', 'segredo'],
      },
    ],
  },
  {
    id: 'camadas',
    topicos: [
      {
        id: 'camadas',
        titulo: 'Cada instrução é uma camada',
        resumo: 'O Docker guarda o resultado de cada passo, e refaz só do que mudou para baixo.',
        explicacao: [
          'A imagem é feita de **camadas**, uma por instrução. O Docker guarda cada uma, e no build seguinte reaproveita o que não mudou: o passo sai como `CACHED`.',
          'Mas um passo que muda refaz todos os que vêm depois dele. Se o `COPY . .` vem antes do `pip install`, qualquer linha mudada no programa reinstala as bibliotecas inteiras.',
          'Por isso a ordem importa: primeiro copie só o `requirements.txt` e instale; depois copie o resto. Mudar o programa passa a refazer só o último `COPY`.',
        ],
        exemplo: DOCKERFILE_DO_RELATORIO_NA_TEORIA,
        exemploArquivo: 'Dockerfile',
        exemploPedidos: [
          'docker build -q -t relatorio:1.0 . > /dev/null',
          "echo '# revisado' >> relatorio.py",
          "docker build -t relatorio:1.0 . 2>&1 | grep -B1 CACHED | grep '\\[' | sed 's/^#[0-9]* //' | sort",
          'docker run --rm relatorio:1.0',
        ],
        exemploComo: 'docker',
        marcas: ['camada', 'cache', 'CACHED', 'RUN', 'pip install', 'requirements.txt'],
      },
      {
        id: 'etiquetas',
        titulo: 'Versões com etiquetas',
        resumo: 'A mesma imagem com vários nomes, e duas versões lado a lado.',
        explicacao: [
          'A etiqueta é a versão da imagem: `relatorio:1.0`, `relatorio:1.1`. Construir de novo com a mesma etiqueta faz o nome apontar para a imagem nova, e a antiga fica sem nome.',
          'Para guardar as duas, cada versão ganha a sua etiqueta. Quem roda escolhe qual, e quem achar um defeito na nova volta para a anterior sem construir nada.',
        ],
        exemplo: DOCKERFILE_DO_RELATORIO_NA_TEORIA,
        exemploArquivo: 'Dockerfile',
        exemploPedidos: [
          'docker build -q -t relatorio:1.0 . > /dev/null',
          "sed -i 's/Vendidos/Unidades/' relatorio.py",
          'docker build -q -t relatorio:1.1 . > /dev/null',
          'docker run --rm relatorio:1.0 | head -1',
          'docker run --rm relatorio:1.1 | head -1',
        ],
        exemploComo: 'docker',
        marcas: ['etiqueta', 'versão', '-t', 'docker images'],
      },
      {
        id: 'enviar-ao-registro',
        titulo: 'Enviar a imagem ao registro',
        resumo: 'O docker push leva a imagem; o docker pull a traz em outro computador.',
        explicacao: [
          'Para outra pessoa usar a imagem sem construí-la, ela vai para um registro. O nome passa a dizer de quem é: `pioneiros/relatorio:1.1`. O `docker push` envia; em outro computador, o `docker pull` baixa.',
          'Um registro público é como um repositório público: qualquer um baixa. Imagem com senha dentro, num registro público, é senha publicada.',
        ],
        exemplo: `docker tag relatorio:1.1 pioneiros/relatorio:1.1
docker push pioneiros/relatorio:1.1

# noutro computador:
docker pull pioneiros/relatorio:1.1
docker run --rm pioneiros/relatorio:1.1`,
        exemploComo: 'texto',
        marcas: ['docker push', 'docker pull', 'docker tag', 'registro'],
      },
    ],
  },
  {
    id: 'volume',
    topicos: [
      {
        id: 'camada-do-conteiner',
        titulo: 'O que o contêiner escreve some com ele',
        resumo: 'A camada de escrita é do contêiner, e o --rm a apaga junto.',
        explicacao: [
          'Tudo o que o programa escreve dentro do contêiner vai para a camada dele. Quando o contêiner é apagado, a camada vai junto, e um contêiner novo da mesma imagem começa do zero.',
          'Para um programa que guarda dados — um banco, um arquivo de vendas —, isso quer dizer perder tudo a cada vez que ele roda.',
        ],
        exemplo: `docker run --rm python:3.12-slim sh -c 'echo 14 > /tmp/pasteis.txt'
docker run --rm python:3.12-slim cat /tmp/pasteis.txt`,
        exemploComo: 'docker',
        marcas: ['camada de escrita', '--rm', 'dados'],
      },
      {
        id: 'volume',
        titulo: 'O volume',
        resumo: 'Um lugar de guardar que é do Docker, e não do contêiner.',
        explicacao: [
          'Um **volume** é uma pasta guardada pelo Docker, fora de qualquer contêiner. O `-v caixa:/dados` monta o volume `caixa` na pasta `/dados` do contêiner: o que se escreve ali fica no volume.',
          'O volume se cria sozinho na primeira vez e sobrevive ao contêiner. O próximo contêiner que montar o mesmo volume encontra o que o anterior deixou. O `docker volume ls` lista os volumes.',
          'O programa precisa gravar **na pasta do volume**. Um volume montado em `/dados` não guarda nada de um programa que grava em `/app`.',
        ],
        exemplo: `docker run --rm -v caixa:/dados python:3.12-slim sh -c 'echo 14 > /dados/pasteis.txt'
docker run --rm -v caixa:/dados python:3.12-slim cat /dados/pasteis.txt
docker volume ls`,
        exemploComo: 'docker',
        marcas: ['volume', '-v', 'docker volume ls', 'persistir'],
      },
      {
        id: 'pasta-do-computador',
        titulo: 'A pasta do computador dentro do contêiner',
        resumo: 'O -v com um caminho liga uma pasta do computador, e os dois veem o mesmo arquivo.',
        explicacao: [
          'Com um caminho no lugar do nome, o `-v` monta uma **pasta do computador** dentro do contêiner. O que o contêiner escreve aparece na pasta, e o que se muda na pasta aparece no contêiner na hora.',
          'Serve para trabalhar no código sem construir a imagem a cada mudança. Para guardar os dados de um programa entregue a outra pessoa, o volume com nome é melhor: ele não depende de uma pasta que só existe no seu computador.',
        ],
        exemplo: `docker run --rm -v "$PWD:/app" -w /app python:3.12-slim python total.py
docker run --rm -v "$PWD:/app" -w /app python:3.12-slim sh -c 'python total.py > resumo.txt'
cat resumo.txt`,
        exemploComo: 'docker',
        marcas: ['$PWD', '-v', '-w', 'pasta do computador'],
      },
    ],
  },
  {
    id: 'yaml',
    topicos: [
      {
        id: 'estrutura-do-yaml',
        titulo: 'A estrutura do YAML',
        resumo: 'Chave e valor, listas com traço, e o recuo dizendo o que está dentro do quê.',
        explicacao: [
          'O **YAML** é um jeito de escrever dados para pessoas lerem. Cada linha é uma **chave**, dois-pontos e um **valor**. O que está dentro de outra chave vai recuado, com espaços — nunca com Tab.',
          'Uma **lista** é uma linha por item, cada uma começando por um traço e um espaço. Um item de lista pode ser um valor simples ou um mapa inteiro.',
          'O valor pode ser texto, número, verdadeiro ou falso. As aspas só são necessárias quando o texto confundiria o YAML — um texto com dois-pontos, como `"8000:8000"`.',
        ],
        exemplo: `cantina:
  aberta: true
  produtos:
    - nome: pastel
      preco: 6
    - nome: suco
      preco: 4
  horario: "15:00"`,
        exemploComo: 'texto',
        marcas: ['YAML', 'chave', 'valor', 'lista', 'recuo', 'mapa'],
      },
      {
        id: 'json-e-yaml',
        titulo: 'Três diferenças do JSON',
        resumo: 'O YAML tem comentário, usa recuo em vez de chaves, e lê qualquer JSON.',
        explicacao: [
          '**Comentário.** O YAML aceita comentário: tudo depois de `#` é para quem lê. O JSON não tem comentário nenhum.',
          '**Recuo em vez de pontuação.** O JSON marca a estrutura com chaves, colchetes, vírgulas e aspas em todo nome. O YAML marca com o recuo, e quase não usa aspas. Por isso, no YAML, um espaço a mais ou a menos muda o que o arquivo diz.',
          '**Todo JSON é YAML.** O YAML aceita as chaves e os colchetes do JSON, então um arquivo JSON se lê como YAML sem mudar nada. O contrário não vale: um YAML com comentário ou com recuo não é JSON.',
        ],
        exemplo: `# JSON
{"cantina": {"aberta": true, "produtos": ["pastel", "suco"]}}

# O mesmo, em YAML
cantina:
  aberta: true   # abre no sábado
  produtos:
    - pastel
    - suco`,
        exemploComo: 'texto',
        marcas: ['JSON', 'comentário', '#', 'chaves', 'aspas', 'superconjunto'],
      },
      {
        id: 'tipos-no-yaml',
        titulo: 'O tipo que o YAML adivinha',
        resumo: 'Sem aspas, o YAML decide se é número, texto ou verdadeiro.',
        explicacao: [
          'O YAML lê o valor e decide o tipo sozinho: `6` é número, `pastel` é texto, `true` é verdadeiro. Quase sempre ele acerta.',
          'Mas `versao: 3.10` vira o número 3,1 — o zero do fim some, porque para um número ele não vale nada. E um código como `0012` pode virar 12. Quando o valor é um nome que parece número, ponha aspas: `versao: "3.10"`.',
        ],
        exemplo: `versao: 3.10      # o número 3,1
versao: "3.10"    # o texto 3.10
codigo: "0012"    # o texto, com os zeros`,
        exemploComo: 'texto',
        marcas: ['tipo', 'aspas', 'número', 'texto'],
      },
      {
        id: 'recuo-errado',
        titulo: 'O recuo é a estrutura',
        resumo: 'Um Tab no lugar dos espaços, e o arquivo deixa de ser lido.',
        explicacao: [
          'No YAML o recuo **é** a estrutura, então um recuo errado não é só feio: ele muda o arquivo, ou o torna ilegível. O Tab é proibido, e o erro diz a linha onde o YAML deixou de fazer sentido.',
          'Quando o compose recusa um arquivo, o primeiro lugar a olhar é a linha que o erro diz, e a de cima dela.',
        ],
        exemplo: COMPOSE_DA_CANTINA_COM_TAB,
        exemploArquivo: 'compose.yaml',
        exemploPedidos: ['docker compose up -d'],
        exemploComo: 'docker',
        marcas: ['Tab', 'recuo', 'erro de YAML', 'linha'],
      },
    ],
  },
  {
    id: 'compose',
    topicos: [
      {
        id: 'servicos',
        titulo: 'Dois contêineres num arquivo',
        resumo: 'O compose.yaml descreve os serviços, e um comando sobe todos.',
        explicacao: [
          'Um programa com banco precisa de dois contêineres: o do programa e o do banco. Subi-los à mão é decorar duas linhas compridas com as variáveis, as portas e a rede.',
          'O **compose.yaml** descreve tudo isso num arquivo. Em `services:`, cada serviço tem um nome e diz de onde vem: `image:` para uma imagem pronta, `build:` para construir da pasta. O `docker compose up -d` sobe todos, e o `docker compose down` desce e apaga os contêineres.',
          'O `--wait` faz o comando esperar os serviços ficarem prontos antes de devolver o terminal.',
        ],
        exemplo: COMPOSE_DA_CANTINA_NA_TEORIA,
        exemploArquivo: 'compose.yaml',
        exemploPedidos: [
          'docker compose up -d --build --wait > /dev/null 2>&1',
          "docker compose ps --format '{{.Service}} {{.State}}'",
          'curl -s -d nome=pastel -d preco=6 localhost:8000',
          'curl -s localhost:8000',
          'docker compose down 2> /dev/null',
        ],
        exemploComo: 'docker',
        marcas: ['compose.yaml', 'services', 'image', 'build', 'docker compose up', 'docker compose down', '--wait'],
      },
      {
        id: 'pelo-nome',
        titulo: 'Um serviço acha o outro pelo nome',
        resumo: 'O compose põe os serviços numa rede em que o nome do serviço é o endereço.',
        explicacao: [
          'Os serviços de um compose ficam numa rede só deles, e nela o **nome do serviço é o endereço**. O cardápio chega ao banco escrevendo `banco` onde iria o endereço do servidor.',
          'Fora dessa rede o nome não vale. Um contêiner rodado com `docker run`, sem o compose, não acha `banco` nenhum.',
        ],
        exemplo: COMPOSE_DA_CANTINA_NA_TEORIA,
        exemploArquivo: 'compose.yaml',
        exemploPedidos: [
          'docker compose up -d --build --wait > /dev/null 2>&1',
          "docker compose exec web python -c \"import socket; print(socket.gethostbyname('banco'))\"",
          "docker run --rm python:3.12-slim python -c \"import socket; print(socket.gethostbyname('banco'))\" 2>&1 | tail -1",
          'docker compose down 2> /dev/null',
        ],
        exemploComo: 'docker',
        marcas: ['rede', 'nome do serviço', 'BANCO_HOST', 'DNS'],
      },
      {
        id: 'esperar-o-banco',
        titulo: 'Esperar o banco ficar pronto',
        resumo: 'O healthcheck diz quando o banco atende, e o depends_on espera por ele.',
        explicacao: [
          'O Postgres leva alguns segundos entre o contêiner começar e o banco aceitar conexão. Um programa que chega antes cai com "Connection refused".',
          'O **healthcheck** é um comando que o Docker roda de tempos em tempos para saber se o serviço está saudável; para o Postgres, o `pg_isready`. No serviço do programa, `depends_on` com `condition: service_healthy` faz o compose só subi-lo depois de o banco dizer que está pronto.',
          'O `depends_on` em lista, sem a condição, só espera o contêiner do banco **começar** — que é antes de o banco atender.',
        ],
        exemplo: `services:
  web:
    depends_on:
      banco:
        condition: service_healthy
  banco:
    image: postgres:16
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "cantina", "-d", "cantina"]
      interval: 2s
      retries: 10`,
        exemploComo: 'texto',
        marcas: ['healthcheck', 'depends_on', 'service_healthy', 'pg_isready'],
      },
      {
        id: 'senha-fora',
        titulo: 'A senha fora do arquivo',
        resumo: 'O ${VAR} pede o valor ao .env, e o .env não vai para o repositório.',
        explicacao: [
          'O compose.yaml vai para o repositório, e quem o ler vê o que estiver escrito nele. A senha do banco não pode estar ali.',
          'No lugar dela se escreve `${SENHA_DO_BANCO}`, e o compose troca pelo valor que estiver no arquivo **.env** da pasta. O `.env` entra no `.gitignore` e no `.dockerignore`: ele fica só no computador que roda.',
          'O Postgres guarda a senha na primeira vez que cria o banco, dentro do volume. Mudar a senha depois não muda a do banco que já existe.',
        ],
        exemplo: `# compose.yaml
      POSTGRES_PASSWORD: \${SENHA_DO_BANCO}

# .env, que fica fora do repositório
SENHA_DO_BANCO=caldo-de-cana`,
        exemploComo: 'texto',
        marcas: ['.env', '${VAR}', 'segredo', 'senha', '.gitignore'],
      },
      {
        id: 'volume-do-banco',
        titulo: 'O banco no volume',
        resumo: 'O down apaga os contêineres e guarda o volume; o down -v apaga os dois.',
        explicacao: [
          'O banco guarda tudo em `/var/lib/postgresql/data`. Com um volume com nome montado ali, e declarado em `volumes:` no fim do arquivo, os dados sobrevivem ao `docker compose down`.',
          'O `docker compose down -v` apaga também os volumes: é o jeito de começar o banco do zero, e o jeito de perder tudo sem querer.',
        ],
        exemplo: COMPOSE_DA_CANTINA_NA_TEORIA,
        exemploArquivo: 'compose.yaml',
        exemploPedidos: [
          'docker compose up -d --build --wait > /dev/null 2>&1',
          'curl -s -d nome=suco -d preco=4 localhost:8000',
          'docker compose down 2> /dev/null',
          'docker compose up -d --wait > /dev/null 2>&1',
          'curl -s localhost:8000',
          'docker compose down -v 2> /dev/null',
        ],
        exemploComo: 'docker',
        marcas: ['volume', 'docker compose down -v', 'volumes', 'persistir'],
      },
    ],
  },
  {
    id: 'diagnosticar',
    topicos: [
      {
        id: 'o-log',
        titulo: 'O motivo está no log',
        resumo: 'O ps -a diz que parou; o logs diz por quê.',
        explicacao: [
          'Quando um serviço não funciona, o arquivo quase nunca diz o motivo. O `docker compose ps -a` mostra quem parou, e o `docker compose logs web` mostra o que o programa escreveu antes de parar.',
          'Leia a **última linha** do erro primeiro: é ela que diz o que aconteceu. As de cima dizem onde.',
        ],
        exemplo: COMPOSE_DA_CANTINA_SEM_ESPERAR,
        exemploArquivo: 'compose.yaml',
        exemploPedidos: [
          'docker compose up -d --build > /dev/null 2>&1',
          'sleep 4',
          "docker compose ps -a --format '{{.Service}} {{.State}}'",
          'docker compose logs web | tail -2',
          'docker compose down -v 2> /dev/null',
        ],
        exemploComo: 'docker',
        marcas: ['docker compose logs', 'docker compose ps -a', 'Connection refused', 'última linha'],
      },
      {
        id: 'ouvir-dentro',
        titulo: 'O servidor que ninguém alcança',
        resumo: 'O 127.0.0.1 de dentro do contêiner é só o contêiner.',
        explicacao: [
          'Dentro do contêiner, `127.0.0.1` quer dizer o próprio contêiner. Um servidor que ouve ali atende quem estiver dentro, e mais ninguém: a porta publicada não chega a ele.',
          'O servidor de um contêiner ouve em `0.0.0.0`, que quer dizer "em todos os endereços dele". Do lado de fora a conexão cai assim que chega: o curl sai com o código 56, que é o "Connection reset by peer".',
        ],
        exemplo: `docker run -d --name dentro -p 8001:8000 python:3.12-slim python -c 'from http.server import HTTPServer, SimpleHTTPRequestHandler; HTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler).serve_forever()' > /dev/null
sleep 1
curl -s localhost:8001; echo "código $?"
docker rm -f dentro > /dev/null`,
        exemploComo: 'docker',
        marcas: ['127.0.0.1', '0.0.0.0', 'Connection reset by peer', 'porta'],
      },
      {
        id: 'saida-presa',
        titulo: 'O print que não chega ao log',
        resumo: 'Fora de um terminal, o Python junta a saída num bloco antes de escrever.',
        explicacao: [
          'Num terminal o Python escreve cada linha na hora. Fora dele — e o contêiner em segundo plano está fora — ele junta a saída num bloco e só escreve quando o bloco enche. Um servidor que escreve uma linha e fica esperando nunca enche o bloco, e o log fica vazio.',
          'Resolve-se com `print(..., flush=True)`, ou dando ao contêiner a variável `PYTHONUNBUFFERED=1`.',
        ],
        exemplo: `docker run -d --name preso python:3.12-slim python -c 'from http.server import HTTPServer, BaseHTTPRequestHandler; print("abriu"); HTTPServer(("0.0.0.0", 8000), BaseHTTPRequestHandler).serve_forever()' > /dev/null
docker run -d --name solto -e PYTHONUNBUFFERED=1 python:3.12-slim python -c 'from http.server import HTTPServer, BaseHTTPRequestHandler; print("abriu"); HTTPServer(("0.0.0.0", 8000), BaseHTTPRequestHandler).serve_forever()' > /dev/null
sleep 1
docker logs preso
docker logs solto
docker rm -f preso solto > /dev/null`,
        exemploComo: 'docker',
        marcas: ['flush', 'PYTHONUNBUFFERED', 'buffer', 'docker logs'],
      },
      {
        id: 'perguntar-ao-banco',
        titulo: 'Perguntar direto ao banco',
        resumo: 'O exec roda um comando num contêiner de pé, e o psql fala com o Postgres.',
        explicacao: [
          'O `docker compose exec banco psql` abre o cliente do Postgres dentro do contêiner do banco. Com ele se vê o que o banco tem de verdade, sem passar pelo programa.',
          'Quando o programa diz uma coisa e o banco diz outra, o defeito está no programa.',
        ],
        exemplo: COMPOSE_DA_CANTINA_NA_TEORIA,
        exemploArquivo: 'compose.yaml',
        exemploPedidos: [
          'docker compose up -d --build --wait > /dev/null 2>&1',
          'curl -s -d nome=pipoca -d preco=3 localhost:8000',
          "docker compose exec banco psql -U cantina -d cantina -c 'SELECT * FROM pratos'",
          'docker compose down -v 2> /dev/null',
        ],
        exemploComo: 'docker',
        marcas: ['docker compose exec', 'psql', 'SELECT'],
      },
    ],
  },
  {
    id: 'integracao',
    topicos: [
      {
        id: 'integracao-continua',
        titulo: 'Integração contínua',
        resumo: 'Cada envio ao repositório é conferido sozinho, e o resultado aparece em todo commit.',
        explicacao: [
          '**Integração contínua** é conferir o código toda vez que alguém o envia ao repositório: construir, rodar os testes e dizer se passou. Quem confere é uma máquina, e não uma pessoa lembrando de conferir.',
          'Assim o defeito aparece no commit que o trouxe, enquanto quem o escreveu ainda lembra o que mudou, e não semanas depois, no dia em que alguém precisa do programa funcionando.',
          'No GitHub, o resultado aparece ao lado de cada commit: um sinal verde quando passou, um vermelho quando falhou.',
        ],
        marcas: ['integração contínua', 'CI', 'testes', 'commit', 'push'],
      },
      {
        id: 'o-fluxo',
        titulo: 'O arquivo do fluxo',
        resumo: 'Um YAML em .github/workflows diz quando rodar, onde, e o quê.',
        explicacao: [
          'O GitHub Actions lê os fluxos da pasta `.github/workflows`, um arquivo YAML por fluxo. O `on: push` diz que ele roda a cada envio. Em `jobs:`, cada trabalho diz a máquina em `runs-on:` e os passos em `steps:`.',
          'Cada passo é uma **ação** pronta, em `uses:`, ou um **comando**, em `run:`. A máquina chega vazia: o primeiro passo é quase sempre o `actions/checkout`, que traz o repositório para ela.',
          'Os comandos de um `run:` rodam no bash, e o primeiro que falhar para o passo. O passo que falha para o trabalho, e o commit ganha o sinal vermelho.',
        ],
        exemplo: `name: Verificação
on: push
jobs:
  testes:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Construir a imagem
        run: docker build -t relatorio .
      - name: Rodar os testes dentro dela
        run: docker run --rm relatorio python -m unittest -v`,
        exemploComo: 'texto',
        marcas: ['.github/workflows', 'on: push', 'jobs', 'runs-on', 'steps', 'uses', 'run', 'actions/checkout'],
      },
      {
        id: 'conferir-de-verdade',
        titulo: 'Um fluxo que confere de verdade',
        resumo: 'Verde não quer dizer certo: quer dizer que o que se conferiu passou.',
        explicacao: [
          'Um fluxo que só constrói a imagem fica verde com qualquer código que construa — inclusive o que está errado. O sinal verde só vale o que os testes conferem.',
          'Rodar os testes **dentro da imagem** confere o programa como ele vai ser entregue: o mesmo Python, as mesmas bibliotecas, os mesmos arquivos. Um teste que passa no seu computador e falha na imagem achou um arquivo que ficou de fora.',
          'A prova de que o fluxo funciona é vê-lo ficar vermelho: quebre o código de propósito, envie, e confira se ele reprova.',
        ],
        marcas: ['testes', 'unittest', 'vermelho', 'verde', 'imagem'],
      },
      {
        id: 'entrega-continua',
        titulo: 'Entrega contínua',
        resumo: 'O que passou na conferência fica pronto para ir ao ar, sem passo à mão.',
        explicacao: [
          '**Entrega contínua** é o passo seguinte: todo commit que passa na conferência vira, sozinho, uma versão pronta para ser usada — a imagem construída, etiquetada e enviada ao registro.',
          'Quando o fluxo também põe essa versão no ar, sem ninguém apertar botão, o nome é **implantação contínua**. A diferença é quem decide a hora de publicar: uma pessoa, ou o próprio fluxo.',
          'Nos dois casos o que se ganha é o mesmo: publicar deixa de ser uma tarefa que só uma pessoa sabe fazer, e passa a ser um arquivo que qualquer um lê.',
        ],
        marcas: ['entrega contínua', 'CD', 'implantação contínua', 'registro', 'publicar'],
      },
    ],
  },
  {
    id: 'entregar',
    topicos: [
      {
        id: 'so-o-docker',
        titulo: 'Só o Docker instalado',
        resumo: 'Quem recebe a imagem não instala Python, nem biblioteca, nem nada.',
        explicacao: [
          'Sem contêiner, rodar o programa de outra pessoa é instalar a versão certa do Python, as bibliotecas certas, e descobrir o que faltou pelo erro. Com o contêiner, tudo isso vem dentro da imagem: basta ter o Docker.',
          'É por isso que a imagem fixa as versões — `python:3.12-slim`, `tabulate==0.9.0`. O programa roda igual no computador de quem escreveu, no do clube e na esteira do GitHub.',
        ],
        exemplo: `docker build -q -t total . > /dev/null
docker run --rm total`,
        exemploComo: 'docker',
        marcas: ['dependências', 'versão fixa', 'reprodutível'],
      },
      {
        id: 'o-readme',
        titulo: 'As instruções no README',
        resumo: 'O que é, o que é preciso, e os comandos — num bloco, um por linha.',
        explicacao: [
          'O **README.md** é a primeira coisa que alguém lê no repositório. Ele diz para que serve o programa, o que é preciso ter (só o Docker), e os comandos para construir e rodar.',
          'Os comandos vão num bloco de código, um por linha, exatamente como se digitam: quem lê vai copiar e colar. Um comando com um detalhe faltando — o `-i` de um programa que pergunta, o `-v` de um programa que guarda — é um comando que falha no computador de outra pessoa.',
        ],
        exemplo: `# Cantina

Soma as vendas da cantina, produto por produto.

## O que é preciso

Só o Docker.

## Como rodar

    docker build -t total .
    docker run --rm total`,
        exemploComo: 'texto',
        marcas: ['README.md', 'instruções', 'bloco de código'],
      },
      {
        id: 'computador-limpo',
        titulo: 'O computador de outra pessoa',
        resumo: 'Ela pega o que está no repositório, e não o que está no seu computador.',
        explicacao: [
          'Outra pessoa clona o repositório: ela recebe o que foi **enviado**, e não o que está na sua pasta. O Dockerfile salvo e nunca commitado, o README escrito e nunca enviado, não existem para ela.',
          'O `git status` diz o que ficou para trás. A prova de verdade é seguir o README num computador que não tem nada seu — e é isso que a esteira faz a cada push.',
          'O que fica fora de propósito também fica fora para ela: o `.env` com a senha não vai, e o README diz como criar o dela.',
        ],
        marcas: ['git status', 'clone', 'enviado', '.env'],
      },
    ],
  },
];

const cap = (id: string): TopicoDeVereda[] => CAPITULOS.find(c => c.id === id)!.topicos.map(comSaida);

/** Todos os tópicos, para as travas dos exemplos. */
export const TOPICOS_DE_DOCKER: TopicoDeVereda[] = CAPITULOS.flatMap(c => c.topicos.map(comSaida));

export const MODULOS_DE_DOCKER: ModuloDeVereda[] = [
  {
    id: 'm1',
    titulo: 'Imagem e contêiner',
    resumo: 'O pacote, o pacote rodando, o registro de onde ele vem, e a máquina virtual que ele não é.',
    licoes: [
      {
        id: 'm1-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m1-teoria'], perguntas: 4,
        titulo: 'O programa num pacote',
        resumo: 'Imagem, contêiner, registro, etiqueta, e por que não é máquina virtual.',
        topicos: cap('conteiner'),
      },
      {
        id: 'm1-lab', tipo: 'docker', licao: 'imagem-publica',
        titulo: 'O nginx do clube',
        resumo: 'A primeira imagem, um servidor de pé com a porta publicada, o log, e tudo apagado no fim.',
        verificacoes: ['hello', 'nginx', 'pagina', 'ps', 'logs', 'limpo'],
      },
    ],
  },
  {
    id: 'm2',
    titulo: 'O Dockerfile',
    resumo: 'A receita da imagem de um programa próprio.',
    licoes: [
      {
        id: 'm2-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m2-teoria'], perguntas: 4,
        titulo: 'De onde partir, o que copiar, o que rodar',
        resumo: 'FROM, WORKDIR, COPY e CMD, o -i do teclado e o .dockerignore.',
        topicos: cap('dockerfile'),
      },
      {
        id: 'm2-lab', tipo: 'docker', licao: 'dockerfile',
        titulo: 'O almoxarifado numa imagem',
        resumo: 'O Dockerfile do programa da CC006, sem levar o banco de casa junto.',
        verificacoes: ['base', 'constroi', 'programa', 'sem-banco', 'rodou'],
      },
    ],
  },
  {
    id: 'm3',
    titulo: 'Construir e reconstruir',
    resumo: 'As camadas, o cache e as versões.',
    licoes: [
      {
        id: 'm3-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m3-teoria'], perguntas: 4,
        titulo: 'O que o Docker guarda de um build para o outro',
        resumo: 'Cada instrução uma camada, a ordem que poupa o pip, as etiquetas e o registro.',
        topicos: cap('camadas'),
      },
      {
        id: 'm3-lab', tipo: 'docker', licao: 'camadas',
        titulo: 'O relatório que reinstalava tudo',
        resumo: 'O pip que roda de novo por causa de uma linha, a ordem consertada, e duas versões.',
        verificacoes: ['relatorio', 'reinstala', 'ordem', 'viu-cache', 'versoes'],
      },
    ],
  },
  {
    id: 'm4',
    titulo: 'O volume',
    resumo: 'Os dados que sobrevivem ao contêiner.',
    licoes: [
      {
        id: 'm4-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m4-teoria'], perguntas: 4,
        titulo: 'Onde os dados moram',
        resumo: 'A camada que some, o volume com nome e a pasta do computador.',
        topicos: cap('volume'),
      },
      {
        id: 'm4-lab', tipo: 'docker', licao: 'volume',
        titulo: 'O estoque que sumia',
        resumo: 'O cadastro perdido com o contêiner, e guardado num volume.',
        verificacoes: ['perdeu', 'lugar', 'volume', 'sobreviveu', 'conferido'],
      },
    ],
  },
  {
    id: 'm5',
    titulo: 'YAML',
    resumo: 'A linguagem dos arquivos de configuração, e o que a separa do JSON.',
    licoes: [
      {
        id: 'm5-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m5-teoria'], perguntas: 4,
        titulo: 'Dados para pessoas lerem',
        resumo: 'Chave, lista e recuo; o comentário, o recuo e o JSON dentro do YAML.',
        topicos: cap('yaml'),
      },
      {
        id: 'm5-lab', tipo: 'docker', licao: 'yaml',
        titulo: 'Do JSON para o YAML',
        resumo: 'O mesmo compose reescrito em YAML, com um comentário, e um recuo errado visto.',
        verificacoes: ['json', 'equivalente', 'comentario', 'recuos', 'recuo-errado', 'sobe'],
      },
    ],
  },
  {
    id: 'm6',
    titulo: 'O compose',
    resumo: 'O aplicativo e o banco descritos num arquivo, e subidos juntos.',
    licoes: [
      {
        id: 'm6-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m6-teoria'], perguntas: 4,
        titulo: 'Dois contêineres, um comando',
        resumo: 'Os serviços, o nome como endereço, o healthcheck, a senha no .env e o volume do banco.',
        topicos: cap('compose'),
      },
      {
        id: 'm6-lab', tipo: 'docker', licao: 'orquestrar',
        titulo: 'O almoxarifado na web, com o banco',
        resumo: 'O compose do aplicativo e do Postgres, que espera o banco e guarda a senha fora.',
        verificacoes: ['sobe', 'cadastrou', 'no-banco', 'persiste', 'espera', 'senha'],
      },
    ],
  },
  {
    id: 'm7',
    titulo: 'Quando não funciona',
    resumo: 'O motivo que o arquivo não mostra, e o log mostra.',
    licoes: [
      {
        id: 'm7-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m7-teoria'], perguntas: 4,
        titulo: 'Ler antes de mexer',
        resumo: 'O logs e o ps -a, o 127.0.0.1 de dentro, o print preso e o psql.',
        topicos: cap('diagnosticar'),
      },
      {
        id: 'm7-lab', tipo: 'docker', licao: 'diagnosticar',
        titulo: 'Quatro defeitos pelo log',
        resumo: 'O projeto montado às pressas, consertado pelo que o log diz.',
        verificacoes: ['leu-log', 'espera', 'senha', 'escuta', 'print', 'funciona'],
      },
    ],
  },
  {
    id: 'm8',
    titulo: 'Integração contínua',
    resumo: 'O código conferido a cada push, e o resultado em cada commit.',
    licoes: [
      {
        id: 'm8-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m8-teoria'], perguntas: 4,
        titulo: 'Uma máquina que confere',
        resumo: 'A integração contínua, o arquivo do fluxo, o verde que vale e a entrega contínua.',
        topicos: cap('integracao'),
      },
      {
        id: 'm8-lab', tipo: 'docker', licao: 'integracao',
        titulo: 'O almoxarifado conferido a cada push',
        resumo: 'O fluxo do GitHub que constrói a imagem e roda os testes, reprovando e aprovando.',
        verificacoes: ['enviou', 'fluxo', 'verifica', 'viu-falhar', 'viu-passar'],
      },
    ],
  },
  {
    id: 'm9',
    titulo: 'Para outra pessoa rodar',
    resumo: 'O projeto da CC006 empacotado, com as instruções.',
    licoes: [
      {
        id: 'm9-teoria', tipo: 'teoria',
        questoes: QUESTOES_DE_DOCKER['m9-teoria'], perguntas: 4,
        titulo: 'Só o Docker, e o README',
        resumo: 'O que vem na imagem, o que o README diz, e o que chega a quem clona.',
        topicos: cap('entregar'),
      },
      {
        id: 'm9-lab', tipo: 'docker', licao: 'empacotar',
        titulo: 'O almoxarifado para outra pessoa',
        resumo: 'A imagem, o volume, o README e tudo no GitHub, seguidos num computador limpo.',
        verificacoes: ['imagem', 'dados', 'readme', 'enviado', 'outra-pessoa'],
      },
    ],
  },
];
