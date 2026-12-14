import { iniciarNode, type ProcessoNode } from './nodeSimulado';
import type { MotorSqlJs } from './sqliteNoNode';
import type { EstadoDoServidor, ServidorDaTela } from './servidorRuntime';
import { executarTestesNode } from './rodarTestesNoNode';

/**
 * O servidor da tela sem worker, para as travas que clicam.
 *
 * O jsdom não sobe worker de módulo, e a trava precisa do mesmo processo que
 * a tela usaria: o motor é o mesmo `iniciarNode`, só que na mesma thread —
 * sem o prazo, porque nenhuma solução de referência trava.
 */
export function servidorNaMesmaThread(sqlite?: MotorSqlJs): ServidorDaTela {
  let p: ProcessoNode | null = null;
  const estado = (): EstadoDoServidor => {
    const r = p!.resultado();
    return { saida: r.saida, erro: r.erro, semFim: r.semFim, pasta: r.pasta, bancos: r.bancos, portas: r.portas, rotas: r.rotas, vivo: p!.vivo() };
  };
  return {
    async iniciar(pasta, principal, opcoes) {
      p = await iniciarNode(pasta, principal, { ...opcoes, sqlite });
      return estado();
    },
    async pedir(pedido) {
      if (!p) return { saida: '', erro: null, semFim: false, pasta: {}, bancos: {}, portas: [], rotas: [], vivo: false, resposta: { falha: 'recusado', mensagem: `connect ECONNREFUSED 127.0.0.1:${pedido.porta}` } };
      const resposta = await p.pedir(pedido);
      return { ...estado(), resposta };
    },
    async parar() {
      if (!p) return null;
      p.parar();
      return { ...estado(), vivo: false, portas: [] };
    },
    encerrar() { p?.parar(); },
    testar(pasta, opcoes) { return executarTestesNode(pasta, { ...opcoes, sqlite }); },
  };
}
