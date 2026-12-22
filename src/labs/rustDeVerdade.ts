import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

/**
 * Os mesmos programas no Rust de verdade, para as travas do simulador da
 * CC-SI004 compararem.
 *
 * O job `c` do `ci.yml` instala o Rust 1.97.0 e liga `EXIGE_RUST`: com a
 * variável ligada a conferência é obrigatória, e `rustDisponivel` reprova
 * quando o rustc não está lá. Fora do CI ela é pulada, a não ser com
 * `RUST_LOCAL`.
 *
 * O que muda de uma máquina para outra sai normalizado dos dois lados: a
 * pasta do projeto, o tempo do "Finished", o número da thread que o pânico
 * escreve e a espera pela trava do cache, que só aparece com várias
 * compilações correndo juntas.
 */

export const DIRETORIO_DO_PROJETO = '/home/desbravador/clube';
export const VERSAO_DO_RUST = '1.97.0';

export const CARGO_TOML = `[package]
name = "clube"
version = "0.1.0"
edition = "2024"

[dependencies]
`;

export function rustDisponivel(): boolean {
  const r = spawnSync('rustc', ['--version'], { encoding: 'utf8' });
  const ok = !r.error && (r.stdout ?? '').startsWith(`rustc ${VERSAO_DO_RUST} `);
  if (process.env.EXIGE_RUST && !ok) {
    throw new Error(`O Rust ${VERSAO_DO_RUST} de verdade precisa estar no CI: é contra ele que o simulador da CC-SI004 é conferido. Veja o job "c" do ci.yml. (rustc: ${(r.stdout ?? r.error?.message ?? '').trim()})`);
  }
  return ok && !!(process.env.EXIGE_RUST || process.env.RUST_LOCAL);
}

export interface ResultadoDoRust {
  /** O que o `cargo build` escreveu, com o rodapé e o "Finished". */
  compilacao: string;
  saida?: string;
  erro?: string;
  codigo?: number;
}

export function normalizarRust(texto: string, dir?: string): string {
  let t = texto;
  if (dir) t = t.split(dir).join(DIRETORIO_DO_PROJETO);
  /* Com várias compilações ao mesmo tempo, o cargo de verdade espera a trava do cache e diz isso: é da máquina, e não do programa. */
  return t
    .replace(/^ *Blocking waiting for file lock[^\n]*\n/gm, '')
    .replace(/target\(s\) in \d+\.\d+s/g, 'target(s) in 0.42s')
    .replace(/thread '([^']*)' \(\d+\) panicked/g, "thread '$1' (N) panicked");
}

export function rodarNoRust(pasta: Record<string, string>, op: { args?: string[]; entrada?: string } = {}): ResultadoDoRust {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'rust-')));
  const projeto = join(d, 'clube');
  try {
    mkdirSync(projeto);
    writeFileSync(join(projeto, 'Cargo.toml'), pasta['Cargo.toml'] ?? CARGO_TOML);
    for (const [nome, fonte] of Object.entries(pasta)) {
      if (nome === 'Cargo.toml') continue;
      mkdirSync(join(projeto, dirname(nome)), { recursive: true });
      writeFileSync(join(projeto, nome), fonte);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', CARGO_TERM_COLOR: 'never', CARGO_TERM_PROGRESS_WHEN: 'never', RUST_BACKTRACE: '0' };
    delete (env as Record<string, string | undefined>).RUSTFLAGS;
    const c = spawnSync('cargo', ['build', '--offline'], { cwd: projeto, encoding: 'utf8', env, timeout: 180000 });
    const compilacao = normalizarRust(`${c.stdout ?? ''}${c.stderr ?? ''}`, projeto);
    const exe = join(projeto, 'target', 'debug', 'clube');
    if (c.status !== 0 || !existsSync(exe)) return { compilacao };
    const r = spawnSync(exe, op.args ?? [], { cwd: projeto, encoding: 'utf8', env, input: op.entrada ?? '', timeout: 60000 });
    return { compilacao, saida: r.stdout ?? '', erro: normalizarRust(r.stderr ?? '', projeto), codigo: r.status ?? -1 };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
