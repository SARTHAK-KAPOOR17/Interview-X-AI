# Security

Found a problem? Please contact the [owner of this repository](https://github.com/SARTHAK-KAPOOR17) first and leave the details out of public issues.

## What protects the app

| Risk | Protection | Where |
|---|---|---|
| Another website acts in a visitor's name (CSRF) | Every API request that changes something must come from this site and be JSON. A form on another website can do neither. Cookies are `SameSite=Lax`. | [`request-guard.ts`](src/lib/security/request-guard.ts), run by [`proxy.ts`](src/proxy.ts) |
| Foreign scripts run in a page (XSS) | React escapes all text. The content policy allows script files from this site and from one version of the code editor only, and turns off scripts inside HTML attributes. | [`headers.ts`](src/lib/security/headers.ts) |
| Wrong or huge input | Requests are limited to 256 KB, resumes to 5 MB. Each route takes only the fields it knows, with a length for each. | `src/app/api` |
| Dangerous files | Only PDF and DOCX, checked by their first bytes and not only by name. A Word file may unpack to 8 MB at most. Files go into a private bucket. | [`resume-parser.ts`](src/lib/resume/resume-parser.ts) |
| Stolen sign-in | Supabase replaces the refresh token at each use. An old one stops working after ten seconds. Password links work once. | Supabase Auth |
| Reading other people's data | Row level security on every table, and each route checks the owner. | `supabase/migrations` |
| The server is sent to private addresses through a resume link | Links are resolved first, and private addresses are refused. | [`visit.ts`](src/lib/research/visit.ts) |
| Code from strangers | Runs without a network, on a read-only disk, as its own user, with limits for time and memory. | `server/code-runner` |
| Costs from abuse | Limits for each person on starting interviews, asking the AI and running code, shared by all servers. | [`rate-limit.ts`](src/lib/resilience/rate-limit.ts) |
| A shared computer | Signing out removes the resume, the interview and its code from the browser. | [`browser-data.ts`](src/lib/client/browser-data.ts) |

## Known limits

- **Inline scripts are allowed.** Next.js writes small scripts into pages that are prepared at build time, and those cannot carry a number that changes with each visit. Making every page dynamic would allow a stricter policy but slow down every visit.
- **The sign-in cookie can be read by scripts of this site.** Supabase's browser library needs that. The content policy is what keeps foreign scripts away from it.
- **A sign-in that was ended on another device can still read its own data** until it runs out, one hour at most by default. Everything that saves or deletes asks Supabase each time.
- **HTTPS comes from the host.** Cookies are marked `Secure` and browsers are told to stay on HTTPS as soon as the site is served that way. The local Docker setup uses plain HTTP.
