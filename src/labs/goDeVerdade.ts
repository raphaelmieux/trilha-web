import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

/**
 * Os mesmos programas no Go de verdade, para as travas do simulador da
 * CC-SI003 compararem.
 *
 * O job `c` do `ci.yml` instala o Go 1.24.7 e liga `EXIGE_GO`: com a variável
 * ligada a conferência é obrigatória, e `goDisponivel` reprova quando o Go não
 * está lá. Fora do CI ela é pulada, a não ser com `GO_LOCAL`.
 *
 * O que muda de uma máquina para outra sai normalizado dos dois lados: a
 * pasta, o deslocamento `+0x…` de cada quadro da pilha, os argumentos que o
 * runtime escreve em hexadecimal, os quadros de dentro do próprio Go (o
 * `runtime_Semacquire` do `Wait`), o número das rotinas que não são a main —
 * que depende de quantas o runtime criou antes — e os endereços do detector
 * de corrida.
 */

export const DIRETORIO_DO_PROJETO = '/home/desbravador/projeto';

export function goDisponivel(): boolean {
  const g = spawnSync('go', ['version'], { encoding: 'utf8' });
  const ok = !g.error && /go1\.24\.7/.test(g.stdout ?? '');
  if (process.env.EXIGE_GO && !ok) {
    throw new Error(`O Go 1.24.7 de verdade precisa estar no CI: é contra ele que o simulador da CC-SI003 é conferido. Veja o job "c" do ci.yml. (go: ${(g.stdout ?? g.error?.message ?? '').trim()})`);
  }
  return ok && !!(process.env.EXIGE_GO || process.env.GO_LOCAL);
}

export interface ResultadoDoGo {
  compilacao: string;
  saida?: string;
  erro?: string;
  codigo?: number;
}

export function normalizarGo(texto: string, dir?: string): string {
  let t = texto;
  if (dir) t = t.split(dir).join(DIRETORIO_DO_PROJETO);
  const linhas = t.split('\n');
  const saida: string[] = [];
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    const prox = linhas[i + 1] ?? '';
    // quadro de dentro do Go: a função e a linha do arquivo dela saem juntas
    if (/^\s*[\w./*()]+\(.*\)$/.test(l) && /^\s+\/\S+\/src\//.test(prox) && !prox.includes(DIRETORIO_DO_PROJETO)) { i++; continue; }
    saida.push(l);
  }
  return saida.join('\n')
    .replace(/ \+0x[0-9a-f]+/g, '')
    .replace(/pc=0x[0-9a-f]+/g, 'pc=0x0')
    .replace(/^(\s*[\w./*()]+)\(([^()]+)\)$/gm, '$1(...)')
    .replace(/\b([Gg])oroutine (\d+)/g, (m, g, n) => (n === '1' ? m : `${g}oroutine N`))
    .replace(/0x[0-9a-f]{12}\b/g, '0x000000000000');
}

export function rodarNoGo(pasta: Record<string, string>, op: { args?: string[]; entrada?: string; corrida?: boolean; binario?: string } = {}): ResultadoDoGo {
  const binario = op.binario ?? 'clube';
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'go-')));
  try {
    for (const [nome, fonte] of Object.entries(pasta)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), fonte);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', GOFLAGS: '-buildvcs=false', GOTOOLCHAIN: 'local', CGO_ENABLED: op.corrida ? '1' : '0' };
    const c = spawnSync('go', ['build', ...(op.corrida ? ['-race'] : []), '-o', binario, '.'], { cwd: d, encoding: 'utf8', env, timeout: 180000 });
    const compilacao = normalizarGo(`${c.stdout ?? ''}${c.stderr ?? ''}`, d);
    if (!existsSync(join(d, binario))) return { compilacao };
    const r = spawnSync(`./${binario}`, op.args ?? [], { cwd: d, encoding: 'utf8', env, input: op.entrada ?? '', timeout: 60000 });
    return { compilacao, saida: r.stdout ?? '', erro: normalizarGo(r.stderr ?? '', d), codigo: r.status ?? -1 };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
