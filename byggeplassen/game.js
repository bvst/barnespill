'use strict';
/* Byggeplassen – et rolig byggespill for barn.
 * Ingen eksterne filer: all grafikk tegnes med kode, all lyd lages med Web Audio.
 * Spillets gang er skrevet som generatorfunksjoner: hvert steg (grave, støpe, løfte …)
 * er en liten «film» som går sakte, og som venter på at barnet trykker. */
(function () {

// ---------- Hjelpere ----------
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  lin: t => t,
  io: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: t => 1 - (1 - t) * (1 - t),
  in: t => t * t,
  back: t => { const k = 1.70158; return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); }
};
const rand = (a, b) => a + Math.random() * (b - a);
function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
function mix(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(lerp(pa >> 16, pb >> 16, t)), g = Math.round(lerp((pa >> 8) & 255, (pb >> 8) & 255, t)), bl = Math.round(lerp(pa & 255, pb & 255, t));
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | bl).toString(16).slice(1);
}
const store = {
  get(k, d) { try { const v = localStorage.getItem('bygg_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('bygg_' + k, JSON.stringify(v)); } catch (e) { /* privat modus */ } }
};

// ---------- Små «film»-hjelpere (generatorer) ----------
function* wait(t) { let e = 0; while (e < t) e += yield; }
function* tween(o, to, dur, ef) {
  ef = ef || ease.io;
  const from = {}; for (const k in to) from[k] = o[k];
  let t = 0;
  while (t < dur) {
    t += yield;
    const e = ef(Math.min(1, t / dur));
    for (const k in to) o[k] = from[k] + (to[k] - from[k]) * e;
  }
}
function* par(...gs) {
  let alive = gs.slice(), dt = 0;
  for (;;) {
    alive = alive.filter(g => !g.next(dt).done);
    if (!alive.length) return;
    dt = yield;
  }
}
function* until(fn) { while (!fn()) yield; }
const tasks = [];
function spawn(g) { g.next(0); tasks.push(g); }

// ---------- Verden ----------
const G = 450;              // bakkenivå
const VIEW_W = 1220, VIEW_H = 600;
const PLOT = 760;           // avstand mellom tomtene
const CAM_OFF = 55;
const SLAB = G - 6;         // toppen av grunnmuren
const HOLE_W = 120, HOLE_D = 55, NC = 31;
const DIG = [-100, -60, -20, 20, 60, 100];
const RAW = '#D8D1C2';
const plotX = i => i * PLOT;

// ---------- Byggene ----------
const W_ = (x, y, w, h) => ({ k: 'win', x, y, w: w || 34, h: h || 30 });
const TYPES = {
  hus: {
    name: 'Hus', roof: '#8B3A2C', defColor: '#F5C531',
    pieces: [
      { k: 'wall', w: 220, h: 82, by: 0, slots: [{ k: 'door', x: -60, y: 0, w: 34, h: 58 }, W_(5, 30, 36), W_(65, 30, 36)] },
      { k: 'wall', w: 220, h: 74, by: 82, slots: [W_(-65, 24), W_(0, 24), W_(65, 24)] },
      { k: 'gable', w: 252, h: 96, by: 156, slots: [{ k: 'round', x: 0, y: 30, w: 26, h: 26 }] },
      { k: 'chimney', w: 28, h: 46, by: 186, dx: 70 }
    ]
  },
  hoyhus: {
    name: 'Høyhus', roof: '#5E6670', defColor: '#3E80DA',
    pieces: [
      { k: 'wall', w: 200, h: 60, by: 0, slots: [{ k: 'door', x: 0, y: 0, w: 38, h: 48 }, W_(-64, 20, 30, 28), W_(64, 20, 30, 28)] },
      { k: 'wall', w: 200, h: 54, by: 60, slots: [W_(-66, 14, 28, 28), W_(-22, 14, 28, 28), W_(22, 14, 28, 28), W_(66, 14, 28, 28)] },
      { k: 'wall', w: 200, h: 54, by: 114, slots: [W_(-66, 14, 28, 28), W_(-22, 14, 28, 28), W_(22, 14, 28, 28), W_(66, 14, 28, 28)] },
      { k: 'wall', w: 200, h: 54, by: 168, slots: [W_(-66, 14, 28, 28), W_(-22, 14, 28, 28), W_(22, 14, 28, 28), W_(66, 14, 28, 28)] },
      { k: 'flat', w: 214, h: 12, by: 222 },
      { k: 'antenna', w: 12, h: 44, by: 234, dx: 55 }
    ]
  },
  lave: {
    name: 'Låve', roof: '#5B4A3E', defColor: '#E0483E',
    pieces: [
      { k: 'wall', w: 230, h: 110, by: 0, slots: [{ k: 'barn', x: 0, y: 0, w: 70, h: 80 }, W_(-82, 64, 26, 26), W_(82, 64, 26, 26)] },
      { k: 'gambrel', w: 250, h: 100, by: 110, slots: [{ k: 'hay', x: 0, y: 26, w: 38, h: 38 }] },
      { k: 'vane', w: 30, h: 48, by: 208, dx: 0 }
    ]
  },
  butikk: {
    name: 'Butikk', roof: '#4E5560', defColor: '#4DAE5A',
    pieces: [
      { k: 'wall', w: 230, h: 92, by: 0, slots: [{ k: 'door', x: -72, y: 0, w: 36, h: 62 }, { k: 'shop', x: 28, y: 12, w: 108, h: 52 }] },
      { k: 'awning', w: 236, h: 22, by: 68 },
      { k: 'wall', w: 230, h: 62, by: 92, slots: [W_(-70, 18, 32, 30), W_(0, 18, 32, 30), W_(70, 18, 32, 30)] },
      { k: 'flat', w: 242, h: 12, by: 154 },
      { k: 'sign', w: 132, h: 34, by: 166 }
    ]
  },
  fyrtarn: {
    name: 'Fyrtårn', roof: '#3A3F4A', defColor: '#E0483E',
    pieces: [
      { k: 'tower', w: 150, w2: 130, h: 72, by: 0, slots: [{ k: 'door', x: 0, y: 0, w: 32, h: 52 }] },
      { k: 'tower', w: 130, w2: 112, h: 68, by: 72, slots: [W_(0, 22, 22, 28)] },
      { k: 'tower', w: 112, w2: 96, h: 64, by: 140, slots: [W_(0, 20, 20, 26)] },
      { k: 'gallery', w: 132, h: 14, by: 204 },
      { k: 'lamp', w: 66, h: 46, by: 218, slots: [{ k: 'lamp', x: 0, y: 6, w: 44, h: 34 }] },
      { k: 'dome', w: 78, h: 30, by: 264 }
    ]
  }
};
for (const id in TYPES) {
  const T = TYPES[id]; T.id = id; T.slots = []; T.top = 0;
  T.pieces.forEach((p, i) => {
    p.dx = p.dx || 0;
    p.sling = p.w > 60 ? 34 : 16;
    T.top = Math.max(T.top, p.by + p.h);
    (p.slots || []).forEach(s => T.slots.push({ k: s.k, x: p.dx + s.x, y: p.by + s.y, w: s.w, h: s.h, piece: i }));
  });
  // dør først, så vinduene nedenfra og opp
  T.door = T.slots.find(s => s.k === 'door' || s.k === 'barn');
}

// ---------- Lerret ----------
const cv = document.getElementById('game');
let c = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, SC = 1, OFFY = 0;
function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  SC = Math.min(H / VIEW_H, W / VIEW_W);
  OFFY = H - VIEW_H * SC;
}
window.addEventListener('resize', resize);
resize();
const toWorld = (px, py) => [(px - W / 2) / SC + S_camX(), (py - OFFY) / SC];

// ---------- Tilstand ----------
function newMachines() {
  return {
    ex: { x: -9999, px: -9999, turn: 0, bx: 150, by: -130, curl: 0, load: 0, track: 0, bounce: 0, pbx: 150, pby: -130 },
    dump: { x: -9999, px: -9999, load: 0, wheel: 0, bounce: 0, dir: -1 },
    mixer: { x: -9999, px: -9999, wheel: 0, drum: 0, drumSpeed: 1, chute: 0, pour: 0, bounce: 0, dir: -1 },
    crane: { x: 9999, px: 9999, wheel: 0, out: 0, rx: -236, ry: 10, rope: 34, th: 0, om: 0, damp: 1.5, carry: null, bounce: 0, ptx: null, pvx: 0, dir: -1 },
    flat: { x: 9999, px: 9999, wheel: 0, piece: null, ready: false, bounce: 0, dir: -1 }
  };
}
const S = {
  t: 0, camX: 0, street: [], plot: 0, b: null,
  m: newMachines(),
  hole: new Float32Array(NC), conc: 0, slabDry: 0, signOut: 0,
  parts: [], critters: [],
  await: null, tapped: false, idle: 0, choice: null,
  paused: false, started: false, stage: null, beepT: 0, birds: []
};
function S_camX() { return S.camX; }
S.street = store.get('street', []).filter(e => e && TYPES[e.type]);
S.plot = S.street.length;
S.camX = plotX(Math.max(0, S.plot - 1)) + CAM_OFF;

function newBuilding(type) {
  const T = TYPES[type];
  return { type, n: 0, landT: 9, color: null, prevColor: null, paint: 0, win: T.slots.map(() => -1), showSlots: false, litN: 0, tree: 0, flowers: [], doorOpen: 0, done: false, seed: Math.floor(Math.random() * 1e6) };
}
function finishedBuilding(e) {
  const T = TYPES[e.type];
  return { type: e.type, n: T.pieces.length, landT: 9, color: e.color, paint: 1, win: T.slots.map(() => -9), litN: 99, tree: 1, flowers: makeFlowers(e.seed || 1), doorOpen: 0, done: true, seed: e.seed || 1 };
}
function makeFlowers(seed) {
  const cols = ['#FF6B8A', '#FFD84A', '#B98CFF', '#FFFFFF', '#FF9F43'];
  const out = [];
  for (let i = 0; i < 9; i++) {
    const x = -150 + i * 37 + (hash(seed + i) - 0.5) * 14;
    if (Math.abs(x) < 120 && i % 3 !== 0) continue;
    out.push({ x, col: cols[Math.floor(hash(seed * 3 + i) * cols.length)], s: 1 });
  }
  return out;
}
const finishedCache = new Map();
function getFinished(i) {
  const e = S.street[i];
  let f = finishedCache.get(i);
  if (!f || f.src !== e) { f = finishedBuilding(e); f.src = e; finishedCache.set(i, f); }
  return f;
}

// ---------- Lyd ----------
// iPhone/iPad: Web Audio er stum når enheten står på lydløs. Ved å be om "avspilling"
// (eller spille en stille lydfil i løkke på eldre iOS) høres lyden likevel, slik som i en video.
const playbackSession = (() => {
  let el = null;
  document.addEventListener('visibilitychange', () => { if (el && document.hidden) el.pause(); });
  return function () {
    try {
      if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
      if (!/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
      if (!el) {
        el = document.createElement('audio');
        el.setAttribute('x-webkit-airplay', 'deny');
        el.loop = true; el.preload = 'auto';
        el.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
      }
      const p = el.play(); if (p && p.catch) p.catch(() => {});
    } catch (e) { /* lyd er valgfritt */ }
  };
})();
const Snd = {
  ctx: null, on: store.get('sound', true), master: null, noiseBuf: null,
  engGain: null, engOsc: null, pourGain: null,
  init() {
    playbackSession();
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch (e) { return; }
    const ctx = this.ctx;
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.6 : 0; this.master.connect(ctx.destination);
    const len = ctx.sampleRate * 2; this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    // motor: lav sagtann gjennom lavpass, med litt «dunk»
    this.engOsc = ctx.createOscillator(); this.engOsc.type = 'sawtooth'; this.engOsc.frequency.value = 48;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 9; const lfoG = ctx.createGain(); lfoG.gain.value = 0.35;
    const amp = ctx.createGain(); amp.gain.value = 0.65; lfo.connect(lfoG); lfoG.connect(amp.gain);
    this.engOsc.connect(lp); lp.connect(amp); amp.connect(this.engGain); this.engGain.connect(this.master);
    this.engOsc.start(); lfo.start();
    this.lfo = lfo;
    // betong: filtrert støy
    const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 700;
    this.pourGain = ctx.createGain(); this.pourGain.gain.value = 0;
    src.connect(bp); bp.connect(this.pourGain); this.pourGain.connect(this.master); src.start();
  },
  setOn(v) { this.on = v; store.set('sound', v); if (this.master) this.master.gain.setTargetAtTime(v ? 0.6 : 0, this.ctx.currentTime, 0.05); },
  engine(level) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engGain.gain.setTargetAtTime(level * 0.16, t, 0.25);
    this.engOsc.frequency.setTargetAtTime(44 + level * 26, t, 0.3);
    this.lfo.frequency.setTargetAtTime(7 + level * 7, t, 0.3);
  },
  pour(level) { if (this.ctx) this.pourGain.gain.setTargetAtTime(level * 0.22, this.ctx.currentTime, 0.15); },
  tone(f, dur, type, vol, slide, delay) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, freq, vol, type, delay) {
    if (!this.ctx || !this.on) return;
    const t = this.ctx.currentTime + (delay || 0);
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  },
  beep() { this.tone(1046, 0.16, 'square', 0.05); },
  horn() { this.tone(311, 0.32, 'square', 0.07); this.tone(392, 0.32, 'square', 0.06); },
  clank() { this.tone(880, 0.3, 'triangle', 0.14); this.tone(1320, 0.22, 'sine', 0.06, null, 0.02); },
  thud() { this.noise(0.3, 220, 0.6); this.tone(90, 0.3, 'sine', 0.35, 45); },
  dirt() { this.noise(0.45, 500, 0.35); },
  pop() { this.tone(520, 0.14, 'sine', 0.2, 1200); },
  swoosh() { this.noise(0.9, 1800, 0.18, 'bandpass'); },
  ding() { this.tone(1318, 0.5, 'sine', 0.12); this.tone(1760, 0.6, 'sine', 0.06, null, 0.05); },
  jingle() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, i === 5 ? 0.6 : 0.22, 'triangle', 0.16, null, i * 0.14)); }
};

