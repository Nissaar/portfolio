// Build-time renderer: turns resume.json + site.ts + the blog snapshot into the page's HTML.
// The page is complete without JavaScript; src/main.ts only adds interactivity on top.

import type { Resume } from '../content/types.ts';
import type { Post } from '../lib/rss.ts';
import {
  DAILY_DRIVERS,
  HOBBY_ICONS,
  HOMELAB,
  IAC_REPOS,
  PROJECTS,
  PROVIDERS,
  SITE,
  TAG_LABELS,
  type Project,
  type Tag,
} from '../content/site.ts';
import { esc, ext, hostOf, safeUrl, slug } from '../lib/html.ts';
import { duration, monthsBetween, parseRange, parseValidity, remaining, shortMonth, ym } from '../lib/dates.ts';
import { ICONS } from './icons.ts';

export interface BuildInfo {
  sha: string;
  date: Date;
}

export interface RenderInput {
  resume: Resume;
  posts: Post[];
  build: BuildInfo;
}

export interface RenderedPage {
  head: string;
  body: string;
}

export const NAV = [
  { id: 'about', label: 'About' },
  { id: 'projects', label: 'Projects' },
  { id: 'experience', label: 'Experience' },
  { id: 'homelab', label: 'Homelab' },
  { id: 'certifications', label: 'Certs' },
  { id: 'blog', label: 'Blog' },
  { id: 'contact', label: 'Contact' },
];

// ---------------------------------------------------------------- derived data

export function yearsOfExperience(resume: Resume): string {
  const m = resume.summary.match(/(\d+)\+?\s*years/i);
  if (m) return `${m[1]}+`;
  const starts = resume.experience.map((e) => parseRange(e.dates).start).filter(Boolean) as string[];
  if (!starts.length) return '—';
  const first = starts.sort()[0];
  return `${Math.floor(monthsBetween(first, ym(new Date())) / 12)}+`;
}

export function allCerts(resume: Resume) {
  return resume.certifications.flatMap((group) =>
    group.items.map((item) => ({ ...item, provider: group.provider, validity: parseValidity(item.dates) })),
  );
}

export function activeCerts(resume: Resume, now: Date) {
  const current = ym(now);
  return allCerts(resume).filter((c) => !c.validity || c.validity.until >= current);
}

/** site.ts projects, then any resume.json project that site.ts does not list yet. */
export function mergedProjects(resume: Resume): (Project & { bullets: string[] })[] {
  const byName = new Map(resume.projects.map((p) => [p.name, p]));
  const used = new Set<string>();
  const list = PROJECTS.map((p) => {
    const source = p.resumeName ? byName.get(p.resumeName) : undefined;
    if (source) used.add(source.name);
    return { ...p, bullets: p.hideDetails ? [] : (source?.items ?? []) };
  });
  for (const p of resume.projects) {
    if (used.has(p.name)) continue;
    list.push({
      id: slug(p.name),
      name: p.name,
      kind: 'Project',
      blurb: p.items[0] ?? '',
      url: p.url,
      tags: p.url ? ['live', 'web'] : ['web'],
      stack: [],
      bullets: p.items.slice(1),
    });
  }
  return list;
}

// ---------------------------------------------------------------- small pieces

const chips = (items: string[], cls = 'chip') =>
  items.length ? `<ul class="chips" role="list">${items.map((i) => `<li class="${cls}">${esc(i)}</li>`).join('')}</ul>` : '';

function sectionHead(id: string, index: string, title: string, sub: string, extra = '') {
  return `<header class="section-head">
    <p class="section-index"><span aria-hidden="true">${esc(index)}</span> <span class="mono">~/${esc(id)}</span></p>
    <h2 id="${esc(id)}-title">${title}</h2>
    <p class="section-sub">${sub}</p>${extra}
  </header>`;
}

function linkButton(url: string, label: string, icon: keyof typeof ICONS, cls = 'btn') {
  return `<a class="${cls}" ${ext(url)}>${ICONS[icon]}<span>${esc(label)}</span></a>`;
}

// ---------------------------------------------------------------- sections

