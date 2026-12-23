import { absoluto, acharSh, arquivoSh, gravar, pastaSh, porNo, type NoSh, type Sistema } from './bashSistema';
import type { Fds, Shell } from './bashExecucao';
import { bashC } from './bashSimulado';
import {
  arquivoPrivado, blobDe, BITS_DO_TIPO, conferirNoKnownHosts, desenhoDaChave, impressao, lerArquivoPrivado, lerLinhaPublica,
  linhaEmbaralhada, linhaPublica, mesmaChave, NOME_DO_TIPO, nomeNoKnownHosts, tirarDoKnownHosts, type TipoDeChave,
} from './chavesSsh';
import { IPV4, PAROU_NA_PERGUNTA, perguntar, resolver, semente, type Internet, type Maquina } from './internet';

/**
 * O `ssh`, o `scp`, o `ssh-keygen` e o `ssh-keyscan` da CC-IE003: o OpenSSH
 * 9.6 do Ubuntu 24.04, nos lugares que a implantação usa.
 *
 * As frases são as do OpenSSH, copiadas de uma execução de verdade, e é
 * `sshSimulado.test.ts` que confere. Três decisões erram calado se invertidas:
 *
 * - **o servidor só aceita chave.** Uma máquina de nuvem nasce com o login
 *   por senha desligado, e é por isso que a recusa diz "(publickey)" e nada
 *   mais. Um servidor que aceitasse senha ensinaria a digitar senha;
 * - **a chave privada com permissão aberta é ignorada**, com o aviso grande.
 *   É o tropeço do primeiro deploy pela esteira: `echo "$CHAVE" > id` grava
 *   com 0644, e o ssh recusa a chave antes de tentar;
 * - **a máquina reconstruída tem outra chave de host**, e o known_hosts
 *   acusa. O plano de recuperação passa por aí: o servidor novo responde no
 *   mesmo endereço, e o ssh desconfia dele com razão.
 */

export type Programas = NonNullable<Shell['externos']>;

const casaDe = (sis: Sistema) => (sis.usuario === 'root' ? '/root' : `/home/${sis.usuario}`);

function garantirPasta(sis: Sistema, caminho: string, modo = 0o755) {
  let atual = '';
  for (const p of caminho.split('/').filter(Boolean)) {
    atual += `/${p}`;
    if (!acharSh(sis.disco, atual)) porNo(sis, atual, pastaSh({}, sis.agora, atual === caminho ? modo : 0o755));
  }
}

const ler = (sis: Sistema, caminho: string) => {
  const n = acharSh(sis.disco, caminho);
  return n?.tipo === 'arquivo' ? n : null;
};

/* ── A conexão: achar a máquina, conferir o host e a chave ───────────────── */

interface Opcoes { identidades: string[]; porta: number; o: Record<string, string>; usuario?: string; tty?: boolean }

const COM_VALOR = new Set(['-i', '-p', '-P', '-o', '-l', '-F', '-E', '-J', '-L', '-R', '-D', '-c', '-m', '-b', '-S', '-W']);

interface Conectado { maquina: Maquina; usuario: string; casa: string }

/**
 * Tudo o que acontece antes de o servidor dizer sim: o nome, a porta, a
 * chave do host e a chave da pessoa. Devolve a máquina, ou o código com que
 * o programa sai — já tendo escrito o que o OpenSSH escreve.
 */
