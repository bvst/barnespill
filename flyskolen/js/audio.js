'use strict';
/* Flyskolen – lyd: lydeffekter lages med Web Audio, tale spilles fra voice/*.mp3. */
(function () {
let ctx = null, master = null, voiceGain = null, noiseBuf = null;
let muted = false;
const buffers = {};
let current = null;          // tale som spilles nå
let queue = [];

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
function init() {
  playbackSession();
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.7; master.connect(ctx.destination);
    voiceGain = ctx.createGain(); voiceGain.gain.value = 1.0; voiceGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    loadVoices();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function loadVoices() {
  for (const k of FLY.VOICE_FILES) {
    fetch('voice/' + k + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((ab) => new Promise((res, rej) => ctx.decodeAudioData(ab, res, rej)))
      .then((buf) => { buffers[k] = buf; })
      .catch(() => { /* bruker talesyntese i stedet */ });
  }
}

function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.7;
  if (m) { stopVoice(); engineStop(); }
}

function tone(f, dur, opt) {
  if (!ctx || muted) return; opt = opt || {};
  const t0 = ctx.currentTime + (opt.delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = opt.type || 'sine'; o.frequency.setValueAtTime(f, t0);
  if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
  const v = opt.vol || 0.2;
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + (opt.attack || 0.01));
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

const sfx = {
  tap() { tone(660, 0.08, { type: 'triangle', vol: 0.12 }); },
  pop() { tone(420, 0.09, { type: 'triangle', vol: 0.2, to: 900 }); noise(0.05, { freq: 1800, q: 2, vol: 0.12 }); },
  place() { noise(0.06, { freq: 900, q: 3, vol: 0.35 }); tone(180, 0.08, { type: 'triangle', vol: 0.25 }); tone(880, 0.12, { vol: 0.1, delay: 0.05 }); },
  nope() { tone(330, 0.14, { type: 'triangle', vol: 0.12 }); tone(247, 0.2, { type: 'triangle', vol: 0.12, delay: 0.14 }); },
  click() { noise(0.04, { freq: 3000, q: 4, vol: 0.3 }); tone(1400, 0.04, { type: 'square', vol: 0.05 }); },
  star() { tone(1319, 0.12, { vol: 0.1 }); tone(1976, 0.2, { vol: 0.09, delay: 0.07 }); },
  gear() { noise(0.5, { freq: 500, to: 900, q: 4, vol: 0.18, attack: 0.05 }); tone(140, 0.1, { type: 'triangle', vol: 0.3, to: 80, delay: 0.5 }); },
  bump() { tone(120, 0.2, { type: 'triangle', vol: 0.3, to: 60 }); noise(0.1, { freq: 400, vol: 0.2 }); },
  boing() { tone(180, 0.35, { type: 'triangle', vol: 0.22, to: 520 }); },
  screech() { noise(0.25, { freq: 2400, q: 6, vol: 0.12 }); tone(110, 0.15, { type: 'triangle', vol: 0.25, to: 70 }); },
  boom() { tone(90, 0.9, { type: 'triangle', vol: 0.5, to: 30 }); noise(0.7, { freq: 300, to: 60, q: 0.5, vol: 0.5, ftype: 'lowpass' }); noise(0.08, { freq: 2500, q: 1, vol: 0.3 }); },
  whoosh() { noise(0.6, { freq: 500, to: 2600, q: 1, vol: 0.2, attack: 0.25 }); },
  puff() { noise(0.25, { freq: 1200, to: 400, q: 0.8, vol: 0.15 }); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.06 })); },
  fanfare() { [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.06, delay: i * 0.12 })); },
  ding() { tone(988, 0.4, { vol: 0.1 }); tone(784, 0.6, { vol: 0.1, delay: 0.3 }); }
};

