/*
  Onde mora o emblema de um código que tem Token.Web().

  Sem importação nenhuma, de propósito: o `Emblema` é desenhado em toda tela,
  e `certificados.ts` arrasta o currículo inteiro junto — o laço de ESM que já
  tirou o `LIMIAR_DOMINIO` de `progress.ts` não precisa de mais uma porta.

  ── Trilha e vereda continuam sem dicionário ─────────────────────────────
  O caminho delas sai do código, em `assets/specialties/<CODIGO>.png`, e arte
  nova não pede linha nenhuma aqui. Essa decisão não muda.

  ── O Mestrado oficial é a exceção, e é uma só ────────────────────────────
  O ME006 emite Token.Web() e não é trilha nem vereda: a arte dele é a dos
  Mestrados, em `assets/mestrados/`, que é onde a Faixa já a procurava. O
  painel inicial procurava em `specialties/`, não achava, e o `onError` do
  `Emblema` escondia a imagem — sobrava a moldura vazia ao lado do nome, sem
  erro em lugar nenhum. Copiar o arquivo para `specialties/` daria duas
  cópias da mesma arte, e a trava das formas acusaria uma arte sem percurso.
*/

/** Os Mestrados que emitem Token.Web(). Os da plataforma rendem só insígnia. */
export const MESTRADOS_COM_TOKEN: ReadonlySet<string> = new Set(['ME006']);

/** A arte de um Mestrado — o oficial e os da plataforma —, sem o `BASE_URL`. */
export const arteDoMestrado = (codigo: string) => `assets/mestrados/${codigo}.png`;

/** O emblema de quem tem Token.Web(): trilha, vereda ou o Mestrado oficial. Sem o `BASE_URL`. */
export function caminhoDoEmblema(codigo: string): string {
  return MESTRADOS_COM_TOKEN.has(codigo)
    ? arteDoMestrado(codigo)
    : `assets/specialties/${codigo}.png`;
}
