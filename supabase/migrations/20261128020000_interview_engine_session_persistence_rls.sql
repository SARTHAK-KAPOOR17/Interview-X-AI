-- Complete the interview engine session schema expected by the application.
-- This migration preserves existing rows and does not touch resume tables or
-- Storage buckets/policies.

CREATE TABLE IF NOT EXISTS public.interview_engine_sessions (
    session_id UUID PRIMARY KEY,
    token_hash TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('waiting', 'greeting', 'in_progress', 'concluding', 'completed')),
    started_at TIMESTAMPTZ NOT NULL,
    session_state JSONB NOT NULL,
    lock_token UUID,
    locked_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    interview_type TEXT NOT NULL DEFAULT 'role',
    source_label TEXT
);

-- Fill in columns added by earlier session/history migrations when one was
-- only partially applied. Existing session rows are retained.
ALTER TABLE public.interview_engine_sessions
    ADD COLUMN IF NOT EXISTS lock_token UUID,
    ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS interview_type TEXT NOT NULL DEFAULT 'role',
    ADD COLUMN IF NOT EXISTS source_label TEXT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX IF NOT EXISTS interview_engine_sessions_status_updated_idx
    ON public.interview_engine_sessions (status, updated_at DESC);

CREATE INDEX IF NOT EXISTS interview_engine_sessions_user_started_idx
    ON public.interview_engine_sessions (user_id, started_at DESC)
    WHERE user_id IS NOT NULL;

ALTER TABLE public.interview_engine_sessions ENABLE ROW LEVEL SECURITY;

-- The application uses service_role only on the server. The server reads,
-- inserts/upserts, and updates session rows; browser users receive owner-scoped
-- table access. RLS has no anon or PUBLIC policies.
GRANT SELECT, INSERT, UPDATE ON TABLE public.interview_engine_sessions
    TO authenticated, service_role;

DROP POLICY IF EXISTS "Interview Sessions Select Own" ON public.interview_engine_sessions;
DROP POLICY IF EXISTS "Interview Sessions Insert Own" ON public.interview_engine_sessions;
DROP POLICY IF EXISTS "Interview Sessions Update Own" ON public.interview_engine_sessions;

CREATE POLICY "Interview Sessions Select Own"
    ON public.interview_engine_sessions
    FOR SELECT TO authenticated
    USING (auth.uid() = user_id);

CREATE POLICY "Interview Sessions Insert Own"
    ON public.interview_engine_sessions
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Interview Sessions Update Own"
    ON public.interview_engine_sessions
    FOR UPDATE TO authenticated
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);
