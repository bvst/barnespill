'use strict';
// Skriveleken: et spill der barn på 4–6 år lærer å skrive.
// Barnet tegner over streker og bokstaver med fingeren, i riktig retning og rekkefølge:
// grønn prikk viser hvor man begynner, piler viser veien, og streken fylles med farge når man følger den.
// Lekene: streker (forøvelser), store bokstaver, små bokstaver, skriv ord, navnet mitt og en fri tavle.
// Alt spillet ber om blir lest opp. Ingen tidspress og ingen straff: hjelpen blir tydeligere når det er vanskelig,
// og svakere (prikker, så bare startpunktet) når barnet får det til.
(() => {
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const store = {
  get(k, d) { try { const v = localStorage.getItem('skriveleken-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('skriveleken-' + k, JSON.stringify(v)); } catch (e) { /* */ } }
};

// ---------- DATA START (leses også av tools/phrases.js) ----------
const ALPHA = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'Æ', 'Ø', 'Å'];
// «A som i ape». Bokstaver uten et godt norsk ord som barn kjenner, står uten.
const SOM = {
  A: ['ape', '🐒'], B: ['ball', '⚽'], D: ['due', '🕊️'], E: ['elefant', '🐘'], F: ['fisk', '🐟'], G: ['gris', '🐷'],
  H: ['hest', '🐴'], I: ['is', '🍦'], J: ['jordbær', '🍓'], K: ['katt', '🐱'], L: ['løve', '🦁'], M: ['mus', '🐭'],
  N: ['nese', '👃'], O: ['ost', '🧀'], P: ['pingvin', '🐧'], R: ['rev', '🦊'], S: ['sol', '☀️'], T: ['tog', '🚂'],
  U: ['ugle', '🦉'], V: ['vann', '💧'], W: ['wienerpølse', '🌭'], Ø: ['øre', '👂'], Å: ['åtte', '8️⃣']
};
// Ord å skrive, med bilde. Bare store bokstaver, som barn lærer først.
const WORDS = [
  ['IS', '🍦'], ['KU', '🐄'], ['BI', '🐝'],
  ['SOL', '☀️'], ['BIL', '🚗'], ['MUS', '🐭'], ['HUS', '🏠'], ['BÅT', '⛵'], ['TOG', '🚂'], ['EGG', '🥚'], ['OST', '🧀'],
  ['SKO', '👟'], ['BOK', '📖'], ['REV', '🦊'], ['SAU', '🐑'], ['AND', '🦆'], ['TRE', '🌳'], ['SNØ', '❄️'],
  ['KATT', '🐱'], ['HUND', '🐶'], ['FISK', '🐟'], ['BALL', '⚽'], ['LØVE', '🦁'], ['MÅNE', '🌙'], ['EPLE', '🍎'],
  ['GRIS', '🐷'], ['UGLE', '🦉'], ['HEST', '🐴'], ['KAKE', '🎂'],
  ['BJØRN', '🐻'], ['FROSK', '🐸'], ['BANAN', '🍌'], ['MAMMA', '👩'], ['PAPPA', '👨']
];
// Streker: et dyr som skal fram til noe. flip: emojien ser mot venstre og snus.
const PAIRS = [
  { a: '🐝', b: '🌷', say: 'Hjelp bien til blomsten!', flip: true },
  { a: '🚗', b: '🏠', say: 'Kjør bilen hjem!', flip: true },
  { a: '🐭', b: '🧀', say: 'Hjelp musa til osten!' },
  { a: '🐰', b: '🥕', say: 'Hjelp kaninen til gulrota!' },
  { a: '🐶', b: '🦴', say: 'Hjelp hunden til beinet!' },
  { a: '🐒', b: '🍌', say: 'Hjelp apen til bananen!', flip: true }
];
const T = {
  hello: 'Hei! Jeg er Blyanten. Trykk på en lek!',
  giggle: 'Hi hi! Det kiler!',
  start: 'Begynn ved den grønne prikken.',
  watch: 'Se hvordan jeg gjør det.',
  pick: 'Velg en bokstav!',
  nameAsk: 'Be en voksen skrive navnet ditt.',
  nameDone: 'Så fint! Du skrev navnet ditt!',
  board: 'Her kan du skrive og tegne hva du vil!',
  star: 'Hurra! Du fikk en stjerne!'
};
const PRAISE = ['Så fint!', 'Flott skrevet!', 'Supert!', 'Bra jobba!', 'Så flink du er!'];
const letterSay = (L) => L.toUpperCase();
const somSay = (L) => (SOM[L] ? L + ' som i ' + SOM[L][0] + '!' : null);
const askWord = (w) => 'Kan du skrive ' + w.toLowerCase() + '?';
const wroteWord = (w) => 'Du skrev ' + w.toLowerCase() + '!';
// Alt spillet kan si. tools/phrases.js lager taleklipp av denne lista.
function allPhrases() {
  const p = [...Object.values(T), ...PRAISE];
  for (const L of ALPHA) { p.push(letterSay(L)); if (somSay(L)) p.push(somSay(L)); }
  for (const [w] of WORDS) p.push(askWord(w), wroteWord(w));
  for (const x of PAIRS) p.push(x.say);
  return [...new Set(p)];
}
// ---------- DATA END ----------

// ---------- Bokstavene ----------
// Hver bokstav er en liste med streker (SVG-stier) i den rekkefølgen og retningen de skrives.
// Store bokstaver: toppen er y=0 og grunnlinja y=100. Små bokstaver: x-høyden er y=50, grunnlinja y=100
// og streken under linja går ned til y=136. w er bredden.
const DOT = (x, y) => `M${x} ${y} L${x} ${y + 0.5}`;
const O_UP = 'M41 0 C16 0 5 24 5 50 C5 76 16 100 41 100 C66 100 77 76 77 50 C77 24 66 0 41 0';
const A_UP = ['M40 0 L8 100', 'M40 0 L72 100', 'M20 64 L60 64'];
const A_LO = 'M58 64 C55 55 46 50 35 50 C20 50 10 62 10 75 C10 89 20 100 35 100 C49 100 58 89 58 75 C58 70 58 67 58 64';
const B_LO = 'M10 75 C10 60 21 50 36 50 C51 50 62 61 62 75 C62 89 51 100 36 100 C21 100 10 90 10 75';
const O_LO = 'M35 50 C20 50 10 62 10 75 C10 89 20 100 35 100 C50 100 60 89 60 75 C60 62 50 50 35 50';
const N_LO = 'M10 70 C12 58 21 50 33 50 C47 50 56 58 56 72 L56 100';
const UPPER = {
  A: { w: 80, s: A_UP },
  B: { w: 70, s: ['M10 0 L10 100', 'M10 0 L38 0 C64 0 64 48 38 48 L10 48', 'M10 48 L42 48 C70 48 70 100 42 100 L10 100'] },
  C: { w: 72, s: ['M66 18 C60 6 50 0 38 0 C16 0 6 26 6 50 C6 74 16 100 38 100 C50 100 60 94 66 82'] },
  D: { w: 76, s: ['M10 0 L10 100', 'M10 0 L30 0 C78 0 78 100 30 100 L10 100'] },
  E: { w: 64, s: ['M10 0 L10 100', 'M10 0 L56 0', 'M10 50 L48 50', 'M10 100 L56 100'] },
  F: { w: 62, s: ['M10 0 L10 100', 'M10 0 L56 0', 'M10 50 L48 50'] },
  G: { w: 78, s: ['M68 18 C62 6 50 0 40 0 C16 0 6 26 6 50 C6 76 18 100 40 100 C58 100 70 88 70 68 L70 56 L44 56'] },
  H: { w: 76, s: ['M10 0 L10 100', 'M66 0 L66 100', 'M10 50 L66 50'] },
  I: { w: 30, s: ['M15 0 L15 100'] },
  J: { w: 60, s: ['M48 0 L48 72 C48 92 38 100 26 100 C14 100 6 92 4 80'] },
  K: { w: 70, s: ['M10 0 L10 100', 'M62 0 L10 62', 'M28 44 L66 100'] },
  L: { w: 60, s: ['M10 0 L10 100 L56 100'] },
  M: { w: 88, s: ['M10 0 L10 100', 'M10 0 L44 70 L78 0 L78 100'] },
  N: { w: 76, s: ['M10 0 L10 100', 'M10 0 L66 100 L66 0'] },
  O: { w: 82, s: [O_UP] },
  P: { w: 68, s: ['M10 0 L10 100', 'M10 0 L38 0 C66 0 66 54 38 54 L10 54'] },
  Q: { w: 84, s: [O_UP, 'M48 70 L78 104'] },
  R: { w: 72, s: ['M10 0 L10 100', 'M10 0 L38 0 C66 0 66 52 38 52 L10 52', 'M36 52 L66 100'] },
  S: { w: 68, s: ['M60 16 C55 5 46 0 35 0 C18 0 9 10 9 25 C9 42 24 47 35 50 C50 54 62 61 62 76 C62 92 50 100 34 100 C20 100 9 94 4 82'] },
  T: { w: 72, s: ['M6 0 L66 0', 'M36 0 L36 100'] },
  U: { w: 76, s: ['M10 0 L10 64 C10 88 22 100 38 100 C54 100 66 88 66 64 L66 0'] },
  V: { w: 76, s: ['M6 0 L38 100 L70 0'] },
  W: { w: 100, s: ['M6 0 L28 100 L50 28 L72 100 L94 0'] },
  X: { w: 72, s: ['M8 0 L64 100', 'M64 0 L8 100'] },
  Y: { w: 72, s: ['M6 0 L36 50', 'M66 0 L36 50 L36 100'] },
  Z: { w: 70, s: ['M8 0 L62 0 L8 100 L64 100'] },
  Æ: { w: 104, s: ['M46 0 L6 100', 'M96 0 L46 0 L46 100 L96 100', 'M46 50 L90 50', 'M22 64 L46 64'] },
  Ø: { w: 82, s: [O_UP, 'M74 -6 L8 106'] },
  Å: { w: 80, s: [...A_UP, 'M40 -30 C33 -30 28 -25 28 -18 C28 -11 33 -6 40 -6 C47 -6 52 -11 52 -18 C52 -25 47 -30 40 -30'] }
};
const LOWER = {
  a: { w: 68, s: [A_LO, 'M58 50 L58 100'] },
  b: { w: 70, s: ['M10 0 L10 100', B_LO] },
  c: { w: 64, s: ['M57 60 C52 53 44 50 35 50 C20 50 10 62 10 75 C10 89 20 100 35 100 C45 100 53 96 58 89'] },
  d: { w: 68, s: [A_LO, 'M58 0 L58 100'] },
  e: { w: 66, s: ['M11 76 L58 76 C58 60 48 50 35 50 C20 50 10 62 10 75 C10 89 20 100 35 100 C46 100 53 96 58 89'] },
  f: { w: 48, s: ['M44 6 C40 2 35 0 30 0 C21 0 17 7 17 18 L17 100', 'M4 52 L38 52'] },
  g: { w: 68, s: [A_LO, 'M58 50 L58 116 C58 130 48 136 34 136 C24 136 16 132 11 125'] },
  h: { w: 66, s: ['M10 0 L10 100', N_LO] },
  i: { w: 28, s: ['M14 50 L14 100', DOT(14, 30)] },
  j: { w: 42, s: ['M30 50 L30 118 C30 131 23 136 14 136 C8 136 4 133 2 129', DOT(30, 30)] },
  k: { w: 62, s: ['M10 0 L10 100', 'M52 50 L10 80', 'M26 70 L56 100'] },
  l: { w: 28, s: ['M14 0 L14 100'] },
  m: { w: 90, s: ['M10 50 L10 100', 'M10 68 C12 56 18 50 28 50 C39 50 45 57 45 68 L45 100', 'M45 68 C47 56 53 50 63 50 C74 50 80 57 80 68 L80 100'] },
  n: { w: 66, s: ['M10 50 L10 100', N_LO] },
  o: { w: 70, s: [O_LO] },
  p: { w: 70, s: ['M10 50 L10 136', B_LO] },
  q: { w: 68, s: [A_LO, 'M58 50 L58 136'] },
  r: { w: 50, s: ['M10 50 L10 100', 'M10 72 C12 58 21 50 33 50 C39 50 43 52 47 55'] },
  s: { w: 60, s: ['M50 58 C46 52 40 50 31 50 C20 50 12 55 12 63 C12 72 21 74 31 76 C42 78 51 81 51 90 C51 97 43 100 31 100 C21 100 13 97 9 91'] },
  t: { w: 48, s: ['M20 16 L20 89 C20 96 24 100 31 100 C36 100 40 98 43 95', 'M4 50 L40 50'] },
  u: { w: 66, s: ['M10 50 L10 80 C10 92 19 100 32 100 C46 100 56 92 56 80 L56 50', 'M56 50 L56 100'] },
  v: { w: 64, s: ['M6 50 L32 100 L58 50'] },
  w: { w: 92, s: ['M5 50 L23 100 L46 60 L69 100 L87 50'] },
  x: { w: 60, s: ['M8 50 L52 100', 'M52 50 L8 100'] },
  y: { w: 64, s: ['M6 50 L32 100', 'M58 50 L18 136'] },
  z: { w: 60, s: ['M8 50 L52 50 L8 100 L54 100'] },
  æ: { w: 104, s: ['M52 64 C49 55 41 50 31 50 C18 50 9 62 9 75 C9 89 18 100 31 100 C43 100 52 89 52 75 C52 70 52 67 52 64', 'M52 50 L52 100', 'M52 76 L96 76 C96 60 87 50 74 50 C61 50 52 62 52 75 C52 89 61 100 74 100 C84 100 91 96 96 89'] },
  ø: { w: 70, s: [O_LO, 'M62 44 L8 106'] },
  å: { w: 68, s: [A_LO, 'M58 50 L58 100', 'M34 18 C28 18 24 22 24 28 C24 34 28 38 34 38 C40 38 44 34 44 28 C44 22 40 18 34 18'] }
};
const glyph = (L) => UPPER[L] || LOWER[L];

// Streker (forøvelser før bokstavene), i et felt som er 300 bredt og 120 høyt.
function spiral() {
  let d = '';
  for (let a = 0; a <= 720; a += 10) {
    const r = 52 - (a / 720) * 44, t = (a - 90) * Math.PI / 180;
    d += (a ? ' L' : 'M') + (150 - Math.cos(t + Math.PI) * r * 1.5).toFixed(1) + ' ' + (60 + Math.sin(t) * r).toFixed(1);
  }
  return d;
}
const SHAPES = {
  line: 'M30 60 L270 60',
  down: 'M30 25 L270 95',
  up: 'M30 95 L270 25',
  wave: 'M30 60 Q60 25 90 60 T150 60 T210 60 T270 60',
  hills: 'M30 95 Q60 15 90 95 Q120 15 150 95 Q180 15 210 95 Q240 15 270 95',
  curve: 'M30 90 C100 -10 200 130 270 30',
  zigzag: 'M30 95 L70 25 L110 95 L150 25 L190 95 L230 25 L270 95',
  cups: 'M30 25 Q60 105 90 25 Q120 105 150 25 Q180 105 210 25 Q240 105 270 25',
  bigwave: 'M30 60 Q60 0 90 60 T150 60 T210 60 T270 60',
  castle: 'M30 95 L30 30 L80 30 L80 95 L130 95 L130 30 L180 30 L180 95 L230 95 L230 30 L270 30',
  loops: 'M30 95 C70 95 85 20 65 20 C45 20 55 95 100 95 C140 95 155 20 135 20 C115 20 125 95 170 95 C210 95 225 20 205 20 C185 20 195 95 240 95 L270 95',
  spiral: spiral()
};
const SHAPE_LV = [['line', 'down', 'up'], ['wave', 'hills', 'curve', 'line'], ['zigzag', 'cups', 'bigwave', 'hills'], ['castle', 'loops', 'zigzag', 'cups'], ['spiral', 'loops', 'castle', 'zigzag']];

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
        au.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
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
  pop() { this.tone(520, 0, 0.12, 'sine', 0.25, 900); },
  tick(n) { this.tone(523 * Math.pow(2, ([0, 4, 7, 12, 16, 19][n % 6]) / 12), 0, 0.18, 'triangle', 0.2); },
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.08, 0.22, 'triangle', 0.2)); },
  soft() { this.tone(330, 0, 0.18, 'sine', 0.14, 260); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, i === 5 ? 0.6 : 0.2, 'triangle', 0.22)); },
  // Svak blyantlyd mens barnet skriver langs streken.
  scratch() {
    if (!this.ok()) return;
    const now = this.ctx.currentTime;
    if (this._s && now - this._s < 0.07) return;
    this._s = now;
    this.tone(900 + Math.random() * 500, 0, 0.05, 'triangle', 0.025);
  }
};

// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de er tatt i bruk.
// Ellers leses teksten opp av enhetens egen norske stemme (nb/no/nn), hvis den har en.
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js. Æ, Ø og Å får egne navn, så de ikke blir A og O.
const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.SL_VOICE || []), buf: {}, src: null,
  has(text) { return this.have.has(voiceKey(text)); },
  get(k) {
    if (!this.buf[k]) {
      this.buf[k] = fetch('voice/' + k + '.mp3')
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((ab) => new Promise((res, rej) => Snd.ctx.decodeAudioData(ab, res, rej)))
        .catch((e) => { delete this.buf[k]; throw e; });
    }
    return this.buf[k];
  },
  play(text, gen) {
    return this.get(voiceKey(text)).then((b) => new Promise((res) => {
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
  voice: null, gen: 0, last: null,
  find() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices() || [];
    this.voice = vs.find((v) => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null;
  },
  say(texts, remember) {
    if (typeof texts === 'string') texts = [texts];
    texts = texts.filter(Boolean);
    if (remember) this.last = texts;
    this.stop();
    const gen = this.gen;
    return (async () => {
      for (const t of texts) {
        if (gen !== this.gen) return;
        await this.one(t, gen);
      }
    })();
  },
  repeat() { if (this.last) this.say(this.last); },
  one(text, gen) {
    if (window.__said) window.__said.push(text);
    if (!Snd.on) return wait(250);
    if (Snd.ctx && Clips.has(text)) return Clips.play(text, gen).catch(() => this.tts(text, gen));
    return this.tts(text, gen);
  },
  tts(text, gen) {
    if (!window.speechSynthesis) return wait(300);
    if (!this.voice) this.find();
    if (!this.voice) return wait(300);
    return new Promise((res) => {
      if (gen !== this.gen) return res();
      let done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = this.voice; u.lang = this.voice.lang; u.rate = 0.9; u.pitch = 1.1;
        u.onend = fin; u.onerror = fin;
        speechSynthesis.speak(u);
      } catch (e) { fin(); }
      setTimeout(fin, 1200 + text.length * 110);
    });
  },
  stop() { this.gen++; Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};
if (window.speechSynthesis) { Speech.find(); try { speechSynthesis.addEventListener('voiceschanged', () => Speech.find()); } catch (e) { /* */ } }

// ---------- Blyanten ----------
function pencilSVG() {
  return `<svg viewBox="0 0 120 230" class="pencil-svg" aria-hidden="true">
  <g class="p-all">
    <ellipse class="p-arm p-arm-l" cx="20" cy="112" rx="11" ry="22" fill="#f4a51c"/>
    <ellipse class="p-arm p-arm-r" cx="100" cy="112" rx="11" ry="22" fill="#f4a51c"/>
    <rect x="30" y="6" width="60" height="34" rx="14" fill="#ff8fab"/>
    <rect x="27" y="34" width="66" height="20" rx="4" fill="#c9ccd6"/>
    <rect x="27" y="40" width="66" height="3" fill="#a9adbb"/><rect x="27" y="47" width="66" height="3" fill="#a9adbb"/>
    <rect x="27" y="52" width="66" height="110" rx="4" fill="#ffc93c"/>
    <rect x="49" y="52" width="22" height="110" fill="#ffd968"/>
    <path d="M27 160 L93 160 L60 224 Z" fill="#f6d7a7"/>
    <path d="M51 206 L69 206 L60 224 Z" fill="#2b2140"/>
    <circle cx="38" cy="116" r="8" fill="#ff7f9b" opacity=".8"/><circle cx="82" cy="116" r="8" fill="#ff7f9b" opacity=".8"/>
    <g class="p-eyes">
      <circle cx="46" cy="92" r="13" fill="#fff"/><circle cx="74" cy="92" r="13" fill="#fff"/>
      <circle class="p-pupil" cx="47" cy="94" r="6.5" fill="#2b2140"/><circle class="p-pupil" cx="75" cy="94" r="6.5" fill="#2b2140"/>
      <circle cx="50" cy="91" r="2.4" fill="#fff"/><circle cx="78" cy="91" r="2.4" fill="#fff"/>
    </g>
    <path class="p-smile" d="M46 118 Q60 134 74 118" stroke="#2b2140" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path class="p-hmm" d="M49 126 Q60 119 71 126" stroke="#2b2140" stroke-width="5" fill="none" stroke-linecap="round"/>
    <g class="p-open"><ellipse cx="60" cy="124" rx="13" ry="11" fill="#7a1f3d"/><ellipse cx="60" cy="130" rx="8" ry="4" fill="#ff6f91"/></g>
  </g>
</svg>`;
}
function makePencil(cls) {
  const m = el('div', 'pencil ' + (cls || ''), pencilSVG());
  m.mood = (mood, ms) => {
    m.classList.remove('happy', 'hmm', 'open', 'dance');
    if (mood) m.classList.add(mood);
    clearTimeout(m._t);
    if (mood && ms) m._t = setTimeout(() => m.classList.remove(mood), ms);
  };
  return m;
}

// ---------- Sporing: barnet tegner over streken ----------
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
const COLORS = ['#ff595e', '#ff8a2a', '#1982c4', '#38a83c', '#8a4fd1', '#ff4f9a'];
const STEP = 2;
// Hvor nær streken fingeren må være, i enheter (bokstavhøyden er 100). Minst 24 piksler uansett skjerm.
const TOL = [17, 15, 13, 12, 11];

class Tracer {
  // opt: { host, strokes, view: [x, y, w, h], lines: 'upper'|'lower'|null, lv, color, width, rider, goal, flip, onDone, onStroke, onMiss }
  constructor(opt) {
    this.o = opt;
    this.lv = opt.lv || 1;
    this.color = opt.color || pick(COLORS);
    const [vx, vy, vw, vh] = opt.view;
    const svg = this.svg = svgEl('svg', { viewBox: `${vx} ${vy} ${vw} ${vh}`, class: 'tracer lv' + this.lv, preserveAspectRatio: 'xMidYMid meet' });
    svg.style.setProperty('--ink', this.color);
    opt.host.appendChild(svg);
    const W = opt.width || 13;
    this.W = W;
    const g = (cls) => svgEl('g', { class: cls }, svg);
    const lines = g('lines'), guide = g('guide'), fill = g('fill');
    this.inkG = g('ink'); this.marks = g('marks'); this.demoG = g('demo'); this.riderG = g('riders');
    if (opt.lines) {
      const x0 = vx + 2, x1 = vx + vw - 2;
      const ys = opt.lines === 'upper' ? [[0, 'top'], [50, 'mid'], [100, 'base']] : [[0, 'top'], [50, 'mid'], [100, 'base'], [136, 'top']];
      for (const [y, c] of ys) svgEl('line', { x1: x0, x2: x1, y1: y, y2: y, class: 'ln ' + c }, lines);
    }
    this.S = opt.strokes.map((d) => {
      const p = svgEl('path', { d }, guide);
      const L = p.getTotalLength();
      const s = { d, len: L, gp: p };
      if (L < 3) {
        const q = p.getPointAtLength(0);
        p.remove();
        s.dot = true; s.pts = [{ x: q.x, y: q.y }];
        s.gp = svgEl('circle', { cx: q.x, cy: q.y, r: W * 0.55, class: 'dotg' }, guide);
        s.fp = svgEl('circle', { cx: q.x, cy: q.y, r: W * 0.55, class: 'dotf' }, fill);
      } else {
        const n = Math.max(2, Math.ceil(L / STEP));
        s.pts = [];
        for (let i = 0; i <= n; i++) { const q = p.getPointAtLength((L * i) / n); s.pts.push({ x: q.x, y: q.y }); }
        s.step = L / n;
        p.setAttribute('stroke-width', W);
        s.fp = svgEl('path', { d, 'stroke-width': W * 0.8, 'stroke-dasharray': `${L + 1} ${L + 1}`, 'stroke-dashoffset': L + 1 }, fill);
      }
      return s;
    });
    this.si = 0; this.p = 0; this.pid = null; this.tracing = false; this.finished = false;
    this.off = 0; this.moves = 0; this.misses = 0; this.demoGen = 0; this.lastMissSay = 0;
    if (opt.goal) {
      const e = this.S[this.S.length - 1].pts.slice(-1)[0];
      this.goal = svgEl('text', { x: e.x, y: e.y, class: 'goal' }, this.riderG);
      this.goal.textContent = opt.goal;
    }
    if (opt.rider) {
      this.rider = svgEl('text', { class: 'rider' }, this.riderG);
      this.rider.textContent = opt.rider;
      this.moveRider();
    }
    this.renderMarks();
    this.bind();
  }
  tol() {
    const m = this.svg.getScreenCTM();
    const pxPerUnit = m ? Math.hypot(m.a, m.b) : 3;
    return Math.max(TOL[this.lv - 1], 24 / pxPerUnit);
  }
  toSvg(e) {
    const m = this.ctm || this.svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const pt = this.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const q = pt.matrixTransform(m.inverse());
    return { x: q.x, y: q.y };
  }
  bind() {
    const svg = this.svg;
    svg.addEventListener('pointerdown', (e) => {
      if (this.pid != null) return;
      e.preventDefault();
      Snd.init();
      this.pid = e.pointerId;
      try { svg.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      this.ctm = svg.getScreenCTM();
      this.cancelDemo();
      this.down(this.toSvg(e));
    });
    svg.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.pid) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of (evs.length ? evs : [e])) this.move(this.toSvg(ev));
    });
    const up = (e) => { if (e.pointerId !== this.pid) return; this.pid = null; this.up(); };
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
  }
  // Fingeren treffer skjermen.
  down(P) {
    this.cancelDemo();
    this.inkStart(P);
    if (this.finished) return;
    const st = this.S[this.si], tol = this.tol();
    if (st.dot) {
      if (dist(P, st.pts[0]) <= tol * 1.5) this.finishStroke(); else this.miss();
      return;
    }
    // Man kan begynne ved startprikken, eller fortsette der man slapp.
    let ok = false;
    for (let j = 0; j <= this.p; j++) if (dist(P, st.pts[j]) <= tol * 1.4) { ok = true; break; }
    this.tracing = ok;
    this.last = P;
    if (ok) this.ink.classList.add('on'); else this.miss();
  }
  move(P) {
    this.inkAdd(P);
    if (!this.tracing || this.finished) return;
    const d = dist(this.last, P), n = Math.max(1, Math.ceil(d / 2));
    for (let i = 1; i <= n && this.tracing; i++) {
      this.advance({ x: this.last.x + ((P.x - this.last.x) * i) / n, y: this.last.y + ((P.y - this.last.y) * i) / n });
    }
    this.last = P;
  }
  advance(q) {
    const st = this.S[this.si], tol = this.tol(), N = st.pts.length;
    let best = -1, dmin = Infinity;
    const hi = Math.min(N - 1, this.p + 14);
    for (let j = Math.max(0, this.p - 4); j <= hi; j++) {
      const d = dist(q, st.pts[j]);
      if (d < dmin) dmin = d;
      if (j > this.p && d <= tol) best = j;
    }
    this.moves++;
    if (dmin > tol * 1.6) this.off++;
    if (best > this.p) {
      this.p = best;
      Snd.scratch();
      st.fp.setAttribute('stroke-dashoffset', Math.max(0, st.len + 1 - this.p * st.step));
      this.moveRider();
      if (this.p >= N - 1) this.finishStroke();
    }
  }
  up() {
    this.tracing = false;
    if (this.ink) { const k = this.ink; k.classList.add('fade'); setTimeout(() => k.remove(), 700); this.ink = null; }
  }
  miss() {
    this.misses++;
    Snd.soft();
    this.marks.classList.remove('nudge'); void this.marks.getBBox(); this.marks.classList.add('nudge');
    const now = Date.now();
    if (now - this.lastMissSay > 6000) { this.lastMissSay = now; Speech.say(T.start); }
    this.o.onMiss && this.o.onMiss();
  }
  finishStroke() {
    const st = this.S[this.si];
    st.done = true;
    if (st.dot) st.fp.classList.add('on'); else st.fp.setAttribute('stroke-dashoffset', 0);
    st.gp.classList.add('done');
    Snd.tick(this.si);
    this.si++; this.p = 0;
    if (this.si >= this.S.length) {
      this.finished = true; this.tracing = false;
      this.marks.innerHTML = '';
      this.svg.classList.add('finished');
      this.o.onDone && this.o.onDone({ off: this.off, moves: this.moves, misses: this.misses });
      return;
    }
    // Neste strek begynner der fingeren er? Da kan man fortsette uten å løfte den.
    const nx = this.S[this.si];
    this.tracing = !nx.dot && this.last && dist(this.last, nx.pts[0]) <= this.tol() * 1.3;
    this.renderMarks();
    this.o.onStroke && this.o.onStroke(this.si);
  }
  moveRider() {
    if (!this.rider) return;
    const st = this.S[Math.min(this.si, this.S.length - 1)];
    const q = this.finished ? st.pts[st.pts.length - 1] : st.pts[this.p];
    this.rider.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})${this.o.flip ? ' scale(-1 1)' : ''}`);
  }
  // Grønn startprikk (med nummer når bokstaven har flere streker) og piler som viser retningen.
  renderMarks() {
    const m = this.marks; m.innerHTML = '';
    this.S.forEach((s, i) => s.gp.classList.toggle('cur', i === this.si));
    if (this.finished) return;
    const st = this.S[this.si], r = this.W * 0.62;
    if (!st.dot && this.lv <= 3) {
      const every = this.lv <= 2 ? 30 : 1e9;
      for (let L = 18; L < st.len - 8; L += every) {
        const i = Math.round(L / st.step), a = st.pts[Math.max(0, i - 2)], b = st.pts[Math.min(st.pts.length - 1, i + 2)];
        const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, k = this.W / 13;
        svgEl('path', { d: 'M-4 -5 L3 0 L-4 5', class: 'arrow', transform: `translate(${st.pts[i].x} ${st.pts[i].y}) rotate(${ang}) scale(${k})` }, m);
      }
    }
    const s0 = st.pts[0];
    svgEl('circle', { cx: s0.x, cy: s0.y, r, class: 'start' }, m);
    if (this.S.length > 1) {
      const t = svgEl('text', { x: s0.x, y: s0.y, class: 'num', 'font-size': r * 1.3 }, m);
      t.textContent = this.si + 1;
    }
  }
  inkStart(P) {
    this.ink = svgEl('polyline', { points: `${P.x.toFixed(1)},${P.y.toFixed(1)}`, 'stroke-width': this.W * 0.42 }, this.inkG);
    this.inkLast = P;
  }
  inkAdd(P) {
    if (!this.ink || dist(P, this.inkLast) < 1.2) return;
    this.ink.setAttribute('points', this.ink.getAttribute('points') + ` ${P.x.toFixed(1)},${P.y.toFixed(1)}`);
    this.inkLast = P;
  }
  // Blyanten viser hvordan streken(e) skrives.
  async demo() {
    this.cancelDemo();
    const gen = this.demoGen;
    const g = this.demoG;
    g.classList.remove('fade');
    const tip = svgEl('g', { class: 'pen' });
    // En liten blyant med spissen i (0, 0), som peker ned mot venstre.
    const pen = svgEl('g', { transform: `rotate(-50) scale(${this.W / 13})` }, tip);
    svgEl('path', { d: 'M0 0 L10 -5 L10 5 Z', fill: '#f6d7a7' }, pen);
    svgEl('path', { d: 'M0 0 L4 -2 L4 2 Z', fill: '#2b2140' }, pen);
    svgEl('rect', { x: 10, y: -5, width: 30, height: 10, fill: '#ffc93c' }, pen);
    svgEl('rect', { x: 10, y: -1.5, width: 30, height: 3, fill: '#ffd968' }, pen);
    svgEl('rect', { x: 40, y: -5, width: 5, height: 10, fill: '#c9ccd6' }, pen);
    svgEl('rect', { x: 45, y: -5, width: 7, height: 10, rx: 3, fill: '#ff8fab' }, pen);
    for (let i = this.si; i < this.S.length; i++) {
      const st = this.S[i];
      if (gen !== this.demoGen) return;
      g.appendChild(tip);
      if (st.dot) {
        const q = st.pts[0];
        tip.setAttribute('transform', `translate(${q.x} ${q.y})`);
        svgEl('circle', { cx: q.x, cy: q.y, r: this.W * 0.5, class: 'dshow' }, g);
        await wait(500);
        continue;
      }
      const p = svgEl('path', { d: st.d, class: 'dline', 'stroke-width': this.W * 0.7, 'stroke-dasharray': `${st.len + 1} ${st.len + 1}`, 'stroke-dashoffset': st.len + 1 }, g);
      g.appendChild(tip);
      const dur = Math.max(600, st.len * 11), t0 = performance.now();
      await new Promise((res) => {
        const step = (t) => {
          if (gen !== this.demoGen) return res();
          const k = Math.min(1, (t - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const q = st.pts[Math.round(e * (st.pts.length - 1))];
          p.setAttribute('stroke-dashoffset', (st.len + 1) * (1 - e));
          tip.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})`);
          if (k < 1) requestAnimationFrame(step); else res();
        };
        requestAnimationFrame(step);
      });
      await wait(180);
    }
    if (gen !== this.demoGen) return;
    tip.remove();
    await wait(400);
    if (gen !== this.demoGen) return;
    g.classList.add('fade');
    setTimeout(() => { if (gen === this.demoGen) g.innerHTML = ''; }, 600);
  }
  cancelDemo() { this.demoGen++; this.demoG.innerHTML = ''; }
  // Til testene: følger streken(e) helt riktig.
  autoTrace() {
    while (!this.finished) {
      const st = this.S[this.si];
      if (st.dot) { this.down(st.pts[0]); this.up(); continue; }
      this.down(st.pts[this.p]);
      for (let i = this.p; i < st.pts.length && !this.finished && this.S[this.si] === st; i++) this.move(st.pts[i]);
      this.up();
    }
  }
}
// viewBox for en bokstav.
function letterView(L) {
  const g = glyph(L), upper = !!UPPER[L];
  return upper ? [-16, -38, g.w + 32, 150] : [-16, -8, g.w + 32, 152];
}

