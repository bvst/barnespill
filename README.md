# Barnespill 🎮

En samling enkle spill for barn. Spillene virker offline og kan installeres på iPhone, iPad og Android.

Hvert spill ligger i sin egen mappe og er en selvstendig webapp (PWA) med egen service worker og eget app-ikon.

| Spill | Mappe | Kort om spillet |
|---|---|---|
| 🏁 Dyreløpet | [`dyrelopet/`](dyrelopet/) | To baner: Dyrebanen (gepard, kanin, bjørn, pingvin) og Kattebanen (løve, tiger, gepard, leopard). Bytt dyr underveis, samle ting og få ekstra fart. |
| 🏎️ Rally Pals | [`rallypals/`](rallypals/) | Bilspill: velg sjåfør og kjøretøy, og kjør 8 baner som blir vanskeligere – med snarveier, tunnel under havet og hopp over vann. |
| 🚂 Togbyggeren | [`togbyggeren/`](togbyggeren/) | Byggespill: bygg din egen jernbane med skinner, sporveksler, broer og tunneler, sett sammen egne tog, frakt tømmer, melk og stein så byen vokser, og se hvordan damplok, sporveksel og bom virker. |
| 🐾 Dyrepasseren | [`dyrepasseren/`](dyrepasseren/) | Rolig stellespill uten tidspress: gi gepard, kanin, bjørn og pingvin mat, bad, lek og søvn, og pynt dem. Norsk tale, så barn som ikke kan lese kan spille selv. |
| 🖍️ Tegnestua | [`tegnestua/`](tegnestua/) | Fem tegnespill i ett: tegn fritt med pensel, glitter og stempler, fargelegg bilder, trylletegn med speil, prikk til prikk med tall, og tegninger som blir levende og flyr, går og svømmer. |
| 🦴 Dinograveren | [`dinograveren/`](dinograveren/) | Gni bort sanden og finn dinosaurbein, sett skjelettet sammen, og se dinosauren bli levende og flytte inn i dinoparken. Åtte dinosaurer å finne. |
| 🥚 Dinoegget | [`dinoegget/`](dinoegget/) | Velg et egg, bank på det så det klekkes, og gi ungen riktig mat (blader, kjøtt eller fisk) til den har vokst seg stor. |
| 🦖 Dinotrampen | [`dinotrampen/`](dinotrampen/) | Fri lek uten mål: velg en dinosaur og tramp gjennom jungelen. Brøl, hopp, spis, plask i gjørme, spark steiner og få dinosaurunger på slep. |
| 🌋 Dinoredderen | [`dinoredderen/`](dinoredderen/) | Hjelp dinosaurungene hjem til mamma: dra stokker over elva, flytt steiner og vekk den som sover midt i veien. |
| ✈️ Flyskolen | [`flyskolen/`](flyskolen/) | Sett sammen og fly propellfly, passasjerfly og jagerfly: gi gass, lett, fang stjerner og land. Se hvordan vingen, propellen, jetmotoren og rorene virker. Norsk tale. |
| 🧱 Klossebyggeren | [`klossebyggeren/`](klossebyggeren/) | Byggespill med klosser på en byggeplate: bygg helt fritt med klosser, plater, tak, vinduer, hjul og figurer i 18 farger, eller følg byggeboka steg for steg og bygg tårn, and, tre, bil, rakett, robot, hus og borg. Norsk tale. |

`index.html` i rota er en forside med lenker til alle spillene.

## Legge til et nytt spill
1. Lag en ny mappe, for eksempel `mittspill/`, med en egen `index.html`.
2. For offline-bruk: legg en `sw.js` og en `manifest.webmanifest` i mappen, og bruk relative stier (`./`) slik at alt holder seg innenfor mappen.
   Alle spillene deler samme nettside, så en service worker må **bare slette sine egne cacher** (gi cachene et eget prefiks, f.eks. `mittspill-v1`), ellers sletter den offline-dataene til de andre spillene.
3. Legg spillet til i tabellen over og i `index.html` i rota.

## Dinosaurspillene
De fire dinosaurspillene deler tegninger, lyd og tale. Den felles koden ligger i [`tools/dino/`](tools/dino/) og kopieres inn i hvert spill, slik at hvert spill fortsatt er en selvstendig webapp som virker offline:

```sh
node tools/dino/build.js        # kopierer felles kode inn i spillene og skriver sw.js på nytt (kjør etter alle endringer)
node tools/dino/test.js         # spiller gjennom alle fire spillene på tre skjermstørrelser og sjekker offline
node tools/dino/make-icons.js   # lager app-ikonene
node tools/dino/make-voice.js   # lager norske taleklipp med Piper (fri talesyntese, kjører på egen maskin)
```

Se [`tools/dino/README.md`](tools/dino/README.md) for mer.

## Publisering
Med GitHub Pages (*Settings → Pages → Deploy from a branch*) blir forsiden `https://<bruker>.github.io/barnespill/`, og hvert spill får sin egen adresse, for eksempel `…/barnespill/dyrelopet/`. Åpne spillets adresse én gang med nett og legg det til på Hjem-skjermen.

Kjør lokalt: `python3 -m http.server` i rota, og åpne http://localhost:8000.
