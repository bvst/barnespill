# Badebukkene 🐐💦

Del av [Barnespill](../README.md).

De tre bukkene Bruse gidder ikke mer gress, og drar på badeland i stedet for til seters. Der ligger trollet og vil ha fred. Et 3D-spill for barn på omtrent 4–6 år. **Spill** gir hele fortellingen fra start til slutt, og de fire bildene gir én lek om gangen. Man kan ikke tape.

| Lek | Hva barnet gjør |
|---|---|
| Garderoben | Drar tre baderinger til riktig bukk. For liten ring spretter av, for stor ring detter ned. |
| Vannsklia | Styrer bukkene med fingeren og fanger badeender. Den minste er tregest, den store er raskest, og plasker mest på trollet. |
| Stupetårnet | Velger bukk og høyde. Store bukker og høye hopp gir store plask, og når bøtta er full, tømmes den over trollet. |
| Vannkrig | Trykker på trollet når det dukker opp under badebroen. Er man for sen, er det bukken som blir våt. |

Figurer, tekster og scener er laget for dette spillet. Utgangspunktet er folkeeventyret om de tre bukkene Bruse.

## Filene
| Fil | Hva den gjør |
|---|---|
| `js/data.js` | Alt som blir sagt, hvem som sier det, og stemmeleiet |
| `js/figures.js` | Bukkene, trollet, badeanda og baderingene i 3D, med pels, blikk, munn og bevegelser |
| `js/stage.js` | Lys, himmel, vann, sprut, palmer og kamera. På trege enheter slås skygger av og oppløsningen ned. |
| `js/main.js` | Hovedløkke, fingre, knapper og rekkefølgen på scenene |
| `js/park.js` | Forsiden, innledningen og slutten |
| `js/ring.js`, `js/slide.js`, `js/dive.js`, `js/bridge.js` | De fire lekene |
| `js/vendor/three.min.js` | three.js r149 (MIT), den samme som i Bilvenner |

## Etter en endring
```sh
node tools/build.js         # skriver js/voicelist.js og fillisten og versjonen i sw.js
node tools/test.js          # spiller hele fortellingen på tre skjermstørrelser og sjekker offline
node tools/make-icons.js    # lager app-ikonene og bildene på knappene på nytt
```

## Tale
Taleklippene lages med Piper og en norsk stemme (`no_NO-talesyntese-medium`). Bukkene og trollet får hver sin tonehøyde. Nye klipp legges i `tools/venter/` og er ikke med i spillet før eieren har hørt gjennom dem:
```sh
node tools/make-voice.js                             # lager klippene som mangler
mv tools/venter/*.mp3 voice/ && node tools/build.js   # tar dem i bruk når de er godkjent
```
Mangler et klipp, leser enhetens egen norske stemme teksten. Teksten vises også på skjermen.
