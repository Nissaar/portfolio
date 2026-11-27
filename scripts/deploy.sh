#!/usr/bin/env bash
# Deploy www.mgopee.me to a docker-compose server (Traefik on the external network "frontend").
#
#   scripts/deploy.sh <ssh-target>
#
# Optional environment variables (your login details stay out of this repo):
#   SSH_PORT          ssh port (default 22)
#   SSH_KEY           path of the private key (default: ssh's own default)
#   REMOTE_SUDO=sudo  run the remote commands through sudo (when your user is not in the docker group)
#   PORTFOLIO_DIR     remote directory (default /home/docker2/portfolio)
#
#   SSH_PORT=<port> SSH_KEY=<key-file> REMOTE_SUDO=sudo scripts/deploy.sh <user>@<server>
#
# Copies docker-compose.yml, pulls ghcr.io/nissaar/portfolio:latest (public image, no login),
# restarts the container, waits for its health check and checks the public URL.
# The image is built by GitHub Actions on every push to main: wait for the green
# "Build & publish image" run before deploying, or you get the previous image.
set -euo pipefail

target="${1:?usage: deploy.sh <ssh-target>}"
remote_dir="${PORTFOLIO_DIR:-/home/docker2/portfolio}"
sudo_cmd="${REMOTE_SUDO:-}"
cd "$(dirname "$0")/.."

ssh_args=(-o BatchMode=yes)
[[ -n "${SSH_PORT:-}" ]] && ssh_args+=(-p "$SSH_PORT")
[[ -n "${SSH_KEY:-}" ]] && ssh_args+=(-i "$SSH_KEY")
rssh() { ssh "${ssh_args[@]}" "$target" "$@"; }

echo "==> preparing ${target}:${remote_dir}"
rssh "${sudo_cmd} mkdir -p '${remote_dir}'"
rssh "${sudo_cmd} tee '${remote_dir}/docker-compose.yml' >/dev/null && ${sudo_cmd} chmod 644 '${remote_dir}/docker-compose.yml'" <docker-compose.yml

echo "==> pulling the image and starting"
rssh "cd '${remote_dir}' && ${sudo_cmd} docker-compose pull && ${sudo_cmd} docker-compose up -d"

echo "==> waiting for the container health check"
status=""
for _ in $(seq 1 20); do
  status="$(rssh "${sudo_cmd} docker inspect --format '{{.State.Health.Status}}' portfolio" 2>/dev/null || true)"
  [[ "$status" == "healthy" ]] && break
  sleep 3
done
echo "health: ${status:-unknown}"
[[ "$status" == "healthy" ]] || { rssh "cd '${remote_dir}' && ${sudo_cmd} docker-compose logs --tail=40 web"; exit 1; }
rssh "${sudo_cmd} docker image inspect --format 'image revision: {{index .Config.Labels \"org.opencontainers.image.revision\"}}' ghcr.io/nissaar/portfolio:latest" || true

echo "==> https://www.mgopee.me/healthz"
curl -fsS --max-time 15 https://www.mgopee.me/healthz || echo "(not reachable from here yet: check the Cloudflare DNS records)"
