# 🇹🇭 Hos Yai i Thailand

Et spill for barn på 4–6 år om **Thailand og thailandsk kultur**, sett fra landsbyen Khao Wong i Kalasin (Isan), der Yai (ยาย, mormor) bor.
Laget for barn som er halvt norske og halvt thailandske: de kan litt thai, men kjenner ikke alt som er annerledes enn i Norge.

Alt blir lest opp på **norsk**. Viktige ord vises på et ordkort med **thailandsk skrift**, lydskrift og norsk, og ordet sies med en **thailandsk stemme**. Ingen tidspress, og feil svar gir en forklaring, ikke straff.

## Lekene
| Lek | Hva barnet gjør og lærer |
|---|---|
| 🌾🐃 **Risåkeren** | Et helt år med ris: den varme tiden (ฤดูร้อน) er tørr, så barnet skyter opp en bang fai-rakett for å be om regn. Så kommer regntiden (ฤดูฝน): vannbøffelen (ควาย) og den lille traktoren (ควายเหล็ก) pløyer, barnet planter (ดำนา), passer på risen med sol og regn, og høster gullgul ris i den kjølige tiden (ฤดูหนาว). Klebris (ข้าวเหนียว) i riskurven (กระติ๊บ) – แซบ! Til slutt kassava og sukkerrør. |
| 🥭🌶️ **Markedet** | Yai har en handleliste med bilder. Barnet finner frukten på marked (ตลาด) – mango, mangostan, durian, rambutan, papaya, chili, lime … – betaler med 10-baht-mynter og teller på thai (หนึ่ง, สอง, สาม). Så lager Yai som tam (ส้มตำ) – เผ็ด! |
| 🙏🏠 **Hos Yai** | Fem små spørsmål om skikker: hilse med wai (ไหว้), sko av inne og i templet, gi mat til munkene (ตักบาตร), åndehuset (ศาลพระภูมิ), ikke ta på hodet, ikke pek med føttene, «har du spist?» (กินข้าวหรือยัง), la gekkoen (ตุ๊กแก) være, og si takk (ขอบคุณ). Barnet velger mellom to svar, og Yai forklarer hvorfor. |
| 💦🪷 **Høytider** | Velg én av tre: **Songkran** (sprut vann og hell vann over hendene til Yai), **Bun Bang Fai** (pynt raketten og skyt den opp for regn) eller **Loi Krathong** (lag en krathong og sett den på elva under fullmånen). |
| 👘🧵 **Phu Thai** | Kle en dukke i Phu Thai-klær: den svarte blusen med røde kanter (เสื้อ), skjørtet pha sin (ผ้าซิ่น), skulderskjerfet praewa (แพรวา) og sølv (เงิน). Så veve mønster i silke (ผ้าไหม): hvilken farge kommer nå? |
| 📖 **Ordene mine** | Alle thailandske ord barnet har lært, med bilde. Trykk for å høre ordet igjen. |

Hver lek gir en stjerne. Ordene barnet har sett, huskes på enheten.

## Norge og Thailand
Spillet peker på det som er annerledes enn hjemme: tre årstider (varm, regn, kjølig) i stedet for fire, ris i stedet for poteter, klebris som spises med hendene, sko av inne, wai i stedet for håndtrykk, munker om morgenen, nyttår i april med vannkrig, og at det er lurt å la gekkoen være fordi den spiser mygg.

## Tale
- Norsk: Piper sin norske stemme (`no_NO-talesyntese-medium`) → `voice/`.
- Thai: Piper sin thailandske stemme (`th_TH-tsync2-medium`) → `voice/th/`. Ord på thai skal aldri leses av den norske stemmen, og norsk aldri av den thailandske (se CLAUDE.md).
- Spillet bruker bare klipp som står i `voice.js`. Ellers bruker det enhetens egen stemme: norsk (`lang` nb/no/nn) for norsk og thai (`lang` th) for thai. Finnes ingen thailandsk stemme, vises ordet bare på kortet.

Nye klipp:
```
pip install piper-tts                                   # og ffmpeg
pip install --no-deps tltk unicode-rbnf && pip install nltk scikit-learn sklearn-crfsuite gensim   # for thai
node tools/phrases.js && node tools/make-voice-piper.js && node tools/make-voice-piper.js --th
python3 tools/check-thai.py                             # grov sjekk av thai med talegjenkjenning
```
Nye klipp skal lyttes gjennom før de tas i bruk – de thailandske helst av en som snakker thai. Når de er godkjent: `node tools/phrases.js --ta-i-bruk`, og kjør `node tools/cache-versions.js` fra rota.
Uttale kan rettes i `tools/uttale.json` (norsk) og `tools/uttale-th.json` (thai), samme format som i Jorda og sola.

## Verktøy
- `node thailand/tools/test.js [mappe]` – spiller alle lekene automatisk på nettbrett og mobil, sjekker feil og at alle filer i `sw.js` finnes. Med en mappe lagres skjermbilder.
- `node thailand/tools/make-icons.js` – tegner app-ikonene.

Tegningene (Yai, munken, huset på påler, åndehuset, durian, mangostan, raketten, krathongen, Phu Thai-dukken …) er SVG i `art.js`. Resten er emoji.
