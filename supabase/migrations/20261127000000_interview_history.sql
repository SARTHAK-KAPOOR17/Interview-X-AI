-- Associate voice interview sessions with authenticated candidates so reports
-- and dashboard metrics can be scoped to the current user.
ALTER TABLE public.interview_engine_sessions
  ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS interview_type TEXT NOT NULL DEFAULT 'role',
  ADD COLUMN IF NOT EXISTS source_label TEXT;

CREATE INDEX IF NOT EXISTS interview_engine_sessions_user_started_idx
  ON public.interview_engine_sessions (user_id, started_at DESC)
  WHERE user_id IS NOT NULL;
