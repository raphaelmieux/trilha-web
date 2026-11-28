/*
  A insígnia da vereda CC-MB002 Flutter.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-mb002` vira
  `vereda_ccmb002`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva vinte lições para ser concluída.

  A classe sai do tamanho: dez módulos, cada um com teoria e laboratório, são
  vinte lições — a faixa que vai até vinte e cinco, Guia. Os dez laboratórios
  rendem a sua cada um, um patamar abaixo, com o título do laboratório como
  nome. A vereda abre agora, então não há evento gravado de ninguém para
  conceder com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccmb002', 'Vereda CC-MB002 Flutter',
   'Percorreu a vereda CC-MB002 Flutter até o fim.',
   'route', 'guia', 164),
  ('lab_vereda_ccmb002_m1lab', 'O primeiro aplicativo',
   'Concluiu o laboratório “O primeiro aplicativo” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1280),
  ('lab_vereda_ccmb002_m2lab', 'A árvore da ficha',
   'Concluiu o laboratório “A árvore da ficha” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1281),
  ('lab_vereda_ccmb002_m3lab', 'O quadro das unidades',
   'Concluiu o laboratório “O quadro das unidades” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1282),
  ('lab_vereda_ccmb002_m4lab', 'O placar da gincana',
   'Concluiu o laboratório “O placar da gincana” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1283),
  ('lab_vereda_ccmb002_m5lab', 'O cronômetro da prova',
   'Concluiu o laboratório “O cronômetro da prova” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1284),
  ('lab_vereda_ccmb002_m6lab', 'As especialidades do semestre',
   'Concluiu o laboratório “As especialidades do semestre” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1285),
  ('lab_vereda_ccmb002_m7lab', 'Os membros do clube',
   'Concluiu o laboratório “Os membros do clube” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1286),
  ('lab_vereda_ccmb002_m8lab', 'Os feriados do ano',
   'Concluiu o laboratório “Os feriados do ano” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1287),
  ('lab_vereda_ccmb002_m9lab', 'A ficha que não se perde',
   'Concluiu o laboratório “A ficha que não se perde” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1288),
  ('lab_vereda_ccmb002_m10lab', 'O aplicativo do clube',
   'Concluiu o laboratório “O aplicativo do clube” da vereda CC-MB002 Flutter.',
   'lab', 'excursionista', 1289)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
