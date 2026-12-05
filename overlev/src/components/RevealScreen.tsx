import { animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { severity } from '../lib/damage';
import { describeRatio, formatNumber, numberInWords } from '../lib/parse';
import type { AnswerRecord } from '../lib/storage';
import type { Question } from '../lib/types';
import { SEV_COLOR } from './tone';

interface Props {
  question: Question;
  record: AnswerRecord;
  isLast: boolean;
  onNext: () => void;
}

function hostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

/** Räknar upp till talet, med lika många decimaler som talet har. */
function useCountUp(target: number, delay: number): number {
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? target : 0);
  useEffect(() => {
    if (reduce) {
      setValue(target);
      return;
    }
    const decimals = (String(target).split('.')[1] ?? '').length;
    const controls = animate(0, target, {
      duration: 0.9,
      delay,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Number(v.toFixed(decimals))),
    });
    return () => controls.stop();
  }, [target, delay, reduce]);
  return value;
}

/** Storleksordningar åt varje håll som får plats på skalan. */
const RANGE = 2;
const TICKS = [
  { at: -2, label: '÷100' },
  { at: -1, label: '÷10' },
  { at: 0, label: 'rätt' },
  { at: 1, label: '×10' },
  { at: 2, label: '×100' },
];
const pos = (log: number) => 50 + (Math.max(-RANGE, Math.min(RANGE, log)) / RANGE) * 44;

/**
 * Hur långt ifrån gissningen var, på en logaritmisk skala: rätt svar i mitten
 * och en storleksordning (tio gånger fel) per streck.
 */
function DistanceMeter({ ratio, color }: { ratio: number | null; color: string }) {
  const reduce = useReducedMotion();
  const log = ratio && ratio > 0 ? Math.log10(ratio) : null;
  const target = log === null ? 50 : pos(log);
  const beyond = log !== null && Math.abs(log) > RANGE;
  const left = Math.min(50, target);
  const spring = reduce ? { duration: 0 } : { type: 'spring' as const, stiffness: 120, damping: 16, delay: 0.25 };

  return (
    <div aria-hidden="true" className="relative mx-auto h-[4.2rem] w-full select-none">
      {/* Skalan */}
      <div className="absolute inset-x-[4%] top-7 h-px bg-white/15" />
      {TICKS.map((t) => (
        <div key={t.at} className="absolute top-0 -translate-x-1/2 text-center" style={{ left: `${pos(t.at)}%` }}>
          <div className={`mx-auto mt-[1.45rem] w-px ${t.at === 0 ? 'h-3 bg-transparent' : 'h-2.5 bg-white/25'}`} />
          <p className={`mt-2.5 text-[0.7rem] ${t.at === 0 ? 'font-semibold text-star' : 'text-dim'}`}>{t.label}</p>
        </div>
      ))}

      {/* Rätt svar: en stjärna i mitten. */}
      <svg viewBox="0 0 20 20" className="absolute top-[1.05rem] left-1/2 h-5 w-5 -translate-x-1/2 drop-shadow-[0_0_6px_rgb(238_242_255_/_0.9)]">
        <path d="M10 0 12 8 20 10 12 12 10 20 8 12 0 10 8 8z" fill="#eef2ff" />
      </svg>

      {log !== null && (
        <>
          {/* Sträckan mellan rätt svar och gissningen. */}
          <motion.div
            className="absolute top-[1.68rem] h-[3px] rounded-full"
            style={{ background: color, boxShadow: `0 0 10px ${color}`, opacity: 0.85 }}
            initial={{ left: '50%', width: '0%' }}
            animate={{ left: `${left}%`, width: `${Math.abs(target - 50)}%` }}
            transition={spring}
          />
          <motion.div
            className="absolute top-[1.2rem] -translate-x-1/2"
            initial={{ left: '50%', opacity: 0 }}
            animate={{ left: `${target}%`, opacity: 1 }}
            transition={spring}
          >
            <div
              className="h-4 w-4 rounded-full border-2 border-black"
              style={{ background: color, boxShadow: `0 0 0 3px color-mix(in srgb, ${color} 25%, transparent), 0 0 16px ${color}` }}
            />
            <p className="absolute -top-[1.15rem] left-1/2 -translate-x-1/2 text-[0.7rem] font-semibold whitespace-nowrap" style={{ color }}>
              {beyond ? (log! < 0 ? '‹ du' : 'du ›') : 'du'}
            </p>
          </motion.div>
        </>
      )}
    </div>
  );
}

