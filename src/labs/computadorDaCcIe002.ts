import { absoluto, acharSh, arquivoSh, pastaSh, porNo, type NoSh, type Sistema } from './bashSistema';
import { MUDANCAS_PENDENTES } from './repositorioDoAlmoxarifado';
import { parse } from 'yaml';
import { MENU, DESPEDIDA } from './almoxarifado';

/**
 * O computador dos laboratórios da CC-IE002: o mesmo Linux da CC-IE001, com
 * o Docker instalado e as imagens públicas já baixadas.
 *
 * O projeto que a vereda empacota é o almoxarifado da CC006 — os três
 * arquivos que o repositório de lá guarda, na versão final —, e não um
 * programa feito para a lição: o requisito 7 pede empacotar o projeto
 * daquela vereda, e quem chega aqui já o escreveu. Cada lição parte de uma
 * pasta, com o que a lição anterior deixou pronto.
 */

export const CASA_DA_CC_IE002 = '/home/desbravador';
export const PROJETO_DA_CC_IE002 = `${CASA_DA_CC_IE002}/almoxarifado`;
/** 22 de dezembro de 2026, 10h em Brasília. */
export const AGORA_DA_CC_IE002 = 1797944400;

/** O almoxarifado da CC006, como o repositório de lá o guarda no fim. */
export const ALMOXARIFADO: Record<string, string> = {
  'principal.py': MUDANCAS_PENDENTES['principal.py'],
  'banco.py': MUDANCAS_PENDENTES['banco.py'],
  'entrada.py': MUDANCAS_PENDENTES['entrada.py'],
  '.gitignore': MUDANCAS_PENDENTES['.gitignore'],
};

/**
 * O banco que ficou na pasta de quem programou: os materiais de verdade do
 * clube — seis barracas, catorze cordas, nove lanternas —, que não devem ir
 * dentro da imagem. É um SQLite de verdade, com a tabela que o banco.py cria,
 * e por isso a imagem que o leva funciona: quem a recebe abre o programa e
 * encontra o estoque de outra pessoa, sem erro nenhum avisando.
 */
const BANCO_DO_DESENVOLVEDOR = atob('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');

/**
 * O banco do almoxarifado no lugar que o ambiente disser. O programa da
 * CC006 grava ao lado dele mesmo, e num contêiner "ao lado dele mesmo" é a
 * camada que some no `docker rm`: para o volume servir, o programa precisa
 * aceitar outro lugar.
 */
export const BANCO_CONFIGURAVEL = MUDANCAS_PENDENTES['banco.py'].replace(
  'import sqlite3\n\nARQUIVO = "almoxarifado.db"',
  'import os\nimport sqlite3\n\nARQUIVO = os.environ.get("ALMOXARIFADO_BANCO", "almoxarifado.db")',
);

/** O Dockerfile da lição 2, que as seguintes recebem pronto. */
export const DOCKERFILE_DO_ALMOXARIFADO = `FROM python:3.12-slim
WORKDIR /app
COPY . .
CMD ["python", "principal.py"]
`;

export const DOCKERIGNORE_DO_ALMOXARIFADO = 'almoxarifado.db\n__pycache__/\n';

/** O relatório da lição 3: precisa de um pacote, e é por ele que a ordem das camadas custa. */
export const RELATORIO = `from tabulate import tabulate

MATERIAIS = [
    ("Barraca", 4),
    ("Corda", 12),
    ("Lanterna", 9),
    ("Panela grande", 2),
]

print("Almoxarifado do clube")
print(tabulate(MATERIAIS, headers=["Material", "Quantidade"]))
`;

/** O Dockerfile do relatório como alguém escreveu da primeira vez: copia tudo, e só então instala. */
export const DOCKERFILE_DO_RELATORIO = `FROM python:3.12-slim
WORKDIR /app
COPY . .
RUN pip install -r requirements.txt
CMD ["python", "relatorio.py"]
`;

