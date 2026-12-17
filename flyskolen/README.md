# Flyskolen ✈️

Del av [Barnespill](../README.md).

Et spill for barn fra omtrent 4–7 år som liker fly og lurer på hvordan de virker. Det er tre fly: **propellfly**, **passasjerfly** og **jagerfly**. Barnet setter flyet sammen, flyr det selv, og kan se inni vingen, propellen, jetmotoren og rorene. Alle knappene er bilder, og en norsk stemme forklarer underveis, så barnet trenger ikke å kunne lese. Flyet kan aldri krasje: gjør man noe feil, spretter det mykt opp igjen, og stemmen forteller hvorfor. Like over bakken retter flyet seg opp selv, så landingen blir myk.

## Slik spiller man

| Sted | Hva man gjør | Hva man lærer |
|---|---|---|
| 🔧 Verkstedet | Dra halen, vingene, motoren og hjulene på plass (eller trykk på dem, så flyr de på plass selv). Trykk på en del som sitter på, så forteller stemmen hva den gjør. Skiftenøkkelen tar flyet fra hverandre igjen. | Hva delene heter, og hva de er til. |
| 🛫 Flyturen | Skyv **gassen** (den røde kula til venstre) opp. Når fartsmåleren er i det grønne, holder man fingeren **over flyet** for å fly opp og **under flyet** for å fly ned. Fang stjerner, og land på rullebanen på neste flyplass. Dra gassen helt ned for å bremse. | Flyet må ha fart for å lette. Går det for sakte, synker det. |
| 💡 Hvordan virker det? | Fire levende tegninger med fire steg hver: vingen, propellen, jetmotoren og rorene. I hver av dem er det noe å prøve selv. | Løft, hvordan propell og jetmotor skyver flyet framover, og hvordan piloten styrer. |

### De tre flyene
- **Propellflyet** er lite og lett. Det letter i lav fart, og hjulene er ute hele tiden. Kan ta en loop 🔄.
- **Passasjerflyet** er tungt. Passasjerene går om bord først. Det trenger mye fart og en lang rullebane, og hjulene må trekkes inn og tas ut igjen med hjulknappen. Over skyene skinner sola, og flyet lager hvite striper.
- **Jagerflyet** er raskest. Flammeknappen 🔥 tenner etterbrenneren, og når farten blir stor nok, sier det «pang» – da er det gjennom lydmuren. Kan også ta en loop.

Fartsmåleren er rød der det går for sakte til å fly, og grønn der det går fort nok. Øverst ser man hvor langt det er igjen til neste flyplass. Stjernene man har fanget, vises på forsiden. To fingre virker samtidig, så man kan gi gass med den ene hånda og styre med den andre.

### Hvis noe går galt i lufta
| Det som skjer | Flyet gjør | Stemmen sier |
|---|---|---|
| For lite fart i lufta | Synker rolig | «Vingene trenger fart for å løfte. Gi mer gass!» |
| Treffer bakken utenfor rullebanen | Spretter opp igjen | «Her kan vi ikke lande. Fly videre til rullebanen.» |
| Lander med hjulene inne | Spretter opp, og hjulene går ut | «Husk hjulene!» |

## Lyd og tale
Motorlyden og lydeffektene lages i nettleseren (Web Audio). Taleklippene ligger i `voice/` og er laget med [Piper](https://github.com/OHF-Voice/piper1-gpl), en gratis talesyntese som kjører på egen maskin (norsk stemme «talesyntese»). Tekstene står i `js/data.js` (`FLY.PHRASES`). Mangler et klipp, leser enhetens egen norske stemme teksten i stedet. Slik lager du klipp for nye eller endrede tekster:

```sh
pip install piper-tts                    # trenger også ffmpeg og curl
node tools/make-voice.js                 # bare klippene som mangler
node tools/make-voice.js f_landed hello  # lag disse på nytt
```

Skriptet oppdaterer også `js/voicelist.js` og fillisten i `sw.js`. Knappen 🔊 på forsiden slår lyden av og på.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode, og service workeren (`sw.js`) lagrer også taleklippene. **Kjør `node tools/cache-versions.js` fra rota** når du endrer filer. Spillet virker både på høykant og på tvers, men det er best på tvers. Hvilke fly som er bygd og hvor mange stjerner som er fanget, lagres bare på enheten (`localStorage`).

## Filer
- `js/data.js`: flyene (fart, vekt, hvor høyt de kan fly), delene og taletekstene
- `js/art.js`: tegningene: flyene del for del, flammer, landskap, flyplass og knappesymboler
- `js/home.js`: forsiden og verkstedet
- `js/flight.js`: flyturen
- `js/explain.js`: «Hvordan virker det?»
- `js/ui.js`: lerret, trykk og dra, knapper, partikler og lagring
- `js/audio.js`: motorlyd, lydeffekter og tale
- `tools/test.js`: spiller gjennom alt på fire skjermstørrelser og sjekker offline (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/build.js`: skriver fillisten i `sw.js` og `js/voicelist.js` på nytt
- `tools/make-icons.js`: lager app-ikonene

### Endre hvor lett det er å fly
Tallene står øverst i `js/data.js`. `vto` er farten flyet trenger for å lette, `vmax` er farten ved full gass, `accel` er hvor raskt det får opp farten, og `pitch` er hvor bratt det kan stige. Avstanden mellom flyplassene er 60 sekunder i full fart (`D` i `js/flight.js`).

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/flyskolen/.
