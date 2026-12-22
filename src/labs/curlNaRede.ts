import { absoluto, arquivoSh, porNo } from './bashSistema';
import type { Fds, Shell } from './bashExecucao';
import { atenderNoCaddy, dataHttp } from './caddySimulado';
import type { Container, Docker } from './dockerEstado';
import { atenderNoPython, visaoDoContainer, type Contexto } from './dockerProcessos';
import { atenderNoNginx } from './dockerServicos';
import { resolver, type Internet, type Maquina } from './internet';

/**
 * O curl 8.5.0 de uma máquina da internet da CC-IE003: o do computador de
 * casa pedindo o site pelo nome, e o do servidor pedindo a si mesmo.
 *
 * O caminho de um pedido é o de verdade, e cada parada tem o erro dela, com a
 * frase que o curl escreve:
 *
 * - **o nome**: sem registro na zona, `(6) Could not resolve host`. É o que se
 *   vê nos primeiros minutos depois de criar o registro, e o que se vê para
 *   sempre com o nome digitado errado;
 * - **o endereço**: o que ninguém tem não responde, e o curl desiste depois de
 *   mais de dois minutos, `(28)`. É o firewall do provedor, ou o IP do
 *   servidor antigo no registro;
 * - **a porta**: sem contêiner publicado nela, o servidor recusa na hora,
 *   `(7)`. A porta publicada em `127.0.0.1` só se alcança da própria máquina —
 *   é como o aplicativo fica atrás do Caddy sem ninguém de fora o alcançar por
 *   baixo do HTTPS;
 * - **o certificado**: o Caddy sem certificado para aquele nome recusa o
 *   aperto de mão, `(35)`, e o curl pedindo por IP nunca acha certificado.
 *
 * Quem responde é o que o contêiner roda: o Caddy (`caddySimulado.ts`), o
 * servidor do Python e o nginx, os mesmos do `docker` da CC-IE002.
 */

export interface PedidoNaRede {
  url: string;
  metodo?: string;
  cabecalhos?: [string, string][];
  corpo?: Uint8Array;
}

export type EntregaNaRede =
  | { tipo: 'resposta'; versao: '1.0' | '1.1' | '2'; status: number; frase: string; cabecalhos: [string, string][]; corpo: Uint8Array }
  | { tipo: 'erro'; codigo: number; texto: string };

interface Endereco { https: boolean; host: string; porta: number; caminho: string }

