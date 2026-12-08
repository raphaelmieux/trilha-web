/**
 * As dicas, item por item, das tarefas de escolher — a irmã de
 * `andamentoDoConjunto.ts`.
 *
 * O andamento conta e não nomeia; a dica nomeia **o item**, porque é a pedido
 * e é sobre o que a pessoa já respondeu, e nunca diz a resposta: o que foi
 * marcado a mais ou classificado errado diz por que não, o que falta diz onde
 * olhar. É a decisão das dicas da caixa do clube da CC-ES005, estendida às
 * outras escolhas exatas.
 *
 * Antes de qualquer resposta as duas devolvem lista vazia, e a moldura não
 * oferece dica nenhuma: corrigir antes de a pessoa tentar seria responder por
 * ela.
 */

/** Dicas de um conjunto exato: primeiro as do que sobra, depois as do que falta. */
export function dicasDoConjunto<T>(
  marcados: readonly T[],
  certos: readonly T[],
  aMais: (x: T) => string,
  falta: (x: T) => string,
): string[] {
  if (!marcados.length) return [];
  return unicas([
    ...marcados.filter(x => !certos.includes(x)).map(aMais),
    ...certos.filter(x => !marcados.includes(x)).map(falta),
  ]);
}

/**
 * Dicas de uma classificação: uma por item respondido e errado. Recebe, item
 * por item, o acerto (como `acerto` o dá: `undefined` sem resposta) e a dica
 * daquele item.
 */
export function dicasDaClassificacao(itens: readonly (readonly [boolean | undefined, string])[]): string[] {
  return unicas(itens.filter(([a]) => a === false).map(([, d]) => d));
}

/* A moldura guarda a dica pedida pelo texto: duas iguais seriam uma só. */
const unicas = (dicas: string[]) => [...new Set(dicas)];
