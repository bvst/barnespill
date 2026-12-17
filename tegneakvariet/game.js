// Tegneakvariet – barna tegner sine egne sjødyr, og dyrene svømmer i akvariet.
// Alt (grafikk og lyd) lages i koden, så spillet virker uten nett.
(() => {
'use strict';

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const $ = (id) => document.getElementById(id);
const KEY = 'tegneakvariet-v1';
const MAX_CREATURES = 30;

// ---------------------------------------------------------------- tilstand
const S = {
  creatures: [], decor: [], food: [], bubbles: [], parts: [],
  night: false, sound: true, tilt: 0, tiltRaw: 0, dirty: false, drawing: false,
};
let uid = 0;

// ================================================================== LYD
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
const AU = {
  ctx: null, master: null, music: null, nextNote: 0,
  unlock() {
    playbackSession();
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = S.sound ? 0.8 : 0;
        this.master.connect(this.ctx.destination);
        this.music = this.ctx.createGain();
        this.music.gain.value = 0.5;
        this.music.connect(this.master);
        const b = this.ctx.createBuffer(1, 1, 22050);
        const src = this.ctx.createBufferSource();
        src.buffer = b; src.connect(this.master); src.start(0);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { /* lyd er valgfritt */ }
  },
  setOn(on) { if (this.master) this.master.gain.value = on ? 0.8 : 0; },
  tone(freq, dur, type, vol, slideTo, delay, dest, attack) {
    if (!this.ctx || !S.sound) return;
    const t = this.ctx.currentTime + (delay || 0);
    const o = this.ctx.createOscillator(), gn = this.ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol || 0.2, t + (attack || 0.01));
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(dest || this.master);
    o.start(t); o.stop(t + dur + 0.05);
  },
  noise(dur, vol, freq, delay) {
    if (!this.ctx || !S.sound) return;
    const t = this.ctx.currentTime + (delay || 0);
    const len = Math.max(1, (this.ctx.sampleRate * dur) | 0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 1200;
    const gn = this.ctx.createGain(); gn.gain.value = vol || 0.2;
    src.connect(f); f.connect(gn); gn.connect(this.master);
    src.start(t);
  },
};
const NOTES = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3, 784.0, 880.0];
const sfx = {
  bubble() { AU.tone(rand(380, 520), 0.13, 'sine', 0.1, rand(800, 1100)); },
  pop() { AU.tone(rand(900, 1200), 0.08, 'sine', 0.16, 300); AU.noise(0.04, 0.08, 3000); },
  plop() { AU.tone(520, 0.18, 'sine', 0.14, 160); },
  chomp(v) { AU.tone(320 * v, 0.07, 'triangle', 0.16); AU.tone(250 * v, 0.08, 'triangle', 0.14, null, 0.09); },
  happy(v) { [0, 2, 4, 7].forEach((n, i) => AU.tone(NOTES[n] * v * 1.5, 0.18, 'triangle', 0.12, null, i * 0.07)); },
  splash() { AU.noise(0.55, 0.25, 1400); AU.tone(300, 0.35, 'sine', 0.14, 70); },
  magic() { [0, 2, 4, 5, 7, 9].forEach((n, i) => AU.tone(NOTES[n] * 2, 0.25, 'sine', 0.09, null, i * 0.06)); },
  bye() { [9, 7, 4, 2, 0].forEach((n, i) => AU.tone(NOTES[n] * 1.5, 0.22, 'sine', 0.1, null, i * 0.09)); },
  pick() { AU.tone(620, 0.08, 'sine', 0.12, 820); },
  drop() { AU.tone(420, 0.12, 'sine', 0.12, 260); },
  click() { AU.tone(760, 0.05, 'triangle', 0.08); },
  color(i) { AU.tone(NOTES[i % NOTES.length] * 2, 0.16, 'sine', 0.1); },
  boop() { AU.tone(210, 0.2, 'square', 0.05, 150); },
  treasure() { [4, 7, 9, 7, 9].forEach((n, i) => AU.tone(NOTES[n] * 3, 0.2, 'sine', 0.07, null, i * 0.08)); },
  call() { AU.tone(660, 0.35, 'sine', 0.08, 990, 0, null, 0.08); },
  fill() { AU.tone(300, 0.25, 'sine', 0.1, 700); },
  undo() { AU.tone(600, 0.12, 'sine', 0.08, 380); },
  clear() { AU.noise(0.3, 0.12, 2500); AU.tone(500, 0.3, 'sine', 0.08, 200); },
  // rolig musikkboks i bakgrunnen
  ambient() {
    if (!AU.ctx || !S.sound) return;
    const base = S.night ? 0.5 : 1;
    const n = NOTES[(Math.random() * 7) | 0] * base * (Math.random() < 0.3 ? 2 : 1);
    AU.tone(n, 2.6, 'sine', 0.05, null, 0, AU.music, 0.06);
    if (Math.random() < 0.3) AU.tone(n * 1.5, 2.6, 'sine', 0.03, null, 0.35, AU.music, 0.06);
  },
};

// ---------- Stemme ----------
// Spillet har ingen tekst, men sier noen få, rolige setninger (én om gangen).
// Taleklipp i voice/ (laget med Piper og en norsk stemme, se tools/make-voice-piper.js) spilles når de finnes.
// Ellers leses teksten opp av enhetens egen norske stemme, hvis den har en.
// Klippets navn regnes ut fra teksten, likt som i tools/phrases.js. Alt spillet kan si står i tools/phrases.json.
const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
  .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const Clips = {
  have: new Set(window.TA_VOICE || []), buf: {}, src: null, n: 0,
  has(text) { return this.have.has(voiceKey(text)); },
  // Henter og dekoder klippet første gang det trengs, og husker det etterpå.
  get(k) {
    if (!this.buf[k]) {
      this.buf[k] = fetch('voice/' + k + '.mp3')
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((ab) => new Promise((res, rej) => AU.ctx.decodeAudioData(ab, res, rej)))
        .catch((e) => { delete this.buf[k]; throw e; });
    }
    return this.buf[k];
  },
  play(text, onFail) {
    const id = ++this.n;
    this.get(voiceKey(text)).then((b) => {
      if (id !== this.n || !AU.ctx || !S.sound) return;
      const s = AU.ctx.createBufferSource(); s.buffer = b; s.connect(AU.master); s.start();
      s.onended = () => { if (this.src === s) this.src = null; };
      this.src = s;
    }).catch(() => { if (id === this.n) onFail(); });
  },
  stop() { this.n++; if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } },
};
const Voice = {
  v: null, count: 0, t: 0,
  init() {
    if (!('speechSynthesis' in window)) return;
    const pick = () => {
      const vs = speechSynthesis.getVoices() || [];
      this.v = vs.find((v) => /^nb/i.test(v.lang)) || vs.find((v) => /^(no|nn)/i.test(v.lang)) || null;
    };
    pick();
    if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = pick;
  },
  // Snakker spillet nå? (et klipp spiller eller lastes, eller enhetens stemme leser opp)
  busy() {
    if (Clips.src || performance.now() - this.t < 600) return true;
    try { return !!(window.speechSynthesis && speechSynthesis.speaking); } catch (e) { return false; }
  },
  // soft: en setning som ikke er viktig. Den sies bare når ingenting annet blir sagt.
  say(text, soft) {
    if (!S.sound) return false;
    if (soft && this.busy()) return false;
    text = text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
    this.stop();
    this.count++; this.t = performance.now();
    if (AU.ctx && Clips.has(text)) { Clips.play(text, () => this.tts(text)); return true; }
    this.tts(text);
    return true;
  },
  tts(text) {
    if (!this.v) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = this.v; u.lang = this.v.lang; u.rate = 0.92; u.pitch = 1.1;
      speechSynthesis.speak(u);
    } catch (e) { /* ingen stemme */ }
  },
  stop() { Clips.stop(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* */ } },
};
Voice.init();
document.addEventListener('visibilitychange', () => { if (document.hidden) Voice.stop(); });
// Navnene på dyrene i talen: «Tegn en fisk!» og «Plask! Nå bor fisken din i akvariet.» (leses også av tools/phrases.js)
const KIND_WORDS = { fish: ['fisk', 'fisken din'], jelly: ['manet', 'maneten din'], crab: ['krabbe', 'krabben din'], star: ['sjøstjerne', 'sjøstjerna di'], free: ['', 'tegningen din'] };
const SAY = {
  welcome: 'Hei! Trykk på fargestiften, og tegn et dyr!',
  empty: 'Tegn et dyr først!',
  eat: 'Nam, nam! Dyrene vokser når de spiser.',
  bye: 'Ha det! Nå svømmer den ut i havet.',
  // fri tegning (ingen hjelpestrek): barnet tegner hva det vil
  draw: (k) => k === 'free' ? 'Tegn hva du vil!' : `Tegn en ${KIND_WORDS[k][0]}!`,
  release: (k) => `Plask! Nå bor ${KIND_WORDS[k][1]} i akvariet.`,
};
// Første trykk i akvariet gir en hilsen som forteller hva man kan gjøre (én gang, og bare hvis ingenting annet er sagt).
// «Nam, nam!» sies første gang et dyr spiser.
let welcomed = false, saidEat = false;
function welcome() {
  if (welcomed) return;
  welcomed = true;
  if (!S.drawing && !Voice.count) Voice.say(SAY.welcome);
}

let motionAsked = false;
function unlockAll() {
  AU.unlock();
  if (!motionAsked) {
    motionAsked = true;
    try {
      if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(() => {});
      }
    } catch (e) { /* vipping er valgfritt */ }
  }
}

// Vippe iPaden: vannet skvulper, maten triller og boblene driver.
window.addEventListener('deviceorientation', (e) => {
  if (e.gamma == null || e.beta == null) return;
  const a = ((((screen.orientation && screen.orientation.angle) || window.orientation || 0) % 360) + 360) % 360;
  let gx;
  if (a === 90) gx = e.beta; else if (a === 270) gx = -e.beta; else if (a === 180) gx = -e.gamma; else gx = e.gamma;
  S.tiltRaw = clamp(gx / 35, -1, 1);
});

