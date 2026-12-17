# Barnespill – regler for arbeid i dette repoet

- Spillene er for barn på 4–6 år i Norge. All tekst og tale i spillene skal være på **norsk (bokmål)**.
- **Tale må lages med en norsk stemme.** Bruk aldri en engelsk (eller annen) stemme som blir bedt om å snakke norsk: da blir uttalen dansk-aktig. Dette skjedde med de første ElevenLabs-klippene i Dyrepasseren, og de måtte fjernes.
  - ElevenLabs: velg en stemme fra stemmebiblioteket med språk `no` (for eksempel Mia Starset, `uNsWM1StCcpydKYOjKyu`), og sett `language_code: 'no'`. Se `dyrepasseren/tools/make-voice.js`.
  - Enhetens egen talesyntese: velg bare stemmer med `lang` som begynner på `nb`, `no` eller `nn`.
  - Det samme gjelder andre språk: thailandske ord i «Hos Yai i Thailand» sies med en thailandsk stemme (Piper `th_TH-tsync2-medium`, eller enhetens stemme med `lang` som begynner på `th`), aldri med den norske.
  - Ingen her kan høre lyd. Nye taleklipp skal derfor sendes til eieren for gjennomlytting før de tas i bruk.
- Hvert spill ligger i sin egen mappe med egen service worker. En service worker sletter bare cacher med sitt eget prefiks. Øk cache-versjonen når filer endres.
- Uten nett: forsiden registrerer `<spill>/sw.js` for alle spillene som er lenket fra den, så alt lastes ned når forsiden åpnes én gang med nett. Spillets `sw.js` må derfor ligge rett i spillmappen og lagre **alle** filene spillet trenger (også lyd og taleklipp). Kjør `node rallypals/tools/site-test.js` etter at du har lagt til et spill.
- Lyd: Web Audio på iPhone/iPad er stum i lydløs modus. Spillene ber derfor om `navigator.audioSession.type = 'playback'` (eller spiller en stille lydfil på eldre iOS) ved første trykk. Behold det i nye spill.
- Barnelås: alle spill (og forsiden) laster `barnelas.js` (`<script src="barnelas.js"></script>` i `<head>`) og lagrer den i `sw.js`. Den gjør at «Alle spill» må holdes inne, at knapper virker selv om fingeren sklir, og at skjermen låses liggende der det går. Endre bare `tools/barnelas.js`, og kjør `node tools/sync-barnelas.js` (øk cache-versjonene). Lenken tilbake til forsiden skal være `href="../"`.
- Forsiden er delt i grupper (Togspill, Thai-spill, Fart og løp, Dinosaurer, Bygg, tegn og stell, Finn og tenk, Lær): en `<h2>` og en `<div class="games">` per gruppe. Legg nye spill i riktig gruppe, også i `README.md`. Spillmappene ligger fortsatt rett i rota og flyttes ikke, for da slutter installerte spill og offline-lagringen å virke.
- De fire dinosaurspillene (`dinograveren/`, `dinoegget/`, `dinotrampen/`, `dinoredderen/`) lages av `tools/dino/build.js`. Endre i `tools/dino/` og bygg på nytt, ikke i spillmappene. `flyskolen/` og `klossebyggeren/` har `tools/build.js` som skriver fillisten i `sw.js`.