function nav(): string {
  return `<header class="topbar" data-topbar>
  <div class="topbar-inner">
    <a class="brand" href="#top" aria-label="mgopee.me, back to top">
      <span class="brand-mark" aria-hidden="true">mg</span><span class="brand-text">mgopee<span class="accent">.me</span></span>
    </a>
    <nav class="nav" aria-label="Sections">
      <ul class="nav-links" id="nav-links" role="list">
        ${NAV.map((n) => `<li><a href="#${n.id}" data-nav="${n.id}">${esc(n.label)}</a></li>`).join('')}
      </ul>
    </nav>
    <div class="nav-actions">
      <button type="button" class="palette-btn js-only" data-action="palette" aria-label="Open the command palette">
        ${ICONS.search}<span class="palette-btn-label">Jump to…</span><kbd>Ctrl K</kbd>
      </button>
      <button type="button" class="icon-btn js-only" data-action="theme" aria-label="Switch light or dark theme">
        <span class="theme-dark">${ICONS.moon}</span><span class="theme-light">${ICONS.sun}</span>
      </button>
      <button type="button" class="icon-btn menu-btn js-only" data-action="menu" aria-expanded="false" aria-controls="nav-links" aria-label="Menu">${ICONS.menu}</button>
    </div>
  </div>
</header>`;
}

function hero(resume: Resume): string {
  const [first, ...rest] = resume.name.split(' ');
  const splitAt = Math.ceil(resume.name.split(' ').length / 2);
  const words = resume.name.split(' ');
  const lineA = words.slice(0, splitAt).join(' ') || first;
  const lineB = words.slice(splitAt).join(' ') || rest.join(' ');
  const links = resume.contact;
  return `<section class="hero" id="top" aria-labelledby="hero-name">
  <div class="hero-copy">
    <p class="status-pill"><span class="pulse" aria-hidden="true"></span> Online from ${esc(links.location)} <span class="mono dim">· UTC+4</span></p>
    <p class="kicker">${esc(SITE.hero.kicker)}</p>
    <h1 id="hero-name" class="hero-name"><span>${esc(lineA)}</span> <span class="grad">${esc(lineB)}</span></h1>
    <p class="hero-role mono">${esc(resume.tagline)}</p>
    <p class="hero-lead">${esc(SITE.hero.lead)}</p>
    <div class="hero-cta">
      ${linkButton(SITE.links.resumePdf, 'Resume (PDF)', 'download', 'btn btn-primary')}
      <a class="btn" href="#projects">${ICONS.box}<span>See my projects</span></a>
      ${links.github ? `<a class="icon-btn lg" ${ext(links.github.url)} aria-label="GitHub">${ICONS.github}</a>` : ''}
      ${links.linkedin ? `<a class="icon-btn lg" ${ext(links.linkedin.url)} aria-label="LinkedIn">${ICONS.linkedin}</a>` : ''}
      <a class="icon-btn lg" href="${esc(safeUrl(`mailto:${links.email}`))}" aria-label="Email">${ICONS.mail}</a>
    </div>
  </div>
  <div class="hero-term">
    <div class="term" data-terminal>
      <div class="term-bar">
        <span class="term-dots" aria-hidden="true"><i></i><i></i><i></i></span>
        <span class="term-title mono">${esc(SITE.handle)}@mgopee: ~</span>
        <span class="term-hint mono js-only">try <kbd>help</kbd></span>
      </div>
      <div class="term-body mono" data-term-body aria-live="polite">
        <p><span class="prompt">$</span> whoami</p>
        <p class="out">${esc(SITE.handle)} · ${esc(resume.tagline)}</p>
        <p><span class="prompt">$</span> cat now.txt</p>
        ${SITE.now.map((n) => `<p class="out">→ ${esc(n)}</p>`).join('')}
        <p><span class="prompt">$</span> uptime</p>
        <p class="out">up ${esc(yearsOfExperience(resume))} years in ops, load average: curious, caffeinated, calm</p>
      </div>
      <form class="term-input js-only" data-term-form autocomplete="off">
        <label class="prompt mono" for="term-cmd">$</label>
        <input id="term-cmd" class="mono" name="cmd" type="text" spellcheck="false" autocapitalize="off" aria-label="Terminal command, type help" placeholder="type a command, e.g. help" />
      </form>
    </div>
  </div>
</section>`;
}

