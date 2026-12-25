-- Store metadata for files in the private resumes Storage bucket.
-- This migration does not change the bucket or Storage object policies.
-- gen_random_uuid() is built into supported PostgreSQL versions; no UUID
-- extension is needed.

CREATE TABLE IF NOT EXISTS public.resumes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size BIGINT DEFAULT 0,
    mime_type TEXT DEFAULT 'application/pdf',
    storage_bucket TEXT DEFAULT 'resumes',
    parsed_summary TEXT,
    truth_score NUMERIC DEFAULT 100,
    verified_claims_count INT DEFAULT 0,
    flagged_claims_count INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pending resumes do not have evaluation results; keep those values nullable.
ALTER TABLE public.resumes ALTER COLUMN truth_score DROP NOT NULL;
ALTER TABLE public.resumes ALTER COLUMN verified_claims_count DROP NOT NULL;
ALTER TABLE public.resumes ALTER COLUMN flagged_claims_count DROP NOT NULL;
ALTER TABLE public.resumes ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.resumes FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.resumes TO authenticated;

DROP POLICY IF EXISTS "Resumes Read Own" ON public.resumes;
DROP POLICY IF EXISTS "Resumes Insert Own" ON public.resumes;
DROP POLICY IF EXISTS "Resumes Update Own" ON public.resumes;
DROP POLICY IF EXISTS "Resumes Delete Own" ON public.resumes;

CREATE POLICY "Resumes Read Own" ON public.resumes
FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Resumes Insert Own" ON public.resumes
FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Resumes Update Own" ON public.resumes
FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Resumes Delete Own" ON public.resumes
FOR DELETE TO authenticated
USING (auth.uid() = user_id);
