/*
  Registra a especialidade AP063 — Web Designer no banco.

  O currículo em TypeScript descreve a trilha para a tela; o banco guarda o
  progresso, e ele referencia requirements(id) e lessons(id). Sem estas
  linhas, getRequirementId devolve nulo para todo código AP063, o upsert de
  progresso não acontece, e o laboratório comemora sem ter gravado nada.

  Este arquivo sai um push antes da tela, pela regra de sempre: a trilha
  continua anunciada no currículo enquanto ele corre no `supabase.yml`, e as
  linhas existem no banco sem nenhuma tela que as mostre, que é inofensivo.

  São 21 requisitos, os do documento oficial
  (`public/curriculum files/AP063 Web Designer.pdf`), na ordem dele. O item 3.6
  — o formulário — é um cabeçalho com quatro campos embaixo, numerados de 3.6.1
  a 3.6.4 no documento, e são os quatro que viram linha: é o que o examinador
  confere, campo por campo.

  As letras das alíneas do documento ficam de fora, como em todas as trilhas:
  o código guarda o número, e o número é o que o relatório cita.

  Tudo por ON CONFLICT, re-executável quantas vezes for preciso.
*/

DO $$
DECLARE
  v_versao uuid;
  v_ap063 uuid;
  v_mod uuid;
