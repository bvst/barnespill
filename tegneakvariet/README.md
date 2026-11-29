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
- Velg dyr øverst: 🐟 fisk, manet, krabbe eller ⭐ sjøstjerne. Dyret får en stiplet hjelpestrek, og hvert dyr beveger seg på sin egen måte. Fisken svømmer og logrer med halen, maneten pumper seg oppover, og krabben og sjøstjerna går på sanden.
- 12 farger (også regnbue), tre tykkelser, 🪣 fyllbøtte (fyller bare lukkede områder), 🧽 viskelær og 👀 øyne som stempel.
- **Apple Pencil:** trykket gir tykkere eller tynnere strek. Håndflaten blir ignorert mens man tegner med Pencil.
- **Flere fingre samtidig:** to barn kan tegne på samme ark.
- **📷:** ta bilde av en tegning på papir. Det hvite papiret blir fjernet, så tegningen blir et dyr.
- ↩️ angrer og 🗑️ tømmer arket (det kan også angres).

Akvariet lagres på enheten (opptil 30 dyr). Spillet virker uten nett.

## Utvikling
- `node tegneakvariet/tools/test.js`: spilltest i en iPad-lignende nettleser (tegne, fylle, slippe ut, mate, pynte, lagring og offline). Skjermbilder havner i `tools/out/`.
- `node tegneakvariet/tools/make-icons.js`: lager app-ikonene på nytt.
- Øk `CACHE` i `sw.js` når du endrer filer, så enhetene får oppdateringen.
