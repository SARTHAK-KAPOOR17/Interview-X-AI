-- Session state and capability-token hashes for the voice interview engine.
-- The table intentionally has no anon/authenticated policies. Server code accesses
-- it through the Supabase service role and sends only a one-time raw token to the client.
CREATE TABLE IF NOT EXISTS public.interview_engine_sessions (
    session_id UUID PRIMARY KEY,
    token_hash TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('waiting', 'greeting', 'in_progress', 'concluding', 'completed')),
    started_at TIMESTAMPTZ NOT NULL,
    session_state JSONB NOT NULL,
    lock_token UUID,
    locked_until TIMESTAMPTZ,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.interview_engine_sessions
    ADD COLUMN IF NOT EXISTS lock_token UUID,
    ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

ALTER TABLE public.interview_engine_sessions ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS interview_engine_sessions_status_updated_idx
    ON public.interview_engine_sessions (status, updated_at DESC);
