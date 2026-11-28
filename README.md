# mgopee.me

Source of [www.mgopee.me](https://www.mgopee.me): my portfolio. Projects, experience, homelab,
certifications, open source, blog posts and links, in one page with a working terminal,
a command palette (<kbd>Ctrl</kbd>+<kbd>K</kbd>) and a couple of easter eggs.

## How it works

- **Content.** Experience, certifications, skills, education and hobbies come from
  [`resume.json` in the Resume repo](https://github.com/Nissaar/Resume/blob/master/resume.json),
  the single source of truth for both the resume and this site. Everything else (apps, homelab,
  links, copy) lives in [`src/content/site.ts`](src/content/site.ts).
- **Build.** `scripts/fetch-data.mjs` refreshes `data/resume.json` and `data/blog.json` (latest
  posts from the blog's RSS feed). Both are committed as a fallback, so a build works offline.
  A small Vite plugin ([`vite.config.ts`](vite.config.ts)) renders the whole page at build time
  ([`src/render/page.ts`](src/render/page.ts)): the HTML is complete without JavaScript.
  [`src/main.ts`](src/main.ts) adds the terminal, palette, filters, theme and live blog refresh.
- **Serve.** A multi-arch image, `ghcr.io/nissaar/portfolio`, with unprivileged nginx (read-only
  root filesystem, strict CSP, no inline scripts). nginx also proxies the blog feed at `/feed.xml`
  (cached 15 min) and sends `mgopee.me` to `www.mgopee.me`.
- **Run.** docker-compose behind Traefik and Cloudflare on my server. See [Deploy](#deploy).

## Develop

Node 22.18+ (CI uses 26).

```bash
npm ci
npm run fetch-data      # optional: refresh resume + blog data
npm run dev             # http://localhost:5173
npm test                # typecheck, unit tests, build, Playwright E2E
npx playwright install chromium   # once, for the E2E tests
node scripts/make-images.mjs      # regenerate public/og.png + apple-touch-icon.png after a name/role change
```

## Change the content

| What | Where |
| --- | --- |
| Jobs, certifications, skills, education, hobbies, summary | `resume.json` in the Resume repo: the site follows on its own within about 45 minutes |
| Projects, live apps, homelab, links, "now" list, hero text | `src/content/site.ts` |
| Layout and copy of a section | `src/render/page.ts` |
| Look | `src/styles/main.css` (theme tokens at the top) |
| Terminal commands | `src/terminal.ts` |

Phone number and street address in `resume.json` are never rendered (a unit test checks it).

## CI/CD

| Workflow | When | What |
| --- | --- | --- |
| Tests | PRs, pushes to main | typecheck, unit, build, Playwright (desktop + mobile), container smoke test (read-only run, headers, redirect, 404) |
| Security CI | PRs, pushes, Mondays | npm audit, Gitleaks, CodeQL, Trivy |
| Refresh data | every 30 min, manual | fetches resume.json and the blog feed; when either changed, commits `data/` to main and starts the image build |
| Build & publish image | pushes to main, Refresh data, manual | typecheck + unit + build first, then fresh data and `:latest` + `:sha-<short>` for amd64 and arm64 |
| PR report | after Tests / Security CI on a PR | one sticky comment with every check result |
| Mirror to GitLab | every push | needs `GITLAB_TOKEN` secret + `GITLAB_PROJECT` variable, skipped otherwise |

Renovate opens dependency PRs; nothing merges automatically.

## Deploy

**Automatic.** Nothing to do after a change:

```
resume.json edited ─┐                      ┌─> Refresh data (every 30 min) ─┐
new blog post ──────┴─> detected by ───────┘                                ├─> Build & publish image ─> server pulls it (every 10 min)
push to main ───────────────────────────────────────────────────────────────┘
```

On the server, `/etc/cron.d/portfolio-auto-update` runs (as root) [`scripts/auto-update.sh`](scripts/auto-update.sh) every 10 minutes in
the clone `/home/docker2/portfolio`: it fast-forwards the clone, pulls `:latest`, and recreates the
container only when the image or the compose file changed. If the new container is not healthy it
goes back to the previous image and does not retry that image. Log: `/var/log/portfolio-auto-update.log`.

```
# /etc/cron.d/portfolio-auto-update
*/10 * * * * root /home/docker2/portfolio/scripts/auto-update.sh >> /var/log/portfolio-auto-update.log 2>&1
```

The blog list on the page is also refreshed in the visitor's browser through `/feed.xml` (nginx
proxy, 15 min cache), so new posts appear even before the next build.

**By hand**, if ever needed (the image is public, no registry login):

```bash
SSH_PORT=<port> SSH_KEY=<key-file> REMOTE_SUDO=sudo scripts/deploy.sh <user>@<server>
# or on the server: cd /home/docker2/portfolio && sudo scripts/auto-update.sh
```

Nothing is stored on the server, so a redeploy or a rollback
(`APP_IMAGE=ghcr.io/nissaar/portfolio:sha-<short>` in the compose environment) is always safe.

DNS (Cloudflare zone `mgopee.me`): `A mgopee.me` to the server, `CNAME www` to `mgopee.me`,
both proxied. SSL/TLS mode **Full** (Traefik serves its default certificate to Cloudflare).
