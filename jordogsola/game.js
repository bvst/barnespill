'use strict';
// Jorda og sola: et spill for barn på 4–6 år om dag og natt og om årstidene, sett fra Norge.
//  • Dag og natt: jorda snurrer foran sola. Der sola lyser er det dag, på den andre siden natt.
//    Et «vindu» viser hvordan det ser ut hjemme i Norge: morgen, dag, kveld og natt.
//  • Årstidene: jorda går rundt sola på ett år. Fordi jorda står på skrå, heller Norge mot sola
//    om sommeren (høy sol, lange dager) og bort fra sola om vinteren (lav sol, korte dager).
//    I Nord-Norge gir det midnattssol om sommeren og mørketid om vinteren.
//  • Lek og svar: små oppgaver med stjerner.
// Sola, jorda og tidene regnes ut ordentlig (jordaksen heller 23,4°), så det barnet ser stemmer.
(() => {
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const store = {
  get(k, d) { try { const v = localStorage.getItem('jordogsola-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('jordogsola-' + k, JSON.stringify(v)); } catch (e) { /* */ } }
};

// ---------- DATA START (leses også av tools/phrases.js) ----------
const T = {
  hello: 'Hei! Jeg er sola. Trykk på en lek!',
  sunTap: 'Hi hi! Jeg lyser og varmer.',
  dayIntro: 'Jorda er en stor ball som snurrer rundt. Sola lyser på den ene siden. Dra i jorda for å snurre den!',
  yearIntro: 'Jorda reiser rundt sola. En hel runde tar ett år. Dra jorda rundt sola!',
  tilt: 'Se pinnen gjennom jorda. Jorda står litt på skrå.',
  morningLight: 'Morgen! Norge snur seg mot sola, og sola står opp.',
  morningDark: 'Morgen! Men det er fortsatt mørkt. Om vinteren står sola opp sent.',
  dayLight: 'Dag! Nå lyser sola på Norge.',
  dayDark: 'Om vinteren er dagene korte. Sola har allerede gått ned.',
  polarNight: 'Mørketid! Om vinteren kommer ikke sola opp i Nord-Norge.',
  eveningLight: 'Kveld! Sola er på vei ned.',
  eveningSummer: 'Kveld! Om sommeren er det lyst lenge om kvelden.',
  eveningDark: 'Kveld! Nå er det mørkt ute. Snart er det leggetid.',
  night: 'Natt! Norge har snudd seg bort fra sola. Nå sover vi.',
  midnightSun: 'Midnattssol! Om sommeren går ikke sola ned i Nord-Norge.',
  lightNight: 'Natt! Men det er lyst ute. Om sommeren er nettene lyse.',
  sunrise: 'Sola står opp!',
  sunset: 'Sola går ned!',
  winter: 'Vinter! Nå heller Norge bort fra sola. Sola står lavt, og dagene er korte og kalde.',
  spring: 'Vår! Dagene blir lengre, og det blir varmere.',
  summer: 'Sommer! Nå heller Norge mot sola. Sola står høyt, og dagene er lange og varme.',
  autumn: 'Høst! Dagene blir kortere, og det blir kaldere.',
  south: 'Nå bor du i Sør-Norge.',
  north: 'Nå bor du i Nord-Norge.',
  jul: 'God jul!',
  mai: 'Hurra for syttende mai!',
  qDayNight: 'Er det dag eller natt i Norge?',
  qMakeNight: 'Snurr jorda så det blir natt i Norge!',
  qMakeDay: 'Snurr jorda så det blir dag i Norge!',
  qSeason: 'Hvilken årstid er det?',
  qMakeSummer: 'Flytt jorda så det blir sommer i Norge!',
  qMakeWinter: 'Flytt jorda så det blir vinter i Norge!',
  aDay: 'Norge er på den lyse siden. Da er det dag.',
  aNight: 'Norge er på den mørke siden. Da er det natt.',
  hintDayNight: 'Se på flagget. Er Norge på den lyse eller den mørke siden?',
  hintNight: 'Snurr til flagget er på den mørke siden.',
  hintDay: 'Snurr til flagget er på den lyse siden.',
  hintSummer: 'Om sommeren heller Norge mot sola.',
  hintWinter: 'Om vinteren heller Norge bort fra sola.',
  nowNight: 'Nå er det natt i Norge.',
  nowDay: 'Nå er det dag i Norge.',
  nowSummer: 'Nå er det sommer i Norge.',
  nowWinter: 'Nå er det vinter i Norge.',
  isWinter: 'Det er vinter. Se snøen!',
  isSpring: 'Det er vår. Se blomstene!',
  isSummer: 'Det er sommer. Se hvor grønt det er!',
  isAutumn: 'Det er høst. Se de gule bladene!',
  again: 'Prøv igjen!',
  lookAgain: 'Se på bildet en gang til.',
  star: 'Hurra! Du fikk en stjerne!',
  // Thailand
  thai: 'Nå er du i Thailand, langt borte fra Norge.',
  thDayLen: 'I Thailand er dagen og natten nesten like lange hele året.',
  thYear: 'Thailand ligger nær midten av jorda. Der står sola høyt hele året. Dagene er nesten like lange, og det er varmt hele året.',
  thMorning: 'Morgen! Thailand snur seg mot sola, og sola står opp.',
  thMorningDark: 'Morgen! Snart står sola opp.',
  thDay: 'Dag! Nå lyser sola på Thailand. Sola står høyt på himmelen.',
  thEveningDark: 'Kveld! Nå er det mørkt ute. I Thailand går sola ned tidlig, hele året.',
  thNight: 'Natt! Thailand har snudd seg bort fra sola. Nå sover vi.',
  thCool: 'Kjølig tid! Det er vinter i Norge. Men i Thailand står sola like høyt som om sommeren i Norge. Derfor er det varmt.',
  thHot: 'Varm tid! Nå står sola nesten rett over hodet. Det er den varmeste tida i Thailand.',
  thRain: 'Regntid! Det regner mye i Thailand nå. Men det er fortsatt varmt.'
};
// Korte ord når barnet har hørt forklaringen før.
const SHORT = {
  morningLight: 'Morgen!', morningDark: 'Morgen!', dayLight: 'Dag!', dayDark: 'Dag!', polarNight: 'Mørketid!',
  eveningLight: 'Kveld!', eveningSummer: 'Kveld!', eveningDark: 'Kveld!', night: 'Natt!', midnightSun: 'Midnattssol!', lightNight: 'Natt!',
  winter: 'Vinter!', spring: 'Vår!', summer: 'Sommer!', autumn: 'Høst!',
  thMorning: 'Morgen!', thMorningDark: 'Morgen!', thDay: 'Dag!', thEveningDark: 'Kveld!', thNight: 'Natt!',
  thCool: 'Kjølig tid!', thHot: 'Varm tid!', thRain: 'Regntid!'
};
const PRAISE = ['Riktig!', 'Så flink du er!', 'Supert!', 'Bra jobba!', 'Ja!'];
function allPhrases() {
  return [...new Set([...Object.values(T), ...Object.values(SHORT), ...PRAISE])];
}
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
        au.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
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
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.08, 0.22, 'triangle', 0.2)); },
  soft() { this.tone(330, 0, 0.18, 'sine', 0.18, 260); this.tone(262, 0.16, 0.25, 'sine', 0.15, 220); },
  rise() { [392, 494, 587, 784].forEach((f, i) => this.tone(f, i * 0.1, 0.3, 'sine', 0.12)); },
  fall() { [784, 587, 494, 392].forEach((f, i) => this.tone(f, i * 0.1, 0.3, 'sine', 0.1)); },
  chime() { this.tone(1047, 0, 0.5, 'sine', 0.1); this.tone(1568, 0.05, 0.6, 'sine', 0.06); },
  fanfare() { [523, 659, 784, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.13, i === 5 ? 0.6 : 0.2, 'triangle', 0.22)); }
};

// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de er tatt i bruk.
// Ellers leses teksten opp av enhetens egen norske stemme (nb/no/nn), hvis den har en.
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js.
const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.JS_VOICE || []), buf: {}, src: null,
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
  voice: null, gen: 0, last: null, busy: false,
  find() {
    if (!window.speechSynthesis) return;
    const vs = speechSynthesis.getVoices() || [];
    this.voice = vs.find((v) => /^(nb|no|nn)([-_]|$)/i.test(v.lang)) || null;
  },
  say(texts, remember) {
    if (typeof texts === 'string') texts = [texts];
    if (remember) this.last = texts;
    this.stop();
    const gen = this.gen;
    this.busy = true;
    return (async () => {
      for (const t of texts) {
        if (gen !== this.gen) return;
        await this.one(t, gen);
      }
      if (gen === this.gen) this.busy = false;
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
  stop() { this.gen++; this.busy = false; Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};
if (window.speechSynthesis) { Speech.find(); try { speechSynthesis.addEventListener('voiceschanged', () => Speech.find()); } catch (e) { /* */ } }

// ---------- Astronomi ----------
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const EPS = 23.44 * RAD; // jordaksens helning
const PLACES = {
  sor: { lat: 59.91 * RAD, lon: 10.75 * RAD },   // Oslo
  nord: { lat: 69.65 * RAD, lon: 18.96 * RAD },  // Tromsø
  thai: { lat: 13.75 * RAD, lon: 100.5 * RAD }   // Bangkok
};
const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
const MSTART = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
const SEASON = {
  vinter: { day: 355, icon: '❄️', name: 'Vinter', say: 'winter', is: 'isWinter', col: '#9fd3ff' },
  var: { day: 110, icon: '🌸', name: 'Vår', say: 'spring', is: 'isSpring', col: '#9be37a' },
  sommer: { day: 172, icon: '☀️', name: 'Sommer', say: 'summer', is: 'isSummer', col: '#ffd23f' },
  host: { day: 293, icon: '🍂', name: 'Høst', say: 'autumn', is: 'isAutumn', col: '#ff9a4a' }
};
// Thailand har tre årstider: kjølig tid (november–februar), varm tid (mars–mai) og regntid (juni–oktober).
const TSEASON = {
  kjolig: { day: 15, icon: '🍃', name: 'Kjølig tid', say: 'thCool', col: '#8fe3c8' },
  varm: { day: 105, icon: '🔥', name: 'Varm tid', say: 'thHot', col: '#ff8a3d' },
  regn: { day: 228, icon: '🌧️', name: 'Regntid', say: 'thRain', col: '#6fa8ff' }
};
const JUL = 357, MAI17 = 136; // 24. desember og 17. mai (dag i året, 0 = 1. januar)
const wrapDay = (d) => ((d % 365) + 365) % 365;
const monthOf = (d) => { d = wrapDay(d); let m = 11; while (m > 0 && MSTART[m] > d) m--; return m; };
const seasonOf = (d) => { const m = monthOf(d); return m === 11 || m < 2 ? 'vinter' : m < 5 ? 'var' : m < 8 ? 'sommer' : 'host'; };
const thSeasonOf = (d) => { const m = monthOf(d); return m >= 10 || m < 2 ? 'kjolig' : m < 5 ? 'varm' : 'regn'; };
// Årstidene der barnet er: de norske eller de thailandske.
const seasonsAt = (place) => (place === 'thai' ? { list: TSEASON, of: thSeasonOf } : { list: SEASON, of: seasonOf });
const theta = (d) => TAU * (d - 172) / 365; // 0 ved sommersolverv
const decl = (d) => Math.asin(Math.sin(EPS) * Math.cos(theta(d)));
// Snø på bakken (Nord-Norge har snø lenger).
const snowy = (d, place) => { if (place === 'thai') return false; const m = monthOf(d); return place === 'nord' ? (m >= 10 || m <= 3) : (m === 11 || m <= 1); };

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
function withBasis(g) {
  g.e1 = norm([g.s[0] - dot(g.s, g.n) * g.n[0], g.s[1] - dot(g.s, g.n) * g.n[1], g.s[2] - dot(g.s, g.n) * g.n[2]]);
  g.e2 = cross(g.n, g.e1);
  g.key = [g.s, g.n, g.r, g.u, g.v].map((v) => v.map((x) => x.toFixed(4)).join(',')).join('|');
  return g;
}
// «Dag og natt»: sola til høyre. Vi ser jorda litt ovenfra, så Norge synes hele døgnet.
// Aksen heller mot sola om sommeren og bort fra sola om vinteren (riktig deklinasjon).
const VIEW_UP = 40 * RAD;
function dayGeom(d) {
  const sx = Math.sin(EPS) * Math.cos(theta(d));
  const s = [1, 0, 0], n = [sx, Math.sqrt(1 - sx * sx), 0];
  return withBasis({ s, n, r: [1, 0, 0], u: [0, Math.cos(VIEW_UP), -Math.sin(VIEW_UP)], v: [0, Math.sin(VIEW_UP), Math.cos(VIEW_UP)] });
}
// «Årstidene»: X til høyre, Y innover, Z opp. Jorda går mot klokka sett ovenfra. Aksen peker alltid samme vei.
function orbitPhi(d) { return Math.PI + theta(d); }
function orbitGeom(d, alpha) {
  const ph = orbitPhi(d);
  return withBasis({ s: [-Math.cos(ph), -Math.sin(ph), 0], n: [Math.sin(EPS), 0, Math.cos(EPS)],
    r: [1, 0, 0], u: [0, Math.sin(alpha), Math.cos(alpha)], v: [0, -Math.cos(alpha), Math.sin(alpha)] });
}
// Hvor stedet er (W, retning ut fra jorda), og hvordan sola står der: høyde (el), retning (az, 0 = sør, + = vest) og klokka.
function local(g, place, rot) {
  const p = PLACES[place], a = p.lon + rot, cl = Math.cos(p.lat), sl = Math.sin(p.lat);
  const W = [0, 1, 2].map((i) => cl * (Math.cos(a) * g.e1[i] + Math.sin(a) * g.e2[i]) + sl * g.n[i]);
  const E = norm(cross(g.n, W)), N = cross(W, E);
  const el = Math.asin(clamp(dot(g.s, W), -1, 1));
  const az = Math.atan2(-dot(g.s, E), -dot(g.s, N));
  const H = Math.atan2(Math.sin(a), Math.cos(a));
  const hour = ((12 + H * 12 / Math.PI) % 24 + 24) % 24;
  return { W, el, az, hour };
}
const rotForHour = (place, hour) => (hour - 12) * Math.PI / 12 - PLACES[place].lon;
// Lyse timer i døgnet (24 verdier) for en dag og et sted.
function lightHours(d, place) {
  const lat = PLACES[place].lat, dc = decl(d);
  return Array.from({ length: 24 }, (_, h) => {
    const H = (h + 0.5 - 12) * Math.PI / 12;
    return Math.sin(lat) * Math.sin(dc) + Math.cos(lat) * Math.cos(dc) * Math.cos(H) > Math.sin(-0.833 * RAD);
  });
}
// Sola midt på dagen. I Thailand står den om sommeren litt i nord, så vi bruker avstanden fra «rett over hodet».
const noonEl = (d, place) => Math.PI / 2 - Math.abs(PLACES[place].lat - decl(d));

// ---------- Jordkloden ----------
// Kartet (img/kart.png) har fargekoder: svart hav, grønt land, hvitt is, rødt Norge.
const Globe = {
  TW: 0, TH: 0, cls: null, col: null, colKey: '', slots: {},
  load() {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      this.TW = c.width; this.TH = c.height; this.cls = new Uint8Array(c.width * c.height);
      for (let i = 0; i < this.cls.length; i++) {
        const r = d[i * 4], gr = d[i * 4 + 1], b = d[i * 4 + 2];
        this.cls[i] = r > 127 && gr > 127 && b > 127 ? 2 : r > 127 ? 3 : gr > 127 ? 1 : 0;
      }
      this.colKey = '';
    };
    img.src = 'img/kart.png';
  },
  colorize(snow) {
    const key = snow ? 'snow' : 'green';
    if (!this.cls || this.colKey === key) return;
    this.colKey = key;
    const { TW, TH } = this, col = this.col = new Uint8ClampedArray(TW * TH * 4);
    for (let y = 0; y < TH; y++) {
      const lat = 90 - (y + 0.5) / TH * 180, al = Math.abs(lat);
      for (let x = 0; x < TW; x++) {
        const i = y * TW + x, c = this.cls[i];
        let rgb;
        if (c === 0) rgb = lat > 80 || (snow && lat > 74) ? [220, 236, 252] : [34 + al * 0.3, 104 + al * 0.4, 200];
        else if (c === 2) rgb = [242, 248, 255];
        else if (c === 3) rgb = [232, 74, 62];
        else if (snow && lat > 52) rgb = [236, 242, 250];
        else { const k = smooth(10, 70, al); rgb = [lerp(56, 92, k), lerp(168, 150, k), lerp(70, 92, k)]; }
        col.set([rgb[0], rgb[1], rgb[2], 255], i * 4);
      }
    }
  },
  // Forhåndsregner for hvert bildepunkt: breddegrad, vinkel fra middagslinja og lys.
  prep(N, g) {
    const R = N / 2, idx = [], row = [], lon = [], k = [], na = [], warm = [], al = [];
    for (let py = 0; py < N; py++) {
      for (let px = 0; px < N; px++) {
        const x = (px + 0.5 - R) / R, y = (R - py - 0.5) / R, rr = x * x + y * y;
        if (rr > 1.03) continue;
        const z = Math.sqrt(Math.max(0, 1 - rr));
        const w = [0, 1, 2].map((i) => x * g.r[i] + y * g.u[i] + z * g.v[i]);
        const L = dot(w, g.s);
        const lat = Math.asin(clamp(dot(w, g.n), -1, 1));
        idx.push(py * N + px);
        row.push(clamp(Math.floor((0.5 - lat / Math.PI) * this.TH), 0, this.TH - 1));
        lon.push(Math.atan2(dot(w, g.e2), dot(w, g.e1)));
        const dd = smooth(-0.1, 0.1, L), limb = 0.72 + 0.28 * z;
        k.push((0.17 + (0.88 + 0.2 * Math.max(L, 0) - 0.17) * dd) * limb);
        na.push(1 - dd);
        warm.push(Math.max(0, 1 - Math.abs(L) / 0.12) * 0.9);
        al.push(clamp((1 - Math.sqrt(rr)) * R * 1.2 + 0.5, 0, 1) * 255);
      }
    }
    return { N, key: g.key, idx: Int32Array.from(idx), row: Int16Array.from(row), lon: Float32Array.from(lon), k: Float32Array.from(k), na: Float32Array.from(na), warm: Float32Array.from(warm), al: Uint8Array.from(al) };
  },
  draw(slot, ctx, cx, cy, R, g, rot, dpr) {
    // Glød rundt jorda
    const glow = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.12);
    glow.addColorStop(0, 'rgba(120,190,255,.45)'); glow.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, R * 1.12, 0, TAU); ctx.fill();
    if (!this.cls) { ctx.fillStyle = '#2a6fd1'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill(); return; }
    const N = clamp(Math.round(R * 2 * dpr), 16, 560);
    let S = this.slots[slot];
    if (!S || S.N !== N) {
      const cv = document.createElement('canvas'); cv.width = cv.height = N;
      const c2 = cv.getContext('2d');
      S = this.slots[slot] = { N, cv, c2, img: c2.createImageData(N, N), P: null };
    }
    if (!S.P || S.P.key !== g.key || S.P.N !== N) S.P = this.prep(N, g);
    const P = S.P, out = S.img.data, col = this.col, TW = this.TW;
    const n = P.idx.length, it = TW / TAU;
    for (let j = 0; j < n; j++) {
      let u = (P.lon[j] - rot) * it + TW / 2;
      u = ((u % TW) + TW) % TW | 0;
      const t = (P.row[j] * TW + u) * 4, o = P.idx[j] * 4, k = P.k[j], na = P.na[j], wm = P.warm[j];
      out[o] = col[t] * k + 6 * na + 70 * wm;
      out[o + 1] = col[t + 1] * k + 12 * na + 26 * wm;
      out[o + 2] = col[t + 2] * k + 40 * na;
      out[o + 3] = P.al[j];
    }
    S.c2.putImageData(S.img, 0, 0);
    ctx.drawImage(S.cv, cx - R, cy - R, R * 2, R * 2);
  }
};
Globe.load();

