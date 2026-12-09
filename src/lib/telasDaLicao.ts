/*
 * Onde as telas entram na teoria de trilha.
 *
 * A teoria de trilha é uma página de HTML corrido, e a sequência de telas é
 * um componente: ela não cabe dentro do `dangerouslySetInnerHTML`. O texto
 * marca o lugar com `<div data-telas="<id>"></div>`, e a página parte o HTML
 * ali — cada pedaço continua sendo HTML, e entre dois pedaços entra o
 * `PassoAPasso` daquele id.
 *
 * O marcador é escrito sozinho numa linha, entre dois blocos, e nunca dentro
 * de uma lista ou de um parágrafo: partir um `<ul>` no meio deixaria dois
 * pedaços de HTML que o navegador fecharia cada um do seu jeito.
 */

export type PedacoDaTeoria = { html: string } | { telas: string };

const MARCADOR = /<div data-telas="([a-z0-9-]+)"><\/div>/g;

/** Os ids marcados no texto, na ordem em que aparecem. */
export const marcadoresDeTelas = (conteudo: string): string[] =>
  [...conteudo.matchAll(MARCADOR)].map(m => m[1]);

/** O texto partido nos marcadores. Pedaço só de espaço não vira bloco. */
export function partirNasTelas(conteudo: string): PedacoDaTeoria[] {
  const pedacos: PedacoDaTeoria[] = [];
  let desde = 0;
  for (const m of conteudo.matchAll(MARCADOR)) {
    const antes = conteudo.slice(desde, m.index);
    if (antes.trim()) pedacos.push({ html: antes });
    pedacos.push({ telas: m[1] });
    desde = m.index! + m[0].length;
  }
  const resto = conteudo.slice(desde);
  if (resto.trim()) pedacos.push({ html: resto });
  return pedacos;
}
