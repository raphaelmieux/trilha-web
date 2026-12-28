import { bashC } from './bashSimulado';
import { acharSh, absoluto, arquivoSh, paiDoCaminho, pastaSh, porNo, type Sistema } from './bashSistema';
import { novoDocker, type Docker } from './dockerEstado';
import { IMAGENS_PUBLICAS, imagemPublica } from './dockerImagens';
import { IMAGENS_DO_CI, normalizarDocker, PROJETO, type PassoDoCaso, type PassoFeito } from './dockerDeVerdade';
import { programasDoDocker } from './dockerSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { PythonDoContainer } from './pythonNoContainer';
import { ESPERADOS_DO_DOCKER } from './casosDeDockerEsperados';
import { ALMOXARIFADO_WEB } from './computadorDaCcIe002';

/**
 * Os casos do Docker da CC-IE002, com o que o Docker 29.9.3 de verdade
 * escreve.
 *
 * Cada caso é uma pasta de projeto e as linhas que se digitam nela, uma por
 * vez, e cada linha tem a saída, o erro e o código que o Docker de verdade
 * deu — tirados dele, e não escritos de memória, como os casos do bash e do
 * gcc. Os esperados moram em `casosDeDockerEsperados.ts`, gerados rodando os
 * casos no Docker de verdade e normalizados por `normalizarDocker`.
 * `dockerSimulado.test.ts` roda cada caso no simulador e, no CI, no Docker de
 * verdade, e compara os dois com o que está lá.
 */

export interface CasoDeDocker {
  nome: string;
  /** O nome da pasta do projeto, que é também o nome do projeto do compose. */
  pasta?: string;
  arquivos?: Record<string, string>;
  pastas?: string[];
  passos: PassoDoCaso[];
}

const OLA = { 'app.py': 'print("ola")\n', Dockerfile: 'FROM python:3.12-slim\nWORKDIR /app\nCOPY app.py .\nCMD ["python", "app.py"]\n' };

const ALMOXARIFADO = `import sqlite3, os
os.makedirs("dados", exist_ok=True)
con = sqlite3.connect("dados/almoxarifado.db")
con.execute("CREATE TABLE IF NOT EXISTS materiais (nome TEXT)")
nome = input("Material: ")
con.execute("INSERT INTO materiais VALUES (?)", (nome,))
con.commit()
for (n,) in con.execute("SELECT nome FROM materiais"):
    print("-", n)
`;


/** Um site e um banco, com o volume dos dados e um healthcheck para o --wait saber quando o banco está pronto. */
const SITE_E_BANCO = `services:
  site:
    image: nginx:1.27-alpine
    ports:
      - "8080:80"
  banco:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: segredo
      POSTGRES_USER: clube
    volumes:
      - dados:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "clube"]
      interval: 2s
      retries: 10
volumes:
  dados:
`;


