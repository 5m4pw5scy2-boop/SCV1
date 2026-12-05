import type { Question } from './types';

const KAT = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Syntetisk frågebank för tester: `perLevel` frågor per svårighetsgrad. */
export function makeBank(perLevel: number, prefix = 'q', status: Question['status'] = 'godkänd'): Question[] {
  const out: Question[] = [];
  let n = 0;
  for (let level = 1; level <= 5; level++) {
    for (let i = 0; i < perLevel; i++) {
      n++;
      out.push({
        id: `${prefix}${String(n).padStart(5, '0')}`,
        fraga: `Fråga ${n}?`,
        svar: 10 + n,
        enhet: 'st',
        svarighet: level,
        kategori: KAT[n % KAT.length],
        kalla: 'https://example.com',
        faktaText: '',
        kontrollerad: '2026-12-01',
        status,
      });
    }
  }
  return out;
}
