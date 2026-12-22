import { acharSh, clonarNo, pastaSh } from './bashSistema';
import { duracaoHumana, novoId, type Container, type Docker, type Imagem, type Linha, type Montagem, type PortaPublicada, type Rede } from './dockerEstado';
import { acharPublica, imagemPublica } from './dockerImagens';
import { executar, type Contexto } from './dockerProcessos';
import { iniciarServico, pararServico } from './dockerServicos';
import { tiqueDoCaddy } from './caddySimulado';

/**
 * O que o \`docker run\` e o \`docker compose\` fazem igual: puxar a imagem,
 * preparar os volumes, iniciar, parar e apagar um contêiner, e escrever as
 * colunas do \`ps\`. Mora fora dos dois para o compose não importar o arquivo
 * que o despacha, e o laço de ESM não devolver nada calado.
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
  if (d.containers.some(c => c.caddy)) tiqueDoCaddy(d);
  for (const c of [...d.containers]) if (c.rm && c.estado === 'exited') removerContainer(d, c);
}

/* ── Os pedaços em comum ──────────────────────────────────────────────────── */

export const NOME_VALIDO = /^[a-zA-Z0-9][a-zA-Z0-9_.-]+$/;

/** O comando como o `docker ps` o mostra: entre aspas, com os argumentos de espaço entre plicas. */
export function comandoMostrado(argv: string[], limite = true): string {
  const t = argv.map(a => (/[\s'"]/.test(a) || a === '' ? `'${a}'` : a)).join(' ');
  const corpo = limite && [...t].length > 20 ? `${[...t].slice(0, 19).join('')}…` : t;
  return `"${corpo}"`;
}

/** As portas: as publicadas com o lado do computador, e as que a imagem expõe e ninguém publicou, sozinhas. */
export function portasMostradas(c: Container, d?: Docker): string {
  if (c.estado !== 'running') return '';
  const publicadas = c.portas.map(p => `${p.ip ?? '0.0.0.0'}:${p.host}->${p.container}`);
  const img = d?.imagens.find(i => i.id === c.imagemId);
  const soExpostas = (img?.config.expostas ?? []).filter(e => !c.portas.some(p => p.container === e));
  return [...publicadas, ...soExpostas].join(', ');
}

export function statusMostrado(d: Docker, c: Container): string {
  if (c.estado === 'running') return `Up ${duracaoHumana(d.agora - c.iniciado)}`;
  if (c.estado === 'exited') return `Exited (${c.codigo}) ${duracaoHumana(d.agora - c.terminado)} ago`;
  return 'Created';
}

export function escreverLinhas(s: Saidas, linhas: Linha[]) {
  for (const l of linhas) s.escrever(l.fd, l.texto);
}

/** O pull de uma imagem do registro, com as linhas que o Docker escreve. */
export function puxar(d: Docker, ref: string, s: Saidas, fd: 1 | 2, comoPull: boolean): Imagem | 'nao-existe' {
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

export function lerPorta(texto: string): PortaPublicada | string {
  const [semProto, proto = 'tcp'] = texto.split('/');
  const partes = semProto.split(':');
  const container = partes[partes.length - 1];
  const host = partes.length >= 2 ? partes[partes.length - 2] : '';
  const ip = partes.length >= 3 ? partes.slice(0, -2).join(':') : '';
  const numero = (t: string) => /^\d+$/.test(t) && Number(t) >= 1 && Number(t) <= 65535;
  if (ip && !/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(ip)) return `invalid IP address: ${ip}`;
  if (!numero(container)) return `invalid containerPort: ${container}`;
  if (host && !numero(host)) return `invalid hostPort: ${host}`;
  const p: PortaPublicada = { host: host ? Number(host) : 0, container: `${container}/${proto}` };
  if (ip && ip !== '0.0.0.0') p.ip = ip;
  return p;
}

export function proximaPortaLivre(d: Docker): number {
  const usadas = new Set(d.containers.flatMap(c => c.portas.map(p => p.host)));
  let p = 32768;
  while (usadas.has(p)) p++;
  return p;
}


/** Os volumes de um contêiner novo: o VOLUME que a imagem declara e o volume vazio que recebe o que a imagem tem no lugar. */
export function prepararVolumes(d: Docker, ms: Montagem[], img: Imagem, nomeDoAnonimo: () => string = () => novoId(d)): Montagem[] {
  /* O VOLUME que a imagem declara e ninguém montou vira um volume anônimo: é assim que o Postgres guarda dados mesmo sem -v. */
  for (const destino of img.config.volumes) {
    if (!ms.some(m => m.destino === destino)) ms.push({ tipo: 'volume', origem: nomeDoAnonimo(), destino });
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
export const ERRO_DO_EXEC = (x: string) => `failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "${x}": executable file not found in $PATH`;

export function iniciar(d: Docker, c: Container, img: Imagem, _s: Saidas, ctx: Contexto, naFrente: boolean, entrada: string | null): { linhas: Linha[]; codigo: number; erroDoDaemon?: string } {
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
    c.ouve = r.ouve;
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

export function pararContainer(d: Docker, c: Container) {
  if (c.estado !== 'running') return;
  /* O sleep é o processo 1 e ignora o SIGTERM: o Docker espera dez segundos e mata, e o código é 137. */
  const codigo = c.servico === 'sleep' ? 137 : 0;
  pararServico(d, c);
  c.estado = 'exited';
  c.codigo = codigo;
  c.terminado = d.agora;
  c.servico = undefined;
  c.ouve = undefined;
  if (d.primeiroPlano === c.id) d.primeiroPlano = undefined;
}


export const BRIDGE = 17;

/* ── As redes ─────────────────────────────────────────────────────────────── */

export function criarRede(d: Docker, nome: string): Rede {
  const usadas = new Set(d.redes.map(r => r.faixa));
  let faixa = BRIDGE + 1;
  while (usadas.has(faixa)) faixa++;
  const r: Rede = { nome, id: novoId(d), faixa, criada: d.agora, proximo: 2 };
  d.redes.push(r);
  return r;
}

/** O endereço que a rede dá ao contêiner, e os nomes pelos quais os vizinhos o acham. */
export function ligar(d: Docker, c: Container, rede: Rede, apelidos: string[]) {
  const ocupados = new Set(d.containers.flatMap(x => x.redes ?? []).filter(l => l.rede === rede.nome).map(l => l.ip));
  let n = 2;
  while (ocupados.has(`172.${rede.faixa}.0.${n}`)) n++;
  c.redes = [...(c.redes ?? []).filter(l => l.rede !== rede.nome), { rede: rede.nome, ip: `172.${rede.faixa}.0.${n}`, apelidos }];
}

/** A bridge de fábrica, onde cai o \`docker run\` sem rede: tem endereço, e não tem nome nenhum para os vizinhos. */
export function ligarNaBridge(d: Docker, c: Container) {
  ligar(d, c, { nome: 'bridge', id: '', faixa: BRIDGE, criada: 0, proximo: 2 }, []);
}
