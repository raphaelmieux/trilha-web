import type { PedidoHttp, RespostaHttp } from './servidorSimulado';
import type { FalhaDoPedido } from './nodeSimulado';

/**
 * As regras do navegador que abre o site do servidor simulado: o endereço
 * que se digita, o formulário que vira pedido, o redirecionamento que se
 * segue, e a página que a moldura mostra.
 *
 * O servidor não tem porta de verdade, e o iframe não consegue pedir nada a
 * ele. Então a página vai para o iframe com um bastidor pequeno que ouve o
 * clique num link e o envio de um formulário, impede o navegador de sair, e
 * conta à tela o que foi pedido. A tela manda o pedido ao servidor e põe a
 * resposta no lugar. Quem confere os campos obrigatórios e o `type="email"`
 * continua sendo o navegador de verdade: o envio só chega ao bastidor se
 * ele deixou.
 */

export const PORTA_DO_SITE = 3000;
export const ORIGEM_DO_SITE = `http://localhost:${PORTA_DO_SITE}`;

/** O que o bastidor da página conta à tela. */
export type MensagemDoSite =
  | { __navegador: true; tipo: 'ir'; endereco: string }
  | { __navegador: true; tipo: 'enviar'; metodo: string; endereco: string; pares: [string, string][] }
  | { __navegador: true; tipo: 'fora'; endereco: string };

export const ehMensagemDoSite = (d: unknown): d is MensagemDoSite =>
  !!d && typeof d === 'object' && (d as { __navegador?: unknown }).__navegador === true
  && ['ir', 'enviar', 'fora'].includes(String((d as { tipo?: unknown }).tipo));

/**
 * O caminho de um endereço relativo ao da página atual. Endereço de outro
 * site devolve `null`: o laboratório não tem internet, e é o que a tela diz.
 */
export function resolverEndereco(endereco: string, atual: string): string | null {
  const e = endereco.trim();
  if (e === '') return atual;
  let url: URL;
  try {
    url = new URL(e, `${ORIGEM_DO_SITE}${atual.startsWith('/') ? atual : `/${atual}`}`);
  } catch {
    return null;
  }
  const local = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1') && (url.port || '80') === String(PORTA_DO_SITE);
  if (!local) return null;
  return `${url.pathname}${url.search}`;
}

/** O que se digita na barra: o caminho, ou o endereço inteiro do site. */
export function enderecoDigitado(texto: string): string | null {
  const t = texto.trim();
  if (t === '') return '/';
  if (t.startsWith('/')) return resolverEndereco(t, '/');
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return resolverEndereco(t, '/');
  /* Um nome com ponto, ou o localhost, é um site, como na barra de qualquer navegador. */
  if (/^(localhost|[\w-]+(\.[\w-]+)+)(:\d+)?(\/|$)/i.test(t)) return resolverEndereco(`http://${t}`, '/');
  return resolverEndereco(`/${t}`, '/');
}

const codificar = (pares: [string, string][]) => new URLSearchParams(pares).toString();

const cabecalhosDoNavegador = (): [string, string][] => [
  ['host', `localhost:${PORTA_DO_SITE}`],
  ['user-agent', 'Mozilla/5.0 (navegador do laboratório)'],
  ['accept', 'text/html,application/xhtml+xml,*/*;q=0.8'],
];

export function pedidoGet(caminho: string): PedidoHttp {
  return { metodo: 'GET', caminho, porta: PORTA_DO_SITE, cabecalhos: cabecalhosDoNavegador(), corpo: '' };
}

/**
 * O pedido de um formulário, como o navegador o monta: o método do
 * `method` (GET quando não diz), o endereço do `action` (a própria página
 * quando não diz), e os campos codificados — no endereço, no GET; no corpo,
 * no POST.
 */
export function pedidoDoFormulario(metodo: string, action: string, pares: [string, string][], atual: string): PedidoHttp | null {
  const m = metodo.toUpperCase() === 'POST' ? 'POST' : 'GET';
  const alvo = resolverEndereco(action, atual);
  if (alvo === null) return null;
  if (m === 'GET') {
    const [caminho] = alvo.split('?');
    const busca = codificar(pares);
    return pedidoGet(busca ? `${caminho}?${busca}` : caminho);
  }
  const corpo = codificar(pares);
  return {
    metodo: 'POST', caminho: alvo, porta: PORTA_DO_SITE, corpo,
    cabecalhos: [
      ...cabecalhosDoNavegador(),
      ['content-type', 'application/x-www-form-urlencoded'],
      ['content-length', String(new TextEncoder().encode(corpo).length)],
    ],
  };
}

const cabecalho = (r: RespostaHttp, nome: string) => r.cabecalhos.find(([k]) => k.toLowerCase() === nome)?.[1];

/**
 * Para onde o navegador vai depois de uma resposta de redirecionamento, e
 * com que método. O 301, o 302 e o 303 viram GET — é o que todo navegador
 * faz depois de um POST, e é por isso que "postar e redirecionar" não
 * reenvia o formulário quando se recarrega a página. O 307 e o 308 repetem
 * o pedido.
 */
