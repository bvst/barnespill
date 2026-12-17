// Lager taleklippene i voice/ med ElevenLabs (modell eleven_v3): norsk forteller og thai ord.
// Norsk må lages med en norsk stemme (standard: Mia Starset). Thai lages bare hvis VOICE_ID_TH er satt
// til en thai stemme; ellers sier spillet thai-ordene med enhetens thai stemme. Se CLAUDE.md.
// Nye klipp skal sendes til eieren for gjennomlytting før de tas i bruk.
// Alle tekster hentes fra js/words.js og js/story.js, så nye deler får tale automatisk.
// Hvert klipp heter n_<hash>.mp3 (norsk) eller t_<hash>.mp3 (thai). voice/index.json (lages med
// make-voice-piper.js --enable) sier hvilke spillet bruker.
// Bruk: ELEVENLABS_API_KEY=... node tools/make-voice.js        (lager bare klippene som mangler)
//       node tools/make-voice.js --list                         (viser hva som mangler)
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const VOICE_NO = process.env.VOICE_ID || 'uNsWM1StCcpydKYOjKyu';
const VOICE_TH = process.env.VOICE_ID_TH || '';

const texts = new Map([...require('./texts').texts].map(([k, t]) => [k, [t.plain, t.lang, t.parts]]));

const dir = path.join(ROOT, 'voice');
let missing = 0;
for (const [key, [text, lang, parts]] of texts) {
  const out = path.join(dir, key + '.mp3');
  if (fs.existsSync(out)) continue;
  if (lang === 'th' && !VOICE_TH) continue; // aldri thai med en norsk stemme
  if (parts.length > 1) continue; // norsk med thai navn: lages med make-voice-piper.js (én stemme kan ikke si begge språk)
  missing++;
  if (process.argv.includes('--list')) { console.log(key, lang, text); continue; }
  const body = JSON.stringify({ text, model_id: 'eleven_v3', language_code: lang === 'th' ? 'th' : 'no', voice_settings: { stability: 0.5 } });
  const code = execFileSync('curl', ['-s', '-o', out, '-w', '%{http_code}',
    `https://api.elevenlabs.io/v1/text-to-speech/${lang === 'th' ? VOICE_TH : VOICE_NO}?output_format=mp3_44100_64`,
    '-H', 'xi-api-key: ' + (process.env.ELEVENLABS_API_KEY || 'x'), '-H', 'Content-Type: application/json', '-d', body]).toString();
  if (code !== '200') { console.error(key, code, fs.readFileSync(out, 'utf8').slice(0, 200)); fs.unlinkSync(out); process.exitCode = 1; continue; }
  console.log('wrote', key, text);
}
// Klippene tas ikke i bruk av seg selv: lytt gjennom dem, og kjør så node tools/make-voice-piper.js --enable.
console.log(`${texts.size} tekster, ${missing} manglet.`);
