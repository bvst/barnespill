'use strict';
// Hos Yai i Thailand: et spill for barn på 4–6 år om Thailand og thailandsk kultur,
// sett fra landsbyen til Yai (mormor) i Khao Wong i Kalasin, Isan.
// Fortelleren snakker norsk. Thailandske ord vises med thai skrift og sies med en thailandsk stemme,
// og havner i «Ordene mine». Fem leker: Risåkeren, Markedet, Hos Yai (skikker), Høytider og Phu Thai.
(() => {
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const store = {
  get(k, d) { try { const v = localStorage.getItem('thailand-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('thailand-' + k, JSON.stringify(v)); } catch (e) { /* */ } }
};

// ---------- DATA START (leses også av tools/phrases.js) ----------
const cap = (s) => s[0].toUpperCase() + s.slice(1);
// Thailandske ord: thai skrift, uttale for norske foreldre, norsk betydning og bilde (emoji eller tegning i art.js).
const WORDS = {
  yai: { th: 'ยาย', rom: 'yai', no: 'mormor', pic: 'yai' },
  sawatdi: { th: 'สวัสดี', rom: 'sawatdi', no: 'hei', pic: '👋' },
  khopkhun: { th: 'ขอบคุณ', rom: 'khop khun', no: 'takk', pic: '🙏' },
  wai: { th: 'ไหว้', rom: 'wai', no: 'hilse med hendene', pic: '🙏' },
  na: { th: 'นา', rom: 'na', no: 'risåker', pic: '🌾' },
  ruedu_ron: { th: 'ฤดูร้อน', rom: 'rue-du ron', no: 'den varme tiden', pic: '☀️' },
  ruedu_fon: { th: 'ฤดูฝน', rom: 'rue-du fon', no: 'regntiden', pic: '🌧️' },
  ruedu_nao: { th: 'ฤดูหนาว', rom: 'rue-du nao', no: 'den kjølige tiden', pic: '🌬️' },
  fon: { th: 'ฝน', rom: 'fon', no: 'regn', pic: '🌧️' },
  khwai: { th: 'ควาย', rom: 'khwai', no: 'vannbøffel', pic: '🐃' },
  khwai_lek: { th: 'ควายเหล็ก', rom: 'khwai lek', no: 'liten traktor', pic: '🚜' },
  dam_na: { th: 'ดำนา', rom: 'dam na', no: 'plante ris', pic: '🌱' },
  kiao_khao: { th: 'เกี่ยวข้าว', rom: 'kiao khao', no: 'høste ris', pic: 'sickle' },
  khao_niao: { th: 'ข้าวเหนียว', rom: 'khao niao', no: 'klebris', pic: 'stickyrice' },
  kratip: { th: 'กระติ๊บ', rom: 'kratip', no: 'riskurv', pic: 'kratip' },
  saep: { th: 'แซบ', rom: 'saep', no: 'kjempegodt', pic: '😋' },
  man_sampalang: { th: 'มันสำปะหลัง', rom: 'man sampalang', no: 'kassava', pic: 'cassava' },
  oi: { th: 'อ้อย', rom: 'oi', no: 'sukkerrør', pic: 'sugarcane' },
  talat: { th: 'ตลาด', rom: 'talat', no: 'marked', pic: '🧺' },
  mamuang: { th: 'มะม่วง', rom: 'mamuang', no: 'mango', pic: '🥭', a: 'en mango' },
  kluai: { th: 'กล้วย', rom: 'kluai', no: 'banan', pic: '🍌', a: 'bananer' },
  maphrao: { th: 'มะพร้าว', rom: 'maphrao', no: 'kokosnøtt', pic: '🥥', a: 'en kokosnøtt' },
  taengmo: { th: 'แตงโม', rom: 'taengmo', no: 'vannmelon', pic: '🍉', a: 'en vannmelon' },
  thurian: { th: 'ทุเรียน', rom: 'thurian', no: 'durian', pic: 'durian', a: 'en durian' },
  mangkhut: { th: 'มังคุด', rom: 'mangkhut', no: 'mangostan', pic: 'mangosteen', a: 'mangostan' },
  ngo: { th: 'เงาะ', rom: 'ngo', no: 'rambutan', pic: 'rambutan', a: 'rambutan' },
  malako: { th: 'มะละกอ', rom: 'malako', no: 'papaya', pic: 'papaya', a: 'en papaya' },
  phrik: { th: 'พริก', rom: 'phrik', no: 'chili', pic: '🌶️', a: 'chili' },
  manao: { th: 'มะนาว', rom: 'manao', no: 'lime', pic: 'lime', a: 'en lime' },
  som_tam: { th: 'ส้มตำ', rom: 'som tam', no: 'papayasalat', pic: '🥗' },
  phet: { th: 'เผ็ด', rom: 'phet', no: 'sterk', pic: '🔥' },
  baht: { th: 'บาท', rom: 'baht', no: 'penger i Thailand', pic: 'baht10' },
  nueng: { th: 'หนึ่ง', rom: 'nueng', no: 'en', pic: '1️⃣' },
  song: { th: 'สอง', rom: 'song', no: 'to', pic: '2️⃣' },
  sam: { th: 'สาม', rom: 'sam', no: 'tre', pic: '3️⃣' },
  rongthao: { th: 'รองเท้า', rom: 'rong thao', no: 'sko', pic: 'shoes' },
  phra: { th: 'พระ', rom: 'phra', no: 'munk', pic: 'monk' },
  tak_bat: { th: 'ตักบาตร', rom: 'tak bat', no: 'gi mat til munkene', pic: 'stickyrice' },
  san_phra_phum: { th: 'ศาลพระภูมิ', rom: 'san phra phum', no: 'åndehus', pic: 'spirit' },
  hua: { th: 'หัว', rom: 'hua', no: 'hode', pic: '🙆' },
  wat: { th: 'วัด', rom: 'wat', no: 'tempel', pic: 'temple' },
  thao: { th: 'เท้า', rom: 'thao', no: 'fot', pic: '🦶' },
  kin_khao: { th: 'กินข้าวหรือยัง', rom: 'kin khao rue yang', no: 'har du spist?', pic: '🍚' },
  tukkae: { th: 'ตุ๊กแก', rom: 'tukkae', no: 'gekko', pic: '🦎' },
  songkran: { th: 'สงกรานต์', rom: 'songkran', no: 'thailandsk nyttår', pic: '💦' },
  rot_nam: { th: 'รดน้ำดำหัว', rom: 'rot nam dam hua', no: 'helle vann på hendene til de eldre', pic: '🫗' },
  nam: { th: 'น้ำ', rom: 'nam', no: 'vann', pic: '💧' },
  pi_mai: { th: 'สวัสดีปีใหม่', rom: 'sawatdi pi mai', no: 'godt nytt år', pic: '🎉' },
  bang_fai: { th: 'บั้งไฟ', rom: 'bang fai', no: 'bambusrakett', pic: 'bangfai' },
  loi_krathong: { th: 'ลอยกระทง', rom: 'loi krathong', no: 'lysfesten på elva', pic: '🌕' },
  krathong: { th: 'กระทง', rom: 'krathong', no: 'liten båt med blomster', pic: 'krathong' },
  phu_thai: { th: 'ผู้ไท', rom: 'phu thai', no: 'Phu Thai-folket', pic: 'doll' },
  suea: { th: 'เสื้อ', rom: 'suea', no: 'skjorte', pic: '👚' },
  pha_sin: { th: 'ผ้าซิ่น', rom: 'pha sin', no: 'langt skjørt', pic: '🧵' },
  praewa: { th: 'แพรวา', rom: 'praewa', no: 'silkesjal fra Kalasin', pic: '🧣' },
  ngoen: { th: 'เงิน', rom: 'ngoen', no: 'sølv', pic: '💍' },
  pha_mai: { th: 'ผ้าไหม', rom: 'pha mai', no: 'silke', pic: '🧶' }
};
const T = {
  hello: 'Hei! Jeg er Yai, mormoren din. Velkommen til Khao Wong!',
  helloAgain: 'Trykk på en lek!',
  menuTap: 'Yai heter',
  // Risåkeren
  r0: 'Dette er risåkeren til Yai. Risåker heter',
  r1: 'Nå er det den varme tiden. Åkeren er tørr, og vi trenger regn. Den varme tiden heter',
  r2: 'I Isan skyter man opp bambusraketter for å be om regn. Trykk på raketten!',
  r3: 'Det regner! Nå er det regntid. Regn heter',
  r4: 'Nå er jorda våt og myk. Vannbøffelen hjelper oss å pløye. Trykk på vannbøffelen!',
  r4b: 'Vannbøffel heter',
  r4c: 'I dag bruker mange en liten traktor. Den kalles jernbøffelen!',
  r5: 'Nå planter vi de små risplantene i vannet. Trykk der du vil plante!',
  r5b: 'Å plante ris heter',
  r6: 'Risen trenger regn og sol for å vokse. Trykk på sola og skyen!',
  r7: 'Etter noen måneder blir det kjøligere, og risen blir gul. Den kjølige tiden heter',
  r8: 'Nå høster vi risen med en sigd. Trykk på risen!',
  r8b: 'Å høste ris heter',
  r9: 'Yai damper klebris og legger den i en kurv av bambus. Klebris heter',
  r9b: 'Kurven heter',
  r10: 'I Isan spiser vi klebris med hendene. Trykk på kurven og lag en liten risball!',
  r11: 'Yai sier',
  r11b: 'Det betyr: kjempegodt!',
  r12: 'Yai dyrker også andre ting. Trykk på dem!',
  r13: 'Kassava er en rot. Man lager mel og tapioka av den. Kassava heter',
  r14: 'Sukkerrør er søtt. Man lager sukker av det. Sukkerrør heter',
  r15: 'I Thailand er det tre årstider: den varme tiden, regntiden og den kjølige tiden. I Norge har vi fire!',
  // Markedet
  m0: 'Vi skal på markedet med Yai! Marked heter',
  m1: 'Trykk på det Yai vil ha.',
  mNot: 'Det står ikke på lista til Yai.',
  durian: 'Durian lukter veldig sterkt! Noen synes den er kjempegod.',
  pay1: 'Det koster ti baht. Gi selgeren én mynt!',
  pay2: 'Det koster tjue baht. Gi selgeren to mynter!',
  pay3: 'Det koster tretti baht. Gi selgeren tre mynter!',
  baht: 'Pengene i Thailand heter',
  sellerThanks: 'Selgeren sier takk:',
  m9: 'Nå lager Yai papayasalat av papaya, chili og lime. Papayasalat heter',
  m10: 'Den kan være veldig sterk! Sterk heter',
  // Hos Yai
  yIntro: 'Nå er du hos Yai. Vet du hvordan vi gjør det i Thailand?',
  hmm: 'Hmm. Tenk en gang til.',
  // Høytider
  f0: 'Hvilken fest vil du være med på? Songkran, rakettfesten eller Loy Krathong?',
  s0: 'Songkran er thailandsk nyttår. Det er i april, når det er aller varmest.',
  s1: 'Først heller vi vann forsiktig på hendene til Yai. Da viser vi respekt, og Yai ønsker oss lykke til. Trykk på bollen!',
  s1b: 'Det heter',
  s2: 'Og så blir det vannkrig! Trykk for å sprute vann!',
  s3: 'Vann heter',
  s4: 'Godt nytt år heter',
  b0: 'Rakettfesten er i mai. Man skyter opp store bambusraketter for å be om regn til risen. Raketten heter',
  b1: 'Pynt raketten! Trykk på stripene.',
  b2: 'Vi teller på thai: en, to, tre!',
  b3: 'Woosj! Og se, nå kommer regnet!',
  l0: 'Loy Krathong er i november, når månen er helt rund. Da setter vi små båter med lys på elva.',
  l1: 'Trykk på tingene og lag en krathong!',
  l2: 'Nå tenner vi lyset. Trykk på lyset!',
  l3: 'Vi setter krathongen på vannet og ønsker oss noe fint. Trykk på krathongen!',
  l4: 'Båten heter',
  // Phu Thai
  p0: 'Familien til mamma er Phu Thai. Phu Thai-folket bor i Kalasin og andre steder i Isan, og de har sitt eget språk. Phu Thai heter',
  p1: 'Til fest har de på seg mørke klær med røde kanter. Kle opp dukken!',
  pShirt: 'Velg en skjorte! Skjorte heter',
  pSin: 'Velg et langt skjørt! Det heter',
  pShawl: 'Velg et silkesjal! Det røde sjalet fra Kalasin heter',
  pSilver: 'Velg smykker! Sølv heter',
  p2: 'Så fin! Spør mamma om hun har slike klær.',
  p3: 'Silkesjalet veves med fine mønstre. Hjelp til å veve! Hvilken farge kommer nå?',
  p4: 'Silke heter',
  // Felles
  star: 'Hurra! Du fikk en stjerne!',
  empty: 'Her kommer ordene du lærer. Spill en lek, så fylles boka!',
  ordIntro: 'Trykk på et ord, så sier jeg det på thai.'
};
const PRAISE = ['Riktig!', 'Så flink du er!', 'Supert!', 'Bra jobba!', 'Ja!'];
// Hos Yai: hva gjør vi i Thailand? Hvert spørsmål sier også valgene høyt.
const SCEN = [
  { id: 'wai', pic: 'yai', q: ['Vi kommer hjem til Yai. Hvordan hilser vi? Legger vi hendene sammen, eller håndhilser vi?'],
    a: ['🙏', 'Hendene sammen'], b: ['🤝', 'Håndhilse'], why: ['Vi legger hendene sammen og bøyer hodet litt. Det heter', { th: 'wai' }, 'Og så sier vi', { th: 'sawatdi' }], words: ['wai', 'sawatdi'] },
  { id: 'shoes', pic: 'house', q: ['Vi skal gå inn i huset. Tar vi av skoene, eller har vi dem på?'],
    a: ['shoes', 'Ta av skoene'], b: ['shoesOn', 'Ha på skoene'], why: ['Vi tar av skoene før vi går inn i et hus. Sko heter', { th: 'rongthao' }], words: ['rongthao'] },
  { id: 'takbat', pic: 'monk', q: ['Tidlig om morgenen kommer munkene. Hva gir vi dem? Klebris, eller en ball?'],
    a: ['stickyrice', 'Klebris'], b: ['⚽', 'En ball'], why: ['Vi gir munkene mat, ofte klebris. Munk heter', { th: 'phra' }, 'Å gi mat til munkene heter', { th: 'tak_bat' }], words: ['phra', 'tak_bat'] },
  { id: 'spirit', pic: 'spirit', q: ['Ved huset står et lite hus til åndene. Hva legger vi der? Blomster og mat, eller leker?'],
    a: ['🌺', 'Blomster og mat'], b: ['🧸', 'Leker'], why: ['Vi gir blomster, mat og drikke til åndene, så de passer på huset. Åndehuset heter', { th: 'san_phra_phum' }], words: ['san_phra_phum'] },
  { id: 'head', pic: '🧒', q: ['Vennen din har fint hår. Kan du klappe vennen på hodet? Nei, eller ja?'],
    a: ['🙅', 'Nei'], b: ['👋', 'Ja'], why: ['I Thailand er hodet den fineste delen av kroppen. Vi klapper ikke andre på hodet. Hode heter', { th: 'hua' }], words: ['hua'] },
  { id: 'temple', pic: 'temple', q: ['Vi skal besøke tempelet. Hva har vi på oss? Pene klær som dekker skuldrene og knærne, eller badetøy?'],
    a: ['👕', 'Pene klær'], b: ['🩱', 'Badetøy'], why: ['I tempelet har vi på oss pene klær. Tempel heter', { th: 'wat' }], words: ['wat'] },
  { id: 'feet', pic: 'yai', q: ['Vi sitter på gulvet hos Yai. Hvor er føttene våre? Bak oss, eller rett mot Yai?'],
    a: ['feetOk', 'Føttene bak'], b: ['feetBad', 'Føttene mot Yai'], why: ['Vi peker ikke med føttene mot andre. Det er uhøflig. Fot heter', { th: 'thao' }], words: ['thao'] },
  { id: 'kinkhao', pic: 'yai', q: ['Yai spør:', { th: 'kin_khao' }, 'Hva betyr det? Har du spist, eller har du sovet?'],
    a: ['🍚', 'Har du spist?'], b: ['😴', 'Har du sovet?'], why: ['I Thailand spør vi ofte om du har spist. Det er en vennlig måte å si hei på.'], words: ['kin_khao'] },
  { id: 'gecko', pic: '🦎', q: ['En stor gekko sitter på veggen og roper: tokke, tokke! Lar vi den være, eller fanger vi den?'],
    a: ['🦎', 'La den være'], b: ['🫳', 'Fange den'], why: ['Gekkoen spiser mygg og er en venn i huset. Den heter', { th: 'tukkae' }], words: ['tukkae'] },
  { id: 'thanks', pic: '🥭', q: ['Yai gir deg en mango. Sier vi takk, eller sier vi ingenting?'],
    a: ['🙏', 'Takk!'], b: ['🙊', 'Ingenting'], why: ['Vi sier takk og legger hendene sammen. Takk heter', { th: 'khopkhun' }], words: ['khopkhun'] }
];
const FRUITS = ['mamuang', 'kluai', 'maphrao', 'taengmo', 'thurian', 'mangkhut', 'ngo', 'malako', 'phrik', 'manao'];
const want = (id) => 'Yai vil ha ' + WORDS[id].a + '.';
const isIt = (id) => 'Det er ' + WORDS[id].a + '.';
const wordSay = (id) => cap(WORDS[id].no) + '.';
function allPhrases() {
  const out = [...Object.values(T), ...PRAISE];
  for (const s of SCEN) for (const x of [...s.q, ...s.why]) if (typeof x === 'string') out.push(x);
  for (const id of FRUITS) out.push(want(id), isIt(id));
  for (const id of Object.keys(WORDS)) out.push(wordSay(id));
  return [...new Set(out)];
}
function allThai() { const o = {}; for (const [id, w] of Object.entries(WORDS)) o[id] = w.th; return o; }
// ---------- DATA END ----------

// ---------- Lyd ----------
// iPhone/iPad: Web Audio er stum når enheten står på lydløs. Ved å be om "avspilling"
// (eller spille en stille lydfil i løkke på eldre iOS) høres lyden likevel, slik som i en video.
const playbackSession = (() => {
  let au = null;
  document.addEventListener('visibilitychange', () => { if (au && document.hidden) au.pause(); });
  return function () {
    try {
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
      if (!/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
      if (!au) {
        au = document.createElement('audio');
        au.setAttribute('x-webkit-airplay', 'deny');
        au.loop = true; au.preload = 'auto';
        au.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
      }
      const p = au.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* lyd er valgfritt */ }
  };
})();
const Snd = {
  ctx: null, master: null, on: store.get('sound', true),
  init() {
    playbackSession();
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.on ? 0.9 : 0;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },
  ok() { return this.ctx && this.on; },
  setOn(v) { this.on = v; store.set('sound', v); if (this.master) this.master.gain.value = v ? 0.9 : 0; if (!v) Speech.stop(); },
  tone(freq, t0, dur, type, vol, slide) {
    if (!this.ok()) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    const t = c.currentTime + (t0 || 0);
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol, f) {
    if (!this.ok()) return;
    const c = this.ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; fl.type = 'bandpass'; fl.frequency.value = f || 1200; g.gain.value = vol || 0.3;
    s.connect(fl); fl.connect(g); g.connect(this.master); s.start();
  },
  pop() { this.tone(520, 0, 0.12, 'sine', 0.25, 900); },
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.08, 0.22, 'triangle', 0.2)); },
  soft() { this.tone(330, 0, 0.18, 'sine', 0.18, 260); this.tone(262, 0.16, 0.25, 'sine', 0.15, 220); },
  splash() { this.noise(0.4, 0.35, 1800); },
  whoosh() { this.tone(200, 0, 1.2, 'sawtooth', 0.06, 1400); this.noise(1.2, 0.2, 600); },
  chime() { this.tone(1047, 0, 0.5, 'sine', 0.1); this.tone(1568, 0.05, 0.6, 'sine', 0.06); },
  coin() { this.tone(1320, 0, 0.12, 'square', 0.06); this.tone(1760, 0.08, 0.2, 'square', 0.05); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, i === 5 ? 0.6 : 0.2, 'triangle', 0.22)); }
};

// ---------- Tale ----------
// Norsk: taleklipp i voice/ (Piper, norsk stemme), ellers enhetens norske stemme (nb/no/nn).
// Thai: taleklipp i voice/th/ (Piper, thailandsk stemme), ellers enhetens thailandske stemme (th).
// En norsk stemme skal aldri lese thai, og omvendt (se CLAUDE.md).
const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const HAVE = window.TH_VOICE || { no: [], th: [] };
const Clips = {
  no: new Set(HAVE.no), th: new Set(HAVE.th), buf: {}, src: null,
  path(item) {
    if (typeof item === 'string') return this.no.has(voiceKey(item)) ? 'voice/' + voiceKey(item) + '.mp3' : null;
    return this.th.has(item.th) ? 'voice/th/' + item.th + '.mp3' : null;
  },
  get(p) {
    if (!this.buf[p]) {
      this.buf[p] = fetch(p)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((ab) => new Promise((res, rej) => Snd.ctx.decodeAudioData(ab, res, rej)))
        .catch((e) => { delete this.buf[p]; throw e; });
    }
    return this.buf[p];
  },
  play(p, gen) {
    return this.get(p).then((b) => new Promise((res) => {
      if (gen !== Speech.gen || !Snd.ok()) return res();
      const s = Snd.ctx.createBufferSource(); s.buffer = b; s.connect(Snd.master);
      s.onended = () => res();
      this.src = s; s.start();
      setTimeout(res, b.duration * 1000 + 400);
    }));
  },
  stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } }
};
const Speech = {
  voices: { no: null, th: null }, gen: 0, last: null,
  find() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices() || [];
    this.voices.no = vs.find((v) => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null;
    this.voices.th = vs.find((v) => /^th([-_]|$)/i.test(v.lang)) || null;
  },
  say(items, remember) {
    if (!Array.isArray(items)) items = [items];
    if (remember) this.last = items;
    this.stop();
    const gen = this.gen;
    return (async () => { for (const t of items) { if (gen !== this.gen) return; await this.one(t, gen); } })();
  },
  repeat() { if (this.last) this.say(this.last); },
  one(item, gen) {
    if (window.__said) window.__said.push(typeof item === 'string' ? item : 'th:' + item.th);
    if (!Snd.on) return wait(250);
    const p = Clips.path(item);
    const lang = typeof item === 'string' ? 'no' : 'th', text = typeof item === 'string' ? item : WORDS[item.th].th;
    if (Snd.ctx && p) return Clips.play(p, gen).catch(() => this.tts(text, lang, gen));
    return this.tts(text, lang, gen);
  },
  tts(text, lang, gen) {
    if (!window.speechSynthesis) return wait(400);
    if (!this.voices[lang]) this.find();
    const v = this.voices[lang];
    if (!v) return wait(lang === 'th' ? 700 : 300);
    return new Promise((res) => {
      if (gen !== this.gen) return res();
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = v; u.lang = v.lang; u.rate = lang === 'th' ? 0.8 : 0.9; u.pitch = 1.05;
        u.onend = fin; u.onerror = fin;
        speechSynthesis.speak(u);
      } catch (e) { fin(); }
      setTimeout(fin, 1200 + text.length * (lang === 'th' ? 220 : 110));
    });
  },
  stop() { this.gen++; Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};
