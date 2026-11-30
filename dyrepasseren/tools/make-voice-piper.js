// Lager taleklippene i voice/ med Piper (gratis, kjører lokalt uten nett etter første nedlasting).
// Stemmen er Piper sin norske stemme «talesyntese» (no_NO-talesyntese-medium). Den er laget for norsk,
// så uttalen blir norsk og ikke dansk-aktig (se CLAUDE.md). Lytt gjennom klippene før de tas i bruk.
// Talen er gjort rolig for barn på 4–6 år: lengre lyder (LENGTH=1.4) og litt pause mellom setningene.
// Krever: pip install piper-tts, og ffmpeg.
// Bruk: node tools/make-voice-piper.js            (lager klippene som mangler)
//       node tools/make-voice-piper.js --all      (lager alle på nytt)
//       node tools/make-voice-piper.js hello yum  (lager bare disse)
//       LENGTH=1.25 node tools/make-voice-piper.js --all   (litt raskere tale)
// Uttale: tools/uttale.json kan gi et klipp en annen tekst for opplesingen og et eget tempo, for eksempel
//   "hi_kanin": { "tekst": "Hei! Jeg er [[kɑnˈiːn.]]" }   (lydskrift i [[ ]] gir riktig trykk: ka-NIN)
//   "yum": { "tekst": "Nam! Nam! Så godt!", "lengde": 1.7 }  (saktere enn de andre)
// Teksten i spillet (phrases.json og js/data.js) endres ikke. Sett skilletegn inni [[ ]], ellers leses de opp.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const VOICE = 'no_NO-talesyntese-medium';
const URL = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/no/no_NO/talesyntese/medium/' + VOICE;
const LENGTH = process.env.LENGTH || '1.4';
const SILENCE = process.env.SILENCE || '0.4';
const models = process.env.PIPER_MODELS || path.join(os.homedir(), '.cache', 'piper');
const phrases = require('./phrases.json');
const uttalePath = path.join(__dirname, 'uttale.json');
const uttale = fs.existsSync(uttalePath) ? JSON.parse(fs.readFileSync(uttalePath, 'utf8')) : {};
const all = process.argv.includes('--all');
const only = process.argv.slice(2).filter((a) => a !== '--all');
const outDir = path.join(__dirname, '..', 'voice');
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(models, { recursive: true });
const model = path.join(models, VOICE + '.onnx');
for (const ext of ['.onnx', '.onnx.json']) {
  const f = path.join(models, VOICE + ext);
  if (!fs.existsSync(f)) { console.log('laster ned', VOICE + ext); execFileSync('curl', ['-sSfL', '-o', f, URL + ext]); }
}
const wav = path.join(os.tmpdir(), 'piper-' + process.pid + '.wav');
for (const [key, text] of Object.entries(phrases)) {
  if (only.length && !only.includes(key)) continue;
  const out = path.join(outDir, key + '.mp3');
  if (!only.length && !all && fs.existsSync(out)) continue;
  const u = uttale[key] || {};
  execFileSync('python3', ['-m', 'piper', '-m', model, '--length-scale', String(u.lengde || LENGTH), '--sentence-silence', SILENCE, '-f', wav], { input: u.tekst || text, stdio: ['pipe', 'ignore', 'inherit'] });
  // Mono 64 kbit/s holder for tale og gjør filene små, så de er raske å lagre offline.
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5', '-ar', '44100', '-ac', '1', '-b:a', '64k', out]);
  console.log('wrote', key);
}
if (fs.existsSync(wav)) fs.unlinkSync(wav);