// ---------- Stemme ----------
// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de finnes.
// Ellers leses teksten opp av enhetens egen norske stemme, hvis den har en.
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js.
const voiceKey = t => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.BP_VOICE || []), buf: {}, src: null, n: 0,
  has(text) { return this.have.has(voiceKey(text)); },
  // Henter og dekoder klippet første gang det trengs, og husker det etterpå.
  get(k) {
    if (!this.buf[k]) {
      this.buf[k] = fetch('voice/' + k + '.mp3')
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then(ab => new Promise((res, rej) => Snd.ctx.decodeAudioData(ab, res, rej)))
        .catch(e => { delete this.buf[k]; throw e; });
    }
    return this.buf[k];
  },
  play(text, onFail) {
    const id = ++this.n;
    this.get(voiceKey(text)).then(b => {
      if (id !== this.n || !Snd.ctx || !Snd.on) return;
      const s = Snd.ctx.createBufferSource(); s.buffer = b; s.connect(Snd.master); s.start();
      this.src = s;
    }).catch(() => { if (id === this.n) onFail(); });
  },
  stop() { this.n++; if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } }
};
const Voice = {
  on: store.get('voice', true), v: null,
  init() {
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices() || [];
      this.v = vs.find(v => /^nb/i.test(v.lang)) || vs.find(v => /^(no|nn)/i.test(v.lang)) || null;
      updateButtons();
    };
    pick();
    if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = pick;
  },
  available() { return !!this.v || Clips.have.size > 0; },
  say(text) {
    if (!this.on || !Snd.on) return;
    text = text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
    this.stop();
    if (Snd.ctx && Clips.has(text)) { Clips.play(text, () => this.tts(text)); return; }
    this.tts(text);
  },
  tts(text) {
    if (!this.v) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = this.v; u.lang = this.v.lang; u.rate = 0.92; u.pitch = 1.1;
      speechSynthesis.speak(u);
    } catch (e) { /* ingen stemme */ }
  },
  stop() { Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } }
};

// ---------- UI ----------
const $ = id => document.getElementById(id);
const hintEl = $('hint');
let lastHint = '';
function hint(text, speak) {
  if (text === lastHint) return;
  lastHint = text;
  hintEl.textContent = text;
  hintEl.classList.remove('pop'); void hintEl.offsetWidth; hintEl.classList.add('pop');
  if (speak !== false && text) Voice.say(speak || text);
}
function setStage(s) {
  S.stage = s;
  const order = ['grav', 'betong', 'kran', 'male', 'vindu'];
  const idx = order.indexOf(s);
  document.querySelectorAll('#stages span').forEach((el, i) => {
    el.classList.toggle('now', i === idx);
    el.classList.toggle('ok', idx < 0 ? s === 'ferdig' : i < idx);
  });
}
function show(id, v) { $(id).classList.toggle('hidden', !v); }
function updateButtons() {
  $('muteBtn').textContent = Snd.on ? '🔊 Lyd på' : '🔇 Lyd av';
  $('voiceBtn').textContent = Voice.on ? '🗣️ Stemme på' : '🤐 Stemme av';
  $('voiceBtn').classList.toggle('hidden', !Voice.available());
  const n = S.street.length;
  $('menuStreet').textContent = n ? `🏘️ Gata di har ${n} ${n === 1 ? 'bygg' : 'bygg'}` : '';
}

// ---------- Spillets gang ----------
function* waitTap(text, target, speak) {
  S.await = { target }; S.tapped = false; S.idle = 0;
  hint(text, speak);
  while (!S.tapped) S.idle += yield;
  S.await = null;
}
function* waitChoice() { S.choice = null; while (!S.choice) yield; const ch = S.choice; S.choice = null; return ch; }

function* drive(v, toX, speed) {
  const d = Math.abs(toX - v.x);
  if (d < 1) return;
  yield* tween(v, { x: toX }, Math.max(0.8, d / (speed || 150)), ease.io);
}

function* gameFlow() {
  for (;;) {
    S.plot = S.street.length;
    const P = plotX(S.plot);
    S.hole.fill(0); S.conc = 0; S.slabDry = 0; S.signOut = 0; S.b = null; S.critters = [];
    hint('');
    if (Math.abs(S.camX - (P + CAM_OFF)) > 5) {
      hint('På vei til en ny tomt …', false);
      yield* tween(S, { camX: P + CAM_OFF }, 3.2, ease.io);
    }
    const type = yield* chooseType();
    S.b = newBuilding(type);
    yield* digPhase();
    yield* concretePhase();
    yield* cranePhase();
    yield* paintPhase();
    yield* windowPhase();
    yield* finale();
  }
}

function* chooseType() {
  setStage(null);
  hint('Hva vil du bygge?');
  drawChoices();
  show('choose', true);
  const t = yield* waitChoice();
  show('choose', false);
  return t;
}

// --- 1. Grave ---
function holeAt(x) {
  const f = clamp((x + HOLE_W) / (2 * HOLE_W) * (NC - 1), 0, NC - 1);
  const i = Math.floor(f), j = Math.min(NC - 1, i + 1);
  return lerp(S.hole[i], S.hole[j], f - i);
}
const colX = i => -HOLE_W + (2 * HOLE_W) * i / (NC - 1);
const maxDepth = x => HOLE_D * clamp((HOLE_W - Math.abs(x)) / 16, 0, 1);
function* digGrow(cx, dur) {
  const from = Array.from(S.hole), to = from.map((d, i) => {
    const x = colX(i), w = clamp(1 - Math.abs(x - cx) / 40, 0, 1);
    return Math.min(maxDepth(x), d + HOLE_D * w * 1.02);
  });
  let t = 0;
  while (t < dur) {
    t += yield;
    const e = ease.io(Math.min(1, t / dur));
    for (let i = 0; i < NC; i++) S.hole[i] = lerp(from[i], to[i], e);
  }
}
const BED_DUMP = -415;
function* exArm(bx, by, curl, dur) { yield* tween(S.m.ex, { bx, by, curl }, dur, ease.io); }
function* digScoop(i) {
  const e = S.m.ex, d = S.m.dump, P = plotX(S.plot), cx = DIG[i], wx = P + cx;
  const lx = wx - e.x;
  const surf = holeAt(cx);
  yield* exArm(lx + 5, -80, -0.3, 1.2);
  yield* exArm(lx + 10, surf - 28, -0.5, 1.0);
  for (let k = 0; k < 8; k++) addPart('dirt', wx + rand(-20, 20), G + surf - 2, rand(-60, 60), rand(-160, -60));
  Snd.dirt();
  yield* par(exArm(lx - 30, surf - 18, 1.0, 1.3), digGrow(cx, 1.3));
  e.load = 1;
  yield* exArm(lx - 40, -175, 1.15, 1.1);
  yield* par(tween(e, { turn: 1 }, 1.5, ease.io), exArm(170, -195, 1.15, 1.5));
  const tlx = e.x - (P + BED_DUMP);
  yield* exArm(tlx, -175, 1.1, 0.8);
  yield* exArm(tlx, -170, -1.6, 0.7);
  e.load = 0;
  const bx = P + BED_DUMP;
  for (let k = 0; k < 14; k++) addPart('dirt', bx + rand(-25, 25), G - 140, rand(-30, 30), rand(-20, 40));
  Snd.dirt();
  yield* wait(0.45);
  d.load = Math.min(3, d.load + 1); d.bounce = 1; Snd.thud();
  yield* wait(0.35);
  yield* par(tween(e, { turn: 0 }, 1.5, ease.io), exArm(150, -130, 0, 1.5));
}
function* digPhase() {
  setStage('grav');
  const P = plotX(S.plot), e = S.m.ex, d = S.m.dump;
  e.x = P - 760; e.px = e.x; e.turn = 0; e.bx = 150; e.by = -130; e.curl = 0; e.load = 0;
  d.x = P - 1150; d.px = d.x; d.load = 0;
  hint('Her kommer gravemaskinen! 🚧', 'Her kommer gravemaskinen!');
  yield* par(drive(e, P - 245, 110), (function* () { yield* wait(1.6); yield* drive(d, P + BED_DUMP - 27, 140); })());
  for (let i = 0; i < DIG.length; i++) {
    if (i === 3) {
      yield* waitTap('Lastebilen er full! Trykk for å kjøre bort jorda 🚚', 'dump', 'Lastebilen er full! Trykk for å kjøre bort jorda.');
      hint('Brrrm! Lastebilen tømmer jorda …', false);
      yield* drive(d, P - 1250, 150);
      d.load = 0;
      yield* wait(0.6);
      yield* par(drive(d, P + BED_DUMP - 27, 140), drive(e, P - 215, 60));
    }
    yield* waitTap(i === 0 ? 'Trykk for å grave! ⛏️' : `Grav mer! ⛏️ (${i + 1} av ${DIG.length})`, 'ex', i === 0 ? 'Trykk for å grave et hull til grunnmuren!' : (i === 3 ? 'Grav mer!' : ''));
    hint(`Gravemaskinen graver … (${i + 1} av ${DIG.length})`, false);
    yield* digScoop(i);
  }
  yield* waitTap('Hullet er ferdig! Trykk for å kjøre bort maskinene 🚚', 'dump', 'Hullet er ferdig! Trykk for å kjøre bort maskinene.');
  hint('Ha det, gravemaskin! 👋', false);
  for (let i = 0; i < NC; i++) S.hole[i] = maxDepth(colX(i));
  yield* par(drive(d, P - 1300, 160), (function* () { yield* wait(0.5); yield* drive(e, P - 1250, 120); })());
}

// --- 2. Betong ---
const MIX_X = -258;
function chuteEnd(m) {
  const a = 0.55 + m.chute * 0.35;
  return [m.x + 112 + Math.cos(a) * 70, G - 62 + Math.sin(a) * 70];
}
const concLevelY = () => (G + HOLE_D) - S.conc * (HOLE_D + 6);
function* concretePhase() {
  setStage('betong');
  const P = plotX(S.plot), m = S.m.mixer;
  m.x = P - 1150; m.px = m.x; m.pour = 0; m.chute = 0;
  hint('Her kommer betongbilen! 🚛', 'Her kommer betongbilen. Den rygger. Pip, pip!');
  yield* drive(m, P + MIX_X, 130);
  const N = 4;
  for (let i = 0; i < N; i++) {
    yield* waitTap(i === 0 ? 'Trykk for å helle betong i hullet! 🪣' : `Mer betong! (${i + 1} av ${N})`, 'mixer', i === 0 ? 'Trykk for å helle betong i hullet!' : '');
    hint('Betongen renner ut …', false);
    m.drumSpeed = 4;
    yield* tween(m, { pour: 1 }, 0.4);
    yield* par(tween(S, { conc: (i + 1) / N }, 2.6, ease.lin), (function* () { yield* tween(m, { chute: 1 }, 1.3); yield* tween(m, { chute: 0 }, 1.3); })());
    yield* tween(m, { pour: 0 }, 0.4);
    m.drumSpeed = 1;
  }
  hint('Grunnmuren tørker i sola ☀️', 'Grunnmuren tørker i sola.');
  yield* par(tween(S, { slabDry: 1 }, 2.2, ease.lin), drive(m, P - 1250, 130), (function* () {
    for (let k = 0; k < 10; k++) { addPart('spark', P + rand(-110, 110), SLAB + rand(-4, 30), 0, 0); yield* wait(0.2); }
  })());
  Snd.ding();
}

