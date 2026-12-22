import { absoluto, acharSh, arquivoSh, clonarNo, pastaSh, porNo, type NoSh, type Sistema } from './bashSistema';
import { casaCuringa } from './bashPadrao';
import {
  acharImagem, comEtiqueta, idDoConteudo, type Container, type Docker, type Imagem,
} from './dockerEstado';
import { lerDockerfile, recorte, ErroDoDockerfile, type Instrucao } from './dockerfile';
import { acharPublica, imagemPublica } from './dockerImagens';
import { executar, garantirPasta, type Contexto } from './dockerProcessos';

/**
 * O `docker build` da CC-IE002, com a saída do BuildKit em modo `plain`.
 *
 * É a saída que o terminal do clube mostra quando não é um terminal
 * interativo, e a que o CI mostra sempre: um bloco numerado por passo, com o
 * que o passo escreveu e o tempo, e um "CACHED" no lugar disso quando o passo
 * já foi feito antes. O cache é a lição do requisito 5.3 que ninguém conta: o
 * passo só é refeito quando ele, ou algum antes dele, mudou — e um `COPY . .`
 * antes do `pip install` faz mudar uma vírgula do código reinstalar tudo.
 *
 * O que muda de uma máquina para outra — os hashes, os tempos, o tamanho do
 * contexto — sai daqui com valores plausíveis, e a conferência contra o
 * Docker de verdade troca os dois lados por marcas antes de comparar.
 */

export interface PedidoDeBuild {
  /** A pasta do contexto, absoluta no computador. */
  contexto: string;
  /** O caminho do Dockerfile, absoluto; o padrão é o do contexto. */
  dockerfile?: string;
  /** O nome que o `-f` recebeu, para a mensagem. */
  nomeDoDockerfile?: string;
  /** O contexto como foi digitado, para a mensagem do que não existe. */
  nomeDoContexto?: string;
  etiqueta?: string;
  quieto?: boolean;
  semCache?: boolean;
}

export interface ResultadoDoBuild {
  saida: string;
  erro: string;
  codigo: number;
  imagem?: Imagem;
}

interface PassoGuardado { disco: NoSh }

/* O cache do BuildKit mora no daemon, e sobrevive de um build para o outro. */
const caches = new WeakMap<Docker, Map<string, PassoGuardado>>();
function cacheDe(d: Docker): Map<string, PassoGuardado> {
  let c = caches.get(d);
  if (!c) { c = new Map(); caches.set(d, c); }
  return c;
}
/** O cache passa para o daemon clonado: o `docker build` seguinte continua achando os passos. */
export function herdarCache(de: Docker, para: Docker) { caches.set(para, cacheDe(de)); }

/* ── O .dockerignore ─────────────────────────────────────────────────────── */

function lerIgnorados(texto: string): { padrao: string; negado: boolean }[] {
  return texto.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => {
    const negado = l.startsWith('!');
    const p = (negado ? l.slice(1) : l).replace(/^\.?\//, '').replace(/\/+$/, '');
    return { padrao: p, negado };
  });
}

function ignorado(rel: string, regras: { padrao: string; negado: boolean }[]): boolean {
  let fora = false;
  const partes = rel.split('/');
  for (const r of regras) {
    for (let k = 1; k <= partes.length; k++) {
      const prefixo = partes.slice(0, k).join('/');
      const casa = r.padrao.includes('**')
        ? new RegExp(`^${r.padrao.split('**').map(s => s.split('*').map(x => x.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*')).join('.*')}$`).test(prefixo)
        : casaCuringa(prefixo, r.padrao);
      if (casa) { fora = !r.negado; break; }
    }
  }
  return fora;
}