function conectar(net: Internet, m: Maquina, fds: Fds, host: string, usuario: string, op: Opcoes): Conectado | number {
  const err = (t: string) => fds[2].escrever(t);
  const r = resolver(net, m, host);
  if ('erro' in r) {
    if (r.erro === 'nome') err(`ssh: Could not resolve hostname ${host}: Name or service not known\n`);
    else err(`ssh: connect to host ${host} port ${op.porta}: Connection timed out\n`);
    return 255;
  }
  const alvo = r.maquina;
  if (!alvo.sshd || op.porta !== 22) { err(`ssh: connect to host ${host} port ${op.porta}: Connection refused\n`); return 255; }
  alvo.sis.agora = m.sis.agora;

  /* O host. */
  const chaveDoHost = alvo.sshd.chaves['ssh-ed25519'];
  const casa = casaDe(m.sis);
  const arqKh = op.o.userknownhostsfile ?? `${casa}/.ssh/known_hosts`;
  const nome = nomeNoKnownHosts(host.toLowerCase(), op.porta);
  const kh = arqKh === '/dev/null' ? '' : ler(m.sis, arqKh)?.conteudo ?? '';
  const conf = conferirNoKnownHosts(kh, nome, chaveDoHost);
  const fp = impressao(chaveDoHost.blob);
  if (conf.estado === 'diferente') {
    err(['@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
      '@    WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!     @',
      '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
      'IT IS POSSIBLE THAT SOMEONE IS DOING SOMETHING NASTY!',
      'Someone could be eavesdropping on you right now (man-in-the-middle attack)!',
      'It is also possible that a host key has just been changed.',
      'The fingerprint for the ED25519 key sent by the remote host is',
      `${fp}.`,
      'Please contact your system administrator.',
      `Add correct host key in ${arqKh} to get rid of this message.`,
      `Offending ED25519 key in ${arqKh}:${conf.linha}`,
      '  remove with:',
      `  ssh-keygen -f '${arqKh}' -R '${host}'`,
      `Host key for ${host} has changed and you have requested strict checking.`,
      'Host key verification failed.', ''].join('\n'));
    return 255;
  }
  if (conf.estado === 'desconhecido') {
    const estrito = (op.o.stricthostkeychecking ?? 'ask').toLowerCase();
    const lote = (op.o.batchmode ?? 'no').toLowerCase() === 'yes';
    let aceita = estrito === 'no' || estrito === 'off' || estrito === 'accept-new';
    if (!aceita) {
      if (estrito === 'yes' || lote) { err('Host key verification failed.\n'); return 255; }
      let texto = `The authenticity of host '${host} (${r.ip})' can't be established.\nED25519 key fingerprint is ${fp}.\nThis key is not known by any other names.\nAre you sure you want to continue connecting (yes/no/[fingerprint])? `;
      for (;;) {
        const resp = perguntar(net, fds, 2, texto);
        if (resp === null) {
          if (net.pendente) return PAROU_NA_PERGUNTA;
          err('Host key verification failed.\n');
          return 255;
        }
        const t = resp.trim();
        if (t === 'yes' || t === fp) { aceita = true; break; }
        if (t === 'no') { err('Host key verification failed.\n'); return 255; }
        texto = "Please type 'yes', 'no' or the fingerprint: ";
      }
    }
    if (arqKh !== '/dev/null') {
      garantirPasta(m.sis, `${casa}/.ssh`, 0o700);
      const linha = linhaEmbaralhada(nome, chaveDoHost, semente(net, 'sal'));
      gravar(m.sis, arqKh, `${kh}${kh && !kh.endsWith('\n') ? '\n' : ''}${linha}\n`);
    }
    err(`Warning: Permanently added '${nome}' (ED25519) to the list of known hosts.\n`);
  }

  /* A pessoa. */
  const padrao = ['id_rsa', 'id_ecdsa', 'id_ecdsa_sk', 'id_ed25519', 'id_ed25519_sk'].map(n => `${casa}/.ssh/${n}`);
  const soEssas = (op.o.identitiesonly ?? 'no').toLowerCase() === 'yes';
  const tentar: string[] = [];
  for (const i of op.identidades) {
    const c = absoluto(m.sis.usuario === 'root' ? '/root' : casa, i.replace(/^~(?=\/)/, casa));
    if (!acharSh(m.sis.disco, c)) err(`Warning: Identity file ${i} not accessible: No such file or directory.\n`);
    else tentar.push(c);
  }
  if (!op.identidades.length || !soEssas) for (const c of padrao) if (ler(m.sis, c) && !tentar.includes(c)) tentar.push(c);
  const autorizadas = usuario === alvo.sis.usuario ? chavesAutorizadas(alvo.sis, usuario) : [];
  for (const c of tentar) {
    const no = ler(m.sis, c);
    if (!no) continue;
    if (no.modo & 0o077) {
      err(['@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
        '@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @',
        '@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@',
        `Permissions ${(no.modo & 0o777).toString(8).padStart(4, '0')} for '${c}' are too open.`,
        'It is required that your private key files are NOT accessible by others.',
        'This private key will be ignored.',
        `Load key "${c}": bad permissions`, ''].join('\n'));
      continue;
    }
    const lida = lerArquivoPrivado(no.conteudo ?? '');
    if (lida === 'invalido') { err(`Load key "${c}": error in libcrypto\n`); continue; }
    if (autorizadas.some(a => mesmaChave(a, lida.blob))) return { maquina: alvo, usuario, casa: casaDe(alvo.sis) };
  }
  err(`${usuario}@${host}: Permission denied (publickey).\n`);
  return 255;
}

