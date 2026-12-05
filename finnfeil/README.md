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

## Filer
- `js/draw.js` – små tegnehjelpere (sirkler, stjerner, skyer, blomster …).
- `js/scenes.js` – de seks håndtegnede bildene. Hver ting som kan bli en feil har `hit: [x, y, radius]`, en tekst (`say`) og `draw(g, alt)`, der `alt = true` tegner den forandrede utgaven.
- `js/objects.js` – figurbiblioteket (dyr, biler, planeter …) med navn, farger og eventuell liten forandring (`detail`). Spillet måler selv hvor stor hver figur er.
- `js/levels.js` – de ti bakgrunnene og hvordan bilde 7–100 settes sammen. Samme bildenummer gir alltid samme bilde.
- `js/game.js` – meny, trykk, hint, lyd og konfetti.
- `tools/test.js` – spiller gjennom alle 100 bildene i nettleseren og sjekker at Start fortsetter der man slapp, og at spillet virker offline: `node finnfeil/tools/test.js`
- `tools/check-levels.js` – sjekker at hver mulige feil i alle 100 bildene, på alle vanskelighetsgradene, faktisk synes, og bare der ringen kommer: `node finnfeil/tools/check-levels.js`
- `tools/make-icons.js` – lager app-ikonene: `node finnfeil/tools/make-icons.js`

Husk å øke `CACHE`-versjonen i `sw.js` når du endrer filer, så enhetene får den nye utgaven.
