import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import type { Pasta } from './nodeSimulado';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';

/**
 * O mesmo servidor no Node de verdade, com o Express de verdade, para as
 * travas compararem com o simulado.
 *
 * Só existe para os testes. Cada execução ganha uma pasta temporária com os
 * arquivos do programa e um `node_modules` apontando para o do repositório,
 * onde o Express 5 está instalado como dependência de desenvolvimento.
 *
 * ── A porta ──────────────────────────────────────────────────────────────
 * Os programas das lições escutam na 3000, e as travas rodam em paralelo:
 * duas na mesma porta derrubariam uma à outra com EADDRINUSE. Um script
 * carregado antes do programa troca a porta pedida por uma livre e diz qual
 * ficou, e o pedido vai para ela. O programa não percebe — `PORT=3000`
 * continua sendo o que ele lê e o que ele escreve no log.
 */

const RAIZ_DO_REPO = resolve(dirname(new URL(import.meta.url).pathname), '..', '..');

const TROCA_A_PORTA = `
const http = require('node:http');
const ouvir = http.Server.prototype.listen;
http.Server.prototype.listen = function (...args) {
  const i = args.findIndex(a => typeof a === 'number' || (typeof a === 'string' && /^\\d+$/.test(a)));
  if (i >= 0) {
    const pedida = Number(args[i]);
    args[i] = 0;
    this.once('listening', () => process.stderr.write('\\n@@porta ' + pedida + '=' + this.address().port + '\\n'));
  }
  return ouvir.apply(this, args);
};
`;

export interface ResultadoDeVerdade {
  saida: string;
  respostas: (RespostaHttp | { falha: string })[];
  bancos: Record<string, Uint8Array>;
}

export async function rodarServidorDeVerdade(
  pasta: Pasta, principal: string, pedidos: (PedidoHttp | ((anteriores: ResultadoDeVerdade['respostas']) => PedidoHttp))[], opcoes: { env?: Record<string, string>; args?: string[]; bancos?: Record<string, Uint8Array> } = {},
): Promise<ResultadoDeVerdade> {
  const dir = mkdtempSync(join(tmpdir(), 'servidor-de-verdade-'));
  try {
    for (const [nome, conteudo] of Object.entries(pasta)) {
      mkdirSync(dirname(join(dir, nome)), { recursive: true });
      writeFileSync(join(dir, nome), conteudo);
    }
    for (const [nome, bytes] of Object.entries(opcoes.bancos ?? {})) writeFileSync(join(dir, nome), bytes);
    symlinkSync(join(RAIZ_DO_REPO, 'node_modules'), join(dir, 'node_modules'));
    writeFileSync(join(dir, '.troca-a-porta.cjs'), TROCA_A_PORTA);
    const filho = spawn(process.execPath, ['--require', './.troca-a-porta.cjs', ...(opcoes.args ?? []), principal], {
      cwd: dir, stdio: ['ignore', 'pipe', 'pipe'],
      env: { PATH: process.env.PATH ?? '', LANG: 'pt_BR.UTF-8', ...(opcoes.env ?? {}) },
    });
    let saida = '';
    const portas = new Map<number, number>();
    let acabou = false;
    filho.stdout.on('data', d => { saida += String(d); });
    filho.stderr.on('data', d => {
      saida += String(d).replace(/\n@@porta (\d+)=(\d+)\n/g, (_t, p, r) => { portas.set(Number(p), Number(r)); return ''; });
    });
    filho.on('exit', () => { acabou = true; });
    const esperar = (ms: number) => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 100 && portas.size === 0 && !acabou; i++) await esperar(50);

    const respostas: ResultadoDeVerdade['respostas'] = [];
    for (const passo of pedidos) {
      const p = typeof passo === 'function' ? passo(respostas) : passo;
      const real = portas.get(p.porta);
      if (real === undefined || acabou) { respostas.push({ falha: 'recusado' }); continue; }
      try {
        const r = await fetch(`http://127.0.0.1:${real}${p.caminho}`, {
          method: p.metodo, headers: p.cabecalhos, redirect: 'manual', body: p.corpo && !['GET', 'HEAD'].includes(p.metodo) ? p.corpo : undefined,
        });
        const bytes = new Uint8Array(await r.arrayBuffer());
        const cabecalhos: [string, string][] = [];
        r.headers.forEach((v, k) => cabecalhos.push([k, v]));
        respostas.push({ status: r.status, mensagem: r.statusText, cabecalhos, corpo: new TextDecoder().decode(bytes), bytes: bytes.length });
      } catch {
        await esperar(100);
        respostas.push({ falha: acabou ? 'caiu' : 'recusado' });
      }
      await esperar(30);
    }
    filho.kill('SIGINT');
    for (let i = 0; i < 40 && !acabou; i++) await esperar(25);
    if (!acabou) filho.kill('SIGKILL');
    const bancos: Record<string, Uint8Array> = {};
    for (const n of readdirSync(dir).filter(x => /\.(db|sqlite3?)$/.test(x))) bancos[n] = new Uint8Array(readFileSync(join(dir, n)));
    return { saida: saida.replace(/\(node:\d+\)/g, '(node:4242)'), respostas, bancos };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/* ── A comparação: o que muda a cada execução fica de fora ── */

export type Normalizada = { status: number; mensagem: string; cabecalhos: string[]; corpo: string } | { falha: string };

const SEM_ORDEM = new Set(['date', 'connection', 'keep-alive']);
export function normalizar(r: RespostaHttp | { falha: string }): Normalizada {
  if ('falha' in r) return { falha: r.falha };
  const erroHtml = /<pre>/.test(r.corpo);
  const doDisco = r.cabecalhos.some(([k]) => k.toLowerCase() === 'accept-ranges');
  const cab = r.cabecalhos
    .map(([k, v]) => [k.toLowerCase(), v] as const)
    .filter(([k]) => !SEM_ORDEM.has(k) && !(erroHtml && k === 'content-length') && !(doDisco && (k === 'etag' || k === 'last-modified')))
    .map(([k, v]) => `${k}: ${v}`)
    .sort();
  const corpo = r.corpo.replace(/<br> &nbsp; &nbsp;at [^<]*/g, '');
  return { status: r.status, mensagem: r.mensagem, cabecalhos: cab, corpo };
}

/*
  O bloco de lugar — arquivo e linha, a linha de código e a seta — fica de
  fora: no erro que nasce dentro do Express, o Node de verdade aponta para o
  `node_modules`, e o simulado aponta para a linha do programa que chamou,
  que é onde está o que se conserta. A mensagem embaixo é comparada.
*/
function semBlocoDeLugar(linhas: string[]): string[] {
  const r: string[] = [];
  for (let i = 0; i < linhas.length; i++) {
    if (/^\S+\.(c?js):\d+$/.test(linhas[i]) && /^\s*\^+\s*$/.test(linhas[i + 2] ?? '')) { i += 2; continue; }
    r.push(linhas[i]);
  }
  return r;
}

export function normalizarSaida(s: string): string[] {
  return semBlocoDeLugar(s.replace(/\/tmp\/servidor-de-verdade-[^/]+\//g, '').split('\n'))
    .filter(l => !/^\s+at /.test(l) && !/^Node\.js v/.test(l) && !/^\s*originalPath:/.test(l) && !/^\}$/.test(l) && l.trim() !== '')
    .map(l => l.replace(/ \{$/, ''))
    .sort();
}

