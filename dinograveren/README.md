# Dinograveren 🦴

Del av [Barnespill](../README.md).

Barnet er forsker og graver fram dinosaurer og andre dyr. Spillet passer fra omtrent 3–6 år, og har ingen tid og ingen måte å tape på.

## Slik spiller man
1. **Grav:** gni bort sanden med fingeren. Under ligger fire bein (hode, kropp, hale og bein). Telleren øverst viser hvor mange som er funnet. Leter man lenge, glitrer det der neste bein ligger.
2. **Sett sammen:** dra beina opp på skyggen av dinosauren. De smetter på plass når de er i nærheten, og et kort trykk på et bein sender det også på plass.
3. **Levende:** skjelettet blir til et levende dyr som brøler, og spillet sier hva det heter og én ting om det.
4. **Parken:** parken har tre innhegninger med gjerder mellom. Det nye dyret venter ved gjerdet med et lite merke som viser hva det spiser (🍖, 🐟 eller 🌿), og barnet drar det inn i en innhegning (eller trykker på en). Trykk på et dyr, så brøler det og spillet sier navnet. Trykk på hakken ⛏️ for å grave etter neste.

## Innhegningene
Kjøttetere (og fiskeeteren Spinosaurus) og planteetere kan ikke bo sammen. Står de i samme innhegning, jager kjøtteterne planteeterne rundt: bakken blir rød, det står et ❗ over, og spillet ber barnet flytte dyret over gjerdet. Ingen blir tatt eller skadet, planteeterne løper bare unna og ser redde ut. Barnet kan når som helst dra et dyr til en annen innhegning. Mens man bærer et dyr, lyser innhegningene grønt der det er trygt og rødt der det blir bråk. Venter man lenge, viser en hånd et flytt som hjelper. Når alle har fred, sier spillet fra. Hvem som bor hvor, lagres på enheten.

På tvers står innhegningene ved siden av hverandre, på høykant bak hverandre. Har man en samling fra før innhegningene kom, blir dinosaurene fordelt på de tre innhegningene, og så må man rydde selv.

Det er seksten dyr å finne, annenhver dinosaur og annet dyr: Tyrannosaurus rex, løve, Triceratops, sebra, Stegosaurus, elefant, Brachiosaurus, ulv, Ankylosaurus, sjiraff, Velociraptor, krokodille, Parasaurolophus, neshorn, Spinosaurus og kanin. Når alle er funnet, kan man fortsette å grave, og da dukker det opp tilfeldige dyr. Samlingen lagres på enheten.

## Lyd og tale
Spillet snakker norsk, så barnet trenger ikke å kunne lese. Tekstene står i `js/phrases.js`, og taleklippene ligger i `voice/`. De er laget med Piper, en fri norsk talesyntese. Endrer du en tekst, lager du klippet på nytt slik det står i [`tools/dino/README.md`](../tools/dino/README.md). Klippene for de nye dyrene og innhegningene venter på gjennomlytting i `tools/dino/venter/dinograveren/`; til de er godkjent, leser enhetens norske stemme de tekstene. Lyden kan slås av med 🔊 på forsiden.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. Spillet virker både på høykant og på tvers.

## Filer
- `js/game.js`: selve spillet
- `js/phrases.js`: taletekstene
- Resten (`js/core.js`, `js/dino.js`, `index.html`, `style.css`, `sw.js` og `manifest.webmanifest`) lages av `node tools/dino/build.js` fra [`tools/dino/`](../tools/dino/), som er felles for de fire dinosaurspillene. Kjør den etter alle endringer; da oppdateres også offline-lageret.
- Test: `node tools/dino/test.js`

