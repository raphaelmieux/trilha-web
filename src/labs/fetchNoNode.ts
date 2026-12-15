import { pedirNaRede, ehFalhaExterna, type ModoDaRede } from './redeExterna';
import { PedidoQueChega, RespostaQueSai, type AmbienteDoServidor } from './servidorSimulado';

/**
 * O `fetch` do Node simulado.
 *
 * Sem ele, o `fetch` que o programa chamasse seria o do navegador, indo à
 * rede de verdade de dentro do laboratório. Este responde de dois lugares:
 * do `localhost`, que é a própria máquina — o servidor que o programa subiu,
 * e é assim que um teste conversa com a API —, e da internet guardada em
 * `redeExterna.ts`, com o modo que a lição escolheu.
 *
 * Os erros são os do Node 22, conferidos em `nodeSimulado.test.ts`: o nome
 * que não se resolve rejeita com `TypeError: fetch failed` e a causa no
 * `cause`, o endereço malformado com `Failed to parse URL from ...`. A
 * resposta é a classe `Response` do próprio ambiente, que é a mesma do Node —
 * o `ok`, o `status` e o erro do `.json()` com um corpo que não é JSON vêm
 * de graça, e iguais.
 *
 * O tempo é o relógio de mentira do programa: a resposta de fora chega
 * cento e vinte milissegundos depois, o bastante para um "carregando" ter
 * vez e pouco o bastante para nada esperar.
 */

const ESPERA_DA_REDE_MS = 120;

interface Dependencias {
  agendar(fn: () => void, ms: number): void;
  amb: AmbienteDoServidor;
  modo: ModoDaRede;
}

function cabecalhosDe(h: unknown): [string, string][] {
  if (!h) return [];
  if (typeof Headers !== 'undefined' && h instanceof Headers) return [...h.entries()];
  if (Array.isArray(h)) return h.map(([k, v]) => [String(k), String(v)]);
  if (typeof h === 'object') return Object.entries(h as Record<string, unknown>).map(([k, v]) => [k, String(v)]);
  return [];
}

function respostaDe(status: number, statusText: string, cabecalhos: [string, string][], corpo: string, url: string): Response {
  const semCorpo = status === 204 || status === 304 || (status >= 100 && status < 200);
  const r = new Response(semCorpo ? null : corpo, { status, statusText, headers: cabecalhos });
  Object.defineProperty(r, 'url', { value: url });
  return r;
}

function falhou(causa: Error): TypeError {
  const e = new TypeError('fetch failed') as TypeError & { cause: unknown };
  e.cause = causa;
  return e;
}

export function criarFetch({ agendar, amb, modo }: Dependencias) {
  return function fetch(entrada: unknown, init: { method?: string; headers?: unknown; body?: unknown } = {}): Promise<Response> {
    return new Promise<Response>((resolve, reject) => {
      const texto = typeof entrada === 'object' && entrada !== null && 'url' in entrada ? String((entrada as { url: unknown }).url) : String(entrada);
      let url: URL;
      try {
        url = new URL(texto);
      } catch {
        const causa = new TypeError('Invalid URL') as TypeError & Record<string, unknown>;
        causa.code = 'ERR_INVALID_URL';
        causa.input = texto;
        const e = new TypeError(`Failed to parse URL from ${texto}`) as TypeError & { cause: unknown };
        e.cause = causa;
        reject(e);
        return;
      }
      const metodo = (init.method ?? 'GET').toUpperCase();
      const cabecalhos = cabecalhosDe(init.headers);
      const corpo = init.body === undefined || init.body === null ? '' : String(init.body);

      /* A própria máquina: o servidor que o programa subiu, na porta pedida. */
      if (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]') {
        const porta = Number(url.port || (url.protocol === 'https:' ? 443 : 80));
        const servidor = amb.portas.get(porta);
        if (!servidor) {
          agendar(() => {
            const causa = new Error(`connect ECONNREFUSED 127.0.0.1:${porta}`) as Error & Record<string, unknown>;
            Object.assign(causa, { errno: -111, code: 'ECONNREFUSED', syscall: 'connect', address: '127.0.0.1', port: porta });
            reject(falhou(causa));
          }, 1);
          return;
        }
        const cab: [string, string][] = [['host', url.host], ...cabecalhos];
        if (corpo && !cab.some(([k]) => k.toLowerCase() === 'content-length')) {
          cab.push(['content-length', String(new TextEncoder().encode(corpo).length)]);
        }
        const req = new PedidoQueChega({ metodo, caminho: `${url.pathname}${url.search}`, porta, cabecalhos: cab, corpo }, amb);
        const res = new RespostaQueSai(amb, req.method);
        servidor.receber(req, res);
        /* A resposta sai quando o servidor termina de escrevê-la, numa volta
           qualquer do laço — e quem espera olha de milissegundo em milissegundo. */
        const esperar = () => {
          if (res.resultado) {
            const r = res.resultado;
            resolve(respostaDe(r.status, r.mensagem, r.cabecalhos, r.corpo, url.href));
          } else agendar(esperar, 1);
        };
        agendar(esperar, 1);
        return;
      }

      const r = pedirNaRede(url.href, { metodo, cabecalhos, corpo, modo });
      if (ehFalhaExterna(r)) {
        agendar(() => {
          const causa = new Error(r.mensagem) as Error & Record<string, unknown>;
          Object.assign(causa, { errno: r.codigo === 'ENOTFOUND' ? -3008 : -3001, code: r.codigo, syscall: 'getaddrinfo', hostname: r.host });
          reject(falhou(causa));
        }, 20);
        return;
      }
      agendar(() => resolve(respostaDe(r.status, r.statusText, r.cabecalhos, r.corpo, url.href)), ESPERA_DA_REDE_MS);
    });
  };
}
