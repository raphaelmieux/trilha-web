import type { FalhaDoPedido } from './nodeSimulado';
import type { PedidoHttp, RespostaHttp } from './servidorSimulado';

/**
 * O que o cliente de testes manda e recebe, e o que ele guarda.
 *
 * Mora fora das duas telas que o usam — o servidor de Node da CC-BE001 e o
 * de .NET da CC-BE002 —, porque o cliente é um programa só: duas cópias
 * dariam dois clientes de testes diferentes na mesma plataforma.
 */

export type Resposta = RespostaHttp | FalhaDoPedido;

export const ehResposta = (r: Resposta | undefined): r is RespostaHttp => !!r && !('falha' in r);

export interface PedidoDoCliente {
  pedido: PedidoHttp;
  resposta: Resposta;
  /** De qual subida do servidor veio a resposta. `null` quando não havia servidor. */
  execucao: number | null;
  /** As fontes do servidor que respondeu, como estavam quando ele subiu. */
  fontes: string | null;
  /** O pedido saiu de uma rodada da coleção, e não de um envio solto. */
  rodada?: number;
}

export interface ItemDaColecao {
  nome: string;
  metodo: string;
  url: string;
  cabecalhos: [string, string][];
  corpo: string;
}

export interface LinhaDoCabecalho { chave: string; valor: string }

/** O pedido que o cliente monta, a partir do formulário. */
export function montarPedido(metodo: string, url: string, corpo: string, modo: 'nenhum' | 'json' | 'texto', linhas: LinhaDoCabecalho[], portaDoServidor: number): PedidoHttp | FalhaDoPedido {
  let u: URL;
  try { u = new URL(/^https?:\/\//.test(url) ? url : `http://${url}`); } catch {
    return { falha: 'recusado', mensagem: `Endereço inválido: ${url}` };
  }
  if (u.protocol !== 'http:') {
    return { falha: 'recusado', mensagem: `[simulador] O servidor deste computador fala http, e não https: use http://localhost:${portaDoServidor}.` };
  }
  if (!['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)) {
    return { falha: 'recusado', mensagem: `[simulador] Este cliente só alcança o servidor deste computador — localhost —, e não ${u.hostname}.` };
  }
  const porta = Number(u.port || 80);
  const proprios = linhas.filter(l => l.chave.trim());
  const temTipo = proprios.some(l => l.chave.trim().toLowerCase() === 'content-type');
  const vaiCorpo = modo !== 'nenhum' && metodo !== 'GET' && metodo !== 'HEAD';
  const texto = vaiCorpo ? corpo : '';
  const cab: [string, string][] = [['host', u.host], ['user-agent', 'cliente-de-testes/1.0'], ['accept', '*/*']];
  if (vaiCorpo) {
    if (!temTipo) cab.push(['content-type', modo === 'json' ? 'application/json' : 'text/plain']);
    cab.push(['content-length', String(new TextEncoder().encode(texto).length)]);
  }
  for (const l of proprios) cab.push([l.chave.trim(), l.valor]);
  return { metodo, caminho: u.pathname + u.search, porta, cabecalhos: cab, corpo: texto };
}

/** O tamanho do corpo, como o cliente o mostra. */
export const tamanho = (b: number) => (b < 1024 ? `${b} B` : `${(b / 1024).toFixed(1).replace('.', ',')} KB`);
