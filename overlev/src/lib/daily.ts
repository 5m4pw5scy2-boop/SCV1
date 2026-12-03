import { CONFIG, type Config } from '../config';
import { addDays, daysBetween } from './date';
import { hash32 } from './rng';
import type { History, Question } from './types';

/** Spelnummer, där forstaSpeldag är #1. */
export function gameNumber(date: string, cfg: Config = CONFIG): number {
  return daysBetween(cfg.forstaSpeldag, date) + 1;
}

export interface DayPick {
  id: string;
  /** true om frågan fick väljas trots att den visats de senaste dagarna (banken räckte inte). */
  repeat: boolean;
  /** true om frågan har en annan svårighetsgrad än kurvan önskade. */
  offCurve: boolean;
}

/**
 * Väljer frågorna för en dag.
 *
 * För varje plats i svårighetskurvan väljs, i den här ordningen:
 *  1. en godkänd fråga med rätt svårighetsgrad som inte visats de senaste
 *     `ingenUpprepningDagar` dagarna och har en annan kategori än föregående fråga,
 *  2. samma sak men utan kategorikravet,
 *  3. närmaste svårighetsgrad (±1, ±2 …) som uppfyller 60-dagarsregeln,
 *  4. om banken inte räcker: den fråga som visades för längst sedan.
 * Bland likvärdiga kandidater avgör en hash av (datum, id), så valet är
 * deterministiskt men ser slumpmässigt ut.
 */
export function selectDay(
  date: string,
  approved: readonly Question[],
  lastUsed: ReadonlyMap<string, number>,
  dayIdx: number,
  cfg: Config = CONFIG,
  exclude: ReadonlySet<string> = new Set(),
  slots: readonly number[] = cfg.svarighetsKurva,
): DayPick[] {
  const rank = new Map<string, number>();
  for (const q of approved) rank.set(q.id, hash32(`${date}|${q.id}`));
  const byRank = (a: Question, b: Question) => rank.get(a.id)! - rank.get(b.id)! || (a.id < b.id ? -1 : 1);

  // Frågorna sorterade efter dagens hash, uppdelade per svårighetsgrad.
  const buckets = new Map<number, Question[]>();
  for (const q of [...approved].sort(byRank)) {
    if (!buckets.has(q.svarighet)) buckets.set(q.svarighet, []);
    buckets.get(q.svarighet)!.push(q);
  }

  const used = new Set(exclude);
  const fresh = (q: Question) => {
    const last = lastUsed.get(q.id);
    return last === undefined || dayIdx - last > cfg.ingenUpprepningDagar;
  };

  /** Bästa (lägst hash) oanvända fråga på någon av nivåerna som uppfyller villkoret. */
  const best = (levels: number[], ok: (q: Question) => boolean): Question | undefined => {
    let winner: Question | undefined;
    for (const level of levels) {
      const found = buckets.get(level)?.find((q) => !used.has(q.id) && ok(q));
      if (found && (!winner || byRank(found, winner) < 0)) winner = found;
    }
    return winner;
  };

  const picks: DayPick[] = [];
  let prevCategory: string | null = null;

  for (const target of slots) {
    let chosen: Question | undefined;

    // 1–3: frågor som uppfyller 60-dagarsregeln, närmaste svårighetsgrad först.
    for (let dist = 0; dist <= 4 && !chosen; dist++) {
      const levels = dist === 0 ? [target] : [target - dist, target + dist];
      chosen =
        best(levels, (q) => fresh(q) && q.kategori !== prevCategory) ?? best(levels, fresh);
    }

    // 4: banken räcker inte. Ta den som visades för längst sedan, nära rätt svårighet.
    let repeat = false;
    if (!chosen) {
      const candidates = approved.filter((q) => !used.has(q.id));
      candidates.sort(
        (a, b) =>
          (lastUsed.get(a.id) ?? -Infinity) - (lastUsed.get(b.id) ?? -Infinity) ||
          Math.abs(a.svarighet - target) - Math.abs(b.svarighet - target) ||
          byRank(a, b),
      );
      chosen = candidates[0];
      repeat = chosen !== undefined && !fresh(chosen);
    }

    if (!chosen) break; // Färre godkända frågor än platser i kurvan.
    used.add(chosen.id);
    picks.push({ id: chosen.id, repeat, offCurve: chosen.svarighet !== target });
    prevCategory = chosen.kategori;
  }

  return picks;
}

export function approvedQuestions(bank: readonly Question[]): Question[] {
  return bank.filter((q) => q.status === 'godkänd').sort((a, b) => (a.id < b.id ? -1 : 1));
}

export interface Schedule {
  /** Datum -> valda frågor, från första simulerade dagen till och med måldatumet. */
  days: Map<string, DayPick[]>;
  /** Fråge-id -> dagindex (dagar sedan forstaSpeldag) då frågan senast visades. */
  lastUsed: Map<string, number>;
}

/**
 * Räknar fram urvalet för alla dagar till och med `until`.
 *
 * Låsta dagar (historik.json) används som de är. Dagar efter den sista låsta
 * dagen räknas fram en i taget med 60-dagarsregeln. Därför påverkar en ändring
 * i banken bara dagar efter den senast låsta dagen.
 */
