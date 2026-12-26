-- States who may use each table. New Supabase projects give no access by default, and older ones give
-- signed-in users more than the app needs, such as changing their own role in public.users.
-- Row level security still limits every user to their own rows.

revoke all on all tables in schema public from anon, authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

-- Used with the visitor's own session, in the browser or on the server.
grant select, insert, update, delete on public.resumes to authenticated;
grant insert on public.interview_configs to authenticated;
grant select on public.interviews to authenticated;
grant insert on public.crisis_scenarios to authenticated;

-- Read only: the server writes these, so that nobody can invent a result.
grant select on
  public.interview_engine_sessions,
  public.coding_submissions,
  public.coding_practice_submissions,
  public.coding_practice_assessments,
  public.aptitude_attempts,
  public.aptitude_bookmarks,
  public.aptitude_assessments,
  public.interview_monitoring_events
to authenticated;

-- Runs with full rights when someone signs up, so it must not look up names in other schemas.
alter function public.handle_new_user() set search_path = '';
