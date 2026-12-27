# Builds the app for Cloudflare Workers, because the adapter does not fully support Windows.
#   bash scripts/cloudflare.sh build
FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY scripts/copy-pyodide.mjs scripts/
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ENV NEXT_TELEMETRY_DISABLED=1 WRANGLER_SEND_METRICS=false
RUN node --experimental-strip-types scripts/build-cloudflare.mjs
