/*
  Registra a especialidade AP052 — Informática Programável no banco.

  O currículo em TypeScript descreve a trilha para a tela; o banco guarda o
  progresso, e ele referencia requirements(id) e lessons(id). Sem estas
  linhas, getRequirementId devolve nulo para todo código AP052, o upsert de
  progresso não acontece, e o laboratório comemora sem ter gravado nada.

  Este arquivo sai um push antes da tela, pela regra de sempre: a trilha
  continua anunciada no currículo enquanto ele corre no `supabase.yml`, e as
  linhas existem no banco sem nenhuma tela que as mostre, que é inofensivo.

  São 21 requisitos, os do documento oficial
  (`public/curriculum files/AP052 Informática Programável.pdf`), na ordem
  dele. Os requisitos 1, 2 e 4 não têm subitens e ganham o ".1", como em
  todas as trilhas: o código guarda o número, e o número é o que o relatório
  cita. As letras das alíneas do item 3 ficam de fora pelo mesmo motivo.

  A nota do topo da folha — quem tem certificado de um curso de programação
  está dispensado dos requisitos — não vira linha: ela não é um requisito a
  cumprir, é o jeito de não precisar deles, e quem confere o certificado é a
  liderança do clube, não a plataforma.

  Os módulos não seguem a ordem dos requisitos. A história das linguagens é o
  requisito 1, e ela só se lê depois de saber o que é compilador, geração e
  paradigma: a primeira linguagem compilada não diz nada a quem não sabe o que
  é compilar. Então os conceitos vêm antes, e a pesquisa depois.

  Tudo por ON CONFLICT, re-executável quantas vezes for preciso.
*/

DO $$
DECLARE
  v_versao uuid;
  v_ap052 uuid;
  v_mod uuid;
