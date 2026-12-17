# ✏️ Skriveleken

Et spill der barn på 4–6 år lærer å skrive. Blyanten viser hvordan, og barnet skriver over strekene med fingeren
(eller Apple Pencil). Alt spillet ber om blir lest opp, så barn som ikke kan lese kan spille selv. Ingen tidspress.

## Lekene
| Lek | Hva barnet lærer |
|---|---|
| 🐝 **Streker** | Forøvelser: følg streken så bien kommer til blomsten. Rette streker, bølger, buer, sikksakk, slott, løkker og spiral. |
| **ABC – Store bokstaver** | Alle 29 bokstavene A–Å. Velg en bokstav i oversikten, eller gå videre i alfabetet. Etterpå: «A som i ape» med bilde. |
| **abc – Små bokstaver** | De samme bokstavene, små, på skrivelinjer med plass til streker over og under linja. |
| 🐱 **Skriv ord** | Et bilde og et ord (IS, SOL, KATT, BJØRN …). Barnet skriver én bokstav om gangen, og ordet øverst fylles ut. |
| ✏️ **Navnet mitt** | En voksen skriver inn navnet, så skriver barnet det. Navnet huskes. ✎ bytter navn. |
| 🖍️ **Tavla** | Fri skriving og tegning med kritt i fem farger, viskelær og «visk ut alt». Flere fingre samtidig. |

## Slik lærer spillet bort
- **Riktig retning og rekkefølge**: grønn prikk med nummer viser hvor hver strek begynner, og piler viser veien.
  Streken fylles bare med farge når fingeren følger den riktig vei. Begynner barnet et annet sted, blinker prikken og Blyanten sier «Begynn ved den grønne prikken».
- **Blyanten viser først**: en liten blyant skriver bokstaven før barnet prøver. 👀 viser den igjen. Blyanten kan også trykkes på for å høre oppgaven igjen.
- **Mindre hjelp etter hvert** (nivå 1–5 for hver lek): fra tykk strek med mange piler, via prikker, til svake prikker og bare startpunktet.
  Tre bokstaver skrevet nøyaktig gir et nivå opp, og to runder der fingeren ofte er langt unna streken gir et nivå ned. Nivået huskes på enheten.
- Man kan løfte fingeren og fortsette der man slapp. Neste strek kan skrives uten å løfte fingeren når den begynner der forrige sluttet.
- Fem bokstaver (eller streker, tre ord, ett navn) gir en stjerne ⭐ og en liten fest. Bokstaver man har skrevet får en stjerne i oversikten.

## Bokstavene
Bokstavene ligger i `game.js` (`UPPER` og `LOWER`) som SVG-stier, én per strek, i den rekkefølgen og retningen de skrives
(ovenfra og ned, fra venstre mot høyre, rundinger mot klokka). Store bokstaver går fra y=0 til grunnlinja y=100.
Små bokstaver har x-høyden ved y=50 og går ned til y=136 under linja.

## Tale
Spillet bruker taleklipp i `voice/` når de er tatt i bruk (lista i `voice.js`), og ellers enhetens egen norske stemme (bare stemmer med `lang` nb/no/nn).
Klippene lages med Piper sin norske stemme:
```
pip install piper-tts      # og ffmpeg
node tools/phrases.js && node tools/make-voice-piper.js
```
Nye klipp skal lyttes gjennom før de tas i bruk. Når de er godkjent: `node tools/phrases.js --ta-i-bruk`, og kjør `node tools/cache-versions.js` fra rota.
Uttale kan rettes i `tools/uttale.json` (samme format som i Tallmonsteret).

## Verktøy
- `node skriveleken/tools/test.js` – sjekker at alle 58 bokstavene kan skrives ferdig (og ikke baklengs), spiller alle lekene på flere skjermstørrelser og tar skjermbilder i `screenshots/`.
- `node skriveleken/tools/make-icons.js` – tegner app-ikonene.
