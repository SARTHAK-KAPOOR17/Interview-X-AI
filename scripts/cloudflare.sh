#!/usr/bin/env bash
# Runs the app on Cloudflare Workers.
#   bash scripts/cloudflare.sh build      build it, in Docker
#   bash scripts/cloudflare.sh preview    build it and try it at http://localhost:8787 in Cloudflare's runtime
#   bash scripts/cloudflare.sh deploy     build it and put it online. Sign in first: npx wrangler login
set -euo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
image=interviewx-cloudflare
# Only these two values go into the build. They are public. Secrets are set in Cloudflare: scripts/cloudflare-secrets.mjs
[ -f .env.local ] && while IFS='=' read -r key value; do export "$key=$value"; done < <(grep -E '^NEXT_PUBLIC_SUPABASE_(URL|PUBLISHABLE_KEY)=.' .env.local | tr -d '\r"')

build() { docker build -f cloudflare.Dockerfile --build-arg NEXT_PUBLIC_SUPABASE_URL --build-arg NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY -t $image .; }
start='npx opennextjs-cloudflare populateCache local && exec npx wrangler dev --ip 0.0.0.0 --port 8787 --show-interactive-dev-session=false'
case "${1:-}" in
build) build ;;
deploy)
  # Everything happens in Docker, with the login that "wrangler login" saved on this computer or with a token.
  login=$(for d in "${APPDATA:-}/xdg.config/.wrangler" "$HOME/.config/.wrangler" "$HOME/.wrangler" "$HOME/Library/Preferences/.wrangler"; do [ -d "$d/config" ] && { echo "$d"; break; }; done || true)
  if [ -z "$login" ] && [ -z "${CLOUDFLARE_API_TOKEN:-}" ]; then echo "Sign in first: npx wrangler login"; exit 1; fi
  build
  docker run --rm --init -e CLOUDFLARE_API_TOKEN -e CLOUDFLARE_ACCOUNT_ID ${login:+-v "$login:/root/.config/.wrangler"} $image npx opennextjs-cloudflare deploy
  ;;
preview)
  build
  if [ -f .env.local ]; then docker run --rm --init -p "127.0.0.1:${PORT:-8787}:8787" -v "$PWD/.env.local:/run/app.env:ro" $image sh -c "$start --env-file /run/app.env"
  else docker run --rm --init -p "127.0.0.1:${PORT:-8787}:8787" $image sh -c "$start"; fi
  ;;
*) sed -n '2,5p' "$0"; exit 1 ;;
esac
