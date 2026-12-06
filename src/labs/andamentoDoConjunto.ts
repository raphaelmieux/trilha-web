/**
 * Quanto falta numa tarefa de "marque exatamente estes".
 *
 * Várias lições cobram um conjunto igual — os indícios de uma mensagem, as
 * exigências da gráfica, as cores que mudam no papel, as perguntas do
 * recorte, as pessoas do público —, e por conjunto igual de propósito:
 * "contém" deixaria marcar tudo passar. O custo disso era a tarefa vermelha
 * sem dizer nada, e quem tinha marcado quatro certas e uma a mais não sabia se
 * faltava, se sobrava, ou se a lição estava quebrada.
 *
 * O andamento conta, e não nomeia: diz quantas sobram e quantas faltam, para a
 * pessoa reler as explicações das que marcou. Nomear qual sobra seria dar a
 * resposta; não dizer nada era o que fazia gente desistir.
 */
export function andamentoDoConjunto<T>(marcados: readonly T[], certos: readonly T[]): string {
  if (!marcados.length) return 'nada marcado ainda';
  const sobram = marcados.filter(x => !certos.includes(x)).length;
  const faltam = certos.filter(x => !marcados.includes(x)).length;
  if (!sobram && !faltam) return 'confere';
  const partes = [
    sobram ? `${sobram} marcada${sobram > 1 ? 's' : ''} a mais` : '',
    faltam ? `falta${faltam > 1 ? 'm' : ''} ${faltam}` : '',
  ].filter(Boolean);
  return `${marcados.length} marcada${marcados.length > 1 ? 's' : ''} — ${partes.join(' e ')}`;
}
