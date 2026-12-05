import { motion, useAnimationFrame, useReducedMotion, type Variants } from 'framer-motion';
import { useRef, useState } from 'react';
import { CONFIG } from '../config';
import { computeOutcome } from '../lib/damage';
import { formatDateLong } from '../lib/date';
import { loadResults } from '../lib/storage';
import { Countdown } from './Countdown';
import { warp } from './Starfield';

interface Props {
  date: string;
  gameNumber: number;
  questionCount: number;
  onStart: () => void;
  /** Dagens resultat om omgången redan är spelad. Då visas nedräkningen i stället för startknappen. */
  played?: { survived: number } | null;
  onShowResult?: () => void;
  onNewDay?: () => void;
}

/** Exempel på skada, räknade med samma formel som spelet (ändras med config). */
function examples() {
  const at = (ratio: number) => computeOutcome(100 * ratio, 100);
  return [
    { label: `Inom ${Math.round(CONFIG.traffGrans * 100)} % från rätt svar`, value: `+${at(1.03).heal}` },
    { label: 'Dubbelt så mycket eller hälften', value: `−${at(2).damage}` },
    { label: 'Tio gånger fel', value: `−${at(10).damage}` },
    { label: 'Inget svar innan tiden tar slut', value: `−${CONFIG.tidSlutSkada}` },
  ];
}

const LETTERS = 'Fermi'.split('');

const SEQ: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};
const LETTER: Variants = {
  hidden: { opacity: 0, y: 26, filter: 'blur(8px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { type: 'spring', stiffness: 260, damping: 22 } },
};
const FADE: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { delay: 0.55 + i * 0.08, duration: 0.5 } }),
};

/**
 * En omloppsbana runt ordet. Ritas två gånger med samma rörelse: den bakre
 * halvan bakom bokstäverna och den främre framför, så att planeten går runt ordet.
 */
const ORBIT = { cx: 180, cy: 80, rx: 166, ry: 30, ms: 11000 };