if (window.speechSynthesis) { Speech.find(); try { speechSynthesis.addEventListener('voiceschanged', () => Speech.find()); } catch (e) { /* */ } }

// ---------- Verden (scenen) ----------
const G = { act: null, tok: null, stars: store.get('stars', 0), done: store.get('done', {}), learned: new Set(store.get('learned', [])) };
const STOP = { stop: true };
const world = $('#world'), stage = $('#stage');
function layout() {
  const r = stage.getBoundingClientRect();
  if (!r.width) return;
  const w = Math.min(r.width, r.height * 1.6), h = w / 1.6;
  world.style.width = w + 'px'; world.style.height = h + 'px';
  document.documentElement.style.setProperty('--wu', (w / 100) + 'px');
}
window.addEventListener('resize', layout);
const picHTML = (key, size) => (window.ART[key] ? window.ART[key] : key === 'doll' ? dollSVG({ shirt: 0, sin: 0, shawl: 1, silver: 1 }) : `<span class="em" style="font-size:calc(var(--wu) * ${size || 8})">${key}</span>`);
// Legger noe i verden. x og y er midten i prosent av verden, w er bredden i prosent.
function put(key, x, y, w, cls) {
  const o = el('div', 'obj' + (cls ? ' ' + cls : ''), picHTML(key, w * 0.85));
  o.style.left = x + '%'; o.style.top = y + '%'; o.style.width = w + '%';
  world.appendChild(o);
  return o;
}
const move = (o, x, y) => { o.style.left = x + '%'; o.style.top = y + '%'; };
function layer(cls) { const d = el('div', 'layer ' + cls); world.appendChild(d); return d; }
function clear(bg) { world.innerHTML = ''; world.className = 'world ' + (bg || ''); }
// Venter på at barnet trykker på en av tingene. Svarer med tingen.
function tapOne(list, hint = true) {
  if (!Array.isArray(list)) list = [list];
  return new Promise((res) => {
    const off = () => list.forEach((o) => { o.classList.remove('tap', 'hint'); o.onclick = null; });
    list.forEach((o) => {
      o.classList.add('tap'); if (hint) o.classList.add('hint');
      o.onclick = (e) => { e.stopPropagation(); Snd.init(); off(); res(o); };
    });
  });
}
// Ordkort øverst: thai skrift, uttale og norsk, og ordet sies på thai.
let card = null;
function showWord(id) {
  const w = WORDS[id];
  if (card) card.remove();
  card = el('div', 'wcard', `<div class="pic">${picHTML(w.pic, 6.4)}</div><div><div class="th">${w.th}</div><div class="rom">${w.rom}</div><div class="no">${cap(w.no)}</div></div>`);
  card.onclick = (e) => { e.stopPropagation(); Speech.say([{ th: id }]); };
  world.appendChild(card);
  requestAnimationFrame(() => requestAnimationFrame(() => card && card.classList.add('show')));
  if (!G.learned.has(id)) { G.learned.add(id); store.set('learned', [...G.learned]); }
}
function hideWord() { if (card) { card.classList.remove('show'); const c = card; setTimeout(() => c.remove(), 400); card = null; } }
function badge(html) { let b = world.querySelector('.badge'); if (!b) { b = el('div', 'badge'); world.appendChild(b); } b.innerHTML = html; }
const seasonBadge = (id) => badge(`${WORDS[id].pic} ${cap(WORDS[id].no)} · <span class="th">${WORDS[id].th}</span>`);
let rainTimer = null;
function rain(on) {
  world.querySelectorAll('.drop').forEach((d) => d.remove());
  clearInterval(rainTimer);
  if (!on) return;
  for (let i = 0; i < 40; i++) {
    const d = el('div', 'drop');
    d.style.left = Math.random() * 100 + '%'; d.style.top = (Math.random() * 40 - 10) + '%';
    d.style.animationDelay = (Math.random() * 0.8) + 's';
    world.appendChild(d);
  }
}
function splashAt(x, y, emoji) { const s = el('div', 'splash', emoji || '💦'); s.style.left = x + '%'; s.style.top = y + '%'; world.appendChild(s); setTimeout(() => s.remove(), 900); }

