/*
  A insígnia da vereda CC-BE002 C#, e a dos seus oito laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-be002` vira
  `vereda_ccbe002`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccbe002', 'Vereda CC-BE002 C#',
   'Percorreu a vereda CC-BE002 C# até o fim.',
   'route', 'excursionista', 169),
  ('lab_vereda_ccbe002_m1lab', 'A ficha de quem chega',
   'Concluiu o laboratório “A ficha de quem chega” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1325),
  ('lab_vereda_ccbe002_m2lab', 'O Membro do clube',
   'Concluiu o laboratório “O Membro do clube” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1326),
  ('lab_vereda_ccbe002_m3lab', 'As atividades do mês',
   'Concluiu o laboratório “As atividades do mês” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1327),
  ('lab_vereda_ccbe002_m4lab', 'O caixa da unidade',
   'Concluiu o laboratório “O caixa da unidade” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1328),
  ('lab_vereda_ccbe002_m5lab', 'A API dos membros',
   'Concluiu o laboratório “A API dos membros” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1329),
  ('lab_vereda_ccbe002_m6lab', 'O repositório dos membros',
   'Concluiu o laboratório “O repositório dos membros” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1330),
  ('lab_vereda_ccbe002_m7lab', 'Os membros no banco',
   'Concluiu o laboratório “Os membros no banco” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1331),
  ('lab_vereda_ccbe002_m8lab', 'A taxa do acampamento',
   'Concluiu o laboratório “A taxa do acampamento” da vereda CC-BE002 C#.',
   'lab', 'pioneiro', 1332)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
