# AGENTS.md: briefing for AI assistants

## What this is
Static portfolio site for www.mgopee.me. Vite + TypeScript, no framework. The page is rendered at
build time by a Vite plugin (`vite.config.ts` -> `src/render/page.ts`) from `data/resume.json`
(copy of the Resume repo's resume.json), `data/blog.json` (blog RSS snapshot) and
`src/content/site.ts`. Client JS (`src/main.ts`, `src/terminal.ts`, `src/palette.ts`) only adds
interactivity; the page must stay complete without JavaScript.

## Rules
1. Experience, certifications, skills, education, hobbies: edit the Resume repo, not this one.
   `data/resume.json` here is a fetched snapshot (`npm run fetch-data`).
2. Never render `contact.phone` or `contact.address` (unit test `render.test.ts` enforces it).
3. CSP is strict (`nginx/security-headers.conf`): no inline `<script>` (except JSON data blocks),
   no `style="..."` attributes, no event-handler attributes, no third-party hosts (only
   Cloudflare Web Analytics, which the edge injects, and the owner's own Umami at
   umami.nissaar.com: cookie-free stats, tracker in `index.html`, allowed in the CSP). Security headers are all set in nginx;
   the Traefik router uses only `remove_identity@file`. Fonts are
   bundled from @fontsource. Set styles from JS through CSSOM (`el.style.x = ...`) only.
4. All data text goes through `esc()`, all links through `safeUrl()` / `ext()` at build time;
   in the browser use `textContent` and DOM nodes, never `innerHTML`.
5. No infrastructure details in this public repo: no server IPs, SSH users, ports, key names,
   private hostnames or internal service names beyond the generic homelab list in `site.ts`.
6. Images stay on floating tags (`node:26-slim`, `nginx-unprivileged:alpine`): owner's choice.
7. Every change: `npm test` (typecheck, unit, build, Playwright desktop + mobile).

## Runtime
Container `portfolio` (image ghcr.io/nissaar/portfolio:latest, public) on the Germany server in
`/home/docker2/portfolio/docker-compose.yml`, Traefik network `frontend`, router `portfolio` for
`www.mgopee.me` and `mgopee.me` (nginx 301s the apex to www). Read-only rootfs, tmpfs /tmp,
all capabilities dropped, 64 MB memory limit. Health: `/healthz`. nginx proxies `/feed.xml` to
the blog's RSS (resolver 127.0.0.11, cache in /tmp, 15 min).
Deploy is automatic: workflow "Refresh data" (every 30 min) commits changed resume/blog data and
starts "Build & publish image" (verify job first); `/etc/cron.d/portfolio-auto-update` on the server runs `scripts/auto-update.sh`
every 10 min (ff the clone, pull, recreate only on change, health check, rollback to `:previous`).
Pull requests labelled `preview` also get an arm64 image `ghcr.io/nissaar/portfolio:pr-<number>` (workflow
"Preview image", same-repo PRs only, committed data, production tags untouched) for an external preview environment.
By hand: `scripts/deploy.sh` (see README). Monitoring (Uptime Kuma monitor, Alloy probe, Dashy
tile) lives in the self-hosted repo, not here.
