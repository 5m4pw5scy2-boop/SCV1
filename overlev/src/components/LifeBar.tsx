import { animate, motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { CONFIG } from '../config';

function lifeColor(lives: number): string {
  if (lives > 50) return 'var(--color-accent)';
  if (lives > 25) return 'var(--color-warn)';
  return 'var(--color-hurt)';
}

interface Props {
  lives: number;
  /** Livet före senaste svaret. Skillnaden visas som en "skuggstapel" som krymper. */
  from?: number;
}

/** Animationerna startar när svaret har hunnit glida in. */
const DELAY = 0.35;

/** Livmätaren. Vid skada blir den förlorade delen röd och krymper sedan bort. */
export function LifeBar({ lives, from }: Props) {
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
      delay: DELAY,
      ease: 'easeOut',
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [start, lives, reduce]);

  const pct = (v: number) => `${Math.max(0, Math.min(100, (v / CONFIG.maxLiv) * 100))}%`;
  const healed = lives > start;
  const lost = start - lives;
  const color = lifeColor(lives);

  return (
    <motion.div
      className="flex items-center gap-3"
      role="meter"
      aria-label="Liv"
      aria-valuemin={0}
      aria-valuemax={CONFIG.maxLiv}
      aria-valuenow={lives}
      // En stor smäll skakar mätaren.
      animate={lost >= 15 && !reduce ? { x: [0, -6, 6, -4, 4, -2, 0] } : undefined}
      transition={{ delay: DELAY, duration: 0.45 }}
    >
      <span className="num-wide flex min-w-[3.6ch] items-center gap-1.5 text-xl">
        <motion.svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-[1.05rem] w-[1.05rem]"
          style={{ color, filter: `drop-shadow(0 0 6px ${color})` }}
          animate={lost > 0 && !reduce ? { scale: [1, 0.7, 1.15, 1] } : healed && !reduce ? { scale: [1, 1.35, 1] } : undefined}
          transition={{ delay: DELAY, duration: 0.5 }}
        >
          <path fill="currentColor" d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.7 1.2 5.4 3.1 1.7-1.9 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z" />
        </motion.svg>
        {shown}
      </span>
      <div className="relative h-2 flex-1 rounded-full bg-white/[0.08]">
        {/* Skuggstapel: det som förlorades (röd) eller vanns (mint). */}
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: healed ? 'var(--color-good)' : 'var(--color-hurt)', opacity: 0.85 }}
          initial={{ width: pct(Math.max(start, lives)) }}
          animate={{ width: pct(lives) }}
          transition={reduce ? { duration: 0 } : { duration: 0.9, delay: DELAY, ease: 'easeOut' }}
        />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ background: color, boxShadow: `0 0 12px ${color}` }}
          initial={{ width: pct(Math.min(start, lives)) }}
          animate={{ width: pct(lives) }}
          transition={reduce ? { duration: 0 } : { duration: healed ? 0.6 : 0, delay: healed ? DELAY : 0 }}
        />
      </div>
    </motion.div>
  );
}
