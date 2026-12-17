# Byggeplassen 🏗️

Del av [Barnespill](../README.md).

Et rolig byggespill for små barn. Maskinene jobber sakte, så barnet rekker å se hva som skjer og hva det selv har satt i gang. Barnet trykker på skjermen, og så gjør maskinen én ting.

## Slik bygger du
1. **Velg bygg:** hus, høyhus, låve, butikk (med markise, varer i vinduet og skilt) eller fyrtårn (med stripete tårn og et lys som sveiper rundt når det er ferdig).
2. **⛏️ Grave:** gravemaskinen graver hullet til grunnmuren skuffe for skuffe og tømmer jorda i lastebilen. Når lastebilen er full, trykker barnet på den, og den kjører bort jorda.
3. **🪣 Betong:** betongbilen rygger inn («pip, pip»), og hvert trykk heller betong i hullet til grunnmuren er full. Så tørker den i sola.
4. **🏗️ Kran:** en lastebil kommer med én del om gangen, for eksempel en etasje, taket eller pipa. Hvert trykk får kranen til å løfte delen og sette den på plass. Delen svinger litt i tauet.
5. **🎨 Male:** barnet velger farge fra malingsbøttene og kan prøve så mange farger det vil. Trykk ✓ når det er ferdig.
6. **🪟 Vinduer:** barnet trykker på bygget for å sette inn vinduer og dør, ett om gangen.
7. **Ferdig:** lyset skrus på, det vokser opp et tre og blomster, og dyrefamilien flytter inn. 🎉

Husene du bygger blir stående. Med **Bygg mer** kjører du videre til en ny tomt, så gata blir lengre og lengre. Gata lagres på enheten.

- Spillet kan ikke tapes, og det er ingen tidsfrist.
- Hvis barnet ikke trykker på en stund, viser en hånd 👆 hvor det skal trykke.
- Trykker barnet på en maskin som er opptatt, tuter den.
- Spillet leser opp hintene hvis enheten har en norsk stemme. Det kan skrus av i pausemenyen.
- I pausemenyen kan du også starte bygget på nytt eller rive hele gata (**Ny gate**).

## Spille på iPhone, iPad og Android (også offline)
Spillet er en installerbar webapp (PWA) uten eksterne avhengigheter. All grafikk og lyd lages med kode. Åpne `…/barnespill/byggeplassen/` én gang med nett og legg spillet til på Hjem-skjermen. Etter det virker det også i flymodus. Spillet fungerer best på tvers (landskap).

## Filer
- `index.html`: menyer og knapper
- `style.css`: utseende
- `game.js`: spillets gang, tegning av maskiner og bygg, og lyd
- `sw.js`: service worker for offline-bruk. **Kjør `node tools/cache-versions.js` fra rota** når du endrer filene.
- `manifest.webmanifest` og `icons/`: app-ikon og installasjon
- `tools/make-icons.js`: lager ikonene på nytt (`node tools/make-icons.js`)
- `tools/test.js`: spiller gjennom et helt bygg automatisk og tar skjermbilder (`node tools/test.js hus`)

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/byggeplassen/.

## Tale
Spillet forteller hva som skjer. Det bruker taleklipp i `voice/` når de finnes, ellers enhetens egen norske stemme (bare `nb`/`no`/`nn`). Knappen «Stemme på/av» slår talen av og på.

Klippene lages med Piper og den norske stemmen «talesyntese», i rolig tempo for barn på 4–6 år:

```sh
pip install piper-tts                 # og ffmpeg
node tools/phrases.js                 # lager lista over alt spillet sier (tools/phrases.json)
node tools/make-voice-piper.js        # lager klippene som mangler
node tools/phrases.js                 # legger klippene inn i voice.js og sw.js
```

Ord som Piper uttaler feil, rettes med lydskrift i ordlista i `tools/uttale.json`. Der kan et klipp også få en annen opplesing enn teksten på skjermen. Lytt gjennom nye klipp før de tas i bruk (se `CLAUDE.md`), og kjør `node tools/cache-versions.js` fra rota. `node tools/test.js [hus|hoyhus|lave|butikk|fyrtarn]` sjekker at alt spillet sier står i `tools/phrases.json`.
