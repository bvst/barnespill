// Lager taleklippene i voice/ med ElevenLabs (modell eleven_v3): norsk forteller og thai ord.
// Norsk må lages med en norsk stemme (standard: Mia Starset). Thai lages bare hvis VOICE_ID_TH er satt
// til en thai stemme; ellers sier spillet thai-ordene med enhetens thai stemme. Se CLAUDE.md.
// Nye klipp skal sendes til eieren for gjennomlytting før de tas i bruk.
// Alle tekster hentes fra js/words.js og js/story.js, så nye deler får tale automatisk.
// Hvert klipp heter n_<hash>.mp3 (norsk) eller t_<hash>.mp3 (thai), og voice/index.json lister dem.
// Bruk: ELEVENLABS_API_KEY=... node tools/make-voice.js        (lager bare klippene som mangler)
//       node tools/make-voice.js --list                         (viser hva som mangler)
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const VOICE_NO = process.env.VOICE_ID || 'uNsWM1StCcpydKYOjKyu';
const VOICE_TH = process.env.VOICE_ID_TH || '';

const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['js/words.js', 'js/story.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox);
const RK = sandbox.window.RK;

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const texts = new Map(); // nøkkel -> [tekst, språk]
const add = (t, lang) => texts.set((lang === 'th' ? 't_' : 'n_') + hash(t), [t, lang]);

for (const l of Object.values(RK.LINES)) add(l, 'no');
for (const w of Object.values(RK.WORDS)) { add(w.th, 'th'); add(RK.LINES.means + ' ' + w.no + '.', 'no'); }
for (const n of RK.NUMBERS) add(n.th, 'th');
for (const p of RK.PARTS) {
  for (const sc of p.scenes || []) for (const st of sc.steps) {
    if (st.n) add(RK.plain(st.n), 'no');
    if (st.say) add(st.say, 'no');
    if (st.task === 'tapNames') for (const id of st.targets) { const n = RK.NAMES[sc.actors[id].kind] || RK.NAMES[id]; add(n.th, 'th'); add('Sawasdi, ' + n.no + '!', 'no'); }
  }
  for (const q of p.quiz || []) add(q.q, 'no');
}

const dir = path.join(ROOT, 'voice');
let missing = 0;
for (const [key, [text, lang]] of texts) {
  const out = path.join(dir, key + '.mp3');
  if (fs.existsSync(out)) continue;
  if (lang === 'th' && !VOICE_TH) continue; // aldri thai med en norsk stemme
  missing++;
  if (process.argv.includes('--list')) { console.log(key, lang, text); continue; }
  const body = JSON.stringify({ text, model_id: 'eleven_v3', language_code: lang === 'th' ? 'th' : 'no', voice_settings: { stability: 0.5 } });
  const code = execFileSync('curl', ['-s', '-o', out, '-w', '%{http_code}',
    `https://api.elevenlabs.io/v1/text-to-speech/${lang === 'th' ? VOICE_TH : VOICE_NO}?output_format=mp3_44100_64`,
    '-H', 'xi-api-key: ' + (process.env.ELEVENLABS_API_KEY || 'x'), '-H', 'Content-Type: application/json', '-d', body]).toString();
  if (code !== '200') { console.error(key, code, fs.readFileSync(out, 'utf8').slice(0, 200)); fs.unlinkSync(out); process.exitCode = 1; continue; }
  console.log('wrote', key, text);
}
// index.json: alle klipp som finnes og fortsatt brukes
const have = [...texts.keys()].filter((k) => fs.existsSync(path.join(dir, k + '.mp3'))).sort();
fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(have) + '\n');
console.log(`${texts.size} tekster, ${have.length} klipp finnes, ${missing} manglet.`);
