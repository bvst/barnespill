# Sang Thong 🐚✨

Del av [Barnespill](../README.md).

Et fortellerspill for barn fra omtrent 4–6 år. Det følger **Sang Thong (สังข์ทอง)**, det kjente thailandske eventyret om prinsen som ble født i et gullskjell, vokste opp hos en jak-dame (jak, ยักษ์, er troll på thai) og gjemte seg i forkledningen Chao Ngo. Fortelleren snakker norsk og leser all teksten høyt. Underveis lærer barnet thai-ord, som samles i en ordbok.

Spillet bruker samme motor som [Ramakien](../ramakien/): historien er delt i fire deler, og hver del har scener med små oppgaver, ordkort og en quiz med 9 spørsmål til slutt. Man kan ikke tape.

## De fire delene

| Del | Handling (slik den fortelles i Thailand) | Oppgaver | Noen av thai-ordene |
|---|---|---|---|
| **1: Gullskjellet** (หอยสังข์) | Dronning Chan Thewi føder et konkylieskjell. Den misunnelige Chantha bestikker spåmannen, og dronningen sendes bort. Hun bor fem år hos Ta og Yai. Gutten kommer ut av skjellet og jager ville høner bort fra risen. Mamma knuser skjellet. Gutten kastes i elva, og slangekongen Phuchong sender ham over havet i en båt av gull. | Hilse, få gutten ut av skjellet, telle høner, seile båten | หอย skjell, ตา bestefar, ยาย bestemor, ไก่ høne, ข้าว ris, แม่ mamma, เรือ båt |
| **2: Jak-mor Phanthurat** (นางพันธุรัต) | Jak-dama Phanthurat forvandler seg til menneske og blir moren hans. Brønnene med sølv og gull, fingeren som blir til gull, tårnet med Ngo-forkledningen, krystallskoene og gullstaven. Han bader i gullet og flyr i sju netter til et fjell. Phanthurat skriver trylleordet på fjellveggen og dør av sorg. | Hilse, dyppe fingeren, telle tingene, kle seg ut, fly | ยักษ์ troll, บ่อ brønn, เงิน sølv, ทอง gull, รองเท้า sko, บิน fly, ขอโทษ unnskyld |
| **3: Chao Ngo og blomsterkransen** (เจ้าเงาะ) | Gjeterbarna og de røde blomstene. Kong Samon og dronning Montha har sju døtre. Rochana velger ingen av prinsene, men ser gullet inni forkledningen og kaster kransen til Ngo. De må bo i hytta ved enden av rismarkene. | Løpe etter blomsten, telle prinsessene, se gullprinsen, gi kransen, gå til hytta | เมือง by, ดอกไม้ blomst, แดง rød, เจ็ด sju, พวงมาลัย blomsterkrans, กระท่อม hytte |
| **4: Prøvene** (ตีคลี) | Hundre fisk og hjort til kongen: Phra Sang kaller på dyrene med trylleordet, og de seks prinsene må gi en bit av nesetippen og øret. Tronen til Phra In blir hard som stein, og han utfordrer byen i khli. Ngo tar av forkledningen og vinner. Mamma skjærer historien sin inn i sju biter fak i gryta, og familien finner hverandre. | Telle fisk, finne hjorten, ta av forkledningen, slå ballen, telle bitene, hilse på familien | ปลา fisk, ร้อย hundre, กวาง hjort, ม้า hest, ชนะ vinne, แกง gryte, ครอบครัว familie, ขอบคุณ takk |

**Ordboka** viser alle ordene barnet har funnet (42 ord) og tallene 1–10, og man trykker for å høre dem.

**Thai-ord av og på:** Knappen «ก Thai-ord» i menyen (og den runde ก-knappen øverst mens man spiller) skrur ordkortene av. Da går historien uten avbrudd, og quizen spør bare om historien. Ordene legges i ordboka likevel, og valget huskes.

