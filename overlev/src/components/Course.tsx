import { motion } from 'framer-motion';
import type { Severity } from '../lib/damage';
import { SEV_COLOR } from './tone';

interface Props {
  /** Resultat för besvarade frågor. */
  done: Severity[];
  /** Index för aktuell fråga, eller null om ingen fråga pågår. */
  current: number | null;
  total: number;
  /** true om livet tog slut på den sista besvarade frågan. */
  died?: boolean;
}

/**
 * Framstegen som en stjärnbild: varje besvarad fråga är en stjärna i färgen
 * för hur det gick, aktuell fråga lyser blått och de närmaste som är kvar är svaga.
 * Bara de senaste får plats; de äldsta försvinner ut åt vänster.
 */
export function Course({ done, current, total, died }: Props) {
  const upcoming = current === null ? 0 : Math.min(2, total - current - 1);
  return (
    <div
      className="flex h-8 min-w-0 items-center justify-end overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_28px)]"
      aria-label={`Fråga ${(current ?? done.length - 1) + 1} av ${total}`}
    >
      <div className="flex shrink-0 items-center">
        {done.map((sev, i) => {
          const dead = died && i === done.length - 1;
          const color = dead ? 'var(--color-hurt)' : SEV_COLOR[sev];
          return (
            <Leg key={i} first={i === 0}>
              <motion.span
                className="grid h-4 w-4 place-items-center"
                initial={i === done.length - 1 ? { scale: 0 } : false}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 18, delay: 0.3 }}
              >
                {dead ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
                    <path d="M4 4l8 8M12 4l-8 8" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
                  </svg>
                ) : (
                  <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 8px ${color}` }} />
                )}
              </motion.span>
            </Leg>
          );
        })}
        {current !== null && (
          <Leg first={done.length === 0}>
            <span className="num-wide grid h-7 w-7 place-items-center rounded-full border-[1.5px] border-accent text-[0.7rem] text-accent motion-safe:animate-glow">
              {current + 1}
            </span>
          </Leg>
        )}
        {Array.from({ length: upcoming }, (_, i) => (
          <Leg key={`u${i}`} faint>
            <span className="grid h-4 w-4 place-items-center">
              <span className="h-1.5 w-1.5 rounded-full bg-white/25" />
            </span>
          </Leg>
        ))}
      </div>
    </div>
  );
}

function Leg({ children, faint, first }: { children: React.ReactNode; faint?: boolean; first?: boolean }) {
  return (
    <span className="flex shrink-0 items-center">
      {!first && <span className={`h-px w-3 ${faint ? 'bg-white/10' : 'bg-white/30'}`} />}
      {children}
    </span>
  );
}
