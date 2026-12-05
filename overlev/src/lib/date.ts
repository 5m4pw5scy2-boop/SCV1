/** Datumhantering i Europe/Stockholm. Datum representeras som 'ÅÅÅÅ-MM-DD'. */
export const TIMEZONE = 'Europe/Stockholm';

const dateFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Dagens datum i Stockholm. */
export function stockholmDate(now: Date = new Date()): string {
  const parts = dateFmt.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

function toUtcMs(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const ms = toUtcMs(date);
  return new Date(ms).toISOString().slice(0, 10) === date;
}

export function addDays(date: string, days: number): string {
  return new Date(toUtcMs(date) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Antal dagar från a till b (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((toUtcMs(b) - toUtcMs(a)) / 86_400_000);
}

/** Millisekunder till nästa midnatt i Stockholm (tar hänsyn till sommartid). */
export function msUntilNextDay(now: Date = new Date()): number {
  const today = stockholmDate(now);
  const tomorrow = addDays(today, 1);
  const base = toUtcMs(tomorrow);
  // Stockholm ligger UTC+1 (vintertid) eller UTC+2 (sommartid).
  for (const offsetHours of [1, 2]) {
    const t = base - offsetHours * 3_600_000;
    if (stockholmDate(new Date(t)) === tomorrow && stockholmDate(new Date(t - 1)) === today) {
      return Math.max(0, t - now.getTime());
    }
  }
  return Math.max(0, base - 3_600_000 - now.getTime());
}

const longFmt = new Intl.DateTimeFormat('sv-SE', { day: 'numeric', month: 'long', timeZone: 'UTC' });

/** '2026-12-03' -> '3 december' */
export function formatDateLong(date: string): string {
  return longFmt.format(new Date(toUtcMs(date)));
}
