import { animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CONFIG } from '../config';

function lifeColor(lives: number): string {
  if (lives > 50) return 'var(--color-forest)';
  if (lives > 25) return 'var(--color-open)';
  return 'var(--color-danger)';
}

interface Props {
  lives: number;
  /** Livet före senaste svaret. Skillnaden visas som en röd "skuggstapel" som krymper. */
  from?: number;
  size?: 'small' | 'large';
}

/** Livmätaren. Vid skada blir den förlorade delen röd och krymper sedan bort. */
export function LifeBar({ lives, from, size = 'small' }: Props) {
  const reduce = useReducedMotion();
  const start = from ?? lives;
  const [shown, setShown] = useState(start);

  useEffect(() => {
    if (reduce || start === lives) {
      setShown(lives);
      return;
    }
    setShown(start);
    const controls = animate(start, lives, {
      duration: 0.9,
      delay: 0.35,
      ease: 'easeOut',
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [start, lives, reduce]);

  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / CONFIG.maxLiv) * 100))}%`;
  const healed = lives > start;
  const tall = size === 'large';

  return (
    <div className="flex items-center gap-3" role="meter" aria-label="Liv" aria-valuemin={0} aria-valuemax={CONFIG.maxLiv} aria-valuenow={lives}>
      <span className={`num-wide flex items-baseline gap-1 ${tall ? 'text-3xl' : 'text-xl'} min-w-[3.6ch]`}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className={tall ? 'h-6 w-6' : 'h-4 w-4'} style={{ color: lifeColor(lives) }}>
          <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.7 1.2 5.4 3.1 1.7-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" />
        </svg>
        {shown}
      </span>
      <div className={`relative flex-1 overflow-hidden rounded-full bg-contour-soft ${tall ? 'h-5' : 'h-3'}`}>
        {/* Skuggstapel: det som förlorades (röd) eller vanns (grön). */}
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: healed ? 'var(--color-forest-soft)' : 'var(--color-danger)' }}
          initial={{ width: pct(Math.max(start, lives)) }}
          animate={{ width: pct(healed ? lives : lives) }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, delay: 0.35, ease: 'easeOut' }}
        />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: lifeColor(lives) }}
          initial={{ width: pct(Math.min(start, lives)) }}
          animate={{ width: pct(lives) }}
          transition={reduce ? { duration: 0 } : { duration: healed ? 0.6 : 0, delay: healed ? 0.35 : 0 }}
        />
      </div>
    </div>
  );
}
