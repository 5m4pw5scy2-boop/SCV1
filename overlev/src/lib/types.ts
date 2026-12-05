export type Status = 'godkänd' | 'väntar';

export interface Question {
  id: string;
  /** Frågan, max 15 ord. Enheten står i frågan ("i meter", "i år", "st"). */
  fraga: string;
  /** Rätt svar, alltid > 0. */
  svar: number;
  /** Kort enhet som visas efter talet, t.ex. "m", "år", "st". */
  enhet: string;
  /** 1 (lätt) till 5 (svår). */
  svarighet: number;
  kategori: string;
  /** URL till källan. */
  kalla: string;
  faktaText: string;
  /** Datum då svaret kontrollerades mot källan (ÅÅÅÅ-MM-DD). */
  kontrollerad: string;
  status: Status;
}

/** Låst historik: datum -> fråge-id:n som visades den dagen. */
export type History = Record<string, string[]>;

export const KATEGORIER = [
  'Människokroppen',
  'Djur och natur',
  'Rymden',
  'Jorden och geografi',
  'Historia',
  'Teknik',
  'Vardagssaker',
  'Mat',
  'Sport och rekord',
  'Kultur och pop',
  'Ekonomi och världsrekord',
] as const;
