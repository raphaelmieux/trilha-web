import { describe, expect, it } from 'vitest';
import { arquivoSh, pastaSh, porNo } from './bashSistema';
import { formatarCaddyfile, lerCaddyfile, LIMITE_POR_SEMANA } from './caddySimulado';
import { andarRelogio } from './dockerContainers';
import { novoDocker } from './dockerEstado';
import { novaInternet, type Maquina } from './internet';
import { programasNaRede } from './programasNaRede';
import { MOTD_DE_TESTE, QUANDO_DE_TESTE, sistemaDeTeste } from './redeDeTeste';
import { servidorSsh } from './internet';
import { TerminalEmRede } from './terminalEmRede';

const SITE = 'almoxarifado.pioneiros.example';
const IP = '203.0.113.10';

const COMPOSE = (volume: boolean) => `services:
  web:
    image: nginx:1.27-alpine
  caddy:
    image: caddy:2.10.2
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
${volume ? '      - caddy_data:/data\nvolumes:\n  caddy_data:\n' : ''}`;

const CADDYFILE = `${SITE} {\n\treverse_proxy web:80\n}\n`;

function mundo(opcoes: { dns?: boolean; volume?: boolean; caddyfile?: string } = {}) {
  const net = novaInternet();
  const sCasa = sistemaDeTeste('desbravador');
  const sVps = sistemaDeTeste('deploy');
  porNo(sVps, '/home/deploy/app', pastaSh({
    'compose.yaml': arquivoSh(COMPOSE(opcoes.volume ?? true), QUANDO_DE_TESTE),
    Caddyfile: arquivoSh(opcoes.caddyfile ?? CADDYFILE, QUANDO_DE_TESTE),
  }, QUANDO_DE_TESTE));
  const casa: Maquina = { nome: 'clube', ip: '192.168.0.20', sis: sCasa, docker: novoDocker(sCasa, []), publica: false };
  const vps: Maquina = { nome: 'vps-pioneiros', ip: IP, sis: sVps, docker: novoDocker(sVps, []), publica: true, sshd: servidorSsh('vps', MOTD_DE_TESTE) };
  net.maquinas.push(casa, vps);
  if (opcoes.dns ?? true) net.zona[SITE] = IP;
  const programasDe = programasNaRede(net, { python: null });
  const servidor = new TerminalEmRede(net, vps, '/home/deploy/app', programasDe);
  const deCasa = new TerminalEmRede(net, casa, '/home/desbravador', programasDe);
  const texto = (t: TerminalEmRede, linha: string) => {
    const r = t.digitar(linha);
    return { saida: r.trechos.map(x => x.texto).join(''), codigo: r.codigo };
  };
  return { net, vps, casa, servidor: (l: string) => texto(servidor, l), casaDiz: (l: string) => texto(deCasa, l) };
}

const linhasDoLog = (txt: string) => txt.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l) as Record<string, unknown>);

describe('o Caddyfile', () => {
  it('lê o site e as diretivas', () => {
    const cfg = lerCaddyfile(CADDYFILE);
    expect(cfg.sites).toHaveLength(1);
    expect(cfg.sites[0].enderecos).toEqual([SITE]);
    expect(cfg.sites[0].diretivas[0]).toMatchObject({ nome: 'reverse_proxy', args: ['web:80'] });
  });

  it('recusa com as frases do Caddy 2.10.2', () => {
    expect(() => lerCaddyfile(`${SITE} {\n\trevers_proxy web:80\n}\n`)).toThrow('/etc/caddy/Caddyfile:2: unrecognized directive: revers_proxy');
    expect(() => lerCaddyfile(`${SITE} {\n\treverse_proxy web:8000\n`)).toThrow("syntax error: unexpected token 'web:8000', expecting '}', at /etc/caddy/Caddyfile:2 import chain: ['']");
    expect(() => lerCaddyfile(`${SITE}{\n\treverse_proxy web:8000\n}\n`)).toThrow(`Site addresses cannot end with a curly brace: '${SITE}{' - put a space between the token and the brace, at /etc/caddy/Caddyfile:1`);
  });

  it('o Caddyfile da imagem já está formatado, e o recuo com espaços não', () => {
    expect(formatarCaddyfile(CADDYFILE)).toBe(CADDYFILE);
    expect(formatarCaddyfile(`${SITE} {\nreverse_proxy web:80\n}\n`)).toBe(CADDYFILE);
  });
});

