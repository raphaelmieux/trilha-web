import { FAMILIAS, LISTA_DE_FAMILIAS, NOME_DA_CLASSIFICACAO, type Classificacao, type Familia } from './design';

/**
 * As contas da lista de fontes, fora da tela para se testarem sem montá-la:
 * em que ordem os grupos aparecem, o que a procura deixa à vista, e a linha
 * que a prévia escreve. A tela é `seletorDeFonte.tsx`.
 */

export const ORDEM_DAS_CLASSIFICACOES: Classificacao[] = ['serifada', 'sem-serifa', 'monoespacada', 'decorativa'];

/** A linha que a prévia escreve quando nada de texto está selecionado. */
const PREVIA_PADRAO = 'Acampamento de inverno';

/** A primeira linha do texto, curta o bastante para caber na prévia. */
export const linhaDaPrevia = (texto: string | undefined) => {
  const primeira = (texto ?? '').split('\n').find(l => l.trim())?.trim() ?? '';
  if (!primeira) return PREVIA_PADRAO;
  return primeira.length > 34 ? `${primeira.slice(0, 33)}…` : primeira;
};

/** As fontes à vista para o que se digitou, na ordem dos grupos. */
export function fontesProcuradas(procura: string): Familia[] {
  const termo = procura.trim().toLocaleLowerCase('pt-BR');
  return ORDEM_DAS_CLASSIFICACOES.flatMap(c => LISTA_DE_FAMILIAS.filter(f => FAMILIAS[f].classificacao === c))
    .filter(f => !termo
      || f.toLocaleLowerCase('pt-BR').includes(termo)
      || NOME_DA_CLASSIFICACAO[FAMILIAS[f].classificacao].toLocaleLowerCase('pt-BR').includes(termo));
}

