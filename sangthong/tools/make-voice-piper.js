// Lager taleklippene for Sang Thong med Piper (gratis, kjører lokalt uten nett etter første nedlasting).
// Norsk forteller: Piper sin norske stemme «talesyntese» (no_NO-talesyntese-medium).
// Thai ord og navn: Piper sin thailandske stemme «tsync2» (th_TH-tsync2-medium).
// Navn og thai ord inni en norsk setning ({sida}, {th:ขอบคุณ=Khop khun}) sies med thai stemme: setningen lages bit for bit
// og limes sammen til ett klipp.
// Hvert språk har sin egen stemme, så uttalen blir riktig (se CLAUDE.md).
// Tekstene hentes fra js/words.js og js/story*.js (tools/texts.js), og klippene får samme navn som spillet leter etter
// (n_<hash>.mp3 for norsk, t_<hash>.mp3 for thai). Endres en setning, lages bare den på nytt.
//
// Klippene tas IKKE i bruk av seg selv: de skal lyttes gjennom av eieren først (CLAUDE.md).
// Spillet bruker bare klipp som står i voice/index.json. Når klippene er godkjent:
//   node tools/make-voice-piper.js --enable     (skriver voice/index.json; kjør node tools/cache-versions.js fra rota)
//
// Krever: pip install piper-tts (1.8 eller nyere), ffmpeg, og for thai uttaleordboka tltk:
//   pip install --no-deps tltk unicode-rbnf && pip install nltk scikit-learn sklearn-crfsuite gensim
// Bruk: node tools/make-voice-piper.js            (lager klippene som mangler, begge språk)
//       node tools/make-voice-piper.js --all      (lager alle på nytt)
//       node tools/make-voice-piper.js --sample   (lager bare noen få klipp til gjennomlytting i voice-sample/)
//       LENGTH=1.4 node tools/make-voice-piper.js --all   (roligere norsk tale)
// Uttale: tools/uttale.json kan gi navn en lydskrift for den norske stemmen, for eksempel
//   { "ord": { "Ngo": "ŋˈɔː" } }   (ordet leses med denne lydskriften)
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { texts } = require('./texts');

const VOICES = {
  no: { id: 'no_NO-talesyntese-medium', url: 'no/no_NO/talesyntese/medium/', length: process.env.LENGTH || '1.3' },
  th: { id: 'th_TH-tsync2-medium', url: 'th/th_TH/tsync2/medium/', length: process.env.LENGTH_TH || '1.15' },
};
const SILENCE = process.env.SILENCE || '0.35';
const models = process.env.PIPER_MODELS || path.join(os.homedir(), '.cache', 'piper');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const ALL = args.includes('--all'), SAMPLE = args.includes('--sample'), ENABLE = args.includes('--enable');
const outDir = path.join(ROOT, SAMPLE ? 'voice-sample' : 'voice');

if (ENABLE) {
  const have = [...texts.keys()].filter((k) => fs.existsSync(path.join(ROOT, 'voice', k + '.mp3'))).sort();
  fs.writeFileSync(path.join(ROOT, 'voice', 'index.json'), JSON.stringify(have) + '\n');
  console.log(`voice/index.json: ${have.length} av ${texts.size} klipp tas i bruk. Kjør node tools/cache-versions.js fra rota.`);
  process.exit(0);
}

const uttalePath = path.join(__dirname, 'uttale.json');
const uttale = fs.existsSync(uttalePath) ? JSON.parse(fs.readFileSync(uttalePath, 'utf8')) : {};
const ordliste = Object.entries(uttale.ord || {}).sort((a, b) => b[0].length - a[0].length);
function medOrd(t) {
  for (const [w, ph] of ordliste) {
    const re = new RegExp('(?<!\\p{L})' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?!\\p{L})([!.?,]?)', 'giu');
    t = t.replace(re, (m, p) => '[[' + ph + (p || '') + ']]');
  }
  return t;
}

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(models, { recursive: true });
for (const v of Object.values(VOICES)) {
  for (const ext of ['.onnx', '.onnx.json']) {
    const f = path.join(models, v.id + ext);
    if (!fs.existsSync(f)) { console.log('laster ned', v.id + ext); execFileSync('curl', ['-sSfL', '-o', f, 'https://huggingface.co/rhasspy/piper-voices/resolve/main/' + v.url + v.id + ext]); }
  }
}

let list = [...texts.entries()];
if (SAMPLE) {
  // Et lite utvalg: noen fortellersetninger, en oppgave, og noen thai-ord og navn.
  const pick = (re, lang, n) => list.filter(([, t]) => t.lang === lang && re.test(t.text)).slice(0, n);
  list = [...pick(/^For lenge|^Men vet du hva|\{th:สวัสดี=Sawasdi\}, \{chanthewi\}|gråt så mye|Inni forkledningen|trylleordet han hadde|Snipp, snapp/, 'no', 7), ...pick(/^Det betyr troll/, 'no', 1),
    ...pick(/^(ยักษ์|หอย|พวงมาลัย)$/, 'th', 3)];
}
// Gjør en norsk bit klar for opplesing: uten «» og uten skilletegn først (bitene limes sammen med en kort pause).
const norsk = (t) => medOrd(t.replace(/[«»]/g, '').replace(/^[\s,.;:!?–-]+/, '').trim());
const tmpPart = (i) => path.join(os.tmpdir(), 'piper-sangthong-' + process.pid + '-' + i + '.wav');
let made = 0;
for (const [key, { text, lang, parts }] of list) {
  const out = path.join(outDir, key + '.mp3');
  if (!ALL && !SAMPLE && fs.existsSync(out)) continue;
  // Hver bit sies med sin egen stemme: norsk forteller, thai navn og ord med thai stemme.
  const bits = parts.map((p) => ({ lang: p.lang, text: p.lang === 'th' ? p.text.trim() : norsk(p.text) })).filter((p) => /[\p{L}\p{N}]/u.test(p.text));
  const inputs = [], filters = [];
  bits.forEach((b, i) => {
    const v = VOICES[b.lang];
    const f = tmpPart(i);
    execFileSync('python3', ['-W', 'ignore', '-m', 'piper', '-m', path.join(models, v.id + '.onnx'), '--length-scale', v.length, '--sentence-silence', SILENCE, '-f', f],
      { input: b.text, stdio: ['pipe', 'ignore', 'inherit'] });
    inputs.push('-i', f);
    // Stillheten Piper legger på slutten fjernes, og bitene får en kort, jevn pause mellom seg.
    filters.push(`[${i}]aresample=22050,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse${i < bits.length - 1 ? ',apad=pad_dur=0.12' : ''}[a${i}]`);
  });
  const mix = filters.join(';') + ';' + bits.map((_, i) => `[a${i}]`).join('') + `concat=n=${bits.length}:v=0:a=1,loudnorm=I=-16:TP=-1.5`;
  // Mono 64 kbit/s holder for tale og gjør filene små, så de er raske å lagre offline.
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...inputs, '-filter_complex', mix, '-ar', '44100', '-ac', '1', '-b:a', '64k', out]);
  bits.forEach((_, i) => fs.existsSync(tmpPart(i)) && fs.unlinkSync(tmpPart(i)));
  made++;
  if (SAMPLE) console.log(key + '.mp3', bits.map((b) => (b.lang === 'th' ? '[' + b.text + ']' : b.text)).join(' '));
}
console.log(`${made} klipp laget i ${path.relative(ROOT, outDir)}/ (${texts.size} tekster i alt).` + (SAMPLE ? '' : ' Lytt gjennom, og kjør så --enable.'));