// Hjelpere som stopper leken når barnet går tilbake til menyen.
function helpers() {
  const tok = G.tok;
  const chk = (v) => { if (G.tok !== tok) throw STOP; return v; };
  return {
    say: async (...items) => chk(await Speech.say(items.flat(), true)),
    tap: async (list, hint) => chk(await tapOne(list, hint)),
    wait: async (ms) => chk(await wait(ms)),
    // Sier en norsk innledning og ordet på thai, med ordkort.
    word: async (id, lead) => { chk(); showWord(id); return chk(await Speech.say(lead ? [lead, { th: id }] : [{ th: id }], true)); },
    chk
  };
}

// ---------- Phu Thai-dukken ----------
const SHIRTS = [['#1d1d2b', '#c0392b'], ['#22306e', '#c0392b'], ['#f4f0e6', '#2a9d8f']];
const SINS = [['#5b1f4b', '#f2c14e', '#c0392b'], ['#22306e', '#c0392b', '#f2c14e'], ['#1d1d2b', '#e63946', '#2a9d8f']];
const SHAWLS = [null, ['#c0392b', '#f2c14e'], ['#ff6fa5', '#fff']];
function dollSVG(s) {
  const sh = SHIRTS[s.shirt], sn = SINS[s.sin], sw = s.shawl != null ? SHAWLS[s.shawl] : null;
  const stripes = !sn ? '' : Array.from({ length: 6 }, (_, i) => `<rect x="30" y="${104 + i * 9}" width="40" height="4" fill="${i % 2 ? sn[1] : sn[2]}"/>`).join('');
  return `<svg viewBox="0 0 100 170">
    <path d="M30 100 L26 162 L74 162 L70 100 Z" fill="${s.sin != null ? sn[0] : '#e8d5b5'}"/>
    ${s.sin != null ? `<clipPath id="sinc"><path d="M30 100 L26 162 L74 162 L70 100 Z"/></clipPath><g clip-path="url(#sinc)">${stripes}<rect x="20" y="150" width="60" height="12" fill="${sn[1]}"/></g>` : ''}
    <path d="M30 56 Q50 48 70 56 L72 102 L28 102 Z" fill="${s.shirt != null ? sh[0] : '#f4e7d0'}"/>
    <path d="M24 60 L16 96 L24 98 L32 64 Z M76 60 L84 96 L76 98 L68 64 Z" fill="${s.shirt != null ? sh[0] : '#f4e7d0'}"/>
    ${s.shirt != null ? `<path d="M50 52 L50 102 M16 96 L24 98 M84 96 L76 98 M28 102 H72" stroke="${sh[1]}" stroke-width="3"/><g fill="#d9d9d9">${[62, 72, 82, 92].map((y) => `<circle cx="54" cy="${y}" r="2"/>`).join('')}</g>` : ''}
    ${sw ? `<path d="M34 54 L70 98 L62 104 L28 60 Z" fill="${sw[0]}"/><g fill="${sw[1]}">${[0, 1, 2, 3].map((i) => `<path d="M${38 + i * 8} ${64 + i * 10} l3 -4 l3 4 l-3 4 Z"/>`).join('')}</g><path d="M62 104 L60 118 M66 101 L66 116 M70 98 L72 112" stroke="${sw[0]}" stroke-width="2"/>` : ''}
    ${s.silver ? `<path d="M38 56 Q50 70 62 56" stroke="#e0e6ea" stroke-width="3" fill="none"/><circle cx="50" cy="66" r="3" fill="#e0e6ea"/><rect x="28" y="98" width="44" height="5" fill="#e0e6ea"/><circle cx="18" cy="94" r="3" fill="none" stroke="#e0e6ea" stroke-width="2"/><circle cx="82" cy="94" r="3" fill="none" stroke="#e0e6ea" stroke-width="2"/>` : ''}
    <rect x="44" y="44" width="12" height="10" fill="#c98a5a"/>
    <circle cx="50" cy="30" r="17" fill="#c98a5a"/>
    <path d="M33 28 Q34 10 50 10 Q66 10 67 28 Q60 18 50 18 Q40 18 33 28 Z" fill="#1d1d2b"/>
    <ellipse cx="50" cy="10" rx="10" ry="7" fill="#1d1d2b"/>
    ${s.silver ? '<path d="M42 6 L50 2 L58 6" stroke="#e0e6ea" stroke-width="2" fill="none"/>' : ''}
    <circle cx="44" cy="30" r="2" fill="#2b2140"/><circle cx="56" cy="30" r="2" fill="#2b2140"/>
    <path d="M44 38 Q50 42 56 38" stroke="#2b2140" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="40" cy="36" r="3" fill="#e88" opacity=".6"/><circle cx="60" cy="36" r="3" fill="#e88" opacity=".6"/>
    <path d="M44 162 V168 M56 162 V168" stroke="#c98a5a" stroke-width="5"/>
  </svg>`;
}

