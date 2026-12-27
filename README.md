# Exam Preparation Platform

Independent JEE Main preparation platform, separate from EDUVORA.

## Frontend pages
- `index.html` — marketing homepage
- `auth.html` — Supabase email/password sign-in and sign-up
- `dashboard.html` — authenticated student dashboard
- `pyqs.html` — searchable published-question browser
- `formulas.html` — searchable formula library
- `tests.html` — four test formats
- `test.html` — timed test attempt interface

## Backend
- Supabase PostgreSQL schema: `supabase/migrations/001_initial_schema.sql`
- Supabase Edge Function: `supabase/functions/submit-test/index.ts`
- Browser configuration: `js/config.js` (publishable key only)

## Setup required
1. Run the SQL migration in Supabase SQL Editor.
2. Enable email authentication in Supabase Auth. Configure the production site URL and allowed redirect URLs.
3. Deploy the Edge Function: `supabase functions deploy submit-test`.
4. Set Edge Function secrets through the Supabase CLI/dashboard. Never add the service-role key to frontend files or Git.
5. Verify RLS with a separate test student account before importing content.
6. Add verified question records and answer keys only after content review.

## Security design
- The browser uses only the Supabase publishable key.
- Correct answer keys live in `question_answer_keys`, with RLS enabled and no client SELECT policy.
- The `submit-test` Edge Function verifies the student's JWT, grades submissions server-side and updates the attempt using the service role.
- Students can read only their own profile, attempts, responses and billing records.
- Payment creation and subscription activation must be implemented through a server-side payment-verification function before accepting real money.

## Current status and limitations
The repository contains the first connected frontend and a backend schema/function scaffold. The SQL migration and Edge Function must still be deployed in the Supabase project and tested end-to-end. The question bank, formulas and test configurations are intentionally not populated yet. Rank/percentile predictions, time-per-question capture, robust autosave/resume, admin/content-manager tools, payment verification, email flows and production monitoring remain separate implementation and QA tasks.

## Local preview
Open `index.html` with a local static server (for example, VS Code Live Server). Supabase Auth redirects must be configured for the local URL.
