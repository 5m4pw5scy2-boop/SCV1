import { useEffect, useState } from 'react';
import { msUntilNextDay, stockholmDate } from '../lib/date';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** Nedräkning till nästa dags spel (midnatt i Stockholm). */
export function Countdown({ date, onNewDay }: { date: string; onNewDay?: () => void }) {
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
  return (
    <p className="text-ink-soft">
      Nästa bana om <span className="num-wide text-ink">{text}</span>
    </p>
  );
}