/** Röd blixt över hela skärmen vid en stor smäll. */
function Flash() {
  return createPortal(
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50"
      style={{ background: 'radial-gradient(circle at 50% 30%, rgb(255 90 90 / 0.35), rgb(255 90 90 / 0.12) 45%, transparent 75%)' }}
      initial={{ opacity: 0 }}
      animate={{ opacity: [0, 1, 0] }}
      transition={{ duration: 0.75, times: [0, 0.15, 1], delay: 0.1 }}
    />,
    document.body,
  );
}

/** Gnistor som skjuts ut från siffran vid Spot on. */
function Burst() {
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 + (i % 2) * 0.2;
    const r = 70 + (i % 3) * 22;
    return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.7, c: i % 3 === 0 ? 'var(--color-accent)' : 'var(--color-good)' };
  });
  return (
    <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2">
      {sparks.map((s, i) => (
        <motion.span
          key={i}
          className="absolute -mt-1 -ml-1 h-2 w-2 rounded-full"
          style={{ background: s.c, boxShadow: `0 0 8px ${s.c}` }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: s.x, y: s.y, opacity: 0, scale: 0.3 }}
          transition={{ duration: 0.9, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </span>
  );
}

export function RevealScreen({ question, record, isLast, onNext }: Props) {
  const reduce = useReducedMotion();
  const { outcome, guess } = record;
  const dead = record.livesAfter <= 0;
  const ratio = describeRatio(outcome.ratio);
  const words = numberInWords(question.svar);
  const sev = severity(outcome);
  const color = outcome.kind === 'timeout' ? 'var(--color-hurt)' : SEV_COLOR[sev];
  const shown = useCountUp(question.svar, 0.15);

  let verdict: string;
  let delta: string;
  if (outcome.kind === 'spot-on') {
    verdict = 'Spot on!';
    const gained = record.livesAfter - record.livesBefore;
    delta = gained === 0 ? '±0' : `+${gained}`;
  } else if (outcome.kind === 'timeout') {
    verdict = 'Tiden tog slut';
    delta = `−${outcome.damage}`;
  } else {
    verdict = ratio ? `${ratio.factor} ${ratio.direction}` : 'Fel';
    delta = `−${outcome.damage}`;
  }
  const bigHit = !reduce && (dead || outcome.kind === 'timeout' || sev === 'rod');

  return (
    <section aria-live="polite" className="flex flex-col items-center text-center">
      {bigHit && <Flash />}

      <motion.p
        className="text-xl leading-tight font-semibold"
        style={{ color }}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {verdict}
      </motion.p>
      <div className="relative mt-1">
        {outcome.kind === 'spot-on' && !reduce && <Burst />}
        <motion.p
          className="num-wide relative text-[4.6rem] leading-none"
          style={{ color, textShadow: `0 0 36px ${color}` }}
          aria-label={`${delta} liv`}
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 15, delay: 0.08 }}
        >
          {delta}
        </motion.p>
      </div>

      <div className="mt-6 w-full">
        <DistanceMeter ratio={outcome.ratio} color={color} />
      </div>

      <div className="mt-5 w-full">
        <p className="text-sm font-medium text-dim">Rätt svar</p>
        <p className="num-wide mt-1 text-[2.5rem] leading-[1.05] break-words">
          <span aria-hidden="true">{formatNumber(shown)}</span>
          <span className="sr-only">{formatNumber(question.svar)}</span>{' '}
          <span className="text-[1.4rem] text-dim">{question.enhet}</span>
        </p>
        {words && (
          <p className="mt-1 text-sm text-dim">
            {words} {question.enhet}
          </p>
        )}
        <p className="mt-3 text-dim">
          Din gissning:{' '}
          <span className="num-wide text-star">{guess === null ? 'inget svar' : `${formatNumber(guess)} ${question.enhet}`}</span>
        </p>
      </div>

      <motion.div
        className="panel mt-6 w-full rounded-2xl border-l-2 border-l-accent px-4 py-4 text-left"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45, duration: 0.4 }}
      >
        <p className="leading-relaxed">{question.faktaText}</p>
        <p className="mt-2 text-sm text-dim">
          Källa:{' '}
          <a
            href={question.kalla}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
          >
            {hostname(question.kalla)}
          </a>
        </p>
      </motion.div>

      <button
        type="button"
        onClick={onNext}
        autoFocus
        className={`mt-6 w-full rounded-2xl py-4 text-xl font-bold transition-transform active:scale-[0.98] ${
          dead ? 'bg-star text-black' : 'glow-accent bg-accent text-white'
        }`}
      >
        {dead ? 'Se hur det gick' : isLast ? 'Se resultatet' : 'Nästa fråga'}
      </button>
    </section>
  );
}
