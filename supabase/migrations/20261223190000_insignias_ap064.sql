/*
  As insígnias da AP064 Web Designer, Avançado: a da trilha e as dos quatro
  laboratórios.

  O critério mora em src/lib/insignias.ts — o código da trilha nasce de
  `codigoDaInsigniaDaTrilha`, e os dos laboratórios de `LABORATORIOS` —; sem a
  linha aqui, a insígnia é ignorada sem erro e sem prêmio.

  Elas entram no mesmo push que abre a trilha, e não antes: o seed
  (20261223120100) já aplicou, e a estante só reserva lugar para trilha aberta.
  Semear um push antes reprovaria `estante.test.ts` com a insígnia no banco e
  nenhum lugar para ela — a mesma exceção de sempre.

  A trilha é `avancado`, e por isso a insígnia dela é `lider` e a dos
  laboratórios, um degrau abaixo, `pioneiro`. `insignias.test.ts` confere
  contra `classeDaTrilha` e `classeDoLaboratorio`, e não à mão.

  E o laboratório da AP063 muda de nome: era "Página escrita à mão", o mesmo
  do laboratório de HTML da AP035, e na Faixa os dois pins se chamavam igual.
  O código não muda, então ninguém perde o que conquistou.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('ap064_complete', 'Trilha AP064 Web Designer, Avançado', 'Concluiu todos os requisitos da especialidade AP064 Web Designer, Avançado.', 'trophy', 'lider', 148),
  ('lab_pagina_com_validacao', 'Formulário que confere', 'Escreveu uma página com menu, center e footer, e um formulário que confere o e-mail e avisa no fim.', 'lab', 'pioneiro', 149),
  ('lab_construtor_de_site', 'Página sem código', 'Montou a mesma página num construtor visual, exportou e a abriu no navegador.', 'lab', 'pioneiro', 150),
  ('lab_site_dinamico', 'Site que guarda', 'Fez o site do clube com servidor, cadastro com a senha protegida e formulário de contato.', 'lab', 'pioneiro', 151),
  ('lab_projeto_do_site', 'Projeto no papel', 'Escreveu o projeto do site do clube, da capa à conclusão, com o mapa, o domínio e o cronograma.', 'lab', 'pioneiro', 152),
  ('lab_pagina_no_bloco_de_notas', 'Página no Bloco de Notas', 'Escreveu uma página no Bloco de Notas, salvou como .html e a abriu no navegador.', 'lab', 'pesquisador', 147)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
