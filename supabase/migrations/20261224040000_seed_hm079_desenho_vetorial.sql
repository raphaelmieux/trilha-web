/*
  Registra a especialidade HM079 — Desenho Vetorial no banco.

  O currículo em TypeScript descreve a trilha para a tela; o banco guarda o
  progresso, e ele referencia requirements(id) e lessons(id). Sem estas
  linhas, getRequirementId devolve nulo para todo código HM079, o upsert de
  progresso não acontece, e o laboratório comemora sem ter gravado nada.

  Este arquivo sai um push antes da tela, pela regra de sempre: a trilha
  continua anunciada no currículo enquanto ele corre no `supabase.yml`, e as
  linhas existem no banco sem nenhuma tela que as mostre, que é inofensivo.

  É a primeira trilha fora da computação: a família é Artes e Habilidades
  Manuais, que o painel chama de Fina Arte. O código começa por HM, e não por
  AP, e nada no banco depende disso — quem identifica é o `code`.

  São 16 requisitos, os do documento oficial
  (`public/curriculum files/HM079 Desenho Vetorial.pdf`), na ordem dele. Os
  requisitos sem subitens ganham o ".1", como em todas as trilhas. O 8 e o 9
  têm os subitens numerados na própria folha, e os códigos são esses números.

  O requisito 9 pede três dos seis desenhos, e por isso são seis linhas: cada
  desenho é um requisito que se pode cumprir, e o relatório cita os três que
  a pessoa fez pelo nome da folha. Quem diz que bastam três é o currículo,
  num grupo de escolha, e a emissão do certificado confere o mesmo grupo — a
  tabela não tem coluna para isso, e não precisa: a lista existe nos dois
  lados e é comparada por teste, como a dos Mestrados.

  A parte do 8 que pede escolher o programa e explicar a escolha fica no 8.1,
  junto com os atalhos: a folha a escreve antes das duas alíneas, e as duas
  dependem dela.

  Tudo por ON CONFLICT, re-executável quantas vezes for preciso.
*/

DO $$
DECLARE
  v_versao uuid;
  v_hm079 uuid;
  v_mod uuid;
