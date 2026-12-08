/*
  A insígnia da vereda CC-BE001 Node, e a dos seus nove laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-be001` vira
  `vereda_ccbe001`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccbe001', 'Vereda CC-BE001 Node',
   'Percorreu a vereda CC-BE001 Node até o fim.',
   'route', 'excursionista', 168),
  ('lab_vereda_ccbe001_m1lab', 'Olá, clube',
   'Concluiu o laboratório “Olá, clube” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1316),
  ('lab_vereda_ccbe001_m2lab', 'A lista dos membros',
   'Concluiu o laboratório “A lista dos membros” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1317),
  ('lab_vereda_ccbe001_m3lab', 'O corpo, o registro e o erro',
   'Concluiu o laboratório “O corpo, o registro e o erro” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1318),
  ('lab_vereda_ccbe001_m4lab', 'O código certo para cada resposta',
   'Concluiu o laboratório “O código certo para cada resposta” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1319),
  ('lab_vereda_ccbe001_m5lab', 'O cadastro que recusa',
   'Concluiu o laboratório “O cadastro que recusa” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1320),
  ('lab_vereda_ccbe001_m6lab', 'Alterar um membro',
   'Concluiu o laboratório “Alterar um membro” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1321),
  ('lab_vereda_ccbe001_m7lab', 'Os membros no banco',
   'Concluiu o laboratório “Os membros no banco” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1322),
  ('lab_vereda_ccbe001_m8lab', 'A chave da diretoria',
   'Concluiu o laboratório “A chave da diretoria” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1323),
  ('lab_vereda_ccbe001_m9lab', 'O API.md e a coleção',
   'Concluiu o laboratório “O API.md e a coleção” da vereda CC-BE001 Node.',
   'lab', 'pioneiro', 1324)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
