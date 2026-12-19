'use strict';
/* Felles motor for dinosaurspillene: lerret, trykk/dra, partikler, lyd og tale.
   Kilden ligger i tools/dino/core.js. Kjør `node tools/dino/build.js` etter endringer,
   så kopieres den inn i hvert spill. */
window.DINO = window.DINO || {};
(function () {
const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// ---------- Lerret ----------
const cv = document.getElementById('game');
const c = cv.getContext('2d');
const V = { W: 0, H: 0, DPR: 1, t: 0, safe: { top: 0, right: 0, bottom: 0, left: 0 }, onResize: null };
const probe = document.getElementById('safe');
function resize() {
  V.DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  V.W = window.innerWidth; V.H = window.innerHeight;
  cv.width = Math.round(V.W * V.DPR); cv.height = Math.round(V.H * V.DPR);
  const cs = getComputedStyle(probe);
  V.safe.top = parseFloat(cs.paddingTop) || 0; V.safe.right = parseFloat(cs.paddingRight) || 0;
  V.safe.bottom = parseFloat(cs.paddingBottom) || 0; V.safe.left = parseFloat(cs.paddingLeft) || 0;
  if (V.onResize) V.onResize();
}
window.addEventListener('resize', resize);
resize();

// ---------- Lagring ----------
function load(key, def) {
  try { const s = JSON.parse(localStorage.getItem(key)); if (s && typeof s === 'object') return Object.assign(def, s); } catch (e) { /* ingen lagring */ }
  return def;
}
function save(key, obj) { try { localStorage.setItem(key, JSON.stringify(obj)); } catch (e) { /* privat modus */ } }

// ---------- Tegnehjelp ----------
function emoji(ch, x, y, size, rot) {
  c.save(); c.translate(x, y); if (rot) c.rotate(rot);
  c.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(ch, 0, size * 0.06);
  c.restore();
}
function text(str, x, y, size, col, opt) {
  opt = opt || {};
  c.font = (opt.weight || 800) + ' ' + size + 'px ' + FONT;
  c.textAlign = opt.align || 'center'; c.textBaseline = 'middle';
  if (opt.stroke !== false) { c.lineJoin = 'round'; c.lineWidth = size * 0.22; c.strokeStyle = opt.stroke || 'rgba(255,255,255,.9)'; c.strokeText(str, x, y); }
  c.fillStyle = col || '#2b2140'; c.fillText(str, x, y);
}
// Tittel som krymper så den får plass i bredden.
function title(str, x, y, size, col, maxW) {
  c.font = '800 ' + size + 'px ' + FONT;
  const w = c.measureText(str).width;
  if (w > maxW) size *= maxW / w;
  text(str, x, y, size, col);
}
function rr(x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
// Stor rund knapp. Returnerer ingenting; bruk hit() for å sjekke trykk.
function button(x, y, r, ch, opt) {
  opt = opt || {};
  const p = opt.pulse ? 1 + Math.sin(V.t * 4) * 0.05 : 1;
  const d = opt.down ? r * 0.08 : 0;
  c.save(); c.translate(x, y + d); c.scale(p, p);
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(0, r * 0.12 - d, r, 0, TAU); c.fill();
  c.fillStyle = opt.col || '#ffb347'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.ellipse(0, -r * 0.35, r * 0.75, r * 0.45, 0, 0, TAU); c.fill();
  c.lineWidth = Math.max(3, r * 0.08); c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, r - c.lineWidth / 2, 0, TAU); c.stroke();
  c.restore();
  if (ch === '▶') {
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - r * 0.28 * p, y + d - r * 0.42 * p); c.lineTo(x + r * 0.5 * p, y + d); c.lineTo(x - r * 0.28 * p, y + d + r * 0.42 * p); c.closePath(); c.fill();
  } else if (ch) emoji(ch, x, y + d, r * 1.05 * p);
}
const hit = (px, py, x, y, r) => dist(px, py, x, y) <= r * 1.15;

// ---------- Partikler ----------
let parts = [];
function addPart(p) { parts.push(Object.assign({ vx: 0, vy: 0, g: 0, life: 1, age: 0, size: 20, rot: 0, vr: 0 }, p)); }
function burst(x, y, n, opt) {
  opt = opt || {};
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), sp = rnd(opt.minSp || 60, opt.sp || 260);
    addPart({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 0), g: opt.g == null ? 500 : opt.g, life: rnd(0.5, opt.life || 1.1),
      size: rnd(opt.minSize || 10, opt.size || 26), ch: opt.chars ? pick(opt.chars) : null, col: opt.cols ? pick(opt.cols) : '#fff', vr: rnd(-4, 4) });
  }
}
function confetti() {
  for (let i = 0; i < 70; i++) addPart({ x: rnd(0, V.W), y: rnd(-V.H * 0.4, 0), vx: rnd(-40, 40), vy: rnd(80, 260), g: 120, life: rnd(2, 3.5), size: rnd(8, 16),
    col: pick(['#ff5c8a', '#ffd23f', '#4fc3f7', '#7ed957', '#b388ff', '#ff9f43']), vr: rnd(-6, 6), rect: true });
}
function updateParts(dt) {
  for (const p of parts) { p.age += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; }
  parts = parts.filter((p) => p.age < p.life);
}
function drawParts() {
  for (const p of parts) {
    const a = clamp((p.life - p.age) / Math.min(0.4, p.life), 0, 1);
    c.globalAlpha = a;
    if (p.ch) emoji(p.ch, p.x, p.y, p.size, p.rot);
    else if (p.rect) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = p.col; c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); c.restore(); }
    else { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.size / 2, 0, TAU); c.fill(); }
  }
  c.globalAlpha = 1;
}

