# System design

How InterviewX AI stays correct and available when it runs on several servers and when a service it depends on fails.

| Concern | Approach | Code |
|---|---|---|
| Several servers, one interview | The database is the source of truth. Each save checks that nobody else saved first (optimistic concurrency, with `updated_at` as the version). An expiring lock in the database allows one action at a time. | `src/lib/interview-engine/session-manager.ts` |
| Private data | Rubrics and expected answers are in `interview_session_private`, which only the server can read. | same |
| Links written by strangers | Only public addresses are opened. The check runs on the address that is really connected to, so a changed DNS answer or a redirect cannot get around it. | `src/lib/research/visit.ts` |
| Invented findings | Each finding of the AI must quote its source word for word, or it is dropped. | `src/lib/research/review.ts` |
| Abuse and cost | Rate limits are counted in Postgres and shared by all servers. If the database fails, each server limits by itself. | `src/lib/resilience/rate-limit.ts` |
| A service that keeps failing | A circuit breaker pauses calls to Judge0 or a Gemini model for a minute and uses the backup. | `src/lib/resilience/circuit-breaker.ts` |
| Traffic peaks | A bulkhead runs 16 Judge0 cases at once per server. Others wait in a short line, then get a "busy" message. | `src/lib/resilience/bulkhead.ts` |
| Large histories | Postgres adds up coding progress and returns only the totals. | `coding_practice_totals` in the migration |
| Repeated reads | Test inputs and the language list are cached by the CDN and the browser. | `replyCached` in `src/lib/coding-practice/api.ts` |
| Repeated requests | A `requestId` with a unique constraint saves each submission once. | `coding_practice_submissions` |
| Finding problems | JSON log lines, one per event, and `GET /api/health`. | `src/lib/observability/log.ts`, `src/instrumentation.ts` |

Limits are set in `LIMITS` in `rate-limit.ts`. The circuit breaker and the bulkhead keep their state per server on purpose, because they must work without a network call.

## Database

Apply `supabase/migrations/20261225000000_system_design_foundations.sql`. The app also works without it, with these gaps: rate limits count per server, progress is added up by the server, and another server does not have the rubrics.

## Not built

**A durable queue for running code.** Run and submit still wait for the result. A queue needs a worker that is always on, which Vercel does not provide. The code runner in `server/code-runner` keeps a line of 200 in memory. For several runners, use a Judge0 server with its own queue: set `JUDGE0_API_URL` to it.
