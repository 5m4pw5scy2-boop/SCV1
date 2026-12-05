import { useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CONFIG } from '../config';

interface Props {
  deadline: number;
  onExpire: () => void;
}

/** Sekunder kvar när stapeln blir röd och börjar blinka. */
const URGENT = 3;

/** Nedräkningsstapel. Anropar onExpire en gång när tiden är slut. */
export function TimerBar({ deadline, onExpire }: Props) {
  const reduce = useReducedMotion();
  const total = CONFIG.sekunderPerFraga * 1000;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, reduce ? 1000 : 50);
    return () => window.clearInterval(id);
  }, [reduce]);

  const remaining = Math.max(0, deadline - now);
  useEffect(() => {
    if (remaining <= 0) onExpire();
  }, [remaining, onExpire]);

  // Faller igenom till 0 direkt om sidan laddas om efter att tiden gått ut.
  const fraction = Math.min(1, remaining / total);
  const seconds = Math.ceil(remaining / 1000);
  const urgent = seconds <= URGENT;
  const color = urgent ? 'var(--color-hurt)' : 'var(--color-accent)';

  return (
    <div className="flex items-center gap-3">
      <div
        className="relative h-1.5 flex-1 rounded-full bg-white/[0.08]"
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
            background: color,
            boxShadow: `0 0 12px ${color}`,
            transition: reduce ? 'none' : 'width 50ms linear, background-color 300ms',
          }}
        />
      </div>
      <span
        className={`num-wide w-[2.2ch] text-right text-xl ${urgent ? 'text-hurt motion-safe:animate-urgent' : 'text-star'}`}
        aria-live={seconds <= URGENT ? 'polite' : 'off'}
      >
        {seconds}
      </span>
    </div>
  );
}