// ---------- Lekene ----------
const ACTS = {};

// Risåkeren: fra tørr åker til klebris i kurven, gjennom de tre årstidene i Thailand.
ACTS.ris = async () => {
  const h = helpers();
  clear('sky-hot');
  const ground = layer('ground dry');
  const house = put('house', 84, 46, 26);
  const yai = put('yai', 72, 62, 9);
  seasonBadge('ruedu_ron');
  await h.word('na', T.r0);
  await h.word('ruedu_ron', T.r1);
  hideWord();
  // rakettfesten kaller på regnet
  const rocket = put('bangfai', 20, 62, 9);
  await h.say(T.r2);
  await h.tap(rocket);
  Snd.whoosh(); rocket.classList.add('fly'); move(rocket, 30, -30);
  await h.wait(1400);
  world.className = 'world sky-rain'; rain(true); Snd.noise(1.5, 0.15, 400);
  const cloud = put('🌧️', 30, 14, 14);
  ground.className = 'layer ground wet';
  seasonBadge('ruedu_fon');
  await h.word('fon', T.r3);
  hideWord();
  await h.wait(600); rain(false);
  // pløye med vannbøffelen
  const buffalo = put('🐃', 12, 72, 14);
  await h.say(T.r4);
  for (const x of [30, 48, 62]) { await h.tap(buffalo); Snd.pop(); move(buffalo, x, 72); await h.wait(500); }
  await h.word('khwai', T.r4b);
  buffalo.classList.add('gone');
  const tractor = put('🚜', 40, 80, 10);
  await h.say(T.r4c, { th: 'khwai_lek' });
  showWord('khwai_lek'); await h.wait(1200);
  tractor.classList.add('gone'); hideWord();
  // plante
  const spots = [[14, 70], [26, 74], [38, 70], [50, 75], [14, 86], [26, 90], [38, 86], [50, 90]];
  const marks = spots.map(([x, y]) => put('⚪', x, y, 4));
  marks.forEach((m) => { m.style.opacity = '.55'; });
  await h.say(T.r5);
  const plants = [];
  for (let i = 0; i < spots.length; i++) {
    const m = await h.tap(marks.filter((x) => !x.used));
    m.used = true; m.classList.add('gone'); Snd.splash();
    const [x, y] = spots[marks.indexOf(m)];
    plants.push(put('🌱', x, y - 2, 5));
  }
  await h.word('dam_na', T.r5b);
  hideWord();
  // vokse med sol og regn
  const sun = put('☀️', 12, 16, 10);
  await h.say(T.r6);
  for (let i = 0; i < 4; i++) {
    const t = await h.tap(i % 2 ? cloud : sun);
    if (t === cloud) { rain(true); Snd.noise(0.8, 0.1, 400); setTimeout(() => rain(false), 900); } else Snd.chime();
    plants.forEach((p) => { p.style.width = (5 + (i + 1) * 1.6) + '%'; p.querySelector('.em').style.fontSize = `calc(var(--wu) * ${(5 + (i + 1) * 1.6) * 0.85})`; if (i === 1) p.querySelector('.em').textContent = '🌿'; });
    await h.wait(500);
  }
  rain(false); cloud.classList.add('gone');
  world.className = 'world sky-cool'; ground.className = 'layer ground green';
  plants.forEach((p) => { p.querySelector('.em').textContent = '🌾'; });
  seasonBadge('ruedu_nao');
  await h.word('ruedu_nao', T.r7);
  hideWord();
  // høste
  const sickle = put('sickle', 60, 82, 7);
  await h.say(T.r8);
  for (let i = 0; i < plants.length; i++) {
    const p = await h.tap(plants.filter((x) => !x.cut));
    p.cut = true; Snd.noise(0.2, 0.3, 3000); move(sickle, parseFloat(p.style.left) + 4, parseFloat(p.style.top));
    p.classList.add('fly'); move(p, 64, 74); p.style.opacity = '0';
  }
  sickle.classList.add('gone');
  ground.className = 'layer ground dry';
  await h.word('kiao_khao', T.r8b);
  hideWord();
  // klebris i kurven
  const kratip = put('kratip', 52, 66, 12);
  await h.word('khao_niao', T.r9);
  await h.word('kratip', T.r9b);
  hideWord();
  await h.say(T.r10);
  await h.tap(kratip);
  const ball = put('stickyrice', 52, 50, 6); Snd.pop();
  ball.classList.add('fly'); move(ball, 66, 58); await h.wait(1200); ball.classList.add('gone');
  showWord('saep');
  await h.say(T.r11, { th: 'saep' }, T.r11b);
  hideWord(); kratip.classList.add('gone');
  // andre ting Yai dyrker
  const cas = put('cassava', 26, 66, 12), cane = put('sugarcane', 44, 64, 12);
  await h.say(T.r12);
  const left = [cas, cane];
  while (left.length) {
    const t = await h.tap(left);
    left.splice(left.indexOf(t), 1);
    if (t === cas) await h.word('man_sampalang', T.r13); else await h.word('oi', T.r14);
  }
  hideWord();
  await h.say(T.r15);
  void house; void yai;
};

