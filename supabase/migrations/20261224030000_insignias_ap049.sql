/*
  As insígnias da AP049 Desenvolvimento de Software: a da trilha e as dos três
  laboratórios.

  O critério mora em src/lib/insignias.ts — o código da trilha nasce de
  `codigoDaInsigniaDaTrilha`, e os dos laboratórios de `LABORATORIOS` —; sem a
  linha aqui, a insígnia é ignorada sem erro e sem prêmio.

  Elas entram no mesmo push que abre a trilha, e não antes: o seed
  (20261223230100) já aplicou, e a estante só reserva lugar para trilha aberta.
  Semear um push antes reprovaria `estante.test.ts` com a insígnia no banco e
  nenhum lugar para ela — a mesma exceção de sempre.

  A trilha é `avancado`, e por isso a insígnia dela é `lider` e a dos
  laboratórios, pela régua de `classeDoLaboratorio`, `pioneiro`.
  `insignias.test.ts` confere as duas, e não à mão.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('ap049_complete', 'Trilha AP049 Desenvolvimento de Software', 'Concluiu todos os requisitos da especialidade AP049 Desenvolvimento de Software.', 'trophy', 'lider', 157),
  ('lab_uml_do_clube', 'Sistema modelado', 'Desenhou em UML o empréstimo do almoxarifado: quem usa o sistema e o que ele guarda.', 'lab', 'pioneiro', 158),
  ('lab_sprint_do_clube', 'Sprint conduzida', 'Conduziu uma sprint em Scrum, da planning à retrospectiva, com o pronto que é pronto.', 'lab', 'pioneiro', 159),
  ('lab_estudo_de_caso_agil', 'Estudo de caso', 'Escreveu o estudo de caso da sprint: o contexto, a técnica, como foi, o resultado e o que se aprendeu.', 'lab', 'pioneiro', 160)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
