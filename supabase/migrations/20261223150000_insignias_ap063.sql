/*
  As insígnias da AP063 Web Designer: a da trilha e as dos dois laboratórios.

  O critério mora em src/lib/insignias.ts — o código da trilha nasce de
  `codigoDaInsigniaDaTrilha`, e os dos laboratórios de `LABORATORIOS` —; sem a
  linha aqui, a insígnia é ignorada sem erro e sem prêmio.

  Elas entram no mesmo push que abre a trilha, e não antes: o seed
  (20261223120000) já aplicou, e a estante só reserva lugar para trilha aberta
  e para laboratório que existe numa lição. Semear um push antes reprovaria
  `estante.test.ts` com a insígnia no banco e nenhum lugar para ela — a mesma
  exceção de sempre.

  A trilha é `intermediario`, e por isso a insígnia dela é `excursionista` e a
  dos laboratórios, um degrau abaixo, `pesquisador`. `insignias.test.ts`
  confere contra `classeDaTrilha` e `classeDoLaboratorio`, e não à mão.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('ap063_complete', 'Trilha AP063 Web Designer', 'Concluiu todos os requisitos da especialidade AP063 Web Designer.', 'trophy', 'excursionista', 145),
  ('lab_apresentacao_de_ferramentas', 'Ferramentas apresentadas', 'Apresentou para que servem o Visual Studio Code e o Figma, um slide para cada um.', 'lab', 'pesquisador', 146),
  ('lab_pagina_no_bloco_de_notas', 'Página escrita à mão', 'Escreveu uma página no Bloco de Notas, salvou como .html e a abriu no navegador.', 'lab', 'pesquisador', 147)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
