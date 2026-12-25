-- Shared rate limits, private interview plans and database-side progress totals.
-- Additive and safe to run more than once. No existing row is changed.

-- 1. Rate limits shared by every server. One row per caller and rule.
create table if not exists public.rate_limits (
  bucket text primary key,
  hits integer not null,
  expires_at timestamptz not null
);
create index if not exists rate_limits_expires_idx on public.rate_limits (expires_at);
alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from public, anon, authenticated;
grant select, insert, update, delete on public.rate_limits to service_role;

-- Counts one request in a single atomic statement, so parallel requests cannot slip past the limit.
create or replace function public.take_rate_limit(p_bucket text, p_limit integer, p_window_seconds integer)
returns table (allowed boolean, retry_after integer)
language plpgsql security invoker set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_hits integer;
  v_expires timestamptz;
begin
  insert into public.rate_limits as r (bucket, hits, expires_at)
  values (p_bucket, 1, v_now + make_interval(secs => p_window_seconds))
  on conflict (bucket) do update set
    hits = case when r.expires_at <= v_now then 1 else r.hits + 1 end,
    expires_at = case when r.expires_at <= v_now then excluded.expires_at else r.expires_at end
  returning r.hits, r.expires_at into v_hits, v_expires;
  -- Now and then, remove rows nobody needs any more.
  if random() < 0.01 then
    delete from public.rate_limits where bucket in (
      select old.bucket from public.rate_limits old where old.expires_at < v_now - interval '1 hour' limit 500 for update skip locked
    );
  end if;
  return query select v_hits <= p_limit, greatest(1, ceil(extract(epoch from v_expires - v_now))::integer);
end;
$$;
revoke all on function public.take_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, integer, integer) to service_role;

-- 2. The full interview plan with rubrics and expected answers, for the server only.
-- interview_engine_sessions can be read by the candidate, so it holds the plan without them.
create table if not exists public.interview_session_private (
  session_id uuid primary key references public.interview_engine_sessions(session_id) on delete cascade,
  active_plan jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.interview_session_private enable row level security;
revoke all on public.interview_session_private from public, anon, authenticated;
grant select, insert, update, delete on public.interview_session_private to service_role;

-- 3. Only the server writes interview sessions. Before this, a signed-in user could change
-- their own scores through the Supabase API. Reading their own rows still works.
revoke insert, update, delete on public.interview_engine_sessions from anon, authenticated;
drop policy if exists "Interview Sessions Insert Own" on public.interview_engine_sessions;
drop policy if exists "Interview Sessions Update Own" on public.interview_engine_sessions;

-- 4. Coding progress, added up in the database instead of sending every submission to the server.
create or replace function public.coding_practice_totals(p_user_id uuid, p_time_zone text)
returns jsonb
language sql stable security invoker set search_path = ''
as $$
  with mine as (
    select submission_id, problem_slug, submission_status, language, created_at
    from public.coding_practice_submissions where user_id = p_user_id
  ), days as (
    select to_char(created_at at time zone p_time_zone, 'YYYY-MM-DD') as day, count(*)::integer as total
    from mine where submission_status = 'accepted' group by 1
  )
  select jsonb_build_object(
    'submissions', (select count(*) from mine),
    'accepted', (select count(*) from mine where submission_status = 'accepted'),
    'solved', coalesce((select jsonb_agg(distinct problem_slug) from mine where submission_status = 'accepted'), '[]'::jsonb),
    'attempted', coalesce((select jsonb_agg(distinct problem_slug) from mine), '[]'::jsonb),
    'days', coalesce((select jsonb_object_agg(day, total) from days), '{}'::jsonb),
    'recent', coalesce((select jsonb_agg(to_jsonb(last) order by last.created_at desc) from (select * from mine order by created_at desc limit 5) last), '[]'::jsonb)
  );
$$;
revoke all on function public.coding_practice_totals(uuid, text) from public, anon, authenticated;
grant execute on function public.coding_practice_totals(uuid, text) to service_role;
