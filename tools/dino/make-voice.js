// Lager taleklippene i <spill>/voice/ med Piper (fri, norsk talesyntese som kjører på egen maskin)
// fra tekstene i <spill>/js/phrases.js. Stemmen er no_NO-talesyntese-medium (CC0, fra Språkbanken).
// Lager bare klipp som mangler; slett et klipp (eller oppgi nøkkelen) for å lage det på nytt.
// Krever: pip install piper-tts, ffmpeg og curl. Stemmen lastes ned til tools/dino/.piper/ første gang.
// Kjør `node tools/dino/build.js` etterpå.
// Bruk: node tools/dino/make-voice.js [spill] [nøkkel ...]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const { GAMES, ROOT } = require('./build');
const VOICE = process.env.PIPER_VOICE || 'no_NO-talesyntese-medium';
const SPEED = process.env.PIPER_LENGTH || '1.12';      // over 1 er litt roligere tale, lettere for små barn
const dir = path.join(__dirname, '.piper');
fs.mkdirSync(dir, { recursive: true });
const model = path.join(dir, VOICE + '.onnx');
for (const f of [VOICE + '.onnx', VOICE + '.onnx.json']) {
  if (fs.existsSync(path.join(dir, f))) continue;
  const [lang, name, quality] = VOICE.split('-');
  console.log('henter', f);
  execFileSync('curl', ['-sfL', '-o', path.join(dir, f), `https://huggingface.co/rhasspy/piper-voices/resolve/main/${lang.split('_')[0]}/${lang}/${name}/${quality}/${f}`], { stdio: 'inherit' });
}
const args = process.argv.slice(2);
const onlyGame = GAMES.find((g) => g.id === args[0]) ? args.shift() : null;
const wav = path.join(dir, 'tmp.wav');
for (const g of GAMES) {
  if (onlyGame && g.id !== onlyGame) continue;
  const box = { window: {} }; box.DINO = box.window.DINO = {};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, g.id, 'js', 'phrases.js'), 'utf8').replace("'use strict';", '') + '\nDINO = window.DINO;', box);
  fs.mkdirSync(path.join(ROOT, g.id, 'voice'), { recursive: true });
  for (const [key, text] of Object.entries(box.DINO.PHRASES)) {
    if (args.length && !args.includes(key)) continue;
    const out = path.join(ROOT, g.id, 'voice', key + '.mp3');
    if (!args.length && fs.existsSync(out)) continue;
    execFileSync('python3', ['-m', 'piper', '-m', model, '-f', wav, '--length-scale', SPEED, '--sentence-silence', '0.25'], { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
    // jevn lydstyrke, mono mp3
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11', '-ar', '22050', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '48k', out]);
    console.log('laget', g.id, key);
  }
}
fs.rmSync(wav, { force: true });