export function lerUrl(url: string): Endereco | null {
  const m = /^(?:(https?):\/\/)?([^/:?#\s]+)(?::(\d+))?([/?][^\s#]*)?$/i.exec(url);
  if (!m) return null;
  const https = (m[1] ?? 'http').toLowerCase() === 'https';
  const porta = m[3] ? Number(m[3]) : https ? 443 : 80;
  let caminho = m[4] ?? '/';
  if (caminho.startsWith('?')) caminho = `/${caminho}`;
  return { https, host: m[2].toLowerCase(), porta, caminho };
}

const utf8 = (t: string) => new TextEncoder().encode(t);

/** O contêiner que recebe a conexão naquela porta da máquina, quando há algum. */
function quemOuve(m: Maquina, porta: number, daPropria: boolean): Container | undefined {
  return m.docker.containers.find(c => c.estado === 'running' && c.portas.some(p =>
    p.host === porta && (!p.ip || p.ip === '0.0.0.0' || (daPropria && p.ip === '127.0.0.1'))));
}

let portaDoCliente = 51200;

/**
 * Um pedido HTTP pela internet simulada, de uma máquina. É o que o curl
 * escreve na tela e o que o navegador do laboratório mostra.
 */
export function pedirNaRede(net: Internet, de: Maquina, ctx: Contexto, p: PedidoNaRede): EntregaNaRede {
  const end = lerUrl(p.url);
  if (!end) return { tipo: 'erro', codigo: 3, texto: 'URL rejected: Malformed input to a URL function' };
  const r = resolver(net, de, end.host);
  if ('erro' in r && r.erro === 'nome') return { tipo: 'erro', codigo: 6, texto: `Could not resolve host: ${end.host}` };
  if ('erro' in r) return { tipo: 'erro', codigo: 28, texto: `Failed to connect to ${end.host} port ${end.porta} after 135014 ms: Couldn't connect to server` };
  const propria = r.maquina === de;
  const c = quemOuve(r.maquina, end.porta, propria);
  const recusa: EntregaNaRede = { tipo: 'erro', codigo: 7, texto: `Failed to connect to ${end.host} port ${end.porta} after 0 ms: Couldn't connect to server` };
  if (!c) return recusa;
  const d = r.maquina.docker;
  const porta = c.portas.find(x => x.host === end.porta)!;
  const portaDeDentro = Number(porta.container.split('/')[0]);
  const metodo = p.metodo ?? (p.corpo?.length ? 'POST' : 'GET');
  const corpo = p.corpo ?? new Uint8Array(0);
  const cabecalhos = p.cabecalhos ?? [];
  const cliente = propria ? '172.17.0.1' : de.ip;

  if (c.servico === 'caddy') {
    const tlsNaPorta = portaDeDentro === 443;
    if (end.https && !tlsNaPorta) return { tipo: 'erro', codigo: 35, texto: 'OpenSSL/3.0.13: error:0A00010B:SSL routines::wrong version number' };
    if (!end.https && tlsNaPorta) {
      return { tipo: 'resposta', versao: '1.0', status: 400, frase: 'Bad Request', cabecalhos: [], corpo: utf8('Client sent an HTTP request to an HTTPS server.\n') };
    }
    if (portaDeDentro !== 80 && portaDeDentro !== 443) return recusa;
    const resp = atenderNoCaddy(d, c, ctx, { metodo, caminho: end.caminho, host: end.host, porta: end.porta, tls: end.https, cabecalhos: [['user-agent', 'curl/8.5.0'], ['accept', '*/*'], ...cabecalhos.map(([k, v]) => [k.toLowerCase(), v] as [string, string])], corpo, cliente });
    if (resp.tipo === 'tls') return { tipo: 'erro', codigo: 35, texto: 'OpenSSL/3.0.13: error:0A000438:SSL routines::tlsv1 alert internal error' };
    return { ...resp, tipo: 'resposta' };
  }
  if (end.https) return { tipo: 'erro', codigo: 35, texto: 'OpenSSL/3.0.13: error:0A00010B:SSL routines::wrong version number' };
  if (c.servico === 'nginx' && portaDeDentro === 80) {
    const resposta = atenderNoNginx(d, c, visaoDoContainer(d, c), end.caminho, end.host, end.porta);
    const [primeira, ...resto] = resposta.cabecalhos.trimEnd().split('\n');
    const m = /^HTTP\/(\d\.\d) (\d{3}) (.*)$/.exec(primeira);
    return {
      tipo: 'resposta', versao: (m?.[1] ?? '1.1') as '1.1', status: Number(m?.[2] ?? 200), frase: m?.[3] ?? 'OK',
      cabecalhos: resto.filter(Boolean).map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]), corpo: utf8(resposta.corpo),
    };
  }
  const ouve = c.ouve;
  if (c.servico !== 'python' || !ouve || ouve.porta !== portaDeDentro || ['127.0.0.1', 'localhost'].includes(ouve.endereco)) {
    return { tipo: 'erro', codigo: 56, texto: 'Recv failure: Connection reset by peer' };
  }
  const linhas = [`${metodo} ${end.caminho} HTTP/1.1`, `Host: ${end.porta === 80 ? end.host : `${end.host}:${end.porta}`}`, 'User-Agent: curl/8.5.0', 'Accept: */*', ...cabecalhos.map(([k, v]) => `${k}: ${v}`)];
  if (corpo.length) linhas.push(`Content-Length: ${corpo.length}`);
  const cabeca = utf8(`${linhas.join('\r\n')}\r\n\r\n`);
  const bruto = new Uint8Array(cabeca.length + corpo.length);
  bruto.set(cabeca);
  bruto.set(corpo, cabeca.length);
  portaDoCliente += 2;
  const ip = c.redes?.[0]?.ip ?? '172.17.0.2';
  const resposta = atenderNoPython(d, c, ctx, bruto, [propria ? ip.replace(/\.\d+$/, '.1') : de.ip, portaDoCliente]);
  if (!resposta || !resposta.length) return { tipo: 'erro', codigo: 52, texto: 'Empty reply from server' };
  return lerRespostaHttp1(resposta);
}

