/*
  A insígnia da vereda CC-IE002 Docker, e a dos seus nove laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-ie002` vira
  `vereda_ccie002`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccie002', 'Vereda CC-IE002 Docker',
   'Percorreu a vereda CC-IE002 Docker até o fim.',
   'route', 'excursionista', 180),
  ('lab_vereda_ccie002_m1lab', 'O nginx do clube',
   'Concluiu o laboratório “O nginx do clube” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1420),
  ('lab_vereda_ccie002_m2lab', 'O almoxarifado numa imagem',
   'Concluiu o laboratório “O almoxarifado numa imagem” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1421),
  ('lab_vereda_ccie002_m3lab', 'O relatório que reinstalava tudo',
   'Concluiu o laboratório “O relatório que reinstalava tudo” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1422),
  ('lab_vereda_ccie002_m4lab', 'O estoque que sumia',
   'Concluiu o laboratório “O estoque que sumia” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1423),
  ('lab_vereda_ccie002_m5lab', 'Do JSON para o YAML',
   'Concluiu o laboratório “Do JSON para o YAML” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1424),
  ('lab_vereda_ccie002_m6lab', 'O almoxarifado na web, com o banco',
   'Concluiu o laboratório “O almoxarifado na web, com o banco” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1425),
  ('lab_vereda_ccie002_m7lab', 'Quatro defeitos pelo log',
   'Concluiu o laboratório “Quatro defeitos pelo log” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1426),
  ('lab_vereda_ccie002_m8lab', 'O almoxarifado conferido a cada push',
   'Concluiu o laboratório “O almoxarifado conferido a cada push” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1427),
  ('lab_vereda_ccie002_m9lab', 'O almoxarifado para outra pessoa',
   'Concluiu o laboratório “O almoxarifado para outra pessoa” da vereda CC-IE002 Docker.',
   'lab', 'pioneiro', 1428)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
