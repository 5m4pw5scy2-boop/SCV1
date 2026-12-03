import { CONFIG } from '../config';
import { severity } from '../lib/damage';
import { describeRatio, formatNumber } from '../lib/parse';
import type { GameState } from '../lib/storage';
import type { Question } from '../lib/types';
import { survivedCount } from '../game/useGame';
import { Countdown } from './Countdown';

interface Props {
  state: GameState;
  questions: readonly Question[];
  gameNumber: number;
  onNewDay: () => void;
}

const DOT = { gron: 'bg-forest', gul: 'bg-open', rod: 'bg-danger' } as const;

export function EndScreen({ state, questions, gameNumber, onNewDay }: Props) {
  const survived = survivedCount(state);
  const died = state.lives <= 0;
  const byId = new Map(questions.map((q) => [q.id, q]));

  return (
    <div className="space-y-8">
      <section>
        <p className="font-semibold text-contour">Bana {gameNumber}</p>
        <h2 className="mt-1 text-2xl leading-tight font-bold">
          {died ? 'Du överlevde' : `Du klarade hela banan med ${state.lives} liv kvar och överlevde`}
        </h2>
        <p className="num-wide mt-1 text-[5.5rem] leading-none">{survived}</p>
        <p className="text-2xl font-bold">{survived === 1 ? 'fråga' : 'frågor'}</p>
      </section>

      <Countdown date={state.date} onNewDay={onNewDay} />

      <section>
        <h3 className="text-lg font-bold">Dina svar</h3>
        <ol className="mt-2">
          {state.answers.map((a, i) => {
            const q = byId.get(a.questionId);
            if (!q) return null;
            const r = describeRatio(a.outcome.ratio);
            return (
              <li key={a.questionId} className="flex gap-3 border-t border-contour-soft py-3">
                <span className={`mt-1.5 h-3 w-3 shrink-0 rounded-full ${DOT[severity(a.outcome)]}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug">
                    <span className="text-ink-soft">{i + 1}.</span> {q.fraga}
                  </p>
                  <p className="mt-0.5 text-sm text-ink-soft">
                    Rätt: <span className="font-semibold text-ink">{formatNumber(q.svar)} {q.enhet}</span>
                    {'. '}Du: {a.guess === null ? 'inget svar' : `${formatNumber(a.guess)} ${q.enhet}`}
                    {a.outcome.kind === 'spot-on' ? ', spot on' : r ? `, ${r.factor} ${r.direction}` : ''}
                  </p>
                </div>
                <span className={`num-wide shrink-0 ${a.outcome.heal ? 'text-forest' : 'text-danger'}`}>
                  {a.outcome.heal ? `+${a.livesAfter - a.livesBefore}` : `−${a.outcome.damage}`}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-sm text-ink-soft">
          Banan hade {questions.length} frågor. Du får spela igen i morgon, {CONFIG.fragorPerDag} nya frågor.
        </p>
      </section>
    </div>
  );
}
