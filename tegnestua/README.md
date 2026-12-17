# Tegnestua 🖍️

Del av [Barnespill](../README.md).

Fem tegnespill i én app, for barn fra omtrent 3–6 år som elsker å tegne. Det er ingen tid, ingen poeng og ingenting man kan gjøre feil. Alle knappene er bilder, og en norsk stemme forteller hva man kan gjøre, så barnet trenger ikke å kunne lese. Flere fingre kan tegne samtidig, så to barn kan tegne på samme nettbrett.

## Spillene

| Spill | Hva man gjør |
|---|---|
| 🖍️ Tegn fritt | Blankt ark. Pensel 🖌️, glitter ✨, stempler (⭐ ❤️ 🦋 🐱 🚗 …) og viskelær 🧽, i tre tykkelser. |
| 🎨 Fargelegg | 12 bilder (sommerfugl, fisk, hus, bil, blomst, katt, rakett, is, seilbåt, regnbue, juletre og dinosaur). Trykk på et felt for å fylle det, eller tegn med fingeren. Fargen holder seg alltid innenfor feltet man startet i, så det blir pent også for små hender. Når alle feltene har fått farge, blir det konfetti. |
| ✨ Trylletegning | Mørkt ark med speil: det man tegner, kommer flere steder samtidig. Velg sommerfugl 🦋 (2 speilbilder), blomst 🌸 (6) eller snøkrystall ❄️ (12). |
| 🔢 Prikk til prikk | 10 figurer med 4–14 prikker. Trykk på tallene i rekkefølge, eller dra fingeren fra prikk til prikk. Hvert tall blir lest opp, og neste prikk blinker gult. Til slutt blir figuren til et bilde: «Det ble en fisk!» |
| 🐟 Levende tegning | En liten verden med himmel, land og hav. Trykk på 🐦, 🚗 eller 🐟 og tegn noe. Når man trykker ✅, begynner tegningen å fly, gå eller svømme. Trykk på en tegning, så hopper den. Med svampen 🧽 kan man ta bort tegninger. Det er plass til 6 i himmelen, 6 på land og 6 i havet. |
| 🖼️ Mine tegninger | Alt som er lagret med ✅. Trykk på en tegning for å se den stor. 📤 deler eller laster ned bildet (på iPad og iPhone kan det lagres i Bilder). Søppelbøtta 🗑️ må trykkes to ganger. |

## Knappene
- **Fargene:** tolv farger og regnbue 🌈 (streken skifter farge mens man tegner). Stemmen sier navnet på fargen.
- **↩️ Angre** tar bort det siste man gjorde. **🗑️** gir blankt ark. Det kan også angres, så ingenting går tapt ved et uhell.
- **✅** lagrer tegningen i «Mine tegninger». De 30 nyeste tegningene blir tatt vare på.
- **🏠** går tilbake til forsiden. Tegningen ligger der fortsatt når man kommer tilbake.

Tegningene lagres bare på enheten (`localStorage`). De forsvinner hvis nettleserdata slettes.

## Lyd og tale
Spillet bruker taleklipp fra `voice/` hvis de finnes, ellers enhetens egen norske talesyntese (iPad og iPhone har en norsk stemme). Tekstene står i `js/data.js` (`TS.PHRASES`) og i `tools/phrases.json`. Taleklippene er ikke laget ennå. Slik lager du dem med ElevenLabs:

```sh
ELEVENLABS_API_KEY=... node tools/make-voice.js   # lager bare klippene som mangler
```

Legg deretter navnene til i `TS.VOICE_FILES` i `js/data.js` og filene i `FILES` i `sw.js`, og øk versjonen i `sw.js`. Knappen 🔊 nederst på forsiden slår lyden av og på.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. **Øk versjonen i `CACHE`** i `sw.js` når du endrer filer. Spillet virker både på høykant og på tvers.

## Filer
- `js/data.js`: farger, stempler og taletekster
- `js/paper.js`: tegnearket (streker, glitter, stempler, viskelær, speiling og angre)
- `js/modes.js`: «Tegn fritt» og «Trylletegning»
- `js/pictures.js`: fargeleggingsbildene og prikk-til-prikk-figurene
- `js/color.js`, `js/dots.js`, `js/alive.js`: fargelegging, prikk til prikk og levende tegning
- `js/gallery.js`: «Mine tegninger»
- `js/main.js`: forside, verktøylinjer og fargevalg
- `js/audio.js`: lydeffekter (Web Audio) og tale
- `tools/test.js`: prøver alle spillene på tre skjermstørrelser og sjekker offline (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/make-icons.js`: lager app-ikonene

### Nytt fargeleggingsbilde eller ny prikk-figur
Begge deler ligger i `js/pictures.js` og tegnes i et kvadrat på 1000 × 1000. Et fargeleggingsbilde er en liste med lukkede felt (bakerst først) og noen streker oppå. En prikk-figur er en liste med punkter i rekkefølge, en farge og noen detaljer som kommer når figuren er ferdig. Nye prikk-figurer trenger også en setning `d_<id>` i `TS.PHRASES`.

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/tegnestua/.
