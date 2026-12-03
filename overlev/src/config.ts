/**
 * Alla spelkonstanter samlade på ett ställe, så att balansen kan justeras
 * utan att röra spellogiken. Ändringar här slår igenom i spelet, i
 * simuleringen och i testerna (testerna läser värdena härifrån).
 */
export interface Config {
  startLiv: number;
  maxLiv: number;
  sekunderPerFraga: number;
  fragorPerDag: number;
  skadeFaktor: number;
  maxSkada: number;
  traffGrans: number;
  traffBonus: number;
  tidSlutSkada: number;
  skickaSvarVidTidSlut: boolean;
  nollGissningFaktor: number;
  forstaSpeldag: string;
  ingenUpprepningDagar: number;
  svarighetsKurva: readonly number[];
  historikDagar: number;
  minRiktigaResultat: number;
  simulering: {
    spelare: number;
    sigmaPerSvarighet: Record<number, number>;
    skicklighetsSpridning: number;
    tidSlutAndel: number;
  };
  delning: { gronMax: number; gulMax: number; sajt: string };
}

export const CONFIG: Config = {
  // ---------------------------------------------------------------- Liv
  /** Liv vid start. */
  startLiv: 100,
  /** Livet kan aldrig bli högre än så här (gäller även bonusen). */
  maxLiv: 100,

  // ---------------------------------------------------------------- Tid
  /** Sekunder per fråga. */
  sekunderPerFraga: 15,
  /** Antal frågor i dagens lista. */
  fragorPerDag: 40,

  // -------------------------------------------------------------- Skada
  // fel = |log10(gissning / rättSvar)|
  // skada = min(maxSkada, round(skadeFaktor × fel))
  skadeFaktor: 35,
  maxSkada: 40,
  /** Inom så här stor andel av rätt svar räknas som "Spot on!" (0,05 = 5 %). */
  traffGrans: 0.05,
  /** Liv tillbaka vid "Spot on!". */
  traffBonus: 5,
  /** Skada när tiden tar slut eller svaret är tomt. */
  tidSlutSkada: 35,
  /**
   * Om tiden tar slut medan det står ett tal i fältet skickas talet som svar.
   * Sätt till false för att i stället alltid ge tidSlutSkada när tiden tar slut.
   */
  skickaSvarVidTidSlut: true,
  /** Gissningen 0 eller negativt tal räknas som rättSvar × denna faktor. */
  nollGissningFaktor: 1 / 1000,

  // ------------------------------------------------------------- Urval
  /** Första speldagen (spel #1). Datum i Europe/Stockholm. */
  forstaSpeldag: '2026-12-03',
  /** En fråga får inte återkomma inom så här många dagar. */
  ingenUpprepningDagar: 60,
  /**
   * Svårighetskurva: svårighetsgrad (1–5) för fråga 1, 2, 3 … 40.
   * Fördelning: 6 st 1:or, 8 st 2:or, 9 st 3:or, 9 st 4:or, 8 st 5:or.
   * Banken bör ha ungefär samma proportioner.
   */
  svarighetsKurva: [
    1, 1, 1, 1, 1, 1,
    2, 2, 2, 2, 2, 2, 2, 2,
    3, 3, 3, 3, 3, 3, 3, 3, 3,
    4, 4, 4, 4, 4, 4, 4, 4, 4,
    5, 5, 5, 5, 5, 5, 5, 5,
  ],
  /** Hur många dagar bakåt den låsta historiken sparas (historik.json). */
  historikDagar: 120,

  // ------------------------------------------------------- Placering
  /** Minsta antal riktiga resultat innan den riktiga kurvan visas. */
  minRiktigaResultat: 30,
  simulering: {
    /** Antal simulerade spelare. */
    spelare: 10_000,
    /**
     * Spridning (standardavvikelse i log10) i gissningarna per svårighetsgrad.
     * 0,30 betyder att en typisk gissning ligger ungefär en faktor 2 fel.
     * Med de här värdena överlever en typisk simulerad spelare runt 10 frågor.
     */
    sigmaPerSvarighet: { 1: 0.3, 2: 0.42, 3: 0.55, 4: 0.68, 5: 0.8 },
    /** Hur mycket spelarnas skicklighet varierar (log-normal multiplikator på sigma). */
    skicklighetsSpridning: 0.35,
    /** Andel frågor där en simulerad spelare inte hinner svara. */
    tidSlutAndel: 0.03,
  },

  // ---------------------------------------------------------- Delning
  delning: {
    /** 🟩 om skadan är högst så här mycket (Spot on räknas alltid som 🟩). */
    gronMax: 8,
    /** 🟨 om skadan är högst så här mycket, annars 🟥. */
    gulMax: 20,
    /** Adressen som står sist i delningstexten. */
    sajt: 'overlev.se',
  },
};
