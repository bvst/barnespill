# Dinoredderen 🌋

Del av [Barnespill](../README.md).

Enkle oppgaver for barn fra omtrent 4–7 år. Vulkanen buldrer i bakgrunnen, men det er ingen tid og ingen måte å tape på: ungene venter til veien er trygg.

## Slik spiller man
Dinosaurungene går av seg selv mot mammaen sin, og stopper når noe sperrer veien. En tankeboble viser hva som trengs.

| Hinder | Løsning |
|---|---|
| Hull i veien (elv) | Dra en stokk 🪵 over hullet så det blir en bro, eller dra en stein 🪨 opp i hullet. |
| Stor stein på stien | Dra den bort. Den kan brukes til å fylle et hull senere. |
| En dinosaur som sover i veien | Trykk på den tre ganger, så våkner den og flytter seg. |

Et kort trykk på en stokk eller en stein sender den til nærmeste hull, så det går an å klare seg uten å dra. Venter man lenge, viser en pekefinger hva man kan gjøre. Ligger stokken eller steinen igjen langt bak, ruller den etter.

De åtte første brettene lærer bort én ting om gangen (de står i `LEVELS` øverst i `js/game.js`). Etterpå lages brettene tilfeldig, med én til tre unger og en ny dinosaurart for hvert brett. Spillet husker hvilket brett man er på.

## Lyd og tale
Spillet snakker norsk, så barnet trenger ikke å kunne lese. Tekstene står i `js/phrases.js`, og taleklippene ligger i `voice/`. De er laget med Piper, en fri norsk talesyntese. Endrer du en tekst, lager du klippet på nytt slik det står i [`tools/dino/README.md`](../tools/dino/README.md). Lyden kan slås av med 🔊 på forsiden.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. Spillet virker både på høykant og på tvers.

## Filer
- `js/game.js`: selve spillet
- `js/phrases.js`: taletekstene
- Resten (`js/core.js`, `js/dino.js`, `index.html`, `style.css`, `sw.js` og `manifest.webmanifest`) lages av `node tools/dino/build.js` fra [`tools/dino/`](../tools/dino/), som er felles for de fire dinosaurspillene. Kjør den etter alle endringer; da oppdateres også offline-lageret.
- Test: `node tools/dino/test.js`

