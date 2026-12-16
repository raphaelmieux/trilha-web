/*
  A insígnia da vereda CC-BE006 Projeto de Servidor, e a dos seus nove
  laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-be006` vira
  `vereda_ccbe006`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezoito lições para ser concluída.

  A classe sai do tamanho: nove módulos, cada um com teoria e laboratório, são
  dezoito lições — Excursionista. Os nove laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. Os laboratórios de
  construção abrem na linguagem que a pessoa escolheu, e a insígnia é do
  laboratório, e não da linguagem: fazer em Node ou em R rende a mesma. A
  vereda abre agora, então não há evento gravado de ninguém para conceder com
  data antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccbe006', 'Vereda CC-BE006 Projeto de Servidor',
   'Percorreu a vereda CC-BE006 Projeto de Servidor até o fim.',
   'route', 'excursionista', 173),
  ('lab_vereda_ccbe006_m1lab', 'A proposta do projeto',
   'Concluiu o laboratório “A proposta do projeto” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1361),
  ('lab_vereda_ccbe006_m2lab', 'As rotas, ou a coleta',
   'Concluiu o laboratório “As rotas, ou a coleta” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1362),
  ('lab_vereda_ccbe006_m3lab', 'Validar, ou tratar',
   'Concluiu o laboratório “Validar, ou tratar” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1363),
  ('lab_vereda_ccbe006_m4lab', 'O banco e o que ele publica',
   'Concluiu o laboratório “O banco e o que ele publica” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1364),
  ('lab_vereda_ccbe006_m5lab', 'A chave fora do código',
   'Concluiu o laboratório “A chave fora do código” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1365),
  ('lab_vereda_ccbe006_m6lab', 'A falha de fora e o log',
   'Concluiu o laboratório “A falha de fora e o log” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1366),
  ('lab_vereda_ccbe006_m7lab', 'Três testes que passam',
   'Concluiu o laboratório “Três testes que passam” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1367),
  ('lab_vereda_ccbe006_m8lab', 'O repositório do projeto',
   'Concluiu o laboratório “O repositório do projeto” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1368),
  ('lab_vereda_ccbe006_m9lab', 'A apresentação ao examinador',
   'Concluiu o laboratório “A apresentação ao examinador” da vereda CC-BE006 Projeto de Servidor.',
   'lab', 'pioneiro', 1369)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