/**
 * As chaves que o servidor aceita para a conta. O sshd confere as permissões
 * antes de ler (StrictModes): o authorized_keys que outros podem escrever é
 * ignorado inteiro, sem aviso para quem tenta entrar.
 */
function chavesAutorizadas(sis: Sistema, usuario: string): Uint8Array[] {
  const casa = usuario === 'root' ? '/root' : `/home/${usuario}`;
  const pasta = acharSh(sis.disco, `${casa}/.ssh`);
  const arq = ler(sis, `${casa}/.ssh/authorized_keys`);
  if (!pasta || !arq || (pasta.modo & 0o022) || (arq.modo & 0o022)) return [];
  return (arq.conteudo ?? '').split('\n').map(lerLinhaPublica).filter(c => !!c).map(c => c!.blob);
}

function lerOpcoes(args: string[], fds: Fds): { op: Opcoes; resto: string[] } | number {
  const op: Opcoes = { identidades: [], porta: 22, o: {} };
  let i = 0;
  for (; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('-') || a === '-') break;
    if (COM_VALOR.has(a)) {
      const v = args[++i];
      if (v === undefined) { fds[2].escrever(`ssh: option requires an argument -- ${a.slice(1)}\n`); return 255; }
      if (a === '-i') op.identidades.push(v);
      else if (a === '-p' || a === '-P') op.porta = Number(v);
      else if (a === '-l') op.usuario = v;
      else if (a === '-o') { const [k, ...vs] = v.split(/=|\s+/); op.o[k.toLowerCase()] = vs.join('='); }
      continue;
    }
    if (a === '-t') op.tty = true;
    else if (a === '-T') op.tty = false;
  }
  return { op, resto: args.slice(i) };
}

const destino = (d: string, op: Opcoes, sis: Sistema) => {
  const at = d.lastIndexOf('@');
  return at >= 0 ? { usuario: d.slice(0, at), host: d.slice(at + 1) } : { usuario: op.usuario ?? sis.usuario, host: d };
};

/* ── ssh ──────────────────────────────────────────────────────────────────── */

const USO_SSH = `usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] [-b bind_address]
           [-c cipher_spec] [-D [bind_address:]port] [-E log_file]
           [-e escape_char] [-F configfile] [-I pkcs11] [-i identity_file]
           [-J destination] [-L address] [-l login_name] [-m mac_spec]
           [-O ctl_cmd] [-o option] [-P tag] [-p port] [-R address]
           [-S ctl_path] [-W host:port] [-w local_tun[:remote_tun]]
           destination [command [argument ...]]
       ssh [-Q query_option]
`;

function ssh(net: Internet, m: Maquina, programasDe: (m: Maquina) => Programas, args: string[], fds: Fds, sh: Shell): number {
  m.sis = sh.sis;
  if (args[0] === '-V') { fds[2].escrever('OpenSSH_9.6p1 Ubuntu-3ubuntu13.20, OpenSSL 3.0.13 30 Jan 2024\n'); return 0; }
  const l = lerOpcoes(args, fds);
  if (typeof l === 'number') return l;
  const [dest, ...cmd] = l.resto;
  if (!dest) { fds[2].escrever(USO_SSH); return 255; }
  const { usuario, host } = destino(dest, l.op, m.sis);
  const c = conectar(net, m, fds, host, usuario, l.op);
  if (typeof c === 'number') return c;
  const comando = cmd.join(' ');
  if (comando) return rodarLa(c, programasDe, comando, fds[0].resto(), fds);
  if (fds[0].ehTerminal && l.op.tty !== false) {
    fds[1].escrever(c.maquina.sshd!.motd);
    net.entrar = { maquina: c.maquina, usuario: c.usuario };
    return 0;
  }
  fds[2].escrever('Pseudo-terminal will not be allocated because stdin is not a terminal.\n');
  return rodarLa(c, programasDe, fds[0].resto(), '', fds);
}