/* O almoxarifado na web, que a CC-IE002 empacota: o http.server do Python falando com o Postgres pelo psycopg. */
export const APP_DO_ALMOXARIFADO = "import os\nfrom http.server import BaseHTTPRequestHandler, HTTPServer\nfrom urllib.parse import parse_qs\n\nimport psycopg\n\n\ndef conectar():\n    return psycopg.connect(\n        host=os.environ[\"BANCO_HOST\"],\n        dbname=os.environ[\"POSTGRES_DB\"],\n        user=os.environ[\"POSTGRES_USER\"],\n        password=os.environ[\"POSTGRES_PASSWORD\"],\n    )\n\n\ndef criar_tabela():\n    with conectar() as con:\n        con.execute(\n            \"CREATE TABLE IF NOT EXISTS materiais (\"\n            \"id SERIAL PRIMARY KEY, nome TEXT NOT NULL UNIQUE, quantidade INTEGER NOT NULL)\"\n        )\n\n\nclass Almoxarifado(BaseHTTPRequestHandler):\n    def responder(self, codigo, texto):\n        corpo = texto.encode(\"utf-8\")\n        self.send_response(codigo)\n        self.send_header(\"Content-Type\", \"text/plain; charset=utf-8\")\n        self.send_header(\"Content-Length\", str(len(corpo)))\n        self.end_headers()\n        self.wfile.write(corpo)\n\n    def do_GET(self):\n        with conectar() as con:\n            linhas = con.execute(\"SELECT nome, quantidade FROM materiais ORDER BY nome\").fetchall()\n        if not linhas:\n            self.responder(200, \"Nenhum material cadastrado.\\n\")\n        else:\n            self.responder(200, \"\".join(f\"{nome}: {qtd}\\n\" for nome, qtd in linhas))\n\n    def do_POST(self):\n        tamanho = int(self.headers.get(\"Content-Length\", 0))\n        dados = parse_qs(self.rfile.read(tamanho).decode(\"utf-8\"))\n        nome = dados.get(\"nome\", [\"\"])[0].strip()\n        quantidade = dados.get(\"quantidade\", [\"\"])[0]\n        if not nome or not quantidade.isdigit():\n            self.responder(400, \"Informe o nome e a quantidade.\\n\")\n            return\n        try:\n            with conectar() as con:\n                con.execute(\"INSERT INTO materiais (nome, quantidade) VALUES (%s, %s)\", (nome, int(quantidade)))\n        except psycopg.errors.UniqueViolation:\n            self.responder(409, f\"{nome} já está cadastrado.\\n\")\n            return\n        self.responder(201, f\"Cadastrado: {nome} ({quantidade})\\n\")\n\n\ncriar_tabela()\nprint(\"Almoxarifado na porta 8000\", flush=True)\nHTTPServer((\"0.0.0.0\", 8000), Almoxarifado).serve_forever()\n";

export const ALMOXARIFADO_WEB: Record<string, string> = {
  'app.py': APP_DO_ALMOXARIFADO,
  'requirements.txt': 'psycopg[binary]==3.2.3\ntyping-extensions==4.16.0\n',
  Dockerfile: 'FROM python:3.12-slim\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nCMD ["python", "app.py"]\n',
  'compose.yaml': "services:\n  web:\n    build: .\n    ports:\n      - \"8000:8000\"\n    environment:\n      BANCO_HOST: banco\n      POSTGRES_DB: almoxarifado\n      POSTGRES_USER: clube\n      POSTGRES_PASSWORD: ${SENHA_DO_BANCO}\n    depends_on:\n      banco:\n        condition: service_healthy\n  banco:\n    image: postgres:16\n    environment:\n      POSTGRES_DB: almoxarifado\n      POSTGRES_USER: clube\n      POSTGRES_PASSWORD: ${SENHA_DO_BANCO}\n    volumes:\n      - dados:/var/lib/postgresql/data\n    healthcheck:\n      test: [\"CMD\", \"pg_isready\", \"-U\", \"clube\", \"-d\", \"almoxarifado\"]\n      interval: 2s\n      retries: 10\nvolumes:\n  dados:\n",
  '.env': 'SENHA_DO_BANCO=segredo\n',
};

/* ── O almoxarifado na web, das lições de orquestrar ────────────────────────── */

export const COMPOSE_DO_ALMOXARIFADO = ALMOXARIFADO_WEB['compose.yaml'];

