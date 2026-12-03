import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { applyOutcome, computeOutcome, severity } from './damage';

describe('skadeformeln', () => {
  it('räknar skada på hur många gånger fel, inte på skillnaden', () => {
    // 2× för högt och 2× för lågt ger samma skada, oavsett talens storlek.
    const expected = Math.round(CONFIG.skadeFaktor * Math.log10(2));
    expect(computeOutcome(200, 100).damage).toBe(expected);
    expect(computeOutcome(50, 100).damage).toBe(expected);
    expect(computeOutcome(2e9, 1e9).damage).toBe(expected);
    expect(computeOutcome(3, 6).damage).toBe(expected);
  });

  it('följer skada = min(40, round(35 × fel))', () => {
    expect(computeOutcome(1000, 100).damage).toBe(35); // 10× fel
    expect(computeOutcome(300, 100).damage).toBe(Math.round(35 * Math.log10(3))); // 17
    expect(computeOutcome(10_000, 100).damage).toBe(40); // 100× fel, taket
    expect(computeOutcome(1, 1e9).damage).toBe(CONFIG.maxSkada);
  });

  it('ger Spot on inom 5 %: ingen skada och +5 liv', () => {
    for (const guess of [95, 96.5, 100, 103, 105]) {
      const o = computeOutcome(guess, 100);
      expect(o.kind).toBe('spot-on');
      expect(o.damage).toBe(0);
      expect(o.heal).toBe(CONFIG.traffBonus);
    }
    expect(computeOutcome(105.5, 100).kind).toBe('miss');
    expect(computeOutcome(94.9, 100).kind).toBe('miss');
  });

  it('låter aldrig livet gå över max', () => {
    const spot = computeOutcome(100, 100);
    expect(applyOutcome(98, spot)).toBe(CONFIG.maxLiv);
    expect(applyOutcome(50, spot)).toBe(55);
  });

  it('ger 35 i skada när tiden tar slut eller svaret är tomt', () => {
    expect(computeOutcome(null, 42).damage).toBe(CONFIG.tidSlutSkada);
    expect(computeOutcome(null, 42).kind).toBe('timeout');
    expect(computeOutcome(NaN, 42).damage).toBe(CONFIG.tidSlutSkada);
  });

  it('behandlar 0 och negativa tal som 1/1000 av rätt svar', () => {
    const thousandth = computeOutcome(0.042, 42);
    expect(computeOutcome(0, 42)).toEqual(thousandth);
    expect(computeOutcome(-5, 42)).toEqual(thousandth);
    expect(computeOutcome(0, 42).damage).toBe(Math.min(CONFIG.maxSkada, 35 * 3));
  });

  it('livet går inte under noll', () => {
    expect(applyOutcome(10, computeOutcome(null, 5))).toBe(0);
  });

  it('kräver att rätt svar är större än noll', () => {
    expect(() => computeOutcome(5, 0)).toThrow();
  });

  it('delar in skadan i grönt, gult och rött', () => {
    expect(severity(computeOutcome(100, 100))).toBe('gron');
    expect(severity(computeOutcome(150, 100))).toBe('gron'); // 6 i skada
    expect(severity(computeOutcome(300, 100))).toBe('gul'); // 17
    expect(severity(computeOutcome(1000, 100))).toBe('rod'); // 35
  });

  it('respekterar en ändrad config', () => {
    const cfg = { ...CONFIG, skadeFaktor: 50, maxSkada: 60 };
    expect(computeOutcome(1000, 100, cfg).damage).toBe(50);
  });
});
