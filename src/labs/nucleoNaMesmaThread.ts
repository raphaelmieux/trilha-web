import type { Nucleo, RespostaDaCelula } from './cadernoRuntime';
import {
  gravarArquivos, LISTAR_PASTA, NUCLEO_DO_CADERNO, perguntarAoNucleo, REINICIAR_NUCLEO, rodarCelula,
  type ArquivoDoCaderno,
} from './nucleoDoCaderno';
import type { PyodideDaAnalise } from './pyodideDeTeste';

/**
 * O núcleo do caderno num Pyodide da mesma thread, para as travas que clicam.
 *
 * O jsdom não sobe worker de módulo. Isto atende a mesma interface que
 * `NucleoNoWorker`, com o mesmo código Python, e a tela não sabe a diferença:
 * o que se confere é o que ela faz com a resposta. Só as travas importam isto.
 */
export class NucleoNaMesmaThread implements Nucleo {
  constructor(private py: PyodideDaAnalise) {
    py.runPython(NUCLEO_DO_CADERNO);
    py.runPython(REINICIAR_NUCLEO);
  }

  async rodar(codigo: string): Promise<RespostaDaCelula> {
    return { ok: true, resultado: JSON.parse(this.py.runPython(rodarCelula(codigo)) as string) };
  }

  async reiniciar() { this.py.runPython(REINICIAR_NUCLEO); }

  async gravar(arquivos: Record<string, ArquivoDoCaderno>) { this.py.runPython(gravarArquivos(arquivos)); }

  async pasta() { return JSON.parse(this.py.runPython(LISTAR_PASTA) as string); }

  async perguntar(perguntas: Record<string, string>) {
    return JSON.parse(this.py.runPython(perguntarAoNucleo(perguntas)) as string);
  }

  encerrar() { /* o Pyodide é das travas, e sobrevive à tela */ }
}
