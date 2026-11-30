# Labyrinten 🧩

Del av [Barnespill](../README.md).

Et tegnespill for barn: finn veien gjennom labyrinten ved å tegne med fingeren (eller musa). Spillet sjekker ikke om veien er riktig – det kan barnet eller en voksen gjøre selv.

- **Velg vanskelighet** (🔄 Ny): 🐣 Veldig lett, 🐥 Lett, 🦊 Middels, 🦁 Vanskelig og 🐉 Supervanskelig. Hver gang lages en ny, tilfeldig labyrint, og en ny figur som skal finne noe (🐭 → 🧀, 🐰 → 🥕, 🚗 → 🏠 …).
- **Tegn** med seks farger. Grønn pil viser inngangen, gul pil utgangen.
- **🧽 Viskelær** visker bort det du drar over, **↩️ Angre** tar bort siste strek, og **🗑️ Visk ut alt** tømmer arket (kan også angres).
- **💡 Fasit** viser riktig vei – fint for voksne som vil sjekke.
- Labyrinten tilpasser seg skjermen, både stående og liggende. Snur du skjermen før du har tegnet, lages en ny som passer bedre.
- Vanskelighetsgraden huskes på enheten. På tastatur angrer Ctrl/⌘+Z.

Spillet er en webapp (PWA) som virker uten nett og kan legges til på Hjem-skjermen, som de andre spillene.

## Utvikling
- `node tools/test.js` – tester alle nivåer, tegning, viskelær, angre, fasit og offline i Chromium (skjermbilder i `screenshots/`).
- `node tools/make-icons.js` – lager app-ikonene på nytt.