### Tilpasset små barn
Historien følger teaterteksten til kong Rama II, men noen ting er dempet eller utelatt:
- Forsøkene på å skade gutten er utelatt. Det sies bare at soldatene kastet ham i elva, og at slangekongen tok imot ham.
- Heksa og trolldommen som Chantha bruker på kongen, er blitt til «hun lurte kongen en gang til».
- På kjøkkenet til Phanthurat ligger det bare bein etter dyr.
- Phanthurat dør av sorg, slik alle thailandske barn kjenner historien. Det sies kort og rolig, og gravferden er ikke med.
- Nesetippene og ørene er blitt til «en liten bit» og «et lite hakk».
- Phra In kommer til kong Yotsawimon og er streng, men truer ikke.
- Ngo-forkledningen beskrives bare som en forkledning som gjør at ingen kjenner ham igjen. Folk ler fordi han tuller og aldri sier noe, ikke på grunn av utseendet.

## Lyd og tale
Spillet bruker taleklipp fra `voice/` når de står i `voice/index.json`. Ellers bruker det enhetens egen talesyntese: en norsk stemme (`nb`/`no`/`nn`) for fortelleren og en thai stemme (`th`) for thai-ordene. Finnes ikke riktig stemme, er spillet stille i stedet for å bruke en stemme med feil språk.

Taleklippene er laget med **Piper** og er tatt i bruk: norsk forteller med `no_NO-talesyntese-medium`, og thai ord og navn med `th_TH-tsync2-medium`. Navn og thai ord inni norske setninger sies også med thai stemme. I teksten skrives de som `{sang}` (navn fra `RK.NAMES`) eller `{th:ขอบคุณ=khop khun}`.

```sh
node tools/make-voice-piper.js            # lager klippene som mangler
node tools/make-voice-piper.js --sample   # noen få klipp til gjennomlytting i voice-sample/
python3 tools/check-voice.py              # grov sjekk med talegjenkjenning (Whisper)
node tools/make-voice-piper.js --enable   # tar klippene i bruk (skriver voice/index.json)
```

Klippene skal lyttes gjennom av eieren før de tas i bruk (se CLAUDE.md). Etter `--enable` kjør `node tools/cache-versions.js` fra rota.

Taleklippene lagres i sin egen cache (`VOICE` i `sw.js`), atskilt fra resten av spillet. Når spillet oppdateres, beholdes klippene som alt er lagret, og bare nye klipp lastes ned. Øk tallet i `VOICE` bare hvis klipp lages på nytt med samme filnavn. Klarer ikke spillet å spille et klipp, prøver det én gang til før enhetens egen stemme tar over.

## Filer
- `js/words.js`: thai-ordene, tallene og navnene.
- `js/story.js`, `js/story2.js`, `js/story3.js`, `js/story4.js`: de fire delene. Beskrivelsen av scener, steg og oppgaver står øverst i `story.js`, sammen med innstillingene i `RK.GAME`.
- `js/art.js`: figurer, ting og bakgrunner (SVG).
- `js/game.js` og `js/audio.js`: spillmotoren og lyden, de samme som i Ramakien.
- `tools/test.js`: spiller gjennom alle delene på tre skjermstørrelser og sjekker taleklipp og bruk uten nett. `PART=2` kjører én del, `ONLY=ipad-land` én størrelse.
- `tools/make-icons.js`: lager ikonene.

## Kilder
Detaljene er sjekket mot **บทละครนอกเรื่องสังข์ทอง**, teaterteksten av kong Rama II, slik den ligger på [vajirayana.org](https://vajirayana.org/บทละครนอกเรื่องสังข์ทอง) (alle ni kapitlene), og mot [thai](https://th.wikipedia.org/wiki/สังข์ทอง) og [engelsk](https://en.wikipedia.org/wiki/Sang_Thong) Wikipedia.

Noen valg det er verdt å vite om:
- Kongen i del 3 staves ท้าวสามนต์ (Samon) hos Rama II. Varianten ท้าวสามล er også vanlig.
- I teaterteksten er det hjortearten เนื้อทราย kongen ber om. Spillet lærer bort det vanlige ordet for hjort, กวาง.
- I teksten elsker Ngo røde blomster og løper etter dem. Den røde blomsten ved øret på tegningen er slik han vanligvis vises i teater og bilder, men den er ikke funnet i kildene som ble lest.
- I teksten finnes det ingen scene der gutten får navnet sitt. Spillet sier bare at han ble kalt Phra Sang, og at «sang» betyr konkylie.
