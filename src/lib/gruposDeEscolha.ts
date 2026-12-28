/*
 * Requisitos que a folha oficial pede "N dos seguintes".
 *
 * A HM079 pede três dos seis desenhos do requisito 9, e cada desenho é uma
 * linha em `requirements`: cada um se pode cumprir, e o relatório cita pelo
 * nome da folha os três que a pessoa fez. Contados um a um, como todo
 * requisito, os seis seriam exigidos, e a trilha pediria o dobro do que a
 * ficha pede — sem erro em lugar nenhum, só uma barra que para em 81% para
 * quem fez exatamente o combinado.
 *
 * A HM090 tem o mesmo arranjo no requisito 13: dois dos quatro projetos.
 *
 * Um grupo diz quais requisitos são alternativas entre si e quantos bastam.
 * Toda conta de progresso passa por `osQueContam`: os requisitos fora de grupo
 * contam um cada, e de cada grupo contam no máximo `minimo`, os mais adiantados
 * primeiro. Assim a trilha fecha com três desenhos, o módulo dos desenhos diz
 * "2 de 3" e não "2 de 6", e um quarto desenho não passa de 100%.
 *
 * Este arquivo não importa nada, de propósito: quem lê dele é `progress.ts`,
 * que é importado por quase tudo, e o currículo, que é importado por ele — uma
 * importação aqui fecharia o laço de ESM que devolve `undefined` calado.
 *
 * E a lista existe duas vezes. A emissão do certificado confere os requisitos
 * no servidor e não importa o aplicativo, então ela tem a sua cópia, e
 * `gruposDeEscolha.test.ts` compara as duas — a trilha concluída na tela com o
 * certificado recusado no servidor é o defeito que a comparação impede.
 */

export interface GrupoDeEscolha {
  /** O requisito da folha que pede a escolha, sem subitem: `HM079-9`. */
  id: string;
  /** As alternativas, na ordem da folha. */
  codigos: readonly string[];
  /** Quantas a folha pede. */
  minimo: number;
}

export const GRUPOS_DE_ESCOLHA: readonly GrupoDeEscolha[] = [
  {
    id: 'HM079-9',
    codigos: ['HM079-9.1', 'HM079-9.2', 'HM079-9.3', 'HM079-9.4', 'HM079-9.5', 'HM079-9.6'],
    minimo: 3,
  },
  {
    id: 'HM090-13',
    codigos: ['HM090-13.1', 'HM090-13.2', 'HM090-13.3', 'HM090-13.4'],
    minimo: 2,
  },
];

const PELO_CODIGO = new Map<string, GrupoDeEscolha>(
  GRUPOS_DE_ESCOLHA.flatMap(g => g.codigos.map(c => [c, g] as const)),
);

/** O grupo de que o requisito é alternativa, se for. */
export function grupoDoRequisito(codigo: string): GrupoDeEscolha | undefined {
  return PELO_CODIGO.get(codigo);
}

/**
 * Os requisitos que entram na conta, entre os pedidos.
 *
 * Fora de grupo, todos entram, repetidos inclusive — é como a conta sempre foi.
 * De cada grupo, entram no máximo `minimo` deles, sem repetição, escolhidos
 * pela `prioridade` (o maior primeiro): quem chama diz o que é estar mais
 * adiantado, que é "concluído" numa conta e "concluído ou com nota" na outra.
 *
 * Os presentes valem até o mínimo, e não o mínimo sempre: o módulo dos
 * desenhos cita os seis e vale três, mas uma lição que cita um desenho só vale
 * um, e não três dos quais dois nunca chegariam.
 */
export function osQueContam(codigos: readonly string[], prioridade: (codigo: string) => number): string[] {
  const contam: string[] = [];
  const porGrupo = new Map<GrupoDeEscolha, Set<string>>();
  for (const c of codigos) {
    const g = PELO_CODIGO.get(c);
    if (!g) { contam.push(c); continue; }
    const membros = porGrupo.get(g) ?? new Set<string>();
    membros.add(c);
    porGrupo.set(g, membros);
  }
  for (const [g, membros] of porGrupo) {
    const ordenados = [...membros].sort((a, b) => prioridade(b) - prioridade(a));
    contam.push(...ordenados.slice(0, Math.min(membros.size, g.minimo)));
  }
  return contam;
}

/**
 * O grupo já está cumprido? Quando está, o que sobrou dele não falta mais — e
 * uma lição que só cumpre alternativas de grupos cumpridos é dispensável.
 */
export function grupoCumprido(g: GrupoDeEscolha, cumprido: (codigo: string) => boolean): boolean {
  return g.codigos.filter(cumprido).length >= g.minimo;
}

/**
 * A lição só existe para cumprir alternativas — e todas as alternativas que ela
 * cumpre são de grupos que já estão cumpridos?
 *
 * É assim que o quarto desenho deixa de ser "o que falta": a fila de continuar
 * não o oferece, a contagem de lições não o cobra, e a tela o mostra como
 * dispensado, e não como pendente. Uma lição que cita qualquer requisito fora
 * de grupo nunca é dispensável.
 */
export function licaoDispensavel(requisitos: readonly string[], cumprido: (codigo: string) => boolean): boolean {
  if (requisitos.length === 0) return false;
  return requisitos.every(c => {
    const g = PELO_CODIGO.get(c);
    return !!g && !cumprido(c) && grupoCumprido(g, cumprido);
  });
}

/**
 * Todos os requisitos pedidos estão cumpridos, valendo os grupos? É o "trilha
 * concluída" e o "módulo concluído" das escadas de insígnia: com `every` puro,
 * a HM079 só fecharia com os seis desenhos.
 */
export function todosCumpridos(codigos: readonly string[], cumprido: (codigo: string) => boolean): boolean {
  if (codigos.length === 0) return false;
  return osQueContam(codigos, c => (cumprido(c) ? 1 : 0)).every(cumprido);
}
