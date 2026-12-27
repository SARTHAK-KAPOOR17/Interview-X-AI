# InterviewX AI

[![Checks](https://github.com/SARTHAK-KAPOOR17/Interview-X-AI/actions/workflows/ci.yml/badge.svg)](https://github.com/SARTHAK-KAPOOR17/Interview-X-AI/actions/workflows/ci.yml)

InterviewX AI is a web app for practising technical interviews. A voice interviewer asks questions based on your resume or target role, and you can also practise coding, aptitude, system design and incident response.

![InterviewX AI landing page](docs/screenshots/landing.png)

![The same page in the dark theme](docs/screenshots/landing-dark.png)

## Contents

[Features](#features) · [Screenshots](#screenshots) · [Architecture](#architecture) · [Getting started](#getting-started) · [Configuration](#configuration) · [Testing](#testing) · [Project structure](#project-structure) · [Deployment](#deployment)

## Features

| Area | What it does |
|---|---|
| **Voice interview** | A live spoken interview through Gemini Live, with captions and an on-screen interviewer. Difficulty follows your answers. Sessions last 20 to 60 minutes and can be resumed after a refresh. |
| **Resume or role based** | Upload a PDF or DOCX resume, or choose from 10 engineering roles. |
| **Recruiter reading** | Before a resume interview, the AI reads the resume in the order a recruiter does, opens its GitHub and project links, and prepares questions and counter questions. The report shows which claims the links support. |
| **Coding practice** | 2,000 problems across 34 topics with an in-browser editor. JavaScript, TypeScript and Python run in your browser; Java, C++ and C run on a locked code server. |
| **Aptitude practice** | 10,463 questions in 89 topics, each with a worked answer, plus timed tests. |
| **Practise for one job** | Paste a job advert. It is marked like with a highlighter: what your resume shows, what it shows in part and what is missing, with advice and a likely question for each. Then have the interview for that job. Every quote is checked against the advert and the resume. |
| **Speaking analysis** | Each report shows how you spoke: your part of the conversation, the length of your answers and your filler words, with one piece of advice. The dashboard shows how that changed over your interviews. |
| **Fast pages** | Pages share what they have loaded, so opening the reports from the dashboard needs no new request. Long lists draw only the rows near the screen, a short outage is tried again by itself, and going back returns to the same row. |
| **Sticky notes** | A tear-off pad with interview tips, quick questions, jokes and a breathing exercise, and a board for your own notes. Findings from a report can be stuck on it. |
| **Light and dark** | White by default, with a dark theme one tap away. Text contrast is tested in both, and the app works by keyboard and with reduced motion. |
| **System design** | A dedicated interview covering requirements, estimation, scaling and trade-offs. |
| **Crisis simulator** | 9 simulated production incidents with a terminal, telemetry and a scored decision. |
| **Assessment** | A full report with evidence for each score, a replay of the conversation, a resume truth map that compares your resume skills with your answers, and a practice roadmap. |

## Screenshots

| Interview setup | Coding workspace |
|---|---|
| ![Choosing a resume or role-based interview](docs/screenshots/interview-setup.png) | ![Two Sum solved, 8 of 8 cases passed](docs/screenshots/coding-workspace.png) |

| Coding problems | Crisis simulator |
|---|---|
| ![Coding practice home with 2,000 problems](docs/screenshots/coding-practice.png) | ![Database overload incident with live telemetry](docs/screenshots/crisis-simulation.png) |

| Aptitude topics | Aptitude question |
|---|---|
| ![Aptitude home page](docs/screenshots/aptitude.png) | ![A correct answer with its worked solution](docs/screenshots/aptitude-practice.png) |

| System design | Resume truth map (sample data) |
|---|---|
| ![System design interview setup](docs/screenshots/system-design.png) | ![Resume claims matched to interview evidence](docs/screenshots/resume-truth-map.png) |

| The resume is read before the interview | Sticky notes on the dashboard |
|---|---|
| ![A resume being read in a recruiter's order while its GitHub link is opened](docs/screenshots/resume-reading.png) | ![A tear-off pad next to a board with three notes](docs/screenshots/sticky-notes.png) |

| A job advert compared with a resume |
|---|
| ![The advert with highlighted requirements beside a list of what is missing, partly shown and shown](docs/screenshots/job-match.png) |

| How you spoke, turn by turn |
|---|
| ![A strip with one block for each turn, advice about filler words, and three numbers](docs/screenshots/speaking.png) |

## Architecture

The Next.js app serves both the pages and the API. Supabase stores the data, and outside services handle AI and code execution.

```mermaid
flowchart TB
    subgraph Browser
        UI["React 19 pages"]
        Runner["Code runner<br/>JS, TS, Python (Pyodide)"]
        Voice["Voice client"]
    end

    Nginx["Nginx (in Docker)<br/>compression, caching,<br/>limits"]

    subgraph Next["Next.js 16 server"]
        Proxy["proxy.ts<br/>sign-in check,<br/>request guard"]
        API["Route handlers<br/>/api/*"]
        Engine["Interview engine<br/>planner, sessions, evaluator"]
        Guard["Rate limits, circuit breakers,<br/>bulkhead"]
    end

    Supabase[("Supabase<br/>Postgres, Auth, Storage")]
    Gemini["Google Gemini"]
    Judge0["Judge0"]
    Queue["Kafka and worker<br/>(optional)"]
    Redis[("Redis<br/>(optional)")]

    UI --> Nginx
    Nginx --> Proxy
    Nginx --> API
    UI --> Runner
    API --> Engine
    API --> Guard
    Engine --> Supabase
    Engine --> Gemini
    Guard --> Judge0
    Guard -.-> Redis
    Engine -.->|"interview ended"| Queue
    Queue -.->|"scores"| Supabase
    Voice -->|"short-lived token"| Nginx
    Voice <-->|"live audio"| Gemini
```

### How a voice interview works

The browser talks to Gemini Live directly, using a short-lived token, so the API key never leaves the server.

```mermaid
sequenceDiagram
    actor C as Candidate
    participant B as Browser
    participant S as Next.js API
    participant G as Gemini
    participant D as Supabase

    C->>B: Choose a role or upload a resume
    B->>S: POST /api/interview/session
    S->>G: Create a timed plan
    S->>D: Save the session
    S-->>B: Session ID and token
    C->>B: Allow microphone and camera
    B->>S: POST /api/interview/session/start
    B->>S: POST /api/ai/voice/token
    S->>G: Request a short-lived token
    S-->>B: Token
    loop Each question
        G-->>B: Spoken question
        C->>B: Spoken answer
        B->>G: Audio
        B->>S: Save transcript and answer score
        S->>D: Update the session
    end
    B->>S: POST /api/interview/end
    S-->>B: Interview finished, report available
```

### How a resume is checked

Retrieval-augmented generation (RAG) keeps the questions tied to what the candidate really wrote and built.

```mermaid
flowchart LR
    R["Resume, contact details removed"] --> L["Find links"]
    L --> V["Safe visitor: public addresses only"]
    V --> GH["GitHub: readme, facts, key files"]
    V --> W["Project page"]
    R --> P["Passages, each with its source"]
    GH --> P
    W --> P
    P --> Q["Gemini writes claims, questions and counter questions"]
    Q --> C["Check: every quote must exist in its source"]
    C --> DB[("Private plan, server only")]
    P --> DB
    DB --> A["After each answer: search by words and meaning"]
    A --> I["Interviewer asks the counter question"]
```

- **Order of reading:** name, current job, its dates, the job before, education, skills, projects.
- **Verdicts:** shown, partly shown, not found, or only in the resume. A finding without a true quote is thrown away.
- **Safety:** links are written by strangers, so private and cloud addresses are refused after the name lookup and after every redirect. Text on a page is never treated as an instruction.
- **Time:** a repository takes about 3 seconds and the questions about 7. The candidate can start without waiting.

### How code is run

```mermaid
flowchart LR
    Code["Candidate's code"] --> Lang{"Language?"}
    Lang -->|"JavaScript, TypeScript, Python"| Worker["Web Worker<br/>in the browser"]
    Lang -->|"Java, C++, C"| Limit["Rate limit"]
    Limit --> Bulk["Bulkhead<br/>16 cases at once"]
    Bulk --> Judge["Code runner<br/>no network, read-only disk"]
    Worker --> Result["Results per test case"]
    Judge --> Result
```

The code runner (`server/code-runner`) starts with Docker. To use Java and C++ with `npm run dev`, start only the runner and set `JUDGE0_API_URL=http://localhost:2358` in `.env.local`:

```bash
docker compose up -d --build code-gateway
```

Every program runs as its own user, without a network or a writable folder, and with limits on time, memory, processes and output. `node --experimental-strip-types server/code-runner/check.mjs` tries to break out of it.

[docs/system-design.md](docs/system-design.md) explains how the app handles several servers, failing services and traffic peaks.

### Companion services

Besides the code runner, `server/` contains a small Express service and a FastAPI service. The web app does not call them yet, and some of their endpoints return fixed example values. The app runs fully without them.

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion, Monaco Editor, Three.js |
| AI | Google Gemini, Gemini Live, MediaPipe |
| Data | Supabase (Postgres with row-level security, Auth, Storage) |
| Code execution | Web Workers, Pyodide, an isolated code runner (works with Judge0 too) |
| Background work (optional) | Apache Kafka, a worker service, Redis, KEDA |
| Quality and delivery | Node test runner, ESLint, GitHub Actions, Docker, Nginx, Kubernetes, Prometheus, Grafana, k6 |

## Getting started

You need Node.js 24 or newer.

```bash
git clone https://github.com/SARTHAK-KAPOOR17/Interview-X-AI.git
cd Interview-X-AI
npm ci
cp .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. Coding practice, aptitude practice and the crisis simulator work without any keys.

### Run with Docker

Docker starts Nginx, the web app, the code runner and both companion services, with no Node.js needed on your computer.

```bash
docker compose up --build
```

| Service | Address |
|---|---|
| Web app, through Nginx | <http://localhost:3000> |
| Code runner | <http://localhost:2358/health> |
| Express | <http://localhost:4000/health> |
| FastAPI | <http://localhost:8000/health> |

If you have filled in `.env.local`, pass it to the build as well:

```bash
docker compose --env-file .env.local up --build
```

The `NEXT_PUBLIC_` values become part of the web image when it is built, so rebuild after changing them. The other keys are read when the container starts and are not stored in the image. To use other ports, set `WEB_PORT`, `EXPRESS_PORT` or `FASTAPI_PORT`.

### Nginx

In Docker, Nginx is the only way to reach the web app. The settings are in [`nginx/templates/default.conf.template`](nginx/templates/default.conf.template).

| Job | Setting |
|---|---|
| Compression | gzip for pages, scripts, API replies and the Python runtime |
| Caching | Scripts, the Python runtime and the avatar are kept in Nginx. Pages and API replies are not, because the app checks sign-in on every request. |
| Security headers | The app sends them, see [SECURITY.md](SECURITY.md). Nginx adds its own only to answers it gives itself, such as "too many requests". |
| Request limits | For each visitor, 30 page requests and 10 API requests a second, with room for short bursts. Requests can be 2 MB, or 6 MB for resumes. |

If you connect the app to a new outside service from the browser, add its address in [`src/lib/security/headers.ts`](src/lib/security/headers.ts). To check a running stack:

```bash
bash nginx/check.sh http://localhost:3000
```

### Run on Kubernetes

The manifests are in [`k8s/`](k8s). To try them, start a small cluster (k3s) inside one Docker container:

```bash
bash k8s/local.sh up                 # build, deploy, then open http://localhost:3400
bash k8s/check.sh                    # test it
bash k8s/local.sh kubectl get pods   # look around
bash k8s/local.sh down               # delete the cluster
```

On Windows, run these in Git Bash. If `.env.local` exists, its values become a Kubernetes secret.

```mermaid
flowchart LR
    Visitor --> LB["Service<br/>LoadBalancer"]
    LB --> N["Nginx<br/>2 pods"]
    N -->|"each visitor stays<br/>on one pod"| W["Web app<br/>2 to 6 pods"]
    HPA["Autoscaler"] -.->|"CPU use"| W
    W --> Out["Supabase, Gemini,<br/>Judge0"]
    subgraph Companions["Not called by the web app yet"]
        E["Express"]
        F["FastAPI"]
    end
```

- **Updates:** a new version starts before the old one stops, so visitors see no errors.
- **Isolation:** pods run without root on a read-only file system, and only Nginx may reach the web app.
- **Interviews:** without Supabase, an interview is kept in the memory of one pod and is lost when that pod stops. Set up Supabase for real use.

For a real cluster, push the images to a registry, set the names and tags in `k8s/kustomization.yaml`, create the `interviewx-secrets` secret in the `interviewx` namespace, and run `kubectl apply -k k8s`.

### Queue and cache

Optional. The app runs without them, and when one of them is down, it does that work itself.

```bash
docker compose -f compose.yaml -f compose.queue.yaml --env-file .env.local up --build
bash scripts/check-queue.sh      # test it
bash k8s/local.sh queue          # the same on the local Kubernetes cluster
```

```mermaid
flowchart LR
    App["Web app"] -->|"interview ended"| T["Kafka<br/>interview.completed"]
    T --> W["Worker<br/>1 to 3 pods"]
    KEDA["KEDA"] -.->|"length of the line"| W
    W -->|"scores"| DB[("Supabase")]
    W -->|"failed"| R["Retry line<br/>15 s, 90 s, 10 min"]
    R --> W
    W -->|"failed four times"| D["Dead letters<br/>kept 30 days"]
    D -.->|"node worker.mjs replay"| T
    App <-->|"limits, public<br/>GitHub answers"| Redis[("Redis")]
```

- **Why a queue:** scoring an interview takes the AI 10 to 20 seconds. Without the queue it starts when the report is opened, and the person waits. With it, the report is usually ready by then.
- **Nothing is lost or done twice:** a message is ticked off after its scores are saved. A second message about the same interview changes nothing.
- **Back pressure:** a worker takes the next message when it has finished one. A rush makes the line longer, not the servers slower.
- **Stopping:** a worker that is told to stop finishes the interview it is scoring.
- **What is inside:** messages hold an interview's id, never what somebody said. Redis holds counters under hashed names and public GitHub answers for an hour.
- **For real use:** this Kafka is a single server. Take a managed one, or three servers with `KAFKA_REPLICAS=3`.

### Monitoring

Prometheus collects numbers from the web app and both services every 10 seconds. Grafana shows them.

```bash
docker compose --profile monitoring up --build   # then open http://localhost:3500
bash monitoring/check.sh                         # test it
docker compose run --rm load-test                # one minute of traffic from 50 users
MODE=limit docker compose run --rm load-test     # raises the speed until it is too much
bash scripts/check-reliability.sh                # stops the app and waits for the alert, see the file first
```

![Grafana dashboard during two load tests](docs/screenshots/grafana.png)

```mermaid
flowchart LR
    W["Web app<br/>port 9464, internal"] --> P["Prometheus<br/>keeps 15 days"]
    E["Express<br/>/metrics"] --> P
    F["FastAPI<br/>/metrics"] --> P
    Q["Worker, with the queue"] --> P
    P --> A["8 alerts"]
    P --> G["Grafana dashboard"]
    A --> M["Alertmanager"]
    M -->|"app is down"| Phone["Your phone"]
    A --> G
```

- **What is measured:** requests, errors and response times for each route, interviews, Gemini calls and tokens, refused requests, CPU, memory and event loop delay. No personal data is collected.
- **Alerts:** app down, service down, many errors, slow pages, Gemini failing, calls paused after failures, and with the queue, dead letters and a line that does not move. They show in Grafana and Prometheus (<http://localhost:9090>).
- **Alerts on your phone:** install the free [ntfy](https://ntfy.sh) app, make up a long topic name that nobody can guess, and follow it. Set `ALERT_WEBHOOK_URL=https://ntfy.sh/your-topic?template=alertmanager` and start the monitoring again. A message arrives about a minute after the app goes down, and another when it is back. Alerts hold no personal data.
- **Watch from outside too:** when the whole computer is off, so is its monitoring. Let an outside uptime service open `/api/health` once the app has a public address.
- **Stopping without losing work:** the app finishes requests that have begun before it stops, and Docker waits up to 45 seconds for it. Every pull request tests this.
- **Access:** Nginx does not pass the web app's metrics on to visitors. In Docker, Grafana opens without a login on your own computer only. To change something, log in as `admin` with the password from `GRAFANA_PASSWORD` (`admin` if it is not set).
- **Kubernetes:** run `bash k8s/local.sh monitoring` after `up`, then open <http://localhost:3401>. The script creates a random password and prints how to read it.

**Load test:** one copy of the web app on a laptop with 12 processor threads, three runs of `MODE=limit`:

| Requests a second | 95% finished within | Result |
|---|---|---|
| 300 | 17 to 547 ms | ok |
| 400 | 39 to 70 ms | ok |
| 500 | 94 to 1,576 ms | too much in one of three runs |
| 800 | 7,291 ms (one run) | too much, 569 answered |

Every request that was answered in time for the measurement succeeded: too much load made the app slow and did not cause errors. If a visitor clicks once every 10 seconds, 400 requests a second is about 4,000 visitors at the same time. The test covers pages and aptitude questions, not Supabase, Gemini or Nginx. Interviews also depend on the quota of the Gemini key.

## Configuration

Fill in `.env.local` to turn on the remaining features.

| Variable | Needed for |
|---|---|
| `GEMINI_API_KEY` | Voice interviews, resume parsing and AI evaluation |
| `GITHUB_TOKEN` (optional, server only) | Opening more than about 15 repositories an hour. A token without any permission is enough |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sign-in and saved progress |
| `SUPABASE_SECRET_KEY` (server only) | Interview sessions that survive a restart, and shared rate limits |
| `SUPABASE_READ_URL` (optional, server only) | A read replica, see [Database](#database) |
| `JUDGE0_API_URL`, `JUDGE0_API_KEY` | Running Java, C++ and C. `http://localhost:2358` for the code runner below, or a Judge0 server |
| `KAFKA_BROKERS`, `REDIS_URL` | Optional: scoring in the background and shared counters, see [Queue and cache](#queue-and-cache) |
| `ALERT_WEBHOOK_URL` | Optional: where alerts are sent, see [Monitoring](#monitoring) |
| `SIMLI_API_KEY`, `TAVUS_API_KEY` | Optional photorealistic avatars |

### Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Create the tables, permissions and private resume storage. The project ref is the part of the project's address before `.supabase.co`.

   ```bash
   npx supabase@3.8.0 login
   npx supabase@3.8.0 link --project-ref YOUR_PROJECT_REF
   npx supabase@3.8.0 db push --remote
   ```

3. Copy the project URL, the publishable key and the secret key from the project's API settings into `.env.local`.
4. Under **Authentication > URL Configuration**, set the site URL to `http://localhost:3000` and add `http://localhost:3000/**` to the redirect URLs. Add your public address in the same way when you deploy.
5. Check the result, then restart the app:

   ```bash
   node --env-file=.env.local supabase/check.mjs           # looks only
   node --env-file=.env.local supabase/check.mjs --write   # also tests with two temporary users, then deletes them
   ```

Supabase's built-in email service is for testing: it only sends a few messages an hour, and only to members of your Supabase team. For real users, add your own SMTP server under **Authentication**, or turn on Google sign-in.

After an update with new files in `supabase/migrations/`, run `db push --remote` again. The app works before that too, only slower.

To work without an online project, start Docker and run `npx supabase@3.8.0 start`. Use `http://localhost:54321` as the URL and the keys that it prints. Emails arrive at <http://localhost:54324>.

### Database

- **Short reports for lists:** the dashboard and the history read a stored summary of each interview. A whole conversation is read again only when that interview has changed. In a test with 120 interviews, the list took 221 KB from the database instead of 2,658 KB.
- **Totals in the database:** coding and aptitude progress are added up there. 900 aptitude answers come back as 2 KB instead of 105 KB.
- **Large tables in eight parts:** coding submissions and aptitude answers are split by person, and camera events by interview. A query opens one part and its small index.
- **Read replica:** with `SUPABASE_READ_URL`, lists and totals are read from a copy of the database. When the copy fails, the main database answers. Replicas are a paid Supabase feature.

`GET /api/health` returns 200 when the database is reachable and 503 when it is not.

## Testing

```bash
npm test                 # unit and integration tests
npx tsc --noEmit         # types
npx eslint src tests     # lint
npm run build            # production build
```

GitHub Actions runs all four on every pull request, checks the Nginx rules in Docker, deploys to a small Kubernetes cluster to test updates and recovery, checks the metrics and alert rules, runs the app in the Cloudflare Workers runtime, and tests the database permissions on a local Supabase. Tests for C, C++ and Java are skipped on computers without those compilers.

The `test-*.mjs` scripts in the root folder check a running app. Some of them make real Gemini calls and need an API key.

## Project structure

```
src/app/            Pages and API routes
src/components/     UI components
src/lib/            Interview engine, planning, question banks, resilience
src/worker/         The background worker that takes work from the queue
content/            Source of the coding and aptitude questions
scripts/            Build and validation scripts for the question banks
supabase/           Database migrations, local settings and a setup check
nginx/              Nginx settings and their checks
k8s/                Kubernetes manifests and a local cluster script
monitoring/         Prometheus, alerts, Grafana dashboard and load test
server/             Code runner, and companion Express and FastAPI services
tests/              Automated tests
docs/               Design notes and screenshots
```

## Deployment

[DEPLOYMENT.md](DEPLOYMENT.md) covers Cloudflare Workers, Vercel, Render and Supabase.
