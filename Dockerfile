# syntax=docker/dockerfile:1
FROM node:24-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# The postinstall script copies the Python runtime into public/.
COPY package.json package-lock.json ./
COPY scripts/copy-pyodide.mjs scripts/
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

COPY . .
# Next.js writes NEXT_PUBLIC_ values into the code at build time. They are public. Never add secrets here.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
RUN --mount=type=cache,target=/app/.next/cache BUILD_STANDALONE=1 npm run build && npm run build:worker

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# The background worker: "node worker.mjs" instead of "node server.js".
COPY --from=builder --chown=node:node /app/dist/worker.mjs ./
USER node
EXPOSE 3000
# Not /api/health: that one also fails when the database is down, and a restart would not help.
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --start-interval=2s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
