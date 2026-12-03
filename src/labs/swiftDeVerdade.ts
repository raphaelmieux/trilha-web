import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Os mesmos programas no Swift de verdade, para as travas compararem.
 *
 * Só existe para os testes, como o `kotlinDeVerdade.ts`. O `ci.yml` instala o
 * Swift 6.0.3 oficial e liga `EXIGE_SWIFT`; com a variável ligada a
 * conferência é obrigatória, e `swiftDisponivel` reprova quando o `swiftc`
 * não está lá. Fora do CI ela é pulada.
 *
 * Cada programa compila na sua pasta, como `main.swift`, com
 * `swiftc main.swift -o clube` — o mesmo comando que o terminal do
 * laboratório mostra, e por isso o módulo se chama `clube` e o erro fatal sai
 * `clube/main.swift:5: Fatal error: ...`.
 */

const VERSAO = '6.0.3';

export function swiftDisponivel(): boolean {
  const r = spawnSync('swiftc', ['--version'], { encoding: 'utf8', timeout: 60000 });
  const ok = !r.error && `${r.stdout}${r.stderr}`.includes(`Swift version ${VERSAO}`);
  if (process.env.EXIGE_SWIFT && !ok) {
    throw new Error(`O Swift ${VERSAO} de verdade precisa estar no CI: é contra ele que o simulador da CC-MB004 é conferido. Veja o passo "Swift" do ci.yml.`);
  }
  return ok && !!process.env.EXIGE_SWIFT;
}

export interface ResultadoDoSwiftDeVerdade {
  /** As linhas `error:` do compilador, só o cabeçalho de cada uma. */
  erros: string[];
  saida: string;
  /** A linha do erro fatal, se o programa caiu rodando. */
  fatal: string | null;
}

/** Compila e roda cada programa: a pasta é o mapa de arquivos, com `main.swift`. */
export function rodarNoSwift(programas: { arquivos: Record<string, string>; entrada?: string[] }[]): ResultadoDoSwiftDeVerdade[] {
  const raiz = mkdtempSync(join(tmpdir(), 'swift-de-verdade-'));
  try {
    return programas.map((p, i) => {
      const dir = join(raiz, `c${i}`);
      mkdirSync(dir);
      for (const [nome, fonte] of Object.entries(p.arquivos)) writeFileSync(join(dir, nome), fonte);
      const nomes = Object.keys(p.arquivos).filter(n => n.endsWith('.swift')).sort((a, b) => (a === 'main.swift' ? -1 : b === 'main.swift' ? 1 : a.localeCompare(b)));
      const c = spawnSync('swiftc', [...nomes, '-o', 'clube'], { cwd: dir, encoding: 'utf8', timeout: 180000 });
      const erros = `${c.stdout}${c.stderr}`.split('\n').filter(l => /\.swift:\d+:\d+: error: /.test(l)).map(l => l.slice(l.search(/[^ /]+\.swift:\d+:\d+: error: /)));
      if (c.status !== 0) return { erros: erros.length ? erros : [`(o swiftc falhou sem linha de erro: ${JSON.stringify(`${c.stdout}${c.stderr}`.slice(0, 900))})`], saida: '', fatal: null };
      /* Num terminal a saída vai linha a linha; num pipe, ela espera o buffer
         encher — e o programa que cai leva junto o que já tinha escrito. O
         laboratório imita o terminal, então o stdbuf põe a saída por linha. */
      const r = spawnSync('stdbuf', ['-oL', './clube'], { cwd: dir, encoding: 'utf8', input: (p.entrada ?? []).join('\n') + ((p.entrada ?? []).length ? '\n' : ''), timeout: 60000, env: { ...process.env, SWIFT_BACKTRACE: 'enable=no' } });
      const fatal = `${r.stderr}`.split('\n').find(l => /Fatal error|Precondition failed|Assertion failed/.test(l)) ?? null;
      return { erros: [], saida: r.stdout, fatal };
    });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}
