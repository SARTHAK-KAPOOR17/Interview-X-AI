#!/usr/bin/env bash
# Checks how the app behaves on the local cluster: bash k8s/check.sh
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.." || exit 1
base=http://localhost:${K8S_PORT:-3400}
failed=0
k() { bash k8s/local.sh kubectl "$@"; }
ok() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected '$3', got '$2'"; failed=1; fi; }
code() { curl -s -m 10 -o /dev/null -w '%{http_code}' "$@"; }
field() { sed -E "s/.*\"$1\":\"([^\"]+)\".*/\1/"; }
start='{"jobRoleId":"backend","durationMinutes":20}'

for _ in $(seq 60); do [ "$(code "$base/")" = 200 ] && break; sleep 1; done
ok "the app is reachable" "$(code "$base/")" 200

echo "One visitor stays on one server"
reply=$(curl -s -m 20 -D - -H 'Content-Type: application/json' -d "$start" "$base/api/interview/session" | tr -d '\r')
cookie=$(echo "$reply" | grep -i '^set-cookie: ix_server' | sed -E 's/^[^:]+: ([^;]+).*/\1/')
id=$(echo "$reply" | tail -1 | field sessionId); token=$(echo "$reply" | tail -1 | field sessionToken)
codes=$(for _ in 1 2 3 4 5 6 7 8; do code -H "Cookie: $cookie" -H "Authorization: Bearer $token" "$base/api/interview/$id/status"; echo; done | sort -u | xargs)
ok "an interview is found on every request" "$codes" 200
codes=$(for i in $(seq 9); do code -H "Cookie: $cookie" -H "X-Forwarded-For: 10.9.8.$i" -H 'Content-Type: application/json' -d "$start" "$base/api/interview/session"; echo; done | tail -1)
ok "fake addresses do not avoid the app's limit" "$codes" 429

echo "Network rules"
reach() { k exec "deploy/$1" -- "${@:2}" > /dev/null 2>&1 && echo allowed || echo blocked; }
ok "Nginx may call the web app" "$(reach nginx wget -q -T 4 -O /dev/null http://web.interviewx.svc.cluster.local:3000/login)" allowed
ok "other pods may not" "$(reach express wget -q -T 4 -O /dev/null http://web.interviewx.svc.cluster.local:3000/login)" blocked
ok "the web app may call the code runner" "$(reach web wget -q -T 4 -O /dev/null http://code-runner.interviewx-code.svc:2358/health)" allowed
ok "other pods may not" "$(reach express wget -q -T 4 -O /dev/null http://code-runner.interviewx-code.svc:2358/health)" blocked
runner() { docker exec interviewx-k3s kubectl -n interviewx-code exec deploy/code-runner -- "$@" > /dev/null 2>&1 && echo allowed || echo blocked; }
ok "the code runner cannot reach the internet" "$(runner wget -q -T 4 -O /dev/null http://1.1.1.1)" blocked
ok "nor the web app" "$(runner wget -q -T 4 -O /dev/null "http://$(k get service web -o jsonpath='{.spec.clusterIP}'):3000/login")" blocked

echo "Updates and failures under traffic"
log=$(mktemp)
( while :; do code "$base/login"; echo; sleep 0.05; done > "$log" ) & traffic=$!
sleep 2
k rollout restart deployment/web deployment/nginx > /dev/null
k rollout status deployment/web --timeout=150s > /dev/null; k rollout status deployment/nginx --timeout=60s > /dev/null
sleep 15
kill $traffic; wait $traffic 2> /dev/null
sed -i '$d' "$log" # The last request was cut off.
total=$(wc -l < "$log" | tr -d ' ')
ok "no failed request in $total during an update" "$(grep -vc '^200$' "$log")" 0
rm -f "$log"
pod=$(k get pods -l app=web -o name | head -1)
k delete "$pod" --grace-period=0 --force > /dev/null 2>&1
k wait --for=condition=Available deployment/web --timeout=60s > /dev/null
k rollout status deployment/web --timeout=60s > /dev/null
ok "a killed pod is replaced" "$(k get deployment web -o jsonpath='{.status.readyReplicas}')" "$(k get deployment web -o jsonpath='{.spec.replicas}')"

[ $failed = 0 ] && echo "All checks passed." || echo "Some checks failed."
exit $failed
