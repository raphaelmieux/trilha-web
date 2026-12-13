/*
  A insígnia da vereda CC-BE004 Pandas, e a dos seus nove laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-be004` vira
  `vereda_ccbe004`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccbe004', 'Vereda CC-BE004 Pandas',
   'Percorreu a vereda CC-BE004 Pandas até o fim.',
   'route', 'excursionista', 171),
  ('lab_vereda_ccbe004_m1lab', 'Os municípios do Brasil',
   'Concluiu o laboratório “Os municípios do Brasil” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1341),
  ('lab_vereda_ccbe004_m2lab', 'O PIB das UFs',
   'Concluiu o laboratório “O PIB das UFs” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1342),
  ('lab_vereda_ccbe004_m3lab', 'A lista e o Censo',
   'Concluiu o laboratório “A lista e o Censo” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1343),
  ('lab_vereda_ccbe004_m4lab', 'Os municípios de Goiás',
   'Concluiu o laboratório “Os municípios de Goiás” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1344),
  ('lab_vereda_ccbe004_m5lab', 'O município sem população',
   'Concluiu o laboratório “O município sem população” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1345),
  ('lab_vereda_ccbe004_m6lab', 'As regiões',
   'Concluiu o laboratório “As regiões” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1346),
  ('lab_vereda_ccbe004_m7lab', 'Três gráficos',
   'Concluiu o laboratório “Três gráficos” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1347),
  ('lab_vereda_ccbe004_m8lab', 'O gráfico do jornal',
   'Concluiu o laboratório “O gráfico do jornal” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1348),
  ('lab_vereda_ccbe004_m9lab', 'A análise dos municípios',
   'Concluiu o laboratório “A análise dos municípios” da vereda CC-BE004 Pandas.',
   'lab', 'pioneiro', 1349)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
