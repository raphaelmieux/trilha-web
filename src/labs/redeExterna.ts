import { respostaDaBrasilApi } from './brasilApiGuardada';
import { respostaDaAssociacao, HOST_DA_ASSOCIACAO } from './associacaoGuardada';

/**
 * A internet que os projetos da CC-BE006 alcançam, em cada um dos motores.
 *
 * O servidor e o fluxo de dados não saem da página: o `fetch` do Node, o
 * `HttpClient` do C#, o do Java, o `urllib` do Python e o `download.file` do
 * R perguntam a este módulo, que responde do que está guardado. Um motor que
 * fosse à rede de verdade daria respostas diferentes a cada dia, e a
 * conferência não poderia depender do Wi-Fi do computador do clube.
 *
 * ── A falha é parte da internet ──────────────────────────────────────────
 * O requisito 4.3 pede tratar a falha do serviço externo sem derrubar a
 * aplicação, e falha que nunca acontece não se trata. Por isso a rede tem
 * modo: no **normal** ela responde; **fora do ar**, o servidor existe e
 * devolve 503, que é o caso em que o pedido volta com resposta; **sem
 * internet**, nem o nome se resolve, que é o caso em que o pedido nem volta.
 * São dois caminhos diferentes no código de quem trata — o `if (!resposta.ok)`
 * e o `catch` —, e cada um esquece um deles.
 *
 * Endereço que este módulo não conhece responde como a internet responde a
 * um nome que não existe: não acha o endereço. Não é a internet inteira, e
 * dizer que é seria pior do que dizer que não acha.
 */

export type ModoDaRede = 'normal' | 'fora-do-ar' | 'sem-internet';

export interface RespostaExterna {
  status: number;
  statusText: string;
  cabecalhos: [string, string][];
  corpo: string;
}

/** Quando o pedido não chega a lugar nenhum: o nome não se resolve. */
export interface FalhaExterna {
  falha: 'endereco';
  /** O código do sistema, como o Node o põe em `cause.code`. */
  codigo: 'ENOTFOUND' | 'EAI_AGAIN';
  host: string;
  /** A mensagem do sistema, como o Node a escreve: `getaddrinfo ENOTFOUND host`. */
  mensagem: string;
}

export const ehFalhaExterna = (r: RespostaExterna | FalhaExterna): r is FalhaExterna => 'falha' in r;

const TEXTO_DO_STATUS: Record<number, string> = {
  200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden',
  404: 'Not Found', 405: 'Method Not Allowed', 500: 'Internal Server Error', 503: 'Service Unavailable',
};

export const textoDoStatus = (n: number) => TEXTO_DO_STATUS[n] ?? '';

/** Os serviços guardados, pelo nome do host. Cada um responde ao endereço inteiro, ou `null` quando não tem a página. */
type Servico = (url: URL, pedido: { metodo: string; cabecalhos: [string, string][]; corpo: string }) => RespostaExterna | null;

const json = (status: number, corpo: unknown): RespostaExterna => ({
  status, statusText: textoDoStatus(status),
  cabecalhos: [['content-type', 'application/json; charset=utf-8']],
  corpo: JSON.stringify(corpo),
});

const SERVICOS: Record<string, Servico> = {
  'brasilapi.com.br': (url, p) => {
    if (p.metodo !== 'GET') return json(405, { message: 'Method Not Allowed' });
    const r = respostaDaBrasilApi(url.href);
    return r ? json(r.status, r.corpo) : json(404, { message: 'Not Found', type: 'not_found', name: 'NotFoundError' });
  },
  [HOST_DA_ASSOCIACAO]: (url, p) => {
    const r = respostaDaAssociacao(url.href, p.metodo, p.cabecalhos);
    return r && json(r.status, r.corpo);
  },
};

/** Os serviços que a rede conhece, para a teoria e as dicas citarem sem inventar. */
export const HOSTS_CONHECIDOS = Object.keys(SERVICOS);

/** Acrescenta um serviço guardado — o da associação, para o fluxo de dados. */
export function registrarServico(host: string, s: Servico) {
  SERVICOS[host] = s;
}

/**
 * Responde a um pedido que sai do programa para fora da máquina. Quem chama
 * já separou o `localhost`, que é a própria máquina e não passa por aqui.
 */
export function pedirNaRede(
  endereco: string,
  pedido: { metodo?: string; cabecalhos?: [string, string][]; corpo?: string; modo?: ModoDaRede } = {},
): RespostaExterna | FalhaExterna {
  const url = new URL(endereco);
  const host = url.hostname;
  const modo = pedido.modo ?? 'normal';
  /* Sem internet nenhum nome se resolve, nem os que existem: é o
     EAI_AGAIN, "tente de novo", que é o que o sistema diz quando não há a
     quem perguntar. */
  if (modo === 'sem-internet') return { falha: 'endereco', codigo: 'EAI_AGAIN', host, mensagem: `getaddrinfo EAI_AGAIN ${host}` };
  const servico = SERVICOS[host];
  if (!servico) return { falha: 'endereco', codigo: 'ENOTFOUND', host, mensagem: `getaddrinfo ENOTFOUND ${host}` };
  if (modo === 'fora-do-ar') {
    return {
      status: 503, statusText: 'Service Unavailable',
      cabecalhos: [['content-type', 'text/html; charset=utf-8']],
      corpo: '<html><body><h1>503 Service Unavailable</h1>\nNo server is available to handle this request.\n</body></html>\n',
    };
  }
  return servico(url, { metodo: (pedido.metodo ?? 'GET').toUpperCase(), cabecalhos: pedido.cabecalhos ?? [], corpo: pedido.corpo ?? '' })
    ?? json(404, { message: 'Not Found' });
}
