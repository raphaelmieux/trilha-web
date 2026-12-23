/// <reference lib="webworker" />

/**
 * O mundo da CC-IE003 roda aqui, fora da thread da página: o computador de
 * casa, o servidor, o Python dos contêineres e o SQLite do Postgres. É o
 * arranjo do worker da CC-IE002, pelo motivo escrito lá — o motor é
 * síncrono, e um `docker compose up` na thread da página congelaria a tela.
 */

import { LaboratorioDeImplantacao, type PedidoAImplantacao, type RespostaDaImplantacao } from './laboratorioDeImplantacao';
import { carregarSqlite } from './sqliteNoNavegador';
import type { PythonDoContainer } from './pythonNoContainer';

export type RespostaDoWorkerDeImplantacao = { tipo: 'resposta'; resposta: RespostaDaImplantacao } | { tipo: 'falha'; mensagem: string };

let lab: LaboratorioDeImplantacao | null = null;

async function carregarPython(): Promise<PythonDoContainer> {
  const base = import.meta.env.BASE_URL;
  const modulo = await import(/* @vite-ignore */ `${base}pyodide/pyodide.mjs`);
  return await modulo.loadPyodide({ indexURL: `${base}pyodide/` }) as PythonDoContainer;
}

self.addEventListener('message', async (ev: MessageEvent<PedidoAImplantacao>) => {
  const m = ev.data;
  try {
    let resposta: RespostaDaImplantacao;
    if (m.tipo === 'abrir') {
      const [python, sqlite] = await Promise.all([carregarPython(), carregarSqlite()]);
      lab = new LaboratorioDeImplantacao(m.licao, { python, sqlite });
      resposta = { retrato: lab.retrato() };
    } else if (!lab) throw new Error('o laboratório ainda não abriu');
    else resposta = lab.atender(m);
    self.postMessage({ tipo: 'resposta', resposta } satisfies RespostaDoWorkerDeImplantacao);
  } catch (e) {
    self.postMessage({ tipo: 'falha', mensagem: String((e as Error)?.message ?? e) } satisfies RespostaDoWorkerDeImplantacao);
  }
});
