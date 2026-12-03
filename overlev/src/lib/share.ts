import { CONFIG, type Config } from '../config';
import { severity, type Outcome } from './damage';

const EMOJI = { gron: '🟩', gul: '🟨', rod: '🟥' } as const;

/** En ruta per besvarad fråga, och 💀 på frågan där livet tog slut. */
export function shareGrid(outcomes: readonly Outcome[], died: boolean, cfg: Config = CONFIG): string {
  return outcomes
    .map((o, i) => (died && i === outcomes.length - 1 ? '💀' : EMOJI[severity(o, cfg)]))
    .join('');
}

export interface ShareInput {
  gameNumber: number;
  survived: number;
  outcomes: readonly Outcome[];
  died: boolean;
  betterThan: number | null;
}

export function shareText(input: ShareInput, cfg: Config = CONFIG): string {
  const fragor = input.survived === 1 ? 'fråga' : 'frågor';
  const lines = [
    `Överlev #${input.gameNumber} – jag klarade ${input.survived} ${fragor} ❤️`,
    shareGrid(input.outcomes, input.died, cfg),
    input.betterThan === null
      ? cfg.delning.sajt
      : `Bättre än ${input.betterThan} % · ${cfg.delning.sajt}`,
  ];
  return lines.join('\n');
}

/** Kopierar text till urklipp, med reserv för äldre webbläsare. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Faller tillbaka nedan.
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
