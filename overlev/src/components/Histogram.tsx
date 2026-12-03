import { useId, useState } from 'react';
import { total } from '../lib/stats';

interface Props {
  /** counts[n] = antal spelare som överlevde n frågor. */
  counts: readonly number[];
  /** Spelarens resultat. */
  score: number;
  simulated: boolean;
}

const W = 340;
const H = 168;
const PAD = { top: 30, right: 6, bottom: 34, left: 6 };
const fmtPct = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 1 });

function pctText(share: number): string {
  if (share > 0 && share < 0.001) return 'under 0,1 %';
  return `${fmtPct.format(share * 100)} %`;
}

/**
 * Histogram över hur många frågor spelarna överlevde, med en markering
 * "Du är här". Den simulerade fördelningen ritas med snedstreck.
 */
export function Histogram({ counts, score, simulated }: Props) {
  const id = useId().replace(/:/g, '');
  const [active, setActive] = useState<number | null>(null);
  const n = total(counts);
  if (n === 0) return null;

  // Visa från 0 till en bit efter den sista stapeln som syns (eller spelarens resultat).
  let last = 0;
  let acc = 0;
  for (let i = 0; i < counts.length; i++) {
    acc += counts[i];
    if (counts[i] > 0) last = i;
    if (acc / n >= 0.997) {
      last = i;
      break;
    }
  }
  const maxX = Math.min(counts.length - 1, Math.max(last, score) + 2);
  const columns = maxX + 1;
  const peak = Math.max(...counts.slice(0, columns), 1);

  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const slot = innerW / columns;
  const barW = Math.min(24, Math.max(2, slot - 2));
  const x = (i: number) => PAD.left + i * slot + (slot - barW) / 2;
  const h = (c: number) => (c / peak) * innerH;
  const baseline = PAD.top + innerH;
  const tickStep = columns > 30 ? 10 : 5;

  // En stapel med 4 px rundade hörn upptill och rak botten.
  const bar = (i: number, c: number) => {
    const height = h(c);
    if (height <= 0) return '';
    const r = Math.min(4, barW / 2, height);
    const x0 = x(i);
    const y0 = baseline - height;
    return `M${x0},${baseline} V${y0 + r} Q${x0},${y0} ${x0 + r},${y0} H${x0 + barW - r} Q${x0 + barW},${y0} ${x0 + barW},${y0 + r} V${baseline} Z`;
  };

  const youX = x(Math.min(score, maxX)) + barW / 2;
  const youTop = baseline - h(counts[score] ?? 0);
  const shown = active ?? null;

  return (
    <figure className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-manipulation"
        role="img"
        aria-label={`Fördelning av antal överlevda frågor. Du överlevde ${score}.`}
        onPointerLeave={() => setActive(null)}
      >
        <defs>
          <pattern id={`hatch-${id}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="5" height="5" fill="var(--color-contour-soft)" />
            <line x1="0" y1="0" x2="0" y2="5" stroke="var(--color-contour)" strokeWidth="1.6" />
          </pattern>
        </defs>

        {/* Baslinje */}
        <line x1={PAD.left} x2={W - PAD.right} y1={baseline + 0.5} y2={baseline + 0.5} stroke="var(--color-contour-soft)" strokeWidth="1" />

        {counts.slice(0, columns).map((c, i) => (
          <path
            key={i}
            d={bar(i, c)}
            fill={i === score ? 'var(--color-course)' : simulated ? `url(#hatch-${id})` : 'var(--color-contour)'}
            opacity={shown !== null && shown !== i ? 0.45 : 1}
          />
        ))}

        {/* Du är här */}
        <g aria-hidden="true">
          <line x1={youX} x2={youX} y1={PAD.top - 8} y2={Math.max(PAD.top - 6, youTop - 4)} stroke="var(--color-course)" strokeWidth="1.5" />
          <text
            x={Math.min(Math.max(youX, 34), W - 34)}
            y={PAD.top - 13}
            textAnchor="middle"
            className="fill-ink text-[11px] font-bold"
          >
            Du är här
          </text>
        </g>

        {/* X-axel */}
        {Array.from({ length: columns }, (_, i) => i)
          .filter((i) => i % tickStep === 0)
          .map((i) => (
            <text key={i} x={x(i) + barW / 2} y={baseline + 15} textAnchor="middle" className="fill-ink-soft text-[10px]">
              {i}
            </text>
          ))}
        <text x={W / 2} y={H - 3} textAnchor="middle" className="fill-ink-soft text-[10px]">
          Antal överlevda frågor
        </text>

        {/* Träffytor för hovring och tryck: hela kolumnens höjd. */}
        {counts.slice(0, columns).map((c, i) => (
          <rect
            key={`hit${i}`}
            x={PAD.left + i * slot}
            y={PAD.top - 10}
            width={slot}
            height={innerH + 10}
            fill="transparent"
            onPointerEnter={() => setActive(i)}
            onPointerDown={() => setActive(i)}
          >
            <title>{`${i} ${i === 1 ? 'fråga' : 'frågor'}: ${pctText(c / n)}`}</title>
          </rect>
        ))}
      </svg>

      {shown !== null && (
        <div
          className="pointer-events-none absolute top-0 rounded-lg bg-ink px-2.5 py-1.5 text-xs text-paper shadow-sm"
          style={{
            left: `${Math.min(Math.max(((x(shown) + barW / 2) / W) * 100, 18), 82)}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <span className="font-semibold">
            {shown} {shown === 1 ? 'fråga' : 'frågor'}
          </span>
          : {pctText((counts[shown] ?? 0) / n)} {simulated ? 'av de simulerade' : 'av spelarna'}
        </div>
      )}

      <details className="mt-2 text-sm">
        <summary className="cursor-pointer text-ink-soft">Visa som tabell</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="text-ink-soft">
              <th className="py-1 font-semibold">Överlevda frågor</th>
              <th className="py-1 text-right font-semibold">Andel spelare</th>
            </tr>
          </thead>
          <tbody>
            {counts.slice(0, columns).map((c, i) => (
              <tr key={i} className={`border-t border-contour-soft ${i === score ? 'font-bold' : ''}`}>
                <td className="py-1">
                  {i}
                  {i === score ? ' (du)' : ''}
                </td>
                <td className="num-tabular py-1 text-right">{pctText(c / n)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
