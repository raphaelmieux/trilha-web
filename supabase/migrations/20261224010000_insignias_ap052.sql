/*
  As insígnias da AP052 Informática Programável: a da trilha e as dos três
  laboratórios.

  O critério mora em src/lib/insignias.ts — o código da trilha nasce de
  `codigoDaInsigniaDaTrilha`, e os dos laboratórios de `LABORATORIOS` —; sem a
  linha aqui, a insígnia é ignorada sem erro e sem prêmio.

  Elas entram no mesmo push que abre a trilha, e não antes: o seed
  (20261223230000) já aplicou, e a estante só reserva lugar para trilha aberta.
  Semear um push antes reprovaria `estante.test.ts` com a insígnia no banco e
  nenhum lugar para ela — a mesma exceção de sempre.

  A trilha é `intermediario`, e por isso a insígnia dela é `excursionista` e a
  dos laboratórios, pela régua de `classeDoLaboratorio`, `pesquisador`.
  `insignias.test.ts` confere as duas, e não à mão.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('ap052_complete', 'Trilha AP052 Informática Programável', 'Concluiu todos os requisitos da especialidade AP052 Informática Programável.', 'trophy', 'excursionista', 153),
  ('lab_pesquisa_das_linguagens', 'Linguagens pesquisadas', 'Pesquisou a história das linguagens de programação e fez fichas com a fonte presa.', 'lab', 'pesquisador', 154),
  ('lab_relatorio_das_linguagens', 'História das linguagens', 'Escreveu o relatório da história das linguagens a partir das próprias fichas.', 'lab', 'pesquisador', 155),
  ('lab_programa_para_o_clube', 'Programa do clube', 'Programou o placar da gincana: soma as provas, aguenta o dado errado e diz quem ganhou.', 'lab', 'pesquisador', 156)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
