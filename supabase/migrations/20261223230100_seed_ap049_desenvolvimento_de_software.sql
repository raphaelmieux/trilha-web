/*
  Registra a especialidade AP049 — Desenvolvimento de Software no banco.

  O currículo em TypeScript descreve a trilha para a tela; o banco guarda o
  progresso, e ele referencia requirements(id) e lessons(id). Sem estas
  linhas, getRequirementId devolve nulo para todo código AP049, o upsert de
  progresso não acontece, e o laboratório comemora sem ter gravado nada.

  Este arquivo sai um push antes da tela, pela regra de sempre: a trilha
  continua anunciada no currículo enquanto ele corre no `supabase.yml`, e as
  linhas existem no banco sem nenhuma tela que as mostre, que é inofensivo.

  São 16 requisitos, os do documento oficial
  (`public/curriculum files/AP049 Desenvolvimento de Software.pdf`), na ordem
  dele. Os requisitos sem subitens ganham o ".1", como em todas as trilhas, e
  as letras das alíneas dos itens 3 e 4 ficam de fora: o código guarda o
  número, e o número é o que o relatório cita.

  Os módulos agrupam pelo assunto, e não pela ordem da folha. O item 4 é uma
  lista de termos soltos, e cada termo entra onde ele explica alguma coisa:
  base de dados ao lado do que o software faz com a informação, código binário
  e compilação ao lado da linguagem, fluxograma ao lado da programação
  estruturada e escopo ao lado da funcional.

  Tudo por ON CONFLICT, re-executável quantas vezes for preciso.
*/

DO $$
DECLARE
  v_versao uuid;
  v_ap049 uuid;
  v_mod uuid;
