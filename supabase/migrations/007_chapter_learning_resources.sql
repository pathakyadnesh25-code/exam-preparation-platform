-- 007: dedicated chapter learning resources (notes, concepts, worked examples, videos)
begin;

create table if not exists public.chapter_notes (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  content_text text not null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chapter_concepts (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  short_description text,
  content_text text not null,
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.solved_examples (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  problem_text text not null,
  solution_steps text not null,
  final_answer text,
  difficulty text check (difficulty in ('easy','medium','hard')),
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.video_lessons (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  description text,
  video_url text not null,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0),
  display_order integer not null default 0,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chapter_notes_chapter_published
  on public.chapter_notes(chapter_id, is_published, display_order);
create index if not exists idx_chapter_concepts_chapter_published
  on public.chapter_concepts(chapter_id, is_published, display_order);
create index if not exists idx_solved_examples_chapter_published
  on public.solved_examples(chapter_id, is_published, display_order);
create index if not exists idx_video_lessons_chapter_published
  on public.video_lessons(chapter_id, is_published, display_order);

alter table public.chapter_notes enable row level security;
alter table public.chapter_concepts enable row level security;
alter table public.solved_examples enable row level security;
alter table public.video_lessons enable row level security;

drop policy if exists "published_chapter_notes_read" on public.chapter_notes;
create policy "published_chapter_notes_read" on public.chapter_notes
for select to anon, authenticated using (
  is_published and exists (
    select 1 from public.chapters c
    join public.subjects s on s.id=c.subject_id
    join public.exams e on e.id=s.exam_id
    where c.id=chapter_id and c.is_active and s.is_active and e.is_active
  )
);
drop policy if exists "content_managers_manage_chapter_notes" on public.chapter_notes;
create policy "content_managers_manage_chapter_notes" on public.chapter_notes
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "published_chapter_concepts_read" on public.chapter_concepts;
create policy "published_chapter_concepts_read" on public.chapter_concepts
for select to anon, authenticated using (
  is_published and exists (
    select 1 from public.chapters c
    join public.subjects s on s.id=c.subject_id
    join public.exams e on e.id=s.exam_id
    where c.id=chapter_id and c.is_active and s.is_active and e.is_active
  )
);
drop policy if exists "content_managers_manage_chapter_concepts" on public.chapter_concepts;
create policy "content_managers_manage_chapter_concepts" on public.chapter_concepts
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "published_solved_examples_read" on public.solved_examples;
create policy "published_solved_examples_read" on public.solved_examples
for select to anon, authenticated using (
  is_published and exists (
    select 1 from public.chapters c
    join public.subjects s on s.id=c.subject_id
    join public.exams e on e.id=s.exam_id
    where c.id=chapter_id and c.is_active and s.is_active and e.is_active
  )
);
drop policy if exists "content_managers_manage_solved_examples" on public.solved_examples;
create policy "content_managers_manage_solved_examples" on public.solved_examples
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "published_video_lessons_read" on public.video_lessons;
create policy "published_video_lessons_read" on public.video_lessons
for select to anon, authenticated using (
  is_published and exists (
    select 1 from public.chapters c
    join public.subjects s on s.id=c.subject_id
    join public.exams e on e.id=s.exam_id
    where c.id=chapter_id and c.is_active and s.is_active and e.is_active
  )
);
drop policy if exists "content_managers_manage_video_lessons" on public.video_lessons;
create policy "content_managers_manage_video_lessons" on public.video_lessons
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

grant select on public.chapter_notes, public.chapter_concepts,
  public.solved_examples, public.video_lessons to anon, authenticated;
grant insert, update, delete on public.chapter_notes, public.chapter_concepts,
  public.solved_examples, public.video_lessons to authenticated;

commit;