// ================================================================== TEGNEHJELP
function googlyEye(x, cx, cy, r) {
  x.save();
  x.fillStyle = '#fff'; x.strokeStyle = '#1b1b1b'; x.lineWidth = Math.max(2, r * 0.18);
  x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.stroke();
  const a = rand(0, TAU), o = r * 0.3;
  x.fillStyle = '#1b1b1b';
  x.beginPath(); x.arc(cx + Math.cos(a) * o, cy + Math.sin(a) * o, r * 0.5, 0, TAU); x.fill();
  x.fillStyle = '#fff';
  x.beginPath(); x.arc(cx + Math.cos(a) * o - r * 0.18, cy + Math.sin(a) * o - r * 0.2, r * 0.15, 0, TAU); x.fill();
  x.restore();
}
function wobblyEllipse(x, cx, cy, rx, ry) {
  x.beginPath();
  const s = rand(0, 10);
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * TAU, k = 1 + Math.sin(a * 3 + s) * 0.03;
    const px = cx + Math.cos(a) * rx * k, py = cy + Math.sin(a) * ry * k;
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  }
  x.closePath();
}
function heartPath(x, cx, cy, s) {
  x.beginPath();
  x.moveTo(cx, cy + s * 0.35);
  x.bezierCurveTo(cx - s, cy - s * 0.3, cx - s * 0.4, cy - s, cx, cy - s * 0.45);
  x.bezierCurveTo(cx + s * 0.4, cy - s, cx + s, cy - s * 0.3, cx, cy + s * 0.35);
}

// Ferdige eksempeldyr så akvariet ikke er tomt første gang.
function seedDrawing(kind) {
  const cv = document.createElement('canvas'); cv.width = 420; cv.height = 315;
  const x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round';
  const out = '#26304a';
  if (kind === 'fish') {
    x.fillStyle = '#ff9a2e'; x.strokeStyle = out; x.lineWidth = 9;
    x.beginPath(); x.moveTo(120, 158); x.lineTo(30, 85); x.lineTo(40, 235); x.closePath(); x.fill(); x.stroke();
    wobblyEllipse(x, 235, 158, 130, 85); x.fill(); x.stroke();
    x.strokeStyle = '#fff'; x.lineWidth = 16;
    for (const sx of [190, 240]) { x.beginPath(); x.moveTo(sx, 82); x.quadraticCurveTo(sx - 18, 158, sx, 236); x.stroke(); }
    x.strokeStyle = out; x.lineWidth = 7;
    x.beginPath(); x.moveTo(300, 190); x.quadraticCurveTo(325, 205, 345, 185); x.stroke();
    googlyEye(x, 310, 130, 26);
  } else if (kind === 'jelly') {
    x.strokeStyle = '#b05cff'; x.lineWidth = 11;
    for (let i = 0; i < 5; i++) {
      const sx = 125 + i * 42; x.beginPath(); x.moveTo(sx, 160);
      for (let k = 1; k <= 6; k++) x.lineTo(sx + (k % 2 ? 14 : -14), 160 + k * 24);
      x.stroke();
    }
    x.fillStyle = '#ff8fd0'; x.strokeStyle = out; x.lineWidth = 9;
    x.beginPath(); x.ellipse(210, 165, 125, 115, 0, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
    x.fillStyle = '#ffd1ec';
    for (const [a, b] of [[160, 110], [250, 95], [215, 135]]) { x.beginPath(); x.arc(a, b, 13, 0, TAU); x.fill(); }
    googlyEye(x, 175, 140, 20); googlyEye(x, 245, 140, 20);
  } else if (kind === 'crab') {
    x.strokeStyle = out; x.lineWidth = 10;
    for (let i = 0; i < 3; i++) {
      x.beginPath(); x.moveTo(160, 200 + i * 10); x.lineTo(95 - i * 8, 240 + i * 22); x.stroke();
      x.beginPath(); x.moveTo(260, 200 + i * 10); x.lineTo(325 + i * 8, 240 + i * 22); x.stroke();
    }
    x.beginPath(); x.moveTo(150, 170); x.lineTo(95, 110); x.moveTo(270, 170); x.lineTo(325, 110); x.stroke();
    x.fillStyle = '#ff4d4d'; x.lineWidth = 9;
    for (const cx of [85, 335]) {
      x.beginPath(); x.arc(cx, 90, 45, 0.5, TAU - 0.5); x.lineTo(cx, 90); x.closePath(); x.fill(); x.stroke();
    }
    wobblyEllipse(x, 210, 195, 100, 62); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(180, 140); x.lineTo(175, 100); x.moveTo(240, 140); x.lineTo(245, 100); x.stroke();
    googlyEye(x, 175, 92, 19); googlyEye(x, 245, 92, 19);
    x.beginPath(); x.moveTo(185, 215); x.quadraticCurveTo(210, 235, 235, 215); x.stroke();
  } else {
    x.fillStyle = '#ffd93b'; x.strokeStyle = out; x.lineWidth = 9;
    starPath(x, 210, 165, 145, 62); x.fill(); x.stroke();
    x.fillStyle = '#ff9a2e';
    for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; x.beginPath(); x.arc(210 + Math.cos(a) * 75, 165 + Math.sin(a) * 75, 9, 0, TAU); x.fill(); }
    googlyEye(x, 185, 150, 18); googlyEye(x, 235, 150, 18);
    x.lineWidth = 7; x.beginPath(); x.moveTo(190, 190); x.quadraticCurveTo(210, 205, 230, 190); x.stroke();
  }
  return trimCanvas(cv, 300);
}
function starPath(x, cx, cy, R, r) {
  x.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    i ? x.lineTo(px, py) : x.moveTo(px, py);
  }
  x.closePath();
}

// Klipp bort tom kant rundt tegningen og skaler ned. Gir null hvis nesten tomt.
function trimCanvas(src, maxDim) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 16) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
  }
  if (n < 250) return null;
  const pad = 4; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min(1, maxDim / Math.max(bw, bh));
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(bw * k)); out.height = Math.max(1, Math.round(bh * k));
  const o = out.getContext('2d'); o.imageSmoothingQuality = 'high';
  o.drawImage(src, x0, y0, bw, bh, 0, 0, out.width, out.height);
  return out;
}
function avgColor(cv) {
  const t = document.createElement('canvas'); t.width = t.height = 12;
  const x = t.getContext('2d'); x.drawImage(cv, 0, 0, 12, 12);
  const d = x.getImageData(0, 0, 12, 12).data;
  let r = 0, g2 = 0, b = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { r += d[i]; g2 += d[i + 1]; b += d[i + 2]; n++; }
  if (!n) return '#ffffff';
  r /= n; g2 /= n; b /= n;
  const m = (r + g2 + b) / 3; // litt mer farge, så gløden synes om natten
  return `rgb(${clamp(m + (r - m) * 1.6, 0, 255) | 0},${clamp(m + (g2 - m) * 1.6, 0, 255) | 0},${clamp(m + (b - m) * 1.6, 0, 255) | 0})`;
}

// ================================================================== AKVARIET
const tank = $('tank');
let g = tank.getContext('2d');
let W = 0, H = 0, DPR = 1, F = 1, surfaceY = 0, sandTop = 0, T = 0;
let bgDay = null, bgNight = null, sandImg = null;

function makeLayer() {
  const c = document.createElement('canvas');
  c.width = Math.round(W * DPR); c.height = Math.round(H * DPR);
  const x = c.getContext('2d'); x.scale(DPR, DPR);
  return [c, x];
}
function buildBackgrounds() {
  let x;
  [bgDay, x] = makeLayer();
  let gr = x.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#9be3ff'); gr.addColorStop(0.35, '#3bb0ea'); gr.addColorStop(1, '#16609f');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  [bgNight, x] = makeLayer();
  gr = x.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#2a4d8a'); gr.addColorStop(0.4, '#14306a'); gr.addColorStop(1, '#081a40');
  x.fillStyle = gr; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(rand(0, W), rand(0, H), rand(0.5, 1.6), 0, TAU); x.fill(); }

  [sandImg, x] = makeLayer();
  x.beginPath(); x.moveTo(0, H);
  for (let px = 0; px <= W + 20; px += 20) x.lineTo(px, sandTop + Math.sin(px * 0.01) * 8 * F + Math.sin(px * 0.037) * 4 * F);
  x.lineTo(W, H); x.closePath();
  gr = x.createLinearGradient(0, sandTop - 10, 0, H);
  gr.addColorStop(0, '#f6dea6'); gr.addColorStop(1, '#d4a75f');
  x.fillStyle = gr; x.fill();
  x.save(); x.clip();
  const cols = ['#c99a55', '#e9c98a', '#b58b4c', '#f2e2bf', '#a8c4cf', '#e7a98f'];
  for (let i = 0; i < W * 0.25; i++) {
    x.fillStyle = pick(cols);
    x.beginPath(); x.ellipse(rand(0, W), rand(sandTop, H), rand(1.5, 5) * F, rand(1, 3.5) * F, rand(0, 3), 0, TAU); x.fill();
  }
  x.restore();
}

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const oldW = W, oldH = H;
  W = innerWidth; H = innerHeight;
  tank.width = Math.round(W * DPR); tank.height = Math.round(H * DPR);
  F = clamp(Math.min(W, H) / 800, 0.55, 1.5);
  surfaceY = Math.max(28, H * 0.07);
  sandTop = H - Math.max(70, H * 0.17);
  buildBackgrounds();
  for (const d of S.decor) placeDecor(d);
  if (oldW) for (const c of S.creatures) { c.x *= W / oldW; c.y *= H / oldH; }
  if (S.drawing) layoutPaper();
}

