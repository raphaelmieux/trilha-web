/*
  A insígnia da vereda CC-SI004 Rust, e a dos seus oito laboratórios.

  O critério nasce sozinho, de `codigoDaInsigniaDaVereda`: `cc-si004` vira
  `vereda_ccsi004`. A linha na tabela continua sendo à mão, e sem ela a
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
  ('vereda_ccsi004', 'Vereda CC-SI004 Rust',
   'Percorreu a vereda CC-SI004 Rust até o fim.',
   'route', 'excursionista', 177),
  ('lab_vereda_ccsi004_m1lab', 'As unidades pelo cargo',
   'Concluiu o laboratório “As unidades pelo cargo” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1395),
  ('lab_vereda_ccsi004_m2lab', 'A lista de inscritos',
   'Concluiu o laboratório “A lista de inscritos” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1396),
  ('lab_vereda_ccsi004_m3lab', 'Quem é membro',
   'Concluiu o laboratório “Quem é membro” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1397),
  ('lab_vereda_ccsi004_m4lab', 'A média das idades',
   'Concluiu o laboratório “A média das idades” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1398),
  ('lab_vereda_ccsi004_m5lab', 'O mural das unidades',
   'Concluiu o laboratório “O mural das unidades” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1399),
  ('lab_vereda_ccsi004_m6lab', 'Três recusas',
   'Concluiu o laboratório “Três recusas” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1400),
  ('lab_vereda_ccsi004_m7lab', 'A lista de chamada em Rust',
   'Concluiu o laboratório “A lista de chamada em Rust” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1401),
  ('lab_vereda_ccsi004_m8lab', 'A ferramenta clube',
   'Concluiu o laboratório “A ferramenta clube” da vereda CC-SI004 Rust.',
   'lab', 'pioneiro', 1402)
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name,
      description = EXCLUDED.description,
      icon = EXCLUDED.icon,
      tier = EXCLUDED.tier,
      sort_order = EXCLUDED.sort_order;