// ---------- Spillets tilstand ----------
const ACTS = ['streker', 'store', 'sma', 'ord', 'navn'];
const ROUNDS = { streker: 5, store: 5, sma: 5, ord: 3, navn: 1 };
const LVKEY = { streker: 'streker', store: 'store', sma: 'sma', ord: 'ord', navn: 'ord' };
const G = {
  act: null, done: 0, gen: 0, lock: false, tracer: null, li: 0,
  level: store.get('level', { streker: 1, store: 1, sma: 1, ord: 1 }),
  good: {}, poor: {},
  stars: store.get('stars', { streker: 0, store: 0, sma: 0, ord: 0, navn: 0 }),
  letters: store.get('letters', { store: [], sma: [] }),
  name: store.get('name', ''),
  recent: []
};
const stage = $('#stage'), bar = $('#answers');
let buddy = null;

function show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('hidden', s.id !== id); }
function stopAll() { Speech.stop(); G.gen++; if (G.tracer) G.tracer.cancelDemo(); G.tracer = null; }
function goMenu() { stopAll(); G.act = null; document.body.dataset.act = ''; show('menu'); renderMenu(); }
function renderMenu() {
  let total = 0;
  for (const a of ACTS) {
    total += G.stars[a] || 0;
    const b = document.querySelector('.act[data-act="' + a + '"] .stars');
    if (b) b.textContent = G.stars[a] ? '⭐ ' + G.stars[a] : '';
  }
  $('#jarCount').textContent = total;
  $('#soundBtn').textContent = Snd.on ? '🔊' : '🔇';
}
function openAct(a) {
  if (a === 'store' || a === 'sma') return openGrid(a);
  if (a === 'tavle') return openBoard();
  startAct(a);
}
function startAct(a) {
  stopAll();
  G.act = a; G.done = 0;
  show('play');
  document.body.dataset.act = a;
  $('#gridBtn').classList.toggle('hidden', a !== 'store' && a !== 'sma');
  $('#nameBtn').classList.toggle('hidden', a !== 'navn');
  renderProgress();
  nextRound();
}
function renderProgress() {
  const p = $('#progress'); p.innerHTML = '';
  const n = ROUNDS[G.act] || 0;
  if (n > 1) for (let i = 0; i < n; i++) p.appendChild(el('i', i < G.done ? 'on' : ''));
}
function nextRound() {
  G.gen++; G.lock = false; G.tracer = null;
  stage.innerHTML = ''; bar.innerHTML = '';
  stage.className = 'stage';
  buddy = makePencil('buddy');
  buddy.addEventListener('click', () => { buddy.mood('happy', 700); Speech.repeat(); });
  stage.appendChild(buddy);
  ROUND[G.act](G.level[LVKEY[G.act]], G.gen);
}
// Gir nivået for leken et dytt opp når barnet skriver nøyaktig, og ned når det er vanskelig.
function adapt(stats) {
  const k = LVKEY[G.act];
  const ratio = stats.moves ? stats.off / stats.moves : 0;
  if (ratio < 0.18 && stats.misses <= 1) {
    G.poor[k] = 0; G.good[k] = (G.good[k] || 0) + 1;
    if (G.good[k] >= 3 && G.level[k] < 5) { G.level[k]++; G.good[k] = 0; }
  } else if (ratio > 0.4 || stats.misses >= 4) {
    G.good[k] = 0; G.poor[k] = (G.poor[k] || 0) + 1;
    if (G.poor[k] >= 2 && G.level[k] > 1) { G.level[k]--; G.poor[k] = 0; }
  } else G.good[k] = 0;
  store.set('level', G.level);
}
async function roundDone(stats, say, gen, from) {
  G.lock = true;
  adapt(stats);
  Snd.good();
  if (buddy) buddy.mood('happy', 1600);
  G.done++;
  renderProgress();
  burst(from || stage);
  await Speech.say([...(say || []), pick(PRAISE)]);
  if (gen !== G.gen) return;
  await wait(600);
  if (gen !== G.gen) return;
  if (G.done >= ROUNDS[G.act]) celebrate(); else nextRound();
}
// Lager en sporing i et felt på scenen.
function addBoard(cls) {
  const b = el('div', 'board ' + (cls || ''));
  stage.appendChild(b);
  return b;
}
function helpBtn(fn) {
  $('#showBtn').onclick = () => { Snd.init(); fn(); };
}

