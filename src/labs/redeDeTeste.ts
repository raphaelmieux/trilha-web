import { acharSh, arquivoSh, pastaSh, porNo, type Sistema } from './bashSistema';
import { novoDocker } from './dockerEstado';
import { novaInternet, servidorSsh, type Internet, type Maquina } from './internet';
import { programasDoSsh, type Programas } from './sshSimulado';
import { TerminalEmRede } from './terminalEmRede';

/** Um computador de casa e um servidor, para as travas do ssh: o lado simulado dos dois testes. */

export const QUANDO_DE_TESTE = 1797944400;
export const MOTD_DE_TESTE = 'Welcome to Ubuntu 24.04.3 LTS (GNU/Linux 6.8.0-90-generic x86_64)\n\n';

export function sistemaDeTeste(usuario: string): Sistema {
  const casa = pastaSh({}, QUANDO_DE_TESTE, 0o750);
  return { disco: pastaSh({ home: pastaSh({ [usuario]: casa }, QUANDO_DE_TESTE), tmp: pastaSh({}, QUANDO_DE_TESTE, 0o777) }, QUANDO_DE_TESTE), usuario, agora: QUANDO_DE_TESTE, crontab: null, correio: [] };
}

export function mundoDeSsh(ip: string, nomes: Record<string, string> = {}): { net: Internet; casa: Maquina; vps: Maquina; term: TerminalEmRede } {
  const net = novaInternet();
  const sCasa = sistemaDeTeste('desbravador'), sVps = sistemaDeTeste('deploy');
  const casa: Maquina = { nome: 'clube', ip: '192.168.0.20', sis: sCasa, docker: novoDocker(sCasa, []), publica: false };
  const vps: Maquina = { nome: 'vps-pioneiros', ip, sis: sVps, docker: novoDocker(sVps, []), publica: true, sshd: servidorSsh('vps', MOTD_DE_TESTE) };
  net.maquinas.push(casa, vps);
  for (const n of Object.keys(nomes)) net.zona[n] = nomes[n];
  const progs = new Map<Maquina, Programas>();
  const programasDe = (m: Maquina): Programas => {
    if (!progs.has(m)) progs.set(m, programasDoSsh(net, m, programasDe));
    return progs.get(m)!;
  };
  return { net, casa, vps, term: new TerminalEmRede(net, casa, '/home/desbravador', programasDe) };
}

/** Põe a chave pública do computador no authorized_keys do servidor, como o painel do provedor faz ao criar a máquina. */
export function autorizarNoServidor(casa: Maquina, vps: Maquina) {
  const pub = acharSh(casa.sis.disco, '/home/desbravador/.ssh/id_ed25519.pub')!.conteudo!;
  porNo(vps.sis, '/home/deploy/.ssh', pastaSh({}, QUANDO_DE_TESTE, 0o700));
  porNo(vps.sis, '/home/deploy/.ssh/authorized_keys', arquivoSh(pub, QUANDO_DE_TESTE, 0o600));
}
