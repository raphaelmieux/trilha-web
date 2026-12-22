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

/**
 * O Valgrind dos dois lados, reduzido ao que o simulador escreve: o
 * cabeçalho, os resumos, e de cada bloco perdido a linha do `malloc` e os
 * quadros do programa. Os quadros de dentro do std (`alloc::raw_vec::...`),
 * os endereços, o número do processo e as leituras e escritas do DHAT, que
 * o simulador não conta, saem.
 */
export function normalizarValgrind(texto: string): string {
  return texto
    .replace(/==\d+==/g, '==N==')
    .split('\n')
    .filter(l => !/^==N== {3,}by 0x[0-9A-F]+: /.test(l) || /: <?clube::|: main \(in /.test(l))
    .filter(l => !/^==N== (Reads|Writes):/.test(l) && !/\[simulador\] As leituras/.test(l))
    .map(l => l.replace(/0x[0-9A-F]+/g, '0xA').replace(/dhat\.out\.\d+/, 'dhat.out.N').replace(/\(in \/[^)]*\/target\//, '(in /home/desbravador/clube/target/'))
    .join('\n');
}

export function rodarNoRust(pasta: Record<string, string>, op: { args?: string[]; entrada?: string; arquivos?: Record<string, string>; release?: boolean; valgrind?: 'memcheck' | 'memcheck-full' | 'dhat' } = {}): ResultadoDoRust {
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
    for (const [nome, c] of Object.entries(op.arquivos ?? {})) writeFileSync(join(projeto, nome), c);
    const c = spawnSync('cargo', ['build', '--offline', ...(op.release ? ['--release'] : [])], { cwd: projeto, encoding: 'utf8', env, timeout: 180000 });
    const compilacao = normalizarRust(`${c.stdout ?? ''}${c.stderr ?? ''}`, projeto);
    const pacote = /^name = "([\w-]+)"/m.exec(pasta['Cargo.toml'] ?? CARGO_TOML)?.[1] ?? 'clube';
    const relativo = `./target/${op.release ? 'release' : 'debug'}/${pacote}`;
    const exe = join(projeto, relativo);
    if (c.status !== 0 || !existsSync(exe)) return { compilacao };
    const vg = op.valgrind === 'dhat' ? ['valgrind', '--tool=dhat'] : op.valgrind === 'memcheck-full' ? ['valgrind', '--leak-check=full'] : op.valgrind ? ['valgrind'] : [];
    const [cmd, ...resto] = [...vg, relativo, ...(op.args ?? [])];
    const r = spawnSync(cmd, resto, { cwd: projeto, encoding: 'utf8', env, input: op.entrada ?? '', timeout: 120000 });
    return { compilacao, saida: r.stdout ?? '', erro: normalizarRust(r.stderr ?? '', projeto), codigo: r.status ?? -1 };
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
