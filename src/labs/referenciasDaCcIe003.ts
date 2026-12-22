import { acharSh } from './bashSistema';
import { APP_DO_ALMOXARIFADO, COMPOSE_DO_ALMOXARIFADO } from './computadorDaCcIe002';
import { CASA_DA_CC_IE003, PROJETO_DA_CC_IE003 } from './computadorDaCcIe003';
import { URL_DO_REPOSITORIO } from './esteiraDoGithub';
import { PASTA_NO_SERVIDOR, SITE, type MundoDaImplantacao } from './mundoDaImplantacao';

/**
 * O que uma pessoa digita, escreve e aperta nos painéis para vencer cada lição
 * da CC-IE003, na ordem.
 *
 * Mora fora do teste porque três coisas a usam: a trava do motor, a que clica,
 * e a própria vereda — cada lição parte do mundo que a anterior deixou, e esse
 * mundo se monta aplicando as referências das lições de antes, e não escrito à
 * parte. Escrito duas vezes, o ponto de partida de uma lição divergiria do
 * ponto de chegada da anterior no primeiro ajuste.
 */

export type PassoDaImplantacao =
  | { linha: string }
  /** A resposta à pergunta que o comando anterior deixou: o yes da chave do servidor. */
  | { resposta: string }
  /** Um arquivo salvo pelo editor, na máquina em que o terminal está, com o conteúdo inteiro. */
  | { arquivo: string; conteudo: string }
  /** O painel do provedor: cadastra a chave pública do computador de casa, lida do arquivo. */
  | { cadastrarChave: string }
  | { criarServidor: string; chave: string }
  /** O painel do domínio: o registro A que aponta para o servidor de agora. */
  | { registro: string }
  /** O painel do GitHub: um segredo escrito à mão, ou colado de um arquivo do computador de casa. */
  | { segredo: string; valor: string }
  | { segredoDoArquivo: string; caminho: string }
  /** O painel do provedor: destrói o servidor de agora, com o disco e os volumes. */
  | { destruir: true }
  | { visitar: string }
  | { esperar: number };

export const SENHA_DO_SERVIDOR = 'Barraca-Lona-Apito-2027';
export const SENHA_NOVA = 'Fogueira-Bussola-Cantil-77';

export const ENV_EXEMPLO = 'SENHA_DO_BANCO=troque-esta-senha\n';

export const CADDYFILE = `${SITE} {\n\treverse_proxy web:8000\n}\n`;

/**
 * O compose do servidor público: o web sai da porta 8000 de fora — só o Caddy
 * o alcança, pela rede do projeto —, e o certificado mora num volume.
 */
export const COMPOSE_COM_CADDY = COMPOSE_DO_ALMOXARIFADO
  .replace('    build: .\n    ports:\n      - "8000:8000"\n', '    build: .\n')
  .replace('volumes:\n  dados:\n', `  caddy:
    image: caddy:2.10.2
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
    depends_on:
      - web
volumes:
  dados:
  caddy_data:
`);

/**
 * A esteira que publica: verifica primeiro, e só publica o que passou. A
 * chave é uma só dela, e mora num segredo; o endereço também, para o fluxo
 * não precisar mudar quando o servidor mudar.
 */
export const FLUXO_DE_PUBLICACAO = `name: Publicar
on:
  push:
    branches: [main]
jobs:
  verificar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Construir a imagem
        run: docker build -t almoxarifado .
      - name: Conferir que o programa se lê
        run: docker run --rm almoxarifado python -m py_compile app.py
  publicar:
    needs: verificar
    runs-on: ubuntu-latest
    steps:
      - name: Preparar a chave
        run: |
          mkdir -p ~/.ssh
          echo "\${{ secrets.CHAVE_DO_SERVIDOR }}" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H \${{ secrets.SERVIDOR }} >> ~/.ssh/known_hosts
      - name: Publicar no servidor
        run: ssh deploy@\${{ secrets.SERVIDOR }} "cd almoxarifado && git pull && docker compose up -d --build --wait"
`;

