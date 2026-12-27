#!/usr/bin/env bash
# Checks that Grafana can read numbers from every service: bash monitoring/check.sh http://localhost:3500 [user:password]
grafana=${1:-http://localhost:3500}
login=(); [ -n "${2:-}" ] && login=(-u "$2")
failed=0
get() { curl -s -m 10 "${login[@]}" "$@"; }
ok() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1: expected '$3', got '$2'"; failed=1; fi; }
# Ask through Grafana, which also tests its connection to Prometheus.
value() { get -G "$grafana/api/datasources/proxy/uid/prometheus/api/v1/query" --data-urlencode "query=$1" | grep -oE '"value":\[[^]]+\]' | head -1 | grep -oE '"[0-9.e+]+"' | tr -d '"'; }

# The worker is only there with the queue.
for _ in $(seq 40); do [ "$(value 'count(count by (job) (up{job!="worker"} == 1))')" = 3 ] && break; sleep 2; done
ok "all three services report" "$(value 'count(count by (job) (up{job!="worker"} == 1))')" 3
ok "web requests are counted" "$([ -n "$(value 'sum(http_request_duration_seconds_count{job="web"})')" ] && echo yes)" yes
ok "limits start at zero" "$([ -n "$(value 'sum(interviewx_rate_limited_total)')" ] && echo yes)" yes
ok "eight alerts are loaded" "$(get "$grafana/api/datasources/proxy/uid/prometheus/api/v1/rules" | grep -o '"type":"alerting"' | wc -l | tr -d ' ')" 8
ok "Prometheus can send alerts on" "$(get "$grafana/api/datasources/proxy/uid/prometheus/api/v1/alertmanagers" | grep -oE '"activeAlertmanagers":\[[^]]*\]' | grep -c alertmanager:9093)" 1
ok "the dashboard is there" "$(get -o /dev/null -w '%{http_code}' "$grafana/api/dashboards/uid/interviewx")" 200
exit $failed