/** O comando roda no shell da conta, na casa dela, e o que ele escreve volta pela conexão. */
function rodarLa(c: Conectado, programasDe: (m: Maquina) => Programas, comando: string, entrada: string, fds: Fds): number {
  const r = bashC(c.maquina.sis, c.casa, comando, { entrada, externos: programasDe(c.maquina) });
  c.maquina.sis = r.sistema;
  c.maquina.docker.host = r.sistema;
  for (const t of r.trechos) fds[t.fd].escrever(t.texto);
  return r.codigo;
}

/* ── scp ──────────────────────────────────────────────────────────────────── */

const lerQualquer = (sis: Sistema, caminho: string) => acharSh(sis.disco, caminho) ?? null;

/** A cópia que chega do outro lado: as mesmas permissões, e a hora de agora, como o scp sem -p. */
function copiaDoNo(no: NoSh, agora: number): NoSh {
  if (no.tipo === 'arquivo') return { ...arquivoSh(no.conteudo ?? '', agora, no.modo & 0o777), binario: no.binario };
  return { tipo: 'pasta', modo: no.modo & 0o777, mtime: agora, filhos: Object.fromEntries(Object.entries(no.filhos ?? {}).map(([k, f]) => [k, copiaDoNo(f, agora)])) };
}

/** Os arquivos de uma pasta, na ordem em que o scp -r os manda, com o caminho de cada um. */
function arquivosDe(no: NoSh, nome: string): { nome: string; bytes: number }[] {
  if (no.tipo === 'arquivo') return [{ nome, bytes: new TextEncoder().encode(no.conteudo ?? '').length }];
  return Object.entries(no.filhos ?? {}).flatMap(([k, f]) => arquivosDe(f, k));
}

