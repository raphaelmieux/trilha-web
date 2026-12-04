import { useEffect, useMemo, useState } from 'react';
import { useRequirementProgress } from './useRequirementProgress';
import { useLicoesConcluidas } from './useLicoesConcluidas';
import { useVeredas } from './useVeredas';
import { montarResumoEHistoria } from '../lib/gamification';
import { contagensDasCuriosidades, janelaDoAniversario, type EntradaDasCuriosidades } from '../lib/curiosidades';
import { diaEmBrasilia } from '../lib/ofensiva';
import type { ResumoDoDesbravador } from '../lib/insignias';
import type { ProgressoDaPessoa } from '../lib/faixa/lugarVazio';

/**
 * O que a Faixa sabe da pessoa para dizer o que falta em cada lugar vazio.
 *
 * Quatro fontes, e nenhuma nova: o progresso por requisito e as lições feitas
 * (as mesmas do painel), o percurso das veredas (o mesmo da tela da vereda) e
 * o resumo das insígnias (o mesmo que `evaluateBadges` lê). Cada parte entra
 * quando chega — o cartão aberto antes disso diz o que é a peça e como se
 * conquista, e só ganha os números depois. Esperar tudo para abrir a Faixa
 * deixaria a tela inteira parada por causa de um cartão que talvez nem abra.
 */
export function useProgressoDaFaixa(userId: string | undefined): ProgressoDaPessoa {
  const { progress, loading: carregandoProgresso } = useRequirementProgress(userId);
  const { licoesFeitas, loading: carregandoLicoes } = useLicoesConcluidas(userId);
  const { percursoDe, carregando: carregandoVeredas } = useVeredas(userId);
  const [resumo, setResumo] = useState<{ resumo: ResumoDoDesbravador; historia: EntradaDasCuriosidades }>();

  useEffect(() => {
    if (!userId) return;
    let vivo = true;
    montarResumoEHistoria(userId).then(r => { if (vivo) setResumo(r); }, () => { /* sem números, o cartão diz o que dizia */ });
    return () => { vivo = false; };
  }, [userId]);

  const hoje = diaEmBrasilia();
  const curiosidades = useMemo(() => (resumo ? contagensDasCuriosidades(resumo.historia, hoje) : undefined), [resumo, hoje]);
  const aniversario = useMemo(() => (resumo ? janelaDoAniversario(resumo.historia, hoje) : undefined), [resumo, hoje]);

  return {
    hoje,
    progress: !userId || carregandoProgresso ? undefined : progress,
    licoesFeitas: !userId || carregandoLicoes ? undefined : licoesFeitas,
    /* Enquanto carrega, `useVeredas` responde "concluída" a tudo, de propósito
       — ver lá. Aqui o certo é o contrário: não dizer nada. */
    percursoDe: !userId || carregandoVeredas ? undefined : percursoDe,
    resumo: resumo?.resumo,
    curiosidades,
    aniversario,
  };
}