// ---------- Tegning ----------
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: r.width, h: r.height, dpr };
}
const STARS = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), r: 0.4 + Math.random() * 1.3, p: Math.random() * TAU }));
function drawSpace(ctx, w, h, t) {
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0b1230'); bg.addColorStop(1, '#1b2454');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  for (const s of STARS) {
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.3 + s.p);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// Sola med ansikt.
function drawSun(ctx, x, y, r, t, mood) {
  const glow = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2);
  glow.addColorStop(0, 'rgba(255,214,90,.65)'); glow.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, r * 2, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.25);
  ctx.fillStyle = '#ffb627';
  for (let i = 0; i < 12; i++) {
    ctx.rotate(TAU / 12);
    ctx.beginPath(); ctx.moveTo(r * 0.92, -r * 0.16); ctx.lineTo(r * (1.38 + 0.06 * Math.sin(t * 3 + i)), 0); ctx.lineTo(r * 0.92, r * 0.16); ctx.fill();
  }
  ctx.restore();
  const body = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  body.addColorStop(0, '#fff3a6'); body.addColorStop(0.6, '#ffd23f'); body.addColorStop(1, '#ffa62b');
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  // ansikt
  const blink = (t % 4.2) < 0.13 ? 0.15 : 1;
  ctx.fillStyle = '#5a3200';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + sx * r * 0.32, y - r * 0.12, r * 0.09, r * 0.13 * blink, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,120,90,.55)';
  for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(x + sx * r * 0.52, y + r * 0.16, r * 0.13, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#5a3200'; ctx.lineWidth = Math.max(2, r * 0.07); ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood === 'o') ctx.arc(x, y + r * 0.3, r * 0.12, 0, TAU);
  else ctx.arc(x, y + r * 0.12, r * 0.32, 0.18 * Math.PI, 0.82 * Math.PI);
  ctx.stroke();
}
// Norsk (eller thailandsk) flagg på en stang (der stedet er på jorda).
function drawFlag(ctx, x, y, s, alpha, thai) {
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2, s * 0.08); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - s * 1.5); ctx.stroke();
  const fw = s * 1.1, fh = s * 0.8, fx = x, fy = y - s * 1.5;
  if (thai) { // rødt, hvitt, blått (dobbelt så bredt), hvitt, rødt
    [['#a51931', 0, 1], ['#f4f5f8', 1, 1], ['#2d2a4a', 2, 2], ['#f4f5f8', 4, 1], ['#a51931', 5, 1]].forEach(([c, a, n]) => { ctx.fillStyle = c; ctx.fillRect(fx, fy + fh * a / 6, fw, fh * n / 6 + 0.5); });
  } else {
    ctx.fillStyle = '#ba0c2f'; ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = '#fff'; ctx.fillRect(fx + fw * 0.27, fy, fw * 0.18, fh); ctx.fillRect(fx, fy + fh * 0.38, fw, fh * 0.24);
    ctx.fillStyle = '#00205b'; ctx.fillRect(fx + fw * 0.31, fy, fw * 0.1, fh); ctx.fillRect(fx, fy + fh * 0.44, fw, fh * 0.12);
  }
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, Math.max(3, s * 0.16), 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2b2140'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function project(g, vec, cx, cy, R) { return { x: cx + dot(vec, g.r) * R, y: cy - dot(vec, g.u) * R, z: dot(vec, g.v) }; }
// Jorda med flagget for stedet. Svarer med hvor flagget er.
function drawEarth(slot, ctx, cx, cy, R, g, rot, place, dpr, axis) {
  if (axis) {
    const a = project(g, g.n, 0, 0, 1);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(2, R * 0.06); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(cx - a.x * R * 1.4, cy - a.y * R * 1.4); ctx.lineTo(cx + a.x * R * 1.4, cy + a.y * R * 1.4); ctx.stroke();
  }
  Globe.draw(slot, ctx, cx, cy, R, g, rot, dpr);
  if (axis) {
    const a = project(g, g.n, 0, 0, 1);
    if (a.z > -0.2) {
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.moveTo(cx + a.x * R, cy + a.y * R); ctx.lineTo(cx + a.x * R * 1.4, cy + a.y * R * 1.4); ctx.stroke();
    }
  }
  const L = local(g, place, rot), p = project(g, L.W, cx, cy, R);
  const vis = smooth(-0.05, 0.12, p.z);
  if (vis > 0) drawFlag(ctx, p.x, p.y, Math.max(10, R * 0.16), vis, place === 'thai');
  return { L, p, vis };
}
// Lysstråler fra sola mot jorda.
function drawBeams(ctx, sx, sy, sr, ex, ey, er) {
  ctx.save();
  const grad = ctx.createLinearGradient(sx, 0, ex, 0);
  grad.addColorStop(0, 'rgba(255,214,90,.28)'); grad.addColorStop(1, 'rgba(255,214,90,.06)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(sx - sr * 0.5, sy - sr * 0.8); ctx.lineTo(ex, ey - er); ctx.lineTo(ex, ey + er); ctx.lineTo(sx - sr * 0.5, sy + sr * 0.8); ctx.fill();
  ctx.restore();
}

// ---------- Vinduet: hjemme i Norge ----------
const SKY = [ // høyde (grader): farge øverst og nederst
  [-14, [10, 18, 54], [22, 34, 82]],
  [-6, [24, 36, 100], [120, 80, 140]],
  [-1, [70, 90, 170], [255, 150, 100]],
  [4, [90, 150, 230], [255, 200, 140]],
  [12, [74, 168, 255], [190, 230, 255]],
  [60, [52, 150, 255], [205, 238, 255]]
];
function skyAt(elD) {
  for (let i = 1; i < SKY.length; i++) {
    if (elD <= SKY[i][0] || i === SKY.length - 1) {
      const a = SKY[i - 1], b = SKY[i], t = clamp((elD - a[0]) / (b[0] - a[0]), 0, 1);
      const mix = (c1, c2) => `rgb(${c1.map((v, j) => Math.round(lerp(v, c2[j], t))).join(',')})`;
      return [mix(a[1], b[1]), mix(a[2], b[2])];
    }
  }
}
const FALL = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), p: Math.random() * TAU }));
// p: { el, az, hour, d, place, t, noKid }
function drawScene(ctx, W, H, p) {
  if (p.place === 'thai') return drawThai(ctx, W, H, p);
  const elD = p.el / RAD, season = seasonOf(p.d), snow = snowy(p.d, p.place);
  const hy = H * 0.6;
  const night = smooth(-2, -10, elD), day = smooth(-3, 8, elD);
  const [top, bot] = skyAt(elD);
  const sky = ctx.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, top); sky.addColorStop(1, bot);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  drawStarsMoon(ctx, W, H, hy, night, p.t); // stjerner og måne
  // sola
  if (elD > -5) {
    drawSkySun(ctx, W * (0.5 + p.az / Math.PI * 0.5), sunY(elD, H, hy), H, elD);
  }
  // fjell
  const peaks = [[0, 0.95], [0.12, 0.62], [0.25, 0.85], [0.4, 0.5], [0.55, 0.8], [0.7, 0.55], [0.85, 0.78], [1, 0.62]];
  ctx.fillStyle = '#5f78a8';
  ctx.beginPath(); ctx.moveTo(0, hy + 2);
  peaks.forEach(([x, y]) => ctx.lineTo(x * W, hy - (1 - y) * hy * 0.75 * (0.6 + 0.4 * (x * 7 % 1))));
  ctx.lineTo(W, hy + 2); ctx.fill();
  ctx.fillStyle = '#f4f8ff';
  peaks.forEach(([x, y]) => {
    const h = (1 - y) * hy * 0.75 * (0.6 + 0.4 * (x * 7 % 1));
    if (h < hy * 0.2) return;
    const cs = snow ? 0.55 : 0.28;
    ctx.beginPath(); ctx.moveTo(x * W, hy - h); ctx.lineTo(x * W - h * cs * 0.7, hy - h + h * cs); ctx.lineTo(x * W + h * cs * 0.7, hy - h + h * cs); ctx.fill();
  });
  // bakke
  const gcol = snow ? ['#f2f7ff', '#dfeaf7'] : season === 'var' ? ['#a8e07a', '#86cc5c'] : season === 'sommer' ? ['#5cc35c', '#43a947'] : ['#c9a046', '#a8822f'];
  const gr = ctx.createLinearGradient(0, hy, 0, H);
  gr.addColorStop(0, gcol[0]); gr.addColorStop(1, gcol[1]);
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(0, hy + H * 0.04);
  ctx.quadraticCurveTo(W * 0.3, hy - H * 0.04, W * 0.6, hy + H * 0.02); ctx.quadraticCurveTo(W * 0.85, hy + H * 0.06, W, hy);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  // blomster om våren og sommeren
  if (!snow && (season === 'var' || season === 'sommer')) {
    for (let i = 0; i < 14; i++) {
      const fx = ((i * 0.137 + 0.05) % 1) * W, fy = hy + H * 0.1 + ((i * 0.31) % 1) * H * 0.28;
      ctx.fillStyle = ['#ff6fa5', '#fff', '#ffd23f', '#b48cff'][i % 4];
      ctx.beginPath(); ctx.arc(fx, fy, H * 0.012, 0, TAU); ctx.fill();
    }
  }
  drawTree(ctx, W * 0.17, H * 0.9, H, season, snow, p.t);
  const asleep = p.hour >= 21 || p.hour < 7;
  drawHouse(ctx, W * 0.6, H * 0.88, W, H, snow, asleep, p);
  const kidOut = !p.noKid && !asleep && p.hour >= 8 && p.hour < 20;
  if (kidOut) drawKid(ctx, W * 0.38, H * 0.93, H, season, snow, p.t);
  if (p.d > MAI17 - 3 && p.d < MAI17 + 3) drawFlag(ctx, W * 0.9, H * 0.86, H * 0.12, 1);
  // mørke over landskapet
  const dark = 0.62 * night + 0.25 * (1 - day) * (1 - night);
  if (dark > 0.01) { ctx.fillStyle = `rgba(6,10,40,${dark})`; ctx.fillRect(0, hy - hy * 0.75, W, H); }
  // lys i vinduene (over mørket)
  const lit = smooth(0.15, 0.5, dark);
  if (lit > 0 && !asleep) {
    ctx.fillStyle = `rgba(255,214,90,${lit})`;
    houseWindows(W * 0.6, H * 0.88, W).forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
  }
  if (asleep) {
    ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(H * 0.06)}px system-ui, sans-serif`;
    const [x, y] = houseWindows(W * 0.6, H * 0.88, W)[0];
    ['z', 'Z', 'z'].forEach((z, i) => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(p.t * 2 - i); ctx.fillText(z, x + i * H * 0.04, y - i * H * 0.05 - (p.t * 6 % 6)); });
    ctx.globalAlpha = 1;
  }
  // snø og blader som faller, fugler om våren
  if (season === 'vinter' || (snow && season !== 'sommer') || season === 'host') {
    const leaf = !snow && season === 'host';
    FALL.forEach((f, i) => {
      if (leaf && i > 14) return;
      const y = ((f.y + p.t * 0.06 * f.s) % 1) * H, x = (f.x * W + Math.sin(p.t + f.p) * W * 0.03 + W) % W;
      ctx.fillStyle = leaf ? ['#e8792b', '#f2b134', '#c4471e'][i % 3] : 'rgba(255,255,255,.9)';
      ctx.beginPath();
      if (leaf) ctx.ellipse(x, y, H * 0.018, H * 0.01, p.t + f.p, 0, TAU); else ctx.arc(x, y, H * 0.008 * f.s, 0, TAU);
      ctx.fill();
    });
  }
  if (season === 'var' && day > 0.5) {
    ctx.strokeStyle = '#2b2140'; ctx.lineWidth = Math.max(1.5, H * 0.008);
    for (let i = 0; i < 3; i++) {
      const bx = ((p.t * 0.05 + i * 0.27) % 1.2 - 0.1) * W, by = H * (0.18 + i * 0.07), s = H * 0.025, fl = Math.sin(p.t * 8 + i) * s * 0.5;
      ctx.beginPath(); ctx.moveTo(bx - s, by - fl); ctx.quadraticCurveTo(bx - s * 0.4, by - s * 0.5, bx, by); ctx.quadraticCurveTo(bx + s * 0.4, by - s * 0.5, bx + s, by - fl); ctx.stroke();
    }
  }
  drawClock(ctx, W - H * 0.12, H * 0.12, H * 0.085, p.hour);
}
// Sola på himmelen. Samme skala for Norge og Thailand, så barnet kan se hvor mye høyere sola står i Thailand.
const sunY = (elD, H, hy) => hy - clamp(elD / 75, -0.2, 1.1) * (hy - H * 0.1);
function drawSkySun(ctx, sx, sy, H, elD) {
  const sr = H * 0.075;
  const gl = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3);
  gl.addColorStop(0, 'rgba(255,230,120,.8)'); gl.addColorStop(1, 'rgba(255,200,80,0)');
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(sx, sy, sr * 3, 0, TAU); ctx.fill();
  ctx.fillStyle = elD < 4 ? '#ffb347' : '#ffe14d'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, TAU); ctx.fill();
}
function drawStarsMoon(ctx, W, H, hy, night, t) {
  if (night <= 0) return;
  ctx.fillStyle = '#fff';
  STARS.slice(0, 50).forEach((s) => { ctx.globalAlpha = night * (0.5 + 0.4 * Math.sin(t * 1.5 + s.p)); ctx.beginPath(); ctx.arc(s.x * W, s.y * hy * 0.9, s.r * W / 400, 0, TAU); ctx.fill(); });
  ctx.globalAlpha = night;
  const mx = W * 0.16, my = H * 0.16, mr = H * 0.06;
  ctx.save(); ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.clip();
  ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, TAU); ctx.arc(mx + mr * 0.45, my - mr * 0.2, mr * 0.85, 0, TAU, true); ctx.fill('evenodd');
  ctx.restore();
  ctx.globalAlpha = 1;
}
// Vinduet i Thailand: palmer, et hus på påler, et gyllent tempel. Aldri snø.
// Varm tid: tørt og gulgrønt. Regntid: regn og frodig grønt. Kjølig tid: grønt og blomster.
function drawThai(ctx, W, H, p) {
  const elD = p.el / RAD, season = thSeasonOf(p.d), hy = H * 0.6;
  const night = smooth(-2, -10, elD), day = smooth(-3, 8, elD);
  const rain = season === 'regn';
  const [top, bot] = skyAt(elD);
  const sky = ctx.createLinearGradient(0, 0, 0, hy);
  sky.addColorStop(0, top); sky.addColorStop(1, bot);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  drawStarsMoon(ctx, W, H, hy, night, p.t);
  // Sola: øst til venstre, vest til høyre. Midt på dagen står den høyt midt på himmelen
  // (om sommeren litt i nord, så vi bruker bare øst–vest her).
  if (elD > -5) drawSkySun(ctx, W * (0.5 + Math.sin(p.az) * 0.42), sunY(elD, H, hy), H, elD);
  // regnskyer
  if (rain) {
    ctx.fillStyle = `rgba(${day > 0.5 ? '235,240,250' : '120,130,160'},.92)`;
    [[0.25, 0.14], [0.68, 0.1]].forEach(([cx, cy], i) => {
      const x = ((cx + p.t * 0.01 * (i ? -1 : 1)) % 1.2 + 1.2) % 1.2 - 0.1;
      [[0, 0, 0.07], [0.07, -0.03, 0.08], [0.14, 0, 0.065], [0.07, 0.025, 0.07]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc((x + dx) * W, (cy + dy) * H, r * H, 0, TAU); ctx.fill(); });
    });
  }
  // grønne åser og et gyllent tempel
  ctx.fillStyle = season === 'varm' ? '#8fa36a' : '#4f9a62';
  ctx.beginPath(); ctx.moveTo(0, hy + 2);
  ctx.quadraticCurveTo(W * 0.15, hy - H * 0.22, W * 0.32, hy - H * 0.06);
  ctx.quadraticCurveTo(W * 0.5, hy - H * 0.2, W * 0.72, hy - H * 0.05);
  ctx.quadraticCurveTo(W * 0.88, hy - H * 0.18, W, hy - H * 0.08);
  ctx.lineTo(W, hy + 2); ctx.fill();
  drawStupa(ctx, W * 0.86, hy + H * 0.01, H * 0.2);
  // bakke
  const gcol = season === 'varm' ? ['#d8c66a', '#c2a84a'] : rain ? ['#4fbf5a', '#3aa547'] : ['#8fd46a', '#73bd52'];
  const gr = ctx.createLinearGradient(0, hy, 0, H);
  gr.addColorStop(0, gcol[0]); gr.addColorStop(1, gcol[1]);
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(0, hy + H * 0.04);
  ctx.quadraticCurveTo(W * 0.3, hy - H * 0.04, W * 0.6, hy + H * 0.02); ctx.quadraticCurveTo(W * 0.85, hy + H * 0.06, W, hy);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  if (rain) { // vannpytter
    ctx.fillStyle = 'rgba(120,180,255,.7)';
    [[0.27, 0.95, 0.07], [0.8, 0.93, 0.06]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x * W, y * H, r * W, r * H * 0.3, 0, 0, TAU); ctx.fill(); });
  }
  if (season !== 'varm') { // blomster
    for (let i = 0; i < 12; i++) {
      const fx = ((i * 0.137 + 0.05) % 1) * W, fy = hy + H * 0.1 + ((i * 0.31) % 1) * H * 0.28;
      ctx.fillStyle = ['#ff6fa5', '#fff', '#c77dff', '#ffd23f'][i % 4];
      ctx.beginPath(); ctx.arc(fx, fy, H * 0.012, 0, TAU); ctx.fill();
    }
  }
  drawPalm(ctx, W * 0.14, H * 0.92, H, p.t);
  const asleep = p.hour >= 21 || p.hour < 7;
  drawStiltHouse(ctx, W * 0.6, H * 0.9, W, asleep);
  const kidOut = !p.noKid && !asleep && p.hour >= 8 && p.hour < 20;
  if (kidOut) drawKid(ctx, W * 0.36, H * 0.95, H, rain ? 'host' : 'sommer', false, p.t);
  const dark = 0.62 * night + 0.25 * (1 - day) * (1 - night);
  if (dark > 0.01) { ctx.fillStyle = `rgba(6,10,40,${dark})`; ctx.fillRect(0, hy - hy * 0.75, W, H); }
  const lit = smooth(0.15, 0.5, dark);
  const wins = stiltWindows(W * 0.6, H * 0.9, W);
  if (lit > 0 && !asleep) { ctx.fillStyle = `rgba(255,214,90,${lit})`; wins.forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h)); }
  if (asleep) {
    ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(H * 0.06)}px system-ui, sans-serif`;
    const [x, y] = wins[0];
    ['z', 'Z', 'z'].forEach((z, i) => { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(p.t * 2 - i); ctx.fillText(z, x + i * H * 0.04, y - i * H * 0.05 - (p.t * 6 % 6)); });
    ctx.globalAlpha = 1;
  }
  if (rain) {
    ctx.strokeStyle = 'rgba(190,220,255,.8)'; ctx.lineWidth = Math.max(1, H * 0.006); ctx.lineCap = 'round';
    FALL.forEach((f) => {
      const y = ((f.y + p.t * 0.5 * f.s) % 1) * H, x = (f.x * W + y * 0.15) % W;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - H * 0.012, y + H * 0.05); ctx.stroke();
    });
  }
  drawClock(ctx, W - H * 0.12, H * 0.12, H * 0.085, p.hour);
}
function drawStupa(ctx, x, y, s) {
  ctx.fillStyle = '#f2c230';
  ctx.fillRect(x - s * 0.32, y - s * 0.16, s * 0.64, s * 0.16);
  ctx.fillRect(x - s * 0.24, y - s * 0.28, s * 0.48, s * 0.12);
  ctx.beginPath(); ctx.arc(x, y - s * 0.28, s * 0.2, Math.PI, 0); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - s * 0.07, y - s * 0.46); ctx.lineTo(x, y - s * 1.05); ctx.lineTo(x + s * 0.07, y - s * 0.46); ctx.fill();
  ctx.fillStyle = '#d99a1e';
  for (let i = 1; i < 5; i++) ctx.fillRect(x - s * 0.06, y - s * (0.5 + i * 0.1), s * 0.12, s * 0.02);
}
function drawPalm(ctx, x, y, H, t) {
  const s = H * 0.5, sway = Math.sin(t * 1.2) * s * 0.02;
  ctx.strokeStyle = '#9a6b3c'; ctx.lineWidth = s * 0.06; ctx.lineCap = 'round';
  const tx = x + s * 0.12 + sway, ty = y - s * 0.95;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - s * 0.05, y - s * 0.5, tx, ty); ctx.stroke();
  ctx.strokeStyle = '#2f9c4a'; ctx.lineWidth = s * 0.05;
  [[-0.42, 0.12], [-0.3, -0.12], [0.02, -0.2], [0.3, -0.1], [0.42, 0.14]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo(tx + dx * s * 0.5, ty + dy * s - s * 0.12, tx + dx * s + sway, ty + dy * s + s * 0.1); ctx.stroke();
  });
  ctx.fillStyle = '#7a5230';
  [[-0.03, 0.03], [0.03, 0.04], [0, 0.07]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(tx + dx * s, ty + dy * s, s * 0.035, 0, TAU); ctx.fill(); });
}
function stiltWindows(x, y, W) {
  const w = W * 0.24, h = w * 0.45, b = y - w * 0.22;
  return [[x - w * 0.34, b - h * 0.7, w * 0.16, h * 0.34], [x + w * 0.18, b - h * 0.7, w * 0.16, h * 0.34]];
}
// Hus av tre på påler, med bratt tak.
function drawStiltHouse(ctx, x, y, W, asleep) {
  const w = W * 0.24, h = w * 0.45, b = y - w * 0.22;
  ctx.fillStyle = '#6b4424';
  for (const k of [-0.42, -0.14, 0.14, 0.42]) ctx.fillRect(x + k * w - w * 0.025, b, w * 0.05, y - b);
  // trapp opp til døra
  ctx.strokeStyle = '#6b4424'; ctx.lineWidth = Math.max(1.5, w * 0.025); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + w * 0.08, b); ctx.lineTo(x + w * 0.3, y); ctx.moveTo(x - w * 0.06, b); ctx.lineTo(x + w * 0.16, y); ctx.stroke();
  for (let i = 1; i < 4; i++) { const k = i / 4; ctx.beginPath(); ctx.moveTo(x - w * 0.06 + k * w * 0.22, b + k * (y - b)); ctx.lineTo(x + w * 0.08 + k * w * 0.22, b + k * (y - b)); ctx.stroke(); }
  ctx.fillStyle = '#b57a45'; ctx.fillRect(x - w / 2, b - h, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,.15)'; ctx.lineWidth = 1;
  for (let i = 1; i < 8; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * w / 8, b - h); ctx.lineTo(x - w / 2 + i * w / 8, b); ctx.stroke(); }
  ctx.fillStyle = '#c2412d';
  ctx.beginPath(); ctx.moveTo(x - w * 0.62, b - h); ctx.lineTo(x - w * 0.18, b - h - w * 0.42); ctx.lineTo(x + w * 0.18, b - h - w * 0.42); ctx.lineTo(x + w * 0.62, b - h); ctx.fill();
  ctx.strokeStyle = '#f2c230'; ctx.lineWidth = Math.max(1.5, w * 0.025);
  ctx.beginPath(); ctx.moveTo(x - w * 0.18, b - h - w * 0.42); ctx.lineTo(x - w * 0.24, b - h - w * 0.5); ctx.moveTo(x + w * 0.18, b - h - w * 0.42); ctx.lineTo(x + w * 0.24, b - h - w * 0.5); ctx.stroke();
  stiltWindows(x, y, W).forEach(([wx, wy, ww, wh]) => {
    ctx.fillStyle = asleep ? '#1b2454' : '#4a2c14'; ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#f5e6c8'; ctx.lineWidth = Math.max(1.5, w * 0.02); ctx.strokeRect(wx, wy, ww, wh);
  });
  ctx.fillStyle = '#6b4424'; ctx.fillRect(x - w * 0.07, b - h * 0.6, w * 0.14, h * 0.6);
}
function houseWindows(x, y, W) {
  const w = W * 0.24, h = w * 0.55;
  return [[x - w * 0.36, y - h * 0.72, w * 0.18, h * 0.3], [x + w * 0.16, y - h * 0.72, w * 0.18, h * 0.3]];
}
function drawHouse(ctx, x, y, W, H, snow, asleep, p) {
  const w = W * 0.24, h = w * 0.55;
  ctx.fillStyle = '#c8372d'; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2, y - h + i * h / 6); ctx.lineTo(x + w / 2, y - h + i * h / 6); ctx.stroke(); }
  ctx.fillStyle = '#fff'; ctx.fillRect(x - w / 2, y - h, w * 0.04, h); ctx.fillRect(x + w / 2 - w * 0.04, y - h, w * 0.04, h);
  // tak
  ctx.fillStyle = snow ? '#f4f8ff' : '#3d3a40';
  ctx.beginPath(); ctx.moveTo(x - w * 0.6, y - h); ctx.lineTo(x, y - h - w * 0.36); ctx.lineTo(x + w * 0.6, y - h); ctx.fill();
  // pipe med røyk om vinteren
  ctx.fillStyle = '#7a4a3a'; ctx.fillRect(x + w * 0.22, y - h - w * 0.3, w * 0.09, w * 0.16);
  if (snow) {
    ctx.fillStyle = 'rgba(230,230,240,.7)';
    for (let i = 0; i < 3; i++) { const k = (p.t * 0.4 + i / 3) % 1; ctx.beginPath(); ctx.arc(x + w * 0.265 + k * w * 0.1, y - h - w * 0.34 - k * w * 0.3, w * 0.03 + k * w * 0.04, 0, TAU); ctx.fill(); }
  }
  // vinduer og dør
  houseWindows(x, y, W).forEach(([wx, wy, ww, wh]) => {
    ctx.fillStyle = asleep ? '#1b2454' : '#bfe6ff'; ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, w * 0.02); ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
  });
  ctx.fillStyle = '#7a4a3a'; ctx.fillRect(x - w * 0.07, y - h * 0.55, w * 0.14, h * 0.55);
  if (p.d > 334 && p.d < 362) { // julestjerne i vinduet
    const [wx, wy, ww, wh] = houseWindows(x, y, W)[1];
    ctx.fillStyle = '#ffd23f'; star(ctx, wx + ww / 2, wy + wh / 2, wh * 0.35);
  }
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.fill();
}
function drawTree(ctx, x, y, H, season, snow, t) {
  const s = H * 0.36;
  ctx.fillStyle = '#7a4a2a'; ctx.fillRect(x - s * 0.06, y - s * 0.55, s * 0.12, s * 0.55);
  if (snow || season === 'vinter') {
    ctx.strokeStyle = '#7a4a2a'; ctx.lineWidth = s * 0.04; ctx.lineCap = 'round';
    [[-0.3, -0.9], [0.28, -0.95], [-0.15, -1.05], [0.1, -1.1]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + dx * s, y + dy * s * 0.85); ctx.stroke(); });
    ctx.fillStyle = '#fff';
    [[-0.3, -0.9], [0.28, -0.95], [0.1, -1.1]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s * 0.85, s * 0.05, 0, TAU); ctx.fill(); });
    return;
  }
  const c = season === 'var' ? '#8fd46a' : season === 'sommer' ? '#2f9c4a' : '#e8892b';
  ctx.fillStyle = c;
  [[0, -0.85, 0.36], [-0.22, -0.65, 0.26], [0.22, -0.65, 0.26]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU); ctx.fill(); });
  if (season === 'var') { ctx.fillStyle = '#ffc6dd'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.4) * s * 0.3, y - s * 0.78 + Math.sin(i * 2.4) * s * 0.22, s * 0.04, 0, TAU); ctx.fill(); } }
  if (season === 'sommer') { ctx.fillStyle = '#e8352a'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.9) * s * 0.26, y - s * 0.72 + Math.sin(i * 1.9) * s * 0.2, s * 0.045, 0, TAU); ctx.fill(); } }
  if (season === 'host') { ctx.fillStyle = '#f2c14e'; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 2.1) * s * 0.3, y - s * 0.75 + Math.sin(i * 2.1) * s * 0.2, s * 0.06, 0, TAU); ctx.fill(); } }
}
function drawKid(ctx, x, y, H, season, snow, t) {
  const s = H * 0.2, bob = Math.abs(Math.sin(t * 3)) * s * 0.05;
  y -= bob;
  if (snow) { // snømann
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - s * 0.55, y - s * 0.18, s * 0.2, 0, TAU); ctx.arc(x - s * 0.55, y - s * 0.48, s * 0.14, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ff7b2e'; ctx.beginPath(); ctx.moveTo(x - s * 0.5, y - s * 0.48); ctx.lineTo(x - s * 0.35, y - s * 0.46); ctx.lineTo(x - s * 0.5, y - s * 0.44); ctx.fill();
  }
  const jacket = snow ? '#3a7bd5' : season === 'host' ? '#ffcc29' : season === 'var' ? '#ff6fa5' : '#ff7b2e';
  ctx.fillStyle = '#2b2140'; ctx.fillRect(x - s * 0.12, y - s * 0.22, s * 0.09, s * 0.22); ctx.fillRect(x + s * 0.03, y - s * 0.22, s * 0.09, s * 0.22);
  ctx.fillStyle = jacket;
  ctx.beginPath(); ctx.moveTo(x - s * 0.18, y - s * 0.2); ctx.lineTo(x - s * 0.13, y - s * 0.6); ctx.lineTo(x + s * 0.13, y - s * 0.6); ctx.lineTo(x + s * 0.18, y - s * 0.2); ctx.fill();
  // armer (vinker)
  ctx.strokeStyle = jacket; ctx.lineWidth = s * 0.08; ctx.lineCap = 'round';
  const wave = Math.sin(t * 5) * 0.3;
  ctx.beginPath(); ctx.moveTo(x - s * 0.12, y - s * 0.52); ctx.lineTo(x - s * 0.3, y - s * 0.32); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + s * 0.12, y - s * 0.52); ctx.lineTo(x + s * (0.3 + wave * 0.2), y - s * (0.78 + wave * 0.1)); ctx.stroke();
  ctx.fillStyle = '#ffd7b5'; ctx.beginPath(); ctx.arc(x, y - s * 0.74, s * 0.15, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2b2140';
  ctx.beginPath(); ctx.arc(x - s * 0.05, y - s * 0.75, s * 0.02, 0, TAU); ctx.arc(x + s * 0.05, y - s * 0.75, s * 0.02, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2b2140'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.arc(x, y - s * 0.72, s * 0.06, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  if (snow || season === 'vinter') { // lue
    ctx.fillStyle = '#e8352a'; ctx.beginPath(); ctx.arc(x, y - s * 0.78, s * 0.155, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y - s * 0.95, s * 0.045, 0, TAU); ctx.fill();
  } else if (season === 'sommer') { // solhatt
    ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.ellipse(x, y - s * 0.84, s * 0.26, s * 0.05, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - s * 0.85, s * 0.13, Math.PI, 0); ctx.fill();
  } else if (season === 'host') { // paraply
    ctx.strokeStyle = '#2b2140'; ctx.lineWidth = s * 0.025; ctx.beginPath(); ctx.moveTo(x - s * 0.3, y - s * 0.32); ctx.lineTo(x - s * 0.3, y - s * 1.0); ctx.stroke();
    ctx.fillStyle = '#3a7bd5'; ctx.beginPath(); ctx.arc(x - s * 0.3, y - s * 1.0, s * 0.3, Math.PI, 0); ctx.fill();
  } else {
    ctx.fillStyle = '#6b3e1f'; ctx.beginPath(); ctx.arc(x, y - s * 0.8, s * 0.15, Math.PI * 1.05, -0.05); ctx.fill();
  }
}
function drawClock(ctx, x, y, r, hour) {
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#2b2140'; ctx.lineWidth = Math.max(1.5, r * 0.1); ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.fillStyle = '#2b2140'; ctx.beginPath(); ctx.arc(x + Math.sin(a) * r * 0.78, y - Math.cos(a) * r * 0.78, r * 0.06, 0, TAU); ctx.fill(); }
  const ha = (hour % 12) / 12 * TAU, ma = (hour % 1) * TAU;
  ctx.lineCap = 'round';
  ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ha) * r * 0.5, y - Math.cos(ha) * r * 0.5); ctx.stroke();
  ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(ma) * r * 0.75, y - Math.cos(ma) * r * 0.75); ctx.stroke();
}

