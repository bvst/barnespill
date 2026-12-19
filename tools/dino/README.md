# Felles kode for dinosaurspillene 🦕

[Dyregraveren](../../dinograveren/), [Dinoegget](../../dinoegget/), [Dinotrampen](../../dinotrampen/) og [Dinoredderen](../../dinoredderen/) bruker de samme dinosaurene, lydene og den samme talen. Den felles koden ligger her og kopieres inn i hvert spill, slik at hvert spill er en selvstendig webapp som virker offline.

| Fil | Hva den gjør |
|---|---|
| `core.js` | Lerret, trykk og dra, knapper, hjem-knappen (🏠 øverst til venstre, tilbake til forsiden av spillet), partikler, lydeffekter, dinosaurbrøl og avspilling av tale |
| `dino.js` | Tegner de åtte dinosaurene og fjorten andre dyr (med kjøtt og som skjelett) og landskapet: vulkan, palmer, bregner, steiner og gjerder |
| `build.js` | Kopierer `core.js` og `dino.js` inn i hvert spill og skriver `index.html`, `style.css`, `manifest.webmanifest`, `js/voicelist.js` og `sw.js` |
| `test.js` | Spiller gjennom alle fire spillene på tre skjermstørrelser, og sjekker at de virker uten nett |
| `make-icons.js` | Lager app-ikonene |
| `make-voice.js` | Lager norske taleklipp med Piper |

Det man skriver for hånd i hvert spill er `js/game.js` (selve spillet), `js/phrases.js` (taletekstene) og `README.md`. Resten av filene i spillmappene lages av `build.js`, så endringer der blir overskrevet.

## Etter en endring
```sh
node tools/dino/build.js
node tools/dino/test.js [mappe-for-skjermbilder]
```
`build.js` regner ut cache-versjonen i `sw.js` fra innholdet i filene. Man trenger derfor ikke å øke noe versjonsnummer for hånd: enhetene henter ny versjon når noe er endret.

## Dinosaurene
Tyrannosaurus rex, Triceratops, Stegosaurus, Brachiosaurus, Ankylosaurus, Velociraptor, Parasaurolophus og Spinosaurus. De står i `SPECIES` øverst i `dino.js`, med mål, farger, hva de spiser (`blad`, `kjott` eller `fisk`) og hvor dypt de brøler. En ny dinosaur der dukker opp i alle fire spillene, men trenger også taletekster i `js/phrases.js` i hvert spill.

## De andre dyrene
Løve, tiger, gepard, leopard, snøleopard, svart panter, gaupe, sebra, elefant, ulv, sjiraff, krokodille, neshorn og kanin står i `ANIMALS` rett under, og tegnes med den samme kroppen som dinosaurene pluss noen ekstra valg (manke, snabel, striper, flekker, ører, tynn hale …). De ligger i `DINO.ANIMAL_IDS` og brukes bare i Dyregraveren; `DINO.IDS` er fortsatt bare dinosaurene, så de tre andre spillene er uendret.

## Tale
Barna som spiller kan ikke lese, så spillene snakker norsk. Tekstene står i `js/phrases.js` i hvert spill, og hvert spill har ett taleklipp per tekst i `voice/<nøkkel>.mp3`.

Klippene er laget med [Piper](https://github.com/OHF-Voice/piper1-gpl), en fri talesyntese som kjører på egen maskin uten nøkkel eller konto. Stemmen er `no_NO-talesyntese-medium` (lisens CC0, fra Språkbanken).

Slik lager du klipp etter å ha endret eller lagt til en tekst:
```sh
pip install piper-tts                              # én gang (krever også ffmpeg)
node tools/dino/make-voice.js                      # lager klippene som mangler, i alle fire spillene
node tools/dino/make-voice.js dinoegget yum more   # lager bestemte klipp på nytt
node tools/dino/build.js                           # tar dem med i spillet og i offline-lageret
```
Stemmen (63 MB) lastes ned til `tools/dino/.piper/` første gang, og sjekkes ikke inn. `PIPER_LENGTH` styrer tempoet (standard 1.12, litt roligere enn vanlig), og `PIPER_VOICE` velger en annen Piper-stemme.

Mangler et klipp, leser enhetens egen norske talesyntese teksten i stedet, hvis den finnes. `node tools/dino/test.js` sier fra om tekster uten klipp (med «OBS», det er ikke en feil).

### Klipp som venter på gjennomlytting
Nye klipp skal høres gjennom av eieren før de tas i bruk. De ligger så lenge i `tools/dino/venter/<spill>/`, og er ikke med i spillet. Når de er godkjent:
```sh
mv tools/dino/venter/dinograveren/*.mp3 dinograveren/voice/
node tools/dino/build.js
```
