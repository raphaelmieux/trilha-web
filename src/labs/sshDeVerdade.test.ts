import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { servidorSsh } from './internet';
import { autorizarNoServidor, MOTD_DE_TESTE, mundoDeSsh } from './redeDeTeste';

/*
  O ssh da CC-IE003 contra o OpenSSH 9.6 de verdade.

  Dois contêineres da imagem de `.github/rigs/openssh` — um cliente e um
  servidor com o login por senha desligado — rodam os mesmos passos que o
  simulador, e as saídas são comparadas linha a linha. O que muda a cada
  chave sai dos dois lados: a impressão, o desenho, os bytes da chave e os
  nomes embaralhados do known_hosts.

  A sessão interativa e a pergunta pelo host ficam de fora: elas precisam de
  um terminal, e as frases delas estão em `sshSimulado.test.ts`, copiadas da
  mesma execução.

  Para rodar numa máquina com Docker: docker build -t trilha-openssh
  .github/rigs/openssh && SSH_LOCAL=1 npx vitest run src/labs/sshDeVerdade.test.ts
*/

const IMAGEM = 'trilha-openssh';
const REDE = 'trilha-ssh';
const IP = '10.31.0.10';
const NOME = 'almoxarifado.pioneiros.example';

function disponivel(): boolean {
  const v = spawnSync('docker', ['image', 'inspect', IMAGEM], { encoding: 'utf8' });
  if (process.env.EXIGE_SSH && v.status !== 0) throw new Error(`A imagem ${IMAGEM} precisa estar no CI: é contra o OpenSSH dela que o ssh da CC-IE003 é conferido. Veja o job "docker" do ci.yml.`);
  return v.status === 0 && !!(process.env.EXIGE_SSH || process.env.SSH_LOCAL);
}
const temSsh = disponivel();

type Passo = { linha: string } | { autorizar: true } | { reconstruir: true };
interface Caso { nome: string; passos: Passo[] }

const CASOS: Caso[] = [
  { nome: 'a chave, o host que ninguém conhece e a recusa', passos: [
    { linha: 'ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""' },
    { linha: 'ssh-keygen -l -f ~/.ssh/id_ed25519.pub' },
    { linha: 'ssh-keygen -l -f nada.pub' },
    { linha: `ssh deploy@${IP} true < /dev/null` },
    { linha: `ssh -o BatchMode=yes deploy@${IP} true` },
    { linha: `ssh -o StrictHostKeyChecking=accept-new deploy@${IP} true` },
    { linha: `ssh deploy@${IP} true` },
    { linha: 'ssh deploy@semnome.example true' },
    { linha: `ssh -p 2222 deploy@${IP} true` },
  ] },
  { nome: 'o comando remoto, a chave aberta e o scp', passos: [
    { linha: 'ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N "" -C desbravador@clube' },
    { autorizar: true },
    { linha: `ssh -o StrictHostKeyChecking=accept-new deploy@${NOME} "echo oi; hostname; exit 3"` },
    { linha: `ssh deploy@${NOME} "docker ps"` },
    { linha: 'cp ~/.ssh/id_ed25519 /tmp/k && chmod 644 /tmp/k' },
    { linha: `ssh -i /tmp/k -o IdentitiesOnly=yes deploy@${NOME} true` },
    { linha: 'chmod 600 /tmp/k' },
    { linha: `ssh -i /tmp/k -o IdentitiesOnly=yes deploy@${NOME} true` },
    { linha: 'echo SENHA=x > /tmp/.env' },
    { linha: `scp /tmp/.env deploy@${NOME}:` },
    { linha: `ssh deploy@${NOME} cat .env` },
    { linha: `scp /tmp/.env deploy@${NOME}:naoexiste/` },
    { linha: `scp deploy@${NOME}:nada.txt .` },
    { linha: `scp /tmp/nada deploy@${NOME}:` },
    { linha: `scp deploy@${NOME}:.env copia.env && cat copia.env` },
  ] },
  { nome: 'a pasta inteira pelo scp', passos: [
    { linha: 'ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""' },
    { autorizar: true },
    { linha: `ssh -o StrictHostKeyChecking=accept-new deploy@${NOME} true` },
    { linha: 'mkdir -p /tmp/proj/sub && echo a > /tmp/proj/a.txt && echo b > /tmp/proj/sub/b.txt' },
    { linha: `scp /tmp/proj deploy@${NOME}:` },
    { linha: `scp -r /tmp/proj deploy@${NOME}:` },
    { linha: `ssh deploy@${NOME} "find proj | sort; cat proj/sub/b.txt"` },
    { linha: `scp -r deploy@${NOME}:proj volta && find volta | sort` },
  ] },
  { nome: 'o servidor reconstruído', passos: [
    { linha: 'ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""' },
    { autorizar: true },
    { linha: `ssh -o StrictHostKeyChecking=accept-new deploy@${IP} true` },
    { reconstruir: true },
    { linha: `ssh deploy@${IP} true` },
    { linha: `ssh-keygen -R ${IP}` },
    { linha: `ssh-keygen -R ${IP}` },
    { linha: `ssh -o StrictHostKeyChecking=accept-new deploy@${IP} hostname` },
  ] },
];