function scp(net: Internet, m: Maquina, args: string[], fds: Fds, sh: Shell): number {
  m.sis = sh.sis;
  const err = (t: string) => fds[2].escrever(t);
  const l = lerOpcoes(args.filter(a => a !== '-r' && a !== '-q' && a !== '-p'), fds);
  if (typeof l === 'number') return l;
  const quieto = args.includes('-q');
  const recursivo = args.includes('-r');
  const ops = l.resto;
  if (ops.length < 2) { err('usage: scp [-346ABCOpqRrsTv] [-c cipher] [-D sftp_server_path] [-F ssh_config]\n           [-i identity_file] [-J destination] [-l limit] [-o ssh_option]\n           [-P port] [-S program] [-X sftp_option] source ... target\n'); return 1; }
  const remoto = (x: string) => /^([^/:]+@)?[^/:]+:/.test(x);
  const partir = (x: string) => { const i = x.indexOf(':'); return { dest: x.slice(0, i), caminho: x.slice(i + 1) }; };
  const alvoTxt = ops[ops.length - 1];
  const fontes = ops.slice(0, -1);
  const local = (c: string) => absoluto(sh.cwd, c.replace(/^~(?=\/|$)/, casaDe(m.sis)));
  const progresso = (nome: string, bytes: number) => {
    if (quieto || !fds[1].ehTerminal) return;
    const vel = `${Math.max(0.1, bytes / 400).toFixed(1)}KB/s`;
    fds[1].escrever(`${nome.padEnd(46)}100% ${String(bytes).padStart(4)}    ${vel.padStart(8)}   00:00    \n`);
  };
  if (remoto(alvoTxt)) {
    for (const f of fontes) {
      if (!lerQualquer(m.sis, local(f))) { err(`scp: stat local "${f}": No such file or directory\n`); return 255; }
    }
    const { dest, caminho } = partir(alvoTxt);
    const { usuario, host } = destino(dest, l.op, m.sis);
    const c = conectar(net, m, fds, host, usuario, l.op);
    if (typeof c === 'number') { if (c !== PAROU_NA_PERGUNTA) err('scp: Connection closed\n'); return c; }
    const s = c.maquina.sis;
    let codigo = 0;
    for (const f of fontes) {
      const no = lerQualquer(m.sis, local(f))!;
      const nome = f.replace(/\/+$/, '').split('/').pop()!;
      if (no.tipo === 'pasta' && !recursivo) {
        /* Sem o -r, a pasta é recusada e as outras fontes seguem: o código só diz que alguma falhou. */
        err(`scp: local "${local(f)}" is not a regular file\nscp: failed to upload file ${f} to ${caminho || '.'}\n`);
        codigo = 1;
        continue;
      }
      const base = caminho ? absoluto(c.casa, caminho.replace(/^~(?=\/|$)/, c.casa)) : c.casa;
      const existente = acharSh(s.disco, base);
      let final = base;
      if (existente?.tipo === 'pasta') final = `${base}/${nome}`;
      else if (caminho.endsWith('/') || !acharSh(s.disco, base.slice(0, base.lastIndexOf('/')) || '/')) {
        err(`scp: dest open "${caminho}": ${caminho.endsWith('/') ? 'Failure' : 'No such file or directory'}\nscp: failed to upload file ${f} to ${caminho}\n`);
        codigo = 1;
        continue;
      }
      porNo(s, final, copiaDoNo(no, s.agora));
      for (const a of arquivosDe(no, nome)) progresso(a.nome, a.bytes);
    }
    return codigo;
  }
  if (fontes.length !== 1 || !remoto(fontes[0])) { err('[simulador] o scp deste laboratório copia de um computador para outro: scp arquivo usuario@servidor:pasta/ ou scp usuario@servidor:arquivo .\n'); return 1; }
  const { dest, caminho } = partir(fontes[0]);
  const { usuario, host } = destino(dest, l.op, m.sis);
  const c = conectar(net, m, fds, host, usuario, l.op);
  if (typeof c === 'number') { if (c !== PAROU_NA_PERGUNTA) err('scp: Connection closed\n'); return c; }
  const origem = absoluto(c.casa, caminho.replace(/^~(?=\/|$)/, c.casa));
  const no = lerQualquer(c.maquina.sis, origem);
  if (!no) { err(`scp: ${caminho}: No such file or directory\n`); return 1; }
  if (no.tipo === 'pasta' && !recursivo) { err(`scp: download ${origem}: not a regular file\n`); return 1; }
  const nome = origem.split('/').pop()!;
  const base = local(alvoTxt);
  const final = acharSh(m.sis.disco, base)?.tipo === 'pasta' ? `${base}/${nome}` : base;
  porNo(m.sis, final, copiaDoNo(no, m.sis.agora));
  for (const a of arquivosDe(no, nome)) progresso(a.nome, a.bytes);
  return 0;
}

/* ── ssh-keygen ───────────────────────────────────────────────────────────── */

const TIPOS: Record<string, TipoDeChave> = { ed25519: 'ssh-ed25519', rsa: 'ssh-rsa', ecdsa: 'ecdsa-sha2-nistp256' };
const ARQUIVO_PADRAO: Record<TipoDeChave, string> = { 'ssh-ed25519': 'id_ed25519', 'ssh-rsa': 'id_rsa', 'ecdsa-sha2-nistp256': 'id_ecdsa' };

