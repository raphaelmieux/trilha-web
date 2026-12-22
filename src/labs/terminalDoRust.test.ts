import { describe, it, expect } from 'vitest';
import { estadoInicialRust, interpretarRust, type ContextoDoTerminalRust, type AcaoDoRust } from './terminalDoRust';

/**
 * O terminal do cargo escreve o que o cargo 1.97.0 escreveu nestas mesmas
 * sequências, rodadas numa pasta /home/desbravador/clube: o build que repete
 * os avisos sem compilar, o run que não acrescenta nada quando o programa sai
 * com outro código, e o executável velho.
 */

type Sessao = { ctx: ContextoDoTerminalRust; ultimo?: AcaoDoRust };

function sessao(arquivos: Record<string, string>): Sessao {
  return { ctx: { arquivos, estado: estadoInicialRust() } };
}

function rodar(s: Sessao, linha: string): string {
  const r = interpretarRust(linha, s.ctx);
  s.ctx = { ...s.ctx, estado: r.estado, arquivos: r.arquivos ?? s.ctx.arquivos };
  s.ultimo = r;
  return r.terminal.map(t => t.t).join('');
}

const COMPILING = '   Compiling clube v0.1.0 (/home/desbravador/clube)\n';
const FINISHED = '    Finished `dev` profile [unoptimized + debuginfo] target(s) in 0.42s\n';
const AVISO_X = [
  'warning: unused variable: `x`',
  ' --> src/main.rs:2:9',
  '  |',
  '2 |     let x = 5;',
  '  |         ^ help: if this is intentional, prefix it with an underscore: `_x`',
  '  |',
  '  = note: `#[warn(unused_variables)]` (part of `#[warn(unused)]`) on by default',
  '',
  'warning: `clube` (bin "clube") generated 1 warning (run `cargo fix --bin "clube" -p clube` to apply 1 suggestion)',
  '',
].join('\n');

