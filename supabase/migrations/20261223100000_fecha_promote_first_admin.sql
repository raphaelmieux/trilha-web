/*
  Fecha `promote_first_admin` para quem não é o dono do banco, e fixa o
  `search_path` das três funções que nasceram sem ele.

  `promote_first_admin(p_email)` torna administrador o perfil daquele e-mail
  quando ainda não existe administrador nenhum. Ela foi escrita para ser
  chamada uma vez, no editor SQL do painel — é o que a tela de admin manda
  fazer —, e lá ela roda como `postgres`. Só que o Supabase dá `EXECUTE` a
  `anon` e `authenticated` em toda função nova do schema `public`, por
  privilégio padrão, e a função é `SECURITY DEFINER`: pela API REST,
  `/rest/v1/rpc/promote_first_admin`, qualquer visitante sem login poderia
  chamá-la com o próprio e-mail.

  Hoje há um administrador, e com ele a função devolve falso sem fazer nada.
  O buraco reabre no dia em que essa linha deixar de ser admin — e aí o
  primeiro a chamar vira dono do painel, de revogar certificados e de ler
  todos os perfis. É a mesma armadilha que `admin_certificate_counts` já
  tinha: `revoke ... from public` não tira a concessão que o privilégio
  padrão deu a `anon` com nome próprio. Aquela função confere o admin por
  dentro e recusa; esta não tem o que conferir, porque existe justamente
  para quando não há admin.

  O `search_path` fixo é o que impede uma função `SECURITY DEFINER` de
  resolver `user_profiles` num schema que outra pessoa criou antes de
  `public`. `is_admin` é lida em toda política de admin, e `update_updated_at`
  roda em todo UPDATE de perfil.

  Tudo aqui é idempotente: revogar o que já foi revogado e fixar o mesmo
  `search_path` de novo não muda nada.
*/

revoke execute on function public.promote_first_admin(text) from public, anon, authenticated;

alter function public.promote_first_admin(text) set search_path = public, pg_temp;
alter function public.is_admin() set search_path = public, pg_temp;
alter function public.update_updated_at() set search_path = public, pg_temp;

-- A contagem continua para quem entrou; quem não entrou nunca foi admin.
revoke execute on function public.admin_certificate_counts() from anon;