// Skriver én bokstav. Svarer med statistikk når den er ferdig.
function writeLetter(host, L, lv, gen, demo) {
  return new Promise((res) => {
    const tr = new Tracer({
      host, strokes: glyph(L).s, view: letterView(L), lines: UPPER[L] ? 'upper' : 'lower', lv,
      onDone: (st) => res(st),
      onMiss: () => buddy && buddy.mood('hmm', 1200)
    });
    G.tracer = tr;
    helpBtn(() => { Speech.say(T.watch); tr.demo(); });
    if (demo) setTimeout(() => { if (gen === G.gen && G.tracer === tr) tr.demo(); }, 350);
  });
}
// Skriver et helt ord (eller navn) bokstav for bokstav, med ordet øverst.
async function writeWord(word, emoji, lv, gen, intro) {
  stage.classList.add('wordstage');
  const top = el('div', 'wordbar');
  if (emoji) top.appendChild(el('div', 'wpic', emoji));
  const letters = el('div', 'wletters');
  const spans = [...word].map((c) => letters.appendChild(el('span', '', c)));
  top.appendChild(letters);
  stage.appendChild(top);
  const host = addBoard('letter');
  const tot = { off: 0, moves: 0, misses: 0 };
  await Speech.say(intro, true);
  for (let i = 0; i < spans.length; i++) {
    if (gen !== G.gen) return null;
    spans.forEach((s, j) => s.classList.toggle('cur', j === i));
    host.innerHTML = '';
    const L = word[i];
    Speech.say(letterSay(L));
    const st = await writeLetter(host, L, lv, gen, lv <= 2);
    if (gen !== G.gen) return null;
    spans[i].classList.remove('cur'); spans[i].classList.add('ok');
    for (const k in tot) tot[k] += st[k];
    await wait(i < spans.length - 1 ? 450 : 200);
  }
  return tot;
}

