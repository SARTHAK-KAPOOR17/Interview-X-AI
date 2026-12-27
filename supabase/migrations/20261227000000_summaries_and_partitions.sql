-- Keeps lists cheap and large tables fast. The app also works before this is applied, only slower.
-- Safe to run twice. Run it as a whole: each table is changed completely or not at all.

-- 1. The short form of a report. Lists read this and not the whole conversation.
-- It is only a copy: the server writes it again when the interview or the way of reading it has changed.
create table if not exists public.interview_reports (
  session_id uuid primary key references public.interview_engine_sessions(session_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  started_at timestamptz not null,
  source_updated_at timestamptz not null,
  version integer not null,
  report jsonb not null
);
create index if not exists interview_reports_user_started_idx on public.interview_reports (user_id, started_at desc);
alter table public.interview_reports enable row level security;
revoke all on public.interview_reports from anon, authenticated;
grant select, insert, update, delete on public.interview_reports to service_role;

-- 2. Large tables in parts. Every query names the user or the interview, so it opens one part of eight and its small
-- index. The parts live in a schema that the API does not show, because the rules of the main table do not protect them.
create schema if not exists parts;
revoke all on schema parts from public;

create or replace function parts.split(p_table text, p_key text, p_id text, p_unique text) returns void
language plpgsql set search_path = '' as $$
declare
  old_name text := p_table || '_before';
  kind "char" := (select relkind from pg_catalog.pg_class where oid = to_regclass('public.' || quote_ident(p_table)));
  part integer; before bigint; after bigint; item record;
  foreign_keys text[]; indexes text[]; policies text[];
begin
  if kind is null or kind = 'p' then return; end if;
  -- Nobody may write while the rows are copied.
  execute format('lock table public.%I in access exclusive mode', p_table);

  select array_agg(format('alter table public.%I add constraint %I %s', p_table, conname, pg_catalog.pg_get_constraintdef(oid))) into foreign_keys
    from pg_catalog.pg_constraint where conrelid = to_regclass('public.' || quote_ident(p_table)) and contype = 'f';
  select array_agg(pg_catalog.pg_get_indexdef(i.indexrelid)) into indexes
    from pg_catalog.pg_index i where i.indrelid = to_regclass('public.' || quote_ident(p_table)) and not i.indisunique;
  select array_agg(format('create policy %I on public.%I for %s to %s using (%s)', policyname, p_table, cmd, array_to_string(roles, ', '), qual)) into policies
    from pg_catalog.pg_policies where schemaname = 'public' and tablename = p_table;

  execute format('alter table public.%I rename to %I', p_table, old_name);
  execute format('create table public.%I (like public.%I including defaults including constraints including comments) partition by hash (%I)', p_table, old_name, p_key);
  for part in 0..7 loop
    execute format('create table parts.%I partition of public.%I for values with (modulus 8, remainder %s)', p_table || '_' || part, p_table, part);
    execute format('alter table parts.%I enable row level security', p_table || '_' || part);
  end loop;
  execute format('insert into public.%I select * from public.%I', p_table, old_name);
  execute format('select count(*) from public.%I', old_name) into before;
  execute format('select count(*) from public.%I', p_table) into after;
  if before <> after then raise exception '% rows of % were copied, but there are %.', after, p_table, before; end if;

  -- Names are free again only after the old table is gone.
  execute format('drop table public.%I', old_name);
  -- A partitioned table can only promise that something is unique together with its key.
  execute format('alter table public.%I add primary key (%I, %I)', p_table, p_key, p_id);
  execute format('alter table public.%I add constraint %I unique (%s)', p_table, p_table || '_once', p_unique);
  for item in select unnest(foreign_keys || indexes) as command loop execute item.command; end loop;
  execute format('alter table public.%I enable row level security', p_table);
  for item in select unnest(policies) as command loop execute item.command; end loop;
  execute format('revoke all on public.%I from anon, authenticated', p_table);
  execute format('grant select on public.%I to authenticated', p_table);
  execute format('grant select, insert, update, delete on public.%I to service_role', p_table);
end $$;
revoke all on function parts.split(text, text, text, text) from public;

select parts.split('aptitude_attempts', 'user_id', 'attempt_id', 'user_id, request_id');
select parts.split('coding_practice_submissions', 'user_id', 'submission_id', 'user_id, request_id');
select parts.split('interview_monitoring_events', 'session_id', 'event_id', 'session_id, client_event_id');

-- 3. Aptitude progress, added up in the database instead of sending every answer to the server.
-- Each question is [id, attempts, right ones, milliseconds, whether the newest one was right].
create or replace function public.aptitude_totals(p_user_id uuid) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with mine as (
    select question_id, is_correct, time_spent_ms, created_at, attempt_id from public.aptitude_attempts where user_id = p_user_id
  ), questions as (
    select question_id, count(*) as attempts, count(*) filter (where is_correct) as correct, sum(time_spent_ms) as time_ms,
      (array_agg(is_correct order by created_at desc, attempt_id))[1] as latest, max(created_at) as last_at
    from mine group by question_id
  )
  select jsonb_build_object(
    'days', coalesce((select jsonb_agg(distinct to_char(created_at at time zone 'UTC', 'YYYY-MM-DD')) from mine), '[]'::jsonb),
    'questions', coalesce((select jsonb_agg(jsonb_build_array(question_id, attempts, correct, time_ms, latest) order by last_at desc) from questions), '[]'::jsonb)
  );
$$;
revoke all on function public.aptitude_totals(uuid) from public, anon, authenticated;
grant execute on function public.aptitude_totals(uuid) to service_role;

-- The API remembers the tables. This tells it to look again.
notify pgrst, 'reload schema';
