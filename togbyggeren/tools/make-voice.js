// Lager taleklippene i voice/ med ElevenLabs. Krever curl og en ElevenLabs-nøkkel.
// Stemmen er en norsk stemme fra ElevenLabs' stemmebibliotek (Mia Starset, Oslo), og språket
// er låst til norsk. Bruk aldri en engelsk stemme: da blir uttalen dansk-aktig (se CLAUDE.md).
// Lytt gjennom klippene før de tas i bruk.
// Bruk: ELEVENLABS_API_KEY=... node tools/make-voice.js            (lager klippene som mangler)
//       ELEVENLABS_API_KEY=... node tools/make-voice.js --all      (lager alle på nytt)
//       ELEVENLABS_API_KEY=... node tools/make-voice.js tog bro    (lager bare disse)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const VOICE = process.env.VOICE_ID || 'uNsWM1StCcpydKYOjKyu';
const MODEL = process.env.MODEL || 'eleven_flash_v2_5';
const phrases = require('./phrases.json');
const all = process.argv.includes('--all');
const only = process.argv.slice(2).filter((a) => a !== '--all');
fs.mkdirSync(path.join(__dirname, '..', 'voice'), { recursive: true });
for (const [key, text] of Object.entries(phrases)) {
  if (only.length && !only.includes(key)) continue;
  const out = path.join(__dirname, '..', 'voice', key + '.mp3');
  if (!only.length && !all && fs.existsSync(out)) continue;
  const body = JSON.stringify({ text, model_id: MODEL, language_code: 'no', voice_settings: { stability: 0.6, similarity_boost: 0.8 } });
  const code = execFileSync('curl', ['-s', '-o', out, '-w', '%{http_code}',
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`,
    '-H', 'xi-api-key: ' + (process.env.ELEVENLABS_API_KEY || 'x'), '-H', 'Content-Type: application/json', '-d', body]).toString();
  if (code !== '200') { console.error(key, code, fs.readFileSync(out, 'utf8')); fs.unlinkSync(out); process.exitCode = 1; continue; }
  console.log('wrote', key);
}
