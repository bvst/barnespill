# Tegneakvariet 🐠

Et rolig tegnespill laget for iPad. Barna tegner sitt eget sjødyr, trykker ✅ og ser det plaske ned i et stort akvarium der det svømmer videre. Spillet bruker ingen tekst, bare bilder og lyder. Det har ikke tidspress, og man kan ikke tape.

## I akvariet
- **Kort trykk i vannet:** det drysser mat, og dyrene svømmer bort og spiser. Dyrene vokser litt når de spiser.
- **Hold fingeren stille i vannet:** dyrene kommer svømmende og følger fingeren.
- **Sveip i vannet:** fingeren lager bobler. Trykk på en stor boble for å sprekke den.
- **Trykk på et dyr:** det hopper, snurrer og sender hjerter.
- **Dra et dyr:** flytt det rundt. Slipper du det på 🌊 øverst, svømmer det ut i havet og forsvinner fra akvariet.
- **🌿:** pyntehylle med tang, korall, slott, skattekiste, stein, skjell, anker og diamant. Dra pynten ned på sanden. Trykk på kista eller slottet for en overraskelse. Dra pynt tilbake til hylla eller til 🌊 for å fjerne den.
- **🌙/☀️:** nattmodus, der dyrene lyser og alt går enda saktere.
- **Vipp iPaden:** vannet skvulper, maten triller og boblene driver. iOS spør én gang om lov til å bruke bevegelse.

## Tegnebordet
- Velg dyr øverst: 🐟 fisk, manet, krabbe eller ⭐ sjøstjerne. Dyret får en tydelig stiplet hjelpestrek (mørk blå, med en svak farge inni formen), og hvert dyr beveger seg på sin egen måte. Fisken svømmer og logrer med halen, maneten pumper seg oppover, og krabben og sjøstjerna går på sanden.
- **Fri tegning** (regnbue-krusedulla til høyre øverst): ingen prikker å følge, så barnet kan tegne hva det vil. Arket bruker da all plassen som er ledig på skjermen (på en mobil blir det mye større enn 4:3-arket). Tegningen svever rundt i akvariet som en fisk, men speilvendes ikke, så bokstaver og hus står riktig vei.
- På mobil er knappene rundt arket mindre og ligger tettere, så arket får mest mulig plass.
- 12 farger (også regnbue), tre tykkelser, 🪣 fyllbøtte (fyller bare lukkede områder), 🧽 viskelær og 👀 øyne som stempel.
- **Apple Pencil:** trykket gir tykkere eller tynnere strek. Håndflaten blir ignorert mens man tegner med Pencil.
- **Flere fingre samtidig:** to barn kan tegne på samme ark.
- **📷:** ta bilde av en tegning på papir. Det hvite papiret blir fjernet, så tegningen blir et dyr.
- ↩️ angrer og 🗑️ tømmer arket (det kan også angres).

Akvariet lagres på enheten (opptil 30 dyr). Spillet virker uten nett.

## Tale
Spillet har fortsatt ingen tekst på skjermen, men en rolig norsk stemme sier noen få setninger, én om gangen:
- første trykk i akvariet: «Hei! Trykk på fargestiften, og tegn et dyr!»
- når tegnebordet åpnes eller man velger dyr: «Tegn en fisk!» (manet, krabbe, sjøstjerne), og «Tegn hva du vil!» for fri tegning
- ✅ på et tomt ark: «Tegn et dyr først!»
- når dyret slippes ut: «Plask! Nå bor fisken din i akvariet.» (eller «tegningen din»)
- første gang et dyr spiser: «Nam, nam! Dyrene vokser når de spiser.» (bare hvis ingenting annet blir sagt)
- når et dyr dras til 🌊: «Ha det! Nå svømmer den ut i havet.»

Talen følger lydknappen 🔊/🔇. Taleklipp i `voice/` (laget med Piper og en norsk stemme) spilles når de finnes og står i `voice.js`; ellers brukes enhetens egen norske stemme (bare `nb`/`no`/`nn`), hvis den har en.
- `node tools/phrases.js`: lager `tools/phrases.json` (alt spillet kan si), `voice.js` og klipplinjene i `sw.js`.
- `node tools/make-voice-piper.js`: lager klippene som mangler. Uttale rettes i `tools/uttale.json`.
- Nye klipp skal lyttes gjennom av eieren før de legges i `voice/`. Kjør så `node tools/phrases.js` og kjør `node tools/cache-versions.js` fra rota.

## Utvikling
- `node tegneakvariet/tools/test.js`: spilltest i en iPad-lignende nettleser (tegne, fylle, slippe ut, mate, pynte, lagring, offline og tale). Skjermbilder havner i `tools/out/`.
- `node tegneakvariet/tools/make-icons.js`: lager app-ikonene på nytt.
- Kjør `node tools/cache-versions.js` fra rota når du endrer filer, så enhetene får oppdateringen.
