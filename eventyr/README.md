# Norske eventyr 🐐🥞

Del av [Barnespill](../README.md).

Et fortellerspill for barn fra omtrent 4–6 år, med fire norske folkeeventyr fra Asbjørnsen og Moe. Fortelleren leser eventyret, og barnet hjelper til med små oppgaver underveis. Hvert eventyr er én del, så man kan ta en pause mellom dem. Til slutt kommer en liten quiz og en stjerne. Man kan ikke tape.

Spillet bruker samme motor som [Ramakien](../ramakien/) og [Sang Thong](../sangthong/), men uten thai-ord: all tekst og tale er norsk.

## De fire eventyrene

| Del | Eventyr | Oppgaver |
|---|---|---|
| 1 | **De tre bukkene Bruse** som skulle gå til seters og gjøre seg fete | Hils på bukkene, gå til broen, finn trollet, hjelp hver bukk ut på broen, stang trollet, tell gresstuster |
| 2 | **Pannekaken** | Tell de sju ungene, få pannekaken til å vende seg, trill fra kona, trill videre fra mann brann, høne pøne og de andre, dra pannekaken til trynet på grisen |
| 3 | **Askeladden som kappåt med trollet** | Hils på familien, pakk osten, hogg, klem osten, tell trærne trollet hogger, gjør opp varme, tell grøtskålene, hent gullet |
| 4 | **Gutten som gikk til nordenvinden** og krevde igjen melet | Gå til nordenvinden, ta imot duken, bukken og kjeppen, si trylleordene, la kjeppen jage gjestgiveren |

## Tekstene
Tekstene følger Asbjørnsen og Moe (sjekket mot «Norske Folkeeventyr» hos Project Runeberg, og Bukkene Bruse også mot Gyldendals utgave fra 1928 på Wikisource). De faste replikkene og reglene er beholdt: «Hvem er det som tripper på min bro?», «kone krone, gamlefar og sju skrikerunger», «skal jeg klemme deg, som jeg klemmer vannet av denne hvite steinen», «Duk, bre deg ut».

Språket er forsiktig modernisert, slik de fleste barnebøker gjør: «bi» er blitt «vent», «mi bru» er blitt «min bro», «ete» er blitt «spise», «statt still» er blitt «stå still», «her er det eventyret ute» er blitt «så er eventyret ute», «Gu'signe» er blitt «Gud signe», og «gulldukater» er blitt «gullpenger». Grisen sier «Nøff, nøff».

### Tilpasset små barn
- **Bukkene Bruse:** Bukkens regle («Jeg har to spyd …») er med, slik barna kjenner den. Men det fortelles bare at bukken stanget trollet utfor broen og ned i fossen.
- **Askeladden:** Trollet sier «skal jeg ta deg» i stedet for «skal jeg drepe deg». Slutten følger eventyret (trollet gjør som gutten sier), men den fortelles kort: «Og da var det ute med trollet.» Trollet forsvinner i en røyksky, og ingenting vises.
- **Nordenvinden:** «Sveltihel» er blitt «har vi ikke noe å spise». Kjeppen jager gjestgiveren rundt i stua, og replikken om at den slår ham i hjel, er utelatt. Den siste scenen hjemme hos moren, der duken og bukken virker, er lagt til. Eventyret slutter egentlig med at gutten går hjem med tingene.
- **Pannekaken** er ikke endret.

## Lyd og tale
Spillet bruker taleklipp fra `voice/` når de står i `voice/index.json`. Ellers bruker det enhetens egen talesyntese, og da bare en norsk stemme (`nb`/`no`/`nn`).

Taleklippene lages med **Piper** og den norske stemmen `no_NO-talesyntese-medium`:

```sh
node tools/make-voice-piper.js            # lager klippene som mangler
node tools/make-voice-piper.js --sample   # noen få klipp til gjennomlytting i voice-sample/
node tools/make-voice-piper.js --enable   # tar klippene i bruk (skriver voice/index.json); kjør node tools/cache-versions.js fra rota
```

Nye klipp skal lyttes gjennom av eieren før de tas i bruk (se [CLAUDE.md](../CLAUDE.md)).

## Uten nett
`sw.js` lagrer spillet i cachen `eventyr-v…` og taleklippene i en egen cache, `eventyr-voice-1`. Når spillet oppdateres, hentes bare klipp som mangler.

## Teste
```sh
node tools/test.js                 # spiller gjennom alle fire eventyrene på nettbrett og mobil, og tester uten nett
PART=2 ONLY=ipad-land node tools/test.js /tmp/bilder   # ett eventyr, én skjermstørrelse, med skjermbilder
```
