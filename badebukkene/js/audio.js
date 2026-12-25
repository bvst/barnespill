'use strict';
/* Badebukkene – lyd: lydeffekter lages med Web Audio, tale spilles fra voice/*.mp3. */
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
    loadVoices(); startMusic();
  }
  if (ctx.state === 'suspended') ctx.resume();
}

function loadVoices() {
  for (const k of BF.VOICE_FILES) {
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
  quack(n) { const k = Math.pow(1.06, (n || 0) % 12); tone(760 * k, 0.07, { type: 'square', vol: 0.05, to: 1150 * k }); tone(1100 * k, 0.1, { type: 'square', vol: 0.05, to: 700 * k, delay: 0.07 }); },
  boing() { tone(180, 0.35, { type: 'triangle', vol: 0.22, to: 520 }); },
  step() { tone(170, 0.06, { type: 'triangle', vol: 0.22, to: 110 }); noise(0.04, { freq: 900, q: 3, vol: 0.12 }); },
  fall() { tone(900, 0.8, { type: 'sine', vol: 0.12, to: 220 }); },
  squirt() { noise(0.3, { freq: 3200, to: 1500, q: 1.5, vol: 0.25 }); },
  creak() { tone(300, 0.4, { type: 'sawtooth', vol: 0.05, to: 190 }); },
  snore() { noise(0.9, { freq: 220, to: 420, q: 5, vol: 0.12, attack: 0.5 }); },
  // k: 0 (lite) til 1 (kjempestort)
  splash(k) { noise(0.5 + k * 0.9, { freq: 1400 - k * 500, to: 350, q: 0.5, vol: 0.25 + k * 0.35 }); tone(220 - k * 110, 0.3 + k * 0.3, { vol: 0.15 + k * 0.3, to: 45 }); noise(0.5, { freq: 3500, q: 1, vol: 0.08, delay: 0.3 }); },
  // «Bæææ»: den minste er lysest
  bleat(id) {
    if (!ctx || muted) return;
    const f = { liten: 560, mellom: 370, stor: 205 }[id] || 205, t = ctx.currentTime, dur = 0.6;
    const o = ctx.createOscillator(), l = ctx.createOscillator(), lg = ctx.createGain(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.85, t + dur);
    l.frequency.value = 15; lg.gain.value = f * 0.07; l.connect(lg); lg.connect(o.frequency);
    b.type = 'bandpass'; b.frequency.value = f * 3.2; b.Q.value = 1.1;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.28, t + 0.05); g.gain.setValueAtTime(0.28, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(b); b.connect(g); g.connect(master); o.start(t); l.start(t); o.stop(t + dur + 0.05); l.stop(t + dur + 0.05);
  },
  growl() { tone(95, 0.6, { type: 'sawtooth', vol: 0.18, to: 62 }); noise(0.5, { freq: 260, q: 2, vol: 0.12 }); },
  laugh() { for (let i = 0; i < 4; i++) tone(180 - i * 12, 0.15, { type: 'sawtooth', vol: 0.1, to: 110, delay: i * 0.18 }); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.06 })); },
  fanfare() { [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.06, delay: i * 0.12 })); }
};

// ---------- Musikk: en liten, glad sommerlåt med marimba, som dempes når noen snakker ----------
let music = null, beat = 0, beatT = 0;
const CHORDS = [[262, 330, 392], [220, 262, 330], [175, 220, 262], [196, 247, 294]], TUNE = [2, -1, 1, 2, -1, 0, 1, -1, 2, 2, -1, 1, 0, -1, 1, -1];
function musicTick() {
  if (!ctx || muted || document.hidden || ctx.state !== 'running') { beatT = 0; return; }
  if (beatT < ctx.currentTime) beatT = ctx.currentTime + 0.05;
  while (beatT < ctx.currentTime + 0.35) {
    const ch = CHORDS[(beat >> 3) % 4], v = speaking() ? 0.35 : 1, d = beatT - ctx.currentTime, m = TUNE[beat % 16];
    if (beat % 4 === 0) tone(ch[0] / 2, 0.35, { type: 'triangle', vol: 0.085 * v, delay: d });
    if (beat % 4 === 2) { tone(ch[1], 0.12, { type: 'triangle', vol: 0.03 * v, delay: d }); tone(ch[2], 0.12, { type: 'triangle', vol: 0.03 * v, delay: d }); }
    if (m >= 0 && (beat >> 5) % 2 === 0) tone(ch[m] * 2, 0.28, { vol: 0.045 * v, delay: d });
    beat++; beatT += 0.19;
  }
}
function startMusic() { if (!music) music = setInterval(musicTick, 120); }


// ---------- Tale ----------
// noVoice: kalles når enheten ikke har en norsk stemme. En annen stemme brukes aldri (se CLAUDE.md).
function speakTTS(key, text, onEnd, noVoice) {
  const ss = window.speechSynthesis;
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') { noVoice(); return; }
  try {
    const u = new SpeechSynthesisUtterance(text);
    const v = ss.getVoices().find((x) => /^(nb|no|nn)/i.test(x.lang));
    if (!v) { noVoice(); return; }
    u.voice = v; u.lang = v.lang; u.rate = 1; u.pitch = BF.pitchOf(key);
    let done = false; const fin = () => { if (!done) { done = true; onEnd(); } };
    u.onend = fin; u.onerror = fin;
    setTimeout(fin, 2500 + text.length * 90);
    ss.cancel(); ss.speak(u);
  } catch (e) { noVoice(); }
}

// Teksten vises også på skjermen. Uten lyd eller stemme står den så lenge det tar å si den, så spillet går i samme takt.
let playId = 0;
function playNext() {
  current = null;
  if (!queue.length) return;
  const { key, start, end } = queue.shift(), text = BF.PHRASES[key] || '';
  const id = ++playId;
  const done = () => { if (id !== playId) return; current = null; if (end) end(); setTimeout(() => { if (id === playId && !current) playNext(); }, 150); };
  const silent = () => { if (id === playId) setTimeout(done, (700 + text.length * 50) / BF.audio.pace); };
  const buf = buffers[key];
  current = { key, text, stop() {} };
  if (start) start();
  if (muted || !ctx) silent();
  else if (buf) {
    const s = ctx.createBufferSource(); s.buffer = buf; s.connect(voiceGain); s.start();
    current.stop = () => { try { s.stop(); } catch (e) { /* */ } };
    s.onended = done;
  } else {
    current.stop = () => { try { window.speechSynthesis.cancel(); } catch (e) { /* */ } };
    speakTTS(key, text, done, silent);
  }
}
function stopVoice() {
  queue = []; playId++;
  if (current) { const c = current; current = null; c.stop(); }
}
// say(): legger en setning i kø. start og end kalles når den begynner og slutter.
function say(key, start, end) { queue.push({ key, start, end }); if (!current) playNext(); }
function speaking() { return !!current || queue.length > 0; }
document.addEventListener('visibilitychange', () => { if (ctx) { if (document.hidden) ctx.suspend(); else ctx.resume(); } });

BF.audio = { pace: 1, init, sfx, say, stopVoice, speaking, caption: () => (current ? current.text : ''), nowSaying: () => (current ? current.key : null), setMuted, isMuted: () => muted };
})();
