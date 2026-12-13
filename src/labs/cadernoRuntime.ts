import type { PedidoAoCaderno, RespostaDoCaderno } from './cadernoWorker';
import type { ArquivoDoCaderno, ResultadoDaCelula } from './nucleoDoCaderno';

/**
 * O lado da página do caderno: liga o núcleo, manda as células, e o reinicia
 * quando uma não volta.
 *
 * ── O núcleo é uma interface ─────────────────────────────────────────────
 * A tela fala com `Nucleo`, e não com o worker. No navegador quem atende é
 * `NucleoNoWorker`; nas travas que clicam, o jsdom não sobe worker de módulo,
 * e quem atende é o mesmo núcleo num Pyodide da mesma thread. O que se
 * confere é o que a tela faz com a resposta — e a resposta é a mesma.
 *
 * ── Uma célula que não termina reinicia o núcleo ─────────────────────────
 * É o que o Jupyter chama de reiniciar o kernel. Sem SharedArrayBuffer — que o
 * GitHub Pages não deixa ligar — não há como interromper só a célula: o que se
 * encerra é o worker, e as variáveis vão junto. A tela diz isso com essas
 * palavras, porque quem roda a célula seguinte e recebe NameError precisa
 * saber de onde veio.
 *
 * A pasta da lição volta sozinha: o runtime guarda os arquivos que mandou e os
 * manda de novo ao núcleo novo. O que as células tinham gravado lá some, como
 * some de um computador que perdeu o disco de rascunho.
 */

/** Quanto uma célula pode rodar antes de o núcleo ser reiniciado. */
export const PRAZO_DA_CELULA_MS = 30_000;

/**
 * O que se dá a mais enquanto o Pyodide e os pacotes sobem: o núcleo são uns
 * 12 MB, o pandas e o numpy uns 10, o matplotlib e os dele uns 7.
 */
export const PRAZO_DE_CARGA_MS = 180_000;

export type RespostaDaCelula =
  | { ok: true; resultado: ResultadoDaCelula }
  /* `reiniciado`: o prazo acabou e o núcleo foi encerrado. */
  | { ok: false; mensagem: string; reiniciado: boolean };

export interface Nucleo {
  rodar(codigo: string): Promise<RespostaDaCelula>;
  /** Esquece as variáveis, como o "Reiniciar" do Jupyter; a pasta fica. */
  reiniciar(): Promise<void>;
  /** Grava os arquivos da lição na pasta do caderno. */
  gravar(arquivos: Record<string, ArquivoDoCaderno>): Promise<void>;
  /** O que está na pasta agora. */
  pasta(): Promise<{ nome: string; bytes: number }[]>;
  /** As perguntas das tarefas, respondidas no espaço de nomes de agora. */
  perguntar(perguntas: Record<string, string>): Promise<Record<string, unknown>>;
  /** Encerra o núcleo de vez, quando a tela sai. */
  encerrar(): void;
}

export const avisoDeReinicio = (prazo: number) =>
  `A célula não terminou em ${Math.round(prazo / 1000)} segundos, e o núcleo foi reiniciado. `
  + 'As variáveis das células anteriores se perderam: rode de novo, de cima para baixo, '
  + 'as que preparam os dados. Quase sempre é um laço "while" cuja condição nunca fica falsa.';

export const AVISO_DE_INTERRUPCAO =
  'O núcleo foi interrompido e reiniciado. As variáveis das células anteriores se perderam: '
  + 'rode de novo, de cima para baixo, as que preparam os dados.';

export class NucleoNoWorker implements Nucleo {
  private worker: Worker | null = null;
  private fila: Promise<unknown> = Promise.resolve();
  /** Os arquivos da lição, para um núcleo novo depois de um reinício forçado. */
  private arquivos: Record<string, ArquivoDoCaderno> = {};

  /** Ligado quando o worker acabou de nascer e ainda não recebeu a pasta. */
  private novo = false;

  private ligar(): Worker {
    if (!this.worker) {
      this.worker = new Worker(new URL('./cadernoWorker.ts', import.meta.url), { type: 'module' });
      this.novo = true;
    }
    return this.worker;
  }

  /** Solta quem espera a resposta do pedido em andamento, quando o núcleo é encerrado. */
  private soltar: (() => void) | null = null;

