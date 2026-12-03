/**
 * Kontrollerar att rätt svar faktiskt står på källsidan.
 *
 *   npm run verifiera                      # alla frågor
 *   npm run verifiera -- --status väntar   # bara de som väntar på granskning
 *   npm run verifiera -- --id q0001,q0002  # utvalda frågor
 *   npm run verifiera -- --fil ny.json     # en annan fil med frågor
 *
 * Sidorna hämtas och sparas i node_modules/.cache/overlev-kallor. Talet letas
 * upp i flera format (42195, 42 195, 42,195, 13,8 miljarder, "sex" …).
 * "SAKNAS" betyder inte att svaret är fel, bara att det måste kontrolleras för hand
 * (sidan kan till exempel ange ett intervall eller räkna i en annan enhet).
 *
 * Frågor som har kontrollerats för hand står i scripts/kontrollerat-for-hand.json
 * med ett citat från källan. De räknas som klara så länge svar och källa är
 * oförändrade. Ändras svaret eller källan måste de kontrolleras igen.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Question } from '../src/lib/types';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = join(root, 'node_modules/.cache/overlev-kallor');
const handFile = join(root, 'scripts/kontrollerat-for-hand.json');

interface HandCheck {
  svar: number;
  kalla: string;
  citat: string;
  notering?: string;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

const WORDS: Record<number, string[]> = {
  1: ['one', 'en', 'ett'], 2: ['two', 'två', 'pair', 'par'], 3: ['three', 'tre'], 4: ['four', 'fyra'],
  5: ['five', 'fem'], 6: ['six', 'sex'], 7: ['seven', 'sju'], 8: ['eight', 'åtta'], 9: ['nine', 'nio'],
  10: ['ten', 'tio'], 11: ['eleven', 'elva'], 12: ['twelve', 'tolv'], 13: ['thirteen', 'tretton'],
  14: ['fourteen', 'fjorton'], 15: ['fifteen', 'femton'], 16: ['sixteen', 'sexton'],
  17: ['seventeen', 'sjutton'], 18: ['eighteen', 'arton'], 19: ['nineteen', 'nitton'], 20: ['twenty', 'tjugo'],
};

function trimDecimals(n: number, max: number): string {
  return String(Math.round(n * 10 ** max) / 10 ** max);
}

/** Olika sätt som talet kan vara skrivet på. */
export function candidates(n: number): string[] {
  const out = new Set<string>();
  const addNumber = (s: string) => {
    const [i, d] = s.split('.');
    const grouped = (sep: string) => i.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
    for (const sep of ['', ' ', ',', '.']) {
      const g = grouped(sep);
      if (d === undefined) out.add(g);
      else {
        if (sep !== '.') out.add(`${g}.${d}`);
        if (sep !== ',') out.add(`${g},${d}`);
      }
    }
  };
  addNumber(trimDecimals(n, 3));
  for (const [size, names] of [
    [1e6, ['million', 'miljoner', 'miljon', 'mn', 'm']],
    [1e9, ['billion', 'miljarder', 'miljard', 'bn']],
    [1e12, ['trillion', 'biljoner', 'biljon']],
  ] as [number, string[]][]) {
    if (n >= size) {
      for (const dec of [0, 1, 2]) {
        const v = trimDecimals(n / size, dec);
        for (const s of [v, v.replace('.', ',')]) for (const name of names) out.add(`${s} ${name}`);
      }
    }
  }
  if (Number.isInteger(n) && WORDS[n]) for (const w of WORDS[n]) out.add(w);
  return [...out];
}

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<sup[^>]*class="[^"]*reference[\s\S]*?<\/sup>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;|&#8239;|&thinsp;|&#x202f;/gi, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, c) => String.fromCharCode(Number(c)))
    .replace(/[    ]/g, ' ')
    .replace(/\s+/g, ' ');
}

async function fetchPage(url: string): Promise<string | null> {
  mkdirSync(cacheDir, { recursive: true });
  const file = join(cacheDir, createHash('sha1').update(url).digest('hex') + '.txt');
  if (existsSync(file)) return readFileSync(file, 'utf8');
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'overlev-kallkontroll/1.0', 'Accept-Language': 'sv,en;q=0.8' },
      redirect: 'follow',
    });
    if (!res.ok) return null;
    const text = htmlToText(await res.text());
    writeFileSync(file, text);
    return text;
  } catch {
    return null;
  }
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const STOP = new Set(['många', 'mycket', 'länge', 'vilket', 'enligt', 'meter', 'kilometer', 'procent', 'ungefär']);

