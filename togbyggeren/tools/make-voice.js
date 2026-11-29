// Lager taleklippene i voice/ med ElevenLabs (norsk tale, modell eleven_v3).
// Kjøres bare når en tekst i phrases.json endres. Krever curl og en ElevenLabs-nøkkel.
// Bruk: ELEVENLABS_API_KEY=... node tools/make-voice.js [nøkkel ...]
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const VOICE = process.env.VOICE_ID || 'cgSgspJ2msm6clMCkdW9';
const phrases = require('./phrases.json');
const only = process.argv.slice(2);
fs.mkdirSync(path.join(__dirname, '..', 'voice'), { recursive: true });
for (const [key, text] of Object.entries(phrases)) {
  if (only.length && !only.includes(key)) continue;
  const out = path.join(__dirname, '..', 'voice', key + '.mp3');
  if (!only.length && fs.existsSync(out)) continue;
  const body = JSON.stringify({ text, model_id: 'eleven_v3', language_code: 'no', voice_settings: { stability: 0.5 } });
  const code = execFileSync('curl', ['-s', '-o', out, '-w', '%{http_code}',
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`,
    '-H', 'xi-api-key: ' + (process.env.ELEVENLABS_API_KEY || 'x'), '-H', 'Content-Type: application/json', '-d', body]).toString();
  if (code !== '200') { console.error(key, code, fs.readFileSync(out, 'utf8')); fs.unlinkSync(out); process.exitCode = 1; continue; }
  console.log('wrote', key);
}