BEGIN
  INSERT INTO curriculum_versions (code, name, version, is_published)
  VALUES ('informatica-programavel', 'Trilha.Web() — Informática Programável', '1.0', true)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  RETURNING id INTO v_versao;

  INSERT INTO specialties (curriculum_version_id, code, name, level, description, sort_order)
  VALUES (v_versao, 'AP052', 'Informática Programável', 'intermediario',
          'Fazer o computador executar o que se escreveu: a lógica, o caminho do código fonte ao código de máquina, os jeitos de organizar um programa, a história das linguagens e um programa de verdade para o clube.', 10)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, level = EXCLUDED.level
  RETURNING id INTO v_ap052;

  -- ── Requisitos ────────────────────────────────────────────────────────
  INSERT INTO requirements (specialty_id, code, title, description, type, sort_order) VALUES
  (v_ap052, 'AP052-1.1', 'História das linguagens de programação', 'Pesquisar a história das linguagens de programação e apresentar um relatório com os resultados obtidos.', 'mixed', 1),

  (v_ap052, 'AP052-2.1', 'Lógica de programação', 'Definir lógica de programação.', 'theory', 2),

  (v_ap052, 'AP052-3.1', 'Código fonte', 'Definir e conceituar código fonte.', 'theory', 3),
  (v_ap052, 'AP052-3.2', 'Código de máquina', 'Definir e conceituar código de máquina.', 'theory', 4),
  (v_ap052, 'AP052-3.3', 'Compiladores', 'Definir e conceituar compiladores.', 'theory', 5),
  (v_ap052, 'AP052-3.4', 'Interpretadores', 'Definir e conceituar interpretadores.', 'theory', 6),
  (v_ap052, 'AP052-3.5', 'Programação linear', 'Definir e conceituar programação linear.', 'theory', 7),
  (v_ap052, 'AP052-3.6', 'Programação modular', 'Definir e conceituar programação modular.', 'theory', 8),
  (v_ap052, 'AP052-3.7', 'Programação estruturada', 'Definir e conceituar programação estruturada.', 'theory', 9),
  (v_ap052, 'AP052-3.8', 'Programação orientada a objetos', 'Definir e conceituar programação orientada a objetos.', 'theory', 10),
  (v_ap052, 'AP052-3.9', 'Estruturas de tipos', 'Definir e conceituar estruturas de tipos.', 'theory', 11),
  (v_ap052, 'AP052-3.10', 'Programação de alto nível', 'Definir e conceituar programação de alto nível.', 'theory', 12),
  (v_ap052, 'AP052-3.11', 'Programação de médio nível', 'Definir e conceituar programação de médio nível.', 'theory', 13),
  (v_ap052, 'AP052-3.12', 'Programação de baixo nível', 'Definir e conceituar programação de baixo nível.', 'theory', 14),
  (v_ap052, 'AP052-3.13', 'Gerações de linguagens', 'Quantas gerações de linguagens existem e quais são elas.', 'theory', 15),
  (v_ap052, 'AP052-3.14', 'Linguagem compilada', 'Definir e conceituar linguagem compilada.', 'theory', 16),
  (v_ap052, 'AP052-3.15', 'Linguagem de script', 'Definir e conceituar linguagem de script.', 'theory', 17),
  (v_ap052, 'AP052-3.16', 'Linguagem interpretada', 'Definir e conceituar linguagem interpretada.', 'theory', 18),
  (v_ap052, 'AP052-3.17', 'Paradigma de programação', 'Definir e conceituar paradigma de programação.', 'theory', 19),
  (v_ap052, 'AP052-3.18', 'Sintaxe de linguagens de programação', 'Definir e conceituar sintaxe de linguagens de programação.', 'theory', 20),

  (v_ap052, 'AP052-4.1', 'Um software útil', 'Programar um software que possa ser útil para alguma atividade do seu clube, igreja ou região.', 'practice', 21)
  ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, type = EXCLUDED.type;

  -- ── Módulos ───────────────────────────────────────────────────────────
  INSERT INTO modules (specialty_id, code, title, description, sort_order) VALUES
  (v_ap052, 'AP052.1', 'Da ideia ao código', 'Lógica de programação, o código fonte que se escreve, a sintaxe que ele obedece e o código de máquina em que ele vira.', 1),
  (v_ap052, 'AP052.2', 'Quem traduz o programa', 'Compiladores e interpretadores, e o que eles fazem de uma linguagem compilada, interpretada ou de script.', 2),
  (v_ap052, 'AP052.3', 'Níveis, gerações e tipos', 'O quanto uma linguagem está perto da máquina ou da pessoa, as gerações em que elas se dividem e os tipos com que guardam os dados.', 3),
  (v_ap052, 'AP052.4', 'Os jeitos de organizar um programa', 'O que é um paradigma, e a programação linear, estruturada, modular e orientada a objetos.', 4),
  (v_ap052, 'AP052.5', 'A história das linguagens', 'De onde vieram as linguagens de programação, uma pesquisa em sites especializados e o relatório dela.', 5),
  (v_ap052, 'AP052.6', 'Um programa para o clube', 'Escolher uma tarefa do clube, da igreja ou da região que um programa resolve, e escrever esse programa.', 6),
  (v_ap052, 'AP052.F', 'Avaliação Final', 'A prova que fecha a trilha, com questões de todos os requisitos.', 7)
  ON CONFLICT (specialty_id, code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

  -- ── Módulo 1: lógica, código fonte, sintaxe e código de máquina ───────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.1';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.1-L1', 'O que é lógica de programação', 'theory',
   '{"requirementCodes":["AP052-2.1"]}', 1),
  (v_mod, 'AP052.1-L2', 'Código fonte, sintaxe e código de máquina', 'theory',
   '{"requirementCodes":["AP052-3.1","AP052-3.18","AP052-3.2"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 2: compiladores, interpretadores e o que eles fazem ────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.2';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.2-L1', 'Compiladores e interpretadores', 'theory',
   '{"requirementCodes":["AP052-3.3","AP052-3.4"]}', 1),
  (v_mod, 'AP052.2-L2', 'Linguagem compilada, interpretada e de script', 'theory',
   '{"requirementCodes":["AP052-3.14","AP052-3.16","AP052-3.15"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 3: níveis, gerações e tipos ────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.3';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.3-L1', 'Alto, médio e baixo nível', 'theory',
   '{"requirementCodes":["AP052-3.10","AP052-3.11","AP052-3.12"]}', 1),
  (v_mod, 'AP052.3-L2', 'As gerações das linguagens', 'theory',
   '{"requirementCodes":["AP052-3.13"]}', 2),
  (v_mod, 'AP052.3-L3', 'Estruturas de tipos', 'theory',
   '{"requirementCodes":["AP052-3.9"]}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 4: paradigmas ──────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.4';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.4-L1', 'Paradigma, programação linear e estruturada', 'theory',
   '{"requirementCodes":["AP052-3.17","AP052-3.5","AP052-3.7"]}', 1),
  (v_mod, 'AP052.4-L2', 'Programação modular e orientada a objetos', 'theory',
   '{"requirementCodes":["AP052-3.6","AP052-3.8"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 5: a história, a pesquisa e o relatório ────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.5';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.5-L1', 'Das válvulas ao Python: a história das linguagens', 'theory',
   '{"requirementCodes":["AP052-1.1"]}', 1),
  (v_mod, 'AP052.5-L2', 'Pesquisando a história das linguagens', 'lab',
   '{"requirementCodes":["AP052-1.1"],"labType":"pesquisa_das_linguagens"}', 2),
  (v_mod, 'AP052.5-L3', 'Escrevendo o relatório da pesquisa', 'lab',
   '{"requirementCodes":["AP052-1.1"],"labType":"relatorio_das_linguagens"}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 6: o programa para o clube ─────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.6';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.6-L1', 'Um programa que o clube usaria', 'theory',
   '{"requirementCodes":["AP052-4.1"]}', 1),
  (v_mod, 'AP052.6-L2', 'Programando um software para o clube', 'lab',
   '{"requirementCodes":["AP052-4.1"],"labType":"programa_para_o_clube"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── A avaliação final ─────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap052 AND code = 'AP052.F';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP052.F-L1', 'Avaliação Final de Informática Programável', 'final',
   '{"requirementCodes":[],"labType":"final_exam"}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;
END $$;