BEGIN
  INSERT INTO curriculum_versions (code, name, version, is_published)
  VALUES ('web-designer', 'Trilha.Web() — Web Designer', '1.0', true)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  RETURNING id INTO v_versao;

  INSERT INTO specialties (curriculum_version_id, code, name, level, description, sort_order)
  VALUES (v_versao, 'AP063', 'Web Designer', 'intermediario',
          'Desenhar e construir páginas para a web: as palavras do ofício, as ferramentas de quem faz site, e uma página escrita à mão no bloco de notas.', 8)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, level = EXCLUDED.level
  RETURNING id INTO v_ap063;

  -- ── Requisitos ────────────────────────────────────────────────────────
  INSERT INTO requirements (specialty_id, code, title, description, type, sort_order) VALUES
  (v_ap063, 'AP063-1.1', 'Layout', 'Definir layout.', 'theory', 1),
  (v_ap063, 'AP063-1.2', 'HTML', 'Definir HTML.', 'theory', 2),
  (v_ap063, 'AP063-1.3', 'CSS', 'Definir CSS.', 'theory', 3),
  (v_ap063, 'AP063-1.4', 'JavaScript', 'Definir JavaScript.', 'theory', 4),
  (v_ap063, 'AP063-1.5', 'Tags', 'Definir tags.', 'theory', 5),
  (v_ap063, 'AP063-1.6', 'Body', 'Definir body.', 'theory', 6),
  (v_ap063, 'AP063-1.7', 'Página estática', 'Definir página estática.', 'theory', 7),
  (v_ap063, 'AP063-1.8', 'Página dinâmica', 'Definir página dinâmica.', 'theory', 8),
  (v_ap063, 'AP063-1.9', 'Links', 'Definir links.', 'theory', 9),
  (v_ap063, 'AP063-1.10', 'World Wide Web (W3)', 'Definir World Wide Web (W3).', 'theory', 10),

  (v_ap063, 'AP063-2.1', 'Visual Studio Code', 'Apresentar em forma de ilustração ou multimídia a função do Visual Studio Code, uma das principais ferramentas do mercado para produção de um website.', 'mixed', 11),
  (v_ap063, 'AP063-2.2', 'Figma', 'Apresentar em forma de ilustração ou multimídia a função do Figma, uma das principais ferramentas do mercado para produção de um website.', 'mixed', 12),

  (v_ap063, 'AP063-3.1', '<title>', 'Criar uma página estática simples, usando apenas o bloco de notas e com o código rodando no browser, com o elemento <title>.', 'practice', 13),
  (v_ap063, 'AP063-3.2', '<header>', 'Na mesma página, o elemento <header>.', 'practice', 14),
  (v_ap063, 'AP063-3.3', '<body>', 'Na mesma página, o elemento <body>.', 'practice', 15),
  (v_ap063, 'AP063-3.4', '<menu>', 'Na mesma página, o elemento <menu>.', 'practice', 16),
  (v_ap063, 'AP063-3.5', '<footer>', 'Na mesma página, o elemento <footer>.', 'practice', 17),
  (v_ap063, 'AP063-3.6.1', 'Nome', 'Na mesma página, um formulário com o campo Nome.', 'practice', 18),
  (v_ap063, 'AP063-3.6.2', 'E-mail', 'No mesmo formulário, o campo E-mail.', 'practice', 19),
  (v_ap063, 'AP063-3.6.3', 'Telefone', 'No mesmo formulário, o campo Telefone.', 'practice', 20),
  (v_ap063, 'AP063-3.6.4', 'Mensagem', 'No mesmo formulário, o campo Mensagem.', 'practice', 21)
  ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, type = EXCLUDED.type;

  -- ── Módulos ───────────────────────────────────────────────────────────
  INSERT INTO modules (specialty_id, code, title, description, sort_order) VALUES
  (v_ap063, 'AP063.1', 'A teia e o que anda nela', 'A World Wide Web, os links que a costuram, e a diferença entre a página que é sempre a mesma e a que muda.', 1),
  (v_ap063, 'AP063.2', 'As três línguas de uma página', 'HTML, CSS e JavaScript — e as palavras que vêm com elas: tags, body e layout.', 2),
  (v_ap063, 'AP063.3', 'As ferramentas do ofício', 'Para que serve o Visual Studio Code, para que serve o Figma, e uma apresentação que explica os dois.', 3),
  (v_ap063, 'AP063.4', 'Uma página escrita à mão', 'A estrutura de uma página e um formulário de contato, escritos no bloco de notas e abertos no navegador.', 4),
  (v_ap063, 'AP063.F', 'Avaliação Final', 'A prova que fecha a trilha, com questões de todos os requisitos.', 5)
  ON CONFLICT (specialty_id, code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

  -- ── Módulo 1: a web, os links, a página estática e a dinâmica ─────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap063 AND code = 'AP063.1';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP063.1-L1', 'A World Wide Web e os links que a costuram', 'theory',
   '{"requirementCodes":["AP063-1.10","AP063-1.9"]}', 1),
  (v_mod, 'AP063.1-L2', 'A página que é sempre a mesma, e a que muda', 'theory',
   '{"requirementCodes":["AP063-1.7","AP063-1.8"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 2: HTML, CSS, JavaScript, tags, body e layout ──────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap063 AND code = 'AP063.2';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP063.2-L1', 'HTML, as tags e o body', 'theory',
   '{"requirementCodes":["AP063-1.2","AP063-1.5","AP063-1.6"]}', 1),
  (v_mod, 'AP063.2-L2', 'Layout, CSS e JavaScript', 'theory',
   '{"requirementCodes":["AP063-1.1","AP063-1.3","AP063-1.4"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 3: Visual Studio Code e Figma ──────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap063 AND code = 'AP063.3';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP063.3-L1', 'Para que serve o Visual Studio Code, e para que serve o Figma', 'theory',
   '{"requirementCodes":["AP063-2.1","AP063-2.2"]}', 1),
  (v_mod, 'AP063.3-L2', 'Apresentando as duas ferramentas', 'lab',
   '{"requirementCodes":["AP063-2.1","AP063-2.2"],"labType":"apresentacao_de_ferramentas"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 4: a página escrita no bloco de notas ──────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap063 AND code = 'AP063.4';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP063.4-L1', 'As partes de uma página: title, header, body, menu e footer', 'theory',
   '{"requirementCodes":["AP063-3.1","AP063-3.2","AP063-3.3","AP063-3.4","AP063-3.5"]}', 1),
  (v_mod, 'AP063.4-L2', 'O formulário de contato', 'theory',
   '{"requirementCodes":["AP063-3.6.1","AP063-3.6.2","AP063-3.6.3","AP063-3.6.4"]}', 2),
  (v_mod, 'AP063.4-L3', 'Escrevendo a página no bloco de notas', 'lab',
   '{"requirementCodes":["AP063-3.1","AP063-3.2","AP063-3.3","AP063-3.4","AP063-3.5","AP063-3.6.1","AP063-3.6.2","AP063-3.6.3","AP063-3.6.4"],"labType":"pagina_no_bloco_de_notas"}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── A avaliação final ─────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap063 AND code = 'AP063.F';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP063.F-L1', 'Avaliação Final de Web Designer', 'final',
   '{"requirementCodes":[],"labType":"final_exam"}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;
END $$;
