// Lager taleklippene i voice/ med Piper (gratis, kjører lokalt uten nett etter første nedlasting).
// Stemmen er Piper sin norske stemme «talesyntese» (no_NO-talesyntese-medium). Den er laget for norsk,
// så uttalen blir norsk og ikke dansk-aktig (se CLAUDE.md). Lytt gjennom klippene før de tas i bruk.
// Talen er gjort rolig for barn på 4–6 år: lengre lyder (LENGTH=1.4) og litt pause mellom setningene.
// Krever: pip install piper-tts, og ffmpeg.
// Bruk: node tools/make-voice-piper.js            (lager klippene som mangler)
//       node tools/make-voice-piper.js --all      (lager alle på nytt)
//       node tools/make-voice-piper.js grav_mer    (lager bare disse)
//       LENGTH=1.25 node tools/make-voice-piper.js --all   (litt raskere tale)
// Uttale: tools/uttale.json kan gi et klipp en annen tekst for opplesingen og et eget tempo, for eksempel
//   "hi_kanin": { "tekst": "Hei! Jeg er [[kɑnˈiːn.]]" }   (lydskrift i [[ ]] gir riktig trykk: ka-NIN)
//   "yum": { "tekst": "Nam! Nam! Så godt!", "lengde": 1.7 }  (saktere enn de andre)
//   "tickle": { "deler": [{ "tekst": "[[hˈi hˈi hˈi!]]", "lengde": 1.2, "lys": 1.26 }, { "tekst": "Det kiler!" }] }
//   (klippet settes sammen av flere deler med en kort pause; "lys" gjør en del lysere, 1.26 = fire halvtoner)
// uttale.json har også en ordliste som gjelder alle klippene:
//   "ord": { "Elefant": "ɛləfˈɑnt" }   (ordet leses med denne lydskriften, med trykk på -fant)
// Tall skrives med bokstaver i opplesingen (tools/spoken.json, laget av tools/phrases.js).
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
const spokenPath = path.join(__dirname, 'spoken.json');
const spoken = fs.existsSync(spokenPath) ? require(spokenPath) : {};
const ordliste = Object.entries(uttale.ord || {}).sort((a, b) => b[0].length - a[0].length);
// Bytter ut ord fra ordlista med lydskrift. Skilletegn rett etter ordet må inn i [[ ]], ellers leses de opp.
function medOrd(t) {
  for (const [w, ph] of ordliste) {
    const re = new RegExp('(?<!\\p{L})' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\p{L})([!.?,]?)', 'giu');
    t = t.replace(re, (m, p) => '[[' + ph + (p || '') + ']]');
  }
  return t;
}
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
const tmp = (n) => path.join(os.tmpdir(), 'piper-' + process.pid + '-' + n + '.wav');
function speak(text, lengde, file) {
  execFileSync('python3', ['-m', 'piper', '-m', model, '--length-scale', String(lengde || LENGTH), '--sentence-silence', SILENCE, '-f', file], { input: text, stdio: ['pipe', 'ignore', 'inherit'] });
}
const used = [];
for (const [key, text] of Object.entries(phrases)) {
  if (only.length && !only.includes(key)) continue;
  const out = path.join(outDir, key + '.mp3');
  if (!only.length && !all && fs.existsSync(out)) continue;
  const u = (key !== 'ord' && uttale[key]) || {};
  const deler = u.deler || [{ tekst: u.tekst || medOrd(spoken[key] || text), lengde: u.lengde }];
  const args = [];
  const filters = [];
  deler.forEach((d, i) => {
    const f = tmp(i); used.push(f);
    speak(d.tekst, d.lengde || u.lengde, f);
    args.push('-i', f);
    filters.push(`[${i}]aresample=22050${d.lys ? ',rubberband=pitch=' + d.lys : ''}${i < deler.length - 1 ? ',apad=pad_dur=0.3' : ''}[a${i}]`);
  });
  const mix = filters.join(';') + ';' + deler.map((_, i) => `[a${i}]`).join('') + `concat=n=${deler.length}:v=0:a=1,loudnorm=I=-16:TP=-1.5`;
  // Mono 64 kbit/s holder for tale og gjør filene små, så de er raske å lagre offline.
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...args, '-filter_complex', mix, '-ar', '44100', '-ac', '1', '-b:a', '64k', out]);
  console.log('wrote', key);
}
for (const f of new Set(used)) if (fs.existsSync(f)) fs.unlinkSync(f);
