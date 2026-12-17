# Dinoegget 🥚

Del av [Barnespill](../README.md).

Et rolig spill for barn fra omtrent 3–6 år, uten tid og uten måte å tape på.

## Slik spiller man
1. **Velg et egg:** det ligger tre egg i reiret. Fargen på flekkene røper hvem som bor inni.
2. **Klekk det:** bank på egget fem ganger, så sprekker det og ungen kommer ut.
3. **Gi mat:** dra maten til ungen, eller bare trykk på maten. Planteetere vil ha blader 🌿, kjøtteterne vil ha kjøtt 🍖, og Spinosaurus vil ha fisk 🐟. Feltet øverst og tankebobla viser hva denne dinosauren spiser. Får den feil mat, rister den på hodet og sier hva den vil ha.
4. **Stor:** etter seks måltider er dinosauren voksen. Den brøler, takker for maten og går bort til de andre. De man har fôret opp, står på åsen i bakgrunnen.

Trykker man på dinosauren, brøler den. Jo større den er, jo dypere er brølet.

## Lyd og tale
Spillet snakker norsk, så barnet trenger ikke å kunne lese. Tekstene står i `js/phrases.js`, og taleklippene ligger i `voice/`. De er laget med Piper, en fri norsk talesyntese. Endrer du en tekst, lager du klippet på nytt slik det står i [`tools/dino/README.md`](../tools/dino/README.md). Lyden kan slås av med 🔊 på forsiden.

## Offline og installasjon
Det fungerer på samme måte som de andre spillene: åpne adressen én gang med nett, og legg spillet til på Hjem-skjermen. All grafikk er tegnet med kode. Spillet virker både på høykant og på tvers.

## Filer
- `js/game.js`: selve spillet
- `js/phrases.js`: taletekstene
- Resten (`js/core.js`, `js/dino.js`, `index.html`, `style.css`, `sw.js` og `manifest.webmanifest`) lages av `node tools/dino/build.js` fra [`tools/dino/`](../tools/dino/), som er felles for de fire dinosaurspillene. Kjør den etter alle endringer; da oppdateres også offline-lageret.
- Test: `node tools/dino/test.js`