// --- 3. Kran ---
const CRANE_X = 290, FLAT_X = 530;
const cranePivot = cr => [cr.x + 58, G - 102 - cr.out * 6];
function craneTip(cr) { const [px, py] = cranePivot(cr); return [px + cr.rx, py + cr.ry]; }
function craneHook(cr) {
  const [tx, ty] = craneTip(cr);
  return [tx + Math.sin(cr.th) * cr.rope, ty + Math.cos(cr.th) * cr.rope];
}
function* tipTo(wx, wy, dur) {
  const cr = S.m.crane, [px, py] = cranePivot(cr);
  yield* tween(cr, { rx: wx - px, ry: wy - py }, dur, ease.io);
}
function* flatCycle(k) {
  const f = S.m.flat, P = plotX(S.plot), T = TYPES[S.b.type];
  f.ready = false;
  if (f.x < P + 1000) yield* drive(f, P + 1180, 170);
  if (k >= T.pieces.length) return;
  f.piece = T.pieces[k];
  yield* wait(0.3);
  yield* drive(f, P + FLAT_X, 150);
  f.ready = true;
}
const PIECE_NAMES = {
  hus: ['første etasje', 'andre etasje', 'taket', 'pipa'],
  hoyhus: ['første etasje', 'andre etasje', 'tredje etasje', 'fjerde etasje', 'taket', 'antennen'],
  lave: ['veggen', 'taket', 'værhanen'],
  butikk: ['butikken', 'markisen', 'andre etasje', 'taket', 'skiltet'],
  fyrtarn: ['den nederste delen', 'den midterste delen', 'den øverste delen', 'balkongen', 'lyktehuset', 'kuppelen']
};
const ARRIVE = {
  hus: 'Her kommer familien som skal bo her!', hoyhus: 'Her kommer familien som skal bo her!', lave: 'Her kommer bondefamilien!',
  butikk: 'Her kommer de første kundene!', fyrtarn: 'Her kommer fyrvokteren!'
};
const DONE_WORD = { hus: 'Huset', hoyhus: 'Høyhuset', lave: 'Låven', butikk: 'Butikken', fyrtarn: 'Fyrtårnet' };
function* liftPiece(i) {
  const cr = S.m.crane, f = S.m.flat, P = plotX(S.plot), b = S.b, T = TYPES[b.type], p = T.pieces[i];
  const bedX = f.x + 25;
  const pickHook = (G - 48) - p.h - p.sling;
  const tgtHook = SLAB - p.by - p.h - p.sling;
  const tipY = Math.min(G - 290, tgtHook - 70, pickHook - 70);
  yield* tipTo(bedX + p.dx * 0, tipY, 1.8);
  yield* tween(cr, { rope: pickHook - tipY }, 1.5);
  Snd.clank(); cr.carry = p; f.piece = null;
  yield* wait(0.5);
  yield* tween(cr, { rope: pickHook - tipY - 80 }, 1.4);
  spawn(flatCycle(i + 1));
  yield* tipTo(P + p.dx, tipY, 3.0);
  cr.damp = 6;
  yield* tween(cr, { rope: tgtHook - tipY - 30 }, 1.4);
  yield* tween(cr, { rope: tgtHook - tipY }, 1.3, ease.out);
  cr.th = 0; cr.om = 0;
  cr.carry = null; b.n = i + 1; b.landT = 0;
  Snd.thud();
  const yb = SLAB - p.by;
  for (let k = 0; k < 10; k++) addPart('dust', P + p.dx + rand(-p.w / 2, p.w / 2), yb + rand(-4, 2), rand(-30, 30), rand(-30, -5));
  yield* wait(0.4);
  cr.damp = 1.5;
  yield* tween(cr, { rope: Math.max(30, cr.rope - 90) }, 1.2);
}
function* cranePhase() {
  setStage('kran');
  const P = plotX(S.plot), cr = S.m.crane, f = S.m.flat, T = TYPES[S.b.type];
  Object.assign(cr, { x: P + 1200, px: P + 1200, out: 0, rx: -236, ry: 10, rope: 34, th: 0, om: 0, carry: null, ptx: null });
  f.x = P + 1300; f.px = f.x; f.piece = null; f.ready = false;
  hint('Her kommer kranbilen! 🏗️', 'Her kommer kranbilen!');
  yield* drive(cr, P + CRANE_X, 120);
  spawn(flatCycle(0));
  hint('Kranen gjør seg klar …', false);
  yield* tween(cr, { out: 1 }, 1.3);
  Snd.clank();
  yield* tween(cr, { rx: -110, ry: -250 }, 1.8);
  for (let i = 0; i < T.pieces.length; i++) {
    if (!f.ready) { hint('Lastebilen henter mer …', false); yield* until(() => f.ready); }
    const name = PIECE_NAMES[S.b.type][i];
    yield* waitTap(`Trykk på kranen – løft ${name}! 🏗️`, 'crane', `Trykk på kranen, og løft ${name}!`);
    hint(`Kranen løfter ${name} …`, false);
    yield* liftPiece(i);
  }
  hint('Så fint! Kranen kjører hjem 👋', 'Så fint! Kranen kjører hjem.');
  yield* tween(cr, { rx: -236, ry: 10, rope: 34 }, 1.8);
  yield* tween(cr, { out: 0 }, 1.0);
  yield* drive(cr, P + 1250, 130);
}

// --- 4. Male ---
function* paintPhase() {
  setStage('male');
  const b = S.b;
  hint('Velg en farge til bygget! 🎨', 'Hvilken farge skal bygget ha? Trykk på en malingsbøtte!');
  show('palette', true); show('paintOk', false);
  document.querySelectorAll('.paint').forEach(el => el.classList.remove('sel'));
  let painted = false;
  for (;;) {
    const ch = yield* waitChoice();
    if (ch === 'ok') { if (painted) break; continue; }
    if (!ch.startsWith('#')) continue;
    b.prevColor = b.paint >= 1 ? b.color : (b.prevColor || null);
    b.color = ch; b.paint = 0;
    Snd.swoosh();
    hint('Maler … 🖌️', false);
    yield* tween(b, { paint: 1 }, 2.0, ease.lin);
    if (!painted) { painted = true; show('paintOk', true); }
    hint('Fint! Trykk ✓ når du er fornøyd – eller prøv en annen farge', painted ? '' : false);
  }
  show('palette', false);
}

// --- 5. Vinduer ---
function slotPos(s) {
  const P = plotX(S.plot);
  return [P + s.x, SLAB - s.y - s.h / 2];
}
function placeSlot(k) {
  const b = S.b;
  if (b.win[k] >= 0) return;
  b.win[k] = S.t;
  Snd.pop();
  const [x, y] = slotPos(TYPES[b.type].slots[k]);
  for (let i = 0; i < 6; i++) addPart('spark', x + rand(-14, 14), y + rand(-14, 14), 0, 0);
}
function* windowPhase() {
  setStage('vindu');
  const b = S.b, T = TYPES[b.type];
  b.showSlots = true;
  S.await = { target: 'slot' };
  S.idle = 0;
  hint('Trykk på bygget for å sette inn vinduer og dør! 🪟', 'Trykk på bygget for å sette inn vinduer og dør!');
  while (b.win.some(w => w < 0)) {
    const left = b.win.filter(w => w < 0).length;
    if (left < T.slots.length) hint(`Flere vinduer! (${left} igjen)`, false);
    S.idle += yield;
  }
  S.await = null;
  b.showSlots = false;
  hint('Alle vinduene er på plass! ✨', false);
  yield* wait(0.8);
}

// --- 6. Ferdig ---
const CRITTERS = [
  { kind: 'bjorn', s: 1.0 }, { kind: 'kanin', s: 0.95 }, { kind: 'katt', s: 0.7 }
];
function* finale() {
  setStage('ferdig');
  const b = S.b, P = plotX(S.plot), T = TYPES[b.type];
  hint('Lyset skrus på … 💡', false);
  for (let k = 0; k < T.slots.length; k++) { b.litN = k + 1; Snd.tone(700 + k * 60, 0.12, 'sine', 0.08); yield* wait(0.12); }
  b.flowers = makeFlowers(b.seed).map(f => Object.assign(f, { s: 0 }));
  yield* par(tween(b, { tree: 1 }, 1.6, ease.back), tween(S, { signOut: 1 }, 0.8), (function* () {
    for (const fl of b.flowers) { spawn(tween(fl, { s: 1 }, 0.5, ease.back)); Snd.pop(); yield* wait(0.18); }
  })());
  const door = T.door, doorX = P + door.x;
  S.critters = (b.type === 'fyrtarn' ? CRITTERS.slice(0, 1) : CRITTERS).map((cd, i) => ({ kind: cd.kind, s: cd.s, x: P - 640 - i * 70, a: 1, walk: 0 }));
  hint(ARRIVE[b.type].replace(' som skal bo her', '') + (b.type === 'fyrtarn' ? ' 🐻' : ' 🐻🐰🐱'), ARRIVE[b.type]);
  yield* tween(b, { doorOpen: 1 }, 0.6);
  yield* par(...S.critters.map((cr, i) => (function* () {
    yield* wait(i * 0.9);
    yield* tween(cr, { x: doorX }, Math.abs(doorX - cr.x) / 95, ease.lin);
    yield* tween(cr, { a: 0 }, 0.5);
  })()));
  yield* tween(b, { doorOpen: 0 }, 0.5);
  b.done = true;
  S.street.push({ type: b.type, color: b.color, seed: b.seed });
  store.set('street', S.street);
  Snd.jingle();
  for (let k = 0; k < 80; k++) addPart('confetti', P + rand(-260, 260), rand(-40, 120), rand(-60, 60), rand(20, 120));
  const word = DONE_WORD[T.id];
  hint(`${word} er ferdig! 🎉`, `Hurra! ${word} er ferdig!`);
  $('done').querySelector('.banner-text').textContent = `${word} er ferdig! 🎉`;
  show('done', true);
  for (;;) { const ch = yield* waitChoice(); if (ch === 'more') break; }
  show('done', false);
  S.critters = [];
}

// ---------- Partikler ----------
function addPart(kind, x, y, vx, vy) {
  const p = { kind, x, y, vx, vy, life: 0, max: 1, r: 4, col: '#7a5230', rot: rand(0, TAU), vr: rand(-6, 6) };
  if (kind === 'dirt') { p.max = 1.1; p.r = rand(3, 7); p.col = Math.random() < 0.5 ? '#7a5230' : '#94673d'; }
  else if (kind === 'dust') { p.max = 1.2; p.r = rand(6, 12); p.col = '#d9cbb3'; }
  else if (kind === 'spark') { p.max = 0.9; p.r = rand(5, 9); p.col = '#fff5a8'; }
  else if (kind === 'confetti') { p.max = 4; p.r = rand(4, 7); p.col = ['#E0483E', '#F5C531', '#3E80DA', '#4DAE5A', '#EE86B8', '#9A6BD6'][Math.floor(rand(0, 6))]; }
  else if (kind === 'smoke') { p.max = 3.2; p.r = rand(6, 9); p.col = '#e8e8ee'; }
  else if (kind === 'exhaust') { p.max = 1.0; p.r = rand(3, 5); p.col = '#9a9aa6'; }
  S.parts.push(p);
}
function updateParts(dt) {
  for (const p of S.parts) {
    p.life += dt;
    if (p.kind === 'dirt') { p.vy += 700 * dt; }
    else if (p.kind === 'dust') { p.vx *= 0.96; p.vy *= 0.96; p.r += 10 * dt; }
    else if (p.kind === 'confetti') { p.vy = Math.min(p.vy + 200 * dt, 90); p.vx = Math.sin(p.life * 3 + p.rot) * 40; p.rot += p.vr * dt; if (p.y > G - 2) { p.vy = 0; p.vx = 0; p.y = G - 2; } }
    else if (p.kind === 'smoke') { p.vy = -22; p.vx = 10 + Math.sin(p.life * 2) * 6; p.r += 5 * dt; }
    else if (p.kind === 'exhaust') { p.vy -= 30 * dt; p.r += 8 * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.kind === 'dirt' && p.y > G + 60) p.life = p.max;
  }
  S.parts = S.parts.filter(p => p.life < p.max);
}
function drawParts() {
  for (const p of S.parts) {
    const a = 1 - p.life / p.max;
    c.globalAlpha = p.kind === 'confetti' ? Math.min(1, a * 3) : p.kind === 'dirt' ? 1 : a * (p.kind === 'smoke' ? 0.75 : 0.9);
    c.fillStyle = p.col;
    if (p.kind === 'dirt' || p.kind === 'confetti') {
      c.save(); c.translate(p.x, p.y); c.rotate(p.rot + p.life * p.vr * 0.3);
      c.fillRect(-p.r, -p.r * (p.kind === 'confetti' ? 0.5 : 0.8), p.r * 2, p.r * (p.kind === 'confetti' ? 1 : 1.6));
      c.restore();
    } else if (p.kind === 'spark') {
      star(p.x, p.y - p.life * 20, p.r * (0.5 + a));
    } else { circ(c, p.x, p.y, p.r); c.fill(); }
  }
  c.globalAlpha = 1;
}
function star(x, y, r) {
  c.beginPath();
  for (let i = 0; i < 8; i++) { const rr_ = i % 2 ? r * 0.4 : r, a = i * Math.PI / 4; c.lineTo(x + Math.cos(a) * rr_, y + Math.sin(a) * rr_); }
  c.closePath(); c.fill();
}

