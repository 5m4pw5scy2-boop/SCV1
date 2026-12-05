/**
 * Verktyg för frågebanken.
 *
 *   npm run bank                                # status: hur länge banken räcker
 *   npm run bank -- validera                    # kontrollera alla frågor mot reglerna
 *   npm run bank -- tabell [--status väntar]    # granskningstabell i markdown
 *   npm run bank -- lagg-till nya.json          # lägg till frågor som "väntar"
 *   npm run bank -- godkann alla [--utom q0331,q0340]
 *   npm run bank -- godkann q0331,q0332
 *   npm run bank -- ta-bort q0331,q0332
 *   npm run bank -- las                         # lås historiken fram till i morgon
 *
 * Filen till lagg-till är en JSON-lista med fälten fraga, svar, enhet,
 * svarighet, kategori, kalla och faktaText (id, status och datum sätts här).
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatNumber } from '../src/lib/parse';
import type { Question } from '../src/lib/types';
import {
  addPending,
  approve,
  bankStatus,
  lockOnly,
  readBank,
  removeQuestions,
  validateAll,
  type NewQuestion,
} from './bankfil';

const [cmd = 'status', ...rest] = process.argv.slice(2);

function flag(name: string): string | undefined {
  const i = rest.indexOf(`--${name}`);
  return i === -1 ? undefined : rest[i + 1];
}

function idList(s: string | undefined): string[] {
  return (s ?? '')
    .split(/[\s,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function cell(s: string): string {
  return s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function table(questions: Question[]): string {
  const rows = questions.map(
    (q) =>
      `| ${q.id} | ${cell(q.fraga)} | ${formatNumber(q.svar)} ${cell(q.enhet)} | ${q.svarighet} | ${cell(q.kategori)} | [${new URL(q.kalla).hostname.replace(/^www\./, '')}](${q.kalla}) |`,
  );
  return ['| id | Fråga | Svar | Sv. | Kategori | Källa |', '|---|---|---|---|---|---|', ...rows].join('\n');
}

function printStatus() {
  const s = bankStatus();
  console.log(`Frågebanken ${s.idag}`);
  console.log(`  Godkända: ${s.godkanda}   Väntar på granskning: ${s.vantar}\n`);
  console.log('  Svårighet  Godkända  Väntar  Per dag  Räcker (dagar)');
  for (const [lvl, v] of Object.entries(s.perSvarighet)) {
    const days = v.perDag ? Math.floor(v.godkanda / v.perDag) : 0;
    console.log(`  ${lvl.padStart(9)}  ${String(v.godkanda).padStart(8)}  ${String(v.vantar).padStart(6)}  ${String(v.perDag).padStart(7)}  ${String(days).padStart(14)}`);
  }
  console.log('\n  Kategori                    Godkända  Väntar');
  for (const [k, v] of Object.entries(s.perKategori)) {
    console.log(`  ${k.padEnd(26)}  ${String(v.godkanda).padStart(8)}  ${String(v.vantar).padStart(6)}`);
  }
  console.log(
    `\n  Banken räcker ${s.dagarUtanUpprepning} dagar utan att någon fråga upprepas` +
      (s.forstaUpprepning ? ` (första upprepningen ${s.forstaUpprepning}).` : '.'),
  );
  if (s.vantar) console.log(`  Om alla väntande godkänns: ${s.dagarOmAllaGodkanns} dagar.`);
  console.log(
    `  För att ingen fråga ska komma tillbaka inom 60 dagar behövs ${formatNumber(s.behovForFullRegel)} godkända frågor.` +
      '\n  Tills dess återanvänds de frågor som visades för längst sedan.',
  );
}

switch (cmd) {
  case 'status':
    printStatus();
    break;

  case 'validera': {
    const bank = readBank();
    const problems = validateAll(bank);
    let errors = 0;
    for (const [id, p] of problems) {
      for (const f of p.fel) console.log(`FEL      ${id}  ${f}`);
      for (const v of p.varningar) console.log(`VARNING  ${id}  ${v}`);
      errors += p.fel.length;
    }
    console.log(`\n${bank.length} frågor, ${errors} fel, ${[...problems.values()].reduce((n, p) => n + p.varningar.length, 0)} varningar.`);
    if (errors) process.exit(1);
    break;
  }

  case 'tabell': {
    const status = flag('status');
    const bank = readBank().filter((q) => !status || q.status === status);
    console.log(table(bank));
    break;
  }

  case 'lagg-till': {
    const file = rest.find((r) => !r.startsWith('--'));
    if (!file) throw new Error('Ange en JSON-fil: npm run bank -- lagg-till nya.json');
    const incoming = JSON.parse(readFileSync(resolve(file), 'utf8')) as NewQuestion[];
    const { added, errors } = addPending(incoming);
    for (const e of errors) console.log(`AVVISAD  "${e.fraga}": ${e.fel.join('; ')}`);
    console.log(`${added.length} frågor tillagda som "väntar"${added.length ? ` (${added[0].id}–${added[added.length - 1].id})` : ''}.`);
    if (added.length) console.log('\n' + table(added));
    break;
  }

  case 'godkann': {
    const target = rest.find((r) => !r.startsWith('--') && r !== flag('utom'));
    if (!target) throw new Error('Ange "alla" eller id:n: npm run bank -- godkann alla');
    const ids = target === 'alla' ? 'alla' : idList(target);
    const done = approve(ids, idList(flag('utom')));
    console.log(`${done.length} frågor godkända.`);
    printStatus();
    break;
  }

  case 'ta-bort': {
    const removed = removeQuestions(idList(rest[0]));
    console.log(`${removed.length} frågor borttagna${removed.length ? `: ${removed.join(', ')}` : ''}.`);
    break;
  }

  case 'las': {
    const history = lockOnly();
    const days = Object.keys(history).sort();
    console.log(`Historiken är låst för ${days.length} dagar (${days[0] ?? '–'} till ${days[days.length - 1] ?? '–'}).`);
    break;
  }

  default:
    console.log('Okänt kommando. Se kommentaren överst i scripts/bank.ts.');
    process.exit(1);
}
