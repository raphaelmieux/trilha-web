import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

/**
 * Os mesmos projetos com o SwiftUI de verdade, para as travas compararem.
 *
 * O SwiftUI da plataforma está escrito à mão em `bibliotecasSwiftUI.ts`, e
 * uma biblioteca escrita à mão erra calada: um modificador que o SwiftUI não
 * tem, um rótulo de argumento trocado, um inicializador que lá exige
 * `Identifiable` e aqui não. Por isso o CI confere cada solução de
 * referência, cada modelo de laboratório e cada exemplo da teoria com o
 * compilador do Xcode e o SDK do iOS — e confere que o que o simulador recusa
 * o Xcode também recusa, com a mesma mensagem.
 *
 * O SDK do iOS só existe no Mac, e por isso a conferência mora num job de
 * macOS no `ci.yml`, que liga `EXIGE_SWIFTUI`. Fora dele ela é pulada; com a
 * variável ligada, ela é obrigatória.
 *
 * É `-typecheck`, e não um build: o que se confere é o que o compilador
 * aceita, e é aí que a biblioteca escrita à mão pode divergir. Montar o app
 * pediria assinatura e um simulador ligado, e não acrescentaria conferência
 * nenhuma.
 */

const ALVO = 'arm64-apple-ios17.0-simulator';

export function swiftuiDisponivel(): boolean {
  const r = spawnSync('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path'], { encoding: 'utf8', timeout: 120000 });
  const ok = !r.error && r.status === 0 && !!r.stdout.trim();
  if (process.env.EXIGE_SWIFTUI && !ok) {
    throw new Error('O Xcode com o SDK do iOS precisa estar no CI: é contra ele que o SwiftUI da CC-MB004 é conferido. Veja o job "swiftui" do ci.yml.');
  }
  return ok && !!process.env.EXIGE_SWIFTUI;
}

/** O primeiro erro de cada projeto, com o caminho reduzido ao nome do arquivo, ou `null` se compilou. */
export function conferirNoXcode(projetos: Record<string, string>[]): (string | null)[] {
  const sdk = spawnSync('xcrun', ['--sdk', 'iphonesimulator', '--show-sdk-path'], { encoding: 'utf8' }).stdout.trim();
  const raiz = mkdtempSync(join(tmpdir(), 'swiftui-de-verdade-'));
  try {
    return projetos.map((arquivos, i) => {
      const dir = join(raiz, `p${i}`);
      const nomes = Object.keys(arquivos).filter(n => n.endsWith('.swift'));
      for (const nome of Object.keys(arquivos)) {
        mkdirSync(dirname(join(dir, nome)), { recursive: true });
        writeFileSync(join(dir, nome), arquivos[nome]);
      }
      const r = spawnSync('xcrun', ['--sdk', 'iphonesimulator', 'swiftc', '-typecheck', '-parse-as-library', '-sdk', sdk, '-target', ALVO, ...nomes],
        { cwd: dir, encoding: 'utf8', timeout: 300000 });
      if (r.status === 0) return null;
      const linha = `${r.stdout}${r.stderr}`.split('\n').find(l => /\.swift:\d+:\d+: error: /.test(l));
      return linha ? linha.slice(linha.search(/[^ /]+\.swift:\d+:\d+: error: /)) : `(o swiftc falhou sem linha de erro: ${JSON.stringify(`${r.stdout}${r.stderr}`.slice(0, 900))})`;
    });
  } finally {
    rmSync(raiz, { recursive: true, force: true });
  }
}