// ---------------------------------------------------------------- sjødyr
const BASE_SIZE = { fish: 170, jelly: 150, crab: 135, star: 120, free: 190 };
function makeCreature(kind, img, o) {
  o = o || {};
  const c = {
    id: ++uid, kind, img, data: o.data || null, growth: o.growth || 1,
    x: rand(0.2, 0.8) * W, y: rand(surfaceY + 80, sandTop - 60), vx: 0, vy: 0,
    facing: Math.random() < 0.5 ? -1 : 1, face: 1, phase: rand(0, TAU), speed: rand(0.8, 1.2),
    voice: rand(0.85, 1.3), happy: 0, jump: 0, spin: 0, enter: 0, leaving: 0, held: false,
    tx: 0, ty: 0, tTimer: 0, pulseT: rand(0, 3), pulse: 0, rot: rand(0, TAU), rotDir: Math.random() < 0.5 ? -1 : 1,
    state: 'swim', homeDepth: rand(0.3, 0.7), pause: 0, walking: false, eaten: 0,
    color: avgColor(img), glow: null,
  };
  c.face = c.facing;
  if (kind === 'crab' || kind === 'star') c.state = 'walk';
  sizeCreature(c);
  pickTarget(c);
  if (c.state === 'walk') { c.y = homeY(c); c.tx = c.x; }
  return c;
}
function sizeCreature(c) {
  const base = BASE_SIZE[c.kind] * F * c.growth, k = base / Math.max(c.img.width, c.img.height);
  c.w = c.img.width * k; c.h = c.img.height * k;
}
function bounds(c) {
  const b = { x0: c.w / 2 + 6, x1: W - c.w / 2 - 6, y0: surfaceY + c.h / 2 + 6, y1: sandTop - c.h * 0.2 };
  if (b.x0 > b.x1) b.x0 = b.x1 = W / 2;
  if (b.y0 > b.y1) b.y0 = b.y1 = (surfaceY + sandTop) / 2;
  return b;
}
function homeY(c) { return sandTop + (H - sandTop) * c.homeDepth - c.h * 0.42; }
function pickTarget(c) {
  const b = bounds(c);
  if (Math.random() < 0.2) { c.tx = c.x + rand(-20, 20); c.ty = c.y + rand(-15, 15); } // hvile litt
  else { c.tx = rand(b.x0, b.x1); c.ty = rand(b.y0, b.y1); }
  c.tTimer = rand(4, 10);
}
function glowOf(c) {
  if (!c.glow) {
    const pad = 40, cv = document.createElement('canvas');
    cv.width = c.img.width + pad * 2; cv.height = c.img.height + pad * 2;
    const x = cv.getContext('2d');
    x.shadowColor = c.color; x.shadowBlur = 28; x.shadowOffsetX = 5000;
    x.drawImage(c.img, pad - 5000, pad); x.drawImage(c.img, pad - 5000, pad);
    c.glow = { cv, pad };
  }
  return c.glow;
}

function addCreature(c) {
  const alive = S.creatures.filter((k) => !k.leaving);
  if (alive.length >= MAX_CREATURES) sendAway(alive[0]);
  S.creatures.push(c);
}
function sendAway(c) { c.leaving = 0.001; c.held = false; sfx.bye(); Voice.say(SAY.bye); S.dirty = true; }

function happy(c) {
  c.happy = 1; c.jump = 1;
  if (c.kind === 'fish' || c.kind === 'star' || c.kind === 'free') c.spin = 1;
  if (c.kind === 'jelly') { c.pulse = 1; c.vy -= 40 * F; }
  sfx.happy(c.voice);
  for (let i = 0; i < 3; i++) addPart('heart', c.x + rand(-c.w * 0.3, c.w * 0.3), c.y - c.h * 0.4, rand(-15, 15), rand(-50, -30), 1.6, rand(12, 20) * F);
}

function holdPoint() {
  for (const p of ptrs.values()) if (p.mode === 'hold') return p;
  return null;
}
function nearestFood(c, sandOnly) {
  let best = null, bd = Infinity;
  for (const f of S.food) {
    if (f.eaten || (sandOnly && !f.onSand)) continue;
    const d = Math.hypot(f.x - c.x, f.y - c.y);
    if (d < bd) { bd = d; best = f; }
  }
  return best;
}
function tryEat(c, mx, my) {
  const r = Math.max(26 * F, c.w * 0.32);
  for (const f of S.food) {
    if (f.eaten || Math.hypot(f.x - mx, f.y - my) > r) continue;
    f.eaten = true; c.eaten++;
    c.growth = Math.min(1.4, c.growth + 0.012);
    c.happy = Math.min(1, c.happy + 0.35);
    sfx.chomp(c.voice); S.dirty = true;
    if (!saidEat && Voice.say(SAY.eat, true)) saidEat = true;
    if (c.eaten % 3 === 0) addPart('heart', mx, my - 10, 0, -40, 1.4, 16 * F);
    return;
  }
}

function updateCreature(c, dt) {
  sizeCreature(c);
  const sp0 = Math.hypot(c.vx, c.vy);
  c.phase += dt * (2 + sp0 / (30 * F) + c.happy * 4);
  c.happy = Math.max(0, c.happy - dt * 0.6);
  c.jump = Math.max(0, c.jump - dt * 1.6);
  c.spin = Math.max(0, c.spin - dt * 1.2);
  c.pulse = Math.max(0, c.pulse - dt * 1.4);

  if (c.enter > 0) {
    c.enter = Math.max(0, c.enter - dt * 0.7);
    if (c.enter === 0) { splash(c.x, c.y); if (c.kind === 'crab' || c.kind === 'star') { c.state = 'fall'; c.vy = 0; } }
    return;
  }
  if (c.leaving) {
    c.leaving += dt; c.y -= dt * 160 * F; c.x += c.face * dt * 50 * F;
    if (Math.random() < dt * 8) addBubble(c.x, c.y, rand(3, 7) * F);
    return;
  }
  if (c.held) { c.vx = c.vy = 0; return; }

  const slow = S.night ? 0.6 : 1, hp = holdPoint(), b = bounds(c);

  if (c.kind === 'fish' || c.kind === 'free') {
    // fri tegning svever rundt som en fisk
    let tx = c.tx, ty = c.ty, sp = (34 + 22 * c.speed) * F * slow;
    if (hp) { const a = c.id * 2.4 + T * 0.4; tx = hp.x + Math.cos(a) * 90 * F; ty = hp.y + Math.sin(a) * 60 * F; sp *= 1.5; }
    else {
      const f = nearestFood(c, false);
      if (f) { tx = f.x - c.face * c.w * 0.3; ty = f.y; sp *= 1.7; }
      else { c.tTimer -= dt; if (c.tTimer <= 0 || Math.hypot(tx - c.x, ty - c.y) < 15) pickTarget(c); }
    }
    tx = clamp(tx, b.x0, b.x1); ty = clamp(ty, b.y0, b.y1 + 40 * F);
    const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (60 * F));
    const a = Math.min(1, dt * 1.1);
    c.vx += (dx / d * sp * k - c.vx) * a;
    c.vy += (dy / d * sp * k * 0.7 - c.vy) * a;
    c.vx += S.tilt * 18 * F * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (Math.abs(c.vx) > 6 * F) c.facing = Math.sign(c.vx);
    c.face += (c.facing - c.face) * Math.min(1, dt * 3.5);
    tryEat(c, c.x + c.face * c.w * 0.3, c.y);
    if (Math.random() < dt * 0.12) addBubble(c.x + c.face * c.w * 0.45, c.y - c.h * 0.1, rand(2.5, 5) * F);
    softClamp(c, b, dt, 40 * F);
  } else if (c.kind === 'jelly') {
    c.pulseT -= dt;
    if (c.pulseT <= 0) { c.pulseT = rand(2.6, 4.2) / slow; c.vy -= rand(28, 44) * F; c.pulse = 1; }
    let tx = c.tx;
    if (hp) { tx = hp.x; if (hp.y < c.y && c.pulseT > 1.2) c.pulseT = 1.2; }
    else { c.tTimer -= dt; if (c.tTimer <= 0) pickTarget(c); }
    c.vy += 7 * F * dt; c.vy *= 1 - dt * 0.6;
    c.vx += (clamp((tx - c.x) * 0.06, -14 * F, 14 * F) - c.vx) * dt * 0.6;
    c.vx += S.tilt * 10 * F * dt;
    c.x += c.vx * dt; c.y += c.vy * dt;
    if (c.y > b.y1 && c.pulseT > 0.5) c.pulseT = 0.5;
    tryEat(c, c.x, c.y);
    softClamp(c, b, dt, 0);
  } else {
    // krabbe og sjøstjerne bor på sanden
    const hy = homeY(c);
    if (c.state === 'fall') {
      c.vy = Math.min(c.vy + 160 * F * dt, 110 * F); c.y += c.vy * dt;
      c.x = clamp(c.x, b.x0, b.x1);
      if (c.y >= hy) { c.y = hy; c.vy = 0; c.state = 'walk'; c.tx = c.x; sfx.drop(); puff(c.x, hy + c.h * 0.4); }
      return;
    }
    const crab = c.kind === 'crab', sp = (crab ? 34 : 9) * F * slow;
    let tx = c.tx;
    const f = nearestFood(c, true);
    if (hp) tx = hp.x;
    else if (f && (crab || Math.abs(f.x - c.x) < 250 * F)) tx = f.x;
    else if (c.pause > 0) { c.pause -= dt; tx = c.x; }
    else if (Math.abs(c.tx - c.x) < 4) { c.pause = rand(1, 4); c.tx = rand(b.x0, b.x1); }
    tx = clamp(tx, b.x0, b.x1);
    const dx = tx - c.x;
    c.walking = Math.abs(dx) > 3;
    c.vx = c.walking ? Math.sign(dx) * Math.min(sp, Math.abs(dx) * 2) : 0;
    c.x += c.vx * dt;
    c.y += (hy - c.y) * Math.min(1, dt * 3);
    if (!crab) c.rot += dt * (0.12 + (c.walking ? 0.2 : 0)) * c.rotDir;
    tryEat(c, c.x, c.y + c.h * 0.2);
  }
}
function softClamp(c, b, dt, extra) {
  const k = Math.min(1, dt * 3);
  c.x += (clamp(c.x, b.x0, b.x1) - c.x) * k;
  c.y += (clamp(c.y, b.y0, b.y1 + extra) - c.y) * k;
}