function sshKeygen(net: Internet, m: Maquina, args: string[], fds: Fds, sh: Shell): number {
  m.sis = sh.sis;
  const out = (t: string) => fds[1].escrever(t);
  const err = (t: string) => fds[2].escrever(t);
  const casa = casaDe(m.sis);
  const op: Record<string, string> = {};
  const flags = new Set<string>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (['-t', '-f', '-N', '-C', '-R', '-b', '-E'].includes(a)) op[a] = args[++i] ?? '';
    else if (/^-[lvqyH]+$/.test(a)) for (const c of a.slice(1)) flags.add(c);
    else { err(`[simulador] a opção ${a} do ssh-keygen não faz parte deste laboratório.\n`); return 1; }
  }
  const arq = (c: string) => absoluto(sh.cwd, c.replace(/^~(?=\/|$)/, casa));

  if ('-R' in op) {
    const kh = arq(op['-f'] ?? `${casa}/.ssh/known_hosts`);
    const no = ler(m.sis, kh);
    if (!no) { err(`do_known_hosts: hostkeys_foreach failed for ${kh}: No such file or directory\n`); return 255; }
    const r = tirarDoKnownHosts(no.conteudo ?? '', op['-R']);
    if (!r.tiradas.length) { out(`Host ${op['-R']} not found in ${kh}\n`); return 0; }
    porNo(m.sis, `${kh}.old`, arquivoSh(no.conteudo ?? '', m.sis.agora, no.modo));
    no.conteudo = r.texto;
    for (const n of r.tiradas) out(`# Host ${op['-R']} found: line ${n}\n`);
    out(`${kh} updated.\nOriginal contents retained as ${kh}.old\n`);
    return 0;
  }

  if (flags.has('l') || flags.has('y')) {
    if (!op['-f']) { err('[simulador] diga o arquivo da chave com -f: ssh-keygen -l -f ~/.ssh/id_ed25519.pub\n'); return 1; }
    const no = ler(m.sis, arq(op['-f']));
    if (!no) { err(`ssh-keygen: ${op['-f']}: No such file or directory\n`); return 255; }
    const t = no.conteudo ?? '';
    const lida = t.includes('PRIVATE KEY') ? lerArquivoPrivado(t) : lerLinhaPublica(t.split('\n')[0]);
    if (!lida || lida === 'invalido') { err(`${op['-f']} is not a key file.\n`); return 255; }
    if (flags.has('y')) {
      if (!t.includes('PRIVATE KEY')) { err(`Load key "${op['-f']}": invalid format\n`); return 255; }
      out(`${linhaPublica(lida)}\n`);
      return 0;
    }
    out(`${BITS_DO_TIPO[lida.tipo]} ${impressao(lida.blob)} ${lida.comentario || 'no comment'} (${NOME_DO_TIPO[lida.tipo]})\n`);
    if (flags.has('v')) out(`${desenhoDaChave(lida.tipo, lida.blob)}\n`);
    return 0;
  }

  const tipo = TIPOS[op['-t'] ?? 'rsa'];
  if (!tipo) { err(`unknown key type ${op['-t']}\n`); return 255; }
  const quieto = flags.has('q');
  const pastaSsh = `${casa}/.ssh`;
  const avisoDePasta = () => {
    if (acharSh(m.sis.disco, pastaSsh)) return;
    garantirPasta(m.sis, pastaSsh, 0o700);
    if (!quieto) out(`Created directory '${pastaSsh}'.\n`);
  };
  let caminho: string;
  if ('-f' in op) {
    caminho = arq(op['-f']);
    if (caminho.startsWith(`${pastaSsh}/`)) avisoDePasta();
    if (!quieto) out(`Generating public/private ${NOME_DO_TIPO[tipo].toLowerCase()} key pair.\n`);
  } else {
    if (!quieto) out(`Generating public/private ${NOME_DO_TIPO[tipo].toLowerCase()} key pair.\n`);
    const padrao = `${pastaSsh}/${ARQUIVO_PADRAO[tipo]}`;
    const r = perguntar(net, fds, 1, `Enter file in which to save the key (${padrao}): `);
    if (r === null && net.pendente) return PAROU_NA_PERGUNTA;
    caminho = r?.trim() ? arq(r.trim()) : padrao;
    avisoDePasta();
  }
  if (acharSh(m.sis.disco, caminho)) {
    out(`${caminho} already exists.\n`);
    const r = perguntar(net, fds, 1, 'Overwrite (y/n)? ');
    if (r === null) {
      if (net.pendente) return PAROU_NA_PERGUNTA;
      out('Overwrite (y/n)? ');
      return 1;
    }
    if (!/^y/i.test(r.trim())) return 1;
  }
  const pai = caminho.slice(0, caminho.lastIndexOf('/')) || '/';
  if (acharSh(m.sis.disco, pai)?.tipo !== 'pasta') { err(`Saving key "${caminho}" failed: No such file or directory\n`); return 255; }
  if (!('-N' in op)) {
    for (;;) {
      const a = perguntar(net, fds, 1, 'Enter passphrase (empty for no passphrase): ');
      if (a === null && net.pendente) return PAROU_NA_PERGUNTA;
      const b = perguntar(net, fds, 1, 'Enter same passphrase again: ');
      if (b === null && net.pendente) return PAROU_NA_PERGUNTA;
      if ((a ?? '') === (b ?? '')) break;
      out('Passphrases do not match.  Try again.\n');
    }
  }
  const comentario = op['-C'] ?? `${m.sis.usuario}@${m.nome}`;
  const s = semente(net, `chave:${m.nome}:${caminho}`);
  const pub = { tipo, blob: blobDe(tipo, s), comentario };
  porNo(m.sis, caminho, arquivoSh(arquivoPrivado(pub, s), m.sis.agora, 0o600));
  porNo(m.sis, `${caminho}.pub`, arquivoSh(`${linhaPublica(pub)}\n`, m.sis.agora, 0o644));
  if (!quieto) {
    out(`Your identification has been saved in ${caminho}\nYour public key has been saved in ${caminho}.pub\nThe key fingerprint is:\n${impressao(pub.blob)} ${comentario}\nThe key's randomart image is:\n${desenhoDaChave(tipo, pub.blob)}\n`);
  }
  return 0;
}

