'use strict';
/* Tegnestua – lyd: lydeffekter lages med Web Audio, tale spilles fra voice/*.mp3 eller leses av enheten. */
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
    try { window.speechSynthesis.getVoices(); } catch (e) { /* ingen talesyntese */ }
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function loadVoices() {
  for (const k of TS.VOICE_FILES) {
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

const SCALE = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319, 1397, 1568, 1760, 1976, 2093];
const sfx = {
  tap() { tone(660, 0.08, { type: 'triangle', vol: 0.12 }); },
  pop() { tone(500, 0.1, { vol: 0.2, to: 1100 }); },
  nope() { tone(330, 0.14, { type: 'triangle', vol: 0.1 }); tone(277, 0.2, { type: 'triangle', vol: 0.1, delay: 0.12 }); },
  fill() { tone(380, 0.22, { vol: 0.16, to: 880 }); noise(0.18, { freq: 900, to: 2600, q: 1.5, vol: 0.06 }); },
  stamp() { tone(240, 0.09, { type: 'triangle', vol: 0.2, to: 150 }); },
  undo() { tone(700, 0.16, { type: 'triangle', vol: 0.12, to: 350 }); },
  swoosh() { noise(0.35, { freq: 500, to: 3000, q: 0.8, vol: 0.14, attack: 0.05 }); },
  poof() { noise(0.3, { freq: 1800, to: 300, q: 0.7, vol: 0.2 }); },
  boing() { tone(220, 0.3, { type: 'triangle', vol: 0.2, to: 520 }); },
  shutter() { noise(0.06, { freq: 3500, q: 1, vol: 0.25 }); noise(0.08, { freq: 2200, q: 1, vol: 0.2, delay: 0.09 }); },
  note(i) { const f = SCALE[Math.max(0, Math.min(SCALE.length - 1, i))]; tone(f, 0.4, { type: 'triangle', vol: 0.16 }); tone(f * 2, 0.25, { vol: 0.05 }); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.06 })); },
  star() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.14, delay: i * 0.1 })); },
  fanfare() { [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.06, delay: i * 0.12 })); }
};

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
  } else if (TS.PHRASES[key]) {
    current = { key, stop() { try { window.speechSynthesis.cancel(); } catch (e) { /* */ } } };
    speakTTS(TS.PHRASES[key], pitch || 1, done);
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

TS.audio = { init, sfx, say, sayAfter, stopVoice, speaking, setMuted, isMuted: () => muted, hasVoice: (k) => !!buffers[k] };
})();