/** O conserto do erro de produção: a quantidade que não cabe na coluna é recusada antes de chegar ao banco. */
export const APP_COM_LIMITE = APP_DO_ALMOXARIFADO.replace(
  'if not nome or not quantidade.isdigit():\n            self.responder(400, "Informe o nome e a quantidade.\\n")',
  'if not nome or not quantidade.isdigit() or int(quantidade) > 100000:\n            self.responder(400, "Informe o nome e uma quantidade de 0 a 100000.\\n")',
);

/** O código de barras que a leitora escreveu no campo da quantidade. */
export const CODIGO_DE_BARRAS = '7891000315507';

/** A cópia do banco, com a data no nome: guardada no repositório, para o servidor novo também ter. */
export const BACKUP_SH = `#!/bin/sh
# A cópia do banco do almoxarifado, com a data no nome.
set -e
mkdir -p /home/deploy/backups
cd /home/deploy/almoxarifado
docker compose exec -T banco pg_dump -U clube almoxarifado > /home/deploy/backups/almoxarifado-$(date +%F).sql
`;

/** A linha do crontab: toda madrugada, às 3h05, com o que a cópia escreve guardado num log. */
export const LINHA_DO_CRON = '5 3 * * * /home/deploy/almoxarifado/backup.sh >> /home/deploy/backups/backup.log 2>&1';

/** O manual de operação: cada tarefa com os comandos, escritos para quem nunca entrou no servidor. */
export const OPERACAO_MD = `# Operação do almoxarifado

O almoxarifado roda em https://almoxarifado.pioneiros.example, num servidor do provedor, com o aplicativo, o banco e o Caddy em contêineres. A senha do banco está no gerenciador de senhas do clube, e nunca neste repositório.

## Publicar

Um push no main publica sozinho: a esteira verifica e entra no servidor.

\`\`\`
git push
\`\`\`

## Atualizar à mão

Só se a esteira estiver fora do ar.

\`\`\`
ssh deploy@almoxarifado.pioneiros.example
cd almoxarifado
git pull
docker compose up -d --build --wait
\`\`\`

## Derrubar

Para tirar o site do ar sem perder os dados:

\`\`\`
cd almoxarifado
docker compose down
\`\`\`

Nunca use docker compose down -v: o -v apaga o volume do banco.

## Cópia de segurança

O cron do servidor roda o backup.sh às 3h05. Para trazer as cópias para fora do servidor:

\`\`\`
scp -r deploy@almoxarifado.pioneiros.example:backups ~/
\`\`\`

## Restaurar

1. No painel do provedor, crie o servidor com a chave do notebook do clube.
2. No painel do domínio, aponte o registro almoxarifado para o endereço novo.
3. Entre, clone e escreva o .env com a senha do gerenciador:

\`\`\`
ssh deploy@ENDERECO-NOVO
git clone https://github.com/pioneiros/almoxarifado.git
cd almoxarifado
docker compose up -d --build --wait
\`\`\`

4. Do computador de casa, devolva a chave da esteira e a cópia mais nova do banco:

\`\`\`
cat ~/.ssh/esteira.pub | ssh deploy@ENDERECO-NOVO "cat >> ~/.ssh/authorized_keys"
scp -r ~/backups deploy@ENDERECO-NOVO:
ssh deploy@ENDERECO-NOVO "cd almoxarifado && docker compose exec -T banco psql -U clube -d almoxarifado < ~/backups/almoxarifado-AAAA-MM-DD.sql"
\`\`\`

O psql diz already exists para a tabela que o aplicativo já criou, e copia os dados assim mesmo.
`;

const ENTRAR = (ip: string): PassoDaImplantacao[] => [{ linha: `ssh deploy@${ip}` }];

export type LicaoDeReferencia = 'servidor' | 'segredos' | 'dominio' | 'esteira' | 'log' | 'backup' | 'recuperacao';