/* ── ssh-keyscan ──────────────────────────────────────────────────────────── */

function sshKeyscan(net: Internet, m: Maquina, args: string[], fds: Fds, sh: Shell): number {
  m.sis = sh.sis;
  let tipos: TipoDeChave[] | null = null;
  let embaralhar = false;
  let porta = 22;
  const hosts: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-t') tipos = (args[++i] ?? '').split(',').map(t => TIPOS[t.replace(/^ssh-/, '')]).filter(Boolean);
    else if (a === '-H') embaralhar = true;
    else if (a === '-p') porta = Number(args[++i]);
    else if (a === '-q') continue;
    else hosts.push(a);
  }
  for (const h of hosts) {
    const r = resolver(net, m, h);
    if ('erro' in r) { if (r.erro === 'nome') fds[2].escrever(`getaddrinfo ${h}: Name or service not known\n`); continue; }
    if (!r.maquina.sshd || porta !== 22) continue;
    const quais = tipos ?? (['ssh-rsa', 'ecdsa-sha2-nistp256', 'ssh-ed25519'] as TipoDeChave[]);
    const tentativas = tipos ? tipos.length : 5;
    for (let i = 0; i < tentativas; i++) fds[2].escrever(`# ${h}:${porta} ${r.maquina.sshd.versao}\n`);
    for (const t of quais) {
      const chave = r.maquina.sshd.chaves[t];
      const nome = nomeNoKnownHosts(h, porta);
      fds[1].escrever(`${embaralhar ? linhaEmbaralhada(nome, chave, semente(net, 'sal')) : `${nome} ${t} ${linhaPublica(chave).split(' ')[1]}`}\n`);
    }
  }
  return 0;
}

/** Os quatro programas do OpenSSH de uma máquina. `programasDe` dá os de outra, para o comando remoto. */
export function programasDoSsh(net: Internet, m: Maquina, programasDe: (m: Maquina) => Programas): Programas {
  return {
    ssh: (a, f, s) => ssh(net, m, programasDe, a, f, s),
    scp: (a, f, s) => scp(net, m, a, f, s),
    'ssh-keygen': (a, f, s) => sshKeygen(net, m, a, f, s),
    'ssh-keyscan': (a, f, s) => sshKeyscan(net, m, a, f, s),
    hostname: (a, f) => {
      if (a[0] === '-I') { f[1].escrever(`${m.ip} \n`); return 0; }
      f[1].escrever(`${m.nome}\n`);
      return 0;
    },
  };
}

export { IPV4 };
