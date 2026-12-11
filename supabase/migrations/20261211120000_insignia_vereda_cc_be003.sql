/*
  A insígnia da vereda CC-BE003 Java, e a dos seus oito laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-be003` vira
  `vereda_ccbe003`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccbe003', 'Vereda CC-BE003 Java',
   'Percorreu a vereda CC-BE003 Java até o fim.',
   'route', 'excursionista', 170),
  ('lab_vereda_ccbe003_m1lab', 'O primeiro programa do clube',
   'Concluiu o laboratório “O primeiro programa do clube” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1333),
  ('lab_vereda_ccbe003_m2lab', 'O clube em quatro classes',
   'Concluiu o laboratório “O clube em quatro classes” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1334),
  ('lab_vereda_ccbe003_m3lab', 'O caixa trancado',
   'Concluiu o laboratório “O caixa trancado” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1335),
  ('lab_vereda_ccbe003_m4lab', 'Desbravadores e conselheiros',
   'Concluiu o laboratório “Desbravadores e conselheiros” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1336),
  ('lab_vereda_ccbe003_m5lab', 'Os pontos da unidade',
   'Concluiu o laboratório “Os pontos da unidade” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1337),
  ('lab_vereda_ccbe003_m6lab', 'A inscrição no acampamento',
   'Concluiu o laboratório “A inscrição no acampamento” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1338),
  ('lab_vereda_ccbe003_m7lab', 'O driver do banco',
   'Concluiu o laboratório “O driver do banco” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1339),
  ('lab_vereda_ccbe003_m8lab', 'Os membros guardados',
   'Concluiu o laboratório “Os membros guardados” da vereda CC-BE003 Java.',
   'lab', 'pioneiro', 1340)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
