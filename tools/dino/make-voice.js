// Lager taleklippene i <spill>/voice/ med ElevenLabs (norsk tale, modell eleven_v3) fra tekstene i <spill>/js/phrases.js.
// Lager bare klipp som mangler. Kjør `node tools/dino/build.js` etterpå.
// Bruk: ELEVENLABS_API_KEY=... node tools/dino/make-voice.js [spill] [nøkkel ...]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const { GAMES, ROOT } = require('./build');
const VOICE = process.env.VOICE_ID || 'cgSgspJ2msm6clMCkdW9';
const args = process.argv.slice(2);
const onlyGame = GAMES.find((g) => g.id === args[0]) ? args.shift() : null;
for (const g of GAMES) {
  if (onlyGame && g.id !== onlyGame) continue;
  const box = { window: {} }; box.DINO = box.window.DINO = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, g.id, 'js', 'phrases.js'), 'utf8').replace("'use strict';", '') + '\nDINO = window.DINO;', box);
  fs.mkdirSync(path.join(ROOT, g.id, 'voice'), { recursive: true });
  for (const [key, text] of Object.entries(box.DINO.PHRASES)) {
    if (args.length && !args.includes(key)) continue;
    const out = path.join(ROOT, g.id, 'voice', key + '.mp3');
    if (!args.length && fs.existsSync(out)) continue;
    const body = JSON.stringify({ text, model_id: 'eleven_v3', language_code: 'no', voice_settings: { stability: 0.5 } });
    const code = execFileSync('curl', ['-s', '-o', out, '-w', '%{http_code}',
      `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`,
      '-H', 'xi-api-key: ' + (process.env.ELEVENLABS_API_KEY || 'x'), '-H', 'Content-Type: application/json', '-d', body]).toString();
    if (code !== '200') { console.error(g.id, key, code, fs.readFileSync(out, 'utf8').slice(0, 200)); fs.unlinkSync(out); process.exitCode = 1; continue; }
    console.log('laget', g.id, key);
  }
}