export function proximoPasso(r: RespostaHttp, pedido: PedidoHttp): PedidoHttp | null {
  if (![301, 302, 303, 307, 308].includes(r.status)) return null;
  const local = cabecalho(r, 'location');
  if (!local) return null;
  const alvo = resolverEndereco(local, pedido.caminho);
  if (alvo === null) return null;
  return r.status === 307 || r.status === 308 ? { ...pedido, caminho: alvo } : pedidoGet(alvo);
}

/** O que a moldura mostra: a página do site, ou o aviso do navegador quando não há página. */
export type Tela =
  | { tipo: 'pagina'; caminho: string; html: string; status: number; titulo: string }
  | { tipo: 'texto'; caminho: string; texto: string; status: number }
  | { tipo: 'recusado'; caminho: string }
  | { tipo: 'vazio'; caminho: string; mensagem: string }
  | { tipo: 'fora'; endereco: string };

const tituloDe = (html: string) => {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return m ? m[1].replace(/\s+/g, ' ').trim() : '';
};

/** A resposta final de uma navegação, posta na forma que a moldura desenha. */
export function telaDaResposta(r: RespostaHttp | FalhaDoPedido, caminho: string): Tela {
  if ('falha' in r) {
    return r.falha === 'recusado' ? { tipo: 'recusado', caminho } : { tipo: 'vazio', caminho, mensagem: r.mensagem };
  }
  const tipo = (cabecalho(r, 'content-type') ?? '').toLowerCase();
  if (tipo.includes('text/html') || (!tipo && /^\s*</.test(r.corpo))) {
    return { tipo: 'pagina', caminho, html: r.corpo, status: r.status, titulo: tituloDe(r.corpo) };
  }
  let texto = r.corpo;
  if (tipo.includes('json')) {
    try { texto = JSON.stringify(JSON.parse(r.corpo), null, 2); } catch { /* mostra como veio */ }
  }
  return { tipo: 'texto', caminho, texto, status: r.status };
}

/**
 * O bastidor que vai dentro da página. Ele roda num iframe sem a mesma
 * origem da plataforma, então só fala por `postMessage`, e a tela confere
 * de que janela a mensagem veio.
 */
const BASTIDOR = `<script>(function(){
var ORIGEM=${JSON.stringify(ORIGEM_DO_SITE)};
function avisar(m){m.__navegador=true;parent.postMessage(m,'*');}
document.addEventListener('click',function(e){
  if(e.defaultPrevented||e.button!==0)return;
  var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;
  if(!a)return;
  var h=a.getAttribute('href');
  if(h.charAt(0)==='#')return;
  e.preventDefault();
  if(/^[a-z][a-z0-9+.-]*:/i.test(h)&&h.indexOf(ORIGEM)!==0){avisar({tipo:'fora',endereco:h});return;}
  avisar({tipo:'ir',endereco:h});
});
document.addEventListener('submit',function(e){
  if(e.defaultPrevented)return;
  e.preventDefault();
  var f=e.target,pares=[],d=new FormData(f,e.submitter||undefined);
  d.forEach(function(v,k){pares.push([k,typeof v==='string'?v:'']);});
  avisar({tipo:'enviar',metodo:(f.getAttribute('method')||'get'),endereco:f.getAttribute('action')||'',pares:pares});
});
})();</script>`;

/**
 * A página com o bastidor dentro, e as folhas do próprio site postas no
 * lugar do `<link>`: o iframe não alcança o servidor para buscá-las.
 * `folhas` diz o conteúdo de cada caminho que a página pede.
 */
export function paginaComBastidor(html: string, folhas: Record<string, string>, caminho: string): string {
  let h = html.replace(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi, tag => {
    const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
    const alvo = href ? resolverEndereco(href, caminho) : null;
    return alvo !== null && alvo in folhas ? `<style>${folhas[alvo].replace(/<\/style/gi, '<\\/style')}</style>` : tag;
  });
  /* O bastidor entra antes de qualquer script da página, para ouvir primeiro. */
  if (/<head[^>]*>/i.test(h)) h = h.replace(/<head[^>]*>/i, m => `${m}${BASTIDOR}`);
  else if (/<html[^>]*>/i.test(h)) h = h.replace(/<html[^>]*>/i, m => `${m}<head>${BASTIDOR}</head>`);
  else h = `${BASTIDOR}${h}`;
  return h;
}

/** Os caminhos das folhas do próprio site que a página pede. */
export function folhasPedidas(html: string, caminho: string): string[] {
  const achadas: string[] = [];
  for (const tag of html.match(/<link\b[^>]*rel=["']?stylesheet["']?[^>]*>/gi) ?? []) {
    const href = /href=["']([^"']+)["']/i.exec(tag)?.[1];
    const alvo = href ? resolverEndereco(href, caminho) : null;
    if (alvo !== null && !achadas.includes(alvo)) achadas.push(alvo);
  }
  return achadas;
}
