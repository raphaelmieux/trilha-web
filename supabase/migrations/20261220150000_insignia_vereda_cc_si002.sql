/*
  A insígnia da vereda CC-SI002 C++, e a dos seus oito laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-si002` vira
  `vereda_ccsi002`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezesseis lições para ser concluída.

  A classe sai do tamanho: oito módulos, cada um com teoria e laboratório, são
  dezesseis lições — Excursionista. Os oito laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. A vereda abre
  agora, então não há evento gravado de ninguém para conceder com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccsi002', 'Vereda CC-SI002 C++',
   'Percorreu a vereda CC-SI002 C++ até o fim.',
   'route', 'excursionista', 175),
  ('lab_vereda_ccsi002_m1lab', 'A gincana em C++',
   'Concluiu o laboratório “A gincana em C++” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1379),
  ('lab_vereda_ccsi002_m2lab', 'As unidades do clube',
   'Concluiu o laboratório “As unidades do clube” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1380),
  ('lab_vereda_ccsi002_m3lab', 'Os inscritos do campori',
   'Concluiu o laboratório “Os inscritos do campori” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1381),
  ('lab_vereda_ccsi002_m4lab', 'Os recordes do campori',
   'Concluiu o laboratório “Os recordes do campori” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1382),
  ('lab_vereda_ccsi002_m5lab', 'As fichas médicas',
   'Concluiu o laboratório “As fichas médicas” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1383),
  ('lab_vereda_ccsi002_m6lab', 'Os tempos da orientação',
   'Concluiu o laboratório “Os tempos da orientação” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1384),
  ('lab_vereda_ccsi002_m7lab', 'Quem já está inscrito?',
   'Concluiu o laboratório “Quem já está inscrito?” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1385),
  ('lab_vereda_ccsi002_m8lab', 'O portão do campori',
   'Concluiu o laboratório “O portão do campori” da vereda CC-SI002 C++.',
   'lab', 'pioneiro', 1386)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
