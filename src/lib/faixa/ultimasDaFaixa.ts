import { gruposDaFaixa, type PecaDaFaixa, type PecaNaUnidade } from './catalogoDaFaixa';

/**
 * Todas as peças da Faixa, soltas: sem unidade, sem lugar e sem giro.
 *
 * O lugar de cada peça é coisa da Faixa inteira, montada por `empacotarFaixa`.
 * Quem só quer desenhar uma peça — o quadro da página inicial, a tela de
 * entrar — precisa do material, do tamanho e da arte, que é o que o catálogo
 * já sabe. O laboratório previsto fica de fora: não tem insígnia, então não
 * existe cheio.
 */
export function pecasDaFaixa(): PecaNaUnidade[] {
  return gruposDaFaixa()
    .flatMap(g => g.unidades.flatMap(u => u.pecas))
    .filter(p => !!p.insignia);
}

/**
 * As últimas peças que a pessoa pôs na Faixa, da mais recente para a mais antiga.
 *
 * É o "Na faixa" da página inicial: as conquistas recentes desenhadas como
 * peças, e não como uma lista de nomes, porque é assim que elas aparecem no
 * lugar em que moram. Insígnia sem peça (nenhuma hoje, e a trava da estante
 * cobra) é pulada em silêncio, e não deixa buraco no quadro.
 *
 * A ordem é a de `conquistadaEm`, e sem data vai para o fim — a mesma regra
 * do "Continue de onde parou": pôr no começo afirmaria que foi a última.
 */
export function ultimasDaFaixa(
  conquistadas: readonly { code: string; conquistadaEm?: string }[],
  quantas: number,
  pecas: readonly PecaDaFaixa[] = pecasDaFaixa(),
): PecaDaFaixa[] {
  const porInsignia = new Map(pecas.map(p => [p.insignia!, p]));
  return [...conquistadas]
    .sort((a, b) => {
      if (a.conquistadaEm === b.conquistadaEm) return 0;
      if (!a.conquistadaEm) return 1;
      if (!b.conquistadaEm) return -1;
      return a.conquistadaEm < b.conquistadaEm ? 1 : -1;
    })
    .map(b => porInsignia.get(b.code))
    .filter((p): p is PecaDaFaixa => !!p)
    .slice(0, quantas);
}