// ---------- Lyd ----------
let ctx = null, master = null, noiseBuf = null, muted = false;
const buffers = {};
let current = null, queue = [], playId = 0;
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
function initAudio() {
  playbackSession();
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    for (const k of (DINO.VOICE_FILES || [])) {
      fetch('voice/' + k + '.mp3').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
        .then((buf) => { buffers[k] = buf; }).catch(() => { /* bruker talesyntese i stedet */ });
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
}
function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7; if (m) stopVoice(); }
function tone(f, dur, opt) {
  if (!ctx || muted) return; opt = opt || {};
  const t0 = ctx.currentTime + (opt.delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = opt.type || 'sine'; o.frequency.setValueAtTime(f, t0);
  if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(opt.vol || 0.2, t0 + (opt.attack || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, opt) {
  if (!ctx || muted) return; opt = opt || {};
  const t0 = ctx.currentTime + (opt.delay || 0);
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = opt.ftype || 'bandpass'; f.Q.value = opt.q || 1;
  f.frequency.setValueAtTime(opt.freq || 1000, t0);
  if (opt.to) f.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(opt.vol || 0.2, t0 + (opt.attack || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.05);
}
// Dinosaurbrøl. pitch < 1 er en stor dinosaur, pitch > 1 en liten.
function roar(pitch, vol) {
  if (!ctx || muted) return;
  pitch = pitch || 1; vol = vol || 0.5;
  const t0 = ctx.currentTime, dur = clamp(1.1 / pitch, 0.35, 1.5);
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(500 * pitch, t0);
  f.frequency.linearRampToValueAtTime(1400 * pitch, t0 + dur * 0.25); f.frequency.linearRampToValueAtTime(350 * pitch, t0 + dur);
  const trem = ctx.createGain(); trem.gain.value = 0.6;
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 26 * Math.sqrt(pitch); lg.gain.value = 0.4;
  lfo.connect(lg); lg.connect(trem.gain);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.08);
  g.gain.setValueAtTime(vol, t0 + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  for (const [type, mul] of [['sawtooth', 1], ['square', 0.5], ['sawtooth', 1.51]]) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(95 * pitch * mul, t0); o.frequency.linearRampToValueAtTime(150 * pitch * mul, t0 + dur * 0.2);
    o.frequency.exponentialRampToValueAtTime(60 * pitch * mul, t0 + dur);
    o.connect(f); o.start(t0); o.stop(t0 + dur + 0.05);
  }
  f.connect(trem); trem.connect(g); g.connect(master); lfo.start(t0); lfo.stop(t0 + dur + 0.05);
  noise(dur * 0.8, { freq: 700 * pitch, q: 0.6, vol: vol * 0.35, attack: 0.1 });
}
const sfx = {
  tap() { tone(660, 0.08, { type: 'triangle', vol: 0.12 }); },
  pop() { tone(500, 0.1, { vol: 0.2, to: 1100 }); },
  chomp() { noise(0.09, { freq: 600, q: 2, vol: 0.35 }); tone(140, 0.08, { type: 'square', vol: 0.06 }); },
  nope() { tone(330, 0.14, { type: 'triangle', vol: 0.12 }); tone(247, 0.2, { type: 'triangle', vol: 0.12, delay: 0.14 }); },
  stomp() { tone(90, 0.22, { to: 38, vol: 0.5 }); noise(0.12, { freq: 200, ftype: 'lowpass', vol: 0.25 }); },
  splash() { noise(0.35, { freq: 1800, to: 500, q: 0.7, vol: 0.3 }); tone(300, 0.15, { to: 120, vol: 0.1 }); },
  scratch() { noise(0.07, { freq: rnd(1800, 3200), q: 1.2, vol: 0.09 }); },
  crack() { noise(0.05, { freq: 2500, q: 3, vol: 0.4 }); tone(900, 0.05, { type: 'square', vol: 0.08, to: 300 }); },
  snap() { tone(520, 0.07, { type: 'triangle', vol: 0.2 }); tone(780, 0.12, { type: 'triangle', vol: 0.2, delay: 0.07 }); },
  ding() { tone(880, 0.25, { type: 'triangle', vol: 0.18 }); tone(1320, 0.4, { type: 'triangle', vol: 0.16, delay: 0.1 }); },
  whoosh() { noise(0.25, { freq: 400, to: 2400, q: 0.8, vol: 0.18 }); },
  rumble() { noise(1.2, { freq: 90, ftype: 'lowpass', vol: 0.5, attack: 0.3 }); tone(48, 1.2, { vol: 0.3, attack: 0.3 }); },
  squeak() { tone(900, 0.12, { to: 1500, vol: 0.15 }); tone(1300, 0.14, { to: 1000, vol: 0.13, delay: 0.12 }); },
  fanfare() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.16, { type: 'triangle', vol: 0.2, delay: i * 0.13 })); },
};

