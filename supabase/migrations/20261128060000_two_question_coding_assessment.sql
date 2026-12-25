-- Store one idempotent final submission for each of the two assessment questions.
-- Existing rows are preserved and assigned question_index = 0 (Question 1).
-- Apply after 20261128040000_coding_submission_idempotency.sql and
-- 20261128050000_coding_language_support.sql. No resume or Storage objects are changed.

ALTER TABLE public.coding_submissions
    ADD COLUMN IF NOT EXISTS question_index SMALLINT NOT NULL DEFAULT 0;

ALTER TABLE public.coding_submissions
    DROP CONSTRAINT IF EXISTS coding_submissions_question_index_check;

ALTER TABLE public.coding_submissions
    ADD CONSTRAINT coding_submissions_question_index_check
    CHECK (question_index IN (0, 1));

DROP INDEX IF EXISTS public.coding_submissions_one_final_per_session_idx;

CREATE UNIQUE INDEX IF NOT EXISTS coding_submissions_one_final_per_question_idx
    ON public.coding_submissions (session_id, question_index);