function drawCreature(c) {
  const enter = c.enter > 0 ? 1 + Math.pow(c.enter, 2) * 1.6 : 1;
  let ex = c.x, ey = c.y;
  if (c.enter > 0) { ex = lerp(c.x, W / 2, c.enter); ey = lerp(c.y, H * 0.45, c.enter); }
  const alpha = c.leaving ? clamp(1 - c.leaving / 1.6, 0, 1) : 1;
  if (alpha <= 0) return;
  g.save();
  g.globalAlpha = alpha;
  g.translate(ex, ey - Math.sin(c.jump * Math.PI) * 38 * F);
  if (c.held) g.scale(1.08, 1.08);
  g.scale(enter, enter);
  const w = c.w, h = c.h, img = c.img, iw = img.width, ih = img.height;
  const spin = c.spin > 0 ? (1 - Math.cos((1 - c.spin) * Math.PI)) / 2 * TAU : 0;

  if (c.kind === 'fish') {
    g.rotate(Math.atan2(c.vy, Math.abs(c.vx) + 25 * F) * 0.5 * Math.sign(c.face || 1) + spin);
    const fx = Math.sign(c.face || 1) * Math.max(0.18, Math.abs(c.face));
    g.scale(fx, 1);
    if (S.night) drawGlow(c, w, h);
    const N = 14, sw = w / N, srcW = iw / N, amp = h * 0.07 * (1 + c.happy * 1.4);
    for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, dy = Math.sin(c.phase - u * 4) * amp * Math.pow(1 - u, 1.6);
      g.drawImage(img, i * srcW, 0, Math.min(srcW + 1, iw - i * srcW), ih, -w / 2 + i * sw, -h / 2 + dy, sw + 0.8, h);
    }
  } else if (c.kind === 'free') {
    // fri tegning: speilvendes ikke (den kan være hva som helst, også bokstaver), men vugger og svaier litt
    g.translate(0, Math.sin(c.phase * 0.7) * 5 * F);
    g.rotate(Math.sin(c.phase * 0.5) * 0.06 + clamp(c.vx / (300 * F), -0.12, 0.12) + spin);
    if (S.night) drawGlow(c, w, h);
    g.drawImage(img, -w / 2, -h / 2, w, h);
  } else if (c.kind === 'jelly') {
    const p = Math.sin(c.pulse * Math.PI);
    g.scale(1 + p * 0.1, 1 - p * 0.12);
    if (S.night) drawGlow(c, w, h);
    const N = 12, sh = h / N, srcH = ih / N;
    for (let j = 0; j < N; j++) {
      const v = (j + 0.5) / N, dx = Math.sin(c.phase * 0.8 + v * 5) * w * 0.05 * v;
      g.drawImage(img, 0, j * srcH, iw, Math.min(srcH + 1, ih - j * srcH), -w / 2 + dx, -h / 2 + j * sh, w, sh + 0.8);
    }
  } else {
    if (c.kind === 'crab') {
      if (c.walking) { g.translate(0, -Math.abs(Math.sin(c.phase * 5)) * 3 * F); g.rotate(Math.sin(c.phase * 5) * 0.04); }
      if (c.happy > 0) g.rotate(Math.sin(c.phase * 9) * 0.08 * c.happy);
    } else {
      g.rotate(c.rot + spin);
      const br = 1 + Math.sin(c.phase * 1.2) * 0.03; g.scale(br, br);
    }
    if (S.night) drawGlow(c, w, h);
    g.drawImage(img, -w / 2, -h / 2, w, h);
  }
  g.restore();
}
function drawGlow(c, w, h) {
  const gl = glowOf(c), k = w / c.img.width;
  g.save(); g.globalAlpha *= 0.75 + Math.sin(T * 1.5 + c.id) * 0.25;
  g.drawImage(gl.cv, -w / 2 - gl.pad * k, -h / 2 - gl.pad * k, gl.cv.width * k, gl.cv.height * k);
  g.restore();
}
function drawShadow(c) {
  if (c.enter > 0 || c.leaving) return;
  let sy, a;
  if (c.kind === 'crab' || c.kind === 'star') { sy = c.y + c.h * 0.42; a = 0.22; }
  else { sy = sandTop + 14 * F; a = 0.18 * clamp(1 - (sandTop - c.y) / (H * 0.8), 0.2, 1); }
  g.fillStyle = `rgba(60,40,10,${a})`;
  g.beginPath(); g.ellipse(c.x, sy, c.w * 0.38, 7 * F, 0, 0, TAU); g.fill();
}

