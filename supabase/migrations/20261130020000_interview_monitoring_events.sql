-- Owner-scoped, non-punitive interview environment events. Camera frames are
-- never stored in this table; only event type, elapsed time and candidate notes.
create table if not exists public.interview_monitoring_events (
  event_id uuid primary key default gen_random_uuid(),
  client_event_id uuid not null,
  session_id uuid not null references public.interview_engine_sessions(session_id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null check (event_type in (
    'face_no_face', 'face_multiple', 'head_movement', 'head_turned_away',
    'camera_disconnected', 'camera_unavailable'
  )),
  elapsed_seconds integer not null check (elapsed_seconds >= 0),
  confidence smallint check (confidence is null or confidence between 0 and 100),
  candidate_note text check (candidate_note is null or length(candidate_note) <= 500),
  created_at timestamptz not null default now(),
  constraint interview_monitoring_event_idempotency unique (session_id, client_event_id)
);

create index if not exists interview_monitoring_events_owner_session_idx
  on public.interview_monitoring_events (user_id, session_id, created_at desc);

alter table public.interview_monitoring_events enable row level security;
drop policy if exists interview_monitoring_events_select_own on public.interview_monitoring_events;
create policy interview_monitoring_events_select_own
  on public.interview_monitoring_events for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.interview_monitoring_events to authenticated;
grant all on public.interview_monitoring_events to service_role;
