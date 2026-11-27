import '@fontsource-variable/inter';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';
import './styles/main.css';

import { parseFeed, type Post } from './lib/rss.ts';
import { remaining } from './lib/dates.ts';
import { createTerminal, type SiteData } from './terminal.ts';
import { createPalette } from './palette.ts';

const root = document.documentElement;
const data: SiteData = JSON.parse(document.getElementById('site-data')?.textContent ?? '{}');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ helpers

const toastEl = document.querySelector<HTMLElement>('[data-toast]');
let toastTimer = 0;
function toast(message: string) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('show'), 2600);
}

async function copy(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    toast(text);
  }
}

function toggleTheme(force?: 'light' | 'dark'): string {
  const next = force ?? (root.dataset.theme === 'dark' ? 'light' : 'dark');
  root.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {
    /* storage blocked: the choice lasts for this page only */
  }
  return next;
}

function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
}

// ------------------------------------------------------------------ top bar

const topbar = document.querySelector<HTMLElement>('[data-topbar]');
const onScroll = () => topbar?.classList.toggle('scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const navLinks = document.getElementById('nav-links');
const menuBtn = document.querySelector<HTMLButtonElement>('[data-action="menu"]');
function closeMenu() {
  navLinks?.classList.remove('open');
  menuBtn?.setAttribute('aria-expanded', 'false');
}
menuBtn?.addEventListener('click', () => {
  const open = !navLinks?.classList.contains('open');
  navLinks?.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
});
navLinks?.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('a')) closeMenu();
});
document.addEventListener('click', (e) => {
  if (!(e.target as HTMLElement).closest('[data-topbar]')) closeMenu();
});

document.querySelector('[data-action="theme"]')?.addEventListener('click', () => toggleTheme());

// Highlight the section in view.
const navMap = new Map<string, HTMLElement>();
document.querySelectorAll<HTMLElement>('[data-nav]').forEach((a) => navMap.set(a.dataset.nav!, a));
const sectionObserver = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navMap.forEach((a) => a.classList.remove('active'));
      navMap.get(entry.target.id)?.classList.add('active');
    }
  },
  { rootMargin: '-45% 0px -50% 0px' },
);
navMap.forEach((_, id) => {
  const s = document.getElementById(id);
  if (s) sectionObserver.observe(s);
});

// ------------------------------------------------------------------ reveal on scroll

if (!reduceMotion && 'IntersectionObserver' in window) {
  const targets = document.querySelectorAll<HTMLElement>('.section-head, .card, .stat, .lab, .drivers');
  const revealer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        revealer.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  targets.forEach((el) => {
    if (el.closest('.hero')) return;
    if (el.getBoundingClientRect().top < window.innerHeight) return; // already on screen
    el.classList.add('reveal');
    revealer.observe(el);
  });
}

// ------------------------------------------------------------------ stats count-up

if (!reduceMotion) {
  const stats = document.querySelectorAll<HTMLElement>('.stat-value');
  const counter = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      counter.unobserve(entry.target);
      const el = entry.target as HTMLElement;
      const m = (el.dataset.count ?? '').match(/^(\d+)(\+?)$/);
      if (!m) continue;
      const end = Number(m[1]);
      const start = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - start) / 900);
        el.textContent = `${Math.round(end * (1 - Math.pow(1 - k, 3)))}${m[2]}`;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  });
  stats.forEach((s) => counter.observe(s));
}

// ------------------------------------------------------------------ project filters

const filterButtons = document.querySelectorAll<HTMLButtonElement>('[data-filter]');
const projectCards = document.querySelectorAll<HTMLElement>('[data-projects] .project');
filterButtons.forEach((btn) =>
  btn.addEventListener('click', () => {
    const f = btn.dataset.filter!;
    filterButtons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
    projectCards.forEach((card) => {
      card.hidden = f !== 'all' && !(card.dataset.tags ?? '').split(' ').includes(f);
    });
  }),
);

// ------------------------------------------------------------------ certification validity, as of today

