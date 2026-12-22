import { LaboratorioDeDocker, type RespostaDoDocker } from './laboratorioDeDocker';
import type { LicaoDaCcIe002 } from './metasDaCcIe002';
import type { Contexto } from './dockerProcessos';
import type { PedidoAoDocker, RespostaDoWorker } from './dockerWorker';

/**
 * Quem roda o computador da CC-IE002 para a tela: o worker no navegador, e o
 * laboratório na mesma thread nas travas que clicam — o jsdom não sobe
 * worker de módulo. A tela só conhece `MotorDoDocker`.
 */

/** O pedido não voltou: o Python que não carregou, ou o comando que não terminou. */
export interface FalhaDoDocker { falha: string }

export interface MotorDoDocker {
  abrir(licao: LicaoDaCcIe002): Promise<RespostaDoDocker | FalhaDoDocker>;
  digitar(linha: string, entrada: string): Promise<RespostaDoDocker | FalhaDoDocker>;
  interromper(): Promise<RespostaDoDocker | FalhaDoDocker>;
  gravar(nome: string, texto: string): Promise<RespostaDoDocker | FalhaDoDocker>;
  recomecar(): Promise<RespostaDoDocker | FalhaDoDocker>;
  encerrar(): void;
}

/** O prazo de carregar o Python e o SQLite, na primeira vez. */
export const PRAZO_DE_CARGA_DO_DOCKER_MS = 90000;
/** O prazo de um comando: um build com pip cabe folgado, o laço sem fim de um programa, não. */
export const PRAZO_DO_COMANDO_DOCKER_MS = 30000;

export function motorDoDockerNoNavegador(): MotorDoDocker {
  let worker: Worker | null = null;
  let licao: LicaoDaCcIe002 | null = null;
  let fila: Promise<unknown> = Promise.resolve();
  const encerrar = () => { worker?.terminate(); worker = null; };
  const falar = (m: PedidoAoDocker, prazo: number) => new Promise<RespostaDoDocker | FalhaDoDocker>(resolver => {
    worker ??= new Worker(new URL('./dockerWorker.ts', import.meta.url), { type: 'module' });
    const w = worker;
    const relogio = setTimeout(() => {
      w.removeEventListener('message', ouvir);
      encerrar();
      resolver({ falha: m.tipo === 'abrir'
        ? 'O computador demorou demais para carregar. Confira a conexão e tente de novo.'
        : `O comando passou de ${prazo / 1000} segundos e foi interrompido: o computador voltou ao começo da lição.` });
    }, prazo);
    function ouvir(ev: MessageEvent<RespostaDoWorker>) {
      clearTimeout(relogio);
      w.removeEventListener('message', ouvir);
      resolver(ev.data.tipo === 'resposta' ? ev.data.resposta : { falha: ev.data.mensagem });
    }
    w.addEventListener('message', ouvir);
    w.postMessage(m);
  });
  /* Um pedido de cada vez, na ordem: o worker tem um computador só. Depois de um encerramento, o próximo reabre a lição. */
  const enfileirar = (m: PedidoAoDocker, prazo: number) => {
    const p = fila.then(async () => {
      if (!worker && m.tipo !== 'abrir' && licao) await falar({ tipo: 'abrir', licao }, PRAZO_DE_CARGA_DO_DOCKER_MS);
      return falar(m, prazo);
    });
    fila = p.catch(() => undefined);
    return p;
  };
  return {
    encerrar,
    abrir: l => { licao = l; return enfileirar({ tipo: 'abrir', licao: l }, PRAZO_DE_CARGA_DO_DOCKER_MS); },
    digitar: (linha, entrada) => enfileirar({ tipo: 'digitar', linha, entrada, agoraMs: Date.now() }, PRAZO_DO_COMANDO_DOCKER_MS),
    interromper: () => enfileirar({ tipo: 'interromper', agoraMs: Date.now() }, PRAZO_DO_COMANDO_DOCKER_MS),
    gravar: (nome, texto) => enfileirar({ tipo: 'gravar', nome, texto }, PRAZO_DO_COMANDO_DOCKER_MS),
    recomecar: () => enfileirar({ tipo: 'recomecar' }, PRAZO_DO_COMANDO_DOCKER_MS),
  };
}

/** O motor das travas: o laboratório na mesma thread, com o Pyodide e o sql.js de teste. */
export function motorDoDockerNaMesmaThread(motor: Contexto): MotorDoDocker {
  let lab: LaboratorioDeDocker | null = null;
  const com = async (f: (l: LaboratorioDeDocker) => RespostaDoDocker) => (lab ? f(lab) : { falha: 'o laboratório ainda não abriu' });
  return {
    encerrar: () => {},
    abrir: async l => { lab = new LaboratorioDeDocker(l, motor); return { retrato: lab.retrato() }; },
    digitar: (linha, entrada) => com(l => l.digitar(linha, entrada, Date.now())),
    interromper: () => com(l => l.interromper(Date.now())),
    gravar: (nome, texto) => com(l => l.gravar(nome, texto)),
    recomecar: () => com(l => l.recomecar()),
  };
}