describe('o terminal do cargo', () => {
  it('sem Cargo.toml o cargo não acha o pacote, e o cargo init guarda o main.rs que já existe', () => {
    const s = sessao({ 'src/main.rs': 'fn main() {\n    println!("meu");\n}\n' });
    expect(rodar(s, 'cargo build')).toBe('error: could not find `Cargo.toml` in `/home/desbravador/clube` or any parent directory\n');
    expect(s.ultimo!.codigo).toBe(101);
    expect(rodar(s, 'cargo init')).toBe('    Creating binary (application) package\nnote: see more `Cargo.toml` keys and their definitions at https://doc.rust-lang.org/cargo/reference/manifest.html\n');
    expect(s.ctx.arquivos['Cargo.toml']).toContain('name = "clube"');
    expect(s.ctx.arquivos['src/main.rs']).toContain('meu');
    expect(rodar(s, 'cargo init')).toBe('    Creating binary (application) package\nerror: `cargo init` cannot be run on existing Cargo packages\nhelp: use `cargo new` to create a package in a new subdirectory\n');
    expect(s.ultimo!.codigo).toBe(101);
  });

  it('compila uma vez, e sem mudança só repete o Finished', () => {
    const s = sessao({});
    rodar(s, 'cargo init');
    expect(rodar(s, 'cargo run')).toBe(`${COMPILING}${FINISHED}     Running \`target/debug/clube\`\nHello, world!\n`);
    expect(rodar(s, 'cargo run')).toBe(`${FINISHED}     Running \`target/debug/clube\`\nHello, world!\n`);
    expect(s.ultimo!.execucao!.recompilou).toBe(false);
    expect(rodar(s, 'cargo build')).toBe(FINISHED);
  });

  it('o build sem mudança repete os avisos, e o run não acrescenta nada ao código de saída', () => {
    const s = sessao({});
    rodar(s, 'cargo init');
    s.ctx.arquivos = { ...s.ctx.arquivos, 'src/main.rs': 'fn main() {\n    let x = 5;\n    println!("oi");\n    std::process::exit(3);\n}\n' };
    expect(rodar(s, 'cargo build')).toBe(`${COMPILING}${AVISO_X}${FINISHED}`);
    expect(rodar(s, 'cargo build')).toBe(`${AVISO_X}${FINISHED}`);
    expect(rodar(s, 'cargo run')).toBe(`${AVISO_X}${FINISHED}     Running \`target/debug/clube\`\noi\n`);
    expect(s.ultimo!.codigo).toBe(3);
    expect(rodar(s, 'cargo check')).toBe(`    Checking clube v0.1.0 (/home/desbravador/clube)\n${AVISO_X}${FINISHED}`);
    expect(rodar(s, 'cargo run -- a b')).toContain('     Running `target/debug/clube a b`\noi\n');
  });

  it('o erro de compilação compila de novo na próxima vez, e o executável velho continua lá', () => {
    const s = sessao({});
    rodar(s, 'cargo init');
    rodar(s, 'cargo build');
    s.ctx.arquivos = { ...s.ctx.arquivos, 'src/main.rs': 'fn main() {\n    let x: i32 = "a";\n}\n' };
    const erro = [
      'error[E0308]: mismatched types',
      ' --> src/main.rs:2:18',
      '  |',
      '2 |     let x: i32 = "a";',
      '  |            ---   ^^^ expected `i32`, found `&str`',
      '  |            |',
      '  |            expected due to this',
      '',
      'For more information about this error, try `rustc --explain E0308`.',
      'error: could not compile `clube` (bin "clube") due to 1 previous error',
      '',
    ].join('\n');
    expect(rodar(s, 'cargo run')).toBe(COMPILING + erro);
    expect(s.ultimo!.codigo).toBe(101);
    expect(s.ultimo!.execucao!.erros).toEqual(['E0308']);
    expect(rodar(s, 'cargo run')).toBe(COMPILING + erro);
    expect(rodar(s, './target/debug/clube')).toBe('Hello, world!\n');
    expect(s.ultimo!.execucao!.rodou).not.toBe(s.ultimo!.execucao!.fontes);
  });

  it('o pânico sai com 101, e o executável que nunca foi gerado não existe', () => {
    const s = sessao({});
    expect(rodar(s, './target/debug/clube')).toBe('bash: ./target/debug/clube: No such file or directory\n');
    rodar(s, 'cargo init');
    s.ctx.arquivos = { ...s.ctx.arquivos, 'src/main.rs': 'fn main() {\n    let v: Vec<i32> = Vec::new();\n    println!("{}", v[0]);\n}\n' };
    const t = rodar(s, 'cargo run');
    expect(t).toContain("panicked at src/main.rs:3:21:\nindex out of bounds: the len is 0 but the index is 0\n");
    expect(s.ultimo!.codigo).toBe(101);
    expect(s.ultimo!.execucao!.erroDoPrograma).toContain('panicked');
  });

  it('ls mostra o target depois do build, e o cargo new é explicado', () => {
    const s = sessao({});
    rodar(s, 'cargo init');
    expect(rodar(s, 'ls')).toBe('Cargo.toml  src\n');
    rodar(s, 'cargo build');
    expect(rodar(s, 'ls')).toBe('Cargo.toml  src  target\n');
    expect(rodar(s, 'ls target/debug')).toBe('clube\n');
    expect(rodar(s, 'cargo new outro')).toContain('[simulador]');
  });

  it('o pacote dá o nome do executável, e o valgrind roda o que o build deixou', () => {
    const toml = '[package]\nname = "busca"\nversion = "0.1.0"\nedition = "2024"\n\n[dependencies]\n';
    const s = sessao({ 'Cargo.toml': toml, 'src/main.rs': 'fn main() {\n    let v = vec![1u64, 2, 3];\n    std::mem::forget(v);\n    println!("{}", 3);\n}\n' });
    expect(rodar(s, 'valgrind ./target/debug/busca')).toBe('valgrind: ./target/debug/busca: No such file or directory\n');
    expect(rodar(s, 'cargo build')).toContain('Compiling busca v0.1.0 (/home/desbravador/busca)');
    const t = rodar(s, 'valgrind --leak-check=full ./target/debug/busca');
    expect(t).toContain('==4242== Command: ./target/debug/busca\n');
    expect(t).toContain('24 bytes in 1 blocks are definitely lost in loss record 1 of 2');
    expect(t).toContain('by 0x11D5F8: busca::main (main.rs:2)');
    expect(s.ultimo!.execucao!.heap).toMatchObject({ ferramenta: 'memcheck-full', perdidoDeVez: 24 });
    expect(rodar(s, 'cargo build --release')).toContain('Finished `release` profile');
    const d = rodar(s, 'valgrind --tool=dhat ./target/release/busca');
    expect(d).toContain('DHAT, a dynamic heap analysis tool');
    expect(d).toContain('At t-gmax:');
    expect(s.ultimo!.execucao!.executavel).toBe('target/release/busca');
    expect(rodar(s, 'valgrind --tool=massif ./target/release/busca')).toContain('[simulador]');
  });
});
