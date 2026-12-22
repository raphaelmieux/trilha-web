import { absoluto, acharSh, clonarNo, pastaSh, porNo } from './bashSistema';
import type { Fds, Shell } from './bashExecucao';
import { construir } from './dockerBuild';
import {
  ESPEC, ErroDeUso, erroDeArgumentos, lerOpcoes, tem, valor, valores, type Lidas,
} from './dockerCli';
import {
  acharContainer, acharImagem, comEtiqueta, duracaoHumana, nomeSorteado, novoId, tabela, tamanhoHumano,
  type Container, type Docker, type Imagem, type Linha, type Montagem, type PortaPublicada,
} from './dockerEstado';
import { acharPublica, imagemPublica, IMAGENS_PUBLICAS } from './dockerImagens';
import { executar, garantirPasta, visaoDoContainer, type Contexto } from './dockerProcessos';
import { atenderNoNginx, iniciarServico, pararServico } from './dockerServicos';

/**
 * O `docker` da CC-IE002: o que cada subcomando faz e escreve.
 *
 * Ele é um programa do terminal da CC-IE001, ligado pelo gancho `externos` do
 * bash simulado — e por isso o `$PWD` de `-v "$PWD:/app"` se expande, o
 * `docker ps | grep web` funciona e o `&&` encadeia como no computador do
 * clube. O daemon mora fora do comando: dois `docker run` seguidos veem os
 * mesmos contêineres.
 *
 * O relógio anda um segundo por comando, que é o que faz o `docker ps`
 * escrever "2 seconds ago" e o `sleep 300` de um contêiner acabar quando o
 * tempo dele passou.
 */

export interface Saidas {
  escrever(fd: 1 | 2, t: string): void;
  entrada: string;
  /** O terminal é interativo: o `-t` vale. */
  terminal: boolean;
  /** As variáveis exportadas do shell, para o `-e NOME` sem valor. */
  ambiente: Record<string, string>;
  cwd: string;
}

export const VERSAO_DO_DOCKER = 'Docker version 29.9.3, build 5457199';

/* ── O relógio ────────────────────────────────────────────────────────────── */

/** Os contêineres que dormiam e acordaram terminam com 0. */
export function andarRelogio(d: Docker, segundos = 1) {
  d.agora += segundos;
  for (const c of d.containers) {
    if (c.estado === 'running' && c.servico === 'sleep' && c.acordaEm !== undefined && c.acordaEm <= d.agora) {
      c.estado = 'exited';
      c.codigo = 0;
      c.terminado = c.acordaEm;
      c.servico = undefined;
    }
  }
  for (const c of [...d.containers]) if (c.rm && c.estado === 'exited') removerContainer(d, c);
}

/* ── Os pedaços em comum ──────────────────────────────────────────────────── */

const NOME_VALIDO = /^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/;

