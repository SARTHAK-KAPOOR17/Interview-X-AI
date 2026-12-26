#!/usr/bin/env bash
# A local Kubernetes cluster (k3s) in one Docker container. It installs nothing else and does not touch your kubectl settings.
#   bash k8s/local.sh up                 build the images, start the cluster and deploy
#   bash k8s/local.sh kubectl get pods   run kubectl in the app's namespace
#   bash k8s/local.sh down               delete the cluster
# The container runs in privileged mode, which k3s needs. Use it on your own computer or in CI only.
set -euo pipefail
export MSYS_NO_PATHCONV=1
cd "$(dirname "$0")/.."
name=interviewx-k3s
image=rancher/k3s:v1.37.4-k3s1
port=${K8S_PORT:-3400}
k() { docker exec -i $name kubectl -n interviewx "$@"; }

case "${1:-}" in
up)
  if [ -f .env.local ]; then docker compose --env-file .env.local build; else docker compose build; fi
  if ! docker inspect $name > /dev/null 2>&1; then
    docker run -d --name $name --privileged -p "127.0.0.1:$port:80" --tmpfs /run --tmpfs /var/run $image \
      server --disable traefik --disable local-storage > /dev/null
  fi
  echo "Waiting for the cluster"
  for _ in $(seq 60); do docker exec $name kubectl get --raw /readyz > /dev/null 2>&1 && break; sleep 1; done
  echo "Copying the images"
  for s in web nginx express fastapi; do docker tag interviewx-$s interviewx-$s:local; done
  docker save interviewx-{web,nginx,express,fastapi}:local | docker exec -i $name ctr -n k8s.io images import - > /dev/null
  echo "Deploying"
  running=$(k get deployments -o name 2> /dev/null || true)
  if [ -f .env.local ]; then
    k create namespace interviewx --dry-run=client -o yaml | k apply -f - > /dev/null
    docker exec -i $name sh -c 'cat > /tmp/env && kubectl -n interviewx create secret generic interviewx-secrets --from-env-file=/tmp/env --dry-run=client -o yaml | kubectl apply -f - > /dev/null; rm -f /tmp/env' < .env.local
  fi
  tar -c k8s | docker exec -i $name tar -x -C /tmp
  docker exec $name kubectl apply -k /tmp/k8s
  # The image tag stays "local", so running pods must be told to pick up a new build.
  if [ -n "$running" ]; then k rollout restart deployment; fi
  for d in web nginx express fastapi; do k rollout status deployment/$d --timeout=180s; done
  echo "Ready at http://localhost:$port"
  ;;
kubectl) shift; k "$@" ;;
down) docker rm -f -v $name ;;
*) sed -n '2,6p' "$0"; exit 1 ;;
esac
