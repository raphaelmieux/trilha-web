/**
 * Qual pesquisa cada lição abre.
 *
 * O laboratório de pesquisa é uma tela só (`PesquisaWebLab`) sobre o motor de
 * `pesquisaEmSites.ts`, e o que muda de uma trilha para outra é o assunto: as
 * perguntas, as páginas e o mito. A tela pergunta aqui pela lição, e não pelo
 * nível nem pela trilha — duas pesquisas na mesma trilha caberiam sem mexer em
 * nada.
 *
 * Mora fora das duas pesquisas porque cada uma é dado, e quem liga dado a
 * lição é o currículo; importar uma pesquisa de dentro da outra arrastaria as
 * oito páginas dela para o pacote de quem só abriu a outra.
 */

import type { Pesquisa } from './pesquisaEmSites';
import { PESQUISA_DO_BUG } from './pesquisaDoBug';
import { PESQUISA_DAS_LINGUAGENS } from './pesquisaDasLinguagens';
import { PESQUISA_DA_ARTE_DIGITAL } from './pesquisaDaArteDigital';

export const PESQUISA_DA_LICAO: Record<string, Pesquisa> = {
  'AP045.5-L3': PESQUISA_DO_BUG,
  'AP052.5-L2': PESQUISA_DAS_LINGUAGENS,
  'HM090.2-L2': PESQUISA_DA_ARTE_DIGITAL,
};

/**
 * A pesquisa da lição, e a do bug do milênio quando a lição não está na lista.
 *
 * O padrão é a da AP045 porque era a única antes de existir a lista, e um
 * evento antigo gravado sem a lição continua abrindo nela.
 */
export function pesquisaDaLicao(lessonCode: string | undefined): Pesquisa {
  return (lessonCode && PESQUISA_DA_LICAO[lessonCode]) || PESQUISA_DO_BUG;
}
