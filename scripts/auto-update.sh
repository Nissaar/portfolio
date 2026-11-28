#!/usr/bin/env bash
# Keeps the server's portfolio on the newest commit and image. Run as root from the clone in
# /home/docker2/portfolio by /etc/cron.d/portfolio-auto-update:
#
#   */10 * * * * root /home/docker2/portfolio/scripts/auto-update.sh >> /var/log/portfolio-auto-update.log 2>&1
#
# 1. fast-forwards the clone to origin/main (compose changes),
# 2. pulls the :latest image,
# 3. recreates the container only when the image or the compose file changed,
# 4. waits for the health check; if the new container is not healthy, goes back to the
#    previous image and remembers the bad one, so it is not retried until a newer image exists.
# Quiet when nothing changes. The site is stateless, so a recreate or a rollback loses nothing.
set -euo pipefail
cd "$(dirname "$0")/.."

IMAGE="${APP_IMAGE:-ghcr.io/nissaar/portfolio:latest}"
CONTAINER=portfolio
BAD_FILE=.auto-update-bad-image
log() { echo "$(date -Is) $*"; }

exec 9>/tmp/portfolio-auto-update.lock
flock -n 9 || exit 0

compose_changed=0
if git fetch -q origin main 2>/dev/null; then
  if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
    old_compose="$(git rev-parse HEAD:docker-compose.yml)"
    if git merge -q --ff-only origin/main; then
      log "clone now at $(git log --oneline -1)"
      [ "$old_compose" != "$(git rev-parse HEAD:docker-compose.yml)" ] && compose_changed=1
    else
      log "WARNING: cannot fast-forward the clone (local changes?), image updates still apply"
    fi
  fi
else
  log "WARNING: git fetch failed"
fi

if ! docker-compose pull -q 2>/dev/null; then
  log "WARNING: docker-compose pull failed"
fi
latest="$(docker image inspect -f '{{.Id}}' "$IMAGE" 2>/dev/null || echo none)"
running="$(docker inspect -f '{{.Image}}' "$CONTAINER" 2>/dev/null || echo none)"
bad="$(cat "$BAD_FILE" 2>/dev/null || true)"

if [ "$latest" = "$running" ] && [ "$compose_changed" = 0 ]; then exit 0; fi
if [ "$latest" = "$bad" ] && [ "$compose_changed" = 0 ]; then exit 0; fi

revision() { docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$1" 2>/dev/null | cut -c1-7; }
log "deploying image $(revision "$IMAGE") (was $( [ "$running" = none ] && echo none || revision "$running"))"
[ "$running" != none ] && docker tag "$running" "${IMAGE%:*}:previous"
docker-compose up -d --remove-orphans 2>&1 | sed 's/^/  /'

status=""
for _ in $(seq 1 20); do
  status="$(docker inspect -f '{{.State.Health.Status}}' "$CONTAINER" 2>/dev/null || true)"
  [ "$status" = healthy ] && break
  sleep 3
done

if [ "$status" = healthy ]; then
  rm -f "$BAD_FILE"
  log "healthy"
  docker image prune -f --filter "label=org.opencontainers.image.source=https://github.com/Nissaar/portfolio" >/dev/null || true
  exit 0
fi

log "ERROR: new container is '${status:-missing}', rolling back"
docker-compose logs --tail 20 web 2>&1 | sed 's/^/  /' || true
echo "$latest" >"$BAD_FILE"
if [ "$running" != none ]; then
  APP_IMAGE="${IMAGE%:*}:previous" docker-compose up -d 2>&1 | sed 's/^/  /'
  log "rolled back to $(revision "${IMAGE%:*}:previous")"
fi
exit 1
