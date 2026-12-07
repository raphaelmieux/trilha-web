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

/**
 * Quanto falta numa tarefa de "classifique cada um".
 *
 * É a irmã do conjunto igual: dez colunas, seis usos, oito achados, cada um com
 * a sua resposta, e a tarefa só fica verde com todas certas. Vermelha sem dizer
 * nada, ela fazia quem tinha acertado nove de dez reler as dez e concluir que a
 * lição estava quebrada.
 *
 * Recebe, item por item, `undefined` para o que ainda não tem resposta e
 * `true` ou `false` para o que tem. Conta quantos conferem e quantos estão sem
 * resposta, e nunca diz quais: a pessoa volta às explicações de cada um, que é
 * onde está o que ela precisa reler. Dá para achar o errado trocando um de cada
 * vez e olhando a conta — e quem faz isso está relendo item por item, que é o
 * que a tarefa pede; o que a conta evita é a desistência.
 */
export function andamentoDaClassificacao(acertos: readonly (boolean | undefined)[]): string {
  const respondidos = acertos.filter(a => a !== undefined).length;
  if (!respondidos) return 'nada respondido ainda';
  const certos = acertos.filter(a => a === true).length;
  if (certos === acertos.length) return 'confere';
  const semResposta = acertos.length - respondidos;
  const conta = `${certos} de ${acertos.length} ${certos === 1 ? 'confere' : 'conferem'}`;
  return semResposta ? `${conta} — ${semResposta} sem resposta` : conta;
}

/** Um item da classificação: sem resposta enquanto ela for nula, e certo ou errado depois. */
export const acerto = (resposta: unknown, certa: boolean): boolean | undefined =>
  resposta === null || resposta === undefined ? undefined : certa;

/**
 * Quanto falta numa tarefa de "escolha N destas", quando há mais de N certas.
 *
 * O conjunto exato não serve aqui: das quatro vantagens verdadeiras a tarefa
 * pede três, e "falta 1" para quem escolheu três certas seria mentira. A conta
 * é de quantas foram escolhidas contra quantas se pedem, e de quantas das
 * escolhidas não são o que a escolha diz — sem dizer quais.
 *
 * Recebe, para cada escolhida, se ela é mesmo do tipo em que foi posta.
 */
export function andamentoDaEscolha(escolhidas: readonly boolean[], pedidas: number, nome: string): string {
  if (!escolhidas.length) return 'nada marcado ainda';
  const erradas = escolhidas.filter(e => !e).length;
  if (!erradas && escolhidas.length === pedidas) return 'confere';
  const partes = [
    escolhidas.length > pedidas ? `${escolhidas.length - pedidas} a mais` : '',
    escolhidas.length < pedidas ? `falta${pedidas - escolhidas.length > 1 ? 'm' : ''} ${pedidas - escolhidas.length}` : '',
    erradas ? `${erradas} ${erradas > 1 ? 'não são' : 'não é'} ${nome}` : '',
  ].filter(Boolean);
  return `${escolhidas.length} de ${pedidas} — ${partes.join(' e ')}`;
}
