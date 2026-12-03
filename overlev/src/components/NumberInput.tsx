import { forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import {
  applyMultiplier,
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
  /** Knappen som skickar svaret. Visas sist i raden med snabbknappar. */
  submitButton?: React.ReactNode;
}

export interface NumberInputHandle {
  focus: () => void;
}

const QUICK: { label: string; mult: number }[] = [
  { label: '×1 000', mult: 1e3 },
  { label: '×1 miljon', mult: 1e6 },
  { label: '×1 miljard', mult: 1e9 },
];

/**
 * Stort sifferfält med tusentalsavgränsare medan man skriver, och
 * snabbknappar för att multiplicera med tusen, miljon och miljard.
 */
export const NumberInput = forwardRef<NumberInputHandle, Props>(function NumberInput(
  { value, onChange, onSubmit, unit, disabled, submitButton },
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

  const multiply = (mult: number) => {
    const next = applyMultiplier(parseNumber(value), mult);
    caret.current = null;
    onChange(numberToInput(next));
    inputRef.current?.focus({ preventScroll: true });
  };

  const parsed = parseNumber(value);
  const words = parsed !== null ? numberInWords(parsed) : null;
  const digits = value.replace(/\D/g, '').length;
  const size = digits <= 7 ? 'text-[2.4rem]' : digits <= 10 ? 'text-[1.95rem]' : 'text-[1.55rem]';

  return (
    <div className="space-y-2">
      <label className="flex items-center gap-3 rounded-2xl border-[2.5px] border-ink bg-paper px-4 py-1 focus-within:border-course">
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
          className={`num-wide min-w-0 flex-1 bg-transparent py-1 outline-none placeholder:text-contour-soft ${size}`}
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
        <span className="shrink-0 text-lg font-semibold text-ink-soft">{unit}</span>
      </label>
      <p className="h-4 text-sm leading-4 text-ink-soft" aria-live="polite">
        {words ? `= ${words} ${unit}` : ''}
      </p>
      <div className="grid grid-cols-[1fr_1fr_1fr_1.2fr] gap-1.5">
        {QUICK.map((q) => (
          <button
            key={q.mult}
            type="button"
            disabled={disabled}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => multiply(q.mult)}
            className="rounded-xl border-2 border-contour-soft bg-paper px-0.5 py-2.5 text-[0.85rem] leading-tight font-semibold text-contour active:bg-contour-soft"
          >
            {q.label}
          </button>
        ))}
        {submitButton}
      </div>
    </div>
  );
});
