-- 003: content studio permissions for designated content managers.
-- Question answer keys remain private and are never writable from the browser.
drop policy if exists "content_managers_manage_questions" on public.questions;
create policy "content_managers_manage_questions" on public.questions
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "content_managers_manage_formulas" on public.formulas;
create policy "content_managers_manage_formulas" on public.formulas
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "content_managers_manage_solutions" on public.question_solutions;
create policy "content_managers_manage_solutions" on public.question_solutions
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "content_managers_manage_mock_tests" on public.mock_tests;
create policy "content_managers_manage_mock_tests" on public.mock_tests
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

drop policy if exists "content_managers_manage_mock_test_questions" on public.mock_test_questions;
create policy "content_managers_manage_mock_test_questions" on public.mock_test_questions
for all to authenticated using (public.is_content_manager())
with check (public.is_content_manager());

grant select, insert, update, delete on public.questions, public.formulas,
  public.question_solutions, public.mock_tests, public.mock_test_questions
to authenticated;

-- No policies or grants are added to question_answer_keys.
