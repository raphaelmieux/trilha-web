/*
  A insígnia da vereda CC-IE003 Projeto de Implantação, e a dos seus nove
  laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-ie003` vira
  `vereda_ccie003`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezoito lições para ser concluída.

  A classe sai do tamanho: nove módulos, cada um com teoria e laboratório, são
  dezoito lições — Excursionista. Os nove laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. A vereda abre
  agora, então não há evento gravado de ninguém para conceder com data
  antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccie003', 'Vereda CC-IE003 Projeto de Implantação',
   'Percorreu a vereda CC-IE003 Projeto de Implantação até o fim.',
   'route', 'excursionista', 181),
  ('lab_vereda_ccie003_m1lab', 'O plano do almoxarifado',
   'Concluiu o laboratório “O plano do almoxarifado” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1429),
  ('lab_vereda_ccie003_m2lab', 'O almoxarifado no servidor',
   'Concluiu o laboratório “O almoxarifado no servidor” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1430),
  ('lab_vereda_ccie003_m3lab', 'A senha que foi parar no repositório',
   'Concluiu o laboratório “A senha que foi parar no repositório” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1431),
  ('lab_vereda_ccie003_m4lab', 'O almoxarifado pelo nome',
   'Concluiu o laboratório “O almoxarifado pelo nome” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1432),
  ('lab_vereda_ccie003_m5lab', 'A esteira que publica',
   'Concluiu o laboratório “A esteira que publica” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1433),
  ('lab_vereda_ccie003_m6lab', 'O código de barras',
   'Concluiu o laboratório “O código de barras” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1434),
  ('lab_vereda_ccie003_m7lab', 'A cópia da madrugada',
   'Concluiu o laboratório “A cópia da madrugada” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1435),
  ('lab_vereda_ccie003_m8lab', 'O servidor que sumiu',
   'Concluiu o laboratório “O servidor que sumiu” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1436),
  ('lab_vereda_ccie003_m9lab', 'A apresentação ao examinador',
   'Concluiu o laboratório “A apresentação ao examinador” da vereda CC-IE003 Projeto de Implantação.',
   'lab', 'pioneiro', 1437)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