// ---------- Tale ----------
// Taletekstene står i js/phrases.js. Finnes voice/<nøkkel>.mp3, spilles den; ellers brukes enhetens norske talesyntese.
function speakTTS(str, onEnd) {
  const ss = window.speechSynthesis;
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { onEnd(); return; }
  try {
    const u = new SpeechSynthesisUtterance(str);
    const v = ss.getVoices().find((x) => /^(nb|no|nn)/i.test(x.lang));
    if (!v) { onEnd(); return; }
    u.voice = v; u.lang = v.lang; u.pitch = 1.15; u.rate = 0.95;
    let done = false; const fin = () => { if (!done) { done = true; onEnd(); } };
    u.onend = fin; u.onerror = fin; setTimeout(fin, 9000);
    ss.cancel(); ss.speak(u);
  } catch (e) { onEnd(); }
}
try { if (window.speechSynthesis) window.speechSynthesis.getVoices(); } catch (e) { /* */ }
function playNext() {
  current = null;
  if (!queue.length) return;
  if (muted || !ctx) { queue = []; return; }
  const key = queue.shift(), id = ++playId;
  const done = () => { if (id !== playId) return; current = null; setTimeout(() => { if (id === playId && !current) playNext(); }, 120); };
  const buf = buffers[key], str = (DINO.PHRASES || {})[key];
  if (buf) {
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(master); s.start();
    current = { key, stop() { try { s.stop(); } catch (e) { /* */ } } }; s.onended = done;
  } else if (str) {
    current = { key, stop() { try { window.speechSynthesis.cancel(); } catch (e) { /* */ } } };
    speakTTS(str, done);
  } else done();
}
function stopVoice() { queue = []; playId++; if (current) { const cur = current; current = null; cur.stop(); } }
let lastSaid = null;
function say(keys) { stopVoice(); sayAfter(keys); }
function sayAfter(keys) { if (muted) return; for (const k of [].concat(keys)) { queue.push(k); lastSaid = k; } if (!current) playNext(); }

// ---------- Lydknapp (vises på forsiden av hvert spill) ----------
const prefs = load('dino_felles_v1', { sound: true });
setMuted(!prefs.sound);
function soundPos() { const r = 24; return { x: V.W - V.safe.right - r - 12, y: V.safe.top + r + 12, r }; }
function drawSound() { const p = soundPos(); button(p.x, p.y, p.r, muted ? '🔇' : '🔊', { col: '#fffaf0' }); }
function soundHit(x, y) {
  const p = soundPos(); if (!hit(x, y, p.x, p.y, p.r)) return false;
  prefs.sound = muted; setMuted(!prefs.sound); save('dino_felles_v1', prefs); sfx.tap(); return true;
}

// ---------- Hjem-knapp (øverst til venstre inne i spillet): tilbake til forsiden av spillet ----------
function homePos() { return { x: V.safe.left + 36, y: V.safe.top + 36, r: 24 }; }
function drawHome() { const p = homePos(); button(p.x, p.y, p.r, '🏠', { col: '#fffaf0' }); }
function homeHit(x, y) { const p = homePos(); if (!hit(x, y, p.x, p.y, p.r)) return false; sfx.pop(); stopVoice(); return true; }

// ---------- Trykk og dra ----------
let G = null;
function pos(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
cv.addEventListener('pointerdown', (e) => {
  e.preventDefault(); initAudio();
  try { cv.setPointerCapture(e.pointerId); } catch (err) { /* */ }
  const [x, y] = pos(e); if (G && G.down) G.down(x, y, e.pointerId);
});
cv.addEventListener('pointermove', (e) => { const [x, y] = pos(e); if (G && G.move) G.move(x, y, e.pointerId); });
const up = (e) => { const [x, y] = pos(e); if (G && G.up) G.up(x, y, e.pointerId); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden) stopVoice(); });

// ---------- Spill-løkke ----------
function run(game) {
  G = game;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; V.t += dt;
    c.setTransform(V.DPR, 0, 0, V.DPR, 0, 0);
    game.update(dt); updateParts(dt);
    game.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
// Viser lenken «Alle spill» bare på forsiden av spillet.
function setTitle(on) { document.body.classList.toggle('title', !!on); }

DINO.core = { c, V, TAU, FONT, clamp, lerp, ease, rnd, pick, shuffle, dist, load, save, emoji, text, title, rr, button, hit,
  addPart, burst, confetti, drawParts, sfx, roar, tone, noise, say, sayAfter, stopVoice, speaking: () => !!current || queue.length > 0,
  lastSaid: () => lastSaid, drawSound, soundHit, drawHome, homeHit, homePos, run, setTitle, initAudio };
})();
