/*
  A insígnia da vereda CC-IE001 Bash, e a dos seus oito laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-ie001` vira
  `vereda_ccie001`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezesseis lições para ser concluída.

  A classe sai do tamanho: oito módulos, cada um com teoria e laboratório, são
  dezesseis lições — Excursionista. Os oito laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. A vereda abre
  agora, então não há evento gravado de ninguém para conceder com data
  antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccie001', 'Vereda CC-IE001 Bash',
   'Percorreu a vereda CC-IE001 Bash até o fim.',
   'route', 'excursionista', 179),
  ('lab_vereda_ccie001_m1lab', 'O relatório das fichas',
   'Concluiu o laboratório “O relatório das fichas” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1412),
  ('lab_vereda_ccie001_m2lab', 'Quantos de cada unidade',
   'Concluiu o laboratório “Quantos de cada unidade” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1413),
  ('lab_vereda_ccie001_m3lab', 'Os erros da semana',
   'Concluiu o laboratório “Os erros da semana” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1414),
  ('lab_vereda_ccie001_m4lab', 'Os contatos do clube',
   'Concluiu o laboratório “Os contatos do clube” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1415),
  ('lab_vereda_ccie001_m5lab', 'O resumo das fichas',
   'Concluiu o laboratório “O resumo das fichas” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1416),
  ('lab_vereda_ccie001_m6lab', 'O script que não rodava',
   'Concluiu o laboratório “O script que não rodava” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1417),
  ('lab_vereda_ccie001_m7lab', 'O resumo de segunda-feira',
   'Concluiu o laboratório “O resumo de segunda-feira” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1418),
  ('lab_vereda_ccie001_m8lab', 'A cópia de segurança das fichas',
   'Concluiu o laboratório “A cópia de segurança das fichas” da vereda CC-IE001 Bash.',
   'lab', 'pioneiro', 1419)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
