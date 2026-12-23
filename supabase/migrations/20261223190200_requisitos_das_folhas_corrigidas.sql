/*
  Os requisitos que as folhas corrigidas mudaram.

  As treze folhas de trilha chegaram de novo, com erros de digitação
  consertados. Quase tudo era letra de item ("e)" no lugar de "c)") e
  espaço sobrando, que a plataforma nunca copiou. Duas mudanças chegam ao
  texto que ela mostra:

  - AP035-3.5: a folha antiga escrevia "<i><li>", e o seed leu dois
    elementos, "<i> e <li>". A corrigida escreve "<i></i>": o requisito é
    só o itálico. O laboratório de HTML deixou de cobrar o <li> junto.
  - AP064-1.1: "Web designer" virou "Web Designer", o nome da especialidade.

  Re-executável: são UPDATEs por código. `requisitosOficiais.test.ts` lê
  estas linhas e confere o currículo contra o título que fica.
*/

DO $$
BEGIN
  UPDATE requirements SET title = '<i>', description = 'Elemento i.' WHERE code = 'AP035-3.5';
  UPDATE requirements SET description = 'Ter a especialidade de Web Designer.' WHERE code = 'AP064-1.1';
END $$;