/** O comando como o `docker ps` o mostra: entre aspas, com os argumentos de espaço entre plicas. */
function comandoMostrado(argv: string[], limite = true): string {
  const t = argv.map(a => (/[\s'"]/.test(a) || a === '' ? `'${a}'` : a)).join(' ');
  const corpo = limite && [...t].length > 20 ? `${[...t].slice(0, 19).join('')}…` : t;
  return `"${corpo}"`;
}

function portasMostradas(c: Container): string {
  if (c.estado !== 'running') return '';
  return c.portas.map(p => `0.0.0.0:${p.host}->${p.container}`).join(', ');
}

function statusMostrado(d: Docker, c: Container): string {
  if (c.estado === 'running') return `Up ${duracaoHumana(d.agora - c.iniciado)}`;
  if (c.estado === 'exited') return `Exited (${c.codigo}) ${duracaoHumana(d.agora - c.terminado)} ago`;
  return 'Created';
}

function escreverLinhas(s: Saidas, linhas: Linha[]) {
  for (const l of linhas) s.escrever(l.fd, l.texto);
}

/** O pull de uma imagem do registro, com as linhas que o Docker escreve. */
function puxar(d: Docker, ref: string, s: Saidas, fd: 1 | 2, comoPull: boolean): Imagem | 'nao-existe' {
  const pub = acharPublica(ref);
  const [repo, etiqueta] = ref.split(':');
  if (!pub) return 'nao-existe';
  s.escrever(fd, `${etiqueta}: Pulling from library/${repo}\n`);
  for (const c of pub.camadas) s.escrever(fd, `${c}: Pulling fs layer\n`);
  for (const c of pub.camadas) s.escrever(fd, `${c}: Download complete\n`);
  for (const c of pub.camadas) s.escrever(fd, `${c}: Pull complete\n`);
  s.escrever(fd, `Digest: sha256:${pub.id}\nStatus: Downloaded newer image for ${ref}\n`);
  if (comoPull) s.escrever(1, `docker.io/library/${ref}\n`);
  const img = imagemPublica(pub);
  img.criada = Math.min(img.criada, d.agora);
  d.imagens.push(img);
  return img;
}

export function removerContainer(d: Docker, c: Container, comVolumes = c.rm) {
  pararServico(d, c);
  d.containers = d.containers.filter(x => x !== c);
  if (comVolumes) {
    for (const m of c.montagens) {
      if (m.tipo === 'volume' && /^[0-9a-f]{64}$/.test(m.origem) && !d.containers.some(x => x.montagens.some(y => y.origem === m.origem))) {
        d.volumes = d.volumes.filter(v => v.nome !== m.origem);
      }
    }
  }
}

/* ── docker run ───────────────────────────────────────────────────────────── */

function lerPorta(texto: string): PortaPublicada | string {
  const [semProto, proto = 'tcp'] = texto.split('/');
  const partes = semProto.split(':');
  const container = partes[partes.length - 1];
  const host = partes.length >= 2 ? partes[partes.length - 2] : '';
  const numero = (t: string) => /^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= 65535;
  if (!numero(container)) return `invalid containerPort: ${container}`;
  if (host && !numero(host)) return `invalid hostPort: ${host}`;
  return { host: host ? Number(host) : 0, container: `${container}/${proto}` };
}

function proximaPortaLivre(d: Docker): number {
  const usadas = new Set(d.containers.flatMap(c => c.portas.map(p => p.host)));
  let p = 32768;
  while (usadas.has(p)) p++;
  return p;
}

function montagensDoRun(d: Docker, l: Lidas, s: Saidas, img: Imagem): Montagem[] | string {
  const ms: Montagem[] = [];
  for (const v of valores(l, 'volume')) {
    const partes = v.split(':');
    if (partes.length === 1) {
      ms.push({ tipo: 'volume', origem: novoId(d), destino: partes[0] });
      continue;
    }
    const [origem, destino] = partes;
    if (!destino.startsWith('/')) return `invalid volume specification: '${v}': invalid mount config for type "volume": invalid mount path: '${destino}' mount path must be absolute`;
    if (/^[./~]/.test(origem)) {
      const caminho = absoluto(s.cwd, origem.replace(/^~(?=\/|$)/, s.ambiente.HOME ?? '/root'));
      garantirPasta(d.host, caminho);
      ms.push({ tipo: 'bind', origem: caminho, destino });
    } else ms.push({ tipo: 'volume', origem, destino });
  }
  /* O VOLUME que a imagem declara e ninguém montou vira um volume anônimo: é assim que o Postgres guarda dados mesmo sem -v. */
  for (const destino of img.config.volumes) {
    if (!ms.some(m => m.destino === destino)) ms.push({ tipo: 'volume', origem: novoId(d), destino });
  }
  for (const m of ms) {
    if (m.tipo !== 'volume') continue;
    let vol = d.volumes.find(x => x.nome === m.origem);
    if (!vol) { vol = { nome: m.origem, criado: d.agora, dados: pastaSh({}, d.agora) }; d.volumes.push(vol); }
    /* Volume novo e vazio recebe o que a imagem tem naquele lugar, como o Docker faz na primeira montagem. */
    if (!Object.keys(vol.dados.filhos ?? {}).length && !d.containers.some(c => c.montagens.some(x => x.origem === vol!.nome))) {
      const daImagem = acharSh(img.disco, m.destino);
      if (daImagem?.tipo === 'pasta') vol.dados = clonarNo(daImagem);
    }
  }
  return ms;
}

function ambienteDoRun(l: Lidas, s: Saidas, img: Imagem, d: Docker): string[] {
  let env = [...img.config.env];
  const definir = (k: string, v: string | undefined) => {
    env = env.filter(e => !e.startsWith(`${k}=`));
    if (v !== undefined) env.push(`${k}=${v}`);
  };
  for (const arq of valores(l, 'env-file')) {
    const no = acharSh(d.host.disco, absoluto(s.cwd, arq));
    for (const linha of (no?.conteudo ?? '').split('\n')) {
      const t = linha.trim();
      if (!t || t.startsWith('#')) continue;
      const i = t.indexOf('=');
      if (i < 0) definir(t, s.ambiente[t]); else definir(t.slice(0, i), t.slice(i + 1));
    }
  }
  for (const e of valores(l, 'env')) {
    const i = e.indexOf('=');
    if (i < 0) definir(e, s.ambiente[e]); else definir(e.slice(0, i), e.slice(i + 1));
  }
  return env;
}

const ERRO_DO_EXEC = (x: string) => `failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "${x}": executable file not found in $PATH`;

function iniciar(d: Docker, c: Container, img: Imagem, _s: Saidas, ctx: Contexto, naFrente: boolean, entrada: string | null): { linhas: Linha[]; codigo: number; erroDoDaemon?: string } {
  const conflito = c.portas.find(p => d.containers.some(x => x !== c && x.estado === 'running' && x.portas.some(y => y.host === p.host)));
  if (conflito) {
    return { linhas: [], codigo: 125, erroDoDaemon: `failed to set up container networking: driver failed programming external connectivity on endpoint ${c.nome} (${novoId(d)}): Bind for 0.0.0.0:${conflito.host} failed: port is already allocated` };
  }
  c.iniciado = d.agora;
  const r = executar(d, c, img.tipo, { argv: c.argv, entrada, naFrente }, ctx);
  if (r.naoAchou) return { linhas: [], codigo: 127, erroDoDaemon: ERRO_DO_EXEC(r.naoAchou) };
  c.logs.push(...r.linhas);
  if (r.servindo) {
    c.estado = 'running';
    c.servico = r.servindo;
    c.acordaEm = r.acordaEm;
    const inicio = iniciarServico(d, c, img);
    c.logs.push(...inicio.linhas);
    if (inicio.saiu !== undefined) {
      c.estado = 'exited';
      c.codigo = inicio.saiu;
      c.terminado = d.agora;
      c.servico = undefined;
      return { linhas: [...r.linhas, ...inicio.linhas], codigo: inicio.saiu };
    }
    return { linhas: [...r.linhas, ...inicio.linhas], codigo: 0 };
  }
  c.estado = 'exited';
  c.codigo = r.codigo;
  c.terminado = d.agora;
  return { linhas: r.linhas, codigo: r.codigo };
}


function run(d: Docker, args: string[], s: Saidas, ctx: Contexto): number {
  const l = lerOpcoes('run', args, ESPEC.run, true);
  if (!l.posicionais.length) throw erroDeArgumentos('run', 'at least 1 argument');
  const ref = comEtiqueta(l.posicionais[0]);
  const resto = l.posicionais.slice(1);
  const portas: PortaPublicada[] = [];
  for (const p of valores(l, 'publish')) {
    const r = lerPorta(p);
    if (typeof r === 'string') throw new ErroDeUso(`docker: ${r}\n\nRun 'docker run --help' for more information\n`, 125);
    portas.push(r);
  }
  const nome = valor(l, 'name');
  if (nome !== undefined && !NOME_VALIDO.test(nome)) {
    throw new ErroDeUso(`docker: Error response from daemon: invalid container name (${nome}): ${nome.length < 2 ? 'name must be at least 2 characters' : 'only [a-zA-Z0-9][a-zA-Z0-9_.-] are allowed'}\n\nRun 'docker run --help' for more information\n`, 125);
  }
  const tty = tem(l, 'tty');
  if (tty && tem(l, 'interactive') && !s.terminal) {
    s.escrever(2, 'cannot attach stdin to a TTY-enabled container because stdin is not a terminal\n');
    return 1;
  }
  let img = acharImagem(d, ref);
  if (!img) {
    s.escrever(2, `Unable to find image '${ref}' locally\n`);
    const p = puxar(d, ref, s, 2, false);
    if (p === 'nao-existe') {
      const repo = ref.split(':')[0];
      const conhecido = IMAGENS_PUBLICAS.some(x => x.referencia.split(':')[0] === repo);
      s.escrever(2, conhecido
        ? `docker: Error response from daemon: failed to resolve reference "docker.io/library/${ref}": docker.io/library/${ref}: not found\n\nRun 'docker run --help' for more information\n`
        : `docker: Error response from daemon: pull access denied for ${repo}, repository does not exist or may require 'docker login'\n\nRun 'docker run --help' for more information\n`);
      return 125;
    }
    img = p;
  }
  if (nome !== undefined) {
    const outro = d.containers.find(c => c.nome === nome);
    if (outro) {
      s.escrever(2, `docker: Error response from daemon: Conflict. The container name "/${nome}" is already in use by container "${outro.id}". You have to remove (or rename) that container to be able to reuse that name.\n\nRun 'docker run --help' for more information\n`);
      return 125;
    }
  }
  const ms = montagensDoRun(d, l, s, img);
  if (typeof ms === 'string') { s.escrever(2, `docker: Error response from daemon: ${ms}\n\nRun 'docker run --help' for more information\n`); return 125; }
  const entrypoint = valor(l, 'entrypoint');
  const ep = entrypoint !== undefined ? (entrypoint ? [entrypoint] : []) : img.config.entrypoint ?? [];
  const cmd = resto.length ? resto : entrypoint !== undefined ? [] : img.config.cmd ?? [];
  const id = novoId(d);
  for (const p of portas) if (!p.host) p.host = proximaPortaLivre(d);
  const workdir = valor(l, 'workdir') ? absoluto('/', valor(l, 'workdir')!) : img.config.workdir || '/';
  const c: Container = {
    id, nome: nome ?? nomeSorteado(d), imagemId: img.id, imagemRef: l.posicionais[0], argv: [...ep, ...cmd],
    env: ambienteDoRun(l, s, img, d), workdir, portas, montagens: ms, estado: 'created', codigo: 0,
    criado: d.agora, iniciado: 0, terminado: 0, disco: clonarNo(img.disco), logs: [], rm: tem(l, 'rm'),
  };
  d.containers.unshift(c);
  const detach = tem(l, 'detach');
  if (detach) {
    const r = iniciar(d, c, img, s, ctx, false, null);
    if (r.erroDoDaemon) {
      if (r.codigo === 125) s.escrever(1, `${id}\n`);
      s.escrever(2, `docker: Error response from daemon: ${r.erroDoDaemon}\n\nRun 'docker run --help' for more information\n`);
      return r.codigo;
    }
    s.escrever(1, `${id}\n`);
    if (c.rm && c.estado === 'exited') removerContainer(d, c);
    return 0;
  }
  const r = iniciar(d, c, img, s, ctx, true, tem(l, 'interactive') ? s.entrada : null);
  if (r.erroDoDaemon) {
    s.escrever(2, `docker: Error response from daemon: ${r.erroDoDaemon}\n\nRun 'docker run --help' for more information\n`);
    return r.codigo;
  }
  escreverLinhas(s, r.linhas);
  if (c.estado === 'running') {
    /* O contêiner que serve prende o terminal: quem o solta é o Ctrl+C, que a tela entrega. */
    d.primeiroPlano = c.id;
    return 0;
  }
  if (c.rm) removerContainer(d, c);
  return r.codigo;
}

/* ── docker ps, images e volume ls ────────────────────────────────────────── */

function campoDoFormato(d: Docker, c: Container, campo: string): string {
  switch (campo) {
    case 'ID': return c.id.slice(0, 12);
    case 'Names': return c.nome;
    case 'Image': return c.imagemRef;
    case 'Command': return comandoMostrado(c.argv);
    case 'Status': return statusMostrado(d, c);
    case 'State': return c.estado;
    case 'Ports': return portasMostradas(c);
    case 'CreatedAt': return new Date(c.criado * 1000).toISOString();
    default: return `[simulador] o campo .${campo} não faz parte deste laboratório`;
  }
}

function ps(d: Docker, args: string[], s: Saidas): number {
  const l = lerOpcoes('ps', args, ESPEC.ps, false);
  let lista = tem(l, 'all') ? d.containers : d.containers.filter(c => c.estado === 'running');
  for (const f of valores(l, 'filter')) {
    const [k, v] = f.split('=');
    if (k === 'name') lista = lista.filter(c => c.nome.includes(v));
    else if (k === 'status') lista = lista.filter(c => c.estado === v);
    else if (k === 'ancestor') lista = lista.filter(c => comEtiqueta(c.imagemRef) === comEtiqueta(v));
  }
  if (tem(l, 'quiet')) { s.escrever(1, lista.map(c => `${c.id.slice(0, 12)}\n`).join('')); return 0; }
  const formato = valor(l, 'format');
  if (formato) {
    for (const c of lista) s.escrever(1, `${formato.replace(/\{\{\s*\.(\w+)\s*\}\}/g, (_m: string, campo: string) => campoDoFormato(d, c, campo))}\n`);
    return 0;
  }
  const linhas = [['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES']];
  for (const c of lista) {
    linhas.push([c.id.slice(0, 12), c.imagemRef, comandoMostrado(c.argv), `${duracaoHumana(d.agora - c.criado)} ago`, statusMostrado(d, c), portasMostradas(c), c.nome]);
  }
  s.escrever(1, tabela(linhas));
  return 0;
}

function images(d: Docker, args: string[], s: Saidas): number {
  const l = lerOpcoes('images', args, ESPEC.images, false);
  const filtro = l.posicionais[0];
  let lista = d.imagens.filter(i => i.referencias.length);
  if (filtro) lista = lista.filter(i => i.referencias.some(r => r === comEtiqueta(filtro) || r.split(':')[0] === filtro));
  if (tem(l, 'quiet')) {
    s.escrever(1, [...lista].sort((a, b) => b.criada - a.criada).map(i => `${i.id.slice(0, 12)}\n`).join(''));
    return 0;
  }
  const linhas = lista.flatMap(i => i.referencias.map(r => ({ r, i }))).sort((a, b) => (a.r < b.r ? -1 : 1));
  const largNome = Math.max(5, ...linhas.map(x => x.r.length));
  let t = `${'IMAGE'.padEnd(largNome + 3)}ID             DISK USAGE   CONTENT SIZE   EXTRA\n`;
  for (const { r, i } of linhas) {
    const uso = d.containers.some(c => c.imagemId === i.id) ? 'U' : ' ';
    t += `${r.padEnd(largNome + 3)}${i.id.slice(0, 12)}   ${tamanhoHumano(i.tamanho).padStart(10)}   ${tamanhoHumano(i.conteudo).padStart(12)}   ${uso.padEnd(5)}\n`;
  }
  s.escrever(1, t);
  return 0;
}

/* ── O resto ──────────────────────────────────────────────────────────────── */

function semContainer(s: Saidas, ref: string) { s.escrever(2, `Error response from daemon: No such container: ${ref}\n`); }

function pararContainer(d: Docker, c: Container) {
  if (c.estado !== 'running') return;
  /* O sleep é o processo 1 e ignora o SIGTERM: o Docker espera dez segundos e mata, e o código é 137. */
  const codigo = c.servico === 'sleep' ? 137 : 0;
  pararServico(d, c);
  c.estado = 'exited';
  c.codigo = codigo;
  c.terminado = d.agora;
  c.servico = undefined;
  if (d.primeiroPlano === c.id) d.primeiroPlano = undefined;
}

/** O Ctrl+C no terminal preso a um contêiner: ele para, e o terminal volta. */
export function interromperPrimeiroPlano(d: Docker): Container | undefined {
  const c = d.containers.find(x => x.id === d.primeiroPlano);
  d.primeiroPlano = undefined;
  if (!c) return undefined;
  pararContainer(d, c);
  c.codigo = 0;
  if (c.rm) removerContainer(d, c);
  return c;
}

function varios(d: Docker, sub: 'stop' | 'start' | 'restart' | 'rm', args: string[], s: Saidas, ctx: Contexto): number {
  const l = lerOpcoes(sub, args, ESPEC[sub], false);
  if (!l.posicionais.length) throw erroDeArgumentos(sub, 'at least 1 argument');
  let codigo = 0;
  for (const ref of l.posicionais) {
    const c = acharContainer(d, ref);
    if (!c) { semContainer(s, ref); codigo = 1; continue; }
    if (sub === 'stop') { pararContainer(d, c); s.escrever(1, `${ref}\n`); continue; }
    if (sub === 'rm') {
      if (c.estado === 'running' && !tem(l, 'force')) {
        s.escrever(2, `Error response from daemon: cannot remove container "${ref}": container is running: stop the container before removing or force remove\n`);
        codigo = 1;
        continue;
      }
      pararContainer(d, c);
      removerContainer(d, c, tem(l, 'volumes'));
      s.escrever(1, `${ref}\n`);
      continue;
    }
    if (sub === 'restart') pararContainer(d, c);
    if (c.estado === 'running') { s.escrever(1, `${ref}\n`); continue; }
    const img = d.imagens.find(i => i.id === c.imagemId);
    if (!img) { s.escrever(2, `Error response from daemon: No such image: ${c.imagemRef}\n`); codigo = 1; continue; }
    const r = iniciar(d, c, img, s, ctx, tem(l, 'attach'), null);
    if (r.erroDoDaemon) {
      s.escrever(2, `Error response from daemon: ${r.erroDoDaemon}\nError: failed to start containers: ${ref}\n`);
      codigo = 1;
      continue;
    }
    if (sub === 'start' && tem(l, 'attach')) { escreverLinhas(s, r.linhas); codigo = r.codigo; } else s.escrever(1, `${ref}\n`);
  }
  return codigo;
}

function logs(d: Docker, args: string[], s: Saidas): number {
  const l = lerOpcoes('logs', args, ESPEC.logs, false);
  if (l.posicionais.length !== 1) throw erroDeArgumentos('logs', '1 argument');
  const c = acharContainer(d, l.posicionais[0]);
  if (!c) { semContainer(s, l.posicionais[0]); return 1; }
  let linhas = c.logs;
  const tail = valor(l, 'tail');
  if (tail !== undefined && tail !== 'all') {
    const partes = linhas.flatMap(x => x.texto.replace(/\n$/, '').split('\n').map(t => ({ fd: x.fd, texto: `${t}\n` })));
    linhas = partes.slice(Math.max(0, partes.length - Number(tail)));
  }
  escreverLinhas(s, linhas);
  return 0;
}

function exec(d: Docker, args: string[], s: Saidas, ctx: Contexto): number {
  const l = lerOpcoes('exec', args, ESPEC.exec, true);
  if (l.posicionais.length < 2) throw erroDeArgumentos('exec', 'at least 2 arguments');
  const [ref, ...argv] = l.posicionais;
  const c = acharContainer(d, ref);
  if (!c) { semContainer(s, ref); return 1; }
  if (c.estado !== 'running') { s.escrever(2, `Error response from daemon: container ${c.id} is not running\n`); return 1; }
  const img = d.imagens.find(i => i.id === c.imagemId)!;
  const env0 = c.env;
  c.env = [...c.env, ...valores(l, 'env')];
  const r = executar(d, c, img.tipo, { argv, entrada: tem(l, 'interactive') ? s.entrada : null, naFrente: true, exec: true, cwd: valor(l, 'workdir') }, ctx);
  c.env = env0;
  /* O erro sai na saída, com o fim de linha do terminal que o exec abre: é o que o Docker 29 escreve. */
  if (r.naoAchou) { s.escrever(1, `OCI runtime exec failed: exec failed: unable to start container process: exec: "${r.naoAchou}": executable file not found in $PATH\r\n`); return 127; }
  escreverLinhas(s, r.linhas);
  return r.codigo;
}

function rmi(d: Docker, args: string[], s: Saidas): number {
  const l = lerOpcoes('rmi', args, ESPEC.rmi, false);
  if (!l.posicionais.length) throw erroDeArgumentos('rmi', 'at least 1 argument');
  let codigo = 0;
  for (const ref of l.posicionais) {
    const img = acharImagem(d, ref);
    if (!img) { s.escrever(2, `Error response from daemon: No such image: ${comEtiqueta(ref)}\n`); codigo = 1; continue; }
    const usa = d.containers.find(c => c.imagemId === img.id);
    if (usa && !tem(l, 'force')) {
      s.escrever(2, `Error response from daemon: conflict: unable to delete ${comEtiqueta(ref)} (must be forced) - container ${usa.id.slice(0, 12)} is using its referenced image ${img.id.slice(0, 12)}\n`);
      codigo = 1;
      continue;
    }
    const etiqueta = img.referencias.includes(comEtiqueta(ref)) ? comEtiqueta(ref) : img.referencias[0];
    img.referencias = img.referencias.filter(r => r !== etiqueta);
    s.escrever(1, `Untagged: ${etiqueta}\n`);
    if (!img.referencias.length) {
      d.imagens = d.imagens.filter(i => i !== img);
      s.escrever(1, `Deleted: sha256:${img.id}\n`);
    }
  }
  return codigo;
}

function pull(d: Docker, args: string[], s: Saidas): number {
  const l = lerOpcoes('pull', args, ESPEC.pull, false);
  if (l.posicionais.length !== 1) throw erroDeArgumentos('pull', '1 argument');
  const escrito = l.posicionais[0];
  const ref = comEtiqueta(escrito);
  const [repo, etiqueta] = ref.split(':');
  if (!escrito.includes(':')) s.escrever(1, 'Using default tag: latest\n');
  const local = acharImagem(d, ref);
  if (local) {
    s.escrever(1, `${etiqueta}: Pulling from library/${repo}\nDigest: sha256:${local.id}\nStatus: Image is up to date for ${ref}\ndocker.io/library/${ref}\n`);
    return 0;
  }
  const p = puxar(d, ref, s, 1, true);
  if (p === 'nao-existe') {
    const conhecido = IMAGENS_PUBLICAS.some(x => x.referencia.split(':')[0] === repo);
    s.escrever(2, conhecido
      ? `Error response from daemon: failed to resolve reference "docker.io/library/${ref}": docker.io/library/${ref}: not found\n`
      : `Error response from daemon: pull access denied for ${repo}, repository does not exist or may require 'docker login'\n`);
    return 1;
  }
  return 0;
}

function build(d: Docker, args: string[], s: Saidas, ctx: Contexto): number {
  const l = lerOpcoes('build', args, ESPEC.build, false);
  if (l.posicionais.length !== 1) throw erroDeArgumentos('build', '1 argument');
  const contexto = absoluto(s.cwd, l.posicionais[0]);
  const f = valor(l, 'file');
  const r = construir(d, {
    contexto, nomeDoContexto: l.posicionais[0],
    dockerfile: f ? absoluto(s.cwd, f) : undefined, nomeDoDockerfile: f ? f.slice(f.lastIndexOf('/') + 1) : undefined,
    etiqueta: valor(l, 'tag'), quieto: tem(l, 'quiet'), semCache: tem(l, 'no-cache'),
  }, ctx);
  s.escrever(2, r.erro);
  s.escrever(1, r.saida);
  return r.codigo;
}

function volume(d: Docker, args: string[], s: Saidas): number {
  const [acao, ...resto] = args;
  if (!acao) {
    s.escrever(2, `Usage:  docker volume COMMAND\n\nManage volumes\n\nCommands:\n  create      Create a volume\n  inspect     Display detailed information on one or more volumes\n  ls          List volumes\n  prune       Remove unused local volumes\n  rm          Remove one or more volumes\n\nRun 'docker volume COMMAND --help' for more information on a command.\n`);
    return 0;
  }
  const sub = `volume ${acao === 'list' ? 'ls' : acao === 'remove' ? 'rm' : acao}`;
  if (!ESPEC[sub]) {
    s.escrever(2, `docker: unknown command: docker volume ${acao}\n\nUsage:  docker volume COMMAND\n\nRun 'docker volume --help' for more information\n`);
    return 1;
  }
  const l = lerOpcoes(sub, resto, ESPEC[sub], false);
  if (sub === 'volume create') {
    const nome = l.posicionais[0] ?? novoId(d);
    if (!d.volumes.some(v => v.nome === nome)) d.volumes.push({ nome, criado: d.agora, dados: pastaSh({}, d.agora) });
    s.escrever(1, `${nome}\n`);
    return 0;
  }
  if (sub === 'volume ls') {
    const nomes = d.volumes.map(v => v.nome).sort();
    if (tem(l, 'quiet')) { s.escrever(1, nomes.map(n => `${n}\n`).join('')); return 0; }
    s.escrever(1, tabela([['DRIVER', 'VOLUME NAME'], ...nomes.map(n => ['local', n])]));
    return 0;
  }
  if (!l.posicionais.length) throw erroDeArgumentos(sub, 'at least 1 argument');
  let codigo = 0;
  if (sub === 'volume inspect') {
    const achados = l.posicionais.map(n => d.volumes.find(v => v.nome === n));
    const bons = achados.filter((v): v is NonNullable<typeof v> => !!v);
    s.escrever(1, bons.length ? `[\n${bons.map(v => `    {\n        "CreatedAt": "${new Date(v.criado * 1000).toISOString().replace(/\.\d+Z$/, 'Z')}",\n        "Driver": "local",\n        "Labels": null,\n        "Mountpoint": "/var/lib/docker/volumes/${v.nome}/_data",\n        "Name": "${v.nome}",\n        "Options": null,\n        "Scope": "local"\n    }`).join(',\n')}\n]\n` : '[]\n');
    for (const [k, v] of achados.entries()) if (!v) { s.escrever(2, `Error response from daemon: get ${l.posicionais[k]}: no such volume\n`); codigo = 1; }
    return codigo;
  }
  for (const nome of l.posicionais) {
    const v = d.volumes.find(x => x.nome === nome);
    if (!v) { s.escrever(2, `Error response from daemon: get ${nome}: no such volume\n`); codigo = 1; continue; }
    const usam = d.containers.filter(c => c.montagens.some(m => m.tipo === 'volume' && m.origem === nome));
    if (usam.length) { s.escrever(2, `Error response from daemon: remove ${nome}: volume is in use - [${usam.map(c => c.id).join(', ')}]\n`); codigo = 1; continue; }
    d.volumes = d.volumes.filter(x => x !== v);
    s.escrever(1, `${nome}\n`);
  }
  return codigo;
}

/* ── A porta ──────────────────────────────────────────────────────────────── */

export function docker(d: Docker, argv: string[], s: Saidas, ctx: Contexto): number {
  andarRelogio(d);
  const [sub, ...args] = argv;
  try {
    switch (sub) {
      case undefined: s.escrever(2, `[simulador] escreva um subcomando: docker run, docker ps, docker build...\n`); return 1;
      case '--version': case '-v': s.escrever(1, `${VERSAO_DO_DOCKER}\n`); return 0;
      case 'run': return run(d, args, s, ctx);
      case 'ps': return ps(d, args, s);
      case 'container':
        if (args[0] === 'ls') return ps(d, args.slice(1), s);
        break;
      case 'images': return images(d, args, s);
      case 'image':
        if (args[0] === 'ls') return images(d, args.slice(1), s);
        if (args[0] === 'rm') return rmi(d, args.slice(1), s);
        if (args[0] === 'build') return build(d, args.slice(1), s, ctx);
        if (args[0] === 'pull') return pull(d, args.slice(1), s);
        break;
      case 'logs': return logs(d, args, s);
      case 'stop': case 'start': case 'restart': case 'rm': return varios(d, sub, args, s, ctx);
      case 'rmi': return rmi(d, args, s);
      case 'pull': return pull(d, args, s);
      case 'build': return build(d, args, s, ctx);
      case 'exec': return exec(d, args, s, ctx);
      case 'volume': return volume(d, args, s);
      default: break;
    }
    if (['compose', 'network', 'inspect', 'push', 'login', 'tag', 'system', 'cp', 'stats', 'top', 'kill', 'info', 'version'].includes(sub)) {
      s.escrever(2, `[simulador] o "docker ${sub}" existe no Docker de verdade, mas ainda não neste laboratório.\n`);
      return 1;
    }
    s.escrever(2, `docker: unknown command: docker ${sub}\n\nRun 'docker --help' for more information\n`);
    return 1;
  } catch (e) {
    if (e instanceof ErroDeUso) { s.escrever(2, e.texto); return e.codigo; }
    throw e;
  }
}

/** O `docker` e o `curl` como programas do bash da CC-IE001. */
export function programasDoDocker(d: Docker, ctx: Contexto): NonNullable<Shell['externos']> {
  const saidas = (fds: Fds, sh: Shell): Saidas => ({
    escrever: (fd, t) => fds[fd].escrever(t),
    entrada: fds[0].resto(),
    terminal: fds[1].ehTerminal,
    ambiente: Object.fromEntries([...sh.vars].filter(([, v]) => v.exportada).map(([k, v]) => [k, Array.isArray(v.v) ? v.v.join(' ') : v.v])),
    cwd: sh.cwd,
  });
  return {
    docker: (args, fds, sh) => { d.host = sh.sis; return docker(d, args, saidas(fds, sh), ctx); },
    curl: (args, fds, sh) => { d.host = sh.sis; return curl(d, args, saidas(fds, sh)); },
  };
}

/* ── curl, só o que fala com um contêiner publicado ───────────────────────── */

const MEDIDOR = '  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n                                 Dload  Upload   Total   Spent    Left  Speed\n';
const LINHA_ZERADA = '  0     0    0     0    0     0      0      0 --:--:-- --:--:-- --:--:--     0';

function curl(d: Docker, args: string[], s: Saidas): number {
  let silencioso = false;
  let cabecalhos = false;
  let url = '';
  for (const a of args) {
    if (a === '-s' || a === '--silent') silencioso = true;
    else if (a === '-i' || a === '--include') cabecalhos = true;
    else if (a === '-si' || a === '-is') { silencioso = true; cabecalhos = true; }
    else if (a.startsWith('-')) { s.escrever(2, `[simulador] a opção ${a} do curl não faz parte deste laboratório.\n`); return 2; }
    else url = a;
  }
  const m = /^(?:http:\/\/)?(localhost|127\.0\.0\.1)(?::(\d+))?(\/[^\s]*)?$/.exec(url);
  if (!m) { s.escrever(2, `[simulador] o curl deste laboratório só fala com localhost.\n`); return 6; }
  const porta = Number(m[2] ?? 80);
  const caminho = m[3] ?? '/';
  const c = d.containers.find(x => x.estado === 'running' && x.portas.some(p => p.host === porta));
  const alvo = c?.portas.find(p => p.host === porta);
  if (!c || !alvo || c.servico !== 'nginx' || alvo.container !== '80/tcp') {
    /* Fora de um terminal, o curl desenha o medidor de progresso no erro antes de desistir. */
    if (!silencioso && !s.terminal) s.escrever(2, `${MEDIDOR}\r${LINHA_ZERADA}\r${LINHA_ZERADA}\n`);
    if (!silencioso) s.escrever(2, `curl: (7) Failed to connect to ${m[1]} port ${porta} after 0 ms: Couldn't connect to server\n`);
    return 7;
  }
  const r = atenderNoNginx(d, c, visaoDoContainer(d, c), caminho, m[1], porta);
  if (cabecalhos) s.escrever(1, r.cabecalhos.replace(/\n/g, '\r\n'));
  s.escrever(1, r.corpo);
  return 0;
}

export { porNo, acharSh };
