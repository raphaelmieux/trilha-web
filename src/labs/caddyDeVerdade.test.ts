import { afterAll, describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { arquivoSh, pastaSh, porNo } from './bashSistema';
import { novoDocker } from './dockerEstado';
import { novaInternet, servidorSsh, type Maquina } from './internet';
import { programasNaRede } from './programasNaRede';
import { MOTD_DE_TESTE, QUANDO_DE_TESTE, sistemaDeTeste } from './redeDeTeste';
import { TerminalEmRede } from './terminalEmRede';

/*
  O Caddy da CC-IE003 contra o Caddy 2.10.2 de verdade.

  O Let's Encrypt de verdade não se alcança de um teste — e mesmo alcançável,
  cada execução gastaria o limite semanal de alguém. No lugar dele vai o
  Pebble, o servidor ACME de testes do próprio Let's Encrypt, com o
  challtestsrv fazendo o papel do DNS público. O Caddy recebe só o bloco
  global que aponta para o Pebble; o resto do Caddyfile e o compose são os
  da lição.

  O que se compara é o que a pessoa vê: a sequência do log do Caddy — nível,
  logger, mensagem e os campos que dizem o que aconteceu (o nome, a
  tentativa, quanto falta para a próxima, o código) — e o que o curl escreve
  do computador de casa. O que é do Pebble sai dos dois lados: o endereço do
  diretório, as contas, os pedidos, o emissor e o texto do problema, que o
  Let's Encrypt de produção escreve com outras palavras. Também saem as duas
  linhas cuja ordem é corrida de goroutines no Caddy de verdade.

  Para rodar numa máquina com Docker:
  docker build -t trilha-curl .github/rigs/curl && CADDY_LOCAL=1 npx vitest run src/labs/caddyDeVerdade.test.ts
*/

const SITE = 'almoxarifado.pioneiros.example';
const IP_SIM = '203.0.113.10';
const IP_REAL = '10.33.0.10';
const CADDY = 'mirror.gcr.io/library/caddy:2.10.2@sha256:c3d7ee5d2b11f9dc54f947f68a734c84e9c9666c92c88a7f30b9cba5da182adb';
const NGINX = 'nginx:1.27-alpine';
const PEBBLE = 'ghcr.io/letsencrypt/pebble:2.8.0';
const DNS = 'ghcr.io/letsencrypt/pebble-challtestsrv:2.8.0';
const CURL = 'trilha-curl';

function disponivel(): boolean {
  const v = spawnSync('docker', ['image', 'inspect', CURL, PEBBLE, DNS], { encoding: 'utf8' });
  if (process.env.EXIGE_CADDY && v.status !== 0) {
    throw new Error(`As imagens ${CURL}, ${PEBBLE} e ${DNS} precisam estar no CI: é contra elas que o Caddy da CC-IE003 é conferido. Veja o job "docker" do ci.yml.`);
  }
  return v.status === 0 && !!(process.env.EXIGE_CADDY || process.env.CADDY_LOCAL);
}
const temCaddy = disponivel();

type Passo =
  | { sobe: true }
  | { curl: string }
  | { logs: true }
  | { parar: string }
  | { recriar: true }
  | { estado: true };

interface Caso { nome: string; dns: boolean; caddyfile: string; passos: Passo[] }

const CADDYFILE = `${SITE} {\n\treverse_proxy web:80\n}\n`;

const CASOS: Caso[] = [
  { nome: 'o certificado, o HTTPS, o redirecionamento e o 502', dns: true, caddyfile: CADDYFILE, passos: [
    { sobe: true },
    { logs: true },
    { curl: `-sS -i https://${SITE}/` },
    { curl: `-sS -i http://${SITE}/estoque` },
    { curl: `-sS -o /dev/null -w "%{http_code}\\n" -L http://${SITE}/` },
    { curl: `-sS https://<ip>/` },
    { curl: `-sS -i http://${SITE}:443/` },
    { parar: 'web' },
    { curl: `-sS -i https://${SITE}/` },
    { logs: true },
    { recriar: true },
    { logs: true },
  ] },
  { nome: 'o nome que não está na zona', dns: false, caddyfile: CADDYFILE, passos: [
    { sobe: true },
    { logs: true },
    { curl: `-sS https://${SITE}/` },
  ] },
  { nome: 'a diretiva escrita errado', dns: true, caddyfile: `${SITE} {\n\trevers_proxy web:80\n}\n`, passos: [
    { sobe: true },
    { estado: true },
    { logs: true },
  ] },
];

const COMPOSE = `services:
  web:
    image: ${NGINX}
  caddy:
    image: caddy:2.10.2
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddy_data:/data
volumes:
  caddy_data:
`;

/* ── A normalização ───────────────────────────────────────────────────────── */

/** Os campos do log que dizem o que aconteceu; o resto é do Pebble ou do relógio. */
const CAMPOS = ['identifier', 'attempt', 'retrying_in', 'domains', 'file', 'adapter', 'server_name', 'https_port', 'http_port', 'name', 'status', 'signal', 'exit_code', 'authz_status', 'names', 'address', 'storage', 'addr', 'network'];
/** Estas o Caddy de verdade escreve de goroutines que correm juntas, e a ordem muda de uma execução para outra. */
const CORRIDAS = new Set(['started background certificate maintenance', 'finished cleaning storage units']);
/** A limpeza do armazenamento corre ao lado de tudo: sai do meio e vai para o fim do trecho. */
const AO_LADO = new Set(['cleaning storage unit', 'storage cleaning happened too recently; skipping for now']);
/** Até aqui, os servidores sobem em paralelo: o trecho se compara como conjunto. */
const FIM_DA_SUBIDA = 'serving initial configuration';
/**
 * O Caddy sorteia por qual desafio começa. Se começa pelo http-01 e ele
 * falha, tenta o tls-alpn-01; se começa pelo tls-alpn-01, para ali. E cada
 * um serve a chave por um caminho. A sequência inteira de tentativas vira uma
 * linha só, e quem diz se deu certo é a linha que vem depois dela.
 */
const DESAFIO = /^(trying to solve challenge|served key authentication|challenge failed|validating authorization)/;

export function eventosDoLog(texto: string): string[] {
  const linhas: { msg: string; texto: string }[] = [];
  for (const bruta of texto.split('\n')) {
    const l = bruta.replace(/^caddy-1\s+\| /, '');
    if (!l.startsWith('{')) { if (l.trim()) linhas.push({ msg: l, texto: l }); continue; }
    const j = JSON.parse(l) as Record<string, unknown>;
    const msg = String(j.msg).replace(/GOMAXPROCS=\d+/, 'GOMAXPROCS=N');
    if (CORRIDAS.has(msg)) continue;
    /* O aviso do buffer de UDP depende do kernel de quem roda: aparece no Ubuntu de fábrica e some onde o buffer já é grande. */
    if (msg.startsWith('failed to sufficiently increase receive buffer size')) continue;
    if (DESAFIO.test(msg)) {
      if (linhas[linhas.length - 1]?.msg !== 'desafios') linhas.push({ msg: 'desafios', texto: '(as tentativas de desafio)' });
      continue;
    }
    const campos = CAMPOS.filter(k => k in j).map(k => `${k}=${JSON.stringify(j[k])}`);
    linhas.push({ msg, texto: [j.level, j.logger ?? '-', msg, ...campos].join(' ') });
  }
  const out: string[] = [];
  const subida: string[] = [];
  const lado: string[] = [];
  let subindo = false;
  for (const l of linhas) {
    if (l.msg.startsWith('maxprocs:')) subindo = true;
    if (AO_LADO.has(l.msg)) { lado.push(l.texto); continue; }
    if (subindo) {
      subida.push(l.texto);
      if (l.msg === FIM_DA_SUBIDA) { out.push(...subida.sort()); subida.length = 0; subindo = false; }
      continue;
    }
    out.push(l.texto);
  }
  out.push(...subida.sort(), ...lado);
  /*
    O servidor da porta 80 avisa que fica sem HTTP/2 e sem HTTP/3 no mesmo
    instante em que a manutenção dos certificados pede o primeiro, e cada
    execução escreve um antes do outro. Os dois avisos vão para antes do pedido.
  */
  for (let i = 0; i < out.length; i++) {
    if (!out[i].startsWith('info tls.obtain acquiring lock')) continue;
    let j = i + 1;
    while (j < out.length && /^warn http HTTP\/[23] skipped/.test(out[j])) j++;
    if (j > i + 1) out.splice(i, j - i, ...out.slice(i + 1, j), out[i]);
  }
  return out;
}

const ESPACOS_DO_NGINX = /^(etag|last-modified): .*$/gim;

export function normalizarCurl(texto: string, ip: string): string {
  return texto
    .split(ip).join('<ip>')
    .replace(/^(date): .*$/gim, '$1: <data>')
    .replace(ESPACOS_DO_NGINX, '$1: <x>');
}

/* ── O lado simulado ──────────────────────────────────────────────────────── */

function rodarNoSimulador(caso: Caso): string[] {
  const net = novaInternet();
  const sCasa = sistemaDeTeste('desbravador');
  const sVps = sistemaDeTeste('deploy');
  porNo(sVps, '/home/deploy/app', pastaSh({
    'compose.yaml': arquivoSh(COMPOSE.replace(NGINX, 'nginx:1.27-alpine'), QUANDO_DE_TESTE),
    Caddyfile: arquivoSh(caso.caddyfile, QUANDO_DE_TESTE),
  }, QUANDO_DE_TESTE));
  const casa: Maquina = { nome: 'clube', ip: '192.168.0.20', sis: sCasa, docker: novoDocker(sCasa, []), publica: false };
  const vps: Maquina = { nome: 'vps', ip: IP_SIM, sis: sVps, docker: novoDocker(sVps, []), publica: true, sshd: servidorSsh('vps', MOTD_DE_TESTE) };
  net.maquinas.push(casa, vps);
  if (caso.dns) net.zona[SITE] = IP_SIM;
  const progs = programasNaRede(net, { python: null });
  const servidor = new TerminalEmRede(net, vps, '/home/deploy/app', progs);
  const deCasa = new TerminalEmRede(net, casa, '/home/desbravador', progs);
  const texto = (t: TerminalEmRede, linha: string) => t.digitar(linha).trechos.map(x => x.texto).join('');
  let lidos = 0;
  const saida: string[] = [];
  for (const p of caso.passos) {
    if ('sobe' in p) texto(servidor, 'docker compose up -d');
    else if ('parar' in p) texto(servidor, `docker compose stop ${p.parar}`);
    else if ('recriar' in p) texto(servidor, 'docker compose up -d --force-recreate caddy');
    else if ('estado' in p) saida.push(texto(servidor, `docker compose ps -a caddy web --format '{{.Service}} {{.State}}'`));
    else if ('logs' in p) {
      const ev = eventosDoLog(texto(servidor, 'docker compose logs caddy'));
      saida.push(ev.slice(lidos).join('\n'));
      lidos = ev.length;
    } else {
      const linha = `curl ${p.curl.replace('<ip>', IP_SIM)}`;
      const r = deCasa.digitar(linha);
      saida.push(`${normalizarCurl(r.trechos.map(x => x.texto).join(''), IP_SIM)}[${r.codigo}]`);
    }
  }
  return saida;
}

/* ── O lado de verdade ────────────────────────────────────────────────────── */

const PEBBLE_CFG = {
  pebble: {
    listenAddress: '0.0.0.0:14000', managementListenAddress: '0.0.0.0:15000',
    certificate: 'test/certs/localhost/cert.pem', privateKey: 'test/certs/localhost/key.pem',
    httpPort: 80, tlsPort: 443, ocspResponderURL: '', externalAccountBindingRequired: false,
    retryAfter: { authz: 3, order: 5 }, profiles: { default: { description: 'trilha', validityPeriod: 7776000 } },
  },
};

const RIG = `networks:
  default:
    ipam:
      config:
        - subnet: 10.33.0.0/24
          ip_range: 10.33.0.128/25
services:
  caddy:
    ports: !reset []
    volumes:
      - ./Caddyfile.rig:/etc/caddy/Caddyfile
      - ./pebble.minica.pem:/pebble.pem:ro
    networks:
      default:
        ipv4_address: ${IP_REAL}
  dns:
    image: ${DNS}
    command: ["-defaultIPv4", "", "-defaultIPv6", "", "-http01", "", "-https01", "", "-tlsalpn01", "", "-doh", ""]
    networks:
      default:
        ipv4_address: 10.33.0.2
  pebble:
    image: ${PEBBLE}
    command: ["-config", "/c.json", "-dnsserver", "10.33.0.2:8053"]
    environment:
      - PEBBLE_VA_NOSLEEP=1
    volumes:
      - ./pebble.json:/c.json:ro
    networks:
      default:
        ipv4_address: 10.33.0.3
  cli:
    image: ${CURL}
    command: ["sleep", "infinity"]
__HOSTS__`;

const pastas: string[] = [];

function sh(pasta: string, linha: string): { saida: string; codigo: number } {
  const r = spawnSync('bash', ['-c', linha], { cwd: pasta, encoding: 'utf8', timeout: 180_000 });
  return { saida: (r.stdout ?? '') + (r.stderr ?? ''), codigo: r.status ?? -1 };
}

function rodarDeVerdade(caso: Caso): string[] {
  const pasta = mkdtempSync(join(tmpdir(), 'trilha-caddy-'));
  pastas.push(pasta);
  writeFileSync(join(pasta, 'compose.yaml'), COMPOSE.replace('caddy:2.10.2', CADDY));
  /* O computador de casa acha o nome pela zona: sem o registro, nem ele acha. */
  writeFileSync(join(pasta, 'compose.rig.yaml'), RIG.replace('__HOSTS__', caso.dns ? `    extra_hosts:\n      - "${SITE}:${IP_REAL}"\n` : ''));
  writeFileSync(join(pasta, 'Caddyfile'), caso.caddyfile);
  writeFileSync(join(pasta, 'Caddyfile.rig'), `{\n\tacme_ca https://pebble:14000/dir\n\tacme_ca_root /pebble.pem\n}\n\n${caso.caddyfile}`);
  writeFileSync(join(pasta, 'pebble.json'), JSON.stringify(PEBBLE_CFG));
  const dc = 'docker compose -p trilhacaddy -f compose.yaml -f compose.rig.yaml';
  sh(pasta, `${dc} down -v --remove-orphans`);
  const prep = sh(pasta, `${dc} up -d dns pebble cli web`);
  if (prep.codigo !== 0) throw new Error(prep.saida);
  sh(pasta, `${dc} cp pebble:/test/certs/pebble.minica.pem ./pebble.minica.pem`);
  sh(pasta, `for i in $(seq 50); do ${dc} exec -T cli curl -sk https://pebble:14000/dir >/dev/null && break; sleep 0.2; done`);
  if (caso.dns) sh(pasta, `${dc} exec -T cli curl -s -X POST -d '{"host":"${SITE}.","addresses":["${IP_REAL}"]}' http://dns:8055/add-a`);
  sh(pasta, `${dc} exec -T cli sh -c 'curl -sk https://pebble:15000/roots/0 > /usr/local/share/ca-certificates/pebble.crt && update-ca-certificates >/dev/null 2>&1'`);
  /* O Caddy de verdade obtém em segundos; o simulado, na hora. Espera-se o fim da primeira tentativa. */
  const esperar = () => sh(pasta, `for i in $(seq 150); do ${dc} logs caddy 2>&1 | grep -q -e 'releasing lock' -e 'will retry' -e 'Error:' && break; ${dc} ps -a caddy --format '{{.State}}' | grep -q exited && break; sleep 0.2; done`);
  let lidos = 0;
  const saida: string[] = [];
  try {
    for (const p of caso.passos) {
      if ('sobe' in p) { sh(pasta, `${dc} up -d caddy`); esperar(); }
      else if ('parar' in p) sh(pasta, `${dc} stop ${p.parar}`);
      else if ('recriar' in p) { sh(pasta, `${dc} up -d --force-recreate caddy`); sh(pasta, 'sleep 1'); }
      else if ('estado' in p) saida.push(sh(pasta, `${dc} ps -a caddy web --format '{{.Service}} {{.State}}'`).saida);
      else if ('logs' in p) {
        /* O bloco global do Pebble empurra o Caddyfile da lição cinco linhas para baixo. */
        const ev = eventosDoLog(sh(pasta, `${dc} logs caddy`).saida.replace(/Caddyfile:(\d+)/g, (_, n: string) => `Caddyfile:${Number(n) - 5}`));
        saida.push(ev.slice(lidos).join('\n'));
        lidos = ev.length;
      } else {
        const r = sh(pasta, `${dc} exec -T cli curl ${p.curl.replace('<ip>', IP_REAL)}`);
        saida.push(`${normalizarCurl(r.saida, IP_REAL)}[${r.codigo}]`);
      }
    }
  } finally {
    sh(pasta, `${dc} down -v --remove-orphans`);
  }
  return saida;
}

afterAll(() => { for (const p of pastas) rmSync(p, { recursive: true, force: true }); });

describe.skipIf(!temCaddy)('o Caddy simulado contra o Caddy 2.10.2 e o Pebble', () => {
  for (const caso of CASOS) {
    it(caso.nome, () => {
      const real = rodarDeVerdade(caso);
      expect(rodarNoSimulador(caso)).toEqual(real);
    }, 240_000);
  }
});

describe('a normalização da trava do Caddy', () => {
  it('põe os avisos da porta 80 antes do pedido do certificado, que correm juntos', () => {
    const log = (msg: string, logger: string, nivel = 'info') => `caddy-1  | ${JSON.stringify({ level: nivel, ts: 1, logger, msg })}`;
    const pedido = log('acquiring lock', 'tls.obtain');
    const avisos = [log('HTTP/2 skipped because it requires TLS', 'http', 'warn'), log('HTTP/3 skipped because it requires TLS', 'http', 'warn')];
    expect(eventosDoLog([pedido, ...avisos].join('\n'))).toEqual(eventosDoLog([...avisos, pedido].join('\n')));
    expect(eventosDoLog([...avisos, pedido].join('\n'))[2]).toBe('info tls.obtain acquiring lock');
  });

  it('tira do log o que é do relógio e do Pebble, e guarda o que aconteceu', () => {
    const ev = eventosDoLog('caddy-1  | {"level":"error","ts":1.5,"logger":"tls.obtain","msg":"will retry","error":"x","attempt":1,"retrying_in":60,"elapsed":1.05}\n');
    expect(ev).toEqual(['error tls.obtain will retry attempt=1 retrying_in=60']);
  });

  it('o simulado roda os três casos sem o Docker', () => {
    for (const caso of CASOS) expect(rodarNoSimulador(caso).length).toBe(caso.passos.filter(p => !('sobe' in p || 'parar' in p || 'recriar' in p)).length);
  });
});