/** Ordstammar från frågan, som används för att se om träffen står i rätt sammanhang. */
function keywords(question: string): string[] {
  return question
    .toLowerCase()
    .replace(/[^a-zåäöé\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !STOP.has(w))
    .map((w) => w.slice(0, 5));
}

export interface Match {
  snippet: string;
  /** Antal ord från frågan i närheten av talet. */
  score: number;
}

/** Letar efter talet i texten och returnerar den träff som har flest ord från frågan i närheten. */
export function findInText(text: string, n: number, question = ''): Match | null {
  const keys = keywords(question);
  const lower = text.toLowerCase();
  let best: Match | null = null;
  for (const c of candidates(n)) {
    // Inte en del av ett större tal. Efter talet får det stå decimaler (21 196,18) men
    // inte en tusentalsgrupp (42 i "42,195").
    const re = new RegExp(
      `(?<![\\d.,])${escapeRe(c)}(?!\\d|[.,]\\d{3}(?!\\d))`,
      /[a-zåäö]/i.test(c) ? 'gi' : 'g',
    );
    for (let m = re.exec(text), guard = 0; m && guard < 200; m = re.exec(text), guard++) {
      const from = Math.max(0, m.index - 100);
      const window = lower.slice(from, m.index + c.length + 100);
      const score = keys.filter((k) => window.includes(k)).length;
      if (!best || score > best.score) {
        best = { snippet: text.slice(Math.max(0, m.index - 70), m.index + c.length + 70).trim(), score };
      }
    }
  }
  return best;
}

async function main() {
  const file = resolve(arg('fil') ?? join(root, 'src/data/questions.json'));
  let questions = JSON.parse(readFileSync(file, 'utf8')) as Question[];
  const status = arg('status');
  const ids = arg('id')?.split(',');
  if (status) questions = questions.filter((q) => q.status === status);
  if (ids) questions = questions.filter((q) => ids.includes(q.id));

  let missing = 0;
  const queue = [...questions];
  const results: { q: Question; match: Match | null; fetched: boolean }[] = [];
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      for (let q = queue.shift(); q; q = queue.shift()) {
        const text = await fetchPage(q.kalla);
        results.push({ q, fetched: text !== null, match: text ? findInText(text, q.svar, q.fraga) : null });
      }
    }),
  );
  results.sort((a, b) => (a.q.id < b.q.id ? -1 : 1));
  const hand: Record<string, HandCheck> = existsSync(handFile) ? JSON.parse(readFileSync(handFile, 'utf8')) : {};
  let unsure = 0;
  let byHand = 0;
  for (const { q, match, fetched } of results) {
    const h = hand[q.id];
    if (match && (match.score > 0 || q.svar >= 1000)) {
      if (!process.argv.includes('--tyst')) console.log(`OK      ${q.id}  ${q.svar}  …${match.snippet}…`);
    } else if (h && h.svar === q.svar && h.kalla === q.kalla) {
      byHand++;
      if (!process.argv.includes('--tyst')) console.log(`HAND    ${q.id}  ${q.svar}  …${h.citat}…${h.notering ? `  (${h.notering})` : ''}`);
    } else if (match) {
      unsure++;
      console.log(`OSÄKER  ${q.id}  ${q.svar} ${q.enhet}  ${q.fraga}\n        …${match.snippet}…\n        ${q.kalla}`);
    } else {
      missing++;
      console.log(`${fetched ? 'SAKNAS' : 'EJ NÅD'}  ${q.id}  ${q.svar} ${q.enhet}  ${q.fraga}\n        ${q.kalla}`);
    }
  }
  if (unsure) console.log(`\n${unsure} osäkra: talet finns på sidan men inte nära orden i frågan.`);
  console.log(`${results.length - missing - unsure - byHand} av ${results.length} hittades i rätt sammanhang på källsidan.`);
  if (byHand) console.log(`${byHand} är kontrollerade för hand (scripts/kontrollerat-for-hand.json).`);
  if (missing) console.log(`${missing} saknas eller gick inte att nå.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