export const CASOS_DOCKER: CasoDeDocker[] = [
  { nome: 'o hello-world', passos: [{ linha: 'docker run hello-world' }] },
  { nome: 'um comando numa Debian', passos: [{ linha: 'docker run --rm python:3.12-slim echo oi' }] },
  { nome: 'o cat que não acha o arquivo', passos: [{ linha: 'docker run --rm python:3.12-slim cat /naoexiste' }] },
  { nome: 'o programa que a imagem não tem', passos: [{ linha: 'docker run --name semexec python:3.12-slim naoexiste' }, { linha: "docker ps -a --format '{{.Names}} {{.Status}}'" }] },
  { nome: 'o hello-world não tem ls', passos: [{ linha: 'docker run --rm hello-world ls' }] },
  { nome: 'o Python que cai', passos: [{ linha: "docker run --rm python:3.12-slim python -c 'print(1/0)'" }] },
  { nome: 'o input sem -i', passos: [{ linha: "docker run --rm python:3.12-slim python -c 'print(input())'" }] },
  { nome: 'o input com -i', passos: [{ linha: "docker run --rm -i python:3.12-slim python -c 'print(input(\"Nome: \"))'", entrada: 'Ana\n' }] },
  { nome: 'o arquivo que não está no contêiner', arquivos: { 'app.py': 'print("ola")\n' }, passos: [{ linha: 'docker run --rm python:3.12-slim python app.py' }] },
  { nome: 'o nome repetido', passos: [{ linha: 'docker run --name um python:3.12-slim true' }, { linha: 'docker run --name um python:3.12-slim true' }, { linha: 'docker rm um' }, { linha: 'docker rm um' }] },
  { nome: 'o nome curto demais', passos: [{ linha: 'docker run --name x python:3.12-slim true' }] },
  { nome: 'a opção que não existe', passos: [{ linha: 'docker run --rm --nome x python:3.12-slim true' }, { linha: 'docker run -z python:3.12-slim' }, { linha: 'docker run --name' }] },
  { nome: 'o run sem imagem', passos: [{ linha: 'docker run' }, { linha: 'docker exec' }, { linha: 'docker logs' }, { linha: 'docker stop' }] },
  { nome: 'o contêiner que não existe', passos: [{ linha: 'docker stop naoexiste' }, { linha: 'docker logs naoexiste' }, { linha: 'docker exec naoexiste ls' }, { linha: 'docker rm naoexiste' }] },
  { nome: 'remover o que está rodando', passos: [{ linha: 'docker run -d --name dorme python:3.12-slim sleep 300' }, { linha: 'docker rm dorme' }, { linha: 'docker rm -f dorme' }] },
  { nome: 'o exec', passos: [
    { linha: 'docker run -d --name dorme python:3.12-slim sleep 300' },
    { linha: 'docker exec dorme echo dentro' },
    { linha: 'docker exec dorme ls /naoexiste' },
    { linha: 'docker exec dorme naoexiste' },
    { linha: 'docker exec -i dorme python -c "print(input())"', entrada: 'pelo exec\n' },
    { linha: 'docker rm -f dorme' },
  ] },
  { nome: 'o exec num contêiner parado', passos: [{ linha: 'docker run --name parado python:3.12-slim true' }, { linha: 'docker exec parado ls 2>&1 | sed "s/[0-9a-f]\\{64\\}/ID/"' }] },
  { nome: 'apagar a imagem que um contêiner usa', passos: [{ linha: 'docker run --name usa python:3.12-slim true' }, { linha: 'docker rmi python:3.12-slim' }] },
  { nome: 'os volumes', passos: [
    { linha: 'docker volume create dados' }, { linha: 'docker volume create dados' }, { linha: 'docker volume ls' },
    { linha: 'docker volume rm dados' }, { linha: 'docker volume rm dados' },
  ] },
  { nome: 'o volume guarda o que o contêiner apagado escreveu', passos: [
    { linha: "docker run --rm -v dados:/dados python:3.12-slim sh -c 'echo guardado > /dados/x.txt'" },
    { linha: 'docker run --rm -v dados:/dados python:3.12-slim cat /dados/x.txt' },
    { linha: "docker run --rm python:3.12-slim sh -c 'echo perdido > /x.txt'" },
    { linha: 'docker run --rm python:3.12-slim cat /x.txt' },
  ] },
  { nome: 'o volume em uso não sai', passos: [{ linha: 'docker run -d --name usa -v v1:/x python:3.12-slim sleep 300' }, { linha: 'docker volume rm v1 2>&1 | sed "s/[0-9a-f]\\{64\\}/ID/"' }, { linha: 'docker rm -f usa' }, { linha: 'docker volume rm v1' }] },
  { nome: 'a pasta do computador dentro do contêiner', arquivos: { 'nota.txt': 'do computador\n' }, passos: [
    { linha: 'docker run --rm -v "$PWD:/app" -w /app python:3.12-slim cat nota.txt' },
    { linha: "docker run --rm -v \"$PWD:/app\" -w /app python:3.12-slim sh -c 'echo do contêiner > volta.txt'" },
    { linha: 'cat volta.txt' },
  ] },
  { nome: 'as variáveis de ambiente', passos: [
    { linha: "docker run --rm -e NOME=Ana python:3.12-slim sh -c 'echo $NOME'" },
    { linha: "docker run --rm -e SO_NOME python:3.12-slim sh -c 'echo \"[$SO_NOME]\"'" },
    { linha: "SO_NOME=oi docker run --rm -e SO_NOME python:3.12-slim sh -c 'echo \"[$SO_NOME]\"'" },
    { linha: "docker run --rm -e PYTHONUNBUFFERED=1 python:3.12-slim python -c 'import os; print(os.environ[\"PYTHONUNBUFFERED\"])'" },
  ] },
  { nome: 'o arquivo de variáveis', arquivos: { '.env': 'SENHA=segredo\n# comentário\nCLUBE=Pioneiros\n' }, passos: [{ linha: "docker run --rm --env-file .env python:3.12-slim sh -c 'echo $CLUBE $SENHA'" }] },
  { nome: 'o lugar de trabalho e o entrypoint', passos: [
    { linha: 'docker run --rm -w /app python:3.12-slim pwd' },
    { linha: 'docker run --rm python:3.12-slim pwd' },
    { linha: 'docker run --rm --entrypoint echo python:3.12-slim oi' },
  ] },
  { nome: 'o que a imagem do Python tem', passos: [
    { linha: 'docker run --rm python:3.12-slim python --version' },
    { linha: 'docker run --rm python:3.12-slim pip --version' },
    { linha: 'docker run --rm python:3.12-slim ls /' },
    { linha: 'docker run --rm python:3.12-slim ls /usr/local/bin' },
    { linha: 'docker run --rm python:3.12-slim cat /etc/os-release' },
    { linha: 'docker run --rm python:3.12-slim whoami' },
    { linha: "docker run --rm python:3.12-slim sh -c 'naoexiste'" },
    { linha: "docker run --rm python:3.12-slim sh -c 'exit 3'" },
    { linha: 'docker run --rm python:3.12-slim env | sort' },
  ] },
  { nome: 'o -it fora de um terminal', passos: [{ linha: "docker run --rm -it python:3.12-slim sh -c 'echo x'" }] },
  { nome: 'o docker sem subcomando conhecido', passos: [{ linha: 'docker --version' }, { linha: 'docker naoexiste' }, { linha: 'docker volume' }, { linha: 'docker volume naoexiste' }] },
  { nome: 'a lista de imagens', passos: [{ linha: 'docker images' }, { linha: 'docker images naoexiste' }] },
  { nome: 'os contêineres parados e os que rodam', passos: [
    { linha: 'docker run --name feito python:3.12-slim echo fim' },
    { linha: 'docker run -d --name dorme python:3.12-slim sleep 300' },
    { linha: "docker ps --format '{{.Names}} {{.Image}} {{.Command}}'" },
    { linha: "docker ps -a --format '{{.Names}} {{.Command}}'" },
    { linha: "docker ps -a --filter name=feito --format '{{.Names}}'" },
    { linha: 'docker ps -aq | wc -l' },
    { linha: 'docker rm -f dorme feito' },
  ] },
  { nome: 'o log de quem escreveu nos dois canais', passos: [
    /* O contêiner leva um instante para sair, e o docker ps logo abaixo o pegaria ainda de pé. */
    { linha: "docker run -d --name canais python:3.12-slim python -c 'import sys; print(\"saida\"); print(\"erro\", file=sys.stderr); sys.exit(3)' > /dev/null", espera: 1500 },
    { linha: 'docker logs canais' },
    { linha: "docker ps -a --format '{{.Names}} {{.Status}}' | sed 's/) .*/)/'" },
    { linha: 'docker start canais' },
    { linha: 'docker logs canais' },
    { linha: 'docker start -a canais' },
  ] },
  { nome: 'o nginx publicado', passos: [
    { linha: 'docker run -d --name site -p 8080:80 nginx:1.27-alpine > /dev/null', espera: 1500 },
    { linha: 'curl -s localhost:8080' },
    { linha: 'curl -s localhost:8080/naoexiste' },
    { linha: 'curl -si localhost:8080/ | head -9 | tr -d "\\r"' },
    { linha: 'curl localhost:8099' },
    { linha: "docker ps --format '{{.Names}} {{.Ports}}'" },
    { linha: 'docker logs site 2>/dev/null' },
    { linha: 'docker stop site' },
    { linha: "docker ps -a --format '{{.Names}} {{.Status}}' | sed 's/) .*/)/'" },
  ] },
  { nome: 'a porta já usada', passos: [
    { linha: 'docker run -d --name um -p 8080:80 nginx:1.27-alpine > /dev/null' },
    { linha: 'docker run -d --name dois -p 8080:80 nginx:1.27-alpine | wc -l' },
    { linha: "docker ps -a --format '{{.Names}} {{.Status}}' | sort" },
    { linha: 'docker run -p 99999:80 python:3.12-slim true' },
  ] },
  { nome: 'a página do computador no nginx', arquivos: { 'site/index.html': '<h1>Clube Pioneiros</h1>\n' }, passos: [
    { linha: 'docker run -d --name site -p 8080:80 -v "$PWD/site:/usr/share/nginx/html" nginx:1.27-alpine > /dev/null', espera: 1500 },
    { linha: 'curl -s localhost:8080' },
    { linha: "echo '<h1>Mudou</h1>' > site/index.html" },
    { linha: 'curl -s localhost:8080' },
  ] },
  { nome: 'o build de um programa', arquivos: OLA, passos: [
    { linha: 'docker build -t ola .' },
    { linha: 'docker run --rm ola' },
    { linha: 'docker build -t ola .' },
    { linha: "echo 'print(\"ola 2\")' > app.py" },
    { linha: 'docker build -t ola .' },
    { linha: 'docker run --rm ola' },
  ] },
  { nome: 'o build quieto e o rmi', arquivos: OLA, passos: [{ linha: 'docker build -q -t ola . | sed "s/[0-9a-f]\\{64\\}/H/"' }, { linha: 'docker rmi ola' }, { linha: 'docker rmi ola' }] },
  { nome: 'a instrução escrita errado', arquivos: { Dockerfile: 'FROM python:3.12-slim\nCOPI app.py .\n' }, passos: [{ linha: 'docker build -t ola .' }] },
  { nome: 'o WORKDIR sem pasta', arquivos: { Dockerfile: 'FROM python:3.12-slim\nWORKDIR\n' }, passos: [{ linha: 'docker build -t ola .' }] },
  { nome: 'o COPY do que não existe', arquivos: { Dockerfile: 'FROM python:3.12-slim\nCOPY falta.py .\n' }, passos: [{ linha: 'docker build -t ola .' }] },
  { nome: 'o RUN que falha', arquivos: { Dockerfile: 'FROM python:3.12-slim\nWORKDIR /app\nRUN echo um && false\nCOPY . .\n' }, passos: [{ linha: 'docker build -t ola .' }] },
  { nome: 'o RUN que escreve muito', arquivos: { Dockerfile: 'FROM python:3.12-slim\nRUN for i in 1 2 3 4 5 6 7 8 9 10 11 12; do echo linha $i; done; exit 1\n' }, passos: [{ linha: 'docker build -t ola .' }] },
  { nome: 'o build sem Dockerfile e sem pasta', passos: [{ linha: 'docker build -t ola .' }, { linha: 'docker build -t ola semdir' }, { linha: 'docker build' }] },
  { nome: 'o CMD em forma de shell', arquivos: { Dockerfile: 'FROM python:3.12-slim\nCMD python app.py\n' }, passos: [{ linha: 'docker build -t shell .' }, { linha: 'docker run --rm shell' }] },
  { nome: 'o CMD em JSON quebrado', arquivos: { Dockerfile: 'FROM python:3.12-slim\nCMD ["python", "app.py"\n' }, passos: [{ linha: 'docker build -q -t quebrado . > /dev/null' }, { linha: 'docker run --rm quebrado' }] },
  { nome: 'a ordem que aproveita o cache', arquivos: {
    'app.py': 'print("ola")\n', 'requirements.txt': '', '.env': 'SENHA=segredo\n', '.dockerignore': '.env\n',
    Dockerfile: 'FROM python:3.12-slim\nENV PYTHONUNBUFFERED=1\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nEXPOSE 8000\nCMD ["python", "app.py"]\n',
  }, passos: [
    { linha: 'docker build -t ola .' },
    { linha: "echo 'print(\"ola 2\")' > app.py" },
    { linha: 'docker build -t ola .' },
    { linha: 'docker run --rm ola ls -a' },
    { linha: 'docker run --rm ola' },
  ] },
  { nome: 'o -f com outro Dockerfile', arquivos: { 'Dockerfile.ruim': 'FROM python:3.12-slim\nRUN false\n' }, passos: [{ linha: 'docker build -f Dockerfile.ruim -t ruim .' }] },
  { nome: 'o programa que guarda no volume', arquivos: { 'app.py': ALMOXARIFADO, Dockerfile: 'FROM python:3.12-slim\nWORKDIR /app\nCOPY app.py .\nCMD ["python", "app.py"]\n' }, passos: [
    { linha: 'docker build -q -t almox . > /dev/null' },
    { linha: 'docker run --rm -i almox', entrada: 'Barraca\n' },
    { linha: 'docker run --rm -i almox', entrada: 'Lanterna\n' },
    { linha: 'docker run --rm -i -v almox-dados:/app/dados almox', entrada: 'Barraca\n' },
    { linha: 'docker run --rm -i -v almox-dados:/app/dados almox', entrada: 'Lanterna\n' },
    { linha: 'docker run --rm almox' },
  ] },
  { nome: 'o Postgres sem senha', passos: [{ linha: 'docker run --rm postgres:16' }] },
  { nome: 'o Postgres e o volume dele', passos: [
    { linha: 'docker run -d --name banco -e POSTGRES_PASSWORD=senha -v pgdados:/var/lib/postgresql/data postgres:16 > /dev/null', espera: 8000 },
    { linha: 'docker logs banco 2>/dev/null' },
    { linha: "docker logs banco 2>&1 >/dev/null | grep -c 'ready to accept connections'" },
    { linha: 'docker stop banco' },
    { linha: 'docker rm banco' },
    { linha: 'docker run -d --name banco -e POSTGRES_PASSWORD=senha -v pgdados:/var/lib/postgresql/data postgres:16 > /dev/null', espera: 4000 },
    { linha: 'docker logs banco 2>/dev/null' },
    { linha: "docker run --rm -v pgdados:/dados python:3.12-slim cat /dados/PG_VERSION" },
  ] },
  { nome: 'o sleep que ignora o stop', passos: [{ linha: 'docker run -d --name dorme python:3.12-slim sleep 300 > /dev/null' }, { linha: 'docker stop dorme' }, { linha: "docker ps -a --format '{{.Names}} {{.Status}}' | sed 's/) .*/)/'" }] },
  /* ── docker compose ─────────────────────────────────────────────────────── */
  { nome: 'o compose sobe, para e desce', arquivos: { 'compose.yaml': SITE_E_BANCO }, passos: [
    { linha: 'docker compose up -d --wait' },
    { linha: 'docker compose ps' },
    { linha: 'docker network ls' },
    { linha: 'docker volume ls' },
    { linha: 'curl -s localhost:8080 | head -4' },
    { linha: 'docker compose stop' },
    { linha: 'docker compose start' },
    { linha: 'docker compose down' },
    { linha: 'docker volume ls' },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'o volume do compose sobrevive ao down', arquivos: { 'compose.yaml': SITE_E_BANCO }, passos: [
    { linha: 'docker compose up -d --wait' },
    { linha: 'docker compose down' },
    { linha: 'docker compose up -d --wait' },
    { linha: 'docker compose logs banco | grep -c "Skipping initialization"' },
    { linha: 'docker compose down -v' },
    { linha: 'docker volume ls' },
  ] },
  { nome: 'o YAML que o compose recusa', arquivos: {
    'chave.yaml': 'services:\n  web:\n    imagem: nginx:1.27-alpine\n',
    'recuo.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n     ports:\n      - "8080:80"\n',
    'tab.yaml': 'services:\n  web:\n\timage: nginx:1.27-alpine\n',
    'lista.yaml': 'services:\n  web:\n    ports:\n    - 80\n   - 90\n',
    'aspas.yaml': 'services:\n  web:\n    image: "nginx\n',
    'repetida.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    environment:\n      - A=1\n    environment:\n      - B=2\n',
    'topo.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\nservices:\n  b:\n    image: x\n',
    'servicos.yaml': 'servicos:\n  web:\n    image: nginx:1.27-alpine\n',
    'portas.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    ports: "8080:80"\n',
    'ambiente.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    environment: A=1\n',
    'vazio.yaml': '',
  }, passos: ['chave', 'recuo', 'tab', 'lista', 'aspas', 'repetida', 'topo', 'servicos', 'portas', 'ambiente', 'vazio'].map(n => ({ linha: `docker compose -f ${n}.yaml up -d` })) },
  { nome: 'o projeto que o compose não monta', arquivos: {
    'semimagem.yaml': 'services:\n  web:\n    ports:\n      - "8080:80"\n',
    'dependencia.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    depends_on:\n      - banco\n',
    'volume.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    volumes:\n      - dados:/x\n',
    'porta.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    ports:\n      - 8080:80:90\n',
    'envfile.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    env_file: falta.env\n',
  }, passos: [
    ...['semimagem', 'dependencia', 'volume', 'porta', 'envfile'].map(n => ({ linha: `docker compose -f ${n}.yaml up -d` })),
    { linha: 'docker compose up -d' },
    { linha: 'docker compose ps' },
  ] },
  { nome: 'a variável que falta e a que vem do .env', arquivos: {
    'compose.yaml': 'services:\n  site:\n    image: nginx:1.27-alpine\n    ports:\n      - "${PORTA:-8080}:80"\n    environment:\n      SENHA: ${SENHA}\n      CLUBE: $CLUBE\n',
    '.env': 'CLUBE=Pioneiros\n',
  }, passos: [
    { linha: 'docker compose up -d' },
    { linha: "docker compose exec site sh -c 'echo $SENHA-$CLUBE'" },
    { linha: 'PORTA=9090 docker compose up -d' },
    { linha: 'docker compose ps' },
    { linha: 'SENHA=x docker compose down' },
  ] },
  { nome: 'o atributo version', arquivos: { 'compose.yaml': 'version: "3.8"\nservices:\n  site:\n    image: nginx:1.27-alpine\n' }, passos: [
    { linha: 'docker compose up -d' },
    { linha: 'docker compose down' },
  ] },
  { nome: 'o app que acha o banco pelo nome', arquivos: {
    'compose.yaml': 'services:\n  app:\n    build: .\n    depends_on:\n      banco:\n        condition: service_healthy\n  banco:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: segredo\n    healthcheck:\n      test: ["CMD", "pg_isready", "-U", "postgres"]\n      interval: 2s\n      retries: 10\n',
    Dockerfile: 'FROM python:3.12-slim\nCMD ["python", "-c", "import socket; print(socket.gethostbyname(\'banco\'))"]\n',
  }, passos: [
    { linha: 'docker compose up -d', espera: 2000 },
    { linha: 'docker compose ps -a' },
    { linha: 'docker compose logs app' },
    { linha: 'docker compose exec banco pg_isready -U postgres' },
    { linha: 'docker compose exec app echo oi' },
    { linha: 'docker compose run --rm app' },
    { linha: "docker compose run --rm app python -c \"import socket; socket.gethostbyname('outro')\"" },
    { linha: "docker run --rm python:3.12-slim python -c \"import socket; print(socket.gethostbyname('banco'))\"" },
    { linha: 'docker compose down' },
  ] },
  { nome: 'o almoxarifado na web, com o banco ao lado', arquivos: ALMOXARIFADO_WEB, passos: [
    { linha: 'docker compose up -d --build --wait', espera: 2000 },
    { linha: 'curl -s localhost:8000' },
    { linha: 'curl -s -d nome=Corda -d quantidade=3 localhost:8000' },
    { linha: 'curl -s -d nome=Corda -d quantidade=5 localhost:8000' },
    { linha: 'curl -s -i -d nome=Lona localhost:8000' },
    { linha: 'curl -s -d nome=Lona -d quantidade=2 localhost:8000' },
    { linha: 'curl -s localhost:8000' },
    { linha: 'docker compose logs web' },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c 'SELECT * FROM materiais'" },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c '\\dt'" },
    { linha: "docker compose logs banco | grep -E 'ERROR|DETAIL|STATEMENT' | sed -E 's/^banco-1 +\\| //'" },
    { linha: 'docker compose down' },
    { linha: 'docker compose up -d --wait', espera: 2000 },
    { linha: 'curl -s localhost:8000' },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'o código de barras no lugar da quantidade', arquivos: ALMOXARIFADO_WEB, passos: [
    { linha: 'docker compose up -d --build --wait', espera: 2000 },
    { linha: 'curl -s -d nome=Lanterna -d quantidade=7891000315507 localhost:8000; echo "codigo $?"' },
    { linha: 'curl -s -d nome=Lanterna -d quantidade=4 localhost:8000' },
    { linha: 'docker compose logs web' },
    { linha: "docker compose logs banco | grep -E 'ERROR|STATEMENT' | sed -E 's/^banco-1 +\\| //'" },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c \"INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 7891000315507)\"" },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c \"INSERT INTO materiais (nome, quantidade) VALUES ('Corda', '7891000315507')\"" },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'a cópia do banco e o restauro', arquivos: ALMOXARIFADO_WEB, passos: [
    { linha: 'docker compose up -d --build --wait', espera: 2000 },
    { linha: 'curl -s -d nome=Corda -d quantidade=3 localhost:8000' },
    { linha: 'curl -s -d nome=Corda -d quantidade=5 localhost:8000' },
    { linha: 'curl -s -d nome=Lona -d quantidade=2 localhost:8000' },
    { linha: 'docker compose exec -T banco pg_dump -U clube almoxarifado > backup.sql' },
    { linha: 'cat backup.sql' },
    { linha: 'docker compose exec -T banco pg_dump almoxarifado > nada.sql; cat nada.sql' },
    { linha: 'docker compose down -v' },
    { linha: 'docker compose up -d --wait', espera: 2000 },
    { linha: 'curl -s localhost:8000' },
    { linha: 'docker compose exec -T banco psql -U clube -d almoxarifado < backup.sql' },
    { linha: 'curl -s localhost:8000' },
    { linha: 'curl -s -d nome=Apito -d quantidade=9 localhost:8000' },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c 'SELECT id, nome FROM materiais ORDER BY id'" },
    { linha: 'docker compose exec -T banco psql -U clube -d almoxarifado < backup.sql' },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'a senha trocada no .env e no banco', arquivos: ALMOXARIFADO_WEB, passos: [
    { linha: 'docker compose up -d --build --wait', espera: 2000 },
    { linha: 'curl -s -d nome=Corda -d quantidade=3 localhost:8000' },
    { linha: "sed -i 's/=segredo/=outra-senha-forte/' .env" },
    { linha: 'docker compose up -d --wait', espera: 2000 },
    { linha: 'curl -s localhost:8000' },
    { linha: 'docker compose logs banco | grep FATAL' },
    { linha: "docker compose ps -a --format '{{.Service}} {{.State}}'" },
    { linha: 'docker compose logs web | tail -1' },
    { linha: "docker compose exec -T banco psql -U clube -d almoxarifado -c \"ALTER USER clube PASSWORD 'outra-senha-forte'\"" },
    { linha: 'curl -s localhost:8000' },
    { linha: 'docker compose up -d --wait', espera: 1000 },
    { linha: 'curl -s localhost:8000' },
    { linha: "docker compose exec -T banco psql -U clube -d almoxarifado -c \"ALTER USER fantasma PASSWORD 'x'\"" },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'o aplicativo que sobe antes do banco', arquivos: {
    ...ALMOXARIFADO_WEB,
    'compose.yaml': ALMOXARIFADO_WEB['compose.yaml'].replace('    depends_on:\n      banco:\n        condition: service_healthy\n', '    depends_on:\n      - banco\n'),
  }, passos: [
    { linha: 'docker compose up -d --build', espera: 3000 },
    { linha: "docker compose ps -a --format '{{.Service}} {{.State}}'" },
    { linha: 'docker compose logs web' },
    { linha: 'docker compose up -d', espera: 2000 },
    { linha: 'curl -s localhost:8000' },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'a senha que o banco recusa', arquivos: ALMOXARIFADO_WEB, passos: [
    { linha: 'docker compose up -d --build --wait', espera: 2000 },
    { linha: 'docker compose run --rm -e POSTGRES_PASSWORD=errada web' },
    { linha: "docker compose logs banco | grep -E 'FATAL|DETAIL' | sed -E 's/^banco-1 +\\| //'" },
    { linha: "docker compose exec banco psql -c 'SELECT 1'" },
    { linha: "docker compose exec banco psql -U clube -c 'SELECT 1'" },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c 'SELECT * FROM nada'" },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c \"INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 'muitas')\"" },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c \"INSERT INTO materiais (nome, quantidade) VALUES ('Corda', 3) RETURNING id\"" },
    { linha: 'docker compose down -v' },
  ] },
  { nome: 'o aplicativo fora da rede do projeto', arquivos: ALMOXARIFADO_WEB, passos: [
    { linha: 'docker compose build' },
    { linha: 'docker run --rm -e BANCO_HOST=banco -e POSTGRES_DB=almoxarifado -e POSTGRES_USER=clube -e POSTGRES_PASSWORD=segredo projeto-web' },
    { linha: 'docker run --rm projeto-web' },
  ] },
  { nome: 'o servidor que ninguém alcança e o handler que cai', arquivos: {
    'so_dentro.py': 'from http.server import HTTPServer, SimpleHTTPRequestHandler\nHTTPServer(("127.0.0.1", 8000), SimpleHTTPRequestHandler).serve_forever()\n',
    'quebra.py': 'from http.server import BaseHTTPRequestHandler, HTTPServer\n\n\nclass Quebra(BaseHTTPRequestHandler):\n    def do_GET(self):\n        raise ValueError("quebrou")\n\n\nprint("subindo")\nHTTPServer(("0.0.0.0", 8000), Quebra).serve_forever()\n',
  }, passos: [
    { linha: 'docker run -d --name dentro -p 8001:8000 -v "$PWD:/app" -w /app python:3.12-slim python so_dentro.py > /dev/null', espera: 1000 },
    { linha: 'curl -s localhost:8001; echo "codigo $?"' },
    { linha: 'docker run -d --name quebra -p 8002:8000 -v "$PWD:/app" -w /app python:3.12-slim python quebra.py > /dev/null', espera: 1000 },
    { linha: 'curl -s localhost:8002; echo "codigo $?"' },
    { linha: 'curl localhost:8002 2>&1 | tail -1' },
    { linha: 'docker logs quebra' },
    { linha: 'docker stop quebra dentro' },
    { linha: 'docker logs quebra | head -3' },
    { linha: 'docker rm quebra dentro' },
  ] },
  { nome: 'o relatório que reinstala tudo a cada mudança', arquivos: {
    'relatorio.py': 'from tabulate import tabulate\n\nMATERIAIS = [("Corda", 5), ("Lanterna", 12), ("Barraca grande", 3)]\nprint(tabulate(MATERIAIS, headers=["Material", "Quantidade"]))\n',
    'requirements.txt': 'tabulate==0.9.0\n',
    'Dockerfile.errado': 'FROM python:3.12-slim\nWORKDIR /app\nCOPY . .\nRUN pip install -r requirements.txt\nCMD ["python", "relatorio.py"]\n',
    'Dockerfile.certo': 'FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nCMD ["python", "relatorio.py"]\n',
    'Dockerfile.raiz': 'FROM python:3.12-slim\nCOPY requirements.txt relatorio.py ./\nRUN pip install -q -r requirements.txt\nCMD ["python", "relatorio.py"]\n',
  }, passos: [
    { linha: "docker build -t relatorio:1.0 -f Dockerfile.errado . 2>&1 | grep -E 'pip install|Collecting|Successfully|CACHED'" },
    { linha: 'docker run --rm relatorio:1.0' },
    { linha: "echo '# revisado' >> relatorio.py" },
    { linha: "docker build -t relatorio:1.1 -f Dockerfile.errado . 2>&1 | grep -E 'pip install|CACHED'" },
    { linha: "docker build -t relatorio:2.0 -f Dockerfile.certo . 2>&1 | grep -E 'pip install|CACHED'" },
    { linha: "echo '# de novo' >> relatorio.py" },
    { linha: "docker build -t relatorio:2.1 -f Dockerfile.certo . 2>&1 | grep -E 'pip install|CACHED'" },
    { linha: 'docker run --rm relatorio:2.1' },
    { linha: 'docker build -q -t raiz -f Dockerfile.raiz . > /dev/null' },
    { linha: 'docker run --rm raiz' },
    { linha: "docker images --format '{{.Repository}}:{{.Tag}}' | grep -E '^(relatorio|raiz)' | sort" },
  ] },
  { nome: 'a dependência sem healthcheck', arquivos: {
    'compose.yaml': 'services:\n  web:\n    image: nginx:1.27-alpine\n    depends_on:\n      banco:\n        condition: service_healthy\n  banco:\n    image: postgres:16\n    environment:\n      POSTGRES_PASSWORD: segredo\n',
  }, passos: [
    { linha: 'docker compose up -d' },
    { linha: 'docker compose down' },
  ] },
  { nome: 'os logs e o restart do compose', arquivos: {
    'compose.yaml': 'services:\n  site:\n    image: nginx:1.27-alpine\n  ola:\n    image: python:3.12-slim\n    command: ["python", "-c", "print(\'oi\')"]\n',
  }, passos: [
    { linha: 'docker compose up -d' },
    { linha: 'docker compose logs ola' },
    { linha: 'docker compose logs nada' },
    { linha: 'docker compose restart' },
    { linha: 'docker compose logs ola' },
    { linha: 'docker compose exec nada ls' },
    { linha: 'docker compose ps -q | wc -l' },
    { linha: 'docker compose down' },
  ] },
];

/* ── O mesmo caso no simulador ────────────────────────────────────────────── */

/** O computador de um caso: a casa, e o projeto com os arquivos dele. */
export function sistemaDoCasoDocker(c: Pick<CasoDeDocker, 'arquivos' | 'pastas' | 'pasta'>, agora = 1797771600): Sistema {
  const pasta = c.pasta ?? 'projeto';
  const raiz = projetoDoCaso(c);
  const sis: Sistema = {
    disco: pastaSh({ home: pastaSh({ desbravador: pastaSh({ [pasta]: pastaSh({}, agora) }, agora) }), tmp: pastaSh({}, 0, 0o777) }, agora),
    usuario: 'desbravador', agora, crontab: null, correio: [],
  };
  const criarPasta = (caminho: string) => {
    let atual = '';
    for (const p of caminho.split('/').filter(Boolean)) {
      atual += `/${p}`;
      if (!acharSh(sis.disco, atual)) porNo(sis, atual, pastaSh({}, agora));
    }
  };
  for (const p of c.pastas ?? []) criarPasta(absoluto(raiz, p));
  for (const [nome, conteudo] of Object.entries(c.arquivos ?? {})) {
    const caminho = absoluto(raiz, nome);
    criarPasta(paiDoCaminho(caminho));
    porNo(sis, caminho, arquivoSh(conteudo, agora));
  }
  return sis;
}

/** O daemon de um caso: as imagens que o CI puxa antes já estão nele. */
export function dockerDoCaso(sis: Sistema): Docker {
  return novoDocker(sis, IMAGENS_PUBLICAS.filter(i => IMAGENS_DO_CI.includes(i.referencia)).map(imagemPublica));
}

/** A pasta do projeto de um caso, na casa de quem roda. */
export const projetoDoCaso = (c: Pick<CasoDeDocker, 'pasta'>) => (c.pasta ? `${PROJETO.slice(0, PROJETO.lastIndexOf('/'))}/${c.pasta}` : PROJETO);

/** Cada passo no simulador, com o que ele escreveu na ordem em que escreveu — o quadro da teoria mostra assim. */
export function rodarNoSimuladorCru(c: CasoDeDocker, python: PythonDoContainer | null, sqlite?: MotorSqlJs): (PassoFeito & { trechos: { fd: 1 | 2; texto: string }[] })[] {
  let sis = sistemaDoCasoDocker(c);
  const d = dockerDoCaso(sis);
  const externos = programasDoDocker(d, { python, sqlite });
  return c.passos.map(p => {
    const r = bashC(sis, projetoDoCaso(c), p.linha, { entrada: p.entrada, externos });
    sis = r.sistema;
    if (p.espera) d.agora += Math.round(p.espera / 1000);
    return { saida: r.saida, erro: r.erro, codigo: r.codigo, trechos: r.trechos };
  });
}

export function rodarNoSimulador(c: CasoDeDocker, python: PythonDoContainer | null, sqlite?: MotorSqlJs): PassoFeito[] {
  return rodarNoSimuladorCru(c, python, sqlite).map(p => ({ saida: normalizarDocker(p.saida), erro: normalizarDocker(p.erro), codigo: p.codigo }));
}

export function esperadoDe(c: CasoDeDocker): PassoFeito[] | undefined {
  return ESPERADOS_DO_DOCKER[c.nome];
}
