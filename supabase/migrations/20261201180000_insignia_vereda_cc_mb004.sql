/*
  A insígnia da vereda CC-MB004 Swift.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-mb004` vira
  `vereda_ccmb004`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva catorze lições para ser concluída.

  A classe sai do tamanho: sete módulos, cada um com teoria e laboratório, são
  catorze lições — a faixa que vai até dezoito, Excursionista. Os sete
  laboratórios rendem a sua cada um, um patamar abaixo, com o título do
  laboratório como nome. A vereda abre agora, então não há evento gravado de
  ninguém para conceder com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccmb004', 'Vereda CC-MB004 Swift',
   'Percorreu a vereda CC-MB004 Swift até o fim.',
   'route', 'excursionista', 166),
  ('lab_vereda_ccmb004_m1lab', 'O crachá do acampamento',
   'Concluiu o laboratório “O crachá do acampamento” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1299),
  ('lab_vereda_ccmb004_m2lab', 'Fichas e unidades',
   'Concluiu o laboratório “Fichas e unidades” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1300),
  ('lab_vereda_ccmb004_m3lab', 'O placar da gincana',
   'Concluiu o laboratório “O placar da gincana” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1301),
  ('lab_vereda_ccmb004_m4lab', 'O primeiro projeto',
   'Concluiu o laboratório “O primeiro projeto” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1302),
  ('lab_vereda_ccmb004_m5lab', 'O quadro das unidades',
   'Concluiu o laboratório “O quadro das unidades” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1303),
  ('lab_vereda_ccmb004_m6lab', 'A chamada da unidade',
   'Concluiu o laboratório “A chamada da unidade” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1304),
  ('lab_vereda_ccmb004_m7lab', 'O placar da gincana no iPhone',
   'Concluiu o laboratório “O placar da gincana no iPhone” da vereda CC-MB004 Swift.',
   'lab', 'pioneiro', 1305)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
