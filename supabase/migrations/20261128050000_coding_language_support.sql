-- Expand the persisted language/status allow-lists for provider-discovered
-- language support. Existing coding submissions are preserved.
ALTER TABLE public.coding_submissions
    DROP CONSTRAINT IF EXISTS coding_submissions_language_check;

ALTER TABLE public.coding_submissions
    ADD CONSTRAINT coding_submissions_language_check
    CHECK (language IN ('c', 'cpp', 'java', 'javascript', 'python', 'typescript', 'go', 'csharp', 'rust', 'php'));

ALTER TABLE public.coding_submissions
    DROP CONSTRAINT IF EXISTS coding_submissions_submission_status_check;

ALTER TABLE public.coding_submissions
    ADD CONSTRAINT coding_submissions_submission_status_check
    CHECK (submission_status IN ('passed', 'failed', 'compile_error', 'runtime_error', 'time_limit', 'memory_limit', 'provider_error'));