const today = new Date();
document.querySelectorAll<HTMLMeterElement>('meter[data-from][data-until]').forEach((m) => {
  const left = remaining({ from: m.dataset.from!, until: m.dataset.until! }, today);
  m.value = left;
  m.textContent = `${Math.round(left * 100)}%`;
  m.title = `${Math.round(left * 100)}% of the validity period left`;
});

// ------------------------------------------------------------------ copy buttons

document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((b) =>
  b.addEventListener('click', () => copy(b.dataset.copy!, 'Email address copied')),
);

// ------------------------------------------------------------------ latest blog posts (live)

function postNode(p: Post): HTMLLIElement {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.className = 'card post';
  a.href = p.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const date = document.createElement('span');
  date.className = 'post-date mono';
  const time = document.createElement('time');
  time.dateTime = p.date;
  time.textContent = new Date(p.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
  date.append(time);
  const title = document.createElement('span');
  title.className = 'post-title';
  title.textContent = p.title;
  const summary = document.createElement('span');
  summary.className = 'post-summary';
  summary.textContent = p.summary;
  const tags = document.createElement('span');
  tags.className = 'post-tags';
  for (const t of p.tags) {
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = `#${t}`;
    tags.append(tag);
  }
  a.append(date, title, summary, tags);
  li.append(a);
  return li;
}

async function refreshPosts() {
  const list = document.querySelector('[data-posts]');
  if (!list) return;
  try {
    const res = await fetch('/feed.xml', { headers: { accept: 'application/rss+xml' } });
    if (!res.ok) return;
    const posts = parseFeed(await res.text(), 4);
    if (posts.length) list.replaceChildren(...posts.map(postNode));
  } catch {
    /* keep the build-time list */
  }
}
const blogSection = document.getElementById('blog');
if (blogSection) {
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        void refreshPosts();
      }
    },
    { rootMargin: '600px 0px' },
  );
  io.observe(blogSection);
}

// ------------------------------------------------------------------ easter egg

function powerUp() {
  document.body.classList.remove('powerup');
  void document.body.offsetWidth;
  document.body.classList.add('powerup');
  toast('⚡ Power level: over 9000. You found the easter egg.');
  if (reduceMotion) return;
  const symbols = ['⚡', '✨', '🌸', '☁️', '🐳', '⎈'];
  for (let i = 0; i < 36; i++) {
    const s = document.createElement('span');
    s.className = 'spark';
    s.textContent = symbols[i % symbols.length];
    s.style.left = `${Math.random() * 100}vw`;
    s.style.top = `${-10 - Math.random() * 20}vh`;
    s.style.setProperty('--dx', `${(Math.random() - 0.5) * 30}vw`);
    s.style.animationDuration = `${2.5 + Math.random() * 2.5}s`;
    document.body.append(s);
    s.addEventListener('animationend', () => s.remove());
  }
}

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiAt = 0;
window.addEventListener('keydown', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  konamiAt = key === KONAMI[konamiAt] ? konamiAt + 1 : key === KONAMI[0] ? 1 : 0;
  if (konamiAt === KONAMI.length) {
    konamiAt = 0;
    powerUp();
  }
});

// ------------------------------------------------------------------ terminal + palette

const termRoot = document.querySelector<HTMLElement>('[data-terminal]');
const terminal = termRoot ? createTerminal(termRoot, data, { toggleTheme, copy, goTo, powerUp }) : null;
if (terminal) void terminal.intro(!reduceMotion);

createPalette(data, {
  goTo,
  toggleTheme,
  copy,
  focusTerminal: () => {
    goTo('top');
    window.setTimeout(() => document.getElementById('term-cmd')?.focus({ preventScroll: true }), 350);
  },
});

// Keep the "Ctrl K" hint honest on Apple keyboards.
if (/Mac|iPhone|iPad/.test(navigator.platform)) {
  document.querySelectorAll('.palette-btn kbd').forEach((k) => (k.textContent = '⌘ K'));
}

// Console greeting for the curious.
console.log(
  '%cmgopee.me%c\nHello, fellow tinkerer. The source is public: %s\nPress Ctrl+K anywhere, or type "help" in the terminal.',
  'font: 700 20px system-ui; color: #2de2c6',
  'color: inherit',
  data.links.source ?? '',
);
