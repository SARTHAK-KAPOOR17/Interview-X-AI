#!/usr/bin/env bash
# Stops the web app while somebody is sending an answer, and waits for the alert about it. Takes about three minutes.
# Start the app with monitoring and this address for alerts first:
#   ALERT_WEBHOOK_URL=http://alert-receiver:8000/ docker compose --profile monitoring up --wait
set -u
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
failed=0
ok() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected '$3', got '$2'"; failed=1; fi; }
web=$(docker compose ps -q web)
network=$(docker inspect -f '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}}{{end}}' "$web")
image=$(docker inspect -f '{{.Config.Image}}' "$web")
receiver=$(docker run -d --rm --network "$network" --network-alias alert-receiver "$image" node -e '
  require("http").createServer((q, r) => { let b = ""; q.on("data", (d) => b += d); q.on("end", () => { for (const a of JSON.parse(b).alerts) console.log(a.labels.alertname, a.status); r.end(); }); }).listen(8000)')
trap 'docker rm -f "$receiver" > /dev/null 2>&1; docker compose start web > /dev/null 2>&1' EXIT
got() { docker logs "$receiver" 2>&1 | grep -c "^$1$"; }
wait_for() { for _ in $(seq "$2"); do [ "$(got "$1")" != 0 ] && { echo yes; return; }; sleep 2; done; echo no; }

# Half of the answer is sent, then the app is told to stop, then the rest is sent.
slow=$(docker run -d --network "$network" "$image" node -e '
  const q = require("http").request("http://web:3000/api/aptitude/check", { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": 26 } }, (r) => { console.log(r.statusCode); r.resume(); });
  q.on("error", (e) => console.log(e.code)); q.write("{\"questionId\""); setTimeout(() => q.end(":\"average.1\"}"), 8000)')
sleep 3
started=$(date +%s)
docker compose stop web > /dev/null 2>&1
stopped=$(($(date +%s) - started))
docker wait "$slow" > /dev/null
ok "a request that has begun is finished before stopping" "$(docker logs "$slow" 2>&1)" 200
docker rm "$slow" > /dev/null
ok "and the app then stops by itself" "$([ "$stopped" -lt 30 ] && echo yes || echo "after $stopped s")" yes
ok "the app being down is reported" "$(wait_for "WebAppDown firing" 75)" yes
docker compose up -d --no-deps --wait web > /dev/null 2>&1
ok "and that it is back" "$(wait_for "WebAppDown resolved" 90)" yes
exit $failed
