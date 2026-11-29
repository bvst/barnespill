# Togbyggeren 🚂

Del av [Barnespill](../README.md).

Et byggespill for barn fra omtrent 5 år som liker å bygge med Lego og togbaner av tre, og som vil forstå hvordan ting virker. Det er ingen tegninger og ingen tid. Barnet bygger sin egen jernbane fritt, setter sammen sine egne tog og ser hvordan alt henger sammen. Alt er tegnet med kode, og alle beskjeder blir lest opp på norsk, så barnet trenger ikke å kunne lese.

## Slik spiller man
Spillet starter med en liten rundbane ved byen, så toget kjører med en gang. Den store knappen til høyre bytter mellom **bygge** (hammer) og **kjøre** (grønn pil).

### Bygge 🔨
| Verktøy | Hva det gjør |
|---|---|
| Rett skinne, sving, sporveksel (høyre og venstre), kryss, buffer, stasjon | Dra biten ut på bakken, eller trykk på den og så på bakken. Biten snur seg selv slik at den passer best med skinnene rundt. |
| ✏️ Blyant | Tegn sporet med fingeren. Spillet legger rette skinner og svinger selv, og lager sporveksel eller kryss der sporet møter et annet spor. |
| 🧽 Viskelær | Fjern skinner. |
| 🗑️ Søppelbøtte | Hold inne for å fjerne alle skinnene. |

- **Trykk** på en skinne for å snu den. **Dra** en skinne for å flytte den, eller dra den av brettet for å fjerne den. Dra et tog for å flytte det.
- **Røde prikker** viser åpne ender, altså steder der skinnene ikke henger sammen med noe.
- **Elva:** her kan man bare bygge rette broer. **Veien:** skinner rett over veien blir en planovergang med bom. **Fjellet:** skinner i fjellet blir en tunnel.

### Kjøre ▶️
- Trykk på **spaken på sporvekselen** (den gule) for å bytte vei. Når et tog kjører inn i en sporveksel bakfra, dytter det tungene over, akkurat som en ekte sporveksel.
- Trykk på et tog for å tute og stoppe eller starte det. Knappene til venstre styrer hvert tog: tut, start/stopp og fart (snegle/hare).
- Når toget kommer til enden av sporet, rygger det. Henger ikke skinnene sammen, kommer det et rødt merke der det er feil.
- Bommen går ned av seg selv når toget kommer, og bilene venter. Står det et tog på sporet foran, venter toget til sporet er ledig.

### Frakte ting – hvordan alt henger sammen
Bygg en **stasjon** inntil en bygning. Toget stopper der, laster av det bygningen trenger og laster på det bygningen lager.

| Bygning | Gir | Tar imot |
|---|---|---|
| 🌲 Skogen | tømmer (godsvogn) | |
| 🪚 Sagbruket | planker (godsvogn) | tømmer, som saga gjør om til planker |
| 🐄 Gården | melk (tankvogn) | |
| ⛏️ Gruva | stein (godsvogn) | |
| 🏘️ Byen | passasjerer (personvogn) | planker, stein og melk. For hver levering av planker eller stein kommer det en ny bygning. |

Hvis toget mangler riktig vogn, sier spillet det («Melk må fraktes i en tankvogn»). Trykk på en bygning for å høre hva den gjør.

### Verkstedet 🚂
Velg damplokomotiv, elektrisk lokomotiv eller diesellokomotiv. Koble på opptil fem vogner (godsvogn, tankvogn, personvogn), og mal hver del i en farge. Man kan ha opptil tre tog. Hold inne søppelbøtta for å fjerne et tog.

### Hvordan virker det? 🔍
Seks levende tegninger som forklarer steg for steg (pilene nederst), med en knapp man kan prøve selv:

| Tema | Prøv selv |
|---|---|
| Damplokomotivet: ildsted → damp i kjelen → stempel → hjul | Legg på kull, så går hjulene fortere |
| Det elektriske lokomotivet: ledning → strømavtaker → motor → tannhjul | Slå strømmen av og på |
| Sporvekselen: tungene og spaken | Flytt spaken og send toget |
| Planovergangen: føler → lys og klokke → bom | Send toget og se bilene vente |
| Hjulet: hvorfor toget ikke faller av skinnene (flensen) | Ta bort flensen og se hjulet skli av |
| Sagbruket: stokk → sag → planker → hus | Legg på en stokk |

## Lyd og tale
Spillet bruker taleklipp fra `voice/` hvis de finnes. Ellers leses teksten opp av **enhetens egen norske stemme** (for eksempel «Nora» på iPhone og iPad, og Googles norske stemme på Android). Spillet bruker bare stemmer for norsk (`nb`/`no`/`nn`), aldri dansk eller engelsk. Tekstene står i `js/data.js` (`TB.PHRASES`) og i `tools/phrases.json`.

Har ikke enheten en norsk stemme, blir det stille. Den kan legges til slik:
- **iPhone/iPad:** Innstillinger → Tilgjengelighet → Opplest innhold → Stemmer → Norsk.
- **Android:** Innstillinger → Tekst-til-tale → Googles talemotor → Installer talespråk → Norsk.

Lyden spilles også når iPhonen eller iPaden står på lydløs.

### Taleklipp fra ElevenLabs (ikke laget ennå)
Klippene **må lages med en norsk stemme**, aldri en engelsk stemme som blir bedt om å snakke norsk (se `CLAUDE.md` i rota). Skriptet bruker den norske stemmen Mia Starset med språket låst til norsk:

```sh
ELEVENLABS_API_KEY=... node tools/make-voice.js   # lager bare klippene som mangler
```

Lytt gjennom klippene. Legg deretter navnene til i `TB.VOICE_FILES` i `js/data.js` og i `FILES` i `sw.js`, og øk versjonen i `sw.js`. `node tools/test.js` sjekker at listene stemmer med filene.

## Offline og installasjon
Det fungerer som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. Service workeren (`sw.js`) lagrer alle filene. **Øk versjonen i `CACHE`** i `sw.js` når du endrer filer. Jernbanen, togene og byen lagres på enheten. Spillet er laget for nettbrett, og for telefon på tvers. På en telefon som holdes på høykant ber spillet om å snu skjermen.

## Filer
- `js/data.js`: kartet, skinnebitene, bygningene, togene og taletekstene
- `js/track.js`: hvordan skinnebitene henger sammen, og hvordan et tog følger sporet, snur og ser om sporet er ledig
- `js/art.js`: tegning av landskap, treskinner, bygninger, tog (ovenfra og fra siden) og ikoner
- `js/audio.js`: lydeffekter (Web Audio) og tale
- `js/ui.js`: lerret, trykk og dra, knapper, partikler, lagring og scener
- `js/world.js`: forsiden og jernbanen (bygge, kjøre, laste og levere, biler og bommer)
- `js/shop.js`: verkstedet
- `js/explain.js`: «Hvordan virker det?»
- `tools/test.js`: bygger, kjører, frakter og sjekker offline på fire skjermstørrelser (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/make-icons.js`: lager app-ikonene

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/togbyggeren/.
