-- Aptitude practice stores user activity and timed assessment progress.
-- The curated question bank and answer key remain server-side in the application.

create table if not exists public.aptitude_attempts (
  attempt_id uuid primary key default gen_random_uuid(),
  request_id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  section text not null check (section in ('quantitative', 'logical', 'verbal')),
  topic text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  selected_option smallint not null check (selected_option between 0 and 3),
  is_correct boolean not null,
  time_spent_ms integer not null check (time_spent_ms >= 0),
  created_at timestamptz not null default now(),
  constraint aptitude_attempt_request_unique unique (user_id, request_id)
);

create index if not exists aptitude_attempts_user_created_idx
  on public.aptitude_attempts (user_id, created_at desc);
create index if not exists aptitude_attempts_user_topic_idx
  on public.aptitude_attempts (user_id, section, topic, created_at desc);

create table if not exists public.aptitude_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table if not exists public.aptitude_assessments (
  assessment_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_ids text[] not null check (cardinality(question_ids) = 30),
  answers jsonb not null default '{}'::jsonb,
  marked_question_ids text[] not null default '{}'::text[],
  duration_minutes integer not null default 90 check (duration_minutes = 90),
  starts_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'completed', 'expired')),
  score integer check (score is null or score between 0 and 100),
  correct_count integer check (correct_count is null or correct_count between 0 and 30),
  incorrect_count integer check (incorrect_count is null or incorrect_count between 0 and 30),
  unanswered_count integer check (unanswered_count is null or unanswered_count between 0 and 30),
  section_scores jsonb,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists aptitude_assessments_user_created_idx
  on public.aptitude_assessments (user_id, created_at desc);
create unique index if not exists aptitude_assessment_one_active_per_user_idx
  on public.aptitude_assessments (user_id) where status = 'in_progress';

alter table public.aptitude_attempts enable row level security;
alter table public.aptitude_bookmarks enable row level security;
alter table public.aptitude_assessments enable row level security;

drop policy if exists aptitude_attempts_select_own on public.aptitude_attempts;
create policy aptitude_attempts_select_own on public.aptitude_attempts
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists aptitude_bookmarks_select_own on public.aptitude_bookmarks;
create policy aptitude_bookmarks_select_own on public.aptitude_bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists aptitude_assessments_select_own on public.aptitude_assessments;
create policy aptitude_assessments_select_own on public.aptitude_assessments
  for select to authenticated using (user_id = (select auth.uid()));

-- Mutations and answer-key evaluation are performed by server-only service_role code.
grant select on public.aptitude_attempts to authenticated;
grant select on public.aptitude_bookmarks to authenticated;
grant select on public.aptitude_assessments to authenticated;
grant all on public.aptitude_attempts to service_role;
grant all on public.aptitude_bookmarks to service_role;
grant all on public.aptitude_assessments to service_role;