function stats(resume: Resume, now: Date): string {
  const certs = activeCerts(resume, now);
  const providers = new Set(certs.map((c) => c.provider));
  const live = PROJECTS.filter((p) => p.tags.includes('live')).length;
  const prs = resume.openSource.reduce((n, o) => n + o.links.length, 0);
  const tiles = [
    { value: yearsOfExperience(resume), label: 'years in ops & cloud' },
    { value: String(certs.length), label: `active certifications · ${providers.size} vendors` },
    { value: String(live), label: 'apps live in production' },
    { value: String(prs), label: 'open-source pull requests' },
  ];
  return `<section class="stats" aria-label="At a glance">
  ${tiles
    .map(
      (t) => `<div class="stat"><p class="stat-value" data-count="${esc(t.value)}">${esc(t.value)}</p><p class="stat-label">${esc(t.label)}</p></div>`,
    )
    .join('')}
</section>`;
}

function about(resume: Resume): string {
  const edu = resume.education[0];
  return `<section class="section" id="about" aria-labelledby="about-title">
  ${sectionHead('about', '01', 'About me', 'The short version of the resume, with a bit more personality.')}
  <div class="about-grid">
    <div class="card about-main">
      <p class="about-summary">${esc(resume.summary)}</p>
      <p class="about-more">At work I lead cloud audits and migrations, build Kubernetes platforms and CI/CD, and own the SRE side: incidents, post-mortems and taking toil away. Off the clock I run the same practices on my own homelab, because the best way to learn a tool is to be paged by it.</p>
      <h3 class="mini-title">How I work</h3>
      ${chips(resume.keySkills, 'chip chip-soft')}
    </div>
    <div class="about-side">
      <div class="card now-card">
        <h3 class="mini-title">${ICONS.terminal} Now</h3>
        <ul class="now-list" role="list">${SITE.now.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </div>
      ${
        edu
          ? `<div class="card edu-card">
        <h3 class="mini-title">${ICONS.cap} Education</h3>
        <p class="edu-title">${esc(edu.title)}</p>
        <p class="edu-meta">${esc(edu.institution)} · <span class="mono">${esc(edu.dates.replace('--', '→'))}</span></p>
      </div>`
          : ''
      }
      <div class="card where-card">
        <h3 class="mini-title">${ICONS.pin} Based in</h3>
        <p>${esc(SITE.location)}. English &amp; French at work (runbooks in both).</p>
      </div>
    </div>
  </div>
</section>`;
}

function projectCard(p: Project & { bullets: string[] }): string {
  const links: string[] = [];
  if (p.url) links.push(`<a class="link-pill primary" ${ext(p.url)}>${ICONS.globe}<span>${esc(p.urlLabel ?? hostOf(p.url))}</span>${ICONS.arrow}</a>`);
  if (p.repo) links.push(`<a class="link-pill" ${ext(p.repo)}>${ICONS.code}<span>Code</span></a>`);
  if (p.releases) links.push(`<a class="link-pill" ${ext(p.releases)}>${ICONS.download}<span>Releases</span></a>`);
  const status = p.tags.includes('beta')
    ? 'Beta'
    : p.tags.includes('live')
      ? 'Live'
      : p.tags.includes('android')
        ? 'Android'
        : p.repo
          ? 'Code'
          : 'Private';
  const statusCls = p.tags.includes('live') ? 'live' : 'idle';
  return `<article class="card project${p.featured ? ' featured' : ''}" id="project-${esc(p.id)}" data-tags="${esc(p.tags.join(' '))}">
    <div class="project-top">
      <span class="project-kind mono">${esc(p.kind)}</span>
      <span class="status ${statusCls}"><span class="dot" aria-hidden="true"></span>${esc(status)}</span>
    </div>
    <h3 class="project-name">${esc(p.name)}</h3>
    <p class="project-blurb">${esc(p.blurb)}</p>
    ${
      p.bullets.length
        ? `<details class="more"><summary>What I built</summary><ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></details>`
        : ''
    }
    ${chips(p.stack, 'chip chip-stack')}
    <div class="project-tags">${p.tags
      .filter((t) => t !== 'live' && t !== 'beta')
      .map((t) => `<span class="tag tag-${t}">${esc(TAG_LABELS[t])}</span>`)
      .join('')}</div>
    ${links.length ? `<div class="project-links">${links.join('')}</div>` : ''}
  </article>`;
}

