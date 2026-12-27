#!/usr/bin/env bash
# Checks a running copy: bash scripts/check-cloudflare.sh http://localhost:8787 (or the public address)
base=${1:-http://localhost:8787}
failed=0
ok() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected '$3', got '$2'"; failed=1; fi; }
code() { curl -s -m 30 -o /dev/null -w '%{http_code}' "$@"; }
header() { curl -s -m 30 -o /dev/null -D - "$1" | tr -d '\r' | grep -i "^$2:" | cut -d' ' -f2- | head -1; }

for path in / /login /aptitude /system-design /pyodide/pyodide.mjs; do ok "$path opens" "$(code "$base$path")" 200; done
ok "an unknown page is a 404" "$(code "$base/nowhere")" 404
# "$RX" tells the browser that the server could not finish a part of the page.
page=$(curl -s -m 30 "$base/coding-practice/two-sum")
ok "the server finishes a page with a live part" "$(grep -c 'Two Sum' <<< "$page" | sed 's/[1-9][0-9]*/yes/') $(grep -c '\$RX("' <<< "$page")" "yes 0"
ok "an answer is checked" "$(curl -s -m 30 -H 'Content-Type: application/json' -d '{"questionId":"average.1"}' "$base/api/aptitude/check" | grep -c '"correctOption":0')" 1
ok "another site cannot send it" "$(code -H 'Origin: https://example.com' -H 'Content-Type: application/json' -d '{"questionId":"average.1"}' "$base/api/aptitude/check")" 403
ok "pages have a content policy" "$(header "$base/" content-security-policy | grep -c "frame-ancestors 'none'")" 1
file=$(curl -s -m 30 "$base/" | grep -oE '/_next/static/[^"]+\.js' | head -1)
ok "files have one too" "$(header "$base$file" content-security-policy | grep -c "frame-ancestors 'none'")" 1
ok "browsers keep files" "$(header "$base$file" cache-control)" "public, max-age=31536000, immutable"
exit $failed