BEGIN
  INSERT INTO curriculum_versions (code, name, version, is_published)
  VALUES ('desenho-vetorial', 'Trilha.Web() — Desenho Vetorial', '1.0', true)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, version = EXCLUDED.version
  RETURNING id INTO v_versao;

  INSERT INTO specialties (curriculum_version_id, code, name, level, description, sort_order)
  VALUES (v_versao, 'HM079', 'Desenho Vetorial', 'intermediario',
          'Desenho que se amplia sem perder qualidade, feito em programa vetorial: o que é o vetor, a curva de Bézier, os programas e os formatos, vinte ferramentas na mão e três desenhos de verdade avaliados por profissionais.', 12)
  ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, level = EXCLUDED.level
  RETURNING id INTO v_hm079;

  -- ── Requisitos ────────────────────────────────────────────────────────
  INSERT INTO requirements (specialty_id, code, title, description, type, sort_order) VALUES
  (v_hm079, 'HM079-1.1', 'Desenho vetorial', 'O que é desenho vetorial?', 'theory', 1),
  (v_hm079, 'HM079-2.1', 'Programas de desenho vetorial', 'Citar três programas especializados em desenho vetorial.', 'theory', 2),
  (v_hm079, 'HM079-3.1', 'Formatos de imagens vetoriais', 'Citar os cinco formatos mais comuns de imagens vetoriais.', 'theory', 3),
  (v_hm079, 'HM079-4.1', 'Desenho vetorial e raster', 'Quais as diferenças entre desenho vetorial e raster?', 'theory', 4),
  (v_hm079, 'HM079-5.1', 'Qualidade ao ampliar', 'Explicar como o desenho vetorial pode manter a qualidade quando ampliado.', 'theory', 5),
  (v_hm079, 'HM079-6.1', 'Curva de Bézier', 'O que é Curva de Bézier? Qual sua importância para a estrutura do desenho vetorial?', 'theory', 6),
  (v_hm079, 'HM079-7.1', 'Editores de bitmap e vetoriais', 'Quais as principais diferenças entre um editor de imagem bitmaps e um editor de imagem vetorial? Citar dois exemplos de cada tipo de editor.', 'theory', 7),

  (v_hm079, 'HM079-8.1', 'Atalhos do programa escolhido', 'Escolher um programa de desenho vetorial, explicar o porquê de tê-lo escolhido e demonstrar ao instrutor cinco ou mais atalhos de mouse e/ou teclado, dentro do programa escolhido.', 'practice', 8),
  (v_hm079, 'HM079-8.2', 'Vinte ferramentas', 'Apresentar e demonstrar ao instrutor o uso de, pelo menos, 20 ferramentas diferentes do programa escolhido.', 'practice', 9),

  (v_hm079, 'HM079-9.1', 'Emblema D1', 'Completar o emblema D1 do Clube de Desbravadores, mostrando o uso de linhas guia e régua.', 'practice', 10),
  (v_hm079, 'HM079-9.2', 'Desenho à mão livre', 'Completar um desenho de sua escolha, mostrando o uso da ferramenta “mãos livres”.', 'practice', 11),
  (v_hm079, 'HM079-9.3', 'Animal com detalhes', 'Completar o desenho de um animal, mostrando o uso de detalhes.', 'practice', 12),
  (v_hm079, 'HM079-9.4', 'Divulgação de evento', 'Completar um banner, faixa ou cartaz de divulgação de algum evento de seu Clube ou Igreja.', 'practice', 13),
  (v_hm079, 'HM079-9.5', 'Rosto vetorizado', 'Transformar uma foto de um rosto em um desenho vetorial, utilizando as ferramentas necessárias como rastreador de bitmap, filtro de transparência, etc.', 'practice', 14),
  (v_hm079, 'HM079-9.6', 'Emblema do clube', 'Completar o emblema do seu clube e/ou unidade.', 'practice', 15),

  (v_hm079, 'HM079-10.1', 'Avaliação de profissionais', 'Submeter os desenhos feitos no cumprimento dessa especialidade à avaliação de profissionais da área e apresentar ao instrutor os comentários, avaliações e propostas de alteração feitas por eles.', 'practice', 16)
  ON CONFLICT (code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description, type = EXCLUDED.type;

  -- ── Módulos ───────────────────────────────────────────────────────────
  INSERT INTO modules (specialty_id, code, title, description, sort_order) VALUES
  (v_hm079, 'HM079.1', 'O desenho feito de contas', 'O que é desenho vetorial, a diferença para o raster e por que o vetor não perde qualidade quando se amplia.', 1),
  (v_hm079, 'HM079.2', 'A curva de Bézier', 'O nó, a alça e a curva que eles desenham, e por que todo desenho vetorial é feito delas.', 2),
  (v_hm079, 'HM079.3', 'Programas, editores e formatos', 'Os programas especializados em desenho vetorial, a diferença entre editar pontos e editar formas, e os formatos em que um desenho vetorial é guardado.', 3),
  (v_hm079, 'HM079.4', 'O programa na mão', 'Escolher um programa de desenho vetorial, dizer por quê, e mostrar atalhos e vinte ferramentas dele.', 4),
  (v_hm079, 'HM079.5', 'As técnicas dos desenhos', 'Linhas guia e régua, a mão livre, o detalhe, a composição de um cartaz e a passagem de uma foto para o vetor.', 5),
  (v_hm079, 'HM079.6', 'Três desenhos à escolha', 'Seis desenhos, dos quais se completam três: o emblema D1, a mão livre, um animal, o cartaz de um evento, um rosto vetorizado e o emblema do clube.', 6),
  (v_hm079, 'HM079.7', 'A avaliação dos profissionais', 'Levar os desenhos a quem trabalha com isso, ouvir o que dizem e mostrar o que se mudou por causa disso.', 7),
  (v_hm079, 'HM079.F', 'Avaliação Final', 'A prova que fecha a trilha, com questões de todos os requisitos.', 8)
  ON CONFLICT (specialty_id, code) DO UPDATE SET title = EXCLUDED.title, description = EXCLUDED.description;

  -- ── Módulo 1: o vetor, o raster e a ampliação ─────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.1';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.1-L1', 'O que é desenho vetorial', 'theory',
   '{"requirementCodes":["HM079-1.1"]}', 1),
  (v_mod, 'HM079.1-L2', 'Vetor, raster e o que acontece ao ampliar', 'theory',
   '{"requirementCodes":["HM079-4.1","HM079-5.1"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 2: a curva de Bézier ───────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.2';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.2-L1', 'Nós, alças e a curva de Bézier', 'theory',
   '{"requirementCodes":["HM079-6.1"]}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 3: programas, editores e formatos ──────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.3';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.3-L1', 'Os programas e os dois tipos de editor', 'theory',
   '{"requirementCodes":["HM079-2.1","HM079-7.1"]}', 1),
  (v_mod, 'HM079.3-L2', 'Os formatos das imagens vetoriais', 'theory',
   '{"requirementCodes":["HM079-3.1"]}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 4: o programa escolhido, os atalhos e as ferramentas ───────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.4';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.4-L1', 'Escolher o programa e aprender o caminho curto', 'theory',
   '{"requirementCodes":["HM079-8.1","HM079-8.2"]}', 1),
  (v_mod, 'HM079.4-L2', 'Mostrando os atalhos e as ferramentas do programa', 'lab',
   '{"requirementCodes":["HM079-8.1","HM079-8.2"],"labType":"ferramentas_do_programa"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 5: as técnicas dos seis desenhos ───────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.5';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.5-L1', 'Linhas guia, régua e mão livre', 'theory',
   '{"requirementCodes":["HM079-9.1","HM079-9.2"]}', 1),
  (v_mod, 'HM079.5-L2', 'Detalhe, cartaz e emblema', 'theory',
   '{"requirementCodes":["HM079-9.3","HM079-9.4","HM079-9.6"]}', 2),
  (v_mod, 'HM079.5-L3', 'Da foto ao vetor', 'theory',
   '{"requirementCodes":["HM079-9.5"]}', 3)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 6: os seis desenhos, dos quais se completam três ───────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.6';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.6-L1', 'Construindo o emblema D1 com guias e régua', 'lab',
   '{"requirementCodes":["HM079-9.1"],"labType":"emblema_d1"}', 1),
  (v_mod, 'HM079.6-L2', 'Desenhando à mão livre', 'lab',
   '{"requirementCodes":["HM079-9.2"],"labType":"desenho_a_mao_livre"}', 2),
  (v_mod, 'HM079.6-L3', 'Desenhando um animal em detalhe', 'lab',
   '{"requirementCodes":["HM079-9.3"],"labType":"animal_em_detalhe"}', 3),
  (v_mod, 'HM079.6-L4', 'Criando o cartaz de um evento do clube', 'lab',
   '{"requirementCodes":["HM079-9.4"],"labType":"cartaz_do_evento"}', 4),
  (v_mod, 'HM079.6-L5', 'Vetorizando a foto de um rosto', 'lab',
   '{"requirementCodes":["HM079-9.5"],"labType":"rosto_vetorizado"}', 5),
  (v_mod, 'HM079.6-L6', 'Desenhando o emblema do clube', 'lab',
   '{"requirementCodes":["HM079-9.6"],"labType":"emblema_do_clube"}', 6)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── Módulo 7: a avaliação dos profissionais ───────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.7';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.7-L1', 'O que um profissional olha num desenho', 'theory',
   '{"requirementCodes":["HM079-10.1"]}', 1),
  (v_mod, 'HM079.7-L2', 'Submetendo os desenhos à banca de profissionais', 'lab',
   '{"requirementCodes":["HM079-10.1"],"labType":"banca_de_profissionais"}', 2)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;

  -- ── A avaliação final ─────────────────────────────────────────────────
  SELECT id INTO v_mod FROM modules WHERE specialty_id = v_hm079 AND code = 'HM079.F';
  INSERT INTO lessons (module_id, code, title, lesson_type, content, sort_order) VALUES
  (v_mod, 'HM079.F-L1', 'Avaliação Final de Desenho Vetorial', 'final',
   '{"requirementCodes":[],"labType":"final_exam"}', 1)
  ON CONFLICT (module_id, code) DO UPDATE SET title = EXCLUDED.title, lesson_type = EXCLUDED.lesson_type, content = EXCLUDED.content;
END $$;
