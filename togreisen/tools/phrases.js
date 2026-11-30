// Lager lista over alt Togreisen kan si (tools/phrases.json), ut fra dyrene, landskapene og reisene i game.js.
// Kjør den når game.js får nye dyr, stasjoner eller reiser, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js
// Den skriver også voice.js, som forteller spillet hvilke taleklipp som finnes, og legger klippene inn i sw.js
// så de virker uten nett. Øk versjonen i CACHE i sw.js når klippene endres.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const data = src.slice(src.indexOf('const A = '), src.indexOf('const DRIVERS'));
const { ANIMALS, BIOMES, JOURNEYS } = vm.runInNewContext(data + ';({ ANIMALS, BIOMES, JOURNEYS })', {});

// Samme nøkkel som spillet regner ut fra teksten (voiceKey i game.js).
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const tall = ['null', 'ett', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten',
  'femten', 'seksten', 'sytten', 'atten', 'nitten', 'tjue'];
const ord = (n) => (n <= 20 ? tall[n] : n < 30 ? 'tjue' + (n % 10 ? tall[n % 10] : '') : n < 40 ? 'tretti' + (n % 10 ? tall[n % 10] : '') : String(n));

const phrases = {};   // nøkkel -> tekst slik spillet sier den
const spoken = {};    // nøkkel -> tekst slik den leses opp, når den er annerledes (tall skrevet med bokstaver)
const add = (t, s) => { phrases[key(t)] = t; if (s && s !== t) spoken[key(t)] = s; };

add('Alle om bord!');
for (const j of JOURNEYS) {
  add('Alle om bord! Vi reiser ' + j.name.toLowerCase());
  j.biomes.forEach((b, i) => {
    if (i > 0) add(BIOMES[b].welcome);
    if (i > 0) add((i === j.biomes.length - 1 ? 'Endestasjon, ' : 'Neste stasjon, ') + BIOMES[b].name);
  });
  const n = new Set(j.biomes.flatMap((b) => BIOMES[b].animals)).size;
  for (let k = 0; k <= n; k++) add('Endestasjon! Du så ' + k + ' dyr.', 'Endestasjon! Du så ' + ord(k) + ' dyr.');
}
for (const a of Object.values(ANIMALS)) add(a.name);

fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(phrases, null, 2) + '\n');
fs.writeFileSync(path.join(__dirname, 'spoken.json'), JSON.stringify(spoken, null, 2) + '\n');
const have = Object.keys(phrases).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ (lyttet gjennom før de ble tatt i bruk).\n" +
  'window.TR_VOICE = ' + JSON.stringify(have) + ';\n');
const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + have.map((k) => `  './voice/${k}.mp3',\n`).join('')));
console.log(Object.keys(phrases).length + ' setninger, ' + have.length + ' klipp');
