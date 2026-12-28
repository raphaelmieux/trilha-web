/*
  Registra a especialidade HM090 — Arte Digital no banco.

  O currículo em TypeScript descreve a trilha para a tela; o banco guarda o
  progresso, e ele referencia requirements(id) e lessons(id). Sem estas
  linhas, getRequirementId devolve nulo para todo código HM090, o upsert de
  progresso não acontece, e o laboratório comemora sem ter gravado nada.

  Este arquivo sai um push antes da tela, pela regra de sempre: a trilha
  continua anunciada no currículo enquanto ele corre no `supabase.yml`, e as
  linhas existem no banco sem nenhuma tela que as mostre, que é inofensivo.

  São 29 requisitos, os do documento oficial
  (`public/curriculum files/HM090 Arte Digital.pdf`), na ordem dele. Os
  requisitos sem subitens ganham o ".1", como em todas as trilhas. O 6, o 9 e
  o 13 têm os subitens numerados na própria folha, e os códigos são esses
  números; a descrição de cada subitem junta o enunciado ao item, porque o
  relatório cita a linha sozinha.

  O requisito 13 pede dois dos quatro projetos, e por isso são quatro linhas:
  cada projeto é um requisito que se pode cumprir. Quem diz que bastam dois é
  o currículo, num grupo de escolha, e a emissão do certificado confere o
  mesmo grupo — é o arranjo do requisito 9 da HM079.

  O dono da plataforma decidiu os laboratórios: a pesquisa da história no
  buscador simulado, com o relatório escrito das fichas; as cinco obras num
  caderno com o link da fonte, sem hospedar arte de ninguém; e os quatro
  projetos, cada um no editor dele.

  Tudo por ON CONFLICT, re-executável quantas vezes for preciso.
*/

DO $$
DECLARE
  v_versao uuid;
  v_hm090 uuid;
  v_mod uuid;
