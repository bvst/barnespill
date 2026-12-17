# 👾 Tallmonsteret

Et mattespill for barn på 4–6 år. Det grønne Tallmonsteret leker med tall sammen med barnet.
Alt spillet ber om blir lest opp, så barn som ikke kan lese kan spille selv. Ingen tidspress.

## Lekene
| Lek | Hva barnet lærer |
|---|---|
| 🍎 **Telle** | Telle ting og koble antallet til tallet. Trykk på tingene for å telle selv – hver ting får et tall. |
| 😋 **Mat monsteret** | Telle opp akkurat så mange som monsteret ber om. Monsteret teller høyt mens det spiser. På høyere nivå må barnet selv trykke ✔ når monsteret har fått nok. |
| 🎈 **Hvor er det flest?** | Sammenligne mengder: flest og færrest, og senere størst og minst tall. Fra nivå 3 er tingene i den største gruppen mindre, så barnet må telle og ikke bare se. |
| ➕ **Pluss og minus** | Flere kommer, eller noen drar sin vei – med regnestykket under. Monsteret leser regnestykket høyt («To pluss en er tre!»). |
| ❓ **Hva kommer nå?** | Mønstre (🍎🍌🍎🍌 …), neste tall, tallet som mangler og telling baklengs. |

## Slik lærer spillet bort
- **Tierramme**: på de letteste nivåene har tallknappene prikker i en ramme med fem og fem ruter, så barnet ser hvor mye tallet er.
- **Hjelp i stedet for straff**: ved feil svar sier monsteret «Vi teller sammen» og teller tingene én og én med tall over.
- **Tilpasset nivå** (1–5) for hver lek: tre riktige på første forsøk gir et nivå opp, og to runder på rad med flere feil gir et nivå ned. Nivået huskes på enheten.
- Fem runder gir en stjerne ⭐ og en liten fest.
- 👂 leser oppgaven en gang til. Monsteret kan også trykkes på.

## Tale
Spillet bruker taleklipp i `voice/` når de er tatt i bruk (lista i `voice.js`), og ellers enhetens egen norske stemme (bare stemmer med `lang` nb/no/nn).
Klippene lages med Piper sin norske stemme:
```
pip install piper-tts      # og ffmpeg
node tools/phrases.js && node tools/make-voice-piper.js
```
Nye klipp skal lyttes gjennom før de tas i bruk. Når de er godkjent: `node tools/phrases.js --ta-i-bruk`, og kjør `node tools/cache-versions.js` fra rota.
Uttale kan rettes i `tools/uttale.json` (samme format som i Togreisen og Dyrepasseren).

## Verktøy
- `node tallmonsteret/tools/test.js` – spiller alle lekene på flere nivåer og skjermstørrelser, og tar skjermbilder i `screenshots/`.
- `node tallmonsteret/tools/make-icons.js` – tegner app-ikonene.
