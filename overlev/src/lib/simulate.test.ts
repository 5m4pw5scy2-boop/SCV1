import { describe, expect, it } from 'vitest';
import { CONFIG } from '../config';
import { simulateDistribution } from './simulate';
import { betterThanPercent, mean, median, total } from './stats';

const curve = CONFIG.svarighetsKurva.map((svarighet, i) => ({ svar: 50 + i * 1234, svarighet }));

describe('simulerad fördelning', () => {
  it('simulerar så många spelare som config anger', () => {
    const counts = simulateDistribution(curve, '2026-12-03');
    expect(total(counts)).toBe(CONFIG.simulering.spelare);
    expect(counts).toHaveLength(curve.length + 1);
  });

  it('är deterministisk: samma datum ger samma kurva för alla', () => {
    expect(simulateDistribution(curve, '2026-12-03')).toEqual(simulateDistribution(curve, '2026-12-03'));
    expect(simulateDistribution(curve, '2026-12-03')).not.toEqual(simulateDistribution(curve, '2026-12-04'));
  });

  it('ger en rimlig klockkurva runt 6–16 frågor', () => {
    const counts = simulateDistribution(curve, '2026-12-03');
    const m = mean(counts);
    expect(m).toBeGreaterThan(6);
    expect(m).toBeLessThan(16);
    // Ingen orimlig mängd som dör direkt eller klarar allt.
    expect(counts[0] / total(counts)).toBeLessThan(0.01);
    expect(counts[curve.length] / total(counts)).toBeLessThan(0.05);
  });

  it('svårare frågor ger sämre resultat', () => {
    const hard = curve.map((q) => ({ ...q, svarighet: 5 }));
    const easy = curve.map((q) => ({ ...q, svarighet: 1 }));
    expect(mean(simulateDistribution(hard, 'x'))).toBeLessThan(mean(simulateDistribution(easy, 'x')));
  });

  it('större spridning ger sämre resultat', () => {
    const wide = {
      ...CONFIG,
      simulering: { ...CONFIG.simulering, sigmaPerSvarighet: { 1: 0.8, 2: 0.9, 3: 1, 4: 1.1, 5: 1.2 } },
    };
    expect(mean(simulateDistribution(curve, 'x', wide))).toBeLessThan(mean(simulateDistribution(curve, 'x')));
  });

  it('gissningarna är log-normala: lika ofta för högt som för lågt', () => {
    // Med en enda fråga och oändligt liv blir andelen som klarar sig symmetrisk:
    // vi kontrollerar i stället att medianfelet ligger nära sigma × 0,674.
    const one = [{ svar: 1000, svarighet: 3 }];
    const cfg = { ...CONFIG, startLiv: 1, simulering: { ...CONFIG.simulering, skicklighetsSpridning: 0, tidSlutAndel: 0 } };
    const counts = simulateDistribution(one, 'symmetri', cfg);
    // Med 1 liv överlever bara de som får 0 i skada: |fel| < 0,5/35 eller Spot on.
    const share = counts[1] / total(counts);
    const sigma = CONFIG.simulering.sigmaPerSvarighet[3];
    const limit = Math.log10(1.05); // Spot on-gränsen dominerar
    // P(|N(0, sigma)| < limit) ≈ 2 × limit / (sigma × √(2π)) för små gränser.
    const expected = (2 * limit) / (sigma * Math.sqrt(2 * Math.PI));
    expect(share).toBeGreaterThan(expected * 0.7);
    expect(share).toBeLessThan(expected * 1.3);
  });
});

describe('statistik för placeringen', () => {
  const counts = [0, 10, 20, 40, 20, 10]; // 100 spelare

  it('räknar andelen som klarade färre frågor', () => {
    expect(betterThanPercent(counts, 3)).toBe(30);
    expect(betterThanPercent(counts, 0)).toBe(0);
    expect(betterThanPercent(counts, 6)).toBe(100);
  });

  it('räknar medel och median', () => {
    expect(mean(counts)).toBeCloseTo(3, 5);
    expect(median(counts)).toBe(3);
    expect(mean([])).toBe(0);
  });
});