describe('o Caddy num servidor público', () => {
  it('pede o certificado ao subir, e o site responde em HTTPS com o redirecionamento na porta 80', () => {
    const m = mundo();
    expect(m.servidor('docker compose up -d').codigo).toBe(0);
    const logs = m.servidor('docker compose logs caddy').saida;
    expect(logs).toContain('"msg":"certificate obtained successfully"');
    expect(logs).toContain('"issuer":"acme-v02.api.letsencrypt.org-directory"');

    const https = m.casaDiz(`curl -sS https://${SITE}/`);
    expect(https.codigo).toBe(0);
    expect(https.saida).toContain('Welcome to nginx!');

    const cabeca = m.casaDiz(`curl -sSI http://${SITE}/estoque`).saida;
    expect(cabeca).toContain('HTTP/1.1 308 Permanent Redirect\r\n');
    expect(cabeca).toContain(`Location: https://${SITE}/estoque\r\n`);

    const h2 = m.casaDiz(`curl -sSI https://${SITE}/`).saida;
    expect(h2.startsWith('HTTP/2 200 \r\naccept-ranges: bytes\r\nalt-svc: h3=":443"; ma=2592000\r\n')).toBe(true);
    expect(h2).toContain('via: 1.1 Caddy\r\n');
  });

  it('sem o registro na zona, o Let\'s Encrypt não acha o nome, e o Caddy tenta de novo no tempo do certmagic', () => {
    const m = mundo({ dns: false });
    m.servidor('docker compose up -d');
    let logs = m.servidor('docker compose logs caddy').saida;
    expect(logs).toContain(`DNS problem: NXDOMAIN looking up A for ${SITE}`);
    const espera = linhasDoLog(logs.replace(/^caddy-1 {2}\| /gm, '')).find(l => l.msg === 'will retry');
    expect(espera).toMatchObject({ attempt: 1, retrying_in: 60 });
    expect(m.casaDiz(`curl -sS https://${SITE}/`).saida).toBe(`curl: (6) Could not resolve host: ${SITE}\n`);

    m.net.zona[SITE] = IP;
    andarRelogio(m.vps.docker, 61);
    logs = m.servidor('docker compose logs caddy').saida;
    expect(logs).toContain('"msg":"certificate obtained successfully"');
    expect(m.casaDiz(`curl -sS https://${SITE}/`).saida).toContain('Welcome to nginx!');
  });

  it('pelo endereço não há certificado, e o aperto de mão é recusado', () => {
    const m = mundo();
    m.servidor('docker compose up -d');
    expect(m.casaDiz(`curl -sS https://${IP}/`)).toEqual({ saida: 'curl: (35) OpenSSL/3.0.13: error:0A000438:SSL routines::tlsv1 alert internal error\n', codigo: 35 });
  });

  it('sem volume em /data, cada contêiner novo pede outro certificado, e o sexto da semana é recusado', () => {
    const m = mundo({ volume: false });
    for (let i = 0; i < LIMITE_POR_SEMANA; i++) {
      m.servidor('docker compose up -d --force-recreate caddy');
      expect(m.servidor('docker compose logs caddy').saida).toContain('"msg":"certificate obtained successfully"');
    }
    m.servidor('docker compose up -d --force-recreate caddy');
    const logs = m.servidor('docker compose logs caddy').saida;
    expect(logs).toContain('urn:ietf:params:acme:error:rateLimited - too many certificates (5) already issued for this exact set of identifiers in the last 168h0m0s');
    expect(m.casaDiz(`curl -sS https://${SITE}/`).codigo).toBe(35);
  });

  it('com o volume, recriar o contêiner não pede certificado nenhum', () => {
    const m = mundo();
    m.servidor('docker compose up -d');
    m.servidor('docker compose up -d --force-recreate caddy');
    const logs = m.servidor('docker compose logs caddy').saida;
    expect(logs).toContain('storage cleaning happened too recently; skipping for now');
    expect(logs).not.toContain("certificate obtained successfully");
    expect(m.net.acme?.emissoes).toHaveLength(1);
  });

  it('o upstream com o nome errado dá 502, e o erro fica no log do Caddy', () => {
    const m = mundo({ caddyfile: `${SITE} {\n\treverse_proxy app:80\n}\n` });
    m.servidor('docker compose up -d');
    const r = m.casaDiz(`curl -sSi https://${SITE}/`).saida;
    expect(r).toContain('HTTP/2 502 \r\n');
    expect(m.servidor('docker compose logs caddy').saida).toContain('"msg":"dial tcp: lookup app on 127.0.0.11:53: no such host"');
  });

  it('o Caddyfile com a diretiva errada derruba o contêiner, com a linha', () => {
    const m = mundo({ caddyfile: `${SITE} {\n\trevers_proxy web:80\n}\n` });
    m.servidor('docker compose up -d');
    expect(m.servidor('docker compose ps -a').saida).toMatch(/Exited \(1\)/);
    expect(m.servidor('docker compose logs caddy').saida).toContain('Error: adapting config using caddyfile: /etc/caddy/Caddyfile:2: unrecognized directive: revers_proxy');
  });

  it('a porta publicada só no 127.0.0.1 não se alcança de fora, e se alcança do próprio servidor', () => {
    const m = mundo();
    const compose = `services:\n  web:\n    image: nginx:1.27-alpine\n    ports:\n      - "127.0.0.1:8080:80"\n`;
    porNo(m.vps.sis, '/home/deploy/app/compose.yaml', arquivoSh(compose, QUANDO_DE_TESTE));
    m.servidor('docker compose up -d');
    expect(m.servidor('docker compose ps').saida).toContain('127.0.0.1:8080->80/tcp');
    expect(m.casaDiz(`curl -sS http://${IP}:8080/`).saida).toBe(`curl: (7) Failed to connect to ${IP} port 8080 after 0 ms: Couldn't connect to server\n`);
    expect(m.servidor('curl -sS http://localhost:8080/').saida).toContain('Welcome to nginx!');
  });

  it('o reload troca a configuração sem derrubar, e recusa a errada sem mexer na que vale', () => {
    const m = mundo();
    m.servidor('docker compose up -d');
    porNo(m.vps.sis, '/home/deploy/app/Caddyfile', arquivoSh(`${SITE} {\n\trevers_proxy web:80\n}\n`, QUANDO_DE_TESTE));
    const errado = m.servidor('docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile --adapter caddyfile');
    expect(errado.codigo).toBe(1);
    expect(errado.saida).toContain('unrecognized directive: revers_proxy');
    expect(m.casaDiz(`curl -sS https://${SITE}/`).saida).toContain('Welcome to nginx!');
    expect(m.servidor('docker compose exec caddy caddy version').saida).toBe('v2.10.2 h1:g/gTYjGMD0dec+UgMw8SnfmJ3I9+M2TdvoRL/Ovu6U8=\n');
  });
});