/** Os arquivos do contexto, por caminho relativo, sem o que o .dockerignore tira. */
function arquivosDoContexto(host: Sistema, raiz: string): Map<string, NoSh> {
  const r = new Map<string, NoSh>();
  const base = acharSh(host.disco, raiz);
  const ign = acharSh(host.disco, `${raiz}/.dockerignore`);
  const regras = ign?.tipo === 'arquivo' ? lerIgnorados(ign.conteudo ?? '') : [];
  const visitar = (no: NoSh, rel: string) => {
    for (const [n, f] of Object.entries(no.filhos ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))) {
      const caminho = rel ? `${rel}/${n}` : n;
      if (ignorado(caminho, regras)) continue;
      r.set(caminho, f);
      if (f.tipo === 'pasta') visitar(f, caminho);
    }
  };
  if (base) visitar(base, '');
  return r;
}

function tamanhoDe(arquivos: Map<string, NoSh>): number {
  let t = 0;
  for (const no of arquivos.values()) if (no.tipo === 'arquivo') t += new TextEncoder().encode(no.conteudo ?? '').length;
  return t;
}

/* ── Os passos ────────────────────────────────────────────────────────────── */

interface Estado {
  disco: NoSh;
  env: string[];
  workdir: string;
  cmd: string[] | null;
  entrypoint: string[] | null;
  expostas: string[];
  volumes: string[];
  chave: string;
}

const ehPasso = (i: Instrucao) => ['FROM', 'RUN', 'COPY', 'ADD', 'WORKDIR'].includes(i.tipo);

function definirEnv(env: string[], k: string, v: string): string[] {
  const resto = env.filter(e => !e.startsWith(`${k}=`));
  const i = env.findIndex(e => e.startsWith(`${k}=`));
  if (i < 0) return [...resto, `${k}=${v}`];
  const r = [...env];
  r[i] = `${k}=${v}`;
  return r;
}

function expandir(t: string, env: string[]): string {
  return t.replace(/\$\{(\w+)\}|\$(\w+)/g, (_m, a: string, b: string) => {
    const k = a ?? b;
    return env.find(e => e.startsWith(`${k}=`))?.slice(k.length + 1) ?? '';
  });
}

class FalhaDoPasso {
  constructor(readonly mensagemDoPasso: string, readonly mensagemFinal: string, readonly instrucao: Instrucao, readonly log: string[], readonly copiaFaltando?: boolean) {}
}

function hashDosArquivos(arquivos: [string, NoSh][]): string {
  return idDoConteudo(arquivos.map(([n, f]) => `${n}\0${f.tipo}\0${f.conteudo ?? ''}\0${f.modo}`).join('\n')).slice(0, 16);
}

