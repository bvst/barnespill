// Alle tekstene spillet sier høyt, med samme nøkkel som spillet bruker (js/audio.js: keyOf).
// Norsk: n_<hash>, thai: t_<hash>. Brukes av make-voice-piper.js og make-voice.js.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['js/words.js', 'js/story.js', 'js/story2.js', 'js/story3.js', 'js/story4.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox);
const RK = sandbox.window.RK;

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
const texts = new Map(); // nøkkel -> { text, lang, parts }
// Samme nøkkel som spillet (js/audio.js keyOf). Norske setninger kan ha thai biter (navn og ord), se RK.parts.
const add = (text, lang) => texts.set(lang === 'th' ? 't_' + hash(text) : 'n_' + hash(RK.speechKey(text)),
  { text, lang, parts: lang === 'th' ? [{ lang: 'th', text }] : RK.parts(text), plain: lang === 'th' ? text : RK.plain(text) });

for (const l of Object.values(RK.LINES)) add(l, 'no');
for (const w of Object.values(RK.WORDS)) { add(w.th, 'th'); add(RK.LINES.means + ' ' + w.no + '.', 'no'); }
for (const n of RK.NUMBERS) add(n.th, 'th');
for (const p of RK.PARTS) {
  for (const sc of p.scenes || []) for (const st of sc.steps) {
    if (st.n) add(st.n, 'no');
    if (st.say) add(st.say, 'no');
    if (st.task === 'tapNames') for (const id of st.targets) { const n = RK.NAMES[sc.actors[id].kind] || RK.NAMES[id]; const k = RK.NAMES[sc.actors[id].kind] ? sc.actors[id].kind : id; add(n.th, 'th'); add(RK.hello(k), 'no'); }
  }
  for (const q of p.quiz || []) add(q.q, 'no');
}
module.exports = { texts, RK, hash };
