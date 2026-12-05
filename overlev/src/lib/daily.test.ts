import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { buildSchedule, forecastBank, gameNumber, getDailyQuestions, lockHistory } from './daily';
import { addDays } from './date';
import { makeBank } from './testBank';

const START = CONFIG.forstaSpeldag;
const ids = (qs: { id: string }[]) => qs.map((q) => q.id);

describe('dagligt urval', () => {
  const bank = makeBank(120);

  it('samma datum ger samma frågor', () => {
    const date = addDays(START, 5);
    const a = getDailyQuestions(date, bank);
    const b = getDailyQuestions(date, bank);
    expect(ids(a)).toEqual(ids(b));
    expect(a).toHaveLength(CONFIG.fragorPerDag);
  });

  it('ordningen i frågefilen spelar ingen roll', () => {
    const date = addDays(START, 3);
    const shuffled = [...bank].reverse();
    expect(ids(getDailyQuestions(date, shuffled))).toEqual(ids(getDailyQuestions(date, bank)));
  });

  it('olika datum ger olika frågor', () => {
    const a = ids(getDailyQuestions(START, bank));
    const b = ids(getDailyQuestions(addDays(START, 1), bank));
    expect(a).not.toEqual(b);
    expect(a.filter((id) => b.includes(id))).toHaveLength(0);
  });

  it('har inga dubbletter inom en dag', () => {
    const qs = getDailyQuestions(addDays(START, 10), bank);
    expect(new Set(ids(qs)).size).toBe(qs.length);
  });

  it('följer svårighetskurvan: börjar lätt och blir svårare', () => {
    const qs = getDailyQuestions(addDays(START, 2), bank);
    expect(qs.map((q) => q.svarighet)).toEqual([...CONFIG.svarighetsKurva]);
  });

  it('väljer bara frågor med status "godkänd"', () => {
    const mixed = [...makeBank(40, 'g'), ...makeBank(40, 'v', 'väntar')];
    const qs = getDailyQuestions(START, mixed);
    expect(qs.every((q) => q.status === 'godkänd')).toBe(true);
    expect(qs).toHaveLength(CONFIG.fragorPerDag);
  });

  it('undviker två frågor i rad från samma kategori när det går', () => {
    const qs = getDailyQuestions(addDays(START, 4), bank);
    const sameInRow = qs.filter((q, i) => i > 0 && q.kategori === qs[i - 1].kategori).length;
    expect(sameInRow).toBe(0);
  });

  it('upprepar ingen fråga inom 60 dagar när banken räcker', () => {
    const big = makeBank(Math.ceil((CONFIG.fragorPerDag * (CONFIG.ingenUpprepningDagar + 1)) / 5) + 10);
    const days = CONFIG.ingenUpprepningDagar + 15;
    const { days: schedule } = buildSchedule(addDays(START, days), big);
    const lastSeen = new Map<string, number>();
    let i = 0;
    for (const [, picks] of schedule) {
      for (const p of picks) {
        const prev = lastSeen.get(p.id);
        if (prev !== undefined) expect(i - prev).toBeGreaterThan(CONFIG.ingenUpprepningDagar);
        lastSeen.set(p.id, i);
        expect(p.repeat).toBe(false);
      }
      i++;
    }
  });

  it('återanvänder de äldsta frågorna när banken inte räcker', () => {
    const small = makeBank(10); // 50 frågor, räcker till en dag
    const day1 = getDailyQuestions(START, small);
    const day2 = getDailyQuestions(addDays(START, 1), small);
    expect(day2).toHaveLength(CONFIG.fragorPerDag);
    // De 10 som inte visades dag 1 ska komma med dag 2.
    const unused = ids(small).filter((id) => !ids(day1).includes(id));
    for (const id of unused) expect(ids(day2)).toContain(id);
  });

  it('ger färre frågor om banken är mindre än en dag', () => {
    const tiny = makeBank(2);
    expect(getDailyQuestions(START, tiny)).toHaveLength(10);
  });
});

describe('låst historik', () => {
  const bank = makeBank(100);

  it('en låst dag ändras inte när nya frågor läggs till', () => {
    const today = addDays(START, 6);
    const history = lockHistory(today, bank, {});
    const before = ids(getDailyQuestions(today, bank, history));
    const bigger = [...bank, ...makeBank(60, 'ny')];
    expect(ids(getDailyQuestions(today, bigger, history))).toEqual(before);
    // Utan lås hade dagen kunnat ändras.
    expect(ids(getDailyQuestions(addDays(today, 1), bigger, history))).toHaveLength(CONFIG.fragorPerDag);
  });

  it('räknar vidare från historiken med 60-dagarsregeln', () => {
    const today = addDays(START, 3);
    const history = lockHistory(today, bank, {});
    const locked = new Set(Object.values(history).flat());
    const tomorrow = getDailyQuestions(addDays(today, 1), bank, history);
    expect(tomorrow.some((q) => locked.has(q.id))).toBe(false);
  });

  it('ersätter en låst fråga som tagits bort', () => {
    const today = addDays(START, 2);
    const history = lockHistory(today, bank, {});
    const removed = history[today][0];
    const without = bank.filter((q) => q.id !== removed);
    const qs = getDailyQuestions(today, without, history);
    expect(qs).toHaveLength(CONFIG.fragorPerDag);
    expect(ids(qs)).not.toContain(removed);
  });

  it('rensar dagar som är äldre än historikDagar', () => {
    const cfg = { ...CONFIG, historikDagar: 5 };
    const history = lockHistory(addDays(START, 20), bank, {}, cfg);
    expect(Object.keys(history)).toHaveLength(5);
  });
});

describe('prognos för banken', () => {
  it('räknar hur många dagar banken räcker', () => {
    const bank = makeBank(60); // 300 frågor
    const f = forecastBank(START, bank);
    expect(f.approvedCount).toBe(300);
    expect(f.daysCovered).toBe(Math.floor(300 / CONFIG.fragorPerDag));
    expect(f.firstRepeatDate).toBe(addDays(START, f.daysCovered));
  });
});

describe('spelnummer', () => {
  it('första speldagen är #1', () => {
    expect(gameNumber(START)).toBe(1);
    expect(gameNumber(addDays(START, 33))).toBe(34);
  });
});
