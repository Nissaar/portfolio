import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esc, safeUrl, slug, hostOf } from '../../src/lib/html.ts';
import { parseFeed, decodeEntities } from '../../src/lib/rss.ts';
import { parseValidity, remaining, parseRange, monthsBetween, duration, shortMonth } from '../../src/lib/dates.ts';

test('esc escapes HTML special characters', () => {
  assert.equal(esc(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
  assert.equal(esc(undefined), '');
});

test('safeUrl keeps https, mailto and same-site links only', () => {
  assert.equal(safeUrl('https://example.com/a?b=1'), 'https://example.com/a?b=1');
  assert.equal(safeUrl('mailto:someone@example.com'), 'mailto:someone@example.com');
  assert.equal(safeUrl('#contact'), '#contact');
  assert.equal(safeUrl('/resume.pdf'), '/resume.pdf');
  for (const bad of ['javascript:alert(1)', 'http://example.com', 'data:text/html,x', 'https://a.com/"onmouseover=x', ' JAVASCRIPT:x']) {
    assert.equal(safeUrl(bad), '#', bad);
  }
});

test('slug and hostOf', () => {
  assert.equal(slug('Cloud & DevOps!'), 'cloud-devops');
  assert.equal(hostOf('https://www.nulapess.app/x'), 'nulapess.app');
});

const FEED = `<?xml version="1.0"?><rss><channel>
<item><title><![CDATA[First <b>post</b>]]></title><description><![CDATA[Hello &amp; welcome]]></description>
<link>https://blog.example.com/first/</link><category><![CDATA[k8s]]></category><category><![CDATA[sre]]></category>
<pubDate>Fri, 27 Nov 2026 12:00:00 GMT</pubDate></item>
<item><title>Bad link</title><link>javascript:alert(1)</link><pubDate>Fri, 27 Nov 2026 12:00:00 GMT</pubDate></item>
<item><title>No date</title><link>https://blog.example.com/x/</link></item>
<item><title>Second &amp; last</title><link>https://blog.example.com/second/</link><pubDate>Thu, 26 Nov 2026 12:00:00 GMT</pubDate></item>
</channel></rss>`;

test('parseFeed reads posts as plain text and drops unsafe or broken items', () => {
  const posts = parseFeed(FEED);
  assert.equal(posts.length, 2);
  assert.deepEqual(posts[0], {
    title: 'First post',
    url: 'https://blog.example.com/first/',
    date: '2026-11-27T12:00:00.000Z',
    summary: 'Hello & welcome',
    tags: ['k8s', 'sre'],
  });
  assert.equal(posts[1].title, 'Second & last');
  assert.equal(parseFeed(FEED, 1).length, 1);
  assert.deepEqual(parseFeed('not xml'), []);
});

test('decodeEntities handles numeric and named entities', () => {
  assert.equal(decodeEntities('&#x2014; &#8212; &quot;x&quot; &unknown;'), '— — "x" &unknown;');
});

test('certification validity', () => {
  const v = parseValidity('October 2026 - October 2029');
  assert.deepEqual(v, { from: '2026-10', until: '2029-10' });
  assert.equal(parseValidity('whenever'), null);
  assert.equal(remaining(v!, new Date('2026-10-01T00:00:00Z')), 1);
  assert.equal(remaining(v!, new Date('2030-01-01T00:00:00Z')), 0);
  const half = remaining(v!, new Date('2028-04-01T00:00:00Z'));
  assert.ok(half > 0.49 && half < 0.51, String(half));
  assert.equal(shortMonth('2029-10'), 'Oct 2029');
});

test('experience ranges and durations', () => {
  assert.deepEqual(parseRange('11/2025 -- Ongoing'), { start: '2025-11', end: null });
  assert.deepEqual(parseRange('02/2023 -- 09/2025'), { start: '2023-02', end: '2025-09' });
  assert.equal(monthsBetween('2023-02', '2025-09'), 32);
  assert.equal(duration(32), '2 yrs 8 mos');
  assert.equal(duration(1), '1 mo');
});