// ---------- Tilstand ----------
const G = {
  act: null, place: store.get('place', 'sor'), stars: store.get('stars', 0),
  rot: 0, vel: 0, auto: false, d: SEASON[seasonOf(new Date().getMonth() * 30.5 + new Date().getDate())].day,
  dShown: 0, targetD: null, spin: 0, drag: null, heard: new Set(), lastPhase: null, phaseSince: 0, lastUp: null,
  lastSeason: null, seasonSince: 0, layout: null, icons: [],
  quiz: null, done: 0, lock: false
};
G.dShown = G.d;
const play = $('#play'), stage = $('#stage'), panel = $('#panel'), space = $('#space'), win = $('#win');
function sayInfo(key, force) {
  // Første gang: hele forklaringen. Senere: bare det korte ordet.
  const long = !G.heard.has(key) || force;
  G.heard.add(key);
  return Speech.say(long || !SHORT[key] ? T[key] : SHORT[key], true);
}
function phaseOf(hour) { return hour >= 6 && hour < 10 ? 'morgen' : hour >= 10 && hour < 16 ? 'dag' : hour >= 16 && hour < 21 ? 'kveld' : 'natt'; }
function phaseKey(ph, up, elD, d, place) {
  if (place === 'thai') return ph === 'morgen' ? (up ? 'thMorning' : 'thMorningDark') : ph === 'dag' ? 'thDay' : ph === 'kveld' ? (up ? 'eveningLight' : 'thEveningDark') : 'thNight';
  if (ph === 'morgen') return up ? 'morningLight' : 'morningDark';
  if (ph === 'dag') return up ? 'dayLight' : (place === 'nord' && noonEl(d, place) < 0 ? 'polarNight' : 'dayDark');
  if (ph === 'kveld') return up ? (elD > 12 ? 'eveningSummer' : 'eveningLight') : 'eveningDark';
  return up ? (place === 'nord' ? 'midnightSun' : 'lightNight') : 'night';
}
const PHASE_LABEL = {
  morningLight: '🌅 Morgen', morningDark: '🌅 Morgen', dayLight: '☀️ Dag', dayDark: '☀️ Dag', polarNight: '🌌 Mørketid',
  eveningLight: '🌇 Kveld', eveningSummer: '🌇 Kveld', eveningDark: '🌇 Kveld', night: '🌙 Natt', midnightSun: '🌞 Midnattssol', lightNight: '🌙 Lys natt',
  thMorning: '🌅 Morgen', thMorningDark: '🌅 Morgen', thDay: '☀️ Dag', thEveningDark: '🌇 Kveld', thNight: '🌙 Natt'
};

