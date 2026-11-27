// A small RSS 2.0 reader for the Ghost feed. It runs both at build time (Node) and in the
// browser, so it uses no DOM and no dependencies. Output is plain text: callers must still
// escape it (build) or use textContent (browser).

export interface Post {
  title: string;
  url: string;
  date: string; // ISO 8601
  summary: string;
  tags: string[];
}

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === '#') {
      const n = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : match;
    }
    return NAMED[code.toLowerCase()] ?? match;
  });
}

function text(raw: string | undefined): string {
  if (!raw) return '';
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  const value = cdata ? cdata[1] : decodeEntities(raw);
  // Strip any markup and collapse whitespace: we only ever want plain text.
  return decodeEntities(value.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function tag(item: string, name: string): string | undefined {
  const m = item.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : undefined;
}

export function parseFeed(xml: string, limit = 6): Post[] {
  const posts: Post[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const item = m[1];
    const title = text(tag(item, 'title'));
    const url = text(tag(item, 'link'));
    const published = new Date(text(tag(item, 'pubDate')));
    if (!title || !/^https:\/\//i.test(url) || Number.isNaN(published.getTime())) continue;
    const tags = [...item.matchAll(/<category>([\s\S]*?)<\/category>/gi)].map((c) => text(c[1])).filter(Boolean);
    let summary = text(tag(item, 'description'));
    if (summary.length > 220) summary = `${summary.slice(0, 217).replace(/\s+\S*$/, '')}…`;
    posts.push({ title, url, date: published.toISOString(), summary, tags: tags.slice(0, 3) });
    if (posts.length >= limit) break;
  }
  return posts;
}
