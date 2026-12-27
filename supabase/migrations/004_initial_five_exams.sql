-- 004: restrict the initial public launch to five examinations.
-- Existing exam IDs are preserved so subjects, chapters, questions and tests remain linked.
begin;

insert into public.exams (slug, name, category, is_active)
values
  ('jee-main', 'JEE Main', 'Engineering Entrance', true),
  ('jee-advanced', 'JEE Advanced', 'Engineering Entrance', true),
  ('neet', 'NEET UG', 'Medical Entrance', true),
  ('mht-cet', 'MHT-CET PCM', 'Maharashtra CET', true),
  ('mht-cet-biology', 'MHT-CET PCB', 'Maharashtra CET', true)
on conflict (slug) do update
set name = excluded.name,
    category = excluded.category,
    is_active = true;

update public.exams
set is_active = false
where slug not in ('jee-main', 'jee-advanced', 'neet', 'mht-cet', 'mht-cet-biology');

-- Ensure inactive-exam questions, formulas and tests cannot be read through direct API queries.
drop policy if exists "published_questions_read" on public.questions;
create policy "published_questions_read" on public.questions
for select to anon, authenticated
using (
  is_published
  and verification_status = 'verified'
  and exists (select 1 from public.exams e where e.id = exam_id and e.is_active)
);

drop policy if exists "published_formulas_read" on public.formulas;
create policy "published_formulas_read" on public.formulas
for select to anon, authenticated
using (
  is_published
  and exists (select 1 from public.exams e where e.id = exam_id and e.is_active)
);

drop policy if exists "published_tests_read" on public.mock_tests;
create policy "published_tests_read" on public.mock_tests
for select to authenticated
using (
  is_published
  and exists (select 1 from public.exams e where e.id = exam_id and e.is_active)
);

drop policy if exists "published_test_questions_read" on public.mock_test_questions;
create policy "published_test_questions_read" on public.mock_test_questions
for select to authenticated
using (
  exists (
    select 1
    from public.mock_tests t
    join public.exams e on e.id = t.exam_id
    where t.id = mock_test_id
      and t.is_published
      and e.is_active
  )
);

commit;
