import { WebR } from 'webr';
import pacotes from '../../scripts/pacotesDoR.json';
import { Rscript, type RDoRscript } from './rscript';

/**
 * O Rscript do navegador: o webR servido de `public/webr/`, como o console da
 * CC-BE005, num R só dele, com os pacotes do fluxo em `public/webr/pacotes/`.
 * Nada vem do repositório do projeto webR, pelo motivo de `sessaoDoRNoNavegador.ts`.
 */
export function criarRscript(): Rscript {
  const base = `${import.meta.env.BASE_URL}webr/`;
  return new Rscript({
    criarWebR: () => new WebR({ baseUrl: base, interactive: true }) as unknown as RDoRscript,
    lerPacote: async (arquivo) => {
      const resposta = await fetch(`${base}pacotes/${arquivo}`);
      if (!resposta.ok) throw new Error(`pacote ${arquivo}: ${resposta.status}`);
      return new Uint8Array(await resposta.arrayBuffer());
    },
    pacotes,
  });
}
