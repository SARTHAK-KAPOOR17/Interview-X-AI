# InterviewX AI — Production Deployment Guide

This guide details the exact steps to deploy InterviewX AI across Vercel, Render, and Supabase.

---

## Architecture Overview

```
                      ┌────────────────────────────────────────┐
                      │          Vercel Edge Network           │
                      │   Next.js 16 (App Router + Turbopack)  │
                      └───────────────────┬────────────────────┘
                                          │
                  ┌───────────────────────┼───────────────────────┐
                  ▼                       ▼                       ▼
     ┌────────────────────────┐  ┌────────────────┐  ┌─────────────────────────┐
     │ Render: Express Backend│  │ Render: FastAPI│  │        Supabase         │
     │   Session & Telemetry  │  │  AI Analytics  │  │ PostgreSQL + RLS + S3   │
     └────────────────────────┘  └────────────────┘  └─────────────────────────┘
```

---

## 1. Supabase Setup (Database & Storage)

1. Create a new Supabase project at [supabase.com](https://supabase.com).
2. Apply all files in `supabase/migrations/` as described in the [README](README.md#connect-supabase). They create the tables, the permissions and the private `resumes` bucket, so nothing has to be created by hand.
3. Under **Authentication > URL Configuration**, set the site URL to your public address and add `https://your-address/**` to the redirect URLs.
4. Note your API credentials:
   - Project URL (`NEXT_PUBLIC_SUPABASE_URL`)
   - Publishable key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; legacy projects may use `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - Server Secret key (`SUPABASE_SECRET_KEY`; legacy projects may use `SUPABASE_SERVICE_ROLE_KEY`)

---

## 2. Next.js Frontend Deployment on Vercel

1. Push your repository to GitHub or GitLab.
2. Log into [vercel.com](https://vercel.com) and click **"Add New Project"**.
3. Import the `InterviewX AI` repository.
4. Configure Project Settings:
   - **Framework Preset**: Next.js
   - **Build Command**: `npm run build`
   - **Output Directory**: `.next`
   - **Install Command**: `npm install`
5. Configure Environment Variables in Vercel:
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `SUPABASE_SECRET_KEY` (or legacy `SUPABASE_SERVICE_ROLE_KEY`; server-only)
   - `NEXT_PUBLIC_APP_URL` (set to your Vercel deployment URL, e.g., `https://interviewx-ai.vercel.app`)
6. Deploy! Vercel will automatically compile with Turbopack and deploy to global edge regions specified in `vercel.json`.

---

## 2b. Or: Next.js on Cloudflare Workers

The [OpenNext adapter](https://opennext.js.org/cloudflare) turns the app into a Worker. You need Docker, because the adapter does not fully support Windows, and a free Cloudflare account.

1. Fill in `.env.local`. The build uses the two public Supabase values from it.
2. Try it on your computer in Cloudflare's runtime: `bash scripts/cloudflare.sh preview`, then open <http://localhost:8787>.
3. Sign in: `npx wrangler login`
4. Put it online: `bash scripts/cloudflare.sh deploy`. It prints the public address, such as `https://interviewx-ai.your-name.workers.dev`.
5. Send the secrets: `node scripts/cloudflare-secrets.mjs`. It takes the Gemini and Supabase keys from `.env.local`.
6. In Supabase, add the public address to the site URL and the redirect URLs, as in step 1.3. Otherwise links in emails and Google sign-in lead to the wrong place.
7. Check it: `bash scripts/check-cloudflare.sh https://your-address`

**What to know**
- **Free plan:** 100,000 requests a day and 10 ms of computing time for each. Waiting for Gemini or Supabase does not count, but a page that is put together at once can need more. If visitors see error 1102, the Workers Paid plan (5 USD a month at the time of writing) raises this to 30 seconds.
- **Java, C++ and C** need a code server with a public HTTPS address in `JUDGE0_API_URL`. Python, JavaScript and TypeScript run in the browser and work without one.
- **Not used there:** Nginx, Kubernetes, Kafka, Redis and Prometheus. Cloudflare compresses, scales and keeps logs itself, limits are counted in Supabase, and interviews are scored when their report is opened.

---

## 3. Express Backend Deployment on Render

1. Log into [render.com](https://render.com).
2. Click **"New Web Service"** and connect your repository:
   - **Name**: `interviewx-express-backend`
   - **Root Directory**: `server/express-backend`
   - **Environment**: `Node`
   - **Build Command**: `npm ci && npm run build`
   - **Start Command**: `npm run start`
   - **Health Check Path**: `/health`
3. Add Environment Variables:
   - `PORT`: `4000`
   - `NODE_ENV`: `production`
   - `GEMINI_API_KEY`
   - `ALLOWED_ORIGINS`: `https://your-vercel-domain.vercel.app`
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

---

## 4. FastAPI AI Service Deployment on Render

1. In Render, click **"New Web Service"**:
   - **Name**: `interviewx-fastapi-ai`
   - **Root Directory**: `server/fastapi-ai-service`
   - **Environment**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port 8000`
   - **Health Check Path**: `/health`
2. Add Environment Variables:
   - `PYTHON_VERSION`: `3.11.9`
   - `GEMINI_API_KEY`

Alternatively, deploy both services at once using the included Blueprint:
- Click **"Blueprints"** on Render and point to `render.yaml`.

---

## 5. Post-Deployment Verification

Run the verification test suite to ensure all services are healthy:
```bash
# Verify Next.js Production Build
npm run build

# Verify All 5 Durations & 10 Role Competency Maps
node test-all-durations-roles.mjs

# Verify Real-Time AI Interviewer Voice Engine
node test-realtime-session.mjs

# Verify 9 Controlled Engineering Crisis Scenarios
node test-crisis-simulator.mjs

# Verify Transparent Environment Monitor
node test-environment-monitor.mjs
```
