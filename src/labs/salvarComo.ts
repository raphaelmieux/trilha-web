/*
  O que a caixa Salvar como do Bloco de Notas faz com o nome digitado.

  Mora num arquivo próprio, sem React, porque é regra do programa e é lida de
  dois lados: pela janela (`blocoDeNotas.tsx`), que mostra a caixa, e pelo
  modelo do laboratório da AP063, que confere o que ficou na pasta. Escrita
  duas vezes, a janela salvaria um nome e a tarefa conferiria outro.

  ── O .txt que entra sozinho ─────────────────────────────────────────────
  Com "Documentos de texto (*.txt)" no tipo, o nome ganha .txt no fim — e
  `contato.html` vira `contato.html.txt`. É o que os guias descrevem, e não é
  igual em toda versão do programa; o gesto que funciona em qualquer uma é
  escolher "Todos os arquivos (*.*)", e é ele que a lição ensina.
*/

export type TipoAoSalvar = 'txt' | 'todos';

export const ROTULO_DO_TIPO: Record<TipoAoSalvar, string> = {
  txt: 'Documentos de texto (*.txt)',
  todos: 'Todos os arquivos (*.*)',
};

/** Os caracteres que o Windows não aceita num nome de arquivo. */
export const CARACTERES_PROIBIDOS = /[\\/:*?"<>|]/;

/**
 * O nome com que o arquivo fica no disco. Nome vazio vira o "Sem título" que o
 * programa propõe; com o tipo de texto, o .txt entra no fim de qualquer nome
 * que já não termine nele.
 */
export function nomeAoSalvar(digitado: string, tipo: TipoAoSalvar): string {
  const nome = digitado.trim() || 'Sem título';
  if (tipo === 'txt' && !/\.txt$/i.test(nome)) return `${nome}.txt`;
  return nome;
}