BEGIN
  INSERT INTO curriculum_versions (code, name, version, is_published)
  VALUES ('arte-digital', 'Trilha.Web() — Arte Digital', '1.0', true)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  RETURNING id INTO v_versao;

  INSERT INTO specialties (curriculum_version_id, code, name, level, description, sort_order)
  VALUES (v_versao, 'HM090', 'Arte Digital', 'intermediario',
          'A arte feita com o computador: o que ela é, de onde veio, quem a faz, os tipos e as categorias dela, cinco obras de verdade e dois projetos de sua autoria.', 13)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, level = EXCLUDED.level
  RETURNING id INTO v_hm090;

  -- ── Requisitos ────────────────────────────────────────────────────────
  INSERT INTO requirements (specialty_id, code, title, description, type, sort_order) VALUES
  (v_hm090, 'HM090-1.1', 'Arte digital e arte eletrônica', 'O que é arte digital e por que ela pode ser chamada de arte eletrônica?', 'theory', 1),
  (v_hm090, 'HM090-2.1', 'História da arte digital', 'Fazer uma pesquisa sobre a história da arte digital.', 'practice', 2),
  (v_hm090, 'HM090-3.1', 'Perfil do artista digital', 'Qual é o perfil do artista digital?', 'theory', 3),
  (v_hm090, 'HM090-4.1', 'Carreiras do artista digital', 'Quais carreiras um artista digital pode seguir?', 'theory', 4),
  (v_hm090, 'HM090-5.1', 'Arte multidisciplinar', 'Por que a arte digital é multidisciplinar?', 'theory', 5),

  (v_hm090, 'HM090-6.1', 'Arte fractal', 'Explicar o tipo de arte digital fractal.', 'theory', 6),
  (v_hm090, 'HM090-6.2', 'Arte interativa', 'Explicar o tipo de arte digital interativa.', 'theory', 7),
  (v_hm090, 'HM090-6.3', 'Arte imersiva', 'Explicar o tipo de arte digital imersiva.', 'theory', 8),

  (v_hm090, 'HM090-7.1', 'Abrangência da arte digital', 'Por que a arte digital é tão abrangente e diversificada.', 'theory', 9),
  (v_hm090, 'HM090-8.1', 'Cinco artes digitais', 'Apresentar as imagens de, pelo menos, 5 artes digitais e dizer o nome do autor e da obra.', 'practice', 10),

  (v_hm090, 'HM090-9.1', 'Pintura digital', 'Explicar a categoria de arte digital pintura digital.', 'theory', 11),
  (v_hm090, 'HM090-9.2', 'Digigravura', 'Explicar a categoria de arte digital digigravura.', 'theory', 12),
  (v_hm090, 'HM090-9.3', 'Modelagem digital', 'Explicar a categoria de arte digital modelagem digital.', 'theory', 13),
  (v_hm090, 'HM090-9.4', 'Fotografia digital', 'Explicar a categoria de arte digital fotografia digital.', 'theory', 14),
  (v_hm090, 'HM090-9.5', 'Animação digital', 'Explicar a categoria de arte digital animação digital.', 'theory', 15),
  (v_hm090, 'HM090-9.6', 'Vídeo digital', 'Explicar a categoria de arte digital vídeo digital.', 'theory', 16),
  (v_hm090, 'HM090-9.7', 'Ciberart', 'Explicar a categoria de arte digital ciberart.', 'theory', 17),
  (v_hm090, 'HM090-9.8', 'Arte digital 2D', 'Explicar a categoria de arte digital 2D.', 'theory', 18),
  (v_hm090, 'HM090-9.9', 'Arte digital 3D', 'Explicar a categoria de arte digital 3D.', 'theory', 19),
  (v_hm090, 'HM090-9.10', 'Pixel art', 'Explicar a categoria de arte digital pixel art.', 'theory', 20),
  (v_hm090, 'HM090-9.11', 'Desenho vetorial', 'Explicar a categoria de arte digital desenho vetorial.', 'theory', 21),
  (v_hm090, 'HM090-9.12', 'Outra forma de arte digital', 'Explicar outra forma de arte digital de sua escolha.', 'theory', 22),

  (v_hm090, 'HM090-10.1', 'Comunidades virtuais', 'Como as comunidades virtuais contribuem para a divulgação da arte digital?', 'theory', 23),
  (v_hm090, 'HM090-11.1', 'Arte contemporânea', 'Por que a arte digital só pode ser entendida no âmbito da arte contemporânea?', 'theory', 24),
  (v_hm090, 'HM090-12.1', 'Arte, ciência e tecnologia', 'Como a fusão de arte, ciência e tecnologia tem contribuído para a ampliação da arte digital?', 'theory', 25),

  (v_hm090, 'HM090-13.1', 'Projeto de desenho vetorial', 'Fazer um projeto digital de desenho vetorial, 100% de sua autoria.', 'practice', 26),
  (v_hm090, 'HM090-13.2', 'Projeto de fotografia digital', 'Fazer um projeto digital de fotografia digital, 100% de sua autoria.', 'practice', 27),
  (v_hm090, 'HM090-13.3', 'Projeto de vídeo digital', 'Fazer um projeto digital de vídeo digital, 100% de sua autoria.', 'practice', 28),
  (v_hm090, 'HM090-13.4', 'Projeto de animação digital', 'Fazer um projeto digital de animação digital, 100% de sua autoria.', 'practice', 29)
  ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, type = EXCLUDED.type;

  -- ── Módulos ───────────────────────────────────────────────────────────
  INSERT INTO modules (specialty_id, code, title, description, sort_order) VALUES
  (v_hm090, 'HM090.1', 'O que é arte digital', 'O que faz uma obra ser arte digital, por que ela também se chama arte eletrônica, por que ela junta tantos saberes, e quem é o artista que a faz.', 1),
  (v_hm090, 'HM090.2', 'A história da arte digital', 'Dos primeiros desenhos feitos por computador às obras de hoje, numa pesquisa com fontes de verdade e num relatório escrito delas.', 2),
  (v_hm090, 'HM090.3', 'Os tipos de arte digital', 'A arte fractal, a interativa e a imersiva.', 3),
  (v_hm090, 'HM090.4', 'As categorias de arte digital', 'Da pintura digital à pixel art, as categorias que a folha pede, e uma de sua escolha.', 4),
  (v_hm090, 'HM090.5', 'A arte digital no mundo', 'As comunidades virtuais, a arte contemporânea, a ciência e a tecnologia, e cinco obras de verdade com o nome do autor e da obra.', 5),
  (v_hm090, 'HM090.6', 'Dois projetos de sua autoria', 'O que faz uma obra ser 100% sua, e quatro projetos, dos quais se fazem dois: desenho vetorial, fotografia, vídeo e animação.', 6),
  (v_hm090, 'HM090.F', 'Avaliação Final', 'A prova que fecha a trilha, com questões de todos os requisitos.', 7)
  ON CONFLICT (specialty_id, code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

  /*
    A teoria cita só os requisitos de teoria. Passar no questionário de uma
    lição grava "concluído" em todo requisito que ela cita, e uma teoria do
    módulo 6 que citasse os quatro projetos daria os quatro por feitos sem
    projeto nenhum — e o grupo de dois, por tabela, a trilha. Os requisitos 2,
    8 e 13 são cumpridos pelos laboratórios, e só por eles; as lições de
    teoria que preparam para eles não citam requisito nenhum, e contam pela
    tentativa aprovada, como toda lição.
  */

  -- ── Módulo 1: o que é arte digital, e quem a faz ──────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.1';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.1-L1', 'Arte digital, arte eletrônica', 'theory',
   '{"requirementCodes":["HM090-1.1","HM090-5.1","HM090-7.1"]}', 1),
  (v_mod, 'HM090.1-L2', 'O artista digital e as carreiras dele', 'theory',
   '{"requirementCodes":["HM090-3.1","HM090-4.1"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 2: a história, pesquisada e escrita ────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.2';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.2-L1', 'Como se pesquisa a história de uma arte', 'theory',
   '{"requirementCodes":[]}', 1),
  (v_mod, 'HM090.2-L2', 'Pesquisando a história da arte digital', 'lab',
   '{"requirementCodes":["HM090-2.1"],"labType":"pesquisa_da_arte_digital"}', 2),
  (v_mod, 'HM090.2-L3', 'Escrevendo a história da arte digital', 'lab',
   '{"requirementCodes":["HM090-2.1"],"labType":"relatorio_da_arte_digital"}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 3: os três tipos ───────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.3';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.3-L1', 'Fractal, interativa e imersiva', 'theory',
   '{"requirementCodes":["HM090-6.1","HM090-6.2","HM090-6.3"]}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 4: as doze categorias ──────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.4';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.4-L1', 'Pintura, digigravura, modelagem e fotografia', 'theory',
   '{"requirementCodes":["HM090-9.1","HM090-9.2","HM090-9.3","HM090-9.4"]}', 1),
  (v_mod, 'HM090.4-L2', 'Animação, vídeo e ciberart', 'theory',
   '{"requirementCodes":["HM090-9.5","HM090-9.6","HM090-9.7"]}', 2),
  (v_mod, 'HM090.4-L3', '2D, 3D, pixel, vetor e mais uma', 'theory',
   '{"requirementCodes":["HM090-9.8","HM090-9.9","HM090-9.10","HM090-9.11","HM090-9.12"]}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 5: a arte digital no mundo, e cinco obras ──────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.5';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.5-L1', 'Comunidades, arte contemporânea e ciência', 'theory',
   '{"requirementCodes":["HM090-10.1","HM090-11.1","HM090-12.1"]}', 1),
  (v_mod, 'HM090.5-L2', 'Apresentando cinco obras de arte digital', 'lab',
   '{"requirementCodes":["HM090-8.1"],"labType":"obras_de_arte_digital"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 6: os quatro projetos, dos quais se fazem dois ─────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.6';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.6-L1', 'O que faz uma obra ser 100% sua', 'theory',
   '{"requirementCodes":[]}', 1),
  (v_mod, 'HM090.6-L2', 'Criando um desenho vetorial de sua autoria', 'lab',
   '{"requirementCodes":["HM090-13.1"],"labType":"projeto_desenho_vetorial"}', 2),
  (v_mod, 'HM090.6-L3', 'Tratando uma fotografia de sua autoria', 'lab',
   '{"requirementCodes":["HM090-13.2"],"labType":"projeto_fotografia_digital"}', 3),
  (v_mod, 'HM090.6-L4', 'Montando um vídeo de sua autoria', 'lab',
   '{"requirementCodes":["HM090-13.3"],"labType":"projeto_video_digital"}', 4),
  (v_mod, 'HM090.6-L5', 'Animando quadro a quadro', 'lab',
   '{"requirementCodes":["HM090-13.4"],"labType":"projeto_animacao_digital"}', 5)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── A avaliação final ─────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm090 AND code = 'HM090.F';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM090.F-L1', 'Avaliação Final de Arte Digital', 'final',
   '{"requirementCodes":[],"labType":"final_exam"}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;
END $$;
