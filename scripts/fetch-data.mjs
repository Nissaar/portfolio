// Refreshes data/resume.json (from the public Nissaar/Resume repository) and data/blog.json
// (latest posts from the JokerTech RSS feed). Both files are committed as a fallback:
// if a fetch fails, the existing file is kept and the build still works (offline, CI hiccups).
//
//   node scripts/fetch-data.mjs           refresh, keep old files on failure
//   node scripts/fetch-data.mjs --strict  fail on any fetch error
import { readFile, writeFile } from 'node:fs/promises';
import { parseFeed } from '../src/lib/rss.ts';

const RESUME_URL = process.env.RESUME_URL ?? 'https://raw.githubusercontent.com/Nissaar/Resume/master/resume.json';
const FEED_URL = 'https://blog.mgopee.page/rss/';
// Tried in order. Cloudflare challenges GitHub's runners on the blog's zone (HTTP 403), so CI
// falls back to the same feed through this site's own nginx proxy, which runs on the server.
const FEED_SOURCES = (process.env.FEED_URLS ?? `${FEED_URL} https://www.mgopee.me/feed.xml`).split(/\s+/).filter(Boolean);
const strict = process.argv.includes('--strict');
let failed = false;

async function get(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': 'mgopee.me-build (+https://www.mgopee.me)' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

function checkResume(r) {
  const arrays = ['experience', 'projects', 'certifications', 'technicalSkills', 'openSource', 'education', 'hobbies', 'keySkills'];
  if (typeof r?.name !== 'string' || typeof r?.summary !== 'string' || typeof r?.contact?.email !== 'string') {
    throw new Error('resume.json: missing name, summary or contact.email');
  }
  for (const key of arrays) if (!Array.isArray(r[key])) throw new Error(`resume.json: ${key} is not a list`);
}

async function step(name, fn) {
  try {
    await fn();
  } catch (err) {
    failed = true;
    console.warn(`::warning::${name} not refreshed, keeping the committed copy: ${err.message}`);
  }
}

await step('data/resume.json', async () => {
  const resume = JSON.parse(await get(RESUME_URL));
  checkResume(resume);
  // The site never shows these; keep them out of this repository's snapshot too.
  delete resume.contact.phone;
  delete resume.contact.address;
  await writeFile('data/resume.json', `${JSON.stringify(resume, null, 2)}\n`);
  console.log(`data/resume.json: ${resume.experience.length} roles, ${resume.certifications.length} cert providers`);
});

await step('data/blog.json', async () => {
  let posts = [];
  const errors = [];
  for (const url of FEED_SOURCES) {
    try {
      posts = parseFeed(await get(url), 6);
      if (posts.length) break;
      errors.push(`${url}: no readable posts`);
    } catch (err) {
      errors.push(err.message);
    }
  }
  if (!posts.length) throw new Error(errors.join('; '));
  await writeFile('data/blog.json', `${JSON.stringify({ source: FEED_URL, posts }, null, 2)}\n`);
  console.log(`data/blog.json: ${posts.length} posts, newest "${posts[0].title}"`);
});

// Make sure both files exist and parse, whatever happened above.
for (const file of ['data/resume.json', 'data/blog.json']) JSON.parse(await readFile(file, 'utf8'));
if (failed && strict) process.exit(1);
