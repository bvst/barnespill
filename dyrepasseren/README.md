# Dyrepasseren 🐾

Del av [Barnespill](../README.md).

Et rolig stellespill for barn fra omtrent 3–6 år. Det har ingen tid og ingen tap. Dyrene fra Dyreløpet (gepard, kanin, bjørn og pingvin) bor hver i sitt hjem, og barnet passer på dem. Dyrene snakker norsk, så barnet trenger ikke å kunne lese.

## Slik spiller man
- **Dyreparken:** alle fire dyrene vises. En tankeboble viser hva dyret ønsker seg nå. Trykk på et dyr for å gå inn til det.
- **Knappene nederst** (ringen rundt viser hvor fornøyd dyret er):

| Knapp | Hva man gjør |
|---|---|
| 🍽️ Mat | Dra maten til dyret (eller trykk på den). Hvert dyr har sin egen mat: gepard 🍖, kanin 🥕, bjørn 🍯, pingvin 🐟. Får det feil mat, sier det «Nei takk!» og hva det vil ha. |
| 🛁 Bad | Gni bort skitten med svampen 🧽, og trykk på dusjen 🚿 for å skylle av skummet. |
| ⚽ Lek | Kast ballen (dra eller trykk), så fanger dyret den. |
| 🌙 Sove | Trykk på lyspæra 💡: det blir natt, dyret sover under dyna, og man hører en vuggevise. Når dyret er uthvilt, trykker man på sola ☀️. |
| 👒 Pynt | Sett på sløyfe, blomst, solbriller, hatt, skjerf, krone, caps eller medalje. |

- **Kile:** trykk på dyret, så fniser det.
- **Stjerner:** når et dyr har fått alt det trenger, danser det, og man får en stjerne ⭐. Stjernene låser opp ny pynt.
- Etter noen minutter (også mens spillet er lukket) blir dyrene sultne, skitne, lekne og trøtte igjen. Alt lagres på enheten.

## Lyd og tale
Taleklippene ligger i `voice/` og er laget med ElevenLabs (`tools/make-voice.js`, tekstene står i `tools/phrases.json` og `js/data.js`). Noen klipp er ikke laget ennå (`not_tired`, `goodmorning`, `happy`, `star`, `new_item`, `dress_go`, `locked`, `tickle`, `pretty`). Da bruker spillet enhetens egen norske talesyntese, hvis den finnes. Slik legger du til de manglende klippene:

```sh
node tools/make-voice.js          # lager bare klippene som mangler
```

Legg deretter navnene til i `DP.VOICE_FILES` i `js/data.js` og i `FILES` i `sw.js`, og øk versjonen i `sw.js`. `node tools/test.js` sjekker at listene stemmer med filene.

Dyrene snakker med litt ulik tonehøyde: bjørnen er dypere, og kaninen er lysere.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode, og service workeren (`sw.js`) lagrer også taleklippene. **Øk versjonen i `CACHE`** i `sw.js` når du endrer filer. Spillet virker både på høykant og på tvers.

## Filer
- `js/data.js`: dyr, mat, behov, pynt og taletekster
- `js/art.js`: tegning av dyrene (forfra, med ansiktsuttrykk, skitt, skum og pynt) og naturen rundt dem
- `js/audio.js`: lydeffekter (Web Audio), vuggevise og avspilling av tale
- `js/game.js`: forside, dyreparken, stell og trykk/dra
- `tools/test.js`: spiller gjennom alt på tre skjermstørrelser og sjekker offline (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/make-icons.js`: lager app-ikonene

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/dyrepasseren/.