export function buildSchedule(
  until: string,
  bank: readonly Question[],
  history: History = {},
  cfg: Config = CONFIG,
): Schedule {
  const approved = approvedQuestions(bank);
  const byId = new Map(bank.map((q) => [q.id, q]));
  const lastUsed = new Map<string, number>();
  const days = new Map<string, DayPick[]>();

  const locked = Object.keys(history).sort();
  for (const date of locked) {
    const idx = daysBetween(cfg.forstaSpeldag, date);
    for (const id of history[date]) {
      if (byId.has(id)) lastUsed.set(id, Math.max(lastUsed.get(id) ?? -Infinity, idx));
    }
  }

  const lastLocked = locked.at(-1);
  let date = lastLocked ? addDays(lastLocked, 1) : cfg.forstaSpeldag;
  // Datum före första speldagen (t.ex. i tester) räknas fram direkt.
  if (daysBetween(date, until) < 0 && !history[until]) date = until;

  for (; daysBetween(date, until) >= 0; date = addDays(date, 1)) {
    const idx = daysBetween(cfg.forstaSpeldag, date);
    const picks = selectDay(date, approved, lastUsed, idx, cfg);
    for (const p of picks) lastUsed.set(p.id, idx);
    days.set(date, picks);
  }
  return { days, lastUsed };
}

/**
 * Dagens frågor i spelordning. Samma datum och samma bank ger alltid samma lista.
 */
export function getDailyQuestions(
  date: string,
  bank: readonly Question[],
  history: History = {},
  cfg: Config = CONFIG,
): Question[] {
  const byId = new Map(bank.map((q) => [q.id, q]));
  const isApproved = (id: string) => byId.get(id)?.status === 'godkänd';

  const locked = history[date];
  if (locked) {
    const kept = locked.filter(isApproved);
    if (kept.length >= Math.min(cfg.fragorPerDag, approvedQuestions(bank).length)) {
      return kept.slice(0, cfg.fragorPerDag).map((id) => byId.get(id)!);
    }
    // En låst fråga har tagits bort eller avgodkänts: fyll på med nya val.
    const { lastUsed } = buildSchedule(addDays(date, -1), bank, history, cfg);
    const idx = daysBetween(cfg.forstaSpeldag, date);
    const extra = selectDay(date, approvedQuestions(bank), lastUsed, idx, cfg, new Set(kept));
    const ids = [...kept, ...extra.map((p) => p.id)].slice(0, cfg.fragorPerDag);
    return ids.map((id) => byId.get(id)!).sort((a, b) => a.svarighet - b.svarighet);
  }

  const { days } = buildSchedule(date, bank, history, cfg);
  return (days.get(date) ?? []).map((p) => byId.get(p.id)!);
}

/**
 * Lägger till dagarna fram till och med `until` i den låsta historiken och tar
 * bort dagar som är äldre än `historikDagar`. Returnerar en ny historik.
 */
export function lockHistory(
  until: string,
  bank: readonly Question[],
  history: History,
  cfg: Config = CONFIG,
): History {
  const { days } = buildSchedule(until, bank, history, cfg);
  const next: History = { ...history };
  for (const [date, picks] of days) {
    if (daysBetween(date, until) >= 0 && daysBetween(cfg.forstaSpeldag, date) >= 0) {
      next[date] = picks.map((p) => p.id);
    }
  }
  const cutoff = addDays(until, -cfg.historikDagar);
  const pruned: History = {};
  for (const date of Object.keys(next).sort()) {
    if (date > cutoff) pruned[date] = next[date];
  }
  return pruned;
}

export interface BankForecast {
  /** Antal dagar framåt (från och med `from`) där alla frågor uppfyller 60-dagarsregeln. */
  daysCovered: number;
  /** Första dagen då en fråga måste upprepas inom 60 dagar, eller null. */
  firstRepeatDate: string | null;
  /** Antal godkända frågor per svårighetsgrad. */
  perDifficulty: Record<number, number>;
  approvedCount: number;
}

/** Hur många dagar räcker banken med full lista och 60-dagarsregeln? */
export function forecastBank(
  from: string,
  bank: readonly Question[],
  history: History = {},
  cfg: Config = CONFIG,
  horizon = 400,
): BankForecast {
  const approved = approvedQuestions(bank);
  const perDifficulty: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const q of approved) perDifficulty[q.svarighet] = (perDifficulty[q.svarighet] ?? 0) + 1;

  const end = addDays(from, horizon);
  const { days } = buildSchedule(end, bank, history, cfg);
  let daysCovered = 0;
  let firstRepeatDate: string | null = null;
  for (let date = from; daysBetween(date, end) >= 0; date = addDays(date, 1)) {
    const picks = history[date] ? null : days.get(date);
    if (picks && (picks.length < cfg.fragorPerDag || picks.some((p) => p.repeat))) {
      firstRepeatDate = date;
      break;
    }
    daysCovered++;
  }
  return { daysCovered, firstRepeatDate, perDifficulty, approvedCount: approved.length };
}
