import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import {
  formatTyping,
  numberInWords,
  numberToInput,
  parseNumber,
  positionAfterSignificant,
  significantBefore,
} from '../lib/parse';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  unit: string;
  disabled?: boolean;
}

export interface NumberInputHandle {
  focus: () => void;
}

/** Stort, centrerat sifferfält med tusentalsavgränsare medan man skriver. */
export const NumberInput = forwardRef<NumberInputHandle, Props>(function NumberInput(
  { value, onChange, onSubmit, unit, disabled },
  ref,
) {
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);

  useImperativeHandle(ref, () => ({ focus: () => inputRef.current?.focus({ preventScroll: true }) }));

  useLayoutEffect(() => {
    const el = inputRef.current;
    if (el && caret.current !== null && document.activeElement === el) {
      el.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  }, [value]);

  const handleChange = (raw: string, cursor: number | null) => {
    const formatted = formatTyping(raw);
    const sig = significantBefore(raw, cursor ?? raw.length);
    caret.current = positionAfterSignificant(formatted, sig);
    onChange(formatted);
  };

  const parsed = parseNumber(value);
  const words = parsed !== null ? numberInWords(parsed) : null;
  const digits = value.replace(/\D/g, '').length;
  const size = digits <= 7 ? 'text-[2.7rem]' : digits <= 10 ? 'text-[2.15rem]' : 'text-[1.7rem]';

  return (
    <div>
      <label className="panel group block rounded-3xl px-4 pt-2 pb-3 transition-[border-color,box-shadow] duration-300 focus-within:border-accent/70 focus-within:shadow-[0_0_0_4px_rgb(79_140_255_/_0.14),0_10px_50px_-10px_rgb(79_140_255_/_0.5)]">
        <span className="sr-only">Ditt svar i {unit}</span>
        <input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          placeholder="0"
          value={value}
          className={`num-wide block h-[3.6rem] w-full bg-transparent text-center caret-accent outline-none placeholder:text-white/15 ${size}`}
          onChange={(e) => handleChange(e.target.value, e.target.selectionStart)}
          onPaste={(e) => {
            const pasted = parseNumber(e.clipboardData.getData('text'));
            if (pasted !== null) {
              e.preventDefault();
              caret.current = null;
              onChange(numberToInput(Math.abs(pasted)));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onSubmit();
            }
          }}
        />
        <span className="block text-base font-semibold text-dim group-focus-within:text-accent">{unit}</span>
      </label>
      <p className="mt-2.5 min-h-5 text-center text-sm leading-5 text-dim" aria-live="polite">
        {words ? `${words} ${unit}` : ''}
      </p>
    </div>
  );
});