/**
 * O mesmo compose em JSON, como alguém o escreveria vindo de uma API. É
 * tirado do YAML, e não escrito à parte: escritos duas vezes, os dois
 * divergiriam no primeiro ajuste, e a lição de converter passaria a cobrar
 * que se copie a diferença.
 */
export const COMPOSE_EM_JSON = `${JSON.stringify(parse(COMPOSE_DO_ALMOXARIFADO), null, 2)}\n`;

const GITIGNORE_DO_WEB = `${MUDANCAS_PENDENTES['.gitignore']}.env\n`;

/** A lição do YAML: o projeto inteiro, com o compose em JSON no lugar do YAML. */
export const projetoDoYaml = () => computadorComProjeto({
  'app.py': ALMOXARIFADO_WEB['app.py'],
  'requirements.txt': ALMOXARIFADO_WEB['requirements.txt'],
  Dockerfile: ALMOXARIFADO_WEB.Dockerfile,
  'compose.json': COMPOSE_EM_JSON,
  '.env': ALMOXARIFADO_WEB['.env'],
  '.gitignore': GITIGNORE_DO_WEB,
});

/** A lição de orquestrar: o aplicativo e a imagem dele prontos, e nada que diga como ele encontra o banco. */
export const projetoDeOrquestrar = () => computadorComProjeto({
  'app.py': ALMOXARIFADO_WEB['app.py'],
  'requirements.txt': ALMOXARIFADO_WEB['requirements.txt'],
  Dockerfile: ALMOXARIFADO_WEB.Dockerfile,
  '.gitignore': MUDANCAS_PENDENTES['.gitignore'],
});

/**
 * A lição de diagnosticar: o projeto como chegou de quem o montou às pressas,
 * com quatro defeitos que não aparecem no arquivo — aparecem no log. O
 * aplicativo sobe sem esperar o banco, a senha dele não é a do banco, o
 * servidor ouve só por dentro do contêiner, e o print fica preso no buffer.
 */
export const APP_COM_DEFEITOS = ALMOXARIFADO_WEB['app.py']
  .replace('print("Almoxarifado na porta 8000", flush=True)', 'print("Almoxarifado na porta 8000")')
  .replace('HTTPServer(("0.0.0.0", 8000)', 'HTTPServer(("127.0.0.1", 8000)');

export const COMPOSE_COM_DEFEITOS = COMPOSE_DO_ALMOXARIFADO
  .replace('    depends_on:\n      banco:\n        condition: service_healthy\n', '    depends_on:\n      - banco\n')
  .replace('      POSTGRES_USER: clube\n      POSTGRES_PASSWORD: ${SENHA_DO_BANCO}\n    depends_on', '      POSTGRES_USER: clube\n      POSTGRES_PASSWORD: segredo\n    depends_on');

export const projetoDeDiagnosticar = () => computadorComProjeto({
  'app.py': APP_COM_DEFEITOS,
  'requirements.txt': ALMOXARIFADO_WEB['requirements.txt'],
  Dockerfile: ALMOXARIFADO_WEB.Dockerfile,
  'compose.yaml': COMPOSE_COM_DEFEITOS,
  '.env': 'SENHA_DO_BANCO=pinheiro-2026\n',
  '.gitignore': GITIGNORE_DO_WEB,
});

/* ── As lições do GitHub: verificar a cada push, e entregar a outra pessoa ── */

/** Os testes do almoxarifado, que a esteira roda: o banco de verdade, num arquivo que só existe na memória. */
export const TESTES_DO_ALMOXARIFADO = `import sqlite3
import unittest

import banco


class TestBanco(unittest.TestCase):
    def setUp(self):
        self.conexao = sqlite3.connect(":memory:")
        banco.criar_tabela(self.conexao)

    def test_cadastrar_e_listar(self):
        banco.cadastrar(self.conexao, "Corda", 5)
        self.assertEqual(banco.listar(self.conexao), [(1, "Corda", 5)])

    def test_lista_em_ordem_de_nome(self):
        banco.cadastrar(self.conexao, "Lanterna", 9)
        banco.cadastrar(self.conexao, "barraca", 4)
        nomes = [nome for _, nome, _ in banco.listar(self.conexao)]
        self.assertEqual(nomes, ["barraca", "Lanterna"])

    def test_alterar_id_que_nao_existe(self):
        self.assertEqual(banco.alterar(self.conexao, 99, 3), 0)

    def test_remover(self):
        banco.cadastrar(self.conexao, "Corda", 5)
        self.assertEqual(banco.remover(self.conexao, 1), 1)
        self.assertEqual(banco.listar(self.conexao), [])


if __name__ == "__main__":
    unittest.main()
`;

