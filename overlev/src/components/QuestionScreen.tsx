import { useCallback, useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config';
import { parseNumber } from '../lib/parse';
import type { Question } from '../lib/types';
import { NumberInput, type NumberInputHandle } from './NumberInput';
import { TimerBar } from './TimerBar';

interface Props {
  question: Question;
  index: number;
  deadline: number;
  onAnswer: (guess: number | null) => void;
}

export function QuestionScreen({ question, index, deadline, onAnswer }: Props) {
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
    <section aria-labelledby="fraga" className="space-y-3.5">
      <h2 id="fraga" className="text-[1.4rem] leading-[1.22] font-semibold text-balance">
        <span className="sr-only">Fråga {index + 1}: </span>
        {question.fraga}
      </h2>
      <TimerBar deadline={deadline} onExpire={expire} />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <NumberInput
          ref={inputRef}
          value={text}
          onChange={setText}
          onSubmit={() => submit()}
          unit={question.enhet}
          submitButton={
            <button
              type="submit"
              onMouseDown={(e) => e.preventDefault()}
              disabled={parseNumber(text) === null}
              className="rounded-xl bg-course py-2.5 text-lg font-bold text-paper active:translate-y-px disabled:bg-course/35"
            >
              Svara
            </button>
          }
        />
      </form>
    </section>
  );
}
