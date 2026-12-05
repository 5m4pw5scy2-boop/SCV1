/**
 * Läser och skriver frågebanken (src/data/questions.json) och den låsta
 * historiken (src/data/historik.json). Används av `npm run bank` och av
 * granskningssidan /admin (via admin-api.ts, bara i utvecklingsläge).
 *
 * Viktigt: dagens frågor räknas fram ur banken. Innan banken ändras låses
 * därför historiken fram till och med i morgon, så att en ändring bara
 * påverkar dagar som ingen har spelat än.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONFIG } from '../src/config';
import { approvedQuestions, forecastBank, lockHistory } from '../src/lib/daily';
import { addDays, isValidDate, stockholmDate } from '../src/lib/date';
import { KATEGORIER, type History, type Question, type Status } from '../src/lib/types';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const BANK_FILE = join(root, 'src/data/questions.json');
export const HISTORY_FILE = join(root, 'src/data/historik.json');

export function readBank(): Question[] {
  return JSON.parse(readFileSync(BANK_FILE, 'utf8')) as Question[];
}

export function readHistory(): History {
  return JSON.parse(readFileSync(HISTORY_FILE, 'utf8')) as History;
}

/** Sista dagen som låses innan banken ändras: i morgon, som marginal för publiceringen. */
export function lockUntil(now = new Date()): string {
  return addDays(stockholmDate(now), 1);
}

/** Låser historiken med den nuvarande banken och sparar sedan den nya banken. */
export function writeBank(next: Question[], now = new Date()): void {
  const current = readBank();
  const history = lockHistory(lockUntil(now), current, readHistory(), CONFIG);
  writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2) + '\n');
  writeFileSync(BANK_FILE, JSON.stringify(next, null, 2) + '\n');
}

/** Låser historiken utan att ändra banken (bra att köra före en publicering). */
export function lockOnly(now = new Date()): History {
  const history = lockHistory(lockUntil(now), readBank(), readHistory(), CONFIG);
  writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2) + '\n');
  return history;
}

// ------------------------------------------------------------------ Validering

export interface Problems {
  fel: string[];
  varningar: string[];
}

const STATUSES: Status[] = ['godkänd', 'väntar'];

function words(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length;
}

/** Talet skrivet som det kan stå i en fråga: 1500, 1 500, 1,5. */
function numberForms(n: number): string[] {
  const plain = String(n);
  const grouped = Math.round(n).toLocaleString('sv-SE').replace(/\s/g, ' ');
  return [plain, plain.replace('.', ','), grouped, grouped.replace(/ /g, ' ')];
}

/** Kontrollerar en fråga mot reglerna. `others` är resten av banken (för dubbletter). */
export function validate(q: Question, others: readonly Question[] = []): Problems {
  const fel: string[] = [];
  const varningar: string[] = [];

  if (!/^q\d{4,}$/.test(q.id ?? '')) fel.push('id ska se ut som q0123');
  if (others.some((o) => o.id === q.id)) fel.push(`id ${q.id} finns redan`);

  const fraga = (q.fraga ?? '').trim();
  if (!fraga) fel.push('frågan saknas');
  else {
    if (words(fraga) > 15) fel.push(`frågan har ${words(fraga)} ord (max 15)`);
    if (!fraga.endsWith('?')) fel.push('frågan ska sluta med frågetecken');
    const norm = fraga.toLowerCase();
    if (others.some((o) => o.fraga.trim().toLowerCase() === norm)) fel.push('samma fråga finns redan');
  }

  if (typeof q.svar !== 'number' || !Number.isFinite(q.svar) || q.svar <= 0) fel.push('svaret ska vara ett tal större än 0');
  if (!q.enhet?.trim()) fel.push('enhet saknas');
  if (!Number.isInteger(q.svarighet) || q.svarighet < 1 || q.svarighet > 5) fel.push('svårighet ska vara 1–5');
  if (!(KATEGORIER as readonly string[]).includes(q.kategori)) fel.push(`okänd kategori "${q.kategori}"`);
  try {
    const u = new URL(q.kalla);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') fel.push('källan ska vara en webbadress');
  } catch {
    fel.push('källan ska vara en webbadress');
  }
  if (!q.faktaText?.trim()) fel.push('faktatext saknas');
  if (!isValidDate(q.kontrollerad ?? '')) fel.push('kontrollerad ska vara ett datum (ÅÅÅÅ-MM-DD)');
  if (!STATUSES.includes(q.status)) fel.push('status ska vara "godkänd" eller "väntar"');

  if (typeof q.svar === 'number' && q.svar > 0) {
    if (/^10*$/.test(String(q.svar)) && q.svar >= 10) varningar.push('svaret är ett jämnt tiotal (10, 100, 1 000 …) och kan vara lätt att gissa');
    if (fraga && numberForms(q.svar).some((f) => new RegExp(`(^|[^\\d])${f.replace(/[.,]/g, '\\$&')}([^\\d]|$)`).test(fraga))) {
      varningar.push('frågan innehåller svaret');
    }
  }
  if ((q.faktaText ?? '').length > 220) varningar.push('faktatexten är lång (över 220 tecken)');
  return { fel, varningar };
}

export function validateAll(bank: readonly Question[]): Map<string, Problems> {
  const out = new Map<string, Problems>();
  bank.forEach((q, i) => {
    const p = validate(q, [...bank.slice(0, i), ...bank.slice(i + 1)]);
    if (p.fel.length || p.varningar.length) out.set(q.id, p);
  });
  return out;
}

