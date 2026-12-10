import { analyzeQuery, parseAddress, type Address } from '../lib/webSkills';

/*
 * O que todo laboratório de navegador tem em comum, e não é tela.
 *
 * A AP034 e a AP044 abrem o mesmo programa sobre redes diferentes: a da AP034
 * tem a Bíblia, o fórum e o site de downloads; a da AP044, os sites que
 * ensinam e os que só parecem. O buscador é o mesmo nas duas, com o mesmo
 * endereço, e a barra entende o que se digita do mesmo jeito. Duas cópias da
 * busca divergiriam no primeiro ajuste, e o mesmo "Buscador" acharia coisas
 * diferentes com as mesmas aspas conforme a trilha.
 *
 * O que muda é o índice — o que cada rede tem para achar —, e ele entra como
 * argumento.
 */

export const BUSCADOR = 'www.buscador.com.br';
export const NOVA_GUIA = '';
export const HISTORICO = 'navegador://historico';

/**
 * Por onde se chegou. `busca` é clicar num resultado do buscador; `pesquisa` é
 * pedir uma pesquisa (pela barra ou pela caixa); `digitado` é digitar um
 * endereço.
 */
export type Origem = 'digitado' | 'pesquisa' | 'link' | 'busca' | 'favorito' | 'historico' | 'inicio';

export interface Visita { url: string; origem: Origem }

/**
 * Um resultado do buscador. `texto` é o que o buscador leu da página e não se
 * mostra; `patrocinado` é o anúncio que vem antes de tudo, e é marcado como o
 * buscador de verdade marca.
 */
export interface Resultado { url: string; titulo: string; site: string; resumo: string; texto: string; patrocinado?: boolean }

/** A página de entrada do site: a do endereço sem caminho. */
export const raiz = (a: Address) => a.path === '/' || a.path === '';

/** Minúsculas, sem acento, pontuação virando espaço: "É verdadeiro," acha "e verdadeiro". */
export const normalizar = (s: string) => ` ${s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim()} `;

/*
  Um buscador pequeno e honesto: os operadores mudam o resultado de verdade.
  As aspas exigem a expressão inteira, nessa ordem; `site:` só deixa o que é
  daquele site; o sinal de menos tira o que traz a palavra. Sem isso, a
  pesquisa precisa seria um campo que se preenche, e não uma busca que muda.
*/
export function buscarNoIndice(indice: Resultado[], consulta: string): Resultado[] {
  const q = analyzeQuery(consulta);
  if (!q.terms.length && !q.phrases.length && !q.sites.length) return [];
  return indice.filter(r => {
    const texto = normalizar(`${r.titulo} ${r.resumo} ${r.texto} ${r.url}`);
    const host = parseAddress(r.url).hostname;
    return q.terms.every(t => texto.includes(normalizar(t).trim()))
      && q.phrases.every(f => texto.includes(normalizar(f)))
      && q.sites.every(s => host === s || host.endsWith(`.${s}`))
      && q.exclusions.every(e => !texto.includes(normalizar(e)));
  });
}

export const enderecoDaBusca = (consulta: string) =>
  `https://${BUSCADOR}/busca?q=${encodeURIComponent(consulta.trim())}`;

/** A consulta de um endereço de resultados, ou nada se ele não for um. */
export function consultaDoBuscador(url: string): string | undefined {
  const a = parseAddress(url);
  if (!a.valid || a.hostname !== BUSCADOR) return undefined;
  const caminho = a.path.replace(/\/+$/, '');
  const q = Object.fromEntries(a.query).q;
  return caminho === '/busca' && q?.trim() ? q : undefined;
}

/**
 * O que se digita na barra: endereço vira endereço, o resto vira busca — como
 * em todo navegador. Sem o protocolo, ele põe o https:// sozinho. Diz também
 * qual dos dois foi, porque a tarefa de digitar o endereço inteiro não pode
 * fechar com uma pesquisa: o endereço dos resultados também tem caminho e
 * consulta, e quem nunca digitou endereço nenhum passaria por ela.
 */
export function oQueADigitacaoAbre(texto: string): { url: string; pesquisa: boolean } {
  const t = texto.trim();
  if (!t) return { url: NOVA_GUIA, pesquisa: false };
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(t)) return { url: t, pesquisa: false };
  if (!/\s/.test(t) && /^[^/?#]+\.[a-z]{2,}([/?#:].*)?$/i.test(t)) return { url: `https://${t}`, pesquisa: false };
  if (/^\d{1,3}(\.\d{1,3}){3}([/?#].*)?$/.test(t)) return { url: `https://${t}`, pesquisa: false };
  return { url: enderecoDaBusca(t), pesquisa: true };
}
