# Dinotrampen 🦖

Del av [Barnespill](../README.md).

Fri lek uten mål, poeng eller tid. Passer fra omtrent 2–6 år.

## Slik spiller man
Velg én av åtte dinosaurer. **Hold fingeren der dinosauren skal gå**, så tramper den dit. Jungelen fortsetter så langt man vil, i begge retninger.

| Det man møter | Hva som skjer |
|---|---|
| Mat | Dinosauren spiser når den kommer bort til maten. Planteetere finner busker med bær, kjøtteterne finner kjøttbein, og Spinosaurus finner fisk som hopper. Maten kommer tilbake etter en stund. |
| Sølepytt | Plask! Dinosauren blir gjørmete. |
| Dam | Plask! Gjørma vaskes av. |
| Stein | Dinosauren sparker den av gårde. |
| Egg | Egget klekkes, og ungen følger etter. Opptil seks unger går på rekke. |
| Palme | Brøl eller hopp, så faller det ned kokosnøtter som kan sparkes. |

- **🦖 Brøl:** skjermen rister, og ungene hopper og svarer. Et trykk på dinosauren gir også et brøl.
- **🦘 Hopp:** dinosauren hopper og lander med et dunk, så steinene spretter.
- **🏠:** velg en annen dinosaur.

## Lyd og tale
Spillet snakker norsk, så barnet trenger ikke å kunne lese. Tekstene står i `js/phrases.js`, og taleklippene ligger i `voice/`. De er laget med Piper, en fri norsk talesyntese. Endrer du en tekst, lager du klippet på nytt slik det står i [`tools/dino/README.md`](../tools/dino/README.md). Lyden kan slås av med 🔊 på forsiden.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. Spillet virker både på høykant og på tvers.

## Filer
- `js/game.js`: selve spillet
- `js/phrases.js`: taletekstene
- Resten (`js/core.js`, `js/dino.js`, `index.html`, `style.css`, `sw.js` og `manifest.webmanifest`) lages av `node tools/dino/build.js` fra [`tools/dino/`](../tools/dino/), som er felles for de fire dinosaurspillene. Kjør den etter alle endringer; da oppdateres også offline-lageret.
- Test: `node tools/dino/test.js`

