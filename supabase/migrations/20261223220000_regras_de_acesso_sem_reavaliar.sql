/*
  As regras de acesso deixam de refazer a conta da pessoa a cada linha, e cada
  chave estrangeira ganha o seu índice.

  Nada muda em quem lê ou escreve o quê: são as mesmas regras, escritas para o
  Postgres calcular uma vez por consulta o que antes calculava por linha. O
  alerta é do próprio Supabase (Performance Advisor), e na escala de um clube
  não se nota — mas a conta cresce com a tabela, e `activity_events` é a que
  mais cresce.

  1. `auth.uid()` vira `(select auth.uid())`. Solta na expressão, a função é
     chamada para cada linha que a consulta toca; dentro de um `select`, o
     Postgres a calcula uma vez e reaproveita (o "initplan" do alerta). As
     regras são as mesmas, e por isso é `alter policy`, que troca só a
     expressão.

  2. As regras de escrita do administrador eram `for all`, e `all` inclui a
     leitura: cada `select` nessas tabelas avaliava duas regras, a pública e a
     do administrador, que não acrescenta nada a quem já lê tudo. Viram três,
     uma para inserir, uma para mudar e uma para apagar, todas por
     `(select public.is_admin())` — a mesma pergunta que o `exists` sobre
     `user_profiles` fazia, numa função só. `ai_provider_settings` não tem
     leitura pública: lá a leitura continua sendo `admin_read_ai_providers`.

  3. `user_profiles` tinha duas regras de leitura — a da própria linha e a do
     administrador —, e as duas eram avaliadas em toda leitura. Viram uma, com
     as duas condições ligadas por `or`.

  4. As nove chaves estrangeiras sem índice ganham o seu. A que mais importa é
     `user_badges.badge_id`: apagar uma linha de `badges` apaga em cascata as
     conquistas penduradas nela, e sem índice isso lia a tabela inteira de
     conquistas.

  Tudo é idempotente: `alter policy` com a mesma expressão, `drop policy if
  exists` antes de cada `create policy`, e `create index if not exists`.
*/

-- ─── 1. A conta da pessoa, uma vez por consulta ────────────────────────────
alter policy insert_own_activity on public.activity_events with check ((select auth.uid()) = user_id);
alter policy select_own_activity on public.activity_events using ((select auth.uid()) = user_id);

alter policy select_own_certs on public.certifications using ((select auth.uid()) = user_id);

alter policy delete_own_dicionario on public.dicionario_pessoal using ((select auth.uid()) = user_id);
alter policy insert_own_dicionario on public.dicionario_pessoal with check ((select auth.uid()) = user_id);
alter policy select_own_dicionario on public.dicionario_pessoal using ((select auth.uid()) = user_id);

alter policy insert_own_enrollment on public.enrollments with check ((select auth.uid()) = user_id);
alter policy select_own_enrollment on public.enrollments using ((select auth.uid()) = user_id);
alter policy update_own_enrollment on public.enrollments using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter policy insert_own_attempts on public.lesson_attempts with check ((select auth.uid()) = user_id);
alter policy select_own_attempts on public.lesson_attempts using ((select auth.uid()) = user_id);
alter policy update_own_attempts on public.lesson_attempts using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter policy insert_own_privacy on public.privacy_preferences with check ((select auth.uid()) = user_id);
alter policy select_own_privacy on public.privacy_preferences using ((select auth.uid()) = user_id);
alter policy update_own_privacy on public.privacy_preferences using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter policy insert_own_reqprog on public.requirement_progress with check ((select auth.uid()) = user_id);
alter policy select_own_reqprog on public.requirement_progress using ((select auth.uid()) = user_id);
alter policy update_own_reqprog on public.requirement_progress using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter policy insert_own_text on public.text_projects with check ((select auth.uid()) = user_id);
alter policy select_own_text on public.text_projects using ((select auth.uid()) = user_id);
alter policy update_own_text on public.text_projects using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

alter policy insert_own_badges on public.user_badges with check ((select auth.uid()) = user_id);
alter policy select_own_badges on public.user_badges using ((select auth.uid()) = user_id);

