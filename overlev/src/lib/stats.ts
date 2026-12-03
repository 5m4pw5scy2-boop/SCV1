/** Hjälpfunktioner för fördelningar: counts[n] = antal spelare som överlevde n frågor. */

export function total(counts: readonly number[]): number {
  return counts.reduce((a, b) => a + b, 0);
}

/** Andel (0–100, avrundat) av spelarna som klarade färre frågor än `score`. */
export function betterThanPercent(counts: readonly number[], score: number): number {
  const n = total(counts);
  if (n === 0) return 0;
  let below = 0;
  for (let i = 0; i < Math.min(score, counts.length); i++) below += counts[i];
  return Math.round((below / n) * 100);
}

/** Medelvärdet av antal överlevda frågor. */
export function mean(counts: readonly number[]): number {
  const n = total(counts);
  if (n === 0) return 0;
  return counts.reduce((sum, c, i) => sum + c * i, 0) / n;
}

/** Medianen av antal överlevda frågor. */
export function median(counts: readonly number[]): number {
  const n = total(counts);
  if (n === 0) return 0;
  let acc = 0;
  for (let i = 0; i < counts.length; i++) {
    acc += counts[i];
    if (acc >= n / 2) return i;
  }
  return counts.length - 1;
}