// ---------- Tegning: bakgrunn ----------
const clouds = Array.from({ length: 7 }, (_, i) => ({ x: i * 420 + rand(0, 200), y: rand(40, 170), s: rand(0.7, 1.3), v: rand(4, 9) }));
function drawSky() {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7CC6F5'); g.addColorStop(0.75, '#D9F1FF'); g.addColorStop(1, '#F1FAFF');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function worldTransform() {
  c.setTransform(DPR * SC, 0, 0, DPR * SC, DPR * (W / 2 - S.camX * SC), DPR * OFFY);
}
function viewLeft() { return S.camX - W / 2 / SC; }
function viewRight() { return S.camX + W / 2 / SC; }
function viewTop() { return -OFFY / SC; }
function drawBackdrop() {
  const L = viewLeft(), R = viewRight(), T = viewTop();
  // sol (følger kameraet litt)
  const sx = L + (R - L) * 0.12 + 40, sy = Math.max(T + 70, 70);
  c.fillStyle = 'rgba(255,240,170,.35)'; circ(c, sx, sy, 62); c.fill();
  c.fillStyle = '#FFE66B'; circ(c, sx, sy, 44); c.fill();
  // skyer
  for (const cl of clouds) {
    const span = 3000, base = S.camX * 0.85;
    const x = ((cl.x + S.t * cl.v - base) % span + span) % span - span / 2 + S.camX;
    c.fillStyle = 'rgba(255,255,255,.92)';
    const s = cl.s;
    ell(c, x, cl.y, 50 * s, 22 * s); c.fill();
    ell(c, x - 34 * s, cl.y + 6 * s, 30 * s, 16 * s); c.fill();
    ell(c, x + 30 * s, cl.y - 8 * s, 32 * s, 22 * s); c.fill();
  }
  // åser langt borte (parallakse)
  hills(0.75, '#A8D8B9', 330, 70, 0.0021, 1);
  hills(0.55, '#86C99A', 372, 55, 0.0034, 2);
  // trær i bakgrunnen
  const off = S.camX * 0.35;
  for (let i = Math.floor((L - off) / 140) - 1; i < (R - off) / 140 + 1; i++) {
    const x = i * 140 + off + hash(i) * 60, h = 40 + hash(i + 9) * 30;
    c.fillStyle = '#6B4A2E'; c.fillRect(x - 3, G - 30 - h * 0.3, 6, h * 0.3 + 30);
    c.fillStyle = hash(i + 3) < 0.5 ? '#5DAA5E' : '#4E9B56';
    ell(c, x, G - 30 - h * 0.55, 22, h * 0.5); c.fill();
  }
}
function hills(par_, col, base, amp, freq, seed) {
  const L = viewLeft(), R = viewRight();
  const off = S.camX * par_;
  c.fillStyle = col; c.beginPath(); c.moveTo(L - 10, G);
  for (let x = L - 10; x <= R + 10; x += 20) {
    const u = x - off;
    c.lineTo(x, base - amp * (0.55 * Math.sin(u * freq + seed) + 0.3 * Math.sin(u * freq * 2.3 + seed * 3) + 0.15 * Math.sin(u * freq * 5.1)));
  }
  c.lineTo(R + 10, G); c.closePath(); c.fill();
}
function drawGround() {
  const L = viewLeft() - 10, R = viewRight() + 10;
  const bottom = (H - OFFY) / SC + 10;
  c.fillStyle = '#A47548'; c.fillRect(L, G, R - L, bottom - G);
  c.fillStyle = '#8F6339'; c.fillRect(L, G + 70, R - L, bottom - G - 70);
  // steiner i jorda
  for (let i = Math.floor(L / 60); i < R / 60; i++) {
    const x = i * 60 + hash(i) * 40, y = G + 22 + hash(i + 77) * 110;
    if (Math.abs(((x % PLOT) + PLOT) % PLOT) < HOLE_W + 10 || Math.abs((((x % PLOT) + PLOT) % PLOT) - PLOT) < HOLE_W + 10) { if (y < G + HOLE_D + 12) continue; }
    c.fillStyle = hash(i + 5) < 0.5 ? '#B98D63' : '#7E5733';
    ell(c, x, y, 5 + hash(i + 2) * 6, 3 + hash(i + 4) * 4); c.fill();
  }
}
function drawGrass() {
  const L = viewLeft() - 10, R = viewRight() + 10;
  c.fillStyle = '#6CC25A'; c.fillRect(L, G - 2, R - L, 12);
  c.fillStyle = '#58AE48'; c.fillRect(L, G + 8, R - L, 4);
  c.fillStyle = '#7ED36A';
  for (let i = Math.floor(L / 18); i < R / 18; i++) {
    const x = i * 18 + hash(i) * 8;
    c.beginPath(); c.moveTo(x - 3, G); c.lineTo(x, G - 6 - hash(i + 1) * 5); c.lineTo(x + 3, G); c.fill();
  }
}

// ---------- Tegning: tomt, hull, grunnmur ----------
function holePath(P) {
  c.beginPath(); c.moveTo(P - HOLE_W, G - 3);
  for (let i = 0; i < NC; i++) c.lineTo(P + colX(i), G + Math.max(0, S.hole[i]) );
  c.lineTo(P + HOLE_W, G - 3); c.closePath();
}
function drawFoundation(P, dry) {
  // grunnmur under bakken + såle over bakken
  const col = mix('#8D9096', '#C4C7CC', dry);
  c.fillStyle = col;
  c.beginPath(); c.moveTo(P - HOLE_W, G); c.lineTo(P + HOLE_W, G); c.lineTo(P + HOLE_W - 16, G + HOLE_D); c.lineTo(P - HOLE_W + 16, G + HOLE_D); c.closePath(); c.fill();
  c.fillRect(P - HOLE_W, SLAB, HOLE_W * 2, G - SLAB + 2);
  c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(P - HOLE_W, G + 2, HOLE_W * 2, 3);
  c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(P - HOLE_W, SLAB, HOLE_W * 2, 2);
}
function drawSite(P) {
  // hull
  const dug = S.hole.some(d => d > 0.5);
  if (S.conc >= 1) { drawFoundation(P, S.slabDry); return; }
  if (dug) {
    c.fillStyle = '#6E4A2A'; holePath(P); c.fill();
    c.fillStyle = 'rgba(0,0,0,.12)';
    c.beginPath(); c.moveTo(P - HOLE_W, G); for (let i = 0; i < NC; i++) c.lineTo(P + colX(i), G + Math.max(0, S.hole[i] * 0.35)); c.lineTo(P + HOLE_W, G); c.fill();
  } else {
    // markering for huset: pinner og snor
    c.strokeStyle = '#E0483E'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(P - HOLE_W, G - 14); c.lineTo(P + HOLE_W, G - 14); c.stroke();
    c.fillStyle = '#C99A5B'; c.fillRect(P - HOLE_W - 3, G - 22, 6, 24); c.fillRect(P + HOLE_W - 3, G - 22, 6, 24);
  }
  if (S.conc > 0) {
    c.save(); holePath(P); c.clip();
    const y = concLevelY();
    c.fillStyle = '#9A9DA3'; c.fillRect(P - HOLE_W - 2, y, HOLE_W * 2 + 4, G + HOLE_D + 10 - y);
    c.fillStyle = 'rgba(255,255,255,.25)';
    for (let k = 0; k < 6; k++) { ell(c, P - 100 + k * 40 + Math.sin(S.t * 2 + k) * 6, y + 2, 10, 2); c.fill(); }
    c.restore();
    if (y < G) { c.fillStyle = '#9A9DA3'; c.fillRect(P - HOLE_W, y, HOLE_W * 2, G - y + 1); }
  }
}
function drawSign(P) {
  if (S.signOut >= 1) return;
  c.save(); c.translate(P + 196, G); c.globalAlpha = 1 - S.signOut; c.scale(1, 1 - S.signOut);
  c.fillStyle = '#6B4A2E'; c.fillRect(-26, -54, 5, 54); c.fillRect(21, -54, 5, 54);
  rr(c, -36, -82, 72, 34, 6); c.fillStyle = '#F5C531'; c.fill();
  c.strokeStyle = '#2b2140'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#2b2140'; c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('BYGGE-', 0, -71); c.fillText('PLASS', 0, -58);
  c.restore();
  // kjegler
  cone(P + 146, G);
}
function cone(x, y) {
  c.fillStyle = '#FF7A1A';
  c.beginPath(); c.moveTo(x - 9, y); c.lineTo(x - 3, y - 26); c.lineTo(x + 3, y - 26); c.lineTo(x + 9, y); c.fill();
  c.fillStyle = '#fff'; c.fillRect(x - 6.5, y - 15, 13, 4);
  c.fillStyle = '#E2620C'; c.fillRect(x - 12, y - 3, 24, 4);
}