// ---------------------------------------------------------------- mat, bobler, gnister
function dropFood(x, y) {
  sfx.plop();
  for (let i = 0; i < 4; i++) {
    S.food.push({ x: x + rand(-16, 16) * F, y: y + rand(-10, 10) * F, seed: rand(0, TAU), age: 0, onSand: false,
      restY: sandTop + rand(6, 34) * F, restAt: 0, eaten: false, col: pick(['#d9772b', '#b85c22', '#e8a33c']) });
  }
  if (S.food.length > 80) S.food.splice(0, S.food.length - 80);
}
function updateFood(dt) {
  for (const f of S.food) {
    f.age += dt;
    if (!f.onSand) {
      f.y += 24 * F * dt;
      f.x += (Math.sin(f.age * 2.5 + f.seed) * 14 + S.tilt * 40) * F * dt;
      if (f.y >= f.restY) { f.y = f.restY; f.onSand = true; f.restAt = f.age; }
    } else f.x += S.tilt * 8 * F * dt;
    f.x = clamp(f.x, 6, W - 6);
  }
  S.food = S.food.filter((f) => !f.eaten && !(f.onSand && f.age - f.restAt > 30));
}
function drawFood() {
  for (const f of S.food) {
    const a = f.onSand ? clamp(1 - (f.age - f.restAt - 26) / 4, 0, 1) : 1;
    g.globalAlpha = a;
    g.fillStyle = f.col; g.beginPath(); g.arc(f.x, f.y, 4.5 * F, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(f.x - 1.4 * F, f.y - 1.4 * F, 1.5 * F, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
}
function addBubble(x, y, r) {
  if (S.bubbles.length > 160) return;
  S.bubbles.push({ x, y, r, seed: rand(0, TAU), age: 0 });
}
function updateBubbles(dt) {
  for (const b of S.bubbles) {
    b.age += dt;
    b.y -= (26 + b.r * 3.5) * F * dt;
    b.x += (Math.sin(b.age * 3 + b.seed) * 10 - S.tilt * 30) * F * dt;
    if (b.y < waveY(b.x) + b.r) { b.dead = true; if (b.r > 5 * F) addPart('ring', b.x, b.y, 0, 0, 0.35, b.r); }
  }
  S.bubbles = S.bubbles.filter((b) => !b.dead);
}
function drawBubbles() {
  g.lineWidth = 1.8 * F;
  for (const b of S.bubbles) {
    g.fillStyle = 'rgba(255,255,255,.18)'; g.strokeStyle = 'rgba(255,255,255,.75)';
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.beginPath(); g.arc(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.22, 0, TAU); g.fill();
  }
}
function addPart(type, x, y, vx, vy, life, size, col) {
  if (S.parts.length > 300) return;
  S.parts.push({ type, x, y, vx, vy, life, max: life, size, col });
}
function splash(x, y) {
  sfx.splash();
  for (let i = 0; i < 16; i++) { const a = rand(0, TAU), s = rand(60, 180) * F; addPart('drop', x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.5, 0.9), rand(4, 9) * F); }
  for (let i = 0; i < 14; i++) addBubble(x + rand(-50, 50) * F, y + rand(-30, 30) * F, rand(3, 10) * F);
}
function puff(x, y) {
  for (let i = 0; i < 8; i++) addPart('puff', x + rand(-20, 20) * F, y, rand(-30, 30) * F, rand(-25, -5) * F, rand(0.5, 0.9), rand(6, 12) * F);
}
function sparkle(x, y, n, col) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(30, 120) * F; addPart('spark', x, y, Math.cos(a) * s, Math.sin(a) * s, rand(0.6, 1.1), rand(5, 10) * F, col); }
}
function updateParts(dt) {
  for (const p of S.parts) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.type === 'drop' || p.type === 'spark') { p.vx *= 1 - dt * 2.5; p.vy *= 1 - dt * 2.5; }
  }
  S.parts = S.parts.filter((p) => p.life > 0);
}
function drawParts() {
  for (const p of S.parts) {
    const t = p.life / p.max;
    g.globalAlpha = clamp(t * 1.5, 0, 1);
    if (p.type === 'heart') { g.fillStyle = '#ff5fa2'; heartPath(g, p.x, p.y, p.size * (1.2 - t * 0.2)); g.fill(); }
    else if (p.type === 'drop') { g.fillStyle = '#e6f8ff'; g.beginPath(); g.arc(p.x, p.y, p.size * t, 0, TAU); g.fill(); }
    else if (p.type === 'puff') { g.fillStyle = '#ecd29a'; g.beginPath(); g.arc(p.x, p.y, p.size * (1.6 - t), 0, TAU); g.fill(); }
    else if (p.type === 'ring') { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, p.size * (2 - t), 0, TAU); g.stroke(); }
    else if (p.type === 'spark') {
      g.fillStyle = p.col || '#fff6a8'; const s = p.size * t;
      g.beginPath(); g.moveTo(p.x, p.y - s); g.lineTo(p.x + s * 0.3, p.y - s * 0.3); g.lineTo(p.x + s, p.y); g.lineTo(p.x + s * 0.3, p.y + s * 0.3);
      g.lineTo(p.x, p.y + s); g.lineTo(p.x - s * 0.3, p.y + s * 0.3); g.lineTo(p.x - s, p.y); g.lineTo(p.x - s * 0.3, p.y - s * 0.3); g.fill();
    }
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- pynt
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
const DECOR = {
  weed: { w: 80, h: 200 },
  pinkweed: { w: 70, h: 160 },
  chest: { w: 130, h: 110 },
  coral: { e: '🪸', s: 120 },
  castle: { e: '🏰', s: 150 },
  rock: { e: '🪨', s: 100 },
  shell: { e: '🐚', s: 70 },
  anchor: { e: '⚓', s: 110 },
  gem: { e: '💎', s: 60 },
};
const emojiCache = {};
function emojiImg(e) {
  if (!emojiCache[e]) {
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const x = c.getContext('2d'); x.font = `128px ${EMOJI_FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(e, 80, 86);
    emojiCache[e] = c;
  }
  return emojiCache[e];
}
function makeDecor(type, fx, fy) {
  return { type, fx, fy, x: 0, y: 0, seed: rand(0, 10), open: 0, openT: 0, wob: 0, drag: false, ty: 0 };
}
function placeDecor(d) { d.x = d.fx * W; d.y = d.ty = sandTop + d.fy * (H - sandTop); }
function decorScale(d) { return F * (0.8 + 0.4 * clamp((d.y - sandTop) / (H - sandTop), 0, 1.2)); }
function decorBox(d) {
  const def = DECOR[d.type], s = decorScale(d), w = (def.w || def.s) * s, h = (def.h || def.s) * s;
  return { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - h, y1: d.y + 6 };
}
function drawDecor(d) {
  const def = DECOR[d.type], s = decorScale(d);
  g.save(); g.translate(d.x, d.y);
  if (d.wob > 0) g.rotate(Math.sin(d.wob * 20) * 0.08 * d.wob);
  if (d.drag) g.scale(1.08, 1.08);
  if (d.type === 'weed' || d.type === 'pinkweed') drawWeed(d, s);
  else if (d.type === 'chest') drawChest(d, s);
  else {
    const z = def.s * s * 1.15;
    g.drawImage(emojiImg(def.e), -z / 2, -z * 0.9, z, z);
  }
  g.restore();
}
function drawWeed(d, s) {
  const pink = d.type === 'pinkweed', H0 = DECOR[d.type].h * s, blades = pink ? 3 : 4;
  for (let k = 0; k < blades; k++) {
    const off = (k - (blades - 1) / 2) * 14 * s, hh = H0 * (0.7 + 0.3 * ((k * 7 + 3) % 4) / 3);
    g.strokeStyle = pink ? (k % 2 ? '#ff6fb5' : '#e04f9a') : (k % 2 ? '#3fb55a' : '#2c9446');
    g.lineCap = 'round';
    let px = off, py = 0;
    for (let i = 1; i <= 10; i++) {
      const nx = off + Math.sin(T * 1.1 + i * 0.45 + d.seed + k) * i * 2.2 * s + S.tilt * i * 3 * s;
      const ny = -hh * i / 10;
      g.lineWidth = (1 - i / 11) * 14 * s + 3;
      g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
      px = nx; py = ny;
    }
    if (pink) { g.fillStyle = '#ffd1ec'; g.beginPath(); g.arc(px, py, 6 * s, 0, TAU); g.fill(); }
  }
}
function drawChest(d, s) {
  g.scale(s, s);
  g.lineJoin = 'round';
  if (d.open > 0) {
    g.fillStyle = `rgba(255,230,120,${0.5 * d.open})`;
    g.beginPath(); g.arc(0, -55, 70 * d.open, 0, TAU); g.fill();
  }
  g.fillStyle = '#9a5f2c'; g.strokeStyle = '#5a3515'; g.lineWidth = 6;
  g.beginPath(); g.rect(-60, -55, 120, 55); g.fill(); g.stroke();
  if (d.open > 0) {
    g.fillStyle = '#ffd23f';
    for (const [cx, cy] of [[-30, -58], [-8, -64], [16, -60], [38, -56], [4, -54]]) { g.beginPath(); g.arc(cx, cy, 10, 0, TAU); g.fill(); }
  }
  g.fillStyle = '#e0b03a'; g.fillRect(-48, -55, 12, 55); g.fillRect(36, -55, 12, 55);
  g.save(); g.translate(-60, -55); g.rotate(-d.open * 1.15);
  g.fillStyle = '#ad6b33';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -18); g.quadraticCurveTo(60, -52, 120, -18); g.lineTo(120, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = '#e0b03a'; g.fillRect(12, -30, 12, 30); g.fillRect(96, -30, 12, 30);
  g.fillStyle = '#ffd23f'; g.strokeStyle = '#5a3515'; g.lineWidth = 3;
  g.beginPath(); g.rect(52, -8, 16, 18); g.fill(); g.stroke();
  g.restore();
}
function tapDecor(d) {
  d.wob = 1;
  const b = decorBox(d);
  if (d.type === 'chest') {
    d.openT = d.openT > 0 ? 0 : 5;
    if (d.openT) { sfx.treasure(); sparkle(d.x, b.y0 + 20 * F, 14, '#ffe066'); for (let i = 0; i < 10; i++) addBubble(d.x + rand(-30, 30) * F, b.y0 + 20 * F, rand(3, 9) * F); }
    else sfx.click();
  } else if (d.type === 'castle') {
    sfx.bubble(); for (let i = 0; i < 12; i++) addBubble(d.x + rand(-15, 15) * F, b.y0 + 20 * F + i * 6, rand(3, 9) * F);
  } else if (d.type === 'gem' || d.type === 'shell') { sfx.treasure(); sparkle(d.x, (b.y0 + b.y1) / 2, 10); }
  else sfx.pick();
}
function updateDecor(dt) {
  for (const d of S.decor) {
    d.wob = Math.max(0, d.wob - dt * 1.5);
    if (d.openT > 0) d.openT = Math.max(0, d.openT - dt);
    d.open += ((d.openT > 0 ? 1 : 0) - d.open) * Math.min(1, dt * 5);
    if (!d.drag && Math.abs(d.y - d.ty) > 0.5) d.y += (d.ty - d.y) * Math.min(1, dt * 8);
    if (d.type === 'castle' && Math.random() < dt * 0.4) { const b = decorBox(d); addBubble(d.x + rand(-10, 10) * F, b.y0 + 25 * F, rand(2, 5) * F); }
  }
}

// ---------------------------------------------------------------- bakgrunn
function waveY(x) {
  return surfaceY + Math.sin(x * 0.012 + T * 1.1) * 4 * F + Math.sin(x * 0.031 - T * 0.7) * 2 * F - (x - W / 2) * S.tilt * 0.12;
}
let bubblerT = 0;
function drawBackground() {
  g.drawImage(S.night ? bgNight : bgDay, 0, 0, W, H);
  if (!S.night) {
    // solstråler
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 4; i++) {
      const x = W * (0.12 + 0.26 * i) + Math.sin(T * 0.12 + i * 1.7) * W * 0.05, w1 = 30 * F, w2 = 120 * F, sk = 80 * F;
      const gr = g.createLinearGradient(0, surfaceY, 0, sandTop);
      gr.addColorStop(0, `rgba(255,255,255,${0.12 + 0.04 * Math.sin(T * 0.5 + i)})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(x - w1, surfaceY); g.lineTo(x + w1, surfaceY); g.lineTo(x + w2 + sk, sandTop); g.lineTo(x - w2 + sk, sandTop); g.fill();
    }
    g.restore();
  } else {
    // lysende plankton
    g.fillStyle = 'rgba(180,255,240,.7)';
    for (let i = 0; i < 26; i++) {
      const px = (i * 137.5 + Math.sin(T * 0.2 + i) * 40) % W, py = surfaceY + ((i * 91.7 + T * 6 * (1 + i % 3)) % (sandTop - surfaceY));
      g.globalAlpha = 0.4 + 0.4 * Math.sin(T * 2 + i); g.beginPath(); g.arc(px, sandTop - (py - surfaceY), 1.8 * F, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  // luft over vannet
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0);
  for (let x = W; x >= 0; x -= 16) g.lineTo(x, waveY(x));
  g.closePath();
  g.fillStyle = S.night ? 'rgba(120,150,220,.35)' : 'rgba(230,250,255,.6)'; g.fill();
  g.beginPath();
  for (let x = 0; x <= W; x += 16) x ? g.lineTo(x, waveY(x)) : g.moveTo(x, waveY(x));
  g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 3 * F; g.stroke();
  // sand
  g.drawImage(sandImg, 0, 0, W, H);
  if (S.night) { g.fillStyle = 'rgba(10,25,70,.55)'; g.fillRect(0, sandTop - 15, W, H); }
  // fast boblestein
  const bx = W * 0.93, by = sandTop + 22 * F;
  g.fillStyle = S.night ? '#4b5a78' : '#8f9aa8';
  for (const [ox, oy, r] of [[-18, 4, 16], [12, 6, 19], [0, -8, 14]]) { g.beginPath(); g.arc(bx + ox * F, by + oy * F, r * F, 0, TAU); g.fill(); }
}

// ================================================================== BERØRING I AKVARIET
const ptrs = new Map();
const byeEl = $('bye'), trayEl = $('tray');
function inBye(x, y) {
  const r = byeEl.getBoundingClientRect();
  return Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < r.width * 0.75;
}
function inTray(x, y) {
  if (trayEl.classList.contains('hidden')) return false;
  const r = trayEl.getBoundingClientRect();
  return x >= r.left - 10 && x <= r.right + 10 && y >= r.top - 10 && y <= r.bottom + 10;
}
function hitCreature(x, y) {
  for (let i = S.creatures.length - 1; i >= 0; i--) {
    const c = S.creatures[i];
    if (c.leaving || c.enter > 0) continue;
    if (Math.abs(x - c.x) < c.w * 0.5 + 10 && Math.abs(y - c.y) < c.h * 0.5 + 10) return c;
  }
  return null;
}
function hitDecor(x, y) {
  const list = S.decor.slice().sort((a, b) => b.y - a.y);
  for (const d of list) { const b = decorBox(d); if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) return d; }
  return null;
}
function updateDragUi() {
  let drag = false, hot = false;
  for (const p of ptrs.values()) if (p.moved && (p.mode === 'creature' || p.mode === 'decor')) { drag = true; if (inBye(p.x, p.y)) hot = true; }
  byeEl.classList.toggle('show', drag);
  byeEl.classList.toggle('hot', hot);
}

tank.addEventListener('pointerdown', (e) => {
  e.preventDefault(); unlockAll();
  const x = e.clientX, y = e.clientY;
  const p = { id: e.pointerId, x, y, sx: x, sy: y, t0: performance.now(), mode: 'water', target: null, moved: false, lx: x, ly: y };
  const bub = S.bubbles.find((b) => b.r > 5 * F && Math.hypot(b.x - x, b.y - y) < b.r + 14);
  if (bub) { bub.dead = true; sfx.pop(); addPart('ring', bub.x, bub.y, 0, 0, 0.4, bub.r); sparkle(bub.x, bub.y, 4); p.mode = 'done'; }
  else {
    const c = hitCreature(x, y);
    if (c) { p.mode = 'creature'; p.target = c; p.ox = c.x - x; p.oy = c.y - y; }
    else { const d = hitDecor(x, y); if (d) { p.mode = 'decor'; p.target = d; p.ox = d.x - x; p.oy = d.y - y; } }
  }
  ptrs.set(e.pointerId, p);
  welcome();
});
window.addEventListener('pointermove', (e) => {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  p.x = e.clientX; p.y = e.clientY;
  if (!p.moved && Math.hypot(p.x - p.sx, p.y - p.sy) > 14) {
    p.moved = true;
    if (p.mode === 'creature') {
      const c = p.target;
      if (c.held || c.leaving) p.mode = 'done';
      else { c.held = true; c.state = c.state === 'fall' ? 'walk' : c.state; sfx.pick(); }
    } else if (p.mode === 'decor') { p.target.drag = true; sfx.pick(); }
  }
  if (!p.moved) return;
  if (p.mode === 'creature') { p.target.x = p.x + p.ox; p.target.y = p.y + p.oy; }
  else if (p.mode === 'decor') { p.target.x = p.x + p.ox; p.target.y = p.y + p.oy; }
  else if (p.mode === 'water') {
    // fingeren lager bobler når den sveiper i vannet
    if (Math.hypot(p.x - p.lx, p.y - p.ly) > 22 * F) { addBubble(p.x, p.y, rand(3, 8) * F); p.lx = p.x; p.ly = p.y; if (Math.random() < 0.3) sfx.bubble(); }
  }
  updateDragUi();
});
function endPointer(e) {
  const p = ptrs.get(e.pointerId);
  if (!p) return;
  ptrs.delete(e.pointerId);
  const dur = performance.now() - p.t0;
  if (p.mode === 'creature') {
    const c = p.target;
    if (!p.moved) happy(c);
    else {
      c.held = false;
      if (inBye(p.x, p.y)) sendAway(c);
      else {
        sfx.drop();
        if (c.kind === 'crab' || c.kind === 'star') { c.state = 'fall'; c.vy = 0; }
        pickTarget(c);
      }
    }
  } else if (p.mode === 'decor') {
    const d = p.target;
    if (!p.moved) tapDecor(d);
    else {
      d.drag = false;
      if (inBye(p.x, p.y) || inTray(p.x, p.y)) { S.decor.splice(S.decor.indexOf(d), 1); puff(d.x, d.y); sfx.bye(); }
      else {
        d.x = clamp(d.x, 20, W - 20);
        d.fx = d.x / W;
        d.ty = clamp(d.y, sandTop + 14 * F, H - 8 * F);
        d.fy = (d.ty - sandTop) / (H - sandTop);
        sfx.drop(); puff(d.x, d.ty);
      }
      S.dirty = true;
    }
  } else if (p.mode === 'water' && !p.moved && dur < 450 && e.type === 'pointerup') {
    dropFood(p.x, Math.max(p.y, surfaceY + 10));
  }
  updateDragUi();
}
window.addEventListener('pointerup', endPointer);
window.addEventListener('pointercancel', endPointer);
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

function updatePointers() {
  const now = performance.now();
  for (const p of ptrs.values()) {
    // hold fingeren stille i vannet: dyrene kommer svømmende
    if (p.mode === 'water' && !p.moved && now - p.t0 > 450) { p.mode = 'hold'; sfx.call(); }
    if (p.mode === 'hold' && Math.random() < 0.25) addPart('spark', p.x + rand(-20, 20), p.y + rand(-20, 20), rand(-20, 20), rand(-30, -10), 0.7, 6 * F);
  }
}

// ---------------------------------------------------------------- knapper i akvariet
function setIcons() {
  $('btnNight').textContent = S.night ? '☀️' : '🌙';
  $('btnSound').textContent = S.sound ? '🔊' : '🔇';
}
function onTap(el, fn) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); unlockAll(); fn(e); welcome(); });
}
onTap($('btnNight'), () => { S.night = !S.night; setIcons(); sfx.magic(); S.dirty = true; });
onTap($('btnSound'), () => { S.sound = !S.sound; AU.setOn(S.sound); if (!S.sound) Voice.stop(); setIcons(); sfx.click(); S.dirty = true; });
onTap($('btnDraw'), () => { sfx.magic(); openDraw(); });
onTap($('btnDecor'), () => {
  const open = trayEl.classList.toggle('hidden') === false;
  $('btnDecor').classList.toggle('on', open); sfx.click();
});
function buildTray() {
  for (const type of Object.keys(DECOR)) {
    const el = document.createElement('button'); el.className = 'titem'; el.dataset.type = type;
    const def = DECOR[type];
    if (def.e) el.textContent = def.e;
    else {
      const cv = document.createElement('canvas'); cv.width = cv.height = 120; el.appendChild(cv);
      const x = cv.getContext('2d'), d = makeDecor(type, 0, 0), sv = g;
      // tegn ikonet med samme kode som i akvariet
      d.x = 60; d.y = 112; g = x; const oldF = F; F = 1;
      const s = 100 / Math.max(def.w, def.h);
      x.translate(60, 112); x.scale(s, s); x.translate(-60, -112);
      d.y = 112; drawDecorRaw(d, 1);
      g = sv; F = oldF;
    }
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault(); unlockAll();
      const d = makeDecor(type, 0, 0); d.x = e.clientX; d.y = e.clientY + 30 * F; d.drag = true;
      S.decor.push(d); sfx.pick();
      ptrs.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t0: performance.now(), mode: 'decor', target: d, moved: true, ox: 0, oy: 30 * F });
      try { el.releasePointerCapture(e.pointerId); } catch (er) { /* */ }
      updateDragUi();
    });
    trayEl.appendChild(el);
  }
}
function drawDecorRaw(d, s) {
  g.save(); g.translate(d.x, d.y);
  if (d.type === 'chest') drawChest(d, s); else drawWeed(d, s);
  g.restore();
}

