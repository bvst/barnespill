// Lager lista over alt Bilvenner sier (tools/phrases.json) fra RG.SAY og RG.RESULT_MSG i js/data.js,
// sammen med sjåførene, kjøretøyene og banene der.
// Kjør den når spillet får nye setninger, sjåfører, kjøretøy eller baner, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js && node tools/phrases.js
// Den skriver også voice.js, som forteller spillet hvilke taleklipp som finnes, og legger klippene inn i sw.js
// så de virker uten nett. Kjør node tools/cache-versions.js fra rota når klippene endres.
// node tools/test.js sjekker at alt spillet sier står i lista.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const window = { RG: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8'), { window });
const RG = window.RG;
const S = RG.SAY;

// Samme nøkkel som spillet regner ut fra teksten (voiceKey i js/audio.js).
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

const phrases = {};
const add = (t) => { if (t) phrases[key(t)] = t; };
Object.values(S.screens).forEach(add);
RG.CHARACTERS.forEach((c) => add(S.character(c)));
RG.VEHICLES.forEach((v) => add(S.vehicle(v)));
RG.TRACKS.forEach((t) => add(S.trackStart(t)));
add(S.go);
Object.values(S.hints).forEach(add);
add(S.splash);
for (const n of new Set(RG.TRACKS.flatMap((t) => Array.from({ length: Math.max(0, t.laps - 2) }, (_, i) => i + 2)))) add(S.lap(n));
add(S.lastLap);
add(S.finish);
add(S.wrongWay);
// resultatet: plass + meldingen på resultatskjermen (5 biler i hvert løp)
const M = RG.RESULT_MSG;
for (let place = 1; place <= 5; place++) {
  const msgs = place === 1 ? [M.champion, M.win] : place <= 3 ? [M.podium] : [M.other];
  for (const m of msgs) {
    add(S.result(place, m));
    if (place <= 3) add(S.result(place, m + M.record));
  }
}

fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(phrases, null, 2) + '\n');
const have = Object.keys(phrases).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ (lyttet gjennom før de ble tatt i bruk).\n" +
  'window.RP_VOICE = ' + JSON.stringify(have) + ';\n');
const swPath = path.join(root, 'sw.js');
const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + have.map((k) => `  './voice/${k}.mp3',\n`).join('')));
console.log(Object.keys(phrases).length + ' setninger, ' + have.length + ' klipp');