function projects(resume: Resume): string {
  const list = mergedProjects(resume);
  const filters: { id: Tag | 'all'; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'live', label: 'Live' },
    { id: 'oss', label: 'Open source' },
    { id: 'android', label: 'Android' },
    { id: 'private', label: 'Private source' },
  ];
  const filterBar = `<div class="filters js-only" role="group" aria-label="Filter projects">${filters
    .map(
      (f, i) =>
        `<button type="button" class="filter" data-filter="${f.id}" aria-pressed="${i === 0}">${esc(f.label)}<span class="filter-count">${
          f.id === 'all' ? list.length : list.filter((p) => p.tags.includes(f.id as Tag)).length
        }</span></button>`,
    )
    .join('')}</div>`;
  return `<section class="section" id="projects" aria-labelledby="projects-title">
  ${sectionHead('projects', '02', 'Things I built &amp; run', 'Side projects that turned into real apps with real users. Most of them run on my own infrastructure.', filterBar)}
  <div class="projects-grid" data-projects>
    ${list.map(projectCard).join('')}
  </div>
</section>`;
}

function experience(resume: Resume, now: Date): string {
  const items = resume.experience
    .map((job, index) => {
      const range = parseRange(job.dates);
      const current = /ongoing|present|now/i.test(job.dates);
      const end = range.end ?? (current ? ym(now) : null);
      const span = range.start && end ? duration(monthsBetween(range.start, end)) : '';
      const head = job.items.slice(0, 4);
      const tail = job.items.slice(4);
      const when = job.dates.replace(/\s*-+\s*/, ' → ').replace(/Ongoing/i, 'now');
      return `<li class="tl-item${current ? ' current' : ''}">
      <div class="tl-marker" aria-hidden="true"></div>
      <div class="tl-when mono">${esc(when)}${span ? `<span class="tl-span">${esc(span)}</span>` : ''}</div>
      <article class="card tl-card">
        <h3 class="tl-role">${esc(job.title)} <span class="tl-at">@ ${esc(job.company)}</span>${current ? '<span class="status live"><span class="dot" aria-hidden="true"></span>Current</span>' : ''}</h3>
        <ul class="tl-points">${head.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
        ${
          tail.length
            ? `<details class="more"><summary>${tail.length} more</summary><ul class="tl-points">${tail.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></details>`
            : ''
        }
      </article>
      <span class="sr-only">${index === 0 ? 'Most recent role' : ''}</span>
    </li>`;
    })
    .join('');
  return `<section class="section" id="experience" aria-labelledby="experience-title">
  ${sectionHead('experience', '03', 'Where I’ve worked', 'From 24/7 Linux operations to leading cloud transformations.', `<a class="text-link" ${ext(SITE.links.resume)}>Full resume ${ICONS.arrow}</a>`)}
  <ol class="timeline" role="list">${items}</ol>
</section>`;
}

function homelab(): string {
  const post = SITE.freeTierPost;
  const node = (n: { title: string; sub: string; items: string[] }, cls = '') => `<div class="lab-node ${cls}">
      <p class="lab-title">${esc(n.title)}</p>
      <p class="lab-sub mono">${esc(n.sub)}</p>
      ${chips(n.items, 'chip chip-lab')}
    </div>`;
  return `<section class="section" id="homelab" aria-labelledby="homelab-title">
  ${sectionHead('homelab', '04', 'The homelab', 'Where I break things on purpose. Everything below is code: OpenTofu, compose files and GitOps, with monitoring that pages my phone.')}
  <div class="lab">
    <div class="lab-row lab-row-edge">
      <div class="lab-node lab-user"><p class="lab-title">You</p><p class="lab-sub mono">https://</p></div>
      <div class="lab-wire" aria-hidden="true"><span></span></div>
      ${node(HOMELAB.edge, 'lab-edge')}
    </div>
    <div class="lab-fan" aria-hidden="true"><span></span><span></span><span></span></div>
    <div class="lab-row lab-row-nodes">
      ${HOMELAB.nodes.map((n) => node(n)).join('')}
    </div>
    <div class="lab-rails">
      ${HOMELAB.rails
        .map((r) => `<div class="lab-rail"><p class="lab-rail-title mono">${esc(r.title)}</p>${chips(r.items, 'chip chip-soft')}</div>`)
        .join('')}
    </div>
    <p class="lab-note mono">${ICONS.terminal} this page is served from that main server: a small nginx container behind Traefik and Cloudflare, built by GitHub Actions.</p>
  </div>
  <div class="iac">
    <div class="iac-head">
      <h3 class="mini-title">${ICONS.code} Free tier, as code</h3>
      <p>The cloud side of the lab is public. ${
        post ? `The story: <a ${ext(post.url)}>${esc(post.title)}</a>.` : 'Reusable, with no personal details left in.'
      }</p>
    </div>
    <div class="iac-grid">
      ${IAC_REPOS.map(
        (r) => `<a class="card iac-card" ${ext(r.url)}>
        <span class="iac-name mono">${ICONS.github} ${esc(r.name)}</span>
        <span class="iac-blurb">${esc(r.blurb)}</span>
        ${chips(r.stack, 'chip chip-stack')}
      </a>`,
      ).join('')}
    </div>
  </div>
</section>`;
}

function certifications(resume: Resume, now: Date): string {
  const certs = allCerts(resume);
  const cards = certs
    .map((c) => {
      const prov = PROVIDERS[c.provider] ?? { label: c.provider, hue: 180 };
      const left = c.validity ? remaining(c.validity, now) : null;
      return `<a class="card cert prov-${esc(slug(c.provider))}" ${ext(c.linkUrl)}>
      <span class="cert-provider mono">${esc(prov.label)}</span>
      <span class="cert-title">${esc(c.title)}</span>
      ${
        c.validity
          ? `<span class="cert-dates mono">${esc(shortMonth(c.validity.from))} → ${esc(shortMonth(c.validity.until))}</span>
      <meter class="cert-meter" min="0" max="1" low="0.08" high="0.17" optimum="1" value="${left?.toFixed(3)}" data-from="${esc(c.validity.from)}" data-until="${esc(c.validity.until)}" aria-label="Share of validity left">${Math.round((left ?? 0) * 100)}%</meter>`
          : `<span class="cert-dates mono">${esc(c.issueInfo)}</span>`
      }
      <span class="cert-verify">Verify ${ICONS.arrow}</span>
    </a>`;
    })
    .join('');
  const credly = resume.contact.credly;
  return `<section class="section" id="certifications" aria-labelledby="certifications-title">
  ${sectionHead(
    'certifications',
    '05',
    'Certifications',
    'Multi-cloud on paper as well as in practice. Each badge links to its public verification page.',
    credly ? `<a class="text-link" ${ext(credly.url)}>${ICONS.badge} Credly profile ${ICONS.arrow}</a>` : '',
  )}
  <div class="certs-grid">${cards}</div>
</section>`;
}

function openSource(resume: Resume): string {
  return `<section class="section section-tight" id="open-source" aria-labelledby="open-source-title">
  ${sectionHead('open-source', '06', 'Open source', 'Small fixes upstream, in tools I use every day.')}
  <div class="oss-grid">
    ${resume.openSource
      .map(
        (o) => `<article class="card oss">
      <h3 class="oss-name"><a ${ext(o.url)}>${ICONS.github} ${esc(o.name)}</a></h3>
      <ul class="oss-points">${o.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
      <div class="oss-prs">${o.links
        .map((l) => {
          const merged = /merged/i.test(l.label);
          return `<a class="pr ${merged ? 'pr-merged' : 'pr-open'}" ${ext(l.url)}>${merged ? ICONS.merge : ICONS.pr}<span>${esc(l.label)}</span></a>`;
        })
        .join('')}</div>
    </article>`,
      )
      .join('')}
  </div>
</section>`;
}

function skills(resume: Resume): string {
  return `<section class="section" id="skills" aria-labelledby="skills-title">
  ${sectionHead('skills', '07', 'Toolbox', 'Daily drivers first, then everything I have run in production at some point.')}
  <div class="drivers">${chips(DAILY_DRIVERS, 'chip chip-driver')}</div>
  <div class="skills-grid">
    ${resume.technicalSkills
      .map(
        (s) => `<div class="card skill-card">
      <h3 class="skill-cat mono">${esc(s.category)}</h3>
      ${chips(
        s.items.split(/,\s*/).map((x) => x.trim()).filter(Boolean),
        'chip chip-soft',
      )}
    </div>`,
      )
      .join('')}
  </div>
</section>`;
}

export function postItem(p: Post): string {
  const date = new Date(p.date);
  const label = date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `<li><a class="card post" ${ext(p.url)}>
      <span class="post-date mono"><time datetime="${esc(p.date)}">${esc(label)}</time></span>
      <span class="post-title">${esc(p.title)}</span>
      <span class="post-summary">${esc(p.summary)}</span>
      <span class="post-tags">${p.tags.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</span>
    </a></li>`;
}

function blog(posts: Post[]): string {
  return `<section class="section" id="blog" aria-labelledby="blog-title">
  ${sectionHead(
    'blog',
    '08',
    'Latest on JokerTech',
    'I write about what breaks, what I learned fixing it, and the boring habits that stop it happening again.',
    `<a class="text-link" ${ext(SITE.links.blog)}>${ICONS.pen} All posts ${ICONS.arrow}</a>`,
  )}
  <ul class="posts" role="list" data-posts>
    ${posts.slice(0, 4).map(postItem).join('') || `<li><a class="card post" ${ext(SITE.links.blog)}><span class="post-title">Read the blog</span></a></li>`}
  </ul>
</section>`;
}

function hobbyIcon(hobby: string): string {
  const h = hobby.toLowerCase();
  const key = Object.keys(HOBBY_ICONS).find((k) => h.includes(k));
  return key ? HOBBY_ICONS[key] : '✨';
}

function offDuty(resume: Resume): string {
  return `<section class="section section-tight" id="off-duty" aria-labelledby="off-duty-title">
  ${sectionHead('off-duty', '09', 'Off duty', 'When the pager is quiet.')}
  <div class="hobbies">
    ${resume.hobbies.map((h) => `<div class="card hobby"><span class="hobby-icon" aria-hidden="true">${hobbyIcon(h)}</span><span>${esc(h)}</span></div>`).join('')}
    <div class="card hobby hobby-secret js-only"><span class="hobby-icon" aria-hidden="true">🎮</span><span>Easter eggs. Try <kbd>↑</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd><kbd>←</kbd><kbd>→</kbd><kbd>B</kbd><kbd>A</kbd></span></div>
  </div>
</section>`;
}

function contact(resume: Resume): string {
  const c = resume.contact;
  const cards = [
    c.linkedin && { url: c.linkedin.url, icon: 'linkedin' as const, title: 'LinkedIn', sub: 'Let’s connect' },
    c.github && { url: c.github.url, icon: 'github' as const, title: 'GitHub', sub: `@${c.github.label}` },
    { url: SITE.links.blog, icon: 'pen' as const, title: 'Blog', sub: hostOf(SITE.links.blog) },
    { url: SITE.links.resume, icon: 'file' as const, title: 'Resume', sub: hostOf(SITE.links.resume) },
    c.credly && { url: c.credly.url, icon: 'badge' as const, title: 'Credly', sub: 'Verified badges' },
    { url: SITE.links.resumePdf, icon: 'download' as const, title: 'Resume PDF', sub: 'One page, printable' },
  ].filter(Boolean) as { url: string; icon: keyof typeof ICONS; title: string; sub: string }[];
  return `<section class="section contact" id="contact" aria-labelledby="contact-title">
  <div class="contact-card card">
    <p class="section-index"><span aria-hidden="true">10</span> <span class="mono">~/contact</span></p>
    <h2 id="contact-title" class="contact-title">Let’s build something <span class="grad">that stays up.</span></h2>
    <p class="section-sub">Platform work, cloud migrations, SRE, or a side project idea: my inbox is open.</p>
    <div class="contact-mail">
      <a class="btn btn-primary btn-lg" href="${esc(safeUrl(`mailto:${c.email}`))}">${ICONS.mail}<span>${esc(c.email)}</span></a>
      <button type="button" class="btn js-only" data-copy="${esc(c.email)}">Copy address</button>
    </div>
    <div class="contact-grid">
      ${cards
        .map(
          (k) => `<a class="contact-link" ${ext(k.url)}>${ICONS[k.icon]}<span class="contact-link-text"><span class="contact-link-title">${esc(k.title)}</span><span class="contact-link-sub">${esc(k.sub)}</span></span>${ICONS.arrow}</a>`,
        )
        .join('')}
    </div>
  </div>
</section>`;
}

function footer(resume: Resume, build: BuildInfo): string {
  const sha = build.sha ? build.sha.slice(0, 7) : 'dev';
  return `<footer class="footer">
  <div class="footer-inner">
    <p>© ${build.date.getUTCFullYear()} ${esc(resume.name)}</p>
    <p class="mono dim">built from <a ${ext(SITE.links.source)}>Nissaar/portfolio</a>@${esc(sha)} · ${esc(build.date.toISOString().slice(0, 10))} · nginx → Traefik → Cloudflare</p>
    <a class="text-link" href="#top">Back to top ↑</a>
  </div>
</footer>`;
}

// ---------------------------------------------------------------- data for the scripts

function clientData(resume: Resume) {
  return {
    name: resume.name,
    tagline: resume.tagline,
    email: resume.contact.email,
    links: {
      github: resume.contact.github?.url,
      linkedin: resume.contact.linkedin?.url,
      credly: resume.contact.credly?.url,
      blog: SITE.links.blog,
      resume: SITE.links.resume,
      pdf: SITE.links.resumePdf,
      source: SITE.links.source,
    },
    projects: mergedProjects(resume).map((p) => ({ id: p.id, name: p.name, kind: p.kind, url: p.url ?? null, repo: p.repo ?? null })),
    certs: allCerts(resume).map((c) => ({ title: c.title, provider: c.provider, until: c.validity?.until ?? null, url: c.linkUrl })),
    experience: resume.experience.map((e) => ({ title: e.title, company: e.company, dates: e.dates })),
    skills: DAILY_DRIVERS,
    years: yearsOfExperience(resume),
    now: SITE.now,
    sections: NAV.concat([
      { id: 'skills', label: 'Toolbox' },
      { id: 'open-source', label: 'Open source' },
      { id: 'off-duty', label: 'Off duty' },
    ]),
  };
}

/** JSON inside <script type="application/json">: "<" is escaped so "</script>" cannot appear. */
export function jsonForHtml(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

// ---------------------------------------------------------------- page

export function renderPage({ resume, posts, build }: RenderInput): RenderedPage {
  const now = build.date;
  const title = `${resume.name} · ${resume.tagline}`;
  const rawDesc = `${resume.tagline} in Mauritius. ${resume.summary}`;
  const description =
    rawDesc.length <= 160 ? rawDesc : `${rawDesc.slice(0, 159).replace(/\s+\S*$/, '').replace(/[.,;:\s]+$/, '')}.`;
  const sameAs = [resume.contact.linkedin?.url, resume.contact.github?.url, resume.contact.credly?.url, SITE.links.blog].filter(Boolean);
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: resume.name,
    jobTitle: resume.tagline,
    url: SITE.url,
    email: `mailto:${resume.contact.email}`,
    address: { '@type': 'PostalAddress', addressCountry: 'MU' },
    sameAs,
    knowsAbout: DAILY_DRIVERS,
  };

  const head = `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="author" content="${esc(resume.name)}" />
    <link rel="canonical" href="${SITE.url}/" />
    <meta property="og:type" content="profile" />
    <meta property="og:site_name" content="mgopee.me" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${SITE.url}/" />
    <meta property="og:image" content="${SITE.url}/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(resume.name)}, ${esc(resume.tagline)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${jsonForHtml(person)}</script>`;

  const body = `<a class="skip-link" href="#main">Skip to content</a>
<div class="backdrop" aria-hidden="true"><div class="backdrop-grid"></div><div class="glow glow-a"></div><div class="glow glow-b"></div></div>
${nav()}
<main id="main">
${hero(resume)}
${stats(resume, now)}
${about(resume)}
${projects(resume)}
${experience(resume, now)}
${homelab()}
${certifications(resume, now)}
${openSource(resume)}
${skills(resume)}
${blog(posts)}
${offDuty(resume)}
${contact(resume)}
</main>
${footer(resume, build)}
<div class="toast" role="status" aria-live="polite" data-toast></div>
<script type="application/json" id="site-data">${jsonForHtml(clientData(resume))}</script>`;

  return { head, body };
}
