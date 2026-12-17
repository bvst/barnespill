# 🚂 Togreisen

Et togspill for barn der **selve reisen** er det viktigste. Du er lokfører og kjører toget gjennom mange landskap. Du ser på dyr og natur, tuter i fløyta og stopper på stasjonene så passasjerene kan gå på og av.

## Reisene
| Reise | Landskap |
|---|---|
| 🇳🇴 Gjennom Norge | Oslo (byen) → Hamar (gården) → Trysil (skogen, med regn og regnbue) → Dovre (fjellet, med tunnel) → Geiranger (bro over fjorden, fossefall) → Svalbard (natt, snø og nordlys) |
| 🦁 Safari i Afrika | Rett inn på safari: Masai Mara i Kenya (løve, sjiraff, sebra, gnu, gepard, struts, vortesvin) → Serengeti i Tanzania med Kilimanjaro (elefant, neshorn, bøffel, hyene, impala, leopard) → Victoriasjøen i Uganda (flodhest, krokodille, flamingo, fiskeørn, frosk) → gorillaskogen i Rwanda (gorilla, ape, papegøye, kameleon, sommerfugl, slange). Mange dyr går i flokk. |
| 🌍 Jorda rundt | Hawaii (bro over havet) → Kina (bambus og fjell) → Uluru (Australia) → Grand Canyon (Amerika) → Sydpolen (sørlys) |

## Slik spiller du
- 🐇 / 🐢 / 🛑 bestemmer farten (piltaster på tastatur).
- 🛑 når det står «Neste stasjon» får toget til å stoppe av seg selv ved perrongen. Da går passasjerene av og på.
- 📯 **TUT!** (eller mellomrom, eller trykk på toget) tuter. Dyrene hopper, og noen dyr som gjemmer seg (ugla i busken, krokodilla i vannet, hvalen …) kommer fram.
- 👆 Trykk på et dyr for å høre og se hva det heter. Dyret havner i **dyrealbumet**.
- 👀 Øverst til venstre ser du hvilke dyr som bor der toget er nå.
- Velg lokfører (barn eller dyr) og tog (damptog eller ekspresstog) i menyen.

Dyrenavn og stasjoner leses høyt hvis enheten har en norsk stemme (iPhone og iPad har det). Lydknappen 🔊 skrur av både lyd og tale.

## Teknisk
- `index.html`, `style.css` og `game.js`: ingen eksterne filer. Landskap og tog tegnes med kode, og lyden lages med Web Audio.
- Dyrene er emoji når emojien viser hele dyret. Der emojien bare er et hode (løve, sebra, sjiraff, rev, bjørn, panda …) eller ikke finnes (gnu, struts, impala, hyene, vortesvin), er dyret tegnet med kode (`VEC` i `game.js`), med bein som går og hale.
- `sw.js` lagrer spillet for offline-bruk og sletter bare sine egne `togreisen-`-cacher.
- `tools/test.js` kjører alle reisene fra start til endestasjon i en nettleser (Playwright), og `tools/make-icons.js` tegner app-ikonene.

```bash
node togreisen/tools/test.js
```

## Tale
Spillet sier navnene på dyrene, stasjonene og landskapene. Det bruker taleklipp i `voice/` når de finnes, ellers enhetens egen norske stemme (bare `nb`/`no`/`nn`, aldri en annen).

Klippene lages med Piper og den norske stemmen «talesyntese», i rolig tempo for barn på 4–6 år:

```sh
pip install piper-tts                 # og ffmpeg
node tools/phrases.js                 # lager lista over alt spillet kan si (tools/phrases.json)
node tools/make-voice-piper.js        # lager klippene som mangler
node tools/phrases.js                 # legger klippene inn i voice.js og sw.js
```

Ord som Piper uttaler feil (for eksempel Gepard, Elefant og Geiranger), rettes med lydskrift i ordlista i `tools/uttale.json`. Lytt gjennom nye klipp før de tas i bruk (se `CLAUDE.md`), og kjør `node tools/cache-versions.js` fra rota. Kjør `node tools/phrases.js` på nytt når spillet får nye dyr, stasjoner eller reiser.