/** As referências; o endereço do servidor é o primeiro que o provedor entrega. */
export const REFERENCIAS_DA_CC_IE003: Record<LicaoDeReferencia, PassoDaImplantacao[]> = {
  servidor: [
    { linha: 'ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N "" -C desbravador@clube' },
    { cadastrarChave: 'notebook do clube' },
    { criarServidor: 'vps-pioneiros', chave: 'notebook do clube' },
    ...ENTRAR('203.0.113.10'),
    { resposta: 'yes' },
    { linha: `git clone ${URL_DO_REPOSITORIO}` },
    { linha: 'cd almoxarifado' },
    { arquivo: `${PASTA_NO_SERVIDOR}/.env`, conteudo: `SENHA_DO_BANCO=${SENHA_DO_SERVIDOR}\n` },
    { linha: 'docker compose up -d --build --wait' },
    { linha: 'exit' },
    { linha: 'curl http://203.0.113.10:8000' },
  ],
  segredos: [
    { linha: 'git rm --cached .env' },
    { arquivo: `${PROJETO_DA_CC_IE003}/.env.example`, conteudo: ENV_EXEMPLO },
    { linha: 'git add .env.example' },
    { linha: 'git commit -m "Tira o .env do repositório e deixa o exemplo"' },
    { linha: 'git push' },
    ...ENTRAR('203.0.113.10'),
    { linha: 'cd almoxarifado' },
    { linha: `docker compose exec -T banco psql -U clube -d almoxarifado -c "ALTER USER clube PASSWORD '${SENHA_NOVA}'"` },
    { linha: 'git pull' },
    { arquivo: `${PASTA_NO_SERVIDOR}/.env`, conteudo: `SENHA_DO_BANCO=${SENHA_NOVA}\n` },
    { linha: 'docker compose up -d --wait' },
    { linha: 'exit' },
    { linha: 'curl http://203.0.113.10:8000' },
  ],
  dominio: [
    { registro: 'almoxarifado' },
    { arquivo: `${PROJETO_DA_CC_IE003}/Caddyfile`, conteudo: CADDYFILE },
    { arquivo: `${PROJETO_DA_CC_IE003}/compose.yaml`, conteudo: COMPOSE_COM_CADDY },
    { linha: 'git add Caddyfile compose.yaml' },
    { linha: 'git commit -m "Caddy na frente, com HTTPS"' },
    { linha: 'git push' },
    ...ENTRAR('203.0.113.10'),
    { linha: 'cd almoxarifado' },
    { linha: 'git pull' },
    { linha: 'docker compose up -d --wait' },
    { esperar: 5 },
    { linha: 'exit' },
    { visitar: `https://${SITE}` },
  ],
  esteira: [
    { linha: 'ssh-keygen -t ed25519 -f ~/.ssh/esteira -N "" -C esteira@github' },
    { linha: 'cat ~/.ssh/esteira.pub | ssh deploy@203.0.113.10 "cat >> ~/.ssh/authorized_keys"' },
    { segredoDoArquivo: 'CHAVE_DO_SERVIDOR', caminho: `${CASA_DA_CC_IE003}/.ssh/esteira` },
    { segredo: 'SERVIDOR', valor: SITE },
    { linha: 'mkdir -p .github/workflows' },
    { arquivo: `${PROJETO_DA_CC_IE003}/.github/workflows/publicar.yml`, conteudo: FLUXO_DE_PUBLICACAO },
    { linha: 'git add .github' },
    { linha: 'git commit -m "Verifica e publica a cada push no main"' },
    { linha: 'git push' },
  ],
  log: [
    { linha: 'ssh deploy@203.0.113.10' },
    { linha: 'cd almoxarifado' },
    { linha: 'docker compose logs web' },
    { linha: 'exit' },
    { arquivo: `${PROJETO_DA_CC_IE003}/app.py`, conteudo: APP_COM_LIMITE },
    { linha: 'git commit -am "Recusa a quantidade que não cabe no banco"' },
    { linha: 'git push' },
    { linha: `curl -s -d nome=Apito -d quantidade=${CODIGO_DE_BARRAS} https://${SITE}` },
  ],
  backup: [
    { arquivo: `${PROJETO_DA_CC_IE003}/backup.sh`, conteudo: BACKUP_SH },
    { linha: 'chmod +x backup.sh' },
    { linha: 'git add backup.sh' },
    { linha: 'git commit -m "Cópia do banco com a data no nome"' },
    { linha: 'git push' },
    { linha: 'ssh deploy@203.0.113.10' },
    { linha: '~/almoxarifado/backup.sh' },
    { linha: `echo "${LINHA_DO_CRON}" | crontab -` },
    { linha: 'exit' },
    { esperar: 86400 },
    { linha: 'scp -r deploy@203.0.113.10:backups ~/' },
  ],
  recuperacao: [
    { arquivo: `${PROJETO_DA_CC_IE003}/OPERACAO.md`, conteudo: OPERACAO_MD },
    { linha: 'git add OPERACAO.md' },
    { linha: 'git commit -m "Manual de operação"' },
    { linha: 'git push' },
    { destruir: true },
    { criarServidor: 'vps-pioneiros', chave: 'notebook do clube' },
    { registro: 'almoxarifado' },
    ...ENTRAR('203.0.113.27'),
    { resposta: 'yes' },
    { linha: `git clone ${URL_DO_REPOSITORIO}` },
    { linha: 'cd almoxarifado' },
    { arquivo: `${PASTA_NO_SERVIDOR}/.env`, conteudo: `SENHA_DO_BANCO=${SENHA_NOVA}\n` },
    { linha: 'docker compose up -d --build --wait' },
    { linha: 'exit' },
    { linha: 'cat ~/.ssh/esteira.pub | ssh deploy@203.0.113.27 "cat >> ~/.ssh/authorized_keys"' },
    { linha: 'scp -r ~/backups deploy@203.0.113.27:' },
    { linha: 'ssh deploy@203.0.113.27 "cd almoxarifado && docker compose exec -T banco psql -U clube -d almoxarifado < ~/backups/almoxarifado-2027-01-05.sql"' },
    { esperar: 5 },
    { visitar: `https://${SITE}` },
  ],
};