  /*
    Encerrar no meio de uma célula é o "Interromper" do Jupyter: sem
    SharedArrayBuffer não há como parar só a célula, e o worker vai inteiro.
    Quem esperava a resposta é solto na hora, e não no fim do prazo — senão o
    botão de parar levaria três minutos para responder.
  */
  encerrar() {
    this.worker?.terminate();
    this.worker = null;
    const soltar = this.soltar;
    this.soltar = null;
    soltar?.();
  }

  /* Um pedido por vez, em ordem: a célula de baixo espera a de cima, como no Jupyter. */
  private emFila<T>(f: () => Promise<T>): Promise<T> {
    const vez = this.fila.then(f, f);
    this.fila = vez.catch(() => {});
    return vez;
  }

  private pedir(pedido: PedidoAoCaderno): Promise<RespostaDoCaderno & { prazoUsado?: number }> {
    return this.emFila(async () => {
      const worker = this.ligar();
      if (this.novo) {
        this.novo = false;
        /* Um núcleo novo depois de um reinício forçado recebe a pasta da lição
           de volta antes de qualquer outra coisa. */
        if (Object.keys(this.arquivos).length && pedido.tipo !== 'arquivos') {
          const r = await this.enviar(worker, { tipo: 'arquivos', arquivos: this.arquivos });
          if (r.tipo === 'falha') return r;
        }
      }
      return this.enviar(worker, pedido);
    });
  }

  private enviar(worker: Worker, pedido: PedidoAoCaderno): Promise<RespostaDoCaderno & { prazoUsado?: number }> {
    return new Promise(resolve => {
      let prazo = PRAZO_DE_CARGA_MS + PRAZO_DA_CELULA_MS;
      const estourou = () => {
        limpar();
        resolve({ tipo: 'falha', mensagem: 'prazo', prazoUsado: prazo });
      };
      let relogio = setTimeout(estourou, prazo);
      const limpar = () => {
        clearTimeout(relogio);
        worker.removeEventListener('message', aoResponder);
        worker.removeEventListener('error', aoFalhar);
        this.soltar = null;
      };
      this.soltar = () => {
        limpar();
        resolve({ tipo: 'falha', mensagem: 'interrompido' });
      };
      const aoResponder = (ev: MessageEvent<RespostaDoCaderno>) => {
        if (ev.data.tipo === 'executando') {
          /* Os pacotes chegaram: daqui em diante o prazo é só o da célula. */
          clearTimeout(relogio);
          prazo = PRAZO_DA_CELULA_MS;
          relogio = setTimeout(estourou, prazo);
          return;
        }
        limpar();
        resolve(ev.data);
      };
      const aoFalhar = (ev: ErrorEvent) => {
        limpar();
        resolve({ tipo: 'falha', mensagem: ev.message || 'O núcleo do caderno não pôde ser carregado.' });
      };
      worker.addEventListener('message', aoResponder);
      worker.addEventListener('error', aoFalhar);
      worker.postMessage(pedido);
    });
  }

  async rodar(codigo: string): Promise<RespostaDaCelula> {
    const r = await this.pedir({ tipo: 'celula', codigo });
    if (r.tipo === 'celula') return { ok: true, resultado: r.resultado };
    if (r.tipo === 'falha' && r.mensagem === 'prazo') {
      this.encerrar();
      return { ok: false, reiniciado: true, mensagem: avisoDeReinicio(r.prazoUsado ?? PRAZO_DA_CELULA_MS) };
    }
    if (r.tipo === 'falha' && r.mensagem === 'interrompido') {
      return { ok: false, reiniciado: true, mensagem: AVISO_DE_INTERRUPCAO };
    }
    if (r.tipo === 'falha') this.encerrar();
    return { ok: false, reiniciado: false, mensagem: r.tipo === 'falha' ? r.mensagem : 'Resposta inesperada do núcleo.' };
  }

  async reiniciar() {
    await this.pedir({ tipo: 'reiniciar' });
  }

  async gravar(arquivos: Record<string, ArquivoDoCaderno>) {
    this.arquivos = { ...this.arquivos, ...arquivos };
    await this.pedir({ tipo: 'arquivos', arquivos });
  }

  async pasta() {
    const r = await this.pedir({ tipo: 'pasta' });
    return r.tipo === 'pasta' ? r.itens : [];
  }

  async perguntar(perguntas: Record<string, string>) {
    const r = await this.pedir({ tipo: 'perguntar', perguntas });
    return r.tipo === 'respostas' ? r.respostas : {};
  }
}
