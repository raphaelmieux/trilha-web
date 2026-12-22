import { ALMOXARIFADO_WEB, APP_COM_DEFEITOS, COMPOSE_DO_ALMOXARIFADO, DOCKERIGNORE_DO_ALMOXARIFADO } from './computadorDaCcIe002';
import { MUDANCAS_PENDENTES } from './repositorioDoAlmoxarifado';
import { BANCO_CONFIGURAVEL } from './computadorDaCcIe002';
import { URL_DO_REPOSITORIO } from './esteiraDoGithub';
import type { LicaoDaCcIe002 } from './metasDaCcIe002';

/**
 * O que uma pessoa digita e escreve para vencer cada lição da CC-IE002.
 *
 * Mora fora do teste porque duas travas a usam — a do motor e a que clica —,
 * pela razão das referências das outras veredas.
 *
 * Cada passo é uma linha do terminal, um arquivo salvo pelo editor (o
 * conteúdo inteiro) ou o texto da caixa de entrada para as linhas seguintes.
 */

export type PassoDeReferencia =
  | { linha: string }
  | { arquivo: string; conteudo: string }
  | { entrada: string }
  | { esperar: number };

export const DOCKERFILE_DE_REFERENCIA = `FROM python:3.12-slim
WORKDIR /app
COPY . .
CMD ["python", "principal.py"]
`;

export const DOCKERFILE_DO_RELATORIO_CERTO = `FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["python", "relatorio.py"]
`;

export const DOCKERFILE_DO_VOLUME = `FROM python:3.12-slim
WORKDIR /app
COPY . .
ENV ALMOXARIFADO_BANCO=/dados/almoxarifado.db
CMD ["python", "principal.py"]
`;

export const COMPOSE_COMENTADO = `# O web só sobe quando o banco disser que aceita conexão (o healthcheck).\n${COMPOSE_DO_ALMOXARIFADO}`;

const COMPOSE_COM_TAB = COMPOSE_DO_ALMOXARIFADO.replace('    image: postgres:16', '\timage: postgres:16');

const COMPOSE_SO_COM_A_SENHA_ERRADA = COMPOSE_DO_ALMOXARIFADO
  .replace('      POSTGRES_USER: clube\n      POSTGRES_PASSWORD: ${SENHA_DO_BANCO}\n    depends_on', '      POSTGRES_USER: clube\n      POSTGRES_PASSWORD: segredo\n    depends_on');

const APP_SO_SEM_FLUSH = APP_COM_DEFEITOS.replace('HTTPServer(("127.0.0.1", 8000)', 'HTTPServer(("0.0.0.0", 8000)');

export const FLUXO_DE_VERIFICACAO = `name: Verificação
on: push
jobs:
  testes:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Construir a imagem
        run: docker build -t almoxarifado .
      - name: Rodar os testes dentro da imagem
        run: docker run --rm almoxarifado python -m unittest -v
`;

const BANCO_SEM_NOCASE = BANCO_CONFIGURAVEL.replace(' ORDER BY nome COLLATE NOCASE', ' ORDER BY nome');

export const README_DO_ALMOXARIFADO = `# Almoxarifado do clube

Cadastra, lista, altera e remove o material do almoxarifado, pelo terminal.

## O que é preciso

Só o Docker. O Python e o banco vêm dentro da imagem.

## Como rodar

Na pasta do projeto, construa a imagem uma vez:

\`\`\`
docker build -t almoxarifado .
\`\`\`

E rode, com um volume para o estoque sobreviver de uma vez para a outra:

\`\`\`
docker run -it --rm -v estoque:/dados almoxarifado
\`\`\`
`;

