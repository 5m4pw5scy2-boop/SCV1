import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';
import { parseNumber } from '../lib/parse';
import type { Question } from '../lib/types';
import { NumberInput, type NumberInputHandle } from './NumberInput';
import { TimerBar } from './TimerBar';

interface Props {
  question: Question;
  index: number;
  total: number;
  deadline: number;
  onAnswer: (guess: number | null) => void;
}

export function QuestionScreen({ question, index, total, deadline, onAnswer }: Props) {
  const [text, setText] = useState('');
  const inputRef = useRef<NumberInputHandle>(null);
  const answered = useRef(false);

  useEffect(() => {
    setText('');
    answered.current = false;
    inputRef.current?.focus();
  }, [question.id]);

  const submit = useCallback(
    (fromTimer = false) => {
      if (answered.current) return;
      const typed = parseNumber(text);
      const guess = fromTimer && !CONFIG.skickaSvarVidTidSlut ? null : typed;
      // Ett tomt fält kan bara skickas när tiden tar slut.
      if (typed === null && !fromTimer) {
        inputRef.current?.focus();
        return;
      }
      answered.current = true;
      onAnswer(guess);
    },
    [text, onAnswer],
  );

  const expire = useCallback(() => submit(true), [submit]);

  return (
    <section aria-labelledby="fraga" className="flex flex-col items-center text-center">
      <h2 id="fraga" className="min-h-[3.2em] text-[1.5rem] leading-[1.25] font-semibold text-balance">
        <span className="sr-only">
          Fråga {index + 1} av {total}:{' '}
        </span>
        {question.fraga}
      </h2>
      <div className="mt-5 w-full">
        <TimerBar deadline={deadline} onExpire={expire} />
      </div>
      {/* Ingen <form>: i artefaktvisarens sandlåda blockeras formulär. Enter hanteras i fältet. */}
      <div className="mt-6 w-full">
        <NumberInput ref={inputRef} value={text} onChange={setText} onSubmit={() => submit()} unit={question.enhet} />
        <button
          type="button"
          onClick={() => submit()}
          onMouseDown={(e) => e.preventDefault()}
          disabled={parseNumber(text) === null}
          className="glow-accent mt-5 w-full rounded-2xl bg-accent py-3.5 text-xl font-bold text-white transition-[transform,background-color,box-shadow,color] active:scale-[0.98] disabled:bg-white/[0.06] disabled:text-dim disabled:shadow-none"
        >
          Svara
        </button>
      </div>
    </section>
  );
}
