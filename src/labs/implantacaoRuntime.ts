import { LaboratorioDeImplantacao, type PedidoAImplantacao, type RespostaDaImplantacao } from './laboratorioDeImplantacao';
import type { LicaoDaCcIe003 } from './metasDaCcIe003';
import type { Contexto } from './dockerProcessos';
import type { RespostaDoWorkerDeImplantacao } from './implantacaoWorker';

/**
 * Quem roda o mundo da CC-IE003 para a tela: o worker no navegador, e o
 * laboratório na mesma thread nas travas que clicam — o jsdom não sobe
 * worker de módulo. A tela só conhece `MotorDaImplantacao`.
 */

export interface FalhaDaImplantacao { falha: string }

export type PedidoDaTela = Exclude<PedidoAImplantacao, { tipo: 'abrir' }>;

export interface MotorDaImplantacao {
  abrir(licao: LicaoDaCcIe003): Promise<RespostaDaImplantacao | FalhaDaImplantacao>;
  pedir(p: PedidoDaTela): Promise<RespostaDaImplantacao | FalhaDaImplantacao>;
  encerrar(): void;
}

/** O prazo de carregar o Python, o SQLite e de refazer o que as lições anteriores deixaram. */
export const PRAZO_DE_CARGA_DA_IMPLANTACAO_MS = 120000;
/** O prazo de um comando: um build com pip cabe folgado. */
export const PRAZO_DO_COMANDO_DA_IMPLANTACAO_MS = 30000;

export function motorDaImplantacaoNoNavegador(): MotorDaImplantacao {
  let worker: Worker | null = null;
  let licao: LicaoDaCcIe003 | null = null;
  let fila: Promise<unknown> = Promise.resolve();
  const encerrar = () => { worker?.terminate(); worker = null; };
  const falar = (m: PedidoAImplantacao, prazo: number) => new Promise<RespostaDaImplantacao | FalhaDaImplantacao>(resolver => {
    worker ??= new Worker(new URL('./implantacaoWorker.ts', import.meta.url), { type: 'module' });
    const w = worker;
    const relogio = setTimeout(() => {
      w.removeEventListener('message', ouvir);
      encerrar();
      resolver({ falha: m.tipo === 'abrir'
        ? 'O laboratório demorou demais para carregar. Confira a conexão e tente de novo.'
        : `O comando passou de ${prazo / 1000} segundos e foi interrompido: o laboratório voltou ao começo da lição.` });
    }, prazo);
    function ouvir(ev: MessageEvent<RespostaDoWorkerDeImplantacao>) {
      clearTimeout(relogio);
      w.removeEventListener('message', ouvir);
      resolver(ev.data.tipo === 'resposta' ? ev.data.resposta : { falha: ev.data.mensagem });
    }
    w.addEventListener('message', ouvir);
    w.postMessage(m);
  });
  /* Um pedido de cada vez, na ordem: o worker tem um mundo só. Depois de um encerramento, o próximo reabre a lição. */
  const enfileirar = (m: PedidoAImplantacao, prazo: number) => {
    const p = fila.then(async () => {
      if (!worker && m.tipo !== 'abrir' && licao) await falar({ tipo: 'abrir', licao }, PRAZO_DE_CARGA_DA_IMPLANTACAO_MS);
      return falar(m, prazo);
    });
    fila = p.catch(() => undefined);
    return p;
  };
  return {
    encerrar,
    abrir: l => { licao = l; return enfileirar({ tipo: 'abrir', licao: l }, PRAZO_DE_CARGA_DA_IMPLANTACAO_MS); },
    pedir: p => enfileirar(p, PRAZO_DO_COMANDO_DA_IMPLANTACAO_MS),
  };
}

/** O motor das travas: o laboratório na mesma thread, com o Pyodide e o sql.js de teste. */
export function motorDaImplantacaoNaMesmaThread(motor: Contexto): MotorDaImplantacao {
  let lab: LaboratorioDeImplantacao | null = null;
  return {
    encerrar: () => {},
    abrir: async l => { lab = new LaboratorioDeImplantacao(l, motor); return { retrato: lab.retrato() }; },
    pedir: async p => (lab ? lab.atender(p) : { falha: 'o laboratório ainda não abriu' }),
  };
}