// ---------- Tegning: bygg ----------
function wallPath(p, x0, base) {
  const w = p.w, h = p.h;
  c.beginPath();
  if (p.k === 'gable') { c.moveTo(x0 - w / 2 + 14, base); c.lineTo(x0, base - h + 10); c.lineTo(x0 + w / 2 - 14, base); }
  else if (p.k === 'gambrel') { c.moveTo(x0 - w / 2 + 12, base); c.lineTo(x0 - w / 2 + 30, base - h * 0.55); c.lineTo(x0, base - h + 10); c.lineTo(x0 + w / 2 - 30, base - h * 0.55); c.lineTo(x0 + w / 2 - 12, base); }
  else c.rect(x0 - w / 2, base - h, w, h);
  c.closePath();
}
const FRONT_KINDS = new Set(['flat', 'awning', 'sign', 'gallery', 'lamp', 'dome']);
function drawPiece(p, x0, base, col, T, pass) {
  // pass: 'wall' = bare veggflater (de som males), 'rest' = tak, pipe osv.
  const w = p.w, h = p.h;
  if (p.k === 'wall') {
    if (pass !== 'wall') return;
    c.fillStyle = col; c.fillRect(x0 - w / 2, base - h, w, h);
    c.fillStyle = 'rgba(0,0,0,.07)';
    for (let y = base - h + 9; y < base - 2; y += 9) c.fillRect(x0 - w / 2, y, w, 1.5);
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(x0 - w / 2, base - h, 6, h); c.fillRect(x0 + w / 2 - 6, base - h, 6, h);
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x0 - w / 2, base - 4, w, 4);
    c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(x0 - w / 2, base - h, w, 3);
  } else if (p.k === 'tower') {
    if (pass !== 'wall') return;
    const w2 = p.w2;
    const path = () => { c.beginPath(); c.moveTo(x0 - w / 2, base); c.lineTo(x0 - w2 / 2, base - h); c.lineTo(x0 + w2 / 2, base - h); c.lineTo(x0 + w / 2, base); c.closePath(); };
    path(); c.fillStyle = col; c.fill();
    c.save(); path(); c.clip();
    c.fillStyle = 'rgba(255,255,255,.88)'; c.fillRect(x0 - w / 2, base - h * 0.68, w, h * 0.36);   // hvit stripe
    c.fillStyle = 'rgba(0,0,0,.1)'; c.fillRect(x0 + w2 / 2 - 22, base - h, 30, h);                // skygge
    c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x0 - w / 2, base - 4, w, 4);
    c.restore();
  } else if (p.k === 'gable' || p.k === 'gambrel') {
    if (pass === 'wall') {
      c.fillStyle = col; wallPath(p, x0, base); c.fill();
      c.save(); wallPath(p, x0, base); c.clip();
      c.fillStyle = 'rgba(0,0,0,.07)'; for (let y = base - h; y < base; y += 9) c.fillRect(x0 - w / 2, y, w, 1.5);
      c.restore();
    } else {
      c.strokeStyle = T.roof; c.lineWidth = 18; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath();
      if (p.k === 'gable') { c.moveTo(x0 - w / 2, base + 2); c.lineTo(x0, base - h + 2); c.lineTo(x0 + w / 2, base + 2); }
      else { c.moveTo(x0 - w / 2, base + 2); c.lineTo(x0 - w / 2 + 22, base - h * 0.56); c.lineTo(x0, base - h + 2); c.lineTo(x0 + w / 2 - 22, base - h * 0.56); c.lineTo(x0 + w / 2, base + 2); }
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 4; c.stroke();
      c.lineCap = 'butt';
    }
  } else if (pass === (FRONT_KINDS.has(p.k) ? 'rest' : 'back')) {
    if (p.k === 'flat') {
      c.fillStyle = T.roof; rr(c, x0 - w / 2, base - h, w, h, 3); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x0 - w / 2, base - h, w, 3);
    } else if (p.k === 'awning') {
      // stripete markise med buede kanter
      const n = 8, sw = w / n;
      for (let i = 0; i < n; i++) {
        c.fillStyle = i % 2 ? '#FFFFFF' : '#E0483E';
        c.beginPath(); c.moveTo(x0 - w / 2 + i * sw, base - h); c.lineTo(x0 - w / 2 + (i + 1) * sw, base - h);
        c.lineTo(x0 - w / 2 + (i + 1) * sw, base - 6); c.arc(x0 - w / 2 + (i + 0.5) * sw, base - 6, sw / 2, 0, Math.PI); c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x0 - w / 2, base - h, w, 4);
    } else if (p.k === 'sign') {
      c.fillStyle = '#5A5E68'; c.fillRect(x0 - 40, base - 8, 6, 8); c.fillRect(x0 + 34, base - 8, 6, 8);
      rr(c, x0 - w / 2, base - h, w, h - 6, 8); c.fillStyle = '#FFF6DA'; c.fill();
      c.strokeStyle = '#E0483E'; c.lineWidth = 3; c.stroke();
      c.fillStyle = '#E0483E'; c.font = 'bold 19px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BUTIKK', x0, base - h / 2 - 2);
    } else if (p.k === 'gallery') {
      c.fillStyle = T.roof; rr(c, x0 - w / 2, base - 6, w, 6, 2); c.fill();
      c.strokeStyle = T.roof; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x0 - w / 2, base - h); c.lineTo(x0 + w / 2, base - h);
      for (let x = x0 - w / 2; x <= x0 + w / 2 + 0.1; x += 11) { c.moveTo(x, base - h); c.lineTo(x, base - 6); }
      c.stroke();
    } else if (p.k === 'lamp') {
      c.fillStyle = T.roof; c.fillRect(x0 - w / 2, base - h, 5, h); c.fillRect(x0 + w / 2 - 5, base - h, 5, h);
      c.fillRect(x0 - w / 2, base - 5, w, 5);
    } else if (p.k === 'dome') {
      c.fillStyle = T.roof;
      c.beginPath(); c.moveTo(x0 - w / 2, base); c.quadraticCurveTo(x0 - w / 2, base - h, x0, base - h); c.quadraticCurveTo(x0 + w / 2, base - h, x0 + w / 2, base); c.closePath(); c.fill();
      c.fillRect(x0 - 2, base - h - 12, 4, 12); circ(c, x0, base - h - 13, 4); c.fill();
      c.fillStyle = 'rgba(255,255,255,.2)'; ell(c, x0 - w * 0.2, base - h * 0.55, 8, 5, -0.5); c.fill();
    } else if (p.k === 'chimney') {
      c.fillStyle = '#A84B3B'; c.fillRect(x0 - w / 2, base - h, w, h);
      c.fillStyle = 'rgba(0,0,0,.15)';
      for (let y = base - h + 8; y < base; y += 8) c.fillRect(x0 - w / 2, y, w, 1.5);
      c.fillStyle = '#4A4048'; c.fillRect(x0 - w / 2 - 3, base - h - 5, w + 6, 7);
    } else if (p.k === 'antenna') {
      c.fillStyle = '#7A808A'; c.fillRect(x0 - 2, base - h, 4, h);
      c.fillRect(x0 - 12, base - h + 10, 24, 3); c.fillRect(x0 - 8, base - h + 20, 16, 3);
      c.fillStyle = '#E0483E'; circ(c, x0, base - h - 2, 5); c.fill();
      if (Math.sin(S.t * 4) > 0) { c.fillStyle = 'rgba(255,90,80,.35)'; circ(c, x0, base - h - 2, 10); c.fill(); }
    } else if (p.k === 'vane') {
      c.fillStyle = '#3A3440'; c.fillRect(x0 - 1.5, base - h, 3, h);
      c.fillRect(x0 - 14, base - h + 22, 28, 2.5);
      // hane
      c.fillStyle = '#3A3440';
      ell(c, x0, base - h + 6, 9, 6); c.fill();
      c.beginPath(); c.moveTo(x0 - 7, base - h + 4); c.lineTo(x0 - 16, base - h - 6); c.lineTo(x0 - 10, base - h + 8); c.fill();
      circ(c, x0 + 8, base - h - 1, 4); c.fill();
      c.fillStyle = '#E0483E'; c.fillRect(x0 + 6, base - h - 7, 4, 3);
    }
  }
}
function drawSlot(s, x, yb, b, k, mode) {
  // mode: 'ghost' = stiplet omriss før det er satt inn
  const w = s.w, h = s.h, y = yb - h;
  if (mode === 'ghost') {
    const a = 0.45 + 0.35 * Math.sin(S.t * 5 + k);
    c.strokeStyle = `rgba(255,255,255,${a})`; c.lineWidth = 3; c.setLineDash([6, 5]);
    if (s.k === 'round') { circ(c, x, y + h / 2, w / 2); c.stroke(); } else { c.strokeRect(x - w / 2, y, w, h); }
    c.setLineDash([]);
    return;
  }
  let sc = 1;
  const age = S.t - b.win[k];
  if (b.win[k] >= 0 && age < 0.45) sc = ease.back(clamp(age / 0.45, 0, 1));
  c.save(); c.translate(x, y + h / 2); c.scale(sc, sc); c.translate(-x, -(y + h / 2));
  const lit = k < b.litN;
  const glass = lit ? '#FFE48A' : '#A9DDF7';
  if (s.k === 'door') {
    c.fillStyle = '#fff'; c.fillRect(x - w / 2 - 3, y - 3, w + 6, h + 3);
    c.fillStyle = '#8A5A33'; c.fillRect(x - w / 2, y, w, h);
    if (b.doorOpen > 0) { c.fillStyle = '#3B2A22'; c.fillRect(x - w / 2, y, w * b.doorOpen, h); }
    c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x - w / 2 + 5, y + 6, w - 10, h * 0.35); c.fillRect(x - w / 2 + 5, y + h * 0.5, w - 10, h * 0.4);
    c.fillStyle = '#F5C531'; circ(c, x + w / 2 - 7, y + h * 0.55, 2.6); c.fill();
    c.fillStyle = glass; c.fillRect(x - 6, y + 8, 12, 9);
  } else if (s.k === 'barn') {
    c.fillStyle = '#fff'; c.fillRect(x - w / 2 - 4, y - 4, w + 8, h + 4);
    c.fillStyle = '#7A4A2B'; c.fillRect(x - w / 2, y, w, h);
    if (b.doorOpen > 0) { c.fillStyle = '#3B2A22'; c.fillRect(x - w / 2 * b.doorOpen, y, w * b.doorOpen, h); }
    c.strokeStyle = '#fff'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h);
    c.moveTo(x - w / 2, y); c.lineTo(x, y + h); c.moveTo(x, y); c.lineTo(x - w / 2, y + h);
    c.moveTo(x + w / 2, y); c.lineTo(x, y + h); c.moveTo(x, y); c.lineTo(x + w / 2, y + h);
    c.stroke();
  } else if (s.k === 'hay') {
    c.fillStyle = '#fff'; c.fillRect(x - w / 2 - 3, y - 3, w + 6, h + 6);
    c.fillStyle = lit ? '#FFE48A' : '#7A4A2B'; c.fillRect(x - w / 2, y, w, h);
    c.strokeStyle = '#fff'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y + h); c.moveTo(x + w / 2, y); c.lineTo(x - w / 2, y + h); c.stroke();
  } else if (s.k === 'shop') {
    c.fillStyle = '#fff'; c.fillRect(x - w / 2 - 4, y - 4, w + 8, h + 8);
    c.fillStyle = lit ? '#FFF1C2' : '#A9DDF7'; c.fillRect(x - w / 2, y, w, h);
    // hyller med varer
    c.fillStyle = '#C8923F'; c.fillRect(x - w / 2, y + h * 0.48, w, 3); c.fillRect(x - w / 2, y + h - 4, w, 4);
    const goods = ['#E0483E', '#F5C531', '#4DAE5A', '#F28C38', '#EE86B8', '#9A6BD6'];
    for (let i = 0; i < 7; i++) { c.fillStyle = goods[i % 6]; circ(c, x - w / 2 + 9 + i * 15, y + h * 0.48 - 6, 5.5); c.fill(); }
    for (let i = 0; i < 5; i++) { c.fillStyle = goods[(i + 3) % 6]; rr(c, x - w / 2 + 8 + i * 20, y + h - 18, 13, 14, 2); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(x - w / 2 + 4, y + h * 0.4); c.lineTo(x - w / 2 + 4, y + 4); c.lineTo(x - w / 2 + 30, y + 4); c.fill();
  } else if (s.k === 'lamp') {
    c.fillStyle = lit ? '#FFF3A0' : '#BFE6FA'; c.fillRect(x - w / 2, y, w, h);
    c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x - w / 2 + 14, y, 3, h); c.fillRect(x + w / 2 - 17, y, 3, h);
    c.fillStyle = lit ? '#FFD23F' : '#E8C25A'; circ(c, x, y + h * 0.55, 9); c.fill();
    c.fillStyle = '#7A7E88'; c.fillRect(x - 6, y + h - 6, 12, 6);
  } else if (s.k === 'round') {
    c.fillStyle = '#fff'; circ(c, x, y + h / 2, w / 2 + 3); c.fill();
    c.fillStyle = glass; circ(c, x, y + h / 2, w / 2); c.fill();
    c.fillStyle = '#fff'; c.fillRect(x - w / 2, y + h / 2 - 1.5, w, 3); c.fillRect(x - 1.5, y, 3, h);
  } else {
    c.fillStyle = '#fff'; c.fillRect(x - w / 2 - 3, y - 3, w + 6, h + 6);
    c.fillStyle = glass; c.fillRect(x - w / 2, y, w, h);
    if (lit) { c.fillStyle = 'rgba(224,72,62,.55)'; c.fillRect(x - w / 2, y, 6, h); c.fillRect(x + w / 2 - 6, y, 6, h); }
    else { c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.moveTo(x - w / 2 + 3, y + h - 4); c.lineTo(x - w / 2 + 3, y + 3); c.lineTo(x - w / 2 + 12, y + 3); c.fill(); }
    c.fillStyle = '#fff'; c.fillRect(x - w / 2, y + h / 2 - 1.5, w, 3); c.fillRect(x - 1.5, y, 3, h);
    c.fillStyle = '#fff'; c.fillRect(x - w / 2 - 5, y + h + 2, w + 10, 4);
  }
  c.restore();
}
function drawTree(x, s) {
  if (s <= 0.01) return;
  c.save(); c.translate(x, G); c.scale(s, s);
  c.fillStyle = '#7A5230'; c.fillRect(-6, -60, 12, 60);
  c.fillStyle = '#4FA552'; circ(c, 0, -88, 38); c.fill();
  c.fillStyle = '#5DB85F'; circ(c, -22, -70, 26); c.fill(); circ(c, 22, -72, 26); c.fill(); circ(c, 4, -108, 24); c.fill();
  c.fillStyle = '#E0483E'; circ(c, -14, -86, 4.5); c.fill(); circ(c, 16, -98, 4.5); c.fill(); circ(c, 20, -66, 4.5); c.fill();
  c.restore();
}
function drawFlower(x, f) {
  if (f.s <= 0.01) return;
  c.save(); c.translate(x, G + 2); c.scale(f.s, f.s);
  c.strokeStyle = '#3E8E3E'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -14); c.stroke();
  c.fillStyle = f.col; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; circ(c, Math.cos(a) * 4, -16 + Math.sin(a) * 4, 3.4); c.fill(); }
  c.fillStyle = '#FFB020'; circ(c, 0, -16, 2.4); c.fill();
  c.restore();
}
function drawBuilding(b, P) {
  const T = TYPES[b.type];
  if (b.tree > 0) drawTree(P + 196, b.tree);
  // byggets topp/bunn for malingen
  const topY = SLAB - T.top, botY = SLAB;
  const pieces = T.pieces.slice(0, b.n);
  const sq = b.landT < 0.35 ? Math.sin(b.landT / 0.35 * Math.PI) * 0.04 : 0;
  const drawAll = (col, pass) => pieces.forEach((p, i) => {
    const base = SLAB - p.by;
    if (i === b.n - 1 && sq) { c.save(); c.translate(P + p.dx, base); c.scale(1 + sq, 1 - sq); c.translate(-(P + p.dx), -base); drawPiece(p, P + p.dx, base, col, T, pass); c.restore(); }
    else drawPiece(p, P + p.dx, base, col, T, pass);
  });
  const baseCol = b.paint >= 1 && b.color ? b.color : (b.prevColor || RAW);
  drawAll(null, 'back');
  drawAll(baseCol, 'wall');
  if (b.color && b.paint > 0 && b.paint < 1) {
    const front = lerp(topY - 12, botY + 8, b.paint);
    c.save(); c.beginPath(); c.moveTo(P - 200, topY - 60); c.lineTo(P + 200, topY - 60);
    for (let x = P + 200; x >= P - 200; x -= 8) {
      const u = x - P;
      const drip = Math.max(0, Math.sin(u * 0.13 + 1.3)) * 12 + Math.sin(u * 0.05 + S.t * 2) * 3;
      c.lineTo(x, front + drip);
    }
    c.closePath(); c.clip();
    drawAll(b.color, 'wall');
    c.restore();
    // pensel som går nedover
    brush(P + Math.sin(S.t * 7) * 70, front, b.color);
  }
  drawAll(null, 'rest');
  // vinduer og dører
  T.slots.forEach((s, k) => {
    if (s.piece >= b.n) return;
    const x = P + s.x, yb = SLAB - s.y;
    if (b.win[k] === -1) { if (b.showSlots) drawSlot(s, x, yb, b, k, 'ghost'); }
    else drawSlot(s, x, yb, b, k);
  });
  for (const f of b.flowers) drawFlower(P + f.x, f);
  if (b.type === 'fyrtarn' && b.litN > 0) {
    const ls = T.slots.find(s => s.k === 'lamp'), lx = P + ls.x, ly = SLAB - ls.y - ls.h * 0.45;
    const a = S.t * 0.9, len = 520;
    for (const side of [0, Math.PI]) {
      const d = Math.cos(a + side);           // stråle som sveiper rundt
      if (d < 0) continue;
      const dir = Math.sin(a + side) >= 0 ? 1 : -1;
      const g = c.createLinearGradient(lx, ly, lx + dir * len, ly);
      g.addColorStop(0, `rgba(255,245,170,${0.55 * d})`); g.addColorStop(1, 'rgba(255,245,170,0)');
      c.fillStyle = g;
      c.beginPath(); c.moveTo(lx, ly - 6); c.lineTo(lx + dir * len, ly - 70 * d - 10); c.lineTo(lx + dir * len, ly + 70 * d + 10); c.lineTo(lx, ly + 6); c.closePath(); c.fill();
    }
    c.fillStyle = 'rgba(255,240,150,.5)'; circ(c, lx, ly, 16 + Math.sin(S.t * 3) * 2); c.fill();
  }
}
function brush(x, y, col) {
  c.save(); c.translate(x, y); c.rotate(-0.3);
  c.fillStyle = '#C8923F'; rr(c, -4, -46, 8, 30, 3); c.fill();
  c.fillStyle = '#B9BCC4'; c.fillRect(-9, -18, 18, 8);
  c.fillStyle = col; rr(c, -9, -11, 18, 13, 3); c.fill();
  c.restore();
}