// ================================================================== TEGNEBORDET
const drawEl = $('drawScreen'), paper = $('paper'), ink = $('ink'), guide = $('guide');
const ictx = ink.getContext('2d', { willReadFrequently: true }), gctx = guide.getContext('2d');
const COLORS = ['#ff4d4d', '#ff9a2e', '#ffd93b', '#4cd36b', '#2ed3c6', '#3b82ff', '#9b5cff', '#ff6fb5', '#9a6332', '#26304a', '#ffffff', 'rainbow'];
const D = { kind: 'fish', color: COLORS[0], tool: 'pen', size: 1, undo: [], strokes: new Map(), hue: 0, penAt: 0 };
const SIZES = [7, 16, 32];

const GUIDES = {
  fish(x, w, h) {
    x.beginPath(); x.ellipse(w * 0.56, h * 0.5, w * 0.3, h * 0.26, 0, 0, TAU);
    x.moveTo(w * 0.27, h * 0.5); x.lineTo(w * 0.07, h * 0.26); x.lineTo(w * 0.07, h * 0.74); x.closePath();
  },
  jelly(x, w, h) {
    x.beginPath(); x.ellipse(w * 0.5, h * 0.5, w * 0.27, h * 0.36, 0, Math.PI, 0); x.closePath();
    for (let i = 0; i < 5; i++) {
      const sx = w * (0.32 + i * 0.09); x.moveTo(sx, h * 0.5);
      for (let k = 1; k <= 4; k++) x.lineTo(sx + (k % 2 ? 1 : -1) * w * 0.025, h * (0.5 + k * 0.1));
    }
  },
  crab(x, w, h) {
    x.beginPath(); x.ellipse(w * 0.5, h * 0.6, w * 0.24, h * 0.17, 0, 0, TAU);
    for (const sx of [0.2, 0.8]) { x.moveTo(w * sx + h * 0.1, h * 0.3); x.arc(w * sx, h * 0.3, h * 0.1, 0, TAU); }
    x.moveTo(w * 0.33, h * 0.5); x.lineTo(w * 0.22, h * 0.4); x.moveTo(w * 0.67, h * 0.5); x.lineTo(w * 0.78, h * 0.4);
    for (let i = 0; i < 3; i++) {
      x.moveTo(w * 0.34, h * (0.66 + i * 0.04)); x.lineTo(w * (0.2 - i * 0.03), h * (0.76 + i * 0.06));
      x.moveTo(w * 0.66, h * (0.66 + i * 0.04)); x.lineTo(w * (0.8 + i * 0.03), h * (0.76 + i * 0.06));
    }
  },
  star(x, w, h) { starPath(x, w * 0.5, h * 0.53, h * 0.42, h * 0.18); },
  free() {},   // fri tegning: ingen prikker å følge
};
const EYES = { fish: [[0.74, 0.43]], jelly: [[0.43, 0.38], [0.57, 0.38]], crab: [[0.43, 0.42], [0.57, 0.42]], star: [[0.45, 0.48], [0.55, 0.48]], free: [] };

