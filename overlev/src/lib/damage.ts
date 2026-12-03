import { CONFIG, type Config } from '../config';

export type OutcomeKind = 'spot-on' | 'miss' | 'timeout';

export interface Outcome {
  kind: OutcomeKind;
  /** Liv som dras av (0 vid Spot on). */
  damage: number;
  /** Liv som läggs till (traffBonus vid Spot on, annars 0). */
  heal: number;
  /** |log10(gissning / rätt svar)|, null om tiden tog slut. */
  error: number | null;
  /** gissning / rätt svar (efter att 0/negativt ersatts), null om tiden tog slut. */
  ratio: number | null;
}

/**
 * Räknar ut skadan för en gissning.
 * @param guess spelarens gissning, eller null om tiden tog slut / tomt svar
 */
export function computeOutcome(guess: number | null, answer: number, cfg: Config = CONFIG): Outcome {
  if (!(answer > 0)) throw new Error(`Rätt svar måste vara större än 0 (fick ${answer})`);

  if (guess === null || Number.isNaN(guess)) {
    return { kind: 'timeout', damage: cfg.tidSlutSkada, heal: 0, error: null, ratio: null };
  }

  const effective = guess <= 0 ? answer * cfg.nollGissningFaktor : guess;
  const ratio = effective / answer;

  // Liten marginal för flyttalsavrundning, så att exakt 5 % räknas som träff.
  if (Math.abs(effective - answer) <= cfg.traffGrans * answer * (1 + 1e-9)) {
    return { kind: 'spot-on', damage: 0, heal: cfg.traffBonus, error: Math.abs(Math.log10(ratio)), ratio };
  }

  const error = Math.abs(Math.log10(ratio));
  const damage = Math.min(cfg.maxSkada, Math.round(cfg.skadeFaktor * error));
  return { kind: 'miss', damage, heal: 0, error, ratio };
}

/** Nytt liv efter ett utfall, begränsat till 0…maxLiv. */
export function applyOutcome(lives: number, outcome: Outcome, cfg: Config = CONFIG): number {
  return Math.max(0, Math.min(cfg.maxLiv, lives - outcome.damage + outcome.heal));
}

export type Severity = 'gron' | 'gul' | 'rod';

/** Används för delningsrutorna och färgerna i sammanfattningen. */
export function severity(outcome: Outcome, cfg: Config = CONFIG): Severity {
  if (outcome.kind === 'spot-on' || outcome.damage <= cfg.delning.gronMax) return 'gron';
  if (outcome.damage <= cfg.delning.gulMax) return 'gul';
  return 'rod';
}
