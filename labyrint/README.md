# Labyrinten 🧩

Del av [Barnespill](../README.md).

Et tegnespill for barn: finn veien gjennom labyrinten ved å tegne med fingeren (eller musa). Spillet stopper ikke feil streker, men når hele veien fra start til mål er tegnet, roser det barnet.

- **Velg vanskelighet** (🔄 Ny): 🐣 Veldig lett, 🐥 Lett, 🦊 Middels, 🦁 Vanskelig og 🐉 Supervanskelig. Hver gang lages en ny, tilfeldig labyrint, og en ny figur som skal finne noe (🐭 → 🧀, 🐰 → 🥕, 🚗 → 🏠 …).
- **Tegn** med seks farger. Grønn pil viser inngangen, gul pil utgangen.
- **🧽 Viskelær** visker bort det du drar over, **↩️ Angre** tar bort siste strek, og **🗑️ Visk ut alt** tømmer arket (kan også angres).
- **💡 Fasit** viser riktig vei – fint for voksne som vil sjekke.
- Labyrinten tilpasser seg skjermen, både stående og liggende. Snur du skjermen før du har tegnet, lages en ny som passer bedre.
- Vanskelighetsgraden huskes på enheten. På tastatur angrer Ctrl/⌘+Z.

Spillet er en webapp (PWA) som virker uten nett og kan legges til på Hjem-skjermen, som de andre spillene.

## Tale
Spillet snakker, så barn som ikke kan lese, forstår hva de skal gjøre. Det sier én kort setning om gangen:
- spørsmålet om vanskelighet (første trykk på startskjermen, og når 🔄 Ny trykkes),
- hvem som skal finne hva når en ny labyrint lages («Hjelp musa å finne osten!»),
- hvordan man tegner, hvis barnet ikke har begynt etter ni sekunder,
- ros når hele veien er tegnet («Hurra! Musa fant osten!»),
- hva 🧽, ↩️, 🗑️ og 💡 gjør, bare første gang de brukes.

Spillet bruker taleklipp i `voice/` når de finnes, ellers enhetens egen norske stemme (bare `nb`/`no`/`nn`). Knappen 🗣️/🤐 oppe til høyre på startskjermen slår talen av og på.

Klippene lages med Piper og den norske stemmen «talesyntese», i rolig tempo for barn på 4–6 år:

```sh
pip install piper-tts                 # og ffmpeg
node tools/phrases.js                 # lager lista over alt spillet sier (tools/phrases.json)
node tools/make-voice-piper.js        # lager klippene som mangler
node tools/phrases.js                 # legger klippene inn i voice.js og sw.js
```

Ord som Piper uttaler feil, rettes med lydskrift i ordlista i `tools/uttale.json`. Lytt gjennom nye klipp før de tas i bruk (se `CLAUDE.md`), og kjør `node tools/cache-versions.js` fra rota. `node tools/test.js` sjekker at alt spillet sier står i `tools/phrases.json`, og at klippene finnes og er med i `sw.js`.

## Utvikling
- `node tools/test.js` – tester alle nivåer, tegning, viskelær, angre, fasit, tale og offline i Chromium (skjermbilder i `screenshots/`). Er porten opptatt: `PORT=8167 node tools/test.js`.
- `node tools/make-icons.js` – lager app-ikonene på nytt.
