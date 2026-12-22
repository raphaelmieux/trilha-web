/*
 * A pasta da cantina dos exemplos de Docker da teoria da CC-IE002, sem o
 * motor: a lição importa daqui os programas, o Dockerfile e o compose que
 * cita, e o simulador só entra em quem monta o quadro (exemploDeDocker.ts).
 * Importar o motor da lição o levaria para o pacote de toda tela.
 */

/** As vendas do fim de semana, que os exemplos de Bash e de Docker leem. */
export const VENDAS_DA_CANTINA = `data,produto,quantidade,preco
2026-11-07,pastel,14,6
2026-11-07,suco,9,4
2026-11-07,pipoca,20,3
2026-11-14,pastel,11,6
2026-11-14,cachorro-quente,8,7
2026-11-14,suco,12,4
2026-11-21,pipoca,17,3
2026-11-21,pastel,16,6
2026-11-21,suco,7,4
`;

export const PASTA_DO_EXEMPLO_DOCKER = 'cantina';

/** Soma o que cada produto vendeu: só a biblioteca do Python, sem instalar nada. */
export const TOTAL_DA_CANTINA = `import csv

totais = {}
with open("vendas.csv") as arquivo:
    for linha in csv.DictReader(arquivo):
        valor = int(linha["quantidade"]) * int(linha["preco"])
        totais[linha["produto"]] = totais.get(linha["produto"], 0) + valor

for produto, total in sorted(totais.items()):
    print(f"{produto}: R$ {total}")
`;

/** O mesmo total numa tabela, com o tabulate: é por ele que o pip entra, e com ele as camadas. */
export const RELATORIO_DA_CANTINA = `import csv

from tabulate import tabulate

totais = {}
with open("vendas.csv") as arquivo:
    for linha in csv.DictReader(arquivo):
        totais[linha["produto"]] = totais.get(linha["produto"], 0) + int(linha["quantidade"])

print(tabulate(sorted(totais.items()), headers=["Produto", "Vendidos"]))
`;

/** O cardápio na web: o http.server do Python, com os pratos guardados no Postgres. */
export const CARDAPIO_NA_WEB = `import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs

import psycopg


def conectar():
    return psycopg.connect(
        host=os.environ["BANCO_HOST"],
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
    )


with conectar() as con:
    con.execute("CREATE TABLE IF NOT EXISTS pratos (nome TEXT PRIMARY KEY, preco INTEGER NOT NULL)")


class Cardapio(BaseHTTPRequestHandler):
    def responder(self, codigo, texto):
        corpo = texto.encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        with conectar() as con:
            pratos = con.execute("SELECT nome, preco FROM pratos ORDER BY nome").fetchall()
        self.responder(200, "".join(f"{nome}: R$ {preco}\\n" for nome, preco in pratos) or "Cardápio vazio.\\n")

    def do_POST(self):
        dados = parse_qs(self.rfile.read(int(self.headers.get("Content-Length", 0))).decode("utf-8"))
        nome, preco = dados["nome"][0], int(dados["preco"][0])
        with conectar() as con:
            con.execute("INSERT INTO pratos (nome, preco) VALUES (%s, %s)", (nome, preco))
        self.responder(201, f"No cardápio: {nome}\\n")


print("Cardápio na porta 8000", flush=True)
HTTPServer(("0.0.0.0", 8000), Cardapio).serve_forever()
`;

export const DOCKERFILE_DO_TOTAL = `FROM python:3.12-slim
WORKDIR /app
COPY total.py vendas.csv ./
CMD ["python", "total.py"]
`;

export const DOCKERFILE_DO_CARDAPIO = `FROM python:3.12-slim
WORKDIR /app
COPY requirements-web.txt .
RUN pip install -q -r requirements-web.txt
COPY cardapio.py .
CMD ["python", "cardapio.py"]
`;

export const COMPOSE_DA_CANTINA = `services:
  web:
    build:
      context: .
      dockerfile: Dockerfile.web
    ports:
      - "8000:8000"
    environment:
      BANCO_HOST: banco
      POSTGRES_DB: cantina
      POSTGRES_USER: cantina
      POSTGRES_PASSWORD: \${SENHA_DO_BANCO}
    depends_on:
      banco:
        condition: service_healthy
  banco:
    image: postgres:16
    environment:
      POSTGRES_DB: cantina
      POSTGRES_USER: cantina
      POSTGRES_PASSWORD: \${SENHA_DO_BANCO}
    volumes:
      - pratos:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "cantina", "-d", "cantina"]
      interval: 2s
      retries: 10
volumes:
  pratos:
`;

/** A pasta da cantina como a teoria a encontra: os três programas, e os arquivos que cada um pede. */
export const ARQUIVOS_DA_CANTINA_NO_DOCKER: Record<string, string> = {
  'vendas.csv': VENDAS_DA_CANTINA,
  'total.py': TOTAL_DA_CANTINA,
  'relatorio.py': RELATORIO_DA_CANTINA,
  'requirements.txt': 'tabulate==0.9.0\n',
  'cardapio.py': CARDAPIO_NA_WEB,
  'requirements-web.txt': 'psycopg[binary]==3.2.3\ntyping-extensions==4.16.0\n',
  Dockerfile: DOCKERFILE_DO_TOTAL,
  'Dockerfile.web': DOCKERFILE_DO_CARDAPIO,
  'compose.yaml': COMPOSE_DA_CANTINA,
  '.env': 'SENHA_DO_BANCO=caldo-de-cana\n',
};
