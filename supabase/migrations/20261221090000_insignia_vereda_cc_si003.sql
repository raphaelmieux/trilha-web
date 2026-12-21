/*
  A insígnia da vereda CC-SI003 Go, e a dos seus oito laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-si003` vira
  `vereda_ccsi003`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezesseis lições para ser concluída.

  A classe sai do tamanho: oito módulos, cada um com teoria e laboratório, são
  dezesseis lições — Excursionista. Os oito laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. O do projeto é um
  só para as duas modalidades: a insígnia é do laboratório, e não da escolha.
  A vereda abre agora, então não há evento gravado de ninguém para conceder
  com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccsi003', 'Vereda CC-SI003 Go',
   'Percorreu a vereda CC-SI003 Go até o fim.',
   'route', 'excursionista', 176),
  ('lab_vereda_ccsi003_m1lab', 'O binário das unidades',
   'Concluiu o laboratório “O binário das unidades” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1387),
  ('lab_vereda_ccsi003_m2lab', 'As idades da ficha',
   'Concluiu o laboratório “As idades da ficha” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1388),
  ('lab_vereda_ccsi003_m3lab', 'Os avisos às unidades',
   'Concluiu o laboratório “Os avisos às unidades” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1389),
  ('lab_vereda_ccsi003_m4lab', 'O placar pelo canal',
   'Concluiu o laboratório “O placar pelo canal” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1390),
  ('lab_vereda_ccsi003_m5lab', 'As presenças que somem',
   'Concluiu o laboratório “As presenças que somem” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1391),
  ('lab_vereda_ccsi003_m6lab', 'Os primos das duas maneiras',
   'Concluiu o laboratório “Os primos das duas maneiras” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1392),
  ('lab_vereda_ccsi003_m7lab', 'Um núcleo ou quatro',
   'Concluiu o laboratório “Um núcleo ou quatro” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1393),
  ('lab_vereda_ccsi003_m8lab', 'O projeto: ferramenta ou serviço',
   'Concluiu o laboratório “O projeto: ferramenta ou serviço” da vereda CC-SI003 Go.',
   'lab', 'pioneiro', 1394)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
