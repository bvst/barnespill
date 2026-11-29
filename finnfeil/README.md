# Finn fem feil 🔍

Del av [Barnespill](../README.md).

To bilder som er nesten like. I det andre bildet er fem ting forandret – trykk der bildene er forskjellige!

- **6 bilder:** 🐮 Gården, 🐠 Havet, 🚀 Verdensrommet, 🎂 Bursdag, 🦊 Skogen og ⛄ Vinter.
- **Nye feil hver gang:** hvert bilde har 8–11 ting som kan forandres, og spillet velger fem tilfeldige hver runde.
- Trykk på feilen i **hvilket som helst** av bildene. Når du finner en, kommer det en ring rundt den i begge bildene, en stjerne øverst og en liten tekst som sier hva som var forandret («Grisen er lilla!»).
- Trykker du feil, blir det bare et lite rødt kryss – man kan ikke tape. Trykker man veldig mange ganger på rad, ber spillet deg ta det rolig et øyeblikk.
- **💡 Hint** viser en ring rundt en av feilene som ikke er funnet. Knappen begynner å blinke hvis det går lang tid uten at du finner noe.
- Bilder du har klart får en ⭐ i menyen (lagres på enheten).
- Bildene står ved siden av hverandre når skjermen ligger, og over hverandre når den står.

All grafikk og lyd lages med kode, så spillet har ingen eksterne avhengigheter og virker offline etter første besøk (PWA – legg det til på Hjem-skjermen).

## Filer
- `js/draw.js` – små tegnehjelpere (sirkler, stjerner, skyer, blomster …).
- `js/scenes.js` – bildene. Hver ting som kan bli en feil har `hit: [x, y, radius]`, en tekst (`say`) og `draw(g, alt)`, der `alt = true` tegner den forandrede utgaven. Et nytt bilde legges til med `S.push({...})`.
- `js/game.js` – meny, trykk, hint, lyd og konfetti.
- `tools/test.js` – spiller gjennom alle bildene i nettleser (liggende og stående mobil) og sjekker offline: `node finnfeil/tools/test.js`
- `tools/make-icons.js` – lager app-ikonene: `node finnfeil/tools/make-icons.js`

Husk å øke `CACHE`-versjonen i `sw.js` når du endrer filer, så enhetene får den nye utgaven.
