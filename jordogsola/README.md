# 🌍 Jorda og sola

Et spill for barn på 4–6 år om **hvorfor det blir morgen, dag, kveld og natt**, og **hvorfor vi har sommer og vinter** – sett fra Norge.
Alt spillet sier blir lest opp, så barn som ikke kan lese kan spille selv. Ingen tidspress.

## Lekene
| Lek | Hva barnet ser og lærer |
|---|---|
| 🌅 **Dag og natt** | Jorda snurrer foran sola. Sola lyser bare på den ene halvdelen: der er det dag, på den andre siden er det natt. Barnet drar i jorda (eller trykker ▶) og ser det norske flagget gå inn i lyset (morgen), være i lyset (dag) og gå ut i mørket (kveld og natt). Vinduet til venstre viser hjemme i Norge: himmelen, sola, månen, huset og barnet som leker ute eller sover. Prikkene under viser lyse og mørke timer i døgnet. |
| ❄️ **Årstidene** | Jorda går rundt sola på ett år. Jordaksen («pinnen») står på skrå og peker alltid samme vei. Om sommeren heller Norge mot sola: sola står høyt og dagene er lange. Om vinteren heller Norge bort fra sola: sola står lavt og dagene er korte. Banen er farget etter årstid, og jul 🎄 og 17. mai 🇳🇴 er merket. Vinduet viser Norge midt på dagen den dagen jorda er på. |
| ⭐ **Lek og svar** | Fem små oppgaver gir en stjerne: «Er det dag eller natt i Norge?», «Snurr jorda så det blir natt i Norge!», «Hvilken årstid er det?» og «Flytt jorda så det blir sommer i Norge!». Feil svar gir et hint, ikke straff. |

Med 🏠 **Sør-Norge** (Oslo) og 🏠 **Nord-Norge** (Tromsø) kan barnet se forskjellen: i Nord-Norge går ikke sola ned om sommeren (**midnattssol**) og kommer ikke opp om vinteren (**mørketid**).

Med 🐘 **Thailand** (Bangkok) ser barnet et sted nær midten av jorda: sola står høyt hele året (i april og august rett over hodet), dagene er nesten like lange (rundt 12 timer) hele året, og det blir aldri snø. Da viser knappene Thailands tre årstider – 🍃 **kjølig tid** (november–februar), 🔥 **varm tid** (mars–mai) og 🌧️ **regntid** (juni–oktober) – og banen rundt sola er farget etter dem. Vinduet viser palmer, et hus på påler og et tempel, og jorda har thailandsk flagg. Sola i vinduet tegnes med samme skala som i Norge, så barnet kan se hvor mye høyere den står i Thailand.

## Riktig, men enkelt
- Sola, jorda og klokka regnes ut ordentlig: jordaksen heller 23,4°, og solhøyden, soloppgang og solnedgang stemmer for Oslo, Tromsø og Bangkok (soltid, ikke norsk klokketid med sommertid).
- I «Dag og natt» ser vi jorda litt ovenfra, så Norge synes hele døgnet, og sola står alltid til høyre.
- I «Årstidene» er banen tegnet som en sirkel. Det er hellingen, ikke avstanden til sola, som gir årstidene.
- Årstidene følger månedene (vinter = desember–februar osv.). Nord-Norge har snø fra november til april.
- Jordkloden er tegnet med kart fra Natural Earth (fritt å bruke). Norge er rødt. Kartet lages med `tools/make-map.js`.

## Tale
Spillet bruker taleklipp i `voice/` når de er tatt i bruk (lista i `voice.js`), og ellers enhetens egen norske stemme (bare stemmer med `lang` nb/no/nn).
Klippene er laget med Piper sin norske stemme, lyttet gjennom og tatt i bruk. Nye klipp lages slik:
```
pip install piper-tts      # og ffmpeg
node tools/phrases.js && node tools/make-voice-piper.js
```
Nye klipp skal lyttes gjennom før de tas i bruk. Når de er godkjent: `node tools/phrases.js --ta-i-bruk`, og kjør `node tools/cache-versions.js` fra rota.
Uttale kan rettes i `tools/uttale.json` (samme format som i Tallmonsteret).

## Verktøy
- `node jordogsola/tools/test.js` – sjekker at sola står riktig, spiller alle lekene på tre skjermstørrelser og tar skjermbilder i `screenshots/`.
- `node jordogsola/tools/make-icons.js` – tegner app-ikonene.
- `node jordogsola/tools/make-map.js` – lager `img/kart.png` (se fila for hvordan).
