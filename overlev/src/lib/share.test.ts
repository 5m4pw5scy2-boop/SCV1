import { describe, expect, it } from 'vitest';
import { computeOutcome } from './damage';
import { shareGrid, shareText } from './share';

describe('delning', () => {
  const outcomes = [
    computeOutcome(100, 100), // spot on
    computeOutcome(150, 100), // 6
    computeOutcome(300, 100), // 17
    computeOutcome(1000, 100), // 35
    computeOutcome(null, 100), // tiden tog slut, 35
  ];

  it('ger 🟩 🟨 🟥 efter skadan och 💀 där livet tog slut', () => {
    expect(shareGrid(outcomes, true)).toBe('🟩🟩🟨🟥💀');
    expect(shareGrid(outcomes, false)).toBe('🟩🟩🟨🟥🟥');
  });

  it('bygger texten som ska kopieras', () => {
    const text = shareText({ gameNumber: 34, survived: 4, outcomes, died: true, betterThan: 73 });
    expect(text).toBe('Överlev #34 – jag klarade 4 frågor ❤️\n🟩🟩🟨🟥💀\nBättre än 73 % · overlev.se');
  });

  it('skriver "fråga" i singular', () => {
    expect(shareText({ gameNumber: 1, survived: 1, outcomes: outcomes.slice(0, 2), died: true, betterThan: 5 })).toContain(
      'klarade 1 fråga ❤️',
    );
  });
});
