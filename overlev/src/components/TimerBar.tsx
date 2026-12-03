import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CONFIG } from '../config';

interface Props {
  deadline: number;
  onExpire: () => void;
}

/** Nedräkningsstapel. Anropar onExpire en gång när tiden är slut. */
export function TimerBar({ deadline, onExpire }: Props) {
  const reduce = useReducedMotion();
  const total = CONFIG.sekunderPerFraga * 1000;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, reduce ? 1000 : 100);
    return () => window.clearInterval(id);
  }, [reduce]);

  const remaining = Math.max(0, deadline - now);
  useEffect(() => {
    if (remaining <= 0) onExpire();
  }, [remaining, onExpire]);

  // Faller igenom till 0 direkt om sidan laddas om efter att tiden gått ut.
  const fraction = remaining / total;
  const seconds = Math.ceil(remaining / 1000);
  const urgent = seconds <= 5;

  return (
    <div className="flex items-center gap-3">
      <div
        className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-course-soft"
        role="progressbar"
        aria-label="Tid kvar"
        aria-valuemin={0}
        aria-valuemax={CONFIG.sekunderPerFraga}
        aria-valuenow={seconds}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${fraction * 100}%`,
            background: urgent ? 'var(--color-danger)' : 'var(--color-course)',
            transition: reduce ? 'none' : 'width 100ms linear',
          }}
        />
      </div>
      <span className={`num-wide w-[3ch] text-right text-lg ${urgent ? 'text-danger' : 'text-course'}`} aria-live={seconds <= 3 ? 'polite' : 'off'}>
        {seconds}
      </span>
    </div>
  );
}
