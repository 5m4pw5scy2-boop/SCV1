import { useCallback, useEffect, useState } from 'react';
import { CONFIG } from '../config';
import { applyOutcome, computeOutcome } from '../lib/damage';
import { loadGame, saveGame, saveResult, type GameState } from '../lib/storage';
import type { Question } from '../lib/types';

export function survivedCount(state: GameState): number {
  return state.answers.filter((a) => a.livesAfter > 0).length;
}

export function isDead(state: GameState): boolean {
  return state.lives <= 0;
}

/** Medelvärdet av |log10(gissning / rätt svar)| för besvarade frågor. */
export function averageError(state: GameState): number | null {
  const errors = state.answers.map((a) => a.outcome.error).filter((e): e is number => e !== null);
  if (errors.length === 0) return null;
  return errors.reduce((a, b) => a + b, 0) / errors.length;
}

/**
 * Spelets tillstånd för en dag. Allt sparas i localStorage efter varje steg,
 * så att en omladdning fortsätter där man var (och klockan fortsätter gå).
 */
export function useGame(date: string, questions: readonly Question[]) {
  const [state, setState] = useState<GameState | null>(() => loadGame(date));

  useEffect(() => {
    setState(loadGame(date));
  }, [date]);

  const update = useCallback((next: GameState) => {
    saveGame(next);
    if (next.phase === 'done') saveResult({ date: next.date, survived: survivedCount(next) });
    setState(next);
  }, []);

  const start = useCallback(() => {
    update({
      date,
      phase: 'question',
      index: 0,
      lives: CONFIG.startLiv,
      answers: [],
      deadline: Date.now() + CONFIG.sekunderPerFraga * 1000,
      submitted: false,
    });
  }, [date, update]);

  const answer = useCallback(
    (guess: number | null) => {
      if (!state || state.phase !== 'question') return;
      const q = questions[state.index];
      if (!q) return;
      const outcome = computeOutcome(guess, q.svar);
      const livesAfter = applyOutcome(state.lives, outcome);
      update({
        ...state,
        phase: 'reveal',
        lives: livesAfter,
        deadline: null,
        answers: [
          ...state.answers,
          { questionId: q.id, guess, outcome, livesBefore: state.lives, livesAfter },
        ],
      });
    },
    [state, questions, update],
  );

  const next = useCallback(() => {
    if (!state || state.phase !== 'reveal') return;
    const finished = state.lives <= 0 || state.index + 1 >= questions.length;
    update(
      finished
        ? { ...state, phase: 'done', deadline: null }
        : {
            ...state,
            phase: 'question',
            index: state.index + 1,
            deadline: Date.now() + CONFIG.sekunderPerFraga * 1000,
          },
    );
  }, [state, questions.length, update]);

  const markSubmitted = useCallback(() => {
    setState((s) => {
      if (!s) return s;
      const nextState = { ...s, submitted: true };
      saveGame(nextState);
      return nextState;
    });
  }, []);

  return { state, start, answer, next, markSubmitted };
}
