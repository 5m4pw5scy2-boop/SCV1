/**
 * Minimal Supabase-klient via PostgREST (ingen SDK behövs).
 * Om VITE_SUPABASE_URL eller VITE_SUPABASE_ANON_KEY saknas är funktionerna
 * tysta no-ops och spelet visar bara den simulerade kurvan.
 */
const URL_BASE = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '');
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseEnabled = Boolean(URL_BASE && ANON_KEY);

function headers(): HeadersInit {
  return {
    apikey: ANON_KEY!,
    // Den äldre anon-nyckeln är en JWT och skickas även som Bearer. Den nyare
    // publishable-nyckeln (sb_publishable_…) är ingen JWT och räcker i apikey.
    ...(ANON_KEY!.startsWith('eyJ') ? { Authorization: `Bearer ${ANON_KEY}` } : {}),
    'Content-Type': 'application/json',
  };
}

export interface ResultRow {
  datum: string;
  enhets_id: string;
  overlevda: number;
  snittfel: number | null;
}

/** Skickar resultatet anonymt. Returnerar true om det sparats (eller redan fanns). */
export async function submitResult(row: ResultRow): Promise<boolean> {
  if (!supabaseEnabled) return false;
  try {
    const res = await fetch(`${URL_BASE}/rest/v1/results`, {
      method: 'POST',
      headers: { ...headers(), Prefer: 'return=minimal' },
      body: JSON.stringify(row),
    });
    // 409 = resultatet för (datum, enhets_id) finns redan.
    return res.ok || res.status === 409;
  } catch {
    return false;
  }
}

/**
 * Hämtar dagens fördelning som antal spelare per antal överlevda frågor.
 * Returnerar null om Supabase inte är konfigurerat eller anropet misslyckas.
 */
export async function fetchDistribution(datum: string, maxScore: number): Promise<number[] | null> {
  if (!supabaseEnabled) return null;
  try {
    const res = await fetch(`${URL_BASE}/rest/v1/rpc/dagens_fordelning`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ p_datum: datum }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as { overlevda: number; antal: number }[];
    const counts = new Array<number>(maxScore + 1).fill(0);
    for (const r of rows) {
      const i = Math.max(0, Math.min(maxScore, Math.round(Number(r.overlevda))));
      counts[i] += Number(r.antal) || 0;
    }
    return counts;
  } catch {
    return null;
  }
}