// ------------------------------------------------------------------ Ändringar

export function nextId(bank: readonly Question[]): string {
  const max = bank.reduce((m, q) => Math.max(m, Number(q.id.slice(1)) || 0), 0);
  return `q${String(max + 1).padStart(4, '0')}`;
}

export type NewQuestion = Omit<Question, 'id' | 'status' | 'kontrollerad'> & Partial<Pick<Question, 'kontrollerad'>>;

/** Lägger till nya frågor med status "väntar". Returnerar de tillagda eller felen. */
export function addPending(
  incoming: NewQuestion[],
  now = new Date(),
): { added: Question[]; errors: { fraga: string; fel: string[] }[] } {
  const bank = readBank();
  const added: Question[] = [];
  const errors: { fraga: string; fel: string[] }[] = [];
  for (const raw of incoming) {
    const q: Question = {
      id: nextId([...bank, ...added]),
      fraga: String(raw.fraga ?? '').trim(),
      svar: Number(raw.svar),
      enhet: String(raw.enhet ?? '').trim(),
      svarighet: Number(raw.svarighet),
      kategori: String(raw.kategori ?? '').trim(),
      kalla: String(raw.kalla ?? '').trim(),
      faktaText: String(raw.faktaText ?? '').trim(),
      kontrollerad: raw.kontrollerad ?? stockholmDate(now),
      status: 'väntar',
    };
    const p = validate(q, [...bank, ...added]);
    if (p.fel.length) errors.push({ fraga: q.fraga, fel: p.fel });
    else added.push(q);
  }
  if (added.length) writeBank([...bank, ...added], now);
  return { added, errors };
}

/** Godkänner frågor. `ids` = "alla" godkänner alla som väntar, utom de i `except`. */
export function approve(ids: string[] | 'alla', except: string[] = [], now = new Date()): string[] {
  const bank = readBank();
  const approved: string[] = [];
  const next = bank.map((q) => {
    const chosen = ids === 'alla' ? q.status === 'väntar' : ids.includes(q.id);
    if (!chosen || except.includes(q.id) || q.status === 'godkänd') return q;
    const p = validate(q, bank.filter((o) => o.id !== q.id));
    if (p.fel.length) return q;
    approved.push(q.id);
    return { ...q, status: 'godkänd' as const };
  });
  if (approved.length) writeBank(next, now);
  return approved;
}

export function removeQuestions(ids: string[], now = new Date()): string[] {
  const bank = readBank();
  const removed = bank.filter((q) => ids.includes(q.id)).map((q) => q.id);
  if (removed.length) writeBank(bank.filter((q) => !ids.includes(q.id)), now);
  return removed;
}

export function updateQuestion(id: string, changes: Partial<Question>, now = new Date()): Problems & { question?: Question } {
  const bank = readBank();
  const i = bank.findIndex((q) => q.id === id);
  if (i === -1) return { fel: [`${id} finns inte`], varningar: [] };
  const { id: _ignored, ...rest } = changes;
  const q: Question = { ...bank[i], ...rest };
  const p = validate(q, bank.filter((o) => o.id !== id));
  if (p.fel.length) return p;
  const next = [...bank];
  next[i] = q;
  writeBank(next, now);
  return { ...p, question: q };
}

// ------------------------------------------------------------------ Prognos

export interface BankStatus {
  idag: string;
  godkanda: number;
  vantar: number;
  perSvarighet: Record<number, { godkanda: number; vantar: number; perDag: number }>;
  perKategori: Record<string, { godkanda: number; vantar: number }>;
  /** Dagar från i dag som banken räcker utan att någon fråga upprepas inom ingenUpprepningDagar. */
  dagarUtanUpprepning: number;
  forstaUpprepning: string | null;
  /** Samma sak om alla väntande frågor godkänns. */
  dagarOmAllaGodkanns: number;
  /** Antal godkända frågor som behövs för att regeln om upprepning ska hålla helt. */
  behovForFullRegel: number;
}

export function bankStatus(bank = readBank(), history = readHistory(), now = new Date()): BankStatus {
  const idag = stockholmDate(now);
  const perSvarighet: BankStatus['perSvarighet'] = {};
  for (let s = 1; s <= 5; s++) {
    perSvarighet[s] = { godkanda: 0, vantar: 0, perDag: CONFIG.svarighetsKurva.filter((x) => x === s).length };
  }
  const perKategori: BankStatus['perKategori'] = {};
  for (const k of KATEGORIER) perKategori[k] = { godkanda: 0, vantar: 0 };
  for (const q of bank) {
    const key = q.status === 'godkänd' ? 'godkanda' : 'vantar';
    if (perSvarighet[q.svarighet]) perSvarighet[q.svarighet][key]++;
    (perKategori[q.kategori] ??= { godkanda: 0, vantar: 0 })[key]++;
  }
  const now1 = forecastBank(idag, bank, history, CONFIG, 400);
  const allApproved = bank.map((q) => ({ ...q, status: 'godkänd' as const }));
  const now2 = forecastBank(idag, allApproved, history, CONFIG, 400);
  return {
    idag,
    godkanda: approvedQuestions(bank).length,
    vantar: bank.filter((q) => q.status === 'väntar').length,
    perSvarighet,
    perKategori,
    dagarUtanUpprepning: now1.daysCovered,
    forstaUpprepning: now1.firstRepeatDate,
    dagarOmAllaGodkanns: now2.daysCovered,
    behovForFullRegel: CONFIG.fragorPerDag * (CONFIG.ingenUpprepningDagar + 1),
  };
}
