import { execFile, execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

/**
 * O Rscript de verdade, para conferir o de `rscript.ts`.
 *
 * O R da CC-BE006 já é o de verdade — é o webR. O que se confere aqui é o que
 * se escreveu em volta dele: o Rscript parando no primeiro erro, o "Execution
 * halted", o `quit(status = n)`, o fim de arquivo no meio de uma expressão e o
 * `download.file` com as mensagens do libcurl. O CI instala o r-base-core do
 * Ubuntu, que é o R 4.3; o webR é o 4.6, e as mensagens destes casos são as
 * mesmas nos dois.
 */

let disponivel: boolean | null = null;

export function rscriptDisponivel(): boolean {
  if (disponivel !== null) return disponivel;
  try {
    execFileSync('Rscript', ['--version'], { stdio: 'ignore', timeout: 30000 });
    disponivel = true;
  } catch {
    disponivel = false;
  }
  if (!disponivel && process.env.EXIGE_RSCRIPT) {
    throw new Error('O Rscript de verdade precisa estar instalado no CI: é contra ele que o Rscript da CC-BE006 é conferido. Veja o passo "R" do ci.yml.');
  }
  return disponivel;
}

export interface ResultadoDoRscriptDeVerdade { saida: string; erro: string; codigo: number }

/** Roda `Rscript a.R` numa pasta nova, com os arquivos dados. */
export async function rodarNoRscript(arquivos: Record<string, string>, programa = 'a.R'): Promise<ResultadoDoRscriptDeVerdade> {
  const pasta = await mkdtemp(join(tmpdir(), 'rscript-'));
  try {
    for (const [nome, texto] of Object.entries(arquivos)) {
      await mkdir(dirname(join(pasta, nome)), { recursive: true });
      await writeFile(join(pasta, nome), texto);
    }
    return await new Promise(resolver => {
      execFile('Rscript', [programa], { cwd: pasta, timeout: 60000, env: { ...process.env, LANG: 'C.UTF-8', LC_ALL: 'C.UTF-8' } }, (erro, stdout, stderr) => {
        const codigo = erro ? (typeof (erro as { code?: unknown }).code === 'number' ? (erro as { code: number }).code : 1) : 0;
        resolver({ saida: String(stdout), erro: String(stderr), codigo });
      });
    });
  } finally {
    await rm(pasta, { recursive: true, force: true });
  }
}