BEGIN
  INSERT INTO curriculum_versions (code, name, version, is_published)
  VALUES ('desenvolvimento-de-software', 'Trilha.Web() — Desenvolvimento de Software', '1.0', true)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  RETURNING id INTO v_versao;

  INSERT INTO specialties (curriculum_version_id, code, name, level, description, sort_order)
  VALUES (v_versao, 'AP049', 'Desenvolvimento de Software', 'avancado',
          'Levar um sistema do problema ao programa: o que o software faz com a informação, os estudos de programação, os passos e as fases de um projeto, os diagramas da UML e uma sprint planejada com Scrum.', 11)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, level = EXCLUDED.level
  RETURNING id INTO v_ap049;

  -- ── Requisitos ────────────────────────────────────────────────────────
  INSERT INTO requirements (specialty_id, code, title, description, type, sort_order) VALUES
  (v_ap049, 'AP049-1.1', 'Software', 'Citar o que é um software e quais as suas funcionalidades para o controle e manipulação das informações.', 'theory', 1),

  (v_ap049, 'AP049-2.1', 'Linguagem de programação', 'Definir linguagem de programação e descobrir a diferença entre programação de alto e baixo nível.', 'theory', 2),

  (v_ap049, 'AP049-3.1', 'Programação estruturada', 'Definir programação estruturada.', 'theory', 3),
  (v_ap049, 'AP049-3.2', 'Programação funcional', 'Definir programação funcional.', 'theory', 4),
  (v_ap049, 'AP049-3.3', 'Programação orientada a objetos', 'Definir programação orientada a objetos.', 'theory', 5),
  (v_ap049, 'AP049-3.4', 'Programação orientada a eventos', 'Definir programação orientada a eventos.', 'theory', 6),

  (v_ap049, 'AP049-4.1', 'Código binário', 'Definir código binário.', 'theory', 7),
  (v_ap049, 'AP049-4.2', 'Escopo', 'Definir escopo.', 'theory', 8),
  (v_ap049, 'AP049-4.3', 'Fluxograma', 'Definir fluxograma.', 'theory', 9),
  (v_ap049, 'AP049-4.4', 'Programação', 'Definir programação.', 'theory', 10),
  (v_ap049, 'AP049-4.5', 'Base de dados', 'Definir base de dados.', 'theory', 11),
  (v_ap049, 'AP049-4.6', 'Compilação', 'Definir compilação.', 'theory', 12),

  (v_ap049, 'AP049-5.1', 'Passos para criar um software', 'Saber quais os principais passos para se criar um software.', 'theory', 13),

  (v_ap049, 'AP049-6.1', 'UML', 'Descrever o uso da UML para as fases de desenvolvimento de um software.', 'mixed', 14),

  (v_ap049, 'AP049-7.1', 'Desenvolvimento ágil', 'Que técnicas são mais bem aplicadas em desenvolvimento ágil? Apresentar um estudo de caso sobre essa técnica.', 'mixed', 15),

  (v_ap049, 'AP049-8.1', 'RUP', 'Em quais projetos de desenvolvimento é possível aplicar o RUP e quais são suas fases.', 'theory', 16)
  ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, type = EXCLUDED.type;

  -- ── Módulos ───────────────────────────────────────────────────────────
  INSERT INTO modules (specialty_id, code, title, description, sort_order) VALUES
  (v_ap049, 'AP049.1', 'Software e programação', 'O que é software e o que ele faz com a informação, o que é programar, e o caminho do código à máquina.', 1),
  (v_ap049, 'AP049.2', 'Os estudos de programação', 'Programação estruturada, funcional, orientada a objetos e orientada a eventos, com o fluxograma e o escopo que elas usam.', 2),
  (v_ap049, 'AP049.3', 'Do problema ao software', 'Os passos para criar um software, e o RUP: em que projeto ele cabe e em que fases ele divide o trabalho.', 3),
  (v_ap049, 'AP049.4', 'A UML', 'Os diagramas da UML em cada fase do desenvolvimento, e os de um sistema do clube desenhados à mão.', 4),
  (v_ap049, 'AP049.5', 'Desenvolvimento ágil', 'As técnicas do desenvolvimento ágil, uma sprint de um projeto do clube planejada com Scrum, e o estudo de caso dela.', 5),
  (v_ap049, 'AP049.F', 'Avaliação Final', 'A prova que fecha a trilha, com questões de todos os requisitos.', 6)
  ON CONFLICT (specialty_id, code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

  -- ── Módulo 1: software, programação, binário e compilação ─────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap049 AND code = 'AP049.1';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP049.1-L1', 'O que é software, e o que ele faz com a informação', 'theory',
   '{"requirementCodes":["AP049-1.1","AP049-4.5"]}', 1),
  (v_mod, 'AP049.1-L2', 'Programação e linguagem de programação', 'theory',
   '{"requirementCodes":["AP049-4.4","AP049-2.1"]}', 2),
  (v_mod, 'AP049.1-L3', 'Do código binário à compilação', 'theory',
   '{"requirementCodes":["AP049-4.1","AP049-4.6"]}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 2: os estudos de programação ───────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap049 AND code = 'AP049.2';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP049.2-L1', 'Fluxograma e programação estruturada', 'theory',
   '{"requirementCodes":["AP049-4.3","AP049-3.1"]}', 1),
  (v_mod, 'AP049.2-L2', 'Escopo e programação funcional', 'theory',
   '{"requirementCodes":["AP049-4.2","AP049-3.2"]}', 2),
  (v_mod, 'AP049.2-L3', 'Programação orientada a objetos e a eventos', 'theory',
   '{"requirementCodes":["AP049-3.3","AP049-3.4"]}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 3: os passos e o RUP ───────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap049 AND code = 'AP049.3';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP049.3-L1', 'Os passos para criar um software', 'theory',
   '{"requirementCodes":["AP049-5.1"]}', 1),
  (v_mod, 'AP049.3-L2', 'O RUP: em que projeto, e em que fases', 'theory',
   '{"requirementCodes":["AP049-8.1"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 4: a UML ───────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap049 AND code = 'AP049.4';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP049.4-L1', 'A UML em cada fase do desenvolvimento', 'theory',
   '{"requirementCodes":["AP049-6.1"]}', 1),
  (v_mod, 'AP049.4-L2', 'Desenhando os diagramas do sistema do clube', 'lab',
   '{"requirementCodes":["AP049-6.1"],"labType":"uml_do_clube"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 5: o ágil, a sprint e o estudo de caso ─────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap049 AND code = 'AP049.5';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP049.5-L1', 'As técnicas do desenvolvimento ágil', 'theory',
   '{"requirementCodes":["AP049-7.1"]}', 1),
  (v_mod, 'AP049.5-L2', 'Planejando a sprint do projeto do clube', 'lab',
   '{"requirementCodes":["AP049-7.1"],"labType":"sprint_do_clube"}', 2),
  (v_mod, 'AP049.5-L3', 'Escrevendo o estudo de caso da sprint', 'lab',
   '{"requirementCodes":["AP049-7.1"],"labType":"estudo_de_caso_agil"}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── A avaliação final ─────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap049 AND code = 'AP049.F';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP049.F-L1', 'Avaliação Final de Desenvolvimento de Software', 'final',
   '{"requirementCodes":[],"labType":"final_exam"}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;
END $$;
