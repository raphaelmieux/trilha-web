/*
  As insígnias da HM079 Desenho Vetorial: a da trilha e as dos oito
  laboratórios — as ferramentas do programa, os seis desenhos e a banca.

  O critério mora em src/lib/insignias.ts — o código da trilha nasce de
  `codigoDaInsigniaDaTrilha`, e os dos laboratórios de `LABORATORIOS` —; sem a
  linha aqui, a insígnia é ignorada sem erro e sem prêmio.

  Elas entram no mesmo push que abre a trilha, e não antes: o seed
  (20261224040000) já aplicou, e a estante só reserva lugar para trilha aberta.
  Semear um push antes reprovaria `estante.test.ts` com a insígnia no banco e
  nenhum lugar para ela — a mesma exceção de sempre.

  A trilha é `intermediario`, e por isso a insígnia dela é `excursionista` e a
  dos laboratórios, pela régua de `classeDoLaboratorio`, `pesquisador`.
  `insignias.test.ts` confere as duas, e não à mão. Os seis desenhos têm uma
  insígnia cada, embora o requisito peça três: quem fizer os seis ganha os
  seis, que é a decisão de oferecer todos.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('hm079_complete', 'Trilha HM079 Desenho Vetorial', 'Concluiu todos os requisitos da especialidade HM079 Desenho Vetorial.', 'trophy', 'excursionista', 161),
  ('lab_ferramentas_do_programa', 'Programa na mão', 'Mostrou vinte ferramentas e cinco atalhos do editor vetorial, e disse por que escolheu o programa.', 'lab', 'pesquisador', 162),
  ('lab_emblema_d1', 'Emblema D1 construído', 'Construiu o emblema D1 sobre guias e régua: o eixo, as alturas e as peças simétricas.', 'lab', 'pesquisador', 163),
  ('lab_desenho_a_mao_livre', 'Traço livre', 'Desenhou à mão livre com o lápis, alisou o traço e o mudou como vetor.', 'lab', 'pesquisador', 164),
  ('lab_animal_em_detalhe', 'Animal em detalhe', 'Deu ao animal olho com brilho, volume com sombra e luz, e partes que se repetem.', 'lab', 'pesquisador', 165),
  ('lab_cartaz_do_evento', 'Cartaz do evento', 'Fez o cartaz de um evento do clube que se lê de longe: o título, quando e onde, contraste e margem.', 'lab', 'pesquisador', 166),
  ('lab_rosto_vetorizado', 'Rosto vetorizado', 'Vetorizou a foto de um rosto com poucas cores e acertou um contorno à mão.', 'lab', 'pesquisador', 167),
  ('lab_emblema_do_clube', 'Emblema do clube', 'Desenhou o emblema do clube com o nome em curvas, pronto para o crachá e para a bandeira.', 'lab', 'pesquisador', 168),
  ('lab_banca_de_profissionais', 'Banca de profissionais', 'Levou três desenhos à banca, consertou os problemas e decidiu as sugestões, sabendo por quê.', 'lab', 'pesquisador', 169)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
