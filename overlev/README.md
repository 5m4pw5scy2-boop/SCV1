# Fermi

Ett dagligt frågespel på svenska. Alla svar är tal. Du börjar med 100 liv och förlorar fler ju längre
ifrån du gissar. Resultatet är hur många frågor du överlevde. Alla spelar samma 40 frågor varje dag.
Spelet har ingen inloggning och är byggt för mobilen först.

## Kom igång

```bash
cd overlev
npm install
npm run dev
```

Spelet: http://localhost:5173. Granskningssidan för frågor: http://localhost:5173/admin (bara i
utvecklingsläge). I utvecklingsläge går det att spela en annan dag med `?datum=2026-12-24`.

| Kommando | Vad det gör |
|---|---|
| `npm run dev` | Startar spelet och /admin lokalt |
| `npm test` | Kör testerna (skada, dagens urval, sifferinmatning, simulering, delning och frågebanken) |
| `npm run build` | Bygger den statiska sajten till `dist/` |
| `npm run artefakt` | Bygger hela spelet till en enda fil, `dist-artefakt/index.html`, som går att öppna direkt eller publicera som artefakt |
| `npm run bank` | Visar hur länge frågebanken räcker |
| `npm run bank -- validera` | Kontrollerar alla frågor mot reglerna |
| `npm run bank -- tabell --status väntar` | Granskningstabell i markdown |
| `npm run bank -- godkann alla --utom q0331,q0340` | Godkänner väntande frågor |
| `npm run verifiera` | Hämtar källorna och kontrollerar att svaret står där |

## Var saker finns

| Fil | Innehåll |
|---|---|
| `src/config.ts` | Alla spelkonstanter: liv, tid, skadeformel, svårighetskurva, simulering och delning |
| `src/data/questions.json` | Frågebanken |
| `src/data/historik.json` | Låsta dagar, så att en ändrad bank inte ändrar frågor som redan har spelats |
| `src/lib/` | Spellogik utan React: skada, dagens urval, sifferparsning, simulering, delning och Supabase |
| `src/components/`, `src/game/` | Skärmarna och spelets tillstånd |
| `scripts/` | Verktyg för frågebanken och källkontrollen |
| `supabase/schema.sql` | Tabell, rättigheter och funktion för den riktiga kurvan |
| `../.claude/commands/fyll-pa.md` | Claude Code-kommandot `/fyll-pa` |

## Fyll på frågor varje vecka

1. Öppna repot i Claude Code och skriv `/fyll-pa` (eller `/fyll-pa 50` för ett annat antal).
2. Claude visar hur länge banken räcker, söker upp nya frågor med källor på webben, kontrollerar källorna
   och lägger till frågorna med status "väntar".
3. Du får en granskningstabell. Svara **godkänn alla**, **godkänn alla utom q0331, q0345** eller
   **godkänn q0331, q0332**. Du kan också granska och redigera på http://localhost:5173/admin.
4. Committa och pusha. Vercel publicerar den nya versionen automatiskt.

Bara frågor med status "godkänd" kommer med i spelet. Innan banken ändras låses historiken fram till och
med i morgon, så dagens och morgondagens frågor ändras inte av en uppdatering.

**Om regeln om 60 dagar:** spelet använder 40 frågor om dagen, så det krävs 2 440 godkända frågor för att
ingen fråga ska komma tillbaka inom 60 dagar. Med dagens 327 frågor räcker banken i 8 dagar utan
upprepning. Därefter återanvänds de frågor som visades för längst sedan, ungefär var åttonde dag.
Med 100 nya frågor i veckan håller regeln helt efter ungefär 21 veckor.

## Koppla Supabase (för den riktiga kurvan)

Spelet fungerar utan Supabase. Då visas en simulerad kurva med 10 000 spelare, tydligt märkt
"Simulerad". När minst 30 riktiga resultat har kommit in för en dag visas den riktiga kurvan i stället.

1. Skapa ett gratis projekt på https://supabase.com och välj en region i Europa.
2. Öppna **SQL Editor**, klistra in hela `supabase/schema.sql` och klicka **Run**.
   Filen skapar tabellen `results` och funktionen `dagens_fordelning`. Besökare kan bara lägga till sitt
   eget resultat för i dag, ett per enhet och dag. De kan inte läsa, ändra eller ta bort några rader, och
   funktionen lämnar bara ut summor (hur många som klarade 0, 1, 2 … frågor).
3. Klicka **Connect** överst i projektet (eller gå till **Project Settings**) och kopiera
   - Project URL, till exempel `https://abcdefgh.supabase.co`
   - Publishable key (`sb_publishable_…`), eller den äldre anon-nyckeln (`eyJ…`).
   Använd aldrig secret- eller service_role-nyckeln i spelet.
4. Skapa filen `overlev/.env.local` för att testa lokalt:
   ```
   VITE_SUPABASE_URL=https://abcdefgh.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   ```
   Starta om `npm run dev`, spela klart en omgång och kontrollera i Supabase under **Table Editor →
   results** att raden kom in.

Antal spelare per dag kan du se i SQL Editor:

```sql
select datum, count(*) as spelare, round(avg(overlevda), 1) as snitt
from public.results group by datum order by datum desc;
```

## Publicera på Vercel

1. Logga in på https://vercel.com med ditt GitHub-konto och välj **Add New → Project**.
2. Importera repot `SCV1`.
3. Under **Root Directory**, klicka **Edit** och välj `overlev`. Vercel känner igen Vite, och
   `vercel.json` anger byggkommandot och mappen `dist`.
4. Under **Environment Variables**, lägg till `VITE_SUPABASE_URL` och `VITE_SUPABASE_ANON_KEY` (för
   Production och Preview). Hoppa över steget om du inte använder Supabase än.
5. Klicka **Deploy**.
6. Egen domän: **Settings → Domains**, lägg till till exempel `fermi.se` och lägg in de DNS-poster som
   Vercel visar hos din domänleverantör.

Bra att veta:

- Vercel publicerar huvudgrenen (oftast `main`) som produktion. Andra grenar blir förhandsversioner med
  egen adress. Slå ihop grenen till `main` när du vill publicera, eller byt produktionsgren under
  **Settings → Git**.
- `VITE_`-variabler bakas in när sajten byggs. Om du ändrar dem måste du bygga om: **Deployments →
  … → Redeploy**.
- Dagen räknas i svensk tid (Europe/Stockholm) i spelarens webbläsare, så alla får nya frågor vid
  midnatt svensk tid.
- Sajten är statisk och frågebanken ligger i JavaScript-filen. Den som letar i källkoden kan alltså hitta
  svaren. Det är rimligt för ett vardagsspel, men gör det inte till en tävling med priser.
