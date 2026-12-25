// Lager taleklippene med Piper (fri, norsk talesyntese som kjører på egen maskin) fra tekstene i js/data.js (BF.PHRASES).
// Stemmen er no_NO-talesyntese-medium (CC0, fra Språkbanken). Den deles med dinosaurspillene og lastes ned til tools/dino/.piper/ første gang.
// Bukkene og trollet får hver sin tonehøyde (BF.PITCH i js/data.js).
// Klippene legges i tools/venter/ til eieren har hørt gjennom dem (CLAUDE.md). Når de er godkjent:
//   mv tools/venter/*.mp3 voice/ && node tools/build.js
// Lager bare klipp som mangler; oppgi nøkler for å lage dem på nytt.
// Krever: pip install piper-tts, ffmpeg og curl.
// Bruk: node tools/make-voice.js [nøkkel ...]
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const VOICE = process.env.PIPER_VOICE || 'no_NO-talesyntese-medium';
const SPEED = process.env.PIPER_LENGTH || '1.12';      // over 1 er litt roligere tale, lettere for små barn
const root = path.join(__dirname, '..');
const dir = path.join(root, '..', 'tools', 'dino', '.piper');
fs.mkdirSync(dir, { recursive: true });
const model = path.join(dir, VOICE + '.onnx');
for (const f of [VOICE + '.onnx', VOICE + '.onnx.json']) {
  if (fs.existsSync(path.join(dir, f))) continue;
  const [lang, name, quality] = VOICE.split('-');
  console.log('henter', f);
  execFileSync('curl', ['-sfL', '-o', path.join(dir, f), `https://huggingface.co/rhasspy/piper-voices/resolve/main/${lang.split('_')[0]}/${lang}/${name}/${quality}/${f}`], { stdio: 'inherit' });
}
const box = { window: {} }; box.window.BF = box.BF = {};
vm.runInNewContext(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8').replace("'use strict';", ''), box);
const only = process.argv.slice(2);
const wav = path.join(dir, 'tmp-badebukkene.wav');
const OUT = path.join(root, 'tools', 'venter');
fs.mkdirSync(OUT, { recursive: true });
for (const [key, text] of Object.entries(box.window.BF.PHRASES)) {
  if (only.length && !only.includes(key)) continue;
  const out = path.join(OUT, key + '.mp3');
  if (!only.length && (fs.existsSync(out) || fs.existsSync(path.join(root, 'voice', key + '.mp3')))) continue;
  const P = 1 + (box.window.BF.pitchOf(key) - 1) * 0.6;      // litt mildere enn for enhetens stemme, så ordene er tydelige
  execFileSync('python3', ['-m', 'piper', '-m', model, '-f', wav, '--length-scale', SPEED, '--sentence-silence', '0.25'], { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
  // jevn lydstyrke, mono mp3
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-af', `${P === 1 ? '' : `asetrate=${Math.round(22050 * P)},aresample=22050,atempo=${(1 / Math.pow(P, 0.8)).toFixed(3)},`}loudnorm=I=-16:TP=-1.5:LRA=11`, '-ar', '22050', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '48k', out]);
  console.log('laget', key);
}
fs.rmSync(wav, { force: true });
