import { bashC } from './bashSimulado';
import { acharSh, absoluto, arquivoSh, paiDoCaminho, pastaSh, porNo, type Sistema } from './bashSistema';
import { novoDocker, type Docker } from './dockerEstado';
import { IMAGENS_PUBLICAS, imagemPublica } from './dockerImagens';
import { IMAGENS_DO_CI, normalizarDocker, PROJETO, type PassoDoCaso, type PassoFeito } from './dockerDeVerdade';
import { programasDoDocker } from './dockerSimulado';
import type { PythonDoContainer } from './pythonNoContainer';
import { ESPERADOS_DO_DOCKER } from './casosDeDockerEsperados';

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
    { linha: "docker run -d --name canais python:3.12-slim python -c 'import sys; print(\"saida\"); print(\"erro\", file=sys.stderr); sys.exit(3)' > /dev/null" },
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
];

/* ── O mesmo caso no simulador ────────────────────────────────────────────── */

/** O computador de um caso: a casa, e o projeto com os arquivos dele. */
export function sistemaDoCasoDocker(c: Pick<CasoDeDocker, 'arquivos' | 'pastas'>, agora = 1797771600): Sistema {
  const sis: Sistema = {
    disco: pastaSh({ home: pastaSh({ desbravador: pastaSh({ projeto: pastaSh({}, agora) }, agora) }), tmp: pastaSh({}, 0, 0o777) }, agora),
    usuario: 'desbravador', agora, crontab: null, correio: [],
  };
  const criarPasta = (caminho: string) => {
    let atual = '';
    for (const p of caminho.split('/').filter(Boolean)) {
      atual += `/${p}`;
      if (!acharSh(sis.disco, atual)) porNo(sis, atual, pastaSh({}, agora));
    }
  };
  for (const p of c.pastas ?? []) criarPasta(absoluto(PROJETO, p));
  for (const [nome, conteudo] of Object.entries(c.arquivos ?? {})) {
    const caminho = absoluto(PROJETO, nome);
    criarPasta(paiDoCaminho(caminho));
    porNo(sis, caminho, arquivoSh(conteudo, agora));
  }
  return sis;
}

/** O daemon de um caso: as imagens que o CI puxa antes já estão nele. */
export function dockerDoCaso(sis: Sistema): Docker {
  return novoDocker(sis, IMAGENS_PUBLICAS.filter(i => IMAGENS_DO_CI.includes(i.referencia)).map(imagemPublica));
}

export function rodarNoSimulador(c: CasoDeDocker, python: PythonDoContainer | null): PassoFeito[] {
  let sis = sistemaDoCasoDocker(c);
  const d = dockerDoCaso(sis);
  const externos = programasDoDocker(d, { python });
  return c.passos.map(p => {
    const r = bashC(sis, PROJETO, p.linha, { entrada: p.entrada, externos });
    sis = r.sistema;
    if (p.espera) d.agora += Math.round(p.espera / 1000);
    return { saida: normalizarDocker(r.saida), erro: normalizarDocker(r.erro), codigo: r.codigo };
  });
}

export function esperadoDe(c: CasoDeDocker): PassoFeito[] | undefined {
  return ESPERADOS_DO_DOCKER[c.nome];
}