/** Aplica os passos ao mundo, como a pessoa os faria: a linha, o painel, o editor. */
export function aplicar(m: MundoDaImplantacao, passos: PassoDaImplantacao[], ao?: (p: PassoDaImplantacao, saida: string, codigo: number) => void) {
  for (const p of passos) {
    let saida = '', codigo = 0;
    if ('linha' in p || 'resposta' in p) {
      const r = m.digitar('linha' in p ? p.linha : p.resposta);
      saida = r.trechos.map(t => t.texto).join('');
      codigo = r.pergunta ? 0 : r.codigo;
    } else if ('arquivo' in p) {
      const r = m.gravar(p.arquivo, p.conteudo);
      if (r !== 'ok') { saida = r; codigo = 1; }
    } else if ('cadastrarChave' in p) {
      const pub = acharSh(m.casa.sis.disco, `${CASA_DA_CC_IE003}/.ssh/id_ed25519.pub`)?.conteudo ?? '';
      const e = m.cadastrarChave(p.cadastrarChave, pub);
      if (e) { saida = e; codigo = 1; }
    } else if ('criarServidor' in p) {
      const s = m.criarServidor(p.criarServidor, p.chave);
      if (typeof s === 'string') { saida = s; codigo = 1; }
    } else if ('segredo' in p || 'segredoDoArquivo' in p) {
      const valor = 'segredo' in p ? p.valor : acharSh(m.casa.sis.disco, p.caminho)?.conteudo ?? '';
      const e = m.definirSegredo('segredo' in p ? p.segredo : p.segredoDoArquivo, valor);
      if (e) { saida = e; codigo = 1; }
    } else if ('destruir' in p) {
      const e = m.servidor ? m.destruirServidor(m.servidor.id) : 'não há servidor';
      if (e) { saida = e; codigo = 1; }
    } else if ('registro' in p) {
      const e = m.definirRegistro(p.registro, m.servidor?.ip ?? '');
      if (e) { saida = e; codigo = 1; }
    } else if ('visitar' in p) {
      const v = m.visitar(p.visitar);
      codigo = v.entrega.tipo === 'resposta' ? 0 : v.entrega.codigo;
      saida = v.entrega.tipo === 'resposta' ? new TextDecoder().decode(v.entrega.corpo) : v.entrega.texto;
    } else {
      m.andar(p.esperar);
    }
    ao?.(p, saida, codigo);
  }
}
