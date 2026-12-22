import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { TOPICOS_DE_RUST } from './rust';
import { terminalDoExemploRust, pastaDoExemploRust, PASSOS_PADRAO_RUST, PACOTE_DO_EXEMPLO_RUST } from '../labs/exemploDeRust';
import { rustDisponivel } from '../labs/rustDeVerdade';

/*
  Os exemplos da teoria da CC-SI004, rodando — no simulador sempre, e no Rust
  1.97.0 de verdade no CI.

  É a trava dos exemplos de C, de C++ e de Go, pelo motivo escrito lá:
  escrever de cabeça o que o rustc escreve erra por pouco e com frequência —
  o lugar exato de cada rótulo, a sugestão do clone, a nota que aponta o
  parâmetro que tomou a posse. Nada disso se acerta de memória.

  O que muda de máquina para máquina sai normalizado dos dois lados: a pasta
  do pacote, o tempo do "Finished", o número da thread do pânico e a espera
  pela trava do cache, que o cargo escreve quando várias compilações correm
  juntas.
*/

const deRust = TOPICOS_DE_RUST.filter(t => t.exemploComo === 'rust');
const passosDe = (t: (typeof deRust)[number]) => t.exemploPedidos ?? PASSOS_PADRAO_RUST;
const DIRETORIO = `/home/desbravador/${PACOTE_DO_EXEMPLO_RUST}`;

const normalizar = (t: string, dir?: string) =>
  (dir ? t.split(dir).join(DIRETORIO) : t)
    .replace(/^ *Blocking waiting for file lock[^\n]*\n/gm, '')
    .replace(/target\(s\) in \d+\.\d+s/g, 'target(s) in 0.42s')
    .replace(/thread '([^']*)' \(\d+\) panicked/g, "thread '$1' (N) panicked");

describe('os exemplos de Rust da teoria', () => {
  it('existem — a lista vazia aprovaria tudo sem conferir nada', () => {
    expect(deRust.length).toBeGreaterThanOrEqual(20);
    const semExemplo = TOPICOS_DE_RUST.filter(t => !t.exemplo);
    expect(deRust.length + semExemplo.length).toBe(TOPICOS_DE_RUST.length);
  });

  it.each(deRust.map(t => [t.id, t] as const))('%s: o terminal é o que a lição mostra', (_, t) => {
    expect(terminalDoExemploRust(t.exemplo!, { entrada: t.exemploEntrada, passos: t.exemploPedidos })).toBe(t.exemploSaida);
  });

  /* Os exemplos de erro existem para mostrar que nada rodou; os de pânico, que rodou e caiu. */
  it('os exemplos mostram o que prometem', () => {
    const saida = (id: string) => deRust.find(x => x.id === id)!.exemploSaida!;
    for (const id of ['imutavel', 'posse', 'generico', 'verificador', 'tempo-de-vida']) {
      expect(saida(id), id).toContain('error[E');
      expect(saida(id), id).not.toContain('Running');
    }
    expect(saida('posse')).toContain('value moved here');
    expect(saida('verificador')).toContain('immutable borrow later used here');
    expect(saida('tempo-de-vida')).toContain('does not live long enough');
    expect(saida('unwrap')).toContain("called `Option::unwrap()` on a `None` value");
    expect(saida('unwrap-no-result')).toContain('called `Result::unwrap()` on an `Err` value');
    expect(saida('cargo-check')).toContain('    Checking cantina');
    expect(saida('cargo-check')).not.toContain('Running');
    /* O Drop: o do bloco sai antes do "fim do main", e na ordem inversa da criação. */
    const drop = saida('drop').split('\n');
    expect(drop.indexOf('liberado: suco')).toBeLessThan(drop.indexOf('liberado: coxinha'));
    expect(drop.indexOf('liberado: coxinha')).toBeLessThan(drop.indexOf('fim do main'));
    /* A segunda execução não recompila: o cargo só repete o que já sabe. */
    expect(saida('args').match(/Compiling/g)).toHaveLength(1);
  });
});

/** Os comandos rodados num pacote de verdade chamado cantina, com a saída e o erro juntos, como no terminal. */
function rodarNoCargo(codigo: string, passos: string[], entrada: string): string[] {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'rustex-')));
  const projeto = join(d, PACOTE_DO_EXEMPLO_RUST);
  try {
    for (const [nome, fonte] of Object.entries(pastaDoExemploRust(codigo))) {
      mkdirSync(join(projeto, dirname(nome)), { recursive: true });
      writeFileSync(join(projeto, nome), fonte);
    }
    const env = { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8', CARGO_TERM_COLOR: 'never', CARGO_TERM_PROGRESS_WHEN: 'never', RUST_BACKTRACE: '0' };
    delete (env as Record<string, string | undefined>).RUSTFLAGS;
    const textos: string[] = [];
    for (const passo of passos) {
      const offline = passo.replace(/^cargo (\w+)/, 'cargo $1 --offline');
      const r = spawnSync('bash', ['-c', `${offline} 2>&1`], { cwd: projeto, env, input: entrada, encoding: 'utf8', timeout: 180000 });
      textos.push(`$ ${passo}\n${normalizar(r.stdout ?? '', projeto).replace(/\n+$/, '')}`);
      if (/could not compile/.test(r.stdout ?? '')) break;
    }
    return textos;
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}

describe.runIf(rustDisponivel())('os exemplos de Rust no cargo de verdade', () => {
  it.each(deRust.map(t => [t.id, t] as const))('%s', (_, t) => {
    const entrada = (t.exemploEntrada ?? []).map(l => `${l}\n`).join('');
    const real = rodarNoCargo(t.exemplo!, passosDe(t), entrada).join('\n');
    expect(normalizar(t.exemploSaida!)).toBe(real);
  }, 300000);
});
