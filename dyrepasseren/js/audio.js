'use strict';
/* Dyrepasseren – lyd: lydeffekter lages med Web Audio, tale spilles fra voice/*.mp3. */
(function () {
let ctx = null, master = null, voiceGain = null, noiseBuf = null;
let muted = false;
const buffers = {};
let current = null;          // tale som spilles nå
let queue = [];
let lullaby = null;

function init() {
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
  for (const k of DP.VOICE_FILES) {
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
  if (m) stopVoice();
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
  pop() { tone(500, 0.1, { vol: 0.2, to: 1100 }); },
  chomp() { noise(0.09, { freq: 600, q: 2, vol: 0.35 }); tone(140, 0.08, { type: 'square', vol: 0.06 }); },
  nope() { tone(330, 0.14, { type: 'triangle', vol: 0.12 }); tone(247, 0.2, { type: 'triangle', vol: 0.12, delay: 0.14 }); },
  scrub() { noise(0.12, { freq: 2500 + Math.random() * 1500, q: 3, vol: 0.12 }); },
  bubble() { tone(900 + Math.random() * 900, 0.07, { vol: 0.07, to: 1600 + Math.random() * 800 }); },
  splash() { noise(1.4, { freq: 3000, to: 1200, q: 0.6, vol: 0.25, attack: 0.08 }); },
  throw() { tone(300, 0.25, { vol: 0.12, to: 700 }); },
  boing() { tone(220, 0.3, { type: 'triangle', vol: 0.2, to: 520 }); },
  giggle() { for (let i = 0; i < 5; i++) tone(700 + (i % 2) * 140 + i * 30, 0.08, { type: 'triangle', vol: 0.1, delay: i * 0.09 }); },
  click() { tone(1200, 0.04, { type: 'square', vol: 0.05 }); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.06 })); },
  star() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.14, delay: i * 0.1 })); },
  fanfare() { [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.06, delay: i * 0.12 })); },
  wake() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { vol: 0.12, delay: i * 0.1 })); },
  dress() { tone(880, 0.12, { vol: 0.12, to: 1320 }); tone(1320, 0.2, { vol: 0.08, delay: 0.1 }); }
};

// En rolig spilledåse-melodi mens dyret sover
const LULL = [659, 587, 523, 587, 659, 659, 659, 0, 587, 587, 587, 0, 659, 784, 784, 0];
function startLullaby() {
  if (!ctx || lullaby) return;
  let i = 0;
  const step = () => {
    const f = LULL[i % LULL.length]; i++;
    if (f) { tone(f, 0.9, { vol: 0.07 }); tone(f * 2, 0.5, { vol: 0.025 }); }
  };
  step();
  lullaby = setInterval(step, 420);
}
function stopLullaby() { if (lullaby) { clearInterval(lullaby); lullaby = null; } }

// ---------- Tale ----------
function speakTTS(text, pitch, onEnd) {
  const ss = window.speechSynthesis;
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { onEnd(); return; }
  try {
    const u = new SpeechSynthesisUtterance(text);
    const v = ss.getVoices().find((x) => /^(nb|no|nn)/i.test(x.lang));
    if (!v) { onEnd(); return; }
    u.voice = v; u.lang = v.lang; u.pitch = Math.min(2, Math.max(0.5, pitch * 1.2)); u.rate = 1;
    let done = false; const fin = () => { if (!done) { done = true; onEnd(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 4000);
    ss.cancel(); ss.speak(u);
  } catch (e) { onEnd(); }
}

let playId = 0;
function playNext() {
  current = null;
  if (!queue.length) return;
  if (muted || !ctx) { queue = []; return; }
  const { key, pitch } = queue.shift();
  const id = ++playId;
  const done = () => { if (id !== playId) return; current = null; setTimeout(() => { if (id === playId && !current) playNext(); }, 120); };
  const buf = buffers[key];
  if (buf) {
    const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = pitch || 1;
    s.connect(voiceGain); s.start();
    current = { key, stop() { try { s.stop(); } catch (e) { /* */ } } };
    s.onended = done;
  } else if (DP.PHRASES[key]) {
    current = { key, stop() { try { window.speechSynthesis.cancel(); } catch (e) { /* */ } } };
    speakTTS(DP.PHRASES[key], pitch || 1, done);
  } else done();
}
function stopVoice() {
  queue = []; playId++;
  if (current) { const c = current; current = null; c.stop(); }
}
// say(): avbryter det som blir sagt nå. sayAfter(): venter i kø.
function say(keys, pitch) {
  stopVoice();
  sayAfter(keys, pitch);
}
function sayAfter(keys, pitch) {
  if (muted) return;
  for (const k of [].concat(keys)) queue.push({ key: k, pitch });
  if (!current) playNext();
}
function speaking() { return !!current || queue.length > 0; }

DP.audio = { init, sfx, say, sayAfter, stopVoice, speaking, setMuted, isMuted: () => muted, startLullaby, stopLullaby, hasVoice: (k) => !!buffers[k] };
})();