function Orbit({ layer, animate }: { layer: 'back' | 'front'; animate: boolean }) {
  const clip = `orbit-clip-${layer}`;
  const planet = useRef<SVGGElement>(null);
  // Båda lagren räknar läget från samma klocka, så planeten byter lager i rätt ögonblick.
  useAnimationFrame(() => {
    if (!animate || !planet.current) return;
    const a = Math.PI + (performance.now() / ORBIT.ms) * Math.PI * 2;
    const x = ORBIT.cx + ORBIT.rx * Math.cos(a);
    const y = ORBIT.cy - ORBIT.ry * Math.sin(a);
    planet.current.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
  });
  return (
    <svg
      viewBox="0 0 360 160"
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-1/2 h-[160px] w-full -translate-y-1/2 ${layer === 'front' ? 'z-10' : ''}`}
    >
      <defs>
        <clipPath id={clip}>
          <rect x="-20" y={layer === 'back' ? -40 : 80} width="400" height="120" />
        </clipPath>
        <radialGradient id={`orbit-glow-${layer}`}>
          <stop offset="0" stopColor="#4f8cff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#4f8cff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform="rotate(-9 180 80)" clipPath={`url(#${clip})`}>
        <ellipse cx={ORBIT.cx} cy={ORBIT.cy} rx={ORBIT.rx} ry={ORBIT.ry} fill="none" stroke="rgb(238 242 255 / 0.22)" strokeWidth="1" />
        <g ref={planet} transform={`translate(${ORBIT.cx + ORBIT.rx} ${ORBIT.cy + 6})`}>
          <circle r="13" fill={`url(#orbit-glow-${layer})`} />
          <circle r="4.2" fill="#4f8cff" />
          <circle r="1.6" cx="-1" cy="-1" fill="#eef2ff" fillOpacity="0.8" />
        </g>
      </g>
    </svg>
  );
}

export function StartScreen({ date, gameNumber, questionCount, onStart, played, onShowResult, onNewDay }: Props) {
  const reduce = useReducedMotion();
  const [launching, setLaunching] = useState(false);
  const past = loadResults();
  const best = past.length ? Math.max(...past.map((r) => r.survived)) : null;

  // Klockan för första frågan startar först när hoppet är klart.
  const launch = () => {
    if (launching) return;
    setLaunching(true);
    warp();
    window.setTimeout(onStart, reduce ? 0 : 420);
  };

  return (
    <motion.div
      className="flex min-h-dvh flex-col"
      initial="hidden"
      animate={launching ? 'gone' : 'show'}
      variants={{
        hidden: {},
        show: {},
        gone: { opacity: 0, scale: 1.06, filter: 'blur(10px)', transition: { duration: 0.4, ease: 'easeIn' } },
      }}
    >
      <header className="px-5 pt-[max(2.5rem,env(safe-area-inset-top))] text-center">
        <motion.p variants={FADE} custom={0} className="text-sm font-medium text-dim">
          Omgång {gameNumber}, {formatDateLong(date)}
        </motion.p>

        <div className="relative mx-auto mt-4 grid h-[170px] max-w-[22rem] place-items-center">
          <motion.div
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <Orbit layer="back" animate={!reduce} />
          </motion.div>
          <motion.h1
            variants={SEQ}
            className="num-wide relative text-[5.4rem] leading-none tracking-[-0.03em] [text-shadow:0_0_40px_rgb(79_140_255_/_0.35)]"
            aria-label="Fermi"
          >
            {LETTERS.map((l, i) => (
              <motion.span key={i} variants={LETTER} className="inline-block" aria-hidden="true">
                {l}
              </motion.span>
            ))}
          </motion.h1>
          <motion.div
            className="absolute inset-0 z-10"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <Orbit layer="front" animate={!reduce} />
          </motion.div>
        </div>

        <motion.p variants={FADE} custom={1} className="mx-auto mt-3 max-w-[26ch] text-lg leading-snug text-balance">
          Uppskatta talet. Ju längre ifrån du hamnar, desto mer liv förlorar du.
        </motion.p>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-5 pt-8 pb-6">
        {played && (
          <motion.section
            variants={FADE}
            custom={1.5}
            aria-labelledby="klar"
            className="panel mb-8 rounded-3xl px-5 pt-5 pb-6 text-center"
          >
            <h2 id="klar" className="text-lg font-semibold">
              Dagens omgång är klar
            </h2>
            <p className="mt-1 text-dim">
              Du överlevde <span className="text-star">{played.survived} {played.survived === 1 ? 'fråga' : 'frågor'}</span>.
              Nya frågor kommer vid midnatt.
            </p>
            <div className="mt-5">
              <Countdown date={date} onNewDay={onNewDay} large />
            </div>
          </motion.section>
        )}

        <motion.p variants={FADE} custom={2} className="text-center leading-relaxed text-dim">
          Du börjar med <span className="text-star">{CONFIG.startLiv} liv</span> och har{' '}
          <span className="text-star">{CONFIG.sekunderPerFraga} sekunder</span> per fråga. Frågorna blir svårare ju
          längre du kommer. Hur många klarar du?
        </motion.p>

        <motion.div variants={FADE} custom={3} className="panel mt-7 rounded-2xl px-4 pt-3 pb-1">
          <table className="w-full text-left">
            <caption className="pb-1 text-left text-sm font-semibold">Så mycket liv kostar en gissning</caption>
            <tbody>
              {examples().map((e) => (
                <tr key={e.label} className="border-t border-white/[0.07] first:border-t-0">
                  <td className="py-2.5 pr-3 text-[0.95rem] text-dim">{e.label}</td>
                  <td className={`num-wide py-2.5 text-right text-lg ${e.value.startsWith('+') ? 'text-good' : 'text-hurt'}`}>
                    {e.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>
        <motion.p variants={FADE} custom={4} className="mt-3 text-center text-sm text-dim">
          Skadan räknas på hur många gånger fel du ligger, så stora och små tal är lika rättvisa.
        </motion.p>

        {best !== null && (
          <motion.p variants={FADE} custom={5} className="mt-5 text-center text-dim">
            Du har spelat {past.length} {past.length === 1 ? 'gång' : 'gånger'}. Ditt bästa är{' '}
            <span className="text-star">
              {best} {best === 1 ? 'fråga' : 'frågor'}
            </span>
            .
          </motion.p>
        )}
      </main>

      <div className="sticky bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent px-5 pt-8 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <motion.div variants={FADE} custom={5} className="mx-auto max-w-md">
          {played ? (
            <button
              type="button"
              onClick={onShowResult}
              className="glow-accent w-full rounded-2xl bg-accent py-4 text-xl font-bold text-white transition-transform active:scale-[0.98]"
            >
              Visa dagens resultat
            </button>
          ) : (
            <button
              type="button"
              onClick={launch}
              disabled={questionCount === 0}
              className="glow-accent w-full rounded-2xl bg-accent py-4 text-xl font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-40"
            >
              Starta dagens omgång
            </button>
          )}
          {questionCount === 0 && !played && (
            <p className="mt-2 text-center text-sm text-hurt">Det finns inga godkända frågor i banken.</p>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