alter policy insert_own_profile on public.user_profiles with check ((select auth.uid()) = id);
alter policy update_own_profile on public.user_profiles using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

alter policy insert_own_xp_event on public.xp_events with check ((select auth.uid()) = user_id);
alter policy select_own_xp_event on public.xp_events using ((select auth.uid()) = user_id);

-- ─── 2. A escrita do administrador sem a leitura junto ──────────────────────
drop policy if exists admin_write_ai_providers on public.ai_provider_settings;
drop policy if exists admin_insert_ai_providers on public.ai_provider_settings;
create policy admin_insert_ai_providers on public.ai_provider_settings
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists admin_update_ai_providers on public.ai_provider_settings;
create policy admin_update_ai_providers on public.ai_provider_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_delete_ai_providers on public.ai_provider_settings;
create policy admin_delete_ai_providers on public.ai_provider_settings
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists admin_write_curriculum on public.curriculum_versions;
drop policy if exists admin_insert_curriculum on public.curriculum_versions;
create policy admin_insert_curriculum on public.curriculum_versions
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists admin_update_curriculum on public.curriculum_versions;
create policy admin_update_curriculum on public.curriculum_versions
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_delete_curriculum on public.curriculum_versions;
create policy admin_delete_curriculum on public.curriculum_versions
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists admin_write_lessons on public.lessons;
drop policy if exists admin_insert_lessons on public.lessons;
create policy admin_insert_lessons on public.lessons
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists admin_update_lessons on public.lessons;
create policy admin_update_lessons on public.lessons
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_delete_lessons on public.lessons;
create policy admin_delete_lessons on public.lessons
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists admin_write_modules on public.modules;
drop policy if exists admin_insert_modules on public.modules;
create policy admin_insert_modules on public.modules
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists admin_update_modules on public.modules;
create policy admin_update_modules on public.modules
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_delete_modules on public.modules;
create policy admin_delete_modules on public.modules
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists admin_write_requirements on public.requirements;
drop policy if exists admin_insert_requirements on public.requirements;
create policy admin_insert_requirements on public.requirements
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists admin_update_requirements on public.requirements;
create policy admin_update_requirements on public.requirements
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_delete_requirements on public.requirements;
create policy admin_delete_requirements on public.requirements
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists admin_write_specialties on public.specialties;
drop policy if exists admin_insert_specialties on public.specialties;
create policy admin_insert_specialties on public.specialties
  for insert to authenticated with check ((select public.is_admin()));
drop policy if exists admin_update_specialties on public.specialties;
create policy admin_update_specialties on public.specialties
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists admin_delete_specialties on public.specialties;
create policy admin_delete_specialties on public.specialties
  for delete to authenticated using ((select public.is_admin()));

alter policy admin_read_ai_providers on public.ai_provider_settings
  using ((select public.is_admin()));

-- ─── 3. Uma regra de leitura só em user_profiles ────────────────────────────
drop policy if exists select_own_profile on public.user_profiles;
drop policy if exists admin_read_all_profiles on public.user_profiles;
drop policy if exists select_profile on public.user_profiles;
create policy select_profile on public.user_profiles
  for select to authenticated
  using ((select auth.uid()) = id or (select public.is_admin()));

-- ─── 4. Um índice por chave estrangeira ─────────────────────────────────────
create index if not exists idx_activity_events_requirement_id on public.activity_events (requirement_id);
create index if not exists idx_certifications_reference_certification_id on public.certifications (reference_certification_id);
create index if not exists idx_certifications_specialty_id on public.certifications (specialty_id);
create index if not exists idx_enrollments_specialty_id on public.enrollments (specialty_id);
create index if not exists idx_lesson_attempts_lesson_id on public.lesson_attempts (lesson_id);
create index if not exists idx_requirement_progress_requirement_id on public.requirement_progress (requirement_id);
create index if not exists idx_specialties_curriculum_version_id on public.specialties (curriculum_version_id);
create index if not exists idx_user_badges_badge_id on public.user_badges (badge_id);
create index if not exists idx_xp_events_specialty_id on public.xp_events (specialty_id);