// ---------- Tegning: maskiner ----------
function wheel(x, y, r, rot) {
  c.fillStyle = '#2E2E36'; circ(c, x, y, r); c.fill();
  c.fillStyle = '#B9BCC4'; circ(c, x, y, r * 0.5); c.fill();
  c.strokeStyle = '#7A7E88'; c.lineWidth = 2.5;
  c.beginPath();
  for (let i = 0; i < 3; i++) { const a = rot + i * TAU / 3; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48); }
  c.stroke();
  c.fillStyle = '#5A5E68'; circ(c, x, y, r * 0.16); c.fill();
}
function driver(x, y, helmet) {
  c.fillStyle = '#F6C9A0'; circ(c, x, y, 9.5); c.fill();
  c.fillStyle = helmet || '#F5C531';
  c.beginPath(); c.arc(x, y - 2, 10.5, Math.PI, 0); c.fill(); c.fillRect(x - 13, y - 3, 26, 3);
  c.fillStyle = '#2b2140'; circ(c, x - 3.5, y + 1, 1.5); c.fill(); circ(c, x + 3.5, y + 1, 1.5); c.fill();
  c.strokeStyle = '#2b2140'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y + 3, 3.5, 0.2, Math.PI - 0.2); c.stroke();
}
function cab(x, y, w, h, col) {
  rr(c, x, y, w, h, 9); c.fillStyle = col; c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; rr(c, x + 3, y + 3, w - 6, 6, 3); c.fill();
}
function glassRect(x, y, w, h) {
  rr(c, x, y, w, h, 5); c.fillStyle = '#BFE6FA'; c.fill();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x + 3, y + h - 3); c.lineTo(x + 3, y + 3); c.lineTo(x + w * 0.45, y + 3); c.fill();
}
function bounceT(v) { return v.bounce > 0 ? Math.sin(v.bounce * Math.PI * 3) * v.bounce * 3 : 0; }

