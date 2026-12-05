import { useEffect, useState } from 'react';
import { msUntilNextDay, stockholmDate } from '../lib/date';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** Nedräkning till nästa dags spel (midnatt i Stockholm). */
export function Countdown({ date, onNewDay, large }: { date: string; onNewDay?: () => void; large?: boolean }) {
  const [ms, setMs] = useState(() => msUntilNextDay());
  useEffect(() => {
    const id = window.setInterval(() => {
      const left = msUntilNextDay();
      setMs(left);
      if (onNewDay && stockholmDate() !== date) onNewDay();
    }, 1000);
    return () => window.clearInterval(id);
  }, [date, onNewDay]);

  const s = Math.floor(ms / 1000);
  const text = `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
  if (large) {
    return (
      <div className="text-center" role="timer" aria-label={`Nästa omgång om ${text}`}>
        <p className="text-sm text-dim">Nästa omgång om</p>
        <p className="num-wide mt-1 text-[3.1rem] leading-none [text-shadow:0_0_30px_rgb(79_140_255_/_0.4)]" aria-hidden="true">
          {text}
        </p>
      </div>
    );
  }
  return (
    <p className="text-center text-dim">
      Nästa omgång om <span className="num-wide text-star">{text}</span>
    </p>
  );
}