// Markedet: Yai har en handleliste. Finn tingene, betal med mynter og lær navnene på thai.
ACTS.marked = async () => {
  const h = helpers();
  const rounds = [shuffle(['mamuang', 'kluai', 'maphrao', 'taengmo', 'mangkhut', 'ngo']).slice(0, 1),
    shuffle(['mamuang', 'kluai', 'maphrao', 'taengmo', 'mangkhut', 'ngo', 'thurian']).slice(0, 2), ['malako', 'phrik', 'manao']];
  let first = true;
  for (let r = 0; r < rounds.length; r++) {
    const list = rounds[r];
    clear('market');
    layer('floor');
    const table = el('div', 'layer'); table.style.cssText = 'top:58%;height:6%;left:22%;right:4%;background:#8a5a2b;border-radius:8px';
    world.appendChild(table);
    put('👩🏽', 88, 42, 11);
    const yai = put('yai', 10, 62, 13);
    const shown = shuffle([...new Set([...list, ...shuffle(FRUITS.filter((f) => !list.includes(f))).slice(0, 8 - list.length)])]);
    const items = shown.map((id, i) => { const o = put(WORDS[id].pic, 30 + (i % 4) * 15, i < 4 ? 33 : 50, 10); o.dataset.id = id; return o; });
    const ls = el('div', 'list'); ls.style.left = '3%'; ls.style.top = '6%';
    list.forEach((id) => { const d = el('div', '', picHTML(WORDS[id].pic, 5)); d.dataset.id = id; ls.appendChild(d); });
    world.appendChild(ls);
    const basket = put('🧺', 18, 84, 10);
    if (first) { await h.word('talat', T.m0); hideWord(); first = false; }
    for (const id of list) await h.say(want(id), { th: id });
    await h.say(T.m1);
    const got = new Set();
    while (got.size < list.length) {
      const o = await h.tap(items.filter((x) => !x.got), false);
      const id = o.dataset.id;
      if (list.includes(id)) {
        o.got = true; got.add(id); Snd.good();
        o.classList.add('fly'); move(o, 18, 80); o.style.opacity = '0';
        ls.querySelector(`[data-id="${id}"]`).classList.add('ok');
        showWord(id);
        await h.say({ th: id }, pick(PRAISE));
      } else {
        Snd.soft(); showWord(id);
        await h.say(isIt(id), { th: id }, id === 'thurian' ? T.durian : T.mNot);
      }
    }
    hideWord();
    // betale med tiere
    const n = list.length;
    const purse = Array.from({ length: 4 }, (_, i) => put('baht10', 34 + i * 9, 84, 7));
    await h.say(T['pay' + n]);
    for (let i = 0; i < n; i++) {
      const c = await h.tap(purse.filter((x) => !x.paid));
      c.paid = true; Snd.coin(); c.classList.add('fly'); move(c, 78, 50 + i * 2);
      await h.say({ th: ['nueng', 'song', 'sam'][i] });
    }
    if (!G.learned.has('baht')) { await h.word('baht', T.baht); }
    await h.say(T.sellerThanks, { th: 'khopkhun' });
    showWord('khopkhun'); await h.wait(900); hideWord();
    void yai; void basket;
  }
  clear('inside'); layer('floor');
  put('yai', 30, 58, 16);
  put('🥗', 60, 66, 14);
  await h.word('som_tam', T.m9);
  await h.word('phet', T.m10);
  hideWord();
};