function ik2(ax, ay, tx, ty, l1, l2) {
  const dx = tx - ax, dy = ty - ay;
  const d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 2, l1 + l2 - 1);
  const a = Math.atan2(dy, dx);
  const b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const a1 = a - b;
  const ex = ax + Math.cos(a1) * l1, ey = ay + Math.sin(a1) * l1;
  const endX = ax + Math.cos(a) * d, endY = ay + Math.sin(a) * d;
  return { ex, ey, endX, endY, a1, a2: Math.atan2(endY - ey, endX - ex) };
}
const BOOM = 182, STICK = 156;
function drawExcavator(e) {
  if (e.x < viewLeft() - 400 || e.x > viewRight() + 400) return;
  c.save(); c.translate(e.x, G - bounceT(e));
  // belter
  rr(c, -82, -34, 164, 34, 17); c.fillStyle = '#34343C'; c.fill();
  c.fillStyle = '#55555F'; rr(c, -74, -28, 148, 22, 11); c.fill();
  for (const wx of [-60, -20, 20, 60]) wheel(wx, -17, 10, e.track / 10);
  c.fillStyle = '#26262C';
  for (let i = 0; i < 12; i++) { const u = ((i * 28 + e.track) % 336 + 336) % 336; const x = u < 168 ? -84 + u : 84 - (u - 168); const y = u < 168 ? -35 : -3; if (Math.abs(x) < 70) c.fillRect(x - 3, y, 6, 4); }
  // overdel som kan snu
  c.save(); c.translate(0, -36);
  const sx = Math.cos(e.turn * Math.PI);
  c.scale(Math.abs(sx) < 0.04 ? 0.04 * Math.sign(sx || 1) : sx, 1);
  c.fillStyle = '#3A3A42'; c.fillRect(-46, -8, 92, 10);
  rr(c, -86, -46, 132, 40, 8); c.fillStyle = '#E6A500'; c.fill();     // motorhus
  rr(c, -92, -42, 22, 34, 6); c.fillStyle = '#5A5E68'; c.fill();      // motvekt
  c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.fillRect(-62 + i * 9, -38, 4, 14);
  cab(-34, -104, 60, 64, '#F5B800');
  glassRect(-27, -97, 40, 34);
  driver(-6, -78);
  c.fillStyle = '#3A3A42'; c.fillRect(-54, -66, 5, 22); // eksosrør
  // armen
  const root = [32, -40];
  const tgt = [e.bx, e.by + 36];
  const k = ik2(root[0], root[1], tgt[0], tgt[1], BOOM, STICK);
  // sylinder på bommen
  c.strokeStyle = '#8A8E98'; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(22, -14); c.lineTo(lerp(root[0], k.ex, 0.55), lerp(root[1], k.ey, 0.55) + 8); c.stroke();
  c.strokeStyle = '#F5B800'; c.lineWidth = 20;
  c.beginPath(); c.moveTo(root[0], root[1]); c.lineTo(k.ex, k.ey); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 4; c.beginPath(); c.moveTo(root[0], root[1] + 7); c.lineTo(k.ex, k.ey + 7); c.stroke();
  c.strokeStyle = '#8A8E98'; c.lineWidth = 5;
  c.beginPath(); c.moveTo(lerp(root[0], k.ex, 0.8), lerp(root[1], k.ey, 0.8) - 8); c.lineTo(lerp(k.ex, k.endX, 0.3), lerp(k.ey, k.endY, 0.3) - 6); c.stroke();
  c.strokeStyle = '#F5B800'; c.lineWidth = 14;
  c.beginPath(); c.moveTo(k.ex, k.ey); c.lineTo(k.endX, k.endY); c.stroke();
  c.lineCap = 'butt';
  c.fillStyle = '#5A5E68'; circ(c, k.ex, k.ey, 6); c.fill(); circ(c, root[0], root[1], 6); c.fill();
  // skuffe
  c.save(); c.translate(k.endX, k.endY); c.rotate(k.a2 + e.curl);
  c.fillStyle = '#4A4E58';
  c.beginPath(); c.moveTo(-6, -10); c.lineTo(12, -15); c.lineTo(40, -8); c.lineTo(50, 8); c.lineTo(48, 18);
  c.quadraticCurveTo(26, 28, 4, 14); c.closePath(); c.fill();
  c.fillStyle = '#6A6E78'; c.beginPath(); c.moveTo(12, -12); c.lineTo(38, -6); c.lineTo(44, 6); c.lineTo(20, 2); c.fill();
  c.fillStyle = '#C9CCD3'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(44 + i * 1.5, 6 + i * 4); c.lineTo(54 + i * 1.5, 10 + i * 4); c.lineTo(45 + i * 1.5, 11 + i * 4); c.fill(); }
  if (e.load > 0) { c.fillStyle = '#7A5230'; ell(c, 26, 12, 17, 9); c.fill(); c.fillStyle = '#94673d'; circ(c, 20, 8, 5); c.fill(); circ(c, 32, 10, 4); c.fill(); }
  c.restore();
  c.fillStyle = '#5A5E68'; circ(c, k.endX, k.endY, 5); c.fill();
  c.restore();
  c.restore();
}
function drawDump(d) {
  if (d.x < viewLeft() - 300 || d.x > viewRight() + 300) return;
  c.save(); c.translate(d.x, G - bounceT(d));
  c.fillStyle = '#3A3A42'; c.fillRect(-108, -44, 220, 14);
  // planet
  c.fillStyle = '#E8742A';
  c.beginPath(); c.moveTo(-56, -42); c.lineTo(112, -42); c.lineTo(116, -100); c.lineTo(-52, -104); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 0; i < 5; i++) c.fillRect(-36 + i * 34, -98, 6, 52);
  c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-52, -104, 168, 5);
  if (d.load > 0) {
    c.save(); c.beginPath(); c.rect(-52, -150, 166, 50); c.clip();
    const h = d.load * 14;
    c.fillStyle = '#7A5230';
    c.beginPath(); c.moveTo(-50, -100);
    for (let x = -50; x <= 112; x += 10) c.lineTo(x, -100 - h * Math.sin((x + 50) / 162 * Math.PI) - Math.sin(x * 0.3) * 2);
    c.lineTo(112, -100); c.fill();
    c.restore();
  }
  cab(-112, -100, 58, 60, '#F28C38');
  glassRect(-105, -93, 36, 26);
  driver(-87, -76, '#fff');
  c.fillStyle = '#FFE48A'; rr(c, -116, -56, 8, 9, 3); c.fill();
  for (const wx of [-82, 46, 88]) wheel(wx, -20, 20, d.wheel);
  c.restore();
}
function drawMixer(m) {
  if (m.x < viewLeft() - 300 || m.x > viewRight() + 300) return;
  c.save(); c.translate(m.x, G - bounceT(m));
  c.fillStyle = '#3A3A42'; c.fillRect(-108, -44, 222, 14);
  // trommel
  c.save(); c.translate(28, -84); c.rotate(-0.12);
  rr(c, -74, -34, 148, 68, 34); c.fillStyle = '#E8EBF0'; c.fill();
  c.save(); rr(c, -74, -34, 148, 68, 34); c.clip();
  c.strokeStyle = '#F28C38'; c.lineWidth = 9;
  for (let i = -3; i < 5; i++) { const u = ((i * 40 + m.drum * 30) % 320 + 320) % 320 - 160; c.beginPath(); c.moveTo(u, -40); c.lineTo(u + 30, 40); c.stroke(); }
  c.fillStyle = 'rgba(0,0,0,.08)'; c.fillRect(-80, 14, 160, 30);
  c.restore();
  c.restore();
  c.fillStyle = '#7A7E88'; c.fillRect(-40, -54, 10, 12); c.fillRect(84, -60, 10, 18);
  // renne
  const a = 0.55 + m.chute * 0.35;
  c.save(); c.translate(112, -62); c.rotate(a);
  c.fillStyle = '#9A9EA8'; c.fillRect(0, -5, 72, 10); c.fillStyle = '#7A7E88'; c.fillRect(0, 2, 72, 3);
  c.restore();
  cab(-112, -100, 58, 60, '#3E80DA');
  glassRect(-105, -93, 36, 26);
  driver(-87, -76, '#F5C531');
  c.fillStyle = '#FFE48A'; rr(c, -116, -56, 8, 9, 3); c.fill();
  for (const wx of [-82, 46, 88]) wheel(wx, -20, 20, m.wheel);
  c.restore();
  // betongstråle
  if (m.pour > 0.02) {
    const [x0, y0] = chuteEnd(m);
    const y1 = Math.max(y0 + 10, concLevelY());
    c.strokeStyle = '#9A9DA3'; c.lineWidth = 9 * m.pour; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x0, y0);
    for (let k = 1; k <= 8; k++) { const t = k / 8; c.lineTo(x0 + 6 * t + Math.sin(S.t * 18 + k) * 1.6, lerp(y0, y1, t)); }
    c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#9A9DA3';
    for (let k = 0; k < 3; k++) { ell(c, x0 + 6 + Math.sin(S.t * 9 + k * 2) * 12, y1 - 2, 8 * m.pour, 3); c.fill(); }
  }
}
function drawCrane(cr) {
  if (cr.x < viewLeft() - 500 || cr.x > viewRight() + 400) return;
  const lift = cr.out * 6;
  c.save(); c.translate(cr.x, G - bounceT(cr));
  // støttebein
  for (const ox of [-90, 118]) {
    const legLen = 22 + cr.out * 18;
    c.fillStyle = '#C9CCD3'; c.fillRect(ox - 4, -40 - lift, 8, legLen * 0.9 + 0);
    c.fillStyle = '#3A3A42'; c.fillRect(ox - 12, -40 - lift + legLen, 24, 5);
  }
  c.translate(0, -lift);
  c.fillStyle = '#3A3A42'; c.fillRect(-124, -46, 256, 14);
  rr(c, -120, -70, 252, 28, 6); c.fillStyle = '#D9433B'; c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-116, -68, 244, 4);
  c.fillStyle = '#F5C531'; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(-60 + i * 22, -42); c.lineTo(-50 + i * 22, -42); c.lineTo(-56 + i * 22, -56); c.lineTo(-66 + i * 22, -56); c.fill(); }
  cab(-130, -110, 50, 66, '#D9433B');
  glassRect(-124, -103, 30, 28);
  driver(-108, -86, '#fff');
  c.fillStyle = '#FFE48A'; rr(c, -134, -60, 8, 9, 3); c.fill();
  // tårn
  rr(c, 6, -110, 118, 42, 8); c.fillStyle = '#F5B800'; c.fill();
  rr(c, 100, -104, 30, 34, 5); c.fillStyle = '#5A5E68'; c.fill();
  cab(12, -146, 42, 40, '#F5B800');
  glassRect(17, -140, 30, 24);
  driver(32, -124);
  for (const wx of [-96, -50, 62, 106]) wheel(wx, -22 + lift, 21, cr.wheel);
  c.restore();
  // bom (i verdenskoordinater)
  const [px, py] = cranePivot(cr), [tx, ty] = craneTip(cr);
  const L = Math.hypot(tx - px, ty - py), a = Math.atan2(ty - py, tx - px);
  // hydraulikk
  c.strokeStyle = '#8A8E98'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cr.x + 20, py + 24); c.lineTo(px + Math.cos(a) * 95, py + Math.sin(a) * 95); c.stroke();
  c.save(); c.translate(px, py); c.rotate(a);
  const s1 = Math.min(L, 220), rest = Math.max(0, L - 200);
  c.fillStyle = '#E6A500'; rr(c, -10, -12, s1 + 10, 24, 6); c.fill();
  if (rest > 0) {
    c.fillStyle = '#F5C531'; rr(c, 190, -9, rest * 0.55 + 20, 18, 5); c.fill();
    c.fillStyle = '#FFD75A'; rr(c, 200 + rest * 0.45, -6.5, L - (200 + rest * 0.45) + 6, 13, 4); c.fill();
  }
  c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(0, 5, s1 - 4, 4);
  c.fillStyle = '#5A5E68'; circ(c, 0, 0, 8); c.fill();
  c.fillStyle = '#5A5E68'; circ(c, L, 0, 6); c.fill();
  c.restore();
  c.lineCap = 'butt';
  // tau, krok og last
  const [hx, hy] = craneHook(cr);
  c.strokeStyle = '#2b2b33'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy - 8); c.stroke();
  if (cr.carry) {
    const p = cr.carry, T = TYPES[S.b.type];
    const base = hy + p.sling + p.h, x0 = hx;
    const at = attachPts(p, x0, base);
    c.strokeStyle = '#4a4a55'; c.lineWidth = 1.8;
    c.beginPath(); for (const [ax, ay] of at) { c.moveTo(hx, hy + 4); c.lineTo(ax, ay); } c.stroke();
    c.save(); c.translate(x0, hy); c.rotate(-cr.th * 0.6); c.translate(-x0, -hy);
    for (const pass of ['back', 'wall', 'rest']) drawPiece(p, x0, base, RAW, T, pass);
    c.restore();
  }
  c.fillStyle = '#F5C531'; rr(c, hx - 9, hy - 12, 18, 14, 3); c.fill();
  c.fillStyle = '#2b2b33'; c.fillRect(hx - 9, hy - 7, 18, 3);
  c.strokeStyle = '#5A5E68'; c.lineWidth = 3; c.beginPath(); c.arc(hx + 2, hy + 6, 5, -Math.PI * 0.8, Math.PI * 0.9); c.stroke();
}
function attachPts(p, x0, base) {
  const top = base - p.h;
  if (p.k === 'wall' || p.k === 'flat' || p.k === 'awning' || p.k === 'gallery') return [[x0 - p.w / 2 + 14, top], [x0 + p.w / 2 - 14, top]];
  if (p.k === 'tower') return [[x0 - p.w2 / 2 + 10, top], [x0 + p.w2 / 2 - 10, top]];
  if (p.k === 'sign' || p.k === 'lamp') return [[x0 - p.w / 2 + 10, top], [x0 + p.w / 2 - 10, top]];
  if (p.k === 'gable' || p.k === 'gambrel') return [[x0 - p.w * 0.22, top + p.h * 0.45], [x0 + p.w * 0.22, top + p.h * 0.45]];
  return [[x0, top]];
}
function drawFlat(f) {
  if (f.x < viewLeft() - 300 || f.x > viewRight() + 300) return;
  c.save(); c.translate(f.x, G - bounceT(f));
  c.fillStyle = '#3A3A42'; c.fillRect(-106, -42, 218, 12);
  c.fillStyle = '#8A5A33'; rr(c, -62, -50, 176, 10, 3); c.fill();
  c.fillStyle = 'rgba(0,0,0,.15)'; for (let i = 0; i < 8; i++) c.fillRect(-56 + i * 22, -50, 2, 10);
  cab(-112, -102, 56, 62, '#4DAE5A');
  glassRect(-105, -95, 34, 26);
  driver(-88, -78, '#F28C38');
  c.fillStyle = '#FFE48A'; rr(c, -116, -56, 8, 9, 3); c.fill();
  for (const wx of [-84, 52, 92]) wheel(wx, -20, 20, f.wheel);
  c.restore();
  if (f.piece) {
    const p = f.piece, T = TYPES[S.b.type];
    for (const pass of ['back', 'wall', 'rest']) drawPiece(p, f.x + 25, G - 48 - bounceT(f), RAW, T, pass);
  }
}

// ---------- Tegning: dyrefamilien ----------
function drawCritter(cr) {
  if (cr.a <= 0) return;
  const bob = Math.abs(Math.sin(cr.walk * 7)) * 4;
  const col = { bjorn: '#A0703F', kanin: '#F1EEE8', katt: '#F0A04B' }[cr.kind];
  c.save(); c.globalAlpha = cr.a; c.translate(cr.x, G - bob); c.scale(cr.s, cr.s);
  // bein
  c.fillStyle = col;
  const sw = Math.sin(cr.walk * 7) * 6;
  rr(c, -12 + sw, -16, 9, 16, 4); c.fill(); rr(c, 3 - sw, -16, 9, 16, 4); c.fill();
  ell(c, 0, -32, 19, 21); c.fill();
  c.fillStyle = 'rgba(255,255,255,.45)'; ell(c, 2, -28, 10, 12); c.fill();
  // hode
  c.fillStyle = col;
  if (cr.kind === 'kanin') { ell(c, -7, -84, 5, 15, -0.15); c.fill(); ell(c, 7, -84, 5, 15, 0.15); c.fill(); c.fillStyle = '#F7B8C8'; ell(c, -7, -84, 2.5, 10, -0.15); c.fill(); ell(c, 7, -84, 2.5, 10, 0.15); c.fill(); c.fillStyle = col; }
  if (cr.kind === 'bjorn') { circ(c, -12, -71, 6); c.fill(); circ(c, 12, -71, 6); c.fill(); }
  if (cr.kind === 'katt') { c.beginPath(); c.moveTo(-14, -66); c.lineTo(-11, -80); c.lineTo(-3, -71); c.fill(); c.beginPath(); c.moveTo(14, -66); c.lineTo(11, -80); c.lineTo(3, -71); c.fill(); }
  circ(c, 0, -60, 16); c.fill();
  c.fillStyle = '#2b2140'; circ(c, 6, -62, 2.2); c.fill(); circ(c, -2, -62, 2.2); c.fill();
  c.fillStyle = '#F7A1B0'; circ(c, 9, -56, 3); c.fill();
  c.fillStyle = '#2b2140'; circ(c, 4, -57, 1.8); c.fill();
  c.restore();
}

// ---------- Hint-hånd ----------
function targetPoint(t) {
  const m = S.m;
  if (t === 'ex') { const e = m.ex; return [e.x + e.bx * (e.turn > 0.5 ? -1 : 1), G + e.by + 10]; }
  if (t === 'dump') return [m.dump.x - 20, G - 120];
  if (t === 'mixer') return [m.mixer.x + 28, G - 125];
  if (t === 'crane') return [m.crane.x + 35, G - 160];
  if (t === 'slot' && S.b) {
    const T = TYPES[S.b.type], k = S.b.win.findIndex(w => w < 0);
    if (k >= 0) return slotPos(T.slots[k]);
  }
  return null;
}
function drawHand() {
  if (!S.await || S.idle < 4 || S.paused) return;
  const p = targetPoint(S.await.target);
  if (!p) return;
  const k = (S.t * 1.6) % 1, dy = Math.sin(k * Math.PI) * 14;
  c.save(); c.translate(p[0] + 8, p[1] + 26 - dy);
  c.fillStyle = 'rgba(255,255,255,.55)'; circ(c, -8, -26, 22 + k * 10); c.globalAlpha = 1 - k; c.fill(); c.globalAlpha = 1;
  c.font = '44px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'top';
  c.fillText('👆', 0, 0);
  c.restore();
}

