'use strict';
/* Norske eventyr – lyd. Lydeffekter lages med Web Audio.
   Tale: hvis voice/<nøkkel>.mp3 finnes (listet i voice/index.json), spilles den.
   Ellers brukes enhetens egen talesyntese: norsk for fortelleren, thai for thai-ordene. */
var RK = window.RK = window.RK || {};
(function () {
let ctx = null, master = null, muted = false;
let clips = {};           // nøkkel -> true når klippet finnes
let audioEl = null, token = 0, silent = null;

function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
/* Nøkkel for en tekst: norsk tekst -> n_<hash>, thai -> t_<hash>. Samme regel brukes i tools/texts.js.
   En norsk setning kan ha thai navn og ord ({sida}, {th:…=…}); de er en del av nøkkelen (RK.speechKey). */
function keyOf(text, lang) { return lang === 'th' ? 't_' + hash(text) : 'n_' + hash(RK.speechKey(text)); }

fetch('voice/index.json').then((r) => (r.ok ? r.json() : [])).then((list) => { for (const k of list) clips[k] = true; }).catch(() => {});

function init() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination); }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  if (!audioEl) { audioEl = new Audio(); audioEl.preload = 'auto'; }
  // iPhone/iPad: Web Audio er stum i lydløs modus uten dette.
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  else if (/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent) && 'ontouchend' in document && !silent) {
    silent = document.createElement('audio');
    silent.setAttribute('x-webkit-airplay', 'deny');
    silent.loop = true; silent.preload = 'auto';
    silent.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';
    const p = silent.play(); if (p && p.catch) p.catch(() => {});
  }
  if (window.speechSynthesis) speechSynthesis.getVoices();
}

function tone(f, dur, opt) {
  if (!ctx || muted) return; opt = opt || {};
  const t0 = ctx.currentTime + (opt.delay || 0);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = opt.type || 'sine'; o.frequency.setValueAtTime(f, t0);
  if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(opt.vol || 0.2, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
const sfx = {
  tap() { tone(660, 0.08, { type: 'triangle', vol: 0.12 }); },
  pop() { tone(500, 0.12, { vol: 0.2, to: 1100 }); },
  step() { tone(180 + Math.random() * 40, 0.08, { type: 'triangle', vol: 0.15 }); },
  rustle() { for (let i = 0; i < 4; i++) tone(1500 + Math.random() * 1500, 0.05, { type: 'sawtooth', vol: 0.03, delay: i * 0.05 }); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.25, { vol: 0.08, delay: i * 0.06 })); },
  whoosh() { tone(300, 0.4, { vol: 0.1, to: 1200, type: 'triangle' }); },
  poof() { tone(200, 0.3, { vol: 0.2, to: 60, type: 'square' }); tone(900, 0.2, { vol: 0.08, to: 300 }); },
  flap() { tone(220, 0.1, { type: 'triangle', vol: 0.14, to: 340 }); },
  right() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', vol: 0.14, delay: i * 0.09 })); },
  wrong() { tone(330, 0.14, { type: 'triangle', vol: 0.12 }); tone(247, 0.2, { type: 'triangle', vol: 0.12, delay: 0.14 }); },
  fanfare() { [523, 523, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'square', vol: 0.06, delay: i * 0.12 })); },
  gong() { tone(110, 2.2, { vol: 0.25 }); tone(220, 1.6, { vol: 0.1 }); tone(331, 1.2, { vol: 0.05 }); },
};

function pickVoice(lang) {
  if (!window.speechSynthesis) return null;
  const vs = speechSynthesis.getVoices();
  const want = lang === 'th' ? ['th'] : ['nb', 'no', 'nn'];
  return vs.find((v) => want.some((w) => v.lang.toLowerCase().startsWith(w)) && /premium|enhanced|natural/i.test(v.name)) ||
    vs.find((v) => want.some((w) => v.lang.toLowerCase().startsWith(w))) || null;
}
function hasVoice(lang) { return !!pickVoice(lang); }

function stop() {
  token++;
  if (audioEl) { audioEl.pause(); audioEl.onended = audioEl.onerror = null; }
  if (window.speechSynthesis) speechSynthesis.cancel();
}

/* Si en tekst. Gir et løfte som blir ferdig når talen er ferdig (eller etter en pause hvis ingen tale finnes). */
function say(text, lang) {
  lang = lang || 'no';
  stop();
  const my = token;
  RK.audio.lastSaid = { text, lang };
  return new Promise((resolve) => {
    let done = false;
    const finish = () => { if (!done) { done = true; resolve(my === token); } };
    const estimate = Math.min(9000, 900 + text.length * (lang === 'th' ? 140 : 65));
    if (muted) return setTimeout(finish, Math.min(estimate, 1200));
    const key = keyOf(text, lang);
    let spoke = false;
    if (clips[key] && audioEl) {
      // Klarer vi ikke å spille klippet, prøver vi én gang til før enhetens egen stemme tar over.
      let tries = 0;
      const play = () => {
        if (done || my !== token) return;
        let failed = false;
        const fail = () => {
          if (failed || done || my !== token) return;
          failed = true;
          if (tries++ < 1) setTimeout(play, 400); else speak();
        };
        audioEl.onended = finish; audioEl.onerror = fail;
        audioEl.src = 'voice/' + key + '.mp3' + (tries ? '?r=' + tries : '');
        const p = audioEl.play(); if (p && p.catch) p.catch(fail);
      };
      play();
      return;
    }
    speak();
    function speak() {
      if (spoke || done || my !== token) return; // aldri to ganger samme setning
      spoke = true;
      if (audioEl) { audioEl.onended = audioEl.onerror = null; }
      // Uten klipp: enhetens egen tale, bit for bit. Norske biter med norsk stemme, thai navn og ord med thai stemme.
      // Bare en ekte norsk (nb/no/nn) eller thai stemme. Aldri en annen stemme som later som (se CLAUDE.md).
      const parts = (lang === 'th' ? [{ lang: 'th', text }] : RK.parts(text)).filter((p) => /[\p{L}\p{N}]/u.test(p.text));
      if (!window.speechSynthesis || !parts.length) return setTimeout(finish, estimate * 0.6);
      setTimeout(finish, estimate + 6000); // sikkerhetsnett hvis onend aldri kommer
      let i = 0;
      (function next() {
        if (done || my !== token) return;
        if (i >= parts.length) return finish();
        const p = parts[i++];
        const v = pickVoice(p.lang);
        if (!v) return next(); // mangler stemme for dette språket: hopp over biten
        const u = new SpeechSynthesisUtterance(p.text);
        u.lang = p.lang === 'th' ? 'th-TH' : 'nb-NO';
        u.voice = v;
        u.rate = p.lang === 'th' ? 0.75 : 0.95;
        u.pitch = 1.05;
        u.onend = next; u.onerror = next;
        speechSynthesis.speak(u);
      })();
    }
  });
}

RK.audio = {
  init, sfx, say, stop, keyOf, hasVoice, hash,
  hasClip(text, lang) { return !!clips[keyOf(text, lang || 'no')]; },
  get muted() { return muted; },
  setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.6; if (m) stop(); },
  lastSaid: null,
};
})();
