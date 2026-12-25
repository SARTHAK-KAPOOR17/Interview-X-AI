-- Independent Coding Practice records. These tables do not reference or mutate
-- interview_engine_sessions, coding_problems, or coding_submissions.
create table if not exists public.coding_practice_submissions (
  submission_id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  problem_slug text not null,
  language text not null,
  submitted_code text not null,
  submission_status text not null check (submission_status in ('accepted','wrong_answer','compile_error','runtime_error','time_limit','memory_limit','provider_error')),
  public_tests_passed integer not null default 0 check (public_tests_passed >= 0),
  public_tests_total integer not null default 0 check (public_tests_total >= 0),
  hidden_tests_passed integer not null default 0 check (hidden_tests_passed >= 0),
  hidden_tests_total integer not null default 0 check (hidden_tests_total >= 0),
  runtime_ms integer check (runtime_ms is null or runtime_ms >= 0),
  memory_kb integer check (memory_kb is null or memory_kb >= 0),
  public_test_results jsonb not null default '[]'::jsonb,
  hidden_result_summary jsonb not null default '[]'::jsonb,
  assessment_id uuid,
  created_at timestamptz not null default now(),
  constraint coding_practice_submission_request_unique unique (user_id, request_id)
);

create index if not exists coding_practice_submissions_user_created_idx
  on public.coding_practice_submissions (user_id, created_at desc);
create index if not exists coding_practice_submissions_user_problem_idx
  on public.coding_practice_submissions (user_id, problem_slug, created_at desc);
create index if not exists coding_practice_submissions_assessment_idx
  on public.coding_practice_submissions (assessment_id, user_id, created_at desc);

create table if not exists public.coding_practice_assessments (
  assessment_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  duration_minutes integer not null default 90 check (duration_minutes in (60,75,90,120)),
  starts_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  status text not null default 'in_progress' check (status in ('in_progress','completed','expired')),
  problem_slugs text[] not null check (cardinality(problem_slugs) = 3),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists coding_practice_assessments_user_created_idx
  on public.coding_practice_assessments (user_id, created_at desc);
create unique index if not exists coding_practice_one_active_assessment_per_user_idx
  on public.coding_practice_assessments (user_id) where status = 'in_progress';

alter table public.coding_practice_submissions enable row level security;
alter table public.coding_practice_assessments enable row level security;

drop policy if exists coding_practice_submissions_select_own on public.coding_practice_submissions;
create policy coding_practice_submissions_select_own on public.coding_practice_submissions
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists coding_practice_assessments_select_own on public.coding_practice_assessments;
create policy coding_practice_assessments_select_own on public.coding_practice_assessments
  for select to authenticated using (user_id = (select auth.uid()));

-- Browsers can read only their own records. Inserts, timer changes and result
-- writes are server-only; service_role never enters client bundles.
grant select on public.coding_practice_submissions to authenticated;
grant select on public.coding_practice_assessments to authenticated;
grant all on public.coding_practice_submissions to service_role;
grant all on public.coding_practice_assessments to service_role;
