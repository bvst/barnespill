# Barnespill 🎮

En samling enkle spill for barn. Spillene virker offline og kan installeres på iPhone, iPad og Android.

Hvert spill ligger i sin egen mappe og er en selvstendig webapp (PWA) med egen service worker og eget app-ikon.

| Spill | Mappe | Kort om spillet |
|---|---|---|
| 🏁 Dyreløpet | [`dyrelopet/`](dyrelopet/) | To baner: Dyrebanen (gepard, kanin, bjørn, pingvin) og Kattebanen (løve, tiger, gepard, leopard). Bytt dyr underveis, samle ting og få ekstra fart. |
| 🏎️ Bilvenner | [`rallypals/`](rallypals/) | 3D-bilspill: velg sjåfør og kjøretøy, og kjør 9 baner som blir vanskeligere – med hemmelige snarveier bak busker (fulle av hummere!), loop, kjøring på veggen, tunnel under havet og hopp over vann. |
| 🚂 Togbyggeren | [`togbyggeren/`](togbyggeren/) | Byggespill med oppdrag som lærer bort én ting av gangen: bygg tog, kjør passasjerer, legg skinner, stasjoner, sporveksler og broer, frakt stein, melk og planker så byen vokser – og så fri bygging. Viser også hvordan damplok, sporveksel og bom virker. |
| 🐾 Dyrepasseren | [`dyrepasseren/`](dyrepasseren/) | Rolig stellespill uten tidspress: gi gepard, kanin, bjørn og pingvin mat, bad, lek og søvn, og pynt dem. Tale med enhetens norske stemme, så barn som ikke kan lese kan spille selv. |
| 🧩 Labyrinten | [`labyrint/`](labyrint/) | Finn veien gjennom en labyrint ved å tegne med fingeren. Visk ut, angre og velg mellom 5 vanskelighetsgrader. |
| 🔍 Finn fem feil | [`finnfeil/`](finnfeil/) | To bilder som er nesten like. Trykk der de er forskjellige og finn de fem feilene. 100 bilder som blir litt vanskeligere etter hvert – bare trykk Start. |
| 🏗️ Byggeplassen | [`byggeplassen/`](byggeplassen/) | Rolig byggespill: velg hus, høyhus, låve, butikk eller fyrtårn. Grav hull, støp grunnmur, løft vegger med kran, mal og sett inn vinduer. Husene blir stående og blir til en gate. |
| 🐠 Tegneakvariet | [`tegneakvariet/`](tegneakvariet/) | Laget for iPad: tegn en fisk, manet, krabbe eller sjøstjerne og slipp den ut i et stort akvarium der den svømmer, spiser og vokser. Rolig, uten tidspress og uten tekst. Støtter Apple Pencil, flere fingre og vipping. |
| 🚂 Togreisen | [`togreisen/`](togreisen/) | Togspill om selve reisen: vær lokfører gjennom Norge, på safari i Kenya, Tanzania, Uganda og Rwanda, eller jorda rundt, se dyr og landskap, tut i fløyta og stopp på stasjonene. Dyrene du ser havner i et dyrealbum. |
| 👾 Tallmonsteret | [`tallmonsteret/`](tallmonsteret/) | Mattespill for 4–6 år: tell, mat monsteret med akkurat riktig antall, finn hvor det er flest, pluss og minus med ting man ser, og mønstre og tallrekker. Alt leses opp, og hvert spill tilpasser nivået til barnet. |
| ✏️ Skriveleken | [`skriveleken/`](skriveleken/) | Lær å skrive for 4–6 år: følg streker og bokstaver med fingeren i riktig retning, store og små bokstaver A–Å, skriv ord og navnet ditt, og en fri tavle. Alt leses opp, og hjelpen blir mindre etter hvert. |

`index.html` i rota er en forside med lenker til alle spillene.

## App med «spill sammen» over Bluetooth
Mappen [`app/`](app/) pakker spillene som en app for iOS (TestFlight) og Android, slik at to enheter kan spille sammen over Bluetooth uten internett. Se [`app/README.md`](app/README.md).

## Legge til et nytt spill
1. Lag en ny mappe, for eksempel `mittspill/`, med en egen `index.html`.
2. For offline-bruk: legg en `sw.js` og en `manifest.webmanifest` i mappen, og bruk relative stier (`./`) slik at alt holder seg innenfor mappen.
   Alle spillene deler samme nettside, så en service worker må **bare slette sine egne cacher** (gi cachene et eget prefiks, f.eks. `mittspill-v1`), ellers sletter den offline-dataene til de andre spillene.
3. Legg spillet til i tabellen over og i `index.html` i rota.

## Publisering
Med GitHub Pages (*Settings → Pages → Deploy from a branch*) blir forsiden `https://<bruker>.github.io/barnespill/`, og hvert spill får sin egen adresse, for eksempel `…/barnespill/dyrelopet/`. Åpne spillets adresse én gang med nett og legg det til på Hjem-skjermen.

Kjør lokalt: `python3 -m http.server` i rota, og åpne http://localhost:8000.