// Hos Yai: fem spørsmål om hvordan vi gjør det i Thailand.
ACTS.skikk = async () => {
  const h = helpers();
  const list = shuffle([...SCEN]).slice(0, 5);
  let intro = true;
  for (const s of list) {
    clear(s.id === 'takbat' ? 'sky-cool' : s.id === 'temple' ? 'sky-hot' : 'inside');
    layer(s.id === 'takbat' || s.id === 'temple' ? 'ground green' : 'floor');
    put(s.pic, 50, 34, window.ART[s.pic] ? (s.pic === 'house' || s.pic === 'temple' ? 34 : 16) : 18);
    const box = el('div', 'choices');
    const opts = shuffle([['a', s.a], ['b', s.b]]).map(([k, [pic, txt]]) => {
      const b = el('button', 'choice', `<span class="pic">${picHTML(pic, 6.5)}</span><span>${txt}</span>`);
      b.dataset.k = k; box.appendChild(b); return b;
    });
    world.appendChild(box);
    if (intro) { await h.say(T.yIntro); intro = false; }
    Speech.say(s.q, true);
    while (true) {
      const b = await new Promise((res) => opts.forEach((o) => { o.onclick = () => { Snd.init(); res(o); }; }));
      h.chk();
      if (b.dataset.k === 'a') {
        b.classList.add('right'); opts.forEach((o) => { o.onclick = null; }); Snd.good();
        if (s.words.length) showWord(s.words[s.words.length - 1]);
        s.words.forEach((w) => { if (!G.learned.has(w)) { G.learned.add(w); } });
        store.set('learned', [...G.learned]);
        await h.say(pick(PRAISE), ...s.why);
        await h.wait(700);
        hideWord();
        break;
      }
      b.disabled = true; Snd.soft();
      Speech.say(T.hmm);
    }
  }
};

