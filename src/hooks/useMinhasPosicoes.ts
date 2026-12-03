import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { LEADERBOARD_PERIODS, type LeaderboardPeriod } from '../types';

export interface PosicaoNoRanking {
  periodo: LeaderboardPeriod;
  rotulo: string;
  /** A colocação, contada de 1. Nula quando não se pontuou na janela. */
  posicao: number | null;
  /** Quantas pessoas há na janela — "3º de 12" diz mais do que "3º". */
  total: number;
}

/**
 * Em que lugar a pessoa está em cada uma das quatro janelas do ranking.
 *
 * A função `leaderboard` já devolve tudo ordenado, e a posição é o lugar da
 * linha — contar aqui evita uma segunda regra de ordenação, que é como duas
 * telas passam a discordar sobre quem está em primeiro.
 *
 * Nada é buscado para quem não entrou no ranking: sem `show_on_leaderboard` a
 * pessoa não aparece na listagem, e quatro consultas devolveriam quatro vezes
 * "não está lá".
 */
export function useMinhasPosicoes(userId: string | undefined, participando: boolean) {
  const [posicoes, setPosicoes] = useState<PosicaoNoRanking[]>([]);
  /*
    Para qual pergunta a resposta guardada vale.

    Um `loading` solto mentia por um quadro: o painel descobre se a pessoa
    participa do ranking **depois** de montar, e no quadro em que
    `participando` vira verdadeiro o `loading` ainda era o `false` da
    pergunta anterior ("não participa, nada a buscar"). O painel, que espera
    tudo chegar para se desenhar inteiro, se desenhava sem a colocação e logo
    em seguida voltava ao esqueleto. Comparar a chave fecha esse quadro.
  */
  const chave = `${userId ?? ''}:${participando}`;
  const [respondida, setRespondida] = useState<string | null>(null);
  const loading = respondida !== chave;

  useEffect(() => {
    if (!userId || !participando) { setPosicoes([]); setRespondida(chave); return; }
    let ativo = true;

    (async () => {
      const resultados = await Promise.all(
        LEADERBOARD_PERIODS.map(async ({ value, label }): Promise<PosicaoNoRanking> => {
          const { data } = await supabase.rpc('leaderboard', { p_periodo: value });
          const linhas = data ?? [];
          const i = linhas.findIndex(l => l.id === userId);
          return { periodo: value, rotulo: label, posicao: i < 0 ? null : i + 1, total: linhas.length };
        }),
      );
      if (!ativo) return;
      setPosicoes(resultados);
      setRespondida(chave);
    })();

    return () => { ativo = false; };
  }, [userId, participando, chave]);

  return { posicoes, loading };
}
