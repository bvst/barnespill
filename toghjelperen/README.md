# Toghjelperen 🛤️

Del av [Barnespill](../README.md), i gruppen **Togspill** sammen med [Togbyggeren](../togbyggeren/) og [Togreisen](../togreisen/).

Toget skal kjøre fra by til by, men sporet er ikke ferdig. Barnet hjelper til og bygger det som mangler. Det er ingen tid og ingenting som kan gå galt: toget venter foran hullet til biten er på plass, og kjører så videre til neste hull. Når sporet er helt, kjører toget inn til byen.

Spillet er laget for barn på 4–6 år, og for telefon på tvers (det virker like godt på nettbrett). Alt er tegnet med kode, og alle beskjeder blir lest opp på norsk.

## Slik spiller man
- **Dra en bit** fra hylla til høyre og bort til hullet i sporet. Man kan også trykke på biten og så på hullet.
- Passer ikke biten, hopper den tilbake til hylla. Tallet på biten viser hvor mange som mangler.
- **Toget viser i en tankeboble** hvilken bit det venter på. Trykk på et hull for å høre hva som mangler. Trykk på toget for å tute.
- **Dra i kartet** for å flytte det når kartet er større enn skjermen. En oransje pil viser hvilken vei toget står når det er utenfor skjermen. Holder man en bit helt ute ved kanten, flytter kartet seg den veien.
- Knappen nede til venstre går tilbake til kartet over banene. Der er alle strekningene åpne, og den grønne knappen starter neste strekning som ikke er gjort. Lista over banene kan dras opp og ned.

## Det blir vanskeligere, én ting av gangen
| Bane | Strekning | Nytt |
|---|---|---|
| Bergensbanen | Oslo → Drammen | Én rett skinne mangler. Hele banen får plass på skjermen. |
| | Drammen → Hønefoss | Flere skinner mangler. |
| | Hønefoss → Gol | Svinger: nå må barnet velge riktig bit. |
| | Gol → Geilo | Bro over elva. |
| | Geilo → Finse | Tunnel gjennom fjellet. |
| | Finse → Myrdal | **Kartet er større enn skjermen.** Barnet må dra i kartet for å finne det som mangler. |
| | Myrdal → Voss | Planovergang der sporet krysser veien. Bommen går ned når toget kommer, og bilene venter. |
| | Voss → Bergen | Alt sammen, på et lengre kart. |
| Dovrebanen | Oslo → Hamar | **Skinnene må snus.** Biten havner feil vei, og barnet trykker på den til den passer. |
| | Hamar → Trondheim (4 strekninger) | Sporet går fram og tilbake over kartet, så kartet er både bredere og høyere enn skjermen. Flere biter mangler for hver strekning. |
| Nordlandsbanen | Trondheim → Bodø (5 strekninger) | **Hullene viser ikke lenger hvilken bit som mangler.** Barnet må se på sporet ved siden av. Kartene er store, og opptil 14 biter mangler. |
| Sørover til København | Oslo → Halden → Göteborg → Malmö → København | **Reisen ut i verden begynner.** Noen steder mangler to biter etter hverandre. Flatt land med vindmøller, og mange broer inn til København. |
| Gjennom Europa | København → Hamburg → Berlin → Praha → Wien → Budapest | Sporet går fire ganger over kartet, og opptil 18 biter mangler. |
| Mot Istanbul | Budapest → Beograd → Sofia → Istanbul | Enda større kart, opptil 20 biter. Det siste stykket går gjennom ørken. |
| Til Thailand | Istanbul → Ankara → Teheran → Delhi → Kolkata → Yangon → Bangkok | Ørken med kameler og kaktus, snøfjell, og jungel med palmer, elefanter og templer. De største kartene, opptil 26 biter. |

Hver strekning er lik hver gang. Hvor vanskelig den er står i tabellen `SPECS` i `js/data.js` (størrelse, svinger, elver, fjell, veier, hvor mye som mangler). Det er lett å endre en strekning eller legge til en ny bane der.

## Lyd og tale
Spillet bruker taleklipp fra `voice/` når de er tatt i bruk, ellers enhetens egen norske stemme (bare `nb`/`no`/`nn`, se `CLAUDE.md`). Tekstene står i `js/data.js` (`TH.PHRASES`).

De 93 klippene i `voice/` er laget med Piper og den norske stemmen «talesyntese», i rolig tempo. Ord som uttales feil rettes med lydskrift i ordlista i `tools/uttale.json` (for eksempel Oslo, Bergen, Steinkjer, Göteborg, København, Wien, Teheran og Bangkok er rettet der). Bynavnene høres i `go_0`–`go_35` og `at_0`–`at_35`. Utenfor Norge sier spillet også hvilket land byen ligger i («Framme i Berlin i Tyskland!»).

```sh
pip install piper-tts                        # og ffmpeg
node tools/phrases.js                        # etter endringer i tekstene: skriver tools/phrases.json
node tools/make-voice-piper.js               # lager klippene som mangler (--all lager alle på nytt, eller gi navn: go_3 at_3)
node tools/make-voice-piper.js --enable      # tar nye klipp i bruk: skriver dem inn i js/data.js og sw.js, og setter ny cache-versjon
```

## Filer
- `js/data.js`: banene, byene, hvor vanskelig hver strekning er, og alt spillet sier
- `js/level.js`: lager kartet til en strekning (sporet, elver, fjell, veier, pynt og hva som mangler), og regner ut hvor toget er på sporet
- `js/art.js`: tegning av bakken, skinnene, bitene, toget, hus, trær og fjell
- `js/audio.js`: lydeffekter (Web Audio) og tale
- `js/game.js`: kartet over banene, trykk og dra, kameraet, toget og hjelpen med hånda
- `tools/test.js`: spiller alle strekningene med ekte trykk og dra på to telefoner og et nettbrett, og sjekker lagring, norsk stemme og at spillet virker uten nett (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/make-icons.js`: lager app-ikonene
- `tools/phrases.js`, `tools/make-voice-piper.js`, `tools/uttale.json`: taleklippene

**Kjør `node tools/cache-versions.js` fra rota** når du endrer filer. Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/toghjelperen/.
