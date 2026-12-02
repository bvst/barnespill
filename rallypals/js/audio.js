// Synthesised sound effects (Web Audio) – no audio files needed.
(function (RG) {
  'use strict';

  // iPhone/iPad: Web Audio is silent when the device is in silent mode. Asking for "playback" (or, on
  // older iOS, looping a silent audio file) makes the sound and the voice play anyway, like a video.
  const playbackSession = (() => {
    let el = null;
    document.addEventListener('visibilitychange', () => { if (el && document.hidden) el.pause(); });
    return function () {
      try {
        if (navigator.audioSession) { if (navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; return; }
        if (!/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
        if (!el) {
          el = document.createElement('audio');
          el.setAttribute('x-webkit-airplay', 'deny');
          el.loop = true; el.preload = 'auto';
          el.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
        }
        const p = el.play(); if (p && p.catch) p.catch(() => {});
      } catch (e) { /* sound is optional */ }
    };
  })();

  const A = {
    ctx: null,
    master: null,
    enabled: true,
    engine: null,

    // Must be called from a user gesture (tap) – required by iOS.
    unlock() {
      try {
        // iPhone/iPad: play game sound even when the device is in silent mode
        // (otherwise Web Audio is muted by the silent switch / silent mode).
        playbackSession();
        if (this.ctx && this.ctx.state === 'closed') { this.ctx = null; this.engine = null; }
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = this.enabled ? 0.6 : 0;
          this.master.connect(this.ctx.destination);
          // play a silent buffer to fully unlock iOS
          const b = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = b; src.connect(this.master); src.start(0);
        }
        // Home Screen apps on iOS stop the sound when the app is left
        // ('suspended' or 'interrupted'); start it again on the next tap.
        if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      } catch (e) { /* audio is optional */ }
    },

    setEnabled(on) {
      this.enabled = on;
      if (this.master) this.master.gain.value = on ? 0.6 : 0;
      if (!on && RG.Voice) RG.Voice.stop();
    },

    tone(freq, dur, type, vol, slideTo, delay) {
      if (!this.ctx || !this.enabled) return;
      const t = this.ctx.currentTime + (delay || 0);
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'square';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + 0.05);
    },

    noise(dur, vol, freq, delay) {
      if (!this.ctx || !this.enabled) return;
      const t = this.ctx.currentTime + (delay || 0);
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.value = vol || 0.3;
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t);
    },

    beep(high) { this.tone(high ? 880 : 440, high ? 0.5 : 0.18, 'square', 0.2); },
    boost() { this.tone(300, 0.45, 'sawtooth', 0.15, 1200); this.noise(0.35, 0.15, 2500); },
    bump() { this.noise(0.12, 0.35, 400); },
    spin() { this.tone(900, 0.6, 'triangle', 0.18, 150); },
    jump() { this.tone(220, 0.5, 'triangle', 0.18, 700); this.noise(0.3, 0.12, 1800); },
    splash() { this.noise(0.6, 0.45, 700); this.tone(500, 0.4, 'sine', 0.12, 120); },
    rustle() { this.noise(0.35, 0.25, 3200); },
    snip() { this.tone(1800, 0.05, 'square', 0.08); this.tone(1500, 0.05, 'square', 0.08, null, 0.08); },
    click() { this.tone(660, 0.06, 'triangle', 0.15); },
    lap() { this.tone(660, 0.12, 'square', 0.15); this.tone(990, 0.2, 'square', 0.15, null, 0.12); },
    fanfare(good) {
      const notes = good ? [523, 659, 784, 1047, 784, 1047] : [392, 440, 523, 659];
      notes.forEach((f, i) => this.tone(f, 0.22, 'square', 0.16, null, i * 0.14));
    },

    startEngine() {
      if (!this.ctx || this.engine) return;
      try {
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        o1.type = 'sawtooth'; o2.type = 'square';
        o1.frequency.value = 55; o2.frequency.value = 27.5;
        f.type = 'lowpass'; f.frequency.value = 500;
        g.gain.value = 0.0;
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.master);
        o1.start(); o2.start();
        this.engine = { o1, o2, f, g };
      } catch (e) { this.engine = null; }
    },

    // ratio: 0..1+ (speed / max speed)
    setEngine(ratio, on) {
      const e = this.engine;
      if (!e) return;
      const t = this.ctx.currentTime;
      const r = Math.max(0, Math.min(1.4, ratio));
      e.o1.frequency.setTargetAtTime(55 + r * 120, t, 0.05);
      e.o2.frequency.setTargetAtTime(27.5 + r * 60, t, 0.05);
      e.f.frequency.setTargetAtTime(400 + r * 1400, t, 0.05);
      e.g.gain.setTargetAtTime(on ? 0.05 + r * 0.05 : 0, t, 0.08);
    },

    stopEngine() {
      const e = this.engine;
      if (!e) return;
      this.engine = null;
      try {
        const t = this.ctx.currentTime;
        e.g.gain.setTargetAtTime(0, t, 0.05);
        e.o1.stop(t + 0.3); e.o2.stop(t + 0.3);
      } catch (err) { /* ignore */ }
    },
  };

  RG.audio = A;

  // ---------- Stemme ----------
  // Voice clips in voice/ (made with Piper and a Norwegian voice, see tools/make-voice-piper.js) are played
  // through the game's sound (so "Lyd" off also silences the voice). Without a clip the text is read by the
  // device's own Norwegian voice (nb/no/nn only, never another language), if it has one.
  // The clip's name is worked out from the text, the same way as in tools/phrases.js.
  const voiceKey = (t) => t.toLowerCase().replace(/æ/g, 'ae').replace(/ø/g, 'o').replace(/å/g, 'a')
    .replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const Clips = {
    have: new Set(window.RP_VOICE || []), buf: {}, src: null, n: 0,
    has(text) { return this.have.has(voiceKey(text)); },
    // fetches and decodes a clip the first time it is needed, and keeps it
    get(k) {
      if (!this.buf[k]) {
        this.buf[k] = fetch('voice/' + k + '.mp3')
          .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
          .then((ab) => new Promise((res, rej) => A.ctx.decodeAudioData(ab, res, rej)))
          .catch((e) => { delete this.buf[k]; throw e; });
      }
      return this.buf[k];
    },
    play(text, onFail) {
      const id = ++this.n;
      this.get(voiceKey(text)).then((b) => {
        if (id !== this.n || !A.ctx || !A.enabled) return;
        const s = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.master); s.start();
        this.src = s;
      }).catch(() => { if (id === this.n) onFail(); });
    },
    stop() { this.n++; if (this.src) { try { this.src.stop(); } catch (e) { /* */ } this.src = null; } },
  };
  const Voice = {
    v: null,
    init() {
      if (!('speechSynthesis' in window)) return;
      const pick = () => {
        const vs = speechSynthesis.getVoices() || [];
        this.v = vs.find((v) => /^nb/i.test(v.lang)) || vs.find((v) => /^(no|nn)/i.test(v.lang)) || null;
      };
      pick();
      if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = pick;
    },
    // Says one sentence; whatever was being said is stopped first.
    say(text) {
      if (!A.enabled || !text) return;
      text = text.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '').replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
      this.stop();
      if (A.ctx && Clips.has(text)) { Clips.play(text, () => this.tts(text)); return; }
      this.tts(text);
    },
    tts(text) {
      if (!this.v) return;
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.voice = this.v; u.lang = this.v.lang; u.rate = 0.92; u.pitch = 1.1;
        speechSynthesis.speak(u);
      } catch (e) { /* no voice */ }
    },
    stop() { Clips.stop(); try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* */ } },
  };
  Voice.init();
  RG.voiceKey = voiceKey;
  RG.Clips = Clips;
  RG.Voice = Voice;

  // Re-enable sound on every tap, also during a race (taps on the game canvas
  // don't hit any menu button). touchend is the gesture iOS trusts most.
  const wake = () => { if (A.ctx && A.ctx.state !== 'running') A.unlock(); };
  for (const ev of ['touchend', 'pointerdown', 'keydown', 'click']) {
    document.addEventListener(ev, wake, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && A.ctx && A.ctx.state !== 'running') A.ctx.resume().catch(() => {});
  });
})(window.RG);
