import { absoluto, arquivoSh, pastaSh, porNo, acharSh, type Sistema } from './bashSistema';
import { ALMOXARIFADO_WEB, GITCONFIG_DA_CASA } from './computadorDaCcIe002';

/**
 * O computador de casa da CC-IE003, e o projeto que ela põe no ar.
 *
 * O projeto é o almoxarifado da CC006 na versão da CC-IE002 — o aplicativo
 * web, o banco num contêiner ao lado, o compose que liga os dois —, porque o
 * requisito 2 pede implantar um projeto já concluído, e o dono da plataforma
 * escolheu este. Ele chega no repositório do clube no GitHub, como a
 * CC-IE002 o deixou, e com o `.env` de quem programou na pasta: a senha de
 * desenvolvimento, que é justamente a que não deve ir para o servidor.
 */

export const CASA_DA_CC_IE003 = '/home/desbravador';
export const PROJETO_DA_CC_IE003 = `${CASA_DA_CC_IE003}/almoxarifado`;
/** 4 de janeiro de 2027, 9h em Brasília: a semana em que o clube volta das férias. */
export const AGORA_DA_CC_IE003 = 1799064000;

/** A senha do `.env` de quem programou: boa para o computador de casa, e só para ele. */
export const SENHA_DE_DESENVOLVIMENTO = 'segredo';

export const README_DA_WEB = `# Almoxarifado do clube

Cadastra e lista o material do almoxarifado, pelo navegador.

## O que é preciso

Só o Docker, com o Compose. O Python e o Postgres vêm nas imagens.

## Como rodar

Crie, na pasta do projeto, um arquivo \`.env\` com a senha do banco:

\`\`\`
SENHA_DO_BANCO=uma-senha
\`\`\`

E suba o aplicativo e o banco:

\`\`\`
docker compose up -d --build
\`\`\`

O almoxarifado responde em http://localhost:8000. Para cadastrar:

\`\`\`
curl -d nome=Corda -d quantidade=3 localhost:8000
\`\`\`
`;

/** O que o repositório do clube guarda no começo da vereda: o aplicativo, sem o `.env`. */
export const PROJETO_DA_WEB: Record<string, string> = {
  'app.py': ALMOXARIFADO_WEB['app.py'],
  'requirements.txt': ALMOXARIFADO_WEB['requirements.txt'],
  Dockerfile: ALMOXARIFADO_WEB.Dockerfile,
  'compose.yaml': ALMOXARIFADO_WEB['compose.yaml'],
  '.gitignore': '__pycache__/\n.env\n',
  'README.md': README_DA_WEB,
};

function pasta(sis: Sistema, caminho: string) {
  let atual = '';
  for (const p of caminho.split('/').filter(Boolean)) {
    atual += `/${p}`;
    if (!acharSh(sis.disco, atual)) porNo(sis, atual, pastaSh({}, sis.agora));
  }
}

/** O computador de casa: a pasta do projeto, o `.env` de quem programou e o git configurado. */
export function computadorDeCasa(arquivos: Record<string, string> = PROJETO_DA_WEB): Sistema {
  const agora = AGORA_DA_CC_IE003;
  const sis: Sistema = {
    disco: pastaSh({ home: pastaSh({}, agora), tmp: pastaSh({}, agora, 0o777) }, agora),
    usuario: 'desbravador', agora, crontab: null, correio: [],
  };
  pasta(sis, PROJETO_DA_CC_IE003);
  porNo(sis, `${CASA_DA_CC_IE003}/.gitconfig`, arquivoSh(GITCONFIG_DA_CASA, agora));
  for (const [nome, texto] of Object.entries({ ...arquivos, '.env': `SENHA_DO_BANCO=${SENHA_DE_DESENVOLVIMENTO}\n` })) {
    const caminho = absoluto(PROJETO_DA_CC_IE003, nome);
    pasta(sis, caminho.slice(0, caminho.lastIndexOf('/')));
    porNo(sis, caminho, arquivoSh(texto, agora));
  }
  return sis;
}

/** Um servidor recém-criado pelo provedor: o Ubuntu com o Docker, o usuário deploy e a chave que se cadastrou. */
export function sistemaDoServidor(agora: number, chavePublica: string): Sistema {
  const sis: Sistema = {
    disco: pastaSh({ home: pastaSh({ deploy: pastaSh({}, agora, 0o750) }, agora), tmp: pastaSh({}, agora, 0o777) }, agora),
    usuario: 'deploy', agora, crontab: null, correio: [],
  };
  porNo(sis, '/home/deploy/.ssh', pastaSh({}, agora, 0o700));
  porNo(sis, '/home/deploy/.ssh/authorized_keys', arquivoSh(`${chavePublica.trim()}\n`, agora, 0o600));
  return sis;
}