function drawGuide() {
  const w = guide.width, h = guide.height;
  gctx.clearRect(0, 0, w, h);
  gctx.save();
  // Hjelpestreken må synes godt, også på iPad i dagslys: mørk blå, tykke prikker og en svak farge inni formen.
  if (D.kind === 'jelly') {   // bare hatten fylles, ikke mellom tentaklene
    gctx.beginPath(); gctx.ellipse(w * 0.5, h * 0.5, w * 0.27, h * 0.36, 0, Math.PI, 0); gctx.closePath();
    gctx.fillStyle = 'rgba(47,164,224,.12)'; gctx.fill();
    GUIDES.jelly(gctx, w, h);
  } else {
    GUIDES[D.kind](gctx, w, h);
    gctx.fillStyle = 'rgba(47,164,224,.12)'; gctx.fill();
  }
  gctx.setLineDash([w * 0.022, w * 0.016]); gctx.lineWidth = Math.max(3, w * 0.0095); gctx.lineCap = gctx.lineJoin = 'round';
  gctx.strokeStyle = 'rgba(29,78,150,.62)';
  gctx.stroke();
  gctx.fillStyle = 'rgba(29,78,150,.45)';
  for (const [ex, ey] of EYES[D.kind]) { gctx.beginPath(); gctx.arc(w * ex, h * ey, w * 0.018, 0, TAU); gctx.fill(); }
  gctx.restore();
}
function buildKinds() {
  const box = $('kinds');
  for (const k of Object.keys(GUIDES)) {
    const b = document.createElement('button'); b.className = 'kind' + (k === D.kind ? ' on' : ''); b.dataset.kind = k;
    const cv = document.createElement('canvas'); cv.width = 152; cv.height = 108; b.appendChild(cv);
    const x = cv.getContext('2d');
    x.lineJoin = x.lineCap = 'round';
    if (k === 'free') {
      // fri tegning: en regnbue-krusedull
      const cols = ['#ff4d4d', '#ff9a2e', '#ffd93b', '#4cd36b', '#2fa4e0', '#9b5cff'];
      x.lineWidth = 9;
      for (let i = 0; i < 5; i++) {
        x.strokeStyle = cols[i]; x.beginPath();
        const t0 = i / 5, t1 = (i + 1) / 5 + 0.01;
        for (let t = t0; t <= t1; t += 0.01) {
          const px = 20 + t * 112, py = 54 + Math.sin(t * 14) * 26 * Math.sin(t * Math.PI);
          if (t === t0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.stroke();
      }
      x.fillStyle = cols[5]; x.beginPath(); x.arc(134, 54, 7, 0, TAU); x.fill();
    } else {
      x.fillStyle = { fish: '#ff9a2e', jelly: '#ff8fd0', crab: '#ff4d4d', star: '#ffd93b' }[k];
      x.strokeStyle = '#26304a'; x.lineWidth = 5;
      GUIDES[k](x, 152, 108); x.fill(); x.stroke();
    }
    x.fillStyle = '#26304a';
    for (const [ex, ey] of EYES[k]) { x.beginPath(); x.arc(152 * ex, 108 * ey, 5, 0, TAU); x.fill(); }
    onTap(b, () => {
      D.kind = k; box.querySelectorAll('.kind').forEach((el) => el.classList.toggle('on', el === b));
      layoutPaper(); drawGuide(); sfx.color(Object.keys(GUIDES).indexOf(k) + 3); Voice.say(SAY.draw(k));
    });
    box.appendChild(b);
  }
}
function buildColors() {
  const box = $('colors');
  COLORS.forEach((col, i) => {
    const b = document.createElement('button');
    b.className = 'swatch' + (col === 'rainbow' ? ' rainbow' : '') + (i === 0 ? ' on' : '');
    if (col !== 'rainbow') b.style.background = col;
    b.setAttribute('aria-label', 'Farge');
    onTap(b, () => {
      D.color = col; box.querySelectorAll('.swatch').forEach((el) => el.classList.toggle('on', el === b));
      if (D.tool === 'eraser' || D.tool === 'eye') setTool('pen');
      document.documentElement.style.setProperty('--cur', col === 'rainbow' ? '#9b5cff' : col);
      sfx.color(i);
    });
    box.appendChild(b);
  });
  document.documentElement.style.setProperty('--cur', COLORS[0]);
}
function setTool(t) {
  D.tool = t;
  document.querySelectorAll('#tools .tool').forEach((el) => el.classList.toggle('on', el.dataset.tool === t));
}
document.querySelectorAll('#tools .tool').forEach((el) => onTap(el, () => { setTool(el.dataset.tool); sfx.click(); }));
document.querySelectorAll('#sizes .size').forEach((el) => onTap(el, () => {
  D.size = +el.dataset.size; document.querySelectorAll('#sizes .size').forEach((s) => s.classList.toggle('on', s === el)); sfx.color(D.size * 2);
}));

function layoutPaper() {
  const wrap = $('paperWrap'), aw = wrap.clientWidth, ah = wrap.clientHeight;
  if (!aw || !ah) return;
  // Med dyr er arket 4:3, så hjelpestreken får riktig form. Fri tegning bruker all plassen som er ledig
  // (på en mobil blir arket mye større da).
  const free = D.kind === 'free';
  drawEl.classList.toggle('free', free);
  let pw = aw, ph = aw * 0.75;
  if (free) ph = ah;
  else if (ph > ah) { ph = ah; pw = ah / 0.75; }
  pw = Math.floor(pw); ph = Math.floor(ph);
  paper.style.width = pw + 'px'; paper.style.height = ph + 'px';
  const k = Math.min(DPR, 1100 / Math.max(pw, ph));
  const cw = Math.round(pw * k), ch = Math.round(ph * k);
  if (ink.width !== cw || ink.height !== ch) {
    let old = null;
    if (ink.width > 1 && hasInk()) { old = document.createElement('canvas'); old.width = ink.width; old.height = ink.height; old.getContext('2d').drawImage(ink, 0, 0); }
    ink.width = guide.width = cw; ink.height = guide.height = ch;
    if (old) {
      // behold tegningen uten å strekke den: skaler den så den får plass, og legg den midt på
      const f = Math.min(cw / old.width, ch / old.height), dw = old.width * f, dh = old.height * f;
      ictx.drawImage(old, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    }
    D.undo = [];
  }
  drawGuide();
}
function inkScale() { return ink.width / ink.getBoundingClientRect().width; }
function toInk(e) {
  const r = ink.getBoundingClientRect(), k = ink.width / r.width;
  return { x: (e.clientX - r.left) * k, y: (e.clientY - r.top) * k };
}
function pushUndo() {
  D.undo.push(ictx.getImageData(0, 0, ink.width, ink.height));
  if (D.undo.length > 8) D.undo.shift();
  refreshDone();
}
function hasInk() {
  const d = ictx.getImageData(0, 0, ink.width, ink.height).data;
  let n = 0;
  for (let i = 3; i < d.length; i += 16) if (d[i] > 16 && ++n > 60) return true;
  return false;
}
let doneCheck = 0;
function refreshDone() {
  clearTimeout(doneCheck);
  doneCheck = setTimeout(() => { const ok = hasInk(); $('btnDone').classList.toggle('dim', !ok); $('btnDone').classList.toggle('ready', ok); }, 120);
}
function strokeColor(st) {
  if (D.color === 'rainbow') return `hsl(${D.hue % 360},90%,58%)`;
  return D.color;
}
function penWidth(e) {
  let w = SIZES[D.size] * inkScale();
  if (e.pointerType === 'pen' && e.pressure > 0) w *= 0.35 + e.pressure * 1.3; // Apple Pencil: trykk gir tykkelse
  return D.tool === 'eraser' ? w * 1.8 : w;
}
function segment(st, pt, e) {
  st.w = lerp(st.w, penWidth(e), 0.35);
  const mid = { x: (st.last.x + pt.x) / 2, y: (st.last.y + pt.y) / 2 };
  ictx.save();
  ictx.globalCompositeOperation = D.tool === 'eraser' ? 'destination-out' : 'source-over';
  ictx.lineCap = ictx.lineJoin = 'round'; ictx.lineWidth = st.w; ictx.strokeStyle = strokeColor(st);
  ictx.beginPath(); ictx.moveTo(st.mid.x, st.mid.y); ictx.quadraticCurveTo(st.last.x, st.last.y, mid.x, mid.y); ictx.stroke();
  ictx.restore();
  D.hue += Math.hypot(pt.x - st.last.x, pt.y - st.last.y) * 0.4;
  st.mid = mid; st.last = pt;
}
ink.addEventListener('pointerdown', (e) => {
  e.preventDefault(); unlockAll();
  // håndflaten hviler på skjermen når man tegner med Pencil: ignorer berøring rett etter blyanten
  if (e.pointerType === 'pen') D.penAt = performance.now();
  else if (e.pointerType === 'touch' && performance.now() - D.penAt < 1500) return;
  const pt = toInk(e);
  if (D.tool === 'fill') { floodFill(pt); return; }
  if (D.tool === 'eye') {
    pushUndo(); googlyEye(ictx, pt.x, pt.y, (SIZES[D.size] * 1.1 + 12) * inkScale()); sfx.pop(); refreshDone(); return;
  }
  if (D.strokes.size === 0) pushUndo();
  try { ink.setPointerCapture(e.pointerId); } catch (er) { /* */ }
  const st = { last: pt, mid: pt, w: penWidth(e) };
  D.strokes.set(e.pointerId, st);
  ictx.save();
  ictx.globalCompositeOperation = D.tool === 'eraser' ? 'destination-out' : 'source-over';
  ictx.fillStyle = strokeColor(st); ictx.beginPath(); ictx.arc(pt.x, pt.y, st.w / 2, 0, TAU); ictx.fill();
  ictx.restore();
});
ink.addEventListener('pointermove', (e) => {
  const st = D.strokes.get(e.pointerId);
  if (!st) return;
  if (e.pointerType === 'pen') D.penAt = performance.now();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
  for (const ev of (evs.length ? evs : [e])) segment(st, toInk(ev), ev);
});
function endStroke(e) {
  const st = D.strokes.get(e.pointerId);
  if (!st) return;
  segment(st, st.last, e);
  D.strokes.delete(e.pointerId);
  refreshDone();
}
ink.addEventListener('pointerup', endStroke);
ink.addEventListener('pointercancel', endStroke);

function hexRgb(col) {
  if (col === 'rainbow') return null;
  const n = parseInt(col.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function hslRgb(h) {
  const f = (n) => { const k = (n + h / 30) % 12; return 255 * (0.58 - 0.9 * 0.42 * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0) | 0, f(8) | 0, f(4) | 0];
}
// Fyllbøtta: fyller et lukket område. Er området åpent ut til kanten, skjer det ingenting.
function floodFill(pt) {
  const w = ink.width, h = ink.height, px = clamp(pt.x | 0, 0, w - 1), py = clamp(pt.y | 0, 0, h - 1);
  const img = ictx.getImageData(0, 0, w, h), d = img.data, i0 = (py * w + px) * 4;
  const sr = d[i0], sg = d[i0 + 1], sb = d[i0 + 2], sa = d[i0 + 3], clear = sa < 60;
  const match = (i) => (clear ? d[i + 3] < 110 : d[i + 3] > 110 && Math.abs(d[i] - sr) + Math.abs(d[i + 1] - sg) + Math.abs(d[i + 2] - sb) < 70);
  const mask = new Uint8Array(w * h), stack = new Int32Array(w * h);
  let sp = 0, edge = false, count = 0;
  stack[sp++] = py * w + px; mask[py * w + px] = 1;
  while (sp) {
    const p = stack[--sp], x = p % w, y = (p / w) | 0;
    count++;
    if (x === 0 || y === 0 || x === w - 1 || y === h - 1) edge = true;
    if (x > 0 && !mask[p - 1] && match((p - 1) * 4)) { mask[p - 1] = 1; stack[sp++] = p - 1; }
    if (x < w - 1 && !mask[p + 1] && match((p + 1) * 4)) { mask[p + 1] = 1; stack[sp++] = p + 1; }
    if (y > 0 && !mask[p - w] && match((p - w) * 4)) { mask[p - w] = 1; stack[sp++] = p - w; }
    if (y < h - 1 && !mask[p + w] && match((p + w) * 4)) { mask[p + w] = 1; stack[sp++] = p + w; }
  }
  if (clear && edge) { sfx.boop(); paper.classList.remove('shake'); void paper.offsetWidth; paper.classList.add('shake'); return; }
  pushUndo();
  const solid = hexRgb(D.color), hue0 = D.hue;
  const colAt = (x) => solid || hslRgb((hue0 + x / w * 360) % 360);
  for (let p = 0; p < w * h; p++) {
    if (!mask[p]) continue;
    const c = colAt(p % w), i = p * 4;
    d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
  }
  // gå to piksler inn under strekene så det ikke blir hvite glipper
  for (let pass = 0; pass < 2; pass++) {
    const add = [];
    for (let p = 0; p < w * h; p++) {
      if (mask[p]) continue;
      const x = p % w;
      if ((x > 0 && mask[p - 1]) || (x < w - 1 && mask[p + 1]) || (p >= w && mask[p - w]) || (p < w * (h - 1) && mask[p + w])) add.push(p);
    }
    for (const p of add) {
      const i = p * 4, a = d[i + 3] / 255, c = colAt(p % w);
      if (a < 1) { d[i] = d[i] * a + c[0] * (1 - a); d[i + 1] = d[i + 1] * a + c[1] * (1 - a); d[i + 2] = d[i + 2] * a + c[2] * (1 - a); d[i + 3] = 255; }
      mask[p] = 2;
    }
  }
  ictx.putImageData(img, 0, 0);
  D.hue += 90;
  sfx.fill(); refreshDone();
}

onTap($('btnUndo'), () => {
  const u = D.undo.pop();
  if (!u) { sfx.boop(); return; }
  if (u.width === ink.width && u.height === ink.height) ictx.putImageData(u, 0, 0);
  sfx.undo(); refreshDone();
});
onTap($('btnClear'), () => {
  if (!hasInk()) { sfx.boop(); return; }
  pushUndo(); ictx.clearRect(0, 0, ink.width, ink.height); sfx.clear(); refreshDone();
});
onTap($('btnBack'), () => { sfx.click(); closeDraw(); });
onTap($('btnPhoto'), () => { sfx.click(); $('photoInput').click(); });
$('photoInput').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const url = URL.createObjectURL(file), im = new Image();
  im.onload = () => { importPhoto(im); URL.revokeObjectURL(url); };
  im.src = url;
});
// Bilde av en tegning på papir: legg det inn og fjern det hvite papiret rundt.
function importPhoto(im) {
  pushUndo();
  const w = ink.width, h = ink.height, k = Math.min(w / im.width, h / im.height) * 0.95;
  const dw = im.width * k, dh = im.height * k;
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  const x = t.getContext('2d'); x.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
  const img = x.getImageData(0, 0, w, h), d = img.data;
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 40) if (d[i + 3] > 0) { sum += Math.max(d[i], d[i + 1], d[i + 2]); n++; }
  const paperL = n ? sum / n : 220;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]), sat = mx ? (mx - mn) / mx : 0;
    const bg = clamp((mx - paperL * 0.78) / (paperL * 0.12), 0, 1) * clamp(1 - (sat - 0.12) / 0.15, 0, 1);
    d[i + 3] = d[i + 3] * (1 - bg);
  }
  x.putImageData(img, 0, 0);
  ictx.drawImage(t, 0, 0);
  sfx.magic(); refreshDone();
}

