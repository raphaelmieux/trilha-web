import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { request } from 'node:http';
import { createServer, connect } from 'node:net';
import { normalizarGo } from './goDeVerdade';

/**
 * Os servidores da CC-SI003 no Go de verdade, para as travas compararem com o
 * `ProcessoGo`: o programa sobe numa porta livre, recebe os mesmos pedidos em
 * conexões novas, e o que voltou é gravado com os cabeçalhos na ordem em que
 * o Go os escreveu.
 *
 * O que muda de uma execução para outra sai normalizado dos dois lados: a
 * data do cabeçalho `Date` e a do `log`, a porta do cliente no "http: panic
 * serving", e a pasta do Go nas linhas da pilha.
 */

export interface PedidoDoCaso { metodo: string; caminho: string; corpo?: string; cabecalhos?: [string, string][] }
export type RespostaDoCaso = { status: number; cabecalhos: [string, string][]; corpo: string } | { falha: 'caiu' | 'recusado' };

export interface ServidorNoGo {
  compilacao: string;
  respostas: RespostaDoCaso[];
  saida: string;
  erro: string;
  /** O código do processo, ou null quando ele continuava de pé no fim (e foi parado). */
  codigo: number | null;
}

export function normalizarServidor(texto: string): string {
  return normalizarGo(texto)
    .replace(/\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d/g, 'AAAA/MM/DD HH:MM:SS')
    .replace(/127\.0\.0\.1:\d+/g, '127.0.0.1:N')
    .replace(/\t\/\S+?\/src\/(net|runtime)\//g, '\tGOROOT/src/$1/');
}

export function normalizarResposta(r: RespostaDoCaso): RespostaDoCaso {
  if ('falha' in r) return r;
  return { ...r, cabecalhos: r.cabecalhos.map(([k, v]) => [k, k === 'Date' ? 'DATA' : v]) };
}

async function portaLivre(): Promise<number> {
  return new Promise((resolve, reject) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => {
      const p = (s.address() as { port: number }).port;
      s.close(() => resolve(p));
    });
    s.on('error', reject);
  });
}

async function esperarPorta(porta: number, vivo: () => boolean): Promise<boolean> {
  for (let i = 0; i < 200; i++) {
    if (!vivo()) return false;
    const ok = await new Promise<boolean>(res => {
      const c = connect(porta, '127.0.0.1');
      c.on('connect', () => { c.destroy(); res(true); });
      c.on('error', () => res(false));
    });
    if (ok) return true;
    await new Promise(r => setTimeout(r, 50));
  }
  return false;
}

function pedir(porta: number, p: PedidoDoCaso): Promise<RespostaDoCaso> {
  return new Promise(resolve => {
    const corpo = p.corpo ?? '';
    const req = request({
      host: '127.0.0.1', port: porta, method: p.metodo, path: p.caminho, agent: false,
      headers: Object.fromEntries([['Host', `localhost:${porta}`], ...(p.cabecalhos ?? []), ...(corpo ? [['Content-Length', String(Buffer.byteLength(corpo))]] : [])]),
    }, res => {
      const partes: Buffer[] = [];
      res.on('data', (d: Buffer) => partes.push(d));
      res.on('end', () => {
        const cab: [string, string][] = [];
        // o Node lê o cabeçalho como latin1; o Go o escreveu em UTF-8. O Connection é o close que o próprio cliente pediu.
        for (let i = 0; i < res.rawHeaders.length; i += 2) {
          if (res.rawHeaders[i] === 'Connection') continue;
          cab.push([res.rawHeaders[i], Buffer.from(res.rawHeaders[i + 1], 'latin1').toString('utf8')]);
        }
        resolve({ status: res.statusCode ?? 0, cabecalhos: cab, corpo: Buffer.concat(partes).toString('utf8') });
      });
    });
    req.on('error', (e: NodeJS.ErrnoException) => resolve({ falha: e.code === 'ECONNREFUSED' ? 'recusado' : 'caiu' }));
    req.setTimeout(10000, () => { req.destroy(); });
    if (corpo) req.write(corpo);
    req.end();
  });
}

/** Compila a pasta, sobe o servidor e manda os pedidos, um de cada vez, cada um numa conexão nova. */
export async function servirNoGo(pasta: Record<string, string>, pedidos: PedidoDoCaso[]): Promise<ServidorNoGo> {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'gohttp-')));
  const porta = await portaLivre();
  try {
    for (const [nome, fonte] of Object.entries(pasta)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), nome.endsWith('.go') ? fonte.split(':8080').join(`:${porta}`) : fonte);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', GOFLAGS: '-buildvcs=false', GOTOOLCHAIN: 'local', CGO_ENABLED: '0' };
    const c = spawnSync('go', ['build', '-o', 'clube', '.'], { cwd: d, encoding: 'utf8', env, timeout: 180000 });
    const compilacao = normalizarGo(`${c.stdout ?? ''}${c.stderr ?? ''}`, d);
    if (!existsSync(join(d, 'clube'))) return { compilacao, respostas: [], saida: '', erro: '', codigo: null };
    const proc = spawn('./clube', [], { cwd: d, env });
    let saida = '';
    let erro = '';
    let codigo: number | null = null;
    let vivo = true;
    proc.stdout.on('data', (b: Buffer) => { saida += b.toString('utf8'); });
    proc.stderr.on('data', (b: Buffer) => { erro += b.toString('utf8'); });
    const fim = new Promise<void>(res => proc.on('exit', (code) => { vivo = false; codigo = code; res(); }));
    const ouvindo = await esperarPorta(porta, () => vivo);
    const respostas: RespostaDoCaso[] = [];
    if (ouvindo) {
      for (const p of pedidos) {
        respostas.push(await pedir(porta, p));
        await new Promise(r => setTimeout(r, 30));
      }
    }
    if (vivo) { proc.kill('SIGKILL'); await fim; codigo = null; } else await fim;
    await new Promise(r => setTimeout(r, 20));
    const trocarPorta = (s: string) => s.split(`:${porta}`).join(':8080');
    return {
      compilacao,
      // a porta livre não tem o tamanho de 8080: o corpo que a citava muda de tamanho junto
      respostas: respostas.map(r => {
        if ('falha' in r) return r;
        const corpo = trocarPorta(r.corpo);
        return {
          ...r, corpo,
          cabecalhos: r.cabecalhos.map(([k, v]) => [k, k === 'Content-Length' && corpo !== r.corpo ? String(Buffer.byteLength(corpo)) : trocarPorta(v)] as [string, string]),
        };
      }),
      saida: trocarPorta(saida),
      erro: normalizarServidor(trocarPorta(erro).split(d).join('/home/desbravador/projeto')),
      codigo,
    };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
