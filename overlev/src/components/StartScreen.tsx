import { CONFIG } from '../config';
import { computeOutcome } from '../lib/damage';
import { formatDateLong } from '../lib/date';
import { loadResults } from '../lib/storage';

interface Props {
  date: string;
  gameNumber: number;
  questionCount: number;
  onStart: () => void;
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

export function StartScreen({ date, gameNumber, questionCount, onStart }: Props) {
  const past = loadResults();
  const best = past.length ? Math.max(...past.map((r) => r.survived)) : null;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-open px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-8">
        <div className="mx-auto max-w-md">
          <p className="text-[0.95rem] font-semibold text-ink/80">
            Bana {gameNumber}, {formatDateLong(date)}
          </p>
          <h1 className="num-wide mt-1 text-[3.6rem] leading-[0.95] tracking-tight">Överlev</h1>
          <p className="mt-4 max-w-[30ch] text-lg leading-snug">
            Svara med ett tal. Ju längre från rätt svar, desto mer liv förlorar du.
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-5 py-7">
        <p className="leading-relaxed">
          Du börjar med {CONFIG.startLiv} liv och har {CONFIG.sekunderPerFraga} sekunder på dig per fråga.
          Frågorna blir svårare längs banan. Hur många överlever du?
        </p>

        <table className="mt-6 w-full text-left">
          <caption className="mb-2 text-left font-semibold">Så mycket liv kostar en gissning</caption>
          <tbody>
            {examples().map((e) => (
              <tr key={e.label} className="border-t border-contour-soft">
                <td className="py-2.5 pr-3 text-ink-soft">{e.label}</td>
                <td className={`num-wide py-2.5 text-right text-lg ${e.value.startsWith('+') ? 'text-forest' : 'text-danger'}`}>
                  {e.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-sm text-ink-soft">
          Skadan räknas på hur många gånger fel du ligger, så stora och små tal är lika rättvisa.
        </p>

        {best !== null && (
          <p className="mt-6 text-ink-soft">
            Du har spelat {past.length} {past.length === 1 ? 'gång' : 'gånger'}. Ditt bästa är {best}{' '}
            {best === 1 ? 'fråga' : 'frågor'}.
          </p>
        )}
      </main>

      <div className="sticky bottom-0 bg-paper/95 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={onStart}
            disabled={questionCount === 0}
            className="w-full rounded-2xl bg-course py-4 text-xl font-bold text-paper active:translate-y-px disabled:opacity-40"
          >
            Starta dagens bana
          </button>
          {questionCount === 0 && (
            <p className="mt-2 text-center text-sm text-danger">Det finns inga godkända frågor i banken.</p>
          )}
        </div>
      </div>
    </div>
  );
}