onTap($('btnDone'), () => {
  const cv = trimCanvas(ink, 300);
  if (!cv) { sfx.boop(); Voice.say(SAY.empty); const b = $('btnDone'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
  const c = makeCreature(D.kind, cv, { data: cv.toDataURL('image/png') });
  Voice.say(SAY.release(D.kind));
  if (c.state === 'walk') c.state = 'fall';
  c.x = clamp(W / 2 + rand(-100, 100) * F, c.w, W - c.w); c.y = clamp(H * 0.5, surfaceY + c.h, sandTop - c.h * 0.3);
  c.enter = 1;
  addCreature(c);
  ictx.clearRect(0, 0, ink.width, ink.height); D.undo = [];
  closeDraw(); sfx.magic(); save();
});

function openDraw() {
  S.drawing = true;
  drawEl.classList.remove('hidden');
  $('btnDraw').classList.remove('pulse');
  layoutPaper(); refreshDone();
  Voice.say(SAY.draw(D.kind));
}
function closeDraw() {
  S.drawing = false; D.strokes.clear();
  drawEl.classList.add('hidden');
}

// ================================================================== LAGRING
function save() {
  S.dirty = false;
  const data = {
    v: 1, night: S.night, sound: S.sound,
    creatures: S.creatures.filter((c) => !c.leaving && c.data).map((c) => ({ k: c.kind, d: c.data, g: +c.growth.toFixed(3) })),
    decor: S.decor.filter((d) => !d.drag).map((d) => ({ t: d.type, x: +d.fx.toFixed(4), y: +d.fy.toFixed(4) })),
  };
  for (let tries = 0; tries < 10; tries++) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); return; }
    catch (e) { if (!data.creatures.length) return; data.creatures.shift(); } // fullt lager: glem de eldste
  }
}
function loadImage(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); res(c); };
    im.onerror = () => res(null);
    im.src = src;
  });
}
async function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
  if (!d || !Array.isArray(d.creatures)) {
    for (const k of ['fish', 'jelly', 'crab', 'fish']) {
      const cv = k === 'fish' && S.creatures.length ? recolor(seedDrawing('fish')) : seedDrawing(k);
      const c = makeCreature(k, cv, { data: cv.toDataURL('image/png') });
      if (k === 'fish' && S.creatures.length) c.growth = 0.75;
      S.creatures.push(c);
    }
    S.decor.push(makeDecor('weed', 0.14, 0.25), makeDecor('pinkweed', 0.22, 0.45), makeDecor('chest', 0.72, 0.5), makeDecor('weed', 0.82, 0.2));
    S.decor.forEach(placeDecor);
    save();
    return;
  }
  S.night = !!d.night; S.sound = d.sound !== false;
  const imgs = await Promise.all(d.creatures.map((c) => loadImage(c.d)));
  d.creatures.forEach((cd, i) => { if (imgs[i] && BASE_SIZE[cd.k]) S.creatures.push(makeCreature(cd.k, imgs[i], { data: cd.d, growth: cd.g })); });
  for (const dd of d.decor || []) if (DECOR[dd.t]) { const o = makeDecor(dd.t, dd.x, dd.y); placeDecor(o); S.decor.push(o); }
}
function recolor(cv) {
  const x = cv.getContext('2d'), im = x.getImageData(0, 0, cv.width, cv.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 120 && d[i + 1] < 180 && d[i + 2] < 80) { d[i] = 70; d[i + 1] = 200; d[i + 2] = 210; }
  x.putImageData(im, 0, 0);
  return cv;
}

// ================================================================== HOVEDLØKKE
let last = performance.now(), saveT = 0;
function update(dt) {
  T += dt;
  S.tilt += (S.tiltRaw - S.tilt) * Math.min(1, dt * 2);
  updatePointers();
  for (const c of S.creatures) updateCreature(c, dt);
  S.creatures = S.creatures.filter((c) => !(c.leaving && (c.leaving > 1.8 || c.y < -c.h)));
  updateFood(dt); updateDecor(dt);
  bubblerT -= dt;
  if (bubblerT <= 0) { bubblerT = rand(0.25, 0.6); addBubble(W * 0.93 + rand(-6, 6) * F, sandTop + 8 * F, rand(4, 11) * F); }
  updateBubbles(dt); updateParts(dt);
  if (AU.ctx && T > AU.nextNote) { sfx.ambient(); AU.nextNote = T + rand(1.2, 2.6) * (S.night ? 1.6 : 1); }
  saveT += dt;
  if (S.dirty && saveT > 4) { saveT = 0; save(); }
}
function render() {
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  drawBackground();
  for (const d of S.decor.slice().sort((a, b) => a.y - b.y)) if (!d.drag) drawDecor(d);
  for (const c of S.creatures) drawShadow(c);
  drawFood();
  const onSand = (c) => c.kind === 'crab' || c.kind === 'star';
  for (const c of S.creatures) if (!onSand(c) && !c.enter && !c.held) drawCreature(c);
  for (const c of S.creatures) if (onSand(c) && !c.enter && !c.held) drawCreature(c);
  drawBubbles(); drawParts();
  for (const d of S.decor) if (d.drag) drawDecor(d);
  for (const c of S.creatures) if (c.enter || c.held) drawCreature(c);
}
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.drawing) { update(dt); render(); }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && S.dirty) save(); });
window.addEventListener('pagehide', () => save());
window.addEventListener('resize', resize);

// Ikon for appen (brukes av tools/make-icons.js)
function drawIcon(x, size, maskable) {
  const gr = x.createLinearGradient(0, 0, 0, size);
  gr.addColorStop(0, '#9be3ff'); gr.addColorStop(0.5, '#3bb0ea'); gr.addColorStop(1, '#16609f');
  x.fillStyle = gr; x.fillRect(0, 0, size, size);
  x.fillStyle = '#f2d59b'; x.beginPath(); x.moveTo(0, size);
  for (let i = 0; i <= 10; i++) x.lineTo(size * i / 10, size * 0.84 + Math.sin(i) * size * 0.012);
  x.lineTo(size, size); x.fill();
  x.fillStyle = 'rgba(255,255,255,.6)'; x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = size * 0.008;
  for (const [bx, by, r] of [[0.8, 0.28, 0.04], [0.86, 0.17, 0.028], [0.78, 0.1, 0.02]]) { x.beginPath(); x.arc(bx * size, by * size, r * size, 0, TAU); x.fill(); x.stroke(); }
  const fish = seedDrawing('fish'), k = (maskable ? 0.62 : 0.8) * size / fish.width;
  x.drawImage(fish, (size - fish.width * k) / 2, size * 0.5 - fish.height * k / 2, fish.width * k, fish.height * k);
}

// ================================================================== START
buildKinds(); buildColors(); buildTray();
resize();
load().then(() => { setIcons(); for (const c of S.creatures) { c.x = clamp(c.x, 0, W); } });
requestAnimationFrame(frame);
window.TA = { S, D, drawIcon, save, sfx, Voice, Clips, voiceKey };
})();
