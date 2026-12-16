/*
  A insígnia da vereda CC-SI001 C, e a dos seus nove laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-si001` vira
  `vereda_ccsi001`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccsi001', 'Vereda CC-SI001 C',
   'Percorreu a vereda CC-SI001 C até o fim.',
   'route', 'excursionista', 174),
  ('lab_vereda_ccsi001_m1lab', 'O primeiro programa em C',
   'Concluiu o laboratório “O primeiro programa em C” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1370),
  ('lab_vereda_ccsi001_m2lab', 'A contagem da gincana',
   'Concluiu o laboratório “A contagem da gincana” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1371),
  ('lab_vereda_ccsi001_m3lab', 'As notas da unidade',
   'Concluiu o laboratório “As notas da unidade” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1372),
  ('lab_vereda_ccsi001_m4lab', 'As idades do acampamento',
   'Concluiu o laboratório “As idades do acampamento” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1373),
  ('lab_vereda_ccsi001_m5lab', 'Quem é do clube',
   'Concluiu o laboratório “Quem é do clube” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1374),
  ('lab_vereda_ccsi001_m6lab', 'As contas da unidade',
   'Concluiu o laboratório “As contas da unidade” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1375),
  ('lab_vereda_ccsi001_m7lab', 'A lista do acampamento',
   'Concluiu o laboratório “A lista do acampamento” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1376),
  ('lab_vereda_ccsi001_m8lab', 'A lista de chamada',
   'Concluiu o laboratório “A lista de chamada” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1377),
  ('lab_vereda_ccsi001_m9lab', 'As inscrições do campori',
   'Concluiu o laboratório “As inscrições do campori” da vereda CC-SI001 C.',
   'lab', 'pioneiro', 1378)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
