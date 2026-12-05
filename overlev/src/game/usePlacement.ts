import { useEffect, useMemo, useState } from 'react';
import { CONFIG } from '../config';
import { simulateDistribution } from '../lib/simulate';
import { betterThanPercent, mean, total } from '../lib/stats';
import { fetchDistribution, supabaseEnabled } from '../lib/supabase';
import type { Question } from '../lib/types';

export interface Placement {
  counts: number[];
  simulated: boolean;
  /** Antal riktiga resultat idag (0 om Supabase saknas). */
  realCount: number;
  betterThan: number;
  expected: number;
  loading: boolean;
}

/**
 * Fördelningen för dagens resultat. Riktiga data från Supabase används när det
 * finns minst `minRiktigaResultat` resultat, annars den simulerade fördelningen.
 * `ready` styr när riktiga data hämtas (efter att det egna resultatet skickats).
 */
export function usePlacement(date: string, questions: readonly Question[], score: number, ready: boolean): Placement {
  const simulatedCounts = useMemo(() => simulateDistribution(questions, date), [questions, date]);
  const [real, setReal] = useState<number[] | null>(null);
  const [loading, setLoading] = useState(supabaseEnabled);

  useEffect(() => {
    if (!supabaseEnabled || !ready) return;
    let cancelled = false;
    setLoading(true);
    fetchDistribution(date, questions.length).then((counts) => {
      if (!cancelled) {
        setReal(counts);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [date, questions.length, ready]);

  const realCount = real ? total(real) : 0;
  const useReal = real !== null && realCount >= CONFIG.minRiktigaResultat;
  const counts = useReal ? real : simulatedCounts;

  return {
    counts,
    simulated: !useReal,
    realCount,
    betterThan: betterThanPercent(counts, score),
    expected: Math.round(mean(counts)),
    loading: loading && supabaseEnabled,
  };
}
