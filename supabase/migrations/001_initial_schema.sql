-- Exam Preparation Platform: initial production-oriented schema
-- Run in Supabase SQL Editor after confirming this is the correct project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  target_exam text not null default 'jee-main',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  name text not null,
  slug text not null,
  display_order int not null default 0,
  is_active boolean not null default true,
  unique(exam_id, slug)
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  name text not null,
  slug text not null,
  chapter_number int,
  display_order int not null default 0,
  is_active boolean not null default true,
  unique(subject_id, slug)
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id),
  subject_id uuid not null references public.subjects(id),
  chapter_id uuid references public.chapters(id),
  subject_name text not null,
  chapter_name text,
  question_type text not null check (question_type in ('pyq','practice')),
  format text not null default 'single_choice' check (format in ('single_choice','multiple_choice','numerical','assertion_reason')),
  question_text text not null,
  question_media jsonb not null default '[]'::jsonb,
  options jsonb not null default '[]'::jsonb,
  marks numeric(7,2) not null default 4,
  negative_marks numeric(7,2) not null default 1,
  difficulty text check (difficulty in ('easy','medium','hard')),
  source_year int,
  source_name text,
  source_session text,
  source_shift text,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Deliberately separated from questions. Never grant anon/authenticated SELECT.
create table if not exists public.question_answer_keys (
  question_id uuid primary key references public.questions(id) on delete cascade,
  correct_answer jsonb not null,
  explanation text,
  verified_by text,
  updated_at timestamptz not null default now()
);

create table if not exists public.formulas (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id),
  subject_id uuid not null references public.subjects(id),
  chapter_id uuid references public.chapters(id),
  subject_name text not null,
  chapter_name text,
  title text not null,
  expression text not null,
  description text,
  unit text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.question_solutions (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  solution_text text not null,
  solution_media jsonb not null default '[]'::jsonb,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique(question_id)
);

create table if not exists public.mock_tests (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id),
  title text not null,
  test_type text not null check (test_type in ('full','four_chapter','half_syllabus','chapter')),
  duration_minutes int not null check (duration_minutes > 0),
  total_marks numeric(8,2) not null default 0,
  instructions text,
  is_published boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.mock_test_questions (
  mock_test_id uuid not null references public.mock_tests(id) on delete cascade,
  question_id uuid not null references public.questions(id),
  position int not null,
  primary key(mock_test_id, question_id),
  unique(mock_test_id, position)
);

create table if not exists public.test_attempts (
  id uuid primary key default gen_random_uuid(),
  mock_test_id uuid not null references public.mock_tests(id),
  student_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('in_progress','submitted','expired')),
  score numeric(9,2),
  total_marks numeric(9,2) not null default 0,
  correct_count int,
  incorrect_count int,
  unanswered_count int,
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.student_responses (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.test_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id),
  answer jsonb,
  is_correct boolean,
  marks_awarded numeric(8,2),
  time_spent_seconds int not null default 0,
  created_at timestamptz not null default now(),
  unique(attempt_id, question_id)
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  plan_code text not null,
  status text not null default 'pending' check (status in ('pending','active','expired','cancelled','failed')),
  starts_at timestamptz,
  ends_at timestamptz,
  provider_subscription_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  subscription_id uuid references public.subscriptions(id),
  provider text not null default 'razorpay',
  provider_order_id text unique,
  provider_payment_id text unique,
  amount_paise bigint not null check (amount_paise >= 0),
  currency text not null default 'INR',
  status text not null default 'created' check (status in ('created','authorized','captured','failed','refunded')),
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_filters on public.questions(exam_id, subject_id, chapter_id, source_year);
create index if not exists idx_questions_published on public.questions(is_published, question_type);
create index if not exists idx_mock_tests_published on public.mock_tests(is_published, test_type);
create index if not exists idx_attempts_student on public.test_attempts(student_id, created_at desc);
create index if not exists idx_responses_attempt on public.student_responses(attempt_id);

alter table public.profiles enable row level security;
alter table public.exams enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.questions enable row level security;
alter table public.question_answer_keys enable row level security;
alter table public.formulas enable row level security;
alter table public.question_solutions enable row level security;
alter table public.mock_tests enable row level security;
alter table public.mock_test_questions enable row level security;
alter table public.test_attempts enable row level security;
alter table public.student_responses enable row level security;
alter table public.subscriptions enable row level security;
alter table public.payments enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select to authenticated using (id = (select auth.uid()));
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

drop policy if exists "active_exams_read" on public.exams;
create policy "active_exams_read" on public.exams for select to anon, authenticated using (is_active);
drop policy if exists "active_subjects_read" on public.subjects;
create policy "active_subjects_read" on public.subjects for select to anon, authenticated using (is_active and exists(select 1 from public.exams e where e.id=exam_id and e.is_active));
drop policy if exists "active_chapters_read" on public.chapters;
create policy "active_chapters_read" on public.chapters for select to anon, authenticated using (is_active and exists(select 1 from public.subjects s join public.exams e on e.id=s.exam_id where s.id=subject_id and s.is_active and e.is_active));

drop policy if exists "published_questions_read" on public.questions;
create policy "published_questions_read" on public.questions for select to anon, authenticated using (is_published and verification_status='verified');
drop policy if exists "published_formulas_read" on public.formulas;
create policy "published_formulas_read" on public.formulas for select to anon, authenticated using (is_published);
drop policy if exists "published_solutions_read" on public.question_solutions;
create policy "published_solutions_read" on public.question_solutions for select to authenticated using (is_published and exists(select 1 from public.questions q where q.id=question_id and q.is_published));

