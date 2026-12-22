/*
  A insígnia da vereda CC-SI005 Projeto de Sistema, e a dos seus nove
  laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-si005` vira
  `vereda_ccsi005`. A linha na tabela continua sendo à mão, e sem ela a
  insígnia é ignorada em silêncio — sem erro, sem prêmio.

  Sai no mesmo push que abre a vereda, pela exceção escrita desde a migration
  da CC-ES003: `estante.test.ts` cobra que toda insígnia semeada tenha lugar na
  estante, e o lugar da vereda sai de `veredasAbertas()`. A janela em que o
  `deploy.yml` termina antes do `supabase.yml` não alcança ninguém: a vereda
  leva dezoito lições para ser concluída.

  A classe sai do tamanho: nove módulos, cada um com teoria e laboratório, são
  dezoito lições — Excursionista. Os nove laboratórios rendem a sua cada um,
  um patamar abaixo, com o título do laboratório como nome. Os de construção
  abrem na linguagem que a pessoa escolheu, e a insígnia é do laboratório, e
  não da linguagem: fazer em C++ ou em Rust rende a mesma. A vereda abre
  agora, então não há evento gravado de ninguém para conceder com data
  antiga.
*/

INSERT INTO badges (code, name, description, icon, tier, sort_order) VALUES
  ('vereda_ccsi005', 'Vereda CC-SI005 Projeto de Sistema',
   'Percorreu a vereda CC-SI005 Projeto de Sistema até o fim.',
   'route', 'excursionista', 178),
  ('lab_vereda_ccsi005_m1lab', 'A proposta da busca',
   'Concluiu o laboratório “A proposta da busca” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1403),
  ('lab_vereda_ccsi005_m2lab', 'As opções da busca',
   'Concluiu o laboratório “As opções da busca” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1404),
  ('lab_vereda_ccsi005_m3lab', 'Muitos nomes de uma vez',
   'Concluiu o laboratório “Muitos nomes de uma vez” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1405),
  ('lab_vereda_ccsi005_m4lab', 'A busca que não cai',
   'Concluiu o laboratório “A busca que não cai” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1406),
  ('lab_vereda_ccsi005_m5lab', 'A tabela no lugar da lista',
   'Concluiu o laboratório “A tabela no lugar da lista” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1407),
  ('lab_vereda_ccsi005_m6lab', 'O vazamento da busca',
   'Concluiu o laboratório “O vazamento da busca” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1408),
  ('lab_vereda_ccsi005_m7lab', 'A tabela da medição',
   'Concluiu o laboratório “A tabela da medição” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1409),
  ('lab_vereda_ccsi005_m8lab', 'O repositório da busca',
   'Concluiu o laboratório “O repositório da busca” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1410),
  ('lab_vereda_ccsi005_m9lab', 'A apresentação ao examinador',
   'Concluiu o laboratório “A apresentação ao examinador” da vereda CC-SI005 Projeto de Sistema.',
   'lab', 'pioneiro', 1411)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
