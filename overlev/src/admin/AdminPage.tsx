import { useEffect, useMemo, useState } from 'react';
import { formatNumber } from '../lib/parse';
import type { Question } from '../lib/types';

/**
 * Granskningssidan /admin. Finns bara i utvecklingsläge och pratar med
 * admin-api.ts, som skriver direkt i src/data/questions.json.
 */

interface Problems {
  fel: string[];
  varningar: string[];
}
type Row = Question & { problem: Problems };
interface Status {
  godkanda: number;
  vantar: number;
  dagarUtanUpprepning: number;
  forstaUpprepning: string | null;
  dagarOmAllaGodkanns: number;
  behovForFullRegel: number;
}
interface Snapshot {
  fragor: Row[];
  kategorier: string[];
  status: Status;
}
type Filter = 'väntar' | 'godkänd' | 'alla';

async function api<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/admin-api${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok && !json.fragor) throw new Error(json.fel ?? `Fel ${res.status}`);
  return json as T;
}

export default function AdminPage() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [filter, setFilter] = useState<Filter>('väntar');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    document.title = 'Granska frågor – Överlev';
    api<Snapshot>('/fragor').then(setData, (e) => setMessage(String(e)));
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.fragor.filter(
      (r) =>
        (filter === 'alla' || r.status === filter) &&
        (!category || r.kategori === category) &&
        (!q || `${r.id} ${r.fraga} ${r.faktaText}`.toLowerCase().includes(q)),
    );
  }, [data, filter, query, category]);

  async function run(path: string, body: unknown, done: (n: number) => string) {
    try {
      const res = await api<Snapshot & { klara: string[] }>(path, body);
      setData(res);
      setSelected(new Set());
      setMessage(done(res.klara.length));
    } catch (e) {
      setMessage(String(e));
    }
  }

  const approveIds = (ids: string[]) => run('/godkann', { ids }, (n) => `${n} frågor godkända.`);
  const removeIds = (ids: string[]) => {
    if (!confirm(`Ta bort ${ids.length} frågor? Det går inte att ångra här.`)) return;
    run('/ta-bort', { ids }, (n) => `${n} frågor borttagna.`);
  };

  const pendingVisible = rows.filter((r) => r.status === 'väntar' && !r.problem.fel.length).map((r) => r.id);
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));

  if (!data) return <p className="p-6 text-ink-soft">{message || 'Läser frågebanken …'}</p>;
  const s = data.status;

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="border-b-4 border-ink bg-open px-4 py-4 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Överlev, bara i utvecklingsläge</p>
            <h1 className="num-wide text-3xl leading-none">Granska frågor</h1>
          </div>
          <dl className="grid grid-cols-3 gap-x-6 gap-y-1 text-sm">
            <dt className="text-ink-soft">Godkända</dt>
            <dt className="text-ink-soft">Väntar</dt>
            <dt className="text-ink-soft">Räcker</dt>
            <dd className="num-tabular text-2xl font-bold">{s.godkanda}</dd>
            <dd className="num-tabular text-2xl font-bold">{s.vantar}</dd>
            <dd className="num-tabular text-2xl font-bold">
              {s.dagarUtanUpprepning} dagar
              {s.vantar > 0 && <span className="ml-1 text-sm font-medium text-ink-soft">({s.dagarOmAllaGodkanns} om alla godkänns)</span>}
            </dd>
          </dl>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
        <p className="mb-4 max-w-3xl text-sm text-ink-soft">
          Ändringar sparas direkt i <code>src/data/questions.json</code>. Historiken låses först, så dagar som redan
          har spelats ändras inte. För att ingen fråga ska återkomma inom 60 dagar behövs {formatNumber(s.behovForFullRegel)}{' '}
          godkända frågor.
        </p>

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Visa" className="flex overflow-hidden rounded-lg border-2 border-ink">
            {(['väntar', 'godkänd', 'alla'] as Filter[]).map((f) => (
              <button
                key={f}
                role="tab"
                aria-selected={filter === f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-sm font-semibold ${filter === f ? 'bg-ink text-paper' : 'bg-paper hover:bg-open-soft'}`}
              >
                {f === 'väntar' ? `Väntar (${s.vantar})` : f === 'godkänd' ? `Godkända (${s.godkanda})` : 'Alla'}
              </button>
            ))}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Sök fråga, id eller fakta"
            aria-label="Sök"
            className="min-w-48 flex-1 rounded-lg border-2 border-contour-soft px-3 py-1.5 text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Kategori"
            className="rounded-lg border-2 border-contour-soft px-2 py-1.5 text-sm"
          >
            <option value="">Alla kategorier</option>
            {data.kategorier.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </div>

        <div className="sticky top-0 z-10 mb-3 flex flex-wrap items-center gap-2 border-b border-contour-soft bg-paper py-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={allChecked}
              onChange={() => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)))}
            />
            Markera alla som visas
          </label>
          <span className="text-sm text-ink-soft">{selected.size} markerade</span>
          <span className="flex-1" />
          <button
            disabled={!selected.size}
            onClick={() => approveIds([...selected])}
            className="rounded-lg bg-forest px-3 py-1.5 text-sm font-semibold text-paper disabled:opacity-40"
          >
            Godkänn markerade
          </button>
          <button
            disabled={!pendingVisible.length}
            onClick={() => approveIds(pendingVisible)}
            className="rounded-lg border-2 border-forest px-3 py-1.5 text-sm font-semibold text-forest disabled:opacity-40"
          >
            Godkänn alla som visas ({pendingVisible.length})
          </button>
          <button
            disabled={!selected.size}
            onClick={() => removeIds([...selected])}
            className="rounded-lg border-2 border-danger px-3 py-1.5 text-sm font-semibold text-danger disabled:opacity-40"
          >
            Ta bort markerade
          </button>
        </div>

        <p role="status" aria-live="polite" className="mb-3 min-h-5 text-sm font-semibold text-course">
          {message}
        </p>

        {rows.length === 0 ? (
          <p className="rounded-lg bg-open-soft p-6 text-center">
            {filter === 'väntar'
              ? 'Inga frågor väntar på granskning. Kör /fyll-pa i Claude Code för att hämta nya.'
              : 'Inga frågor matchar sökningen.'}
          </p>
        ) : (
          <ul className="divide-y divide-contour-soft border-y border-contour-soft">
            {rows.map((r) =>
              editing === r.id ? (
                <EditRow
                  key={r.id}
                  row={r}
                  categories={data.kategorier}
                  onCancel={() => setEditing(null)}
                  onSaved={(snap) => {
                    setData(snap);
                    setEditing(null);
                    setMessage(`${r.id} sparad.`);
                  }}
                />
              ) : (
                <li key={r.id} className="grid grid-cols-[auto_1fr] gap-x-3 py-3 sm:grid-cols-[auto_1fr_auto]">
                  <input
                    type="checkbox"
                    aria-label={`Markera ${r.id}`}
                    checked={selected.has(r.id)}
                    onChange={() => {
                      const next = new Set(selected);
                      if (next.has(r.id)) next.delete(r.id);
                      else next.add(r.id);
                      setSelected(next);
                    }}
                    className="mt-1.5"
                  />
                  <div className="min-w-0">
                    <p className="text-xs text-ink-soft">
                      {r.id}, {r.kategori}, svårighet {r.svarighet}
                      {r.status === 'väntar' && <span className="ml-2 rounded bg-open px-1.5 font-semibold text-ink">väntar</span>}
                    </p>
                    <p className="font-semibold">{r.fraga}</p>
                    <p className="num-tabular text-lg font-bold text-course">
                      {formatNumber(r.svar)} {r.enhet}
                    </p>
                    <p className="mt-1 max-w-3xl text-sm text-ink-soft">{r.faktaText}</p>
                    <p className="mt-1 text-sm">
                      <a href={r.kalla} target="_blank" rel="noreferrer" className="break-all text-course underline">
                        {r.kalla}
                      </a>
                      <span className="ml-2 text-ink-soft">kontrollerad {r.kontrollerad}</span>
                    </p>
                    {[...r.problem.fel.map((t) => ['fel', t]), ...r.problem.varningar.map((t) => ['varning', t])].map(([kind, t]) => (
                      <p key={t} className={`mt-1 text-sm font-semibold ${kind === 'fel' ? 'text-danger' : 'text-open-deep'}`}>
                        {kind === 'fel' ? 'Fel: ' : 'Varning: '}
                        {t}
                      </p>
                    ))}
                  </div>
                  <div className="col-start-2 mt-2 flex gap-2 sm:col-start-3 sm:mt-0 sm:flex-col">
                    {r.status === 'väntar' && (
                      <button
                        onClick={() => approveIds([r.id])}
                        disabled={r.problem.fel.length > 0}
                        className="rounded-lg bg-forest px-3 py-1 text-sm font-semibold text-paper disabled:opacity-40"
                      >
                        Godkänn
                      </button>
                    )}
                    <button onClick={() => setEditing(r.id)} className="rounded-lg border-2 border-ink px-3 py-1 text-sm font-semibold">
                      Redigera
                    </button>
                    <button
                      onClick={() => removeIds([r.id])}
                      className="rounded-lg border-2 border-danger px-3 py-1 text-sm font-semibold text-danger"
                    >
                      Ta bort
                    </button>
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </main>
    </div>
  );
}

function EditRow({
  row,
  categories,
  onCancel,
  onSaved,
}: {
  row: Row;
  categories: string[];
  onCancel: () => void;
  onSaved: (s: Snapshot) => void;
}) {
  const [form, setForm] = useState({
    fraga: row.fraga,
    svar: String(row.svar),
    enhet: row.enhet,
    svarighet: String(row.svarighet),
    kategori: row.kategori,
    kalla: row.kalla,
    faktaText: row.faktaText,
    kontrollerad: row.kontrollerad,
    status: row.status,
  });
  const [errors, setErrors] = useState<string[]>([]);
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  async function save() {
    const andringar = {
      ...form,
      svar: Number(form.svar.replace(/\s/g, '').replace(',', '.')),
      svarighet: Number(form.svarighet),
    };
    const res = await api<Snapshot & Problems>('/uppdatera', { id: row.id, andringar });
    if (res.fel.length) setErrors(res.fel);
    else onSaved(res);
  }

  const words = form.fraga.trim().split(/\s+/).filter(Boolean).length;
  const input = 'w-full rounded-lg border-2 border-contour-soft px-2 py-1.5';

  return (
    <li className="bg-open-soft p-4">
      <form
        className="grid gap-3 sm:grid-cols-6"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="sm:col-span-6">
          <span className="text-sm font-semibold">
            Fråga ({row.id}) <span className={words > 15 ? 'text-danger' : 'text-ink-soft'}>{words}/15 ord</span>
          </span>
          <input className={input} value={form.fraga} onChange={set('fraga')} />
        </label>
        <label className="sm:col-span-2">
          <span className="text-sm font-semibold">Svar</span>
          <input className={input} inputMode="decimal" value={form.svar} onChange={set('svar')} />
        </label>
        <label className="sm:col-span-1">
          <span className="text-sm font-semibold">Enhet</span>
          <input className={input} value={form.enhet} onChange={set('enhet')} />
        </label>
        <label className="sm:col-span-1">
          <span className="text-sm font-semibold">Svårighet</span>
          <select className={input} value={form.svarighet} onChange={set('svarighet')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className="text-sm font-semibold">Kategori</span>
          <select className={input} value={form.kategori} onChange={set('kategori')}>
            {categories.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className="sm:col-span-4">
          <span className="text-sm font-semibold">Källa</span>
          <input className={input} type="url" value={form.kalla} onChange={set('kalla')} />
        </label>
        <label className="sm:col-span-1">
          <span className="text-sm font-semibold">Kontrollerad</span>
          <input className={input} type="date" value={form.kontrollerad} onChange={set('kontrollerad')} />
        </label>
        <label className="sm:col-span-1">
          <span className="text-sm font-semibold">Status</span>
          <select className={input} value={form.status} onChange={set('status')}>
            <option value="väntar">väntar</option>
            <option value="godkänd">godkänd</option>
          </select>
        </label>
        <label className="sm:col-span-6">
          <span className="text-sm font-semibold">Faktatext</span>
          <textarea className={input} rows={2} value={form.faktaText} onChange={set('faktaText')} />
        </label>
        {errors.length > 0 && (
          <ul className="text-sm font-semibold text-danger sm:col-span-6">
            {errors.map((e) => (
              <li key={e}>Fel: {e}</li>
            ))}
          </ul>
        )}
        <div className="flex gap-2 sm:col-span-6">
          <button type="submit" className="rounded-lg bg-ink px-4 py-1.5 font-semibold text-paper">
            Spara
          </button>
          <button type="button" onClick={onCancel} className="rounded-lg border-2 border-ink px-4 py-1.5 font-semibold">
            Avbryt
          </button>
        </div>
      </form>
    </li>
  );
}