const ROUND = {
  // 1) Streker: hjelp dyret fram ved å følge streken.
  streker(lv, gen) {
    let k;
    do { k = pick(SHAPE_LV[lv - 1]); } while (G.recent[0] === k && SHAPE_LV[lv - 1].length > 1);
    G.recent.unshift(k);
    const pair = pick(PAIRS);
    const host = addBoard('wide');
    const tr = new Tracer({
      host, strokes: [SHAPES[k]], view: [0, 0, 300, 120], lv, width: 18, rider: pair.a, goal: pair.b, flip: pair.flip,
      onDone: (st) => { if (gen === G.gen) roundDone(st, [], gen, tr.goal); },
      onMiss: () => buddy && buddy.mood('hmm', 1200)
    });
    G.tracer = tr;
    helpBtn(() => { Speech.say(pair.say, true); tr.demo(); });
    Speech.say(pair.say, true);
  },
  // 2) og 3) Bokstaver: én bokstav om gangen, i alfabetisk rekkefølge fra den barnet valgte.
  store(lv, gen) { letterRound('store', lv, gen); },
  sma(lv, gen) { letterRound('sma', lv, gen); },
  // 4) Skriv ord: et bilde og et ord som skal skrives.
  async ord(lv, gen) {
    const len = [[2, 3], [3, 3], [3, 4], [4, 4], [4, 5]][lv - 1];
    let pool = WORDS.filter(([w]) => w.length >= len[0] && w.length <= len[1] && !G.recent.includes(w));
    if (!pool.length) pool = WORDS.filter(([w]) => w.length >= len[0] && w.length <= len[1]);
    const [w, e] = pick(pool);
    G.recent.unshift(w); G.recent.length = Math.min(G.recent.length, 8);
    const st = await writeWord(w, e, lv, gen, [askWord(w)]);
    if (st && gen === G.gen) roundDone(st, [wroteWord(w)], gen, stage.querySelector('.wpic'));
  },
  // 5) Navnet mitt: en voksen skriver navnet, barnet skriver det etter.
  async navn(lv, gen) {
    const name = (G.name || '').toUpperCase().split('').filter((c) => UPPER[c]).join('');
    if (!name) return askName(gen);
    const st = await writeWord(name, null, lv, gen, []);
    if (!st || gen !== G.gen) return;
    G.lock = true;
    adapt(st);
    Snd.good();
    buddy.mood('happy', 1600);
    G.done++;
    burst(stage.querySelector('.wletters'));
    await Speech.say(T.nameDone);
    if (gen !== G.gen) return;
    celebrate();
  }
};
function letterRound(kase, lv, gen) {
  const L = kase === 'store' ? ALPHA[G.li] : ALPHA[G.li].toLowerCase();
  stage.classList.add('letterstage');
  const host = addBoard('letter');
  const card = el('div', 'reward hidden');
  stage.appendChild(card);
  Speech.say(letterSay(L), true);
  writeLetter(host, L, lv, gen, lv <= 3).then((st) => {
    if (gen !== G.gen) return;
    const done = G.letters[kase];
    if (!done.includes(L.toUpperCase())) { done.push(L.toUpperCase()); store.set('letters', G.letters); }
    const U = L.toUpperCase();
    if (SOM[U]) {
      card.innerHTML = `<div class="rpic">${SOM[U][1]}</div><div class="rword"><b>${kase === 'store' ? U : L}</b>${(kase === 'store' ? SOM[U][0].toUpperCase() : SOM[U][0]).slice(1)}</div>`;
      card.classList.remove('hidden');
    }
    G.li = (G.li + 1) % ALPHA.length;
    roundDone(st, [somSay(U) || letterSay(U)], gen, SOM[U] ? card : host);
  });
}

