-- 002: secure syllabus management for designated content managers.
-- After deploying this migration, create a user in Supabase Auth, then add that user's UUID
-- to public.content_managers using the SQL snippet shown in admin.html.

create table if not exists public.content_managers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.content_managers enable row level security;
revoke all on public.content_managers from anon, authenticated;

create or replace function public.is_content_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.content_managers cm
    where cm.user_id = (select auth.uid())
  );
$$;
revoke all on function public.is_content_manager() from public;
grant execute on function public.is_content_manager() to authenticated;

drop policy if exists "content_managers_manage_subjects" on public.subjects;
create policy "content_managers_manage_subjects" on public.subjects
for all to authenticated
using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "content_managers_manage_chapters" on public.chapters;
create policy "content_managers_manage_chapters" on public.chapters
for all to authenticated
using (public.is_content_manager())
with check (public.is_content_manager());

grant select on public.exams, public.subjects, public.chapters to anon, authenticated;
grant insert, update, delete on public.subjects, public.chapters to authenticated;