function lerRespostaHttp1(bytes: Uint8Array): EntregaNaRede {
  const texto = new TextDecoder().decode(bytes);
  const fim = texto.indexOf('\r\n\r\n');
  const [primeira, ...resto] = texto.slice(0, fim < 0 ? texto.length : fim).split('\r\n');
  const m = /^HTTP\/(\d\.\d) (\d{3}) ?(.*)$/.exec(primeira);
  const tamanhoDaCabeca = utf8(texto.slice(0, fim + 4)).length;
  return {
    tipo: 'resposta', versao: (m?.[1] ?? '1.0') as '1.0', status: Number(m?.[2] ?? 200), frase: m?.[3] ?? '',
    cabecalhos: resto.map(l => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]),
    corpo: fim < 0 ? new Uint8Array(0) : bytes.slice(tamanhoDaCabeca),
  };
}

/* ── O programa ───────────────────────────────────────────────────────────── */

const MEDIDOR = '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n                                 Dload  Upload   Total   Spent    Left  Speed\n';
const LINHA_ZERADA = '  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0';

const coluna = (n: number, w: number) => String(n).padStart(w);

/** A linha final do medidor de progresso, com o total que veio. */
function linhaDoMedidor(total: number): string {
  const vel = total * 10;
  return `100 ${coluna(total, 5)}  100 ${coluna(total, 5)}    0     0 ${coluna(vel, 6)}      0 --:--:-- --:--:-- --:--:-- ${coluna(vel, 5)}`;
}

function cabecaDaResposta(r: Extract<EntregaNaRede, { tipo: 'resposta' }>): string {
  const linha = r.versao === '2' ? `HTTP/2 ${r.status} ` : `HTTP/${r.versao} ${r.status} ${r.frase}`;
  return `${[linha, ...r.cabecalhos.map(([k, v]) => `${k}: ${v}`)].join('\r\n')}\r\n\r\n`;
}

/**
 * O `curl` como programa do bash: as opções que as lições usam, e as outras
 * recusadas pelo nome, em português, porque é o simulador e não o curl que
 * não as tem.
 */
