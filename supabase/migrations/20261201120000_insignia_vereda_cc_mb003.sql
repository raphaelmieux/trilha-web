/*
  A insígnia da vereda CC-MB003 Kotlin.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-mb003` vira
  `vereda_ccmb003`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezoito lições para ser concluída.

  A classe sai do tamanho: nove módulos, cada um com teoria e laboratório, são
  dezoito lições — a faixa que vai até dezoito, Excursionista. Os nove
  laboratórios rendem a sua cada um, um patamar abaixo, com o título do
  laboratório como nome. A vereda abre agora, então não há evento gravado de
  ninguém para conceder com data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccmb003', 'Vereda CC-MB003 Kotlin',
   'Percorreu a vereda CC-MB003 Kotlin até o fim.',
   'route', 'excursionista', 165),
  ('lab_vereda_ccmb003_m1lab', 'O quadro da gincana',
   'Concluiu o laboratório “O quadro da gincana” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1290),
  ('lab_vereda_ccmb003_m2lab', 'O primeiro projeto',
   'Concluiu o laboratório “O primeiro projeto” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1291),
  ('lab_vereda_ccmb003_m3lab', 'O quadro das unidades',
   'Concluiu o laboratório “O quadro das unidades” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1292),
  ('lab_vereda_ccmb003_m4lab', 'A chamada da unidade',
   'Concluiu o laboratório “A chamada da unidade” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1293),
  ('lab_vereda_ccmb003_m5lab', 'A inscrição do acampamento',
   'Concluiu o laboratório “A inscrição do acampamento” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1294),
  ('lab_vereda_ccmb003_m6lab', 'A foto da ficha',
   'Concluiu o laboratório “A foto da ficha” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1295),
  ('lab_vereda_ccmb003_m7lab', 'O luxímetro da barraca',
   'Concluiu o laboratório “O luxímetro da barraca” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1296),
  ('lab_vereda_ccmb003_m8lab', 'O caderno da comparação',
   'Concluiu o laboratório “O caderno da comparação” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1297),
  ('lab_vereda_ccmb003_m9lab', 'O diário do acampamento',
   'Concluiu o laboratório “O diário do acampamento” da vereda CC-MB003 Kotlin.',
   'lab', 'pioneiro', 1298)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
