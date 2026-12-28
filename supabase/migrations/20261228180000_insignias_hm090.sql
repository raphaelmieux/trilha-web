/*
  As insígnias da HM090 Arte Digital: a da trilha e as dos sete laboratórios —
  a pesquisa da história, o relatório, as cinco obras e os quatro projetos.

  O critério mora em src/lib/insignias.ts — o código da trilha nasce de
  `codigoDaInsigniaDaTrilha`, e os dos laboratórios de `LABORATORIOS` —; sem a
  linha aqui, a insígnia é ignorada sem erro e sem prêmio.

  Elas entram no mesmo push que abre a trilha, e não antes: o seed
  (20261224060000) já aplicou, e a estante só reserva lugar para trilha aberta.
  Semear um push antes reprovaria `estante.test.ts` com a insígnia no banco e
  nenhum lugar para ela — a mesma exceção da HM079.

  A trilha é `intermediario`, como a HM079: a insígnia dela é `excursionista` e
  a dos laboratórios, pela régua de `classeDoLaboratorio`, `pesquisador`.
  `insignias.test.ts` confere as duas. Os quatro projetos têm uma insígnia cada,
  embora o requisito peça dois: quem fizer os quatro ganha os quatro, que é a
  decisão de oferecer todos.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('hm090_complete', 'Trilha HM090 Arte Digital', 'Concluiu todos os requisitos da especialidade HM090 Arte Digital.', 'trophy', 'excursionista', 170),
  ('lab_pesquisa_da_arte_digital', 'Arte digital pesquisada', 'Pesquisou a história da arte digital e fez fichas com a fonte presa.', 'lab', 'pesquisador', 171),
  ('lab_relatorio_da_arte_digital', 'História da arte digital', 'Escreveu o relatório da história da arte digital a partir das próprias fichas.', 'lab', 'pesquisador', 172),
  ('lab_obras_de_arte_digital', 'Cinco obras apresentadas', 'Apresentou cinco obras de arte digital com o autor, o ano, o tipo e a fonte oficial de cada uma.', 'lab', 'pesquisador', 173),
  ('lab_projeto_desenho_vetorial', 'Desenho de sua autoria', 'Fez um desenho vetorial todo seu, com uma curva feita à caneta, cores escolhidas e a assinatura.', 'lab', 'pesquisador', 174),
  ('lab_projeto_fotografia_digital', 'Foto tratada', 'Enquadrou e tratou uma foto que tirou, exportou sem apagar a original e contou o que fez.', 'lab', 'pesquisador', 175),
  ('lab_projeto_video_digital', 'Vídeo montado', 'Montou um vídeo seu com cenas aparadas, uma transição, o título e os créditos, e o exportou.', 'lab', 'pesquisador', 176),
  ('lab_projeto_animacao_digital', 'Animação quadro a quadro', 'Desenhou uma animação quadro a quadro com a casca de cebola e a exportou em GIF.', 'lab', 'pesquisador', 177)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
