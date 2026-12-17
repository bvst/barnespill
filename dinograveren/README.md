# Dinograveren 🦴

Del av [Barnespill](../README.md).

Barnet er dinosaurforsker. Spillet passer fra omtrent 3–6 år, og har ingen tid og ingen måte å tape på.

## Slik spiller man
1. **Grav:** gni bort sanden med fingeren. Under ligger fire bein (hode, kropp, hale og bein). Telleren øverst viser hvor mange som er funnet. Leter man lenge, glitrer det der neste bein ligger.
2. **Sett sammen:** dra beina opp på skyggen av dinosauren. De smetter på plass når de er i nærheten, og et kort trykk på et bein sender det også på plass.
3. **Levende:** skjelettet blir til en levende dinosaur som brøler, og spillet sier hva den heter og én ting om den.
4. **Dinoparken:** alle dinosaurene man har funnet går rundt her. Trykk på en, så brøler den og spillet sier navnet. Trykk på hakken ⛏️ for å grave etter neste.

Det er åtte dinosaurer å finne: Tyrannosaurus rex, Triceratops, Stegosaurus, Brachiosaurus, Ankylosaurus, Velociraptor, Parasaurolophus og Spinosaurus. Når alle er funnet, kan man fortsette å grave, og da dukker det opp tilfeldige dinosaurer. Samlingen lagres på enheten.

## Lyd og tale
Spillet snakker norsk, så barnet trenger ikke å kunne lese. Tekstene står i `js/phrases.js`, og taleklippene ligger i `voice/`. De er laget med Piper, en fri norsk talesyntese. Endrer du en tekst, lager du klippet på nytt slik det står i [`tools/dino/README.md`](../tools/dino/README.md). Lyden kan slås av med 🔊 på forsiden.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. Spillet virker både på høykant og på tvers.

## Filer
- `js/game.js`: selve spillet
- `js/phrases.js`: taletekstene
- Resten (`js/core.js`, `js/dino.js`, `index.html`, `style.css`, `sw.js` og `manifest.webmanifest`) lages av `node tools/dino/build.js` fra [`tools/dino/`](../tools/dino/), som er felles for de fire dinosaurspillene. Kjør den etter alle endringer; da oppdateres også offline-lageret.
- Test: `node tools/dino/test.js`