drop policy if exists "published_tests_read" on public.mock_tests;
create policy "published_tests_read" on public.mock_tests for select to authenticated using (is_published);
drop policy if exists "published_test_questions_read" on public.mock_test_questions;
create policy "published_test_questions_read" on public.mock_test_questions for select to authenticated using (exists(select 1 from public.mock_tests t where t.id=mock_test_id and t.is_published));

drop policy if exists "attempts_read_own" on public.test_attempts;
create policy "attempts_read_own" on public.test_attempts for select to authenticated using (student_id=(select auth.uid()));
drop policy if exists "attempts_insert_own" on public.test_attempts;
create policy "attempts_insert_own" on public.test_attempts for insert to authenticated with check (student_id=(select auth.uid()) and status='in_progress');
drop policy if exists "responses_read_own" on public.student_responses;
create policy "responses_read_own" on public.student_responses for select to authenticated using (exists(select 1 from public.test_attempts a where a.id=attempt_id and a.student_id=(select auth.uid())));

drop policy if exists "subscriptions_read_own" on public.subscriptions;
create policy "subscriptions_read_own" on public.subscriptions for select to authenticated using (student_id=(select auth.uid()));
drop policy if exists "payments_read_own" on public.payments;
create policy "payments_read_own" on public.payments for select to authenticated using (student_id=(select auth.uid()));

-- Intentionally no client policies for question_answer_keys, payment writes, subscription writes,
-- test_attempt updates, or student_response writes. Privileged Edge Functions handle those.

-- Multi-examination catalogue shown in the Exams directory.
alter table public.exams add column if not exists category text not null default 'Other';
insert into public.exams(slug,name,category) values
('jee-main','JEE Main','Joint Entrance Examination'),
('jee-advanced','JEE Advanced','Joint Entrance Examination'),
('mht-cet','MHT CET','Joint Entrance Examination'),
('bitsat','BITSAT','Joint Entrance Examination'),
('comedk','COMEDK','Joint Entrance Examination'),
('wb-jee','WB JEE','Joint Entrance Examination'),
('kcet','KCET','Joint Entrance Examination'),
('viteee','VITEEE','Joint Entrance Examination'),
('ap-eapcet','AP EAPCET','Joint Entrance Examination'),
('ts-eamcet','TS EAMCET','Joint Entrance Examination'),
('iat-iiser','IAT (IISER)','Joint Entrance Examination'),
('nest-niser','NEST (NISER)','Joint Entrance Examination'),
('kvpy-sa','KVPY SA','Joint Entrance Examination'),
('kvpy-sb-sx','KVPY SB/SX','Joint Entrance Examination'),
('met-manipal','MET (Manipal)','Joint Entrance Examination'),
('neet','NEET','Medical'),
('mht-cet-biology','MHT CET (Biology)','Medical'),
('aiims','AIIMS','Medical'),
('jipmer','JIPMER','Medical'),
('gate-cse','GATE CSE','Graduate Aptitude Test in Engineering'),
('gate-ece','GATE ECE','Graduate Aptitude Test in Engineering'),
('gate-ee','GATE EE','Graduate Aptitude Test in Engineering'),
('gate-me','GATE ME','Graduate Aptitude Test in Engineering'),
('gate-ce','GATE CE','Graduate Aptitude Test in Engineering'),
('gate-pi','GATE PI','Graduate Aptitude Test in Engineering'),
('gate-in','GATE IN','Graduate Aptitude Test in Engineering'),
('gate-ds-ai','GATE Data Science and Artificial Intelligence','Graduate Aptitude Test in Engineering'),
('upsc-civil-service','UPSC Civil Service','Civil Services'),
('nda','NDA','Defence'),
('indian-army-agniveer-gd','Indian Army Agniveer GD','Defence'),
('ssc-cgl-tier-1','SSC CGL Tier I','Staff Selection Commission'),
('ssc-chsl-tier-1','SSC CHSL Tier I','Staff Selection Commission'),
('ssc-gd-constable','SSC GD Constable','Staff Selection Commission'),
('cbse-class-12','Class 12','CBSE'),
('rrb-ntpc','RRB NTPC','Railways'),
('rrb-ntpc-undergraduate','RRB NTPC Undergraduate','Railways'),
('ctet-paper-2','CTET Paper 2','Teaching'),
('ctet-paper-1','CTET Paper 1','Teaching'),
('ibps-rrb-clerk','IBPS RRB Clerk','Banking'),
('cuet-ug','CUET UG','Common University Entrance Test')
on conflict (slug) do update set name=excluded.name, category=excluded.category, is_active=true;

-- Ensure the default JEE Main subjects are present for the main exam.
insert into public.subjects(exam_id,name,slug,display_order)
select e.id,v.name,v.slug,v.ord from public.exams e cross join (values
 ('Physics','physics',1),('Chemistry','chemistry',2),('Mathematics','mathematics',3)
) v(name,slug,ord) where e.slug='jee-main' on conflict(exam_id,slug) do nothing;

-- API grants are paired with the RLS policies above; grants alone do not bypass RLS.
grant usage on schema public to anon, authenticated;
grant select on public.exams, public.subjects, public.chapters, public.questions to anon, authenticated;
grant select on public.formulas to anon, authenticated;
grant select on public.question_solutions to authenticated;
grant select on public.mock_tests, public.mock_test_questions to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert on public.test_attempts to authenticated;
grant select on public.student_responses, public.subscriptions, public.payments to authenticated;
-- No anon/authenticated grants on question_answer_keys. Service role is used only by Edge Functions.