// Høytider: Songkran, rakettfesten og Loy Krathong.
ACTS.fest = async () => {
  const h = helpers();
  clear('sky-cool'); layer('ground green');
  const tiles = [['songkran', '💦', 22], ['bangfai', 'bangfai', 50], ['krathong', 'krathong', 78]].map(([k, pic, x]) => {
    const o = put(pic, x, 48, k === 'songkran' ? 16 : 14); o.dataset.k = k; return o;
  });
  await h.say(T.f0);
  const t = await h.tap(tiles);
  await FEST[t.dataset.k](h);
};
const FEST = {
  async songkran(h) {
    clear('sky-hot'); layer('ground dry');
    const yai = put('yai', 50, 56, 16);
    await h.word('songkran', T.s0);
    hideWord();
    const bowl = put('🫗', 30, 60, 9);
    await h.say(T.s1);
    await h.tap(bowl);
    move(bowl, 44, 62); Snd.splash();
    for (let i = 0; i < 4; i++) { splashAt(50 + (Math.random() * 6 - 3), 70, '💧'); await h.wait(220); }
    await h.word('rot_nam', T.s1b);
    hideWord(); bowl.classList.add('gone');
    const kids = [['🧒🏽', 18, 66], ['👧🏻', 82, 64], ['👦🏽', 30, 80], ['👩🏽', 70, 80]].map(([e, x, y]) => put(e, x, y, 10));
    await h.say(T.s2);
    for (let i = 0; i < 8; i++) {
      const k = await h.tap(kids);
      Snd.splash(); splashAt(parseFloat(k.style.left), parseFloat(k.style.top) - 6);
      move(k, 10 + Math.random() * 80, 62 + Math.random() * 22);
      await h.wait(300);
    }
    await h.word('nam', T.s3);
    await h.word('pi_mai', T.s4);
    hideWord(); void yai;
  },
  async bangfai(h) {
    clear('sky-hot'); layer('ground dry');
    const rocket = put('bangfai', 50, 52, 14);
    await h.word('bang_fai', T.b0);
    hideWord();
    await h.say(T.b1);
    const cols = ['#e63946', '#ffd23f', '#2a9d8f', '#7b2d8b', '#ff6fa5', '#3a7bd5'];
    for (let i = 1; i <= 3; i++) {
      await h.tap(rocket);
      rocket.style.setProperty('--s' + i, cols[(Math.random() * cols.length) | 0]); Snd.pop();
      splashAt(50, 30 + i * 12, '✨');
    }
    await h.say(T.b2);
    for (const n of ['nueng', 'song', 'sam']) { showWord(n); await h.say({ th: n }); }
    hideWord();
    Snd.whoosh(); rocket.classList.add('fly'); move(rocket, 56, -40);
    await h.wait(1600);
    world.className = 'world sky-rain'; rain(true);
    await h.say(T.b3);
    await h.wait(800); rain(false);
  },
  async krathong(h) {
    clear('night'); layer('river');
    put('🌕', 80, 14, 10);
    const k = put('krathong', 50, 50, 22);
    const svg = k.querySelector('svg');
    const parts = [svg.querySelector('ellipse'), svg.querySelector('.k1'), svg.querySelector('.k2'), svg.querySelector('.k3'), svg.querySelector('.k4')];
    parts.forEach((p) => { p.style.opacity = '0'; p.style.transition = 'opacity .4s'; });
    svg.querySelector('.flame').style.display = 'none';
    await h.word('loi_krathong', T.l0);
    hideWord();
    await h.say(T.l1);
    const tray = [['🪵', [0]], ['🍃', [1]], ['🌸', [2]], ['🕯️', [3, 4]]].map(([e, idx], i) => { const o = put(e, 14 + i * 0, 24 + i * 16, 8); o.idx = idx; return o; });
    while (tray.some((x) => !x.used)) {
      const t = await h.tap(tray.filter((x) => !x.used));
      t.used = true; t.classList.add('gone'); Snd.pop();
      t.idx.forEach((i) => { parts[i].style.opacity = '1'; });
    }
    await h.say(T.l2);
    await h.tap(k);
    svg.querySelector('.flame').style.display = ''; Snd.chime();
    await h.say(T.l3);
    await h.tap(k);
    k.classList.add('fly'); k.style.transition = 'left 6s linear, top 6s linear, width 6s linear'; move(k, 70, 78); k.style.width = '12%';
    await h.word('krathong', T.l4);
    await h.wait(2500);
    hideWord();
  }
};

// Phu Thai: kle opp dukken i festklær og vev et mønster i silke.
ACTS.phuthai = async () => {
  const h = helpers();
  clear('lilac');
  const state = { shirt: null, sin: null, shawl: null, silver: 0 };
  const doll = put('yai', 30, 52, 20);
  const draw = () => { doll.innerHTML = dollSVG(state); };
  draw();
  await h.word('phu_thai', T.p0);
  hideWord();
  await h.say(T.p1);
  const steps = [
    ['shirt', 'suea', T.pShirt, SHIRTS.map((c) => `<svg viewBox="0 0 40 40"><path d="M8 8 L32 8 L36 34 L4 34 Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="3"/></svg>`)],
    ['sin', 'pha_sin', T.pSin, SINS.map((c) => `<svg viewBox="0 0 40 40"><rect x="8" y="4" width="24" height="32" fill="${c[0]}"/>${[10, 18, 26].map((y, i) => `<rect x="8" y="${y}" width="24" height="3" fill="${c[1 + (i % 2)]}"/>`).join('')}</svg>`)],
    ['shawl', 'praewa', T.pShawl, SHAWLS.map((c) => (c ? `<svg viewBox="0 0 40 40"><path d="M6 6 L34 34 L28 38 L2 10 Z" fill="${c[0]}"/><path d="M12 16 l3 -3 l3 3 l-3 3 Z M20 24 l3 -3 l3 3 l-3 3 Z" fill="${c[1]}"/></svg>` : '<span>❌</span>'))],
    ['silver', 'ngoen', T.pSilver, ['<span>❌</span>', '<svg viewBox="0 0 40 40"><path d="M8 10 Q20 30 32 10" stroke="#c8d0d6" stroke-width="4" fill="none"/><circle cx="20" cy="22" r="4" fill="#c8d0d6"/></svg>']]
  ];
  for (const [key, wid, line, opts] of steps) {
    const tray = el('div', 'tray'); tray.style.left = '50%'; tray.style.right = '4%'; tray.style.top = '38%';
    const tiles = opts.map((svg, i) => { const t = el('button', 'tile', svg); t.dataset.i = i; tray.appendChild(t); return t; });
    world.appendChild(tray);
    await h.word(wid, line);
    const t = await h.tap(tiles, false);
    Snd.pop(); state[key] = +t.dataset.i; if (key === 'silver') state.silver = +t.dataset.i; draw();
    await h.wait(400);
    tray.remove(); hideWord();
  }
  Snd.good();
  await h.say(T.p2);
  // veve mønster: hvilken farge kommer nå?
  clear('lilac');
  const C = { r: '#c0392b', y: '#f2c14e', b: '#22306e', g: '#2a9d8f' };
  const diamond = (c) => `<svg viewBox="0 0 40 40"><path d="M20 2 L38 20 L20 38 L2 20 Z" fill="${c}"/><path d="M20 12 L28 20 L20 28 L12 20 Z" fill="#fff" opacity=".5"/></svg>`;
  const patterns = [['r', 'y', 'r', 'y', 'r'], ['r', 'r', 'b', 'r', 'r'], ['r', 'y', 'b', 'r', 'y']];
  const answers = ['y', 'b', 'b'];
  await h.say(T.p3);
  for (let p = 0; p < patterns.length; p++) {
    world.querySelectorAll('.obj,.tray').forEach((x) => x.remove());
    const row = patterns[p].map((c, i) => put('▢', 12 + i * 13, 34, 11));
    row.forEach((o, i) => { o.innerHTML = diamond(C[patterns[p][i]]); });
    const q = put('❓', 12 + 5 * 13, 34, 11);
    const tray = el('div', 'tray'); tray.style.left = '20%'; tray.style.right = '20%'; tray.style.top = '62%';
    const tiles = shuffle(['r', 'y', 'b']).map((c) => { const t = el('button', 'tile', diamond(C[c])); t.dataset.c = c; tray.appendChild(t); return t; });
    world.appendChild(tray);
    while (true) {
      const t = await h.tap(tiles, false);
      if (t.dataset.c === answers[p]) { Snd.good(); q.innerHTML = diamond(C[answers[p]]); await h.say(pick(PRAISE)); break; }
      Snd.soft(); t.disabled = true; await h.say(T.hmm);
    }
    await h.wait(400);
  }
  await h.word('pha_mai', T.p4);
  hideWord();
};