/** As origens de um COPY, como pares (caminho relativo ao destino, nó). */
function origensDoCopy(i: Extract<Instrucao, { tipo: 'COPY' | 'ADD' }>, ctx: Map<string, NoSh>): { pares: [string, NoSh][]; varias: boolean } | string {
  const pares: [string, NoSh][] = [];
  let varias = i.origens.length > 1;
  for (const o of i.origens) {
    const limpo = o.replace(/^\.\//, '').replace(/\/+$/, '');
    if (limpo === '.' || limpo === '') {
      varias = true;
      for (const [rel, no] of ctx) if (no.tipo === 'arquivo' || !Object.keys(no.filhos ?? {}).length) pares.push([rel, no]);
      continue;
    }
    if (/[*?[]/.test(limpo)) {
      varias = true;
      const achados = [...ctx.keys()].filter(k => !k.includes('/') && casaCuringa(k, limpo));
      if (!achados.length) return `/${limpo}`;
      for (const k of achados) pares.push([k, ctx.get(k)!]);
      continue;
    }
    const no = ctx.get(limpo);
    if (!no) return `/${limpo}`;
    if (no.tipo === 'pasta') {
      varias = true;
      for (const [rel, f] of ctx) {
        if (rel.startsWith(`${limpo}/`) && (f.tipo === 'arquivo' || !Object.keys(f.filhos ?? {}).length)) pares.push([rel.slice(limpo.length + 1), f]);
      }
    } else pares.push([limpo.slice(limpo.lastIndexOf('/') + 1), no]);
  }
  return { pares, varias };
}

function aplicarCopy(est: Estado, destino: string, pares: [string, NoSh][], varias: boolean): NoSh {
  const sis: Sistema = { disco: clonarNo(est.disco), usuario: 'root', agora: 0, crontab: null, correio: [] };
  const dest = absoluto(est.workdir, expandir(destino, est.env));
  const ehPastaDest = destino.endsWith('/') || destino === '.' || varias || acharSh(sis.disco, dest)?.tipo === 'pasta';
  for (const [rel, no] of pares) {
    const alvo = ehPastaDest ? `${dest.replace(/\/$/, '')}/${rel}` : dest;
    garantirPasta(sis, alvo.slice(0, alvo.lastIndexOf('/')) || '/');
    porNo(sis, alvo, no.tipo === 'pasta' ? pastaSh({}, no.mtime, no.modo) : { ...arquivoSh(no.conteudo ?? '', no.mtime, no.modo), ...(no.binario ? { binario: true } : {}) });
  }
  return sis.disco;
}

function rodarRun(d: Docker, est: Estado, i: Extract<Instrucao, { tipo: 'RUN' }>, tipo: Imagem['tipo'], ctxProc: Contexto): { disco: NoSh; log: string[]; codigo: number } {
  const c: Container = {
    id: idDoConteudo(est.chave), nome: 'build', imagemId: '', imagemRef: '', argv: i.argv, env: est.env, workdir: est.workdir,
    portas: [], montagens: [], estado: 'running', codigo: 0, criado: d.agora, iniciado: d.agora, terminado: 0,
    disco: clonarNo(est.disco), logs: [], rm: true,
  };
  const r = executar(d, c, tipo, { argv: i.argv, entrada: '', naFrente: true }, ctxProc);
  const texto = r.linhas.map(l => l.texto).join('');
  const log = texto ? texto.replace(/\n$/, '').split('\n') : [];
  if (r.naoAchou) {
    return { disco: c.disco, log: [], codigo: -1 };
  }
  return { disco: c.disco, log, codigo: r.codigo };
}

/* ── O build ──────────────────────────────────────────────────────────────── */

export function construir(d: Docker, p: PedidoDeBuild, ctxProc: Contexto): ResultadoDoBuild {
  let erro = '#0 building with "default" instance using docker driver\n\n';
  const raiz = acharSh(d.host.disco, p.contexto);
  if (!raiz || raiz.tipo !== 'pasta') {
    return { saida: '', erro: `ERROR: failed to build: unable to prepare context: path "${p.nomeDoContexto ?? p.contexto}" not found\n`, codigo: 1 };
  }
  const caminhoDf = p.dockerfile ?? `${p.contexto}/Dockerfile`;
  const nomeDf = p.nomeDoDockerfile ?? 'Dockerfile';
  const noDf = acharSh(d.host.disco, caminhoDf);
  const textoDf = noDf?.tipo === 'arquivo' ? noDf.conteudo ?? '' : null;
  erro += `#1 [internal] load build definition from ${nomeDf}\n`;
  /*
    O BuildKit manda o Dockerfile numa mensagem: o número é o tamanho do
    arquivo, mais o cabeçalho com o nome dele, mais o tamanho escrito duas vezes
    em varint — um byte até 127, dois até 16383. Medido no Docker 29.
  */
  const bytesDf = textoDf === null ? 0 : new TextEncoder().encode(textoDf).length;
  const varint = (n: number) => (n < 128 ? 1 : n < 16384 ? 2 : 3);
  erro += `#1 transferring dockerfile: ${textoDf === null ? 2 : bytesDf + 25 + nomeDf.length + 2 * varint(bytesDf)}B done\n`;
  if (textoDf === null) erro += '#1 DONE 0.0s\n';
  if (textoDf === null) {
    erro += `ERROR: failed to build: failed to solve: failed to read dockerfile: open ${nomeDf}: no such file or directory\n`;
    return { saida: '', erro, codigo: 1 };
  }
  let instrucoes: Instrucao[];
  let avisos: string[];
  try {
    ({ instrucoes, avisos } = lerDockerfile(textoDf));
    for (const a of avisos) erro += `#1 WARN: ${a}\n`;
    erro += '#1 DONE 0.0s\n';
  } catch (e) {
    if (!(e instanceof ErroDoDockerfile)) throw e;
    erro += '#1 DONE 0.0s\n';
    if (e.linha) erro += recorte(nomeDf, textoDf, e.linha);
    erro += `ERROR: failed to build: failed to solve: ${e.mensagem}\n`;
    return { saida: '', erro, codigo: 1 };
  }
  const from = instrucoes.find((x): x is Extract<Instrucao, { tipo: 'FROM' }> => x.tipo === 'FROM')!;
  const refBase = comEtiqueta(from.imagem);
  const nomeLongo = `docker.io/library/${refBase}`;
  erro += `\n#2 [internal] load metadata for ${nomeLongo}\n`;
  let base = acharImagem(d, refBase);
  if (!base) {
    const pub = acharPublica(refBase);
    if (pub) { base = imagemPublica(pub); d.imagens.push(base); }
  }
  if (!base) {
    erro += `#2 ERROR: ${nomeLongo}: not found\n------\n > [internal] load metadata for ${nomeLongo}:\n------\n`;
    erro += recorte(nomeDf, textoDf, from.linha);
    erro += `ERROR: failed to build: failed to solve: ${refBase}: failed to resolve source metadata for ${nomeLongo}: ${nomeLongo}: not found\n`;
    return { saida: '', erro, codigo: 1 };
  }
  erro += '#2 DONE 0.0s\n';
  const ctx = arquivosDoContexto(d.host, p.contexto);
  const ign = acharSh(d.host.disco, `${p.contexto}/.dockerignore`);
  erro += `\n#3 [internal] load .dockerignore\n#3 transferring context: ${ign?.tipo === 'arquivo' ? new TextEncoder().encode(ign.conteudo ?? '').length + 40 : 2}B done\n#3 DONE 0.0s\n`;
  let n = 4;
  const temCopy = instrucoes.some(i => i.tipo === 'COPY' || i.tipo === 'ADD');
  if (temCopy) {
    erro += `\n#4 [internal] load build context\n#4 transferring context: ${tamanhoDe(ctx) + 30}B done\n#4 DONE 0.0s\n`;
    n = 5;
  }

  const passos = instrucoes.filter(ehPasso);
  const total = passos.length;
  let est: Estado = {
    disco: clonarNo(base.disco), env: [...base.config.env], workdir: base.config.workdir || '/',
    cmd: base.config.cmd, entrypoint: base.config.entrypoint, expostas: [...base.config.expostas], volumes: [...base.config.volumes],
    chave: `base:${base.id}`,
  };
  const cache = cacheDe(d);
  let indice = 0;
  let quebrado = !!p.semCache;
  const cabecaDoFrom = `FROM ${nomeLongo}@sha256:${base.id}`;
  let tempo = 0.1;
  try {
    for (const i of instrucoes) {
      if (i.tipo === 'FROM') {
        indice++;
        /* O COPY que não acha o arquivo falha antes de o FROM terminar: é assim que o BuildKit numera. */
        const prox = instrucoes.find(x => (x.tipo === 'COPY' || x.tipo === 'ADD'));
        if (prox && (prox.tipo === 'COPY' || prox.tipo === 'ADD') && typeof origensDoCopy(prox, ctx) === 'string' && !instrucoes.slice(1).some(x => x.tipo === 'RUN' && x.linha < prox.linha)) {
          const faltando = origensDoCopy(prox, ctx) as string;
          const nPasso = passos.indexOf(prox) + 1;
          const ref = `${idDoConteudo(p.contexto).slice(0, 25)}::${idDoConteudo(faltando).slice(0, 25)}`;
          const msg = `failed to calculate checksum of ref ${ref}: "${faltando}": not found`;
          erro += `\n#${n} [${nPasso}/${total}] ${prox.texto}\n#${n} ERROR: ${msg}\n`;
          erro += `\n#${n + 1} [1/${total}] ${cabecaDoFrom}\n#${n + 1} resolve ${nomeLongo}@sha256:${base.id} done\n#${n + 1} CANCELED\n`;
          throw new FalhaDoPasso('', `failed to compute cache key: ${msg}`, { ...prox, texto: `[${nPasso}/${total}] ${prox.texto}` }, [], true);
        }
        erro += `\n#${n} [${indice}/${total}] ${cabecaDoFrom}\n#${n} resolve ${nomeLongo}@sha256:${base.id} 0.0s done\n#${n} DONE 0.0s\n`;
        n++;
        continue;
      }
      if (i.tipo === 'ENV') { for (const [k, v] of i.pares) est = { ...est, env: definirEnv(est.env, k, expandir(v, est.env)) }; continue; }
      if (i.tipo === 'EXPOSE') { est = { ...est, expostas: [...new Set([...est.expostas, ...i.portas])] }; continue; }
      if (i.tipo === 'CMD') { est = { ...est, cmd: i.argv }; continue; }
      if (i.tipo === 'ENTRYPOINT') { est = { ...est, entrypoint: i.argv, cmd: null }; continue; }
      if (i.tipo === 'VOLUME') { est = { ...est, volumes: [...est.volumes, ...i.resto.replace(/[[\]",]/g, ' ').split(/\s+/).filter(Boolean)] }; continue; }
      if (i.tipo === 'ARG' || i.tipo === 'LABEL' || i.tipo === 'USER') continue;

      indice++;
      const cab = `[${indice}/${total}] ${i.texto}`;
      erro += `\n#${n} ${cab}\n`;
      let chave = `${est.chave}\n${i.texto}`;
      let pares: [string, NoSh][] = [];
      let varias = false;
      if (i.tipo === 'COPY' || i.tipo === 'ADD') {
        const o = origensDoCopy(i, ctx);
        if (typeof o === 'string') {
          const ref = `${idDoConteudo(p.contexto).slice(0, 25)}::${idDoConteudo(o).slice(0, 25)}`;
          const msg = `failed to calculate checksum of ref ${ref}: "${o}": not found`;
          erro += `#${n} ERROR: ${msg}\n`;
          throw new FalhaDoPasso('', `failed to compute cache key: ${msg}`, { ...i, texto: cab }, [], true);
        }
        ({ pares, varias } = o);
        chave += `\n${hashDosArquivos(pares)}`;
      }
      if (i.tipo === 'WORKDIR') chave += `\n${est.workdir}`;
      const guardado = quebrado ? undefined : cache.get(chave);
      let disco: NoSh;
      if (guardado) {
        erro += `#${n} CACHED\n`;
        disco = clonarNo(guardado.disco);
      } else {
        quebrado = true;
        if (i.tipo === 'WORKDIR') {
          const sis: Sistema = { disco: clonarNo(est.disco), usuario: 'root', agora: 0, crontab: null, correio: [] };
          garantirPasta(sis, absoluto(est.workdir, expandir(i.caminho, est.env)));
          disco = sis.disco;
        } else if (i.tipo === 'COPY' || i.tipo === 'ADD') {
          disco = aplicarCopy(est, i.destino, pares, varias);
        } else {
          const run = i as Extract<Instrucao, { tipo: 'RUN' }>;
          const r = rodarRun(d, est, run, base.tipo, ctxProc);
          for (const l of r.log) { erro += `#${n} ${tempo.toFixed(3)} ${l}\n`; tempo += 0.012; }
          if (r.codigo !== 0) {
            const processo = run.shell ? `/bin/sh -c ${run.argv[2]}` : run.argv.join(' ');
            if (r.codigo === -1) {
              const msg = `failed to create task for container: failed to create shim task: OCI runtime create failed: runc create failed: unable to start container process: error during container init: exec: "${run.argv[0]}": executable file not found in $PATH`;
              erro += `#${n} ERROR: ${msg}\n`;
              throw new FalhaDoPasso('', msg, { ...i, texto: cab }, []);
            }
            const msg = `process "${processo}" did not complete successfully: exit code: ${r.codigo}`;
            erro += `#${n} ERROR: ${msg}\n`;
            throw new FalhaDoPasso('', msg, { ...i, texto: cab }, r.log.map((l, k) => `${(0.1 + 0.012 * k).toFixed(3)} ${l}`));
          }
          disco = r.disco;
        }
        cache.set(chave, { disco: clonarNo(disco) });
        erro += `#${n} DONE ${i.tipo === 'RUN' ? '0.3' : '0.0'}s\n`;
      }
      est = { ...est, disco, chave, workdir: i.tipo === 'WORKDIR' ? absoluto(est.workdir, expandir(i.caminho, est.env)) : est.workdir };
      n++;
    }
  } catch (e) {
    if (!(e instanceof FalhaDoPasso)) throw e;
    erro += `------\n > ${e.instrucao.texto}:\n`;
    for (const l of e.log.slice(-10)) erro += `${l}\n`;
    erro += '------\n';
    erro += recorte(nomeDf, textoDf, e.instrucao.linha);
    erro += `ERROR: failed to build: failed to solve: ${e.mensagemFinal}\n`;
    return { saida: '', erro, codigo: 1 };
  }

  const chaveFinal = `${est.chave}\ncfg:${JSON.stringify([est.env, est.cmd, est.entrypoint, est.workdir, est.expostas])}`;
  const id = idDoConteudo(`lista:${chaveFinal}`);
  const etiqueta = p.etiqueta ? comEtiqueta(p.etiqueta) : null;
  const nomeExportado = etiqueta ? `docker.io/library/${etiqueta}` : null;
  erro += `\n#${n} exporting to image\n#${n} exporting layers 0.1s done\n`;
  erro += `#${n} exporting manifest sha256:${idDoConteudo(`manifesto:${chaveFinal}`)} done\n`;
  erro += `#${n} exporting config sha256:${idDoConteudo(`config:${chaveFinal}`)} done\n`;
  erro += `#${n} exporting attestation manifest sha256:${idDoConteudo(`atestado:${chaveFinal}:${d.agora}`)} done\n`;
  erro += `#${n} exporting manifest list sha256:${id} done\n`;
  if (nomeExportado) erro += `#${n} naming to ${nomeExportado} done\n#${n} unpacking to ${nomeExportado} 0.0s done\n`;
  erro += `#${n} DONE 0.1s\n`;
  if (avisos.length) {
    erro += `\n ${avisos.length} warning${avisos.length > 1 ? 's' : ''} found (use docker --debug to expand):\n${avisos.map(a => ` - ${a}\n`).join('')}`;
  }
  const acrescimo = tamanhoDe(ctx);
  const existente = d.imagens.find(x => x.id === id);
  if (etiqueta) {
    for (const outra of d.imagens) outra.referencias = outra.referencias.filter(r => r !== etiqueta);
    d.imagens = d.imagens.filter(x => x.referencias.length || x.id === id || d.containers.some(c => c.imagemId === x.id) || x.publica);
  }
  const imagem: Imagem = existente ?? {
    referencias: [], id, disco: est.disco, criada: d.agora, tipo: base.tipo,
    config: { env: est.env, cmd: est.cmd, entrypoint: est.entrypoint, workdir: est.workdir, expostas: est.expostas, volumes: est.volumes },
    tamanho: base.tamanho + acrescimo * 4, conteudo: base.conteudo + acrescimo,
  };
  if (etiqueta && !imagem.referencias.includes(etiqueta)) imagem.referencias.push(etiqueta);
  if (!existente) d.imagens.push(imagem);
  return { saida: p.quieto ? `sha256:${id}\n` : '', erro: p.quieto ? '' : erro, codigo: 0, imagem };
}
