# Ramakien 👹🏹

Del av [Barnespill](../README.md).

Et fortellerspill for barn fra omtrent 4–6 år (og gjerne litt eldre). Det følger **Ramakien (รามเกียรติ์)**, Thailands store nasjonaleventyr om prins Pra Ram (พระราม) og trollkongen Totsakan (ทศกัณฐ์). Troll heter *yák* (ยักษ์) på thai. Fortelleren snakker norsk og leser all teksten høyt, så barnet trenger ikke å kunne lese. Underveis lærer barnet thai-ord: hvert nytt ord kommer på et stort kort med thai skrift, uttale og hva det betyr, og blir lagret i ordboka.

## Del 1: Gullhjorten (กวางทอง)
Del 1 følger historien slik den fortelles i Thailand:

| Kapittel | Hva skjer | Hva barnet gjør | Thai-ord |
|---|---|---|---|
| Byen Ayutthaya | Pra Ram, lillebroren Pra Lak og prinsesse Sida | Trykker på hver av dem og hører navnet på thai | สวัสดี hei, เจ้าชาย prins, พระราชา konge, น้องชาย lillebror, เจ้าหญิง prinsesse |
| Løftet | Dronning Kaiyakesi får et ønske fordi hun reddet kongen i et slag. Hun vil ha sønnen Pra Prot som konge, og Pra Ram må bo 14 år i skogen | Hører historien | |
| Inn i skogen | Pra Lak og Sida blir med Pra Ram | Trykker for å gå | ป่า skog |
| Hytta i skogen | Trolldama Sammanakha, søster til trollkongen, blir jaget bort | Hører historien | ธนู bue, ยักษ์ troll |
| Trollkongen | Totsakan på øya Longka har ti ansikter og tjue armer | Teller ansiktene 1–10 på thai | ทะเล hav, หน้า ansikt, สิบ ti |
| Gullhjorten | Trollet Marit blir en hjort av gull | Leter i buskene etter hjorten | กวาง hjort, ทอง gull, สวย vakker |
| Jakten | Pra Ram skyter en pil, og hjorten blir Marit igjen. Marit roper «Hjelp!» med Pra Rams stemme | Følger hjorten | ช่วยด้วย hjelp! |
| Eremitten | Pra Lak løper. Totsakan kommer forkledd som eremitt og sier at Sida heller burde bli hans dronning. Sida blir sint, og Totsakan tar henne | Avslører eremitten | ฤๅษี eremitt |
| Fuglen Sadayu | Fuglekongen Sadayu kjemper og skryter av at han bare er redd for gudene og for ringen til Sida. Da kaster Totsakan ringen og brekker vingen hans | Trykker fort for å fly | นก fugl, แหวน ring |
| Hagen Suan Khwan | Sida i hagen i Longka. Totsakan kan ikke komme nær henne, fordi hun er så god | Hører historien | |
| Ringen | Sadayu gir ringen til Pra Ram og forteller hvor Sida er | Drar ringen til Pra Ram | ขอบคุณ takk |
| Hva skjer nå? | Ved havet venter den hvite apen Hanuman | Hører historien | ลิง ape |

Detaljene er sjekket mot thai gjenfortellinger av Ramakien (se «Kilder» nederst).

Til slutt kommer en quiz med 9 spørsmål om historien og thai-ordene, noen med lytting. Man kan ikke tape: feil svar gir bare et «Prøv en gang til». Når del 1 er ferdig, får barnet en stjerne. **Ordboka** viser alle ordene man har funnet og tallene 1–10, og man trykker for å høre dem.

## Legge til del 2, del 3 …
Alt innholdet ligger i `js/story.js` (`RK.PARTS`) og `js/words.js`:
1. Legg nye thai-ord i `RK.WORDS` med `part: 2`, og nye navn i `RK.NAMES` (for eksempel Hanuman, Sukrip, Phiphek).
2. Fyll ut del 2 i `RK.PARTS` med `scenes` og `quiz`, og sett `ready: true`. En scene har en bakgrunn, figurer og steg. Et steg er enten fortellertekst (`n`, gjerne med `word`) eller en oppgave (`task`: `tapNames`, `walk`, `count`, `find`, `chase`, `reveal`, `flap` eller `drag`). Beskrivelsen står øverst i `story.js`.
3. Nye figurer og bakgrunner tegnes i `js/art.js` (`RK.art.actor` og `RK.BG`).
4. Lag tale (se under), øk versjonen i `sw.js`, og kjør testen.

Planen videre: **Del 2:** Hanuman, den hvite apen (หนุมาน). **Del 3:** Broen over havet (จองถนน). **Del 4:** Det store slaget i Longka.

