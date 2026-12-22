import { acharSh } from './bashSistema';
import { COMPOSE_DO_ALMOXARIFADO } from './computadorDaCcIe002';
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

const ENTRAR = (ip: string): PassoDaImplantacao[] => [{ linha: `ssh deploy@${ip}` }];

export type LicaoDeReferencia = 'servidor' | 'segredos' | 'dominio';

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
