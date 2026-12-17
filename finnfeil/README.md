# Finn fem feil 🔍

Del av [Barnespill](../README.md).

To bilder som er nesten like. I det andre bildet er fem ting forandret – trykk der bildene er forskjellige!

- **100 bilder.** Trykk ▶ Start, så fortsetter spillet der barnet slapp sist. Når fem feil er funnet, går man videre med «Neste bilde». Etter bilde 100 begynner det på nytt.
- Bilde 1–6 er håndtegnet (Gården, Havet, Verdensrommet, Bursdag, Skogen, Vinter). Bilde 7–100 settes sammen av rundt 50 figurer på ti bakgrunner: Enga, Havet, Verdensrommet, Stranda, Skogen, Lekerommet, Vinter, Byen, Hagen og Natt.
- Det blir gradvis vanskeligere. I starten er feilene at noe er borte, har byttet farge, har fått en liten forandring eller at det har kommet noe nytt. Senere kan ting også bli større eller snu seg, og det er flere figurer i bildet.
- **Vanskelighetsgrad:** velg på startskjermen. 🐣 **Lett** er som før: det blir gradvis vanskeligere fra bilde 1 til 100. 🦊 **Middels**, 🦁 **Vanskelig** og 🐉 **Supervanskelig** har flere og mindre figurer, og færre feil der noe bare er borte (de andre feilene er vanskeligere å se). De håndtegnede bildene 1–6 brukes bare på Lett. Valget huskes, og man fortsetter på samme bildenummer.
- **Nye feil hver gang:** hvert bilde har 10–15 ting som kan forandres, og spillet trekker fem av dem hver runde («Samme bilde, nye feil»).
- Trykk på feilen i **hvilket som helst** av bildene. Når du finner en, kommer det en ring rundt den i begge bildene, en stjerne øverst og en liten tekst som sier hva som var forandret («Grisen er lilla!»).
- Trykker du feil, blir det bare et lite rødt kryss – man kan ikke tape. Trykker man veldig mange ganger på rad, ber spillet deg ta det rolig et øyeblikk.
- **💡 Hint** viser en ring rundt en av feilene som ikke er funnet. Knappen begynner å blinke hvis det går lang tid uten at du finner noe.
- Hvilket bilde man er på, lagres på enheten.
- Bildene står ved siden av hverandre når skjermen ligger, og over hverandre når den står.

All grafikk og lyd lages med kode, så spillet har ingen eksterne avhengigheter og virker offline etter første besøk (PWA – legg det til på Hjem-skjermen).

## Tale
Spillet snakker, så barn som ikke kan lese, får med seg hva som skjer. Bare én setning om gangen – en ny setning avbryter den forrige. Når lyden er slått av (🔇), er stemmen også av.

- Når et bilde starter: «Finn fem feil! Trykk der bildene er forskjellige.» (første gang) eller «Finn fem nye feil!».
- Når barnet finner en feil, leses teksten om feilen opp («Snømannen har ingen hatt!», «Måken er borte!»).
- Når alle fem er funnet (etter at feilen er lest opp): «Du fant alle fem! Så flink du er!» (etter bilde 100: «Du klarte alle hundre bildene!»).
- 💡 Hint: «Se der den gule ringen er!» Når hint-knappen begynner å blinke: «Trenger du hjelp? Trykk på lyspæra!» Mange bom på rad: «Rolig nå. Se nøye etter!»

Taleklippene i `voice/` lages med Piper og den norske stemmen «talesyntese» (`tools/make-voice-piper.js`, uttale i `tools/uttale.json`). Finnes det ikke et klipp, brukes enhetens egen stemme, men bare en norsk (`nb`/`no`/`nn`). Nye klipp skal lyttes gjennom av eieren før de tas i bruk.

- `tools/phrases.js` lager `tools/phrases.json` (alt spillet kan si, også alle feilene bilde 7–100 kan få), `voice.js` (klippene som finnes) og legger klippene inn i `sw.js`: `node tools/phrases.js && node tools/make-voice-piper.js && node tools/phrases.js` (kjøres fra `finnfeil/`).
- `tools/test.js` sjekker at alt spillet sier, står i `phrases.json`, at klippene i `voice.js` finnes og er med i `sw.js`, og at et klipp faktisk spilles.

## Filer
- `js/draw.js` – små tegnehjelpere (sirkler, stjerner, skyer, blomster …).
- `js/scenes.js` – de seks håndtegnede bildene. Hver ting som kan bli en feil har `hit: [x, y, radius]`, en tekst (`say`) og `draw(g, alt)`, der `alt = true` tegner den forandrede utgaven.
- `js/objects.js` – figurbiblioteket (dyr, biler, planeter …) med navn, farger og eventuell liten forandring (`detail`). Spillet måler selv hvor stor hver figur er.
- `js/levels.js` – de ti bakgrunnene og hvordan bilde 7–100 settes sammen. Samme bildenummer gir alltid samme bilde.
- `js/game.js` – meny, trykk, hint, lyd og konfetti.
- `tools/test.js` – spiller gjennom alle 100 bildene i nettleseren og sjekker at Start fortsetter der man slapp, og at spillet virker offline: `node finnfeil/tools/test.js`
- `tools/check-levels.js` – sjekker at hver mulige feil i alle 100 bildene, på alle vanskelighetsgradene, faktisk synes, og bare der ringen kommer: `node finnfeil/tools/check-levels.js`
- `tools/make-icons.js` – lager app-ikonene: `node finnfeil/tools/make-icons.js`

Kjør `node tools/cache-versions.js` fra rota når du endrer filer, så enhetene får den nye utgaven.
