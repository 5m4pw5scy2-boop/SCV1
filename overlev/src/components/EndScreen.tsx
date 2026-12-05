import { animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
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
import { SEV_COLOR } from './tone';

interface Props {
  state: GameState;
  questions: readonly Question[];
  gameNumber: number;
  /** true när resultatet har skickats (eller försökts skickas) till Supabase. */
  resultSent: boolean;
  onNewDay: () => void;
  onHome: () => void;
}

function useCount(target: number): number {
  const reduce = useReducedMotion();
  const [v, setV] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setV(target);
      return;
    }
    const c = animate(0, target, { duration: 1.2, delay: 0.25, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [target, reduce]);
  return v;
}

export function EndScreen({ state, questions, gameNumber, resultSent, onNewDay, onHome }: Props) {
  const survived = survivedCount(state);
  const died = state.lives <= 0;
  const byId = new Map(questions.map((q) => [q.id, q]));
  const placement = usePlacement(state.date, questions, survived, resultSent);
  const [copied, setCopied] = useState<'ja' | 'nej' | null>(null);
  const shown = useCount(survived);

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
    <div className="space-y-9">
      <section className="text-center">
        <h2 className="text-xl leading-snug font-semibold text-balance">
          {died ? 'Du överlevde' : `Du klarade hela omgången med ${state.lives} liv kvar och överlevde`}
        </h2>
        <p className="num-wide mt-1 text-[7rem] leading-none [text-shadow:0_0_50px_rgb(79_140_255_/_0.45)]">
          <span aria-hidden="true">{shown}</span>
          <span className="sr-only">{survived}</span>
        </p>
        <p className="text-xl font-semibold text-dim">{survived === 1 ? 'fråga' : 'frågor'}</p>

        <ol className="mx-auto mt-5 flex max-w-[18rem] flex-wrap justify-center gap-1.5" aria-label="Dina svar i ordning">
          {state.answers.map((a, i) => {
            const dead = died && i === state.answers.length - 1;
            const color = dead ? 'var(--color-hurt)' : SEV_COLOR[severity(a.outcome)];
            return (
              <motion.li
                key={a.questionId}
                className="h-2.5 w-2.5 rounded-full"
                style={dead ? { boxShadow: `0 0 0 1.5px ${color}` } : { background: color, boxShadow: `0 0 8px ${color}` }}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + i * 0.03, type: 'spring', stiffness: 500, damping: 20 }}
              />
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="placering" className="panel space-y-3 rounded-3xl px-4 pt-4 pb-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 id="placering" className="text-lg font-semibold">
            Så gick det för alla idag
          </h3>
          {placement.simulated && (
            <span className="shrink-0 rounded-full border border-white/20 px-2.5 py-0.5 text-xs font-semibold text-dim">
              Simulerad
            </span>
          )}
        </div>
        <p className="leading-snug text-dim">
          Du klarade dig bättre än <strong className="num-wide text-star">{placement.betterThan} %</strong> av{' '}
          {placement.simulated ? 'de simulerade spelarna' : 'spelarna'}. Förväntat resultat:{' '}
          <strong className="num-wide text-star">{placement.expected}</strong> {placement.expected === 1 ? 'fråga' : 'frågor'}.
        </p>
        <Histogram counts={placement.counts} score={survived} simulated={placement.simulated} />
        <p className="text-sm leading-relaxed text-dim">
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
        <pre className="panel rounded-2xl px-4 py-3 text-center font-sans text-[0.95rem] leading-relaxed break-words whitespace-pre-wrap select-all">
          {text}
        </pre>
        <button
          type="button"
          onClick={share}
          className="glow-accent w-full rounded-2xl bg-accent py-4 text-xl font-bold text-white transition-transform active:scale-[0.98]"
        >
          {copied === 'ja' ? 'Kopierat' : 'Dela resultatet'}
        </button>
        <p className="min-h-6 text-center text-sm text-dim" role="status">
          {copied === 'ja' && 'Klistra in där du vill dela.'}
          {copied === 'nej' && 'Det gick inte att kopiera. Markera texten ovan och kopiera den själv.'}
        </p>
        <Countdown date={state.date} onNewDay={onNewDay} />
        <button
          type="button"
          onClick={onHome}
          className="w-full rounded-2xl border border-white/15 py-3.5 text-lg font-semibold text-star transition-[transform,background-color] hover:bg-white/[0.05] active:scale-[0.98]"
        >
          Till startsidan
        </button>
      </section>

      <section>
        <h3 className="text-lg font-semibold">Dina svar</h3>
        <ol className="mt-2">
          {state.answers.map((a, i) => {
            const q = byId.get(a.questionId);
            if (!q) return null;
            const r = describeRatio(a.outcome.ratio);
            const color = SEV_COLOR[severity(a.outcome)];
            return (
              <li key={a.questionId} className="flex gap-3 border-t border-white/[0.07] py-3">
                <span
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ background: color, boxShadow: `0 0 8px ${color}` }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug">
                    <span className="text-dim">{i + 1}.</span> {q.fraga}
                  </p>
                  <p className="mt-0.5 text-sm text-dim">
                    Rätt: <span className="font-semibold text-star">{formatNumber(q.svar)} {q.enhet}</span>
                    {'. '}Du: {a.guess === null ? 'inget svar' : `${formatNumber(a.guess)} ${q.enhet}`}
                    {a.outcome.kind === 'spot-on' ? ', spot on' : r ? `, ${r.factor} ${r.direction}` : ''}
                  </p>
                </div>
                <span className={`num-wide shrink-0 ${a.outcome.heal ? 'text-good' : 'text-hurt'}`}>
                  {a.outcome.heal ? `+${a.livesAfter - a.livesBefore}` : `−${a.outcome.damage}`}
                </span>
              </li>
            );
          })}
        </ol>
        <p className="mt-3 text-sm text-dim">
          Omgången hade {questions.length} frågor. Du får spela igen i morgon, {CONFIG.fragorPerDag} nya frågor.
        </p>
      </section>
    </div>
  );
}
