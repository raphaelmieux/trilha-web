import { cargoBuild } from './rustCompilador';
import { ExecutorRust, ForaDoSimuladorRustExec } from './rustExecucao';

/**
 * O que o quadro ao lado do exemplo de Rust mostra, e como se confere.
 *
 * É o terminal do laboratório da CC-SI004, com a cantina no lugar do clube: o
 * pacote se chama `cantina`, o código é o `src/main.rs`, e o passo é o
 * `cargo run` — ou os que o tópico disser, como `cargo check` ou
 * `cargo run -- pastel 3`. Com erro de compilação, nada roda depois, que é a
 * lição da vereda: o rustc recusa antes de o programa existir.
 *
 * `exemplosDeRust.test.ts` monta isto do simulador e cobra o texto da lição;
 * e roda os mesmos comandos no Rust 1.97.0 de verdade. O número da thread do
 * pânico é da máquina, e a comparação o troca dos dois lados.
 */

export const PACOTE_DO_EXEMPLO_RUST = 'cantina';
export const CARGO_TOML_DO_EXEMPLO = `[package]
name = "cantina"
version = "0.1.0"
edition = "2024"

[dependencies]
`;
export const PASSOS_PADRAO_RUST = ['cargo run'];
/** O número da thread que o pânico escreve no quadro: plausível, e trocado nas duas pontas da comparação. */
const THREAD_DO_EXEMPLO = 4417;

export const pastaDoExemploRust = (codigo: string): Record<string, string> => ({ 'Cargo.toml': CARGO_TOML_DO_EXEMPLO, 'src/main.rs': codigo });

/** Os passos, rodados no simulador; cada um com o que o terminal escreveu. */
export function rodarExemploRust(codigo: string, op: { entrada?: string[]; passos?: string[] } = {}): { passo: string; texto: string; compilou: boolean }[] {
  const pasta = pastaDoExemploRust(codigo);
  const entrada = (op.entrada ?? []).map(l => `${l}\n`).join('');
  const feitos: { passo: string; texto: string; compilou: boolean }[] = [];
  /* O cargo não recompila o que já compilou: a segunda execução só repete os avisos, sem a linha "Compiling". */
  const jaCompilado = new Set<string>();
  for (const passo of op.passos ?? PASSOS_PADRAO_RUST) {
    const m = /^cargo (run|build|check)(?: -- (.*))?$/.exec(passo);
    if (!m) throw new Error(`Passo de exemplo que o quadro não sabe rodar: ${passo}`);
    const [, sub, resto] = m;
    const args = resto ? resto.split(/\s+/) : [];
    const b = cargoBuild(pasta, PACOTE_DO_EXEMPLO_RUST);
    const perfil = sub === 'check' ? 'check' : 'build';
    let texto = sub === 'check' ? b.texto.replace(/^ {3}Compiling /, '    Checking ') : b.texto;
    if (b.ok && jaCompilado.has(perfil)) texto = texto.replace(/^ {3}Compiling [^\n]*\n/, '');
    if (b.ok) jaCompilado.add(perfil);
    if (b.ok && sub === 'run') {
      texto += `     Running \`target/debug/${PACOTE_DO_EXEMPLO_RUST}${args.length ? ` ${args.join(' ')}` : ''}\`\n`;
      try {
        const r = new ExecutorRust(b.compilacao.programa!, b.compilacao.fontes, { entrada, args, idDaThread: THREAD_DO_EXEMPLO }).executar();
        texto += r.partes.map(p => p.texto).join('');
      } catch (e) {
        if (!(e instanceof ForaDoSimuladorRustExec)) throw e;
        texto += `${e.message}\n`;
      }
    }
    feitos.push({ passo, texto: `$ ${passo}\n${texto.replace(/\n+$/, '')}`, compilou: b.ok });
    if (!b.ok) break;
  }
  return feitos;
}

/** O texto do quadro: os comandos, um depois do outro. */
export function terminalDoExemploRust(codigo: string, op: { entrada?: string[]; passos?: string[] } = {}): string {
  return rodarExemploRust(codigo, op).map(f => f.texto).join('\n');
}
