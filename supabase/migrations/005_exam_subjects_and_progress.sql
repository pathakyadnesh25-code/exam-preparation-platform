-- 005: seed the subject structure for the five launch examinations
-- and create private per-student chapter progress tracking.
begin;

-- Subject catalogues. Existing subject IDs are preserved on conflict.
insert into public.subjects (exam_id, name, slug, display_order, is_active)
select e.id, v.name, v.slug, v.display_order, true
from public.exams e
join (values
  ('jee-main','Physics','physics',1),
  ('jee-main','Chemistry','chemistry',2),
  ('jee-main','Mathematics','mathematics',3),
  ('jee-advanced','Physics','physics',1),
  ('jee-advanced','Chemistry','chemistry',2),
  ('jee-advanced','Mathematics','mathematics',3),
  ('neet','Physics','physics',1),
  ('neet','Chemistry','chemistry',2),
  ('neet','Biology','biology',3),
  ('mht-cet','Physics','physics',1),
  ('mht-cet','Chemistry','chemistry',2),
  ('mht-cet','Mathematics','mathematics',3),
  ('mht-cet-biology','Physics','physics',1),
  ('mht-cet-biology','Chemistry','chemistry',2),
  ('mht-cet-biology','Biology','biology',3)
) as v(exam_slug, name, slug, display_order)
  on true
where e.slug = v.exam_slug
  and e.is_active = true
on conflict (exam_id, slug) do update
set name = excluded.name,
    display_order = excluded.display_order,
    is_active = true;

-- Progress is private to each student. Content completion and question
-- performance are stored separately so dashboards can show meaningful metrics.
create table if not exists public.chapter_progress (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','completed')),
  progress_percent numeric(5,2) not null default 0
    check (progress_percent >= 0 and progress_percent <= 100),
  content_percent numeric(5,2) not null default 0
    check (content_percent >= 0 and content_percent <= 100),
  practice_questions_solved integer not null default 0
    check (practice_questions_solved >= 0),
  pyqs_attempted integer not null default 0
    check (pyqs_attempted >= 0),
  last_studied_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, chapter_id)
);

create index if not exists idx_chapter_progress_student_recent
  on public.chapter_progress(student_id, last_studied_at desc);

alter table public.chapter_progress enable row level security;

drop policy if exists "chapter_progress_read_own" on public.chapter_progress;
create policy "chapter_progress_read_own"
on public.chapter_progress for select to authenticated
using (student_id = (select auth.uid()));

drop policy if exists "chapter_progress_insert_own" on public.chapter_progress;
create policy "chapter_progress_insert_own"
on public.chapter_progress for insert to authenticated
with check (
  student_id = (select auth.uid())
  and exists (
    select 1 from public.chapters c
    join public.subjects s on s.id = c.subject_id
    join public.exams e on e.id = s.exam_id
    where c.id = chapter_id and c.is_active and s.is_active and e.is_active
  )
);

drop policy if exists "chapter_progress_update_own" on public.chapter_progress;
create policy "chapter_progress_update_own"
on public.chapter_progress for update to authenticated
using (student_id = (select auth.uid()))
with check (
  student_id = (select auth.uid())
  and exists (
    select 1 from public.chapters c
    join public.subjects s on s.id = c.subject_id
    join public.exams e on e.id = s.exam_id
    where c.id = chapter_id and c.is_active and s.is_active and e.is_active
  )
);

grant select, insert, update on public.chapter_progress to authenticated;

create or replace function public.set_chapter_progress_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_chapter_progress_updated_at
  on public.chapter_progress;
create trigger set_chapter_progress_updated_at
before update on public.chapter_progress
for each row execute function public.set_chapter_progress_updated_at();

commit;