// ---------- Skjermer ----------
function showMenu() {
  G.act = null; G.quiz = null;
  Speech.stop();
  $('#menu').classList.remove('hidden'); play.classList.add('hidden'); document.body.classList.remove('playing');
  $('#jarCount').textContent = G.stars;
  $('.act[data-act="lek"] .stars').textContent = G.stars ? '⭐'.repeat(Math.min(G.stars, 8)) + (G.stars > 8 ? ' …' : '') : 'Få stjerner!';
  $('#soundBtn').textContent = Snd.on ? '🔊' : '🔇';
}
function setUI(o) {
  $('#title').textContent = o.title || '';
  panel.classList.toggle('hidden', !o.panel);
  panel.classList.toggle('big', !!o.big);
  $('#phase').classList.toggle('hidden', !!o.noLabel);
  $('#controls').classList.toggle('hidden', !o.controls);
  $('#seasons').classList.toggle('hidden', !o.controls);
  $('#question').classList.toggle('hidden', !o.question);
  if (o.question) $('#question').textContent = o.question;
  $('#answers').classList.toggle('hidden', !o.answers);
  $('#answers').innerHTML = '';
  $('#hours').classList.toggle('hidden', !!o.noHours);
  updateChips();
}
function startAct(act) {
  G.act = act; G.auto = false; G.vel = 0; G.drag = null; G.targetD = null;
  $('#menu').classList.add('hidden'); play.classList.remove('hidden'); document.body.classList.add('playing');
  $('#progress').innerHTML = '';
  if (act === 'dag') {
    setUI({ title: 'Dag og natt', panel: true, controls: true });
    G.rot = rotForHour(G.place, 7.2);
    G.lastPhase = null; G.lastUp = null; G.phaseSince = performance.now() + 4000;
    Speech.say(T.dayIntro, true);
  } else if (act === 'aar') {
    setUI({ title: 'Årstidene', panel: true, controls: true });
    G.lastSeason = seasonsAt(G.place).of(G.d); G.seasonSince = 0;
    Speech.say(G.place === 'thai' ? [T.yearIntro, T.thYear] : [T.yearIntro, T.tilt], true);
  } else {
    G.done = 0;
    $('#progress').innerHTML = '<i></i>'.repeat(5);
    G.plan = shuffle(['dn', 'season', 'spin', 'orbit', pick(['dn', 'season'])]);
    nextRound();
  }
  updatePlay();
}
// Årstidsknappene: norske årstider, eller de tre i Thailand.
let chipsFor = null;
function seasonChips() {
  const S = seasonsAt(G.place), key = G.place === 'thai' ? 'thai' : 'norge';
  if (chipsFor === key) return;
  chipsFor = key;
  const box = $('#seasons');
  box.innerHTML = '';
  for (const [k, v] of Object.entries(S.list)) {
    const b = el('button', 'chip', `${v.icon} <span>${v.name}</span>`);
    b.dataset.season = k;
    b.addEventListener('click', () => seasonClick(k));
    box.appendChild(b);
  }
}
function updateChips() {
  seasonChips();
  const of = seasonsAt(G.place).of;
  document.querySelectorAll('[data-season]').forEach((b) => b.classList.toggle('on', of(G.act === 'aar' ? G.dShown : G.d) === b.dataset.season));
  document.querySelectorAll('[data-place]').forEach((b) => b.classList.toggle('on', G.place === b.dataset.place));
}
function updatePlay() { $('#playBtn').textContent = G.auto ? '⏸' : '▶'; }

