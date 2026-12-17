# Klossebyggeren 🧱

Del av [Barnespill](../README.md).

Et byggespill med klosser for barn fra omtrent 5 år som liker å bygge. Man bygger på en grønn byggeplate som man ser på skrå, og klossene klikker på plass på knottene akkurat som ekte byggeklosser. Alle knappene er bilder, og en norsk stemme forklarer underveis, så barnet trenger ikke å kunne lese.

## Slik spiller man

| Sted | Hva man gjør |
|---|---|
| 🧱 Bygg fritt | Velg en kloss og en farge nederst, og trykk på plata der klossen skal stå. Holder man fingeren nede, følger en gjennomsiktig kloss fingeren, og den settes der man slipper. Klossene stables oppå hverandre, og de kan stå under buer og porter. Alt lagres av seg selv, og hvert byggverk får sitt eget bilde på forsiden. |
| 📖 Byggeboka | Åtte modeller som bygges steg for steg: tårn, and, tre, bil, rakett, robot, hus og borg (fra 9 til 63 klosser). Det lyser der klossene skal stå. Barnet må finne riktig kloss på brettet nederst – der ligger det også et par som *ikke* passer – og trykke der den skal stå. Når modellen er ferdig, får den en stjerne, og man kan bygge videre på den. |

### Knappene
- **Farger og klosser** nederst. De fire blå knappene bytter mellom klosser, plater, tak og spesialklosser (runde klosser, øyne, vindu, dør, bue, port, hjul og figur).
- **Snu klossen** (stor knapp til høyre): snur klossen en kvart runde.
- **Viskelær**: trykk på en kloss for å ta den bort. **Malerulle**: trykk på en kloss for å gi den fargen som er valgt.
- **Snu plata** (øverst til høyre): se byggverket fra alle fire sider.
- **Angre** tar tilbake det siste man gjorde. **Søppelbøtta** rydder plata – man må trykke to ganger, og det kan angres.
- **To fingre**: knip for å gå nærmere eller lenger unna, og dra for å flytte plata. Med én finger kan man dra plata ved å starte utenfor den.

Plata er 24 × 24 knotter, og man kan bygge 15 klosser i høyden.

## Lyd og tale
Lydeffektene lages i nettleseren (Web Audio). Taleklippene ligger i `voice/` og er laget med [Piper](https://github.com/OHF-Voice/piper1-gpl), en gratis talesyntese som kjører på egen maskin (norsk stemme «talesyntese»). Tekstene står i `js/data.js` (`KB.PHRASES`). Mangler et klipp, leser enhetens egen norske stemme teksten i stedet. Slik lager du klipp for nye eller endrede tekster:

```sh
pip install piper-tts                # trenger også ffmpeg og curl
node tools/make-voice.js             # bare klippene som mangler
node tools/make-voice.js hello done  # lag disse på nytt
```

Skriptet oppdaterer også `js/voicelist.js` og fillisten i `sw.js`. Knappen 🔊 på forsiden slår lyden av og på.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode, og service workeren (`sw.js`) lagrer også taleklippene. **Kjør `node tools/cache-versions.js` fra rota** når du endrer filer. Byggverkene og stjernene lagres bare på enheten (`localStorage`).

## Filer
- `js/data.js`: fargene, klossene og taletekstene
- `js/iso.js`: byggeplata (hvor klossene står og hvor en ny kloss havner) og tegningen av den
- `js/models.js`: modellene i byggeboka
- `js/app.js`: forsiden, fri bygging, byggeboka, knappene og lagringen
- `js/audio.js`: lydeffekter og tale
- `tools/test.js`: bygger fritt og bygger alle modellene på fire skjermstørrelser, og sjekker offline (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/build.js`: skriver fillisten i `sw.js` og `js/voicelist.js` på nytt
- `tools/make-icons.js`: lager app-ikonene

### Lage en ny modell til byggeboka
Legg til en `def('navn', [...])` i `js/models.js`. Hvert steg er en liste med klosser `[type, farge, x, y, snudd]`. Høyden regnes ut selv: klossen slippes rett ned på det som står der fra før. Gi modellen et navn i `NAMES` i `js/app.js` og en setning `m_navn` i `KB.PHRASES`, og kjør `node tools/make-voice.js` og `node tools/test.js`. Testen sier fra hvis en kloss kolliderer, svever eller ikke kan trykkes på.

### Lage en ny kloss
Klossene står i `js/data.js`. En vanlig kloss trenger bare bredde, dybde og høyde (høyden måles i plater – en vanlig kloss er 3 plater høy). `decals` er felt som males på sidene, slik som glasset i vinduet.

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/klossebyggeren/.