/** O Dockerfile com o lugar do banco, que a lição do volume deixou. */
export const DOCKERFILE_COM_VOLUME = `FROM python:3.12-slim
WORKDIR /app
COPY . .
ENV ALMOXARIFADO_BANCO=/dados/almoxarifado.db
CMD ["python", "principal.py"]
`;

/** A lição da integração: o almoxarifado empacotado e com testes, e nenhum repositório ainda. */
export const projetoDaIntegracao = () => computadorComProjeto({
  ...ALMOXARIFADO,
  'banco.py': BANCO_CONFIGURAVEL,
  'test_banco.py': TESTES_DO_ALMOXARIFADO,
  Dockerfile: DOCKERFILE_COM_VOLUME,
  '.dockerignore': DOCKERIGNORE_DO_ALMOXARIFADO,
});

/** A lição de empacotar: o código da CC006 já no GitHub, sem Dockerfile e sem instrução nenhuma. */
export const projetoDeEmpacotar = () => computadorComProjeto({ ...ALMOXARIFADO, 'banco.py': BANCO_CONFIGURAVEL }, { 'almoxarifado.db': BANCO_DO_DESENVOLVEDOR });

export { MENU, DESPEDIDA };

function pasta(sis: Sistema, caminho: string) {
  let atual = '';
  for (const p of caminho.split('/').filter(Boolean)) {
    atual += `/${p}`;
    if (!acharSh(sis.disco, atual)) porNo(sis, atual, pastaSh({}, sis.agora));
  }
}

/**
 * O git do computador do clube já sabe quem é a pessoa e começa o ramo em
 * main: a identidade e o ramo padrão são configuração de uma vez só, e a
 * CC003 já os ensinou. Sem eles, o primeiro commit recusaria e o init
 * escreveria a dica do master antes de qualquer coisa.
 */
export const GITCONFIG_DA_CASA = '[user]\n\tname = Desbravador\n\temail = desbravador@clubepioneiros.org.br\n[init]\n\tdefaultBranch = main\n';

/** O computador do clube com uma pasta de projeto montada. */
export function computadorComProjeto(arquivos: Record<string, string>, binarios: Record<string, string> = {}): Sistema {
  const agora = AGORA_DA_CC_IE002;
  const sis: Sistema = {
    disco: pastaSh({ home: pastaSh({}, agora), tmp: pastaSh({}, agora, 0o777) }, agora),
    usuario: 'desbravador', agora, crontab: null, correio: [],
  };
  pasta(sis, PROJETO_DA_CC_IE002);
  porNo(sis, `${CASA_DA_CC_IE002}/.gitconfig`, arquivoSh(GITCONFIG_DA_CASA, agora));
  for (const [nome, texto] of Object.entries(arquivos)) {
    const caminho = absoluto(PROJETO_DA_CC_IE002, nome);
    pasta(sis, caminho.slice(0, caminho.lastIndexOf('/')));
    porNo(sis, caminho, arquivoSh(texto, agora));
  }
  for (const [nome, texto] of Object.entries(binarios)) {
    const no: NoSh = { ...arquivoSh(texto, agora), binario: true };
    porNo(sis, absoluto(PROJETO_DA_CC_IE002, nome), no);
  }
  return sis;
}

/** A pasta do almoxarifado como a CC006 a deixou, com o banco de quem programou dentro. */
export const projetoDoAlmoxarifado = () => computadorComProjeto(ALMOXARIFADO, { 'almoxarifado.db': BANCO_DO_DESENVOLVEDOR });