// ---------- Lek og svar ----------
function nextRound() {
  const type = G.plan[G.done];
  G.lock = false; G.auto = false; G.vel = 0; G.targetD = null;
  const q = G.quiz = { type, t0: performance.now(), hinted: false, ok: false };
  if (type === 'dn') {
    q.ans = pick(['dag', 'natt']);
    G.d = 79; G.place = 'sor';
    G.rot = rotForHour('sor', q.ans === 'dag' ? 12 + (Math.random() * 3 - 1.5) : (Math.random() * 3 - 1.5 + 24) % 24);
    setUI({ title: 'Lek og svar', question: T.qDayNight, answers: true, panel: false });
    answers([['dag', '☀️', 'Dag'], ['natt', '🌙', 'Natt']]);
    Speech.say(T.qDayNight, true);
  } else if (type === 'spin') {
    q.ans = pick(['dag', 'natt']);
    G.d = 79; G.place = 'sor';
    G.rot = rotForHour('sor', q.ans === 'dag' ? 1 : 12);
    setUI({ title: 'Lek og svar', question: q.ans === 'dag' ? T.qMakeDay : T.qMakeNight, panel: true });
    Speech.say(q.ans === 'dag' ? T.qMakeDay : T.qMakeNight, true);
  } else if (type === 'season') {
    const four = G.stars >= 2;
    q.ans = four ? pick(['vinter', 'var', 'sommer', 'host']) : pick(['vinter', 'sommer']);
    G.d = wrapDay(SEASON[q.ans].day + (q.ans === 'vinter' ? 30 : 0)); G.place = 'sor';
    G.rot = rotForHour('sor', 12.5);
    setUI({ title: 'Lek og svar', question: T.qSeason, answers: true, panel: true, big: true, noLabel: true, noHours: true });
    answers((four ? ['vinter', 'var', 'sommer', 'host'] : ['vinter', 'sommer']).map((s) => [s, SEASON[s].icon, SEASON[s].name]));
    Speech.say(T.qSeason, true);
  } else {
    q.ans = pick(['sommer', 'vinter']);
    G.d = G.dShown = SEASON[q.ans === 'sommer' ? 'vinter' : 'sommer'].day; G.place = 'sor';
    setUI({ title: 'Lek og svar', question: q.ans === 'sommer' ? T.qMakeSummer : T.qMakeWinter, panel: true });
    Speech.say(q.ans === 'sommer' ? T.qMakeSummer : T.qMakeWinter, true);
  }
}
function answers(list) {
  const box = $('#answers');
  box.innerHTML = '';
  for (const [v, e, name] of list) {
    const b = el('button', 'ans', `<span class="e">${e}</span>${name}`);
    b.dataset.v = v;
    b.addEventListener('click', () => answer(b));
    box.appendChild(b);
  }
}
async function answer(b) {
  const q = G.quiz;
  if (!q || G.lock || q.ok) return;
  Snd.init();
  if (b.dataset.v === q.ans) {
    b.classList.add('right');
    if (q.type === 'dn') { panel.classList.remove('hidden'); }
    const why = q.type === 'dn' ? (q.ans === 'dag' ? T.aDay : T.aNight) : T[SEASON[q.ans].is];
    await win2(why);
  } else {
    b.disabled = true;
    Snd.soft();
    Speech.say([T.again, q.type === 'dn' ? T.hintDayNight : T.lookAgain]);
  }
}
async function win2(why) {
  const q = G.quiz;
  q.ok = true; G.lock = true; G.vel = 0; G.drag = null;
  Snd.good();
  G.done++;
  [...$('#progress').children].forEach((d, i) => d.classList.toggle('on', i < G.done));
  await Speech.say([pick(PRAISE), why]);
  await wait(500);
  if (G.quiz !== q) return;
  if (G.done >= 5) celebrate(); else nextRound();
}
function checkTask(L) {
  const q = G.quiz;
  if (!q || q.ok || G.lock) return;
  const t = performance.now();
  if (q.type === 'spin') {
    const elD = L.el / RAD, h = L.hour;
    const good = q.ans === 'natt' ? (elD < -4 && (h >= 21 || h < 3)) : (elD > 4 && h >= 10 && h < 14);
    if (good && !G.drag && Math.abs(G.vel) < 0.3) win2(q.ans === 'natt' ? T.nowNight : T.nowDay);
    else if (!q.hinted && t - q.t0 > 15000) { q.hinted = true; Speech.say(q.ans === 'natt' ? T.hintNight : T.hintDay); }
  } else if (q.type === 'orbit') {
    if (seasonOf(G.dShown) === q.ans && !G.drag && G.targetD == null) win2(q.ans === 'sommer' ? T.nowSummer : T.nowWinter);
    else if (!q.hinted && t - q.t0 > 15000) { q.hinted = true; Speech.say(q.ans === 'sommer' ? T.hintSummer : T.hintWinter); }
  }
}

