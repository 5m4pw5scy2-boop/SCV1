import type { Outcome } from './damage';

const PREFIX = 'overlev:v1:';

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Privat läge eller fullt lagringsutrymme: spelet fungerar ändå under sessionen.
  }
}

/** Slumpat, anonymt enhets-ID som skickas med resultatet. */
export function getDeviceId(): string {
  let id = read<string>('enhet');
  if (!id) {
    id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
            const r = (Math.random() * 16) | 0;
            return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
          });
    write('enhet', id);
  }
  return id;
}

export interface AnswerRecord {
  questionId: string;
  /** Spelarens gissning, null om tiden tog slut. */
  guess: number | null;
  outcome: Outcome;
  livesBefore: number;
  livesAfter: number;
}

export type Phase = 'question' | 'reveal' | 'done';

export interface GameState {
  date: string;
  phase: Phase;
  /** Index för aktuell fråga. */
  index: number;
  lives: number;
  answers: AnswerRecord[];
  /** När tiden tar slut för aktuell fråga (ms sedan 1970), eller null. */
  deadline: number | null;
  /** true när resultatet har skickats till Supabase. */
  submitted: boolean;
}

export function loadGame(date: string): GameState | null {
  const g = read<GameState>(`spel:${date}`);
  return g && g.date === date ? g : null;
}

export function saveGame(state: GameState): void {
  write(`spel:${state.date}`, state);
}

export interface PastResult {
  date: string;
  survived: number;
}

/** Spelarens tidigare resultat (för egen statistik). */
export function loadResults(): PastResult[] {
  return read<PastResult[]>('resultat') ?? [];
}

export function saveResult(result: PastResult): void {
  const all = loadResults().filter((r) => r.date !== result.date);
  all.push(result);
  all.sort((a, b) => (a.date < b.date ? -1 : 1));
  write('resultat', all.slice(-400));
}
