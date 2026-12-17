// Lager taleklippene i voice/ med Piper (gratis talesyntese som kjører på egen maskin), norsk stemme «talesyntese».
// Krever: pip install piper-tts, ffmpeg, og stemmefilene no_NO-talesyntese-medium.onnx (+ .onnx.json) fra
// https://huggingface.co/rhasspy/piper-voices/tree/main/no/no_NO/talesyntese/medium
// Bruk: PIPER_MODEL=/sti/til/no_NO-talesyntese-medium.onnx node tools/make-voice.js [nøkkel ...]
// Uten nøkler lages bare klippene som mangler. Skriptet skriver også listen over klipp inn i sw.js.
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const MODEL = process.env.PIPER_MODEL || 'no_NO-talesyntese-medium.onnx';
const phrases = require('./phrases.json');
const only = process.argv.slice(2);
const dir = path.join(__dirname, '..', 'voice');
fs.mkdirSync(dir, { recursive: true });
for (const [key, text] of Object.entries(phrases)) {
  if (only.length && !only.includes(key)) continue;
  const out = path.join(dir, key + '.mp3');
  if (!only.length && fs.existsSync(out)) continue;
  const wav = path.join(os.tmpdir(), 'tegnestua-' + key + '.wav');
  // litt roligere tale enn vanlig, så små barn henger med
  execFileSync('python3', ['-m', 'piper', '-m', MODEL, '-f', wav, '--length-scale', '1.12'], { input: text, stdio: ['pipe', 'ignore', 'ignore'] });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-16:TP=-1.5,apad=pad_dur=0.05', '-ac', '1', '-ar', '44100', '-b:a', '64k', out]);
  fs.unlinkSync(wav);
  console.log('wrote', key);
}
// hold listen i sw.js lik innholdet i voice/
const swPath = path.join(__dirname, '..', 'sw.js');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.mp3')).sort();
const sw = fs.readFileSync(swPath, 'utf8').replace(/(\n  '\.\/voice\/[^']+',)+/g, '').replace(/\n\];/, '\n' + files.map((f) => `  './voice/${f}',`).join('\n') + '\n];');
fs.writeFileSync(swPath, sw);
