/**
 * API för granskningssidan /admin. Finns bara när `npm run dev` körs
 * (apply: 'serve'), så det kommer aldrig med i den publicerade sajten.
 *
 *   GET  /admin-api/fragor      -> { fragor, kategorier, status }
 *   POST /admin-api/godkann     { ids: string[] }
 *   POST /admin-api/ta-bort     { ids: string[] }
 *   POST /admin-api/uppdatera   { id: string, andringar: Partial<Question> }
 *
 * Alla ändringar går via scripts/bankfil.ts, som låser historiken först.
 * Filen laddas av vite.config.ts med server.ssrLoadModule, så att Vite
 * sköter TypeScript-importerna.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { approve, bankStatus, readBank, removeQuestions, updateQuestion, validate } from './scripts/bankfil';
import { KATEGORIER, type Question } from './src/lib/types';

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as T;
}

function snapshot() {
  const bank = readBank();
  return {
    fragor: bank.map((q) => ({ ...q, problem: validate(q, bank.filter((o) => o.id !== q.id)) })),
    kategorier: KATEGORIER,
    status: bankStatus(bank),
  };
}

/** Hanterar ett anrop under /admin-api. */
export async function handleAdminApi(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const path = (req.url ?? '').split('?')[0];
    if (req.method === 'GET' && path === '/fragor') return send(res, 200, snapshot());
    if (req.method !== 'POST') return send(res, 405, { fel: 'Bara GET och POST' });

    if (path === '/godkann') {
      const { ids } = await readJson<{ ids: string[] }>(req);
      return send(res, 200, { klara: approve(ids), ...snapshot() });
    }
    if (path === '/ta-bort') {
      const { ids } = await readJson<{ ids: string[] }>(req);
      return send(res, 200, { klara: removeQuestions(ids), ...snapshot() });
    }
    if (path === '/uppdatera') {
      const { id, andringar } = await readJson<{ id: string; andringar: Partial<Question> }>(req);
      const result = updateQuestion(id, andringar);
      return send(res, result.fel.length ? 400 : 200, { ...result, ...snapshot() });
    }
    return send(res, 404, { fel: 'Okänd adress' });
  } catch (e) {
    return send(res, 500, { fel: e instanceof Error ? e.message : String(e) });
  }
}
