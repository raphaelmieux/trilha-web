import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

/**
 * Os mesmos programas no gcc e no Valgrind de verdade, para as travas
 * compararem.
 *
 * Só existe para os testes, como o `javaDeVerdade.ts`. O job `c` do `ci.yml`
 * roda em `ubuntu-24.04`, cuja imagem traz o gcc 13.3, instala o Valgrind ao
 * lado e liga `EXIGE_GCC`; com a variável ligada a conferência é
 * obrigatória, e `gccDisponivel` reprova
 * quando o gcc 13 ou o Valgrind 3.22 não estão lá. Fora do CI ela é pulada, a
 * não ser com `GCC_LOCAL`, para quem tem os dois na máquina.
 *
 * O terminal é o de um Linux em `C.UTF-8`, que é o que dá as aspas curvas
 * das mensagens. A saída e a entrada do programa vão por cano, como nas
 * travas do simulador: é por isso que a saída sai inteira só no fim.
 */

export function gccDisponivel(): boolean {
  const g = spawnSync('gcc', ['--version'], { encoding: 'utf8' });
  const v = spawnSync('valgrind', ['--version'], { encoding: 'utf8' });
  const ok = !g.error && / 13\.3\./.test(g.stdout ?? '') && !v.error && /valgrind-3\.22/.test(v.stdout ?? '');
  if (process.env.EXIGE_GCC && !ok) {
    throw new Error(`O gcc 13.3 e o Valgrind 3.22 de verdade precisam estar no CI: é contra eles que o simulador da CC-SI001 é conferido. Veja o job "c" do ci.yml, em ubuntu-24.04. (gcc: ${(g.stdout ?? g.error?.message ?? '').split('\n')[0]}; valgrind: ${(v.stdout ?? v.error?.message ?? '').trim()})`);
  }
  return ok && !!(process.env.EXIGE_GCC || process.env.GCC_LOCAL);
}

export interface ResultadoDoGcc {
  compilacao: string;
  saida?: string;
  erro?: string;
  codigo?: number;
  valgrind?: string;
}

/** Tira o que muda de uma máquina para outra: a pasta, o objeto temporário, o pid e os endereços. */
export function normalizarCompilacao(t: string, dir: string): string {
  return t.split(dir).join('/home/desbravador/projeto').replace(/\/tmp\/cc[A-Za-z0-9]+\.o/g, '/tmp/ccX.o').replace(/\.text\+0x[0-9a-f]+/g, '.text+0xX');
}

export function normalizarValgrind(t: string): string {
  return t.replace(/==\d+==/g, '==PID==').replace(/0x[0-9A-Fa-f]+/g, '0xX');
}

export function rodarNoGcc(pasta: Record<string, string>, arquivos: string[], entrada = ''): ResultadoDoGcc {
  const d = mkdtempSync(join(tmpdir(), 'gcc-'));
  try {
    for (const [nome, fonte] of Object.entries(pasta)) {
      mkdirSync(join(d, dirname(nome)), { recursive: true });
      writeFileSync(join(d, nome), fonte);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' };
    const c = spawnSync('gcc', ['-Wall', '-g', '-o', 'programa', ...arquivos], { cwd: d, encoding: 'utf8', env, timeout: 60000 });
    const compilacao = normalizarCompilacao(`${c.stdout ?? ''}${c.stderr ?? ''}`, d);
    if (!existsSync(join(d, 'programa'))) return { compilacao };
    /* A pilha de 8 MB é a de um Linux sem ajuste, e o Valgrind escreve o
       tamanho dela quando o programa cai: o runner do GitHub dá 16 MB, e o
       relatório mudava de máquina para máquina. O `exec` deixa o processo ser
       o próprio programa, e o sinal com que ele morre chega igual. */
    const comPilha = (cmd: string) => ['-c', `ulimit -s 8192 && exec ${cmd}`];
    const r = spawnSync('bash', comPilha('./programa'), { cwd: d, encoding: 'utf8', env, input: entrada, timeout: 60000 });
    const codigo = r.status ?? 128 + ({ SIGSEGV: 11, SIGABRT: 6, SIGFPE: 8 }[r.signal as string] ?? 0);
    const v = spawnSync('bash', comPilha('valgrind --leak-check=full ./programa'), { cwd: d, encoding: 'utf8', env, input: entrada, timeout: 120000 });
    return { compilacao, saida: r.stdout ?? '', erro: r.stderr ?? '', codigo, valgrind: normalizarValgrind(v.stderr ?? '') };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
