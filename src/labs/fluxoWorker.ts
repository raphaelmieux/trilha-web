/// <reference lib="webworker" />

/**
 * O fluxo de dados da CC-BE006 em Python roda aqui, fora da thread da página.
 *
 * Cada comando — `python fluxo.py`, `python -m unittest` — é uma execução do
 * zero sobre a pasta que a página manda, pelo `fluxoDePython.ts`, e por isso
 * este worker pode ser encerrado à vontade: o laço que não termina se
 * resolve encerrando ele, como no worker do Python das veredas anteriores.
 * Os pacotes — o pandas — vêm quando os `import` do projeto os pedem, do
 * nosso domínio, como no caderno da CC-BE004.
 */

import { rodarFluxoPython, type ExecucaoDoFluxo, type ResultadoDoFluxo, type PythonDoFluxo } from './fluxoDePython';

interface Pyodide extends PythonDoFluxo {
  loadPackagesFromImports: (codigo: string, opcoes?: { messageCallback?: (m: string) => void }) => Promise<unknown>;
}

export type PedidoAoFluxo = { tipo: 'rodar'; execucao: ExecucaoDoFluxo };

export type RespostaDoFluxo =
  /* Os pacotes chegaram e o programa começou: o prazo conta daqui. */
  | { tipo: 'executando' }
  | { tipo: 'resultado'; resultado: ResultadoDoFluxo }
  | { tipo: 'falha'; mensagem: string };

let pyodide: Pyodide | null = null;

async function carregar(): Promise<Pyodide> {
  if (pyodide) return pyodide;
  const base = import.meta.env.BASE_URL;
  const modulo = await import(/* @vite-ignore */ `${base}pyodide/pyodide.mjs`);
  pyodide = await modulo.loadPyodide({ indexURL: `${base}pyodide/` }) as Pyodide;
  return pyodide;
}

self.addEventListener('message', async (ev: MessageEvent<PedidoAoFluxo>) => {
  try {
    const py = await carregar();
    const fontes = Object.entries(ev.data.execucao.arquivos).filter(([n]) => n.endsWith('.py')).map(([, t]) => t).join('\n');
    /* Um import errado não acha pacote nenhum, e isso não é falha do worker: é o ModuleNotFoundError que o terminal mostra. */
    try { await py.loadPackagesFromImports(fontes, { messageCallback: () => {} }); } catch { /* o programa diz */ }
    self.postMessage({ tipo: 'executando' } satisfies RespostaDoFluxo);
    self.postMessage({ tipo: 'resultado', resultado: rodarFluxoPython(py, ev.data.execucao) } satisfies RespostaDoFluxo);
  } catch (e) {
    self.postMessage({ tipo: 'falha', mensagem: `O Python não pôde ser carregado: ${String((e as Error)?.message ?? e)}` } satisfies RespostaDoFluxo);
  }
});