/**
 * O que muda a cada chave sai dos dois lados. E o "\r\n": o OpenSSH termina
 * com ele as linhas que passam pelo log dele (os avisos e as recusas), e não
 * as que escreve direto. Na tela os dois fins são a mesma quebra, e o
 * terminal do laboratório não mostraria diferença nenhuma.
 */
export function normalizarSsh(t: string): string {
  return t
    .replace(/\r\n/g, '\n')
    .replace(/SHA256:[A-Za-z0-9+/]{43}/g, 'SHA256:<impressao>')
    .replace(/(\+--\[[A-Z0-9 ]+\]--\+\n)(\|.{17}\|\n){9}/g, '$1<desenho>\n')
    .replace(/\|1\|[A-Za-z0-9+/=]+\|[A-Za-z0-9+/=]+/g, '<nome embaralhado>')
    .replace(/AAAA[A-Za-z0-9+/=]{20,}/g, '<chave>');
}

function simular(c: Caso): string[] {
  const { term, casa, vps } = mundoDeSsh(IP, { [NOME]: IP });
  let reconstrucoes = 0;
  const out: string[] = [];
  for (const p of c.passos) {
    if ('autorizar' in p) autorizarNoServidor(casa, vps);
    else if ('reconstruir' in p) vps.sshd = servidorSsh(`reconstruído ${++reconstrucoes}`, MOTD_DE_TESTE);
    else {
      /* Do lado de lá o passo roda num cano: sem terminal, ninguém pergunta. */
      const r = term.digitar(p.linha, '', true);
      out.push(`${normalizarSsh(r.trechos.map(t => t.texto).join(''))}[${r.codigo}]`);
    }
  }
  return out;
}

const docker = (...args: string[]) => spawnSync('docker', args, { encoding: 'utf8' });

function deVerdade(c: Caso): string[] {
  docker('rm', '-f', 'trilha-vps', 'trilha-cli');
  docker('run', '-d', '--name', 'trilha-vps', '--hostname', 'vps-pioneiros', '--network', REDE, '--ip', IP, IMAGEM);
  docker('run', '-d', '--name', 'trilha-cli', '--hostname', 'clube', '--network', REDE, '--add-host', `${NOME}:${IP}`, IMAGEM, 'sleep', 'infinity');
  spawnSync('sleep', ['1']);
  const out: string[] = [];
  for (const p of c.passos) {
    if ('autorizar' in p) {
      const pub = docker('exec', 'trilha-cli', 'cat', '/home/desbravador/.ssh/id_ed25519.pub').stdout;
      docker('exec', 'trilha-vps', 'bash', '-c', `install -d -m 700 -o deploy -g deploy /home/deploy/.ssh && printf '%s' '${pub}' > /home/deploy/.ssh/authorized_keys && chown deploy: /home/deploy/.ssh/authorized_keys && chmod 600 /home/deploy/.ssh/authorized_keys`);
    } else if ('reconstruir' in p) {
      docker('exec', 'trilha-vps', 'bash', '-c', 'rm /etc/ssh/ssh_host_* && ssh-keygen -A >/dev/null && kill -HUP 1');
      spawnSync('sleep', ['1']);
    } else {
      const r = spawnSync('docker', ['exec', '-u', 'desbravador', '-w', '/home/desbravador', 'trilha-cli', 'bash', '-c', `(${p.linha}) < /dev/null 2>&1`], { encoding: 'utf8' });
      out.push(`${normalizarSsh(r.stdout)}[${r.status}]`);
    }
  }
  return out;
}

describe('o ssh da CC-IE003 contra o OpenSSH', () => {
  beforeAll(() => { if (temSsh) docker('network', 'create', '--subnet', '10.31.0.0/24', REDE); });
  afterAll(() => { if (temSsh) { docker('rm', '-f', 'trilha-vps', 'trilha-cli'); docker('network', 'rm', REDE); } });

  it('a trava não passa por não ter olhado', () => {
    expect(CASOS.length).toBeGreaterThanOrEqual(3);
  });

  for (const c of CASOS) {
    it.skipIf(!temSsh)(`${c.nome}: escreve o que o OpenSSH escreve`, () => {
      const real = deVerdade(c), sim = simular(c);
      const linhas = c.passos.filter(p => 'linha' in p).map(p => (p as { linha: string }).linha);
      for (let i = 0; i < real.length; i++) expect(sim[i], `${c.nome} › ${linhas[i]}`).toBe(real[i]);
    }, 60_000);
  }
});
