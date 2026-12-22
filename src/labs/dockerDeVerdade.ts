import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

/**
 * As mesmas linhas no Docker de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `bashDeVerdade.ts`. O job `c` do `ci.yml`
 * instala o Docker 29.9.3 por apt — o que vem na imagem do runner é outro, e
 * o Docker 29 escreve o `docker images` e o fim do `docker build` de outro
 * jeito —, puxa as imagens do espelho do Google por digest e liga
 * `EXIGE_DOCKER`. Com a variável ligada a conferência é obrigatória; fora do
 * CI ela é pulada, a não ser com `DOCKER_LOCAL`.
 *
 * Entre um caso e outro tudo o que o caso criou sai — contêineres, volumes,
 * as imagens que ele construiu e o cache do BuildKit —, porque o simulador
 * começa cada caso com um daemon novo, e o "CACHED" de um caso não pode vir do
 * anterior.
 */

export const CASA = '/home/desbravador';
export const PROJETO = `${CASA}/projeto`;

/** As imagens que o simulador traz e que o CI puxa antes. */
export const IMAGENS_DO_CI = ['hello-world:latest', 'python:3.12-slim', 'nginx:1.27-alpine', 'postgres:16'];

export function dockerDisponivel(): boolean {
  const v = spawnSync('docker', ['version', '--format', '{{.Server.Version}}'], { encoding: 'utf8' });
  const imagens = spawnSync('docker', ['images', '--format', '{{.Repository}}:{{.Tag}}'], { encoding: 'utf8' }).stdout ?? '';
  const ok = v.status === 0 && v.stdout.trim() === '29.9.3' && IMAGENS_DO_CI.every(i => imagens.split('\n').includes(i));
  if (process.env.EXIGE_DOCKER && !ok) {
    throw new Error(`O Docker 29.9.3 de verdade, com ${IMAGENS_DO_CI.join(', ')}, precisa estar no CI: é contra ele que o simulador da CC-IE002 é conferido. Veja o job "c" do ci.yml. (${(v.stdout || v.stderr || '').trim()})`);
  }
  return ok && !!(process.env.EXIGE_DOCKER || process.env.DOCKER_LOCAL);
}

export interface PassoDoCaso { linha: string; entrada?: string; espera?: number }
export interface PassoFeito { saida: string; erro: string; codigo: number }

/**
 * Tira o que muda de uma máquina para outra, dos dois lados: os ids, os
 * hashes, os tempos, as datas dos logs, o número de núcleos que o nginx vê e
 * o IPv6 que o runner tem e o simulador não.
 */
