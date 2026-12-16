import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SessaoDoR, type OpcoesDaSessao, type WebRDaSessao } from './nucleoDoR';

/**
 * O R das travas: o mesmo webR que o navegador serve, carregado do pacote do
 * npm, e os pacotes do ggplot2 do mesmo cache da build.
 *
 * Só as travas importam isto. No Node o webR acha sozinho o R.wasm ao lado do
 * pacote; os pacotes saem de `.cache/webr-pacotes/`, baixados e conferidos pelo
 * MD5 por `scripts/pacotesDoR.mjs`.
 */
export async function opcoesDoRDeTeste(): Promise<OpcoesDaSessao> {
  const require = createRequire(import.meta.url);
  const raiz = require.resolve('../../package.json').replace(/package\.json$/, '');
  const cache = `${raiz}.cache/webr-pacotes`;
  const { garantirPacotesDoR } = await import('../../scripts/pacotesDoR.mjs');
  const pacotes = await garantirPacotesDoR(cache);
  const { WebR } = await import('webr');
  return {
    criarWebR: () => new WebR() as unknown as WebRDaSessao,
    lerPacote: async (arquivo) => new Uint8Array(await readFile(`${cache}/${arquivo}`)),
    pacotes,
  };
}

export async function sessaoDoRDeTeste(prazoMs?: number): Promise<SessaoDoR> {
  return new SessaoDoR({ ...(await opcoesDoRDeTeste()), prazoMs });
}

/** O Rscript das travas: o mesmo webR, num R só dele. */
export async function rscriptDeTeste(prazoMs?: number): Promise<import('./rscript').Rscript> {
  const { Rscript } = await import('./rscript');
  const o = await opcoesDoRDeTeste();
  return new Rscript({ ...o, prazoMs });
}
