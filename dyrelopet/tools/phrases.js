// Lager lista over alt Dyreløpet sier (tools/phrases.json): setningene i SAY i game.js, og setningene som
// bygges av dyrene og banene (DEFS og TRACKS).
// Kjør den når game.js får nye dyr, baner eller setninger, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js && node tools/phrases.js
// Den skriver også voice.js, som forteller spillet hvilke taleklipp som finnes, og legger klippene inn i sw.js
// så de virker uten nett. Kjør node tools/cache-versions.js fra rota når klippene endres.
// node tools/test.js sjekker at alt spillet sier står i lista.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const data = src.slice(src.indexOf('const DEFS'), src.indexOf('// ---------- Tegning av dyr'));
const { DEFS, TRACKS, trackLegs, SAY, speechText } = vm.runInNewContext(data + ';({ DEFS, TRACKS, trackLegs, SAY, speechText })', {});

// Samme nøkkel som spillet regner ut fra teksten (voiceKey i game.js).
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const phrases = {};
const add = (t) => { t = speechText(t); phrases[key(t)] = t; };
add(SAY.menu);
add(SAY.pick);
// Med «Velg selv» kan alle dyrene løpe først eller senere, så hvert dyr får begge introene.
for (const A of Object.values(DEFS)) { add(SAY.intro(A, 0)); add(SAY.intro(A, 1)); add(SAY.name(A)); }
add(SAY.jump);
for (const A of Object.values(DEFS)) add(SAY.ability(A));
[SAY.task, SAY.swap, SAY.goal, SAY.end, SAY.record].forEach(add);

fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(phrases, null, 2) + '\n');
const have = Object.keys(phrases).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ (lyttet gjennom før de ble tatt i bruk).\n" +
  'window.DL_VOICE = ' + JSON.stringify(have) + ';\n');
const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + have.map((k) => `  './voice/${k}.mp3',\n`).join('')));
console.log(Object.keys(phrases).length + ' setninger, ' + have.length + ' klipp');
