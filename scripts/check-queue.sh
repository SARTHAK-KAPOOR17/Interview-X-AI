#!/usr/bin/env bash
# Sends messages through the queue and looks at what the worker did with them.
#   bash scripts/check-queue.sh          the containers of Docker Compose
#   bash scripts/check-queue.sh k8s      the local Kubernetes cluster
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.." || exit 1
failed=0
ok() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected '$3', got '$2'"; failed=1; fi; }
if [ "${1:-}" = k8s ]; then on() { local s=$1; shift; case $s in kafka) s=statefulset/kafka ;; pod/*) ;; *) s=deploy/$s ;; esac; bash k8s/local.sh kubectl exec -i "$s" -- "$@"; }
  workers() { bash k8s/local.sh kubectl get pods -l app=worker --field-selector=status.phase=Running -o name < /dev/null; }
  ask() { on "$@"; }
else on() { local s=$1; shift; docker compose -f compose.yaml -f compose.queue.yaml exec -T "$s" "$@"; }
  workers() { docker compose -f compose.yaml -f compose.queue.yaml ps -q worker; }
  ask() { docker exec "$@"; }
fi
# Any of the workers may take a message, so their numbers are added up.
number() { for w in $(workers); do ask "$w" node -e "fetch('http://127.0.0.1:9464/metrics').then((r) => r.text()).then(console.log)" < /dev/null; done | grep -F "$1 " | awk '{sum += $NF} END {print sum + 0}'; }
send() { on kafka /opt/kafka/bin/kafka-console-producer.sh --bootstrap-server localhost:9092 --topic interview.completed 2> /dev/null; }
grows() { for _ in $(seq 30); do [ "$(number "$1")" -gt "$2" ] 2> /dev/null && { echo yes; return; }; sleep 1; done; echo no; }

nothing='interviewx_jobs_total{result="nothing"}' dead='interviewx_jobs_total{result="dead"}'
a=$(number "$nothing"); b=$(number "$dead")
echo '{"sessionId":"00000000-0000-4000-8000-000000000000","attempt":0,"queuedAt":0}' | send
ok "a message about an unknown interview is ticked off" "$(grows "$nothing" "$a")" yes
echo 'not a message' | send
ok "an unreadable one becomes a dead letter" "$(grows "$dead" "$b")" yes
ok "a replay leaves it out" "$(on worker node worker.mjs replay < /dev/null | grep -c '"dead_letters_replayed".*"unreadable":[1-9]')" 1
ok "limits are counted in Redis" "$(on web node -e "fetch('http://127.0.0.1:3000/api/crisis/evaluate',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then((r) => console.log(r.status))" < /dev/null > /dev/null; on redis redis-cli --scan --pattern 'limit:*' < /dev/null | grep -c limit: | sed 's/[1-9][0-9]*/some/')" some
exit $failed
