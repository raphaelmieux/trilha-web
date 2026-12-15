import type { FalhaDoPedido, Pasta } from './nodeSimulado';
import type { Bancos } from './sqliteNoNode';
import type { PedidoHttp, RespostaHttp, RotaRegistrada } from './servidorSimulado';
import type { MensagemAoServidor } from './servidorWorker';
import type { ModoDaRede } from './redeExterna';
import type { ResultadoDosTestesNode } from './rodarTestesNoNode';

/**
 * O lado da página do servidor da CC-BE001: sobe o programa num worker,
 * manda os pedidos do cliente de testes, e o derruba quando ele não volta.
 *
 * O prazo existe pelo motivo do `javascriptRuntime`: não há como perguntar a
 * um programa se ele vai parar. Aqui ele vale duas vezes — para subir e para
 * cada pedido —, porque um servidor que sobe bem pode travar numa rota só.
 * Travar não é ficar sem resposta: a rota que esquece o `res.send` deixa o
 * cliente esperando com o servidor vivo, e o `while` sem fim leva o processo
 * junto.
 */

export const PRAZO_DO_SERVIDOR_MS = 5000;
export const PRAZO_DOS_TESTES_MS = 20000;

export interface EstadoDoServidor {
  saida: string;
  erro: string | null;
  semFim: boolean;
  pasta: Pasta;
  bancos: Bancos;
  portas: number[];
  rotas: RotaRegistrada[];
  vivo: boolean;
}

const travou = (o_que: string) =>
  `O servidor não ${o_que} em ${PRAZO_DO_SERVIDOR_MS / 1000} segundos e foi encerrado.\n\n`
  + 'Quase sempre é um laço — "while", ou um "for" — cuja condição nunca fica falsa: '
  + 'confira se algo dentro dele muda a variável que a condição testa.';

/** O servidor como a tela o usa — o worker no navegador, o mesmo processo nas travas. */
export interface OpcoesDeSubir { modulos: Record<string, string>; env: Record<string, string>; bancos: Bancos; rede?: ModoDaRede }

export interface ServidorDaTela {
  iniciar(pasta: Pasta, principal: string, opcoes: OpcoesDeSubir): Promise<EstadoDoServidor>;
  /** O node --test, num processo à parte do servidor de pé. */
  testar(pasta: Pasta, opcoes: Omit<OpcoesDeSubir, 'rede'>): Promise<ResultadoDosTestesNode>;
  pedir(pedido: PedidoHttp): Promise<{ resposta: RespostaHttp | FalhaDoPedido } & EstadoDoServidor>;
  parar(): Promise<EstadoDoServidor | null>;
  encerrar(): void;
}

export class ServidorNoNavegador implements ServidorDaTela {
  private worker: Worker | null = null;
  private ultimo: EstadoDoServidor | null = null;

  /** O Ctrl+C que não espera resposta: o worker some, e a porta junto. */
  encerrar() {
    this.worker?.terminate();
    this.worker = null;
  }

  private conversar<T>(m: MensagemAoServidor, o_que: string, base: EstadoDoServidor): Promise<T & EstadoDoServidor> {
    const worker = this.worker!;
    return new Promise(resolve => {
      const relogio = setTimeout(() => {
        this.encerrar();
        const estado = { ...base, erro: travou(o_que), vivo: false, portas: [], semFim: true };
        this.ultimo = estado;
        resolve({ ...estado, resposta: { falha: 'caiu', mensagem: 'socket hang up' } } as unknown as T & EstadoDoServidor);
      }, PRAZO_DO_SERVIDOR_MS);
      worker.onmessage = (ev: MessageEvent<T & EstadoDoServidor>) => {
        clearTimeout(relogio);
        this.ultimo = ev.data;
        resolve(ev.data);
      };
      worker.onerror = ev => {
        ev.preventDefault();
        clearTimeout(relogio);
        this.encerrar();
        const estado = { ...base, erro: `O programa não pôde ser executado: ${ev.message}`, vivo: false, portas: [] };
        this.ultimo = estado;
        resolve({ ...estado, resposta: { falha: 'caiu', mensagem: 'socket hang up' } } as unknown as T & EstadoDoServidor);
      };
      worker.postMessage(m);
    });
  }

  iniciar(pasta: Pasta, principal: string, opcoes: OpcoesDeSubir) {
    this.encerrar();
    this.worker = new Worker(new URL('./servidorWorker.ts', import.meta.url), { type: 'module' });
    const base: EstadoDoServidor = { saida: '', erro: null, semFim: false, pasta, bancos: opcoes.bancos, portas: [], rotas: [], vivo: false };
    return this.conversar<object>({ tipo: 'iniciar', pasta, principal, ...opcoes }, 'subiu', base);
  }

  async pedir(pedido: PedidoHttp): Promise<{ resposta: RespostaHttp | FalhaDoPedido } & EstadoDoServidor> {
    if (!this.worker || !this.ultimo?.vivo) {
      const estado = this.ultimo ?? { saida: '', erro: null, semFim: false, pasta: {}, bancos: {}, portas: [], rotas: [], vivo: false };
      return { ...estado, resposta: { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${pedido.porta}` } };
    }
    return this.conversar<{ resposta: RespostaHttp | FalhaDoPedido }>({ tipo: 'pedir', pedido }, 'respondeu', this.ultimo);
  }

  /** Um worker só para os testes, com prazo próprio: um teste que não termina não leva a página junto. */
  testar(pasta: Pasta, opcoes: Omit<OpcoesDeSubir, 'rede'>): Promise<ResultadoDosTestesNode> {
    const worker = new Worker(new URL('./servidorWorker.ts', import.meta.url), { type: 'module' });
    return new Promise(resolve => {
      const fim = (resultado: ResultadoDosTestesNode) => { clearTimeout(relogio); worker.terminate(); resolve(resultado); };
      const falhou = (saida: string): ResultadoDosTestesNode => ({
        saida, codigo: 1, contagem: { tests: 0, suites: 0, pass: 0, fail: 0, cancelled: 0, skipped: 0, todo: 0 },
        arquivos: [], testes: [], pasta, bancos: opcoes.bancos,
      });
      const relogio = setTimeout(() => fim(falhou(`Os testes não terminaram em ${PRAZO_DOS_TESTES_MS / 1000} segundos e foram encerrados.\n`)), PRAZO_DOS_TESTES_MS);
      worker.onmessage = (ev: MessageEvent<{ tipo: string; resultado: ResultadoDosTestesNode }>) => { if (ev.data.tipo === 'testado') fim(ev.data.resultado); };
      worker.onerror = ev => { ev.preventDefault(); fim(falhou(`Os testes não puderam rodar: ${ev.message}\n`)); };
      worker.postMessage({ tipo: 'testar', pasta, ...opcoes } satisfies MensagemAoServidor);
    });
  }

  async parar(): Promise<EstadoDoServidor | null> {
    if (!this.worker || !this.ultimo) { this.encerrar(); return this.ultimo; }
    const r = await this.conversar<object>({ tipo: 'parar' }, 'parou', this.ultimo);
    this.encerrar();
    return { ...r, vivo: false, portas: [] };
  }
}
