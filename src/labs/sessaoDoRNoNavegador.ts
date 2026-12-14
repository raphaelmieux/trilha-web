import { WebR } from 'webr';
import pacotes from '../../scripts/pacotesDoR.json';
import { SessaoDoR, type WebRDaSessao } from './nucleoDoR';

/**
 * O R do navegador: o webR servido de `public/webr/`, ao lado do Pyodide, e os
 * pacotes do ggplot2 em `public/webr/pacotes/`, copiados na build.
 *
 * O worker do webR, o R.wasm e a árvore da instalação saem todos de `baseUrl`;
 * nada é buscado no repositório do projeto webR, que o filtro do computador do
 * clube pode bloquear. O canal é o que o webR escolher: o GitHub Pages não liga
 * o isolamento de origem, então é o de mensagens, e um comando que não termina
 * reinicia o R em vez de ser interrompido.
 */
export function criarSessaoDoR(): SessaoDoR {
  const base = `${import.meta.env.BASE_URL}webr/`;
  return new SessaoDoR({
    criarWebR: () => new WebR({ baseUrl: base, interactive: true }) as unknown as WebRDaSessao,
    lerPacote: async (arquivo) => {
      const resposta = await fetch(`${base}pacotes/${arquivo}`);
      if (!resposta.ok) throw new Error(`pacote ${arquivo}: ${resposta.status}`);
      return new Uint8Array(await resposta.arrayBuffer());
    },
    pacotes,
  });
}
