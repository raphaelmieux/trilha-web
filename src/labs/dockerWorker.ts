/// <reference lib="webworker" />

/**
 * O computador da CC-IE002 roda aqui, fora da thread da página: o bash, o
 * daemon, o Python dos contêineres e o SQLite do Postgres.
 *
 * Ao contrário do worker do Python das veredas anteriores, este guarda
 * estado — os contêineres de pé, os volumes, o servidor que ficou ouvindo —,
 * então não se encerra a cada comando. O laço que não termina dentro de um
 * contêiner para pelo limite de passos do bash; o Python que não termina, o
 * runtime encerra pelo prazo, e o computador volta ao começo da lição.
 */

import { LaboratorioDeDocker, type RespostaDoDocker } from './laboratorioDeDocker';
import type { LicaoDaCcIe002 } from './metasDaCcIe002';
import { carregarSqlite } from './sqliteNoNavegador';
import type { PythonDoContainer } from './pythonNoContainer';

export type PedidoAoDocker =
  | { tipo: 'abrir'; licao: LicaoDaCcIe002 }
  | { tipo: 'digitar'; linha: string; entrada: string; agoraMs: number }
  | { tipo: 'interromper'; agoraMs: number }
  | { tipo: 'gravar'; nome: string; texto: string }
  | { tipo: 'recomecar' };

export type RespostaDoWorker = { tipo: 'resposta'; resposta: RespostaDoDocker } | { tipo: 'falha'; mensagem: string };

let lab: LaboratorioDeDocker | null = null;

async function carregarPython(): Promise<PythonDoContainer> {
  const base = import.meta.env.BASE_URL;
  const modulo = await import(/* @vite-ignore */ `${base}pyodide/pyodide.mjs`);
  return await modulo.loadPyodide({ indexURL: `${base}pyodide/` }) as PythonDoContainer;
}

self.addEventListener('message', async (ev: MessageEvent<PedidoAoDocker>) => {
  const m = ev.data;
  try {
    let resposta: RespostaDoDocker;
    if (m.tipo === 'abrir') {
      const [python, sqlite] = await Promise.all([carregarPython(), carregarSqlite()]);
      lab = new LaboratorioDeDocker(m.licao, { python, sqlite });
      resposta = { retrato: lab.retrato() };
    } else if (!lab) throw new Error('o laboratório ainda não abriu');
    else if (m.tipo === 'digitar') resposta = lab.digitar(m.linha, m.entrada, m.agoraMs);
    else if (m.tipo === 'interromper') resposta = lab.interromper(m.agoraMs);
    else if (m.tipo === 'gravar') resposta = lab.gravar(m.nome, m.texto);
    else resposta = lab.recomecar();
    self.postMessage({ tipo: 'resposta', resposta } satisfies RespostaDoWorker);
  } catch (e) {
    self.postMessage({ tipo: 'falha', mensagem: String((e as Error)?.message ?? e) } satisfies RespostaDoWorker);
  }
});
