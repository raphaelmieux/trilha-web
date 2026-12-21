import { ExecutorGo, PanicoGo, ForaDoSimuladorGoExec, type OpcoesDaExecucaoGo, type ResultadoDaExecucaoGo } from './goExecucao';
import { ForaDoSimuladorGo } from './goLexico';
import type { ProgramaGo } from './goSimulado';
import type { Caixa, Valor } from './goValores';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import type { FalhaDoPedido } from './nodeSimulado';
import { NATIVOS_GO } from './goNativos';
import {
  novaResposta, novoPedido, montarResposta, chamarServeHTTP, textoDoPanicoServindo, GOROOT, type AjudantesDaWeb,
} from './goNativosWeb';

/**
 * O processo de um programa Go que sobe um servidor: o `go run` que não
 * volta para o prompt.
 *
 * Ele roda o programa até o `http.ListenAndServe`, e ali para, de pé. Cada
 * pedido do cliente de testes vira uma rotina nova — a mesma que o servidor
 * do Go cria para cada conexão —, que chama o handler e devolve o que ele
 * escreveu. As três saídas erradas são as do Go de verdade:
 *
 * - **o pânico num handler não derruba o servidor**: o `net/http` o recupera,
 *   escreve "http: panic serving" no log, e fecha a conexão sem resposta;
 * - **o `os.Exit` e o `log.Fatal` derrubam**, de dentro de um handler ou não;
 * - **o handler que espera para sempre não responde**, e o servidor continua
 *   atendendo os outros pedidos.
 *
 * O que o Go faz e o simulador não: atender dois pedidos ao mesmo tempo. Um
 * cliente de testes manda um de cada vez, e é assim que eles chegam aqui.
 */

const LIMITE_POR_PEDIDO = 2_000_000;

/** As ferramentas dos nativos, que só `goNativos.ts` monta. */
function ajudantes(): AjudantesDaWeb {
  return NATIVOS_GO.ajudantes;
}

export class ProcessoGo {
  readonly x: ExecutorGo;
  estado: 'ouvindo' | 'fim';
  resultado: ResultadoDaExecucaoGo | null = null;
  private portaDoCliente = 50214;

  constructor(prog: ProgramaGo, op: OpcoesDaExecucaoGo = {}) {
    this.x = new ExecutorGo(prog.anot, prog.pacotes, op);
    let r: ResultadoDaExecucaoGo | 'ouvindo';
    try {
      r = this.x.iniciar();
    } catch (e) {
      if (!(e instanceof ForaDoSimuladorGoExec || e instanceof ForaDoSimuladorGo)) throw e;
      r = this.foraDoSimulador(e.message);
    }
    if (r === 'ouvindo') this.estado = 'ouvindo';
    else { this.estado = 'fim'; this.resultado = r; }
  }

  /** O que o simulador não imita encerra o processo, dizendo o quê, como o executarGo faz. */
  private foraDoSimulador(msg: string): ResultadoDaExecucaoGo {
    const x = this.x;
    x.escrever('erro', `${msg}\n`);
    return { saida: x.saida, erro: x.erro, partes: x.partes, codigo: 2, arquivos: x.arquivos, tempoNs: x.relogio, passos: x.passos, corridas: x.corridas, limite: false, rotinas: x.rotinas.length - 1 };
  }

  /** A porta em que o servidor ouve, ou nada se o programa terminou sem subir um. */
  get porta(): number | null { return this.estado === 'ouvindo' ? this.x.servidor!.porta : null; }

  /** O que o programa escreveu no terminal até agora, na ordem, com a saída e o log misturados como o terminal mostra. */
  get terminal(): string { return this.x.partes.map(p => p.texto).join(''); }

  pedir(p: PedidoHttp): RespostaHttp | FalhaDoPedido {
    if (this.estado !== 'ouvindo' || p.porta !== this.x.servidor!.porta) {
      return { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${p.porta}` };
    }
    const x = this.x;
    const aj = ajudantes();
    const portaDoCliente = this.portaDoCliente++;
    const w = novaResposta(x, aj, p.metodo.toUpperCase());
    const req = novoPedido(x, aj, { metodo: p.metodo.toUpperCase(), caminho: p.caminho || '/', cabecalhos: p.cabecalhos, corpo: p.corpo, porta: p.porta, portaDoCliente });
    const handler = x.servidor!.handler ?? this.muxPadrao();
    let caiu = false;
    const rotina = x.criarRotinaDoRuntime((function* () {
      try {
        yield* chamarServeHTTP(x, handler, w, req as Valor);
      } catch (e) {
        if (!(e instanceof PanicoGo)) throw e;
        caiu = true;
        x.escrever('erro', textoDoPanicoServindo(x, x.textoDoValorDoPanico(e), x.atual.id, x.textoDosQuadros(e.pilha), portaDoCliente));
      }
    })(), { nome: 'net/http.(*Server).Serve', arq: `${GOROOT}/src/net/http/server.go`, lin: 3454 });
    x.pedidoEmCurso = rotina;
    x.renovarLimite(LIMITE_POR_PEDIDO);
    let r: ResultadoDaExecucaoGo | 'ouvindo';
    try {
      r = x.continuar();
    } catch (e) {
      if (!(e instanceof ForaDoSimuladorGoExec || e instanceof ForaDoSimuladorGo)) throw e;
      r = this.foraDoSimulador(e.message);
    }
    x.pedidoEmCurso = null;
    if (r !== 'ouvindo') {
      if (r.limite && x.servidor) {
        rotina.estado = 'fim';
        return { falha: 'sem-resposta', mensagem: 'O servidor não respondeu: o pedido passou do limite de passos do simulador. Procure um laço cuja condição nunca fica falsa.' };
      }
      this.estado = 'fim';
      this.resultado = r;
      return { falha: 'caiu', mensagem: 'socket hang up' };
    }
    if (rotina.estado !== 'fim') return { falha: 'sem-resposta', mensagem: 'O servidor recebeu o pedido e não respondeu: o handler ficou esperando alguma coisa que não chegou.' };
    if (caiu) return { falha: 'caiu', mensagem: 'socket hang up' };
    return montarResposta(aj, x, w.v);
  }

  /** O Ctrl+C: o processo acaba, e a porta fica livre. */
  parar() {
    if (this.estado === 'fim') return;
    this.estado = 'fim';
    this.resultado = {
      saida: this.x.saida, erro: this.x.erro, partes: this.x.partes, codigo: 130, arquivos: this.x.arquivos,
      tempoNs: this.x.relogio, passos: this.x.passos, corridas: this.x.corridas, limite: false, rotinas: this.x.rotinas.length - 1,
    };
  }

  private muxPadrao(): Caixa {
    const c = this.x.celulaDoGlobal('net/http', 'DefaultServeMux');
    return { k: 'caixa', t: { k: 'ptr', el: this.x.tipoDaBiblioteca('net/http', 'ServeMux') }, v: c.v };
  }
}
