# SCV · Smart Charging Vending (prototyp)

Prototyp av en webbplats för att hyra powerbanks i barer i Göteborg, i stil med Naki.
Idén: barer får en gratis laddstation, gäster med låg batterinivå stannar kvar längre och baren får 25 % av hyrintäkterna.

![Översikt](mockups/scv-oversikt.png)

## Vad som finns

Sidan har två vyer som man växlar mellan uppe till höger:

- **För gäster**: startsida, karta över stationer med lediga powerbanks, så lånar du, pris och vanliga frågor.
- **För barer**: pitchen. En kväll med och utan laddstation, siffror från studier (med källor), en kalkyl där baren
  kan räkna på sin egen intäkt, vad som ingår och ett formulär för att boka ett möte.

Kartan är en förenklad, egenritad karta över centrala Göteborg. Den går att dra, zooma och filtrera
("Öppet nu", "Har lediga powerbanks"), och den visar läget en fredag 22:00 eller just nu.

## Öppna sidan

Öppna `index.html` i en webbläsare. Inget behöver installeras. Det går också att slå på GitHub Pages för repot.

## Struktur

```
index.html            Sidan (båda vyerna)
assets/style.css      Utseende, ljust och mörkt läge
assets/app.js         Karta, vyväxling, kalkyl och formulär
assets/stations.js    Exempelstationer och kartgeometri
mockups/              Mockup-bilder och bildprompter
```

## Vad som är exempel

- Barerna på kartan är påhittade och placerade i riktiga områden. Inga barer är partners ännu.
- Antal lediga powerbanks är fasta exempelvärden.
- Villkoren efter 24 timmar (20 kr per dygn, 299 kr efter 7 dygn) är ett förslag.
- Formuläret skickar ingenting.
- Kalkylens extraförsäljning bygger på antaganden som baren själv kan ändra.

## Källor i pitchen

1. LG-enkät 2016 med 2 000 smartphoneanvändare i USA, citerad i Chen m.fl., arXiv 2020:
   <https://arxiv.org/abs/2004.07662>
2. HMD Global-enkät med 2 000 användare, rapporterad av KTVU/Fox:
   <https://ktvu.com/news/more-than-half-of-smartphone-users-say-a-dead-battery-is-a-nightmare-scenario>
3. GfK-studie för ChargeItSpot, rapporterad av Sixteen:Nine 2016: <https://www.sixteen-nine.net/?p=11949>
   och Wharton Magazine: <https://magazine.wharton.upenn.edu/digital/chargeitspot-the-next-indispensable-retail-service/>

## Nästa steg för en riktig version

- Riktig karta (till exempel Leaflet med OpenStreetMap eller Mapbox).
- Koppling till stationernas API från leverantören, så att lediga powerbanks visas live.
- Betalning i webbläsaren (kort, Apple Pay, Google Pay) och automatisk debitering om en powerbank inte lämnas tillbaka.
- Formuläret kopplat till e-post eller ett CRM.
