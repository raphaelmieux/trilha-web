/*
  Registra a especialidade AP064 — Web Designer, Avançado no banco.

  O mesmo arranjo da AP063, no arquivo ao lado: o currículo em TypeScript
  descreve a trilha para a tela, o banco guarda o progresso, e as linhas saem
  um push antes da tela. Enquanto isso a trilha continua anunciada.

  São 27 requisitos, os do documento oficial
  (`public/curriculum files/AP064 Web Designer, Avançado.pdf`), na ordem dele.

  O requisito 1 — ter a especialidade de Web Designer — entra na tabela como
  todos os outros, porque é oficial e o relatório entregue ao clube cita a
  lista inteira. O que ele não tem é lição: quem o cumpre é o bloqueio da
  trilha, e isso mora no currículo (`peloPreRequisito`), não aqui.

  Os requisitos 3, 5, 6, 7 e 8 têm um item só no documento, e viram `.1`, como
  nas outras trilhas.

  Tudo por ON CONFLICT, re-executável quantas vezes for preciso.
*/

DO $$
DECLARE
  v_versao uuid;
  v_ap064 uuid;
  v_mod uuid;
BEGIN
  INSERT INTO curriculum_versions (code, name, version, is_published)
  VALUES ('web-designer-avancado', 'Trilha.Web() — Web Designer, Avançado', '1.0', true)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  RETURNING id INTO v_versao;

  INSERT INTO specialties (curriculum_version_id, code, name, level, description, sort_order)
  VALUES (v_versao, 'AP064', 'Web Designer, Avançado', 'avancado',
          'A continuação da Web Designer: a página com validação, a mesma página num construtor visual, o site do clube com cadastro, e o projeto escrito dele.', 9)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, level = EXCLUDED.level
  RETURNING id INTO v_ap064;

  -- ── Requisitos ────────────────────────────────────────────────────────
  INSERT INTO requirements (specialty_id, code, title, description, type, sort_order) VALUES
  (v_ap064, 'AP064-1.1', 'Web Designer', 'Ter a especialidade de Web designer.', 'mixed', 1),

  (v_ap064, 'AP064-2.1', 'Bitmap Image', 'Definir Bitmap Image.', 'theory', 2),
  (v_ap064, 'AP064-2.2', 'Animation', 'Definir Animation.', 'theory', 3),
  (v_ap064, 'AP064-2.3', 'DNS', 'Definir DNS.', 'theory', 4),
  (v_ap064, 'AP064-2.4', 'Drop-Down Menu', 'Definir Drop-Down Menu.', 'theory', 5),
  (v_ap064, 'AP064-2.5', 'MySQL', 'Definir MySQL.', 'theory', 6),
  (v_ap064, 'AP064-2.6', 'Webmaster', 'Definir Webmaster.', 'theory', 7),
  (v_ap064, 'AP064-2.7', 'W3C', 'Definir W3C.', 'theory', 8),
  (v_ap064, 'AP064-2.8', 'UX/UI', 'Definir UX/UI.', 'theory', 9),
  (v_ap064, 'AP064-2.9', 'CMS', 'Definir CMS.', 'theory', 10),
  (v_ap064, 'AP064-2.10', 'FTP', 'Definir FTP.', 'theory', 11),
  (v_ap064, 'AP064-2.11', 'Hyperlink', 'Definir Hyperlink.', 'theory', 12),
  (v_ap064, 'AP064-2.12', 'JPEG', 'Definir JPEG.', 'theory', 13),
  (v_ap064, 'AP064-2.13', 'PNG', 'Definir PNG.', 'theory', 14),
  (v_ap064, 'AP064-2.14', 'Resolution', 'Definir Resolution.', 'theory', 15),
  (v_ap064, 'AP064-2.15', 'GIF', 'Definir GIF.', 'theory', 16),

  (v_ap064, 'AP064-3.1', 'Criar e registrar um domínio', 'Quais os passos necessários para a criação de um domínio e como registrar o mesmo para funcionar na rede?', 'theory', 17),

  (v_ap064, 'AP064-4.1', '<title>', 'Apresentar de forma escrita uma página estática simples, usando apenas linguagem HTML, CSS e JS, com o elemento <title>.', 'practice', 18),
  (v_ap064, 'AP064-4.2', '<body>', 'Na mesma página, o elemento <body>.', 'practice', 19),
  (v_ap064, 'AP064-4.3', '<menu>', 'Na mesma página, o elemento <menu>.', 'practice', 20),
  (v_ap064, 'AP064-4.4', '<center>', 'Na mesma página, o elemento <center>.', 'practice', 21),
  (v_ap064, 'AP064-4.5', '<footer>', 'Na mesma página, o elemento <footer>.', 'practice', 22),
  (v_ap064, 'AP064-4.6', 'Formulário com validação do e-mail', 'Na mesma página, um formulário incluindo validação do e-mail com um alerta no final.', 'practice', 23),

  (v_ap064, 'AP064-5.1', 'A página numa ferramenta gráfica', 'Usando alguma ferramenta gráfica, apresentar uma página de internet estática simples usando o CSS e carregar no browser para visualizar a página, com os mesmos elementos mencionados no requisito anterior.', 'practice', 24),

  (v_ap064, 'AP064-6.1', 'Página dinâmica do clube', 'Criar e apresentar uma página dinâmica para o seu clube, contendo sistema de cadastro de usuário e formulário de contatos, usando PHP ou uma linguagem de sua preferência.', 'practice', 25),

  (v_ap064, 'AP064-7.1', 'Projeto escrito do site', 'Apresentar um projeto escrito de um site, contendo todos os elementos necessários para o desenvolvimento do site, com capa, justificativa, objetivo e conclusão. (Usar o projeto do site do clube como prática.)', 'practice', 26),

  (v_ap064, 'AP064-8.1', 'Sites e a pregação do evangelho', 'Criar sites pode ajudar na pregação do evangelho? Como? Citar alguns exemplos que já existem na rede.', 'theory', 27)
  ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, type = EXCLUDED.type;

  -- ── Módulos ───────────────────────────────────────────────────────────
  INSERT INTO modules (specialty_id, code, title, description, sort_order) VALUES
  (v_ap064, 'AP064.1', 'Imagens e movimento na web', 'Bitmap, resolução, os três formatos de imagem da web e a animação.', 1),
  (v_ap064, 'AP064.2', 'Do nome ao servidor', 'DNS, FTP e hyperlink — e os passos para criar e registrar um domínio.', 2),
  (v_ap064, 'AP064.3', 'As pessoas, as regras e as peças de um site', 'Webmaster, W3C e UX/UI; menu suspenso, MySQL e CMS.', 3),
  (v_ap064, 'AP064.4', 'Uma página com HTML, CSS e JavaScript', 'O menu, o center e o footer, e um formulário que confere o e-mail e avisa com um alerta.', 4),
  (v_ap064, 'AP064.5', 'A mesma página, sem escrever código', 'A página do requisito anterior montada numa ferramenta gráfica e aberta no navegador.', 5),
  (v_ap064, 'AP064.6', 'A página que muda: cadastro e contato', 'O site dinâmico do clube, com cadastro de usuário e formulário de contato guardados no servidor.', 6),
  (v_ap064, 'AP064.7', 'O projeto do site do clube', 'Capa, justificativa, objetivo e conclusão: o projeto escrito do site.', 7),
  (v_ap064, 'AP064.8', 'Sites que anunciam o evangelho', 'Como um site pode ajudar na pregação, e exemplos que já existem.', 8),
  (v_ap064, 'AP064.F', 'Avaliação Final', 'A prova que fecha a trilha, com questões de todos os requisitos.', 9)
  ON CONFLICT (specialty_id, code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

  -- ── Módulo 1: imagens e animação ──────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.1';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.1-L1', 'Bitmap, resolução e os três formatos da web', 'theory',
   '{"requirementCodes":["AP064-2.1","AP064-2.14","AP064-2.12","AP064-2.13","AP064-2.15"]}', 1),
  (v_mod, 'AP064.1-L2', 'Animação na web', 'theory',
   '{"requirementCodes":["AP064-2.2"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 2: DNS, FTP, hyperlink e o domínio ─────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.2';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.2-L1', 'DNS, FTP e hyperlink', 'theory',
   '{"requirementCodes":["AP064-2.3","AP064-2.10","AP064-2.11"]}', 1),
  (v_mod, 'AP064.2-L2', 'Criando e registrando um domínio', 'theory',
   '{"requirementCodes":["AP064-3.1"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 3: as pessoas, as regras e as peças ────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.3';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.3-L1', 'Webmaster, W3C e UX/UI', 'theory',
   '{"requirementCodes":["AP064-2.6","AP064-2.7","AP064-2.8"]}', 1),
  (v_mod, 'AP064.3-L2', 'Menu suspenso, MySQL e CMS', 'theory',
   '{"requirementCodes":["AP064-2.4","AP064-2.5","AP064-2.9"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 4: a página com HTML, CSS e JavaScript ─────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.4';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.4-L1', 'O menu, o center e o footer', 'theory',
   '{"requirementCodes":["AP064-4.1","AP064-4.2","AP064-4.3","AP064-4.4","AP064-4.5"]}', 1),
  (v_mod, 'AP064.4-L2', 'Conferindo o e-mail e avisando com um alerta', 'theory',
   '{"requirementCodes":["AP064-4.6"]}', 2),
  (v_mod, 'AP064.4-L3', 'Escrevendo a página com validação', 'lab',
   '{"requirementCodes":["AP064-4.1","AP064-4.2","AP064-4.3","AP064-4.4","AP064-4.5","AP064-4.6"],"labType":"pagina_com_validacao"}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 5: a página na ferramenta gráfica ──────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.5';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.5-L1', 'O que uma ferramenta gráfica faz por você', 'theory',
   '{"requirementCodes":["AP064-5.1"]}', 1),
  (v_mod, 'AP064.5-L2', 'Montando a página no construtor visual', 'lab',
   '{"requirementCodes":["AP064-5.1"],"labType":"construtor_de_site"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 6: o site dinâmico do clube ────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.6';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.6-L1', 'Servidor, banco e o formulário que grava', 'theory',
   '{"requirementCodes":["AP064-6.1"]}', 1),
  (v_mod, 'AP064.6-L2', 'O site dinâmico do clube', 'lab',
   '{"requirementCodes":["AP064-6.1"],"labType":"site_dinamico"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 7: o projeto escrito do site ───────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.7';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.7-L1', 'Capa, justificativa, objetivo e conclusão', 'theory',
   '{"requirementCodes":["AP064-7.1"]}', 1),
  (v_mod, 'AP064.7-L2', 'Escrevendo o projeto do site do clube', 'lab',
   '{"requirementCodes":["AP064-7.1"],"labType":"projeto_do_site"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 8: sites e a pregação ──────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.8';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.8-L1', 'Um site pode anunciar o evangelho?', 'theory',
   '{"requirementCodes":["AP064-8.1"]}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── A avaliação final ─────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_ap064 AND code = 'AP064.F';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'AP064.F-L1', 'Avaliação Final de Web Designer, Avançado', 'final',
   '{"requirementCodes":[],"labType":"final_exam"}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;
END $$;
