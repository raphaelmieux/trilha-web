import { describe, expect, it } from 'vitest';
import { acharSh } from './bashSistema';
import { impressao, lerLinhaPublica } from './chavesSsh';
import { servidorSsh } from './internet';
import { autorizarNoServidor, MOTD_DE_TESTE, mundoDeSsh } from './redeDeTeste';
import type { ResultadoNoTerminal } from './terminalEmRede';

/*
  O ssh da CC-IE003 escreve o que o OpenSSH 9.6 do Ubuntu 24.04 escreve. As
  frases daqui foram copiadas de uma execução de verdade — um cliente e um
  servidor em dois contêineres, com o login por senha desligado como numa
  máquina de nuvem —, trocando só o que muda a cada chave: a impressão.
  `sshDeVerdade.test.ts` refaz os mesmos passos no OpenSSH, quando há Docker.
*/

const IP = '203.0.113.10';
const MOTD = MOTD_DE_TESTE;
const mundo = () => mundoDeSsh(IP, { 'almoxarifado.pioneiros.example': IP });
const texto = (r: ResultadoNoTerminal) => r.trechos.map(t => t.texto).join('');

const autorizar = autorizarNoServidor;

describe('o ssh-keygen', () => {
  it('gera o par com -f e -N, cria a pasta e escreve o desenho', () => {
    const { term, casa } = mundo();
    const r = term.digitar('ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    expect(r.codigo).toBe(0);
    const pub = lerLinhaPublica(acharSh(casa.sis.disco, '/home/desbravador/.ssh/id_ed25519.pub')!.conteudo!)!;
    const fp = impressao(pub.blob);
    const linhas = texto(r).split('\n');
    expect(linhas.slice(0, 7)).toEqual([
      "Created directory '/home/desbravador/.ssh'.",
      'Generating public/private ed25519 key pair.',
      'Your identification has been saved in /home/desbravador/.ssh/id_ed25519',
      'Your public key has been saved in /home/desbravador/.ssh/id_ed25519.pub',
      'The key fingerprint is:',
      `${fp} desbravador@clube`,
      "The key's randomart image is:",
    ]);
    expect(linhas[7]).toBe('+--[ED25519 256]--+');
    expect(acharSh(casa.sis.disco, '/home/desbravador/.ssh')!.modo).toBe(0o700);
    expect(acharSh(casa.sis.disco, '/home/desbravador/.ssh/id_ed25519')!.modo).toBe(0o600);
    expect(term.digitar('ssh-keygen -l -f ~/.ssh/id_ed25519.pub').trechos[0].texto).toBe(`256 ${fp} desbravador@clube (ED25519)\n`);
  });

  it('pergunta o arquivo e a senha, um de cada vez, e refaz o comando com as respostas', () => {
    const { term, casa } = mundo();
    let r = term.digitar('ssh-keygen -t ed25519');
    expect(r.pergunta).toBe('Enter file in which to save the key (/home/desbravador/.ssh/id_ed25519): ');
    expect(acharSh(casa.sis.disco, '/home/desbravador/.ssh')).toBeNull();
    r = term.digitar('');
    expect(r.refeito).toBe(true);
    expect(r.pergunta).toBe('Enter passphrase (empty for no passphrase): ');
    r = term.digitar('');
    expect(r.pergunta).toBe('Enter same passphrase again: ');
    r = term.digitar('');
    expect(r.pergunta).toBeUndefined();
    expect(texto(r).split('\n').slice(0, 5)).toEqual([
      'Generating public/private ed25519 key pair.',
      'Enter file in which to save the key (/home/desbravador/.ssh/id_ed25519): ',
      "Created directory '/home/desbravador/.ssh'.",
      'Enter passphrase (empty for no passphrase): ',
      'Enter same passphrase again: ',
    ]);
    expect(acharSh(casa.sis.disco, '/home/desbravador/.ssh/id_ed25519')).not.toBeNull();
    r = term.digitar('ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N "" < /dev/null');
    expect(texto(r)).toBe('Generating public/private ed25519 key pair.\n/home/desbravador/.ssh/id_ed25519 already exists.\nOverwrite (y/n)? ');
    expect(r.codigo).toBe(1);
  });
});

describe('o ssh', () => {
  it('pergunta pelo host desconhecido, recusa sem a chave autorizada e entra com ela', () => {
    const { term, casa, vps } = mundo();
    term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    const fp = impressao(vps.sshd!.chaves['ssh-ed25519'].blob);
    let r = term.digitar(`ssh deploy@${IP}`);
    expect(r.pergunta).toBe(`The authenticity of host '${IP} (${IP})' can't be established.\nED25519 key fingerprint is ${fp}.\nThis key is not known by any other names.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? `);
    r = term.digitar('talvez');
    expect(r.pergunta).toBe("Please type 'yes', 'no' or the fingerprint: ");
    r = term.digitar('no');
    expect(texto(r).endsWith("Please type 'yes', 'no' or the fingerprint: no\nHost key verification failed.\n")).toBe(true);
    expect(r.codigo).toBe(255);
    expect(acharSh(casa.sis.disco, '/home/desbravador/.ssh/known_hosts')).toBeNull();

    term.digitar(`ssh deploy@${IP}`);
    r = term.digitar('yes');
    expect(texto(r).endsWith(`yes\nWarning: Permanently added '${IP}' (ED25519) to the list of known hosts.\ndeploy@${IP}: Permission denied (publickey).\n`)).toBe(true);

    autorizar(casa, vps);
    r = term.digitar(`ssh deploy@${IP} "echo oi; hostname; exit 3"`);
    expect(texto(r)).toBe('oi\nvps-pioneiros\n');
    expect(r.codigo).toBe(3);
    r = term.digitar(`ssh deploy@${IP} "docker ps"`);
    expect(texto(r)).toBe('bash: line 1: docker: command not found\n');
    expect(r.codigo).toBe(127);

    r = term.digitar(`ssh deploy@${IP}`);
    expect(texto(r)).toBe(MOTD);
    expect(term.prompt()).toBe('deploy@vps-pioneiros:~$ ');
    expect(texto(term.digitar('pwd'))).toBe('/home/deploy\n');
    term.digitar('echo SENHA=x > .env');
    r = term.digitar('exit');
    expect(texto(r)).toBe(`logout\nConnection to ${IP} closed.\n`);
    expect(term.prompt()).toBe('desbravador@clube:~$ ');
    expect(acharSh(vps.sis.disco, '/home/deploy/.env')!.conteudo).toBe('SENHA=x\n');
  });

  it('sem terminal não pergunta, e as opções decidem', () => {
    const { term } = mundo();
    term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    expect(texto(term.digitar(`ssh deploy@${IP} true < /dev/null`))).toBe('Host key verification failed.\n');
    expect(texto(term.digitar(`ssh -o BatchMode=yes deploy@${IP} true`))).toBe('Host key verification failed.\n');
    expect(texto(term.digitar(`ssh -o StrictHostKeyChecking=accept-new deploy@${IP} true`))).toBe(`Warning: Permanently added '${IP}' (ED25519) to the list of known hosts.\ndeploy@${IP}: Permission denied (publickey).\n`);
    expect(texto(term.digitar(`ssh deploy@${IP} true`))).toBe(`deploy@${IP}: Permission denied (publickey).\n`);
    expect(texto(term.digitar('ssh deploy@semnome.example true'))).toBe('ssh: Could not resolve hostname semnome.example: Name or service not known\n');
    expect(texto(term.digitar(`ssh -p 2222 deploy@${IP} true`))).toBe(`ssh: connect to host ${IP} port 2222: Connection refused\n`);
    expect(texto(term.digitar('ssh deploy@192.168.0.99 true'))).toBe('ssh: connect to host 192.168.0.99 port 22: Connection timed out\n');
  });

  it('a chave com permissão aberta é ignorada, com o aviso inteiro', () => {
    const { term, casa, vps } = mundo();
    term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    autorizar(casa, vps);
    term.digitar(`ssh -o StrictHostKeyChecking=accept-new deploy@${IP} true`);
    term.digitar('cp ~/.ssh/id_ed25519 /tmp/k && chmod 644 /tmp/k');
    const r = term.digitar(`ssh -i /tmp/k -o IdentitiesOnly=yes deploy@${IP} true`);
    expect(texto(r)).toBe([
      '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
      '@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @',
      '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
      "Permissions 0644 for '/tmp/k' are too open.",
      'It is required that your private key files are NOT accessible by others.',
      'This private key will be ignored.',
      'Load key "/tmp/k": bad permissions',
      `deploy@${IP}: Permission denied (publickey).`, ''].join('\n'));
    term.digitar('chmod 600 /tmp/k');
    expect(term.digitar(`ssh -i /tmp/k -o IdentitiesOnly=yes deploy@${IP} true`).codigo).toBe(0);
  });

  it('o servidor reconstruído tem outra chave, e o ssh-keygen -R limpa', () => {
    const { term, casa, vps } = mundo();
    term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    autorizar(casa, vps);
    term.digitar(`ssh -o StrictHostKeyChecking=accept-new deploy@${IP} true`);
    vps.sshd = servidorSsh('vps reconstruído', MOTD);
    const fp = impressao(vps.sshd.chaves['ssh-ed25519'].blob);
    const r = term.digitar(`ssh deploy@${IP} true`);
    expect(texto(r)).toContain(`The fingerprint for the ED25519 key sent by the remote host is\n${fp}.\n`);
    expect(texto(r)).toContain("Offending ED25519 key in /home/desbravador/.ssh/known_hosts:1\n  remove with:\n  ssh-keygen -f '/home/desbravador/.ssh/known_hosts' -R '203.0.113.10'\n");
    expect(texto(r).endsWith(`Host key for ${IP} has changed and you have requested strict checking.\nHost key verification failed.\n`)).toBe(true);
    expect(texto(term.digitar(`ssh-keygen -R ${IP}`))).toBe(`# Host ${IP} found: line 1\n/home/desbravador/.ssh/known_hosts updated.\nOriginal contents retained as /home/desbravador/.ssh/known_hosts.old\n`);
    expect(texto(term.digitar(`ssh-keygen -R ${IP}`))).toBe(`Host ${IP} not found in /home/desbravador/.ssh/known_hosts\n`);
  });

  it('o nome da zona leva ao mesmo servidor, e o known_hosts guarda o nome', () => {
    const { term, casa, vps } = mundo();
    term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    autorizar(casa, vps);
    const r = term.digitar('ssh -o StrictHostKeyChecking=accept-new deploy@almoxarifado.pioneiros.example hostname');
    expect(texto(r)).toBe("Warning: Permanently added 'almoxarifado.pioneiros.example' (ED25519) to the list of known hosts.\nvps-pioneiros\n");
  });
});

describe('o scp', () => {
  it('manda o .env para o servidor e diz o que não acha', () => {
    const { term, casa, vps } = mundo();
    term.digitar('ssh-keygen -q -t ed25519 -f ~/.ssh/id_ed25519 -N ""');
    autorizar(casa, vps);
    term.digitar(`ssh -o StrictHostKeyChecking=accept-new deploy@${IP} true`);
    term.digitar('echo SENHA=x > /tmp/.env');
    expect(texto(term.digitar(`scp /tmp/.env deploy@${IP}: | cat`))).toBe('');
    expect(acharSh(vps.sis.disco, '/home/deploy/.env')!.conteudo).toBe('SENHA=x\n');
    expect(texto(term.digitar(`scp /tmp/.env deploy@${IP}:naoexiste/`))).toBe('scp: dest open "naoexiste/": Failure\nscp: failed to upload file /tmp/.env to naoexiste/\n');
    expect(texto(term.digitar(`scp deploy@${IP}:nada.txt .`))).toBe('scp: nada.txt: No such file or directory\n');
    expect(texto(term.digitar(`scp /tmp/nada deploy@${IP}:`))).toBe('scp: stat local "/tmp/nada": No such file or directory\n');
    expect(term.digitar(`scp deploy@${IP}:.env copia.env`).codigo).toBe(0);
    expect(acharSh(casa.sis.disco, '/home/desbravador/copia.env')!.conteudo).toBe('SENHA=x\n');
  });
});
