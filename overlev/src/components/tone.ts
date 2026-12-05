import type { Severity } from '../lib/damage';

/** Färg per utfall: nära (mint), en bit ifrån (gul) och långt ifrån (röd). */
export const SEV_COLOR: Record<Severity, string> = {
  gron: 'var(--color-good)',
  gul: 'var(--color-warn)',
  rod: 'var(--color-hurt)',
};

export const SEV_TEXT: Record<Severity, string> = {
  gron: 'text-good',
  gul: 'text-warn',
  rod: 'text-hurt',
};
