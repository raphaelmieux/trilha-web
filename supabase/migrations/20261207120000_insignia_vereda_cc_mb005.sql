/*
  A insígnia da vereda CC-MB005 Projeto Mobile, e a dos seus dez laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-mb005` vira
  `vereda_ccmb005`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva vinte lições para ser concluída.

  A classe sai do tamanho: dez módulos, cada um com teoria e laboratório, são
  vinte lições — Guia. Os dez laboratórios rendem a sua cada um, um patamar
  abaixo, com o título do laboratório como nome. A vereda abre agora, então
  não há evento gravado de ninguém para conceder com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccmb005', 'Vereda CC-MB005 Projeto Mobile',
   'Percorreu a vereda CC-MB005 Projeto Mobile até o fim.',
   'route', 'guia', 167),
  ('lab_vereda_ccmb005_m1lab', 'A proposta do aplicativo',
   'Concluiu o laboratório “A proposta do aplicativo” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1306),
  ('lab_vereda_ccmb005_m2lab', 'As quatro telas das Saídas',
   'Concluiu o laboratório “As quatro telas das Saídas” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1307),
  ('lab_vereda_ccmb005_m3lab', 'As anotações de cada feriado',
   'Concluiu o laboratório “As anotações de cada feriado” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1308),
  ('lab_vereda_ccmb005_m4lab', 'Os feriados da BrasilAPI',
   'Concluiu o laboratório “Os feriados da BrasilAPI” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1309),
  ('lab_vereda_ccmb005_m5lab', 'As Saídas no acampamento',
   'Concluiu o laboratório “As Saídas no acampamento” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1310),
  ('lab_vereda_ccmb005_m6lab', 'O aviso do feriado',
   'Concluiu o laboratório “O aviso do feriado” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1311),
  ('lab_vereda_ccmb005_m7lab', 'As Saídas no tablet',
   'Concluiu o laboratório “As Saídas no tablet” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1312),
  ('lab_vereda_ccmb005_m8lab', 'As Saídas no celular da Ana',
   'Concluiu o laboratório “As Saídas no celular da Ana” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1313),
  ('lab_vereda_ccmb005_m9lab', 'O repositório das Saídas',
   'Concluiu o laboratório “O repositório das Saídas” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1314),
  ('lab_vereda_ccmb005_m10lab', 'O teste das Saídas',
   'Concluiu o laboratório “O teste das Saídas” da vereda CC-MB005 Projeto Mobile.',
   'lab', 'excursionista', 1315)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
