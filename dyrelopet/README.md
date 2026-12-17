# Dyreløpet 🏁

Del av [Barnespill](../README.md).

Et løpespill for barn. Du velger en bane, løper rett frem gjennom fire etapper og bytter dyr ved hver vekslingsport.

### 🏁 Dyrebanen
| Etappe | Dyr | Superkraft | Oppgave |
|---|---|---|---|
| 1 – Savannen | Gepard | **Turbo**: lynfort, og hopper av seg selv over hindringer | Samle 25 lyn ⚡ (hvert lyn gir litt ekstra fart) |
| 2 – Enga | Kanin | **Superhopp**: kjempehøyt hopp, også midt i lufta | Samle 20 gulrøtter 🥕 (noen henger høyt oppe) |
| 3 – Skogen | Bjørn | **Bjørnekraft**: knuser steiner og stokker | Samle 15 honningkrukker 🍯 |
| 4 – Isen | Pingvin | **Mageskli**: superfort nedover bakker og gjennom snøfonner | Samle 20 fisk 🐟 |

### 🦁 Kattebanen
| Etappe | Dyr | Superkraft | Oppgave |
|---|---|---|---|
| 1 – Savannen | Løve | **Brøl**: alle hindringer foran blåser vekk | Samle 20 kroner 👑 |
| 2 – Jungelen | Tiger | **Tigersprang**: kjempelangt sprang med ekstra fart | Samle 20 vanndråper 💧 (noen henger høyt) |
| 3 – Savannen i solnedgang | Gepard | **Turbo** | Samle 25 lyn ⚡ |
| 4 – Natt | Leopard | **Snik**: nesten usynlig, sniker seg gjennom hindringer | Samle 20 kjøttbein 🍖 |

### 🎨 Velg selv
Velg 1–4 dyr i den rekkefølgen du vil. Trykk på et dyr for å sette det i neste ledige plass, og trykk på et dyr i rekka for å ta det bort. Samme dyr kan velges flere ganger. Hvert dyr løper i sin egen verden. Valget huskes, og rekorden lagres for hver rekkefølge.

- Dyrene løper opp og ned bakker. De får fart nedover og mister litt fart oppover.
- **Ekstra fart:** regnbuepiler på bakken og ⭐ i lufta.
- **Hindringer** (steiner, busker, stokker og snøfonner) lyser rødt og har en rød varseltrekant ⚠️ over seg. Løper du på en, sier det «Au!», dyret blir svimmelt med stjerner rundt hodet, det kommer en skilpadde 🐢 (nå går det sakte), og kanten av skjermen blinker rødt. Du mister fart, men du kan ikke tape, så spillet passer for små barn.
- **Tid:** du ser tiden for hvert dyr og totaltiden mens du spiller. På slutten får du en tabell med tid og stjerner per dyr. Rekorden lagres på enheten, én for hver bane.

## Kontroller
- **Trykk på skjermen** for å hoppe.
- **Trykk på den runde knappen** nede til høyre for superkraften.
- På tastatur: mellomrom eller pil opp hopper, pil høyre eller X bruker superkraft, P pauser.

## Tale
Spillet leser opp det viktigste for barn som ikke kan lese ennå: menyen, kortet før hver etappe (hvilket dyr som løper, superkraften og oppgaven), hjelpen om å hoppe og bruke superkraften, «Oppgave klart!», «Bytt dyr!», «I mål!» og ny rekord. Det sier bare én ting om gangen. Det bruker taleklipp i `voice/` når de finnes, ellers enhetens egen norske stemme (bare `nb`/`no`/`nn`). «Lyd av» stopper også talen, og knappen «Stemme på/av» i pausemenyen slår bare talen av og på. Det spillet sier, står i `SAY` i `game.js`.

Klippene lages med Piper og den norske stemmen «talesyntese», i rolig tempo for barn på 4–6 år:

```sh
pip install piper-tts                 # og ffmpeg
node tools/phrases.js                 # lager lista over alt spillet sier (tools/phrases.json)
node tools/make-voice-piper.js        # lager klippene som mangler
node tools/phrases.js                 # legger klippene inn i voice.js og sw.js
```

Ord som Piper uttaler feil, rettes med lydskrift i ordlista i `tools/uttale.json`. Der kan et klipp også få en annen opplesing enn teksten på skjermen. Lytt gjennom nye klipp før de tas i bruk (se `CLAUDE.md`), og kjør `node tools/cache-versions.js` fra rota. `node tools/test.js` spiller gjennom begge banene og sjekker at alt spillet sier står i `tools/phrases.json`, og at klippene finnes og er med i `sw.js`.

## Spille på iPhone, iPad og Android (også offline)
Spillet er en installerbar webapp (PWA). Det har ingen eksterne avhengigheter: all grafikk og lyd lages med kode (bortsett fra taleklippene). Første gang du åpner det, lagres det på enheten, og etter det virker det uten nett.

1. Legg filene ut på en https-adresse, for eksempel med GitHub Pages: *Settings → Pages → Deploy from a branch → `main` / `(root)`*.
2. Åpne adressen én gang mens du har nett.
   - **iPhone/iPad (Safari):** Del-knappen → *Legg til på Hjem-skjerm*.
   - **Android (Chrome):** menyen ⋮ → *Installer app* / *Legg til på startskjermen*.
3. Start spillet fra ikonet. Nå virker det også i flymodus.

Spillet fungerer best på tvers (landskap).

## Filer
- `index.html`: sider og menyer
- `style.css`: utseende
- `game.js`: spillmotor, tegning av dyr og verden, og lyd
- `voice.js` og `voice/`: taleklippene (se Tale)
- `tools/`: lister og klipp for tale, og test
- `sw.js`: service worker for offline-bruk. **Kjør `node tools/cache-versions.js` fra rota** når du endrer filene, slik at enhetene henter den nye versjonen.
- `manifest.webmanifest` og `icons/`: app-ikon og installasjon

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/dyrelopet/.
