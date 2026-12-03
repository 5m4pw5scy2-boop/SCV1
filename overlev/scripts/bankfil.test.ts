import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/config';
import { getDailyQuestions } from '../src/lib/daily';
import type { Question } from '../src/lib/types';
import { nextId, readBank, readHistory, validate, validateAll } from './bankfil';

const base: Question = {
  id: 'q9001',
  fraga: 'Hur lång är Göta älv, i kilometer?',
  svar: 93,
  enhet: 'km',
  svarighet: 4,
  kategori: 'Jorden och geografi',
  kalla: 'https://sv.wikipedia.org/wiki/G%C3%B6ta_%C3%A4lv',
  faktaText: 'Älven rinner från Vänern till Göteborg.',
  kontrollerad: '2026-12-03',
  status: 'väntar',
};

describe('validate', () => {
  it('godtar en korrekt fråga', () => {
    expect(validate(base)).toEqual({ fel: [], varningar: [] });
  });

  it('hittar regelbrott', () => {
    const p = validate({
      ...base,
      id: 'x1',
      fraga: 'Detta är en alldeles för lång fråga som har betydligt fler än femton ord i sig själv?',
      svar: 0,
      enhet: '',
      svarighet: 6,
      kategori: 'Påhittad',
      kalla: 'inte en adress',
      faktaText: '',
      kontrollerad: '2026-13-40',
      status: 'okänd' as Question['status'],
    });
    expect(p.fel).toHaveLength(10);
  });

  it('hittar dubbletter av id och fråga', () => {
    const p = validate(base, [{ ...base }]);
    expect(p.fel).toContain('id q9001 finns redan');
    expect(p.fel).toContain('samma fråga finns redan');
  });

  it('varnar när frågan avslöjar svaret eller svaret är ett jämnt tiotal', () => {
    expect(validate({ ...base, fraga: 'Är Göta älv 93 kilometer lång?' }).varningar).toContain('frågan innehåller svaret');
    expect(validate({ ...base, svar: 1000 }).varningar).toHaveLength(1);
  });

  it('räknar fram nästa id', () => {
    expect(nextId([{ ...base, id: 'q0009' }, { ...base, id: 'q0327' }])).toBe('q0328');
  });
});

describe('frågebanken', () => {
  const bank = readBank();

  it('har minst 300 godkända frågor utan fel', () => {
    expect(bank.filter((q) => q.status === 'godkänd').length).toBeGreaterThanOrEqual(300);
    const errors = [...validateAll(bank)].filter(([, p]) => p.fel.length).map(([id, p]) => `${id}: ${p.fel.join(', ')}`);
    expect(errors).toEqual([]);
  });

  it('har frågor på alla svårighetsgrader', () => {
    for (let s = 1; s <= 5; s++) expect(bank.filter((q) => q.svarighet === s).length).toBeGreaterThan(30);
  });

  it('ger 40 olika frågor i dag och följer kurvan', () => {
    const qs = getDailyQuestions(CONFIG.forstaSpeldag, bank, readHistory(), CONFIG);
    expect(qs).toHaveLength(CONFIG.fragorPerDag);
    expect(new Set(qs.map((q) => q.id)).size).toBe(CONFIG.fragorPerDag);
    expect(qs.map((q) => q.svarighet)).toEqual([...CONFIG.svarighetsKurva]);
  });
});
