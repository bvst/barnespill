# Felles kode for dinosaurspillene 🦕

[Dinograveren](../../dinograveren/), [Dinoegget](../../dinoegget/), [Dinotrampen](../../dinotrampen/) og [Dinoredderen](../../dinoredderen/) bruker de samme dinosaurene, lydene og den samme talen. Den felles koden ligger her og kopieres inn i hvert spill, slik at hvert spill er en selvstendig webapp som virker offline.

| Fil | Hva den gjør |
|---|---|
| `core.js` | Lerret, trykk og dra, knapper, partikler, lydeffekter, dinosaurbrøl og avspilling av tale |
| `dino.js` | Tegner de åtte dinosaurene (med kjøtt og som skjelett) og landskapet: vulkan, palmer, bregner og steiner |
| `build.js` | Kopierer `core.js` og `dino.js` inn i hvert spill og skriver `index.html`, `style.css`, `manifest.webmanifest`, `js/voicelist.js` og `sw.js` |
| `test.js` | Spiller gjennom alle fire spillene på tre skjermstørrelser, og sjekker at de virker uten nett |
| `make-icons.js` | Lager app-ikonene |
| `make-voice.js` | Lager norske taleklipp med ElevenLabs |

Det man skriver for hånd i hvert spill er `js/game.js` (selve spillet), `js/phrases.js` (taletekstene) og `README.md`. Resten av filene i spillmappene lages av `build.js`, så endringer der blir overskrevet.

## Etter en endring
```sh
node tools/dino/build.js
node tools/dino/test.js [mappe-for-skjermbilder]
```
`build.js` regner ut cache-versjonen i `sw.js` fra innholdet i filene. Man trenger derfor ikke å øke noe versjonsnummer for hånd: enhetene henter ny versjon når noe er endret.

## Dinosaurene
Tyrannosaurus rex, Triceratops, Stegosaurus, Brachiosaurus, Ankylosaurus, Velociraptor, Parasaurolophus og Spinosaurus. De står i `SPECIES` øverst i `dino.js`, med mål, farger, hva de spiser (`blad`, `kjott` eller `fisk`) og hvor dypt de brøler. En ny dinosaur der dukker opp i alle fire spillene, men trenger også taletekster i `js/phrases.js` i hvert spill.

## Tale
Barna som spiller kan ikke lese, så spillene snakker norsk. Tekstene står i `js/phrases.js` i hvert spill.

- Finnes `voice/<nøkkel>.mp3` i spillmappen, spilles den.
- Ellers leser enhetens egen norske talesyntese teksten (det virker på iPhone og iPad, og på Android når norsk tale er installert). Finnes ingen norsk stemme, er spillet stille, men lydeffektene og pekefingeren som viser hva man skal gjøre, virker uansett.

Slik lager du taleklipp med samme stemme som i Dyrepasseren:
```sh
ELEVENLABS_API_KEY=... node tools/dino/make-voice.js    # lager klippene som mangler, i alle fire spillene
node tools/dino/build.js                                # tar dem med i spillet og i offline-lageret
```
