'use strict';
/* Toghjelperen – lyd: lydeffekter lages med Web Audio. Talen spilles fra voice/*.mp3 når klippet
 * finnes, ellers leses teksten opp av enhetens innebygde norske stemme (iPhone, iPad, Android). */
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
  unlockTTS();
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
  for (const k of TH.VOICE_FILES) {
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
  pop() { tone(420, 0.09, { type: 'triangle', vol: 0.2, to: 900 }); noise(0.05, { freq: 1800, q: 2, vol: 0.12 }); },
  place() { noise(0.06, { freq: 900, q: 3, vol: 0.35 }); tone(180, 0.08, { type: 'triangle', vol: 0.25 }); },
  rotate() { tone(520, 0.06, { type: 'triangle', vol: 0.14 }); tone(780, 0.06, { type: 'triangle', vol: 0.1, delay: 0.05 }); },
  poof() { noise(0.3, { freq: 1200, to: 300, q: 0.8, vol: 0.25 }); },
  nope() { tone(330, 0.14, { type: 'triangle', vol: 0.12 }); tone(247, 0.2, { type: 'triangle', vol: 0.12, delay: 0.14 }); },
  click() { noise(0.04, { freq: 3000, q: 4, vol: 0.3 }); tone(1400, 0.04, { type: 'square', vol: 0.05 }); },
  clack(v) { noise(0.03, { freq: 1400, q: 3, vol: 0.09 * (v || 1) }); },
  chug(v) { noise(0.16, { freq: 700, to: 300, q: 0.7, vol: 0.16 * (v || 1), attack: 0.01 }); },
  whistle() { tone(784, 0.7, { vol: 0.09, attack: 0.05 }); tone(988, 0.7, { vol: 0.07, attack: 0.05 }); noise(0.7, { freq: 2600, q: 6, vol: 0.05, attack: 0.05 }); },
  horn() { tone(220, 0.6, { type: 'sawtooth', vol: 0.05, attack: 0.03 }); tone(277, 0.6, { type: 'sawtooth', vol: 0.045, attack: 0.03 }); },
  hum() { tone(110, 0.5, { vol: 0.08, to: 220 }); },
  bell() { tone(1568, 0.25, { vol: 0.07 }); tone(3136, 0.15, { vol: 0.02 }); },
  saw() { noise(0.6, { freq: 2200, q: 5, vol: 0.12 }); tone(180, 0.6, { type: 'sawtooth', vol: 0.03 }); },
  thunk() { tone(140, 0.12, { type: 'triangle', vol: 0.28, to: 80 }); noise(0.08, { freq: 500, q: 1, vol: 0.2 }); },
  magnet() { tone(1200, 0.05, { type: 'square', vol: 0.06 }); noise(0.04, { freq: 2500, q: 3, vol: 0.2, delay: 0.02 }); },
  bump() { tone(120, 0.2, { type: 'triangle', vol: 0.3, to: 60 }); noise(0.1, { freq: 400, vol: 0.2 }); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.06 })); },
  fanfare() { [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.06, delay: i * 0.12 })); },
  cheer() { for (let i = 0; i < 6; i++) tone(600 + Math.random() * 500, 0.15, { type: 'triangle', vol: 0.05, delay: i * 0.07 }); },
  oops() { tone(500, 0.5, { type: 'triangle', vol: 0.15, to: 150 }); },
  splash() { noise(0.8, { freq: 2500, to: 900, q: 0.6, vol: 0.2, attack: 0.04 }); }
};

// ---------- Enhetens egen norske stemme ----------
// Bare norske stemmer brukes (nb/no/nn). Finnes ingen i lista, ber vi om norsk via "lang",
// og lar enheten velge. Vi bruker aldri en stemme for et annet språk.
const NO_LANG = /^(nb|no|nn)([-_]|$)/i;
let ttsVoice = null, ttsUnlocked = false;
function pickVoice() {
  const ss = window.speechSynthesis;
  if (!ss) return null;
  const all = ss.getVoices().filter((v) => NO_LANG.test(v.lang));
  // Foretrekk bokmål, så stemmer som ligger på enheten (virker uten nett), så "beste" kvalitet.
  const score = (v) => (/^nb/i.test(v.lang) ? 4 : /^no/i.test(v.lang) ? 3 : 0) + (v.localService ? 2 : 0) +
    (/premium|enhanced|forbedret|neural|wavenet/i.test(v.name) ? 1 : 0);
  all.sort((a, b) => score(b) - score(a));
  ttsVoice = all[0] || null;
  return ttsVoice;
}
if (window.speechSynthesis) {
  pickVoice();
  try { window.speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) { /* eldre nettlesere */ }
}
// iOS vil at første opplesing skjer rett etter et trykk. Dette sier "ingenting" én gang.
function unlockTTS() {
  if (ttsUnlocked || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  ttsUnlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'nb-NO'; window.speechSynthesis.speak(u); } catch (e) { /* */ }
}
function speakTTS(text, onEnd) {
  const ss = window.speechSynthesis;
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { onEnd(); return; }
  try {
    const u = new SpeechSynthesisUtterance(text);
    const v = ttsVoice || pickVoice();
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'nb-NO';
    u.rate = 0.95;
    let done = false; const fin = () => { if (!done) { done = true; onEnd(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 2500 + text.length * 120);
    ss.cancel();
    if (ss.paused) ss.resume();
    ss.speak(u);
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
  } else if (TH.PHRASES[key]) {
    current = { key, stop() { try { window.speechSynthesis.cancel(); } catch (e) { /* */ } } };
    speakTTS(TH.PHRASES[key], done);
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

TH.audio = { init, sfx, say, sayAfter, stopVoice, speaking, nowSaying, setMuted, isMuted: () => muted, hasVoice: (k) => !!buffers[k], ttsVoice: () => ttsVoice };
})();
