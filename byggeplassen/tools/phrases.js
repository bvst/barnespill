// Lager lista over alt Byggeplassen sier (tools/phrases.json): de faste setningene under, og setningene som
// bygges av byggene og delene i game.js (PIECE_NAMES, ARRIVE og DONE_WORD).
// Kjør den når game.js får nye bygg, deler eller setninger, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js && node tools/phrases.js
// Den skriver også voice.js, som forteller spillet hvilke taleklipp som finnes, og legger klippene inn i sw.js
// så de virker uten nett. Kjør node tools/cache-versions.js fra rota når klippene endres.
// node tools/test.js sjekker at alt spillet sier står i lista.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const data = src.slice(src.indexOf('const PIECE_NAMES'), src.indexOf('function* liftPiece'));
const { PIECE_NAMES, ARRIVE, DONE_WORD } = vm.runInNewContext(data + ';({ PIECE_NAMES, ARRIVE, DONE_WORD })', {});

// Samme nøkkel som spillet regner ut fra teksten (voiceKey i game.js).
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const phrases = {};
const add = (t) => { phrases[key(t)] = t; };
[
  'Hva vil du bygge?',
  'Her kommer gravemaskinen!',
  'Trykk for å grave et hull til grunnmuren!',
  'Grav mer!',
  'Lastebilen er full! Trykk for å kjøre bort jorda.',
  'Hullet er ferdig! Trykk for å kjøre bort maskinene.',
  'Her kommer betongbilen. Den rygger. Pip, pip!',
  'Trykk for å helle betong i hullet!',
  'Mer betong!',
  'Grunnmuren tørker i sola.',
  'Her kommer kranbilen!',
  'Så fint! Kranen kjører hjem.',
  'Hvilken farge skal bygget ha? Trykk på en malingsbøtte!',
  'Fint! Trykk når du er fornøyd – eller prøv en annen farge',
  'Trykk på bygget for å sette inn vinduer og dør!'
].forEach(add);
for (const n of new Set(Object.values(PIECE_NAMES).flat())) add(`Trykk på kranen, og løft ${n}!`);
for (const a of new Set(Object.values(ARRIVE))) add(a);
for (const w of Object.values(DONE_WORD)) add(`Hurra! ${w} er ferdig!`);

fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(phrases, null, 2) + '\n');
const have = Object.keys(phrases).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ (lyttet gjennom før de ble tatt i bruk).\n" +
  'window.BP_VOICE = ' + JSON.stringify(have) + ';\n');
const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + have.map((k) => `  './voice/${k}.mp3',\n`).join('')));
console.log(Object.keys(phrases).length + ' setninger, ' + have.length + ' klipp');