export function normalizarDocker(t: string, dir?: string): string {
  let r = dir ? t.split(dir).join(PROJETO) : t;
  /* As cores do aviso do BuildKit. */
  r = r.replace(new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g'), '');
  r = r.replace(/sha256:[0-9a-f]{64}/g, 'sha256:<H>');
  r = r.replace(/\b[0-9a-f]{64}\b/g, '<ID>');
  r = r.replace(/\b[0-9a-f]{12}\b/g, '<ID>');
  r = r.replace(/ref [a-z0-9]{25}::[a-z0-9]{25}/g, 'ref <REF>');
  r = r.replace(/^(#\d+) \d+\.\d+ /gm, '$1 <T> ');
  r = r.replace(/^\d+\.\d{3} /gm, '<T> ');
  r = r.replace(/^(#\d+ .*?)( \d+\.\d+s)? done$/gm, '$1 done');
  r = r.replace(/^(#\d+) DONE \d+\.\d+s$/gm, '$1 DONE <T>');
  r = r.replace(/transferring context: \d+(\.\d+)?k?B/g, 'transferring context: <N>B');
  /* O FROM sai DONE ou CACHED conforme o que o BuildKit já tinha resolvido, sem regra que se leia de fora. */
  r = r.replace(/^(#\d+) resolve (.*)\n\1 CACHED$/gm, '$1 resolve $2\n$1 DONE <T>');
  r = r.split('\n').filter(l => !/^#\d+ extracting sha256/.test(l) && !/\[notice\]|Could not fetch URL/.test(l)).join('\n');
  /*
    Num runner lento o BuildKit escreve o que tem a cada intervalo: um pedaço
    vazio do log do RUN ("#8 0.512 " sem nada depois) e a linha do resolve
    antes e depois de terminar. As duas são o mesmo passo visto mais vezes, e
    saem.
  */
  {
    const ls = r.split('\n');
    r = ls.filter((l, i) => !/^#\d+ <T> $/.test(l) && ls[i + 1] !== `${l} done`).join('\n');
  }
  /*
    Quando a imagem ainda não foi desempacotada, o FROM volta repetido em
    volta das linhas de "extracting", e o "exporting layers" sai em duas: a
    repetição sai, e o que sobra é o que um daemon que já tinha a imagem
    escreveria.
  */
  const vistos = new Set<string>();
  const linhas = r.split('\n');
  const fica: string[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    if (/^#\d+ exporting layers$/.test(l)) continue;
    if (/^#\d+ \[1\/\d+\] FROM /.test(l)) {
      if (vistos.has(l)) {
        const n = l.split(' ')[0];
        while (linhas[i + 1] === `${n} DONE <T>`) i++;
        if (linhas[i + 1] === '' && fica[fica.length - 1] === '') i++;
        continue;
      }
      vistos.add(l);
    }
    fica.push(l);
  }
  r = fica.join('\n');
  /* O BuildKit às vezes anuncia um passo que ainda não terminou e o repete inteiro em seguida: o anúncio sai. */
  const blocos = r.split('\n\n');
  r = blocos.filter((b, i) => {
    const ls = b.split('\n');
    const prox = blocos[i + 1]?.split('\n')[0];
    return !(ls.length === 2 && /^#\d+ \[internal\]/.test(ls[0]) && /^#\d+ DONE <T>$/.test(ls[1]) && prox === ls[0]);
  }).join('\n\n');
  /*
    Os passos que vêm do cache o BuildKit resolve juntos, e escreve na ordem em
    que cada um ficou pronto: a mesma construção sai às vezes com o COPY antes
    do WORKDIR. A sequência de blocos só de CACHED se ordena pelo número do
    passo, e os números dos blocos (#6, #7) se refazem na ordem em que aparecem.
  */
  {
    const bs = r.split('\n\n');
    const soCache = (b: string) => /^#\d+ \[(\d+)\/\d+\] .*\n#\d+ CACHED$/.test(b);
    for (let i = 0; i < bs.length; i++) {
      if (!soCache(bs[i])) continue;
      let j = i;
      while (j < bs.length && soCache(bs[j])) j++;
      const passo = (b: string) => Number(/\[(\d+)\//.exec(b)![1]);
      const ordenados = bs.slice(i, j).sort((a, b) => passo(a) - passo(b));
      bs.splice(i, j - i, ...ordenados);
      i = j;
    }
    r = bs.join('\n\n');
    if (/^#0 building/m.test(r)) {
      const novos = new Map<string, string>();
      r = r.replace(/^#(\d+)(?= )/gm, (_m, n: string) => {
        if (!novos.has(n)) novos.set(n, String(novos.size));
        return `#${novos.get(n)}`;
      });
    }
  }
  /* As tabelas e as durações. */
  r = r.replace(/Less than a second|About a minute|\d+ seconds?|\d+ minutes/g, '<TEMPO>');
  r = r.replace(/, \[::\]:\d+->\d+\/\w+/g, '');
  /* Com IPv6, a porta ocupada recusa no IPv4 ou no IPv6, conforme qual o daemon tenta primeiro. */
  r = r.replace(/Bind for :::(\d+) failed/g, 'Bind for 0.0.0.0:$1 failed');
  r = r.split('\n').map(l => (/ {3,}/.test(l) && /^(CONTAINER ID|IMAGE|DRIVER|<ID>|[\w.:/-]+ {3,}<ID>|local )/.test(l) ? l.replace(/ {2,}/g, '  ').replace(/ +$/, '') : l)).join('\n');
  /* nginx */
  r = r.replace(/\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d/g, '<DATA>');
  r = r.replace(/\d\d\/\w{3}\/\d{4}:\d\d:\d\d:\d\d \+0000/g, '<DATA>');
  r = r.split('\n').filter(l => !/OS: Linux|getrlimit|start worker process \d|10-listen-on-ipv6|IPv6|worker process \d+ exited|signal 17/.test(l)).join('\n');
  r = r.replace(/ \d+#\d+: \*\d+ /g, ' <W>: ');
  r = r.replace(/ \d+#\d+: /g, ' <W>: ');
  r = r.replace(/^(Date|Last-Modified): .*$/gm, '$1: <DATA>').replace(/^ETag: .*$/gm, 'ETag: <ETAG>');
  /* Postgres */
  r = r.replace(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d(\.\d+)? UTC/g, '<DATA>');
  r = r.replace(/(waiting for server to (?:start|shut down))\.*/g, '$1...').replace(/^\.(<DATA>)/gm, '$1');
  /*
    O "waiting for server to ..." é do pg_ctl e os logs são do servidor, dois
    processos no mesmo terminal: conforme a pressa de cada um, o aviso cai na
    frente da primeira linha de log ou de outra. Ele volta para a frente da
    primeira, que é onde sai quase sempre.
  */
  for (const [aviso, primeira] of [['waiting for server to start...', 'LOG:  starting PostgreSQL'], ['waiting for server to shut down...', 'LOG:  received fast shutdown request']]) {
    const ls = r.split('\n');
    const onde = ls.findIndex(l => l.startsWith(aviso));
    const alvo = ls.findIndex(l => l.includes(primeira));
    if (onde < 0 || alvo < 0 || onde === alvo) continue;
    ls[onde] = ls[onde].slice(aviso.length);
    ls[alvo] = aviso + ls[alvo];
    r = ls.filter((l, i) => !(i === onde && l === '')).join('\n');
  }
  r = r.replace(/\[\d+\] LOG/g, '[<PID>] LOG').replace(/\(PID \d+\)/g, '(PID <PID>)');
  r = r.replace(/lsn=[0-9A-F/]+, redo lsn=[0-9A-F/]+/g, 'lsn=<LSN>');
  r = r.replace(/total=\d\.\d+ s/g, 'total=<T> s').replace(/(write|sync)=\d\.\d+ s/g, '$1=<T> s').replace(/longest=\d\.\d+ s, average=\d\.\d+ s/g, 'longest=<T> s, average=<T> s');
  return r;
}

/** Roda as linhas no Docker de verdade, cada uma num `bash -c`, na mesma pasta. */
export function rodarNoDocker(arquivos: Record<string, string>, passos: PassoDoCaso[], pastas: string[] = []): PassoFeito[] {
  const dir = mkdtempSync(join(tmpdir(), 'docker-'));
  const projeto = join(dir, 'projeto');
  mkdirSync(projeto);
  try {
    for (const p of pastas) mkdirSync(join(projeto, p), { recursive: true });
    for (const [nome, conteudo] of Object.entries(arquivos)) {
      const caminho = join(projeto, nome);
      mkdirSync(dirname(caminho), { recursive: true });
      writeFileSync(caminho, conteudo);
    }
    const feitos: PassoFeito[] = [];
    for (const p of passos) {
      const r = spawnSync('bash', ['-c', p.linha], {
        cwd: projeto, input: p.entrada ?? '', encoding: 'utf8', timeout: 120_000,
        env: { ...process.env, HOME: dir, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' },
      });
      feitos.push({
        saida: normalizarDocker(r.stdout ?? '', projeto),
        erro: normalizarDocker(r.stderr ?? '', projeto),
        codigo: r.status ?? -1,
      });
      if (p.espera) spawnSync('sleep', [String(p.espera / 1000)]);
    }
    return feitos;
  } finally {
    limparDocker();
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Tira tudo o que um caso pode ter criado, e deixa as imagens públicas. */
export function limparDocker() {
  const ids = (spawnSync('docker', ['ps', '-aq'], { encoding: 'utf8' }).stdout ?? '').split('\n').filter(Boolean);
  if (ids.length) spawnSync('docker', ['rm', '-f', '-v', ...ids], { encoding: 'utf8' });
  const vols = (spawnSync('docker', ['volume', 'ls', '-q'], { encoding: 'utf8' }).stdout ?? '').split('\n').filter(Boolean);
  if (vols.length) spawnSync('docker', ['volume', 'rm', '-f', ...vols], { encoding: 'utf8' });
  const imagens = (spawnSync('docker', ['images', '--format', '{{.Repository}}:{{.Tag}}'], { encoding: 'utf8' }).stdout ?? '').split('\n').filter(Boolean);
  const nossas = imagens.filter(i => !IMAGENS_DO_CI.includes(i));
  if (nossas.length) spawnSync('docker', ['rmi', '-f', ...nossas], { encoding: 'utf8' });
  spawnSync('docker', ['builder', 'prune', '-af'], { encoding: 'utf8' });
}