// Ordene mine: alle ordene barnet har lært. Trykk for å høre dem på thai.
ACTS.ord = async () => {
  const h = helpers();
  clear('paper');
  const box = el('div', 'words');
  for (const [id, w] of Object.entries(WORDS)) {
    const t = el('button', 'wtile' + (G.learned.has(id) ? '' : ' locked'), `<div class="pic">${picHTML(w.pic, 6)}</div><div class="th">${G.learned.has(id) ? w.th : '?'}</div><div class="no">${G.learned.has(id) ? cap(w.no) : ''}</div>`);
    t.onclick = () => { Snd.init(); if (G.learned.has(id)) Speech.say([wordSay(id), { th: id }]); };
    box.appendChild(t);
  }
  world.appendChild(box);
  await h.say(G.learned.size ? T.ordIntro : T.empty);
  return 'open';
};

// ---------- Skjermer ----------
const TITLES = { ris: 'Risåkeren', marked: 'Markedet', skikk: 'Hos Yai', fest: 'Høytider', phuthai: 'Phu Thai', ord: 'Ordene mine' };
function showMenu() {
  G.act = null; G.tok = null;
  Speech.stop(); rain(false); hideWord();
  $('#menu').classList.remove('hidden'); $('#play').classList.add('hidden'); document.body.classList.remove('playing');
  $('#jarCount').textContent = G.stars;
  $('#wordCount').textContent = `${G.learned.size} av ${Object.keys(WORDS).length}`;
  document.querySelectorAll('.act').forEach((b) => {
    let d = b.querySelector('.done'); if (!d) { d = el('span', 'done'); b.appendChild(d); }
    d.textContent = G.done[b.dataset.act] ? '⭐' : '';
  });
  $('#soundBtn').textContent = Snd.on ? '🔊' : '🔇';
}
async function startAct(act) {
  G.act = act; const tok = G.tok = {};
  $('#menu').classList.add('hidden'); $('#play').classList.remove('hidden'); document.body.classList.add('playing');
  $('#title').textContent = TITLES[act];
  layout();
  try {
    const r = await ACTS[act]();
    if (G.tok !== tok || r === 'open') return;
    G.done[act] = true; store.set('done', G.done);
    celebrate();
  } catch (e) { if (e !== STOP) throw e; }
}

// ---------- Feiring ----------
const party = $('#party');
let confetti = null;
async function celebrate() {
  G.stars++; store.set('stars', G.stars);
  party.classList.remove('hidden');
  $('#partyStars').textContent = '⭐ ' + G.stars;
  Snd.fanfare(); startConfetti();
  await Speech.say(T.star);
}
function startConfetti() {
  const c = $('#confetti'), g = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const cols = ['#c0392b', '#ffd23f', '#2a9d8f', '#22306e', '#ff6fa5', '#ff9f1c'];
  const ps = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height, vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr,
    r: (4 + Math.random() * 6) * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: pick(cols)
  }));
  const id = {}; confetti = id;
  const t0 = performance.now();
  (function loop(t) {
    if (confetti !== id) return;
    g.clearRect(0, 0, c.width, c.height);
    for (const p of ps) {
      p.x += p.vx; p.y += p.vy; p.a += p.va;
      if (p.y > c.height + 20 && t - t0 < 2500) { p.y = -20; p.x = Math.random() * c.width; }
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore();
    }
    if (t - t0 < 6000) requestAnimationFrame(loop); else g.clearRect(0, 0, c.width, c.height);
  })(t0);
}
function closeParty() { confetti = null; const c = $('#confetti'); c.getContext('2d').clearRect(0, 0, c.width, c.height); party.classList.add('hidden'); }

// ---------- Knapper ----------
document.addEventListener('pointerdown', () => Snd.init(), { capture: true });
document.querySelectorAll('.act').forEach((b) => b.addEventListener('click', () => { Snd.init(); Snd.pop(); startAct(b.dataset.act); }));
$('#homeBtn').addEventListener('click', () => { Snd.pop(); showMenu(); });
$('#repeatBtn').addEventListener('click', () => { Snd.init(); Speech.repeat(); });
$('#soundBtn').addEventListener('click', () => { Snd.init(); Snd.setOn(!Snd.on); showMenu(); });
$('#moreBtn').addEventListener('click', () => { Snd.pop(); closeParty(); startAct(G.act); });
$('#partyHome').addEventListener('click', () => { Snd.pop(); closeParty(); showMenu(); });
$('#heroYai').innerHTML = window.ART.yai;
let greeted = false;
$('#heroYai').addEventListener('click', () => {
  Snd.init();
  Speech.say(greeted ? [T.menuTap, { th: 'yai' }, T.helloAgain] : [T.hello, T.helloAgain]);
  if (greeted && !G.learned.has('yai')) { G.learned.add('yai'); store.set('learned', [...G.learned]); }
  greeted = true;
});
showMenu();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Til testene og verktøyene.
window.TH = { G, T, WORDS, SCEN, PRAISE, FRUITS, allPhrases, allThai, voiceKey, startAct, showMenu, Speech, Snd, closeParty, dollSVG };
})();