export const REFERENCIAS_DA_CC_IE002: Record<LicaoDaCcIe002, PassoDeReferencia[]> = {
  'imagem-publica': [
    { linha: 'docker run hello-world' },
    { linha: 'docker run -d --name site -p 8080:80 nginx:1.27-alpine' },
    { linha: 'curl localhost:8080' },
    { linha: 'docker ps' },
    { linha: 'docker logs site' },
    { linha: 'docker stop site' },
    { linha: 'docker rm site' },
  ],
  dockerfile: [
    { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DE_REFERENCIA },
    { arquivo: '.dockerignore', conteudo: DOCKERIGNORE_DO_ALMOXARIFADO },
    { linha: 'docker build -t almoxarifado .' },
    { linha: "printf '1\\nCorda\\n5\\n2\\n0\\n' | docker run -i --rm almoxarifado" },
  ],
  camadas: [
    { linha: 'docker build -t relatorio:1.0 .' },
    { linha: 'docker run --rm relatorio:1.0' },
    { linha: "sed -i 's/Almoxarifado do clube/Almoxarifado do Clube Pioneiros/' relatorio.py" },
    { linha: 'docker build -t relatorio:1.0 .' },
    { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DO_RELATORIO_CERTO },
    { linha: 'docker build -t relatorio:1.1 .' },
    { linha: "echo '# revisado' >> relatorio.py" },
    { linha: 'docker build -t relatorio:1.1 .' },
  ],
  volume: [
    { linha: 'docker build -t almoxarifado .' },
    { linha: "printf '1\\nBarraca\\n4\\n2\\n0\\n' | docker run -i --rm almoxarifado" },
    { linha: "printf '2\\n0\\n' | docker run -i --rm almoxarifado" },
    { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DO_VOLUME },
    { linha: 'docker build -t almoxarifado .' },
    { linha: "printf '1\\nBarraca\\n4\\n0\\n' | docker run -i --rm -v estoque:/dados almoxarifado" },
    { linha: "printf '2\\n0\\n' | docker run -i --rm -v estoque:/dados almoxarifado" },
  ],
  yaml: [
    { linha: 'docker compose -f compose.json up -d --build --wait' },
    { linha: 'docker compose -f compose.json down' },
    { arquivo: 'compose.yaml', conteudo: COMPOSE_COM_TAB },
    { linha: 'docker compose up -d' },
    { arquivo: 'compose.yaml', conteudo: COMPOSE_COMENTADO },
    { linha: 'docker compose up -d --build --wait' },
    { linha: 'curl localhost:8000' },
    { linha: 'docker compose down' },
  ],
  orquestrar: [
    { arquivo: 'compose.yaml', conteudo: COMPOSE_DO_ALMOXARIFADO },
    { arquivo: '.env', conteudo: ALMOXARIFADO_WEB['.env'] },
    { arquivo: '.gitignore', conteudo: `${MUDANCAS_PENDENTES['.gitignore']}.env\n` },
    { linha: 'docker compose up -d --build --wait' },
    { linha: 'curl -d nome=Corda -d quantidade=3 localhost:8000' },
    { linha: 'curl localhost:8000' },
    { linha: "docker compose exec banco psql -U clube -d almoxarifado -c 'SELECT * FROM materiais'" },
    { linha: 'docker compose down' },
    { linha: 'docker compose up -d --wait' },
    { linha: 'curl localhost:8000' },
  ],
  diagnosticar: [
    { linha: 'docker compose up -d --build' },
    { esperar: 6 },
    { linha: 'docker compose ps -a' },
    { linha: 'docker compose logs web' },
    { arquivo: 'compose.yaml', conteudo: COMPOSE_SO_COM_A_SENHA_ERRADA },
    { linha: 'docker compose up -d' },
    { esperar: 6 },
    { linha: 'docker compose logs web' },
    { arquivo: 'compose.yaml', conteudo: COMPOSE_DO_ALMOXARIFADO },
    { linha: 'docker compose up -d --wait' },
    { linha: 'curl localhost:8000' },
    { arquivo: 'app.py', conteudo: APP_SO_SEM_FLUSH },
    { linha: 'docker compose up -d --build --wait' },
    { linha: 'curl localhost:8000' },
    { linha: 'docker compose logs web' },
    { arquivo: 'app.py', conteudo: ALMOXARIFADO_WEB['app.py'] },
    { linha: 'docker compose down -v' },
    { linha: 'docker compose up -d --build' },
    { esperar: 6 },
    { linha: 'curl localhost:8000' },
    { linha: 'docker compose logs web' },
  ],
  integracao: [
    { linha: 'git init' },
    { linha: 'git add .' },
    { linha: 'git commit -m "Almoxarifado em contêiner"' },
    { linha: `git remote add origin ${URL_DO_REPOSITORIO}` },
    { linha: 'git push -u origin main' },
    { linha: 'mkdir -p .github/workflows' },
    { arquivo: '.github/workflows/verificar.yml', conteudo: FLUXO_DE_VERIFICACAO },
    { linha: 'git add .github' },
    { linha: 'git commit -m "Roda os testes a cada push"' },
    { linha: 'git push' },
    { arquivo: 'banco.py', conteudo: BANCO_SEM_NOCASE },
    { linha: 'git commit -am "Lista sem o COLLATE"' },
    { linha: 'git push' },
    { arquivo: 'banco.py', conteudo: BANCO_CONFIGURAVEL },
    { linha: 'git commit -am "Volta o COLLATE NOCASE"' },
    { linha: 'git push' },
  ],
  empacotar: [
    { arquivo: 'Dockerfile', conteudo: DOCKERFILE_DO_VOLUME },
    { arquivo: '.dockerignore', conteudo: DOCKERIGNORE_DO_ALMOXARIFADO },
    { arquivo: 'README.md', conteudo: README_DO_ALMOXARIFADO },
    { linha: 'docker build -t almoxarifado .' },
    { linha: 'git add .' },
    { linha: 'git commit -m "Empacota o almoxarifado num contêiner"' },
    { linha: 'git push' },
  ],
};
