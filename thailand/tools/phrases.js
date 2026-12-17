// Lager listene over alt «Hos Yai i Thailand» kan si, ut fra game.js:
//   tools/phrases.json    – norske setninger (allPhrases), sies med norsk stemme
//   tools/phrases-th.json – thailandske ord (WORDS), sies med thailandsk stemme
// Kjør den når game.js får nye setninger eller ord, og lag så klippene som mangler:
//   node tools/phrases.js && node tools/make-voice-piper.js && node tools/make-voice-piper.js --th
// Nye klipp skal lyttes gjennom før de tas i bruk (se CLAUDE.md). Når de er godkjent:
//   node tools/phrases.js --ta-i-bruk
// Det skriver voice.js og legger klippene inn i sw.js så de virker uten nett. Kjør node tools/cache-versions.js fra rota etterpå.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'game.js'), 'utf8');
const data = src.slice(src.indexOf('// ---------- DATA START'), src.indexOf('// ---------- DATA END'));
const ctx = {};
vm.runInNewContext(data + ';this.no = allPhrases(); this.th = allThai();', ctx);
const key = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const no = {};
for (const t of ctx.no) no[key(t)] = t;
fs.writeFileSync(path.join(__dirname, 'phrases.json'), JSON.stringify(no, null, 2) + '\n');
fs.writeFileSync(path.join(__dirname, 'phrases-th.json'), JSON.stringify(ctx.th, null, 2) + '\n');
const haveNo = Object.keys(no).filter((k) => fs.existsSync(path.join(root, 'voice', k + '.mp3')));
const haveTh = Object.keys(ctx.th).filter((k) => fs.existsSync(path.join(root, 'voice', 'th', k + '.mp3')));
if (process.argv.includes('--ta-i-bruk')) {
  fs.writeFileSync(path.join(root, 'voice.js'), "'use strict';\n// Laget av tools/phrases.js: taleklippene i voice/ (norsk) og voice/th/ (thai) som er lyttet gjennom og tatt i bruk.\n" +
    'window.TH_VOICE = ' + JSON.stringify({ no: haveNo, th: haveTh }) + ';\n');
  const swPath = path.join(root, 'sw.js');
  const sw = fs.readFileSync(swPath, 'utf8').replace(/  '\.\/voice\/[^']+\.mp3',\n/g, '');
  const files = [...haveNo.map((k) => `voice/${k}.mp3`), ...haveTh.map((k) => `voice/th/${k}.mp3`)];
  fs.writeFileSync(swPath, sw.replace("  './voice.js',\n", "  './voice.js',\n" + files.map((f) => `  './${f}',\n`).join('')));
  console.log('tatt i bruk: ' + files.length + ' klipp (kjør node tools/cache-versions.js fra rota)');
}
console.log(`norsk: ${Object.keys(no).length} setninger, ${haveNo.length} klipp finnes`);
console.log(`thai: ${Object.keys(ctx.th).length} ord, ${haveTh.length} klipp finnes`);