// ---------- Bokstavoversikt ----------
function openGrid(kase) {
  stopAll();
  G.act = kase;
  document.body.dataset.act = kase;
  show('grid');
  const g = $('#letterGrid'); g.innerHTML = '';
  $('#gridTitle').textContent = kase === 'store' ? 'ABC' : 'abc';
  ALPHA.forEach((U, i) => {
    const L = kase === 'store' ? U : U.toLowerCase();
    const b = el('button', 'lbtn' + (G.letters[kase].includes(U) ? ' done' : ''), '<b>' + L + '</b>');
    b.setAttribute('aria-label', L);
    b.addEventListener('click', () => { Snd.init(); Snd.pop(); G.li = i; startAct(kase); });
    g.appendChild(b);
  });
  Speech.say(T.pick, true);
}

// ---------- Navn ----------
function askName(gen) {
  stage.classList.add('namestage');
  const f = el('form', 'nameform', `<div class="nlabel">✏️ 👦 👧</div><input id="nameIn" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Navn"><button class="ans ok" type="submit" aria-label="OK">✔</button>`);
  stage.appendChild(f);
  const inp = f.querySelector('input');
  inp.value = G.name || '';
  inp.addEventListener('input', () => { inp.value = inp.value.toUpperCase().replace(/[^A-ZÆØÅ]/g, ''); });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = inp.value.toUpperCase().replace(/[^A-ZÆØÅ]/g, '');
    if (!v) { inp.focus(); return; }
    inp.blur();
    G.name = v; store.set('name', v);
    Snd.pop();
    nextRound();
  });
  Speech.say(T.nameAsk, true);
  helpBtn(() => Speech.say(T.nameAsk));
  setTimeout(() => { if (gen === G.gen) inp.focus(); }, 300);
}
$('#nameBtn').addEventListener('click', () => { if (G.act !== 'navn') return; Snd.pop(); stopAll(); G.name = ''; nextRound(); });

