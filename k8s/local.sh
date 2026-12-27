#!/usr/bin/env bash
# A local Kubernetes cluster (k3s) in one Docker container. It installs nothing else and does not touch your kubectl settings.
#   bash k8s/local.sh up                 build the images, start the cluster and deploy
#   bash k8s/local.sh monitoring         add Prometheus and Grafana
#   bash k8s/local.sh queue              add Kafka, Redis and the worker, which grows with the queue
#   bash k8s/local.sh kubectl get pods   run kubectl in the app's namespace
#   bash k8s/local.sh down               delete the cluster
# The container runs in privileged mode, which k3s needs. Use it on your own computer or in CI only.
set -euo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
name=interviewx-k3s
image=rancher/k3s:v1.37.4-k3s1
keda=2.21.2
port=${K8S_PORT:-3400}
grafana_port=${K8S_GRAFANA_PORT:-3401}
k() { docker exec -i $name kubectl -n interviewx "$@"; }

case "${1:-}" in
up)
  if [ -f .env.local ]; then docker compose --env-file .env.local build; else docker compose build; fi
  if ! docker inspect $name > /dev/null 2>&1; then
    docker run -d --name $name --privileged -p "127.0.0.1:$port:80" -p "127.0.0.1:$grafana_port:3401" --tmpfs /run --tmpfs /var/run $image \
      server --disable traefik > /dev/null
  fi
  echo "Waiting for the cluster"
  for _ in $(seq 60); do docker exec $name kubectl get --raw /readyz > /dev/null 2>&1 && break; sleep 1; done
  echo "Copying the images"
  for s in web nginx express fastapi code-runner; do docker tag interviewx-$s interviewx-$s:local; done
  docker save interviewx-{web,nginx,express,fastapi,code-runner}:local | docker exec -i $name ctr -n k8s.io images import - > /dev/null
  echo "Deploying"
  running=$(k get deployments -o name 2> /dev/null || true)
  if [ -f .env.local ]; then
    k create namespace interviewx --dry-run=client -o yaml | k apply -f - > /dev/null
    docker exec -i $name sh -c 'cat > /tmp/env && kubectl -n interviewx create secret generic interviewx-secrets --from-env-file=/tmp/env --dry-run=client -o yaml | kubectl apply -f - > /dev/null; rm -f /tmp/env' < .env.local
  fi
  tar -c k8s | docker exec -i $name tar -x -C /tmp
  docker exec $name kubectl apply -k /tmp/k8s
  docker exec $name kubectl apply -f /tmp/k8s/code-runner.yaml
  # The image tag stays "local", so running pods must be told to pick up a new build.
  if [ -n "$running" ]; then k rollout restart deployment; docker exec $name kubectl -n interviewx-code rollout restart deployment; fi
  for d in web nginx express fastapi; do k rollout status deployment/$d --timeout=180s; done
  docker exec $name kubectl -n interviewx-code rollout status deployment/code-runner --timeout=180s
  echo "Ready at http://localhost:$port"
  ;;
monitoring)
  # Use the images that Docker already has. The cluster downloads the others itself.
  for i in $(grep -oE 'image: .*' monitoring/k8s.yaml | cut -d' ' -f2); do
    if docker image inspect "$i" > /dev/null 2>&1; then docker save "$i" | docker exec -i $name ctr -n k8s.io images import - > /dev/null; fi
  done
  k get secret grafana-admin > /dev/null 2>&1 || k create secret generic grafana-admin --from-literal=password="$(head -c 18 /dev/urandom | base64 | tr '+/' 'ab')" > /dev/null
  # The address for alerts, when there is one: ALERT_WEBHOOK_URL=... bash k8s/local.sh monitoring
  if [ -n "${ALERT_WEBHOOK_URL:-}" ]; then k create secret generic alert-url --from-literal=url="$ALERT_WEBHOOK_URL" --dry-run=client -o yaml | k apply -f - > /dev/null; fi
  tar -c monitoring | docker exec -i $name tar -x -C /tmp
  docker exec $name kubectl apply -k /tmp/monitoring
  for d in prometheus alertmanager grafana; do k rollout status deployment/$d --timeout=240s; done
  docker exec -d $name kubectl -n interviewx port-forward --address 0.0.0.0 service/grafana 3401:3000
  echo "Grafana is at http://localhost:$grafana_port. Log in as admin. To see the password:"
  echo "bash k8s/local.sh kubectl get secret grafana-admin -o go-template='{{.data.password|base64decode}}'"
  ;;
queue)
  for i in apache/kafka:4.2.2 redis:8.12.2-alpine; do
    if docker image inspect "$i" > /dev/null 2>&1; then docker save "$i" | docker exec -i $name ctr -n k8s.io images import - > /dev/null; fi
  done
  # KEDA adds and removes workers by the length of the queue.
  docker exec $name kubectl apply --server-side -f "https://github.com/kedacore/keda/releases/download/v$keda/keda-$keda-core.yaml" > /dev/null
  docker exec $name kubectl -n keda rollout status deployment/keda-operator --timeout=240s
  tar -c k8s | docker exec -i $name tar -x -C /tmp
  k apply -f /tmp/k8s/queue.yaml
  k rollout status statefulset/kafka --timeout=240s
  k rollout status deployment/redis --timeout=120s
  k rollout restart deployment/web > /dev/null
  for d in worker web; do k rollout status deployment/$d --timeout=180s; done
  ;;
kubectl) shift; k "$@" ;;
down) docker rm -f -v $name ;;
*) sed -n '2,8p' "$0"; exit 1 ;;
esac