// ---------- Motorlyd: propell (brumming) eller jet (sus og hvin). Styrken følger gassen. ----------
let eng = null;
function engine(type, p, ab) {
  if (!ctx || muted) { engineStop(); return; }
  if (eng && eng.type !== type) engineStop();
  const t = ctx.currentTime;
  if (!eng) {
    const out = ctx.createGain(); out.gain.value = 0.0001; out.connect(master);
    const nodes = [];
    eng = { type, out, nodes };
    if (type === 'prop') {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      const trem = ctx.createGain(); trem.gain.value = 0.6;
      const lfo = ctx.createOscillator(); lfo.type = 'square'; const lg = ctx.createGain(); lg.gain.value = 0.4;
      lfo.connect(lg); lg.connect(trem.gain);
      o.connect(f); f.connect(trem); trem.connect(out);
      o.start(); lfo.start(); nodes.push(o, lfo); eng.o = o; eng.lfo = lfo;
    } else {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.6;
      s.connect(f); f.connect(out);
      const w = ctx.createOscillator(); w.type = 'sine'; const wg = ctx.createGain(); wg.gain.value = 0.06;
      w.connect(wg); wg.connect(out);
      const r = ctx.createBufferSource(); r.buffer = noiseBuf; r.loop = true;
      const rf = ctx.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 160;
      const rg = ctx.createGain(); rg.gain.value = 0;
      r.connect(rf); rf.connect(rg); rg.connect(out);
      s.start(); w.start(); r.start(); nodes.push(s, w, r); eng.f = f; eng.w = w; eng.rg = rg;
    }
  }
  if (type === 'prop') {
    eng.o.frequency.setTargetAtTime(45 + 70 * p, t, 0.1);
    eng.lfo.frequency.setTargetAtTime(9 + 22 * p, t, 0.1);
    eng.out.gain.setTargetAtTime(0.05 + 0.1 * p, t, 0.1);
  } else {
    eng.f.frequency.setTargetAtTime(350 + 2200 * p, t, 0.15);
    eng.w.frequency.setTargetAtTime(700 + 1700 * p, t, 0.15);
    eng.rg.gain.setTargetAtTime(ab ? 2.5 : 0, t, 0.1);
    eng.out.gain.setTargetAtTime(0.03 + 0.1 * p, t, 0.1);
  }
}
function engineStop() {
  if (!eng) return;
  const e = eng; eng = null;
  try { e.out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08); } catch (er) { /* */ }
  setTimeout(() => { for (const n of e.nodes) { try { n.stop(); } catch (er) { /* */ } } try { e.out.disconnect(); } catch (er) { /* */ } }, 400);
}

// ---------- Tale ----------
function speakTTS(text, onEnd) {
  const ss = window.speechSynthesis;
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { onEnd(); return; }
  try {
    const u = new SpeechSynthesisUtterance(text);
    const v = ss.getVoices().find((x) => /^(nb|no|nn)/i.test(x.lang));
    if (!v) { onEnd(); return; }
    u.voice = v; u.lang = v.lang; u.rate = 1;
    let done = false; const fin = () => { if (!done) { done = true; onEnd(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 2500 + text.length * 90);
    ss.cancel(); ss.speak(u);
  } catch (e) { onEnd(); }
}

let playId = 0;
function playNext() {
  current = null;
  if (!queue.length) return;
  if (muted || !ctx) { queue = []; return; }
  const key = queue.shift();
  const id = ++playId;
  const done = () => { if (id !== playId) return; current = null; setTimeout(() => { if (id === playId && !current) playNext(); }, 150); };
  const buf = buffers[key];
  if (buf) {
    const s = ctx.createBufferSource(); s.buffer = buf;
    s.connect(voiceGain); s.start();
    current = { key, stop() { try { s.stop(); } catch (e) { /* */ } } };
    s.onended = done;
  } else if (FLY.PHRASES[key]) {
    current = { key, stop() { try { window.speechSynthesis.cancel(); } catch (e) { /* */ } } };
    speakTTS(FLY.PHRASES[key], done);
  } else done();
}
function stopVoice() {
  queue = []; playId++;
  if (current) { const c = current; current = null; c.stop(); }
}
// say(): avbryter det som blir sagt nå. sayAfter(): venter i kø.
function say(keys) { stopVoice(); sayAfter(keys); }
function sayAfter(keys) {
  if (muted) return;
  for (const k of [].concat(keys)) queue.push(k);
  if (!current) playNext();
}
function speaking() { return !!current || queue.length > 0; }
function nowSaying() { return current ? current.key : null; }

FLY.audio = { init, sfx, engine, engineStop, say, sayAfter, stopVoice, speaking, nowSaying, setMuted, isMuted: () => muted, hasVoice: (k) => !!buffers[k] };
})();
