/*
  A insígnia da vereda CC-BE005 R, e a dos seus nove laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-be005` vira
  `vereda_ccbe005`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezoito lições para ser concluída.

  A classe sai do tamanho: nove módulos, cada um com teoria e laboratório, são
  dezoito lições — Excursionista. Os nove laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. A vereda abre
  agora, então não há evento gravado de ninguém para conceder com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccbe005', 'Vereda CC-BE005 R',
   'Percorreu a vereda CC-BE005 R até o fim.',
   'route', 'excursionista', 172),
  ('lab_vereda_ccbe005_m1lab', 'Os municípios no R',
   'Concluiu o laboratório “Os municípios no R” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1351),
  ('lab_vereda_ccbe005_m2lab', 'A população dos municípios',
   'Concluiu o laboratório “A população dos municípios” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1352),
  ('lab_vereda_ccbe005_m3lab', 'A população em barras',
   'Concluiu o laboratório “A população em barras” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1353),
  ('lab_vereda_ccbe005_m4lab', 'População e PIB',
   'Concluiu o laboratório “População e PIB” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1354),
  ('lab_vereda_ccbe005_m5lab', 'Trinta municípios',
   'Concluiu o laboratório “Trinta municípios” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1355),
  ('lab_vereda_ccbe005_m6lab', 'Mais municípios, mais riqueza?',
   'Concluiu o laboratório “Mais municípios, mais riqueza?” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1356),
  ('lab_vereda_ccbe005_m7lab', 'O PIB pela população',
   'Concluiu o laboratório “O PIB pela população” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1357),
  ('lab_vereda_ccbe005_m8lab', 'A mesma conta em R',
   'Concluiu o laboratório “A mesma conta em R” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1358),
  ('lab_vereda_ccbe005_m9lab', 'A minha análise',
   'Concluiu o laboratório “A minha análise” da vereda CC-BE005 R.',
   'lab', 'pioneiro', 1359)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
