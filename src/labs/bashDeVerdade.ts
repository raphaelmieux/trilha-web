import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, readdirSync, statSync, readFileSync, utimesSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

/**
 * Os mesmos comandos no bash de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `cDeVerdade.ts`. O job `c` do `ci.yml`
 * roda em `ubuntu-24.04`, que traz o bash 5.2.21, o coreutils 9.4, o grep
 * 3.11 e o sed 4.9, e liga `EXIGE_BASH`; com a variável ligada a conferência
 * é obrigatória. Fora do CI ela é pulada, a não ser com `BASH_LOCAL`.
 *
 * A casa é uma pasta temporária, e o nome dela vira `/home/desbravador` nas
 * mensagens, que é a casa do simulador. O terminal é um Linux em `C.UTF-8`,
 * no fuso de São Paulo.
 */

export const CASA = '/home/desbravador';

export function bashDisponivel(): boolean {
  const versoes = [
    [spawnSync('bash', ['--version'], { encoding: 'utf8' }).stdout ?? '', /version 5\.2\.21/],
    [spawnSync('ls', ['--version'], { encoding: 'utf8' }).stdout ?? '', /coreutils\) 9\.4/],
    [spawnSync('grep', ['--version'], { encoding: 'utf8' }).stdout ?? '', /grep\) 3\.11/],
    [spawnSync('sed', ['--version'], { encoding: 'utf8' }).stdout ?? '', /sed\) 4\.9/],
  ] as const;
  const ok = versoes.every(([t, re]) => re.test(t));
  if (process.env.EXIGE_BASH && !ok) {
    throw new Error(`O bash 5.2.21, o coreutils 9.4, o grep 3.11 e o sed 4.9 de verdade precisam estar no CI: é contra eles que o simulador da CC-IE001 é conferido. Veja o job "c" do ci.yml, em ubuntu-24.04. (${versoes.map(v => v[0].split('\n')[0]).join(' | ')})`);
  }
  return ok && !!(process.env.EXIGE_BASH || process.env.BASH_LOCAL);
}

export interface ArquivoDoCaso { conteudo: string; modo?: number; mtime?: number }
export type Arquivos = Record<string, string | ArquivoDoCaso>;

export interface ResultadoDoBashDeVerdade {
  saida: string;
  erro: string;
  codigo: number;
  depois: Record<string, string>;
  modos: Record<string, number>;
}

/** Tira o que muda de uma máquina para outra: a pasta, o dono e a hora do `ls -l`. */
export function normalizarBash(t: string, dir?: string): string {
  let r = dir ? t.split(dir).join(CASA) : t;
  r = r.replace(/^([-d][rwx-]{9}) +(\d+) +\S+ +\S+ +(\d+) +\w{3} +\d+ +[\d:]+ /gm, (_m, modo: string, links: string, tam: string) => `${modo} ${links} USUARIO USUARIO ${tam} DATA `);
  return r;
}

export function rodarNoBash(arquivos: Arquivos, comando: string, entrada = '', pastas: string[] = []): ResultadoDoBashDeVerdade {
  const dir = mkdtempSync(join(tmpdir(), 'bash-'));
  try {
    for (const p of pastas) mkdirSync(join(dir, p), { recursive: true });
    for (const [nome, a] of Object.entries(arquivos)) {
      const arq = typeof a === 'string' ? { conteudo: a } : a;
      const caminho = join(dir, nome);
      mkdirSync(dirname(caminho), { recursive: true });
      writeFileSync(caminho, arq.conteudo);
      chmodSync(caminho, arq.modo ?? 0o644);
      if (arq.mtime !== undefined) utimesSync(caminho, arq.mtime, arq.mtime);
    }
    /* Como root, o sistema não confere leitura nem escrita, e o runner do CI não é root:
       a conferência roda como `nobody` para os dois concordarem. */
    const root = process.getuid?.() === 0;
    if (root) spawnSync('chown', ['-R', '65534:65534', dir]);
    const [prog, args] = root
      ? ['setpriv', ['--reuid=65534', '--regid=65534', '--clear-groups', 'bash', '-c', comando]]
      : ['bash', ['-c', comando]];
    const r = spawnSync(prog, args, {
      cwd: dir,
      input: entrada,
      encoding: 'utf8',
      timeout: 20_000,
      env: {
        HOME: dir, USER: 'desbravador', LOGNAME: 'desbravador', PATH: '/usr/local/bin:/usr/bin:/bin',
        SHELL: '/bin/bash', LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', TZ: 'America/Sao_Paulo',
      },
    });
    const depois: Record<string, string> = {};
    const modos: Record<string, number> = {};
    const andar = (rel: string) => {
      for (const nome of readdirSync(join(dir, rel))) {
        const r2 = rel ? `${rel}/${nome}` : nome;
        const st = statSync(join(dir, r2));
        if (st.isDirectory()) andar(r2);
        else {
          /* O caso pode ter tirado a leitura do arquivo, e quem lê o disco agora não é root:
             devolve a leitura ao dono antes, e guarda o modo de antes. */
          modos[r2] = st.mode & 0o777;
          if (!(st.mode & 0o400)) chmodSync(join(dir, r2), modos[r2] | 0o400);
          depois[r2] = readFileSync(join(dir, r2), 'utf8');
        }
      }
    };
    andar('');
    return {
      saida: normalizarBash(r.stdout ?? '', dir),
      erro: normalizarBash(r.stderr ?? '', dir),
      codigo: r.status ?? -1,
      depois,
      modos,
    };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