// ---------- Hovedtegning ----------
function render() {
  c.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawSky();
  worldTransform();
  drawBackdrop();
  drawGround();
  const L = viewLeft() - 400, R = viewRight() + 400;
  drawGrass();
  // ferdige bygg i gata
  for (let i = Math.max(0, Math.floor(L / PLOT)); i <= Math.ceil(R / PLOT); i++) {
    const P = plotX(i);
    if (i < S.street.length && !(S.b && i === S.plot)) drawFoundation(P, 1);
    else if (i === S.plot) drawSite(P);
  }
  for (let i = Math.max(0, Math.floor(L / PLOT)); i <= Math.ceil(R / PLOT); i++) {
    const P = plotX(i);
    if (i < S.street.length && !(S.b && i === S.plot)) drawBuilding(getFinished(i), P);
    else if (i === S.plot) {
      drawSign(P);
      if (S.b) drawBuilding(S.b, P);
    }
  }
  drawFlat(S.m.flat);
  drawCrane(S.m.crane);
  drawMixer(S.m.mixer);
  drawDump(S.m.dump);
  drawExcavator(S.m.ex);
  S.critters.forEach(drawCritter);
  drawParts();
  drawHand();
}

// ---------- Oppdatering ----------
let flow = null;
function vehicleUpdate(v, dt, beepers) {
  const dx = v.x - v.px;
  v.px = v.x;
  if (v.wheel !== undefined) v.wheel += dx / 20;
  if (v.bounce > 0) v.bounce = Math.max(0, v.bounce - dt * 2);
  const sp = Math.abs(dx) / Math.max(dt, 1e-4);
  if (sp > 8) {
    const reversing = v.dir ? dx * v.dir < 0 : dx < 0;
    if (reversing) beepers.n++;
    if (Math.random() < dt * 6) addPart('exhaust', v.dir ? v.x + 100 : v.x - 80, G - 54, v.dir ? 30 : -30, -10);
  }
  return sp;
}
function update(dt) {
  S.t += dt;
  const m = S.m;
  const beepers = { n: 0 };
  let level = 0;
  const onScreen = v => v.x > viewLeft() - 120 && v.x < viewRight() + 120;
  for (const v of [m.dump, m.mixer, m.crane, m.flat]) {
    const sp = vehicleUpdate(v, dt, beepers);
    if (onScreen(v)) level = Math.max(level, 0.25, sp > 8 ? 0.8 : 0);
  }
  {
    const e = m.ex;
    const dx = e.x - e.px; e.px = e.x; e.track += dx;
    if (e.bounce > 0) e.bounce = Math.max(0, e.bounce - dt * 2);
    if (dx < -0.05) beepers.n++;
    const arm = Math.hypot(e.bx - e.pbx, e.by - e.pby) / Math.max(dt, 1e-4); e.pbx = e.bx; e.pby = e.by;
    if (onScreen(e)) level = Math.max(level, 0.3, Math.abs(dx) / Math.max(dt, 1e-4) > 8 || arm > 20 ? 0.75 : 0);
  }
  m.mixer.drum += dt * m.mixer.drumSpeed;
  // krantau: enkel pendel som reagerer på at bomtuppen flytter seg
  {
    const cr = m.crane, [tx] = craneTip(cr);
    if (cr.ptx == null) { cr.ptx = tx; cr.pvx = 0; }
    const vx = (tx - cr.ptx) / Math.max(dt, 1e-4), ax = clamp((vx - cr.pvx) / Math.max(dt, 1e-4), -1500, 1500);
    cr.ptx = tx; cr.pvx = vx;
    const Lr = Math.max(25, cr.rope);
    const n = 4, h = dt / n;
    for (let i = 0; i < n; i++) {
      const acc = -(900 / Lr) * Math.sin(cr.th) - (ax / Lr) * Math.cos(cr.th) - cr.damp * cr.om;
      cr.om += acc * h; cr.th += cr.om * h;
    }
    cr.th = clamp(cr.th, -0.35, 0.35);
    if (Math.abs(vx) > 5 && onScreen(cr)) level = Math.max(level, 0.7);
  }
  if (S.b) S.b.landT += dt;
  for (const cr of S.critters) cr.walk += dt;
  // pipe-røyk fra ferdige hus
  if (Math.random() < dt * 1.2) {
    for (let i = 0; i < S.street.length; i++) {
      if (S.street[i].type !== 'hus') continue;
      const P = plotX(i);
      if (P < viewLeft() - 200 || P > viewRight() + 200) continue;
      addPart('smoke', P + 70, SLAB - 186 - 50, 0, 0);
    }
  }
  if (m.mixer.pour > 0.5 && Math.random() < dt * 10) {
    const y = concLevelY(), [x0] = chuteEnd(m.mixer);
    addPart('dirt', x0 + rand(-6, 14), y - 4, rand(-40, 40), rand(-90, -40));
    S.parts[S.parts.length - 1].col = '#A4A7AD';
  }
  // tidsplan
  if (flow) { const r = flow.next(dt); if (r.done) flow = null; }
  for (let i = tasks.length - 1; i >= 0; i--) if (tasks[i].next(dt).done) tasks.splice(i, 1);
  updateParts(dt);
  // lyd
  Snd.engine(S.paused ? 0 : level);
  Snd.pour(S.paused ? 0 : m.mixer.pour);
  if (beepers.n > 0) { S.beepT -= dt; if (S.beepT <= 0) { Snd.beep(); S.beepT = 0.6; } } else S.beepT = 0.1;
}

let lastT = 0;
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastT) / 1000));
  lastT = ts;
  if (!S.paused) for (let i = 0; i < (S.speed || 1); i++) update(dt);
  else { Snd.engine(0); Snd.pour(0); }
  render();
  requestAnimationFrame(frame);
}

// ---------- Inndata ----------
function hitVehicle(wx, wy) {
  const m = S.m;
  const list = [
    [m.ex, m.ex.x - 90, m.ex.x + 90, G - 150],
    [m.dump, m.dump.x - 115, m.dump.x + 115, G - 110],
    [m.mixer, m.mixer.x - 115, m.mixer.x + 115, G - 125],
    [m.crane, m.crane.x - 135, m.crane.x + 135, G - 150],
    [m.flat, m.flat.x - 115, m.flat.x + 115, G - 110]
  ];
  for (const [v, l, r, t] of list) if (wx > l && wx < r && wy > t && wy < G + 5) return v;
  return null;
}
cv.addEventListener('pointerdown', ev => {
  ev.preventDefault();
  Snd.init();
  if (S.paused || !S.started) return;
  const [wx, wy] = toWorld(ev.clientX, ev.clientY);
  if (S.await && S.await.target === 'slot') {
    const b = S.b, T = TYPES[b.type];
    let best = -1, bd = 1e9;
    T.slots.forEach((s, k) => {
      if (b.win[k] >= 0) return;
      const [x, y] = slotPos(s), d = Math.hypot(x - wx, y - wy);
      if (d < bd) { bd = d; best = k; }
    });
    if (best >= 0 && bd > 45) best = b.win.findIndex(w => w < 0);
    if (best >= 0) { placeSlot(best); S.idle = 0; }
    return;
  }
  if (S.await) { S.tapped = true; return; }
  const v = hitVehicle(wx, wy);
  if (v && v.bounce <= 0.2) { v.bounce = 1; Snd.horn(); }
});

// knapper
$('startBtn').addEventListener('click', () => {
  Snd.init();
  show('menu', false); show('top', true);
  S.started = true;
  if (!flow) flow = gameFlow();
});
document.querySelectorAll('.choice').forEach(el => el.addEventListener('click', () => { Snd.init(); Snd.pop(); S.choice = el.dataset.t; }));
document.querySelectorAll('.paint').forEach(el => el.addEventListener('click', () => {
  Snd.init();
  document.querySelectorAll('.paint').forEach(x => x.classList.toggle('sel', x === el));
  S.choice = el.dataset.c;
}));
$('paintOk').addEventListener('click', () => { Snd.ding(); S.choice = 'ok'; });
$('moreBtn').addEventListener('click', () => { Snd.init(); S.choice = 'more'; });
$('pauseBtn').addEventListener('click', () => { S.paused = true; show('pause', true); Voice.stop(); });
$('resumeBtn').addEventListener('click', () => { S.paused = false; show('pause', false); });
$('muteBtn').addEventListener('click', () => { Snd.init(); Snd.setOn(!Snd.on); updateButtons(); });
$('voiceBtn').addEventListener('click', () => { Voice.on = !Voice.on; store.set('voice', Voice.on); if (!Voice.on) Voice.stop(); updateButtons(); });
function resetMachines() { S.m = newMachines(); tasks.length = 0; S.parts = []; S.critters = []; S.await = null; S.choice = null; }
function restartBuild() {
  resetMachines();
  ['choose', 'done', 'palette'].forEach(id => show(id, false));
  lastHint = null;
  flow = gameFlow();
}
$('restartBtn').addEventListener('click', () => { S.paused = false; show('pause', false); restartBuild(); });
$('resetBtn').addEventListener('click', () => {
  if (!window.confirm('Rive hele gata og begynne på nytt?')) return;
  S.street = []; store.set('street', []); finishedCache.clear();
  S.camX = plotX(0) + CAM_OFF;
  S.paused = false; show('pause', false);
  restartBuild(); updateButtons();
});
window.addEventListener('keydown', e => {
  if (e.key === ' ' || e.key === 'Enter') { if (S.await && S.await.target !== 'slot' && !S.paused) S.tapped = true; }
  if (e.key === 'p' || e.key === 'Escape') { if (S.started) { S.paused = !S.paused; show('pause', S.paused); } }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && S.started && !S.paused) { S.paused = true; show('pause', true); } });

// ---------- Små forhåndsvisninger av byggene ----------
function drawPreview(g, type, w, h) {
  const T = TYPES[type];
  const b = finishedBuilding({ type, color: T.defColor, seed: 7 });
  b.tree = 0; b.flowers = [];
  const saveC = c; // tegnefunksjonene bruker «c»
  const maxTop = Math.max(...Object.values(TYPES).map(t => t.top));
  const k = Math.min(w / 290, (h - 26) / (maxTop + 34));
  g.save();
  g.clearRect(0, 0, w, h);
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#9FD6F7'); sky.addColorStop(1, '#E6F6FF');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#6CC25A'; g.fillRect(0, h - 18, w, 18);
  g.translate(w / 2, h - 18 - 2); g.scale(k, k); g.translate(0, -G);
  withCtx(g, () => { drawFoundation(0, 1); drawBuilding(b, 0); });
  g.restore();
  return saveC;
}
function withCtx(g, fn) { const old = c; c = g; try { fn(); } finally { c = old; } }
function drawChoices() {
  document.querySelectorAll('.choice').forEach(el => {
    const cvs = el.querySelector('canvas');
    drawPreview(cvs.getContext('2d'), el.dataset.t, cvs.width, cvs.height);
  });
}

// ---------- App-ikon (brukes av tools/make-icons.js) ----------
window.BP = {
  S, TYPES, Voice, Clips, voiceKey,
  drawIcon(g, size, maskable) {
    const sky = g.createLinearGradient(0, 0, 0, size); sky.addColorStop(0, '#7CC6F5'); sky.addColorStop(1, '#E3F5FF');
    g.fillStyle = sky; g.fillRect(0, 0, size, size);
    const k = size / 512 * (maskable ? 0.78 : 1);
    g.save(); g.translate(size / 2, size / 2); g.scale(k, k);
    g.fillStyle = '#FFE66B'; g.beginPath(); g.arc(-150, -160, 50, 0, TAU); g.fill();
    g.fillStyle = '#6CC25A'; g.fillRect(-400, 150, 800, 300);
    g.fillStyle = '#A47548'; g.fillRect(-400, 180, 800, 300);
    withCtx(g, () => {
      c.save(); c.translate(-30, 175 - G * 1.25); c.scale(1.25, 1.25);
      const e = { x: 0, px: 0, turn: 0, bx: 160, by: -160, curl: 0.9, load: 1, track: 0, bounce: 0 };
      const cam = S.camX; S.camX = 0; // maskinen tegnes bare når den er «i bildet»
      drawExcavator(e);
      S.camX = cam;
      c.restore();
    });
    g.restore();
  },
  start() { $('startBtn').click(); },
  tap() { S.tapped = true; },
  slot() { const k = S.b ? S.b.win.findIndex(w => w < 0) : -1; if (k >= 0) placeSlot(k); },
  choose(v) { S.choice = v; }
};

// ---------- Start ----------
Voice.init();
updateButtons();
requestAnimationFrame(ts => { lastT = ts; requestAnimationFrame(frame); });

if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
