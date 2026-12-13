import { createRequire } from 'node:module';

/**
 * O Python das travas, carregado do mesmo pacote que o navegador serve.
 *
 * Só as travas importam isto — o worker carrega de `public/pyodide/`. Quem
 * roda aqui é o mesmo CPython, então o que passa aqui passa lá.
 */
export interface PyodideDeTeste {
  runPython: (codigo: string) => unknown;
  setStdin: (o: { stdin: () => string }) => void;
  setStdout: (o: { batched: (t: string) => void }) => void;
  setStderr: (o: { batched: (t: string) => void }) => void;
}

export async function carregarPyodide(): Promise<PyodideDeTeste> {
  const require = createRequire(import.meta.url);
  const dir = require.resolve('pyodide/package.json').replace(/package\.json$/, '');
  const { loadPyodide } = await import(/* @vite-ignore */ `${dir}pyodide.mjs`);
  return await loadPyodide({ indexURL: dir }) as PyodideDeTeste;
}

export interface PyodideDaAnalise extends PyodideDeTeste {
  loadPackage: (nomes: string[], opcoes?: { messageCallback?: (m: string) => void }) => Promise<unknown>;
}

/**
 * O Python da CC-BE004, com o pandas e o matplotlib de verdade.
 *
 * As rodas saem do mesmo cache da build (`.cache/pyodide-pacotes/`), baixadas
 * por `scripts/pacotesDoPyodide.mjs` e conferidas pelo sha256 do lock. Com o
 * cache cheio, o Pyodide não busca nada fora: ele procura cada roda em
 * `packageCacheDir` antes de pensar no CDN.
 */
export async function carregarPyodideDaAnalise(): Promise<PyodideDaAnalise> {
  const require = createRequire(import.meta.url);
  const dir = require.resolve('pyodide/package.json').replace(/package\.json$/, '');
  const raiz = require.resolve('../../package.json').replace(/package\.json$/, '');
  const cache = `${raiz}.cache/pyodide-pacotes`;
  const { garantirPacotes } = await import('../../scripts/pacotesDoPyodide.mjs');
  await garantirPacotes(dir, cache);
  const { loadPyodide } = await import(/* @vite-ignore */ `${dir}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: dir, packageCacheDir: cache }) as PyodideDaAnalise;
  await py.loadPackage(['pandas', 'matplotlib'], { messageCallback: () => {} });
  return py;
}
