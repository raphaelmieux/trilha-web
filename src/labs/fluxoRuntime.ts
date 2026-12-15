import { rodarFluxoPython, type ExecucaoDoFluxo, type PythonDoFluxo, type ResultadoDoFluxo } from './fluxoDePython';
import type { PedidoAoFluxo, RespostaDoFluxo } from './fluxoWorker';

/**
 * Quem roda o fluxo de dados para a tela: o worker no navegador, e o próprio
 * Pyodide de teste nas travas que clicam — o jsdom não sobe worker de
 * módulo. A tela só conhece `MotorDoFluxo`.
 */

/** O fluxo não terminou: o laço sem fim, ou o Python que não carregou. */
export interface LimiteDoFluxo { limite: string }

export interface MotorDoFluxo {
  rodar(e: ExecucaoDoFluxo): Promise<ResultadoDoFluxo | LimiteDoFluxo>;
  encerrar(): void;
}

/** O prazo de um comando, contado depois de os pacotes chegarem. */
export const PRAZO_DO_FLUXO_MS = 20000;
/** O prazo de carregar o Python e o pandas, na primeira vez. */
export const PRAZO_DE_CARGA_DO_FLUXO_MS = 90000;

export function motorNoNavegador(): MotorDoFluxo {
  let worker: Worker | null = null;
  let ocupado = false;
  const novo = () => new Worker(new URL('./fluxoWorker.ts', import.meta.url), { type: 'module' });
  const encerrar = () => { worker?.terminate(); worker = null; };
  return {
    encerrar,
    rodar: e => new Promise(resolver => {
      if (ocupado) { resolver({ limite: 'Já há um comando rodando.' }); return; }
      ocupado = true;
      worker ??= novo();
      const w = worker;
      let prazo = setTimeout(() => terminar({ limite: 'O Python demorou demais para carregar. Confira a conexão e tente de novo.' }), PRAZO_DE_CARGA_DO_FLUXO_MS);
      function terminar(r: ResultadoDoFluxo | LimiteDoFluxo) {
        clearTimeout(prazo);
        w.removeEventListener('message', ouvir);
        ocupado = false;
        if ('limite' in r) encerrar();
        resolver(r);
      }
      function ouvir(ev: MessageEvent<RespostaDoFluxo>) {
        const m = ev.data;
        if (m.tipo === 'executando') {
          clearTimeout(prazo);
          prazo = setTimeout(() => terminar({ limite: `O programa passou de ${PRAZO_DO_FLUXO_MS / 1000} segundos e foi interrompido: procure um laço que nunca termina.` }), PRAZO_DO_FLUXO_MS);
        } else if (m.tipo === 'resultado') terminar(m.resultado);
        else terminar({ limite: m.mensagem });
      }
      w.addEventListener('message', ouvir);
      w.postMessage({ tipo: 'rodar', execucao: e } satisfies PedidoAoFluxo);
    }),
  };
}

/** O motor das travas: o Pyodide de teste, na mesma thread. */
export function motorNaMesmaThread(py: PythonDoFluxo): MotorDoFluxo {
  return { encerrar: () => {}, rodar: async e => rodarFluxoPython(py, e) };
}
