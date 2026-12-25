-- Each interview session has one final coding submission. This makes retries
-- after a network timeout idempotent and prevents concurrent duplicate saves.
-- Existing submissions are preserved; if this index cannot be created because
-- historical duplicates already exist, inspect those rows before applying it.
CREATE UNIQUE INDEX IF NOT EXISTS coding_submissions_one_final_per_session_idx
    ON public.coding_submissions (session_id);
