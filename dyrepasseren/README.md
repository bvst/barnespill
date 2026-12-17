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
| 👒 Pynt | Kle på dyret. Fanene til siden (eller over tingene på høykant) deler pynten i grupper: 👒 hodeplagg, 👓 briller, 🧣 rundt halsen, 👕 gensere og 👖 bukser. Dyret kan ha på seg én ting fra hver gruppe. Trykk på tingen en gang til for å ta den av. En rød prikk på en fane betyr at det er kommet ny pynt der, og en grønn prikk at dyret har på seg noe fra den gruppa. |

- **Kile:** trykk på dyret, så fniser det.
- **Stjerner:** når et dyr har fått alt det trenger, danser det, og man får en stjerne ⭐. Stjernene låser opp ny pynt (mer og mer fram til 12 stjerner). Gensere, bukser, bursdagshatt, tversløyfe, blomsterkrans og noen av brillene tegnes med kode i `js/art.js`. Ny pynt legges til i `DP.ITEMS` i `js/data.js`.
- **Hva mangler?** Knappene som er helt ferdige blir grønne med en hake ✅. De andre har en gul, oransje eller rød ring, og en grå bit viser hvor mye som mangler. Øverst fylles en stjerne en fjerdedel for hvert behov som er ferdig, og når den er full, får man stjernen. Den samme stjernen vises på kortene i dyreparken. Dyret ønsker seg det som mangler helt til stjernen er tjent, og et behov som er fylt helt opp holder seg fullt i fem minutter.
- Etter noen minutter (også mens spillet er lukket) blir dyrene sultne, skitne, lekne og trøtte igjen. Alt lagres på enheten.

## Lyd og tale
Talen spilles fra taleklippene i `voice/`, laget med Piper og den norske stemmen «talesyntese» (se under). Mangler et klipp, leses teksten opp av **enhetens egen norske stemme** (for eksempel «Nora» på iPhone og iPad, og Googles norske stemme på Android). Da brukes bare stemmer for norsk (`nb`/`no`/`nn`), aldri dansk eller engelsk, og dyrene snakker med litt ulik tonehøyde: bjørnen er dypere, og kaninen er lysere. Klippene spilles slik de ble lyttet gjennom, uten endret tonehøyde.

Har ikke enheten en norsk stemme, blir det stille der det ikke finnes et klipp. Den kan legges til slik:
- **iPhone/iPad:** Innstillinger → Tilgjengelighet → Opplest innhold → Stemmer → Norsk.
- **Android:** Innstillinger → Tekst-til-tale → Googles talemotor → Installer talespråk → Norsk.

### Taleklipp fra Piper (i bruk)
Klippene kan lages gratis og uten nett med Piper og den norske stemmen «talesyntese» (`no_NO-talesyntese-medium`). Talen er gjort rolig for barn på 4–6 år:

```sh
pip install piper-tts        # og ffmpeg
node tools/make-voice-piper.js --all          # LENGTH=1.4 som standard (rolig); LENGTH=1.25 er litt raskere
```

Stemmemodellen (63 MB) lastes ned til `~/.cache/piper` første gang og legges ikke i repoet.

Ord som Piper uttaler feil (for eksempel Gepard, Kanin, Pingvin og gulrot), rettes i `tools/uttale.json` med lydskrift i `[[ ]]`. Der kan et klipp også få eget tempo, eller settes sammen av flere deler der én del er lysere. Teksten i spillet endres ikke.

Klippene i `voice/` er lyttet gjennom og tatt i bruk. Piper varierer litt hver gang, så lag bare på nytt de klippene du endrer (`node tools/make-voice-piper.js navn`), og lytt gjennom dem før de legges inn. Nye klipp legges inn som beskrevet under.

### Taleklipp fra ElevenLabs (planlagt)
De første ElevenLabs-klippene ble laget med en engelsk stemme og hørtes danske ut. De er derfor tatt bort. Nye klipp **må lages med en norsk stemme** (se `CLAUDE.md` i rota):

```sh
ELEVENLABS_API_KEY=... node tools/make-voice.js --all   # norsk stemme (Mia Starset), språket låst til norsk
```

Lytt gjennom klippene. Legg deretter navnene inn i `DP.VOICE_FILES` i `js/data.js` og i `FILES` i `sw.js`, og kjør `node tools/cache-versions.js` fra rota. Spillet bruker klippene der de finnes, og enhetens stemme ellers. `node tools/test.js` sjekker at listene stemmer med filene.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode, og service workeren (`sw.js`) lagrer også taleklippene. **Kjør `node tools/cache-versions.js` fra rota** når du endrer filer. Spillet virker både på høykant og på tvers.

## Filer
- `js/data.js`: dyr, mat, behov, pynt og taletekster
- `js/art.js`: tegning av dyrene (forfra, med ansiktsuttrykk, skitt, skum og pynt) og naturen rundt dem
- `js/audio.js`: lydeffekter (Web Audio), vuggevise og avspilling av tale
- `js/game.js`: forside, dyreparken, stell og trykk/dra
- `tools/test.js`: spiller gjennom alt på tre skjermstørrelser og sjekker offline (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/make-voice-piper.js`: lager taleklippene med Piper (norsk stemme, rolig tempo)
- `tools/make-icons.js`: lager app-ikonene

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/dyrepasseren/.
