import { XP_POR_VITORIA } from './xp';

/** O mínimo que a conta dos vizinhos precisa de cada linha do ranking. */
export interface LinhaDoRanking {
  id: string;
  total_xp: number;
}

export interface Vizinhanca<L extends LinhaDoRanking> {
  /** A colocação, contada de 1. */
  posicao: number;
  /** Quantas pessoas há na janela — "9º de 20" diz mais do que "9º". */
  total: number;
  /** Quem está logo acima; ausente para quem está em primeiro. */
  acima?: L;
  /** Quem vem logo atrás; ausente para quem está em último. */
  abaixo?: L;
  /**
   * O XP que separa a pessoa de quem está logo acima. Zero é empate: o
   * desempate é pelo nome, e quem está acima no empate continua acima até
   * alguém fazer mais alguma coisa.
   */
  faltaParaSubir?: number;
  /** O XP de vantagem sobre quem vem logo atrás. */
  folga?: number;
}

/**
 * Onde a pessoa está, e quem está ao lado dela.
 *
 * A lista chega da função `leaderboard` já ordenada, e a posição é o lugar
 * da linha: contar de outro jeito aqui seria uma segunda regra de ordenação,
 * que é como duas telas passam a discordar sobre quem está em primeiro.
 * `useMinhasPosicoes` conta do mesmo jeito.
 *
 * Recebe a lista **inteira**, e não a que a tela desenha: quem está em 70º
 * fica de fora da subida, mas não pode ficar sem saber onde está.
 */
export function vizinhosNoRanking<L extends LinhaDoRanking>(linhas: L[], id: string | undefined): Vizinhanca<L> | null {
  const i = id ? linhas.findIndex(l => l.id === id) : -1;
  if (i < 0) return null;
  const eu = linhas[i];
  const acima = i > 0 ? linhas[i - 1] : undefined;
  const abaixo = i + 1 < linhas.length ? linhas[i + 1] : undefined;
  return {
    posicao: i + 1,
    total: linhas.length,
    acima,
    abaixo,
    faltaParaSubir: acima ? Math.max(acima.total_xp - eu.total_xp, 0) : undefined,
    folga: abaixo ? eu.total_xp - abaixo.total_xp : undefined,
  };
}

/**
 * Quanto XP falta, dito em lições de trilha.
 *
 * XP é um número; lição é uma coisa que se faz hoje à tarde. "Faltam 35 XP"
 * não diz ao desbravador de dez anos se é muito, e "3 lições de trilha" diz.
 * A lição de trilha é a vitória mais miúda das trilhas, então a conta nunca
 * promete menos trabalho do que o necessário.
 */
export function emLicoesDeTrilha(xp: number): string {
  const n = Math.max(1, Math.ceil(xp / XP_POR_VITORIA.licaoDeTrilha));
  return n === 1 ? 'uma lição de trilha' : `${n} lições de trilha`;
}

/** As iniciais do nome público, para o rosto de quem não tem foto. */
export function iniciaisDoNome(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return '';
  /* Quem escolheu aparecer por iniciais já chega como "PHS": uma palavra só,
     e as duas primeiras letras dela são as iniciais. */
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}