export function curlNaRede(net: Internet, de: Maquina, ctx: Contexto, args: string[], fds: Fds, sh: Shell): number {
  let silencioso = false;
  let mostrarErro = false;
  let incluir = false;
  let soCabeca = false;
  let seguir = false;
  let falhar = false;
  let saida: string | undefined;
  let formato: string | undefined;
  let metodo: string | undefined;
  const dados: string[] = [];
  const extras: [string, string][] = [];
  let url = '';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const longas: Record<string, () => void> = {
      '--silent': () => { silencioso = true; }, '--show-error': () => { mostrarErro = true; }, '--include': () => { incluir = true; },
      '--head': () => { soCabeca = true; }, '--location': () => { seguir = true; }, '--fail': () => { falhar = true; },
      '--insecure': () => {},
    };
    if (longas[a]) { longas[a](); continue; }
    if (a === '-o' || a === '--output') { saida = args[++i]; continue; }
    if (a === '-w' || a === '--write-out') { formato = args[++i]; continue; }
    if (a === '-X' || a === '--request') { metodo = args[++i]; continue; }
    if (a === '-d' || a === '--data') { dados.push(args[++i] ?? ''); continue; }
    if (a === '-H' || a === '--header') {
      const h = args[++i] ?? '';
      extras.push([h.slice(0, h.indexOf(':')).trim(), h.slice(h.indexOf(':') + 1).trim()]);
      continue;
    }
    if (/^-[a-zA-Z]+$/.test(a)) {
      let ok = true;
      for (const l of a.slice(1)) {
        if (l === 's') silencioso = true;
        else if (l === 'S') mostrarErro = true;
        else if (l === 'i') incluir = true;
        else if (l === 'I') soCabeca = true;
        else if (l === 'L') seguir = true;
        else if (l === 'f') falhar = true;
        else if (l === 'k') continue;
        else { ok = false; break; }
      }
      if (ok) continue;
    }
    if (a.startsWith('-')) { fds[2].escrever(`[simulador] a opção ${a} do curl não faz parte deste laboratório.\n`); return 2; }
    url = a;
  }
  if (!url) { fds[2].escrever("curl: try 'curl --help' or 'curl --manual' for more information\n"); return 2; }
  const terminal = fds[1].ehTerminal;
  const medidor = !silencioso && (!terminal || saida !== undefined);
  const erroVisivel = !silencioso || mostrarErro;
  const corpoDoPedido = utf8(dados.join('&'));
  const verbo = metodo ?? (soCabeca ? 'HEAD' : dados.length ? 'POST' : 'GET');
  const cabecalhosDoPedido: [string, string][] = dados.length ? [['Content-Type', 'application/x-www-form-urlencoded'], ...extras] : extras;

  let atual = url;
  let r: EntregaNaRede;
  let saltos = 0;
  let escrito = '';
  for (;;) {
    r = pedirNaRede(net, de, ctx, { url: atual, metodo: verbo, cabecalhos: cabecalhosDoPedido, corpo: corpoDoPedido });
    if (r.tipo === 'erro') break;
    const local = r.cabecalhos.find(([k]) => k.toLowerCase() === 'location')?.[1];
    if (incluir || soCabeca) escrito += cabecaDaResposta(r);
    if (seguir && local && [301, 302, 303, 307, 308].includes(r.status) && saltos < 50) {
      saltos++;
      atual = local;
      continue;
    }
    break;
  }
  if (r.tipo === 'erro') {
    if (medidor) fds[2].escrever(`${MEDIDOR}\r${LINHA_ZERADA}\r${LINHA_ZERADA}\n`);
    if (erroVisivel) fds[2].escrever(`curl: (${r.codigo}) ${r.texto}\n`);
    if (formato) fds[1].escrever(formato.replace(/%\{http_code\}/g, '000').replace(/\\n/g, '\n'));
    return r.codigo;
  }
  if (falhar && r.status >= 400) {
    if (medidor) fds[2].escrever(`${MEDIDOR}\r${LINHA_ZERADA}\r${LINHA_ZERADA}\n`);
    if (erroVisivel) fds[2].escrever(`curl: (22) The requested URL returned error: ${r.status}\n`);
    return 22;
  }
  const corpo = soCabeca ? '' : new TextDecoder().decode(r.corpo);
  const tudo = escrito + corpo;
  if (medidor) fds[2].escrever(`${MEDIDOR}\r${LINHA_ZERADA}\r${linhaDoMedidor(r.corpo.length)}\n`);
  if (saida !== undefined && saida !== '-' && saida !== '/dev/null') {
    const caminho = absoluto(sh.cwd, saida);
    if (!porNo(sh.sis, caminho, arquivoSh(tudo, sh.sis.agora))) {
      if (erroVisivel) fds[2].escrever(`curl: (23) Failure writing output to destination\n`);
      return 23;
    }
  } else if (saida !== '/dev/null') fds[1].escrever(tudo);
  if (formato) {
    fds[1].escrever(formato
      .replace(/%\{http_code\}|%\{response_code\}/g, String(r.status))
      .replace(/%\{url_effective\}/g, atual)
      .replace(/%\{num_redirects\}/g, String(saltos))
      .replace(/\\n/g, '\n'));
  }
  return 0;
}

/** Para quem desenha a página: a data de agora no cabeçalho, como o servidor a escreveria. */
export const dataDaResposta = (d: Docker) => dataHttp(d.agora);
