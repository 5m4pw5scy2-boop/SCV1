---
description: Fyll på Överlevs frågebank med nya frågor (med källor) som väntar på granskning
argument-hint: "[antal, standard 100]"
---

Fyll på frågebanken för spelet Överlev (mappen `overlev/`). Antal nya frågor: $ARGUMENTS (om inget anges: 100).
Skriv till användaren på svenska.

## 1. Läget just nu

Kör `cd overlev && npm run bank` och berätta kort:
- hur många dagar banken räcker utan upprepning och när första upprepningen kommer,
- vilka svårighetsgrader och kategorier som är tunnast.

## 2. Planera

Fördela de nya frågorna efter svårighetskurvan i `src/config.ts` (ungefär 15 % nivå 1, 20 % nivå 2,
22 % nivå 3, 22 % nivå 4 och 20 % nivå 5). Lägg fler frågor där banken är tunnast. Blanda alla elva
kategorier i `KATEGORIER` (`src/lib/types.ts`).

Läs `src/data/questions.json` först, så att du inte skriver en fråga som redan finns eller en fråga vars
svar står i en annan frågas faktatext.

## 3. Hitta frågor och svar på webben

Varje svar och varje källa ska komma från en webbsökning du gör nu, inte från minnet. Källan ska vara en
sida där talet faktiskt står (Wikipedia, myndigheter, SCB, NASA, uppslagsverk, officiella organisationer).

Reglerna gäller strikt:
1. Stabila svar. Om svaret kan ändras ska året stå i frågan ("… år 2025").
2. Ett vedertaget tal. Om källor är oense, skriv "enligt [källa]" i frågan eller välj en annan fråga.
3. Alltid en enhet ("i meter", "i år", "st") och ingen tvetydighet om vad som räknas.
4. Blandade storleksordningar: små tal, tusental, miljoner, miljarder.
5. Rimlig att uppskatta med sunt förnuft. Ingen expertkunskap.
6. Högst 15 ord i frågan.
7. Frågan får inte avslöja svaret och svaret ska inte vara ett uppenbart runt tal.
8. Inget stötande eller tragiskt (inga olyckor, krig med dödstal, sjukdomar och liknande).

Faktatexten ska vara en eller två korta meningar som är sanna och roliga, och den får inte avslöja svaret
på någon annan fråga i banken.

## 4. Kontrollera källorna

Skriv frågorna till en tillfällig fil utanför `src/`, till exempel `overlev/nya-fragor.json`. Filen ska
vara en JSON-lista med fälten `fraga`, `svar` (tal), `enhet`, `svarighet` (1–5), `kategori`, `kalla` och
`faktaText`.

Kör `npm run verifiera -- --fil nya-fragor.json`.
- OK: talet står på sidan nära frågans ord.
- OSÄKER eller SAKNAS: öppna sidan och kontrollera själv. Rätta svaret, byt källa eller stryk frågan.
  Talet kan stå i en annan enhet eller i ett annat format, och då räcker det att du har läst det själv.
- EJ NÅD: sidan gick inte att hämta. Byt källa.

## 5. Lägg till som "väntar"

Kör `npm run bank -- lagg-till nya-fragor.json` och sedan `npm run bank -- validera`. Rätta allt som
blir FEL. Ta bort den tillfälliga filen.

För frågor som du kontrollerade för hand i steg 4: lägg till dem i `scripts/kontrollerat-for-hand.json`
med deras nya id, `svar`, `kalla` och ett kort `citat` från källsidan. Gör det så att `npm run verifiera`
blir rent.

## 6. Visa granskningstabellen

Kör `npm run bank -- tabell --status väntar` och visa hela tabellen i svaret, med en länk till källan på
varje rad. Skriv under tabellen hur många dagar banken räcker om alla godkänns, och be användaren svara
med något av:
- **godkänn alla**
- **godkänn alla utom q0331, q0345** (stryk de id:n som inte ska med)
- **godkänn q0331, q0332** (bara de uppräknade)

Nämn också att frågorna kan granskas och redigeras på http://localhost:5173/admin när `npm run dev` körs.

## 7. När användaren har svarat

- "godkänn alla": `npm run bank -- godkann alla`
- "godkänn alla utom …": `npm run bank -- godkann alla --utom q0331,q0345`. Fråga om de strukna ska tas
  bort (`npm run bank -- ta-bort q0331,q0345`) eller ligga kvar som "väntar".
- uppräknade id:n: `npm run bank -- godkann q0331,q0332`

Kör sedan `npm run bank`, `npm test` och `npm run build`. Berätta hur länge banken räcker nu. Committa
`src/data/questions.json`, `src/data/historik.json` och `scripts/kontrollerat-for-hand.json`.

Ändra aldrig frågor som redan har visats i spelet (de står i `src/data/historik.json`) på ett sätt som
byter svar. Rätta i så fall genom att ta bort frågan och lägga till en ny.
