-- Coding round problem and submission storage.
-- Apply after the interview_engine_sessions migration. Existing interview,
-- resume, and Storage data and policies are not modified.

CREATE TABLE IF NOT EXISTS public.coding_problems (
    problem_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL UNIQUE REFERENCES public.interview_engine_sessions(session_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.coding_submissions (
    submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES public.interview_engine_sessions(session_id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    problem_id UUID NOT NULL REFERENCES public.coding_problems(problem_id) ON DELETE CASCADE,
    language TEXT NOT NULL CHECK (language IN ('javascript', 'python', 'java', 'cpp', 'typescript')),
    submitted_code TEXT NOT NULL,
    public_tests_passed INTEGER NOT NULL DEFAULT 0 CHECK (public_tests_passed >= 0),
    public_tests_total INTEGER NOT NULL CHECK (public_tests_total >= 0),
    hidden_tests_passed INTEGER NOT NULL DEFAULT 0 CHECK (hidden_tests_passed >= 0),
    hidden_tests_total INTEGER NOT NULL CHECK (hidden_tests_total >= 0),
    runtime_ms INTEGER,
    memory_kb BIGINT,
    submission_status TEXT NOT NULL CHECK (submission_status IN ('passed', 'failed', 'compile_error', 'runtime_error', 'time_limit', 'provider_error')),
    coding_score NUMERIC CHECK (coding_score >= 0 AND coding_score <= 100),
    qualitative_feedback JSONB NOT NULL DEFAULT '{}'::jsonb,
    public_test_results JSONB NOT NULL DEFAULT '[]'::jsonb,
    hidden_test_results JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS coding_submissions_user_created_idx
    ON public.coding_submissions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS coding_submissions_session_created_idx
    ON public.coding_submissions (session_id, created_at DESC);

ALTER TABLE public.coding_problems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coding_submissions ENABLE ROW LEVEL SECURITY;

-- Problem JSON contains private test data. Only the server service role may
-- read or write it; no browser role receives table privileges.
GRANT SELECT, INSERT, UPDATE ON TABLE public.coding_problems TO service_role;

-- Candidate code and results are visible only to their authenticated owner.
GRANT SELECT, INSERT ON TABLE public.coding_submissions TO authenticated, service_role;

DROP POLICY IF EXISTS "Coding Submissions Select Own" ON public.coding_submissions;
DROP POLICY IF EXISTS "Coding Submissions Insert Own" ON public.coding_submissions;

CREATE POLICY "Coding Submissions Select Own"
    ON public.coding_submissions
    FOR SELECT TO authenticated
    USING (
      auth.uid() = user_id
      AND EXISTS (
        SELECT 1 FROM public.interview_engine_sessions AS interview_session
        WHERE interview_session.session_id = coding_submissions.session_id
          AND interview_session.user_id = auth.uid()
      )
    );

CREATE POLICY "Coding Submissions Insert Own"
    ON public.coding_submissions
    FOR INSERT TO authenticated
    WITH CHECK (
      auth.uid() = user_id
      AND EXISTS (
        SELECT 1 FROM public.interview_engine_sessions AS interview_session
        WHERE interview_session.session_id = coding_submissions.session_id
          AND interview_session.user_id = auth.uid()
      )
    );
