# Dyregraveren 🦴

Del av [Barnespill](../README.md).

Spillet het først Dinograveren, og mappen heter fortsatt `dinograveren/` (den kan ikke flyttes uten at installerte spill og offline-lagringen slutter å virke).

Barnet er forsker og graver fram dinosaurer og andre dyr. Spillet passer fra omtrent 3–6 år, og har ingen tid og ingen måte å tape på.

## Slik spiller man
1. **Grav:** gni bort sanden med fingeren. Under ligger fire bein (hode, kropp, hale og bein). Telleren øverst viser hvor mange som er funnet. Leter man lenge, glitrer det der neste bein ligger.
2. **Sett sammen:** dra beina opp på skyggen av dinosauren. De smetter på plass når de er i nærheten, og et kort trykk på et bein sender det også på plass.
3. **Levende:** skjelettet blir til et levende dyr som brøler, og spillet sier hva det heter og én ting om det.
4. **Parken:** parken har innhegninger med gjerder mellom. Det nye dyret venter ved gjerdet med et lite merke som viser hva det spiser (🍖, 🐟 eller 🌿), og barnet drar det inn i en innhegning (eller trykker på en). Trykk på et dyr, så brøler det og spillet sier navnet. Trykk på hakken ⛏️ for å grave etter neste.

Med 🏠 øverst til venstre kommer man tilbake til forsiden av spillet, der «Alle spill» står.

## Innhegningene
- **Planteetere** kan bo sammen.
- **Rovdyr** (kjøttetere og fiskeeteren Spinosaurus) må bo alene. Står et rovdyr sammen med planteetere, jager det dem rundt. Står to rovdyr sammen, for eksempel løven og tigeren, slåss de: de braker sammen i en støvsky og spretter fra hverandre igjen.
- **Barnet velger vinneren:** trykk på et av rovdyrene som slåss, så vinner det. Vinneren får krone og brøler, og taperen hopper over gjerdet til en ledig innhegning. Man kan også bare dra dem fra hverandre.
- Der det er bråk, blir bakken rød, det står et ❗ over, og spillet ber barnet flytte dyret over gjerdet. Barnet kan når som helst dra et dyr til en annen innhegning. Mens man bærer et dyr, lyser innhegningene grønt der det er trygt og rødt der det blir bråk. Venter man lenge, viser en hånd et flytt som hjelper. Når alle har fred, sier spillet fra.
- Parken begynner med tre innhegninger og får flere etter hvert som man finner rovdyr (opptil femten), så det alltid er én til hvert rovdyr, én til planteeterne og én ledig.
- Hvem som bor hvor, lagres på enheten. Har man en samling fra før innhegningene kom, blir dyrene fordelt, og så må man rydde selv.

### Valget 🍖: rovdyrene spiser
På forsiden, under lydknappen, er det en knapp med 🍖. Vanligvis er den av (strek over), og da får rovdyrene aldri tak i noen. Slår man den på, spiser et rovdyr planteeteren andre gang det når den igjen. Det går noen sekunder, så barnet rekker å redde dyret. Det som blir spist, blir til bein igjen og forsvinner fra samlingen, og må graves fram på nytt. Rovdyr som slåss, skader ikke hverandre av seg selv, men velger barnet en vinner mens valget er på, spiser vinneren taperen.

Det er 22 dyr å finne, annenhver dinosaur og annet dyr, med kattedyrene tidlig: Tyrannosaurus rex, løve, Triceratops, tiger, Stegosaurus, gepard, Brachiosaurus, sebra, Ankylosaurus, leopard, Velociraptor, elefant, Parasaurolophus, ulv, Spinosaurus, sjiraff, gaupe, krokodille, snøleopard, neshorn, svart panter og kanin. Når alle er funnet, kan man fortsette å grave, og da dukker det opp tilfeldige dyr. Samlingen lagres på enheten.

## Lyd og tale
Spillet snakker norsk, så barnet trenger ikke å kunne lese. Tekstene står i `js/phrases.js`, og taleklippene ligger i `voice/`. De er laget med Piper, en fri norsk talesyntese. Endrer du en tekst, lager du klippet på nytt slik det står i [`tools/dino/README.md`](../tools/dino/README.md). Lyden kan slås av med 🔊 på forsiden.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. Spillet virker både på høykant og på tvers.

## Filer
- `js/game.js`: selve spillet
- `js/phrases.js`: taletekstene
- Resten (`js/core.js`, `js/dino.js`, `index.html`, `style.css`, `sw.js` og `manifest.webmanifest`) lages av `node tools/dino/build.js` fra [`tools/dino/`](../tools/dino/), som er felles for de fire dinosaurspillene. Kjør den etter alle endringer; da oppdateres også offline-lageret.
- Test: `node tools/dino/test.js`

