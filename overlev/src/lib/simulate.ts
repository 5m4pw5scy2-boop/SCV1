import { CONFIG, type Config } from '../config';
import { applyOutcome, computeOutcome } from './damage';
import { hash32, mulberry32, normal } from './rng';
import type { Question } from './types';

/**
 * Simulerar en "förväntad fördelning" för dagens frågor.
 *
 * Varje simulerad spelare får en skicklighet (log-normal multiplikator på
 * spridningen). Gissningarna är log-normalfördelade runt rätt svar:
 *   gissning = rättSvar × 10^(N(0, sigma[svårighet] × skicklighet))
 * Skadan räknas med samma formel som i spelet.
 *
 * @returns antal spelare per antal överlevda frågor (index 0 … antal frågor)
 */
export function simulateDistribution(
  questions: readonly Pick<Question, 'svar' | 'svarighet'>[],
  seed: string,
  cfg: Config = CONFIG,
): number[] {
  const sim = cfg.simulering;
  const rand = mulberry32(hash32(`sim|${seed}`));
  const counts = new Array<number>(questions.length + 1).fill(0);

  for (let p = 0; p < sim.spelare; p++) {
    const skill = Math.exp(normal(rand) * sim.skicklighetsSpridning);
    let lives = cfg.startLiv;
    let survived = 0;
    for (const q of questions) {
      let guess: number | null;
      if (rand() < sim.tidSlutAndel) {
        guess = null;
      } else {
        const sigma = (sim.sigmaPerSvarighet[q.svarighet] ?? 0.4) * skill;
        guess = q.svar * Math.pow(10, normal(rand) * sigma);
      }
      lives = applyOutcome(lives, computeOutcome(guess, q.svar, cfg), cfg);
      if (lives <= 0) break;
      survived++;
    }
    counts[survived]++;
  }
  return counts;
}