## Lyd og tale
Spillet bruker taleklipp fra `voice/` når de står i `voice/index.json`. Ellers bruker det enhetens egen talesyntese: en norsk stemme (`nb`/`no`/`nn`) for fortelleren og en thai stemme (`th`) for thai-ordene. Finnes ikke riktig stemme, er spillet stille i stedet for å bruke en stemme med feil språk.

Taleklippene er laget med **Piper** (gratis, kjører lokalt) og er tatt i bruk, som i «Hos Yai i Thailand» og «Jorda og sola». Fortelleren bruker den norske stemmen `no_NO-talesyntese-medium`, og thai-ordene og navnene bruker den thailandske stemmen `th_TH-tsync2-medium`. Navn og thai ord inni de norske setningene (for eksempel Sida, Pra Ram og «Khop khun») sies også med thai uttale: i teksten er de merket med `{sida}` eller `{th:ขอบคุณ=Khop khun}`, og et slikt klipp lages bit for bit, med norsk stemme for det norske og thai stemme for det thailandske, og limes sammen. Uten klipp gjør spillet det samme med enhetens stemmer. Tekstene hentes automatisk fra `words.js` og `story.js` (`tools/texts.js`). Hvert klipp får et navn ut fra teksten sin, så når en setning endres, lages bare den på nytt.

```sh
node tools/make-voice-piper.js            # lager klippene som mangler
node tools/make-voice-piper.js --sample   # noen få klipp til gjennomlytting i voice-sample/
python3 tools/check-voice.py              # grov sjekk med talegjenkjenning (Whisper)
node tools/make-voice-piper.js --enable   # tar klippene i bruk (skriver voice/index.json)
```

Klippene skal lyttes gjennom av eieren før de tas i bruk (se CLAUDE.md). Etter `--enable` øker du `CACHE` i `sw.js`. Service workeren lagrer da alle klippene for bruk uten nett. `tools/make-voice.js` kan lage klippene med ElevenLabs i stedet.

## Offline og installasjon
Det virker som de andre spillene: forsiden registrerer `sw.js`, så spillet lastes ned når forsiden åpnes med nett. Spillet laster `barnelas.js` som de andre spillene, og ber om `audioSession` «playback» slik at lyden virker i lydløs modus på iPhone/iPad. All grafikk er tegnet med kode (SVG). Fremgang, ord og stjerner lagres på enheten. Spillet virker både på høykant og på tvers.

## Filer
- `js/words.js`: thai-ordene, tallene 1–10 og navnene med thai skrift
- `js/story.js`: historien, del for del, med scener, oppgaver og quiz
- `js/art.js`: figurene (Pra Ram, Pra Lak, Sida, Totsakan med ti ansikter, gullhjorten, Sadayu, Hanuman …) og bakgrunnene
- `js/audio.js`: lydeffekter og tale
- `js/game.js`: tittel, meny, fortelling, oppgaver, ordkort, quiz og ordbok
- `tools/test.js`: spiller gjennom hele del 1 på tre skjermstørrelser og sjekker offline (`node tools/test.js [mappe-for-skjermbilder]`)
- `tools/make-icons.js`: lager app-ikonene
- `tools/make-voice.js`: lager taleklippene

Kjør lokalt: `python3 -m http.server` i rota av repoet, og åpne http://localhost:8000/ramakien/.

## Kilder
- Kaiyakesi og vognakselen, Pra Prot og de 14 årene: thai Wikipedia, [ไกยเกษี](https://th.wikipedia.org/wiki/ไกยเกษี) og [พระพรต](https://th.wikipedia.org/wiki/พระพรต)
- Marit som gullhjort og ropet med Pra Rams stemme: [มารีศ](https://th.wikipedia.org/wiki/มารีศ), [poets.org: Ramakien, «Abduction of Nang Sida»](https://poets.org/poem/ramakien-abduction-nang-sida)
- Totsakan som eremitt, Sadayu og ringen, hagen Suan Khwan og avskjeden med Sadayu: [เล่าเรื่องรามเกียรติ์: ลักนางสีดา](https://www.bloggang.com/m/viewdiary.php?id=nayrotsung&group=5&month=06-2009&date=19), [สดายุ](https://th.wikipedia.org/wiki/สดายุ)
- Pra Ram grønn og Pra Lak gull: [Thailex: hodemasken til Pra Ram](https://thailex.info/THAILEX/THAILEXENG/LEXICON/khon%20mask%20of%20Phra%20Ram.htm), [trueplookpanya](https://www.trueplookpanya.com/learning/detail/152)
