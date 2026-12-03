import { motion, useReducedMotion } from 'framer-motion';
import { severity } from '../lib/damage';
import { describeRatio, formatNumber, numberInWords } from '../lib/parse';
import type { AnswerRecord } from '../lib/storage';
import type { Question } from '../lib/types';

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

export function RevealScreen({ question, record, isLast, onNext }: Props) {
  const reduce = useReducedMotion();
  const { outcome, guess } = record;
  const dead = record.livesAfter <= 0;
  const ratio = describeRatio(outcome.ratio);
  const words = numberInWords(question.svar);

  let verdict: string;
  let delta: string;
  let tone: string;
  if (outcome.kind === 'spot-on') {
    verdict = 'Spot on!';
    delta = `+${record.livesAfter - record.livesBefore}`;
    tone = 'text-forest';
  } else if (outcome.kind === 'timeout') {
    verdict = 'Tiden tog slut';
    delta = `−${outcome.damage}`;
    tone = 'text-danger';
  } else {
    verdict = ratio ? `${ratio.factor} ${ratio.direction}` : 'Fel';
    delta = `−${outcome.damage}`;
    tone = { gron: 'text-forest', gul: 'text-open-deep', rod: 'text-danger' }[severity(outcome)];
  }

  return (
    <section aria-live="polite" className="space-y-6">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex items-end justify-between gap-4"
      >
        <p className="text-2xl leading-tight font-bold">{verdict}</p>
        <p className={`num-wide text-[2.6rem] leading-none ${tone}`} aria-label={`${delta} liv`}>
          {outcome.kind === 'spot-on' && delta === '+0' ? '±0' : delta}
        </p>
      </motion.div>

      <div className="border-t-[2.5px] border-ink pt-4">
        <p className="text-sm font-semibold text-contour">Rätt svar</p>
        <p className="num-wide mt-1 text-[2.4rem] leading-[1.05] break-words">
          {formatNumber(question.svar)} <span className="text-2xl">{question.enhet}</span>
        </p>
        {words && <p className="mt-1 text-ink-soft">{words} {question.enhet}</p>}
        <p className="mt-3 text-ink-soft">
          Din gissning:{' '}
          <span className="num-wide text-ink">
            {guess === null ? 'inget svar' : `${formatNumber(guess)} ${question.enhet}`}
          </span>
        </p>
      </div>

      <div className="rounded-2xl bg-open-soft px-4 py-4">
        <p className="leading-relaxed">{question.faktaText}</p>
        <p className="mt-2 text-sm">
          Källa:{' '}
          <a
            href={question.kalla}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-course underline decoration-2 underline-offset-2"
          >
            {hostname(question.kalla)}
          </a>
        </p>
      </div>

      <button
        type="button"
        onClick={onNext}
        autoFocus
        className={`w-full rounded-2xl py-4 text-xl font-bold text-paper active:translate-y-px ${dead ? 'bg-ink' : 'bg-course'}`}
      >
        {dead ? 'Se hur det gick' : isLast ? 'Se resultatet' : 'Nästa fråga'}
      </button>
    </section>
  );
}
