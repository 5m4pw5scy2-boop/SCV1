import { useState } from 'react';
import { CONFIG } from '../config';
import { usePlacement } from '../game/usePlacement';
import { survivedCount } from '../game/useGame';
import { severity } from '../lib/damage';
import { describeRatio, formatNumber } from '../lib/parse';
import { copyToClipboard, shareText } from '../lib/share';
import type { GameState } from '../lib/storage';
import type { Question } from '../lib/types';
import { Countdown } from './Countdown';
import { Histogram } from './Histogram';

interface Props {
  state: GameState;
  questions: readonly Question[];
  gameNumber: number;
  /** true när resultatet har skickats (eller försökts skickas) till Supabase. */
  resultSent: boolean;
  onNewDay: () => void;
}

const DOT = { gron: 'bg-forest', gul: 'bg-open', rod: 'bg-danger' } as const;

export function EndScreen({ state, questions, gameNumber, resultSent, onNewDay }: Props) {
  const survived = survivedCount(state);
  const died = state.lives <= 0;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const placement = usePlacement(state.date, questions, survived, resultSent);
  const [copied, setCopied] = useState<'ja' | 'nej' | null>(null);

  const text = shareText({
    gameNumber,
    survived,
    outcomes: state.answers.map((a) => a.outcome),
    died,
    betterThan: placement.betterThan,
  });

  const share = async () => {
    setCopied((await copyToClipboard(text)) ? 'ja' : 'nej');
  };

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl leading-tight font-bold">
          {died ? 'Du överlevde' : `Du klarade hela banan med ${state.lives} liv kvar och överlevde`}
        </h2>
        <p className="num-wide mt-1 text-[5.5rem] leading-none">{survived}</p>
        <p className="text-2xl font-bold">{survived === 1 ? 'fråga' : 'frågor'}</p>
      </section>

      <section aria-labelledby="placering" className="space-y-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="placering" className="text-lg font-bold">
            Så gick det för alla idag
          </h3>
          {placement.simulated && (
            <span className="shrink-0 rounded-full border-2 border-contour px-2.5 py-0.5 text-xs font-bold text-contour">
              Simulerad
            </span>
          )}
        </div>
        <p className="text-lg leading-snug">
          Du klarade dig bättre än <strong className="num-wide">{placement.betterThan} %</strong> av{' '}
          {placement.simulated ? 'de simulerade spelarna' : 'spelarna'}. Förväntat resultat:{' '}
          <strong className="num-wide">{placement.expected}</strong> {placement.expected === 1 ? 'fråga' : 'frågor'}.
        </p>
        <Histogram counts={placement.counts} score={survived} simulated={placement.simulated} />
        <p className="text-sm leading-relaxed text-ink-soft">
          {placement.simulated
            ? placement.realCount > 0
              ? `Bara ${placement.realCount} har spelat idag, så kurvan är en simulering av ${formatNumber(CONFIG.simulering.spelare)} spelare med dagens frågor. Den riktiga kurvan visas när minst ${CONFIG.minRiktigaResultat} har spelat.`
              : `Kurvan är en simulering av ${formatNumber(CONFIG.simulering.spelare)} spelare med dagens frågor. Den riktiga kurvan visas när minst ${CONFIG.minRiktigaResultat} har spelat.`
            : `Baserat på ${formatNumber(placement.realCount)} spelare idag.`}
        </p>
      </section>

      <section aria-labelledby="dela" className="space-y-3">
        <h3 id="dela" className="sr-only">
          Dela
        </h3>
        <pre className="rounded-2xl bg-open-soft px-4 py-3 font-sans text-[0.95rem] leading-relaxed break-words whitespace-pre-wrap select-all">
          {text}
        </pre>
        <button
          type="button"
          onClick={share}
          className="w-full rounded-2xl bg-course py-4 text-xl font-bold text-paper active:translate-y-px"
        >
          Dela
        </button>
        <p className="min-h-6 text-center" role="status">
          {copied === 'ja' && 'Kopierat. Klistra in där du vill dela.'}
          {copied === 'nej' && 'Det gick inte att kopiera. Markera texten ovan och kopiera den själv.'}
        </p>
        <Countdown date={state.date} onNewDay={onNewDay} />
      </section>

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