// ---------- Tavla: fri skriving og tegning ----------
const Board = {
  color: '#ffffff', ctx: null, cv: null, pts: new Map(),
  init() {
    const cv = this.cv = $('#chalk');
    this.ctx = cv.getContext('2d');
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); Snd.init();
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* */ }
      const p = this.at(e); this.pts.set(e.pointerId, p); this.dot(p);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.pts.has(e.pointerId)) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of (evs.length ? evs : [e])) {
        const p = this.at(ev), q = this.pts.get(e.pointerId);
        this.line(q, p); this.pts.set(e.pointerId, p);
      }
    });
    const end = (e) => this.pts.delete(e.pointerId);
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    document.querySelectorAll('.chalkc').forEach((b) => b.addEventListener('click', () => {
      Snd.pop(); this.color = b.dataset.c;
      document.querySelectorAll('.chalkc').forEach((x) => x.classList.toggle('sel', x === b));
    }));
    $('#wipeBtn').addEventListener('click', () => { Snd.init(); Snd.soft(); this.wipe(); });
    window.addEventListener('resize', () => { if (!$('#tavle').classList.contains('hidden')) this.size(true); });
  },
  size(keep) {
    const cv = this.cv, r = cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (cv.width === W && cv.height === H) return;
    let old = null;
    if (keep && cv.width) { old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.getContext('2d').drawImage(cv, 0, 0); }
    cv.width = W; cv.height = H;
    if (old) this.ctx.drawImage(old, 0, 0);
  },
  at(e) { const r = this.cv.getBoundingClientRect(), k = this.cv.width / r.width; return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k }; },
  w() { return Math.max(6, this.cv.width / 110); },
  style() {
    const g = this.ctx;
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (this.color === 'erase') { g.globalCompositeOperation = 'destination-out'; g.lineWidth = this.w() * 4; }
    else { g.globalCompositeOperation = 'source-over'; g.strokeStyle = g.fillStyle = this.color; g.lineWidth = this.w(); }
  },
  dot(p) { this.style(); const g = this.ctx; g.beginPath(); g.arc(p.x, p.y, g.lineWidth / 2, 0, Math.PI * 2); g.fill(); if (this.color === 'erase') g.globalCompositeOperation = 'source-over'; },
  line(a, b) { this.style(); const g = this.ctx; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.globalCompositeOperation = 'source-over'; },
  wipe() { this.ctx.clearRect(0, 0, this.cv.width, this.cv.height); }
};
function openBoard() {
  stopAll();
  G.act = 'tavle';
  document.body.dataset.act = 'tavle';
  show('tavle');
  Board.size(true);
  Speech.say(T.board, true);
}

