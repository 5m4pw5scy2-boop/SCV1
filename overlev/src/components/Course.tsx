import type { Severity } from '../lib/damage';

const DOT: Record<Severity, string> = {
  gron: 'var(--color-forest)',
  gul: 'var(--color-open)',
  rod: 'var(--color-danger)',
};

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
 * Framstegen som en orienteringsbana: start (triangel), kontroller (cirklar)
 * med en prick i färgen för hur det gick, och aktuell kontroll med nummer.
 */
export function Course({ done, current, total, died }: Props) {
  const upcoming = current === null ? 0 : Math.min(2, total - current - 1);
  return (
    <div className="flex h-9 items-center justify-end overflow-hidden" aria-label={`Fråga ${(current ?? done.length - 1) + 1} av ${total}`}>
      <div className="flex shrink-0 items-center">
        <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0" aria-hidden="true">
          <path d="M10 2.5 18 16.5H2z" fill="none" stroke="var(--color-course)" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        {done.map((sev, i) => (
          <Leg key={i}>
            <svg viewBox="0 0 22 22" className="h-[22px] w-[22px]" aria-hidden="true">
              <circle cx="11" cy="11" r="8.5" fill="none" stroke="var(--color-course)" strokeWidth="2" />
              {died && i === done.length - 1 ? (
                <path d="M7 7l8 8M15 7l-8 8" stroke="var(--color-danger)" strokeWidth="2.4" strokeLinecap="round" />
              ) : (
                <circle cx="11" cy="11" r="4.2" fill={DOT[sev]} />
              )}
            </svg>
          </Leg>
        ))}
        {current !== null && (
          <Leg>
            <span className="num-wide grid h-8 w-8 place-items-center rounded-full border-[2.5px] border-course text-sm text-course">
              {current + 1}
            </span>
          </Leg>
        )}
        {Array.from({ length: upcoming }, (_, i) => (
          <Leg key={`u${i}`} faint>
            <svg viewBox="0 0 22 22" className="h-[22px] w-[22px]" aria-hidden="true">
              <circle cx="11" cy="11" r="8.5" fill="none" stroke="var(--color-course)" strokeOpacity="0.3" strokeWidth="2" strokeDasharray="3 3" />
            </svg>
          </Leg>
        ))}
      </div>
    </div>
  );
}

function Leg({ children, faint }: { children: React.ReactNode; faint?: boolean }) {
  return (
    <span className="flex shrink-0 items-center">
      <span className={`h-[2px] w-3 ${faint ? 'bg-course/30' : 'bg-course'}`} />
      {children}
    </span>
  );
}
