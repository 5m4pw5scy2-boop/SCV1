/**
 * Sifferparsning och formatering på svenska.
 * Tusentalsavgränsare är hårt mellanslag (U+00A0), decimaltecken är komma.
 */
export const GROUP_SEP = ' ';

/** Det största tal som går att skriva in (för att undvika orimliga värden). */
export const MAX_INPUT = 1e15;

const WORD_MULTIPLIERS: [RegExp, number][] = [
  [/(miljarder|miljard|mdr|md|bn)$/, 1e9],
  [/(miljoner|miljon|milj|mn)$/, 1e6],
  [/(tusen|k)$/, 1e3],
];

/**
 * Tolkar det spelaren skrev. Klarar mellanslag och punkter som
 * tusentalsavgränsare, komma eller punkt som decimaltecken samt ord som
 * "3 miljoner" och "2,5k". Returnerar null om det inte går att tolka.
 *
 * Regler för komma och punkt:
 *  - Både komma och punkt: det som står sist är decimaltecknet.
 *  - Samma tecken flera gånger ("1.234.567", "1,234,567"): tusentalsavgränsare.
 *  - Ett tecken följt av exakt tre siffror ("1,500", "2.000"): tusentalsavgränsare.
 *  - Annars ("1,5", "3.25"): decimaltecken.
 */
export function parseNumber(input: string): number | null {
  let s = input.trim().toLowerCase().replace(/[\s   ']/g, '');
  if (s === '') return null;

  let negative = false;
  if (s.startsWith('-') || s.startsWith('−')) {
    negative = true;
    s = s.slice(1);
  }

  let multiplier = 1;
  for (const [re, mult] of WORD_MULTIPLIERS) {
    if (re.test(s)) {
      s = s.replace(re, '');
      multiplier = mult;
      break;
    }
  }
  if (s === '' || !/^[\d.,]+$/.test(s)) return null;

  const commas = (s.match(/,/g) ?? []).length;
  const dots = (s.match(/\./g) ?? []).length;
  let normalized: string;

  if (commas > 0 && dots > 0) {
    const decimalSep = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    const groupSep = decimalSep === ',' ? '.' : ',';
    if ((s.match(new RegExp(`\\${decimalSep}`, 'g')) ?? []).length > 1) return null;
    normalized = s.split(groupSep).join('').replace(decimalSep, '.');
  } else if (commas + dots > 0) {
    const sep = commas > 0 ? ',' : '.';
    const parts = s.split(sep);
    const looksGrouped =
      parts.length > 2 ||
      (parts.length === 2 && parts[1].length === 3 && parts[0].length >= 1 && parts[0].length <= 3 && multiplier === 1);
    if (parts.length > 2 && !parts.slice(1).every((p) => p.length === 3)) return null;
    normalized = looksGrouped ? parts.join('') : parts.join('.');
  } else {
    normalized = s;
  }

  if (!/^\d*\.?\d*$/.test(normalized) || normalized === '.' || normalized === '') return null;
  const value = Number(normalized) * multiplier;
  if (!Number.isFinite(value)) return null;
  return negative ? -value : value;
}

/**
 * Formaterar det spelaren skriver medan hen skriver: bara siffror och ett
 * decimalkomma, med tusentalsavgränsare i heltalsdelen.
 */
export function formatTyping(raw: string): string {
  let s = raw.replace(/[^\d,.]/g, '').replace(/\./g, ',');
  const firstComma = s.indexOf(',');
  if (firstComma !== -1) {
    s = s.slice(0, firstComma + 1) + s.slice(firstComma + 1).replace(/,/g, '');
  }
  let [intPart, decPart] = s.split(',');
  intPart = intPart.replace(/^0+(?=\d)/, '');
  if (intPart.length > 16) intPart = intPart.slice(0, 16);
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, GROUP_SEP);
  if (decPart === undefined) return grouped;
  return `${grouped === '' ? '0' : grouped},${decPart.slice(0, 3)}`;
}

/** Antal siffror (och decimalkomman) före position `pos` i strängen. */
export function significantBefore(text: string, pos: number): number {
  return text.slice(0, pos).replace(/[^\d,]/g, '').length;
}

/** Position i `text` efter `count` siffror/komman (används för att behålla markören). */
export function positionAfterSignificant(text: string, count: number): number {
  if (count <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (/[\d,]/.test(text[i])) seen++;
    if (seen === count) return i + 1;
  }
  return text.length;
}

/** Snabbknapparna: multiplicerar det som står i fältet. Tomt fält ger multiplikatorn själv. */
export function applyMultiplier(current: number | null, multiplier: number): number {
  const base = current === null || current === 0 ? 1 : Math.abs(current);
  return Math.min(MAX_INPUT, base * multiplier);
}

/** Tal till sträng för inmatningsfältet (samma format som formatTyping). */
export function numberToInput(n: number): string {
  const rounded = Math.round(n * 1000) / 1000;
  const [i, d] = String(rounded >= 1e21 ? Math.round(rounded) : rounded).split('.');
  return formatTyping(d ? `${i},${d}` : i);
}

const svInt = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 });
const svDec = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 2 });
const svOne = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 });

/** Formaterar ett tal för visning: "384 400", "1,5", "4 600 000 000". */
export function formatNumber(n: number): string {
  const s = Math.abs(n) >= 100 || Number.isInteger(n) ? svInt.format(n) : svDec.format(n);
  return s.replace(/[   ]/g, GROUP_SEP).replace('−', '-');
}

/** Stora tal i ord: 4 600 000 000 -> "4,6 miljarder". Null under en miljon. */
export function numberInWords(n: number): string | null {
  const abs = Math.abs(n);
  const units: [number, string, string][] = [
    [1e12, 'biljon', 'biljoner'],
    [1e9, 'miljard', 'miljarder'],
    [1e6, 'miljon', 'miljoner'],
  ];
  for (const [size, one, many] of units) {
    if (abs >= size) {
      const v = Math.round((n / size) * 10) / 10;
      return `${svOne.format(v)} ${v === 1 ? one : many}`;
    }
  }
  return null;
}

/** Hur många gånger fel: "2,3× för lågt". Null vid Spot on eller saknad gissning. */
export function describeRatio(ratio: number | null): { factor: string; direction: 'för lågt' | 'för högt' } | null {
  if (ratio === null || !Number.isFinite(ratio) || ratio <= 0) return null;
  const factor = ratio >= 1 ? ratio : 1 / ratio;
  let text: string;
  if (factor < 10) text = svOne.format(Math.round(factor * 10) / 10);
  else if (factor < 1000) text = formatNumber(Math.round(factor));
  else text = `över ${formatNumber(1000)}`;
  return { factor: `${text}×`, direction: ratio >= 1 ? 'för högt' : 'för lågt' };
}
