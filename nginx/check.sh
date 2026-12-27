#!/usr/bin/env bash
# Checks a running stack through Nginx: bash nginx/check.sh http://localhost:3000
# It uses up the request limits on purpose, so wait a minute before running it twice.
base=${1:-http://localhost:3000}
failed=0
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cd "$tmp" || exit 1

ok() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected '$3', got '$2'"; failed=1; fi; }
status() { curl -s -m 30 -o "body" -w '%{http_code}' "$@"; }
# header NAME curl-arguments...
header() { local name=$1; shift; curl -s -m 30 -o "body" -D - "$@" | tr -d '\r' | awk -F': ' -v n="$name" 'tolower($1) == tolower(n) { print substr($0, length(n) + 3) }'; }
has() { case "$2" in *"$3"*) ok "$1" yes yes ;; *) ok "$1" "$2" "*$3*" ;; esac; }

echo "Pages and compression"
ok "home page loads" "$(status "$base/")" 200
ok "sign-in returns to the same address" "$(curl -s -m 30 -o body -w '%{redirect_url}' "$base/auth/callback?error=access_denied")" "$base/login?error=oauth_cancelled"
ok "pages are compressed" "$(header Content-Encoding -H 'Accept-Encoding: gzip' "$base/")" gzip
ok "pages are not cached by Nginx" "$(header X-Cache "$base/")" ""
ok "server details are hidden" "$(header X-Powered-By "$base/")$(header Server "$base/")" nginx

echo "Security headers"
for path in / /api/health /_next/static/missing.js; do
  has "content policy on $path" "$(header Content-Security-Policy "$base$path")" "frame-ancestors 'none'"
  ok "no type guessing on $path" "$(header X-Content-Type-Options "$base$path")" nosniff
done
ok "there is one policy" "$(header Content-Security-Policy "$base/" | wc -l | tr -d ' ')" 1
ok "another website cannot send requests" "$(status -H 'Origin: https://example.com' -H 'Content-Type: application/json' -d '{}' "$base/api/interview/plan")" 403
ok "forms are refused by the API" "$(status -d 'a=1' "$base/api/interview/plan")" 415
case "$(header Content-Security-Policy "$base/")" in *"'unsafe-eval'"*) ok "pages may not use eval" allowed blocked ;; *) ok "pages may not use eval" blocked blocked ;; esac

echo "Caching"
script=$(curl -s -m 30 --compressed "$base/" | grep -oE '/_next/static/[^"\\]+\.js' | head -1)
status "$base$script" > /dev/null
ok "scripts are cached by Nginx" "$(header X-Cache "$base$script")" HIT
ok "cached files carry no visitor cookie" "$(header Set-Cookie "$base$script")" ""
has "browsers keep scripts" "$(header Cache-Control "$base$script")" immutable
python=/pyodide/pyodide.asm.wasm
status "$base$python" > /dev/null
ok "the Python runtime is cached by Nginx" "$(header X-Cache "$base$python")" HIT
ok "the Python runtime is compressed" "$(header Content-Encoding -H 'Accept-Encoding: gzip' "$base$python")" gzip
ok "clients without gzip get plain files" "$(header Content-Encoding -H 'Accept-Encoding: identity' "$base$python")" ""
ok "that plain file is a real wasm file" "$(head -c 4 "body" | od -An -tx1 | tr -d ' \n')" 0061736d
etag=$(header ETag -H 'Accept-Encoding: gzip' "$base$python")
ok "unchanged files are not sent again" "$(status -H 'Accept-Encoding: gzip' -H "If-None-Match: $etag" "$base$python")" 304

echo "Request limits"
head -c 3000000 /dev/zero > "3mb"; head -c 5400000 /dev/zero > "5mb"; head -c 7000000 /dev/zero > "7mb"
ok "3 MB is too large for the API" "$(status --data-binary "@3mb" "$base/api/crisis/evaluate")" 413
has "that error is JSON" "$(cat "body")" '"error"'
ok "a 5 MB resume reaches the app" "$(status -F "resume=@5mb;filename=cv.txt;type=text/plain" "$base/api/interview/resume/start")" 400
ok "a 7 MB resume is refused" "$(status -F "resume=@7mb;filename=cv.pdf" "$base/api/interview/resume/start")" 413
ok "a 5 MB resume reaches the job comparison" "$([ "$(status -F "resume=@5mb;filename=cv.txt;type=text/plain" "$base/api/job-match")" = 413 ] && echo refused || echo reached)" reached
# The app allows 6 interview starts a minute for each address, and none of these fake addresses may count as a new visitor.
codes=""
for i in 1 2 3 4 5 6 7 8; do
  codes="$codes $(status -H "X-Forwarded-For: $([ $((i % 2)) = 0 ] && echo 127.0.0.1 || echo "10.9.8.$i")" -H 'Content-Type: application/json' -d '{"jobRoleId":"backend","durationMinutes":20}' "$base/api/interview/session")"
done
has "fake addresses do not avoid the app's limit" "$codes" "429 429"
ok "the app's own limit has one Retry-After" "$(header Retry-After -H 'Content-Type: application/json' -d '{"jobRoleId":"backend","durationMinutes":20}' "$base/api/interview/session" | wc -l | tr -d ' ')" 1
seq 150 | xargs -P 50 -I{} curl -s -m 30 -o /dev/null -w '%{http_code}\n' "$base/api/coding-practice/languages" > "burst"
ok "a burst on the API is limited" "$(grep -q 429 "burst" && echo limited)" limited
ok "requests within the limit still work" "$(grep -q 200 "burst" && echo working)" working

[ $failed = 0 ] && echo "All checks passed." || echo "Some checks failed."
exit $failed
