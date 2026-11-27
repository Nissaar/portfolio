import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderPage, mergedProjects, activeCerts, yearsOfExperience, jsonForHtml } from '../../src/render/page.ts';
import { PROJECTS } from '../../src/content/site.ts';
import type { Resume } from '../../src/content/types.ts';

const resume: Resume = JSON.parse(readFileSync('data/resume.json', 'utf8'));
const posts = JSON.parse(readFileSync('data/blog.json', 'utf8')).posts;
const page = renderPage({ resume, posts, build: { sha: 'abcdef1234567', date: new Date('2026-11-28T00:00:00Z') } });
const html = page.head + page.body;

test('every section is rendered', () => {
  for (const id of ['top', 'about', 'projects', 'experience', 'homelab', 'certifications', 'open-source', 'skills', 'blog', 'off-duty', 'contact']) {
    assert.match(page.body, new RegExp(`id="${id}"`), id);
  }
});

test('content comes from resume.json', () => {
  assert.ok(page.body.includes(resume.experience[0].company));
  for (const group of resume.certifications) for (const c of group.items) assert.ok(page.body.includes(c.linkUrl.replace(/&/g, '&amp;')), c.title);
  assert.match(page.body, /abcdef1/);
});

test('private contact details from resume.json are never published', () => {
  for (const key of ['phone', 'address']) {
    const value = resume.contact[key];
    if (typeof value === 'string' && value) assert.ok(!html.includes(value), `${key} leaked`);
  }
});

test('the page works under the CSP: no inline styles, handlers or executable inline scripts', () => {
  assert.doesNotMatch(html, /\sstyle="/);
  assert.doesNotMatch(html, /\son[a-z]+="/i);
  for (const m of html.matchAll(/<script([^>]*)>/g)) {
    assert.match(m[1], /type="application\/(ld\+)?json"/, `inline script: ${m[0]}`);
  }
});

test('every link is https, mailto or in-page, and external ones are isolated', () => {
  for (const m of html.matchAll(/href="([^"]*)"/g)) assert.match(m[1], /^(https:\/\/|mailto:|#)/, m[1]);
  for (const m of html.matchAll(/<a [^>]*target="_blank"[^>]*>/g)) assert.match(m[0], /rel="noopener noreferrer"/);
});

test('every project from site.ts and resume.json is shown once', () => {
  const list = mergedProjects(resume);
  assert.ok(list.length >= PROJECTS.length);
  assert.equal(new Set(list.map((p) => p.id)).size, list.length);
  for (const p of resume.projects) assert.ok(list.some((x) => x.resumeName === p.name || x.name === p.name), p.name);
});

test('stats are derived from the data', () => {
  assert.equal(yearsOfExperience(resume), '7+');
  assert.ok(activeCerts(resume, new Date('2026-11-28')).length >= 1);
  assert.equal(activeCerts(resume, new Date('2040-01-01')).length, 0);
});

test('jsonForHtml cannot close the script element', () => {
  const out = jsonForHtml({ x: '</script><script>alert(1)</script>', y: 'a b' });
  assert.ok(!out.includes('<'));
  assert.ok(!out.includes(' '));
  assert.deepEqual(JSON.parse(out), { x: '</script><script>alert(1)</script>', y: 'a b' });
});
