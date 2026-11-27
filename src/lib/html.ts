// HTML helpers used by the build-time renderer. Every piece of text that comes
// from data (resume.json, the blog feed) goes through esc(), every link through safeUrl().

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c] ?? c);
}

/** Only https:, mailto: and same-site links are rendered; anything else becomes "#". */
export function safeUrl(value: unknown): string {
  const url = String(value ?? '').trim();
  if (/^https:\/\/[^\s"'<>]+$/i.test(url)) return url;
  if (/^mailto:[^\s"'<>]+$/i.test(url)) return url;
  if (/^(\/|#)[^\s"'<>]*$/.test(url)) return url;
  return '#';
}

/** Attributes for a link that leaves the site. */
export function ext(url: string): string {
  return `href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer"`;
}

/** "Cloud & DevOps" -> "cloud-devops" */
export function slug(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function hostOf(url: string): string {
  try {
    return new URL(url).host.replace(/^www\./, '');
  } catch {
    return url;
  }
}
