import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { normalizarCompilacao, normalizarValgrind, type ResultadoDoGcc } from './cDeVerdade';

/**
 * Os mesmos programas no g++ e no Valgrind de verdade, para as travas do
 * simulador de C++ compararem — o irmão do `cDeVerdade.ts`.
 *
 * O job `c` do `ci.yml` roda em `ubuntu-24.04`, cuja imagem traz o g++ 13.3
 * junto do gcc, e liga `EXIGE_GCC`: com a variável ligada a conferência é
 * obrigatória, e `gppDisponivel` reprova quando o g++ 13 ou o Valgrind 3.22
 * não estão lá. Fora do CI ela é pulada, a não ser com `GCC_LOCAL`.
 *
 * O terminal é um Linux em `C.UTF-8`, e a saída e a entrada do programa vão
 * por cano: é por isso que o que estava no buffer se perde quando o programa
 * aborta.
 */

export function gppDisponivel(): boolean {
  const g = spawnSync('g++', ['--version'], { encoding: 'utf8' });
  const v = spawnSync('valgrind', ['--version'], { encoding: 'utf8' });
  const ok = !g.error && / 13\.3\./.test(g.stdout ?? '') && !v.error && /valgrind-3\.22/.test(v.stdout ?? '');
  if (process.env.EXIGE_GCC && !ok) {
    throw new Error(`O g++ 13.3 e o Valgrind 3.22 de verdade precisam estar no CI: é contra eles que o simulador da CC-SI002 é conferido. Veja o job "c" do ci.yml, em ubuntu-24.04. (g++: ${(g.stdout ?? g.error?.message ?? '').split('\n')[0]}; valgrind: ${(v.stdout ?? v.error?.message ?? '').trim()})`);
  }
  return ok && !!(process.env.EXIGE_GCC || process.env.GCC_LOCAL);
}

export function rodarNoGpp(pasta: Record<string, string>, arquivos: string[], entrada = ''): ResultadoDoGcc {
  const d = mkdtempSync(join(tmpdir(), 'gpp-'));
  try {
    for (const [nome, fonte] of Object.entries(pasta)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), fonte);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' };
    const c = spawnSync('g++', ['-Wall', '-g', '-o', 'programa', ...arquivos], { cwd: d, encoding: 'utf8', env, timeout: 120000 });
    const compilacao = normalizarCompilacao(`${c.stdout ?? ''}${c.stderr ?? ''}`, d);
    if (!existsSync(join(d, 'programa'))) return { compilacao };
    // a pilha de 8 MB de um Linux sem ajuste, pela razão escrita no cDeVerdade.ts
    const comPilha = (cmd: string) => ['-c', `ulimit -s 8192 && exec ${cmd}`];
    const r = spawnSync('bash', comPilha('./programa'), { cwd: d, encoding: 'utf8', env, input: entrada, timeout: 60000 });
    const codigo = r.status ?? 128 + ({ SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[r.signal as string] ?? 0);
    const v = spawnSync('bash', comPilha('valgrind --leak-check=full ./programa'), { cwd: d, encoding: 'utf8', env, input: entrada, timeout: 180000 });
    return { compilacao, saida: r.stdout ?? '', erro: r.stderr ?? '', codigo, valgrind: normalizarValgrind(v.stderr ?? '') };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

export interface ResultadoDoComando { saida: string; erro: string; codigo: number }

/**
 * Compila no g++ de verdade e roda linhas de bash na pasta, para a CC-SI005,
 * cujos programas recebem argumentos e abrem arquivos: `./busca --arquivo
 * fichas.csv` e `valgrind --tool=dhat ./busca ...`. A saída vai por cano,
 * como nos outros casos.
 */
export function rodarComandosNoGpp(pasta: Record<string, string>, fonte: string, executavel: string, comandos: string[], otimizado = false): { compilacao: string; resultados: ResultadoDoComando[] } {
  const d = mkdtempSync(join(tmpdir(), 'gpp-'));
  try {
    for (const [nome, texto] of Object.entries(pasta)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), texto);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' };
    const c = spawnSync('g++', ['-Wall', '-g', ...(otimizado ? ['-O2'] : []), '-o', executavel, fonte], { cwd: d, encoding: 'utf8', env, timeout: 120000 });
    const compilacao = normalizarCompilacao(`${c.stdout ?? ''}${c.stderr ?? ''}`, d);
    const resultados = comandos.map(cmd => {
      const r = spawnSync('bash', ['-c', `ulimit -s 8192 && exec ${cmd}`], { cwd: d, encoding: 'utf8', env, timeout: 300000 });
      return { saida: r.stdout ?? '', erro: (r.stderr ?? '').split(d).join('/home/desbravador/projeto'), codigo: r.status ?? 128 + ({ SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[r.signal as string] ?? 0) };
    });
    return { compilacao, resultados };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
