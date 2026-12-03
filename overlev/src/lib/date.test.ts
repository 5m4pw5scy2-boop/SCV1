import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, isValidDate, msUntilNextDay, stockholmDate } from './date';

describe('datum i Europe/Stockholm', () => {
  it('byter dag vid midnatt svensk tid, inte UTC', () => {
    // 23:30 UTC den 3 december = 00:30 den 4 december i Stockholm (vintertid).
    expect(stockholmDate(new Date('2026-12-03T23:30:00Z'))).toBe('2026-12-04');
    expect(stockholmDate(new Date('2026-12-03T22:59:00Z'))).toBe('2026-12-03');
    // Sommartid (UTC+2).
    expect(stockholmDate(new Date('2026-07-01T22:30:00Z'))).toBe('2026-07-02');
  });

  it('räknar tid till nästa midnatt', () => {
    expect(msUntilNextDay(new Date('2026-12-03T22:00:00Z'))).toBe(3_600_000);
    expect(msUntilNextDay(new Date('2026-07-01T21:00:00Z'))).toBe(3_600_000);
  });

  it('klarar dagar med sommartidsomställning', () => {
    // Natten till 29 mars 2026 ställs klockan fram. Midnatt 29 mars = 23:00 UTC 28 mars.
    expect(msUntilNextDay(new Date('2026-03-28T22:00:00Z'))).toBe(3_600_000);
    // Dagen 29 mars har 23 timmar: midnatt till 30 mars = 22:00 UTC 29 mars.
    expect(msUntilNextDay(new Date('2026-03-28T23:00:00Z'))).toBe(23 * 3_600_000);
  });

  it('adderar och jämför datum', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(daysBetween('2026-12-03', '2027-01-05')).toBe(33);
    expect(isValidDate('2026-02-30')).toBe(false);
    expect(isValidDate('2026-12-03')).toBe(true);
  });
});
