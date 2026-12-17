// Lager lista over alt Tallmonsteret kan si (tools/phrases.json), ut fra allPhrases() i game.js.
// Kjør den når game.js får nye setninger, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js
// Nye klipp skal lyttes gjennom av eieren før de tas i bruk (se CLAUDE.md). Når de er godkjent:
//   node tools/phrases.js --ta-i-bruk
// Det skriver voice.js (klippene spillet bruker) og legger klippene inn i sw.js så de virker uten nett.
// Kjør node tools/cache-versions.js fra rota etterpå.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const data = src.slice(src.indexOf('// ---------- DATA START'), src.indexOf('// ---------- DATA END'));
const list = vm.runInNewContext(data + ';allPhrases()', {});
// Samme nøkkel som spillet regner ut fra teksten (voiceKey i game.js).
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const phrases = {};
for (const t of list) phrases[key(t)] = t;
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(phrases, null, 2) + '\n');
const have = Object.keys(phrases).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
if (process.argv.includes('--ta-i-bruk')) {
  fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ som er lyttet gjennom og tatt i bruk.\n" +
    'window.TM_VOICE = ' + JSON.stringify(have) + ';\n');
  const swPath = path.join(root, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
  fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + have.map((k) => `  './voice/${k}.mp3',\n`).join('')));
  console.log('tatt i bruk: ' + have.length + ' klipp (kjør node tools/cache-versions.js fra rota)');
}
console.log(Object.keys(phrases).length + ' setninger, ' + have.length + ' klipp finnes');
