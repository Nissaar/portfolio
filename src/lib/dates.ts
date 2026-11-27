// Date helpers for resume.json strings such as "October 2026 - October 2029" (certifications)
// and "11/2025 -- Ongoing" (experience).

const MONTHS = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

/** "October 2026" -> "2026-10" (null when it cannot be read). */
export function monthYear(value: string): string | null {
  const m = value.trim().match(/^([a-z]+)\s+(\d{4})$/i);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1].toLowerCase());
  return month < 0 ? null : `${m[2]}-${String(month + 1).padStart(2, '0')}`;
}

export interface Validity {
  from: string; // YYYY-MM
  until: string; // YYYY-MM
}

/** "October 2026 - October 2029" -> { from: "2026-10", until: "2029-10" } */
export function parseValidity(value: string): Validity | null {
  const parts = value.split(/\s+[-–]+\s+/);
  if (parts.length !== 2) return null;
  const from = monthYear(parts[0]);
  const until = monthYear(parts[1]);
  return from && until ? { from, until } : null;
}

/** Share of the validity period still left at `now` (0..1). */
export function remaining(v: Validity, now: Date): number {
  const start = Date.UTC(Number(v.from.slice(0, 4)), Number(v.from.slice(5)) - 1, 1);
  const end = Date.UTC(Number(v.until.slice(0, 4)), Number(v.until.slice(5)) - 1, 1);
  if (end <= start) return 0;
  return Math.min(1, Math.max(0, (end - now.getTime()) / (end - start)));
}

/** "2029-10" -> "Oct 2029" */
export function shortMonth(ym: string): string {
  const month = MONTHS[Number(ym.slice(5)) - 1] ?? '';
  return `${month.slice(0, 1).toUpperCase()}${month.slice(1, 3)} ${ym.slice(0, 4)}`;
}

/** "11/2025 -- Ongoing" -> { start: "2025-11", end: null } */
export function parseRange(value: string): { start: string | null; end: string | null } {
  const [a = '', b = ''] = value.split(/\s+-+\s+/);
  const read = (s: string) => {
    const m = s.trim().match(/^(\d{1,2})\/(\d{4})$/);
    return m ? `${m[2]}-${m[1].padStart(2, '0')}` : null;
  };
  return { start: read(a), end: read(b) };
}

/** Months between two YYYY-MM values, inclusive of the first month. */
export function monthsBetween(start: string, end: string): number {
  const [y1, m1] = start.split('-').map(Number);
  const [y2, m2] = end.split('-').map(Number);
  return (y2 - y1) * 12 + (m2 - m1) + 1;
}

/** 31 -> "2 yrs 7 mos" */
export function duration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts = [];
  if (y) parts.push(`${y} yr${y > 1 ? 's' : ''}`);
  if (m) parts.push(`${m} mo${m > 1 ? 's' : ''}`);
  return parts.join(' ') || '< 1 mo';
}

export function ym(date: Date): string {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}
