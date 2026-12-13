/// <reference lib="webworker" />

/**
 * O núcleo do caderno da CC-BE004 mora aqui, fora da thread da página.
 *
 * É outro worker, e não o do Python das veredas anteriores, porque o caderno
 * guarda estado: as variáveis de uma célula valem na seguinte. O worker do
 * Python roda cada programa do zero e pode ser encerrado à vontade; este, se
 * encerrado, leva junto tudo o que a pessoa calculou até ali — e isso só deve
 * acontecer quando ela pediu, ou quando uma célula não termina.
 *
 * O Pyodide e as rodas do pandas e do matplotlib saem de `public/pyodide/`, do
 * nosso domínio: o lock resolve cada roda relativa à pasta dele. Os pacotes
 * vêm quando uma célula os pede, e não antes: quem abre a teoria não baixa
 * dezessete megabytes.
 */

import {
  gravarArquivos, LISTAR_PASTA, NUCLEO_DO_CADERNO, pacotesDaCelula, perguntarAoNucleo, REINICIAR_NUCLEO,
  rodarCelula,
  type ArquivoDoCaderno, type ResultadoDaCelula,
} from './nucleoDoCaderno';

interface Pyodide {
  runPython: (codigo: string) => unknown;
  loadPackage: (nomes: string[], opcoes?: { messageCallback?: (m: string) => void }) => Promise<unknown>;
  loadPackagesFromImports: (codigo: string, opcoes?: { messageCallback?: (m: string) => void }) => Promise<unknown>;
}

export type PedidoAoCaderno =
  | { tipo: 'celula'; codigo: string }
  | { tipo: 'arquivos'; arquivos: Record<string, ArquivoDoCaderno> }
  | { tipo: 'reiniciar' }
  | { tipo: 'pasta' }
  /* As perguntas das tarefas, avaliadas no espaço de nomes de agora. */
  | { tipo: 'perguntar'; perguntas: Record<string, string> };

export type RespostaDoCaderno =
  /* Os pacotes chegaram e a célula começou a rodar: o prazo da célula conta daqui. */
  | { tipo: 'executando' }
  | { tipo: 'celula'; resultado: ResultadoDaCelula }
  | { tipo: 'pasta'; itens: { nome: string; bytes: number }[] }
  | { tipo: 'respostas'; respostas: Record<string, unknown> }
  | { tipo: 'feito' }
  | { tipo: 'falha'; mensagem: string };

let pyodide: Pyodide | null = null;

async function carregar(): Promise<Pyodide> {
  if (pyodide) return pyodide;
  const base = import.meta.env.BASE_URL;
  const modulo = await import(/* @vite-ignore */ `${base}pyodide/pyodide.mjs`);
  const py = await modulo.loadPyodide({ indexURL: `${base}pyodide/` }) as Pyodide;
  py.runPython(NUCLEO_DO_CADERNO);
  pyodide = py;
  return py;
}

const calado = { messageCallback: () => {} };

async function atender(pedido: PedidoAoCaderno): Promise<RespostaDoCaderno> {
  const py = await carregar();
  switch (pedido.tipo) {
    case 'celula': {
      /*
        Um import errado ("import panda") não acha pacote nenhum, e isso não é
        falha do núcleo: é o ModuleNotFoundError que a célula vai mostrar.
      */
      try {
        await py.loadPackagesFromImports(pedido.codigo, calado);
        const extras = pacotesDaCelula(pedido.codigo);
        if (extras.length) await py.loadPackage(extras, calado);
      } catch { /* a célula diz o que faltou */ }
      self.postMessage({ tipo: 'executando' } satisfies RespostaDoCaderno);
      return { tipo: 'celula', resultado: JSON.parse(py.runPython(rodarCelula(pedido.codigo)) as string) };
    }
    case 'arquivos':
      py.runPython(gravarArquivos(pedido.arquivos));
      return { tipo: 'feito' };
    case 'reiniciar':
      py.runPython(REINICIAR_NUCLEO);
      return { tipo: 'feito' };
    case 'pasta':
      return { tipo: 'pasta', itens: JSON.parse(py.runPython(LISTAR_PASTA) as string) };
    case 'perguntar':
      return { tipo: 'respostas', respostas: JSON.parse(py.runPython(perguntarAoNucleo(pedido.perguntas)) as string) };
  }
}

self.addEventListener('message', async (ev: MessageEvent<PedidoAoCaderno>) => {
  try {
    self.postMessage(await atender(ev.data));
  } catch (e) {
    self.postMessage({
      tipo: 'falha',
      mensagem: `O núcleo do caderno não pôde ser carregado: ${String((e as Error)?.message ?? e)}`,
    } satisfies RespostaDoCaderno);
  }
});