// ---------- Feiring ----------
const party = $('#party');
let confetti = null;
async function celebrate() {
  G.stars++;
  store.set('stars', G.stars);
  party.classList.remove('hidden');
  $('#partyStars').textContent = '⭐ ' + G.stars;
  Snd.fanfare();
  startConfetti();
  await Speech.say(T.star);
}
function startConfetti() {
  const c = $('#confetti'), g = c.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  c.width = innerWidth * dpr; c.height = innerHeight * dpr;
  const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff9f1c'];
  const ps = Array.from({ length: 140 }, () => ({
    x: Math.random() * c.width, y: -Math.random() * c.height, vx: (Math.random() - 0.5) * 2 * dpr, vy: (2 + Math.random() * 3) * dpr,
    r: (4 + Math.random() * 6) * dpr, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.3, c: pick(cols)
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

// ---------- Utforsk: tegning hver ramme ----------
// Området til jorda og sola: det som er igjen av scenen ved siden av vinduet, spørsmålet og knappene.
function region(w, h) {
  const sr = stage.getBoundingClientRect(), box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left - sr.left, t: r.top - sr.top, r: r.right - sr.left, b: r.bottom - sr.top, w: r.width, h: r.height }; };
  let x0 = 0, x1 = w, y0 = 0, y1 = h;
  const q = $('#question'), a = $('#answers'), c = $('#controls');
  if (!q.classList.contains('hidden')) y0 = box(q).b + 6;
  for (const e of [a, c]) if (!e.classList.contains('hidden') && box(e).h) y1 = Math.min(y1, box(e).t - 6);
  if (!panel.classList.contains('hidden') && !panel.classList.contains('big')) {
    const p = box(panel);
    if (w > h) x0 = p.r + 8; else y1 = Math.min(y1, p.t - 6);
  }
  return { x0, x1, y0, y1: Math.max(y1, y0 + 80), w: x1 - x0, h: Math.max(y1, y0 + 80) - y0 };
}
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const t = now / 1000;
  if (!$('#menu').classList.contains('hidden')) { drawHero(t); return; }
  if (!G.act) return;
  const { ctx, w, h, dpr } = fit(space);
  drawSpace(ctx, w, h, t);
  const R = region(w, h);
  const q = G.quiz, mode = G.act === 'dag' || (q && (q.type === 'dn' || q.type === 'spin')) ? 'dag' : G.act === 'aar' || (q && q.type === 'orbit') ? 'aar' : 'bilde';
  G.mode = mode;
  let scene;
  if (mode === 'dag') {
    if (G.auto) G.rot += dt * TAU / 30;
    if (!G.drag && G.vel) { G.rot += G.vel * dt; G.vel *= Math.pow(0.08, dt); if (Math.abs(G.vel) < 0.02) G.vel = 0; }
    const g = dayGeom(G.d);
    Globe.colorize(snowy(G.d, 'sor') && seasonOf(G.d) === 'vinter');
    const sr = Math.min(R.h * 0.16, R.w * 0.11), sx = R.x1 - sr * 1.25, sy = R.y0 + R.h * 0.48;
    const area = sx - sr * 1.7 - R.x0, er = Math.max(30, Math.min(R.h * 0.4, area * 0.42)), ex = R.x0 + area / 2, ey = R.y0 + R.h * 0.5;
    drawBeams(ctx, sx, sy, sr, ex, ey, er);
    drawSun(ctx, sx, sy, sr, t);
    const res = drawEarth('main', ctx, ex, ey, er, g, G.rot, G.place, dpr, false);
    G.layout = { ex, ey, er, sx, sy, sr };
    scene = { el: res.L.el, az: res.L.az, hour: res.L.hour, d: G.d, place: G.place, t };
    if (G.act === 'dag') narrateDay(res.L, now);
    if (q) checkTask(res.L);
    if (G.act === 'dag' || (q && q.type === 'spin')) hours(lightHours(G.d, G.place), res.L.hour);
  } else if (mode === 'aar') {
    if (G.auto) { G.d = wrapDay(G.d + dt * 365 / 40); G.dShown = G.d; }
    if (G.targetD != null) {
      let diff = G.targetD - G.dShown; diff -= Math.round(diff / 365) * 365;
      const step = Math.sign(diff) * Math.min(Math.abs(diff), Math.max(40 * dt, Math.abs(diff) * dt * 4));
      G.dShown = wrapDay(G.dShown + step); G.d = G.dShown;
      if (Math.abs(diff) < 0.5) { G.dShown = G.d = wrapDay(G.targetD); G.targetD = null; }
    }
    G.spin += dt * TAU / 6;
    Globe.colorize(snowy(G.dShown, 'sor') && seasonOf(G.dShown) === 'vinter');
    scene = drawOrbit(ctx, R, G.dShown, t, dpr);
    if (G.act === 'aar') narrateYear(now);
    if (q) checkTask();
    hours(lightHours(G.dShown, G.place));
  } else {
    scene = { el: noonEl(G.d, 'sor'), az: 0, hour: 12.5, d: G.d, place: 'sor', t };
    $('#hours').innerHTML = '';
  }
  // vinduet
  if (!panel.classList.contains('hidden')) {
    const wc = fit(win);
    drawScene(wc.ctx, wc.w, wc.h, scene);
    const SS = seasonsAt(scene.place), ss = SS.list[SS.of(scene.d)];
    const label = mode === 'aar' ? `${ss.icon} ${ss.name} · ${MONTHS[monthOf(scene.d)]}` : PHASE_LABEL[phaseKey(phaseOf(scene.hour), scene.el > -0.833 * RAD, scene.el / RAD, scene.d, scene.place)];
    if ($('#phase').textContent !== label) $('#phase').textContent = label;
  }
}
let hoursKey = '';
function hours(list, now) {
  const key = list.join() + '|' + (now == null ? '' : Math.floor(now));
  if (key === hoursKey) return;
  hoursKey = key;
  $('#hours').innerHTML = list.map((s, i) => `<i class="${s ? 'sun' : ''}"${now != null && Math.floor(now) === i ? ' style="outline:3px solid #ff5a8a;outline-offset:1px"' : ''}></i>`).join('');
}
function drawOrbit(ctx, R, d, t, dpr) {
  const er = Math.max(18, Math.min(R.w * 0.08, R.h * 0.11));
  const isz = Math.max(26, er * 0.85);
  const cx = R.x0 + R.w / 2, cy = R.y0 + R.h / 2;
  const Rx = Math.max(60, R.w / 2 - er * 1.5);
  const Ry = clamp(R.h / 2 - er * 1.5 - isz, 20, Rx * 0.5), alpha = Math.asin(Ry / Rx);
  const pos = (dd) => { const ph = orbitPhi(dd); return [cx + Rx * Math.cos(ph), cy - Ry * Math.sin(ph), Math.sin(ph)]; };
  // banen, farget etter årstid
  const S = seasonsAt(G.place);
  const orbitLine = (front) => {
    ctx.lineWidth = Math.max(4, er * 0.16); ctx.lineCap = 'round';
    for (let dd = 0; dd < 365; dd += 3) {
      const a = pos(dd), b = pos(dd + 3);
      if ((a[2] < 0) !== front) continue;
      ctx.strokeStyle = S.list[S.of(dd + 1.5)].col;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  };
  orbitLine(false);
  // årstidsikoner og jul/17. mai langs banen
  G.icons = [];
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  // Ikonene står over (bak) eller under (foran) banen, så langt unna at jorda ikke dekker dem.
  const icon = (dd, txt, size, key) => {
    const ph = orbitPhi(dd), sn = Math.sin(ph);
    const x = cx + Rx * Math.cos(ph), y = cy - Ry * sn + (sn > 0 ? -1 : 1) * (er * 1.25 + size * 0.5);
    ctx.font = `${Math.round(size)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
    ctx.fillText(txt, x, y);
    if (key) G.icons.push({ x, y, r: size * 0.8, key });
  };
  if (G.place === 'thai') for (const k of Object.keys(TSEASON)) icon(TSEASON[k].day + (k === 'regn' ? 10 : 0), TSEASON[k].icon, isz, k);
  else for (const k of ['vinter', 'var', 'sommer', 'host']) icon(SEASON[k].day + (k === 'vinter' ? 25 : k === 'sommer' ? 23 : 0), SEASON[k].icon, isz, k);
  const [tx, ty] = pos(JUL);
  ctx.font = `${Math.round(isz * 0.75)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
  ctx.fillText('🎄', tx, ty - isz * 0.15);
  const [jx, jy] = pos(MAI17);
  if (G.place !== 'thai') drawFlag(ctx, jx, jy, isz * 0.32, 1);
  const [x, y, depth] = pos(d);
  const g = orbitGeom(d, alpha);
  const sr = Math.min(er * 1.15, Ry * 0.8);
  const earth = () => drawEarth('orbit', ctx, x, y, er, g, G.spin, G.place, dpr, true);
  orbitLine(true);
  if (depth > 0) { earth(); drawSun(ctx, cx, cy, sr, t); }
  else { drawSun(ctx, cx, cy, sr, t); earth(); }
  G.layout = { cx, cy, Rx, Ry, er, ex: x, ey: y, sr };
  return { el: noonEl(d, G.place), az: 0, hour: 12.5, d, place: G.place, t, noKid: false };
}
function drawHero(t) {
  const cv = $('#heroCanvas');
  const { ctx, w, h, dpr } = fit(cv);
  ctx.clearRect(0, 0, w, h);
  const sr = h * 0.2, sx = w - sr * 1.35, sy = h * 0.42, er = h * 0.3, ex = w * 0.34, ey = h * 0.52;
  drawBeams(ctx, sx, sy, sr, ex, ey, er);
  drawSun(ctx, sx, sy, sr, t, G.heroO && t < G.heroO ? 'o' : null);
  Globe.colorize(false);
  drawEarth('hero', ctx, ex, ey, er, dayGeom(172 - 40), t * TAU / 20, 'sor', dpr, false);
}

// Fortellingen i «Dag og natt»: si fra når det blir morgen, dag, kveld og natt, og når sola står opp og går ned.
function narrateDay(L, now) {
  const up = L.el > -0.833 * RAD, ph = phaseOf(L.hour), key = phaseKey(ph, up, L.el / RAD, G.d, G.place);
  if (G.lastUp != null && up !== G.lastUp && !G.drag && Math.abs(G.vel) < 3 && !Speech.busy) {
    up ? Snd.rise() : Snd.fall();
    Speech.say(up ? T.sunrise : T.sunset);
  }
  G.lastUp = up;
  if (key !== G.lastPhase) { G.lastPhase = key; G.phaseSince = Math.max(G.phaseSince, now); G.phaseSaid = false; }
  if (!G.phaseSaid && now - G.phaseSince > 500 && !G.drag && Math.abs(G.vel) < 1.5 && !Speech.busy) {
    G.phaseSaid = true; sayInfo(key);
  }
}
function narrateYear(now) {
  const S = seasonsAt(G.place), s = S.of(G.dShown);
  if (s !== G.lastSeason) { G.lastSeason = s; G.seasonSince = now; G.seasonSaid = false; }
  if (!G.seasonSaid && G.seasonSince && now - G.seasonSince > 400 && !G.drag && G.targetD == null) {
    G.seasonSaid = true; Snd.chime(); sayInfo(S.list[s].say); updateChips();
  }
  // jul og 17. mai
  const near = (x) => Math.abs(((G.dShown - x + 182.5) % 365 + 365) % 365 - 182.5) < 2;
  const ev = near(JUL) ? 'jul' : near(MAI17) && G.place !== 'thai' ? 'mai' : null;
  if (ev && ev !== G.lastEvent && !Speech.busy) { G.lastEvent = ev; Snd.chime(); Speech.say(T[ev]); }
  if (!ev) G.lastEvent = null;
}

// ---------- Fingeren ----------
function pointerPos(e) { const r = space.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
function orbitDay(p) {
  const L = G.layout; if (!L || !L.Rx) return G.d;
  const ph = Math.atan2((L.cy - p.y) / (L.Ry / L.Rx), p.x - L.cx);
  return wrapDay(172 + (ph - Math.PI) / TAU * 365);
}
space.addEventListener('pointerdown', (e) => {
  Snd.init();
  if (G.lock) return;
  const p = pointerPos(e), L = G.layout || {};
  if (G.mode === 'dag') {
    if (G.quiz && G.quiz.type === 'dn') return;
    if (L.sx && Math.hypot(p.x - L.sx, p.y - L.sy) < L.sr && G.act === 'dag') { Speech.say(T.sunTap); return; }
    G.drag = { x: p.x, t: performance.now(), lastX: p.x }; G.vel = 0; G.auto = false; updatePlay();
  } else if (G.mode === 'aar') {
    const hit = G.icons.find((i) => Math.hypot(p.x - i.x, p.y - i.y) < i.r);
    G.auto = false; updatePlay();
    if (hit) { Snd.pop(); G.targetD = seasonsAt(G.place).list[hit.key].day; return; }
    const nearEarth = Math.hypot(p.x - L.ex, p.y - L.ey) < L.er * 2.2;
    G.drag = { orbit: true };
    if (nearEarth) G.targetD = null; else G.targetD = orbitDay(p);
  }
  try { space.setPointerCapture(e.pointerId); } catch (err) { /* */ }
});
space.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  const p = pointerPos(e), now = performance.now();
  if (G.drag.orbit) {
    const target = orbitDay(p);
    if (G.targetD != null) { G.targetD = target; return; }
    // følg fingeren, men ikke hopp over halve banen
    let diff = target - G.dShown; diff -= Math.round(diff / 365) * 365;
    if (Math.abs(diff) > 60) { G.targetD = target; return; }
    G.dShown = G.d = target;
    return;
  }
  const R = (G.layout && G.layout.er) || 100;
  const dx = p.x - G.drag.lastX, dtt = Math.max(1, now - G.drag.t) / 1000;
  G.rot += dx / R;
  G.vel = 0.7 * G.vel + 0.3 * (dx / R) / dtt;
  G.drag.lastX = p.x; G.drag.t = now;
});
const endDrag = () => {
  if (!G.drag) return;
  if (performance.now() - G.drag.t > 120) G.vel = 0;
  G.vel = clamp(G.vel, -8, 8);
  G.drag = null;
};
space.addEventListener('pointerup', endDrag);
space.addEventListener('pointercancel', endDrag);

// ---------- Knapper ----------
document.addEventListener('pointerdown', () => Snd.init(), { capture: true });
document.querySelectorAll('.act').forEach((b) => b.addEventListener('click', () => { Snd.init(); Snd.pop(); startAct(b.dataset.act); }));
$('#homeBtn').addEventListener('click', () => { Snd.pop(); showMenu(); });
$('#repeatBtn').addEventListener('click', () => { Snd.init(); Speech.repeat(); });
$('#soundBtn').addEventListener('click', () => { Snd.init(); Snd.setOn(!Snd.on); showMenu(); });
$('#moreBtn').addEventListener('click', () => { Snd.pop(); closeParty(); startAct('lek'); });
$('#partyHome').addEventListener('click', () => { Snd.pop(); closeParty(); showMenu(); });
$('#playBtn').addEventListener('click', () => { Snd.pop(); G.auto = !G.auto; G.targetD = null; updatePlay(); });
function seasonClick(s) {
  Snd.pop();
  const S = seasonsAt(G.place).list[s];
  if (G.act === 'aar') { G.auto = false; updatePlay(); G.targetD = S.day; return; }
  const hour = G.mode === 'dag' ? local(dayGeom(G.d), G.place, G.rot).hour : 12;
  G.d = S.day;
  G.rot = rotForHour(G.place, hour); // samme klokkeslett, ny årstid
  G.lastPhase = null; G.phaseSince = performance.now() + 6000; G.lastUp = null;
  updateChips();
  sayInfo(S.say);
}
document.querySelectorAll('[data-place]').forEach((b) => b.addEventListener('click', () => {
  Snd.pop();
  const hour = local(dayGeom(G.d), G.place, G.rot).hour;
  G.place = b.dataset.place; store.set('place', G.place);
  G.rot = rotForHour(G.place, hour);
  G.lastPhase = null; G.lastUp = null; G.phaseSince = performance.now() + (G.place === 'thai' ? 9000 : 2500);
  G.lastSeason = seasonsAt(G.place).of(G.dShown); // ikke si årstiden med en gang
  updateChips();
  if (G.place !== 'thai') Speech.say(G.place === 'nord' ? T.north : T.south);
  else Speech.say([T.thai, G.act === 'aar' ? T.thYear : T.thDayLen], true);
}));
$('#heroCanvas').addEventListener('click', () => {
  Snd.init();
  G.heroO = performance.now() / 1000 + 2.5;
  Speech.say(G.greeted ? T.sunTap : T.hello);
  G.greeted = true;
});
showMenu();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

// App-ikonet (tools/make-icons.js): sola og jorda med Norge.
function drawIcon(cv, maskable) {
  const { ctx, w, h, dpr } = fit(cv);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#14204a'); bg.addColorStop(1, '#3b3f8f');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  const k = maskable ? 0.72 : 1;
  ctx.translate(w / 2, h / 2); ctx.scale(k, k); ctx.translate(-w / 2, -h / 2);
  Globe.colorize(false);
  drawSun(ctx, w * 0.72, h * 0.3, w * 0.17, 0.4);
  drawEarth('icon', ctx, w * 0.42, h * 0.6, w * 0.3, dayGeom(140), rotForHour('sor', 9.5), 'sor', dpr, false);
}

// Til testene og verktøyene.
window.JS = { drawIcon, thSeasonOf, TSEASON, G, T, SHORT, PRAISE, allPhrases, voiceKey, startAct, nextRound, showMenu, Speech, Snd, local, dayGeom, rotForHour, seasonOf, lightHours, noonEl, closeParty, SEASON };
})();