// Små stjerner som spretter ut.
function burst(from) {
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const s = el('div', 'spark', pick(['⭐', '✨', '💫']));
    s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + r.height / 2 + 'px';
    document.body.appendChild(s);
    const ang = (i / 12) * Math.PI * 2, d = 80 + Math.random() * 70;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      s.style.transform = `translate(${Math.cos(ang) * d}px, ${Math.sin(ang) * d}px) scale(.4)`; s.style.opacity = '0';
    }));
    setTimeout(() => s.remove(), 900);
  }
}

// ---------- Feiring ----------
const party = $('#party');
let confetti = null;
async function celebrate() {
  const a = G.act;
  G.stars[a] = (G.stars[a] || 0) + 1;
  store.set('stars', G.stars);
  party.classList.remove('hidden');
  party.querySelector('.pencil').mood('dance');
  $('#partyStars').textContent = '⭐ ' + Object.values(G.stars).reduce((x, y) => x + y, 0);
  Snd.fanfare();
  startConfetti();
  await Speech.say(T.star);
}
function startConfetti() {
  const c = $('#confetti'), g = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const ps = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height, vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr,
    r: (4 + Math.random() * 6) * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: pick(COLORS)
  }));
  const id = {};
  confetti = id;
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
document.querySelectorAll('.act').forEach((b) => b.addEventListener('click', () => { Snd.init(); Snd.pop(); openAct(b.dataset.act); }));
document.querySelectorAll('.homeBtn').forEach((b) => b.addEventListener('click', () => { Snd.pop(); goMenu(); }));
$('#gridBtn').addEventListener('click', () => { Snd.pop(); openGrid(G.act); });
$('#soundBtn').addEventListener('click', () => { Snd.init(); Snd.setOn(!Snd.on); renderMenu(); });
$('#moreBtn').addEventListener('click', () => { Snd.pop(); closeParty(); startAct(G.act); });
$('#partyHome').addEventListener('click', () => { Snd.pop(); closeParty(); goMenu(); });
const menuPencil = makePencil('hello');
$('#menuPencil').appendChild(menuPencil);
let greeted = false;
menuPencil.addEventListener('click', () => {
  Snd.init();
  menuPencil.mood('happy', 1200);
  Speech.say(greeted ? T.giggle : T.hello);
  greeted = true;
});
party.querySelector('.party-pen').appendChild(makePencil('dancer'));
// Øynene følger fingeren.
document.addEventListener('pointermove', (e) => {
  document.querySelectorAll('.pencil').forEach((m) => {
    const r = m.getBoundingClientRect();
    if (!r.width) return;
    const dx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / 300));
    const dy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.4)) / 300));
    m.style.setProperty('--px', (dx * 4).toFixed(1) + 'px'); m.style.setProperty('--py', (dy * 4).toFixed(1) + 'px');
  });
});
Board.init();
renderMenu();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// Til testene og verktøyene.
window.SL = { G, UPPER, LOWER, ALPHA, WORDS, SHAPES, T, allPhrases, voiceKey, startAct, openGrid, openBoard, goMenu, nextRound, Speech, Snd, makePencil, closeParty, Tracer, letterView };
})();
